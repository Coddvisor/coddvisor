// RF-TAL-65 y RF-TAL-16 (R58): borrar la dirección anota desde cuándo cuenta otra vez lo postulado. Quien postula
// mientras el borrado espera un candado postuló antes de que se borrara: no vuelve a contar. Sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import {
  avisoVisible,
  negocio,
  olvidarLocales,
  personaConPerfil,
  postulada,
} from "../postulaciones-apoyo.ts";
import { conectar } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let trabajo: postgres.Sql;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.b.dueno.unsafe(
    "create role prueba_medir login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_medir",
  );
  trabajo = await conectar(`postgres://prueba_medir:prueba@${t.b.base}`);
}, 300_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await trabajo?.end();
  await t?.cerrar();
  await google?.cerrar();
});

it("RF-TAL-65 y RF-TAL-16: quien postula mientras el borrado de la dirección espera no vuelve a contar", async () => {
  const g = await negocio(t);
  const aviso = await avisoVisible(t, g);
  const personas = [];
  for (let i = 0; i < 5; i++) personas.push(await personaConPerfil(t));
  const pedido = await g.n.pedir("/api/talento/olvidarme", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });
  expect(pedido.status).toBe(200);

  // El candado del negocio, el que toman publicar, cerrar y el padrón: el borrado ya empezó y lo espera.
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${g.negocioId}`}, 0))`;
  const borrado = olvidarLocales(g);
  await t.esperarEsperas(1);
  for (const p of personas) await postulada(t, p, aviso);
  await candado`commit`;
  candado.release();
  expect((await borrado).status).toBe(200);

  // Todo ocurrió antes de que la dirección quedara borrada: el borrado cerró las cinco.
  expect(
    await t.dueno("select distinct situacion from empleo.postulacion where negocio_id = $1", [
      g.negocioId,
    ]),
  ).toEqual([{ situacion: "aviso_cerrado" }]);

  // Pasan 20 días para todo por igual.
  await t.b.dueno.begin(async (tx) => {
    await tx.unsafe("set local session_replication_role = replica");
    await tx.unsafe(
      "update empleo.postulacion_evento set ocurrido_en = ocurrido_en - interval '20 days' where postulacion_id in (select id from empleo.postulacion where negocio_id = $1)",
      [g.negocioId],
    );
    await tx.unsafe(
      "update empleo.postulacion set enviada_en = enviada_en - interval '20 days', vence_en = vence_en - interval '20 days' where negocio_id = $1",
      [g.negocioId],
    );
    await tx.unsafe(
      "update control.respuesta_del_negocio set olvidado_en = olvidado_en - interval '20 days', fecha_de_la_medida = fecha_de_la_medida - 20 where negocio_id = $1",
      [g.negocioId],
    );
  });
  await trabajo.begin(async (tx) => {
    await tx.unsafe("set local role coddvisor_trabajos");
    await tx.unsafe("select empleo.trabajo_medir_respuestas(500, null)");
  });
  expect(
    await t.dueno(
      "select porcentaje, dias, es_rapida from control.respuesta_del_negocio where negocio_id = $1",
      [g.negocioId],
    ),
  ).toEqual([{ porcentaje: null, dias: null, es_rapida: false }]);
}, 120_000);
