// CT-01 (plan «Cada migración dice para qué base es», D2; prueba 7): el
// choque en git, ensayado en los cinco pares. Dos solicitudes que llegan a la
// misma base suman cada una su línea al final del mismo sello, y git las hace
// chocar: la segunda en unirse renombra su archivo con una fecha posterior y
// vuelve a sellar. Una de la base pública y una del ERP nunca llegan a la
// misma base: no chocan, y ninguna tiene que esperar a la otra.
//
// Se arma un repositorio temporal con las cuatro carpetas y los dos sellos, y
// cada rama sella como lo hace `pnpm candado`: con migracionesDe, sellar y
// textoDelCandado, base por base.
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  archivoDe,
  BASES,
  CARPETAS_DE_MIGRACIONES,
  COMUN,
  carpetaDe,
  DESPACHADO,
  migracionesDe,
  NOMBRES_DE_BASES,
} from "../bases.ts";
import { sellar, textoDelCandado } from "../candado.ts";

const PUBLICA = "migraciones-talento-comunidad";
const ERP = "migraciones-gestion";
const SELLO_PUBLICO = BASES["talento-comunidad"].sello;
const SELLO_DEL_ERP = BASES.gestion.sello;

let raiz: string;

/** Git en el repositorio temporal, sin los ganchos ni la firma de quien corre la prueba. */
function git(...args: string[]): string {
  return execFileSync(
    "git",
    [
      "-c",
      "core.hooksPath=/dev/null",
      "-c",
      "commit.gpgsign=false",
      "-c",
      "user.name=Prueba",
      "-c",
      "user.email=prueba@example.com",
      ...args,
    ],
    { cwd: raiz, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
}

/** Sella las dos bases, como `pnpm candado`. */
async function sellarLasDos(): Promise<void> {
  for (const base of NOMBRES_DE_BASES) {
    const archivo = archivoDe(BASES[base].sello, raiz);
    const antes = JSON.parse(await readFile(archivo, "utf8").catch(() => "{}"));
    const { candado } = sellar(await migracionesDe(base, raiz), antes);
    await writeFile(archivo, textoDelCandado(candado));
  }
}

/** Una rama desde main con una migración en la carpeta dada, sellada. */
async function rama(nombre: string, carpeta: string, archivo: string): Promise<void> {
  git("checkout", "-q", "-b", nombre, "main");
  await writeFile(
    `${carpetaDe(carpeta, raiz)}${archivo}`,
    `set local lock_timeout = '1s';\nselect '${nombre}';\n`,
  );
  await sellarLasDos();
  git("add", "-A");
  git("commit", "-q", "-m", nombre);
  git("checkout", "-q", "main");
}

/** Une las dos ramas, una después de la otra, y dice en qué archivos chocan. Deja main como estaba. */
function chocanEn(primera: string, segunda: string): string[] {
  git("checkout", "-q", "-b", `union-${primera}-${segunda}`, "main");
  try {
    // La primera siempre entra: sale de main.
    git("merge", "-q", "--no-edit", primera);
    try {
      git("merge", "-q", "--no-edit", segunda);
      return [];
    } catch {
      const chocan = git("diff", "--name-only", "--diff-filter=U")
        .trim()
        .split("\n")
        .filter(Boolean);
      git("merge", "--abort");
      return chocan.sort();
    }
  } finally {
    git("checkout", "-q", "-f", "main");
  }
}

describe("CT-01: el choque en git, en los cinco pares", () => {
  beforeAll(async () => {
    raiz = `${await mkdtemp(join(tmpdir(), "coddvisor-choque-"))}/`;
    for (const c of CARPETAS_DE_MIGRACIONES) await mkdir(carpetaDe(c, raiz), { recursive: true });
    // Lo despachado: dos migraciones, en las dos bases.
    for (const n of ["20261101090000_primera.sql", "20261102090000_segunda.sql"])
      await writeFile(
        `${carpetaDe(DESPACHADO, raiz)}${n}`,
        `set local lock_timeout = '1s';\nselect '${n}';\n`,
      );
    // El retiro, como en el repositorio: el ERP ya tiene algo suyo.
    await writeFile(
      `${carpetaDe(ERP, raiz)}20261103090000_lo_del_erp.sql`,
      "set local lock_timeout = '1s';\nselect 'erp';\n",
    );
    for (const c of CARPETAS_DE_MIGRACIONES) await writeFile(`${carpetaDe(c, raiz)}.gitkeep`, "");
    await sellarLasDos();
    git("init", "-q", "-b", "main");
    git("add", "-A");
    git("commit", "-q", "-m", "punto de partida");

    await rama("comun-a", COMUN, "20270201090000_comun_a.sql");
    await rama("comun-b", COMUN, "20270201100000_comun_b.sql");
    await rama("publica", PUBLICA, "20270201110000_publica.sql");
    await rama("erp-a", ERP, "20270201120000_erp_a.sql");
    await rama("erp-b", ERP, "20270201130000_erp_b.sql");
  }, 60_000);

  afterAll(async () => {
    if (raiz) await rm(raiz, { recursive: true, force: true });
  });

  it("el punto de partida: el sello del ERP lleva lo despachado y lo suyo; el público, solo lo despachado", async () => {
    const publico = JSON.parse(await readFile(archivoDe(SELLO_PUBLICO, raiz), "utf8"));
    const delErp = JSON.parse(await readFile(archivoDe(SELLO_DEL_ERP, raiz), "utf8"));
    assert.deepStrictEqual(Object.keys(publico), [
      "20261101090000_primera.sql",
      "20261102090000_segunda.sql",
    ]);
    assert.deepStrictEqual(Object.keys(delErp), [
      "20261101090000_primera.sql",
      "20261102090000_segunda.sql",
      "20261103090000_lo_del_erp.sql",
    ]);
  });

  it("común y ERP chocan en el sello del ERP", () => {
    assert.deepStrictEqual(chocanEn("comun-a", "erp-a"), [SELLO_DEL_ERP]);
  });

  it("común y pública chocan en el sello de la base pública", () => {
    assert.deepStrictEqual(chocanEn("comun-a", "publica"), [SELLO_PUBLICO]);
  });

  it("ERP y ERP chocan en el sello del ERP", () => {
    assert.deepStrictEqual(chocanEn("erp-a", "erp-b"), [SELLO_DEL_ERP]);
  });

  it("común y común chocan en los dos sellos", () => {
    assert.deepStrictEqual(chocanEn("comun-a", "comun-b"), [SELLO_DEL_ERP, SELLO_PUBLICO].sort());
  });

  it("pública y ERP no chocan: nunca llegan a la misma base", () => {
    assert.deepStrictEqual(chocanEn("publica", "erp-a"), []);
  });
});
