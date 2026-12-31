// Los trabajos de fondo de empleo (R5) con sus manejadores de verdad sobre
// PGlite: revisar_ruc (RF-TAL-04) y anonimizar_vencidos (RF-TAL-20), cada
// transacción con el rol coddvisor_trabajos y sin contexto. la cola de la base
// no entra aquí: es una lista. La cola de punta a punta corre en
// carreras/trabajos-a-la-vez.test.ts, sobre la imagen de Supabase.
import type { ColaDeTrabajos, NombreDeTrabajo } from "@coddvisor/empleo/contratos";
import type {
  BaseDeEmpleo,
  DefinicionDeTrabajo,
  LotesDeTrabajos,
} from "@coddvisor/empleo/servidor";
import { LOTES_POR_DEFECTO, trabajosDeEmpleo } from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { consultasPorPais } from "../src/consultas.ts";
import { LOTES_DEL_TRABAJADOR, leerEntornoDeTrabajosEnElMotor } from "../src/trabajos.ts";
import { cargarEnPGlite } from "./padron-apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  negocio,
  personaConPerfil,
  postulada,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;
let pg: PGlite;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  const x = await escenarioEnPGlite(google);
  e = x;
  pg = x.s.pg;
});

/** La base de los trabajos sobre PGlite: como baseDeTrabajos, con set local role. */
const baseDeTrabajos = (): BaseDeEmpleo => ({
  async enTransaccion(fn) {
    await pg.exec("reset role");
    try {
      return await pg.transaction(async (tx) => {
        await tx.exec("set local role coddvisor_trabajos");
        return fn({
          consultar: async (q, p = []) => (await tx.query(q, [...p])).rows as never[],
        });
      });
    } finally {
      await pg.exec("set role coddvisor_autenticacion");
    }
  },
});

function trabajos(consultas = { PE: consultaFalsaDelRuc() }, lotes?: LotesDeTrabajos) {
  const encolados: { nombre: NombreDeTrabajo; datos: Record<string, string>; clave?: string }[] =
    [];
  const cola: ColaDeTrabajos = {
    async encolar(nombre, datos, opciones) {
      encolados.push({
        nombre,
        datos: { ...datos },
        ...(opciones?.unoPorClave ? { clave: opciones.unoPorClave } : {}),
      });
    },
  };
  const lista = trabajosDeEmpleo({ base: baseDeTrabajos(), consultas, cola, lotes });
  const de = (n: NombreDeTrabajo) => lista.find((t) => t.nombre === n) as DefinicionDeTrabajo;
  return { de, encolados };
}

const situacionDelAviso = async (aviso: string) =>
  (
    await e.dueno<{ s: string }>(
      "select situacion as s from empleo.aviso_publicado where id = $1",
      [aviso],
    )
  )[0]?.s;

const verificaciones = async (negocioId: string) =>
  (
    await e.dueno<{ n: number }>(
      "select count(*)::int as n from control.verificacion_negocio where negocio_id = $1",
      [negocioId],
    )
  )[0]?.n ?? 0;

