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

const { lineasDe, revisar } = await import("./requisitos.ts");

// 2. Cada herramienta, con su propia orden. Corepack no baja nada aquí: si pnpm
// no está ya en la computadora, se informa en vez de bajarlo en silencio.
// Un programa que no existe da null. Uno que existe pero sale con error (git
// cuando falta aceptar la licencia de Xcode) da lo primero que contestó, para
// no decir «no se encontró» de algo que sí está.
function correr([programa, ...argumentos]) {
  try {
    return execFileSync(programa, argumentos, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 15_000,
      shell: process.platform === "win32",
      env: { ...process.env, COREPACK_ENABLE_NETWORK: "0", COREPACK_ENABLE_DOWNLOAD_PROMPT: "0" },
    });
  } catch (error) {
    // En Windows corre a través de la consola, que no dice ENOENT: cuando no
    // reconoce la orden sale con 9009.
    if (error.code === "ENOENT" || (process.platform === "win32" && error.status === 9009)) {
      return null;
    }
    const texto = `${error.stderr ?? ""}\n${error.stdout ?? ""}`;
    const primera = texto
      .split("\n")
      .map((linea) => linea.trim())
      .find((linea) => linea !== "");
    return { noResponde: primera ?? String(error.message).split("\n")[0] };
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
  for (const linea of lineasDe(r)) console.log(linea);
}

const frenan = resultados.filter((r) => r.frena);
if (frenan.length > 0) {
  const nombres = frenan.map((r) => r.herramienta.nombre).join(", ");
  console.error(`\nFalta, o no responde, lo obligatorio: ${nombres}. No se sigue hasta que esté.`);
  console.error("Cuando lo tenga, corra de nuevo «pnpm install» o «pnpm preparar».\n");
  process.exit(1);
}
console.log("\nEstá todo lo obligatorio. Puede seguir.\n");
