// El arranque del servidor de Talento como función de Supabase (R9). Lee el
// entorno del motor y atiende cada pedido con servir.ts. Nada más: lo que se
// prueba vive allá. El paquete lo arma vite.edge.config.ts.
import { resumenDelFallo } from "@coddvisor/identidad/servidor";
import { type AvisosDelMotor, atenderEnElMotor, noCaerPorUnFallo } from "./servir.ts";

/** Lo poco del motor que se usa. Así el tipo se revisa sin los tipos de Deno. */
interface MotorQueSeUsa {
  readonly env: { toObject(): Record<string, string> };
  serve(atender: (pedido: Request) => Promise<Response>): unknown;
}
declare const Deno: MotorQueSeUsa;

noCaerPorUnFallo(globalThis as unknown as AvisosDelMotor, (error) => {
  console.error(`fallo sin atender: ${resumenDelFallo(error)}`);
});
Deno.serve(await atenderEnElMotor(Deno.env.toObject()));
