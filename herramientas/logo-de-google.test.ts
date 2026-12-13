// EX-18 y CLAUDE.md («Idioma y trato», cambio del 11-dic-2026): el botón para entrar con Google lleva el
// logo oficial, y ningún otro lugar usa su logo. En el monorepo nuevo, la «G» es un archivo del catálogo
// (paquetes/ui-web/src/recursos/google-g.svg) que solo importa BotonDeGoogle. Esta revisión recorre todo
// el código de las aplicaciones, los módulos y los paquetes: un archivo más que importe la «G», o que
// dibuje con sus colores, la hace fallar. Las pruebas no cuentan: nombran los colores para revisarlos.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RAIZ = new URL("../", import.meta.url);
const CARPETAS = ["aplicaciones", "modulos", "paquetes"];
const FUERA = new Set([
  "node_modules",
  "dist",
  ".storybook-construido",
  ".resultados",
  "pruebas",
  "pruebas-e2e",
  "pruebas-navegador",
  "generado",
]);

/** La «G» de Google: su archivo, o uno de sus cuatro colores. */
export const LOGO_DE_GOOGLE = /google-g\.svg|#4285F4|#34A853|#FBBC05|#EA4335/i;

function codigo(carpeta: string): string[] {
  return readdirSync(new URL(`${carpeta}/`, RAIZ), { withFileTypes: true }).flatMap((e) => {
    if (FUERA.has(e.name)) return [];
    const ruta = `${carpeta}/${e.name}`;
    if (e.isDirectory()) return codigo(ruta);
    if (/\.test\.[cm]?[jt]sx?$/.test(e.name)) return [];
    return /\.(?:[cm]?[jt]sx?|css|html)$/.test(e.name) ? [ruta] : [];
  });
}

describe("EX-18: el logo de Google, solo en su botón", () => {
  it("ningún código de las webs, los módulos ni los paquetes usa la «G» de Google salvo BotonDeGoogle", () => {
    const usan = CARPETAS.flatMap(codigo).filter((f) =>
      LOGO_DE_GOOGLE.test(readFileSync(new URL(f, RAIZ), "utf8")),
    );
    expect(usan).toEqual(["paquetes/ui-web/src/BotonDeGoogle.tsx"]);
  });

  it("control: un import de la «G» o uno de sus colores, en cualquier archivo, se ve", () => {
    expect(LOGO_DE_GOOGLE.test('import g from "../recursos/google-g.svg";')).toBe(true);
    expect(LOGO_DE_GOOGLE.test('const azul = "#4285f4";')).toBe(true);
    expect(LOGO_DE_GOOGLE.test('const nuestro = "#1554E0";')).toBe(false);
  });
});
