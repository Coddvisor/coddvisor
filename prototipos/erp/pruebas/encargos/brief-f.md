# Terminar un encargo que quedó a medias

Un ayudante anterior empezó su encargo y se cortó por un límite de uso, a mitad del trabajo. Usted lo termina. Su encargo original está en `prototipos/erp/pruebas/encargo-<su prefijo>.md`: léalo entero después de `brief-comun.md`, `brief-d.md` y `brief-e.md` (todo lo que dicen vale).

## Cómo seguir
- **No sabe en qué quedó.** Antes de tocar nada, lea su archivo `.js` entero, su bloque de CSS al final de `estilo.css` y lo que dejó en su carpeta de pruebas (`…/scratchpad/<su prefijo>/`: escenas, generadores, capturas). Sus últimos pasos pudieron quedar a medio escribir.
- **No empiece de cero.** Respete lo que ya funciona y lo que ya se decidió (datos, nombres, rutas, textos), salvo que rompa una regla de los briefs. Complete lo que falte del encargo y corrija lo que esté roto.
- **Compruebe uno por uno:** cada ruta del encargo existe y abre sin error con los cuatro roles (dueña, encargado, vendedora, contador) y con el plan menor (candado); cada función `C.avisos…` del encargo existe, devuelve `[{ id, tono, icono, titulo, texto, ruta, boton }]` y ya viene filtrada por permiso; cada acción que cambia algo está en `D.permisosAcciones` y cada pantalla restringida en `D.permisosRutas`; todo lo que se hace lleva su aviso con Deshacer; su bloque de CSS está y cierra bien; `node --check` y `lint.py` en cero; nada de «·», ni marcas, ni rutas de la computadora; textos de «usted».
- **Pruebe al final con una corrida completa** de su `escenas.json` (reúse las escenas que dejó el anterior; si faltan, escríbalas) y mire las capturas con Read en computadora (1440×900), celular (390×844) y oscuro. Si una escena falla por un archivo ajeno a medio guardar, córrala de nuevo.

## Lo que cambió desde que se escribió su encargo
- Ya están terminados y probados: `gestion.js` (cotizaciones y órdenes de compra), `trabajadores.js`, `asistencia.js` y `planilla.js`. Puede usar lo que exponen, si le sirve: `C.armarOrden`, `C.cotizacion(id)`, `C.ordenCompra(id)`, `C.costoLaboral(regimen, sueldo, hijos)`, `C.resumenAsistencia(id, anio, mes)`, `C.calendarioPlanilla()` (lo que vence de la planilla, con su monto), `C.boletasDe(id)`, y de `personal.js`: `C.trabajadores()`, `C.sueldoNeto(t)`, `C.costoDe(t)`, `C.veSueldos()`. Pregunte siempre si existen (`if (C.calendarioPlanilla)`) antes de llamarlas.
- El menú lateral: «Personal» trae Su equipo, Roles y permisos, Trabajadores, Asistencia, Horarios, Vacaciones y permisos, Adelantos y préstamos, Contratos y Planilla; «Control» trae Aprobaciones, Historial de cambios, Libro de Reclamaciones y Vencimientos; «Clientes» trae Clientes y proveedores, Programa de puntos y Campañas; «Dinero» suma Bancos y conciliación; «Reportes» suma Inventario, Compras, Clientes y Metas de venta. Una fila no sale para quien no puede abrir esa pantalla.
- Inicio ya conecta solo las funciones `C.avisos…` de cada módulo (no toque `inicio.js`) y muestra ocho avisos de entrada.
- Hay ocho ayudantes a la vez, cada uno terminando su propio módulo: `gastos.js` y `reclamos.js`, `informes.js`, `control.js`, `personalizar.js`, `automatizar.js`, `fidelidad.js`, `bancos.js`, `contratos.js`, y uno que corre la regresión. Toque solo sus archivos.
- Su puerto de Chrome es el de su encargo. Si al correr `capturar.mjs` el puerto está ocupado, use ese número más 20 (por ejemplo, 9426 en vez de 9406). No detenga procesos ajenos.

## Su informe final
El que pide `brief-d.md`, y además: qué dejó hecho el anterior, qué completó o corrigió usted, y cuántas escenas corrió en la corrida completa final y con cuántos problemas.
