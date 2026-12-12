# Pruebas de la Persona A: la venta

La lista de pruebas de los tres módulos de la Persona A en la maqueta del plan
Básico sin RUC (`PLAN.md`, «El reparto»): Punto de venta, Historial de ventas y
Reportes. Cada sección va en el orden en que conviene escribir sus pruebas:
primero la prueba que falla, después lo mínimo para que pase.

## Cómo se lee

- Cada prueba empieza con el código del requerimiento que cumple y dos puntos,
  como se nombrará en su archivo. Debajo va el caso en la maqueta.
- **Propuesta** marca una prueba que no sale de un requerimiento: una regla de
  la experiencia (EX), una decisión del plan o el contrato. Se confirma o se
  cambia como toda «Propuesta» del plan.
- **La caja, en sus dos formas.** Un caso que depende de la caja tiene dos
  pruebas, primero la apagada, que es la más simple:
  - *Caja apagada*: la regla `llevar-caja` que rige está apagada y no hay turno
    abierto. Se vende de frente y la venta queda con `turno` null.
  - *Caja prendida*: como viene de fábrica. Si no hay una abierta, vender pide
    abrirla. *Caja abierta* es, además, un turno `abierta` con S/ 100.00 de
    fondo desde las 8:00 de hoy; la venta queda con ese `turno`.
- **El reloj.** Cada prueba fija `C.ahora()` en el jueves 10-dic-2026 a las
  10:00, hora del Perú. El jueves pasado es el 3-dic, y la semana empieza el
  lunes 7-dic (el lunes es el dato del país en `datos.js`).
- **Los datos.** Los 60 días de ejemplo salen de una semilla fija, pero cada
  prueba parte de colecciones vacías y guarda solo lo que dice su caso: así lo
  esperado se lee en la prueba y no cambia si cambia la semilla. Las que dicen
  «con los 60 días de ejemplo» usan esos. Lo que guarda la prueba no es
  escritura de un módulo y no cuenta para `D.duenos`. Si `pruebas/ayudas.js` no
  trae cómo guardarlo, se pide al contrato.
- **Los montos.** En pantalla, como los escribe `C.soles` («S/ 1,284.50»); en
  las colecciones, en céntimos enteros (`128450`).
- **Los medios de cobro** son los de fábrica en `medios`: efectivo, que cae en
  la caja y no se apaga, y Yape y Plin, que caen en la cuenta del dueño, en ese
  orden. Algunas pruebas suman «Tarjeta», que cae en la cuenta, como lo haría
  el dueño en Ajustes. Lo que cae en la caja y el vuelto se preguntan por
  `caeEn`, nunca por el nombre del medio.
- La Bodega Mery tiene una sola persona, Mery, la dueña: todo `por` es suyo.
- De RF-CAJ-07, A prueba vender, anular y reportar con la caja apagada; no
  dejar apagarla con una abierta, sacar la Caja del menú y el gasto sin turno
  los prueba B. De RF-CAJ-01, A prueba cobrar, mostrar y reportar con los
  medios del dueño; configurarlos en Ajustes y que el efectivo no se apague los
  prueba B.

Productos de ejemplo:

| Producto | Precio | Costo | Categoría | Código |
|---|---|---|---|---|
| Arroz 1 kg | S/ 4.80 | S/ 3.90 | Abarrotes | 2000000000011 |
| Azúcar rubia 1 kg | S/ 3.80 | S/ 3.10 | Abarrotes | — |
| Aceite vegetal 1 L | S/ 10.50 | S/ 8.70 | Abarrotes | 2000000000028 |
| Huevo | S/ 0.60 | S/ 0.45 | Abarrotes | — |
| Leche evaporada 400 g | S/ 4.20 | S/ 3.50 | Lácteos | 2000000000035 |
| Leche fresca 1 L | S/ 5.50 | sin costo | Lácteos | — |
| Gaseosa 500 ml | S/ 2.50 | S/ 1.70 | Bebidas | 2000000000042 |
| Agua sin gas 625 ml | S/ 1.50 | S/ 0.90 | Bebidas | — |
| Pan francés | S/ 0.30 | S/ 0.18 | Panadería | — |
| Balón de gas 10 kg | S/ 60.00 | S/ 52.00 | Gas | 2000000000059 |

## pruebas/pdv.prueba.js

Pantalla `#vender`. Escribe solo en `ventas`. Cada título es el nombre de su
prueba tal como está en el archivo, en la forma que acepta `correr.mjs`: el
código y dos puntos, o «Propuesta:» con la regla de la experiencia entre
paréntesis al final.

1. Propuesta: el Punto de venta abre sin errores en la consola, con la caja apagada y con la caja abierta

   Con la caja apagada y con la caja abierta: se abre `#vender`, se busca
   «arro», se toca un producto y se descarta. La consola no tiene errores.

2. RF-VEN-01: tocar un producto lo agrega a la venta con su precio de hoy

   «Arroz 1 kg» pasa de S/ 4.80 a S/ 5.00 en `productos` antes de abrir. Se
   toca: la venta muestra 1 × S/ 5.00 y el total dice S/ 5.00.

3. RF-VEN-01: tocar otra vez el mismo producto suma su cantidad

   Dos toques en «Gaseosa 500 ml»: una sola línea, 2 × S/ 2.50, total S/ 5.00.
   Con 6 en «Cuántos lleva», S/ 15.00; seis toques en «−» quitan la línea y
   dejan la venta vacía. (Pedido de la persona del 11-dic-2026: el paso
   «− n +» del ERP. Hasta ese día se quitaba con una «×» aparte.)

4. RF-CAT-04: el producto se encuentra por parte del nombre, sin tildes ni mayúsculas

   «arro» muestra «Arroz 1 kg»; «AZUCAR», «Azúcar rubia 1 kg»; «lech eva», solo
   «Leche evaporada 400 g». Tocar un resultado lo agrega a la venta.

5. RF-CAT-04: con 5,000 productos, la búsqueda responde en menos de 100 ms

   La prueba guarda 5,000 productos y escribe «arro»: la lista cambia en menos
   de 100 ms (RNF-REN-02), medidos en la computadora de la prueba.

6. RF-CAT-04: el código de barras agrega su producto exacto

   Se escribe 2000000000028 y Enter, tan rápido como un lector USB: entra una
   vez «Aceite vegetal 1 L» a S/ 10.50, sin otro toque.

7. RF-CAT-04: un código que no existe lo dice y no agrega nada

   2000000009999 y Enter: el aviso dice que no hay un producto con ese código y
   ofrece buscarlo por nombre o crearlo (EX-04). La venta no cambia.

8. RF-CAT-04: un producto desactivado o eliminado ya no se encuentra

   «Agua sin gas 625 ml» pasa a `inactivo` y «Gaseosa 500 ml» a `eliminado`: no
   salen en la lista, ni por nombre ni por su código.

9. RF-CAJ-07: con la caja apagada, cobrar guarda la venta sin abrir nada y sin turno

   «Gaseosa 500 ml», «Cobrar», efectivo justo: una fila nueva en `ventas` con
   `turno` null, su `numero`, su `fecha`, la línea, `total` `250`, el cobro en
   efectivo, `vuelto` `0`, `por` Mery y `estado` `activo`.

10. Propuesta: el Punto de venta solo escribe en ventas

    Se comparan las ocho colecciones antes y después de la venta de la prueba
    9: solo cambió `ventas`, con una fila más.

11. RF-VEN-01: con la caja abierta, la venta cobrada queda en su turno

    Se cobra «Arroz 1 kg» en efectivo: la venta lleva el `turno` abierto, sale
    en `C.ventasDelTurno` y lo esperado pasa de S/ 100.00 a S/ 104.80.

12. RF-CAJ-07: con la caja apagada, el Punto de venta no nombra la caja

    Ni al entrar, ni al cobrar, ni después: nada dice abrir la caja, cerrarla,
    fondo ni turno.

13. RF-CAJ-07: con la caja prendida y sin caja abierta, vender pide abrirla primero

    Al entrar a `#vender`, antes de armar la venta, dice que hay que abrir la
    caja y ofrece abrirla. Abierta con S/ 100.00, vuelve a vender y la venta
    lleva ese turno.

14. RF-CAJ-07: al prender la caja, la venta siguiente pide abrirla y las de antes siguen sin turno

    Apagada, se hacen dos ventas. Se prende: `#vender` pide abrir la caja;
    abierta, la tercera lleva turno y las dos primeras siguen con `turno` null.

15. RF-VEN-05: con la caja apagada, S/ 50 en efectivo y S/ 70 por Yape cobran la venta sin turno

    Dos «Balón de gas 10 kg» (S/ 120.00): la venta queda cobrada, con `cobros`
    efectivo `5000` y Yape `7000`, `turno` null, y ningún turno cambia.

16. RF-VEN-05: con la caja abierta, S/ 50 en efectivo y S/ 70 por Yape cobran la venta y solo el efectivo entra a la caja

    La misma venta, con su turno: lo esperado sube S/ 50.00, de S/ 100.00 a
    S/ 150.00. Los S/ 70.00 por Yape caen en la cuenta (RF-CAJ-01).

17. RF-VEN-05: con la caja apagada, S/ 200 en efectivo para S/ 120 dan S/ 80 de vuelto

    La pantalla dice el vuelto, S/ 80.00. La venta guarda `recibido` `20000`,
    `vuelto` `8000`, un cobro en efectivo de `12000` y `turno` null.

18. RF-VEN-05: con la caja abierta, S/ 200 en efectivo para S/ 120 dan S/ 80 de vuelto y a la caja entran S/ 120

    Lo mismo, con su turno: lo esperado sube S/ 120.00, no S/ 200.00.

19. RF-VEN-05: si los medios suman menos que el total, la venta no se cierra

    S/ 50 en efectivo y S/ 50 por Yape para S/ 120.00: dice que faltan
    S/ 20.00, no deja terminar de cobrar y `ventas` no cambia.

20. RF-VEN-05: al cobrar salen solo los medios prendidos, en el orden del dueño

    De fábrica salen efectivo, Yape y Plin, en ese orden. Con Plin `inactivo`,
    Plin no sale; con Yape primero en `orden`, Yape sale primero.

21. RF-VEN-05: con la caja apagada, un medio que agrega el dueño sale al cobrar y la venta lo guarda sin turno

    La prueba guarda «Tarjeta», que cae en la cuenta, primera en el orden: sale
    primera, y dos aceites (S/ 21.00) con ella dejan Tarjeta `2100` y `turno` null.

22. RF-CAJ-01: con la caja abierta, lo cobrado con un medio que cae en la cuenta no suma a lo esperado

    Los mismos S/ 21.00 con «Tarjeta», en la caja abierta: la venta lleva el
    turno y lo esperado sigue en S/ 100.00.

23. RF-VEN-05: con Yape y Plin apagados, se cobra en efectivo sin elegir el medio

    Solo queda el efectivo: al cobrar no sale ninguna lista ni botón de medios,
    y la venta guarda su cobro en efectivo.

24. Propuesta: lo recibido se acepta en cualquier formato (EX-13)

    «200», «200,00», «200.00» y «S/ 200» dan `recibido` `20000` y el mismo
    vuelto.

25. RF-CAJ-01: el vuelto se da solo en los medios que caen en la caja

    Por Yape se escribe S/ 130.00 para S/ 120.00: no deja cobrar más de lo que
    falta. Con el efectivo renombrado «Contado», sigue dando vuelto (`caeEn`).

26. RF-VEN-01: con la caja apagada, descartar una venta armada no guarda nada

    Se arman tres productos y se descarta: `ventas` no cambia y se ofrece
    deshacer (EX-11), que devuelve los tres.

27. RF-VEN-01: con la caja abierta, descartar una venta armada no toca la caja

    Lo mismo con la caja abierta: `ventas` no cambia y lo esperado sigue en
    S/ 100.00.

28. RF-VEN-01: un doble toque al cobrar guarda una sola venta

    Se toca dos veces seguidas el botón que termina el cobro: hay una sola fila
    nueva en `ventas`, con un solo número. Repetir no hace daño.

29. RF-VEN-01: si guardar falla, no queda nada y la venta armada sigue en pantalla

    La prueba hace fallar `C.guardar` una vez: `ventas` no cambia, la venta
    sigue armada y el cobro dice qué pasó y qué hacer, junto al botón y sin
    taparlo (RNF-INT-01, EX-04): «toque «Confirmar cobro» otra vez», el
    nombre del botón que se tiene delante. Al repetir, se guarda una sola
    venta. (La revisión independiente del 11-dic-2026, B1: hasta ese día
    pedía «toque «Cobrar» otra vez», un botón que no está en el cobro.)

30. RF-REP-01: cada línea guarda el nombre, el precio y el costo del producto al vender

    Se venden «Arroz 1 kg» y «Leche fresca 1 L»: `costo` `390` y null. Después
    el arroz pasa a S/ 5.00 con costo S/ 4.10: la línea sigue en S/ 4.80 y `390`.

31. RF-VEN-08: una venta cobrada no se vuelve a abrir desde el Punto de venta

    Tras cobrar, `#vender` queda con una venta vacía, y nada reabre la cobrada
    para cambiar productos, precios ni medios. Lo cobrado lleva un solo botón,
    «Nueva venta», que empieza otra. (Pedido de la persona del 11-dic-2026, la
    venta cobrada como la del ERP: hasta ese día no llevaba ninguno.)

32. RF-TRI-03: al cobrar no aparece ningún botón para imprimir, compartir ni enviar

    Antes, durante y después de cobrar, ningún botón ni enlace dice imprimir,
    compartir, enviar, ticket ni comprobante; nada llama a `window.print` ni a
    `navigator.share`. Desde la revisión independiente del 11-dic-2026 (B7)
    mira también el `aria-label`, el `title` y el `aria-labelledby` de cada
    botón, enlace o rol de botón, porque uno de solo ícono no tiene texto; y
    primero comprueba que encontraría uno con `aria-label` «Compartir» puesto a
    propósito.

33. Propuesta: con la caja apagada, una venta simple toma 3 toques (EX-09)

    Con los medios de fábrica: «Gaseosa 500 ml», «Cobrar» y confirmar con
    efectivo justo. La venta queda guardada; cada toque responde en 200 ms o
    menos (EX-20).

34. Propuesta: con la caja abierta, una venta simple toma 3 toques (EX-09)

    Los mismos 3 toques; la venta queda en el turno. Abrir la caja no es parte
    de la venta simple: lo prueba la 13.

35. Propuesta: sin productos, el Punto de venta enseña a crear el primero (EX-14)

    Con `productos` vacía, `#vender` dice para qué sirve y su botón lleva a
    `#productos`.

36. Propuesta: el Punto de venta no habla de stock

    En todo lo que recorren estas pruebas, ningún texto dice stock, inventario,
    existencias, agotado ni cuántas unidades quedan (decisión 2).

37. Propuesta: pdv.js no pregunta por el régimen, el plan ni el nombre de un medio

    Se lee el archivo: no nombra ningún régimen, plan ni medio. Pregunta con
    `C.tiene(...)`, `C.regla('llevar-caja')`, `C.medios()` y `caeEn`.

38. Propuesta: si la caja se cierra con una venta armada, la venta sigue intacta hasta abrir otra y cobrarla

    Con la caja abierta se arman dos productos y la Caja se cierra contando
    S/ 100.00. `#vender` pide abrir la caja y dice que la venta sigue armada;
    `ventas` no cambia. Abierta otra, la venta tiene sus dos líneas y cae en la
    caja nueva. `pdv.js` no escribe `turnos`: abrir y cerrar los hace la Caja.

39. Propuesta: «Lo que más vende» va primero, y después las categorías que tienen productos

    Con ventas de 1, 2 y 45 días atrás: la primera ficha es «Lo que más vende»,
    con lo de los últimos 30 días de más a menos; después, las categorías de
    fábrica que tienen productos, en su orden.

40. Propuesta: al cobrar en efectivo propone lo justo y los montos redondos de los billetes del país

    Lo justo y los tres billetes o monedas de `D.paises.PE.billetes` que lo
    cubren solos, de menor a mayor: para S/ 6.30, S/ 6.30, S/ 10.00, S/ 20.00 y
    S/ 50.00 (hasta el 10-dic daba S/ 7.00: la revisión independiente pidió
    los billetes siguientes); para S/ 2.80, S/ 2.80, S/ 5.00, S/ 10.00 y
    S/ 20.00; para S/ 0.30, S/ 0.30, S/ 0.50, S/ 1.00 y S/ 2.00. Si los
    billetes solos no llegan a tres, lo que se junta con dos o tres billetes
    iguales: para S/ 120.00, S/ 120.00, S/ 150.00 y S/ 200.00; para S/ 300.00,
    S/ 300.00 y S/ 400.00. Con S/ 10.00, el vuelto es S/ 3.70. Si los billetes
    del país cambian (S/ 100, 20, 10 y 5), los montos cambian: S/ 6.30,
    S/ 10.00, S/ 20.00 y S/ 100.00.

41. Propuesta: los medios son píldoras de 48 con radios nativos, y con más de seis se eligen de una lista (EX-08)

    De fábrica, tres píldoras de 48 de alto; elegir Yape cobra por Yape sin
    preguntar con cuánto pagan. Con siete medios prendidos ya no son pocas
    opciones (EX-08) y sale una lista con los siete.

42. Propuesta: un solo botón lleno, ninguna cifra más grande que el título y nada de solo borde ni fondo detrás de una palabra

    Con la venta armada, en el cobro y ya cobrada: un solo botón ámbar a la
    vista, ninguna cifra más grande que el título de la pantalla, ningún botón
    de solo borde y ninguna palabra sobre un fondo de color. El botón del
    cobro dice «Confirmar cobro de S/ 60.00» y el título, «Cobrar»: el total no
    se repite. Cobrada, el único botón lleno es «Nueva venta». (Pedido de la
    persona del 11-dic-2026, el cobro como el del ERP: hasta ese día el botón
    decía «Cobrar», el total iba en el título y lo cobrado no llevaba botón.)

43. Propuesta: en el celular, la barra de abajo con «La venta» y «Cobrar» con el total queda sobre el menú, también con la venta vacía (EX-09)

    A 375 de ancho, sin productos en la venta la barra ya está sobre el menú,
    con «La venta (0)» y «Cobrar S/ 0.00», que no se pueden tocar. Con uno, la
    barra se ve sobre el menú de abajo, arriba y al final de la lista, con el
    total y «La venta (1)»; la tarjeta de la venta no se ve, y queda un solo
    botón lleno. Cobrada, lo cobrado toma el lugar de la barra. En la
    computadora no hay barra. Desde el 10-dic la venta ya no va arriba de la
    lista en el celular: para que la página siga siendo más larga que dos
    pantallas, la prueba suma veinte bebidas y muestra Bebidas. (Pedido de la
    persona del 11-dic-2026, el Punto de venta como el del ERP: hasta ese día,
    sin productos no había barra, y aparecer con el primer toque, encima de lo
    que se tocaba, era el problema abierto.)

