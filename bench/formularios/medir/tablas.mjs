// Arma las tablas del informe (../resultados/formularios.md) a partir de lo
// medido (../resultados/formularios-*.json) y las imprime en Markdown, listas
// para pegar. Así ninguna cifra del informe se copia a mano.
//
//   node medir/tablas.mjs

import { existsSync, readFileSync } from "node:fs";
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
  ["simulador de iPhone", leer("formularios-iphone.json")],
  ["emulador de Android", leer("formularios-android.json")],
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
const seccion = (titulo, cuerpo) => console.log(`\n### ${titulo}\n\n${cuerpo}`);

const MOMENTOS = [
  ["al-enviar", "antes de enviar", "Antes de enviar"],
  ["al-enviar", "después de un envío con errores", "Después de un envío con errores"],
  ["al-cambiar", "antes de enviar", "Validando en cada cambio"],
];
const dibujos = (m) =>
  m === undefined
    ? "sin medir"
    : `${veces(m.dibujosPorTecla.formulario)} + ${veces(m.dibujosPorTecla.elCampo)} + ${veces(m.dibujosPorTecla.losOtrosNueve)}`;

if (web !== null) {
  const sinFreno = web.alEscribir.filter((m) => m.freno === 1);
  seccion(
    `Dibujos por tecla en el navegador (${web.navegador}; formulario + el campo + los otros nueve)`,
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

for (const [nombre, medido] of telefonos) {
  if (medido === null) continue;
  const letraPorLetra = medido.alEscribir.filter((m) => m.comoSeEscribe === "letra por letra");
  seccion(
    `Dibujos por tecla en el ${nombre} (${medido.donde}; formulario + el campo + los otros nueve)`,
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
  const deCorrido = medido.alEscribir.filter((m) => m.comoSeEscribe === "todo de corrido");
  const celda = (m) =>
    m === undefined || m.medido === false
      ? "sin medir"
      : `${numero(m.milisegundosPorTecla.hastaDibujar.mediana, 2)} (${numero(m.milisegundosPorTecla.hastaDibujar.p95, 2)}); ${m.llegoCompleto ? "llegó entero" : `NO llegó entero: «${m.escrito}»`}`;
  seccion(
    `Milisegundos por tecla en el ${nombre}, escribiendo de corrido: mediana (p95), y si lo escrito llegó entero`,
    tabla(
      ["Versión", "Controlado", "No controlado", "Controlado, con 100 ms de carga", "No controlado, con 100 ms de carga"],
      Object.keys(NOMBRES)
        .filter((v) => deCorrido.some((m) => m.variante === v))
        .map((v) => [
          NOMBRES[v],
          ...[
            ["controlado", 0],
            ["no-controlado", 0],
            ["controlado", 100],
            ["no-controlado", 100],
          ].map(([campo, carga]) =>
            celda(deCorrido.find((m) => m.variante === v && m.campo === campo && m.cargaMs === carga)),
          ),
        ]),
    ),
  );
  seccion(
    `Con 100 ms de carga en el ${nombre}: cambios que recibió JavaScript y veces que se dibujó el campo, de ${deCorrido[0]?.letras ?? "?"} letras`,
    tabla(
      ["Versión", "Controlado", "No controlado"],
      Object.keys(NOMBRES)
        .filter((v) => deCorrido.some((m) => m.variante === v))
        .map((v) => [
          NOMBRES[v],
          ...["controlado", "no-controlado"].map((campo) => {
            const m = deCorrido.find((x) => x.variante === v && x.campo === campo && x.cargaMs === 100);
            return m === undefined || m.medido === false
              ? "sin medir"
              : `${m.cambiosQueRecibioJavaScript} cambios, ${m.dibujos.elCampo} dibujos`;
          }),
        ]),
    ),
  );
  seccion(
    `Espera de la tecla antes de llegar a JavaScript en el ${nombre}, sin carga: mediana (p95) en milisegundos`,
    tabla(
      ["Versión", "Controlado", "No controlado"],
      Object.keys(NOMBRES)
        .filter((v) => deCorrido.some((m) => m.variante === v))
        .map((v) => [
          NOMBRES[v],
          ...["controlado", "no-controlado"].map((campo) => {
            const m = deCorrido.find((x) => x.variante === v && x.campo === campo && x.cargaMs === 0);
            return m === undefined || m.medido === false
              ? "sin medir"
              : `${numero(m.milisegundosPorTecla.desdeElEvento.mediana, 2)} (${numero(m.milisegundosPorTecla.desdeElEvento.p95, 2)})`;
          }),
        ]),
    ),
  );
  console.log(
    `\nFunciona en el ${nombre}: ${Object.entries(medido.funciona)
      .map(([v, r]) => `${v} ${r.funciona ? "sí" : "NO"}`)
      .join(", ")}. App: ${JSON.stringify(medido.app)}`,
  );
}
