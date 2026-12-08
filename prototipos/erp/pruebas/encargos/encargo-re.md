Usted corre las pruebas de regresión de una maqueta de ERP (HTML, CSS y JS a mano) y me dice qué se rompió de verdad. NO edite ningún archivo de la maqueta (`prototipos/erp/`, con un espacio al final de «Proyectos »): solo lee, corre pruebas y reporta. No haga commit, no publique, no use la red salvo 127.0.0.1.

## Dónde está todo
Carpeta de pruebas: `prototipos/erp/pruebas/` (entre ahí con `cd` en cada comando; el directorio del shell se reinicia).
- `capturar.mjs`: corre un archivo de escenas (`<suite>.json`) contra la maqueta y deja en la carpeta de capturas un PNG y un informe por escena (el `revision` de cada escena y sus problemas). Uso directo: `SERVIDOR=8766 PUERTO=<puerto> node capturar.mjs <suite>.json <carpeta>`.
- El servidor ya está arriba en el puerto 8766. No lo detenga ni levante otro.
- `todas.sh suite1 suite2 …`: corre varias suites seguidas (usa puertos de Chrome desde el 9350). No corra dos `todas.sh` a la vez. No use los puertos 9391 ni 9401 a 9409: son de otros.
- `final.sh`: léalo. Lista los grupos de suites de la regresión completa (el último grupo corre con `ANTES` que pone el plan Premium). Corra los grupos uno por uno con `todas.sh`, igual que hace `final.sh`. Faltan en `final.sh` las suites `s-rol4`, `mod`, `ini`, `nav3` y `menu2`: córralas también.
- `ref/<suite>.json`: el resultado de referencia de 50 suites, de antes de los cambios de hoy. `compara.py suite1 suite2 …` imprime las escenas cuyo `revision` o título cambió frente a `ref/`. `refallas.py` y `lint.py`: léalos antes de usarlos.

## Qué cambió hoy a propósito (no lo reporte como falla; sí dígame si una escena vieja quedó obsoleta por esto)
- Los planes se reordenaron: Básico (`p1`) ya no trae funciones de pago; Pro (`p2`, con el que arranca la maqueta) trae separaciones, cotizaciones, promociones, comisiones, reposición, conteos, traslados y guías, pagos a proveedores, gastos, personal, roles a medida, informes, metas y aprobaciones; Premium (`p3`) suma canales, abastecimiento, planilla, historial de cambios, campos y documentos a medida, automatizaciones e integraciones. Por eso en Pro ahora hay pantallas con candado (canales, tienda en línea, ferias, pedidos, confección, consignación) que antes se abrían: una escena vieja que entra a esas pantallas sin poner el plan Premium ahora verá «Esto viene con el plan Premium».
- Hay una pantalla nueva «Módulos» en Ajustes y una tarjeta «Módulos» en el índice de Ajustes.
- «Su equipo» y «Roles y permisos» salieron del índice de Ajustes y están en el menú lateral, grupo «Personal». El índice de Ajustes tiene ahora los grupos «Su negocio», «A su medida» (si hay pantallas), «Avisos» y «Seguridad y privacidad». La pantalla «Roles y permisos» ya no tiene enlace «volver».
- El menú lateral cambió: grupos nuevos «Personal» y «Control», más filas en «Ventas», «Compras», «Productos», «Dinero» y «Reportes», y ahora una fila del menú no sale para quien no tiene permiso de abrir esa pantalla.
- La tabla de permisos tiene más filas y los roles tienen permisos nuevos (asistencia, horarios, planilla, ver sueldos, reclamos).
- Inicio puede mostrar avisos nuevos de módulos («Registre a Carlos en el T-Registro», «El contrato de Lucía vence pronto» y otros).
- La hora del día cambia algunos textos: ignore diferencias de hora y fecha.

## Ojo con los fallos pasajeros
Hay nueve ayudantes escribiendo archivos de la maqueta ahora mismo (`gestion.js`, `gastos.js`, `reclamos.js`, `trabajadores.js`, `asistencia.js`, `planilla.js`, `informes.js`, `control.js`, `personalizar.js`, `automatizar.js` y el final de `estilo.css`). Una escena puede fallar porque un archivo estaba a medio guardar («C is not defined», «Unexpected end of input», «reading 'e'», un selector que «no está»). Antes de dar una falla por real, repita esa escena sola dos veces con unos segundos de diferencia (arme un JSON con solo esa escena, como hace `refallas.py`, y córralo con `SERVIDOR=8766 PUERTO=9392 node capturar.mjs <archivo>.json <carpeta>`). Solo es real si falla las dos veces.

## Qué quiero de vuelta (corto, en español)
1. Cuántas suites y escenas corrió y cuántas pasaron.
2. La lista de fallas reales, cada una con: suite y escena, qué esperaba y qué obtuvo, y la causa más probable leyendo el código de la maqueta (archivo y línea). Separe: (a) regresión de verdad en la maqueta, (b) escena vieja que quedó obsoleta por un cambio hecho a propósito, con la corrección exacta que propone para la escena (no para la maqueta).
3. Los cambios de resultado frente a `ref/` que no sean de la lista de arriba.
4. Para las escenas obsoletas del punto 2b, puede corregir el archivo de escenas en la carpeta de pruebas (no la maqueta) y volver a correrlo; diga cuáles corrigió.
Guarde su salida completa en `prototipos/erp/pruebas/regresion-informe.md`.