44. Propuesta: el lector, Enter y Enter: con el buscador vacío, Enter abre el cobro con el cursor en «¿Con cuánto le pagan?», que muestra lo justo, y Enter lo confirma con lo que se ve

    2000000000042 y Enter agrega la gaseosa; Enter con el buscador vacío abre
    el cobro con el cursor en lo recibido, a la vista y con «S/ 2.50», y otro
    Enter lo confirma, sin tocar la pantalla: la venta guarda S/ 2.50
    recibidos y ningún vuelto. (La revisión independiente del 11-dic-2026, A1:
    hasta ese día el cobro abría con el foco en el medio de pago, y la prueba
    pedía solo que el tercer Enter cobrara.)

45. Propuesta: con los datos de ejemplo se vende, y en el celular nada se sale de la pantalla

    Con los 60 días de ejemplo: dos productos, el cobro con uno y dos medios, y
    la venta queda con el número que sigue al último. A 375 de ancho nada se
    sale a los costados y se cobra desde la barra de abajo. Con `--capturas`,
    guarda cada paso en computadora y celular, claro y oscuro.

46. RF-VEN-05: en el celular, S/ 200 en efectivo para S/ 120 dejan a la vista, sin desplazar, el vuelto de S/ 80 como la cifra grande

    A 375 de ancho, con dos balones, la lista bajada hasta el final y el cobro
    desde la barra de abajo: tocar S/ 200.00 y «Cobrar» deja lo cobrado entero
    a la vista, sobre el menú, sin desplazar. Su única cifra es «Entregue»,
    S/ 80.00, más grande que el título y los montos de la tarjeta y nunca más
    grande que el título de la pantalla. A 1280, lo mismo en la tarjeta de la
    venta. Tocar el producto siguiente lo quita. (Pedido de la persona del
    11-dic-2026: «Entregue S/ 80.00 de vuelto», como en el ERP. Hasta ese día
    la etiqueta era «Vuelto».)

47. Propuesta: la venta cobrada muestra una sola cifra, el vuelto o lo cobrado, y lo demás en un desglose (EX-21)

    En efectivo: la cifra «Entregue» y un desglose con «Total» y «Recibido».
    Con S/ 50 en efectivo y S/ 70 por Yape, pagados con S/ 100: «Entregue»
    S/ 50.00 y el desglose «Total», «Yape» y «Recibido en efectivo». Por Yape:
    una sola cifra, «Cobrado», con «Con Yape» y ningún otro monto. (La etiqueta
    del vuelto es «Entregue» desde el 11-dic-2026, pedido de la persona; hasta
    ese día, «Vuelto».)

48. Propuesta: los productos van en cuadros, dos por hilera en el celular, sin «La venta» vacía y con las categorías en una sola fila que se desliza

    A 375 de ancho: la tarjeta de la venta vacía no se ve, las categorías van
    en un solo renglón que se desliza de lado, los productos van de dos en dos,
    la primera hilera se ve entera sobre la barra de abajo y la segunda asoma
    (cuatro a la vista), y nada sale de la pantalla. «Gas», la última, se
    alcanza, se elige y sigue a la vista en su fila; elegida con el teclado, el
    foco queda en ella. A 1280 la venta vacía se ve a la derecha de los
    productos, la rejilla tiene tres columnas o más y las categorías siguen en
    un renglón. (Pedido de la persona del 11-dic-2026: los productos en
    cuadros, como en el ERP. Hasta ese día iban en filas y se pedían cinco
    enteros a la vista; un cuadro es más alto que una fila, y ahora se pide lo
    que muestra el ERP: una hilera entera y la siguiente asomando.)

49. Propuesta: en el celular, tocar un producto no mueve la lista, y la venta se ve, se cambia y se cobra desde «Ver la venta» (EX-09)

    A 375 de ancho, tocar dos productos no corre el de abajo y la barra dice
    S/ 12.00. «Ver la venta» muestra la venta sola, con su total y un solo
    botón lleno; el total y «Cobrar» se ven sin desplazar, pegados sobre el
    menú (de la revisión independiente del 11-dic-2026: quedaban debajo del
    menú). Pasar a la computadora y volver no la cierra. Tres aguas
    dan S/ 15.00; «Seguir agregando» vuelve a la lista con el total nuevo.
    Quitar todo con «−» cierra la venta y vuelve la lista con la barra de abajo en
    cero, «Cobrar S/ 0.00» (hasta el 11-dic-2026 la barra se iba: pedido de la
    persona, como en el ERP). Cobrar desde la venta deja la lista y lo cobrado
    a la vista.

50. RF-VEN-05: con dos medios, cada pago elige su medio en píldoras de 48 y un medio no se repite (EX-08)

    Con «Otro medio», cada pago tiene sus píldoras de 48 de alto, su grupo de
    radios con nombre y ninguna lista: el primero ofrece Efectivo y Plin, el
    segundo Yape y Plin. Si el segundo pasa a Plin, el primero ofrece Yape. Con
    S/ 50 en el primero, el segundo toma S/ 70.00, y la venta guarda efectivo
    5000 y Plin 7000.

51. Propuesta: cada línea lleva el paso «− n +» del ERP: los tres miden 48 por 48, van en un renglón y dicen de qué producto son, en la computadora y en el celular (EX-18)

    Con un pan y un agua en la venta, a 1280 y en «Ver la venta» a 375: cada
    línea tiene tres botones, «−», el número y «+», de 48 por 48, en un mismo
    renglón, y el nombre de cada uno para el lector dice el producto. (Pedido
    de la persona del 11-dic-2026: «Te pedi hagas el diseño como la maqueta»
    del ERP. Hasta ese día la línea llevaba el número en un círculo y una «×»
    para quitar, y esta prueba medía esos dos.)

51b. Propuesta: en el paso, «+» suma uno y «−» resta uno; en 1, «−» quita la línea sin preguntar y «Deshacer» la devuelve donde estaba (EX-11)

    Pan, gaseosa y agua. Dos «+» en la gaseosa: 3 × S/ 2.50, y el aviso dice
    «Gaseosa 500 ml, 3 en la venta. Total S/ 9.30». «−» deja dos y se llama
    «Quitar uno de Gaseosa 500 ml»; otro «−» deja una y pasa a llamarse
    «Quitar Gaseosa 500 ml de la venta», con la «×». El tercero quita la línea
    sin abrir nada, el aviso dice «Quitó Gaseosa 500 ml. Total S/ 1.80» y se
    ve «Quitó Gaseosa 500 ml.» con «Deshacer», que la devuelve entre el pan y
    el agua, con el total en S/ 4.30 y su cuadro con «1 en la venta». Es la
    única forma de quitar una línea. A 375, con la caja apagada y con la caja
    abierta, el aviso con «Deshacer» no estorba: «Cobrar» y «La venta» se ven
    enteros, y el dedo que cae en el centro de «Seguir agregando» o de un botón
    del paso lo alcanza, en «Ver la venta» con seis productos y de vuelta en la
    lista. (De la corrida del 11-dic-2026: abajo, como en las otras pantallas,
    tapaba la barra.)

51c. Propuesta: como en el ERP, el cobro es un panel al costado en la computadora y una hoja que sube desde abajo en el celular, con «Confirmar cobro de S/ X» y «Pagar con dos medios» como enlace al final

    Dos balones de gas. A 1280, el cobro ocupa la derecha de arriba abajo y no
    más de la mitad del ancho; el botón dice «Confirmar cobro de S/ 120.00», el
    título «Cobrar», hay un solo botón lleno y se ve sin desplazar. Lo último
    del cobro es «Pagar con dos medios», un enlace angosto y no un botón; con
    dos medios, lo último es «Pagar con un solo medio». A 375, el cobro es una
    hoja a todo el ancho, pegada abajo y sin llegar arriba, con el mismo botón
    a la vista y el mismo enlace al final.

51d. Propuesta: el cobro se recorre con el teclado: Tab y Mayús+Tab no salen del panel, y Escape lo cierra y devuelve el foco al buscador (EX-18)

    Con el cobro abierto, 24 Tab y 24 Mayús+Tab dejan siempre el foco dentro
    del cobro y pasan por «Cerrar» y por el botón de confirmar; con dos medios,
    tampoco sale. Escape lo cierra, el foco vuelve al buscador y la venta sigue
    armada.

51e. RF-VEN-05: cobrada con vuelto, la venta dice «Entregue S/ 80.00 de vuelto» con el vuelto en grande, y «Nueva venta», el botón principal, también responde a Enter

    Dos balones pagados con S/ 200: «Venta N.º 1 cobrada», «Entregue S/ 80.00
    de vuelto» con la cifra más grande que su etiqueta, su nota y el título, y
    «Nueva venta», ámbar. El cursor queda en el buscador; Enter quita lo
    cobrado, vuelve «Toque un producto o escanee su código» y no cobra nada
    más. «Nueva venta» con el ratón hace lo mismo. A 375, una gaseosa pagada
    con S/ 10: «Entregue S/ 7.50 de vuelto», y «Nueva venta» devuelve la barra
    de abajo. (Pedido de la persona del 11-dic-2026, como en el ERP.)

51f. Propuesta: en el celular, la venta cobrada tapa solo lo necesario: su título, el vuelto y «Nueva venta»; el desglose queda para la computadora

    A 375, dos balones pagados con S/ 200: lo cobrado mide 190 px o menos (hasta
    el 11-dic-2026 tapaba unos 290, pedido de la persona), muestra su título, el
    vuelto y «Nueva venta», no el desglose, y se ve entero sobre el menú. Por
    Yape, también mide 190 o menos.

51g. Propuesta: en el celular, el encabezado es compacto, como en el ERP: el estado de la caja sigue a la vista y caben dos hileras enteras de cuadros sobre la barra, a 375 por 812

    A 375 por 812, con la caja abierta y con la caja apagada: cuatro cuadros o
    más se ven enteros entre el comienzo de la pantalla y la barra de abajo; con
    la caja abierta su estado se ve, y con la apagada no se nombra; el título
    «Punto de venta» sigue para el lector de pantalla (el menú de abajo ya lo
    dice a la vista). Con dos productos en la venta, igual. (Pedido de la
    persona del 11-dic-2026: el título y el estado de la caja ocupaban unos
    150 px y se veía una sola hilera entera.)

51h. Propuesta: el paso, el cobro y la venta cobrada no traen nada que el Básico no tenga: ni boleta ni factura, ni cliente, ni «En espera» ni «Separar», ni stock ni vendedor

    A 1280 y a 375, con la venta armada, en el cobro con uno y dos medios y ya
    cobrada, la pantalla no dice «boleta», «factura», «cliente», «en espera»,
    «separar», «vendedor» ni las palabras del stock.

52. Propuesta: la venta cobrada se llama «Venta N.º», como en el Historial (EX-22)

    Cobrada la primera venta, dice «Venta N.º 1 cobrada».

53. Propuesta: color como en el ERP: categorías neutras, cada medio con su ícono y el vuelto destacado, con contraste AA en claro y en oscuro (EX-18)

    El pedido del 10-dic de más color, con los tokens. En claro y en oscuro,
    ya quieta la transición del tema: cada producto lleva el ícono de su
    categoría en su cuadro, `.pdv-producto__cuadro`, sin texto ni nombre
    propio, de fondo distinto del de su tarjeta, nunca en el ámbar del botón
    principal ni en el rojo de lo anulado, y con el ícono a 3 a 1 o más de su
    fondo; las categorías sueltas van neutras, como en el ERP: en `--card`,
    con la letra en `--foreground` y el borde a 3 a 1 o más; la elegida, en
    `--foreground`; las dos con texto de 4.5 a 1 o más. (Hasta el 11-dic-2026
    el ícono iba en un `.icono-mosaico` chico al lado del nombre: la persona
    pidió los productos en cuadros, como en el ERP. Ese mismo día aprobó un
    tinte por categoría en los cuadros, «Los dos», y las categorías sueltas
    dejaron el `--secondary` azul por el blanco: con los cuadros a color, la
    pantalla se llenaba de azul.) Cada píldora de medio lleva su ícono,
    en el cobro y en cada pago. En el cobro y en la venta cobrada, el vuelto va
    en su panel `.pdv-vuelto`, con su ícono en mosaico, fondo distinto del de
    la tarjeta y texto de 4.5 a 1 o más; «Recibido» lleva el ícono de su medio.
    Por Yape, «Con Yape» lleva el suyo.

54. Propuesta: en el celular, el nombre largo de un producto baja de renglón sin cortarse, y tocarlo no mueve la lista (EX-09)

    De la revisión final del 10-dic: a 375, «Pan de yema por unid…» se cortaba
    con «…». Con dos nombres largos y uno sin categoría sumados a los de
    siempre, todos a la vista, ninguno se corta, ni a lo ancho ni a lo alto. Los
    largos van en dos renglones o más, y el que cabe en uno sigue en uno: se
    mide con la letra que cargó, así la prueba no depende de la red. Desde el
    11-dic-2026 (los productos en cuadros, como en el ERP) el nombre va solo en
    su renglón, sobre el precio, con todo el ancho del cuadro; hasta ese día
    compartía el renglón con el precio y debajo iban la categoría y «2 en la
    venta». Tocar cada producto, también el que no tiene categoría, y llevar 12
    de uno largo y del agua, no mueve ningún cuadro ni cambia su alto: cuántos
    lleva va sobre el ícono y no le quita lugar al nombre. En «Ver la venta» y
    a 1280, el nombre tampoco se corta. En la venta, «Agua sin gas 625 ml» va
    en un renglón: el importe va debajo del nombre, como en el ERP, y no le
    quita ancho (de la revisión independiente del 11-dic-2026: hasta
    «Gaseosa 500 ml» bajaba de renglón).

55. Propuesta: el campo con error lleva su borde de error (aria-invalid) y lo pierde cuando el error se va (EX-04)

    Pedido de la base del 10-dic. En «Cuántos lleva», con 0 y «Listo», el
    campo queda con `aria-invalid="true"` y el borde del color de
    `.campo__error`; al escribir 2, el campo y el error se limpian. En el
    cobro, con S/ 100 recibidos para S/ 120, se marca solo lo recibido; con
    S/ 200, nada. Con dos medios de S/ 50, los dos montos; cuando suman el
    total, ninguno. Con un monto que no se entiende, solo ese; corregido,
    ninguno, y deja cobrar.

56. Propuesta: con el teclado, Enter dos veces sobre el mismo producto lo deja en 2, y el foco y la fila siguen ahí (EX-09)

    De la revisión del 10-dic: cada toque rehacía la lista y el foco se perdía.
    Con el foco en la gaseosa, Enter y Enter la dejan en 2 × S/ 2.50; el foco
    sigue en la misma fila, que dice «2 en la venta» y lo dice también en su
    nombre para el lector de pantalla. Con la barra espaciadora, 3.

57. Propuesta: en la computadora, el lector escribe en el buscador, agrega y sigue escribiendo, también después de tocar un producto con el ratón

    Dos códigos tecla por tecla, cada uno con su Enter, agregan dos productos y
    el cursor sigue en el buscador, vacío. Tocar el pan con el ratón no le
    quita el cursor: el código siguiente agrega el balón de gas. Con «leche»
    escrito y el cursor después de «le», tocar la leche fresca la agrega y deja
    el cursor en el mismo lugar.

58. Propuesta: la lista de productos no se relee entera: no lleva aria-live, y un aviso aparte dice lo agregado y el total (EX-18)

    La lista no lleva `aria-live`. Hay un aviso aparte con
    `aria-live="polite"`, que el lector de pantalla lee y que no se ve. Dos
    gaseosas dicen «Gaseosa 500 ml, 2 en la venta. Total S/ 5.00»; con 6 en
    «Cuántos lleva», «6 en la venta. Total S/ 15.00»; con un agua, «−» en la
    gaseosa dice «Gaseosa 500 ml, 5 en la venta. Total S/ 14.00», y cinco «−»
    más la quitan y dicen «Quitó Gaseosa 500 ml. Total S/ 1.50» (el paso del
    ERP desde el 11-dic-2026, pedido de la persona; hasta ese día se quitaba
    con una «×» aparte). Descartada, y devuelta con
    «Deshacer», el aviso queda vacío: no repite lo de antes. En «Ver la venta» a
    375, cambiar la cantidad del agua también lo dice; cobrada, queda vacío.

59. Propuesta: en el celular, la lista deja lugar a la barra de abajo: lo que está bajo el dedo no se mueve al aparecer, y el final de la lista se ve entero (EX-09)

    De la revisión del 10-dic: la barra tapaba unos 75 px del final de la lista
    al aparecer, y un segundo toque rápido caía en «Ver la venta». Desde el
    11-dic-2026 (pedido de la persona, como en el ERP) la barra está desde el
    principio: a 375, al final de la lista, el último producto se ve entero
    sobre ella antes de tocarlo; el primer toque lo deja donde estaba, entero
    sobre la barra, y el segundo toque en el mismo punto suma otro. Cobrada la venta, tocar el último producto cambia lo cobrado por la
    barra sin mover la lista. Dos ventas más, cobradas y empezadas igual,
    tampoco la mueven, y el lugar entre la lista y la barra no crece de una
    venta a otra.

60. Propuesta: «Le faltan» se ve sin desplazar, junto a lo recibido, a 375 y a 1280 (EX-04)

    De la revisión del 10-dic: a 375, «Le faltan S/ 20.00» quedaba debajo del
    vuelto, fuera de la vista. Con dos balones de gas y S/ 100 recibidos, el
    aviso va en el mismo campo que lo recibido, debajo de él, a la vista sin
    desplazar el cobro, y es la descripción del campo para el lector de
    pantalla. Con S/ 200 se va.

61. Propuesta: quitar o cambiar cuántos lleva no pierde el foco: con el ratón, el lector sigue en el buscador; con el teclado, el foco queda en la venta (EX-09)

    De la revisión independiente del 10-dic: la tarjeta de la venta también se
    rehace en cada cambio. A 1280, con tres códigos leídos, quitar la gaseosa
    con «−» y el ratón, cambiar a 3 los arroces con el ratón y descartar la
    venta con el ratón dejan el cursor en el buscador, y la lectura siguiente
    entra. Con el teclado, cambiar a 4 las aguas deja el foco en cuántos lleva
    del agua; «−» deja tres y el foco en «−» del agua; tres «−» más quitan el
    agua y lo pasan a «−» del pan, la línea siguiente; quitar el pan, que era
    la última, a la gaseosa; quitar la gaseosa, al buscador; y «+» deja el foco
    en «+». (El paso del ERP desde el 11-dic-2026, pedido de la persona; hasta
    ese día se quitaba con una «×» aparte, y el foco pasaba a ella.)

