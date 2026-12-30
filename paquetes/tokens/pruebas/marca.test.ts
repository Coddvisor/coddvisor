// Los tokens dicen lo mismo que marca/colores.css, la fuente de los colores de
// la marca para el sitio, sistema/ y la guía (EX-17). Si un color cambia en la
// marca y no aquí, o al revés, esta prueba falla.
import { readFile } from "node:fs/promises";
import { assert, describe, it } from "vitest";
import { temas } from "../generado/nombres.ts";
import { hex, ids, PAQUETE, px, tokens } from "./apoyo.ts";

const MARCA = new URL("../../marca/colores.css", PAQUETE);

/** Cada variable de la marca y el token que dice lo mismo. */
const EQUIVALENCIAS: Record<string, string> = {
  cobalto: "palette.cobalt",
  ambar: "palette.amber",
  "azul-real": "palette.royal-blue",
  celeste: "palette.sky",
  "ambar-tostado": "palette.amber-toasted",
  "celeste-oscuro": "palette.sky-deep",
  "celeste-claro": "palette.sky-light",
  "ambar-claro": "palette.amber-light",
  "ambar-hondo": "palette.amber-deep",
  blanco: "palette.white",
  hielo: "color.secondary",
  tinta: "color.foreground",
  "texto-2": "color.subtle-foreground",
  "texto-3": "color.muted-foreground",
  "borde-fuerte": "color.border-strong",
  "borde-control": "color.border-control",
  borde: "color.border",
  superficie: "color.muted",
  fondo: "color.background",
  tarjeta: "color.card",
  correcto: "color.success",
  "correcto-fondo": "color.success-surface",
  aviso: "color.warning",
  "aviso-fondo": "color.warning-surface",
  error: "color.error",
  "error-fondo": "color.error-surface",
  enlace: "color.link",
  resalte: "color.emphasis",
  boton: "color.primary",
  "boton-texto": "color.primary-foreground",
  "boton-presionado": "color.primary-pressed",
  "boton-2": "color.secondary",
  "boton-2-texto": "color.secondary-foreground",
  grafico: "color.chart",
  "grafico-hoy": "color.chart-today",
  qr: "color.qr",
  "qr-fondo": "color.qr-background",
};

/** Los papeles que la marca no tiene con nombre propio, y por qué. */
const SOLO_EN_LOS_TOKENS = new Set([
  "color.card-foreground", // la tinta sobre la tarjeta
  "color.popover", // lo que flota: la tarjeta
  "color.popover-foreground", // la tinta de lo que flota
  "color.ring", // el anillo de foco: el enlace
  "color.primary-edge", // el borde tostado del botón principal: el ámbar tostado
  "color.card-highlight", // la luz de la tarjeta en oscuro: transparente
  // La franja de la marca, de izquierda a derecha: siete papeles que apuntan a los valores de la paleta.
  // La marca la dice como un solo degradado (--franja), no como siete colores con nombre.
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => `color.brand-stripe-${n}`),
  // Las iniciales de una persona en una lista: cuatro valores de la paleta y su blanco. La marca no nombra a las personas.
  ...[1, 2, 3, 4].map((n) => `color.avatar-${n}`),
  "color.avatar-foreground",
  "color.brand-stripe-line", // la línea que la separa de un bloque cobalto: el fondo o el borde de control
  // La noche de las pantallas de entrada (EX-17, EX-18): la luz del cielo, el vidrio de la tarjeta y el
  // halo del gato. Son valores de la paleta con transparencia, y cada uno dice de cuál sale
  // ($extensions.coddvisor.de): la marca no nombra la luz, como no nombra la franja.
  "color.scene-sky-a",
  "color.scene-sky-b",
  "color.scene-sky-c",
  "color.scene-dots",
  "color.scene-glow",
  "color.scene-halo",
  "color.scene-glass",
  "color.scene-glass-edge-start",
  "color.scene-glass-edge",
  "color.scene-glass-edge-end",
  // El botón para entrar con Google: sus colores los fijan las reglas de marca de Google, no la de
  // Coddvisor (CLAUDE.md, la única excepción a los logos de otras empresas). Nunca pintan otra cosa.
  "color.google",
  "color.google-foreground",
  "color.google-border",
  "color.google-hover",
  "color.google-pressed",
]);

/** La franja de la marca, de izquierda a derecha, y el valor de la paleta que cada tono usa. */
const FRANJA = [
  "palette.cobalt",
  "palette.royal-blue",
  "palette.sky",
  "palette.sky-light",
  "palette.amber-light",
  "palette.amber",
  "palette.amber-toasted",
];

