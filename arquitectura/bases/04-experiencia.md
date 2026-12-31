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

## Treinta y tres reglas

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
píxeles (EX-18). (Cambio del 4-dic-2026.) El texto legal que entrega el
abogado, en `paquetes/textos/documentos/`, no se reescribe y queda fuera del
tope de palabras; solo esa carpeta. (Cambio del 25-dic-2026, plan de la ronda
R21 de Talento, decisión 1.)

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

Cada producto tiene una sola maqueta que manda en su diseño. La de Talento es
la navegable, `prototipos/talento/`; qué pasa si choca con una regla lo dice
`../talento/CLAUDE.md`, «La maqueta que manda». (Cambio del 29-dic-2026,
decisión de FA: Talento tenía dos, cada ronda seguía una distinta y lo
publicado no se parecía a la que FA esperaba.)

- **Lista:** una tabla (EX-29), con filtros guardados con nombre, estado con
  ícono y texto, acciones sobre varias filas a la vez y exportación siempre
  disponible. En el celular es la misma tabla: deja fija su primera columna y
  las demás corren hacia el lado, así el nombre de la fila no se pierde. Si
  lleva la casilla para elegir filas, la casilla queda fija junto a la primera
  columna. (Cambio del 4-dic-2026. Cambio del 10-dic-2026: antes, solo una
  tabla ancha era tabla en el celular.) Hay una sola excepción: «Quienes
  postulan», de Talento, que en una caja angosta es de filas (EX-29). (Cambio
  del 23-dic-2026, ronda R36 de Talento: EX-29 ya lo decía y esta línea la
  contradecía.)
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

En Talento, la tabla del teléfono esconde primero sus columnas secundarias
(en Mis avisos, «Vence» y «Postulantes»); si aun así no
cabe, se desliza como las demás. Lo que la persona necesita para actuar no se
pierde al esconderse: baja a la primera columna, con su palabra («8
postulantes»). (Cambio del 17-dic-2026, decisión de la
fundadora al revisar Mis avisos; lo pedía la especificación de R12 de
Talento. Cambio del 23-dic-2026, R43: «Postulantes» también se esconde y baja;
con su columna, el puesto se partía a media palabra.)

Las novedades de una campana no son registros: son avisos de algo que está en otra
parte, y van en filas que se tocan enteras, con una frase y su día. (Cambio del
30-dic-2026, R56 de Talento.)

Una sola lista es distinta en el teléfono: «Postulantes», también de
Talento (hasta el 28-dic-2026, «Quienes postulan»). En el teléfono, cada
postulación es una tarjeta, con sus etapas arriba, como en la maqueta: quién
es si ya se abrió, a qué opción postuló y un botón por cada respuesta que le
queda. Se abre en «Nuevos». Una
postulación no es un registro que el negocio anota y no lleva un importe que se
compare fila con fila; al correr las columnas quedaría escondido justo lo que
se busca, cuál falta abrir. (Cambio del 23-dic-2026, ronda R36 de Talento,
aprobada por FA. Cambio del 30-dic-2026, R41: antes, en el teléfono eran filas
de borde a borde y no tarjetas; FA eligió la maqueta `prototipos/talento/`, que
las lleva.) En la computadora se abre en columnas, una por etapa, con las mismas
tarjetas, y la tabla sigue a un toque. (Cambio del 28-dic-2026, ronda R41 de
Talento, que FA aprobó el 23-dic-2026; hasta el 30-dic-2026 se abría en la
tabla.)

Un registro anulado sigue en su tabla, para que se vea qué pasó, y se
distingue sin leer. Su estado va en la columna Estado, antes del importe: la
palabra en su pastilla roja, con su ícono (EX-18). Los demás dicen su estado
en la misma columna, con su ícono y sin fondo, para no recargar la tabla. Su
importe va tachado, y el total no lo cuenta. Como el importe queda fijo en el
celular, el tachado se ve sin correr la tabla. Junto al monto, el lector de
pantalla oye «anulada», porque el tachado no se anuncia. En una tabla que solo
tiene anulados, la pastilla va junto a su número. Su ficha lo dice una sola
vez, en un aviso rojo con su ícono. El gris solo no alcanza: el gris de una
fila también dice inactivo o apagado. (Cambio del 11-dic-2026, pedido al
revisar la maqueta del Básico. Lo anulado iba en gris, sin columna de estado,
y no se distinguía de lo apagado.)

