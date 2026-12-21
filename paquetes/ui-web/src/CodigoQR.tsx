// El código para escanear (RF-TAL-31, R19 decisión 6): lo arma el teléfono con
// qrcode-generator y se dibuja como un SVG propio, sin pedir nada a la red. Un
// solo camino con un cuadrito por módulo oscuro, y un margen claro de cuatro
// módulos alrededor, que es lo que pide la norma para que el lector lo
// encuentre. Escala sin perder nitidez: el cartel lo imprime en A4 y en A5.
import { codigoQR } from "@coddvisor/ui-recetas";
import qrcode from "qrcode-generator";
import { useMemo } from "react";

/** El margen claro alrededor del código, en módulos: el mínimo de la norma. */
const MARGEN = 4;

export interface PropsDelCodigoQR {
  /** La dirección completa que abre el lector, con su origen (`?de=cartel`). */
  readonly direccion: string;
  /** Lo que dice el lector de pantalla del código: «Código para abrir el aviso». */
  readonly etiqueta: string;
}

/**
 * Los módulos oscuros como un solo camino de SVG. La dirección pasa por `URL`
 * para que una letra con tilde o una «ñ» viaje en el formato de las
 * direcciones (`%C3%B1`), que cualquier lector entiende igual.
 */
export function caminoDelCodigo(direccion: string): { lado: number; camino: string } {
  const codigo = qrcode(0, "M");
  codigo.addData(new URL(direccion).href);
  codigo.make();
  const n = codigo.getModuleCount();
  const partes: string[] = [];
  for (let fila = 0; fila < n; fila++) {
    for (let columna = 0; columna < n; columna++) {
      if (codigo.isDark(fila, columna)) {
        partes.push(`M${columna + MARGEN} ${fila + MARGEN}h1v1h-1z`);
      }
    }
  }
  return { lado: n + MARGEN * 2, camino: partes.join("") };
}

export function CodigoQR({ direccion, etiqueta }: PropsDelCodigoQR) {
  const { lado, camino } = useMemo(() => caminoDelCodigo(direccion), [direccion]);
  return (
    <svg
      role="img"
      aria-label={etiqueta}
      viewBox={`0 0 ${lado} ${lado}`}
      shapeRendering="crispEdges"
      className={codigoQR()}
    >
      <path fill="currentColor" d={camino} />
    </svg>
  );
}
