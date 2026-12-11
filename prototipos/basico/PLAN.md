# Plan Básico sin RUC: plan de la maqueta para dos personas

La maqueta navegable del plan Básico para un negocio sin RUC: lo más simple
posible, para que el dueño la entienda sin ayuda. Seis módulos, cada uno con
una sola fila en el menú:

1. Punto de venta
2. Historial de ventas
3. Reportes: una sola pantalla con tres pestañas, Ventas, Compras y Lo más
   vendido
4. Caja
5. Gastos y compras
6. Productos, sin stock: vender y comprar no descuentan nada

Después vienen el Básico del Nuevo RUS y el del negocio con RUC, sobre la misma
maqueta (al final, «Lo que sigue»).

**No es el sistema.** Como la maqueta del ERP, es HTML suelto: no toca la
base ni pasa por `npm run verificar`. Sirve de ejemplo para especificar cada
módulo después con sus siete fases; lo que se construye lo dicen los
requerimientos (`arquitectura/requerimientos/`).

## Lo que se decidió para empezar

Cada punto es una propuesta: los dos la confirman o la cambian antes del Paso
0. En la pantalla sale con la marca «Propuesta» y se cambia en `datos.js`, sin
tocar el programa.

1. **Un solo plan Básico; el régimen es un dato del negocio.** Se pidieron
   «tres tipos de plan Básico según el régimen». Se recomienda un plan Básico
   y que el régimen del negocio (sin RUC, Nuevo RUS, con RUC), con su fecha,
   prenda o apague lo que corresponde. Por mérito: el negocio sin RUC que saca
   su RUC no cambia de plan ni de precio ni pierde nada; solo se le prende lo
   que su régimen permite. Tres planes obligarían a «cambiar de plan» al
   formalizarse, justo cuando conviene facilitarlo. Es lo que ya dicen
   RF-PLA-01 y RF-TRI-02. En la maqueta: `D.planes` y `D.regimenes`, y el
   programa pregunta `C.tiene('funcion')`, nunca por el nombre del régimen.
2. **El stock es una función que se prende.** En el Básico sin RUC está
   apagada: vender y comprar no mueven nada y ninguna pantalla habla de stock.
   Nunca `si el régimen es sin RUC`. Falta escribirlo en los requerimientos:
   RF-CAT-07 y RF-CAT-08 suponen stock.
3. **Productos sin tallas ni colores**: nombre, precio, categoría, código de
   barras y costo, los dos últimos opcionales. Con el costo, los reportes
   muestran la ganancia aproximada.
4. **Sin RUC no se entrega nada al cliente** (RF-TRI-03): al cobrar no hay
   botón para imprimir, compartir ni enviar.
5. **Los medios de cobro los configura el dueño** (RF-CAJ-01, RF-VEN-05 y
   RF-VEN-06). En Ajustes agrega uno con su nombre, elige dónde cae su dinero
   (la caja, una cuenta o un aplicativo) y si pide el número de operación, lo
   prende o lo apaga y ordena cómo salen al cobrar. El Punto de venta muestra
   solo los prendidos, en ese orden, con el primero elegido; si queda uno
   solo, cobra con él sin preguntar. El efectivo siempre está: no se apaga, no
   se elimina, cae siempre en la caja y es el único que da vuelto. Un medio
   usado no se elimina, se apaga, y renombrarlo o apagarlo no cambia las
   ventas de antes. De fábrica: efectivo, Yape y Plin, en ese orden; Yape y
   Plin caen en la cuenta del dueño y quedan por confirmar desde S/ 200. La
   transferencia o la tarjeta las agrega el dueño. (Cambio del 10-dic-2026:
   antes, efectivo, Yape, Plin y transferencia venían fijos y solo el
   efectivo caía en la caja.)
