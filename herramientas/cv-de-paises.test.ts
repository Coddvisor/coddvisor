// RF-TAL-29 (R17, T3): las tarjetas del CV a toques, como datos de cada país.
// Cada país escribe en su paquete, en JSON, las tareas de cada oficio, las cuatro
// preguntas de «Mi primer trabajo», los tiempos, los estudios y los horarios; un
// generador las junta para la web sin nombrar ningún país. Esta prueba vive en la
// raíz: así corre cuando cambia un país o cambian los oficios de la base.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { leerCvDePais } from "../aplicaciones/talento/src/cv/datos.ts";
import { BASES, carpetaDe } from "../paquetes/base/bases.ts";
import { ARCHIVO_GENERADO, cvDeLosPaises, juntarCv } from "./cv-de-paises.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const peru = leerCvDePais(
  JSON.parse(readFileSync(join(raiz, "paquetes/paises/pe/cv.json"), "utf8")),
  "pe",
);

/** Los oficios de la base pública: lo que sus migraciones siembran en empleo.oficio, de todas sus carpetas. */
function oficiosDeLaBase(): string[] {
  const rutas = BASES["talento-comunidad"].carpetas.flatMap((c) =>
    readdirSync(carpetaDe(c))
      .filter((n) => n.endsWith(".sql"))
      .map((n) => join(carpetaDe(c), n)),
  );
  const codigos = new Set<string>();
  for (const ruta of rutas) {
    const sql = readFileSync(ruta, "utf8");
    const bloque = /insert into empleo\.oficio \([^)]*\) values([\s\S]*?);/g;
    for (const [, valores] of sql.matchAll(bloque)) {
      for (const [, codigo] of (valores ?? "").matchAll(/\(\s*'([a-z_]+)'\s*,/g)) {
        if (codigo) codigos.add(codigo);
      }
    }
  }
  return [...codigos];
}

/** Todo lo que lee la persona en las tarjetas y las preguntas. */
function frasesDelPeru(): string[] {
  return [
    ...Object.values(peru.oficios).flatMap((t) => t.map((x) => x.texto)),
    ...peru.generales.map((x) => x.texto),
    ...peru.primerTrabajo.flatMap((p) => [p.pregunta, ...p.tareas.map((x) => x.texto)]),
  ];
}

