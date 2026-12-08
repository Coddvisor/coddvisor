// El puerto del servidor de una prueba de punta a punta. Si la variable lo da,
// se usa ese; si no, se pide uno libre al sistema, para que dos copias del
// repositorio corran a la vez sin chocar. Se pide en otro proceso porque la
// configuración de Playwright se lee sin await.
import { execFileSync } from "node:child_process";

const PEDIR_UNO =
  "const s=require('node:net').createServer();s.listen(0,'localhost',()=>{process.stdout.write(String(s.address().port));s.close()})";

/** Un puerto que nadie usa ahora en localhost. */
export function puertoLibre(): number {
  return Number(execFileSync(process.execPath, ["-e", PEDIR_UNO], { encoding: "utf8" }));
}

/**
 * El puerto de la variable `nombre`; si no está, uno libre, que queda en la
 * variable para que los procesos hijos (el servidor y los trabajadores de la
 * prueba) usen el mismo.
 */
export function puertoDeLaPrueba(nombre: string, entorno: NodeJS.ProcessEnv = process.env): number {
  const dado = Number(entorno[nombre]);
  if (Number.isInteger(dado) && dado > 0 && dado < 65536) return dado;
  const puerto = puertoLibre();
  entorno[nombre] = String(puerto);
  return puerto;
}
