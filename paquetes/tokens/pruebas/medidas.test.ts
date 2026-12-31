// Las medidas que piden las reglas de experiencia y lo decidido el 7-dic-2026:
// la escala de espacios, los radios de las tres escalas, el movimiento y lo que
// se toca.
import { readFile } from "node:fs/promises";
import { assert, describe, it } from "vitest";
import { delNegocio, escalasDeRadio, temas, variables } from "../generado/nombres.ts";
import { ids, PAQUETE, px, tokens, valor } from "./apoyo.ts";

describe("los espacios", () => {
  const escala = (t: Awaited<ReturnType<typeof tokens>>) =>
    ids(t, "space.")
      .filter((id) => /^space\.\d+$/.test(id))
      .map((id) => px(t, id))
      .sort((a, b) => a - b);

  it("la escala es 0, 4, 8, 12, 16, 24, 32, 48, 64, 96 y 128 px", async () => {
    assert.deepEqual(escala(await tokens()), [0, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128]);
  });

  it("cada espacio con nombre es un paso de la escala", async () => {
    const t = await tokens();
    const pasos = new Set(escala(t));
    for (const id of ids(t, "space.").filter((id) => !/^space\.\d+$/.test(id))) {
      assert.ok(pasos.has(px(t, id)), `${id} mide ${px(t, id)} px, fuera de la escala`);
    }
  });
});

describe("los radios", () => {
  const ESPERADOS: Record<string, Record<string, number>> = {
    suave: { control: 8, button: 8, panel: 12, card: 20, check: 6, pill: 999 },
    recto: { control: 4, button: 4, panel: 6, card: 8, check: 6, pill: 999 },
    redondo: { control: 10, button: 999, panel: 16, card: 24, check: 6, pill: 999 },
  };

  it("hay tres escalas y la suave es la de fábrica", () => {
    assert.deepEqual([...escalasDeRadio], ["suave", "recto", "redondo"]);
  });

  for (const radio of escalasDeRadio) {
    it(`la escala ${radio} da lo decidido, con la píldora redonda del todo (EX-08)`, async () => {
      const t = await tokens(temas[0], radio);
      const medidas = Object.fromEntries(
        ids(t, "radius.").map((id) => [id.slice("radius.".length), px(t, id)]),
      );
      assert.deepEqual(medidas, ESPERADOS[radio]);
    });
  }
});

describe("EX-17: el movimiento", () => {
  it("ningún tiempo pasa de 200 ms", async () => {
    const t = await tokens();
    const tiempos = ids(t, "duration.");
    assert.isNotEmpty(tiempos);
    for (const id of tiempos) {
      const { value, unit } = valor<{ value: number; unit: string }>(t, id);
      const ms = unit === "s" ? value * 1000 : value;
      assert.isAtMost(ms, 200, id);
    }
  });

  it("los tiempos son los seis con nombre de EX-17", async () => {
    const t = await tokens();
    const ms = Object.fromEntries(
      ids(t, "duration.").map((id) => [id, valor<{ value: number }>(t, id).value]),
    );
    assert.deepEqual(ms, {
      "duration.hover-in": 150,
      "duration.hover-out": 120,
      "duration.panel-close": 120,
      "duration.panel-open": 200,
      "duration.press": 90,
      "duration.slide": 200,
    });
  });

  it("hay una sola curva, la que arranca rápido y se asienta", async () => {
    const t = await tokens();
    assert.deepEqual(ids(t, "ease."), ["ease.ui"]);
    assert.deepEqual(valor(t, "ease.ui"), [0.2, 0.8, 0.2, 1]);
  });
});

describe("EX-18: lo que se toca", () => {
  it("un control mide 48 px y nada que se toque baja de 24", async () => {
    const t = await tokens();
    assert.equal(px(t, "size.control"), 48);
    assert.equal(px(t, "size.touch"), 48);
    assert.equal(px(t, "size.touch-min"), 24);
    // La casilla (20 px) y la opción redonda (18 px) son lo que se ve: lo que se
    // toca es su fila entera, con su rótulo, y esa mide size.control.
    for (const id of ["size.control-md", "size.control-sm"]) {
      assert.isAtLeast(px(t, id), px(t, "size.touch-min"), id);
    }
  });
});

