// RNF-PRO-05 (R9, T35): el flujo «Migraciones de Talento». Se lee como texto:
// cada prueba busca lo que el plan pide (decisión 11).
//
// En una solicitud corre solo el ensayo, en la imagen de Supabase de la base
// real, sin secretos. En main corre además la migración de verdad, en el
// entorno «talento» (que solo abre main) y con el único secreto que la
// alcanza, TALENTO_MIGRAR_CONEXION.
import { readFileSync } from "node:fs";
import { join, matchesGlob } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { BASES } from "../paquetes/base/bases.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const leer = (ruta: string) => readFileSync(join(raiz, ruta), "utf8");

/** El bloque de un trabajo: desde «  nombre:» hasta el trabajo siguiente. */
function trabajo(flujo: string, nombre: string): string {
  const lineas = flujo.split("\n");
  const desde = lineas.indexOf(`  ${nombre}:`);
  if (desde < 0) return "";
  const hasta = lineas.findIndex((l, i) => i > desde && /^ {2}[\w-]+:\s*$/.test(l));
  return lineas.slice(desde, hasta < 0 ? undefined : hasta).join("\n");
}

const RUTA = ".github/workflows/migraciones-talento.yml";
const flujo = leer(RUTA);
const ensayar = trabajo(flujo, "ensayar");
const migrar = trabajo(flujo, "migrar");

/** Las rutas de un disparador («on.<disparador>.paths»), en su orden. */
function rutasDe(disparador: string): string[] {
  const disparadores = flujo.slice(0, flujo.indexOf("\npermissions:"));
  return [...trabajo(disparadores, disparador).matchAll(/^ {6}- '([^']+)'$/gm)].map(
    (m) => m[1] ?? "",
  );
}

/**
 * Lo que llega a la base pública, y lo que arma su lista de migraciones y su
 * siembra (plan del paso 7, D10). Un cambio en cualquiera de ellos se ensaya
 * en la solicitud y migra la base de Talento al unir.
 */
const LO_QUE_LLEGA_A_LA_BASE_PUBLICA = [
  "paquetes/base/migraciones/**",
  "paquetes/base/migraciones-comun/**",
  "paquetes/base/migraciones-talento-comunidad/**",
  "paquetes/base/migraciones.candado.json",
  "paquetes/base/bases.ts",
  "paquetes/base/aplicar.ts",
  "paquetes/base/candado.ts",
  "paquetes/base/sql.ts",
  "paquetes/base/migrar.ts",
  "paquetes/paises/pe/semillas.ts",
  "paquetes/paises/pe/distritos.json",
  "aplicaciones/servidor/src/migrar-talento.ts",
  ".github/workflows/migraciones-talento.yml",
];

/**
 * Un archivo de cada cosa que es solo de la base del ERP: su carpeta, su
 * sello, sus correcciones, su foto y su siembra. Salen de bases.ts, para que
 * un nombre nuevo no deje la prueba mirando otro.
 */
const carpetasDeTalento: readonly string[] = BASES["talento-comunidad"].carpetas;
const SOLO_DEL_ERP = [
  ...BASES.gestion.carpetas
    .filter((c) => !carpetasDeTalento.includes(c))
    .map((c) => `paquetes/base/${c}/20270201000000_retira_talento.sql`),
  `paquetes/base/${BASES.gestion.sello}`,
  `paquetes/base/${BASES.gestion.correcciones}`,
  `paquetes/base/${BASES.gestion.foto}/nucleo.sql`,
  "paquetes/paises/pe/semillas-de-gestion.ts",
];

/** El archivo y los de su carpeta que importa, uno tras otro, como rutas desde la raíz. */
function importadosPor(ruta: string, vistos = new Set<string>()): Set<string> {
  if (vistos.has(ruta)) return vistos;
  vistos.add(ruta);
  const carpeta = ruta.slice(0, ruta.lastIndexOf("/") + 1);
  for (const [, otro] of leer(ruta).matchAll(/from "\.\/([^"]+\.(?:ts|json))"/g))
    importadosPor(`${carpeta}${otro}`, vistos);
  return vistos;
}

