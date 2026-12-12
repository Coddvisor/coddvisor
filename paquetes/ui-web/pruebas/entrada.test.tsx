// Los componentes de las pantallas de entrada, dibujados como HTML: el botón de Google, el marco con su
// cielo, la escena del gato y la lista para elegir. Lo que pide un navegador (el foco, el teclado, el
// tamaño, «reducir movimiento», axe) lo revisan las pruebas de pruebas-navegador/.
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import { BotonDeGoogle, MarcoDeEntrada } from "../src/index.ts";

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

  it("trabajando, se anuncia, no se toca y muestra el reloj de arena en vez del logo", () => {
    const h = html(<BotonDeGoogle cargando>Continuar con Google</BotonDeGoogle>);
    assert.match(h, /aria-busy="true"/);
    assert.match(h, /disabled=""/);
    assert.include(h, 'data-icono="espera"');
    assert.notMatch(h, /<img/);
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
  it("abre de noche, con la escala de radios redonda, y ofrece el día a un toque", () => {
    const h = marco();
    // React pone antes el aviso para precargar los logos: el marco es el primer <div>.
    const raiz = /<div[^>]*>/.exec(h)?.[0] ?? "";
    assert.include(raiz, 'data-tema="oscuro"');
    assert.include(raiz, 'data-radio="redondo"');
    assert.match(h, /<button[^>]*>.*Modo día<\/button>/s);
    assert.notInclude(h, "Modo noche");
  });

  it("el cielo es adorno: no se anuncia ni se toca", () => {
    const h = marco();
    assert.match(h, /<div aria-hidden="true"[^>]*>(?:<span[^>]*><\/span>){4}<\/div>/);
  });

  it("tiene sus regiones: la cabecera con la marca, el contenido en la tarjeta y el pie con la pausa", () => {
    const h = marco();
    assert.match(h, /<header[^>]*>.*<img[^>]*alt="Coddvisor"/s);
    assert.match(h, /<main[^>]*>.*<h1>Entre a su negocio<\/h1>.*Aviso de privacidad.*<\/main>/s);
    assert.match(h, /<main[^>]*>.*Sepa cuánto gana su negocio, cada día\..*<\/main>/s);
    assert.match(h, /<footer[^>]*>.*Detener el fondo.*<\/footer>/s);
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
    const conEscena = marco({ escena: <span data-prueba-escena="">gato</span> });
    assert.include(conEscena, "tarjeta-bajo-la-escena");
    assert.include(conEscena, "data-prueba-escena");
  });
});
