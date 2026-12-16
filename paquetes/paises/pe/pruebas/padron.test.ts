// RF-TAL-04: lo del Perú para leer el padrón de SUNAT (R9, T22; plan de R9,
// decisiones 7 y 8). Una línea del padrón reducido dice un RUC, su estado y su
// condición de domicilio; aquí se traduce a los 2 bits que guarda la base: no
// existe (0), activo y habido (1), activo y no habido (2) y de baja o no
// activo (3). Cerrado por defecto: solo «ACTIVO» y «HABIDO» publican.
//
// Las etiquetas son las que midió T21 en el archivo de verdad: el padrón las
// corta a 20 letras. Los RUC y nombres de estas pruebas son inventados.
import { describe, expect, it } from "vitest";
import {
  DIAS_DE_VIGENCIA_DEL_PADRON,
  ESTADOS_EN_PADRON,
  esEncabezadoDelPadron,
  esLineaRota,
  leerLineaDelPadron,
  PARAMETROS,
  rucEnPadron,
} from "../publico.ts";

const ENCABEZADO =
  "RUC|NOMBRE O RAZÓN SOCIAL|ESTADO DEL CONTRIBUYENTE|CONDICIÓN DE DOMICILIO|UBIGEO|TIPO DE VÍA|NOMBRE DE VÍA|CÓDIGO DE ZONA|TIPO DE ZONA|NÚMERO|INTERIOR|LOTE|DEPARTAMENTO|MANZANA|KILÓMETRO|";

function linea(ruc: string, estado: string, condicion: string, nombre = "EMPRESA INVENTADA SAC") {
  return `${ruc}|${nombre}|${estado}|${condicion}|150101|AV.|LOS PINOS|-|-|123|-|-|-|-|-|`;
}

// RUC inventados y válidos por su dígito, los mismos de las pruebas del Perú.
const RUC_20 = "20123456786";
const RUC_10 = "10123456781";

