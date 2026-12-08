Usted dibuja un módulo de una maqueta de ERP (HTML, CSS y JS a mano, sin librerías) en español del Perú. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen:
1. `prototipos/erp/pruebas/brief-comun.md`
2. `prototipos/erp/pruebas/brief-d.md`
3. `prototipos/erp/pruebas/brief-e.md`

## Su encargo: aprobaciones a distancia e historial de cambios
- Su archivo: `control.js` (ya existe vacío y ya está cargado). Su bloque de CSS: `/* ---------- Propuesta: aprobaciones e historial de cambios ---------- */` al final de `estilo.css`.
- Su prefijo de pruebas: `co` (escenas en `prototipos/erp/pruebas/co/escenas.json`, capturas en `…/co/cap`). Su puerto de Chrome: `PUERTO=9407`.
- Lea primero: cómo se autoriza hoy en persona con PIN (`C.autorizar` en `pdv.js`, cerca de la línea 584), las reglas de la tienda (`ajustes.js`, ruta `ajustes-reglas`, y `D.reglas` en `datos.js`), los roles y permisos (`datos.js` desde la línea ~106 y ~139), el registro «Quién vio qué» (`equipo.js`, ruta `consultas`) y los «Últimos cambios» de Ajustes (`historial()` en `ajustes.js`, guarda en `C.E.historialAjustes`).

Rutas (nombres fijos; el menú ya las espera en el grupo «Control»):
1. `aprobaciones` («Aprobaciones», plan Pro, función `aprobaciones`): hoy lo delicado se autoriza en persona con el PIN del encargado. Esta pantalla agrega el visto bueno a distancia: la vendedora pide, y el dueño o el encargado aprueban desde su celular sin estar en la tienda.
   - «Por aprobar»: cada pedido dice quién lo pide, en qué sede y caja, qué es (un descuento sobre su tope, anular una venta, devolver sin comprobante, un ajuste de stock grande, una compra o un gasto sobre un monto), cuánto, y hace cuánto espera. Aprobar o rechazar (rechazar pide un motivo corto), con Deshacer. En celular tiene que poder resolverse con el pulgar.
   - «Reglas»: qué pide visto bueno, desde qué monto o porcentaje y de quién (encargado de la sede o dueño). Cada regla se prende y se apaga y su tope es un dato. No duplique el panel «Reglas de su tienda»: si una regla ya existe ahí, muéstrela y enlace; las nuevas márquelas como propuesta.
   - «Resueltas»: historial con quién aprobó, cuándo y cuánto tardó.
   - Aprueba quien tiene el permiso `autorizar` (el encargado, solo lo de su sede); cambia las reglas quien tiene `ajustes`. Quien pide ve el estado de sus propios pedidos.
   - Exponga `C.avisosAprobaciones()` (pedidos que esperan; ya filtrado por permiso y por sede).
2. `bitacora` («Historial de cambios», plan Premium, función `bitacora`): responde «¿quién cambió esto y cuándo?» en todo el negocio. Lista por día, con quién, desde qué aparato y sede, qué cambió con su antes y su después (un precio, un stock a mano, una regla, un permiso, una caja que cerró con diferencia, un comprobante anulado), y un enlace a la pantalla donde pasó. Filtros en una fila: persona, tema, sede y fechas; buscador. Lo delicado se resalta. Descarga simulada. Diga cuánto tiempo se guarda (dato, propuesta). Es solo lectura: nada se borra ni se edita. Siembre sus propios hechos de ejemplo, coherentes con las personas y sedes de la maqueta, y sume lo que el sistema ya anota (`C.E.historialAjustes`) sin modificarlo. La ve el dueño; decida con permisos que ya existen qué ve un encargado (lo de su sede) y dígalo en su informe.

Cada pantalla: poco texto, la primera línea responde la pregunta del dueño, estado vacío, celular y oscuro. Pruebe con los cuatro roles y con los planes menores (candado: `aprobaciones` en Básico, `bitacora` en Pro).

Entregue su informe final como pide `brief-d.md`.