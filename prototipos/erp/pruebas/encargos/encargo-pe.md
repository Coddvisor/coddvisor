Usted dibuja un módulo de una maqueta de ERP (HTML, CSS y JS a mano, sin librerías) en español del Perú. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen:
1. `prototipos/erp/pruebas/brief-comun.md`
2. `prototipos/erp/pruebas/brief-d.md`
3. `prototipos/erp/pruebas/brief-e.md`

## Su encargo: campos a su medida y sus documentos
- Su archivo: `personalizar.js` (ya existe vacío y ya está cargado). Su bloque de CSS: `/* ---------- Propuesta: campos y documentos a medida ---------- */` al final de `estilo.css`.
- Su prefijo de pruebas: `pe` (escenas en `prototipos/erp/pruebas/pe/escenas.json`, capturas en `…/pe/cap`). Su puerto de Chrome: `PUERTO=9408`.
- Plan: Premium (función `a-medida`, ya registrada). Las pruebas van con `C.E.negocioDatos.plan='p3'`; pruebe además el candado en Pro.
- Lea primero `ajustes.js` (cómo son sus pantallas: `fila-ajuste`, interruptores, paneles, «Últimos cambios»), la pantalla «Comprobantes» y «Tiquetera» de Ajustes, cómo se ve un comprobante y un ticket impreso (`emitir.js`, `pdv.js`, `ventas.js`: busque «ticket», «imprimir», «vista»), y los datos del negocio (`C.negocio()`, `C.E.negocioDatos`, el logo en `nucleo.js`).
- Las dos pantallas van con `activo: 'ajustes'` y `volver: ['ajustes', 'Ajustes']`. El índice de Ajustes ya les pone su tarjeta en el grupo «A su medida». Cambia quien tiene el permiso `ajustes`.

Rutas (nombres fijos):
1. `ajustes-campos` («Campos a su medida»): el dueño agrega sus propios datos a lo que ya registra, sin pedirle nada a nadie. Por tipo de ficha (producto, cliente, proveedor, venta, compra y trabajador, en pestañas o un selector): la lista de campos propios con su nombre, su tipo (texto, número, fecha, lista de opciones, sí o no), si es obligatorio y dónde se ve (en la ficha, en la lista, en el documento impreso, en los reportes). Crear y cambiar un campo en un panel con una vista previa de cómo queda en la ficha; ordenar; desactivar (nada se borra: un campo desactivado conserva lo ya escrito y se puede volver a prender). Tres o cuatro campos de ejemplo creíbles para una tienda de ropa (por ejemplo, «Temporada» en producto, «Talla que usa» en cliente). Un tope de campos por ficha como dato. Diga con una línea qué no se puede: los campos que pide SUNAT en un comprobante no se quitan ni se renombran.
2. `ajustes-plantillas` («Sus documentos») y `ajustes-plantilla-<id>`: cómo se ve cada papel que el negocio entrega: cotización, orden de compra, ticket de venta, la hoja impresa de la boleta o factura, guía de remisión, vale y boleta de pago. La lista muestra cada documento con una miniatura. Al abrir uno: a la izquierda las opciones (logo sí o no y su tamaño, color de marca, qué datos del negocio salen, textos al pie como la política de cambios, tamaño de papel A4 o ticket de 80 mm, y lo propio de cada documento) y a la derecha la vista previa que cambia al instante; «Volver a como viene de fábrica»; aplicar a todas las sedes o a una. En celular la vista previa va debajo o en una pestaña. En los comprobantes electrónicos, lo que la norma obliga a mostrar sale fijo y con una nota. Los cambios quedan anotados con Deshacer.

Que se sienta potente y simple a la vez: valores de fábrica buenos, poco texto, nada de formularios largos. Pruebe con los cuatro roles (quien no tiene `ajustes` no cambia nada: registre `D.permisosAcciones` y, si corresponde, `D.permisosRutas`), en computadora, celular y oscuro.

Entregue su informe final como pide `brief-d.md`.