// Las pruebas del monorepo. Solo las de las carpetas nuevas: sistema/ tiene las
// suyas y corren con npm run verificar dentro de sistema/.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["herramientas/**/*.test.ts"],
  },
});
