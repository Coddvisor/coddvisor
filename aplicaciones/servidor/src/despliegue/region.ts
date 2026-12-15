// La región de los datos de Talento (RNF-PRI-04, R9 T42). Los datos de las
// personas viven en São Paulo; el flujo que publica Talento se niega si el
// proyecto de Supabase está en otro lugar.
//
// Promete: `comprobarLaRegion` devuelve la región solo si el proyecto real (lo
// que dice Supabase, no lo que dice una variable) está en una región de
// REGIONES_DE_LOS_DATOS y es la misma que declara TALENTO_REGION. Si falta una
// variable, si Supabase no responde o si algo no cuadra, lanza un error que
// empieza por lo que falló y termina diciendo que no se publica. Nunca incluye
// el token en un mensaje.
// Asume: Node con fetch (el flujo lo corre sin instalar nada) y que
// `GET /v1/projects/{ref}` de la API de administración de Supabase trae el
// campo `region` [proveedor: supabase.com/docs/reference/api/v1-get-project].
//
// Si Supabase no responde, el flujo no publica: no se pierde ningún dato, solo
// se espera y se vuelve a correr.

/**
 * Las regiones donde pueden vivir los datos de Talento: São Paulo. Es una
 * decisión de privacidad (RNF-PRI-04), no un valor que cambie por corrida:
 * abrir otra región es una decisión de la fundadora que cambia esta lista, con
 * su prueba, a la vista.
 */
export const REGIONES_DE_LOS_DATOS: readonly string[] = ["sa-east-1"];

/** La referencia de un proyecto de Supabase: 20 letras minúsculas. */
const REFERENCIA_DE_PROYECTO = /^[a-z]{20}$/;

const NO_SE_PUBLICA = "No se publica nada.";

/** Cuánto espera el flujo la respuesta de Supabase: si no llega, no se publica. */
const ESPERA_A_SUPABASE_MS = 15_000;

export type Pedir = (
  url: string,
  init: { headers: Record<string, string>; signal?: AbortSignal },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/** La región declarada tiene que ser la real, y las dos de la lista de arriba. */
export function revisarLaRegion({ declarada, real }: { declarada: string; real: string }): string {
  if (declarada === "") throw new Error(`Falta la variable TALENTO_REGION. ${NO_SE_PUBLICA}`);
  const permitidas = REGIONES_DE_LOS_DATOS.join(", ");
  if (!REGIONES_DE_LOS_DATOS.includes(declarada))
    throw new Error(
      `La región declarada en TALENTO_REGION es «${declarada}», y los datos de Talento solo pueden vivir en ${permitidas}. ${NO_SE_PUBLICA}`,
    );
  if (real !== declarada)
    throw new Error(
      `El proyecto de Supabase está en «${real}» y TALENTO_REGION dice «${declarada}»: los datos de Talento solo pueden vivir en ${permitidas}. ${NO_SE_PUBLICA}`,
    );
  return real;
}

/** La región del proyecto, según Supabase. Si no se puede saber, lanza. */
export async function regionDelProyecto({
  proyecto,
  token,
  pedir = fetch as unknown as Pedir,
}: {
  proyecto: string;
  token: string;
  pedir?: Pedir;
}): Promise<string> {
  // La referencia entra en una dirección: solo la forma que Supabase da.
  if (!REFERENCIA_DE_PROYECTO.test(proyecto))
    throw new Error(
      `TALENTO_SUPABASE_PROYECTO no es la referencia de un proyecto de Supabase (20 letras minúsculas). ${NO_SE_PUBLICA}`,
    );
  if (token === "") throw new Error(`Falta el secreto SUPABASE_ACCESS_TOKEN. ${NO_SE_PUBLICA}`);
  const noSePudo = (motivo: string) =>
    new Error(
      `No se pudo confirmar la región del proyecto en Supabase (${motivo}). ${NO_SE_PUBLICA}`,
    );
  let respuesta: Awaited<ReturnType<Pedir>>;
  try {
    respuesta = await pedir(`https://api.supabase.com/v1/projects/${proyecto}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(ESPERA_A_SUPABASE_MS),
    });
  } catch {
    // El mensaje de la red puede traer el encabezado: no se copia.
    throw noSePudo("no respondió");
  }
  if (!respuesta.ok) throw noSePudo(`respondió ${respuesta.status}`);
  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch {
    throw noSePudo("su respuesta no se pudo leer");
  }
  const region = (cuerpo as { region?: unknown } | null)?.region;
  if (typeof region !== "string" || region === "") throw noSePudo("su respuesta no trae la región");
  return region;
}

/** Lo que corre el flujo: las tres variables, la pregunta a Supabase y la revisión. */
export async function comprobarLaRegion({
  entorno,
  pedir,
}: {
  entorno: Readonly<Record<string, string | undefined>>;
  pedir?: Pedir;
}): Promise<string> {
  const declarada = entorno.TALENTO_REGION ?? "";
  // Antes de preguntar: una región declarada fuera de la lista se niega sin salir a la red.
  if (declarada === "" || !REGIONES_DE_LOS_DATOS.includes(declarada))
    revisarLaRegion({ declarada, real: "" });
  const real = await regionDelProyecto({
    proyecto: entorno.TALENTO_SUPABASE_PROYECTO ?? "",
    token: entorno.SUPABASE_ACCESS_TOKEN ?? "",
    ...(pedir ? { pedir } : {}),
  });
  return revisarLaRegion({ declarada, real });
}
