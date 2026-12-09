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

## Veinticuatro reglas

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
este inicio. (Cambio del 6-dic-2026, decisión de la fundadora: antes no se
distinguían las dos pantallas.)

**EX-08. Una sola forma de cada cosa.** Una lista, un documento, una ficha y
un panel lateral. Quien aprende una pantalla ya sabe usar las demás.

- **Lista:** filtros guardados con nombre, estado con ícono y texto, acciones
  sobre varias filas a la vez y exportación siempre disponible. En el celular,
  una tabla ancha deja fija su primera columna y las demás corren hacia el
  lado: el nombre de la fila no se pierde. (Cambio del 4-dic-2026.)
- **Documento:** un solo formulario. Los valores salen del cliente, luego del
  producto, luego de la empresa. Se guarda solo como borrador.
- **Estado:** una sola frase por documento («Por cobrar, vence en 3 días»). Por
  dentro se guardan lo fiscal y el cobro por separado; a la persona no se le
  muestran como columnas sueltas que se contradicen.
- **Dos densidades, un solo sistema:** en el celular, para el dueño, una
  columna y una decisión por pantalla. En el escritorio, para el contador o el
  administrador, listas densas con filtros y acciones sobre varias filas.
- **Elegir entre pocas opciones** (Hoy, Semana o Mes; la sede; la caja):
  píldoras de 48 px de alto, que son radios con forma de píldora. Se elige
  una sola, la elegida va rellena en tinta, nunca en ámbar, y se elige también
  con el teclado. Su marca viaja como pide EX-17. (Cambio del 6-dic-2026,
  decisión de la fundadora.)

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

**EX-23. El dinero dice cómo entró.** Donde se resumen las ventas de un turno
o de un día, van por medio de pago: efectivo, Yape, Plin, tarjeta,
transferencia o vale. Cada medio dice cuántas ventas lo usaron y cuánto
suman. Lo que entró o salió sin ser venta va aparte, con su motivo. Quien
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
su PIN. Lo que un rol nunca hace y lo que el plan no trae siguen sin aparecer.

En la maqueta, Lucía vendía en la caja de Gamarra, que abrió Diego. Buscó
«Cerrar la caja» en el «…» y no estaba, y nada le decía por qué. La fundadora
preguntó cuál era la opción para cerrar la caja. Ahora sale a quien lleva
caja. Si la caja está a nombre de otra persona, la cierra esa persona o quien
puede cerrar todas, con su PIN. El cierre queda a nombre de quien puso su PIN.
(Regla nueva del 8-dic-2026, a partir de esa pregunta. Lleva el número 24
aunque vive aquí, porque los códigos no se renumeran.)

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

**EX-18. Se lee y se toca sin esfuerzo.** Contraste según WCAG 2.2 nivel AA.
Un estado nunca depende solo del color: lleva ícono y texto. Los colores de
estado (correcto, aviso, error) solo marcan un estado: nunca pintan un botón,
un título ni un adorno, para que el rojo siempre quiera decir lo mismo. Un
enlace suelto o dentro de una frase va subrayado; un botón o una tarjeta se
reconocen por su forma. Si el borde es lo único que dice dónde está un campo,
una casilla o un control, ese borde llega a 3 a 1: es el borde de control, más
fuerte que el que separa. Ningún objetivo táctil mide menos de 24 por 24
píxeles; las acciones principales, 48. Modo claro por defecto y modo oscuro
disponible, los dos desde las mismas medidas. (Cambio del 4-dic-2026: los
colores de estado y los enlaces. Cambio del 7-dic-2026, decisión de la
fundadora: el borde de control.)

**EX-19. Los textos, los números y las fechas no se arman a mano.** Todo texto
vive en el catálogo de textos, con su clave. Los importes, las fechas y las
horas los escribe el formateador del idioma y el país: en el Perú, «S/
1,234.50» y «19/11/26». El mismo idioma se escribe distinto en Colombia,
Chile o España, así que nunca se pegan pedazos de frase ni símbolos.
Un dato que falta también lo escribe el formateador: una raya «—» en el color
del texto apagado. Nunca un cero, que es un dato; nunca un espacio en blanco,
que parece que no cargó; nunca en rojo, que pide atención. (Cambio del
4-dic-2026.)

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
- Desde el 8-dic-2026, la prueba `sc` (`prototipos/erp/pruebas/sc/`) revisa
  «Su caja» en la maqueta. Compara las ventas del turno, medio por medio, con
  las ventas guardadas (EX-23). También revisa que quien lleva caja encuentre
  «Cerrar la caja» aunque la caja esté a nombre de otra persona, y que solo la
  cierre, con su PIN, quien puede (EX-24).
- El catálogo de textos vive en `sistema/diseno/textos/`, un archivo por idioma
  y país, con claves. Una frase con datos lleva sus huecos con nombre
  («{negocio} en Coddvisor»): nunca se arma pegando pedazos.
