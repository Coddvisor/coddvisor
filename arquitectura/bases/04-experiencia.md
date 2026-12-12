# Experiencia: elegante y entendible para cualquiera

La vara es el sistema de gestión que el fundador eligió como referente de
diseño, y que sus usuarios elogian por fácil y moderno.
La meta es superarlo donde falla: se vuelve difícil en cuanto aparece la
contabilidad, es lento con muchos datos, esconde funciones básicas detrás de
planes y deja sola a la persona cuando se traba. La evidencia está en
`../reports/Referencia de diseño y primer alcance.md`.

Del referente se toma la **claridad de la estructura**. No su apariencia:
Coddvisor se ve como Coddvisor (cobalto, ámbar, el gato, la franja de siete tonos).

## Para quién se diseña

Para la persona menos experta que lo va a usar: la dueña de una bodega o una
ferretería, con secundaria completa, que hoy no lleva ningún registro o solo
apuntes, y que trabaja desde un teléfono Android modesto con una red lenta.
Lo que ella entiende, lo entiende todo el mundo. Escribir para el lector
menos hábil también mejora los resultados del más hábil.

## Veintinueve reglas

### Cómo habla

**EX-01. Trata de usted y habla como el dueño del negocio.**
Primero la palabra común; después, si hace falta, cómo lo llama el contador.

| El contador dice     | El sistema dice               |
|----------------------|-------------------------------|
| Cuentas por cobrar   | Lo que le deben               |
| Cuentas por pagar    | Lo que usted debe             |
| Utilidad             | Cuánto ganó                   |
| Saldo de caja y bancos | Cuánto tiene                |
| Conciliación bancaria | Cuadrar con el banco         |
| Nota de crédito      | Devolver o corregir una venta |

Este vocabulario es una propuesta: se valida con dueños reales y con un
contador antes de darlo por bueno.

Una idea, una palabra, en tres capas. Para **buscar** (títulos, buscador, lo que
se comparte), la palabra que la gente escribe: «trabajo». Para **animar**
(encabezados, mensajes), la cálida: «Su próximo paso». Para **firmar**
(contrato, boleta, planilla, términos), la de la ley: «trabajador»,
«remuneración», y esa no se cambia. Lo que ofende está en la construcción, no
solo en la palabra: la persona hace la acción y lo que se nombra es suyo.
«Empleado» nunca se muestra: la gente del negocio es «integrante» de fábrica, y
el negocio puede elegir otro término del catálogo. Una prueba revisa las
palabras que no van en pantalla. (Cambio del 6-dic-2026, decisión de la
fundadora; el detalle está en `../talento/propuestas/talento-su-proximo-paso.md`.)

**EX-02. Frases cortas, una idea por frase.** Ninguna pasa de veinticinco
palabras. Un término técnico se explica la primera vez que aparece. Donde la
explicación no cabe, el término lleva un subrayado de puntos y se explica con
un toque: el texto sale del catálogo y lo que se toca mide al menos 24 por 24
píxeles (EX-18). (Cambio del 4-dic-2026.)

**EX-03. El menú usa la palabra del negocio; los botones, un verbo.** El menú
dice «Ventas», «Compras», «Le deben»: son las palabras con que el dueño
piensa su negocio, y ahí reconoce dónde está cada cosa. Cada botón dice lo que
hace: «Cobrar», «Pagar», «Guardar». Nunca el nombre interno de un módulo.
(Cambio del 8-dic-2026: el ejemplo decía «Cobros y pagos», una fila que repetía
otras y se quitó por EX-22.)

**EX-04. Un error dice qué pasó y qué hacer.** Nunca un código solo, nunca una
culpa. «No hay internet. La venta quedó guardada y se enviará sola.»

### Cómo se organiza

**EX-05. Poca profundidad.** Un menú lateral con pocas entradas y, como
máximo, dos niveles. Los menús profundos son lo que más hace fallar a quien
tiene poca experiencia.

**EX-06. Buscar y crear están siempre a la mano.** Una búsqueda que encuentra
cualquier cosa y también ejecuta acciones, y un botón «Crear» visible en toda
pantalla.

**EX-07. El inicio es una lista de tareas, no un tablero.** Tres o cuatro
acciones grandes y tres cifras en palabras: cuánto tiene, cuánto le deben y
cuánto debe. Debajo, lo que hay que hacer hoy, ordenado por cuánto importa en
soles. Los gráficos quedan un nivel adentro. Esto vale para el inicio del
negocio. Quien atiende una caja abierta ve otra pantalla, el inicio de la caja
(RF-CAJ-06), con lo cobrado hoy y «Vender»; si no atiende ninguna caja, ve
este inicio. En un negocio que no usa caja (RF-REG-02), el ayudante ve
siempre esa pantalla, y el dueño ve este inicio y llega a ella con «Vender».
(Cambio del 6-dic-2026, decisión de la fundadora: antes no se distinguían las
dos pantallas. Cambio del 10-dic-2026: se suma el negocio sin caja.)

