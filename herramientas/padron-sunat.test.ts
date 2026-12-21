// RF-TAL-04 y RF-TAL-20 (R9, T31): el flujo diario del padrón. Se lee como
// texto: cada prueba busca lo que el plan pide (K).
//
// En una solicitud corre solo el ensayo, en la imagen de Supabase de la base
// real, sin secretos. Cada día, desde main, carga el padrón en la base de
// Talento y pasa la vigía, en el entorno «talento».
import { existsSync, readFileSync } from "node:fs";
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

const flujo = leer(".github/workflows/padron-sunat.yml");
const ensayar = trabajo(flujo, "ensayar");
const cargar = trabajo(flujo, "cargar");
const pasos = (bloque: string) => bloque.split(/\n {6}- /);

describe("RF-TAL-04: cuándo corre «Padrón de la SUNAT»", () => {
  it("RF-TAL-04: corre en una solicitud, cada día y a mano", () => {
    assert.match(flujo, /^name: Padrón de la SUNAT$/m);
    assert.match(flujo, /^ {2}pull_request:$/m);
    assert.match(flujo, /^ {2}schedule:\n {4}- cron: '\d{1,2} \d{1,2} \* \* \*'/m);
    assert.match(flujo, /^ {2}workflow_dispatch:$/m);
  });

  it("RF-TAL-04: unir a main no carga nada: solo el reloj o una persona", () => {
    assert.notMatch(flujo, /^ {2}push:/m);
    assert.notMatch(flujo, /pull_request_target/);
  });

  it("RF-TAL-04: lo único que lee del repositorio es el código", () => {
    assert.match(flujo, /^permissions:\n {2}contents: read$/m);
  });
});

describe("RNF-PRO-05: una migración del padrón se ensaya en cualquier carpeta que llega a la base de Talento (paso 7, D10)", () => {
  const rutas = [
    ...trabajo(flujo.slice(0, flujo.indexOf("\npermissions:")), "pull_request").matchAll(
      /^ {6}- '([^']+)'$/gm,
    ),
  ].map((m) => m[1] ?? "");

  it("RNF-PRO-05: mira el padrón en lo despachado, en lo común y en lo de la base pública", () => {
    for (const ruta of [
      "paquetes/base/migraciones/*padron*",
      "paquetes/base/migraciones-comun/*padron*",
      "paquetes/base/migraciones-talento-comunidad/*padron*",
    ])
      assert.include(rutas, ruta, ruta);
  });

  it("RNF-PRO-05: ninguna ruta es del ERP ni un comodín que lo alcance", () => {
    // Un archivo del padrón en cada carpeta que es solo de la base del ERP
    // (bases.ts): el padrón se carga en la base de Talento, no en la del ERP.
    const carpetasDeTalento: readonly string[] = BASES["talento-comunidad"].carpetas;
    const delErp = BASES.gestion.carpetas
      .filter((c) => !carpetasDeTalento.includes(c))
      .map((c) => `paquetes/base/${c}/20270201000000_padron_del_erp.sql`);
    assert.isNotEmpty(delErp);
    for (const ruta of rutas) {
      assert.notInclude(ruta, "migraciones-gestion", ruta);
      assert.notMatch(ruta, /migraciones[^/]*\*/, `${ruta} es un comodín`);
      for (const archivo of delErp)
        assert.isFalse(matchesGlob(archivo, ruta), `${ruta} arrancaría el ensayo con ${archivo}`);
    }
  });
});

describe("RF-TAL-04: el ensayo, en la imagen de Supabase y sin secretos", () => {
  it("RF-TAL-04: solo corre en una solicitud y no ve ningún secreto ni entorno", () => {
    assert.match(ensayar, /^ {4}if: github\.event_name == 'pull_request'$/m);
    assert.notMatch(ensayar, /secrets\./);
    assert.notMatch(ensayar, /^ {4}environment:/m);
  });

  it("RF-TAL-04: usa la misma imagen, por su huella, que el ensayo de las bases", () => {
    const imagen = /image: (ghcr\.io\/supabase\/postgres:\S+@sha256:[0-9a-f]{64})/.exec(
      ensayar,
    )?.[1];
    assert.isDefined(imagen, "el ensayo no usa una imagen de Supabase fijada por su huella");
    assert.include(leer(".github/workflows/ensayo-en-supabase.yml"), imagen ?? "");
  });

  it("RF-TAL-04: migra, carga dos veces y la segunda no cambia nada", () => {
    assert.match(ensayar, /migrar-talento\.ts --ensayo/);
    assert.isAtLeast((ensayar.match(/cargar-padron\.ts/g) ?? []).length, 2);
    assert.include(ensayar, `grep -q '"resultado":"sin_cambios"'`);
  });

  it("RF-TAL-04: los roles de entrada del ensayo son como los de la base real", () => {
    for (const rol of ["coddvisor_padron", "coddvisor_trabajos"]) {
      assert.include(ensayar, `grant ${rol} to`, rol);
    }
    assert.match(ensayar, /nosuperuser nobypassrls/);
  });

  it("RF-TAL-20: la vigía también se ensaya", () => {
    assert.match(ensayar, /src\/vigia\.ts/);
  });
});

