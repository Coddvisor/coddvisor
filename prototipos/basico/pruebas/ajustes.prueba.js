// Pruebas de Ajustes (ajustes.js). Persona B.

/* Cierra la caja abierta de los datos de ejemplo sin pasar por la pantalla de la caja: la prueba es de Ajustes.
   Cierra con el reloj de la maqueta (C.ahora()) y cuadrada: en cada medio que cae en la caja, buscado por caeEn y
   nunca por su id, cuenta lo esperado (C.esperadoEnCaja), así que no hace falta explicar nada (RF-CAJ-04). Después
   hay que recargar la página. */
const cerrarLaCajaAbierta = (a) =>
  a.evaluar(() => {
    const d = JSON.parse(localStorage.getItem('coddvisor-basico-v1'));
    for (const t of d.turnos) {
      if (t.situacion !== 'abierta') continue;
      const esperado = C.esperadoEnCaja(t.id).esperadoPorMedio;
      const contado = {};
      for (const m of C.medios()) if (m.caeEn === 'caja') contado[m.id] = esperado[m.id] || 0;
      Object.assign(t, { situacion: 'cerrada', cerrado: C.ahora(), cerradoPor: C.persona(), contado });
    }
    localStorage.setItem('coddvisor-basico-v1', JSON.stringify(d));
  });

// Cierra la caja abierta y vuelve a Ajustes, con la página recargada
async function sinCajaAbierta(a) {
  await cerrarLaCajaAbierta(a);
  await a.p.reload();
  await a.ir('#ajustes');
}

// Vende de verdad con el Punto de venta, como pdv.prueba.js: una Gaseosa 500 ml de los datos de ejemplo, al justo.
async function venderUnaGaseosa(a) {
  const id = await a.evaluar(() => C.lista('productos').find((x) => x.nombre === 'Gaseosa 500 ml' && x.estado === 'activo').id);
  await a.llenar('#pdv-buscar', 'gaseosa 500');
  await a.tocar(`[data-producto="${id}"]`);
  await a.tocar('#pdv-cobrar');
  await a.tocar('#pdv-confirmar');
  await a.esperar(() => document.querySelector('#pdv-hecho'));
}

/* Prende o apaga la caja desde Ajustes: se toca el interruptor y el cambio se hace al momento, sin preguntar «¿Está
   seguro?», porque se puede deshacer (EX-11) */
async function tocarElInterruptor(a) {
  await a.p.locator('.interruptor').click();
  a.afirmar(!(await a.visible('.modal')), 'Prender o apagar la caja se deshace: no pregunta (EX-11).');
}

// Las filas de «llevar-caja» guardadas
const filasDeLaCaja = async (a) => (await a.datos('reglas')).filter((r) => r.regla === 'llevar-caja');

// Los medios de un caso armado a mano: Yape primero, Plin apagado y uno que el dueño agregó, que cae en un aplicativo
const MEDIOS_DEL_CASO = [
  { id: 'efectivo', nombre: 'Efectivo', caeEn: 'caja', orden: 2, por: 'p1', estado: 'activo' },
  { id: 'yape', nombre: 'Yape', caeEn: 'cuenta', orden: 1, por: 'p1', estado: 'activo' },
  { id: 'plin', nombre: 'Plin', caeEn: 'cuenta', orden: 3, por: 'p1', estado: 'inactivo' },
  { id: 'med-4', nombre: 'Tarjeta', caeEn: 'aplicativo', orden: 4, por: 'p1', estado: 'activo' },
];

