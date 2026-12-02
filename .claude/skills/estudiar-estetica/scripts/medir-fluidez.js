// Mide qué tan fluida es la página mientras baja de arriba abajo: cuadros por
// segundo, cuadros lentos, cuadros largos con el script culpable y saltos de
// diseño. Mueve el scroll durante unos segundos y lo devuelve a donde estaba.
// Se pasa entero a la herramienta de JavaScript del navegador.
(async () => {
  const DURACION_MS = 4000;
  if (document.visibilityState !== 'visible') {
    return { aviso: 'La pestaña no está a la vista: el navegador frena los cuadros y la medida no sirve. Muestre el panel del navegador y repita.' };
  }
  const corto = (t, n = 140) => (typeof t === 'string' && t.length > n ? `${t.slice(0, n)}…` : t);
  const inicioY = scrollY;
  const recorrido = Math.max(0, document.documentElement.scrollHeight - innerHeight);

  const largos = [];
  let saltos = 0;
  const observadores = [];
  for (const [tipo, anotar] of [
    ['long-animation-frame', (e) => largos.push(e)],
    ['layout-shift', (e) => { if (!e.hadRecentInput) saltos += e.value; }],
  ]) {
    try {
      const o = new PerformanceObserver((l) => l.getEntries().forEach(anotar));
      o.observe({ type: tipo, buffered: false });
      observadores.push(o);
    } catch {}
  }

  // Antes de mover nada, medio segundo quieto: si la página ya va lenta sin
  // hacer nada, o el navegador la frena porque no está a la vista, se avisa.
  const quietos = [];
  await new Promise((fin) => {
    let previo = performance.now();
    const t0 = previo;
    const paso = (ahora) => {
      quietos.push(ahora - previo);
      previo = ahora;
      if (ahora - t0 < 500) requestAnimationFrame(paso);
      else fin();
    };
    requestAnimationFrame(paso);
  });
  quietos.shift();
  const medianaQuieta = quietos.length ? [...quietos].sort((a, b) => a - b)[Math.floor(quietos.length / 2)] : null;

  const cuadros = [];
  await new Promise((fin) => {
    const t0 = performance.now();
    let previo = t0;
    const paso = (ahora) => {
      cuadros.push(ahora - previo);
      previo = ahora;
      const avance = Math.min(1, (ahora - t0) / DURACION_MS);
      window.scrollTo({ top: recorrido * avance, behavior: 'instant' });
      if (avance < 1) requestAnimationFrame(paso);
      else fin();
    };
    requestAnimationFrame(paso);
  });
  await new Promise((r) => setTimeout(r, 100));
  for (const o of observadores) o.disconnect();
  window.scrollTo({ top: inicioY, behavior: 'instant' });

  cuadros.shift();
  const orden = [...cuadros].sort((a, b) => a - b);
  const pct = (p) => (orden.length ? Math.round(orden[Math.min(orden.length - 1, Math.floor(p * orden.length))] * 10) / 10 : null);
  const promedio = cuadros.reduce((a, b) => a + b, 0) / (cuadros.length || 1);
  return {
    ...(medianaQuieta !== null && medianaQuieta > 20 ? {
      aviso: `Sin mover nada, cada cuadro ya tardaba ${Math.round(medianaQuieta)} ms. O el navegador frena la pestaña porque no está a la vista (muestre el panel con esta pestaña al frente, con la ventana visible, y repita), o la página trabaja sin parar aunque nadie la toque (por ejemplo una escena 3D). Confirme cuál de las dos antes de usar estos números.`,
    } : {}),
    pagina: { url: location.href, ancho: innerWidth, recorridoPx: recorrido, duracionMs: DURACION_MS },
    cuadrosSinMover: { total: quietos.length, medianaMs: medianaQuieta === null ? null : Math.round(medianaQuieta * 10) / 10 },
    cuadros: {
      total: cuadros.length,
      porSegundo: Math.round(1000 / promedio),
      medianaMs: pct(0.5),
      p95Ms: pct(0.95),
      peorMs: orden.length ? Math.round(orden[orden.length - 1]) : null,
      lentos: cuadros.filter((d) => d > 25).length,
      muyLentos: cuadros.filter((d) => d > 50).length,
    },
    cuadrosLargos: {
      medidos: observadores.length > 0 && PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame'),
      total: largos.length,
      peores: largos.sort((a, b) => b.duration - a.duration).slice(0, 5).map((e) => ({
        duracionMs: Math.round(e.duration),
        bloqueoMs: Math.round(e.blockingDuration || 0),
        scripts: (e.scripts || []).slice(0, 3).map((s) => ({ origen: corto(s.sourceURL), funcion: corto(s.sourceFunctionName, 60), invocador: corto(s.invoker, 80), duracionMs: Math.round(s.duration) })),
      })),
    },
    saltosDeDiseno: Math.round(saltos * 1000) / 1000,
    comoLeerlo: 'Lo esperable es que porSegundo iguale a la pantalla (60, 75, 120 o más, lo dice cuadrosSinMover) y casi no haya cuadros lentos. Un celular de gama baja es varias veces más lento: si aquí ya hay cuadros de más de 50 ms, allá se va a trabar. Los cuadros largos dicen qué script tiene la culpa.',
  };
})();
