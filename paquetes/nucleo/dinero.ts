import { type Decimales, esCodigoDeMoneda, exigirMoneda, type Moneda } from "./moneda.ts";
import { err, ok, type Result } from "./result.ts";

/**
 * Dinero exacto: un entero en diezmilésimas y su moneda. Es el espejo de la columna
 * nucleo.importe, que es numeric(20,4).
 *
 * Por qué un entero: con decimales de punto flotante, 0.1 + 0.2 no da 0.3, y una
 * caja que suma mil ventas termina descuadrada por céntimos que nadie explica.
 *
 * Por qué diezmilésimas y no céntimos: no existe una sola unidad menor (hay monedas
 * sin decimales y con tres). Con la escala de la base, leer un monto no depende de
 * ningún catálogo, y un cambio del catálogo no cambia lo que vale un hecho guardado.
 *
 * Por qué el entero no se ve en el tipo: así `+`, `-`, `*` o { e4 } sobre un Dinero
 * no compilan, y toda cuenta pasa por aquí, que es donde se revisa que las monedas
 * sean la misma. `<`, `===`, Number() y `${}` sí compilan, porque el tipo no los
 * puede frenar: comparan o convierten el objeto, no el monto, y no lanzan (`a < b`
 * da siempre false). Tampoco frena Object.assign ni Object.defineProperty, que
 * devuelven el mismo tipo: con ellos se arma o se cambia un Dinero sin cast, y
 * leer() lo acepta como acepta una copia. Y Object.keys, Object.values u
 * Object.entries muestran el entero en ejecución. Todo eso lo frenará la guardia
 * de la plata (PL-01), que el monorepo todavía no tiene.
 *
 * Cobrar y guardar no redondean: lo que no se puede decir exacto es un error con
 * nombre. Mostrar sí redondea, y solo mostrar: partesParaMostrar lleva el monto a
 * los decimales de su moneda, con enteros y con un modo de la lista cerrada que
 * dice el país (MODOS_DE_REDONDEO). El modo es un dato a la vista, no un redondeo
 * escondido, y lo guardado no cambia. Las filas de una tabla se redondean juntas,
 * para que sumen el total que se ve (repartirParaMostrar). Repartir trabaja en la unidad de la moneda y
 * no pierde ni crea nada. Multiplicar por una fracción dice en su nombre hacia dónde
 * redondea (fraccionHaciaArriba). Multiplicar por una cantidad y aplicar una tasa
 * llegan con su primer uso, con el modo de redondeo siempre a la vista.
 */
class MarcaDinero {
  // biome-ignore lint/correctness/noUnusedPrivateClassMembers: es la marca del tipo; nadie la lee.
  private readonly marcaDinero = "Dinero";
}
// Una interfaz y no un tipo: así Object.values(d) no dice que todo es string.
export interface Dinero extends MarcaDinero {
  readonly moneda: string;
}

/** Lo que de verdad hay adentro. Solo este archivo lo lee. */
interface Interno {
  readonly moneda: string;
  readonly e4: bigint;
}

export type ErrorDinero =
  | "moneda_invalida"
  | "formato_invalido"
  | "fuera_de_rango"
  | "fraccion_no_representable"
  | "monedas_distintas"
  | "pesos_invalidos"
  | "fraccion_invalida"
  | "total_no_sale_de_las_filas";

/**
 * Decimales de nucleo.importe. La prueba que exige que coincida con la base llega
 * con paquetes/base (RNF-INT-03, segundo caso).
 */
export const ESCALA_DE_LA_BASE = 4;
const UNIDAD = BigInt("1".padEnd(ESCALA_DE_LA_BASE + 1, "0"));

/** Cabe en numeric(20,4), en un bigint de PostgreSQL y en un INTEGER de SQLite. */
const E4_MAXIMO = BigInt(2) ** BigInt(63) - BigInt(1);

const TEXTO_EXACTO = /^(-?)(0|[1-9][0-9]{0,19})\.([0-9]{4})$/;
const DE_LA_BASE = /^(-?)([0-9]{1,40})(?:\.([0-9]{1,40}))?$/;

const SIGNO_MENOS = "-";

function construir(moneda: string, e4: bigint): Result<Dinero, "fuera_de_rango"> {
  if (e4 > E4_MAXIMO || e4 < -E4_MAXIMO) return err("fuera_de_rango");
  const interno: Interno = Object.freeze({ moneda, e4 });
  return ok(interno as unknown as Dinero);
}

