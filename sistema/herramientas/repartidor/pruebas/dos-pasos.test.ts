// Publicar en dos pasos (arquitectura/funciones/2026-12-12-la-web-se-publica-sola,
// decisión 2 y T2): toda versión del Worker sale primero con el 0 % de las
// visitas, se prueba pidiéndola con el encabezado de Cloudflare, y pasa al 100 %
// o se retira. Después del 100 % se comprueba otra vez, sin el encabezado, y si
// falla vuelve sola a la anterior. Si responde otra versión que la pedida, no
// pasa al 100 % por el encabezado: publica directo y comprueba.
// Todo contra el Wrangler de ensayo (wrangler-de-ensayo.ts).

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { ENCABEZADOS, LIMITES_DEL_REPARTIDOR, repartir, VARIABLES as DEL_WORKER, type EntornoDelRepartidor } from "../../../aplicaciones/repartidor/publico.ts";
import { configuracionDeWrangler, DESPLIEGUE, publicarEnDosPasos, SISTEMA, VARIABLES, type Modo } from "../despliegue.ts";
import { ANTERIOR, WranglerDeEnsayo, type OpcionesDelEnsayo } from "./wrangler-de-ensayo.ts";

const PROYECTO = "abcdefghijklmnopqrst";
const REGION = "xx-ejemplo-9";
const PANEL = "app.coddvisor.test";
const COMUNIDAD = "comunidad.coddvisor.test";
const SECRETO = "z".repeat(43);
const ENTORNO = {
  [VARIABLES.tokenDeCloudflare]: "token-de-cloudflare",
  [VARIABLES.cuentaDeCloudflare]: "cuenta",
  [VARIABLES.tokenDeSupabase]: "token-de-supabase",
  PATH: "/usr/bin",
};

let carpeta = "";
let configuracion = "";
let conLaComunidad = "";
before(async () => {
  carpeta = await mkdtemp(path.join(tmpdir(), "coddvisor-dos-pasos-"));
  configuracion = path.join(carpeta, "wrangler.json");
  conLaComunidad = path.join(carpeta, "wrangler-comunidad.json");
  const base = { sistema: SISTEMA, paginas: path.join(carpeta, "paginas"), proyecto: PROYECTO, region: REGION, panel: `https://${PANEL}` };
  await writeFile(configuracion, JSON.stringify(configuracionDeWrangler(base)));
  await writeFile(conLaComunidad, JSON.stringify(configuracionDeWrangler({ ...base, comunidad: `https://${COMUNIDAD}`, sitio: "https://www.coddvisor.test" })));
});
after(async () => {
  await rm(carpeta, { recursive: true, force: true });
});

function ensayo(opciones: Partial<OpcionesDelEnsayo> = {}): WranglerDeEnsayo {
  return new WranglerDeEnsayo({ worker: DESPLIEGUE.nombre, panel: PANEL, ...opciones });
}

interface Corrida {
  readonly informado: string[];
  readonly tapado: string[];
}

async function publicarCon(w: WranglerDeEnsayo, { modo = "conservar", config = configuracion }: { modo?: Modo; config?: string } = {}): Promise<Corrida> {
  const informado: string[] = [];
  const tapado: string[] = [];
  const corrida = { informado, tapado };
  await publicarEnDosPasos({
    modo, configuracion: config, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO,
    correr: w.correr, generar: () => SECRETO, enmascarar: (v) => { tapado.push(v); }, informar: (m) => { informado.push(m); },
    comprobacion: { pedir: w.pedir, dormir: () => Promise.resolve(), informar: (m) => { informado.push(m); } },
  });
  return corrida;
}

/** Los repartos que estuvieron en línea, como texto: «anterior 100, nueva 0». */
const repartos = (w: WranglerDeEnsayo): string[] => w.despliegues.map((d) => [...d.entries()].map(([v, p]) => `${v === ANTERIOR ? "anterior" : `v${String(w.subidasHastaAhora.indexOf(v) + 1)}`} ${String(p)}`).join(", "));

