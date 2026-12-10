# Plan Básico sin RUC: plan de la maqueta para dos personas

La maqueta navegable del plan Básico para un negocio sin RUC: lo más simple
posible, para que el dueño la entienda sin ayuda. Seis pantallas:

1. Punto de venta
2. Historial de ventas
3. Reportes (ventas, compras y lo más vendido)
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
5. **Medios de cobro**: efectivo, Yape, Plin y transferencia, como datos. Solo
   el efectivo cae en la caja.
6. **Una sola caja y una sola persona.** Sin equipo, sin roles, sin PIN y sin
   trabas: el Básico sin RUC es de quien atiende su propio negocio.
7. **Fuera de esta maqueta**: fiado, clientes, descuentos con tope,
   devoluciones parciales y cambios. La venta se anula entera, con su motivo.
8. **Negocio de ejemplo inventado**: una bodega de barrio, la Bodega Mery,
   con 30 días de ventas, gastos y cajas.

## El reparto

| | Persona A: la venta | Persona B: el dinero y lo que vende |
|---|---|---|
| Módulos | Punto de venta, Historial de ventas, Reportes | Caja, Gastos y compras, Productos |
| Archivos | `pdv.js`, `ventas.js`, `reportes.js` | `caja.js`, `gastos.js`, `productos.js` |
| Pantallas | `#vender`, `#ventas`, `#ventas/<id>`, `#reportes` | `#caja`, `#gastos`, `#gastos/<id>`, `#productos`, `#productos/<id>` |
| Escribe en | `ventas` | `productos`, `turnos`, `movimientos`, `gastos` |
| Lee de | `productos`, `turnos`, `gastos` | `ventas` |
| Requerimientos | RF-VEN-01, RF-VEN-05, RF-VEN-08, RF-REV-01, RF-TRI-03, RF-CAT-04, RF-REP-02, RF-REP-03, RF-REP-04 | RF-CAJ-01 a RF-CAJ-04, RF-CAJ-06, RF-CAT-02, RF-CAT-03, RF-CAT-05 |
| Pruebas | `pruebas/pdv.prueba.js`, `ventas.prueba.js`, `reportes.prueba.js` | `pruebas/caja.prueba.js`, `gastos.prueba.js`, `productos.prueba.js` |
| Puertos | servidor 8141, Chrome 9441 (con ayudantes, «Calendario») | servidor 8144, Chrome 9444 (con ayudantes, «Calendario») |

Los dos lados pesan parecido: el punto de venta es lo más largo de A; la caja,
lo más largo de B. Si uno se atrasa, «Lo más vendido» pasa a B: solo lee.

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
| `ventas` | `pdv.js` crea, `ventas.js` anula | `id`, `numero`, `fecha`, `turno`, `lineas` (`producto`, `nombre`, `cantidad`, `precio`), `total`, `cobros` (`medio`, `monto`), `recibido`, `vuelto`, `situacion` (`cobrada` o `anulada`), `anulada` (`fecha`, `motivo`), `estado` |
| `turnos` | `caja.js` | `id`, `abierto`, `fondo`, `cerrado`, `contado` (por medio), `situacion` (`abierta` o `cerrada`), `estado` |
| `movimientos` | `caja.js` | `id`, `turno`, `fecha`, `tipo` (`entrada` o `salida`), `monto`, `motivo`, `estado` |
| `gastos` | `gastos.js` | `id`, `fecha`, `tipo` (`compra` o `gasto`), `categoria`, `proveedor`, `detalle`, `monto`, `medio`, `turno` (si salió de la caja), `situacion` (`registrado` o `anulado`), `estado` |

- Los montos son **céntimos enteros** (S/ 12.50 es `1250`). Nunca decimales.
- Las fechas son milisegundos (`Date.now()`).
- **Nada se borra.** `estado` es `activo`, `inactivo` o `eliminado`; el ciclo
  de vida va en `situacion`. Anular una venta o un gasto cambia su
  `situacion`; la fila queda.
- La venta guarda el nombre y el precio de cada producto al venderlo: si el
  producto cambia después, la venta no cambia.

### Lo que da `nucleo.js` (no se cambia sin acuerdo)

