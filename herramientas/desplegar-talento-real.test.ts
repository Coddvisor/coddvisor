// R9 T42: el flujo que publica la web real de Talento (.github/workflows/
// desplegar-talento-real.yml). Se lee como texto: cada prueba busca una
// garantía que el plan pide (arquitectura/talento/rondas/r9-entorno-de-prueba,
// plan, «El mismo Worker», y decisión 17). Nada de esto corre contra
// Cloudflare ni contra Supabase: el flujo corre en GitHub, cuando terminan los
// cimientos de main o a mano. Desde el 30-dic-2026 publica la versión más nueva en
// verde, y una unión no cancela a otra (arquitectura/funciones/
// 2026-12-30-talento-publica-lo-mas-nuevo-en-verde/).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, matchesGlob } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { BASES } from "../paquetes/base/bases.ts";
import {
  LIMITES_DEL_REPARTIDOR,
  VARIABLES,
} from "../sistema/aplicaciones/repartidor/configuracion.ts";
import { leerEntornoDeTalento } from "../sistema/aplicaciones/repartidor/repartidor.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
/** Lo que publica Talento. Es de sistema/, sin tipos: se carga por su dirección. */
const { RUTAS_DE_TALENTO } = (await import(
  new URL("../sistema/herramientas/desplegar/rutas-de-talento.mjs", import.meta.url).href
)) as { RUTAS_DE_TALENTO: readonly string[] };
const flujo = readFileSync(join(raiz, ".github/workflows/desplegar-talento-real.yml"), "utf8");

/** El bloque de un trabajo: desde «  nombre:» hasta el trabajo siguiente. */
function trabajo(texto: string, nombre: string): string {
  const lineas = texto.split("\n");
  const desde = lineas.indexOf(`  ${nombre}:`);
  if (desde < 0) return "";
  const hasta = lineas.findIndex((l, i) => i > desde && /^ {2}[\w-]+:\s*$/.test(l));
  return lineas.slice(desde, hasta < 0 ? undefined : hasta).join("\n");
}

/** Los trabajos que un trabajo espera («needs»), en una sola línea o entre corchetes. */
function necesita(bloque: string): string[] {
  const linea = /^ {4}needs: (.+)$/m.exec(bloque)?.[1] ?? "";
  return linea
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean);
}

const elegir = trabajo(flujo, "elegir");
const anotar = trabajo(flujo, "anotar");
const desplegar = trabajo(flujo, "desplegar");
const cerrar = trabajo(flujo, "cerrar");
const pasos = desplegar.split(/\n {6}- /).slice(1);
const indice = (patron: RegExp) => pasos.findIndex((p) => patron.test(p));

/** Los nombres que el plan fija para el entorno «talento» (A2). */
const VARIABLES_DEL_ENTORNO = [
  "TALENTO_ORIGEN",
  "TALENTO_REGION",
  "TALENTO_SUPABASE_PROYECTO",
  "CLOUDFLARE_ACCOUNT_ID",
  // Con él se cuentan las visitas y el equipo ve sus cifras (R13, T26, RF-TAL-24).
  "TALENTO_PAIS",
];
const SECRETOS_DEL_ENTORNO = [
  "GOOGLE_CLIENTE_ID",
  "GOOGLE_CLIENTE_SECRETO",
  "TALENTO_MIGRAR_CONEXION",
  "SUPABASE_ACCESS_TOKEN",
  "CLOUDFLARE_API_TOKEN",
  "TALENTO_CORREO_COLA",
  "TALENTO_REPARTIDOR_SECRETO",
];

describe("RNF-SEG-01: quién puede correr el flujo", () => {
  it("RNF-SEG-01: lo despierta el final de los cimientos en main, o una persona, y ningún otro disparador", () => {
    const disparadores = flujo.slice(flujo.indexOf("\non:"), flujo.indexOf("\npermissions:"));
    assert.deepEqual(
      [...disparadores.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]),
      ["workflow_run", "workflow_dispatch"],
    );
    assert.match(
      disparadores,
      /^ {2}workflow_run:\n {4}workflows: \["Cimientos del monorepo"\]\n {4}types: \[completed\]\n {4}branches: \[main\]$/m,
    );
  });

  // Este arranque corre siempre como main y con las llaves al alcance, también si lo
  // despierta la revisión de una solicitud de otra persona, y su rama puede llamarse main.
  it("RNF-SEG-02: el aviso de una solicitud o de otro repositorio no hace nada", () => {
    const condicion = /^ {4}if: >-\n((?: {6}.*\n)+)/m.exec(elegir)?.[1] ?? "";
    assert.strictEqual(
      condicion.replace(/\s+/g, " ").trim(),
      "github.ref == 'refs/heads/main' && (github.event_name == 'workflow_dispatch' || " +
        "(github.event.workflow_run.head_repository.full_name == github.repository && " +
        "(github.event.workflow_run.event == 'push' || github.event.workflow_run.event == 'schedule')))",
    );
    // Del aviso no se toma nada más: ni la versión ni un nombre.
    const sinComentarios = flujo.replace(/^\s*#.*\n/gm, "");
    assert.notInclude(sinComentarios.replace(condicion, ""), "github.event.");
  });

  it("RNF-SEG-02: a mano desde otra rama no corre ningún trabajo", () => {
    for (const [nombre, bloque] of Object.entries({ elegir, anotar, desplegar, cerrar }))
      assert.match(
        bloque,
        /^ {4}if: (?:>-\n {6}|always\(\) && )?github\.ref == 'refs\/heads\/main' && /m,
        nombre,
      );
  });

  it("RNF-SEG-01: el trabajo que publica corre en el entorno «talento», y es el único", () => {
    assert.match(desplegar, /^ {4}environment: talento$/m);
    assert.match(desplegar, /^ {4}timeout-minutes: \d+$/m);
    for (const [nombre, bloque] of Object.entries({ elegir, anotar, cerrar }))
      assert.notMatch(bloque, /secrets\.|vars\.|^ {4}environment:/m, nombre);
  });

  it("RNF-SEG-02: solo «anotar» y «cerrar» escriben, y solo la anotación, sin bajar código", () => {
    const arriba = flujo.slice(0, flujo.indexOf("\njobs:"));
    assert.match(arriba, /^permissions:\n {2}contents: read$/m);
    assert.deepEqual(flujo.match(/^ +[a-z-]+: write$/gm), [
      "      deployments: write",
      "      deployments: write",
    ]);
    for (const bloque of [anotar, cerrar]) {
      assert.match(bloque, /^ {4}permissions:\n {6}deployments: write\n {4}\w/m);
      assert.notMatch(bloque, /uses:/);
    }
    assert.notMatch(flujo, /id-token/);
  });

  // Hasta el 30-dic-2026, cada unión cancelaba la espera de la anterior, y en una racha
  // no se publicaba ninguna.
  it("la corrida entera hace fila, sin cancelar a otra ni perder turnos, y publicar comparte la suya con las migraciones", () => {
    const arriba = flujo.slice(0, flujo.indexOf("\njobs:"));
    assert.match(
      arriba,
      /^concurrency:\n {2}group: talento-publicacion\n {2}cancel-in-progress: false\n {2}queue: max$/m,
    );
    assert.match(
      desplegar,
      /^ {4}concurrency:\n {6}group: talento-real\n {6}cancel-in-progress: false\n {6}queue: max$/m,
    );
    assert.lengthOf(flujo.match(/^ *concurrency:$/gm) ?? [], 2);
    assert.notMatch(flujo, /cancel-in-progress: true/);
  });

  it("RNF-SEG-01: las acciones de afuera van fijadas por su huella", () => {
    const usos = [...flujo.matchAll(/^\s+- uses: (\S+)|^\s+uses: (\S+)/gm)].map(
      (m) => m[1] ?? m[2] ?? "",
    );
    assert.isAbove(usos.length, 0);
    for (const uso of usos)
      assert.match(uso, /@[0-9a-f]{40}$/, `${uso} no está fijada por su huella`);
  });
});

