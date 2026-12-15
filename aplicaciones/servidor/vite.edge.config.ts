// Empaqueta el servidor en un solo archivo para el motor de Supabase (R9,
// decisión 1). Se arma desde el árbol de pnpm: lleva las mismas versiones que
// prueban las pruebas. Solo quedan afuera los módulos node:, que el motor trae.
// Lo publica `pnpm empaquetar-motor`; las pruebas del motor arman el suyo con
// configuracionDelMotor, la misma configuración.
import { builtinModules, createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type InlineConfig, type Plugin } from "vite";

/**
 * El tope de tamaño de una función de Supabase ya empaquetada: 20 MB
 * (supabase.com/docs/guides/functions/limits). Hoy el paquete pesa unos 3 MB.
 */
export const TOPE_DEL_PAQUETE_EN_BYTES = 20 * 1024 * 1024;

/**
 * Lo que Node trae como global y el motor de Supabase no (probado con
 * edge-runtime v1.74.3): Buffer, que usan las librerías, y setImmediate y
 * clearImmediate, que usa postgres.js. Va al principio del paquete.
 */
export const LO_QUE_EL_MOTOR_NO_TRAE = [
  'import { Buffer } from "node:buffer";',
  'import { clearImmediate, setImmediate } from "node:timers";',
].join("\n");

const deNode = new Set(builtinModules);

/** Todo módulo de Node queda afuera y con su prefijo node:, que el motor exige. */
const modulosDeNode: Plugin = {
  name: "modulos-de-node",
  enforce: "pre",
  resolveId(id) {
    const nombre = id.replace(/^node:/, "");
    if (!deNode.has(nombre) && !deNode.has(nombre.split("/")[0] ?? "")) return null;
    return { id: `node:${nombre}`, external: true };
  },
};

const raiz = fileURLToPath(new URL(".", import.meta.url));

/**
 * En el motor, postgres.js habla con la base por las conexiones de Deno y no
 * por node:net, que entrega mal una lectura de 64 KB (src/edge/enchufes-de-deno.ts).
 * Para eso se usa la entrada de postgres.js para Cloudflare Workers (su
 * condición workerd), que pide las conexiones a cloudflare:sockets, y
 * cloudflare:sockets es enchufes-de-deno.ts. Solo cambia postgres.js: las
 * demás librerías se arman igual que antes.
 */
const conexionesDelMotor = [
  {
    find: /^postgres$/,
    replacement: join(dirname(createRequire(import.meta.url).resolve("postgres")), "cf.js"),
  },
  { find: /^cloudflare:sockets$/, replacement: join(raiz, "src/edge/enchufes-de-deno.ts") },
];

/** La configuración del paquete: entrada es el arranque; carpeta, donde queda index.js. */
export function configuracionDelMotor(entrada: string, carpeta: string): InlineConfig {
  return {
    configFile: false,
    root: raiz,
    logLevel: "warn",
    plugins: [modulosDeNode],
    resolve: { alias: conexionesDelMotor },
    ssr: { noExternal: true, target: "node" },
    build: {
      ssr: entrada,
      outDir: carpeta,
      emptyOutDir: true,
      target: "es2023",
      // Sin achicar: los errores del registro dicen la línea de verdad.
      minify: false,
      copyPublicDir: false,
      rolldownOptions: {
        output: {
          format: "es",
          entryFileNames: "index.js",
          codeSplitting: false,
          banner: LO_QUE_EL_MOTOR_NO_TRAE,
        },
      },
    },
  };
}

// Una función por modo: sin modo, talento; con --mode trabajos, la función
// trabajos (R9, T15). `pnpm empaquetar-motor` arma las dos.
export default defineConfig(({ mode }) =>
  mode === "trabajos"
    ? configuracionDelMotor("src/edge/trabajos.ts", "supabase/functions/trabajos")
    : configuracionDelMotor("src/edge/talento.ts", "supabase/functions/talento"),
);
