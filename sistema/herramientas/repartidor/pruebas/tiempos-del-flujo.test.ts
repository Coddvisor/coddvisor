// El tope del trabajo que publica el repartidor alcanza para sus comprobaciones
// (revisión adversaria de la solicitud 1 de «La web se publica sola», T2). Con
// los dos pasos, el mismo trabajo comprueba el panel varias veces: cómo andaba
// la versión en línea, con el 0 % (dos rondas si responde otra versión), con el
// 100 % y en el paso «Comprobar», cada una con la comunidad. La regla de la
// prueba de «Comprobar» (comprobar.test.ts) sigue igual: lo más que tardan cabe
// en la mitad del tope; el resto es para instalar, armar y publicar.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { peorDeLasComprobacionesMs, SISTEMA } from "../despliegue.ts";

const MINUTO_MS = 60_000;

describe("RNF-DIS-03: el tope del trabajo que publica alcanza para los dos pasos", () => {
  const flujo = readFileSync(path.join(SISTEMA, "../.github/workflows/desplegar-repartidor.yml"), "utf8");
  const tope = Number(/\n {2}desplegar:\n[\s\S]*?\n {4}timeout-minutes: (\d+)\n/.exec(flujo)?.[1] ?? "0");

  it("RNF-DIS-03: lo más que tardan las comprobaciones cabe en la mitad del tope del trabajo", () => {
    assert.ok(tope > 0, "el trabajo que publica tiene su tope");
    assert.ok(peorDeLasComprobacionesMs() <= (tope * MINUTO_MS) / 2, `${String(peorDeLasComprobacionesMs() / 1000)} s de comprobaciones con un tope de ${String(tope)} minutos`);
  });

  it("RNF-DIS-03: la guía dice el mismo tope y cuánto pueden tardar las comprobaciones", () => {
    const guia = readFileSync(path.join(SISTEMA, "herramientas/repartidor/LEEME.md"), "utf8").replace(/\s+/g, " ");
    assert.ok(guia.includes(`el tope del trabajo es de ${String(tope)} minutos`), "el tope");
    assert.ok(guia.includes(`hasta ${String(Math.ceil(peorDeLasComprobacionesMs() / MINUTO_MS))} minutos`), "lo que tardan");
  });
});
