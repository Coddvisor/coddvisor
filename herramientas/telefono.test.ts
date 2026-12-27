// Lo propio del teléfono queda en su lugar («La app arranca», decisión 10): las
// reglas de Biome de biome.json, probadas con casos de control en una copia
// temporal, con la misma configuración de la raíz.
// - Fuera de la app y de ui-movil, nadie importa react-native ni expo (EX-08).
// - Dentro de la app, ninguna pantalla importa los controles sueltos de
//   react-native: los toma del catálogo (EX-08). La muestra tiene una excepción
//   declarada, que quita «Tema y componentes de la app».
// - La app no importa la entrada de la web de @coddvisor/textos, que trae los
//   textos de Talento (decisión 12).

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const BIOME = path.join(RAIZ, "node_modules/@biomejs/biome/bin/biome");

/** Un caso: qué es, dónde está el archivo y su código. */
type Caso = readonly [caso: string, ruta: string, codigo: string];

const FRENA: readonly Caso[] = [
  [
    "un paquete de la web que importa react-native",
    "paquetes/ui-web/boton.tsx",
    'import { View } from "react-native";\nexport const A = View;',
  ],
  [
    "un módulo que importa expo",
    "modulos/ventas/x.ts",
    'import { Image } from "expo-image";\nexport const A = Image;',
  ],
  [
    "una herramienta que importa un paquete de react-native",
    "herramientas/x.ts",
    'import x from "@react-native/assets";\nexport const A = x;',
  ],
  [
    "la web de Talento que importa expo-router",
    "aplicaciones/talento/src/x.tsx",
    'import { Link } from "expo-router";\nexport const A = Link;',
  ],
  [
    "una pantalla de la app con Text de react-native",
    "aplicaciones/movil/app/inicio.tsx",
    'import { Text } from "react-native";\nexport const A = Text;',
  ],
  [
    "una pantalla de la app con un Touchable",
    "aplicaciones/movil/src/caja/cobrar.tsx",
    'import { TouchableOpacity } from "react-native";\nexport const A = TouchableOpacity;',
  ],
  [
    "la app con la entrada de la web de textos",
    "aplicaciones/movil/app/textos.tsx",
    'import { texto } from "@coddvisor/textos";\nexport const A = texto;',
  ],
  [
    "una pantalla de la app con todo react-native de una vez",
    "aplicaciones/movil/app/todo.tsx",
    'import * as RN from "react-native";\nexport const A = RN.Text;',
  ],
  [
    "una pantalla de la app con lo que react-native da por defecto",
    "aplicaciones/movil/app/defecto.tsx",
    'import RN from "react-native";\nexport const A = RN;',
  ],
  [
    "una pantalla de la app con un control por su ruta honda",
    "aplicaciones/movil/app/hondo.tsx",
    'import T from "react-native/Libraries/Text/Text";\nexport const A = T;',
  ],
  [
    "ui-movil con la entrada de la web de textos",
    "paquetes/ui-movil/textos.tsx",
    'import { texto } from "@coddvisor/textos";\nexport const A = texto;',
  ],
];

const PASA: readonly Caso[] = [
  [
    "la app con lo que no es un control de react-native",
    "aplicaciones/movil/app/vista.tsx",
    'import { View, StyleSheet } from "react-native";\nexport const A = [View, StyleSheet];',
  ],
  [
    "la app con expo-router",
    "aplicaciones/movil/app/_layout.tsx",
    'import { Stack } from "expo-router";\nexport const A = Stack;',
  ],
  [
    "la muestra con Text de react-native (excepción declarada)",
    "aplicaciones/movil/src/muestra/pantalla.tsx",
    'import { Text } from "react-native";\nexport const A = Text;',
  ],
  [
    "ui-movil con los controles de react-native",
    "paquetes/ui-movil/boton.tsx",
    'import { Pressable, Text } from "react-native";\nexport const A = [Pressable, Text];',
  ],
  [
    "la app con la entrada de la app de textos",
    "aplicaciones/movil/app/textos-app.tsx",
    'import { texto } from "@coddvisor/textos/movil";\nexport const A = texto;',
  ],
  [
    "la web con la entrada de la web de textos",
    "aplicaciones/talento/src/textos.tsx",
    'import { texto } from "@coddvisor/textos";\nexport const A = texto;',
  ],
];

let temporal = "";
/** Las reglas que avisó Biome como error, por archivo. */
const avisos = new Map<string, string[]>();
let salida = "";

beforeAll(() => {
  temporal = realpathSync(mkdtempSync(path.join(tmpdir(), "telefono-")));
  // La configuración real, sin los complementos (los de valores fijos los prueba
  // valores-fijos.test.ts, y el de la web, pedir-en-la-web.test.ts) y sin git: la
  // copia no es un repositorio, ni trae sus archivos.
  const configuracion = JSON.parse(readFileSync(path.join(RAIZ, "biome.json"), "utf8"));
  delete configuracion.$schema;
  delete configuracion.plugins;
  for (const o of configuracion.overrides) delete o.plugins;
  configuracion.vcs = { enabled: false };
  writeFileSync(path.join(temporal, "biome.json"), JSON.stringify(configuracion));
  for (const [, ruta, codigo] of [...FRENA, ...PASA]) {
    const archivo = path.join(temporal, ruta);
    mkdirSync(path.dirname(archivo), { recursive: true });
    writeFileSync(archivo, `${codigo}\n`);
  }
  const corrida = spawnSync(
    process.execPath,
    [BIOME, "lint", "--reporter=github", "--max-diagnostics=none", "."],
    { cwd: temporal, encoding: "utf8" },
  );
  salida = `${corrida.stdout}${corrida.stderr}`;
  for (const linea of corrida.stdout.split("\n")) {
    const aviso = /^::error title=([^,]+),file=([^,]+),/.exec(linea);
    if (!aviso?.[1] || !aviso[2]) continue;
    const ruta = path.relative(temporal, aviso[2]).split(path.sep).join("/");
    avisos.set(ruta, [...(avisos.get(ruta) ?? []), aviso[1]]);
  }
});

afterAll(() => {
  if (temporal) rmSync(temporal, { recursive: true, force: true });
});

const REGLA = "lint/style/noRestrictedImports";

describe("EX-08: lo del teléfono queda en su lugar", () => {
  it("EX-08: lo del teléfono queda en su lugar: Biome rechaza los casos de control de las tres reglas", () => {
    expect(salida).not.toMatch(/title=parse/);
    for (const [caso, ruta] of FRENA) {
      expect(avisos.get(ruta) ?? [], caso).toContain(REGLA);
    }
  });

  for (const [caso, ruta] of PASA) {
    it(`EX-08: deja pasar ${caso}`, () => {
      expect(avisos.get(ruta) ?? []).not.toContain(REGLA);
    });
  }
});
