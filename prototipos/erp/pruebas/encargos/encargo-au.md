Usted dibuja un módulo de una maqueta de ERP (HTML, CSS y JS a mano, sin librerías) en español del Perú. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen:
1. `prototipos/erp/pruebas/brief-comun.md`
2. `prototipos/erp/pruebas/brief-d.md`
3. `prototipos/erp/pruebas/brief-e.md`

## Su encargo: automatizaciones e integraciones
- Su archivo: `automatizar.js` (ya existe vacío y ya está cargado). Su bloque de CSS: `/* ---------- Propuesta: automatizaciones e integraciones ---------- */` al final de `estilo.css`.
- Su prefijo de pruebas: `au` (escenas en `prototipos/erp/pruebas/au/escenas.json`, capturas en `…/au/cap`). Su puerto de Chrome: `PUERTO=9409`.
- Plan: Premium (funciones `automatizaciones` e `integraciones`, ya registradas). Las pruebas van con `C.E.negocioDatos.plan='p3'`; pruebe además el candado en Pro.
- Lea primero `ajustes.js` (sus pantallas y la de «Avisos y mensajes», ruta `ajustes-avisos`, que ya tiene el mensaje para recordar un cobro y qué se avisa en Inicio: no lo duplique, enlácelo o súmese a él), cómo se manda un mensaje por WhatsApp en la maqueta (`canales.js`, `clientes.js`, `dinero.js`: busque «whatsapp»), el segundo paso con código (`C.dosPasos` en `equipo.js`, cerca de la línea 108) y «Sus datos» (`ajustes-datos`, la descarga).
- Las pantallas van con `activo: 'ajustes'` y `volver: ['ajustes', 'Ajustes']`. El índice de Ajustes ya les pone su tarjeta en el grupo «A su medida». Las cambia quien tiene el permiso `ajustes`.

Rutas (nombres fijos):
1. `automatizaciones` (y, si le sirve, `automatizacion-<id>`): tareas que el sistema hace solo. Arriba, cuántas tiene prendidas y qué hicieron esta semana, en una línea. Un catálogo de recetas listas, cada una en palabras del dueño («Cuando falten 3 días para que venza una deuda, recuérdeselo al cliente por WhatsApp»): recordar un cobro, avisar el poco stock al encargado, mandar el resumen del día al dueño al cerrar las cajas, avisar cuando una caja cierra con diferencia, saludar por su cumpleaños con un vale, recordar un contrato o un vencimiento, avisar a un cliente que su separación está por vencer. Cada receta se prende y se apaga, y al abrirla se cambian sus datos (cuántos días antes, a qué hora, a quién, el texto del mensaje con su vista previa) y se ve lo que hizo («Ayer avisó a 3 clientes») y si algo falló. «Armar una propia»: cuando [pasa esto] si [se cumple esto] entonces [haga esto], con tres selectores y frases completas, no un diagrama. Pausar todas. Lo que escribe a un cliente dice con claridad desde dónde sale y que el cliente puede pedir que no le escriban. Nada se manda de verdad. Exponga `C.avisosAutomatizaciones()` (una tarea que falló o que necesita un dato).
2. `integraciones` (y, si le sirve, `integracion-<id>`): conectar Coddvisor con lo de afuera, sin nombrar marcas. Tarjetas por tipo: «Su contador» (le llega cada mes la hoja con ventas, compras y asientos), «Hojas de cálculo» (una descarga programada), «Su banco» (leer el estado de cuenta para cuadrar cobros: propuesta, «pronto»), «Otro sistema» con dos partes: llaves de acceso (crear una con nombre y alcance solo lectura o lectura y escritura, verla una sola vez, revocarla; crearla pide el segundo paso con `C.dosPasos`; la llave que se muestra es de ejemplo a todas luces y lo dice) y avisos a otro sistema (a qué dirección, qué hechos y el historial de envíos con su resultado). Cada conexión dice su estado, cuándo se usó por última vez y qué datos salen del negocio. Desconectar con Deshacer. Solo el dueño.

Que se vea como lo más alto del plan Premium y aun así simple: poco texto, valores de fábrica buenos, estados vacíos, celular y oscuro. Pruebe con los cuatro roles (registre `D.permisosAcciones` y `D.permisosRutas`).

Entregue su informe final como pide `brief-d.md`.