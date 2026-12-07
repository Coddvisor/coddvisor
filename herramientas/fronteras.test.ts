// Las fronteras entre módulos, con dependency-cruiser (.dependency-cruiser.cjs):
// sin círculos y nadie entra a la base ni al servidor de otro módulo. Así lo
// de un negocio solo se lee por la puerta que abre el portero (RNF-SEG-01).
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ICruiseResult, IViolation } from "dependency-cruiser";
import { assert, describe, it } from "vitest";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const configuracion = createRequire(import.meta.url)("../.dependency-cruiser.cjs");

/** Corre dependency-cruiser como lo corre una persona, con la configuración de la raíz. */
function cruzar(carpetas: string[]): ICruiseResult {
  const salida = execFileSync(
    process.execPath,
    [
      join(raiz, "node_modules", "dependency-cruiser", "bin", "dependency-cruiser.mjs"),
      ...carpetas,
      "--config",
      ".dependency-cruiser.cjs",
      "--output-type",
      "json",
      "--no-progress",
    ],
    { cwd: raiz, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  return JSON.parse(salida) as ICruiseResult;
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
