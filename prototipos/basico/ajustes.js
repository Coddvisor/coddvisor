/* Coddvisor, maqueta del Básico sin RUC: Ajustes (#ajustes). Persona B.
   Con el diseño de «Ajustes» de la maqueta del ERP: un grupo por tema, con su título, y en cada grupo una fila por
   ajuste, con su ícono en mosaico, su nombre, una explicación corta y, a la derecha, su interruptor o cómo está.
   - Su negocio: el nombre, el plan y el régimen. Solo se ven (PLAN.md, punto 1).
   - La caja: llevarla o no (RF-CAJ-07, RF-REG-01). Se prende o se apaga al tocar el interruptor, sin preguntar, y
     se ofrece «Deshacer» (EX-11). Cada cambio, también el que deshace, es una fila nueva en «reglas», que rige desde
     C.ahora(); lo anterior conserva lo suyo. Con una caja abierta no se apaga. La diferencia que se acepta al cerrar
     (RF-CAJ-04) solo se ve: cambiarla es para después.
   - Medios de cobro (RF-CAJ-01): cada uno en su orden, con su ícono, dónde cae su dinero y si está prendido. Hoy
     solo se ven: agregarlos, ordenarlos y prenderlos o apagarlos llega con el contrato nuevo de «medios».
   - Cambios de la caja: una tabla, con la fecha en su columna (EX-29, EX-19). Cuenta lo mismo que C.regla: las
     filas activas que ya rigen. Sale cuando el dueño cambió algo; la fila de fábrica sola no es un cambio.
   Escribe solo en «reglas». No lleva botón ámbar: aquí nada es la tarea de todos los días (EX-10). */