**EX-08. Una sola forma de cada cosa.** Una lista, un documento, una ficha y
un panel lateral. Quien aprende una pantalla ya sabe usar las demás.

- **Lista:** una tabla (EX-29), con filtros guardados con nombre, estado con
  ícono y texto, acciones sobre varias filas a la vez y exportación siempre
  disponible. En el celular es la misma tabla: deja fija su primera columna y
  las demás corren hacia el lado, así el nombre de la fila no se pierde. Si
  lleva la casilla para elegir filas, la casilla queda fija junto a la primera
  columna. (Cambio del 4-dic-2026. Cambio del 10-dic-2026: antes, solo una
  tabla ancha era tabla en el celular.)
- **Documento:** un solo formulario. Los valores salen del cliente, luego del
  producto, luego de la empresa. Se guarda solo como borrador.
- **Estado:** una sola frase por documento («Por cobrar, vence en 3 días»). Por
  dentro se guardan lo fiscal y el cobro por separado; a la persona no se le
  muestran como columnas sueltas que se contradicen.
- **Dos densidades, un solo sistema:** en el celular, para el dueño, la página
  va en una sola columna, sin paneles al lado, y con una decisión por
  pantalla; sus tablas tienen las mismas columnas que en el escritorio
  (EX-29). En el escritorio, para el contador o el administrador, listas
  densas con filtros y acciones sobre varias filas. (Cambio del 10-dic-2026:
  antes, decía «una columna», sin aclarar que es la de la página.)
- **Elegir entre pocas opciones** (Hoy, Semana o Mes; la sede; la caja):
  píldoras de 48 px de alto, que son radios con forma de píldora. Se elige
  una sola, la elegida va rellena en tinta, nunca en ámbar, y se elige también
  con el teclado. Su marca viaja como pide EX-17. (Cambio del 6-dic-2026,
  decisión de la fundadora.)

**EX-29. Una lista de registros es una tabla.** Un registro es lo que el
negocio anota y se cuenta por cientos: ventas, gastos, compras, movimientos de
dinero, productos, clientes, comprobantes. Toda lista de registros se muestra
en una tabla: una fila por registro y una columna por dato, con su encabezado
arriba. Así se lee de un vistazo y se compara fila con fila. El detalle de un
documento ya guardado, como las líneas de una venta, también es una tabla.

La fecha va en su columna, escrita como pide EX-19, nunca como título de un
grupo de filas. Los importes van alineados a la derecha, en su columna, y el
total, si lo hay, al pie: una tabla no es una tarjeta, y sus totales no
cuentan como cifras de EX-21. Tocar una fila abre su registro, si tiene uno.

En el celular es la misma tabla, con las mismas columnas, no una lista de
tarjetas. Deja fija su primera columna y, a la derecha, la del importe
principal, si la hay; las demás corren hacia el lado (EX-08). Así se ve qué
fue y cuánto sin correr nada. La primera columna mide como mucho el 40 % del
ancho, y su texto baja a un segundo renglón en vez de cortarse.

No son tabla: las tareas del inicio (EX-07), una tarjeta con su cifra
(EX-21), los productos que se tocan para vender, el carrito mientras se
vende, y una lista corta de cosas que se ajustan una por una con su botón,
como el equipo, los locales o los medios de cobro, que es una lista de filas.
(Regla nueva del 10-dic-2026, pedida al revisar la maqueta del Básico: el
historial de ventas y los gastos salían como filas sueltas, agrupadas por día
y sin columnas. Lleva el número 29 aunque vive aquí, porque los códigos no se
renumeran.)

**EX-21. Una tarjeta, un tema, una cifra.** Cada tarjeta habla de una sola
cosa y muestra, como mucho, una cifra que se lee de un vistazo. Si una tarjeta
pide dos cifras, son dos tarjetas: en el celular, una tarjeta con tres números
obliga a leerla entera para encontrar el que importa. Toda meta o avance se
dice primero con texto («Paso 2 de 4», «Le faltan S/ 271.00 para su meta»)
y después con su barra: la barra acompaña, nunca va sola. (Regla nueva del
6-dic-2026. Lleva el número 21 aunque vive aquí, porque los códigos no se
renumeran.)

La comparación con el período anterior, dicha en palabras y con su porcentaje
(«Sube 12 % frente al martes pasado»), acompaña a su cifra y no cuenta como
otra. Lleva ícono y texto en el color del texto, nunca un color de estado:
vender menos no es un error (EX-18). Un gráfico, como las barras de la semana,
va en su propia tarjeta, nunca junto a la cifra que resume. La barra de una
meta no es un gráfico: acompaña a su texto, como dice el párrafo anterior. El
gráfico no escribe sus cifras: la cifra de cada parte aparece al tocarla, o al
llegar a ella con el teclado, y se ve una sola a la vez. (Cambio del
6-dic-2026, decisión de la fundadora: antes, no decía si la comparación
contaba como otra cifra ni dónde iba un gráfico.)

