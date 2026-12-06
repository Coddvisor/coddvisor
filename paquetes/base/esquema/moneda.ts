// El esquema nucleo y su catálogo de monedas, vistos desde Drizzle. Lo crea la
// migración 20261207120000_cimientos.sql, escrita a mano; esto solo da los
// tipos para leerlo. pruebas/esquema.test.ts revisa que digan lo mismo.
import { pgSchema, smallint, text, timestamp } from "drizzle-orm/pg-core";

export const nucleo = pgSchema("nucleo");

/** Las monedas con sus decimales. Nace vacía: las filas llegan con el paquete de cada país. */
export const moneda = nucleo.table("moneda", {
  codigo: text("codigo").notNull(),
  simbolo: text("simbolo").notNull(),
  decimales: smallint("decimales").notNull(),
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  estado: text("estado").notNull().default("activo"),
});
