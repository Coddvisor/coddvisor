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

/** Cada falta de las migraciones de una base, comparadas con origin/main. `raiz` la cambia solo una prueba. */
export async function revisarContraMain(base: Base, raiz = RAIZ_DE_LA_BASE): Promise<string[]> {
  const { sello, correcciones } = BASES[base];
  const donde = await carpetaDeCadaMigracion(raiz);
  return revisarCandado({
    base,
    migraciones: await migracionesDe(base, raiz),
    candado: await leerJson<Candado>(archivoDe(sello, raiz), {}),
    textoDelArchivo: await readFile(archivoDe(sello, raiz), "utf8"),
    candadoDeMain: selloDeMain(base, (s) => selloEn(raiz, "origin/main", s), donde),
    correcciones: await leerJson<Correccion[]>(archivoDe(correcciones, raiz), []),
  });
}
