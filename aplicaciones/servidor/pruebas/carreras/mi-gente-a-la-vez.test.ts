// RF-TAL-64 (R57, S1): salir de Mi gente a la vez que otra operación, sobre la
// imagen de Supabase. El orden de cada cruce se fuerza con una pausa o con una
// transacción abierta, y se suelta cuando la otra ya espera: nada depende de la
// velocidad de la máquina. (Revisión adversaria de R57.)
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { baseDeTrabajos } from "../../src/trabajos.ts";
import { postulacionCon } from "../entrevistas-apoyo.ts";
import {
  avisoVisible,
  bloquear,
  olvidarLocales,
  type Persona,
  personaConPerfil,
  postulada,
  reportado,
  resolverRetiro,
  retirarPostulacion,
} from "../postulaciones-apoyo.ts";
import {
  pausarAlCambiarElLlamado,
  pausarAlVaciarLaPostulacion,
  transaccionDetenida,
} from "./pausa.ts";
import { conectar } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let sql: postgres.Sql;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.b.dueno.unsafe(
    "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_trabajos",
  );
  sql = await conectar(`postgres://prueba_trabajos:prueba@${t.b.base}`);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await sql?.end();
  await t?.cerrar();
  await google?.cerrar();
});

/** Una vuelta del trabajo de cada noche, como la corre su proceso (lock_timeout de 5 s). */
const vuelta = () =>
  baseDeTrabajos(sql).enTransaccion((tx) =>
    tx.consultar<{ r: { gente: number } }>(
      "select empleo.trabajo_anonimizar_vencidos(500, null, false) as r",
    ),
  );
const olvidarme = (p: Persona) =>
  p.n.pedir("/api/talento/olvidarme", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });
const LLAMAR = `insert into empleo.llamado (id, mi_gente_id, aviso_publicado_id, llamada_en)
                  values ($1, $2, $3, now() - make_interval(days => $4))`;

/** La persona de esa postulación, guardada en la lista del local. Todavía no hay puerta: se siembra. */
async function guardada(postulacion: string): Promise<string> {
  const [f] = await t.dueno<{ id: string }>(
    `insert into empleo.mi_gente (id, postulacion_id, origen, preguntada_en, responder_hasta)
       values (nucleo.uuid_nuevo(), $1, 'para_la_proxima', now(), now() + interval '30 days')
       returning id`,
    [postulacion],
  );
  const id = f?.id as string;
  await t.dueno(
    `update empleo.mi_gente set situacion = 'guardada', nombre = 'Rosa Quispe', permiso_numero = 1,
            aceptada_en = now(), vence_en = now() + interval '12 months' where id = $1`,
    [id],
  );
  return id;
}
async function llamada(gente: string, aviso: string, haceDias = 0, id?: string): Promise<string> {
  const [n] = await t.dueno<{ id: string }>("select nucleo.uuid_nuevo() as id");
  const suyo = id ?? (n?.id as string);
  await t.dueno(LLAMAR, [suyo, gente, aviso, haceDias]);
  return suyo;
}
/** Una persona en la lista, con un llamado a otro aviso del mismo negocio. */
async function enLaLista() {
  const c = await postulacionCon(t, "para_la_proxima");
  const otro = await avisoVisible(t, c.g);
  const gente = await guardada(c.id);
  return { ...c, otro, gente, llamado: await llamada(gente, otro) };
}
const permisoVencido = (gente: string) =>
  t.dueno(
    "update empleo.mi_gente set vence_en = aceptada_en + interval '1 microsecond' where id = $1",
    [gente],
  );
const terminoHaceMucho = (avisos: string[]) =>
  t.dueno(
    "update empleo.aviso_publicado set publicado_en = now() - interval '900 days', vence_en = now() - interval '800 days' where id = any($1::uuid[])",
    [avisos],
  );
const como = async (gente: string) =>
  (
    await t.dueno(
      `select g.situacion, g.nombre, g.cuenta_id is not null as cuenta,
              array(select l.situacion from empleo.llamado l where l.mi_gente_id = g.id order by l.id) as llamados
         from empleo.mi_gente g where g.id = $1`,
      [gente],
    )
  )[0];
