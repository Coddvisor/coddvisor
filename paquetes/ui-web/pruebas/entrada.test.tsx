// Los componentes de las pantallas de entrada, dibujados como HTML: el botón de Google, el marco con su
// cielo, la escena del gato y la lista para elegir. Lo que pide un navegador (el foco, el teclado, el
// tamaño, «reducir movimiento», axe) lo revisan las pruebas de pruebas-navegador/.
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import {
  BotonDeGoogle,
  EscenaDeEntrada,
  ListaParaElegir,
  MarcoDeEntrada,
  TextoLegal,
} from "../src/index.ts";

const html = (nodo: React.ReactNode) => renderToStaticMarkup(nodo);

describe("EX-10, EX-18: el botón de Google", () => {
  it("es un botón que no envía formularios, con el logo de Google y su texto del catálogo", () => {
    const h = html(<BotonDeGoogle>Continuar con Google</BotonDeGoogle>);
    assert.match(h, /^<button type="button"/);
    assert.match(h, /<img[^>]*alt=""[^>]*>/, "el logo es decorativo: el texto ya dice Google");
    // Vite lo pone en la página como data: (pesa menos de 1 KiB): sin pedido aparte, y la «G» tal cual.
    const src = decodeURIComponent(/<img[^>]*src="([^"]+)"/.exec(h)?.[1] ?? "").replaceAll(
      "&#x27;",
      "'",
    );
    for (const color of ["#EA4335", "#4285F4", "#FBBC05", "#34A853"]) assert.include(src, color);
    assert.include(h, "Continuar con Google");
    assert.notMatch(h, /aria-busy="/);
  });

  it("trabajando, se anuncia, no se toca y suma el reloj de arena sin quitar ni mover el logo", () => {
    // CLAUDE.md: el botón lleva el logo oficial sin cambiarle la forma. El reloj va aparte, al final.
    const h = html(<BotonDeGoogle cargando>Continuar con Google</BotonDeGoogle>);
    assert.match(h, /aria-busy="true"/);
    // No se toca (aria-disabled), pero no suelta el foco: no lleva disabled (WCAG 2.4.3).
    assert.match(h, /aria-disabled="true"/);
    assert.notMatch(h, /\sdisabled=""/);
    assert.include(h, 'data-icono="espera"');
    assert.match(h, /<img[^>]*>Continuar con Google/, "el logo sigue antes del texto");
    assert.include(h, "Continuar con Google");
  });

  it("lleva los colores de Google, nunca el ámbar del botón principal", () => {
    const h = html(<BotonDeGoogle>Continuar con Google</BotonDeGoogle>);
    const clases = /class="([^"]+)"/.exec(h)?.[1]?.split(" ") ?? [];
    assert.includeMembers(clases, [
      "bg-google",
      "text-google-foreground",
      "border-google-border",
      "font-google",
    ]);
    assert.notInclude(clases, "bg-primary");
  });

  it("el logo es la «G» oficial de cuatro colores, tal cual: un archivo aparte que nadie recolorea", () => {
    const svg = readFileSync(new URL("../src/recursos/google-g.svg", import.meta.url), "utf8");
    assert.include(svg, 'viewBox="0 0 48 48"');
    const colores = [...svg.matchAll(/fill="(#[0-9A-F]{6})"/g)].map((m) => m[1]);
    assert.sameMembers(colores, ["#EA4335", "#4285F4", "#FBBC05", "#34A853"]);
    assert.notMatch(svg, /currentColor|var\(/, "el logo no toma el color del texto ni del tema");
  });
});

const TEXTOS = {
  aDia: "Modo día",
  aNoche: "Modo noche",
  detenerFondo: "Detener el fondo",
  moverFondo: "Mover el fondo",
} as const;

const marco = (extra: Partial<React.ComponentProps<typeof MarcoDeEntrada>> = {}) =>
  html(
    <MarcoDeEntrada
      nombre="Coddvisor"
      logo="/logo-dia.svg"
      logoOscuro="/logo-noche.svg"
      textos={TEXTOS}
      lema="Sepa cuánto gana su negocio, cada día."
      enlacesDelPie={[{ texto: "Aviso de privacidad", href: "/aviso-de-privacidad" }]}
      {...extra}
    >
      <h1>Entre a su negocio</h1>
    </MarcoDeEntrada>,
  );