describe("RNF-DIS-03: publicar en dos pasos", () => {
  it("RNF-DIS-03: una versión buena sale al 0 %, se prueba pidiéndola con el encabezado y pasa al 100 %", async () => {
    const w = ensayo();
    await publicarCon(w);
    const [nueva] = w.subidasHastaAhora;
    assert.ok(nueva);
    assert.deepEqual(repartos(w), ["anterior 100", "anterior 100, v1 0", "v1 100"]);
    // La prueba con el 0 % pidió la versión nueva por su número, y respondió ella.
    assert.ok(w.respondidas.some((r) => r.conEncabezado && r.version === nueva));
    assert.ok(w.respondidas.filter((r) => !r.conEncabezado).every((r) => r.version === ANTERIOR || w.enLinea.get(nueva) === 100), "sin el encabezado, nadie vio la nueva antes del 100 %");
    // El reloj de la comunidad y los dominios se ponen después del 100 %.
    const llamadas = w.llamadas.map((l) => l.argumentos.slice(0, 2).join(" "));
    assert.ok(llamadas.indexOf("triggers deploy") > llamadas.lastIndexOf("versions deploy"));
    for (const l of w.llamadas.filter((x) => x.programa === "/t/wrangler")) {
      assert.ok(l.argumentos.includes("--config") && l.argumentos.includes(configuracion), l.argumentos.join(" "));
      assert.equal(l.entorno[VARIABLES.tokenDeSupabase], undefined, "Wrangler no ve el token de Supabase");
      assert.equal(l.entorno["WRANGLER_SEND_METRICS"], "false");
    }
    assert.ok(!w.llamadas.some((l) => l.programa === "supabase"), "«conservar» no toca Supabase");
  });

  it("RNF-DIS-03: el registro dice que pide la versión con el encabezado solo con el 0 %; después del 100 % no la elige", async () => {
    const w = ensayo();
    const { informado } = await publicarCon(w);
    const [alCero, alCien, ...mas] = informado.filter((m) => m.includes("a que la versión nueva llegue a Cloudflare"));
    assert.ok(alCero && alCien && mas.length === 0, informado.join("\n"));
    assert.ok(alCero.includes(ENCABEZADOS.pedirVersion), alCero);
    assert.ok(!alCien.includes(ENCABEZADOS.pedirVersion), alCien);
    assert.ok(alCien.includes(`se espera que responda la versión ${String(w.subidasHastaAhora[0])}, sin elegirla`), alCien);
  });

  it("RNF-DIS-03: una versión que falla con el 0 % no llega a nadie, y se retira", async () => {
    const w = ensayo({ comportamientos: ["rota"] });
    await assert.rejects(publicarCon(w), /nadie la vio/);
    assert.deepEqual(repartos(w), ["anterior 100", "anterior 100, v1 0", "anterior 100"]);
    assert.ok(w.respondidas.filter((r) => !r.conEncabezado).every((r) => r.version === ANTERIOR), "sin el encabezado respondió siempre la anterior");
    assert.ok(!w.llamadas.some((l) => l.argumentos[0] === "triggers"), "no toca el reloj ni los dominios");
  });

  it("RNF-DIS-03: una que falla después del 100 % vuelve sola a la anterior", async () => {
    const w = ensayo({ comportamientos: ["rotaAlCien"] });
    await assert.rejects(publicarCon(w), /volvió sola/);
    assert.deepEqual(repartos(w), ["anterior 100", "anterior 100, v1 0", "v1 100", "anterior 100"]);
    const vuelta = w.llamadas.find((l) => l.argumentos[0] === "rollback");
    assert.ok(vuelta);
    assert.equal(vuelta.argumentos[1], ANTERIOR, "vuelve a la que estaba antes de esta corrida");
    assert.ok(vuelta.argumentos.includes("-y") && vuelta.argumentos.includes("--message"), "sin preguntas");
  });

  it("RNF-DIS-03: si responde otra versión que la pedida, no pasa al 100 % por el encabezado: publica directo y comprueba", async () => {
    const w = ensayo({ respetaElEncabezado: false });
    const { informado } = await publicarCon(w);
    assert.deepEqual(repartos(w), ["anterior 100", "anterior 100, v1 0", "v1 100"]);
    assert.ok(informado.some((m) => /otra versión/.test(m) && /100 %/.test(m) && /vuelta atrás/.test(m)), informado.join("\n"));
    // Y si la nueva está rota, después del 100 % vuelve sola.
    const rota = ensayo({ respetaElEncabezado: false, comportamientos: ["rota"] });
    await assert.rejects(publicarCon(rota), /volvió sola/);
    assert.deepEqual(repartos(rota), ["anterior 100", "anterior 100, v1 0", "v1 100", "anterior 100"]);
  });

  it("RNF-DIS-03: después del 100 %, la comprobación exige que responda la versión nueva: si sigue respondiendo la anterior, vuelve", async () => {
    // Cloudflare no respeta el encabezado y el reparto nuevo no llega: sin esta
    // exigencia, la comprobación vería la anterior, que anda, y daría por buena la nueva.
    const w = ensayo({ respetaElEncabezado: false, nuncaLlega: true, comportamientos: ["rota"] });
    await assert.rejects(publicarCon(w), /se pidió la[\s\S]*volvió sola/);
    assert.deepEqual(repartos(w), ["anterior 100", "anterior 100, v1 0", "v1 100", "anterior 100"]);
  });

  it("RNF-DIS-03: si no se pueden poner el reloj y los dominios de ninguna forma, vuelve a la anterior", async () => {
    const w = ensayo({ fallan: ["triggers deploy", "deploy"] });
    await assert.rejects(publicarCon(w), /reloj[\s\S]*volvió sola/);
    assert.equal(w.enLinea.get(ANTERIOR), 100);
  });

  it("RNF-DIS-03: una versión que rompe la comunidad no pasa del 0 %, aunque el panel ande", async () => {
    const w = ensayo({ comunidad: COMUNIDAD, comportamientos: ["rompeLaComunidad"] });
    await assert.rejects(publicarCon(w, { config: conLaComunidad }), /comunidad[\s\S]*nadie la vio/);
    assert.deepEqual(repartos(w), ["anterior 100", "anterior 100, v1 0", "anterior 100"]);
    // Con la comunidad sana, pasa.
    const sana = ensayo({ comunidad: COMUNIDAD });
    await publicarCon(sana, { config: conLaComunidad });
    assert.equal(sana.enLinea.get(sana.subidasHastaAhora[0] ?? ""), 100);
  });

  it("RNF-DIS-03: si la comunidad ya fallaba con la versión anterior, no es culpa de la nueva: pasa", async () => {
    const w = ensayo({ comunidad: COMUNIDAD });
    // La anterior rompe la comunidad (por ejemplo, la función no arranca): la nueva, también.
    const pedir = w.pedir;
    const conLaFuncionCaida = (direccion: string, opciones: RequestInit): Promise<Response> =>
      new URL(direccion).hostname === COMUNIDAD ? Promise.resolve(new Response("{}", { status: 503, headers: { "content-type": "application/json" } })) : pedir(direccion, opciones);
    const informado: string[] = [];
    await publicarEnDosPasos({
      modo: "conservar", configuracion: conLaComunidad, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: w.correr, informar: (m) => { informado.push(m); },
      comprobacion: { pedir: conLaFuncionCaida, dormir: () => Promise.resolve(), informar: (m) => { informado.push(m); } },
    });
    assert.equal(w.enLinea.get(w.subidasHastaAhora[0] ?? ""), 100);
  });

  it("RNF-DIS-03: el modo «nuevo» también pasa por el 0 %, y Supabase recibe el secreto recién cuando la versión respondió bien", async () => {
    const w = ensayo();
    const { tapado } = await publicarCon(w, { modo: "nuevo" });
    assert.deepEqual(tapado, [SECRETO]);
    assert.deepEqual(repartos(w), ["anterior 100", "anterior 100, v1 0", "v1 100"]);
    const subir = w.llamadas.find((l) => l.argumentos.slice(0, 2).join(" ") === "versions upload");
    assert.ok(subir);
    assert.deepEqual(JSON.parse(subir.archivos["--secrets-file"] ?? "{}"), { [DEL_WORKER.secreto]: SECRETO });
    const indice = (que: (l: (typeof w.llamadas)[number]) => boolean): number => w.llamadas.findIndex(que);
    const alCero = indice((l) => l.argumentos[0] === "versions" && l.argumentos[1] === "deploy" && l.argumentos.some((a) => a.endsWith("@0%")));
    const supabase = indice((l) => l.programa === "supabase");
    const alCien = indice((l) => l.argumentos[0] === "versions" && l.argumentos[1] === "deploy" && !l.argumentos.some((a) => a.endsWith("@0%")));
    assert.ok(alCero < supabase && supabase < alCien, "0 %, después Supabase, después 100 %");
    const s = w.llamadas[supabase];
    assert.ok(s);
    assert.deepEqual(s.argumentos.slice(0, 4), ["secrets", "set", "--project-ref", PROYECTO]);
    assert.equal(s.archivos["--env-file"], `${DEL_WORKER.secreto}="${SECRETO}"\n`);
    assert.equal(s.entorno[VARIABLES.tokenDeCloudflare], undefined, "la CLI de Supabase no ve el token de Cloudflare");
    for (const l of w.llamadas) assert.ok(!l.argumentos.some((a) => a.includes(SECRETO)), "el secreto nunca va en la línea de órdenes");
    assert.equal(w.secretos.get(w.subidasHastaAhora[0] ?? "")?.[DEL_WORKER.secreto], SECRETO);
  });

  it("RNF-DIS-03: con «nuevo», una versión que falla con el 0 % no toca Supabase: nada cambió", async () => {
    const w = ensayo({ comportamientos: ["rota"] });
    await assert.rejects(publicarCon(w, { modo: "nuevo" }), /nadie la vio/);
    assert.ok(!w.llamadas.some((l) => l.programa === "supabase"));
    assert.deepEqual(repartos(w), ["anterior 100", "anterior 100, v1 0", "anterior 100"]);
  });

  it("RNF-DIS-03: si Supabase no guarda el secreto nuevo, la versión se retira y nada cambió", async () => {
    const w = ensayo({ fallan: ["supabase"] });
    await assert.rejects(publicarCon(w, { modo: "nuevo" }), /nada cambió/);
    assert.deepEqual(repartos(w), ["anterior 100", "anterior 100, v1 0", "anterior 100"]);
  });

  it("RNF-DIS-03: si Wrangler no puede decir qué versión está en línea o no sube la versión, publica directo, como antes", async () => {
    for (const opciones of [{ enLinea: null }, { fallan: ["versions upload"] }] as const) {
      const w = ensayo(opciones);
      const { informado } = await publicarCon(w);
      assert.ok(w.llamadas.some((l) => l.argumentos[0] === "deploy"), JSON.stringify(opciones));
      assert.ok(informado.some((m) => /directo/.test(m)), informado.join("\n"));
    }
  });

  it("RNF-DIS-03: si no se pueden poner el reloj y los dominios, publica directo y comprueba", async () => {
    const w = ensayo({ fallan: ["triggers deploy"] });
    await publicarCon(w);
    const ordenes = w.llamadas.filter((l) => l.programa === "/t/wrangler").map((l) => l.argumentos.slice(0, 2).join(" "));
    assert.ok(ordenes.lastIndexOf("deploy --config") > ordenes.indexOf("triggers deploy"), "el despliegue directo, que pone el reloj y los dominios, va después");
    const [, directa] = w.subidasHastaAhora;
    assert.ok(directa);
    assert.equal(w.enLinea.get(directa), 100, "queda en línea la que dejó el despliegue directo, y es la que se comprobó");
    assert.ok(w.respondidas.some((r) => !r.conEncabezado && r.version === directa), "se comprobó la que quedó, como la recibe cualquiera");
  });

  it("RNF-SEG-02: los archivos del secreto y del número de la versión se borran al terminar, salga bien o mal", async () => {
    for (const comportamientos of [[], ["rota"]] as const) {
      const w = ensayo({ comportamientos });
      await publicarCon(w, { modo: "nuevo" }).catch(() => undefined);
      for (const l of w.llamadas) {
        for (const bandera of ["--secrets-file", "--env-file"]) {
          const i = l.argumentos.indexOf(bandera);
          if (i >= 0) assert.ok(!existsSync(l.argumentos[i + 1] ?? ""), bandera);
        }
        const salida = l.entorno["WRANGLER_OUTPUT_FILE_PATH"];
        if (salida !== undefined) assert.ok(!existsSync(salida));
      }
    }
  });
});