/**
 * Todo lo que recibe un Dinero pasa por aquí. Acepta una copia (structuredClone),
 * pero no un monto fuera del tope. Un error de quien programa se lanza.
 */
function leer(d: Dinero): Interno {
  if (typeof d !== "object" || d === null) throw new TypeError("No es un Dinero.");
  // Cada campo se lee una sola vez: lo que se revisa es lo que se usa.
  const { moneda, e4 } = d as unknown as Interno;
  if (typeof e4 !== "bigint" || !esCodigoDeMoneda(moneda) || e4 > E4_MAXIMO || e4 < -E4_MAXIMO) {
    throw new TypeError("No es un Dinero.");
  }
  return { moneda, e4 };
}

function aE4(signo: string, enteros: string, fraccion: string): bigint {
  const absoluto = BigInt(enteros) * UNIDAD + BigInt(fraccion.padEnd(ESCALA_DE_LA_BASE, "0"));
  return signo === SIGNO_MENOS ? -absoluto : absoluto;
}

export function cero(moneda: Moneda): Dinero {
  const r = construir(exigirMoneda(moneda).codigo, BigInt(0));
  if (!r.ok) throw new TypeError("El cero siempre cabe.");
  return r.value;
}

/**
 * Lo que escribió una persona: «7.50», «1500». Con punto, sin separador de miles, sin
 * ceros de más a la izquierda, y con no más decimales que los de su moneda.
 */
export function dineroDesdePantalla(
  moneda: Moneda,
  texto: string,
): Result<Dinero, "formato_invalido" | "fraccion_no_representable" | "fuera_de_rango"> {
  const { codigo, decimales } = exigirMoneda(moneda);
  const partes =
    typeof texto === "string" ? /^(-?)(0|[1-9][0-9]{0,19})(?:\.([0-9]{1,20}))?$/.exec(texto) : null;
  if (!partes) return err("formato_invalido");
  const [, signo = "", enteros = "", fraccion = ""] = partes;
  if (fraccion.length > decimales) return err("fraccion_no_representable");
  if (signo !== "" && !/[1-9]/.test(enteros + fraccion)) return err("formato_invalido");
  return construir(codigo, aE4(signo, enteros, fraccion));
}

/** El texto exacto: «7.5000». Uno solo por monto: rechaza «7.5», «7.50», «07.5000», «1e2» y «-0.0000». */
export function dineroDesdeTexto(
  moneda: string,
  texto: string,
): Result<Dinero, "moneda_invalida" | "formato_invalido" | "fuera_de_rango"> {
  if (!esCodigoDeMoneda(moneda)) return err("moneda_invalida");
  const partes = typeof texto === "string" ? TEXTO_EXACTO.exec(texto) : null;
  if (!partes) return err("formato_invalido");
  const [, signo = "", enteros = "", fraccion = ""] = partes;
  if (signo !== "" && !/[1-9]/.test(enteros + fraccion)) return err("formato_invalido");
  return construir(moneda, aE4(signo, enteros, fraccion));
}

/**
 * Lo que la base entrega como texto: «7.5000», «7.50» tras un round(), «15.0000000000»
 * tras una multiplicación, «5350». Es tolerante porque la base escribe de varias
 * formas, y exacto porque nunca redondea.
 *
 * Un importe sale de la base siempre como texto, nunca dentro de una lista ni de un
 * JSON: ahí los conectores lo convierten a punto flotante.
 */
export function dineroDesdeBase(
  moneda: string,
  texto: string,
): Result<
  Dinero,
  "moneda_invalida" | "formato_invalido" | "fraccion_no_representable" | "fuera_de_rango"
> {
  if (!esCodigoDeMoneda(moneda)) return err("moneda_invalida");
  const partes = typeof texto === "string" ? DE_LA_BASE.exec(texto) : null;
  if (!partes) return err("formato_invalido");
  const [, signo = "", enteros = "", fraccion = ""] = partes;
  if (/[1-9]/.test(fraccion.slice(ESCALA_DE_LA_BASE))) return err("fraccion_no_representable");
  return construir(moneda, aE4(signo, enteros, fraccion.slice(0, ESCALA_DE_LA_BASE)));
}

// Trabajan sobre el entero ya leído: quien llama lee el Dinero una sola vez y
// usa lo mismo que revisó.

