// El formateador nuevo muestra lo mismo que la web de hoy («La app arranca»,
// plan, prueba 3): mil importes al azar, comparados letra por letra con lo que
// escribe Intl para el Perú y para Chile. La web de hoy (aplicaciones/talento,
// formato.ts) usa Intl.NumberFormat con el idioma del catálogo y la moneda. Salen
// de la comparación los negativos que redondean a cero: Intl les deja el signo
// («-S/ 0.00») y la regla nueva lo quita; los fija formato.test.ts aparte.
//
// El azar tiene semilla: cada corrida prueba los mismos importes, y un fallo se
// repite. Una cuarta parte de los importes cae justo en la mitad entre dos
// montos que se muestran, que es donde un redondeo se equivoca.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dineroDesdeTexto, type Moneda, monedaDesdeCatalogo } from "@coddvisor/nucleo";
import { assert, describe, it } from "vitest";
import { formatearImporte } from "../formato.ts";
import { leerFormatoDePais } from "../formato-de-pais.ts";

const aqui = import.meta.dirname;
const leer = (ruta: string) => JSON.parse(readFileSync(join(aqui, ruta), "utf8")) as unknown;
const PERU = leerFormatoDePais(
  (leer("../generado/formatos.json") as { paises: Record<string, unknown> }).paises.PE,
  "pe",
);
const CHILE = leerFormatoDePais(leer("formatos/cl.json"), "cl");

const moneda = (codigo: string, decimales: number): Moneda => {
  const r = monedaDesdeCatalogo(codigo, decimales);
  if (!r.ok) assert.fail(r.error);
  return r.value;
};

/** Un azar con semilla (mulberry32): el mismo cada vez. */
function azar(semilla: number): () => number {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Un importe de hasta 12 cifras enteras y 4 decimales, a veces justo en la mitad. */
function importeAlAzar(rnd: () => number, decimales: number): string {
  const cifra = () => Math.floor(rnd() * 10);
  const largo = 1 + Math.floor(rnd() * 12);
  let enteros = String(1 + Math.floor(rnd() * 9));
  for (let i = 1; i < largo; i++) enteros += cifra();
  if (rnd() < 0.1) enteros = "0";
  let fraccion = "";
  for (let i = 0; i < 4; i++) fraccion += cifra();
  if (rnd() < 0.25) {
    // La mitad justa: un 5 después del último decimal que se muestra, y ceros.
    fraccion = `${fraccion.slice(0, decimales)}5`.padEnd(4, "0");
  }
  return `${rnd() < 0.4 ? "-" : ""}${enteros}.${fraccion}`;
}

const CASOS = [
  {
    pais: "el Perú",
    formato: PERU,
    locale: "es-PE",
    monedas: [moneda("PEN", 2), moneda("USD", 2)],
  },
  { pais: "Chile", formato: CHILE, locale: "es-CL", monedas: [moneda("CLP", 0), moneda("USD", 2)] },
];

describe("EX-19: lo que muestra la web de hoy", () => {
  for (const { pais, formato, locale, monedas } of CASOS) {
    it(`EX-19: el formateador muestra lo mismo que la web de hoy, para ${pais}: mil importes al azar`, () => {
      const rnd = azar(pais === "Chile" ? 20261212 : 20261211);
      let comparados = 0;
      let mitades = 0;
      for (let i = 0; i < 1000; i++) {
        const m = monedas[i % monedas.length] as Moneda;
        const texto = importeAlAzar(rnd, m.decimales);
        const web = new Intl.NumberFormat(locale, { style: "currency", currency: m.codigo }).format(
          texto as unknown as number,
        );
        // Un negativo que redondea a cero: la web le deja el signo, y no se compara.
        if (!/[1-9]/.test(web) && web.includes("-")) continue;
        const dinero = dineroDesdeTexto(m.codigo, texto);
        if (!dinero.ok) assert.fail(`${texto}: ${dinero.error}`);
        assert.strictEqual(
          formatearImporte(dinero.value, m, formato, "—"),
          web,
          `${texto} en ${m.codigo}`,
        );
        comparados++;
        // Una mitad justa: después del último decimal que se muestra, un 5 y ceros.
        const sobra = (texto.split(".")[1] ?? "").slice(m.decimales);
        if (sobra === "5".padEnd(4 - m.decimales, "0")) mitades++;
      }
      // Casi todos se comparan: solo salen los negativos que redondean a cero.
      assert.isAtLeast(comparados, 950, "se compararon muy pocos importes");
      assert.isAbove(mitades, 100, "el azar no probó las mitades");
    });
  }
});
