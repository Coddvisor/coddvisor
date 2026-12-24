// CT-01, RNF-PRO-05: qué es una falta cuando main avanzó y la rama todavía no
// lo trae. El 23-dic-2026 dos solicitudes sin migraciones (la 722 y la 664)
// salieron en rojo porque otra unió las suyas mientras GitHub las probaba: la
// revisión leía el main de ese momento y daba por editado lo que la rama solo
// no tenía. Una diferencia con main es una falta si la hizo la rama.
//
// Cada caso arma sus ramas en un repositorio temporal (repositorio.ts) y mira
// las dos bases con lo mismo que corre de verdad: revisarContraMain.
import { rm } from "node:fs/promises";
import { afterEach, assert, beforeEach, describe, it } from "vitest";
import { type Base, COMUN, carpetaDe, DESPACHADO, NOMBRES_DE_BASES } from "../bases.ts";
import { revisarContraMain } from "../contra-main.ts";
import { type RepositorioDePrueba, repositorioDePrueba } from "./repositorio.ts";

const PRIMERA = "20261101090000_primera.sql";
const DE_MAIN = "20270201090000_de_main.sql";

let repo: RepositorioDePrueba;

beforeEach(async () => {
  repo = await repositorioDePrueba();
  mainEsLaDe("main");
});
afterEach(async () => {
  await repo?.borrar();
});

/** Lo que haría un `git fetch`: origin/main pasa a ser esa rama. */
function mainEsLaDe(rama: string): void {
  repo.git("update-ref", "refs/remotes/origin/main", rama);
}

/** Otra solicitud une a main una migración de las dos bases. */
async function mainAvanza(archivo = DE_MAIN): Promise<void> {
  const estaba = repo.git("branch", "--show-current").trim();
  repo.git("checkout", "-q", "main");
  await repo.escribir(COMUN, archivo, "de otra solicitud");
  await repo.sellarLasDos();
  repo.guardar(`une ${archivo}`);
  mainEsLaDe("main");
  repo.git("checkout", "-q", estaba);
}

/** Una rama nueva desde main, con un cambio que no es de la base. */
function salirDeMain(rama: string): void {
  repo.git("checkout", "-q", "-b", rama, "main");
  repo.git("commit", "-q", "--allow-empty", "-m", "un cambio sin migraciones");
}

/** Edita una migración y la vuelve a sellar a mano, como quien quiere que no se note. */
async function editar(carpeta: string, archivo: string): Promise<void> {
  await repo.escribir(carpeta, archivo, "editada");
  await repo.sellarDeNuevo();
}

async function borrar(carpeta: string, archivo: string): Promise<void> {
  await rm(`${carpetaDe(carpeta, repo.raiz)}${archivo}`);
  await repo.sellarDeNuevo();
}

const faltas = (base: Base) => revisarContraMain(base, repo.raiz);

async function pasa(): Promise<void> {
  for (const base of NOMBRES_DE_BASES) assert.deepStrictEqual(await faltas(base), [], base);
}

/** Las dos bases dan esa falta, y ninguna otra. */
async function frena(falta: RegExp): Promise<void> {
  for (const base of NOMBRES_DE_BASES) {
    const son = await faltas(base);
    assert.lengthOf(son, 1, `${base}: ${son.join("\n")}`);
    assert.match(son[0] ?? "", falta, base);
  }
}

const EDITADA = (archivo: string) => new RegExp(`^${archivo}: ya estaba sellada en main`);

describe("CT-01: main avanzó con una migración que la rama no tiene", () => {
  it("una copia que quedó atrás de main pasa", async () => {
    salirDeMain("rama");
    await mainAvanza();
    await pasa();
  });

  it("la mezcla que prueba GitHub, hecha con el main de cuando arrancó, pasa", async () => {
    salirDeMain("rama");
    repo.git("checkout", "-q", "-b", "mezcla", "main");
    repo.git("merge", "-q", "--no-ff", "--no-edit", "rama");
    await mainAvanza();
    await pasa();
  });

  it("una corrida de main pasa aunque main ya vaya más adelante", async () => {
    repo.git("checkout", "-q", "--detach", "main");
    const corrida = repo.git("rev-parse", "HEAD").trim();
    repo.git("branch", "corrida", corrida);
    repo.git("checkout", "-q", "corrida");
    await mainAvanza();
    await pasa();
  });

  it("una migración nueva con fecha anterior a la que entró pide traer main, no dice que se editó", async () => {
    salirDeMain("rama");
    await repo.escribir(COMUN, "20270101090000_de_la_rama.sql", "de la rama");
    await repo.sellarLasDos();
    repo.guardar("la migración de la rama");
    await mainAvanza();
    await frena(
      /^20270101090000_de_la_rama\.sql: .*20270201090000_de_main\.sql.* esta rama todavía no la tiene.*Traiga main/,
    );
  });

  it("una migración nueva con la misma fecha y hora que la que entró tampoco va después", async () => {
    salirDeMain("rama");
    await repo.escribir(COMUN, "20270201090000_z_de_la_rama.sql", "de la rama");
    await repo.sellarLasDos();
    repo.guardar("la migración de la rama");
    await mainAvanza();
    await frena(/^20270201090000_z_de_la_rama\.sql: es nueva .*esta rama todavía no la tiene/);
  });
});