describe("EX-17, EX-18: el marco de la entrada", () => {
  it("lleva la letra del producto que le digan; si no le dicen, no pone ninguna y queda la de su página", () => {
    const raiz = (h: string) => /<div[^>]*>/.exec(h)?.[0] ?? "";
    assert.include(raiz(marco({ producto: "entrada" })), 'data-producto="entrada"');
    // Las páginas legales de Talento usan este marco con la letra de Talento (RF-TAL-34).
    assert.notInclude(raiz(marco()), "data-producto");
  });

  it("abre de noche, con la escala de radios redonda, y ofrece el día a un toque", () => {
    const h = marco();
    // React pone antes el aviso para precargar los logos: el marco es el primer <div>.
    const raiz = /<div[^>]*>/.exec(h)?.[0] ?? "";
    assert.include(raiz, 'data-tema="oscuro"');
    assert.include(raiz, 'data-radio="redondo"');
    assert.match(h, /<button[^>]*>.*Modo día(?:<\/span>)?<\/button>/s);
    assert.notInclude(h, "Modo noche");
  });

  it("RF-TAL-34: sin controles, para una página sin programa: de noche, con el fondo quieto y ningún botón", () => {
    const h = html(
      <MarcoDeEntrada nombre="Coddvisor" logo="/d.svg" logoOscuro="/n.svg" textos={null}>
        <h1>Aviso</h1>
      </MarcoDeEntrada>,
    );
    const raiz = /<div[^>]*>/.exec(h)?.[0] ?? "";
    assert.include(raiz, 'data-tema="oscuro"');
    assert.include(raiz, 'data-fondo="quieto"');
    assert.notInclude(h, "<button");
    assert.include(h, "<h1>Aviso</h1>");
  });

  it("el cielo es adorno: no se anuncia ni se toca", () => {
    const h = marco();
    assert.match(h, /<div aria-hidden="true"[^>]*>(?:<span[^>]*><\/span>){4}<\/div>/);
  });

  it("tiene sus regiones: la cabecera con la marca, el modo y la pausa, y el contenido en la tarjeta", () => {
    const h = marco();
    assert.match(
      h,
      /<header[^>]*>.*<img[^>]*alt="Coddvisor".*Modo día.*Detener el fondo.*<\/header>/s,
    );
    assert.match(h, /<main[^>]*>.*<h1>Entre a su negocio<\/h1>.*Aviso de privacidad.*<\/main>/s);
    assert.match(h, /<main[^>]*>.*Sepa cuánto gana su negocio, cada día\..*<\/main>/s);
  });

  it("los enlaces del pie son enlaces de verdad, subrayados", () => {
    const h = marco();
    assert.match(
      h,
      /<a[^>]*href="\/aviso-de-privacidad"[^>]*class="[^"]*underline[^"]*"[^>]*>Aviso de privacidad<\/a>/,
    );
  });

  it("sin escena, la tarjeta no le guarda lugar al gato", () => {
    const h = marco();
    assert.notInclude(h, "tarjeta-bajo-la-escena");
    // escena={mostrar && <EscenaDeEntrada />}: con false tampoco queda un hueco arriba.
    for (const nada of [false, null, ""]) {
      const sin = marco({ escena: nada });
      assert.notInclude(sin, "tarjeta-bajo-la-escena", String(nada));
      assert.notInclude(sin, "escena-asoma", String(nada));
    }
    const conEscena = marco({ escena: <span data-prueba-escena="">gato</span> });
    assert.include(conEscena, "tarjeta-bajo-la-escena");
    assert.include(conEscena, "data-prueba-escena");
  });
});