function textoDeE4(e4: bigint): string {
  const negativo = e4 < BigInt(0);
  const cifras = (negativo ? -e4 : e4).toString().padStart(ESCALA_DE_LA_BASE + 1, "0");
  return `${negativo ? SIGNO_MENOS : ""}${cifras.slice(0, -ESCALA_DE_LA_BASE)}.${cifras.slice(-ESCALA_DE_LA_BASE)}`;
}

function decimalesDeTexto(texto: string): Decimales {
  return texto.slice(-ESCALA_DE_LA_BASE).replace(/0+$/, "").length as Decimales;
}

/** El único texto exacto de un monto: el del sobre y el de una columna nucleo.importe. */
export function dineroATexto(d: Dinero): string {
  return textoDeE4(leer(d).e4);
}

/**
 * Lo que se cobra o se muestra: «7.50», «1500». Si el monto tiene una fracción más
 * chica que la unidad de su moneda, es un error con nombre y no un redondeo.
 */
export function dineroEnSuMoneda(
  d: Dinero,
  moneda: Moneda,
): Result<string, "monedas_distintas" | "fraccion_no_representable"> {
  const { codigo, decimales } = exigirMoneda(moneda);
  const { moneda: suya, e4 } = leer(d);
  if (suya !== codigo) return err("monedas_distintas");
  const texto = textoDeE4(e4);
  if (decimalesDeTexto(texto) > decimales) return err("fraccion_no_representable");
  const sobran = ESCALA_DE_LA_BASE - decimales + (decimales === 0 ? 1 : 0); // sin decimales tampoco va el punto
  return ok(texto.slice(0, texto.length - sobran));
}

/** Cuántos decimales usa de verdad: 7.5000 usa uno; 7.4750 usa tres. */
export function decimalesUsados(d: Dinero): Decimales {
  return decimalesDeTexto(dineroATexto(d));
}

function operar(
  a: Dinero,
  b: Dinero,
  cuenta: (x: bigint, y: bigint) => bigint,
): Result<Dinero, "monedas_distintas" | "fuera_de_rango"> {
  const x = leer(a);
  const y = leer(b);
  return x.moneda === y.moneda ? construir(x.moneda, cuenta(x.e4, y.e4)) : err("monedas_distintas");
}

export function sumar(
  a: Dinero,
  b: Dinero,
): Result<Dinero, "monedas_distintas" | "fuera_de_rango"> {
  return operar(a, b, (x, y) => x + y);
}

export function restar(
  a: Dinero,
  b: Dinero,
): Result<Dinero, "monedas_distintas" | "fuera_de_rango"> {
  return operar(a, b, (x, y) => x - y);
}

/** -1 si a es menor, 0 si son iguales, 1 si a es mayor. */
export function comparar(a: Dinero, b: Dinero): Result<-1 | 0 | 1, "monedas_distintas"> {
  const x = leer(a);
  const y = leer(b);
  if (x.moneda !== y.moneda) return err("monedas_distintas");
  return ok(x.e4 < y.e4 ? -1 : x.e4 > y.e4 ? 1 : 0);
}

export function esIgual(a: Dinero, b: Dinero): boolean {
  const x = leer(a);
  const y = leer(b);
  return x.moneda === y.moneda && x.e4 === y.e4;
}

export function esNegativo(d: Dinero): boolean {
  return leer(d).e4 < BigInt(0);
}

/**
 * Suma una lista entera de una sola moneda. Revisa el tope una vez, al final: lo
 * que importa es que el total quepa en nucleo.importe. Sin nada, da cero.
 */
export function sumarTodos(
  moneda: Moneda,
  lista: readonly Dinero[],
): Result<Dinero, "monedas_distintas" | "fuera_de_rango"> {
  const { codigo } = exigirMoneda(moneda);
  let total = BigInt(0);
  for (const d of lista) {
    const i = leer(d);
    if (i.moneda !== codigo) return err("monedas_distintas");
    total += i.e4;
  }
  return construir(codigo, total);
}

/**
 * Reparte un monto en partes proporcionales a sus pesos (cuotas, un pago
 * dividido). Trabaja en la unidad de la moneda: las partes suman el total exacto
 * y cada una se puede cobrar. Lo que no alcanza para una unidad entera se da a
 * las partes que más se acercaban a recibirla, y entre iguales, a la primera:
 * cien soles en tres son 33.34, 33.33 y 33.33.
 *
 * No sirve para separar un impuesto: ahí manda el redondeo que pide la ley, no
 * un reparto (skill dinero-y-leyes).
 */
