// La escena de la bienvenida (EX-17, su segunda excepción) y la noche de las pantallas de entrada
// (EX-18): los tiempos del gato y del cielo, los colores de la luz y del vidrio, y los del botón de
// Google. Es la tarea T18 de «Entrar con Google» (plan, decisión 8).
//
// Los tiempos de la escena van en su propio grupo (scene.*): lo que responde a la persona no pasa de
// 500 ms y lo que se repite en el fondo dura segundos. Todo lo demás sigue con los seis tiempos de
// EX-17, que revisa medidas.test.ts.
//
// El contraste del cielo no lo puede medir axe: la luz es un degradado, y axe no sabe qué color queda
// detrás de cada letra. Aquí se mide en el peor caso, con las capas que se pintan de verdad.
import { assert, describe, it } from "vitest";
import { escalasDeRadio, productos, temas } from "../generado/nombres.ts";
import { conAlfa, contraste, hex, ids, px, sobre, tokens, valor } from "./apoyo.ts";

const ms = (t: Awaited<ReturnType<typeof tokens>>, id: string) => {
  const { value, unit } = valor<{ value: number; unit: string }>(t, id);
  return unit === "s" ? value * 1000 : value;
};

describe("EX-17: los tiempos de la escena de la bienvenida", () => {
  it("lo que responde a la persona en la escena no pasa de 500 ms", async () => {
    const t = await tokens();
    const tiempos = ids(t, "scene.reply.");
    assert.includeMembers(tiempos, [
      "scene.reply.appear",
      "scene.reply.blink",
      "scene.reply.lid",
      "scene.reply.look",
      "scene.reply.tilt",
    ]);
    for (const id of tiempos) assert.isAtMost(ms(t, id), 500, id);
  });

  it("lo que se repite en el fondo dura segundos", async () => {
    const t = await tokens();
    const ciclos = ids(t, "scene.cycle.");
    assert.includeMembers(ciclos, [
      "scene.cycle.blink-max",
      "scene.cycle.blink-min",
      "scene.cycle.float",
      "scene.cycle.sky-a",
      "scene.cycle.sky-b",
      "scene.cycle.sky-c",
    ]);
    for (const id of ciclos) assert.isAtLeast(ms(t, id), 1000, id);
    assert.isBelow(ms(t, "scene.cycle.blink-min"), ms(t, "scene.cycle.blink-max"));
  });

  it("fuera de la escena, ningún tiempo pasa de 200 ms", async () => {
    const t = await tokens();
    const tiempos = Object.keys(t).filter(
      (id) => t[id]?.$type === "duration" && !id.startsWith("scene."),
    );
    assert.includeMembers(tiempos, ["duration.press", "duration.slide"]);
    for (const id of tiempos) assert.isAtMost(ms(t, id), 200, id);
  });

  it("lo que va y vuelve en el fondo tiene su curva, lenta en los dos extremos; la interfaz sigue con ease.ui", async () => {
    const t = await tokens();
    assert.deepEqual(ids(t, "scene.ease."), ["scene.ease.drift"]);
    const [x1, y1, x2, y2] = valor<number[]>(t, "scene.ease.drift");
    assert.deepEqual([y1, y2], [0, 1], "no rebota");
    assert.isAbove(x1 ?? 0, 0);
    assert.isBelow(x2 ?? 1, 1);
  });

  it("el gato sale de la paleta de la marca: cada tono es uno de ella, o la mezcla de dos que dice", async () => {
    const t = await tokens();
    const tonos = ids(t, "illustration.cat.");
    // La cara (tres), su brillo (dos), el ojo (dos), su punto blanco y la línea de los ojos cerrados.
    assert.isAtLeast(tonos.length, 9);
    const paleta = ids(t, "palette.").map((id) => hex(t, id));
    const canal = (h: string, i: number) => Number.parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
    for (const id of tonos) {
      const mezcla = (
        t[id]?.$extensions as { coddvisor?: { mezcla?: [string, string, number] } } | undefined
      )?.coddvisor?.mezcla;
      const propio = sobre({ ...conAlfa(t, id), alfa: 1 }, "#000000");
      if (!mezcla) {
        assert.include(
          paleta,
          propio,
          `${id} no es un tono de la paleta ni dice de qué mezcla sale`,
        );
        continue;
      }
      const [a, b, parte] = mezcla;
      for (const i of [0, 1, 2]) {
        const esperado = canal(hex(t, a), i) * parte + canal(hex(t, b), i) * (1 - parte);
        assert.approximately(canal(propio, i), esperado, 1, `${id}, canal ${i}`);
      }
    }
  });

  it("el gato mide lo mismo que en la maqueta, y en el teléfono se achica cuando el paso pide escribir", async () => {
    const t = await tokens();
    assert.isBelow(px(t, "scene.size.cat-compact"), px(t, "scene.size.cat"));
    assert.isAtLeast(px(t, "scene.size.cat-wide"), px(t, "scene.size.cat"));
    const asoma = valor<number>(t, "scene.peek");
    assert.isAbove(asoma, 0);
    assert.isBelow(asoma, 0.5, "más de la mitad del gato taparía la tarjeta");
  });
});

