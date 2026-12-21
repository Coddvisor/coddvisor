// EX-17, EX-18: cada componente del catálogo tiene su historia en Storybook, y Storybook cambia de modo
// con los nombres del tema (data-tema, «claro» y «oscuro»), los mismos de la web. Con data-theme, Storybook
// mostraría siempre el modo claro y nadie vería un componente en oscuro hasta publicarlo.
import { readdirSync, readFileSync } from "node:fs";
import { temas } from "@coddvisor/tokens";
import { assert, describe, it } from "vitest";
import * as catalogo from "../src/index.ts";
import * as paraImprimir from "../src/para-imprimir.ts";

const SRC = new URL("../src/", import.meta.url);
const PREVIEW = new URL("../.storybook/preview.tsx", import.meta.url);

const historias = () =>
  readdirSync(SRC)
    .filter((f) => f.endsWith(".stories.tsx"))
    .map((f) => readFileSync(new URL(f, SRC), "utf8"))
    .join("\n");

/** Un componente tiene historia si alguna la declara (`component: X`) o la dibuja (`<X`). */
const tieneHistoria = (texto: string, nombre: string) =>
  new RegExp(`component:\\s*${nombre}\\b|<${nombre}[\\s/>]`).test(texto);

/** Storybook cambia el modo con data-tema y los nombres de los temas de los tokens. */
function cambiaElModoComoLaWeb(preview: string): string[] {
  const faltas: string[] = [];
  if (!/dataset\.tema\b|setAttribute\(\s*["']data-tema["']/.test(preview)) {
    faltas.push("no pone data-tema en la raíz");
  }
  if (/dataset\.theme\b|data-theme/.test(preview)) faltas.push("todavía usa data-theme");
  // Los nombres salen de los tokens (`temas`), o se escriben tal cual: los de data-tema en la web.
  const delToken = /import\s*\{[^}]*\btemas\b[^}]*\}\s*from\s*["']@coddvisor\/tokens["']/.test(
    preview,
  );
  for (const tema of temas) {
    if (!delToken && !preview.includes(`"${tema}"`)) faltas.push(`no nombra el tema «${tema}»`);
  }
  return faltas;
}

describe("EX-17, EX-18: las historias", () => {
  it("cada componente exportado, también los de para-imprimir, tiene su historia", () => {
    const texto = historias();
    const componentes = Object.entries({ ...catalogo, ...paraImprimir })
      .filter(([nombre, valor]) => /^[A-Z]/.test(nombre) && typeof valor !== "undefined")
      .map(([nombre]) => nombre);
    assert.isNotEmpty(componentes);
    assert.deepEqual(
      componentes.filter((nombre) => !tieneHistoria(texto, nombre)),
      [],
    );
  });

  it("control: un componente sin historia se ve como faltante", () => {
    assert.isFalse(tieneHistoria("export const X = {}", "NoExisteEsteComponente"));
    assert.isTrue(tieneHistoria("meta = { component: Boton }", "Boton"));
  });

  it("Storybook cambia de modo con data-tema y los nombres de los temas", () => {
    assert.deepEqual(cambiaElModoComoLaWeb(readFileSync(PREVIEW, "utf8")), []);
  });

  it("control: con data-theme, la revisión falla", () => {
    const viejo = `document.documentElement.dataset.theme = modo === "oscuro" ? "dark" : "light";`;
    assert.isNotEmpty(cambiaElModoComoLaWeb(viejo));
  });
});
