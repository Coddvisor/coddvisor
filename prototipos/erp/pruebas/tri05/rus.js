// Ayudas de la prueba «tri05»: arma una tienda del Nuevo RUS con las ventas y las compras que pide la escena.
// armar({ antes: [[mes, ventas, compras]], ventas: [[id, mes, dia, monto, anulada]], compras: [[id, mes, dia, monto, anulada]],
//         limites: [fila de D.limitesRegimen], persona }) parte de los datos de ejemplo («Empezar de cero»), deja al negocio
// en el Nuevo RUS desde 2025 y cambia solo lo que la escena nombra. Los meses van de 0 (enero) a 11 (diciembre) de 2026.
window.armar = (o) => {
  C.reiniciar();
  const D = window.MAQUETA, E = C.E, f = (m, d) => new Date(2026, m, d || 15, 11).getTime();
  const v0 = E.ventas.find((v) => !v.anulada), c0 = E.compras.find((c) => !c.anulada);
  D.antesDeLosEjemplos = (o.antes || []).map(([m, ventas, compras]) => ({ fecha: [2026, m, 1], ventas, compras }));
  if (o.limites) D.limitesRegimen = D.limitesRegimen.concat(o.limites);
  E.ventas = (o.ventas || []).map(([id, m, d, monto, anulada]) => Object.assign(C.copia(v0), {
    id, fecha: f(m, d), lineas: [{ p: 'polo-basico', v: 'M|negro', cant: 1, precio: monto, costo: 10 }],
    cobros: [{ medio: 'efectivo', monto, fecha: f(m, d) }], devoluciones: [], anulada: !!anulada }));
  E.compras = (o.compras || []).map(([id, m, d, monto, anulada]) => Object.assign(C.copia(c0), {
    id, fecha: f(m, d), vence: f(m, d), lineas: [{ p: 'polo-basico', cant: { 'M|negro': 1 }, costo: monto }],
    pagos: [{ medio: 'efectivo', monto, fecha: f(m, d) }], anulada: !!anulada, ingreso: 'hecho' }));
  E.negocioDatos.regimen = 'Nuevo RUS';
  E.situaciones = [{ regimen: 'Nuevo RUS', rige: new Date(2025, 0, 1).getTime(), anotado: new Date(2025, 0, 1).getTime(), quien: 'rq' }];
  E.avisosLeidos = {};
  E.sesion.persona = o.persona || 'rq';
  C.guardar(); C.resolver();
};
// Los avisos del régimen de ventas y compras (sin el de las sedes), como { id, titulo, texto }
window.avisosTope = () => C.avisosRegimen().filter((a) => !/^sedes-/.test(a.id)).map((a) => ({ id: a.id, titulo: a.titulo, texto: a.texto }));
// Diez meses, de enero a octubre, con las mismas ventas y compras cada uno
window.diezMeses = (ventas, compras) => [...Array(10).keys()].map((m) => [m, ventas, compras]);
