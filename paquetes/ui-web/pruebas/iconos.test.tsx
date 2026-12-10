// EX-18: los íconos del catálogo se copian de Lucide, y su licencia (ISC) va completa en el paquete. Cada
// ícono dice en su comentario cómo se llama en Lucide, para poder comprobar que es un trazo suyo y no uno
// retocado a mano. Un ícono que no sea de Lucide (el logo de otra empresa) no entra al catálogo.
import { existsSync, readFileSync } from "node:fs";
import { assert, describe, it } from "vitest";

const LICENCIA = new URL("../LICENCIA-lucide.txt", import.meta.url);
const ICONOS = new URL("../src/Iconos.tsx", import.meta.url);

/** Los íconos exportados que no dicen «Lucide: nombre» en el comentario que tienen encima. */
function sinNombreEnLucide(fuente: string): string[] {
  const faltan: string[] = [];
  for (const m of fuente.matchAll(/(\/\*\*[\s\S]*?\*\/)?\s*export function (Icono\w+)/g)) {
    const [, comentario, nombre] = m;
    if (!/Lucide: [a-z0-9]+(?:-[a-z0-9]+)*\./.test(comentario ?? "")) faltan.push(nombre ?? "?");
  }
  return faltan;
}

describe("EX-18: los íconos de Lucide", () => {
  it("la licencia ISC de Lucide está completa en el paquete", () => {
    assert.isTrue(existsSync(LICENCIA), "falta paquetes/ui-web/LICENCIA-lucide.txt");
    const texto = readFileSync(LICENCIA, "utf8");
    assert.include(texto, "ISC License");
    assert.include(texto, "Permission to use, copy, modify, and/or distribute this software");
    assert.include(texto, 'THE SOFTWARE IS PROVIDED "AS IS"');
  });

  it("cada ícono dice su nombre en Lucide", () => {
    assert.deepEqual(sinNombreEnLucide(readFileSync(ICONOS, "utf8")), []);
  });

  it("control: un ícono sin su nombre en Lucide hace fallar la revisión", () => {
    const sinNombre = "/** Algo nuevo. */\nexport function IconoNuevo() {}";
    assert.deepEqual(sinNombreEnLucide(sinNombre), ["IconoNuevo"]);
    const conNombre = "/** Algo nuevo. Lucide: bell-ring. */\nexport function IconoNuevo() {}";
    assert.deepEqual(sinNombreEnLucide(conNombre), []);
  });
});