/** Las declaraciones de un bloque de colores.css. */
function declaraciones(bloque: string): Map<string, string> {
  const sinComentarios = bloque.replace(/\/\*[\s\S]*?\*\//g, "");
  const mapa = new Map<string, string>();
  for (const [, nombre, valor] of sinComentarios.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    if (nombre && valor) mapa.set(nombre, valor.trim());
  }
  return mapa;
}

function bloque(css: string, selector: string): string {
  const inicio = css.indexOf(`${selector} {`);
  if (inicio < 0) throw new Error(`colores.css: falta el bloque ${selector}`);
  return css.slice(inicio, css.indexOf("}", inicio));
}

/** El valor de una variable de la marca en un modo, siguiendo sus var(). */
function resolver(nombre: string, modo: Map<string, string>, base: Map<string, string>): string {
  const valor = modo.get(nombre) ?? base.get(nombre);
  if (!valor) throw new Error(`colores.css: falta --${nombre}`);
  const alias = /^var\(--([a-z0-9-]+)\)$/.exec(valor);
  return alias?.[1] ? resolver(alias[1], modo, base) : valor.toUpperCase();
}

async function marca() {
  const css = await readFile(MARCA, "utf8");
  const claro = declaraciones(bloque(css, ":root"));
  const oscuro = declaraciones(bloque(css, '[data-tema="oscuro"]'));
  return { claro, oscuro };
}

describe("EX-17: los tokens y marca/colores.css dicen lo mismo", () => {
  it("cada color de la marca tiene su token, y ningún token queda sin la marca salvo los que se dicen", async () => {
    const { claro, oscuro } = await marca();
    const deLaMarca = new Set([...claro.keys(), ...oscuro.keys()]);
    for (const nombre of deLaMarca) {
      assert.ok(EQUIVALENCIAS[nombre], `--${nombre} de la marca no tiene token`);
    }
    const base = await tokens();
    const equivalentes = new Set(Object.values(EQUIVALENCIAS));
    for (const id of ids(base, "color.")) {
      assert.ok(
        equivalentes.has(id) || SOLO_EN_LOS_TOKENS.has(id),
        `${id} no está en marca/colores.css: agréguelo allá o explique por qué no`,
      );
    }
  });

  for (const tema of temas) {
    it(`en el modo ${tema}, cada color vale lo mismo en la marca y en los tokens`, async () => {
      const { claro, oscuro } = await marca();
      const modo = tema === temas[0] ? claro : oscuro;
      const conjunto = await tokens(tema);
      for (const [nombre, id] of Object.entries(EQUIVALENCIAS)) {
        assert.equal(hex(conjunto, id), resolver(nombre, modo, claro), `--${nombre} y ${id}`);
      }
    });
  }

  it("los dos bloques oscuros de la marca son idénticos, como pide su comentario", async () => {
    const css = await readFile(MARCA, "utf8");
    const media = declaraciones(bloque(css, ':root:not([data-tema="claro"])'));
    const atributo = declaraciones(bloque(css, '[data-tema="oscuro"]'));
    assert.deepEqual([...media.entries()], [...atributo.entries()]);
  });

  it("los papeles que la marca no nombra apuntan a lo que dicen", async () => {
    for (const tema of temas) {
      const t = await tokens(tema);
      assert.equal(hex(t, "color.ring"), hex(t, "color.link"), `${tema}: el foco va en el enlace`);
      assert.equal(hex(t, "color.card-foreground"), hex(t, "color.foreground"));
      assert.equal(hex(t, "color.popover"), hex(t, "color.card"));
      assert.equal(hex(t, "color.popover-foreground"), hex(t, "color.foreground"));
      assert.equal(hex(t, "color.primary-edge"), hex(t, "palette.amber-toasted"));
    }
  });

  it("la franja son siete papeles que apuntan a la paleta, en el orden de la marca, y mide 4 px", async () => {
    for (const tema of temas) {
      const t = await tokens(tema);
      FRANJA.forEach((valor, i) => {
        assert.equal(
          hex(t, `color.brand-stripe-${i + 1}`),
          hex(t, valor),
          `${tema}: tono ${i + 1}`,
        );
      });
    }
    assert.equal(px(await tokens(), "line.brand-stripe"), 4);
  });

  // R36: la franja al pie de una portada cobalto. Su primer tono es el mismo cobalto: sin una línea que lo
  // separe del bloque, la franja se ve de seis.
  it("la línea que separa la franja de un bloque cobalto tiene su medida, y es más delgada que la franja", async () => {
    const t = await tokens();
    assert.equal(px(t, "line.brand-stripe-gap"), 2);
    assert.isBelow(px(t, "line.brand-stripe-gap"), px(t, "line.brand-stripe"));
  });

  it("la línea de la franja es el fondo de la página en claro y el borde de control en oscuro", async () => {
    // En oscuro el fondo de la página casi iguala al cobalto: con él la línea no se vería.
    assert.deepEqual(
      Object.fromEntries(
        await Promise.all(
          temas.map(async (tema) => {
            const t = await tokens(tema);
            const linea = hex(t, "color.brand-stripe-line");
            return [
              tema,
              ["background", "border-control"].filter((c) => hex(t, `color.${c}`) === linea),
            ];
          }),
        ),
      ),
      { claro: ["background"], oscuro: ["border-control"] },
    );
  });

  it("el ancho de la página con portada y el del campo del número de contribuyente tienen su nombre", async () => {
    const t = await tokens();
    // El mismo de la cabecera y el pie, en todas las páginas (EX-33).
    assert.equal(px(t, "size.content-wide"), 1240);
    assert.isAbove(px(t, "size.content-wide"), px(t, "size.content-narrow"));
    assert.equal(px(t, "size.tax-id-field"), 240);
  });

  it("las sombras y la luz de la tarjeta, que la marca no tiene, cambian en el modo oscuro", async () => {
    // Sobre el fondo oscuro, la sombra del claro no se ve y la tarjeta se
    // separa con una luz arriba. Si oscuro.json las pierde, valdrían las del claro.
    const [claro, oscuro] = temas;
    const [deDia, deNoche] = [await tokens(claro), await tokens(oscuro)];
    const cambian = [...ids(deDia, "shadow."), "color.card-highlight"];
    assert.isAtLeast(cambian.length, 3);
    for (const id of cambian) {
      assert.notDeepEqual(
        deNoche[id]?.$value,
        deDia[id]?.$value,
        `${id} vale lo mismo en los dos modos`,
      );
    }
  });
});
