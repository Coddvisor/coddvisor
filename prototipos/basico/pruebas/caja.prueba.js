// Pruebas de la Caja (caja.js). Persona B.

async function cerrarSiEstaAbierta(a) {
  if (await a.evaluar(() => !!C.turnoAbierto())) {
    const esperado = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
    await a.tocar('Cerrar la caja', '.cabeza');
    await a.llenar('#contado', (esperado / 100).toFixed(2));
    await a.tocar('Ver la cuenta');
    await a.tocar('Cerrar la caja', '.modal__pie');
  }
}

export default [
  {
    req: 'RF-CAJ-06', nombre: 'la caja abierta muestra lo cobrado arriba, «Vender» en ámbar y «Registrar gasto»',
    async correr(a) {
      await a.abrir('#caja');
      const t = await a.texto();
      a.incluye(t, 'Cobrado en esta caja');
      a.afirmar(await a.p.locator('.contenido .btn-1').count() === 1, 'Debe haber un solo botón ámbar.');
      a.incluye(await a.texto('.contenido .btn-1'), 'Vender');
      a.incluye(t, 'Registrar gasto');
    },
  },
  {
    req: 'RF-CAJ-02', nombre: 'se abre con su fondo y nunca hay dos abiertas',
    async correr(a) {
      await a.abrir('#caja');
      await cerrarSiEstaAbierta(a);
      a.incluye(await a.texto(), 'La caja está cerrada');
      await a.tocar('Abrir la caja');
      await a.llenar('#fondo', '100');
      await a.tocar('Abrir la caja', '.modal__pie');
      const abiertas = (await a.datos('turnos')).filter((t) => t.situacion === 'abierta');
      a.afirmar(abiertas.length === 1 && abiertas[0].fondo === 10000, 'Debía quedar una sola caja abierta con S/ 100.00.');
      a.incluye(await a.texto(), 'Debe haber en efectivo');
    },
  },
  {
    req: 'RF-CAJ-06', nombre: 'recién abierta, la cifra dice S/ 0.00 y explica cómo vender',
    async correr(a) {
      await a.abrir('#caja');
      await cerrarSiEstaAbierta(a);
      await a.tocar('Abrir la caja');
      await a.tocar('Abrir la caja', '.modal__pie');
      const t = await a.texto();
      a.incluye(t, 'S/ 0.00');
      a.incluye(t, 'Todavía no hay ventas');
    },
  },
  {
    req: 'RF-CAJ-03', nombre: 'una salida sin motivo no se guarda; con motivo resta de lo esperado',
    async correr(a) {
      await a.abrir('#caja');
      const antes = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      await a.tocar('Anotar salida');
      await a.llenar('#monto', '15');
      await a.tocar('Guardar', '.modal__pie');
      a.incluye(await a.texto('.modal'), 'sin motivo no se guarda');
      await a.tocar('Movilidad', '.modal');
      await a.tocar('Guardar', '.modal__pie');
      const despues = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      a.afirmar(antes - despues === 1500, `Debía restar S/ 15.00 y restó ${antes - despues} céntimos.`);
    },
  },
  {
    req: 'RF-CAJ-01', nombre: 'lo cobrado por Yape no suma al efectivo de la caja',
    async correr(a) {
      await a.abrir('#vender');
      const antes = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      await a.tocar('Venta por Yape');
      const despues = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      a.afirmar(antes === despues, 'Una venta por Yape cambió el efectivo esperado.');
    },
  },
  {
    req: 'RF-CAJ-04', nombre: 'dentro de la tolerancia cierra sin pedir explicación y anota la diferencia',
    async correr(a) {
      await a.abrir('#caja');
      const esperado = await a.evaluar(() => C.esperadoEnCaja(C.turnoAbierto().id).efectivo);
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', ((esperado - 30) / 100).toFixed(2));
      await a.tocar('Ver la cuenta');
      a.afirmar(!(await a.visible('#explicacion')), 'No debía pedir explicación por S/ 0.30.');
      await a.tocar('Cerrar la caja', '.modal__pie');
      const t = (await a.datos('turnos')).sort((x, y) => y.cerrado - x.cerrado)[0];
      a.afirmar(t.situacion === 'cerrada' && t.contado.efectivo === esperado - 30, 'Debía quedar cerrada con lo contado.');
    },
  },
  {
    req: 'RF-CAJ-04', nombre: 'fuera de la tolerancia pide qué pasó; cerrada no se vuelve a abrir',
    async correr(a) {
      await a.abrir('#caja');
      const id = await a.evaluar(() => C.turnoAbierto().id);
      const esperado = await a.evaluar((i) => C.esperadoEnCaja(i).efectivo, id);
      await a.tocar('Cerrar la caja', '.cabeza');
      await a.llenar('#contado', ((esperado - 2000) / 100).toFixed(2));
      await a.tocar('Ver la cuenta');
      a.incluye(await a.texto('.modal'), 'Faltan S/ 20.00');
      await a.tocar('Cerrar la caja', '.modal__pie');
      a.afirmar(await a.evaluar(() => !!C.turnoAbierto()), 'Cerró sin explicación.');
      await a.llenar('#explicacion', 'Pagué al gasfitero y no lo anoté');
      await a.tocar('Cerrar la caja', '.modal__pie');
      const t = await a.evaluar((i) => C.buscar('turnos', i), id);
      a.afirmar(t.situacion === 'cerrada' && t.explicacion, 'Debía cerrar con su explicación.');
      await a.p.locator(`a[data-turno="${id}"]`).click();
      a.noIncluye(await a.texto('.modal'), 'Abrir');
    },
  },
  {
    req: 'RF-CAJ-03', nombre: 'en el celular se anota una entrada y se ve en la lista',
    celular: true,
    async correr(a) {
      await a.abrir('#caja');
      await a.tocar('Anotar entrada');
      await a.llenar('#monto', '20');
      await a.tocar('Sencillo para el vuelto', '.modal');
      await a.tocar('Guardar', '.modal__pie');
      a.incluye(await a.texto(), '+S/ 20.00');
    },
  },
];
