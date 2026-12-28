// RF-TAL-20 y RF-TAL-17, sobre la imagen de Supabase (PostgreSQL 17), con el
// rol de los trabajos: anonimizar (fase 3, el perfil sin uso) y retirar un
// aviso reportado a la vez terminan los dos, sin deadlock. Antes, el trabajo
// trababa las postulaciones de una persona y esperaba las de la siguiente,
// mientras retirar las trababa en orden de id. El orden se fuerza con
// candados y una pausa, sin esperas por suerte. (Revisión adversaria de R5.)
// Desde R34, también con un aviso que el negocio ya cerró: el trabajo lo vacía
// (fase 1) mientras el equipo lo retira.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { baseDeTrabajos } from "../../src/trabajos.ts";
import { Navegador } from "../apoyo.ts";
import {
  avisoVisible,
  cerrarAviso,
  equipo,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
  reportado,
  resolverRetiro,
} from "../postulaciones-apoyo.ts";
import { LA_POSTULACION } from "./cierre-a-la-vez-apoyo.ts";
import { pausarAlOlvidarElPerfil, pausarAlVaciarLaPostulacion } from "./pausa.ts";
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

/** Una vuelta de anonimizar_vencidos como la corre el proceso de los trabajos. */
const vuelta = () =>
  baseDeTrabajos(sql).enTransaccion((tx) =>
    tx.consultar<{ r: { perfiles: number } }>(
      "select empleo.trabajo_anonimizar_vencidos(500, null) as r",
    ),
  );

/** La cuenta y sus sesiones nacieron hace 800 días: su perfil quedó sin uso. */
async function sinUso(cuentas: string[]) {
  await t.b.dueno.begin(async (tx) => {
    await tx.unsafe("alter table control.cuenta disable trigger user");
    await tx.unsafe("alter table control.sesion disable trigger user");
    await tx.unsafe(
      "update control.cuenta set creado_en = now() - interval '800 days' where id = any($1::uuid[])",
      [cuentas],
    );
    await tx.unsafe(
      "update control.sesion set creado_en = now() - interval '800 days', actualizado_en = now() - interval '800 days' where cuenta_id = any($1::uuid[])",
      [cuentas],
    );
    await tx.unsafe("alter table control.cuenta enable trigger user");
    await tx.unsafe("alter table control.sesion enable trigger user");
  });
}

/** Cuántos deadlocks cortó la base desde que empezó. */
const deadlocks = async () =>
  (
    await t.dueno<{ n: number }>(
      "select deadlocks::int as n from pg_stat_database where datname = current_database()",
    )
  )[0]?.n ?? 0;

/** El aviso se cerró hace tantos días. La fecha la cuida la base: se apaga su disparador un momento. */
async function seCerroHace(aviso: string, dias: number) {
  await t.b.dueno.begin(async (tx) => {
    await tx.unsafe("alter table empleo.aviso_publicado disable trigger cerrado_en_al_cambiar");
    await tx.unsafe(
      "update empleo.aviso_publicado set publicado_en = now() - make_interval(days => $2 + 30), cerrado_en = now() - make_interval(days => $2) where id = $1",
      [aviso, dias],
    );
    await tx.unsafe(
      "alter table empleo.aviso_publicado enable always trigger cerrado_en_al_cambiar",
    );
  });
}

const ordenadas = (a: Persona, b: Persona) => (a.cuenta < b.cuenta ? [a, b] : [b, a]);

