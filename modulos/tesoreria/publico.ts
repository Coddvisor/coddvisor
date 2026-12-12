// La puerta de tesorería: lo único que otros módulos y las aplicaciones
// importan. Sus contratos
// van en ./contratos y lo del servidor en ./servidor.
export * from "./dominio/publico.ts";
export { registroDeTesoreria } from "./registro.ts";
