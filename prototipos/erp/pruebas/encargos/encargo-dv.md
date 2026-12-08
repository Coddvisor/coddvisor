Usted mejora una maqueta navegable de un ERP para tiendas de ropa del Perú (HTML, CSS y JS a mano, sin librerías). Trabaje en español. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen (están en `prototipos/erp/pruebas/`): 1. `brief-comun.md` 2. `brief-d.md` 3. `brief-g.md` (manda sobre los otros dos).

## Su encargo (ayudante `dv`): la caja con Yape y Plin, la comisión de tarjeta y «Por entregar»
- Sus archivos: `dinero.js` y `ventas.js`. Su bloque de CSS al final de `estilo.css`: `/* ---------- Propuesta: caja, Yape y por entregar ---------- */`.
- Prefijo de pruebas `dv` (escenas en `prototipos/erp/pruebas/dv/escenas.json`, capturas en `…/dv/cap`). Puerto de Chrome: 9443.
- Todo viene con cualquier plan. No cambie ninguna función `C.…` ni `data-accion` que ya exista: otros módulos las usan.

1. **El saldo de Yape y Plin en la caja.** Va con la regla nueva «Llevar el saldo de Yape y Plin en la caja» (grupo «La caja», sí). Al cerrar la caja, además del efectivo, sale «Yape y Plin de esta caja»: lo que se cobró por cada uno en el turno. La persona confirma que lo ve en su aplicativo; no cuenta billetes. Si «Compare con su aplicativo» (en `reportes.js`) tiene una función que sirva, úsela sin editar ese archivo.
2. **La comisión de la tarjeta como gasto.**
   - La comisión del procesador es un porcentaje de ejemplo, como dato marcado Propuesta.
   - Cada cobro con tarjeta anota solo su comisión como un movimiento de dinero «Comisión de tarjeta», que se ve en «Su dinero». Lo que llega al banco es el neto.
   - Si la regla `comision-tarjeta-cliente` existe y está prendida, la comisión la pagó el cliente: no se anota como gasto. Esa regla la suma otro ayudante (`pv`) en el punto de venta; léala con `C.reglaDef('comision-tarjeta-cliente') && C.regla('comision-tarjeta-cliente')`.
3. **«Por entregar»: una venta pagada que el cliente recoge después.**
   - En la ficha de la venta, «Queda por entregar», con la fecha en que vendrá y una nota. Después, «Ya lo recogió», con quién entregó.
   - En «Ventas hechas», el filtro «Por entregar» con su conteo.
   - La prenda ya salió del stock al vender, pero queda apartada en la sede hasta que la recojan, y el punto de venta no debe ofrecerla. Vea cómo lo hacen las separaciones en `tienda.js` y reúse su función si la hay; si no, dígalo en su informe. No edite `tienda.js` ni `pdv.js`.
   - `C.avisosPorEntregar()` para Inicio devuelve las que pasaron su fecha, ya filtradas por permiso.
4. **El estado ante SUNAT** como columna en «Ventas hechas», si todavía no está a la vista. Use las funciones de `emitir.js` sin editarlo.

Pruebas: computadora (1440×900 y 1024×768), celular (390×844) y oscuro; con `rq`, `dr`, `lc` y el contador; con la regla del saldo prendida y apagada; un cierre de caja entero con Yape y Plin. Cada escena de flujo revisa una cifra o un estado. Al final corra las suites viejas `nav3 o01 ola1 plan s-b1 s-rol1 todo s-gan2 s-o2 s-o2n s-o2r tri06` como dice `brief-g.md`.