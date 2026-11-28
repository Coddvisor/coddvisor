// Qué versión del aviso de privacidad (/privacidad/) rige hoy, en un solo lugar.
//
// Cada formulario guarda con lo que recibe la versión que vio la persona (columna aviso_version):
// así, si el aviso cambia, se sabe qué texto aceptó cada una. La usan src/pages/privacidad.astro
// (la fecha «Vigente desde») y las funciones de functions/api/.
//
// Cuándo se sube: si cambia lo que se guarda, para qué, por cuánto tiempo o quién más lo ve. Se
// pone la fecha del cambio, en la forma AAAA-MM-DD.
export const AVISO_VERSION = '2026-11-27';