6. **La caja es opcional** (RF-CAJ-07, decidido el 10-dic-2026). El dueño la
   prende o la apaga en Ajustes. Prendida, se abre con su fondo, se anotan
   sus entradas y salidas y se cierra viendo lo esperado. Apagada, se vende
   sin abrir nada, la Caja no sale en el menú, y lo cobrado se ve por día y
   por medio de cobro en Reportes. De fábrica viene prendida (decidido el
   10-dic-2026).
7. **Una sola caja y una sola persona.** Sin equipo, sin roles, sin PIN y sin
   trabas: el Básico sin RUC es de quien atiende su propio negocio.
8. **Reportes es una sola fila del menú** (decidido el 10-dic-2026). Adentro,
   tres pestañas: Ventas, Compras y Lo más vendido. Ninguna tiene fila
   propia en el menú, y ninguna pestaña lleva a otra pantalla (EX-22). Son
   las pestañas de texto de la maqueta del ERP (`C.pestanas` en
   `prototipos/erp/nucleo.js`, la clase `.pestanas` en su `estilo.css`,
   como en «Resumen» y «Movimientos» de sus reportes de inventario): una
   línea fina debajo, la elegida en el color del texto con su marca, y las
   otras apagadas. La pestaña elegida va en la dirección
   (`#reportes/compras`), para volver a ella.
9. **Fuera de esta maqueta**: fiado, clientes, descuentos con tope,
   devoluciones parciales y cambios. La venta se anula entera, con su motivo.
10. **Negocio de ejemplo inventado**: una bodega de barrio, la Bodega Mery,
    con 60 días de ventas, gastos y cajas, contados desde hoy: se arman al
    abrir la maqueta por primera vez y al empezar de cero, así no envejecen,
    y salen de una semilla fija: el mismo «hoy» da siempre los mismos datos.
    Con 60 días alcanza para comparar un mes con los mismos días del anterior
    (RF-REP-04). El día en que empieza la semana es un dato del país en
    `datos.js` (en el Perú, el lunes), nunca un número en `reportes.js`.
    (Cambio del 10-dic-2026, a propuesta del lado A: antes, 30 días.)
11. **La maqueta general es la referencia de diseño de todo el Básico**
    (`prototipos/erp/`), pedido de la persona el 10-dic-2026. Cada pantalla
    se mira con la suya en la maqueta general: el menú, las tarjetas, las
    tablas, los botones, los campos, el Punto de venta, el Historial,
    Reportes, la Caja, Gastos, Productos y Ajustes. Se toma su diseño, no su
    código, y mandan los requerimientos y las reglas EX. Los cambios a la
    base común no renombran ninguna clase ni función del contrato. De la
    maqueta general no se toma lo que choca con las reglas de hoy:
    - las tarjetas que reemplazan a la tabla en el celular (`.lista-cel`) y
      las columnas que se esconden (`.col-ancha`), por EX-29;
    - el año en dos cifras y los días contados con la hora del aparato
      (`setHours`), por EX-19;
    - el medio de la caja escrito por su nombre (`medioDeCaja: 'efectivo'`),
      por RF-CAJ-01: se decide por los datos del medio;
    - las medidas de las tablas que no son las de los tokens.
    (Cambio del 10-dic-2026: antes, solo las pestañas de Reportes y las
    tablas se tomaban de la maqueta general.)

## El reparto

