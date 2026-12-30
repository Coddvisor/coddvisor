// «Quién es el negocio» (RF-TAL-54, R46): lo que quien busca trabajo lee de un negocio. Es una sola pieza para el
// aviso abierto y para la vista previa de Mi negocio: si fueran dos, la dueña vería algo que nadie más ve.
//
// Se arma como la ficha de la maqueta: sus iniciales, a qué se dedica y su distrito bajo el nombre, el sello del RUC, la
// frase y, en etiquetas, desde cuándo y cuántas personas.
//
// Lo que no se llenó no se nota: ni una raya ni un hueco. Con RUC de una persona no hay nombre ni frase (RF-TAL-04):
// el servidor no los manda, y aquí tampoco se pintan si llegaran.
import type { Catalogos, NegocioDelAviso } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  ConIniciales,
  Etiquetas,
  IconoPin,
  LineaDeDatos,
  Parrafo,
  Pastilla,
} from "@coddvisor/ui-web";

export interface NegocioQueSeVe extends NegocioDelAviso {
  /** null si es de una persona con RUC. Vacío, en la vista previa, mientras no lo escribe. */
  readonly nombre: string | null;
  readonly razonSocial: string | null;
  readonly rucActivoYHabido: boolean;
  /** El del local del aviso. En la vista previa, el de su único local: con varios, cada aviso dice el suyo. */
  readonly distrito: string | null;
}

/** El texto de una opción que se muestra. La que no está en la lista de hoy, o no se publica («Otro»), no se dice. */
function deLaLista(
  lista: readonly { codigo: string; clave: string; sePublica?: boolean }[] | undefined,
  codigo: string | null,
): string | null {
  const o = lista?.find((x) => x.codigo === codigo);
  return o && o.sePublica !== false ? texto(o.clave) : null;
}

export function QuienEsElNegocio({
  negocio: n,
  cat,
}: {
  readonly negocio: NegocioQueSeVe;
  readonly cat: Pick<Catalogos, "giros" | "tamanos">;
}) {
  const giro = deLaLista(cat.giros, n.giro);
  const tamano = deLaLista(cat.tamanos, n.tamano);
  const frase = n.nombre === null ? null : n.frase;
  const lugar = [
    ...(giro ? [{ clave: "giro", dato: giro }] : []),
    ...(n.distrito ? [{ clave: "distrito", icono: <IconoPin />, dato: n.distrito }] : []),
  ];
  const mas = [
    ...(n.desdeAnio !== null
      ? [{ valor: "desde", texto: texto("talento.negocio.desde", { anio: String(n.desdeAnio) }) }]
      : []),
    ...(tamano ? [{ valor: "tamano", texto: tamano }] : []),
  ];
  return (
    <>
      <ConIniciales nombre={n.nombre ?? ""} forma="cuadro" tamano="grande" baja>
        <Parrafo tono={n.nombre === "" ? "porEscribir" : "destacado"}>
          {n.nombre === null
            ? texto("talento.publico.negocio_persona")
            : n.nombre || texto("talento.negocio.sin_nombre")}
        </Parrafo>
        {lugar.length > 0 ? <LineaDeDatos datos={lugar} /> : null}
      </ConIniciales>
      {n.rucActivoYHabido ? (
        <Pastilla tono="correcto">{texto("talento.publico.insignia")}</Pastilla>
      ) : null}
      {frase ? <Parrafo>{frase}</Parrafo> : null}
      {mas.length > 0 ? (
        <Etiquetas nombre={texto("talento.negocio.mas_datos")} etiquetas={mas} />
      ) : null}
      {n.nombre !== null && n.razonSocial ? (
        <Parrafo tono="suave">
          {texto("talento.publico.razon_social", { nombre: n.razonSocial })}
        </Parrafo>
      ) : null}
    </>
  );
}
