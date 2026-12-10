// RNF-SEG-02: las pruebas del motor leen su registro sin depender de cuándo
// llega. El motor escribe su registro mientras atiende el pedido, y ese texto
// viaja por Docker y Testcontainers, un camino distinto al de la respuesta:
// casi siempre llega antes, pero nada lo garantiza. Con la máquina ocupada,
// arranque-sin-llave.test.ts leyó el registro una sola vez, apenas llegó la
// respuesta, y lo encontró vacío, aunque el motor sí había escrito cuál llave
// faltaba (falló una vez dentro de pnpm verificar, el 9-dic-2026).
import { describe, expect, it } from "vitest";
import { esperarEnElRegistro } from "./motor.ts";

/** Un registro que llega tarde, como el de un contenedor con Docker ocupado. */
function registroQueLlegaA(ms: number, texto: string) {
  let lineas = "";
  setTimeout(() => {
    lineas = texto;
  }, ms);
  return () => lineas;
}

describe("esperar en el registro del motor", () => {
  it("RNF-SEG-02: un registro que llega después de la respuesta: leerlo una vez lo ve vacío; esperarlo lo ve", async () => {
    const leer = registroQueLlegaA(200, "la función no arrancó: falta REPARTIDOR_SECRETO\n");
    expect(leer()).toBe("");
    expect(await esperarEnElRegistro(leer, "REPARTIDOR_SECRETO")).toContain("REPARTIDOR_SECRETO");
  });

  it("RNF-SEG-02: acepta una expresión regular", async () => {
    const leer = registroQueLlegaA(50, "SERVER_ERROR en Better Auth\n");
    expect(await esperarEnElRegistro(leer, /Better Auth|SERVER_ERROR/)).toMatch(/Better Auth/);
  });

  it("RNF-SEG-02: al llegar al tope devuelve lo que haya, para que la prueba falle diciendo qué vio", async () => {
    const inicio = Date.now();
    expect(await esperarEnElRegistro(() => "", "REPARTIDOR_SECRETO", 300)).toBe("");
    expect(Date.now() - inicio).toBeGreaterThanOrEqual(300);
    expect(Date.now() - inicio).toBeLessThan(2_000);
  });
});
