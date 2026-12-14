// Revisión adversaria de «La web se publica sola», solicitud 1 (T2): la prueba Falló con el commit 8e41ee89, y queda como prueba permanente.
// con el 0 % de la comunidad y la caché del centro de datos.
//
// caches.default es de la zona y del centro de datos, no de una versión del
// Worker: la versión al 100 % y la que se prueba al 0 % leen y escriben las
// mismas llaves (la dirección de la página, sin encabezados). Si alguien pidió
// /espacios en los últimos 60 s en el mismo centro de datos que la máquina de
// GitHub (una persona, un buscador, otra comprobación), la versión nueva responde
// lo que guardó la anterior sin llamar a la función, y conLaVersion le pone su
// número encima. La prueba con el 0 % ve «respondió la nueva, y bien», y una
// versión que rompe la comunidad pasa al 100 %.
//
// Aquí corre el Worker de verdad (repartir) dos veces, una por versión, con una
// sola caché en memoria y una función que acepta solo el secreto de hoy. La
// versión nueva le manda otro (el error que se quiere atrapar: por ejemplo, el
// secreto de gestion en lugar del de la comunidad).
//
// Orden: node --test herramientas/repartidor/pruebas/lo-guardado-entre-versiones.adversaria.test.ts (dentro de sistema/)

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ENCABEZADOS, LIMITES_DEL_REPARTIDOR, repartir, SALIO_DE_LO_GUARDADO, VARIABLES as DEL_WORKER, type EntornoDelRepartidor, type Guardado,
} from "../../../aplicaciones/repartidor/publico.ts";
import { COMPROBACION, comprobarLaVersion, configuracionDeWrangler, SISTEMA } from "../despliegue.ts";

const PROYECTO = "abcdefghijklmnopqrst";
const REGION = "xx-ejemplo-9";
const PANEL = "app.coddvisor.test";
const COMUNIDAD = "comunidad.coddvisor.test";
const ANTERIOR = "0000aaaa-0000-4000-8000-000000000000";
const NUEVA = "0000bbbb-0000-4000-8000-000000000001";
/** El secreto que tiene la función, y el que le manda la versión nueva por error. */
const SECRETO_DE_HOY = "s".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);
const OTRO_SECRETO = "g".repeat(LIMITES_DEL_REPARTIDOR.largoMinimoDelSecreto);

const configuracion = configuracionDeWrangler({
  sistema: SISTEMA, paginas: "/t/paginas", proyecto: PROYECTO, region: REGION, panel: `https://${PANEL}`, comunidad: `https://${COMUNIDAD}`, sitio: "https://www.coddvisor.test",
});

/** Lo que el Worker recibe de Cloudflare en cada versión: lo mismo, salvo su número y el secreto que manda. */
function entornoDe(version: string): EntornoDelRepartidor {
  return {
    [DEL_WORKER.paginas]: {
      fetch: (p: Request): Promise<Response> => Promise.resolve(new URL(p.url).pathname.startsWith("/pronto")
        ? new Response("<!doctype html>", { headers: { "content-type": "text/html; charset=utf-8" } })
        : new Response(null, { status: 404 })),
    },
    [DEL_WORKER.frenoDeLaApi]: { limit: () => Promise.resolve({ success: true }) },
    [DEL_WORKER.frenoDeBuscar]: { limit: () => Promise.resolve({ success: true }) },
    [DEL_WORKER.funcion]: `https://${PROYECTO}.supabase.co/functions/v1/servicio`,
    [DEL_WORKER.region]: "sa-east-1",
    [DEL_WORKER.secreto]: version === NUEVA ? OTRO_SECRETO : SECRETO_DE_HOY,
    [DEL_WORKER.panel]: PANEL,
    [DEL_WORKER.comunidad]: COMUNIDAD,
    [DEL_WORKER.version]: { id: version, tag: "", timestamp: "" },
  };
}

/**
 * Un Cloudflare de ensayo con una sola caché para todas las versiones, como
 * caches.default: la anterior con el 100 %, la nueva con el 0 %, y el encabezado
 * Cloudflare-Workers-Version-Overrides que elige una versión del reparto.
 */
