# RF-CAT Catálogo y stock

El stock de ropa no es un número por producto: es una grilla de tallas y colores
con una o dos prendas por casilla.

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-CAT-01 Modelo con ejes guardados como dato

Ola: 0 y 1

**La regla.** Cada producto es un modelo, y sus ejes (talla, color u otro) se
guardan como dato. Hay cuatro niveles: sin variantes, solo talla, solo color, o
talla y color. El nivel se puede cambiar desde el inicio; si ya hay stock, el
cambio se hace con un movimiento de reclasificación. Crear el modelo es de la
ola 0, y cambiar de nivel con stock, de la ola 1. En la ola 1, si el negocio no
usa talla y color (RF-REG-02), cada modelo nace sin variantes, con su nombre y
su precio, y la pantalla no pregunta el nivel. (Cambio del 10-dic-2026,
decisión de la fundadora: antes, la pantalla preguntaba siempre el nivel.)

**De fábrica.** Nada: quien crea el modelo elige su nivel. El documento no dice
quién agrega un eje nuevo.

**Casos que cubre su prueba:**

- Dado el polo «Básico», cuando se crea por talla y color con S, M y L en negro
  y blanco, entonces nacen 6 variantes, cada una con stock cero.
- Dado la casaca «Denim», que se controla solo por color, cuando se crea,
  entonces el sistema no pide talla.
- Dado un modelo por color con 10 unidades, cuando el dueño lo pasa a talla y
  color, entonces el sistema le pide repartir las 10 entre las nuevas variantes.
  Registra un movimiento de reclasificación que suma cero.
- Dado un eje nuevo, por ejemplo el largo de un pantalón, entonces se agrega
  como dato y no cambia el programa (RNF-CFG-01).
- Dado un negocio que no usa talla y color, cuando crea la blusa «Flores» a
  S/ 45, entonces nace sin variantes y la pantalla solo pide el nombre y el
  precio.
- Dado ese negocio, cuando enciende talla y color, entonces los modelos que ya
  tenía siguen sin variantes hasta que el dueño les cambie el nivel, y los
  nuevos preguntan el nivel.

## RF-CAT-02 Catálogo propio de cada empresa

Ola: 0

**La regla.** El catálogo es de cada empresa. Dos empresas del mismo dueño no
comparten modelos. Las sedes de una empresa ven el mismo catálogo, y cada una
tiene su stock.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un dueño con dos empresas, cuando crea un modelo en una, entonces ese
  modelo no aparece en la otra.
- Dado dos sedes de la misma empresa, entonces las dos ven el mismo catálogo y
  cada una tiene su propio stock.

## RF-CAT-03 Carga desde hoja de cálculo

Ola: 0 y 1

**La regla.** El catálogo y el stock inicial se cargan desde una hoja de
cálculo, con una plantilla. El sistema avisa de los errores antes de guardar.

