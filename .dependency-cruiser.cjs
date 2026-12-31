// Las fronteras del monorepo nuevo (arquitectura/bases/05-modulos.md), que
// revisa herramientas/fronteras.test.ts en cada «pnpm verificar»:
// - sin círculos;
// - un módulo no entra a la base ni al servidor de otro: usa su puerta
//   (publico.ts, contratos, dominio);
// - una pantalla, de la web o de la app, usa los contratos y el dominio de un
//   módulo, nunca su base ni su servidor, ni el servidor de la aplicación
//   (skill pantalla);
// - un paquete compartido no depende de un módulo ni de una aplicación;
// - empleo no importa un paquete de país: lo conecta el servidor (plan de la ola 5);
// - una aplicación no importa un país, y el formateador (paquetes/textos)
//   tampoco: el país llega como dato (FR-01). Las pruebas de una aplicación sí,
//   porque ahí se arman las piezas;
// - la pantalla de muestra de la app (aplicaciones/movil/src/muestra/) solo la
//   usa su ruta, aplicaciones/movil/app/muestra.tsx: así no se cuela en una
//   pantalla de producto («La app arranca», decisiones 10 y 11);
// - la entrada de pruebas de textos, que trae a Chile, solo la usan las
//   pruebas y la muestra, que es de pruebas.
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
      from: { path: ["^aplicaciones/(talento|web)/src/", "^aplicaciones/movil/(app|src)/"] },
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
      name: "aplicacion-importa-un-pais",
      comment:
        "Una aplicación no importa un país por su nombre (FR-01): lo elige por su código. Dos excepciones, nombradas, porque hoy Talento nace en un solo país y el servidor es quien lo conecta, como dice paquetes/paises/LEEME.md: la entrada que migra la base de Talento siembra el Perú (R9, T35) y paises.ts conecta su padrón a la carga, la consulta y la vigía (R9, T29). Cuando haya un segundo país, los dos lo eligen por su código y las excepciones se van.",
      severity: "error",
      from: {
        path: "^aplicaciones/",
        pathNot: [
          "^aplicaciones/[^/]+/(pruebas|pruebas-e2e)/",
          "\\.test\\.[cm]?[jt]sx?$",
          "^aplicaciones/servidor/src/migrar-talento\\.ts$",
          "^aplicaciones/servidor/src/paises\\.ts$",
        ],
      },
      to: { path: "^paquetes/paises/" },
    },
    {
      name: "formateador-importa-un-pais",
      comment: "El formateador lee el formato del país como dato, del archivo generado (FR-01).",
      severity: "error",
      from: { path: "^paquetes/textos/" },
      to: { path: "^paquetes/paises/" },
    },
    {
      name: "solo-su-ruta-usa-la-muestra",
      comment:
        "La pantalla de muestra no se usa fuera de su ruta, salvo en sus pruebas: nunca llega a una dueña.",
      severity: "error",
      from: {
        pathNot: [
          "^aplicaciones/movil/app/muestra\\.tsx$",
          "^aplicaciones/movil/src/muestra/",
          "^aplicaciones/movil/pruebas/",
          "^aplicaciones/movil/.*\\.test\\.[cm]?[jt]sx?$",
        ],
      },
      to: { path: ["^aplicaciones/movil/src/muestra/", "^aplicaciones/movil/app/muestra\\.tsx$"] },
    },
    {
      name: "app-entra-a-los-textos-de-la-web",
      comment: "La app no usa la entrada de la web de textos, que trae Talento (decisión 12).",
      severity: "error",
      from: { path: "^aplicaciones/movil/" },
      to: { path: "^paquetes/textos/publico\\.ts$" },
    },
    {
      name: "web-entra-a-los-textos-de-talento",
      comment:
        "La web del sistema tiene su entrada de textos, paquetes/textos/web.ts, que trae solo los espacios de sus pantallas (EX-20). Las demás traen los de Talento: cualquiera que se agregue nace cerrada. La de pruebas la cuida su propia regla.",
      severity: "error",
      from: { path: "^aplicaciones/web/" },
      to: { path: "^paquetes/textos/", pathNot: "^paquetes/textos/(web|pruebas)\\.ts$" },
    },
    {
      name: "cv-entra-a-la-web-de-talento",
      comment:
        "El CV a toques es una página aparte (RF-TAL-29, RF-TAL-27): no baja los textos de la web de Talento, ni su enrutador, sus rutas, sus piezas o su cliente. De la web usa solo lo suelto que no los trae: la apariencia, el contador, dónde queda su CV guardado, a qué parte del inicio lleva su invitación y el pie, que recibe sus textos escritos.",
      severity: "error",
      from: { path: "^aplicaciones/talento/src/cv/", pathNot: "\\.test\\.[cm]?[jt]sx?$" },
      to: {
        path: ["^paquetes/textos/", "^aplicaciones/talento/src/"],
        pathNot: [
          "^paquetes/textos/cv\\.ts$",
          "^aplicaciones/talento/src/cv/",
          "^aplicaciones/talento/src/(ancla-de-los-trabajos|apariencia|contador|cv-guardado)\\.ts$",
          "^aplicaciones/talento/src/pie\\.tsx$",
          "^aplicaciones/talento/src/estilos\\.css$",
        ],
      },
    },
    {
      name: "la-web-de-talento-entra-al-cv",
      comment:
        "Ninguna otra página de Talento baja algo del CV a toques (RF-TAL-27, RF-TAL-29): ni su código ni sus textos. Mi cuenta solo pregunta si hay uno guardado, con src/cv-guardado.ts.",
      severity: "error",
      from: {
        path: "^aplicaciones/talento/src/",
        pathNot: ["^aplicaciones/talento/src/cv/", "\\.test\\.[cm]?[jt]sx?$"],
      },
      to: { path: ["^aplicaciones/talento/src/cv/", "^paquetes/textos/cv\\.ts$"] },
    },
    {
      name: "web-arma-su-propio-cliente",
      comment:
        "En la web del sistema solo src/cliente.ts arma un cliente: dice en qué persona y en qué negocio está la pestaña (RNF-SEG-01). Mira el archivo al que se llega, no cómo se escribió el import; pedir-en-la-web.grit lo avisa además al escribir.",
      severity: "error",
      from: {
        path: "^aplicaciones/web/",
        pathNot: ["^aplicaciones/web/src/cliente\\.ts$", "\\.test\\.[cm]?[jt]sx?$"],
      },
      to: { path: "^paquetes/cliente-web/" },
    },
    {
      name: "nadie-importa-pruebas",
      comment:
        "El código de producto de una aplicación no importa pruebas (FR-03): no sirven de puente a un país.",
      severity: "error",
      from: {
        path: "^aplicaciones/[^/]+/(app|src)/",
        pathNot: ["(^|/)(pruebas|pruebas-e2e)/", "\\.test\\.[cm]?[jt]sx?$"],
      },
      to: { path: ["(^|/)(pruebas|pruebas-e2e)/", "\\.test\\.[cm]?[jt]sx?$"] },
    },
    {
      name: "nadie-importa-el-correo-falso",
      comment:
        "El correo falso (@coddvisor/correo/pruebas) da por enviado lo que no sale: solo lo importan las pruebas.",
      severity: "error",
      from: { pathNot: ["(^|/)(pruebas|pruebas-e2e)/", "\\.test\\.[cm]?[jt]sx?$"] },
      to: { path: "^paquetes/correo/falso\\.ts$" },
    },
    {
      name: "nadie-importa-la-entrada-de-pruebas-de-textos",
      comment:
        "La entrada de pruebas de textos trae a Chile (FR-01): solo la importan pruebas y la pantalla de muestra de la app, que es de pruebas: solo existe en la variante de pruebas, y revisar-tienda frena una versión para las tiendas con ella o con Chile. Ni una aplicación ni otro paquete la usan.",
      severity: "error",
      from: {
        pathNot: [
          "(^|/)(pruebas|pruebas-e2e)/",
          "\\.test\\.[cm]?[jt]sx?$",
          "^paquetes/textos/pruebas\\.ts$",
          "^aplicaciones/movil/src/muestra/",
        ],
      },
      to: { path: "^paquetes/textos/pruebas\\.ts$" },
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
    exclude: { path: "(^|/)(node_modules|dist|dist-ensayo|\\.storybook-construido|\\.turbo)/" },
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
