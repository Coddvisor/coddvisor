// El arranque de la función trabajos solo para las pruebas del motor (R9,
// T15): el mismo arrancarTrabajosEnElMotor que se publica, con la consulta
// falsa del Perú, que el arranque de verdad no puede elegir. Lo empaqueta
// motor.ts con la configuración de vite.edge.config.ts.
import { consultaFalsaDelRuc } from "@coddvisor/pais-pe";
import type { AvisosDelMotor, MotorQueSeUsa } from "../../src/edge/servir.ts";
import { arrancarTrabajosEnElMotor } from "../../src/edge/trabajar.ts";

declare const Deno: MotorQueSeUsa;

await arrancarTrabajosEnElMotor(Deno, globalThis as unknown as AvisosDelMotor, {
  consultas: { PE: consultaFalsaDelRuc() },
});
