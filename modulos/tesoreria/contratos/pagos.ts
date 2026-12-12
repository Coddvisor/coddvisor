// Los gastos y las compras del negocio activo (RF-CAJ-08, RF-CAJ-09 y RF-CAJ-10):
// lo que entra y sale. El importe viaja siempre como texto exacto, con punto y
// sin miles («35.50»), nunca como número (RNF-INT-03): lo arma leerMonto en la
// pantalla y la base lo revisa contra los decimales de la moneda. Todo cambio
// manda su op_id, que el cliente crea en el primer «Guardar» y repite en cada
// reintento (RNF-DIS-02), y el negocio que veía la persona.
import { z } from "@hono/zod-openapi";
import { Destino } from "./medios.ts";

/** Gasto: lo que se paga para atender. Compra: lo que se compra para vender. */
export const TipoDePago = z.enum(["gasto", "compra"]).openapi("TipoDePago");
export type TipoDePago = z.infer<typeof TipoDePago>;

/** Un monto exacto y positivo, con punto y sin miles. El cero lo rechaza la base. */
export const Importe = z
  .string()
  .regex(/^(?:0|[1-9][0-9]{0,19})(?:\.[0-9]{1,4})?$/)
  .openapi("Importe");

/** Un día del calendario, AAAA-MM-DD. Que no sea posterior a hoy lo revisa la base, con la zona de la sede. */
export const Dia = z.iso.date().openapi("Dia");

/** Un texto libre: el tope solo evita un pedido desmedido; el largo de verdad lo revisa la base. */
const Libre = z
  .string()
  .max(2000)
  .refine((t) => !t.includes("\0"));

const Cambio = z.object({ opId: z.uuid(), negocioId: z.uuid() });

export const RegistrarPago = Cambio.extend({
  /** El id del pago, UUIDv7, creado por el cliente con el op_id. */
  id: z.uuid(),
  tipo: TipoDePago,
  categoriaId: z.uuid(),
  /** Con «Otros»: lo que la persona escribió para decir cuál. */
  especificado: Libre.optional(),
  /** Con «Otros», la dueña puede guardar lo escrito como una categoría para los pagos siguientes. */
  categoriaNueva: z.object({ nombre: Libre, guardar: z.boolean() }).optional(),
  importe: Importe,
  medioId: z.uuid(),
  fecha: Dia,
  proveedor: Libre.optional(),
  nota: Libre.optional(),
  /** Solo en un gasto: recordarlo cada mes, el día de su fecha (RF-CAJ-09). */
  mensual: z.boolean().optional(),
}).openapi("RegistrarPago");
export type RegistrarPago = z.infer<typeof RegistrarPago>;

export const AnularPago = Cambio.extend({ motivo: Libre.min(1) }).openapi("AnularPago");
export type AnularPago = z.infer<typeof AnularPago>;

export const CrearCategoria = Cambio.extend({
  /** El id de la categoría, UUIDv7, creado por el cliente. */
  id: z.uuid().optional(),
  tipo: TipoDePago,
  nombre: Libre.min(1),
}).openapi("CrearCategoria");
export type CrearCategoria = z.infer<typeof CrearCategoria>;

export const Periodo = z.enum(["hoy", "semana", "mes", "todo", "fechas"]).openapi("PeriodoDePago");
export type Periodo = z.infer<typeof Periodo>;

/** El período de la lista y de las cifras. «Fechas» pide desde y hasta. */
export const PeriodoDePagos = z
  .object({
    periodo: Periodo,
    desde: Dia.optional(),
    hasta: Dia.optional(),
  })
  .refine((p) => p.periodo !== "fechas" || (p.desde !== undefined && p.hasta !== undefined), {
    path: ["desde"],
  })
  .openapi("PeriodoDePagos");
export type PeriodoDePagos = z.infer<typeof PeriodoDePagos>;

export const Categoria = z
  .object({
    id: z.uuid(),
    tipo: TipoDePago,
    nombre: z.string(),
    /** Verdadero en «Otros» y «Otros productos»: piden especificar cuál. */
    esOtros: z.boolean(),
  })
  .openapi("CategoriaDePago");
export type Categoria = z.infer<typeof Categoria>;

export const Moneda = z
  .object({ codigo: z.string(), decimales: z.number().int(), simbolo: z.string() })
  .openapi("MonedaDelNegocio");

/** Lo que necesita el formulario para pagar. */
export const OpcionesParaPagar = z
  .object({
    categorias: z.array(Categoria),
    medios: z.array(z.object({ id: z.uuid(), nombre: z.string(), destino: Destino })),
    /** El medio de fábrica: el primero cuyo dinero cae en la caja. */
    medioDeFabricaId: z.uuid().nullable(),
    moneda: Moneda,
    /** Hoy, en el día de la sede. */
    hoy: Dia,
    puedeAnotarCompra: z.boolean(),
    puedeAnadirCategoria: z.boolean(),
    puedeRecordarMensual: z.boolean(),
  })
  .openapi("OpcionesParaPagar");
export type OpcionesParaPagar = z.infer<typeof OpcionesParaPagar>;

export const Pago = z
  .object({
    id: z.uuid(),
    tipo: TipoDePago,
    categoria: z.object({ id: z.uuid(), nombre: z.string() }),
    especificado: z.string().nullable(),
    importe: Importe,
    moneda: z.string(),
    fecha: Dia,
    /** Cuándo se anotó: la hora se muestra solo si se anotó el mismo día del pago. */
    anotadoEn: z.iso.datetime({ offset: true }),
    proveedor: z.string().nullable(),
    medio: z.object({ nombre: z.string(), destino: Destino }),
    nota: z.string().nullable(),
    situacion: z.enum(["registrado", "anulado"]),
    registradoPor: z.string().nullable(),
    anulacion: z
      .object({
        motivo: z.string().nullable(),
        en: z.iso.datetime({ offset: true }),
        por: z.string().nullable(),
      })
      .nullable(),
  })
  .openapi("Pago");
export type Pago = z.infer<typeof Pago>;

/** Una página de la lista, del más nuevo al más viejo, por cursor (D13). */
export const PaginaDePagos = z
  .object({
    pagos: z.array(Pago),
    total: z.number().int(),
    /** Cuántos van antes de esta página: «51 a 55 de 55». */
    desde: z.number().int(),
    anterior: z.string().nullable(),
    siguiente: z.string().nullable(),
  })
  .openapi("PaginaDePagos");
export type PaginaDePagos = z.infer<typeof PaginaDePagos>;

/** Las tres cifras de lo vigente del período. Sin nada, el importe es null y la pantalla dice «—». */
export const CifrasDePagos = z
  .object({
    moneda: z.string(),
    total: Importe.nullable(),
    compras: Importe.nullable(),
    gastos: Importe.nullable(),
    cuantasCompras: z.number().int(),
    cuantosGastos: z.number().int(),
    anulados: z.number().int(),
  })
  .openapi("CifrasDePagos");
export type CifrasDePagos = z.infer<typeof CifrasDePagos>;
