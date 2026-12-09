// El arranque del motor solo para las pruebas (R9, decisión 1): el mismo
// arrancarEnElMotor que se publica, con dos cosas de prueba que el arranque de
// verdad no puede elegir: lo que va a Google llega al Google falso, que queda
// afuera del motor, y el RUC lo responde la consulta falsa del Perú. Lo
// empaqueta motor.ts con la configuración de vite.edge.config.ts.
import { fetchHaciaGoogleFalso } from "@coddvisor/identidad/pruebas/desvio-a-google";
import { consultaFalsaDelRuc } from "@coddvisor/pais-pe";
import {
  type AvisosDelMotor,
  arrancarEnElMotor,
  type MotorQueSeUsa,
} from "../../src/edge/servir.ts";

declare const Deno: MotorQueSeUsa;

const google = Deno.env.toObject().GOOGLE_FALSO_URL;
if (!google) throw new Error("Falta GOOGLE_FALSO_URL, la dirección del Google falso");
globalThis.fetch = fetchHaciaGoogleFalso(google, globalThis.fetch);
await arrancarEnElMotor(Deno, globalThis as unknown as AvisosDelMotor, {
  consultas: { PE: consultaFalsaDelRuc() },
});
