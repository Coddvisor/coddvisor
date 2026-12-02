// Arma la ronda de letras (encargo-letras.md, D10): dos versiones nuevas a
// partir de variantes/design-taste-frontend-marca, la que ganó la tercera
// ronda, que cambian solo las letras.
//
// Uso (desde bench/):
//   node diseno/armar-letras.mjs
//
// Cambia cuatro cosas y nada más: el enlace de Google Fonts, las variables
// --font-display, --font-text y --font-mono, y --display-tracking. Falla si
// alguna no aparece exactamente una vez o si cambia otra línea.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PANTALLAS } from "./medir.mjs";

const AQUI = fileURLToPath(new URL(".", import.meta.url));
const BASE = "design-taste-frontend-marca";
const ORIGEN = join(AQUI, "variantes", BASE);

const MONO_RESPALDO = 'ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace';
const LETRAS = {
  geist: { nombre: "Geist", css: '"Geist",system-ui,sans-serif', google: "Geist:wght@400..500" },
  geistMono: { nombre: "Geist Mono", css: `"Geist Mono",${MONO_RESPALDO}`, google: "Geist+Mono:wght@400" },
  // Los pesos que usan las pantallas: 400 y 500. Space Mono no tiene 500; se usa
  // solo a 400, como Geist Mono en la versión que ganó.
  grotesk: { nombre: "Space Grotesk", css: '"Space Grotesk",system-ui,sans-serif', google: "Space+Grotesk:wght@400;500" },
  spaceMono: { nombre: "Space Mono", css: `"Space Mono",${MONO_RESPALDO}`, google: "Space+Mono:wght@400" },
};

// El espaciado de los títulos va con cada letra: -0.035em está ajustado para
// Geist; -0.02em es el que la guía de marca da a los títulos en Space Grotesk.
const ANTES = {
  display: `--font-display: ${LETRAS.geist.css}`,
  text: `--font-text: ${LETRAS.geist.css}`,
  mono: `--font-mono: ${LETRAS.geistMono.css}`,
  tracking: "--display-tracking: -0.035em",
};

const VERSIONES = {
  "design-taste-frontend-letras-marca": {
    resumen: "las letras de la marca: Space Grotesk en todo y Space Mono en códigos y comprobantes",
    display: LETRAS.grotesk,
    text: LETRAS.grotesk,
    mono: LETRAS.spaceMono,
    tracking: "-0.02em",
  },
  "design-taste-frontend-letras-mezcla": {
    resumen: "la mezcla: Space Grotesk en títulos y cifras grandes, Geist en el texto y Geist Mono en códigos",
    display: LETRAS.grotesk,
    text: LETRAS.geist,
    mono: LETRAS.geistMono,
    tracking: "-0.02em",
  },
};

const GOOGLE = /https:\/\/fonts\.googleapis\.com\/css2\?[^"]*/g;

function una(texto, buscado, puesto, donde) {
  const veces = texto.split(buscado).length - 1;
  if (veces !== 1) throw new Error(`${donde}: «${buscado}» aparece ${veces} veces; se esperaba una`);
  return texto.replace(buscado, puesto);
}

for (const [carpeta, v] of Object.entries(VERSIONES)) {
  const destino = join(AQUI, "variantes", carpeta);
  mkdirSync(destino, { recursive: true });
  for (const pantalla of Object.keys(PANTALLAS)) {
    const donde = `${BASE}/${pantalla}.html`;
    const original = readFileSync(join(ORIGEN, `${pantalla}.html`), "utf8");

    const enlaces = original.match(GOOGLE) ?? [];
    if (enlaces.length !== 1) throw new Error(`${donde}: ${enlaces.length} enlaces de Google Fonts; se esperaba uno`);
    // La mono se carga solo donde la versión que ganó la cargaba: en las otras
    // pantallas no hay ningún código que la use.
    const cargabaMono = enlaces[0].includes(LETRAS.geistMono.google);
    const familias = [...new Set([v.display.google, v.text.google, ...(cargabaMono ? [v.mono.google] : [])])];
    const enlace = `https://fonts.googleapis.com/css2?${familias.map((f) => `family=${f}`).join("&")}&display=swap`;

    let nuevo = una(original, enlaces[0], enlace, donde);
    nuevo = una(nuevo, ANTES.display, `--font-display: ${v.display.css}`, donde);
    nuevo = una(nuevo, ANTES.text, `--font-text: ${v.text.css}`, donde);
    nuevo = una(nuevo, ANTES.mono, `--font-mono: ${v.mono.css}`, donde);
    nuevo = una(nuevo, ANTES.tracking, `--display-tracking: ${v.tracking}`, donde);

    // Solo pueden haber cambiado la línea del enlace y la de las variables.
    const a = original.split("\n");
    const b = nuevo.split("\n");
    if (a.length !== b.length) throw new Error(`${donde}: cambió el número de líneas`);
    const distintas = a.map((l, i) => (l === b[i] ? null : i + 1)).filter(Boolean);
    const esperadas = new Set([enlaces[0], ANTES.display].map((s) => a.findIndex((l) => l.includes(s)) + 1));
    if (!distintas.every((n) => esperadas.has(n))) throw new Error(`${donde}: cambiaron las líneas ${distintas.join(", ")}`);

    // Un comentario al comienzo del estilo dice qué es; armar-comparacion.mjs
    // quita los comentarios, así que no delata nada.
    nuevo = una(
      nuevo,
      "<style>",
      `<style>\n/* Ronda de letras (encargo-letras.md): igual a ${BASE}, con ${v.resumen}. Lo arma armar-letras.mjs. */`,
      donde,
    );
    writeFileSync(join(destino, `${pantalla}.html`), nuevo);
  }
  copyFileSync(join(ORIGEN, "LICENCIA-taste-skill.txt"), join(destino, "LICENCIA-taste-skill.txt"));
  writeFileSync(
    join(destino, "notas.md"),
    `# Ronda de letras: ${v.resumen}

Encargo: \`bench/diseno/encargo-letras.md\` (D10, 2-dic-2026). Es la versión
que ganó la tercera ronda (\`variantes/${BASE}/\`, sus notas están ahí) con otras
letras. La arma \`armar-letras.mjs\`; no se edita a mano.

| Papel | Letra |
|---|---|
| Títulos y cifras grandes (\`--font-display\`) | ${v.display.nombre} |
| Texto, botones y campos (\`--font-text\`) | ${v.text.nombre} |
| Códigos y comprobantes (\`--font-mono\`) | ${v.mono.nombre} |
| Espaciado de los títulos (\`--display-tracking\`) | ${v.tracking} (en la que ganó, -0.035em, ajustado para Geist) |

Todo lo demás es igual: tamaños, pesos (400 y 500), colores, armado, textos,
íconos, movimiento y datos.
`,
  );
  console.log(`Escrito diseno/variantes/${carpeta}/ (${Object.keys(PANTALLAS).length} pantallas, ${v.resumen})`);
}
