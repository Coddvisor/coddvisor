// El sello del sitio: le prueba a la base que una hoja del libro de reclamaciones pasó por
// functions/api/libro.js, y le dice desde qué dirección de internet llegó.
//
// La llave publicable de Supabase está en cada página, así que cualquiera puede llamar a la base
// sin pasar por el sitio. Por eso la copia de la hoja sale al correo de la persona solo si la hoja
// llega con el sello, un secreto que comparten esta función (variable cifrada SITIO_SELLO de
// Cloudflare) y la base (secreto sitio_sello de la bóveda de Supabase). Sin el sello, la hoja se
// guarda igual, pero su copia no sale. Es el diseño de la puerta del servicio del sistema
// (sistema/aplicaciones/servicio/rutas/puerta.ts). La base lo revisa en sitio.sello_del_pedido
// (web/supabase/migraciones/20261129000000_sitio_libro_sello.sql).
//
// La IP sale de cf-connecting-ip, que pone Cloudflare y que el navegador no puede cambiar. Un
// x-coddvisor-ip que mande el navegador no llega a la base: los encabezados se arman aquí, de cero.

// Los encabezados que lee la base. Son el contrato entre las dos piezas: si cambian aquí, cambian
// en la migración en el mismo cambio.
export const ENCABEZADOS_DEL_SELLO = { sello: 'x-coddvisor-sello', ip: 'x-coddvisor-ip' };

// Lo mínimo que la base acepta como sello. Un sello corto se adivina.
export const SELLO_LARGO_MINIMO = 32;

// Un sello que sirve: letras, números y signos visibles, sin espacios. Con otra cosa (un salto de
// línea en medio, una tilde), fetch no podría mandar el encabezado y ninguna hoja se guardaría.
const SELLO_VALIDO = new RegExp(`^[\\x21-\\x7e]{${SELLO_LARGO_MINIMO},}$`);

// Los encabezados para la base, o null si Cloudflare no tiene un sello que sirva. Los espacios y
// saltos de línea de las puntas se quitan, como hace la base.
export function encabezadosDelSello(env, request) {
  const sello = env && typeof env.SITIO_SELLO === 'string' ? env.SITIO_SELLO.trim() : '';
  if (!SELLO_VALIDO.test(sello)) return null;
  return {
    [ENCABEZADOS_DEL_SELLO.sello]: sello,
    [ENCABEZADOS_DEL_SELLO.ip]: request.headers.get('cf-connecting-ip') || '',
  };
}
