// Mide cada toque y cada tecla: desde que el navegador creó el evento hasta el
// cuadro pintado después de atenderlo (como INP, pero con todas las muestras).
window.__medidas = [];
window.__listo = null;
function alPintar(fn) {
  requestAnimationFrame(() => {
    const c = new MessageChannel();
    c.port1.onmessage = fn;
    c.port2.postMessage(0);
  });
}
for (const tipo of ["input", "click", "scroll"]) {
  window.addEventListener(tipo, (e) => {
    const t0 = e.timeStamp;
    const t = e.target;
    const que = tipo !== "click" ? tipo : t.closest?.(".fila") ? "fila" : t.dataset?.celda ? "celda" : "otro";
    alPintar(() => window.__medidas.push({ tipo: que, ms: performance.now() - t0 }));
  }, { capture: true, passive: true });
}
// Lista visible: la primera fila está en la página.
new MutationObserver((_, obs) => {
  if (document.querySelector(".fila")) {
    alPintar(() => { window.__listo = performance.now(); });
    obs.disconnect();
  }
}).observe(document.documentElement, { childList: true, subtree: true });