describe("EX-17: la escena de la bienvenida", () => {
  it("no copia en el código ningún tiempo de la escena: los lee de los tokens", () => {
    const escena = JSON.parse(
      readFileSync(new URL("../../tokens/fuente/escena.json", import.meta.url), "utf8"),
    ) as { scene: Record<string, Record<string, { $value?: { value: number; unit: string } }>> };
    const tiempos = ["reply", "cycle"].flatMap((grupo) =>
      Object.entries(escena.scene[grupo] ?? {})
        .filter(([nombre]) => !nombre.startsWith("$"))
        .map(([, t]) => t.$value)
        .filter((v) => v !== undefined)
        .map((v) => (v.unit === "s" ? v.value * 1000 : v.value)),
    );
    assert.isAtLeast(tiempos.length, 10);
    for (const archivo of ["EscenaDeEntrada.tsx", "MarcoDeEntrada.tsx"]) {
      const fuente = readFileSync(new URL(`../src/${archivo}`, import.meta.url), "utf8");
      const copias = tiempos.filter((ms) => new RegExp(`\\b${ms}\\b`).test(fuente));
      assert.deepEqual(copias, [], `${archivo} repite un tiempo de scene.*`);
    }
  });

  it("es adorno: no se anuncia, no se toca y no lleva texto", () => {
    const h = html(<EscenaDeEntrada />);
    assert.match(h, /^<div[^>]*aria-hidden="true"/);
    assert.notMatch(h, /<(button|a|input)\b/);
    assert.notMatch(h, />[^<\s][^<]*</, "sin texto");
  });

  it("su ánimo lo dice la pantalla: duda ante un error, contento al entrar", () => {
    assert.match(html(<EscenaDeEntrada animo="duda" />), /data-animo="duda"/);
    assert.match(html(<EscenaDeEntrada animo="contento" />), /data-animo="contento"/);
    assert.match(html(<EscenaDeEntrada />), /data-animo="normal"/);
  });

  it("en el teléfono, cuando el paso pide escribir, avisa que va chica", () => {
    assert.match(html(<EscenaDeEntrada compacta />), /^<div[^>]*data-compacta=""/);
    assert.notMatch(html(<EscenaDeEntrada />), /data-compacta/);
  });

  it("sus colores salen de los tokens del dibujo, nunca escritos a mano", () => {
    const h = html(<EscenaDeEntrada />);
    assert.notMatch(h, /#[0-9a-f]{3,8}\b|rgb\(/i);
    assert.include(h, "--illustration-cat-face");
  });

  it("su cabeza es la del gato solo del logo (C29): el mismo trazo, en el mismo lugar y con sus ojos", () => {
    // El gato solo de la marca: su marco, dónde va la cabeza, su contorno y los dos huecos de los ojos.
    const logo = readFileSync(
      new URL("../../../marca/logo/coddvisor-isotipo.svg", import.meta.url),
      "utf8",
    );
    const [, marco, lugar, trazo] =
      logo.match(/<g transform="([^"]+)"><path [^>]*transform="([^"]+)" d="([^"]+)"/) ?? [];
    assert.isString(trazo, "el gato solo del logo ya no se dibuja como esta prueba lo lee");
    const [contorno, ...huecos] = (trazo ?? "").split("Z").filter(Boolean);
    assert.lengthOf(huecos, 2, "dos ojos");

    const h = html(<EscenaDeEntrada />);
    assert.include(h, `transform="${marco}"`, "el marco del gato solo");
    assert.include(h, `transform="${lugar}"`, "la cabeza, donde va en el logo");
    assert.include(h, `d="${contorno}Z"`, "el contorno de la cabeza");
    for (const hueco of huecos) {
      const [, x, y, r] = hueco.match(/^M([\d.]+) ([\d.]+)a([\d.]+) /) ?? [];
      const centro = +(Number(x) + Number(r)).toFixed(2);
      assert.include(h, `<circle cx="${centro}" cy="${y}" r="${r}"`, "cada ojo, en su hueco");
    }
    assert.notInclude(h, "M11.5 14", "la cabeza anterior, de orejas en punta");
  });

  it("sus ojos son los de los íconos de las apps (C26): el disco y su punto blanco, donde van", () => {
    const icono = readFileSync(
      new URL("../../../marca/logo/app/coddvisor-app-iphone-claro.svg", import.meta.url),
      "utf8",
    );
    // En el ícono, cada ojo es un disco y, encima, su punto blanco.
    const circulos = [
      ...icono.matchAll(
        /<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="#[0-9A-Fa-f]+"\/>/g,
      ),
    ].map(([, x, y, r]) => [x, y, r].map((n) => +Number(n).toFixed(2)));
    assert.lengthOf(circulos, 4, "dos ojos y dos puntos blancos");

    const h = html(<EscenaDeEntrada />);
    for (const [x, y, r] of circulos) {
      assert.include(
        h,
        `<circle cx="${x}" cy="${y}" r="${r}"`,
        "cada disco y cada punto, en su lugar",
      );
    }
    // Sin nada que mirar, el punto blanco está donde lo pone el ícono.
    assert.match(h, /data-mirada=""[^>]*style="translate:0px 0px"/);
    assert.notInclude(h, "pupil", "ya no lleva pupilas ámbar");
  });

  it("el párpado lleva la luz de la cara que tapa: no es un disco de un solo tono", () => {
    const h = html(<EscenaDeEntrada />);
    // La cara y su brillo, medidos en el lienzo de la cabeza, para pintar con ellos cada párpado.
    const fijos = [
      ...h.matchAll(/id="([^"]+-(?:cara|brillo)-fija?o?)"[^>]*gradientUnits="userSpaceOnUse"/g),
    ];
    assert.lengthOf(fijos, 2, "la cara y el brillo, en el lienzo de la cabeza");
    for (const [, id] of fijos)
      assert.include(h, `fill="url(#${id})"`, "un párpado pintado con cada uno");
    assert.notInclude(h, "--illustration-cat-lid", "el tono suelto del párpado ya no se usa");
  });

  it("dos gatos en la misma página no comparten sus degradados", () => {
    const h = html(
      <>
        <EscenaDeEntrada />
        <EscenaDeEntrada />
      </>,
    );
    const ids = [...h.matchAll(/<(?:linear|radial)Gradient id="([^"]+)"/g)].map((m) => m[1]);
    // Tres por gato: la cara, su brillo y el ojo.
    assert.isAtLeast(ids.length, 6);
    assert.equal(new Set(ids).size, ids.length);
  });
});

