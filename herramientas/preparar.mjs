// Revisa que esta computadora tenga lo que pide el monorepo
// (herramientas/equipo.json) y no deja seguir si falta algo obligatorio.
//
// Corre solo:
//   - antes de «pnpm install» (pnpm:devPreinstall en package.json): si falta
//     algo, no se instala nada;
//   - al comienzo de «pnpm verificar».
// A mano: «pnpm preparar» o «node herramientas/preparar.mjs».
//
// Está en JavaScript simple a propósito: tiene que poder correr con un Node
// viejo para decir que hay que cambiarlo. La lógica vive en requisitos.ts, que
// se carga recién cuando el Node alcanza.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const raiz = new URL("../", import.meta.url);
const leer = (ruta) => JSON.parse(readFileSync(new URL(ruta, raiz), "utf8"));
const paquete = leer("package.json");
const equipo = leer("herramientas/equipo.json");

// 1. Node, sin TypeScript todavía. Con un Node que no alcanza, requisitos.ts ni
// siquiera carga.
const minimo = String(paquete.engines.node).replace(/^>=/, "").split(".").map(Number);
const actual = process.versions.node.split(".").map(Number);
let alcanza = true;
for (let i = 0; i < 3; i++) {
  if (actual[i] !== minimo[i]) {
    alcanza = actual[i] > minimo[i];
    break;
  }
}
if (!alcanza) {
  const node = equipo.herramientas.find((h) => h.id === "node");
  console.error(`\n✗ Node.js ${process.versions.node}: el monorepo pide ${paquete.engines.node}.`);
  console.error(`  ${node ? node.instalar : ""}`);
  console.error("\nNo se instaló nada. Cambie Node y corra de nuevo «pnpm install».\n");
  process.exit(1);
}

const { revisar } = await import("./requisitos.ts");

// 2. Cada herramienta, con su propia orden. Corepack no baja nada aquí: si pnpm
// no está ya en la computadora, se informa en vez de bajarlo en silencio.
function correr([programa, ...argumentos]) {
  try {
    return execFileSync(programa, argumentos, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 15_000,
      shell: process.platform === "win32",
      env: { ...process.env, COREPACK_ENABLE_NETWORK: "0", COREPACK_ENABLE_DOWNLOAD_PROMPT: "0" },
    });
  } catch {
    return null;
  }
}

const encontradas = new Map(equipo.herramientas.map((h) => [h.id, correr(h.orden)]));
// Una herramienta con carpeta se pide desde que esa carpeta existe: las fases
// son capas, no el calendario.
const carpetas = new Set(
  equipo.herramientas
    .map((h) => h.carpeta)
    .filter((carpeta) => carpeta !== undefined && existsSync(new URL(carpeta, raiz))),
);
const resultados = revisar(equipo.herramientas, paquete, encontradas, carpetas);

// 3. Lo que vio, en una lista corta.
console.log("\nSu computadora para el monorepo de Coddvisor:\n");
for (const r of resultados) {
  const h = r.herramienta;
  const pide = r.regla ? ` (pide ${r.regla})` : "";
  if (r.estado === "bien") {
    console.log(`  ✓ ${h.nombre} ${r.encontrada}${pide}`);
  } else if (r.estado === "mas-adelante") {
    console.log(`    ${h.nombre}: hace falta cuando exista ${h.carpeta}/ (capa ${h.capa}).`);
  } else {
    const marca = r.frena ? "✗" : "!";
    const que = r.estado === "falta" ? "no se encontró" : `tiene ${r.encontrada}`;
    const tipo = h.obligatoria ? "Obligatoria" : "Recomendada";
    console.log(`  ${marca} ${h.nombre}: ${que}${pide}. ${tipo}: ${h.para}.`);
    console.log(`    Cómo: ${h.instalar}`);
  }
}

const frenan = resultados.filter((r) => r.frena);
if (frenan.length > 0) {
  const nombres = frenan.map((r) => r.herramienta.nombre).join(", ");
  console.error(`\nFalta lo obligatorio: ${nombres}. No se sigue hasta que esté.`);
  console.error("Cuando lo tenga, corra de nuevo «pnpm install» o «pnpm preparar».\n");
  process.exit(1);
}
console.log("\nEstá todo lo obligatorio. Puede seguir.\n");
