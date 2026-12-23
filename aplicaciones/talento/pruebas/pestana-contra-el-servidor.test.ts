// El cliente de la web de Talento contra su servidor entero, sobre PGlite (R24,
// decisión 9). Lo que quedó sin respuesta se reintenta con el mismo op_id: por
// negocio, solo lo que es de un negocio. Qué rutas lo son lo dice la web en
// src/cliente.ts y el servidor en sus listas: aquí se comparan.
//
// Va fuera de src/ porque ahí nada entra al servidor, tampoco una prueba
// (.dependency-cruiser.cjs, «pantalla-entra-a-base-o-servidor»). Y va en esta
// aplicación, que depende del servidor: corre si cambia cualquiera de los dos.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { LIBRES_DE_IDENTIDAD } from "@coddvisor/identidad/servidor";
import { rucDePrueba } from "@coddvisor/pais-pe";
import {
  DE_LA_PERSONA_CON_SU_CUENTA,
  DE_LA_PERSONA_EN_TALENTO,
  LIBRES_DE_TALENTO,
} from "@coddvisor/servidor/talento";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { negocioEnPeru } from "../../servidor/pruebas/apoyo.ts";
import { postulacionCon } from "../../servidor/pruebas/entrevistas-apoyo.ts";
import { escenarioEnPGlite, type Persona } from "../../servidor/pruebas/postulaciones-apoyo.ts";
import { esDeUnNegocio, operar, pedir, ponerLaPestana, quedoSinSaberse } from "../src/cliente.ts";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 180_000 });

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  ponerLaPestana(null);
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google);
});

/** Desde aquí la web es la de esta persona. Con `perder`, la respuesta del pedido siguiente, que sí llegó, se pierde. */
function laWebDe(p: Persona) {
  const red = { perder: false };
  vi.stubGlobal("fetch", async (ruta: string, init: RequestInit) => {
    const r = await p.n.pedir(ruta, init);
    if (!red.perder) return r;
    red.perder = false;
    expect(r.status, await r.clone().text()).toBe(201);
    throw new TypeError("Failed to fetch");
  });
  return red;
}

async function abrirUnNegocio({ n }: Persona): Promise<string> {
  const r = await n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(rucDePrueba("activo"))),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return ((await r.json()) as { negocioId: string }).negocioId;
}

describe("RNF-DIS-03: el reintento de lo que es de la persona no lo escribe dos veces", () => {
  it.each(["pasa a otro negocio", "queda sin negocio"])(
    "RF-TAL-13, RNF-DIS-03: un mensaje de quien postuló, si antes de reintentar la pestaña %s",
    async (caso) => {
      const { p, id } = await postulacionCon(e);
      const boutique = await abrirUnNegocio(p);
      const panaderia = await abrirUnNegocio(p);
      const red = laWebDe(p);
      const ruta = `/api/talento/mis-postulaciones/${id}/mensajes`;
      const enviar = () =>
        operar(`mensaje:${ruta}`, ruta, { cuerpo: { texto: "Sí, puedo el lunes." } });

      ponerLaPestana({ cuenta: p.cuenta, negocio: panaderia });
      red.perder = true;
      expect(quedoSinSaberse(await enviar())).toBe(true);
      if (caso === "pasa a otro negocio") {
        const cuerpo = { negocioId: boutique };
        expect((await pedir("/api/sesion/negocio", { metodo: "POST", cuerpo })).ok).toBe(true);
        ponerLaPestana({ cuenta: p.cuenta, negocio: boutique });
      } else ponerLaPestana(null);
      expect((await enviar()).ok).toBe(true);

      const escritos = await e.dueno<{ n: number }>(
        "select count(*)::int as n from empleo.mensaje where postulacion_id = $1 and quien = 'persona'",
        [id],
      );
      expect(escritos).toEqual([{ n: 1 }]);
    },
  );
});

describe("RNF-SEG-01: la web y el servidor dicen lo mismo de cada ruta", () => {
  it("RF-TAL-02, RNF-SEG-01: es de un negocio para la web lo que el servidor no anotó como libre ni como de la persona", () => {
    const rutas = [
      ...new Set(
        e.s.app.routes
          .filter((r) => r.method !== "ALL" && r.path.startsWith("/api/"))
          .map((r) => `${r.method} ${r.path}`),
      ),
    ].map((r) => r.split(" ") as [string, string]);
    expect(rutas.length).toBeGreaterThan(50);
    const deNadie = [
      ...LIBRES_DE_IDENTIDAD,
      ...LIBRES_DE_TALENTO,
      ...DE_LA_PERSONA_EN_TALENTO,
      ...DE_LA_PERSONA_CON_SU_CUENTA,
    ];
    const paraElServidor = ([metodo, camino]: [string, string]) =>
      !deNadie.some((r) => (!r.metodo || r.metodo === metodo) && r.camino.test(camino));
    expect(rutas.filter((r) => esDeUnNegocio(r[1]) !== paraElServidor(r))).toEqual([]);
    expect(esDeUnNegocio("/api/negocio?pais=PE")).toBe(true);
  });
});
