// «Consultar stack»: arma stack.html, el gráfico del stack completo, desde stack.json.
// Uso: node arquitectura/consultas/generar-stack.mjs
// Con --revisar solo revisa los datos y no escribe nada.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { reglaDe } from '../../herramientas/requisitos.ts';
import { RAIZ, esc, fecha, franja, guardar, hoy, leerJson, pagina } from './comun.mjs';

const datos = leerJson('stack.json');
// Lo que debe tener la computadora sale de la misma lista que revisa pnpm install.
const leerDeRaiz = (archivo) => JSON.parse(readFileSync(join(RAIZ, archivo), 'utf8'));
const equipo = leerDeRaiz('herramientas/equipo.json');
const paquete = leerDeRaiz('package.json');
// Cuánto hay del set de desarrollo en .claude/.
const contar = (carpeta, esDe) => {
  const dir = join(RAIZ, '.claude', carpeta);
  return existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter(esDe).length : 0;
};
const set = {
  skills: contar('skills', (e) => e.isDirectory()),
  subagentes: contar('agents', (e) => e.isFile() && e.name.endsWith('.md')),
  reglas: contar('rules', (e) => e.isFile() && e.name.endsWith('.md')),
};
const revisar = process.argv.includes('--revisar');

// Revisiones de los datos: que el gráfico no tenga cajas ni flechas huérfanas.
const ids = new Set(datos.zonas.map((z) => z.id));
const fases = new Set(datos.fases.map((f) => f.id));
const decisiones = new Set(datos.decisiones.map((d) => d.id));
const faltas = [];
for (const fila of datos.plano) for (const id of fila.split(/\s+/)) if (!ids.has(id)) faltas.push(`El plano nombra la zona «${id}», que no existe`);
for (const z of datos.zonas) {
  if (!datos.plano.some((f) => f.split(/\s+/).includes(z.id))) faltas.push(`La zona «${z.id}» no está en el plano`);
  for (const h of z.herramientas) {
    if (!fases.has(h.fase)) faltas.push(`${h.nombre}: fase «${h.fase}» desconocida`);
    if (h.decision && !decisiones.has(h.decision)) faltas.push(`${h.nombre}: decisión «${h.decision}» sin ficha en «decisiones»`);
  }
}
for (const e of datos.enlaces) if (!ids.has(e.de) || !ids.has(e.a)) faltas.push(`Flecha ${e.de} → ${e.a}: zona desconocida`);
// Cada decisión dice si está abierta, con su recomendación, o tomada, con lo
// que se decidió y su fecha. Las tomadas quedan a la vista: dicen cómo es el stack.
for (const d of datos.decisiones) {
  if (d.estado !== 'abierta' && d.estado !== 'tomada') faltas.push(`Decisión ${d.id}: estado «${d.estado}» desconocido; va «abierta» o «tomada»`);
  if (d.estado === 'abierta' && !d.recomendacion) faltas.push(`Decisión ${d.id}: abierta y sin recomendación`);
  if (d.estado === 'tomada' && (!d.decidido || !/^\d{4}-\d{2}-\d{2}$/.test(d.fecha ?? '')))
    faltas.push(`Decisión ${d.id}: tomada sin lo decidido o sin su fecha (AAAA-MM-DD)`);
}
const abiertas = new Set(datos.decisiones.filter((d) => d.estado === 'abierta').map((d) => d.id));

const total = datos.zonas.reduce((n, z) => n + z.herramientas.length, 0);
const dias = Math.round((Date.parse(hoy()) - Date.parse(datos.actualizado)) / 86400000);

if (revisar) {
  console.log(`stack.json: ${datos.zonas.length} zonas, ${total} herramientas, ${datos.enlaces.length} conexiones.`);
  console.log(`Datos actualizados el ${fecha(datos.actualizado)} (hace ${dias} días).`);
  for (const f of faltas) console.log(`✘ ${f}`);
  if (!faltas.length) console.log('Sin faltas.');
  process.exit(faltas.length ? 1 : 0);
}
if (faltas.length) {
  for (const f of faltas) console.error(`✘ ${f}`);
  process.exit(1);
}

