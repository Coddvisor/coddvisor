Usted dibuja una parte de una maqueta de ERP (HTML, CSS y JS a mano, sin librerías) en español del Perú. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen:
1. `prototipos/erp/pruebas/brief-comun.md`
2. `prototipos/erp/pruebas/brief-d.md`
3. `prototipos/erp/pruebas/brief-g.md` (manda sobre los dos anteriores: usted edita un archivo que ya existe, por partes chicas, con `node --check` después de cada cambio)

## Su encargo: tarjeta de sellos (propuesta, se tomó de la referencia)
- Su archivo: `fidelidad.js`, que ya existe y funciona (programa de puntos y campañas). Lea entero `fidelidad.js` antes de tocar nada; no cambie lo que ya hace. Su bloque de CSS: `/* ---------- Propuesta: tarjeta de sellos ---------- */` al final de `estilo.css`.
- Su prefijo de pruebas: `se` (escenas en `prototipos/erp/pruebas/se/escenas.json`, capturas en `…/se/cap`). Su puerto de Chrome: `PUERTO=9450` (si está ocupado, 9470).
- Plan: el mismo de los puntos (función `fidelidad`, Premium). Pruebe con `C.E.negocioDatos.plan='p3'` y el candado en Pro.

Qué es: la tarjeta de sellos de toda la vida, sin cartón. «Por cada compra de S/ 50 o más, un sello; con 8 sellos, un polo de regalo». Es más simple que los puntos y hay dueños que la prefieren.
1. En la pantalla `puntos`, el dueño elige cómo premia: puntos o sellos (un `segmento` arriba de las reglas; uno a la vez, el de fábrica sigue siendo puntos). Cambiar de uno al otro pide confirmar y dice qué pasa con lo que ya juntaron los clientes (propuesta: los puntos se quedan hasta que venzan; los sellos se guardan, no se pierden).
2. Las reglas de los sellos, pocas y como dato (márquelas como propuesta): desde qué monto una compra da un sello, cuántos sellos llenan la tarjeta, qué se regala (un producto que ya exista, un vale de un monto, o un descuento en porcentaje), si los sellos vencen y si valen en todas las sedes.
3. La lista de clientes con su tarjeta dibujada (los sellos como círculos llenos y vacíos, con el número al lado para quien no ve el color), los que están a un sello del regalo y los que ya lo ganaron y no lo cobran.
4. En la ficha del cliente: si `clientes.js` ya muestra los puntos desde `fidelidad.js`, muestre ahí los sellos de la misma forma; si no, diga en su informe el parche exacto para `clientes.js` (no lo toque: es de otro ayudante).
5. Dar un sello a mano o quitarlo con motivo (queda anotado; nada se borra: es un movimiento nuevo) y entregar el regalo, con Deshacer. Cómo se vería al cobrar en el punto de venta: dígalo en una línea dentro de su pantalla, sin tocar `pdv.js`.
6. El mensaje por WhatsApp «Le falta un sello para su regalo» se arma con la plantilla de campañas que ya existe; no invente otro envío.

Permisos: cambia las reglas quien tiene `ajustes`; ve la lista quien puede ver clientes; dar o quitar sellos pide el mismo permiso que ajustar puntos a mano (léalo en `fidelidad.js`). Registre lo nuevo en `D.permisosAcciones`.

Pruebe con los cuatro roles, en computadora, celular y oscuro. Corra al final las suites viejas de `fidelidad.js` (`fi/escenas.json`, con el ANTES del plan Premium) en SU carpeta y diga si algo cambió.

Entregue su informe final como pide `brief-g.md`.
