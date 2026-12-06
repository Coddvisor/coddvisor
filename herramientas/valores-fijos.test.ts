// La guardia de valores fijos del monorepo nuevo: complementos de Biome, escritos
// en GritQL (herramientas/valores-fijos/*.grit). Corren en «biome ci», dentro de
// «pnpm verificar», y en el gancho de formato de cada edición. Las reglas y su
// porqué están en arquitectura/bases/03-nada-fijo-en-el-codigo.md, con el mismo
// código (VF-01 a VF-06). Cumplen RNF-CFG-01: la verificación busca valores
// fijos en el código y frena el cambio que tenga uno. Frenar quiere decir que
// cada aviso es un error, porque «biome ci» deja pasar las advertencias.
//
// Cada caso se escribe como un archivo en una carpeta temporal, con un biome.json
// que carga solo los complementos, y Biome los revisa todos de una vez.

import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const CARPETA = "herramientas/valores-fijos";
const BIOME = path.join(RAIZ, "node_modules/@biomejs/biome/bin/biome");

const complementos = () =>
  readdirSync(path.join(RAIZ, CARPETA))
    .filter((archivo) => archivo.endsWith(".grit"))
    .sort();

/** Un caso: qué es, el código y, si importa, dónde está el archivo. */
type Caso = readonly [caso: string, codigo: string, ruta?: string];

const ATRAPA: Record<string, readonly Caso[]> = {
  "VF-01": [
    ["decidir por país", 'if (empresa.pais === "PE") cobrar();'],
    ["decidir por nombre de plan", 'if (plan.nombre == "pro") activar();'],
    ["decidir por un cliente concreto", 'const especial = tenantId === "bodega-rosita";'],
    ["decidir por rubro, con el texto primero", 'if ("ferreteria" === empresa.rubro) cobrar();'],
    ["decidir por plan con un nombre compuesto", 'const esPro = negocio.currentPlan !== "pro";'],
    [
      "repartir por país en un switch",
      'switch (empresa.country) {\n  case "PE":\n    cobrar();\n}',
    ],
  ],
  "VF-02": [
    ["la tasa de un impuesto", "const IGV = 0.18;"],
    ["un monto de referencia legal", "const config = { uit: 5000 };"],
    ["una tasa asignada después", "tasas.detraccion = 0.12;"],
    ["una tasa negativa con nombre compuesto", "const ajuste = { tasaIgv: -18 };"],
  ],
  "VF-03": [
    ["un color en un componente", 'const estilo = { color: "#FF8F1F" };'],
    [
      "un color en una clase de Tailwind",
      'export const A = () => <div className="bg-[#0B1841]" />;',
      "ventas/boton.tsx",
    ],
    ["un color oklch en un texto", 'const borde = "oklch(0.5 0.1 250)";'],
    ["un color en una hoja de estilos", ".boton {\n  background: #0b1841;\n}", "ventas/boton.css"],
    [
      "un color con rgb en una hoja de estilos",
      ".boton {\n  border-color: rgb(11, 24, 65);\n}",
      "ventas/boton.css",
    ],
  ],
  "VF-04": [["el id de una fila", 'const cajaPrincipal = "01938a7e-5b1c-7c3a-9f2e-3d4b5a6c7d8e";']],
  "VF-05": [
    ["el símbolo de la moneda", 'const precio = "S/ " + total;'],
    // biome-ignore lint/suspicious/noTemplateCurlyInString: el caso es código escrito como texto
    ["el símbolo de la moneda en una plantilla", "const precio = `S/ ${total}`;"],
    [
      "el símbolo de la moneda en una pantalla",
      "export const P = () => <span>S/ {total}</span>;",
      "ventas/precio.tsx",
    ],
    ["el símbolo del dólar", 'const precio = "US$" + total;'],
  ],
  "VF-06": [
    [
      "un tiempo de transición en una hoja de estilos",
      ".boton {\n  transition: transform 90ms;\n}",
      "ventas/boton.css",
    ],
    [
      "un tiempo de animación en segundos",
      ".panel {\n  animation: entra 0.5s;\n}",
      "ventas/panel.css",
    ],
    [
      "una curva escrita a mano",
      ".panel {\n  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);\n}",
      "ventas/panel.css",
    ],
    [
      "una curva por su nombre",
      ".boton {\n  transition: opacity var(--duration-press) ease-out;\n}",
      "ventas/boton.css",
    ],
    [
      "un tiempo en una clase de Tailwind",
      'export const A = () => <div className="transition duration-150" />;',
      "ventas/boton.tsx",
    ],
    [
      "un tiempo y una curva a medida en Tailwind",
      'export const A = () => <div className="duration-[150ms] ease-[cubic-bezier(.2,.8,.2,1)]" />;',
      "ventas/boton.tsx",
    ],
    ["un tiempo de transición desde un programa", 'boton.style.transition = "opacity 150ms";'],
    [
      "la duración de una animación en el teléfono",
      'import { withTiming } from "react-native-reanimated";\nexport const v = withTiming(1, { duration: 200 });',
    ],
  ],
};

