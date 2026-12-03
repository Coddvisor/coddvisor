// Arma diseno/sitio/comparar-portada.html: las versiones de la portada, con
// letras sorteadas, para elegir a ciegas y revelar después cuál es cuál.
//
// Uso (desde bench/): node diseno/sitio/armar-comparacion-portada.mjs
//
// A diferencia de comparar.html, cada portada trae sus propios archivos (CSS,
// letras, fotos), así que no va dentro de la página: se muestra en un marco que
// la carga desde su carpeta. La ruta de cada versión va en clave, como los
// nombres, y no hay botón de «abrir sola»: así la dirección no delata cuál es
// cuál. Se abre servida, por ejemplo:
//   node -e 'import("./comun/servidor.mjs").then(m=>m.arrancar({puerto:4791}))'
//   http://127.0.0.1:4791/diseno/sitio/comparar-portada.html
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = fileURLToPath(new URL(".", import.meta.url));

const GUIAS = {
  actual: "La portada de hoy (www.coddvisor.com, rama main del 2-dic-2026)",
  "design-taste-frontend": "design-taste-frontend (taste-skill 2.5.1) con su kit completo",
};
const DELATORAS = /taste-?skill|tasteskill|design-taste|frontend-design/i;

const carpetas = readdirSync(AQUI, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(AQUI, d.name, "index.html")))
  .map((d) => d.name)
  .sort(() => Math.random() - 0.5);

