/* Coddvisor, herramientas gratis: las cuentas laborales en UN solo lugar.
   Gratificación, vacaciones y CTS (y después la liquidación) usan estas funciones; ninguna calculadora
   repite una fórmula por su cuenta. Así, si una regla cambia o se corrige, cambia en todas a la vez.

   Contrato:
   - Todo monto entra y sale en céntimos (números enteros). Cada término se redondea por separado,
     para que la suma que ve la persona cuadre.
   - Las funciones de cálculo no tocan la página: reciben datos y devuelven números.
   - Régimen: 'general' | 'pequena' | 'micro'. Quien ya trabajaba antes de la inscripción en el
     REMYPE se calcula como 'general' (eso lo decide cada página con regimenEfectivo).
   - La remuneración mínima sale de src/datos/laboral.ts (la página la deja en window.CODDVISOR_MINIMAS).
     La gratificación y la CTS la piden con la fecha de corte de su período (window.CODDVISOR_PERIODO),
     no con la de hoy.
   Las normas de cada regla están en la guía de cada página. */
(function () {
  'use strict';
  var L = {};

  /* ---------- Números ---------- */
  /** Lo escrito → céntimos, como lo escribe una persona (EX-13): «1500,50», «1500.50», «1,500.50»,
      «S/ 1,500.50» y «S/. 1,500.50» son lo mismo. El símbolo se quita antes que los espacios, y su
      punto solo si va pegado a la barra: el de «S/ .50» es el decimal. La coma es de miles solo si van
      grupos de tres cifras («1,500»); si no, es la coma decimal. Es la regla del IGV y del cierre de
      caja (pruebas/montos-iguales.test.mjs). 0 si no es un monto. */
  L.centimos = function (t) {
    var s = String(t == null ? '' : t).replace(/^\s*s\s*\/\.?/i, '').replace(/\s/g, '');
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
    var n = parseFloat(s);
    return isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
  };
  L.entero = function (t, max) {
    var n = parseInt(String(t == null ? '' : t).trim(), 10);
    if (!isFinite(n) || n < 0) return 0;
    return max != null ? Math.min(n, max) : n;
  };
  L.numero = function (c) { return (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  L.soles = function (c) { return 'S/ ' + L.numero(c); };
  /** 12300 → «S/ 123», sin decimales si son cero: como la etiqueta que la página arma al publicarse
      (solesCortos, en src/datos/laboral.ts), para que el programa la reescriba sin que cambie de forma. */
  L.solesCortos = function (c) { return 'S/ ' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }); };

  /* ---------- Fechas ---------- */
  L.MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  L.DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  L.fecha = function (iso) { var p = String(iso).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  L.iso = function (d) { var dos = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); };
  L.larga = function (d) { return L.DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + L.MESES[d.getMonth()] + ' de ' + d.getFullYear(); };
  L.corta = function (d) { return d.getDate() + ' de ' + L.MESES[d.getMonth()] + ' de ' + d.getFullYear(); };
  L.hoy = function () { return L.iso(new Date()); };
  /** El día dado o, si cae sábado o domingo, el siguiente día hábil. */
  L.habil = function (d) { d = new Date(d); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); return d; };

  /** Tiempo entre dos fechas incluidas: meses calendario completos + días sueltos (30 días = 1 mes). */
  L.tiempo = function (desde, hasta) {
    var meses = 0, dias = 0;
    if (hasta < desde) return { meses: 0, dias: 0 };
    var m = new Date(desde.getFullYear(), desde.getMonth(), 1);
    while (m <= hasta) {
      var ini = new Date(m), fin = new Date(m.getFullYear(), m.getMonth() + 1, 0);
      var a = desde > ini ? desde : ini, b = hasta < fin ? hasta : fin;
      if (a.getTime() === ini.getTime() && b.getTime() === fin.getTime()) meses++;
      else dias += Math.round((b - a) / 86400000) + 1;
      m.setMonth(m.getMonth() + 1);
    }
    meses += Math.floor(dias / 30);
    return { meses: meses, dias: dias % 30 };
  };
  /** La fecha en que se cumplen n meses desde d: el mismo día, o el último del mes si ese día no
      existe (Código Civil, art. 183). */
  L.masMeses = function (d, n) {
    var ultimo = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
    return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), ultimo));
  };
  /** ¿Cumple un mes completo de servicios desde su ingreso hasta esa fecha (ISO, incluidas)? Quien no
      lo cumple al 30 de abril o al 31 de octubre no recibe depósito de CTS ese semestre: su importe
      se calcula y se deposita con el del siguiente (D.S. 004-97-TR, art. 9). */
  L.cumpleMes = function (ingreso, hasta) {
    var fin = L.masMeses(L.fecha(ingreso), 1);
    fin.setDate(fin.getDate() - 1);
    return L.fecha(hasta) >= fin;
  };
  /** El tiempo trabajado dentro de un período (fechas ISO, incluidas): desde el ingreso si entró
      después de que empezó, hasta el cese si se fue antes de que terminara, y menos las faltas.
      { desde, hasta, ingreso, cese, faltas } → { meses, dias } */
  L.tiempoEnPeriodo = function (o) {
    var desde = L.fecha(o.desde), hasta = L.fecha(o.hasta);
    if (o.ingreso) { var i = L.fecha(o.ingreso); if (i > desde) desde = i; }
    if (o.cese) { var c = L.fecha(o.cese); if (c < hasta) hasta = c; }
    return L.menosFaltas(L.tiempo(desde, hasta), o.faltas || 0);
  };
  /** Resta días de falta a un tiempo { meses, dias }. */
  L.menosFaltas = function (t, faltas) {
    var r = { meses: t.meses, dias: t.dias - (faltas || 0) };
    while (r.dias < 0 && r.meses > 0) { r.meses--; r.dias += 30; }
    if (r.dias < 0) r.dias = 0;
    return r;
  };
  L.textoTiempo = function (t) {
    var s = t.meses ? t.meses + (t.meses === 1 ? ' mes' : ' meses') : '';
    if (t.dias) s += (s ? ' y ' : '') + t.dias + (t.dias === 1 ? ' día' : ' días');
    return s || 'Ningún día';
  };

  /* ---------- Remuneración mínima y asignación familiar ---------- */
  /** La remuneración mínima vigente en una fecha (AAAA-MM-DD), de window.CODDVISOR_MINIMAS
      (src/datos/laboral.ts). La fecha es siempre la del hecho que se calcula, y quien llama la dice: sin
      fecha, sin datos o antes de la primera fila, NaN. No se inventa una mínima ni se toma la de hoy por
      descuido (03-nada-fijo-en-el-codigo.md, «Toda regla tiene fecha»). */
  L.rmv = function (fechaIso) {
    var rmv = NaN;
    if (!fechaIso) return rmv;
    (window.CODDVISOR_MINIMAS || []).forEach(function (m) { if (m.desde <= fechaIso) rmv = m.rmv; });
    return rmv;
  };
  /** 10 % de la remuneración mínima (Ley 25129). */
  L.asignacion = function (fechaIso) { return Math.round(L.rmv(fechaIso) / 10); };
  /** Promedio de horas extra y comisiones: solo si se pagaron en 3 de los 6 meses. */
  L.promedioRegular = function (total, enTresMeses) { return enTresMeses ? Math.round(total / 6) : 0; };

  /** El régimen con que se calcula: quien ya trabajaba antes de la inscripción conserva el general. */
  L.regimenEfectivo = function (regimen, antes) { return antes && regimen !== 'general' ? 'general' : regimen; };

  /* ---------- Gratificación (Ley 27735, D.S. 005-2002-TR, Ley 30334, TUO Ley MYPE art. 50) ---------- */
  /** { regimen, base, meses (0..6), faltas, eps } → { grati, bonif, total } */
  L.gratificacion = function (o) {
    if (o.regimen === 'micro') return { grati: 0, bonif: 0, total: 0 };
    var porMes = o.base / 6 * (o.regimen === 'pequena' ? 0.5 : 1);
    var grati = Math.round(porMes * Math.min(6, o.meses || 0)) - Math.round(porMes / 30 * (o.faltas || 0));
    if (grati < 0) grati = 0;
    var bonif = Math.round(grati * (o.eps ? 675 : 900) / 10000);
    return { grati: grati, bonif: bonif, total: grati + bonif };
  };

  /* ---------- Vacaciones (D. Leg. 713; TUO Ley MYPE art. 55) ---------- */
  L.DIAS_VACACIONES = { general: 30, pequena: 15, micro: 15 };
  /** Vacaciones del año: { regimen, sueldo, vende } → { dias, pago, venta, total } */
  L.vacacionesAnio = function (o) {
    if (o.vende && o.regimen === 'general') {
      var mitad = Math.round(o.sueldo / 30 * 15);
      return { dias: 15, pago: mitad, venta: mitad, total: mitad * 2 };
    }
    var dias = L.DIAS_VACACIONES[o.regimen];
    var pago = Math.round(o.sueldo / 30 * dias);
    return { dias: dias, pago: pago, venta: 0, total: pago };
  };
  /** Truncas: dozavos y treintavos de la remuneración vacacional (D. Leg. 713, art. 22).
      En la micro y pequeña empresa, sobre sus 15 días: la mitad del sueldo, con el criterio del
      Ministerio de Trabajo (Boletín Informativo Laboral N.° 85, enero de 2019).
      { regimen, sueldo, meses, dias } → { remuneracion, porMeses, porDias, total, criterioMtpe } */
  L.vacacionesTruncas = function (o) {
    var rem = Math.round(o.sueldo / 30 * L.DIAS_VACACIONES[o.regimen]);
    var porMeses = Math.round(rem / 12 * o.meses), porDias = Math.round(rem / 360 * o.dias);
    return { remuneracion: rem, porMeses: porMeses, porDias: porDias, total: porMeses + porDias, criterioMtpe: o.regimen !== 'general' };
  };
  /** El año de vacaciones que corre: el día en que cumplió (o cumplirá) su último año de trabajo y
      el día hasta el que debe tomar esas vacaciones, un año después (D. Leg. 713, arts. 10 y 23).
      Cada aniversario se cuenta desde el ingreso, con L.masMeses: quien entró un 29 de febrero cumple
      el 28 en los años que no son bisiestos, y el 29 en los que sí (Código Civil, art. 183).
      ingreso y hoy son fechas (hoy, con su hora). → { gana, limite } */
  L.cicloVacacional = function (ingreso, hoy) {
    var anios = 1;
    while (L.masMeses(ingreso, 12 * (anios + 1)) <= hoy) anios++;
    return { gana: L.masMeses(ingreso, 12 * anios), limite: L.masMeses(ingreso, 12 * (anios + 1)) };
  };
  /** No tomadas a tiempo (D. Leg. 713, art. 23). En la MYPE, 15 días por el descanso + 15 de indemnización:
      criterio adoptado por Coddvisor, la lectura más usada (la literal del art. 23 c) daría un sueldo
      completo de indemnización). mype: true para que la página muestre esa nota. */
  L.vacacionesVencidas = function (o) {
    if (o.regimen === 'general') return { descanso: o.sueldo, indemnizacion: o.sueldo, total: o.sueldo * 2, mype: false };
    var q = Math.round(o.sueldo * 15 / 30);
    return { descanso: q, indemnizacion: q, total: q * 2, mype: true };
  };

  /* ---------- CTS (TUO Ley CTS, D.S. 001-97-TR; TUO Ley MYPE art. 50) ---------- */
  /** { regimen, mensual, grati, meses, dias } → { base, porMeses, porDias, total } o null (micro) */
  L.cts = function (o) {
    if (o.regimen === 'micro') return null;
    var mitad = o.regimen === 'pequena';
    var base = o.mensual + Math.round(o.grati / 6);
    var porMeses = Math.round(base * o.meses / (mitad ? 24 : 12));
    var porDias = Math.round(base * o.dias / (mitad ? 720 : 360));
    return { base: base, porMeses: porMeses, porDias: porDias, total: porMeses + porDias };
  };
  /** La gratificación de diciembre que entra en la CTS de mayo si la persona no escribe otra: la de su
      régimen, con la base del mes y los meses completos de julio a diciembre. Para la microempresa,
      que no deposita CTS, se propone la del régimen general. */
  L.gratiParaCts = function (regimen, mensual, meses) {
    return L.gratificacion({ regimen: regimen === 'micro' ? 'general' : regimen, base: mensual, meses: meses }).grati;
  };

  /* ---------- Costo real de un integrante (Ley 26790; Ley 30334; TUO Ley MYPE arts. 50, 63-64) ---------- */
  /** Factor de gratificación y CTS por régimen. */
  L.FACTOR = { general: 1, pequena: 0.5, micro: 0 };
  /** Costo anual para el negocio y lo que recibe la persona.
      o = { regimen, mensual (lo que gana en el mes), baseBeneficios (sueldo + asignación + pagos
            regulares), salud: 'essalud'|'eps'|'sis', menos4h, vidaLey (centésimas de punto),
            sctr (prima mensual), pension (descuento mensual a la persona), rmv, sis }
      Las vacaciones no se suman: el mes de descanso se paga con uno de los 12 sueldos. */
  L.costoReal = function (o) {
    var f = L.FACTOR[o.regimen];
    var gratiCada = Math.round(o.baseBeneficios * f);
    var bonifCada = Math.round(gratiCada * (o.salud === 'eps' ? 675 : 900) / 10000);
    var cts = (o.menos4h || !f) ? 0 : Math.round((o.baseBeneficios + Math.round(gratiCada / 6)) * f);
    // EsSalud: 9 % del sueldo, nunca sobre menos que la mínima (Ley 26790, art. 6). Con EPS, el negocio
    // paga 6.75 % a EsSalud y el resto a la EPS: el crédito por la EPS (hasta 2.25 puntos, art. 16) solo
    // baja lo que va a EsSalud por lo que va a la EPS. Paga 9 % o más; aquí se cuenta lo mínimo, 9 %.
    var saludMes = o.salud === 'sis' ? o.sis : Math.round(Math.max(o.mensual, o.rmv) * 900 / 10000);
    var vidaMes = Math.round(o.mensual * (o.vidaLey || 0) / 10000);
    var sctrMes = o.sctr || 0;
    var anual = o.mensual * 12 + gratiCada * 2 + bonifCada * 2 + cts + (saludMes + vidaMes + sctrMes) * 12;
    var netoMes = o.mensual - (o.pension || 0);
    var persona = netoMes * 12 + (gratiCada + bonifCada) * 2 + cts;
    return {
      anual: anual, mes: Math.round(anual / 12),
      sobreSueldo: o.mensual ? Math.round((anual / 12 / o.mensual - 1) * 10000) / 100 : 0,
      aparte: { grati: Math.round(gratiCada * 2 / 12), bonif: Math.round(bonifCada * 2 / 12), cts: Math.round(cts / 12), salud: saludMes, vida: vidaMes, sctr: sctrMes },
      gratiCada: gratiCada, bonifCada: bonifCada, cts: cts, ctsCada: Math.round(cts / 2), saludMes: saludMes,
      netoMes: netoMes, persona: persona, diferencia: anual - persona
    };
  };
  /** Sueldo del mes de quien cobra por horas: tarifa × horas a la semana × 52 semanas ÷ 12 meses. */
  L.sueldoPorHoras = function (tarifa, horasSemana) { return Math.round(tarifa * horasSemana * 52 / 12); };
  /** ¿Hay retención de renta de quinta? Si lo que gana en el año (12 sueldos, las gratificaciones y su
      bonificación) pasa de 7 UIT (Ley del Impuesto a la Renta, arts. 46 y 75). La retiene el negocio,
      pero no es un costo suyo. c es lo que devuelve L.costoReal. */
  L.retieneQuinta = function (mensual, c, uit) { return mensual * 12 + (c.gratiCada + c.bonifCada) * 2 > uit * 7; };
  /** Descuento mensual de pensión a la persona. p = datos de src/datos/laboral.ts (pensiones).
      { sistema: 'onp'|'afp', afp (nombre), mixta, mensual, fecha } */
  L.pension = function (o, p) {
    if (o.sistema === 'onp') return Math.round(o.mensual * p.onp / 10000);
    var prima = p.primas[0].tasa, f = o.fecha || L.hoy();
    p.primas.forEach(function (x) { if (x.desde <= f) prima = x.tasa; });
    var afp = p.afps.filter(function (x) { return x.nombre === o.afp; })[0] || p.afps[0];
    return Math.round(o.mensual * p.afpAporte / 10000) + Math.round(Math.min(o.mensual, p.maximaAsegurable) * prima / 10000) +
      (o.mixta ? 0 : Math.round(o.mensual * afp.flujo / 10000));
  };
  /** La jornada a partir de las horas a la semana (horas extra incluidas, Sala Plena 003-2023-SUNAFIL/TFL)
      y los días que va la persona.
      - Promedio diario = horas semanales ÷ días del centro de trabajo: 6, o 5 si va 5 días o menos
        (D.S. 001-96-TR, art. 12; con menos de 5 días, el límite es 20 horas, D.S. 004-97-TR, art. 3).
      - Menos de 4 horas en promedio: mínima proporcional a una jornada de 8 (R.M. 091-92-TR, art. 3).
        El promedio no se redondea: solo el resultado (23 h, 6 días: 1,230 × 23 ÷ 6 ÷ 8 = 589.38). */
  L.jornada = function (rmv, horasSemana, dias) {
    var divisor = dias >= 6 ? 6 : 5;
    var menos4h = horasSemana < 4 * divisor;
    return { menos4h: menos4h, divisor: divisor, minima: menos4h ? Math.round(rmv * horasSemana / divisor / 8) : rmv };
  };

  /* ---------- Piezas de la página (iguales en todas las calculadoras) ---------- */
  var menos = false;
  try { menos = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var animados = typeof WeakMap === 'function' ? new WeakMap() : null;
  /** El número grande cuenta hasta su valor. Cada cuenta lleva su propia ficha: si otra cuenta o un
      texto (L.escribir) toma el número mientras cuenta, la anterior se detiene sin escribir. Pero si
      la cuenta que va ya va hacia ese mismo valor, sigue: al tocar un botón, el navegador avisa dos
      veces («input» y «change»), y la segunda no debe cortarla. Es lo mismo que hacen el IGV y el
      cierre de caja. */
  L.contar = function (el, c) {
    if (menos || !animados) { el.textContent = L.soles(c); return; }
    var antes = animados.get(el);
    if (antes && antes.hasta === c) return;
    var desde = antes ? antes.hasta : c;
    var esta = { hasta: c };
    animados.set(el, esta);
    if (desde === c) { el.textContent = L.soles(c); return; }
    var t0 = performance.now();
    (function paso(ahora) {
      if (animados.get(el) !== esta) return;
      var p = Math.min(1, (ahora - t0) / 450), e = 1 - Math.pow(1 - p, 3);
      el.textContent = L.soles(Math.round(desde + (c - desde) * e));
      if (p < 1) requestAnimationFrame(paso);
    })(t0);
  };
  /** Escribe un texto en el número grande («S/ 0.00» cuando no corresponde) y detiene la cuenta que
      iba, para que no lo pise. */
  L.escribir = function (el, texto) {
    if (animados) animados.delete(el);
    el.textContent = texto;
  };
  /** Cuando no hay monto: el número grande en «S/ 0.00» y el porqué. Debajo no queda la cuenta de
      antes: se ocultan la de un régimen ([data-uno]) y la de los tres ([data-tres]). */
  L.sinMonto = function (form, grande, frase) {
    L.escribir(grande, 'S/ 0.00');
    form.querySelector('[data-r="frase"]').textContent = frase;
    var barra = document.querySelector('[data-barra-n]');
    if (barra) barra.textContent = 'S/ 0.00';
    ['[data-uno]', '[data-tres]'].forEach(function (s) { var x = form.querySelector(s); if (x) x.hidden = true; });
  };
  /** La ficha blanca de los botones de un toque se desliza hasta el elegido. */
  L.fichas = function (raiz) {
    raiz.querySelectorAll('.seg').forEach(function (s) {
      var f = s.querySelector('.seg-ficha'), l = s.querySelector('input:checked + label');
      if (!f || !l) return;
      f.style.width = l.offsetWidth + 'px';
      f.style.transform = 'translateX(' + (l.offsetLeft - 4) + 'px)';
    });
  };
  /** Barra fija del celular: visible mientras se llena el formulario y el resultado no está en pantalla. */
  L.barraMovil = function (form, resultado) {
    var barra = document.querySelector('[data-barra]');
    if (!barra || !('IntersectionObserver' in window)) return;
    var enForm = false, enRes = false;
    var pintar = function () { barra.classList.toggle('ve', enForm && !enRes); };
    new IntersectionObserver(function (es) { enForm = es[0].isIntersecting; pintar(); }, { rootMargin: '0px 0px -30% 0px' }).observe(form);
    new IntersectionObserver(function (es) { enRes = es[0].isIntersecting; pintar(); }, { threshold: .3 }).observe(resultado);
  };
  /** Copiar el resultado; si el navegador no deja, lo muestra para copiarlo a mano. */
  L.copiar = function (boton, aviso, texto) {
    boton.addEventListener('click', function () {
      var t = texto();
      var listo = function () { aviso.textContent = 'Copiado.'; setTimeout(function () { aviso.textContent = ''; }, 2400); };
      try { navigator.clipboard.writeText(t).then(listo, function () { aviso.textContent = t; }); } catch (e) { aviso.textContent = t; }
    });
  };

  window.CoddvisorLaboral = L;
})();
