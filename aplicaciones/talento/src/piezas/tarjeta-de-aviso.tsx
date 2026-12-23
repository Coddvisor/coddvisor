// La tarjeta de un aviso en la lista pública (RF-TAL-07, EX-08): lo que paga primero y grande, el puesto, el
// distrito, el oficio y cuándo se publicó. Nunca el negocio: la lista no lo trae, y la tarjeta no lo busca
// en otro lado. Si el aviso tiene varias opciones, muestra las tres primeras, cada una con su sueldo, y
// cuántas más hay: el puesto de 120 caracteres con sus 20 opciones entra en su caja.
//
// Junta piezas del catálogo con datos de Talento: la forma es la de TarjetaDeCifra. La usan la lista de
// Avisos y «Así se verá» al publicar (R12, decisión 4): la muestra recibe lo que ya se escribió, sin enlace.
import type { AvisoPublico, Catalogos } from "@coddvisor/empleo/contratos";
import type { DeOpcion } from "@coddvisor/empleo/contratos/frases";
import { texto } from "@coddvisor/textos";
import { TarjetaDeCifra } from "@coddvisor/ui-web";
import type { MouseEvent } from "react";
import { nombre } from "../catalogos.ts";
import { frase } from "../formato.ts";
import { detalleDeOpcion, partesDelSueldo, resumenDeOpcion } from "../opciones.ts";

/** Cuántas opciones se ven en la tarjeta; las demás se cuentan. */
export const OPCIONES_A_LA_VISTA = 3;

/** Cuándo se publicó un aviso, junto a él: «Publicado hoy», «Publicado ayer» o con su fecha (EX-19). */
export const PUBLICADO = {
  hoy: "talento.publico.publicado_hoy",
  ayer: "talento.publico.publicado_ayer",
  otro: "talento.publico.publicado",
} as const;

const MAS = {
  una: "talento.publico.opciones_mas.una",
  varias: "talento.publico.opciones_mas.varias",
} as const;

/** Lo que la tarjeta lista: con una opción, su jornada; con varias, las primeras con su sueldo. */
function partesDe(opciones: readonly DeOpcion[]): string[] {
  if (opciones.length === 1) {
    const detalle = opciones[0] ? detalleDeOpcion(opciones[0]) : null;
    return detalle ? [detalle] : [];
  }
  return opciones
    .slice(0, OPCIONES_A_LA_VISTA)
    .map(resumenDeOpcion)
    .filter((t) => t !== "");
}

export function TarjetaDeAviso({
  aviso,
  cat,
  href,
  muestra = false,
  elegida = false,
  alTocar,
}: {
  /** Un aviso de la lista, o lo que se lleva escrito de uno: en la muestra puede faltar casi todo. */
  readonly aviso: Pick<AvisoPublico, "puesto" | "oficio" | "distrito"> & {
    readonly publicadoEn?: string | undefined;
    readonly opciones: readonly DeOpcion[];
  };
  readonly cat: Catalogos;
  readonly href?: string;
  /** La vista previa: sin enlace y, mientras no haya sueldo, lo dice. */
  readonly muestra?: boolean;
  readonly elegida?: boolean;
  readonly alTocar?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const sueldo = aviso.opciones[0] ? partesDelSueldo(aviso.opciones[0]) : null;
  const ocultas = aviso.opciones.length - OPCIONES_A_LA_VISTA;
  return (
    <TarjetaDeCifra
      cifra={sueldo?.monto ?? (muestra ? texto("talento.editor.sueldo_por_definir") : "")}
      unidad={sueldo?.unidad}
      titulo={aviso.puesto}
      href={href}
      muestra={muestra}
      elegida={elegida}
      alTocar={alTocar}
      datos={[
        aviso.distrito,
        nombre(cat.oficios, aviso.oficio),
        aviso.publicadoEn ? frase(PUBLICADO, aviso.publicadoEn) : "",
      ].filter((d) => d !== "")}
      partes={partesDe(aviso.opciones)}
      resto={
        ocultas > 0
          ? texto(ocultas === 1 ? MAS.una : MAS.varias, { n: String(ocultas) })
          : undefined
      }
    />
  );
}
