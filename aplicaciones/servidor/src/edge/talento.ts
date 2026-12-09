// El arranque del servidor de Talento como función de Supabase (R9). Nada más
// que llamar a arrancarEnElMotor: lo que se prueba vive en servir.ts. El
// paquete lo arma vite.edge.config.ts.
import { type AvisosDelMotor, arrancarEnElMotor, type MotorQueSeUsa } from "./servir.ts";

declare const Deno: MotorQueSeUsa;

await arrancarEnElMotor(Deno, globalThis as unknown as AvisosDelMotor);
