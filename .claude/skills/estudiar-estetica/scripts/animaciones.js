// Las animaciones de la página abierta, en este momento: las que corren
// (CSS, transiciones y las del navegador), los @keyframes y transiciones que la
// hoja declara, lo que se anima con el scroll, las librerías de animación y sus
// líneas de tiempo, y lo que se dibuja en canvas, WebGL, Lottie, Rive o video.
// Se pasa entero a la herramienta de JavaScript del navegador y devuelve un
// objeto. Solo lee: no cambia la página.
(async () => {
  const MAX = 60;
  const corto = (t, n = 160) => (typeof t === 'string' && t.length > n ? `${t.slice(0, n)}…` : t);
  const selector = (el) => {
    if (!el || el.nodeType !== 1) return null;
    if (el.id) return `#${el.id}`;
    const clases = [...el.classList].slice(0, 3).map((c) => `.${c}`).join('');
    const padre = el.parentElement && el.parentElement !== document.body ? el.parentElement : null;
    const base = `${el.tagName.toLowerCase()}${clases}`;
    return corto(padre && !clases ? `${selector(padre)} > ${base}` : base, 100);
  };

  // 1. Lo que corre ahora mismo, con su línea de tiempo.
  const corriendo = document.getAnimations().slice(0, MAX).map((a) => {
    const efecto = a.effect;
    const tiempo = efecto?.getTiming?.() || {};
    const linea = a.timeline;
    let cuadros = [];
    try { cuadros = (efecto?.getKeyframes?.() || []).slice(0, 8).map((k) => Object.fromEntries(Object.entries(k).filter(([, v]) => v !== null && v !== undefined && v !== 'auto').map(([c, v]) => [c, corto(String(v), 80)]))); } catch {}
    return {
      tipo: a.constructor.name,
      nombre: a.animationName || a.transitionProperty || a.id || null,
      elemento: selector(efecto?.target),
      pseudo: efecto?.pseudoElement || null,
      estado: a.playState,
      duracion: tiempo.duration,
      retraso: tiempo.delay,
      curva: tiempo.easing,
      repeticiones: tiempo.iterations,
      direccion: tiempo.direction,
      relleno: tiempo.fill,
      lineaDeTiempo: linea ? linea.constructor.name : null,
      rangoDelScroll: linea && !(linea instanceof DocumentTimeline) && a.rangeStart !== undefined ? `${a.rangeStart?.rangeName || a.rangeStart} → ${a.rangeEnd?.rangeName || a.rangeEnd}` : null,
      cuadros,
    };
  });

  // 2. Lo que la hoja declara: @keyframes, transiciones y animación por scroll.
  const reglas = [];
  let hojasCerradas = 0;
  const recorrer = (lista) => {
    for (const r of lista) {
      if (r.styleSheet) { try { recorrer(r.styleSheet.cssRules); } catch { hojasCerradas++; } }
      else if (r instanceof CSSKeyframesRule) reglas.push(r);
      else if (r.cssRules && !(r instanceof CSSStyleRule)) { reglas.push(r); recorrer(r.cssRules); }
      else reglas.push(r);
    }
  };
  for (const hoja of document.styleSheets) {
    try { recorrer(hoja.cssRules); } catch { hojasCerradas++; }
  }
  const keyframes = reglas.filter((r) => r instanceof CSSKeyframesRule).slice(0, MAX).map((r) => ({ nombre: r.name, cuadros: [...r.cssRules].slice(0, 10).map((k) => `${k.keyText} { ${corto(k.style.cssText, 140)} }`) }));
  const declaraciones = { animacion: [], transicion: [], porScroll: [], vistaDeTransicion: [], willChange: [] };
  for (const r of reglas) {
    if (!(r instanceof CSSStyleRule)) continue;
    const s = r.style;
    const sel = corto(r.selectorText, 90);
    if (s.animationName && s.animationName !== 'none') declaraciones.animacion.push(`${sel} { animation: ${corto(s.animation || s.animationName, 140)} }`);
    if (s.transitionProperty || s.transition) declaraciones.transicion.push(`${sel} { transition: ${corto(s.transition || `${s.transitionProperty} ${s.transitionDuration} ${s.transitionTimingFunction}`, 140)} }`);
    // El atajo «animation» declara animation-timeline: auto, que no es scroll.
    const linea = [s.getPropertyValue('animation-timeline'), s.getPropertyValue('view-timeline-name'), s.getPropertyValue('scroll-timeline-name')].find((v) => v && !['auto', 'none', 'initial'].includes(v.trim()));
    if (linea) declaraciones.porScroll.push(`${sel} { animation-timeline: ${corto(linea, 60)}; animation-range: ${corto(s.getPropertyValue('animation-range') || '—', 60)} }`);
    if (s.getPropertyValue('view-transition-name') || /::view-transition/.test(r.selectorText)) declaraciones.vistaDeTransicion.push(sel);
    if (s.willChange) declaraciones.willChange.push(`${sel} { will-change: ${s.willChange} }`);
  }
  for (const k of Object.keys(declaraciones)) declaraciones[k] = { total: declaraciones[k].length, primeras: declaraciones[k].slice(0, 30) };
  const movimientoReducido = reglas.filter((r) => /prefers-reduced-motion/.test(r.conditionText || r.media?.mediaText || '')).length;

  // 3. Transiciones que tienen hoy los elementos visibles (se disparan con hover, foco o clase).
  const transiciones = new Map();
  let revisados = 0;
  for (const el of document.body.querySelectorAll('*')) {
    if (revisados++ > 4000) break;
    const s = getComputedStyle(el);
    if (s.transitionDuration.split(',').every((d) => parseFloat(d) === 0)) continue;
    const clave = `${s.transitionProperty} | ${s.transitionDuration} | ${s.transitionTimingFunction} | retraso ${s.transitionDelay}`;
    const previo = transiciones.get(clave) || { veces: 0, ejemplo: selector(el) };
    previo.veces++;
    transiciones.set(clave, previo);
  }

  // 4. Librerías de animación y de scroll.
  const recursos = performance.getEntriesByType('resource').map((e) => e.name);
  const enRecursos = (re) => recursos.filter((u) => re.test(u)).slice(0, 5);
  const g = window;
  const librerias = [];
  const anotar = (nombre, hay, detalle = {}) => { if (hay) librerias.push({ nombre, ...detalle }); };
  anotar('GSAP', g.gsap || enRecursos(/gsap|greensock|TweenMax/i).length, { version: g.gsap?.version || null, archivos: enRecursos(/gsap|greensock|TweenMax|ScrollTrigger/i) });
  anotar('ScrollTrigger (GSAP)', g.ScrollTrigger, { disparadores: g.ScrollTrigger?.getAll?.().length ?? null });
  anotar('Three.js (WebGL)', g.THREE || g.__THREE__ || document.querySelector('canvas[data-engine*="three"]'), { version: g.__THREE__ || g.THREE?.REVISION || document.querySelector('canvas[data-engine]')?.getAttribute('data-engine') || null });
  anotar('Lottie', g.lottie || g.bodymovin || document.querySelector('lottie-player, dotlottie-player, dotlottie-wc') || enRecursos(/lottie|\.lottie(\?|$)/i).length, { archivos: enRecursos(/lottie|\.lottie(\?|$)|bodymovin/i) });
  anotar('Rive', g.rive || document.querySelector('rive-canvas') || enRecursos(/\.riv(\?|$)|rive/i).length, { archivos: enRecursos(/\.riv(\?|$)/i) });
  anotar('Lenis (scroll suave)', g.lenis || g.Lenis || document.documentElement.classList.contains('lenis') || enRecursos(/lenis/i).length);
  anotar('Locomotive Scroll', g.LocomotiveScroll || document.querySelector('[data-scroll-container]'));
  anotar('Motion / Framer Motion', g.Motion || enRecursos(/framer-motion|motion\.dev|\/motion@/i).length || document.querySelector('[data-framer-name], [data-framer-component-type]'));
  anotar('anime.js', g.anime || enRecursos(/anime(\.min)?\.js/i).length);
  anotar('AOS (animar al aparecer)', g.AOS || document.querySelector('[data-aos]'));
  anotar('Webflow Interactions', g.Webflow || document.querySelector('[data-w-id]'));
  anotar('Barba / Swup (transición entre páginas)', g.barba || g.Swup || document.querySelector('[data-barba], #swup'));
  anotar('PixiJS', g.PIXI);
  anotar('Spline (3D)', document.querySelector('spline-viewer') || enRecursos(/spline/i).length);
  anotar('Swiper / Splide (carruseles)', g.Swiper || g.Splide || document.querySelector('.swiper, .splide'));
  anotar('View Transitions del navegador', 'startViewTransition' in document && declaraciones.vistaDeTransicion.total > 0);

  // 5. Las líneas de tiempo de GSAP, si la página lo expone.
  let gsapLineas = null;
  if (g.gsap?.globalTimeline?.getChildren) {
    const reservadas = new Set(['duration', 'delay', 'ease', 'repeat', 'yoyo', 'stagger', 'scrollTrigger', 'onComplete', 'onUpdate', 'onStart', 'overwrite', 'immediateRender', 'id', 'paused', 'repeatDelay', 'data', 'callbackScope', 'lazy', 'runBackwards', 'startAt', 'inherit', 'parent', 'onReverseComplete', 'onRepeat', 'onInterrupt', 'reversed', 'smoothChildTiming']);
    gsapLineas = g.gsap.globalTimeline.getChildren(true, true, false).slice(0, MAX).map((t) => ({
      elementos: (t.targets?.() || []).slice(0, 3).map((x) => (x?.nodeType === 1 ? selector(x) : typeof x)),
      duracion: t.duration?.(),
      retraso: t.delay?.(),
      curva: typeof t.vars?.ease === 'string' ? t.vars.ease : t.vars?.ease ? 'función propia' : 'por defecto (power1.out)',
      propiedades: Object.keys(t.vars || {}).filter((k) => !reservadas.has(k)).slice(0, 12),
      escalonado: t.vars?.stagger ?? null,
      conScroll: Boolean(t.scrollTrigger || t.vars?.scrollTrigger),
    }));
  }
  const disparadores = g.ScrollTrigger?.getAll?.().slice(0, MAX).map((st) => ({
    disparador: selector(st.trigger),
    inicio: typeof st.vars?.start === 'string' ? st.vars.start : st.start,
    fin: typeof st.vars?.end === 'string' ? st.vars.end : st.end,
    scrub: st.vars?.scrub ?? null,
    fijado: st.vars?.pin ? selector(st.pin) || true : false,
    alternar: st.vars?.toggleActions || null,
  })) || null;

  // 6. Lottie registrados.
  const lotties = (g.lottie || g.bodymovin)?.getRegisteredAnimations?.().slice(0, 20).map((a) => ({
    nombre: a.name || null, cuadros: a.totalFrames, porSegundo: a.frameRate, dibujo: a.renderer?.rendererType || null, archivo: a.path ? corto(`${a.path}${a.fileName || ''}`, 160) : null,
  })) || null;

  // 7. Lo que se dibuja: canvas, video de fondo y SVG animado.
  const lienzos = [...document.querySelectorAll('canvas')].slice(0, 20).map((c) => ({ elemento: selector(c), ancho: c.width, alto: c.height, motor: c.getAttribute('data-engine') || null }));
  const videos = [...document.querySelectorAll('video')].slice(0, 20).map((v) => ({ elemento: selector(v), automatico: v.autoplay && v.muted, enBucle: v.loop, fuente: corto(v.currentSrc || v.querySelector('source')?.src || '', 160) }));
  const svgAnimados = document.querySelectorAll('svg animate, svg animateTransform, svg animateMotion').length;

  return {
    pagina: { url: location.href, ancho: innerWidth, scrollY, altoTotal: document.documentElement.scrollHeight, visible: document.visibilityState },
    aviso: 'getAnimations() solo ve lo que corre en este momento. Para lo que aparece al hacer scroll, al pasar el mouse o al hacer clic, use grabar-iniciar.js, haga la acción y lea con grabar-leer.js.',
    corriendo: { total: document.getAnimations().length, primeras: corriendo },
    keyframes,
    declaraciones,
    transicionesDeLosElementos: [...transiciones].sort((a, b) => b[1].veces - a[1].veces).slice(0, 30).map(([valor, d]) => ({ valor, ...d })),
    movimientoReducido: { reglas: movimientoReducido, respeta: movimientoReducido > 0 },
    librerias,
    gsap: gsapLineas ? { total: gsapLineas.length, lineas: gsapLineas, disparadores } : null,
    lotties,
    dibujo: { lienzos, videos, svgAnimados },
    cobertura: { hojasCerradasPorOtroOrigen: hojasCerradas, elementosRevisados: Math.min(revisados, 4000) },
  };
})();
