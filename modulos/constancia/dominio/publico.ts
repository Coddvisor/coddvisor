// Las reglas puras de constancia: corren igual en el servidor, la web y el
// teléfono. Sin reloj, sin red, sin base y sin librerías.
export type {
  Apertura,
  Cierre,
  EntradaDelDia,
  FechaLocal,
  HechoQueLlega,
  Llegada,
  ReglasDeLlegada,
  ResultadoDelDia,
  SituacionDelDia,
  Turno,
  VentaSinTurno,
} from "./dia.ts";
export { cuenta, evaluarDia, evaluarLlegada, fechaDeLaVenta, fechaLocal } from "./dia.ts";
