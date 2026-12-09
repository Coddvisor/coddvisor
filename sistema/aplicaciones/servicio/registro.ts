/**
 * Lo que el servicio escribe en su registro cuando algo falla.
 *
 * Quien atiende (las rutas, la comunidad, el repartidor de la base) le pasa el
 * fallo entero a anotarFallo, y el arranque de cada programa que se despliega
 * escribe solo resumenDelFallo(fallo). Así hay un solo lugar que decide qué sale
 * del servicio, y las pruebas de cada parte pueden mirar el fallo entero.
 *
 * El resumen lleva solo nombres: la clase del fallo, su código y, si viene de la
 * base, en qué tabla, columna y restricción falló; lo mismo de su causa. Nunca su
 * mensaje ni sus otros campos. La base repite en ellos lo que escribió la
 * persona: un valor que no es un uuid vuelve entero en el mensaje, y uno que no
 * es JSON, en el detalle y en dónde falló. Los registros de la función los lee
 * quien tenga acceso al proyecto de Supabase, y la persona no lo sabe.
 *
 * Cada pieza tiene que tener forma de nombre (letras, números y _). Si trae otra
 * cosa (un espacio, una @, un punto), no se escribe: aunque una librería ponga un
 * texto libre donde va un código, ese texto no llega al registro.
 */

/** Un nombre o un código (de Postgres, como 23505, o de JavaScript): letras, números, _ y $, de 1 a 63. */
const FORMA_DE_NOMBRE = /^[\p{L}\p{N}_][\p{L}\p{N}_$]{0,62}$/u;

/** Cuántas causas se siguen, una dentro de otra. Una causa que se cita a sí misma no deja el resumen sin fin. */
const CAUSAS_QUE_SE_SIGUEN = 4;

/** El campo del fallo, si es un texto con forma de nombre; si no, null. */
function nombreEn(fallo: object, campo: string): string | null {
  const valor: unknown = Reflect.get(fallo, campo);
  return typeof valor === "string" && FORMA_DE_NOMBRE.test(valor) ? valor : null;
}

/** El fallo en una línea, sin los datos de nadie: «PostgresError 23505 en esquema.tabla restricción nombre (por ...)». */
export function resumenDelFallo(fallo: unknown, causas: number = CAUSAS_QUE_SE_SIGUEN): string {
  if (typeof fallo !== "object" || fallo === null) return typeof fallo;
  const piezas = [fallo instanceof Error ? (nombreEn(fallo, "name") ?? "Error") : "objeto"];
  const codigo = nombreEn(fallo, "code");
  if (codigo !== null) piezas.push(codigo);
  const esquema = nombreEn(fallo, "schema_name");
  const tabla = nombreEn(fallo, "table_name");
  if (tabla !== null) piezas.push(`en ${esquema === null ? "" : `${esquema}.`}${tabla}`);
  const columna = nombreEn(fallo, "column_name");
  if (columna !== null) piezas.push(`columna ${columna}`);
  const restriccion = nombreEn(fallo, "constraint_name");
  if (restriccion !== null) piezas.push(`restricción ${restriccion}`);
  const causa: unknown = Reflect.get(fallo, "cause");
  if (causa !== undefined && causas > 0) piezas.push(`(por ${resumenDelFallo(causa, causas - 1)})`);
  return piezas.join(" ");
}