describe("RF-TAL-04: la carga de cada día, solo desde main", () => {
  it("RF-TAL-04: nunca en una solicitud ni desde otra rama", () => {
    assert.match(
      cargar,
      /^ {4}if: github\.ref == 'refs\/heads\/main' && github\.event_name != 'pull_request'$/m,
    );
    assert.match(cargar, /^ {4}environment: talento$/m);
  });

  it("RF-TAL-04: nada más toca la base de Talento a la vez", () => {
    assert.match(
      cargar,
      /^ {4}concurrency:\n {6}group: talento-real\n {6}cancel-in-progress: false\n {6}queue: max$/m,
    );
  });

  it("RF-TAL-04: cada secreto llega solo al paso que lo usa", () => {
    for (const [secreto, guion] of [
      ["BASE_DE_DATOS_URL_PADRON", "cargar-padron.ts"],
      ["BASE_DE_DATOS_URL_TRABAJOS", "vigia.ts"],
    ] as const) {
      const conSecreto = pasos(cargar).filter((p) => p.includes(`secrets.${secreto}`));
      assert.strictEqual(conSecreto.length, 1, secreto);
      assert.include(conSecreto[0] ?? "", guion);
      assert.notInclude(conSecreto[0] ?? "", "pnpm install");
    }
  });

  it("RF-TAL-04: la base se comprueba con el certificado que guarda el repositorio", () => {
    const certificado = "aplicaciones/servidor/supabase/prod-ca-2021.crt";
    assert.isTrue(existsSync(join(raiz, certificado)), certificado);
    for (const guion of ["cargar-padron.ts", "vigia.ts"]) {
      const paso = pasos(cargar).find((p) => p.includes(guion)) ?? "";
      assert.include(paso, `BASE_DE_DATOS_CA="$(cat ${certificado})"`, guion);
    }
  });

  it("RF-TAL-20: la vigía corre aunque la carga falle", () => {
    const paso = pasos(cargar).find((p) => p.includes("vigia.ts")) ?? "";
    assert.match(paso, /if: \$\{\{ !cancelled\(\) \}\}/);
  });
});

describe("RF-TAL-04: las acciones y la instalación", () => {
  it("RF-TAL-04: cada acción va fijada a su huella, y el código no guarda credenciales", () => {
    for (const linea of flujo.split("\n").filter((l) => /^\s+- uses:/.test(l))) {
      assert.match(linea, /uses: [\w./-]+@[0-9a-f]{40} # v/, linea);
    }
    for (const trozo of flujo.split("actions/checkout").slice(1)) {
      assert.match(trozo.slice(0, 300), /persist-credentials: false/);
    }
  });

  it("RF-TAL-04: instala sin correr programas ajenos", () => {
    assert.match(flujo, /pnpm install --frozen-lockfile --ignore-scripts/);
    assert.notMatch(flujo, /pnpm install(?! --frozen-lockfile --ignore-scripts)/);
  });
});

describe("RF-TAL-04: las direcciones que usa el flujo nacen en la preparación", () => {
  it("RF-TAL-04: la preparación recibe los mismos dos secretos, en el paso que los usa", () => {
    const preparar = readFileSync(join(raiz, ".github/workflows/preparar-talento.yml"), "utf8");
    const paso =
      pasos(preparar.slice(preparar.indexOf("\n  preparar:\n"))).find((p) =>
        p.includes("preparar-talento.ts"),
      ) ?? "";
    for (const secreto of ["BASE_DE_DATOS_URL_PADRON", "BASE_DE_DATOS_URL_TRABAJOS"])
      assert.include(paso, `${secreto}: \${{ secrets.${secreto} }}`);
  });
});