(function () {
  'use strict';

  // Los cambios de la caja que se ven: los últimos
  const CAMBIOS_A_LA_VISTA = 5;

  /* Dónde cae el dinero de un medio, en palabras del dueño, en frases enteras: con la caja prendida dice además si
     se cuenta al cerrarla. Las claves son los valores de «caeEn» del contrato (PLAN.md, la colección «medios»), nunca
     el id de un medio. */
  const DONDE_CAE = {
    caja: { conCaja: 'Cae en la caja: se cuenta al cerrarla.', sinCaja: 'Cae en la caja.' },
    cuenta: { conCaja: 'Cae en su cuenta: no suma a la caja.', sinCaja: 'Cae en su cuenta.' },
    aplicativo: { conCaja: 'Cae en un aplicativo: no suma a la caja.', sinCaja: 'Cae en un aplicativo.' },
  };

  // El nombre de una regla, el de datos.js (D.reglasDeFabrica), o el que se da si no trae uno
  const nombreDeRegla = (regla, siNo) => ((D.reglasDeFabrica || {})[regla] || {}).nombre || siNo;
  // El ícono de una fila del menú, para que la caja lleve el mismo en Ajustes (EX-22)
  const iconoDeFila = (ruta, siNo) => ((D.menu || []).find((m) => m.ruta === ruta) || {}).icono || siNo;

  // Un estado: su ícono y su palabra, nunca solo el color (EX-18)
  const insignia = (icono, palabra) => `<span class="insignia">${C.icono(icono)}${C.esc(palabra)}</span>`;

  /* Una fila de ajuste, como «fila-ajuste» del ERP: el ícono en mosaico (decorativo: el nombre dice qué es), el
     nombre, su explicación y, a la derecha, lo que se cambia o cómo está. titulo y texto llegan ya escapados. */
  function fila({ icono, titulo, texto, fin, marca, id, clase }) {
    return `<div class="fila ajustes__fila${clase ? ` ${clase}` : ''}"${marca || ''}>
      <span class="icono-mosaico">${C.icono(icono)}</span>
      <span class="fila__texto"><strong${id ? ` id="${id}-titulo"` : ''}>${titulo}</strong>${texto ? `<span${id ? ` id="${id}-texto"` : ''}>${texto}</span>` : ''}</span>
      ${fin ? `<span class="fila__fin">${fin}</span>` : ''}
    </div>`;
  }
  // Un grupo de ajustes: su título, sus filas en una tarjeta y, si hace falta, su nota
  function grupo(titulo, contenido, nota, marca) {
    return `<section class="seccion"${marca || ''}><h2>${C.esc(titulo)}</h2>${contenido}${nota ? `<p class="seccion__nota">${nota}</p>` : ''}</section>`;
  }

  // Todos los medios, también los apagados, en su orden: los que se ofrecen al cobrar y los que ya no
  function mediosEnOrden() {
    const todos = C.lista('medios').slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
    return todos.length ? todos : C.medios();
  }

  /* Los cambios de la caja, del más nuevo al más viejo; a igual fecha, el que se guardó después va primero. Cuenta
     lo mismo que C.regla: las filas activas que ya rigen, sin las inactivas ni las que rigen más adelante. */
  function cambiosDeLaCaja() {
    const ahora = C.ahora();
    return C.lista('reglas')
      .map((r, i) => ({ r, i }))
      .filter((x) => x.r.regla === 'llevar-caja' && (x.r.estado || 'activo') === 'activo' && (x.r.desde || 0) <= ahora)
      .sort((a, b) => (b.r.desde || 0) - (a.r.desde || 0) || b.i - a.i)
      .map((x) => x.r);
  }

  /* Prende o apaga la caja desde ahora, en el reloj de la maqueta: con Date.now() la fila quedaría en el futuro y no
     regiría (RF-REG-01). Con una caja abierta no se apaga (RF-CAJ-07), tampoco al deshacer. Después vuelve a dibujar
     y deja el foco en el interruptor, para quien usa el teclado. Devuelve si cambió. */
  function ponerLaCaja(valor) {
    if (!valor && C.turnoAbierto()) {
      C.avisar('Tiene una caja abierta. Para apagarla, primero ciérrela.', { icono: 'lock' });
      return false;
    }
    C.guardar('reglas', { regla: 'llevar-caja', valor, desde: C.ahora(), por: C.persona() });
    C.repintar();
    const interruptor = document.querySelector('[data-regla="llevar-caja"]');
    if (interruptor) interruptor.focus();
    return true;
  }

  C.ruta('#ajustes', {
    titulo: 'Ajustes',
    dibujar(el) {
      const n = C.negocio();
      const lleva = Boolean(C.regla('llevar-caja'));
      const traba = lleva && Boolean(C.turnoAbierto());
      const cambios = cambiosDeLaCaja();

      const negocio = `<div class="tarjeta tarjeta--plana"><div class="lista">
        ${fila({ icono: 'store', titulo: C.esc(n.nombre), texto: 'Así se llama su negocio.' })}
        ${fila({ icono: 'tag', titulo: `Plan ${C.esc(n.planNombre)}`, texto: 'El plan de su cuenta.' })}
        ${fila({
          icono: 'landmark',
          titulo: `${C.esc(n.regimenNombre)} ${C.propuesta('Un solo plan Básico; el régimen del negocio prende o apaga lo que corresponde (PLAN.md, punto 1).')}`,
          texto: 'Su régimen decide qué partes del sistema ve, sin cambiar de plan.',
        })}
      </div></div>`;

      // El interruptor: el estado va con su ícono y su palabra al lado; su nombre y su explicación son los de la fila
      const interruptor = `<label class="interruptor">${lleva ? insignia('circle-check', 'Prendida') : insignia('ban', 'Apagada')}
        <input type="checkbox" role="switch" data-regla="llevar-caja"${lleva ? ' checked' : ''}${traba ? ' disabled' : ''} aria-labelledby="aj-caja-titulo" aria-describedby="aj-caja-texto${traba ? ' aj-caja-traba' : ''}"></label>`;
      const caja = `<div class="tarjeta tarjeta--plana"><div class="lista">
        ${fila({
          icono: iconoDeFila('#caja', 'wallet'), titulo: C.esc(nombreDeRegla('llevar-caja', 'Llevar la caja')), id: 'aj-caja', clase: 'ajustes__fila--apilada',
          texto: 'Prendida, usted abre la caja con su fondo y, al cerrarla, ve si cuadra. Apagada, vende sin abrir nada y ve lo cobrado en Reportes.',
          fin: interruptor,
        })}
        ${traba ? `<div class="ajustes__traba"><div class="aviso" id="aj-caja-traba">${C.icono('lock')}<div><p>Tiene una caja abierta. Para apagarla, primero ciérrela.</p><a class="enlace-suelto" href="#caja">Ir a la caja</a></div></div></div>` : ''}
        ${lleva ? fila({
          icono: 'equal', titulo: C.esc(nombreDeRegla('tolerancia-caja', 'Diferencia que se acepta al cerrar la caja')), marca: ' data-regla-fila="tolerancia-caja"', clase: 'ajustes__fila--apilada',
          texto: 'Si lo contado no cuadra por hasta este monto, la caja cierra sin pedirle explicación.',
          fin: `<span class="monto">${C.soles(C.regla('tolerancia-caja'))}</span>`,
        }) : ''}
      </div></div>`;

      // Los medios: una fila por medio, no una tabla. Cada uno dice dónde cae su dinero y si sale al cobrar
      const medios = `<div class="tarjeta tarjeta--plana"><div class="lista">${mediosEnOrden().map((m) => {
        const prendido = (m.estado || 'activo') === 'activo';
        const donde = DONDE_CAE[m.caeEn];
        return fila({
          icono: C.iconoDelMedio(m.id), titulo: C.esc(m.nombre), marca: ` data-medio="${C.esc(m.id)}"`, clase: prendido ? '' : 'fila--apagada',
          texto: donde ? (lleva ? donde.conCaja : donde.sinCaja) : '',
          fin: prendido ? insignia('circle-check', 'Prendido') : insignia('ban', 'Apagado'),
        });
      }).join('')}</div></div>`;

      /* Los cambios de la caja: una tabla, con la fecha en su columna y la hora debajo, en la misma celda, como en el
         Historial de ventas (EX-29, EX-19); del más nuevo al más viejo */
      const vistos = cambios.slice(0, CAMBIOS_A_LA_VISTA);
      const tabla = C.tabla(
        ['Fecha', 'La caja'],
        vistos.map((r) => [
          `<span class="doble">${C.esc(C.fecha(r.desde))}<span>${C.esc(C.hora(r.desde))}</span></span>`,
          r.valor ? insignia('circle-check', 'Prendida') : insignia('ban', 'Apagada'),
        ]),
        null,
        { etiqueta: 'Cambios de la caja' },
      );
      const notaCambios = `Cada cambio rige desde ese momento: lo de antes queda como estaba.${cambios.length > vistos.length ? ` Se ven los ${vistos.length} últimos.` : ''}`;

      el.innerHTML = `<div class="pagina pagina--angosta ajustes">
        <div class="cabeza"><div class="cabeza__titulo"><h1>${C.esc(C.nombreDe('#ajustes') || 'Ajustes')}</h1><span class="cabeza__sub">Cómo trabaja ${C.esc(n.nombre)}. Cada cambio de la caja queda anotado con su fecha.</span></div></div>
        ${grupo('Su negocio', negocio)}
        ${grupo('La caja', caja)}
        ${grupo('Medios de cobro', medios, 'Al cobrar salen los prendidos, en este orden.', ' data-medios')}
        ${cambios.length > 1 ? grupo('Cambios de la caja', tabla, notaCambios, ' data-cambios') : ''}
      </div>`;

      // Se puede deshacer, así que no pregunta: se hace y se ofrece «Deshacer» (EX-11)
      el.querySelector('[data-regla="llevar-caja"]').onchange = (e) => {
        const valor = e.target.checked;
        if (!ponerLaCaja(valor)) {
          e.target.checked = !valor;
          return;
        }
        C.avisar(valor ? 'La caja está prendida. Antes de vender, ábrala con su fondo.' : 'La caja está apagada. Ya no sale en el menú.', {
          icono: valor ? 'circle-check' : 'ban',
          deshacer: () => {
            if (ponerLaCaja(!valor)) C.avisar('La caja quedó como estaba.');
          },
        });
      };
    },
  });
})();
