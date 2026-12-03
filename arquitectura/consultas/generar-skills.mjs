// «Consultar Skills»: arma skills.html con todas las skills y subagentes del repositorio
// y las candidatas de terceros, desde los SKILL.md y catalogo-skills.json.
// Uso: node arquitectura/consultas/generar-skills.mjs
// Con --revisar solo lista lo que falta en el catálogo y no escribe nada.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { RAIZ, esc, fecha, franja, guardar, hoy, leerJson, pagina, ruta } from './comun.mjs';

const catalogo = leerJson('catalogo-skills.json');
const revisar = process.argv.includes('--revisar');

// Dónde se buscan las skills, los subagentes y las reglas del repositorio. Desde el
// 3-dic-2026 el set de desarrollo está activo en .claude/ (decisión D3, con F0).
// Las reglas no tienen nombre propio: se llaman «reglas/<archivo>» para no chocar con la
// skill del mismo tema.
const LUGARES = [
  { carpeta: '.claude/skills', tipo: 'skill', estado: 'activa', archivo: 'SKILL.md' },
  { carpeta: '.claude/agents', tipo: 'subagente', estado: 'activa' },
  { carpeta: '.claude/rules', tipo: 'regla', estado: 'activa', prefijo: 'reglas/' },
];

// Las carpetas que cargan una regla: la lista «paths» de su encabezado.
const carpetasDe = (texto) => [...(texto.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '').matchAll(/^\s+-\s+"([^"]+)"/gm)].map((m) => m[1]);

