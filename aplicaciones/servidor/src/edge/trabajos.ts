// El arranque de la función trabajos de Supabase (R9, T15). Nada más que
// llamar a arrancarTrabajosEnElMotor: lo que se prueba vive en trabajar.ts.
// El paquete lo arma vite.edge.config.ts.
import type { AvisosDelMotor, MotorQueSeUsa } from "./servir.ts";
import { arrancarTrabajosEnElMotor } from "./trabajar.ts";

declare const Deno: MotorQueSeUsa;

await arrancarTrabajosEnElMotor(Deno, globalThis as unknown as AvisosDelMotor);
