// Cómo le dice la web al servidor en qué persona y en qué negocio está su
// pestaña, y con qué claves responde el servidor cuando no son los de la sesión
// (RNF-SEG-01; servidor/pestana.ts). Sin Zod: también lo carga la web.

export const ENCABEZADO_DE_LA_CUENTA = "x-coddvisor-cuenta";
export const ENCABEZADO_DEL_NEGOCIO = "x-coddvisor-negocio";

/** 409: la sesión está en otro negocio (se eligió en otra pestaña). */
export const CLAVE_DE_OTRO_NEGOCIO = "identidad.errores.otro_negocio_activo";
/** 409: en esta computadora entró otra persona. */
export const CLAVE_DE_OTRA_PERSONA = "identidad.errores.otra_persona";
