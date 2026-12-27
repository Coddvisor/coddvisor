// Las letras van dentro de la app, así se ve igual sin internet («El tema y los
// primeros componentes de la app», decisión 8). Los archivos son TTF fijos, uno
// por peso, en marca/fuentes/. En fuente/, cada letra dice sus archivos; de ahí
// sale generado/letras.movil.ts, que dice qué archivos lleva cada producto.
import { readdir, readFile } from "node:fs/promises";
import { assert, describe, it } from "vitest";
import { escalasDeRadio, productos, temas } from "../generado/nombres.ts";
import { generar } from "../generar.ts";
import { type LetraDeLaFuente, letrasDeUnProducto } from "../letras-movil.ts";
import { carpetaDeLasLetras, letrasMovil } from "../publico.ts";
import { ids, PAQUETE, tokens, valor } from "./apoyo.ts";

// La carpeta de las letras, escrita entera: así Turbo sabe que estas pruebas la leen (marca/**).
const CARPETA = new URL("../../marca/fuentes/", PAQUETE);

/** Las dos letras que lleva un producto: la del texto y la de las cifras y los códigos. */
const LETRAS_DE_UN_PRODUCTO = ["font.family.sans", "font.family.mono"] as const;

/** La familia y el peso que el propio archivo TTF dice tener. */
async function loQueDiceElArchivo(nombre: string): Promise<{ familia: string; peso: number }> {
  const datos = await readFile(new URL(nombre, CARPETA));
  assert.strictEqual(datos.readUInt32BE(0), 0x00010000, `${nombre} no es un TTF`);
  const tablas = new Map<string, number>();
  for (let i = 0; i < datos.readUInt16BE(4); i++) {
    const registro = 12 + i * 16;
    tablas.set(datos.toString("latin1", registro, registro + 4), datos.readUInt32BE(registro + 8));
  }
  const os2 = tablas.get("OS/2");
  const nombres = tablas.get("name");
  if (os2 === undefined || nombres === undefined) assert.fail(`${nombre}: le faltan tablas`);
  // En la tabla de nombres: el 16 es la familia cuando hay más de cuatro estilos, y si no, el 1.
  const textos = new Map<number, string>();
  const cuantos = datos.readUInt16BE(nombres + 2);
  const dondeVan = nombres + datos.readUInt16BE(nombres + 4);
  for (let i = 0; i < cuantos; i++) {
    const registro = nombres + 6 + i * 12;
    const plataforma = datos.readUInt16BE(registro);
    const id = datos.readUInt16BE(registro + 6);
    if (plataforma !== 3 || textos.has(id)) continue; // Windows, en UTF-16
    const largo = datos.readUInt16BE(registro + 8);
    const desde = dondeVan + datos.readUInt16BE(registro + 10);
    textos.set(id, new TextDecoder("utf-16be").decode(datos.subarray(desde, desde + largo)));
  }
  return { familia: textos.get(16) ?? textos.get(1) ?? "", peso: datos.readUInt16BE(os2 + 4) };
}

