// Revisión adversaria de «Publicar en dos pasos» (T2 de la-web-se-publica-sola):
// estados que no deberían existir al terminar una publicación. Cada prueba
// falló con el commit 8e41ee89, y queda como prueba permanente. Usa el Wrangler de ensayo de la
// solicitud (wrangler-de-ensayo.ts) y, donde hace falta, el Worker de verdad
// (repartir) detrás de un Cloudflare de ensayo.

import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { ENCABEZADOS, LIMITES_DEL_REPARTIDOR, repartir, VARIABLES as DEL_WORKER, type EntornoDelRepartidor } from "../../../aplicaciones/repartidor/publico.ts";
import { COMPROBACION, configuracionDeWrangler, DESPLIEGUE, publicarEnDosPasos, SISTEMA, VARIABLES, type Modo } from "../despliegue.ts";
import { ANTERIOR, WranglerDeEnsayo, type OpcionesDelEnsayo } from "./wrangler-de-ensayo.ts";

const PROYECTO = "abcdefghijklmnopqrst";
const NUEVO = "nuevanuevanuevanueva";
const SITIO = "sitiositiositiositio";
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
let encendida = "";
let varsApagada: Record<string, string> = {};
let varsEncendida: Record<string, string> = {};
before(async () => {
  carpeta = await mkdtemp(path.join(tmpdir(), "coddvisor-dos-pasos-adv-"));
  configuracion = path.join(carpeta, "wrangler.json");
  conLaComunidad = path.join(carpeta, "wrangler-comunidad.json");
  encendida = path.join(carpeta, "wrangler-encendida.json");
  const base = { sistema: SISTEMA, paginas: path.join(carpeta, "paginas"), proyecto: PROYECTO, region: REGION, panel: `https://${PANEL}` };
  const apagadaC = configuracionDeWrangler(base);
  const encendidaC = configuracionDeWrangler({ ...base, gestion: { direccion: `https://${NUEVO}.supabase.co/functions/v1/gestion`, region: REGION }, proyectoDelSitio: () => SITIO });
  varsApagada = apagadaC["vars"] as Record<string, string>;
  varsEncendida = encendidaC["vars"] as Record<string, string>;
  await writeFile(configuracion, JSON.stringify(apagadaC));
  await writeFile(encendida, JSON.stringify(encendidaC));
  await writeFile(conLaComunidad, JSON.stringify(configuracionDeWrangler({ ...base, comunidad: `https://${COMUNIDAD}`, sitio: "https://www.coddvisor.test" })));
});
after(async () => {
  await rm(carpeta, { recursive: true, force: true });
});

function ensayo(opciones: Partial<OpcionesDelEnsayo> = {}): WranglerDeEnsayo {
  return new WranglerDeEnsayo({ worker: DESPLIEGUE.nombre, panel: PANEL, ...opciones });
}

type Pedir = (direccion: string, opciones: RequestInit) => Promise<Response>;

async function publicarCon(w: WranglerDeEnsayo, { modo = "conservar", config = configuracion, pedir = w.pedir }: { modo?: Modo; config?: string; pedir?: Pedir } = {}): Promise<{ informado: string[]; error: unknown }> {
  const informado: string[] = [];
  let error: unknown = null;
  try {
    await publicarEnDosPasos({
      modo, configuracion: config, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO,
      correr: w.correr, generar: () => SECRETO, enmascarar: () => undefined, informar: (m) => { informado.push(m); },
      comprobacion: { pedir, dormir: () => Promise.resolve(), informar: (m) => { informado.push(m); } },
    });
  } catch (e) {
    error = e;
  }
  return { informado, error };
}