describe("RF-TAL-04: revisar_ruc vuelve a consultar el RUC", () => {
  it("RF-TAL-04: si el RUC dejó de estar activo y habido, el trabajo anota la consulta y pausa sus avisos", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const consulta = consultaFalsaDelRuc();
    consulta.poner(g.ruc ?? "", "no_habido");
    const { de } = trabajos({ PE: consulta });
    const antes = await verificaciones(g.negocioId);
    const id = crypto.randomUUID();
    expect(await de("revisar_ruc").manejar({ negocio: g.negocioId }, id)).toBe("anotada");
    expect(await situacionDelAviso(aviso)).toBe("pausado");
    expect(await verificaciones(g.negocioId)).toBe(antes + 1);
    // El reintento del mismo trabajo no anota dos veces.
    expect(await de("revisar_ruc").manejar({ negocio: g.negocioId }, id)).toBe("repetida");
    expect(await verificaciones(g.negocioId)).toBe(antes + 1);
  });

  it("RF-TAL-04: con el padrón, un RUC que pasó a baja pausa, y el reintento no anota otra vez", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    await pg.exec("reset role");
    await cargarEnPGlite(pg, [[g.ruc ?? "", "BAJA DE OFICIO", "-"]]);
    await pg.exec("set role coddvisor_autenticacion");
    const { de } = trabajos(consultasPorPais(baseDeTrabajos()) as never);
    const antes = await verificaciones(g.negocioId);
    const id = crypto.randomUUID();
    expect(await de("revisar_ruc").manejar({ negocio: g.negocioId }, id)).toBe("anotada");
    expect(await de("revisar_ruc").manejar({ negocio: g.negocioId }, id)).toBe("repetida");
    expect(await situacionDelAviso(aviso)).toBe("pausado");
    expect(await verificaciones(g.negocioId)).toBe(antes + 1);
  });

  it("RF-TAL-04: con el padrón vencido, no anota ni pausa", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    await pg.exec("reset role");
    await cargarEnPGlite(pg, [[g.ruc ?? "", "BAJA DE OFICIO", "-"]], { dias: 4 });
    await pg.exec("set role coddvisor_autenticacion");
    const { de } = trabajos(consultasPorPais(baseDeTrabajos()) as never);
    const antes = await verificaciones(g.negocioId);
    expect(await de("revisar_ruc").manejar({ negocio: g.negocioId }, crypto.randomUUID())).toBe(
      "sin_consulta",
    );
    expect(await situacionDelAviso(aviso)).toBe("visible");
    expect(await verificaciones(g.negocioId)).toBe(antes);
  });

  it("RF-TAL-04: activo y habido otra vez, el trabajo anota y no pausa nada", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const { de } = trabajos();
    expect(await de("revisar_ruc").manejar({ negocio: g.negocioId }, crypto.randomUUID())).toBe(
      "anotada",
    );
    expect(await situacionDelAviso(aviso)).toBe("visible");
  });

  it("RF-TAL-04: sin consulta del país o sin respuesta, el trabajo termina sin anotar ni pausar", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const antes = await verificaciones(g.negocioId);
    const caida = consultaFalsaDelRuc();
    caida.caida(true);
    expect(
      await trabajos({ PE: caida }).de("revisar_ruc").manejar({ negocio: g.negocioId }, "x"),
    ).toBe("sin_consulta");
    expect(
      await trabajos({} as never)
        .de("revisar_ruc")
        .manejar({ negocio: g.negocioId }, crypto.randomUUID()),
    ).toBe("sin_consulta");
    expect(await situacionDelAviso(aviso)).toBe("visible");
    expect(await verificaciones(g.negocioId)).toBe(antes);
  });

  it("RF-TAL-04: un trabajo sin negocio, o de un negocio que no existe, no hace nada", async () => {
    const { de } = trabajos();
    expect(await de("revisar_ruc").manejar({ negocio: "no-es-un-id" }, "x")).toBe("sin_negocio");
    expect(await de("revisar_ruc").manejar({}, "x")).toBe("sin_negocio");
    expect(await de("revisar_ruc").manejar({ negocio: crypto.randomUUID() }, "x")).toBe(
      "sin_empresa",
    );
  });

  it("RF-TAL-04: el planeador encola un revisar_ruc por negocio con la consulta vieja, con su clave", async () => {
    const g = await negocio(e);
    await avisoVisible(e, g);
    const fresco = trabajos();
    expect(await fresco.de("planear_revision_de_ruc").manejar({}, "x")).toBe("planeados 0");
    await e.dueno("alter table control.verificacion_negocio disable trigger inmutable");
    try {
      await e.dueno(
        "update control.verificacion_negocio set consultado_en = now() - interval '25 hours' where negocio_id = $1",
        [g.negocioId],
      );
    } finally {
      await e.dueno("alter table control.verificacion_negocio enable always trigger inmutable");
    }
    const viejo = trabajos();
    expect(await viejo.de("planear_revision_de_ruc").manejar({}, "x")).toBe("planeados 1");
    expect(viejo.encolados).toEqual([
      { nombre: "revisar_ruc", datos: { negocio: g.negocioId }, clave: g.negocioId },
    ]);
  });
});