/** Las luces del cielo, de arriba a la izquierda, arriba a la derecha y abajo. */
const LUCES = ["color.scene-sky-a", "color.scene-sky-b", "color.scene-sky-c"] as const;

describe("EX-18: la noche de la entrada, en los dos modos", () => {
  for (const tema of temas) {
    /** Las capas, de abajo hacia arriba, ya pintadas sobre el fondo. */
    const pintar = (t: Awaited<ReturnType<typeof tokens>>, capas: readonly string[]) =>
      capas.reduce((abajo, id) => sobre(conAlfa(t, id), abajo), hex(t, "color.background"));

    /** Lo que puede quedar detrás de algo que va directo sobre el cielo: cada luz, las dos de arriba
     * juntas (en el teléfono se tocan), la de abajo, con la trama de puntos encima, y el halo del gato
     * con el resplandor, que asoman sobre la tarjeta. Las luces están lejos entre sí: las tres juntas
     * solo caen detrás de la tarjeta. */
    const cielos = (t: Awaited<ReturnType<typeof tokens>>) =>
      [
        [],
        ...LUCES.map((l) => [l]),
        ["color.scene-sky-a", "color.scene-sky-b"],
        ...LUCES.map((l) => [l, "color.scene-dots"]),
        ["color.scene-sky-a", "color.scene-sky-b", "color.scene-dots"],
        // El halo del gato se sale de la tarjeta por arriba y puede pasar bajo un botón de la cabecera,
        // sobre una luz. Las dos luces de arriba a pleno se juntan solo en la cabecera, y el halo está a
        // pleno solo detrás del gato: las tres a pleno no caen en el mismo punto. El resplandor va
        // entero detrás de la tarjeta.
        ["color.scene-sky-a", "color.scene-halo"],
        ["color.scene-sky-b", "color.scene-halo"],
        ["color.scene-sky-c", "color.scene-halo"],
      ].map((capas) => pintar(t, capas));

    /** Lo que puede quedar detrás de la tarjeta de vidrio: cualquiera de los cielos, o todas las
     * luces, la trama, el resplandor y el halo del gato juntos, que van detrás de la tarjeta. */
    const vidrios = (t: Awaited<ReturnType<typeof tokens>>) =>
      [
        ...cielos(t),
        pintar(t, [...LUCES, "color.scene-dots", "color.scene-glow", "color.scene-halo"]),
      ].map((detras) => sobre(conAlfa(t, "color.scene-glass"), detras));

    const peor = (adelante: string, fondos: readonly string[]) =>
      Math.min(...fondos.map((f) => contraste(adelante, f)));

    it(`${tema}: sobre el cielo solo va la tinta, y el anillo de foco se ve`, async () => {
      const t = await tokens(tema);
      const fondos = cielos(t);
      assert.isAtLeast(peor(hex(t, "color.foreground"), fondos), 4.5, "la tinta");
      assert.isAtLeast(peor(hex(t, "color.ring"), fondos), 3, "el anillo de foco");
    });

    it(`${tema}: sobre la tarjeta de vidrio, con cualquier luz detrás, cada texto y cada borde llegan`, async () => {
      const t = await tokens(tema);
      const fondos = vidrios(t);
      for (const id of [
        "color.foreground",
        "color.subtle-foreground",
        "color.muted-foreground",
        "color.link",
        "color.error",
      ]) {
        const r = peor(hex(t, id), fondos);
        assert.isAtLeast(r, 4.5, `${id}: ${r.toFixed(2)} a 1`);
      }
      for (const id of ["color.ring", "color.border-control", "color.google-border"]) {
        const r = peor(hex(t, id), fondos);
        assert.isAtLeast(r, 3, `${id}: ${r.toFixed(2)} a 1`);
      }
    });

    it(`${tema}: el texto del botón de Google se lee en reposo, bajo el puntero y presionado`, async () => {
      const t = await tokens(tema);
      for (const fondo of ["color.google", "color.google-hover", "color.google-pressed"]) {
        const r = contraste(hex(t, "color.google-foreground"), hex(t, fondo));
        assert.isAtLeast(r, 4.5, `${fondo}: ${r.toFixed(2)} a 1`);
      }
    });
  }

  it("cada color de la escena es un color de la marca con transparencia, y dice de cuál sale", async () => {
    for (const tema of temas) {
      const t = await tokens(tema);
      const deLaEscena = ids(t, "color.scene-");
      assert.isAtLeast(deLaEscena.length, 10);
      for (const id of deLaEscena) {
        const de = (t[id]?.$extensions as { coddvisor?: { de?: string } } | undefined)?.coddvisor
          ?.de;
        assert.isString(de, `${id} no dice de qué color sale ($extensions.coddvisor.de)`);
        const { alfa } = conAlfa(t, id);
        assert.isBelow(alfa, 1, `${id} es luz: lleva transparencia`);
        assert.equal(
          sobre({ ...conAlfa(t, id), alfa: 1 }, "#000000"),
          hex(t, de as string),
          `${tema}: ${id} no es ${de}`,
        );
      }
    }
  });

  it("el botón de Google lleva la letra de sus reglas de marca, Google Sans, con la del sistema detrás (leídas el 12-dic-2026)", async () => {
    const t = await tokens();
    const letra = valor<string[]>(t, "font.family.google");
    assert.equal(letra[0], "Google Sans");
    assert.equal(letra.at(-1), "sans-serif");
    // La de la marca (Geist) no la cambia: el botón es la excepción, no la regla.
    assert.equal(valor<string[]>(t, "font.family.sans")[0], "Geist");
  });

  it("sin la letra de Google, el botón sale con la de la página de cada producto, que sí se carga", async () => {
    // Antes, en Talento caía a Geist, que su web no carga, y salía la letra del sistema operativo.
    for (const producto of productos) {
      const t = await tokens(temas[0], escalasDeRadio[0], producto);
      const letra = valor<string[]>(t, "font.family.google");
      assert.deepEqual(letra.slice(0, 2), ["Google Sans", "Roboto"], producto);
      assert.equal(letra[2], valor<string[]>(t, "font.family.sans")[0], producto);
    }
  });

  it("el botón de Google lleva los colores de sus reglas de marca, de noche y de día (leídas el 12-dic-2026)", async () => {
    // developers.google.com/identity/branding-guidelines, tema claro: fondo #FFFFFF, borde #747775
    // de 1 px y texto #1F1F1F. Bajo el puntero y presionado, los grises de sus otros dos temas
    // (#F2F2F2, el neutro; #E3E3E3, el texto del oscuro): sus reglas no dicen estos estados.
    for (const tema of temas) {
      const t = await tokens(tema);
      assert.deepEqual(
        [
          "color.google",
          "color.google-border",
          "color.google-foreground",
          "color.google-hover",
          "color.google-pressed",
        ].map((id) => hex(t, id)),
        ["#FFFFFF", "#747775", "#1F1F1F", "#F2F2F2", "#E3E3E3"],
        tema,
      );
    }
  });
});