const ordenFase = (f) => datos.fases.findIndex((x) => x.id === f);
const nombreZona = Object.fromEntries(datos.zonas.map((z) => [z.id, z.nombre]));

const chip = (h) => `<li class="herr" data-fase="${esc(h.fase)}" data-orden="${ordenFase(h.fase)}" title="${esc(h.para)}">
      <span class="nom">${esc(h.nombre)}</span>${h.version ? ` <span class="ver">${esc(h.version)}</span>` : ''}
      <span class="marcas"><span class="mf">${esc(h.fase)}</span>${abiertas.has(h.decision) ? `<span class="md" title="Decisión abierta ${esc(h.decision)}">${esc(h.decision)}</span>` : ''}${h.tema ? `<span class="mt" title="Tema por investigar ${esc(h.tema)}">${esc(h.tema)}</span>` : ''}</span>
    </li>`;

const zonas = datos.zonas
  .map(
    (z) => `<article class="zona tono-${esc(z.tono)}" id="zona-${esc(z.id)}" style="grid-area:${esc(z.id)}">
    <h3>${esc(z.nombre)}</h3>
    <p>${esc(z.para)}</p>
    <ul>${z.herramientas.map(chip).join('')}</ul>
  </article>`,
  )
  .join('\n');

const leyendaFlechas = datos.enlaces
  .map(
    (e, i) => `<li><span class="num">${i + 1}</span><span><b>${esc(nombreZona[e.de])} → ${esc(nombreZona[e.a])}.</b> ${esc(e.texto)}</span></li>`,
  )
  .join('');

const botonesFase = [
  `<button class="chip" type="button" data-hasta="todo" aria-pressed="true">Todo</button>`,
  ...datos.fases.map((f) => `<button class="chip" type="button" data-hasta="${ordenFase(f.id)}" aria-pressed="false" title="${esc(f.nombre)}">${esc(f.id)}</button>`),
].join('');

const porFase = datos.fases
  .map((f) => {
    const herrs = datos.zonas.flatMap((z) => z.herramientas.filter((h) => h.fase === f.id).map((h) => ({ ...h, zona: z })));
    return `<li class="fase">
    <div class="fase-id">${esc(f.id)}</div>
    <h3>${esc(f.nombre)}</h3>
    <p class="para">${esc(f.para)}</p>
    <div class="fichas">${herrs.map((h) => `<span class="mini tono-${esc(h.zona.tono)}" title="${esc(h.zona.nombre)}: ${esc(h.para)}">${esc(h.nombre)}</span>`).join('')}</div>
    <p class="listo"><b>Listo cuando:</b> ${esc(f.listo)}</p>
  </li>`;
  })
  .join('');

const filas = datos.zonas
  .flatMap((z) =>
    z.herramientas.map(
      (h) => `<tr><td>${esc(z.nombre)}</td><td><b>${esc(h.nombre)}</b></td><td class="mono">${esc(h.version ?? '')}</td><td>${esc(h.para)}</td><td class="mono">${esc(h.fase)}</td><td class="mono">${esc([abiertas.has(h.decision) ? h.decision : null, h.tema].filter(Boolean).join(' '))}</td></tr>`,
    ),
  )
  .join('');

// Primero las abiertas, con su recomendación; después las tomadas, con lo decidido y su fecha.
const tarjeta = (d) =>
  d.estado === 'tomada'
    ? `<li><span class="did tomada">${esc(d.id)}</span><div><b>${esc(d.que)}</b><p>${esc(d.decidido)}</p><p class="cuando">Tomada el ${esc(fecha(d.fecha))}</p></div></li>`
    : `<li><span class="did">${esc(d.id)}</span><div><b>${esc(d.que)}</b><p>${esc(d.recomendacion)}</p></div></li>`;