describe("RNF-PRO-05: cuándo corre «Migraciones de Talento»", () => {
  it("RNF-PRO-05: corre en una solicitud, al unir a main y a mano, nunca con pull_request_target", () => {
    assert.match(flujo, /^name: Migraciones de Talento$/m);
    assert.match(flujo, /^ {2}pull_request:$/m);
    assert.match(flujo, /^ {2}push:\n {4}branches: \[main\]$/m);
    assert.match(flujo, /^ {2}workflow_dispatch:$/m);
    assert.match(flujo, /solo_mirar:/);
    assert.notMatch(flujo, /pull_request_target/);
  });

  it("RNF-PRO-05: solo mira cuando cambia algo que toca la base o el migrador", () => {
    for (const ruta of [
      "paquetes/base/migraciones/**",
      "paquetes/base/migraciones.candado.json",
      "paquetes/base/migrar.ts",
      "aplicaciones/servidor/src/migrar-talento.ts",
      ".github/workflows/migraciones-talento.yml",
    ]) {
      assert.include(flujo, `- '${ruta}'`, ruta);
    }
  });

  it("RNF-PRO-05: la solicitud y la unión miran lo mismo: lo despachado, lo común, lo de la base pública y lo que arma su lista y su siembra (paso 7, D10)", () => {
    const solicitud = rutasDe("pull_request");
    // Si al unir mirara algo que la solicitud no, ese cambio llegaría a la
    // base real sin su ensayo.
    assert.deepStrictEqual(rutasDe("push"), solicitud);
    for (const ruta of LO_QUE_LLEGA_A_LA_BASE_PUBLICA) assert.include(solicitud, ruta, ruta);
  });

  it("RNF-PRO-05: mira también lo que importa la siembra de la base pública: un cambio ahí cambia lo que siembra (paso 7, D10)", () => {
    const solicitud = rutasDe("pull_request");
    for (const ruta of importadosPor("paquetes/paises/pe/semillas.ts"))
      assert.include(solicitud, ruta, ruta);
  });

  it("RNF-PRO-05: la puerta del Perú que usa el migrador de Talento no carga la siembra del ERP, que va por la suya", () => {
    // Un error al cargar esa siembra frenaría la migración de Talento, y ni su
    // flujo ni su ensayo miran ese archivo.
    const { exports: puertas } = JSON.parse(leer("paquetes/paises/pe/package.json"));
    assert.strictEqual(puertas["./gestion"], "./semillas-de-gestion.ts");
    assert.notInclude(
      [...importadosPor("paquetes/paises/pe/publico.ts")],
      "paquetes/paises/pe/semillas-de-gestion.ts",
    );
  });

  it("RNF-PRO-05: ninguna ruta es del ERP ni un comodín que lo alcance: un cambio solo del ERP no migra la base de Talento (paso 7, D10)", () => {
    for (const disparador of ["pull_request", "push"]) {
      const rutas = rutasDe(disparador);
      assert.isNotEmpty(rutas, disparador);
      for (const ruta of rutas) {
        assert.notInclude(ruta, "migraciones-gestion", `${disparador}: ${ruta}`);
        assert.notMatch(ruta, /migraciones[^/]*\*/, `${disparador}: ${ruta} es un comodín`);
        for (const archivo of SOLO_DEL_ERP)
          assert.isFalse(
            matchesGlob(archivo, ruta),
            `${disparador}: ${ruta} arrancaría el flujo con ${archivo}`,
          );
      }
    }
  });

  it("RNF-PRO-05: lo único que lee es el código", () => {
    assert.match(flujo, /^permissions:\n {2}contents: read$/m);
  });

  it("RNF-PRO-05: una corrida a la vez sobre la base de Talento, y ninguna se cancela a la mitad; el ensayo no espera", () => {
    assert.match(
      migrar,
      /^ {4}concurrency:\n {6}group: talento-real\n {6}cancel-in-progress: false\n {6}queue: max$/m,
    );
    // El ensayo no toca ninguna base real: una solicitud no espera a una migración.
    assert.notMatch(ensayar, /concurrency:/);
    assert.notMatch(flujo, /^concurrency:/m);
  });
});

