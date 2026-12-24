// Revisa los tipos de la prueba con TypeScript 7, con las mismas exigencias que
// el monorepo (tsconfig.base.json):
//
//   1. la parte de la web, la del teléfono y las pruebas de tipos de medir/tipos/;
//   2. un caso de control: una afirmación falsa tiene que frenar la revisión;
//   3. cada versión del formulario sola, para saber cuánto trabajo le da cada
//      librería al compilador;
//   4. lo mismo sin saltarse los tipos de las librerías (skipLibCheck apagado).
//
// Escribe ../resultados/formularios-tipos.json.

import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const carpeta = fileURLToPath(new URL("../", import.meta.url));
const tsc = join(carpeta, "node_modules/.bin/tsc");
const temporal = join(carpeta, "salida/tipos");
rmSync(temporal, { recursive: true, force: true });
mkdirSync(temporal, { recursive: true });

function revisar(argumentos) {
  const corrida = spawnSync(tsc, argumentos, { cwd: carpeta, encoding: "utf8" });
  const salida = `${corrida.stdout}${corrida.stderr}`;
  const dato = (nombre) => {
    const linea = salida.split("\n").find((l) => l.startsWith(`${nombre}:`));
    return linea === undefined ? null : Number.parseFloat(linea.split(":")[1]);
  };
  return {
    pasa: corrida.status === 0,
    errores: salida.split("\n").filter((l) => /error TS\d+/.test(l)),
    tipos: dato("Types"),
    instancias: dato("Instantiations"),
    segundosDeRevision: dato("Check time"),
    segundosEnTotal: dato("Total time"),
    memoriaEnKB: dato("Memory used"),
  };
}

const version = spawnSync(tsc, ["--version"], { encoding: "utf8" }).stdout.trim();
const opciones = JSON.parse(readFileSync(join(carpeta, "tsconfig.base.json"), "utf8"));

// 1. Lo que hay.
const proyectos = {};
for (const [nombre, archivo] of [
  ["web", "tsconfig.web.json"],
  ["telefono", "tsconfig.movil.json"],
  ["pruebasDeTipos", "tsconfig.tipos.json"],
]) {
  const { pasa, errores, segundosEnTotal } = revisar(["-p", archivo, "--extendedDiagnostics"]);
  proyectos[nombre] = { archivo, pasa, errores, segundosEnTotal };
}

// 2. El caso de control: decir que autoComplete acepta lo mismo en los dos lados es falso.
const control = join(temporal, "control");
mkdirSync(control, { recursive: true });
writeFileSync(
  join(control, "falso.ts"),
  `import type { InputHTMLAttributes } from "react";
import type { TextInputProps } from "react-native";
type Igual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
export const falso: Igual<
  NonNullable<InputHTMLAttributes<HTMLInputElement>["autoComplete"]>,
  NonNullable<TextInputProps["autoComplete"]>
> = true;
`,
);
writeFileSync(
  join(control, "tsconfig.json"),
  JSON.stringify({
    extends: "../../../tsconfig.base.json",
    compilerOptions: { lib: ["esnext", "dom"], customConditions: ["react-native"] },
    include: ["falso.ts"],
  }),
);
const deControl = revisar(["-p", join(control, "tsconfig.json")]);
const casoDeControl = { frena: !deControl.pasa, errores: deControl.errores };

// 3 y 4. Cada versión sola, saltando y sin saltar los tipos de las librerías.
const porVersion = {};
for (const [nombre, archivo] of [
  ["a-mano", "comun/a-mano.tsx"],
  ["rhf", "comun/con-rhf.tsx"],
  ["tanstack", "comun/con-tanstack.tsx"],
]) {
  const proyecto = join(temporal, `${nombre}.json`);
  writeFileSync(
    proyecto,
    JSON.stringify({
      extends: "../../tsconfig.base.json",
      compilerOptions: { lib: ["esnext", "dom"] },
      include: [`../../${archivo}`],
    }),
  );
  const { errores: _, ...medido } = revisar(["-p", proyecto, "--extendedDiagnostics"]);
  const sinSaltar = revisar(["-p", proyecto, "--skipLibCheck", "false"]);
  porVersion[nombre] = {
    archivo,
    ...medido,
    conLosTiposDeLasLibrerias: { pasa: sinSaltar.pasa, errores: sinSaltar.errores.slice(0, 20) },
  };
}

const resultado = {
  fecha: new Date().toISOString(),
  typescript: version,
  exigencias: opciones.compilerOptions,
  comoSeMide:
    "tsc --extendedDiagnostics sobre cada versión del formulario sola. Las instancias son las veces que el compilador tuvo que armar un tipo genérico: cuanto más altas, más trabajo le da la librería.",
  proyectos,
  casoDeControl,
  porVersion,
};
const destino = join(carpeta, "../resultados/formularios-tipos.json");
writeFileSync(destino, `${JSON.stringify(resultado, null, 2)}\n`);
console.log(`Escrito: ${destino}`);
console.table(
  Object.fromEntries(
    Object.entries(porVersion).map(([nombre, v]) => [
      nombre,
      {
        pasa: v.pasa,
        tipos: v.tipos,
        instancias: v.instancias,
        "revisión (s)": v.segundosDeRevision,
        "con los tipos de las librerías": v.conLosTiposDeLasLibrerias.pasa,
      },
    ]),
  ),
);
for (const [nombre, p] of Object.entries(proyectos)) {
  console.log(`${nombre}: ${p.pasa ? "pasa" : `FALLA\n${p.errores.join("\n")}`}`);
}
console.log(`caso de control: ${casoDeControl.frena ? "frena" : "NO FRENA"}`);
const todoBien =
  Object.values(proyectos).every((p) => p.pasa) &&
  casoDeControl.frena &&
  Object.values(porVersion).every((v) => v.pasa);
process.exit(todoBien ? 0 : 1);
