Usted dibuja un módulo de una maqueta de ERP (HTML, CSS y JS a mano, sin librerías) en español del Perú. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen:
1. `prototipos/erp/pruebas/brief-comun.md`
2. `prototipos/erp/pruebas/brief-d.md`
3. `prototipos/erp/pruebas/brief-e.md`

## Su encargo: reportes ampliados y metas de venta
- Su archivo: `informes.js` (ya existe vacío y ya está cargado). Su bloque de CSS: `/* ---------- Propuesta: reportes ampliados y metas ---------- */` al final de `estilo.css`.
- Su prefijo de pruebas: `in` (escenas en `prototipos/erp/pruebas/in/escenas.json`, capturas en `…/in/cap`). Su puerto de Chrome: `PUERTO=9406`.
- Plan: Pro (funciones `informes` y `metas`, ya registradas).
- Lea primero `reportes.js` entero (cómo arma sus pantallas, sus filtros de fecha y sede, sus gráficos en SVG y qué funciones expone), y de dónde salen los datos: ventas (`ventas.js`, `C.E.ventas`), productos y stock (`productos.js`), compras (`compras.js`), clientes (`clientes.js`), comisiones (`reportes.js` / `ventas.js`). Reúse lo que ya calcula el sistema; no invente cifras que contradigan otras pantallas.

Rutas (nombres fijos; el menú ya las espera en el grupo «Reportes»):
1. `reportes-inventario` («Inventario»): responde «¿cuánto vale lo que tengo y qué no se mueve?». Cuánto vale el stock al costo y a precio de venta (el costo y la ganancia solo los ve quien `C.yoPuedo('ver-ganancia')`), por sede y por categoría; lo que más rota; lo que no se vende hace N días (N es un dato, márquelo como propuesta) con cuánto dinero tiene parado ahí; tallas y colores agotados de modelos que sí venden; y una vista «Movimientos» (el kardex): entradas y salidas de un producto con su motivo (compra, venta, ajuste, traslado, devolución), leyendo lo que el sistema ya registra. Con descarga a hoja de cálculo simulada.
2. `reportes-compras` («Compras»): cuánto compró por mes y a quién, proveedores que más pesan, modelos cuyo costo subió, cuánto debe y cuándo vence (solo quien `C.yoPuedo('ver-deudas')` o lo que use `compras.js`).
3. `reportes-clientes` («Clientes»): quiénes compran más, nuevos frente a los que vuelven, compra promedio, y los que dejaron de venir hace N días (dato, propuesta) con un botón para escribirles por WhatsApp (simulado, como lo haga `clientes.js` o `canales.js`). Respete los datos sensibles de clientes: lea `C.veSensible`, `C.anotarConsulta` en `equipo.js` y cómo los usa `clientes.js`.
4. `metas` («Metas de venta»): la meta del mes por sede y por vendedor; avance a hoy, cuánto falta, cuánto hay que vender por día para llegar y si al ritmo actual llega; poner y cambiar una meta (con Deshacer; cambia el dueño en todo el negocio y el encargado en su sede, usando permisos que ya existen); meses anteriores. Un vendedor ve solo su meta. Exponga `C.avisosMetas()` (por ejemplo, una sede que va muy por debajo a mitad de mes; ya filtrado por permiso).

Cada pantalla: la primera línea responde la pregunta del dueño con una cifra en palabras; pocos gráficos y bien hechos; filtros en una sola fila; estado vacío; celular y oscuro. Registre en `D.permisosRutas` quién puede abrir cada una (como hace `reportes.js` o `datos.js` con `reportes`), pruebe con los cuatro roles y con el plan Básico (candado).

Entregue su informe final como pide `brief-d.md`.