62. Propuesta: al cobrar o vaciar la venta desde «Ver la venta», la lista vuelve donde estaba; en la computadora, lo cobrado se ve sin desplazar y sin espacio de más (EX-09)

    De la revisión independiente del 10-dic. A 375, con seis productos y la
    lista un poco más abajo, al abrir «Ver la venta» el total y «Cobrar» se ven
    arriba de la venta y también al final (revisión independiente del
    11-dic-2026: quedaban debajo del menú). Cobrar desde el final vuelve a
    la lista donde estaba, sin espacio de más, con lo cobrado a la vista.
    Quitar con «−» desde «Ver la venta» la única línea también vuelve a la
    lista donde estaba. A 1280, con los diez productos en la venta y la categoría Gas, que
    es corta, cobrar desde abajo con S/ 100.00 deja a la vista el título de lo
    cobrado y el vuelto, y junto a la lista no queda espacio de más. (Hasta el
    11-dic-2026 cobraba lo justo y miraba un vuelto de S/ 0.00; desde ese día,
    pedido de la persona, lo justo dice «Cobrado», como el ERP dice «Cobró», y
    no lleva panel de vuelto.)

63. Propuesta: después de pasar por el Punto de venta, apretar con el ratón una categoría de «Registrar gasto» funciona como en cualquier pantalla

    De la revisión independiente del 10-dic: los oyentes del Punto de venta
    quedan en `.contenido`, que comparten todas las pantallas. Abierto
    `#vender` y después `#gastos/nuevo`, apretar con el ratón una categoría de
    gasto no se cancela.

Las cuatro que siguen son del pedido de la persona del 11-dic-2026: el Punto
de venta como el de la maqueta del ERP. Del ERP se toma el diseño; no se toma
lo que el Básico no tiene (Boleta o Factura, el cliente, «En espera», «Separar»,
el stock ni quién vende).

64. Propuesta: como en el ERP, cada producto es un cuadro con el ícono de su categoría, su nombre y su precio, y «N en la venta» va en el cuadro del ícono, sin taparlo y sin mover nada (EX-09)

    A 1280 y a 375: cada producto es un botón de 48 por 48 o más, con el ícono
    arriba, el nombre debajo y el precio al pie, en letra de 13 o más; sin
    marca mientras no está en la venta. Tocar la gaseosa pone «1 en la venta»
    dentro del cuadro del ícono, sin tapar el ícono y con texto de 4.5 a 1 o
    más, y el borde del cuadro pasa a la tinta, como lo elegido; ningún
    cuadro se mueve ni cambia de alto. El segundo toque dice «2 en la venta», y
    con 12 la marca, más ancha, tampoco tapa el ícono ni mueve nada.

65. Propuesta: en la computadora, la venta va a la derecha a todo el alto: vacía dice cómo empezar, y abajo quedan cuántos productos, el total y «Cobrar» con el total a todo el ancho (EX-09)

    A 1280, vacía: la tarjeta de la venta empieza a la altura del buscador y
    llega al pie de la pantalla, que no se desplaza; dice «Toque un producto o
    escanee su código», «0 productos», el total S/ 0.00 y «Cobrar S/ 0.00», a
    todo el ancho y sin poder tocarse. Con la gaseosa, «1 producto» y
    «Cobrar S/ 2.50». Con los diez productos, lo que lleva se desliza dentro
    de la tarjeta: la tarjeta no crece, la página no se desplaza y el total,
    «Cobrar» y «Descartar la venta» siguen a la vista.

66. Propuesta: el buscador dice «Busque o escanee»: en la computadora, «/» lo enfoca; en el celular, a su lado va «Escanear con la cámara» (RNF-POR-02)

    A 1280: el buscador dice «Busque o escanee» y muestra su tecla, «/», y no
    hay botón de cámara. Con el foco en un producto, «/» lleva al buscador sin
    escribirse; en el buscador, «/» se escribe como cualquier letra. A 375: al
    lado del buscador, a su derecha y a su altura, el botón «Escanear con la
    cámara», de 48 por 48, y la tecla no se ve. En la maqueta no hay cámara:
    como en el ERP, tocarlo lee el código de uno de los productos que lo
    tienen; lo agrega, el aviso dice cuál y la barra de abajo dice
    «La venta (1)».

67. Propuesta: con la caja abierta, el Punto de venta dice arriba desde cuándo, con su ícono en el verde de lo correcto (EX-18)

    Con la caja abierta a las 8:00, bajo el título dice «Caja abierta hoy a las
    8:00 a. m.», como lo dice la Caja, con el ícono en `--success` a 3 a 1 o
    más de su fondo, en claro y en oscuro. Con la caja apagada no dice nada
    (RF-CAJ-07, prueba 12).

68. Propuesta: si la búsqueda no encuentra nada, lo dice y ofrece crear el producto (EX-14)

    De la revisión independiente del 11-dic-2026: sin resultados quedaba una
    línea gris, sin un primer paso. Buscar «quinua» no muestra productos y
    dice «No encontramos «quinua»» y «Pruebe con otra palabra o con su
    código», con la lupa y «Crear el producto», que lleva a
    `#productos/nuevo`, como el vacío del ERP.

69. Propuesta: cada producto lleva en su cuadro el tinte de su categoría (C.tinteDeCategoria), con el ícono a 4.5 a 1; dos categorías vecinas en la fila llevan tintes distintos, una sin tinte queda gris, y el cuadro que está en la venta se sigue notando con su borde en tinta y «N en la venta», en claro y en oscuro (EX-18)

    Lo aprobó la persona el 11-dic-2026 («Los dos»): el cuadro de un producto
    sin foto lleva un tinte suave de su categoría, que hace de foto. El tinte
    es un dato (`D.tintesDeCategoria`, de la lista cerrada `D.tintes`). Con un
    producto de cada categoría de fábrica, uno de «Otros» y uno de Gas, que
    agregó el dueño, sin ventas, a 1280 y a 375, en claro y en oscuro: cada
    cuadro lleva el fondo y el ícono de su tinte, medidos contra una muestra
    de su clase `.tinte--…`, con el ícono a 4.5 a 1 o más; «Otros» y Gas, sin
    tinte, quedan en `--muted` con el ícono en `--muted-foreground`. En la
    fila de categorías, cada par de vecinas con tinte lleva tintes distintos,
    a 25 grados de tono o más. Con la bebida en la venta, su cuadro lleva el
    borde en tinta y «1 en la venta», que se lee a 4.5 a 1 y se separa de su
    tinte a 3 a 1; el cuadro de al lado no lleva el borde en tinta.

### La revisión independiente del Punto de venta, del 11-dic-2026

Lo que encontró la revisión independiente del Punto de venta y de la base, y
el repaso en el visor del mismo día. Cada prueba falló antes de su arreglo.

70. Propuesta: un Enter sostenido no cobra: el cobro se abre con el cursor en «¿Con cuánto le pagan?», con su texto elegido, y la repetición de Enter no confirma

    Con la gaseosa en la venta, Enter en el buscador vacío abre el cobro con
    el cursor en lo recibido y su texto elegido. Tres Enter que se repiten
    (`repeat`) no guardan nada y el cobro sigue abierto; «1» y «0» dejan «10».
    Con el cobro cerrado, un Enter que se repite en el buscador no lo abre
    (A1).

71. Propuesta: Enter en el medio de pago no cobra: lleva a lo recibido o, si nada cae en la caja, a «Confirmar cobro»

    Enter sobre Efectivo no guarda nada y lleva a lo recibido. Con Yape
    elegido, Enter sobre Yape lleva a «Confirmar cobro», que dice cuánto, y
    otro Enter cobra por Yape (A1).

72. Propuesta: un doble toque en «Confirmar cobro» cobra una vez, y el segundo toque no llega a lo que queda debajo: el vuelto sigue a la vista, a 375 y a 1280 (EX-09, RF-VEN-05)

    Con dos balones y S/ 200 recibidos, un doble toque de verdad en el punto
    de «Confirmar cobro» (`p.dobleToque`: con el dedo a 375, con el ratón a
    1280). Hay una venta, la dirección sigue en `#vender`, no se abrió nada y
    «Entregue S/ 80.00» se ve. Un toque suelto en «Nueva venta», enseguida,
    responde (EX-20). A 375, en ese punto queda el menú de abajo (M1).

73. Propuesta: en la computadora, un doble clic en el borde de abajo de «Cobrar» abre el cobro y no lo confirma

    A 1280, un doble clic 2 px arriba del borde de abajo de «Cobrar». Con el
    cobro abierto, en ese punto queda «Confirmar cobro»: el cobro sigue
    abierto y no se guardó nada.

74. Propuesta: «Deshacer» de «Descartar la venta» junta lo descartado con lo que se agregó después, y si entre tanto se cobró otra venta, no la toca

    Se descarta arroz y aceite, se agregan gaseosa y arroz, y «Deshacer»
    deja arroz (2), aceite y gaseosa, S/ 22.60. Con otra venta cobrada entre
    tanto, «Deshacer» deja lo cobrado a la vista, la venta vacía y una sola
    venta guardada, y dice «Ya cobró otra venta» (M2).

75. Propuesta: lo que muestra y propone el Punto de venta son datos (D.puntoDeVenta), no números de pdv.js

    `D.puntoDeVenta` trae los cinco valores (días y cuántos de «Lo que más
    vende», el tope de la lista, cuántos montos redondos y con cuántos
    billetes iguales), y `pdv.js` no escribe ninguno. Con 3, «Lo que más
    vende» muestra 3; con un tope de 2, «leche» muestra 2; con un monto, el
    cobro de un pan propone S/ 0.30 y S/ 0.50 (M4).

76. Propuesta: Enter con un número que no es un código, pero que está en el nombre de varios productos, no dice que no hay ninguno: los deja a la vista

    Con «Fideo tallarín 500 g» y «Detergente 500 g», «500» y Enter no dicen
    que no hay un producto con ese código ni agregan nada: los dos se ven y
    el lector de pantalla oye cuántos hay. «777» sí lo dice (B2).

77. Propuesta: si un producto de la venta armada se desactiva, al volver la venta lo dice: «… salió de la venta: ya no se vende»

    Con arroz y gaseosa en la venta, se desactiva el arroz en Productos. Al
    volver, el aviso dice «Arroz 1 kg salió de la venta: ya no se vende.» y
    queda la gaseosa (B3; EX-04 y EX-12: nada se pierde sin decirlo).

78. Propuesta: ningún div ni span sin rol lleva aria-label en el Punto de venta, el cobro y lo cobrado

    A 375 y a 1280, con la venta armada, en el cobro con el vuelto en «—» y
    con lo cobrado: ningún `div` ni `span` sin `role` lleva `aria-label`. El
    pie de la venta es un `section`, los desgloses llevan `role="group"` y la
    raya de `C.nada`, `role="img"` (B8).

79. Propuesta: con dos medios, lo recibido y sus montos redondos van dentro del pago en efectivo, después de su monto, y dicen «en efectivo», a 375 y a 1280

    Con un balón, S/ 40 en efectivo y S/ 20 por Yape: «¿Con cuánto le pagan
    en efectivo?», sus montos redondos y el vuelto van dentro del pago en
    efectivo, después de su monto. Con Yape primero entre los medios, el
    efectivo es el pago 2, y van con él. (El repaso en el visor: al final,
    debajo del pago por Yape, se leía como si fuera de Yape.)

## pruebas/ventas.prueba.js

Pantallas `#ventas` y `#ventas/<id>`. Escribe solo en `reversos`.

1. Propuesta: el Historial y la ficha abren sin errores en la consola

   Con los 60 días de ejemplo, con la caja prendida y apagada: `#ventas`, la
   ficha de una venta, anular otra y su ficha anulada. La consola no tiene
   errores.

2. Propuesta EX-14: sin ventas, el Historial dice para qué sirve y ofrece vender

   Con `ventas` vacía, el Historial explica qué guarda y su botón lleva a
   `#vender`.

3. Propuesta EX-23: el Historial va de la venta más nueva a la más antigua y cada una dice cómo se cobró

   Tres ventas de hoy y una anulada: la de las 9:50 va primero; cada fila dice
   número, hora, total y medios («Efectivo y Yape»), y la anulada lo dice.

3b. Propuesta EX-29: el Historial es una tabla de seis columnas, con el Estado antes del Total, y la hora va debajo de la fecha

   Las columnas son Venta («N.º 4»), Fecha, Productos, Medio de cobro, Estado
   y Total, con su encabezado: seis como mucho. Ninguna fila es un título de grupo por
   día. La fecha dice «Hoy», «Ayer» o 08/12/2026 (`C.fecha`, EX-19), y la hora
   (`C.hora`) va debajo, en la misma celda. El estado dice «Cobrada» o
   «Anulada» en su columna, y el total va en la última, a la derecha. La tabla
   no tiene fila de total al pie, en la computadora ni en el celular: el total
   (S/ 37.50) y cuántas (5) van arriba, en las cifras «Lo cobrado» y «Ventas».
   (Pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al
   final, ya que en los kpis está, y hay que hacer paginados en las tablas»;
   «Sí, hazlo». Antes pedía al pie «Total 5 ventas» y S/ 37.50, no más alto
   que una venta.) Tocar la fila abre la venta. En el celular es la misma
   tabla, con la hora debajo de la fecha: la página no se sale de la pantalla y
   la tabla corre hacia el lado. (Cambio del 10-dic-2026: antes, la hora iba en
   su propia columna y la tabla tenía seis. Cambio del 11-dic-2026: la persona
   pidió la columna Estado, «¿y por qué no crear una columna adicional en
   "historial de ventas" llamada estado?»; con ella vuelven a ser seis.
   Revisión independiente del 11-dic-2026, parte 2, B7: antes la primera
   columna era «Número», con el número suelto («4»), y la del medio, «Medio de
   pago»; ahora dicen lo mismo que la tabla de Anulaciones de Reportes y que
   EX-23.)

4. RF-VEN-08: la ficha muestra la venta tal como se cobró

   `#ventas/<id>` de dos «Balón de gas 10 kg»: S/ 120.00, S/ 50.00 en efectivo,
   S/ 70.00 por Yape, lo recibido, el vuelto, fecha, hora y quién la hizo.

5. RF-VEN-08: la ficha de una venta cobrada no deja cambiar productos, precios, cantidades ni medios

   La ficha no tiene campos ni botones para cambiarlos. Su única acción es
   «Anular».

6. RF-VEN-08: si el producto cambia o se desactiva, la ficha sigue diciendo lo que se vendió

   «Gaseosa 500 ml» pasa a «Gaseosa personal» a S/ 2.80 y se desactiva: la
   ficha de una venta de antes dice «Gaseosa 500 ml» a S/ 2.50.

7. RF-CAJ-01: una venta cobrada con un medio ya apagado lo sigue nombrando

   Plin pasa a `inactivo`: la fila del Historial y la ficha de una venta de
   ayer por Plin siguen diciendo «Plin» (`C.medio`).

8. RF-REV-01: anular toda la venta crea un reverso enlazado con todo lo cobrado

   Se anula la de S/ 120.00 con «Se cobró dos veces»: un reverso con `venta`,
   `total` `12000`, devoluciones efectivo `5000` y Yape `7000`, `motivo`,
   `fecha`, `por` y `estado` `activo`.

9. RF-REV-01: la venta anulada queda intacta

   La fila de la venta es igual antes y después, campo por campo, y
   `C.reversoDe(id)` devuelve el reverso.

10. Propuesta: el Historial solo escribe en `reversos`

    Se comparan las ocho colecciones antes y después de anular: solo cambió
    `reversos`, con una fila más.

11. RF-VEN-08: sin motivo no se anula

    Con el motivo vacío o con solo espacios no deja confirmar, y `reversos` no
    cambia.

12. Propuesta EX-11: anular pide confirmar y dice cuánto se devuelve por cada medio

    Antes de anular, dice que se devuelven S/ 50.00 en efectivo y S/ 70.00 por
    Yape. «Volver» no guarda nada.

13. RF-VEN-04: anular no pide autorización ni PIN y queda a nombre de quien anuló

    Como viene de fábrica, y sin trabas en la maqueta: Mery anula sin que nadie
    autorice, y el reverso dice `por` Mery.

14. RF-VEN-08: una venta anulada lo dice y no se anula otra vez

    Su ficha dice «Anulada», con fecha, motivo, quién y lo devuelto por medio,
    sin «Anular». Un doble toque al confirmar deja un solo reverso. En la
    ficha, lo vendido y lo devuelto son tablas (EX-29).

15. RF-REV-01: con la caja apagada, el reverso queda sin turno

    El reverso de la prueba 8 lleva `turno` null y ningún turno cambia.

16. RF-REV-01: con la caja abierta, el reverso cae en ella y lo esperado baja solo lo devuelto en efectivo

    La venta de S/ 120.00 está en el turno abierto: el reverso lleva ese turno y
    lo esperado baja S/ 50.00, de S/ 150.00 a S/ 100.00.

17. RF-REV-01: anular una venta de un turno cerrado no cambia ese cierre

    Venta de ayer en un turno ya cerrado; hoy hay otra caja abierta. El reverso
    cae en la de hoy; la de ayer conserva cierre, contado y esperado (RF-CAJ-04).

18. Propuesta: con la caja prendida y sin caja abierta, devolver lo que cae en la caja pide abrirla

    Anular la venta de S/ 120.00, con efectivo, pide abrir la caja antes, igual
    que vender. Una venta cobrada toda por Yape se anula sin abrirla, sin turno.

19. RF-CAJ-07: una venta sin turno, de cuando la caja estaba apagada, se anula en la caja abierta

    Venta de S/ 10.00 en efectivo sin turno; se prende y se abre la caja. El
    reverso lleva el turno abierto y lo esperado baja S/ 10.00.

20. RF-CAJ-07: con la caja apagada, la ficha no habla de caja ni de turno

    La ficha de una venta y la de una anulada no dicen caja, turno, apertura ni
    cierre.

21. Propuesta: con la caja prendida, la ficha nombra la caja en que cayó

    La ficha de una venta con turno dice la caja abierta hoy a las 8:00; la de
    una venta sin turno, de antes de prenderla, no nombra ninguna.

22. Propuesta: una venta cobrada con un medio ya apagado se anula devolviendo por ese medio

    Con Plin apagado, anular una venta de S/ 15.00 por Plin deja la devolución
    por Plin, `1500`, y la ficha anulada lo dice.

23. RF-TRI-03: ni el Historial ni la ficha ofrecen imprimir, compartir ni enviar

    Ningún botón ni enlace dice imprimir, compartir, enviar, ticket ni
    comprobante; nada llama a `window.print` ni a `navigator.share`.

24. Propuesta: el Historial no habla de stock

    Ni la lista, ni la ficha, ni anular dicen stock, inventario ni existencias,
    ni que algo vuelve al estante (decisión 2).

25. Propuesta EX-22: el Historial se llama igual en el menú, el título y la pestaña del navegador

    Los tres dicen «Historial de ventas», y en `#ventas/<id>` el menú sigue
    marcando esa fila (EX-26).

