// Empieza a grabar las animaciones que aparecen al hacer scroll, al pasar el
// mouse, al hacer clic o al cambiar de pantalla. Después de la acción, lea lo
// grabado con grabar-leer.js. Agrega escuchas a la página mientras graba; no
// cambia lo que se ve. Se pasa entero a la herramienta de JavaScript del navegador.
(() => {
  if (window.__grabacionCoddvisor?.activa) return { estado: 'ya estaba grabando', desde: window.__grabacionCoddvisor.inicio };
  const LIMITE = 300;
  const corto = (t, n = 100) => (typeof t === 'string' && t.length > n ? `${t.slice(0, n)}…` : t);
  const selector = (el) => {
    if (!el || el.nodeType !== 1) return null;
    if (el.id) return `#${el.id}`;
    const clases = [...el.classList].filter((c) => !/^(is-|has-|active|visible|in-view|aos-)/.test(c)).slice(0, 3).map((c) => `.${c}`).join('');
    return corto(`${el.tagName.toLowerCase()}${clases}`);
  };
  const g = {
    activa: true,
    inicio: Math.round(performance.now()),
    animaciones: new Map(),
    estilosPorJs: new Map(),
    clasesQueCambian: new Map(),
    eventos: 0,
    limpiar: [],
  };

  // Animaciones y transiciones del navegador (CSS y Web Animations). Cada una
  // se anota una vez, con el primer y el último momento en que se la vio
  // (milisegundos desde que empezó la grabación).
  const anotar = (a) => {
    const efecto = a.effect;
    const t = efecto?.getTiming?.() || {};
    const ahora = Math.round(performance.now() - g.inicio);
    const clave = `${a.constructor.name}|${a.animationName || a.transitionProperty || a.id || ''}|${selector(efecto?.target)}`;
    if (g.animaciones.has(clave)) { g.animaciones.get(clave).ultimaVezMs = ahora; return; }
    if (g.animaciones.size >= LIMITE) return;
    let cuadros = [];
    try { cuadros = (efecto?.getKeyframes?.() || []).slice(0, 6).map((k) => Object.fromEntries(Object.entries(k).filter(([, v]) => v !== null && v !== undefined && v !== 'auto').map(([c, v]) => [c, corto(String(v), 70)]))); } catch {}
    g.animaciones.set(clave, {
      tipo: a.constructor.name,
      nombre: a.animationName || a.transitionProperty || a.id || null,
      elemento: selector(efecto?.target),
      duracion: t.duration, retraso: t.delay, curva: t.easing, repeticiones: t.iterations,
      lineaDeTiempo: a.timeline?.constructor.name || null,
      apareceMs: ahora, ultimaVezMs: ahora,
      cuadros,
    });
  };
  const sondeo = setInterval(() => { for (const a of document.getAnimations()) anotar(a); }, 120);
  g.limpiar.push(() => clearInterval(sondeo));
  for (const tipo of ['animationstart', 'transitionrun']) {
    const escucha = () => { g.eventos++; for (const a of document.getAnimations()) anotar(a); };
    document.addEventListener(tipo, escucha, true);
    g.limpiar.push(() => document.removeEventListener(tipo, escucha, true));
  }

  // Lo que mueve una librería cambiando el estilo en línea cuadro a cuadro.
  const observador = new MutationObserver((cambios) => {
    for (const c of cambios) {
      const clave = selector(c.target);
      if (!clave) continue;
      if (c.attributeName === 'style') {
        const previo = g.estilosPorJs.get(clave) || { cambios: 0, propiedades: new Set() };
        previo.cambios++;
        for (const p of c.target.style) if (previo.propiedades.size < 10) previo.propiedades.add(p);
        if (g.estilosPorJs.size < LIMITE || g.estilosPorJs.has(clave)) g.estilosPorJs.set(clave, previo);
      } else if (c.attributeName === 'class') {
        const antes = new Set((c.oldValue || '').split(/\s+/).filter(Boolean));
        const ahora = [...c.target.classList];
        const nuevas = ahora.filter((x) => !antes.has(x));
        if (!nuevas.length) continue;
        const previo = g.clasesQueCambian.get(clave) || { veces: 0, clases: new Set() };
        previo.veces++;
        for (const x of nuevas) if (previo.clases.size < 8) previo.clases.add(x);
        if (g.clasesQueCambian.size < LIMITE || g.clasesQueCambian.has(clave)) g.clasesQueCambian.set(clave, previo);
      }
    }
  });
  observador.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['style', 'class'], attributeOldValue: true });
  g.limpiar.push(() => observador.disconnect());

  window.__grabacionCoddvisor = g;
  return { estado: 'grabando', siguiente: 'Haga la acción (scroll, mouse, clic) y después corra grabar-leer.js.' };
})();
