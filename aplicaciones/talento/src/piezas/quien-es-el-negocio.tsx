// «Quién es el negocio» (RF-TAL-54, R46): lo que quien busca trabajo lee de un negocio. Es una sola pieza para el
// aviso abierto y para la vista previa de Mi negocio: si fueran dos, la dueña vería algo que nadie más ve.
//
// Se arma como la ficha de la maqueta: sus iniciales, a qué se dedica y su distrito bajo el nombre, el sello del RUC con
// cómo responde (RF-TAL-65), la frase y, en etiquetas, desde cuándo y cuántas personas.
//
// Lo que no se llenó no se nota: ni una raya ni un hueco. Con RUC de una persona no hay nombre ni frase (RF-TAL-04):
// el servidor no los manda, y aquí tampoco se pintan si llegaran.
import type { Catalogos, ComoResponde, NegocioDelAviso } from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos";
import {
  ConIniciales,
  Etiquetas,
  IconoPin,
  IconoRayo,
  LineaDeDatos,
  Parrafo,
  Pastilla,
} from "@coddvisor/ui-web";
import { claveSegunCantidad } from "../plural.ts";

export interface NegocioQueSeVe extends NegocioDelAviso {
  /** null si es de una persona con RUC. Vacío, en la vista previa, mientras no lo escribe. */
  readonly nombre: string | null;
  readonly razonSocial: string | null;
  readonly rucActivoYHabido: boolean;
  /** El del local del aviso. En la vista previa, el de su único local: con varios, cada aviso dice el suyo. */
  readonly distrito: string | null;
  /** Cómo responde a quienes postulan (RF-TAL-65), ya sin números si es de una persona. null si no hay nada que decir. */
  readonly comoResponde: ComoResponde | null;
}

/** «Responde al 93% en 2 días»; sin nadie respondido, solo el porcentaje. null si no lleva números (RF-TAL-04). */
function respondeAl(r: ComoResponde | null): string | null {
  if (r === null || r.porcentaje === null) return null;
  const porcentaje = String(r.porcentaje);
  if (r.dias === null) return texto("talento.negocio.responde.al", { porcentaje });
  return texto(
    claveSegunCantidad(r.dias, {
      una: "talento.negocio.responde.en_un_dia",
      varias: "talento.negocio.responde.en_dias",
    }),
    { porcentaje, dias: String(r.dias) },
  );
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
  const alCuanto = respondeAl(n.comoResponde);
  const senales = [
    ...(n.rucActivoYHabido
      ? [
          {
            clave: "ruc",
            dato: <Pastilla tono="correcto">{texto("talento.publico.insignia")}</Pastilla>,
          },
        ]
      : []),
    ...(n.comoResponde?.rapido
      ? [
          {
            clave: "rapido",
            dato: (
              <Pastilla tono="correcto" icono={<IconoRayo />}>
                {texto("talento.negocio.responde.rapido")}
              </Pastilla>
            ),
          },
        ]
      : []),
    ...(alCuanto
      ? [{ clave: "responde", icono: <IconoRayo />, dato: alCuanto, destacado: true }]
      : []),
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
      {senales.length > 0 ? <LineaDeDatos datos={senales} /> : null}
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
