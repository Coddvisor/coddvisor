// Qué se ofrece en cada lista de Mi perfil (RF-TAL-53 y RF-TAL-30). Aquí también se arma, con lo escrito, la
// misma copia que recibirá el negocio (empleo.copia_del_perfil): la vista previa y la ficha leen lo mismo.
import type {
  Copia,
  ListaDelPerfil,
  Perfil,
  Requisito,
  TrabajoAnterior,
} from "@coddvisor/empleo/contratos";
import { SIN_EXPERIENCIA } from "@coddvisor/empleo/contratos/valores";
import type { ParaElegir } from "./lo-que-se-elige.ts";
import { type Escrito, trabajoCompleto } from "./perfil-escrito.ts";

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
  const activas = para.listas.opciones.filter((o) => o.lista === lista);
  // Una recién retirada puede venir en las dos: las listas del país quedan un rato en la caché.
  const ya = new Set(activas.map((o) => o.codigo));
  return [...activas, ...retiradas.filter((o) => o.lista === lista && !ya.has(o.codigo))];
}

/** Los requisitos del país y, al final, los retirados que la persona ya había marcado, cada uno una vez. */
function todoLoQueSabe(para: ParaElegir, retiradas: Retiradas): readonly OpcionConNombre[] {
  const ya = new Set(para.requisitos.map((r) => r.codigo));
  return [
    ...para.requisitos,
    ...retiradas.filter((r) => r.lista === "sabe_hacer" && !ya.has(r.codigo)),
  ];
}

/**
 * Un trabajo anterior después de cambiarle algo. Lo que Coddvisor retiró de una lista vale solo en el trabajo tal
 * como se guardó: en uno cambiado queda por elegir, y la persona ve qué falta en vez de un guardado rechazado.
 */
export function trabajoCambiado(
  para: ParaElegir,
  trabajo: TrabajoAnterior,
  guardados: readonly TrabajoAnterior[],
): TrabajoAnterior {
  const esIgual = (g: TrabajoAnterior) =>
    g.oficio === trabajo.oficio && g.negocio === trabajo.negocio && g.tiempo === trabajo.tiempo;
  if (guardados.some(esIgual)) return trabajo;
  const vigente = (lista: ListaDelPerfil, codigo: string) =>
    opcionesDe(para, lista).some((o) => o.codigo === codigo) ? codigo : "";
  return {
    ...trabajo,
    negocio: vigente("tipo_de_negocio", trabajo.negocio),
    tiempo: vigente("tiempo", trabajo.tiempo),
  };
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
      opciones: todoLoQueSabe(para, retiradas).filter(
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
    // Con «Sin experiencia» no viaja lo que escribió antes de sus trabajos, como en empleo.copia_del_perfil.
    experiencia: valores.aniosDeExperiencia === SIN_EXPERIENCIA ? null : oNada(valores.experiencia),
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
      todoLoQueSabe(para, retiradas)
        .filter((r) => listas.sabeHacer.includes(r.codigo))
        .map((r) => r.nombre),
    ),
    ...(valores.puedeEmpezarYa === "" ? {} : { puedeEmpezarYa: true as const }),
  };
}
