// R9 T42: el flujo que publica la web real de Talento (.github/workflows/
// desplegar-talento-real.yml). Se lee como texto: cada prueba busca una
// garantía que el plan pide (arquitectura/talento/rondas/r9-entorno-de-prueba,
// plan, «El mismo Worker», y decisión 17). Nada de esto corre contra
// Cloudflare ni contra Supabase: el flujo corre en GitHub, al unir a main o a
// mano. Hasta el 17-dic-2026 corría solo a mano (decisión 17 de R9); desde
// entonces publica al unir, como el servicio y el repartidor
// (arquitectura/propuestas/publicar-al-unir.md).
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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

const desplegar = trabajo(flujo, "desplegar");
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
  // De quién llegan los códigos para entrar con el correo (R47, T45, RF-TAL-55).
  "CORREO_DE_CODIGOS_REMITENTE",
];
const SECRETOS_DEL_ENTORNO = [
  "GOOGLE_CLIENTE_ID",
  "GOOGLE_CLIENTE_SECRETO",
  "TALENTO_MIGRAR_CONEXION",
  "SUPABASE_ACCESS_TOKEN",
  "CLOUDFLARE_API_TOKEN",
  "TALENTO_CORREO_COLA",
  "TALENTO_REPARTIDOR_SECRETO",
  "CORREO_DE_CODIGOS_LLAVE",
];

