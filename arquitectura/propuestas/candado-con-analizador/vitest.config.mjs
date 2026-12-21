// Corre las pruebas del candado de paquetes/base contra el prototipo: solo cambia a quién llaman
// cuando piden "../candado.ts". Desde paquetes/base:
//   pnpm exec vitest run --config ../../arquitectura/propuestas/candado-con-analizador/vitest.config.mjs candado
// Con LECTOR=los-dos, contra los dos lectores a la vez.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const aqui = (ruta) => fileURLToPath(new URL(ruta, import.meta.url));

export default defineConfig({
  root: aqui("../../../paquetes/base"),
  resolve: { alias: [{ find: /^\.\.\/candado\.ts$/, replacement: aqui(process.env.LECTOR === "los-dos" ? "./los-dos.ts" : "./candado.ts") }] },
  test: {
    include: ["pruebas/**/*.test.ts"],
    testTimeout: 600000,
    hookTimeout: 600000,
  },
});
