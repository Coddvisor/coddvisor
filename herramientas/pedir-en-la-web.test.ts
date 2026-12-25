// La segunda frontera de la web del sistema (aplicaciones/web): nadie pide
// datos al servidor sin «pedir», el de src/cliente.ts. Él dice en cada pedido
// en qué persona y en qué negocio está la pestaña; uno que sale por otro lado
// no lo dice, y con dos pestañas abiertas se guardaría en el negocio que no es
// (RNF-SEG-01, decisión 5 de «Entrar con Google»). La regla es un complemento de
// Biome (fronteras/pedir-en-la-web.grit) que biome.json aplica solo a esa
// carpeta: aquí se copia ese biome.json a una carpeta temporal, con cada caso
// como un archivo, y Biome los revisa de una vez.
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const BIOME = join(RAIZ, "node_modules/@biomejs/biome/bin/biome");
const REGLA = "aplicaciones/web: nadie pide datos sin «pedir»";

const PANTALLA = "aplicaciones/web/src/rutas/caso.tsx";

/** Qué es, el código y, si importa, dónde está. */
type Caso = readonly [caso: string, codigo: string, ruta?: string];

const FRENA: readonly Caso[] = [
  ["pide con fetch", 'export const x = () => fetch("/api/cuenta");'],
  ["pide con window.fetch", 'export const x = () => window.fetch("/api/cuenta");'],
  ["pide con globalThis.fetch", 'export const x = () => globalThis.fetch("/api/cuenta");'],
  ["pide con fetch entre corchetes", 'export const x = () => window["fetch"]("/api/cuenta");'],
  ["guarda fetch con otro nombre", "export const salir = fetch;"],
  ["saca fetch de window con otro nombre", "export const { fetch: salir } = window;"],
  ["saca fetch de window con su nombre", "export const { fetch } = window;"],
  ["pide con XMLHttpRequest", "export const x = () => new XMLHttpRequest();"],
  ["pide con window.XMLHttpRequest", "export const x = () => new window.XMLHttpRequest();"],
  ["avisa con sendBeacon", 'export const x = () => navigator.sendBeacon("/api/sesion/uso");'],
  ["escucha con EventSource", 'export const x = () => new EventSource("/api/novedades");'],
  ["escucha con WebSocket", 'export const x = () => new WebSocket("wss://x.test");'],
  [
    "arma su propio cliente",
    'import { crearClienteWeb } from "@coddvisor/cliente-web";\nexport const x = crearClienteWeb;',
  ],
  [
    "pide desde un .ts",
    'export const x = () => fetch("/api/cuenta");',
    "aplicaciones/web/src/menu/pedir.ts",
  ],
];

const DEJA_PASAR: readonly Caso[] = [
  [
    "pide con pedir",
    'import { pedir } from "../cliente.ts";\nexport const x = () => pedir("/api/cuenta");',
  ],
  ["nombra fetch en un comentario", "// aquí no se usa fetch\nexport const x = 1;"],
  ["nombra fetch en un texto", 'export const x = "fetch";'],
  [
    "el cliente se arma en src/cliente.ts",
    'import { crearClienteWeb } from "@coddvisor/cliente-web";\nexport const x = crearClienteWeb;',
    "aplicaciones/web/src/cliente.ts",
  ],
  [
    "una prueba pone un fetch de mentira",
    "export const antes = globalThis.fetch;",
    "aplicaciones/web/src/cliente.test.ts",
  ],
  [
    "las demás aplicaciones siguen igual",
    'export const x = () => fetch("/api/cuenta");',
    "aplicaciones/talento/src/caso.ts",
  ],
];

describe("RNF-SEG-01: en la web del sistema nadie pide sin «pedir»", () => {
  let carpeta: string;
  /** Los archivos donde la regla avisó. */
  let avisos: Set<string>;
  const lugar = (grupo: string, i: number, ruta = PANTALLA) =>
    // cliente.ts es un lugar exacto: va en su propia copia del árbol.
    ruta.replace(
      /^aplicaciones\/(\w+)\/src\/(?!cliente\.ts$)/,
      `aplicaciones/$1/src/${grupo}${i}/`,
    );

  beforeAll(() => {
    // En macOS la carpeta temporal es un enlace, y Biome no aplica sus «includes» a través de él.
    carpeta = realpathSync(mkdtempSync(join(tmpdir(), "pedir-en-la-web-")));
    const escribir = (ruta: string, texto: string) => {
      mkdirSync(dirname(join(carpeta, ruta)), { recursive: true });
      writeFileSync(join(carpeta, ruta), texto);
    };
    const {
      vcs: _,
      $schema: __,
      ...biome
    } = JSON.parse(readFileSync(join(RAIZ, "biome.json"), "utf8")) as Record<string, unknown>;
    escribir("biome.json", JSON.stringify(biome));
    cpSync(join(RAIZ, "herramientas"), join(carpeta, "herramientas"), {
      recursive: true,
      filter: (de) => !de.includes("node_modules") && (/\.grit$/.test(de) || !/\.\w+$/.test(de)),
    });
    for (const [i, [, codigo, ruta]] of FRENA.entries()) escribir(lugar("si", i, ruta), codigo);
    for (const [i, [, codigo, ruta]] of DEJA_PASAR.entries())
      escribir(lugar("no", i, ruta), codigo);
    const r = spawnSync(
      process.execPath,
      [BIOME, "lint", "--reporter=json", "--max-diagnostics=none", "aplicaciones"],
      { cwd: carpeta, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    const informe = JSON.parse(r.stdout) as {
      diagnostics: {
        severity: string;
        message: string;
        location: { path: string | { file: string } };
      }[];
    };
    avisos = new Set(
      informe.diagnostics
        // Un aviso que no es error no frena nada: no cuenta.
        .filter((d) => d.severity === "error" && d.message.includes(REGLA))
        .map(({ location: { path } }) => (typeof path === "string" ? path : path.file)),
    );
  }, 60_000);
  afterAll(() => rmSync(carpeta, { recursive: true, force: true }));

  it.each(FRENA.map(([caso, , ruta], i) => ({ caso, donde: lugar("si", i, ruta) })))(
    "RNF-SEG-01: frena una pantalla que $caso",
    ({ donde }) => expect([...avisos]).toContain(donde),
  );

  it.each(DEJA_PASAR.map(([caso, , ruta], i) => ({ caso, donde: lugar("no", i, ruta) })))(
    "RNF-SEG-01: deja pasar: $caso",
    ({ donde }) => expect([...avisos]).not.toContain(donde),
  );
});