describe("EX-18: la lista para elegir", () => {
  const opciones = [
    { id: "a", titulo: "Tienda Mery", detalle: "Dueño", nota: "El último que usó" },
    { id: "b", titulo: "Bodega La Esquina", detalle: "Contador" },
  ];

  it("es una lista nombrada; cada opción es un botón con su nombre, su detalle y su nota", () => {
    const h = html(
      <ListaParaElegir nombre="Sus negocios" opciones={opciones} alElegir={() => {}} />,
    );
    assert.match(h, /^<ul[^>]*aria-label="Sus negocios"/);
    const botones = [...h.matchAll(/<li[^>]*><button type="button"[^>]*>(.*?)<\/button><\/li>/gs)];
    assert.lengthOf(botones, 2);
    assert.match(botones[0]?.[1] ?? "", /Tienda Mery.*Dueño.*El último que usó/s);
    assert.match(botones[1]?.[1] ?? "", /Bodega La Esquina.*Contador/s);
  });

  it("mientras abre una, esa se anuncia ocupada y las demás no se tocan", () => {
    const h = html(
      <ListaParaElegir
        nombre="Sus negocios"
        opciones={opciones}
        abriendo="b"
        alElegir={() => {}}
      />,
    );
    const [primera, segunda] = [...h.matchAll(/<button[^>]*>/g)].map((m) => m[0]);
    assert.match(segunda ?? "", /aria-busy="true"/);
    assert.match(primera ?? "", /disabled=""/);
    assert.notMatch(primera ?? "", /aria-busy="true"/);
  });
});

describe("RF-TAL-34: el texto legal", () => {
  it("pone el HTML del convertidor dentro de su caja, con los estilos de título, párrafo y lista", () => {
    const h = html(<TextoLegal html={"<h2>Uno</h2><ul><li>Dos</li></ul>"} />);
    assert.match(
      h,
      /^<div class="[^"]*list-disc[^"]*"><h2>Uno<\/h2><ul><li>Dos<\/li><\/ul><\/div>$/,
    );
  });
});
