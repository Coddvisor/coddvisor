Usted dibuja una parte de una maqueta de ERP (HTML, CSS y JS a mano, sin librerías) en español del Perú. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen:
1. `prototipos/erp/pruebas/brief-comun.md`
2. `prototipos/erp/pruebas/brief-d.md`
3. `prototipos/erp/pruebas/brief-g.md` (manda sobre los dos anteriores: usted edita archivos que ya existen, por partes chicas, con `node --check` después de cada cambio)

## Su encargo: el aviso de pagos por Yape y Plin (propuesta, se tomó de la referencia)
- Su archivo: `automatizar.js` (pantallas `automatizaciones` e `integraciones`, ya terminadas y probadas). Léalo entero antes de tocar nada; no cambie lo que ya hace.
- `pdv.js` (el punto de venta) NO es suyo: otro ayudante lo está cambiando ahora mismo (le suma el QR de Yape y Plin al cobrar). Léalo para entender cómo cobra, pero no lo toque. Arme todo el bloque de la caja en `automatizar.js`, como una función que dibuja dentro de un contenedor que le pasen y avisa cuando llegó el pago (por ejemplo `C.esperarPagoCelular(contenedor, { monto, medio, alLlegar })`), y entregue en su informe el parche exacto para `pdv.js`: pocas líneas que la llamen. Pruebe ese bloque en sus escenas llamando a la función desde una escena, sin tocar `pdv.js`. Su bloque de CSS: `/* ---------- Propuesta: aviso de pagos por Yape y Plin ---------- */` al final de `estilo.css`.
- Su prefijo de pruebas: `yp` (escenas en `prototipos/erp/pruebas/yp/escenas.json`, capturas en `…/yp/cap`). Su puerto de Chrome: `PUERTO=9451` (si está ocupado, 9471).
- Plan: Premium (función `integraciones`). Pruebe con `C.E.negocioDatos.plan='p3'` y el candado en Pro.

Qué es: hoy la vendedora mira el celular del negocio para saber si el cliente ya le yapeó. La idea: el celular del negocio, con una app de Coddvisor, lee el aviso de pago que le llega de Yape o Plin y se lo pasa al sistema. En la caja aparece «Llegó S/ 45.00 de Juan P.» y la venta se cierra sola. Nada se conecta de verdad en la maqueta.
1. En `integraciones`, una tarjeta «Avisos de pago en su celular» con su estado (conectado, sin conectar, el celular sin señal desde hace N minutos), qué celular es, cuándo llegó el último aviso y qué datos salen (solo el monto, el nombre que muestra el aviso y la hora; nunca la clave ni el saldo de la cuenta). Conectar es en tres pasos cortos: instalar la app en el celular del negocio, darle permiso para leer los avisos y probar con un pago de S/ 1. Desconectar con Deshacer. Solo el dueño.
2. Una pantalla de detalle con los pagos que llegaron hoy: monto, nombre, hora, por dónde (Yape o Plin) y a qué venta se unió. Los que no se unieron a ninguna venta quedan arriba, con «Unir a una venta» (elige entre las ventas por Yape o Plin de esa hora que siguen sin cobrar) o «No es una venta» (con motivo; nada se borra).
3. En el punto de venta (con el parche que usted entrega), al cobrar con Yape o Plin: mientras espera, una línea «Esperando el pago de S/ 45.00…» y, cuando llega un aviso que cuadra en monto y en los últimos minutos, «Llegó S/ 45.00 de Juan P.» con el botón para cerrar la venta. En la maqueta el aviso se simula con un botón chico «Simular el aviso». Si el plan no tiene la función o no está conectado, el cobro sigue como hoy, sin cambios.
4. Una regla en «Reglas de su tienda», grupo «Cobros», con el molde de `brief-g.md`: «Cerrar la venta sola cuando llega el pago exacto» (sí o no, de fábrica no). Propuesta.
5. Exponga `C.avisosPagosCelular()` para Inicio (un pago sin unir de más de 30 minutos, el celular sin señal en horario de tienda). Diga en su informe el parche para `datos.js` (`D.avisosDeModulos`): no lo toque usted.

Seguridad y textos: lo que se lee del celular es del negocio, no del cliente; diga en una línea que el cliente no tiene que hacer nada distinto. Nombre Yape y Plin solo para explicar su uso, sin opinar de ellos.

Pruebe con los cuatro roles, en computadora, celular y oscuro. Corra al final la suite vieja de `automatizar.js` (`au/escenas.json`, con el ANTES del plan Premium) en SU carpeta y diga si algo cambió.

Entregue su informe final como pide `brief-g.md`.