const tarjetasDecision = [
  ...datos.decisiones.filter((d) => d.estado === 'abierta'),
  ...datos.decisiones.filter((d) => d.estado === 'tomada'),
]
  .map(tarjeta)
  .join('');

const filasEquipo = equipo.herramientas
  .map((h) => {
    const regla = reglaDe(h, paquete);
    const version = regla ? (regla.startsWith('>=') ? `${regla.slice(2)} o más nueva` : `${regla} exacta`) : 'cualquiera';
    const desde = h.carpeta ? `cuando exista ${h.carpeta}/` : 'desde el principio';
    const cuando = `${h.capa}: ${h.obligatoria ? 'obligatoria' : 'recomendada'} ${desde}`;
    return `<tr><td><b>${esc(h.nombre)}</b></td><td>${esc(h.para)}</td><td class="mono">${esc(version)}</td><td>${esc(cuando)}</td><td>${esc(h.instalar)}</td></tr>`;
  })
  .join('');

const cuerpo = `${franja({ titulo: datos.titulo, texto: datos.resumen, generado: hoy(), fuente: `arquitectura/consultas/stack.json, datos del ${fecha(datos.actualizado)}` })}
<main class="envoltura">
<section>
  <div class="cifras">
    <div class="cifra"><span class="n">${total}</span><span class="t">herramientas y servicios</span></div>
    <div class="cifra"><span class="n">${datos.zonas.length}</span><span class="t">partes del sistema</span></div>
    <div class="cifra"><span class="n">${datos.fases.length}</span><span class="t">fases, de F0 a F6</span></div>
    <div class="cifra"><span class="n">${abiertas.size}</span><span class="t">decisiones abiertas que lo tocan</span></div>
  </div>
</section>

<section aria-labelledby="t-antes">
  <span class="etiqueta-seccion">Antes de empezar</span>
  <h2 id="t-antes">Lo que debe tener su computadora</h2>
  <p class="lead">El monorepo no se instala sin esto: antes de bajar nada, <code>pnpm install</code> corre <code>herramientas/preparar.mjs</code> y se detiene si falta algo obligatorio. Lo de una capa que todavía no existe se pide cuando nace su carpeta. Lo demás del stack (TypeScript, Biome, Turborepo, Vitest y el resto) no se instala a mano: lo baja <code>pnpm install</code> con su versión exacta.</p>
  <div class="desliza"><table class="tabla"><thead><tr><th>Herramienta</th><th>Para qué</th><th>Versión</th><th>Cuándo</th><th>Cómo se instala</th></tr></thead><tbody>${filasEquipo}</tbody></table></div>
  <ol class="pasos">
    <li>Instale lo de la tabla.</li>
    <li>En la raíz del repositorio: <code>npm install --global corepack</code>, porque desde la versión 25 Node ya no lo trae; después, <code>corepack enable</code> y <code>corepack install</code>.</li>
    <li><code>pnpm install</code>: revisa su computadora y, si está todo, instala.</li>
    <li><code>pnpm verificar</code>: lo mismo que revisa GitHub en cada solicitud.</li>
  </ol>
  <p class="lead">La guía completa está en <code>herramientas/LEEME.md</code>, y la lista que se revisa, en <code>herramientas/equipo.json</code>.</p>
  <h3 class="sub">El set de desarrollo</h3>
  <p class="lead">${set.skills} skills, ${set.subagentes} subagentes y ${set.reglas} reglas por carpeta, activos en <code>.claude/</code> para el monorepo nuevo. Qué es cada uno y para qué sirve: «Consultar Skills» (<code>arquitectura/consultas/skills.html</code>).</p>
</section>

<section aria-labelledby="t-grafico">
  <span class="etiqueta-seccion">El gráfico</span>
  <h2 id="t-grafico">Cada parte y cómo se conecta</h2>
  <p class="lead">Las flechas numeradas se explican debajo del gráfico. Pase el cursor sobre una herramienta para ver para qué sirve. Con los botones de fase se ven las capas hasta esa fase.</p>
  <div class="filtros" role="group" aria-label="Ver el stack hasta una fase"><span class="rotulo">Hasta</span>${botonesFase}</div>
  <div class="plano-caja">
    <div class="plano" style="grid-template-areas:${datos.plano.map((f) => `'${esc(f)}'`).join(' ')}">
${zonas}
    </div>
    <svg class="flechas" aria-hidden="true"></svg>
  </div>
  <div class="claves"><span><span class="mf">F2</span> fase: la capa a la que pertenece</span><span><span class="md">P1</span> depende de una decisión abierta</span><span><span class="mt">T2</span> tema por investigar</span><span><span class="linea"></span> pide o recibe datos</span><span><span class="linea punteada"></span> comparte el mismo código</span></div>
  <h3 class="sub">Cómo se conectan</h3>
  <ol class="leyenda">${leyendaFlechas}</ol>
</section>

<section aria-labelledby="t-fases">
  <span class="etiqueta-seccion">Las capas</span>
  <h2 id="t-fases">Qué entra en cada fase</h2>
  <p class="lead">Las fases son capas del stack, no el calendario. Cada ola del primer alcance (<code>arquitectura/bases/07-primer-alcance.md</code>) atraviesa todas, y una ola se termina completa antes de empezar la siguiente. La app (F4) y la web (F5) llevan la misma caja sobre el mismo núcleo.</p>
  <ol class="fases">${porFase}</ol>
</section>

<section aria-labelledby="t-decisiones">
  <span class="etiqueta-seccion">Lo que falta decidir y lo decidido</span>
  <h2 id="t-decisiones">Decisiones que tocan el stack</h2>${abiertas.size ? '' : '\n  <p class="lead">No queda ninguna abierta. Cada una dice qué se decidió y cuándo.</p>'}
  <ul class="decisiones">${tarjetasDecision}</ul>
</section>

<section aria-labelledby="t-tabla">
  <span class="etiqueta-seccion">La lista completa</span>
  <h2 id="t-tabla">Todas las herramientas</h2>
  <div class="desliza"><table class="tabla"><thead><tr><th>Parte</th><th>Herramienta</th><th>Versión</th><th>Para qué</th><th>Fase</th><th>Pendiente</th></tr></thead><tbody>${filas}</tbody></table></div>
</section>
<p class="pie">Se vuelve a generar escribiendo «Consultar stack». Los datos viven en <code>arquitectura/consultas/stack.json</code> y salen de ${datos.fuentes.map((f) => `<code>${esc(f)}</code>`).join(', ')}. Lo que debe tener la computadora sale de <code>herramientas/equipo.json</code> y <code>package.json</code>.</p>
</main>`;

