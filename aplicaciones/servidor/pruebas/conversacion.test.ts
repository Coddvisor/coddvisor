// R4, la conversación (RF-TAL-13), por las rutas del servidor: desde Me
// interesa escriben los dos, se lee por cursor y en orden, cada lado tiene su
// tope del día, y retirar la vacía. Lo ajeno va en
// entrevistas-entre-negocios.test.ts; la carrera con olvidar, en carreras/.
import { LARGO_DEL_MENSAJE } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { escribir, mensajes, postulacionCon } from "./entrevistas-apoyo.ts";
import { type Escenario, escenarioEnPGlite, integrante, problema } from "./postulaciones-apoyo.ts";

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

type Conversacion = {
  mensajes: { id: string; quien: string; texto: string; escritoEn: string }[];
  siguiente: string | null;
};

describe("RF-TAL-13: la conversación", () => {
  it("RF-TAL-13: sin Me interesa nadie escribe (CV074)", async () => {
    for (const toque of [null, "para_la_proxima", "esta_vez_no"]) {
      const { g, p, id } = await postulacionCon(e, toque);
      const delNegocio = await escribir(g, "negocio", id, "Hola");
      expect(delNegocio.status, `negocio, ${toque}`).toBe(409);
      expect((await problema(delNegocio)).clave).toBe("talento.errores.sin_me_interesa");
      const deLaPersona = await escribir(p, "persona", id, "Hola");
      expect(deLaPersona.status, `persona, ${toque}`).toBe(409);
      expect((await problema(deLaPersona)).clave).toBe("talento.errores.sin_me_interesa");
    }
  });

  it("RF-TAL-13: desde Me interesa escriben los dos y leen lo mismo en orden, sin cachés y sin decir qué integrante", async () => {
    const { g, p, id } = await postulacionCon(e);
    const opId = crypto.randomUUID();
    const r = await escribir(g, "negocio", id, "  ¿Puede venir el lunes?  ", opId);
    expect(r.status, await r.clone().text()).toBe(201);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    const { id: primero } = (await r.json()) as { id: string };
    // El mismo op_id no escribe dos veces.
    const repetido = await escribir(g, "negocio", id, "¿Puede venir el lunes?", opId);
    expect(repetido.status).toBe(201);
    expect(((await repetido.json()) as { id: string }).id).toBe(primero);
    expect((await escribir(p, "persona", id, "Sí, puedo.")).status).toBe(201);

    const esperado = [
      { quien: "negocio", texto: "¿Puede venir el lunes?" },
      { quien: "persona", texto: "Sí, puedo." },
    ];
    for (const [quien, lado] of [
      [g, "negocio"],
      [p, "persona"],
    ] as const) {
      const l = await mensajes(quien, lado, id);
      expect(l.status).toBe(200);
      expect(l.headers.get("cache-control")).toBe("private, no-store");
      const texto = await l.text();
      expect(texto).not.toContain(g.cuenta);
      expect(texto).not.toContain(p.cuenta);
      const c = JSON.parse(texto) as Conversacion;
      expect(c.mensajes.map(({ quien, texto }) => ({ quien, texto }))).toEqual(esperado);
      expect(c.siguiente).toBeNull();
    }
  });

  it("RF-TAL-13: un mensaje vacío o más largo que el límite es 400", async () => {
    const { g, p, id } = await postulacionCon(e);
    expect((await escribir(p, "persona", id, "   ")).status).toBe(400);
    expect(
      (await escribir(g, "negocio", id, "x".repeat(LARGO_DEL_MENSAJE.maximo + 1))).status,
    ).toBe(400);
    expect((await escribir(g, "negocio", id, "x".repeat(LARGO_DEL_MENSAJE.maximo))).status).toBe(
      201,
    );
  });

  it("RF-TAL-13: cada lado tiene su tope del día (CV078), con el tope en el detalle", async () => {
    await e.dueno(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (nucleo.uuid_nuevo(), 'PE', 'talento.mensajes_por_dia', '2000-01-01', 2, 'prueba')",
    );
    const { g, p, id } = await postulacionCon(e);
    expect((await escribir(p, "persona", id, "uno")).status).toBe(201);
    expect((await escribir(p, "persona", id, "dos")).status).toBe(201);
    const tope = await escribir(p, "persona", id, "tres");
    expect(tope.status).toBe(422);
    expect(await problema(tope)).toEqual(
      expect.objectContaining({ clave: "talento.errores.tope_de_mensajes", detalle: ["2"] }),
    );
    expect((await escribir(g, "negocio", id, "El negocio sigue")).status).toBe(201);
  });

  it("RF-TAL-13: la lista llega por cursor, con límite", async () => {
    const { g, p, id } = await postulacionCon(e);
    for (const t of ["uno", "dos", "tres"])
      expect((await escribir(p, "persona", id, t)).status).toBe(201);
    expect((await mensajes(g, "negocio", id, "?limite=51")).status).toBe(400);
    expect((await mensajes(g, "negocio", id, "?despuesDe=no-es-un-id")).status).toBe(400);
    const textos: string[] = [];
    let despues: string | null = null;
    for (let vuelta = 0; vuelta < 5; vuelta++) {
      const query: string = despues ? `?limite=2&despuesDe=${despues}` : "?limite=2";
      const c = (await (await mensajes(g, "negocio", id, query)).json()) as Conversacion;
      textos.push(...c.mensajes.map((m) => m.texto));
      despues = c.siguiente;
      if (!despues) break;
    }
    expect(textos).toEqual(["uno", "dos", "tres"]);
    const deLaPersona = (await (
      await mensajes(p, "persona", id, "?limite=1")
    ).json()) as Conversacion;
    expect(deLaPersona.mensajes.map((m) => m.texto)).toEqual(["uno"]);
    expect(deLaPersona.siguiente).toBe(deLaPersona.mensajes[0]?.id);
  });

  it("RF-TAL-13: retirar la postulación cierra la conversación y vacía sus textos", async () => {
    const { g, p, id } = await postulacionCon(e);
    expect((await escribir(g, "negocio", id, "¿Puede venir?")).status).toBe(201);
    expect((await escribir(p, "persona", id, "Sí.")).status).toBe(201);
    const r = await p.n.pedir(`/api/talento/mis-postulaciones/${id}/retirar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), desde: "me_interesa" }),
    });
    expect(r.status).toBe(200);
    const suya = (await (await mensajes(p, "persona", id)).json()) as Conversacion;
    expect(suya.mensajes).toEqual([]);
    expect((await mensajes(g, "negocio", id)).status).toBe(404);
    expect((await escribir(g, "negocio", id, "¿Sigue ahí?")).status).toBe(404);
    const [f] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.mensaje where postulacion_id = $1 and texto is not null",
      [id],
    );
    expect(f?.n).toBe(0);
  });

  it("RF-TAL-13: un integrante sin el permiso de revisar no lee ni escribe", async () => {
    const { g, id } = await postulacionCon(e);
    const vendedor = await integrante(e, g, "vendedor");
    const l = await mensajes(vendedor, "negocio", id);
    expect(l.status).toBe(403);
    expect((await problema(l)).clave).toBe("talento.errores.sin_permiso_revisar");
    expect((await escribir(vendedor, "negocio", id, "Hola")).status).toBe(403);
  });
});