const cruces = async () =>
  (
    await t.dueno<{ n: number }>(
      "select deadlocks::int as n from pg_stat_database where datname = current_database()",
    )
  )[0]?.n ?? 0;
/** Los bloqueos mutuos desde antes: las estadísticas se publican al terminar. */
async function crucesDesde(antes: number) {
  await new Promise((r) => setTimeout(r, 1_200));
  return (await cruces()) - antes;
}
/** Cómo terminó: el estado HTTP, «bien» si es un trabajo, o el código de la base. */
async function fin(p: Promise<unknown>): Promise<string> {
  try {
    const r = await p;
    return r instanceof Response ? String(r.status) : "bien";
  } catch (e) {
    return String((e as { code?: string }).code ?? e);
  }
}

/** La otra ya espera un candado, o terminó sin esperar (lo que se quiere). */
const espereOTermine = (p: Promise<unknown>) => Promise.race([p, t.esperarEsperas(1)]);

describe("RF-TAL-64: Mi gente, dos operaciones a la vez (revisión adversaria de R57, solicitud 1)", () => {
  it("RF-TAL-64, RF-TAL-16: si la invitan mientras pide que la olviden, no queda un llamado vivo con su cuenta", async () => {
    const c = await postulacionCon(t, "para_la_proxima");
    const otro = await avisoVisible(t, c.g);
    const gente = await guardada(c.id);
    const invita = transaccionDetenida(t.b.dueno, (tx) =>
      tx.unsafe(LLAMAR, [crypto.randomUUID(), gente, otro, 0] as never[]),
    );
    await invita.llego;
    const olvido = olvidarme(c.p);
    await t.esperarEsperas(1);
    invita.seguir();
    await invita.p;
    expect((await olvido).status).toBe(200);
    expect(
      await t.dueno(
        "select situacion, cuenta_id is not null as con_cuenta from empleo.llamado where aviso_publicado_id = $1",
        [otro],
      ),
    ).toEqual([{ situacion: "olvidada", con_cuenta: false }]);
  });

  it("RF-TAL-64, RF-TAL-16: olvidar a la persona y borrar el local a la vez terminan los dos, sin esperarse en círculo", async () => {
    const x = await enLaLista();
    expect((await olvidarme(x.g)).status).toBe(200);
    const antes = await cruces();
    const pausa = await pausarAlCambiarElLlamado(t.b.dueno, x.llamado);
    const olvido = fin(olvidarme(x.p));
    await pausa.llego();
    const borrado = fin(olvidarLocales(x.g));
    await espereOTermine(borrado);
    await pausa.soltar();
    expect({
      olvido: await olvido,
      borrado: await borrado,
      cruces: await crucesDesde(antes),
    }).toEqual({
      olvido: "200",
      borrado: "200",
      cruces: 0,
    });
  });

  it("RF-TAL-64, RF-TAL-20: olvidar a la persona mientras el trabajo de noche vence su permiso (fase 9): sin esperarse en círculo", async () => {
    const x = await enLaLista();
    await permisoVencido(x.gente);
    const antes = await cruces();
    const pausa = await pausarAlCambiarElLlamado(t.b.dueno, x.llamado);
    const olvido = fin(olvidarme(x.p));
    await pausa.llego();
    const noche = fin(vuelta());
    await espereOTermine(noche);
    await pausa.soltar();
    expect({ olvido: await olvido, noche: await noche, cruces: await crucesDesde(antes) }).toEqual({
      olvido: "200",
      noche: "bien",
      cruces: 0,
    });
  });

  it("RF-TAL-64, RF-TAL-20: bloquear mientras el trabajo de noche vacía dos llamados suyos (fase 1b): sin esperarse en círculo", async () => {
    const c = await postulacionCon(t, "para_la_proxima");
    const [uno, dos] = [await avisoVisible(t, c.g), await avisoVisible(t, c.g)];
    const gente = await guardada(c.id);
    // Sacar recorre llamado_de_mi_gente, del más nuevo al más viejo; el trabajo, por
    // id. Con pocas filas la base lee la tabla en su orden físico: el más nuevo se
    // inserta primero para que los dos planes den el mismo recorrido.
    const ids = (
      await t.dueno<{ id: string }>(
        "select nucleo.uuid_nuevo() as id from generate_series(1, 2) order by 1",
      )
    ).map((f) => f.id) as [string, string];
    await llamada(gente, dos, 0, ids[1]);
    await llamada(gente, uno, 1, ids[0]);
    await terminoHaceMucho([uno, dos]);
    const antes = await cruces();
    const pausa = await pausarAlCambiarElLlamado(t.b.dueno, ids[1]);
    const bloqueo = fin(bloquear(c.p, c.id));
    await pausa.llego();
    const noche = fin(vuelta());
    await espereOTermine(noche);
    await pausa.soltar();
    expect({
      bloqueo: await bloqueo,
      noche: await noche,
      cruces: await crucesDesde(antes),
    }).toEqual({
      bloqueo: expect.stringMatching(/^20/),
      noche: "bien",
      cruces: 0,
    });
  });

  it("RF-TAL-64, RF-TAL-20: borrar el local mientras el trabajo de noche vacía dos postulaciones de su lista (fase 1): sin esperarse en círculo", async () => {
    const c = await postulacionCon(t, "para_la_proxima");
    const p2 = await postulada(t, await personaConPerfil(t), c.aviso);
    const [primera, segunda] = [c.id, p2].sort() as [string, string];
    // Se guardó antes a quien postuló después.
    const gs = await guardada(segunda);
    const gp = await guardada(primera);
    expect(gs < gp).toBe(true);
    // Ninguna sigue enviada: el local no las traba.
    await t.dueno(
      "update empleo.postulacion set situacion = 'para_la_proxima' where id = $1 and situacion = 'enviada'",
      [p2],
    );
    await terminoHaceMucho([c.aviso]);
    expect((await olvidarme(c.g)).status).toBe(200);
    const antes = await cruces();
    const pausa = await pausarAlVaciarLaPostulacion(t.b.dueno, primera);
    const noche = fin(vuelta());
    await pausa.llego();
    const borrado = fin(olvidarLocales(c.g));
    await espereOTermine(borrado);
    await pausa.soltar();
    expect({
      noche: await noche,
      borrado: await borrado,
      cruces: await crucesDesde(antes),
    }).toEqual({
      noche: "bien",
      borrado: "200",
      cruces: 0,
    });
  });

  it("RF-TAL-64, RF-TAL-20: un llamado trabado por quien bloquea no hace esperar ni deshacer la vuelta del trabajo de noche (fase 1b)", async () => {
    const x = await enLaLista();
    const y = await enLaLista();
    await permisoVencido(y.gente);
    await terminoHaceMucho([x.otro]);
    const pausa = await pausarAlCambiarElLlamado(t.b.dueno, x.llamado);
    const bloqueo = fin(bloquear(x.p, x.id));
    await pausa.llego();
    const desde = performance.now();
    const noche = await fin(vuelta());
    const segundos = (performance.now() - desde) / 1000;
    const deLaOtra = await como(y.gente);
    await pausa.soltar();
    await bloqueo;
    expect({ noche, espero: segundos >= 4, deLaOtra }).toMatchObject({
      noche: "bien",
      espero: false,
      deLaOtra: { situacion: "vencida", nombre: null },
    });
  });
});

