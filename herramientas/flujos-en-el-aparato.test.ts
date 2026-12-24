// Las tres corridas de los flujos de la app, las mismas en Android y en el
// iPhone: el Perú en la zona de Lima, Chile, y el Perú con el aparato en otra
// zona («La app arranca», decisión 7).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import {
  type Corrida,
  entornoDeMaestro,
  esLaZona,
  leerCorridas,
  ordenes,
  permisoDelEnlace,
  quitarLaZona,
  zonaQueQuedo,
} from "./flujos-en-el-aparato.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const corridas = leerCorridas(
  readFileSync(join(raiz, "herramientas/corridas-de-flujos.json"), "utf8"),
);

describe("RNF-PRO-08: flujos-en-el-aparato", () => {
  it("RNF-PRO-08: las tres corridas: el Perú en Lima, Chile, y el Perú en otra zona", () => {
    assert.strictEqual(corridas.length, 3);
    const [lima, chile, otraZona] = corridas as [Corrida, Corrida, Corrida];
    assert.deepStrictEqual([lima.pais, lima.zona], ["PE", "America/Lima"]);
    assert.deepStrictEqual([chile.pais, chile.zona], ["CL", "America/Santiago"]);
    assert.strictEqual(otraZona.pais, "PE");
    assert.notStrictEqual(otraZona.zona, "America/Lima");
    assert.strictEqual(new Set(corridas.map((c) => c.nombre)).size, 3);
  });

  it("RNF-PRO-08: cada corrida pone la zona del aparato y deja su informe JUnit con su nombre", () => {
    const pasos = ordenes("android", corridas, { app: "aplicaciones/movil", salida: "/tmp/f" });
    assert.strictEqual(pasos.length, 3);
    const [primero] = pasos;
    assert.deepStrictEqual(primero?.zona, [
      "adb",
      "shell",
      "service",
      "call",
      "alarm",
      "3",
      "s16",
      "America/Lima",
    ]);
    assert.deepStrictEqual(primero?.maestro, [
      "maestro",
      "test",
      "aplicaciones/movil/flujos",
      "--format",
      "junit",
      "--output",
      "/tmp/f/1.xml",
      "--test-suite-name",
      "Perú en Lima",
      "-e",
      "PAIS=PE",
    ]);
    // adb termina bien aunque Android no cambie la zona: se comprueba después.
    assert.deepStrictEqual(primero?.comprobar, ["adb", "shell", "getprop", "persist.sys.timezone"]);
    assert.deepStrictEqual(
      pasos.map((p) => p.informe),
      ["/tmp/f/1.xml", "/tmp/f/2.xml", "/tmp/f/3.xml"],
    );
  });

  it("RNF-PRO-08: en el iPhone, la zona se le pone solo al simulador: corren las tres sin tocar la Mac", () => {
    const pasos = ordenes("ios", corridas, {
      app: "aplicaciones/movil",
      salida: "/tmp/f",
      simulador: "UDID",
    });
    const dentro = ["xcrun", "simctl", "spawn", "UDID", "launchctl"];
    assert.deepStrictEqual(
      pasos.map((p) => p.zona),
      corridas.map((c) => [...dentro, "setenv", "TZ", c.zona]),
    );
    assert.deepStrictEqual(pasos[0]?.comprobar, [...dentro, "getenv", "TZ"]);
    // Al terminar, el simulador vuelve a la zona de la Mac.
    assert.deepStrictEqual(quitarLaZona("UDID"), [...dentro, "unsetenv", "TZ"]);
    // Ni la clave ni la hora de la Mac: corre en la computadora de quien trabaja.
    assert.notMatch(JSON.stringify(pasos), /sudo|systemsetup|localtime/);
  });

  it("RNF-PRO-08: en el iPhone, Maestro usa el simulador que se le dice, aunque haya otro abierto", () => {
    const maestro = (simulador?: string) =>
      ordenes("ios", corridas, {
        app: "aplicaciones/movil",
        salida: "/tmp/f",
        ...(simulador === undefined ? {} : { simulador }),
      })[0]?.maestro.slice(0, 4);
    assert.deepStrictEqual(maestro("UDID"), ["maestro", "--udid", "UDID", "test"]);
    // Sin decirle cuál, el que esté abierto.
    assert.deepStrictEqual(maestro()?.slice(0, 2), ["maestro", "test"]);
  });

  it("RNF-PRO-08: en el iPhone, la pregunta «¿Abrir en Coddvisor?» queda respondida antes de correr", () => {
    // El iPhone la hace la primera vez que alguien abre un enlace de la app, y
    // tapa la pantalla. La respuesta es del esquema y la app de app.config.ts.
    const configuracion = readFileSync(join(raiz, "aplicaciones/movil/app.config.ts"), "utf8");
    const esquema = /scheme: "([^"]+)"/.exec(configuracion)?.[1];
    const app = /bundleIdentifier: "([^"]+)"/.exec(configuracion)?.[1];
    assert.isDefined(esquema);
    assert.isDefined(app);
    assert.deepStrictEqual(permisoDelEnlace("UDID"), [
      "xcrun",
      "simctl",
      "spawn",
      "UDID",
      "defaults",
      "write",
      "com.apple.launchservices.schemeapproval",
      `com.apple.CoreSimulator.CoreSimulatorBridge-->${esquema}`,
      app,
    ]);
    const programa = readFileSync(join(raiz, "herramientas/flujos-en-el-aparato.mjs"), "utf8");
    const permiso = programa.indexOf("correr(permisoDelEnlace(");
    assert.isAbove(permiso, 0);
    assert.isBelow(permiso, programa.indexOf("correr(paso.maestro"));
  });

  it("RNF-PRO-08: espera a que el aparato muestre la zona que se le puso antes de dar la corrida por mala", () => {
    // Poner la zona puede terminar antes de que el aparato la muestre: primero
    // no responde nada y después, la de la corrida anterior.
    const lecturas = ["", "America/Lima\n", "America/Santiago\n"];
    let esperas = 0;
    const leida = zonaQueQuedo(
      "America/Santiago",
      () => lecturas.shift() ?? "",
      () => {
        esperas += 1;
      },
    );
    assert.strictEqual(leida, "America/Santiago");
    assert.strictEqual(esperas, 2);
    assert.isTrue(esLaZona(leida, "America/Santiago"));
  });

  it("RNF-PRO-08: si la zona no cambia, deja de esperar y dice en cuál quedó el aparato", () => {
    let lecturas = 0;
    let esperas = 0;
    const leida = zonaQueQuedo(
      "Asia/Tokyo",
      () => {
        lecturas += 1;
        return "America/Lima\n";
      },
      () => {
        esperas += 1;
      },
      5,
    );
    assert.strictEqual(leida, "America/Lima");
    assert.strictEqual(lecturas, 5);
    // Espera entre una lectura y la siguiente, no después de la última.
    assert.strictEqual(esperas, 4);
    assert.isFalse(esLaZona(leida, "Asia/Tokyo"));
  });

  it("RNF-PRO-08: la zona leída es la pedida entera", () => {
    assert.isTrue(esLaZona("America/Lima\n", "America/Lima"));
    assert.isFalse(esLaZona("", "America/Lima"));
    // Una zona cuyo nombre empieza o termina igual no es la misma.
    assert.isFalse(esLaZona("Etc/GMT+5", "Etc/GMT"));
    assert.isFalse(esLaZona("Antarctica/America/Lima", "America/Lima"));
  });

  it("RNF-PRO-08: una corrida con la zona equivocada no vale, y cada vez deja sus informes en una carpeta nueva", () => {
    const programa = readFileSync(join(raiz, "herramientas/flujos-en-el-aparato.mjs"), "utf8");
    const revisa = programa.indexOf("!esLaZona(leida, paso.corrida.zona)");
    assert.isAbove(revisa, 0);
    assert.isBelow(revisa, programa.indexOf("correr(paso.maestro"));
    // Un informe viejo no puede pasar por el de hoy, ni quedar en el repositorio.
    assert.match(programa, /mkdtempSync\(join\(process\.env\.RUNNER_TEMP \?\? tmpdir\(\)/);
  });

  it("RNF-PRO-08: en el iPhone, Maestro espera más que de fábrica a su controlador", () => {
    // En la Mac de GitHub, la primera vez el controlador de Maestro tarda más de
    // los 120 segundos que Maestro espera de fábrica, y la primera corrida no
    // llegaba a empezar («iOS driver not ready in time»).
    const dado = entornoDeMaestro("ios", {});
    assert.isAbove(Number(dado.MAESTRO_DRIVER_STARTUP_TIMEOUT), 120_000);
    // Lo que ya venga puesto se respeta, y Android no lo necesita.
    assert.deepEqual(entornoDeMaestro("ios", { MAESTRO_DRIVER_STARTUP_TIMEOUT: "60000" }), {});
    assert.deepEqual(entornoDeMaestro("android", {}), {});
  });

  it("RNF-PRO-08: el programa le pasa ese entorno a Maestro", () => {
    const programa = readFileSync(join(raiz, "herramientas/flujos-en-el-aparato.mjs"), "utf8");
    assert.include(programa, "entornoDeMaestro(plataforma, process.env)");
  });

  it("RNF-PRO-08: una corrida mal escrita frena", () => {
    assert.throws(() => leerCorridas("[]"), /corridas-de-flujos\.json/);
    assert.throws(() => leerCorridas('[{"nombre":"x","pais":"PE"}]'), /corridas-de-flujos\.json/);
    assert.throws(
      () => leerCorridas('[{"nombre":"x","pais":"Perú","zona":"America/Lima"}]'),
      /corridas-de-flujos\.json/,
    );
    // Una zona que no existe dejaría la corrida en la zona de siempre sin avisar.
    assert.throws(
      () => leerCorridas('[{"nombre":"x","pais":"PE","zona":"Mars/Olympus"}]'),
      /corridas-de-flujos\.json/,
    );
  });
});