// Lee el encabezado YAML simple de un SKILL.md: name y description, también en varias líneas.
function encabezado(texto) {
  const m = texto.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const datos = {};
  let clave = null;
  for (const linea of m[1].split('\n')) {
    const par = linea.match(/^([a-zA-Z-]+):\s*(.*)$/);
    if (par) {
      clave = par[1];
      datos[clave] = par[2] === '>' || par[2] === '|' ? '' : par[2].replace(/^["']|["']$/g, '');
    } else if (clave && /^\s+/.test(linea)) {
      datos[clave] = `${datos[clave]} ${linea.trim()}`.trim();
    }
  }
  return datos;
}

const primeraFrase = (t = '') => (t.match(/^.*?[.!?](\s|$)/)?.[0] ?? t).trim();

// Una skill de terceros ya traída al repositorio (tal cual o traducida) conserva su ficha
// de candidata, con su origen y su licencia, y suma dónde está.
const candidataPorNombre = new Map(catalogo.candidatas.map((c) => [c.name, c]));

const delRepositorio = [];
for (const lugar of LUGARES) {
  const dir = join(RAIZ, lugar.carpeta);
  if (!existsSync(dir)) continue;
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    const archivo = lugar.archivo
      ? entrada.isDirectory() && join(dir, entrada.name, lugar.archivo)
      : entrada.isFile() && entrada.name.endsWith('.md') && join(dir, entrada.name);
    if (!archivo || !existsSync(archivo)) continue;
    const texto = readFileSync(archivo, 'utf8');
    const enc = encabezado(texto);
    const name = enc.name || `${lugar.prefijo ?? ''}${lugar.archivo ? entrada.name : basename(entrada.name, '.md')}`;
    const deTerceros = candidataPorNombre.get(name);
    if (deTerceros) {
      deTerceros.archivo = ruta(archivo);
      continue;
    }
    const ficha = catalogo.fichas[name];
    delRepositorio.push({
      name,
      tipo: lugar.tipo,
      estado: lugar.estado,
      origen: 'Propia',
      archivo: ruta(archivo),
      categoria: ficha?.categoria ?? 'sin-ficha',
      breve: ficha?.breve ?? primeraFrase(enc.description),
      fase: ficha?.fase,
      superpone: ficha?.superpone ?? [],
      carpetas: lugar.tipo === 'regla' ? carpetasDe(texto) : [],
      sinFicha: !ficha,
    });
  }
}

const candidatas = catalogo.candidatas.map((c) => ({ ...c, tipo: 'skill', superpone: c.superpone ?? [] }));
const todas = [...delRepositorio, ...candidatas];

// Revisiones: que nada quede suelto.
const nombres = new Map();
const avisos = [];
for (const s of todas) {
  if (nombres.has(s.name)) avisos.push(`Nombre repetido: «${s.name}»`);
  nombres.set(s.name, s);
}
const cats = new Map(catalogo.categorias.map((c) => [c.id, c]));
const estados = new Map(catalogo.estados.map((e) => [e.id, e]));
for (const s of delRepositorio) if (s.sinFicha) avisos.push(`Falta la ficha de «${s.name}» (${s.archivo}) en catalogo-skills.json`);
for (const n of Object.keys(catalogo.fichas)) if (!delRepositorio.some((s) => s.name === n)) avisos.push(`La ficha «${n}» no tiene skill ni subagente en el repositorio`);
for (const s of todas) {
  if (!s.sinFicha && !cats.has(s.categoria)) avisos.push(`«${s.name}»: categoría «${s.categoria}» desconocida`);
  if (!estados.has(s.estado)) avisos.push(`«${s.name}»: estado «${s.estado}» desconocido`);
  for (const o of s.superpone) if (!nombres.has(o)) avisos.push(`«${s.name}» dice superponerse con «${o}», que no está en el catálogo`);
}

if (revisar) {
  console.log(`Repositorio: ${delRepositorio.length} (${delRepositorio.filter((s) => s.estado === 'activa').length} activas). Candidatas de terceros: ${candidatas.length}.`);
  for (const a of avisos) console.log(`✘ ${a}`);
  if (!avisos.length) console.log('Sin faltas: el catálogo está al día.');
  process.exit(avisos.length ? 1 : 0);
}

// Superposiciones en los dos sentidos.
const vecinos = new Map(todas.map((s) => [s.name, new Set()]));
for (const s of todas)
  for (const o of s.superpone)
    if (vecinos.has(o)) {
      vecinos.get(s.name).add(o);
      vecinos.get(o).add(s.name);
    }

if (delRepositorio.some((s) => s.sinFicha)) cats.set('sin-ficha', { id: 'sin-ficha', nombre: 'Sin ficha todavía', para: 'Están en el repositorio pero falta describirlas en el catálogo' });
const ordenCat = [...cats.keys()];
const ordenEst = [...estados.keys()];
const ancla = (n) => `s-${n.replace(/[^a-zA-Z0-9-]/g, '-')}`;
const miles = (n) => n.toLocaleString('en-US');
const cuenta = (f) => todas.filter(f).length;

// La cuadrícula: categoría por estado. Una fila llena avisa que ya hay mucho de lo mismo.
const cabeza = ordenEst.map((e) => `<th scope="col"><span class="est est-${e}">${esc(estados.get(e).nombre)}</span></th>`).join('');
const filasMapa = ordenCat
  .map((c) => {
    const enCat = todas.filter((s) => s.categoria === c);
    if (!enCat.length) return '';
    const celdas = ordenEst
      .map((e) => {
        const aqui = enCat.filter((s) => s.estado === e);
        return `<td>${aqui.map((s) => `<a class="pil est-${e}" href="#${ancla(s.name)}" title="${esc(s.breve)}">${esc(s.name)}</a>`).join('')}</td>`;
      })
      .join('');
    const propias = enCat.filter((s) => s.estado === 'activa' || s.estado === 'propuesta').length;
    const entran = enCat.filter((s) => ['activa', 'propuesta', 'usar', 'usar-traducida', 'adaptar'].includes(s.estado)).length;
    return `<tr><th scope="row"><b>${esc(cats.get(c).nombre)}</b><span class="cuantas">${entran} entrarían${propias ? `, ${propias} propias` : ''}</span></th>${celdas}</tr>`;
  })
  .join('');

const tarjeta = (s) => {
  const est = estados.get(s.estado);
  const sup = [...vecinos.get(s.name)].sort();
  const origen =
    s.origen === 'Propia'
      ? `<span class="origen">Propia${{ subagente: ', subagente', regla: ', regla por carpeta' }[s.tipo] ?? ''}</span><code class="arch">${esc(s.archivo)}</code>`
      : `<span class="origen"><a href="https://github.com/${esc(s.origen)}" rel="noopener">${esc(s.origen)}</a></span><span class="meta">★ ${miles(s.estrellas)}  |  ${esc(s.licencia)}  |  cambio: ${esc(fecha(s.actualizado))}</span>${s.archivo ? `<code class="arch">${esc(s.archivo)}</code>` : ''}`;
  return `<article class="tarjeta est-borde-${s.estado}" id="${ancla(s.name)}" data-estado="${s.estado}" data-categoria="${s.categoria}" data-texto="${esc(`${s.name} ${s.breve} ${s.nota ?? ''} ${s.origen}`.toLowerCase())}">
  <div class="arriba"><h3><code>${esc(s.name)}</code></h3><span class="est est-${s.estado}" title="${esc(est.para)}">${esc(est.nombre)}</span></div>
  <div class="fuente">${origen}</div>
  <p class="breve">${esc(s.breve)}</p>
  ${s.nota ? `<p class="nota">${esc(s.nota)}</p>` : ''}
  ${s.carpetas?.length ? `<p class="nota">Se carga sola al tocar: ${s.carpetas.map((c) => `<code>${esc(c)}</code>`).join(' ')}</p>` : ''}
  ${s.ganchos ? `<p class="ganchos"><b>Trae ganchos:</b> ${esc(s.ganchos)}</p>` : ''}
  ${s.sinFicha ? `<p class="ganchos"><b>Sin ficha:</b> falta describirla en catalogo-skills.json.</p>` : ''}
  <div class="pie-t">${s.fase ? `<span class="fase">${esc(s.fase)}</span>` : ''}${sup.length ? `<span class="sup">Se superpone con: ${sup.map((o) => `<a href="#${ancla(o)}">${esc(o)}</a>`).join(' ')}</span>` : '<span class="sup nada">No se superpone con ninguna</span>'}</div>
  ${s.revisada ? `<p class="rev">Revisada en <code>${esc(s.revisada)}</code></p>` : ''}
</article>`;
};

const secciones = ordenCat
  .map((c) => {
    const enCat = todas
      .filter((s) => s.categoria === c)
      .sort((a, b) => ordenEst.indexOf(a.estado) - ordenEst.indexOf(b.estado) || a.name.localeCompare(b.name));
    if (!enCat.length) return '';
    return `<section class="cat" data-cat="${c}">
  <h3 class="cat-t">${esc(cats.get(c).nombre)} <span>${esc(cats.get(c).para)}</span></h3>
  <div class="rejilla">${enCat.map(tarjeta).join('\n')}</div>
</section>`;
  })
  .join('\n');

const filtros = ordenEst
  .map((e) => `<button class="chip" type="button" data-filtro="${e}" aria-pressed="false">${esc(estados.get(e).nombre)} <span class="n">${cuenta((s) => s.estado === e)}</span></button>`)
  .join('');

const cuerpo = `${franja({
  titulo: 'Consultar Skills',
  texto: 'Todas las skills y subagentes del repositorio y las candidatas de terceros: para qué sirve cada una y con cuáles se superpone. Sirve para decidir si una skill nueva se agrega sin más o si reemplaza a otra.',
  generado: hoy(),
  fuente: `catalogo-skills.json (${fecha(catalogo.actualizado)}) y los SKILL.md del repositorio`,
})}
<main class="envoltura">
<section>
  <div class="cifras">
    <div class="cifra"><span class="n">${cuenta((s) => s.estado === 'activa' && s.tipo === 'skill') + candidatas.filter((c) => c.archivo).length}</span><span class="t">skills activas en <code>.claude/skills/</code></span></div>
    <div class="cifra"><span class="n">${cuenta((s) => s.tipo === 'subagente')}</span><span class="t">subagentes en <code>.claude/agents/</code></span></div>
    <div class="cifra"><span class="n">${cuenta((s) => s.tipo === 'regla')}</span><span class="t">reglas por carpeta en <code>.claude/rules/</code></span></div>
    <div class="cifra"><span class="n">${candidatas.length}</span><span class="t">candidatas de terceros revisadas</span></div>
    <div class="cifra"><span class="n">${cuenta((s) => ['usar', 'usar-traducida', 'adaptar'].includes(s.estado))}</span><span class="t">de terceros entrarían (usar, traducir o adaptar)</span></div>
  </div>
</section>

<section aria-labelledby="t-antes">
  <div class="antes">
    <h2 id="t-antes">Antes de agregar una skill</h2>
    <ol>
      <li><b>¿Hace algo que ninguna hace?</b> Búsquela abajo por lo que hace, no por su nombre.</li>
      <li><b>¿En qué fila del mapa cae?</b> Si esa fila ya tiene varias que entran, probablemente se superpone.</li>
      <li><b>¿Reemplaza a otra?</b> Si hace lo mismo mejor, la otra pasa a «solo referencia». Dos skills para lo mismo confunden cuál se activa.</li>
      <li><b>¿Pasa la lista de revisión?</b> Repositorio del proveedor, versión fija, leer todos sus archivos, <code>skill-scanner</code>, contrastar con las bases y probar primero en local.</li>
    </ol>
  </div>
</section>

<section aria-labelledby="t-mapa">
  <span class="etiqueta-seccion">El mapa</span>
  <h2 id="t-mapa">Cada categoría, por estado</h2>
  <p class="lead">Las columnas van de lo que ya está en uso a lo descartado. Una fila con muchas skills en las primeras columnas es una zona donde agregar otra probablemente sobra. Toque un nombre para ir a su ficha.</p>
  <div class="desliza"><table class="mapa"><thead><tr><th scope="col">Categoría</th>${cabeza}</tr></thead><tbody>${filasMapa}</tbody></table></div>
</section>

<section aria-labelledby="t-fichas">
  <span class="etiqueta-seccion">Las fichas</span>
  <h2 id="t-fichas">Qué hace cada una</h2>
  <div class="filtros"><input class="buscar" type="search" placeholder="Buscar por nombre o por lo que hace" aria-label="Buscar skills"></div>
  <div class="filtros" role="group" aria-label="Filtrar por estado"><span class="rotulo">Estado</span>${filtros}</div>
  <p class="sin-res oculto">Ninguna skill coincide con la búsqueda.</p>
${secciones}
</section>
<p class="pie">Se vuelve a generar escribiendo «Consultar Skills». Los datos viven en <code>arquitectura/consultas/catalogo-skills.json</code>; las skills propias se leen de sus <code>SKILL.md</code>. Las estrellas son las que dio GitHub el día de la revisión: muchas estrellas no prueban que una skill sea segura ni buena. Las notas de investigación que se citan (<code>arquitectura/research_notes/</code> y <code>bench/</code>) están en la rama <code>claude/brave-bohr-bha9ff</code> hasta que entren a <code>main</code>.</p>
</main>`;

const estiloPropio = `
.est { display: inline-block; font: 700 .7rem/1.2 var(--mono); letter-spacing: .03em; padding: 3px 7px; border-radius: 6px; white-space: nowrap; background: var(--superficie); color: var(--tinta); border: 1px solid var(--borde); }
.est-activa { --c: var(--correcto); --cf: var(--correcto-fondo); }
.est-propuesta { --c: var(--resalte); --cf: var(--hielo); }
.est-usar { --c: var(--correcto); --cf: var(--tarjeta); }
.est-usar-traducida { --c: var(--ambar-texto); --cf: var(--tarjeta); }
.est-adaptar { --c: var(--aviso); --cf: var(--aviso-fondo); }
.est-referencia { --c: var(--texto-3); --cf: var(--superficie); }
.est-no-usar { --c: var(--error); --cf: var(--error-fondo); }
.est-en-prueba { --c: var(--resalte); --cf: var(--tarjeta); border-style: dashed; }
.est[class*="est-"] { color: var(--c); background: var(--cf); border-color: var(--c); }
.antes { background: var(--hielo); border: 1px solid var(--borde); border-radius: var(--radio); padding: 18px 22px; }
.antes h2 { font-size: 1.25rem; }
.antes ol { margin: 10px 0 0; padding-left: 1.3em; display: grid; gap: 6px; }
.mapa { border-collapse: separate; border-spacing: 0; width: 100%; min-width: 980px; background: var(--tarjeta); border: 1px solid var(--borde); border-radius: var(--radio); font-size: .82rem; }
.mapa th, .mapa td { padding: 8px; border-bottom: 1px solid var(--borde); border-right: 1px solid var(--borde); vertical-align: top; text-align: left; }
.mapa tr > *:last-child { border-right: 0; }
.mapa tbody tr:last-child > * { border-bottom: 0; }
.mapa thead th { background: var(--superficie); position: sticky; top: 0; }
.mapa tbody th { width: 170px; background: var(--superficie); }
.mapa tbody th b { display: block; font-size: .86rem; }
.cuantas { display: block; color: var(--texto-3); font: 400 .74rem var(--mono); margin-top: 3px; }
.pil { display: inline-block; white-space: nowrap; margin: 2px 3px 2px 0; padding: 2px 7px; border-radius: 999px; font: 600 .74rem/1.4 var(--mono); text-decoration: none; color: var(--c); background: var(--cf); border: 1px solid var(--c); }
.pil:hover { text-decoration: underline; }
.cat { padding: 22px 0 4px; }
.cat-t { font-size: 1.15rem; margin-bottom: 10px; display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: baseline; }
.cat-t span { font: 400 .9rem var(--fuente); color: var(--texto-2); }
.rejilla { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
.tarjeta { background: var(--tarjeta); border: 1px solid var(--borde); border-left: 5px solid var(--c, var(--borde)); border-radius: var(--radio); padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; scroll-margin-top: 16px; transition: box-shadow .3s; }
.est-borde-activa { --c: var(--correcto); } .est-borde-propuesta { --c: var(--resalte); } .est-borde-usar { --c: var(--correcto); }
.est-borde-usar-traducida { --c: var(--ambar-texto); } .est-borde-adaptar { --c: var(--aviso); } .est-borde-referencia { --c: var(--borde-fuerte); } .est-borde-no-usar { --c: var(--error); } .est-borde-en-prueba { --c: var(--resalte); }
.tarjeta:target, .tarjeta.brilla { box-shadow: 0 0 0 3px var(--celeste); }
.arriba { display: flex; justify-content: space-between; gap: 8px; align-items: flex-start; }
.arriba h3 code { font-size: .92rem; font-weight: 700; word-break: break-word; }
.fuente { display: flex; flex-direction: column; gap: 2px; font-size: .8rem; }
.origen { font-weight: 600; }
.meta, .arch { color: var(--texto-3); font: 400 .72rem var(--mono); word-break: break-all; }
.breve { margin: 0; font-size: .92rem; }
.nota { margin: 0; font-size: .84rem; color: var(--texto-2); }
.ganchos { margin: 0; font-size: .8rem; color: var(--aviso); background: var(--aviso-fondo); padding: 5px 8px; border-radius: 8px; }
.pie-t { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: baseline; margin-top: auto; padding-top: 6px; border-top: 1px solid var(--borde); font-size: .8rem; }
.fase { font: 700 .7rem/1 var(--mono); background: var(--hielo); color: var(--resalte); padding: 4px 6px; border-radius: 5px; }
.sup { color: var(--texto-2); }
.sup a { font-family: var(--mono); font-size: .76rem; margin-right: 4px; }
.sup.nada { color: var(--texto-3); }
.rev { margin: 0; font-size: .72rem; color: var(--texto-3); }
.chip .n { font: 400 .72rem var(--mono); opacity: .8; }
.sin-res { color: var(--texto-2); }
`;

const guion = `
const tarjetas = [...document.querySelectorAll('.tarjeta')];
const buscar = document.querySelector('.buscar');
const botones = [...document.querySelectorAll('[data-filtro]')];
function aplicar() {
  const q = buscar.value.trim().toLowerCase();
  const activos = botones.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.filtro);
  let visibles = 0;
  for (const t of tarjetas) {
    const ok = (!q || t.dataset.texto.includes(q)) && (!activos.length || activos.includes(t.dataset.estado));
    t.classList.toggle('oculto', !ok);
    if (ok) visibles++;
  }
  document.querySelectorAll('.cat').forEach((c) => c.classList.toggle('oculto', !c.querySelector('.tarjeta:not(.oculto)')));
  document.querySelector('.sin-res').classList.toggle('oculto', visibles > 0);
}
buscar.addEventListener('input', aplicar);
botones.forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); aplicar(); }));
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#s-"]');
  if (!a) return;
  const t = document.querySelector(a.getAttribute('href'));
  if (t && t.classList.contains('oculto')) { buscar.value = ''; botones.forEach((b) => b.setAttribute('aria-pressed', 'false')); aplicar(); }
  if (t) { t.classList.add('brilla'); setTimeout(() => t.classList.remove('brilla'), 1600); }
});
`;

const salida = guardar('skills.html', pagina({ titulo: 'Consultar Skills: las skills de Coddvisor', descripcion: 'Todas las skills del repositorio y las candidatas de terceros, con lo que hace cada una.', cuerpo, estiloPropio, guion }));
console.log(`Listo: ${salida} (${delRepositorio.length} del repositorio y ${candidatas.length} candidatas).`);
for (const a of avisos) console.log(`Aviso: ${a}`);
