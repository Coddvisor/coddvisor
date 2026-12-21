// RNF-SEG-01 (R9, T46): el flujo «Aislamiento en la base de Talento». Se lee
// como texto: cada prueba busca lo que el plan pide.
//
// Es un flujo a mano: lo corre una persona del equipo, desde main, en el
// entorno «talento». Comprueba contra la base de Talento que ningún negocio ve
// lo de otro, sin dejar una fila escrita. En una solicitud que toca esas piezas
// corre solo su ensayo, en la imagen de Supabase y sin secretos.
import { readFileSync } from "node:fs";
import { join } from "node:path";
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

const flujo = leer(".github/workflows/aislamiento-talento.yml");
const ensayar = trabajo(flujo, "ensayar");
const probar = trabajo(flujo, "probar");
const PRUEBA = "vitest run pruebas/aislamiento.test.ts";

describe("RNF-SEG-01: cuándo corre «Aislamiento en la base de Talento»", () => {
  it("RNF-SEG-01: a mano; en una solicitud, solo su ensayo; nunca con pull_request_target", () => {
    assert.match(flujo, /^name: Aislamiento en la base de Talento$/m);
    assert.match(flujo, /^ {2}workflow_dispatch:$/m);
    assert.match(flujo, /^ {2}pull_request:$/m);
    assert.notMatch(flujo, /^ {2}push:/m);
    assert.notMatch(flujo, /pull_request_target/);
  });

  it("RNF-SEG-01: el ensayo corre cuando cambia la comprobación o una migración", () => {
    for (const ruta of [
      "aplicaciones/servidor/pruebas/aislamiento.test.ts",
      "aplicaciones/servidor/pruebas/aislamiento-en-talento.ts",
      "aplicaciones/servidor/src/conexion-de-talento.ts",
      "paquetes/base/migraciones/**",
      // Las ayudas que siembran también escriben en la base real.
      "paquetes/base/pruebas/**",
      "aplicaciones/servidor/pruebas/carreras/base-como-pglite.ts",
      ".github/workflows/aislamiento-talento.yml",
    ]) {
      assert.include(flujo, `- '${ruta}'`, ruta);
    }
  });

  it("RNF-SEG-01: el ensayo corre con cada carpeta que llega a la base pública, y con ninguna solo del ERP (paso 7)", () => {
    // Una migración común o de la base pública cambia la base de Talento: su
    // aislamiento se ensaya. La del ERP no la toca.
    const deTalento: readonly string[] = BASES["talento-comunidad"].carpetas;
    for (const carpeta of deTalento)
      assert.include(flujo, `- 'paquetes/base/${carpeta}/**'`, carpeta);
    for (const carpeta of BASES.gestion.carpetas.filter((c) => !deTalento.includes(c)))
      assert.notInclude(flujo, carpeta, carpeta);
  });

  it("RNF-SEG-01: solo lee el código", () => {
    assert.match(flujo, /^permissions:\n {2}contents: read$/m);
    assert.notMatch(flujo, /^concurrency:/m);
  });
});

