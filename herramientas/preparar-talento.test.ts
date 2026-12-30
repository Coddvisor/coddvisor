// RNF-PRO-05 y RNF-SEG-05 (R9, T43): el flujo «Preparar la base de Talento». Se
// lee como texto: cada prueba busca lo que el plan pide.
//
// Es un flujo a mano: lo corre una persona del equipo, desde main, en el
// entorno «talento». Corre la preparación de la base (las cuentas invitadas,
// quien administra, quien atiende la cola, las claves de los roles de entrada y
// la llave del portero) y, después, el guion del reloj de los trabajos. En una solicitud que
// toca esas piezas corre solo su ensayo, en la imagen de Supabase y sin
// secretos, para que el flujo de verdad llegue ya probado.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";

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

const RUTA = ".github/workflows/preparar-talento.yml";
const flujo = leer(RUTA);
const ensayar = trabajo(flujo, "ensayar");
const preparar = trabajo(flujo, "preparar");

describe("RNF-PRO-05: cuándo corre «Preparar la base de Talento»", () => {
  it("RNF-PRO-05: a mano, con sus dos opciones; en una solicitud, solo su ensayo; nunca con pull_request_target", () => {
    assert.match(flujo, /^name: Preparar la base de Talento$/m);
    assert.match(flujo, /^ {2}workflow_dispatch:$/m);
    assert.match(flujo, /^ {6}rotar_claves:$/m);
    assert.match(flujo, /^ {6}cifrado:$/m);
    assert.match(flujo, /^ {2}pull_request:$/m);
    assert.notMatch(flujo, /^ {2}push:/m);
    assert.notMatch(flujo, /pull_request_target/);
  });

  it("RNF-PRO-05: el ensayo corre cuando cambia lo que prepara la base o el reloj", () => {
    for (const ruta of [
      "aplicaciones/servidor/src/preparar-talento.ts",
      "aplicaciones/servidor/src/scram.ts",
      "aplicaciones/servidor/src/programar-trabajos.ts",
      "aplicaciones/servidor/src/conexion-de-talento.ts",
      ".github/workflows/preparar-talento.yml",
    ]) {
      assert.include(flujo, `- '${ruta}'`, ruta);
    }
  });

  it("RNF-PRO-05: solo lee el código", () => {
    assert.match(flujo, /^permissions:\n {2}contents: read$/m);
    assert.notMatch(flujo, /^concurrency:/m);
  });
});

