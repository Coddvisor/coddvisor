// Arma las tablas del informe (../resultados/formularios.md) a partir de lo
// medido (../resultados/formularios-*.json). Así ninguna cifra de una tabla se
// copia a mano.
//
//   node medir/tablas.mjs             las imprime
//   node medir/tablas.mjs --escribir  las pone en el informe, cada una con su
//                                     título, entre sus marcas:
//                                     <!-- tabla:nombre --> y <!-- fin:nombre -->

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const resultados = fileURLToPath(new URL("../../resultados/", import.meta.url));
const leer = (nombre) => {
  const archivo = join(resultados, nombre);
  return existsSync(archivo) ? JSON.parse(readFileSync(archivo, "utf8")) : null;
};
const web = leer("formularios-web.json");
const peso = leer("formularios-peso.json");
const tipos = leer("formularios-tipos.json");
const telefonos = [
  ["iphone", "simulador de iPhone", leer("formularios-iphone.json")],
  ["android", "emulador de Android", leer("formularios-android.json")],
];

const NOMBRES = {
  "a-mano": "Sin librería",
  rhf: "React Hook Form, campo controlado",
  "rhf-registro": "React Hook Form con «register» (solo web)",
  tanstack: "TanStack Form, esquema entero",
  "tanstack-por-campo": "TanStack Form, regla por campo",
};
const numero = (n, decimales = 0) =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
const veces = (n) => (Number.isInteger(n) ? String(n) : numero(n, 2));
/** En KiB: 1,024 bytes. */
const kb = (bytes) => numero(bytes / 1024, 1);
const tabla = (titulos, filas) =>
  [
    `| ${titulos.join(" | ")} |`,
    `|${titulos.map(() => "---").join("|")}|`,
    ...filas.map((f) => `| ${f.join(" | ")} |`),
  ].join("\n");
/** Cada tabla, con el nombre de su marca en el informe. */
const tablas = new Map();
const seccion = (nombre, titulo, cuerpo) => tablas.set(nombre, { titulo, cuerpo });

const MOMENTOS = [
  ["al-enviar", "antes de enviar", "Antes de enviar"],
  ["al-enviar", "después de un envío con errores", "Después de un envío con errores"],
  ["al-cambiar", "antes de enviar", "Validando en cada cambio"],
];
const dibujos = (m) =>
  m === undefined || m.medido === false
    ? "sin medir"
    : `${veces(m.dibujosPorTecla.formulario)} + ${veces(m.dibujosPorTecla.elCampo)} + ${veces(m.dibujosPorTecla.losOtrosNueve)}`;

if (web !== null) {
  const sinFreno = web.alEscribir.filter((m) => m.freno === 1);
  seccion(
    "web-dibujos",
    `Dibujos por tecla en el navegador (Chromium ${web.navegador}; formulario + el campo + los otros nueve)`,
    tabla(
      ["Versión", ...MOMENTOS.map((m) => m[2])],
      Object.keys(NOMBRES).map((v) => [
        NOMBRES[v],
        ...MOMENTOS.map(([validar, momento]) =>
          dibujos(sinFreno.find((m) => m.variante === v && m.validar === validar && m.momento === momento)),
        ),
      ]),
    ),
  );
  seccion(
    "web-errores",
    "Errores a la vista en los otros nueve campos después de escribir, validando en cada cambio (navegador)",
    tabla(
      ["Versión", "Errores a la vista"],
      Object.keys(NOMBRES).map((v) => [
        NOMBRES[v],
        String(
          sinFreno.find((m) => m.variante === v && m.validar === "al-cambiar")?.erroresALaVista ?? "",
        ),
      ]),
    ),
  );
  const frenos = [...new Set(web.alEscribir.map((m) => m.freno))];
  const ms = (m) =>
    m.milisegundosPorTecla.hastaDibujar.cuantas > 0
      ? `${numero(m.milisegundosPorTecla.hastaDibujar.mediana, 2)} (${numero(m.milisegundosPorTecla.hastaDibujar.p95, 2)})`
      : `no dibuja; ${numero(m.milisegundosPorTecla.enElManejador.mediana, 2)} (${numero(m.milisegundosPorTecla.enElManejador.p95, 2)}) en el manejador`;
  seccion(
    "web-milisegundos",
    "Milisegundos por tecla en el navegador, después de un envío con errores: mediana (p95)",
    tabla(
      ["Versión", ...frenos.map((f) => (f === 1 ? "Sin freno" : `Con freno ×${f}`))],
      Object.keys(NOMBRES).map((v) => [
        NOMBRES[v],
        ...frenos.map((f) =>
          ms(
            web.alEscribir.find(
              (m) => m.variante === v && m.freno === f && m.momento.startsWith("después"),
            ),
          ),
        ),
      ]),
    ),
  );
  seccion(
    "web-peso",
    "Peso en el navegador: lo que cada versión suma a la página con el formulario a mano",
    tabla(
      ["Versión", "KiB", "KiB con gzip"],
      ["rhf", "rhf-registro", "tanstack"].map((v) => [
        NOMBRES[v].replace(", esquema entero", "").replace(", campo controlado", ""),
        kb(web.peso[v].bytes),
        kb(web.peso[v].gzip),
      ]),
    ),
  );
}

