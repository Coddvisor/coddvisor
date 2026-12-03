# Encargo de la portada (prueba del 2-dic-2026)

Esto es una **prueba**, no un cambio del sitio. `web/` no se toca. Sirve para ver
si design-taste-frontend, con su kit completo (scripts, piezas y control final),
hace una portada mejor que la que hoy está en www.coddvisor.com. El fundador
compara las dos a ciegas en `comparar-portada.html`.

## El cliente

Coddvisor es un sistema de gestión para micro y pequeñas empresas del Perú.
Reúne la venta, la caja, el inventario y la planilla. Está empezando: el sistema
ya funciona en un negocio con varias sedes, y ahora buscan a los primeros
negocios que quieran probarlo.

- **Tipo de negocio para la skill:** software (`page type` software,
  `site-kind` software, `kind` software).
- **Qué se vende:** «software de gestión para micro y pequeñas empresas».
- **Quién lo compra:** la dueña o el dueño de una tienda, de una a cuarenta
  personas, con una o varias sedes. Secundaria completa; hoy lleva un cuaderno,
  Excel o nada. No conoce términos contables.
- **La acción principal:** «Quiero probarlo». Lleva al formulario de los
  primeros negocios, cuyo botón dice «Quiero ser de los primeros».
- **Idioma:** español del Perú, `lang="es-PE"`. La página trata a la persona de
  **usted**.

## La marca (material del cliente)

- Logo: `marca/logo/` (por ejemplo `coddvisor-logotipo-horizontal.svg` y
  `coddvisor-logotipo-horizontal-fondo-oscuro.svg`). Se copia, no se redibuja.
- Colores: `marca/colores.css`. Cobalto `#0B1841` (tinta y fondos oscuros),
  ámbar `#FF8F1F` (botón principal), azul real `#1554E0` (enlaces y palabras
  resaltadas), celeste `#2CB7F5` (sobre oscuro), fondo `#F7F9FC`, superficie
  `#EEF1F7`. Como en cualquier cliente con colores propios, entran por
  `start.mjs brand` y no por el reparto de paletas.
- Letras de la marca: Space Grotesk y Space Mono. La skill puede usar su propio
  reparto de letras si su regla lo pide; lo dice en las notas.

## Los hechos (no se inventa ninguno más)

Todo sale de la portada actual. Se puede omitir, ordenar y redactar de nuevo;
no se pueden agregar cifras, clientes, testimonios, premios, precios ni
funciones.

- Venta, caja, inventario y planilla en un solo lugar. Lo que se vende descuenta
  el stock, entra a la caja y queda en las cuentas, sede por sede.
- Boletas y facturas electrónicas, emitidas desde la caja de cada sede en el
  momento de la venta.
- Varias sedes y almacén: cada sede con su caja y su stock, traslados entre
  ellas y un resumen de todas en una pantalla.
- Funciona en el navegador, en la computadora de la caja. No hay que instalar
  nada.
- Cobra en efectivo, Yape, Plin y tarjeta. Cambios y devoluciones.
- Inventario por talla y color, en el piso y el almacén de cada sede.
- Asistencia con código, tardanzas según el reglamento de cada negocio y la
  planilla de la pequeña empresa calculada en una tarde.
- También lleva gastos, cuentas de dinero y estados financieros por sede.
  Compras y producción en taller están **en desarrollo**.
- El camino de una venta: se vende (la caja cobra con Yape y emite la boleta),
  baja el stock (de esa talla, ese color y esa sede), entra a la caja (al cierre
  sabe cuánto debe haber en efectivo y en cada medio de pago) y queda en las
  cuentas (los estados financieros de cada sede se arman solos).
- Para quién: una tienda; varias sedes; con personal en planilla. De una a
  cuarenta personas.
- Etapa: **hoy** el sistema ya funciona (venta, caja, inventario, asistencia y
  planilla, con varias sedes, en uso todos los días); **ahora** lo preparan para
  otros negocios (cada negocio con su espacio y sus datos separados y
  protegidos); **después** lo prueban con un grupo pequeño, acompañado de cerca.
- Un dato con fuente: el 76.5 % de las micro y pequeñas empresas del Perú no
  lleva ningún registro de sus cuentas; tres de cada cuatro no saben cómo les
  va. Fuente: ComexPerú, «Las micro y pequeñas empresas en el Perú: resultados
  en 2024» (ENAHO), https://www.comexperu.org.pe/upload/articles/reportes/reporte-mypes-2024.pdf
- Preguntas frecuentes, con su respuesta:
  - ¿Emite boletas y facturas electrónicas? Sí, desde la caja de cada sede, en
    el momento de la venta.
  - ¿Sirve si tengo varias sedes? Sí. Cada sede lleva su caja y su inventario,
    con traslados y un resumen de todas.
  - ¿Tengo que instalar algo? No. Funciona en el navegador.
  - ¿Mis datos quedan separados de otros negocios? En eso trabajan ahora, antes
    de abrir la prueba.
- Formulario de los primeros negocios: su nombre, WhatsApp, qué vende, personas
  que trabajan (1 a 5, 6 a 15, 16 a 40) y sedes (1, 2 o 3, 4 o más). Le
  responden por WhatsApp. «No usamos sus datos para nada más.»
- Contacto: equipo@coddvisor.com.
- El nombre viene de Edgar F. Codd, el creador de las bases de datos
  relacionales, y de *advisor*, consejero.
- Herramientas gratis del sitio: cierre de caja, IGV de una venta,
  gratificación, vacaciones, CTS, costo real de un integrante. También hay un
  blog con guías de caja, ventas, planilla y SUNAT.
- Menú actual: Producto, Recursos, Para quién es, Nosotros, Talento (en
  desarrollo). Pie: producto, herramientas gratis, Manifiesto, Constitución,
  Privacidad, Libro de Reclamaciones.

## Lo que el fundador permitió para esta prueba

- Fotos: las de la biblioteca de la skill y las que encuentre su búsqueda en
  vivo (Wikimedia Commons y picsum), con su crédito en una línea del pie.
- Íconos reales de otras marcas (por ejemplo WhatsApp, Excel, una tarjeta),
  con `icons.mjs`. Solo como herramientas o medios de pago que el negocio usa,
  nunca como «clientes» ni «confían en nosotros».

## Lo que sigue prohibido

- Inventar hechos: clientes, testimonios, logos de clientes, cifras de uso,
  precios, premios o funciones.
- Mandar datos a cualquier lugar: el formulario no tiene servidor
  (`action="#"`, sin `fetch`). La página no carga el contador ni nada de
  `www.coddvisor.com`.
- El punto medio «·» como separador.
- Decir en la página que es una prueba o qué skill la hizo (un comentario en el
  código sí puede).

## Qué se entrega

En `bench/diseno/sitio/design-taste-frontend/`:

- `index.html` y solo los archivos que la página usa (CSS, JS, letras, fotos,
  íconos), con rutas relativas. Nada del kit que la página no cargue.
- `notas.md`: el informe de la skill (su paso 7) en español: la línea `GATE:`,
  el reparto (paleta, letras, héroe, momentos), los avisos que quedaron, cada
  foto con su licencia y su origen, y lo que no se pudo cumplir.
