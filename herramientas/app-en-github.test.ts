// Los flujos de GitHub de la app («La app arranca», decisiones 7 y 8): el
// trabajo «App en Android» de cimientos.yml, la verificación que lo espera y el
// flujo del iPhone. Se leen como texto: cada prueba busca lo que el plan pide.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const leer = (ruta: string) => readFileSync(join(raiz, ruta), "utf8");

/** El bloque de un trabajo de un flujo: desde «  nombre:» hasta el trabajo siguiente. */
export function trabajo(flujo: string, nombre: string): string {
  const lineas = flujo.split("\n");
  const desde = lineas.indexOf(`  ${nombre}:`);
  if (desde < 0) return "";
  const hasta = lineas.findIndex((l, i) => i > desde && /^ {2}[\w-]+:\s*$/.test(l));
  return lineas.slice(desde, hasta < 0 ? undefined : hasta).join("\n");
}

const cimientos = leer(".github/workflows/cimientos.yml");
const android = trabajo(cimientos, "app-en-android");

describe("RNF-PRO-08: el trabajo «App en Android»", () => {
  it("RNF-PRO-08: existe, con su nombre y un límite de 40 minutos", () => {
    assert.notStrictEqual(android, "", "cimientos.yml no tiene el trabajo app-en-android");
    assert.match(android, /^ {4}name: App en Android$/m);
    assert.match(android, /^ {4}timeout-minutes: 40$/m);
  });

  it("RNF-PRO-08: el emulador es Android 10 (API 29), el mínimo de RNF-POR-01", () => {
    assert.match(android, /API_DEL_EMULADOR=29/);
    assert.match(android, /system-images;android-\$API_DEL_EMULADOR;/);
    assert.match(android, /emulator\/emulator" -avd/);
  });

  it("RNF-PRO-08: Maestro se baja con su versión y su suma de comprobación", () => {
    const version = /VERSION_DE_MAESTRO=(\d+\.\d+\.\d+)/.exec(android)?.[1];
    assert.isDefined(version, "falta la versión de Maestro");
    assert.match(android, /releases\/download\/cli-\$VERSION_DE_MAESTRO\/maestro\.zip/);
    assert.match(android, /SUMA_DE_MAESTRO=[0-9a-f]{64}/);
    assert.match(android, /sha256sum -c/);
  });

  it("RNF-PRO-08: lo nativo se guarda por su huella, y solo main lo guarda", () => {
    assert.match(android, /nativo-\$\{\{ steps\.nativo\.outputs\.huella \}\}/);
    const guardar = android.split("- ").find((paso) => paso.includes("name: nativo-"));
    assert.isDefined(guardar);
    assert.match(guardar ?? "", /github\.event_name == 'push'/);
  });

  it("RNF-PRO-08: main también usa lo nativo que ya compiló, y lo guarda solo si lo compiló", () => {
    // Compilarlo de nuevo con la misma huella le costaba 10 minutos.
    // Como no se vuelve a guardar, vence a los 7 días y main lo compila entero.
    const pasos = android.split(/\n {6}- /);
    const bajar = pasos.find((p) => p.includes('--name "$NOMBRE"')) ?? "";
    assert.match(bajar, /^id: nativo-de-main\n/);
    assert.notMatch(bajar.split("run: |")[0] ?? "", /github\.event_name/);
    assert.match(bajar, /echo "bajado=si" >> "\$GITHUB_OUTPUT"/);
    const guardar = pasos.find((p) => p.includes("name: nativo-")) ?? "";
    assert.match(guardar, /steps\.nativo-de-main\.outputs\.bajado != 'si'/);
  });

  it("RNF-PRO-08: una solicitud de solo documentos no arranca el emulador", () => {
    assert.match(android, /^ {4}needs: antes$/m);
    assert.match(android, /^ {4}if: needs\.antes\.outputs\.documentos != 'si'$/m);
  });

  it("RNF-PRO-08: si correr-flujos.mjs se cae, el paso que decide falla", () => {
    const paso = android.split(/\n {6}- /).find((p) => p.startsWith("id: decidir")) ?? "";
    assert.match(paso, /set -o pipefail/);
    // Y le dice si la app existe: sin ella, ante la duda no corre.
    assert.match(paso, /\[ -d aplicaciones\/movil \]/);
  });

  it("RNF-PRO-08: decide con correr-flujos.mjs, y sin app no hace nada más", () => {
    assert.match(android, /node herramientas\/correr-flujos\.mjs/);
    // Cada paso que compila, arranca el emulador o corre los flujos espera la decisión.
    const pasos = android.split(/\n {6}- /).slice(1);
    const pesados = pasos.filter((p) =>
      /construir|emulator\/emulator|maestro\.zip|flujos-en-el-aparato/.test(p),
    );
    assert.isAbove(pesados.length, 0);
    for (const paso of pesados) assert.match(paso, /steps\.decidir\.outputs\.corre == 'true'/);
  });

  it("RNF-PRO-08: las variables de la huella de «flujos» las llena este trabajo", () => {
    const turbo = JSON.parse(leer("turbo.json")) as {
      tasks: Record<string, { env?: string[] }>;
    };
    assert.deepStrictEqual(turbo.tasks.flujos?.env, ["API_DEL_EMULADOR", "VERSION_DE_MAESTRO"]);
    // PLATAFORMA cambiaría lo que se compila sin cambiar la huella: no pasa.
    assert.notInclude(
      (turbo.tasks.flujos as { passThroughEnv?: string[] }).passThroughEnv ?? [],
      "PLATAFORMA",
    );
  });
});

describe("RNF-PRO-08: el trabajo «App en Android», segunda parte", () => {
  it("RNF-PRO-08: corre las tres corridas con flujos-en-el-aparato.mjs", () => {
    assert.match(android, /node herramientas\/flujos-en-el-aparato\.mjs android/);
  });

  it("RNF-PRO-08: «adb» queda en el PATH antes del paso que arranca el emulador", () => {
    // Lo que se suma a GITHUB_PATH vale desde el paso siguiente, no en el mismo.
    const pasos = android.split(/\n {6}- /);
    const suma = pasos.findIndex((p) =>
      p.includes('echo "$ANDROID_HOME/platform-tools" >> "$GITHUB_PATH"'),
    );
    const arranca = pasos.findIndex((p) => p.includes("adb wait-for-device"));
    assert.isAbove(suma, -1, "ningún paso suma platform-tools al PATH");
    assert.isBelow(suma, arranca);
  });

  it("RNF-PRO-08: si el emulador no arranca, lo intenta una vez más", () => {
    assert.match(android, /arrancar \|\| \{[^}]*arrancar; \}/);
  });

  it("RNF-PRO-08: si el emulador no arranca, el paso muestra lo que dijo", () => {
    // El emulador corre aparte y escribe en un archivo: sin esto, una caída
    // solo deja «exit code 124» y no se sabe por qué.
    const paso = android.split(/\n {6}- /).find((p) => p.includes("emulator/emulator")) ?? "";
    const antes = paso.slice(0, paso.indexOf("arrancar()"));
    assert.match(antes, /trap '.*tail -n \d+ "\$RUNNER_TEMP\/emulador\.log".*' EXIT/);
  });

  it("RNF-PRO-08: el emulador busca el aparato virtual donde se creó", () => {
    const paso = android.split(/\n {6}- /).find((p) => p.includes("emulator/emulator")) ?? "";
    const antes = paso.slice(0, paso.indexOf("create avd"));
    assert.match(antes, /export ANDROID_AVD_HOME=/);
  });

  it("RNF-PRO-08: antes de arrancar el emulador, se instala la biblioteca que le falta", () => {
    // La máquina de GitHub no trae libpulse.so.0, y sin ella el emulador no
    // carga, aunque corra sin sonido.
    const paso = android.split(/\n {6}- /).find((p) => p.includes("emulator/emulator")) ?? "";
    const antes = paso.slice(0, paso.indexOf("arrancar()"));
    assert.match(antes, /sudo apt-get install [^\n]*libpulse0/);
  });

  it("RNF-PRO-08: la pausa se lee de main, y con ella no corre nada", () => {
    // correr-flujos.mjs lee la pausa de origin/main; el trabajo trae toda la historia.
    assert.match(leer("herramientas/correr-flujos.mjs"), /origin\/main:\$\{RUTA_DE_LA_PAUSA\}/);
    assert.match(android, /fetch-depth: 0/);
    assert.match(android, /pausa: \$\{\{ steps\.decidir\.outputs\.pausa \}\}/);
  });

  it("RNF-PRO-08: adb, del platform-tools que se instala, está en el PATH del emulador y de los pasos que siguen", () => {
    // La máquina de GitHub no trae adb en su PATH: sin esto, el paso del
    // emulador se cae con «adb: command not found» (salida 127).
    const paso = android.split(/\n {6}- /).find((p) => p.includes("emulator/emulator")) ?? "";
    const antesDeAdb = paso.slice(0, paso.indexOf("adb wait-for-device"));
    assert.match(antesDeAdb, /export PATH="\$ANDROID_HOME\/platform-tools:\$PATH"/);
    assert.match(antesDeAdb, /echo "\$ANDROID_HOME\/platform-tools" >> "\$GITHUB_PATH"/);
  });

  it("RNF-PRO-08: revisar-tienda no espera al emulador: corre también con los flujos en pausa", () => {
    // No usa el emulador: la pausa de los flujos no la apaga, y va antes del
    // emulador para que una caída de este no la salte.
    const pasos = android.split(/\n {6}- /);
    const tienda = pasos.findIndex((p) => p.includes("run revisar-tienda"));
    const emulador = pasos.findIndex((p) => p.includes("emulator/emulator"));
    assert.isAbove(tienda, 0);
    assert.isBelow(tienda, emulador);
    assert.notMatch(pasos[tienda] ?? "", /^if:/);
  });

  it("RNF-PRO-08: llama a la tarea revisar-tienda de la app, que sin app no hace nada", () => {
    const paso = android.split(/\n {6}- /).find((p) => p.includes("revisar-tienda"));
    assert.isDefined(paso);
    assert.match(paso ?? "", /\[ -d aplicaciones\/movil \]/);
    assert.match(paso ?? "", /pnpm --dir aplicaciones\/movil run revisar-tienda/);
  });

  it("RNF-PRO-08: sube los resultados de esta corrida, y main los guarda por su huella", () => {
    assert.match(android, /name: resultados-de-flujos$/m);
    const guardar = android.split(/\n {6}- /).find((p) => p.includes("name: flujos-"));
    assert.match(guardar ?? "", /github\.event_name == 'push'/);
  });
});

