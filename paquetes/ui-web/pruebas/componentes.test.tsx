// Los componentes de la web, dibujados como HTML: cada uno se anuncia bien a
// quien usa un lector de pantalla y lleva lo que pide RF-TAL-19. La revisión de
// axe en un navegador de verdad la hace la prueba de punta a punta de
// aplicaciones/talento.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { confirmacion, marco, pagina, panelLateral } from "@coddvisor/ui-recetas";
import { isValidElement, type MouseEvent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import * as catalogo from "../src/index.ts";
import {
  Apartado,
  AreaDeTexto,
  AvisoDeError,
  AvisoFijo,
  BarraDeAccion,
  BarraDeAvance,
  Boton,
  BotonEnlace,
  CampoDeTexto,
  Casilla,
  Cifra,
  Confirmacion,
  ConIcono,
  ConIniciales,
  Conversacion,
  CopiarEnlace,
  DosColumnas,
  Eleccion,
  Encabezado,
  GrupoDeCasillas,
  IconoEntrar,
  IconoEnviar,
  IconoLibro,
  IconoMaletin,
  IconoSalir,
  IconoUsuario,
  Iniciales,
  LineaDeTiempo,
  ListaDeDatos,
  ListaDeFilas,
  ListaYDetalle,
  Marco,
  MensajePasajero,
  Menu,
  Pagina,
  PanelLateral,
  Parrafo,
  Pastilla,
  type PestanaDelMarco,
  type PropsDelMarco,
  ProveedorDeMensajes,
  Selector,
  Tarjeta,
  TarjetaDeCifra,
  Titulo,
  Vacio,
} from "../src/index.ts";
import { esClicSimple } from "../src/navegacion.tsx";

const html = (nodo: React.ReactNode) => renderToStaticMarkup(nodo);

/** Lo que hace discreto a un botón o a un enlace (EX-18, R36): 48 px de alto, su ícono y nada de subrayado. */
function esDiscreto(h: string, palabra: string) {
  const control = new RegExp(`<(a|button)[^>]*>(?:(?!</\\1>).)*${palabra}</\\1>`, "s").exec(h)?.[0];
  assert.isString(control, `no hay un botón ni un enlace «${palabra}»`);
  const clases = (/class="([^"]*)"/.exec(control as string)?.[1] ?? "")
    .replaceAll("&amp;", "&")
    .replaceAll("&gt;", ">")
    .split(/\s+/);
  assert.include(clases, "min-h-control", palabra);
  assert.include(clases, "no-underline", palabra);
  assert.notMatch(clases.join(" "), /(?:^|[\s:])underline(?:\s|$)/, palabra);
  assert.include(clases, "[&>svg]:size-icon-md", palabra);
  assert.match(control as string, /^<[^>]+><svg[^>]*aria-hidden="true"/, `${palabra}: su ícono`);
}