**EX-22. Un lugar, un camino y un nombre.** Cada pantalla tiene una sola fila
en el menú y un solo nombre. El título de la pantalla, la pestaña del
navegador, el buscador y la ayuda la llaman como su fila.

- **Una pestaña no repite el menú.** Las pestañas de una pantalla separan lo
  que ya está en ella, como «Programados» y «Pagados». Si una pestaña lleva a
  otra fila del menú, sobra una de las dos.
- **El «…» de una pantalla no repite su grupo del menú.** Las filas del
  mismo grupo ya están a la vista, al lado. Si el «…» lleva a una pantalla de
  otro grupo, la llama como su fila.
- **Dos filas no abren el mismo lugar.** Cuando el plan trae la versión
  completa de una pantalla, esa ocupa la fila de la sencilla, con el mismo
  nombre. Nunca salen las dos.
- **Lo que no se abre no se ofrece.** Ni el menú ni el buscador llevan a una
  pantalla que no está en el rol de la persona o que su plan no trae.
- **Si la persona solo ve lo suyo, la fila lo dice:** «Mi contrato», «Su
  turno».
- **El buscador encuentra por otras palabras** («cobrar», «caja», «pagar»),
  pero muestra el nombre de la fila.

En la maqueta, «Cobros y pagos» y «Cajas y su dinero» abrían la misma
pantalla. Sus pestañas («Le deben», «Usted debe», «Su dinero») repetían el
menú: tres caminos y tres nombres para un solo lugar. En Compras hechas, el
«…» ofrecía «Confección en talleres» y «Consignaciones», que ya eran filas de
Compras con otro nombre. Quien tiene poca experiencia no sabe cuál usar ni si
son lo mismo (EX-05). (Regla nueva del 8-dic-2026, a pedido de la fundadora.
Lleva el número 22 aunque vive aquí, porque los códigos no se renumeran.)

**EX-25. Cada grupo del menú es un solo trabajo, y su nombre lo dice.** Las
filas de un grupo son parte del trabajo que nombra el grupo. Para saberlo, se
lee cada fila con el nombre del grupo delante: «Inventario, Traslados» se
entiende; «Productos, Vehículos y conductores», no. Una pantalla nueva va al
grupo cuyo nombre la describe. Si ninguno la describe, o el grupo pasaría de
nueve filas con algún plan, se parte por trabajo. El grupo nuevo lleva una
palabra del negocio (EX-03). Más de nueve filas ya no se leen de un vistazo
(EX-05).

En la maqueta, Productos llegó a diez filas. Junto al catálogo, sus
atributos, las promociones y las etiquetas estaban los conteos, los ajustes y
los movimientos de stock. También los traslados, las guías de remisión y los
vehículos. La fundadora preguntó si eso debía estar en Productos. Ahora
Productos es lo que se vende, e Inventario, dónde está la mercadería y cómo se
mueve. (Regla nueva del 9-dic-2026, a partir de esa pregunta. Lleva el número
25 aunque vive aquí, porque los códigos no se renumeran.)

**EX-26. El menú siempre marca dónde está usted, también en el celular.** En
la computadora se marca la fila de la pantalla y se abre su grupo. En el
celular, la barra de abajo marca la pestaña de ese grupo. Si el grupo no tiene
pestaña, o la pantalla no tiene fila (Ajustes, Ayuda), marca «Más». Siempre
hay una pestaña marcada, y solo una. Una pantalla que ocupa todo, como la caja
del punto de venta, no lleva la barra.

En la maqueta, la barra del celular solo marcaba Inicio, Ventas, Compras y
Productos. En Dinero, Reportes, Personal, Control, Canales y Clientes no
marcaba nada. Cuando Inventario salió de Productos, sus seis pantallas también
se quedaron sin marca. Quien llegaba desde un aviso o desde el buscador no
sabía en qué parte estaba. (Regla nueva del 9-dic-2026, a pedido de la
fundadora. Lleva el número 26 aunque vive aquí, porque los códigos no se
renumeran.)

**EX-23. El dinero dice cómo entró.** Donde se resumen las ventas de un turno
o de un día, van por medio de cobro: uno por cada medio con que se cobró,
aunque hoy esté apagado (RF-CAJ-01). Cada medio dice cuántas ventas lo usaron
y cuánto suman. (Cambio del 10-dic-2026: antes, decía «medio de pago» y una
lista fija: efectivo, Yape, Plin, tarjeta, transferencia o vale.) Lo que entró o salió sin ser venta va aparte, con
su motivo. Quien
cuenta la caja a ciegas ve sus propias ventas, como en «Su turno», pero no lo
que debería haber en la caja.