describe("RNF-DIS-03: el Worker dice qué versión respondió", () => {
  const env = (cambios: Record<string, unknown> = {}): EntornoDelRepartidor => ({
    [DEL_WORKER.paginas]: { fetch: () => Promise.resolve(new Response("<!doctype html>", { headers: { "content-type": "text/html" } })) },
    [DEL_WORKER.frenoDeLaApi]: { limit: () => Promise.resolve({ success: true }) },
    [DEL_WORKER.frenoDeBuscar]: { limit: () => Promise.resolve({ success: true }) },
    [DEL_WORKER.funcion]: `https://${PROYECTO}.supabase.co/functions/v1/servicio`,
    [DEL_WORKER.region]: "sa-east-1",
    [DEL_WORKER.secreto]: "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto),
    [DEL_WORKER.panel]: PANEL,
    [DEL_WORKER.version]: { id: "la-version", tag: "", timestamp: "" },
    ...cambios,
  });
  const pedirVersion = { [ENCABEZADOS.pedirVersion]: `${DESPLIEGUE.nombre}="la-version"` };

  it("RNF-DIS-03: solo cuando el pedido trae el encabezado que pide esa misma versión", async () => {
    for (const camino of ["/", "/api/negocios", "/pronto"]) {
      const conEncabezado = await repartir(new Request(`https://${PANEL}${camino}`, { headers: pedirVersion }), env());
      const sinEncabezado = await repartir(new Request(`https://${PANEL}${camino}`), env());
      assert.equal(conEncabezado.headers.get(ENCABEZADOS.version), "la-version", camino);
      assert.equal(sinEncabezado.headers.get(ENCABEZADOS.version), null, camino);
      assert.equal(conEncabezado.status, sinEncabezado.status, "lo demás no cambia");
    }
    // También en una dirección que no atiende, y sin los metadatos de la versión, no dice nada.
    assert.equal((await repartir(new Request("https://otra.coddvisor.test/", { headers: pedirVersion }), env(), { anotar: () => undefined })).headers.get(ENCABEZADOS.version), "la-version");
    assert.equal((await repartir(new Request(`https://${PANEL}/`, { headers: pedirVersion }), env({ [DEL_WORKER.version]: undefined }))).headers.get(ENCABEZADOS.version), null);
    // Si el encabezado pide otra versión, no dice la suya: a quien la pide no le revela nada nuevo.
    const otra = { [ENCABEZADOS.pedirVersion]: `${DESPLIEGUE.nombre}="otra-version"` };
    assert.equal((await repartir(new Request(`https://${PANEL}/`, { headers: otra }), env())).headers.get(ENCABEZADOS.version), null);
  });

  it("la configuración le da al Worker los metadatos de su versión", () => {
    const c = configuracionDeWrangler({ sistema: SISTEMA, paginas: "/t/paginas", proyecto: PROYECTO, region: REGION, panel: `https://${PANEL}` });
    assert.deepEqual(c["version_metadata"], { binding: DEL_WORKER.version });
  });
});