describe("RF-TAL-29: las tarjetas del CV, por país", () => {
  it("RF-TAL-29: cada oficio de la base, salvo otro, tiene sus tarjetas", () => {
    const base = oficiosDeLaBase();
    assert.isAbove(base.length, 0, "no se leyó ningún oficio de la base");
    for (const codigo of base.filter((c) => c !== "otro")) {
      assert.isAtLeast(
        peru.oficios[codigo]?.length ?? 0,
        6,
        `el oficio «${codigo}» no tiene tarjetas`,
      );
    }
    assert.isAtLeast(peru.generales.length, 6, "«Otro» usa las generales");
  });

  it("RF-TAL-29: todo código de oficio de los datos existe en la base", () => {
    const base = new Set(oficiosDeLaBase());
    for (const codigo of Object.keys(peru.oficios)) {
      assert.isTrue(base.has(codigo), `el oficio «${codigo}» de los datos no está en la base`);
    }
  });

  it("RF-TAL-29: ninguna pregunta ni tarjeta dice un parentesco ni a quién cuidó", () => {
    const vetadas =
      /\b(madre|padre|mam[aá]|pap[aá]|hij[oa]s?|abuel[oa]s?|t[ií][oa]s?|herman[oa]s?|famil\w*|espos[oa]s?|espos[oa]s?|suegr[oa]s?|sobrin[oa]s?|prim[oa]s?|niet[oa]s?|pareja|cuid\w*|enferm\w*|anciano\w*|adult[oa]s? mayor(es)?|ni[ñn][oa]s?|beb[eé]s?|menores|vecin[oa]s?|conocid[oa]s?|para qui[eé]n|salud|religi\w*|DNI)\b/iu;
    for (const frase of frasesDelPeru()) assert.notMatch(frase, vetadas, frase);
  });

  it("RF-TAL-29: cada tarjeta es una frase corta, sin punto medio, y cada código es único en su lista", () => {
    for (const frase of frasesDelPeru()) {
      assert.notInclude(frase, "·", frase);
      assert.isAtMost(frase.split(/\s+/).length, 12, `«${frase}» pasa de 12 palabras`);
    }
    const listas = [
      ...Object.values(peru.oficios),
      peru.generales,
      ...peru.primerTrabajo.map((p) => p.tareas),
    ];
    for (const lista of listas) {
      const codigos = lista.map((t) => t.codigo);
      assert.strictEqual(new Set(codigos).size, codigos.length, codigos.join(", "));
    }
  });

  it("RF-TAL-29: las cuatro preguntas de «Mi primer trabajo» son vender, atender, organizar y preparar", () => {
    assert.deepStrictEqual(
      peru.primerTrabajo.map((p) => p.codigo),
      ["vender", "atender", "organizar", "preparar"],
    );
    for (const p of peru.primerTrabajo) assert.isAtLeast(p.tareas.length, 4, p.codigo);
  });

  it("RF-TAL-29: el nombre de cada oficio en el CV es el mismo del catálogo de Talento", () => {
    const catalogo = JSON.parse(
      readFileSync(join(raiz, "paquetes/textos/catalogo/es-PE/talento.json"), "utf8"),
    ) as Record<string, string>;
    for (const codigo of [...Object.keys(peru.oficios), "otro"]) {
      assert.strictEqual(peru.nombres[codigo], catalogo[`talento.oficios.${codigo}`], codigo);
    }
  });

  it("RF-TAL-29: los tiempos, los estudios y los horarios tienen opciones con código único", () => {
    for (const lista of [peru.tiempos, peru.estudios, peru.horarios]) {
      assert.isAtLeast(lista.length, 3);
      assert.strictEqual(new Set(lista.map((o) => o.codigo)).size, lista.length);
    }
    assert.strictEqual(peru.hoja, "A4");
  });

  it("RF-TAL-29: un dato mal escrito frena, con el país en el error", () => {
    const bueno = JSON.parse(readFileSync(join(raiz, "paquetes/paises/pe/cv.json"), "utf8"));
    for (const [campo, valor] of [
      ["hoja", "Oficio"],
      ["oficios", { cocina: [] }],
      ["generales", [{ codigo: "a" }]],
      ["tiempos", []],
      ["primerTrabajo", bueno.primerTrabajo.slice(0, 3)],
    ] as const) {
      assert.throws(
        () => leerCvDePais({ ...bueno, [campo]: valor }, "pe"),
        /CV del país «pe»/,
        `${campo}: ${JSON.stringify(valor)}`,
      );
    }
  });
});

describe("RF-TAL-29: lo generado del CV", () => {
  it("RF-TAL-29: lo generado es igual a su fuente", () => {
    const fuente = juntarCv(cvDeLosPaises(raiz));
    const enDisco = readFileSync(join(raiz, ARCHIVO_GENERADO), "utf8");
    assert.strictEqual(
      enDisco,
      fuente,
      `${ARCHIVO_GENERADO} no está al día: corra «node herramientas/cv-de-paises.mjs»`,
    );
    const { paises } = JSON.parse(enDisco) as { paises: Record<string, unknown> };
    assert.include(Object.keys(paises), "PE");
  });

  it("RF-TAL-29: junta cada país por su código, en orden", () => {
    const peruTexto = readFileSync(join(raiz, "paquetes/paises/pe/cv.json"), "utf8");
    const junto = JSON.parse(
      juntarCv([
        { pais: "zz", texto: peruTexto },
        { pais: "pe", texto: peruTexto },
      ]),
    ) as { paises: Record<string, unknown> };
    assert.deepStrictEqual(Object.keys(junto.paises), ["PE", "ZZ"]);
  });
});
