// Arma la app para un emulador o un simulador, en la variante de pruebas, con la
// pantalla de muestra («La app arranca», decisiones 7 y 11). Lo llaman el
// trabajo «App en Android» de cimientos.yml y app-iphone.yml, y la tarea
// «construir» de Turbo, antes de «flujos»:
//
//   PLATAFORMA=android pnpm run construir   → dist/android/app.apk
//   PLATAFORMA=ios pnpm run construir       → dist/ios/Coddvisor.app
//
// Sin PLATAFORMA, arma la de Android: Turbo no la deja pasar, para que no cambie
// lo que se compila sin cambiar la huella.
//
// En Android, lo nativo es lo que más tarda (de 10 a 20 minutos), y no cambia
// cuando solo cambia el JavaScript. Por eso, al compilarlo entero, deja una
// copia en .nativo/ con su huella (@expo/fingerprint), que main guarda en
// GitHub. Si .nativo/ trae la misma huella, solo arma el JavaScript y lo pone
// sobre esa copia (@expo/repack-app). Si eso falla, compila entero: nunca usa
// lo nativo de otra huella. La firma es la de depuración que trae la plantilla
// de Expo, pública: esta versión no va a ninguna tienda.

import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const app = fileURLToPath(new URL("../", import.meta.url));
const nativo = join(app, ".nativo");
const ANDROID_APK = join(app, "dist/android/app.apk");
const IOS_APP = join(app, "dist/ios/Coddvisor.app");

/** La variante de pruebas, con la muestra; Expo la escribe en el código al compilar. */
const entorno = {
  ...process.env,
  EXPO_PUBLIC_VARIANTE: "pruebas",
  NODE_ENV: "production" as const,
};

function correr(programa: string, argumentos: readonly string[], carpeta = app): boolean {
  console.log(`$ ${[programa, ...argumentos].join(" ")}`);
  return (
    spawnSync(programa, argumentos, { cwd: carpeta, env: entorno, stdio: "inherit" }).status === 0
  );
}

function correrOFallar(programa: string, argumentos: readonly string[], carpeta = app): void {
  if (!correr(programa, argumentos, carpeta)) {
    console.error(`\n✗ Falló: ${[programa, ...argumentos].join(" ")}`);
    process.exit(1);
  }
}

/** La huella de lo nativo, la misma que calcula el trabajo de GitHub con «fingerprint». */
function huella(): string {
  const corrida = spawnSync("pnpm", ["exec", "fingerprint", "fingerprint:generate"], {
    cwd: app,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const hash = (JSON.parse(corrida.stdout) as { hash?: string }).hash;
  if (corrida.status !== 0 || typeof hash !== "string") {
    console.error(`\n✗ No se pudo calcular la huella de lo nativo.\n${corrida.stderr}`);
    process.exit(1);
  }
  return hash;
}

/** La arquitectura del emulador: ARQUITECTURA_DE_ANDROID, o la de la máquina que lo corre. */
function arquitecturaDelEmulador(): string {
  return process.env.ARQUITECTURA_DE_ANDROID ?? (process.arch === "arm64" ? "arm64-v8a" : "x86_64");
}

/** Las herramientas de compilación de Android más nuevas del SDK, para firmar al rearmar. */
function herramientasDeAndroid(): string | null {
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
  if (sdk === undefined) return null;
  const carpeta = join(sdk, "build-tools");
  if (!existsSync(carpeta)) return null;
  const versiones = readdirSync(carpeta).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );
  const ultima = versiones.at(-1);
  return ultima === undefined ? null : join(carpeta, ultima);
}

/** Pone el JavaScript nuevo sobre lo nativo de .nativo/, si es de esta huella. */
function rearmarAndroid(laHuella: string): boolean {
  const copia = join(nativo, "app.apk");
  const llave = join(nativo, "debug.keystore");
  const guardada = existsSync(join(nativo, "huella"))
    ? readFileSync(join(nativo, "huella"), "utf8").trim()
    : "";
  if (!existsSync(copia) || !existsSync(llave) || guardada !== laHuella) return false;
  const herramientas = herramientasDeAndroid();
  if (herramientas === null) return false;
  console.log(`Lo nativo de la huella ${laHuella} ya está compilado: solo se arma el JavaScript.`);
  mkdirSync(join(app, "dist/android"), { recursive: true });
  return correr("pnpm", [
    "exec",
    "repack-app",
    "--platform",
    "android",
    "--source-app",
    copia,
    "--output",
    ANDROID_APK,
    "--android-build-tools-dir",
    herramientas,
    "--ks",
    llave,
    "--ks-pass",
    "pass:android",
    "--ks-key-alias",
    "androiddebugkey",
    "--ks-key-pass",
    "pass:android",
    app,
  ]);
}

function compilarAndroid(laHuella: string): void {
  correrOFallar("pnpm", [
    "exec",
    "expo",
    "prebuild",
    "--platform",
    "android",
    "--clean",
    "--no-install",
  ]);
  // Solo la arquitectura del emulador de esta máquina: las demás triplican el
  // tiempo. En GitHub (x64) es x86_64; en una Mac con Apple Silicon, arm64-v8a.
  correrOFallar(
    "./gradlew",
    ["assembleRelease", `-PreactNativeArchitectures=${arquitecturaDelEmulador()}`, "--no-daemon"],
    join(app, "android"),
  );
  mkdirSync(join(app, "dist/android"), { recursive: true });
  cpSync(join(app, "android/app/build/outputs/apk/release/app-release.apk"), ANDROID_APK);
  rmSync(nativo, { recursive: true, force: true });
  mkdirSync(nativo, { recursive: true });
  cpSync(ANDROID_APK, join(nativo, "app.apk"));
  cpSync(join(app, "android/app/debug.keystore"), join(nativo, "debug.keystore"));
  writeFileSync(join(nativo, "huella"), `${laHuella}\n`);
}

function compilarIos(): void {
  correrOFallar("pnpm", ["exec", "expo", "prebuild", "--platform", "ios", "--clean"]);
  const derivados = join(app, "ios/build");
  // Para el simulador, que no pide firma.
  correrOFallar(
    "xcodebuild",
    [
      "-workspace",
      "Coddvisor.xcworkspace",
      "-scheme",
      "Coddvisor",
      "-configuration",
      "Release",
      "-sdk",
      "iphonesimulator",
      "-derivedDataPath",
      derivados,
      "CODE_SIGNING_ALLOWED=NO",
    ],
    join(app, "ios"),
  );
  rmSync(IOS_APP, { recursive: true, force: true });
  mkdirSync(join(app, "dist/ios"), { recursive: true });
  cpSync(join(derivados, "Build/Products/Release-iphonesimulator/Coddvisor.app"), IOS_APP, {
    recursive: true,
  });
}

const plataforma = process.env.PLATAFORMA ?? "android";
if (plataforma === "android") {
  const laHuella = huella();
  if (!rearmarAndroid(laHuella)) compilarAndroid(laHuella);
  console.log(`\nLista: ${ANDROID_APK}`);
} else if (plataforma === "ios") {
  compilarIos();
  console.log(`\nLista: ${IOS_APP}`);
} else {
  console.error(`PLATAFORMA es «android» o «ios», no «${plataforma}».`);
  process.exit(1);
}
