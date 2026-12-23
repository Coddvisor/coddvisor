// El camino corto de una solicitud de solo documentos: solo puede saltarse las
// pruebas que no leen documentos, y ante la duda se revisa todo.
import { readFileSync } from "node:fs";
import { assert, describe, it } from "vitest";
import { esDocumento, paquetesSinMemoria, soloDocumentos } from "./solo-documentos.ts";

const leer = (ruta: string) => readFileSync(new URL(`../${ruta}`, import.meta.url), "utf8");
const turbo = JSON.parse(leer("turbo.json"));
const flujo = leer(".github/workflows/cimientos.yml");

describe("soloDocumentos", () => {
  it("la solicitud 378 (11-dic-2026), que repitió todas las pruebas, es de solo documentos", () => {
    assert.isTrue(
      soloDocumentos([
        "CLAUDE.md",
        "arquitectura/bases/07-primer-alcance.md",
        "arquitectura/funciones/2026-12-11-medios-de-cobro/plan.md",
        "arquitectura/requerimientos/RF-CAJ.md",
      ]),
    );
  });

  it("un solo archivo que no es documento, y se revisa todo", () => {
    for (const ruta of [
      "paquetes/base/src/a.ts",
      "paquetes/base/LEEME.md",
      "aplicaciones/talento/LEEME.md",
      "herramientas/solo-documentos.ts",
      ".github/workflows/cimientos.yml",
      ".claude/settings.json",
      "arquitectura/programa.mjs",
      "marca/colores.css",
      "marca/taller/gato/LEEME.md",
      "turbo.json",
      "package.json",
      "pnpm-lock.yaml",
    ]) {
      assert.isFalse(soloDocumentos(["CLAUDE.md", ruta]), ruta);
    }
  });

  it("RNF-PRI-06: el inventario de datos personales no es un documento: lo leen las pruebas de la base", () => {
    assert.isFalse(esDocumento("arquitectura/consultas/datos-personales.json"));
    assert.isFalse(soloDocumentos(["arquitectura/consultas/datos-personales.json"]));
    // Los demás JSON de arquitectura/ siguen siendo documentos.
    assert.isTrue(soloDocumentos(["arquitectura/consultas/destinatarios.json"]));
  });

  it("sin cambios no hay qué decidir: se revisa todo", () => {
    assert.isFalse(soloDocumentos([]));
  });
});

describe("lo que se salta no lee documentos", () => {
  it("ningún archivo compartido de turbo.json es un documento: las pruebas que lo leen se saltarían", () => {
    const compartidos: string[] = turbo.globalDependencies;
    // Una línea con «*» o «**» se prueba con un archivo de adentro.
    const deEjemplo = compartidos.flatMap((linea) => [
      linea.replace(/\*+/g, "x.md"),
      linea.replace(/\*+/g, "x.json"),
    ]);
    assert.deepStrictEqual(deEjemplo.filter(esDocumento), []);
  });

  it("los paquetes que leen todo el repositorio corren igual", () => {
    assert.deepStrictEqual(
      paquetesSinMemoria({
        pruebas: {},
        "@x/a#pruebas": { cache: false },
        "@x/b#pruebas": {},
        "@x/c#tipos": { cache: false },
      }),
      ["@x/a"],
    );
    assert.include(paquetesSinMemoria(turbo.tasks), "@coddvisor/textos");
  });

  it("ninguna prueba de punta a punta va sin memoria: el camino corto no la correría", () => {
    const sueltas = Object.entries(turbo.tasks as Record<string, { cache?: boolean }>)
      .filter(([nombre, tarea]) => nombre.endsWith("e2e") && tarea.cache === false)
      .map(([nombre]) => nombre);
    assert.deepStrictEqual(sueltas, []);
  });
});

describe("verificar:documentos", () => {
  it("hace lo mismo que verificar, salvo las tareas de Turbo", () => {
    const { verificar, "verificar:documentos": corto } = JSON.parse(leer("package.json")).scripts;
    assert.strictEqual(
      corto,
      verificar.replace(
        "turbo run tipos pruebas e2e",
        "node herramientas/solo-documentos.mjs pruebas",
      ),
    );
  });

  it("el flujo lo usa solo en una solicitud, y si no termina bien corre todo", () => {
    // Sin «base_ref», una solicitud apilada sobre otra se compararía con esa otra
    // rama: saldría en verde con el código de abajo sin probar, y al cambiarle la
    // base a main esta revisión no vuelve a correr.
    assert.match(
      flujo,
      /id: documentos\n\s+if: github\.event_name == 'pull_request' && github\.base_ref == 'main'\n\s+timeout-minutes: \d+\n\s+continue-on-error: true\n/,
    );
    // Las partes revisan todo salvo que el camino corto haya terminado bien:
    // ante cualquier otra respuesta, o ninguna, corren.
    assert.match(flujo, /documentos: \$\{\{ steps\.documentos\.outputs\.listo \}\}\n/);
    assert.match(flujo, /needs: antes\n\s+if: needs\.antes\.outputs\.documentos != 'si'\n/);
  });

  it("RNF-PRO-08: baja también los flujos de la app de esa corrida de main: sin ellos el informe frena", () => {
    // Desde el 22-dic-2026, al entrar la app, el camino corto falló en su último paso
    // («falta RESULTADOS_DE_FLUJOS») y cada solicitud de documentos corrió todo.
    const desde = flujo.indexOf("- id: documentos");
    const paso = flujo.slice(desde, flujo.indexOf("\n  partes:", desde));
    const baja = paso.indexOf(
      'gh run download "$corrida" --repo "$GITHUB_REPOSITORY" --name resultados-de-flujos',
    );
    const nombra = paso.indexOf("export RESULTADOS_DE_FLUJOS=");
    const corre = paso.indexOf("pnpm verificar:documentos");
    assert.isAbove(baja, -1);
    assert.isAbove(nombra, baja);
    assert.isAbove(corre, nombra);
  });

  it("main guarda los resultados de cada grupo de paquetes de pnpm-workspace.yaml", () => {
    const grupos = [
      ...leer("pnpm-workspace.yaml").matchAll(/^\s*-\s*["']?([\w./-]+)\/\*["']?\s*$/gm),
    ].map(([, grupo]) => grupo);
    assert.isNotEmpty(grupos);
    const faltan = grupos.filter((grupo) => !flujo.includes(` ${grupo}/*/.resultados/*.json\n`));
    assert.deepStrictEqual(faltan, []);
  });
});
