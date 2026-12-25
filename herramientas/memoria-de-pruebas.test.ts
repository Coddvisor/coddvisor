// La memoria de Turbo (turbo.json): en una solicitud, las pruebas de un paquete
// que no cambió no se vuelven a correr, se repite su resultado. Eso es seguro
// solo si Turbo ve todo lo que esas pruebas leen. Lo de su propia carpeta y lo
// de los paquetes de los que depende lo ve solo; lo demás, solo si está en
// «globalDependencies». Estas pruebas frenan cuando un paquete empieza a leer
// algo de afuera que nadie declaró, y cuando la hoja que lee el informe por ola
// no queda guardada en la memoria (lo que pasó el 5-dic-2026, commit 57fe883).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, describe, it } from "vitest";
import { archivoDeFlujos as hojaDeMaestro } from "./flujos-corridos.ts";
import {
  bases,
  cubre,
  dentroDe,
  esDePrueba,
  resolver,
  rutasArmadas,
  rutasRelativas,
  usaElDirectorioDeTrabajo,
  usaGit,
} from "./memoria-de-pruebas.ts";
import { archivoDeResultados as hojaDeVitest } from "./pruebas-corridas.ts";
import { sinEsperas } from "./reparto.ts";
import { archivoDeResultados as hojaDePlaywright } from "./reporter-playwright.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
interface Tarea {
  cache?: boolean;
  outputs?: string[];
  dependsOn?: string[];
  env?: string[];
}
const turbo = JSON.parse(readFileSync(join(raiz, "turbo.json"), "utf8")) as {
  globalDependencies?: string[];
  globalEnv?: string[];
  tasks: Record<string, Tarea>;
};
const compartidos = turbo.globalDependencies ?? [];

/** Los archivos que ve Turbo: los de git y los nuevos que git no ignora. */
function archivos(...carpetas: string[]): string[] {
  return execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", ...carpetas],
    { cwd: raiz, encoding: "utf8" },
  )
    .split("\0")
    .filter((ruta) => ruta !== "" && existsSync(join(raiz, ruta)));
}

const DE_TEXTO = /\.(ts|tsx|mts|cts|js|mjs|cjs|json|css|html)$/;
const existe = (ruta: string) => !ruta.startsWith("../") && existsSync(join(raiz, ruta));
const leer = (ruta: string) => readFileSync(join(raiz, ruta), "utf8");

describe("rutasRelativas", () => {
  it("encuentra las rutas entre comillas dobles, simples o de plantilla", () => {
    const texto = `reporters: ["../../herramientas/a.ts"]; import x from './b.css'; f(\`../c.svg\`);`;
    assert.deepStrictEqual(rutasRelativas(texto), [
      "../../herramientas/a.ts",
      "./b.css",
      "../c.svg",
    ]);
  });

  it("con una parte que cambia (una variable de la plantilla) se queda con la carpeta fija", () => {
    assert.deepStrictEqual(rutasRelativas(`\`../../marca/logo/\${nombre}.svg\``), [
      "../../marca/logo/",
    ]);
  });

  it("los nombres de paquetes, de node: y las direcciones web no son rutas", () => {
    const texto = `import "@coddvisor/nucleo"; import "node:fs"; f("https://x.pe/../y"); f("a/../b");`;
    assert.deepStrictEqual(rutasRelativas(texto), []);
  });
});

