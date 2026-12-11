// Pruebas de Productos (productos.js). Persona B.

export default [
  {
    req: 'RF-CAT-02', nombre: 'se crea un producto y queda a la venta',
    async correr(a) {
      await a.abrir('#productos/nuevo');
      await a.llenar('#nombre', 'Mantequilla 200 g');
      await a.llenar('#precio', '6.50');
      await a.llenar('#costo', '5');
      a.incluye(await a.texto(), 'Gana S/ 1.50 por unidad');
      await a.llenar('#categoria', 'Lácteos');
      await a.tocar('Crear producto');
      const p = (await a.datos('productos')).find((x) => x.nombre === 'Mantequilla 200 g');
      a.afirmar(p && p.precio === 650 && p.costo === 500 && p.estado === 'activo', 'Debía guardarse con precio y costo en céntimos.');
      await a.ir('#productos');
      a.incluye(await a.texto(), 'Mantequilla 200 g');
    },
  },
  {
    req: 'RF-CAT-05', nombre: 'un código de barras repetido avisa antes de guardar',
    async correr(a) {
      await a.abrir('#productos/nuevo');
      await a.llenar('#nombre', 'Arroz otra marca');
      await a.llenar('#precio', '4');
      await a.llenar('#codigo', '7750000000011');
      await a.tocar('Crear producto');
      a.incluye(await a.texto(), 'ya lo tiene «Arroz extra 1 kg»');
      a.afirmar(!(await a.datos('productos')).some((x) => x.nombre === 'Arroz otra marca'), 'No debía guardarse.');
    },
  },
  {
    req: 'PLAN punto 4', nombre: 'desactivado deja de salir a la venta; eliminado no se borra',
    async correr(a) {
      await a.abrir('#productos/pro-2');
      await a.tocar('Poner en pausa');
      a.afirmar((await a.evaluar(() => C.buscar('productos', 'pro-2').estado)) === 'inactivo', 'Debía quedar inactivo.');
      await a.ir('#productos');
      a.noIncluye(await a.texto('.lista'), 'Azúcar rubia');
      await a.ir('#productos/pro-3');
      await a.tocar('Quitar de la lista');
      await a.tocar('Quitar', '.modal__pie');
      const p = await a.evaluar(() => C.buscar('productos', 'pro-3'));
      a.afirmar(p && p.estado === 'eliminado', 'La fila debía seguir, con estado eliminado.');
    },
  },
  {
    req: 'RF-CAT-03', nombre: 'una hoja con errores muestra sus filas y no guarda nada',
    async correr(a) {
      await a.abrir('#productos');
      const antes = (await a.datos('productos')).length;
      await a.tocar('Cargar desde Excel');
      await a.llenar('#hoja', 'Nombre\tPrecio\tCategoría\tCosto\tCódigo de barras\nVela\t1\tOtros\t\t\nFósforos\t\tOtros\t\t\nVinagre\tdos\tAbarrotes\t\t');
      await a.tocar('Revisar', '.modal__pie');
      const t = await a.texto('.modal');
      a.incluye(t, 'Fila 3: falta el precio');
      a.incluye(t, 'Fila 4: el precio «dos» no es un monto');
      a.afirmar((await a.datos('productos')).length === antes, 'No debía guardar nada.');
    },
  },
  {
    req: 'RF-CAT-03', nombre: 'la misma hoja subida dos veces no duplica',
    async correr(a) {
      await a.abrir('#productos');
      const hoja = 'Vela\t1\tOtros\nFósforos\t0.50\tOtros';
      for (let i = 0; i < 2; i++) {
        await a.tocar('Cargar desde Excel');
        await a.llenar('#hoja', hoja);
        await a.tocar('Revisar', '.modal__pie');
        await a.tocar('Guardar los productos', '.modal__pie');
      }
      const velas = (await a.datos('productos')).filter((x) => x.nombre === 'Vela');
      a.afirmar(velas.length === 1, `Debía haber una sola vela y hay ${velas.length}.`);
    },
  },
  {
    req: 'PLAN punto 2', nombre: 'ninguna pantalla de productos habla de stock',
    celular: true,
    async correr(a) {
      await a.abrir('#productos');
      a.noIncluye((await a.texto()).toLowerCase(), 'stock');
      await a.ir('#productos/pro-1');
      a.noIncluye((await a.texto()).toLowerCase(), 'stock');
    },
  },
];