const DEJA_PASAR: readonly Caso[] = [
  [
    "preguntar por un derecho del plan",
    'if (await puede(empresa, "planilla.habilitado")) cobrar();',
  ],
  ["comparar un estado del documento", 'if (venta.estado === "confirmada") cobrar();'],
  ["una palabra que empieza como «plan»", 'if (planilla.estado === "activa") pagar();'],
  ["una palabra que contiene «plan»", 'const igual = explanation === "x";'],
  [
    "leer un parámetro legal con su fecha",
    'const tasa = await parametro(pais, "ventas.igv.tasa", venta.fecha);',
  ],
  ["empezar un acumulador de retenciones en cero", "let retencion = 0;"],
  ["un nombre que contiene las letras de un impuesto", "const onPage = 2;"],
  ["usar el papel de un color", ".boton {\n  background: var(--primary);\n}", "ventas/boton.css"],
  [
    "usar el papel de un color en Tailwind",
    'export const A = () => <div className="bg-primary text-foreground" />;',
    "ventas/boton.tsx",
  ],
  ["un enlace a una sección de la página", 'const destino = "#vender";'],
  ["«S/N» en una dirección", 'const direccion = "Av. Grau S/N";'],
  [
    "definir los colores en los tokens",
    ":root {\n  --cobalto: #0b1841;\n}",
    "paquetes/tokens/tema.web.css",
  ],
  [
    "moverse con las medidas de movimiento",
    ".boton {\n  transition: transform var(--duration-press) var(--ease-ui);\n}",
    "ventas/boton.css",
  ],
  [
    "moverse con las medidas de movimiento en Tailwind",
    'export const A = () => <div className="transition-transform duration-press ease-ui" />;',
    "ventas/boton.tsx",
  ],
  [
    "definir los tiempos y la curva en los tokens",
    ":root {\n  --duration-press: 90ms;\n  --ease-ui: cubic-bezier(0.2, 0.8, 0.2, 1);\n}",
    "paquetes/tokens/tema.web.css",
  ],
  [
    "un degradado lineal y una lista de propiedades",
    ".franja {\n  transition-property: opacity, transform;\n  background: linear-gradient(var(--primary), var(--border));\n}",
    "ventas/franja.css",
  ],
  ["esperar en un programa, que no es un movimiento", "setTimeout(reintentar, 150);"],
  ["un ejemplo dentro de una prueba", "const IGV = 0.18;", "ventas/calculo.test.ts"],
  [
    "una excepción declarada con su motivo",
    '// biome-ignore lint/plugin/vf-03: color del logo en el PDF\nconst marca = "#FF8F1F";',
  ],
];

const RUTA = "ventas/calculo.ts";
const todos: Caso[] = [...Object.values(ATRAPA).flat(), ...DEJA_PASAR];
const carpetaDe = (indice: number) => `caso-${String(indice).padStart(2, "0")}`;

let temporal = "";
/** Los códigos que Biome avisó, por carpeta de caso. */
const avisos = new Map<string, string[]>();
/** Los avisos que Biome no dio como error: esos no harían fallar «biome ci». */
const noFrenan: string[] = [];
let salida = "";
let estado: number | null = null;

