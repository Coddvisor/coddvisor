// R28 (RF-TAL-17 y RF-TAL-13): el equipo retira un aviso mientras el negocio
// escribe, mientras alguien postula y mientras la persona bloquea. Cada prueba
// traba antes la fila que las dos necesitan y pone a las dos en fila, en un
// orden y en el otro: pase quien pase primero, después del retiro no queda
// nada abierto para el negocio, y nadie se queda trabado. Corre sobre la
// imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { escribir, postulacionCon } from "../entrevistas-apoyo.ts";
import {
  avisoVisible,
  bloquear,
  leer,
  negocio,
  personaConPerfil,
  postulada,
  postular,
  problema,
  reportado,
  resolverRetiro,
} from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

const RETIRADO = "talento.errores.aviso_retirado_por_el_equipo";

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

/** Con esa fila trabada, pone en fila a la primera y después a la segunda, y suelta. */
async function enFila(
  trabar: string,
  id: string,
  primera: () => Promise<Response>,
  segunda: () => Promise<Response>,
): Promise<[Response, Response]> {
  const candado = await t.b.dueno.reserve();
  try {
    await candado`begin`;
    await candado.unsafe(trabar, [id]);
    const una = primera();
    await t.esperarEsperas(1);
    const otra = segunda();
    await t.esperarEsperas(2);
    await candado`commit`;
    return await Promise.all([una, otra]);
  } finally {
    candado.release();
  }
}
const LA_POSTULACION = "select 1 from empleo.postulacion where id = $1 for update";
const LA_PERSONA =
  "select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('empleo.persona|' || $1::text, 0))";
const EL_AVISO = "select 1 from empleo.aviso_publicado where id = $1 for update";

const esElRetiro = async (r: Response) => {
  expect(r.status, await r.clone().text()).toBe(409);
  expect((await problema(r)).clave).toBe(RETIRADO);
};

describe("RF-TAL-17: retirar un aviso a la vez que otra cosa", () => {
  it("RF-TAL-17: si el retiro pasa primero, el mensaje del negocio que esperaba no sale", async () => {
    const { g, aviso, id } = await postulacionCon(t);
    const caso = await reportado(t, aviso);
    const [retiro, mensaje] = await enFila(
      LA_POSTULACION,
      id,
      () => resolverRetiro(t, caso),
      () => escribir(g, "negocio", id, "Hola"),
    );
    expect(retiro.status, await retiro.clone().text()).toBe(200);
    await esElRetiro(mensaje);
    const [m] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.mensaje where postulacion_id = $1",
      [id],
    );
    expect(m?.n).toBe(0);
  });

  it("RF-TAL-17: si el mensaje pasa primero, sale, y el siguiente ya no", async () => {
    const { g, aviso, id } = await postulacionCon(t);
    const caso = await reportado(t, aviso);
    const [mensaje, retiro] = await enFila(
      LA_POSTULACION,
      id,
      () => escribir(g, "negocio", id, "Hola"),
      () => resolverRetiro(t, caso),
    );
    expect(mensaje.status, await mensaje.clone().text()).toBe(201);
    expect(retiro.status, await retiro.clone().text()).toBe(200);
    await esElRetiro(await escribir(g, "negocio", id, "Sigo aquí"));
  });

  it.each(["retirar", "postular"])(
    "RF-TAL-17: retirar y postular a la vez, primero %s: ninguna postulación queda abierta para el negocio",
    async (primero) => {
      const g = await negocio(t);
      const aviso = await avisoVisible(t, g);
      const p = await personaConPerfil(t);
      const caso = await reportado(t, aviso);
      const retirar = () => resolverRetiro(t, caso);
      const envia = () => postular(t, p, aviso);
      const [a, b] =
        primero === "retirar"
          ? await enFila(EL_AVISO, aviso, retirar, envia)
          : await enFila(EL_AVISO, aviso, envia, retirar);
      const [retiro, envio] = primero === "retirar" ? [a, b] : [b, a];
      expect(retiro.status, await retiro.clone().text()).toBe(200);
      const filas = await t.dueno<{ id: string }>(
        "select id from empleo.postulacion where aviso_publicado_id = $1",
        [aviso],
      );
      // Si alcanzó a entrar, el negocio no la abre; si no, no quedó nada.
      if (envio.status === 201) {
        expect(filas).toHaveLength(1);
        await esElRetiro(await leer(g, filas[0]?.id ?? ""));
      } else {
        expect(envio.status, await envio.clone().text()).toBe(404);
        expect(filas).toHaveLength(0);
      }
      const lista = await g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`);
      expect(((await lista.json()) as { postulaciones: unknown[] }).postulaciones).toEqual([]);
    },
  );
});

describe("RF-TAL-13 y RF-TAL-17: el negocio, bloqueado y su aviso retirado a la vez", () => {
  it.each(["retirar", "bloquear"])(
    "RF-TAL-13 y RF-TAL-17: primero %s: las dos pasan, sin trabarse, y el negocio lee lo mismo que si la persona se hubiera retirado",
    async (primero) => {
      const { g, p, aviso, id } = await postulacionCon(t);
      const otra = await postulada(t, p, await avisoVisible(t, g));
      const caso = await reportado(t, aviso);
      const retirar = () => resolverRetiro(t, caso);
      // Bloquea desde la otra postulación: las dos operaciones llegan a la misma por caminos distintos.
      const bloquea = () => bloquear(p, otra);
      const [a, b] =
        primero === "retirar"
          ? await enFila(LA_POSTULACION, id, retirar, bloquea)
          : await enFila(LA_POSTULACION, id, bloquea, retirar);
      expect(a.status, await a.clone().text()).toBe(200);
      expect(b.status, await b.clone().text()).toBe(200);
      // No el retiro del equipo: quien se retiró sigue en 404, y la diferencia delataría el bloqueo.
      for (const x of [id, otra]) {
        const r = await leer(g, x);
        expect(r.status, await r.clone().text()).toBe(404);
        expect((await problema(r)).clave).toBe("talento.errores.postulacion_no_encontrada");
      }
    },
  );
});

describe("RF-TAL-13: bloquear al negocio y postular a otro de sus avisos a la vez", () => {
  it("RF-TAL-13: si el bloqueo pasa primero, la postulación que esperaba no se envía", async () => {
    const { g, p, id } = await postulacionCon(t);
    const otro = await avisoVisible(t, g);
    const [fila] = await t.dueno<{ cuenta_id: string }>(
      "select cuenta_id from empleo.postulacion where id = $1",
      [id],
    );
    const [bloqueo, envio] = await enFila(
      LA_PERSONA,
      fila?.cuenta_id ?? "",
      () => bloquear(p, id),
      () => postular(t, p, otro),
    );
    expect(bloqueo.status, await bloqueo.clone().text()).toBe(200);
    expect(envio.status, await envio.clone().text()).toBe(409);
    expect((await problema(envio)).clave).toBe("talento.errores.usted_bloqueo_al_negocio");
  });
});
