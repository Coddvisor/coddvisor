// El gancho «plan antes del código», tal como lo corre Claude Code antes de
// cada herramienta que escribe un archivo (.claude/settings.json). Las reglas
// están en plan-reglas.ts, con sus pruebas en herramientas/plan-gancho.test.ts.
//   - negar: sale con el código 2 y dice por qué en la salida de errores. La
//     sesión lo lee y no escribe el archivo.
//   - seguir: no dice nada, y decide el permiso de siempre.
// Si algo falla aquí adentro, niega, como la pared. Si ni siquiera arranca, el
// ajuste lo corre con "onFailure": "block" y con «|| exit 2»: también niega.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { decidirPlan } from "./plan-reglas.ts";

const CAMBIAR =
  "Si cree que el gancho se equivoca, dígaselo a un administrador del repositorio: se cambia en .claude/hooks/plan-reglas.ts, con su prueba, como dice arquitectura/bases/06-antes-de-unir.md.";

function git(dir, args) {
  try {
    return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return null;
  }
}

// La carpeta existente más cercana, para un archivo nuevo en una carpeta nueva.
function existente(ruta) {
  let actual = ruta;
  while (!existsSync(actual)) {
    const arriba = path.dirname(actual);
    if (arriba === actual) return actual;
    actual = arriba;
  }
  return actual;
}

const ambiente = {
  // La carpeta de arriba que tiene .git (una carpeta, o un archivo en una copia
  // de trabajo). Sin git: si git falla, igual se sabe qué copia es, y el gancho niega.
  raizDe: (dir) => {
    let actual = existente(dir);
    for (;;) {
      if (existsSync(path.join(actual, ".git"))) return actual;
      const arriba = path.dirname(actual);
      if (arriba === actual) return null;
      actual = arriba;
    }
  },
  // Los enlaces resueltos y las mayúsculas del disco en lo que existe; lo que
  // falta se agrega tal cual.
  real: (ruta) => {
    const base = existente(ruta);
    let verdadera = base;
    try {
      verdadera = realpathSync.native(base);
    } catch {
      // Si no se puede resolver, se usa como viene.
    }
    return path.join(verdadera, path.relative(base, ruta));
  },
  leer: (ruta) => {
    try {
      return readFileSync(ruta, "utf8");
    } catch {
      return null;
    }
  },
  leerEnMain: (raiz, ruta) => git(raiz, ["show", `origin/main:${ruta}`]),
  rama: (raiz) => git(raiz, ["branch", "--show-current"])?.trim() || null,
  hoy: () => new Date().toISOString().slice(0, 10),
};

function negar(motivo) {
  process.stderr.write(`Plan antes del código: ${motivo}\n${CAMBIAR}\n`);
  process.exitCode = 2;
}

try {
  let texto = "";
  for await (const trozo of process.stdin) texto += trozo;
  let entrada = null;
  try {
    entrada = JSON.parse(texto);
  } catch {
    // Una entrada que no se entiende se niega más abajo.
  }
  const respuesta = decidirPlan(entrada, ambiente);
  if (respuesta.decision === "negar") negar(respuesta.motivo);
} catch (error) {
  negar(`el gancho falló al revisar (${error instanceof Error ? error.message : String(error)}). Por seguridad, no deja pasar.`);
}
