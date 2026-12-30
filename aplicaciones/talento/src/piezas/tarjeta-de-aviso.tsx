// La tarjeta de un aviso en la lista pública (RF-TAL-07, EX-08): el puesto, el distrito y el oficio, cada
// opción con su sueldo grande, y al pie cuándo se publicó y «Ver el aviso». Nunca el negocio: la lista no lo
// trae, y la tarjeta no lo busca en otro lado. Muestra las tres primeras opciones y cuántas más hay: el
// puesto de 120 caracteres con sus 20 opciones entra en su caja.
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
import { cifraDelSueldo, detalleDeOpcion } from "../opciones.ts";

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

/**
 * Las primeras opciones, cada una con su sueldo y su jornada; la que todavía no tiene nada no va. En la
 * vista previa, la que no tiene sueldo lo dice, también cuando ninguna tiene.
 */
function opcionesDe(opciones: readonly DeOpcion[], muestra: boolean) {
  const porDefinir = muestra ? texto("talento.editor.sueldo_por_definir") : undefined;
  const salen = opciones.slice(0, OPCIONES_A_LA_VISTA).map((o) => {
    const sueldo = cifraDelSueldo(o);
    return {
      cifra: sueldo?.numero ?? porDefinir,
      unidad: sueldo?.unidad,
      detalle: detalleDeOpcion(o) ?? undefined,
    };
  });
  if (muestra && salen.length === 0) return [{ cifra: porDefinir }];
  return salen.filter((o) => o.cifra !== undefined || o.detalle !== undefined);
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
  const ocultas = aviso.opciones.length - OPCIONES_A_LA_VISTA;
  return (
    <TarjetaDeCifra
      nivel={3}
      titulo={aviso.puesto}
      href={href}
      muestra={muestra}
      elegida={elegida}
      alTocar={alTocar}
      datos={[aviso.distrito, nombre(cat.oficios, aviso.oficio)].filter((d) => d !== "")}
      opciones={opcionesDe(aviso.opciones, muestra)}
      pie={aviso.publicadoEn ? frase(PUBLICADO, aviso.publicadoEn) : undefined}
      // Una muestra no lleva a nada: «Ver el aviso» parecería un enlace.
      accion={muestra ? undefined : texto("talento.avisos.abrir")}
      resto={
        ocultas > 0
          ? texto(ocultas === 1 ? MAS.una : MAS.varias, { n: String(ocultas) })
          : undefined
      }
    />
  );
}
