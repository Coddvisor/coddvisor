// Los trabajos de fondo (R5) contra la persona y contra sí mismos, sobre la
// imagen de Supabase (PostgreSQL 17), con un rol de entrada que solo hereda
// coddvisor_trabajos:
// - RF-TAL-20: anonimizar no espera el candado de la persona: si ella está
//   postulando u olvidándose, salta su fila y la toma en la vuelta siguiente.
//   Nunca vacía lo que la persona acaba de escribir.
// - RF-TAL-20: dos trabajadores a la vez no vacían dos veces la misma fila ni
//   se traban (for update skip locked).
// - RF-TAL-04: el mismo revisar_ruc dos veces a la vez anota una sola consulta.
// - pg-boss de punta a punta: encola, corre, reintenta y no deja dos iguales
//   por clave (política exclusive), sin tocar el esquema.
// - La cola de punta a punta (R9, T13): cada caso de pg-boss tiene su par
//   sobre cola.*, con el trabajador que corre por corridas. El bloque de
//   pg-boss se borra, a la vista, cuando pg-boss se va (T18).
import {
  CLAVE_DE_ANONIMIZAR,
  LOTES_POR_DEFECTO,
  SEGUNDOS_POR_TRANSACCION,
} from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc } from "@coddvisor/pais-pe";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  iniciarTrabajador,
  iniciarTrabajos,
  type Trabajador,
  type Trabajos,
  VISIBILIDAD_EN_SEGUNDOS,
} from "../../src/trabajos.ts";
import {
  avisoVisible,
  type Negocio,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
  postular,
} from "../postulaciones-apoyo.ts";
import { conectar } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let url: string;
let sql: postgres.Sql;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.b.dueno.unsafe(
    "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_trabajos",
  );
  url = `postgres://prueba_trabajos:prueba@${t.b.base}`;
  sql = await conectar(url);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await sql?.end();
  await t?.cerrar();
  await google?.cerrar();
});

interface Vuelta {
  postulaciones: number;
  vistas: number;
  perfiles: number;
  reportes: number;
  cursor: string | null;
}

/** Una vuelta de anonimizar, en su propia transacción, como el trabajo. */
const anonimizar = (lote = 500, cursor: string | null = null, con: postgres.Sql = sql) =>
  con.begin(async (tx) => {
    await tx.unsafe("set local role coddvisor_trabajos");
    const [f] = await tx.unsafe<{ r: Vuelta }[]>(
      "select empleo.trabajo_anonimizar_vencidos($1, $2) as r",
      [lote, cursor],
    );
    return f?.r as Vuelta;
  });

const situacion = async (postulacion: string) =>
  (
    await t.dueno<{ situacion: string; cuenta_id: string | null }>(
      "select situacion, cuenta_id from empleo.postulacion where id = $1",
      [postulacion],
    )
  )[0];

const avisoTermino = (aviso: string) =>
  t.dueno(
    `update empleo.aviso_publicado set publicado_en = now() - interval '800 days',
       vence_en = now() - interval '760 days' where id = $1`,
    [aviso],
  );

/** Toma el candado de la persona en otra conexión; devuelve cómo soltarlo. */
async function tomarPersona(p: Persona) {
  const c = await t.b.dueno.reserve();
  await c`begin`;
  await c`select pg_advisory_xact_lock(hashtextextended(${`empleo.persona|${p.cuenta}`}, 0))`;
  return async () => {
    await c`commit`;
    c.release();
  };
}

/** Una persona con una postulación a un aviso que terminó hace más que el plazo. */
async function conPostulacionVencida(g: Negocio) {
  const viejo = await avisoVisible(t, g);
  const p = await personaConPerfil(t);
  const id = await postulada(t, p, viejo);
  await avisoTermino(viejo);
  return { p, id };
}

