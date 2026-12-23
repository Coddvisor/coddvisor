// React es uno solo en el catálogo, para la web y para la app («La app arranca»,
// decisión 5). React Native trae su propio motor de React (el «renderer», ya
// compilado dentro del paquete): si el catálogo sube React a otra versión menor
// y el motor sigue en la anterior, la app se rompe al abrir aunque la web pase.
// Por eso la mayor y la menor de React deben ser las del motor. El parche puede
// ser otro: entre 19.3.0 y 19.3.1 solo cambia el texto de la versión.
// Dependabot no ofrece otra menor de React ni de React Native: la línea se
// cambia a mano, entera («La app arranca», decisión 13).

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { leerCatalogo } from "./actualizaciones.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const desdeLaApp = createRequire(join(raiz, "aplicaciones/movil/package.json"));

/** «19.3» de «19.3.1». */
const mayorYMenor = (version: string) => /^(\d+\.\d+)\./.exec(version)?.[1];

/** La versión de React que pide el catálogo de pnpm-workspace.yaml. */
function reactDelCatalogo(): string {
  const version = leerCatalogo(readFileSync(join(raiz, "pnpm-workspace.yaml"), "utf8")).get(
    "react",
  );
  assert.isDefined(version, "pnpm-workspace.yaml no tiene react en el catálogo");
  return version ?? "";
}

/** La versión del motor de React que trae React Native, como la escribe su archivo compilado. */
function reactDelMotor(): string {
  const carpeta = dirname(desdeLaApp.resolve("react-native/package.json"));
  const motor = readFileSync(
    join(carpeta, "Libraries/Renderer/implementations/ReactFabric-prod.js"),
    "utf8",
  );
  const version = /reconcilerVersion: "([^"]+)"/.exec(motor)?.[1];
  assert.isDefined(version, "no se encontró la versión del motor de React en react-native");
  return version ?? "";
}

describe("EX-19: React en la web y en la app", () => {
  it("EX-19: la versión de React es la del motor de React Native", () => {
    const catalogo = reactDelCatalogo();
    const motor = reactDelMotor();
    assert.strictEqual(
      mayorYMenor(catalogo),
      mayorYMenor(motor),
      `El catálogo pide React ${catalogo} y React Native trae su motor en ${motor}. La menor de React es la del motor: se cambia a mano, con la línea («La app arranca», decisión 13).`,
    );
  });

  it("EX-19: la app instala el React del catálogo, sin que Expo lo cambie", () => {
    const instalada = (desdeLaApp("react/package.json") as { version: string }).version;
    assert.strictEqual(instalada, reactDelCatalogo());
    const app = JSON.parse(readFileSync(join(raiz, "aplicaciones/movil/package.json"), "utf8")) as {
      expo?: { install?: { exclude?: string[] } };
    };
    assert.include(app.expo?.install?.exclude ?? [], "react");
  });
});