const alCien = (w: WranglerDeEnsayo): string => [...w.enLinea.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
const nombre = (w: WranglerDeEnsayo, v: string): string => (v === ANTERIOR ? "anterior" : `v${String(w.subidasHastaAhora.indexOf(v) + 1)}`);
const repartos = (w: WranglerDeEnsayo): string[] => w.despliegues.map((d) => [...d.entries()].map(([v, p]) => `${nombre(w, v)} ${String(p)}`).join(", "));
const como = (r: { error: unknown }): string => (r.error === null ? "la publicación terminó en verde" : `la publicación dijo: ${r.error instanceof Error ? r.error.message : String(r.error)}`);

describe("RNF-DIS-03 (revisión adversaria): publicar en dos pasos", () => {
  it("con la web encendida antes de tiempo y un tropiezo de Wrangler al subir la versión, la web a medio hacer queda al 100 % sin comprobar ni volver", async () => {
    // Un Cloudflare de ensayo que corre el Worker de verdad con las variables de
    // cada versión: la anterior, apagada; las nuevas, con el interruptor encendido.
    // Entre los archivos fijos no está la web (/web/ llega con T10).
    const archivos = { fetch: (p: Request): Promise<Response> => Promise.resolve(new URL(p.url).pathname === "/pronto/" ? new Response("<!doctype html>", { headers: { "content-type": "text/html; charset=utf-8" } }) : new Response(null, { status: 404 })) };
    const conElWorker = (w: WranglerDeEnsayo): Pedir => (direccion, opciones) => {
      const encabezado = new Headers(opciones.headers).get(ENCABEZADOS.pedirVersion);
      const pedida = encabezado === null ? null : /="([^"]+)"/.exec(encabezado)?.[1] ?? null;
      const version = pedida !== null && w.enLinea.has(pedida) ? pedida : alCien(w);
      const env = {
        ...(version === ANTERIOR ? varsApagada : varsEncendida),
        [DEL_WORKER.paginas]: archivos,
        [DEL_WORKER.frenoDeLaApi]: { limit: () => Promise.resolve({ success: true }) },
        [DEL_WORKER.frenoDeBuscar]: { limit: () => Promise.resolve({ success: true }) },
        [DEL_WORKER.secreto]: "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto),
        ...(version === ANTERIOR ? {} : { [DEL_WORKER.version]: { id: version, tag: "", timestamp: "" } }),
      } as unknown as EntornoDelRepartidor;
      return repartir(new Request(direccion, { method: opciones.method ?? "GET", headers: new Headers(opciones.headers) }), env, {
        anotar: () => undefined, pedirALaFuncion: () => Promise.resolve(Response.json({ code: "NOT_FOUND" }, { status: 404 })),
      });
    };

    // Sin tropiezos, los dos pasos la frenan con el 0 %, como dice la guía («La web nueva»).
    const sana = ensayo();
    const frenada = await publicarCon(sana, { config: encendida, pedir: conElWorker(sana) });
    assert.match(String(frenada.error), /nadie la vio/);
    assert.equal(sana.enLinea.get(ANTERIOR), 100);

    // Con «versions upload» que falla una vez (un 5xx de la API de Cloudflare, o
    // --secrets-file que esta orden no acepta), publica directo y no comprueba nada.
    const w = ensayo({ fallan: ["versions upload"] });
    const r = await publicarCon(w, { config: encendida, pedir: conElWorker(w) });
    const raiz = await conElWorker(w)(`https://${PANEL}/`, { method: "GET" });
    assert.equal(
      w.enLinea.get(ANTERIOR), 100,
      `quedó al 100 % ${nombre(w, alCien(w))}, la versión con la web encendida, y la raíz del panel responde ${String(raiz.status)} a todos. ${como(r)}. Repartos: ${repartos(w).join(" | ")}`,
    );
  });

  it("si Wrangler no pone la versión con el 0 %, publica directo una versión rota y no vuelve atrás, aunque sabe cuál era la anterior", async () => {
    const w = ensayo({ fallan: ["versions deploy"], comportamientos: ["rota", "rota"] });
    const r = await publicarCon(w);
    const raiz = await w.pedir(`https://${PANEL}/`, { method: "GET" });
    assert.equal(w.enLinea.get(ANTERIOR), 100, `quedó al 100 % ${nombre(w, alCien(w))}, rota (la raíz responde ${String(raiz.status)}). ${como(r)}. Repartos: ${repartos(w).join(" | ")}`);
  });

  it("si Cloudflare no respeta el encabezado, una versión que rompe la comunidad llega al 100 % y se queda", async () => {
    const w = ensayo({ comunidad: COMUNIDAD, respetaElEncabezado: false, comportamientos: ["rompeLaComunidad"] });
    const r = await publicarCon(w, { config: conLaComunidad });
    const pagina = await w.pedir(`https://${COMUNIDAD}${COMPROBACION.paginaDeLaComunidad}`, { method: "GET" });
    assert.equal(w.enLinea.get(ANTERIOR), 100, `quedó al 100 % ${nombre(w, alCien(w))}, y la comunidad responde ${String(pagina.status)}. ${como(r)}. Repartos: ${repartos(w).join(" | ")}`);
  });

  it("con «nuevo», una versión que rompe la comunidad llega al 100 % y se queda: la comunidad no se prueba ni con el 0 % ni después", async () => {
    const w = ensayo({ comunidad: COMUNIDAD, comportamientos: ["rompeLaComunidad"] });
    const r = await publicarCon(w, { modo: "nuevo", config: conLaComunidad });
    const pagina = await w.pedir(`https://${COMUNIDAD}${COMPROBACION.paginaDeLaComunidad}`, { method: "GET" });
    assert.equal(w.enLinea.get(ANTERIOR), 100, `quedó al 100 % ${nombre(w, alCien(w))}, y la comunidad responde ${String(pagina.status)}. ${como(r)}. Repartos: ${repartos(w).join(" | ")}`);
  });

  it("con «nuevo» y otra versión que la pedida, Supabase recibe el secreto de una versión que nunca respondió bien; al volver, la comunidad queda en 403", async () => {
    const w = ensayo({ respetaElEncabezado: false, comportamientos: ["rota"] });
    const r = await publicarCon(w, { modo: "nuevo" });
    const enLinea = alCien(w);
    const supabase = w.llamadas.some((l) => l.programa === "supabase");
    const secretoEnLinea = w.secretos.get(enLinea)?.[DEL_WORKER.secreto];
    assert.ok(
      !supabase || secretoEnLinea === SECRETO,
      `Supabase tiene el secreto nuevo y la versión en línea (${nombre(w, enLinea)}) ${secretoEnLinea === undefined ? "el viejo" : "otro"}: la comunidad responde 403. ` +
      `La versión nueva no respondió bien en ningún momento antes de que Supabase lo recibiera. ${como(r)}. Repartos: ${repartos(w).join(" | ")}`,
    );
  });

  it("una versión que respondió mal con el 0 % pasa al 100 % si el último intento lo respondió otra versión", async () => {
    // Cloudflare tarda en llevar el reparto a cada centro de datos
    // (COMPROBACION.esperaAntesDeEmpezarMs): un pedido puede caer en uno al que
    // el 0 % no llegó, y ahí responde la del 100 %. La versión nueva responde bien
    // la raíz y mal /api; en el último intento, la raíz la respondió la anterior.
    const w = ensayo();
    let raicesConEncabezado = 0;
    let malasConLaNueva = 0;
    const pedir: Pedir = (direccion, opciones) => {
      const url = new URL(direccion);
      const encabezados = new Headers(opciones.headers);
      const conEncabezado = encabezados.has(ENCABEZADOS.pedirVersion);
      const nueva = w.subidasHastaAhora[0];
      if (conEncabezado && url.pathname === "/") {
        raicesConEncabezado += 1;
        if (raicesConEncabezado === COMPROBACION.intentos) {
          encabezados.delete(ENCABEZADOS.pedirVersion);
          return w.pedir(direccion, { ...opciones, headers: encabezados });
        }
      }
      if (url.pathname.startsWith("/api/") && nueva !== undefined && (conEncabezado || w.enLinea.get(nueva) === 100)) {
        if (conEncabezado) malasConLaNueva += 1;
        return Promise.resolve(new Response("rota", { status: 500, headers: { "content-type": "text/plain" } }));
      }
      return w.pedir(direccion, opciones);
    };
    const r = await publicarCon(w, { pedir });
    const nueva = w.subidasHastaAhora[0] ?? "";
    assert.ok(malasConLaNueva > 0, "la versión nueva respondió mal con el 0 %");
    assert.ok(
      !w.despliegues.some((d) => d.get(nueva) === 100),
      `respondió mal ${String(malasConLaNueva)} veces con el 0 % y aun así pasó al 100 % (todos la vieron hasta volver). ${como(r)}. Repartos: ${repartos(w).join(" | ")}`,
    );
  });

  it("si «triggers deploy» falla, el registro dice que quedó publicada una versión que no es la que está en línea", async () => {
    const w = ensayo({ fallan: ["triggers deploy"] });
    const { informado } = await publicarCon(w);
    const listo = informado.at(-1) ?? "";
    const enLinea = alCien(w);
    assert.ok(listo.includes(enLinea), `en línea quedó ${nombre(w, enLinea)} (${enLinea}), que nunca pasó por el 0 %, y el registro dice: «${listo}». Repartos: ${repartos(w).join(" | ")}`);
  });

  it("con «nuevo», si la vuelta atrás falla, el error dice que la comunidad responde 403, aunque el Worker y Supabase comparten el secreto nuevo", async () => {
    const w = ensayo({ comportamientos: ["rotaSinElEncabezado"], fallan: ["rollback"] });
    const r = await publicarCon(w, { modo: "nuevo" });
    const mensaje = r.error instanceof Error ? r.error.message : "";
    const enLinea = alCien(w);
    const comparten = w.secretos.get(enLinea)?.[DEL_WORKER.secreto] === SECRETO && w.llamadas.some((l) => l.programa === "supabase");
    assert.ok(comparten, "precondición: la versión en línea y Supabase tienen el mismo secreto");
    assert.ok(!/403/.test(mensaje), `en línea sigue ${nombre(w, enLinea)}, con el secreto que tiene Supabase, y el error dice: «${mensaje}»`);
  });

  it("si la versión falla con el 0 % y no se puede retirar, el error dice a la vez «se retiró» y «no se pudo retirar»", async () => {
    // Wrangler pone el 0 % y falla al retirar (el segundo «versions deploy»).
    const w = ensayo({ comportamientos: ["rota"] });
    let deploys = 0;
    const correr: typeof w.correr = (programa, argumentos, entorno, opciones) => {
      if (argumentos[0] === "versions" && argumentos[1] === "deploy") {
        deploys += 1;
        if (deploys === 2) return { status: 1, stderr: "falló versions deploy" };
      }
      return w.correr(programa, argumentos, entorno, opciones);
    };
    let mensaje = "";
    await publicarEnDosPasos({
      modo: "conservar", configuracion, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr, informar: () => undefined,
      comprobacion: { pedir: w.pedir, dormir: () => Promise.resolve(), informar: () => undefined },
    }).catch((e: unknown) => { mensaje = e instanceof Error ? e.message : String(e); });
    assert.equal(w.enLinea.get(w.subidasHastaAhora[0] ?? ""), 0, "precondición: la versión rota sigue en línea con el 0 %");
    assert.ok(!/se retiró/.test(mensaje), `sigue en línea con el 0 % y el error dice: «${mensaje}»`);
  });
});
