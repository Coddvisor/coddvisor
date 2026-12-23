// Las actualizaciones automáticas (.github/dependabot.yml): Dependabot propone
// las versiones nuevas de los paquetes y de las acciones de GitHub. El archivo
// se lee con actualizaciones.ts, que falla ante lo que no sabe leer.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  alcanza,
  dejaFuera,
  type Exigido,
  esDeLaApp,
  faltasDeIgnore,
  faltasDeRutasFuera,
  fueraDeLaLinea,
  gruposDondeCabe,
  leerCatalogo,
  leerDependabot,
  leerYaml,
  loQueSeFrena,
  PROPIOS,
  pnpmDeArriba,
  type ReglaDeIgnore,
} from "./actualizaciones.ts";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const leer = (ruta: string) => readFileSync(path.join(RAIZ, ruta), "utf8");

/** Carpetas que no se actualizan solas, y por qué. */
const FUERA: Record<string, string> = {
  bench: "las mediciones fijan sus versiones para poder repetirse",
  "arquitectura/propuestas/candado-con-analizador":
    "el prototipo de una propuesta fija su versión para poder repetir la medición",
};

/** Las entradas de .github/dependabot.yml: de qué ecosistema y carpetas, y cuántos días esperan. */
const entradas = () => leerDependabot(leer(".github/dependabot.yml"));

/**
 * Los grupos de paquetes del monorepo (pnpm-workspace.yaml), como «/paquetes/».
 * Un paquete del monorepo no escribe versiones: las pide al catálogo con
 * «catalog:», que vive en la raíz. Por eso la entrada de la raíz lo cubre.
 */