export function repartir(
  total: Dinero,
  pesos: readonly bigint[],
  moneda: Moneda,
): Result<
  readonly Dinero[],
  "monedas_distintas" | "fraccion_no_representable" | "pesos_invalidos"
> {
  const { codigo, decimales } = exigirMoneda(moneda);
  const { moneda: suya, e4 } = leer(total);
  if (suya !== codigo) return err("monedas_distintas");
  // Una copia: un hueco del arreglo llega como undefined y no pasa la revisión,
  // y nadie puede cambiar los pesos mientras se reparte.
  const lista = Array.isArray(pesos) ? Array.from(pesos) : [];
  if (!Array.isArray(pesos) || lista.some((p) => typeof p !== "bigint")) {
    throw new TypeError("Los pesos de un reparto son enteros exactos (bigint).");
  }
  const nada = BigInt(0);
  const suma = lista.reduce((a, b) => a + b, nada);
  if (lista.length === 0 || lista.some((p) => p < nada) || suma === nada)
    return err("pesos_invalidos");

  // La unidad de la moneda, en diezmilésimas: un céntimo son 100.
  const unidad = BigInt(10) ** BigInt(ESCALA_DE_LA_BASE - decimales);
  if (e4 % unidad !== nada) return err("fraccion_no_representable");
  const negativo = e4 < nada;
  const unidades = (negativo ? -e4 : e4) / unidad;

  const partes = lista.map((p) => (unidades * p) / suma);
  const restos = lista.map((p, i) => ({ i, resto: (unidades * p) % suma }));
  let sobran = unidades - partes.reduce((a, b) => a + b, nada);
  restos.sort((a, b) => (a.resto === b.resto ? a.i - b.i : a.resto > b.resto ? -1 : 1));
  for (const { i } of restos) {
    if (sobran === nada) break;
    partes[i] = (partes[i] ?? nada) + BigInt(1);
    sobran -= BigInt(1);
  }

  const resultado: Dinero[] = [];
  for (const p of partes) {
    // Cada parte es menor o igual que el total en valor absoluto: siempre cabe.
    const r = construir(codigo, (negativo ? -p : p) * unidad);
    if (!r.ok) throw new TypeError("Una parte de un reparto siempre cabe.");
    resultado.push(r.value);
  }
  return ok(Object.freeze(resultado));
}

/**
 * Un monto por una fracción exacta, en la unidad de su moneda y redondeado hacia
 * arriba: lo menos que se puede pagar sin quedar debajo del resultado exacto. La
 * treintava parte de S/ 1,230 son S/ 41; un tercio de S/ 1 son S/ 0.34.
 *
 * Es para un mínimo (un sueldo, una cuota mínima). No sirve para un impuesto ni
 * para repartir: ahí mandan el redondeo de la ley y `repartir`.
 */
export function fraccionHaciaArriba(
  d: Dinero,
  numerador: bigint,
  denominador: bigint,
  moneda: Moneda,
): Result<Dinero, "monedas_distintas" | "fraccion_invalida" | "fuera_de_rango"> {
  const { codigo, decimales } = exigirMoneda(moneda);
  const { moneda: suya, e4 } = leer(d);
  if (suya !== codigo) return err("monedas_distintas");
  if (typeof numerador !== "bigint" || typeof denominador !== "bigint") {
    throw new TypeError("Una fracción son dos enteros exactos (bigint).");
  }
  const nada = BigInt(0);
  if (numerador < nada || denominador <= nada) return err("fraccion_invalida");
  const unidad = BigInt(10) ** BigInt(ESCALA_DE_LA_BASE - decimales);
  const arriba = e4 * numerador;
  const abajo = denominador * unidad;
  // La división de enteros corta hacia el cero: solo un positivo con resto sube una unidad.
  const unidades = arriba / abajo + (arriba % abajo > nada ? BigInt(1) : nada);
  return construir(codigo, unidades * unidad);
}

/**
 * Los modos de redondeo para mostrar un importe, una lista cerrada. Cuál usa cada
 * país es un dato de su formato; el negocio no lo cambia.
 * - «mitad-lejos-del-cero»: 1.005 se ve 1.01 y -1.005, -1.01.
 * - «mitad-hacia-arriba»: 1.005 se ve 1.01 y -1.005, -1.00.
 * - «mitad-al-par»: la mitad va al dígito par: 1.005 se ve 1.00 y 1.015, 1.02.
 */
