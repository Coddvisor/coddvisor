// El anuncio (RF-TAL-19): lo que pasó después de una acción se dice solo a
// quien no ve la pantalla. La región nace vacía: un lector de pantalla no
// anuncia la que aparece ya escrita.
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import { Anuncio, Parrafo } from "../src/index.ts";

describe("RF-TAL-19: el anuncio", () => {
  it("RF-TAL-19: es un estado que nace vacío, aunque ya traiga su texto, y vacío no ocupa sitio", () => {
    const h = renderToStaticMarkup(
      <Anuncio>
        <Parrafo>Guardamos su perfil.</Parrafo>
      </Anuncio>,
    );
    assert.match(h, /^<div role="status" class="sr-only"><\/div>$/);
  });
});
