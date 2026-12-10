// Pruebas de Ajustes (ajustes.js). Persona B.

export default [
  {
    req: 'RF-CAJ-07', nombre: 'con una caja abierta no se apaga',
    async correr(a) {
      await a.abrir('#ajustes');
      a.afirmar(await a.p.locator('[data-regla="llevar-caja"]').isDisabled(), 'El interruptor debía estar trabado.');
      a.incluye(await a.texto(), 'primero ciérrela');
    },
  },
  {
    req: 'RF-CAJ-07', nombre: 'cerrada y apagada: la Caja sale del menú y se vende sin abrir nada',
    async correr(a) {
      await a.abrir('#ajustes');
      await a.evaluar(() => {
        const t = C.turnoAbierto();
        // Cierre directo, sin pantalla: la prueba es de Ajustes.
        const d = JSON.parse(localStorage.getItem('coddvisor-basico-v1'));
        const x = d.turnos.find((y) => y.id === t.id);
        Object.assign(x, { situacion: 'cerrada', cerrado: Date.now(), contado: { efectivo: 0 } });
        localStorage.setItem('coddvisor-basico-v1', JSON.stringify(d));
      });
      await a.p.reload();
      await a.ir('#ajustes');
      await a.p.locator('.interruptor').click();
      await a.tocar('Apagar', '.modal__pie');
      a.noIncluye(await a.texto('.lateral__menu'), 'Caja');
      await a.ir('#vender');
      a.noIncluye(await a.texto(), 'primero abra la caja');
      await a.tocar('Venta en efectivo');
      const v = (await a.datos('ventas')).sort((x, y) => y.fecha - x.fecha)[0];
      a.afirmar(v.turno === null, 'La venta debía quedar sin turno.');
    },
  },
  {
    req: 'RF-REG-01', nombre: 'cada cambio es una fila nueva con su fecha, y rige la última',
    async correr(a) {
      await a.abrir('#ajustes');
      const antes = (await a.datos('reglas')).filter((r) => r.regla === 'llevar-caja').length;
      await a.evaluar(() => {
        const d = JSON.parse(localStorage.getItem('coddvisor-basico-v1'));
        for (const t of d.turnos) if (t.situacion === 'abierta') Object.assign(t, { situacion: 'cerrada', cerrado: Date.now(), contado: { efectivo: 0 } });
        localStorage.setItem('coddvisor-basico-v1', JSON.stringify(d));
      });
      await a.p.reload();
      await a.ir('#ajustes');
      await a.p.locator('.interruptor').click();
      await a.tocar('Apagar', '.modal__pie');
      await a.p.locator('.interruptor').click();
      await a.tocar('Prender', '.modal__pie');
      const filas = (await a.datos('reglas')).filter((r) => r.regla === 'llevar-caja');
      a.afirmar(filas.length === antes + 2, 'Debían quedar dos filas nuevas.');
      a.afirmar(await a.evaluar(() => C.regla('llevar-caja')) === true, 'Debía regir la última: prendida.');
    },
  },
];