describe("las letras (D10)", () => {
  it("Geist y Geist Mono, con la letra del equipo detrás", async () => {
    const t = await tokens();
    assert.equal(valor<string[]>(t, "font.family.sans")[0], "Geist");
    assert.equal(valor<string[]>(t, "font.family.mono")[0], "Geist Mono");
  });

  // El 700 entró el 17-dic-2026, para seguir a coddvisor.com: la cifra grande y el rótulo van en negrita.
  it("tres pesos, 400, 500 y 700", async () => {
    const t = await tokens();
    assert.deepEqual(
      ids(t, "font.weight.").map((id) => valor(t, id)),
      [700, 500, 400],
    );
  });

  it("el rótulo: el tamaño del mínimo, con las letras separadas", async () => {
    const t = await tokens();
    assert.equal(px(t, "font.size.eyebrow"), px(t, "font.size.label"));
    assert.isAtLeast(valor<number>(t, "tracking.eyebrow"), 0.06);
  });

  it("ningún texto baja de 13 px", async () => {
    const t = await tokens();
    for (const id of ids(t, "font.size.")) assert.isAtLeast(px(t, id), 13, id);
  });
});

describe("la lista de nombres", () => {
  it("el color del negocio solo toca el botón principal", () => {
    assert.deepEqual(
      [...delNegocio],
      ["--primary", "--primary-edge", "--primary-foreground", "--primary-pressed"],
    );
  });

  it("cada variable aparece una sola vez", () => {
    assert.equal(new Set(variables).size, variables.length);
  });

  it("los dos modos se llaman como data-tema en marca/colores.css", async () => {
    const marca = await readFile(new URL("../../marca/colores.css", PAQUETE), "utf8");
    const [claro, ...otros] = temas;
    assert.include(marca, `:root:not([data-tema="${claro}"])`);
    for (const tema of otros) assert.include(marca, `[data-tema="${tema}"] {`);
  });
});

// R12 (plan, decisiones 1 y 2): los cortes y los anchos de la maqueta pasan a ser medidas con nombre, y la
// letra de Talento es una variante del producto que no toca nada más. Estas pruebas entraron antes que su
// código, como falla esperada (`it.fails`): la tarea que lo escribe les quita la marca.
describe("EX-17: los cortes y los anchos con nombre", () => {
  it("hay tres cortes, en orden: 760, 980 y 1200 px", async () => {
    const t = await tokens();
    assert.deepEqual(
      ["tablet", "desktop", "wide"].map((n) => px(t, `breakpoint.${n}`)),
      [760, 980, 1200],
    );
  });

  it("RF-TAL-19 (R36): la barra de abajo tiene su corte aparte, más angosto que todo teléfono con la letra normal", async () => {
    const barra = px(await tokens(), "breakpoint.tabbar");
    // 320 px es la pantalla más angosta que se atiende. Con la letra al doble son 160 de estos.
    assert.isBelow(barra, 320);
    assert.isAbove(barra, 375 / 2);
  });

  it("los anchos de las páginas, de los lados y de los paneles tienen su nombre", async () => {
    const t = await tokens();
    const anchos: Record<string, number> = {
      "size.content-wide": 1240,
      "size.content-narrow": 880,
      "size.content-reading": 560,
      "size.content-entry": 520,
      "size.aside": 360,
      "size.aside-narrow": 320,
      "size.master": 420,
      "size.master-narrow": 360,
      "size.inbox": 340,
      "size.panel": 560,
      "size.dialog": 600,
      "size.masthead": 64,
      "size.masthead-phone": 58,
    };
    assert.deepEqual(Object.fromEntries(Object.keys(anchos).map((id) => [id, px(t, id)])), anchos);
  });
});

describe("EX-17: la variante de producto talento", () => {
  it("solo cambia las letras: font.family.*", async () => {
    const base = await tokens();
    const talento = await tokens(temas[0], escalasDeRadio[0], "talento");
    const cambian = Object.keys(base).filter(
      (id) => JSON.stringify(base[id]?.$value) !== JSON.stringify(talento[id]?.$value),
    );
    assert.deepEqual(cambian, ["font.family.google", "font.family.mono", "font.family.sans"]);
    assert.equal(valor<string[]>(talento, "font.family.sans")[0], "Space Grotesk");
    assert.equal(valor<string[]>(talento, "font.family.mono")[0], "Space Mono");
  });
});

describe("EX-17: la variante entrada, la letra de las pantallas de entrar", () => {
  it("solo cambia la letra de leer y la del botón de Google: Outfit", async () => {
    const base = await tokens();
    const entrada = await tokens(temas[0], escalasDeRadio[0], "entrada");
    const cambian = Object.keys(base).filter(
      (id) => JSON.stringify(base[id]?.$value) !== JSON.stringify(entrada[id]?.$value),
    );
    assert.deepEqual(cambian, ["font.family.google", "font.family.sans"]);
    assert.equal(valor<string[]>(entrada, "font.family.sans")[0], "Outfit");
    // Las pantallas de trabajo siguen con Geist (D10).
    assert.equal(valor<string[]>(base, "font.family.sans")[0], "Geist");
  });
});
