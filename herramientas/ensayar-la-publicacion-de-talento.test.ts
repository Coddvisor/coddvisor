// El ensayo del camino C (T7): el flujo que dice qué versión de Talento se publicaría y no
// publica nada. Se lee como texto, igual que desplegar-talento-real.test.ts. El plan:
// arquitectura/funciones/2026-12-30-talento-publica-lo-mas-nuevo-en-verde/.
// Las que no llevan código cuidan RNF-PRO-01, que se acredita con su constancia y no con una prueba.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { assert, describe, it } from "vitest";

const ARCHIVO = "ensayar-la-publicacion-de-talento.yml";
const texto = readFileSync(new URL(`../.github/workflows/${ARCHIVO}`, import.meta.url), "utf8");
/** Sin los comentarios: lo que GitHub corre. */
const flujo = texto.replace(/^\s*#.*\n/gm, "");
const arriba = flujo.slice(0, flujo.indexOf("\njobs:"));

function trabajo(nombre: string): string {
  const desde = flujo.indexOf(`\n  ${nombre}:\n`);
  assert.isAtLeast(desde, 0, `falta el trabajo «${nombre}»`);
  const resto = flujo.slice(desde + 1);
  const hasta = resto.slice(1).search(/^ {2}[\w-]+:$/m);
  return hasta < 0 ? resto : resto.slice(0, hasta + 1);
}
const elegir = trabajo("elegir");
const anotar = trabajo("anotar");
/** Lo que corre cada paso: de «run:» hasta el paso siguiente. */
const ordenes = [...flujo.matchAll(/^ {8}run: ([\s\S]*?)(?=^ {6}- |^ {2}\S|(?![\s\S]))/gm)].map(
  (m) => m[1] ?? "",
);

describe("el ensayo arranca y hace fila como lo hará el de verdad", () => {
  it("lo despierta el final de los cimientos en main, o una persona, y nada más", () => {
    const disparadores = arriba.slice(arriba.indexOf("\non:"), arriba.indexOf("\npermissions:"));
    assert.deepEqual(
      [...disparadores.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]),
      ["workflow_run", "workflow_dispatch"],
    );
    assert.match(
      disparadores,
      /workflows: \["Cimientos del monorepo"\]\n {4}types: \[completed\]\n {4}branches: \[main\]/,
    );
    const cimientos = readFileSync(
      new URL("../.github/workflows/cimientos.yml", import.meta.url),
      "utf8",
    );
    assert.match(cimientos, /^name: Cimientos del monorepo$/m);
    assert.match(cimientos, /^ {2}push:\n {4}branches: \[main\]$/m);
    assert.match(cimientos, /^ {2}schedule:$/m);
  });

  it("la fila es de toda la corrida, no cancela y no pierde turnos", () => {
    assert.match(
      arriba,
      /^concurrency:\n {2}group: talento-ensayo-de-publicacion\n {2}cancel-in-progress: false\n {2}queue: max$/m,
    );
    assert.strictEqual(flujo.match(/concurrency:/g)?.length, 1);
  });

  it("RNF-PRO-05: mira si hay algo; solo entonces espera a las migraciones, y elige otra vez", () => {
    const pasos = elegir.split(/\n {6}- /).slice(1);
    const orden = pasos.flatMap((p) => /desplegar\/([a-z-]+\.mjs .*)$/m.exec(p)?.[1] ?? []);
    assert.deepEqual(orden, [
      `elegir-version.mjs ${ARCHIVO} talento-ensayo`,
      "esperar-al-flujo.mjs migraciones-talento.yml --todas",
      `elegir-version.mjs ${ARCHIVO} talento-ensayo`,
    ]);
    for (const paso of pasos.slice(-2))
      assert.include(paso, "if: steps.antes.outputs.publicar == 'true'");
    assert.match(elegir, /publicar: \$\{\{ steps\.despues\.outputs\.publicar \}\}/);
    assert.match(elegir, /fetch-depth: 0/);
    assert.notMatch(flujo, /continue-on-error/, "nada da por buena una espera que falló");
  });

  it("anota sin mezclar ni pedir otras revisiones, y no se repite", () => {
    assert.match(anotar, /auto_merge: false, required_contexts: \[\]/);
    assert.match(anotar, /environment: "talento-ensayo"/);
    assert.match(anotar, /^ {4}if: needs\.elegir\.outputs\.publicar == 'true'$/m);
    const primero = anotar.split(/\n {6}- /)[1] ?? "";
    assert.match(primero, /if: github\.run_attempt != 1[\s\S]*exit 1/);
  });

  it("si GitHub contesta sin haber anotado, falla", () => {
    const paso = ordenes.find((o) => o.includes("auto_merge")) ?? "";
    const correr = (respuesta: string) =>
      spawnSync(
        "bash",
        ["-c", `gh() { cat > /dev/null; printf '%s' "$RESPUESTA"; }\n${paso.replace(/^\|\n/, "")}`],
        {
          encoding: "utf8",
          env: {
            PATH: process.env.PATH,
            RESPUESTA: respuesta,
            VERSION: "a".repeat(40),
            GITHUB_REPOSITORY: "x/y",
            GITHUB_OUTPUT: "/dev/null",
            GITHUB_STEP_SUMMARY: "/dev/null",
          },
        },
      );
    const buena = { id: 7, sha: "a".repeat(40), creator: { login: "github-actions[bot]" } };
    const bien = correr(JSON.stringify(buena));
    assert.strictEqual(bien.status, 0, bien.stderr);
    assert.include(bien.stdout, "Quién firma la anotación: github-actions[bot]");
    assert.notStrictEqual(correr('{"message":"Auto-merged main into topic"}').status, 0);
    assert.notStrictEqual(correr(JSON.stringify({ ...buena, sha: "b".repeat(40) })).status, 0);
  });
});

