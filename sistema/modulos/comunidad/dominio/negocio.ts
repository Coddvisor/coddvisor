/**
 * Lo que los espacios de una publicación dicen de quien la escribió
 * (comunidad-etapa-2.md, sección 2). Código puro.
 *
 * El problema: la base solo deja mostrar del negocio de una persona lo que
 * comparten al menos el mínimo de perfiles (comunidad.descripcion_de y
 * comunidad.caso_de). Pero el espacio de un rubro o de una región también dice
 * algo de quien publica ahí. Luz, la única botica de Lima, se presenta como
 * «Dueña de un comercio en Lima»; si publica también en «Botica», la página
 * diría las dos cosas juntas: una botica en Lima, un solo perfil.
 *
 * Promete: lo que se dice del negocio de quien publicó sale junto a su
 * publicación solo si ya dice lo mismo que sus espacios: el rubro de un espacio
 * de rubro y la región de uno de región. Si no, se calla entero (rubro, rubro
 * amplio, región y tamaño), y queda el nombre y el rol. Se decide al mostrar,
 * con la descripción de hoy: si mañana el rubro deja de llegar al mínimo, la
 * publicación de ayer también deja de decirlo.
 * Asume: cada espacio viene del catálogo del país, con su rubro o su región; un
 * espacio que no está en el catálogo (undefined) se trata como uno que diría
 * algo, y la descripción se calla.
 */

/** Lo que se puede decir del negocio de una persona: cada parte puede faltar. */
export interface NegocioDescrito {
  readonly rubro: string | null;
  readonly rubroAmplio: string | null;
  readonly region: string | null;
  readonly tamano: string | null;
}

/** Lo que un espacio dice de quien publica en él: su rubro, su región, o nada (un tema). */
export interface LoQueDiceUnEspacio {
  readonly rubro: string | null;
  readonly region: string | null;
}

const NADA_DEL_NEGOCIO: NegocioDescrito = { rubro: null, rubroAmplio: null, region: null, tamano: null };

/** Si lo que dice un espacio ya está en la descripción: entonces mostrarlos juntos no agrega nada. */
function yaLoDice(negocio: NegocioDescrito, espacio: LoQueDiceUnEspacio | undefined): boolean {
  if (espacio === undefined) return false;
  const rubro = espacio.rubro === null || espacio.rubro === negocio.rubro;
  const region = espacio.region === null || espacio.region === negocio.region;
  return rubro && region;
}

/** Lo que se puede mostrar del negocio de quien publicó, junto a los espacios de su publicación. */
export function negocioJuntoASusEspacios(negocio: NegocioDescrito, espacios: readonly (LoQueDiceUnEspacio | undefined)[]): NegocioDescrito {
  if (!espacios.every((e) => yaLoDice(negocio, e))) return NADA_DEL_NEGOCIO;
  return { rubro: negocio.rubro, rubroAmplio: negocio.rubroAmplio, region: negocio.region, tamano: negocio.tamano };
}