En la maqueta, «Su caja» mostraba solo las entradas y salidas de dinero, sin
las ventas. La fundadora preguntó si ahí se veían las ventas, porque no salía
el medio de pago. «El día, caja por caja» ya las separaba por medio. (Regla
nueva del 8-dic-2026, a partir de esa pregunta. Lleva el número 23 aunque
vive aquí, porque los códigos no se renumeran.)

### Cómo se comporta

**EX-09. Lo frecuente, en tres toques.** Vender, registrar un gasto, anotar un
cobro. Una venta simple toma diez segundos o menos. Si toma más, se rediseña:
el competidor real es el cuaderno.

**EX-10. Una acción principal por pantalla.** Un solo botón ámbar. Lo demás es
secundario o está en un menú.

**EX-11. Deshacer en vez de preguntar.** Para lo reversible no hay «¿Está
seguro?»: se hace y se ofrece deshacer. La confirmación se reserva para lo que
envía un mensaje, mueve dinero o emite un comprobante.

**EX-12. Nunca se pierde lo escrito.** Todo se guarda solo. Un corte de luz o
de red no borra nada, y el sistema dice en palabras dónde está cada cosa:
«Guardado en este teléfono», «Enviado».

**EX-13. Se pregunta lo mínimo y se perdona el formato.** Cada campo tiene un
valor sugerido, y un importe se acepta como «12,50», «12.5» o «S/ 12.50». Lo
avanzado queda plegado hasta que se pide. El alta pide lo necesario para la
primera venta y deja el resto para después.

**EX-14. Una pantalla vacía enseña.** Dice para qué sirve y ofrece el primer
paso con un botón.

**EX-15. Un pendiente es una decisión de un toque.** Qué pasó, cuánto importa
en soles, la acción ya redactada y un botón. Pocos pendientes, ordenados por
impacto. (Cambio del 6-dic-2026: decía «aviso», que en Talento es la
publicación de un puesto.)

**EX-16. La inteligencia propone y la persona confirma.** Cada sugerencia
muestra su motivo. Se aprueban varias a la vez, todo se puede deshacer y nada
sale ni mueve dinero sin confirmación. Nunca es la única forma de hacer algo:
quien tiene menos estudios recibe peores respuestas de un asistente.

**EX-24. Lo que le toca a otra persona se pide ahí mismo.** Si una tarea del
trabajo diario le toca a otra persona en ese momento, no desaparece. Está
donde se busca, dice a quién le toca y deja que esa persona la haga ahí, con
su PIN o, si la tienda no lo pide, tocando su nombre (EX-27). Lo que un rol
nunca hace y lo que el plan no trae siguen sin aparecer.

En la maqueta, Lucía vendía en la caja de Gamarra, que abrió Diego. Buscó
«Cerrar la caja» en el «…» y no estaba, y nada le decía por qué. La fundadora
preguntó cuál era la opción para cerrar la caja. Ahora sale a quien lleva
caja. Si la caja está a nombre de otra persona, la cierra esa persona o quien
puede cerrar todas, con su PIN. El cierre queda a nombre de quien puso su PIN.
(Regla nueva del 8-dic-2026, a partir de esa pregunta. Lleva el número 24
aunque vive aquí, porque los códigos no se renumeran.)

**EX-27. Las trabas las prende la tienda que las quiere.** Una traba es lo
que espera a otra persona antes de hacerse: su autorización en la caja, su
aprobación o su PIN. Cada traba es una regla de la tienda, en «Reglas de su
tienda», y viene apagada de fábrica: lo que haría falta autorizar se hace y
queda anotado, a nombre de quien lo hizo. El dueño prende las que quiere, y
desde ese momento se piden. Las aprobaciones a distancia también vienen
apagadas, y se prenden en Aprobaciones. El PIN es una traba más: para cambiar
quién vende, para autorizar lo que pide otra regla y para marcar asistencia.
Sin PIN se toca el nombre y basta, y lo hecho queda igual a nombre de quien se
tocó. Ningún texto promete una traba que no está prendida, y una regla solo
ofrece las opciones que le piden algo a alguien. La regla que su dueño
devuelve al valor de fábrica vuelve a seguir a la fábrica. No son trabas, y no
se apagan: lo que cuida la cuenta y sus aparatos, como el código que llega al
correo o el aparato que se marcó como perdido; la confirmación antes de enviar
un mensaje, mover dinero o emitir un comprobante (EX-11); y el cierre de una
caja que está a nombre de otra persona (EX-24). Lo que no es una traba no se
autoriza tocando un nombre: sin PIN se decide desde la cuenta de quien tiene
ese permiso, y los demás solo lo ven.

En la maqueta, el PIN se pedía siempre: al cambiar quién vende, al autorizar
un descuento o una salida de dinero, al cerrar la caja de otra persona y al
marcar la entrada. Y muchas tareas esperaban a otra persona: anular una venta,
devolver dinero, anotar un gasto grande, crear un vale a mano, aprobar un
conteo. En un negocio donde atienden dos o tres personas de confianza, eso
sobra desde el primer día. La fundadora pidió primero que el PIN se pudiera
desactivar en la configuración, y después que todas las trabas vinieran
desactivadas y se pudieran activar. (Regla nueva del 9-dic-2026, a pedido de
la fundadora. Lleva el número 27 aunque vive aquí, porque los códigos no se
renumeran.)