26. Propuesta EX-20: con los 60 días de ejemplo, el Historial abre en 200 ms o menos

    Se mide desde que cambia la dirección hasta que se ve la primera venta.

27. Propuesta EX-29 y EX-21: con los 60 días de ejemplo, el Historial va por páginas con la barra de la base («1 a 50 de N ventas»), sin fila de total al pie, y arriba lo cobrado y cuántas ventas de todas las páginas, que no cambian con la página

    Con los 60 días de ejemplo (más de dos páginas), la página 1 tiene las 50
    más nuevas (`D.filasPorPagina`), no todas. Al pie de la tabla, dentro de
    su caja, la barra de páginas de la base (`C.paginas`) dice «1 a 50 de N
    ventas», con «Anterior» desactivado y «Siguiente», los dos de 48 px. No
    hay fila de total, ni «Se ven», ni el botón de la tanda siguiente. Arriba,
    «Lo cobrado» y «Ventas» dicen el total y cuántas de todas las páginas, sin
    las anuladas, y lo cobrado se lee sin deslizar. «Siguiente» trae las 50 que
    siguen, la barra dice «51 a 100 de N ventas», el foco va a la tabla y el
    lector de pantalla oye la página; las cifras de arriba no cambian.
    «Anterior» vuelve a la 1. Lo mismo a 1280 y a 375. Con una búsqueda,
    las halladas desde la página 1, y arriba lo cobrado y cuántas de ellas.
    (Pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al
    final, ya que en los kpis está, y hay que hacer paginados en las tablas»;
    «Sí, hazlo». Antes pedía una tanda de 50, al pie «Total» con cuántas
    ventas sumaba y su total, que se leyeran sin deslizar, y «Se ven 50 de
    1,483 ventas» antes de «Ver más ventas».)

27b. Propuesta EX-29: el Historial no dibuja todas las ventas de una vez; la página sigue al abrir una venta y volver, aunque la anule, y vuelve a la 1 al cambiar el período o la búsqueda

    Con la caja apagada: 50 filas por página. «Siguiente» dos veces lleva a la
    página 3. Se abre una venta de esa página, se anula y se vuelve: sigue la
    página 3, con las mismas ventas y la barra igual, y la anulada en su lugar,
    diciéndolo. Otro período (Mes) vuelve a la página 1; en Todo, «Siguiente»
    lleva a la 2, y otra búsqueda vuelve a la 1. (Pedido del 11-dic-2026.
    Antes pedía que no dibujara todas de una vez y que «Ver más ventas» trajera
    más.)

28. Propuesta EX-18: cada venta dice su estado en la columna Estado, antes del Total: «Cobrada» en verde o «Anulada» en rojo, con su ícono y una sola vez

    Pedido de la persona del 11-dic-2026: «¿y por qué no crear una columna
    adicional en "historial de ventas" llamada estado?», y después «Sí, columna
    Estado». En el Básico sin RUC no hay crédito: una venta está cobrada o
    anulada. Con las cuatro ventas de la prueba 3 y una de S/ 12,000.00, que
    ensancha el importe fijo como los 60 días de ejemplo, en la computadora y
    en el celular: la columna Estado va justo antes del Total, que sigue último.
    Cada fila lleva una sola insignia, en esa columna, y dice su estado una sola
    vez en lo que se ve (sin contar el «anulada» escondido de la prueba 28b),
    con su ícono y su palabra, nunca el color solo. La cobrada dice
    «Cobrada» en el verde de lo bueno, sin fondo; la anulada, «Anulada» en el
    rojo de lo anulado, en su pastilla, y su fila sigue apagada (su total, en
    gris). Las filas miden lo mismo, y los íconos de «Cobrada» y «Anulada»
    empiezan donde el texto del encabezado Estado. En la computadora, cada
    estado se ve sin deslizar la tabla. En el celular, el número y el total
    siguen fijos y la columna Estado corre con las del medio: al deslizar la
    tabla hasta ella, como con el dedo, la celda queda entera entre las dos
    fijas, su insignia cabe sin cortarse con «…» y ninguna columna fija la
    tapa. La sombra que avisa que la tabla corre pasa por el borde izquierdo de
    la pastilla, sin llegar al ícono; la prueba no la mide. (Antes, del
    11-dic-2026: solo la anulada decía «Anulada», debajo de su número, en la
    columna Número, que en el celular queda fija, y se veía sin deslizar; las
    demás no decían nada.)

    En el celular, sin deslizar, la palabra «Anulada» ya no se ve, porque la
    columna Estado corre. Lo que se ve sin deslizar es el total tachado de la
    prueba 28b.

28b. Propuesta EX-18: el total de la anulada va tachado y se ve sin deslizar, también en el celular, y el lector de pantalla oye «anulada» junto al monto

    Cambio del 11-dic-2026, propuesto en la revisión de la columna Estado: sin
    deslizar, en el celular, la anulada solo se distinguía por su fila en gris,
    que es color solo (EX-18). Con los mismos datos de la prueba 28, en la
    computadora y en el celular, sin deslizar la tabla: cada fila muestra su
    total, como lo da `C.soles`, y se ve entero, sin nada encima. El de la
    anulada va tachado, porque «Lo cobrado», arriba, no la suma;
    el de las cobradas, no. Junto al monto de la anulada va «anulada»,
    escondido a la vista y no a los lectores de pantalla, que no anuncian el
    tachado; las cobradas no llevan nada escondido. El tachado y lo escondido
    no cambian el ancho de la columna ni el alto de la fila: la prueba deja
    esa celda solo con su monto, sin tachar, mide, y la devuelve como estaba.
    Como en la maqueta del ERP, que tacha lo anulado.

29. RF-VEN-08: la ficha dice su fecha una sola vez y se llama «Venta N.º», como en el Punto de venta

    La ficha de la venta de S/ 120.00 se titula «Venta N.º 7», el mismo nombre
    que da el Punto de venta al cobrarla. Su fecha y su hora salen una sola vez,
    debajo del título.

30. RF-VEN-08: la ficha anulada dice «Anulada» una sola vez, en un aviso en rojo con su ícono, que se nota sin leer

    Con la caja apagada y con la caja prendida: la ficha de la venta de S/
    120.00, anulada, dice «Anulada» una sola vez, en un aviso en rojo
    (`.aviso--mal`) con su ícono, y nada más de la ficha va en rojo. (Cambio
    del 11-dic-2026: la persona pidió los anulados en rojo; antes el aviso era
    neutro.) Sin
    el color de un estado, porque anular no es un error (EX-18). Nada de la
    ficha va en rojo de error, y la hora de la venta sale una sola vez. Con la
    caja prendida, si la venta y su anulación cayeron en la misma caja, la caja
    se nombra una sola vez.

31. Propuesta EX-19: la ficha dice «a la 1:05», no «a las 1:05», cuando nombra la caja

    Una venta de ayer en una caja abierta a la 1:05 p. m.: su ficha dice
    «abierta a la 1:05 p. m.». La frase la arma `C.horaFrase` con las palabras
    del país (prueba 39); la pantalla ya no escribe «a la» ni «a las».

32. Propuesta RF-CAJ-01: el medio de pago lleva su ícono, que sale de los datos del medio

    En el Historial, cada fila cobrada lleva el ícono de su medio junto a su
    nombre; con dos medios, cada uno el suyo. El efectivo y Yape llevan íconos
    distintos. Un Plin que trae en sus datos otro ícono muestra ese. Los medios
    que agregó el dueño, sin ícono propio, llevan el de su mismo destino: una
    tarjeta que cae en la cuenta, el de Yape; unos vales que caen en la caja,
    el del efectivo. Una venta sin nada cobrado dice «—». El ícono va en el
    azul del botón secundario, de los tokens; en la anulada se apaga con su
    fila. El nombre queda en la misma línea que el total. En la ficha, lo
    cobrado y lo devuelto llevan el mismo ícono que el medio en la lista.

33. Propuesta EX-18: «Anular la venta» va en tinte azul y sin el rojo de error

    En la computadora y en el celular, el botón de la ficha es secundario
    (`btn-2`) y se ve en su tinte azul (el fondo y el texto del botón
    secundario, de los tokens), mide 48 de alto, no se sale de la pantalla y ni
    él ni su ícono van en el rojo de error. En su diálogo, «Volver» va en tinte
    azul y «Anular la venta» es lo principal, sin rojo.

    Las pruebas 34 a 39 usan, además de las cuatro ventas de hoy de la prueba 3,
    cuatro de otros días: una de ayer (cuatro productos, S/ 1.20), una del
    lunes de esta semana (arroz, Yape, S/ 4.80), una del 5 de diciembre
    (azúcar, S/ 3.80) y una del 25 de noviembre (balón de gas, S/ 60.00).

34. Propuesta EX-08: el Historial elige el período con píldoras Hoy, Semana, Mes, Todo y Fechas, como Gastos y compras, y la tabla y sus cifras de arriba lo siguen

    Arriba de la tabla van cinco píldoras, Hoy, Semana, Mes, Todo y Fechas, de
    48 de alto, con su nombre para el lector de pantalla. Son las de la base
    (D.periodos), con el mismo nombre en todas las pantallas: las mismas cinco
    que Gastos y compras, que también tiene Fechas. (Cambio del
    11-dic-2026, a pedido de la persona: «Estos no deben ser los únicos
    filtros, sino que también debe existir uno personalizado donde aparecen 2
    calendarios, uno desde y otro hasta». Antes pedía cuatro, sin Fechas. Lo
    que hace Fechas lo prueban la 47 a la 51.) Empieza en Todo, porque el
    Historial sirve sobre todo para encontrar una venta; el período para
    analizar es de Reportes. Cada período deja en la tabla solo sus ventas,
    sin fila de total al pie, y arriba «Lo cobrado» y «Ventas» cuentan solo
    esas, sin la anulada: S/ 31.50 y 3 en Hoy, S/ 37.50 y 5 en Semana,
    S/ 41.30 y 6 en Mes y S/ 101.30 y 7 en Todo. El período elegido sigue al
    abrir una venta y volver. La búsqueda busca dentro del período: «arroz» en
    Hoy deja una venta, y arriba S/ 6.60 y 1. (Pedido de la persona del
    11-dic-2026, «Sí, hazlo»: antes el pie decía «Total 3 ventas» y S/ 31.50,
    lo mismo que las cifras de arriba.)
    En el celular, las píldoras van a todo el ancho y el buscador, a todo el
    ancho, debajo.

35. Propuesta EX-30, EX-23 y EX-29: arriba, tres cifras fijas (lo cobrado, las ventas y lo anulado), una por celda y sin ícono, y debajo «Cómo le pagaron», cerrado, con una fila por medio usado, con su ícono, que suma lo cobrado

    Entre los filtros y la tabla va una franja de tres celdas fijas, que no
    crece con los medios: Lo cobrado (las ventas vigentes de la tabla: suma el
    total de cada una, y la tabla no lo repite al pie), Ventas (cuántas, con
    la nota «Sin contar 1 anulada.») y Anuladas (lo anulado, sin nota: Ventas
    ya lo dice). (Revisión independiente del 11-dic-2026, parte 2, B1 y B2:
    antes Anuladas decía «1 venta, fuera del total.», de un total que ya no
    está, y Ventas no decía que dejaba fuera las anuladas.) Una sola cifra por
    celda; sin nada, «—». Ninguna celda lleva ícono: la etiqueta dice qué es.
    (Pedido de la persona del 11-dic-2026: «Y si son necesarios los iconos en
    los kpis?»; «Sí, quítalos». Antes, el ícono de cada una iba en mosaico con
    el tono de lo que cuenta: verde, azul y rojo, ninguno en ámbar.) Debajo, «Cómo le pagaron», cerrado de entrada: al abrirlo, una
    tabla con Medio de cobro, Ventas y Cobrado (los importes a la derecha),
    una fila por medio con que se cobró en lo que se ve, en su orden, con el
    ícono del medio en la tinta de su nombre; un medio sin ventas no sale, y
    uno apagado sale con su insignia «Apagado». Los medios suman lo cobrado, y
    el pie dice «Total», cuántas ventas y lo cobrado, con la nota de que una
    venta pagada con dos medios cuenta en los dos. Todo sigue al período (Hoy:
    S/ 31.50, 3 ventas, S/ 5.00) y a la búsqueda («leche»: S/ 14.40, 1 venta,
    «—»; Efectivo y Yape). En el celular, la franja no se sale de la
    pantalla. (Cambio del 11-dic-2026, a pedido de la persona: antes, una
    celda por medio prendido, que crecía con los medios, que son
    configurables, y un medio sin ventas salía con «—».)

36. Propuesta: con un período elegido, una búsqueda sin ventas ofrece buscar en todas

    En Hoy, «balon» no halla nada: dice «No hay ventas con «balon» hoy» y «Hay
    1 venta con «balon» en todas sus ventas», con el botón «Buscar en todas»,
    que pasa a Todo y muestra esa venta. «zapatos», que no está en ninguna,
    ofrece «Ver las ventas de hoy» (en Todo, «Ver todas»), que borra la
    búsqueda y deja el período. Sin ventas que mostrar, la franja y «Cómo le
    pagaron» no se ven, y en el celular «Buscar en todas» se ve sin bajar,
    encima de la barra de abajo; con ventas otra vez, los dos vuelven. Un
    período sin ventas dice «No hay ventas de hoy» y ofrece «Ir a vender».

37. Propuesta EX-29: la celda Productos dice el primero y cuántos más, nunca la lista entera

    Una venta de un producto dice su nombre («Aceite vegetal 1 L»); una de dos,
    «Leche evaporada 400 g y 1 más»; una de cuatro, «Pan francés y 3 más».
    Con nombres que llevan coma («Huevos, por unidad»), la celda no se confunde
    con dos productos: «Galletas de chocolate y 2 más». Los demás nombres no
    salen en la celda; están en la ficha. Si la coma está en el primero, que el
    dueño puede escribir, el nombre va entero en el color del texto y «y 1 más»
    va aparte y en gris: «Huevos, por unidad» y «y 1 más».

38. Propuesta EX-29: en el celular, las filas del Historial tienen todas el mismo alto

    Con los datos de ejemplo, en el celular y en la computadora, todas las
    filas de la tabla miden lo mismo (un píxel de diferencia como mucho). En el
    celular, la base deja en un renglón las celdas del medio; en la
    computadora, el bloque del Historial en `estilo.css`.

39. Propuesta EX-19: la ficha escribe la hora de la caja con C.horaFrase, nunca «a las» a mano

    Con otro molde de hora en los datos del país («cerca de las {hora}»), la
    ficha de una venta con caja dice «abierta» seguido de lo que da
    `C.horaFrase`, y no «a las» escrito por la pantalla.

40. Propuesta EX-08: en el celular, al abrir el Historial la primera venta se ve sin bajar, también con cuatro y con seis medios prendidos

    Con los datos de ejemplo (tres medios), con los cuatro medios de fábrica y
    con seis medios prendidos, a 375 de ancho, la franja tiene sus tres celdas
    y la primera fila de la tabla se ve entera al abrir, encima de la barra de
    abajo. Para eso, en el celular cada celda de la franja va compacta, con su
    etiqueta, su cifra y su nota juntas y sin ícono, y el título de «Cómo le
    pagaron» ocupa el lugar de un título de sección, pegado a la franja.
    (Cambio del 11-dic-2026, a pedido de la persona: antes, con los cuatro
    medios la franja iba en tres filas y la primera venta quedaba debajo de la
    barra, y esta prueba lo anotaba como algo por decidir.)

41. Propuesta EX-30 y EX-23: con seis medios prendidos, la franja sigue en una fila de tres cifras en la computadora y mide lo mismo que con cuatro, y «Cómo le pagaron» tiene una fila por medio usado

    Con seis medios prendidos (los cuatro de fábrica, Tarjeta y Vales) y una
    venta con Tarjeta, la franja tiene las mismas tres celdas a 1280 y a 375,
    en una sola fila en la computadora, y mide lo mismo que con cuatro medios
    en los dos anchos. «Cómo le pagaron» tiene una fila por medio usado, en su
    orden (Efectivo, Yape, Plin y Tarjeta; ni Transferencia ni Vales, que no
    se usaron), los medios suman lo cobrado y el pie dice lo mismo que la
    franja. (Nueva el 11-dic-2026, a pedido de la persona.)

42. Propuesta EX-18: «Cómo le pagaron» se abre con un toque de 48 px o con el teclado, el lector de pantalla lo anuncia con su nombre, y sigue como lo dejó al cambiar el período o la búsqueda

    Su título mide 48 de alto o más en la computadora y en el celular. Es el
    primer hijo de su `<details>`, sin otro rol, no está escondido para el
    lector, dice «Cómo le pagaron», su flecha es decorativa y se llega con
    Tab. Enter lo abre y Enter lo cierra. Abierto, sigue abierto al elegir Hoy
    y al buscar «leche» (filas Efectivo y Yape); cerrado con un toque, sigue
    cerrado al borrar la búsqueda. (Nueva el 11-dic-2026, a pedido de la
    persona.)

43. Propuesta EX-29: al entrar al Historial por el menú, también después de cobrar, o al volver de una venta que no se abrió desde la lista, empieza en la página 1

    En la página 3, entrar de nuevo por el menú lleva a la página 1; cobrar
    una venta en el Punto de venta y volver, también; y abrir una venta con su
    dirección, sin pasar por la lista, y volver, también. Abrir una venta
    desde la lista de la página 3 y volver deja la página 3. (Revisión
    independiente del 11-dic-2026, parte 2, M3: la página de antes seguía al
    volver por cualquier camino, y lo recién cobrado podía quedar en otra
    página.)

44. Propuesta EX-21 y EX-29: la cifra Ventas dice cuántas anuladas no cuenta, y con ellas suma lo que cuenta la barra de páginas; cada nota de la franja va en un renglón, también en el celular

    Con los datos de ejemplo, en Todo: Ventas dice cuántas y «Sin contar 5
    anuladas.», y Ventas más las anuladas es lo que dice la barra de páginas
    («de 1,488 ventas»). Ninguna nota habla de un total. A 1280 y a 375, cada
    nota va en un solo renglón. (Revisión independiente del 11-dic-2026, parte
    2, B1 y B2.)

45. RF-REV-02: si en la caja no alcanza para devolver lo cobrado en efectivo, anular lo dice y deja devolverlo con otro medio o seguir igual

    Una caja abierta hoy sin fondo ni ventas, y una venta de ayer de S/ 120.00
    (S/ 50.00 en efectivo y S/ 70.00 por Yape): al anularla, el aviso dice «En
    la caja debe haber S/ 0.00: no alcanza para devolver S/ 50.00. Devuélvalos
    con otro medio, o siga igual.», y la lista «¿Con qué devuelve los S/ 50.00?»
    ofrece Efectivo (de entrada), Yape, Plin y Transferencia, de 48 de alto o
    más y dentro de la ventana. Con Efectivo, lo que devuelve es Efectivo
    S/ 50.00 y Yape S/ 70.00, y «Se descuentan S/ 50.00 de la caja abierta.»;
    con Yape, Yape S/ 120.00 y nada sale de la caja. Anulada con Yape, el
    reverso devuelve S/ 120.00 por Yape y en la caja sigue S/ 0.00; anulada
    igual, el reverso devuelve como se cobró. Con S/ 100.00 de fondo no hay
    aviso ni lista. (Pedido del 11-dic-2026, junto con la revisión
    independiente.)

