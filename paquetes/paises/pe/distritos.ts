// La lista oficial de distritos del Perú y cómo llega a la base (RF-TAL-32,
// R20 T19). Los datos, su fuente y su fecha viven en distritos.json.
//
// Contrato:
//   Promete: después de sembrar, los distritos activos del Perú son los de la
//     lista, cada uno con su provincia a la vista y sus nombres conocidos. Lo
//     que ya no está en ella queda inactivo, nunca borrado: los locales que lo
//     tienen lo conservan. Repetirla no cambia ninguna fila. Una lista que no
//     trae los que dice traer se niega entera: cortada por error, apagaría los
//     demás distritos sin que nadie lo note.
//   Asume: la lista manda. Para retirar o corregir un distrito se cambia la
//     lista, no la base: la siembra corre en cada despliegue. Lo único que
//     respeta es lo que una migración dejó «eliminado».
import lista from "./distritos.json" with { type: "json" };

export interface DistritoDeLaLista {
  /** El ubigeo: dos cifras del departamento, dos de la provincia y dos del distrito. */
  readonly codigo: string;
  readonly nombre: string;
  readonly provincia: string;
}

export interface ListaDeDistritosDelPais {
  /** En ISO 3166-1 de dos letras. */
  readonly pais: string;
  readonly fuente: string;
  /** La fecha que dice la fuente, no la de la descarga. */
  readonly fecha: string;
  /** Cuántos distritos trae. Va escrito aparte a propósito: si no cuadra, la lista llegó cortada. */
  readonly cuantos: number;
  readonly distritos: readonly DistritoDeLaLista[];
  /** Cómo llama la gente a un lugar sin que sea su nombre oficial: «Gamarra» para La Victoria. */
  readonly nombresConocidos: readonly { readonly codigo: string; readonly nombre: string }[];
}

/**
 * Nada de este archivo lee la lista al cargarse: así quien arma el servidor de
 * Talento, que toma del Perú solo el padrón, la deja fuera (unos 150 KB).
 */
export const LISTA_DE_DISTRITOS: ListaDeDistritosDelPais = lista;

/** Siembra la lista del Perú. Son dos sentencias, no una por distrito: la corrida real va y viene por la red. */
export async function sembrarDistritos(
  ejecutar: (sql: string, params: readonly unknown[]) => Promise<unknown>,
  {
    pais,
    fuente,
    fecha,
    cuantos,
    distritos,
    nombresConocidos,
  }: ListaDeDistritosDelPais = LISTA_DE_DISTRITOS,
): Promise<void> {
  if (distritos.length === 0 || distritos.length !== cuantos)
    throw new Error(
      `La lista de distritos de ${pais} dice traer ${cuantos} distritos y trae ${distritos.length}: no se sembró ninguno.`,
    );
  const otros = new Map<string, string[]>();
  for (const { codigo, nombre } of nombresConocidos)
    otros.set(codigo, [...(otros.get(codigo) ?? []), nombre]);
  const filas = JSON.stringify(
    distritos.map((d) => ({
      codigo: d.codigo,
      nombre: d.nombre,
      vista: `${d.nombre}, ${d.provincia}`,
      otros: otros.get(d.codigo) ?? [],
    })),
  );
  // Primero se desactiva lo que sale y lo que cambia de nombre: así cada nombre a
  // la vista queda libre para quien lo toma, también si dos se lo intercambian.
  // Lo que solo cambió de nombre vuelve a quedar activo en la segunda sentencia.
  // Va como texto y la base lo lee como JSON, igual que los medios de cobro.
  await ejecutar(
    `update nucleo.division_territorial d set estado = 'inactivo'
      where d.pais_codigo = $1 and d.estado = 'activo'
        and not exists (select 1 from jsonb_to_recordset($2::text::jsonb) as x(codigo text, vista text)
                         where x.codigo = d.codigo and lower(x.vista) = lower(d.nombre_a_la_vista))`,
    [pais, filas],
  );
  await ejecutar(
    `insert into nucleo.division_territorial as d
       (pais_codigo, codigo, nombre, nombre_a_la_vista, otros_nombres, fuente, fecha_de_la_fuente)
     select $1, x.codigo, x.nombre, x.vista, array(select jsonb_array_elements_text(x.otros)), $3, $4::text::date
       from jsonb_to_recordset($2::text::jsonb) as x(codigo text, nombre text, vista text, otros jsonb)
     on conflict (pais_codigo, codigo) do update
       set nombre = excluded.nombre, nombre_a_la_vista = excluded.nombre_a_la_vista,
           otros_nombres = excluded.otros_nombres, fuente = excluded.fuente,
           fecha_de_la_fuente = excluded.fecha_de_la_fuente, estado = 'activo'
       where d.estado <> 'eliminado'
         and (d.nombre, d.nombre_a_la_vista, d.otros_nombres, d.fuente, d.fecha_de_la_fuente, d.estado)
         is distinct from
         (excluded.nombre, excluded.nombre_a_la_vista, excluded.otros_nombres, excluded.fuente,
          excluded.fecha_de_la_fuente, 'activo')`,
    [pais, filas, fuente, fecha],
  );
}
