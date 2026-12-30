// El arranque del motor solo para las pruebas (R9, decisión 1): el mismo
// arrancarEnElMotor que se publica, con tres cosas de prueba que el arranque de
// verdad no puede elegir: lo que va a Google llega al Google falso, que queda
// afuera del motor, lo que va a Resend, al Resend falso (R47), y el RUC lo responde la consulta falsa del Perú. Lo
// empaqueta motor.ts con la configuración de vite.edge.config.ts.
import { fetchHaciaGoogleFalso } from "@coddvisor/identidad/pruebas/desvio-a-google";
import { consultaFalsaDelRuc } from "@coddvisor/pais-pe";
import {
  type AvisosDelMotor,
  arrancarEnElMotor,
  type MotorQueSeUsa,
} from "../../src/edge/servir.ts";

declare const Deno: MotorQueSeUsa;

const { GOOGLE_FALSO_URL: google, RESEND_FALSO_URL: resend } = Deno.env.toObject();
if (!google) throw new Error("Falta GOOGLE_FALSO_URL, la dirección del Google falso");
const haciaGoogle = fetchHaciaGoogleFalso(google, globalThis.fetch);
// Lo que va a Resend llega al Resend falso de la prueba. Sin él, ni sale: ninguna prueba
// le escribe a una persona.
globalThis.fetch = (entrada, init) => {
  const url = new URL(entrada instanceof Request ? entrada.url : String(entrada));
  if (url.hostname !== "api.resend.com") return haciaGoogle(entrada, init);
  if (!resend) throw new Error("Falta RESEND_FALSO_URL, la dirección del Resend falso");
  return haciaGoogle(`${resend}${url.pathname}`, init);
};
await arrancarEnElMotor(Deno, globalThis as unknown as AvisosDelMotor, {
  consultas: { PE: consultaFalsaDelRuc() },
});