| | Persona A: la venta | Persona B: el dinero y lo que vende |
|---|---|---|
| Módulos | Punto de venta, Historial de ventas, Reportes | Caja, Gastos y compras, Productos, Ajustes (llevar la caja y los medios de cobro) |
| Archivos | `pdv.js`, `ventas.js`, `reportes.js` | `caja.js`, `gastos.js`, `productos.js`, `ajustes.js` |
| Pantallas | `#vender`, `#ventas`, `#ventas/<id>`, `#reportes` con sus pestañas `#reportes/ventas`, `#reportes/compras` y `#reportes/mas-vendido` | `#caja`, `#gastos`, `#gastos/<id>`, `#productos`, `#productos/<id>`, `#ajustes` |
| Escribe en | `ventas` (`pdv.js`), `reversos` (`ventas.js`) | `productos`, `turnos`, `movimientos`, `gastos`, `reglas`, `medios` |
| Lee de | `productos`, `turnos`, `gastos`, `reglas`, `medios` | `ventas`, `reversos` |
| Requerimientos | RF-VEN-01, RF-VEN-05, RF-VEN-08, RF-REV-01, RF-TRI-03, RF-CAT-04, RF-REP-01, RF-REP-02, RF-REP-03, RF-REP-04, y vender y reportar sin caja (RF-CAJ-07) | RF-CAJ-01 a RF-CAJ-04, RF-CAJ-06, RF-CAJ-07, RF-REG-01 (llevar la caja y los medios de cobro), RF-CAT-02, RF-CAT-03, RF-CAT-05 |
| Pruebas | `pruebas/pdv.prueba.js`, `ventas.prueba.js`, `reportes.prueba.js` | `pruebas/caja.prueba.js`, `gastos.prueba.js`, `productos.prueba.js`, `ajustes.prueba.js` |
| Puertos | servidor 8141, Chrome 9441 (con ayudantes, «Calendario») | servidor 8144, Chrome 9444 (con ayudantes, «Calendario») |

Los dos lados pesan parecido: el punto de venta es lo más largo de A; la caja,
lo más largo de B. Desde el 10-dic-2026, Ajustes tiene el interruptor de la
caja y los medios de cobro (agregarlos, nombrarlos, prenderlos, apagarlos y
ordenarlos), así que B carga algo más que antes. Si A se atrasa, «Lo más
vendido» pasa a B: solo lee.

Con la caja opcional, cada pantalla funciona de las dos formas y pregunta
`C.regla('llevar-caja')`, nunca otra cosa. El Punto de venta pide abrir la
caja solo si está prendida y no hay una abierta; si está apagada, vende de
frente. Gastos ofrece «Lo pagué con dinero de la caja» solo con una caja
abierta. Reportes muestra lo cobrado por día y por medio de cobro, con caja o
sin ella.

## El contrato: lo que comparten

Vive en los **archivos comunes**: `index.html`, `estilo.css`, `nucleo.js`,
`datos.js`, `pruebas/correr.mjs` y `pruebas/ayudas.js`. Nadie los cambia dentro
de la rama de su módulo (abajo, «Cómo se cambia el contrato»).

### Cada colección tiene un solo dueño que escribe

Así nadie pisa los datos del otro y ningún módulo espera a otro: los dos leen
todo y cada uno escribe solo lo suyo. `pruebas/correr.mjs` lo revisa solo
(`D.duenos` dice qué archivo escribe cada colección).

| Colección | Escribe | Campos |
|---|---|---|
| `productos` | `productos.js` | `id`, `nombre`, `precio`, `costo` o `null`, `categoria`, `codigo` o `null`, `estado` |
| `ventas` | `pdv.js` | `id`, `numero`, `fecha`, `turno` (`null` si no lleva caja), `lineas` (`producto`, `nombre`, `cantidad`, `precio`, `costo` o `null`), `total`, `cobros` (`medio`, `nombre`, `caeEn`, `monto`: el nombre y el destino del medio al cobrar), `recibido` y `vuelto` (del medio que da vuelto), `por`, `estado` |
| `reversos` | `ventas.js` | `id`, `venta`, `fecha`, `turno` (el abierto al anular, o `null`), `motivo`, `total`, `devoluciones` (`medio`, `nombre`, `caeEn`, `monto`), `por`, `estado` |
| `turnos` | `caja.js` | `id`, `abierto`, `fondo`, `por` (quien la abre), `cerrado`, `cerradoPor`, `contado` (por medio), `situacion` (`abierta` o `cerrada`), `estado` |
| `movimientos` | `caja.js` | `id`, `turno`, `fecha`, `tipo` (`entrada` o `salida`), `monto`, `motivo`, `por`, `estado` |
| `gastos` | `gastos.js` | `id`, `fecha`, `tipo` (`compra` o `gasto`), `categoria`, `proveedor`, `detalle`, `monto`, `medio`, `turno` (si salió de una caja abierta y su medio cae en la caja; si no, `null`), `situacion` (`registrado` o `anulado`), `por`, `estado` |
| `reglas` | `ajustes.js` | `id`, `regla` (hoy solo `llevar-caja`), `valor`, `desde`, `por`, `estado`. Cada cambio es una fila nueva con su fecha: la que rige es la última, y lo anterior conserva la suya (RF-REG-01) |
| `medios` | `ajustes.js` | `id`, `nombre` (no se repite, sin contar mayúsculas, tildes ni espacios), `caeEn` (`caja`, `cuenta` o `aplicativo`), `permiteApagar` (`false` solo en el efectivo), `permiteVuelto` (`true` solo en el efectivo), `requiereOperacion`, `porConfirmarDesde` (céntimos, o `null`), `orden` (no se repite; uno nuevo entra al final), `desde` (cuándo cambió), `por`, `estado` (`activo`: sale al cobrar; `inactivo`: no sale; uno ya usado no pasa a `eliminado`) |

