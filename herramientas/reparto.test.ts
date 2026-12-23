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
import { assert, beforeAll, describe, it } from "vitest";
import {
  enSeco,
  juntar,
  MEMORIA_DE_PARTE,
  NACIO,
  partes,
  partirVerificar,
  sinEsperas,
  TROZOS,
  TROZOS_DE_E2E,
  TURBO_DE_REPARTO,
  VIGENCIA_H,
  vigente,
} from "./reparto.ts";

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
  const argumentos = enSeco(orden)
    .replace(/^turbo /, "")
    .split(" ")
    .map((a) => a.replaceAll("'", ""));
  const salida = execFileSync("node_modules/.bin/turbo", argumentos, {
    cwd: raiz,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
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
    for (const [tarea, repartidos] of [
      ["pruebas", TROZOS],
      ["e2e", TROZOS_DE_E2E],
    ] as const) {
      for (const [paquete, de] of Object.entries(repartidos)) {
        const trozos = todas.flatMap((parte) =>
          conTurbo(parte.ordenes).flatMap((orden) =>
            orden.startsWith(`turbo run ${tarea} `) && orden.includes(` --filter=${paquete} `)
              ? (orden.match(/--shard=(\S+)/)?.[1] ?? [])
              : [],
          ),
        );
        assert.deepStrictEqual(
          trozos,
          Array.from({ length: de }, (_, i) => `${i + 1}/${de}`),
          `${paquete} ${tarea}`,
        );
      }
    }
  });

  it("lo más lento de una solicitud va en tres máquinas: el navegador y el servidor", () => {
    // El 23-dic-2026, en una sola máquina, el navegador tomó 10.4 minutos.
    const conE2e = todas.filter((p) => p.ordenes.some((o) => o.startsWith("turbo run e2e ")));
    assert.isAtLeast(conE2e.length, 3);
    assert.isAtLeast(TROZOS["@coddvisor/servidor"] ?? 0, 3);
    // El flujo instala Chromium en las partes que empiezan así.
    for (const { id } of conE2e) assert.match(id, /^navegador/);
    for (const { id, ordenes } of todas) {
      if (id.startsWith("navegador")) assert.match(ordenes.join(), /turbo run e2e /, id);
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

  it("una punta a punta repartida corre con Playwright, solo o en trozos: los dos entienden «--shard»", () => {
    for (const paquete of Object.keys(TROZOS_DE_E2E)) {
      const ruta = `aplicaciones/${paquete.replace("@coddvisor/", "")}/package.json`;
      const { name, scripts } = JSON.parse(leer(ruta));
      assert.strictEqual(name, paquete);
      assert.match(
        scripts.e2e,
        /^(playwright test|node \.\.\/\.\.\/herramientas\/e2e-en-trozos\.mjs \. \d+)$/,
      );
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
      const repartidos = tarea.endsWith("#pruebas") ? TROZOS : TROZOS_DE_E2E;
      const esperadas = repartidos[paquete] ?? 1;
      assert.strictEqual(donde.length, esperadas, `${tarea} corre en ${donde.join(", ")}`);
    }
  });
});

describe("juntar", () => {
  const VERIFICAR = "tsc && turbo run tipos pruebas e2e && node x.mjs";
  const todas = partes(VERIFICAR, { "@coddvisor/base": 2 }, {});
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

  it("la punta a punta en trozos también se junta, sin mezclarse con las pruebas del mismo paquete", () => {
    const conE2e = partes(VERIFICAR, { "@coddvisor/t": 2 }, { "@coddvisor/t": 2 });
    const E2E = "aplicaciones/t/.resultados/aplicaciones-t-e2e.json";
    const UNIDAD = "aplicaciones/t/.resultados/aplicaciones-t.json";
    const hojas = [
      hoja("resto", ".resultados/raiz.json", "r"),
      hoja("navegador", "paquetes/w/.resultados/paquetes-w-e2e.json", "w"),
      hoja("navegador-t-1", E2E, "a"),
      hoja("navegador-t-2", E2E, "b"),
      hoja("t-1", UNIDAD, "c"),
      hoja("t-2", UNIDAD, "d"),
    ];
    const junta = juntar(hojas, conE2e);
    const deLaHoja = (ruta: string) =>
      JSON.parse(junta.get(ruta) ?? "").pruebas.map((p: { nombre: string }) => p.nombre);
    assert.deepStrictEqual(deLaHoja(E2E), ["a", "b"]);
    assert.deepStrictEqual(deLaHoja(UNIDAD), ["c", "d"]);
    assert.throws(() =>
      juntar(
        [...hojas.slice(0, 3), hoja("navegador-t-2", "o/.resultados/o.json"), ...hojas.slice(4)],
        conE2e,
      ),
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
  const juntarMemoria = (
    conMemoria: string[],
    nacio: (id: string) => string | null = () => "1000",
  ) => {
    const temporal = mkdtempSync(join(tmpdir(), "memoria-"));
    const destino = join(temporal, "cache");
    for (const id of conMemoria) {
      const carpeta = join(temporal, "bajadas", `${MEMORIA_DE_PARTE}${id}`);
      mkdirSync(carpeta, { recursive: true });
      writeFileSync(join(carpeta, `${id}.tar.zst`), "");
      const suya = nacio(id);
      if (suya !== null) writeFileSync(join(carpeta, NACIO), suya);
    }
    execFileSync("node", ["herramientas/reparto.mjs", "memoria", join(temporal, "bajadas")], {
      cwd: raiz,
      env: { ...process.env, TURBO_CACHE_DIR: destino },
      stdio: "ignore",
    });
    const quedo = existsSync(destino) ? readdirSync(destino).sort() : [];
    const junta = quedo.includes(NACIO) ? readFileSync(join(destino, NACIO), "utf8") : null;
    rmSync(temporal, { recursive: true, force: true });
    return { archivos: quedo.filter((nombre) => nombre !== NACIO), nacio: junta };
  };

  it("con la de todas las partes, queda una sola", () => {
    assert.deepStrictEqual(juntarMemoria(ids).archivos, ids.map((id) => `${id}.tar.zst`).sort());
  });

  it("la memoria junta nació cuando nació la más vieja: nunca parece más nueva de lo que es", () => {
    const { nacio } = juntarMemoria(ids, (id) => (id === "servidor-2" ? "500" : "1000"));
    assert.strictEqual(nacio, "500");
  });

  it("si una parte no dice cuándo nació la suya, no se arma ninguna", () => {
    for (const mal of [null, "", "ayer"]) {
      const { archivos } = juntarMemoria(ids, (id) => (id === "resto" ? mal : "1000"));
      assert.deepStrictEqual(archivos, [], `«${mal}»`);
    }
  });

  it("si falta la de una, no se arma ninguna: a medias taparía la completa anterior", () => {
    for (const falta of ids) {
      assert.deepStrictEqual(juntarMemoria(ids.filter((id) => id !== falta)).archivos, [], falta);
    }
    assert.deepStrictEqual(juntarMemoria([]).archivos, []);
  });
});

describe("la memoria vence: main la hereda de una unión a otra, pero no para siempre", () => {
  const HORA = 3600;
  const AHORA = 1_800_000_000;

  it("sirve hasta su vigencia, contada desde la corrida que lo corrió todo", () => {
    assert.isTrue(vigente(String(AHORA), AHORA));
    assert.isTrue(vigente(`${AHORA - VIGENCIA_H * HORA + 60}\n`, AHORA));
    assert.isFalse(vigente(String(AHORA - VIGENCIA_H * HORA), AHORA));
  });

  it("sin fecha, con una que no se entiende o del futuro, no sirve: ante la duda corre todo", () => {
    for (const mala of [undefined, "", "ayer", "-5", "1e3", String(AHORA + 2 * HORA)]) {
      assert.isFalse(vigente(mala, AHORA), `«${mala}»`);
    }
  });

  it("dura un poco más que el día que pasa entre dos corridas completas, y no dos días", () => {
    assert.isAbove(VIGENCIA_H, 24);
    assert.isBelow(VIGENCIA_H, 36);
  });

  it("«reparto.mjs vigente» lee la fecha de la memoria bajada", () => {
    const carpeta = mkdtempSync(join(tmpdir(), "vigente-"));
    const responde = () =>
      spawnSync("node", ["herramientas/reparto.mjs", "vigente", carpeta], { cwd: raiz }).status;
    assert.strictEqual(responde(), 1, "sin fecha");
    writeFileSync(join(carpeta, NACIO), String(Math.floor(Date.now() / 1000) - HORA));
    assert.strictEqual(responde(), 0, "de hace una hora");
    writeFileSync(join(carpeta, NACIO), String(Math.floor(Date.now() / 1000) - 48 * HORA));
    assert.strictEqual(responde(), 1, "de hace dos días");
    rmSync(carpeta, { recursive: true, force: true });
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
    // Chromium se instala en toda parte de la punta a punta, y solo si va a correr.
    assert.include(reparto, "if: startsWith(matrix.parte.id, 'navegador')");
    assert.include(reparto, 'node herramientas/reparto.mjs falta-navegador "$PARTE"');
  });

  it("la pregunta en seco lleva lo mismo que la orden que corre: con otros argumentos, otra huella", () => {
    assert.strictEqual(
      enSeco("turbo run e2e --filter=@x/a -- --shard=1/2"),
      "turbo run e2e --filter=@x/a --dry=json -- --shard=1/2",
    );
    assert.strictEqual(enSeco("turbo run tipos"), "turbo run tipos --dry=json");
  });

  it("main corre todo una vez al día, y en cada unión solo lo que cambió", () => {
    const on = flujo.slice(flujo.indexOf("\non:"), flujo.indexOf("\npermissions:"));
    assert.match(on, /\n {2}schedule:\n(?: {4}#.*\n)* {4}- cron: "\d+ \d+ \* \* \*"\n/);
    const deLaMemoria = (id: string) => {
      const pasos = trabajo(id)
        .split(/\n {6}- /)
        .filter((paso) => paso.includes("--name memoria-de-turbo "));
      assert.strictEqual(pasos.length, 1, id);
      return pasos[0] ?? "";
    };
    // La corrida se elige una sola vez: cada máquina que la busca gasta el cupo
    // de pedidos del repositorio (1,000 por hora), y sin cupo todo queda en rojo.
    const baja = deLaMemoria("partes");
    assert.notInclude(baja, "gh run list");
    assert.match(baja, /CORRIDA: \$\{\{ needs\.antes\.outputs\.memoria \}\}/);
    assert.notMatch(baja, /^if:/);
    assert.match(baja, /date \+%s > \.turbo\/cache\/nacio/);
    assert.match(trabajo("antes"), /memoria: \$\{\{ steps\.memoria\.outputs\.corrida \}\}/);
    const paso = deLaMemoria("antes");
    // La corrida diaria no baja nada y por eso corre todo; una unión, sí.
    assert.match(paso, /if: github\.event_name != 'schedule' && /);
    assert.include(paso, "node herramientas/reparto.mjs vigente");
    // Elegirla nunca frena: sin memoria, corre todo.
    assert.include(paso, "continue-on-error: true");
    assert.match(paso, /--limit [1-5] /);
    // La ventana no es más corta que la vigencia: si no, las horas de más no valdrían.
    const ventana = Number(paso.match(/now - (\d+)/)?.[1]);
    assert.isAtLeast(ventana, VIGENCIA_H * 3600);
    // Solo sirve lo que dejó main: una unión o la corrida diaria.
    assert.include(paso, 'select(.event == "push" or .event == "schedule")');
    assert.include(paso, "git merge-base --is-ancestor");
  });

  it("la corrida diaria también guarda la memoria y los resultados: si no, nadie los usaría", () => {
    const EN_MAIN = "(github.event_name == 'push' || github.event_name == 'schedule')";
    const guardan = [trabajo("partes"), trabajo("verificar")]
      .flatMap((t) => t.split(/\n {6}- /))
      .filter((p) => /name: (memoria-de-turbo|resultados-de-pruebas)|reparto\.mjs memoria/.test(p));
    assert.strictEqual(guardan.length, 4);
    for (const paso of guardan) assert.include(paso.split("\n")[0], EN_MAIN);
  });

  it("un servidor de Ubuntu lento no tumba la punta a punta: lo que pide Chromium se intenta con tope", () => {
    // La máquina de GitHub ya trae esas bibliotecas, con su Chrome. Juntas en un
    // solo paso, una descarga lenta dejó en rojo siete corridas del 21 al 23-dic-2026.
    const pasos = trabajo("partes").split(/\n {6}- /);
    const instalar = pasos.find((p) => p.includes("playwright install chromium")) ?? "";
    assert.notInclude(instalar, "--with-deps");
    assert.match(
      instalar,
      /sudo env "PATH=\$PATH" timeout \d+ [^\n]*playwright install-deps chromium \|\|/,
    );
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