if (peso !== null) {
  for (const [plataforma, medido] of Object.entries(peso.plataformas)) {
    seccion(
      `peso-${plataforma}`,
      `Peso en Hermes, exportado para ${plataforma === "ios" ? "iPhone" : "Android"} (KiB del archivo .hbc)`,
      tabla(
        ["Versión", "La app entera", "Suma sobre el formulario a mano", "Suma con gzip", "Módulos"],
        Object.entries(medido).map(([v, m]) => [
          NOMBRES[v].replace(", esquema entero", "").replace(", campo controlado", ""),
          kb(m.bytes),
          m.masQueAMano === null ? "—" : kb(m.masQueAMano.bytes),
          m.masQueAMano === null ? "—" : kb(m.masQueAMano.gzip),
          String(m.modulosEnTotal),
        ]),
      ),
    );
  }
}

if (tipos !== null) {
  seccion(
    "tipos",
    `Tipos con TypeScript ${tipos.typescript.replace("Version ", "")}`,
    tabla(
      ["Versión", "Pasa", "Pasa sin saltarse los tipos de la librería", "Tipos", "Instancias", "Segundos de revisión"],
      Object.entries(tipos.porVersion).map(([v, m]) => [
        NOMBRES[v].replace(", esquema entero", "").replace(", campo controlado", ""),
        m.pasa ? "sí" : "no",
        m.conLosTiposDeLasLibrerias.pasa ? "sí" : "no",
        numero(m.tipos),
        numero(m.instancias),
        numero(m.segundosDeRevision, 3),
      ]),
    ),
  );
}

