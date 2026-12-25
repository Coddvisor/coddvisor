// ¿Cuántas de las clases que usan hoy las recetas de verdad
// (paquetes/ui-recetas/recetas.ts, que solo se lee) llegan al teléfono?
//
// Para la web: las clases de las recetas que Tailwind entiende con el tema de
// la web (tema.web.css). Para el teléfono: las que quedan en la hoja que
// compila el transformador de Uniwind con el tema del teléfono. Uniwind deja
// fuera, sin avisar, lo que el teléfono no puede cumplir (hover:, aria-*:,
// [&>svg]:, cursor-*). Aquí se cuenta qué queda fuera, agrupado por su
// variante: es la lista que necesita la prueba de la parte común de las recetas.
//
// Que una clase llegue no dice que valga lo mismo: ver pruebas/preparado/bordes.test.tsx.
// Y al revés: parte de lo que el plan cuenta como solo de la web (cursor-*,
// transition-*) sí queda en la hoja del teléfono. También se cuenta.
//
// Uso, desde bench/catalogo-movil/:  node medir/recetas-de-verdad.cjs
const path = require("node:path");
const { compilar, RAIZ } = require("./estilos-del-telefono.cjs");
const { entregado } = require("./tema-de-la-web.cjs");

const RECETAS = path.resolve(RAIZ, "../../paquetes/ui-recetas/recetas.ts");
const TEMA_DE_LA_WEB = `@import "tailwindcss/utilities.css" layer(utilities);
@import "${path.resolve(RAIZ, "../../paquetes/tokens/generado/tema.web.css")}";`;

// Lo que el plan ya cuenta como «solo de la web» (decisión 3): por variante o por comienzo de la clase.
const DEL_PLAN = ["hover:", "focus-visible:", "motion-", "cursor-", "sr-only", "transition-", "has-", "min-h-dvh"];

/** Las variantes de una clase: lo que va antes de cada «:» que no está dentro de corchetes o paréntesis. */
function variantesDe(clase) {
  const partes = [];
  let hondo = 0;
  let desde = 0;
  for (let i = 0; i < clase.length; i++) {
    if ("[(".includes(clase[i])) hondo += 1;
    if ("])".includes(clase[i])) hondo -= 1;
    if (clase[i] === ":" && hondo === 0) {
      partes.push(clase.slice(desde, i));
      desde = i + 1;
    }
  }
  return { variantes: partes, utilidad: clase.slice(desde) };
}

// Las familias de lo que no llega y el plan todavía no nombra. La primera que calza, gana.
const FAMILIAS = [
  ["lo que mira a los hijos ([&>svg]:, [&_a]:)", (variantes) => variantes.some((v) => v.startsWith("[&"))],
  ["lo que mira al grupo (group-data-*, group-has-*)", (variantes) => variantes.some((v) => v.startsWith("group-"))],
  ["lo que mira un atributo aria (aria-invalid:, aria-busy:, not-aria-busy:)", (variantes) => variantes.some((v) => v.includes("aria-"))],
  ["lo que dibuja una pieza de más (before:, after:, backdrop:)", (variantes) => variantes.some((v) => ["before", "after", "backdrop"].includes(v))],
  ["el lugar entre hermanos y lo que se abre (first:, last:, open:, starting:)", (variantes) => variantes.some((v) => ["first", "last", "open", "starting"].includes(v))],
  ["la rejilla y las medidas que el teléfono no tiene (grid-cols-1, sticky, w-fit)", () => true],
];

/** La familia de una clase que no llega al teléfono. */
function familiaDe(clase) {
  const { variantes } = variantesDe(clase);
  return FAMILIAS.find(([, calza]) => calza(variantes))[0];
}

/** Si el plan ya cuenta esta clase como solo de la web. */
function yaEstaEnElPlan(clase) {
  const { variantes, utilidad } = variantesDe(clase);
  return DEL_PLAN.some((marca) =>
    marca.endsWith(":")
      ? variantes.includes(marca.slice(0, -1))
      : utilidad.startsWith(marca) || variantes.some((variante) => variante.startsWith(marca)),
  );
}

