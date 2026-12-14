// La guardia de valores fijos del monorepo nuevo: complementos de Biome, escritos
// en GritQL (herramientas/valores-fijos/*.grit). Corren en «biome ci», dentro de
// «pnpm verificar», y en el gancho de formato de cada edición. Las reglas y su
// porqué están en arquitectura/bases/03-nada-fijo-en-el-codigo.md, con el mismo
// código (VF-01 a VF-08). Cumplen RNF-CFG-01: la verificación busca valores
// fijos en el código y frena el cambio que tenga uno. Frenar quiere decir que
// cada aviso es un error, porque «biome ci» deja pasar las advertencias.
//
// Cada caso se escribe como un archivo en una carpeta temporal, con un biome.json
// que carga solo los complementos, y Biome los revisa todos de una vez.

import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const CARPETA = "herramientas/valores-fijos";
const BIOME = path.join(RAIZ, "node_modules/@biomejs/biome/bin/biome");

const complementos = () =>
  readdirSync(path.join(RAIZ, CARPETA))
    .filter((archivo) => archivo.endsWith(".grit"))
    .sort();

/** Un caso: qué es, el código y, si importa, dónde está el archivo. */
type Caso = readonly [caso: string, codigo: string, ruta?: string];

const ATRAPA: Record<string, readonly Caso[]> = {
  "VF-01": [
    ["decidir por país", 'if (empresa.pais === "PE") cobrar();'],
    ["decidir por nombre de plan", 'if (plan.nombre == "pro") activar();'],
    ["decidir por un cliente concreto", 'const especial = tenantId === "bodega-rosita";'],
    ["decidir por rubro, con el texto primero", 'if ("ferreteria" === empresa.rubro) cobrar();'],
    ["decidir por plan con un nombre compuesto", 'const esPro = negocio.currentPlan !== "pro";'],
    [
      "repartir por país en un switch",
      'switch (empresa.country) {\n  case "PE":\n    cobrar();\n}',
    ],
  ],
  "VF-02": [
    ["la tasa de un impuesto", "const IGV = 0.18;"],
    ["un monto de referencia legal", "const config = { uit: 5000 };"],
    ["una tasa asignada después", "tasas.detraccion = 0.12;"],
    ["una tasa negativa con nombre compuesto", "const ajuste = { tasaIgv: -18 };"],
  ],
  "VF-03": [
    ["un color en un componente", 'const estilo = { color: "#FF8F1F" };'],
    [
      "un color en una clase de Tailwind",
      'export const A = () => <div className="bg-[#0B1841]" />;',
      "ventas/boton.tsx",
    ],
    ["un color oklch en un texto", 'const borde = "oklch(0.5 0.1 250)";'],
    ["un color en una hoja de estilos", ".boton {\n  background: #0b1841;\n}", "ventas/boton.css"],
    [
      "un color con rgb en una hoja de estilos",
      ".boton {\n  border-color: rgb(11, 24, 65);\n}",
      "ventas/boton.css",
    ],
  ],
  "VF-04": [["el id de una fila", 'const cajaPrincipal = "01938a7e-5b1c-7c3a-9f2e-3d4b5a6c7d8e";']],
  "VF-05": [
    ["el símbolo de la moneda", 'const precio = "S/ " + total;'],
    // biome-ignore lint/suspicious/noTemplateCurlyInString: el caso es código escrito como texto
    ["el símbolo de la moneda en una plantilla", "const precio = `S/ ${total}`;"],
    [
      "el símbolo de la moneda en una pantalla",
      "export const P = () => <span>S/ {total}</span>;",
      "ventas/precio.tsx",
    ],
    ["el símbolo del dólar", 'const precio = "US$" + total;'],
  ],
  "VF-06": [
    [
      "un tiempo de transición en una hoja de estilos",
      ".boton {\n  transition: transform 90ms;\n}",
      "ventas/boton.css",
    ],
    [
      "un tiempo de animación en segundos",
      ".panel {\n  animation: entra 0.5s;\n}",
      "ventas/panel.css",
    ],
    [
      "una curva escrita a mano",
      ".panel {\n  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);\n}",
      "ventas/panel.css",
    ],
    [
      "una curva por su nombre",
      ".boton {\n  transition: opacity var(--duration-press) ease-out;\n}",
      "ventas/boton.css",
    ],
    [
      "un tiempo en una clase de Tailwind",
      'export const A = () => <div className="transition duration-150" />;',
      "ventas/boton.tsx",
    ],
    [
      "un tiempo y una curva a medida en Tailwind",
      'export const A = () => <div className="duration-[150ms] ease-[cubic-bezier(.2,.8,.2,1)]" />;',
      "ventas/boton.tsx",
    ],
    ["un tiempo de transición desde un programa", 'boton.style.transition = "opacity 150ms";'],
    [
      "la duración de una animación en el teléfono",
      'import { withTiming } from "react-native-reanimated";\nexport const v = withTiming(1, { duration: 200 });',
    ],
    [
      "la duración de una animación llamada con punto",
      "Animated.timing(v, { duration: 300 }).start();",
    ],
    [
      "un tiempo justo después de la comilla en el estilo de una pantalla",
      'export const A = () => <div style={{ transitionDuration: "150ms" }} />;',
      "ventas/boton.tsx",
    ],
    ["un tiempo justo después de la comilla, asignado", 'el.style.transitionDuration = "150ms";'],
    [
      "un retraso justo después de la comilla",
      'export const estilo = { animationDelay: "200ms" };',
    ],
    ["una unidad de tiempo en mayúscula", 'export const estilo = { transition: "opacity 1.5S" };'],
    [
      "una animación de entrada con tiempo y retraso, con un solo aviso",
      "export const A = () => <View entering={FadeIn.duration(300).delay(100)} />;",
      "ventas/panel.tsx",
    ],
    [
      "un retraso del teléfono escrito como argumento",
      "export const v = withDelay(100, withTiming(1, { duration: tokens.press }));",
    ],
    [
      "una curva del teléfono dibujada a mano",
      "export const curva = Easing.bezier(0.2, 0.8, 0.2, 1);",
    ],
    ["una curva del teléfono por pasos", "export const curva = Easing.steps(4);"],
    [
      "una animación a medida en Tailwind",
      'export const A = () => <div className="animate-[spin_2s_linear_infinite]" />;',
      "ventas/boton.tsx",
    ],
    [
      "una transición a medida en Tailwind",
      'export const A = () => <div className="[transition:opacity_150ms]" />;',
      "ventas/boton.tsx",
    ],
    [
      "un tiempo guardado en una propiedad propia",
      ".panel {\n  --duration-slow: 400ms;\n}",
      "ventas/panel.css",
    ],
    [
      "una curva guardada en una propiedad propia",
      ":root {\n  --curva: ease-out;\n}",
      "ventas/panel.css",
    ],
    [
      "un tiempo corto guardado en una propiedad propia",
      ".panel {\n  --t: .2s;\n}",
      "ventas/panel.css",
    ],
    [
      "un retraso del teléfono dentro de un gesto encadenado",
      "export const pan = Gesture.Pan()\n  .onBegin(() => { x.value = withDelay(100, withSpring(0)); })\n  .onEnd(() => { x.value = 0; });",
    ],
    [
      "una curva del teléfono dentro de un gesto encadenado",
      "export const pan = Gesture.Pan()\n  .onBegin(() => { x.value = withTiming(0, { easing: Easing.bezier(0.2, 0.8, 0.2, 1) }); })\n  .onEnd(() => { x.value = 0; });",
    ],
    [
      "un retraso del teléfono dentro de una promesa encadenada",
      "cargar().then(() => { v.value = withDelay(200, withTiming(1)); }).catch(fallo);",
    ],
    [
      "una animación de entrada dentro de una lista encadenada",
      "export const A = () => items.map((i) => <View key={i} entering={FadeIn.duration(300)} />).filter(Boolean);",
      "ventas/panel.tsx",
    ],
    [
      "una animación de entrada con una curva anidada, después del tiempo",
      "export const A = () => <View entering={FadeIn.duration(300).easing(Easing.out(Easing.poly(4)))} />;",
      "ventas/panel.tsx",
    ],
    [
      "una animación de entrada con una curva anidada, antes del tiempo",
      "export const A = () => <View entering={FadeIn.easing(Easing.out(Easing.poly(4))).duration(300)} />;",
      "ventas/panel.tsx",
    ],
    [
      "una animación de salida con un aviso de fin anidado",
      "export const A = () => <View exiting={FadeOut.duration(200).withCallback((f) => { if (f) runOnJS(cerrar)(valor(f)); })} />;",
      "ventas/panel.tsx",
    ],
    [
      "el tiempo del próximo cambio de diseño del teléfono",
      "LayoutAnimation.configureNext({ duration: 300 });",
    ],
    [
      "el tiempo en un atributo de movimiento de una pantalla",
      "export const A = () => <Caja animate={{ opacity: 1 }} transition={{ duration: 0.3 }} />;",
      "ventas/panel.tsx",
    ],
    [
      "el tiempo en la configuración de una animación del teléfono, guardada aparte",
      "const config = {\n  duration: 500,\n  easing: Easing.inOut(Easing.ease),\n};\nexport const ancho = () => withTiming(w.value, config);",
    ],
    [
      "el tiempo en una configuración tipada del teléfono",
      "const config: WithTimingConfig = { duration: 300 };\nexport const v = withTiming(1, config);",
    ],
    [
      "el tiempo en las variantes de una animación",
      "export const variantes = { visible: { opacity: 1, transition: { duration: 0.3 } } };",
    ],
    [
      "el retraso en un atributo de movimiento al aparecer en pantalla",
      "export const A = () => <Caja whileInView={{ opacity: 1, transition: { delay: 0.2 } }} />;",
      "ventas/panel.tsx",
    ],
  ],
  "VF-07": [
    ["decidir por el nombre de un medio", 'if (medio.nombre === "Yape") cobrar();'],
    ["decidir por el nombre en minúscula", 'if (medio.nombre.toLowerCase() === "yape") cobrar();'],
    ["decidir por el nombre en mayúscula", 'if (pago.medio !== "PLIN") cobrar();'],
    ["decidir por un medio que todavía no existe", 'if (medio.nombre === "Bizum") cobrar();'],
    ["decidir por el código de un medio", 'const enCaja = cobro.medio?.codigo == "efectivo";'],
    [
      "decidir por el nombre ya comparable",
      'if (nombreComparable(medio.nombre) === "yape") cobrar();',
    ],
    ["decidir por un medio con nombre compuesto", 'if (medioElegido === "Yape") cobrar();'],
    ["decidir por el nombre del medio en una variable", 'if (nombreDelMedio === "Plin") cobrar();'],
    ["decidir por el primer medio de una lista", 'if (medios[0].nombre === "Efectivo") cobrar();'],
    ["decidir por un módulo", 'if (modulo === "tesoreria") mostrar();'],
    ["decidir por un módulo, con el texto primero", 'if ("tesoreria" === fila.modulo) mostrar();'],
    ["decidir por un módulo leído con corchetes", 'if (fila["modulo"] === "empleo") mostrar();'],
    ["decidir por un módulo con una plantilla sin datos", "if (modulo === `tesoreria`) mostrar();"],
    ["decidir por un módulo en un ternario", 'const ruta = modulo.codigo === "caja" ? a : b;'],
    [
      "repartir por medio en un switch",
      'switch (medio.nombre) {\n  case "Yape":\n    cobrar();\n}',
    ],
    [
      "repartir por módulo en un switch",
      'switch (modulo) {\n  case "tesoreria":\n    mostrar();\n}',
    ],
    [
      "buscar el medio en una lista escrita",
      'if (["yape", "plin"].includes(medio.nombre)) cobrar();',
    ],
    [
      "buscar el medio en un conjunto escrito",
      'if (new Set(["yape"]).has(medio.nombre)) cobrar();',
    ],
    ["preguntar si un módulo está en la lista", 'if (modulos.includes("tesoreria")) mostrar();'],
    ["preguntar si un módulo está encendido", 'if (modulosEncendidos.has("tesoreria")) mostrar();'],
    ["buscar un trozo del nombre del medio", 'if (medio.nombre.startsWith("Ya")) cobrar();'],
    [
      "buscar un medio en la lista por su nombre",
      'const y = medios.find((m) => m.nombre === "Yape");',
    ],
    ["buscar un medio sacando su nombre", 'medios.find(({ nombre }) => nombre === "Yape");'],
    ["decidir por el nombre que da una función", 'if (nombreDe(medio) === "Yape") cobrar();'],
    [
      "buscar un módulo en la lista, con la variable entera",
      'const hay = negocio.modulos.some((modulo) => modulo.codigo === "tesoreria");',
    ],
    [
      "dibujar distinto un medio al recorrer la lista",
      'const filas = medios.map((m) => (m.nombre === "Yape" ? uno : otro));',
    ],
    [
      "sumar un medio por su nombre al recorrer",
      'medios.forEach((m) => {\n  if (m.nombre === "Yape") sumar();\n});',
    ],
    [
      "buscar un medio por su nombre ya comparable",
      'const y = medios.find((m) => nombreComparable(m.nombre) === "yape");',
    ],
    [
      "buscar un medio en una lista escrita, desde dentro",
      'const y = medios.filter((m) => ["yape", "plin"].includes(m.nombre));',
    ],
    [
      "buscar un medio por cómo empieza, desde dentro",
      'const y = medios.find((m) => m.nombre.startsWith("Ya"));',
    ],
    ["leer un módulo por su clave", 'if (modulos["tesoreria"]) mostrar();'],
  ],
  "VF-08": [
    ["los decimales de un importe con toFixed", "const texto = total.toFixed(2);"],
    ["toFixed sin decimales", "const entero = monto.toFixed(0);"],
    ["toFixed con el importe opcional", "const texto = total?.toFixed(2);"],
    ["toFixed llamado como opcional", "const texto = total.toFixed?.(2);"],
    ["toFixed con un comentario dentro", "const texto = total.toFixed(2 /* soles */);"],
    ["toFixed con un decimal", "const texto = total.toFixed(2.0);"],
    ["los decimales como constante", "const opciones = { minimumFractionDigits: 2 as const };"],
    ["los decimales asignados después", "opciones.maximumFractionDigits = 2;"],
    ["toFixed leído con corchetes", 'const texto = total["toFixed"](2);'],
    [
      "los decimales en una carpeta que termina en «pruebas»",
      "const texto = total.toFixed(2);",
      "paquetes/mispruebas/total.ts",
    ],
    [
      "los decimales con el repositorio dentro de una carpeta «pruebas»",
      "const texto = total.toFixed(2);",
      "pruebas/coddvisor/paquetes/ventas/total.ts",
    ],
    [
      "el máximo de decimales de un formato",
      'const f = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });',
    ],
    [
      "el mínimo de decimales de un formato",
      'const opciones = { minimumFractionDigits: 2, style: "decimal" };',
    ],
    [
      "los decimales al dibujar un importe",
      "export const A = () => <span>{x.toFixed(2)}</span>;",
      "ventas/total.tsx",
    ],
  ],
};

