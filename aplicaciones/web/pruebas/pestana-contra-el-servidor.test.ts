// La web del sistema y su servidor dicen lo mismo de qué rutas son de un
// negocio. La web lo usa para que el número pendiente (op_id) de una operación no
// pase a otro negocio, y solo el de lo que sí es de un negocio. El servidor lo
// dice con sus propias listas (modulos/identidad/servidor/pestana.ts), así que se
// le pregunta a él, ruta por ruta: si una lista cambia y la otra no, se nota aquí.
//
// Va fuera de src/ porque ahí nada entra al servidor, tampoco una prueba
// (.dependency-cruiser.cjs, «pantalla-entra-a-base-o-servidor»).
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { crearAppDelSistema } from "@coddvisor/servidor/sistema";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  escenarioDelSistemaEnPGlite,
  type NegocioDelSistema,
  negocioDelSistema,
} from "../../servidor/pruebas/sistema-apoyo.ts";
import { esDeUnNegocio } from "../src/cliente.ts";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 180_000 });

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioDelSistemaEnPGlite>>;
let dueña: NegocioDelSistema;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioDelSistemaEnPGlite(google);
  dueña = await negocioDelSistema(e);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

describe("RNF-SEG-01: la web y el servidor dicen lo mismo de qué es de un negocio", () => {
  it("RNF-SEG-01: de cada ruta que escribe, el op_id pasa o no a otro negocio según el servidor", async () => {
    const { n } = dueña;
    // Con la persona y sin el negocio, solo lo de un negocio responde que faltan datos.
    n.negocio = null;

    const { entornoDelSistema: entorno, conexion } = e.s;
    const rutas = crearAppDelSistema({ entorno, conexion })
      .routes.filter((r) => !["ALL", "GET", "HEAD", "OPTIONS"].includes(r.method))
      .map((r) => `${r.method} ${r.path.replace(/:[^/]+/g, "1")}`)
      // Lo de entrar no lleva op_id: la web lo pide sin número y sin pestaña.
      .filter((r) => r.includes(" /api/") && !r.includes(" /api/auth/"));
    // Una ruta aparece una vez por cada cosa que corre en ella.
    const escriben = [...new Set(rutas)];

    const distintas: string[] = [];
    let deUnNegocio = 0;
    for (const ruta of escriben) {
      const [metodo = "", camino = ""] = ruta.split(" ");
      const r = await n.pedir(camino, { method: metodo, body: "{}" });
      const problema = (await r.json().catch(() => null)) as { clave?: string } | null;
      const delServidor = problema?.clave === "identidad.errores.pestana_sin_datos";
      if (delServidor) deUnNegocio += 1;
      if (esDeUnNegocio(camino) !== delServidor) distintas.push(ruta);
    }

    // Si el servidor no respondiera de las dos formas, la comparación no diría nada.
    expect(deUnNegocio).toBeGreaterThan(0);
    expect(deUnNegocio).toBeLessThan(escriben.length);
    expect(distintas).toEqual([]);
  });
});