describe("RNF-SEG-02: el ensayo no puede publicar ni llegar a una llave", () => {
  it("RNF-SEG-02: no nombra ninguna llave, ni el entorno «talento», ni una orden que publique", () => {
    assert.notMatch(flujo, /secrets\.|vars\.|id-token|contents: write|actions: write/);
    assert.notMatch(flujo, /^\s+environment: /m);
    assert.notMatch(flujo, /wrangler|supabase|cloudflare|pnpm|npm |group: talento-real/i);
  });

  it("RNF-SEG-02: el aviso de una solicitud o de otro repositorio no hace nada, ni a mano desde otra rama", () => {
    const condicion = (/^ {4}if: >-\n((?: {6}.*\n)+)/m.exec(elegir)?.[1] ?? "").replace(
      /\s+/g,
      " ",
    );
    assert.strictEqual(
      condicion.trim(),
      "github.ref == 'refs/heads/main' && (github.event_name == 'workflow_dispatch' || " +
        "(github.event.workflow_run.head_repository.full_name == github.repository && " +
        "(github.event.workflow_run.event == 'push' || github.event.workflow_run.event == 'schedule')))",
    );
    assert.match(anotar, /^ {4}needs: elegir$/m);
  });

  it("RNF-SEG-02: ninguna orden lleva un dato de afuera escrito dentro", () => {
    assert.isAtLeast(ordenes.length, 7);
    for (const orden of ordenes) assert.notInclude(orden, "${{");
    // El aviso solo se mira en la condición.
    assert.notInclude(flujo.replace(/^ {4}if: >-\n(?: {6}.*\n)+/m, ""), "github.event.");
  });

  it("RNF-SEG-02: solo «anotar» escribe, y no baja código", () => {
    assert.strictEqual(flujo.match(/: write/g)?.length, 1);
    assert.match(anotar, /^ {4}permissions:\n {6}deployments: write\n {4}env:/m);
    assert.notMatch(anotar, /uses:/);
    assert.match(elegir, /persist-credentials: false/);
  });

  it("RNF-SEG-02: las acciones de afuera van fijadas por su huella", () => {
    for (const m of flujo.matchAll(/uses: (\S+)/g)) assert.match(m[1] ?? "", /@[0-9a-f]{40}$/);
  });
});