describe("RNF-SEG-01: el ensayo, en la imagen de Supabase y sin secretos", () => {
  it("RNF-SEG-01: usa la imagen, por su huella, del ensayo de las bases", () => {
    const imagen = /^ {2}IMAGEN: (ghcr\.io\/supabase\/postgres:\S+@sha256:[0-9a-f]{64})$/m.exec(
      flujo,
    )?.[1];
    assert.isDefined(imagen, "el flujo no fija una imagen de Supabase por su huella");
    assert.include(leer(".github/workflows/ensayo-en-supabase.yml"), imagen ?? "");
    assert.match(ensayar, /config_file=\/etc\/postgresql\/postgresql\.conf/);
  });

  it("RNF-SEG-01: se detiene si quien prepara es superusuario, como en los flujos hermanos", () => {
    assert.match(ensayar, /select rolsuper from pg_roles where rolname = current_user/);
  });

  it("RNF-SEG-01: migra y prepara antes de comprobar, en modo ensayo", () => {
    assert.match(ensayar, /migrar-talento\.ts --ensayo/);
    assert.match(ensayar, /preparar-talento\.ts --ensayo/);
    assert.match(ensayar, /BASE_REAL_DE_TALENTO: ensayo/);
    assert.include(ensayar, PRUEBA);
    assert.isBelow(ensayar.indexOf("preparar-talento.ts --ensayo"), ensayar.indexOf(PRUEBA));
  });

  it("RNF-SEG-01: cuenta las filas de cada tabla antes y después, y tienen que ser las mismas", () => {
    assert.strictEqual((ensayar.match(/contar-filas\.sql/g) ?? []).length, 3);
    assert.match(ensayar, /diff antes\.txt despues\.txt/);
  });

  it("RNF-SEG-01: no ve ningún secreto ni ningún entorno", () => {
    assert.notMatch(ensayar, /secrets\./);
    assert.notMatch(ensayar, /^ {4}environment:/m);
  });
});

describe("RNF-SEG-01: contra la base de Talento, a mano y solo desde main", () => {
  it("RNF-SEG-01: espera el ensayo, en el entorno talento y sin cruzarse con las migraciones", () => {
    assert.match(probar, /^ {4}needs: ensayar$/m);
    assert.match(
      probar,
      /^ {4}if: github\.ref == 'refs\/heads\/main' && github\.event_name == 'workflow_dispatch'$/m,
    );
    assert.match(probar, /^ {4}environment: talento$/m);
    assert.match(
      probar,
      /^ {4}concurrency:\n {6}group: talento-real\n {6}cancel-in-progress: false\n {6}queue: max$/m,
    );
  });

  it("RNF-SEG-01: el único secreto es la conexión, y solo la ve el paso que comprueba", () => {
    const pasos = probar.split(/\n {6}- /);
    const conSecretos = pasos.filter((p) => /secrets\./.test(p));
    assert.strictEqual(conSecretos.length, 1);
    assert.include(conSecretos[0] ?? "", PRUEBA);
    assert.match(conSecretos[0] ?? "", /BASE_REAL_DE_TALENTO: real/);
    assert.deepStrictEqual(probar.match(/secrets\.\w+/g), ["secrets.TALENTO_MIGRAR_CONEXION"]);
    assert.match(probar, /TALENTO_SUPABASE_PROYECTO: \$\{\{ vars\.TALENTO_SUPABASE_PROYECTO \}\}/);
  });
});

describe("RNF-SEG-01: no pasa en verde sin haber comprobado", () => {
  it("RNF-SEG-01: los dos trabajos exigen la línea que solo escribe la comprobación", () => {
    for (const t of [ensayar, probar]) {
      assert.match(t, /set -o pipefail/);
      assert.match(t, /grep -q "AISLAMIENTO COMPROBADO" salida\.txt/);
    }
    assert.include(
      leer("aplicaciones/servidor/pruebas/aislamiento.test.ts"),
      "AISLAMIENTO COMPROBADO",
    );
  });
});

describe("RNF-SEG-01: las acciones y la instalación", () => {
  it("RNF-SEG-01: cada acción va fijada a su huella, y el código no guarda credenciales", () => {
    for (const linea of flujo.split("\n").filter((l) => /^\s+- uses:/.test(l))) {
      assert.match(linea, /uses: [\w./-]+@[0-9a-f]{40} # v/, linea);
    }
    for (const trozo of flujo.split("actions/checkout").slice(1)) {
      assert.match(trozo.slice(0, 300), /persist-credentials: false/);
    }
  });

  it("RNF-SEG-01: instala sin correr programas ajenos", () => {
    assert.match(flujo, /pnpm install --frozen-lockfile --ignore-scripts/);
    assert.notMatch(flujo, /pnpm install(?! --frozen-lockfile --ignore-scripts)/);
  });
});
