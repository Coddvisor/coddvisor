// «Comprobar», el paso del flujo después de «Publicar»: el panel tiene que
// responder como el panel en la dirección con que se publicó el Worker, o el
// flujo termina en rojo y dice qué hacer. Con la comunidad, también mira una de
// sus páginas, pero solo avisa. Las pruebas usan el Worker de verdad, con las
// variables que arma el despliegue, detrás de una red de mentira: lo que miran
// es lo que garantiza el código del repartidor, no lo que haría Cloudflare.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  ENCABEZADOS, ESTADO_HACIA_LA_PORTADA, LIMITES_DEL_REPARTIDOR, PORTADA_DEL_PANEL, repartir, TIPOS_DE_LA_COMUNIDAD, VARIABLES as DEL_WORKER,
  type EntornoDelRepartidor,
} from "../../../aplicaciones/repartidor/publico.ts";
import { CAMINOS } from "../../../aplicaciones/servicio/comunidad/paginas.ts";
import {
  COMPROBACION, comprobarLoPublicado, configuracionDeWrangler, direccionesPublicadas, revisarEntrar, revisarLaPaginaDeLaComunidad, revisarLaRaiz, SISTEMA, VARIABLES,
} from "../despliegue.ts";

const PROYECTO = "abcdefghijklmnopqrst";
const REGION = "xx-ejemplo-9";
const PANEL = "app.coddvisor.test";
const COMUNIDAD = "comunidad.coddvisor.test";
const SITIO = "https://www.coddvisor.test";
const HTML = TIPOS_DE_LA_COMUNIDAD.html;

/** Lo que se publica: la configuración de Wrangler que arma el despliegue. */
const publicada = (direcciones: { panel: string; comunidad?: string }): Record<string, unknown> =>
  configuracionDeWrangler({ sistema: SISTEMA, paginas: "/x", proyecto: PROYECTO, region: REGION, sitio: SITIO, ...direcciones });

const sinFreno = { limit: (): Promise<{ success: boolean }> => Promise.resolve({ success: true }) };

/** Lo que responde la función a una página de la comunidad cerrada, como la deja Supabase: su tipo, cambiado a texto, y el nombre del de verdad. */
const comunidadCerrada = (): Promise<Response> =>
  Promise.resolve(new Response("<!doctype html>", { status: 404, headers: { "content-type": "text/plain", [ENCABEZADOS.tipo]: "html", "cache-control": "no-store" } }));

/**
 * Una red de mentira: las direcciones conectadas van al Worker de verdad, con
 * las variables publicadas, archivos fijos que tienen entrar y una función que
 * responde como el servicio; las demás no existen, como un nombre mal escrito.
 */
function red({ configuracion, conectadas, pedidas = [], funcion = comunidadCerrada }: {
  configuracion: Record<string, unknown>; conectadas: readonly string[]; pedidas?: string[]; funcion?: (pedido: Request) => Promise<Response>;
}): (direccion: string, opciones: RequestInit) => Promise<Response> {
  const env: EntornoDelRepartidor = {
    ...(configuracion["vars"] as Record<string, string>),
    [DEL_WORKER.paginas]: {
      fetch: (p: Request): Promise<Response> => Promise.resolve(new URL(p.url).pathname === PORTADA_DEL_PANEL
        ? new Response("<!doctype html>", { headers: { "content-type": HTML } })
        : new Response(null, { status: 404 })),
    },
    [DEL_WORKER.frenoDeLaApi]: sinFreno,
    [DEL_WORKER.frenoDeEntrar]: sinFreno,
    [DEL_WORKER.frenoDeBuscar]: sinFreno,
    [DEL_WORKER.secreto]: "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto),
  };
  return async (direccion, opciones) => {
    pedidas.push(`${String(opciones.redirect)} ${direccion}`);
    const { hostname } = new URL(direccion);
    if (!conectadas.includes(hostname)) throw new TypeError("fetch failed", { cause: new Error(`getaddrinfo ENOTFOUND ${hostname}`) });
    return await repartir(new Request(direccion, opciones), env, { anotar: () => undefined, pedirALaFuncion: funcion });
  };
}

/** Un reloj de mentira: anota cada espera y no espera nada. */
function reloj(): { dormidas: number[]; dormir: (ms: number) => Promise<void> } {
  const dormidas: number[] = [];
  return { dormidas, dormir: (ms) => { dormidas.push(ms); return Promise.resolve(); } };
}

