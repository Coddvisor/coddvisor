Usted mejora una maqueta navegable de un ERP para tiendas de ropa del Perú (HTML, CSS y JS a mano, sin librerías). Trabaje en español. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen (están en `prototipos/erp/pruebas/`): 1. `brief-comun.md` 2. `brief-d.md` 3. `brief-g.md` (manda sobre los otros dos).

## Su encargo (ayudante `pv`): más opciones en el punto de venta
- Su archivo: `pdv.js`. Su bloque de CSS al final de `estilo.css`: `/* ---------- Propuesta: más opciones en el punto de venta ---------- */`.
- Prefijo de pruebas `pv` (escenas en `prototipos/erp/pruebas/pv/escenas.json`, capturas en `…/pv/cap`). Puerto de Chrome: 9442.
- Todo viene con cualquier plan. No cambie `C.nuevaVentaBase`, `C.autorizar` ni ninguna función o `data-accion` que ya exista: otros módulos los usan o los envuelven. Puede agregar.

1. **QR de Yape y Plin al cobrar.** Al elegir Yape o Plin, un QR grande con el monto y el nombre del negocio, para que el cliente lo escanee, junto al número de celular del negocio. El QR va dibujado en SVG, a todas luces de ejemplo, y no debe poder leerse como uno real. Va con la regla nueva «Mostrar el QR de Yape al cobrar» (grupo «Cobros», sí).
2. **La venta a medio hacer se recupera tras un corte.** Si se cierra la pestaña o se va la luz con una venta armada, al volver al punto de venta sale «Recuperamos la venta que dejó a medias», con «Seguir con ella» y «Descartarla» (con Deshacer). Vea si las ventas «En espera» ya guardan algo parecido y reúselo.
3. **Prenda de regalo (bonificación).** En una línea de la venta, «Va de regalo», con motivo. La prenda sale del stock a precio 0 y el comprobante la muestra como regalo. Pide autorización según la regla nueva «Dar una prenda de regalo» (grupo «Descuentos y permisos»: con el PIN del encargado, con el PIN del dueño o no se pide). Márquelo Propuesta y anote que un contador confirme cómo va en el comprobante (operación gratuita).
4. **Reglas nuevas, con su efecto en la caja** (súmelas como dice `brief-g.md`, todas con `propuesto: true`):
   - «El vendedor cambia el precio en el punto de venta»: de fábrica, no, y pide el PIN del encargado. Vea primero qué pide hoy cambiar el precio de una línea.
   - «Precio mínimo por producto»: de fábrica apagado. Prendido, no deja vender por debajo del mínimo sin PIN. El mínimo de cada producto lo pone otro ayudante (`pr`) en la ficha del producto y lo expone como `C.precioMinimo(idProducto)`: léalo solo si existe (`C.precioMinimo && C.precioMinimo(id)`).
   - «Ver el stock de otras sedes al vender»: de fábrica, sí. En la cuadrícula de talla y color, cuánto hay en las otras sedes.
   - «Comprobante que sale por defecto»: el último que usó esa caja, o siempre boleta.
   - «Recordar el vuelto en efectivo»: sí. El vuelto grande y repetido en el aviso final.
   - «Vender solo con la caja abierta»: sí. Si la caja está cerrada, ofrece abrirla.
   - «Cobrar la comisión de tarjeta al cliente»: id `comision-tarjeta-cliente`, de fábrica no. Prendida, al cobrar con tarjeta suma el porcentaje como una línea aparte, con su aviso. El porcentaje es un dato de ejemplo; otro ayudante (`dv`) anota la comisión como gasto cuando esta regla está apagada.
   - «Nombre del cliente cuando no se elige ninguno»: Público general. Vea si ya existe.

Pruebas: computadora (1440×900 y 1024×768), celular (390×844) y oscuro; con `rq`, `dr`, `lc` y el contador; con cada regla prendida y apagada. Cada escena de flujo revisa un total o un estado. Al final corra las suites viejas `nav ola1 s-b1 s-o3a s-o3b todo tri06` como dice `brief-g.md`.