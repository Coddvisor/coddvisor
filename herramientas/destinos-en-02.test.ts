// La regla 6 de BD-15, en palabras y en la máquina (plan «Cada migración dice
// para qué base es», D8, prueba 29). La lista de destinos
// (paquetes/base/destinos.ts) y la regla 6 de 02-base-de-datos.md nombran los
// mismos esquemas y, en los esquemas partidos (nucleo, control y
// configuracion), las mismas tablas y los mismos prefijos, cada uno con el
// mismo dueño. Si la lista cambia, la regla escrita cambia en la misma
// solicitud. Vive en la raíz y no en paquetes/base porque lee un documento: las
// pruebas de los paquetes no leen documentos (solo-documentos.test.ts y
// memoria-de-pruebas.test.ts).
//
// Cómo lee la regla: una viñeta por dueño, «- **Lo común**», «- **Las
// cuentas**», «- **Talento y la comunidad**» y «- **El ERP**», con sus renglones
// que siguen con sangría. Dentro de cada una, lo que va entre `…`: un esquema
// (`empleo`), una tabla (`control.olvido`), un prefijo (`configuracion.traba*`),
// una función (`configuracion.plan_vigente()`), una carpeta
// (`migraciones-gestion/`) o un rol de una sola base.
import { readFileSync } from "node:fs";
import { assert, describe, it } from "vitest";
import {
  DE_CADA_BASE,
  DESTINOS,
  type Dueno,
  duenoDe,
  duenoDeFuncion,
  ESPERAN_AL_PASO_11,
  FILAS_DE_PERMISOS,
  FUNCIONES,
  ROLES,
} from "../paquetes/base/destinos.ts";

const PAGINA = readFileSync(
  new URL("../arquitectura/bases/02-base-de-datos.md", import.meta.url),
  "utf8",
);

const TITULO = "**La regla 6: cada tabla va en la base de su producto.**";

/** Cómo llama la regla 6 a cada dueño, y la carpeta adonde manda lo suyo. */
const VINETAS: Readonly<Record<string, { readonly dueno: Dueno; readonly carpeta: string }>> = {
  "Lo común": { dueno: "comun", carpeta: "migraciones-comun/" },
  "Las cuentas": { dueno: "cuentas", carpeta: "migraciones-talento-comunidad/" },
  "Talento y la comunidad": {
    dueno: "talento-comunidad",
    carpeta: "migraciones-talento-comunidad/",
  },
  "El ERP": { dueno: "gestion", carpeta: "migraciones-gestion/" },
};

/** La regla 6: desde su título hasta el próximo párrafo que empieza en negrita. */
function regla6(pagina: string): string {
  const i = pagina.indexOf(TITULO);
  if (i < 0) return "";
  const fin = pagina.indexOf("\n\n**", i + TITULO.length);
  return pagina.slice(i, fin < 0 ? undefined : fin);
}

interface Vineta {
  readonly etiqueta: string;
  readonly texto: string;
}

/** Las viñetas que empiezan en negrita, cada una con sus renglones con sangría. */
function vinetas(seccion: string): Vineta[] {
  const leidas: { etiqueta: string; lineas: string[] }[] = [];
  let actual: { etiqueta: string; lineas: string[] } | undefined;
  for (const linea of seccion.split("\n")) {
    const inicio = /^- \*\*([^*]+)\*\*/.exec(linea);
    if (inicio) {
      actual = { etiqueta: inicio[1] ?? "", lineas: [linea] };
      leidas.push(actual);
    } else if (actual !== undefined && linea.startsWith("  ")) {
      actual.lineas.push(linea.trim());
    } else {
      actual = undefined;
    }
  }
  return leidas.map((v) => ({ etiqueta: v.etiqueta, texto: v.lineas.join(" ") }));
}

type Nombrado =
  | { readonly tipo: "carpeta" | "rol" | "esquema" | "ilegible"; readonly nombre: string }
  | {
      readonly tipo: "tabla" | "prefijo" | "funcion";
      readonly esquema: string;
      readonly nombre: string;
    };

function leerNombre(codigo: string): Nombrado {
  if (codigo.endsWith("/")) return { tipo: "carpeta", nombre: codigo };
  if (ROLES[codigo] !== undefined) return { tipo: "rol", nombre: codigo };
  const partido = /^([a-z_][a-z0-9_]*)\.([a-z_][a-z0-9_]*)(\(\)|\*)?$/.exec(codigo);
  if (partido) {
    const [, esquema = "", nombre = "", marca] = partido;
    const tipo = marca === "()" ? "funcion" : marca === "*" ? "prefijo" : "tabla";
    return { tipo, esquema, nombre };
  }
  if (/^[a-z_][a-z0-9_]*$/.test(codigo)) return { tipo: "esquema", nombre: codigo };
  return { tipo: "ilegible", nombre: codigo };
}

