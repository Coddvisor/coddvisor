// Las migraciones de una base contra lo que ya está en main (BD-15, CT-01),
// leído con git. Solo lee: nunca escribe ni trae nada de la red.
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import {
  archivoDe,
  BASES,
  type Base,
  carpetaDeCadaMigracion,
  migracionesDe,
  RAIZ_DE_LA_BASE,
} from "./bases.ts";
import { type Candado, type Correccion, leerJson, revisarCandado, selloDeMain } from "./candado.ts";

/** Git en la carpeta de los sellos. En inglés, para reconocer lo que contesta en cualquier computadora. */
const git = (raiz: string, ...args: string[]): string =>
  execFileSync("git", args, {
    cwd: raiz,
    encoding: "utf8",
    env: { ...process.env, LC_ALL: "C" },
    stdio: ["ignore", "pipe", "pipe"],
  });

/** El commit de origin/main, como lo dejó el último git fetch. */
function commitDeMain(raiz: string): string {
  try {
    return git(raiz, "rev-parse", "--verify", "origin/main^{commit}").trim();
  } catch (e) {
    throw new Error(
      "Esta copia no tiene origin/main, y sin él no se sabe qué está ya unido. Corra git fetch origin main",
      { cause: e },
    );
  }
}

/** Un sello en un commit, o undefined si ese commit todavía no lo tiene. */
function selloEn(raiz: string, commit: string, sello: string): Candado | undefined {
  try {
    // «./»: la ruta parte de `raiz`, no de la carpeta del repositorio.
    return JSON.parse(git(raiz, "show", `${commit}:./${sello}`)) as Candado;
  } catch (e) {
    const texto = String((e as { stderr?: unknown }).stderr ?? e);
    if (/does not exist|exists on disk, but not in/.test(texto)) return undefined;
    throw new Error(`No se pudo leer ${sello} de ${commit} (¿falta git fetch?): ${texto}`);
  }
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
  const en = (commit: string) => selloDeMain(base, (s) => selloEn(raiz, commit, s), donde);
  const [primero, ...otros] = loQueTrae(raiz, main);
  return revisarCandado({
    base,
    migraciones: await migracionesDe(base, raiz),
    candado: await leerJson<Candado>(archivoDe(sello, raiz), {}),
    textoDelArchivo: await readFile(archivoDe(sello, raiz), "utf8"),
    candadoDeMain: en(main),
    candadosQueTrae: [en(primero), ...otros.map(en)],
    correcciones: await leerJson<Correccion[]>(archivoDe(correcciones, raiz), []),
  });
}