describe("RNF-SEG-01: quién puede correr el flujo", () => {
  it("RNF-SEG-01: corre al unir a main un cambio de lo que publica, o a mano, y por ningún otro disparador", () => {
    const disparadores = flujo.slice(flujo.indexOf("\non:"), flujo.indexOf("\npermissions:"));
    assert.deepEqual(
      [...disparadores.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]),
      ["push", "workflow_dispatch"],
    );
    assert.match(
      disparadores,
      /^ {2}push:\n {4}branches: \[main\]\n {4}paths:\n/m,
      "solo al unir a main, y solo por sus rutas",
    );
  });

  it("RNF-SEG-01: al unir publica si cambia la web, las funciones o el Worker, y no por una guía", () => {
    const rutas = [
      ...flujo
        .slice(flujo.indexOf("    paths:"), flujo.indexOf("  workflow_dispatch:"))
        .matchAll(/^ {6}- '([^']+)'$/gm),
    ].map((m) => m[1]);
    for (const ruta of [
      "aplicaciones/talento/**",
      "aplicaciones/servidor/**",
      "modulos/**",
      "paquetes/**",
      "sistema/herramientas/repartidor/**",
      "sistema/herramientas/desplegar/supabase.ts",
      ".github/workflows/desplegar-talento-real.yml",
    ]) {
      assert.include(rutas, ruta);
    }
    assert.equal(
      rutas.at(-1),
      "!**/*.md",
      "una guía sola no publica, y la que se excluye va al final",
    );
  });

  it("RNF-SEG-01: antes de publicar espera a toda migración de Talento que corre en main, sin secretos", () => {
    const esperar = trabajo(flujo, "esperar-a-las-migraciones");
    assert.notStrictEqual(esperar, "", "falta el trabajo que espera a las migraciones");
    assert.match(
      esperar,
      /run: node herramientas\/desplegar\/esperar-al-flujo\.mjs migraciones-talento\.yml --todas$/m,
    );
    assert.notMatch(esperar, /secrets\.|environment:/);
    assert.include(necesita(desplegar), "esperar-a-las-migraciones");
  });

  it("RNF-SEG-01: el trabajo existe, solo corre desde main y en el entorno «talento»", () => {
    assert.notStrictEqual(desplegar, "", "falta el trabajo «desplegar»");
    assert.match(desplegar, /^ {4}if: github\.ref == 'refs\/heads\/main'$/m);
    assert.match(desplegar, /^ {4}environment: talento$/m);
    assert.match(desplegar, /^ {4}timeout-minutes: \d+$/m);
  });

  it("RNF-SEG-01: solo lee el repositorio, y una publicación a la vez sin cancelar a otra", () => {
    const arriba = flujo.slice(0, flujo.indexOf("\njobs:"));
    assert.match(arriba, /^permissions:\n {2}contents: read$/m);
    assert.notMatch(flujo, /contents: write|id-token/);
    // Cancelar la corrida reemplazada pide «actions: write»: solo «anotar», que no
    // ve ningún secreto ni corre código del repositorio.
    for (const nombre of ["esperar-a-las-migraciones", "desplegar"])
      assert.notMatch(trabajo(flujo, nombre), /actions: write/, nombre);
    // La fila «talento-real» va en el trabajo que publica, no en todo el flujo:
    // si no, la espera haría fila detrás de las migraciones a las que espera.
    assert.notMatch(arriba, /^concurrency:/m);
    assert.match(
      desplegar,
      /^ {4}concurrency:\n {6}group: talento-real\n {6}cancel-in-progress: false/m,
    );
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

// El 22-dic-2026 publicó #598 y #608 con main en rojo: solo esperaba a sus
// migraciones. Desde entonces espera también a «Cimientos del monorepo» de su
// misma versión, y publica solo si terminó en verde (esperar-al-flujo.mjs
// --en-verde). Por eso publicar tarda unos 15 minutos más. La revisión del
// mismo día agregó tres cosas: la espera más nueva cancela la de antes, nada da
// por buena una espera que falló, y las migraciones se miran al final.
describe("RNF-SEG-01: publica solo si «Cimientos del monorepo» terminó en verde en esa misma versión", () => {
  const esperar = trabajo(flujo, "esperar-a-los-cimientos");
  const anotar = trabajo(flujo, "anotar");

  const migraciones = trabajo(flujo, "esperar-a-las-migraciones");

  it("RNF-SEG-01: un trabajo aparte espera a los cimientos de esta versión, sin secretos ni entorno, y fuera de la fila «talento-real»", () => {
    assert.notStrictEqual(esperar, "", "falta el trabajo que espera a los cimientos");
    assert.match(
      esperar,
      /^ {8}run: node herramientas\/desplegar\/esperar-al-flujo\.mjs cimientos\.yml --en-verde$/m,
    );
    assert.match(esperar, /^ {4}if: github\.ref == 'refs\/heads\/main'$/m);
    assert.match(esperar, /^ {4}permissions:\n {6}contents: read\n {6}actions: read$/m);
    assert.notMatch(esperar, /secrets\.|vars\.|environment:|actions: write|group: talento-real/);
  });

  // En una racha de uniones, cada corrida esperaba a sus cimientos ocupando una
  // de las 20 máquinas de la organización y preguntando a GitHub con un cupo que
  // es de todo el repositorio; al final, sigue-vigente.mjs la cancelaba igual.
  it("RNF-SEG-01: la espera más nueva cancela la de una corrida anterior, que queda en gris sin ocupar una máquina", () => {
    assert.match(
      esperar,
      /^ {4}concurrency:\n {6}group: talento-espera-a-los-cimientos-\$\{\{ github\.ref \}\}\n {6}cancel-in-progress: true$/m,
    );
  });

  it("RNF-SEG-01: nada da por buena una espera que falló", () => {
    // Con continue-on-error, la espera terminaría «bien» con los cimientos en
    // rojo, y «desplegar» publicaría.
    for (const [nombre, bloque] of [
      ["esperar-a-los-cimientos", esperar],
      ["esperar-a-las-migraciones", migraciones],
      ["desplegar", desplegar],
    ])
      assert.notMatch(bloque, /continue-on-error/, nombre);
  });

  it("RNF-SEG-01: las migraciones se miran después de los cimientos, justo antes de publicar", () => {
    assert.deepEqual(necesita(migraciones), ["esperar-a-los-cimientos"]);
  });

  it("RNF-SEG-01: «desplegar» corre solo si las dos esperas terminaron bien: si una falla, no publica", () => {
    assert.sameMembers(necesita(desplegar), [
      "esperar-a-las-migraciones",
      "esperar-a-los-cimientos",
    ]);
    // Con always(), cancelled() o failure(), «desplegar» correría aunque una
    // espera fallara.
    assert.notMatch(desplegar, /always\(\)|cancelled\(\)|failure\(\)/);
  });

  it("RNF-SEG-01: «Cimientos del monorepo» corre en cada unión a main, sin filtrar por rutas: la espera siempre encuentra su corrida", () => {
    const cimientos = readFileSync(join(raiz, ".github/workflows/cimientos.yml"), "utf8");
    assert.match(cimientos, /^name: Cimientos del monorepo$/m);
    const disparadores = cimientos.slice(
      cimientos.indexOf("\non:"),
      cimientos.indexOf("\npermissions:"),
    );
    assert.match(disparadores, /^ {2}push:\n {4}branches: \[main\]$/m);
    assert.notMatch(disparadores, /paths|branches-ignore|tags/);
  });

  it("RNF-SEG-01: sigue cancelando en gris la corrida que reemplazó un cambio más nuevo", () => {
    // Después de las esperas, y antes de cualquier efecto, sigue-vigente.mjs
    // decide si publica; si no, «anotar» cancela la corrida.
    assert.match(desplegar, /^ {6}publicar: \$\{\{ steps\.vigente\.outputs\.publicar \}\}$/m);
    assert.deepEqual(necesita(anotar), ["desplegar"]);
    assert.match(anotar, /^ {4}if: needs\.desplegar\.outputs\.publicar == 'false'$/m);
    assert.match(
      anotar,
      /^ {8}run: gh run cancel "\$GITHUB_RUN_ID" --repo "\$GITHUB_REPOSITORY"$/m,
    );
  });
});

describe("RNF-PRO-05: unir algo solo del ERP no vuelve a publicar Talento (paso 7, D11)", () => {
  // Publicar toca la función y el Worker de la web real: un cambio que Talento
  // no lleva no debe correr ese riesgo.
  const rutas = [
    ...flujo
      .slice(flujo.indexOf("    paths:"), flujo.indexOf("  workflow_dispatch:"))
      .matchAll(/^ {6}- '([^']+)'$/gm),
  ].map((m) => m[1] ?? "");
  const EXCLUSIONES_DEL_ERP = [
    "!paquetes/base/migraciones-gestion/**",
    "!paquetes/base/migraciones-gestion.*",
    "!paquetes/base/foto-gestion/**",
    "!paquetes/paises/pe/semillas-de-gestion.ts",
  ];
  const excluye = (archivo: string) =>
    rutas.some((r) => r.startsWith("!") && matchesGlob(archivo, r.slice(1)));

  it("RNF-PRO-05: excluye la carpeta, el sello, la foto y la siembra del ERP, después de las rutas incluidas y antes de '!**/*.md', que sigue última", () => {
    // GitHub aplica las rutas en orden, y sigue-vigente.mjs se niega si una
    // incluida va después de una que excluye.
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
        // Sin los códigos por correo: GitHub los deja vacíos.
        CORREO_DE_CODIGOS_LLAVE: "",
        CORREO_DE_CODIGOS_REMITENTE: "",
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
    // Las exclusiones de paths (paso 7, D11) nombran paquetes/base solo para
    // que lo del ERP no publique Talento: nunca migran nada. Se miran aparte,
    // en «excluye la carpeta, el sello, la foto y la siembra del ERP».
    const sinLasExclusiones = flujo.replace(/^ {6}- '!paquetes\/[^']+'$/gm, "");
    assert.notMatch(
      sinLasExclusiones,
      /migrar|preparar-talento|TALENTO_MIGRAR_CONEXION|paquetes\/base/,
    );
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
  it("RNF-SEG-01: una corrida que esperó en la fila no publica una versión vieja encima de la nueva", () => {
    // GITHUB_SHA es el main del momento de pedir la corrida; con una fila larga o un
    // «Re-run», el código sería el viejo. Antes de cualquier efecto, sigue-vigente.mjs
    // mira si después llegó a main otro cambio de lo que este flujo publica.
    const primerEfecto = indice(/supabase secrets set|supabase functions deploy|wrangler"? deploy/);
    const vigente = indice(/sigue-vigente\.mjs desplegar-talento-real\.yml/);
    assert.isAtLeast(vigente, 0, "ningún paso compara la versión de la corrida con main");
    assert.isBelow(vigente, primerEfecto);
    const paso = pasos[vigente] ?? "";
    assert.match(paso, /\n\s+id: vigente\n/);
    assert.notMatch(paso, /secrets\./, "esa revisión no ve ningún secreto");
  });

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
    assert.match(dicho, /::error::.*Worker.*403.*[Vv]uelva a correr este flujo/);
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
    assert.match(dicho, /cambiado TALENTO_REPARTIDOR_SECRETO.*403.*[Vv]uelva a correr este flujo/);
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

// Las dos juntas encienden entrar con el correo y un código, y son el único interruptor
// (R47 de Talento, decisión 8 y T45). Se corren los guiones del flujo de verdad, con una
// CLI de Supabase falsa que anota lo que le piden.
describe("RF-TAL-55: la publicación enciende y apaga los códigos por correo", () => {
  const LLAVE = "re_llave_de_prueba";
  const REMITENTE = "Coddvisor Talento <codigos@correo.coddvisor.test>";
  const LAS_DOS = ["CORREO_DE_CODIGOS_LLAVE", "CORREO_DE_CODIGOS_REMITENTE"];
  const revisar = pasos[indice(/^name: Revisar las llaves antes de publicar/)] ?? "";
  const guardar = pasos[indice(/^name: Guardar el secreto compartido/)] ?? "";
  const guionDe = (paso: string) => paso.split(/\n {8}run: \|\n/)[1] ?? "";

  interface Llaves {
    llave?: string;
    remitente?: string;
  }
  const entorno = ({ llave = "", remitente = "" }: Llaves) => ({
    TALENTO_ORIGEN: "https://talento.coddvisor.test",
    TALENTO_PAIS: "PE",
    TALENTO_SUPABASE_PROYECTO: "proyecto-de-prueba",
    GOOGLE_CLIENTE_ID: "cliente-de-prueba",
    GOOGLE_CLIENTE_SECRETO: "secreto-de-prueba",
    TALENTO_REPARTIDOR_SECRETO: "a".repeat(43),
    CORREO_DE_CODIGOS_LLAVE: llave,
    CORREO_DE_CODIGOS_REMITENTE: remitente,
  });
  function revisarCon(llaves: Llaves) {
    const r = spawnSync("bash", ["-c", guionDe(revisar)], {
      encoding: "utf8",
      timeout: 10_000,
      env: { PATH: process.env.PATH, ...entorno(llaves) },
    });
    return { estado: r.status, dicho: r.stdout + r.stderr };
  }
  /** Corre el paso que guarda, con esos secretos ya en Supabase. */
  function guardarCon(llaves: Llaves, enSupabase: string[], falla = "") {
    const carpeta = mkdtempSync(join(tmpdir(), "talento-llaves-"));
    try {
      const cli = join(carpeta, "supabase");
      const lista = JSON.stringify(enSupabase.map((name) => ({ name, value: "resumen" })));
      writeFileSync(
        cli,
        `#!/bin/bash
echo "$*" >> "${carpeta}/pedidos"
if [ "$2" = "${falla}" ]; then exit 1; fi
if [ "$2" = list ]; then echo '${lista}'; fi
if [ "$2" = set ]; then cat "\${@: -1}" > "${carpeta}/guardado"; fi
exit 0
`,
      );
      chmodSync(cli, 0o755);
      writeFileSync(join(carpeta, "guardado"), "");
      const r = spawnSync("bash", ["-c", guionDe(guardar)], {
        encoding: "utf8",
        timeout: 10_000,
        env: {
          ...entorno(llaves),
          PATH: `${carpeta}:${process.env.PATH}`,
          RUNNER_TEMP: carpeta,
          SUPABASE_ACCESS_TOKEN: "prueba",
        },
      });
      const pedidos = readFileSync(join(carpeta, "pedidos"), "utf8").trim().split("\n");
      return {
        estado: r.status,
        dicho: r.stdout + r.stderr,
        guardado: readFileSync(join(carpeta, "guardado"), "utf8"),
        pedidos: pedidos.map((p) => p.split(" ")[1]),
        quitar: pedidos.find((p) => p.startsWith("secrets unset")) ?? "",
      };
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  }

  it("RF-TAL-55: ningún otro flujo las nombra", () => {
    const flujos = join(raiz, ".github/workflows");
    const conEllas = readdirSync(flujos).filter((f) =>
      readFileSync(join(flujos, f), "utf8").includes("CORREO_DE_CODIGOS"),
    );
    assert.deepEqual(conEllas, ["desplegar-talento-real.yml"]);
    const pasosConEllas = pasos.filter((p) => p.includes("CORREO_DE_CODIGOS_"));
    assert.deepEqual(pasosConEllas, [revisar, guardar], "y en este, solo los dos que las usan");
  });

  it("RF-TAL-55: con las dos, las guarda en la función y no quita nada", () => {
    const llaves = { llave: LLAVE, remitente: REMITENTE };
    assert.strictEqual(revisarCon(llaves).estado, 0);
    const r = guardarCon(llaves, LAS_DOS);
    assert.strictEqual(r.estado, 0, r.dicho);
    assert.include(r.guardado, `CORREO_DE_CODIGOS_LLAVE="${LLAVE}"\n`);
    assert.include(r.guardado, `CORREO_DE_CODIGOS_REMITENTE="${REMITENTE}"\n`);
    assert.include(r.guardado, 'GOOGLE_CLIENTE_ID="cliente-de-prueba"\n');
    assert.strictEqual(r.quitar, "");
    assert.notInclude(r.dicho, LLAVE);
    assert.include(r.dicho, "un código: encendido.");
    // Si no se pudo guardar, no dice que quedó encendido.
    const mal = guardarCon(llaves, LAS_DOS, "set");
    assert.notStrictEqual(mal.estado, 0);
    assert.notInclude(mal.dicho, "encendido");
  });

  it("RF-TAL-55: sin ellas, el flujo termina bien, no guarda ninguna y no avisa de más", () => {
    const { estado, dicho } = revisarCon({});
    assert.strictEqual(estado, 0);
    assert.notMatch(dicho, /::(warning|error)::/);
    const r = guardarCon({}, ["GOOGLE_CLIENTE_ID"]);
    assert.strictEqual(r.estado, 0, r.dicho);
    assert.notInclude(r.guardado, "CORREO_DE_CODIGOS");
    assert.include(r.guardado, 'GOOGLE_CLIENTE_ID="cliente-de-prueba"\n');
    assert.strictEqual(r.quitar, "", "no había nada que quitar");
  });

  it("RF-TAL-55: quitar cualquiera de las dos en GitHub apaga: se quitan de la función las que tenga", () => {
    for (const llaves of [{}, { llave: LLAVE }, { remitente: REMITENTE }]) {
      const r = guardarCon(llaves, [...LAS_DOS, "GOOGLE_CLIENTE_ID"]);
      assert.strictEqual(r.estado, 0, r.dicho);
      assert.notInclude(r.guardado, "CORREO_DE_CODIGOS");
      for (const una of LAS_DOS) assert.include(r.quitar, una);
      assert.notInclude(r.quitar, "GOOGLE");
      assert.include(r.quitar, "--yes", "nadie contesta la pregunta de la CLI");
      assert.include(r.dicho, "un código: apagado.");
    }
    const { quitar } = guardarCon({}, ["CORREO_DE_CODIGOS_LLAVE"]);
    assert.notInclude(quitar, "CORREO_DE_CODIGOS_REMITENTE");
  });

  it("RF-TAL-55: si no se pueden quitar, la corrida falla antes de tocar el secreto del repartidor", () => {
    for (const falla of ["list", "unset"]) {
      const r = guardarCon({}, LAS_DOS, falla);
      assert.notStrictEqual(r.estado, 0, falla);
      assert.notInclude(r.pedidos, "set", falla);
    }
  });

  it("RF-TAL-55: con una sola, avisa cuál falta y publica con el correo apagado", () => {
    for (const [llaves, falta] of [
      [{ llave: LLAVE }, "CORREO_DE_CODIGOS_REMITENTE"],
      [{ remitente: REMITENTE }, "CORREO_DE_CODIGOS_LLAVE"],
      // Mal escrito no impide apagar quitando la llave.
      [{ remitente: "Coddvisor" }, "CORREO_DE_CODIGOS_LLAVE"],
    ] as const) {
      const { estado, dicho } = revisarCon(llaves);
      assert.strictEqual(estado, 0);
      assert.match(dicho, new RegExp(`::warning::Falta ${falta}`));
    }
  });

  it("RF-TAL-55: una mal escrita no se publica, y no se dice la llave", () => {
    for (const llave of [
      "re_con espacio",
      're_con"comilla',
      "re_con$dinero",
      "re_dos\nlineas",
      "re_termina\n",
      "otra-llave",
    ]) {
      const { estado, dicho } = revisarCon({ llave, remitente: REMITENTE });
      assert.strictEqual(estado, 1, llave);
      assert.include(dicho, "CORREO_DE_CODIGOS_LLAVE");
      assert.notInclude(dicho, llave.split("\n")[0] ?? "");
    }
    for (const remitente of [
      "codigos@correo.coddvisor.test",
      "Coddvisor <sin-arroba>",
      "Coddvisor <a@b>",
      'Coddvisor "Talento" <a@b.test>',
      "Coddvisor `x` <a@b.test>",
      "Coddvisor $X <a@b.test>",
      "Coddvisor\\n <a@b.test>",
      "Coddvisor <a@b.test>\n",
      "Coddvisor <a@b.test> <c@d.test>",
      "Coddvisor <a@b.test,c>",
      "Coddvisor <a@b.test.>",
      " <a@b.test>",
      "Coddvisor\u001b <a@b.test>",
    ]) {
      const { estado, dicho } = revisarCon({ llave: LLAVE, remitente });
      assert.strictEqual(estado, 1, remitente);
      assert.include(dicho, "CORREO_DE_CODIGOS_REMITENTE");
    }
  });
});
