// La punta a punta en trozos: entre todos corre cada prueba una vez, y el
// informe por ola ve una sola hoja, como si hubiera corrido entera.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FullConfig, Suite } from "@playwright/test/reporter";
import { afterEach, assert, describe, it } from "vitest";
import { juntarTrozos, ordenes } from "./e2e-en-trozos.ts";
import ReporterPlaywright, { archivoDeResultados } from "./reporter-playwright.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const carpeta = join(raiz, "aplicaciones", "de-prueba-de-los-trozos");
const configuracion = join(carpeta, "playwright.config.ts");

afterEach(() => rmSync(carpeta, { recursive: true, force: true }));

describe("ordenes", () => {
  it("un Playwright por trozo, del 1 al último, cada uno con su carpeta de rastros", () => {
    assert.deepStrictEqual(ordenes(2, []), [
      ["test", "--shard=1/2", "--output=test-results/trozo-1"],
      ["test", "--shard=2/2", "--output=test-results/trozo-2"],
    ]);
  });

  it("en GitHub, cada máquina toma su parte: entre todas corren todos los trozos una vez", () => {
    const deLaMaquina = (i: number) => ordenes(2, [`--shard=${i}/3`]).map((o) => o[1]);
    assert.deepStrictEqual([1, 2, 3].map(deLaMaquina), [
      ["--shard=1/6", "--shard=2/6"],
      ["--shard=3/6", "--shard=4/6"],
      ["--shard=5/6", "--shard=6/6"],
    ]);
  });

  it("un «--shard» que no se entiende, o fuera de rango, frena", () => {
    for (const malo of ["--shard=0/2", "--shard=3/2", "--shard=x", "--shard=1/0"]) {
      assert.throws(() => ordenes(2, [malo]), /--shard/, malo);
    }
  });

  it("con argumentos corre uno solo, tal como se pidió", () => {
    assert.deepStrictEqual(ordenes(2, ["pruebas-e2e/peso.e2e.ts"]), [
      ["test", "pruebas-e2e/peso.e2e.ts"],
    ]);
  });

  it("sin decir cuántos trozos, frena", () => {
    assert.throws(() => ordenes(Number.NaN, []), /cuántos trozos/);
    assert.throws(() => ordenes(0, []), /cuántos trozos/);
  });
});

describe("juntarTrozos", () => {
  const dejar = (trozo: number, pruebas: unknown[]) => {
    const hoja = archivoDeResultados(configuracion, trozo);
    mkdirSync(dirname(hoja), { recursive: true });
    writeFileSync(hoja, JSON.stringify({ pruebas }));
    return hoja;
  };

  it("une las hojas en la del paquete y borra las de los trozos, que el informe no espera", () => {
    const hojas = [dejar(1, [{ nombre: "a" }]), dejar(2, [{ nombre: "b" }])];
    juntarTrozos(configuracion, [1, 2]);
    const junta = JSON.parse(readFileSync(archivoDeResultados(configuracion), "utf8"));
    assert.deepStrictEqual(junta, { pruebas: [{ nombre: "a" }, { nombre: "b" }] });
    for (const hoja of hojas) assert.isFalse(existsSync(hoja), hoja);
  });

  it("si falta la hoja de un trozo, frena y no deja la del paquete", () => {
    dejar(1, [{ nombre: "a" }]);
    assert.throws(() => juntarTrozos(configuracion, [1, 2]), /Faltan los resultados/);
    assert.isFalse(existsSync(archivoDeResultados(configuracion)));
  });
});

describe("el reporter, en un trozo", () => {
  it("deja su hoja aparte: dos trozos a la vez no se pisan", () => {
    const vacia = { allTests: () => [] } as unknown as Suite;
    const correr = (current: number) => {
      const r = new ReporterPlaywright();
      const shard = { current, total: 2 };
      r.onBegin({ configFile: configuracion, rootDir: raiz, shard } as FullConfig, vacia);
      return r;
    };
    const [uno, dos] = [correr(1), correr(2)];
    uno.onEnd();
    dos.onEnd();
    for (const trozo of [1, 2]) {
      assert.isTrue(existsSync(archivoDeResultados(configuracion, trozo)), `trozo ${trozo}`);
    }
    assert.isFalse(existsSync(archivoDeResultados(configuracion)));
  });
});