describe("EX-17: las letras van dentro de la app", () => {
  it("EX-17: el producto de fábrica lleva sus letras", () => {
    assert.isTrue(CARPETA.pathname.endsWith(`/${carpetaDeLasLetras}/`), carpetaDeLasLetras);
    assert.deepEqual(Object.keys(letrasMovil), [...productos]);
    assert.isNotNull(letrasMovil[productos[0]]);
  });

  for (const producto of productos) {
    it(`EX-17: cada letra del producto ${producto} tiene su archivo por peso`, async () => {
      const fuente = await tokens(temas[0], escalasDeRadio[0], producto);
      const pesos = ids(fuente, "font.weight.").map((id) => valor<number>(fuente, id));
      assert.isAtLeast(pesos.length, 2);
      const familias = LETRAS_DE_UN_PRODUCTO.map((id) => valor<string[]>(fuente, id)[0] ?? "");
      const archivos = letrasMovil[producto];
      if (archivos === null) {
        // Sus letras todavía no van dentro de ninguna app: alguna no dice ningún archivo. Qué dice
        // cada letra se lee de los tokens de fábrica, donde ninguna apunta a otra.
        const deFabrica = await tokens();
        const declaran = ids(deFabrica, "font.family.")
          .filter((id) => deFabrica[id]?.$extensions?.coddvisor !== undefined)
          .map((id) => valor<string[]>(deFabrica, id)[0]);
        assert.isTrue(
          familias.some((familia) => !declaran.includes(familia)),
          `${producto} no lleva letras, y todas dicen sus archivos`,
        );
        return;
      }
      for (const familia of familias) {
        for (const peso of pesos) {
          const suyos = archivos.filter((a) => a.familia === familia && a.peso === peso);
          assert.lengthOf(suyos, 1, `${familia} ${peso}`);
          const [archivo] = suyos;
          if (!archivo) assert.fail();
          assert.match(archivo.archivo, /^[a-z0-9-]+\.ttf$/);
          // El archivo es de esa letra y de ese peso; si el peso es prestado, lo dice.
          const dice = await loQueDiceElArchivo(archivo.archivo);
          assert.strictEqual(dice.familia, familia, archivo.archivo);
          assert.strictEqual(dice.peso, archivo.prestadoDe ?? peso, archivo.archivo);
          assert.notStrictEqual(archivo.prestadoDe, peso, archivo.archivo);
        }
      }
      // Y no lleva archivos de otra letra.
      assert.deepEqual([...new Set(archivos.map((a) => a.familia))].sort(), [...familias].sort());
    });
  }

  it("EX-17: el tema del teléfono nombra cada letra como la nombran sus archivos", async () => {
    const generado = await generar();
    for (const producto of productos) {
      const archivos = letrasMovil[producto];
      if (archivos === null) continue;
      const tema = generado.get(
        producto === productos[0] ? "tema.movil.css" : `tema.movil.${producto}.css`,
      );
      for (const clave of ["--font-sans", "--font-mono"]) {
        const nombre = new RegExp(`${clave}: "([^"]+)";`).exec(tema ?? "")?.[1];
        assert.isTrue(
          archivos.some((a) => a.familia === nombre),
          `${producto}: ${clave} es «${nombre}», y ningún archivo es de esa letra`,
        );
      }
    }
  });

  it("EX-17: un peso sin archivo frena, con el nombre de la letra y del peso", () => {
    const completa: LetraDeLaFuente = {
      familia: "Geist",
      archivos: { "400": "geist-400.ttf", "500": "geist-500.ttf" },
    };
    assert.deepEqual(letrasDeUnProducto("prueba", [completa], [400, 500]), [
      { familia: "Geist", peso: 400, archivo: "geist-400.ttf" },
      { familia: "Geist", peso: 500, archivo: "geist-500.ttf" },
    ]);
    // El caso de control: la misma letra, cuando el producto pide un peso más.
    assert.throws(
      () => letrasDeUnProducto("prueba", [completa], [400, 500, 700]),
      /Geist.*700.*prueba/,
    );
    // Un peso prestado tiene que nombrar un peso que sí tiene archivo.
    const prestada: LetraDeLaFuente = {
      familia: "Space Mono",
      archivos: { "400": "space-mono-400.ttf" },
      pesosPrestados: { "500": 400 },
    };
    assert.deepEqual(letrasDeUnProducto("prueba", [prestada], [400, 500]), [
      { familia: "Space Mono", peso: 400, archivo: "space-mono-400.ttf" },
      { familia: "Space Mono", peso: 500, archivo: "space-mono-400.ttf", prestadoDe: 400 },
    ]);
    assert.throws(
      () =>
        letrasDeUnProducto("prueba", [{ ...prestada, pesosPrestados: { "500": 700 } }], [400, 500]),
      /Space Mono.*500/,
    );
    // Una letra que no dice ningún archivo no va dentro de la app: el producto no lleva letras.
    assert.isNull(letrasDeUnProducto("prueba", [completa, { familia: "Outfit" }], [400, 500]));
  });

  it("EX-17: cada TTF de marca/fuentes es de alguna letra, y la licencia las nombra a todas", async () => {
    const enDisco = (await readdir(CARPETA)).filter((nombre) => nombre.endsWith(".ttf")).sort();
    const nombrados = new Set<string>();
    const familias = new Set<string>();
    for (const producto of productos) {
      for (const archivo of letrasMovil[producto] ?? []) {
        nombrados.add(archivo.archivo);
        familias.add(archivo.familia);
      }
    }
    assert.deepEqual(enDisco, [...nombrados].sort());
    const licencia = await readFile(new URL("LICENCIA.txt", CARPETA), "utf8");
    assert.include(licencia, "SIL Open Font License");
    for (const familia of familias) assert.include(licencia, familia);
  });
});
