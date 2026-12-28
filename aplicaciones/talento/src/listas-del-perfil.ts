// Las listas con que se arma Mi perfil y los requisitos de un país (RF-TAL-53 y RF-TAL-30): se piden al abrir
// la pantalla. Aquí también se arma, con lo escrito, la misma copia que recibirá el negocio
// (empleo.copia_del_perfil): la vista previa y la ficha leen lo mismo.
import type {
  Copia,
  ListaDelPerfil,
  ListaDeRequisitos,
  ListasDelPerfil,
  Perfil,
  Requisito,
} from "@coddvisor/empleo/contratos";
import { SIN_EXPERIENCIA } from "@coddvisor/empleo/contratos/valores";
import { pedir } from "./cliente.ts";
import { type Escrito, trabajoCompleto } from "./perfil-escrito.ts";

export interface ParaElegir {
  readonly listas: ListasDelPerfil;
  readonly requisitos: readonly Requisito[];
}

/** Las listas del país, o null si no bajaron: entonces se ven y se guardan los datos básicos. */
export async function paraElegir(pais: string): Promise<ParaElegir | null> {
  const [listas, requisitos] = await Promise.all([
    pedir<ListasDelPerfil>(`/api/talento/publico/paises/${pais}/perfil`),
    pedir<ListaDeRequisitos>(`/api/talento/publico/paises/${pais}/requisitos`),
  ]);
  if (!listas.ok || !requisitos.ok || listas.datos.opciones.length === 0) return null;
  return { listas: listas.datos, requisitos: requisitos.datos.requisitos };
}

export interface OpcionConNombre {
  readonly codigo: string;
  readonly nombre: string;
}
type Retiradas = NonNullable<Perfil["retiradas"]>;

/** Las opciones de una lista, y al final las que la persona tiene y ya no se ofrecen a nadie más. */
export function opcionesDe(
  para: ParaElegir,
  lista: ListaDelPerfil,
  retiradas: Retiradas = [],
): readonly OpcionConNombre[] {
  return [...para.listas.opciones, ...retiradas].filter((o) => o.lista === lista);
}

/** Un grupo de casillas de «Lo que sabe hacer». El oficio va por su código; null es «en cualquier trabajo». */
export interface GrupoDeSaber {
  readonly de: { readonly oficio: string } | "comun" | "marcado";
  readonly opciones: readonly OpcionConNombre[];
}

/**
 * Las casillas de «Lo que sabe hacer»: lo de cualquier trabajo, lo de cada oficio que busca (cada cosa una sola
 * vez) y, al final, lo que ya había marcado y no es de esos oficios: cambiar de oficio no se lo quita.
 */
export function gruposDeSaber(
  para: ParaElegir,
  oficios: readonly string[],
  marcado: readonly string[],
  retiradas: Retiradas = [],
): readonly GrupoDeSaber[] {
  const vistos = new Set<string>();
  const nuevos = (cuales: (r: Requisito) => boolean) =>
    para.requisitos.filter((r) => {
      if (!r.vaEnElPerfil || !cuales(r) || vistos.has(r.codigo)) return false;
      vistos.add(r.codigo);
      return true;
    });
  const grupos: GrupoDeSaber[] = [
    { de: "comun", opciones: nuevos((r) => r.oficios.length === 0) },
    ...oficios.map((oficio) => ({
      de: { oficio },
      opciones: nuevos((r) => r.oficios.includes(oficio)),
    })),
    {
      de: "marcado",
      opciones: [...para.requisitos, ...retiradas.filter((r) => r.lista === "sabe_hacer")].filter(
        (r) => marcado.includes(r.codigo) && !vistos.has(r.codigo),
      ),
    },
  ];
  return grupos.filter((g) => g.opciones.length > 0);
}

/**
 * Lo escrito, como lo recibirá el negocio si se guarda y se postula: el nombre de cada opción, en el orden de su
 * lista, y sin lo que no se llenó. Nunca el celular, la fecha de nacimiento ni el correo.
 */
export function copiaDeLoEscrito(
  { valores, listas, trabajos, nombresDeDistritos }: Escrito,
  para: ParaElegir | null,
  retiradas: Retiradas = [],
): Copia {
  const oNada = (v: string) => (v.trim() === "" ? null : v.trim());
  const basica: Copia = {
    nombre: oNada(valores.nombre),
    distrito: oNada(valores.distrito),
    oficios: [...listas.oficios],
    experiencia: oNada(valores.experiencia),
    presentacion: oNada(valores.presentacion),
  };
  if (!para) return basica;
  const nombre = (lista: ListaDelPerfil, codigo: string) =>
    opcionesDe(para, lista, retiradas).find((o) => o.codigo === codigo)?.nombre;
  const varios = (lista: ListaDelPerfil, elegidos: readonly string[]) =>
    opcionesDe(para, lista, retiradas)
      .filter((o) => elegidos.includes(o.codigo))
      .map((o) => o.nombre);
  const con = <C extends keyof Copia>(campo: C, valor: Copia[C]) =>
    valor === undefined || (Array.isArray(valor) && valor.length === 0) ? {} : { [campo]: valor };
  return {
    ...basica,
    ...con("estudios", nombre("estudios", valores.estudios)),
    ...con("aniosDeExperiencia", nombre("anios_de_experiencia", valores.aniosDeExperiencia)),
    ...con(
      "trabajosAnteriores",
      valores.aniosDeExperiencia === SIN_EXPERIENCIA
        ? []
        : trabajos.filter(trabajoCompleto).map((t) => ({
            oficio: t.oficio,
            negocio: nombre("tipo_de_negocio", t.negocio) ?? "",
            tiempo: nombre("tiempo", t.tiempo) ?? "",
          })),
    ),
    ...con("horarios", varios("horario", listas.horarios)),
    ...con("jornadas", varios("jornada", listas.jornadas)),
    ...con(
      "distritosDondePuede",
      listas.distritosDondePuede.flatMap((c) => nombresDeDistritos[c] ?? []),
    ),
    ...con(
      "sabeHacer",
      [...para.requisitos, ...retiradas.filter((r) => r.lista === "sabe_hacer")]
        .filter((r) => listas.sabeHacer.includes(r.codigo))
        .map((r) => r.nombre),
    ),
    ...(valores.puedeEmpezarYa === "" ? {} : { puedeEmpezarYa: true as const }),
  };
}
