Usted mejora una maqueta navegable de un ERP para tiendas de ropa del Perú (HTML, CSS y JS a mano, sin librerías). Trabaje en español. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen (están en `prototipos/erp/pruebas/`): 1. `brief-comun.md` 2. `brief-d.md` 3. `brief-g.md` (manda sobre los otros dos).

## Su encargo (ayudante `pr`): precios en lote, códigos, duplicados y movimientos de stock
- Su archivo: `productos.js`. Su bloque de CSS al final de `estilo.css`: `/* ---------- Propuesta: precios en lote y movimientos ---------- */`.
- Prefijo de pruebas `pr` (escenas en `prototipos/erp/pruebas/pr/escenas.json`, capturas en `…/pr/cap`). Puerto de Chrome: 9444.
- No cambie ninguna función `C.…` ni `data-accion` que ya exista: otros módulos las usan. Puede agregar y exponer.

1. **Cambiar precios en lote** (función `precios-lote`, plan Pro; sin ella, la opción sale con su candado como dice `brief-g.md`).
   - En el catálogo, se marcan varios productos o se toma un filtro entero, y se toca «Cambiar precios».
   - Las formas: subir o bajar un porcentaje, sumar o restar un monto, o poner un precio. Se redondea a .90 o al sol (dato).
   - La vista previa muestra el antes y el después, y cómo queda la ganancia solo a quien ve el costo. Se elige desde cuándo rige: hoy o una fecha.
   - Aplicar pide el código del correo (`C.dosPasos`) y lleva Deshacer. Queda en la historia del precio de cada producto. Pide el permiso de productos.
2. **Varios códigos de barras por talla y color.** Hoy hay uno de fábrica; deje agregar más de uno (otro proveedor trae otro código), con la misma validación de repetidos. El lector de la caja y el buscador deben encontrar la prenda por cualquiera de sus códigos: vea dónde se busca hoy por código. Si está en otro archivo, pida el parche.
3. **Unir duplicados.**
   - En el catálogo, «Productos que parecen repetidos»: nombre parecido o el mismo código.
   - «Unir»: se elige cuál queda. El stock, las ventas y las compras del otro pasan a ese, y el otro queda «eliminado» con un enlace al que quedó.
   - Va en dos pasos, con el código del correo y con Deshacer. Siembre un par repetido de ejemplo.
4. **El filtro «Sin foto»** en el catálogo, con su conteo.
5. **Merma y consumo interno** como motivos de un ajuste de stock. Si hace falta su cuenta en los asientos para el contador, no edite `reportes.js`: anote el parche.
6. **La pantalla `movimientos`** («Movimientos de stock», el kárdex de toda la tienda).
   - Cada entrada y salida con su fecha, producto, talla y color, sede, tipo (venta, compra, traslado, ajuste, conteo, devolución, merma…), cantidad, quién y el enlace a su documento.
   - Los filtros van en una fila (sede, tipo, fechas, producto), con descarga simulada.
   - La ve quien ve el stock. El costo valorizado sale solo con `C.veCosto()`.
   - Tome los movimientos de donde ya los arma la ficha del producto: reúse esa función o expóngala.
7. **El precio mínimo de cada producto**, en la ficha, «Precios»: un campo «Precio mínimo» guardado en `C.E.preciosMinimos[idProducto]`. Exponga `C.precioMinimo(idProducto)`, que devuelve el número o `null`. Otro ayudante (`pv`) lo usa en el punto de venta cuando la regla «Precio mínimo por producto» está prendida.

Pruebas: computadora (1440×900 y 1024×768), celular (390×844) y oscuro; con `rq`, `dr`, `lc` y el contador; planes Pro y Básico. Cada escena de flujo revisa un precio, un stock o un estado. Al final corra las suites viejas `nav nav2 nav3 s-c1 s-o3a s-pp s-rol2` como dice `brief-g.md`.