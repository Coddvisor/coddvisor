// La app del teléfono, aplicaciones/movil («La app arranca»): lo que se revisa
// leyendo sus archivos. Que no nombre ningún país (FR-01): el país llega como
// dato, nunca por el nombre de su paquete ni escrito en su configuración. La
// pantalla de muestra sí trae al Perú y a Chile como datos: es de pruebas, solo
// existe en la variante de pruebas, y la frena «revisar-tienda» en la de las
// tiendas.

import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { leerCorridas, ordenes } from "./flujos-en-el-aparato.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const app = join(raiz, "aplicaciones/movil");
const leer = (ruta: string) => readFileSync(join(app, ruta), "utf8");

interface Paquete {
  readonly name: string;
  readonly scripts?: Record<string, string>;
  readonly dependencies?: Record<string, string>;
  readonly devDependencies?: Record<string, string>;
}

/** Los nombres de los paquetes de país del monorepo (paquetes/paises/*). */
function paquetesDePais(): string[] {
  const carpeta = join(raiz, "paquetes/paises");
  return readdirSync(carpeta)
    .filter((nombre) => statSync(join(carpeta, nombre)).isDirectory())
    .map(
      (nombre) =>
        (JSON.parse(readFileSync(join(carpeta, nombre, "package.json"), "utf8")) as Paquete).name,
    );
}

/** El código de la app que llega al producto: sin pruebas, sin flujos, sin sus herramientas y sin la muestra. */
function codigoDeProducto(carpeta = app): string[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre);
    const enLaApp = relative(app, ruta);
    if (/^(node_modules|pruebas|flujos|herramientas|dist|android|ios|\..*)$/.test(enLaApp))
      return [];
    if (enLaApp === "src/muestra" || enLaApp === "app/muestra.tsx") return [];
    if (statSync(ruta).isDirectory()) return codigoDeProducto(ruta);
    return /\.(ts|tsx|json)$/.test(nombre) ? [enLaApp] : [];
  });
}

/**
 * Lo que nombra un país, armado con los datos del repositorio para que no se
 * quede viejo: el código de cada país del producto y de pruebas entre comillas,
 * cualquier zona horaria que exista (Intl la conoce), un idioma con su país
 * («es-PE») y el nombre del paquete de un país. Los nombres de los países que
 * hoy existen van aparte: no hay un dato de dónde leerlos.
 */
function unPais(): RegExp {
  const delProducto = Object.keys(
    (
      JSON.parse(readFileSync(join(raiz, "paquetes/textos/generado/formatos.json"), "utf8")) as {
        paises: Record<string, unknown>;
      }
    ).paises,
  );
  const dePruebas = readdirSync(join(raiz, "paquetes/textos/pruebas/formatos"))
    .filter((a) => a.endsWith(".json"))
    .map((a) => a.replace(/\.json$/, "").toUpperCase());
  const codigos = [...delProducto, ...dePruebas].join("|");
  const zonas = Intl.supportedValuesOf("timeZone")
    .filter((z) => z.includes("/"))
    .map((z) => z.replaceAll("/", "\\/").replaceAll("+", "\\+"))
    .join("|");
  return new RegExp(
    `["'\`](${codigos})["'\`]|["'\`](${zonas})["'\`]|["'\`][a-z]{2}-[A-Z]{2}["'\`]|Per[uú]|Chile|@coddvisor/pais-`,
  );
}
const UN_PAIS = unPais();