const estiloPropio = `
.pasos { margin: 14px 0 0; padding-left: 1.3em; display: grid; gap: 4px; }
.plano-caja { position: relative; }
.plano { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 84px 44px; position: relative; z-index: 1; }
.flechas { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; overflow: visible; }
.zona { background: var(--tarjeta); border: 1px solid var(--borde); border-top: 6px solid var(--tono); border-radius: var(--radio); padding: 14px 14px 12px; box-shadow: var(--sombra); }
.zona h3 { font-size: 1.05rem; }
.zona > p { margin: 4px 0 10px; color: var(--texto-2); font-size: .88rem; line-height: 1.4; }
.zona ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.herr { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px 6px; padding: 5px 8px; border-radius: 9px; background: var(--superficie); border: 1px solid var(--borde); font-size: .86rem; line-height: 1.25; transition: opacity .2s; cursor: help; }
.herr .nom { font-weight: 600; }
.herr .ver { font: 400 .74rem var(--mono); color: var(--texto-3); }
.marcas { display: inline-flex; gap: 3px; }
.mf, .md, .mt { font: 700 .66rem/1 var(--mono); padding: 3px 5px; border-radius: 5px; }
.mf { background: var(--hielo); color: var(--resalte); }
.md { background: var(--aviso-fondo); color: var(--aviso); }
.mt { background: var(--correcto-fondo); color: var(--correcto); }
.herr.apagada { opacity: .22; }
.tono-ambar { --tono: var(--ambar); }
.tono-azul { --tono: var(--azul-real); }
.tono-celeste { --tono: var(--grafico); }
.tono-cobalto { --tono: var(--tinta); }
.tono-gris { --tono: var(--borde-fuerte); }
.flechas path { fill: none; stroke: var(--texto-3); stroke-width: 2; }
.flechas path.punteada { stroke-dasharray: 6 5; stroke: var(--grafico); }
.flechas .nodo circle { fill: var(--cobalto); stroke: var(--fondo); stroke-width: 3; }
.flechas .nodo text { fill: var(--blanco); font: 700 12px var(--fuente); text-anchor: middle; dominant-baseline: central; }
.flechas marker path { fill: var(--texto-3); stroke: none; }
.claves { display: flex; flex-wrap: wrap; gap: 8px 18px; margin: 16px 0 0; color: var(--texto-2); font-size: .85rem; align-items: center; }
.claves > span { display: inline-flex; gap: 6px; align-items: center; }
.claves .linea { display: inline-block; width: 28px; border-top: 2px solid var(--texto-3); }
.claves .linea.punteada { border-top: 2px dashed var(--grafico); }
.sub { margin: 22px 0 8px; }
.leyenda { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 8px 20px; }
.leyenda li { display: flex; gap: 10px; align-items: flex-start; font-size: .93rem; }
.num { flex: none; width: 24px; height: 24px; border-radius: 50%; background: var(--cobalto); color: var(--blanco); font: 700 .78rem/24px var(--fuente); text-align: center; }
@media (prefers-color-scheme: dark) { :root:not([data-tema="claro"]) .num, :root:not([data-tema="claro"]) .flechas .nodo circle { fill: var(--azul-real); background: var(--azul-real); } }
.fases { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(7, minmax(150px, 1fr)); gap: 10px; overflow-x: auto; padding-bottom: 6px; }
.fase { background: var(--tarjeta); border: 1px solid var(--borde); border-radius: var(--radio); padding: 12px; display: flex; flex-direction: column; gap: 6px; }
.fase-id { font: 700 1.5rem/1 var(--mono); color: var(--ambar-texto); }
.fase .para { margin: 0; color: var(--texto-2); font-size: .84rem; line-height: 1.35; }
.fichas { display: flex; flex-wrap: wrap; gap: 4px; }
.mini { font-size: .76rem; padding: 2px 7px; border-radius: 6px; background: var(--superficie); border-left: 3px solid var(--tono); }
.listo { margin: auto 0 0; font-size: .8rem; color: var(--texto-2); border-top: 1px solid var(--borde); padding-top: 8px; line-height: 1.35; }
.decisiones { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 10px; }
.decisiones li { display: flex; gap: 12px; background: var(--tarjeta); border: 1px solid var(--borde); border-radius: var(--radio); padding: 12px 14px; }
.decisiones .did { flex: none; font: 700 .85rem/1 var(--mono); background: var(--aviso-fondo); color: var(--aviso); padding: 6px 7px; border-radius: 7px; height: fit-content; }
.decisiones .did.tomada { background: var(--correcto-fondo); color: var(--correcto); }
.decisiones p { margin: 4px 0 0; color: var(--texto-2); font-size: .9rem; }
.decisiones .cuando { font: .78rem/1.3 var(--mono); }
@media (max-width: 820px) {
  .plano { grid-template-columns: 1fr; grid-template-areas: none !important; gap: 14px; }
  .zona { grid-area: auto !important; }
  .flechas { display: none; }
}
`;