const respuesta = (estado: number, encabezados: Readonly<Record<string, string>> = {}): Response => new Response(null, { status: estado, headers: encabezados });

describe("lo que mira «Comprobar»", () => {
  it("la raíz del panel: lleva con su estado a entrar, escrita la dirección entera o no", () => {
    const origen = `https://${PANEL}`;
    assert.equal(revisarLaRaiz(respuesta(ESTADO_HACIA_LA_PORTADA, { location: PORTADA_DEL_PANEL }), origen), null);
    assert.equal(revisarLaRaiz(respuesta(ESTADO_HACIA_LA_PORTADA, { location: `${origen}${PORTADA_DEL_PANEL}` }), origen), null);
    for (const [nombre, r] of [
      ["el 404 de una dirección que no es la suya", respuesta(404)],
      ["otra redirección", respuesta(302, { location: PORTADA_DEL_PANEL })],
      ["hacia otra parte", respuesta(ESTADO_HACIA_LA_PORTADA, { location: "/inicio/" })],
      ["hacia otro sitio", respuesta(ESTADO_HACIA_LA_PORTADA, { location: `https://otro.ejemplo.test${PORTADA_DEL_PANEL}` })],
      ["una página", respuesta(200)],
      ["el desafío de Cloudflare", respuesta(403)],
    ] as const) {
      assert.match(revisarLaRaiz(r, origen) ?? "", new RegExp(`respondió ${String(r.status)}`), nombre);
    }
  });

  it("la raíz da el 404 del Worker cuando la dirección del panel no es la suya: no pasa", async () => {
    // El Worker publicado atiende el panel en otra dirección (una letra cambiada) y aquí responde que no existe.
    const otra = publicada({ panel: "https://app.coddvisor.tes" });
    const r = await red({ configuracion: otra, conectadas: [PANEL] })(`https://${PANEL}/`, { redirect: "manual" });
    assert.equal(r.status, 404);
    assert.match(revisarLaRaiz(r, `https://${PANEL}`) ?? "", /respondió 404/);
  });

  it("entrar: la página, con 200 y como html, sin redirección", () => {
    const origen = `https://${PANEL}`;
    for (const tipo of [HTML, "text/html", "TEXT/HTML; charset=UTF-8"]) assert.equal(revisarEntrar(respuesta(COMPROBACION.estadoDeEntrar, { "content-type": tipo }), origen), null, tipo);
    for (const r of [respuesta(COMPROBACION.estadoDeEntrar, { "content-type": "application/json" }), respuesta(COMPROBACION.estadoDeEntrar), respuesta(307, { location: PORTADA_DEL_PANEL }), respuesta(404, { "content-type": HTML })]) {
      assert.notEqual(revisarEntrar(r, origen), null, String(r.status));
    }
  });

  it("una página de la comunidad: como html y sin el encabezado del tipo, también cerrada (404); si no, dice qué está mal", () => {
    const direccion = `https://${COMUNIDAD}${CAMINOS.espacios}`;
    assert.equal(revisarLaPaginaDeLaComunidad(respuesta(200, { "content-type": HTML }), direccion), null);
    assert.equal(revisarLaPaginaDeLaComunidad(respuesta(404, { "content-type": HTML }), direccion), null);
    assert.match(revisarLaPaginaDeLaComunidad(respuesta(200, { "content-type": "text/plain" }), direccion) ?? "", /text\/plain/);
    assert.match(revisarLaPaginaDeLaComunidad(respuesta(200, { "content-type": HTML, [ENCABEZADOS.tipo]: "html" }), direccion) ?? "", new RegExp(ENCABEZADOS.tipo));
    assert.match(revisarLaPaginaDeLaComunidad(respuesta(404, { "content-type": "application/json" }), direccion) ?? "", /application\/json/);
  });

  it("las direcciones salen de lo que se publicó; sin la del panel, no hay qué comprobar", () => {
    assert.deepEqual(direccionesPublicadas(publicada({ panel: `https://${PANEL}` })), { panel: PANEL, comunidad: null });
    assert.deepEqual(direccionesPublicadas(publicada({ panel: `https://${PANEL}`, comunidad: `https://${COMUNIDAD}` })), { panel: PANEL, comunidad: COMUNIDAD });
    for (const mala of [null, {}, { vars: {} }, { vars: { [DEL_WORKER.panel]: "" } }, { vars: { [DEL_WORKER.panel]: `https://${PANEL}` } }]) {
      assert.throws(() => direccionesPublicadas(mala), new RegExp(DEL_WORKER.panel), JSON.stringify(mala));
    }
  });
});