/** En qué viñeta va lo de cada dueño. */
const etiquetaDe = (d: Dueno) => Object.entries(VINETAS).find(([, v]) => v.dueno === d)?.[0] ?? d;

/**
 * Lo que la regla 6 de la página y la lista de destinos no dicen igual, un
 * renglón por diferencia. Vacío si dicen lo mismo.
 */
function diferencias(pagina: string): string[] {
  const faltas: string[] = [];
  const seccion = regla6(pagina);
  if (seccion === "") return [`02 ya no tiene «${TITULO}»`];
  const leidas = vinetas(seccion);
  for (const etiqueta of Object.keys(VINETAS)) {
    const cuantas = leidas.filter((v) => v.etiqueta === etiqueta).length;
    if (cuantas !== 1)
      faltas.push(`la regla 6 tiene ${cuantas} viñetas «${etiqueta}», y lleva una`);
  }

  // Lo que nombra cada viñeta, con el dueño de la viñeta.
  const nombrados = new Map<string, Dueno>();
  for (const v of leidas) {
    const definicion = VINETAS[v.etiqueta];
    if (definicion === undefined) {
      faltas.push(`la viñeta «${v.etiqueta}» no es de ningún dueño de destinos.ts`);
      continue;
    }
    const { dueno, carpeta } = definicion;
    const en = `«${v.etiqueta}»`;
    let nombraSuCarpeta = false;
    for (const [, codigo = ""] of v.texto.matchAll(/`([^`]+)`/g)) {
      const n = leerNombre(codigo);
      if (n.tipo === "carpeta") {
        if (n.nombre === carpeta) nombraSuCarpeta = true;
        else faltas.push(`${en} nombra la carpeta ${n.nombre}, y lo suyo va en ${carpeta}`);
      } else if (n.tipo === "rol") {
        if (ROLES[n.nombre] !== dueno)
          faltas.push(
            `${en} nombra el rol ${n.nombre}, que en destinos.ts es de ${ROLES[n.nombre]}`,
          );
        nombrados.set(`rol ${n.nombre}`, dueno);
      } else if (n.tipo === "esquema") {
        const destino = DESTINOS[n.nombre];
        if (destino === undefined) {
          faltas.push(`${en} nombra el esquema ${n.nombre}, que no está en destinos.ts`);
        } else if (destino.dueno !== undefined) {
          // Un esquema partido sin dueño propio (configuracion) se puede nombrar en varias.
          if (destino.dueno !== dueno)
            faltas.push(
              `${en} nombra el esquema ${n.nombre}, que en destinos.ts es de ${destino.dueno}`,
            );
          nombrados.set(`esquema ${n.nombre}`, dueno);
        }
      } else if (n.tipo === "tabla") {
        const suyo = duenoDe(n.esquema, n.nombre);
        if (suyo !== dueno)
          faltas.push(
            `${en} nombra ${n.esquema}.${n.nombre}, que en destinos.ts es de ${suyo ?? "nadie"}`,
          );
        nombrados.set(`tabla ${n.esquema}.${n.nombre}`, dueno);
      } else if (n.tipo === "prefijo") {
        const suyo = DESTINOS[n.esquema]?.prefijos?.[n.nombre];
        if (suyo !== dueno)
          faltas.push(
            `${en} nombra el prefijo ${n.esquema}.${n.nombre}*, que en destinos.ts es de ${suyo ?? "nadie"}`,
          );
        nombrados.set(`prefijo ${n.esquema}.${n.nombre}`, dueno);
      } else if (n.tipo === "funcion") {
        const suyo = duenoDeFuncion(n.esquema, n.nombre);
        if (suyo !== dueno)
          faltas.push(
            `${en} nombra ${n.esquema}.${n.nombre}(), que en destinos.ts es de ${suyo ?? "nadie"}`,
          );
        nombrados.set(`funcion ${n.esquema}.${n.nombre}`, dueno);
      } else {
        faltas.push(
          `${en} nombra \`${n.nombre}\`, que no es un esquema, una tabla, un prefijo, una función, una carpeta ni un rol`,
        );
      }
    }
    if (!nombraSuCarpeta) faltas.push(`${en} no dice que lo suyo va en ${carpeta}`);
  }

  // Y al revés: todo lo de la lista está en la viñeta de su dueño.
  const exigir = (clave: string, dueno: Dueno, que: string) => {
    if (nombrados.get(clave) !== dueno)
      faltas.push(
        `destinos.ts da ${que} a ${dueno}, y la regla 6 no lo nombra en «${etiquetaDe(dueno)}»`,
      );
  };
  for (const [esquema, destino] of Object.entries(DESTINOS)) {
    if (destino.dueno !== undefined)
      exigir(`esquema ${esquema}`, destino.dueno, `el esquema ${esquema}`);
    for (const [tabla, dueno] of Object.entries(destino.tablas ?? {}))
      exigir(`tabla ${esquema}.${tabla}`, dueno, `${esquema}.${tabla}`);
    for (const [prefijo, dueno] of Object.entries(destino.prefijos ?? {}))
      exigir(`prefijo ${esquema}.${prefijo}`, dueno, `el prefijo ${esquema}.${prefijo}*`);
  }
  for (const [funcion, dueno] of Object.entries(FUNCIONES))
    exigir(`funcion ${funcion}`, dueno, `${funcion}()`);
  for (const [rol, dueno] of Object.entries(ROLES)) exigir(`rol ${rol}`, dueno, `el rol ${rol}`);

  // Las listas que no son de un dueño, nombradas en la regla.
  for (const [lista, nombres] of [
    ["FILAS_DE_PERMISOS", FILAS_DE_PERMISOS],
    ["DE_CADA_BASE", DE_CADA_BASE],
    ["ESPERAN_AL_PASO_11", ESPERAN_AL_PASO_11],
  ] as const) {
    for (const nombre of nombres)
      if (!seccion.includes(`\`${nombre}\``))
        faltas.push(`${nombre} está en ${lista} de destinos.ts, y la regla 6 no lo nombra`);
  }

  // Los números que dice la regla son los de la lista.
  const deTalento = Object.values(DESTINOS.control?.tablas ?? {}).filter(
    (d) => d === "talento-comunidad",
  ).length;
  for (const frase of [
    `${deTalento} tablas de control de Talento`,
    `${ESPERAN_AL_PASO_11.length} tablas del ERP`,
  ]) {
    if (!seccion.replace(/\s+/g, " ").includes(frase))
      faltas.push(`la regla 6 no dice «${frase}», como la lista de destinos.ts`);
  }
  return faltas;
}

