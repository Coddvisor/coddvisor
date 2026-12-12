// Revisión adversaria de «La web se publica sola», solicitud 1 (T2). Falló con el commit 8e41ee89, y queda como prueba permanente.
//
// Si Cloudflare le pide a la máquina de GitHub que pruebe que es una persona, el
// panel responde 403 a cualquier versión. La versión nueva se retira con el 0 %,
// como dice la decisión 2 del plan («si no, se retira»), pero el error tiene que
// decir qué hacer, como lo dice «Comprobar»: mirar en Security → Events. (El
// revisor proponía además dejarla pasar si la anterior falla igual; el
// verificador lo descartó porque contradice la decisión 2, y queda como
// pregunta para quien aprueba.)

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

describe("RNF-DIS-03 (revisión adversaria): con el 0 %, un 403 dice qué hacer", () => {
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
