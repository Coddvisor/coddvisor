// Compila la app de la prueba para un simulador de iPhone o un emulador de
// Android, en su versión final (sin modo de desarrollo y con Hermes), que es la
// que se mide. Sigue los pasos de aplicaciones/movil/herramientas/construir.ts.
//
//   node medir/construir.mjs ios       → dist/ios/Formularios.app
//   node medir/construir.mjs android   → dist/android/formularios.apk
//
// Si solo cambió el JavaScript y la app de iPhone ya está compilada, no hace
// falta compilar lo nativo otra vez (son los mismos dos pasos que da Xcode):
//
//   node medir/construir.mjs ios --solo-javascript
//
// Lo nativo que genera Expo (ios/ o android/) ocupa cerca de 2 GB en iPhone: se
// puede borrar apenas termina, porque la app compilada queda en dist/.

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const carpeta = fileURLToPath(new URL("../", import.meta.url));
// CocoaPods pide un idioma con UTF-8.
const entorno = {
  ...process.env,
  NODE_ENV: "production",
  LANG: "en_US.UTF-8",
  EXPO_NO_TELEMETRY: "1",
  CI: "1",
};

function correr(programa, argumentos, donde = carpeta) {
  console.log(`$ ${[programa, ...argumentos].join(" ")}`);
  const { status } = spawnSync(programa, argumentos, { cwd: donde, env: entorno, stdio: "inherit" });
  if (status !== 0) {
    console.error(`\n✗ Falló: ${[programa, ...argumentos].join(" ")}`);
    process.exit(1);
  }
}

function compilarIos() {
  correr("npx", ["expo", "prebuild", "--platform", "ios", "--clean"]);
  const derivados = join(carpeta, "ios/build");
  // Para el simulador, que no pide firma.
  correr(
    "xcodebuild",
    [
      "-workspace",
      "Formularios.xcworkspace",
      "-scheme",
      "Formularios",
      "-configuration",
      "Release",
      "-sdk",
      "iphonesimulator",
      "-derivedDataPath",
      derivados,
      "CODE_SIGNING_ALLOWED=NO",
    ],
    join(carpeta, "ios"),
  );
  const destino = join(carpeta, "dist/ios/Formularios.app");
  rmSync(destino, { recursive: true, force: true });
  mkdirSync(join(carpeta, "dist/ios"), { recursive: true });
  cpSync(join(derivados, "Build/Products/Release-iphonesimulator/Formularios.app"), destino, {
    recursive: true,
  });
  console.log(`\nLista: ${destino}`);
}

/** Arma el JavaScript y lo pone, ya convertido por Hermes, dentro de la app compilada. */
function rearmarIos() {
  const app = join(carpeta, "dist/ios/Formularios.app");
  if (!existsSync(app)) {
    console.error("Todavía no hay una app compilada: corra primero «node medir/construir.mjs ios».");
    process.exit(1);
  }
  const armado = join(carpeta, "salida/ios");
  rmSync(armado, { recursive: true, force: true });
  mkdirSync(armado, { recursive: true });
  const paquete = join(armado, "main.jsbundle");
  correr("npx", [
    "expo",
    "export:embed",
    "--entry-file",
    "index.js",
    "--platform",
    "ios",
    "--dev",
    "false",
    "--reset-cache",
    "--bundle-output",
    paquete,
    "--assets-dest",
    armado,
    "--minify",
    "false",
  ]);
  correr(join(carpeta, "node_modules/hermes-compiler/hermesc/osx-bin/hermesc"), [
    "-emit-binary",
    "-max-diagnostic-width=80",
    "-O",
    "-w",
    "-out",
    join(app, "main.jsbundle"),
    paquete,
  ]);
  console.log(`\nLista: ${app}`);
}

function compilarAndroid() {
  correr("npx", ["expo", "prebuild", "--platform", "android", "--clean", "--no-install"]);
  // Solo la arquitectura del emulador de esta máquina: las demás triplican el tiempo.
  const arquitectura =
    process.env.ARQUITECTURA_DE_ANDROID ?? (process.arch === "arm64" ? "arm64-v8a" : "x86_64");
  correr(
    "./gradlew",
    ["assembleRelease", `-PreactNativeArchitectures=${arquitectura}`, "--no-daemon"],
    join(carpeta, "android"),
  );
  const destino = join(carpeta, "dist/android/formularios.apk");
  mkdirSync(join(carpeta, "dist/android"), { recursive: true });
  cpSync(join(carpeta, "android/app/build/outputs/apk/release/app-release.apk"), destino);
  console.log(`\nLista: ${destino}`);
}

const plataforma = process.argv[2];
if (plataforma === "ios" && process.argv.includes("--solo-javascript")) rearmarIos();
else if (plataforma === "ios") compilarIos();
else if (plataforma === "android") compilarAndroid();
else {
  console.error("Diga para qué se compila: «ios» o «android».");
  process.exit(1);
}
