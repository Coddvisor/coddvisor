// RF-TAL-48 (R40, T1): los puestos que arman un aviso, como datos de cada país. El
// negocio elige «Cajero» y se llenan su nombre, su oficio y sus tareas. Cada país los
// escribe en su paquete; un generador deja un archivo por país para la web, sin nombrar
// ninguno. Esta prueba vive en la raíz: corre cuando cambia un país, los oficios de la
// base o lo que admite un aviso.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { leerPuestosDePais, tareasDelPuesto } from "../aplicaciones/talento/src/puestos/datos.ts";
import { DatosDelAviso } from "../modulos/empleo/contratos/aviso.ts";
import { BASES, carpetaDe } from "../paquetes/base/bases.ts";
import { CARPETA_GENERADA, generarPuestos, puestosDeLosPaises } from "./puestos-de-paises.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const crudo = JSON.parse(readFileSync(join(raiz, "paquetes/paises/pe/puestos.json"), "utf8"));
const peru = leerPuestosDePais(crudo, "pe");

/** Los oficios que las migraciones de la base pública siembran en empleo.oficio. */
function oficiosDeLaBase(): Set<string> {
  const codigos = new Set<string>();
  for (const carpeta of BASES["talento-comunidad"].carpetas.map((c) => carpetaDe(c))) {
    for (const archivo of readdirSync(carpeta).filter((n) => n.endsWith(".sql"))) {
      const sql = readFileSync(join(carpeta, archivo), "utf8");
      for (const [, valores] of sql.matchAll(
        /insert into empleo\.oficio \([^)]*\) values([\s\S]*?);/g,
      )) {
        for (const [, codigo] of (valores ?? "").matchAll(/\(\s*'([a-z_]+)'\s*,/g)) {
          if (codigo) codigos.add(codigo);
        }
      }
    }
  }
  return codigos;
}

// Lo que la ley peruana no deja pedir en un aviso (Ley 26772). Los otros nombres sí llevan
// formas de un solo sexo: sirven para buscar y no se publican.
const NO_VA =
  /buena presencia|señorita|\bmujer|\bhombre|\bvar[oó]n|\bjoven|\bedad\b|\baños\b|solter|\bhijos\b|estatura|secretaria\b|azafata|modelo\b|edecán|hostess/iu;
// Un nombre que empieza con una palabra en «a» suele nombrar solo a mujeres («Abogada»).
// Pasan las que valen para cualquiera: las que terminan en «ista» y las de esta lista.
const VALEN_PARA_CUALQUIERA = new Set(
  "Obstetra Fisioterapeuta Optómetra Estratega Guía Vigía Mesa Limpieza Peluquería".split(" "),
);
const nombraSoloAMujeres = (nombre: string) => {
  const [primera = ""] = nombre.split(" ");
  return /a$/iu.test(primera) && !/ista$/iu.test(primera) && !VALEN_PARA_CUALQUIERA.has(primera);
};
const PIDE_PLATA = /depositar|pagar (?:la|el|su)|cuota|inscripci[oó]n|adelanto/iu;

describe("RF-TAL-48: los puestos de cada país", () => {
  it("RF-TAL-48: el oficio de cada puesto está en el catálogo de Talento", () => {
    const oficios = oficiosDeLaBase();
    assert.isAbove(oficios.size, 0, "no se leyó ningún oficio de la base");
    for (const p of peru.puestos) assert.isTrue(oficios.has(p.oficio), `${p.codigo}: ${p.oficio}`);
  });

  it("RF-TAL-48: cada puesto tiene al menos una tarea y cabe en lo que admite un aviso", () => {
    const { puesto, tareas } = DatosDelAviso.shape;
    for (const p of peru.puestos) {
      const suyas = tareasDelPuesto(peru, p);
      assert.isNotEmpty(suyas.trim(), p.codigo);
      assert.isTrue(puesto.safeParse(p.nombre).success, p.codigo);
      assert.isTrue(tareas.safeParse(suyas).success, p.codigo);
    }
  });

  it("RF-TAL-48: ningún nombre ni tarea pide sexo, edad, apariencia o plata", () => {
    for (const p of peru.puestos) {
      const texto = `${p.nombre}\n${tareasDelPuesto(peru, p)}`;
      assert.notMatch(texto, NO_VA, p.codigo);
      assert.notMatch(texto, PIDE_PLATA, p.codigo);
      assert.isFalse(nombraSoloAMujeres(p.nombre), p.nombre);
    }
  });

  it("RF-TAL-48: la guardia ve «Abogada» y «Empleada doméstica», y deja «Recepcionista»", () => {
    assert.isTrue(nombraSoloAMujeres("Abogada"));
    assert.isTrue(nombraSoloAMujeres("Empleada doméstica"));
    assert.isFalse(nombraSoloAMujeres("Recepcionista"));
  });

  it("RF-TAL-48: el Perú trae «Cajero», los de barrio y los frecuentes", () => {
    const cajero = peru.puestos.find((p) => p.nombre === "Cajero");
    assert.strictEqual(cajero?.oficio, "caja");
    assert.isAbove(peru.puestos.length, 350);
    assert.strictEqual(peru.frecuentes.length, 10);
  });

  it("RF-TAL-48: un dato mal escrito frena y dice el país", () => {
    const base = {
      areas: { ventas: { nombre: "Ventas", tareas: ["Vender"] } },
      puestos: [{ codigo: "a", nombre: "A", area: "ventas", oficio: "ventas" }],
      frecuentes: ["a"],
    };
    assert.strictEqual(leerPuestosDePais(base, "xx").puestos.length, 1);
    const [uno] = base.puestos;
    for (const malo of [
      null,
      { ...base, puestos: [] },
      { ...base, puestos: [uno, uno] },
      { ...base, puestos: [uno, { ...uno, codigo: "b", nombre: "a" }] },
      { ...base, puestos: [{ ...uno, area: "nada" }] },
      { ...base, puestos: [{ ...uno, tareas: [] }] },
      { ...base, frecuentes: ["b"] },
      { ...base, areas: { ventas: { nombre: "Ventas", tareas: [] } } },
    ]) {
      assert.throws(() => leerPuestosDePais(malo, "xx"), /«xx»/);
    }
  });

  it("RF-TAL-48: lo generado para la web está al día (node herramientas/puestos-de-paises.mjs)", () => {
    const esperados = generarPuestos(puestosDeLosPaises(raiz));
    assert.deepStrictEqual(
      readdirSync(join(raiz, CARPETA_GENERADA)).sort(),
      esperados.map((e) => e.archivo).sort(),
    );
    for (const { archivo, texto } of esperados) {
      assert.strictEqual(readFileSync(join(raiz, CARPETA_GENERADA, archivo), "utf8"), texto);
    }
  });
});