const DEJA_PASAR: readonly Caso[] = [
  [
    "preguntar por un derecho del plan",
    'if (await puede(empresa, "planilla.habilitado")) cobrar();',
  ],
  ["comparar un estado del documento", 'if (venta.estado === "confirmada") cobrar();'],
  ["una palabra que empieza como «plan»", 'if (planilla.estado === "activa") pagar();'],
  ["una palabra que contiene «plan»", 'const igual = explanation === "x";'],
  [
    "leer un parámetro legal con su fecha",
    'const tasa = await parametro(pais, "ventas.igv.tasa", venta.fecha);',
  ],
  ["empezar un acumulador de retenciones en cero", "let retencion = 0;"],
  ["un nombre que contiene las letras de un impuesto", "const onPage = 2;"],
  ["usar el papel de un color", ".boton {\n  background: var(--primary);\n}", "ventas/boton.css"],
  [
    "usar el papel de un color en Tailwind",
    'export const A = () => <div className="bg-primary text-foreground" />;',
    "ventas/boton.tsx",
  ],
  ["un enlace a una sección de la página", 'const destino = "#vender";'],
  ["«S/N» en una dirección", 'const direccion = "Av. Grau S/N";'],
  [
    "definir los colores en los tokens",
    ":root {\n  --cobalto: #0b1841;\n}",
    "paquetes/tokens/tema.web.css",
  ],
  [
    "moverse con las medidas de movimiento",
    ".boton {\n  transition: transform var(--duration-press) var(--ease-ui);\n}",
    "ventas/boton.css",
  ],
  [
    "moverse con las medidas de movimiento en Tailwind",
    'export const A = () => <div className="transition-transform duration-press ease-ui" />;',
    "ventas/boton.tsx",
  ],
  [
    "definir los tiempos y la curva en los tokens",
    ":root {\n  --duration-press: 90ms;\n  --ease-ui: cubic-bezier(0.2, 0.8, 0.2, 1);\n}",
    "paquetes/tokens/tema.web.css",
  ],
  [
    "un degradado lineal y una lista de propiedades",
    ".franja {\n  transition-property: opacity, transform;\n  background: linear-gradient(var(--primary), var(--border));\n}",
    "ventas/franja.css",
  ],
  ["esperar en un programa, que no es un movimiento", "setTimeout(reintentar, 150);"],
  ["el retraso de un trabajo en cola", 'await queue.add("emitir", datos, { delay: 5000 });'],
  ["la espera entre reintentos", "export const reintentos = { retries: 3, delay: 1000 };"],
  ["la vida de una caché", "export const c = { cache: { duration: 3600 } };"],
  ["un retraso que se pasa a una función propia", "reintentar({ delay: 500 });"],
  [
    "un retraso de reintento dentro de un atributo que no es de movimiento",
    "export const A = () => <Boton onPress={() => reintentar({ delay: 500 })} />;",
    "ventas/boton.tsx",
  ],
  [
    "un plazo dentro de una promesa encadenada",
    'cargar().then(() => calendario.duration(5, "minutes")).catch(fallo);',
  ],
  ["un plazo que no es un movimiento", 'export const plazo = calendario.duration(5, "minutes");'],
  [
    "un retraso de cola junto a otra clave con curva en el objeto de afuera",
    "export const x = { easing: curva, cola: { delay: 5000 } };",
  ],
  [
    "un retraso en un atributo que no es de movimiento, aunque empiece con while",
    "export const A = () => <Lista whileLoading={{ delay: 300 }} />;",
    "ventas/panel.tsx",
  ],
  [
    "el retraso de un constructor de cola encadenado, que no es una animación",
    'await Cola.nombre("x").delay(5000).enviar(datos);',
  ],
  ["el plazo de una máquina de estados", 'export const maquina = { transitionTimeout: "30s" };'],
  [
    "una función propia que se llama steps o linear",
    "export const pasos = steps(lista);\nexport const tramo = linear(0, 1);",
  ],
  [
    "usar la medida en una animación de entrada del teléfono",
    "export const A = () => <View entering={FadeIn.duration(tiempos.entra)} />;",
    "ventas/panel.tsx",
  ],
  [
    "usar la medida en una animación del teléfono",
    "export const v = withTiming(1, { duration: tokens.press });",
  ],
  [
    "usar la medida entre corchetes en Tailwind",
    'export const A = () => <div className="duration-[var(--duration-press)] ease-[var(--ease-ui)]" />;',
    "ventas/boton.tsx",
  ],
  [
    "usar la medida entre paréntesis en Tailwind",
    'export const A = () => <div className="duration-(--duration-press) ease-(--ease-ui)" />;',
    "ventas/boton.tsx",
  ],
  [
    "las clases de movimiento con nombre en Tailwind",
    'export const A = () => <div className="animate-spin transition-opacity" />;',
    "ventas/boton.tsx",
  ],
  ["nombrar la propiedad que se mueve", 'export const estilo = { transitionProperty: "opacity" };'],
  ["quitar la transición en un texto", 'export const estilo = "transition: none";'],
  [
    "una propiedad propia que no es un tiempo ni una curva",
    ".franja {\n  --fondo: linear-gradient(var(--primary), var(--border));\n  --ancho: 12px;\n  --mi-tiempo: var(--duration-press);\n}",
    "ventas/franja.css",
  ],
  ["decidir por dónde cae el dinero de un medio", 'if (medio.destino === "caja") sumar();'],
  ["decidir por un destino suelto", 'if (destino === "caja") sumar();'],
  ["decidir por el destino que nombra al medio", 'if (destinoDelMedio === "caja") sumar();'],
  ["decidir por el destino que da una función", 'if (destinoDe(medio) === "caja") sumar();'],
  ["repartir por el destino", 'switch (medio.destino) {\n  case "caja":\n    sumar();\n}'],
  ["buscar el destino en una lista", 'if (["caja", "cuenta"].includes(medio.destino)) sumar();'],
  [
    "decidir por el estado de un medio o un módulo",
    'const a = medio.estado === "activo" || estadoDelModulo === "activo";',
  ],
  ["decidir por el estado de cada medio", 'const a = medios.filter((m) => m.estado === "activo");'],
  ["decidir por el tipo de un módulo", 'if (modulo.tipo === "opcional") mostrar();'],
  ["decidir por lo que calcula una función", 'if (dondeCae(medio) === "caja") sumar();'],
  ["decidir por la acción que se pidió", 'if (accionDelMedio === "apagar") pedir();'],
  [
    "decidir por el error que respondió el servidor",
    'if (errorDelMedio.clave === "tesoreria.errores.medio_usado") ofrecerApagar();',
  ],
  [
    "decidir por el resultado de guardar un medio",
    'if (resultadoDelMedio === "guardado") cerrar();',
  ],
  ["decidir por el destino, dicho al revés", 'if (medio_destino === "caja") sumar();'],
  [
    "el código de un error dentro de una búsqueda",
    'const x = medios.some((m) => {\n  try {\n    return leer(m);\n  } catch (e) {\n    return e.code === "CV043";\n  }\n});',
  ],
  ["leer el primer medio de la lista", "const primero = medios[0];"],
  ["comparar dos medios entre sí", "const mismo = medio.nombre === otro.nombre;"],
  ["revisar que el medio tenga nombre", 'if (medio.nombre === "") avisar();'],
  ["revisar que un módulo sea un texto", 'if (typeof modulo === "string") leer(modulo);'],
  [
    "el nombre de un módulo en su registro",
    'export const registro = { modulo: "tesoreria", textos: "tesoreria" };',
  ],
  ["importar un módulo", 'import { medios } from "@coddvisor/tesoreria";\nexport { medios };'],
  [
    "los medios con que nace un país",
    'export const medios = [{ nombre: "Yape", destino: "cuenta" }];',
  ],
  [
    "un texto del catálogo",
    'export const textos = { "tesoreria.medios.titulo": "Medios de cobro" };',
  ],
  [
    "palabras que contienen «medio» o «módulo»",
    'const a = promedio === "alto" || remedio === "x" || submodulo === "y";',
  ],
  [
    "un tamaño que se llama medio",
    'const b = tamano === "medio" || ["chico", "medio"].includes(tamano);',
  ],
  [
    "la ruta de un archivo del programa",
    'const propio = modulo.startsWith("@coddvisor/") || modulo.includes("/");',
  ],
  [
    "un medio por su nombre dentro de una prueba",
    'if (medio.nombre === "Yape") revisar();',
    "tesoreria/pruebas/medio.test.ts",
  ],
  [
    "un medio por su nombre en el apoyo de las pruebas",
    'if (medio.nombre === "Yape") revisar();',
    "tesoreria/pruebas/apoyo.ts",
  ],
  ["los decimales de la moneda con toFixed", "const texto = total.toFixed(moneda.decimales);"],
  [
    "los decimales de la moneda en un formato",
    "const opciones = { maximumFractionDigits: moneda.decimales, minimumFractionDigits: moneda.decimales };",
  ],
  ["un número que se llama toFixed sin ser decimales", 'const ayuda = { toFixed: "redondear" };'],
  ["los decimales dentro de una prueba", "const texto = total.toFixed(2);", "ventas/total.test.ts"],
  [
    "los decimales en el apoyo de las pruebas",
    "const texto = total.toFixed(2);",
    "paquetes/ventas/pruebas/apoyo.ts",
  ],
  ["un ejemplo dentro de una prueba", "const IGV = 0.18;", "ventas/calculo.test.ts"],
  [
    "una excepción declarada con su motivo",
    '// biome-ignore lint/plugin/vf-03: color del logo en el PDF\nconst marca = "#FF8F1F";',
  ],
];

