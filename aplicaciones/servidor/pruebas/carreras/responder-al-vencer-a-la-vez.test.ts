// RF-TAL-23: lo que la persona ya leyó cerrado queda cerrado. El negocio
// responde un segundo antes de que el aviso venza y espera la fila de la
// postulación, que otra operación tiene trabada. Mientras espera, el aviso
// vence y la persona ya lee «terminó su plazo». Cuando la fila se suelta, la
// respuesta no entra: responder decide con la hora de después de la espera, no
// con la hora en que empezó su transacción (hallazgo 1 de la revisión
// adversaria de la solicitud 594). Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  leer,
  negocio,
  personaConPerfil,
  postulada,
  problema,
  responder,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

describe("RF-TAL-23: responder mientras el aviso vence", () => {
  it("RF-TAL-23: si el aviso vence mientras el negocio espera la fila, la respuesta no entra y la persona sigue leyendo terminó su plazo", async () => {
    const duena = await negocio(t);
    const aviso = await avisoVisible(t, duena);
    const id = await postulada(t, await personaConPerfil(t), aviso);
    const { version } = (await (await leer(duena, id)).json()) as { version: number };

    // El aviso vence en un segundo, por el reloj.
    await t.dueno(
      "update empleo.aviso_publicado set vence_en = clock_timestamp() + interval '1 second' where id = $1",
      [aviso],
    );
    const candado = await t.b.dueno.reserve();
    let respuesta: ReturnType<typeof responder>;
    try {
      await candado`begin`;
      await candado`select 1 from empleo.postulacion where id = ${id} for update`;
      // La transacción del negocio empieza con el aviso vigente y se queda
      // esperando la fila.
      respuesta = responder(duena, id, "me_interesa", version);
      await t.esperarEsperas(1);
      // El aviso vence mientras espera: la persona ya lee que terminó.
      await new Promise((listo) => setTimeout(listo, 1_500));
      const [leida] = await t.dueno<{ a_la_vista: string }>(
        `select empleo.postulacion_a_la_vista(p.situacion, p.estado, a.vence_en, a.corregir_hasta) as a_la_vista
           from empleo.postulacion p join empleo.aviso_publicado a on a.id = p.aviso_publicado_id where p.id = $1`,
        [id],
      );
      expect(leida?.a_la_vista).toBe("aviso_vencido");
    } finally {
      await candado`commit`;
      candado.release();
    }

    const r = await respuesta;
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.postulacion_terminada");
    const [fila] = await t.dueno<{ situacion: string }>(
      "select situacion from empleo.postulacion where id = $1",
      [id],
    );
    expect(fila?.situacion).toBe("enviada");
    const eventos = await t.dueno(
      "select 1 from empleo.postulacion_evento where postulacion_id = $1 and quien = 'negocio'",
      [id],
    );
    expect(eventos).toHaveLength(0);
  });
});
