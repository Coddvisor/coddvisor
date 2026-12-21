// RNF-USA-01: el catálogo trata de usted y habla como el dueño de un negocio:
// sin las palabras que dejó fuera la fundadora el 6-dic-2026 («Palabras de
// Talento», EX-01 y EX-15) ni palabras de contador o de programador.
//
// La lista de las palabras de Talento es la misma que revisa en los
// prototipos sistema/herramientas/palabras-de-talento.test.mjs; aquí va solo
// lo que puede salir en una frase del catálogo. Si cambia allá, cambia aquí.
import { assert, describe, it } from "vitest";
import * as cv from "../cv.ts";
import * as web from "../publico.ts";

const todas = () => ({ ...web.todas(), ...cv.todas() });

const DE_TALENTO: readonly [RegExp, string][] = [
  [/\bemplead[oa]s?\b/iu, "«integrante», «colaborador» o «su gente»"],
  [/\bempleos?\b/iu, "«trabajo»"],
  [/\bvacantes?\b/iu, "«Buscan {n} personas para el equipo»"],
  [/\bganar más\b/iu, "«Un mejor sueldo»"],
  [/\bfinalista\b/iu, "«Llegó a entrevista»"],
  [/\ble falta\b/iu, "lo que ya tiene y el paso que sigue"],
  [/\bno califica\b/iu, "el hecho, un motivo y un paso"],
  [/\brechazad[oa]s?\b/iu, "«Esta vez no quedó en {negocio}»"],
  [/\bdescartad[oa]s?\b/iu, "«Esta vez no»"],
  [/\bsalarios?\b/iu, "«sueldo»"],
  [/\boportunidad(?:es)?\b(?! de crecer)/iu, "solo «oportunidad de crecer»"],
  [/\bpostul[ae]\w*\s+gratis\b/iu, "«Postular no le cuesta nada»"],
  [/\besfuércese\b/iu, "el paso concreto"],
  [/\bno pasó la prueba\b/iu, "el hecho, un motivo y un paso"],
  [/\btipo de persona\b/iu, "«A quién busca»"],
  [/\bbusc[ao] personal\b/iu, "«¿Necesita gente para su negocio?»"],
  [/\bla empresa\b/iu, "«el negocio»"],
  [/\bver (?:a )?(?:mis |sus |los )?postulantes\b/iu, "«Ver a quienes postulan»"],
];

const DE_CONTADOR_O_PROGRAMADOR =
  /\b(?:cuentas por (?:cobrar|pagar)|conciliaci[oó]n|nota de cr[eé]dito|tenant|token|backend|frontend|servidor|base de datos|endpoint|null|undefined|error \d{3}|c[oó]digo \d+|http \d{3}|sesi[oó]n expirada)\b/iu;

/** Las frases que lee la persona: las direcciones no son frases. */
const frases = Object.entries(todas()).filter(([, f]) => !/^https:\/\//.test(f));

describe("textos: las palabras", () => {
  it("RNF-USA-01: ninguna frase usa una palabra que la fundadora dejó fuera de Talento", () => {
    for (const [clave, frase] of frases)
      for (const [patron, en_su_lugar] of DE_TALENTO)
        assert.notMatch(frase, patron, `${clave}: en su lugar, ${en_su_lugar}`);
  });

  it("RNF-USA-01: ninguna frase habla como un contador o un programador", () => {
    for (const [clave, frase] of frases) assert.notMatch(frase, DE_CONTADOR_O_PROGRAMADOR, clave);
  });

  it("RNF-USA-01: trata de usted", () => {
    const tuteo =
      /\b(?:tú|tu cuenta|tu negocio|tienes|puedes|quieres|entra a|ábrelo|escríbenos|inténtalo|revisa|completa este)\b/iu;
    for (const [clave, frase] of frases) assert.notMatch(frase, tuteo, clave);
  });
});
