/* Coddvisor, maqueta del Básico sin RUC: la Caja (#caja). Persona B.
   Abrirla con su fondo (RF-CAJ-02), anotar entradas y salidas con su motivo
   (RF-CAJ-03), cerrarla contando y viendo lo esperado (RF-CAJ-04) y la pantalla
   de la caja abierta (RF-CAJ-06): arriba, lo cobrado en esta caja; debajo,
   «Vender», lo de cada medio en Cómo le pagaron (EX-23) y La cuenta de la caja,
   que termina en lo que debe haber (EX-29). Las cajas anteriores tienen su
   pantalla, #caja/anteriores, y #caja/anteriores/<turno> abre el cierre de una.
   (Cambio del 11-dic-2026, a pedido de la persona: antes, siete bloques que
   repetían lo mismo.) Con la caja apagada (RF-CAJ-07) esta pantalla no existe: la esconde
   el núcleo. Escribe en «turnos» y «movimientos». Ningún medio está escrito
   aquí: lo que cae en la caja se pregunta por caeEn (RF-CAJ-01). */

(function () {
  'use strict';

  // ---------- Lo que se cuenta ----------

  const enCaja = (id) => C.medio(id).caeEn === 'caja';
  const porOrden = (a, b) => (C.medio(a).orden || 0) - (C.medio(b).orden || 0);
  const suma = (lista) => lista.reduce((s, x) => s + (x || 0), 0);
  // Los medios de un turno: los prendidos y los que cobraron en él, aunque después se hayan apagado (RF-CAJ-01)
  const mediosDe = (e) => Object.keys(e.cobrado).sort(porOrden);
  // Los que caen en la caja, que se cuentan al cerrar (el primero guarda el fondo), y los que no
  const deCaja = (e) => Object.keys(e.esperadoPorMedio).filter(enCaja).sort(porOrden);
  const deCuenta = (e) => mediosDe(e).filter((id) => !enCaja(id));
  // Lo que debe haber en un turno. Hoy se vuelve a calcular con los medios de hoy: Propuesta, que el turno lo guarde
  // al cerrarse (PLAN.md, «Lo que queda por decidir»)
  const cuentaDe = (t) => C.esperadoEnCaja(t.id);
  const cobradoTotal = (e) => suma(Object.values(e.cobrado));
  const contadoEnCaja = (t) => suma(Object.keys(t.contado || {}).filter(enCaja).map((id) => t.contado[id]));
  // La tolerancia que regía en ese momento (RF-CAJ-04): una caja vieja no se juzga con la regla de hoy
  const toleranciaDe = (cuando) => C.regla('tolerancia-caja', cuando);
  // Cuántas ventas sin anular usó cada medio en el turno (EX-23)
  function ventasPorMedio(turnoId) {
    const n = {};
    for (const v of C.ventasDelTurno(turnoId)) {
      if (C.reversoDe(v.id)) continue;
      for (const id of new Set((v.cobros || []).filter((c) => c.monto > 0).map((c) => c.medio))) n[id] = (n[id] || 0) + 1;
    }
    return n;
  }
  /* Las ventas del turno cobradas en un medio que cae en la caja: la fila de las ventas de La cuenta de la caja. De
     una sola vuelta salen cuántas son, cuántas se anularon en esta misma caja, cuánto entró por ellas, en qué medios
     y la hora de la última: así la fila cuenta y suma las mismas ventas que explica. Cuenta también las anuladas,
     como C.esperadoEnCaja: lo que se devolvió va en su propia fila. Solo las activas, como el pie. (Revisión
     independiente del 11-dic-2026, parte 3, M2: antes contaba unas ventas y sumaba otras.) */
  function ventasEnCaja(turnoId) {
    const r = { n: 0, anuladas: 0, monto: 0, medios: new Set(), ultima: null };
    for (const v of C.ventasDelTurno(turnoId)) {
      if ((v.estado || 'activo') !== 'activo' || (v.situacion && v.situacion !== 'cobrada')) continue;
      const deCaja = (v.cobros || []).filter((c) => enCaja(c.medio));
      if (!deCaja.some((c) => c.monto > 0)) continue;
      r.n += 1;
      r.monto += suma(deCaja.map((c) => c.monto));
      for (const c of deCaja) if (c.monto > 0) r.medios.add(c.medio);
      if ((C.reversoDe(v.id) || {}).turno === turnoId) r.anuladas += 1;
      if (r.ultima === null || v.fecha > r.ultima) r.ultima = v.fecha;
    }
    return r;
  }

  // ---------- Textos ----------

  const plural = (n, uno, varios) => `${C.numero(n)} ${n === 1 ? uno : varios}`;
  // Lo mismo, sin que el número quede solo al final de un renglón («1 anulada» no se parte)
  const pluralJunto = (n, uno, varios) => `${C.numero(n)}\u00a0${n === 1 ? uno : varios}`;
  const enLista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : xs[0] || '');
  const soles = (c) => C.esc(C.soles(c));
  // Una fecha dentro de una frase: «hoy», «ayer» o «el 08/12/2026»
  function cuando(ms) {
    const f = C.fecha(ms);
    return /\d/.test(f) ? `el ${f}` : f.toLowerCase();
  }
  // El punto final de una frase, sin duplicar el de «p. m.»
  const conPunto = (t) => (/\.$/.test(t) ? t : `${t}.`);
  // Un monto para escribirlo en un campo: el número que escribe el formateador del país, sin el símbolo
  const enCampo = (c) => C.soles(c).replace(/^[^\d]+/, '');

  /* Cómo cuadró, con su ícono y su palabra, nunca solo con el color (EX-18). Cuadrar, en el color de bien. Una
     diferencia que la tolerancia acepta, en el color del texto: se acepta y queda anotada. La que pasa de ella, en
     el de error. pasado: en una caja ya cerrada («Faltaron»). */
  function cuadre(dif, tolerancia, pasado) {
    if (dif === 0) return `<span class="insignia insignia--bien">${C.icono('circle-check')}${pasado ? 'Cuadró' : 'Cuadra'}</span>`;
    const fuera = Math.abs(dif) > tolerancia;
    const palabra = dif > 0 ? (pasado ? 'Sobraron' : 'Sobran') : pasado ? 'Faltaron' : 'Faltan';
    return `<span class="insignia${fuera ? ' insignia--mal' : ''}">${C.icono(fuera ? 'alert' : 'info')}${palabra} ${soles(Math.abs(dif))}</span>`;
  }

  // Un monto de ejemplo dentro de una frase, como lo escribe el país: «100 o 100.50» (EX-19)
  const ejemplo = (entero, conDecimales) => `${C.numero(entero / 100)} o ${enCampo(conDecimales)}`;

  // El error de un campo, debajo de él; limpiar() los quita antes de volver a revisar
  function error(campo, texto) {
    const c = campo.closest('.campo');
    const e = c.querySelector('.campo__error');
    e.textContent = texto;
    e.hidden = false;
    c.classList.add('campo--mal');
    campo.setAttribute('aria-invalid', 'true');
    campo.focus();
  }
  function limpiar(raiz) {
    raiz.querySelectorAll('.campo--mal').forEach((c) => c.classList.remove('campo--mal'));
    raiz.querySelectorAll('.campo__error').forEach((e) => (e.hidden = true));
    raiz.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
  }

  // ---------- Las ventanas ----------

  /* Cuántas veces cambiaron los datos, aquí o en otra pestaña (C.alCambiar, al final). Con una ventana abierta, la
     Caja no se vuelve a dibujar: lo que guarda otra pestaña lo lee la base, que tampoco dibuja si hay una ventana o
     un campo a medio llenar, y lo escrito no se pierde (EX-12). Al cerrar la ventana, si algo cambió mientras estaba
     abierta (lo que guardó ella o lo que guardó otra pestaña), la pantalla se dibuja de nuevo. (Revisión
     independiente del 11-dic-2026, parte 3, M1: antes la Caja se volvía a dibujar con cada cambio, también con la
     ventana del cierre abierta, y se perdía lo contado.) */
  let cambios = 0;
  // C.modal, con eso. visto: desde qué cambio mira, para la segunda ventana de un mismo paso (contar y ver la cuenta).
  function ventana(opciones, visto = cambios) {
    const m = C.modal(opciones);
    const cerrarla = m.cerrar;
    m.cerrar = () => {
      cerrarla();
      // C.alCambiar avisa en una microtarea: esta va después de la de lo que se acaba de guardar
      queueMicrotask(() => {
        if (cambios === visto || document.querySelector('#capas .modal-fondo') || !C.rutaActual().startsWith(RUTA)) return;
        C.repintar();
      });
    };
    m.visto = visto;
    return m;
  }

  // ---------- Abrir ----------

  function abrir() {
    const ultima = C.lista('turnos').filter((t) => t.situacion === 'cerrada').sort((a, b) => b.cerrado - a.cerrado)[0];
    // Se sugiere el fondo de la última caja. Sin ninguna, el campo empieza vacío: el programa no inventa un monto
    // (Propuesta: un fondo de fábrica como regla del negocio, en Ajustes)
    ventana({
      titulo: 'Abrir la caja',
      cuerpo: `<div class="campo campo--monto">
          <label for="fondo">¿Con cuánto efectivo empieza?</label>
          <input id="fondo" inputmode="decimal" value="${ultima ? C.esc(enCampo(ultima.fondo)) : ''}" placeholder="${C.esc(enCampo(0))}" autocomplete="off">
          <span class="campo__ayuda">Es el sencillo para dar vuelto.${ultima ? ` La última vez empezó con ${soles(ultima.fondo)}.` : ''}</span>
          <span class="campo__error" hidden></span>
        </div>`,
      acciones: [
        { texto: 'Volver', clase: 'btn-2', alTocar: (m) => m.cerrar() },
        {
          texto: 'Abrir la caja', clase: 'btn-1', alTocar(m) {
            limpiar(m.el);
            const campo = m.el.querySelector('#fondo');
            const fondo = C.aCentimos(campo.value);
            if (fondo === null) return error(campo, `Escriba con cuánto empieza, por ejemplo ${ejemplo(10000, 10050)}.`);
            if (C.turnoAbierto()) return error(campo, 'Ya hay una caja abierta.'); // RF-CAJ-02: nunca dos
            try {
              C.guardar('turnos', { abierto: C.ahora(), fondo, por: C.persona(), cerrado: null, cerradoPor: null, contado: null, situacion: 'abierta', explicacion: null });
            } catch (e) {
              console.error(e);
              return error(campo, 'No se pudo abrir la caja. Vuelva a intentarlo.');
            }
            m.cerrar();
            C.avisar(`Caja abierta con ${C.soles(fondo)}`);
          },
        },
      ],
    });
  }

  // ---------- Entradas y salidas ----------

  // Una entrada o una salida mueve el fondo: cae en el primer medio de la caja, como el fondo (C.esperadoEnCaja)
  const medioDelFondo = () => (C.medios().find((m) => m.caeEn === 'caja') || {}).id;

  function anotar(tipo) {
    const motivos = D.motivosCaja[tipo] || [];
    const nombreGastos = C.nombreDe('#gastos');
    ventana({
      titulo: tipo === 'entrada' ? 'Anotar una entrada' : 'Anotar una salida',
      cuerpo: `<p class="texto-suave">${tipo === 'entrada' ? 'Dinero que pone en la caja y que no es una venta.' : `Dinero que saca de la caja y que no es un gasto del negocio. Para pagar una compra o un gasto, use «Registrar gasto»${nombreGastos ? ` en ${C.esc(nombreGastos)}` : ''}.`}</p>
        <div class="campo campo--monto"><label for="monto">Monto</label><input id="monto" inputmode="decimal" placeholder="${C.esc(enCampo(0))}" autocomplete="off"><span class="campo__error" hidden></span></div>
        <div class="campo"><label for="motivo">Motivo</label>
          <div class="fichas">${motivos.map((x) => `<button type="button" class="ficha" data-motivo="${C.esc(x)}" aria-pressed="false">${C.esc(x)}</button>`).join('')}</div>
          <input id="motivo" placeholder="Escriba el motivo" autocomplete="off">
          <span class="campo__error" hidden></span>
        </div>`,
      alAbrir(el) {
        el.querySelectorAll('[data-motivo]').forEach((b) => (b.onclick = () => {
          el.querySelectorAll('[data-motivo]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          const campo = el.querySelector('#motivo');
          campo.value = b.dataset.motivo === 'Otro' ? '' : b.dataset.motivo;
          campo.focus();
        }));
      },
      acciones: [
        { texto: 'Volver', clase: 'btn-2', alTocar: (m) => m.cerrar() },
        {
          texto: 'Guardar', clase: 'btn-1', alTocar(m) {
            limpiar(m.el);
            const turno = C.turnoAbierto();
            const campoMonto = m.el.querySelector('#monto');
            const campoMotivo = m.el.querySelector('#motivo');
            const monto = C.aCentimos(campoMonto.value);
            const motivo = campoMotivo.value.trim();
            if (!turno) return error(campoMonto, 'La caja ya se cerró. Ábrala para anotar.');
            if (!monto) return error(campoMonto, `Escriba el monto, por ejemplo ${ejemplo(2000, 2050)}.`);
            if (!motivo) return error(campoMotivo, 'Escriba el motivo: sin motivo no se guarda.'); // RF-CAJ-03
            /* Una salida sale del medio del fondo. Con otro medio en la caja (unos vales), el aviso dice de cuál: «en
               la caja» chocaba con el pie, que suma los dos (revisión independiente del 11-dic-2026, parte 3, B1) */
            const e = C.esperadoEnCaja(turno.id);
            const hay = e.esperadoPorMedio[medioDelFondo()] || 0;
            const donde = deCaja(e).length > 1 ? `En ${C.medio(medioDelFondo()).nombre}` : 'En la caja';
            if (tipo === 'salida' && monto > hay) return error(campoMonto, `${donde} debería haber ${C.soles(hay)}: no alcanza para sacar ${C.soles(monto)}.`);
            try {
              C.guardar('movimientos', { turno: turno.id, fecha: C.ahora(), tipo, monto, motivo });
            } catch (e) {
              console.error(e);
              return error(campoMonto, 'No se pudo anotar. Vuelva a intentarlo.');
            }
            m.cerrar();
            C.avisar(tipo === 'entrada' ? `Entrada de ${C.soles(monto)} anotada` : `Salida de ${C.soles(monto)} anotada`);
          },
        },
      ],
    });
  }

  // ---------- Cerrar ----------

  // Lo cobrado por los medios que no caen en la caja: se muestra aparte, para revisar que llegó a la cuenta. Solo lo
  // cobrado en esta caja, que nunca es negativo (C.esperadoEnCaja; revisión independiente del 11-dic-2026, parte 3, A1)
  function enOtrosMedios(e) {
    const ids = deCuenta(e).filter((id) => e.cobrado[id] > 0);
    if (!ids.length) return '';
    return `<div class="campo"><span class="campo__etiqueta">Cobrado por otros medios. No está en la caja: revise que llegó a su cuenta.</span>
      <div class="desglose">${ids.map((id) => `<div class="desglose__fila"><span class="con-icono">${C.icono(C.iconoDelMedio(id))}${C.esc(C.medio(id).nombre)}</span><span class="monto">${soles(e.cobrado[id])}</span></div>`).join('')}</div></div>`;
  }

  /* Lo contado mientras se cierra una caja: si la ventana se cierra sin querer (un toque fuera de ella, Escape), al
     volver a abrirla sigue escrito. Se olvida al cerrar la caja. (Revisión independiente del 11-dic-2026, parte 3,
     B11, EX-12; Propuesta, en PLAN.md, «Lo que queda por decidir».) */
  let borrador = { turno: null, valores: {} };

  /* Cerrar la caja, en dos ventanas: contar y ver la cuenta, cada una con las acciones de C.modal. Lo que debe haber
     se ve desde la primera: en el Básico hay una sola persona, la dueña, y RF-CAJ-04 deja contar sin verlo solo al
     cajero que no es encargado; además, «Debe haber en la caja» ya está al pie de La cuenta de la caja. La segunda
     ventana queda porque cerrar no se deshace: muestra la diferencia, pide qué pasó si pasa de la tolerancia y deja
     contar de nuevo. (Revisión independiente del 11-dic-2026, parte 3, M7: antes, una Propuesta prometía contar
     primero sin ver lo esperado, y lo esperado ya estaba a la vista. B10: antes, el pie de la ventana se armaba a
     mano.) visto: desde qué cambio de los datos mira (ventana). */
  function cerrar(visto) {
    const turno = C.turnoAbierto();
    if (!turno) return;
    if (borrador.turno !== turno.id) borrador = { turno: turno.id, valores: {} };
    const e = C.esperadoEnCaja(turno.id);
    // Se cuenta cada medio que cae en la caja; el primero guarda el fondo y se llama «contado» (RF-CAJ-01)
    const contar = deCaja(e);
    const uno = contar.length === 1;
    const idDe = (id, i) => (i ? `contar-${id}` : 'contado');
    const ayuda = (id, i) => {
      if (uno) return 'Cuente billetes y monedas, también el fondo con el que abrió.';
      return `Debe haber ${soles(e.esperadoPorMedio[id] || 0)}.${i ? '' : ' Cuente también el fondo con el que abrió.'}`;
    };
    ventana({
      titulo: 'Cerrar la caja',
      cuerpo: `<div class="desglose"><div class="desglose__fila desglose__fila--total"><span>Debe haber en la caja</span><span class="monto">${soles(e.efectivo)}</span></div></div>
        ${contar.map((id, i) => `<div class="campo campo--monto">
          <label for="${C.esc(idDe(id, i))}">${uno ? 'Cuente lo que hay en la caja. ¿Cuánto es?' : `${C.esc(C.medio(id).nombre)}: ¿cuánto contó?`}</label>
          <input id="${C.esc(idDe(id, i))}" data-contar="${C.esc(id)}" inputmode="decimal" placeholder="${C.esc(enCampo(0))}" value="${C.esc(borrador.valores[id] || '')}" autocomplete="off">
          <span class="campo__ayuda">${ayuda(id, i)}</span>
          <span class="campo__error" hidden></span>
        </div>`).join('')}`,
      alAbrir(el) {
        el.querySelectorAll('[data-contar]').forEach((campo) => campo.addEventListener('input', () => {
          borrador.valores[campo.dataset.contar] = campo.value;
        }));
      },
      acciones: [
        { texto: 'Volver', clase: 'btn-2', alTocar: (m) => m.cerrar() },
        {
          texto: 'Ver la cuenta', clase: 'btn-1', alTocar(m) {
            limpiar(m.el);
            const contado = {};
            for (const campo of m.el.querySelectorAll('[data-contar]')) {
              const c = C.aCentimos(campo.value);
              if (c === null) return error(campo, `Escriba cuánto contó, por ejemplo ${enCampo(24550)}. Si no hay nada, escriba ${C.numero(0)}.`);
              contado[campo.dataset.contar] = c;
            }
            m.cerrar();
            laCuenta(turno, contar, contado, m.visto);
          },
        },
      ],
    }, visto);
  }

  // La segunda ventana del cierre: lo que debía haber, lo contado y la diferencia, con lo de ahora (otra pestaña pudo
  // vender mientras se contaba)
  function laCuenta(turno, contar, contado, visto) {
    const e = C.esperadoEnCaja(turno.id);
    const uno = contar.length === 1;
    const tolerancia = toleranciaDe(C.ahora());
    const total = suma(Object.values(contado));
    const dif = total - e.efectivo;
    const fuera = Math.abs(dif) > tolerancia;
    ventana({
      titulo: 'Cerrar la caja',
      cuerpo: `<div class="desglose">
          <div class="desglose__fila"><span>Debía haber en la caja</span><span class="monto">${soles(e.efectivo)}</span></div>
          ${uno ? '' : contar.map((id) => `<div class="desglose__fila"><span>${C.esc(C.medio(id).nombre)}: contó</span><span class="monto">${soles(contado[id])}</span></div>`).join('')}
          <div class="desglose__fila"><span>Usted contó</span><span class="monto">${soles(total)}</span></div>
          <div class="desglose__fila desglose__fila--total"><span>Diferencia</span>${cuadre(dif, tolerancia)}</div>
        </div>
        ${dif !== 0 && !fuera ? `<div class="aviso">${C.icono('info')}<span>La diferencia es de ${soles(tolerancia)} o menos: se acepta y queda anotada.</span></div>` : ''}
        ${fuera ? `<div class="campo"><label for="explicacion">La diferencia pasa de ${soles(tolerancia)}. ¿Qué pasó?</label><input id="explicacion" placeholder="Por ejemplo, di vuelto de más" autocomplete="off"><span class="campo__error" hidden></span></div>` : ''}
        ${enOtrosMedios(e)}`,
      acciones: [
        { texto: 'Contar de nuevo', clase: 'btn-2', alTocar(m) { m.cerrar(); cerrar(m.visto); } },
        {
          texto: 'Cerrar la caja', clase: 'btn-1', alTocar(m) {
            const campo = fuera ? m.el.querySelector('#explicacion') : null;
            const exp = campo ? campo.value.trim() : null;
            if (fuera && !exp) return error(campo, 'Escriba qué pasó para cerrar con esta diferencia.');
            // Lo contado, por medio: lo de la caja como se contó; lo de los otros medios, lo cobrado en esta caja
            const cuenta = Object.assign({}, contado);
            for (const id of deCuenta(e)) cuenta[id] = e.cobrado[id] || 0;
            const vigente = C.buscar('turnos', turno.id);
            if (!vigente || vigente.situacion !== 'abierta') {
              borrador = { turno: null, valores: {} };
              m.cerrar();
              return C.avisar('Esta caja ya estaba cerrada.', { icono: 'info' });
            }
            try {
              C.guardar('turnos', Object.assign({}, vigente, { cerrado: C.ahora(), cerradoPor: C.persona(), contado: cuenta, situacion: 'cerrada', explicacion: exp }));
            } catch (err) {
              console.error(err);
              return C.avisar('No se pudo cerrar la caja. Vuelva a intentarlo.', { icono: 'alert' });
            }
            borrador = { turno: null, valores: {} };
            m.cerrar();
            C.avisar(dif === 0 ? 'Caja cerrada: cuadra' : 'Caja cerrada: la diferencia quedó anotada');
          },
        },
      ],
    }, visto);
  }

  // ---------- El cierre de una caja anterior ----------

  // «Caja de hoy», «Caja de ayer» o «Caja del 08/12/2026»
  function tituloDeCaja(ms) {
    const f = C.fecha(ms);
    return /\d/.test(f) ? `Caja del ${f}` : `Caja de ${f.toLowerCase()}`;
  }
  const mismoDia = (a, b) => C.inicioDelDia(a) === C.inicioDelDia(b);
  /* Si otra caja cerrada se abrió el mismo día: entonces la fecha sola no la distingue y va con la hora en que se
     abrió, en las cajas anteriores y en el título de su cierre (EX-29; revisión independiente del 11-dic-2026, parte
     3, B6: antes salían «Ayer» y «Ayer», y dos «Caja de ayer»). */
  const compartenDia = (lista) => {
    const n = new Map();
    for (const t of lista) n.set(C.inicioDelDia(t.abierto), (n.get(C.inicioDelDia(t.abierto)) || 0) + 1);
    return (t) => n.get(C.inicioDelDia(t.abierto)) > 1;
  };

  /* La cuenta de la caja (EX-23, EX-29): una tabla con una fila por lo que movió el dinero de la caja, de lo más viejo
     a lo último, como un cuaderno: el fondo con el que abrió; las ventas cobradas en los medios que caen en la caja, en
     una sola fila con cuántas son, a la hora de la última («Última venta»: así la columna de la hora siempre avanza);
     cada devolución al anular una venta; cada entrada y cada salida con su motivo; y cada gasto o compra pagado con la
     caja. Ninguna fila en cero, y solo lo activo, como el pie. Al pie va «total»: lo que debe haber, lo mismo que
     el cierre compara con lo contado (RF-CAJ-04). Es corta y completa, sin páginas: por eso lleva su total (EX-29).
     Cada monto lleva su signo y su flecha (EX-18), en el tono de los mosaicos (C.mosaico): verde lo que entra y
     amarillo lo que sale. Ningún monto va en rojo: restar no es un error. La usan la caja abierta y el cierre de una
     caja anterior. vacio: lo que se dice si no entró ni salió nada. (Cambio del 11-dic-2026, a pedido de la persona:
     antes, un resumen por tipo con seis líneas, algunas en cero, y aparte «Lo que entró y salió de la caja», que
     repetía el fondo, las entradas y las salidas.)
     La fila de las ventas dice en qué medios de la caja se cobraron, desde los datos («Ventas en Efectivo»), y debajo
     cuántas son y cuántas se anularon en esta caja: su devolución va en su fila, por eso la de las ventas puede sumar
     más que lo cobrado (revisión independiente del 11-dic-2026, parte 3, M2, decisión b). Lo de debajo de cada fila
     baja de renglón en el celular (.caja__cuenta, en estilo.css). */
  const FLECHAS = {
    entra: { icono: 'arrow-down-left', signo: '+' },
    sale: { icono: 'arrow-up-right', signo: '−' },
  };
  const activo = (x) => (x.estado || 'activo') === 'activo';
  // Un texto con uno o más renglones chicos debajo, ya escapados o no (abajo: un texto o una lista)
  const doble = (arriba, abajo) => `<span class="doble">${arriba}${[].concat(abajo).map((x) => `<span>${C.esc(x)}</span>`).join('')}</span>`;
  function cuentaDeLaCaja(turno, total, vacio) {
    const e = cuentaDe(turno);
    const ventas = ventasEnCaja(turno.id);
    const enMedios = enLista([...ventas.medios].sort(porOrden).map((id) => C.medio(id).nombre));
    const lista = [
      { fecha: turno.abierto, que: 'Fondo con el que abrió', tono: 'entra', monto: e.fondo },
      {
        fecha: ventas.ultima, que: doble(C.esc(`Ventas en ${enMedios}`), `${pluralJunto(ventas.n, 'venta', 'ventas')}${ventas.anuladas ? `, ${pluralJunto(ventas.anuladas, 'anulada', 'anuladas')}` : ''}`),
        debajo: 'Última venta', tono: 'entra', monto: ventas.monto,
      },
      // Una venta se anula una vez: cuenta el reverso que rige (C.reversoDe), como en C.esperadoEnCaja
      ...C.reversosDelTurno(turno.id).filter((r) => (C.reversoDe(r.venta) || {}).id === r.id).map((r) => {
        const v = C.buscar('ventas', r.venta);
        return {
          fecha: r.fecha, que: doble(C.esc(r.motivo || 'Venta anulada'), `Anuló la venta N.º ${v ? v.numero : ''}`), tono: 'sale',
          monto: suma((r.devoluciones || []).filter((d) => enCaja(d.medio)).map((d) => d.monto)), ruta: `#ventas/${r.venta}`,
        };
      }),
      ...C.movimientosDelTurno(turno.id).filter((m) => activo(m) && (m.tipo === 'entrada' || m.tipo === 'salida')).map((m) => ({
        fecha: m.fecha, que: doble(C.esc(m.motivo), m.tipo === 'entrada' ? 'Entrada' : 'Salida'), tono: m.tipo === 'entrada' ? 'entra' : 'sale', monto: m.monto,
      })),
      // Debajo, el tipo con el nombre de la base (C.tipoDeGasto), el mismo de Gastos y compras y de Reportes
      ...C.gastosDelTurno(turno.id).filter(activo).map((g) => ({
        fecha: g.fecha, que: doble(C.esc(g.detalle || g.categoria || ''), C.tipoDeGasto(g.tipo).nombre), tono: 'sale', monto: g.monto, ruta: `#gastos/${g.id}`,
      })),
    ];
    /* La hora de cada fila. Lo del día en que se abrió la caja, solo con su hora; lo de otro día, con el día debajo
       («Hoy»), una vez por fila y no delante de cada hora: en el cierre de una caja vieja la fecha va en el título.
       (Revisión independiente del 11-dic-2026, parte 3, M3: antes cada hora de otro día que hoy llevaba la fecha
       delante, y en el celular «Qué pasó» se angostaba y el monto dejaba de estar fijo.) */
    const hora = (x) => {
      const debajo = [x.debajo, mismoDia(x.fecha, turno.abierto) ? null : C.fecha(x.fecha)].filter(Boolean);
      return debajo.length ? doble(C.esc(C.hora(x.fecha)), debajo) : C.esc(C.hora(x.fecha));
    };
    // A la misma hora, el orden de arriba: el fondo antes que todo (sort es estable)
    const filas = lista.filter((x) => x.monto > 0).sort((a, b) => a.fecha - b.fecha).map((x) => {
      const f = FLECHAS[x.tono];
      return {
        ruta: x.ruta,
        celdas: [
          x.que,
          hora(x),
          `<span class="con-icono caja__flecha--${x.tono}">${C.icono(f.icono)}${f.signo}${soles(x.monto)}</span>`,
        ],
      };
    });
    if (!filas.length) return `<p class="texto-suave">${C.esc(vacio)}</p>`;
    const columnas = ['Qué pasó', 'Hora', { titulo: 'Monto', der: true }];
    return `<div class="caja__cuenta">${C.tabla(columnas, filas, [C.esc(total), '', soles(e.efectivo)], { etiqueta: 'La cuenta de la caja' })}</div>`;
  }

  /* El cierre de una caja anterior, sobre la pantalla. vuelta: la dirección a la que se vuelve al cerrarlo. Si se
     llegó desde las cajas anteriores (llegoDe, abajo), al cerrarlo se vuelve atrás en el historial: así el «Atrás»
     que sigue lleva a la caja. Si se entró directo, la dirección se reemplaza, sin dibujarlas de nuevo. (Revisión
     independiente del 11-dic-2026, parte 3, B5: antes se reemplazaba siempre, el historial quedaba con las cajas
     anteriores dos veces seguidas y el primer «Atrás» no hacía nada.) */
  function detalle(t, vuelta) {
    const e = cuentaDe(t);
    const contado = contadoEnCaja(t);
    const cierre = mismoDia(t.abierto, t.cerrado) ? C.horaFrase(t.cerrado) : `${cuando(t.cerrado)} ${C.horaFrase(t.cerrado)}`;
    const conHora = compartenDia(cerradas())(t);
    if (llegoDe === vuelta) history.replaceState({ cajaVolver: true }, '', location.href);
    const m = C.modal({
      titulo: conHora ? `${tituloDeCaja(t.abierto)}, ${C.hora(t.abierto)}` : tituloDeCaja(t.abierto),
      cuerpo: `<p class="texto-suave">Abierta ${C.esc(C.horaFrase(t.abierto))} y cerrada ${C.esc(conPunto(cierre))} Una caja cerrada no se vuelve a abrir.</p>
        ${cuentaDeLaCaja(t, 'Debía haber en la caja', 'No entró ni salió efectivo de esta caja.')}
        <div class="desglose">
          <div class="desglose__fila"><span>Contó al cerrar</span><span class="monto">${soles(contado)}</span></div>
          <div class="desglose__fila desglose__fila--total"><span>Diferencia</span>${cuadre(contado - e.efectivo, toleranciaDe(t.cerrado), true)}</div>
        </div>
        ${t.explicacion ? `<div class="aviso">${C.icono('info')}<span>Qué pasó: ${C.esc(t.explicacion)}</span></div>` : ''}
        ${enOtrosMedios(e)}`,
    });
    const cerrarlo = m.cerrar;
    m.cerrar = () => {
      cerrarlo();
      if (location.hash === vuelta) return;
      if (history.state && history.state.cajaVolver) history.back();
      else history.replaceState(null, '', vuelta);
    };
  }

  /* #caja/anteriores/<turno>: el cierre de esa caja, sobre las cajas anteriores. La que sigue abierta va a la caja y
     lo dice; una que no existe vuelve a las cajas anteriores y lo dice (EX-04; revisión independiente del
     11-dic-2026, parte 3, B4: antes la abierta volvía a las cajas anteriores sin decir nada). */
  function abrirDetalle(el, id) {
    const t = C.buscar('turnos', id);
    if (t && activo(t) && t.situacion === 'abierta') {
      C.ir(RUTA, { reemplazar: true });
      C.avisar('Esa caja sigue abierta.', { icono: 'info' });
      return;
    }
    anteriores(el);
    if (t && activo(t) && t.situacion === 'cerrada') return detalle(t, ANTERIORES);
    history.replaceState(null, '', ANTERIORES);
    C.avisar('Esa caja no existe. Volvió a las cajas anteriores.', { icono: 'info' });
  }

  // De qué dirección se llegó a la que se está dibujando: lo usa detalle(). Este oyente corre antes que el de la base,
  // que dibuja la pantalla, porque caja.js se carga antes de C.arrancar() (index.html).
  let llegoDe = null;
  window.addEventListener('hashchange', (ev) => {
    llegoDe = ev.oldURL ? new URL(ev.oldURL).hash : null;
  });

  // ---------- La pantalla ----------

  const RUTA = '#caja';
  const ANTERIORES = `${RUTA}/anteriores`;
  const nombreFila = () => C.nombreDe(RUTA);
  // Las cajas cerradas, de la más nueva a la más vieja
  const cerradas = () => C.lista('turnos').filter((t) => t.situacion === 'cerrada').sort((a, b) => b.cerrado - a.cerrado);

  function seccion(marca, titulo, contenido) {
    return `<section class="seccion" ${marca}>
      <div class="seccion__cabeza"><h2>${C.esc(titulo)}</h2></div>
      ${contenido}
    </section>`;
  }

  // «Ver cajas anteriores», en la caja abierta y en la cerrada. Si todavía no cerró ninguna, no hay a dónde ir.
  const verAnteriores = () => (cerradas().length ? `<a class="enlace-suelto" href="${ANTERIORES}">Ver cajas anteriores</a>` : '');

  // ---------- Las cajas anteriores (#caja/anteriores) ----------

  // La página de las cajas anteriores que se está viendo: sigue igual al abrir un cierre y cerrarlo. Al volver a la
  // caja, la próxima vez empieza en la primera, con la más nueva (la que se acaba de cerrar).
  const vista = { pagina: 1 };

  /* Las cajas cerradas en una tabla (EX-29), que pasa de a páginas con la barra de la base (C.paginas) y por eso no
     lleva total. Tocar una fila abre su cierre, que no se vuelve a abrir (RF-CAJ-04). (Cambio del 11-dic-2026, a
     pedido de la persona: antes iban debajo de la caja, solo las últimas treinta, con una nota que lo decía.) */
  function tablaDeAnteriores() {
    const todas = cerradas();
    if (!todas.length) {
      return `<div class="tarjeta">${C.vacio({ icono: 'history', titulo: 'Todavía no cierra ninguna caja', texto: 'Cuando la cierre, aquí verá cuánto cobró y cómo cuadró.', accion: { texto: 'Ir a la caja', ruta: RUTA } })}</div>`;
    }
    const pag = C.paginas(todas.length, vista.pagina, { uno: 'caja', varios: 'cajas' });
    vista.pagina = pag.pagina;
    const conHora = compartenDia(todas);
    const filas = todas.slice(pag.desde, pag.hasta).map((t) => {
      const e = cuentaDe(t);
      const contado = contadoEnCaja(t);
      const ruta = `${ANTERIORES}/${t.id}`;
      // El día en que se abrió (las horas están en su cierre), con su hora si otra caja se abrió ese mismo día
      const fecha = conHora(t) ? `${C.fecha(t.abierto)}, ${C.hora(t.abierto)}` : C.fecha(t.abierto);
      return {
        ruta,
        celdas: [
          `<span class="doble"><a class="fila-enlace" href="${C.esc(ruta)}" data-turno="${C.esc(t.id)}">${C.esc(fecha)}</a>${cuadre(contado - e.efectivo, toleranciaDe(t.cerrado), true)}</span>`,
          soles(cobradoTotal(e)),
          soles(e.efectivo),
          soles(contado),
        ],
      };
    });
    /* Cómo cuadró va debajo de la fecha, en la primera columna, que queda fija: es lo que la lista quiere decir, y
       en el celular se lee sin deslizar la tabla (EX-29). Como última columna, en un celular angosto (375 px) era
       tan ancha que la base la soltaba para que cupiera un monto entre las fijas, y quedaba fuera de la vista con
       «Contó». (Repaso en el visor del 11-dic-2026, M4.) Ahora la última, que queda fija, es «Contó». */
    const columnas = ['Fecha', { titulo: 'Lo cobrado', der: true }, { titulo: 'Debía haber', der: true }, { titulo: 'Contó', der: true }];
    return C.tabla(columnas, filas, null, { etiqueta: 'Cajas anteriores', paginas: pag });
  }

  // Su pantalla: «volver» a la caja, su título y la tabla. Al cambiar de página se vuelve a dibujar solo la tabla.
  function anteriores(el) {
    el.innerHTML = `<div class="pagina" data-caja>
      <a class="volver" href="${RUTA}">${C.icono('arrow-left')}${C.esc(nombreFila())}</a>
      <div class="cabeza"><div class="cabeza__titulo"><h1>Cajas anteriores</h1></div></div>
      <div data-caja-anteriores>${tablaDeAnteriores()}</div>
    </div>`;
    const lugar = el.querySelector('[data-caja-anteriores]');
    lugar.addEventListener('paginar', (e) => {
      vista.pagina = e.detail.pagina;
      lugar.innerHTML = tablaDeAnteriores();
    });
  }

  // ---------- La caja, cerrada o abierta ----------

  function cerrada(el) {
    const ultima = cerradas()[0];
    el.innerHTML = `<div class="pagina" data-caja>
      <div class="cabeza"><div class="cabeza__titulo"><h1>${C.esc(nombreFila())}</h1>${ultima ? `<span class="cabeza__sub">Cerrada ${C.esc(cuando(ultima.cerrado))} ${C.esc(C.horaFrase(ultima.cerrado))}</span>` : ''}</div></div>
      <section class="tarjeta caja__cerrada">
        ${C.mosaico('wallet')}
        <div class="caja__cerrada-texto"><h2>La caja está cerrada</h2><p class="texto-suave">Ábrala con el efectivo con el que empieza el día. Después podrá vender.</p></div>
        <button class="btn btn-1" data-accion="abrir">Abrir la caja</button>
      </section>
      ${verAnteriores()}
    </div>`;
    el.querySelector('[data-accion="abrir"]').onclick = abrir;
  }

  /* Si Cómo le pagaron está abierto. De entrada, cerrado, como en el Historial: lo de cada medio se mira cuando hace
     falta. Si la persona lo abre, sigue abierto cuando la caja se vuelve a dibujar (una venta nueva, una salida).
     (Cambio del 11-dic-2026, a pedido de la persona: antes, abierto de entrada.) */
  let porMedioAbierto = false;

  function abierta(el, turno) {
    const e = cuentaDe(turno);
    const ventas = ventasPorMedio(turno.id);
    const antes = C.inicioDelDia(turno.abierto) < C.inicioDelDia(C.ahora());
    /* Lo de cada medio no va en la franja, que no crece con los medios: va en Cómo le pagaron (C.tablaPorMedio, la
       pieza del Historial), con una fila por medio con que se cobró en esta caja, aunque hoy esté apagado (EX-23), en
       cuántas ventas, cuánto y si entra a la caja. Los medios suman lo cobrado en esta caja. (Cambio del 11-dic-2026,
       a pedido de la persona: antes, una tarjeta por medio prendido, también sin ventas.) */
    const porMedio = C.tablaPorMedio(
      mediosDe(e).map((id) => ({ medio: id, ventas: ventas[id] || 0, monto: e.cobrado[id] || 0, nota: enCaja(id) ? 'Entra a la caja' : 'No entra a la caja' })),
      { abierta: porMedioAbierto, marca: 'data-caja-medios', pie: { ventas: e.ventas, monto: cobradoTotal(e) } },
    );
    const nombres = enLista(deCaja(e).map((id) => C.medio(id).nombre));

    el.innerHTML = `<div class="pagina" data-caja>
      <div class="cabeza cabeza--fila">
        <div class="cabeza__titulo"><h1>${C.esc(nombreFila())}</h1><span class="cabeza__sub">Abierta ${C.esc(cuando(turno.abierto))} ${C.esc(C.horaFrase(turno.abierto))}</span></div>
        <div class="cabeza__acciones"><button class="btn btn-2" data-accion="cerrar">${C.icono('lock')}Cerrar la caja</button></div>
      </div>
      ${antes ? `<div class="aviso aviso--ojo">${C.icono('alert')}<span>Esta caja se abrió ${C.esc(cuando(turno.abierto))} y sigue abierta. Ciérrela para empezar el día con la cuenta limpia.</span></div>` : ''}
      <div class="cifras" data-caja-cifras>
        <section class="tarjeta" data-caja-cobrado>
          ${C.cifra({ etiqueta: 'Cobrado en esta caja', valor: cobradoTotal(e), grande: true, nota: e.ventas ? `En ${plural(e.ventas, 'venta', 'ventas')}, por todos los medios.` : 'Todavía no hay ventas. Toque «Vender», elija los productos y cobre.' })}
        </section>
      </div>
      <div class="acciones-par">
        <a class="btn btn-1" href="#vender">${C.icono('shopping-cart')}Vender</a>
        <a class="btn btn-2" href="#gastos/nuevo">${C.icono('shopping-bag')}Registrar gasto</a>
      </div>
      ${porMedio}
      ${seccion('data-caja-cuenta', 'La cuenta de la caja', `
        ${cuentaDeLaCaja(turno, 'Debe haber en la caja', 'Todavía no entra ni sale efectivo de la caja. Lo que cobre en efectivo y lo que anote aparecerá aquí.')}
        ${deCaja(e).length > 1 ? `<p class="seccion__nota">Lo que debe haber suma ${C.esc(nombres)}: al cerrar, cuente cada uno.</p>` : ''}
        <div class="acciones-par">
          <button class="btn btn-2" data-accion="entrada">${C.icono('arrow-down-left')}Anotar entrada</button>
          <button class="btn btn-2" data-accion="salida">${C.icono('arrow-up-right')}Anotar salida</button>
        </div>`)}
      ${verAnteriores()}
    </div>`;
    el.querySelector('[data-accion="cerrar"]').onclick = () => cerrar();
    el.querySelector('[data-accion="entrada"]').onclick = () => anotar('entrada');
    el.querySelector('[data-accion="salida"]').onclick = () => anotar('salida');
    const plegable = el.querySelector('[data-caja-medios]');
    if (plegable) plegable.addEventListener('toggle', () => { porMedioAbierto = plegable.open; });
  }

  C.ruta(RUTA, {
    titulo: nombreFila(),
    lista: true,
    dibujar(el, param) {
      /* Una dirección de antes, #caja/<turno>: el cierre de una caja se abre hoy sobre las cajas anteriores, en su
         dirección nueva. Queda para los enlaces guardados (Propuesta, decisión d de la revisión independiente del
         11-dic-2026, parte 3; PLAN.md, «Lo que queda por decidir»). */
      if (param) {
        history.replaceState(null, '', `${ANTERIORES}/${param}`);
        abrirDetalle(el, param);
        return;
      }
      vista.pagina = 1;
      const turno = C.turnoAbierto();
      if (turno) abierta(el, turno);
      else cerrada(el);
    },
  });
  // Las cajas anteriores son una lista (EX-29). El cierre de una va sobre ellas, en una ventana: no es otra lista.
  C.ruta(ANTERIORES, { titulo: nombreFila(), lista: true, dibujar: (el) => anteriores(el) });
  C.ruta(`${ANTERIORES}/:turno`, {
    titulo: nombreFila(),
    dibujar: (el, p) => abrirDetalle(el, p.turno),
  });

  // Cada cambio de los datos, aquí o en otra pestaña, se cuenta: al cerrar una ventana de la Caja se vuelve a dibujar
  // si hubo alguno (ventana). No se dibuja aquí: con una ventana abierta se perdería lo escrito (EX-12).
  C.alCambiar(() => {
    cambios += 1;
  });
})();