const RUTA = "ventas/calculo.ts";
const todos: Caso[] = [...Object.values(ATRAPA).flat(), ...DEJA_PASAR];
const carpetaDe = (indice: number) => `caso-${String(indice).padStart(2, "0")}`;

let temporal = "";
/** Los códigos que Biome avisó, por carpeta de caso. */
const avisos = new Map<string, string[]>();
/** Los avisos que Biome no dio como error: esos no harían fallar «biome ci». */
const noFrenan: string[] = [];
let salida = "";
let estado: number | null = null;

beforeAll(() => {
  temporal = realpathSync(mkdtempSync(path.join(tmpdir(), "valores-fijos-")));
  const plugins = complementos().map((archivo) => path.join(RAIZ, CARPETA, archivo));
  writeFileSync(
    path.join(temporal, "biome.json"),
    JSON.stringify({ vcs: { enabled: false }, plugins }),
  );
  todos.forEach(([, codigo, ruta = RUTA], indice) => {
    const archivo = path.join(temporal, carpetaDe(indice), ruta);
    mkdirSync(path.dirname(archivo), { recursive: true });
    writeFileSync(archivo, `${codigo}\n`);
  });
  const corrida = spawnSync(
    process.execPath,
    [BIOME, "lint", "--reporter=github", "--max-diagnostics=none", "."],
    { cwd: temporal, encoding: "utf8" },
  );
  salida = `${corrida.stdout}${corrida.stderr}`;
  estado = corrida.status;
  for (const linea of corrida.stdout.split("\n")) {
    const aviso = /^::(\w+) title=plugin,file=([^,]+),.*::(VF-\d\d)/.exec(linea);
    if (!aviso?.[1] || !aviso[2] || !aviso[3]) continue;
    const carpeta = path.relative(temporal, aviso[2]).split(path.sep)[0] ?? "";
    avisos.set(carpeta, [...(avisos.get(carpeta) ?? []), aviso[3]]);
    if (aviso[1] !== "error") noFrenan.push(`${aviso[3]} en ${carpeta}, como ${aviso[1]}`);
  }
});