describe("RNF-PRO-05: el ensayo, en la imagen de Supabase y sin secretos", () => {
  it("RNF-PRO-05: usa la misma imagen, por su huella, que el ensayo de las bases", () => {
    const imagen = /image: (ghcr\.io\/supabase\/postgres:\S+@sha256:[0-9a-f]{64})/.exec(
      ensayar,
    )?.[1];
    assert.isDefined(imagen, "el ensayo no usa una imagen de Supabase fijada por su huella");
    assert.include(leer(".github/workflows/ensayo-en-supabase.yml"), imagen ?? "");
  });

  it("RNF-PRO-05: quien migra no es superusuario, como en Supabase", () => {
    assert.match(ensayar, /rolsuper/);
  });

  it("RNF-PRO-05: migra dos veces con --ensayo, y la segunda no aplica nada", () => {
    const veces = ensayar.match(/migrar-talento\.ts --ensayo/g) ?? [];
    assert.isAtLeast(veces.length, 2);
    assert.match(ensayar, /grep -q "No hay migraciones nuevas"/);
  });

  it("RNF-PRO-05: no ve ningún secreto ni ningún entorno", () => {
    assert.notMatch(ensayar, /secrets\./);
    assert.notMatch(ensayar, /^ {4}environment:/m);
    assert.notMatch(ensayar, /TALENTO_MIGRAR_CONEXION: \$\{\{/);
  });
});

describe("RNF-PRO-05: la migración de verdad, solo por main", () => {
  it("RNF-PRO-05: espera el ensayo y solo corre por main, nunca en una solicitud", () => {
    assert.notStrictEqual(migrar, "", "el flujo no tiene el trabajo migrar");
    assert.match(migrar, /^ {4}needs: ensayar$/m);
    assert.match(
      migrar,
      /^ {4}if: github\.ref == 'refs\/heads\/main' && github\.event_name != 'pull_request'$/m,
    );
  });

  it("RNF-PRO-05: corre en el entorno talento", () => {
    assert.match(migrar, /^ {4}environment: talento$/m);
  });

  it("RNF-PRO-05: el secreto de la conexión llega solo al paso que migra, no al que instala", () => {
    const pasos = migrar.split(/\n {6}- /);
    const conSecreto = pasos.filter((p) => p.includes("secrets.TALENTO_MIGRAR_CONEXION"));
    assert.strictEqual(conSecreto.length, 1);
    assert.match(conSecreto[0] ?? "", /migrar-talento\.ts/);
    assert.notMatch(conSecreto[0] ?? "", /pnpm install/);
    // Y el proyecto sale de la variable del entorno, no del texto del flujo.
    assert.match(migrar, /TALENTO_SUPABASE_PROYECTO: \$\{\{ vars\.TALENTO_SUPABASE_PROYECTO \}\}/);
  });

  it("RNF-PRO-05: «solo mirar» a mano llega al migrador", () => {
    assert.match(migrar, /inputs\.solo_mirar/);
    assert.match(migrar, /--solo-mirar/);
  });

  it("RNF-PRO-05: el secreto no se escribe en la línea de órdenes", () => {
    assert.notMatch(migrar, /migrar-talento\.ts[^\n]*TALENTO_MIGRAR_CONEXION/);
  });
});

describe("RNF-PRO-05: las acciones y la instalación", () => {
  it("RNF-PRO-05: cada acción va fijada a su huella, y el código no guarda credenciales", () => {
    for (const linea of flujo.split("\n").filter((l) => /^\s+- uses:/.test(l))) {
      assert.match(linea, /uses: [\w./-]+@[0-9a-f]{40} # v/, linea);
    }
    for (const trozo of flujo.split("actions/checkout").slice(1)) {
      assert.match(trozo.slice(0, 300), /persist-credentials: false/);
    }
  });

  it("RNF-PRO-05: instala sin correr programas ajenos", () => {
    assert.match(flujo, /pnpm install --frozen-lockfile --ignore-scripts/);
    assert.notMatch(flujo, /pnpm install(?! --frozen-lockfile --ignore-scripts)/);
  });
});
