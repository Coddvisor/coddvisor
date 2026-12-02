// Lee lo que grabó grabar-iniciar.js, quita las escuchas y deja la página como
// estaba. Se pasa entero a la herramienta de JavaScript del navegador.
(() => {
  const g = window.__grabacionCoddvisor;
  if (!g?.activa) return { estado: 'no hay grabación', siguiente: 'Corra grabar-iniciar.js antes de la acción.' };
  for (const f of g.limpiar) { try { f(); } catch {} }
  g.activa = false;
  const ordenar = (mapa, campo) => [...mapa].sort((a, b) => b[1][campo] - a[1][campo]);
  const resultado = {
    duracionMs: Math.round(performance.now() - g.inicio),
    eventosDelNavegador: g.eventos,
    animaciones: [...g.animaciones.values()].sort((a, b) => a.apareceMs - b.apareceMs),
    movidasPorJavaScript: ordenar(g.estilosPorJs, 'cambios').slice(0, 60).map(([elemento, d]) => ({ elemento, cambiosDeEstilo: d.cambios, propiedades: [...d.propiedades] })),
    clasesQueSeAgregan: ordenar(g.clasesQueCambian, 'veces').slice(0, 60).map(([elemento, d]) => ({ elemento, veces: d.veces, clases: [...d.clases] })),
    comoLeerlo: 'apareceMs y ultimaVezMs dicen cuándo se vio cada animación desde que empezó la grabación: si ya estaba en 0 y sigue hasta el final, corre sola (en bucle o atada al scroll); si aparece a mitad, la disparó la acción. Muchos cambios de estilo en el mismo elemento son una librería que anima cuadro a cuadro (por ejemplo GSAP o un scroll suave). Una clase que se agrega al aparecer en pantalla suele disparar una transición CSS.',
  };
  delete window.__grabacionCoddvisor;
  return resultado;
})();
