// RF-TAL-11, 13 y 14: lo ajeno no existe. Otro negocio no propone, no cancela,
// no ve el seguimiento, no pide el celular ni lee o escribe la conversación de
// una postulación a un aviso que no es suyo (CV064); otra persona no acepta ni
// cancela la entrevista ni lee o escribe la conversación de otra (CV043). Todo
// responde 404, igual que lo que no existe, y nada personal sale en la respuesta.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aceptada,
  aceptar,
  cancelarDelNegocio,
  cancelarMia,
  contacto,
  escribir,
  mensajes,
  miEntrevista,
  postulacionCon,
  proponer,
  seguimiento,
} from "./entrevistas-apoyo.ts";
import {
  type Escenario,
  escenarioEnPGlite,
  negocio,
  PERFIL_COMPLETO,
  personaConPerfil,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  e = await escenarioEnPGlite(google);
});

const nadaPersonal = async (r: Response, clave: string) => {
  expect(r.status).toBe(404);
  const texto = await r.text();
  for (const dato of [PERFIL_COMPLETO.nombre, PERFIL_COMPLETO.celular, "Jirón Secreto"])
    expect(texto).not.toContain(dato);
  expect(JSON.parse(texto)).toMatchObject({ clave });
};

describe("RF-TAL-14: otro negocio no toca la entrevista (CV064)", () => {
  it("RF-TAL-14: el negocio de al lado no propone, no cancela, no ve el seguimiento ni pide el celular", async () => {
    const { g, p, id } = await postulacionCon(e);
    const entrevista = await aceptada(g, p, id);
    const vecino = await negocio(e);
    const NO = "talento.errores.postulacion_no_encontrada";
    await nadaPersonal(await proponer(vecino, id), NO);
    await nadaPersonal(await seguimiento(vecino, id), NO);
    await nadaPersonal(await contacto(vecino, id), NO);
    await nadaPersonal(await cancelarDelNegocio(vecino, entrevista, 2), NO);
    // Sigue aceptada para la dueña y la persona.
    expect((await miEntrevista(p, id))?.situacion).toBe("aceptada");
    expect((await contacto(g, id)).status).toBe(200);
    const [vistas] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where negocio_id = $1",
      [vecino.negocioId],
    );
    expect(vistas?.n).toBe(0);
  });

  it("RF-TAL-13: el negocio de al lado no lee ni escribe la conversación", async () => {
    const { g, id } = await postulacionCon(e);
    expect((await escribir(g, "negocio", id, "Hola")).status).toBe(201);
    const vecino = await negocio(e);
    const NO = "talento.errores.postulacion_no_encontrada";
    await nadaPersonal(await mensajes(vecino, "negocio", id), NO);
    await nadaPersonal(await escribir(vecino, "negocio", id, "Hola"), NO);
  });
});

describe("RF-TAL-14: otra persona no toca la entrevista ajena (CV043)", () => {
  it("RF-TAL-14: otra persona no acepta, no cancela ni ve la entrevista; no lee ni escribe la conversación", async () => {
    const { g, p, id } = await postulacionCon(e);
    const r = await proponer(g, id);
    const { id: entrevista } = (await r.json()) as { id: string };
    const version = (await miEntrevista(p, id))?.version ?? 0;
    expect((await escribir(g, "negocio", id, "Hola")).status).toBe(201);
    const otra = await personaConPerfil(e, { nombre: "Beto Huamán" });

    await nadaPersonal(
      await aceptar(otra, entrevista, version),
      "talento.errores.entrevista_no_encontrada",
    );
    await nadaPersonal(
      await cancelarMia(otra, entrevista, version),
      "talento.errores.entrevista_no_encontrada",
    );
    const NO = "talento.errores.postulacion_no_encontrada";
    await nadaPersonal(await otra.n.pedir(`/api/talento/mis-postulaciones/${id}`), NO);
    await nadaPersonal(await mensajes(otra, "persona", id), NO);
    await nadaPersonal(await escribir(otra, "persona", id, "Hola"), NO);
    expect((await miEntrevista(p, id))?.situacion).toBe("propuesta");
  });

  it("RF-TAL-14: una persona sin negocio activo no entra a las rutas del negocio", async () => {
    const { p, id } = await postulacionCon(e);
    expect((await proponer(p, id)).status).toBe(404);
    expect((await contacto(p, id)).status).toBe(404);
  });
});
