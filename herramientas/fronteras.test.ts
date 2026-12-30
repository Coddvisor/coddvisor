// Las fronteras entre módulos, con dependency-cruiser (.dependency-cruiser.cjs):
// sin círculos y nadie entra a la base ni al servidor de otro módulo. Así lo
// de un negocio solo se lee por la puerta que abre el portero (RNF-SEG-01).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ICruiseResult, IViolation } from "dependency-cruiser";
import { assert, describe, it } from "vitest";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const configuracion = createRequire(import.meta.url)("../.dependency-cruiser.cjs");

/** Corre dependency-cruiser como lo corre una persona, con la configuración de la raíz. */
function cruzar(carpetas: string[], desde = raiz): ICruiseResult {
  // Con una violación termina con error, pero igual escribe su informe.
  const corrida = spawnSync(
    process.execPath,
    [
      join(raiz, "node_modules", "dependency-cruiser", "bin", "dependency-cruiser.mjs"),
      ...carpetas,
      "--config",
      join(raiz, ".dependency-cruiser.cjs"),
      "--output-type",
      "json",
      "--no-progress",
    ],
    { cwd: desde, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  if (!corrida.stdout) throw new Error(`dependency-cruiser no respondió: ${corrida.stderr}`);
  return JSON.parse(corrida.stdout) as ICruiseResult;
}

const escribir = (v: IViolation) => `${v.rule.name}: ${v.from} → ${v.to}`;

describe("fronteras", () => {
  it("RNF-SEG-01: dependency-cruiser no encuentra círculos ni importaciones a base/ o servidor/ de otro módulo", () => {
    const r = cruzar(["aplicaciones", "modulos", "paquetes", "herramientas"]);
    // Que de verdad siguió las importaciones entre paquetes del monorepo.
    const servidor = r.modules.find((m) => m.source === "aplicaciones/servidor/src/app.ts");
    assert.isDefined(servidor);
    assert.isTrue(
      servidor?.dependencies.some((d) => d.resolved.startsWith("modulos/identidad/")),
      "no resolvió @coddvisor/identidad",
    );
    assert.deepStrictEqual(r.summary.violations.map(escribir), []);
  }, 60_000);

  it("RNF-SEG-01: la regla de las pantallas frena una que entra al servidor de un módulo", () => {
    const regla = configuracion.forbidden.find(
      (f: { name: string }) => f.name === "pantalla-entra-a-base-o-servidor",
    );
    const destinos: string[] = regla.to.path;
    assert.isTrue(destinos.some((d) => new RegExp(d).test("modulos/identidad/servidor/rutas.ts")));
    assert.isTrue(destinos.some((d) => new RegExp(d).test("modulos/identidad/base/esquema.ts")));
    assert.isFalse(
      destinos.some((d) => new RegExp(d).test("modulos/identidad/contratos/errores.ts")),
    );
  });
});

/**
 * Arma una copia mínima del monorepo en una carpeta temporal: cada archivo con
 * su texto. Así un caso de control no ensucia el repositorio real.
 */
function enUnaCopia(archivos: Record<string, string>): { carpeta: string; violaciones: string[] } {
  const carpeta = mkdtempSync(join(tmpdir(), "fronteras-"));
  for (const [ruta, texto] of Object.entries(archivos)) {
    mkdirSync(dirname(join(carpeta, ruta)), { recursive: true });
    writeFileSync(join(carpeta, ruta), texto);
  }
  try {
    const r = cruzar(
      ["aplicaciones", "modulos", "paquetes"].filter((c) => existsSync(join(carpeta, c))),
      carpeta,
    );
    return { carpeta, violaciones: r.summary.violations.map(escribir) };
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

describe("RF-TAL-27: el CV a toques no entra a la web de Talento", () => {
  it("RF-TAL-27, RF-TAL-29: importar los textos de la web o una de sus rutas frena; los suyos, el contador y a dónde lleva su invitación, no", () => {
    const { violaciones } = enUnaCopia({
      "paquetes/textos/publico.ts": "export const texto = 1;\n",
      "paquetes/textos/cv.ts": "export const texto = 1;\n",
      "aplicaciones/talento/src/contador.ts": "export const contar = 1;\n",
      "aplicaciones/talento/src/ancla-de-los-trabajos.ts": "export const TRABAJOS = 1;\n",
      "aplicaciones/talento/src/rutas/cuenta.tsx": "export const cuenta = 1;\n",
      "aplicaciones/talento/src/cv/pagina.tsx": [
        'import { texto as deLaWeb } from "../../../../paquetes/textos/publico.ts";',
        'import { texto } from "../../../../paquetes/textos/cv.ts";',
        'import { contar } from "../contador.ts";',
        'import { TRABAJOS } from "../ancla-de-los-trabajos.ts";',
        'import { cuenta } from "../rutas/cuenta.tsx";',
        "export const x = [deLaWeb, texto, contar, TRABAJOS, cuenta];\n",
      ].join("\n"),
    });
    const regla = "cv-entra-a-la-web-de-talento: aplicaciones/talento/src/cv/pagina.tsx →";
    assert.sameMembers(violaciones, [
      `${regla} paquetes/textos/publico.ts`,
      `${regla} aplicaciones/talento/src/rutas/cuenta.tsx`,
    ]);
  }, 60_000);

  it("RF-TAL-27, RF-TAL-29: una página de la web que importa algo del CV o sus textos frena; saber si hay uno guardado, no", () => {
    const { violaciones } = enUnaCopia({
      "paquetes/textos/cv.ts": "export const texto = 1;\n",
      "aplicaciones/talento/src/cv-guardado.ts": "export const hay = 1;\n",
      "aplicaciones/talento/src/cv/guardado.ts": "export const leer = 1;\n",
      "aplicaciones/talento/src/rutas/cuenta.tsx": [
        'import { texto } from "../../../../paquetes/textos/cv.ts";',
        'import { leer } from "../cv/guardado.ts";',
        'import { hay } from "../cv-guardado.ts";',
        "export const x = [texto, leer, hay];\n",
      ].join("\n"),
    });
    const regla = "la-web-de-talento-entra-al-cv: aplicaciones/talento/src/rutas/cuenta.tsx →";
    assert.sameMembers(violaciones, [
      `${regla} paquetes/textos/cv.ts`,
      `${regla} aplicaciones/talento/src/cv/guardado.ts`,
    ]);
  }, 60_000);
});

describe("RNF-SEG-01: las pantallas de la web del sistema", () => {
  const SERVIDOR = {
    "aplicaciones/servidor/src/sistema.ts": "export const servidor = 1;\n",
    "modulos/identidad/servidor/publico.ts": "export const rutas = 1;\n",
    "modulos/identidad/contratos/errores.ts": "export const clave = 1;\n",
    "paquetes/base/publico.ts": "export const base = 1;\n",
  };

  it("RNF-SEG-01: una que importa el servidor, un módulo por dentro o la base, frena", () => {
    const { violaciones } = enUnaCopia({
      ...SERVIDOR,
      "aplicaciones/web/src/rutas/entrar.tsx": [
        'import { servidor } from "../../../servidor/src/sistema.ts";',
        'import { rutas } from "../../../../modulos/identidad/servidor/publico.ts";',
        'import { base } from "../../../../paquetes/base/publico.ts";',
        "export const x = [servidor, rutas, base];\n",
      ].join("\n"),
    });
    const regla = "pantalla-entra-a-base-o-servidor: aplicaciones/web/src/rutas/entrar.tsx →";
    assert.sameMembers(violaciones, [
      `${regla} aplicaciones/servidor/src/sistema.ts`,
      `${regla} modulos/identidad/servidor/publico.ts`,
      `${regla} paquetes/base/publico.ts`,
    ]);
  }, 60_000);

  it("RNF-SEG-01: una que usa los contratos de un módulo, pasa", () => {
    const { violaciones } = enUnaCopia({
      ...SERVIDOR,
      "aplicaciones/web/src/rutas/entrar.tsx":
        'import { clave } from "../../../../modulos/identidad/contratos/errores.ts";\nexport const x = clave;\n',
    });
    assert.deepStrictEqual(violaciones, []);
  }, 60_000);
});

describe("EX-20: la web del sistema y los textos de Talento", () => {
  it("EX-20: la que importa la entrada de textos de Talento, frena; la que importa la suya, pasa", () => {
    const { violaciones } = enUnaCopia({
      "paquetes/textos/publico.ts": "export const texto = 1;\n",
      "paquetes/textos/web.ts": "export const texto = 2;\n",
      "aplicaciones/web/src/mal.ts":
        'import { texto } from "../../../paquetes/textos/publico.ts";\nexport const x = texto;\n',
      "aplicaciones/web/src/bien.ts":
        'import { texto } from "../../../paquetes/textos/web.ts";\nexport const x = texto;\n',
    });
    assert.deepStrictEqual(violaciones, [
      "web-entra-a-los-textos-de-talento: aplicaciones/web/src/mal.ts → paquetes/textos/publico.ts",
    ]);
  }, 60_000);

  it("EX-20: otra entrada de textos que no es la suya, también frena", () => {
    const { violaciones } = enUnaCopia({
      "paquetes/textos/publicar.ts": "export const texto = 1;\n",
      "aplicaciones/web/src/mal.ts":
        'import { texto } from "../../../paquetes/textos/publicar.ts";\nexport const x = texto;\n',
    });
    assert.deepStrictEqual(violaciones, [
      "web-entra-a-los-textos-de-talento: aplicaciones/web/src/mal.ts → paquetes/textos/publicar.ts",
    ]);
  }, 60_000);
});

describe("RNF-SEG-01: un solo cliente en la web del sistema", () => {
  it("RNF-SEG-01: la pantalla que arma el suyo frena, por la ruta o con un import que espera; src/cliente.ts pasa", () => {
    const { violaciones } = enUnaCopia({
      "paquetes/cliente-web/publico.ts": "export const crear = 1;\n",
      "aplicaciones/web/src/cliente.ts":
        'import { crear } from "../../../paquetes/cliente-web/publico.ts";\nexport const x = crear;\n',
      "aplicaciones/web/src/rutas/una.ts":
        'import { crear } from "../../../../paquetes/cliente-web/publico.ts";\nexport const x = crear;\n',
      "aplicaciones/web/src/rutas/otra.ts":
        'export const x = () => import("../../../../paquetes/cliente-web/publico.ts");\n',
    });
    const regla = "web-arma-su-propio-cliente: aplicaciones/web/src/rutas";
    assert.sameMembers(violaciones, [
      `${regla}/una.ts → paquetes/cliente-web/publico.ts`,
      `${regla}/otra.ts → paquetes/cliente-web/publico.ts`,
    ]);
  }, 60_000);
});

const PERU = { "paquetes/paises/pe/publico.ts": "export const peru = 1;\n" };

describe("FR-01: ni la app ni el formateador importan un país", () => {
  it("FR-01: la app que importa el Perú, frena", () => {
    const { violaciones } = enUnaCopia({
      ...PERU,
      "aplicaciones/movil/src/inicio.ts":
        'import { peru } from "../../../paquetes/paises/pe/publico.ts";\nexport const x = peru;\n',
    });
    assert.deepStrictEqual(violaciones, [
      "aplicacion-importa-un-pais: aplicaciones/movil/src/inicio.ts → paquetes/paises/pe/publico.ts",
    ]);
  }, 60_000);

  it("FR-01: solo la entrada que migra Talento y paises.ts nombran el Perú", () => {
    const { violaciones } = enUnaCopia({
      ...PERU,
      "aplicaciones/servidor/src/migrar-talento.ts":
        'import { peru } from "../../../paquetes/paises/pe/publico.ts";\nexport const x = peru;\n',
      "aplicaciones/servidor/src/paises.ts":
        'import { peru } from "../../../paquetes/paises/pe/publico.ts";\nexport const z = peru;\n',
      "aplicaciones/servidor/src/otra-entrada.ts":
        'import { peru } from "../../../paquetes/paises/pe/publico.ts";\nexport const y = peru;\n',
    });
    assert.deepStrictEqual(violaciones, [
      "aplicacion-importa-un-pais: aplicaciones/servidor/src/otra-entrada.ts → paquetes/paises/pe/publico.ts",
    ]);
  }, 60_000);

  it("FR-01: textos que importa un país, frena", () => {
    const { violaciones } = enUnaCopia({
      ...PERU,
      "paquetes/textos/src/formato.ts":
        'import { peru } from "../../paises/pe/publico.ts";\nexport const x = peru;\n',
    });
    assert.deepStrictEqual(violaciones, [
      "formateador-importa-un-pais: paquetes/textos/src/formato.ts → paquetes/paises/pe/publico.ts",
    ]);
  }, 60_000);

  it("FR-01: las pruebas de una aplicación sí arman las piezas con un país", () => {
    const { violaciones } = enUnaCopia({
      ...PERU,
      "aplicaciones/servidor/pruebas/apoyo.ts":
        'import { peru } from "../../../paquetes/paises/pe/publico.ts";\nexport const x = peru;\n',
    });
    assert.deepStrictEqual(violaciones, []);
  }, 60_000);

  it("FR-01: solo la ruta de la muestra usa la muestra", () => {
    const muestra = {
      "aplicaciones/movil/src/muestra/pantalla.tsx": "export const Muestra = 1;\n",
    };
    const desdeOtra = enUnaCopia({
      ...muestra,
      "aplicaciones/movil/app/inicio.tsx":
        'import { Muestra } from "../src/muestra/pantalla.tsx";\nexport default Muestra;\n',
    });
    assert.deepStrictEqual(desdeOtra.violaciones, [
      "solo-su-ruta-usa-la-muestra: aplicaciones/movil/app/inicio.tsx → aplicaciones/movil/src/muestra/pantalla.tsx",
    ]);
    const desdeSuRuta = enUnaCopia({
      ...muestra,
      "aplicaciones/movil/app/muestra.tsx":
        'import { Muestra } from "../src/muestra/pantalla.tsx";\nexport default Muestra;\n',
    });
    assert.deepStrictEqual(desdeSuRuta.violaciones, []);
  }, 60_000);

  it("FR-01: una pantalla de la app que entra al servidor, frena", () => {
    const { violaciones } = enUnaCopia({
      "aplicaciones/servidor/src/app.ts": "export const app = 1;\n",
      "aplicaciones/movil/app/inicio.tsx":
        'import { app } from "../../servidor/src/app.ts";\nexport default app;\n',
    });
    assert.deepStrictEqual(violaciones, [
      "pantalla-entra-a-base-o-servidor: aplicaciones/movil/app/inicio.tsx → aplicaciones/servidor/src/app.ts",
    ]);
  }, 60_000);

  it("FR-01: las pruebas de la app sí usan la muestra", () => {
    const { violaciones } = enUnaCopia({
      "aplicaciones/movil/src/muestra/pantalla.tsx": "export const Muestra = 1;\n",
      "aplicaciones/movil/pruebas/muestra.test.tsx":
        'import { Muestra } from "../src/muestra/pantalla.tsx";\nexport const x = Muestra;\n',
    });
    assert.deepStrictEqual(violaciones, []);
  }, 60_000);

  it("FR-01: una pantalla que importa la ruta de la muestra, frena", () => {
    const { violaciones } = enUnaCopia({
      "aplicaciones/movil/app/muestra.tsx": "export default 1;\n",
      "aplicaciones/movil/app/inicio.tsx":
        'import Muestra from "./muestra.tsx";\nexport default Muestra;\n',
    });
    assert.deepStrictEqual(violaciones, [
      "solo-su-ruta-usa-la-muestra: aplicaciones/movil/app/inicio.tsx → aplicaciones/movil/app/muestra.tsx",
    ]);
  }, 60_000);

  it("FR-01: la app que entra a la entrada de la web de textos por su ruta, frena", () => {
    const { violaciones } = enUnaCopia({
      "paquetes/textos/publico.ts": "export const texto = 1;\n",
      "aplicaciones/movil/app/inicio.tsx":
        'import { texto } from "../../../paquetes/textos/publico.ts";\nexport default texto;\n',
    });
    assert.deepStrictEqual(violaciones, [
      "app-entra-a-los-textos-de-la-web: aplicaciones/movil/app/inicio.tsx → paquetes/textos/publico.ts",
    ]);
  }, 60_000);

  it("FR-01: el código que no es de pruebas no importa las pruebas: no son un puente a un país", () => {
    const { violaciones } = enUnaCopia({
      ...PERU,
      "aplicaciones/movil/pruebas/apoyo.ts":
        'import { peru } from "../../../paquetes/paises/pe/publico.ts";\nexport const x = peru;\n',
      "aplicaciones/movil/app/inicio.tsx":
        'import { x } from "../pruebas/apoyo.ts";\nexport default x;\n',
    });
    assert.deepStrictEqual(violaciones, [
      "nadie-importa-pruebas: aplicaciones/movil/app/inicio.tsx → aplicaciones/movil/pruebas/apoyo.ts",
    ]);
  }, 60_000);

  it("RF-TAL-55: el correo falso lo importan las pruebas, y nunca el servidor ni un módulo", () => {
    const usa = (vueltas: string) =>
      `import { falso } from "${vueltas}paquetes/correo/falso.ts";\nexport const x = falso;\n`;
    const { violaciones } = enUnaCopia({
      "paquetes/correo/falso.ts": "export const falso = 1;\n",
      "aplicaciones/servidor/src/trabajos.ts": usa("../../../"),
      "modulos/identidad/servidor/correo.ts": usa("../../../"),
      "aplicaciones/servidor/pruebas/codigos.test.ts": usa("../../../"),
    });
    assert.deepStrictEqual(violaciones, [
      "nadie-importa-el-correo-falso: aplicaciones/servidor/src/trabajos.ts → paquetes/correo/falso.ts",
      "nadie-importa-el-correo-falso: modulos/identidad/servidor/correo.ts → paquetes/correo/falso.ts",
    ]);
  }, 60_000);

  it("FR-01: ni la app ni otro paquete importan la entrada de pruebas de textos, con Chile, salvo la muestra", () => {
    const entrada = { "paquetes/textos/pruebas.ts": 'export const CL = "Chile";\n' };
    const desdeLaApp = enUnaCopia({
      ...entrada,
      "aplicaciones/movil/src/inicio.ts":
        'import { CL } from "../../../paquetes/textos/pruebas.ts";\nexport const x = CL;\n',
    });
    assert.deepStrictEqual(desdeLaApp.violaciones, [
      "nadie-importa-la-entrada-de-pruebas-de-textos: aplicaciones/movil/src/inicio.ts → paquetes/textos/pruebas.ts",
    ]);
    const desdeUnPaquete = enUnaCopia({
      ...entrada,
      "paquetes/otro/uso.ts": 'import { CL } from "../textos/pruebas.ts";\nexport const x = CL;\n',
    });
    assert.deepStrictEqual(desdeUnPaquete.violaciones, [
      "nadie-importa-la-entrada-de-pruebas-de-textos: paquetes/otro/uso.ts → paquetes/textos/pruebas.ts",
    ]);
    // La pantalla de muestra de la app sí: es de pruebas, solo existe en la
    // variante de pruebas y revisar-tienda frena una versión para las tiendas
    // que la traiga, o que traiga a Chile.
    const desdeLaMuestra = enUnaCopia({
      ...entrada,
      "aplicaciones/movil/src/muestra/pantalla.tsx":
        'import { CL } from "../../../../paquetes/textos/pruebas.ts";\nexport const x = CL;\n',
    });
    assert.deepStrictEqual(desdeLaMuestra.violaciones, []);
    const desdeLaRutaDeLaMuestra = enUnaCopia({
      ...entrada,
      "aplicaciones/movil/app/muestra.tsx":
        'import { CL } from "../../../paquetes/textos/pruebas.ts";\nexport default CL;\n',
    });
    assert.deepStrictEqual(desdeLaRutaDeLaMuestra.violaciones, [
      "nadie-importa-la-entrada-de-pruebas-de-textos: aplicaciones/movil/app/muestra.tsx → paquetes/textos/pruebas.ts",
    ]);
    const desdeUnaPrueba = enUnaCopia({
      ...entrada,
      "paquetes/otro/pruebas/uso.test.ts":
        'import { CL } from "../../textos/pruebas.ts";\nexport const x = CL;\n',
    });
    assert.deepStrictEqual(desdeUnaPrueba.violaciones, []);
  }, 150_000);
});