describe("ui-web: los componentes del catálogo", () => {
  it("RF-TAL-19: el Marco dice el nombre completo, la línea fija y el enlace al libro, en sus regiones", () => {
    const h = html(
      <Marco
        nombre="Coddvisor Talento"
        lineaPrivada="Servicio privado de Coddvisor. No es del Estado."
        textoSaltar="Ir al contenido"
        hrefInicio="/"
        enlacesDelPie={[
          {
            texto: "Libro de reclamaciones",
            href: "https://libro.example/",
            icono: <IconoLibro />,
          },
        ]}
      >
        <Titulo>Inicio</Titulo>
      </Marco>,
    );
    // Los dos en la cabecera; desde R12, la línea privada va primero, en su fila delgada (decisión 14).
    assert.match(h, /<header[^>]*>.*Servicio privado de Coddvisor.*Coddvisor Talento.*<\/header>/s);
    assert.match(h, /<main[^>]*id="contenido"[^>]*>.*<h1[^>]*>Inicio<\/h1>/s);
    assert.match(
      h,
      /<footer[^>]*>.*href="https:\/\/libro.example\/"[^>]*>.*Libro de reclamaciones/s,
    );
  });

  // El marco nuevo (R12): nacieron como falla esperada en T22, y T27 les quitó la marca.
  const marcoNuevo = (hijos: React.ReactNode) =>
    html(
      <Marco
        nombre="Coddvisor Talento"
        producto="Talento"
        logotipo="/logotipo.svg"
        logo="/gato.svg"
        lineaPrivada="Servicio privado de Coddvisor. No es del Estado."
        textoSaltar="Ir al contenido"
        hrefInicio="/"
        enlacesDelPie={[
          {
            texto: "Libro de reclamaciones",
            href: "https://libro.example/",
            icono: <IconoLibro />,
          },
        ]}
      >
        {hijos}
      </Marco>,
    );

  it("RF-TAL-19: la cabecera es un bloque oscuro que abre con la línea privada en su fila, antes de la firma", () => {
    const h = marcoNuevo(<Titulo>Inicio</Titulo>);
    const cabecera = /<header[^>]*>.*<\/header>/s.exec(h)?.[0] ?? "";
    assert.match(cabecera, /^<header[^>]*data-tema="oscuro"/);
    const linea = cabecera.indexOf("Servicio privado de Coddvisor");
    const firma = cabecera.search(/<a[^>]*href="\/"/);
    assert.isAbove(linea, -1);
    assert.isAbove(firma, linea, "la línea privada va antes de la firma");
  });

  it("RF-TAL-19: la firma dice «Coddvisor Talento» completo: en el celular en texto junto al gato, y en la computadora el logotipo y el producto", () => {
    const h = marcoNuevo(<Titulo>Inicio</Titulo>);
    const firma = /<a[^>]*href="\/"[^>]*>.*?<\/a>/s.exec(h)?.[0] ?? "";
    assert.match(firma, /aria-label="Coddvisor Talento"/);
    assert.match(firma, />Coddvisor Talento</);
    assert.match(firma, />Talento</);
    // Los dos logos son decorativos: el nombre ya lo dice.
    assert.match(
      firma,
      /<img[^>]*src="\/logotipo.svg"[^>]*alt=""|<img[^>]*alt=""[^>]*src="\/logotipo.svg"/,
    );
    assert.match(
      firma,
      /<img[^>]*src="\/gato.svg"[^>]*alt=""|<img[^>]*alt=""[^>]*src="\/gato.svg"/,
    );
  });

  it("RF-TAL-66, EX-17: en el teléfono, el título de una sección es más chico que el de la página", () => {
    const pagina = html(<Encabezado titulo="Su equipo" />);
    assert.match(pagina, /<h1[^>]*\btext-h2 tablet:text-h1\b/);
    const seccion = html(<Titulo nivel={2}>Sus locales</Titulo>);
    assert.match(seccion, /<h2[^>]*\btext-card-title-wide tablet:text-h2\b/);
  });

  it("RF-TAL-19: el libro de reclamaciones va en el pie, también oscuro", () => {
    const h = marcoNuevo(<Titulo>Inicio</Titulo>);
    assert.match(
      h,
      /<footer[^>]*data-tema="oscuro"[^>]*>.*href="https:\/\/libro.example\/"[^>]*>.*Libro de reclamaciones/s,
    );
    // Es un enlace suelto: subrayado, y con el alto de un control (EX-18, RF-TAL-66).
    assert.match(
      /<footer.*<\/footer>/s.exec(h)?.[0] ?? "",
      /<li><a[^>]*class="[^"]*min-h-control[^"]*\bunderline\b[^"]*"[^>]*>.*Libro de reclamaciones<\/a><\/li>/s,
    );
  });

  it("EX-17: bajo la cabecera va la franja, con sus siete papeles de color en orden", () => {
    const h = marcoNuevo(<Titulo>Inicio</Titulo>);
    const cabecera = /<header[^>]*>.*<\/header>/s.exec(h)?.[0] ?? "";
    const papeles = [...cabecera.matchAll(/bg-brand-stripe-(\d)/g)].map((m) => m[1]);
    assert.deepEqual(papeles, ["1", "2", "3", "4", "5", "6", "7"]);
  });

  it("EX-08, EX-18: las iniciales van en un círculo decorativo: dos letras del nombre, una si el nombre tiene una, y el ícono si no hay nombre", () => {
    const letras = (nombre: string) => {
      const h = html(<Iniciales nombre={nombre} />);
      assert.match(h, /^<span[^>]*aria-hidden="true"/);
      return h.replace(/<[^>]+>/g, "");
    };
    assert.strictEqual(letras("Rosa Quispe"), "RQ");
    assert.strictEqual(letras("Rosa María Quispe Huamán"), "RM");
    // Las palabras que unen («de», «los») no cuentan si hay nombres con mayúscula.
    assert.strictEqual(letras("María de los Ángeles"), "MÁ");
    assert.strictEqual(letras("rosa quispe"), "RQ");
    assert.strictEqual(letras("A"), "A");
    assert.strictEqual(letras("  Lucía  "), "L");
    const sinNombre = html(<Iniciales nombre="   " />);
    assert.include(sinNombre, 'data-icono="usuario"');
    assert.strictEqual(sinNombre.replace(/<[^>]+>/g, ""), "");
  });

  it("EX-08, EX-18: junto a sus iniciales va lo que se sabe de la persona, y las iniciales no se anuncian", () => {
    const h = html(
      <ConIniciales nombre="Rosa Quispe">
        <span>Rosa Quispe (usted)</span>
        <span>rosa@example.com</span>
      </ConIniciales>,
    );
    assert.match(h, /<span[^>]*aria-hidden="true"[^>]*>RQ<\/span>/);
    assert.include(h, "Rosa Quispe (usted)");
    assert.include(h, "rosa@example.com");
  });

  it("EX-08, EX-11: el mensaje pasajero se anuncia como estado y «Deshacer» es optativo", () => {
    // Un estado se anuncia sin quitarle el foco a nadie: la región es status y polite, nunca alert.
    const region = html(<ProveedorDeMensajes>{null}</ProveedorDeMensajes>);
    assert.match(region, /role="status"/);
    assert.match(region, /aria-live="polite"/);
    assert.notInclude(region, "alert");
    const solo = html(<MensajePasajero texto="Su aviso ya está publicado." />);
    assert.include(solo, "Su aviso ya está publicado.");
    assert.notInclude(solo, "<button");
    const con = html(
      <MensajePasajero
        texto="Renovado por 30 días más."
        deshacer={{ texto: "Deshacer", alElegir: () => {} }}
      />,
    );
    assert.match(con, /<button[^>]*type="button"[^>]*>Deshacer<\/button>/);
    // El ícono acompaña al texto: decorativo.
    assert.match(
      html(<MensajePasajero texto="Listo" icono={<IconoEntrar />} />),
      /<svg[^>]*aria-hidden="true"/,
    );
  });

  it("RF-TAL-29: a una página con su ancla se llega por un enlace, también con el teclado; sin ella, no lleva ni una cosa ni la otra", () => {
    assert.include(html(<Pagina ancla="trabajos">Uno</Pagina>), '<div id="trabajos" tabindex="-1"');
    assert.notMatch(html(<Pagina>Uno</Pagina>), / id=| tabindex=/);
  });

  it("RF-TAL-29: con las salidas aparte, la firma y el pie abren otra pestaña; sin ellas, no", () => {
    const enlaces = (salidasAparte?: boolean) =>
      [
        ...html(
          <Marco
            nombre="Coddvisor Talento"
            lineaPrivada="Servicio privado"
            textoSaltar="Ir al contenido"
            hrefInicio="/"
            enlacesDelPie={[{ texto: "Libro", href: "/libro", icono: <IconoLibro /> }]}
            salidasAparte={salidasAparte}
          >
            x
          </Marco>,
        ).matchAll(/<a [^>]*>/g),
      ].map(([a]) => a);
    const aparte = enlaces(true).filter((a) => !a.includes("#contenido"));
    assert.lengthOf(aparte, 2);
    for (const a of aparte) {
      assert.include(a, 'target="_blank"');
      assert.include(a, 'rel="noreferrer"');
    }
    for (const a of enlaces()) assert.notInclude(a, "target=");
  });

  it("EX-08, EX-11: el Marco lleva la región donde se anuncian los mensajes, y nace vacía", () => {
    const h = html(
      <Marco
        nombre="Coddvisor Talento"
        lineaPrivada="Servicio privado de Coddvisor."
        textoSaltar="Ir al contenido"
        hrefInicio="/"
        enlacesDelPie={[]}
      >
        <p>Página</p>
      </Marco>,
    );
    const region = /<div[^>]*role="status"[^>]*>(.*?)<\/div>/s.exec(h);
    assert.isNotNull(region);
    assert.strictEqual(region?.[1], "");
    assert.lengthOf([...h.matchAll(/role="status"/g)], 1);
  });

  it("EX-08, EX-21: la tarjeta lleva el título como enlace de toda la tarjeta, sus datos, una cifra por opción, cuántas más hay y su pie", () => {
    const h = html(
      <TarjetaDeCifra
        titulo="Cajera"
        href="/trabajos/1"
        datos={["Comas", "Caja"]}
        opciones={[
          { cifra: "S/ 1,300.00", unidad: "al mes", detalle: "Una" },
          { cifra: "S/ 60.00", unidad: "por día", detalle: "Dos" },
          { cifra: "S/ 1,500.00", unidad: "al mes" },
        ]}
        resto="y 17 opciones más"
        pie="Publicado hoy"
        accion="Ver el aviso"
      />,
    );
    // El título va primero; es un h2 con el enlace dentro.
    assert.match(h, /^<article[^>]*><h2[^>]*><a[^>]*href="\/trabajos\/1"[^>]*>Cajera<\/a><\/h2>/);
    // Toda la tarjeta se toca: el enlace la cubre, y la tarjeta muestra el anillo del foco.
    assert.match(h, /<a[^>]*class="[^"]*after:absolute[^"]*after:inset-0/);
    assert.match(h, /<article[^>]*class="[^"]*relative[^"]*has-\[a:focus-visible\]:outline-solid/);
    // Los datos no son una lista: la lista es solo de las opciones, cada una con su cifra y su unidad.
    assert.equal(h.match(/<li[ >]/g)?.length, 3);
    for (const [cifra, unidad] of [
      ["S/ 1,300.00", "al mes"],
      ["S/ 60.00", "por día"],
      ["S/ 1,500.00", "al mes"],
    ])
      assert.match(h, new RegExp(`>${cifra}</span><span[^>]*>${unidad}</span>`));
    // Después, cuántas más hay y el pie. «Ver el aviso» no es otro enlace ni se oye dos veces.
    assert.match(h, /<\/ul><p[^>]*>y 17 opciones más<\/p><p[^>]*><span>Publicado hoy<\/span>/);
    assert.match(h, /<span[^>]*aria-hidden="true"[^>]*>Ver el aviso<svg/);
    assert.equal(h.match(/<a /g)?.length, 1);
    // Ni una sombra en reposo: solo la luz hacia adentro.
    assert.notMatch(h, /shadow-(sm|md|lg)\b/);
  });

  it("EX-08: la tarjeta elegida lo dice con aria-current y el borde del enlace; sin opciones, no hay lista", () => {
    const elegida = html(<TarjetaDeCifra titulo="Cajera" href="/x" elegida />);
    assert.match(elegida, /<a[^>]*aria-current="true"/);
    assert.match(elegida, /<article[^>]*class="[^"]*border-link/);
    assert.notMatch(elegida, /<ul|<li/);
    const comun = html(<TarjetaDeCifra titulo="Cajera" href="/x" nivel={3} />);
    assert.notMatch(comun, /aria-current/);
    assert.match(comun, /<h3[^>]*><a/);
  });

  it("EX-08: solo un clic simple cambia de página aquí mismo; con Ctrl, Cmd, Mayúsculas, Alt o la rueda, el navegador abre otra pestaña", () => {
    const clic = (c: Partial<MouseEvent<HTMLAnchorElement>>) =>
      ({
        button: 0,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        ...c,
      }) as MouseEvent<HTMLAnchorElement>;
    assert.isTrue(esClicSimple(clic({})));
    for (const c of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
      { button: 1 },
    ])
      assert.isFalse(esClicSimple(clic(c)), JSON.stringify(c));
  });

  it("EX-08: la lista y el detalle: la lista nombrada, un elemento por fila, y el lado del detalle nombrado; sin nada elegido, dice qué hacer", () => {
    const sin = html(
      <ListaYDetalle
        nombreDeLaLista="Avisos"
        elementos={[
          { clave: "1", nodo: "Cajera" },
          { clave: "2", nodo: "Mozo" },
        ]}
        nombreDelDetalle="El aviso elegido"
        detalle={null}
        sinElegir="Elija un aviso de la lista para verlo aquí."
      />,
    );
    assert.match(sin, /<ul[^>]*aria-label="Avisos"[^>]*><li>Cajera<\/li><li>Mozo<\/li><\/ul>/);
    assert.match(
      sin,
      /<aside[^>]*aria-label="El aviso elegido"[^>]*>.*<h2[^>]*>Elija un aviso de la lista para verlo aquí\.<\/h2>/s,
    );
    // Sin nada elegido, el teléfono no muestra el lado del detalle; la lista, sí.
    assert.match(sin, /<aside[^>]*class="[^"]*max-desktop:hidden/);
    assert.notMatch(sin, /<div class="[^"]*max-desktop:hidden[^"]*"><ul/);
  });

  it("EX-08: con algo elegido, el detalle reemplaza al texto, y en el teléfono se ve solo él", () => {
    const con = html(
      <ListaYDetalle
        nombreDeLaLista="Avisos"
        elementos={[{ clave: "1", nodo: "Cajera" }]}
        nombreDelDetalle="El aviso elegido"
        detalle={<Titulo nivel={2}>Cajera</Titulo>}
        sinElegir="Elija un aviso de la lista para verlo aquí."
      />,
    );
    assert.notInclude(con, "Elija un aviso");
    assert.match(con, /<div class="[^"]*max-desktop:hidden[^"]*"><ul/);
    assert.notMatch(con, /<aside[^>]*class="[^"]*max-desktop:hidden/);
  });

  it("EX-08: una lista vacía muestra su pantalla vacía en lugar de una lista sin filas", () => {
    const vacia = html(
      <ListaYDetalle
        nombreDeLaLista="Avisos"
        elementos={[]}
        vacio={<Vacio titulo="Todavía no hay avisos." />}
        nombreDelDetalle="El aviso elegido"
        detalle={null}
        sinElegir="Elija un aviso."
      />,
    );
    assert.include(vacia, "Todavía no hay avisos.");
    assert.notMatch(vacia, /<ul/);
  });

  it("EX-08, EX-14: la pantalla vacía dice qué pasa con un título, un ícono decorativo y, si lo hay, el siguiente paso", () => {
    const h = html(
      <Vacio
        icono={<IconoEntrar />}
        titulo="La cola está al día."
        detalle="Cuando llegue algo, aparece aquí."
      >
        <a href="/avisos">Ver los avisos</a>
      </Vacio>,
    );
    assert.match(h, /<h2[^>]*>La cola está al día\.<\/h2>/);
    assert.include(h, "Cuando llegue algo, aparece aquí.");
    assert.match(h, /<svg[^>]*aria-hidden="true"/);
    assert.include(h, '<a href="/avisos">Ver los avisos</a>');
    // No es una alerta ni se anuncia: es un lugar donde no hay nada.
    assert.notMatch(h, /role="(?:alert|status)"/);
    // Si es la página entera (un error), su título es el h1.
    assert.match(html(<Vacio nivel={1} titulo="No existe." />), /<h1[^>]*>No existe\.<\/h1>/);
    const sinPaso = html(<Vacio titulo="Nada aquí." />);
    assert.notInclude(sinPaso, "<svg");
    assert.notInclude(sinPaso, "<p");
  });

  it("EX-08, EX-18: el menú es un botón que dice si está abierto y qué controla, y una lista de enlaces y botones que nace cerrada", () => {
    const h = html(
      <Menu
        etiqueta="Su cuenta"
        boton={<Iniciales nombre="Rosa Quispe" />}
        titulo="Rosa Quispe"
        grupos={[
          [
            { texto: "Mi perfil", href: "/perfil" },
            { texto: "Mi cuenta", href: "/cuenta" },
          ],
          [{ texto: "Salir", alElegir: () => {} }],
        ]}
      />,
    );
    const boton = /<button[^>]*>/.exec(h)?.[0] ?? "";
    assert.match(boton, /type="button"/);
    // Su nombre va como texto oculto: las iniciales del botón no se anuncian.
    assert.match(
      h,
      /<button[^>]*><span[^>]*sr-only[^>]*>Su cuenta<\/span><span aria-hidden="true"/,
    );
    assert.match(boton, /aria-expanded="false"/);
    const id = /aria-controls="([^"]+)"/.exec(boton)?.[1];
    assert.isString(id);
    // React lo escribe como popoverTarget; en HTML, el nombre de un atributo no distingue mayúsculas.
    assert.match(boton, new RegExp(`popovertarget="${id}"`, "i"));
    const panel = new RegExp(`<div[^>]*id="${id}"[^>]*>.*</div>`, "s").exec(h)?.[0] ?? "";
    assert.match(panel, /popover="auto"/);
    assert.match(panel, /<p[^>]*>Rosa Quispe<\/p>/);
    assert.lengthOf([...panel.matchAll(/<ul/g)], 2);
    assert.match(panel, /<li[^>]*><a[^>]*href="\/perfil"[^>]*>Mi perfil<\/a><\/li>/);
    assert.match(panel, /<li[^>]*><button[^>]*type="button"[^>]*>Salir<\/button><\/li>/);
    // Un menú no es un botón ámbar. Solo lleva sombra su panel, y solo abierto, que es cuando flota (EX-10, EX-17).
    assert.notInclude(h, "bg-primary");
    assert.match(panel, /^<div[^>]*class="[^"]*\bopen:shadow-menu\b/);
    assert.notMatch(h.replace(/(?:open|data-abierto):shadow-menu/g, ""), /\bshadow-(?!\[inset)/);
    // El patrón de divulgación: ni role="menu" ni role="menuitem", que piden flechas y no Tab.
    assert.notInclude(h, 'role="menu');
  });

  it("EX-18, EX-08: el botón discreto mide 48 px, lleva su ícono y no va subrayado ni con relleno, como botón y como enlace", () => {
    const boton = html(
      <Boton intent="discreto" icono={<IconoSalir />}>
        Salir de su cuenta
      </Boton>,
    );
    const enlace = html(
      <BotonEnlace intent="discreto" icono={<IconoLibro />} href="/libro">
        Libro de reclamaciones
      </BotonEnlace>,
    );
    esDiscreto(boton, "Salir de su cuenta");
    esDiscreto(enlace, "Libro de reclamaciones");
    for (const h of [boton, enlace]) {
      assert.include(h, "bg-transparent");
      // No compite con el principal ni con el tonal, y no se pinta como un enlace dentro de una frase.
      assert.notMatch(h, /\b(?:bg-primary|bg-secondary|text-link)\b/);
    }
  });

  it("EX-18: el botón discreto no se puede escribir sin su ícono, que es lo que dice que se toca, ni a todo el ancho", () => {
    // Lo frena el compilador (`tipos`): si un día dejara de hacerlo, sobraría la marca y la revisión fallaría.
    // Con el enlace del enrutador no lo ve: eso lo mira herramientas/pantallas-sin-estilos.test.ts.
    // @ts-expect-error El discreto sin ícono no existe.
    const sinIcono = <Boton intent="discreto">Salir</Boton>;
    const enlaceSinIcono = (
      // @ts-expect-error Tampoco como enlace.
      <BotonEnlace intent="discreto" href="/libro">
        Libro
      </BotonEnlace>
    );
    const aTodoElAncho = (
      // @ts-expect-error Ni a todo el ancho: mide lo de su palabra.
      <Boton intent="discreto" ancho="completo" icono={<IconoSalir />}>
        Salir
      </Boton>
    );
    assert.isObject(sinIcono);
    assert.isObject(enlaceSinIcono);
    assert.isObject(aTodoElAncho);
    // Los demás siguen con su ícono opcional.
    assert.isObject(<Boton intent="enlace">Cancelar</Boton>);
  });

  it("EX-08, EX-10: el encabezado lleva «Volver» antes del título, el título, su bajada y sus acciones", () => {
    const h = html(
      <Encabezado
        titulo="Mis avisos"
        bajada="Lo que publicó su negocio."
        volver={{ texto: "Volver a su cuenta", href: "/cuenta" }}
        acciones={<Boton>Invitar</Boton>}
      />,
    );
    assert.match(
      h,
      /<a[^>]*href="\/cuenta"[^>]*>.*Volver a su cuenta<\/a>.*<h1[^>]*>Mis avisos<\/h1>.*<p[^>]*>Lo que publicó su negocio.<\/p>/s,
    );
    // «Volver» es un botón discreto (R36; antes, un enlace subrayado): se reconoce por su ícono decorativo.
    assert.match(h, /<a[^>]*href="\/cuenta"[^>]*><svg[^>]*aria-hidden="true"/);
    esDiscreto(h, "Volver a su cuenta");
    assert.include(h, "Invitar");
    assert.notInclude(h, "data-tema");
    // Sin volver ni bajada, solo el título.
    const solo = html(<Encabezado titulo="Su cuenta" />);
    assert.notInclude(solo, "<a");
    assert.notInclude(solo, "<p");
  });

  it("EX-08, EX-17: la segunda línea de la bajada la pone el catálogo, en su propio renglón", () => {
    const h = html(
      <Encabezado portada="baja" titulo="Cocina" bajada="Bodega" bajadaAparte="Razón social" />,
    );
    assert.match(h, /<p[^>]*>Bodega<span class="block">Razón social<\/span><\/p>/);
  });

  it("EX-08: la portada es un bloque oscuro, con el título grande y su bajada, baja y alta", () => {
    const textos = { titulo: "Trabajos cerca de usted", bajada: "Sin pagar nada." };
    for (const [portada, nodo] of [
      ["baja", <Encabezado key="baja" portada="baja" {...textos} />],
      ["alta", <Encabezado key="alta" portada="alta" {...textos} />],
    ] as const) {
      const h = html(nodo);
      assert.match(
        h,
        new RegExp(
          `^<div data-portada="${portada}"[^>]*><div[^>]*data-tema="oscuro"[^>]*class="[^"]*bg-card`,
        ),
      );
      assert.match(
        h,
        /<h1[^>]*class="[^"]*desktop:text-h1-wide[^"]*"[^>]*>Trabajos cerca de usted<\/h1>/,
      );
      assert.match(h, /<p[^>]*>Sin pagar nada\.<\/p>/);
    }
  });

  it("EX-08, RF-TAL-19: una portada no se puede escribir sin su bajada, la línea que dice de qué trata la página", () => {
    // Lo frena el compilador (`tipos`), como al botón discreto sin su ícono.
    // @ts-expect-error La baja, sin bajada.
    const baja = <Encabezado portada="baja" titulo="Mi cuenta" />;
    // @ts-expect-error La alta, sin bajada.
    const alta = <Encabezado portada="alta" titulo="Trabajos" />;
    // @ts-expect-error La de una persona, sin su dato.
    const dePersona = <Encabezado portada="baja" titulo="Mi cuenta" persona="Ana Flores Rojas" />;
    // @ts-expect-error Ni con una bajada que puede no llegar: quien la arma dice qué va en su lugar.
    const talVez = <Encabezado portada="baja" titulo="Mi cuenta" bajada={undefined} />;
    for (const nodo of [baja, alta, dePersona, talVez]) assert.isObject(nodo);
    // Sin portada, la bajada es opcional.
    assert.isObject(<Encabezado titulo="Mi cuenta" />);
  });

  it("EX-08, EX-17: la portada lleva su rótulo arriba del título, en la letra de máquina, y sin rótulo no deja nada", () => {
    const h = html(
      <Encabezado
        portada="alta"
        antetitulo="Muestre su talento"
        titulo="Trabajos cerca de usted"
        bajada="Sin pagar nada."
      />,
    );
    assert.match(
      h,
      /<p[^>]*class="[^"]*font-mono[^"]*uppercase[^"]*"[^>]*>Muestre su talento<\/p>.*<h1/s,
    );
    assert.notInclude(
      html(<Encabezado portada="alta" titulo="Trabajos" bajada="Sin pagar nada." />),
      "uppercase",
    );
  });

  it("EX-17, RF-TAL-19: la franja de siete papeles cierra la portada por abajo, fuera del bloque oscuro, para que su línea siga el modo de la página", () => {
    const h = html(<Encabezado portada="baja" titulo="Quienes postulan" bajada="Su aviso." />);
    const papeles = [...h.matchAll(/bg-brand-stripe-(\d)/g)].map((m) => m[1]);
    assert.deepEqual(papeles, ["1", "2", "3", "4", "5", "6", "7"]);
    // El bloque oscuro se cierra antes de la franja, que es lo último y solo decora.
    assert.match(
      h,
      /Su aviso\.<\/p>(?:<\/div>){3}<div aria-hidden="true" class="[^"]*border-brand-stripe-line/,
    );
    assert.notInclude(html(<Encabezado titulo="Quienes postulan" />), "bg-brand-stripe");
  });

  it("RF-TAL-19, EX-17: con una portada en la página, la cabecera suelta su franja, para que haya una sola", () => {
    // La cabecera la esconde sola, con lo que hay en la página: nadie se lo avisa (`:has()`).
    const h = marcoNuevo(
      <Encabezado portada="baja" titulo="Quienes postulan" bajada="Su aviso." />,
    );
    const franja = /<header.*?(<div aria-hidden="true"[^>]*>)<span[^>]*bg-brand-stripe-1/s.exec(h);
    // React escapa las comillas de la clase. Una portada que React escondió no cuenta (marco.e2e.ts lo mide).
    assert.include(
      (franja?.[1] ?? "").replaceAll("&#x27;", "'"),
      "group-has-[[data-portada]:not([style*='none'])]/marco:hidden",
    );
    assert.match(h, /<div[^>]*class="group\/marco /);
  });

  it("EX-08, EX-18, EX-22: el título de la portada de una persona es el de la página; debajo, su nombre y su dato, con sus iniciales, que no se anuncian", () => {
    const h = html(
      <Encabezado
        portada="baja"
        persona="Ana Flores Rojas"
        titulo="Mi cuenta"
        bajada="ana@ejemplo.pe"
      />,
    );
    assert.match(h, /<span[^>]*aria-hidden="true"[^>]*>AF<\/span>/);
    // Del h1 salen el nombre de la pestaña y el foco (aplicaciones/talento, pagina-abierta.ts): con el nombre de
    // la persona ahí, quedaría en el historial de un equipo prestado.
    assert.match(
      h,
      /<h1[^>]*>Mi cuenta<\/h1><p[^>]*class="[^"]*text-h1[^"]*"[^>]*>Ana Flores Rojas<\/p>.*<p[^>]*>ana@ejemplo\.pe<\/p>/s,
    );
    // El nombre no va en el tamaño del título de una portada: no es un anuncio, es quién es.
    assert.notInclude(h, "text-h1-wide");
    assert.notInclude(h, "uppercase");
  });

  it("EX-08: la portada alta lleva a un lado lo que explica la página, después del título y sus botones", () => {
    const h = html(
      <Encabezado
        portada="alta"
        titulo="Encuentre gente para su negocio."
        bajada="Registre su negocio."
        acciones={<Boton>Entrar</Boton>}
        lado={<p>Tres pasos</p>}
      />,
    );
    assert.match(h, /<\/h1>.*Registre su negocio\..*Entrar<\/button>.*<p>Tres pasos<\/p>/s);
  });

  it("EX-08, EX-17: la página toma su ancho de una medida con nombre: ancha, angosta, de entrar o la columna de hoy", () => {
    const ancho = (a: "ancha" | "angosta" | "entrar" | "columna") =>
      /max-w-([a-z-]+)/.exec(html(<Pagina ancho={a}>Texto</Pagina>))?.[1];
    assert.strictEqual(ancho("ancha"), "content-wide");
    assert.strictEqual(ancho("angosta"), "content-narrow");
    assert.strictEqual(ancho("entrar"), "content-entry");
    assert.strictEqual(ancho("columna"), "column");
    assert.match(html(<Pagina ancho="ancha">Texto</Pagina>), /^<div[^>]*>Texto<\/div>$/);
  });

  it("EX-08: una página dentro de otra no suma sus márgenes: lo que falla o carga se pone en su página sin saber si ya hay una", () => {
    assert.strictEqual(
      html(
        <Pagina ancho="ancha">
          <Pagina ancho="columna">
            <p>Texto</p>
          </Pagina>
        </Pagina>,
      ),
      html(
        <Pagina ancho="ancha">
          <p>Texto</p>
        </Pagina>,
      ),
    );
  });

  it("EX-33, EX-17: la cabecera, la portada y el pie van siempre a lo ancho, sea cual sea la página que llevan", () => {
    for (const ancho of ["ancha", "angosta", "lectura", "entrar", "columna"] as const) {
      const h = html(
        <Marco
          nombre="Coddvisor Talento"
          lineaPrivada="Servicio privado de Coddvisor. No es del Estado."
          textoSaltar="Ir al contenido"
          hrefInicio="/"
          enlacesDelPie={[]}
        >
          <Encabezado portada="baja" titulo="Mi cuenta" bajada="ana@ejemplo.pe" />
          <Pagina ancho={ancho}>Texto</Pagina>
        </Marco>,
      );
      // La línea privada, la firma y el pie van de borde a borde de la pantalla, sin tope (RF-TAL-66).
      const deLadoALado = [...h.matchAll(/class="(w-full px-4 tablet:px-6 wide:px-12 [^"]*)"/g)];
      assert.lengthOf(deLadoALado, 3, ancho);
      for (const [, clases] of deLadoALado) assert.notInclude(clases, "max-w-", ancho);
      // La portada, en el ancho de la página más ancha. La página, aparte, con el suyo.
      const portada = h.replace(/<div class="mx-auto w-full flex flex-col[^>]*>Texto<\/div>/, "");
      assert.notInclude(portada, "Texto<");
      const topes = [...portada.matchAll(/class="mx-auto w-full ([^"]*)"/g)].map((m) =>
        (m[1] ?? "").split(" ").filter((c) => c.includes("max-w-")),
      );
      assert.deepEqual(topes, [["max-w-content-wide"]], ancho);
    }
  });

  // El marco con su menú (R12, T28): el menú del lado, la cuenta y la barra de abajo del teléfono.
  const conMenu = (extra: Partial<PropsDelMarco>) =>
    html(
      <Marco
        nombre="Coddvisor Talento"
        lineaPrivada="Servicio privado de Coddvisor. No es del Estado."
        textoSaltar="Ir al contenido"
        hrefInicio="/"
        enlacesDelPie={[]}
        nombreDelMenu="Menú"
        {...extra}
      >
        <Titulo>Inicio</Titulo>
      </Marco>,
    );
  const navs = (h: string) => [...h.matchAll(/<nav[^>]*>.*?<\/nav>/gs)].map((m) => m[0]);
  const marcadas = (nav: string) =>
    [...nav.matchAll(/<(?:a|button)[^>]*aria-current="page"[^>]*>/g)].map((m) => m[0]);
  const cuenta = {
    nombre: "Rosa Quispe",
    etiqueta: "Su cuenta",
    pestana: "Cuenta",
    grupos: [[{ texto: "Mi cuenta", href: "/cuenta" }]],
  };
  const pestanas = [
    { texto: "Mis avisos", href: "/avisos" },
    { texto: "Su equipo", href: "/negocio/equipo" },
  ];

  it("EX-26: el menú del lado va en la cabecera y en la barra de abajo, y cada uno marca una sola pestaña: la de la página", () => {
    const h = conMenu({
      pestanas: [
        pestanas[0] as PestanaDelMarco,
        { ...pestanas[1], marcada: true } as PestanaDelMarco,
      ],
      cuenta,
    });
    const [arriba, abajo] = navs(h);
    assert.match(arriba ?? "", /^<nav[^>]*aria-label="Menú"/);
    assert.match(abajo ?? "", /^<nav[^>]*aria-label="Menú"/);
    assert.match(/<header[^>]*>.*<\/header>/s.exec(h)?.[0] ?? "", /<nav/);
    for (const nav of [arriba, abajo]) {
      const m = marcadas(nav ?? "");
      assert.lengthOf(m, 1);
      assert.include(m[0], 'href="/negocio/equipo"');
    }
  });

  it("EX-26: si la página no tiene su pestaña, la barra de abajo marca la última, la cuenta; la cabecera, ninguna", () => {
    const h = conMenu({ pestanas, cuenta });
    const [arriba, abajo] = navs(h);
    assert.lengthOf(marcadas(arriba ?? ""), 0);
    const m = marcadas(abajo ?? "");
    assert.lengthOf(m, 1);
    assert.match(m[0] ?? "", /^<button/);
    // La cuenta es la última de la barra, con su nombre visible.
    assert.match(
      abajo ?? "",
      /<button[^>]*aria-current="page"[^>]*>.*Cuenta<\/span><\/button>(?:(?!<button).)*<\/nav>$/s,
    );
  });

  it("EX-26: sin cuenta, la acción de la cabecera es la última pestaña del teléfono", () => {
    const h = conMenu({
      pestanas: [{ texto: "Avisos", href: "/", marcada: true }],
      accion: { texto: "Entrar", href: "/entrar" },
    });
    const abajo = navs(h)[1] ?? "";
    assert.match(abajo, /<a[^>]*href="\/entrar"[^>]*>.*Entrar.*<\/a><\/nav>$/s);
    const enEntrar = conMenu({
      pestanas: [{ texto: "Avisos", href: "/" }],
      accion: { texto: "Entrar", href: "/entrar" },
    });
    assert.include(marcadas(navs(enEntrar)[1] ?? "")[0], 'href="/entrar"');
  });

  it("EX-10, EX-18: la acción de la cabecera es secundaria, y la cuenta abre su menú desde sus iniciales", () => {
    const h = conMenu({ pestanas, cuenta, accion: { texto: "Publicar", href: "/avisos/nuevo" } });
    const cabecera = /<header[^>]*>.*<\/header>/s.exec(h)?.[0] ?? "";
    assert.match(
      cabecera,
      /<a(?=[^>]*href="\/avisos\/nuevo")(?=[^>]*class="[^"]*bg-secondary)[^>]*>/,
    );
    assert.notInclude(h, "bg-primary");
    assert.match(
      cabecera,
      /<button[^>]*aria-expanded="false"[^>]*><span[^>]*sr-only[^>]*>Su cuenta<\/span><span aria-hidden="true"[^>]*>RQ<\/span><\/button>/,
    );
  });

  it("RF-TAL-59, EX-08, EX-18: el panel de la cuenta va justo después de la cabecera, fuera del bloque oscuro, y su botón lo sigue abriendo", () => {
    const h = conMenu({ pestanas, cuenta });
    const cabecera = /<header[^>]*data-tema="oscuro"[^>]*>.*<\/header>/s.exec(h)?.[0] ?? "";
    const id = /<button[^>]*aria-controls="([^"]+)"/.exec(cabecera)?.[1];
    assert.isString(id);
    // Dentro del bloque oscuro tomaría sus colores: el panel sigue los de la página.
    assert.notInclude(cabecera, `id="${id}"`);
    const sigue = h.slice(h.indexOf("</header>") + "</header>".length);
    assert.match(sigue, new RegExp(`^<div[^>]*id="${id}"[^>]*>`));
    // Sin cuenta no hay panel.
    assert.match(conMenu({ pestanas }), /<\/header><main/);
  });

  it("EX-20, EX-26: mientras no se sabe quién mira, la barra de abajo guarda los lugares que faltan, vacíos y sin nombre", () => {
    const uno = [{ texto: "Avisos", href: "/", marcada: true }];
    const [arriba, abajo] = navs(conMenu({ pestanas: uno, porLlegar: 2 }));
    const guardados = /<span aria-hidden="true" class="[^"]*\bflex-1\b[^"]*"><\/span>/g;
    assert.lengthOf([...(abajo ?? "").matchAll(guardados)], 2);
    assert.lengthOf(marcadas(abajo ?? ""), 1);
    // En la cabecera lo que falta entra a la derecha: no hay nada que guardar.
    assert.lengthOf([...(arriba ?? "").matchAll(guardados)], 0);
    assert.lengthOf([...(navs(conMenu({ pestanas: uno }))[1] ?? "").matchAll(guardados)], 0);
    // En otra página, la suya es una de las que faltan: no se marca una que no es.
    const deOtra = conMenu({ pestanas: [{ texto: "Avisos", href: "/" }], porLlegar: 2 });
    assert.lengthOf(marcadas(navs(deOtra)[1] ?? ""), 0);
  });

  it("EX-20: el pie no se muestra mientras falta lo que lo empuja, y después sí", () => {
    const pie = (h: string) => /<footer[^>]*>/.exec(h)?.[0] ?? "";
    assert.match(pie(conMenu({ pieEnCamino: true })), /class="[^"]*\binvisible\b/);
    assert.notMatch(pie(conMenu({})), /\binvisible\b/);
  });

  it("RF-TAL-19, EX-18: la barra de abajo se marca solo si, con la letra grande, no le caben sus nombres", () => {
    const marcada = (extra: Partial<PropsDelMarco>) =>
      /^<nav[^>]*\sdata-nombres-largos/.test(navs(conMenu(extra))[1] ?? "");
    const avisos = { texto: "Avisos", href: "/" };
    const accion = { texto: "Entrar", href: "/entrar" };
    assert.isFalse(marcada({ pestanas, cuenta }));
    assert.isFalse(
      marcada({ pestanas: [avisos, { texto: "Para negocios", href: "/para-negocios" }], accion }),
    );
    // Cuenta la palabra más larga de cada nombre, no el nombre entero: usa dos líneas.
    const suyas = { texto: "Mis postulaciones", href: "/mis-postulaciones" };
    assert.isTrue(marcada({ pestanas: [avisos, suyas], cuenta }));
    assert.isFalse(marcada({ pestanas: [suyas], cuenta }));
    // La cabecera, que solo se ve en la computadora, nunca.
    assert.notInclude(navs(conMenu({ pestanas: [avisos, suyas], cuenta }))[0], "nombres-largos");
  });

  it("EX-26: sin menú, la página no lleva ninguno, ni la barra de abajo", () => {
    assert.lengthOf(navs(conMenu({})), 0);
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

  it("EX-08, RF-TAL-02: el campo de un identificador (el RUC) no se estira: su ancho es una medida con nombre", () => {
    const control = (h: string) =>
      (/<input[^>]*class="([^"]*)"/.exec(h)?.[1] ?? "").split(/\s+/).filter(Boolean);
    const corto = control(html(<CampoDeTexto etiqueta="RUC" medida="identificador" />));
    assert.include(corto, "max-w-tax-id-field");
    // Sigue siendo el campo de siempre: en un teléfono angosto llena su lugar y mide 48 px de alto.
    assert.include(corto, "w-full");
    assert.include(corto, "min-h-control");
    assert.notInclude(control(html(<CampoDeTexto etiqueta="Distrito" />)), "max-w-tax-id-field");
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
    // No se toca (aria-disabled), pero no suelta el foco: no lleva disabled (WCAG 2.4.3).
    assert.match(h, /aria-disabled="true"/);
    assert.notMatch(h, /\sdisabled=""/);
    assert.include(h, "bg-primary");
    // Tampoco si la pantalla lo apaga mientras trabaja.
    const apagado = html(
      <Boton cargando disabled>
        Guardar
      </Boton>,
    );
    assert.notMatch(apagado, /\sdisabled=""/);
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

  it("RF-TAL-19: la casilla que trabaja se ve trabajando, y quieta no lleva reloj", () => {
    const quieta = html(<Casilla etiqueta="Silenciar" />);
    const ocupada = html(<Casilla etiqueta="Silenciar" cargando />);
    assert.notInclude(quieta, 'data-icono="espera"');
    assert.include(ocupada, 'data-icono="espera"');
    assert.include(ocupada, "has-aria-busy:cursor-progress");
  });

  // Hasta el 11-dic-2026 ningún componente llevaba el logo de otra empresa, y entrar con Google era el
  // Boton de siempre. Desde entonces CLAUDE.md permite el logo oficial en el botón para entrar con un
  // proveedor («Ningún otro lugar usa su logo»), y el plan de «Entrar con Google» (12-dic-2026,
  // decisión 8) lo trae al catálogo. Aquí, dentro del catálogo; en todo el monorepo lo revisa
  // herramientas/logo-de-google.test.ts.
  it("EX-18: en el catálogo, el logo de Google vive solo en BotonDeGoogle", () => {
    assert.property(catalogo, "BotonDeGoogle");
    const src = new URL("../src/", import.meta.url);
    const archivos = (carpeta: string): string[] =>
      readdirSync(new URL(carpeta, src), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
          ? archivos(`${carpeta}${e.name}/`)
          : /\.(tsx?|css)$/.test(e.name)
            ? [`${carpeta}${e.name}`]
            : [],
      );
    const usan = archivos("").filter((f) =>
      /google-g\.svg|#4285F4|#34A853|#FBBC05|#EA4335/i.test(readFileSync(new URL(f, src), "utf8")),
    );
    assert.deepEqual(usan, ["BotonDeGoogle.tsx"]);
  });

  it("RF-TAL-19: la cabecera y el pie son oscuros en los dos modos: sus logos son los del fondo oscuro y no dependen del equipo", () => {
    const h = html(
      <Marco
        nombre="Coddvisor Talento"
        producto="Talento"
        lineaPrivada="Servicio privado de Coddvisor. No es del Estado."
        textoSaltar="Ir al contenido"
        logo="/gato-fondo-oscuro.svg"
        logotipo="/logotipo-fondo-oscuro.svg"
        medidasDelLogotipo={{ width: 445, height: 67 }}
        hrefInicio="/"
        enlacesDelPie={[]}
      >
        <Titulo>Inicio</Titulo>
      </Marco>,
    );
    assert.notInclude(h, "prefers-color-scheme");
    assert.notInclude(h, "dark:");
    assert.match(h, /<header[^>]*data-tema="oscuro"/);
    assert.match(h, /<footer[^>]*data-tema="oscuro"/);
    // El gato en el teléfono y el logotipo desde la tableta: uno se esconde donde va el otro.
    assert.match(h, /<img[^>]*src="\/gato-fondo-oscuro.svg"[^>]*class="[^"]*tablet:hidden/);
    assert.match(
      h,
      /<img[^>]*src="\/logotipo-fondo-oscuro.svg"[^>]*class="[^"]*hidden tablet:block/,
    );
    // Con sus medidas, el logotipo guarda su sitio mientras llega (EX-20).
    assert.match(h, /<img[^>]*src="\/logotipo-fondo-oscuro.svg"[^>]*width="445" height="67"/);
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

  it("EX-08: la tarjeta con ícono lo pone antes de su título, decorativo, y la región sigue con su nombre", () => {
    const h = html(
      <Tarjeta titulo="Lo que hará" icono={<IconoMaletin />}>
        <p>Cobrar</p>
      </Tarjeta>,
    );
    const id = /<h2[^>]*\sid="([^"]+)"[^>]*>Lo que hará<\/h2>/.exec(h)?.[1];
    assert.isString(id);
    assert.match(h, new RegExp(`<section[^>]*aria-labelledby="${id}"`));
    // El ícono va antes del título y no se anuncia.
    assert.isBelow(h.indexOf('data-icono="maletin"'), h.indexOf("Lo que hará"));
    assert.match(h, /<svg[^>]*data-icono="maletin"[^>]*aria-hidden="true"/);
    // Sin ícono, ni su columna.
    assert.notMatch(html(<Tarjeta titulo="Su negocio">x</Tarjeta>), /grid-cols/);
    // El título de una tarjeta mide lo de una tarjeta, no lo de una sección de la página (RF-TAL-66).
    const conTitulo = html(<Tarjeta titulo="Su negocio">x</Tarjeta>);
    assert.match(conTitulo, /<h2[^>]*text-card-title-wide/);
    assert.notMatch(conTitulo, /text-h2/);
  });

  it("EX-18: una cosa con su ícono lleva su nombre como título solo si es una parte de la página", () => {
    const con = (nivel?: 2 | 3) =>
      html(
        <ConIcono icono={<IconoMaletin />} titulo="Arme su CV" nivel={nivel}>
          x
        </ConIcono>,
      );
    assert.match(con(), /<p [^>]*>Arme su CV<\/p>/);
    assert.match(con(2), /<h2 [^>]*>Arme su CV<\/h2>/);
    assert.match(con(3), /<h3 [^>]*>Arme su CV<\/h3>/);
  });

  it("EX-08: la tarjeta de un paso lleva su número antes del título, sin que el lector lo repita", () => {
    const h = html(
      <Tarjeta titulo="El puesto" paso={1}>
        <p>Qué hará</p>
      </Tarjeta>,
    );
    assert.match(h, /<span[^>]*aria-hidden="true"[^>]*>1<\/span><h2[^>]*>El puesto<\/h2>/);
  });

  it("EX-08, EX-18: un apartado no lleva caja: una línea lo separa de lo que tiene encima, y su región lleva el nombre de su título", () => {
    const h = html(
      <Apartado titulo="Su empresa">
        <p>Su RUC</p>
      </Apartado>,
    );
    const id = /<h2[^>]*\sid="([^"]+)"[^>]*>Su empresa<\/h2>/.exec(h)?.[1];
    assert.isString(id);
    const seccion = new RegExp(`<section[^>]*aria-labelledby="${id}"[^>]*>`).exec(h)?.[0] ?? "";
    assert.match(seccion, /border-t/);
    assert.notMatch(seccion, /rounded-card|bg-card/);
    assert.match(h, /<h2[^>]*>Su empresa<\/h2><p>Su RUC<\/p>/);
  });

  it("EX-18: un párrafo puede llevar un ícono al lado, que acompaña y no se anuncia", () => {
    assert.match(
      html(<Parrafo icono={<IconoMaletin />}>Un local</Parrafo>),
      /^<p[^>]*><svg[^>]*aria-hidden="true"[^>]*>.*<\/svg><span[^>]*>Un local<\/span><\/p>$/,
    );
    assert.match(html(<Parrafo>Un local</Parrafo>), /^<p[^>]*>Un local<\/p>$/);
  });

  it("EX-08, EX-17: lo destacado y lo que falta escribir van del mismo tamaño, para que nada salte al escribirlo", () => {
    const clases = (h: string) => (/class="([^"]*)"/.exec(h)?.[1] ?? "").split(/\s+/);
    const escrito = clases(html(<Parrafo tono="destacado">Bodega</Parrafo>));
    const falta = clases(html(<Parrafo tono="porEscribir">El nombre</Parrafo>));
    const sinColor = (c: string[]) => c.filter((x) => !/^text-(muted-)?foreground$/.test(x));
    assert.deepEqual(sinColor(falta), sinColor(escrito));
    assert.include(escrito, "text-foreground");
    assert.include(falta, "text-muted-foreground");
  });

  it("EX-08: la cifra grande dice su número y, al lado, su unidad; sin unidad, solo el número", () => {
    assert.match(
      html(<Cifra numero="S/ 1,130.00" unidad="al mes" />),
      /^<p[^>]*><span[^>]*>S\/ 1,130.00<\/span><span[^>]*>al mes<\/span><\/p>$/,
    );
    assert.notInclude(html(<Cifra numero="S/ 60.00" />), "al mes");
  });

  it("EX-08: con partes, solo los enteros van en grande; la moneda y los decimales, chicos, y el orden es el que llega", () => {
    const SOLES = [
      { tipo: "simbolo", texto: "S/" },
      { tipo: "espacio", texto: " " },
      { tipo: "entero", texto: "1,130" },
      { tipo: "fraccion", texto: ".00" },
    ] as const;
    // La moneda puede ir detrás de la cifra: la pieza no la supone delante.
    const DETRAS = [
      { tipo: "signo", texto: "-" },
      { tipo: "entero", texto: "1.130" },
      { tipo: "fraccion", texto: ",00" },
      { tipo: "espacio", texto: " " },
      { tipo: "simbolo", texto: "€" },
    ] as const;
    for (const [partes, entero, chico] of [
      [SOLES, "S/ 1,130.00", "S/ .00"],
      [DETRAS, "-1.130,00 €", ",00 €"],
    ] as const) {
      const h = html(<Cifra numero={partes} unidad="al mes" />);
      // Quien la oye o la copia lee el importe entero, y luego su unidad.
      assert.strictEqual(h.replace(/<[^>]+>/g, "|").replace(/\|+/g, ""), `${entero}al mes`);
      const chicas = [...h.matchAll(/<span class="[^"]*text-small[^"]*">([^<]*)<\/span>/g)]
        .map((m) => m[1])
        .filter((t) => t !== "al mes")
        .join("");
      assert.strictEqual(chicas, chico);
    }
  });

  it("EX-08: una cifra con dos espacios, como «- 60,00 €», no repite la llave de ninguna de sus partes", () => {
    // El formato de un país puede separar el signo y la moneda. Con una llave repetida, React puede repetir u
    // omitir un pedazo del importe al actualizarlo; dibujado una sola vez, como aquí, no se ve.
    const partes = [
      { tipo: "signo", texto: "-" },
      { tipo: "espacio", texto: "\u00a0" },
      { tipo: "entero", texto: "60" },
      { tipo: "fraccion", texto: ",00" },
      { tipo: "espacio", texto: "\u00a0" },
      { tipo: "simbolo", texto: "€" },
    ] as const;
    const llavesDe = (nodo: React.ReactNode): (string | null)[][] => {
      if (Array.isArray(nodo))
        return [
          nodo.flatMap((n) => (isValidElement(n) ? [n.key] : [])),
          ...nodo.flatMap((n) => llavesDe(n)),
        ];
      return isValidElement<{ children?: React.ReactNode }>(nodo)
        ? llavesDe(nodo.props.children)
        : [];
    };
    const conLlave = llavesDe(Cifra({ numero: partes })).map((ls) => ls.filter((l) => l !== null));
    assert.lengthOf(conLlave.flat(), 4);
    for (const llaves of conLlave) assert.lengthOf(new Set(llaves), llaves.length, llaves.join());
    assert.include(html(<Cifra numero={partes} />).replace(/<[^>]+>/g, ""), "-\u00a060,00\u00a0€");
  });

  it("EX-08, EX-17: la cifra va en tres tamaños, que ya existen, y sin decirlo es la grande", () => {
    const caja = (h: string) => /^<p class="([^"]*)"/.exec(h)?.[1]?.split(/\s+/) ?? [];
    const letra = { chica: "text-card-title-wide", mediana: "text-h2", grande: "text-figure" };
    for (const [tamano, clase] of Object.entries(letra))
      assert.include(
        caja(html(<Cifra numero="S/ 60.00" tamano={tamano as keyof typeof letra} />)),
        clase,
      );
    assert.include(caja(html(<Cifra numero="S/ 60.00" />)), letra.grande);
  });

  // Como en coddvisor.com (17-dic-2026): el importe va en la letra del texto, en negrita; la de máquina
  // queda para los rótulos chicos.
  it("EX-17: la cifra grande y la de la tarjeta van en la letra del texto, en negrita, no en la de máquina", () => {
    const numero = (h: string) => /<span class="([^"]*)">S\/ 1,130.00<\/span>/.exec(h)?.[1] ?? "";
    for (const h of [
      html(<Cifra numero="S/ 1,130.00" unidad="al mes" />),
      html(<TarjetaDeCifra titulo="Cajera" href="/x" opciones={[{ cifra: "S/ 1,130.00" }]} />),
    ]) {
      const c = numero(h).split(/\s+/);
      assert.include(c, "font-sans", h);
      assert.include(c, "font-bold", h);
      assert.notInclude(c, "font-mono", h);
    }
  });

  it("EX-08, EX-17: el título de una tarjeta con ícono es un rótulo: chico, en la letra de máquina y en mayúsculas", () => {
    const h = html(
      <Tarjeta titulo="Lo que hará" icono={<IconoMaletin />}>
        <p>Cobrar</p>
      </Tarjeta>,
    );
    const c = /<h2[^>]*class="([^"]*)"[^>]*>Lo que hará<\/h2>/.exec(h)?.[1]?.split(/\s+/) ?? [];
    for (const clase of ["font-mono", "font-bold", "text-eyebrow", "uppercase"])
      assert.include(c, clase);
    // La de un paso sigue siendo un título.
    const paso = html(
      <Tarjeta titulo="El puesto" paso={1}>
        x
      </Tarjeta>,
    );
    assert.notMatch(paso, /<h2[^>]*uppercase/);
  });

  it("EX-08, EX-10: la barra de acción lleva su nota y la acción que recibe, y queda fija abajo", () => {
    const h = html(
      <BarraDeAccion nota="Postular no le cuesta nada.">
        <Boton intent="principal">Quiero postular</Boton>
      </BarraDeAccion>,
    );
    assert.match(
      h,
      /^<div data-barra-de-accion=""[^>]*class="[^"]*\bsticky\b[^"]*\bmax-desktop:bottom-tabbar\b/,
    );
    assert.isBelow(h.indexOf("Postular no le cuesta nada."), h.indexOf("Quiero postular"));
    // Sin nota, solo la acción.
    assert.notInclude(html(<BarraDeAccion>x</BarraDeAccion>), "<p");
  });

  it("RF-TAL-08: el área de texto asocia su etiqueta y su error, y marca lo inválido", () => {
    const h = html(<AreaDeTexto etiqueta="Su experiencia" error="Es muy largo" />);
    const id = /<textarea[^>]*\sid="([^"]+)"/.exec(h)?.[1];
    assert.isString(id);
    assert.include(h, `for="${id}"`);
    assert.match(h, /<textarea[^>]*aria-invalid="true"/);
  });

  it("EX-08, RF-TAL-47: el área con su cuenta la lee con la ayuda, antes que el error", () => {
    const h = html(
      <AreaDeTexto etiqueta="Su mensaje" ayuda="Cuéntenos" cuenta="12 de 1000" error="Falta" />,
    );
    const ids = (/<textarea[^>]*aria-describedby="([^"]+)"/.exec(h)?.[1] ?? "").split(" ");
    const dice = ids.map(
      (id) => new RegExp(`id="${id}"[^>]*>(?:<svg.*?</svg>)?([^<]*)`).exec(h)?.[1],
    );
    assert.deepStrictEqual(dice, ["Cuéntenos", "12 de 1000", "Falta"]);
    assert.notInclude(h, "aria-live");
  });

  it("RF-TAL-08: la casilla lleva su texto como etiqueta y su error leído con ella", () => {
    const h = html(<Casilla etiqueta="Acepto" error="Marque la casilla" name="acepto" />);
    const id = /<input[^>]*\sid="([^"]+)"/.exec(h)?.[1];
    assert.match(h, /<input[^>]*type="checkbox"/);
    assert.match(h, new RegExp(`<label[^>]*for="${id}"[^>]*>.*Acepto`, "s"));
    const describe = /aria-describedby="([^"]+)"/.exec(h)?.[1] ?? "";
    assert.include(h, `id="${describe}"`);
  });

  it("EX-08, EX-18: las fichas siguen siendo casillas, con el mismo nombre y valor, y se tocan en 48 px (R12, T56)", () => {
    const opciones = [
      { valor: "cocina", texto: "Cocina" },
      { valor: "caja", texto: "Caja" },
    ];
    const props = { leyenda: "Sus oficios", name: "oficios", opciones, elegidas: ["caja"] };
    const filas = html(<GrupoDeCasillas {...props} />);
    const fichas = html(<GrupoDeCasillas {...props} forma="fichas" />);
    // El formulario envía lo mismo: las mismas casillas, con su nombre, su valor y la elegida.
    const entradas = (h: string) =>
      [...h.matchAll(/<input[^>]*>/g)].map((m) =>
        m[0].replace(/ class="[^"]*"/, "").replace(/ id="[^"]*"/, ""),
      );
    assert.deepEqual(entradas(fichas), entradas(filas));
    assert.lengthOf([...fichas.matchAll(/type="checkbox"/g)], 2);
    // Fichas en fila que se envuelven, cada una redonda y con la altura de un control.
    assert.match(fichas, /class="[^"]*\bflex-wrap\b/);
    const fila = fichas.match(/<label[^>]*class="([^"]*)"/)?.[1] ?? "";
    assert.include(fila.split(" "), "rounded-pill");
    assert.include(fila.split(" "), "min-h-control");
    assert.notMatch(filas, /rounded-pill/);
  });

  it("EX-08, EX-18: la píldora dice su nombre y su número, también en cero, y sin número no deja un hueco", () => {
    const filtros = html(
      <Eleccion
        forma="pildoras"
        leyenda="Mostrar"
        name="filtro"
        opciones={[
          { valor: "a", texto: "Abiertos", cuenta: "3" },
          { valor: "b", texto: "Por vencer", cuenta: "0" },
          { valor: "c", texto: "Otros" },
        ]}
      />,
    );
    // El número va dentro de la etiqueta del control: quien no la ve oye «Abiertos 3».
    const etiquetas = [...filtros.matchAll(/<label[^>]*>(.*?)<\/label>/g)].map((m) =>
      (m[1] ?? "").replace(/<[^>]+>/g, ""),
    );
    assert.deepEqual(etiquetas, ["Abiertos 3", "Por vencer 0", "Otros"]);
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

  it("EX-18: la pastilla, en sus dos formas, nunca dice su estado solo con el color: cada tono trae su ícono", () => {
    const tonos = ["espera", "correcto", "aviso", "cerrado"] as const;
    for (const forma of ["pastilla", "texto"] as const) {
      const iconos = tonos.map((tono) => {
        const h = html(
          <Pastilla tono={tono} forma={forma}>
            Situación
          </Pastilla>,
        );
        assert.match(h, /<svg[^>]*aria-hidden="true"/, `${forma}, ${tono}`);
        return /data-icono="([^"]+)"/.exec(h)?.[1];
      });
      assert.lengthOf(new Set(iconos), tonos.length, `${forma}: un ícono distinto por tono`);
    }
    // La forma de texto no lleva el fondo de la pastilla.
    assert.notMatch(html(<Pastilla forma="texto">Enviada</Pastilla>), /bg-/);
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

  it("EX-18: la línea con un estado por paso lo dice con una marca y con palabras, no solo con el color", () => {
    const h = html(
      <LineaDeTiempo
        nombre="Dónde va su postulación"
        estados={{ hecho: "Listo", actual: "Va aquí", pendiente: "Falta" }}
        pasos={[
          { titulo: "Enviada", detalle: "Ayer", estado: "hecho" },
          { titulo: "Le interesa", estado: "actual" },
          { titulo: "Entrevista", estado: "pendiente" },
        ]}
      />,
    );
    assert.match(h, /<ol[^>]*aria-label="Dónde va su postulación"/);
    assert.lengthOf([...h.matchAll(/<li/g)], 3);
    assert.lengthOf([...h.matchAll(/data-estado="hecho"/g)], 1);
    assert.lengthOf([...h.matchAll(/data-estado="pendiente"/g)], 1);
    // El paso de ahora se anuncia como tal, y es uno solo.
    assert.lengthOf([...h.matchAll(/aria-current="step"/g)], 1);
    assert.match(
      h,
      /<li[^>]*data-estado="actual"[^>]*aria-current="step"|<li[^>]*aria-current="step"[^>]*data-estado="actual"/,
    );
    // Lo hecho lleva su marca, y cada estado se dice con palabras a quien no ve.
    assert.lengthOf([...h.matchAll(/data-icono="hecho"/g)], 1);
    for (const dicho of ["Listo", "Va aquí", "Falta"]) assert.include(h, dicho);
    // El de ahora no se distingue del que falta solo por el color: lleva su punto dentro.
    assert.lengthOf([...h.matchAll(/data-marca="actual"/g)], 1);
    assert.include(h, "Ayer");
  });

  it("EX-08: la línea compacta es un solo dibujo con nombre, sin títulos ni detalles a la vista", () => {
    const h = html(
      <LineaDeTiempo
        compacta
        nombre="Paso 2 de 3: le interesa"
        pasos={[
          { titulo: "Enviada", detalle: "Ayer", estado: "hecho" },
          { titulo: "Le interesa", estado: "actual" },
          { titulo: "Entrevista", estado: "pendiente" },
        ]}
      />,
    );
    assert.match(
      h,
      /role="img"[^>]*aria-label="Paso 2 de 3: le interesa"|aria-label="Paso 2 de 3: le interesa"[^>]*role="img"/,
    );
    assert.lengthOf([...h.matchAll(/data-estado="/g)], 3);
    assert.lengthOf([...h.matchAll(/data-marca="actual"/g)], 1);
    assert.notInclude(h, "Ayer");
    assert.notInclude(h, "Entrevista");
    assert.notInclude(h, "<li");
  });

  it("EX-08: sin estados, la línea de tiempo sigue siendo la lista de lo que pasó", () => {
    const h = html(<LineaDeTiempo nombre="Lo que pasó" pasos={[{ titulo: "Postuló" }]} />);
    assert.notInclude(h, "data-estado");
    assert.notInclude(h, "aria-current");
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

  it("RF-TAL-09: al abrir, la confirmación pone el foco en «Volver», que no hace nada irreversible", () => {
    const h = html(
      <Confirmacion
        abierta
        titulo="¿Retirar su postulación?"
        confirmar="Retirar"
        volver="Volver"
        alConfirmar={() => {}}
        alVolver={() => {}}
      >
        <p>Texto</p>
      </Confirmacion>,
    );
    const conFoco = [...h.matchAll(/<button[^>]*autofocus=""[^>]*>(.*?)<\/button>/g)];
    assert.lengthOf(conFoco, 1);
    assert.include(conFoco[0]?.[1], "Volver");
    assert.notInclude(conFoco[0]?.[1], "Retirar");
  });

  it("RF-TAL-09: la confirmación y el marco solo leen variables que existen en la página", () => {
    // Las variables que van a la hoja: las de los tokens. Las --spacing-* del
    // tema de Tailwind son solo referencias y no existen en la página.
    const variables = new Set(
      [
        ...readFileSync(
          join(import.meta.dirname, "..", "..", "tokens", "generado", "variables.css"),
          "utf8",
        ).matchAll(/^\s*(--[a-z0-9-]+):/gm),
      ].map((m) => m[1]),
    );
    const s = marco();
    const clases = [
      confirmacion().raiz(),
      s.cabeceraDentro(),
      s.contenido(),
      s.pieDentro(),
      s.franja(),
      pagina({ ancho: "columna" }),
      pagina({ ancho: "ancha" }),
    ].join(" ");
    const leidas = [...clases.matchAll(/(?:\(|var\()(--[a-z0-9-]+)/g)].map((m) => m[1]);
    assert.deepStrictEqual(
      leidas.filter((v) => !variables.has(v)),
      [],
    );
    // Un ancho tope y el velo de atrás, sin color-mix con un número como porcentaje.
    assert.include(confirmacion().raiz(), "max-w-column");
    // El ancho lo pone la página (Pagina), no el marco: la columna de hoy, mientras dura la ronda R12.
    assert.include(pagina({ ancho: "columna" }), "max-w-column");
    assert.match(confirmacion().raiz(), /backdrop:bg-\S+/);
    assert.notMatch(clases, /\/\(--opacity/);
  });

  it("RF-TAL-09: en la lista de datos, un dato que falta se dice con la raya, apagada", () => {
    const h = html(
      <ListaDeDatos
        datos={[
          { etiqueta: "Nombre", valor: "Lucía" },
          { etiqueta: "Experiencia", valor: null },
          { etiqueta: "Presentación", valor: "" },
        ]}
      />,
    );
    assert.lengthOf([...h.matchAll(/<dt/g)], 3);
    const rayas = [...h.matchAll(/<dd class="([^"]*)">\u2014<\/dd>/g)];
    assert.lengthOf(rayas, 2);
    for (const r of rayas) assert.include(r[1], "text-muted-foreground");
    assert.match(h, /<dd[^>]*>Lucía<\/dd>/);
  });

  it("RF-TAL-13: el aviso fijo es una nota con su ícono decorativo, no una alerta", () => {
    const h = html(
      <AvisoFijo>
        <p>Nunca pague para postular.</p>
      </AvisoFijo>,
    );
    assert.match(h, /role="note"/);
    assert.notMatch(h, /role="alert"/);
    assert.match(h, /<svg[^>]*data-icono="escudo"[^>]*aria-hidden="true"/);
    assert.include(h, "Nunca pague para postular.");
  });

  it("EX-18: el aviso fijo con tono lleva el ícono de su tono, no solo el color (R12, T51)", () => {
    const casos = [
      ["cuidado", "escudo", "bg-muted"],
      ["aviso", "alerta", "bg-warning-surface"],
      ["correcto", "correcto", "bg-success-surface"],
    ] as const;
    for (const [tono, icono, fondo] of casos) {
      const h = html(<AvisoFijo tono={tono}>Su perfil está completo.</AvisoFijo>);
      assert.match(h, /role="note"/, tono);
      assert.match(h, new RegExp(`<svg[^>]*data-icono="${icono}"[^>]*aria-hidden="true"`), tono);
      assert.include(h, fondo, tono);
    }
    // Sin tono, el de hoy: el cuidado, con su escudo.
    assert.include(html(<AvisoFijo>Nunca pague.</AvisoFijo>), 'data-icono="escudo"');
  });

  it("EX-08: dos columnas: lo principal primero y el lado después, con su nombre (R12, T51)", () => {
    const h = html(
      <DosColumnas lado={<p>Así le ven los negocios</p>} nombreDelLado="Su perfil, como lo ven">
        <p>Sus datos</p>
      </DosColumnas>,
    );
    assert.match(h, /Sus datos.*<aside[^>]*aria-label="Su perfil, como lo ven"[^>]*>.*Así le ven/s);
    // Una columna en el teléfono; dos desde el corte de la computadora, con el lado de la maqueta.
    assert.match(h, /class="[^"]*\bgrid\b[^"]*desktop:grid-cols-/);
  });

  it("EX-08: con algo arriba, el lado va justo después en el teléfono, y en la computadora a su lado", () => {
    const h = html(
      <DosColumnas
        arriba={<p>El camino</p>}
        lado={<p>Su entrevista</p>}
        nombreDelLado="Su entrevista"
      >
        <p>La conversación</p>
      </DosColumnas>,
    );
    // En el orden de la página (el del teléfono): lo de arriba, el lado y lo demás.
    assert.match(h, /El camino.*<aside[^>]*>.*Su entrevista.*<\/aside>.*La conversación/s);
    // En la computadora, el lado ocupa las dos filas de la segunda columna.
    assert.match(h, /<aside[^>]*class="[^"]*desktop:row-span-2/);
  });

  it("RF-TAL-13: la conversación es un registro con su nombre, en orden, y el texto va tal cual, sin enlaces", () => {
    const h = html(
      <Conversacion
        nombre="Conversación con el negocio"
        vacio="Todavía no hay mensajes."
        mensajes={[
          { id: "1", propio: false, texto: "Hola", pie: "El negocio, 7 de diciembre" },
          {
            id: "2",
            propio: true,
            texto: "Vea https://ejemplo.pe <b>ya</b>",
            pie: "Usted, 7 de diciembre",
          },
        ]}
      />,
    );
    assert.match(
      h,
      /role="log"[^>]*aria-label="Conversación con el negocio"|aria-label="Conversación con el negocio"[^>]*role="log"/,
    );
    assert.lengthOf([...h.matchAll(/<li/g)], 2);
    assert.isBelow(h.indexOf("Hola"), h.indexOf("Vea https"));
    assert.notInclude(h, "<a");
    assert.notInclude(h, "<b>");
    assert.include(h, "&lt;b&gt;ya&lt;/b&gt;");
    // Sin campo para escribir, solo se lee.
    assert.notInclude(h, "<textarea");
  });

  it("RF-TAL-13: sin vacío (los mensajes no llegaron), la lista no dice que no hay mensajes; el error de enviar marca el campo", () => {
    const h = html(
      <Conversacion
        nombre="Conversación"
        mensajes={[]}
        escribir={{
          etiqueta: "Su mensaje",
          maximo: 1000,
          valor: "",
          alCambiar: () => {},
          alEnviar: () => {},
          enviar: "Enviar",
          error: "Escriba su mensaje antes de enviarlo.",
        }}
      />,
    );
    assert.match(h, /<div role="log"[^>]*><\/div>/);
    assert.match(h, /<textarea[^>]*aria-invalid="true"/);
    const describe = /<textarea[^>]*aria-describedby="([^"]+)"/.exec(h)?.[1] ?? "";
    assert.match(h, new RegExp(`id="${describe}"[^>]*>.*Escriba su mensaje`, "s"));
  });

  it("RF-TAL-13: una conversación recién abierta muestra el aviso de datos, dice que no hay mensajes y el campo lleva su etiqueta y su tope", () => {
    const h = html(
      <Conversacion
        nombre="Conversación"
        aviso="No comparta su DNI, su salud ni su religión."
        vacio="Todavía no hay mensajes."
        mensajes={[]}
        escribir={{
          etiqueta: "Su mensaje",
          maximo: 1000,
          valor: "",
          alCambiar: () => {},
          alEnviar: () => {},
          enviar: "Enviar",
        }}
      />,
    );
    assert.include(h, "Todavía no hay mensajes.");
    assert.match(h, /role="note"[^>]*>.*No comparta su DNI/s);
    assert.isBelow(h.indexOf("No comparta"), h.indexOf("Todavía no hay mensajes."));
    assert.notInclude(h, "<ol");
    const id = /<textarea[^>]*\sid="([^"]+)"/.exec(h)?.[1];
    assert.isString(id);
    assert.include(h, `for="${id}"`);
    assert.match(h, /<textarea[^>]*maxLength="1000"|<textarea[^>]*maxlength="1000"/);
    assert.match(h, /<button[^>]*type="submit"[^>]*>.*Enviar/s);
    assert.notInclude(h, "bg-primary");
  });

  it("RF-TAL-18: la lista de filas es una lista nombrada, una fila por cosa, con su situación y su acción", () => {
    const h = html(
      <ListaDeFilas
        nombre="Personas de su equipo"
        filas={[
          {
            id: "a",
            titulo: "Lucía",
            detalles: ["lucia@example.com", "Encargado en Comas"],
            estado: <Pastilla tono="correcto">Con acceso</Pastilla>,
            accion: <Boton>Abrir</Boton>,
          },
          { id: "b", titulo: "Rosa" },
        ]}
      />,
    );
    assert.match(h, /<ul[^>]*aria-label="Personas de su equipo"/);
    assert.lengthOf([...h.matchAll(/<li/g)], 2);
    assert.match(
      h,
      /<li[^>]*>.*Lucía.*lucia@example.com.*Encargado en Comas.*Con acceso.*Abrir.*<\/li>/s,
    );
    assert.notInclude(h, "bg-primary");
  });

  it("EX-21: la barra de avance dice su texto antes, y la barra después no se lee", () => {
    const h = html(
      <BarraDeAvance valor={3} maximo={12}>
        Tiene 3 de 12 postulaciones abiertas.
      </BarraDeAvance>,
    );
    assert.match(h, /Tiene 3 de 12 postulaciones abiertas\..*<span[^>]*aria-hidden="true"/s);
    assert.include(h, "width:25%");
    // Nunca pasa de llena ni se rompe sin tope.
    assert.include(
      html(
        <BarraDeAvance valor={15} maximo={12}>
          Lleno
        </BarraDeAvance>,
      ),
      "width:100%",
    );
    assert.include(
      html(
        <BarraDeAvance valor={2} maximo={0}>
          Sin tope
        </BarraDeAvance>,
      ),
      "width:0%",
    );
  });

  it("EX-08: una fila con enlace se toca entera: su título es el enlace, y su nota va al final", () => {
    const h = html(
      <ListaDeFilas
        nombre="Mis postulaciones"
        filas={[
          {
            id: "a",
            titulo: "Ayudante de cocina",
            href: "/mis-postulaciones/a",
            detalles: ["Postuló hoy"],
            estado: <Pastilla>Esperando respuesta</Pastilla>,
            nota: "Lo que sigue: el negocio le responde.",
          },
          { id: "b", titulo: "Cajera" },
        ]}
      />,
    );
    assert.match(h, /<a[^>]*href="\/mis-postulaciones\/a"[^>]*>Ayudante de cocina<\/a>/);
    assert.lengthOf([...h.matchAll(/<a /g)], 1);
    assert.match(h, /Esperando respuesta.*Lo que sigue: el negocio le responde\.<\/[a-z]+><\/li>/s);
    // Lo que va encima del enlace (un botón o un enlace) se sigue tocando aparte.
    assert.match(h, /\[&amp;_a\]:relative|\[&_a\]:relative/);
  });

  it("EX-08, EX-18: una lista de accesos lleva su ícono, su nombre y su flecha en cada fila, sin caja propia, y solo se lee el nombre", () => {
    const h = html(
      <ListaDeFilas
        forma="accesos"
        nombre="Si busca trabajo"
        filas={[
          { id: "perfil", titulo: "Mi perfil", href: "/perfil", icono: <IconoUsuario /> },
          {
            id: "postulaciones",
            titulo: "Mis postulaciones",
            href: "/mis-postulaciones",
            icono: <IconoEnviar />,
          },
        ]}
      />,
    );
    assert.match(h, /<ul[^>]*aria-label="Si busca trabajo"/);
    const filas = [...h.matchAll(/<li.*?<\/li>/gs)].map((m) => m[0]);
    assert.lengthOf(filas, 2);
    assert.match(
      filas[0] ?? "",
      /data-icono="usuario".*<a[^>]*href="\/perfil"[^>]*>Mi perfil<\/a>.*data-icono="ir"/s,
    );
    for (const [svg] of h.matchAll(/<svg[^>]*>/g)) assert.include(svg, 'aria-hidden="true"');
    // Va dentro de una tarjeta: no repite su borde ni su fondo. Y no es un enlace suelto subrayado (EX-18).
    assert.notMatch(/<ul[^>]*>/.exec(h)?.[0] ?? "", /bg-card|rounded-card/);
    const clases = (/<a[^>]*class="([^"]*)"/.exec(h)?.[1] ?? "").split(/\s+/);
    assert.include(clases, "no-underline");
    assert.include(clases, "min-h-control");
    // Las demás listas no ganan una flecha: las ven otras pantallas.
    assert.notInclude(
      html(<ListaDeFilas nombre="Otra" filas={[{ id: "a", titulo: "Una", href: "/a" }]} />),
      'data-icono="ir"',
    );
  });

  it("RF-TAL-18: el panel lateral solo existe abierto, nombrado por su título, con «Cerrar» y sin botón ámbar ni sombra", () => {
    const props = { titulo: "Invitar a alguien", cerrar: "Cerrar", alCerrar: () => {} };
    assert.strictEqual(
      html(
        <PanelLateral abierto={false} {...props}>
          <p>Texto</p>
        </PanelLateral>,
      ),
      "",
    );
    const h = html(
      <PanelLateral abierto {...props}>
        <p>Texto</p>
      </PanelLateral>,
    );
    const id = /<dialog[^>]*aria-labelledby="([^"]+)"/.exec(h)?.[1];
    assert.isString(id);
    assert.match(h, new RegExp(`<h2[^>]*id="${id}"[^>]*>Invitar a alguien</h2>`));
    assert.match(h, /<button[^>]*>Cerrar<\/button>/);
    assert.notInclude(h, "bg-primary");
    assert.notMatch(panelLateral().raiz(), /(?:^|\s)shadow-/);
    assert.include(panelLateral().raiz(), "max-w-column");
  });

  it("RF-TAL-18: copiar un enlace lo deja entero a la vista, con «Copiar», la otra forma de mandarlo y dónde se anuncia lo copiado", () => {
    const h = html(
      <CopiarEnlace
        etiqueta="Enlace de la invitación"
        enlace="https://talento.example/invitacion#abc.def"
        copiar="Copiar el enlace"
        copiado="Enlace copiado"
        noSePudo="No se pudo copiar. Mantenga presionado el enlace y elija Copiar."
        compartir={{ texto: "Enviar por WhatsApp", href: "https://wa.me/?text=hola" }}
      />,
    );
    assert.include(h, "https://talento.example/invitacion#abc.def");
    assert.match(h, /<button[^>]*>.*Copiar el enlace<\/button>/s);
    assert.match(
      h,
      /<a[^>]*href="https:\/\/wa.me\/\?text=hola"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/,
    );
    assert.match(h, /role="status"/);
    assert.notInclude(h, "Enlace copiado");
    assert.notInclude(h, "No se pudo copiar");
    assert.notInclude(h, "bg-primary");
  });
});

describe("EX-08, EX-18, EX-21: las piezas de Mis avisos (R43)", () => {
  it("EX-08: con acciones, la bajada va con el título y antes de ellas; con pregunta, va después de la pregunta", () => {
    const acciones = <Boton>Publicar</Boton>;
    const h = html(<Encabezado titulo="Mis avisos" bajada="Usó 2 de 3" acciones={acciones} />);
    assert.match(h, /<h1[^>]*>Mis avisos<\/h1><p[^>]*>Usó 2 de 3<\/p><\/div>.*Publicar/s);
    const conPregunta = html(
      <Encabezado titulo="Aviso" pregunta="¿Qué puesto?" bajada="Lo primero" acciones={acciones} />,
    );
    assert.match(conPregunta, /¿Qué puesto\?<\/h2><p[^>]*>Lo primero/);
  });

  it("EX-21: la barra sin su texto no deja un párrafo vacío, y no se lee", () => {
    const h = html(<BarraDeAvance valor={2} maximo={3} />);
    assert.notInclude(h, "<p");
    assert.match(h, /aria-hidden="true".*width:67%/s);
  });

  it("EX-18: la pastilla lleva un solo ícono: el que se le pide, o el de su tono", () => {
    const iconos = (h: string) => [...h.matchAll(/data-icono="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(iconos(html(<Pastilla tono="aviso">Vence hoy</Pastilla>)), ["alerta"]);
    const conReloj = (
      <Pastilla tono="aviso" icono={<catalogo.IconoReloj />}>
        Vence hoy
      </Pastilla>
    );
    assert.deepEqual(iconos(html(conReloj)), ["reloj"]);
  });
});