for (const [marca, nombre, medido] of telefonos) {
  if (medido === null) continue;
  const letraPorLetra = medido.alEscribir.filter((m) => m.comoSeEscribe === "letra por letra");
  seccion(
    `${marca}-dibujos`,
    `Dibujos por tecla en el ${nombre} (${medido.donde.replace(/^(Simulador|Emulador) de /, "").replace(" (", ", ").replace(")", "")}; formulario + el campo + los otros nueve)`,
    tabla(
      ["Versión", ...MOMENTOS.map((m) => m[2])],
      Object.keys(NOMBRES)
        .filter((v) => letraPorLetra.some((m) => m.variante === v))
        .map((v) => [
          NOMBRES[v],
          ...MOMENTOS.map(([validar, momento]) =>
            dibujos(
              letraPorLetra.find((m) => m.variante === v && m.validar === validar && m.momento === momento),
            ),
          ),
        ]),
    ),
  );
  // Con más programas esperando procesador que núcleos rápidos, la máquina estaba cargada: esa cifra lleva su marca.
  const limite =
    medido.cargaDeLaMaquina?.nucleosRapidos ??
    medido.cargaDeLaMaquina?.nucleos ??
    Number.POSITIVE_INFINITY;
  const cargada = (m) => typeof m.cargaDeLaMaquina === "number" && m.cargaDeLaMaquina > limite;
  const medidos = medido.alEscribir.filter((m) => m.medido !== false);
  /** La nota del título de una tabla, si alguna de sus cifras se midió con la computadora cargada. */
  const conMarca = (casos) =>
    casos.some((m) => m.medido !== false && cargada(m))
      ? ". Con «*», lo medido con la computadora cargada"
      : "";
  const ms = (m, cual) =>
    m === undefined || m.medido === false
      ? "sin medir"
      : `${numero(m.milisegundosPorTecla[cual].mediana, 2)} (${numero(m.milisegundosPorTecla[cual].p95, 2)})${cargada(m) ? " *" : ""}`;
  // Los casos de los que el informe da milisegundos: los que no llevan trabajo de más por tecla.
  const deTiempos = medidos.filter(
    (m) => m.cargaMs === 0 && typeof m.cargaDeLaMaquina === "number",
  );
  if (deTiempos.length > 0) {
    const cargas = deTiempos.map((m) => m.cargaDeLaMaquina);
    seccion(
      `${marca}-carga-de-la-maquina`,
      `Carga de la computadora mientras se medían los milisegundos por tecla en el ${nombre}`,
      tabla(
        [
          "La más baja",
          "La más alta",
          "Núcleos rápidos de la computadora",
          "Casos medidos",
          "Casos con la computadora cargada (llevan «*»)",
        ],
        [
          [
            numero(Math.min(...cargas), 1),
            numero(Math.max(...cargas), 1),
            String(limite),
            String(deTiempos.length),
            String(deTiempos.filter(cargada).length),
          ],
        ],
      ),
    );
  }
  seccion(
    `${marca}-milisegundos-por-momento`,
    `Milisegundos por tecla en el ${nombre}, letra por letra, con el campo controlado: mediana (p95)${conMarca(letraPorLetra)}`,
    tabla(
      ["Versión", ...MOMENTOS.map((m) => m[2])],
      Object.keys(NOMBRES)
        .filter((v) => letraPorLetra.some((m) => m.variante === v))
        .map((v) => [
          NOMBRES[v],
          ...MOMENTOS.map(([validar, momento]) => {
            const m = letraPorLetra.find(
              (x) => x.variante === v && x.validar === validar && x.momento === momento,
            );
            return ms(m, "hastaDibujar");
          }),
        ]),
    ),
  );
  const deCorrido = medido.alEscribir.filter((m) => m.comoSeEscribe === "todo de corrido");
  const versiones = Object.keys(NOMBRES).filter((v) => deCorrido.some((m) => m.variante === v));
  // La carga de la prueba: la mayor de las que se midieron.
  const carga = Math.max(...deCorrido.map((m) => m.cargaMs));
  const caso = (v, campo, cargaMs) =>
    deCorrido.find((m) => m.variante === v && m.campo === campo && m.cargaMs === cargaMs);
  const sinCarga = deCorrido.filter((m) => m.cargaMs === 0);
  const conLaCarga = deCorrido.filter((m) => m.cargaMs === carga);
  seccion(
    `${marca}-milisegundos`,
    `Milisegundos por tecla en el ${nombre}, escribiendo de corrido y sin carga: mediana (p95)${conMarca(sinCarga)}`,
    tabla(
      ["Versión", "Controlado", "No controlado"],
      versiones.map((v) => [
        NOMBRES[v],
        ms(caso(v, "controlado", 0), "hastaDibujar"),
        ms(caso(v, "no-controlado", 0), "hastaDibujar"),
      ]),
    ),
  );
  // La espera dice si JavaScript se atrasó de verdad: sin atraso, es la misma que sin carga.
  // Los dibujos son los que había al leer lo medido: con JavaScript atrasado, alguno llega después.
  const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const conCarga = (m) =>
    m === undefined || m.medido === false
      ? "sin medir"
      : `${m.llegoCompleto ? "Llegó entero" : `NO llegó entero: «${m.escrito}»`}; ${cuantos(m.cambiosQueRecibioJavaScript, "cambio", "cambios")}, ${cuantos(m.dibujos.elCampo, "dibujo", "dibujos")} del campo; espera de ${numero(m.milisegundosPorTecla.desdeElEvento.mediana)} ms${cargada(m) ? " *" : ""}`;
  seccion(
    `${marca}-carga`,
    `Con ${carga} ms de trabajo de más por tecla en el ${nombre}, al escribir ${deCorrido[0]?.letras ?? "?"} letras de corrido. La espera es la mediana de lo que esperó cada tecla antes de llegar a JavaScript${conMarca(conLaCarga)}`,
    tabla(
      ["Versión", "Controlado", "No controlado"],
      versiones.map((v) => [
        NOMBRES[v],
        conCarga(caso(v, "controlado", carga)),
        conCarga(caso(v, "no-controlado", carga)),
      ]),
    ),
  );
  seccion(
    `${marca}-espera`,
    `Espera de la tecla antes de llegar a JavaScript en el ${nombre}, sin carga: mediana (p95) en milisegundos${conMarca(sinCarga)}`,
    tabla(
      ["Versión", "Controlado", "No controlado"],
      versiones.map((v) => [
        NOMBRES[v],
        ms(caso(v, "controlado", 0), "desdeElEvento"),
        ms(caso(v, "no-controlado", 0), "desdeElEvento"),
      ]),
    ),
  );
  seccion(
    `${marca}-funciona`,
    `Valida y envía en el ${nombre}`,
    tabla(
      ["Versión", "Enviar vacío muestra cada error con su frase, y enviar lleno entrega lo del esquema"],
      Object.entries(medido.funciona).map(([v, r]) => [NOMBRES[v], r.funciona ? "sí" : "NO"]),
    ),
  );
}