describe("RF-TAL-20: anonimizar_vencidos", () => {
  it("RF-TAL-20: vacía la postulación de un aviso que terminó hace más que el plazo y deja la reciente", async () => {
    const g = await negocio(e);
    const viejo = await avisoVisible(e, g);
    const nuevo = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const vieja = await postulada(e, p, viejo);
    const reciente = await postulada(e, p, nuevo);
    await e.dueno(
      `update empleo.aviso_publicado set publicado_en = now() - interval '800 days',
         vence_en = now() - interval '760 days' where id = $1`,
      [viejo],
    );
    const r = await trabajos().de("anonimizar_vencidos").manejar({}, "x");
    expect(r).toMatch(/^vueltas \d+: 1 postulaciones, /);
    const filas = await e.dueno<{ id: string; situacion: string; copia: unknown }>(
      "select id, situacion, copia from empleo.postulacion where id = any($1::uuid[])",
      [[vieja, reciente]],
    );
    const de = (id: string) => filas.find((f) => f.id === id);
    expect(de(vieja)).toMatchObject({ situacion: "olvidada", copia: null });
    expect(de(reciente)?.situacion).not.toBe("olvidada");
    // La segunda corrida no encuentra nada.
    expect(await trabajos().de("anonimizar_vencidos").manejar({}, "x")).toBe(
      "vueltas 1: 0 postulaciones, 0 vistas, 0 perfiles, 0 reportes, 0 invitaciones, 0 del equipo, 0 mensajes a Coddvisor, 0 perfiles de dueñas",
    );
  });
});

describe("RF-TAL-20: el perfil sin uso llega aunque tenga muchos perfiles delante", () => {
  it("RF-TAL-20: si se acaban las vueltas con perfiles por mirar, otra corrida con la misma clave sigue desde ahí y todos se olvidan", async () => {
    const personas = [
      await personaConPerfil(e),
      await personaConPerfil(e),
      await personaConPerfil(e),
      await personaConPerfil(e),
    ];
    const cuentas = personas.map((x) => x.cuenta);
    await e.dueno("alter table control.cuenta disable trigger user");
    await e.dueno("alter table control.sesion disable trigger user");
    try {
      await e.dueno(
        "update control.cuenta set creado_en = now() - interval '800 days' where id = any($1::uuid[])",
        [cuentas],
      );
      await e.dueno(
        "update control.sesion set creado_en = now() - interval '800 days', actualizado_en = now() - interval '800 days' where cuenta_id = any($1::uuid[])",
        [cuentas],
      );
    } finally {
      await e.dueno("alter table control.cuenta enable trigger user");
      await e.dueno("alter table control.sesion enable trigger user");
    }
    const t = trabajos(undefined, {
      ...LOTES_POR_DEFECTO,
      negociosPorRevisar: 200,
      anonimizarPorVuelta: 1,
      vueltasDeAnonimizar: 2,
    });
    const anonimizar = t.de("anonimizar_vencidos");
    await anonimizar.manejar({}, "x");
    let siguientes = 0;
    for (let i = 0; i < 20 && t.encolados.length > 0; i++) {
      const sigue = t.encolados.shift();
      expect(sigue?.nombre).toBe("anonimizar_vencidos");
      // La misma clave que el cron: nunca corren dos a la vez.
      expect(sigue?.clave).toBe("anonimizar_vencidos");
      siguientes += 1;
      await anonimizar.manejar(sigue?.datos ?? {}, "x");
    }
    expect(siguientes).toBeGreaterThan(0);
    const [f] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = any($1::uuid[])",
      [cuentas],
    );
    expect(f?.n).toBe(0);
  });
});

describe("RF-TAL-20: la fase de los perfiles no vuelve a empezar en la misma corrida", () => {
  it("RF-TAL-20: cuando el cursor de los perfiles se acaba, las vueltas siguientes solo hacen las otras fases", async () => {
    const llamadas: unknown[][] = [];
    // Primera vuelta: perfiles hasta el final (cursor vacío) y postulaciones
    // pendientes. Las siguientes: solo postulaciones, hasta que no queda nada.
    const respuestas = [
      { postulaciones: 1, vistas: 0, perfiles: 1, reportes: 0, invitaciones: 0, cursor: null },
      { postulaciones: 1, vistas: 0, perfiles: 0, reportes: 0, invitaciones: 0, cursor: null },
      { postulaciones: 0, vistas: 0, perfiles: 0, reportes: 0, invitaciones: 0, cursor: null },
    ];
    const base: BaseDeEmpleo = {
      async enTransaccion(fn) {
        return fn({
          consultar: async (q, p = []) => {
            // Al final corre aparte el borrado del perfil de las dueñas (RF-TAL-60).
            if (!q.includes("trabajo_anonimizar_vencidos")) return [{ n: 0 }] as never[];
            llamadas.push([...p]);
            return [{ r: respuestas[llamadas.length - 1] }] as never[];
          },
        });
      },
    };
    const lista = trabajosDeEmpleo({
      base,
      consultas: {},
      cola: { encolar: async () => {} },
      lotes: {
        ...LOTES_POR_DEFECTO,
        negociosPorRevisar: 1,
        anonimizarPorVuelta: 10,
        vueltasDeAnonimizar: 5,
      },
    });
    const anonimizar = lista.find((t) => t.nombre === "anonimizar_vencidos") as DefinicionDeTrabajo;
    await anonimizar.manejar({}, "x");
    expect(llamadas.map((p) => p[2])).toEqual([true, false, false]);
  });
});