describe("las otras formas de nombrar una ruta", () => {
  it("después de un espacio, como en un script de package.json, o en un url() de CSS sin comillas", () => {
    assert.deepStrictEqual(rutasRelativas(`"pruebas": "vitest run --config ../../x.mjs"`), [
      "../../x.mjs",
    ]);
    assert.deepStrictEqual(rutasRelativas("src: url(../../marca/x.woff2);"), [
      "../../marca/x.woff2",
    ]);
  });

  it('«..» solo, como en new URL("..", import.meta.url), es la carpeta de arriba', () => {
    assert.deepStrictEqual(rutasRelativas(`new URL("..", import.meta.url)`), ["../"]);
  });

  it("una ruta armada por piezas desde la carpeta del archivo se junta", () => {
    assert.deepStrictEqual(
      rutasArmadas(`const RAIZ = join(import.meta.dirname, "..", "..", "..");`),
      ["../../.."],
    );
    assert.deepStrictEqual(rutasArmadas(`resolve(__dirname, "../dist", 'a.js')`), ["../dist/a.js"]);
  });

  it("si una pieza cambia, se junta hasta ahí: la carpeta fija también cuenta", () => {
    assert.deepStrictEqual(rutasArmadas(`join(import.meta.dirname, "..", nombre, "x.ts")`), [".."]);
  });

  it("varios «..» seguidos suben varios niveles, aunque la carpeta de partida sea una variable", () => {
    assert.deepStrictEqual(
      rutasArmadas(`const AQUI = x; join(AQUI, "..", "..", "..", "modulos");`),
      ["../../../modulos"],
    );
  });

  it("una plantilla o una suma que parte de la carpeta del archivo también se ve", () => {
    assert.deepStrictEqual(
      rutasArmadas(`const a = \`\${import.meta.dirname}/../../../modulos/x.ts\`;`),
      ["../../../modulos/x.ts"],
    );
    assert.deepStrictEqual(rutasArmadas(`const b = __dirname + "/../../marca/x.css";`), [
      "../../marca/x.css",
    ]);
  });

  it("pregunta a git, o lee desde donde se corre", () => {
    assert.isTrue(usaGit(`execFileSync("git", ["show", "origin/main:x"])`));
    assert.isTrue(usaGit(`execSync('git rev-parse HEAD')`));
    assert.isTrue(usaGit(`execFileSync("/usr/bin/git", ["log"])`));
    assert.isTrue(usaGit(`import simpleGit from "simple-git";`));
    assert.isFalse(usaGit(`const url = "https://github.com/x";`));
    assert.isTrue(usaElDirectorioDeTrabajo(`join(process.cwd(), "x")`));
    assert.isFalse(usaElDirectorioDeTrabajo(`import.meta.dirname`));
  });

  it("reconoce los archivos de prueba, que ningún otro paquete importa", () => {
    assert.isTrue(esDePrueba("paquetes/base/pruebas/a.ts"));
    assert.isTrue(esDePrueba("aplicaciones/talento/pruebas-e2e/servidor.ts"));
    assert.isTrue(esDePrueba("paquetes/x/src/a.test.ts"));
    assert.isFalse(esDePrueba("paquetes/x/src/a.ts"));
    assert.isFalse(esDePrueba("paquetes/x/vitest.config.mjs"));
  });
});

describe("resolver y bases", () => {
  it("resuelve desde una carpeta, relativo a la raíz", () => {
    assert.strictEqual(resolver("paquetes/base", "../../herramientas/a.ts"), "herramientas/a.ts");
    assert.strictEqual(resolver("paquetes/paises/pe", "../../../marca/"), "marca/");
  });

  it("una ruta que se sale del repositorio no se pierde: queda con su «../»", () => {
    assert.strictEqual(resolver("paquetes/base", "../../../fuera.txt"), "../fuera.txt");
  });

  it("subir hasta la raíz del repositorio se ve como «./», con o sin la barra final", () => {
    assert.strictEqual(resolver("paquetes/base", "../../"), "./");
    assert.strictEqual(resolver("paquetes/textos/pruebas", "../../.."), "./");
  });

  it("un archivo resuelve desde su carpeta y desde cada una hacia arriba, hasta su paquete", () => {
    assert.deepStrictEqual(bases("paquetes/tokens/pruebas/a/b.test.ts", "paquetes/tokens"), [
      "paquetes/tokens/pruebas/a",
      "paquetes/tokens/pruebas",
      "paquetes/tokens",
    ]);
    assert.deepStrictEqual(bases("paquetes/base/vitest.config.mjs", "paquetes/base"), [
      "paquetes/base",
    ]);
  });

  it("otro paquete que empieza igual queda fuera", () => {
    assert.isTrue(dentroDe("paquetes/base/src/a.ts", "paquetes/base"));
    assert.isFalse(dentroDe("paquetes/base-extra/a.ts", "paquetes/base"));
  });
});

