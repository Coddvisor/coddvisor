// Los componentes de la web, dibujados como HTML: cada uno se anuncia bien a
// quien usa un lector de pantalla y lleva lo que pide RF-TAL-19. La revisión de
// axe en un navegador de verdad la hace la prueba de punta a punta de
// aplicaciones/talento.
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import {
  AvisoDeError,
  Boton,
  BotonDeGoogle,
  CampoDeTexto,
  ListaDeDatos,
  Marco,
  Selector,
  Titulo,
} from "../src/index.ts";

const html = (nodo: React.ReactNode) => renderToStaticMarkup(nodo);

describe("ui-web: los componentes del catálogo", () => {
  it("RF-TAL-19: el Marco dice el nombre completo, la línea fija y el enlace al libro, en sus regiones", () => {
    const h = html(
      <Marco
        nombre="Coddvisor Talento"
        lineaPrivada="Servicio privado de Coddvisor. No es del Estado."
        hrefInicio="/"
        enlacesDelPie={[{ texto: "Libro de reclamaciones", href: "https://libro.example/" }]}
      >
        <Titulo>Inicio</Titulo>
      </Marco>,
    );
    assert.match(h, /<header[^>]*>.*Coddvisor Talento.*Servicio privado de Coddvisor/s);
    assert.match(h, /<main[^>]*id="contenido"[^>]*>.*<h1[^>]*>Inicio<\/h1>/s);
    assert.match(h, /<footer[^>]*>.*href="https:\/\/libro.example\/"[^>]*>Libro de reclamaciones/s);
  });

  it("RF-TAL-19: el campo asocia su etiqueta, su ayuda y su error, y marca lo inválido", () => {
    const h = html(<CampoDeTexto etiqueta="RUC" ayuda="Once números" error="Revise el RUC" />);
    const id = /<input[^>]*\sid="([^"]+)"/.exec(h)?.[1];
    assert.isString(id);
    assert.include(h, `for="${id}"`);
    assert.match(h, /aria-invalid="true"/);
    const describe = /aria-describedby="([^"]+)"/.exec(h)?.[1]?.split(" ") ?? [];
    assert.lengthOf(describe, 2);
    for (const d of describe) assert.include(h, `id="${d}"`);
  });

  it("RF-TAL-19: el selector lleva su etiqueta y sus opciones", () => {
    const h = html(
      <Selector
        etiqueta="Zona horaria"
        opciones={[
          { valor: "a", texto: "A" },
          { valor: "b", texto: "B" },
        ]}
        defaultValue="b"
      />,
    );
    const id = /<select[^>]*\sid="([^"]+)"/.exec(h)?.[1];
    assert.include(h, `for="${id}"`);
    assert.match(h, /<option value="b" selected="">B<\/option>/);
  });

  it("RF-TAL-19: el error se anuncia solo, con su ícono decorativo y su texto", () => {
    const h = html(<AvisoDeError>Google no respondió.</AvisoDeError>);
    assert.match(h, /role="alert"/);
    assert.match(h, /<svg[^>]*aria-hidden="true"/);
    assert.include(h, "Google no respondió.");
  });

  it("RF-TAL-19: un botón ocupado no se toca dos veces y lo dice", () => {
    const h = html(<BotonDeGoogle cargando>Entrar con Google</BotonDeGoogle>);
    assert.match(h, /<button[^>]*type="button"/);
    assert.match(h, /aria-busy="true"/);
    assert.match(h, /disabled=""/);
    assert.include(h, "bg-primary");
    const secundario = html(<Boton type="submit">Guardar</Boton>);
    assert.notInclude(secundario, "bg-primary");
  });

  it("RF-TAL-19: la lista de datos es una lista de definiciones", () => {
    const h = html(<ListaDeDatos datos={[{ etiqueta: "RUC", valor: "20123456789" }]} />);
    assert.match(h, /<dl[^>]*>.*<dt[^>]*>RUC<\/dt>.*<dd[^>]*>20123456789<\/dd>/s);
  });
});
