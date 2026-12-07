// Los componentes de la web, dibujados como HTML: cada uno se anuncia bien a
// quien usa un lector de pantalla y lleva lo que pide RF-TAL-19. La revisión de
// axe en un navegador de verdad la hace la prueba de punta a punta de
// aplicaciones/talento.
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import * as catalogo from "../src/index.ts";
import {
  AreaDeTexto,
  AvisoDeError,
  Boton,
  CampoDeTexto,
  Casilla,
  Confirmacion,
  Eleccion,
  GrupoDeCasillas,
  IconoEntrar,
  LineaDeTiempo,
  ListaDeDatos,
  Marco,
  Pastilla,
  Selector,
  Tarjeta,
  Titulo,
} from "../src/index.ts";

const html = (nodo: React.ReactNode) => renderToStaticMarkup(nodo);

describe("ui-web: los componentes del catálogo", () => {
  it("RF-TAL-19: el Marco dice el nombre completo, la línea fija y el enlace al libro, en sus regiones", () => {
    const h = html(
      <Marco
        nombre="Coddvisor Talento"
        lineaPrivada="Servicio privado de Coddvisor. No es del Estado."
        textoSaltar="Ir al contenido"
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
    const h = html(
      <Boton intent="principal" ancho="completo" icono={<IconoEntrar />} cargando>
        Entrar con Google
      </Boton>,
    );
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

  it("RF-TAL-19: ocupado, el botón muestra su ícono de espera en lugar del suyo y no se apaga", () => {
    const quieto = html(<Boton icono={<IconoEntrar />}>Entrar</Boton>);
    const ocupado = html(
      <Boton icono={<IconoEntrar />} cargando>
        Entrar
      </Boton>,
    );
    assert.include(quieto, 'data-icono="entrar"');
    assert.notInclude(ocupado, 'data-icono="entrar"');
    assert.include(ocupado, 'data-icono="espera"');
    assert.include(ocupado, "disabled:not-aria-busy:opacity");
  });

  it("RF-TAL-19: Entrar con Google es el botón del catálogo, no un componente aparte", () => {
    assert.notProperty(catalogo, "BotonDeGoogle");
  });

  it("RF-TAL-19: el logo de cada modo sigue al data-tema de la página", () => {
    const h = html(
      <Marco
        nombre="Coddvisor Talento"
        lineaPrivada="Servicio privado de Coddvisor. No es del Estado."
        textoSaltar="Ir al contenido"
        logo="/claro.svg"
        logoOscuro="/oscuro.svg"
        hrefInicio="/"
        enlacesDelPie={[]}
      >
        <Titulo>Inicio</Titulo>
      </Marco>,
    );
    assert.notInclude(h, "prefers-color-scheme");
    assert.match(h, /<img[^>]*src="\/claro.svg"[^>]*class="[^"]*dark:hidden/);
    assert.match(h, /<img[^>]*src="\/oscuro.svg"[^>]*class="[^"]*hidden dark:block/);
  });

  it("RF-TAL-19: el marco empieza con un enlace para ir al contenido", () => {
    const h = html(
      <Marco
        nombre="Coddvisor Talento"
        lineaPrivada="Servicio privado de Coddvisor. No es del Estado."
        textoSaltar="Ir al contenido"
        hrefInicio="/"
        enlacesDelPie={[]}
      >
        <Titulo>Inicio</Titulo>
      </Marco>,
    );
    assert.match(h, /^<div[^>]*><a href="#contenido"[^>]*>Ir al contenido<\/a>/);
  });

  it("RF-TAL-19: la tarjeta con título se anuncia con el mismo título que se ve", () => {
    const h = html(
      <Tarjeta titulo="Su negocio">
        <p>Bodega</p>
      </Tarjeta>,
    );
    const id = /<h2[^>]*\sid="([^"]+)"[^>]*>Su negocio<\/h2>/.exec(h)?.[1];
    assert.isString(id);
    assert.match(h, new RegExp(`<section[^>]*aria-labelledby="${id}"`));
  });

  it("RF-TAL-08: el área de texto asocia su etiqueta y su error, y marca lo inválido", () => {
    const h = html(<AreaDeTexto etiqueta="Su experiencia" error="Es muy largo" />);
    const id = /<textarea[^>]*\sid="([^"]+)"/.exec(h)?.[1];
    assert.isString(id);
    assert.include(h, `for="${id}"`);
    assert.match(h, /<textarea[^>]*aria-invalid="true"/);
  });

  it("RF-TAL-08: la casilla lleva su texto como etiqueta y su error leído con ella", () => {
    const h = html(<Casilla etiqueta="Acepto" error="Marque la casilla" name="acepto" />);
    const id = /<input[^>]*\sid="([^"]+)"/.exec(h)?.[1];
    assert.match(h, /<input[^>]*type="checkbox"/);
    assert.match(h, new RegExp(`<label[^>]*for="${id}"[^>]*>.*Acepto`, "s"));
    const describe = /aria-describedby="([^"]+)"/.exec(h)?.[1] ?? "";
    assert.include(h, `id="${describe}"`);
  });

  it("RF-TAL-08: un grupo de casillas o de opciones va en un fieldset con su leyenda", () => {
    const opciones = [
      { valor: "a", texto: "Cocina" },
      { valor: "b", texto: "Caja" },
    ];
    const casillas = html(
      <GrupoDeCasillas leyenda="Sus oficios" name="oficios" opciones={opciones} elegidas={["b"]} />,
    );
    assert.match(casillas, /<fieldset[^>]*><legend[^>]*>Sus oficios<\/legend>/);
    assert.lengthOf([...casillas.matchAll(/type="checkbox"/g)], 2);
    assert.match(
      casillas,
      /<input[^>]*value="b"[^>]*checked=""|<input[^>]*checked=""[^>]*value="b"/,
    );
    const radios = html(
      <Eleccion leyenda="Opción" name="opcion" opciones={opciones} error="Elija una" />,
    );
    assert.lengthOf([...radios.matchAll(/type="radio"/g)], 2);
    assert.lengthOf([...radios.matchAll(/aria-invalid="true"/g)], 2);
    for (const m of radios.matchAll(/<input[^>]*\sid="([^"]+)"/g))
      assert.include(radios, `for="${m[1]}"`);
  });

  it("RF-TAL-09: la pastilla dice la situación con ícono y texto, y la línea de tiempo es una lista ordenada", () => {
    const p = html(<Pastilla tono="correcto">Le interesa</Pastilla>);
    assert.match(p, /<svg[^>]*aria-hidden="true"/);
    assert.include(p, 'data-icono="correcto"');
    assert.include(p, "Le interesa");
    const t = html(
      <LineaDeTiempo
        nombre="Lo que pasó"
        pasos={[{ titulo: "Postuló", detalle: "7 de diciembre" }, { titulo: "Le interesa" }]}
      />,
    );
    assert.match(t, /<ol[^>]*aria-label="Lo que pasó"/);
    assert.lengthOf([...t.matchAll(/<li/g)], 2);
  });

  it("RF-TAL-09: la confirmación solo existe abierta, nombrada por su título y sin botón ámbar", () => {
    const props = {
      titulo: "¿Retirar su postulación?",
      confirmar: "Retirar",
      volver: "Volver",
      alConfirmar: () => {},
      alVolver: () => {},
    };
    assert.strictEqual(
      html(
        <Confirmacion abierta={false} {...props}>
          <p>Texto</p>
        </Confirmacion>,
      ),
      "",
    );
    const h = html(
      <Confirmacion abierta {...props} error="No se pudo">
        <p>Texto</p>
      </Confirmacion>,
    );
    const id = /<dialog[^>]*aria-labelledby="([^"]+)"/.exec(h)?.[1];
    assert.isString(id);
    assert.match(h, new RegExp(`id="${id}"[^>]*><h2[^>]*>¿Retirar su postulación\\?`));
    assert.match(h, /role="alert"/);
    assert.notInclude(h, "bg-primary");
  });
});