function gruposDelMonorepo(): string[] {
  return [...leer("pnpm-workspace.yaml").matchAll(/^\s*-\s*["']?([\w./-]+)\/\*["']?\s*$/gm)].map(
    (m) => `/${m[1]}/`,
  );
}

const esDelMonorepo = (carpeta: string): boolean =>
  gruposDelMonorepo().some((g) => carpeta.startsWith(g) && !carpeta.slice(g.length).includes("/"));

/** Las carpetas con package.json que guarda el repositorio, como las escribe Dependabot. */
function carpetasConPaquetes(): string[] {
  const archivos = execFileSync("git", ["ls-files", "*package.json"], {
    cwd: RAIZ,
    encoding: "utf8",
  });
  return archivos
    .split("\n")
    .filter((a) => a.endsWith("package.json") && !a.includes("node_modules/"))
    .map((a) => `/${path.posix.dirname(a)}`.replace(/\/\.$/, "/"));
}

describe("qué se actualiza", () => {
  it("cada carpeta con paquetes, salvo las que se dejan fuera con su motivo", () => {
    const cubiertas = new Set(
      entradas()
        .filter((e) => e.ecosistema === "npm")
        .flatMap((e) => e.carpetas),
    );
    const carpetas = carpetasConPaquetes();
    expect(carpetas).toContain("/");
    expect(carpetas).toContain("/sistema");
    for (const carpeta of carpetas) {
      const fuera = Object.keys(FUERA).some(
        (f) => carpeta === `/${f}` || carpeta.startsWith(`/${f}/`),
      );
      const cubierta = cubiertas.has(carpeta) || (esDelMonorepo(carpeta) && cubiertas.has("/"));
      expect(cubierta, carpeta).toBe(!fuera);
    }
  });

  it("un paquete del monorepo pide cada versión al catálogo, y así lo cubre la raíz", () => {
    const delMonorepo = carpetasConPaquetes().filter(esDelMonorepo);
    for (const carpeta of delMonorepo) {
      const paquete = JSON.parse(leer(`${carpeta.slice(1)}/package.json`)) as Record<
        string,
        Record<string, string> | undefined
      >;
      for (const campo of [
        "dependencies",
        "devDependencies",
        "peerDependencies",
        "optionalDependencies",
      ]) {
        for (const [nombre, version] of Object.entries(paquete[campo] ?? {})) {
          expect(
            version === "catalog:" || version.startsWith("workspace:"),
            `${carpeta}: ${nombre} pide «${version}»`,
          ).toBe(true);
        }
      }
    }
  });

  it("las acciones de los flujos, que van fijadas por su huella", () => {
    const acciones = entradas().filter((e) => e.ecosistema === "github-actions");
    expect(acciones).toHaveLength(1);
    expect(acciones[0]?.carpetas).toEqual(["/"]);
  });

  it("el grupo de menores y parches de cada entrada lleva solo eso: una versión mayor llega sola", () => {
    const leidas = leerDependabot(leer(".github/dependabot.yml"));
    expect(leidas.length).toBeGreaterThan(0);
    for (const e of leidas) {
      const donde = `${e.ecosistema} en ${e.carpetas.join(", ")}`;
      const grupo = e.grupos.find((g) => g.nombre === "menores-y-parches");
      expect(grupo, `${donde}: falta el grupo menores-y-parches`).toBeDefined();
      expect(
        [...(grupo?.tipos ?? [])].sort(),
        `${donde}: sin «update-types», el grupo llevaría también las versiones mayores`,
      ).toEqual(["minor", "patch"]);
    }
  });

  it("nada más: cada ecosistema que aparece es uno de los que se usan", () => {
    for (const e of entradas()) expect(["npm", "github-actions"]).toContain(e.ecosistema);
  });
});

describe("cuándo", () => {
  it("toda versión nueva espera los mismos días que pnpm y npm antes de proponerse", () => {
    const minutos = /^minimumReleaseAge: (\d+)$/m.exec(leer("pnpm-workspace.yaml"))?.[1];
    const diasNpm = /^min-release-age=(\d+)$/m.exec(leer("sistema/.npmrc"))?.[1];
    const diasPnpm = Number(minutos) / (24 * 60);
    expect(diasPnpm).toBe(Number(diasNpm));
    expect(entradas().length).toBeGreaterThan(0);
    for (const e of entradas()) expect(e.dias, e.ecosistema).toBe(diasPnpm);
    // El lector deja todo como texto, y no distingue 7 de "7". El esquema de
    // Dependabot pide un número: se mira aparte que ninguno vaya entre comillas.
    const sinComillas = leer(".github/dependabot.yml").match(/^\s*default-days:\s*\d+\s*(#.*)?$/gm);
    expect(
      sinComillas?.length,
      "«default-days» se escribe como un número, sin comillas, una vez por entrada",
    ).toBe(entradas().length);
  });
});

describe("una carpeta de npm debajo de la raíz de pnpm no hereda su catálogo", () => {
  // sistema/ y la carpeta de Wrangler usan npm, cada una con su
  // package-lock.json, y no son parte del monorepo de pnpm. Dependabot no lo
  // comprueba: si una carpeta no tiene pnpm-lock.yaml, lo busca en las de
  // arriba, y con él trae pnpm-workspace.yaml. Entonces cree que los paquetes
  // del catálogo de la raíz son dependencias de la carpeta, y:
  // - Lo que está solo en el catálogo lo intenta subir desde ahí, y el trabajo
  //   termina en rojo («Updating workspaces from inside a workspace
  //   subdirectory is not supported», corridas 49274143891, 50788789747,
  //   51110640698 y 51433499190 de «Dependabot Updates», del 14 al
  //   23-dic-2026; antes, la del 3).
  // - A lo que está en la carpeta y también en el catálogo le sube la versión
  //   en package.json y no toca package-lock.json, y «npm ci» se niega a
  //   instalar. Pasó con @types/node el 7-dic-2026 (solicitud 251) y con
  //   postgres y @types/node el 21 (la 608): el candado se rehízo a mano. Las
  //   corridas del 5, el 6 y el 7 que rehacían la solicitud abierta fallaron
  //   con ese mismo mensaje, por @types/node.
  // - Si el catálogo tiene una versión más baja que la de la carpeta, cree que
  //   la carpeta usa esa. El 23-dic-2026 miró «@electric-sql/pglite 0.4.6» en
  //   sistema/, que usa la 0.5.15, y no ofreció sus arreglos («All updates for
  //   @electric-sql/pglite were ignored», corrida 51433499190).
  // Por eso la entrada deja fuera esos dos archivos con «exclude-paths».

  /** Los archivos que guarda el repositorio. Dependabot mira esos, no los que haya en una computadora. */
  const GUARDADOS = new Set(
    execFileSync("git", ["ls-files", ...PROPIOS.map((nombre) => `*${nombre}`)], {
      cwd: RAIZ,
      encoding: "utf8",
    }).split("\n"),
  );
  const guardado = (ruta: string) => GUARDADOS.has(ruta);

  /** Una muestra del repositorio: la raíz es de pnpm, con un paquete suyo, y sistema/ y la carpeta de Wrangler, de npm. */
  const DE_MUESTRA = [
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
    "aplicaciones/movil/package.json",
    "sistema/package.json",
    "sistema/package-lock.json",
    "sistema/herramientas/repartidor/wrangler/package.json",
    "sistema/herramientas/repartidor/wrangler/package-lock.json",
  ];
  const enLaMuestra = (ruta: string) => DE_MUESTRA.includes(ruta);

  /** Las tres entradas, sin lo que no hace al caso, con lo que se le escriba a cada una. */
  const conEsto = (raiz: string, sistema: string, acciones = "") => `version: 2
updates:
  - package-ecosystem: npm
    directory: /
${raiz}  - package-ecosystem: npm
    directories:
      - /sistema
      - /sistema/herramientas/repartidor/wrangler
${sistema}  - package-ecosystem: github-actions
    directory: /
${acciones}`;
  /** Una sola entrada de npm, con las carpetas y los patrones que se le den. */
  const unaEntrada = (carpetas: string[], patrones: string[]) =>
    [
      "version: 2",
      "updates:",
      "  - package-ecosystem: npm",
      "    directories:",
      ...carpetas.map((carpeta) => `      - ${carpeta}`),
      ...(patrones.length > 0 ? ["    exclude-paths:"] : []),
      ...patrones.map((patron) => `      - "${patron}"`),
      "",
    ].join("\n");
  const LOS_DOS_PATRONES =
    '    exclude-paths:\n      - "**/pnpm-lock.yaml"\n      - "**/pnpm-workspace.yaml"\n';
  const faltasDe = (texto: string) =>
    leerDependabot(texto).flatMap((entrada) => faltasDeRutasFuera(entrada, enLaMuestra));
  const falta = (carpeta: string, traido: string) =>
    `${carpeta}: falta dejar fuera «${traido}», que Dependabot trae de una carpeta de arriba: escriba «**/${traido.split("/").at(-1)}» en «exclude-paths»`;
  const propio = (carpeta: string, patron: string) =>
    `${carpeta}: «${patron}» deja fuera su propio «${patron.slice(3)}», y sin él Dependabot no actualiza bien la carpeta. Quite ese patrón de esta entrada`;
  const sobra = (carpetas: string, patron: string) =>
    `${carpetas}: «${patron}» no hace falta: no deja fuera nada que Dependabot traiga de una carpeta de arriba. Quítelo, o enséñeles a estas pruebas qué revisar de él`;
  const WRANGLER = "/sistema/herramientas/repartidor/wrangler";

  it("el archivo de verdad deja fuera lo que Dependabot trae de arriba, y nada más", () => {
    const leidas = entradas();
    expect(leidas.length).toBeGreaterThan(0);
    for (const e of leidas) {
      expect(
        faltasDeRutasFuera(e, guardado),
        `${e.ecosistema} en ${e.carpetas.join(", ")}`,
      ).toEqual([]);
    }
  });

  it("a las dos carpetas de sistema/ Dependabot les trae pnpm-lock.yaml y pnpm-workspace.yaml de la raíz", () => {
    // Si un día no les trae nada (sistema/ ya no está, o la raíz dejó pnpm), la
    // prueba de arriba pasa sin revisar nada: esta lo dice.
    expect(pnpmDeArriba("/sistema", guardado)).toEqual([
      "../pnpm-lock.yaml",
      "../pnpm-workspace.yaml",
    ]);
    expect(pnpmDeArriba(WRANGLER, guardado)).toEqual([
      "../../../../pnpm-lock.yaml",
      "../../../../pnpm-workspace.yaml",
    ]);
    expect(pnpmDeArriba("/", guardado)).toEqual([]);
  });

  it("ninguna carpeta de npm tiene un package.json donde Dependabot buscaría los paquetes del monorepo", () => {
    // «exclude-paths» saca los dos archivos de lo que Dependabot usa después,
    // pero mientras busca sigue leyendo pnpm-workspace.yaml de la raíz, y toma
    // sus grupos («aplicaciones/*», «paquetes/*»…) por carpetas de sistema/
    // (NpmAndYarn::FileFetcher#fetch_pnpm_workspace_package_jsons). sistema/
    // tiene carpetas con esos nombres. Un package.json en una de ellas, por
    // ejemplo en sistema/aplicaciones/comunidad/, entraría al trabajo de
    // sistema/ como un paquete suyo, sin que nada avise.
    const tomadasPorPaquetes = (deNpm: string[], grupos: string[], conPaquetes: string[]) =>
      conPaquetes.filter((carpeta) =>
        deNpm.some((npm) =>
          grupos.some((grupo) => {
            const debajo = `${npm}${grupo}`;
            return carpeta.startsWith(debajo) && !carpeta.slice(debajo.length).includes("/");
          }),
        ),
      );
    const deNpm = entradas()
      .filter((e) => e.ecosistema === "npm")
      .flatMap((e) => e.carpetas)
      .filter((carpeta) => pnpmDeArriba(carpeta, guardado).length > 0);
    expect(deNpm).toContain("/sistema");
    const grupos = gruposDelMonorepo();
    expect(grupos).toContain("/aplicaciones/");
    expect(tomadasPorPaquetes(deNpm, grupos, carpetasConPaquetes())).toEqual([]);
    // El caso de control: con un package.json ahí, lo dice.
    expect(
      tomadasPorPaquetes(
        ["/sistema"],
        ["/aplicaciones/", "/paquetes/paises/"],
        [
          "/sistema",
          "/aplicaciones/movil",
          "/sistema/aplicaciones/comunidad",
          "/sistema/aplicaciones/comunidad/adentro",
          "/sistema/paquetes/paises/pe",
          "/sistema/herramientas/repartidor/wrangler",
        ],
      ),
    ).toEqual(["/sistema/aplicaciones/comunidad", "/sistema/paquetes/paises/pe"]);
  });

  it("sin «exclude-paths», como estaba hasta el 23-dic-2026, faltaba dejar fuera los dos archivos de la raíz", () => {
    expect(faltasDe(conEsto("", ""))).toEqual([
      falta("/sistema", "../pnpm-lock.yaml"),
      falta("/sistema", "../pnpm-workspace.yaml"),
      falta(WRANGLER, "../../../../pnpm-lock.yaml"),
      falta(WRANGLER, "../../../../pnpm-workspace.yaml"),
    ]);
    // El mensaje completo, una vez: dice qué archivo, de dónde sale y qué escribir.
    expect(falta("/sistema", "../pnpm-lock.yaml")).toBe(
      "/sistema: falta dejar fuera «../pnpm-lock.yaml», que Dependabot trae de una carpeta de arriba: escriba «**/pnpm-lock.yaml» en «exclude-paths»",
    );
  });

  it("con los dos patrones no falta nada; con uno solo, falta el otro", () => {
    // Hacen falta los dos. Con pnpm-workspace.yaml adentro, Dependabot sigue
    // viendo el catálogo. Y con solo el candado afuera ya no falla: propondría
    // cambiar el catálogo de la raíz desde sistema/, sin su candado.
    expect(faltasDe(conEsto("", LOS_DOS_PATRONES))).toEqual([]);
    const soloElCandado = '    exclude-paths:\n      - "**/pnpm-lock.yaml"\n';
    expect(faltasDe(conEsto("", soloElCandado))).toEqual([
      falta("/sistema", "../pnpm-workspace.yaml"),
      falta(WRANGLER, "../../../../pnpm-workspace.yaml"),
    ]);
    const soloElCatalogo = '    exclude-paths:\n      - "**/pnpm-workspace.yaml"\n';
    expect(faltasDe(conEsto("", soloElCatalogo))).toEqual([
      falta("/sistema", "../pnpm-lock.yaml"),
      falta(WRANGLER, "../../../../pnpm-lock.yaml"),
    ]);
  });

  it("la entrada de la raíz no los deja fuera: ahí esos archivos son el monorepo", () => {
    // Copiar la clave a la entrada de la raíz la dejaría sin catálogo: Dependabot
    // no propondría nada para el monorepo, y no avisaría.
    expect(faltasDe(conEsto(LOS_DOS_PATRONES, LOS_DOS_PATRONES))).toEqual([
      propio("/", "**/pnpm-lock.yaml"),
      propio("/", "**/pnpm-workspace.yaml"),
      sobra("/", "**/pnpm-lock.yaml"),
      sobra("/", "**/pnpm-workspace.yaml"),
    ]);
    expect(propio("/", "**/pnpm-lock.yaml")).toBe(
      "/: «**/pnpm-lock.yaml» deja fuera su propio «pnpm-lock.yaml», y sin él Dependabot no actualiza bien la carpeta. Quite ese patrón de esta entrada",
    );
  });

  it("con la raíz y sistema/ en una sola entrada, como el 3-dic-2026, no hay forma: van en entradas aparte", () => {
    // La primera versión del archivo tenía las tres carpetas juntas. Lo que
    // sistema/ necesita dejar fuera es lo que la raíz necesita adentro.
    const juntas = ["/", "/sistema", WRANGLER];
    expect(faltasDe(unaEntrada(juntas, []))).toEqual([
      falta("/sistema", "../pnpm-lock.yaml"),
      falta("/sistema", "../pnpm-workspace.yaml"),
      falta(WRANGLER, "../../../../pnpm-lock.yaml"),
      falta(WRANGLER, "../../../../pnpm-workspace.yaml"),
    ]);
    expect(faltasDe(unaEntrada(juntas, ["**/pnpm-lock.yaml", "**/pnpm-workspace.yaml"]))).toEqual([
      propio("/", "**/pnpm-lock.yaml"),
      propio("/", "**/pnpm-workspace.yaml"),
    ]);
  });

  it("ninguna entrada deja fuera el package.json ni el candado de sus carpetas", () => {
    expect(
      faltasDe(
        unaEntrada(
          ["/sistema", WRANGLER],
          [
            "**/pnpm-lock.yaml",
            "**/pnpm-workspace.yaml",
            "**/package.json",
            "**/package-lock.json",
          ],
        ),
      ),
    ).toEqual([
      propio("/sistema", "**/package.json"),
      propio("/sistema", "**/package-lock.json"),
      propio(WRANGLER, "**/package.json"),
      propio(WRANGLER, "**/package-lock.json"),
      sobra(`/sistema, ${WRANGLER}`, "**/package.json"),
      sobra(`/sistema, ${WRANGLER}`, "**/package-lock.json"),
    ]);
  });

  it("un patrón que no deja fuera nada de lo que Dependabot trae de arriba no pasa: sobra", () => {
    // Dejar fuera un «.npmrc», un «.nvmrc» o una carpeta entera cambia lo que
    // Dependabot mira, y aquí nadie decidió qué se revisa de eso.
    for (const patron of ["**/.npmrc", "**/.nvmrc", "**/aplicaciones", "**/viejo.json"]) {
      expect(
        faltasDe(unaEntrada(["/sistema"], ["**/pnpm-lock.yaml", "**/pnpm-workspace.yaml", patron])),
        patron,
      ).toEqual([sobra("/sistema", patron)]);
    }
    expect(sobra("/sistema", "**/.npmrc")).toBe(
      "/sistema: «**/.npmrc» no hace falta: no deja fuera nada que Dependabot traiga de una carpeta de arriba. Quítelo, o enséñeles a estas pruebas qué revisar de él",
    );
  });

  it("una carpeta sin package-lock.json no es de npm: si es del monorepo, la cubre la raíz", () => {
    // Para un paquete del monorepo, dejarle fuera el candado de la raíz no es
    // la salida: se quedaría sin candado. El error de Dependabot pide lo mismo
    // que este mensaje: «Dependabot should only update from the root workspace».
    const mensaje =
      "/aplicaciones/movil: no guarda un package-lock.json y Dependabot le trae «../../pnpm-lock.yaml» de una carpeta de arriba: la cree un paquete de ese monorepo de pnpm. Si lo es, la cubre la entrada de su raíz: quítela de esta entrada. Si es de npm, guarde su candado";
    expect(faltasDe(unaEntrada(["/aplicaciones/movil"], []))).toEqual([mensaje]);
    // Con los patrones tampoco pasa, y además sobran: no hay carpeta de npm que los necesite.
    expect(
      faltasDe(
        unaEntrada(["/aplicaciones/movil"], ["**/pnpm-lock.yaml", "**/pnpm-workspace.yaml"]),
      ),
    ).toEqual([
      mensaje,
      sobra("/aplicaciones/movil", "**/pnpm-lock.yaml"),
      sobra("/aplicaciones/movil", "**/pnpm-workspace.yaml"),
    ]);
  });

  it("«exclude-paths» en una entrada que no es de npm no se sabe revisar: falla", () => {
    expect(
      faltasDe(conEsto("", LOS_DOS_PATRONES, '    exclude-paths:\n      - "**/viejo.yml"\n')),
    ).toEqual([
      "github-actions en /: usa «exclude-paths», que estas pruebas saben revisar solo en una entrada de npm. Quítela, o enséñeles a revisarla ahí, con su prueba",
    ]);
  });

  it("Dependabot busca pnpm-lock.yaml hacia arriba, y con él trae pnpm-workspace.yaml", () => {
    const con =
      (...archivos: string[]) =>
      (ruta: string) =>
        archivos.includes(ruta);
    const deLaRaiz = con("pnpm-lock.yaml", "pnpm-workspace.yaml");
    expect(pnpmDeArriba("/", deLaRaiz)).toEqual([]);
    expect(pnpmDeArriba("/sistema", deLaRaiz)).toEqual([
      "../pnpm-lock.yaml",
      "../pnpm-workspace.yaml",
    ]);
    expect(pnpmDeArriba("/a/b/c", deLaRaiz)).toEqual([
      "../../../pnpm-lock.yaml",
      "../../../pnpm-workspace.yaml",
    ]);
    // Una barra al final no cambia la carpeta.
    expect(pnpmDeArriba("/sistema/", deLaRaiz)).toEqual(pnpmDeArriba("/sistema", deLaRaiz));
    // Trae el de la carpeta de arriba más cercana que lo tiene.
    expect(pnpmDeArriba("/a/b", con("pnpm-lock.yaml", "a/pnpm-lock.yaml"))).toEqual([
      "../pnpm-lock.yaml",
    ]);
    expect(
      pnpmDeArriba("/a/b", con("pnpm-lock.yaml", "pnpm-workspace.yaml", "a/pnpm-workspace.yaml")),
    ).toEqual(["../../pnpm-lock.yaml", "../pnpm-workspace.yaml"]);
    // Sin un candado de pnpm arriba no la cree de pnpm: no trae nada.
    expect(pnpmDeArriba("/sistema", con("pnpm-workspace.yaml"))).toEqual([]);
    expect(pnpmDeArriba("/sistema", con())).toEqual([]);
    // Con su propio pnpm-workspace.yaml, trae solo el candado.
    expect(
      pnpmDeArriba("/a", con("pnpm-lock.yaml", "pnpm-workspace.yaml", "a/pnpm-workspace.yaml")),
    ).toEqual(["../pnpm-lock.yaml"]);
    // Con su propio candado de pnpm, la carpeta es de pnpm: aquí no cuenta.
    expect(
      pnpmDeArriba("/a", con("pnpm-lock.yaml", "pnpm-workspace.yaml", "a/pnpm-lock.yaml")),
    ).toEqual([]);
  });

  it("«**/nombre» deja fuera ese archivo en cualquier carpeta, y ningún otro", () => {
    // Como lo compara Dependabot (FileFiltering.exclude_path?), probado con su
    // misma versión de Ruby, la 4.0.10, el 23-dic-2026. Hoy compara el nombre
    // del archivo visto desde la carpeta («../pnpm-lock.yaml»); en Terraform ya
    // pasó a compararlo visto desde la raíz («pnpm-lock.yaml»). El patrón
    // alcanza las dos formas.
    for (const archivo of [
      "../pnpm-lock.yaml",
      "../../../../pnpm-lock.yaml",
      "pnpm-lock.yaml",
      "sistema/pnpm-lock.yaml",
      ".oculta/pnpm-lock.yaml",
    ]) {
      expect(dejaFuera("**/pnpm-lock.yaml", archivo), archivo).toBe(true);
    }
    for (const archivo of [
      "../pnpm-workspace.yaml",
      "package.json",
      "package-lock.json",
      ".npmrc",
      "../../../.npmrc",
      "mi-pnpm-lock.yaml",
      "a/mi-pnpm-lock.yaml",
      "pnpm-lock.yaml.viejo",
      "pnpm-lock.yaml/otro",
      "PNPM-LOCK.YAML",
    ]) {
      expect(dejaFuera("**/pnpm-lock.yaml", archivo), archivo).toBe(false);
    }
    expect(dejaFuera("**/.npmrc", "../../../.npmrc")).toBe(true);
    expect(dejaFuera("**/@raro_1-b.c", "a/@raro_1-b.c")).toBe(true);
  });

  it("un patrón de otra forma no se sabe leer: falla y dice cuál", () => {
    // «../pnpm-lock.yaml» y «pnpm-lock.yaml» quieren decir cosas distintas según
    // desde dónde compare Dependabot, y un patrón con más comodines puede dejar
    // fuera más de lo que parece. Quien necesite otra forma se la enseña aquí.
    for (const patron of [
      "../pnpm-lock.yaml",
      "pnpm-lock.yaml",
      "/pnpm-lock.yaml",
      "**/pnpm-*.yaml",
      "**/pnpm-lock.yam?",
      "**/[p]npm-lock.yaml",
      "**/{pnpm-lock,pnpm-workspace}.yaml",
      "**/a/pnpm-lock.yaml",
      "sistema/**",
      "../**",
      "**",
      "**/",
      "**/.",
      "**/..",
      "*.yaml",
      "",
    ]) {
      expect(() => dejaFuera(patron, "../pnpm-lock.yaml"), `«${patron}»`).toThrow(
        /«exclude-paths» no se sabe leer.*una sola forma, «\*\*\/nombre-del-archivo»/,
      );
    }
    expect(() => dejaFuera("../pnpm-lock.yaml", "../pnpm-lock.yaml")).toThrow(
      "el patrón «../pnpm-lock.yaml» de «exclude-paths» no se sabe leer",
    );
    // También falla al revisar una entrada que lo usa, aunque no le falte nada más.
    expect(() => faltasDe(conEsto("", `${LOS_DOS_PATRONES}      - "../pnpm-lock.yaml"\n`))).toThrow(
      /«\.\.\/pnpm-lock\.yaml».*no se sabe leer/,
    );
  });

  it("el lector lee «exclude-paths» como una lista de textos, y null si la entrada no la escribe", () => {
    const leidas = leerDependabot(conEsto("", LOS_DOS_PATRONES));
    expect(leidas.map((e) => e.rutasFuera)).toEqual([
      null,
      ["**/pnpm-lock.yaml", "**/pnpm-workspace.yaml"],
      null,
    ]);
    // Dependabot pide una lista: un texto suelto no pasa.
    expect(() => leerDependabot(conEsto("", '    exclude-paths: "**/pnpm-lock.yaml"\n'))).toThrow(
      /entrada 2: «exclude-paths» tiene que ser una lista/,
    );
    // Sin comillas, YAML toma el «*» del principio por otra cosa: el lector lo dice.
    expect(() =>
      leerDependabot(conEsto("", "    exclude-paths:\n      - **/pnpm-lock.yaml\n")),
    ).toThrow(/renglón 10.*no es un texto simple/);
  });
});

/** Lo que pide el Expo instalado: su bundledNativeModules.json. */
const PIDE_EXPO = createRequire(path.join(RAIZ, "aplicaciones/movil/package.json"))(
  "expo/bundledNativeModules.json",
) as Record<string, string>;

/** La entrada de la raíz del monorepo: la de npm que cubre «/». */
function entradaDeLaRaiz() {
  const raiz = leerDependabot(leer(".github/dependabot.yml")).find(
    (e) => e.ecosistema === "npm" && e.carpetas.includes("/"),
  );
  if (!raiz) throw new Error(".github/dependabot.yml no tiene la entrada de npm para «/».");
  return raiz;
}

describe("EX-19: Expo, React Native y React suben juntos", () => {
  // «La app arranca», decisión 5: si React sube solo a otra versión menor, el
  // motor de React Native queda en la anterior y la app se rompe al abrir. Por
  // este grupo llegan los arreglos de la línea en uso; otra línea no llega
  // (decisión 13; las pruebas de «ignore», más abajo).
  const grupos = entradaDeLaRaiz().grupos;
  const grupo = grupos.find((g) => g.nombre === "expo-y-react");

  it("EX-19: la entrada de la raíz tiene un grupo para lo de la app y otro para lo demás", () => {
    // Antes pedía además que el de la app fuera primero, creyendo que Dependabot
    // pone cada paquete en el primer grupo que lo nombra. No es así, y ya no
    // hace falta: cada paquete cabe en un solo grupo (más abajo). Un tercer
    // grupo pide decidir aquí qué lleva.
    expect(grupo, "falta el grupo expo-y-react").toBeDefined();
    expect(
      grupos.map((g) => g.nombre).sort(),
      "los grupos de la raíz son dos: súmelo aquí y diga qué lleva el nuevo",
    ).toEqual(["expo-y-react", "menores-y-parches"]);
  });

  it("EX-19: el grupo junta todos los paquetes de Expo, React Native y React", () => {
    const patrones = grupo?.patrones ?? [];
    for (const p of [
      "expo",
      "expo-*",
      "@expo/*",
      "jest-expo",
      "react",
      "react-dom",
      "react-native",
      "react-native-*",
      "@react-native/*",
      "@types/react",
      "@types/react-dom",
      "jest",
      "@jest/*",
      "@testing-library/react-native",
      "test-renderer",
    ]) {
      expect(patrones, p).toContain(p);
    }
  });

  it("EX-19: el grupo de Expo no se limita a menores y parches: lleva también la mayor de lo que «ignore» no frena", () => {
    expect(grupo?.tipos).toBeNull();
  });
});

describe("EX-19: todo Expo llega en una sola solicitud", () => {
  // Dependabot no pone cada paquete en el primer grupo que lo nombra. Si cabe
  // en dos, lo pone en el que juzga más específico, y un patrón con «*» pierde
  // contra un grupo sin patrones. El 22-dic-2026 sacó así once paquetes del
  // grupo de Expo («Skipping expo-router for group 'expo-y-react' - belongs to
  // more specific group 'menores-y-parches'», trabajo 51110639874 de
  // «Dependabot Updates»), y Expo llegó repartido en tres solicitudes. Por eso
  // cada paquete cabe en un solo grupo: así no hay nada que desempatar
  // («La app arranca», decisión 13).
  const grupos = entradaDeLaRaiz().grupos;
  const paquetes = [...leerCatalogo(leer("pnpm-workspace.yaml")).keys()];

  /** Los dos grupos como estaban el 22-dic-2026, cuando Expo llegó repartido. */
  const DEL_22_DIC = `version: 2
updates:
  - package-ecosystem: npm
    directory: /
    groups:
      expo-y-react:
        patterns:
          - expo
          - expo-*
          - "@expo/*"
          - jest-expo
          - react
          - react-dom
          - react-native
          - react-native-*
          - "@react-native/*"
          - "@types/react"
          - "@types/react-dom"
          - jest
          - "@jest/*"
          - "@testing-library/react-native"
          - test-renderer
      menores-y-parches:
        update-types:
          - minor
          - patch
`;
  /** Los once que su registro de ese día dice que sacó del grupo de Expo. */
  const LOS_QUE_SACO = [
    "@expo/fingerprint",
    "@expo/metro-runtime",
    "@expo/repack-app",
    "@jest/globals",
    "@react-native/jest-preset",
    "expo-constants",
    "expo-linking",
    "expo-router",
    "expo-status-bar",
    "react-native-safe-area-context",
    "react-native-screens",
  ];

  it("EX-19: cada paquete del catálogo cabe en un solo grupo", () => {
    expect(paquetes.length).toBeGreaterThan(0);
    const enVarios = paquetes
      .map((paquete) => ({ paquete, donde: gruposDondeCabe(grupos, paquete) }))
      .filter(({ donde }) => donde.length !== 1)
      .map(({ paquete, donde }) => `${paquete}: ${donde.join(" y ") || "en ninguno"}`);
    expect(enVarios, "el grupo que no lo debe llevar lo deja fuera con «exclude-patterns»").toEqual(
      [],
    );
  });

  it("EX-19: el grupo de Expo lleva lo que es de la app, y el de menores y parches, lo demás", () => {
    const deLaApp = paquetes.filter((paquete) => esDeLaApp(paquete, PIDE_EXPO));
    expect(deLaApp.length).toBeGreaterThan(4);
    for (const paquete of deLaApp) {
      expect(gruposDondeCabe(grupos, paquete), paquete).toEqual(["expo-y-react"]);
    }
    const deExpo = paquetes.filter((p) => gruposDondeCabe(grupos, p).includes("expo-y-react"));
    const losDemas = paquetes.filter((p) => !deExpo.includes(p));
    expect(losDemas.length).toBeGreaterThan(4);
    for (const paquete of losDemas) {
      expect(gruposDondeCabe(grupos, paquete), paquete).toEqual(["menores-y-parches"]);
    }
  });

  it("EX-19: los once paquetes que Dependabot sacó del grupo el 22-dic-2026 cabían en dos, y ya no", () => {
    const antes = leerDependabot(DEL_22_DIC)[0]?.grupos ?? [];
    expect(antes.map((g) => g.nombre)).toEqual(["expo-y-react", "menores-y-parches"]);
    for (const paquete of LOS_QUE_SACO) {
      expect(gruposDondeCabe(antes, paquete), paquete).toEqual([
        "expo-y-react",
        "menores-y-parches",
      ]);
    }
    // Hoy, los que siguen en el catálogo caben solo en el grupo de Expo.
    const siguen = LOS_QUE_SACO.filter((paquete) => paquetes.includes(paquete));
    expect(siguen.length).toBeGreaterThan(0);
    for (const paquete of siguen) {
      expect(gruposDondeCabe(grupos, paquete), paquete).toEqual(["expo-y-react"]);
    }
  });

  it("EX-19: es de la app lo que lleva su nombre y lo que Expo dice en qué versión lo pide", () => {
    const pide = { "@shopify/flash-list": "2.0.2", "react-native-svg": "15.12.1", react: "19.3.0" };
    for (const paquete of ["expo", "expo-camera", "@expo/metro-config", "babel-preset-expo"]) {
      expect(esDeLaApp(paquete, {}), paquete).toBe(true);
    }
    for (const paquete of ["react", "react-dom", "react-native", "@react-native/jest-preset"]) {
      expect(esDeLaApp(paquete, {}), paquete).toBe(true);
    }
    // Un paquete que no lleva su nombre es de la app solo si Expo dice qué versión pide.
    expect(esDeLaApp("@shopify/flash-list", pide)).toBe(true);
    expect(esDeLaApp("@shopify/flash-list", {})).toBe(false);
    for (const paquete of [
      "hono",
      "@vitejs/plugin-react",
      "@tanstack/react-router",
      "exponential",
    ]) {
      expect(esDeLaApp(paquete, pide), paquete).toBe(false);
    }
  });

  it("EX-19: un paquete nuevo que Expo nombra no pasa si queda en el grupo de menores y parches", () => {
    // Lo que sumará «Tema y componentes» (T25): Expo dice qué versión pide de cada uno, así
    // que viajan con Expo. Sin su patrón en los dos grupos, caen en el de menores y parches.
    // Se prueba con una muestra de los dos grupos, no con el archivo de verdad: el día que
    // el archivo sume el patrón de uno de estos paquetes, esta prueba no tiene que cambiar.
    const antes = leerDependabot(DEL_22_DIC)[0]?.grupos ?? [];
    const patrones = antes.find((g) => g.nombre === "expo-y-react")?.patrones ?? [];
    const deMuestra = antes.map((g) =>
      g.nombre === "menores-y-parches" ? { ...g, fuera: patrones } : g,
    );
    const pide = { "@shopify/flash-list": "2.0.2", "react-native-svg": "15.12.1" };
    expect(esDeLaApp("@shopify/flash-list", pide)).toBe(true);
    expect(gruposDondeCabe(deMuestra, "@shopify/flash-list")).toEqual(["menores-y-parches"]);
    // react-native-svg entra solo: lo alcanza «react-native-*» en los dos grupos.
    expect(esDeLaApp("react-native-svg", pide)).toBe(true);
    expect(gruposDondeCabe(deMuestra, "react-native-svg")).toEqual(["expo-y-react"]);
  });

  it("EX-19: un patrón alcanza como en Dependabot: «*» vale por cualquier texto", () => {
    expect(alcanza("expo-*", "expo-router")).toBe(true);
    expect(alcanza("expo-*", "expo")).toBe(false);
    expect(alcanza("expo", "expo-router")).toBe(false);
    expect(alcanza("@expo/*", "@expo/metro-runtime")).toBe(true);
    expect(alcanza("react-native-*", "react-native")).toBe(false);
    expect(alcanza("*", "hono")).toBe(true);
    expect(alcanza("@React-Native/*", "@react-native/jest-preset")).toBe(true);
    expect(alcanza("a.b", "axb")).toBe(false);
    expect(alcanza("*-expo", "jest-expo")).toBe(true);
  });

  it("EX-19: un grupo sin patrones los lleva a todos, salvo los que deja fuera", () => {
    const todos = { nombre: "todos", patrones: null, fuera: null, tipos: null };
    const casiTodos = { ...todos, nombre: "casi", fuera: ["expo-*"] };
    const unos = { ...todos, nombre: "unos", patrones: ["expo-*"], fuera: ["expo-router"] };
    expect(gruposDondeCabe([todos, casiTodos, unos], "hono")).toEqual(["todos", "casi"]);
    expect(gruposDondeCabe([todos, casiTodos, unos], "expo-linking")).toEqual(["todos", "unos"]);
    expect(gruposDondeCabe([todos, casiTodos, unos], "expo-router")).toEqual(["todos"]);
  });
});

const MAYOR = "version-update:semver-major";
const MENOR = "version-update:semver-minor";
const PARCHE = "version-update:semver-patch";

describe("EX-19: Dependabot ofrece los arreglos de la línea en uso, y nada más", () => {
  // La línea de Expo (la 58, la 59…) la elige el plan («La app arranca»,
  // decisiones 5 y 13) y se cambia a mano, entera. Dependabot sigue la etiqueta
  // «latest» de npm, que es la estable. Pero si la versión que la lleva no
  // cumplió los siete días, ofrece la más alta que sí los cumplió, de la línea
  // que sea: el 22-dic-2026, con la 58.1.4 a 5.9 días, ofreció la 59.0.1 de
  // expo, de jest-expo y de expo-router, que Expo publicaba como línea de
  // prueba («Filtered out 6 versions due to cooldown» y «Latest version is
  // 59.0.1», trabajo 51110639874 de «Dependabot Updates»).
  const raiz = entradaDeLaRaiz();
  const catalogo = leerCatalogo(leer("pnpm-workspace.yaml"));
  const expo = catalogo.get("expo") ?? "";
  /** Los paquetes de la app: los que lleva el grupo de Expo. */
  const deLaApp = [...catalogo].filter(([nombre]) =>
    gruposDondeCabe(raiz.grupos, nombre).includes("expo-y-react"),
  );
  const sinDecidir = deLaApp
    .filter(([nombre, version]) => loQueSeFrena(nombre, version, expo, PIDE_EXPO) === undefined)
    .map(([nombre]) => nombre);
  const exigidos: Exigido[] = deLaApp.flatMap(
    ([nombre, version]) => loQueSeFrena(nombre, version, expo, PIDE_EXPO) ?? [],
  );

  it("EX-19: cada paquete de Expo lleva el número de la línea, o dice qué subida lo saca de ella", () => {
    expect(deLaApp.length).toBeGreaterThan(4);
    expect(sinDecidir, "súmelo a CON_SU_PROPIO_NUMERO, en actualizaciones.ts").toEqual([]);
  });

  it("EX-19: no ofrece otra línea de Expo, de React Native ni de React, y sí sus arreglos", () => {
    expect(faltasDeIgnore(raiz.ignore, exigidos)).toEqual([]);
  });

  it("EX-19: cada regla de la línea hace falta: sin una, falla", () => {
    const deLaLinea = raiz.ignore.filter((regla) =>
      exigidos.some((e) => e.deLaLinea && alcanza(regla.paquete, e.paquete)),
    );
    expect(deLaLinea.length).toBeGreaterThan(4);
    for (const regla of deLaLinea) {
      const sinElla = raiz.ignore.filter((otra) => otra !== regla);
      expect(faltasDeIgnore(sinElla, exigidos), `sin la regla «${regla.paquete}»`).not.toEqual([]);
    }
  });
});

describe("EX-19: qué se le pide a «ignore» para cada paquete de la app", () => {
  // Casos de control, con una muestra del catálogo y de las reglas. No usan los
  // archivos de verdad: el día que el catálogo sume uno de estos paquetes, o
  // el archivo de Dependabot una de estas reglas, estas pruebas no cambian.
  const CATALOGO_DE_MUESTRA: [string, string][] = [
    ["expo", "58.1.1"],
    ["expo-router", "58.0.34"],
    ["jest-expo", "58.0.16"],
    ["@expo/metro-runtime", "58.0.18"],
    ["@expo/fingerprint", "0.22.0"],
    ["@expo/repack-app", "0.10.4"],
    ["react-native", "0.88.1"],
    ["@react-native/jest-preset", "0.88.1"],
    ["react", "19.3.1"],
    ["react-dom", "19.3.1"],
    ["@types/react", "19.3.4"],
    ["@types/react-dom", "19.3.0"],
    ["react-native-screens", "4.30.1"],
    ["react-native-safe-area-context", "5.11.1"],
    ["jest", "30.5.2"],
    ["test-renderer", "1.3.0"],
  ];
  /** Lo que pide de ellos el Expo de la muestra, como lo escribe su bundledNativeModules.json. */
  const PIDE_DE_MUESTRA = {
    "expo-router": "~58.0.34",
    "jest-expo": "~58.0.16",
    "@expo/metro-runtime": "~58.0.18",
    "@expo/fingerprint": "~0.22.0",
    "react-native": "0.88.1",
    react: "19.3.0",
    "react-dom": "19.3.0",
    "react-native-screens": "~4.30.1",
    "react-native-safe-area-context": "~5.11.1",
  };
  const exigidos: Exigido[] = CATALOGO_DE_MUESTRA.flatMap(
    ([nombre, version]) => loQueSeFrena(nombre, version, "58.1.1", PIDE_DE_MUESTRA) ?? [],
  );
  const regla = (paquete: string, ...tipos: string[]): ReglaDeIgnore => ({
    paquete,
    tipos,
    versiones: null,
  });
  const REGLAS_DE_MUESTRA = [
    regla("expo", MAYOR),
    regla("expo-*", MAYOR),
    regla("jest-expo", MAYOR),
    regla("@expo/metro-runtime", MAYOR),
    regla("@expo/fingerprint", MENOR, MAYOR),
    regla("react-native", MENOR, MAYOR),
    regla("@react-native/*", MENOR, MAYOR),
    regla("react", MENOR, MAYOR),
    regla("react-dom", MENOR, MAYOR),
    regla("@types/react", MENOR, MAYOR),
    regla("@types/react-dom", MENOR, MAYOR),
  ];
  /** Las faltas de la muestra con una regla más. */
  const con = (otra: Partial<ReglaDeIgnore> & { paquete: string }) =>
    faltasDeIgnore([...REGLAS_DE_MUESTRA, { tipos: null, versiones: null, ...otra }], exigidos);

  it("EX-19: a la muestra no le falta nada", () => {
    expect(exigidos).toHaveLength(CATALOGO_DE_MUESTRA.length);
    expect(faltasDeIgnore(REGLAS_DE_MUESTRA, exigidos)).toEqual([]);
  });

  it("EX-19: la línea son la mayor de Expo, la menor de React Native y la menor de React", () => {
    const de = (nombre: string, version: string) => fueraDeLaLinea(nombre, version, "58.1.1");
    for (const [nombre, version] of [
      ["expo", "58.1.1"],
      ["expo-router", "58.0.34"],
      ["jest-expo", "58.0.16"],
      ["@expo/metro-runtime", "58.0.18"],
    ] as const) {
      expect(de(nombre, version), nombre).toEqual(["major"]);
    }
    for (const [nombre, version] of [
      ["@expo/fingerprint", "0.22.0"],
      ["react-native", "0.88.1"],
      ["@react-native/jest-preset", "0.88.1"],
      ["react", "19.3.1"],
      ["react-dom", "19.3.1"],
      ["@types/react", "19.3.4"],
      ["@types/react-dom", "19.3.0"],
    ] as const) {
      expect(de(nombre, version), nombre).toEqual(["minor", "major"]);
    }
    for (const [nombre, version] of [
      ["@expo/repack-app", "0.10.4"],
      ["react-native-screens", "4.30.1"],
      ["react-native-safe-area-context", "5.11.1"],
      ["jest", "30.5.2"],
      ["@testing-library/react-native", "14.1.1"],
      ["test-renderer", "1.3.0"],
      ["@vitejs/plugin-react", "6.3.1"],
    ] as const) {
      expect(de(nombre, version), nombre).toEqual([]);
    }
    // Un paquete de Expo con otro número y sin decisión: nadie dijo qué lo saca de la línea.
    expect(de("@expo/metro-config", "0.21.0")).toBeUndefined();
    expect(de("expo-router", "59.0.1")).toBeUndefined();
  });

  it("EX-19: con las reglas del 22-dic-2026 falta frenar cada número de la línea", () => {
    const DEL_22_DIC = [regla("@types/node", MAYOR), regla("@electric-sql/pglite", MENOR, MAYOR)];
    expect(faltasDeIgnore(DEL_22_DIC, exigidos)).toEqual([
      "expo: falta frenar «major»",
      "expo-router: falta frenar «major»",
      "jest-expo: falta frenar «major»",
      "@expo/metro-runtime: falta frenar «major»",
      "@expo/fingerprint: falta frenar «minor»",
      "@expo/fingerprint: falta frenar «major»",
      "react-native: falta frenar «minor»",
      "react-native: falta frenar «major»",
      "@react-native/jest-preset: falta frenar «minor»",
      "@react-native/jest-preset: falta frenar «major»",
      "react: falta frenar «minor»",
      "react: falta frenar «major»",
      "react-dom: falta frenar «minor»",
      "react-dom: falta frenar «major»",
      "@types/react: falta frenar «minor»",
      "@types/react: falta frenar «major»",
      "@types/react-dom: falta frenar «minor»",
      "@types/react-dom: falta frenar «major»",
    ]);
  });

  it("EX-19: una regla sin tipos, o con versiones, no pasa: frenaría todo, o no se sabe qué frena", () => {
    expect(con({ paquete: "expo" })).toEqual([
      "expo: la regla «expo» no dice «update-types» y frena todas sus versiones",
    ]);
    expect(con({ paquete: "expo-*", tipos: [] })).toEqual([
      "expo-router: la regla «expo-*» no dice «update-types» y frena todas sus versiones",
    ]);
    expect(con({ paquete: "react-native", versiones: ["0.89.x"] })).toEqual([
      "react-native: la regla «react-native» usa «versions»; escríbala con «update-types»",
    ]);
  });

  it("EX-19: un tipo mal escrito no pasa: Dependabot no frenaría nada y no avisa", () => {
    const losQueHay = `los que hay son ${MAYOR}, ${MENOR}, ${PARCHE}`;
    expect(con({ paquete: "expo", tipos: ["version-update:semver-mayor"] })).toEqual([
      `expo: la regla «expo» tiene el tipo «version-update:semver-mayor»; ${losQueHay}`,
    ]);
    expect(con({ paquete: "expo", tipos: ["major"] })).toEqual([
      `expo: la regla «expo» tiene el tipo «major»; ${losQueHay}`,
    ]);
    // Tampoco en una regla para lo que no es de la línea.
    expect(con({ paquete: "jest", tipos: ["version-update:semver-mayor"] })).toEqual([
      `jest: la regla «jest» tiene el tipo «version-update:semver-mayor»; ${losQueHay}`,
    ]);
  });

  it("EX-19: una regla que frena los arreglos, o más de lo que hace falta, no pasa", () => {
    expect(con({ paquete: "expo", tipos: [PARCHE] })).toEqual([
      "expo: una regla frena sus arreglos («patch»)",
    ]);
    expect(con({ paquete: "expo-*", tipos: [MENOR] })).toEqual([
      "expo-router: una regla frena «minor», y no hace falta",
    ]);
    // Una regla para todos frena de más en lo que es de la línea, y solo ahí.
    expect(con({ paquete: "*", tipos: [MENOR] })).toEqual([
      "expo: una regla frena «minor», y no hace falta",
      "expo-router: una regla frena «minor», y no hace falta",
      "jest-expo: una regla frena «minor», y no hace falta",
      "@expo/metro-runtime: una regla frena «minor», y no hace falta",
      "@expo/repack-app: una regla frena «minor», y no hace falta",
    ]);
  });

  it("EX-19: de lo que no es de la línea, una regla de más es decisión de quien la escribe", () => {
    // Un paquete de otros que Expo pide con «~», o Jest, que jest-expo acepta
    // solo en ciertas versiones mayores: frenarlos no es de la línea, y su
    // motivo va escrito en el archivo.
    expect(con({ paquete: "react-native-screens", tipos: [MENOR, MAYOR] })).toEqual([]);
    expect(con({ paquete: "jest", tipos: [MAYOR] })).toEqual([]);
    expect(con({ paquete: "test-renderer" })).toEqual([]);
    expect(con({ paquete: "react-native-safe-area-context", versiones: ["6.x"] })).toEqual([]);
  });

  it("EX-19: lo que Expo pide en una versión exacta y no es de la línea se frena entero", () => {
    // Lo que sumará «Tema y componentes» (T25): Expo 58 pide react-native-reanimated
    // 4.7.1 exacta. Dependabot ofrecería la más nueva, y la solicitud del grupo
    // saldría en rojo cada semana.
    const pide = {
      ...PIDE_DE_MUESTRA,
      "react-native-reanimated": "4.7.1",
      "lottie-react-native": "~7.5.0",
    };
    const exacto = loQueSeFrena("react-native-reanimated", "4.7.1", "58.1.1", pide);
    expect(exacto?.deLaLinea).toBe(false);
    expect(exacto?.subidas).toEqual(["patch", "minor", "major"]);
    const lista = exacto ? [exacto] : [];
    expect(faltasDeIgnore(REGLAS_DE_MUESTRA, lista)).toEqual(
      ["patch", "minor", "major"].map(
        (subida) =>
          `react-native-reanimated: falta frenar «${subida}» (Expo lo pide en una versión exacta, la 4.7.1: se frena entero y se mueve a mano cuando Expo pida otra)`,
      ),
    );
    // Se cumple con una regla sin tipos, que lo frena entero, o con los tres tipos.
    const entero = { paquete: "react-native-reanimated", tipos: null, versiones: null };
    expect(faltasDeIgnore([...REGLAS_DE_MUESTRA, entero], lista)).toEqual([]);
    expect(faltasDeIgnore([entero], lista)).toEqual([]);
    const porTipos = regla("react-native-reanimated", PARCHE, MENOR, MAYOR);
    expect(faltasDeIgnore([...REGLAS_DE_MUESTRA, porTipos], lista)).toEqual([]);
    // También con una regla que alcanza su nombre con un patrón.
    const porPatron = { paquete: "react-native-rean*", tipos: null, versiones: null };
    expect(faltasDeIgnore([porPatron], lista)).toEqual([]);
    const aMedias = regla("react-native-reanimated", MENOR, MAYOR);
    expect(faltasDeIgnore([...REGLAS_DE_MUESTRA, aMedias], lista)).toHaveLength(1);
    // Con «~», Expo acepta sus arreglos: no se exige nada. Y React queda con su propia regla.
    expect(loQueSeFrena("lottie-react-native", "7.5.0", "58.1.1", pide)).toEqual({
      paquete: "lottie-react-native",
      subidas: [],
      deLaLinea: false,
    });
    expect(loQueSeFrena("react", "19.3.1", "58.1.1", pide)).toEqual({
      paquete: "react",
      subidas: ["minor", "major"],
      deLaLinea: true,
    });
    expect(loQueSeFrena("@expo/metro-config", "0.21.0", "58.1.1", pide)).toBeUndefined();
  });
});

describe("EX-19: el lector de los archivos de versiones", () => {
  // Lo que usan las pruebas de arriba y las de catalogo-de-expo.test.ts y
  // linea-de-expo.test.ts. Si leyera mal, esas pruebas pasarían por error.
  const BASE = `version: 2
updates:
  - package-ecosystem: npm
    directory: /
    groups:
      uno:
        patterns:
          - expo
          - "@expo/*"
      otro:
        update-types:
          - minor
          - patch
        exclude-patterns:
          - expo
    ignore:
      - dependency-name: "@types/node"
        update-types:
          - version-update:semver-major
`;

  it("EX-19: lee los grupos y las reglas de cada entrada", () => {
    expect(leerDependabot(BASE)).toEqual([
      {
        ecosistema: "npm",
        carpetas: ["/"],
        dias: null,
        rutasFuera: null,
        grupos: [
          { nombre: "uno", patrones: ["expo", "@expo/*"], fuera: null, tipos: null },
          { nombre: "otro", patrones: null, fuera: ["expo"], tipos: ["minor", "patch"] },
        ],
        ignore: [
          { paquete: "@types/node", tipos: ["version-update:semver-major"], versiones: null },
        ],
      },
    ]);
  });

  it("EX-19: lee lo mismo con comentarios, comillas, listas en un renglón y renglones en blanco", () => {
    const DE_OTRA_FORMA = `# Un comentario arriba.
version: 2

updates:
  - package-ecosystem: 'npm' # al final del renglón
    directory: "/"
    groups:
      uno:
        # entre la clave y su lista
        patterns: [expo, "@expo/*"]
      otro:
        update-types:
        - minor
        - patch

        exclude-patterns:
          - 'expo'
    ignore:
      - dependency-name: '@types/node'
        # entre el nombre y los tipos
        update-types:
          - "version-update:semver-major" # este tipo
`;
    expect(leerDependabot(DE_OTRA_FORMA)).toEqual(leerDependabot(BASE));
  });

  it("EX-19: un «#» entre comillas no empieza un comentario", () => {
    expect(leerYaml('a: "uno # dos" # tres\n', "prueba.yml")).toEqual({ a: "uno # dos" });
  });

  it("EX-19: el lector falla ante lo que no sabe leer y dice el renglón", () => {
    const casos: [string, string, RegExp][] = [
      ["un ancla", "a: &x 1\n", /renglón 1/],
      ["un alias", "a: 1\nb: *x\n", /renglón 2/],
      ["un texto de varios renglones", "a: |\n  uno\n", /renglón 1/],
      ["un mapa entre llaves", "a: {b: 1}\n", /renglón 1/],
      ["una clave repetida", "a: 1\na: 2\n", /renglón 2.*dos veces/],
      ["una clave sin valor", "a:\nb: 1\n", /renglón 1.*no tiene valor/],
      ["una sangría de más", "a: 1\n  b: 2\n", /renglón 2/],
      ["un tabulador", "a:\n\tb: 1\n", /renglón 2.*tabulador/],
      ["una lista que no cierra", "a: [1, 2\n", /renglón 1/],
      ["una comilla suelta", "a: it's\n", /renglón 1/],
      ["un renglón que no es clave ni guion", "a:\n  b: 1\n  suelto\n", /renglón 3/],
      ["un guion sin nada", "a:\n  -\n", /renglón 2/],
      ["una lista dentro de un guion", "a:\n  - - b\n", /renglón 2/],
      ["un guion como valor", "a: - b\n", /renglón 1/],
      ["otro documento", "a: 1\n---\nb: 2\n", /renglón 2/],
    ];
    for (const [nombre, texto, mensaje] of casos) {
      expect(() => leerYaml(texto, "prueba.yml"), nombre).toThrow(mensaje);
    }
    expect(() => leerYaml("# solo un comentario\n", "prueba.yml")).toThrow(/vacío/);
  });

  it("EX-19: un signo que JavaScript cuenta como espacio y YAML no, falla y dice cuál", () => {
    // Para YAML esos signos son parte del texto: «expo» más un espacio duro no
    // es el patrón «expo», y Dependabot no alcanzaría a expo con él. Entran al
    // pegar desde una página o un chat.
    const NO_SON_ESPACIO: [string, string, RegExp][] = [
      ["un espacio duro", "\u00A0", /U\+00A0/],
      ["un espacio ideográfico", "\u3000", /U\+3000/],
      ["un separador de línea", "\u2028", /U\+2028/],
      ["una marca de orden", "\uFEFF", /U\+FEFF/],
      ["un salto de página", "\f", /U\+000C/],
      ["un tabulador vertical", "\v", /U\+000B/],
      ["un tabulador", "\t", /tabulador/],
    ];
    for (const [nombre, signo, cual] of NO_SON_ESPACIO) {
      const alFinal = () => leerYaml(`a:\n  - expo${signo}\n`, "prueba.yml");
      expect(alFinal, `${nombre}, al final de un valor`).toThrow(cual);
      expect(alFinal, `${nombre}, al final de un valor`).toThrow(/renglón 2/);
      // Para YAML, después de ese signo no empieza un comentario.
      const antesDelNumeral = () => leerYaml(`a: expo${signo}# sigue\n`, "prueba.yml");
      expect(antesDelNumeral, `${nombre}, antes de «#»`).toThrow(/renglón 1/);
      // Para YAML ese renglón empieza en la columna 0, y su clave lleva los dos signos.
      const comoSangria = () => leerYaml(`a:\n${signo}${signo}b: 1\n`, "prueba.yml");
      expect(comoSangria, `${nombre}, como sangría`).toThrow(/renglón 2/);
    }
  });

  it("EX-19: un retorno de carro suelto corta el renglón para YAML: falla; al final del renglón, vale", () => {
    expect(() => leerYaml("a: \rb\n", "prueba.yml")).toThrow(/renglón 1.*U\+000D/);
    expect(leerYaml("a: 1\r\nb:\r\n  - c\r\n", "prueba.yml")).toEqual({ a: "1", b: ["c"] });
  });

  it("EX-19: con un espacio duro pegado al patrón «expo», no lee el archivo de Dependabot", () => {
    const conEspacioDuro = BASE.replace("          - expo\n", "          - expo\u00A0\n");
    expect(conEspacioDuro).not.toBe(BASE);
    expect(() => leerDependabot(conEspacioDuro)).toThrow(/renglón 8.*U\+00A0/);
  });

  it("EX-19: un «---» al principio vale", () => {
    expect(leerYaml("---\na: 1\n", "prueba.yml")).toEqual({ a: "1" });
    expect(leerYaml("# arriba\n---\n- a\n", "prueba.yml")).toEqual(["a"]);
  });

  it("EX-19: falla ante una clave de la entrada que cambia lo que llega y que no conoce", () => {
    // «open-pull-requests-limit: 0» apaga las versiones nuevas; «allow» deja
    // llegar solo lo que nombra; «exclude» en la espera saca paquetes de los
    // siete días, que «La app arranca», decisión 13, descartó para Expo.
    const enLaEntrada = (renglones: string) => {
      const cambiado = BASE.replace("    directory: /\n", `    directory: /\n${renglones}`);
      expect(cambiado).not.toBe(BASE);
      return cambiado;
    };
    expect(leerDependabot(enLaEntrada("    cooldown:\n      default-days: 7\n"))[0]?.dias).toBe(7);
    expect(leerDependabot(BASE)[0]?.dias).toBeNull();
    expect(() => leerDependabot(enLaEntrada("    open-pull-requests-limit: 0\n"))).toThrow(
      /entrada 1: usa «open-pull-requests-limit»/,
    );
    expect(() =>
      leerDependabot(enLaEntrada('    allow:\n      - dependency-name: "expo"\n')),
    ).toThrow(/entrada 1: usa «allow»/);
    expect(() => leerDependabot(enLaEntrada("    versioning-strategy: increase\n"))).toThrow(
      /versioning-strategy/,
    );
    expect(() =>
      leerDependabot(
        enLaEntrada('    cooldown:\n      default-days: 7\n      exclude:\n        - "expo*"\n'),
      ),
    ).toThrow(/«cooldown»: usa «exclude»/);
    expect(() =>
      leerDependabot(
        enLaEntrada("    cooldown:\n      default-days: 7\n      semver-patch-days: 0\n"),
      ),
    ).toThrow(/«cooldown»: usa «semver-patch-days»/);
    expect(() => leerDependabot(enLaEntrada("    cooldown:\n      default-days: siete\n"))).toThrow(
      /default-days/,
    );
    expect(() =>
      leerDependabot(enLaEntrada("    schedule:\n      interval: weekly\n      cronjob: uno\n")),
    ).toThrow(/«schedule»: usa «cronjob»/);
    expect(() => leerDependabot(BASE.replace("updates:\n", "registries: uno\nupdates:\n"))).toThrow(
      /registries/,
    );
  });

  it("EX-19: una lista escrita como texto suelto no pasa: Dependabot pide una lista", () => {
    const tipoSuelto = BASE.replace(
      "        update-types:\n          - version-update:semver-major\n",
      "        update-types: version-update:semver-major\n",
    );
    expect(tipoSuelto).not.toBe(BASE);
    expect(() => leerDependabot(tipoSuelto)).toThrow(/«update-types» tiene que ser una lista/);
    const patronSuelto = BASE.replace(
      '        patterns:\n          - expo\n          - "@expo/*"\n',
      "        patterns: expo\n",
    );
    expect(patronSuelto).not.toBe(BASE);
    expect(() => leerDependabot(patronSuelto)).toThrow(/«patterns» tiene que ser una lista/);
    // «versions» sí acepta un texto suelto.
    const conVersiones = BASE.replace(
      "        update-types:\n          - version-update:semver-major\n",
      '        versions: "27.x"\n',
    );
    expect(leerDependabot(conVersiones)[0]?.ignore).toEqual([
      { paquete: "@types/node", tipos: null, versiones: ["27.x"] },
    ]);
  });

  it("EX-19: falla ante una clave que no conoce en un grupo o en una regla", () => {
    const conOtraClaveEnElGrupo = BASE.replace(
      "      uno:\n",
      "      uno:\n        dependency-type: production\n",
    );
    expect(() => leerDependabot(conOtraClaveEnElGrupo)).toThrow(/grupo «uno».*dependency-type/);
    const conOtraClaveEnLaRegla = BASE.replace(
      "        update-types:\n          - version-update",
      "        motivo: uno\n        update-types:\n          - version-update",
    );
    expect(() => leerDependabot(conOtraClaveEnLaRegla)).toThrow(/regla 1 de «ignore».*motivo/);
  });

  it("EX-19: lee los archivos de verdad", () => {
    const deDependabot = leerDependabot(leer(".github/dependabot.yml"));
    expect(deDependabot.length).toBeGreaterThan(0);
    expect(entradaDeLaRaiz().grupos.length).toBeGreaterThan(0);
    const catalogo = leerCatalogo(leer("pnpm-workspace.yaml"));
    expect(catalogo.size).toBeGreaterThan(10);
    expect(catalogo.get("expo"), "el catálogo no tiene expo").toBeDefined();
  });

  it("EX-19: el catálogo falla si una versión no es un texto", () => {
    expect(() => leerCatalogo("catalog:\n  expo:\n    version: 58.1.1\n")).toThrow(/«expo»/);
    expect(() => leerCatalogo("packages:\n  - a\n")).toThrow(/catalog/);
  });
});
