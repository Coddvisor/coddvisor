// RF-TAL-34: el convertidor propio de los documentos legales: títulos, párrafos
// y listas. Todo lo demás sale escrito como texto.
import { assert, describe, it } from "vitest";
import { convertirDocumento } from "../convertir.ts";

describe("RF-TAL-34: el convertidor de los documentos legales", () => {
  it("RF-TAL-34: un título, un párrafo, una lista y un <script> escrito como texto", () => {
    const h = convertirDocumento(
      '# Título\n\nUn párrafo\nen dos renglones.\n\n- Uno\n- Dos\n\n<script>alert("x")</script>\n',
      2,
    );
    assert.strictEqual(
      h,
      "<h2>Título</h2>\n<p>Un párrafo en dos renglones.</p>\n<ul><li>Uno</li><li>Dos</li></ul>\n<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;</p>",
    );
  });

  it("RF-TAL-34: los títulos bajan desde el nivel que se pide", () => {
    assert.strictEqual(
      convertirDocumento("# A\n## B\n### C", 3),
      "<h3>A</h3>\n<h4>B</h4>\n<h5>C</h5>",
    );
  });

  it("RF-TAL-34: una lista numerada conserva sus números, también partida por un párrafo", () => {
    assert.strictEqual(
      convertirDocumento("1. Uno\n2. Dos\n\nNota.\n\n3. Tres\n5. Cinco", 2),
      '<ol><li>Uno</li><li>Dos</li></ol>\n<p>Nota.</p>\n<ol start="3"><li>Tres</li><li value="5">Cinco</li></ol>',
    );
  });

  it("RF-TAL-34: el renglón con sangría sigue en su punto de la lista", () => {
    assert.strictEqual(
      convertirDocumento("- Uno\n  que sigue.\r\n- Dos", 2),
      "<ul><li>Uno que sigue.</li><li>Dos</li></ul>",
    );
  });

  it("RF-TAL-34: un renglón cortado que empieza con un número no abre una lista", () => {
    assert.strictEqual(
      convertirDocumento("Según la Ley N.°\n29733. Usted puede pedirlo.", 2),
      "<p>Según la Ley N.° 29733. Usted puede pedirlo.</p>",
    );
    assert.strictEqual(
      convertirDocumento("El plazo es de\n10) días hábiles.", 2),
      "<p>El plazo es de 10) días hábiles.</p>",
    );
  });

  it("RF-TAL-34: una lista que empieza en 1 o con guion sigue a su párrafo sin renglón en blanco", () => {
    assert.strictEqual(
      convertirDocumento("Usted puede:\n1. Pedir\n2. Borrar\nTambién:\n- Salir", 2),
      "<p>Usted puede:</p>\n<ol><li>Pedir</li><li>Borrar</li></ol>\n<p>También:</p>\n<ul><li>Salir</li></ul>",
    );
  });
});
