// Los dominios del núcleo vistos desde Drizzle. Un importe va y vuelve como
// texto, nunca como number: se lee con dineroDesdeBase y se escribe con
// dineroATexto de @coddvisor/nucleo.
import { customType } from "drizzle-orm/pg-core";

/** Una columna nucleo.importe. Su tabla lleva además moneda_codigo y moneda_decimales (BD-07). */
export const importe = customType<{ data: string; driverData: string }>({
  dataType: () => "nucleo.importe",
  toDriver: (valor) => valor,
  fromDriver: (valor) => valor,
});
