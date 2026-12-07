// Las fronteras del monorepo nuevo (arquitectura/bases/05-modulos.md), que
// revisa herramientas/fronteras.test.ts en cada «pnpm verificar»:
// - sin círculos;
// - un módulo no entra a la base ni al servidor de otro: usa su puerta
//   (publico.ts, contratos, dominio);
// - una pantalla usa los contratos y el dominio de un módulo, nunca su base ni
//   su servidor, ni el servidor de la aplicación (skill pantalla);
// - un paquete compartido no depende de un módulo ni de una aplicación;
// - empleo no importa un paquete de país: lo conecta el servidor (plan de la ola 5).
/** @type {import("dependency-cruiser").IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "sin-circulos",
      comment: "Un círculo de importaciones ata dos piezas que deberían poder cambiar solas.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "modulo-entra-a-otro",
      comment: "Un módulo usa la puerta de otro, nunca su base ni su servidor.",
      severity: "error",
      from: { path: "^modulos/([^/]+)/" },
      to: { path: "^modulos/([^/]+)/(base|servidor)/", pathNot: "^modulos/$1/" },
    },
    {
      name: "pantalla-entra-a-base-o-servidor",
      comment: "Una pantalla usa los contratos y el dominio de un módulo (skill pantalla).",
      severity: "error",
      from: { path: "^aplicaciones/talento/src/" },
      to: { path: ["^modulos/[^/]+/(base|servidor)/", "^aplicaciones/servidor/", "^paquetes/base/"] },
    },
    {
      name: "paquete-depende-de-modulo",
      comment: "Lo compartido no sabe de los módulos ni de las aplicaciones.",
      severity: "error",
      from: { path: "^paquetes/" },
      to: { path: "^(modulos|aplicaciones)/" },
    },
    {
      name: "empleo-importa-un-pais",
      comment: "empleo no importa paquetes/paises: el servidor le pasa el puerto del país.",
      severity: "error",
      from: { path: "^modulos/empleo/" },
      to: { path: "^paquetes/paises/" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(^|/)(node_modules|dist|\\.storybook-construido|\\.turbo)/" },
    // TypeScript 7 no trae la interfaz de JavaScript que dependency-cruiser
    // usa: lee los .ts y .tsx con SWC, que ve también las importaciones de tipos.
    parser: "swc",
    combinedDependencies: true,
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "types", "node", "default"],
      extensions: [".ts", ".tsx", ".js", ".mjs", ".cjs", ".json"],
    },
  },
};