- Los montos son **céntimos enteros** (S/ 12.50 es `1250`). Nunca decimales.
- Las fechas son milisegundos. «Ahora» sale siempre de `C.ahora()`, nunca de
  `Date.now()`: las pruebas fijan el día, y los reportes y las cajas dan
  siempre lo mismo.
- **Nada se borra.** `estado` es `activo`, `inactivo` o `eliminado`; el ciclo
  de vida va en `situacion`.
- **Una venta cobrada no se toca** (RF-VEN-08). Anularla crea un reverso
  enlazado, con su motivo y quién lo hizo (RF-REV-01). El reverso cae en el
  turno abierto al anular, nunca en el de la venta: un turno cerrado no
  cambia (RF-CAJ-04). Una venta está anulada si tiene un reverso activo.
- **Un gasto se anula** cambiando su `situacion` solo si no salió de una caja
  o si su turno sigue abierto. Si su turno ya cerró, la corrección es una
  entrada de dinero con motivo en el turno abierto (RF-CAJ-04).
- Cada fila dice **quién la hizo** (`por`), aunque hoy sea siempre la misma
  persona: así el equipo entra después sin rehacer datos.
- La venta guarda el nombre, el precio y el costo de cada producto al
  venderlo: si el producto cambia después, la venta y su ganancia no cambian
  (RF-REP-01).
- La venta guarda también el nombre y el destino de cada medio al cobrar: si
  el dueño lo renombra, lo apaga o cambia dónde cae su dinero, la venta, la
  caja de ese día y sus reportes no cambian (RF-CAJ-01, RNF-CFG-02).
- **Los medios de fábrica** son datos del país en `datos.js`, y los crean el
  primer arranque y «Empezar de cero», no solo los datos de ejemplo. El
  efectivo viene de ahí: `ajustes.js` nunca escribe su `permiteApagar`, su
  `permiteVuelto` ni su `caeEn`. Ninguna pantalla pregunta por el id
  `efectivo`.

(Cambio del 10-dic-2026, a propuesta del lado A: antes, anular cambiaba la
venta, que tenía dos archivos que la escribían, y las filas no guardaban
quién las hizo ni el costo de cada línea. El mismo día se sumaron al núcleo
`C.ahora()`, las fechas del país, las píldoras y las barras.) (Cambio del
10-dic-2026: toda lista de registros es una tabla, EX-29, y toda fecha dice
«Hoy», «Ayer» o día/mes/año, EX-19. Antes, las listas se agrupaban por día con
`C.dia(ms)` y el año iba en dos cifras. `C.dia(ms)`, que escribía el día, sale:
lo escribe `C.fecha(ms)`. Entran `C.tabla`, `C.fechaCompleta` y
`C.mediosTodos`, y los medios guardan su nombre y su destino en cada cobro.)

