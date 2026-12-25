// CT-01 (plan «Cada migración dice para qué base es», D2; prueba 7): el
// choque en git, ensayado en los cinco pares. Dos solicitudes que llegan a la
// misma base suman cada una su línea al final del mismo sello, y git las hace
// chocar: la segunda en unirse renombra su archivo con una fecha posterior y
// vuelve a sellar. Una de la base pública y una del ERP nunca llegan a la
// misma base: no chocan, y ninguna tiene que esperar a la otra.
//
// Se arma un repositorio temporal con las cuatro carpetas y los dos sellos
// (repositorio.ts), y cada rama sella como lo hace `pnpm candado`.
import { readFile } from "node:fs/promises";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { archivoDe, BASES, COMUN } from "../bases.ts";
import { ERP, PUBLICA, type RepositorioDePrueba, repositorioDePrueba } from "./repositorio.ts";

const SELLO_PUBLICO = BASES["talento-comunidad"].sello;
const SELLO_DEL_ERP = BASES.gestion.sello;

let repo: RepositorioDePrueba;

/** Una rama desde main con una migración en la carpeta dada, sellada. */
async function rama(nombre: string, carpeta: string, archivo: string): Promise<void> {
  repo.git("checkout", "-q", "-b", nombre, "main");
  await repo.escribir(carpeta, archivo, nombre);
  await repo.sellarLasDos();
  repo.guardar(nombre);
  repo.git("checkout", "-q", "main");
}

/** Une las dos ramas, una después de la otra, y dice en qué archivos chocan. Deja main como estaba. */
function chocanEn(primera: string, segunda: string): string[] {
  repo.git("checkout", "-q", "-b", `union-${primera}-${segunda}`, "main");
  try {
    // La primera siempre entra: sale de main.
    repo.git("merge", "-q", "--no-edit", primera);
    try {
      repo.git("merge", "-q", "--no-edit", segunda);
      return [];
    } catch {
      const chocan = repo
        .git("diff", "--name-only", "--diff-filter=U")
        .trim()
        .split("\n")
        .filter(Boolean);
      repo.git("merge", "--abort");
      return chocan.sort();
    }
  } finally {
    repo.git("checkout", "-q", "-f", "main");
  }
}

describe("CT-01: el choque en git, en los cinco pares", () => {
  beforeAll(async () => {
    repo = await repositorioDePrueba();
    await rama("comun-a", COMUN, "20270201090000_comun_a.sql");
    await rama("comun-b", COMUN, "20270201100000_comun_b.sql");
    await rama("publica", PUBLICA, "20270201110000_publica.sql");
    await rama("erp-a", ERP, "20270201120000_erp_a.sql");
    await rama("erp-b", ERP, "20270201130000_erp_b.sql");
  }, 60_000);

  afterAll(async () => {
    await repo?.borrar();
  });

  it("el punto de partida: el sello del ERP lleva lo despachado y lo suyo; el público, solo lo despachado", async () => {
    const publico = JSON.parse(await readFile(archivoDe(SELLO_PUBLICO, repo.raiz), "utf8"));
    const delErp = JSON.parse(await readFile(archivoDe(SELLO_DEL_ERP, repo.raiz), "utf8"));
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