Una tabla larga va por páginas, con la barra de la base al pie de la tabla,
dentro de su caja. A la izquierda dice cuáles se ven de cuántos: «51 a 100 de
1,480 ventas». A la derecha van «Anterior» y «Siguiente», de 48 px, que en los
extremos quedan desactivados, no escondidos. Cuántas filas lleva una página es
un dato, el mismo en todas las tablas. Con todo en una página, no hay barra.
Una tabla con páginas no lleva fila de total: el total va arriba, en su cifra,
y la barra dice cuántos son. La página sigue al abrir un registro y volver, y
vuelve a la primera al cambiar el período, lo buscado o un filtro. Al cambiar
de página, la vista sube a la tabla, el foco va a ella y el lector de pantalla
oye la página. Una tabla corta y completa, como «Cómo le pagaron» o la cuenta
de una caja, sigue con su total al pie. (Cambio del 11-dic-2026, pedido al
revisar la maqueta del Básico: «hay que hacer paginados en las tablas». Antes,
cada lista crecía de a 50 con «Ver más», y su pie repetía la cifra de arriba.)
En Talento, Mis avisos crece con «Ver más avisos» (RF-TAL-40): son decenas,
se leen en el teléfono y sus filtros ya dicen cuántos hay. El foco va al
primero de los que llegaron. (Escrito el 23-dic-2026, R43; ya era así.)

No son tabla: las tareas del inicio (EX-07), una tarjeta con su cifra
(EX-21), los productos que se tocan para vender, el carrito mientras se
vende, y una lista corta de cosas que se ajustan una por una con su botón,
como el equipo, los locales o los medios de cobro, que es una lista de filas.
(Regla nueva del 10-dic-2026, pedida al revisar la maqueta del Básico: el
historial de ventas y los gastos salían como filas sueltas, agrupadas por día
y sin columnas. Lleva el número 29 aunque vive aquí, porque los códigos no se
renumeran.)

**EX-32. Un período se elige igual en todas las pantallas, también entre dos
fechas.** Donde se elige un período, las píldoras son las mismas, con el mismo
nombre y en el mismo orden. Los períodos, sus nombres y los textos del
calendario son datos, no código: cada pantalla dice cuáles usa. La última
píldora es «Fechas», y con ella sale un solo campo con los dos días,
«01/12/2026 - 11/12/2026». Con cinco píldoras en el celular no hay sitio para
que la marca viaje (EX-08): la elegida se rellena en su lugar.

- **El campo** mide 48 px de alto o más (EX-18). En la computadora va a la
  derecha de las píldoras; en la tableta y el celular, debajo. Dice los dos
  días en cifras, también hoy, como todo campo de fecha (EX-19). Al elegir
  Fechas trae los días del período que se veía, para no empezar de cero.
- **Los calendarios**, Desde y Hasta, se abren a la vez al tocar el campo, lado
  a lado. Flotan sobre la pantalla, sin mover lo de abajo, con días de 36 px.
  En la tableta y el celular va uno solo, con las píldoras Desde y Hasta
  arriba; después de elegir Desde pasa solo a Hasta. Se cierran con «Listo»,
  con Escape, al tocar fuera o al salir con Tab, y se manejan también con el
  teclado. Un doble toque cuenta como uno.
- **El rango nunca queda mal.** Los días después de hoy van apagados. Si Desde
  queda después de Hasta, Hasta pasa a ese día, y al revés: no hace falta un
  error. Cuentan días enteros en la hora del país, desde las 00:00 de Desde
  hasta el final de Hasta.
- **La pantalla cambia con cada día que se toca.** La frase que nombra el
  período sale de esas fechas, como pide EX-19: «del 01/12/2026 al
  05/12/2026», «el 05/12/2026», «hoy». Lo elegido sigue al abrir un registro y
  volver.