**EX-28. La etiqueta la arma la tienda.** Qué lleva la etiqueta de una
prenda, en qué orden, con qué letra y de qué tamaño lo decide la tienda, no
el sistema. Nace con diseños de fábrica que imprimen bien sin tocar nada, y
la tienda los cambia o crea los suyos. La vista previa es la etiqueta a
escala: lo que se ve es lo que sale, y cambia al instante con cada cambio. Si
lo que eligió no entra en el tamaño, o si quitó el código que lee la caja, la
pantalla lo dice ahí mismo y no bloquea. Lo que cambia con cada prenda va en
un renglón y se corta con puntos suspensivos: nunca saca de la etiqueta lo
que lee la caja. Lo que una etiqueta puede llevar, sus letras, sus tamaños,
sus topes y los diseños de fábrica son datos, no código.

En la maqueta, la etiqueta tenía tres tamaños fijos y tres casillas: precio,
talla y color, y código. Una tienda que quería su nombre en la etiqueta, el
precio más grande o un tamaño que no estaba en la lista no tenía cómo. La
fundadora pidió que las etiquetas de las prendas fueran configurables: cómo
se ven, qué se quita o se agrega y el tamaño. (Regla nueva del 9-dic-2026, a
pedido de la fundadora. Lleva el número 28 aunque vive aquí, porque los
códigos no se renumeran.)

### Cómo se ve

**EX-17. Los colores, las letras, los espacios y los movimientos son medidas
con nombre.**
Ningún componente lleva un valor escrito a mano. Hay tres niveles: el valor
(«cobalto»), el papel («botón», «tinta») y el componente. Los colores salen de
`marca/colores.css`. Cambiar la marca o agregar el modo oscuro es cambiar valores.
En el código del monorepo nuevo, el papel y el componente se nombran en inglés,
como en los catálogos de componentes que se copian: el botón principal es
`primary`, la tinta es `foreground` y el borde es `border`. Así se copia un
componente sin reescribir sus clases. Quien usa el sistema nunca ve estos
nombres. En `sistema/` siguen los nombres en español que ya tiene. (Cambio del
3-dic-2026, decisión D1 del fundador.)

La profundidad sale del escalón entre el fondo, la superficie y la tarjeta, y
de un borde fino. Nada lleva sombra en reposo: una sombra cuesta pintarla en un
celular de gama baja y casi no se ve en el modo oscuro. La sombra queda para lo
que flota sobre la pantalla, como un diálogo o un menú, y en la computadora
para lo que está bajo el puntero. Una línea hacia adentro, como el borde
tostado del botón principal, no es una sombra.

Para resaltar, primero se sube el peso de la letra al mismo tamaño; solo
después se agranda. Pocos tamaños de letra: en el celular, cada tamaño de más
empuja algo fuera de la pantalla. (Cambio del 4-dic-2026.)

Los espacios y los radios también son pocos. Una sola escala de espacios (4,
8, 12, 16, 24, 32, 48, 64, 96 y 128 píxeles) da todo margen, separación y
relleno; lo que pide otro valor es una medida de componente con nombre. Cada
pieza tiene su radio con nombre (el control, el botón, el panel y la tarjeta),
y la casilla y la píldora, redonda del todo, miden lo mismo siempre. El negocio
elige su escala de radios de una lista cerrada de tres con nombre (suave, la de
fábrica; recta y redonda), nunca un número. (Cambio del 7-dic-2026, decisión de
la fundadora.)

El movimiento también se mide: pocos tiempos y una sola curva, con nombre
(presionar, 90 ms; entra el puntero, 150; sale, 120; abrir un panel, 200;
cerrarlo, 120; la marca de una pestaña o de una píldora que viaja a la
elegida, 200). Solo se mueve lo que responde a la persona, nada pasa de
200 ms y solo se mueven la forma, la opacidad y el color: nunca el ancho, el
alto ni los márgenes. Al presionar un botón, baja apenas; el principal se hunde
lo que mide su borde tostado y el borde desaparece. Con «reducir movimiento»
nada sube, baja ni se encoge: el principal presionado toma un tono más hondo.
(Cambio del 6-dic-2026: antes, la regla no hablaba del movimiento y los
tiempos vivían solo en la skill de diseño.)

