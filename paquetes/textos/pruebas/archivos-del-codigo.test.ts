// Qué archivos leen las pruebas de este paquete que recorren el repositorio. Arreglo del 30-dic-2026:
// entraban también en lo que se genera solo (dist/, test-results/). Si otra corrida borraba esas
// carpetas entre el listado y la lectura, la prueba fallaba con ENOENT sin que nada estuviera roto.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, assert, beforeEach, describe, it } from "vitest";
import { archivosDelCodigo, RAIZ, sinVariablesDeGit } from "./archivos-del-codigo.ts";

describe("los archivos del código que recorren las pruebas de textos", () => {
  // Un repositorio de mentira con el .gitignore de verdad: así la prueba no depende de lo que haya
  // construido quien la corre, y falla si una carpeta generada deja de estar en esa lista.
  let raiz: string;
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: raiz, env: sinVariablesDeGit() });
  const escribir = (...rutas: string[]) => {
    for (const ruta of rutas) {
      mkdirSync(dirname(join(raiz, ruta)), { recursive: true });
      writeFileSync(join(raiz, ruta), "export {};\n");
    }
  };

  beforeEach(() => {
    raiz = mkdtempSync(join(tmpdir(), "archivos-del-codigo-"));
    git("init", "-q");
    copyFileSync(join(RAIZ, ".gitignore"), join(raiz, ".gitignore"));
    escribir("aplicaciones/web/src/inicio.tsx", "modulos/ventas/publico.ts");
    git("add", "-A");
  });
  afterEach(() => rmSync(raiz, { recursive: true, force: true }));

  it("no entran en una carpeta generada, de las que ignora .gitignore", () => {
    escribir(
      "aplicaciones/web/dist/assets/inicio.ts",
      "aplicaciones/web/dist-ensayo/inicio.ts",
      "aplicaciones/web/test-results/entrar/captura.tsx",
      "aplicaciones/web/playwright-report/informe.ts",
      "aplicaciones/web/node_modules/react/index.ts",
      "aplicaciones/movil/android/app.ts",
      "aplicaciones/servidor/supabase/functions/api/index.ts",
      "modulos/ventas/coverage/publico.ts",
    );
    assert.deepStrictEqual(archivosDelCodigo(["aplicaciones", "modulos"], raiz), [
      "aplicaciones/web/src/inicio.tsx",
      "modulos/ventas/publico.ts",
    ]);
  });

  it("sí leen un archivo nuevo que git todavía no sigue, también con tildes en su nombre", () => {
    escribir("modulos/ventas/añadido.ts");
    assert.sameMembers(archivosDelCodigo(["modulos"], raiz), [
      "modulos/ventas/añadido.ts",
      "modulos/ventas/publico.ts",
    ]);
  });

  it("no piden un archivo que se borró y git todavía sigue", () => {
    escribir("modulos/ventas/nuevo.ts");
    rmSync(join(raiz, "modulos/ventas/publico.ts"));
    assert.deepStrictEqual(archivosDelCodigo(["modulos"], raiz), ["modulos/ventas/nuevo.ts"]);
  });

  it("fallan si una carpeta que deben leer no existe, en vez de no revisar nada", () => {
    assert.throws(() => archivosDelCodigo(["modulos", "se-mudo"], raiz), /se-mudo/);
  });
});