En la maqueta del Básico, el Historial, Gastos y compras y Reportes tenían cada
uno su lista: Hoy, Semana, Mes y, en dos de ellas, Todo. No se podía mirar del
1 al 5 de diciembre. Se pidió «uno personalizado donde aparecen 2 calendarios,
uno desde y otro hasta». Después, que fuera un solo campo que abre los dos a la
vez. Al verlos abiertos dentro de la página, se pidió que flotaran, más
pequeños, con menos espacio en el celular y con el campo a la derecha. (Regla
nueva del 11-dic-2026, pedida al revisar la maqueta del Básico. Lleva el número
32 aunque vive aquí, porque los códigos no se renumeran.)

**EX-21. Una tarjeta, un tema, una cifra.** Cada tarjeta habla de una sola
cosa y muestra, como mucho, una cifra que se lee de un vistazo. Si una tarjeta
pide dos cifras, son dos tarjetas: en el celular, una tarjeta con tres números
obliga a leerla entera para encontrar el que importa. Toda meta o avance se
dice primero con texto («Paso 2 de 4», «Le faltan S/ 271.00 para su meta»)
y después con su barra: la barra acompaña, nunca va sola. (Regla nueva del
6-dic-2026. Lleva el número 21 aunque vive aquí, porque los códigos no se
renumeran.)

Una excepción: un aviso de trabajo lleva en una sola tarjeta una cifra por
cada opción de sueldo (la tarjeta de la lista y el panel del aviso). Son la
misma medida, lo que paga el mismo puesto, y la persona las compara para
elegir a cuál postular; en tarjetas separadas parecerían avisos distintos.
(Cambio del 25-dic-2026, ronda R36 de Talento. Cambio del 30-dic-2026, R59: la
tarjeta de la lista muestra la primera opción y dice cuántas más hay, como la
maqueta; las cifras juntas quedan en el aviso abierto.)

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

**EX-30. Las cifras de arriba se leen de un vistazo.** Cuántas cifras van
arriba lo decide la pantalla, nunca lo que el negocio configura. Lo que se
reparte entre medios de cobro, categorías, sedes o cajas va debajo, en una
tabla con una fila por cada uno (EX-29). Así las cifras miden lo mismo con un
medio de cobro que con doce. En el celular, la tabla se empieza a ver sin
bajar. Cada cifra dice su etiqueta, su número y, si hace falta, una nota o su
comparación (EX-21). La nota cabe en un renglón, también en el celular. El
detalle va donde se toca: un enlace corto lleva a donde se ve, como «Faltan 2
costos». Lo que precisa una comparación, como «hasta la misma hora», lo oye el
lector de pantalla. La cifra no lleva ícono: su etiqueta dice qué es. La flecha
de la comparación y la insignia de un estado sí van, porque dicen algo (EX-18).

En la maqueta del Básico, el Historial y la Caja llevaban una tarjeta por medio
de cobro. Los medios los configura el dueño: con seis prendidos salían siete
tarjetas. Cada cifra llevaba su ícono en un cuadro de color, y en Reportes las
notas ocupaban dos o tres renglones. Se preguntó «Y si son necesarios los
iconos en los kpis?» y se dijo «En reportes en los kpis de ventas los veo
cargados». (Regla nueva del 11-dic-2026, pedida al revisar la maqueta del
Básico. Lleva el número 30 aunque vive aquí, porque los códigos no se
renumeran.)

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
pestaña, marca «Más». Si la pantalla no tiene fila (en la maqueta del ERP,
Ajustes y Ayuda), marca la cuenta cuando la barra la tiene, y «Más» cuando no.
Siempre hay una pestaña marcada, y solo una. Una pantalla que ocupa todo, como
la caja del punto de venta, no lleva la barra.

En la maqueta, la barra del celular solo marcaba Inicio, Ventas, Compras y
Productos. En Dinero, Reportes, Personal, Control, Canales y Clientes no
marcaba nada. Cuando Inventario salió de Productos, sus seis pantallas también
se quedaron sin marca. Quien llegaba desde un aviso o desde el buscador no
sabía en qué parte estaba. (Regla nueva del 9-dic-2026, a pedido de la
fundadora. Lleva el número 26 aunque vive aquí, porque los códigos no se
renumeran.)

