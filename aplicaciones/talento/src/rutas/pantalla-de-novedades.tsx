// Novedades de quien busca trabajo (RF-TAL-63): cada fila abre su postulación. Baja aparte: la ruta y lo que carga están
// en novedades.tsx, y cómo se ven y se marcan, en las-novedades.tsx (RF-TAL-27).
import type {
  EntrevistaPorResponder,
  MisNovedades,
  NoticiaDeLaPersona,
} from "@coddvisor/empleo/contratos";
import { texto } from "@coddvisor/textos/novedades";
import type { FilaDeNoticia } from "@coddvisor/ui-web";
import { BotonALaPagina } from "../enlaces.ts";
import { frase } from "../formato.ts";
import { cuandoPaso, LasNovedades } from "./las-novedades.tsx";

const CUANDO = {
  hoy: "talento.novedades.entrevista.cuando_hoy",
  otro: "talento.novedades.entrevista.cuando",
} as const;

/** Los textos de cada fila, con su clave entera. Sin el nombre del negocio, la misma frase sin él (RF-TAL-04). */
const TEXTOS = {
  entrevista: {
    titulo: "talento.novedades.entrevista.titulo",
    conNombre: "talento.novedades.entrevista.texto",
    sinNombre: "talento.novedades.entrevista.texto_sin_nombre",
  },
  me_interesa: {
    titulo: "talento.novedades.me_interesa.titulo",
    conNombre: "talento.novedades.me_interesa.texto",
    sinNombre: "talento.novedades.me_interesa.texto_sin_nombre",
  },
  para_la_proxima: {
    titulo: "talento.novedades.para_la_proxima.titulo",
    conNombre: "talento.novedades.para_la_proxima.texto",
    sinNombre: "talento.novedades.para_la_proxima.texto_sin_nombre",
  },
  esta_vez_no: {
    titulo: "talento.novedades.esta_vez_no.titulo",
    conNombre: "talento.novedades.esta_vez_no.texto",
    sinNombre: "talento.novedades.esta_vez_no.texto_sin_nombre",
  },
  entrevista_cancelada: {
    titulo: "talento.novedades.entrevista_cancelada.titulo",
    conNombre: "talento.novedades.entrevista_cancelada.texto",
    sinNombre: "talento.novedades.entrevista_cancelada.texto_sin_nombre",
  },
  mensaje: {
    titulo: "talento.novedades.mensaje.titulo",
    conNombre: "talento.novedades.mensaje.texto",
    sinNombre: "talento.novedades.mensaje.texto_sin_nombre",
  },
  aviso_cerrado: {
    titulo: "talento.novedades.aviso_cerrado.titulo",
    conNombre: "talento.novedades.aviso_cerrado.texto",
    sinNombre: "talento.novedades.aviso_cerrado.texto_sin_nombre",
  },
  aviso_vencido: {
    titulo: "talento.novedades.aviso_vencido.titulo",
    conNombre: "talento.novedades.aviso_vencido.texto",
    sinNombre: "talento.novedades.aviso_vencido.texto_sin_nombre",
  },
} as const satisfies Readonly<Record<"entrevista" | NoticiaDeLaPersona["tipo"], object>>;

const laFrase = (
  tipo: keyof typeof TEXTOS,
  { negocio, puesto }: { readonly negocio: string | null; readonly puesto: string },
): string =>
  negocio === null
    ? texto(TEXTOS[tipo].sinNombre, { puesto })
    : texto(TEXTOS[tipo].conNombre, { negocio, puesto });

const enSuPostulacion = (id: string) => `/mis-postulaciones/${id}`;

const porHacer = (e: EntrevistaPorResponder): FilaDeNoticia => ({
  id: e.postulacionId,
  titulo: texto(TEXTOS.entrevista.titulo),
  href: enSuPostulacion(e.postulacionId),
  // El día y la hora son los del local: es cuando tiene que estar (EX-19).
  detalles: [laFrase("entrevista", e), frase(CUANDO, e.iniciaEn, {}, e.zonaHoraria)],
});

const loQueCambio = (n: NoticiaDeLaPersona): FilaDeNoticia => ({
  id: `${n.tipo} ${n.postulacionId}`,
  titulo: texto(TEXTOS[n.tipo].titulo),
  href: enSuPostulacion(n.postulacionId),
  detalles: [laFrase(n.tipo, n)],
  cuando: cuandoPaso(n),
});

export function NovedadesDeLaPersona({ novedades }: { readonly novedades: MisNovedades }) {
  const quedan = novedades.porHacer.total - novedades.porHacer.filas.length;
  return (
    <LasNovedades
      lado="persona"
      inicial={novedades}
      porHacer={porHacer}
      loQueCambio={loQueCambio}
      hayMas={
        quedan > 0 ? (
          <BotonALaPagina to="/mis-postulaciones" intent="secundario">
            {texto("talento.novedades.hay_mas", { cuantas: String(quedan) })}
          </BotonALaPagina>
        ) : null
      }
      sinNada={
        <BotonALaPagina to="/" intent="secundario">
          {texto("talento.mis_postulaciones.buscar")}
        </BotonALaPagina>
      }
    />
  );
}
