// Arma la página de la brújula en una carpeta, para publicarla como artefacto
// (arquitectura/brujula/LEEME.md, «Cómo se actualiza la página»).
//
//   node herramientas/brujula-pagina.mjs <carpeta de salida>
//
// Escribe index.html (copia de arquitectura/brujula/pagina.html),
// brujula.json (las secciones), cambios.json (lo que cambió en la carpeta,
// según git) y portada.json (la misión y los planes leídos de la brújula, las
// cifras de arquitectura/brujula/portada.json y lo que falta decidir). Si una
// cifra de la portada ya no está en su sección, se detiene sin escribir nada. Las notas de investigación privadas no viven en el repositorio:
// la página las muestra solo si el artefacto ya tiene su notas.json.

import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const { armarPortada, armarSecciones, FORMATO_DEL_LOG, leerCambios, listarPendientes } =
  await import("./brujula-pagina.ts");

const salida = process.argv[2];
if (!salida) {
  console.error("Falta la carpeta de salida: node herramientas/brujula-pagina.mjs <carpeta>");
  process.exit(1);
}

const raiz = fileURLToPath(new URL("../", import.meta.url));
const carpeta = join(raiz, "arquitectura", "brujula");
const git = (...args) => execFileSync("git", args, { cwd: raiz, encoding: "utf8" }).trim();

// La dirección del repositorio sale del remoto, no se escribe aquí.
const repositorio = git("remote", "get-url", "origin")
  .replace(/^git@github\.com:/, "https://github.com/")
  .replace(/\.git$/, "");

const archivos = readdirSync(carpeta)
  .filter((n) => n.endsWith(".md"))
  .map((nombre) => ({ nombre, texto: readFileSync(join(carpeta, nombre), "utf8") }));

const secciones = armarSecciones(archivos, repositorio);
const cambios = leerCambios(
  git("log", "--date=short", FORMATO_DEL_LOG, "--", "arquitectura/brujula"),
);

const { portada, errores } = armarPortada(
  secciones,
  JSON.parse(readFileSync(join(carpeta, "portada.json"), "utf8")),
);
if (errores.length > 0) {
  console.error(`La portada no coincide con la brújula:\n- ${errores.join("\n- ")}`);
  process.exit(1);
}

const destino = resolve(salida);
mkdirSync(destino, { recursive: true });
const unoPorLinea = (lista) => `[\n${lista.map((x) => JSON.stringify(x)).join(",\n")}\n]\n`;
writeFileSync(join(destino, "brujula.json"), unoPorLinea(secciones));
writeFileSync(join(destino, "cambios.json"), unoPorLinea(cambios));
writeFileSync(
  join(destino, "portada.json"),
  `${JSON.stringify({ ...portada, pendientes: listarPendientes(secciones) }, null, 1)}\n`,
);
copyFileSync(join(carpeta, "pagina.html"), join(destino, "index.html"));

console.log(
  `La página está en ${destino}: ${secciones.length} secciones y ${cambios.length} cambios. Publíquela con los cuatro archivos.`,
);