46. Propuesta EX-08 y EX-21: en el celular, al abrir el Historial se ven tres ventas enteras sin bajar, y lo cobrado va en un renglón

    A 375, en claro y en oscuro, con los datos de ejemplo, se ven enteras tres
    filas de la tabla o más, encima de la barra de abajo. Lo cobrado va en un
    renglón: la etiqueta a la izquierda y la cifra a la derecha. (Revisión en
    el visor del 11-dic-2026, parte 4: la tabla empezaba a 585 px y se veían
    dos ventas. Para eso, en el celular la franja va más junta y la página,
    con menos aire entre bloques; el orden es el mismo en todos los anchos.
    Bajar «Cómo le pagaron» debajo de la tabla no sirve: quedaría detrás de 50
    filas y de la barra de páginas.)

    Las pruebas 47 a 52 son del período Fechas, pedido de la persona del
    11-dic-2026: «Estos no deben ser los únicos filtros, sino que también debe
    existir uno personalizado donde aparecen 2 calendarios, uno desde y otro
    hasta». Ese mismo día, mirando Desde y Hasta como dos campos de fecha,
    pidió: «Lo de las fechas solo debe ser un input por ejemplo 01/12/2026 -
    11/12/2026» y «al presionar sobre ese único input debe abrirme los 2 al
    mismo tiempo». Desde las 17:25, Fechas es un solo campo que dice el rango
    y, al tocarlo, abre los dos calendarios de la base a la vez (C.elegirPeriodo,
    que prueba base.prueba.js). Estas prueban lo que hace el Historial con
    ellos, eligiendo los días como la persona, con las ayudas comunes
    `p.elegirFechas`, `p.tocarDia` y `p.leerFechas`. Las 47 y 50 usan ventas
    de diciembre: 56 entre el 01/12 y el 05/12 (la primera a las 00:00 del
    01/12, la última a las 23:59 del 05/12, una de cada tres con azúcar y una
    anulada), una a las 23:59 del 30/11, una a las 00:00 del 06/12 y un balón
    de gas hoy, la única con «balon». Con el campo único ya no hay fechas
    escritas a mano ni errores: lo que antes cuidaba el error lo cuida ahora
    que el rango nunca quede al revés y que el día después de hoy esté apagado
    (47 y 49, cambiadas a la vista el mismo día).

47. Propuesta: con Fechas del 01/12/2026 al 05/12/2026, el Historial muestra solo esas ventas: la tabla, la barra de páginas, la franja, Cómo le pagaron y la búsqueda cuentan ese rango, lo cobrado suma lo mismo que la tabla, y elegir Hasta antes que Desde lleva Desde a ese día, sin rango al revés ni error, y la pantalla muestra ese rango (pedido del 11-dic-2026)

    Desde Todo, al tocar Fechas, el campo dice «01/12/2026 - 10/12/2026»:
    también hoy va en cifras. Con Hasta en 05/12/2026, la barra dice «1 a 50
    de 56 ventas», la página 1 trae las 50 más nuevas del rango y la 2, las 6
    que quedan: entran las 00:00 del 01/12 y las 23:59 del 05/12, y quedan
    fuera las 23:59 del 30/11 y las 00:00 del 06/12. Arriba, Lo cobrado suma
    lo mismo que los totales cobrados de la tabla en sus dos páginas, Ventas
    dice 55 (sin la anulada) y Anuladas, lo de la anulada; Cómo le pagaron
    dice al pie lo mismo. Con Hasta en 30/11/2026, Desde pasa a ese mismo día:
    el campo dice «30/11/2026 - 30/11/2026», los calendarios siguen abiertos,
    no hay ningún error que leer, y la tabla, la barra y las cifras muestran
    ese día desde la página 1. Con 01/12 a 05/12 otra vez, todo vuelve a ese
    rango. «azucar» deja solo las ventas con azúcar del rango. «zapatos» dice
    «No hay ventas con «zapatos» del 01/12/2026 al 05/12/2026» y el botón,
    «Ver las ventas del 01/12/2026 al 05/12/2026». «balon» dice «No hay
    ventas con «balon» del 01/12/2026 al 05/12/2026» y «Hay 1 venta con
    «balon» en todas sus ventas»; «Buscar en todas» pasa a Todo, se va el
    campo, y aparece el balón de hoy.

48. Propuesta: con Fechas de un solo día, el Historial muestra ese día entero, de las 00:00 a las 23:59, y lo dice «el 05/12/2026»; con hoy, «hoy»; un día sin ventas lo dice y ofrece vender (pedido del 11-dic-2026)

    Con ventas a las 23:59 del 04/12, a las 00:00, 12:00 y 23:59 del 05/12, a
    las 00:00 del 06/12 y a las 9:10 de hoy: con Desde y Hasta en 05/12/2026
    quedan las tres del 05/12. «zapatos» dice «No hay ventas con «zapatos» el
    05/12/2026» y el botón, «Ver las ventas del 05/12/2026». Con Desde y Hasta
    en hoy, «No hay ventas con «zapatos» hoy» y «Ver las ventas de hoy», como
    con la píldora Hoy; el botón deja la venta de hoy. Con Desde y Hasta en
    08/12/2026, «No hay ventas del 08/12/2026» con su «Ir a vender» (EX-14).

49. Propuesta: con Fechas, tocar un día en Desde o en Hasta vuelve a la página 1, también un Hasta antes que Desde, que lleva Desde a ese día; un día después de hoy está apagado en los dos calendarios, y tocarlo no cambia ni la página ni lo que se ve (EX-29; pedido del 11-dic-2026)

    Con los datos de ejemplo, en Fechas y en la página 3: otro Desde
    (02/12/2026) vuelve a la página 1; en la 2, otro Hasta (09/12/2026),
    también. El 11/12, el día después de hoy, está apagado en los dos
    calendarios: dos toques de verdad sobre él no cambian ni la página, ni lo
    que se ve, ni el rango. Un Hasta antes que Desde lleva Desde a ese día y
    vuelve a la página 1 con sus ventas.

50. Propuesta: lo elegido en Fechas sigue al abrir una venta y volver: Fechas, su Desde y su Hasta, las mismas ventas y la misma página (pedido del 11-dic-2026)

    Con las ventas de diciembre, Fechas del 01/12/2026 al 05/12/2026, en la
    página 2: al abrir una venta desde la tabla y tocar volver, sigue elegido
    Fechas con el campo en «01/12/2026 - 05/12/2026», cerrado, las mismas
    ventas y la barra dice lo mismo. Después, Hasta en 06/12/2026 vuelve a la
    página 1: «1 a 50 de 57 ventas».

51. Propuesta: en el celular, las cinco píldoras del Historial van en una fila, enteras; con Fechas, un solo campo de 48 px o más, y al tocarlo los calendarios flotan encima, sin mover el buscador, las cifras ni la tabla: lado a lado a 1280, y a 768 y a 375 uno solo, Desde, con las píldoras Desde y Hasta arriba; dentro del Historial, sin salirse de la pantalla (EX-08, EX-17, EX-18; pedido del 11-dic-2026)

    A 375 y a 1280, con los datos de ejemplo y Fechas elegida: las cinco
    píldoras van en una fila y cada nombre entra entero en la suya. Hay un
    solo campo, un botón de 48 px o más que se oye «Fechas: 01/12/2026 -
    10/12/2026», sin nada donde escribir, y nada del Historial fuera de la
    tabla pasa el borde de la pantalla. Al tocarlo, el panel flota con su
    sombra, encima de las cifras, y no mueve el buscador, las cifras ni la
    tabla. A 1280 van los dos calendarios lado a lado. A 768 y a 375 va uno
    solo, Desde, con las píldoras «Desde 01/12/2026» y «Hasta 10/12/2026»
    arriba. Las píldoras del período se cuentan en `.periodo > .pildoras`.
    (Hasta las 17:25 medía Desde y Hasta, dos campos lado a lado. Hasta las
    18:45, los calendarios dentro del Historial, empujando lo de abajo, y a
    375 uno encima del otro.)

52. Propuesta: con Fechas y los dos calendarios abiertos, tocar un día en Desde o en Hasta cambia al momento la tabla, las cifras de arriba y la barra de páginas, vuelve a la página 1 y deja los calendarios abiertos (EX-20, EX-29; pedido del 11-dic-2026)

    En la página 2, con el campo tocado y los dos calendarios abiertos: el
    30/11 en Desde y después el 06/12 en Hasta. Tras cada toque, el campo, la
    tabla de la página 1, las cifras de arriba y la barra dicen el rango
    nuevo, y lo que se ve al terminar el toque es igual a lo que se ve
    después: cambia al momento. Los calendarios siguen abiertos.

53. Propuesta: en la computadora, con Fechas, el campo va a la derecha de las píldoras y el buscador baja a la fila siguiente, a todo el ancho; abrir y cerrar los calendarios no mueve el buscador, las cifras de arriba ni la tabla, y el panel queda encima (pedido del 11-dic-2026)

    Pedidos de la persona del 11-dic-2026: «está flotar encima del
    contenido, no hacerlo hacia abajo» y «por qué el input de fechas no se
    pone al lado derecho». A 1280: el campo, a la derecha de las píldoras y a
    su misma altura; el buscador, en la fila siguiente, a todo el ancho.
    Abrir y cerrar no mueve el buscador, las cifras ni la tabla, medidos
    desde la página, y donde el panel se cruza con ellos, lo que se ve es el
    panel. No se sale de la pantalla.

54. Propuesta: en el celular, con Fechas, elegir del 03/12/2026 al 05/12/2026 en el único calendario cambia la tabla y las cifras de arriba; al abrir se ve Desde, tocar un día en Desde pasa solo a Hasta, en el mes de ese día y con el foco en él, y tocar un día en Hasta no cambia de lado (pedido del 11-dic-2026)

    Pedido de la persona del 11-dic-2026: «el responsive en el celular es
    demasiado espacio». Eligió «un calendario con Desde y Hasta arriba». A
    375, con `p.elegirFechas`, del 03/12 al 05/12: la tabla y las cifras
    dicen el rango nuevo. Tocar el 28/11 en Desde deja elegida la píldora
    Hasta, el calendario Hasta en noviembre y el foco en su 28. Tocar un día
    en Hasta no cambia de lado. Las píldoras dicen el rango en cada paso.

## pruebas/reportes.prueba.js

Pantalla `#reportes`, con sus pestañas `#reportes/ventas`, `#reportes/compras`
y `#reportes/mas-vendido`. No escribe en ninguna colección. Si «Lo más vendido»
pasa a B, se lleva las pruebas 28 a 41 y la 71.

Arriba van las cifras, en una franja (`.cifras`: una celda por cifra, cada
una en su `.tarjeta` con su etiqueta, EX-21), y las barras de los siete días,
con su eje, sus líneas de guía y «Ver como tabla». El detalle de cada pestaña
es una tabla de `C.tabla` (EX-29): por día, las anulaciones, por categoría,
los registros de una categoría y Lo más vendido; Cómo le pagaron es la pieza
de la base, `C.tablaPorMedio`, la misma del Historial y de la Caja. Una
columna por dato, con su encabezado, los importes a la derecha y el total al
pie; las tablas que van por páginas (Lo más vendido, Anulaciones y los
registros de una categoría) no llevan pie, y su total va arriba, en una cifra
de un renglón. Por categoría lleva además la columna «Parte», con su barra
y su porcentaje; Lo más vendido no la lleva. La pantalla se registra con
`lista: true`, y sus fechas salen de `C.fecha` («Hoy», «Ayer» o 08/12/2026,
EX-19). (Cambio del 10-dic-2026: antes, el detalle iba en filas sueltas. Y
del mismo día, con la maqueta del ERP como referencia: la franja de cifras, el
eje del gráfico, la columna «Parte», los íconos en mosaico y las pruebas 51
a 59. Y de la revisión final del mismo día: ningún mosaico en ámbar (59), la
hora de la caja con `C.horaFrase` (60), la nota de Por día con sus dos
cuentas (61) y el nombre de Lo más vendido en dos renglones como mucho
(62). Y de la revisión de colores del 11-dic-2026: la caja cerrada sin tono
(59), la pastilla «Anulada» en Anulaciones (63) y los mosaicos chicos con su
tono en Cómo le pagaron (64) y en el Tipo de Por categoría (65). Y de los
pedidos de la persona del 11-dic-2026: Lo más vendido va por páginas (31b);
las cifras de arriba ya no llevan ícono (59, 65), y las de Ventas dicen cada
una su etiqueta, su número y un renglón (3, 4, 5, 9, 12, 15, 20, 22, 36, 36b,
51 y 60). Y de la revisión independiente del 11-dic-2026, parte 2: Cómo le
pagaron con la pieza de la base (M6: 14, 15, 17, 18, 19, 52, 57 y 64); el
total de las tablas por páginas, arriba (M4 y M5: 25, 28, 31b, 47 y 67); un
día con solo anulaciones (M2: 66); las notas de las cifras a la misma altura
(B3: 15 y 36b); «Faltan 2 costos» lleva a Lo más vendido (B4: 36); «Le pagó
a» (B7: 25); la lista de categorías con el idioma del país (B8) y una compra
y un gasto con el mismo nombre de categoría, cada uno en su fila (B9: 68). Y
de la parte 4, el repaso en el visor: Ventas sin ventas empieza por su
mensaje (M10: 43 y 69). Y de las decisiones de la persona del 11-dic-2026,
«Sí, aplícalas»: lo cobrado dice «Restó S/ 20.00 de ventas de antes.» siempre
que en el período se anularon ventas de antes, también en positivo (66); la
nota de la ganancia completa, «Cobrado sin el costo.» (36b), y la caja
abierta sin ventas sigue diciendo lo que debe haber (70). Y del pedido de la
persona del 11-dic-2026, «En lo más vendido me causa confusión la columna
"parte"»: Lo más vendido sin la columna «Parte» (28, 32, 34, 37, 57 y 71). Y
del período «Fechas», del mismo día: Hoy, Semana, Mes y Fechas, de la base,
con Desde y Hasta (10, 48 y 72 a 77); y, desde las 17:25, en un solo campo
que abre los dos calendarios a la vez (10, 72 a 77 y 78).)

1. Propuesta: Reportes abre sin errores en la consola

   Con los 60 días de ejemplo, con la caja prendida y apagada: las tres
   pestañas con cada píldora. La consola no tiene errores.

2. Propuesta EX-22: Reportes es una sola fila del menú, con tres pestañas que van en la dirección

   `#reportes` abre Ventas; Compras va en `#reportes/compras` y, al ir a otra
   pantalla y volver, sigue elegida. El título dice «Reportes», y ninguna
   pestaña tiene fila en el menú ni abre otra.

### Pestaña Ventas

3. RF-REP-04: la tarjeta de Hoy dice lo cobrado y, en un renglón, «12 % más que el jueves pasado»; el lector de pantalla oye además «a la misma hora»

   Hoy S/ 1,284.50, el jueves pasado S/ 1,146.90: dice S/ 1,284.50 y, en un
   solo renglón a 1280 y a 375, «12 % más que el jueves pasado», con su ícono.
   El lector de pantalla oye la frase entera, «…, a la misma hora», que no se
   ve (`.oculto`). La tarjeta tiene una sola `.cifra`. (Pedido de la persona
   del 11-dic-2026: «En reportes en los kpis de ventas los veo cargados»; «Sí,
   acórtalas». Antes decía «Sube 12 % frente al jueves pasado».)

4. RF-REP-04: si baja, lo dice con su porcentaje en el color del texto

   Hoy S/ 980.00: «15 % menos que el jueves pasado», y el lector de pantalla
   oye además «a la misma hora». El texto y el ícono van en el color del
   texto, sin clase ni color de estado. (Antes, «Baja 15 % frente al jueves
   pasado»; cambio del 11-dic-2026, «Sí, acórtalas».)

5. RF-REP-04: sin con qué comparar, lo dice en vez de un porcentaje

   Sin ventas el jueves pasado, y aparte un negocio con cuatro días: dice que
   todavía no hay con qué comparar, sin ningún «%», en un solo renglón también
   a 375 (desde el 11-dic-2026, «Sí, acórtalas»).

6. RF-REP-04: las barras no muestran cifras hasta tocar una, y entonces solo la de ese día

   Siete barras, hoy resaltada y rotulada, sin cifras. Tocar el lunes, o llegar
   a él con el teclado, muestra solo la suya, en un único elemento que cambia.

7. RF-REP-04: con la caja apagada, un día sin ventas no tiene barra y dice «—»

   Sin ventas el martes 8-dic: no hay barra, y al tocar su lugar dice «—»,
   nunca S/ 0.00.

8. RF-REP-04: con la caja prendida, un día con la caja abierta y sin ventas tampoco tiene barra

   El martes 8-dic se abrió y se cerró la caja sin vender: sin barra, y «—» al
   tocar su lugar.

9. RF-REP-04: la píldora Mes cambia la cifra y su comparación al mes en curso

   Del 1 al 10-dic S/ 12,600.00, del 1 al 10-nov S/ 12,000.00: se ve «5 % más
   que el mes pasado», y el lector de pantalla oye además «en los mismos días
   y hasta la misma hora» (prueba 51). Mes queda rellena en tinta; las otras,
   sueltas. (Antes se veía «Sube 5 % frente a los mismos días del mes pasado»;
   cambio del 11-dic-2026, «Sí, acórtalas».)

10. RF-REP-04: las píldoras son radios de 48 px que se eligen con el teclado

    Hoy, Semana, Mes y Fechas son radios nativos de un grupo, de 48 px de
    alto; las flechas eligen. La marca se mueve solo con `transform`, en 200 ms
    o menos, y con «reducir movimiento» cambia sin desplazarse (EX-17). (Pedido
    de la persona del 11-dic-2026, el período «Fechas»: antes eran tres
    radios.)

11. RF-REP-04: con Mes, las barras siguen siendo los últimos siete días

    Al elegir Mes, las barras siguen del viernes 4 al jueves 10-dic.

12. RF-REP-04: el jueves, Semana suma de lunes a jueves y se compara con los mismos días de la pasada

    Del 7 al 10-dic, S/ 5,040.00; del 30-nov al 3-dic, S/ 4,800.00: se ve «5 %
    más que la semana pasada», y el lector de pantalla oye además «en los
    mismos días y hasta la misma hora». (Antes se veía «Sube 5 % frente a los
    mismos días de la semana pasada»; cambio del 11-dic-2026.)

