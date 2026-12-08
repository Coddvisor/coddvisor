Usted mejora una maqueta navegable de un ERP para tiendas de ropa del Perú (HTML, CSS y JS a mano, sin librerías). Trabaje en español. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen (están en `prototipos/erp/pruebas/`): 1. `brief-comun.md` 2. `brief-d.md` 3. `brief-g.md` (manda sobre los otros dos).

## Su encargo (ayudante `cx`): compras desde el XML y pedidos de su equipo
- Sus archivos: `compras.js` y `gestion.js` (cotizaciones y órdenes de compra). Su bloque de CSS al final de `estilo.css`: `/* ---------- Propuesta: XML de compras y pedidos de su equipo ---------- */`.
- Prefijo de pruebas `cx` (escenas en `prototipos/erp/pruebas/cx/escenas.json`, capturas en `…/cx/cap`). Puerto de Chrome: 9446.
- No cambie `C.acciones['guardar-compra']`, `C.armarOrden`, `C.borradorOrden` ni ninguna función o `data-accion` que ya exista: otros módulos los envuelven o los llaman. Puede agregar.

1. **Importar el XML de la factura del proveedor** (función `xml-compras`, plan Pro; sin ella, la opción sale con su candado, como dice `brief-g.md`).
   - En «Registrar compra», «Subir el XML de su factura». Cualquier archivo carga uno de ejemplo, como la hoja de cálculo.
   - Lee el RUC y el nombre del proveedor, la serie y el número, la fecha, y cada línea con su código, descripción, cantidad y precio.
   - Enlaza cada línea con un producto, una talla y un color, por el código de fábrica o por el nombre. Las que no reconoce piden «Enlazar con…» o «Crear producto»; reúse «Crearlo aquí».
   - El costo queda exacto, con el IGV como corresponde.
   - Si esa factura ya se registró, lo dice antes de crear nada.
2. **Escanear al recibir.** En «Confirmar lo que llegó», además de la cuadrícula, el lector y la cámara suman una prenda por cada código leído. Lea cómo lo hace Conteos (`tienda.js`) y reúse su función si la hay; no edite ese archivo.
3. **La pantalla `pedidos-internos`** («Pedidos de su equipo»; sus fichas son `pedido-interno-<id>`), en `gestion.js`.
   - Quien vende o encarga una sede pide mercadería, por ejemplo «Se acabó el polo negro M, lo piden mucho». El pedido lleva el producto, la talla y el color, cuántas, para qué sede y por qué.
   - El dueño, o quien compra, lo ve y elige una salida:
     - lo aprueba, y lo pasa a una orden de compra con `C.armarOrden`, juntando varios pedidos del mismo proveedor;
     - lo rechaza, con motivo;
     - o marca «Ya hay stock en otra sede», con el enlace para armar un traslado si esa ruta existe.
   - Lleva estados e historial; nada se borra. Quien pide ve solo los suyos.
   - `C.avisosPedidosInternos()` para Inicio.
   - Permisos: pide quien vende y aprueba quien compra. Use permisos que ya existan y regístrelos en `D.permisosAcciones` y `D.permisosRutas` desde su archivo.
   - Siembre unos cinco pedidos de ejemplo en distintos estados.

Pruebas: computadora (1440×900 y 1024×768), celular (390×844) y oscuro; con `rq`, `dr`, `lc` y el contador; planes Pro y Básico. Cada escena de flujo revisa un total o un estado: un XML con líneas reconocidas y sin reconocer, una factura repetida, y un pedido interno que termina en orden de compra. Al final corra las suites viejas `gate2 p3-c3imp p3-c3res p3-o4 s-c3com s-c3res s-rol2 todo`, y las de cotizaciones y órdenes `ge/escenas.json` (en `cx/cap-ge`), como dice `brief-g.md`.