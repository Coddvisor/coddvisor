// RF-TAL-48: los puestos que arman un aviso, como dato de cada país. El Perú los
// escribe en paquetes/paises/pe/puestos.json; herramientas/puestos-de-paises.mjs deja
// un archivo por país en generado/, y la página baja solo el del negocio, sin nombrar
// ningún país. Un dato mal escrito frena con el país en el error (PL-04).

/** Un puesto de la lista: elegirlo llena el nombre, el oficio y las tareas del aviso. */
export interface Puesto {
  readonly codigo: string;
  readonly nombre: string;
  /** Con qué otros nombres se busca. No se publican. */
  readonly otros?: readonly string[];
  readonly area: string;
  /** El oficio de Talento al que va, del catálogo de la base. */
  readonly oficio: string;
  /** Las suyas. Sin ellas, usa las de su área. */
  readonly tareas?: readonly string[];
}

export interface PuestosDePais {
  readonly areas: Readonly<Record<string, { nombre: string; tareas: readonly string[] }>>;
  readonly puestos: readonly Puesto[];
  /** Los códigos de los que se ofrecen sin escribir, en su orden. */
  readonly frecuentes: readonly string[];
}

/** Las tareas de un puesto como van en el aviso: una por línea. */
export function tareasDelPuesto(datos: PuestosDePais, puesto: Puesto): string {
  return (puesto.tareas ?? datos.areas[puesto.area]?.tareas ?? []).join("\n");
}

function frenar(pais: string, que: string): never {
  throw new Error(`Puestos del país «${pais}»: ${que}.`);
}

function esObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

const CODIGO = /^[a-z][a-z0-9-]*$/;
const conTexto = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

function leerFrases(v: unknown, pais: string, donde: string): string[] {
  if (!Array.isArray(v) || v.length === 0 || !v.every(conTexto)) {
    frenar(pais, `«${donde}» es una lista con al menos una frase`);
  }
  return v;
}

/** Lee y revisa el dato de un país; si algo falta, sobra o se repite, frena. */
export function leerPuestosDePais(crudo: unknown, pais: string): PuestosDePais {
  if (!esObjeto(crudo) || !esObjeto(crudo.areas)) frenar(pais, "lleva «areas» y «puestos»");
  const areas: Record<string, { nombre: string; tareas: string[] }> = {};
  for (const [clave, area] of Object.entries(crudo.areas)) {
    if (!esObjeto(area) || !conTexto(area.nombre)) frenar(pais, `el área «${clave}» va con nombre`);
    areas[clave] = {
      nombre: area.nombre,
      tareas: leerFrases(area.tareas, pais, `areas.${clave}.tareas`),
    };
  }
  if (!Array.isArray(crudo.puestos) || crudo.puestos.length === 0) frenar(pais, "no trae puestos");
  const codigos = new Set<string>();
  const nombres = new Set<string>();
  const puestos = crudo.puestos.map((p: unknown): Puesto => {
    if (!esObjeto(p) || typeof p.codigo !== "string" || !CODIGO.test(p.codigo)) {
      frenar(pais, "un puesto no tiene su código");
    }
    const { codigo, nombre, area, oficio } = p;
    if (!conTexto(nombre) || !conTexto(area) || !conTexto(oficio)) {
      frenar(pais, `a «${codigo}» le falta su nombre, su área o su oficio`);
    }
    if (areas[area] === undefined) frenar(pais, `el área de «${codigo}» no existe: «${area}»`);
    if (codigos.has(codigo) || nombres.has(nombre.toLowerCase())) {
      frenar(pais, `el puesto «${codigo}» o su nombre se repite`);
    }
    codigos.add(codigo);
    nombres.add(nombre.toLowerCase());
    return {
      codigo,
      nombre,
      ...(p.otros === undefined ? {} : { otros: leerFrases(p.otros, pais, `${codigo}.otros`) }),
      area,
      oficio,
      ...(p.tareas === undefined ? {} : { tareas: leerFrases(p.tareas, pais, `${codigo}.tareas`) }),
    };
  });
  const frecuentes = leerFrases(crudo.frecuentes, pais, "frecuentes");
  for (const f of frecuentes) {
    if (!codigos.has(f)) frenar(pais, `el frecuente «${f}» no es un puesto`);
  }
  return { areas, puestos, frecuentes };
}
