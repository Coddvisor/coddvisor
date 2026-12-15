// El reparto de «pnpm verificar» entre varias máquinas: nada de lo que corría en
// una sola se puede quedar sin correr, y la revisión obligatoria no puede quedar
// en verde si una parte no terminó bien.
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert, beforeAll, describe, it, vi } from "vitest";
import {
  juntar,
  MEMORIA_DE_PARTE,
  partes,
  partirVerificar,
  sinEsperas,
  TROZOS,
  TURBO_DE_REPARTO,
} from "./reparto.ts";

// Varias pruebas corren «turbo run --dry» una vez por parte: pasan de los 5 s de
// Vitest en una máquina cargada (hasta 12 s). Un límite para todo el archivo,
// no uno por prueba: la próxima lenta no vuelve a romper «verificar».
vi.setConfig({ testTimeout: 60_000 });

const raiz = fileURLToPath(new URL("../", import.meta.url));
const leer = (ruta: string) => readFileSync(new URL(`../${ruta}`, import.meta.url), "utf8");
const { verificar } = JSON.parse(leer("package.json")).scripts as { verificar: string };
const flujo = leer(".github/workflows/cimientos.yml");

interface TareaDeTurbo {
  taskId: string;
  task: string;
  package: string;
  command: string;
}

/** Las tareas que correría una orden «turbo run …», sin correr ninguna. */
function correria(orden: string): TareaDeTurbo[] {
  const [antes = "", ...paraLaTarea] = orden.split(" -- ");
  const argumentos = antes
    .replace(/^turbo /, "")
    .split(" ")
    .map((a) => a.replaceAll("'", ""));
  const salida = execFileSync(
    "node_modules/.bin/turbo",
    [...argumentos, "--dry=json", ...(paraLaTarea.length > 0 ? ["--", ...paraLaTarea] : [])],
    { cwd: raiz, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  );
  const { tasks } = JSON.parse(salida.slice(salida.indexOf("{"))) as { tasks: TareaDeTurbo[] };
  return tasks.filter((t) => t.command !== "<NONEXISTENT>");
}

// Las órdenes de las partes leen el turbo.json de las máquinas.
beforeAll(() => {
  mkdirSync(new URL("../.turbo/", import.meta.url), { recursive: true });
  const escrito = sinEsperas(leer("turbo.json"));
  writeFileSync(new URL(`../${TURBO_DE_REPARTO}`, import.meta.url), escrito);
});

describe("sinEsperas", () => {
  const de = (tasks: object) => JSON.parse(sinEsperas(JSON.stringify({ tasks }))).tasks;

  it("quita la espera entre pruebas y deja «^tipos», por el que la huella ve las dependencias", () => {
    assert.deepStrictEqual(
      de({
        pruebas: { dependsOn: ["^tipos", "^pruebas"], outputs: ["a"] },
        e2e: { dependsOn: ["construir", "^pruebas"] },
        tipos: { dependsOn: ["^tipos"] },
      }),
      {
        pruebas: { dependsOn: ["^tipos"], outputs: ["a"] },
        e2e: { dependsOn: ["construir", "^tipos"] },
        tipos: { dependsOn: ["^tipos"] },
      },
    );
  });

  it("del turbo.json de hoy no queda ninguna espera entre pruebas", () => {
    const { tasks } = JSON.parse(leer("turbo.json"));
    assert.notInclude(JSON.stringify(de(tasks)), "^pruebas");
  });
});

const conTurbo = (ordenes: readonly string[]) => ordenes.filter((o) => o.startsWith("turbo "));

describe("partirVerificar", () => {
  it("separa lo de antes de Turbo, sus tareas y lo de después", () => {
    assert.deepStrictEqual(
      partirVerificar("node a.mjs && tsc && turbo run tipos pruebas e2e && node b.mjs"),
      {
        antes: ["node a.mjs", "tsc"],
        despues: ["node b.mjs"],
      },
    );
  });

  it("una tarea de Turbo que nadie repartió frena: si no, no correría en ninguna máquina", () => {
    assert.throws(() => partirVerificar("turbo run tipos pruebas e2e lint"), /lint/);
  });

  it("si «verificar» deja de correr una tarea repartida, también frena", () => {
    assert.throws(() => partirVerificar("turbo run tipos pruebas"), /e2e/);
  });

  it("sin Turbo, o con dos órdenes de Turbo, no sabe repartir", () => {
    assert.throws(() => partirVerificar("tsc && vitest run"));
    assert.throws(() => partirVerificar("turbo run tipos pruebas e2e && turbo run e2e"));
  });
});

describe("partes", () => {
  const todas = partes(verificar);

  it("cada paquete repartido tiene todos sus trozos, del 1 al último", () => {
    for (const [paquete, de] of Object.entries(TROZOS)) {
      const trozos = todas.flatMap((parte) =>
        conTurbo(parte.ordenes).flatMap((orden) =>
          orden.includes(` --filter=${paquete} `) ? (orden.match(/--shard=(\S+)/)?.[1] ?? []) : [],
        ),
      );
      assert.deepStrictEqual(
        trozos,
        Array.from({ length: de }, (_, i) => `${i + 1}/${de}`),
        paquete,
      );
    }
  });

  it("los identificadores no se repiten: cada parte sube sus archivos con el suyo", () => {
    const ids = todas.map((p) => p.id);
    assert.deepStrictEqual(ids, [...new Set(ids)]);
  });

  it("lo de antes de Turbo corre una vez, en «resto», y en su orden", () => {
    const { antes } = partirVerificar(verificar);
    const resto = todas.find((p) => p.id === "resto")?.ordenes ?? [];
    assert.deepStrictEqual(resto.slice(0, antes.length), antes);
  });

  it("lo de después no necesita instalar nada: corre al juntar, solo con Node", () => {
    for (const orden of partirVerificar(verificar).despues) assert.match(orden, /^node /);
  });

  it("un paquete repartido sin pruebas de Vitest no sabría qué hacer con «--shard»", () => {
    for (const paquete of Object.keys(TROZOS)) {
      const carpeta = paquete.replace("@coddvisor/", "");
      const ruta = ["paquetes", "aplicaciones", "modulos"]
        .map((grupo) => `${grupo}/${carpeta}/package.json`)
        .find((candidata) => {
          try {
            return JSON.parse(leer(candidata)).name === paquete;
          } catch {
            return false;
          }
        });
      assert.strictEqual(ruta && JSON.parse(leer(ruta)).scripts.pruebas, "vitest run", paquete);
    }
  });

  it("entre todas las máquinas corre lo mismo que «verificar», sin que falte ni se repita nada", () => {
    const enteras = correria("turbo run tipos pruebas e2e").map((t) => t.taskId);
    const porParte = todas.map((parte) => ({
      id: parte.id,
      tareas: conTurbo(parte.ordenes).flatMap(correria),
    }));
    const repartidas = new Set(porParte.flatMap((p) => p.tareas.map((t) => t.taskId)));
    assert.deepStrictEqual([...repartidas].sort(), [...enteras].sort());

    // Los tipos se repiten (cada máquina los necesita para su huella); las
    // pruebas y la punta a punta, no: salvo los trozos de un mismo paquete.
    for (const tarea of enteras.filter(
      (id) => !id.endsWith("#tipos") && !id.endsWith("#construir"),
    )) {
      const donde = porParte
        .filter((p) => p.tareas.some((t) => t.taskId === tarea))
        .map((p) => p.id);
      const paquete = tarea.split("#")[0] ?? "";
      const esperadas = tarea.endsWith("#pruebas") ? (TROZOS[paquete] ?? 1) : 1;
      assert.strictEqual(donde.length, esperadas, `${tarea} corre en ${donde.join(", ")}`);
    }
  });
});

describe("juntar", () => {
  const todas = partes("tsc && turbo run tipos pruebas e2e && node x.mjs", {
    "@coddvisor/base": 2,
  });
  const hoja = (parte: string, ruta: string, ...nombres: string[]) => ({
    parte,
    ruta,
    texto: JSON.stringify({ pruebas: nombres.map((nombre) => ({ nombre })) }),
  });
  const BASE = "paquetes/base/.resultados/paquetes-base.json";
  const completas = [
    hoja("resto", ".resultados/raiz.json", "r"),
    hoja("navegador", "aplicaciones/t/.resultados/t-e2e.json", "n"),
    hoja("base-1", BASE, "uno"),
    hoja("base-2", BASE, "dos"),
  ];

  it("une las pruebas de los trozos de un paquete en una sola hoja", () => {
    const junta = juntar(completas, todas);
    assert.deepStrictEqual(JSON.parse(junta.get(BASE) ?? "").pruebas, [
      { nombre: "uno" },
      { nombre: "dos" },
    ]);
    assert.strictEqual(junta.size, 3);
  });

  it("si un trozo no dejó su hoja, frena: el informe creería que el paquete corrió entero", () => {
    const sinUno = completas.filter((h) => h.parte !== "base-2");
    assert.throws(() => juntar(sinUno, todas), /base-2/);
    assert.throws(
      () => juntar([...sinUno, hoja("base-2", "otra/.resultados/o.json")], todas),
      /base-2/,
    );
  });

  it("la misma hoja desde dos máquinas que no son trozos de un paquete es un error", () => {
    assert.throws(
      () => juntar([...completas, hoja("navegador", ".resultados/raiz.json", "x")], todas),
      /raiz/,
    );
  });

  it("una hoja de una máquina que no existe, o sin su lista de pruebas, frena", () => {
    assert.throws(() => juntar([...completas, hoja("base-3", BASE)], todas), /base-3/);
    const rota = { parte: "base-2", ruta: BASE, texto: "{}" };
    assert.throws(() => juntar([...completas.slice(0, 3), rota], todas), /pruebas/);
  });
});

describe("la memoria de Turbo de las partes", () => {
  const ids = partes(verificar).map((parte) => parte.id);
  /** Corre «reparto.mjs memoria» con la memoria de esas partes y dice qué quedó junto. */
  const juntarMemoria = (conMemoria: string[]) => {
    const temporal = mkdtempSync(join(tmpdir(), "memoria-"));
    const destino = join(temporal, "cache");
    for (const id of conMemoria) {
      const carpeta = join(temporal, "bajadas", `${MEMORIA_DE_PARTE}${id}`);
      mkdirSync(carpeta, { recursive: true });
      writeFileSync(join(carpeta, `${id}.tar.zst`), "");
    }
    execFileSync("node", ["herramientas/reparto.mjs", "memoria", join(temporal, "bajadas")], {
      cwd: raiz,
      env: { ...process.env, TURBO_CACHE_DIR: destino },
      stdio: "ignore",
    });
    const quedo = existsSync(destino) ? readdirSync(destino).sort() : [];
    rmSync(temporal, { recursive: true, force: true });
    return quedo;
  };

  it("con la de todas las partes, queda una sola", () => {
    assert.deepStrictEqual(juntarMemoria(ids), ids.map((id) => `${id}.tar.zst`).sort());
  });

  it("si falta la de una, no se arma ninguna: a medias taparía la completa anterior", () => {
    for (const falta of ids) {
      assert.deepStrictEqual(juntarMemoria(ids.filter((id) => id !== falta)), [], falta);
    }
    assert.deepStrictEqual(juntarMemoria([]), []);
  });
});

describe("el flujo reparte y la revisión obligatoria responde por todas las partes", () => {
  /** El texto de un trabajo del flujo, desde su línea hasta el siguiente. */
  const trabajo = (id: string) => {
    const desde = flujo.indexOf(`\n  ${id}:\n`);
    assert.notStrictEqual(desde, -1, id);
    const resto = flujo.slice(desde + 1);
    const hasta = resto.slice(1).search(/\n {2}[\w-]+:\n/);
    return hasta === -1 ? resto : resto.slice(0, hasta + 2);
  };

  it("las máquinas salen de reparto.ts, y una que falla no cancela a las demás", () => {
    assert.include(trabajo("antes"), "node herramientas/reparto.mjs matriz");
    const reparto = trabajo("partes");
    assert.match(reparto, /parte: \$\{\{ fromJSON\(needs\.antes\.outputs\.partes\) \}\}\n/);
    assert.include(reparto, "fail-fast: false");
    assert.include(reparto, "pnpm verificar:parte");
    // La revisión del navegador pregunta a Turbo con el mismo archivo que corre.
    assert.include(reparto, '--root-turbo-json="$turbo" --dry=json');
  });

  it("la revisión obligatoria conserva su nombre y corre siempre: saltada, GitHub la daría por buena", () => {
    const final = trabajo("verificar");
    assert.include(final, "\n    name: Herramientas, formato, tipos y pruebas\n");
    assert.include(final, "\n    needs: [antes, partes, app-en-android]\n");
    assert.match(final, /\n {4}if: \$\{\{ always\(\) \}\}\n/);
    assert.strictEqual(flujo.match(/name: Herramientas, formato, tipos y pruebas\n/g)?.length, 1);
  });

  // El guion de la revisión obligatoria, sacado del flujo y corrido de verdad.
  const guion = () => {
    const paso = trabajo("verificar").split(/ANTES: \$\{\{ needs\.antes\.result \}\}\n/)[1] ?? "";
    const cuerpo = paso.slice(paso.indexOf("run: |\n") + "run: |\n".length).split("\n");
    const fin = cuerpo.findIndex((linea) => linea !== "" && !linea.startsWith("          "));
    return cuerpo.slice(0, fin === -1 ? cuerpo.length : fin).join("\n");
  };
  const responde = (ANTES: string, PARTES: string, DOCUMENTOS = "") =>
    spawnSync("bash", ["-e", "-c", guion()], {
      env: { PATH: process.env.PATH, ANTES, PARTES, DOCUMENTOS },
    }).status;

  it("queda en verde solo si todas las partes terminaron bien", () => {
    assert.strictEqual(responde("success", "success"), 0);
    for (const mal of ["failure", "cancelled", "skipped", ""]) {
      assert.strictEqual(responde("success", mal), 1, `partes: «${mal}»`);
      assert.strictEqual(responde(mal, "success"), 1, `antes: «${mal}»`);
    }
  });

  it("en una solicitud de solo documentos las partes se saltan, y queda en verde", () => {
    assert.strictEqual(responde("success", "skipped", "si"), 0);
    assert.strictEqual(responde("failure", "skipped", "si"), 1);
  });

  it("la memoria de main sale de todas las partes, con el nombre con que la suben", () => {
    const nombre = `name: ${MEMORIA_DE_PARTE}\${{ matrix.parte.id }}\n`;
    assert.include(trabajo("partes"), nombre);
    assert.include(trabajo("verificar"), "node herramientas/reparto.mjs memoria");
  });

  it("junta los resultados de las máquinas antes del informe", () => {
    assert.include(trabajo("verificar"), "node herramientas/reparto.mjs juntar");
  });
});