// En el navegador: dibuja las flechas por los espacios entre cajas y filtra por fase.
const guion = `
const enlaces = ${JSON.stringify(datos.enlaces)};
const caja = document.querySelector('.plano-caja');
const svg = document.querySelector('.flechas');
const NS = 'http://www.w3.org/2000/svg';
function rect(id) {
  const r = document.getElementById('zona-' + id).getBoundingClientRect();
  const c = caja.getBoundingClientRect();
  return { l: r.left - c.left, r: r.right - c.left, t: r.top - c.top, b: r.bottom - c.top };
}
function camino(a, b, i) {
  const desliz = (i % 3 - 1) * 14;
  const sx = Math.max(a.l, b.l), ex = Math.min(a.r, b.r);
  const sy = Math.max(a.t, b.t), ey = Math.min(a.b, b.b);
  if (ex - sx > 40) {
    const x = (sx + ex) / 2 + desliz;
    const arriba = a.b <= b.t;
    const y1 = arriba ? a.b : a.t, y2 = arriba ? b.t : b.b;
    return { d: 'M' + x + ' ' + y1 + ' L' + x + ' ' + y2, m: [x, (y1 + y2) / 2] };
  }
  if (ey - sy > 40) {
    const y = (sy + ey) / 2 + desliz;
    const izq = a.r <= b.l;
    const x1 = izq ? a.r : a.l, x2 = izq ? b.l : b.r;
    return { d: 'M' + x1 + ' ' + y + ' L' + x2 + ' ' + y, m: [(x1 + x2) / 2, y] };
  }
  const arriba = a.b <= b.t;
  const sup = arriba ? a : b, inf = arriba ? b : a;
  const y = (sup.b + inf.t) / 2 + desliz * 1.3;
  const derecha = (inf.l + inf.r) / 2 > (sup.l + sup.r) / 2;
  const x1 = derecha ? sup.r - 28 : sup.l + 28;
  const x2 = (inf.l + inf.r) / 2 + (derecha ? -22 : 22) + desliz;
  const ya = arriba ? a.b : a.t, yb = arriba ? b.t : b.b;
  const xa = arriba ? x1 : x2, xb = arriba ? x2 : x1;
  return { d: 'M' + xa + ' ' + ya + ' L' + xa + ' ' + y + ' L' + xb + ' ' + y + ' L' + xb + ' ' + yb, m: [(x1 + x2) / 2, y] };
}
function dibujar() {
  svg.innerHTML = '<defs><marker id="punta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>';
  if (getComputedStyle(svg).display === 'none') return;
  enlaces.forEach((e, i) => {
    const c = camino(rect(e.de), rect(e.a), i);
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', c.d);
    if (e.punteado) p.setAttribute('class', 'punteada'); else p.setAttribute('marker-end', 'url(#punta)');
    svg.appendChild(p);
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'nodo');
    g.innerHTML = '<circle r="11" cx="' + c.m[0] + '" cy="' + c.m[1] + '"></circle><text x="' + c.m[0] + '" y="' + c.m[1] + '">' + (i + 1) + '</text>';
    svg.appendChild(g);
  });
}
new ResizeObserver(dibujar).observe(caja);
document.fonts && document.fonts.ready.then(dibujar);
document.querySelectorAll('[data-hasta]').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('[data-hasta]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  const hasta = b.dataset.hasta === 'todo' ? Infinity : Number(b.dataset.hasta);
  document.querySelectorAll('.herr').forEach((h) => h.classList.toggle('apagada', Number(h.dataset.orden) > hasta));
}));
`;

const salida = guardar(
  'stack.html',
  pagina({ titulo: 'Consultar stack: el stack de Coddvisor', descripcion: datos.resumen, cuerpo, estiloPropio, guion }),
);
console.log(`Listo: ${salida} (${total} herramientas, ${datos.enlaces.length} conexiones).`);
if (dias > 7) console.log(`Aviso: stack.json no se actualiza desde hace ${dias} días. Revíselo contra el índice antes de usar la página.`);
