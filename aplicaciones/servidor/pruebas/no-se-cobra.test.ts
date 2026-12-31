// RF-TAL-22, por las rutas del servidor: a quien busca trabajo no se le cobra
// (principio 6 de RF-TAL.md). Postular, conversar y aceptar una entrevista no
// le piden un pago ni un plan, y con el cupo lleno se le dice cuándo se libera,
// nunca que pague para postular antes. Lo que se cobra es al negocio.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { texto, todas } from "@coddvisor/textos/pruebas";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { aceptar, escribir, miEntrevista, propuesta } from "./entrevistas-apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  leer,
  negocio,
  personaConPerfil,
  postulada,
  postular,
  problema,
  responder,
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

/** Las palabras de un cobro: un pago, un precio, una tarjeta o un plan. */
const DE_COBRO = new Set([
  "pago",
  "pagos",
  "pagar",
  "pague",
  "precio",
  "precios",
  "tarjeta",
  "cobro",
  "cobrar",
  "suscripcion",
  "suscripción",
  "plan",
  "planes",
  "premium",
  "destacado",
  "destacada",
]);

/**
 * Lo que habla de cobrar en un texto: sus palabras de cobro, también dentro de
 * un nombre de campo («planParaSalirPrimero»), y un monto en soles.
 */
function hablaDeCobro(texto: string): string[] {
  const palabras = texto
    .replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-záéíóúñü]+/);
  const montos = texto.match(/S\/\s?\d/g) ?? [];
  return [...palabras.filter((p) => DE_COBRO.has(p)), ...montos];
}

/** Lo que la respuesta le dice a la persona no le habla de pagar ni de un plan. */
async function sinCobro(r: Response, paso: string): Promise<void> {
  expect(r.status, `${paso}: ${await r.clone().text()}`).toBeLessThan(300);
  expect(hablaDeCobro(await r.clone().text()), paso).toEqual([]);
}