describe("RF-TAL-20: anonimizar mientras la persona actúa", () => {
  it("RF-TAL-20: con la persona postulando, anonimizar no espera: salta su fila y la vacía en la vuelta siguiente", async () => {
    const g = await negocio(t);
    const nuevo = await avisoVisible(t, g);
    const { p, id } = await conPostulacionVencida(g);
    const soltar = await tomarPersona(p);
    const postulando = postular(t, p, nuevo);
    await t.esperarEsperas(1);
    // El candado está tomado y postular espera: anonimizar termina igual.
    const primera = await anonimizar();
    expect(primera.postulaciones).toBe(0);
    expect((await situacion(id))?.situacion).not.toBe("olvidada");
    await soltar();
    const r = await postulando;
    expect(r.status, await r.clone().text()).toBe(201);
    const nueva = ((await r.json()) as { id: string }).id;
    const segunda = await anonimizar();
    expect(segunda.postulaciones).toBe(1);
    expect(await situacion(id)).toEqual({ situacion: "olvidada", cuenta_id: null });
    expect((await situacion(nueva))?.cuenta_id).toBe(p.cuenta);
  });

  it("RF-TAL-20: olvidarme y anonimizar a la vez sobre la misma persona: las dos terminan y la fila queda vacía una vez", async () => {
    const g = await negocio(t);
    for (let i = 0; i < 3; i++) {
      const { p, id } = await conPostulacionVencida(g);
      const [olvido, vuelta] = await Promise.all([
        p.n.pedir("/api/talento/olvidarme", {
          method: "POST",
          body: JSON.stringify({ opId: crypto.randomUUID() }),
        }),
        anonimizar(),
      ]);
      expect(olvido.status).toBe(200);
      expect(vuelta.postulaciones).toBeLessThanOrEqual(1);
      expect(await situacion(id)).toEqual({ situacion: "olvidada", cuenta_id: null });
      const [ev] = await t.dueno<{ n: number }>(
        "select count(*)::int as n from empleo.postulacion_evento where postulacion_id = $1 and hacia = 'olvidada'",
        [id],
      );
      expect(ev?.n ?? 0).toBeLessThanOrEqual(1);
    }
  });

  it("RF-TAL-20: con olvidarme esperando el candado, anonimizar salta a la persona y olvidarme termina", async () => {
    const g = await negocio(t);
    const { p, id } = await conPostulacionVencida(g);
    const soltar = await tomarPersona(p);
    const olvidando = p.n.pedir("/api/talento/olvidarme", {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    await t.esperarEsperas(1);
    expect((await anonimizar()).postulaciones).toBe(0);
    await soltar();
    expect((await olvidando).status).toBe(200);
    expect(await situacion(id)).toEqual({ situacion: "olvidada", cuenta_id: null });
    expect((await anonimizar()).postulaciones).toBe(0);
  });
});

describe("RF-TAL-20: lo que anonimizar salta no queda trabado", () => {
  it("RF-TAL-20: con la persona ya en su candado, la vuelta abierta no le traba la fila", async () => {
    const g = await negocio(t);
    const { p, id } = await conPostulacionVencida(g);
    // La persona ya tiene su candado (como retirar, antes de trabar su fila).
    const persona = await t.b.dueno.reserve();
    await persona`begin`;
    await persona`select pg_advisory_xact_lock(hashtextextended(${`empleo.persona|${p.cuenta}`}, 0))`;
    // Una vuelta que sigue abierta (las otras fases o el resto de su lote).
    const trabajo = await sql.reserve();
    await trabajo`begin`;
    try {
      await trabajo.unsafe("set local role coddvisor_trabajos");
      const [v] = await trabajo.unsafe<{ r: { postulaciones: number } }[]>(
        "select empleo.trabajo_anonimizar_vencidos(500, null) as r",
      );
      expect(v?.r.postulaciones).toBe(0);
      await persona`set local lock_timeout = '2s'`;
      const fila = await persona`select 1 from empleo.postulacion where id = ${id} for update`;
      expect(fila.length).toBe(1);
    } finally {
      await trabajo`rollback`;
      trabajo.release();
      await persona`rollback`;
      persona.release();
    }
    // Ya sin nadie, la vuelta siguiente la vacía (y no queda para las otras pruebas).
    expect((await anonimizar()).postulaciones).toBe(1);
  });
});

describe("RF-TAL-20: dos trabajadores a la vez", () => {
  it("RF-TAL-20: dos anonimizar a la vez vacían cada fila una sola vez y no se traban", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const ids: string[] = [];
    for (let i = 0; i < 6; i++) ids.push(await postulada(t, await personaConPerfil(t), aviso));
    await avisoTermino(aviso);
    const otra = await conectar(url);
    try {
      const trabajador = async (con: postgres.Sql) => {
        let n = 0;
        for (let i = 0; i < 20; i++) {
          const v = await anonimizar(2, null, con);
          n += v.postulaciones;
          if (v.postulaciones === 0) break;
        }
        return n;
      };
      const [a, b] = await Promise.all([trabajador(sql), trabajador(otra)]);
      expect(a + b).toBe(6);
      for (const id of ids) expect((await situacion(id))?.situacion).toBe("olvidada");
    } finally {
      await otra.end();
    }
  });

  it("RF-TAL-04: el mismo revisar_ruc dos veces a la vez anota una sola consulta", async () => {
    const g = await negocio(t);
    const trabajo = crypto.randomUUID();
    const anotar = (con: postgres.Sql) =>
      con.begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_trabajos");
        const [ruc] = await tx.unsafe<{ identificador: string; consultado_en: Date }[]>(
          "select identificador, consultado_en from empleo.trabajo_ruc_de($1)",
          [g.negocioId],
        );
        const [f] = await tx.unsafe<{ r: string }[]>(
          "select empleo.trabajo_anotar_verificacion($1, $2, $3, 'no_habido', false, 'consulta', $4) as r",
          [trabajo, g.negocioId, ruc?.identificador ?? "", ruc?.consultado_en ?? new Date()],
        );
        return f?.r;
      });
    const otra = await conectar(url);
    try {
      const r = await Promise.all([anotar(sql), anotar(otra)]);
      expect(r.sort()).toEqual(["anotada", "repetida"]);
      const [n] = await t.dueno<{ n: number }>(
        "select count(*)::int as n from control.verificacion_negocio where trabajo_id = $1",
        [trabajo],
      );
      expect(n?.n).toBe(1);
    } finally {
      await otra.end();
    }
  });
});

