/* Coddvisor, maqueta del plan Básico sin RUC: el núcleo.
   Archivo común (PLAN.md, «Lo que da nucleo.js»): no se cambia dentro de la
   rama de un módulo. Guarda los datos en el navegador, arma el menú y las
   rutas, y da las piezas de pantalla y el formato que usan los siete módulos. */

(function () {
  'use strict';

  const D = window.D;
  // Las colecciones se guardan en localStorage['coddvisor-basico-v1'], un objeto con una lista por colección
  // (la forma de la base de B, que leen sus pruebas). localStorage['coddvisor-basico-hoy'] (ms) fija el reloj.
  const LLAVE = 'coddvisor-basico-v1';
  const LLAVE_HOY = 'coddvisor-basico-hoy';
  // El modo y la vista de la maqueta van en llaves que no empiezan como la de los datos, para no confundirlas.
  const LLAVE_TEMA = 'coddvisor-tema-basico';
  const LLAVE_VISTA = 'coddvisor-vista-basico';
  // Los datos guardados que ya no servían, apartados antes de poner los de ejemplo: -1, -2… ninguno pisa a otro.
  const LLAVE_RESPALDO = 'coddvisor-respaldo-basico';
  // El navegador puede negar el almacén (una página incrustada, el modo privado):
  // entonces los datos viven solo mientras la página está abierta.
  const almacen = (function () {
    try {
      localStorage.setItem(`${LLAVE}-prueba`, '1');
      localStorage.removeItem(`${LLAVE}-prueba`);
      return localStorage;
    } catch {
      const m = {};
      return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } };
    }
  })();
  const C = {};
  let datos = null;
  const rutas = {};
  const oyentes = [];

  // ---------- Los datos ----------

  // C.ahora() → ms de ahora; si está fijado localStorage['coddvisor-basico-hoy'], ese. Ningún módulo usa Date.now().
  C.ahora = function () {
    const fijo = almacen.getItem(LLAVE_HOY);
    const n = fijo == null || fijo === '' ? NaN : Number(fijo);
    return Number.isFinite(n) ? n : Date.now();
  };

  // Las colecciones del contrato: las que nombra D.duenos (PLAN.md, «Cada colección tiene un solo dueño»).
  const colecciones = () => Object.keys(D.duenos);

  // C.empezarDeCero y los datos sin medios: los medios de cobro de fábrica, de datos.js (D.mediosDeFabrica).
  function mediosDeFabrica() {
    const lista = D.mediosDeFabrica || [];
    return lista.map((m, i) => {
      const caeEn = m.caeEn || (m.caeEnCaja ? 'caja' : 'cuenta');
      return {
        id: m.id, nombre: m.nombre, caeEn,
        seApaga: m.seApaga != null ? m.seApaga : caeEn !== 'caja',
        orden: m.orden != null ? m.orden : i + 1,
        por: m.por !== undefined ? m.por : C.persona(),
        estado: m.estado || 'activo',
        // El ícono, si el medio de fábrica trae uno (hoy no: sale de caeEn, en conCompatibilidad)
        ...(m.icono ? { icono: m.icono } : {}),
      };
    });
  }

  // Las reglas de fábrica como filas, vigentes desde ahora. Acepta { regla: valor } o { regla: { valor } }.
  function reglasDeFabrica() {
    let n = 0;
    return Object.keys(D.reglasDeFabrica || {}).map((regla) => {
      const def = D.reglasDeFabrica[regla];
      const valor = def && typeof def === 'object' && 'valor' in def ? def.valor : def;
      n++;
      return { id: `r-${n}`, regla, valor, desde: C.ahora(), por: C.persona(), estado: 'activo' };
    });
  }

  /* Deja cada colección del contrato como lista. Los medios nunca quedan vacíos: apagar uno es estado «inactivo»,
     así que una lista vacía es un dato que falta, y se ponen los de fábrica (si no, el efectivo desaparece). */
  function completar(cols) {
    const c = cols && typeof cols === 'object' ? cols : {};
    for (const col of colecciones()) {
      if (col === 'medios' && !(Array.isArray(c.medios) && c.medios.length)) c.medios = mediosDeFabrica();
      else if (!Array.isArray(c[col])) c[col] = [];
    }
    return c;
  }

  // Lo guardado → sus colecciones, si trae cada colección del contrato como lista; si no (vacío, dañado o de una
  // versión vieja de la maqueta, sin «medios» o sin «reversos»), null. Lee también la forma { colecciones }.
  function desdeTexto(texto) {
    if (texto == null) return null;
    let g;
    try {
      g = JSON.parse(texto);
    } catch {
      return null;
    }
    const cols = g && typeof g === 'object' && g.colecciones && typeof g.colecciones === 'object' ? g.colecciones : g;
    const sirve = cols && typeof cols === 'object' && !Array.isArray(cols) && colecciones().every((col) => Array.isArray(cols[col]));
    return sirve ? cols : null;
  }

  // El aviso que se muestra al arrancar, si los datos guardados no servían o no hay espacio.
  let avisoAlArrancar = null;
  // Sin espacio en el navegador, esta visita trabaja solo en la memoria: lo guardado antes queda donde estaba.
  let soloEnMemoria = false;
  const SIN_ESPACIO = 'Este navegador no tiene más espacio. Lo que haga ahora no se guarda.';
  // Aparta un texto en la primera llave de respaldo libre (coddvisor-respaldo-basico-1, -2…).
  function apartar(texto) {
    let n = 1;
    while (almacen.getItem(`${LLAVE_RESPALDO}-${n}`) != null) n++;
    almacen.setItem(`${LLAVE_RESPALDO}-${n}`, texto);
  }
  function cargar() {
    const params = new URLSearchParams(location.search);
    if (params.has('limpio')) {
      // ?limpio vale una vez: se quita de la dirección para que recargar no borre lo nuevo.
      almacen.removeItem(LLAVE);
      params.delete('limpio');
      const resto = params.toString();
      history.replaceState(null, '', `${location.pathname}${resto ? `?${resto}` : ''}${location.hash}`);
    }
    const texto = almacen.getItem(LLAVE);
    const cols = desdeTexto(texto);
    if (cols) {
      datos = completar(cols);
      return;
    }
    datos = completar(D.ejemplo(C.ahora()));
    if (texto != null) {
      // No sirven: se apartan sin perderlos (nada se borra) y vuelven los de ejemplo al día. Si no hay espacio para
      // apartarlos, se quedan donde están y esta visita no guarda nada.
      try {
        apartar(texto);
      } catch (e) {
        console.error(e);
        soloEnMemoria = true;
        avisoAlArrancar = SIN_ESPACIO;
        return;
      }
      avisoAlArrancar = 'Pusimos los datos de ejemplo al día.';
    }
    try {
      escribir();
    } catch (e) {
      // Lo de antes ya está apartado (o no había nada): se quita para hacer lugar y se intenta una vez más.
      console.error(e);
      try {
        almacen.removeItem(LLAVE);
        escribir();
      } catch (e2) {
        console.error(e2);
        soloEnMemoria = true;
        avisoAlArrancar = SIN_ESPACIO;
      }
    }
  }
  // Cuántas veces cambiaron los datos: «Deshacer» revisa que nada cambió después.
  let cambios = 0;
  // Escribe todos los datos (o los que llegan) en el almacén. Si no caben, lanza y no cuenta un cambio.
  function escribir(d) {
    if (!soloEnMemoria) almacen.setItem(LLAVE, JSON.stringify(d || datos));
    cambios++;
  }

  // El archivo que llamó a C.guardar, para revisar que escribe solo lo suyo.
  // El archivo que llamó a C.guardar: el primero de la pila que no es nucleo.js, o «(sin archivo)».
  function quienLlama() {
    const pila = String(new Error().stack || '').split('\n');
    for (const linea of pila) {
      const m = linea.match(/([^/\s()]+\.m?js)(?:\?[^\s:()]*)?:\d+:\d+/);
      if (m && m[1] !== 'nucleo.js') return m[1];
    }
    return '(sin archivo)';
  }

  // C.lista(col, { todas }) → las filas no eliminadas de una colección; con { todas: true } (o { todos: true }), todas.
  C.lista = function (col, opciones) {
    const filas = datos[col] || [];
    return opciones && (opciones.todas || opciones.todos) ? filas.slice() : filas.filter((f) => f.estado !== 'eliminado');
  };
  // C.buscar(col, id) → la fila con ese id, también una eliminada, o null.
  C.buscar = function (col, id) {
    return (datos[col] || []).find((f) => f.id === id) || null;
  };
  /* C.nuevoId(col) → un id que esa colección no usa: el prefijo y el ancho de sus ids («v-000124» después de
     «v-000123»). Una colección vacía usa D.prefijos[col] si datos.js lo trae, o la inicial de la colección («r-1»). */
  C.nuevoId = function (col) {
    const filas = (datos && datos[col]) || [];
    const ultimo = filas.map((f) => String(f.id).match(/^(.*?)(\d+)$/)).filter(Boolean).pop();
    const prefijo = ultimo ? ultimo[1] : `${(D.prefijos && D.prefijos[col]) || col.charAt(0)}-`;
    const ancho = ultimo ? ultimo[2].length : 1;
    const usados = filas.map((f) => String(f.id)).filter((id) => id.startsWith(prefijo)).map((id) => Number(id.slice(prefijo.length)) || 0);
    return prefijo + String(Math.max(0, ...usados) + 1).padStart(ancho, '0');
  };
  // C.siguienteNumero(col) → el número correlativo que sigue (el mayor «numero» + 1, desde 1).
  C.siguienteNumero = function (col) {
    return Math.max(0, ...(datos[col] || []).map((f) => f.numero || 0)) + 1;
  };
  /* C.guardar(col, fila) → la fila guardada. Agrega o reemplaza por id, guarda y avisa a C.alCambiar. Nada se
     borra: eliminar es guardar estado «eliminado». Solo escribe el dueño (D.duenos[col], una lista de archivos):
     otro archivo hace console.error('Dueño: …') y lanza un error sin guardar. Sin id, C.nuevoId; sin estado,
     «activo»; sin por, C.persona(). */
  // Los montos del contrato van en céntimos enteros, nunca negativos (PLAN.md, «El contrato»), en la fila y en sus
  // listas (cobros, devoluciones, líneas). Son nombres del contrato, no valores del negocio.
  // «contado» no está: lo que se cuenta de un medio puede quedar bajo cero (se devolvió más de lo que entró).
  const CAMPOS_DE_MONTO = ['monto', 'fondo', 'total', 'precio', 'costo', 'recibido', 'vuelto'];
  // La primera falta de forma de una fila (un monto con decimales, en texto o negativo; un número que no es número), o null.
  function faltaDeForma(valor, campo) {
    if (Array.isArray(valor)) {
      for (const x of valor) {
        const f = faltaDeForma(x, campo);
        if (f) return f;
      }
      return null;
    }
    if (valor && typeof valor === 'object') {
      for (const k of Object.keys(valor)) {
        const f = faltaDeForma(valor[k], CAMPOS_DE_MONTO.includes(campo) ? campo : k);
        if (f) return f;
      }
      return null;
    }
    if (typeof valor === 'number' && !Number.isFinite(valor)) return `«${campo}» no es un número`;
    if (CAMPOS_DE_MONTO.includes(campo) && valor != null && !(Number.isInteger(valor) && valor >= 0)) {
      return `«${campo}» es un monto: céntimos enteros, sin decimales ni signo; llegó ${JSON.stringify(valor)}`;
    }
    return null;
  }

  C.guardar = function (col, fila) {
    const archivo = quienLlama();
    const duenos = [].concat(D.duenos[col] || []);
    if (!duenos.includes(archivo)) {
      const texto = `Dueño: ${archivo} no escribe ${col}`;
      console.error(texto);
      throw new Error(texto);
    }
    if (!['activo', 'inactivo', 'eliminado'].includes(fila.estado == null ? 'activo' : fila.estado)) {
      throw new Error(`C.guardar: el estado es activo, inactivo o eliminado; llegó «${fila.estado}». El ciclo de vida va en «situacion».`);
    }
    const falta = faltaDeForma(fila, '');
    if (falta) throw new Error(`C.guardar(${col}): ${falta}.`);
    const copia = Object.assign({ estado: 'activo', por: C.persona() }, fila);
    if (!copia.id) copia.id = C.nuevoId(col);
    if (col === 'turnos' && copia.situacion === 'abierta' && copia.estado !== 'eliminado') {
      const otro = C.lista('turnos').find((t) => t.situacion === 'abierta' && t.id !== copia.id);
      if (otro) throw new Error(`C.guardar(turnos): ya está abierto ${otro.id}; una caja se abre cuando la otra se cerró.`);
    }
    // Se arma la lista nueva y se escribe; si el navegador no la guarda (sin espacio), la memoria queda como estaba.
    const antes = datos[col] || [];
    const lista = antes.slice();
    const i = lista.findIndex((f) => f.id === copia.id);
    if (i >= 0) lista[i] = copia;
    else lista.push(copia);
    datos[col] = lista;
    try {
      escribir();
    } catch (e) {
      datos[col] = antes;
      console.error(e);
      C.avisar(NO_SE_GUARDO, { icono: 'alert' });
      throw e;
    }
    avisarCambio(col);
    return copia;
  };

  const NO_SE_GUARDO = 'No se pudo guardar: este navegador no tiene más espacio para la maqueta.';
  // Cambia todos los datos de una vez: primero escribe; si se pudo, los usa, avisa y vuelve a dibujar. → true o false.
  function reemplazarTodo(cols) {
    const nuevos = completar(cols);
    try {
      escribir(nuevos);
    } catch (e) {
      console.error(e);
      C.avisar(NO_SE_GUARDO, { icono: 'alert' });
      return false;
    }
    datos = nuevos;
    avisarCambio('todas');
    pintar();
    return true;
  }
  // C.datosDeEjemplo() → true si se guardó. Pone los datos de ejemplo de datos.js, contados desde C.ahora().
  C.datosDeEjemplo = function () {
    return reemplazarTodo(D.ejemplo(C.ahora()));
  };
  // C.empezarDeCero() → true si se guardó. Deja todo vacío, salvo las reglas y los medios de cobro de fábrica.
  C.empezarDeCero = function () {
    const cols = {};
    for (const col of colecciones()) cols[col] = [];
    cols.reglas = reglasDeFabrica();
    cols.medios = mediosDeFabrica();
    return reemplazarTodo(cols);
  };

  // ---------- La caja, para todos ----------

  // Las filas activas de una colección (lo inactivo no cuenta en la caja ni en los reportes).
  const activas = (col) => (datos[col] || []).filter((f) => (f.estado || 'activo') === 'activo');

  // C.turnoAbierto() → el turno con situacion «abierta», o null.
  C.turnoAbierto = function () {
    return C.lista('turnos').find((t) => t.situacion === 'abierta') || null;
  };
  // C.ventasDelTurno(id) → las ventas no eliminadas de ese turno.
  C.ventasDelTurno = function (turnoId) {
    return C.lista('ventas').filter((v) => v.turno === turnoId);
  };
  // C.reversosDelTurno(id) → los reversos activos que cayeron en ese turno (el abierto al anular).
  C.reversosDelTurno = function (turnoId) {
    return activas('reversos').filter((r) => r.turno === turnoId);
  };
  // C.gastosDelTurno(id) → los gastos «registrado» que salieron de la caja de ese turno.
  C.gastosDelTurno = function (turnoId) {
    return C.lista('gastos').filter((g) => g.turno === turnoId && g.situacion === 'registrado');
  };
  // C.movimientosDelTurno(id) → las entradas y salidas no eliminadas de ese turno.
  C.movimientosDelTurno = function (turnoId) {
    return C.lista('movimientos').filter((m) => m.turno === turnoId);
  };
  // C.reversoDe(idVenta) → el reverso activo de esa venta (el más nuevo), o null. Con reverso, la venta está anulada.
  C.reversoDe = function (idVenta) {
    // A igual fecha rige el guardado después.
    let rige = null;
    for (const r of activas('reversos')) if (r.venta === idVenta && (!rige || (r.fecha || 0) >= (rige.fecha || 0))) rige = r;
    return rige;
  };

  /* C.esperadoEnCaja(id) → { esperadoPorMedio: { <medio>: monto }, total, ... } de un turno. Para los medios que caen en
     la caja (caeEn «caja»): fondo + lo cobrado − lo devuelto en los reversos del turno + entradas − salidas −
     gastos. Para los demás: lo cobrado menos lo devuelto en ese medio. Nunca se pregunta por el id de un medio.
     Además: fondo, ventas (cuántas sin anular), ventasEfectivo (lo cobrado neto en la caja), devuelto, entradas,
     salidas, gastos, cobrado (por medio, sin fondo ni movimientos) y efectivo (lo que debe haber en la caja).
     cobrado es lo cobrado en las ventas de este turno menos lo devuelto de esas mismas ventas: lo devuelto de una venta
     de otro turno resta de lo que debe haber aquí (esperadoPorMedio, efectivo), pero no de lo cobrado aquí, que nunca
     queda en negativo. (Revisión independiente del 11-dic-2026, parte 3, A1: antes restaba también de cobrado, y una
     caja sin ventas decía «Cobrado en esta caja: −S/ 5.00» y pedía revisar «Yape −S/ 70.00» al cerrar.)
     porMedio es lo mismo que cobrado: así lo usa caja.js de B desde el Paso 0, y no se le cambia el sentido. */
  C.esperadoEnCaja = function (turnoId) {
    const t = C.buscar('turnos', turnoId);
    const enCaja = (id) => C.medio(id).caeEn === 'caja';
    const caja = (C.medios().find((m) => m.caeEn === 'caja') || todosLosMedios().find((m) => m.caeEn === 'caja') || {}).id;
    const r = { fondo: t ? t.fondo || 0 : 0, ventas: 0, ventasEfectivo: 0, devuelto: 0, entradas: 0, salidas: 0, gastos: 0, cobrado: {}, esperadoPorMedio: {}, efectivo: 0, total: 0 };
    for (const m of C.medios()) { r.esperadoPorMedio[m.id] = 0; r.cobrado[m.id] = 0; }
    const sumar = (medio, monto, cobrado = true) => {
      r.esperadoPorMedio[medio] = (r.esperadoPorMedio[medio] || 0) + monto;
      if (cobrado) r.cobrado[medio] = (r.cobrado[medio] || 0) + monto;
      if (enCaja(medio)) r.ventasEfectivo += monto;
    };
    // Las ventas de este turno: lo devuelto de ellas resta también de lo cobrado aquí
    const propias = new Set();
    for (const v of activas('ventas')) {
      if (v.turno !== turnoId || (v.situacion && v.situacion !== 'cobrada')) continue;
      propias.add(v.id);
      if (!C.reversoDe(v.id)) r.ventas++;
      for (const c of v.cobros || []) sumar(c.medio, c.monto || 0);
    }
    for (const x of C.reversosDelTurno(turnoId)) {
      // Una venta se anula una vez: si quedaron dos reversos, cuenta solo el que rige (C.reversoDe).
      const rige = C.reversoDe(x.venta);
      if (!rige || rige.id !== x.id) continue;
      for (const d of x.devoluciones || []) {
        sumar(d.medio, -(d.monto || 0), propias.has(x.venta));
        if (enCaja(d.medio)) r.devuelto += d.monto || 0;
      }
    }
    for (const m of activas('movimientos')) {
      if (m.turno !== turnoId) continue;
      if (m.tipo === 'entrada') r.entradas += m.monto || 0;
      else if (m.tipo === 'salida') r.salidas += m.monto || 0;
      else console.error(`El movimiento ${m.id} tiene tipo «${m.tipo}»: solo «entrada» o «salida». No se cuenta.`);
    }
    const gastosPorMedio = {};
    for (const g of activas('gastos')) {
      if (g.turno !== turnoId || g.situacion !== 'registrado') continue;
      r.gastos += g.monto || 0;
      const de = enCaja(g.medio) ? g.medio : caja;
      gastosPorMedio[de] = (gastosPorMedio[de] || 0) + (g.monto || 0);
    }
    if (caja) r.esperadoPorMedio[caja] = (r.esperadoPorMedio[caja] || 0) + r.fondo + r.entradas - r.salidas;
    for (const id of Object.keys(gastosPorMedio)) if (id !== 'undefined') r.esperadoPorMedio[id] = (r.esperadoPorMedio[id] || 0) - gastosPorMedio[id];
    for (const id of Object.keys(r.esperadoPorMedio)) {
      r.total += r.esperadoPorMedio[id];
      if (enCaja(id)) r.efectivo += r.esperadoPorMedio[id];
    }
    r.porMedio = r.cobrado;
    return r;
  };

  // ---------- Los medios de cobro (la colección «medios», que escribe ajustes.js) ----------

  const porOrden = (a, b) => (a.orden || 0) - (b.orden || 0);
  // Un medio con caeEnCaja, que todavía leen caja.js y gastos.js (contrato viejo); lo nuevo pregunta por caeEn. Lleva
  // también su ícono, el de dónde cae (D.iconosDeMedio): no se guarda en la colección.
  const iconoPorDestino = (caeEn) => (D.iconosDeMedio || {})[caeEn] || (D.iconosDeMedio || {}).cuenta || 'banknote';
  const conCompatibilidad = (m) => Object.assign({}, m, { caeEnCaja: m.caeEn === 'caja', icono: m.icono || iconoPorDestino(m.caeEn) });
  function todosLosMedios() {
    const guardados = datos && Array.isArray(datos.medios) ? datos.medios : [];
    return (guardados.length ? guardados : mediosDeFabrica()).slice().sort(porOrden);
  }
  // C.medios() → los medios prendidos (estado «activo»), en su orden: los que se ofrecen al cobrar.
  C.medios = function () {
    return todosLosMedios().filter((m) => (m.estado || 'activo') === 'activo').map(conCompatibilidad);
  };
  // C.medio(id) → cualquier medio, también uno apagado (para el historial y los reportes). Uno desconocido cae en la cuenta.
  C.medio = function (id) {
    const m = todosLosMedios().find((x) => x.id === id);
    return conCompatibilidad(m || { id, nombre: String(id == null ? '' : id), caeEn: 'cuenta', seApaga: true, orden: 0, estado: 'inactivo' });
  };
  // C.iconoDelMedio(id) → el nombre del ícono del medio (para C.icono): el que traiga el medio o, si no trae ninguno,
  // el de su destino de fábrica según caeEn (D.iconosDeMedio): el billete en la caja, el celular en una cuenta o un
  // aplicativo. Nunca pregunta por el id.
  C.iconoDelMedio = function (id) {
    return C.medio(id).icono;
  };
  // C.iconoDeCategoria(nombre) → el ícono del rubro de una categoría de producto (D.iconosDeCategoria); sin uno
  // propio, el de los productos.
  C.iconoDeCategoria = function (nombre) {
    return (D.iconosDeCategoria || {})[nombre] || 'package';
  };
  // C.tinteDeCategoria(nombre) → el tinte del cuadro de una categoría de producto (D.tintesDeCategoria): un nombre de
  // la lista cerrada D.tintes, que es la clase .tinte--<nombre> de estilo.css. Sin tinte, o con uno que no está en la
  // lista, null: el cuadro queda en gris.
  C.tinteDeCategoria = function (nombre) {
    const t = (D.tintesDeCategoria || {})[nombre];
    return (D.tintes || []).includes(t) ? t : null;
  };
  // C.tonoDelMedio(id) → el tono del mosaico de un medio, según dónde cae (D.tonosDeMedio): «entra» (verde) el
  // efectivo de la caja, «cuenta» (índigo) lo que cae en una cuenta o un aplicativo. Nunca pregunta por el id.
  C.tonoDelMedio = function (id) {
    return (D.tonosDeMedio || {})[C.medio(id).caeEn] || 'cuenta';
  };
  // C.tipoDeGasto(id) → el tipo de lo que se paga (D.tiposDeGasto): { id, nombre, plural, icono, tono }. Gastos y
  // compras, Reportes y la Caja lo nombran y lo dibujan con esto, nunca por su cuenta, y lo leen cada vez que dibujan.
  // Uno que no está se nombra por su id, sin tono y con el ícono de lo que se paga: la pantalla no se rompe.
  C.tipoDeGasto = function (id) {
    const t = (D.tiposDeGasto || []).find((x) => x.id === id);
    if (t) return Object.assign({}, t);
    const nombre = String(id == null ? '' : id);
    return { id, nombre, plural: nombre, icono: 'shopping-bag', tono: null };
  };
  // C.mosaico(icono, tono) → el ícono en su cuadro de color. El tono dice qué cuenta la cifra, igual en todas las
  // pantallas: «entra» (verde) el dinero que entra, «cuenta» (índigo) lo cobrado en una cuenta o un aplicativo,
  // «sale» (amarillo) lo que sale, «anulado» (rojo) lo anulado; sin tono, azul, lo demás. El color nunca dice nada
  // solo: la etiqueta de la cifra lo dice (EX-18).
  C.mosaico = function (icono, tono) {
    return `<span class="icono-mosaico${tono ? ` icono-mosaico--${tono}` : ''}">${C.icono(icono)}</span>`;
  };

  // ---------- Plan, régimen y reglas ----------

  // C.negocio() → el negocio de datos.js con los nombres de su régimen y su plan, y su país (paisNombre, moneda, idioma, zona, inicioSemana).
  C.negocio = function () {
    const p = pais();
    return Object.assign({}, D.negocio, {
      regimenNombre: D.regimenes[D.negocio.regimen].nombre,
      planNombre: D.planes[D.negocio.plan].nombre,
      paisNombre: p.nombre, moneda: p.moneda, idioma: p.idioma, zona: p.zona, inicioSemana: p.inicioSemana,
    });
  };
  /** Si el plan y el régimen del negocio traen una función. Nunca se pregunta por el nombre del plan. */
  C.tiene = function (funcion) {
    const plan = D.planes[D.negocio.plan];
    const reg = D.regimenes[D.negocio.regimen];
    if ((reg.apaga || []).includes(funcion)) return false;
    return plan.funciones.includes(funcion) || (reg.prende || []).includes(funcion);
  };
  // C.persona() → el id de quien atiende, para el campo «por» de cada fila.
  C.persona = function () {
    return D.negocio.persona || (D.personas && D.personas[0] ? D.personas[0].id : null);
  };
  /** La regla que rige hoy (la última fila), o su valor de fábrica. */
  // C.regla(nombre, cuando) → el valor de la última fila activa de esa regla con desde <= cuando (sin cuando,
  // C.ahora()), o el de fábrica. Con cuando, rige la regla de la fecha del hecho, no la de hoy.
  C.regla = function (nombre, cuando) {
    const ahora = Number.isFinite(cuando) ? cuando : C.ahora();
    const filas = activas('reglas').filter((f) => f.regla === nombre && (f.desde == null || f.desde <= ahora));
    // A igual fecha rige la que se guardó después (el orden de la colección).
    filas.sort((a, b) => (a.desde || 0) - (b.desde || 0));
    if (filas.length) return filas[filas.length - 1].valor;
    const def = (D.reglasDeFabrica || {})[nombre];
    return def && typeof def === 'object' && 'valor' in def ? def.valor : def;
  };

  // ---------- Pantallas y rutas ----------

  /* C.ruta(patron, { titulo, dibujar(contenedor, parametros), lista }) → nada. Registra una pantalla; lista: true
     dice que muestra una lista de registros, que va en una tabla (EX-29), y deja document.body.dataset.lista en «si». Un patrón sin «:»
     ('#caja') recibe también lo que va después de «#caja/», como texto (o null). Uno con «:» ('#ventas/:id',
     '#reportes/:pestana') recibe { id } o { pestana }. dibujar puede devolver una promesa. */
  C.ruta = function (patron, def) {
    rutas[patron] = def;
  };
  // C.rutas() → [{ patron, lista }]: una fila por cada pantalla registrada; lista dice si muestra una lista (EX-29).
  C.rutas = function () {
    return Object.keys(rutas).map((patron) => ({ patron, lista: Boolean(rutas[patron].lista) }));
  };
  // C.ir(ruta, { reemplazar }) → nada. Abre esa ruta; con reemplazar, sin dejar la anterior en el historial.
  C.ir = function (ruta, opciones) {
    if (opciones && opciones.reemplazar) {
      history.replaceState(null, '', ruta);
      pintar();
    } else if (location.hash === ruta) pintar();
    else location.hash = ruta;
  };
  // C.alCambiar(fn) → una función para soltarlo. fn(colecciones) corre después de los cambios a los datos, una vez por tanda.
  C.alCambiar = function (fn) {
    oyentes.push(fn);
    return () => {
      const i = oyentes.indexOf(fn);
      if (i >= 0) oyentes.splice(i, 1);
    };
  };
  let cambiadas = null;
  function avisarCambio(col) {
    if (cambiadas) {
      if (!cambiadas.includes(col)) cambiadas.push(col);
      return;
    }
    cambiadas = [col];
    queueMicrotask(() => {
      const cols = cambiadas;
      cambiadas = null;
      for (const fn of oyentes.slice()) {
        try {
          fn(cols);
        } catch (e) {
          console.error(e);
        }
      }
      pintarMenu();
    });
  }

  // La ruta de la dirección: base es su primera parte (la del menú), param lo que sigue.
  function rutaActual() {
    const hash = decodeURIComponent(location.hash || '');
    const [base, ...resto] = hash.slice(1).split('/');
    return { hash, base: `#${base}`, param: resto.join('/') || null };
  }
  // C.rutaActual() → la ruta abierta, como «#ventas/v-000003».
  C.rutaActual = () => rutaActual().hash;

  // La pantalla registrada para una dirección y lo que recibe su dibujar.
  function buscarRuta(hash, base, param) {
    if (rutas[hash] && !hash.includes('/:')) return { def: rutas[hash], arg: null };
    const partes = hash.split('/');
    for (const patron of Object.keys(rutas)) {
      if (!patron.includes('/:')) continue;
      const p = patron.split('/');
      if (p.length !== partes.length) continue;
      const params = {};
      if (p.every((x, i) => (x.startsWith(':') ? ((params[x.slice(1)] = partes[i]), true) : x === partes[i]))) return { def: rutas[patron], arg: params };
    }
    if (rutas[base]) return { def: rutas[base], arg: param };
    return null;
  }

  // Las filas del menú que se muestran: el plan y el régimen las traen y, si tienen regla, está prendida.
  function menuVisible() {
    return D.menu.filter((m) => C.tiene(m.funcion) && (!m.regla || C.regla(m.regla)));
  }
  // C.nombreDe(ruta) → el nombre de la fila del menú de esa ruta (por su primera parte), o ''.
  C.nombreDe = function (ruta) {
    const base = `#${String(ruta || '').replace(/^#/, '').split('/')[0]}`;
    const fila = D.menu.find((m) => m.ruta === base);
    return fila ? fila.nombre : '';
  };
  const primeraRuta = () => (menuVisible()[0] || D.menu[0]).ruta;
  // En la barra de abajo del celular caben cuatro filas y un lugar más: «Más», o la cuenta si no hay «Más» (EX-26).
  const LUGARES_ABAJO = 4;

  /* C.repartirEnLaBarra(filas) → { abajo, resto }. Qué filas van en la barra de abajo y cuáles en «Más», en el orden del
     menú. Con cuatro o menos van todas abajo, también la del pie, y no hay «Más». Con más de cuatro, las marcadas para
     el celular (las cuatro primeras, si son más) y, si son menos, las siguientes de trabajo (no del pie) hasta cuatro.
     Es el reparto de «La web arranca» (plan, fila 11). Ejemplo: con siete filas y cuatro marcadas, esas cuatro abajo. */
  C.repartirEnLaBarra = function (filas) {
    if (filas.length <= LUGARES_ABAJO) return { abajo: filas.slice(), resto: [] };
    const elegidas = filas.filter((m) => m.celular).slice(0, LUGARES_ABAJO);
    for (const m of filas) {
      if (elegidas.length >= LUGARES_ABAJO) break;
      if (!m.pie && !elegidas.includes(m)) elegidas.push(m);
    }
    return { abajo: filas.filter((m) => elegidas.includes(m)), resto: filas.filter((m) => !elegidas.includes(m)) };
  };

  function pintarMenu() {
    const { base } = rutaActual();
    const items = menuVisible();
    const marca = (m) => (m.ruta === base ? ' aria-current="page"' : '');
    const lateral = document.querySelector('.lateral__menu');
    if (lateral) {
      const enlace = (m) => `<a href="${m.ruta}" class="lateral__item"${marca(m)}>${C.icono(m.icono)}<span>${C.esc(m.nombre)}</span></a>`;
      const pie = items.filter((m) => m.pie);
      lateral.innerHTML = `<div class="lateral__grupo">${items.filter((m) => !m.pie).map(enlace).join('')}</div>`
        + (pie.length ? `<div class="lateral__grupo lateral__pie">${pie.map(enlace).join('')}</div>` : '');
    }
    const barra = document.querySelector('.barra');
    if (barra) {
      const { abajo, resto } = C.repartirEnLaBarra(items);
      // La cuenta es el último lugar de la barra. Con «Más», va al final de «Más»: con seis lugares, a 375 px «Historial
      // de ventas» no cabe en dos renglones (medido el 22-dic-2026; plan de «La web arranca», D10).
      const cuentaAbajo = resto.length === 0;
      // Una pantalla sin fila a la vista marca la cuenta, o «Más» si la cuenta está adentro: siempre una, y solo una (EX-26)
      const sinFila = !items.some((m) => m.ruta === base);
      const enResto = resto.some((m) => m.ruta === base) || (sinFila && !cuentaAbajo);
      const abrirCuenta = () => {
        C.modal({
          titulo: 'Su cuenta',
          // La maqueta no tiene cuentas: el panel dice qué va ahí en el sistema
          cuerpo: `<p>${C.esc(C.negocio().nombre)}</p><p>En el sistema, aquí van su nombre, «Cambiar de negocio» si trabaja en dos o más, y «Salir». La maqueta no tiene cuentas.</p>`,
        });
      };
      // Con el mismo nombre de su fila (EX-22): si no cabe en un renglón, va en dos (estilo.css, .barra__item)
      barra.innerHTML = abajo.map((m) => `<a href="${m.ruta}" class="barra__item"${marca(m)}>${C.icono(m.icono)}<span>${C.esc(m.nombre)}</span></a>`).join('')
        + (resto.length ? `<button type="button" class="barra__item" data-accion="mas"${enResto ? ' aria-current="page"' : ''}>${C.icono('menu')}<span>Más</span></button>` : '')
        + (cuentaAbajo ? `<button type="button" class="barra__item" data-accion="cuenta" aria-haspopup="dialog"${sinFila ? ' aria-current="page"' : ''}>${C.icono('circle-user')}<span>Cuenta</span></button>` : '');
      const cuenta = barra.querySelector('[data-accion="cuenta"]');
      if (cuenta) cuenta.onclick = abrirCuenta;
      const mas = barra.querySelector('[data-accion="mas"]');
      if (mas) {
        mas.onclick = () => {
          const m = C.modal({
            titulo: 'Más',
            cuerpo: `<nav class="lista-mas" aria-label="Más">${resto.map((x) => `<a href="${x.ruta}" class="fila fila--enlace"${marca(x)}><span class="fila__ico">${C.icono(x.icono)}</span><span class="fila__texto"><strong>${C.esc(x.nombre)}</strong></span>${C.icono('chevron-right')}</a>`).join('')}`
              + `<button type="button" class="fila" data-accion="cuenta"${sinFila ? ' aria-current="page"' : ''}><span class="fila__ico">${C.icono('circle-user')}</span><span class="fila__texto"><strong>Cuenta</strong></span>${C.icono('chevron-right')}</button></nav>`,
          });
          m.el.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => m.cerrar()));
          m.el.querySelector('[data-accion="cuenta"]').addEventListener('click', () => {
            m.cerrar();
            abrirCuenta();
          });
        };
      }
    }
  }

  // La pantalla dibujada la última vez: si es la misma (otra pestaña, otra píldora, un repintar), no sube.
  let pantallaPintada = null;
  function pintar() {
    const app = document.querySelector('.contenido');
    if (!app) return;
    document.body.dataset.listo = 'no';
    let { hash, base, param } = rutaActual();
    if (!hash || hash === '#') {
      history.replaceState(null, '', primeraRuta());
      ({ hash, base, param } = rutaActual());
    }
    const fila = D.menu.find((m) => m.ruta === base);
    let encontrada = buscarRuta(hash, base, param);
    if (!encontrada && !fila) {
      // Una ruta que no existe: se avisa y se vuelve a la primera del menú.
      C.avisar('Esa pantalla no existe. Volvió al inicio.', { icono: 'info' });
      C.ir(primeraRuta(), { reemplazar: true });
      return;
    }
    if (fila && !menuVisible().includes(fila)) {
      // Una fila que el plan, el régimen o una regla apagó.
      const ajustes = D.menu.find((m) => m.pie && menuVisible().includes(m));
      encontrada = { arg: null, def: { dibujar(el) {
        el.innerHTML = `<div class="pagina pagina--angosta">${C.vacio({ icono: 'lock', titulo: `${fila.nombre} está apagada`, texto: fila.regla && ajustes ? `Puede prenderla en ${ajustes.nombre}.` : 'Su plan no la trae.', accion: fila.regla && ajustes ? { texto: `Ir a ${ajustes.nombre}`, ruta: ajustes.ruta } : { texto: 'Volver al inicio', ruta: primeraRuta() } })}</div>`;
      } } };
    }
    if (!encontrada) {
      encontrada = { arg: null, def: { dibujar(el) {
        el.innerHTML = `<div class="pagina pagina--angosta"><div class="cabeza"><div class="cabeza__titulo"><h1>${C.esc(fila.nombre)}</h1></div></div>${C.vacio({ icono: fila.icono, titulo: fila.nombre, texto: 'Esta pantalla todavía se está construyendo.' })}</div>`;
      } } };
    }
    // EX-22: la pestaña del navegador dice el nombre de la fila del menú.
    document.title = `${fila ? fila.nombre : encontrada.def.titulo || 'Coddvisor'} | Coddvisor`;
    // El menú primero: queda bien marcado aunque la pantalla falle.
    pintarMenu();
    document.querySelectorAll('#capas .modal-fondo').forEach((m) => m.remove());
    const misma = encontrada.def === pantallaPintada;
    pantallaPintada = encontrada.def;
    const y = misma ? app.scrollTop : 0;
    const yVentana = misma ? window.scrollY : 0;
    app.innerHTML = '';
    // EX-29: la pantalla que muestra una lista lo declara (lista: true) y lo dice en el cuerpo, para las pruebas.
    document.body.dataset.lista = encontrada.def.lista ? 'si' : 'no';
    const listo = () => {
      app.scrollTop = y;
      if (window.scrollTo && window.scrollY !== yVentana) window.scrollTo(0, yVentana);
      moverMarcas(true);
      document.body.dataset.listo = 'si';
    };
    let r;
    try {
      r = encontrada.def.dibujar(app, encontrada.arg);
    } catch (e) {
      console.error(e);
      app.innerHTML = C.vacio({ icono: 'alert', titulo: 'Esta pantalla no se pudo abrir', texto: 'Vuelva a intentarlo en un momento.' });
    }
    if (r && typeof r.then === 'function') r.then(listo, (e) => { console.error(e); listo(); });
    else listo();
  }
  // C.repintar() → nada. Vuelve a dibujar la pantalla abierta (también C.redibujar).
  C.repintar = pintar;
  C.redibujar = pintar;

  // ---------- Piezas de pantalla ----------

  // Íconos que la base necesita y que iconos.js no trae (Lucide, licencia ISC).
  const ICONOS_DE_LA_BASE = {
    'trending-down': '<path d="M16 17h6v-6"/><path d="m22 17-8.5-8.5-5 5L2 7"/>',
    'equal': '<line x1="5" x2="19" y1="9" y2="9"/><line x1="5" x2="19" y1="15" y2="15"/>',
    'inbox': '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  'download': '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  };
  // C.icono(nombre) → HTML de un ícono SVG decorativo, que toma el color del texto. Uno que no existe sale como «info».
  C.icono = function (nombre) {
    const juego = window.ICONOS || {};
    const trazo = juego[nombre] || ICONOS_DE_LA_BASE[nombre] || juego.info || '';
    return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${trazo}</svg>`;
  };
  // C.nada() → HTML de la raya «—» apagada: un dato que falta, nunca un cero (EX-19). El lector de pantalla oye «Sin
  // dato»: un aria-label en un span sin rol no se lee, y con role="img" sí (revisión independiente del 11-dic-2026, B8).
  C.nada = function () {
    return '<span class="nada" role="img" aria-label="Sin dato">—</span>';
  };

  /* C.modal({ titulo, cuerpo, acciones, alAbrir, ancho }) → { el, cerrar }. cuerpo es HTML; acciones:
     [{ texto, clase, alTocar(m) }]; alAbrir(nodo del diálogo, m) corre al abrirse. Escape y el fondo lo cierran. */
  C.modal = function ({ titulo, cuerpo, acciones, alAbrir, ancho }) {
    const fondo = document.createElement('div');
    fondo.className = 'modal-fondo';
    fondo.innerHTML = `<div class="modal ${ancho ? 'modal--ancho' : ''}" role="dialog" aria-modal="true" aria-label="${C.esc(titulo)}">
      <header class="modal__cabeza"><h2>${C.esc(titulo)}</h2><button type="button" class="btn-ico" data-cerrar aria-label="Cerrar">${C.icono('x')}</button></header>
      <div class="modal__cuerpo">${cuerpo || ''}</div>
      ${acciones && acciones.length ? `<footer class="modal__pie">${acciones.map((a, i) => `<button type="button" class="btn ${a.clase || 'btn-2'}" data-i="${i}">${C.esc(a.texto)}</button>`).join('')}</footer>` : ''}
    </div>`;
    const antes = document.activeElement;
    document.querySelector('#capas').appendChild(fondo);
    const m = {
      el: fondo,
      cerrar() {
        fondo.remove();
        document.removeEventListener('keydown', tecla);
        if (antes && antes.isConnected && antes.focus) antes.focus({ preventScroll: true });
      },
    };
    function tecla(e) {
      if (e.key === 'Escape' && fondo === [...document.querySelectorAll('#capas .modal-fondo')].pop()) m.cerrar();
    }
    document.addEventListener('keydown', tecla);
    fondo.addEventListener('click', (e) => {
      if (e.target === fondo || e.target.closest('[data-cerrar]')) m.cerrar();
      const b = e.target.closest('.modal__pie [data-i]');
      if (b) acciones[Number(b.dataset.i)].alTocar(m);
    });
    if (alAbrir) alAbrir(fondo.querySelector('.modal'), m);
    const foco = fondo.querySelector('input, select, textarea') || fondo.querySelector('.modal__pie .btn-1') || fondo.querySelector('[data-cerrar]');
    if (foco) foco.focus({ preventScroll: true });
    return m;
  };

  /* C.confirmar({ titulo, texto, si, no }) → una promesa con true (sí) o false (no, o lo cerró). El sí es el botón
     principal de siempre y su texto dice qué pasa («Anular», «Descartar»). Los colores de estado nunca pintan un
     botón (EX-18): «peligro» se acepta y no cambia nada. */
  C.confirmar = function ({ titulo, texto, si, no }) {
    return new Promise((resolver) => {
      let respondio = false;
      const m = C.modal({
        titulo,
        cuerpo: `<p>${C.esc(texto)}</p>`,
        acciones: [
          { texto: no || 'Volver', clase: 'btn-2', alTocar: (x) => { respondio = true; x.cerrar(); resolver(false); } },
          { texto: si || 'Sí', clase: 'btn-1', alTocar: (x) => { respondio = true; x.cerrar(); resolver(true); } },
        ],
      });
      const cerrar = m.cerrar;
      m.cerrar = () => { cerrar(); if (!respondio) resolver(false); };
    });
  };

  // C.avisar(texto, { deshacer, icono }) → nada. Un aviso que flota y se va solo; con deshacer, trae el botón «Deshacer» (EX-11).
  C.avisar = function (texto, opciones) {
    const o = opciones || {};
    const capas = document.querySelector('#capas');
    if (!capas) return;
    capas.querySelectorAll('.aviso-flotante').forEach((x) => x.remove());
    const t = document.createElement('div');
    t.className = 'aviso-flotante';
    t.setAttribute('role', 'status');
    t.innerHTML = `${C.icono(o.icono || 'circle-check')}<span>${C.esc(texto)}</span>${o.deshacer ? '<button type="button" class="aviso-flotante__accion">Deshacer</button>' : ''}`;
    capas.appendChild(t);
    const reloj = setTimeout(() => t.remove(), o.deshacer ? 6000 : 2600);
    if (o.deshacer) {
      t.querySelector('button').onclick = () => {
        clearTimeout(reloj);
        t.remove();
        o.deshacer();
      };
    }
  };

  // C.vacio({ icono, titulo, texto, accion }) → HTML de una pantalla o lista vacía que explica qué hacer (EX-14). accion: { texto, ruta } o HTML.
  C.vacio = function ({ icono, titulo, texto, accion } = {}) {
    const boton = !accion ? '' : typeof accion === 'string' ? accion : `<a class="btn btn-2" href="${C.esc(accion.ruta)}">${C.esc(accion.texto)}</a>`;
    return `<div class="vacio">${C.icono(icono || 'inbox')}<h2>${C.esc(titulo)}</h2>${texto ? `<p>${C.esc(texto)}</p>` : ''}${boton}</div>`;
  };

  /* C.cifra({ etiqueta, valor, nota, grande, comparacion }) → HTML de una cifra con su etiqueta (EX-21: una por
     tarjeta; la tarjeta la pone la pantalla). valor: céntimos (número), HTML ya escrito, o null («—»).
     comparacion: el HTML de C.comparacion. */
  C.cifra = function ({ etiqueta, valor, nota, grande, comparacion }) {
    const v = valor == null ? C.nada() : typeof valor === 'number' ? C.esc(C.soles(valor)) : valor;
    return `<div class="cifra ${grande ? 'cifra--grande' : ''}"><span class="cifra__etiqueta">${C.esc(etiqueta)}</span><span class="cifra__valor">${v}</span>${comparacion || ''}${nota ? `<span class="cifra__nota">${nota}</span>` : ''}</div>`;
  };

  /* C.comparacion(actual, anterior, frente) → HTML de un renglón: «12 % más que el martes pasado», «5 % menos que …»,
     «Igual que …» o «Todavía no hay con qué comparar», con su ícono y en el color del texto (EX-21). frente:
     { con, oculto }. con: contra qué se compara, a la vista («el martes pasado», «la semana pasada»). oculto: lo que
     precisa la comparación y no cabe en el renglón («a la misma hora»): no se ve y el lector de pantalla lo lee
     seguido, después de una coma (.oculto). Sin actual, o sin anterior (o en cero), no hay con qué comparar. (Pedido
     de la persona del 11-dic-2026: «En reportes en los kpis de ventas los veo cargados», y después «Sí, acórtalas».
     Antes decía «Sube 12 % frente al martes pasado a la misma hora», en dos o tres renglones.)
     Con lo de ahora o lo de antes en cero o en negativo no hay porcentaje, que no se entendería («120 % menos»): lo
     dice en palabras. Lo de ahora en cero: «Todavía nada; el jueves pasado, sí». En negativo: frente.negativo, si la
     pantalla sabe qué quiere decir («Devolvió más de lo que cobró»), o «En negativo: no se compara con …». Lo de antes
     en negativo: «No se compara: … quedó en negativo». (Revisión independiente del 11-dic-2026, parte 2, M2.) */
  C.comparacion = function (actual, anterior, frente) {
    const f = frente || {};
    const con = String(f.con || '').trim();
    let icono = 'clock';
    let texto = 'Todavía no hay con qué comparar';
    let oculto = '';
    const negativo = String(f.negativo || '').trim();
    if (actual != null && actual < 0) {
      icono = 'info';
      texto = negativo || `En negativo: no se compara con ${con}`;
    } else if (actual != null && anterior != null && anterior < 0) {
      icono = 'info';
      texto = `No se compara: ${con} quedó en negativo`;
    } else if (actual === 0 && anterior > 0) {
      texto = `Todavía nada; ${con}, sí`;
      oculto = String(f.oculto || '').trim();
    } else if (actual != null && anterior) {
      const cambio = (actual - anterior) / Math.abs(anterior);
      const pct = C.porcentaje(Math.abs(cambio));
      if (pct === C.porcentaje(0)) { icono = 'equal'; texto = `Igual que ${con}`; }
      else if (cambio > 0) { icono = 'trending-up'; texto = `${pct} más que ${con}`; }
      else { icono = 'trending-down'; texto = `${pct} menos que ${con}`; }
      oculto = String(f.oculto || '').trim();
    }
    return `<p class="comparacion">${C.icono(icono)}<span>${C.esc(texto)}</span>${oculto ? `<span class="oculto">, ${C.esc(oculto)}</span>` : ''}</p>`;
  };

  /* C.barras(dias, { titulo, medida }) → HTML de la tarjeta de barras por día de RF-REP-04. dias: [{ fecha (ms),
     valor (céntimos, o null si ese día no hubo) }], del más viejo al más nuevo. Hoy va resaltado y rotulado; ninguna
     cifra sale hasta tocar una barra (o llegar con el teclado), y entonces solo la de ese día; sin dato, «—» (EX-21).
     Lleva un eje con sus líneas de guía, en soles redondos y sin el símbolo; debajo de cada barra, el día de la
     semana y su fecha de C.fecha (en el celular, solo el día); arriba, cuál fue el mejor día, sin su cifra; y al
     pie, «Ver como tabla», que dibuja la tabla de los días solo cuando la persona la abre. medida: el encabezado de
     esa columna, de fábrica «Lo cobrado». */
  const GUIAS_DEL_EJE = 4;
  // El tope del eje: un paso redondo (1, 2 o 5 por una potencia de 10) en soles, de un sol como mínimo
  function escalaDelEje(maxCentimos) {
    const crudo = maxCentimos / 100 / GUIAS_DEL_EJE;
    if (!(crudo > 0)) return { paso: 0, tope: 0 };
    const potencia = Math.pow(10, Math.max(0, Math.floor(Math.log10(crudo))));
    const n = crudo / potencia;
    const paso = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * potencia;
    return { paso, tope: paso * GUIAS_DEL_EJE };
  }
  C.barras = function (dias, opciones) {
    const o = opciones || {};
    const lista = dias || [];
    const hoy = C.inicioDelDia(C.ahora());
    const max = lista.reduce((a, d) => Math.max(a, d.valor || 0), 0);
    const eje = escalaDelEje(max);
    const items = lista.map((d) => {
      const esHoy = d.hoy != null ? Boolean(d.hoy) : C.inicioDelDia(d.fecha) === hoy;
      const sin = d.valor == null;
      const alto = sin || !eje.tope || d.valor <= 0 ? 0 : Math.max(0.02, d.valor / (eje.tope * 100));
      const fecha = C.fecha(d.fecha);
      const conPalabra = !/\d/.test(fecha);
      const cuando = conPalabra ? fecha : `${mayuscula(C.diaSemana(d.fecha))}, ${fecha}`;
      // Hoy dice «Hoy» y nada más; los otros días, el día de la semana y debajo su fecha («Ayer» o 08/12/2026)
      const nombre = esHoy && conPalabra ? fecha : mayuscula(diaCorto(d.fecha));
      const debajo = esHoy && conPalabra ? '' : `<span class="barras__fecha">${C.esc(fecha)}</span>`;
      return `<li><button type="button" class="barras__dia${esHoy ? ' es-hoy' : ''}${sin ? ' sin-dato' : ''}" aria-pressed="false" data-valor="${C.esc(sin ? '' : C.soles(d.valor))}" data-centimos="${sin ? '' : Math.round(d.valor)}" data-fecha="${C.esc(fecha)}" data-cuando="${C.esc(cuando)}" aria-label="${C.esc(cuando)}">`
        + `<span class="barras__pista"><span class="barras__barra" style="--alto:${alto.toFixed(3)}"></span></span>`
        + `<span class="barras__nombre">${C.esc(nombre)}${debajo}</span></button></li>`;
    }).join('');
    const guias = [];
    for (let i = 0; i <= GUIAS_DEL_EJE; i++) guias.push(i);
    const marcasDelEje = eje.tope ? guias.map((i) => `<span style="--y:${i / GUIAS_DEL_EJE}">${C.esc(C.numero(eje.paso * i))}</span>`).join('') : '';
    const lineas = guias.map((i) => `<span style="--y:${i / GUIAS_DEL_EJE}"></span>`).join('');
    // El mejor día se dice con palabras, sin su cifra: la cifra aparece al tocar su barra (RF-REP-04)
    const mejor = lista.reduce((a, d) => (d.valor > 0 && (!a || d.valor > a.valor) ? d : a), null);
    let resumen = 'Toque una barra para ver ese día.';
    if (mejor) {
      const f = C.fecha(mejor.fecha);
      resumen = `El mejor día fue ${/\d/.test(f) ? `el ${C.diaSemana(mejor.fecha)} ${f}` : f.toLowerCase()}. ${resumen}`;
    }
    return `<section class="tarjeta tarjeta-barras" data-medida="${C.esc(o.medida || 'Lo cobrado')}"><h2>${C.esc(o.titulo || 'Los últimos siete días')}</h2>`
      + `<p class="barras__lectura" aria-live="polite"><span class="barras__cifra"></span><span class="barras__cuando">${C.esc(resumen)}</span></p>`
      + '<div class="barras__grafico">'
      + `<div class="barras__eje" aria-hidden="true">${marcasDelEje}</div>`
      + `<div class="barras__area"><div class="barras__guias" aria-hidden="true">${lineas}</div><ol class="barras">${items}</ol></div>`
      + '</div>'
      + `<details class="barras__tabla"><summary>${C.icono('sheet')}<span>Ver como tabla</span>${C.icono('chevron-down')}</summary><div class="barras__tabla-cuerpo"></div></details>`
      + '</section>';
  };

  // Las opciones de pestañas y píldoras: [[valor, texto]] o [{ valor, texto }].
  // Una opción es [valor, texto] o { valor, texto }; las píldoras aceptan además un ícono: [valor, texto, icono].
  const opcionesDe = (opciones) => (opciones || []).map((x) => (Array.isArray(x) ? { valor: x[0], texto: x[1], icono: x[2] } : x));

  /* C.pestanas(grupo, opciones, elegida) → HTML de pestañas de texto que cambian la dirección: cada una lleva a
     '#grupo/valor' (o al valor, si empieza con «#»). Una línea fina debajo; la elegida en el color del texto con su
     marca. Se recorren con las flechas. Ejemplo: C.pestanas('reportes', [['ventas', 'Ventas']], 'ventas'). */
  C.pestanas = function (grupo, opciones, elegida) {
    const ruta = (v) => (String(v).charAt(0) === '#' ? v : `#${grupo}/${v}`);
    return `<div class="pestanas" role="tablist" data-grupo="${C.esc(grupo)}">${opcionesDe(opciones).map((x) => {
      const si = x.valor === elegida;
      return `<a role="tab" href="${C.esc(ruta(x.valor))}" aria-selected="${si}" tabindex="${si ? 0 : -1}">${C.esc(x.texto)}</a>`;
    }).join('')}<span class="pestanas__marca" aria-hidden="true"></span></div>`;
  };

  /* C.pildoras(nombre, opciones, elegida, etiqueta, { ancho, unaFila }) → HTML de radios nativos con forma de píldora
     (RF-REP-04, EX-08): del alto de un control, la elegida rellena en tinta y su marca se mueve solo con transform.
     ancho: en el celular ocupan todo el ancho, cada una su parte (como Hoy, Semana y Mes en Reportes). Una opción
     con ícono ([valor, texto, icono] o { valor, texto, icono }) lo lleva delante del nombre, como los medios de
     cobro (C.iconoDelMedio). Para saber cuál eligió, escuche «change» en un contenedor: evento.target.name === nombre.
     unaFila: con más de cuatro, siguen en una sola fila en el celular, con menos aire a los lados de cada nombre y la
     letra de siempre (estilo.css, .pildoras--una-fila). La usan los períodos (C.elegirPeriodo), de nombres cortos. Con
     cinco, en el celular cada píldora mide su nombre más una parte igual de lo que sobra, y la elegida se rellena en su
     lugar en vez de llevar la marca que viaja: así cada palabra queda a unos 9 px del borde de su relleno. */
  C.pildoras = function (nombre, opciones, elegida, etiqueta, mas) {
    const lista = opcionesDe(opciones);
    const unaFila = Boolean(mas && mas.unaFila);
    const clases = ['pildoras', lista.length > 4 && !unaFila ? 'pildoras--muchas' : '', unaFila ? 'pildoras--una-fila' : '', mas && mas.ancho ? 'pildoras--ancho' : ''].filter(Boolean).join(' ');
    // Más de cuatro no caben en una fila del celular: ahí bajan a otra fila (estilo.css, .pildoras--muchas).
    return `<div class="${clases}" role="radiogroup"${etiqueta ? ` aria-label="${C.esc(etiqueta)}"` : ''} style="--cuantas:${lista.length}">`
      + '<span class="pildoras__marca" aria-hidden="true"></span>'
      + lista.map((x) => `<label class="pildora"><input type="radio" name="${C.esc(nombre)}" value="${C.esc(x.valor)}"${x.valor === elegida ? ' checked' : ''}><span>${x.icono ? C.icono(x.icono) : ''}${C.esc(x.texto)}</span></label>`).join('')
      + '</div>';
  };

  // La marca de las pestañas se desliza de la elegida antes a la nueva, aunque la pantalla se dibuje de nuevo.
  // Con «reducir movimiento», estilo.css no le pone transición.
  const marcas = {};
  function moverMarcas(animar) {
    document.querySelectorAll('#app .pestanas').forEach((t) => {
      const sel = t.querySelector('[aria-selected="true"]');
      const marca = t.querySelector('.pestanas__marca');
      if (!marca) return;
      marca.hidden = !sel;
      if (!sel) return;
      const destino = `translateX(${sel.offsetLeft}px) scaleX(${sel.offsetWidth / 100})`;
      const antes = marcas[t.dataset.grupo];
      marca.style.transition = 'none';
      marca.style.transform = animar && antes ? antes : destino;
      void marca.offsetWidth;
      marca.style.transition = '';
      marca.style.transform = destino;
      marcas[t.dataset.grupo] = destino;
    });
  }
  // C.moverMarcas() → nada. Pone en su lugar la marca de las pestañas si una pantalla las dibuja sin cambiar de ruta.
  C.moverMarcas = () => moverMarcas(false);

  // Tocar una barra muestra la cifra de ese día, solo esa (RF-REP-04, EX-21).
  function leerBarra(boton) {
    const tarjeta = boton.closest('.tarjeta-barras');
    if (!tarjeta) return;
    tarjeta.querySelectorAll('.barras__dia').forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
    tarjeta.querySelector('.barras__cifra').innerHTML = boton.classList.contains('sin-dato') ? C.nada() : C.esc(boton.dataset.valor);
    tarjeta.querySelector('.barras__cuando').textContent = boton.dataset.cuando;
  }
  document.addEventListener('click', (e) => {
    const barra = e.target.closest && e.target.closest('.barras__dia');
    if (barra) leerBarra(barra);
  });
  document.addEventListener('focusin', (e) => {
    const barra = e.target.closest && e.target.closest('.barras__dia');
    if (barra) leerBarra(barra);
  });
  /* «Ver como tabla» dibuja la tabla de los días al abrirse, no antes: cerrada, la tarjeta no escribe ninguna
     cifra (RF-REP-04). Un día por fila, del más nuevo al más viejo, y el total al pie. */
  document.addEventListener('toggle', (e) => {
    const d = e.target;
    if (!d.matches || !d.matches('.barras__tabla')) return;
    const tarjeta = d.closest('.tarjeta-barras');
    const cuerpo = d.querySelector('.barras__tabla-cuerpo');
    if (!tarjeta || !cuerpo) return;
    if (!d.open) { cuerpo.innerHTML = ''; return; }
    const dias = [...tarjeta.querySelectorAll('.barras__dia')].reverse();
    let total = null;
    const filas = dias.map((b) => {
      const c = b.dataset.centimos === '' ? null : Number(b.dataset.centimos);
      if (c != null) total = (total || 0) + c;
      return [C.esc(b.dataset.fecha), c == null ? null : C.soles(c)];
    });
    cuerpo.innerHTML = C.tabla(['Fecha', { titulo: tarjeta.dataset.medida || 'Lo cobrado', der: true }], filas, ['Total', total == null ? null : C.soles(total)], { etiqueta: tarjeta.querySelector('h2').textContent });
  }, true);
  // Las pestañas y las barras se recorren con las flechas, Inicio y Fin.
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest && e.target.closest('.pestanas [role="tab"], .barras__dia');
    if (!el || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const grupo = [...el.closest('.pestanas, .barras').querySelectorAll('[role="tab"], .barras__dia')];
    const i = grupo.indexOf(el);
    const n = grupo.length;
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'ArrowLeft' ? (i - 1 + n) % n : (i + 1) % n;
    e.preventDefault();
    grupo[j].focus();
    if (grupo[j].matches('[role="tab"]')) grupo[j].click();
  });

  /* C.tabla(columnas, filas, pie, opciones) → HTML de una tabla, la única forma de dibujar una lista de registros
     (EX-29). columnas: [{ titulo, der }] o textos; der: true alinea a la derecha (los importes). filas: listas de
     celdas, o { celdas, ruta, clase }: con ruta, tocar la fila abre ese registro (tr.clic) y su primera celda es un
     enlace. Cada celda es HTML; para dos renglones, '<span class="doble">Principal<span>segundo</span></span>'.
     pie: las celdas del total (tfoot), o nada. Una tabla con páginas no lo lleva: su total va arriba, en su cifra.
     opciones: { etiqueta } para quien lee con lector de pantalla; { paginas }: lo que devolvió C.paginas, cuya barra
     va al pie de la tabla, dentro de su caja (sin barra, nada cambia). En el celular es la misma tabla: la primera columna queda fija y las demás corren hacia el lado. El nombre de la
     primera celda va en dos renglones como mucho; si lleva algo debajo, la pantalla puede envolverlo en
     <span class="tabla__nombre"> para que también se corte en dos. Entre una cifra y la palabra corta que la sigue
     («1 L», «500 ml», «2 más») va un espacio duro: el renglón nunca las separa. */
  // Una cifra y la palabra corta que la sigue (hasta cuatro letras y quizá una cifra: «1 L», «6 unid», «2 m2»), en el
  // texto de una celda, no dentro de sus etiquetas
  const CIFRA_Y_UNIDAD = /(\d) (\p{L}{1,4}\p{N}?)(?![\p{L}\p{N}])/gu;
  const juntarCifras = (html) => String(html).split(/(<[^>]*>)/).map((x, i) => (i % 2 ? x : x.replace(CIFRA_Y_UNIDAD, '$1\u00a0$2'))).join('');
  C.tabla = function (columnas, filas, pie, opciones) {
    const o = opciones || {};
    const cols = (columnas || []).map((c) => (typeof c === 'string' ? { titulo: c } : c));
    const clase = (i, extra) => {
      const lista = [cols[i] && cols[i].der ? 'der' : '', cols[i] && cols[i].clase ? cols[i].clase : '', extra || ''].filter(Boolean).join(' ');
      return lista ? ` class="${lista}"` : '';
    };
    const celda = (x) => juntarCifras(x == null ? C.nada() : typeof x === 'object' ? x.html : String(x));
    const cabeza = `<thead><tr>${cols.map((c, i) => `<th scope="col"${clase(i)}>${C.esc(c.titulo)}</th>`).join('')}</tr></thead>`;
    const cuerpo = (filas || []).map((f) => {
      const fila = Array.isArray(f) ? { celdas: f } : f;
      const ruta = fila.ruta ? C.esc(fila.ruta) : '';
      const celdas = fila.celdas.map((x, i) => {
        let html = celda(x);
        if (i === 0 && ruta && !/<a\s/i.test(html)) html = `<a class="fila-enlace" href="${ruta}">${html}</a>`;
        // Un nombre suelto, sin etiquetas: así se corta en dos renglones en el celular (estilo.css, .tabla__nombre)
        else if (i === 0 && !/</.test(html)) html = `<span class="tabla__nombre">${html}</span>`;
        return `<td${clase(i, x && typeof x === 'object' ? x.clase : '')}>${html}</td>`;
      }).join('');
      const clases = [ruta ? 'clic' : '', fila.clase || ''].filter(Boolean).join(' ');
      return `<tr${clases ? ` class="${clases}"` : ''}${ruta ? ` data-ruta="${ruta}"` : ''}>${celdas}</tr>`;
    }).join('');
    const total = pie && pie.length ? `<tfoot><tr>${pie.map((x, i) => `<td${clase(i)}>${x == null ? '' : celda(x)}</td>`).join('')}</tr></tfoot>` : '';
    // Con su barra de páginas, la tabla recibe el foco al cambiar de página (tabindex="-1": no entra en el Tab)
    const barra = o.paginas && o.paginas.html ? o.paginas.html : '';
    return `<div class="tabla-caja"><div class="tabla-scroll"><table class="tabla"${o.etiqueta ? ` aria-label="${C.esc(o.etiqueta)}"` : ''}${barra ? ' tabindex="-1"' : ''}>${cabeza}<tbody>${cuerpo}</tbody>${total}</table></div>${barra}</div>`;
  };
  /* C.sinDobleToque(): lo llama el clic que cambia lo que hay bajo el dedo (pasar de página, abrir un registro desde
     su fila, abrir el cobro o cobrar). El segundo clic de ese mismo doble clic, o el segundo toque de un doble toque,
     ya no llega a lo que quedó debajo. (Revisión independiente del 11-dic-2026: un doble clic en «Siguiente» abría una
     venta que nadie eligió, y un doble toque en «Confirmar cobro» abría el menú de abajo y escondía el vuelto.)
     Se reconoce por event.detail, que cuenta el navegador con el ratón y con el dedo: 2 o más es el segundo de una
     serie en el mismo punto, dentro del tiempo de doble clic del equipo. Así no hay ningún tiempo escrito aquí, nada
     tapa la pantalla y nada se hace esperar: un clic suelto (detail 1, o 0 con el teclado) pasa siempre y quita la
     marca (EX-20). */
  let sinSegundoToque = false;
  C.sinDobleToque = function () {
    sinSegundoToque = true;
  };
  window.addEventListener('click', (e) => {
    if (!sinSegundoToque) return;
    if (e.detail < 2) {
      sinSegundoToque = false;
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  // Tocar cualquier parte de una fila con ruta abre su registro (el enlace de su primera celda sirve al teclado). Lo
  // que abre queda en el lugar de la fila: el segundo clic de un doble clic no llega a él (C.sinDobleToque).
  document.addEventListener('click', (e) => {
    const tr = e.target.closest && e.target.closest('.tabla tr.clic[data-ruta]');
    if (!tr || e.target.closest('button, input, select, label')) return;
    C.sinDobleToque();
    if (e.target.closest('a')) return;
    C.ir(tr.dataset.ruta);
  });

  /* C.paginas(total, pagina, opciones) → { pagina, paginas, desde, hasta, html }: la barra de páginas de una tabla
     larga, la misma en todas las pantallas (un componente, un diseño). (Pedido de la persona del 11-dic-2026: «hay
     que hacer paginados en las tablas». Antes, cada pantalla dibujaba de a tandas, a su modo.)
     total: cuántos registros hay en lo elegido (el período, lo buscado, el filtro). pagina: la que guarda la pantalla,
     de 1 en adelante. Una que ya no existe (la última quedó vacía) pasa a la última con filas; una menor que 1, o que
     no es un número, a la primera. Cuántas filas lleva una página es un dato, D.filasPorPagina: ninguna pantalla
     escribe su número. opciones: { uno, varios }, el nombre de lo que cuenta en singular y en plural ('venta',
     'ventas'); { clave }, solo si una pantalla tuviera dos tablas que cuentan lo mismo (de fábrica, varios).
     Devuelve la página que va (la pantalla la guarda), cuántas hay, desde y hasta (lista.slice(desde, hasta)) y el
     HTML de la barra. Se dibuja con C.tabla(..., { paginas: lo que devolvió }): al pie de la tabla, dentro de su caja.
     Si todo cabe en una página, html es '' y no hay barra.
     La barra dice a la izquierda «51 a 100 de 1,480 ventas» (C.numero) y lleva a la derecha «Anterior» y «Siguiente»,
     con su ícono y de 48 de alto (EX-18). En la primera página «Anterior» queda desactivado, y en la última,
     «Siguiente»: no se esconden. Así la barra no cambia de forma, cada botón queda siempre en su lugar (también en el
     celular, donde los dos se reparten el ancho) y tocar «Siguiente» varias veces nunca cae en otro botón. Que no se
     puede ir más allá lo dice también el texto de al lado («1 a 50 de…»), no solo la opacidad (EX-18).
     Al tocar uno, la tabla lanza el evento «paginar» (detail: { pagina, clave }), que sube: la pantalla lo escucha en
     su contenedor, guarda la página y vuelve a dibujar la tabla en ese momento. clave dice de qué tabla viene: la de
     su barra, o.clave o, sin ella, varios. Una pantalla con una sola tabla con páginas puede no mirarla; con dos o
     más, cambia solo la de esa clave. (Revisión independiente del 11-dic-2026, parte 2, M5: antes el evento decía
     solo la página, y Reportes no sabía qué tabla la pedía.) Después, la base sube la vista al
     comienzo de la tabla nueva y le pasa el foco: el próximo Tab va a su primera fila, en vez de quedar en un botón
     que ya no se ve. Con el teclado, su caja muestra el anillo del foco. El lector de pantalla oye «51 a 100 de 1,480
     ventas» en un lugar escondido a la vista que no se vuelve a dibujar ([data-anuncio], de C.arrancar): un aria-live
     nuevo no se anuncia. */
  C.paginas = function (total, pagina, opciones) {
    const o = opciones || {};
    const porPagina = Math.floor(Number(D.filasPorPagina));
    if (!(porPagina >= 1)) throw new Error('Falta D.filasPorPagina en datos.js: cuántas filas lleva una página.');
    const n = Math.max(0, Math.floor(Number(total)) || 0);
    const paginas = Math.max(1, Math.ceil(n / porPagina));
    // Infinity es una página que no existe, como la 9 de 3: va a la última (revisión independiente del 11-dic-2026, B6)
    const pedida = Number(pagina) === Infinity ? paginas : Math.floor(Number(pagina));
    const actual = Math.min(Math.max(1, Number.isFinite(pedida) ? pedida : 1), paginas);
    const desde = Math.min(n, (actual - 1) * porPagina);
    const hasta = Math.min(n, desde + porPagina);
    if (paginas === 1) return { pagina: actual, paginas, desde, hasta, html: '' };
    const varios = o.varios || '';
    const nombre = n === 1 ? o.uno || varios : varios;
    const cuantas = `${C.numero(desde + 1)} a ${C.numero(hasta)} de ${C.numero(n)}${nombre ? ` ${nombre}` : ''}`;
    const boton = (ir, a, html) => `<button type="button" class="btn btn-2" data-paginas-ir="${ir}" data-pagina="${a}"${a < 1 || a > paginas ? ' disabled' : ''}>${html}</button>`;
    const html = `<nav class="paginas" aria-label="Páginas" data-paginas="${C.esc(o.clave || varios)}">`
      + `<span class="paginas__cuantas">${C.esc(cuantas)}</span>`
      + `<span class="paginas__botones">${boton('anterior', actual - 1, `${C.icono('chevron-left')}Anterior`)}${boton('siguiente', actual + 1, `Siguiente${C.icono('chevron-right')}`)}</span>`
      + '</nav>';
    return { pagina: actual, paginas, desde, hasta, html };
  };
  // Lo oye el lector de pantalla: el lugar escondido de C.arrancar, que no se vuelve a dibujar
  function anunciar(texto) {
    const lugar = document.querySelector('[data-anuncio]');
    if (lugar) lugar.textContent = texto;
  }
  /* Sube la vista al comienzo de la tabla si no está en la mitad de arriba de lo que se ve. Sin animación: la
     pantalla salta a lo pedido (EX-17). Su margen de arriba lo da estilo.css (.tabla-caja, scroll-margin-top). */
  function alComienzo(caja) {
    const marco = caja.closest('.contenido');
    const r = caja.getBoundingClientRect();
    const m = marco ? marco.getBoundingClientRect() : { top: 0, height: window.innerHeight };
    if (r.top >= m.top && r.top <= m.top + m.height / 2) return;
    caja.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  // «Anterior» y «Siguiente» de C.paginas: la pantalla dibuja la página nueva con «paginar»; la base lleva la vista,
  // el foco y el anuncio a la tabla nueva, que es la de la barra con la misma clave. Lo que queda bajo el dedo es otra
  // cosa: el segundo clic de un doble clic no llega a ella (C.sinDobleToque). Si la tabla nueva ya no lleva barra
  // (todo cabe en una página), el foco va igual a ella y se oye que cabe todo: no queda en un botón que ya no existe
  // (revisión independiente del 11-dic-2026, B6).
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.paginas [data-pagina]');
    if (!b || b.disabled) return;
    C.sinDobleToque();
    const barra = b.closest('.paginas');
    const clave = barra.dataset.paginas;
    const arriba = [];
    for (let x = barra.parentElement; x; x = x.parentElement) arriba.push(x);
    (barra.closest('.tabla-caja') || barra).dispatchEvent(new CustomEvent('paginar', { bubbles: true, detail: { pagina: Number(b.dataset.pagina), clave } }));
    const nueva = [...document.querySelectorAll('.paginas')].find((x) => x.dataset.paginas === clave) || (barra.isConnected ? barra : null);
    if (!nueva) {
      const lugar = arriba.find((x) => x.isConnected && x.querySelector('.tabla-caja table'));
      const sola = lugar && lugar.querySelector('.tabla-caja table');
      if (!sola) return;
      if (!sola.hasAttribute('tabindex')) sola.setAttribute('tabindex', '-1');
      alComienzo(sola.closest('.tabla-caja'));
      sola.focus({ preventScroll: true });
      anunciar('Ya cabe todo en una página.');
      return;
    }
    const caja = nueva.closest('.tabla-caja');
    if (!caja) return;
    alComienzo(caja);
    const tabla = caja.querySelector('table');
    if (tabla) tabla.focus({ preventScroll: true });
    anunciar(nueva.querySelector('.paginas__cuantas').textContent);
  });

  /* C.tablaPorMedio(filas, opciones) → HTML de «Cómo le pagaron»: lo cobrado con cada medio de cobro, en una tabla de
     C.tabla (EX-23, EX-29), dentro de un <details> que se abre y se cierra con un toque en su título (48 de alto) o con
     el teclado, y que el lector de pantalla anuncia con su nombre y si está abierto. Es la misma pieza en el Historial
     y en la Caja (un componente, un diseño): así las cifras de arriba no crecen con los medios, que el dueño prende y
     apaga. (Cambio del 11-dic-2026, a pedido de la persona: antes, una cifra por medio en la franja.)
     filas: [{ medio, ventas, monto, nota }]: el id del medio, en cuántas ventas se usó, cuánto se cobró con él en
     céntimos (lo devuelto ya restado) y, si hace falta, un segundo renglón bajo el nombre («Entra a la caja»). Sale una
     fila por medio usado (con ventas o con monto), aunque hoy esté apagado, con su insignia «Apagado» (EX-18); un medio
     sin usar no sale. Van en el orden de los medios; uno que ya no está en la colección, al final. Cada medio lleva su
     ícono (C.iconoDelMedio) delante, en la tinta de su nombre. Sin ventas, «—» (EX-19).
     opciones: { titulo (de fábrica, «Cómo le pagaron»), abierta (de fábrica, cerrada), marca (un atributo para el
     <details>, como 'data-caja-medios'), etiqueta (para el lector; de fábrica, el título), pie: { ventas, monto } (el
     total al pie) }. Si la columna Ventas suma más que el pie, la nota dice por qué: una venta pagada con dos medios
     cuenta en los dos. Sin medios usados, '': la pantalla no muestra nada. */
  C.tablaPorMedio = function (filas, opciones) {
    const o = opciones || {};
    // El mismo orden de C.medios (también uno sin «orden», que va primero); uno que ya no está, al final. (Revisión
    // independiente del 11-dic-2026, B4: antes un medio sin orden iba al final aquí y primero al cobrar.)
    const lista = todosLosMedios().map((m) => m.id);
    const orden = (id) => {
      const i = lista.indexOf(id);
      return i >= 0 ? i : Infinity;
    };
    const usadas = (filas || [])
      .filter((f) => f && (f.ventas > 0 || (Number(f.monto) || 0) !== 0))
      .map((f, i) => ({ f, i }))
      .sort((a, b) => orden(a.f.medio) - orden(b.f.medio) || a.i - b.i)
      .map((x) => x.f);
    if (!usadas.length) return '';
    const titulo = o.titulo || 'Cómo le pagaron';
    const cuantas = (n) => (n > 0 ? C.esc(C.numero(n)) : null);
    const cuerpo = usadas.map((f) => {
      const m = C.medio(f.medio);
      const apagado = (m.estado || 'activo') !== 'activo';
      const debajo = (apagado ? `<span class="insignia">${C.icono('ban')}Apagado</span>` : '') + (f.nota ? `<span>${C.esc(f.nota)}</span>` : '');
      const marca = `data-medio="${C.esc(f.medio)}"`;
      const nombre = debajo ? `<span class="doble" ${marca}>${C.esc(m.nombre)}${debajo}</span>` : `<span ${marca}>${C.esc(m.nombre)}</span>`;
      return [`<span class="con-icono">${C.icono(C.iconoDelMedio(f.medio))}${nombre}</span>`, cuantas(f.ventas), C.esc(C.soles(f.monto || 0))];
    });
    const pie = o.pie ? ['Total', cuantas(o.pie.ventas), C.esc(C.soles(o.pie.monto || 0))] : null;
    const suman = usadas.reduce((s, f) => s + (f.ventas > 0 ? f.ventas : 0), 0);
    const nota = o.pie && suman > (o.pie.ventas || 0) ? 'Una venta pagada con dos medios cuenta en los dos.' : '';
    // «Medio de cobro»: lo que entra se cobra (EX-23), como en Reportes y en Ajustes. Hasta la revisión del 11-dic-2026
    // (B4 y el repaso en el visor, M8) decía «Medio de pago», que en Gastos es lo que el negocio paga.
    const tabla = C.tabla(['Medio de cobro', { titulo: 'Ventas', der: true }, { titulo: 'Cobrado', der: true }], cuerpo, pie, { etiqueta: o.etiqueta || titulo });
    return `<details class="por-medio"${o.marca ? ` ${o.marca}` : ''}${o.abierta ? ' open' : ''}>`
      + `<summary>${C.esc(titulo)}${C.icono('chevron-down')}</summary>`
      + `<div class="por-medio__cuerpo">${tabla}${nota ? `<p class="seccion__nota">${C.esc(nota)}</p>` : ''}</div></details>`;
  };
  /* La tabla que no cabe corre de lado, en cualquier ancho (EX-29): su primera columna y su importe quedan fijos, y
     solo entonces una línea los separa de lo que corre (estilo.css, .tabla-scroll[data-corre]). Lo de en medio corre
     de a páginas: las columnas que caben enteras en lo que se ve entre las dos fijas (la ventana) van juntas, y cada
     página se estira hasta llenar la ventana. Al soltar la tabla se encaja en una página (th[data-pagina]): ninguna
     columna queda partida bajo la primera ni tapada a medias por el importe. Un encabezado del medio más ancho que la
     ventana baja a dos renglones (th[data-parte]); si aun así una columna no cabe, la primera columna cede lo que
     falta sin partir una palabra (--tabla-primera), y si tampoco alcanza, el importe deja de estar fijo y corre con
     las demás ([data-fin-suelta]). Deja en la tabla --tabla-fija y --tabla-fija-fin (el ancho de las dos
     fijas) y --tabla-ventana (el ancho de la ventana, que limita las celdas del medio en el celular). Se mide cada vez
     que algo se dibuja o cambia de tamaño (la ventana, el marco del celular o la tabla misma). */
  function medirTablas(forzar) {
    document.querySelectorAll('.tabla-scroll').forEach((s) => {
      if (!vigiladas.has(s)) {
        vigiladas.add(s);
        tamanos.observe(s);
        if (s.firstElementChild) tamanos.observe(s.firstElementChild);
      }
      const tabla = s.querySelector('table');
      if (!tabla || !s.clientWidth) return;
      // Si no cambió el ancho ni lo que dice, queda como está (así lo que cambia esta medida no la vuelve a llamar)
      const firma = `${s.clientWidth}|${tabla.rows.length}|${tabla.textContent.length}`;
      if (forzar !== true && medidas.get(s) === firma) return;
      medidas.set(s, firma);
      medirTabla(s, tabla);
    });
  }
  // ¿Alguna palabra o cifra de la primera columna quedó partida en dos renglones? (un nombre, una fecha, un número)
  function palabraPartida(tabla) {
    const rango = document.createRange();
    for (const celda of tabla.querySelectorAll('tr > :first-child')) {
      const textos = document.createTreeWalker(celda, NodeFilter.SHOW_TEXT);
      for (let n = textos.nextNode(); n; n = textos.nextNode()) {
        for (const p of n.data.matchAll(/\S+/g)) {
          rango.setStart(n, p.index);
          rango.setEnd(n, p.index + p[0].length);
          const arriba = [...rango.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top));
          if (new Set(arriba).size > 1) return true;
        }
      }
    }
    return false;
  }
  // Los nombres de la primera columna que no caben en sus renglones y se cortan con «…» (los que llevan un tope de
  // renglones en estilo.css: el enlace de la fila o .tabla__nombre)
  function nombresCortados(tabla) {
    return [...tabla.querySelectorAll('tr > :first-child, tr > :first-child *')]
      .filter((el) => getComputedStyle(el).webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 1);
  }
  function medirTabla(s, tabla) {
    const px = (n) => `${n}px`;
    const ancho = (el) => el.getBoundingClientRect().width;
    const antes = s.scrollLeft;
    const ths = [...tabla.querySelectorAll('thead th')];
    ths.forEach((th) => {
      th.style.minWidth = '';
      th.removeAttribute('data-pagina');
      th.removeAttribute('data-parte');
    });
    s.removeAttribute('data-fin-suelta');
    s.style.removeProperty('--tabla-ventana');
    s.style.removeProperty('--tabla-primera');
    s.removeAttribute('data-primera-angosta');
    const corre = s.scrollWidth > s.clientWidth + 1;
    s.toggleAttribute('data-corre', corre);
    const vistos = ths.filter((th) => th.getClientRects().length);
    const primera = vistos[0] || s.querySelector('tbody td:first-child');
    let fija = primera ? ancho(primera) : 0;
    s.style.setProperty('--tabla-fija', primera ? px(fija) : '');
    let fin = 0;
    if (corre && vistos.length > 2) {
      const ultima = vistos[vistos.length - 1];
      let finFija = ultima.classList.contains('der');
      // Mide las columnas del medio con la ventana que deja el importe fijo; si alguna no cabe, el importe se suelta
      const medir = () => {
        const ventana = s.clientWidth - fija - (finFija ? ancho(ultima) : 0);
        s.style.setProperty('--tabla-ventana', px(Math.max(ventana, 0)));
        const medio = vistos.slice(1, finFija ? -1 : undefined);
        medio.forEach((th) => th.removeAttribute('data-parte'));
        medio.filter((th) => ancho(th) > ventana + 0.5).forEach((th) => th.setAttribute('data-parte', ''));
        return { ventana, medio, anchos: medio.map(ancho) };
      };
      let m = medir();
      const noCabe = () => m.anchos.some((a) => a > m.ventana + 0.5);
      /* Antes de soltar el importe, la primera columna cede lo que falta, si su ancho es el de la base (8rem en el
         celular, --tabla-primera en estilo.css): así, a 360 px, el importe sigue fijo en el Historial, en Gastos y
         compras y en Lo más vendido. Angosta, su nombre puede bajar a un renglón más ([data-primera-angosta]), y
         solo se queda así si ninguna palabra ni cifra suya se parte y ningún nombre que con 8rem se leía entero se
         corta con «…». Si no, vuelve a sus 8rem y el importe se suelta, como antes. (Cambio del 11-dic-2026.) */
      if (finFija && noCabe() && getComputedStyle(primera).maxWidth !== 'none') {
        const objetivo = Math.floor(fija - (Math.max(...m.anchos) - m.ventana));
        const cortadosAntes = nombresCortados(tabla);
        s.style.setProperty('--tabla-primera', px(Math.max(objetivo, 0)));
        s.setAttribute('data-primera-angosta', '');
        const nueva = ancho(primera);
        if (objetivo > 0 && nueva <= objetivo + 0.5 && !palabraPartida(tabla)
          && nombresCortados(tabla).every((el) => cortadosAntes.includes(el))) {
          fija = nueva;
          s.style.setProperty('--tabla-fija', px(fija));
          m = medir();
        }
        if (fija !== nueva || noCabe()) {
          s.style.removeProperty('--tabla-primera');
          s.removeAttribute('data-primera-angosta');
          fija = ancho(primera);
          s.style.setProperty('--tabla-fija', px(fija));
          m = medir();
        }
      }
      if (finFija && noCabe()) {
        finFija = false;
        s.setAttribute('data-fin-suelta', '');
        m = medir();
      }
      // Con los encabezados largos en dos renglones puede que ya quepa: entonces no corre
      if (s.scrollWidth <= s.clientWidth + 1) {
        s.removeAttribute('data-corre');
        s.removeAttribute('data-fin-suelta');
        s.style.setProperty('--tabla-fija-fin', '0px');
        s.scrollLeft = antes;
        return;
      }
      // Las páginas: columnas seguidas que caben juntas en la ventana; cada una se estira hasta llenarla
      const paginas = [];
      m.medio.forEach((th, i) => {
        const pagina = paginas[paginas.length - 1];
        if (pagina && pagina.suma + m.anchos[i] <= m.ventana + 0.5) {
          pagina.columnas.push(i);
          pagina.suma += m.anchos[i];
        } else paginas.push({ columnas: [i], suma: m.anchos[i] });
      });
      paginas.forEach((pagina) => {
        m.medio[pagina.columnas[0]].setAttribute('data-pagina', '');
        const extra = Math.max(m.ventana - pagina.suma, 0) / pagina.columnas.length;
        if (extra > 0.5) pagina.columnas.forEach((i) => { m.medio[i].style.minWidth = px(m.anchos[i] + extra); });
      });
      if (finFija) fin = ancho(ultima);
    }
    s.style.setProperty('--tabla-fija-fin', px(fin));
    s.scrollLeft = antes;
  }
  let medida = 0;
  let espera = 0;
  const medirLuego = () => {
    cancelAnimationFrame(medida);
    medida = requestAnimationFrame(medirTablas);
  };
  /* Al cambiar de ancho se mide enseguida, y si sigue cambiando (girar el teléfono, estirar la ventana), una vez cada
     150 ms y otra al parar: medir una tabla larga en cada cuadro la haría ir a saltos */
  const ESPERA_AL_CAMBIAR = 150;
  let ultimaMedida = -ESPERA_AL_CAMBIAR;
  const medirYa = () => {
    ultimaMedida = performance.now();
    medirLuego();
  };
  const medirAlParar = () => {
    clearTimeout(espera);
    if (performance.now() - ultimaMedida >= ESPERA_AL_CAMBIAR) medirYa();
    else espera = setTimeout(medirYa, ESPERA_AL_CAMBIAR);
  };
  const vigiladas = new WeakSet();
  const medidas = new WeakMap();
  const tamanos = new ResizeObserver(medirAlParar);
  new MutationObserver(medirLuego).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', medirAlParar);
  // Con las letras ya cargadas, todo vuelve a medirse aunque no haya cambiado lo que dice
  if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(() => medirTablas(true)));

  // C.propuesta(texto) → HTML de la marca «Propuesta»: lo que la maqueta decidió sin requerimiento.
  C.propuesta = function (texto) {
    return `<span class="propuesta" title="${C.esc(texto || 'Lo decidió la maqueta: está en «Lo que queda por decidir» de PLAN.md')}">Propuesta</span>`;
  };

  // ---------- Formato ----------

  // El país del negocio (datos.js, D.paises): idioma, moneda, zona horaria y día en que empieza la semana.
  const pais = () => ((D.paises || {})[D.negocio.pais]) || {};
  const formatos = {};
  // Un formateador de Intl con el idioma y la zona del país, hecho una vez.
  function formato(nombre, Tipo, opciones) {
    if (!formatos[nombre]) formatos[nombre] = new Intl[Tipo](pais().idioma || document.documentElement.lang || undefined, Object.assign({ timeZone: pais().zona }, opciones));
    return formatos[nombre];
  }
  // El espacio duro o fino que pone Intl se cambia por uno común: así se compara «S/ 1,234.50» tal cual.
  const espacios = (t) => String(t).replace(/[  ]/g, ' ');
  // Un nombre corto de Intl, sin punto y en minúscula: «Dic.» da «dic».
  const corto = (t) => String(t).replace(/\.$/, '').toLowerCase();

  /* C.soles(centimos) → «S/ 1,234.50» con la moneda del país; negativo, «−S/ 12.50»; sin dato, «—». Entre el
     símbolo y el número va un espacio duro (U+00A0): el renglón nunca los separa. */
  C.soles = function (centimos) {
    if (centimos == null || centimos === '' || !Number.isFinite(Number(centimos))) return '—';
    const n = Math.round(Number(centimos));
    const f = formato('soles', 'NumberFormat', { style: 'currency', currency: pais().moneda, timeZone: undefined });
    return `${n < 0 ? '−' : ''}${String(f.format(Math.abs(n) / 100)).replace(/[\s\u00a0\u202f]+/g, '\u00a0')}`;
  };
  // C.aCentimos(texto) → céntimos enteros. Perdona «12.5», «S/ 12.50», «12,50» y «1,234.50»; lo que no es un monto da null.
  C.aCentimos = function (texto) {
    if (typeof texto === 'number') return Number.isFinite(texto) && texto >= 0 ? Math.round(texto * 100) : null;
    const t = String(texto == null ? '' : texto).trim();
    if (!t || /-/.test(t)) return null;
    let s = t.replace(/^[^\d.,]*/, '').replace(/\s/g, '');
    if (!/^[\d.,]+$/.test(s)) return null;
    const coma = s.lastIndexOf(',');
    const punto = s.lastIndexOf('.');
    if (coma >= 0 && punto >= 0) s = coma > punto ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (coma >= 0) s = /^\d+,\d{1,2}$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, '');
    else if (s.indexOf('.') !== punto) s = s.replace(/\./g, '');
    if (!/^\d+(\.\d{0,2})?$/.test(s) && !/^\.\d{1,2}$/.test(s)) return null;
    const [e, d = ''] = s.split('.');
    return Number(e || 0) * 100 + Number(d.padEnd(2, '0'));
  };

  // ---------- Fechas en la zona del país (con Intl, nunca la zona de la computadora) ----------

  // C.partes(ms) → { anio, mes (1 a 12), dia, hora, minuto, segundo, diaSemana (0 domingo) } en la zona del país.
  C.partes = function (ms) {
    const f = formato('partes', 'DateTimeFormat', { hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', numberingSystem: 'latn' });
    const o = {};
    for (const p of f.formatToParts(new Date(ms))) if (p.type !== 'literal') o[p.type] = Number(p.value);
    if (o.hour === 24) o.hour = 0;
    return { anio: o.year, mes: o.month, dia: o.day, hora: o.hour, minuto: o.minute, segundo: o.second, diaSemana: new Date(Date.UTC(o.year, o.month - 1, o.day)).getUTCDay() };
  };
  // Cuánto adelanta la hora de la zona a la universal en ese instante, en ms.
  function desfase(ms) {
    const p = C.partes(ms);
    return Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto, p.segundo) - Math.floor(ms / 1000) * 1000;
  }
  // C.momento(anio, mes, dia, hora, minuto) → ms de esa hora del reloj en la zona del país (el día puede pasarse del mes).
  C.momento = function (anio, mes, dia, hora, minuto) {
    const reloj = Date.UTC(anio, mes - 1, dia, hora || 0, minuto || 0, 0);
    const ms = reloj - desfase(reloj);
    const otro = desfase(ms);
    return reloj - otro;
  };
  // C.inicioDelDia(ms) → ms de las 00:00 de ese día en la zona del país.
  C.inicioDelDia = function (ms) {
    const p = C.partes(ms);
    return C.momento(p.anio, p.mes, p.dia, 0, 0);
  };
  // C.inicioDeSemana(ms) → ms de las 00:00 del primer día de esa semana (el día lo dice el país: inicioSemana).
  C.inicioDeSemana = function (ms) {
    const p = C.partes(ms);
    const atras = (p.diaSemana - (pais().inicioSemana || 0) + 7) % 7;
    return C.momento(p.anio, p.mes, p.dia - atras, 0, 0);
  };
  // C.inicioDelMes(ms) → ms de las 00:00 del día 1 de ese mes en la zona del país.
  C.inicioDelMes = function (ms) {
    const p = C.partes(ms);
    return C.momento(p.anio, p.mes, 1, 0, 0);
  };
  // C.sumarDias(ms, n) → ms de la misma hora del reloj n días después (antes, con n negativo).
  C.sumarDias = function (ms, n) {
    const p = C.partes(ms);
    return C.momento(p.anio, p.mes, p.dia + n, p.hora, p.minuto) + p.segundo * 1000 + (((ms % 1000) + 1000) % 1000);
  };
  // El nombre corto del mes y del día de la semana en el idioma del país: «dic», «jue».
  const mesCorto = (ms) => corto(formato('mes', 'DateTimeFormat', { month: 'short' }).format(new Date(ms)));
  const diaCorto = (ms) => corto(formato('diaSemana', 'DateTimeFormat', { weekday: 'short' }).format(new Date(ms)));
  // La primera letra en mayúscula: «martes» da «Martes».
  const mayuscula = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);
  // C.diaSemana(ms) → «martes», en minúscula y en la zona del país, para armar «frente al martes pasado».
  C.diaSemana = function (ms) {
    return formato('diaLargo', 'DateTimeFormat', { weekday: 'long' }).format(new Date(ms)).toLowerCase();
  };
  // C.numero(n) → «1,234» con el formato del país.
  C.numero = function (n) {
    return espacios(formato('numero', 'NumberFormat', { timeZone: undefined }).format(n || 0));
  };
  // C.porcentaje(fraccion) → «12%» (de 0.12), redondeado, con el formato del país.
  C.porcentaje = function (fraccion) {
    return espacios(formato('porcentaje', 'NumberFormat', { style: 'percent', maximumFractionDigits: 0, timeZone: undefined }).format(fraccion || 0));
  };
  // C.coincide(texto, busqueda) → true si cada palabra de la búsqueda está en el texto, sin tildes ni mayúsculas.
  C.coincide = function (texto, busqueda) {
    const norma = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const t = norma(texto);
    return norma(busqueda).split(/\s+/).filter(Boolean).every((p) => t.includes(p));
  };
  const dos = (n) => String(n).padStart(2, '0');
  /* C.fecha(ms) → la fecha en la zona del país, con su forma de datos.js (D.paises[...].fecha): la palabra de hoy
     («Hoy»), la de ayer («Ayer») o la forma con dd, mm y aaaa («08/12/2026») (EX-19). Sin dato, «—». */
  C.fecha = function (ms) {
    if (ms == null) return '—';
    const f = pais().fecha || {};
    const hoy = C.inicioDelDia(C.ahora());
    const ese = C.inicioDelDia(ms);
    if (ese === hoy && f.hoy) return f.hoy;
    if (ese === C.inicioDelDia(C.sumarDias(hoy, -1)) && f.ayer) return f.ayer;
    return diaEnCifras(ms);
  };
  // El día en cifras, con la forma del país (01/12/2026), también si es hoy o ayer: el rango de C.frasesDelPeriodo
  function diaEnCifras(ms) {
    const f = pais().fecha || {};
    const p = C.partes(ms);
    if (f.forma) return f.forma.replace('aaaa', String(p.anio)).replace('dd', dos(p.dia)).replace('mm', dos(p.mes));
    return formato('fecha', 'DateTimeFormat', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(ms));
  }
  /* C.hora(ms) → «3:05 p. m.» en la zona y el idioma del país; sin dato, «—». Como en C.soles, todo espacio de la
     hora es duro (U+00A0): el renglón nunca la parte entre «a.» y «m.» ni antes de ellos. */
  C.hora = function (ms) {
    if (ms == null) return '—';
    return String(formato('hora', 'DateTimeFormat', { hour: 'numeric', minute: '2-digit' }).format(new Date(ms))).replace(/[\s\u00a0\u202f]+/g, '\u00a0');
  };
  /* C.horaFrase(ms) → la hora dentro de una frase: «Abierta a la 1:05 p. m.», «Se anuló a las 2:00 p. m.»; sin dato,
     «—». Las palabras de delante son del idioma del país (D.paises, hora.frase) y se eligen por el número de la hora
     con Intl.PluralRules: en español, «la» con la 1 y «las» con las demás. La hora es la de C.hora, con sus espacios
     duros. */
  let reglasDeLaHora = null;
  C.horaFrase = function (ms) {
    if (ms == null) return '—';
    const hora = C.hora(ms);
    const frase = (pais().hora && pais().hora.frase) || {};
    const parte = formato('hora', 'DateTimeFormat', { hour: 'numeric', minute: '2-digit' }).formatToParts(new Date(ms)).find((x) => x.type === 'hour');
    if (!reglasDeLaHora) reglasDeLaHora = new Intl.PluralRules(pais().idioma || document.documentElement.lang || undefined);
    const molde = frase[parte ? reglasDeLaHora.select(Number(parte.value)) : 'other'] || frase.other || '{hora}';
    return molde.replace('{hora}', hora);
  };
  // C.dia(ms) → lo mismo que C.fecha. Sale del contrato (EX-19); queda porque caja.js, gastos.js y ventas.js lo usan.
  C.dia = function (ms) {
    return C.fecha(ms);
  };
  C.esc = function (texto) {
    return String(texto == null ? '' : texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  };

  // ---------- Los períodos: Hoy, Semana, Mes, Todo y Fechas (D.periodos) ----------
  /* Pedido de la persona del 11-dic-2026, mirando las píldoras Hoy, Semana, Mes y Todo: «Estos no deben ser los únicos
     filtros, sino que también debe existir uno personalizado donde aparecen 2 calendarios, uno desde y otro hasta».
     Antes, el Historial, Gastos y compras y Reportes tenían cada uno su lista y su cuenta. Los días de Desde y Hasta
     son el texto AAAA-MM-DD de los campos de fecha: se pasan a ms con C.momento, en la zona del país, nunca con
     new Date('AAAA-MM-DD'), que los lee en otra zona. */

  // El período de D.periodos con ese id; uno que no está es un error de la pantalla, y no se calla
  function periodoDe(id) {
    const x = (D.periodos || []).find((q) => q.id === id);
    if (!x) throw new Error(`No conozco el período «${id}»: no está en D.periodos (datos.js)`);
    return x;
  }
  // Desde cuándo cuenta cada «inicio» de D.periodos
  const INICIOS = { dia: (ms) => C.inicioDelDia(ms), semana: (ms) => C.inicioDeSemana(ms), mes: (ms) => C.inicioDelMes(ms) };
  function inicioDe(nombre, ms) {
    if (!INICIOS[nombre]) throw new Error(`No sé desde cuándo cuenta «${nombre}»: es 'dia', 'semana' o 'mes' (D.periodos)`);
    return INICIOS[nombre](ms);
  }
  // 'AAAA-MM-DD' → ms de las 00:00 de ese día en la zona del país, o null si no es un día que existe
  function diaAMs(texto) {
    const m = /^(\d{4,6})-(\d{2})-(\d{2})$/.exec(String(texto == null ? '' : texto));
    if (!m) return null;
    const [anio, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
    const ms = C.momento(anio, mes, dia, 0, 0);
    const p = C.partes(ms);
    return p.anio === anio && p.mes === mes && p.dia === dia ? ms : null;
  }
  // ms → 'AAAA-MM-DD' de ese día en la zona del país, como lo escribe un campo de fecha
  function msADia(ms) {
    const p = C.partes(ms);
    return `${String(p.anio).padStart(4, '0')}-${dos(p.mes)}-${dos(p.dia)}`;
  }
  // El período que elige sus días (Fechas) y los títulos de sus dos calendarios (Desde y Hasta), de D.periodos
  const periodoQueElige = () => (D.periodos || []).find((q) => q.elige) || null;
  const camposDe = () => Object.assign({}, (periodoQueElige() || {}).campos);
  /* Si Desde y Hasta valen: los dos son días que existen, ninguno después de hoy y Hasta no antes que Desde. Con los
     calendarios no se puede elegir otra cosa (11-dic-2026: ya no hay campos donde escribir una fecha ni errores que
     decir); esto cuida las fechas que trae la vista de una pantalla y las que piden C.rangoDelPeriodo y
     C.frasesDelPeriodo. */
  function valen(f) {
    const hoy = C.inicioDelDia(C.ahora());
    const desde = diaAMs(f && f.desde);
    const hasta = diaAMs(f && f.hasta);
    return desde != null && hasta != null && desde <= hoy && hasta <= hoy && desde <= hasta;
  }

  /* C.rangoDelPeriodo(id, fechas) → { desde, hasta } en ms, con hasta excluido, en días enteros de la zona del país.
     Hoy, Semana y Mes: desde su inicio hasta las 00:00 de mañana. Todo: { desde: -Infinity, hasta: Infinity }.
     Fechas: desde las 00:00 de Desde hasta las 00:00 del día después de Hasta; fechas es { desde, hasta } en
     AAAA-MM-DD, y si no vale (Hasta antes que Desde, un día vacío o que no llega), da null. Una venta cuenta si
     desde <= fecha < hasta. */
  C.rangoDelPeriodo = function (id, fechas) {
    const x = periodoDe(id);
    const ahora = C.ahora();
    if (x.elige) {
      if (!valen(fechas)) return null;
      return { desde: diaAMs(fechas.desde), hasta: C.sumarDias(diaAMs(fechas.hasta), 1) };
    }
    if (!x.inicio) return { desde: -Infinity, hasta: Infinity };
    return { desde: inicioDe(x.inicio, ahora), hasta: C.sumarDias(C.inicioDelDia(ahora), 1) };
  };

  /* C.fechasDelPeriodo(id) → { desde, hasta } en AAAA-MM-DD: los días con que empiezan Desde y Hasta al elegir
     «Fechas» después de ese período. Hoy, de hoy a hoy; Semana, del primer día de la semana a hoy; Mes, del día 1 a
     hoy; Todo (y Fechas misma), lo que dice su «trae» en D.periodos: del día 1 a hoy. */
  C.fechasDelPeriodo = function (id) {
    const x = periodoDe(id);
    const ahora = C.ahora();
    const desde = x.trae || x.inicio;
    return { desde: msADia(desde ? inicioDe(desde, ahora) : C.inicioDelMes(ahora)), hasta: msADia(ahora) };
  };

  /* C.frasesDelPeriodo(id, fechas, forma) → el período dicho dentro de una frase, en minúscula. Hoy, Semana y Mes:
     «hoy», «esta semana», «este mes»; Todo, null (cada pantalla sabe si lo nombra). Fechas, con las fechas escritas
     como pide EX-19: «del 01/12/2026 al 08/12/2026»; con Hasta en hoy, «del 01/12/2026 a hoy» (en un rango, Desde va
     siempre en cifras, y Hasta también salvo hoy); de un solo día, «el 05/12/2026», y si es hoy o ayer, la palabra de
     C.fecha: «hoy» o «ayer». Si las fechas no valen, null. forma 'de': para ir después de un nombre, «de
     esta semana», «del 05/12/2026» («No hay ventas del 05/12/2026»). Las palabras salen de D.periodos y de los datos
     del país (D.paises, fecha.rango), con espacios duros entre la palabra corta y su fecha. */
  C.frasesDelPeriodo = function (id, fechas, forma) {
    const x = periodoDe(id);
    const conDe = forma === 'de';
    if (!x.elige) return (conDe ? x.fraseDe : x.frase) || null;
    if (!valen(fechas)) return null;
    const rango = (pais().fecha || {}).rango || {};
    const idioma = pais().idioma || document.documentElement.lang || undefined;
    // Un día con su molde: con la palabra de C.fecha (hoy, ayer) si se puede y la tiene, si no, en cifras
    const dicho = (dia, cual, conPalabra) => {
      const ms = diaAMs(dia);
      const f = conPalabra ? C.fecha(ms) : diaEnCifras(ms);
      const palabra = !/\d/.test(f);
      const molde = ((palabra ? rango.palabra : rango.fecha) || {})[cual] || '{fecha}';
      return molde.replace('{fecha}', palabra ? f.toLocaleLowerCase(idioma) : f);
    };
    if (fechas.desde === fechas.hasta) return dicho(fechas.desde, conDe ? 'diaDe' : 'dia', true);
    const hastaHoy = diaAMs(fechas.hasta) === C.inicioDelDia(C.ahora());
    return (rango.varios || '{desde} {hasta}').replace('{desde}', dicho(fechas.desde, 'desde', false)).replace('{hasta}', dicho(fechas.hasta, 'hasta', hastaHoy));
  };

  /* ---------- «Fechas» en un solo campo que abre los dos calendarios a la vez ----------
     Pedido de la persona del 11-dic-2026, mirando Desde y Hasta, dos campos de fecha lado a lado: «Lo de las fechas
     solo debe ser un input por ejemplo 01/12/2026 - 11/12/2026» y «al presionar sobre ese único input debe abrirme los
     2 al mismo tiempo». Antes eran dos <input type="date">, cada uno con su calendario del navegador y su error
     debajo. Ahora es un campo (un botón con forma de campo, 48 px, EX-18) que muestra el rango en cifras y, al
     tocarlo, abre los dos calendarios juntos, Desde y Hasta, flotando sobre lo de abajo. En el celular y en la tableta
     va un solo calendario, con dos píldoras arriba, Desde y Hasta, que dicen cuál de los dos días cambia: después de
     Desde pasa solo a Hasta. (Pedido del 11-dic-2026, mirando los dos calendarios abiertos: «No es demasiado grande y
     está flotar encima del contenido, no hacerlo hacia abajo y el responsive en el celular es demasiado espacio».) No se escribe en él: los días se eligen, así que no
     hay fechas mal escritas, ni días que no llegan (están apagados), ni un rango al revés (elegir Desde después de
     Hasta lleva Hasta a ese día, y al revés). Por eso no hay errores que decir. Los días se manejan en texto
     AAAA-MM-DD, que se ordena igual que las fechas; las cuentas de calendario (cuántos días trae un mes, qué día de la
     semana cae el 1) son de días enteros, sin hora ni zona. */

  // Los textos del período que elige (D.periodos): títulos de los dos calendarios y sus botones
  const TEXTOS_DE_FECHAS = ['listo', 'mesAntes', 'mesDespues', 'oye', 'lado', 'lados'];
  function textosDeFechas() {
    const t = (periodoQueElige() || {}).textos || {};
    const falta = TEXTOS_DE_FECHAS.filter((k) => !t[k]);
    if (falta.length) throw new Error(`Al período que elige sus días le faltan textos en D.periodos (datos.js): ${falta.join(', ')}`);
    return t;
  }
  // 'AAAA-MM-DD' de un día del calendario (año, mes de 1 a 12, día), sin hora ni zona
  const claveDia = (anio, mes, dia) => `${String(anio).padStart(4, '0')}-${dos(mes)}-${dos(dia)}`;
  const partesDia = (clave) => ({ anio: Number(clave.slice(0, 4)), mes: Number(clave.slice(5, 7)), dia: Number(clave.slice(8, 10)) });
  // El día que queda n días después (antes, con n negativo): cuenta de calendario, en UTC para que no haya horas
  function correrDia(clave, n) {
    const p = partesDia(clave);
    const f = new Date(Date.UTC(p.anio, p.mes - 1, p.dia + n));
    return claveDia(f.getUTCFullYear(), f.getUTCMonth() + 1, f.getUTCDate());
  }
  // El mismo número de día n meses después, o el último día de ese mes si no lo tiene (31 de marzo → 30 de abril)
  function correrMes(clave, n) {
    const p = partesDia(clave);
    const primero = new Date(Date.UTC(p.anio, p.mes - 1 + n, 1));
    const anio = primero.getUTCFullYear();
    const mes = primero.getUTCMonth() + 1;
    return claveDia(anio, mes, Math.min(p.dia, diasDelMes(anio, mes)));
  }
  const diasDelMes = (anio, mes) => new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  // 0 domingo … 6 sábado, del día de calendario
  const diaDeSemana = (clave) => {
    const p = partesDia(clave);
    return new Date(Date.UTC(p.anio, p.mes - 1, p.dia)).getUTCDay();
  };
  // El mediodía de ese día en la zona del país, para nombrarlo con Intl sin que la zona lo cambie de día
  const mediodia = (clave) => {
    const p = partesDia(clave);
    return C.momento(p.anio, p.mes, p.dia, 12, 0);
  };
  const hoyClave = () => msADia(C.ahora());
  // Lo que dice el campo: el rango en cifras con la forma del país (01/12/2026 - 11/12/2026), también si es hoy
  function textoDelCampo(f) {
    const molde = ((pais().fecha || {}).rango || {}).campo || '{desde} {hasta}';
    return molde.replace('{desde}', diaEnCifras(diaAMs(f.desde))).replace('{hasta}', diaEnCifras(diaAMs(f.hasta)));
  }
  // Los días de la semana en el orden del país (inicioSemana), con su letra y su nombre entero, desde el lunes de esta semana
  function diasDeLaSemana() {
    const primero = msADia(C.inicioDeSemana(C.ahora()));
    return Array.from({ length: 7 }, (_, i) => {
      const ms = mediodia(correrDia(primero, i));
      return { letra: formato('diaAngosto', 'DateTimeFormat', { weekday: 'narrow' }).format(new Date(ms)), nombre: C.diaSemana(ms) };
    });
  }

  /* El día del calendario «cual» que va en el orden de Tab (tabindex 0): el elegido si se ve en ese mes; si no, hoy si
     es de ese mes; si no, el día 1 (un mes que se ve nunca es después del de hoy). */
  function diaConFoco(mesVisto, elegido) {
    if (elegido && elegido.slice(0, 7) === mesVisto) return elegido;
    const hoy = hoyClave();
    if (hoy.slice(0, 7) === mesVisto) return hoy;
    return `${mesVisto}-01`;
  }
  // La tabla de los días de un mes ('AAAA-MM'), con las marcas del rango f y el elegido de «cual»
  function diasDelCalendario(nombre, cual, mesVisto, f) {
    const { anio, mes } = partesDia(`${mesVisto}-01`);
    const hoy = hoyClave();
    const semana = diasDeLaSemana();
    const antes = (diaDeSemana(`${mesVisto}-01`) - ((pais().inicioSemana) || 0) + 7) % 7;
    const total = diasDelMes(anio, mes);
    const foco = diaConFoco(mesVisto, f[cual]);
    const celdas = [];
    for (let i = 0; i < antes; i++) celdas.push('<td></td>');
    for (let d = 1; d <= total; d++) {
      const k = claveDia(anio, mes, d);
      const clases = ['calendario__dia'];
      if (k >= f.desde && k <= f.hasta) clases.push('calendario__dia--rango');
      if (k === f.desde) clases.push('calendario__dia--desde');
      if (k === f.hasta) clases.push('calendario__dia--hasta');
      const nombreDia = formato('diaEntero', 'DateTimeFormat', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(mediodia(k)));
      celdas.push(`<td><button type="button" class="${clases.join(' ')}" data-dia="${k}" aria-pressed="${k === f[cual] ? 'true' : 'false'}" aria-label="${C.esc(nombreDia)}"`
        + `${k === hoy ? ' aria-current="date"' : ''}${k > hoy ? ' disabled' : ''} tabindex="${k === foco ? '0' : '-1'}">${d}</button></td>`);
    }
    while (celdas.length % 7) celdas.push('<td></td>');
    const filas = [];
    for (let i = 0; i < celdas.length; i += 7) filas.push(`<tr>${celdas.slice(i, i + 7).join('')}</tr>`);
    const titulo = `${nombre}-cal-${cual}`;
    return `<table class="calendario__dias" aria-labelledby="${C.esc(titulo)} ${C.esc(titulo)}-mes">`
      + `<thead><tr>${semana.map((x) => `<th scope="col" abbr="${C.esc(x.nombre)}">${C.esc(x.letra)}</th>`).join('')}</tr></thead>`
      + `<tbody>${filas.join('')}</tbody></table>`;
  }
  const nombreDelMes = (mesVisto) => formato('mesAnio', 'DateTimeFormat', { month: 'long', year: 'numeric' }).format(new Date(mediodia(`${mesVisto}-15`)));
  // Un calendario entero: su título (Desde o Hasta), el mes con sus flechas y los días
  function calendario(nombre, cual, mesVisto, f) {
    const t = textosDeFechas();
    const titulo = `${nombre}-cal-${cual}`;
    const ultimo = mesVisto >= hoyClave().slice(0, 7);
    return `<div class="calendario" role="group" data-calendario="${cual}" aria-labelledby="${C.esc(titulo)}">`
      + `<span class="calendario__titulo" id="${C.esc(titulo)}">${C.esc(camposDe()[cual])}</span>`
      + '<div class="calendario__mes">'
      + `<button type="button" class="calendario__flecha" data-mes-antes aria-label="${C.esc(t.mesAntes)}">${C.icono('chevron-left')}</button>`
      + `<span class="calendario__nombre" id="${C.esc(titulo)}-mes" data-mes="${mesVisto}" aria-live="polite">${C.esc(nombreDelMes(mesVisto))}</span>`
      + `<button type="button" class="calendario__flecha" data-mes-despues aria-label="${C.esc(t.mesDespues)}"${ultimo ? ' disabled' : ''}>${C.icono('chevron-right')}</button>`
      + '</div>'
      + diasDelCalendario(nombre, cual, mesVisto, f)
      + '</div>';
  }
  /* Lo que dice la píldora de Desde o de Hasta cuando va un solo calendario: su nombre y su día en cifras, con el
     molde de D.periodos (textos.lado, «{campo} {fecha}»): «Desde 01/12/2026». */
  const textoDelLado = (cual, f) => textosDeFechas().lado.replace('{campo}', camposDe()[cual]).replace('{fecha}', diaEnCifras(diaAMs(f[cual])));
  /* Las dos píldoras, Desde y Hasta (C.pildoras), que dicen cuál de los dos días cambia el calendario. Solo se ven
     cuando va un solo calendario: en el celular y en la tableta (estilo.css, .periodo__lados). */
  function ladosDe(nombre, f, lado) {
    return `<div class="periodo__lados" data-periodo-lados>${C.pildoras(`${nombre}-lado`, ['desde', 'hasta'].map((c) => [c, textoDelLado(c, f)]), lado, textosDeFechas().lados)}</div>`;
  }
  // Las píldoras Desde y Hasta, los dos calendarios, cada uno en el mes de su día, y «Listo»
  function calendarios(nombre, f) {
    return ladosDe(nombre, f, 'desde')
      + calendario(nombre, 'desde', f.desde.slice(0, 7), f) + calendario(nombre, 'hasta', f.hasta.slice(0, 7), f)
      + `<div class="periodo__listo"><button type="button" class="btn btn-2 btn-chico" data-periodo-listo>${C.esc(textosDeFechas().listo)}</button></div>`;
  }
  // El campo único y, debajo, los dos calendarios (cerrados: se abren al tocar el campo)
  function campoDeFechas(nombre, f) {
    const x = periodoQueElige() || {};
    const oye = textosDeFechas().oye.replace('{periodo}', x.nombre || '');
    return '<div class="periodo__rango">'
      + `<button type="button" class="campo-fechas" id="${C.esc(nombre)}-fechas" data-periodo-abrir aria-expanded="false" aria-controls="${C.esc(nombre)}-calendarios">`
      + `<span class="oculto">${C.esc(oye)}</span><span class="campo-fechas__texto" data-periodo-texto>${C.esc(textoDelCampo(f))}</span>${C.icono('calendar')}</button>`
      + `<div class="periodo__calendarios" id="${C.esc(nombre)}-calendarios" data-periodo-calendarios data-lado="desde" hidden>${calendarios(nombre, f)}</div>`
      + '</div>';
  }

  /* C.elegirPeriodo({ nombre, ids, elegido, fechas, etiqueta }) → HTML: los períodos de D.periodos que pide la
     pantalla (ids), en el orden y con el nombre de D.periodos, en píldoras (C.pildoras, a todo el ancho en el celular y
     en una fila), y si el elegido es Fechas, debajo el campo único con el rango («fechas», { desde, hasta } en
     AAAA-MM-DD, las de la vista de la pantalla; si no hay, los días de C.fechasDelPeriodo). Al tocar el campo se
     abren los dos calendarios a la vez, Desde y Hasta. etiqueta: el nombre del grupo para el lector de pantalla.
     Cuando cambia el período o un día, dispara en su contenedor (.periodo) el evento «periodo», que burbujea, con
     detail { nombre, id, fechas }: fechas trae Desde y Hasta con Fechas, y null con los demás. Al elegir Fechas, trae
     los días del período que se veía (C.fechasDelPeriodo). La pantalla escucha «periodo» y nada más, guarda id y
     fechas en su vista y vuelve a la página 1; no dibuja de nuevo este bloque, para que la marca de la píldora viaje y
     el día tocado no pierda el foco. */
  C.elegirPeriodo = function ({ nombre, ids, elegido, fechas, etiqueta }) {
    const lista = (D.periodos || []).filter((x) => (ids || []).includes(x.id));
    const elegidoEs = lista.find((x) => x.id === elegido);
    const f = elegidoEs && elegidoEs.elige ? (valen(fechas) ? fechas : C.fechasDelPeriodo(elegido)) : null;
    const dias = f ? ` data-desde="${C.esc(f.desde)}" data-hasta="${C.esc(f.hasta)}"` : '';
    return `<div class="periodo" data-periodo="${C.esc(nombre)}" data-elegido="${C.esc(elegidoEs ? elegido : '')}"${dias}>`
      + C.pildoras(nombre, lista.map((x) => [x.id, x.nombre]), elegido, etiqueta, { ancho: true, unaFila: true })
      + (f ? campoDeFechas(nombre, f) : '')
      + '</div>';
  };

  // El evento «periodo» del contenedor, con el período y sus fechas (null si no es Fechas)
  function avisarPeriodo(caja, id, fechas) {
    caja.dispatchEvent(new CustomEvent('periodo', { bubbles: true, detail: { nombre: caja.dataset.periodo, id, fechas: fechas ? { desde: fechas.desde, hasta: fechas.hasta } : null } }));
  }
  // Tocar otra píldora: con Fechas aparece el campo, cerrado, con los días del período que se veía; con otro, se va
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.matches || !t.matches('.periodo > .pildoras input[type="radio"]')) return;
    const caja = t.closest('.periodo');
    if (t.name !== caja.dataset.periodo || t.value === caja.dataset.elegido) return;
    const antes = caja.dataset.elegido;
    const x = periodoDe(t.value);
    caja.dataset.elegido = t.value;
    const rango = caja.querySelector(':scope > .periodo__rango');
    if (rango) rango.remove();
    delete caja.dataset.desde;
    delete caja.dataset.hasta;
    let f = null;
    if (x.elige) {
      f = C.fechasDelPeriodo(antes && (D.periodos || []).some((q) => q.id === antes) ? antes : t.value);
      caja.dataset.desde = f.desde;
      caja.dataset.hasta = f.hasta;
      caja.insertAdjacentHTML('beforeend', campoDeFechas(caja.dataset.periodo, f));
    }
    avisarPeriodo(caja, t.value, f);
  });

  // Tocar la píldora Desde o Hasta (con un solo calendario) muestra el calendario de ese día
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.matches || !t.matches('[data-periodo-lados] input[type="radio"]')) return;
    ponerLado(t.closest('.periodo'), t.value);
  });

  const fechasDe = (caja) => ({ desde: caja.dataset.desde, hasta: caja.dataset.hasta });
  // Dibuja de nuevo la tabla de un calendario en ese mes, con su nombre y sus flechas; el foco queda donde estaba si sigue
  function mostrarMes(caja, cual, mesVisto) {
    const cal = caja.querySelector(`[data-calendario="${cual}"]`);
    const nombre = cal.querySelector('[data-mes]');
    nombre.dataset.mes = mesVisto;
    nombre.textContent = nombreDelMes(mesVisto);
    cal.querySelector('[data-mes-despues]').disabled = mesVisto >= hoyClave().slice(0, 7);
    cal.querySelector('.calendario__dias').outerHTML = diasDelCalendario(caja.dataset.periodo, cual, mesVisto, fechasDe(caja));
  }
  // Pone las marcas del rango en los dos calendarios y el texto en el campo, sin dibujar de nuevo (el foco no se pierde)
  function marcar(caja) {
    const f = fechasDe(caja);
    caja.querySelector('[data-periodo-texto]').textContent = textoDelCampo(f);
    for (const r of caja.querySelectorAll('[data-periodo-lados] input[type="radio"]')) {
      r.nextElementSibling.textContent = textoDelLado(r.value, f);
    }
    for (const cal of caja.querySelectorAll('[data-calendario]')) {
      const cual = cal.dataset.calendario;
      const foco = diaConFoco(cal.querySelector('[data-mes]').dataset.mes, f[cual]);
      for (const b of cal.querySelectorAll('button[data-dia]')) {
        const k = b.dataset.dia;
        b.classList.toggle('calendario__dia--rango', k >= f.desde && k <= f.hasta);
        b.classList.toggle('calendario__dia--desde', k === f.desde);
        b.classList.toggle('calendario__dia--hasta', k === f.hasta);
        b.setAttribute('aria-pressed', k === f[cual] ? 'true' : 'false');
        b.tabIndex = k === foco ? 0 : -1;
      }
    }
  }
  function abrirFechas(caja) {
    const campo = caja.querySelector('[data-periodo-abrir]');
    const panel = caja.querySelector('[data-periodo-calendarios]');
    if (!campo || !panel || !panel.hidden) return;
    const f = fechasDe(caja);
    panel.innerHTML = calendarios(caja.dataset.periodo, f);
    panel.dataset.lado = 'desde';
    panel.hidden = false;
    campo.setAttribute('aria-expanded', 'true');
    guardarAlto(caja);
    traerPanel(panel);
  }
  /* Si el calendario queda bajo el borde de lo que se ve, la página baja lo justo para verlo entero. Si ya se ve
     entero, no se mueve nada. (Visto el 11-dic-2026 a 375 por 812: los últimos 14 px quedaban bajo la barra.) */
  const traerPanel = (panel) => panel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  /* Con los calendarios abiertos, la página no baja de su alto: un rango sin registros la acorta, y el calendario se
     corría bajo el dedo hasta dos filas de días (segunda revisión independiente del 11-dic-2026, 8). Al cerrar, vuelve
     a medir lo suyo. */
  function guardarAlto(caja) {
    const pagina = caja.closest('.pagina');
    if (!pagina) return;
    pagina.style.minHeight = '';
    pagina.style.minHeight = `${pagina.offsetHeight}px`;
  }
  function cerrarFechas(caja, conFoco) {
    const campo = caja.querySelector('[data-periodo-abrir]');
    const panel = caja.querySelector('[data-periodo-calendarios]');
    if (!campo || !panel || panel.hidden) return;
    panel.hidden = true;
    campo.setAttribute('aria-expanded', 'false');
    const pagina = caja.closest('.pagina');
    if (pagina) pagina.style.minHeight = '';
    if (conFoco) campo.focus();
  }
  /* Elegir un día en «cual»: ese día es Desde o Hasta; si el rango queda al revés, el otro pasa a ese mismo día (y su
     calendario va a ese mes, para que se vea). Las marcas y el campo cambian al momento y se avisa una vez. */
  function elegirDia(caja, cual, dia) {
    if (dia > hoyClave()) return;
    const f = fechasDe(caja);
    f[cual] = dia;
    const otro = cual === 'desde' ? 'hasta' : 'desde';
    if (f.desde > f.hasta) f[otro] = dia;
    if (f.desde !== caja.dataset.desde || f.hasta !== caja.dataset.hasta) {
      caja.dataset.desde = f.desde;
      caja.dataset.hasta = f.hasta;
      const calOtro = caja.querySelector(`[data-calendario="${otro}"] [data-mes]`);
      if (calOtro && calOtro.dataset.mes !== f[otro].slice(0, 7)) mostrarMes(caja, otro, f[otro].slice(0, 7));
      marcar(caja);
      avisarPeriodo(caja, caja.dataset.elegido, f);
    }
    if (cual === 'desde' && unSoloCalendario(caja)) {
      /* Con un solo calendario, después de Desde pasa solo a Hasta, en el mes del día elegido y con el foco en él.
         También si tocó el día que ya estaba en Desde: quien quiere del 1 al 5 toca el 1, aunque ya esté marcado, y
         después el 5. (Segunda revisión independiente del 11-dic-2026, 1: se quedaba en Desde, y el 5 cambiaba
         Desde.) */
      ponerLado(caja, 'hasta');
      enfocarDia(caja, 'hasta', dia);
    } else {
      // El último calendario usado es el que se sigue viendo si al rotar queda uno solo (la misma revisión, 7)
      ponerLado(caja, cual);
    }
  }
  // Va un solo calendario cuando se ven las píldoras Desde y Hasta (celular y tableta, estilo.css)
  function unSoloCalendario(caja) {
    const lados = caja.querySelector('[data-periodo-lados]');
    return Boolean(lados) && getComputedStyle(lados).display !== 'none';
  }
  // Muestra el calendario de «cual» (Desde o Hasta) y marca su píldora
  function ponerLado(caja, cual) {
    const panel = caja.querySelector('[data-periodo-calendarios]');
    if (!panel) return;
    panel.dataset.lado = cual;
    const radio = panel.querySelector(`[data-periodo-lados] input[value="${cual}"]`);
    if (radio) radio.checked = true;
  }
  // Mueve el foco a ese día de ese calendario (cambia de mes si hace falta), con el orden de Tab en él
  function enfocarDia(caja, cual, dia) {
    const cal = caja.querySelector(`[data-calendario="${cual}"]`);
    if (cal.querySelector('[data-mes]').dataset.mes !== dia.slice(0, 7)) mostrarMes(caja, cual, dia.slice(0, 7));
    const b = cal.querySelector(`button[data-dia="${dia}"]`);
    if (!b) return;
    for (const x of cal.querySelectorAll('button[data-dia]')) x.tabIndex = x === b ? 0 : -1;
    b.focus();
  }

  /* Tocar fuera cierra los calendarios abiertos. Escucha en la captura: así cierra también si lo tocado corta el
     evento, como las filas de categoría de Reportes (revisión independiente del 11-dic-2026, 1.4). */
  document.addEventListener('click', (e) => {
    const t = e.target;
    const propio = t && t.closest ? t.closest('.periodo__rango') : null;
    for (const r of document.querySelectorAll('.periodo__rango')) {
      if (r !== propio) cerrarFechas(r.closest('.periodo'), false);
    }
  }, true);
  /* Con el teclado, salir de los calendarios con Tab los cierra, sin mover el foco: abiertos, taparían lo que tiene el
     foco (EX-18, WCAG 2.4.11; segunda revisión independiente del 11-dic-2026, 3). Tocar el título o el hueco entre los
     dos lleva el foco a main.contenido, que los contiene: eso no los cierra. Solo con el teclado: con el puntero, el
     foco llega al apretar, y cerrarlos ahí movía la página antes de soltar y el clic en «Siguiente» se perdía; los
     cierra el clic, arriba. */
  let conTeclado = false;
  document.addEventListener('keydown', () => { conTeclado = true; }, true);
  document.addEventListener('pointerdown', () => { conTeclado = false; }, true);
  document.addEventListener('focusin', (e) => {
    if (!conTeclado) return;
    for (const r of document.querySelectorAll('.periodo__rango')) {
      if (!r.contains(e.target) && !e.target.contains(r)) cerrarFechas(r.closest('.periodo'), false);
    }
  });
  // Al rotar o cambiar el ancho con los calendarios abiertos, se acomodan para verse enteros (la misma revisión, 7)
  window.addEventListener('resize', () => {
    const panel = document.querySelector('[data-periodo-calendarios]:not([hidden])');
    if (!panel) return;
    guardarAlto(panel.closest('.periodo'));
    traerPanel(panel);
  });
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    const propio = t.closest('.periodo__rango');
    if (!propio) return;
    const caja = propio.closest('.periodo');
    if (t.closest('[data-periodo-abrir]')) {
      /* El segundo toque de un doble toque no cierra lo que el primero abrió, ni elige un día si la página bajó y el
         calendario quedó bajo el dedo (revisiones del 11-dic-2026, 1.2 y, la segunda, 2) */
      C.sinDobleToque();
      if (caja.querySelector('[data-periodo-calendarios]').hidden) abrirFechas(caja);
      else cerrarFechas(caja, false);
      return;
    }
    if (t.closest('[data-periodo-listo]')) {
      cerrarFechas(caja, true);
      return;
    }
    const flecha = t.closest('[data-mes-antes], [data-mes-despues]');
    if (flecha && !flecha.disabled) {
      const cal = flecha.closest('[data-calendario]');
      const visto = cal.querySelector('[data-mes]').dataset.mes;
      const mes = correrMes(`${visto}-01`, flecha.matches('[data-mes-antes]') ? -1 : 1).slice(0, 7);
      mostrarMes(caja, cal.dataset.calendario, mes);
      // Si la flecha se apagó (llegó al mes de hoy), el foco pasa al día del calendario que está en el orden de Tab
      if (flecha.disabled) {
        const dia = cal.querySelector('button[data-dia][tabindex="0"]');
        if (dia) dia.focus();
      }
      return;
    }
    const boton = t.closest('button[data-dia]');
    if (boton && !boton.disabled) {
      // Con un solo calendario, el segundo toque de un doble toque en Desde caería en el mismo día de Hasta
      C.sinDobleToque();
      elegirDia(caja, boton.closest('[data-calendario]').dataset.calendario, boton.dataset.dia);
    }
  });

  /* El teclado dentro de un calendario: flechas, un día o una semana; Inicio y Fin, el primer y el último día de la
     semana; Re Pág y Av Pág, un mes. Nunca va a un día después de hoy: se queda en hoy. Escape cierra y vuelve al
     campo. Enter y Espacio eligen (son botones). */
  const PASOS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    let propio = t.closest('.periodo__rango');
    /* Escape con el foco en la página o en lo que contiene los calendarios (después de tocar el título o el hueco
       entre ellos, el foco va al body o a main.contenido, que tiene tabindex -1): cierra los calendarios abiertos que
       están dentro de lo que tiene el foco (revisión del 11-dic-2026, 1.5) */
    if (!propio && e.key === 'Escape') {
      const abierto = [...document.querySelectorAll('.periodo__rango [data-periodo-calendarios]:not([hidden])')]
        .find((x) => t === document.body || t === document.documentElement || t.contains(x));
      propio = abierto ? abierto.closest('.periodo__rango') : null;
    }
    if (!propio) return;
    const caja = propio.closest('.periodo');
    if (e.key === 'Escape') {
      if (!caja.querySelector('[data-periodo-calendarios]').hidden) {
        e.preventDefault();
        cerrarFechas(caja, true);
      }
      return;
    }
    // Un Enter sostenido cuenta como uno: si no, elegiría el mismo día en Desde y en Hasta, o abriría y cerraría
    if (e.key === 'Enter' && e.repeat && !t.closest('[data-mes-antes], [data-mes-despues]')) {
      e.preventDefault();
      return;
    }
    const boton = t.closest('button[data-dia]');
    if (!boton || e.altKey || e.ctrlKey || e.metaKey) return;
    const dia = boton.dataset.dia;
    const semana = (diaDeSemana(dia) - ((pais().inicioSemana) || 0) + 7) % 7;
    let destino = null;
    if (PASOS[e.key]) destino = correrDia(dia, PASOS[e.key]);
    else if (e.key === 'Home') destino = correrDia(dia, -semana);
    else if (e.key === 'End') destino = correrDia(dia, 6 - semana);
    else if (e.key === 'PageUp') destino = correrMes(dia, -1);
    else if (e.key === 'PageDown') destino = correrMes(dia, 1);
    if (!destino) return;
    e.preventDefault();
    const hoy = hoyClave();
    if (destino > hoy) destino = hoy;
    if (destino !== dia) enfocarDia(caja, boton.closest('[data-calendario]').dataset.calendario, destino);
  });

  // ---------- Arranque y franja de la maqueta ----------

  /* C.arrancar() → nada. Carga los datos, dibuja el menú desde D.menu, conecta la barra de la maqueta, escucha
     hashchange y abre la ruta, o la primera del menú. Deja document.body.dataset.listo en «si» cuando la pantalla
     terminó de dibujarse (las pruebas lo esperan). */
  C.arrancar = function () {
    document.body.dataset.listo = 'no';
    cargar();
    const n = C.negocio();
    document.querySelector('#app').innerHTML = `
      <aside class="lateral">
        <div class="lateral__negocio"><img class="logo-claro" src="../../marca/logo/coddvisor-isotipo.svg" alt=""><img class="logo-oscuro" src="../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg" alt=""><div><strong>${C.esc(n.nombre)}</strong><span>Plan ${C.esc(n.planNombre)}, ${C.esc(n.regimenNombre)}</span></div></div>
        <nav class="lateral__menu" aria-label="Menú"></nav>
      </aside>
      <main class="contenido" tabindex="-1"></main>
      <nav class="barra" aria-label="Menú"></nav>
      <p class="oculto" data-anuncio aria-live="polite"></p>`;
    window.addEventListener('hashchange', pintar);

    const prueba = document.querySelector('.prueba');
    const html = document.documentElement;
    const tema = prueba && prueba.querySelector('[data-accion="tema"]');
    const pintarTema = () => {
      const oscuro = html.dataset.tema === 'oscuro';
      if (!tema) return;
      tema.innerHTML = C.icono(oscuro ? 'sun' : 'moon');
      tema.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    };
    html.dataset.tema = almacen.getItem(LLAVE_TEMA) || html.dataset.tema || 'claro';
    pintarTema();
    // C.tema(valor) → nada. Pone el modo «claro» u «oscuro» (sin valor, cambia al otro) y lo recuerda en este navegador.
    C.tema = function (valor) {
      html.dataset.tema = valor === 'claro' || valor === 'oscuro' ? valor : html.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
      almacen.setItem(LLAVE_TEMA, html.dataset.tema);
      pintarTema();
      moverMarcas(false);
    };
    if (prueba) {
      tema.onclick = () => C.tema();
      const vista = (celular) => {
        document.body.classList.toggle('ver-celular', celular);
        prueba.querySelector('[data-accion="ver-compu"]').setAttribute('aria-pressed', String(!celular));
        prueba.querySelector('[data-accion="ver-celular"]').setAttribute('aria-pressed', String(celular));
        almacen.setItem(LLAVE_VISTA, celular ? 'celular' : 'compu');
        requestAnimationFrame(() => moverMarcas(false));
      };
      vista(almacen.getItem(LLAVE_VISTA) === 'celular');
      prueba.querySelector('[data-accion="ver-compu"]').onclick = () => vista(false);
      prueba.querySelector('[data-accion="ver-celular"]').onclick = () => vista(true);
      // Cambiar todos los datos se puede deshacer: vuelven los de antes (EX-11).
      const cambiarDatos = (fn, texto) => {
        const antes = JSON.parse(JSON.stringify(datos));
        if (fn() === false) return;
        const despues = cambios;
        C.avisar(texto, { deshacer: () => {
          // Si guardó algo después (una venta, una caja), deshacer lo borraría: no se deshace.
          if (cambios !== despues) C.avisar('Ya guardó algo nuevo después. No se puede deshacer.', { icono: 'info' });
          else reemplazarTodo(antes);
        } });
      };
      const cero = prueba.querySelector('[data-accion="reiniciar"]');
      if (cero) cero.onclick = () => cambiarDatos(C.empezarDeCero, 'La maqueta empezó de cero.');
      const ejemplo = prueba.querySelector('[data-accion="ejemplo"]');
      if (ejemplo) ejemplo.onclick = () => cambiarDatos(C.datosDeEjemplo, 'Volvieron los datos de ejemplo.');
    }
    // Al cambiar el ancho, la marca de las pestañas vuelve a su lugar.
    window.addEventListener('resize', () => moverMarcas(false));
    /* Otra pestaña con la maqueta guardó: se leen sus datos, para no pisarlos con los de esta ni repetir un número.
       Se vuelve a dibujar si no hay un diálogo abierto ni un campo a medio llenar. */
    window.addEventListener('storage', (e) => {
      if (e.key !== LLAVE) return;
      const cols = desdeTexto(e.newValue);
      if (!cols) {
        // Otra pestaña con una versión vieja de la maqueta: lo que guarde allá se pisa con lo de aquí.
        if (e.newValue != null) C.avisar('Otra pestaña tiene una versión vieja de la maqueta. Recárguela para no perder lo que guarde.', { icono: 'alert' });
        return;
      }
      datos = completar(cols);
      cambios++;
      avisarCambio('todas');
      const foco = document.activeElement;
      const ocupado = document.querySelector('#capas .modal-fondo') || (foco && foco.matches && foco.matches('input, select, textarea'));
      if (!ocupado) pintar();
    });
    pintar();
    if (avisoAlArrancar) C.avisar(avisoAlArrancar, { icono: soloEnMemoria ? 'alert' : 'info' });
  };

  window.C = C;
})();
