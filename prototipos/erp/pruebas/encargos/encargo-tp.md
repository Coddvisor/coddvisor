Usted mejora una maqueta navegable de un ERP para tiendas de ropa del Perú (HTML, CSS y JS a mano, sin librerías). Trabaje en español. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen (están en `prototipos/erp/pruebas/`): 1. `brief-comun.md` 2. `brief-d.md` 3. `brief-g.md` (manda sobre los otros dos).

## Su encargo (ayudante `tp`): cupones, packs y certificados de regalo
- Su archivo: `tienda.js` (promociones, vales, separaciones y más). Su bloque de CSS al final de `estilo.css`: `/* ---------- Propuesta: cupones, packs y certificados ---------- */`.
- Prefijo de pruebas `tp` (escenas en `prototipos/erp/pruebas/tp/escenas.json`, capturas en `…/tp/cap`). Puerto de Chrome: 9445.
- Función del plan: `cupones` (plan Pro). Sin ella, las tres cosas salen con su candado («Viene con el plan …», como dice `brief-g.md`).
- No cambie ninguna función `C.…` ni `data-accion` que ya exista (por ejemplo `C.elegirVale`, `C.promosVigentes`): el punto de venta y otros módulos las usan. Puede agregar.

1. **Cupones.**
   - En Promociones, una pestaña «Cupones». Crear un cupón: un código como VERANO10, el descuento en porcentaje o en soles, desde cuánto se compra, hasta cuándo, cuántas veces en total y por cliente, y para qué productos.
   - Se comparte por WhatsApp (simulado), se pausa o se termina. Nada se borra.
   - En la caja se usa desde el panel que ya abre «Usar un vale» (`C.elegirVale`, en su archivo): que acepte también el código de un cupón y diga cuánto baja.
   - No pida cambiar el texto del botón de la caja; el panel puede decir «Escriba el código de su vale o de su cupón».
   - Siembre dos cupones de ejemplo, uno vigente y uno vencido.
2. **Packs surtidos.**
   - Un tipo nuevo de promoción, «Pack: N prendas por S/ X», como «3 polos por S/ 50». Mezcla modelos, tallas y colores de una categoría o de una lista.
   - La caja lo aplica sola y dice por qué bajó el precio, como con las otras promociones.
   - Siembre uno de ejemplo y pruebe en el punto de venta que se aplica.
3. **Certificados de regalo.**
   - En Vales, «Vender un certificado de regalo»: el monto, para quién, de parte de quién y cómo pagó.
   - Se cobra como dinero que entra, no como venta: el comprobante sale cuando se canjea. Márquelo Propuesta y anote que lo confirme un contador.
   - El certificado se imprime con su código. Se canjea con el «Usar un vale» que ya existe y vence según un plazo (dato).

Pruebas: computadora (1440×900 y 1024×768), celular (390×844) y oscuro; con `rq`, `dr`, `lc` y el contador; planes Pro y Básico. Cada escena de flujo revisa un total o un estado: un cupón válido, uno vencido, uno que pasó su límite, un pack en la caja y un certificado vendido y canjeado. Al final corra las suites viejas `fix1 gate2 int1 s-o3a s-o3b vista vista-cel vista-osc` como dice `brief-g.md`.