(Cambio del 22-dic-2026, «La web arranca»: antes, una pantalla sin fila
marcaba siempre «Más». La web del sistema lleva la cuenta como último lugar de
la barra, como Talento, y lo que no tiene fila es casi siempre de la cuenta.
La maqueta del ERP no tiene cuenta en la barra y conserva «Más».)

(Cambio del 30-dic-2026, R56 de Talento: en Novedades la marca va en la campana de
la cabecera, que se ve también en el celular, y la barra de abajo no marca nada.
Antes habría marcado la cuenta, que es otro lugar.)

**EX-33. La cabecera no se mueve al cambiar de pantalla.** El logotipo, el
menú, el botón de la derecha y el pie están en el mismo lugar en todas las
pantallas. Lo que cambia de ancho es el contenido: una lista ocupa la página
entera, y un formulario corto o la tarjeta de entrar van al centro, más
angostos. En Talento, la cabecera y el pie van de borde a borde de la pantalla
y el contenido, centrado, como en su maqueta: por eso el título ya no empieza
siempre debajo del logotipo. (Cambio del 30-dic-2026, R59, decisión de FA: manda
la maqueta. Antes, una página con portada usaba la página entera para que
empezara ahí.) La barra de desplazamiento está siempre,
también en una pantalla que entra entera: donde ocupa lugar, si apareciera y
desapareciera, correría la cabecera. No cuentan las
pantallas sin menú, como la entrada del sistema y los documentos legales: su
cabecera es otra.

En Talento, desde 1240 px de pantalla, el logotipo saltaba 108 px al pasar de
«Avisos» a «Para negocios»: cuatro pantallas tenían su propia cabecera, de
1024 px. La ronda R36 las hizo así y anotó que se corregiría si molestaba. Se
corrigió llevándolas al ancho de las demás, y la medida de 1024 px ya no
existe. (Regla nueva del 28-dic-2026, pedida al revisar Talento publicado.
Lleva el número 33 aunque vive aquí, porque los códigos no se renumeran.)

**EX-23. El dinero dice cómo entró.** Donde se resumen las ventas de un turno
o de un día, van por medio de cobro: uno por cada medio con que se cobró,
aunque hoy esté apagado (RF-CAJ-01). Cada medio dice cuántas ventas lo usaron
y cuánto suman. Van en una tabla, una fila por medio, nunca una tarjeta por
medio (EX-30). (Cambio del 10-dic-2026: antes, decía «medio de pago» y una
lista fija: efectivo, Yape, Plin, tarjeta, transferencia o vale. Cambio del
11-dic-2026: la tabla.) Lo que entró o salió sin ser venta va aparte, con
su motivo. Quien
cuenta la caja a ciegas ve sus propias ventas, como en «Su turno», pero no lo
que debería haber en la caja.

En la maqueta, «Su caja» mostraba solo las entradas y salidas de dinero, sin
las ventas. La fundadora preguntó si ahí se veían las ventas, porque no salía
el medio de pago. «El día, caja por caja» ya las separaba por medio. (Regla
nueva del 8-dic-2026, a partir de esa pregunta. Lleva el número 23 aunque
vive aquí, porque los códigos no se renumeran.)

**EX-31. Cada cosa se dice una vez, y lo de otros días tiene su pantalla.** Una
pantalla muestra cada dato una sola vez. Si dos bloques dicen lo mismo, como el
fondo de la caja o una salida, se juntan en uno. Un bloque sin nada que decir
no sale; si la pantalla entera queda vacía, enseña (EX-14). Lo que se mira a
veces, como lo cobrado por cada medio, va plegado bajo su título. En una
pantalla del trabajo del día, lo de otros días va a su propia pantalla, con un
enlace que la nombra. Así, en el celular, lo de hoy se ve sin bajar. Dentro de
una tabla vale igual. Una columna que se saca de otra de la misma fila, como el
porcentaje de un importe, va solo si se lee de un vistazo. Si no, repite la
fila y confunde.

