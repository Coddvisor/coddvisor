// Un repositorio de git temporal con las cuatro carpetas de migraciones y los
// dos sellos en su raíz, como los de paquetes/base. Lo usan las pruebas que
// ensayan qué pasa entre dos ramas: choque-de-sellos.test.ts y
// main-avanza.test.ts. Sella como lo hace `pnpm candado`: con migracionesDe,
// sellar y textoDelCandado, base por base.
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  archivoDe,
  BASES,
  CARPETAS_DE_MIGRACIONES,
  carpetaDe,
  DESPACHADO,
  migracionesDe,
  NOMBRES_DE_BASES,
} from "../bases.ts";
import { sellar, textoDelCandado } from "../candado.ts";
import { ambienteSinGit } from "../contra-main.ts";

export const PUBLICA = "migraciones-talento-comunidad";
export const ERP = "migraciones-gestion";

export interface RepositorioDePrueba {
  /** La carpeta del repositorio, con la barra al final: la `raiz` que reciben las funciones de bases.ts. */
  readonly raiz: string;
  /** Git en el repositorio, sin los ganchos ni la firma de quien corre la prueba. */
  git(...args: string[]): string;
  /** Escribe una migración que solo dice `texto`. */
  escribir(carpeta: string, archivo: string, texto: string): Promise<void>;
  /** Sella las dos bases, como `pnpm candado`. */
  sellarLasDos(): Promise<void>;
  /** Rehace los dos sellos desde cero: lo que `pnpm candado` no deja hacer, para ensayar a quien lo escribe a mano. */
  sellarDeNuevo(): Promise<void>;
  /** Guarda todo lo que cambió en un commit. */
  guardar(mensaje: string): void;
  borrar(): Promise<void>;
}

/** El repositorio, en su rama main: dos migraciones despachadas y una del ERP, ya selladas. */
export async function repositorioDePrueba(): Promise<RepositorioDePrueba> {
  const raiz = `${await mkdtemp(join(tmpdir(), "coddvisor-sellos-"))}/`;
  const repo: RepositorioDePrueba = {
    raiz,
    git: (...args) =>
      execFileSync(
        "git",
        [
          "-c",
          "core.hooksPath=/dev/null",
          "-c",
          "commit.gpgsign=false",
          // Su mantenimiento sigue en segundo plano después de una unión, y
          // escribe en la carpeta mientras se borra.
          "-c",
          "maintenance.auto=false",
          "-c",
          "gc.auto=0",
          "-c",
          "user.name=Prueba",
          "-c",
          "user.email=prueba@example.com",
          ...args,
        ],
        {
          cwd: raiz,
          encoding: "utf8",
          // Sin esto, corrida desde un gancho escribiría en el repositorio de quien la llama.
          env: ambienteSinGit(),
          stdio: ["ignore", "pipe", "pipe"],
        },
      ),
    escribir: (carpeta, archivo, texto) =>
      writeFile(
        `${carpetaDe(carpeta, raiz)}${archivo}`,
        `set local lock_timeout = '1s';\nselect '${texto}';\n`,
      ),
    async sellarLasDos() {
      for (const base of NOMBRES_DE_BASES) {
        const archivo = archivoDe(BASES[base].sello, raiz);
        const antes = JSON.parse(await readFile(archivo, "utf8").catch(() => "{}"));
        const { candado } = sellar(await migracionesDe(base, raiz), antes);
        await writeFile(archivo, textoDelCandado(candado));
      }
    },
    async sellarDeNuevo() {
      for (const base of NOMBRES_DE_BASES) await rm(archivoDe(BASES[base].sello, raiz));
      await repo.sellarLasDos();
    },
    guardar(mensaje) {
      repo.git("add", "-A");
      repo.git("commit", "-q", "-m", mensaje);
    },
    borrar: () => rm(raiz, { recursive: true, force: true }),
  };

  for (const c of CARPETAS_DE_MIGRACIONES) await mkdir(carpetaDe(c, raiz), { recursive: true });
  // Lo despachado: dos migraciones, en las dos bases.
  for (const n of ["20261101090000_primera.sql", "20261102090000_segunda.sql"])
    await repo.escribir(DESPACHADO, n, n);
  // El retiro, como en el repositorio: el ERP ya tiene algo suyo.
  await repo.escribir(ERP, "20261103090000_lo_del_erp.sql", "erp");
  for (const c of CARPETAS_DE_MIGRACIONES) await writeFile(`${carpetaDe(c, raiz)}.gitkeep`, "");
  await repo.sellarLasDos();
  repo.git("init", "-q", "-b", "main");
  repo.guardar("punto de partida");
  return repo;
}
