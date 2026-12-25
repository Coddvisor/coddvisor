// Las migraciones de una base contra lo que ya está en main (BD-15, CT-01),
// leído con git. Solo lee: nunca escribe ni trae nada de la red.
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import {
  archivoDe,
  BASES,
  type Base,
  carpetaDeCadaMigracion,
  migracionesDe,
  RAIZ_DE_LA_BASE,
} from "./bases.ts";
import { type Candado, type Correccion, leerJson, revisarCandado, selloDeMain } from "./candado.ts";

/**
 * El ambiente de quien llama sin las variables de git: en un gancho o en un
 * «rebase --exec», GIT_DIR y las demás apuntan a otro repositorio o a otra
 * carpeta, y la comparación se haría con lo que no es.
 */
export function ambienteSinGit(): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
}

/** Git en la carpeta de los sellos. En inglés, para reconocer lo que contesta en cualquier computadora. */
const git = (raiz: string, ...args: string[]): string =>
  execFileSync("git", args, {
    cwd: raiz,
    encoding: "utf8",
    env: { ...ambienteSinGit(), LC_ALL: "C" },
    stdio: ["ignore", "pipe", "pipe"],
  });

/** El commit de origin/main, como lo dejó el último git fetch. */
function commitDeMain(raiz: string): string {
  try {
    // Con su nombre entero: una etiqueta origin/main le ganaría a la rama.
    return git(raiz, "rev-parse", "--verify", "refs/remotes/origin/main^{commit}").trim();
  } catch (e) {
    throw new Error(
      "Esta copia no tiene origin/main, y sin él no se sabe qué está ya unido. Corra git fetch origin main",
      { cause: e },
    );
  }
}

/** Un sello en un commit, o undefined si ese commit todavía no lo tiene. */
function selloEn(raiz: string, commit: string, sello: string): Candado | undefined {
  let texto: string;
  try {
    // «./»: la ruta parte de `raiz`, no de la carpeta del repositorio.
    texto = git(raiz, "show", `${commit}:./${sello}`);
  } catch (e) {
    const porque = String((e as { stderr?: unknown }).stderr ?? e);
    if (/does not exist|exists on disk, but not in/.test(porque)) return undefined;
    throw new Error(`Git no pudo leer ${sello} de ${commit} (¿falta git fetch?): ${porque}`);
  }
  try {
    return JSON.parse(texto) as Candado;
  } catch (e) {
    throw new Error(`${sello} de ${commit} no se puede leer: no es un JSON`, { cause: e });
  }
}

/**
 * Las migraciones de una base que un commit ya tenía y que esta copia cambió o
 * quitó. Mira los archivos, no el sello: git une archivos, y el sello de un
 * commit a medio hacer puede no decir lo que ese commit tenía.
 */
function cambiadasDesde(raiz: string, commit: string, base: Base): string[] {
  const carpetas = BASES[base].carpetas.map((c) => `./${c}/`);
  const opciones = ["-z", "--name-only", "--no-renames", "--diff-filter=MDT"];
  return git(raiz, "diff", ...opciones, commit, "--", ...carpetas)
    .split("\0")
    .filter(Boolean)
    .map((ruta) => basename(ruta));
}

/**
 * El main que trae esta rama: los ancestros comunes de HEAD y `main`. Casi
 * siempre es uno. Son dos en una rama apilada sobre otra que ya se unió: el main
 * de donde salió la mezcla y la rama de abajo. En main mismo es HEAD, y solo se
 * nota lo que cambió en la copia sin guardar.
 */
function loQueTrae(raiz: string, main: string): [string, ...string[]] {
  let salida = "";
  try {
    salida = git(raiz, "merge-base", "--all", "HEAD", main);
  } catch (e) {
    // git contesta 1, sin decir nada, si no hay ninguno.
    if ((e as { status?: unknown }).status !== 1) throw e;
  }
  const [primero, ...otros] = salida.split("\n").filter(Boolean);
  if (primero === undefined) {
    throw new Error(
      "Esta copia no tiene historia en común con origin/main, y sin ella no se sabe qué cambió la rama. Si se bajó sin toda la historia, corra git fetch --unshallow origin",
    );
  }
  return [primero, ...otros];
}

/**
 * Cada falta de las migraciones de una base, comparadas con las de origin/main.
 * Lo que entró a main después de que salió la rama no es una falta de la rama.
 *
 * La respuesta depende de la historia de git, que Turbo no ve: la llama una
 * prueba que corre siempre (herramientas/sellos-contra-main.test.ts), nunca una
 * de un paquete, que usa la memoria. `raiz` la cambia solo una prueba.
 */
export async function revisarContraMain(base: Base, raiz = RAIZ_DE_LA_BASE): Promise<string[]> {
  const { sello, correcciones } = BASES[base];
  const donde = await carpetaDeCadaMigracion(raiz);
  // Un solo main para todo: otra sesión puede mover origin/main con su git fetch.
  const main = commitDeMain(raiz);
  const publico = BASES["talento-comunidad"].sello;
  if (selloEn(raiz, main, publico) === undefined) {
    throw new Error(
      `origin/main no tiene ${publico} en esta carpeta, y sin él no se sabe qué está ya unido. Si la carpeta cambió de nombre, esta revisión tiene que leer también la de antes`,
    );
  }
  const en = (commit: string) => selloDeMain(base, (s) => selloEn(raiz, commit, s), donde);
  const [primero, ...otros] = loQueTrae(raiz, main);
  return revisarCandado({
    base,
    migraciones: await migracionesDe(base, raiz),
    candado: await leerJson<Candado>(archivoDe(sello, raiz), {}),
    textoDelArchivo: await readFile(archivoDe(sello, raiz), "utf8"),
    candadoDeMain: en(main),
    candadosQueTrae: [en(primero), ...otros.map(en)],
    cambiadasEnLaRama: new Set([primero, ...otros].flatMap((c) => cambiadasDesde(raiz, c, base))),
    correcciones: await leerJson<Correccion[]>(archivoDe(correcciones, raiz), []),
  });
}
