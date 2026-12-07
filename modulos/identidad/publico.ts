// La puerta de identidad: lo único que otros módulos importan. Las reglas puras
// y los contratos; Better Auth y el portero van por @coddvisor/identidad/servidor.
export * from "./contratos/publico.ts";
export * from "./dominio/publico.ts";
export { registroDeIdentidad } from "./registro.ts";