describe("RF-TAL-04: el estado en el padrón (2 bits)", () => {
  it("RF-TAL-04: activo y habido es el único que publica", () => {
    expect(leerLineaDelPadron(linea(RUC_20, "ACTIVO", "HABIDO"))).toEqual({
      tramo: "20",
      numero: 12345678,
      estado: ESTADOS_EN_PADRON.activoYHabido,
      conocido: true,
    });
  });

  it("RF-TAL-04: activo con cualquier otra condición queda como no habido", () => {
    for (const condicion of [
      "NO HABIDO",
      "NO APLICABLE",
      "NO HALLADO SE MUDO D",
      "NO HALLADO",
      "PENDIENTE",
      "POR VERIFICAR",
      "-",
      "",
      "CONDICION NUEVA QUE NADIE VIO",
    ])
      expect(leerLineaDelPadron(linea(RUC_20, "ACTIVO", condicion))?.estado, condicion).toBe(
        ESTADOS_EN_PADRON.noHabido,
      );
  });

  it("RF-TAL-04: de baja, suspendido y los demás estados conocidos quedan como de baja, aunque diga habido", () => {
    for (const estado of [
      "BAJA DE OFICIO",
      "BAJA DEFINITIVA",
      "BAJA PROVISIONAL",
      "BAJA PROV. POR OFICI",
      "BAJA NO ACTIV. SISEV",
      "BAJA MULT.INSCR. Y O",
      "SUSPENSION TEMPORAL",
      "NUM. INTERNO IDENTIF",
      "INHABILITADO-VENT.UN",
      "OTROS OBLIGADOS",
      "ANULACION - ERROR SU",
      "ANULACION - ACTO ILI",
      "ANUL.PROVI.-ACTO ILI",
      "PENDIENTE DE INI. DE",
    ])
      expect(leerLineaDelPadron(linea(RUC_20, estado, "HABIDO")), estado).toMatchObject({
        estado: ESTADOS_EN_PADRON.deBaja,
        conocido: true,
      });
  });

  it("RF-TAL-04: un estado que el paquete no conoce nunca publica y queda marcado para contarlo", () => {
    expect(leerLineaDelPadron(linea(RUC_20, "ESTADO QUE SUNAT INVENTE", "HABIDO"))).toMatchObject({
      estado: ESTADOS_EN_PADRON.deBaja,
      conocido: false,
    });
  });

  it("RF-TAL-04: un nombre con «|» corre las columnas y el estado se sigue leyendo en su lugar", () => {
    // Pasa de verdad: T21 encontró tres líneas así en el padrón de SUNAT.
    expect(
      leerLineaDelPadron(linea(RUC_20, "ACTIVO", "HABIDO", "ESTUDIO PEREZ | ASOCIADOS SAC")),
    ).toMatchObject({ estado: ESTADOS_EN_PADRON.activoYHabido, conocido: true });
  });

  it("RF-TAL-04: un «|» en la dirección no convierte un RUC activo y habido en uno de baja", () => {
    const conPalo = linea(RUC_20, "ACTIVO", "HABIDO").replace("LOS PINOS", "LOS|PINOS");
    expect(leerLineaDelPadron(conPalo)).toMatchObject({
      estado: ESTADOS_EN_PADRON.activoYHabido,
      conocido: true,
    });
  });

  it("RF-TAL-04: si las dos formas de leer se entienden, manda la que menos deja publicar", () => {
    const rara = linea(RUC_20, "BAJA DE OFICIO", "-", "EMPRESA|ACTIVO|HABIDO");
    expect(leerLineaDelPadron(rara)).toMatchObject({ estado: ESTADOS_EN_PADRON.deBaja });
  });

  it("RF-TAL-04: dos líneas pegadas no le dan a un RUC el estado del vecino", () => {
    const pegadas = linea(RUC_20, "BAJA DE OFICIO", "-") + linea(RUC_10, "ACTIVO", "HABIDO");
    expect(leerLineaDelPadron(pegadas)).toMatchObject({ estado: ESTADOS_EN_PADRON.deBaja });
  });

  it("RF-TAL-04: reconoce una línea dañada: partida, cortada o pegada a la siguiente", () => {
    const sana = linea(RUC_20, "ACTIVO", "HABIDO");
    for (const rota of [`${RUC_20}|EMPRESA `, "SAC|ACTIVO|HABIDO|150101|", sana + sana])
      expect(esLineaRota(rota), rota.slice(0, 30)).toBe(true);
    for (const entera of [
      sana,
      linea(RUC_20, "ACTIVO", "HABIDO", "A | B"),
      // Once cifras mal de dígito: no entra, pero la línea está entera.
      linea("20123456787", "ACTIVO", "HABIDO"),
      "",
    ])
      expect(esLineaRota(entera), entera.slice(0, 30)).toBe(false);
  });

  it("RF-TAL-04: el número y el tramo salen del RUC: el prefijo y sus ocho cifras, sin el dígito", () => {
    expect(leerLineaDelPadron(linea(RUC_10, "ACTIVO", "HABIDO"))).toMatchObject({
      tramo: "10",
      numero: 12345678,
    });
    expect(rucEnPadron(RUC_10)).toEqual({ tramo: "10", numero: 12345678 });
    expect(rucEnPadron("20000000001")).toEqual({ tramo: "20", numero: 0 });
  });

  it("RF-TAL-04: un RUC que no está bien escrito no entra: mal dígito, prefijo ajeno, o una línea cortada", () => {
    for (const mala of [
      linea("20123456787", "ACTIVO", "HABIDO"), // mal el dígito
      linea("00000000027", "ACTIVO", "HABIDO"), // prefijo que no está en el catálogo
      linea("2012345678", "ACTIVO", "HABIDO"), // diez cifras
      `${RUC_20}|EMPRESA|ACTIVO|HABIDO|`, // cortada
      "",
    ])
      expect(leerLineaDelPadron(mala), mala.slice(0, 30)).toBeNull();
    expect(rucEnPadron("20123456787")).toBeNull();
  });

  it("RF-TAL-04: reconoce su encabezado, para frenar un archivo con otro formato", () => {
    expect(esEncabezadoDelPadron(ENCABEZADO)).toBe(true);
    expect(esEncabezadoDelPadron(ENCABEZADO.replace("RUC|", "DNI|"))).toBe(false);
    expect(esEncabezadoDelPadron("RUC|ESTADO|CONDICION|")).toBe(false);
    expect(esEncabezadoDelPadron("<html>Acceso denegado</html>")).toBe(false);
    // Una columna de más: otro formato, no se adivina.
    expect(esEncabezadoDelPadron(`${ENCABEZADO}NUEVA|`)).toBe(false);
  });

  it("RF-TAL-04: los días que vale un padrón son un dato del país con fecha, 3 en el Perú", () => {
    const fila = PARAMETROS.find((p) => p.clave === "padron.dias_de_vigencia");
    expect(fila).toMatchObject({ tipo: "entero", valor: String(DIAS_DE_VIGENCIA_DEL_PADRON) });
    expect(DIAS_DE_VIGENCIA_DEL_PADRON).toBe(3);
    expect(fila?.normaFuente.trim()).not.toBe("");
  });
});