### Lo que da `nucleo.js` (no se cambia sin acuerdo)

| Para qué | Función |
|---|---|
| Leer y escribir | `C.lista(col)`, `C.buscar(col, id)`, `C.guardar(col, fila)`, `C.nuevoId(col)`, `C.siguienteNumero(col)` |
| La caja, para todos | `C.turnoAbierto()`, `C.ventasDelTurno(id)`, `C.reversosDelTurno(id)`, `C.esperadoEnCaja(id)` (resta lo devuelto en los reversos del turno), `C.gastosDelTurno(id)` |
| Las ventas, para todos | `C.reversoDe(idVenta)`: su reverso activo, o `null` |
| Plan y régimen | `C.tiene('funcion')`, `C.negocio()` |
| Reglas del negocio | `C.regla('llevar-caja')`: la que rige hoy. El menú esconde la Caja si está apagada |
| Medios de cobro | `C.medios()`: los prendidos, en su orden, solo para cobrar. `C.medio(id)` y `C.mediosTodos()`: cualquiera, también uno apagado. Lo ya cobrado (el cierre de la caja, los reportes y la devolución al anular) recorre lo guardado en cada cobro, o `C.mediosTodos()`, nunca `C.medios()`. Ninguna pantalla pregunta `si el medio es efectivo`: lo que suma a la caja se pregunta por `caeEn`, el vuelto por `permiteVuelto` y si se puede apagar por `permiteApagar` |
| Fechas | `C.ahora()`, `C.inicioDelDia(ms)`, `C.inicioDeSemana(ms)`, `C.inicioDelMes(ms)`, con la zona horaria (`D.zonaHoraria`), el día en que empieza la semana y la forma de la fecha del país, que están en `datos.js`. El día se cuenta con `Intl.DateTimeFormat(…, { timeZone })`, nunca con `setHours`, `getDate()` ni restando 86 400 000 ms. Los datos de ejemplo arman cada momento con `C.haceDias(n, 'hh:mm')`, a esa hora del país |
| Pantallas | `C.ruta(id, { titulo, dibujar })`, `C.ir('#ruta')`, `C.alCambiar(fn)`. El menú es un dato (`D.menu`): `nucleo.js` lo dibuja y esconde la Caja si está apagada; los módulos solo registran sus rutas |
| Piezas de pantalla | `C.modal(...)`, `C.confirmar(...)`, `C.avisar(texto)`, `C.vacio(...)`, `C.icono(nombre)`, `C.cifra(...)`, `C.pestanas(grupo, opciones, elegida)`, `C.pildoras(...)` y `C.barras(...)` (las usan Reportes, RF-REP-04, y la pantalla de la caja abierta, RF-CAJ-06), y `C.tabla({ nombre, columnas, filas, pie, vacio })`, la única forma de dibujar una lista de registros (EX-29) |
| Formato | `C.soles(centimos)`, `C.aCentimos(texto)`, `C.fecha(ms)`: «Hoy», «Ayer» o 08/12/2026, solo en tablas y fichas (EX-19). `C.fechaCompleta(ms)`: siempre 08/12/2026, para lo que se exporta, los campos y las frases con fecha, que tienen una clave para hoy y otra para los demás días. `C.hora(ms)`, `C.esc(texto)`. Ninguna pantalla arma una fecha por su cuenta |

**Las tablas** (EX-29). Las ventas, los gastos y las compras, los productos, los
movimientos de la caja, las líneas de una venta y el detalle de cada reporte
son tablas dibujadas con `C.tabla`. Los medios de cobro de Ajustes no: son una
lista corta de filas con su interruptor. Las pantallas que son tablas están en
`D.listas`, en `datos.js` (`#ventas`, `#gastos`, `#productos`, `#caja` y las
tres pestañas de `#reportes`); no las declara cada módulo.

`C.tabla({ nombre, columnas, filas, pie, vacio })`:

