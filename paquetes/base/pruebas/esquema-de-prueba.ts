// La tabla de prueba.cobro vista desde Drizzle, como la declararía un módulo.
import { pgSchema, smallint, text, uuid } from "drizzle-orm/pg-core";
import { importe } from "../publico.ts";

const prueba = pgSchema("prueba");

export const cobroDePrueba = prueba.table("cobro", {
  tenantId: uuid("tenant_id").notNull(),
  id: uuid("id").notNull(),
  monto: importe("monto").notNull(),
  monedaCodigo: text("moneda_codigo").notNull(),
  monedaDecimales: smallint("moneda_decimales").notNull(),
});
