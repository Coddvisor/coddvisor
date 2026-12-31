// Lo que está por resolver en un negocio, en palabras (RF-TAL-58, RF-TAL-63): qué pasa, su detalle y a dónde lleva. Lo
// dicen Inicio y Novedades con las mismas frases. Sus textos bajan solo con las pantallas del negocio (RF-TAL-27).
import type { PorResolver } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { existe, texto } from "@coddvisor/textos/negocio";
import { diasDesde, fecha, numero } from "../formato.ts";
import { claveSegunCantidad } from "../plural.ts";

/** Una frase que cambia con la cantidad: «1 persona…» o «{n} personas…». */
export const segun = (n: number, una: string, varias: string): string =>
  texto(claveSegunCantidad(n, { una, varias }), { n: numero(n) });

/** El nombre del local, solo si el negocio tiene varios: con uno no hace falta decirlo. */
export const suLocal = (id: string, locales: MiNegocio["locales"]): readonly string[] =>
  locales.length > 1 ? locales.filter((l) => l.id === id).map((l) => l.nombre) : [];

/** Hasta cuándo conviene responder; o, si esos días ya pasaron, desde cuándo espera la primera (RF-TAL-15). */
function plazo(f: PorResolver & { tipo: "esperan" }): string {
  const { puesto } = f;
  if (f.hasta === null) {
    const sola = claveSegunCantidad(f.cuantas, { una: "una", varias: "varias" }) === "una";
    if (claveSegunCantidad(f.dias, { una: "una", varias: "varias" }) === "una")
      return texto(
        sola
          ? "talento.inicio_del_negocio.espera_desde.una_un_dia"
          : "talento.inicio_del_negocio.espera_desde.varias_un_dia",
        { puesto },
      );
    return texto(
      sola
        ? "talento.inicio_del_negocio.espera_desde.una"
        : "talento.inicio_del_negocio.espera_desde.varias",
      { puesto, dias: numero(f.dias) },
    );
  }
  if (diasDesde(f.hasta, f.zonaHoraria) === 0)
    return texto("talento.inicio_del_negocio.responda_hoy", { puesto: f.puesto });
  return texto("talento.inicio_del_negocio.responda_hasta", {
    puesto: f.puesto,
    fecha: fecha(f.hasta, f.zonaHoraria),
  });
}

/** Cuándo vence, contado por el calendario de su local (RF-TAL-51). */
function vence({ puesto, diasParaVencer: n }: PorResolver & { tipo: "por_vencer" }): string {
  if (n === 0) return texto("talento.inicio_del_negocio.vence_hoy", { puesto });
  if (n === 1) return texto("talento.inicio_del_negocio.vence_manana", { puesto });
  return texto("talento.inicio_del_negocio.vence_en", { puesto, n: numero(n) });
}

function loQuePasa(f: PorResolver): { readonly titulo: string; readonly detalle: string | null } {
  switch (f.tipo) {
    case "pausado":
      return {
        titulo: texto("talento.inicio_del_negocio.pausado", { puesto: f.puesto }),
        detalle: texto("talento.inicio_del_negocio.pausado_texto"),
      };
    case "no_publicado": {
      const motivo = `talento.motivos_del_equipo.${f.motivo}`;
      return {
        titulo: texto("talento.inicio_del_negocio.no_publicado", { puesto: f.puesto }),
        detalle:
          f.motivo !== null && existe(motivo)
            ? texto("talento.inicio_del_negocio.no_publicado_texto", { motivo: texto(motivo) })
            : texto("talento.inicio_del_negocio.no_publicado_sin_motivo"),
      };
    }
    case "esperan":
      return {
        titulo: segun(
          f.cuantas,
          "talento.inicio_del_negocio.esperan.una",
          "talento.inicio_del_negocio.esperan.varias",
        ),
        detalle: plazo(f),
      };
    case "escribieron":
      return {
        titulo: segun(
          f.cuantas,
          "talento.inicio_del_negocio.escribieron.una",
          "talento.inicio_del_negocio.escribieron.varias",
        ),
        detalle: f.puesto,
      };
    case "por_vencer":
      return { titulo: vence(f), detalle: null };
  }
}

/** Una fila de «Por resolver»: a quienes esperan o escribieron se les responde en la lista; lo demás, en el aviso. */
export function loPorResolver(f: PorResolver, locales: MiNegocio["locales"]) {
  const { titulo, detalle } = loQuePasa(f);
  const aviso = `/avisos/${f.avisoId}`;
  return {
    id: `${f.tipo}-${f.avisoId}`,
    titulo,
    detalles: [...(detalle === null ? [] : [detalle]), ...suLocal(f.establecimientoId, locales)],
    href: f.tipo === "esperan" || f.tipo === "escribieron" ? `${aviso}/postulaciones` : aviso,
  };
}
