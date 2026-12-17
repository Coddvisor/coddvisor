// Revisa que la versión de la app para las tiendas no lleve la pantalla de
// muestra, ni Chile, ni los textos de Talento («La app arranca», decisión 11).
// Lo llama el trabajo «App en Android» de cimientos.yml:
//
//   pnpm run revisar-tienda
//
// Arma el JavaScript como lo armaría quien publica, sin bytecode de
// Hermes para leer su texto: la versión para las tiendas, sin variante, en
// Android y en iPhone, y la de pruebas. La de las tiendas no puede llevar ninguna marca de lo prohibido
// (herramientas/revisar-tienda.ts, en la raíz). La de pruebas, al revés, tiene
// que llevar una marca de cada cosa: si no, la búsqueda no sirve y la revisión
// no vale. Termina con error si algo falta o sobra, o si no se pudo armar.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { faltasDeLaTienda, loQueNoVaEnLaTienda } from "../../../herramientas/revisar-tienda.ts";

const app = fileURLToPath(new URL("../", import.meta.url));

/** Lo que marca la pantalla de muestra en el JavaScript: su testID (src/muestra/pantalla.tsx). */
const MARCAS_DE_LA_MUESTRA = ["muestra-pantalla"];

/** El JavaScript de una variante («pruebas», o sin variante: la de las tiendas), como texto. */
export function armar(plataforma: "android" | "ios", variante: "pruebas" | null): string {
  const salida = mkdtempSync(join(tmpdir(), "revisar-tienda-"));
  try {
    const { EXPO_PUBLIC_VARIANTE: _, ...entorno } = process.env;
    const conVariante =
      variante === null ? entorno : { ...entorno, EXPO_PUBLIC_VARIANTE: variante };
    const corrida = spawnSync(
      "pnpm",
      ["exec", "expo", "export", "--platform", plataforma, "--no-bytecode", "--output-dir", salida],
      { cwd: app, env: { ...conVariante, NODE_ENV: "production" }, stdio: "inherit" },
    );
    if (corrida.status !== 0) throw new Error("No se pudo armar el JavaScript de la app.");
    const carpeta = join(salida, "_expo/static/js", plataforma);
    const archivos = readdirSync(carpeta).filter((a) => statSync(join(carpeta, a)).isFile());
    if (archivos.length === 0) throw new Error(`expo export no dejó nada en ${carpeta}.`);
    return archivos.map((a) => readFileSync(join(carpeta, a), "utf8")).join("\n");
  } finally {
    rmSync(salida, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const prohibido = loQueNoVaEnLaTienda({ muestra: MARCAS_DE_LA_MUESTRA });
  // Las dos plataformas: un archivo «.ios.tsx» o «.android.tsx» puede traer
  // a una lo que la otra no trae. El control basta en una.
  const faltas = [
    ...faltasDeLaTienda(armar("android", null), prohibido).map((f) => `Android: ${f}`),
    ...faltasDeLaTienda(armar("ios", null), prohibido).map((f) => `iPhone: ${f}`),
    ...faltasDeLaTienda(armar("android", "pruebas"), prohibido, { control: true }),
  ];
  if (faltas.length > 0) {
    console.error(`\n✗ ${faltas.join("\n✗ ")}\n`);
    process.exit(1);
  }
  console.log(
    "\n✓ La versión para las tiendas no lleva la pantalla de muestra, ni un país de pruebas, ni los textos de Talento; la de pruebas sí, así que la búsqueda los encuentra.",
  );
}