- `nombre`: el texto que nombra la tabla, su `caption`, escondido si la
  pantalla ya muestra ese título.
- `columnas`: `[{ clave, titulo, tipo }]`, con `tipo` `texto`, `fecha`,
  `importe`, `cantidad` o `estado`. El tipo decide el formato (`C.fecha`,
  `C.soles`) y la alineación: `importe` y `cantidad` van a la derecha, y su
  encabezado también. Ninguna pantalla pasa un valor ya formateado ni HTML.
  Una `fecha` va en un `<time datetime="AAAA-MM-DD">` y lleva su hora debajo,
  en la misma celda. Como mucho cinco columnas: lo demás se ve al abrir el
  registro.
- `filas`: `[{ id, abre, valores, anulada }]`. `abre` es la ruta del
  registro, o `null`, y entonces la fila no se toca (los movimientos de la
  caja no tienen pantalla propia). Una fila anulada sigue en la tabla con su
  estado «Anulada», con ícono y texto, y no suma.
- `pie`: el total de cada columna de importes, de todas las filas que pasan
  el filtro, con «Total» en su primera celda.
- `vacio`: lo que dice `C.vacio` si no hay filas (EX-14).
- De la más reciente a la más vieja, con `D.filasPorPagina` filas por página
  y Anterior y Siguiente.

Cada encabezado es `th scope="col"` y la primera celda de cada fila, `th
scope="row"`. Si la fila abre su registro, su primera celda lleva el enlace:
es lo que alcanza el teclado y lee el lector de pantalla. La parte que corre
de lado lleva `role="region"`, `tabindex="0"` y el nombre de la tabla. En
computadora y en celular, la primera columna queda fija, como mucho el 40 %
del ancho, con su texto en dos renglones si hace falta. En el celular queda
fija también, a la derecha, la columna del importe principal. La línea de una
columna fija es un borde, no una sombra. La cabecera mide `--size-table-header`
y cada fila, al menos `--size-table-row`. El color al pasar el puntero va
dentro de `@media (hover: hover)`. La tabla va directo en la pantalla o en la
pestaña, nunca dentro de otra tarjeta.

El diseño se toma de las tablas de la maqueta general
(`prototipos/erp/estilo.css`, «Tablas», y la columna fija de `.matriz`):
`.tabla-scroll`, `.tabla`, `.der` para los importes, `.doble` para una celda
de dos renglones y `tfoot` para el total. No se toman ni `.lista-cel`, que
cambia la tabla por tarjetas en el celular, ni `.col-ancha`, que esconde
columnas, ni sus medidas, que no son las de los tokens.

Las clases de `estilo.css` (botones, campos, tarjetas, filas, pestañas,
avisos, cifras) son el catálogo: **un componente, un diseño**. Ninguna pantalla
escribe un color, un tamaño ni una sombra; todo sale de
`paquetes/tokens/generado/variables.css`. Si falta una pieza, se pide al
contrato, no se dibuja en el módulo.

### Cómo se cambia el contrato

1. Quien la necesita abre una solicitud chica **solo** con ese cambio a los
   archivos comunes, y lo dice en la sincronización del día.
2. La revisa la otra persona y la une un administrador.
3. Los dos traen `main` a su rama antes de seguir.

Así nadie se sorprende con un cambio a lo que usa el otro.

## Cómo se trabaja sincronizado

- **Paso 0, la base común**, en una solicitud propia unida a `main` antes de
  partir: los archivos comunes, los siete módulos de relleno y los datos de
  ejemplo de las ocho colecciones, con la caja prendida y los tres medios de fábrica. La arma una sesión
  de Claude que sigue este contrato tal cual, y la revisan la Persona A y la
  Persona B antes de unirla. Con los datos de ejemplo cada persona
  trabaja desde el primer día sin esperar a la otra: A vende productos de
  ejemplo aunque B no haya terminado Productos, y B cuadra la caja con ventas
  de ejemplo aunque A no haya terminado el Punto de venta.