describe("RNF-PRO-08: lo que se baja de main es de main", () => {
  it("RNF-PRO-08: los artefactos de main se buscan por el repositorio, no solo por la rama", () => {
    // Un fork también tiene una rama «main»: su corrida no es de este repositorio.
    const filtros = android.match(/select\(\.workflow_run\.head_branch == "main"[^)]*\)/g) ?? [];
    assert.strictEqual(filtros.length, 2);
    for (const f of filtros) {
      assert.include(f, ".workflow_run.head_repository_id == .workflow_run.repository_id");
    }
  });

  it("RNF-PRO-08: lo nativo y los flujos de main se bajan solo de un push a main en su historia", () => {
    const pasos = android.split(/\n {6}- /);
    for (const nombre of ['--name "$NOMBRE"', '--name "flujos-$huella"']) {
      const paso = pasos.find((p) => p.includes(nombre)) ?? "";
      assert.match(paso, /actions\/runs\/\$corrida/, nombre);
      assert.match(paso, /"\$evento" !?= push/, nombre);
      assert.match(paso, /git merge-base --is-ancestor "\$commit" origin\/main/, nombre);
    }
  });
});

describe("RNF-PRO-08: la verificación espera al trabajo de Android", () => {
  const verificar = trabajo(cimientos, "verificar");
  const pasos = verificar.split(/\n {6}- /);
  const informe = pasos.findIndex((p) => p.includes("node herramientas/reparto.mjs juntar"));

  it("RNF-PRO-08: lo espera, y corre aunque haya fallado, para fallar ella", () => {
    assert.match(verificar, /^ {4}needs: \[antes, partes, app-en-android\]$/m);
    assert.match(verificar, /^ {4}if: \$\{\{ always\(\) \}\}$/m);
  });

  it("RNF-PRO-08: falla si el trabajo de Android no terminó bien, antes del informe", () => {
    const revisar = pasos.findIndex((p) => p.includes("needs.app-en-android.result"));
    assert.isAbove(revisar, 0);
    assert.isAbove(informe, revisar);
    // El guion del paso, corrido de verdad.
    const guion = (pasos[revisar] ?? "").split("run: |\n")[1] ?? "";
    const responde = (ANDROID: string, DOCUMENTOS = "") =>
      spawnSync("bash", ["-e", "-c", guion], {
        env: { PATH: process.env.PATH, ANDROID, DOCUMENTOS },
      }).status;
    assert.strictEqual(responde("success"), 0);
    for (const mal of ["failure", "cancelled", "skipped", ""]) {
      assert.strictEqual(responde(mal), 1, `Android: «${mal}»`);
    }
    // Solo documentos: el trabajo se salta a propósito. Si corrió y falló, frena igual.
    assert.strictEqual(responde("skipped", "si"), 0);
    assert.strictEqual(responde("failure", "si"), 1);
    assert.strictEqual(responde("cancelled", "si"), 1);
  });

  it("RNF-PRO-08: baja los resultados de los flujos antes del informe y los nombra", () => {
    const bajar = pasos.findIndex((p) => p.includes("--name resultados-de-flujos"));
    assert.isAbove(bajar, 0);
    assert.isAbove(informe, bajar);
    assert.match(pasos[bajar] ?? "", /RESULTADOS_DE_FLUJOS=/);
    assert.match(pasos[bajar] ?? "", /\$GITHUB_RUN_ID/);
  });

  it("RNF-PRO-08: el comentario del camino corto queda sobre su paso", () => {
    const antes = trabajo(cimientos, "antes");
    const camino = antes.indexOf("# El camino corto:");
    const documentos = antes.indexOf("- id: documentos");
    assert.isAbove(camino, 0);
    assert.notInclude(antes.slice(camino, documentos), "\n      - ");
  });

  it("RNF-PRO-08: el informe usa la pausa que vio el trabajo de Android", () => {
    assert.match(verificar, /PAUSA_DE_FLUJOS: \$\{\{ needs\.app-en-android\.outputs\.pausa \}\}/);
  });
});