Una excepción, para el adorno de una página pública: una escena que no pide
nada a la persona (por ejemplo, el gato de la página de error de Talento) puede
moverse sola y durar más de 200 ms, con tres condiciones. Se detiene cuando
sale de la vista o la persona cambia de pestaña, para no gastar batería. Con
«reducir movimiento» queda quieta, en una pose que se entiende sin moverse. Y si
su archivo no carga, la página sale igual, sin ella. Solo mueve la posición y la
opacidad, nunca el ancho, el alto ni los márgenes, y ningún botón, enlace o
campo se mueve por ella. Las pantallas del sistema, donde la persona trabaja,
siguen con la regla de arriba, salvo la escena de la bienvenida, abajo.
(Cambio del 10-dic-2026, decisión de la fundadora: antes, nada se movía sin que
la persona lo pidiera.)

Una segunda excepción, para la escena de la bienvenida: las pantallas de entrada
(entrar, crear la cuenta y recuperar la clave) pueden llevar una escena de
vitrina: el gato de la marca que mira el campo donde se escribe, parpadea y
cierra los ojos mientras se escribe la clave, y un cielo con la luz de la marca
detrás. Cumple las tres condiciones de la excepción de arriba y siete más. El
formulario se usa desde el primer cuadro y la escena carga después. Nada que se
toca se mueve por ella ni espera a que termine: los botones, los campos, los
avisos y el cambio de paso siguen con los tiempos de arriba. Lo que responde a
la persona (mirar, parpadear, cerrar los ojos, dudar) no pasa de 500 ms. Lo
único que se repite es de fondo y lento: el gato que flota unos píxeles y la luz
del cielo que se corre, con ciclos de segundos, sin destellos. Solo mueve con
transformación (posición, giro y escala) y opacidad, sin desenfoques. Con
«reducir movimiento», todo queda quieto y los cambios de ánimo se ven de una
vez, de forma y no de lugar. Y su JavaScript cuenta dentro del peso de EX-20, y
su costo se mide en el teléfono de referencia antes de publicar. Las demás
pantallas del sistema siguen con la regla de arriba. (Cambio del 11-dic-2026,
decisión de la fundadora: la entrada con el gato vivo y la noche con luz de
marca, aprobadas al planear el login y al rehacer su maqueta; es parte de la
vitrina que propone la brújula en C19.)

En el sitio público, en las lecturas largas, la cabecera se aparta al bajar y
vuelve al subir, y la barra «En esta página» ocupa su lugar: es lo único que
responde al desplazamiento, solo con posición y opacidad, con los tiempos de
esta regla. Con «reducir movimiento» la cabecera no se aparta. En el sistema no
se usa. (Cambio del 12-dic-2026, decisión de la fundadora al refinar la marca:
el sitio gana calma. La guía de marca, versión 6, muestra la barra «En esta
página»; la cabecera que se aparta vive en el sitio, con su prueba en
`Coddvisor/web`.)

**EX-18. Se lee y se toca sin esfuerzo.** Contraste según WCAG 2.2 nivel AA.
Un estado nunca depende solo del color: lleva ícono y texto. Los colores de
estado (correcto, aviso, error) solo marcan un estado: nunca pintan un botón,
un título ni un adorno, para que el rojo siempre quiera decir lo mismo. Un
enlace suelto o dentro de una frase va subrayado; un botón o una tarjeta se
reconocen por su forma. La tarjeta de lectura del sitio y de la marca (imagen,
etiqueta, título y fecha) no lleva caja: se reconoce por su imagen y su título,
un solo enlace la cubre entera, y su título se subraya al pasar el puntero y al
recibir el foco. (Cambio del 12-dic-2026, decisión de la fundadora al refinar
la marca: una caja alrededor de cada tarjeta suma ruido, y la imagen y el título
ya dicen dónde empieza y dónde termina.) Si el borde es lo único que dice dónde está un campo,
una casilla o un control, ese borde llega a 3 a 1: es el borde de control, más
fuerte que el que separa. Ningún objetivo táctil mide menos de 24 por 24
píxeles; las acciones principales, 48. Modo claro por defecto y modo oscuro
disponible, los dos desde las mismas medidas. Las pantallas de entrada son la
excepción: abren de noche, con la luz de la marca, y el día queda a un toque y
se recuerda en el equipo. (Cambio del 11-dic-2026, decisión de la fundadora.) (Cambio del 4-dic-2026: los
colores de estado y los enlaces. Cambio del 7-dic-2026, decisión de la
fundadora: el borde de control.)

**EX-19. Los textos, los números y las fechas no se arman a mano.** Todo texto
vive en el catálogo de textos, con su clave. Los importes, las fechas y las
horas los escribe el formateador del idioma y el país: en el Perú, «S/
1,234.50» y «19/11/2026», con el día y el mes en dos cifras y el año en
cuatro. El mismo idioma se escribe distinto en Colombia, Chile o España, así
que nunca se pegan pedazos de frase ni símbolos.