13. RF-REP-04: el día en que empieza la semana es un dato del país

    Con el domingo en `datos.js`, Semana suma también el domingo 6-dic
    (S/ 600.00): S/ 5,640.00, sin tocar `reportes.js`.

14. RF-REP-02: con la caja apagada, Ventas muestra lo cobrado por medio, sin turnos, aperturas ni cierres

    Hoy: S/ 120.00 (S/ 50.00 en efectivo y S/ 70.00 por Yape), S/ 10.00 en
    efectivo y S/ 15.00 por Plin. «Cómo le pagaron» es la pieza de la base
    (`C.tablaPorMedio`), abierta, con las mismas columnas que en el Historial
    (Medio de pago, Ventas y Cobrado): Efectivo, 2, S/ 60.00; Yape, 1,
    S/ 70.00; Plin, 1, S/ 15.00 (EX-23). Transferencia, que no se usó, no tiene
    fila. Al pie, 3 ventas y S/ 145.00: la venta cobrada con dos medios cuenta
    en los dos, y una sola vez al pie. Nada nombra la caja. (Revisión
    independiente del 11-dic-2026, parte 2, M6: antes Reportes armaba su
    propia tabla, con las columnas Medio de cobro, Ventas, Parte y Lo cobrado,
    y una fila con «—» por cada medio prendido sin usar.)

15. RF-REP-02: con la caja abierta, Ventas muestra lo cobrado por medio y además la caja del día

    Las mismas ventas en la caja abierta: por medio, igual. La tarjeta de la
    caja dice «Debe haber en la caja» y S/ 160.00, sin la hora en que se
    abrió, que está en la Caja: un solo monto, una sola `.cifra` (EX-21; el
    fondo de S/ 100.00 ya va dentro de los S/ 160.00). Su nota es solo el
    enlace «Ver la caja», a la altura de las demás notas, subrayado y de 48 px
    de toque (EX-18). (Revisión independiente del 11-dic-2026, parte 2, B3:
    antes el enlace iba al pie de la celda, más abajo que las otras notas, y
    la prueba pedía «sin nota».) (Cambio del 10-dic-2026:
    antes decía también el fondo, otro monto en la misma tarjeta, y el enlace
    medía 25 px. Pedido de la persona del 11-dic-2026, «Sí, acórtalas»: antes
    decía «Efectivo en la caja», la nota «Lo que debe haber. Abierta hoy a las
    8:00 a. m.» y el enlace «Ver la caja y sus cierres».)

16. RF-REP-02: con la caja prendida, una caja sin cerrar de un día anterior queda pendiente

    La caja sigue abierta desde ayer a las 8:00: Hoy dice que falta cerrarla.
    Con la caja apagada no hay pendientes (prueba 14).

17. RF-REP-02: lo anulado va aparte con su motivo y se resta el día en que se anuló

    Con las ventas de la prueba 14, una del lunes de S/ 20.00 por Plin se anula
    hoy: Hoy dice S/ 125.00 y la anulación va aparte, en su tabla: venta,
    con la pastilla «Anulada» debajo del número (prueba 63), fecha con la
    hora debajo en la misma celda, motivo y lo devuelto, y su fila abre la
    venta. En Cómo le pagaron, Plin dice −S/ 5.00 y, bajo su nombre, «Restó 1
    devolución» (lo devuelto, S/ 20.00, está en Anulaciones: en la columna del
    nombre no va un importe, EX-29). La barra del lunes no cambia. Da lo mismo
    con la caja prendida. (Revisión independiente del 11-dic-2026, parte 2,
    M6: antes decía «Devolvió S/ 20.00» bajo el importe, y «—» en la columna
    Parte, que la pieza de la base no lleva.)

18. RF-CAJ-01: un medio que agrega el dueño aparece en lo cobrado por medio

    «Tarjeta», agregada hoy y sin ventas, no tiene fila: Cómo le pagaron
    nombra solo los medios que se usaron (EX-23, como el Historial y la Caja).
    Tras cobrar S/ 21.00 con ella, dice 1 venta y S/ 21.00, va después de los
    de fábrica, y la cifra de Hoy la suma. (Revisión independiente del
    11-dic-2026, parte 2, M6: antes tenía su fila con «—» en cada columna, y
    su parte.)

19. RF-CAJ-01: un medio apagado sigue en los días en que se usó

    Plin cobró S/ 15.00 el lunes y se apaga hoy: Hoy no lo nombra, porque no se
    usó hoy; con Semana sale con 1 venta y S/ 15.00, y dice «Apagado» con su
    ícono bajo el nombre (EX-18). (Desde el 11-dic-2026, M6, sin la columna
    Parte.)

### Pestaña Compras

20. Propuesta: con la caja apagada, Compras suma lo pagado en el período, sin turnos

    Hoy, «Mercadería» de S/ 250.00 en efectivo y «Luz» de S/ 80.00 por Yape, sin
    turno: S/ 330.00 y, en un renglón a 1280 y a 375, «10 % más que el jueves
    pasado» (S/ 300.00), en el color del texto; el lector de pantalla oye
    además «a la misma hora». La tarjeta tiene una sola `.cifra`. (Antes, «Sube
    10 % frente al jueves pasado»; cambio del 11-dic-2026, «Sí, acórtalas».)

21. Propuesta: con la caja abierta, Compras suma lo pagado con la caja y fuera de ella

    La mercadería salió de la caja abierta, con su turno, y la luz, por Yape,
    sin turno: dice S/ 330.00 igual.

22. Propuesta: Semana y Mes cambian lo pagado y su comparación

    Con Mes, S/ 850.00 en compras y S/ 210.00 en gastos dicen S/ 1,060.00,
    «6 % más que el mes pasado» (del 1 al 10-nov); con Semana, del 7 al 10-dic,
    «65 % más que la semana pasada» (del 30-nov al 3-dic). El lector de
    pantalla oye además «en los mismos días y hasta la misma hora».

23. Propuesta: sin con qué comparar, lo dice

    Sin compras ni gastos el jueves pasado: dice que todavía no hay con qué
    comparar, sin ningún «%».

24. Propuesta: la lista va por categoría, de mayor a menor, y dice si es compra o gasto

    Con Mes, la tabla con las columnas Categoría, Tipo, Parte y Lo pagado:
    «Mercadería», Compra, 80 %, S/ 850.00; «Luz», Gasto, 17 %, S/ 180.00;
    «Movilidad», Gasto, 3 %, S/ 30.00. Al pie, S/ 1,060.00.

25. Propuesta: tocar una categoría muestra sus registros del período y cada uno abre su ficha

    Tocar la fila de «Mercadería» abre debajo la tabla de sus compras del mes,
    con las columnas Fecha, Le pagó a, Medio de pago y Monto, sin fila de
    total: lo pagado, S/ 850.00, va arriba de la tabla, en una cifra de un
    renglón y sin ícono. La dirección pasa a
    `#reportes/compras/compra/Mercadería`, con su tipo. Se abre una categoría a
    la vez. En «Luz», el recibo sin proveedor dice «—». Tocar un registro lleva
    a `#gastos/<id>`. (Revisión independiente del 11-dic-2026, parte 2: la
    columna se llama como en Gastos y compras, donde se anota, B7, antes
    «Proveedor»; el total va arriba porque la tabla va por páginas, M5; y la
    dirección lleva el tipo, B9, antes `#reportes/compras/Mercadería`.)

26. Propuesta: lo anulado no cuenta

    Una compra «Mercadería» de S/ 40.00 con `situacion` `anulado`, y un gasto
    con `estado` `eliminado`: no cuentan en la cifra ni en su categoría.

27. Propuesta: un período sin compras ni gastos dice «—» y ofrece registrar una compra o un gasto

    Hoy sin nada: la cifra dice «—», nunca S/ 0.00, y la lista ofrece registrar
    una compra o un gasto, que lleva a `#gastos` (EX-14).

### Pestaña Lo más vendido

En un negocio sin tallas ni colores, cada producto es un modelo (RF-REP-08).

28. RF-REP-08: la lista va de más a menos unidades, con el nombre de hoy, las unidades y lo cobrado

    Hoy, la tabla con las columnas Producto, Unidades, Ganancia aproximada y
    Lo cobrado, al final para que en el celular quede a la vista: «Pan
    francés», 40, S/ 12.00; «Gaseosa 500 ml», 12, S/ 30.00; «Huevo», 12,
    S/ 7.20; «Balón de gas 10 kg», 2, S/ 120.00. Cada fila, cuatro celdas:
    ninguna dice su parte de lo cobrado (pedido de la persona del 11-dic-2026,
    «En lo más vendido me causa confusión la columna "parte"», prueba 71;
    antes, entre la ganancia y lo cobrado, la columna «Parte», con el balón en
    71 %). Sin fila de total: arriba
    de la tabla, «Unidades vendidas», 66, en una cifra de un renglón y sin
    ícono; lo cobrado, S/ 169.20, está en la cifra de la pestaña Ventas.
    (Pedido de la persona del 11-dic-2026: «Que tan necesario es ese total al
    final, ya que en los kpis está, y hay que hacer paginados en las tablas»,
    y después «Sí, hazlo». Revisión independiente, parte 2, M4: antes el pie
    decía 66 y S/ 169.20, y en la página 2 se leía como el total de esa
    página.)

29. Propuesta: con empate en unidades va primero el que cobró más

    «Gaseosa 500 ml» y «Huevo» venden 12: va primero la gaseosa, que cobró
    S/ 30.00, y después el huevo, con S/ 7.20.

30. RF-REP-08: se puede ordenar por lo cobrado

    Ordenada por lo cobrado: balón, gaseosa, pan y huevo.

31. RF-REP-08: Semana y Mes cambian el período de la lista

    Con Semana suma del 7 al 10-dic; con Mes, del 1 al 10-dic. Lo vendido el
    30-nov no sale en ninguna de las dos.

31b. Propuesta EX-29: con 60 productos vendidos, Lo más vendido va por páginas con la barra de la base («1 a 50 de 60 productos»), sin fila de total y con sus unidades arriba; la página sigue al abrir un producto y volver, y vuelve a la 1 al cambiar el orden o el período

    Una venta de hoy con 60 productos, de 100 unidades a 41. La página 1 tiene
    los 50 que más se vendieron; al pie de la tabla, la barra de la base dice
    «1 a 50 de 60 productos», con «Anterior» desactivado y «Siguiente», de 48
    px. La tabla no tiene fila de total: arriba, «Unidades vendidas» suma los
    60, 4,230, y sigue diciendo 4,230 en la página 2 (M4, 11-dic-2026; antes
    el pie se quedaba «por ahora»).
    «Siguiente» trae los 10 que siguen, «51 a 60 de 60 productos», con
    «Siguiente» desactivado; el foco va a la tabla y el lector de pantalla oye
    la página. Al abrir un producto de la página 2 y volver, sigue en la 2.
    Otro orden vuelve a la 1, y otro período también. (Pedido de la persona
    del 11-dic-2026: «hay que hacer paginados en las tablas»; «Sí, hazlo».
    Antes la tabla traía todos.)

32. Propuesta: el nombre es el de hoy aunque se vendiera con otro

    «Gaseosa 500 ml» pasa a «Gaseosa personal» a mitad del día: una sola fila,
    con el nombre nuevo y las unidades de antes y de después.

33. Propuesta: un producto desactivado que se vendió sigue en la lista

    «Agua sin gas 625 ml» se vendió hoy y después se desactivó: sigue en la
    lista, con su nombre.

34. Propuesta: cada fila dice su ganancia aproximada en su columna

    «Arroz 1 kg»: 10 vendidos a S/ 4.80 con costo S/ 3.90. Su fila dice la
    ganancia aproximada, S/ 9.00, y lo cobrado, S/ 48.00, sin su parte (prueba
    71; antes pedía también «100 %» entre las dos). Tocarla abre el producto,
    `#productos/<id>`.

35. RF-REP-01: la ganancia usa el costo congelado de cada línea, no el de hoy

    Después de esas ventas, el costo del arroz pasa a S/ 4.10 en `productos`: la
    ganancia sigue en S/ 9.00.

36. RF-REP-01: si a una línea le falta el costo, la ganancia dice que está incompleta

    «Leche fresca 1 L»: 4 vendidas sin costo y 6 después de ponerle S/ 4.40.
    Su fila dice «Incompleta», con su ícono; la tabla no tiene fila de total,
    y arriba van las unidades, nunca una ganancia como total. La cifra de
    Ventas da lo que se sabe, S/ 6.60 (las 6 con costo), con la insignia
    «Incompleta» y su ícono junto a ella. La nota es un enlace corto, «Falta 1
    costo», que lleva a Lo más vendido (`#reportes/mas-vendido`) del mismo
    período: con Semana elegida, abre con Semana, y ahí la fila de la leche
    dice «Incompleta». El lector de pantalla oye en el mismo enlace a qué
    producto le falta el costo. (Revisión independiente del 11-dic-2026, parte
    2, B4: antes llevaba a Productos, tal como quedó la última vez, sin decir
    cuáles; y M4: antes el pie decía «Incompleta».) (Cambio del 10-dic-2026:
    antes la palabra «Incompleta» ocupaba el lugar de la cifra. Pedido de la
    persona del 11-dic-2026, «Sí, acórtalas»: antes la nota nombraba a la vista
    los productos sin costo.)

36b. Propuesta EX-30: las cifras de Ventas dicen su etiqueta, su número y un solo renglón: a 1280, de la misma altura y con sus notas a la misma altura; a 375, ninguna nota, comparación, insignia ni enlace pasa de un renglón; la ganancia completa dice «Cobrado sin el costo.» y la incompleta, «Faltan 2 costos»

    Con la caja abierta, una venta anulada y dos productos sin costo, y aparte
    sin caja y con todo su costo: a 1280, las cifras van en una fila y miden lo
    mismo, y sus notas o comparaciones empiezan a la misma altura (las cuatro
    con la caja; sin caja, las dos que llevan nota), también cuando en una
    celda angosta «Incompleta» baja bajo el monto; a 375, ninguna nota,
    comparación, insignia «Incompleta» ni enlace «Ver la caja» pasa de un
    renglón. La ganancia completa dice «Cobrado sin el costo.», a 1280 y a 375.
    Con dos sin costo, «Faltan 2 costos», a Lo más vendido, y el lector de
    pantalla oye cuáles. (Pedido de la persona del 11-dic-2026: «En reportes en
    los kpis de ventas los veo cargados»; «Sí, acórtalas». Revisión
    independiente del 11-dic-2026, parte 2, B3: antes las notas quedaban a tres
    alturas, 393, 406 y 414 px, y la prueba no medía la insignia ni el enlace.
    Decisión de la persona del 11-dic-2026, «Sí, aplícalas»: «Lo cobrado menos
    lo que costó.» si entraba en un renglón a 375, y si no, el texto más
    cercano. Ahí la nota tiene 139 px: esa frase mide 202, «Cobrado menos lo
    que costó.» 185 y «Cobrado menos costo.» 143; «Cobrado sin el costo.», 134.
    Antes la prueba no pedía el texto, y la nota decía «Venta menos costo.».)

37. RF-REP-08: lo anulado se resta el día del reverso, no el de la venta

    El lunes, 5 gaseosas; hoy, 12, y se anula una venta del lunes de 2: Hoy dice
    10 y S/ 25.00; Semana, 15 y S/ 37.50.

38. RF-REP-01: la ganancia de lo anulado sale el día del reverso

    En la prueba 37, la ganancia de Hoy es S/ 8.00: las 12 de hoy menos las 2
    anuladas, a S/ 0.80 cada una, con su costo congelado.

39. RF-REP-08: un producto con todo anulado no aparece

    Un «Aceite vegetal 1 L» vendido y anulado hoy no sale en Hoy, en Semana ni
    en Mes.

40. RF-REP-08: un producto que en el período no suma ninguna unidad no aparece

    Un aceite vendido el 30-nov se anula hoy: no sale en Hoy, en Semana ni en
    Mes, nunca con unidades negativas. Ventas sí resta hoy lo devuelto (prueba 17).

41. Propuesta: sin ventas en el período, la lista lo dice sin ceros

    Hoy sin ventas: dice que todavía no hay ventas en ese período y ofrece
    «Vender» (EX-14). Ninguna fila dice 0 ni S/ 0.00, y no hay filas vacías.

### En las tres pestañas

42. Propuesta EX-21: ninguna tarjeta de Reportes tiene más de una cifra

    En cada pestaña y con cada píldora, cada tarjeta tiene a lo sumo un
    elemento `.cifra`; la comparación no lo lleva.

43. Propuesta EX-19: los importes y los datos que faltan salen del formateador

    Todo importe se lee como «S/ 1,284.50», y todo dato que falta es «—» en el
    color del texto apagado. Ninguna pestaña sin datos dice S/ 0.00. (Desde la
    revisión del 11-dic-2026, parte 4, M10, el «—» se mira en la cifra de
    Compras: Ventas sin ventas ya no dibuja cifras, prueba 69.)

44. Propuesta: Reportes no escribe en ninguna colección

    Se recorren las tres pestañas, sus píldoras y cada fila que se toca: las
    ocho colecciones quedan iguales.

45. Propuesta: Reportes no habla de stock

    Ninguna pestaña dice stock, inventario, existencias ni agotado (decisión 2).

46. Propuesta EX-20: con los 60 días de ejemplo, cada pestaña y cada píldora responden en 200 ms o menos

    Se mide desde el toque hasta que cambian la cifra y la lista.

### Las tablas

47. Propuesta EX-29: el detalle de cada pestaña es una tabla con encabezados, los importes a la derecha y el principal al final; el total va al pie en las tablas completas y, en las que van por páginas, arriba, en su cifra

    Con los datos de ejemplo, a 1280 y a 375 px, en las tres pestañas, con
    cada píldora y con una categoría abierta: cada tabla es de `C.tabla`, con
    un encabezado por columna y una celda por columna en cada fila, los
    importes y sus encabezados a la derecha. Las tablas completas llevan el
    total al pie; las que van por páginas (Lo más vendido, Anulaciones y los
    registros de una categoría) no llevan pie, y su total va arriba de la
    tabla, en su cifra de un renglón. La última columna es el importe
    principal (lo cobrado, lo pagado, lo devuelto o el monto; en Cómo le
    pagaron, «Cobrado», el de la pieza de la base), que en el celular queda
    fija a la vista. (Revisión independiente del 11-dic-2026, parte 2, M4, M5
    y M6: antes pedía el total al pie en todas.) Sin filas
    sueltas ni días como títulos de grupo. La pantalla dice `lista: true`.
    La tabla de «Ver como tabla» se dibuja solo al abrirla (prueba 56).

