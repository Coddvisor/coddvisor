// Las tablas de entrada del plano de control en Drizzle 0.45, con nombres en
// español en la base y en las claves. Better Auth las usa por modelName y
// fields (servidor/autenticacion.ts). Las crea la migración del núcleo
// (paquetes/base/migraciones/20261207130000_cuentas_y_negocio.sql); aquí solo
// se describen. Lo comprueba pruebas/esquema.test.ts.
import { boolean, integer, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const control = pgSchema("control");

// Los sellos los pone la base (BD-09): lo que mande Better Auth en ellos se pisa.
const cuandoCambia = {
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  creadoPor: uuid("creado_por"),
  actualizadoEn: timestamp("actualizado_en", { withTimezone: true }).notNull().defaultNow(),
  actualizadoPor: uuid("actualizado_por"),
  version: integer("version").notNull().default(1),
};
const estado = text("estado").notNull().default("activo");

export const cuenta = control.table("cuenta", {
  id: uuid("id").primaryKey(),
  nombre: text("nombre").notNull(),
  correo: text("correo").notNull(),
  correoVerificado: boolean("tiene_correo_verificado").notNull(),
  imagen: text("imagen"),
  situacion: text("situacion").notNull().default("activa"),
  estado,
  ...cuandoCambia,
});

export const proveedorCuenta = control.table("proveedor_cuenta", {
  id: uuid("id").primaryKey(),
  cuentaId: uuid("cuenta_id")
    .notNull()
    .references(() => cuenta.id, { onDelete: "restrict" }),
  proveedor: text("proveedor").notNull(),
  idEnProveedor: text("id_en_proveedor").notNull(),
  alcance: text("alcance"),
  estado,
  ...cuandoCambia,
});

export const sesion = control.table("sesion", {
  id: uuid("id").primaryKey(),
  cuentaId: uuid("cuenta_id")
    .notNull()
    .references(() => cuenta.id, { onDelete: "restrict" }),
  tokenResumido: text("token_resumido").notNull().unique(),
  venceEn: timestamp("vence_en", { withTimezone: true }).notNull(),
  negocioActivo: uuid("negocio_activo_id"),
  direccionIp: text("direccion_ip"),
  agente: text("agente"),
  // De qué sistema es la sesión: cada aplicación ve solo las suyas (servidor/adaptador.ts).
  // Lo pone siempre el adaptador; la base tiene el suyo para las de antes.
  sistemaCodigo: text("sistema_codigo").notNull(),
  // Lo escriben solo las puertas de identidad; Better Auth no puede.
  ultimoUsoEn: timestamp("ultimo_uso_en", { withTimezone: true }),
  // Cómo nació (google, codigo o contrasena). Se dice al crearla y no cambia (RF-TAL-55).
  entroCon: text("entro_con"),
  // Por dónde entró: web o app (RF-TAL-28). Se dice al crearla y no cambia; sin decirlo, es de la web.
  medio: text("medio").notNull().default("web"),
  estado,
  ...cuandoCambia,
});

export const verificacion = control.table("verificacion", {
  id: uuid("id").primaryKey(),
  identificador: text("identificador").notNull(),
  valor: text("valor").notNull(),
  venceEn: timestamp("vence_en", { withTimezone: true }).notNull(),
  estado,
  ...cuandoCambia,
});

export const altaPermitida = control.table("alta_permitida", {
  id: uuid("id").primaryKey(),
  correo: text("correo").notNull(),
  vigenteDesde: timestamp("vigente_desde", { withTimezone: true }).notNull(),
  vigenteHasta: timestamp("vigente_hasta", { withTimezone: true }),
  // La invitación que la dio, si la dio una (20261212090000_integrantes.sql).
  invitacionId: uuid("invitacion_id"),
  // El negocio de esa invitación, para vaciarla cuando vence (20261212090000_integrantes.sql).
  negocioId: uuid("negocio_id"),
  estado,
  // Con sus sellos desde que olvidar la edita (20261209100000_empleo_postulaciones.sql).
  ...cuandoCambia,
});

export const esquema = { cuenta, proveedorCuenta, sesion, verificacion, altaPermitida };