describe("RNF-PRO-05: el ensayo, en la imagen de Supabase y sin secretos", () => {
  it("RNF-PRO-05: usa la misma imagen, por su huella, que el ensayo de las bases", () => {
    const imagen = /^ {2}IMAGEN: (ghcr\.io\/supabase\/postgres:\S+@sha256:[0-9a-f]{64})$/m.exec(
      flujo,
    )?.[1];
    assert.isDefined(imagen, "el flujo no fija una imagen de Supabase por su huella");
    assert.include(ensayar, '"$IMAGEN"');
    assert.include(leer(".github/workflows/ensayo-en-supabase.yml"), imagen ?? "");
  });

  it("RNF-PRO-05: arranca la imagen como la prueba, con su archivo de configuración (pg_cron y pg_net lo piden)", () => {
    assert.match(ensayar, /config_file=\/etc\/postgresql\/postgresql\.conf/);
  });

  it("RNF-PRO-05: quien prepara no es superusuario, como en Supabase", () => {
    assert.match(ensayar, /rolsuper/);
  });

  it("RNF-PRO-05: migra, prepara dos veces y programa el reloj dos veces; la segunda no cambia nada", () => {
    assert.match(ensayar, /migrar-talento\.ts --ensayo/);
    assert.isAtLeast((ensayar.match(/preparar-talento\.ts --ensayo/g) ?? []).length, 2);
    assert.isAtLeast((ensayar.match(/programar-trabajos\.ts/g) ?? []).length, 2);
    assert.match(ensayar, /grep -q "0 creados, 0 con clave nueva y 3 sin cambios"/);
    assert.match(ensayar, /grep -q "ya había una vigente, no cambió"/);
  });

  it("RF-TAL-52, RNF-PRO-05: cuenta las tareas del reloj contra las que dice el código, sin un número escrito", () => {
    assert.include(ensayar, "TAREAS_DEL_RELOJ");
    assert.match(ensayar, /if \[ "\$tareas" != "\$esperadas" \]; then/);
    assert.notMatch(ensayar, /"\$tareas" != "\d/);
  });

  it("RF-TAL-06, RF-TAL-52: nombra a quien administra: queda invitada, entra, recibe su lugar y repetirlo no cambia nada", () => {
    assert.match(ensayar, /TALENTO_CORREO_ADMINISTRA: \S+@example\.com$/m, "una persona inventada");
    const espera = ensayar.indexOf("todavía no tiene su lugar");
    const nombrada = ensayar.indexOf("ya tiene su lugar de administrar, y el cambio quedó anotado");
    const ya = ensayar.indexOf("ya tenía su lugar de administrar: no cambió nada");
    assert.isAbove(espera, 0);
    assert.isAbove(nombrada, espera, "primero espera a que entre");
    assert.isAbove(ya, nombrada, "y la última corrida no cambia nada");
    // Sube desde revisar, que es como está hoy en la base real.
    assert.match(ensayar, /rol_cambiado/);
  });

  it("RF-TAL-06, RNF-PRI-06: el ensayo se detiene si la preparación escribe un correo en el registro, también en un error", () => {
    const corridas = ensayar.match(/preparar-talento\.ts --ensayo.*/g) ?? [];
    const guardado = corridas.map((c) => /--ensayo 2>&1 \| tee (preparada-\d\.txt)$/.exec(c)?.[1]);
    assert.deepStrictEqual(
      guardado,
      [1, 2, 3, 4].map((n) => `preparada-${n}.txt`),
    );
    // Si no hay nada que mirar, falla: un control sin archivos pasaría siempre.
    for (const archivo of guardado) assert.include(ensayar, `test -s ${archivo}`);
    assert.match(ensayar, /if grep -q "@example\.com" preparada-\*\.txt; then/);
  });

  it("RF-TAL-01, RF-TAL-06: repetirla no deja dos altas del mismo correo", () => {
    assert.match(ensayar, /count\(\*\) - count\(distinct correo\) from control\.alta_permitida/);
  });

  it("RNF-PRO-05: no ve ningún secreto ni ningún entorno", () => {
    assert.notMatch(ensayar, /secrets\./);
    assert.notMatch(ensayar, /^ {4}environment:/m);
  });
});

describe("RNF-PRO-05: preparar de verdad, a mano y solo desde main", () => {
  it("RNF-PRO-05: espera el ensayo y corre solo a mano desde main", () => {
    assert.notStrictEqual(preparar, "", "el flujo no tiene el trabajo preparar");
    assert.match(preparar, /^ {4}needs: ensayar$/m);
    assert.match(
      preparar,
      /^ {4}if: github\.ref == 'refs\/heads\/main' && github\.event_name == 'workflow_dispatch'$/m,
    );
  });

  it("RNF-PRO-05: corre en el entorno talento, una corrida a la vez con las migraciones", () => {
    assert.match(preparar, /^ {4}environment: talento$/m);
    assert.match(
      preparar,
      /^ {4}concurrency:\n {6}group: talento-real\n {6}cancel-in-progress: false\n {6}queue: max$/m,
    );
  });

  it("RNF-PRO-05: corre la preparación y después el guion del reloj, cada uno en su paso", () => {
    const pasos = preparar.split(/\n {6}- /);
    const dePreparar = pasos.filter((p) => /preparar-talento\.ts/.test(p));
    const deReloj = pasos.filter((p) => /programar-trabajos\.ts/.test(p));
    assert.strictEqual(dePreparar.length, 1);
    assert.strictEqual(deReloj.length, 1);
    assert.isBelow(
      preparar.indexOf("preparar-talento.ts"),
      preparar.indexOf("programar-trabajos.ts"),
    );
    assert.match(dePreparar[0] ?? "", /--rotar-claves/);
    assert.match(dePreparar[0] ?? "", /inputs\.rotar_claves/);
  });

  it("RNF-PRO-05: cada secreto llega solo al paso que lo usa, y no al que instala", () => {
    const pasos = preparar.split(/\n {6}- /);
    for (const p of pasos) {
      if (
        /pnpm install|setup-cli|setup-node|checkout/.test(p) &&
        !/migrar|preparar-talento|programar/.test(p)
      )
        assert.notMatch(p, /secrets\./, "un paso que no es de la preparación ve un secreto");
    }
    const conSecretos = pasos.filter((p) => /secrets\./.test(p));
    assert.strictEqual(conSecretos.length, 2);
    const dePreparar = pasos.find((p) => /preparar-talento\.ts/.test(p)) ?? "";
    for (const s of [
      "TALENTO_MIGRAR_CONEXION",
      "TALENTO_CUENTAS_INVITADAS",
      "TALENTO_CORREO_COLA",
      // Quien administra el equipo (R44, T19; RF-TAL-06, RF-TAL-52).
      "TALENTO_CORREO_ADMINISTRA",
      "SUPABASE_ACCESS_TOKEN",
      "TALENTO_TRABAJOS_SECRETO",
      // La llave de Resend de las invitaciones al equipo (R44, T33; RF-TAL-52).
      "TALENTO_CORREO_DEL_EQUIPO_LLAVE",
    ])
      assert.include(dePreparar, `secrets.${s}`);
    // Desde qué dirección salen no es un secreto.
    assert.include(dePreparar, "vars.TALENTO_CORREO_DEL_EQUIPO_DIRECCION");
    const deReloj = pasos.find((p) => /programar-trabajos\.ts/.test(p)) ?? "";
    assert.include(deReloj, "secrets.TALENTO_MIGRAR_CONEXION");
    assert.include(deReloj, "secrets.TALENTO_TRABAJOS_SECRETO");
    // El reloj no conoce a nadie ni entra a Supabase.
    for (const s of [
      "TALENTO_CUENTAS_INVITADAS",
      "TALENTO_CORREO_COLA",
      "TALENTO_CORREO_ADMINISTRA",
      "TALENTO_CORREO_DEL_EQUIPO_LLAVE",
      "SUPABASE_ACCESS_TOKEN",
    ])
      assert.notInclude(deReloj, `secrets.${s}`);
  });

  it("RNF-PRO-05: el proyecto, la región y la dirección de la función salen de las variables del entorno", () => {
    assert.match(
      preparar,
      /TALENTO_SUPABASE_PROYECTO: \$\{\{ vars\.TALENTO_SUPABASE_PROYECTO \}\}/,
    );
    assert.match(preparar, /TRABAJOS_REGION: \$\{\{ vars\.TALENTO_REGION \}\}/);
    assert.match(
      preparar,
      /TRABAJOS_FUNCION_URL: https:\/\/\$\{\{ vars\.TALENTO_SUPABASE_PROYECTO \}\}\.supabase\.co\/functions\/v1\/trabajos/,
    );
  });

  it("RNF-PRO-05: ningún secreto se escribe en la línea de órdenes", () => {
    assert.notMatch(
      preparar,
      /(preparar-talento|programar-trabajos)\.ts[^\n]*(TALENTO_|SUPABASE_ACCESS|TRABAJOS_SECRETO)/,
    );
  });

  it("RNF-PRO-05: la CLI de Supabase se instala fijada por su huella y su versión", () => {
    assert.match(preparar, /supabase\/setup-cli@[0-9a-f]{40} # v/);
    assert.match(preparar, /version: \d+\.\d+\.\d+/);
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
