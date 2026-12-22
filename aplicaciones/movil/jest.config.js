// Las pruebas de la app con jest-expo, que las corre como en un teléfono, con
// los módulos nativos de mentira. El reporter de herramientas/reporter-jest.ts
// deja lo que corrió en .resultados/, igual que Vitest en los demás paquetes,
// y el informe por ola lo lee («La app arranca», decisión 6).
//
// Los paquetes del monorepo (@coddvisor/*) llegan por un enlace de pnpm a su
// carpeta, fuera de node_modules: Jest los pasa por Babel como el código de la
// app. Las pruebas viven en pruebas/.
/** @type {import("jest").Config} */
module.exports = {
  preset: "jest-expo",
  roots: ["<rootDir>/pruebas"],
  reporters: ["default", "<rootDir>/../../herramientas/reporter-jest.ts"],
};
