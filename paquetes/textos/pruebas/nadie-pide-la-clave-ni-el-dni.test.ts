// RNF-SEG-07: Talento nunca pide la clave del negocio (en el Perú, la Clave
// SOL), una foto del DNI ni una selfie: es justo lo que piden los estafadores.
// Esta prueba recorre los textos que lee la persona en Talento: los de Talento
// y los de identidad, con los que el servidor de Talento responde sus errores y
// su entrada (app.ts, rutasDeIdentidad). Falla si una frase lo pide. Hoy Talento no pide ninguna
// prueba de que quien publica maneje el negocio; el día que la pida (la Ficha
// RUC, que el negocio baja con su clave y que Talento revisa en el servidor),
// llegará con su propio requerimiento y esta prueba se ajustará a la vista.
import { assert, describe, it } from "vitest";
import { todas } from "../pruebas.ts";

/** Sin tildes y en minúsculas: «Selfie» y «CLAVE SOL» se leen igual que «selfie» y «clave sol». */
const llano = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * Lo que un texto no puede decir: la clave de SUNAT o del negocio, el DNI u
 * otro documento de identidad (en ninguna forma: pedirlo, subirlo o
 * fotografiarlo), y una selfie o la cara de la persona.
 */
const LO_QUE_NO_SE_PIDE: { que: string; patron: RegExp }[] = [
  {
    que: "la clave SOL",
    patron:
      /\b(clave|contrasena)\s+sol\b|\busuario\s+((y|o)\s+(clave|contrasena)\s+)?sol\b|\bclave\s+sunat\b/,
  },
  {
    // La clave, la contraseña o las credenciales, cerca de SUNAT o del
    // negocio: «clave de SUNAT», «contraseña SOL de su negocio».
    que: "la clave del negocio",
    patron: /\b(claves?|contrasenas?|credenciales?)\b.{0,40}\b(sol|sunat|negocio|empresa|ruc)\b/,
  },
  {
    // El DNI con o sin puntos, el carné como documento (sin tilde se escribe
    // igual que la carne de la cocina: por eso va con lo que lo rodea) y la
    // foto de cualquier documento.
    que: "el DNI o un documento de identidad",
    patron:
      /\bd\.?\s?n\.?\s?i\b|\bdocumento\s+de\s+identidad\b|\bcarne\s+(de\s+)?(extranjeria|identidad)\b|\bpasaporte\b|\b(fotos?|imagen|copia|escaneo)\s+(de|del|con)\s+(su|sus|el|la|tu)?\s*(documentos?|carne|cedula)\b/,
  },
  {
    que: "una selfie o la cara",
    patron:
      /\bselfie\b|\bautofoto\b|\bfoto\s+(de\s+)?(su\s+)?(rostro|cara)\b|\breconocimiento\s+facial\b|\bbiometri/,
  },
];

/** Lo que dice un texto que no debería decir, con la frase de cada caso. */
function loQuePide(texto: string): string[] {
  const t = llano(texto);
  return LO_QUE_NO_SE_PIDE.filter((r) => r.patron.test(t)).map((r) => r.que);
}

/**
 * Las únicas frases que nombran el DNI: lo hacen para decir lo contrario, que
 * la persona no lo comparta, que el negocio no lo pida, que su CV no lo lleva o
 * quién lo ve.
 * Cada una dice lo que no puede cambiar, para que la excepción no valga para
 * otra frase que la reemplace.
 */
const ADVERTENCIAS_DEL_DNI: Record<string, RegExp> = {
  "talento.conversacion.aviso_datos": /^No comparta su DNI/,
  "talento.conversacion.aviso_datos_negocio": /^No pida el DNI/,
  // El RUC de una persona natural lleva su DNI: lo dice para contar quién lo ve, no para pedirlo (RF-TAL-54).
  "talento.negocio.ruc.lleva_dni": /^Este número lleva el DNI de una persona: lo ve solo quien/,
  "talento.cv.consejo": /No ponga salud, religión ni su DNI\.$/,
  "talento.cv.inicio.no_lleva": /^No lleva foto, edad ni DNI/,
  "talento.cv.listo.ayuda": /sin foto, edad ni DNI\./,
};