export default [
  {
    req: 'RF-CAJ-07', nombre: 'con una caja abierta no se apaga',
    async correr(a) {
      await a.abrir('#ajustes');
      a.afirmar(await a.p.locator('[data-regla="llevar-caja"]').isDisabled(), 'El interruptor debía estar trabado.');
      a.incluye(await a.texto(), 'primero ciérrela');
      // Si el dueño lo toca igual, no se escribe nada y la caja sigue prendida
      const antes = (await filasDeLaCaja(a)).length;
      await a.p.locator('.interruptor').click();
      a.igual((await filasDeLaCaja(a)).length, antes, 'Tocar el interruptor trabado no debía escribir nada.');
      a.afirmar(await a.evaluar(() => C.regla('llevar-caja')) === true, 'La caja debía seguir prendida.');
    },
  },
  {
    req: 'RF-CAJ-07', nombre: 'cerrada y apagada: la Caja sale del menú y se vende sin abrir nada',
    async correr(a) {
      await a.abrir('#ajustes');
      await sinCajaAbierta(a);
      // Prendida y sin caja abierta: la Caja está en el menú y el Punto de venta pide abrirla
      a.incluye(await a.texto('.lateral__menu'), 'Caja');
      await a.ir('#vender');
      await a.ver('Abra la caja para vender');
      // Apagada: la Caja sale del menú y el Punto de venta vende de frente
      await a.ir('#ajustes');
      await tocarElInterruptor(a);
      a.noIncluye(await a.texto('.lateral__menu'), 'Caja');
      await a.ir('#vender');
      await a.noVer('Abra la caja para vender');
      const antes = (await a.datos('ventas')).map((v) => v.id);
      await venderUnaGaseosa(a);
      const nuevas = (await a.datos('ventas')).filter((v) => !antes.includes(v.id));
      a.afirmar(nuevas.length === 1, 'Debía quedar una venta nueva.');
      a.afirmar(nuevas[0].turno === null, 'La venta debía quedar sin turno.');
    },
  },
  {
    req: 'RF-REG-01', nombre: 'cada cambio es una fila nueva con su fecha, y rige la última',
    async correr(a) {
      await a.abrir('#ajustes');
      const antes = (await filasDeLaCaja(a)).length;
      await sinCajaAbierta(a);
      await tocarElInterruptor(a);
      a.afirmar(await a.evaluar(() => C.regla('llevar-caja')) === false, 'Debía regir la de recién: apagada.');
      // Quien usa el teclado sigue en el interruptor después del cambio
      a.afirmar(await a.evaluar(() => document.activeElement === document.querySelector('[data-regla="llevar-caja"]')), 'El foco debía quedar en el interruptor.');
      await tocarElInterruptor(a);
      const filas = await filasDeLaCaja(a);
      a.afirmar(filas.length === antes + 2, 'Debían quedar dos filas nuevas.');
      a.afirmar(await a.evaluar(() => C.regla('llevar-caja')) === true, 'Debía regir la última: prendida.');
      // Cada cambio rige desde ahora, en el reloj de la maqueta (C.ahora()), no en el de la computadora
      const ahora = await a.evaluar(() => C.ahora());
      a.afirmar(filas.slice(-2).every((r) => r.desde === ahora), 'Las dos filas nuevas debían regir desde C.ahora().');
    },
  },
  {
    req: 'RF-CAJ-07', nombre: 'apagarla se deshace: con «Deshacer» la caja vuelve a estar prendida, en una fila nueva',
    async correr(a) {
      await a.abrir('#ajustes');
      await sinCajaAbierta(a);
      const antes = (await filasDeLaCaja(a)).length;
      await tocarElInterruptor(a);
      a.noIncluye(await a.texto('.lateral__menu'), 'Caja');
      await a.tocar('Deshacer', '.aviso-flotante');
      a.afirmar(await a.evaluar(() => C.regla('llevar-caja')) === true, 'Con «Deshacer», la caja debía volver a estar prendida.');
      a.incluye(await a.texto('.lateral__menu'), 'Caja');
      // Nada se borra: deshacer es otro cambio, anotado en su fila
      a.igual((await filasDeLaCaja(a)).length, antes + 2, 'Apagar y deshacer debían dejar dos filas nuevas.');
    },
  },
  {
    req: 'RF-REG-01', nombre: 'sin cambios del dueño no se muestra la tabla de cambios',
    async correr(a) {
      // Los datos de ejemplo traen solo la fila de fábrica de la caja: no es un cambio del dueño
      await a.abrir('#ajustes');
      a.igual((await filasDeLaCaja(a)).length, 1, 'El caso parte con la fila de fábrica sola.');
      a.afirmar(!(await a.visible('[data-cambios]')), 'Sin cambios, la tabla de cambios no debía salir.');
    },
  },
  {
    req: 'RF-REG-01', nombre: 'la tabla de cambios dice lo mismo que rige: sin las filas inactivas ni las que rigen mañana',
    async correr(a) {
      await a.abrir('#ajustes');
      await a.evaluar(() => {
        const d = JSON.parse(localStorage.getItem('coddvisor-basico-v1'));
        const ahora = C.ahora();
        d.reglas.push(
          { id: 'r-prueba-1', regla: 'llevar-caja', valor: true, desde: ahora - 3000, por: C.persona(), estado: 'activo' },
          { id: 'r-prueba-2', regla: 'llevar-caja', valor: false, desde: ahora - 1000, por: C.persona(), estado: 'inactivo' },
          { id: 'r-prueba-3', regla: 'llevar-caja', valor: false, desde: ahora + 86400000, por: C.persona(), estado: 'activo' },
        );
        localStorage.setItem('coddvisor-basico-v1', JSON.stringify(d));
      });
      await a.p.reload();
      await a.ir('#ajustes');
      const t = await a.evaluar(() => ({
        rige: C.regla('llevar-caja'),
        filas: [...document.querySelectorAll('[data-cambios] tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim()),
      }));
      a.afirmar(t.rige === true, 'Rige la fila activa de hace un momento: prendida.');
      a.igual(t.filas.length, 2, 'La tabla lleva la fila de fábrica y la que rige, nada más.');
      a.incluye(t.filas[0], 'Prendida');
      a.noIncluye(t.filas.join(' '), 'Apagada');
    },
  },
  {
    req: 'RF-REG-01', nombre: 'los cambios de la caja se ven en una tabla, con la fecha en su columna',
    async correr(a) {
      await a.abrir('#ajustes');
      await sinCajaAbierta(a);
      await tocarElInterruptor(a);
      const t = await a.evaluar(() => {
        const tabla = document.querySelector('[data-cambios] table');
        if (!tabla) return null;
        const textos = (sel) => [...tabla.querySelectorAll(sel)].map((x) => x.innerText.replace(/\s+/g, ' ').trim());
        return { cabeza: textos('thead th'), primera: textos('tbody tr:first-child td'), filas: tabla.querySelectorAll('tbody tr').length, hora: C.hora(C.ahora()) };
      });
      a.afirmar(t, 'Los cambios de la caja debían ir en una tabla (EX-29).');
      a.igual(t.cabeza[0], 'Fecha', 'La fecha va en su columna, la primera.');
      a.igual(t.primera[0], `Hoy ${t.hora}`, 'El cambio de recién va primero, con su fecha y su hora (EX-19).');
      a.incluye(t.primera.join(' '), 'Apagada');
      a.afirmar(t.filas >= 2, 'Debía seguir a la vista el cambio de antes.');
      // La frase se lee bien: nunca «Desde el Hoy»
      const visto = await a.texto();
      a.noIncluye(visto, 'el Hoy');
      a.noIncluye(visto, 'el Ayer');
    },
  },
  {
    req: 'RF-CAJ-01', nombre: 'los medios de cobro se ven en su orden, con su ícono, dónde cae su dinero y si están prendidos',
    async correr(a) {
      await a.abrir('#ajustes', { datos: { medios: MEDIOS_DEL_CASO } });
      const filas = await a.evaluar((medios) => {
        /* El ícono de fábrica del destino del medio (D.iconosDeMedio, por caeEn: los medios del caso no traen uno
           propio), dibujado como lo dibuja la página, para comparar el mismo HTML */
        const caeEn = (id) => medios.find((m) => m.id === id).caeEn;
        const iconoDe = (id) => Object.assign(document.createElement('span'), { innerHTML: C.icono(D.iconosDeMedio[caeEn(id)]) }).innerHTML;
        return [...document.querySelectorAll('[data-medio]')].map((f) => ({
          id: f.dataset.medio,
          frase: f.querySelector('.fila__texto > span') ? f.querySelector('.fila__texto > span').textContent.replace(/\s+/g, ' ').trim() : '',
          icono: f.querySelector('.icono-mosaico') ? f.querySelector('.icono-mosaico').innerHTML === iconoDe(f.dataset.medio) : false,
          estado: f.querySelector('.insignia') ? f.querySelector('.insignia').textContent.trim() : '',
          conIcono: Boolean(f.querySelector('.insignia svg')),
        }));
      }, MEDIOS_DEL_CASO);
      a.igual(filas.map((f) => f.id), ['yape', 'efectivo', 'plin', 'med-4'], 'En el orden que eligió el dueño, también el apagado.');
      a.afirmar(filas.every((f) => f.icono), 'Cada medio lleva en mosaico el ícono de su destino: el billete en la caja, el celular en una cuenta o un aplicativo.');
      a.igual(filas.map((f) => f.estado), ['Prendido', 'Prendido', 'Apagado', 'Prendido'], 'Cada medio dice si está prendido.');
      a.afirmar(filas.every((f) => f.conIcono), 'El estado va con su ícono y su palabra (EX-18).');
      // Dónde cae su dinero, en la frase entera: con la caja prendida, si se cuenta al cerrarla o no suma a ella
      a.igual(filas.map((f) => f.frase), [
        'Cae en su cuenta: no suma a la caja.',
        'Cae en la caja: se cuenta al cerrarla.',
        'Cae en su cuenta: no suma a la caja.',
        'Cae en un aplicativo: no suma a la caja.',
      ], 'Cada medio dice dónde cae su dinero.');
      // Ajustes solo los muestra: abrirlo no cambia la colección
      const quedan = (await a.datos('medios')).map(({ id, orden, estado }) => ({ id, orden, estado }));
      a.igual(quedan, MEDIOS_DEL_CASO.map(({ id, orden, estado }) => ({ id, orden, estado })), 'Los medios quedan como estaban.');
    },
  },
  {
    req: 'RF-CAJ-04', nombre: 'con la caja prendida se ve la diferencia que se acepta al cerrar; apagada, no',
    async correr(a) {
      await a.abrir('#ajustes');
      const tolerancia = await a.evaluar(() => C.soles(C.regla('tolerancia-caja')));
      a.incluye(await a.texto('[data-regla-fila="tolerancia-caja"]'), tolerancia);
      // Apagada como lo haría el dueño: primero cierra la caja abierta (RF-CAJ-07)
      await sinCajaAbierta(a);
      await tocarElInterruptor(a);
      a.afirmar(!(await a.visible('[data-regla-fila="tolerancia-caja"]')), 'Con la caja apagada, la diferencia no se muestra.');
    },
  },
  {
    req: 'RF-CAJ-07', nombre: 'en el celular el interruptor de la caja se toca entero, a 48 de alto (EX-18)',
    celular: true,
    async correr(a) {
      await a.abrir('#ajustes');
      const caja = await a.evaluar(() => {
        const r = document.querySelector('.interruptor').getBoundingClientRect();
        return { alto: r.height, ancho: r.width };
      });
      a.afirmar(caja.alto >= 48, `El interruptor debía medir 48 de alto; mide ${caja.alto}.`);
      a.afirmar(caja.ancho >= 48, `El interruptor debía medir 48 de ancho o más; mide ${caja.ancho}.`);
    },
  },
];
