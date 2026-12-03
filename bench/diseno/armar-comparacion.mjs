// Arma diseno/comparar.html: las versiones de la prueba de diseño, con letras
// sorteadas, para ordenarlas a ciegas y revelar después cuál es cuál.
//
// Uso (desde bench/):
//   node diseno/armar-comparacion.mjs
//     la segunda ronda: todas las carpetas de variantes/ menos las de FUERA.
//   node diseno/armar-comparacion.mjs --solo=actual,design-taste-frontend-kit,design-taste-frontend-marca --salida=comparar-marca.html
//     solo esas carpetas, en otro archivo (la tercera ronda, encargo-kit-marca.md).
//   node diseno/armar-comparacion.mjs --solo=... --salida=comparar-letras.html --medicion=medicion-letras.json --aviso=letras
//     la ronda de letras (encargo-letras.md): lee su propia medición y avisa arriba qué cambia.
//
// La página no depende de otros archivos: cada pantalla va dentro, y se muestra
// en un marco de teléfono o de navegador. El marco es gris a propósito, para que
// no favorezca a ninguna paleta. Lo que la persona elige queda guardado en su
// navegador (localStorage).
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PANTALLAS } from "./medir.mjs";

const AQUI = fileURLToPath(new URL(".", import.meta.url));

const GUIAS = {
  actual: "Estilo actual de Coddvisor (marca y bases, sin skill de terceros)",
  "frontend-design": "frontend-design (anthropics/skills)",
  "design-taste-frontend": "design-taste-frontend (taste-skill 2.5.1), primera ronda: solo sus reglas",
  "design-taste-frontend-kit": "design-taste-frontend (taste-skill 2.5.1) con su kit completo: scripts, piezas y controles",
  // Dice sus letras: en la ronda de letras, sin eso no se sabe cuál era Geist.
  "design-taste-frontend-marca": "design-taste-frontend (taste-skill 2.5.1) con su kit completo y los colores de la marca, y sus letras: Geist y Geist Mono",
  "refactoring-ui": "refactoring-ui (edisonmbli/refactoring-ui-skill)",
  "design-taste-frontend-letras-marca": "La que ganó la tercera ronda, con las letras de la marca: Space Grotesk y Space Mono",
  "design-taste-frontend-letras-mezcla": "La que ganó la tercera ronda, con Space Grotesk en títulos y cifras grandes y Geist en el texto",
};

// Versiones que quedan en el repositorio pero no entran a la comparación por
// omisión. La primera ronda de design-taste-frontend jugó sin su kit; la
// reemplaza la segunda (encargo-kit-completo.md), por pedido del fundador del
// 2-dic-2026. La tercera ronda (los colores de la marca) tiene su propia
// comparación, con --solo y --salida; también la ronda de letras (encargo-letras.md).
const FUERA = new Set([
  "design-taste-frontend",
  "design-taste-frontend-marca",
  "design-taste-frontend-letras-marca",
  "design-taste-frontend-letras-mezcla",
]);

const opcion = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const SOLO = opcion("solo") ? new Set(opcion("solo").split(",")) : null;
const SALIDA = opcion("salida") ?? "comparar.html";
if (!/^[a-z0-9-]+\.html$/.test(SALIDA)) throw new Error("--salida debe ser un nombre de archivo .html, sin carpetas");
const MEDICION = opcion("medicion") ?? "medicion.json";
if (!/^[a-z0-9-]+\.json$/.test(MEDICION)) throw new Error("--medicion debe ser un nombre de archivo .json de resultados/");
// Un aviso fijo arriba de la comparación, para una ronda que cambia una sola cosa.
const AVISOS = {
  letras: "En esta ronda solo cambian las letras. Los colores, los tamaños, el armado, los textos y los datos son los mismos en todas.",
};
const AVISO = opcion("aviso") ? AVISOS[opcion("aviso")] : null;
if (opcion("aviso") && !AVISO) throw new Error(`--aviso no conocido; los que hay: ${Object.keys(AVISOS).join(", ")}`);

// Palabras que delatarían a una versión si quedaran en el código que se ve.
const DELATORAS = /taste-?skill|tasteskill|frontend-design|refactoring-ui/i;

