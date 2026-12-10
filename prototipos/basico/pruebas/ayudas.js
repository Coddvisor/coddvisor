// Coddvisor, maqueta del Básico sin RUC: ayudas para las pruebas.
// Archivo común (PLAN.md, «El contrato»). Cada prueba recibe { p, ir, tocar,
// llenar, texto, afirmar, datos } y nombra el requerimiento que cumple.

export function ayudas(p) {
  const a = {
    p,
    /** Abre la maqueta con los datos de ejemplo de fábrica, en la ruta dada. */
    async abrir(ruta = '#vender') {
      await p.goto(`/prototipos/basico/index.html?limpio${ruta}`);
      await p.waitForSelector('.contenido > *');
      // Desde aquí, un cambio de pantalla no vuelve a limpiar los datos.
      await p.evaluate(() => history.replaceState(null, '', location.pathname + location.hash));
    },
    async ir(ruta) {
      await p.evaluate((r) => { location.hash = r; }, ruta);
      await p.waitForTimeout(50);
    },
    /** Toca el botón, el enlace o la ficha que muestra ese texto. */
    async tocar(texto, dentro = '') {
      const sel = `${dentro} :is(button, a, label.btn):visible`;
      await p.locator(sel, { hasText: texto }).first().click();
      await p.waitForTimeout(50);
    },
    async llenar(selector, valor) {
      await p.fill(selector, String(valor));
    },
    async texto(selector = '#app') {
      return (await p.locator(selector).first().innerText()).replace(/\s+/g, ' ');
    },
    async visible(selector) {
      return p.locator(selector).first().isVisible();
    },
    /** Los datos guardados, tal como los ve el núcleo. */
    async datos(col) {
      return p.evaluate((c) => C.lista(c, { todas: true }), col);
    },
    async evaluar(fn, arg) {
      return p.evaluate(fn, arg);
    },
    afirmar(condicion, mensaje) {
      if (!condicion) throw new Error(mensaje);
    },
    incluye(texto, parte) {
      if (!texto.includes(parte)) throw new Error(`Esperaba ver «${parte}» y no está.`);
    },
    noIncluye(texto, parte) {
      if (texto.includes(parte)) throw new Error(`No debía ver «${parte}».`);
    },
  };
  return a;
}
