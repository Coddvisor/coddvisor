// El conversor de Maestro: lee el informe JUnit que escribe «maestro test
// --format junit» y deja los resultados de los flujos con la misma forma que
// los de Vitest, en el .resultados/ de la app, donde el informe por ola los busca.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, assert, describe, it } from "vitest";
import { archivoDeFlujos, escribirFlujos, leerJUnitDeMaestro } from "./flujos-corridos.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const carpeta = join(raiz, "aplicaciones", "de-prueba-del-conversor");
const archivo = archivoDeFlujos(carpeta);

// Una salida real: la forma exacta que escribe JUnitTestSuiteReporter.kt de
// Maestro (su prueba JUnitTestSuiteReporterTest.kt, leída el 12-dic-2026), con
// el nombre de la corrida en «testsuite» (--test-suite-name), un flujo que pasa
// y uno que falla.
const salidaReal = `<?xml version='1.0' encoding='UTF-8'?>
<testsuites>
  <testsuite name="Perú en Lima" device="emulator-5554" tests="2" failures="1" time="552.743" timestamp="2026-12-12T10:00:00">
    <testcase id="EX-19: la muestra abre" name="EX-19: la muestra abre" classname="EX-19: la muestra abre" file="flujos/muestra.yaml" time="421.573" timestamp="2026-12-12T10:00:01" status="SUCCESS"/>
    <testcase id="EX-19: los formatos &amp; las fechas" name="EX-19: los formatos &amp; las fechas" classname="EX-19: los formatos &amp; las fechas" file="flujos/formatos.yaml" time="131.846" timestamp="2026-12-12T10:07:03" status="ERROR">
      <failure>Assertion is false: &quot;S/ 1,234.50&quot; is visible</failure>
    </testcase>
  </testsuite>
</testsuites>
`;

afterEach(() => rmSync(carpeta, { recursive: true, force: true }));

describe("RNF-PRO-08: flujos-corridos", () => {
  it("RNF-PRO-08: el conversor de Maestro lee una salida real", () => {
    assert.deepStrictEqual(leerJUnitDeMaestro(salidaReal, carpeta), [
      {
        ruta: "aplicaciones/de-prueba-del-conversor/flujos/muestra.yaml",
        nombre: "Perú en Lima > EX-19: la muestra abre",
        estado: "passed",
        seEsperaQueFalle: false,
      },
      {
        ruta: "aplicaciones/de-prueba-del-conversor/flujos/formatos.yaml",
        nombre: "Perú en Lima > EX-19: los formatos & las fechas",
        estado: "failed",
        seEsperaQueFalle: false,
      },
    ]);
  });

  it("RNF-PRO-08: solo SUCCESS pasa; WARNING y ERROR fallan, y lo que no terminó queda saltado", () => {
    const flujo = (status: string) =>
      `<testcase id="a" name="${status}" classname="a" file="a.yaml" status="${status}"/>`;
    const texto = `<testsuites><testsuite name="s" tests="5" failures="1">${[
      "SUCCESS",
      "WARNING",
      "ERROR",
      "CANCELED",
      "STOPPED",
    ]
      .map(flujo)
      .join("")}</testsuite></testsuites>`;
    assert.deepStrictEqual(
      leerJUnitDeMaestro(texto, carpeta).map((p) => [p.nombre, p.estado]),
      [
        ["s > SUCCESS", "passed"],
        ["s > WARNING", "failed"],
        ["s > ERROR", "failed"],
        ["s > CANCELED", "skipped"],
        ["s > STOPPED", "skipped"],
      ],
    );
  });

  it("RNF-PRO-08: una corrida sin flujos no se queda con los de la siguiente", () => {
    const texto = `<testsuites>
  <testsuite name="Chile" tests="0" failures="0"/>
  <testsuite name="Perú en Lima" tests="1" failures="0">
    <testcase id="a" name="EX-19: a" classname="a" file="a.yaml" status="SUCCESS"/>
  </testsuite>
</testsuites>`;
    assert.deepStrictEqual(
      leerJUnitDeMaestro(texto, carpeta).map((p) => p.nombre),
      ["Perú en Lima > EX-19: a"],
    );
  });

  it("RNF-PRO-08: un «>» dentro de un atributo no corta el flujo", () => {
    const texto = `<testsuites><testsuite name="s"><testcase id="a" name="total > 0" classname="a" file="a.yaml" status="SUCCESS"/></testsuite></testsuites>`;
    assert.deepStrictEqual(
      leerJUnitDeMaestro(texto, carpeta).map((p) => [p.nombre, p.estado]),
      [["s > total > 0", "passed"]],
    );
  });

  it("RNF-PRO-08: lo que no es un informe de Maestro frena", () => {
    assert.throws(() => leerJUnitDeMaestro("<html></html>", carpeta), /no es un informe JUnit/);
    assert.throws(
      () =>
        leerJUnitDeMaestro(
          `<testsuites><testsuite name="s"><testcase name="sin estado"/></testsuite></testsuites>`,
          carpeta,
        ),
      /sin estado/,
    );
  });

  it("RNF-PRO-08: junta las tres corridas en el archivo -flujos.json de la app, y borra el de antes al empezar", () => {
    mkdirSync(carpeta, { recursive: true });
    const lima = join(carpeta, "lima.xml");
    const chile = join(carpeta, "chile.xml");
    writeFileSync(lima, salidaReal);
    writeFileSync(chile, salidaReal.replaceAll("Perú en Lima", "Chile"));
    escribirFlujos(carpeta, [lima, chile]);
    assert.match(archivo, /\.resultados[/\\]aplicaciones-de-prueba-del-conversor-flujos\.json$/);
    const { pruebas } = JSON.parse(readFileSync(archivo, "utf8")) as {
      pruebas: { nombre: string }[];
    };
    assert.deepStrictEqual(
      pruebas.map((p) => p.nombre),
      [
        "Perú en Lima > EX-19: la muestra abre",
        "Perú en Lima > EX-19: los formatos & las fechas",
        "Chile > EX-19: la muestra abre",
        "Chile > EX-19: los formatos & las fechas",
      ],
    );
    // La corrida siguiente borra el archivo de la anterior al empezar, como el
    // reporter de jest: uno viejo, o el que devolvió la memoria de Turbo, no la frena.
    escribirFlujos(carpeta, [lima]);
    const otra = JSON.parse(readFileSync(archivo, "utf8")) as { pruebas: unknown[] };
    assert.strictEqual(otra.pruebas.length, 2);
  });

  it("RNF-PRO-08: un flujo dentro de un comentario o de un CDATA no cuenta", () => {
    const texto = `<testsuites><testsuite name="s">
  <!-- <testcase name="EX-19: comentado" file="a.yaml" status="SUCCESS"/> -->
  <testcase name="EX-19: falla" file="a.yaml" status="ERROR"><failure><![CDATA[<testcase name="EX-19: escondido" status="SUCCESS"/>]]></failure></testcase>
</testsuite></testsuites>`;
    assert.deepStrictEqual(
      leerJUnitDeMaestro(texto, carpeta).map((p) => [p.nombre, p.estado]),
      [["s > EX-19: falla", "failed"]],
    );
  });
});