class CloudflareConLoGuardado {
  /** Lo guardado, como datos: cada match arma una respuesta nueva, como la Cache API. */
  readonly guardadas = new Map<string, { readonly status: number; readonly headers: [string, string][]; readonly cuerpo: string }>();
  readonly guardado: Guardado = {
    match: (p) => {
      const g = this.guardadas.get(p.url);
      return Promise.resolve(g === undefined ? undefined : new Response(g.cuerpo, { status: g.status, headers: g.headers }));
    },
    put: async (p, r) => { this.guardadas.set(p.url, { status: r.status, headers: [...r.headers], cuerpo: await r.text() }); },
  };
  readonly reparto = new Map([[ANTERIOR, 100], [NUEVA, 0]]);
  /** Qué versión le pidió algo a la función. */
  readonly aLaFuncion: string[] = [];
  /** Los encabezados de lo que respondió cada pedido a la comunidad que traía el encabezado de la versión nueva. */
  readonly conLaNueva: Headers[] = [];

  /** La función de la comunidad: con el secreto de hoy, la página «La comunidad abre pronto» (404, guardable 60 s); con otro, 403. */
  private funcion(version: string, p: Request): Promise<Response> {
    this.aLaFuncion.push(version);
    if (p.headers.get(ENCABEZADOS.secreto) !== SECRETO_DE_HOY) {
      return Promise.resolve(Response.json({ error: "prohibido" }, { status: 403 }));
    }
    // Supabase reescribe text/html a text/plain; el Worker lo repone por el encabezado del tipo.
    return Promise.resolve(new Response("<!doctype html><title>La comunidad abre pronto</title>", {
      status: 404,
      headers: { "content-type": "text/plain", [ENCABEZADOS.tipo]: "html", "cache-control": "public, max-age=0, s-maxage=60" },
    }));
  }

  readonly pedir = async (direccion: string, opciones: RequestInit): Promise<Response> => {
    const encabezados = new Headers(opciones.headers);
    const pedida = /coddvisor-app="([^"]+)"/.exec(encabezados.get(ENCABEZADOS.pedirVersion) ?? "")?.[1];
    const version = pedida !== undefined && this.reparto.has(pedida) ? pedida : ANTERIOR;
    const r = await repartir(new Request(direccion, { method: opciones.method ?? "GET", headers: encabezados }), entornoDe(version), {
      guardado: this.guardado, pedirALaFuncion: (p) => this.funcion(version, p), anotar: () => undefined,
    });
    if (pedida === NUEVA && new URL(direccion).hostname === COMUNIDAD) this.conLaNueva.push(new Headers(r.headers));
    return r;
  };
}

const sinEsperas = { dormir: (): Promise<void> => Promise.resolve(), informar: (): void => undefined };
const paginaDeLaComunidad = `https://${COMUNIDAD}${COMPROBACION.paginaDeLaComunidad}`;

describe("RNF-DIS-03 (revisión adversaria): la prueba con el 0 % y la caché compartida entre versiones", () => {
  it("control: sin nada guardado, la prueba con el 0 % atrapa a la versión que rompe la comunidad", async () => {
    const cf = new CloudflareConLoGuardado();
    await assert.rejects(
      comprobarLaVersion({ configuracion, version: NUEVA, pedir: cf.pedir, ...sinEsperas }),
      /La comunidad responde como debe con la versión en línea y no con la nueva/,
    );
    assert.ok(cf.aLaFuncion.includes(NUEVA), "la versión nueva llamó a la función, y la función la rechazó");
  });

  it("si alguien leyó /espacios hace menos de 60 s en ese centro de datos, la versión que rompe la comunidad pasa la prueba con el 0 %", async () => {
    const cf = new CloudflareConLoGuardado();
    // 1. Una persona (o un buscador) lee la comunidad: responde la anterior, con el 100 %, y la guarda.
    const visita = await cf.pedir(paginaDeLaComunidad, { method: "GET" });
    assert.equal(visita.status, 404);
    assert.equal(cf.guardadas.size, 1, "la anterior guardó la página");

    // 2. Segundos después, «Publicar» prueba la versión nueva con el 0 %.
    let veredicto = "la rechazó";
    try {
      await comprobarLaVersion({ configuracion, version: NUEVA, pedir: cf.pedir, ...sinEsperas });
      veredicto = "la dejó pasar al 100 %";
    } catch {
      // Lo correcto: la nueva rompe la comunidad.
    }
    const vista = cf.conLaNueva.at(-1);
    assert.equal(
      veredicto, "la rechazó",
      `La prueba con el 0 % ${veredicto}. La respuesta que aceptó dice x-coddvisor-version=${vista?.get(ENCABEZADOS.version) ?? "?"} ` +
      `y ${ENCABEZADOS.guardada}=${vista?.get(ENCABEZADOS.guardada) ?? "?"} (${SALIO_DE_LO_GUARDADO} = salió de lo guardado por la anterior). ` +
      `La versión nueva llamó a la función ${String(cf.aLaFuncion.filter((v) => v === NUEVA).length)} veces: nunca se probó su camino a la función.`,
    );
  });
});
