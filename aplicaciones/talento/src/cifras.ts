// Las barras de las visitas (RF-TAL-24). El servidor manda la serie entera, con sus ceros, en días u horas
// del país: aquí solo se dice cada una en palabras y se marca la de hoy o la de esta hora. Sin React, para
// probarlo solo.
import type { CifrasDeTalento, Periodo } from "@coddvisor/empleo/contratos";
import { hora as horaEn } from "@coddvisor/textos";
import { texto } from "@coddvisor/textos/negocio";
import { fecha, numero } from "./formato.ts";
import { zonaDelDia } from "./pais.ts";
import { claveSegunCantidad } from "./plural.ts";

type Serie = CifrasDeTalento["serie"];

/** Cuánto suma la serie entera de una de sus cifras. */
export const sumaDe = (serie: Serie, cual: "visitas" | "postulaciones" | "respondidasATiempo") =>
  serie.reduce((suma, p) => suma + p[cual], 0);

export interface Barra {
  readonly id: string;
  readonly valor: number;
  readonly texto: string;
}

/**
 * Las barras del gráfico y cuál es la de ahora. Por semana y por mes, la última es hoy y la anterior, ayer.
 * Por día son las horas de hoy: las que todavía no llegan no se dibujan, porque un cero diría que nadie entró.
 */
export function barrasDe(
  serie: Serie,
  periodo: Periodo,
  ahora: Date = new Date(),
): { readonly barras: readonly Barra[]; readonly actual: string | undefined } {
  const laHora = Number(horaEn(ahora, zonaDelDia()).slice(0, 2));
  const visibles =
    periodo === "dia" ? serie.filter((p) => Number(p.inicio.slice(11, 13)) <= laHora) : serie;
  const cuando = (inicio: string, desdeElFinal: number) => {
    if (periodo === "dia") return inicio.slice(11);
    if (desdeElFinal === 0) return texto("talento.fecha.hoy");
    if (desdeElFinal === 1) return texto("talento.fecha.ayer");
    // Un día sin hora: se escribe tal cual, sin moverlo a la zona de quien mira.
    return fecha(`${inicio}T12:00:00Z`, "UTC");
  };
  return {
    barras: visibles.map((p, i) => ({
      id: p.inicio,
      valor: p.visitas,
      texto: texto(
        claveSegunCantidad(p.visitas, {
          una: "talento.cifras.barra_una",
          varias: "talento.cifras.barra_varias",
        }),
        { cuando: cuando(p.inicio, visibles.length - 1 - i), cuantas: numero(p.visitas) },
      ),
    })),
    actual: visibles.at(-1)?.inicio,
  };
}