export const MODOS_DE_REDONDEO = Object.freeze([
  "mitad-lejos-del-cero",
  "mitad-hacia-arriba",
  "mitad-al-par",
] as const);
export type ModoDeRedondeo = (typeof MODOS_DE_REDONDEO)[number];

/** Un importe listo para escribirse: sin signo en las cifras, y sin separadores. */
export interface PartesParaMostrar {
  /** Si lleva signo: un negativo que redondea a cero no lo lleva. */
  readonly negativo: boolean;
  /** Las cifras enteras, sin separador de miles: «1234567». */
  readonly enteros: string;
  /** Las cifras de la fracción, tantas como los decimales de la moneda: «50», o «». */
  readonly fraccion: string;
}

/**
 * Las partes de un importe para mostrarlo, redondeadas a los decimales de su
 * moneda con el modo del país. Solo para mostrar: lo que se cobra o se guarda
 * sigue siendo exacto (dineroEnSuMoneda, dineroATexto).
 */
export function partesParaMostrar(
  d: Dinero,
  moneda: Moneda,
  modo: ModoDeRedondeo,
): Result<PartesParaMostrar, "monedas_distintas"> {
  if (!MODOS_DE_REDONDEO.includes(modo)) {
    throw new TypeError("No es un modo de redondeo de la lista.");
  }
  const { codigo, decimales } = exigirMoneda(moneda);
  const { moneda: suya, e4 } = leer(d);
  if (suya !== codigo) return err("monedas_distintas");
  const nada = BigInt(0);
  const unidad = BigInt(10) ** BigInt(ESCALA_DE_LA_BASE - decimales);
  const unidades = redondearAUnidades(e4, unidad, modo);
  // Un negativo que redondea a cero ya no es negativo.
  const negativo = unidades < nada;
  const cifras = (negativo ? -unidades : unidades).toString().padStart(decimales + 1, "0");
  return ok(
    Object.freeze({
      negativo,
      enteros: decimales === 0 ? cifras : cifras.slice(0, -decimales),
      fraccion: decimales === 0 ? "" : cifras.slice(-decimales),
    }),
  );
}

/**
 * Un entero en diezmilésimas llevado a unidades enteras de su moneda, con un modo
 * de la lista. Devuelve las unidades con su signo: 1.0050 en céntimos da 101, y
 * -1.0050, -101 lejos del cero y -100 hacia arriba.
 */
function redondearAUnidades(e4: bigint, unidad: bigint, modo: ModoDeRedondeo): bigint {
  const uno = BigInt(1);
  const dos = BigInt(2);
  const negativo = e4 < BigInt(0);
  const absoluto = negativo ? -e4 : e4;
  let unidades = absoluto / unidad;
  // Comparar el doble del resto con la unidad dice si pasa la mitad, sin dividir.
  const doble = (absoluto % unidad) * dos;
  if (doble > unidad) {
    unidades += uno;
  } else if (doble === unidad) {
    const sube =
      modo === "mitad-lejos-del-cero" ||
      (modo === "mitad-hacia-arriba" && !negativo) ||
      (modo === "mitad-al-par" && unidades % dos === uno);
    if (sube) unidades += uno;
  }
  return negativo ? -unidades : unidades;
}

/** Una fila de una tabla, para repartirla al mostrarla: su importe exacto y si está anulada. */
export interface FilaParaRepartir {
  readonly importe: Dinero;
  /** Lo anulado se ve con su propio redondeo, y el total no lo cuenta. */
  readonly anulada?: boolean;
}

/** Lo que se ve de una tabla con total. Cada importe ya está en la unidad de su moneda. */
export interface RepartoParaMostrar {
  /** Una por fila, en el mismo orden. */
  readonly filas: readonly Dinero[];
  readonly total: Dinero;
}