En una tabla o junto a un registro, la fecha de hoy se escribe «Hoy» y la de
ayer, «Ayer»; cualquier otra, pasada o futura, con día, mes y año. Hoy y ayer
se cuentan con el día del local, en su zona horaria, nunca con la hora del
aparato. Lo que sale del sistema o se guarda fuera (un comprobante, lo que se
imprime o se exporta, un mensaje) y el campo donde se escribe una fecha llevan
siempre día, mes y año, porque se leen otro día. Una frase con fecha («Se
anuló hoy», «Se anuló el 08/12/2026») tiene una clave para cada caso, nunca un
pedazo pegado. No son una fecha y siguen como están: el plazo de un estado
(«vence en 3 días», EX-08), la comparación con otro período («frente al martes
pasado») y el eje de un gráfico. Nunca «mar 8-dic», «8 de diciembre» ni
«08/12/26».

Un dato que falta también lo escribe el formateador: una raya «—» en el color
del texto apagado. Nunca un cero, que es un dato; nunca un espacio en blanco,
que parece que no cargó; nunca en rojo, que pide atención. (Cambio del
4-dic-2026. Cambio del 10-dic-2026: antes, el año iba en dos cifras,
«19/11/26», y la regla no decía nada de hoy ni de ayer.)

### Qué tan rápido

**EX-20. La velocidad se mide en un Android de gama baja.** El teléfono de
referencia es un Galaxy A16 o A07 con una red lenta.

| Qué                                        | Meta                      |
|--------------------------------------------|---------------------------|
| Respuesta a un toque                       | 200 milisegundos o menos  |
| Registrar un producto en una venta         | Menos de 100 milisegundos |
| JavaScript de una pantalla de la oficina   | Unos 300 KiB              |
| Vender en la caja                          | Funciona sin internet     |

Lo que tarda más de un segundo muestra avance. Lo que tarda más de diez se
hace en segundo plano y avisa al terminar.

## Cómo se comprueba

Una regla de diseño vale si se mide. Antes de cada fase:

- **Cinco personas reales por rubro** hacen las tareas principales sin ayuda.
- **Tareas completadas sin ayuda:** meta de nueve de cada diez.
- **Facilidad percibida** de cada tarea, en una escala de uno a siete.
- **Tiempo** de la primera venta, de un cobro y del cierre de caja.
- **Contactos de soporte** por cliente activo al mes. Si el sistema es
  entendible, este número baja.

Las metas son hipótesis: se ajustan con los primeros pilotos. Queda por probar
con usuarios el trato de usted, porque otras aplicaciones peruanas de pagos tutean.

## Lo que se revisa solo

- Colores, tiempos y curvas de movimiento escritos a mano, y símbolos de
  moneda: guardia de valores fijos (VF-03, VF-06 y VF-05).
- Desde la primera pantalla (entrar, 26-nov-2026), `npm run verificar` revisa en
  `sistema/aplicaciones/oficina/pruebas/paginas.test.ts`: que las páginas no
  escriban texto fuera del catálogo y que toda clave exista (EX-19), sin punto
  medio ni frases de más de 25 palabras (EX-02); un solo botón ámbar por
  pantalla (EX-10); objetivos de 48 px en botones, enlaces y campos (EX-18);
  colores solo por su papel y contraste AA de cada pareja, en claro y en oscuro
  (EX-17, EX-18); y el peso del JavaScript de cada pantalla (EX-20).
- Desde el 4-dic-2026 revisa también, en las hojas de la oficina y de la
  comunidad (`sistema/aplicaciones/servicio/comunidad/pruebas/paginas.test.ts`),
  que nada lleve sombra en reposo (EX-17), que los colores de estado solo
  marquen un estado y que todo enlace vaya subrayado (EX-18).
- Desde el 6-dic-2026, en las mismas dos hojas: que los tiempos sean los de
  `medidas.css`, ninguno de más de 200 ms y con una sola curva; que solo se
  muevan la forma, la opacidad y el color; que todo lo que se desplaza viva
  dentro de `@media (prefers-reduced-motion: no-preference)`; y que el botón
  principal se hunda lo que mide su filete, o se oscurezca con «reducir
  movimiento» (EX-17, EX-20).
- También desde el 6-dic-2026, en las páginas de la oficina: que toda barra de
  avance la nombre un texto que va antes y que ninguna tarjeta tenga más de un
  elemento con la clase `cifra` (EX-21). Toda cifra que muestra una tarjeta
  lleva esa clase; una cifra sin ella no la ve la prueba, la ve el revisor. La
  comparación con el período anterior no la lleva: acompaña a su cifra. En la
  tarjeta de un gráfico, la cifra de la parte tocada es un solo elemento que
  cambia de valor, no uno escondido por cada parte.
- Desde el 8-dic-2026, en la maqueta del ERP, la prueba `cm`
  (`prototipos/erp/pruebas/cm/`) recorre el menú con cuatro planes y cuatro
  personas. Revisa que ninguna pestaña lleve a otra fila, que el «…» no repita
  su grupo, que cada título diga el nombre de su fila, que dos filas no lleven
  al mismo lugar ni se llamen igual, y que ni el menú ni el buscador ofrezcan
  una pantalla que no está en el rol. También revisa que el buscador y la ayuda usen los nombres del menú
  (EX-22). La prueba `sp` revisa que lo que el plan no trae no aparezca. Cuando
  el menú llegue a `sistema/` o al monorepo nuevo, su prueba hace las mismas
  revisiones.
