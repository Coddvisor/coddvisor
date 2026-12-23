// Las tres corridas de los flujos de la app, las mismas en Android y en el
// iPhone: el Perú en la zona de Lima, Chile, y el Perú con el aparato en otra
// zona («La app arranca», decisión 7).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import {
  type Corrida,
  corridasDeAqui,
  entornoDeMaestro,
  esLaZona,
  leerCorridas,
  ordenes,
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

  it("RNF-PRO-08: en el iPhone, la zona es la de la Mac antes de arrancar el simulador", () => {
    const [primero] = ordenes("ios", corridas, { app: "aplicaciones/movil", salida: "/tmp/f" });
    assert.deepStrictEqual(primero?.zona, ["sudo", "systemsetup", "-settimezone", "America/Lima"]);
    assert.include(primero?.maestro ?? [], "--test-suite-name");
  });

  it("RNF-PRO-08: en el iPhone, la zona que quedó se lee sin pedir la clave de la Mac", () => {
    const [primero] = ordenes("ios", corridas, { app: "aplicaciones/movil", salida: "/tmp/f" });
    assert.deepStrictEqual(primero?.comprobar, ["readlink", "/etc/localtime"]);
  });

  it("RNF-PRO-08: en la computadora de quien trabaja, el iPhone corre solo las corridas de su zona y no toca la Mac", () => {
    // readlink /etc/localtime, como lo da una Mac en Lima.
    const { corren, quedan } = corridasDeAqui(corridas, "/var/db/timezone/zoneinfo/America/Lima\n");
    assert.deepStrictEqual(
      corren.map((c) => c.nombre),
      ["Perú en Lima"],
    );
    assert.deepStrictEqual(
      quedan.map((c) => c.zona),
      ["America/Santiago", "Asia/Tokyo"],
    );
    const pasos = ordenes("ios", corren, {
      app: "aplicaciones/movil",
      salida: "/tmp/f",
      sinCambiarLaZona: true,
    });
    assert.deepStrictEqual(
      pasos.map((p) => p.zona),
      [[]],
    );
    assert.notInclude(JSON.stringify(pasos), "sudo");
    // Una Mac en otra zona no corre ninguna: no hay nada que confundir con Lima.
    assert.deepStrictEqual(
      corridasDeAqui(corridas, "/var/db/timezone/zoneinfo/Europe/Madrid").corren,
      [],
    );
  });

  it("RNF-PRO-08: espera a que la Mac muestre la zona que se le puso antes de dar la corrida por mala", () => {
    // La corrida 51212417484 de «App en iPhone»: «systemsetup» terminó y
    // /etc/localtime todavía no había cambiado. Primero no respondió nada y
    // después respondió la zona de la corrida anterior.
    const lecturas = [
      "",
      "/var/db/timezone/zoneinfo/America/Lima\n",
      "/var/db/timezone/zoneinfo/America/Santiago\n",
    ];
    let esperas = 0;
    const leida = zonaQueQuedo(
      "America/Santiago",
      () => lecturas.shift() ?? "",
      () => {
        esperas += 1;
      },
    );
    assert.strictEqual(leida, "/var/db/timezone/zoneinfo/America/Santiago");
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
        return "/var/db/timezone/zoneinfo/America/Lima\n";
      },
      () => {
        esperas += 1;
      },
      5,
    );
    assert.strictEqual(leida, "/var/db/timezone/zoneinfo/America/Lima");
    assert.strictEqual(lecturas, 5);
    // Espera entre una lectura y la siguiente, no después de la última.
    assert.strictEqual(esperas, 4);
    assert.isFalse(esLaZona(leida, "Asia/Tokyo"));
  });

  it("RNF-PRO-08: la zona leída es la pedida entera, como la da una Mac o un Android", () => {
    assert.isTrue(esLaZona("/var/db/timezone/zoneinfo/America/Lima\n", "America/Lima"));
    assert.isTrue(esLaZona("America/Lima\n", "America/Lima"));
    assert.isFalse(esLaZona("", "America/Lima"));
    // Una zona cuyo nombre empieza igual no es la misma.
    assert.isFalse(esLaZona("/var/db/timezone/zoneinfo/Etc/GMT+5", "Etc/GMT"));
    assert.isFalse(esLaZona("/var/db/timezone/zoneinfo/Antarctica/Lima", "America/Lima"));
  });

  it("RNF-PRO-08: el programa espera la zona antes de arrancar el simulador", () => {
    const programa = readFileSync(join(raiz, "herramientas/flujos-en-el-aparato.mjs"), "utf8");
    const espera = programa.indexOf("zonaQueQuedo(");
    assert.isAbove(espera, -1, "el programa ya no espera a que la zona cambie");
    assert.isBelow(espera, programa.indexOf('"simctl", "boot"'));
    assert.notInclude(programa, ".includes(paso.corrida.zona)");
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