En la ola 0 se carga el catálogo. La cantidad inicial se carga desde la ola 1,
porque el stock viene apagado y se enciende con RF-REG-02. (Cambio del
11-dic-2026: antes, todo era de la ola 0.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una hoja de 400 filas con 3 errores, cuando se sube, entonces el sistema
  muestra esas 3 filas con su error en palabras de tienda y no guarda nada hasta
  que se corrijan o la persona elija saltarlas. Al terminar dice cuáles saltó.
  (Cambio del 11-dic-2026: antes, había que corregirlas todas.)
- Dado filas de stock inicial sin costo, cuando se cargan, entonces quedan
  marcadas como «costo por completar» y la ganancia de esas prendas se muestra
  incompleta (RF-REP-01).
- Dado la misma hoja subida dos veces, entonces el stock no se duplica.

## RF-CAT-04 Encontrar la prenda

Ola: 1

**La regla.** La prenda se encuentra por nombre, foto o código, también sin
internet.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado que el vendedor escribe «polo neg», entonces aparecen los modelos que
  coinciden en menos de 100 milisegundos (RNF-REN-02), aun sin internet.
- Dado un código de fábrica ya guardado, cuando se escribe o se lee con un
  lector USB, entonces aparece la variante exacta.

## RF-CAT-05 Guardar el código de barras de fábrica

Ola: 0

**La regla.** Desde el inicio se guarda el código de barras que la prenda ya
trae.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado una hoja de carga con una columna de código de fábrica, entonces cada
  variante guarda su código.
- Dado dos variantes con el mismo código en la misma empresa, entonces el
  sistema avisa antes de guardar.

## RF-CAT-07 Stock con tres datos

Ola: 0 y 1

**La regla.** El stock de cada prenda guarda tres datos independientes: dónde
está, de quién es y para quién está comprometida. La estructura es de la ola 0,
y su uso, de la ola 1, solo en un negocio que controla stock (RF-REG-02).
(Cambio del 10-dic-2026, decisión de la fundadora: antes, toda tienda usaba el stock.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado 5 polos M negros en una sede, de la tienda y sin compromiso, entonces el
  disponible para vender es 5.
- Dado que uno se separa para un cliente (ola 3) o se recibe en consignación
  (ola 4), entonces cambia el dato correspondiente sin rehacer la tabla de
  stock.
- Un disponible negativo solo puede existir por una venta sin stock registrada
  con su aviso (RF-CAT-10). Cualquier otro caso es imposible.

## RF-CAT-08 Todo cambio de stock es un movimiento con motivo

Ola: 1

**La regla.** En un negocio que controla stock (RF-REG-02), todo cambio de stock
es un movimiento con su motivo. El stock nunca se escribe a mano. Si el negocio
enciende el stock después de vender sin él, cada prenda empieza con lo que se
cuenta, como un movimiento de stock inicial, y las ventas de antes no mueven
nada. Si lo apaga, los movimientos quedan guardados y vuelven a verse al
encenderlo. (Cambio del 10-dic-2026, decisión de la fundadora: antes, toda
tienda controlaba stock.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un ajuste por una prenda dañada, cuando se registra, entonces queda un
  movimiento con motivo, autor y fecha, y el saldo se recalcula.
- En ninguna pantalla existe un campo donde escribir el saldo de stock.
- Dado un negocio que vendió 20 polos sin controlar stock, cuando lo enciende y
  cuenta 12, entonces el polo empieza con 12 por un movimiento de stock inicial,
  y las 20 ventas de antes no lo mueven.
- Dado un negocio que no controla stock, entonces ninguna pantalla muestra
  stock ni pide ingresar mercadería.
- Dado un ajuste que propuso un vendedor, entonces lo aprueba otra persona
  (RF-NEG-05).

## RF-CAT-09 Ingreso de mercadería con costo

Ola: 1

**La regla.** Al ingresar mercadería se pide el costo: por unidad, o el total
del lote, que el sistema reparte. Un costo se puede completar o corregir
después, y queda registrado. El costo se pide solo si el negocio lleva costo y
ganancia, y el ingreso existe solo si controla stock (RF-REG-02). Si lleva
costo y ganancia sin controlar stock, el costo se anota en el producto y cada
venta congela el que está vigente (RF-REP-01). En la ola 1, ingresar
mercadería pide conexión (RF-VEN-10). (Cambio del 10-dic-2026, decisión de la
fundadora: antes, el costo se pedía siempre.) (Cambio del 5-dic-2026: antes, el caso del
reparto ponía la diezmilésima de más al final, 33.3333 + 33.3333 + 33.3334.
Ahora sigue la misma convención que `repartir` del núcleo: entre partes
iguales, el resto va a la primera.)

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un lote de 30 polos por S/ 450, cuando se ingresa el total, entonces cada
  polo queda con un costo de S/ 15.0000.
- Dado un lote de S/ 100 entre 3 prendas, entonces el reparto da 33.3334 +
  33.3333 + 33.3333, que suma exactamente 100 (RNF-INT-03).
- Dado un costo corregido, entonces queda registrado quién lo corrigió, cuándo y
  por qué. La ganancia por prenda usa el costo corregido y muestra el cambio.
- Dado un negocio que controla stock y no lleva costo y ganancia, cuando
  ingresa 30 polos, entonces el sistema no pide el costo.
- Dado un negocio que lleva costo y ganancia sin controlar stock, cuando anota
  en el polo un costo de S/ 15 y lo vende, entonces la venta congela S/ 15.

## RF-CAT-10 Vender lo que el sistema dice que no hay

Ola: 1 y 6

**La regla.** En un negocio que controla stock, si el sistema dice que no hay
stock pero la prenda está en la mano, la venta se registra y queda un aviso.
Elegir que esa venta pida autorización es de la ola 6 (RF-VEN-04). (Cambio del 10-dic-2026, decisión de la fundadora: antes, solo valía en toda tienda y la autorización era de la ola 1.)

**De fábrica.** La venta se registra con aviso. Desde la ola 6, el dueño
puede elegir «no permitir» en el panel de reglas (RF-REG-01), y entonces esa
venta pide autorización.

**Casos que cubre su prueba:**

- Dado el polo M negro con stock cero, cuando el vendedor lo vende porque lo
  tiene en la mano, entonces la venta se cierra y queda un aviso en «Por
  resolver».
- Dado que el dueño eligió «no permitir» en el panel de reglas (ola 6),
  entonces esa venta pide autorización.

## RF-CAT-11 Avisar lo que se está acabando

Ola: 1

**La regla.** En un negocio que controla stock, cuando el disponible de una
talla y color en una sede baja hasta el número que elige el dueño, la prenda
entra en «Se está acabando». La pantalla de quien vende lo muestra en su propia
tarjeta (RF-CAJ-06), con
una sola cifra: cuántas tallas y colores se están acabando en esa sede
(EX-21). Al tocarla se ve la lista, cada una con lo que queda. Solo avisa:
pedir y reponer es la reposición de la ola 3. (Cambio del 10-dic-2026, decisión de la fundadora: antes, valía en toda tienda
y la tarjeta era de la pantalla de la caja abierta.)

**De fábrica.** Avisa cuando quedan 2 o menos de una talla y color. El dueño
cambia el número o apaga el aviso en el panel de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado 3 polos M negros y el aviso en 2, cuando se vende uno, entonces el polo
  M negro entra en «Se está acabando», con 2, y la cifra de la tarjeta sube en
  uno.
- Dado que entra mercadería y vuelve a haber 6, entonces deja de aparecer
  (RF-CAT-09).
- Dado el polo M negro en cero, cuando se vende uno sin stock con su aviso
  (RF-CAT-10), entonces sigue en «Se está acabando» y dice que falta 1.
- Dado dos sedes de la misma empresa, entonces la caja de cada una ve solo lo
  que se está acabando en la suya (RF-CAT-02).
- Dado el aviso apagado, entonces la tarjeta no aparece.
- Dado el aviso encendido y ninguna talla y color en 2 o menos, entonces la
  tarjeta no aparece.
- Dado un negocio que no controla stock, entonces la tarjeta no aparece y el
  aviso no está en el panel de reglas.
