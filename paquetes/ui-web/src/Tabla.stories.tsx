// La Tabla (EX-29): los pagos de un período, con la primera columna y el monto
// fijos, la fila apagada, la fila marcada y las páginas. Los nombres son de ejemplo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pastilla } from "./Estados.tsx";
import { type ColumnaDeTabla, Tabla } from "./Tabla.tsx";

interface Pago {
  readonly id: string;
  readonly concepto: string;
  readonly detalle: string;
  readonly fecha: string;
  readonly proveedor: string;
  readonly medio: string;
  readonly monto: string;
  readonly anulado?: boolean;
}
const PAGOS: readonly Pago[] = [
  {
    id: "1",
    concepto: "Ropa",
    detalle: "Blusas de temporada",
    fecha: "Hoy",
    proveedor: "Doña Rosa",
    medio: "Yape",
    monto: "S/ 650.00",
  },
  {
    id: "2",
    concepto: "Pasajes",
    detalle: "Mototaxi de la mercadería",
    fecha: "Ayer",
    proveedor: "",
    medio: "Efectivo",
    monto: "S/ 6.00",
  },
  {
    id: "3",
    concepto: "Luz y agua",
    detalle: "",
    fecha: "10/12/2026",
    proveedor: "Empresa de luz",
    medio: "Plin",
    monto: "S/ 85.00",
    anulado: true,
  },
  {
    id: "4",
    concepto: "Alquiler",
    detalle: "Diciembre",
    fecha: "05/12/2026",
    proveedor: "Don Luis",
    medio: "Yape",
    monto: "S/ 600.00",
  },
];
const COLUMNAS: readonly ColumnaDeTabla<Pago>[] = [
  {
    id: "concepto",
    encabezado: "Concepto",
    celda: (p) => (p.anulado ? `${p.concepto} (anulado)` : p.concepto),
  },
  { id: "fecha", encabezado: "Fecha", celda: (p) => p.fecha },
  { id: "proveedor", encabezado: "Proveedor", celda: (p) => p.proveedor || "—" },
  { id: "medio", encabezado: "Medio de pago", celda: (p) => p.medio },
  {
    id: "estado",
    encabezado: "Situación",
    celda: (p) => (p.anulado ? <Pastilla tono="cerrado">Anulado</Pastilla> : null),
  },
  { id: "monto", encabezado: "Monto", celda: (p) => p.monto, alineada: "derecha", fija: true },
];

const meta: Meta<typeof Tabla<Pago>> = {
  title: "Composición/Tabla",
  component: Tabla<Pago>,
  args: {
    nombre: "Pagos de este mes",
    columnas: COLUMNAS,
    filas: PAGOS,
    idDeFila: (p) => p.id,
    apagada: (p) => p.anulado === true,
  },
};
export default meta;
type Historia = StoryObj<typeof Tabla<Pago>>;

export const ConPagos: Historia = {};
export const ConLaFilaMarcada: Historia = { args: { marcada: "1" } };
export const ConPaginas: Historia = {
  args: {
    paginas: {
      texto: "1 a 4 de 55 pagos",
      anterior: "Anterior",
      siguiente: "Siguiente",
      hayAnterior: false,
      haySiguiente: true,
      alAnterior: () => {},
      alSiguiente: () => {},
    },
  },
};
export const QueSeAbren: Historia = { args: { alAbrir: () => {} } };