| Para qué | Función |
|---|---|
| Leer y escribir | `C.lista(col)`, `C.buscar(col, id)`, `C.guardar(col, fila)`, `C.nuevoId(col)`, `C.siguienteNumero(col)` |
| La caja, para todos | `C.turnoAbierto()`, `C.ventasDelTurno(id)`, `C.esperadoEnCaja(id)`, `C.gastosDelTurno(id)` |
| Plan y régimen | `C.tiene('funcion')`, `C.negocio()` |
| Pantallas | `C.ruta(id, { titulo, dibujar })`, `C.ir('#ruta')`, `C.alCambiar(fn)` |
| Piezas de pantalla | `C.modal(...)`, `C.confirmar(...)`, `C.avisar(texto)`, `C.vacio(...)`, `C.icono(nombre)`, `C.cifra(...)` |
| Formato | `C.soles(centimos)`, `C.aCentimos(texto)`, `C.fecha(ms)`, `C.hora(ms)`, `C.dia(ms)`, `C.esc(texto)` |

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
  partir: los archivos comunes, los seis módulos de relleno y los datos de
  ejemplo de las cinco colecciones. Con los datos de ejemplo cada persona
  trabaja desde el primer día sin esperar a la otra: A vende productos de
  ejemplo aunque B no haya terminado Productos, y B cuadra la caja con ventas
  de ejemplo aunque A no haya terminado el Punto de venta.
- **Una rama por persona** desde `main` (`claude/basico-venta` y
  `claude/basico-dinero`) y **una solicitud por módulo**, chica, en este
  orden: A, Punto de venta, Historial y Reportes; B, Caja, Productos y Gastos.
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
SERVIDOR=8144 PUERTO=9444 node prototipos/basico/pruebas/correr.mjs caja gastos productos
```

Sin nombres corre los seis. `--capturas` además saca cada pantalla en
computadora y en celular a `pruebas/capturas/`. Cada prueba nombra el
requerimiento que cumple. La corrida falla también si hay un error en la
consola o si un archivo escribe una colección que no es suya.

## Los recorridos que se prueban juntos

Cuando los seis módulos están, se recorren de punta a punta
(`pruebas/recorridos.prueba.js`, de la base común):

1. **El día completo.** Abrir la caja con S/ 100, vender en efectivo y por
   Yape, cerrar la caja: lo esperado cuadra al céntimo, por medio de cobro.
2. **Anular.** Se anula una venta en el Historial: la caja la descuenta y los
   reportes dejan de contarla.
3. **Un gasto con dinero de la caja.** Se registra una compra pagada en
   efectivo de la caja abierta: baja lo esperado en la caja y sale en el
   reporte de compras.
4. **Un producto nuevo.** Se crea en Productos, se vende en el Punto de venta
   y sale en «Lo más vendido». Desactivado, ya no se vende, pero la venta
   vieja lo sigue nombrando.
5. **Sin RUC.** Al cobrar no hay nada para imprimir ni compartir, y ninguna
   pantalla habla de stock.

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
| vie 11-dic | Confirmar las decisiones de arriba. Paso 0, la base común: la arma una persona y la revisa la otra, o los dos juntos; se une a `main` ese día | Lo mismo |
| lun 14-dic | Punto de venta | Caja |
| mar 15-dic | Historial de ventas | Productos |
| mié 16-dic | Reportes | Gastos y compras |
| jue 17-dic | Los cinco recorridos juntos y sus arreglos | Lo mismo |
| vie 18-dic | Recorrerla con la fundadora; escribir los requerimientos que faltan de su lado | Lo mismo |

### Con ayudantes en paralelo

Cada módulo es un archivo propio con su prueba propia, así que cada persona
puede repartir sus tres módulos entre ayudantes en paralelo desde el lun
14-dic. Cada ayudante lee este archivo, toca solo su archivo y su prueba, y usa
sus puertos:

| Ayudante | Servidor | Chrome |
|---|---|---|
| A: Punto de venta, Historial, Reportes | 8141, 8142, 8143 | 9441, 9442, 9443 |
| B: Caja, Productos, Gastos y compras | 8144, 8145, 8146 | 9444, 9445, 9446 |

Dos corridas con el mismo puerto se pisan y las dos fallan.

## Lo que falta escribir en los requerimientos

- Qué trae el Básico según el régimen (RF-PLA, nuevo): común.
- Productos sin stock: el stock como función que se prende (RF-CAT): B.
- Gastos y compras sin stock (no hay requerimiento): B.
- Reporte de compras y «Lo más vendido» (RF-REP, nuevos): A.

## Lo que sigue

- **Básico del Nuevo RUS**: el número de la boleta de talonario al cobrar,
  apagado de fábrica (RF-TRI-04), y el aviso de los topes del régimen
  (RF-TRI-05). Se suma en `D.regimenes` y en el punto de venta.
- **Básico con RUC**: la boleta y la factura electrónicas (ola 2).

## Lo que queda por decidir

Se llena mientras se construye: cada «Propuesta» de una pantalla, con su
archivo.
