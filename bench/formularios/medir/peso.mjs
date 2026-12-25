// Pesa cada librería en Hermes, sin aparato. Exporta la app tres veces con
// «expo export» (que arma el JavaScript y lo convierte al código de bytes de
// Hermes, como al compilar la app): con el formulario a mano, con React Hook
// Form y con TanStack Form. Lo que pesa cada librería es lo que su versión
// suma sobre la del formulario a mano, que ya trae React, React Native, Zod y
// el catálogo de textos.
//
// Con el mapa de cada exportación comprueba además que cada versión trae solo
// su librería: si Metro dejara las dos, la resta no diría nada.
//
// Escribe ../resultados/formularios-peso.json.

import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const carpeta = fileURLToPath(new URL("../", import.meta.url));
const salida = join(carpeta, "salida/peso");
const VERSIONES = ["a-mano", "rhf", "tanstack"];
const PLATAFORMAS = ["android", "ios"];
/** Los paquetes que se cuentan en cada exportación. */
const PAQUETES = [
  "react-hook-form",
  "@hookform/resolvers",
  "@standard-schema/utils",
  "@tanstack/react-form",
  "@tanstack/form-core",
  "@tanstack/react-store",
  "@tanstack/store",
  "@tanstack/pacer-lite",
  "@tanstack/devtools-event-client",
  "zod",
];
const DE_CADA_UNA = {
  "a-mano": [],
  rhf: ["react-hook-form", "@hookform/resolvers", "@standard-schema/utils"],
  tanstack: PAQUETES.filter((p) => p.startsWith("@tanstack/")),
};

const version = (paquete) =>
  JSON.parse(readFileSync(join(carpeta, "node_modules", paquete, "package.json"), "utf8")).version;

function buscar(dir, termina) {
  for (const nombre of readdirSync(dir, { recursive: true })) {
    if (String(nombre).endsWith(termina)) return join(dir, String(nombre));
  }
  throw new Error(`No hay ningún archivo «${termina}» en ${dir}`);
}

function exportar(cual, plataforma) {
  const destino = join(salida, `${cual}-${plataforma}`);
  rmSync(destino, { recursive: true, force: true });
  console.log(`Exportando ${cual} para ${plataforma}…`);
  const corrida = spawnSync(
    "npx",
    ["expo", "export", "--platform", plataforma, "--output-dir", destino, "--source-maps", "--clear"],
    {
      cwd: carpeta,
      encoding: "utf8",
      env: {
        ...process.env,
        EXPO_PUBLIC_SOLO: cual,
        NODE_ENV: "production",
        EXPO_NO_TELEMETRY: "1",
        CI: "1",
      },
    },
  );
  if (corrida.status !== 0) {
    console.error(corrida.stdout, corrida.stderr);
    process.exit(1);
  }
  const paquete = readFileSync(buscar(destino, ".hbc"));
  const mapa = JSON.parse(readFileSync(buscar(destino, ".map"), "utf8"));
  const modulos = {};
  for (const fuente of mapa.sources) {
    const dePaquete = PAQUETES.find((p) => fuente.includes(`node_modules/${p}/`));
    if (dePaquete !== undefined) modulos[dePaquete] = (modulos[dePaquete] ?? 0) + 1;
  }
  return {
    bytes: paquete.length,
    gzip: gzipSync(paquete).length,
    // Todo archivo de código de bytes de Hermes empieza con el mismo número.
    esDeHermes: paquete.readBigUInt64LE(0) === 0x1f1903c103bc1fc6n,
    modulosEnTotal: mapa.sources.length,
    modulosPorPaquete: modulos,
  };
}

const plataformas = {};
const fallas = [];
for (const plataforma of PLATAFORMAS) {
  const medido = {};
  for (const cual of VERSIONES) medido[cual] = exportar(cual, plataforma);
  for (const cual of VERSIONES) {
    const m = medido[cual];
    if (!m.esDeHermes) fallas.push(`${cual} (${plataforma}) no es código de bytes de Hermes`);
    for (const paquete of PAQUETES.filter((p) => p !== "zod")) {
      const debeEstar = DE_CADA_UNA[cual].includes(paquete);
      const esta = (m.modulosPorPaquete[paquete] ?? 0) > 0;
      // Lo que una librería ya no usa puede no entrar; lo ajeno no puede estar.
      if (esta && !debeEstar) fallas.push(`${cual} (${plataforma}) trae ${paquete}`);
    }
    if (cual !== "a-mano" && !DE_CADA_UNA[cual].some((p) => (m.modulosPorPaquete[p] ?? 0) > 0)) {
      fallas.push(`${cual} (${plataforma}) no trae su librería`);
    }
    m.masQueAMano =
      cual === "a-mano"
        ? null
        : { bytes: m.bytes - medido["a-mano"].bytes, gzip: m.gzip - medido["a-mano"].gzip };
  }
  plataformas[plataforma] = medido;
}

const resultado = {
  fecha: new Date().toISOString(),
  comoSeMide:
    "«expo export» de la app con una sola versión del formulario (EXPO_PUBLIC_SOLO), sin aparato. El archivo .hbc es el código de bytes de Hermes que viaja dentro de la app. El peso de cada librería es lo que su versión suma sobre la del formulario a mano. El gzip es una idea de lo que suma a la descarga.",
  versiones: Object.fromEntries(
    ["expo", "react-native", "hermes-compiler", ...PAQUETES].map((p) => [p, version(p)]),
  ),
  queTraeCadaUna: DE_CADA_UNA,
  plataformas,
  cadaVersionTraeSoloSuLibreria: fallas.length === 0,
  fallas,
};
const destino = join(carpeta, "../resultados/formularios-peso.json");
writeFileSync(destino, `${JSON.stringify(resultado, null, 2)}\n`);
console.log(`Escrito: ${destino}`);
for (const plataforma of PLATAFORMAS) {
  console.log(plataforma);
  console.table(
    Object.fromEntries(
      VERSIONES.map((cual) => {
        const m = plataformas[plataforma][cual];
        return [
          cual,
          {
            "bytes (.hbc)": m.bytes,
            gzip: m.gzip,
            "más que a mano": m.masQueAMano?.bytes ?? 0,
            "más que a mano (gzip)": m.masQueAMano?.gzip ?? 0,
            módulos: m.modulosEnTotal,
          },
        ];
      }),
    ),
  );
}
if (fallas.length > 0) {
  console.error(fallas.join("\n"));
  process.exit(1);
}
