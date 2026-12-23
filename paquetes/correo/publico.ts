// La puerta de @coddvisor/correo. El correo falso no está aquí: vive en
// «@coddvisor/correo/pruebas», para que nunca llegue a producción.
export { ESPERA_MAXIMA_MS, VIGENCIA_DE_LA_LLAVE_MS } from "./limites.ts";
export { armarCarta, type Carta, type CartaArmada, type ParteDeLaCarta } from "./plantilla.ts";
export type { Correo, CorreoPorEnviar, Envio, MotivoDeNoSalir, NoSalio } from "./puerto.ts";
export { crearCorreo, type OpcionesDelCorreo } from "./resend.ts";
