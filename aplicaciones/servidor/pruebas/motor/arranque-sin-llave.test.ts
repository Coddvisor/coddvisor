// RNF-SEG-02, en la imagen del motor: sin una llave, la función no arranca y
// el registro dice cuál. Lo encontró la revisión adversaria de R9: el arranque
// registraba el oyente de los fallos sin atender antes de leer el entorno, y
// ese oyente se tragaba el error del arranque. La copia quedaba viva sin
// atender: cada pedido esperaba hasta el tope de la copia (150 s en el plan
// gratis) y el registro decía solo «fallo sin atender: Error». El orden vive
// en arrancarEnElMotor (src/edge/servir.ts), el mismo para el arranque de
// verdad y el de prueba.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { Network, type StartedNetwork } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba, ORIGEN } from "../apoyo.ts";
import { entornoDelMotor, levantarMotor, type Motor } from "./motor.ts";

let red: StartedNetwork;
let google: GoogleFalso;
let motor: Motor;

beforeAll(async () => {
  red = await new Network().start();
  google = await iniciarGoogleFalso();
  const env = entornoDelMotor(entornoDePrueba(), google);
  delete env.REPARTIDOR_SECRETO;
  motor = await levantarMotor({ red, google, entorno: env });
}, 300_000);

afterAll(async () => {
  await motor?.detener();
  await google?.cerrar();
  await red?.stop();
});

describe("el arranque del motor sin el secreto", () => {
  it("RNF-SEG-02: sin REPARTIDOR_SECRETO la copia no queda de pie: responde enseguida que no arrancó y el registro dice cuál llave", async () => {
    const inicio = Date.now();
    let respondio = false;
    let estado = 0;
    try {
      const r = await motor.directo(`${ORIGEN}/api/salud`, {
        signal: AbortSignal.timeout(15_000),
      });
      await r.text();
      respondio = true;
      estado = r.status;
    } catch {
      // Sin respuesta en 15 s: la copia quedó viva sin atender.
    }
    expect(
      respondio,
      `sin respuesta a los ${Date.now() - inicio} ms; registro: ${motor.registro()}`,
    ).toBe(true);
    expect(estado).toBeGreaterThanOrEqual(500);
    // El registro llega por otro camino que la respuesta: se espera, con tope.
    expect(await motor.esperarRegistro("REPARTIDOR_SECRETO")).toContain("REPARTIDOR_SECRETO");
  }, 60_000);
});