/**
 * Las filas de una tabla, redondeadas para mostrarse de modo que sumen el total
 * que se ve: un lote de S/ 100.00 en tres prendas se ve 33.34 + 33.33 + 33.33,
 * nunca 99.99. Solo para mostrar: lo guardado no cambia.
 *
 * Cada fila se redondea con el modo del país. Si así no suman el total
 * redondeado, la unidad que falta va a la fila que más cerca estaba de recibirla
 * (y la que sobra sale de la que más había subido), y entre iguales, a la primera,
 * como en `repartir`. Una fila se ve siempre como su importe redondeado hacia
 * arriba o hacia abajo: nunca se aleja una unidad entera, y la que ya es exacta
 * se ve como es.
 *
 * El total es la suma exacta de las filas que cuentan. Si no lo es, vuelve
 * `total_no_sale_de_las_filas`: una tabla que no cuadra se dice, no se acomoda.
 * Lo anulado lleva su propio redondeo y el total no lo cuenta.
 *
 * Cada fila vuelve como un Dinero. En el borde del rango, un importe que al
 * redondearse hacia arriba ya no cabe vuelve como `fuera_de_rango`, nunca como
 * otra cifra.
 */
export function repartirParaMostrar(
  filas: readonly FilaParaRepartir[],
  total: Dinero,
  moneda: Moneda,
  modo: ModoDeRedondeo,
): Result<
  RepartoParaMostrar,
  "monedas_distintas" | "total_no_sale_de_las_filas" | "fuera_de_rango"
> {
  if (!MODOS_DE_REDONDEO.includes(modo)) {
    throw new TypeError("No es un modo de redondeo de la lista.");
  }
  const { codigo, decimales } = exigirMoneda(moneda);
  const { moneda: delTotal, e4: totalExacto } = leer(total);
  if (!Array.isArray(filas)) throw new TypeError("Las filas de un reparto son una lista.");
  // Una copia, y cada fila se lee una sola vez: lo que se revisa es lo que se usa.
  // Un hueco del arreglo llega como undefined y no pasa la revisión.
  const leidas = Array.from(filas, (fila: FilaParaRepartir) => {
    if (typeof fila !== "object" || fila === null) throw new TypeError("No es una fila.");
    const { importe, anulada = false } = fila;
    if (typeof anulada !== "boolean") throw new TypeError("«anulada» es sí o no.");
    return { ...leer(importe), anulada };
  });
  if (delTotal !== codigo || leidas.some((fila) => fila.moneda !== codigo)) {
    return err("monedas_distintas");
  }

  const nada = BigInt(0);
  const uno = BigInt(1);
  const unidad = BigInt(10) ** BigInt(ESCALA_DE_LA_BASE - decimales);
  const exacto = leidas.reduce((suma, fila) => (fila.anulada ? suma : suma + fila.e4), nada);
  if (exacto !== totalExacto) return err("total_no_sale_de_las_filas");

  // Cada fila, con su propio redondeo, en unidades de la moneda.
  const vistas = leidas.map((fila) => redondearAUnidades(fila.e4, unidad, modo));
  const totalVisto = redondearAUnidades(totalExacto, unidad, modo);
  let falta =
    totalVisto -
    leidas.reduce((suma, fila, i) => (fila.anulada ? suma : suma + (vistas[i] ?? nada)), nada);
  if (falta !== nada) {
    const paso = falta > nada ? uno : -uno;
    // Solo se mueve, y un solo paso, la fila que quedó del otro lado de su importe:
    // así se ve como su otro redondeo y no se aleja una unidad entera. La que más
    // lejos quedó va primero.
    const candidatas = leidas
      .map((fila, i) => ({
        i,
        cuenta: !fila.anulada,
        resto: (fila.e4 - (vistas[i] ?? nada) * unidad) * paso,
      }))
      .filter((candidata) => candidata.cuenta && candidata.resto > nada)
      .sort((a, b) => (a.resto === b.resto ? a.i - b.i : a.resto > b.resto ? -1 : 1));
    for (const { i } of candidatas) {
      if (falta === nada) break;
      vistas[i] = (vistas[i] ?? nada) + paso;
      falta -= paso;
    }
    // Cada redondeo se aleja a lo más media unidad, y el del total también: las
    // filas que quedaron del otro lado siempre alcanzan.
    if (falta !== nada) throw new TypeError("La suma exacta de unas filas siempre se reparte.");
  }

  const resultado: Dinero[] = [];
  for (const unidades of vistas) {
    const r = construir(codigo, unidades * unidad);
    if (!r.ok) return r;
    resultado.push(r.value);
  }
  const elTotal = construir(codigo, totalVisto * unidad);
  if (!elTotal.ok) return elTotal;
  return ok(Object.freeze({ filas: Object.freeze(resultado), total: elTotal.value }));
}