describe("RF-TAL-20 y RF-TAL-17: anonimizar contra retirar", () => {
  it("RF-TAL-20 y RF-TAL-17: anonimizar perfiles sin uso y retirar el aviso a la vez terminan los dos, sin deadlock", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const revisor = await equipo(t);
    // A se olvida primero (cuenta menor); la postulación de C es la menor (retirar la traba primero).
    const [A, C] = ordenadas(await personaConPerfil(t), await personaConPerfil(t)) as [
      Persona,
      Persona,
    ];
    const pc = await postulada(t, C, aviso);
    const pa = await postulada(t, A, aviso);
    expect(pc < pa).toBe(true);
    const reporte = await new Navegador(t.app).pedir(
      `/api/talento/publico/avisos/${aviso}/reportes`,
      {
        method: "POST",
        headers: { "cf-connecting-ip": "192.0.2.200" },
        body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "no_es_un_trabajo" }),
      },
    );
    expect(reporte.status).toBe(202);
    const [caso] = await t.dueno<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'reporte' and situacion = 'pendiente'",
      [aviso],
    );
    await sinUso([A.cuenta, C.cuenta]);

    const antes = await deadlocks();
    // 1. El trabajo traba la postulación de A y se detiene en su perfil.
    const pausa = await pausarAlOlvidarElPerfil(t.b.dueno, A.cuenta);
    const trabajo = vuelta();
    await pausa.llego();
    // 2. Retirar traba la de C (la menor) y espera la de A.
    const retirar = revisor.pedir(`/api/equipo/talento/revisiones/${caso?.id}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "rechazar", motivo: "no_es_un_trabajo" }),
    });
    await t.esperarEsperas(1);
    // 3. El trabajo sigue: termina con A y pide la postulación de C.
    await pausa.soltar();
    const [rt, rr] = await Promise.allSettled([trabajo, retirar]);

    const errorDelTrabajo = rt.status === "rejected" ? String(rt.reason) : null;
    const retiro =
      rr.status === "fulfilled" ? `${rr.value.status} ${await rr.value.text()}` : String(rr.reason);
    await new Promise((r) => setTimeout(r, 600)); // las estadísticas se publican al terminar
    expect({
      errorDelTrabajo,
      retiro: retiro.slice(0, 3),
      deadlocks: (await deadlocks()) - antes,
    }).toEqual({ errorDelTrabajo: null, retiro: "200", deadlocks: 0 });
  });

  /** Un aviso reportado que se cerró hace más que el plazo, con dos personas; sus postulaciones por id. */
  async function cerradoYVencido() {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const ids = [];
    for (let i = 0; i < 2; i++) ids.push(await postulada(t, await personaConPerfil(t), aviso));
    const caso = await reportado(t, aviso);
    const cierre = await cerrarAviso(g, aviso);
    expect(cierre.status, await cierre.clone().text()).toBe(200);
    await seCerroHace(aviso, 731);
    const [menor, mayor] = ids.sort() as [string, string];
    return { aviso, caso, menor, mayor };
  }
  /** Cómo quedaron el aviso y sus postulaciones. */
  const quedo = async (aviso: string) =>
    (
      await t.dueno<{ aviso: string; dias: number; postulaciones: string[] }>(
        `select a.situacion as aviso, extract(day from now() - p.cerrado_en)::int as dias,
                (select array_agg(x.situacion order by x.id) from empleo.postulacion x where x.aviso_publicado_id = a.id) as postulaciones
           from empleo.aviso a join empleo.aviso_publicado p on p.id = a.id where a.id = $1`,
        [aviso],
      )
    )[0];

  it("RF-TAL-20 y RF-TAL-17: si el trabajo ya vacía un aviso cerrado, retirarlo lo espera, y los dos terminan", async () => {
    const { aviso, caso, menor } = await cerradoYVencido();
    const antes = await deadlocks();
    // 1. El trabajo traba la primera postulación y se detiene ahí.
    const pausa = await pausarAlVaciarLaPostulacion(t.b.dueno, menor);
    const trabajo = vuelta();
    await pausa.llego();
    // 2. Retirar cierra el aviso y su cara pública, y espera esa postulación.
    const retiro = resolverRetiro(t, caso);
    await t.esperarEsperas(1);
    // 3. El trabajo sigue con la segunda y después marca el aviso, que ya está trabado: lo salta.
    await pausa.soltar();
    await trabajo;
    const r = await retiro;
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await quedo(aviso)).toEqual({
      aviso: "rechazado",
      dias: 731,
      postulaciones: ["olvidada", "olvidada"],
    });
    // La próxima vuelta lo marca vaciado: el retiro no le corrió la fecha.
    await vuelta();
    const [cara] = await t.dueno<{ vaciado: boolean }>(
      "select vaciado_en is not null as vaciado from empleo.aviso_publicado where id = $1",
      [aviso],
    );
    expect(cara?.vaciado).toBe(true);
    await new Promise((x) => setTimeout(x, 600)); // las estadísticas se publican al terminar
    expect((await deadlocks()) - antes).toBe(0);
  });

  it("RF-TAL-20 y RF-TAL-17: si el retiro llegó antes, el trabajo no lo espera y vacía en la vuelta siguiente", async () => {
    const { aviso, caso, mayor } = await cerradoYVencido();
    // Otra operación tiene la segunda postulación: el retiro queda a medias, con la primera trabada.
    const candado = await t.b.dueno.reserve();
    try {
      await candado`begin`;
      await candado.unsafe(LA_POSTULACION, [mayor]);
      const retiro = resolverRetiro(t, caso);
      await t.esperarEsperas(1);
      await vuelta();
      // Las dos están trabadas: la vuelta terminó sin vaciarlas y sin esperar.
      expect((await quedo(aviso))?.postulaciones).toEqual(["aviso_cerrado", "aviso_cerrado"]);
      await candado`commit`;
      const r = await retiro;
      expect(r.status, await r.clone().text()).toBe(200);
    } finally {
      candado.release();
    }
    await vuelta();
    expect(await quedo(aviso)).toEqual({
      aviso: "rechazado",
      dias: 731,
      postulaciones: ["olvidada", "olvidada"],
    });
  });
});
