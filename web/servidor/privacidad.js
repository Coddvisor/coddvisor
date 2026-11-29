// Qué versión del aviso de privacidad (/privacidad/) rige hoy, en un solo lugar.
//
// Cada formulario guarda con lo que recibe la versión que vio la persona (columna aviso_version):
// así, si el aviso cambia, se sabe qué texto aceptó cada una. La usan src/pages/privacidad.astro
// (la fecha «Vigente desde») y las funciones de functions/api/.
//
// Cuándo se sube: si cambia lo que se guarda, para qué, por cuánto tiempo o quién más lo ve. Se
// pone la fecha del cambio, en la forma AAAA-MM-DD. Si el texto cambia más de una vez el mismo día,
// la versión lleva «.2», «.3»... detrás de la fecha, y la fecha que muestra la página queda igual
// (convención de la fase 2 del panel). Publicadas: 2026-11-28 (fase 1 del panel) y 2026-11-29 (el
// libro de reclamaciones y la fase 2, unidos el 28-nov con esa fecha). El sello del libro:
// 2026-11-29.2. Las preguntas de las guías también en la comunidad (comunidad.coddvisor.com), con
// la copia entre las dos bases en Brasil: 2026-11-29.3. Si se publica otro día, va la fecha de ese día.
export const AVISO_VERSION = '2026-11-29.3';

// La fecha desde la que rige, sin el «.2» de los cambios del mismo día: la que muestra /privacidad/.
export const AVISO_VIGENTE_DESDE = AVISO_VERSION.slice(0, 10);