/** La página con un trozo de la regla 6 cambiado. El trozo tiene que estar una sola vez en ella. */
function cambiar(de: string, a: string): string {
  const seccion = regla6(PAGINA);
  assert.strictEqual(seccion.split(de).length, 2, `la regla 6 tiene que decir una vez «${de}»`);
  return PAGINA.replace(seccion, () => seccion.replace(de, () => a));
}

describe("BD-15, BD-16: la regla 6 de 02 y la lista de destinos dicen lo mismo (D8, prueba 29)", () => {
  it("BD-16: 02 nombra cada esquema, tabla, prefijo, función y rol de destinos.ts, con su mismo dueño", () => {
    assert.deepStrictEqual(diferencias(PAGINA), []);
  });

  it("BD-16: una tabla de control de Talento que falta en 02 se nota", () => {
    assert.deepStrictEqual(diferencias(cambiar("`control.olvido`, ", "")), [
      "destinos.ts da control.olvido a talento-comunidad, y la regla 6 no lo nombra en «Talento y la comunidad»",
    ]);
  });

  it("BD-16: una tabla nombrada en la viñeta de otro dueño se nota", () => {
    assert.deepStrictEqual(diferencias(cambiar("`control.olvido`, ", "`control.cuenta`, ")), [
      "«Talento y la comunidad» nombra control.cuenta, que en destinos.ts es de cuentas",
      "destinos.ts da control.olvido a talento-comunidad, y la regla 6 no lo nombra en «Talento y la comunidad»",
    ]);
  });

  it("BD-16: un esquema que destinos.ts no tiene se nota, y uno que tiene y 02 no nombra, también", () => {
    assert.deepStrictEqual(diferencias(cambiar("`contabilidad` y", "`compras` y")), [
      "«El ERP» nombra el esquema compras, que no está en destinos.ts",
      "destinos.ts da el esquema contabilidad a gestion, y la regla 6 no lo nombra en «El ERP»",
    ]);
  });

  it("BD-15: cada dueño manda lo suyo a la carpeta de su base", () => {
    assert.deepStrictEqual(
      diferencias(
        cambiar(
          "base del ERP, y va en `migraciones-gestion/`:",
          "base del ERP, y va en `migraciones-comun/`:",
        ),
      ),
      ["«El ERP» nombra la carpeta migraciones-comun/, y lo suyo va en migraciones-gestion/"],
    );
  });

  it("BD-15: los números que dice 02 son los de la lista", () => {
    assert.deepStrictEqual(
      diferencias(cambiar("14 tablas de control de Talento", "13 tablas de control de Talento")),
      ["la regla 6 no dice «14 tablas de control de Talento», como la lista de destinos.ts"],
    );
  });
});