- **Una rama por persona** desde `main` (`claude/basico-venta` y
  `claude/basico-dinero`) y **una solicitud por módulo**, chica, en este
  orden: A, Punto de venta, Historial y Reportes; B, Caja con Ajustes,
  Productos y Gastos.
  Los dos primeros son los del recorrido principal (vender y cuadrar la caja).
- **Cada mañana**: traer `main` a su rama y correr las pruebas de los seis.
- **Sincronización de 15 minutos al empezar el día**: qué se unió, qué cambio
  al contrato hace falta y qué bloquea.
- **La otra persona revisa** cada solicitud; la une un administrador.
- **Textos**: de usted, sin jerga, sin el punto medio como separador, un
  nombre por pantalla (EX-22).
  Cada uno usa la skill `textos`.

### Las pruebas

Desde la raíz del repositorio, con sus puertos:

```bash
SERVIDOR=8141 PUERTO=9441 node prototipos/basico/pruebas/correr.mjs pdv ventas reportes
```

```bash
SERVIDOR=8144 PUERTO=9444 node prototipos/basico/pruebas/correr.mjs caja ajustes gastos productos
```

Sin nombres corre todos. `--capturas` además saca cada pantalla en
computadora y en celular a `pruebas/capturas/`. Cada prueba nombra el
requerimiento que cumple. La corrida falla también si hay un error en la
consola o si un archivo escribe una colección que no es suya. Además, en
computadora y en celular, abre cada pantalla de `D.listas`, con sus
pestañas, y falla en tres casos:

- La pantalla no muestra una tabla con un encabezado por columna, ni su
  pantalla vacía (EX-29).
- Una fecha de una tabla no va en un `<time datetime>`, o su texto no es
  «Hoy», «Ayer» o el día/mes/año de ese `datetime`, según `C.ahora()` y la
  zona del país (EX-19).
- En una tabla aparece «08/12/26», «mar 8-dic» o «8 de diciembre».

Chrome se abre con otra zona horaria (por ejemplo, `Asia/Tokyo`): «Hoy» tiene
que seguir siendo el día del país, no el del aparato. También falla si no
hay exactamente un medio con `permiteApagar: false`, activo y que cae en la
caja.

## Los recorridos que se prueban juntos

Cuando los módulos están, se recorren de punta a punta
(`pruebas/recorridos.prueba.js`, de la base común):

1. **El día completo.** Abrir la caja con S/ 100, vender en efectivo y por
   Yape, cerrar la caja: lo esperado cuadra al céntimo, por medio de cobro.
2. **Anular.** Se anula una venta en el Historial: la venta queda igual, con
   su reverso enlazado; la caja abierta descuenta lo devuelto y los reportes
   lo restan el día en que se anuló. Anular una venta de un turno ya cerrado
   no cambia ese cierre.
3. **Un gasto con dinero de la caja.** Se registra una compra pagada en
   efectivo de la caja abierta: baja lo esperado en la caja y sale en el
   reporte de compras.
4. **Un producto nuevo.** Se crea en Productos, se vende en el Punto de venta
   y sale en «Lo más vendido». Desactivado, ya no se vende, pero la venta
   vieja lo sigue nombrando.
5. **Sin RUC.** Al cobrar no hay nada para imprimir ni compartir, y ninguna
   pantalla habla de stock.
6. **Sin caja** (RF-CAJ-07). Con una caja abierta, Ajustes no deja apagarla
   y pide cerrarla primero. Cerrada y apagada: la Caja sale del menú, se vende
   sin abrir nada, la venta queda sin turno, un gasto en efectivo no ofrece
   «dinero de la caja» y Reportes muestra lo cobrado por medio de cobro. Al
   prenderla de nuevo, la venta siguiente pide abrir la caja con su fondo, y
   las ventas de antes siguen sin turno.
