// Revisión adversaria de «La web se publica sola», solicitud 1 (T2). Falló con el commit 8e41ee89, y queda como prueba permanente.
//
// El flujo «Desplegar el repartidor» sigue diciendo, en el paso «Comprobar»:
// «Antes de publicar no se comprueba nada, a propósito: si el panel ya estuviera
// caído por otra causa, esa comprobación impediría publicar el arreglo.» Con los
// dos pasos, la prueba con el 0 % es justo eso: una comprobación antes de que la
// versión nueva le llegue a nadie. Para la comunidad, la solicitud ya separa «la
// nueva la rompió» de «ya fallaba con la anterior»; para el panel no. Si el panel
// falla por una causa de afuera, igual con la versión en línea (Cloudflare le
// pide a la máquina de GitHub que pruebe que es una persona, el caso que la guía
// ya nombra), ninguna versión pasa del 0 %, tampoco el arreglo.

import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { configuracionDeWrangler, DESPLIEGUE, publicarEnDosPasos, SISTEMA, VARIABLES } from "../despliegue.ts";
import { WranglerDeEnsayo } from "./wrangler-de-ensayo.ts";

const PROYECTO = "abcdefghijklmnopqrst";
const PANEL = "app.coddvisor.test";
const ENTORNO = {
  [VARIABLES.tokenDeCloudflare]: "token-de-cloudflare",
  [VARIABLES.cuentaDeCloudflare]: "cuenta",
  PATH: "/usr/bin",
};

let carpeta = "";
let configuracion = "";
before(async () => {
  carpeta = await mkdtemp(path.join(tmpdir(), "coddvisor-dos-pasos-adversaria-"));
  configuracion = path.join(carpeta, "wrangler.json");
  await writeFile(configuracion, JSON.stringify(configuracionDeWrangler({ sistema: SISTEMA, paginas: path.join(carpeta, "paginas"), proyecto: PROYECTO, region: "xx-ejemplo-9", panel: `https://${PANEL}` })));
});
after(async () => {
  await rm(carpeta, { recursive: true, force: true });
});

describe("RNF-DIS-03 (revisión adversaria): el 0 % no frena un arreglo por una falla que no es de la versión", () => {
  it("RNF-DIS-03: si el panel falla igual con la versión en línea (una causa de afuera), la versión nueva no se retira con el 0 %", async () => {
    const w = new WranglerDeEnsayo({ worker: DESPLIEGUE.nombre, panel: PANEL });
    // Cloudflare corta antes del Worker, a cualquier versión: la anterior y la nueva responden igual.
    const conElDesafio = (direccion: string, opciones: RequestInit): Promise<Response> =>
      new URL(direccion).hostname === PANEL
        ? Promise.resolve(new Response("<!doctype html>", { status: 403, headers: { "content-type": "text/html", "cf-mitigated": "challenge" } }))
        : w.pedir(direccion, opciones);
    const informado: string[] = [];
    const resultado = await publicarEnDosPasos({
      modo: "conservar", configuracion, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: w.correr,
      informar: (m) => { informado.push(m); },
      comprobacion: { pedir: conElDesafio, dormir: () => Promise.resolve(), informar: (m) => { informado.push(m); } },
    }).then(() => null, (error: unknown) => (error instanceof Error ? error.message : String(error)));
    const [nueva = ""] = w.subidasHastaAhora;
    const llegoAlCien = w.despliegues.some((d) => d.get(nueva) === 100);
    assert.ok(
      llegoAlCien,
      `La versión nueva no pasó del 0 % por una falla que la anterior también tiene: ${String(resultado)}`,
    );
  });

  it("RNF-DIS-03: si la prueba con el 0 % ve un 403, el error dice qué hacer, como lo dice «Comprobar» (mirar si Cloudflare le pidió a la máquina que pruebe que es una persona)", async () => {
    const w = new WranglerDeEnsayo({ worker: DESPLIEGUE.nombre, panel: PANEL });
    const conElDesafio = (direccion: string, opciones: RequestInit): Promise<Response> =>
      new URL(direccion).hostname === PANEL
        ? Promise.resolve(new Response("<!doctype html>", { status: 403, headers: { "content-type": "text/html", "cf-mitigated": "challenge" } }))
        : w.pedir(direccion, opciones);
    await assert.rejects(
      publicarEnDosPasos({
        modo: "conservar", configuracion, wrangler: "/t/wrangler", proyecto: PROYECTO, entorno: ENTORNO, correr: w.correr, informar: () => undefined,
        comprobacion: { pedir: conElDesafio, dormir: () => Promise.resolve(), informar: () => undefined },
      }),
      (error: Error) => {
        assert.match(error.message, /Security → Events|pruebe que es una persona/, error.message);
        return true;
      },
    );
  });
});
