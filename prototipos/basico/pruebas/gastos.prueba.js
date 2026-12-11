// Pruebas de Gastos y compras (gastos.js). Persona B.

export default [
  {
    req: 'GASTOS (por escribir)', nombre: 'una compra en efectivo con dinero de la caja baja lo esperado',
    async correr(a) {
      await a.abrir('#gastos/nuevo');
      const antes = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      await a.llenar('#monto', '12.50');
      await a.p.click('[data-categoria="Mercadería"]');
      a.afirmar(await a.visible('[data-caja]'), 'Debía ofrecer «dinero de la caja».');
      await a.tocar('Guardar');
      const despues = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      a.afirmar(antes - despues === 1250, 'Debía restar S/ 12.50 de la caja.');
      a.afirmar((await a.evaluar(() => location.hash)) === '#caja', 'Debía volver a la caja.');
    },
  },
  {
    req: 'GASTOS (por escribir)', nombre: 'por Yape no ofrece la caja y queda sin turno',
    async correr(a) {
      await a.abrir('#gastos/nuevo');
      await a.tocar('Gasto del negocio');
      await a.llenar('#monto', '45');
      await a.tocar('Luz');
      await a.tocar('Yape');
      a.afirmar(!(await a.visible('[data-caja]')), 'No debía ofrecer la caja.');
      await a.tocar('Guardar');
      const g = (await a.datos('gastos')).sort((x, y) => y.fecha - x.fecha)[0];
      a.afirmar(g.tipo === 'gasto' && g.turno === null && g.monto === 4500, 'Debía guardar un gasto de S/ 45.00 sin turno.');
    },
  },
  {
    req: 'GASTOS (por escribir)', nombre: 'sin monto o sin categoría no se guarda',
    async correr(a) {
      await a.abrir('#gastos/nuevo');
      const antes = (await a.datos('gastos')).length;
      await a.tocar('Guardar');
      a.incluye(await a.texto(), 'Escriba cuánto pagó');
      await a.llenar('#monto', '10');
      await a.tocar('Guardar');
      a.incluye(await a.texto(), 'Elija de qué fue');
      a.afirmar((await a.datos('gastos')).length === antes, 'No debía guardar nada.');
    },
  },
  {
    req: 'GASTOS (por escribir)', nombre: 'anular pide motivo, no borra la fila y deja de contar',
    async correr(a) {
      await a.abrir('#gastos');
      const id = await a.evaluar(() => C.lista('gastos').find((g) => g.situacion === 'registrado' && !g.turno).id);
      await a.ir(`#gastos/${id}`);
      await a.tocar('Anular');
      await a.tocar('Anular', '.modal__pie');
      a.incluye(await a.texto('.modal'), 'Escriba por qué lo anula');
      await a.llenar('#motivo', 'Lo anoté dos veces');
      await a.tocar('Anular', '.modal__pie');
      const g = await a.evaluar((i) => C.buscar('gastos', i), id);
      a.afirmar(g && g.situacion === 'anulado' && g.anulado.motivo, 'Debía quedar anulado con su motivo.');
      a.incluye(await a.texto(), 'Se anuló');
    },
  },
  {
    req: 'GASTOS (por escribir)', nombre: 'lo que salió de una caja ya cerrada no se anula',
    async correr(a) {
      await a.abrir('#gastos');
      const id = await a.evaluar(() => C.lista('gastos').find((g) => g.turno && C.buscar('turnos', g.turno).situacion === 'cerrada').id);
      await a.ir(`#gastos/${id}`);
      a.afirmar(await a.p.locator('[data-accion="anular"]').count() === 0, 'No debía ofrecer anular.');
      a.incluye(await a.texto(), 'ya se cerró');
    },
  },
  {
    req: 'PLAN punto 2', nombre: 'ninguna pantalla de gastos habla de stock',
    async correr(a) {
      await a.abrir('#gastos');
      a.noIncluye((await a.texto()).toLowerCase(), 'stock');
      await a.ir('#gastos/nuevo');
      a.noIncluye((await a.texto()).toLowerCase(), 'stock');
    },
  },
];
