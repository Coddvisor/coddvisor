// Novedades de un negocio (RF-TAL-63): por hacer, lo mismo que «Por resolver» de Inicio y con sus palabras; y lo que
// cambió. Baja aparte, con los textos del negocio: quien busca trabajo no la descarga (RF-TAL-27).
import type { NoticiaDelNegocio, NovedadesDelNegocio } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { texto } from "@coddvisor/textos/negocio";
import type { FilaDeNoticia } from "@coddvisor/ui-web";
import { BotonALaPagina } from "../enlaces.ts";
import { cuandoPaso, LasNovedades } from "./las-novedades.tsx";
import { loPorResolver, segun, suLocal } from "./lo-por-resolver.ts";

const DE_LA_ENTREVISTA = {
  entrevista_aceptada: {
    conNombre: "talento.novedades_del_negocio.entrevista_aceptada.titulo",
    sinNombre: "talento.novedades_del_negocio.entrevista_aceptada.titulo_sin_nombre",
  },
  entrevista_cancelada: {
    conNombre: "talento.novedades_del_negocio.entrevista_cancelada.titulo",
    sinNombre: "talento.novedades_del_negocio.entrevista_cancelada.titulo_sin_nombre",
  },
} as const;
/** De la ficha, el título y qué cambiaba. Lo no aprobado dice además qué puede hacer: ahí lee el motivo (EX-04). */
const DE_LA_FICHA = {
  ficha_aprobada: {
    titulo: "talento.novedades_del_negocio.ficha_aprobada.titulo",
    nombre: "talento.novedades_del_negocio.ficha_aprobada.nombre",
    frase: "talento.novedades_del_negocio.ficha_aprobada.frase",
    los_dos: "talento.novedades_del_negocio.ficha_aprobada.los_dos",
  },
  ficha_no_aprobada: {
    titulo: "talento.novedades_del_negocio.ficha_no_aprobada.titulo",
    nombre: "talento.novedades_del_negocio.ficha_no_aprobada.nombre",
    frase: "talento.novedades_del_negocio.ficha_no_aprobada.frase",
    los_dos: "talento.novedades_del_negocio.ficha_no_aprobada.los_dos",
  },
} as const;

/** Qué pasó, con quién o con qué aviso, y a dónde lleva. */
function loQuePaso(
  n: NoticiaDelNegocio,
  locales: MiNegocio["locales"],
): Pick<FilaDeNoticia, "titulo" | "detalles" | "href"> {
  switch (n.tipo) {
    case "ficha_aprobada":
    case "ficha_no_aprobada": {
      const dice = DE_LA_FICHA[n.tipo];
      const cual =
        n.cambiaNombre && n.cambiaFrase ? "los_dos" : n.cambiaNombre ? "nombre" : "frase";
      return { titulo: texto(dice.titulo), detalles: [texto(dice[cual])], href: "/negocio" };
    }
    case "aviso_aprobado":
      return {
        titulo: texto("talento.novedades_del_negocio.aviso_aprobado.titulo"),
        detalles: [
          texto("talento.novedades_del_negocio.aviso_aprobado.texto", { puesto: n.puesto }),
          ...suLocal(n.establecimientoId, locales),
        ],
        href: `/avisos/${n.avisoId}`,
      };
    default: {
      const lista = `/avisos/${n.avisoId}/postulaciones`;
      const { conNombre, sinNombre } = DE_LA_ENTREVISTA[n.tipo];
      return {
        titulo:
          n.primerNombre === null ? texto(sinNombre) : texto(conNombre, { nombre: n.primerNombre }),
        detalles: [
          texto("talento.novedades_del_negocio.para", { puesto: n.puesto }),
          ...suLocal(n.establecimientoId, locales),
        ],
        // Sin nombre es una que el negocio no abrió o la de quien mira, que no la puede abrir: va a la lista.
        href: n.primerNombre === null ? lista : `${lista}/${n.postulacionId}`,
      };
    }
  }
}

export function DelNegocio({
  novedades,
  negocio: { locales },
}: {
  readonly novedades: NovedadesDelNegocio;
  readonly negocio: MiNegocio;
}) {
  const quedan = novedades.porHacer.total - novedades.porHacer.filas.length;
  return (
    <LasNovedades
      lado="negocio"
      inicial={novedades}
      porHacer={(f) => loPorResolver(f, locales)}
      loQueCambio={(n) => ({
        id: `${n.tipo} ${n.id}`,
        ...loQuePaso(n, locales),
        cuando: cuandoPaso(n),
      })}
      hayMas={
        quedan > 0 ? (
          <BotonALaPagina to="/avisos" intent="secundario">
            {segun(
              quedan,
              "talento.inicio_del_negocio.hay_mas.una",
              "talento.inicio_del_negocio.hay_mas.varias",
            )}
          </BotonALaPagina>
        ) : null
      }
      sinNada={
        <BotonALaPagina to="/avisos" intent="secundario">
          {texto("talento.avisos.titulo")}
        </BotonALaPagina>
      }
    />
  );
}