describe("FR-01: la app no nombra ningún país", () => {
  const paquete = JSON.parse(leer("package.json")) as Paquete;

  it("FR-01: la app no nombra ningún país", () => {
    const dependencias = [
      ...Object.keys(paquete.dependencies ?? {}),
      ...Object.keys(paquete.devDependencies ?? {}),
    ];
    const paises = paquetesDePais();
    assert.isNotEmpty(paises);
    for (const pais of paises) assert.notInclude(dependencias, pais);
    const archivos = codigoDeProducto();
    assert.include(archivos, "app.config.ts");
    assert.include(archivos, "package.json");
    for (const archivo of archivos) assert.notMatch(leer(archivo), UN_PAIS, archivo);
  });

  it("FR-01: el caso de control: un país, una zona o un idioma con país escritos en el código se ven", () => {
    assert.match('const pais = "PE";', UN_PAIS);
    assert.match("zona: 'America/Lima'", UN_PAIS);
    assert.match('new Intl.DateTimeFormat("es-PE", { timeZone: "America/Bogota" })', UN_PAIS);
    assert.match('const zona = "America/Bogota";', UN_PAIS);
    assert.match('const pais = "CL";', UN_PAIS);
    assert.notMatch('const pais = datos.pais; // "PEN" es una moneda', UN_PAIS);
  });

  it("FR-01: pnpm verificar revisa los tipos de la app, con sus rutas y su código", () => {
    assert.strictEqual(paquete.scripts?.tipos, "tsc");
    const tsconfig = JSON.parse(leer("tsconfig.json")) as { include?: string[] };
    for (const carpeta of ["app/**/*.tsx", "src/**/*.ts", "src/**/*.tsx", "pruebas/**/*.tsx"]) {
      assert.include(tsconfig.include ?? [], carpeta);
    }
  });
});

describe("RNF-PRO-08: las tareas de la app", () => {
  const paquete = JSON.parse(leer("package.json")) as Paquete;

  it("RNF-PRO-08: tiene sus tareas: tipos, pruebas, construir, flujos y revisar-tienda", () => {
    for (const tarea of ["tipos", "pruebas", "construir", "flujos", "revisar-tienda"]) {
      assert.isDefined(paquete.scripts?.[tarea], tarea);
    }
    assert.strictEqual(paquete.scripts?.pruebas, "jest");
    assert.include(paquete.scripts?.flujos ?? "", "herramientas/flujos-en-el-aparato.mjs");
  });

  it("RNF-PRO-08: sus pruebas dejan sus resultados con el reporter de jest, para el informe por ola", () => {
    const configuracion = leer("jest.config.js");
    assert.match(configuracion, /preset: "jest-expo"/);
    assert.include(configuracion, '"<rootDir>/../../herramientas/reporter-jest.ts"');
  });

  it("RNF-PRO-08: lo que genera la app no entra al repositorio", () => {
    const ignorado = (ruta: string) =>
      spawnSync("git", ["check-ignore", "-q", join("aplicaciones/movil", ruta)], { cwd: raiz })
        .status === 0;
    for (const ruta of [
      "android/build.gradle",
      "ios/Podfile",
      ".nativo/app.apk",
      ".expo/x",
      "dist/android/app.apk",
      ".resultados/x.json",
      "expo-env.d.ts",
    ]) {
      assert.isTrue(ignorado(ruta), ruta);
    }
    assert.isFalse(ignorado("app/_layout.tsx"));
  });
});

