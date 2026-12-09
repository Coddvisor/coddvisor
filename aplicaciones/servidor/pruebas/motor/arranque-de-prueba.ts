// El arranque del motor solo para las pruebas (R9, decisión 1): el mismo
// atenderEnElMotor que se publica, con dos cosas de prueba que el arranque de
// verdad no puede elegir: lo que va a Google llega al Google falso, que queda
// afuera del motor, y el RUC lo responde la consulta falsa del Perú. Lo
// empaqueta motor.ts con la configuración de vite.edge.config.ts.
import { fetchHaciaGoogleFalso } from "@coddvisor/identidad/pruebas/desvio-a-google";
import { resumenDelFallo } from "@coddvisor/identidad/servidor";
import { consultaFalsaDelRuc } from "@coddvisor/pais-pe";
import { type AvisosDelMotor, atenderEnElMotor, noCaerPorUnFallo } from "../../src/edge/servir.ts";

declare const Deno: {
  readonly env: { toObject(): Record<string, string> };
  serve(atender: (pedido: Request) => Promise<Response>): unknown;
};

const env = Deno.env.toObject();
const google = env.GOOGLE_FALSO_URL;
if (!google) throw new Error("Falta GOOGLE_FALSO_URL, la dirección del Google falso");
globalThis.fetch = fetchHaciaGoogleFalso(google, globalThis.fetch);
noCaerPorUnFallo(globalThis as unknown as AvisosDelMotor, (error) => {
  console.error(`fallo sin atender: ${resumenDelFallo(error)}`);
});
Deno.serve(await atenderEnElMotor(env, { consultas: { PE: consultaFalsaDelRuc() } }));