describe("RNF-PRO-05: lo ya unido no se edita ni se borra, avance o no main", () => {
  for (const avanza of [false, true]) {
    const cuando = avanza ? "y main avanzó" : "y main sigue igual";

    it(`una rama que edita una migración que ya estaba en main cuando salió, ${cuando}, es una falta`, async () => {
      salirDeMain("rama");
      await editar(DESPACHADO, PRIMERA);
      repo.guardar("edita la primera");
      if (avanza) await mainAvanza();
      await frena(EDITADA(PRIMERA));
    });

    it(`una rama que borra una migración que ya estaba en main cuando salió, ${cuando}, es una falta`, async () => {
      salirDeMain("rama");
      await borrar(DESPACHADO, PRIMERA);
      repo.guardar("borra la primera");
      if (avanza) await mainAvanza();
      await frena(EDITADA(PRIMERA));
    });
  }

  it("una rama que edita la que entró, después de traer main, es una falta", async () => {
    salirDeMain("rama");
    await mainAvanza();
    repo.git("merge", "-q", "--no-edit", "main");
    await pasa();
    await editar(COMUN, DE_MAIN);
    repo.guardar("edita la de main");
    await frena(EDITADA(DE_MAIN));
  });

  it("una rama que borra la que entró, después de traer main, es una falta", async () => {
    salirDeMain("rama");
    await mainAvanza();
    repo.git("merge", "-q", "--no-edit", "main");
    await borrar(COMUN, DE_MAIN);
    repo.guardar("deshace la de main");
    await frena(EDITADA(DE_MAIN));
  });

  it("editar en la copia, sin guardar el commit, también es una falta, aun en main", async () => {
    await editar(DESPACHADO, PRIMERA);
    await frena(EDITADA(PRIMERA));
  });

  it("una rama con el mismo nombre de archivo que entró a main y otro contenido es una falta", async () => {
    salirDeMain("rama");
    await repo.escribir(COMUN, DE_MAIN, "otra cosa con el mismo nombre");
    await repo.sellarLasDos();
    repo.guardar("la misma fecha y el mismo nombre");
    await mainAvanza();
    await frena(EDITADA(DE_MAIN));
  });

  // Dos ancestros comunes: el main de la mezcla y la rama de abajo, que ya se unió.
  for (const [como, cambiar] of [
    ["edita", editar],
    ["borra", borrar],
  ] as const) {
    it(`una rama apilada que ${como} la migración de la rama de abajo, ya unida, es una falta`, async () => {
      salirDeMain("de-abajo");
      await repo.escribir(COMUN, DE_MAIN, "de la rama de abajo");
      await repo.sellarLasDos();
      repo.guardar("la migración de abajo");
      repo.git("checkout", "-q", "-b", "apilada");
      await cambiar(COMUN, DE_MAIN);
      repo.guardar(`${como} la de abajo`);
      // Main siguió por su lado antes de que las dos se probaran.
      repo.git("checkout", "-q", "main");
      repo.git("commit", "-q", "--allow-empty", "-m", "otra cosa en main");
      repo.git("checkout", "-q", "-b", "mezcla");
      repo.git("merge", "-q", "--no-ff", "--no-edit", "apilada");
      repo.git("checkout", "-q", "main");
      repo.git("merge", "-q", "--no-ff", "--no-edit", "de-abajo");
      mainEsLaDe("main");
      repo.git("checkout", "-q", "mezcla");
      assert.lengthOf(repo.git("merge-base", "--all", "HEAD", "origin/main").trim().split("\n"), 2);
      await frena(EDITADA(DE_MAIN));
    });
  }

  /** Las dos bases fallan, en vez de dar por buenas unas migraciones que nadie comparó. */
  async function noSabe(porque: RegExp): Promise<void> {
    for (const base of NOMBRES_DE_BASES) {
      const error = await faltas(base).then(
        () => undefined,
        (e: unknown) => e,
      );
      assert.match(String(error), porque, base);
    }
  }

  it("sin historia en común con main no hay con qué comparar: falla y dice qué hacer", async () => {
    repo.git("checkout", "-q", "--orphan", "suelta");
    repo.guardar("una historia aparte");
    await noSabe(/no tiene historia en común con origin\/main.*git fetch --unshallow/);
  });

  it("sin origin/main no hay con qué comparar: falla y dice qué hacer", async () => {
    repo.git("update-ref", "-d", "refs/remotes/origin/main");
    await noSabe(/no tiene origin\/main.*git fetch origin main/);
  });
});