describe("RNF-PRO-05: pg-boss de punta a punta, sin tocar el esquema", () => {
  let trabajos: Trabajos;
  const consulta = consultaFalsaDelRuc();
  let fallas = 0;
  let demora = 0;
  const errores: unknown[] = [];

  beforeAll(async () => {
    trabajos = await iniciarTrabajos({
      url,
      consultas: {
        PE: {
          async consultar(ruc) {
            if (demora) await new Promise((r) => setTimeout(r, demora));
            // Una respuesta que la base rechaza hace fallar el trabajo: pg-boss lo reintenta.
            if (fallas > 0) {
              fallas -= 1;
              return { situacion: "rara" as never, personaNatural: false };
            }
            return consulta.consultar(ruc);
          },
        },
      },
      esperaEntreReintentos: 1,
      mirarCadaSegundos: 0.5,
      alFallar: (e) => errores.push(e),
    });
  });
  afterAll(async () => {
    await trabajos?.cerrar();
  });

  const terminado = async (nombre: string, clave: string) => {
    for (let i = 0; i < 200; i++) {
      const [j] = await t.dueno<{ state: string; retry_count: number; output: unknown }>(
        "select state, retry_count, output from trabajos.job where name = $1 and singleton_key = $2 order by created_on desc limit 1",
        [nombre, clave],
      );
      if (j && (j.state === "completed" || j.state === "failed")) return j;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error(`${nombre} no terminó`);
  };

  it("RNF-PRO-05: arranca sin DDL y deja programados los dos trabajos con su hora", async () => {
    const programados = (await trabajos.boss.getSchedules()).map((s) => s.name).sort();
    expect(programados).toEqual(["anonimizar_vencidos", "planear_revision_de_ruc"]);
    expect(errores).toEqual([]);
  });

  it("RF-TAL-20: anonimizar_vencidos corre uno a la vez con una sola clave, y pg-boss no lo da por perdido antes de su peor corrida", async () => {
    const cola = await trabajos.boss.getQueue("anonimizar_vencidos");
    const lotes = LOTES_POR_DEFECTO;
    expect(cola?.policy).toBe("stately");
    expect(cola?.expireInSeconds).toBeGreaterThan(
      lotes.vueltasDeAnonimizar * SEGUNDOS_POR_TRANSACCION,
    );
    const programado = (await trabajos.boss.getSchedules()).find(
      (s) => s.name === "anonimizar_vencidos",
    );
    expect(programado?.options).toMatchObject({ singletonKey: CLAVE_DE_ANONIMIZAR });
  });

  it("RF-TAL-04: revisar_ruc encolado corre y pausa los avisos de un RUC que dejó de estar activo", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    consulta.poner(g.ruc ?? "", "no_habido");
    try {
      await trabajos.cola.encolar(
        "revisar_ruc",
        { negocio: g.negocioId },
        { unoPorClave: g.negocioId },
      );
      const j = await terminado("revisar_ruc", g.negocioId);
      expect(j).toMatchObject({ state: "completed", retry_count: 0 });
      const [a] = await t.dueno<{ s: string }>(
        "select situacion as s from empleo.aviso_publicado where id = $1",
        [aviso],
      );
      expect(a?.s).toBe("pausado");
    } finally {
      consulta.poner(g.ruc ?? "", "activo_y_habido");
    }
  });

  it("RF-TAL-04: si falla, pg-boss lo reintenta con el mismo id y anota una sola vez", async () => {
    const g = await negocio(t);
    fallas = 2;
    await trabajos.cola.encolar(
      "revisar_ruc",
      { negocio: g.negocioId },
      { unoPorClave: g.negocioId },
    );
    const j = await terminado("revisar_ruc", g.negocioId);
    expect(j).toMatchObject({ state: "completed", retry_count: 2 });
    const [n] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from control.verificacion_negocio where negocio_id = $1 and trabajo_id is not null",
      [g.negocioId],
    );
    expect(n?.n).toBe(1);
  });

  it("RF-TAL-04: con uno esperando o corriendo, el mismo negocio no se encola dos veces", async () => {
    const g = await negocio(t);
    demora = 1500;
    try {
      await Promise.all(
        [1, 2, 3].map(() =>
          trabajos.cola.encolar(
            "revisar_ruc",
            { negocio: g.negocioId },
            { unoPorClave: g.negocioId },
          ),
        ),
      );
      await new Promise((r) => setTimeout(r, 700));
      await trabajos.cola.encolar(
        "revisar_ruc",
        { negocio: g.negocioId },
        { unoPorClave: g.negocioId },
      );
      const [n] = await t.dueno<{ n: number }>(
        "select count(*)::int as n from trabajos.job where name = 'revisar_ruc' and singleton_key = $1",
        [g.negocioId],
      );
      expect(n?.n).toBe(1);
      expect((await terminado("revisar_ruc", g.negocioId)).state).toBe("completed");
    } finally {
      demora = 0;
    }
  });

  it("RF-TAL-20: anonimizar_vencidos encolado corre como coddvisor_trabajos y vacía lo vencido", async () => {
    const g = await negocio(t);
    const { id } = await conPostulacionVencida(g);
    const clave = crypto.randomUUID();
    await trabajos.boss.send("anonimizar_vencidos", {}, { singletonKey: clave });
    const j = await terminado("anonimizar_vencidos", clave);
    expect(j.state).toBe("completed");
    expect(JSON.stringify(j.output)).toMatch(/1 postulaciones/);
    expect((await situacion(id))?.situacion).toBe("olvidada");
  });
});

