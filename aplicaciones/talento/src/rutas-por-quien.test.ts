// RF-TAL-19: la prueba de punta a punta que abre cada ruta con su Marco (marco-en-todas-las-rutas.e2e.ts)
// sale de la tabla pruebas-e2e/rutas-por-quien.ts, no del enrutador, que Playwright no puede cargar. Esta
// prueba compara la tabla con el enrutador de verdad: una ruta nueva sin declarar quién la ve, o una
// declarada que ya no existe, frena aquí con su nombre. Sin esto, una ruta nueva nunca se abriría en la
// prueba de punta a punta y nadie lo notaría.
import { describe, expect, it } from "vitest";
import { faltasDeLaTabla } from "../pruebas-e2e/rutas-por-quien.ts";
import { router } from "./enrutador.ts";

/** Las páginas del enrutador: las rutas con camino propio (la raíz y las que solo agrupan no lo tienen). */
const caminos = [
  ...new Set(
    Object.values(router.routesById)
      .filter((r) => !r.isRoot && (r.options as { path?: string }).path !== undefined)
      .map((r) => r.fullPath),
  ),
];

describe("RF-TAL-19: la tabla de quién mira cada ruta coincide con el enrutador", () => {
  it("RF-TAL-19: se leyó el enrutador entero", () => {
    for (const camino of ["/", "/entrar", "/cuenta", "/avisos", "/mis-postulaciones", "/equipo"])
      expect(caminos).toContain(camino);
    expect(caminos.length).toBeGreaterThanOrEqual(17);
  });

  it("RF-TAL-19: cada ruta del enrutador dice quién la ve, y la tabla no trae rutas que ya no existen", () => {
    expect(faltasDeLaTabla(caminos)).toEqual([]);
  });

  it("RF-TAL-19, control: una ruta nueva sin declarar, y una que ya no existe, se frenan y dicen cuál", () => {
    expect(faltasDeLaTabla([...caminos, "/nueva"])).toEqual([expect.stringContaining("/nueva")]);
    expect(faltasDeLaTabla([...caminos, "/nueva/$id"])).toEqual([
      expect.stringContaining("IDENTIFICADOR"),
    ]);
    expect(faltasDeLaTabla(caminos.filter((c) => c !== "/perfil"))).toEqual([
      expect.stringContaining("/perfil"),
    ]);
  });
});