const nombres = {};
for (const c of carpetas) {
  const clave = createHash("sha256").update("coddvisor-prueba-portada-2026-12-02:" + c).digest("hex").slice(0, 8);
  // Lo que se ve en la página (sin comentarios) no puede nombrar la skill.
  const limpio = readFileSync(join(AQUI, c, "index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
  if (DELATORAS.test(limpio.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ""))) {
    console.error(`Ojo: ${c}/index.html nombra la skill fuera de los comentarios; la comparación dejaría de ser a ciegas.`);
    process.exitCode = 1;
  }
  const notas = join(AQUI, c, "notas.md");
  nombres[clave] = { carpeta: c, ruta: c + "/index.html", guia: GUIAS[c] ?? c, notas: existsSync(notas) ? readFileSync(notas, "utf8") : "" };
}

const medicionArchivo = join(AQUI, "..", "resultados", "medicion-portada.json");
const medicion = existsSync(medicionArchivo) ? JSON.parse(readFileSync(medicionArchivo, "utf8")) : null;
const secreto = Buffer.from(JSON.stringify({ nombres, medicion }), "utf8").toString("base64");
const claves = Object.keys(nombres);

const pagina = `<!doctype html>
<html lang="es-PE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prueba de diseño | Portada a ciegas</title>
<style>
  :root { --fondo:#e9e9ea; --panel:#fff; --tinta:#1d1d1f; --suave:#5d5d63; --borde:#c9c9ce; --marca:#3a3a40; --radio:10px; }
  * { box-sizing: border-box; }
  body { margin:0; font: 15px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; background: var(--fondo); color: var(--tinta); }
  header { padding: 18px 24px 8px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  p { margin: 0 0 8px; color: var(--suave); max-width: 80ch; }
  .barra { display:flex; flex-wrap:wrap; gap: 10px; align-items:center; padding: 8px 24px 14px; }
  .grupo { display:inline-flex; border:1px solid var(--borde); border-radius: var(--radio); overflow:hidden; background: var(--panel); }
  .grupo button { border:0; background:transparent; padding: 10px 16px; font: inherit; cursor:pointer; min-height: 44px; color: var(--tinta); }
  .grupo button[aria-pressed="true"] { background: var(--marca); color:#fff; }
  .boton { border:1px solid var(--borde); background: var(--panel); border-radius: var(--radio); padding: 10px 16px; font: inherit; cursor:pointer; min-height: 44px; color: var(--tinta); }
  .boton:focus-visible, .grupo button:focus-visible { outline: 3px solid #0a64d6; outline-offset: 2px; }
  main { padding: 0 24px 24px; }
  .escena { background:#d6d6d9; border-radius: 14px; padding: 16px; overflow:hidden; }
  .marco { margin: 0 auto; background:#fff; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.25); overflow:hidden; transform-origin: top left; }
  .marco iframe { display:block; border:0; width:100%; height:100%; background:#fff; }
  .voto { display:grid; gap: 12px; margin-top: 16px; background: var(--panel); border-radius: 14px; padding: 16px; }
  .voto h2 { font-size: 17px; margin:0; }
  textarea { width:100%; min-height: 70px; font: inherit; padding: 10px; border:1px solid var(--borde); border-radius: var(--radio); }
  label { font-weight: 600; }
  .revelado { white-space: pre-wrap; background:#f6f6f7; border-radius: var(--radio); padding: 12px; }
  table { border-collapse: collapse; width:100%; font-size: 14px; }
  th, td { text-align:left; padding: 6px 8px; border-bottom: 1px solid #e3e3e6; vertical-align: top; }
  [hidden] { display:none !important; }
</style>
</head>
<body>
<header>
  <h1>La portada: ¿cuál prefiere?</h1>
  <p>Son dos portadas con los mismos hechos. Una es la de hoy; la otra la hizo una skill. No se dice cuál es cuál hasta que usted elija. Mírelas en computadora y en celular, y bájelas hasta el final.</p>
</header>
<div class="barra">
  <div class="grupo" role="group" aria-label="Versión">${claves.map((k, i) => `<button type="button" data-version="${k}" aria-pressed="${i === 0}">Versión ${"AB"[i] ?? i + 1}</button>`).join("")}</div>
  <div class="grupo" role="group" aria-label="Pantalla">
    <button type="button" data-vista="computadora" aria-pressed="true">Computadora</button>
    <button type="button" data-vista="celular" aria-pressed="false">Celular</button>
  </div>
  <button type="button" class="boton" id="completa">Pantalla completa</button>
</div>
<main>
  <div class="escena" id="escena"><div class="marco" id="marco"><iframe id="vista" title="Portada en prueba"></iframe></div></div>
  <section class="voto" aria-labelledby="t-voto">
    <h2 id="t-voto">Su elección</h2>
    <div class="grupo" role="group" aria-label="Cuál prefiere" id="eleccion">
      ${claves.map((k, i) => `<button type="button" data-elige="${k}" aria-pressed="false">Prefiero la ${"AB"[i] ?? i + 1}</button>`).join("")}
      <button type="button" data-elige="empate" aria-pressed="false">Me da igual</button>
    </div>
    ${claves.map((k, i) => `<label for="n-${k}">Qué le gustó o no de la ${"AB"[i] ?? i + 1}</label><textarea id="n-${k}" data-nota="${k}"></textarea>`).join("")}
    <div class="barra" style="padding:0">
      <button type="button" class="boton" id="revelar">Revelar cuál es cuál</button>
      <button type="button" class="boton" id="copiar">Copiar resultado</button>
      <button type="button" class="boton" id="reiniciar">Empezar de nuevo</button>
    </div>
    <div id="resultado" hidden></div>
  </section>
</main>
<script>
const CLAVES = ${JSON.stringify(claves)};
const LETRA = (k) => "AB"[CLAVES.indexOf(k)] ?? String(CLAVES.indexOf(k) + 1);
const SECRETO = "${secreto}";
const GUARDA = "coddvisor-prueba-portada-" + CLAVES.join("-");
const VISTAS = { computadora: { ancho: 1440, alto: 900 }, celular: { ancho: 390, alto: 844 } };
const E = Object.assign({ version: CLAVES[0], vista: "computadora", elige: null, notas: {}, revelado: false }, JSON.parse(localStorage.getItem(GUARDA) || "{}"));
const guardar = () => localStorage.setItem(GUARDA, JSON.stringify(E));
const $ = (s) => document.querySelector(s);
function encajar() {
  const v = VISTAS[E.vista];
  // El marco mide lo mismo que la pantalla real (1440 por 900 o 390 por 844) y
  // se achica entero. Si el marco fuera más alto, las secciones que miden el
  // alto de la pantalla se estirarían y una portada saldría perjudicada.
  const disponible = $("#escena").clientWidth - 32;
  const escala = Math.min(1, disponible / v.ancho, (innerHeight * 0.85) / v.alto);
  const alto = v.alto;
  const m = $("#marco");
  m.style.width = v.ancho + "px";
  m.style.height = alto + "px";
  m.style.transform = "scale(" + escala + ")";
  $("#escena").style.height = Math.round(alto * escala + 32) + "px";
}
function mostrar() {
  const src = datosSecretos().nombres[E.version].ruta;
  if ($("#vista").getAttribute("src") !== src) $("#vista").setAttribute("src", src);
  document.querySelectorAll("[data-version]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.version === E.version));
  document.querySelectorAll("[data-vista]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.vista === E.vista));
  document.querySelectorAll("[data-elige]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.elige === E.elige));
  document.querySelectorAll("[data-nota]").forEach((t) => { if (t.value !== (E.notas[t.dataset.nota] || "")) t.value = E.notas[t.dataset.nota] || ""; });
  encajar();
  if (E.revelado) revelar(false);
}
function datosSecretos() { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(SECRETO), (c) => c.charCodeAt(0)))); }
function texto() {
  const s = datosSecretos();
  const linea = (k) => "Versión " + LETRA(k) + ": " + s.nombres[k].guia + (E.notas[k] ? "\\n  Nota: " + E.notas[k] : "");
  const elegida = E.elige === "empate" ? "Me da igual" : E.elige ? "Prefiere la " + LETRA(E.elige) + " (" + s.nombres[E.elige].guia + ")" : "Sin elegir";
  return "Prueba de la portada (2-dic-2026)\\n" + elegida + "\\n" + CLAVES.map(linea).join("\\n");
}
function revelar(marcar = true) {
  if (marcar) { E.revelado = true; guardar(); }
  const s = datosSecretos();
  const r = $("#resultado");
  r.hidden = false;
  let filas = "";
  if (s.medicion) {
    for (const k of CLAVES) {
      const m = s.medicion.versiones[s.nombres[k].carpeta] || {};
      for (const vista of ["computadora", "celular"]) {
        const x = m[vista]; if (!x) continue;
        filas += "<tr><td>" + LETRA(k) + "</td><td>" + vista + "</td><td>" + x.contrasteFallas + "</td><td>" + x.menoresQueElMinimo + "</td><td>" + (x.accionPrincipal ? x.accionPrincipal.alto + " px" : "no hallada") + "</td><td>" + (x.seSaleAlAncho ? "se sale" : "bien") + "</td><td>" + x.peso.totalKiB + " KiB</td><td>" + x.ms.mayorPintado + " ms</td><td>" + x.altoDeLaPagina + " px</td></tr>";
      }
    }
  }
  r.innerHTML = '<div class="revelado"></div>' + (filas ? '<table><caption style="text-align:left;padding:8px 0;font-weight:600">Medido con la CPU frenada y red lenta</caption><thead><tr><th>Versión</th><th>Pantalla</th><th>Contraste bajo</th><th>Tocables chicos</th><th>Acción principal</th><th>A lo ancho</th><th>Peso</th><th>Mayor pintado</th><th>Alto</th></tr></thead><tbody>' + filas + "</tbody></table>" : "<p>Todavía no hay medición.</p>");
  r.querySelector(".revelado").textContent = texto();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.version) { E.version = b.dataset.version; guardar(); mostrar(); }
  else if (b.dataset.vista) { E.vista = b.dataset.vista; guardar(); mostrar(); }
  else if (b.dataset.elige) { E.elige = b.dataset.elige; guardar(); mostrar(); }
  else if (b.id === "completa") { $("#vista").requestFullscreen?.(); }
  else if (b.id === "revelar") { revelar(); }
  else if (b.id === "copiar") { navigator.clipboard.writeText(texto()).then(() => { b.textContent = "Copiado"; setTimeout(() => (b.textContent = "Copiar resultado"), 1500); }); }
  else if (b.id === "reiniciar") { localStorage.removeItem(GUARDA); location.reload(); }
});
document.addEventListener("input", (e) => { const k = e.target.dataset.nota; if (k) { E.notas[k] = e.target.value; guardar(); } });
addEventListener("resize", encajar);
mostrar();
</script>
</body>
</html>
`;
writeFileSync(join(AQUI, "comparar-portada.html"), pagina);
console.log(`Escrito diseno/sitio/comparar-portada.html (${carpetas.length} versiones${medicion ? ", con mediciones" : ", sin mediciones todavía"})`);