describe("RF-TAL-47: los mensajes a Coddvisor, en el trabajo de cada noche", () => {
  it("RF-TAL-47, RF-TAL-20: sigue dando vueltas mientras solo queden mensajes por vaciar, y los cuenta", async () => {
    const nada = { postulaciones: 0, vistas: 0, perfiles: 0, reportes: 0, invitaciones: 0 };
    const respuestas = [10, 3, 0].map((mensajes) => ({ ...nada, mensajes, cursor: null }));
    let vuelta = 0;
    const base: BaseDeEmpleo = {
      async enTransaccion(fn) {
        return fn({ consultar: async () => [{ r: respuestas[vuelta++] }] as never[] });
      },
    };
    const lista = trabajosDeEmpleo({
      base,
      consultas: {},
      cola: { encolar: async () => {} },
      lotes: {
        ...LOTES_POR_DEFECTO,
        negociosPorRevisar: 1,
        anonimizarPorVuelta: 10,
        vueltasDeAnonimizar: 5,
      },
    });
    const anonimizar = lista.find((t) => t.nombre === "anonimizar_vencidos") as DefinicionDeTrabajo;
    expect(await anonimizar.manejar({}, "x")).toBe(
      "vueltas 3: 0 postulaciones, 0 vistas, 0 perfiles, 0 reportes, 0 invitaciones, 0 del equipo, 13 mensajes a Coddvisor, 0 perfiles de dueñas",
    );
  });
});

describe("RF-TAL-65: medir_respuestas", () => {
  it("RF-TAL-65: corre una vez al día, y mide lo que cumplió sus días", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    for (let i = 0; i < 5; i++) await postulada(e, await personaConPerfil(e), aviso);
    await e.dueno(
      "update empleo.postulacion set enviada_en = enviada_en - interval '20 days', vence_en = vence_en - interval '20 days'",
    );
    const { de, encolados } = trabajos();
    const medir = de("medir_respuestas");
    expect(medir.cada).toMatch(/^\d+ \d+ \* \* \*$/);
    expect(await medir.manejar({}, "x")).toBe("vueltas 1: 1 negocios");
    expect(encolados).toEqual([]);
    const cifra = () =>
      e.dueno<{ porcentaje: number; version: number }>(
        "select porcentaje, version from control.respuesta_del_negocio where negocio_id = $1",
        [g.negocioId],
      );
    expect(await cifra()).toEqual([{ porcentaje: 0, version: 1 }]);
    // El reintento del mismo día no toca nada.
    expect(await medir.manejar({}, "x")).toBe("vueltas 1: 0 negocios");
    expect(await cifra()).toEqual([{ porcentaje: 0, version: 1 }]);
  });

  it("RF-TAL-65: si se acaban sus vueltas, encola lo que sigue desde su cursor y con la misma clave", async () => {
    const cursores = [crypto.randomUUID(), crypto.randomUUID(), null];
    const desde: unknown[] = [];
    const base: BaseDeEmpleo = {
      async enTransaccion(fn) {
        return fn({
          consultar: async (_q, p = []) => {
            desde.push(p[1]);
            return [{ r: { negocios: 1, cursor: cursores[desde.length - 1] } }] as never[];
          },
        });
      },
    };
    const encolados: unknown[][] = [];
    const lista = trabajosDeEmpleo({
      base,
      consultas: {},
      cola: { encolar: async (...a) => void encolados.push(a) },
      lotes: { ...LOTES_POR_DEFECTO, vueltasDeMedir: 2 },
    });
    const medir = lista.find((x) => x.nombre === "medir_respuestas") as DefinicionDeTrabajo;
    await medir.manejar({}, "x");
    expect(encolados).toEqual([
      ["medir_respuestas", { desde: cursores[1] }, { unoPorClave: "medir_respuestas" }],
    ]);
    await medir.manejar({ desde: cursores[1] }, "x");
    expect(desde).toEqual([null, cursores[0], cursores[1]]);
    expect(encolados).toHaveLength(1);
  });
});

