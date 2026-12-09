# Parches pendientes (aplicar cuando el dueño del archivo termine)

**Aplicados todos el 8 de diciembre de 2026**, al integrar los encargos. Se guarda
como historia: lo que falta está en `PENDIENTES.md`. La pregunta de si el
contador descarga todo o solo los reportes sigue abierta en el LEEME.

## nucleo.js (hoy es del ayudante ux): «whatsApp» en la pantalla del candado (informe de control)
- Cambiar `e(x.t.charAt(0).toLowerCase() + x.t.slice(1))`
- por `e(/^\S*[A-ZÁÉÍÓÚÑ]\S*[A-ZÁÉÍÓÚÑ]/.test(x.t) ? x.t : x.t.charAt(0).toLowerCase() + x.t.slice(1))`
- Ojo: revisar también nombres como «Yape», «Plin», «SUNAT»: la regla debería dejar intacta una palabra con mayúscula propia.

## estilo.css línea ~1221 (celular): fila-ajuste con ícono corrida 4 px (informe de control)
- `  .fila-ajuste > .tarea__ico ~ .fila-ajuste__fin { padding-left: 52px; }` -> `48px`. Verificar en captura antes.

## Por decidir (LEEME)
- El rol contador dice «y los descarga», pero no tiene `exportar`: no descarga el historial ni «Quién vio qué».

## De bancos (ba), informe del 7-dic 17:58
- dinero.js (hoy del ayudante dv), ~613: «Cuadrar con el banco» lleva a `bancos`:
  hoy `    'cuadrar-banco': function () { C.aviso('Llega pronto: suba el extracto del banco y marcamos lo que cuadra.', { icono: 'landmark' }); }`
  nuevo:
  ```
      // Lleva a «Bancos y conciliación»; si el plan no lo trae, esa pantalla muestra el candado
      'cuadrar-banco': function () {
        if (C.existeRuta('bancos') && !C.moduloApagado('bancos')) { C.ir('bancos'); return; }
        C.aviso('Llega pronto: suba el extracto del banco y marcamos lo que cuadra.', { icono: 'landmark' });
      }
  ```
  (Comprobar que existen `C.moduloApagado` y `C.ir`.)
- compras.js (hoy de cx), ~909, opcional: después de `  C.abrirPago = function (c) { abrirPago(c); };` sumar
  `  // La compra en cuotas vence con la primera cuota que falta. La usa bancos.js al anotar un pago desde el extracto` y
  `  C.venceAlDia = function (c) { venceAlDia(c); };` (y que bancos.js la use si existe).
- gastos.js (hoy de ga), ~30: categoría `{ id: 'comisiones-banco', nombre: 'Comisiones del banco', icono: 'percent' },` antes de «Otros».
  OJO: dv anota la comisión de la tarjeta como gasto: ver qué categoría usa y si conviene una sola («Comisiones del banco y la tarjeta»).
- nucleo.js (hoy de ux): `C.textoSinPermiso` nombra solo el primero de `alguno`. Propuesta:
  ```
  C.textoSinPermiso = function (pide) {
    while (pide && pide.accion) pide = D.permisosAcciones[pide.accion];
    var ids = !pide ? [] : typeof pide === 'string' ? [pide] : pide.alguno ? pide.alguno : [pide.permiso];
    var ts = ids.map(function (id) { var d = C.permisoDef(id); return d ? '«' + d.t + '»' : ''; }).filter(Boolean);
    var lista = ts.length > 1 ? ts.slice(0, -1).join(', ') + ' o ' + ts[ts.length - 1] : (ts[0] || '');
    return 'Lo hace quien tiene ' + (ts.length > 1 ? 'el permiso ' + lista : 'el permiso ' + lista) + (pide && pide.negocio ? ' en todo el negocio' : '') + '.';
  };
  ```

## De campos y documentos (pe), informe del 7-dic 18:00
- ajustes.js: `C.anotarAjuste = anotar;` -> APLICADO 18:02.
- Los campos propios en las fichas de verdad: `(C.camposFichaHTML ? C.camposFichaHTML('<ficha>', <id>, { soloVer: !C.yoPuedo('<permiso>') }) : '')`
  - productos.js (pr), pestaña «Datos», antes de `'<p class="suave chico" style="margin:0">Cada cambio se guarda solo.</p>' +`; ficha 'producto', soloVer sin `productos`.
  - clientes.js (cl): fichas 'cliente' y 'proveedor'.
  - compras.js (cx): ficha 'compra'. ventas.js (dv): ficha 'venta'.
  - trabajadores.js (libre): ficha 'trabajador'. -> APLICADO 18:50, en «Sus datos», solo para quien ve todo.
  - `data-cambio="pe-valor"` lo maneja personalizar.js: comprobar que guarda y que el registro existe.

## De puntos y campañas (fi), 7-dic
- nucleo.js «whatsApp» (reemplaza la propuesta de arriba): cambiar
  `e(x.t.charAt(0).toLowerCase() + x.t.slice(1))` por
  `e(/^[A-ZÁÉÍÓÚÑ][^A-ZÁÉÍÓÚÑ\s]*(\s|$)/.test(x.t) ? x.t.charAt(0).toLowerCase() + x.t.slice(1) : x.t)`
  (baja la primera letra solo si la primera palabra tiene una sola mayúscula: deja «WhatsApp» y «SUNAT»).
- estilo.css `.panel__cuerpo > .cifras { flex: none; }` -> APLICADO.
- Canje de puntos en la caja (pdv.js): «Usar puntos» al cobrar. Hoy solo se muestra cómo se vería.