describe("RF-TAL-64: cruces que aguantan", () => {
  const FUERA = { situacion: "fuera", nombre: null, cuenta: true };
  const anotadas = async (gente: string) =>
    (
      await t.dueno<{ n: number }>(
        "select count(*)::int as n from control.acceso_retirado where tipo = 'mi_gente' and resumen = encode(sha256(convert_to($1::uuid::text, 'UTF8')), 'hex')",
        [gente],
      )
    )[0]?.n;

  for (const primero of ["persona", "equipo"] as const)
    it(`RF-TAL-64, RF-TAL-17: retirarse y que el equipo retire el aviso a la vez, primero ${primero}: fuera una sola vez`, async () => {
      const x = await enLaLista();
      const caso = await reportado(t, x.aviso);
      const antes = await cruces();
      const pausa = await pausarAlCambiarElLlamado(t.b.dueno, x.llamado);
      const persona = () => fin(retirarPostulacion(x.p, x.id, "para_la_proxima"));
      const equipo = () => fin(resolverRetiro(t, caso));
      const a = primero === "persona" ? persona() : equipo();
      await pausa.llego();
      const b = primero === "persona" ? equipo() : persona();
      await t.esperarEsperas(1);
      await pausa.soltar();
      const r = [await a, await b];
      expect(r).not.toContain("503");
      expect(r).not.toContain("500");
      expect(await como(x.gente)).toEqual({ ...FUERA, llamados: ["fuera"] });
      expect(await anotadas(x.gente)).toBe(1);
      expect(await crucesDesde(antes)).toBe(0);
    });

  it("RF-TAL-64, RF-TAL-13: bloquear y borrar el local a la vez: fuera una sola vez", async () => {
    const x = await enLaLista();
    expect((await olvidarme(x.g)).status).toBe(200);
    const antes = await cruces();
    const pausa = await pausarAlCambiarElLlamado(t.b.dueno, x.llamado);
    const a = fin(bloquear(x.p, x.id));
    await pausa.llego();
    const b = fin(olvidarLocales(x.g));
    await t.esperarEsperas(1);
    await pausa.soltar();
    expect([await a, await b]).toEqual([expect.stringMatching(/^20/), "200"]);
    expect(await como(x.gente)).toEqual({ ...FUERA, llamados: ["fuera"] });
    expect(await anotadas(x.gente)).toBe(1);
    expect(await crucesDesde(antes)).toBe(0);
  });

  it("RF-TAL-64, RF-TAL-13: si la invitan mientras bloquea, el llamado también queda fuera", async () => {
    const c = await postulacionCon(t, "para_la_proxima");
    const otro = await avisoVisible(t, c.g);
    const gente = await guardada(c.id);
    const invita = transaccionDetenida(t.b.dueno, (tx) =>
      tx.unsafe(LLAMAR, [crypto.randomUUID(), gente, otro, 0] as never[]),
    );
    await invita.llego;
    const bloqueo = fin(bloquear(c.p, c.id));
    await t.esperarEsperas(1);
    invita.seguir();
    await invita.p;
    expect(await bloqueo).toMatch(/^20/);
    expect(await como(gente)).toEqual({ ...FUERA, llamados: ["fuera"] });
  });

  it("RF-TAL-64, RF-TAL-13: invitarla mientras está saliendo espera, y se rechaza", async () => {
    const x = await enLaLista();
    const tercero = await avisoVisible(t, x.g);
    const pausa = await pausarAlCambiarElLlamado(t.b.dueno, x.llamado);
    const bloqueo = fin(bloquear(x.p, x.id));
    await pausa.llego();
    const invita = fin(t.dueno(LLAMAR, [crypto.randomUUID(), x.gente, tercero, 0]));
    await t.esperarEsperas(1);
    await pausa.soltar();
    expect(await bloqueo).toMatch(/^20/);
    expect(await invita).toBe("23514");
    expect(await como(x.gente)).toEqual({ ...FUERA, llamados: ["fuera"] });
  });

  it("RF-TAL-64, RF-TAL-20: bloquear mientras vence su permiso (fase 9): el trabajo la salta y no espera", async () => {
    const x = await enLaLista();
    await permisoVencido(x.gente);
    const pausa = await pausarAlCambiarElLlamado(t.b.dueno, x.llamado);
    const bloqueo = fin(bloquear(x.p, x.id));
    await pausa.llego();
    expect(await fin(vuelta())).toBe("bien");
    await pausa.soltar();
    expect(await bloqueo).toMatch(/^20/);
    expect(await como(x.gente)).toEqual({ ...FUERA, llamados: ["fuera"] });
  });
});