beforeAll(() => {
  temporal = realpathSync(mkdtempSync(path.join(tmpdir(), "valores-fijos-")));
  const plugins = complementos().map((archivo) => path.join(RAIZ, CARPETA, archivo));
  writeFileSync(
    path.join(temporal, "biome.json"),
    JSON.stringify({ vcs: { enabled: false }, plugins }),
  );
  todos.forEach(([, codigo, ruta = RUTA], indice) => {
    const archivo = path.join(temporal, carpetaDe(indice), ruta);
    mkdirSync(path.dirname(archivo), { recursive: true });
    writeFileSync(archivo, `${codigo}\n`);
  });
  const corrida = spawnSync(
    process.execPath,
    [BIOME, "lint", "--reporter=github", "--max-diagnostics=none", "."],
    { cwd: temporal, encoding: "utf8" },
  );
  salida = `${corrida.stdout}${corrida.stderr}`;
  estado = corrida.status;
  for (const linea of corrida.stdout.split("\n")) {
    const aviso = /^::(\w+) title=plugin,file=([^,]+),.*::(VF-\d\d)/.exec(linea);
    if (!aviso?.[1] || !aviso[2] || !aviso[3]) continue;
    const carpeta = path.relative(temporal, aviso[2]).split(path.sep)[0] ?? "";
    avisos.set(carpeta, [...(avisos.get(carpeta) ?? []), aviso[3]]);
    if (aviso[1] !== "error") noFrenan.push(`${aviso[3]} en ${carpeta}, como ${aviso[1]}`);
  }
});

afterAll(() => {
  if (temporal) rmSync(temporal, { recursive: true, force: true });
});

const codigosDe = (caso: Caso) => avisos.get(carpetaDe(todos.indexOf(caso))) ?? [];

/**
 * Los nombres que Biome 2 lee como configuración. Uno anidado con «root: false»
 * puede apagar el linter o las reglas en su carpeta, y biome ci pasa sin aviso.
 */
function esConfiguracionDeBiome(archivo: string): boolean {
  return /(^|\/)\.?biome\.jsonc?$/.test(archivo);
}

describe("RNF-CFG-01: nadie apaga la guardia en una carpeta", () => {
  it("el único biome.json del monorepo es el de la raíz", () => {
    const archivos = execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard"],
      { cwd: RAIZ, encoding: "utf8" },
    )
      .split("\n")
      .filter((a) => esConfiguracionDeBiome(a) && !a.startsWith("sistema/"));
    // Si un día hace falta uno anidado, se cambia esta prueba a la vista.
    expect(archivos).toEqual(["biome.json"]);
  });

  it("reconoce cada nombre que Biome lee, también los ocultos", () => {
    for (const a of [
      "biome.json",
      "paquetes/x/biome.json",
      "paquetes/x/biome.jsonc",
      "paquetes/x/.biome.json",
      "paquetes/x/.biome.jsonc",
    ]) {
      expect(esConfiguracionDeBiome(a), a).toBe(true);
    }
    for (const a of ["paquetes/x/mi-biome.json", "paquetes/x/biome.json.bak"]) {
      expect(esConfiguracionDeBiome(a), a).toBe(false);
    }
  });
});

describe("RNF-CFG-01: la guardia de valores fijos", () => {
  it("biome.json carga cada complemento de su carpeta, y nada más", () => {
    const configuracion = JSON.parse(readFileSync(path.join(RAIZ, "biome.json"), "utf8")) as {
      plugins?: string[];
    };
    expect(complementos().length).toBeGreaterThan(0);
    expect([...(configuracion.plugins ?? [])].sort()).toEqual(
      complementos().map((archivo) => `./${CARPETA}/${archivo}`),
    );
  });

  it("cada aviso dice su código, dónde se explica y cómo se exenta una línea", () => {
    for (const archivo of complementos()) {
      const texto = readFileSync(path.join(RAIZ, CARPETA, archivo), "utf8");
      const nombre = archivo.replace(/\.grit$/, "");
      const codigo = /^vf-\d\d/.exec(nombre)?.[0].toUpperCase() ?? "";
      expect(Object.keys(ATRAPA), archivo).toContain(codigo);
      expect(texto, archivo).toContain(`message="${codigo}: `);
      expect(texto, archivo).toContain("03-nada-fijo-en-el-codigo.md");
      expect(texto, archivo).toContain(`biome-ignore lint/plugin/${nombre}: motivo`);
    }
  });

  it("cada aviso es un error: hace fallar biome ci y frena el cambio", () => {
    expect(avisos.size).toBeGreaterThan(0);
    expect(noFrenan).toEqual([]);
    expect(estado).not.toBe(0);
  });

  it("Biome leyó cada caso sin errores de escritura", () => {
    expect(salida).not.toMatch(/title=parse/);
  });

  for (const [codigo, casos] of Object.entries(ATRAPA)) {
    for (const caso of casos) {
      it(`atrapa ${caso[0]} (${codigo})`, () => {
        expect(codigosDe(caso)).toEqual([codigo]);
      });
    }
  }

  for (const caso of DEJA_PASAR) {
    it(`deja pasar ${caso[0]}`, () => {
      expect(codigosDe(caso)).toEqual([]);
    });
  }
});