afterAll(() => {
  if (temporal) rmSync(temporal, { recursive: true, force: true });
});

const codigosDe = (caso: Caso) => avisos.get(carpetaDe(todos.indexOf(caso))) ?? [];

/**
 * Los nombres que Biome 2 lee como configuración. Uno anidado con «root: false»
 * puede apagar el linter o las reglas en su carpeta, y biome ci pasa sin aviso.
 */
function esConfiguracionDeBiome(archivo: string): boolean {
  return /(^|\/)\.?biome\.jsonc?$/.test(archivo);
}

describe("PL-04: los decimales de una moneda son un dato", () => {
  it("PL-04: toFixed(2) falla y los decimales de la moneda pasan", () => {
    const caso = (nombre: string) => todos.find(([c]) => c === nombre) as Caso;
    expect(codigosDe(caso("los decimales de un importe con toFixed"))).toEqual(["VF-08"]);
    expect(codigosDe(caso("el máximo de decimales de un formato"))).toEqual(["VF-08"]);
    expect(codigosDe(caso("los decimales de la moneda con toFixed"))).toEqual([]);
    expect(codigosDe(caso("los decimales de la moneda en un formato"))).toEqual([]);
    expect(codigosDe(caso("los decimales dentro de una prueba"))).toEqual([]);
  });
});

