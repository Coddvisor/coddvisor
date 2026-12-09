// RNF-SEG-01, R9 T3: lo que hace el arranque del motor con cada pedido, sin el
// motor. Quita el nombre de la función del camino y lo pone en el origen de
// Talento, como lo ven las pruebas en Node; de un fallo sin atender anota solo
// el nombre, nunca el mensaje, que puede traer la consulta con sus datos.
import { describe, expect, it } from "vitest";
import { comoLoVeLaApp, noCaerPorUnFallo, resumenDelFallo } from "../src/edge/servir.ts";

const ORIGEN = "https://talento.coddvisor.test";

describe("el arranque del motor", () => {
  it("RNF-SEG-01: quita el nombre de la función y lleva el pedido al origen de Talento", async () => {
    const pedido = new Request("http://motor.interno/talento/api/cuenta?x=1", {
      method: "POST",
      headers: { origin: ORIGEN, cookie: "a=b" },
      body: '{"hola":1}',
    });
    const visto = comoLoVeLaApp(pedido, ORIGEN);
    expect(visto.url).toBe(`${ORIGEN}/api/cuenta?x=1`);
    expect(visto.method).toBe("POST");
    expect(visto.headers.get("cookie")).toBe("a=b");
    expect(await visto.text()).toBe('{"hola":1}');
  });

  it("RNF-SEG-01: solo quita el nombre entero de la función", () => {
    expect(comoLoVeLaApp(new Request("http://m/talento"), ORIGEN).url).toBe(`${ORIGEN}/`);
    expect(comoLoVeLaApp(new Request("http://m/talentos/api"), ORIGEN).url).toBe(
      `${ORIGEN}/talentos/api`,
    );
    expect(comoLoVeLaApp(new Request("http://m/api/salud"), ORIGEN).url).toBe(
      `${ORIGEN}/api/salud`,
    );
  });

  it("RNF-SEG-01: de un fallo sin atender anota el nombre y el código, nunca el mensaje", () => {
    const fallo = Object.assign(new Error("insert into control.cuenta ... persona@example.com"), {
      code: "ECONNRESET",
    });
    expect(resumenDelFallo(fallo)).toBe("Error ECONNRESET");
    expect(resumenDelFallo(new TypeError("dato privado"))).toBe("TypeError");
    expect(resumenDelFallo("texto suelto")).toBe("string");
    const anotados: unknown[] = [];
    const oyentes = new Map<
      string,
      (e: { reason?: unknown; error?: unknown; preventDefault(): void }) => void
    >();
    noCaerPorUnFallo({ addEventListener: (t, f) => oyentes.set(t, f) }, (e) => anotados.push(e));
    let evitado = 0;
    oyentes.get("unhandledrejection")?.({ reason: fallo, preventDefault: () => evitado++ });
    oyentes.get("error")?.({ error: fallo, preventDefault: () => evitado++ });
    expect(evitado).toBe(2);
    expect(anotados).toEqual([fallo, fallo]);
  });
});