describe("RNF-PRO-08: el flujo del iPhone", () => {
  const ruta = ".github/workflows/app-iphone.yml";
  const iphone = existsSync(join(raiz, ruta)) ? leer(ruta) : "";
  /** Cuándo arranca: desde «on:» hasta «permissions:». */
  const al = iphone.slice(iphone.indexOf("\non:"), iphone.indexOf("\npermissions:"));
  /** Lo que captura un patrón cada vez que aparece en un texto. */
  const capturas = (texto: string, patron: RegExp): string[] =>
    [...texto.matchAll(patron)].flatMap(([, captura]) => (captura === undefined ? [] : [captura]));
  /** Las rutas de una solicitud que lo arrancan, como las escribe el flujo. */
  const rutas = capturas(al, /^ {6}- (\S+)$/gm);

  it("RNF-PRO-08: corre a mano y en la solicitud que cierra una ola o cambia la app, sus versiones, el flujo o el programa que corre los flujos, y en nada más", () => {
    assert.notStrictEqual(iphone, "", `falta ${ruta}`);
    const esperadas = [
      "arquitectura/requerimientos/olas.json",
      "aplicaciones/movil/**",
      "pnpm-lock.yaml",
      ruta,
      "herramientas/flujos-en-el-aparato.mjs",
      "herramientas/flujos-en-el-aparato.ts",
      "herramientas/flujos-corridos.ts",
      "herramientas/corridas-de-flujos.json",
    ];
    // El bloque entero, letra por letra: ni otro evento, ni otra clave de
    // «pull_request:» (types, branches), ni una ruta escrita de otra forma.
    assert.strictEqual(
      al,
      [
        "",
        "on:",
        "  workflow_dispatch:",
        "  pull_request:",
        "    paths:",
        ...esperadas.map((una) => `      - ${una}`),
        "",
      ].join("\n"),
    );
    assert.deepStrictEqual(rutas, esperadas);
  });

  it("RNF-PRO-08: cada ruta que lo arranca existe: una lista vieja lo dejaría sin correr", () => {
    assert.isAbove(rutas.length, 0);
    for (const una of rutas) {
      assert.isTrue(existsSync(join(raiz, una.replace(/\/\*\*$/, ""))), `no existe ${una}`);
    }
  });

  it("RNF-PRO-08: el programa que corre y lo que ese programa lee también lo arrancan", () => {
    /** Si un archivo cae en alguna ruta: la ruta entera, o lo de adentro de «carpeta/**». */
    const arranca = (archivo: string) =>
      rutas.some((una) =>
        una.endsWith("/**") ? archivo.startsWith(una.slice(0, -2)) : archivo === una,
      );
    /** Lo que un programa lee: sus imports, de corrido, y los JSON que nombra. */
    const loQueLee = (programa: string, vistos = new Set<string>()): Set<string> => {
      if (vistos.has(programa)) return vistos;
      vistos.add(programa);
      const texto = leer(programa);
      for (const relativa of capturas(texto, /\b(?:from|import)\s*\(?\s*"(\.{1,2}\/[^"]+)"/g)) {
        const leido = posix.join(posix.dirname(programa), relativa);
        if (leido.endsWith(".json")) vistos.add(leido);
        else loQueLee(leido, vistos);
      }
      for (const json of capturas(texto, /"(herramientas\/[\w./-]+\.json)"/g)) vistos.add(json);
      return vistos;
    };
    const programas = capturas(iphone, /node (herramientas\/[\w./-]+)/g);
    assert.isAbove(programas.length, 0);
    for (const programa of programas) {
      const leidos = [...loQueLee(programa)];
      assert.isAbove(leidos.length, 1, programa);
      for (const leido of leidos) assert.isTrue(arranca(leido), `${programa} lee ${leido}`);
    }
  });

  it("RNF-PRO-08: corre en macOS, compila para el simulador y corre los mismos flujos", () => {
    // Una imagen con su número, no «latest»: el flujo no cambia de máquina solo.
    assert.match(iphone, /^ {4}runs-on: macos-\d+$/m);
    assert.match(iphone, /PLATAFORMA: ios/);
    assert.match(iphone, /xcrun simctl boot/);
    assert.match(iphone, /node herramientas\/flujos-en-el-aparato\.mjs ios/);
  });

  it("RNF-PRO-08: elige el Xcode más nuevo antes de compilar, y frena con un mensaje si es viejo para la app", () => {
    // La tabla de versiones de Expo pide Xcode 26.4 o más nuevo. Con el 26.3, el
    // más nuevo de macos-15, la compilación falla a los 3 minutos con un error
    // de Swift que no dice nada de esto: el flujo lo comprueba antes y lo dice.
    const elige = iphone.indexOf('sudo xcode-select -s "$xcode"');
    const comprueba = iphone.indexOf('sort -V | head -1)" != "$minimo"');
    const compila = iphone.indexOf("run construir");
    assert.isAbove(elige, 0, "falta el paso que elige el Xcode");
    assert.isAbove(comprueba, 0, "falta comprobar que el Xcode alcanza");
    assert.isBelow(comprueba, elige, "se comprueba antes de elegirlo");
    assert.isBelow(elige, compila, "el Xcode se elige antes de compilar");
    assert.match(iphone, /xcode=\$\(ls -d \/Applications\/Xcode_26\*\.app/);
    assert.match(iphone, /^ {10}minimo=26\.4$/m);
    assert.match(iphone, /La app pide Xcode \$minimo o más nuevo/);
    // macos-15 trae hasta el Xcode 26.3: la imagen tiene que ser una más nueva.
    const macos = Number(/^ {4}runs-on: macos-(\d+)$/m.exec(iphone)?.[1]);
    assert.isAtLeast(macos, 26, "esta imagen no trae el Xcode que pide la app");
  });

  it("RNF-PRO-08: sin app, dice que no hay app que probar y no hace nada más", () => {
    assert.match(iphone, /\[ -d aplicaciones\/movil \]/);
    assert.match(iphone, /No hay app que probar/);
    // Solo los pasos: las rutas de «on:» se escriben con la misma sangría.
    const pasos = iphone
      .slice(iphone.indexOf("\n    steps:\n"))
      .split(/\n {6}- /)
      .slice(1);
    const pesados = pasos.filter((p) =>
      /pnpm install|construir|simctl|maestro\.zip|flujos-en-el-aparato/.test(p),
    );
    assert.isAbove(pesados.length, 0);
    for (const paso of pesados) assert.match(paso, /steps\.app\.outputs\.hay == 'si'/);
  });

  it("RNF-PRO-08: Maestro, con la misma versión y la misma suma que en Android", () => {
    for (const variable of ["VERSION_DE_MAESTRO", "SUMA_DE_MAESTRO"]) {
      const valor = (texto: string) => new RegExp(`${variable}=([\\w.]+)`).exec(texto)?.[1];
      assert.isDefined(valor(iphone), variable);
      assert.strictEqual(valor(iphone), valor(android), variable);
    }
    assert.match(iphone, /sha256sum -c|shasum -a 256 -c/);
  });

  it("RNF-PRO-08: no es una revisión obligatoria: su trabajo no se llama como la de cimientos", () => {
    assert.notMatch(iphone, /name: Herramientas, formato, tipos y pruebas/);
  });
});

describe("RNF-PRO-08: correr-flujos.mjs", () => {
  it("RNF-PRO-08: con la misma huella dos veces, se queda con la más nueva, que GitHub lista primero", () => {
    const carpeta = mkdtempSync(join(tmpdir(), "correr-flujos-"));
    try {
      const enSeco = join(carpeta, "en-seco.json");
      const deMain = join(carpeta, "de-main.txt");
      writeFileSync(
        enSeco,
        JSON.stringify({
          tasks: [{ task: "flujos", package: "@coddvisor/movil", hash: "h", command: "maestro" }],
        }),
      );
      writeFileSync(deMain, "h 200\nh 100\n");
      const corrida = spawnSync(
        process.execPath,
        [join(raiz, "herramientas/correr-flujos.mjs"), enSeco, deMain],
        { cwd: raiz, encoding: "utf8" },
      );
      assert.include(corrida.stdout, "de_main=h:200\n");
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });

  it("RNF-PRO-08: sin app, dice que no hay app que probar y no corre", () => {
    const carpeta = mkdtempSync(join(tmpdir(), "correr-flujos-"));
    try {
      const enSeco = join(carpeta, "en-seco.json");
      const deMain = join(carpeta, "de-main.txt");
      writeFileSync(
        enSeco,
        JSON.stringify({
          tasks: [
            { task: "flujos", package: "@coddvisor/base", hash: "b", command: "<NONEXISTENT>" },
          ],
        }),
      );
      writeFileSync(deMain, "");
      const corrida = spawnSync(
        process.execPath,
        [join(raiz, "herramientas/correr-flujos.mjs"), enSeco, deMain],
        { cwd: raiz, encoding: "utf8" },
      );
      assert.strictEqual(corrida.status, 0, corrida.stderr);
      assert.include(corrida.stdout, "corre=false\n");
      assert.include(corrida.stdout, "estado=sin-app\n");
      assert.include(corrida.stdout, "motivo=No hay app que probar");
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });
});