- Desde el 9-dic-2026, la misma prueba `cm` revisa que ningún grupo del menú
  pase de nueve filas, con cuatro planes y cuatro personas (EX-25). Un control
  junta otra vez Inventario y Productos, y la revisión tiene que avisar. Que
  cada fila sea del trabajo de su grupo lo ve el revisor. Para eso lee la fila
  con el nombre del grupo delante.
- Desde el 9-dic-2026, la prueba `cm` también abre cada pantalla del menú, con
  cuatro planes y cuatro personas, y revisa que la barra del celular marque una
  sola pestaña: la del grupo de la fila marcada, o «Más» (EX-26). Con la dueña
  revisa además Ajustes, Ayuda y la ficha de algo de cada grupo. Un control
  quita la marca de «Más» en Traslados, y la revisión tiene que avisar.
- Desde el 9-dic-2026, la prueba `tr` (`prototipos/erp/pruebas/tr/`) revisa
  que cada traba venga apagada de fábrica y se pueda prender en «Reglas de su
  tienda» (EX-27). Recorre cada una sin prepararla: nadie pide autorización y
  lo hecho queda anotado. Después la prende y la misma acción pide el visto
  bueno de otra persona, o su PIN si también se prende el PIN. Revisa que los
  datos guardados antes del cambio apaguen solos lo que nadie tocó, que las
  aprobaciones a distancia vengan apagadas en una tienda nueva, y recorre cada
  pantalla del menú con la dueña, el encargado y la vendedora: ninguna promete
  una traba que no está prendida. En Roles, lo que depende de una regla dice
  lo que esa regla vale hoy. Las pruebas que prueban una traba la prenden
  primero, como lo haría el dueño.
- Desde el 9-dic-2026, la prueba `pn` (`prototipos/erp/pruebas/pn/`) apaga el
  PIN en sus tres reglas y revisa que tocar el nombre baste: para cambiar quién
  vende, para autorizar una salida de dinero y un descuento, para cerrar la
  caja de otra persona y para marcar asistencia. Lo hecho queda a nombre de
  quien se tocó (EX-27). Con el PIN apagado recorre cada pantalla del menú con
  la dueña, el encargado y la vendedora, y ninguna lo nombra. Las escenas con
  el PIN prendido hacen de control: si el teclado dejara de salir, fallan.
- Desde el 9-dic-2026, la prueba `et` (`prototipos/erp/pruebas/et/`) revisa
  las etiquetas a medida (EX-28). Los diseños de fábrica entran en su tamaño,
  y lo guardado antes del cambio pasa a diseños. Elige, crea, cambia, usa y
  elimina un diseño, y deshace cada cosa. Revisa los avisos de «no entra» y
  de «sin código de barras», que un nombre largo no saque el código de barras
  de la etiqueta, el permiso, el camino de EX-22 y el buscador.
- Desde el 8-dic-2026, la prueba `sc` (`prototipos/erp/pruebas/sc/`) revisa
  «Su caja» en la maqueta. Compara las ventas del turno, medio por medio, con
  las ventas guardadas (EX-23). También revisa que quien lleva caja encuentre
  «Cerrar la caja» aunque la caja esté a nombre de otra persona, y que solo la
  cierre quien puede: toca su nombre, o pone su PIN si la tienda lo pide
  (EX-24 y EX-27).
- Desde el 10-dic-2026, el plan de la maqueta del Básico
  (`prototipos/basico/PLAN.md`) pide que su corrida de pruebas abra cada
  pantalla con lista de registros, en computadora y en celular, y falle si no
  muestra una tabla con sus encabezados o su pantalla vacía (EX-29), o si una
  fecha de una tabla no dice «Hoy», «Ayer» o día/mes/año según el día del
  local (EX-19). Que una lista nueva entre en esa revisión lo ve el revisor.
- Desde el 11-dic-2026, la escena de la bienvenida (EX-17) la revisan las pruebas
  de su maqueta (`prototipos/entrar/pruebas/`): que el formulario funcione sin
  ella, que se detenga fuera de la vista, que quede quieta con «reducir
  movimiento», que el cambio de paso no pase de 200 ms ni cambie el ancho o el
  alto, y que axe no encuentre fallas de WCAG 2.2 AA. Al construir la entrada,
  esas revisiones pasan a sus pruebas de Playwright, y la de tiempos de
  `paquetes/tokens` nombra la excepción.
- El catálogo de textos vive en `sistema/diseno/textos/`, un archivo por idioma
  y país, con claves. Una frase con datos lleva sus huecos con nombre
  («{negocio} en Coddvisor»): nunca se arma pegando pedazos.
