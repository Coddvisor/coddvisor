Usted mejora una maqueta navegable de un ERP para tiendas de ropa del Perú (HTML, CSS y JS a mano, sin librerías). Trabaje en español. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen (están en `prototipos/erp/pruebas/`): 1. `brief-comun.md` 2. `brief-d.md` 3. `brief-g.md` (manda sobre los otros dos).

## Su encargo (ayudante `cl`): clientes, pedidos sin atender y vehículos
- Sus archivos: `clientes.js`, `canales.js` y `emitir.js`. Su bloque de CSS al final de `estilo.css`: `/* ---------- Propuesta: clientes, pedidos y vehículos ---------- */`.
- Prefijo de pruebas `cl` (escenas en `prototipos/erp/pruebas/cl/escenas.json`, capturas en `…/cl/cap`). Puerto de Chrome: 9447.
- No cambie ninguna función `C.…` ni `data-accion` que ya exista: otros módulos las usan. Puede agregar.

1. **Cumpleaños de sus clientes** (cualquier plan).
   - En Clientes, el filtro «Cumplen años» (hoy, esta semana, este mes), con su conteo.
   - «Saludar por WhatsApp» con un mensaje de plantilla (dato) que se ve y se cambia antes de enviar (simulado).
   - La fecha de cumpleaños va en la ficha del cliente. Siembre algunas de ejemplo, con dos que cumplan esta semana.
2. **Su talla y lo que suele comprar** (cualquier plan). La ficha del cliente muestra:
   - las tallas que más compra por tipo (polos, pantalones, calzado);
   - sus colores y categorías favoritas;
   - cada cuánto vuelve.
   Todo sale de sus compras.
3. **Pedidos sin atender** (con Pedidos, plan Premium).
   - En Pedidos (`canales.js`), cada pedido nuevo lleva un reloj: «sin atender hace 45 min».
   - Un tope avisa cuando se pasa (dato: 30 minutos, Propuesta). La lista se ordena por lo más antiguo.
   - En Inicio, `C.avisosClientes()` devuelve los pedidos que pasaron el tope y los clientes que cumplen años hoy, ya filtrados por permiso, por plan y por módulo prendido.
4. **La pantalla `vehiculos`** («Vehículos y conductores»), en `emitir.js`, que viene con las guías (plan Pro).
   - Sus vehículos: la placa y una descripción sin marcas reales, como «Furgón blanco».
   - Sus conductores: nombre, DNI, licencia y su vencimiento.
   - Los transportistas que contrata: RUC, nombre y su número de registro para transporte.
   - Cada uno se agrega, se cambia o se marca «Ya no se usa»; nada se borra.
   - La guía nueva (`guia-nueva`) los ofrece para elegir en lugar de escribirlos cada vez, y avisa si la licencia está vencida. Reúse los dos transportistas de ejemplo que ya tiene la guía.
   - Pide el mismo permiso que hacer una guía.

Pruebas: computadora (1440×900 y 1024×768), celular (390×844) y oscuro; con `rq`, `dr`, `lc` y el contador; para Pedidos, plan Premium (`C.E.negocioDatos.plan='p3'; C.guardar(); C.resolver(); await pausa(300);`); también el plan Básico. Cada escena de flujo revisa un conteo o un estado. Al final corra las suites viejas `ola1 p3-o4 s-c3cli s-c3res s-gan2 s-rol2 p3-d1 p3-fg s-o2 s-o2n s-o2r s-o2r2 s-fgpro int1` como dice `brief-g.md`.