describe("EX-19: los flujos de Maestro de la app", () => {
  const flujo = (nombre: string) => leer(`flujos/${nombre}`);
  const configuracion = leer("app.config.ts");
  const paquete = /package: "([^"]+)"/.exec(configuracion)?.[1];
  const esquema = /scheme: "([^"]+)"/.exec(configuracion)?.[1];
  const corridas = JSON.parse(
    readFileSync(join(raiz, "herramientas/corridas-de-flujos.json"), "utf8"),
  ) as { pais: string }[];

  it("EX-19: los dos flujos abren la app de app.config.ts y nombran su requerimiento", () => {
    for (const nombre of ["muestra.yaml", "formatos.yaml"]) {
      const texto = flujo(nombre);
      assert.include(texto, `appId: ${paquete}`, nombre);
      assert.match(texto, /^name: "EX-19[^"]*: [^"]+"$/m, nombre);
      // Abre la muestra con el país de la corrida, que pasa flujos-en-el-aparato.ts.
      assert.include(texto, `openLink: ${esquema}://muestra?pais=\${PAIS}`, nombre);
    }
  });

  it("EX-19: lo que la corrida manda con -e llega al flujo: ningún flujo lo pisa", () => {
    // Maestro aplica el «env» del flujo después de lo que llega con -e. Una
    // variable escrita a secas, como «PAIS: PE», pisa la de la corrida: la de
    // Chile abría la muestra del Perú, revisaba los formatos del Perú y pasaba.
    // El valor de fábrica va detrás del que llega: «PAIS: ${PAIS || 'PE'}».
    const todas = leerCorridas(
      readFileSync(join(raiz, "herramientas/corridas-de-flujos.json"), "utf8"),
    );
    // Todos los flujos de la carpeta, también los que lleguen después.
    const archivos = readdirSync(join(app, "flujos"), { recursive: true })
      .map(String)
      .filter((nombre) => /\.ya?ml$/.test(nombre));
    assert.includeMembers(archivos, ["muestra.yaml", "formatos.yaml"]);
    for (const plataforma of ["android", "ios"] as const) {
      const [paso] = ordenes(plataforma, todas, { app: "aplicaciones/movil", salida: "informes" });
      const mandadas = (paso?.maestro ?? []).flatMap((parte, i, partes) =>
        partes[i - 1] === "-e" ? [parte.slice(0, parte.indexOf("="))] : [],
      );
      assert.isNotEmpty(mandadas, plataforma);
      for (const nombre of archivos) {
        // Sin los comentarios. La variable se busca en todo el flujo, no solo
        // en su cabecera, y escrita de cualquier forma: con comillas, con un
        // espacio antes de los dos puntos, entre llaves o dentro de un runFlow.
        const texto = flujo(nombre).replace(/^[ \t]*#.*$/gm, "");
        for (const variable of mandadas) {
          const definida = new RegExp(`\\b${variable}["']?[ \\t]*:[ \\t]*(.*)$`, "gm");
          // Sin valor de fábrica, la variable es la que llega.
          for (const [, escrita = ""] of texto.matchAll(definida)) {
            assert.match(
              escrita,
              new RegExp(`^\\$\\{${variable} \\|\\| '[^']+'\\}$`),
              `${nombre}: «${variable}: ${escrita}» pisa lo que manda la corrida. Se escribe «${variable}: \${${variable} || 'XX'}», con el país de fábrica en XX`,
            );
          }
        }
      }
    }
  });

  it("EX-19: cada flujo espera a que la app abra antes de mandarle el enlace", () => {
    // En Android, un enlace que llega mientras la app arranca se pierde: la app
    // le pregunta a React Native con qué enlace arrancó, y ese solo conoce el
    // del arranque. La muestra se quedaba con el país de fábrica, y la corrida
    // de Chile no veía a Chile. La app abre sola en la muestra (app/index.tsx):
    // el flujo espera a verla y recién entonces manda el enlace.
    for (const nombre of ["muestra.yaml", "formatos.yaml"]) {
      const pasos = (flujo(nombre).split(/^---$/m)[1] ?? "").replace(/^[ \t]*#.*$/gm, "");
      const lanza = pasos.indexOf("- launchApp:");
      const espera = pasos.indexOf("id: muestra-pantalla");
      const enlace = pasos.indexOf("- openLink:");
      assert.isAtLeast(lanza, 0, nombre);
      assert.isAbove(espera, lanza, `${nombre}: espera a ver la muestra después de lanzar la app`);
      assert.isAbove(enlace, espera, `${nombre}: manda el enlace después de ver la muestra`);
    }
  });

  it("EX-19: el flujo de los formatos revisa cada país de las corridas, sin dejar uno sin revisar", () => {
    const texto = flujo("formatos.yaml");
    for (const { pais } of corridas) assert.include(texto, `true: \${PAIS == '${pais}'}`, pais);
    // Un país que no tiene sus textos esperados hace fallar el flujo.
    assert.match(texto, /assertTrue: \$\{\[[^\]]+\]\.includes\(PAIS\)\}/);
  });

  it("EX-19: el Perú ve en el teléfono lo mismo que pide la especificación", () => {
    const texto = flujo("formatos.yaml");
    const cuando = (pais: string) => texto.indexOf(`\${PAIS == '${pais}'}`);
    const peru = texto.slice(cuando("PE"), cuando("CL"));
    for (const esperado of [
      String.raw`S/.1,234\\.50`,
      String.raw`S/.1,234,567\\.89`,
      "11/12/2026",
    ]) {
      assert.include(peru, esperado);
    }
    // «Hoy», «Ayer» y la raya se revisan igual en cada corrida.
    const comun = texto.slice(texto.lastIndexOf("commands:"));
    for (const id of ["hoy", "ayer", "falta"]) assert.include(comun, `id: muestra-${id}`);
    for (const esperado of ['text: "Hoy"', 'text: "Ayer"', 'text: "—"']) {
      assert.include(comun, esperado);
    }
  });
});