async function medirLasRecetasDeVerdad() {
  // 1. Lo que Tailwind lee como clase en las recetas, y lo que la web entiende de eso.
  const { Scanner } = require("@tailwindcss/oxide");
  const candidatas = new Scanner({
    sources: [{ base: path.dirname(RECETAS), pattern: path.basename(RECETAS), negated: false }],
  }).scan();
  const { __unstable__loadDesignSystem: cargar } = await import("@tailwindcss/node");
  const web = await cargar(TEMA_DE_LA_WEB, { base: RAIZ });
  const enLaWeb = web.candidatesToCss(candidatas);
  const clases = candidatas.filter((_, i) => enLaWeb[i] !== null).sort();

  // 2. Las que quedan en la hoja del teléfono.
  const { codigo, avisos } = await compilar("medir/hojas/recetas-de-verdad.css", "ios");
  const { stylesheet } = entregado(codigo);
  const noLlegan = clases.filter((clase) => !(clase in stylesheet));

  // 3. Las que no llegan, por su variante (o por la clase, si no lleva).
  const porVariante = (lista) => {
    const grupos = new Map();
    for (const clase of lista) {
      const { variantes, utilidad } = variantesDe(clase);
      const grupo = variantes.length > 0 ? `${variantes.join(":")}:` : utilidad;
      grupos.set(grupo, [...(grupos.get(grupo) ?? []), clase]);
    }
    return Object.fromEntries([...grupos].sort(([a], [b]) => a.localeCompare(b)));
  };
  const fueraDelPlan = noLlegan.filter((clase) => !yaEstaEnElPlan(clase));
  // Al revés: lo que el plan cuenta como solo de la web y Uniwind sí deja en la hoja del teléfono.
  const delPlanQueLlegan = clases.filter((clase) => yaEstaEnElPlan(clase) && clase in stylesheet);
  // De esas, las de «reducir movimiento» (motion-safe:, motion-reduce:): ¿la
  // hoja del teléfono mira ese ajuste? Se le pregunta a cada una si se aplica
  // con la pieza presionada, apagada y con foco, que es todo lo demás que mira.
  const todoLoDemas = { isPressed: true, isDisabled: true, isFocused: true };
  const sinContexto = { scopedTheme: null, rtl: null, variables: null };
  const aparato = { screen: { width: 375, height: 812 }, currentThemeName: "light", rtl: false };
  const movimientoQueSeAplicaSiempre = delPlanQueLlegan
    .filter((clase) => variantesDe(clase).variantes.some((v) => v.startsWith("motion-")))
    .filter((clase) =>
      stylesheet[clase].every((estilo) => estilo.matches(aparato, sinContexto, {}, todoLoDemas, {})),
    );
  const porFamilia = {};
  for (const clase of fueraDelPlan) {
    const familia = familiaDe(clase);
    porFamilia[familia] ??= { cuantas: 0, ejemplos: [] };
    porFamilia[familia].cuantas += 1;
    if (porFamilia[familia].ejemplos.length < 4) porFamilia[familia].ejemplos.push(clase);
  }

  // La hoja de Uniwind queda como la deja la del catálogo.
  await compilar("src/global.css", "ios");

  return {
    recetas: path.relative(path.resolve(RAIZ, "../.."), RECETAS),
    clasesQueEntiendeLaWeb: clases.length,
    lleganAlTelefono: clases.length - noLlegan.length,
    noLlegan: noLlegan.length,
    avisosDeUniwind: avisos,
    // Lo que el plan ya cuenta como solo de la web (decisión 3), para comparar.
    elPlanYaNombra: DEL_PLAN,
    noLleganYElPlanYaLasNombra: noLlegan.length - fueraDelPlan.length,
    noLleganYElPlanNoLasNombra: fueraDelPlan.length,
    // Lo que el plan cuenta como solo de la web y sí llega a la hoja del teléfono.
    delPlanQueSiLlegan: delPlanQueLlegan,
    // Las de «reducir movimiento» que la hoja del teléfono aplica sin mirar ese ajuste.
    movimientoQueSeAplicaSinMirarElAjuste: movimientoQueSeAplicaSiempre,
    // Las que no llegan y el plan todavía no nombra, por familia y por su variante.
    fueraDelPlanPorFamilia: porFamilia,
    fueraDelPlanPorVariante: porVariante(fueraDelPlan),
    // Todas las que no llegan, por su variante.
    noLleganPorVariante: porVariante(noLlegan),
  };
}

module.exports = { medirLasRecetasDeVerdad };

if (require.main === module) {
  medirLasRecetasDeVerdad().then(
    (resultado) => console.log(JSON.stringify(resultado, null, 2)),
    (error) => {
      console.error(error);
      process.exit(1);
    },
  );
}