// El 22-dic-2026 publicó #598 y #608 con main en rojo. Desde entonces solo sale una versión
// con los cimientos en verde; desde el 30-dic-2026 la elige elegir-version.mjs, que tiene sus
// propias pruebas. Aquí se mira que el flujo le haga caso. Las que no llevan código cuidan
// RNF-PRO-01, que se acredita con su constancia y no con una prueba.
describe("publica la versión que se eligió, y solo esa", () => {
  const elegirVersion = "elegir-version.mjs desplegar-talento-real.yml talento-version";

  it("RNF-PRO-05: mira si hay algo que publicar; solo entonces espera a las migraciones de Talento, y elige otra vez", () => {
    const delTrabajo = elegir.split(/\n {6}- /).slice(1);
    assert.deepEqual(
      delTrabajo.flatMap((p) => /desplegar\/([a-z-]+\.mjs .*)$/m.exec(p)?.[1] ?? []),
      [elegirVersion, "esperar-al-flujo.mjs migraciones-talento.yml --todas", elegirVersion],
    );
    for (const paso of delTrabajo.slice(-2))
      assert.match(paso, /^ {8}if: steps\.antes\.outputs\.publicar == 'true'$/m);
    assert.match(delTrabajo.at(-1) ?? "", /^ {8}id: despues$/m);
    for (const salida of ["publicar", "version"])
      assert.include(elegir, `${salida}: \${{ steps.despues.outputs.${salida} }}`);
    assert.match(elegir, /^ {10}fetch-depth: 0$/m);
  });

  it("nada da por buena una revisión que falló", () => {
    assert.notMatch(flujo, /continue-on-error/);
    for (const bloque of [elegir, anotar, desplegar])
      assert.notMatch(bloque, /always\(\)|cancelled\(\)|failure\(\)/);
  });

  it("publica después de anotar, y baja la versión elegida y ninguna otra", () => {
    assert.deepEqual(necesita(anotar), ["elegir"]);
    assert.sameMembers(necesita(desplegar), ["elegir", "anotar"]);
    for (const bloque of [anotar, desplegar])
      assert.match(
        bloque,
        /^ {4}if: github\.ref == 'refs\/heads\/main' && needs\.elegir\.outputs\.publicar == 'true'$/m,
      );
    const bajadas = pasos.filter((p) => p.includes("actions/checkout@"));
    assert.lengthOf(bajadas, 1);
    assert.match(bajadas[0] ?? "", /^ {10}ref: \$\{\{ needs\.elegir\.outputs\.version \}\}$/m);
  });

  // Eran 17, y leían la salida de un paso que ya no existe: se habrían saltado todos y el
  // trabajo habría terminado en verde sin publicar.
  it("ningún paso de «desplegar» se salta: la única condición es la de no repetir", () => {
    assert.notInclude(flujo, "steps.vigente");
    const condiciones = [...desplegar.matchAll(/^ {6}(?:- | {2})if: (.*)$/gm)].map((m) => m[1]);
    assert.deepEqual(condiciones, ["github.run_attempt != 1"]);
  });

  // GitHub deja repetir solo lo que falló, con la versión de entonces: si después salió otra,
  // pondría la vieja encima.
  it("una corrida repetida ni anota, ni publica, ni cambia cómo terminó la anterior", () => {
    for (const bloque of [anotar, desplegar]) {
      const primero = bloque.split(/\n {6}- /)[1] ?? "";
      assert.match(
        primero,
        /if: github\.run_attempt != 1\n[\s\S]*Run workflow, rama main[\s\S]*exit 1/,
      );
    }
    assert.match(cerrar, /^ {4}if: .*github\.run_attempt == 1/m);
    // Ningún aviso manda a repetirla.
    assert.notMatch(flujo.replace(/^\s*#.*\n/gm, ""), /vuelva a correr|corra este flujo/);
  });

  /** Corre el guion de un paso con un «gh» de mentira, que guarda lo que se le pidió. */
  function conGh(bloque: string, respuesta: string, env: Record<string, string>) {
    const guion = (bloque.split(/\n {8}run: \|\n/).at(-1) ?? "").split(/\n {2}#/)[0] ?? "";
    assert.notStrictEqual(guion, "");
    const gh = `gh() { echo "PIDE $*" >&2; case "$*" in *--input*) cat >&2 ;; esac; printf '%s' "$RESPUESTA"; }`;
    // Lo que el paso deja para los siguientes sale al final, por la salida.
    const salida = `GITHUB_OUTPUT="$(mktemp)"; trap 'cat "$GITHUB_OUTPUT"; rm -f "$GITHUB_OUTPUT"' EXIT`;
    return spawnSync("bash", ["-c", `${salida}\n${gh}\n${guion}`], {
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        GITHUB_REPOSITORY: "Coddvisor/coddvisor",
        RESPUESTA: respuesta,
        ...env,
      },
    });
  }

  it("anota sin mezclar ni pedir otras revisiones, y si GitHub contesta sin anotar, falla", () => {
    const VERSION = "a".repeat(40);
    const bien = conGh(anotar, JSON.stringify({ id: 7, sha: VERSION }), { VERSION });
    assert.strictEqual(bien.status, 0, bien.stderr);
    assert.strictEqual(bien.stdout, "id=7\n");
    const pedido = JSON.parse(bien.stderr.slice(bien.stderr.indexOf("{"))) as object;
    assert.deepInclude(pedido, {
      ref: VERSION,
      environment: "talento-version",
      auto_merge: false,
      required_contexts: [],
    });
    for (const respuesta of [
      '{"message":"Auto-merged main into topic"}',
      JSON.stringify({ id: 7, sha: "b".repeat(40) }),
    ])
      assert.notStrictEqual(conGh(anotar, respuesta, { VERSION }).status, 0, respuesta);
  });

  it("al final dice si salió bien, también si la publicación falló o se canceló", () => {
    assert.sameMembers(necesita(cerrar), ["anotar", "desplegar"]);
    assert.match(cerrar, /^ {4}if: always\(\) && .*needs\.anotar\.result == 'success'$/m);
    for (const [RESULTADO, estado] of [
      ["success", "success"],
      ["failure", "failure"],
      ["cancelled", "failure"],
      ["skipped", "failure"],
    ] as const) {
      const r = conGh(cerrar, "", { RESULTADO, ANOTACION: "7" });
      assert.strictEqual(r.status, 0, r.stderr);
      assert.match(r.stderr, new RegExp(`deployments/7/statuses -f state=${estado} `));
    }
  });

  // GitHub no deja repetir solo este trabajo (repetir una corrida no publica): sin
  // reintento, un tropiezo dejaría escrito «no salió bien» de una que sí salió.
  it("anotar cómo terminó se reintenta, y si no sale lo dice", () => {
    const con = (fallas: number) =>
      spawnSync(
        "bash",
        [
          "-c",
          `C="$(mktemp)"; trap 'rm -f "$C"' EXIT; sleep() { :; }; gh() { echo x >> "$C"; [ "$(wc -l < "$C")" -gt ${fallas} ]; }\n${cerrar.split(/\n {8}run: \|\n/).at(-1) ?? ""}`,
        ],
        {
          encoding: "utf8",
          env: {
            PATH: process.env.PATH,
            GITHUB_REPOSITORY: "Coddvisor/coddvisor",
            RESULTADO: "success",
            ANOTACION: "7",
          },
        },
      );
    assert.strictEqual(con(2).status, 0);
    const nunca = con(99);
    assert.strictEqual(nunca.status, 1);
    assert.match(nunca.stdout, /::error::No se pudo anotar.*«success»/);
  });

  it("ningún aviso manda a repetir la corrida", () => {
    assert.notMatch(flujo, /[Vv]uelva a correr/);
  });

  it("«Cimientos del monorepo» corre en cada unión a main, sin filtrar por rutas, y una vez al día", () => {
    const cimientos = readFileSync(join(raiz, ".github/workflows/cimientos.yml"), "utf8");
    assert.match(cimientos, /^name: Cimientos del monorepo$/m);
    const disparadores = cimientos.slice(
      cimientos.indexOf("\non:"),
      cimientos.indexOf("\npermissions:"),
    );
    assert.match(disparadores, /^ {2}push:\n {4}branches: \[main\]$/m);
    assert.match(disparadores, /^ {2}schedule:$/m);
    assert.notMatch(disparadores, /paths|branches-ignore|tags/);
  });
});

describe("RNF-PRO-05: unir algo solo del ERP no vuelve a publicar Talento (paso 7, D11)", () => {
  // Publicar toca la función y el Worker de la web real: un cambio que Talento
  // no lleva no debe correr ese riesgo.
  const rutas: readonly string[] = RUTAS_DE_TALENTO;
  const EXCLUSIONES_DEL_ERP = [
    "!paquetes/base/migraciones-gestion/**",
    "!paquetes/base/migraciones-gestion.*",
    "!paquetes/base/foto-gestion/**",
    "!paquetes/paises/pe/semillas-de-gestion.ts",
  ];
  const excluye = (archivo: string) =>
    rutas.some((r) => r.startsWith("!") && matchesGlob(archivo, r.slice(1)));

  it("RNF-PRO-05: publica si cambia la web, las funciones, el Worker o el propio flujo", () => {
    for (const ruta of [
      "aplicaciones/talento/**",
      "aplicaciones/servidor/**",
      "modulos/**",
      "paquetes/**",
      "sistema/herramientas/repartidor/**",
      "sistema/herramientas/desplegar/supabase.ts",
      ".github/workflows/desplegar-talento-real.yml",
    ])
      assert.include(rutas, ruta);
  });

  it("RNF-PRO-05: excluye la carpeta, el sello, la foto y la siembra del ERP, después de las rutas incluidas y antes de '!**/*.md', que sigue última", () => {
    // elegir-version.mjs se niega si una incluida va después de una que excluye.
    const ultimaIncluida = rutas.findLastIndex((r) => !r.startsWith("!"));
    const guias = rutas.indexOf("!**/*.md");
    assert.strictEqual(guias, rutas.length - 1, "'!**/*.md' sigue última");
    for (const exclusion of EXCLUSIONES_DEL_ERP) {
      const donde = rutas.indexOf(exclusion);
      assert.isAbove(donde, ultimaIncluida, `${exclusion} va después de las rutas incluidas`);
      assert.isBelow(donde, guias, `${exclusion} va antes de '!**/*.md'`);
    }
  });

  it("RNF-PRO-05: lo que es solo del ERP en bases.ts queda fuera, y lo de la base pública sigue publicando", () => {
    const carpetasDeTalento: readonly string[] = BASES["talento-comunidad"].carpetas;
    const soloDelErp = [
      ...BASES.gestion.carpetas
        .filter((c) => !carpetasDeTalento.includes(c))
        .map((c) => `paquetes/base/${c}/20270201000000_retira_talento.sql`),
      `paquetes/base/${BASES.gestion.sello}`,
      `paquetes/base/${BASES.gestion.correcciones}`,
      `paquetes/base/${BASES.gestion.foto}/nucleo.sql`,
      "paquetes/paises/pe/semillas-de-gestion.ts",
    ];
    for (const archivo of soloDelErp) assert.isTrue(excluye(archivo), `${archivo} publica Talento`);
    const deTalento = [
      ...carpetasDeTalento.map((c) => `paquetes/base/${c}/20270201000000_aviso.sql`),
      `paquetes/base/${BASES["talento-comunidad"].sello}`,
      `paquetes/base/${BASES["talento-comunidad"].correcciones}`,
      `paquetes/base/${BASES["talento-comunidad"].foto}/nucleo.sql`,
      "paquetes/base/bases.ts",
      "paquetes/paises/pe/semillas.ts",
    ];
    for (const archivo of deTalento)
      assert.isFalse(excluye(archivo), `${archivo} es de Talento y dejaría de publicarse`);
  });
});

describe("RNF-SEG-01: se niega fuera de sa-east-1", () => {
  it("RNF-SEG-01: la región se comprueba primero, antes de guardar un secreto o publicar algo", () => {
    const region = indice(/aplicaciones\/servidor\/src\/despliegue\/comprobar-region\.ts/);
    assert.isAtLeast(region, 0, "falta el paso que comprueba la región");
    const primerEfecto = indice(
      /supabase secrets set|supabase functions deploy|wrangler"? deploy|--secrets-file/,
    );
    assert.isAbove(
      primerEfecto,
      region,
      "algo se publica o se guarda antes de comprobar la región",
    );
    for (const nombre of ["TALENTO_SUPABASE_PROYECTO", "TALENTO_REGION", "SUPABASE_ACCESS_TOKEN"])
      assert.match(
        pasos[region] ?? "",
        new RegExp(`${nombre}: \\$\\{\\{ (secrets|vars)\\.${nombre} \\}\\}`),
      );
  });

  it("RNF-SEG-01: el paso de la región no ve el token de Cloudflare", () => {
    const region = indice(/comprobar-region\.ts/);
    assert.notMatch(pasos[region] ?? "", /CLOUDFLARE_API_TOKEN/);
  });
});

describe("RNF-SEG-01: los secretos", () => {
  it("RNF-SEG-01: solo se nombran las variables y los secretos del entorno «talento»", () => {
    for (const m of flujo.matchAll(/\$\{\{ vars\.([A-Z_]+) \}\}/g))
      assert.include(VARIABLES_DEL_ENTORNO, m[1], `la variable ${m[1]} no es del entorno talento`);
    for (const m of flujo.matchAll(/\$\{\{ secrets\.([A-Z_]+) \}\}/g))
      assert.include(SECRETOS_DEL_ENTORNO, m[1], `el secreto ${m[1]} no es del entorno talento`);
  });

  it("RNF-SEG-01: un secreto o una variable solo entra por «env», nunca dentro de una orden", () => {
    for (const linea of flujo.split("\n").filter((l) => /\$\{\{ (secrets|vars)\./.test(l)))
      assert.match(
        linea,
        /^\s+[A-Z_]+: \$\{\{ (secrets|vars)\.[A-Z_]+ \}\}$/,
        `fuera de «env»: ${linea.trim()}`,
      );
  });

  it("RNF-SEG-01: un solo paso ve el token de Cloudflare, y es el que publica el Worker", () => {
    const conToken = pasos.filter((p) => p.includes("secrets.CLOUDFLARE_API_TOKEN"));
    assert.strictEqual(conToken.length, 1);
    assert.match(conToken[0] ?? "", /wrangler"? deploy/);
  });

  // Hasta el 22-dic-2026 nacía uno nuevo en cada corrida: si algo fallaba entre
  // guardarlo en la función y publicar el Worker, los dos lados quedaban con
  // secretos distintos y /api respondía 403.
  it("RNF-SEG-01: el secreto del repartidor es el del entorno: ninguna corrida genera uno", () => {
    assert.notMatch(flujo, /openssl rand|urandom|randomBytes/);
    const paso = pasos[indice(/supabase secrets set/)] ?? "";
    assert.match(
      paso,
      /TALENTO_REPARTIDOR_SECRETO: \$\{\{ secrets\.TALENTO_REPARTIDOR_SECRETO \}\}/,
    );
    assert.match(paso, /REPARTIDOR_SECRETO/);
    assert.match(paso, /CODDVISOR_TALENTO_SECRETO/);
    assert.match(paso, /umask 077|chmod 600/);
    assert.match(paso, /secrets\.SUPABASE_ACCESS_TOKEN/);
    assert.notMatch(paso, /CLOUDFLARE_API_TOKEN/);
    // Nunca se escribe en el registro, ni en el entorno de los pasos siguientes.
    assert.notMatch(paso, /echo[^\n]*TALENTO_REPARTIDOR_SECRETO|GITHUB_ENV|GITHUB_OUTPUT|set -x/);
  });

  /** El secreto más corto con que la puerta, el Worker, atiende. */
  const MINIMO_DE_LA_PUERTA = LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto;

  /** Corre el guion del paso que revisa las llaves, antes de publicar nada. */
  function revisar(secreto: string) {
    const paso = pasos[indice(/for nombre in GOOGLE_CLIENTE_ID/)] ?? "";
    const guion = paso.split(/\n {8}run: \|\n/)[1] ?? "";
    assert.notStrictEqual(guion, "");
    const r = spawnSync("bash", ["-c", guion], {
      encoding: "utf8",
      timeout: 10_000,
      env: {
        PATH: process.env.PATH,
        TALENTO_ORIGEN: "https://talento.coddvisor.test",
        GOOGLE_CLIENTE_ID: "cliente-de-prueba",
        GOOGLE_CLIENTE_SECRETO: "secreto-de-prueba",
        TALENTO_REPARTIDOR_SECRETO: secreto,
      },
    });
    return { estado: r.status, dicho: r.stdout };
  }

  it("RNF-SEG-02: sin el secreto del repartidor, o con uno corto o con caracteres que no caben, no se publica nada y no se dice su valor", () => {
    assert.strictEqual(revisar("a1_-".repeat(11)).estado, 0);
    // Los de caracteres que no caben ya tienen el largo: se niegan por el carácter.
    const largo = "a".repeat(MINIMO_DE_LA_PUERTA);
    for (const malo of ["", "a".repeat(31), `${largo} b`, `${largo}"`, `${largo}\n`, `${largo}ñ`]) {
      const { estado, dicho } = revisar(malo);
      assert.strictEqual(estado, 1, JSON.stringify(malo));
      assert.match(dicho, /::error::.*TALENTO_REPARTIDOR_SECRETO.*No se publica nada/);
      if (malo !== "") assert.notInclude(dicho, malo.trim());
    }
  });

  // Hasta el 28-dic-2026 el flujo aceptaba desde 32 y la puerta desde 43: con un
  // secreto de 32 a 42 se publicaba, y el Worker respondía 503 a todo, también a
  // la web. Se comparan el número y lo que la puerta hace con él.
  it("RNF-SEG-02: el flujo pide el mismo largo mínimo que la puerta, y su mensaje dice ese número", () => {
    const laPuertaLoAcepta = (secreto: string) => {
      const lectura = leerEntornoDeTalento({ [VARIABLES.secretoDeTalento]: secreto });
      assert.isTrue(lectura !== null && !lectura.ok, "sin lo demás, la lectura dice qué falta");
      const faltas = lectura !== null && !lectura.ok ? lectura.faltas : [];
      return !faltas.some((falta) => falta.startsWith(VARIABLES.secretoDeTalento));
    };
    for (const largo of [MINIMO_DE_LA_PUERTA - 1, MINIMO_DE_LA_PUERTA]) {
      const secreto = "a".repeat(largo);
      const acepta = largo === MINIMO_DE_LA_PUERTA;
      assert.strictEqual(laPuertaLoAcepta(secreto), acepta, `la puerta, con ${largo} caracteres`);
      assert.strictEqual(
        revisar(secreto).estado === 0,
        acepta,
        `el flujo, con ${largo} caracteres`,
      );
    }
    assert.include(revisar("").dicho, ` ${MINIMO_DE_LA_PUERTA} caracteres o más`);
  });

  it("RNF-SEG-01: el Worker recibe el mismo secreto por archivo, después de la función, con el token de Cloudflare y a nadie más", () => {
    const guardar = indice(/supabase secrets set/);
    const publicar = indice(/--secrets-file/);
    // Primero la función, después el Worker: el día que el secreto cambie, la
    // función nueva no puede salir después del Worker sin que se note.
    assert.isAbove(guardar, -1);
    assert.isAbove(publicar, guardar);
    const paso = pasos[publicar] ?? "";
    assert.match(paso, /secrets\.CLOUDFLARE_API_TOKEN/);
    assert.notMatch(paso, /SUPABASE_ACCESS_TOKEN|supabase /);
    assert.match(paso, /rm -f/);
    assert.notMatch(paso, /GITHUB_ENV|set -x/);
  });

  it("RNF-SEG-01: antes de publicar revisa, solo por nombre, que las llaves que no son de este flujo ya estén en Supabase", () => {
    const paso = pasos[indice(/supabase secrets list/)] ?? "";
    assert.isAbove(
      indice(/supabase secrets list/),
      -1,
      "falta la revisión de los secretos de la función",
    );
    for (const nombre of [
      "AUTENTICACION_SECRETO",
      "PORTERO_LLAVE",
      "SEGUNDO_PASO_LLAVE",
      "BASE_DE_DATOS_URL",
      "BASE_DE_DATOS_URL_AUTENTICACION",
      "TRABAJOS_SECRETO",
    ])
      assert.include(paso, nombre);
    assert.isBelow(indice(/supabase secrets list/), indice(/supabase functions deploy/));
  });
});

describe("RNF-SEG-01: lo que se publica", () => {
  it("RNF-SEG-01: arma la web real y las dos funciones, y no toca la maqueta ni el panel", () => {
    assert.isAbove(indice(/pnpm --filter @coddvisor\/talento construir/), -1);
    assert.isAbove(indice(/empaquetar-motor/), -1);
    // La guarda que se niega mientras la maqueta exista nombra sus archivos: es lo único que puede.
    const sinLaGuarda = flujo.replace(
      /- name: La maqueta ya no se publica sola[\s\S]*?(?=\n {6}# Lo primero con efectos)/,
      "",
    );
    assert.notMatch(
      sinLaGuarda,
      /prototipos\/talento|empaquetar\.py|app\.coddvisor\.com|CODDVISOR_ORIGEN/,
    );
  });

  it("RNF-SEG-01: despliega talento y trabajos sin pase de Supabase, con la puerta del repartidor", () => {
    for (const funcion of ["talento", "trabajos"])
      assert.match(
        flujo,
        new RegExp(`supabase functions deploy ${funcion}\\b[^\\n]*--no-verify-jwt`),
      );
  });

  it("RNF-SEG-01: Wrangler sale del candado del repartidor, sin correr programas al instalarse", () => {
    assert.match(
      desplegar,
      /cp sistema\/herramientas\/repartidor\/wrangler\/package\.json sistema\/herramientas\/repartidor\/wrangler\/package-lock\.json/,
    );
    assert.match(desplegar, /npm ci --ignore-scripts/);
  });

  it("RNF-SEG-01: arma la configuración del Worker con la herramienta de T38, la ensaya sin publicar y publica después", () => {
    assert.match(desplegar, /sistema\/herramientas\/repartidor\/construir-talento\.ts/);
    const ensayo = indice(/deploy --dry-run/);
    const publicar = indice(/--secrets-file/);
    assert.isAbove(ensayo, -1);
    assert.isAbove(publicar, ensayo, "el ensayo sin publicar va antes de publicar");
    assert.notMatch(pasos[ensayo] ?? "", /secrets\./, "el ensayo no ve ningún secreto");
  });

  it("RNF-SEG-01: no migra ni prepara la base, que son de otros flujos", () => {
    assert.notMatch(flujo, /migrar|preparar-talento|TALENTO_MIGRAR_CONEXION|paquetes\/base/);
  });
});

describe("RNF-SEG-01: la imagen con que se arman las funciones", () => {
  // El 25 y el 27-dic-2026 el registro por omisión, public.ecr.aws, respondió
  // «toomanyrequests» en los cinco intentos y no se publicó.
  it("RNF-SEG-01: se baja de ghcr.io, dicho una sola vez para las dos funciones", () => {
    const cabecera = desplegar.split(/\n {4}steps:\n/)[0] ?? "";
    assert.match(
      cabecera,
      /^ {4}env:\n(?: {6}.*\n)*? {6}SUPABASE_INTERNAL_IMAGE_REGISTRY: ghcr\.io$/m,
    );
    // Un paso que la redefina bajaría otra imagen después de cambiar el secreto.
    assert.lengthOf(flujo.match(/SUPABASE_INTERNAL_IMAGE_REGISTRY/g) ?? [], 1);
  });
});

describe("RNF-SEG-01: la comprobación al terminar", () => {
  const paso = pasos[indice(/\/api\/salud/)] ?? "";

  it("RNF-SEG-01: existe, es el último paso y no ve ningún secreto ni variable que no sea la dirección", () => {
    assert.notStrictEqual(paso, "");
    assert.strictEqual(indice(/\/api\/salud/), pasos.length - 1);
    assert.notMatch(paso, /secrets\./);
    assert.match(paso, /TALENTO_ORIGEN: \$\{\{ vars\.TALENTO_ORIGEN \}\}/);
  });

  it("RNF-SEG-01: la salud responde por el Worker", () => {
    assert.match(paso, /\$TALENTO_ORIGEN\/api\/salud/);
  });

  it("RNF-SEG-01: llamar la función directo, sin el secreto, da 403", () => {
    assert.match(paso, /\.supabase\.co\/functions\/v1\/talento\/api\/salud/);
    assert.match(paso, /403/);
  });

  it("RNF-SEG-01: la dirección responde la web real, con noindex, y no la maqueta", () => {
    assert.match(paso, /x-robots-tag: noindex/i);
    assert.match(paso, /data-producto="talento"/);
    assert.match(paso, /prototipo/);
  });

  // La portada responde bien aunque la función que arma la cabecera falle: un
  // aviso que no existe prueba a la vez la función, la ruta y las dos marcas.
  it("RF-TAL-31: el enlace de un aviso que no existe responde 404, con noindex y diciendo que ya no está", () => {
    const catalogo = JSON.parse(
      readFileSync(join(raiz, "paquetes/textos/catalogo/es-PE/talento.json"), "utf8"),
    ) as Record<string, string>;
    const noEsta = catalogo["talento.enlace.no_esta"] ?? "";
    assert.notStrictEqual(noEsta, "");
    assert.match(paso, /\$TALENTO_ORIGEN\/aviso\/no-existe/);
    assert.match(paso, /\[ "\$aviso" = 404 \]/);
    assert.match(paso, /noindex' "\$RUNNER_TEMP\/cabeceras-del-aviso"/);
    assert.include(paso, `grep -q '${noEsta}' "$RUNNER_TEMP/pagina-del-aviso"`);
    // Con --fail, curl no dejaría el cuerpo de un 404 para leerlo.
    const pedido = paso.split("\n").find((l) => l.includes("/aviso/no-existe")) ?? "";
    assert.notMatch(pedido, /--fail/);
  });

  /**
   * Corre el último paso tal cual, con un «curl» y un «sleep» de mentira: nada
   * sale de la computadora. `salud` y `aviso` son los estados que responden;
   * `cuerpoDelAviso`, lo que trae la página del aviso.
   */
  function comprobar(salud: number, aviso: number, cuerpoDelAviso = "Este aviso ya no está") {
    const guion = (paso.split(/\n {8}run: \|\n/)[1] ?? "").split("\n\n")[0] ?? "";
    assert.notStrictEqual(guion, "");
    const de_mentira = `
      RUNNER_TEMP="$(mktemp -d)"
      trap 'rm -rf "$RUNNER_TEMP"' EXIT
      sleep() { :; }
      curl() {
        local salida=/dev/null cabeceras=/dev/null url="\${@: -1}" estado=200 cuerpo="" decir=""
        while [ $# -gt 1 ]; do
          case "$1" in --output) salida="$2" ;; --dump-header) cabeceras="$2" ;; --write-out) decir=si ;; esac
          shift
        done
        case "$url" in
          */functions/v1/*) estado=403 ;;
          */api/salud) estado=${salud}; cuerpo='{"ok":true}' ;;
          */aviso/no-existe) estado=${aviso}; cuerpo='${cuerpoDelAviso}' ;;
          *) cuerpo='data-producto="talento"' ;;
        esac
        printf 'x-robots-tag: noindex\\n' > "$cabeceras"
        printf '%s' "$cuerpo" > "$salida"
        [ -z "$decir" ] || printf '%s' "$estado"
      }
    `;
    const r = spawnSync("bash", ["-c", `${de_mentira}\n${guion}`], {
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        TALENTO_ORIGEN: "https://talento.coddvisor.test",
        TALENTO_SUPABASE_PROYECTO: "proyecto-de-prueba",
      },
    });
    return { estado: r.status, dicho: r.stdout };
  }

  it("RF-TAL-31: con todo bien, la corrida termina en verde", () => {
    assert.strictEqual(comprobar(200, 404).estado, 0);
  });

  // La versión anterior del Worker no cambia la función que arma la cabecera.
  it("RF-TAL-31: si falla solo el enlace del aviso, pide revisar la función y no volver atrás", () => {
    const { estado, dicho } = comprobar(200, 200);
    assert.strictEqual(estado, 1);
    assert.match(dicho, /::error::.*aviso.*No vuelva a la versión anterior.*función talento/);
  });

  // Revisión adversaria: la puerta nunca responde un 5xx porque la función
  // falle (sale la web con 200), y un 404 sin el texto es la web sin sus
  // marcas. Las dos cosas son del Worker o de la web recién publicados, que la
  // versión anterior sí cambia: decir «no vuelva» dejaría roto el enlace que más
  // se toca, el que llega por Facebook o WhatsApp.
  it("RF-TAL-31: si el aviso falla por la puerta o la web (5xx, o 404 sin su texto), pide volver a la versión anterior", () => {
    for (const [aviso, cuerpo] of [
      [500, ""],
      [502, ""],
      [404, "<title>Talento</title>"],
    ] as const) {
      const { estado, dicho } = comprobar(200, aviso, cuerpo);
      assert.strictEqual(estado, 1, String(aviso));
      assert.notMatch(dicho, /No vuelva a la versión anterior/, `${String(aviso)} ${cuerpo}`);
      assert.match(dicho, /::error::.*Vuelva a la versión anterior/, `${String(aviso)} ${cuerpo}`);
    }
  });

  it("RNF-SEG-01: si falla la web o la salud, se sigue pidiendo volver a la versión anterior", () => {
    const { estado, dicho } = comprobar(500, 404);
    assert.strictEqual(estado, 1);
    assert.match(dicho, /::error::Talento no responde como debe\. Vuelva a la versión anterior/);
  });
});

describe("RNF-SEG-01: lo que la revisión adversaria encontró en el flujo", () => {
  it("RNF-SEG-01: la función talento se despliega al final, para que /api no quede cerrada mientras se arma trabajos", () => {
    assert.isAbove(indice(/supabase functions deploy trabajos/), -1);
    assert.isBelow(
      indice(/supabase functions deploy trabajos/),
      indice(/supabase functions deploy talento/),
    );
  });

  it("RNF-SEG-01: las acciones son las mismas versiones que usan los demás flujos", () => {
    const otros = readFileSync(join(raiz, ".github/workflows/cimientos.yml"), "utf8");
    for (const accion of ["actions/checkout", "actions/setup-node", "supabase/setup-cli"]) {
      const de = (texto: string) =>
        new Set([...texto.matchAll(new RegExp(`${accion}@([0-9a-f]{40})`, "g"))].map((m) => m[1]));
      for (const huella of de(flujo))
        assert.isTrue(
          de(otros).has(huella) || accion === "supabase/setup-cli",
          `${accion} usa otra huella que cimientos.yml`,
        );
    }
  });

  it("RNF-SEG-01: un valor que rompería el archivo de variables se rechaza antes de escribirlo, sin decir su valor", () => {
    // En su propio paso, antes de publicar nada: si no, «No se publica nada» sería falso.
    const donde = indice(/for nombre in GOOGLE_CLIENTE_ID/);
    assert.isAbove(donde, -1);
    assert.isBelow(donde, indice(/supabase functions deploy|supabase secrets set/));
    const paso = pasos[donde] ?? "";
    assert.notMatch(paso, /SUPABASE_ACCESS_TOKEN|CLOUDFLARE/);
    assert.match(paso, /for nombre in GOOGLE_CLIENTE_ID GOOGLE_CLIENTE_SECRETO TALENTO_ORIGEN/);
    assert.match(paso, /rompería el archivo de variables/);
    assert.match(paso, /GOOGLE_CLIENTE_ID/);
  });
});

describe("RNF-SEG-01: la maqueta no puede pisar la web real", () => {
  it("RNF-SEG-01: el flujo se niega si vuelve la configuración de la maqueta, que publicaba el mismo Worker sin sus variables", () => {
    const primerEfecto = indice(/supabase secrets set|supabase functions deploy|wrangler"? deploy/);
    const guarda = indice(/prototipos\/talento\/wrangler\.jsonc/);
    assert.isAtLeast(guarda, 0, "ningún paso revisa que la maqueta ya no se publique");
    assert.isBelow(guarda, primerEfecto);
    const paso = pasos[guarda] ?? "";
    assert.match(paso, /exit 1/);
    assert.notMatch(paso, /secrets\./);
  });
});

// El 22-dic-2026 el flujo guardó el secreto nuevo y, dos segundos después,
// Docker no pudo bajar la imagen con que se arman las funciones
// («toomanyrequests: Rate exceeded»). La corrida terminó ahí: la función ya
// rechazaba al Worker publicado y /api respondió 403 durante 21 minutos, hasta
// la publicación siguiente. Desde entonces lo que puede fallar por Docker se
// prueba antes de cambiar el secreto, y un tropiezo pasajero se reintenta.
describe("RNF-SEG-01: una falla pasajera de Docker no deja /api cerrada", () => {
  const trabajos = indice(/supabase functions deploy trabajos/);
  const guardar = indice(/supabase secrets set/);
  const talento = indice(/supabase functions deploy talento/);

  it("RNF-SEG-01: trabajos se despliega antes de cambiar el secreto: baja la imagen de Docker sin tocar la puerta de /api", () => {
    assert.isAbove(trabajos, -1, "falta el paso que despliega trabajos");
    assert.isBelow(
      trabajos,
      guardar,
      "el secreto cambia antes de saber si Docker arma una función",
    );
    assert.isBelow(guardar, talento, "talento arranca con el secreto nuevo, después de guardarlo");
    // Ese paso no cambia el secreto ni despliega la función que tiene la puerta.
    assert.notMatch(pasos[trabajos] ?? "", /secrets set|functions deploy talento|CLOUDFLARE/);
  });

  /**
   * Corre el guion de un paso con un «supabase» y un «sleep» de mentira: el
   * despliegue falla `fallas` veces y después sale bien. Nada sale de la computadora.
   */
  function correr(paso: string, fallas: number) {
    const guion = paso.split(/\n {8}run: \|\n/)[1] ?? "";
    assert.notStrictEqual(guion, "");
    const de_mentira = `
      cuenta="$(mktemp)"
      trap 'printf "intentos=%s esperas=%s" "$(wc -c < "$cuenta" | tr -d " ")" "$(cat "$esperas")"; rm -f "$cuenta" "$esperas"' EXIT
      esperas="$(mktemp)"
      sleep() { printf '%s ' "$1" >> "$esperas"; }
      supabase() {
        printf 'x' >> "$cuenta"
        [ "$(wc -c < "$cuenta")" -gt ${String(fallas)} ]
      }
    `;
    // Con tope: un bucle sin fin hace fallar la prueba, no la cuelga.
    const r = spawnSync("bash", ["-e", "-c", `${de_mentira}\n${guion}`], {
      encoding: "utf8",
      timeout: 10_000,
      env: { PATH: process.env.PATH, TALENTO_SUPABASE_PROYECTO: "proyecto-de-prueba" },
    });
    return { estado: r.status, dicho: r.stdout };
  }

  it("RNF-SEG-01: entre guardar el secreto y publicar el Worker va solo el despliegue de talento", () => {
    assert.strictEqual(talento, guardar + 1);
    assert.strictEqual(indice(/--secrets-file/), talento + 1);
  });

  // Después del último intento, cada segundo de espera es un segundo más de
  // /api en 403 antes de que la corrida se ponga roja.
  it("RNF-SEG-01: tras el último intento no espera ni promete otro: dice ya que falló", () => {
    for (const i of [trabajos, talento]) {
      const { estado, dicho } = correr(pasos[i] ?? "", 99);
      assert.strictEqual(estado, 1);
      assert.match(dicho, /intentos=5 esperas=20 40 60 80 $/);
      assert.strictEqual(dicho.match(/se intenta otra vez/g)?.length, 4);
    }
  });

  it("RNF-SEG-01: un tropiezo pasajero al desplegar se reintenta, en los dos pasos, y la corrida sigue", () => {
    for (const i of [trabajos, talento]) {
      const { estado, dicho } = correr(pasos[i] ?? "", 2);
      assert.strictEqual(estado, 0, dicho);
      assert.match(dicho, /intentos=3 esperas=20 40 $/);
    }
  });

  /** Corre el paso del Worker con un «wrangler» de mentira que falla `fallas` veces. */
  function publicarWorker(fallas: number) {
    const guion = (pasos[indice(/--secrets-file/)] ?? "").split(/\n {8}run: \|\n/)[1] ?? "";
    assert.notStrictEqual(guion, "");
    const de_mentira = `
      RUNNER_TEMP="$(mktemp -d)"
      mkdir -p "$RUNNER_TEMP/wrangler/node_modules/.bin"
      printf '#!/bin/sh\\nprintf x >> "%s/cuenta"\\n[ "$(wc -c < "%s/cuenta")" -gt ${String(fallas)} ]\\n' "$RUNNER_TEMP" "$RUNNER_TEMP" > "$RUNNER_TEMP/wrangler/node_modules/.bin/wrangler"
      chmod +x "$RUNNER_TEMP/wrangler/node_modules/.bin/wrangler"
      sleep() { :; }
    `;
    const r = spawnSync("bash", ["-c", `${de_mentira}\n${guion}`], {
      encoding: "utf8",
      timeout: 10_000,
      env: { PATH: process.env.PATH },
    });
    return { estado: r.status, dicho: r.stdout };
  }

  it("RNF-SEG-01: publicar el Worker reintenta un tropiezo, y si no sale dice que se corra otra vez", () => {
    assert.strictEqual(publicarWorker(2).estado, 0);
    const { estado, dicho } = publicarWorker(99);
    assert.strictEqual(estado, 1);
    assert.strictEqual(dicho.match(/se intenta otra vez/g)?.length, 2);
    assert.match(
      dicho,
      /::error::.*Worker.*403.*Lance una corrida nueva: .*Run workflow, rama main/,
    );
  });

  it("RNF-SEG-01: si trabajos no se despliega ni reintentando, termina en rojo diciendo que el secreto no cambió", () => {
    const { estado, dicho } = correr(pasos[trabajos] ?? "", 99);
    assert.strictEqual(estado, 1);
    assert.match(dicho, /::error::.*secreto no cambió.*\/api sigue atendiendo/);
  });

  // Con el mismo secreto en los dos lados, una falla aquí deja la versión
  // anterior atendiendo. Solo si en esa corrida el secreto cambió, /api cierra.
  it("RNF-SEG-01: si talento no se despliega ni reintentando, termina en rojo diciendo que sigue la versión anterior y cuándo no", () => {
    const { estado, dicho } = correr(pasos[talento] ?? "", 99);
    assert.strictEqual(estado, 1);
    assert.match(dicho, /::error::.*sigue atendiendo con la versión anterior/);
    assert.match(
      dicho,
      /cambiado TALENTO_REPARTIDOR_SECRETO.*403.*Lance una corrida nueva: .*Run workflow, rama main/,
    );
  });
});

describe("RF-TAL-24: la publicación le dice a la función en qué país opera Talento", () => {
  const guardar = pasos[indice(/^name: Guardar el secreto compartido/)] ?? "";

  it("RF-TAL-24: lo toma de la variable del entorno y lo guarda con los demás datos de la función", () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: es el texto del flujo.
    assert.include(guardar, "TALENTO_PAIS: ${{ vars.TALENTO_PAIS }}");
    assert.match(
      guardar,
      /printf 'TALENTO_PAIS="%s"\\n' "\$TALENTO_PAIS" >> "\$carpeta\/funcion\.env"/,
    );
    assert.isBelow(
      guardar.indexOf('"$TALENTO_PAIS" >>'),
      guardar.indexOf("supabase secrets set"),
      "se escribe antes de guardarlo",
    );
  });

  it("RF-TAL-24: si falta o está mal escrito lo avisa, y publica igual", () => {
    assert.include(guardar, '[[ "$TALENTO_PAIS" =~ ^[A-Z]{2}$ ]]');
    assert.match(guardar, /::warning::Falta la variable TALENTO_PAIS/);
    assert.notMatch(guardar, /TALENTO_PAIS[^\n]*\n\s*exit 1/);
  });
});