// Los comentarios del código nombran la skill que guió cada versión: se quitan
// para que la comparación siga a ciegas. Solo los de HTML y los de CSS dentro de
// <style>; el JavaScript de las pantallas no se toca.
function sinComentarios(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/gi, (_, a, css, c) => a + css.replace(/\/\*[\s\S]*?\*\//g, "") + c);
}

const carpetas = readdirSync(join(AQUI, "variantes"), { withFileTypes: true })
  .filter((d) => d.isDirectory() && (SOLO ? SOLO.has(d.name) : !FUERA.has(d.name)))
  .map((d) => d.name);
if (SOLO) for (const c of SOLO) if (!carpetas.includes(c)) throw new Error(`No existe la carpeta variantes/${c}`);
const NUMERO = ["cero", "una", "dos", "tres", "cuatro", "cinco", "seis"][carpetas.length];
const PUNTOS = carpetas.map((_, i) => `${i + 1}º vale ${carpetas.length - 1 - i}`);
const PUNTOS_TEXTO = PUNTOS.slice(0, -1).join(", ") + " y " + PUNTOS.at(-1);
// Orden al azar y claves sin nombre, para que ni el orden ni el código delaten.
carpetas.sort(() => Math.random() - 0.5);

const versiones = {};
const nombres = {};
for (const c of carpetas) {
  // Clave fija por versión (así un nuevo armado no borra lo que la persona ya
  // eligió), pero que no deja ver el nombre.
  const clave = createHash("sha256").update("coddvisor-prueba-diseno-2026-12-02:" + c).digest("hex").slice(0, 8);
  const pantallas = {};
  for (const p of Object.keys(PANTALLAS)) {
    const f = join(AQUI, "variantes", c, `${p}.html`);
    pantallas[p] = existsSync(f) ? sinComentarios(readFileSync(f, "utf8")) : null;
    if (pantallas[p] && DELATORAS.test(pantallas[p])) {
      console.error(`Ojo: ${c}/${p}.html nombra una skill fuera de los comentarios; la comparación dejaría de ser a ciegas.`);
      process.exitCode = 1;
    }
  }
  const notas = join(AQUI, "variantes", c, "notas.md");
  versiones[clave] = pantallas;
  nombres[clave] = { carpeta: c, guia: GUIAS[c] ?? c, notas: existsSync(notas) ? readFileSync(notas, "utf8") : "" };
}

const medicionArchivo = join(AQUI, "resultados", MEDICION);
const medicion = existsSync(medicionArchivo) ? JSON.parse(readFileSync(medicionArchivo, "utf8")) : null;

const datos = {
  armado: new Date().toISOString(),
  pantallas: Object.fromEntries(Object.entries(PANTALLAS).map(([k, p]) => [k, { nombre: p.nombre, ancho: p.ancho, alto: p.alto, movil: p.movil }])),
  versiones,
  // Los nombres van codificados para no verlos por accidente en el código.
  secreto: Buffer.from(JSON.stringify({ nombres, medicion })).toString("base64"),
};
const seguro = JSON.stringify(datos).replace(/</g, "\\u003c");

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prueba de diseño a ciegas</title>
<style>
  :root {
    --fondo: #f4f4f5; --hoja: #ffffff; --tinta: #18181b; --tenue: #52525b; --borde: #d4d4d8;
    --marco: #27272a; --elegido: #18181b; --sobre-elegido: #ffffff; --foco: #2563eb;
    --radio: 10px; --letra: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--fondo); color: var(--tinta); font: 15px/1.5 var(--letra); }
  header { padding: 20px 24px 8px; max-width: 1600px; margin: 0 auto; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  header p { margin: 0; color: var(--tenue); max-width: 820px; }
  nav { position: sticky; top: 0; z-index: 5; background: var(--fondo); border-bottom: 1px solid var(--borde); }
  nav .fila { display: flex; gap: 4px; max-width: 1600px; margin: 0 auto; padding: 8px 24px; flex-wrap: wrap; align-items: center; }
  button { font: inherit; color: inherit; cursor: pointer; }
  :focus-visible { outline: 3px solid var(--foco); outline-offset: 2px; }
  .pestana { border: 1px solid var(--borde); background: var(--hoja); border-radius: 999px; padding: 8px 14px; min-height: 40px; }
  .pestana[aria-selected="true"], .pestana[aria-pressed="true"] { background: var(--elegido); color: var(--sobre-elegido); border-color: var(--elegido); }
  .pestana .hecho { margin-left: 6px; }
  .espacio { flex: 1; }
  main { max-width: 1600px; margin: 0 auto; padding: 16px 24px 48px; }
  .oculto { display: none !important; }
  .rejilla { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
  @media (max-width: 900px) { .rejilla { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .letra { font-size: 28px; font-weight: 700; text-align: center; margin: 0 0 8px; }
  .telefono { background: var(--marco); border-radius: 34px; padding: 10px; margin: 0 auto; }
  .telefono .pantalla { border-radius: 26px; overflow: hidden; background: #fff; }
  .navegador { background: var(--marco); border-radius: 12px; padding: 0 8px 8px; }
  .navegador .barra { height: 28px; display: flex; align-items: center; gap: 6px; padding: 0 6px; color: #d4d4d8; font-size: 12px; }
  .navegador .barra i { width: 10px; height: 10px; border-radius: 50%; background: #52525b; display: inline-block; }
  .navegador .pantalla { border-radius: 4px; overflow: hidden; background: #fff; }
  .escalado { transform-origin: 0 0; }
  .escalado iframe { border: 0; display: block; background: #fff; }
  .votos { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-top: 14px; }
  @media (max-width: 900px) { .votos { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .voto { background: var(--hoja); border: 1px solid var(--borde); border-radius: var(--radio); padding: 10px 12px; }
  .voto h3 { margin: 0 0 6px; font-size: 16px; display: flex; justify-content: space-between; align-items: center; }
  .voto h3 a { font-size: 13px; font-weight: 400; color: var(--tenue); }
  .puestos { display: flex; gap: 6px; }
  .puestos button { flex: 1; min-height: 40px; border: 1px solid var(--borde); background: var(--hoja); border-radius: 8px; }
  .puestos button[aria-pressed="true"] { background: var(--elegido); color: var(--sobre-elegido); border-color: var(--elegido); }
  textarea { width: 100%; margin-top: 8px; min-height: 56px; font: inherit; font-size: 14px; border: 1px solid var(--borde); border-radius: 8px; padding: 6px 8px; resize: vertical; }
  .modo { display: flex; gap: 6px; margin: 0 0 12px; align-items: center; flex-wrap: wrap; }
  .modo button { border: 1px solid var(--borde); background: var(--hoja); border-radius: 8px; padding: 6px 12px; min-height: 36px; }
  .modo button[aria-pressed="true"] { background: var(--elegido); color: var(--sobre-elegido); border-color: var(--elegido); }
  .ayuda { color: var(--tenue); font-size: 14px; }
  .caja { background: var(--hoja); border: 1px solid var(--borde); border-radius: var(--radio); padding: 16px 18px; margin-bottom: 16px; }
  table { border-collapse: collapse; width: 100%; font-size: 14px; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--borde); vertical-align: top; }
  th { font-weight: 600; }
  td.n, th.n { text-align: right; font-variant-numeric: tabular-nums; }
  .accion { border: 1px solid var(--elegido); background: var(--elegido); color: var(--sobre-elegido); border-radius: 8px; padding: 10px 16px; min-height: 44px; font-weight: 600; }
  .accion[disabled] { opacity: .45; cursor: not-allowed; }
  .secundaria { border: 1px solid var(--borde); background: var(--hoja); border-radius: 8px; padding: 10px 16px; min-height: 44px; }
  pre { white-space: pre-wrap; font-size: 13px; background: var(--fondo); padding: 12px; border-radius: 8px; max-height: 480px; overflow: auto; }
  details summary { cursor: pointer; font-weight: 600; padding: 6px 0; }
  .falla { font-weight: 700; }
</style>
</head>
<body>
<header>
  <h1>Prueba de diseño a ciegas</h1>
  <p>${NUMERO[0].toUpperCase() + NUMERO.slice(1)} versiones de las mismas pantallas, con los mismos datos ficticios. Cada una tiene una letra sorteada. En cada pantalla, ordénelas de la que más le gusta (1) a la que menos (${carpetas.length}) y anote lo que quiera. Cuando termine las cuatro pantallas, en «Resultado» puede revelar cuál es cuál.</p>${AVISO ? `
  <p><b>${AVISO}</b></p>` : ""}
</header>
<nav aria-label="Pantallas"><div class="fila" id="pestanas" role="tablist"></div></nav>
<main>
  <section id="vista"></section>
  <section id="resultado" class="oculto"></section>
</main>
<script id="datos" type="application/json">${seguro}</script>
<script>
const D = JSON.parse(document.getElementById("datos").textContent);
const CLAVES = Object.keys(D.versiones);
const PANT = Object.keys(D.pantallas);
const LETRAS = ["A", "B", "C", "D", "E", "F"].slice(0, CLAVES.length);
const GUARDA = "coddvisor-prueba-diseno-" + CLAVES.slice().sort().join("");
let E = JSON.parse(localStorage.getItem(GUARDA) || "null");
if (!E) {
  const mezcla = CLAVES.slice().sort(() => Math.random() - 0.5);
  E = { sorteo: Object.fromEntries(LETRAS.map((l, i) => [l, mezcla[i]])), puestos: {}, notas: {}, revelado: false, pestana: PANT[0], modoWeb: "una", webLetra: "A", tema: "claro" };
}
E.tema ??= "claro";
// El panel o el navegador pueden estar en modo oscuro, y no todas las versiones
// lo traen. Para comparar parejo se fuerza el mismo modo en las cuatro.
const tieneOscuro = (html) => /prefers-color-scheme:\\s*dark/.test(html);
function segunTema(html) {
  if (!html) return html;
  const oscuro = E.tema === "oscuro" && tieneOscuro(html);
  const si = "min-width: 0px", no = "max-width: 0px";
  return html
    .replace(/prefers-color-scheme:\\s*dark/g, oscuro ? si : no)
    .replace(/prefers-color-scheme:\\s*light/g, oscuro ? no : si)
    .replace(/(<meta\\s+name="color-scheme"\\s+content=")[^"]*"/i, "$1" + (oscuro ? "dark" : "light") + '"')
    .replace(/color-scheme:\\s*light dark/g, "color-scheme: " + (oscuro ? "dark" : "light"));
}
const guardar = () => localStorage.setItem(GUARDA, JSON.stringify(E));
const secreto = () => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(D.secreto), (c) => c.charCodeAt(0))));
const completo = (p) => LETRAS.every((l) => E.puestos[p]?.[l]);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function pestanas() {
  const el = document.getElementById("pestanas");
  el.innerHTML = "";
  for (const p of [...PANT, "resultado"]) {
    const b = document.createElement("button");
    b.className = "pestana";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(E.pestana === p));
    b.innerHTML = p === "resultado" ? "Resultado" : esc(D.pantallas[p].nombre) + (completo(p) ? '<span class="hecho" aria-label="ordenada">✓</span>' : "");
    b.onclick = () => { E.pestana = p; guardar(); pintar(); };
    el.append(b);
  }
  const esp = document.createElement("span");
  esp.className = "espacio";
  el.append(esp);
  for (const [t, nombre] of [["claro", "Claro"], ["oscuro", "Oscuro"]]) {
    const b = document.createElement("button");
    b.className = "pestana";
    b.textContent = nombre;
    b.setAttribute("aria-pressed", String(E.tema === t));
    b.setAttribute("aria-label", "Ver las pantallas en modo " + t);
    b.onclick = () => { E.tema = t; guardar(); pintar(); };
    el.append(b);
  }
}

function marco(p, letra, ancho) {
  const info = D.pantallas[p];
  const crudo = D.versiones[E.sorteo[letra]][p];
  const html = segunTema(crudo);
  const borde = info.movil ? 20 : 16;
  const escala = Math.min(1, (ancho - borde) / info.ancho);
  const caja = document.createElement("div");
  caja.className = info.movil ? "telefono" : "navegador";
  caja.style.width = Math.round(info.ancho * escala + borde) + "px";
  if (!info.movil) caja.innerHTML = '<div class="barra"><i></i><i></i><i></i><span style="margin-left:8px">' + esc(info.nombre) + "</span></div>";
  const pantalla = document.createElement("div");
  pantalla.className = "pantalla";
  pantalla.style.width = Math.round(info.ancho * escala) + "px";
  pantalla.style.height = Math.round(info.alto * escala) + "px";
  const esc2 = document.createElement("div");
  esc2.className = "escalado";
  esc2.style.transform = "scale(" + escala + ")";
  if (html) {
    const f = document.createElement("iframe");
    f.title = "Versión " + letra + ", " + info.nombre;
    f.width = info.ancho; f.height = info.alto;
    f.srcdoc = html;
    esc2.append(f);
  } else {
    esc2.innerHTML = '<p style="padding:24px">Esta versión no entregó la pantalla.</p>';
  }
  pantalla.append(esc2);
  caja.append(pantalla);
  if (E.tema === "oscuro" && crudo && !tieneOscuro(crudo)) {
    const n = document.createElement("p");
    n.className = "ayuda";
    n.style.textAlign = "center";
    n.textContent = "Esta versión no trae modo oscuro.";
    const envoltura = document.createElement("div");
    envoltura.append(caja, n);
    return envoltura;
  }
  return caja;
}

function abrirSola(p, letra) {
  const html = segunTema(D.versiones[E.sorteo[letra]][p]);
  if (!html) return;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  window.open(url, "_blank", "noopener");
}

function votos(p) {
  const cont = document.createElement("div");
  cont.className = "votos";
  for (const l of LETRAS) {
    const v = document.createElement("div");
    v.className = "voto";
    v.innerHTML = '<h3><span>Versión ' + l + '</span><a href="#" data-abrir>Abrir sola</a></h3><div class="puestos" role="group" aria-label="Puesto de la versión ' + l + '"></div>';
    v.querySelector("[data-abrir]").onclick = (e) => { e.preventDefault(); abrirSola(p, l); };
    const g = v.querySelector(".puestos");
    for (let n = 1; n <= LETRAS.length; n++) {
      const b = document.createElement("button");
      b.textContent = n + "º";
      b.dataset.l = l;
      b.dataset.n = n;
      b.setAttribute("aria-pressed", String(E.puestos[p]?.[l] === n));
      b.onclick = () => {
        E.puestos[p] ??= {};
        const antes = E.puestos[p][l];
        const otro = LETRAS.find((x) => x !== l && E.puestos[p][x] === n);
        if (otro) E.puestos[p][otro] = antes;
        E.puestos[p][l] = antes === n ? undefined : n;
        guardar();
        // Solo cambian los botones: las pantallas no se recargan.
        cont.querySelectorAll("[data-l]").forEach((x) => x.setAttribute("aria-pressed", String(E.puestos[p]?.[x.dataset.l] === Number(x.dataset.n))));
        pestanas();
      };
      g.append(b);
    }
    const t = document.createElement("textarea");
    t.placeholder = "Notas sobre la versión " + l;
    t.setAttribute("aria-label", t.placeholder);
    t.value = E.notas[p]?.[l] ?? "";
    t.oninput = () => { E.notas[p] ??= {}; E.notas[p][l] = t.value; guardar(); };
    v.append(t);
    cont.append(v);
  }
  return cont;
}

function vista(p) {
  const el = document.getElementById("vista");
  el.innerHTML = "";
  const info = D.pantallas[p];
  const ancho = el.clientWidth || document.body.clientWidth - 48;
  if (info.movil) {
    const r = document.createElement("div");
    r.className = "rejilla";
    for (const l of LETRAS) {
      const c = document.createElement("div");
      c.innerHTML = '<p class="letra">' + l + "</p>";
      r.append(c);
    }
    el.append(r);
    const col = r.children[0].clientWidth;
    LETRAS.forEach((l, i) => r.children[i].append(marco(p, l, Math.min(col, 395))));
  } else {
    const m = document.createElement("div");
    m.className = "modo";
    m.innerHTML = '<button data-m="una">Una por una</button><button data-m="cuatro">Las ${NUMERO} juntas</button><span class="ayuda" style="margin-left:8px">Con las flechas ← → cambia de versión.</span>';
    m.querySelectorAll("[data-m]").forEach((b) => {
      b.setAttribute("aria-pressed", String(E.modoWeb === b.dataset.m));
      b.onclick = () => { E.modoWeb = b.dataset.m; guardar(); pintar(); };
    });
    el.append(m);
    if (E.modoWeb === "una") {
      const sel = document.createElement("div");
      sel.className = "modo";
      for (const l of LETRAS) {
        const b = document.createElement("button");
        b.textContent = "Versión " + l;
        b.setAttribute("aria-pressed", String(E.webLetra === l));
        b.onclick = () => { E.webLetra = l; guardar(); pintar(); };
        sel.append(b);
      }
      el.append(sel);
      el.append(marco(p, E.webLetra, ancho));
    } else {
      const r = document.createElement("div");
      r.className = "rejilla";
      r.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
      for (const l of LETRAS) {
        const c = document.createElement("div");
        c.innerHTML = '<p class="letra">' + l + "</p>";
        r.append(c);
      }
      el.append(r);
      const col = r.children[0].clientWidth;
      LETRAS.forEach((l, i) => r.children[i].append(marco(p, l, col)));
    }
  }
  el.append(votos(p));
}

function puntajes() {
  // 1º = 3 puntos, 2º = 2, 3º = 1, 4º = 0 (con cuatro versiones).
  const t = Object.fromEntries(LETRAS.map((l) => [l, 0]));
  for (const p of PANT) for (const l of LETRAS) { const n = E.puestos[p]?.[l]; if (n) t[l] += LETRAS.length - n; }
  return t;
}

function textoResultado() {
  const s = E.revelado ? secreto() : null;
  const pts = puntajes();
  const lineas = ["Prueba de diseño a ciegas, " + new Date().toLocaleDateString("es-PE")];
  for (const l of LETRAS.slice().sort((a, b) => pts[b] - pts[a])) {
    const nombre = s ? " = " + s.nombres[E.sorteo[l]].guia : "";
    lineas.push("Versión " + l + nombre + ": " + pts[l] + " puntos (" + PANT.map((p) => D.pantallas[p].nombre + " " + (E.puestos[p]?.[l] ?? "-") + "º").join(", ") + ")");
    for (const p of PANT) { const n = E.notas[p]?.[l]; if (n) lineas.push("  " + D.pantallas[p].nombre + ": " + n.replace(/\\s+/g, " ")); }
  }
  return lineas.join("\\n");
}

function medidas(s) {
  const m = s.medicion;
  if (!m) return "<p>Todavía no hay mediciones.</p>";
  let h = '<table><thead><tr><th>Versión</th><th>Pantalla</th><th class="n">Contraste bajo</th><th class="n">Tocables chicos</th><th>Otros avisos de axe</th><th class="n">Acción principal</th><th>Se sale a lo ancho</th><th class="n">Peso</th><th class="n">Primer pintado</th><th class="n">Letras listas</th><th>Letras</th></tr></thead><tbody>';
  for (const l of LETRAS) {
    const c = s.nombres[E.sorteo[l]].carpeta;
    for (const p of PANT) {
      const x = m.variantes[c]?.[p];
      if (!x || x.falta) { h += "<tr><td>" + l + "</td><td>" + esc(D.pantallas[p].nombre) + '</td><td colspan="9">falta</td></tr>'; continue; }
      const a = x.accionPrincipal;
      h += "<tr><td>" + l + "</td><td>" + esc(D.pantallas[p].nombre) + '</td><td class="n' + (x.contrasteFallas ? " falla" : "") + '">' + x.contrasteFallas + '</td><td class="n' + (x.menoresQueElMinimo ? " falla" : "") + '">' + x.menoresQueElMinimo + '</td><td>' + x.axe.violaciones.filter((v) => v.regla !== "color-contrast").map((v) => esc(v.regla) + " (" + v.nodos + ")").join(", ") + '</td><td class="n">' + (a ? a.alto + " px" : "no hallada") + "</td><td>" + (x.seSaleAlAncho ? '<span class="falla">sí, a ' + x.anchoRevisado + " px</span>" : "no") + '</td><td class="n">' + x.peso.totalKiB + ' KiB</td><td class="n">' + x.ms.primerPintado + ' ms</td><td class="n">' + x.ms.letrasListas + " ms</td><td>" + esc(x.letras.join(", ")) + "</td></tr>";
    }
  }
  h += "</tbody></table><p class=\\"ayuda\\">Medido el " + esc(m.fecha.slice(0, 10)) + " en Chromium " + esc(m.chromium) + ", CPU frenada " + m.condiciones.frenoCPU + " veces y red de " + esc(m.condiciones.red) + ", mediana de " + m.condiciones.repeticiones + ". «Contraste bajo»: textos que axe-core marca bajo WCAG 2.2 AA. «Tocables chicos»: botones, enlaces o campos de menos de 44 px en el teléfono o de 24 px en la web; es más estricto que WCAG, que acepta un enlace chico si tiene espacio alrededor, y cuenta un campo aunque su caja sea más grande. «Otros avisos de axe»: el resto de las reglas WCAG 2.2 AA que axe-core marca. " + esc(m.condiciones.nota) + "</p>";
  return h;
}

function resultado() {
  const el = document.getElementById("resultado");
  const listas = PANT.filter(completo).length;
  const pts = puntajes();
  let h = '<div class="caja"><h2 style="margin-top:0">Su orden</h2><p>Pantallas ordenadas: ' + listas + " de " + PANT.length + ".</p>";
  h += '<table><thead><tr><th>Versión</th>' + PANT.map((p) => '<th class="n">' + esc(D.pantallas[p].nombre) + "</th>").join("") + '<th class="n">Puntos</th>' + (E.revelado ? "<th>Guía</th>" : "") + "</tr></thead><tbody>";
  const s = E.revelado ? secreto() : null;
  for (const l of LETRAS.slice().sort((a, b) => pts[b] - pts[a])) {
    h += "<tr><td><strong>" + l + "</strong></td>" + PANT.map((p) => '<td class="n">' + (E.puestos[p]?.[l] ? E.puestos[p][l] + "º" : "-") + "</td>").join("") + '<td class="n"><strong>' + pts[l] + "</strong></td>" + (s ? "<td>" + esc(s.nombres[E.sorteo[l]].guia) + "</td>" : "") + "</tr>";
  }
  h += '</tbody></table><p class="ayuda">Puntos: ${PUNTOS_TEXTO}, sumados en las cuatro pantallas.</p>';
  h += '<p style="display:flex;gap:8px;flex-wrap:wrap">';
  if (!E.revelado) h += '<button class="accion" id="revelar"' + (listas < PANT.length ? " disabled" : "") + ">Revelar cuál es cuál</button>" + (listas < PANT.length ? '<button class="secundaria" id="revelarIgual">Revelar sin terminar</button>' : "");
  h += '<button class="secundaria" id="copiar">Copiar resultado</button><button class="secundaria" id="reiniciar">Empezar de nuevo con otro sorteo</button></p></div>';
  if (s) {
    h += '<div class="caja"><h2 style="margin-top:0">Mediciones</h2>' + medidas(s) + "</div>";
    h += '<div class="caja"><h2 style="margin-top:0">Lo que anotó cada versión</h2>';
    for (const l of LETRAS) { const n = s.nombres[E.sorteo[l]]; h += "<details><summary>" + l + ": " + esc(n.guia) + "</summary><pre>" + esc(n.notas || "Sin notas.") + "</pre></details>"; }
    h += "</div>";
  }
  el.innerHTML = h;
  const rev = () => { E.revelado = true; guardar(); pintar(); };
  el.querySelector("#revelar")?.addEventListener("click", rev);
  el.querySelector("#revelarIgual")?.addEventListener("click", () => { if (confirm("Si revela ahora, el orden que falta ya no será a ciegas. ¿Revelar?")) rev(); });
  el.querySelector("#copiar").addEventListener("click", async (e) => {
    try { await navigator.clipboard.writeText(textoResultado()); e.target.textContent = "Copiado"; } catch { prompt("Copie el resultado:", textoResultado()); }
  });
  el.querySelector("#reiniciar").addEventListener("click", () => { if (confirm("Se borra su orden y sus notas, y se sortean letras nuevas. ¿Empezar de nuevo?")) { localStorage.removeItem(GUARDA); location.reload(); } });
}

function pintar() {
  pestanas();
  const enResultado = E.pestana === "resultado";
  document.getElementById("vista").classList.toggle("oculto", enResultado);
  document.getElementById("resultado").classList.toggle("oculto", !enResultado);
  if (enResultado) resultado(); else vista(E.pestana);
}

document.addEventListener("keydown", (e) => {
  if (e.target.closest("textarea")) return;
  const p = E.pestana;
  if (p === "resultado" || D.pantallas[p].movil || E.modoWeb !== "una") return;
  const i = LETRAS.indexOf(E.webLetra);
  if (e.key === "ArrowRight") { E.webLetra = LETRAS[(i + 1) % LETRAS.length]; guardar(); pintar(); }
  if (e.key === "ArrowLeft") { E.webLetra = LETRAS[(i + LETRAS.length - 1) % LETRAS.length]; guardar(); pintar(); }
});
let espera;
addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(() => { if (E.pestana !== "resultado") vista(E.pestana); }, 200); });
pintar();
</script>
</body>
</html>
`;

writeFileSync(join(AQUI, SALIDA), html);
const kib = (Buffer.byteLength(html) / 1024).toFixed(0);
console.log(`Escrito diseno/${SALIDA} (${kib} KiB, ${carpetas.length} versiones${medicion ? ", con mediciones" : ", sin mediciones todavía"})`);
