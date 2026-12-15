// La app del teléfono, aplicaciones/movil («La app arranca»): lo que se revisa
// leyendo sus archivos. Que no nombre ningún país (FR-01): el país llega como
// dato, nunca por el nombre de su paquete ni escrito en su configuración. La
// pantalla de muestra sí trae al Perú y a Chile como datos: es de pruebas, solo
// existe en la variante de pruebas, y la frena «revisar-tienda» en la de las
// tiendas.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const app = join(raiz, "aplicaciones/movil");
const leer = (ruta: string) => readFileSync(join(app, ruta), "utf8");

interface Paquete {
  readonly name: string;
  readonly scripts?: Record<string, string>;
  readonly dependencies?: Record<string, string>;
  readonly devDependencies?: Record<string, string>;
}

/** Los nombres de los paquetes de país del monorepo (paquetes/paises/*). */
function paquetesDePais(): string[] {
  const carpeta = join(raiz, "paquetes/paises");
  return readdirSync(carpeta)
    .filter((nombre) => statSync(join(carpeta, nombre)).isDirectory())
    .map(
      (nombre) =>
        (JSON.parse(readFileSync(join(carpeta, nombre, "package.json"), "utf8")) as Paquete).name,
    );
}

/** El código de la app que llega al producto: sin pruebas, sin flujos y sin la muestra. */
function codigoDeProducto(carpeta = app): string[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre);
    const enLaApp = relative(app, ruta);
    if (/^(node_modules|pruebas|flujos|dist|android|ios|\..*)$/.test(enLaApp)) return [];
    if (enLaApp === "src/muestra" || enLaApp === "app/muestra.tsx") return [];
    if (statSync(ruta).isDirectory()) return codigoDeProducto(ruta);
    return /\.(ts|tsx|json)$/.test(nombre) ? [enLaApp] : [];
  });
}

/** Un país nombrado: su código de dos letras entre comillas, su nombre o su zona horaria. */
const UN_PAIS = /["'`](PE|CL)["'`]|Per[uú]|Chile|America\/(Lima|Santiago)|pais-pe/;

describe("FR-01: la app no nombra ningún país", () => {
  const paquete = JSON.parse(leer("package.json")) as Paquete;

  it("FR-01: la app no nombra ningún país", () => {
    const dependencias = [
      ...Object.keys(paquete.dependencies ?? {}),
      ...Object.keys(paquete.devDependencies ?? {}),
    ];
    const paises = paquetesDePais();
    assert.isNotEmpty(paises);
    for (const pais of paises) assert.notInclude(dependencias, pais);
    const archivos = codigoDeProducto();
    assert.include(archivos, "app.config.ts");
    assert.include(archivos, "package.json");
    for (const archivo of archivos) assert.notMatch(leer(archivo), UN_PAIS, archivo);
  });

  it("FR-01: el caso de control: un país escrito en la configuración se ve", () => {
    assert.match('const pais = "PE";', UN_PAIS);
    assert.match("zona: 'America/Lima'", UN_PAIS);
    assert.notMatch('const pais = datos.pais; // "PEN" es una moneda', UN_PAIS);
  });

  it("FR-01: pnpm verificar revisa los tipos de la app, con sus rutas y su código", () => {
    assert.strictEqual(paquete.scripts?.tipos, "tsc");
    const tsconfig = JSON.parse(leer("tsconfig.json")) as { include?: string[] };
    for (const carpeta of ["app/**/*.tsx", "src/**/*.ts", "src/**/*.tsx", "pruebas/**/*.tsx"]) {
      assert.include(tsconfig.include ?? [], carpeta);
    }
  });
});