En la maqueta del Básico, la Caja abierta tenía siete bloques. Lo que debía
haber y lo que entró y salió repetían el fondo, las entradas y las salidas, con
filas en cero. Debajo iban las últimas treinta cajas cerradas. Se preguntó «En
caja no te parece mucha la información que muestra y totalmente necesaria?».
Ahora son cuatro, y las cajas cerradas tienen su pantalla. En Lo más vendido,
la columna «Parte» daba lo cobrado de cada producto como porcentaje: la tabla
iba por unidades, y con 40 productos las partes iban del 0 % al 6 %. Se quitó.
En Por categoría se queda: son pocas filas, y «Mercadería, 70 %» se lee. (Regla
nueva del 11-dic-2026, pedida al revisar la maqueta del Básico. Lleva el número
31 aunque vive aquí, porque los códigos no se renumeran.)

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
siguen con la regla de arriba, salvo la escena de la bienvenida y la pantalla de arranque, abajo.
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

Una tercera excepción, para la pantalla de arranque de la app: lo que se ve al
tocar el ícono, mientras la app abre (el ícono con su gato y el nombre debajo),
puede moverse solo un segundo: el gato hace un gesto que dice qué es la app y
parpadea. Cumple siete condiciones. Nunca demora la app: si la app está lista
antes, la salida empieza en ese momento. El primer cuadro es la imagen quieta
que el teléfono muestra mientras abre, así que el paso no se nota. Si la app
tarda, lo único que se repite es un parpadeo cada pocos segundos. La salida
desvanece todo en 200 ms y corre aparte del gesto, que termina mientras se
desvanece en vez de congelarse. Solo mueve con transformación (posición, giro y
escala) y opacidad, sin desenfoques ni destellos. Con «reducir movimiento»
queda la imagen quieta y la salida se desvanece. Y si la animación no carga,
queda la imagen quieta; su costo se mide en el teléfono de referencia antes de
publicar. El movimiento es un dato que la app lee, no valores escritos en una
pantalla (`marca/taller/arranque-talento/movimiento.json`). (Cambio del
15-dic-2026, decisión de la fundadora con el arranque de Talento; C28 de la
brújula.)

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
un título ni un adorno, para que el rojo siempre quiera decir lo mismo. Una
excepción, de Talento: «Me interesa», en la tarjeta de quien postula, lleva
su corazón, su letra y su borde en ese rojo, como en la maqueta que eligió FA.
Es el único. (Cambio del 30-dic-2026, R41.) Un
enlace dentro de una frase va subrayado; un botón, una tarjeta o una fila se
reconocen por su forma. El botón discreto es un ícono con su palabra, sin
relleno y sin subrayado, de 48 px de alto: se reconoce por su ícono y su alto,
como una fila. Va en el gris del texto, nunca en el azul de los enlaces: un
enlace azul suelto se subraya, aunque lleve su ícono o su flecha. Es para lo
que acompaña sin pedir atención, como volver, salir o reportar. Sin su ícono no
vale: un enlace suelto que solo es una palabra sigue subrayado, porque nada más
dice que se toca. (Cambio del 23-dic-2026, ronda R36
de Talento, aprobada por FA. Antes, todo enlace suelto iba subrayado: «Volver»,
«Salir de su cuenta» y «Reportar este aviso» quedaban como renglones azules
sueltos, se leían como un menú sin terminar y competían con el botón ámbar.) La
tarjeta de lectura del sitio y de la marca (imagen,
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
se recuerda en el equipo. (Cambio del 11-dic-2026, decisión de la fundadora.)
En Talento, «Entrar» sigue lo elegido en «Mi cuenta», como toda su web
(RF-TAL-43; cambio del 23-dic-2026, R35). (Cambio del 4-dic-2026: los
colores de estado y los enlaces. Cambio del 7-dic-2026, decisión de la
fundadora: el borde de control.)

Una excepción, para el dinero: el ícono de un registro, un medio de cobro o un
movimiento lleva el tono de lo que cuenta. Verde, lo que entra; amarillo, lo
que sale; rojo, lo anulado; azul, lo demás. Índigo, lo cobrado que cae en una
cuenta o un aplicativo, y no en la caja. Cada tono dice lo mismo en todas las
pantallas. Va en el ícono y en el cuadro suave que lo lleva, o en la flecha de
una entrada o una salida. Nunca pinta la cifra, un botón ni un título. Las
cifras de arriba no llevan ícono (EX-30). Lo anulado lleva además su palabra,
«Anulada» o «Anulado», en una pastilla roja con su fondo, para que se note sin
leer. Así, el rojo dice error o anulado, y la palabra de al lado dice cuál. El
tono nunca va solo: la etiqueta, la palabra o la flecha dicen lo mismo. El
ícono llega a 4.5 a 1 sobre su cuadro, y cada tono se distingue de los demás en
claro y en oscuro. (Cambio del 11-dic-2026, pedido al revisar la maqueta del
Básico. Los íconos iban todos en azul, y lo anulado, en gris, no se distinguía.
Antes, los colores de estado solo marcaban un estado. El índigo se aprobó ese
día para la maqueta; en `paquetes/tokens` está pendiente.)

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
«08/12/26», salvo en las pantallas de Talento, como dice abajo.

En las pantallas de Talento la fecha va en palabras, como en su maqueta: «Lunes
25 de enero» sola, «Venció el domingo 27 de diciembre» en una frase. Lleva el año
solo si no es el actual: «Viernes 1 de enero de 2027». «Hoy» y «Ayer» siguen
igual. La escribe el mismo formateador (`fechaEnPalabras`), con el nombre del día y
del mes en el idioma del catálogo. Lo que sale del sistema y los campos de fecha
siguen en cifras. Empieza en Mis avisos y en la página del aviso; las demás
pantallas de Talento pasan con R59. El porqué: quien publica un aviso piensa en
qué día de la semana se le vence, y FA decidió que la maqueta navegable manda en
el diseño de Talento. (Cambio del 30-dic-2026, R43, aprobado por FA ese día en la
sesión de coordinación: antes, también en Talento iba «25/01/2027».)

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
  marquen un estado y que todo enlace vaya subrayado (EX-18). Esas dos hojas no
  tienen botón discreto. En la maqueta de Talento lo revisa
  `sistema/herramientas/maqueta-y-requerimientos.test.mjs`: sin subrayado solo
  pasa lo que lleva su ícono, su palabra, el gris del texto y 48 px de alto.
  (Cambio del 23-dic-2026, ronda R36.)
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
  quita la marca de «Más» en Traslados, y la revisión tiene que avisar. La
  barra de la maqueta no tiene cuenta: por eso Ajustes y Ayuda siguen
  marcando «Más» (EX-26, cambio del 22-dic-2026).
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
- Desde el 11-dic-2026, la corrida de la maqueta del Básico
  (`prototipos/basico/pruebas/`) revisa lo pedido ese día. En el Historial, la
  anulada dice «Anulada» en su pastilla, en la columna Estado, y su total va
  tachado; las tablas largas van por páginas, sin fila de total (EX-29). Con
  seis medios de cobro prendidos, el Historial y la Caja muestran las mismas
  cifras de arriba que con tres; ninguna lleva ícono, y en Reportes ninguna
  nota pasa de un renglón a 375 px (EX-30). La Caja abierta dice cada cosa una
  vez, y las cajas cerradas tienen su pantalla (EX-31). El período se elige con
  la pieza de la base: el campo único, los calendarios que flotan y el
  calendario único del celular (EX-32). Que una pantalla nueva entre en estas
  revisiones lo ve el revisor.
- Desde el 28-dic-2026, tres pruebas de Talento miden la cabecera y el pie
  (EX-33). `marco-en-todas-las-rutas.e2e.ts` abre cada ruta con quien le toca
  y falla si la firma, el final de la cabecera o el pie no están donde en la
  primera. `portada.e2e.ts` hace el camino de Avisos a Para negocios y a
  Entrar, a 375, 1280 y 1440 px. Una ruta nueva no se puede olvidar: si no
  dice quién la ve, la frena `src/rutas-por-quien.test.ts`. Otra,
  `barra-de-desplazamiento.e2e.ts`, lo mide con la barra a la vista.
- El catálogo de textos vive en `sistema/diseno/textos/`, un archivo por idioma
  y país, con claves. Una frase con datos lleva sus huecos con nombre
  («{negocio} en Coddvisor»): nunca se arma pegando pedazos.