describe("RNF-SEG-07: Talento no pide la clave del negocio ni el DNI para probar quién publica", () => {
  const deTalento = Object.entries(todas()).filter(
    ([clave]) => clave.startsWith("talento.") || clave.startsWith("identidad."),
  );

  it("RNF-SEG-07: ningún texto que lee la persona en Talento (talento.* e identidad.*) pide la clave del negocio, una foto del DNI ni una selfie", () => {
    // Hay mucho que revisar: si un cambio de nombres dejara esto vacío, no revisaría nada.
    assert.isAbove(deTalento.length, 400);
    assert.isTrue(
      deTalento.some(([clave]) => clave.startsWith("identidad.")),
      "los textos de identidad también los lee la persona en Talento",
    );
    const piden = deTalento
      .filter(([clave]) => !(clave in ADVERTENCIAS_DEL_DNI))
      .map(([clave, frase]) => ({ clave, pide: loQuePide(frase) }))
      .filter((f) => f.pide.length > 0);
    assert.deepStrictEqual(piden, []);
  });

  it("RNF-SEG-07: lo único que nombra el DNI es la advertencia de que nadie lo comparta ni lo pida", () => {
    const catalogo = todas();
    for (const [clave, dice] of Object.entries(ADVERTENCIAS_DEL_DNI)) {
      const frase = catalogo[clave];
      assert.isDefined(frase, `${clave} ya no existe: quite su excepción`);
      assert.match(frase ?? "", dice, clave);
      assert.deepStrictEqual(loQuePide(frase ?? ""), ["el DNI o un documento de identidad"], clave);
    }
    // Y ninguna otra frase que lee la persona en Talento lo nombra.
    const otras = deTalento.filter(
      ([clave, frase]) => !(clave in ADVERTENCIAS_DEL_DNI) && /\bdni\b/.test(llano(frase)),
    );
    assert.deepStrictEqual(otras, []);
  });

  it("RNF-SEG-07: control: el detector ve lo que un estafador pediría, con tildes, mayúsculas y otras palabras", () => {
    const pedidos = [
      ["Escriba su Clave SOL para verificar su negocio", "la clave SOL"],
      ["Ingrese su usuario SOL", "la clave SOL"],
      ["Ingrese la clave de su negocio en SUNAT", "la clave del negocio"],
      ["Comparta las credenciales de SUNAT del negocio", "la clave del negocio"],
      ["Suba una foto de su DNI por los dos lados", "el DNI o un documento de identidad"],
      ["Adjunte su documento de identidad", "el DNI o un documento de identidad"],
      ["Tómese una SELFIE sosteniendo su documento", "una selfie o la cara"],
      ["Le pediremos una foto de su rostro", "una selfie o la cara"],
      ["Verificamos con reconocimiento facial", "una selfie o la cara"],
      // Las formas en que un estafador lo pide de verdad, que el detector no
      // veía (revisión de privacidad): «de SUNAT» separado, «contraseña»,
      // «D.N.I.» con puntos, el carné solo y la foto del documento.
      ["Ingrese su clave de SUNAT", "la clave del negocio"],
      ["Escriba la contraseña SOL de su negocio", "la clave del negocio"],
      ["Comparta su usuario y clave de SUNAT", "la clave del negocio"],
      ["Escriba su usuario y contraseña de SUNAT Operaciones en Línea", "la clave del negocio"],
      ["Ingrese su usuario y contraseña SOL", "la clave SOL"],
      ["Suba una foto de su D.N.I.", "el DNI o un documento de identidad"],
      ["Suba una foto de su carné", "el DNI o un documento de identidad"],
      ["Suba una foto de su documento por ambos lados", "el DNI o un documento de identidad"],
      ["Tómese una foto con su documento en la mano", "el DNI o un documento de identidad"],
    ] as const;
    for (const [frase, que] of pedidos) assert.include(loQuePide(frase), que, frase);
    // Y no se asusta de lo que no pide nada, ni de lo que advierte sobre ello.
    for (const frase of [
      "Use su cuenta de Google, la misma de su Gmail o de su celular.",
      "Agregue esta clave en su app de códigos y escriba el primer código que le muestre.",
      "Su RUC está activo y habido.",
      "Use su cuenta de Google, la misma de su Gmail o de su celular. No necesita crear otra contraseña.",
      "Pide datos que no debería pedir, como claves, fotos o documentos",
      "Cortar carne y pescado para el menú del día.",
    ])
      assert.deepStrictEqual(loQuePide(frase), [], frase);
  });
});