describe("cubre", () => {
  it("una carpeta con ** cubre todo lo de adentro y nada de al lado", () => {
    assert.isTrue(cubre(["marca/**"], "marca/logo/a.svg"));
    assert.isFalse(cubre(["marca/**"], "marcas/a.svg"));
  });

  it("una línea con «!» saca lo que otra metió", () => {
    const salidas = [".resultados/*.json", "!.resultados/*-e2e.json"];
    assert.isTrue(cubre(salidas, ".resultados/paquetes-base.json"));
    assert.isFalse(cubre(salidas, ".resultados/aplicaciones-talento-e2e.json"));
  });

  it("una carpeta nombrada a medias («marca/logo/») está cubierta si lo está lo de adentro", () => {
    assert.isTrue(cubre(["marca/**"], "marca/logo/"));
    assert.isFalse(cubre(["marca/colores.css"], "marca/logo/"));
  });

  it("la raíz entera («./») no la cubre ninguna línea", () => {
    assert.isFalse(cubre(["marca/**", ".nvmrc"], "./"));
  });
});

describe("la memoria de Turbo", () => {
  it("guarda las pruebas y la prueba de punta a punta", () => {
    assert.notStrictEqual(turbo.tasks.pruebas?.cache, false);
    assert.notStrictEqual(turbo.tasks.e2e?.cache, false);
  });

  it("un dibujo del taller de marca no repite las pruebas; lo que usan los paquetes, sí", () => {
    // La solicitud 710 (23-dic-2026) cambió cuatro archivos del taller y corrió todo.
    assert.isFalse(cubre(compartidos, "marca/taller/gato/LEEME.md"));
    for (const ruta of ["marca/colores.css", "marca/logo/", "marca/fuentes/"]) {
      assert.isTrue(cubre(compartidos, ruta), ruta);
    }
  });

  it("guarda la hoja de Vitest con «pruebas», y no con «e2e»", () => {
    const paquete = join(raiz, "paquetes", "base");
    const hoja = relative(paquete, hojaDeVitest(paquete)).split(sep).join("/");
    assert.isTrue(cubre(turbo.tasks.pruebas?.outputs ?? [], hoja), hoja);
    assert.isFalse(cubre(turbo.tasks.e2e?.outputs ?? [], hoja), hoja);
  });

  it("guarda la hoja de Playwright con «e2e», y no con «pruebas»", () => {
    const paquete = join(raiz, "aplicaciones", "talento");
    const hoja = relative(paquete, hojaDePlaywright(join(paquete, "playwright.config.ts")))
      .split(sep)
      .join("/");
    assert.isTrue(cubre(turbo.tasks.e2e?.outputs ?? [], hoja), hoja);
    assert.isFalse(cubre(turbo.tasks.pruebas?.outputs ?? [], hoja), hoja);
  });

  it("ve todo lo que un paquete lee fuera de su carpeta, y lo que eso a su vez lee", () => {
    const { paquetes, paqueteDe, alcance, sinMemoria, archivosDePaquetes, pruebaPropia } =
      repositorio();
    const pendientes = archivosDePaquetes.flatMap((ruta) => {
      const paquete = paqueteDe(ruta);
      if (!paquete) return [];
      // Las pruebas de un paquete sin memoria corren siempre: pueden leer lo que quieran.
      if (pruebaPropia(ruta, paquete) && sinMemoria(paquete)) return [];
      const suyos = alcance(paquete);
      return lee(ruta, paquete)
        .filter((destino) => destino !== "./" && !suyos.some((p) => dentroDe(destino, p)))
        .map((destino) => ({ desde: ruta, destino }));
    });

    // Lo de afuera puede leer otra cosa más: también tiene que estar declarada.
    // Ahí no cuenta subir hasta la raíz: los archivos compartidos la usan para
    // nombrar lo que escriben (pruebas-corridas.ts).
    const vistos = new Set<string>();
    const sinDeclarar: string[] = [];
    while (pendientes.length > 0) {
      const { desde, destino } = pendientes.pop() as { desde: string; destino: string };
      if (vistos.has(destino)) continue;
      vistos.add(destino);
      if (!cubre(compartidos, destino)) sinDeclarar.push(`${desde} lee ${destino}`);
      if (!DE_TEXTO.test(destino) || paquetes.some((p) => dentroDe(destino, p.carpeta))) continue;
      for (const siguiente of lee(destino, posix.dirname(destino))) {
        if (siguiente !== "./") pendientes.push({ desde: destino, destino: siguiente });
      }
    }
    assert.deepStrictEqual(
      sinDeclarar.sort(),
      [],
      "Agréguelos a «globalDependencies» de turbo.json: si no, la memoria repite el resultado de esas pruebas aunque cambien.",
    );
  });

  it("un paquete que sube hasta la raíz del repositorio, o lee desde donde se corre, no usa la memoria", () => {
    const { paquetes, paqueteDe, sinMemoria, archivosDePaquetes, pruebaPropia } = repositorio();
    // Una herramienta que se corre a mano (herramientas/ de un paquete, con su propio script, como
    // `comparar`) no la corre ninguna tarea de Turbo: no hay memoria que se pueda quedar vieja.
    const aMano = (ruta: string, carpeta: string) => {
      const scripts = paquetes.find((p) => p.carpeta === carpeta)?.scripts ?? {};
      const propio = ruta.slice(carpeta.length + 1);
      return (
        propio.startsWith("herramientas/") &&
        Object.entries(scripts).some(
          ([nombre, orden]) =>
            !["tipos", "pruebas", "e2e", "construir"].includes(nombre) &&
            String(orden).includes(propio),
        )
      );
    };
    const sueltos = archivosDePaquetes.flatMap((ruta) => {
      const paquete = paqueteDe(ruta);
      if (!paquete || aMano(ruta, paquete)) return [];
      const motivos = [
        lee(ruta, paquete).includes("./") ? "sube hasta la raíz" : "",
        usaElDirectorioDeTrabajo(leer(ruta)) ? "lee desde donde se corre (process.cwd)" : "",
      ].filter(Boolean);
      if (motivos.length === 0 || (pruebaPropia(ruta, paquete) && sinMemoria(paquete))) return [];
      return [`${ruta} ${motivos.join(" y ")}`];
    });
    assert.deepStrictEqual(
      sueltos,
      [],
      "Desde ahí puede leer cualquier archivo, y Turbo no sabe cuál. Que lo haga una prueba de herramientas/ (corre siempre), o ponga «cache»: false en la tarea de su paquete en turbo.json.",
    );
  });

  it("un paquete cuyas pruebas preguntan a git pone en la huella lo que git responde, o no usa la memoria", () => {
    const { paqueteDe, sinMemoria, archivosDePaquetes, nombreDe } = repositorio();
    const sinHuella = archivosDePaquetes.filter((ruta) => {
      const paquete = paqueteDe(ruta);
      if (!paquete || !usaGit(leer(ruta))) return false;
      // Un archivo de punta a punta lo corre «e2e»; los demás, «pruebas».
      const cual = /(^|\/)pruebas-e2e\/|\.e2e\.[cm]?[jt]sx?$/.test(ruta) ? "e2e" : "pruebas";
      const tarea = turbo.tasks[`${nombreDe(paquete)}#${cual}`];
      return !sinMemoria(paquete) && (tarea?.env ?? []).length === 0;
    });
    assert.deepStrictEqual(
      sinHuella,
      [],
      "Lo que responde git no está en ningún archivo del paquete. Póngalo en una variable de «env» de su tarea en turbo.json y llénela en cimientos.yml. Si depende de la historia (qué cambió la rama), va en una prueba de herramientas/, que corre siempre.",
    );
  });

  it("cada variable que entra en la huella la llena el flujo de GitHub, o la pone GitHub", () => {
    const flujo = leer(".github/workflows/cimientos.yml");
    const DE_GITHUB = new Set(["ImageOS", "ImageVersion"]);
    const variables = [
      ...(turbo.globalEnv ?? []),
      ...Object.values(turbo.tasks).flatMap((tarea) => tarea.env ?? []),
    ];
    const vacias = variables.filter((v) => !DE_GITHUB.has(v) && !flujo.includes(`${v}=`));
    assert.deepStrictEqual(vacias, []);
  });

  it("la tarea de un paquete repite lo que pide la tarea general: la de un paquete la reemplaza entera", () => {
    // Única forma distinta: un paquete sin el script de esa tarea puede dejarla
    // sin dependencias, para que Turbo no le corra lo que la general pide antes.
    // No corre nada, así que no tiene memoria que se quede vieja. La usa la app
    // del teléfono, sin «e2e»: así «pnpm verificar» no compila Android.
    const { paquetes } = repositorio();
    const sinScript = (nombre: string) => {
      const [paquete = "", cual = ""] = nombre.split("#");
      const datos = paquetes.find((p) => p.name === paquete) as
        | { scripts?: Record<string, string> }
        | undefined;
      return datos !== undefined && datos.scripts?.[cual] === undefined;
    };
    const distintas = Object.entries(turbo.tasks)
      .filter(([nombre]) => nombre.includes("#"))
      .filter(
        ([nombre, tarea]) => !(sinScript(nombre) && JSON.stringify(tarea) === '{"dependsOn":[]}'),
      )
      .filter(([nombre, tarea]) => {
        const general = turbo.tasks[nombre.split("#")[1] ?? ""] ?? {};
        const mismasDependencias =
          JSON.stringify(tarea.dependsOn) === JSON.stringify(general.dependsOn);
        const mismasSalidas =
          tarea.cache === false ||
          JSON.stringify(tarea.outputs) === JSON.stringify(general.outputs);
        return !mismasDependencias || !mismasSalidas;
      })
      .map(([nombre]) => nombre);
    assert.deepStrictEqual(distintas, []);
  });

  // Turbo mete en la huella de una tarea la de las tareas de las que depende: si
  // en su grafo falta un paquete, cambiarlo no cambia su huella y una solicitud
  // repite un resultado viejo. Pasa con «--only», o si al quitar la espera entre
  // pruebas en GitHub (reparto.ts) no queda «^tipos».
  it("en GitHub, la huella de cada prueba ve todos los paquetes de los que depende el suyo", () => {
    const { alcance, nombreDe } = repositorio();
    // Con otro nombre que el de reparto.test.ts: Vitest corre los dos a la vez.
    const derivada = ".turbo/turbo-de-reparto-de-la-memoria.json";
    mkdirSync(join(raiz, ".turbo"), { recursive: true });
    writeFileSync(join(raiz, derivada), sinEsperas(leer("turbo.json")));
    const salida = execFileSync(
      join(raiz, "node_modules", ".bin", "turbo"),
      ["run", "pruebas", "e2e", `--root-turbo-json=${derivada}`, "--dry=json"],
      { cwd: raiz, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    );
    const { tasks } = JSON.parse(salida.slice(salida.indexOf("{"))) as {
      tasks: {
        taskId: string;
        task: string;
        command: string;
        directory: string;
        dependencies: string[];
      }[];
    };
    const porId = new Map(tasks.map((tarea) => [tarea.taskId, tarea]));
    const queVe = (id: string) => {
      const vistas = new Set([id]);
      const porVer = [id];
      while (porVer.length > 0) {
        for (const siguiente of porId.get(porVer.pop() ?? "")?.dependencies ?? []) {
          if (!vistas.has(siguiente)) vistas.add(siguiente) && porVer.push(siguiente);
        }
      }
      return new Set([...vistas].map((vista) => vista.split("#")[0]));
    };
    const deVerdad = tasks.filter(
      (t) => (t.task === "pruebas" || t.task === "e2e") && t.command !== "<NONEXISTENT>",
    );
    assert.isNotEmpty(deVerdad);
    const ciegas = deVerdad.flatMap((tarea) => {
      const vistos = queVe(tarea.taskId);
      return alcance(tarea.directory)
        .map(nombreDe)
        .filter((paquete) => !vistos.has(paquete))
        .map((paquete) => `${tarea.taskId} no ve ${paquete}`);
    });
    assert.deepStrictEqual(ciegas, []);
  });

  it("cada archivo compartido que declara existe: una línea que no cubre nada es un error de tipeo", () => {
    const todos = archivos();
    // Una línea con «!» saca algo de la huella: lo que saca también tiene que existir.
    const sobran = compartidos.filter(
      (linea) => !todos.some((ruta) => cubre([linea.replace(/^!/, "")], ruta)),
    );
    assert.deepStrictEqual(sobran, []);
  });
});

describe("RNF-PRO-08: la tarea flujos", () => {
  const app = join(raiz, "aplicaciones", "movil");
  const hoja = (archivo: string) => relative(app, archivo).split(sep).join("/");

  it("RNF-PRO-08: «pnpm verificar» no corre ninguna tarea «flujos»", () => {
    assert.isDefined(turbo.tasks.flujos, "turbo.json no tiene la tarea «flujos»");
    const scripts = JSON.parse(leer("package.json")).scripts as Record<string, string>;
    // Las tareas que corre cada verificación, y las que esas piden antes.
    const pedidas = Object.entries(scripts)
      .filter(([nombre]) => nombre.startsWith("verificar"))
      .flatMap(([, orden]) =>
        [...orden.matchAll(/turbo run ([\w:# -]+?)(?:&&|$)/g)].flatMap((m) =>
          (m[1] ?? "").trim().split(/\s+/),
        ),
      );
    const vistas = new Set<string>();
    const pendientes = [...pedidas];
    while (pendientes.length > 0) {
      const tarea = (pendientes.pop() ?? "").replace(/^\^/, "");
      if (vistas.has(tarea)) continue;
      vistas.add(tarea);
      const deTurbo = Object.entries(turbo.tasks).filter(
        ([nombre]) => nombre === tarea || nombre.endsWith(`#${tarea}`),
      );
      for (const [, definicion] of deTurbo) pendientes.push(...(definicion.dependsOn ?? []));
    }
    assert.include([...vistas], "pruebas");
    assert.notInclude([...vistas], "flujos");
  });

  it("RNF-PRO-08: guarda la hoja de Maestro con «flujos», y no con «pruebas» ni «e2e»", () => {
    const deMaestro = hoja(hojaDeMaestro(app));
    assert.isTrue(cubre(turbo.tasks.flujos?.outputs ?? [], deMaestro), deMaestro);
    assert.isFalse(cubre(turbo.tasks.pruebas?.outputs ?? [], deMaestro), deMaestro);
    assert.isFalse(cubre(turbo.tasks.e2e?.outputs ?? [], deMaestro), deMaestro);
    // Y «flujos» no se lleva la hoja de jest-expo, que es de «pruebas».
    assert.isFalse(cubre(turbo.tasks.flujos?.outputs ?? [], hoja(hojaDeVitest(app))));
  });

  it("RNF-PRO-08: los archivos que escriben resultados están en la huella de todas las tareas", () => {
    for (const archivo of [
      "herramientas/pruebas-corridas.ts",
      "herramientas/reporter-playwright.ts",
      "herramientas/reporter-jest.ts",
      "herramientas/flujos-corridos.ts",
      "herramientas/flujos-corridos.mjs",
    ]) {
      assert.isTrue(cubre(compartidos, archivo), archivo);
    }
  });
});

/**
 * Lo que nombra un archivo, resuelto: lo escrito entero, desde la primera
 * carpeta donde existe; lo armado por piezas, desde la suya. Si no existe desde
 * ninguna, cuenta igual cuando sale de la carpeta del paquete: ante la duda,
 * frena (una ruta que todavía no existe, o que se sale del repositorio).
 */
function lee(ruta: string, paquete: string): string[] {
  const texto = leer(ruta);
  const aqui = posix.dirname(ruta);
  const fuera = (destino: string) => !dentroDe(destino, paquete);
  const escritas = rutasRelativas(texto).flatMap((escrita) => {
    const destino = bases(ruta, paquete)
      .map((base) => resolver(base, escrita))
      .find(existe);
    if (destino) return [destino];
    const literal = resolver(aqui, escrita);
    return fuera(literal) ? [literal] : [];
  });
  const armadas = rutasArmadas(texto)
    .map((armada) => resolver(aqui, armada))
    .filter((destino) => existe(destino) || fuera(destino));
  return [...escritas, ...armadas];
}

/** Los paquetes de pnpm-workspace.yaml (como requerimientos.mjs), de qué dependen y qué tareas guardan. */
function repositorio() {
  const grupos = [
    ...leer("pnpm-workspace.yaml").matchAll(/^\s*-\s*["']?([\w./-]+)\/\*["']?\s*$/gm),
  ].flatMap((m) => m[1] ?? []);
  const todos = archivos(...grupos);
  const paquetes = todos
    .filter((ruta) => posix.basename(ruta) === "package.json")
    .filter((ruta) => grupos.includes(posix.dirname(posix.dirname(ruta))))
    .map((ruta) => ({ carpeta: posix.dirname(ruta), ...JSON.parse(leer(ruta)) }));
  const carpetaDe = new Map<string, string>(paquetes.map((p) => [p.name, p.carpeta]));
  const nombreDe = (carpeta: string) => paquetes.find((p) => p.carpeta === carpeta)?.name ?? "";
  // Turbo sigue dependencies y devDependencies; peerDependencies no (revisión del 8-dic-2026).
  const directas = new Map<string, string[]>(
    paquetes.map((p) => [
      p.carpeta,
      ["dependencies", "devDependencies"]
        .flatMap((campo) => Object.keys(p[campo] ?? {}))
        .flatMap((nombre) => carpetaDe.get(nombre) ?? []),
    ]),
  );
  const alcance = (carpeta: string) => {
    const vistos = new Set([carpeta]);
    const porVer = [carpeta];
    while (porVer.length > 0) {
      for (const siguiente of directas.get(porVer.pop() ?? "") ?? []) {
        if (!vistos.has(siguiente)) vistos.add(siguiente) && porVer.push(siguiente);
      }
    }
    return [...vistos];
  };
  const paqueteDe = (ruta: string) =>
    paquetes
      .map((p) => p.carpeta as string)
      .filter((carpeta) => dentroDe(ruta, carpeta))
      .sort((a, b) => b.length - a.length)[0];
  // Sin memoria: tiene pruebas, y todas sus tareas de pruebas dicen «cache»: false.
  const sinMemoria = (carpeta: string) => {
    const paquete = paquetes.find((p) => p.carpeta === carpeta);
    const tareas = ["pruebas", "e2e"].filter((t) => paquete?.scripts?.[t]);
    return (
      tareas.length > 0 &&
      tareas.every((t) => turbo.tasks[`${paquete?.name}#${t}`]?.cache === false)
    );
  };
  // Una ayuda de pruebas que el paquete exporta (package.json, «exports») la
  // corren también otros paquetes, que sí usan la memoria: no es prueba propia.
  const exportados = (carpeta: string): string[] => {
    const valores = (valor: unknown): string[] =>
      typeof valor === "string"
        ? [valor]
        : valor && typeof valor === "object"
          ? Object.values(valor).flatMap(valores)
          : [];
    const paquete = paquetes.find((p) => p.carpeta === carpeta);
    return valores(paquete?.exports).map((ruta) => posix.join(carpeta, ruta));
  };
  const pruebaPropia = (ruta: string, carpeta: string) =>
    esDePrueba(ruta) && !exportados(carpeta).includes(ruta);
  return {
    paquetes,
    nombreDe,
    alcance,
    paqueteDe,
    sinMemoria,
    pruebaPropia,
    archivosDePaquetes: todos.filter((ruta) => DE_TEXTO.test(ruta)),
  };
}