// El ritmo de Maestro: cuánto tarda en escribir de corrido, sin carga. De ahí sale
// cuánta carga hace falta para que JavaScript se atrase. Es un tope: cuenta toda
// la orden de escribir, con su arranque y su cierre, no solo el tiempo entre letras.
{
  const filas = [];
  for (const [, nombre, medido] of telefonos) {
    if (medido === null) continue;
    const casos = medido.alEscribir.filter(
      (m) =>
        m.medido !== false &&
        m.comoSeEscribe === "todo de corrido" &&
        m.cargaMs === 0 &&
        typeof m.segundosQueTardoMaestroEnEscribir === "number",
    );
    const donde = nombre.charAt(0).toUpperCase() + nombre.slice(1);
    if (casos.length === 0) {
      filas.push([donde, "sin medir", "sin medir", "sin medir"]);
      continue;
    }
    const orden = casos.map((m) => m.segundosQueTardoMaestroEnEscribir).sort((a, b) => a - b);
    const mediana = orden[Math.ceil(orden.length / 2) - 1];
    const letras = casos[0].letras;
    filas.push([
      donde,
      String(letras),
      numero(mediana, 1),
      numero((mediana * 1000) / letras),
    ]);
  }
  if (filas.length > 0) {
    seccion(
      "telefonos-ritmo",
      "Cuánto tarda Maestro en escribir de corrido, sin carga: la mediana de los casos",
      tabla(
        ["Dónde", "Letras", "Segundos de toda la orden", "Milisegundos por letra, como mucho"],
        filas,
      ),
    );
  }
}

// Cuántas veces tarda una versión lo que tarda otra: el cociente de sus medianas.
{
  const filas = [];
  for (const [, nombre, medido] of telefonos) {
    if (medido === null) continue;
    const mediana = (v, [validar, momento]) => {
      const m = medido.alEscribir.find(
        (x) =>
          x.comoSeEscribe === "letra por letra" &&
          x.variante === v &&
          x.validar === validar &&
          x.momento === momento,
      );
      return m === undefined || m.medido === false
        ? null
        : m.milisegundosPorTecla.hastaDibujar.mediana;
    };
    filas.push([
      nombre.charAt(0).toUpperCase() + nombre.slice(1),
      ...MOMENTOS.map((momento) => {
        const entero = mediana("tanstack", momento);
        const rhf = mediana("rhf", momento);
        return entero === null || rhf === null || rhf === 0 ? "sin medir" : numero(entero / rhf, 1);
      }),
    ]);
  }
  if (filas.length > 0) {
    seccion(
      "telefonos-veces",
      "TanStack Form con el esquema entero frente a React Hook Form: cuántas veces tarda, según las medianas de las dos tablas de arriba",
      tabla(["Dónde", ...MOMENTOS.map((m) => m[2])], filas),
    );
  }
}

if (process.argv.includes("--escribir")) {
  const informe = join(resultados, "formularios.md");
  let texto = readFileSync(informe, "utf8");
  const sinUsar = [];
  for (const [nombre, { titulo, cuerpo }] of tablas) {
    const abre = `<!-- tabla:${nombre} -->`;
    const cierra = `<!-- fin:${nombre} -->`;
    const desde = texto.indexOf(abre);
    const hasta = texto.indexOf(cierra);
    if (desde < 0 || hasta < desde) {
      sinUsar.push(nombre);
      continue;
    }
    texto = `${texto.slice(0, desde + abre.length)}\n**${titulo}**\n\n${cuerpo}\n${texto.slice(hasta)}`;
  }
  // Una marca del informe sin su tabla es un dato que falta medir.
  const sinTabla = [...texto.matchAll(/<!-- tabla:([\w-]+) -->/g)]
    .map((m) => m[1])
    .filter((nombre) => !tablas.has(nombre));
  writeFileSync(informe, texto);
  console.log(`Escrito: ${informe}`);
  if (sinUsar.length > 0) console.log(`Tablas que el informe no usa: ${sinUsar.join(", ")}`);
  if (sinTabla.length > 0) {
    console.error(`Marcas del informe sin datos: ${sinTabla.join(", ")}`);
    process.exit(1);
  }
} else {
  for (const [nombre, { titulo, cuerpo }] of tablas) {
    console.log(`\n### ${titulo} [${nombre}]\n\n${cuerpo}`);
  }
}