48. RF-REP-02: con Semana y Mes, la tabla por día dice lo cobrado de cada día, con lo anulado el día en que se anuló

    El lunes 7, S/ 100.00 y S/ 50.00; el miércoles 9, S/ 30.00 y se anula la
    de S/ 50.00; hoy, S/ 20.00. Con Semana, las columnas Fecha, Ventas y Lo
    cobrado: Hoy, 1, S/ 20.00; Ayer, 1, −S/ 20.00 y debajo «Anuló S/ 50.00»;
    07/12/2026, 2, S/ 150.00. El martes sin nada no sale. Al pie, 4 y
    S/ 150.00, lo mismo que la cifra. Con Hoy no hay tabla por día: es la
    cifra de arriba. Tampoco con un período de un solo día, como Fechas de un
    día o Semana un lunes (desde el período «Fechas», 11-dic-2026; antes, con
    Semana un lunes salía una tabla de una fila). Esta tabla cuenta cada
    venta el día en que se hizo, también la que después se anuló, y lo dice
    en su nota (prueba 61): la
    venta queda intacta (RF-REV-01) y lo anulado se resta el día del reverso
    (RF-REP-01), así que lo de un día que ya pasó no cambia, como pide
    RF-REP-08 para Lo más vendido.
    Cómo le pagaron y la cifra «Ventas» cuentan solo las que siguen en pie
    (prueba 52).

### Exportar todo

Lo pide el encargo de los módulos de A (RF-REP-03).

49. RF-REP-03: Exportar todo descarga un .zip con un CSV por colección, en UTF-8 con BOM y montos con dos decimales

    Un .zip sin comprimir con ventas (una fila por línea), cobros, reversos,
    gastos, turnos, movimientos y productos, cada uno en UTF-8 con BOM. Los
    montos, en soles con dos decimales («4.80»), y la fecha con la hora del
    país («2026-12-10 08:00»). Un motivo con comas y comillas no rompe las
    columnas.

50. RF-REP-03: se exporta también sin datos y en cualquier pestaña

    Desde «Empezar de cero», el botón está en las tres pestañas y siempre
    descarga.

### Lo que pidió el rediseño del 10-dic-2026

Con la maqueta del ERP como referencia de diseño. En el archivo, cada una va
junto a las de su tema; aquí van juntas para no cambiar los números de arriba.

51. RF-REP-04: el período anterior se corta a la misma hora, con Hoy, Semana y Mes

    Son las 10:00. Hoy S/ 100.00; el jueves pasado, S/ 100.00 a las 9:00 y
    S/ 900.00 a las 15:00: se ve «Igual que el jueves pasado», y el lector de
    pantalla oye «Igual que el jueves pasado, a la misma hora». Semana, del
    30-nov al 3-dic hasta las 10:00 («Igual que la semana pasada, en los mismos
    días y hasta la misma hora»), y Mes, del 1 al 10-nov hasta las 10:00, igual.
    Compras compara igual. Antes un día a medias se comparaba con un día
    entero. (Pedido del 11-dic-2026, «Sí, acórtalas»: antes se veía «Sin cambio
    frente al jueves pasado a la misma hora».)

52. RF-REP-02: «Cómo le pagaron» cuenta solo las ventas que no se anularon, y dice que una venta con dos medios cuenta en los dos

    Las ventas de la prueba 14 y una de S/ 30.00 en efectivo, anulada hoy:
    Efectivo cuenta 2 ventas, como el Historial, lo cobrado resta lo devuelto
    (S/ 60.00) y bajo su nombre dice «Restó 1 devolución». Al pie, 3 y
    S/ 145.00. La nota, la de la base, dice que una venta con dos medios cuenta
    en los dos; la cifra «Ventas» de la franja también dice 3. Sin nada que
    aclarar, no hay nota. (Revisión independiente del 11-dic-2026, parte 2,
    M6: antes la nota decía además «Las ventas anuladas no se cuentan.» y
    «Devolvió S/ 30.00» iba bajo el importe. Que la anulada no cuenta se
    sigue pidiendo: Efectivo dice 2 y el pie, 3.)

53. Propuesta: al tocar una categoría, sus registros quedan a la vista, en la computadora y en el celular

    A 375 y a 1280 px, con Mes, tocar «Luz» deja el título de sus registros
    dentro de lo que se ve, sin que la persona baje. La fila abierta queda
    marcada y su enlace dice `aria-expanded="true"`.

54. Propuesta EX-21: las cifras de arriba van en una franja, cada una en su tarjeta con su etiqueta, todas del mismo alto

    Ventas: Lo cobrado, Ganancia aproximada, Ventas y, con la caja prendida,
    Debe haber en la caja (hasta el 11-dic-2026, «Efectivo en la caja»); sin
    la caja, tres. Cada una en su `.tarjeta`, con una
    sola `.cifra` y su etiqueta, en una fila y del mismo alto. Compras: lo que
    compró y gastó, Compras y Gastos, ninguna estirada a todo el ancho.

55. Propuesta RF-REP-04: el gráfico de los siete días lleva eje con líneas de guía, la fecha de cada día y el mejor día, sin cifras

    Cinco líneas de guía y el eje 0, 200, 400, 600 y 800, en soles redondos y
    sin el símbolo. Debajo de cada barra, su fecha de `C.fecha` («Ayer» para
    ayer); hoy dice «Hoy». Arriba, «El mejor día fue el sábado 05/12/2026», sin
    su cifra: ninguna cifra antes de tocar una barra. En el celular, solo el
    día de la semana.

56. Propuesta EX-29: «Ver como tabla» muestra los siete días en una tabla, solo cuando se abre

    Cerrada, no hay tabla. «Ver como tabla» mide 48 px. Abierta, una tabla de
    `C.tabla` con Fecha y Lo cobrado, del más nuevo al más viejo, «—» los días
    sin ventas y el total al pie.

57. Propuesta EX-29: Por categoría dice la parte de cada fila con su barra, y en el celular bajo el nombre; Cómo le pagaron y Lo más vendido no la llevan

    A 1280 px, la columna «Parte» se ve; a 375 px se esconde y la parte baja
    bajo el nombre, en la columna fija. Una sola parte por fila, y la barra
    mide lo que dice su porcentaje. En Compras, una tabla con la columna; en
    Ventas y en Lo más vendido, ninguna, y ninguna parte bajo un nombre:
    Cómo le pagaron es la pieza de la base, que no la lleva (prueba 14), y
    Lo más vendido la dejó (prueba 71). (Revisión independiente del
    11-dic-2026, parte 2, M6: antes la pedía también en Cómo le pagaron.
    Queda propuesto agregarla en la base, para las tres pantallas. Pedido de
    la persona del 11-dic-2026, «En lo más vendido me causa confusión la
    columna "parte"»: antes la pedía también en Lo más vendido, y la prueba
    se llamaba «Cómo le pagaron, Por categoría y Lo más vendido dicen la
    parte de cada fila…».)

58. Propuesta: en el celular, Exportar todo va al lado del título, las píldoras ocupan el ancho y cada nota se separa de su tabla

    A 375 px, «Exportar todo» queda en la fila del título, de su ancho y de
    48 px de alto; Hoy, Semana y Mes ocupan el ancho de la página; la nota de
    las anulaciones queda a 12 px de su tabla.

59. Propuesta EX-30: ninguna cifra de la franja lleva ícono (la etiqueta dice qué es), y cada medio de cobro lleva su ícono

    En Ventas y en Compras, sin la caja y con ella (cerrada y abierta), en
    claro y en oscuro, ninguna cifra de la franja lleva ícono: lo que es lo
    dice su etiqueta. La flecha de la comparación no cuenta: es parte de su
    frase. En Cómo le pagaron, cada medio lleva su ícono delante del nombre,
    el de la base, sin mosaico (64). (Pedido de la persona del 11-dic-2026:
    «Y si son necesarios los iconos en los kpis?»; «Sí, quítalos». La etiqueta
    ya dice qué es cada cifra, el ícono ocupaba unos 44 px por tarjeta en el
    celular y la referencia no lo usa. Antes cada cifra llevaba su ícono en
    mosaico, con el tono de lo que cuenta, y la prueba medía que ninguno
    tuviera el tono del ámbar, en claro y en oscuro.)

60. Propuesta: la hora de la caja va en la frase como la dice C.horaFrase, «a la 1:05», igual que en la Caja (EX-19)

    Con la caja abierta ayer a la 1:05 p. m., el pendiente dice «Falta cerrar
    la caja que abrió ayer a la 1:05 p. m.», nunca «a las 1:05». Las palabras
    de delante las da `C.horaFrase` (`D.paises`, `hora.frase`), no la
    pantalla. Con la caja abierta hoy a la 1:05 a. m., la tarjeta de la caja no
    dice ninguna hora: está en la Caja. (Pedido de la persona del 11-dic-2026,
    «Sí, acórtalas»: antes la tarjeta decía «Abierta hoy a la 1:05 a. m.», con
    un solo punto al final.)

61. RF-REP-02: la tabla por día dice cuántas anuladas cuenta y cuántas ventas quedan sin ellas, como la cifra Ventas

    De la revisión final del 10-dic: «Ventas» decía 220 y el total de Por día,
    222. Con los datos de la prueba 48 y Semana, el total de Por día dice 4 y
    «Ventas», 3; la nota, justo debajo del total (de 8 a 16 px), dice que
    cuenta también la venta que después se anuló y que sin ella quedan 3, como
    dice «Ventas». Con otra anulada y Mes, 5 y 3, en plural: «las 2 ventas que
    después se anularon». Con una sola en pie, «sin ella queda 1, como dice
    «Ventas»». Con todas anuladas, «Ventas» dice «—» y la nota dice «sin ella
    no queda ninguna», sin nombrar «Ventas». Sin anuladas en el período, no
    hay nota.

62. Propuesta: en el celular, el nombre de cada producto de Lo más vendido va en dos renglones como mucho, como en las demás tablas (EX-29)

    Pedido de la base del 10-dic: el nombre llegaba a tres renglones. A 375,
    con un producto de nombre largo y otro corto vendidos hoy, cada nombre va
    en `.tabla__nombre`, como el que envuelve `C.tabla`: el largo en dos
    renglones, con «…», y el corto en uno. El nombre entero sigue en la
    página, para quien la lee con un lector de pantalla.

### Color con sentido: la revisión de colores del 11-dic-2026

El mismo tono dice lo mismo en toda la maqueta (`C.mosaico`): verde lo que
entra a la caja, índigo lo cobrado en una cuenta o un aplicativo, amarillo
lo que sale, rojo lo anulado y azul lo demás. Las tablas de registros (el
Historial, Gastos y compras y los registros de una categoría) quedan neutras.
El índigo reemplazó al celeste el 11-dic-2026, cuando lo aprobó la persona
(«Los dos»): en oscuro, el celeste quedaba a 2 grados del azul. Va en el
bloque de la propuesta de tokens, al comienzo de `estilo.css`.

63. Propuesta: en Anulaciones, cada venta lleva junto a su número la pastilla «Anulada» del Historial, con su ícono y su palabra, fuera del enlace y sin cortarse (EX-18)

    Con las ventas de la prueba 14, la del lunes (N.º 4) y una de hoy
    (N.º 5), las dos anuladas hoy: cada fila lleva su número, que es el enlace
    a su venta, y debajo la pastilla `.insignia--anulada` con su ícono y la
    palabra «Anulada», fuera del enlace y con los mismos colores que la que
    dibuja el Historial con los mismos datos. A 1280 y a 375, en claro y en
    oscuro, la pastilla cabe entera en su celda.

64. Propuesta: en Cómo le pagaron, cada medio lleva su ícono como en el Historial y en la Caja (la pieza de la base): el de C.iconoDelMedio, delante del nombre y en su tinta, sin mosaico; las columnas son las del Historial y la fila no crece

    Con las ventas de la prueba 14 y sin caja, a 1280 y a 375, en claro y en
    oscuro, se compara con lo que dibuja el Historial (`#ventas`) con los
    mismos datos: las mismas columnas; una fila por medio con que se cobró,
    Efectivo, Yape y Plin, en su orden y con su nombre entero; delante de
    cada nombre, el ícono de su medio (`C.iconoDelMedio`), en la tinta del
    nombre como en el Historial; ningún `.icono-mosaico`; y cada fila mide lo
    que `--size-table-row`. (Revisión independiente del 11-dic-2026, parte 2,
    M6: antes pedía el ícono en un mosaico chico con el tono de dónde cae,
    «como en la franja del Historial», que ya no muestra medios, y en el
    celular el ícono suelto en el color de su tono; el texto había quedado
    viejo.)

65. Propuesta: en Por categoría, la columna Tipo lleva el ícono de su tipo con su tono, el mismo de las filas de la pantalla Gastos y compras: la compra en azul y el gasto en amarillo; las cifras de arriba no llevan ícono en ninguna de las dos; los registros de una categoría quedan neutros

    Con las compras y los gastos de las pruebas 22 y 24, y Mes, a 1280 y a
    375, en claro y en oscuro: Mercadería dice «Compra» con su ícono en azul, y
    Luz y Movilidad dicen «Gasto» en amarillo. Esos íconos y tonos son los que
    dibujan las filas de la tabla de Gastos y compras para cada tipo: si esa
    pantalla los cambia, Reportes también. Ninguna cifra de arriba lleva
    ícono, ni en Reportes ni en Gastos y compras. Al tocar Luz, sus registros
    no llevan ningún mosaico. (Pedido de la persona del 11-dic-2026, «Sí,
    quítalos»: antes se comparaba con el mosaico de cada tipo en las dos
    franjas.)

### La revisión independiente del 11-dic-2026

La parte 2 revisó el Historial, Reportes, Gastos y Productos; la parte 4 fue
el repaso en el visor. Lo que cambió en las pruebas de arriba está dicho en
cada una; estas son las nuevas.

66. RF-REP-01: si en el período se anularon ventas de antes, lo cobrado lo dice en su nota, «Restó S/ 20.00 de ventas de antes.», en negativo y en positivo, en un renglón y sin porcentaje; sin ventas de antes anuladas, vuelve la comparación

    Ayer a las 18:00, una venta de S/ 20.00; hoy a las 9:00 se anula, y hoy no
    hay otra venta. El jueves pasado, S/ 100.00. A 1280 y a 375, «Lo cobrado
    hoy» dice −S/ 20.00 y, en un renglón, «Restó S/ 20.00 de ventas de
    antes.», sin «%», «más que» ni «menos que». Con una venta de S/ 150.00 hoy,
    dice S/ 130.00 y la misma nota, sin comparación; con S/ 1,284.50 anulados
    y S/ 2,000.00 vendidos hoy, S/ 715.50 y «Restó S/ 1,284.50 de ventas de
    antes.». Todo, sin caja y con la caja abierta, que a 1280 pone cuatro
    cifras en la fila. Con Semana, la venta de ayer es de la misma semana: sin
    nota, S/ 150.00 y «50 % más que la semana pasada». (M2: antes salía
    «120 % menos que el jueves pasado». Decisión de la persona del
    11-dic-2026, «Sí, aplícalas»: Reportes resta lo anulado el día en que se
    anula y el Historial no cuenta la venta anulada, así que las dos cifras no
    coinciden; la nota lo explica siempre que pasa, con un solo texto para el
    negativo y el positivo. En positivo va la nota y no la comparación, porque
    la cifra lleva un solo renglón (36b): la nota explica por qué no coincide
    con el Historial, que sin ella parece un error, y el porcentaje mezclaría
    lo vendido hoy con lo devuelto de otro día. Antes la prueba pedía
    «Devolvió S/ 20.00 de ventas de antes.» solo en negativo y, en positivo,
    «30 % más que el jueves pasado» sin nota.)

67. Propuesta EX-29: Anulaciones y los registros de una categoría van por páginas con la barra de la base, sin fila de total y con su total arriba; cada barra cambia solo su tabla, y vuelve a la página 1 al cambiar el período o la categoría

    60 ventas anuladas del 7 al 10-dic y, aparte, 60 compras de Mercadería de
    S/ 20.00 y 2 recibos de Luz. En Anulaciones, con Mes: «1 a 50 de 60
    anulaciones», 50 filas, sin pie, y arriba «Lo devuelto» con la suma de
    las 60; ni Cómo le pagaron ni Por día llevan barra de páginas.
    «Siguiente» trae «51 a 60 de 60 anulaciones», 10 filas, con el foco en la
    tabla y el anuncio; Semana vuelve a la 1. En Compras, con Mes, Mercadería:
    «1 a 50 de 60 pagos» y arriba «Lo pagado», S/ 1,200.00; «Siguiente» pasa
    a la 2; Luz no tiene barra; volver a Mercadería abre en la 1, y otro
    período también. Cada barra dice su clave en el evento «paginar» y
    Reportes cambia solo esa tabla. (M5: antes iban enteras, con su fila de
    total.)

68. Propuesta: Por categoría no junta una compra y un gasto que tienen el mismo nombre de categoría, cada uno abre solo lo suyo, y la franja nombra las categorías con la lista del idioma del país («Mantenimiento, Luz e Internet»)

    Con Mes: una compra de Mantenimiento de S/ 120.00 a «Ferretería Central»,
    un gasto de Mantenimiento de S/ 90.00 al «Gasfitero», Luz S/ 80.00 e
    Internet S/ 60.00. Por categoría tiene dos filas de Mantenimiento, una
    Compra y otra Gasto, cada una con su monto y su parte. La nota de la
    cifra Gastos dice «Mantenimiento, Luz e Internet», igual que
    `Intl.ListFormat` con el idioma del país (`C.negocio().idioma`), que sabe
    que «y» pasa a «e» antes de «i». Tocar la fila Compra lleva a
    `#reportes/compras/compra/Mantenimiento` y muestra solo lo de la
    ferretería, S/ 120.00 arriba; `#reportes/compras/gasto/Mantenimiento`
    muestra solo al gasfitero. (B9: antes se juntaban en una fila, con el
    tipo del primero y el monto de los dos. B8: antes la «y» se pegaba a
    mano, «Luz y Internet».)

69. Propuesta EX-14: Ventas sin ventas en el período empieza por su mensaje, «Todavía no hay ventas hoy» y «Vender», sin cifras con rayas, sin un gráfico vacío ni tablas vacías; si hubo ventas en los últimos siete días, el gráfico sí sirve y se queda

    Con «Empezar de cero», a 375 y a 1280, con Hoy, Semana y Mes: justo debajo
    de las píldoras va el mensaje, «Todavía no hay ventas hoy» (o «esta
    semana», «este mes»), con «Vender», que lleva a `#vender` y se ve sin
    bajar. No hay cifras, ni gráfico, ni tablas, ni ningún «—». Con una venta
    ayer y ninguna hoy: el mensaje primero y, debajo, el gráfico de los siete
    días, cuya barra de ayer dice S/ 50.00. (Parte 4, el visor, M10: antes,
    con «Empezar de cero», salían antes del mensaje las cifras con «—», un
    gráfico sin barras y «Cómo le pagaron» lleno de rayas.)

