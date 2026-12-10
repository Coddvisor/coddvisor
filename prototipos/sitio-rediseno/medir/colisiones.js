// Busca en la página abierta lo que choca, se monta, se corta o queda tapado:
//   1. encimados: dos textos, botones o imágenes que se pisan sin que uno
//      contenga al otro;
//   2. cortados: un texto que no cabe en su caja y queda escondido;
//   3. afuera: algo que se sale del ancho de la pantalla;
//   4. tapados: un texto o un botón que otro elemento cubre (por ejemplo, una
//      barra fija), probado en su centro con elementFromPoint mientras se baja.
// Separa lo que está dentro de un dibujo decorativo (aria-hidden), donde
// encimar puede ser a propósito, de lo que lee la persona.
// Se pasa entero a la herramienta de JavaScript del navegador. Baja la página
// de arriba abajo y la devuelve a donde estaba. Solo lee.
(async () => {
  const MIN = 3; // píxeles de cruce que cuentan como choque
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const inicioY = scrollY;
  const corto = (t, n = 60) => (t || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const nombre = (el) => {
    if (!el || el.nodeType !== 1) return null;
    const id = el.id ? `#${el.id}` : '';
    const clases = [...el.classList].slice(0, 2).map((c) => `.${c}`).join('');
    const seccion = el.closest('section[id], header, footer, nav, [id]');
    const donde = seccion && seccion !== el ? `${seccion.id ? `#${seccion.id}` : seccion.tagName.toLowerCase()} ` : '';
    return `${donde}${el.tagName.toLowerCase()}${id}${clases}`;
  };
  const decorativo = (el) => Boolean(el.closest('[aria-hidden="true"]'));
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05) return false;
    }
    return true;
  };
  // El texto solo para lectores de pantalla (1 px, recortado) no se ve: no cuenta.
  const soloLector = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return (r.width <= 2 && r.height <= 2) || /rect\(0/.test(s.clip) || s.clipPath === 'inset(50%)'; };
  const tieneTexto = (el) => !soloLector(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
  const fijo = (el) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return true; } return false; };

  // Primero se baja toda la página para que aparezca lo que entra al bajar.
  const alto = () => document.documentElement.scrollHeight;
  for (let y = 0; y < alto(); y += innerHeight * 0.8) { window.scrollTo(0, y); await espera(160); }
  window.scrollTo(0, 0);
  await espera(1200);

  const piezas = [...document.body.querySelectorAll('*')].filter((el) => {
    if (!visible(el)) return false;
    const t = el.tagName;
    return tieneTexto(el) || ['IMG', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'VIDEO'].includes(t) || (t === 'A' && el.getBoundingClientRect().width > 0) || (t === 'svg' && !el.parentElement.closest('svg'));
  });
  const caja = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height, d: r.right, b: r.bottom + scrollY }; };
  const cajas = piezas.filter((el) => !soloLector(el)).map((el) => ({ el, c: caja(el), fija: fijo(el) }));

  // 1. Encimados.
  const encimados = [];
  for (let i = 0; i < cajas.length; i++) {
    const a = cajas[i];
    if (a.fija) continue;
    for (let j = i + 1; j < cajas.length; j++) {
      const b = cajas[j];
      if (b.fija || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const ancho = Math.min(a.c.d, b.c.d) - Math.max(a.c.x, b.c.x);
      const altoX = Math.min(a.c.b, b.c.b) - Math.max(a.c.y, b.c.y);
      if (ancho < MIN || altoX < MIN) continue;
      encimados.push({ a: nombre(a.el), textoA: corto(a.el.textContent, 40), b: nombre(b.el), textoB: corto(b.el.textContent, 40), cruce: `${Math.round(ancho)}×${Math.round(altoX)} px`, enY: Math.round(Math.max(a.c.y, b.c.y)), decorativo: decorativo(a.el) || decorativo(b.el) });
    }
  }

  // 2. Cortados: el texto pide más lugar del que su caja le da y la caja lo esconde.
  const cortados = [];
  for (const { el } of cajas) {
    if (!tieneTexto(el)) continue;
    const s = getComputedStyle(el);
    const esconde = (v) => ['hidden', 'clip', 'auto', 'scroll'].includes(v);
    const sobraX = el.scrollWidth - el.clientWidth > 1 && esconde(s.overflowX);
    const sobraY = el.scrollHeight - el.clientHeight > 1 && esconde(s.overflowY);
    const elipsis = s.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth;
    if (sobraX || sobraY || elipsis) cortados.push({ pieza: nombre(el), texto: corto(el.textContent), falta: `${el.scrollWidth - el.clientWidth}×${el.scrollHeight - el.clientHeight} px`, decorativo: decorativo(el) });
  }

  // 3. Afuera: se sale del ancho, salvo dentro de algo que se desliza a lo ancho.
  const afuera = [];
  const deslizable = (el) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
  for (const { el, c } of cajas) {
    if ((c.d > innerWidth + 1 || c.x < -1) && !deslizable(el)) afuera.push({ pieza: nombre(el), texto: corto(el.textContent, 40), de: Math.round(c.x), a: Math.round(c.d), decorativo: decorativo(el) });
  }
  const desbordaLaPagina = document.documentElement.scrollWidth > innerWidth + 1;

  // 4. Tapados: se baja de a media pantalla y se prueba el centro de cada pieza a
  // la vista. Una barra fija que cubre algo al pasar no es falla: la persona baja
  // un poco y lo ve. Sí es falla si lo cubre algo que no es fijo, o si lo cubre una
  // barra fija arriba del todo o al final, donde ya no se puede bajar más.
  const tapados = new Map();
  const fin = () => Math.max(0, alto() - innerHeight);
  const paradas = [];
  for (let y = 0; y < fin(); y += Math.round(innerHeight * 0.5)) paradas.push(y);
  paradas.push(fin());
  for (const y of paradas) {
    window.scrollTo(0, y);
    const extremo = y === 0 || y >= fin() - 1;
    // En los extremos se espera a que terminen las barras que se esconden o aparecen.
    await espera(extremo ? 1500 : 220);
    for (const { el, fija } of cajas) {
      if (fija || decorativo(el) || !(tieneTexto(el) || ['A', 'BUTTON', 'INPUT'].includes(el.tagName))) continue;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (cy < 0 || cy > innerHeight || cx < 0 || cx > innerWidth) continue;
      const arriba = document.elementFromPoint(cx, cy);
      if (!arriba || arriba === el || el.contains(arriba) || arriba.contains(el)) continue;
      if (fijo(arriba) && !extremo) continue;
      const clave = `${nombre(el)} | ${corto(el.textContent, 40)}`;
      if (!tapados.has(clave)) tapados.set(clave, { pieza: nombre(el), texto: corto(el.textContent, 40), tapadoPor: nombre(arriba), porUnaBarraFija: fijo(arriba), alBajar: Math.round(y), alFinal: y >= fin() - 1 });
    }
  }
  window.scrollTo(0, inicioY);

  const contar = (lista) => ({ contenido: lista.filter((x) => !x.decorativo).length, enDibujos: lista.filter((x) => x.decorativo).length });
  return {
    pagina: { url: location.href, ancho: innerWidth, alto: innerHeight, piezasRevisadas: cajas.length, desbordaLaPagina },
    resumen: { encimados: contar(encimados), cortados: contar(cortados), afuera: contar(afuera), tapadosAlBajar: tapados.size },
    encimados: encimados.filter((x) => !x.decorativo).slice(0, 25),
    encimadosEnDibujos: encimados.filter((x) => x.decorativo).slice(0, 10),
    cortados: cortados.slice(0, 20),
    afuera: afuera.slice(0, 20),
    tapados: [...tapados.values()].slice(0, 25),
    comoLeerlo: 'Lo que lee la persona («contenido») debe dar 0 en encimados, cortados y afuera. En «tapados», una barra fija que cubre un texto al pasar es normal; lo que importa es lo que queda tapado cuando la página está quieta en un lugar donde la persona lee o toca (por ejemplo, un botón bajo la barra flotante al final de una sección). Los encimados en dibujos (aria-hidden) se miran uno por uno: pueden ser a propósito.',
  };
})();
