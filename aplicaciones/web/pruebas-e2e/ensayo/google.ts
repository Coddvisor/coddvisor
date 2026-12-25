// La página donde el ensayo pregunta con qué cuenta se entra, en el lugar de la de
// Google. No la imita: dice que es un ensayo y no lleva su logo ni pide nada.
import { IDIOMA } from "@coddvisor/textos/web";
import { PERSONAS } from "./personas.ts";

/** Dónde vive. Nada de esto existe en el servidor que se publica. */
export const ELEGIR = "/__ensayo/google";

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const explicacion = (p: (typeof PERSONAS)[keyof typeof PERSONAS]): string =>
  !p.tieneCuenta
    ? "Coddvisor no la conoce: no tiene acceso"
    : p.negocios.map((n) => `${n.nombre}${n.conElSistema ? "" : " (sin el sistema)"}`).join(", ");

/** La página: una persona por enlace, y dos salidas para ensayar lo que falla. */
export function paginaDeElegir(estado: string): string {
  const a = (que: string) => `${ELEGIR}/${que}?${new URLSearchParams({ state: estado })}`;
  const personas = Object.entries(PERSONAS).map(
    ([clave, p]) =>
      `<li><a href="${escapar(a(clave))}">${escapar(p.nombre)}</a> <small>${escapar(explicacion(p))}</small></li>`,
  );
  return `<!doctype html>
<html lang="${IDIOMA}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ensayo: elija una cuenta</title>
<style>body{font:18px/1.6 system-ui;max-width:34rem;margin:3rem auto;padding:0 1rem}a{display:inline-block;padding:.6rem 0}small{display:block}</style>
<h1>Ensayo: elija una cuenta</h1>
<p>Esta página reemplaza a la de Google en el ensayo. Ninguna de estas personas existe.</p>
<ul>${personas.join("")}</ul>
<p><a href="${escapar(a("cancelar"))}">Cancelar</a></p>
<p><a href="${escapar(a("falla"))}">Que Google falle al volver</a></p>
</html>`;
}