7. **Medios de cobro** (RF-CAJ-01, RF-VEN-05). En Ajustes se agrega
   «Tarjeta», que cae en la cuenta, y se pone primera: sale primera al cobrar,
   se cobra con ella, los reportes la muestran y la caja no la suma; no acepta
   más que el total, porque no da vuelto. Con la caja abierta y S/ 30 cobrados
   por Plin, se apaga Plin: deja de salir al cobrar, el cierre lo muestra con
   sus S/ 30 y anular esa venta devuelve por Plin. Se renombra Plin: las
   ventas de antes siguen diciendo «Plin». Se cambia Yape para que caiga en la
   caja: un cierre de antes no cambia. El efectivo no tiene cómo apagarse,
   eliminarse ni cambiar de destino. Con Yape y Plin apagados, se cobra en
   efectivo sin elegir el medio. «Empezar de cero» deja efectivo, Yape y
   Plin.

## Terminado es

- Navegable con los datos de ejemplo y con «Empezar de cero».
- Visto en computadora y en celular, en claro y en oscuro.
- La venta simple en 3 toques y menos de 10 segundos (EX-09).
- Sus pruebas pasan, con el requerimiento nombrado, sin errores en la consola.
- Lo que la maqueta decidió sin requerimiento lleva «Propuesta» y está en
  «Lo que queda por decidir», al final de este archivo.
- Revisado por la otra persona.

## Calendario

Una sola estimación, con jornada completa de cada persona: la maqueta queda
navegable y revisada el vie 18-dic-2026, con el lun 21-dic de holgura.

| Día | Persona A | Persona B |
|---|---|---|
| vie 11-dic | Confirmar las decisiones de arriba. Paso 0, la base común: la arma una sesión de Claude y la revisan las dos personas; se une a `main` ese día | Lo mismo |
| lun 14-dic | Punto de venta, con caja y sin ella | Caja y Ajustes |
| mar 15-dic | Historial de ventas | Productos |
| mié 16-dic | Reportes, con caja y sin ella | Gastos y compras |
| jue 17-dic | Los siete recorridos juntos y sus arreglos | Lo mismo |
| vie 18-dic | Recorrerla con la fundadora; escribir los requerimientos que faltan de su lado | Lo mismo |

### Con ayudantes en paralelo

Cada módulo es un archivo propio con su prueba propia, así que cada persona
puede repartir sus tres módulos entre ayudantes en paralelo desde el lun
14-dic. Cada ayudante lee este archivo, toca solo su archivo y su prueba, y usa
sus puertos:

| Ayudante | Servidor | Chrome |
|---|---|---|
| A: Punto de venta, Historial, Reportes | 8141, 8142, 8143 | 9441, 9442, 9443 |
| B: Caja con Ajustes, Productos, Gastos y compras | 8144, 8145, 8146 | 9444, 9445, 9446 |

Dos corridas con el mismo puerto se pisan y las dos fallan.

## Lo que falta escribir en los requerimientos

Ya escrito el 10-dic-2026: la caja opcional, RF-CAJ-07, con sus ajustes en
RF-CAJ, RF-REG-01, RF-REP-02, RF-REP-04, RF-TRI-06 y el primer alcance; y los
medios de cobro que configura el dueño, en RF-CAJ-01, RF-VEN-05 y RF-REG-01.

- Qué trae el Básico según el régimen (RF-PLA, nuevo): común.
- Productos sin stock: el stock como función que se prende (RF-CAT): B.
- Gastos y compras sin stock (no hay requerimiento): B.
- Las pestañas Compras y Lo más vendido de Reportes (RF-REP, nuevos): A.

## Lo que sigue

- **Básico del Nuevo RUS**: el número de la boleta de talonario al cobrar,
  apagado de fábrica (RF-TRI-04), y el aviso de los topes del régimen
  (RF-TRI-05). Se suma en `D.regimenes` y en el punto de venta.
- **Básico con RUC**: la boleta y la factura electrónicas (ola 2).

## Lo que queda por decidir

Se llena mientras se construye: cada «Propuesta» de una pantalla, con su
archivo.