describe("RNF-PRO-05: la cola de punta a punta, sin tocar el esquema", () => {
  let trabajador: Trabajador;
  const consulta = consultaFalsaDelRuc();
  let fallas = 0;
  let demora = 0;
  /** Lo que pasa, una sola vez, mientras un trabajo consulta el RUC. */
  let mientrasConsulta: (() => Promise<void>) | undefined;

  /** Cuántos objetos hay en los esquemas de la cola: el trabajador no crea ni quita ninguno. */
  const objetosDeLaCola = async () =>
    (
      await t.dueno<{ n: number }>(
        "select count(*)::int as n from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('pgmq', 'cola')",
      )
    )[0]?.n;

  /** Los mensajes de la cola con esa clave, esperando o corriendo. */
  const conClave = async (clave: string) =>
    (
      await t.dueno<{ n: number }>(
        "select count(*)::int as n from pgmq.q_trabajos where message ->> 'clave' = $1",
        [clave],
      )
    )[0]?.n;

  let antes: number | undefined;
  beforeAll(async () => {
    antes = await objetosDeLaCola();
    trabajador = await iniciarTrabajador({
      url,
      consultas: {
        PE: {
          async consultar(ruc) {
            if (demora) await new Promise((r) => setTimeout(r, demora));
            const antesDeResponder = mientrasConsulta;
            mientrasConsulta = undefined;
            await antesDeResponder?.();
            // Una respuesta que la base rechaza hace fallar el trabajo: el trabajador lo reintenta.
            if (fallas > 0) {
              fallas -= 1;
              return { situacion: "rara" as never, personaNatural: false };
            }
            return consulta.consultar(ruc);
          },
        },
      },
      esperaEntreReintentos: 0,
      // Las fallas que esta prueba provoca no se imprimen.
      alFallar: () => {},
    });
  });
  afterAll(async () => {
    await trabajador?.cerrar();
  });

  it("RNF-PRO-05: arranca y corre sin DDL, y dice qué trabajos llevan hora", async () => {
    await trabajador.correr();
    expect(await objetosDeLaCola()).toBe(antes);
    expect(trabajador.programados()).toEqual([
      { nombre: "anonimizar_vencidos", cada: "30 * * * *", clave: CLAVE_DE_ANONIMIZAR },
      { nombre: "planear_revision_de_ruc", cada: "0 * * * *", clave: "planear_revision_de_ruc" },
    ]);
  });

  it("RF-TAL-20: anonimizar_vencidos corre uno a la vez con su clave, y la cola no lo da por perdido antes de su peor corrida", async () => {
    for (const d of trabajador.definiciones)
      expect(d.segundosMaximos ?? 0, d.nombre).toBeLessThan(VISIBILIDAD_EN_SEGUNDOS);
    await trabajador.cola.encolar("anonimizar_vencidos", {}, { unoPorClave: CLAVE_DE_ANONIMIZAR });
    // Lo toma otro trabajador: mientras corre, no se encola otro con la misma clave.
    const [tomado] = await sql.begin(async (tx) => {
      await tx.unsafe("set local role coddvisor_trabajos");
      return tx.unsafe<{ id: string; intento: number }[]>(
        `select id::text as id, intento from cola.tomar(1, ${VISIBILIDAD_EN_SEGUNDOS})`,
      );
    });
    expect(tomado).toBeDefined();
    await trabajador.cola.encolar("anonimizar_vencidos", {}, { unoPorClave: CLAVE_DE_ANONIMIZAR });
    expect(await conClave(CLAVE_DE_ANONIMIZAR)).toBe(1);
    await sql.begin(async (tx) => {
      await tx.unsafe("set local role coddvisor_trabajos");
      await tx.unsafe("select cola.terminar($1::bigint, $2)", [
        tomado?.id ?? "",
        tomado?.intento ?? 0,
      ]);
    });
    expect(await conClave(CLAVE_DE_ANONIMIZAR)).toBe(0);
  });

  it("RF-TAL-04: revisar_ruc encolado corre y pausa los avisos de un RUC que dejó de estar activo", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    consulta.poner(g.ruc ?? "", "no_habido");
    try {
      await trabajador.cola.encolar(
        "revisar_ruc",
        { negocio: g.negocioId },
        { unoPorClave: g.negocioId },
      );
      const r = await trabajador.correr();
      expect(r).toMatchObject({ terminados: 1, reintentados: 0, abandonados: 0 });
      expect(await conClave(g.negocioId)).toBe(0);
      const [a] = await t.dueno<{ s: string }>(
        "select situacion as s from empleo.aviso_publicado where id = $1",
        [aviso],
      );
      expect(a?.s).toBe("pausado");
    } finally {
      consulta.poner(g.ruc ?? "", "activo_y_habido");
    }
  });

  it("RF-TAL-04: si falla, la cola lo reintenta con el mismo id y anota una sola vez", async () => {
    const g = await negocio(t);
    fallas = 2;
    await trabajador.cola.encolar(
      "revisar_ruc",
      { negocio: g.negocioId },
      { unoPorClave: g.negocioId },
    );
    const r = await trabajador.correr();
    expect(r).toMatchObject({ terminados: 1, reintentados: 2, abandonados: 0 });
    const [n] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from control.verificacion_negocio where negocio_id = $1 and trabajo_id is not null",
      [g.negocioId],
    );
    expect(n?.n).toBe(1);
  });

  it("RF-TAL-04: si falla las 3 veces, se abandona y su clave queda libre", async () => {
    const g = await negocio(t);
    fallas = 3;
    try {
      await trabajador.cola.encolar(
        "revisar_ruc",
        { negocio: g.negocioId },
        { unoPorClave: g.negocioId },
      );
      const r = await trabajador.correr();
      expect(r).toMatchObject({ terminados: 0, reintentados: 2, abandonados: 1 });
      expect(await conClave(g.negocioId)).toBe(0);
    } finally {
      fallas = 0;
    }
  });

  it("RF-TAL-04: con uno esperando o corriendo, el mismo negocio no se encola dos veces", async () => {
    const g = await negocio(t);
    const encolar = () =>
      trabajador.cola.encolar(
        "revisar_ruc",
        { negocio: g.negocioId },
        { unoPorClave: g.negocioId },
      );
    demora = 1500;
    try {
      await Promise.all([1, 2, 3].map(encolar));
      expect(await conClave(g.negocioId)).toBe(1);
      const corrida = trabajador.correr();
      await new Promise((r) => setTimeout(r, 700));
      await encolar();
      expect(await conClave(g.negocioId)).toBe(1);
      expect(await corrida).toMatchObject({ terminados: 1 });
      expect(await conClave(g.negocioId)).toBe(0);
    } finally {
      demora = 0;
    }
  });

  it.each([
    { caso: "termina bien", fallasDelPrimero: 0 },
    { caso: "falla", fallasDelPrimero: 1 },
  ])(
    "RF-TAL-04: si otro trabajador retomó el mensaje y este $caso, la corrida lo anota y sigue con los demás",
    async ({ fallasDelPrimero }) => {
      const [retomado, siguiente] = [await negocio(t), await negocio(t)];
      for (const g of [retomado, siguiente])
        await trabajador.cola.encolar(
          "revisar_ruc",
          { negocio: g.negocioId },
          { unoPorClave: g.negocioId },
        );
      // Mientras corre el primero, su visibilidad vence y otro trabajador lo toma.
      mientrasConsulta = async () => {
        await t.dueno(
          "update pgmq.q_trabajos set vt = clock_timestamp() where message ->> 'clave' = $1",
          [retomado.negocioId],
        );
        await sql.begin(async (tx) => {
          await tx.unsafe("set local role coddvisor_trabajos");
          await tx.unsafe(`select id from cola.tomar(1, ${VISIBILIDAD_EN_SEGUNDOS})`);
        });
      };
      fallas = fallasDelPrimero;
      const registro = vi.spyOn(console, "warn").mockImplementation(() => {});
      try {
        expect(await trabajador.correr()).toEqual({
          tomados: 2,
          terminados: 1,
          reintentados: 0,
          abandonados: 0,
        });
        expect(await conClave(siguiente.negocioId)).toBe(0);
        // El retomado sigue siendo del otro trabajador.
        const delOtro = await t.dueno<{ intento: number }>(
          "select read_ct as intento from pgmq.q_trabajos where message ->> 'clave' = $1",
          [retomado.negocioId],
        );
        expect(delOtro).toEqual([{ intento: 2 }]);
        // En el registro, solo el nombre y el código del error.
        expect(registro.mock.calls).toEqual([
          ["un mensaje ya no está en su intento: PostgresError P0002"],
        ]);
      } finally {
        registro.mockRestore();
        fallas = 0;
        await t.dueno("delete from pgmq.q_trabajos where message ->> 'clave' in ($1, $2)", [
          retomado.negocioId,
          siguiente.negocioId,
        ]);
      }
    },
  );

  it("RF-TAL-04: si en su último intento la cola ya lo archivó y el trabajo falla, la corrida sigue", async () => {
    const [archivado, siguiente] = [await negocio(t), await negocio(t)];
    for (const g of [archivado, siguiente])
      await trabajador.cola.encolar(
        "revisar_ruc",
        { negocio: g.negocioId },
        { unoPorClave: g.negocioId },
      );
    await t.dueno("update pgmq.q_trabajos set read_ct = 2 where message ->> 'clave' = $1", [
      archivado.negocioId,
    ]);
    // En su tercer intento la visibilidad vence, y otra toma lo manda al archivo.
    mientrasConsulta = async () => {
      await t.dueno(
        "update pgmq.q_trabajos set vt = clock_timestamp() where message ->> 'clave' = $1",
        [archivado.negocioId],
      );
      await sql.begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_trabajos");
        await tx.unsafe(`select id from cola.tomar(1, ${VISIBILIDAD_EN_SEGUNDOS})`);
      });
    };
    fallas = 1;
    const registro = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(await trabajador.correr()).toEqual({
        tomados: 2,
        terminados: 1,
        reintentados: 0,
        abandonados: 0,
      });
      expect(await conClave(siguiente.negocioId)).toBe(0);
      expect(await conClave(archivado.negocioId)).toBe(0);
    } finally {
      registro.mockRestore();
      fallas = 0;
      await t.dueno("delete from pgmq.q_trabajos where message ->> 'clave' in ($1, $2)", [
        archivado.negocioId,
        siguiente.negocioId,
      ]);
    }
  });

  it("RF-TAL-20: anonimizar_vencidos encolado corre como coddvisor_trabajos y vacía lo vencido", async () => {
    const g = await negocio(t);
    const { id } = await conPostulacionVencida(g);
    await trabajador.cola.encolar("anonimizar_vencidos", {}, { unoPorClave: CLAVE_DE_ANONIMIZAR });
    const r = await trabajador.correr();
    expect(r.terminados).toBeGreaterThanOrEqual(1);
    expect(r.abandonados).toBe(0);
    expect((await situacion(id))?.situacion).toBe("olvidada");
  });
});