describe("RNF-SEG-02: la función trabajos lee su entorno", () => {
  // Hasta T18 (R9), estos casos eran del proceso de pg-boss.
  const url = "postgres://trabajos@base/postgres";
  const secreto = "un-secreto-de-trabajos-de-mas-de-32-letras";
  const leer = (env: Record<string, string>) => leerEntornoDeTrabajosEnElMotor(env);

  it("RNF-SEG-02: sin BASE_DE_DATOS_URL_TRABAJOS no arranca, y el error no dice el valor", () => {
    expect(() => leer({ TRABAJOS_SECRETO: secreto })).toThrow("BASE_DE_DATOS_URL_TRABAJOS");
    const mala = "mysql://usuario:clave-que-no-se-dice@base";
    expect(() => leer({ BASE_DE_DATOS_URL_TRABAJOS: mala, TRABAJOS_SECRETO: secreto })).toThrow(
      /^(?!.*clave-que-no-se-dice).*BASE_DE_DATOS_URL_TRABAJOS/,
    );
  });

  it("RNF-SEG-02: sin TRABAJOS_SECRETO, o con uno que no cabe en un encabezado, no arranca y no dice el valor", () => {
    expect(() => leer({ BASE_DE_DATOS_URL_TRABAJOS: url })).toThrow("TRABAJOS_SECRETO");
    expect(() =>
      leer({ BASE_DE_DATOS_URL_TRABAJOS: url, TRABAJOS_SECRETO: `${secreto}\n` }),
    ).toThrow(/^(?!.*un-secreto-de-trabajos).*TRABAJOS_SECRETO/);
    expect(() => leer({ BASE_DE_DATOS_URL_TRABAJOS: url, TRABAJOS_SECRETO: "corto" })).toThrow(
      "TRABAJOS_SECRETO",
    );
  });

  it("RNF-SEG-02: los lotes tienen su valor por defecto y su tope, y anonimizar hace una vuelta por mensaje", () => {
    const e = leer({ BASE_DE_DATOS_URL_TRABAJOS: url, TRABAJOS_SECRETO: secreto });
    expect([e.TRABAJOS_NEGOCIOS_POR_REVISAR, e.TRABAJOS_ANONIMIZAR_POR_VUELTA]).toEqual([200, 500]);
    expect(
      leer({
        BASE_DE_DATOS_URL_TRABAJOS: url,
        TRABAJOS_SECRETO: secreto,
        TRABAJOS_ANONIMIZAR_POR_VUELTA: "100",
      }).TRABAJOS_ANONIMIZAR_POR_VUELTA,
    ).toBe(100);
    expect(() =>
      leer({
        BASE_DE_DATOS_URL_TRABAJOS: url,
        TRABAJOS_SECRETO: secreto,
        TRABAJOS_NEGOCIOS_POR_REVISAR: "0",
      }),
    ).toThrow("TRABAJOS_NEGOCIOS_POR_REVISAR");
    expect(LOTES_DEL_TRABAJADOR.vueltasDeAnonimizar).toBe(1);
    expect(LOTES_DEL_TRABAJADOR.vueltasDeMedir).toBe(1);
  });

  it("RF-TAL-52: sin lo del correo de las invitaciones arranca igual; vacío es lo mismo que no estar", () => {
    const minimo = { BASE_DE_DATOS_URL_TRABAJOS: url, TRABAJOS_SECRETO: secreto };
    const vacio = leer({
      ...minimo,
      CORREO_DEL_EQUIPO_LLAVE: " ",
      CORREO_DEL_EQUIPO_DIRECCION: "",
      TALENTO_ORIGEN: "",
      TALENTO_PAIS: "",
    });
    for (const e of [leer(minimo), vacio])
      expect([
        e.CORREO_DEL_EQUIPO_LLAVE,
        e.CORREO_DEL_EQUIPO_DIRECCION,
        e.TALENTO_ORIGEN,
        e.TALENTO_PAIS,
      ]).toEqual([undefined, undefined, undefined, undefined]);
    // Uno mal escrito sí la detiene, y no dice su valor.
    expect(() => leer({ ...minimo, TALENTO_ORIGEN: "http://malo.example.com" })).toThrow(
      /^(?!.*malo).*TALENTO_ORIGEN/,
    );
  });
});
