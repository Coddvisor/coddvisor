// Lo que decide «Abra su negocio» sobre los rubros (entrar/rubros.js): la lista
// que toca con RUC o sin RUC, y la de siempre si el servicio es de antes; el
// rubro que sigue elegido al cambiar de lista; cuándo se ve «¿A qué se
// dedica?»; qué texto se manda, y cuándo es muy corto. Lo que permite cada rubro
// es un dato (pideDetalle), nunca su código.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LIMITES_DE_CONFIGURACION } from "#modulos/configuracion";

type Opcion = { respuesta: string; clave: string; pideDetalle: boolean };
type Listas = { conRuc: Opcion[]; sinRuc: Opcion[] };
type Modulo = {
  opcionesDe: (lista: unknown, familia: string, hayTexto: (clave: string) => boolean) => Opcion[];
  listasDeRubros: (opciones: { rubros: unknown; rubrosSinIdentificador: unknown }, hayTexto: (clave: string) => boolean) => Listas;
  rubrosQueTocan: (listas: Listas, sinRuc: boolean) => Opcion[];
  rubroQueSigue: (lista: readonly Opcion[], rubro: string) => string;
  seVeElDetalle: (lista: readonly Opcion[], rubro: string) => boolean;
  detalleQueSeManda: (lista: readonly Opcion[], rubro: string, escrito: string) => string | null;
  largoDe: (t: string) => number;
  detalleCorto: (escrito: string, minimo: number) => boolean;
};

// La ruta va en una variable: el módulo es JavaScript del navegador y aquí solo se llama.
const ruta = new URL("../entrar/rubros.js", import.meta.url).href;
const r = (await import(ruta)) as Modulo;

// Códigos inventados a propósito: ninguna decisión depende de cuál es cuál.
const CON_NOMBRE = new Set(["rubro.uno", "rubro.dos", "rubro.tres", "rubro.abierto"]);
const hayTexto = (clave: string): boolean => CON_NOMBRE.has(clave);
const opcion = (codigo: string, pideDetalle = false): Opcion => ({ respuesta: codigo, clave: `rubro.${codigo}`, pideDetalle });

/** Como las manda el servicio: con RUC, «uno», «dos» y «abierto»; sin RUC, «tres» y «abierto». */
const DEL_SERVICIO = {
  rubros: [{ codigo: "uno", pideDetalle: false }, { codigo: "dos", pideDetalle: false }, { codigo: "abierto", pideDetalle: true }],
  rubrosSinIdentificador: [{ codigo: "tres", pideDetalle: false }, { codigo: "abierto", pideDetalle: true }],
};
const LISTAS = r.listasDeRubros(DEL_SERVICIO, hayTexto);

describe("las opciones que llegan del servicio", () => {
  it("cada una con su clave y lo que permite; una sin nombre en el catálogo, o sin código, no se muestra", () => {
    const lista = [{ codigo: "uno", pideDetalle: true }, { codigo: "sin_nombre" }, { codigo: "" }, null, "dos", { codigo: "dos" }];
    assert.deepEqual(r.opcionesDe(lista, "rubro.", hayTexto), [opcion("uno", true), opcion("dos")]);
  });

  it("solo un sí que es true deja escribir: un servicio de antes no lo dice, y entonces no", () => {
    assert.deepEqual(r.opcionesDe([{ codigo: "uno" }, { codigo: "dos", pideDetalle: "true" }], "rubro.", hayTexto), [opcion("uno"), opcion("dos")]);
  });

  it("algo que no es una lista no trae opciones", () => {
    for (const nada of [undefined, null, "uno", { codigo: "uno" }]) assert.deepEqual(r.opcionesDe(nada, "rubro.", hayTexto), [], String(nada));
  });

  it("las dos listas, cada una en su orden; un servicio de antes manda solo la de siempre y sirve para las dos", () => {
    assert.deepEqual(LISTAS, { conRuc: [opcion("uno"), opcion("dos"), opcion("abierto", true)], sinRuc: [opcion("tres"), opcion("abierto", true)] });
    const deAntes = r.listasDeRubros({ rubros: DEL_SERVICIO.rubros, rubrosSinIdentificador: undefined }, hayTexto);
    assert.deepEqual(deAntes.sinRuc, deAntes.conRuc);
    assert.deepEqual(deAntes.conRuc, LISTAS.conRuc);
  });
});

describe("la lista que toca y el rubro elegido", () => {
  it("sin RUC, la de quien no lo tiene; con RUC, o sin contestar todavía, la de quien lo tiene", () => {
    assert.equal(r.rubrosQueTocan(LISTAS, true), LISTAS.sinRuc);
    assert.equal(r.rubrosQueTocan(LISTAS, false), LISTAS.conRuc);
  });

  it("al cambiar de lista, el elegido sigue si está en la nueva; si no, se elige otra vez", () => {
    assert.equal(r.rubroQueSigue(LISTAS.sinRuc, "abierto"), "abierto");
    assert.equal(r.rubroQueSigue(LISTAS.sinRuc, "uno"), "");
    assert.equal(r.rubroQueSigue(LISTAS.conRuc, "uno"), "uno");
    assert.equal(r.rubroQueSigue(LISTAS.conRuc, ""), "");
  });
});

describe("«¿A qué se dedica?»", () => {
  it("se ve solo con un rubro elegido de la lista que se muestra y que lo permite", () => {
    assert.equal(r.seVeElDetalle(LISTAS.conRuc, "abierto"), true);
    assert.equal(r.seVeElDetalle(LISTAS.conRuc, "uno"), false);
    assert.equal(r.seVeElDetalle(LISTAS.conRuc, ""), false);
    // Elegido con la otra lista: en esta no está.
    assert.equal(r.seVeElDetalle(LISTAS.sinRuc, "dos"), false);
    // Lo dice el dato: el mismo código, en una lista donde no lo permite, no lo muestra.
    assert.equal(r.seVeElDetalle([opcion("abierto")], "abierto"), false);
  });

  it("se manda lo escrito, tal cual, solo si el campo se ve y tiene algo más que espacios", () => {
    assert.equal(r.detalleQueSeManda(LISTAS.conRuc, "abierto", "  Lavandería  "), "  Lavandería  ");
    for (const escrito of ["", "   ", "　"]) assert.equal(r.detalleQueSeManda(LISTAS.conRuc, "abierto", escrito), null, JSON.stringify(escrito));
  });

  it("si escribió y después eligió un rubro que no lo permite, no se manda", () => {
    assert.equal(r.detalleQueSeManda(LISTAS.conRuc, "uno", "Lavandería"), null);
    assert.equal(r.detalleQueSeManda(LISTAS.sinRuc, "dos", "Lavandería"), null);
  });

  it("cuenta los caracteres como la base, y vacío no es corto: el texto es opcional", () => {
    const minimo = LIMITES_DE_CONFIGURACION.largoMinimoDelDetalleDelRubro;
    assert.equal(r.largoDe("🧺🧺"), 2);
    assert.equal(r.largoDe("á"), 1);
    assert.equal(r.detalleCorto("", minimo), false);
    assert.equal(r.detalleCorto("   ", minimo), false);
    assert.equal(r.detalleCorto(" x ", minimo), true);
    assert.equal(r.detalleCorto("🧺".repeat(minimo), minimo), false);
  });
});