describe("RF-TAL-22: a quien busca trabajo no se le cobra", () => {
  it("RF-TAL-22: una persona sin negocio postula, acepta la entrevista y conversa sin que ningún paso le pida un pago ni un plan", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);

    // Postular.
    const postulo = await postular(e, p, aviso);
    expect(postulo.status, await postulo.clone().text()).toBe(201);
    await sinCobro(postulo, "postular");
    const { id } = (await postulo.json()) as { id: string };

    // El negocio la lee, le da Me interesa y le propone una entrevista.
    const leida = await leer(g, id);
    const { version } = (await leida.json()) as { version: number };
    expect((await responder(g, id, "me_interesa", version, null)).status).toBe(200);
    const entrevista = await propuesta(g, id);

    // Lo que la persona ve de su postulación.
    await sinCobro(await p.n.pedir(`/api/talento/mis-postulaciones/${id}`), "ver su postulación");
    await sinCobro(
      await p.n.pedir("/api/talento/mis-postulaciones?pais=PE"),
      "ver sus postulaciones",
    );

    // Aceptar la entrevista.
    const vista = await miEntrevista(p, id);
    await sinCobro(await aceptar(p, entrevista, vista?.version ?? 0), "aceptar la entrevista");

    // Conversar con el negocio.
    await sinCobro(await escribir(p, "persona", id, "Gracias, ahí estaré."), "escribir");
    await sinCobro(
      await p.n.pedir(`/api/talento/mis-postulaciones/${id}/mensajes`),
      "leer la conversación",
    );
  });

  it("RF-TAL-22: con el cupo lleno se le dice cuándo se libera, y nunca que pague para postular antes", async () => {
    await e.dueno(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (nucleo.uuid_nuevo(), 'PE', 'talento.cupo_de_postulaciones', '2000-01-01', 1, 'prueba')",
    );
    const g = await negocio(e);
    const a1 = await avisoVisible(e, g);
    const a2 = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    await postulada(e, p, a1);

    const r = await postular(e, p, a2);
    expect(r.status).toBe(409);
    expect(hablaDeCobro(await r.clone().text())).toEqual([]);
    const { clave, detalle } = (await problema(r)) as { clave: string; detalle: string[] };
    expect(clave).toBe("talento.errores.cupo_lleno");
    // Le dice cuándo se libera.
    expect(detalle).toHaveLength(1);

    // Lo que lee la persona, en el error y en sus postulaciones: cuándo podrá
    // postular otra vez, sin ninguna oferta de pago.
    for (const k of [
      "talento.errores.cupo_lleno",
      "talento.errores.cupo_lleno_hoy",
      "talento.mis_postulaciones.cupo_lleno",
      "talento.mis_postulaciones.cupo_lleno_hoy",
    ]) {
      const leido = texto(k);
      expect(leido, k).toMatch(/podrá postular/i);
      expect(hablaDeCobro(leido), k).toEqual([]);
    }
    await sinCobro(
      await p.n.pedir("/api/talento/mis-postulaciones?pais=PE"),
      "ver sus postulaciones",
    );
  });

  it("RF-TAL-22: ningún texto que lee la persona en el catálogo habla de pagar, de un plan ni de un precio", () => {
    // Lo que lee el negocio o el equipo, no la persona: ahí «plan» es lo que el
    // negocio contrata (RF-TAL-05). Todo lo demás del catálogo es de la persona,
    // también lo que se agregue mañana: si una pantalla nueva de ella ofreciera
    // «destacar» o «salir primero», esta prueba falla y obliga a decidirlo.
    const DEL_NEGOCIO_O_DEL_EQUIPO = [
      "talento.equipo.",
      "talento.integrantes.",
      "talento.editor.",
      "talento.avisos.",
      "talento.postulantes.",
      "talento.postulante.",
      "talento.entrevista_negocio.",
      "talento.eventos_negocio.",
      "talento.situacion_negocio.",
      "talento.abrir.",
      "talento.planes.",
      "talento.motivos_del_equipo.",
    ];
    // Errores que solo recibe el negocio, por su plan.
    const ERRORES_DEL_NEGOCIO = [
      "talento.errores.demasiadas_opciones",
      "talento.errores.sin_publicaciones",
      "talento.errores.sin_lecturas",
    ];
    // La advertencia que le dice a la persona lo contrario de cobrar: «Nunca pague».
    const ADVERTENCIAS = ["talento.conversacion.aviso_datos"];

    const catalogo = Object.entries(todas());
    const deLaPersona = catalogo.filter(
      ([clave]) =>
        clave.startsWith("talento.") &&
        !DEL_NEGOCIO_O_DEL_EQUIPO.some((n) => clave.startsWith(n)) &&
        !ERRORES_DEL_NEGOCIO.includes(clave),
    );
    // Hay mucho que revisar: si la lista quedara vacía por un cambio de nombres, no revisaría nada.
    expect(deLaPersona.length).toBeGreaterThan(200);

    const cobran = deLaPersona
      .filter(([clave]) => !ADVERTENCIAS.includes(clave))
      .map(([clave, frase]) => ({ clave, cobro: hablaDeCobro(frase) }))
      .filter((f) => f.cobro.length > 0);
    expect(cobran).toEqual([]);

    // Controles: el detector ve un cobro de verdad, las excepciones existen y
    // dicen lo contrario de cobrar, y lo del negocio sí habla de su plan.
    expect(hablaDeCobro("Pague S/ 10 y salga primero con su plan premium")).not.toEqual([]);
    for (const clave of ADVERTENCIAS) {
      expect(hablaDeCobro(todas()[clave] ?? ""), clave).not.toEqual([]);
      expect(todas()[clave], clave).toMatch(/Nunca pague/);
    }
    for (const clave of ERRORES_DEL_NEGOCIO)
      expect(hablaDeCobro(todas()[clave] ?? ""), clave).toContain("plan");
  });
});