### Las decisiones de la persona del 11-dic-2026

Aprobadas con «Sí, aplícalas». Lo que cambió en las pruebas de arriba está
dicho en cada una (36b y 66); esta es la nueva.

70. RF-REP-02: con la caja abierta y sin ventas en el período, Ventas empieza por su mensaje y debajo dice igual «Debe haber en la caja», que no depende de las ventas

    La caja abierta hoy a las 8:00 con S/ 100.00 y ninguna venta: a 375 y a
    1280, con Hoy, Semana y Mes, justo debajo de las píldoras va el mensaje
    «Todavía no hay ventas hoy» (o «esta semana», «este mes»), con «Vender» a
    la vista, y debajo, sola en su franja, «Debe haber en la caja», S/ 100.00
    y «Ver la caja». Ninguna otra cifra, tabla ni «—». Con una venta ayer en
    la caja de ayer, ya cerrada: el mensaje, la caja de hoy con S/ 100.00 y el
    gráfico, en ese orden. Con la caja de ayer cerrada y ninguna abierta: el
    mensaje y el gráfico, sin cifras, como en la 69. (Antes, sin ventas, no
    salía ninguna cifra, tampoco la de la caja.)

### Lo más vendido sin la columna «Parte»: el pedido del 11-dic-2026

La persona dijo: «En lo más vendido me causa confusión la columna "parte"».
Confundía por tres razones: la tabla va por unidades y la parte era de lo
cobrado; con 40 productos, las partes iban del 0 % al 6 % y sus barras casi
no se veían; y decía otra vez lo que ya dice «Lo cobrado», en la misma fila
(EX-31: cada cosa se dice una vez). Por categoría la sigue llevando: son
pocas filas y se lee (Mercadería, 80 %). Lo que cambió en las pruebas de
arriba está dicho en cada una (28, 32, 34, 37 y 57); esta es la nueva. En el
archivo va junto a la 28.

71. Propuesta: Lo más vendido lleva Producto, Unidades, Ganancia aproximada y Lo cobrado, y ninguna fila dice su parte: ni columna, ni barra, ni porcentaje, a 1280 y a 375 (EX-31)

    Una venta de hoy con 40 productos, de 40 unidades a 1: los diez de
    siempre y 30 más. A 1280 y a 375, la tabla tiene cuatro encabezados,
    Producto, Unidades, Ganancia aproximada y Lo cobrado, y los cuatro se ven.
    Cada una de las 40 filas dice su nombre, sus unidades, su ganancia
    («Incompleta» para la leche fresca, sin costo) y lo cobrado, y nada más:
    tampoco bajo el nombre en el celular. En toda la tabla no hay barra,
    columna de la parte ni porcentaje. (Antes, Producto, Unidades, Ganancia
    aproximada, Parte y Lo cobrado, y a 375 la parte bajaba bajo el nombre.)

### El período «Fechas», con Desde y Hasta: el pedido del 11-dic-2026

La persona dijo, mirando las píldoras: «Estos no deben ser los únicos
filtros, sino que también debe existir uno personalizado donde aparecen 2
calendarios, uno desde y otro hasta». Reportes usa los períodos de la base
(`D.periodos`, `C.elegirPeriodo`): Hoy, Semana, Mes y Fechas, sin Todo,
porque cada cifra se compara con los días de antes. Escucha solo el evento
`periodo` de la base. Lo que cambió en las pruebas de arriba está dicho en
cada una (10 y 48); estas son las nuevas. Todas son de Persona A y en el
archivo van al final. Las barras siguen siendo los últimos siete días con
cualquier período, como pide RF-REP-04.

Ese mismo día, mirando Desde y Hasta como dos campos de fecha, la persona
pidió: «Lo de las fechas solo debe ser un input por ejemplo 01/12/2026 -
11/12/2026» y «al presionar sobre ese único input debe abrirme los 2 al
mismo tiempo». Desde las 17:25, Fechas es un solo campo que dice el rango
y, al tocarlo, abre los dos calendarios de la base a la vez. Las pruebas 10
y 72 a 77 eligen los días tocándolos en los calendarios, con la ayuda común
`p.elegirFechas`, y miran además el texto del campo. Lo que comparan no
cambió. La 77 ya no escribe Hasta primero: al tocar el 9 en Desde, Hasta
pasa al 9. La 10 suma que, al llegar a Fechas con las flechas, aparece un
solo campo, un botón cerrado de 48 px, sin otro lugar donde escribir.

A las 18:45, mirando los dos calendarios abiertos, la persona pidió: «No es
demasiado grande y está flotar encima del contenido, no hacerlo hacia abajo
y el responsive en el celular es demasiado espacio». Para el celular eligió
un calendario con Desde y Hasta arriba. A las 19:05 preguntó «por qué el
input de fechas no se pone al lado derecho». La 10 cuenta ahora solo las
píldoras del período (`.periodo > .pildoras`), porque en el panel están
también Desde y Hasta. La 78 pide, a 375, un solo calendario. La 79 y la 80
son nuevas.

72. Propuesta: con Fechas del 01/12/2026 al 05/12/2026, Ventas, Compras y Lo más vendido cuentan solo esos días, lo dicen en sus títulos, y cada cifra suma lo mismo que su tabla

    Ventas del 30-nov al 10-dic, con un arroz del 3 anulado el 4. «Lo cobrado
    del 01/12/2026 al 05/12/2026», S/ 22.00, sin el 30-nov, el 6 ni hoy; la
    ganancia, S/ 7.10, y 3 ventas en pie. Por día: 05/12/2026, 1, S/ 6.00;
    04/12/2026, —, −S/ 24.00 con «Anuló S/ 24.00»; 03/12/2026, 2, S/ 34.00;
    01/12/2026, 1, S/ 6.00, y al pie 4 y S/ 22.00, como la cifra. Cómo le
    pagaron suma S/ 22.00 y su tabla dice de qué días es. Compras, «Lo que
    compró y gastó del 01/12/2026 al 05/12/2026», S/ 400.00: compras S/ 300.00
    y gastos S/ 100.00; Por categoría, Mercadería S/ 300.00, Luz S/ 80.00 y
    Movilidad S/ 20.00, y al pie S/ 400.00. Lo más vendido, con ese título: pan
    20, huevo 10 y gaseosa 4, sin el arroz; sus unidades suman 34 y lo
    cobrado de sus filas, los S/ 22.00 de Ventas.

73. RF-REP-04: con Fechas, el rango se compara con la misma cantidad de días justo antes, «12 % más que los 5 días antes», en un renglón a 1280 y a 375, y el lector de pantalla oye cuáles; un solo día, con «el día antes»; Compras compara igual, y «Restó … de ventas de antes» sigue mandando

    Del 1 al 5, S/ 1,120.00; del 26 al 30 de noviembre, S/ 1,000.00 (lo del
    25 y del 6 no cuenta). Se ve «12 % más que los 5 días antes», en un
    renglón a 1280 y a 375, y el lector de pantalla oye además «, del
    26/11/2026 al 30/11/2026». Compras, S/ 90.00 frente a S/ 100.00: «10 %
    menos que los 5 días antes». Con Fechas del 05/12 al 05/12, «Lo cobrado el
    05/12/2026» y «10 % más que el día antes», que se oye con «, el
    04/12/2026». Si en el rango se anuló una venta del 28-nov, la cifra dice
    S/ 130.00 y «Restó S/ 20.00 de ventas de antes.», sin comparación, como
    con Hoy (66).

74. RF-REP-04: con Fechas que llegan a hoy, los días de antes se cortan a la misma hora de ahora: un día a medias nunca se compara con uno entero

    Son las 10:00 del 10. Del 8 a hoy, «Lo cobrado del 08/12/2026 a hoy»,
    S/ 300.00, frente a los 3 días antes, del 5 a las 00:00 al 7 a las 10:00:
    S/ 300.00, sin los S/ 900.00 del 7 a las 15:00. Se ve «Igual que los 3
    días antes» y se oye «…, del 05/12/2026 al 07/12/2026, hasta la misma
    hora»; con el 7 entero diría «75 % menos». Compras corta igual. De hoy a
    hoy, «Lo cobrado hoy», frente a ayer hasta las 10:00: «Igual que el día
    antes», que se oye con «, ayer, hasta la misma hora».

75. RF-REP-04: con Fechas, las barras siguen siendo los últimos siete días, con el mismo título

    Con Fechas del 01/12 al 05/12, las siete barras son las mismas que con
    Hoy y el título sigue diciendo «Lo cobrado en los últimos siete días»; la
    primera sigue siendo el viernes 4, con S/ 100.00. RF-REP-04: la píldora
    cambia la cifra y su comparación, no las barras.

76. Propuesta: Fechas y sus días siguen elegidos al cambiar de pestaña y al volver a Reportes desde otra pantalla

    Fechas del 01/12 al 05/12 en Ventas. En Compras y en Lo más vendido, la
    píldora Fechas sigue elegida, con el campo en «01/12/2026 - 05/12/2026»,
    y sus cifras son de esos días. Al ir al Historial y volver a
    `#reportes`, abre Lo más vendido con lo mismo, y Ventas dice «Lo cobrado
    del 01/12/2026 al 05/12/2026», S/ 103.00, sin lo de hoy.

77. Propuesta EX-14: con Fechas que ya pasaron y sin ventas, Ventas y Lo más vendido lo dicen sin «todavía», como el Historial: «No hay ventas del 07/12/2026 al 08/12/2026» y «No hay ventas de ayer»; si el rango llega a hoy, «Todavía no hay ventas del 08/12/2026 a hoy»

    «Todavía» promete que puede cambiar: vale para un rango que llega a hoy,
    no para días que ya pasaron. Para días pasados se dice como lo dice el
    Historial con Fechas, con la frase de la base en su forma con «de».

78. Propuesta: con Fechas, un solo campo dice «10/12/2026 - 10/12/2026» y al tocarlo abre Desde y Hasta a la vez; con los calendarios abiertos, cada día que se toca cambia el campo, la cifra de arriba y su comparación al momento, sin cerrarlos (EX-20), y un Desde después de Hasta lleva Hasta a ese día; a 375, un solo calendario con las píldoras Desde y Hasta arriba cabe en la pantalla, y un día tocado en Desde pasa solo a Hasta

    Pedido de la persona del 11-dic-2026, 17:25: un solo campo que al
    tocarlo abre los dos calendarios a la vez. Desde Hoy, Fechas trae
    «10/12/2026 - 10/12/2026», cerrado. Un toque en el campo abre los dos
    calendarios en diciembre, con el 11 apagado en los dos. Con los
    calendarios abiertos, cuatro toques, leídos sin esperar: Desde el 1,
    S/ 2,219.00; Hasta el 5, S/ 1,120.00 y «12 % más que los 5 días antes»;
    Hasta el 4, S/ 570.00 y «5 % menos que los 4 días antes»; Desde el 5, y
    Hasta pasa al 5: S/ 550.00 y «10 % más que el día antes». Después de cada
    toque, los calendarios siguen abiertos y cada uno marca su día con
    `aria-pressed`. «Listo» los cierra y lo elegido se queda. A 375, nada se
    sale de la pantalla: va un solo calendario, Desde, con sus 31 días y las
    píldoras «Desde 10/12/2026» y «Hasta 10/12/2026» arriba, del ancho del
    campo, que mide 48 px o más. Un día tocado en Desde pasa solo a Hasta, en
    su mes y con el foco en ese día; uno tocado en Hasta no cambia de lado, y
    la píldora Desde vuelve a Desde. La cifra cambia al momento. (Hasta las
    18:45, a 375 iban los dos calendarios, Hasta debajo de Desde.)

79. Propuesta: con Fechas, a 1280 el campo va a la derecha de las píldoras, abrir los calendarios no mueve la cifra de arriba ni las tarjetas porque el panel queda encima, y el panel no se sale de la pantalla (pedido del 11-dic-2026)

    Pedidos de la persona del 11-dic-2026: los calendarios flotan encima del
    contenido, y el campo va a la derecha de las píldoras. A 1280, el campo
    va a su derecha, a la distancia de `.periodo` y centrado en alto. Al
    abrir no se mueven la cifra, las tarjetas, las píldoras ni el campo, y la
    página no se alarga. El panel flota encima de la franja de cifras, se
    alinea con el borde derecho del campo y no se sale de la pantalla. Van
    los dos calendarios, sin las píldoras Desde y Hasta. Un día tocado y
    «Listo» tampoco mueven nada.

80. Propuesta: con Fechas, a 375 elegir un rango en el único calendario, con las píldoras Desde y Hasta, cambia la cifra de arriba, también si el rango cruza de mes (pedido del 11-dic-2026)

    A 375, con `p.elegirFechas`: del 01/12 al 05/12, la cifra pasa a
    S/ 1,120.00 con su comparación, y el campo dice el rango. Del 26/11 al
    01/12, que cruza de mes, pasa a S/ 1,070.00.

## Fuera de la maqueta

- RF-VEN-01, la salida de stock al cobrar y al descartar: el stock está
  apagado en el Básico sin RUC (decisión 2); se prueba solo `ventas` y la caja.
- RF-VEN-01 y RNF-REN-01, el tiempo en el aparato de referencia: la maqueta se
  mide en la computadora de la prueba (pdv 33 y 34).
- RF-VEN-04, la autorización prendida y el PIN para anular: una sola persona,
  sin trabas (decisión 7).
- RF-VEN-05, «salvo que quede un saldo por cobrar»: el fiado está fuera
  (decisión 9).
- RF-VEN-08, el reemplazo de un cobro mal registrado (RF-REV-05): la venta solo
  se anula entera (decisión 9).
- RF-REV-01, el cambio de un producto por otro y su vuelta al stock: sin
  cambios, sin devoluciones parciales y sin stock (decisiones 2 y 9).
- RF-TRI-03, la opinión escrita del tributarista: es un trámite, no una prueba.
- RF-CAT-04, por foto: los productos de la maqueta no llevan foto (decisión 3).
- RF-CAT-04, sin internet: la maqueta no usa la red; vender sin conexión se
  prueba en el sistema (RF-VEN-09).
- RF-CAT-04, «la variante exacta»: sin tallas ni colores, el código lleva al
  producto (decisión 3).
- RF-REP-01, el descuento: la maqueta no tiene descuentos (decisión 9).
- RF-REP-01, «la ganancia muestra la corrección» del costo (RF-CAT-09): la
  maqueta no registra correcciones de costo; un costo nuevo vale para lo que se
  venda después (reportes 35).
- RF-REP-02 y RF-REP-04, el vendedor que solo ve su turno o lo que cobró él:
  una sola persona, sin roles (decisión 7).
- RF-REP-02, el dueño que ve el día de todas sus sedes: la maqueta tiene una
  sola sede.
- RF-REP-03, que el archivo se abra en Excel o en Google Sheets: la maqueta
  arma el .zip y su prueba lo lee (reportes 49 y 50); abrirlo en cada programa
  se prueba en el sistema. El stock no se exporta: está apagado (decisión 2).
- RF-REP-04, los gráficos un nivel adentro del inicio del negocio (EX-07): la
  maqueta no tiene inicio; Reportes es una fila del menú. Que la pantalla de la
  caja abierta lleve a Reportes es de B (RF-CAJ-06).
- RF-CAT-09 y RF-CAJ-10, la compra con su ingreso de mercadería y su costo:
  sin stock, la compra se registra sin mover nada (decisión 2).
- RF-NEG-05, quien no ve el costo ni la ganancia no ve Compras y nada lo lleva
  a ella: sin roles.
- RF-REP-08, el modelo con tallas y colores (RF-CAT-01): sin tallas ni colores,
  cada producto es un modelo (decisión 3).
- RF-REP-08, las 10 primeras y lo que no se vendió en 30 días: Lo más vendido
  muestra todo lo vendido en el período, por páginas, y no hay lista de lo que
  no se vende.
- RF-REP-02, el vendedor que ve solo lo que vendió él, sin la ganancia
  (RF-REP-02, RF-NEG-05): sin roles.
- RF-CAJ-07, el encargado o el vendedor que ve la caja sin poder prenderla:
  sin roles.

## Los recorridos: qué comprueba cada archivo de A

Los números son los de cada sección. Lo de la última columna lo prueba B, y el
recorrido entero, `pruebas/recorridos.prueba.js`.

| Recorrido | pdv.prueba.js | ventas.prueba.js | reportes.prueba.js | Queda para B |
|---|---|---|---|---|
| 1. El día completo | 13: pide abrir la caja; 11, 16 y 18: efectivo y Yape quedan en el turno y solo el efectivo sube lo esperado | 3 y 4: las ventas del día, cada una con cómo se cobró | 15: lo cobrado por medio y la caja del día, con lo esperado | Abrir con S/ 100 y cerrar cuadrando al céntimo, por medio de cobro |
| 2. Anular | 30: la línea guarda el costo que después se resta | 8 y 9: la venta igual y su reverso enlazado; 16: la caja abierta baja lo devuelto en efectivo; 17: un turno cerrado no cambia | 17: Ventas lo resta el día en que se anuló; 37 y 38: Lo más vendido y su ganancia, también | El cierre de la caja con el reverso |
| 4. Un producto nuevo | 4 y 6: se encuentra y se vende; 8: desactivado ya no se vende | 6: la venta vieja lo sigue nombrando | 28: sale en Lo más vendido; 33: desactivado, sigue | Crearlo y desactivarlo en Productos |
| 5. Sin RUC | 32: nada para imprimir, compartir ni enviar; 36: no habla de stock; 37: no pregunta por el régimen | 23: la ficha tampoco ofrece nada; 24: no habla de stock | 45: no habla de stock | Productos, Gastos y Caja sin stock |
| 6. Sin caja | 9: vende sin abrir y sin turno; 12: no nombra la caja; 14: al prenderla pide abrir y las ventas de antes siguen sin turno | 15: el reverso sin turno; 19: una venta sin turno se anula en la caja ya abierta; 20: la ficha no habla de caja | 7: un día sin ventas no tiene barra; 14: lo cobrado por medio, sin turnos; 20: Compras sin turnos | Ajustes no deja apagar con una caja abierta; la Caja sale del menú; el gasto en efectivo no ofrece «dinero de la caja» |
| 7. Medios de cobro | 20: salen los prendidos en su orden y Plin apagado no sale; 21 y 22: «Tarjeta» sale primera, cobra y la caja no la suma; 23: con Yape y Plin apagados, cobra en efectivo sin elegir; 25: el vuelto, solo en lo que cae en la caja | 7: las ventas viejas con Plin lo siguen diciendo; 22: y se anulan devolviendo por Plin | 18: «Tarjeta» aparece en lo cobrado por medio; 19: Plin apagado sigue en los días en que se usó | En Ajustes, agregar «Tarjeta» y ponerla primera, apagar Plin y no poder apagar el efectivo; la caja no suma la tarjeta al cerrar |
