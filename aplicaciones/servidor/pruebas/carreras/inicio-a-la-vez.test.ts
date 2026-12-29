// R51 (RF-TAL-58): lo que otra persona confirma justo mientras Inicio lee. Inicio se detiene en un punto fijo con un
// candado de tabla que toma la prueba; el cambio se confirma, y se suelta. Así el cruce sale siempre, no por suerte.
import { MIRAR_RAZONES_SOCIALES } from "@coddvisor/base/pruebas";
import { InicioDelNegocio } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { aceptada, postulacionCon } from "../entrevistas-apoyo.ts";
import {
  avisoEnviado,
  equipo,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let e: TalentoEnSupabase;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await talentoEnSupabase(google, undefined, false, { esperaPorUnCandado: "20s" });
});
afterAll(async () => {
  await e?.cerrar();
  vi.unstubAllGlobals();
  await google?.cerrar();
});

const pedir = (g: Persona) => g.n.pedir("/api/talento/negocio/inicio");
async function leido(r: Response) {
  expect(r.status, await r.clone().text()).toBe(200);
  return InicioDelNegocio.parse(await r.json());
}

/** Inicio se detiene al leer la tabla; corre el cambio (en la conexión que la traba, o por rutas) y sigue. */
async function mientrasLee(
  g: Persona,
  tabla: string,
  cambio: (tx: postgres.ReservedSql) => Promise<unknown>,
) {
  const tx = await e.b.dueno.reserve();
  try {
    await tx`begin`;
    await tx.unsafe(`lock table ${tabla} in access exclusive mode`);
    const respuesta = pedir(g);
    await e.esperarEsperas(1);
    await cambio(tx);
    await tx`commit`;
    return await leido(await respuesta);
  } finally {
    await tx`rollback`.catch(() => {});
    tx.release();
  }
}
// Las funciones de permisos la leen al empezar la sentencia, con su foto ya tomada y antes de las dos puertas.
const AL_EMPEZAR = "identidad.permiso_de_rol";
// Solo la lee empleo.pendientes_del_negocio: hoy el plan llama antes a empleo.proxima_entrevista_del_negocio.
const ENTRE_LAS_DOS_PUERTAS = "empleo.aviso_publicado";

describe("RF-TAL-58: Inicio, mientras otra persona cambia lo que lee", () => {
  it("RF-TAL-58: si el aviso se publica y alguien postula mientras se lee, quien espera tiene su aviso", async () => {
    const g = await negocio(e);
    const { id: aviso } = await avisoEnviado(g);
    const p = await personaConPerfil(e);
    await equipo(e);
    const r = await mientrasLee(g, AL_EMPEZAR, async () => {
      await avisoAprobado(aviso);
      await postulada(e, p, aviso);
    });
    // Una foto u otra: o nadie espera, o espera una y «Revisar postulantes» lleva a su aviso.
    expect([
      { esperan: 0, avisoQueLleva: null },
      { esperan: 1, avisoQueLleva: aviso },
    ]).toContainEqual({ esperan: r.revisa?.esperan, avisoQueLleva: r.revisa?.avisoQueLleva });
  });

  it.each([
    ["bloquea al negocio", "select * from empleo.bloquear_negocio($1, $2)"],
    ["retira su postulación", "select * from empleo.retirar_postulacion($1, $2, 'me_interesa')"],
  ])(
    "RF-TAL-58: si la persona %s entre las dos puertas, la entrevista y «postularon» cuentan lo mismo",
    async (_, sql) => {
      const { g, p, id } = await postulacionCon(e);
      await aceptada(g, p, id);
      const r = await mientrasLee(g, ENTRE_LAS_DOS_PUERTAS, async (tx) => {
        await tx`select portero.abrir_persona(${e.entorno.PORTERO_LLAVE}, ${p.cuenta})`;
        await tx.unsafe(sql, [crypto.randomUUID(), id]);
      });
      const visto = {
        postularon: r.revisa?.postularon,
        entrevistas: r.revisa?.entrevistas.cuantas,
        nombre: r.revisa?.entrevistas.proxima?.primerNombre ?? null,
      };
      // Una foto u otra, nunca una mitad de cada una.
      expect([
        { postularon: 1, entrevistas: 1, nombre: "Lucía" },
        { postularon: 0, entrevistas: 0, nombre: null },
      ]).toContainEqual(visto);
      // La siguiente lectura ya no la muestra.
      expect((await leido(await pedir(g))).revisa).toMatchObject({
        postularon: 0,
        entrevistas: { cuantas: 0, proxima: null },
      });
    },
  );

  it("RF-TAL-58: Inicio no traba a quien escribe: solo toma AccessShare", async () => {
    const { g, p, id } = await postulacionCon(e);
    await aceptada(g, p, id);
    let modos: string[] = [];
    await mientrasLee(g, ENTRE_LAS_DOS_PUERTAS, async () => {
      modos = (
        await e.dueno<{ m: string }>(
          `select distinct locktype || ' ' || mode as m from pg_locks where granted and pid in
             (select pid from pg_locks where not granted) order by 1`,
        )
      ).map((f) => f.m);
    });
    expect(modos).toEqual(["relation AccessShareLock", "virtualxid ExclusiveLock"]);
  });
});

async function avisoAprobado(aviso: string) {
  const n = await equipo(e);
  const [caso] = await e.dueno<{ id: string }>(
    "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
    [aviso],
  );
  await e.dueno(MIRAR_RAZONES_SOCIALES);
  const r = await n.pedir(`/api/equipo/talento/revisiones/${caso?.id}/resolver`, {
    method: "POST",
    body: JSON.stringify({ decision: "aprobar" }),
  });
  expect(r.status, await r.clone().text()).toBe(200);
}