describe("RNF-CFG-01: nadie apaga la guardia en una carpeta", () => {
  it("el único biome.json del monorepo es el de la raíz", () => {
    const archivos = execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard"],
      { cwd: RAIZ, encoding: "utf8" },
    )
      .split("\n")
      .filter((a) => esConfiguracionDeBiome(a) && !a.startsWith("sistema/"));
    // Si un día hace falta uno anidado, se cambia esta prueba a la vista.
    expect(archivos).toEqual(["biome.json"]);
  });

  it("reconoce cada nombre que Biome lee, también los ocultos", () => {
    for (const a of [
      "biome.json",
      "paquetes/x/biome.json",
      "paquetes/x/biome.jsonc",
      "paquetes/x/.biome.json",
      "paquetes/x/.biome.jsonc",
    ]) {
      expect(esConfiguracionDeBiome(a), a).toBe(true);
    }
    for (const a of ["paquetes/x/mi-biome.json", "paquetes/x/biome.json.bak"]) {
      expect(esConfiguracionDeBiome(a), a).toBe(false);
    }
  });
});

describe("RNF-CFG-01: la guardia de valores fijos", () => {
  it("biome.json carga cada complemento de su carpeta, y nada más", () => {
    const configuracion = JSON.parse(readFileSync(path.join(RAIZ, "biome.json"), "utf8")) as {
      plugins?: string[];
    };
    expect(complementos().length).toBeGreaterThan(0);
    expect([...(configuracion.plugins ?? [])].sort()).toEqual(
      complementos().map((archivo) => `./${CARPETA}/${archivo}`),
    );
  });

  it("cada aviso dice su código, dónde se explica y cómo se exenta una línea", () => {
    for (const archivo of complementos()) {
      const texto = readFileSync(path.join(RAIZ, CARPETA, archivo), "utf8");
      const nombre = archivo.replace(/\.grit$/, "");
      const codigo = /^vf-\d\d/.exec(nombre)?.[0].toUpperCase() ?? "";
      expect(Object.keys(ATRAPA), archivo).toContain(codigo);
      expect(texto, archivo).toContain(`message="${codigo}: `);
      expect(texto, archivo).toContain("03-nada-fijo-en-el-codigo.md");
      expect(texto, archivo).toContain(`biome-ignore lint/plugin/${nombre}: motivo`);
    }
  });

  it("cada aviso es un error: hace fallar biome ci y frena el cambio", () => {
    expect(avisos.size).toBeGreaterThan(0);
    expect(noFrenan).toEqual([]);
    expect(estado).not.toBe(0);
  });

  it("Biome leyó cada caso sin errores de escritura", () => {
    expect(salida).not.toMatch(/title=parse/);
  });

  for (const [codigo, casos] of Object.entries(ATRAPA)) {
    for (const caso of casos) {
      it(`atrapa ${caso[0]} (${codigo})`, () => {
        expect(codigosDe(caso)).toEqual([codigo]);
      });
    }
  }

  for (const caso of DEJA_PASAR) {
    it(`deja pasar ${caso[0]}`, () => {
      expect(codigosDe(caso)).toEqual([]);
    });
  }
});