describe("«Comprobar» después de publicar", () => {
  it("con lo publicado y su dominio conectado, pasa: espera a que llegue la versión nueva, y pide la raíz y entrar sin seguir la redirección", async () => {
    const configuracion = publicada({ panel: `https://${PANEL}` });
    const pedidas: string[] = [];
    const { dormidas, dormir } = reloj();
    const r = await comprobarLoPublicado({ configuracion, pedir: red({ configuracion, conectadas: [PANEL], pedidas }), dormir, informar: () => undefined });
    assert.deepEqual(r, { avisoDeLaComunidad: null });
    assert.deepEqual(dormidas, [COMPROBACION.esperaAntesDeEmpezarMs]);
    assert.deepEqual(pedidas, [`manual https://${PANEL}/`, `manual https://${PANEL}${PORTADA_DEL_PANEL}`]);
  });

  it(`con ${VARIABLES.origenDelPanel} bien escrito pero equivocado, termina en rojo después de sus intentos, y dice qué hacer`, async () => {
    // Una letra cambiada: el armado la acepta, el Worker atiende el panel en otra
    // dirección, y la de verdad, la única conectada, responde 404 a todo.
    const configuracion = publicada({ panel: "https://app.coddvisor.tes" });
    const pedir = red({ configuracion, conectadas: [PANEL] });
    assert.equal((await pedir(`https://${PANEL}/`, { redirect: "manual" })).status, 404);
    const { dormidas, dormir } = reloj();
    const informado: string[] = [];
    await assert.rejects(comprobarLoPublicado({ configuracion, pedir, dormir, informar: (m) => { informado.push(m); } }), (error: unknown) => {
      const mensaje = error instanceof Error ? error.message : "";
      for (const debe of [VARIABLES.origenDelPanel, "versión anterior", "Security → Events", "paso 6", "ENOTFOUND"]) assert.ok(mensaje.includes(debe), `${debe}: ${mensaje}`);
      return true;
    });
    assert.deepEqual(dormidas, [COMPROBACION.esperaAntesDeEmpezarMs, ...Array.from({ length: COMPROBACION.intentos - 1 }, () => COMPROBACION.esperaEntreIntentosMs)]);
    assert.equal(informado.filter((m) => m.includes("intento")).length, COMPROBACION.intentos);
  });

  it("mientras la versión nueva no llega, vuelve a probar, y pasa cuando el panel responde como el panel", async () => {
    const configuracion = publicada({ panel: `https://${PANEL}` });
    const bien = red({ configuracion, conectadas: [PANEL] });
    let veces = 0;
    const pedir = async (direccion: string, opciones: RequestInit): Promise<Response> => {
      veces += 1;
      // Los dos primeros, la versión anterior, rota: responde que no existe.
      return veces <= 2 ? respuesta(404) : await bien(direccion, opciones);
    };
    const { dormidas, dormir } = reloj();
    assert.deepEqual(await comprobarLoPublicado({ configuracion, pedir, dormir, informar: () => undefined }), { avisoDeLaComunidad: null });
    assert.deepEqual(dormidas, [COMPROBACION.esperaAntesDeEmpezarMs, COMPROBACION.esperaEntreIntentosMs, COMPROBACION.esperaEntreIntentosMs]);
  });

  it("con la comunidad publicada y su página bien (aunque esté cerrada), no avisa", async () => {
    const configuracion = publicada({ panel: `https://${PANEL}`, comunidad: `https://${COMUNIDAD}` });
    const pedidas: string[] = [];
    const r = await comprobarLoPublicado({ configuracion, pedir: red({ configuracion, conectadas: [PANEL, COMUNIDAD], pedidas }), dormir: reloj().dormir, informar: () => undefined });
    assert.deepEqual(r, { avisoDeLaComunidad: null });
    assert.equal(pedidas.at(-1), `manual https://${COMUNIDAD}${COMPROBACION.paginaDeLaComunidad}`);
  });

  it("con la comunidad publicada pero su página mal, o su dirección todavía sin conectar, avisa y no hace fallar el flujo", async () => {
    const configuracion = publicada({ panel: `https://${PANEL}`, comunidad: `https://${COMUNIDAD}` });
    const casos: ReadonlyArray<readonly [string, (direccion: string, opciones: RequestInit) => Promise<Response>]> = [
      ["sin conectar (paso 8.5)", red({ configuracion, conectadas: [PANEL] })],
      ["el servicio no atiende la comunidad (JSON)", red({ configuracion, conectadas: [PANEL, COMUNIDAD], funcion: () => Promise.resolve(Response.json({ error: "no_existe" }, { status: 404 })) })],
      ["como texto, con el encabezado del tipo", async (direccion, opciones) => {
        const delWorker = red({ configuracion, conectadas: [PANEL, COMUNIDAD] });
        return new URL(direccion).hostname === COMUNIDAD ? respuesta(200, { "content-type": "text/plain", [ENCABEZADOS.tipo]: "html" }) : await delWorker(direccion, opciones);
      }],
    ];
    for (const [nombre, pedir] of casos) {
      const r = await comprobarLoPublicado({ configuracion, pedir, dormir: reloj().dormir, informar: () => undefined });
      assert.ok(r.avisoDeLaComunidad !== null, nombre);
      assert.ok(r.avisoDeLaComunidad.includes("8.6"), `${nombre}: ${r.avisoDeLaComunidad}`);
    }
  });

  it("la guía dice los mismos tiempos, con la cuenta de lo más que tarda el panel en terminar en rojo", () => {
    const guia = readFileSync(path.join(SISTEMA, "herramientas/repartidor/LEEME.md"), "utf8").replace(/\s+/g, " ");
    const segundos = (ms: number): number => ms / 1000;
    const { esperaAntesDeEmpezarMs, intentos, esperaEntreIntentosMs, esperaPorRespuestaMs } = COMPROBACION;
    const pedidosPorIntento = 2;
    const entreIntentos = (intentos - 1) * segundos(esperaEntreIntentosMs);
    const enPedidos = intentos * pedidosPorIntento * segundos(esperaPorRespuestaMs);
    const total = segundos(esperaAntesDeEmpezarMs) + entreIntentos + enPedidos;
    for (const frase of [
      `Primero espera ${String(segundos(esperaAntesDeEmpezarMs))} segundos`,
      `prueba hasta ${String(intentos)} veces, con ${String(segundos(esperaEntreIntentosMs))} segundos entre una y otra`,
      `tarda como mucho ${String(total)} segundos en terminar en rojo: ${String(segundos(esperaAntesDeEmpezarMs))} de espera, ${String(entreIntentos)} entre los ${String(intentos)} intentos`,
      `hasta ${String(enPedidos)} en los pedidos (${String(pedidosPorIntento)} por intento, de hasta ${String(segundos(esperaPorRespuestaMs))} segundos cada uno)`,
    ]) {
      assert.ok(guia.includes(frase), frase);
    }
  });

  it("lo más que puede tardar cabe en la mitad del tope del trabajo del flujo: el resto es para instalar, armar y publicar", () => {
    const { esperaAntesDeEmpezarMs, intentos, esperaEntreIntentosMs, esperaPorRespuestaMs } = COMPROBACION;
    // El panel y la comunidad, cada uno con todos sus intentos; dos pedidos por intento al panel y uno a la comunidad, cada uno hasta su tope.
    const peorMs = esperaAntesDeEmpezarMs + 2 * (intentos - 1) * esperaEntreIntentosMs + intentos * 3 * esperaPorRespuestaMs;
    const flujo = readFileSync(path.join(SISTEMA, "../.github/workflows/desplegar-repartidor.yml"), "utf8");
    const tope = Number(/\n {2}desplegar:\n[\s\S]*?\n {4}timeout-minutes: (\d+)\n/.exec(flujo)?.[1] ?? "0");
    const MINUTO_MS = 60_000;
    assert.ok(tope > 0, "el trabajo que publica tiene su tope");
    assert.ok(peorMs <= (tope * MINUTO_MS) / 2, `${String(peorMs)} ms con un tope de ${String(tope)} minutos`);
  });
});
