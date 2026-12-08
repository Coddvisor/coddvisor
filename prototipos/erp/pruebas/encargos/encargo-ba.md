Usted dibuja un módulo de una maqueta de ERP (HTML, CSS y JS a mano, sin librerías) en español del Perú. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen:
1. `prototipos/erp/pruebas/brief-comun.md`
2. `prototipos/erp/pruebas/brief-d.md`
3. `prototipos/erp/pruebas/brief-e.md`
Usted es de una tercera tanda: ahora hay trece ayudantes a la vez. Además de los archivos que nombra `brief-e.md`, otros están escribiendo `informes.js`, `control.js`, `personalizar.js`, `automatizar.js`, `fidelidad.js` y `contratos.js`. No dependa de ninguno.

## Su encargo: bancos y conciliación
- Su archivo: `bancos.js` (ya existe vacío y ya está cargado). Su bloque de CSS: `/* ---------- Propuesta: bancos y conciliación ---------- */` al final de `estilo.css`.
- Su prefijo de pruebas: `ba` (escenas en `prototipos/erp/pruebas/ba/escenas.json`, capturas en `…/ba/cap`). Su puerto de Chrome: `PUERTO=9411`.
- Plan: Premium (función `bancos`, ya registrada: rutas `bancos` y `conciliacion-…`). Las pruebas van con `C.E.negocioDatos.plan='p3'`; pruebe además el candado en Pro.
- El menú ya espera su ruta en el grupo «Dinero»: `bancos` («Bancos y conciliación», también marca las rutas que empiezan con `conciliacion-`). Use `activo: 'bancos'`.
- Lea primero `dinero.js` entero y, en `nucleo.js` cerca de la línea 508, los lugares donde está el dinero (`C.lugar`, `C.cuantoTiene`, `C.movimientosDinero`, `C.veSaldos`), la pantalla «Cajas y su dinero» (`cobros-dinero`) y «Medios de cobro y su dinero» en `ajustes.js` (`ajustes-dinero`: ahí se crean las cuentas y billeteras). No cree otro registro de cuentas: use los lugares que ya existen. Los saldos solo los ve quien `C.veSaldos()`.

Rutas (nombres fijos):
1. `bancos` («Bancos y conciliación»): responde «¿lo que dice mi banco cuadra con lo que anoté?». Por cada cuenta de banco y cada billetera (Yape y Plin se pueden nombrar; los bancos no: «su banco», «cuenta corriente en soles»): su saldo según Coddvisor, hasta qué día está conciliada, y cuántos movimientos faltan cuadrar. Las conciliaciones hechas, por mes. El botón principal: «Conciliar» una cuenta.
2. `conciliacion-<id>`: el dueño sube el estado de cuenta de su banco (se simula: un archivo de ejemplo ya cargado; diga qué formatos aceptaría) y ve dos columnas, lo del banco y lo anotado en Coddvisor. El sistema empareja solo lo que coincide en monto y fecha cercana, y deja a la vista lo que no cuadra, con su razón probable y una acción en palabras del dueño: un cobro por Yape que nadie anotó (anotarlo como cobro de una venta o de una deuda), una comisión del banco (anotarla como gasto), un pago anotado que el banco no muestra todavía (dejarlo pendiente), un monto distinto (ver la diferencia). Emparejar a mano dos movimientos, deshacer un emparejamiento, y cerrar la conciliación cuando la diferencia es cero o cuando el dueño acepta dejar pendientes con un motivo. Una conciliación cerrada no se edita: se reabre con un movimiento nuevo que queda anotado. Arriba siempre: saldo del banco, saldo en Coddvisor y la diferencia. Lo que se anota desde aquí entra como movimiento de dinero como lo hacen `dinero.js` y `compras.js` (reúse sus funciones; si no están expuestas, dígalo en su informe como parche y simúlelo en su propio estado).
- Exponga `C.avisosBancos()` (por ejemplo, una cuenta sin conciliar hace más de un mes; solo para quien ve saldos).
- Concilia quien ve los saldos y tiene permiso sobre el dinero del negocio (use permisos que ya existen y dígalo en su informe); el contador puede leer.

Que un dueño sin contador lo entienda: nada de «partidas» ni «asientos»; diga «lo que cuadra» y «lo que falta». Poco texto, estados vacíos, celular (las dos columnas se vuelven una lista con pestañas) y oscuro. Registre `D.permisosAcciones` y `D.permisosRutas`, y pruebe con los cuatro roles.

Entregue su informe final como pide `brief-d.md`.