describe("EX-19: revisar-tienda en la app", () => {
  it("EX-19: la marca de la muestra que busca revisar-tienda es la de su pantalla", () => {
    const revisar = leer("herramientas/revisar-tienda.ts");
    const marcas = /MARCAS_DE_LA_MUESTRA = \[([^\]]+)\]/.exec(revisar)?.[1] ?? "";
    const ids = [...marcas.matchAll(/"([^"]+)"/g)].map((m) => m[1] ?? "");
    assert.isNotEmpty(ids);
    const pantalla = leer("src/muestra/pantalla.tsx");
    for (const id of ids) assert.include(pantalla, `testID="${id}"`);
  });
});

describe("RNF-PRO-08: pnpm verificar no compila la app", () => {
  it("RNF-PRO-08: «turbo run tipos pruebas e2e» corre los tipos y las pruebas de la app, pero no «construir»", () => {
    // «e2e» depende de «construir» en cada paquete: sin la excepción de la app
    // en turbo.json, pnpm verificar compilaría Android en cualquier computadora.
    const corrida = spawnSync(
      "pnpm",
      ["exec", "turbo", "run", "tipos", "pruebas", "e2e", "--dry=json"],
      { cwd: raiz, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    const tareas = (JSON.parse(corrida.stdout) as { tasks: { taskId: string }[] }).tasks.map(
      (t) => t.taskId,
    );
    assert.include(tareas, "@coddvisor/movil#tipos");
    assert.include(tareas, "@coddvisor/movil#pruebas");
    assert.notInclude(tareas, "@coddvisor/movil#construir");
  }, 60_000);
});

/** Los módulos de Node (node:…) que alcanza un archivo siguiendo sus importaciones relativas. */
function modulosDeNode(archivo: string, vistos = new Set<string>()): string[] {
  if (vistos.has(archivo)) return [];
  vistos.add(archivo);
  const codigo = readFileSync(archivo, "utf8");
  const desde = [...codigo.matchAll(/(?:import|export)[^"';]*?from\s+"([^"]+)"/g)].map(
    (m) => m[1] ?? "",
  );
  return desde.flatMap((d) =>
    d.startsWith("node:")
      ? [`${relative(raiz, archivo)} → ${d}`]
      : d.startsWith(".") && /\.tsx?$/.test(d)
        ? modulosDeNode(join(archivo, "..", d), vistos)
        : [],
  );
}

describe("EX-19: la app arma su JavaScript con Metro", () => {
  it("EX-19: las entradas de textos que usa la app (la suya y la de pruebas, por la muestra) no traen módulos de Node", () => {
    // Metro no resuelve «node:»: si la entrada de pruebas trae uno, la versión
    // de pruebas no se arma y el trabajo «App en Android» se cae.
    for (const entrada of ["paquetes/textos/movil.ts", "paquetes/textos/pruebas.ts"]) {
      assert.deepStrictEqual(modulosDeNode(join(raiz, entrada)), [], entrada);
    }
  });

  it("EX-19: el caso de control: un módulo de Node en una importación relativa se ve", () => {
    assert.isNotEmpty(
      modulosDeNode(join(raiz, "paquetes/textos/pruebas/consentimiento-congelado.test.ts")),
    );
  });
});
