// ¿Qué librería de dinero? Compara números de JavaScript, decimal.js, big.js,
// bignumber.js, decimal.js-light y dinero.js 2 en casos de una tienda peruana,
// y mide cuánto pesa cada una en la app (minificada y en gzip, con esbuild).
import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import Decimal from "decimal.js";
import Big from "big.js";
import BigNumber from "bignumber.js";
import { dinero, allocate, toDecimal, add, multiply, transformScale, halfUp } from "dinero.js/bigint";
import { PEN } from "dinero.js/bigint/currencies";

const casos = {};

// 1. Sumas simples con números de JavaScript.
casos.suma_con_number = { "1.10 + 2.20": 1.1 + 2.2, "0.1 + 0.2": 0.1 + 0.2 };

// 2. Precio con IGV incluido: S/ 59.90 → base e IGV (tasa 18 %, redondeo a 2 decimales hacia arriba en el medio).
const total = 59.9;
const baseNumber = Math.round((total / 1.18) * 100) / 100;
casos.igv_incluido_59_90 = {
  number: { base: baseNumber, igv: total - baseNumber },
  "decimal.js": { base: new Decimal("59.90").div("1.18").toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toString() },
  "big.js": { base: new Big("59.90").div("1.18").round(2, Big.roundHalfUp).toString() },
  "bignumber.js": { base: new BigNumber("59.90").div("1.18").decimalPlaces(2, BigNumber.ROUND_HALF_UP).toString() },
};
{
  // dinero.js reparte el total en base e IGV en proporción 100 : 18, sin perder céntimos.
  const [b, i] = allocate(dinero({ amount: 5990n, currency: PEN }), [100n, 18n]);
  casos.igv_incluido_59_90["dinero.js"] = { base: toDecimal(b), igv: toDecimal(i) };
}

// 3. S/ 100.00 en tres cuotas.
casos.tres_cuotas_de_100 = {
  number: [100 / 3, 100 / 3, 100 / 3].map((x) => Math.round(x * 100) / 100),
  "dinero.js": allocate(dinero({ amount: 10000n, currency: PEN }), [1n, 1n, 1n]).map((d) => toDecimal(d)),
};
casos.tres_cuotas_de_100.suma_number = casos.tres_cuotas_de_100.number.reduce((a, b) => a + b, 0);

// 4. Detracción del 12 % sobre S/ 1,250.00 y el neto que se paga.
{
  const factura = dinero({ amount: 125000n, currency: PEN });
  const detraccion = transformScale(multiply(factura, { amount: 12n, scale: 2n }), 2n, halfUp);
  const [neto, det] = allocate(factura, [88n, 12n]);
  casos.detraccion_12_de_1250 = { detraccion: toDecimal(detraccion), reparto_neto: toDecimal(neto), reparto_detraccion: toDecimal(det), suma: toDecimal(add(neto, det)) };
}

// 5. Lo que pesa cada una dentro de la app (solo lo que se usa).
const usos = {
  "decimal.js": 'import D from "decimal.js"; console.log(new D("59.90").div("1.18").toDecimalPlaces(2, D.ROUND_HALF_UP).toString());',
  "decimal.js-light": 'import D from "decimal.js-light"; console.log(new D("59.90").div("1.18").toDecimalPlaces(2, D.ROUND_HALF_UP).toString());',
  "big.js": 'import B from "big.js"; console.log(new B("59.90").div("1.18").round(2, B.roundHalfUp).toString());',
  "bignumber.js": 'import B from "bignumber.js"; console.log(new B("59.90").div("1.18").decimalPlaces(2, B.ROUND_HALF_UP).toString());',
  "dinero.js (bigint)": 'import { dinero, allocate, toDecimal, add, multiply, transformScale, halfUp } from "dinero.js/bigint"; import { PEN } from "dinero.js/bigint/currencies"; const f = dinero({ amount: 125000n, currency: PEN }); console.log(allocate(f,[88n,12n]).map(toDecimal), toDecimal(transformScale(multiply(f,{amount:12n,scale:2n}),2n,halfUp)), toDecimal(add(f,f)));',
};
const pesos = {};
for (const [nombre, codigo] of Object.entries(usos)) {
  const r = await build({ stdin: { contents: codigo, resolveDir: fileURLToPath(new URL(".", import.meta.url)), loader: "js" }, bundle: true, minify: true, format: "esm", write: false, logLevel: "silent" });
  const b = Buffer.from(r.outputFiles[0].contents);
  pesos[nombre] = { minificado_kib: +(b.length / 1024).toFixed(1), gzip_kib: +(gzipSync(b, { level: 9 }).length / 1024).toFixed(1) };
}

const salida = { fecha: new Date().toISOString(), versiones: { "decimal.js": "10.6.0", "decimal.js-light": "2.5.1", "big.js": "7.0.1", "bignumber.js": "11.1.5", "dinero.js": "2.0.2" }, casos, pesos };
console.log(JSON.stringify(salida, null, 2));
writeFileSync(fileURLToPath(new URL("../resultados/dinero.json", import.meta.url)), JSON.stringify(salida, null, 2));
