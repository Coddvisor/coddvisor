# La comunidad se muda a la base nueva

Autor: FA
Fecha: 2026-12-25
Cumple: BD-01, BD-05, BD-09, BD-14, BD-15, BD-16, BD-18, CT-01, RNF-DIS-02, RNF-DIS-03, RNF-PRI-06, RNF-SEG-05
Aprobó: FA, 2026-12-25

## Para qué

La comunidad (comunidad.coddvisor.com) hoy solo se lee, y responde desde la
base vieja, `coddvisor-sistema`. Esa base se va a retirar. Las cuentas con las
que la gente entra a Coddvisor viven en otra, la base pública
(`coddvisor-talento-comunidad`). El 20-dic-2026 se decidió que la comunidad se
muda ahí antes de que alguien pueda escribir en ella
(`../../propuestas/bases-por-producto.md`, paso 6).

Es como una sala de lectura que quedó en el local viejo, el que se va a
cerrar, mientras el registro de socios ya está en el local nuevo. Mientras la
sala solo se lee, funciona. El día que los socios puedan escribir, la sala
tiene que estar al lado del registro.

Por eso esta función va antes que todo lo demás de la comunidad: entrar,
seguir, los avisos y publicar esperan a la mudanza.

Esta función deja la comunidad respondiendo desde la base pública, con las
mismas páginas en las mismas direcciones. La base vieja queda en reposo:
apagarla y borrarla es otra función, para después (sección 6).

## Quién lo usa

Nadie ve una pantalla nueva. La sienten:

- **quien lee la comunidad**, que no nota nada: cada enlace que guardó o que
  encontró en un buscador sigue abriendo lo mismo;
- **el equipo que responde en las guías del sitio**, cuyas respuestas siguen
  llegando solas a la comunidad, cada hora;
- **quien construya lo que sigue** (entrar, seguir, publicar), que encuentra
  todo en la base pública, al día y cerrado;
- **un administrador del repositorio**, que aprueba el cambio, decide si se
  vuelve atrás y carga las llaves.

## Lo que hace

### 1. Se arma de nuevo, no se copia

Decidido el 25-dic-2026 (FA). La comunidad se arma en la base pública desde
sus dos fuentes, que no se mudan:

| Qué | De dónde sale |
|---|---|
| Los espacios, los temas y las preguntas de ejemplo con sus respuestas | Del repositorio, donde el equipo las aprobó |
| Las preguntas que la gente hizo en las guías, con la respuesta del equipo y su «A mí también me pasa» | Del sitio, que las vuelve a entregar como hoy, cada hora |

Es como abrir el local nuevo con mercadería del almacén, no con las cajas del
local viejo. Se gana que nada del sistema anterior llega a la base pública. Se
paga con la comprobación de la sección 3.

Se descartó copiar la base vieja: es una operación a mano entre dos bases
reales, que las reglas no permiten, y arrastra las tablas del sistema
anterior.

**Dos cosas sí viajan**, porque sin ellas las páginas no saldrían iguales:

- **El momento en que se cargaron las preguntas de ejemplo.** Hoy cada una
  muestra ese día, y las listas se ordenan por él. Las 94 se cargaron juntas,
  en un mismo instante, que ya es público: sale en las páginas. Armadas de
  nuevo nacerían con la fecha de la mudanza. Ese instante pasa a ser un dato
  que acompaña al contenido.
- **La marca de lo que el sitio quitó.** Lo quitado no vuelve, aunque el sitio
  lo liste otra vez: puede ser un pedido de quien hizo la pregunta. Y su
  dirección sigue respondiendo «ya no está», no «nunca existió». Esta lista
  nunca entra al repositorio, que es público: sería un índice de lo que
  alguien pidió quitar. Viaja de una base a la otra por un paso automático, y
  solo si hay algo quitado.

Un paso automático, que solo lee, confirma el instante y dice cuántas marcas
hay, sin decir cuáles. Nadie corre nada a mano.

**La cuenta de la base vieja.** Antes de armar en la base real, y otra vez
antes del cambio, un paso automático cuenta las filas de cada tabla de la
comunidad y de las cuentas del sistema anterior, y entrega solo números. Hoy
nadie puede escribir en la comunidad, así que tiene que dar cero en todo lo
que escribe una persona: perfiles con cuenta, participantes, lo publicado sin
firma, «Me sirvió», seguimientos, consentimientos y textos retirados. Si algo
no da cero, la mudanza se detiene y un administrador decide con ese número a
la vista.

Las preguntas que llegaron de las guías sí llevan datos de quien preguntó,
como los muestra el sitio: su nombre de pila, su rol, su rubro y su región.
Vuelven a llegar desde el sitio, no desde la base vieja.

**El armado se ensaya entero antes de llegar a la base real.** En una base de
prueba se puede repetir las veces que haga falta, y armar dos veces deja lo
mismo que una. En la base real los cambios solo agregan y llegan solos al
unirse, por el mismo camino que los de Talento. Por eso un cambio de la
comunidad que falle ahí frenaría la publicación de Talento, y ninguno llega
sin haber pasado antes el ensayo en una base como la real.

### 2. Viaja todo lo construido, puesto al día, y escribir queda cerrado

Decidido el 25-dic-2026 (FA).

Lo construido para la comunidad son unas 10 000 líneas en la base, 35 tablas y
251 pruebas. Leer y escribir usan los mismos estantes: la pregunta que hoy se
lee es la misma que mañana alguien va a responder.

| Grupo | Cómo está | Qué se hace |
|---|---|---|
| Las conversaciones, los espacios, los perfiles y lo que carga el equipo | Bien, y en uso: es lo que hoy se lee | Viaja |
| Lo reservado: quién participa, lo que se publica sin firma, «Me sirvió», lo retirado y olvidar a una persona | Bien diseñado y probado. Ninguna pantalla lo usa | Viaja, cerrado |
| Seguir y los avisos dentro de la comunidad | Aprobado el 29-nov-2026 y probado. Sin pantallas | Viaja, cerrado |
| El correo de los avisos | Probado. Para funcionar lee la dirección de correo de cada cuenta. Le faltan el servicio de correo y el visto bueno del abogado | No viaja. Llega con su propia función |
| A qué cuenta apunta cada perfil | Apunta a las cuentas del sistema anterior, que ya no existen | Se pone al día: apunta a la cuenta única de Coddvisor |
| De dónde sale el país y su hora | Apunta a una lista de países que la base pública no tiene | Se pone al día: sigue siendo un dato, nunca fijo en el código |
| Cómo se abre cada puerta | Con las firmas del sistema anterior, en 68 lugares. También las usan las puertas de leer y la copia de las guías. La base pública no las tiene | Se pone al día: usa la forma de abrir puertas de la base pública |
| La entrada vieja a la comunidad | Hecha para las cuentas anteriores. Ya no sirve | No viaja. La reemplaza «Entrar a la comunidad», cuando se construya |

**«Puesto al día» es esta lista, y está cerrada:** la cuenta, el país, la
forma de abrir las puertas, y las reglas de hoy de la base pública para toda
tabla (su clase, su estado y sus sellos). Nada de la comunidad queda escrito
en lo que comparten las dos bases, porque la base del ERP nace sin nada de la
comunidad. Si una regla de las bases impide algo de esta lista, la regla se
cambia a la vista, en su propia solicitud, antes del código.

**Una excepción cuida a quien publica sin firma.** En la base pública, cada
fila anota qué cuenta la creó, y las conversaciones de la comunidad las puede
leer cualquier programa. Juntas, esas dos reglas delatarían a quien publica
sin firma. Las conversaciones de la comunidad no anotan la cuenta en ningún
lugar que otro permiso pueda leer, como en la base vieja.

**Viajan los casos de prueba, no los archivos.** Cada caso que hoy prueba la
comunidad tiene su par sobre la base pública, o figura en una lista de
retirados con su porqué. Solo se retiran los de la entrada vieja y los del
correo. Son lo que demuestra que la mudanza no rompió nada.

**Olvidar a una persona.** Hoy no hay ningún perfil. Queda cierto para cuando
los haya: con una sola cuenta para todo Coddvisor, no puede quedar un perfil
de la comunidad de una cuenta que se olvidó.

**Escribir sigue cerrado, y lo cierra un dato, no una promesa.** La comunidad
se abre para leer o para escribir, país por país, con una anotación en la
base. En la base pública nace abierta para leer en los mismos países que hoy y
cerrada para escribir en todos. Abrirla para escribir no es parte de esta
función.

**Lo de la comunidad en el sistema anterior queda congelado** desde el cambio:
no recibe cambios nuevos, y se retira junto con la base vieja.

### 3. Las mismas páginas en las mismas direcciones

El 25-dic-2026 la comunidad publica 111 direcciones: 94 conversaciones, sus
espacios y sus listas. Las 94 son preguntas de ejemplo: ninguna pregunta
de las guías está publicada todavía. Antes de cambiar nada, una comprobación
automática recorre la comunidad vieja y la nueva y las compara:

- cada dirección del mapa público de la vieja existe en la nueva, y ninguna
  sobra;
- cada conversación muestra el mismo título, la misma pregunta, la misma
  respuesta, las mismas señas («Pregunta de ejemplo», «Sale de una guía
  verificada» con su fecha), la misma fecha y los mismos números;
- las tres listas («Lo que más sirvió», «Lo nuevo» y «Sin responder») salen en
  el mismo orden, también en sus páginas siguientes;
- una lista fija de búsquedas devuelve lo mismo: al menos una por espacio y
  una que no encuentra nada;
- lo que la comunidad les dice a los buscadores es lo mismo: su mapa, sus
  indicaciones, y la respuesta de una dirección que no existe y de una que se
  quitó.

Antes del cambio, la comunidad nueva se lee en una dirección que no es pública
y que ningún buscador puede guardar.

Se admiten dos diferencias, y la comprobación las reconoce y las lista:

1. lo que el sitio publicó o corrigió en la hora que separa una lectura de la
   otra;
2. un «A mí también me pasa» más bajo en la nueva, cuando ese número bajó en
   el sitio. La vieja nunca lo baja; la nueva toma el de hoy.

Cualquier otra diferencia frena el cambio. Se arregla, y la comprobación corre
otra vez, entera.

Como hoy no hay nada de las guías que comparar, lo que llega de las guías se
comprueba además con preguntas de prueba, en una base de prueba: que entran,
que se corrigen, que lo quitado no vuelve y que su dirección responde «ya no
está».

### 4. El cambio, sin cerrar la comunidad

- La base vieja sigue respondiendo hasta que la nueva dio igual en la
  comprobación.
- El cambio lo aprueba un administrador. Se ensaya antes, entero, con la
  vuelta atrás incluida. Como las dos comunidades muestran lo mismo, quien
  está leyendo ve una o la otra, completas: nunca un cartel de «vuelva más
  tarde» ni una página a medias.
- Después del cambio hay una ventana para volver atrás con un solo paso. Vale
  7 días como valor de trabajo: la fija el administrador que aprueba. Vuelve
  atrás un administrador, si la comprobación falla o si las páginas dejan de
  responder.
- Durante la ventana los dos programas siguen vivos y los dos reciben lo de
  las guías, así volver atrás no pierde nada. Ningún cambio de contenido de
  la comunidad entra en esos días, salvo lo que llega solo del sitio.
- Al terminar la ventana, la comprobación corre otra vez.

Si después del cambio la base pública no responde, o no da turno porque se
llenó su tope de conexiones, la comunidad muestra lo que tenía guardado o pide
intentarlo otra vez. Nunca muestra un error con datos adentro. Si el sitio no
responde, la comunidad sigue mostrando lo que ya tenía y vuelve a pedirle a la
hora siguiente, como hoy.

### 5. Junto a las cuentas: qué se cuida y qué no

Antes se pedía que la comunidad viviera en una base propia
(`../../propuestas/comunidad-etapa-3.md`, sección 20, punto 6). El 20-dic-2026
se decidió que vive en la base pública, con su espacio propio y su permiso
propio. Esto es lo que la mudanza cuida y lo que no, dicho a la vista:

1. **Las llaves se comparten por ahora.** Decidido el 25-dic-2026 (FA). El
   proveedor les da el mismo llavero a todos los programas de un proyecto,
   también la llave con que se cambia la base. Quien tomara el programa de la
   comunidad alcanzaría lo mismo que quien tomara el de Talento. Lo que la
   mudanza sí hace: el programa de la comunidad entra a la base solo con el
   permiso de la comunidad. Eso cuida de un error del programa, no de quien lo
   tome.
2. **El permiso de la comunidad no lee nada privado.** Ni una cuenta, ni nada
   de una persona, ni nada de un negocio. Lo público de Talento lo puede leer
   como cualquiera. Al revés, el permiso de Talento no lee lo reservado de la
   comunidad. Lo comprueba una prueba por cada permiso.
3. **Un pico de lecturas en la comunidad no deja a nadie sin entrar.** El
   permiso de la comunidad tiene su propio tope de conexiones. El número sale
   de la prueba de carga y lo fija un administrador. Lo contrario ya está
   aceptado: un aviso viral de Talento puede poner lenta la comunidad
   (`../../propuestas/bases-por-producto.md`, «Qué pasa si»).
4. **Los contadores de la base pueden delatar a quien publica sin firma**, y
   ahora los ven también los permisos de Talento. La mudanza no lo cierra.
   Hoy nadie publica, así que no hay a quién delatar.

**Tres condiciones para abrir a escribir.** La comunidad no se abre para
escribir hasta que:

- su programa tenga llavero propio (punto 1);
- los contadores no delaten a nadie (punto 4);
- olvidar una cuenta de Coddvisor olvide también su perfil de la comunidad
  (sección 2). Hoy la puerta de olvidar de la base pública no sabe de la
  comunidad, y no hay ningún perfil que olvidar.

Las dos primeras también se cumplen si quien decide por Coddvisor acepta el
riesgo por escrito, con su porqué. No lo acepta una sesión ni lo da por hecho
un plan. La tercera no tiene esa salida: se cumple.

Las tres se anotan en `../../propuestas/comunidad-etapa-4.md`, en la lista de
lo que tiene que existir para abrir, en la misma entrega que hace el cambio.

### 6. La base vieja queda en reposo

Decidido el 25-dic-2026 (FA): la base vieja no se apaga ni se borra en esta
función, y no se contrata nada.

Al terminar la ventana de la sección 4:

- nada le pide nada a la base vieja: su programa deja de responder y de
  copiar las guías, y las tareas automáticas que la cambian se detienen, a la
  vista;
- no se borra ninguna fila, ninguna tabla ni el proyecto;
- sus llaves siguen guardadas donde están hoy.

Apagarla y borrarla es otra función, con su propia especificación. Espera a
que las copias de respaldo propias estén encendidas, porque la decisión del
20-dic-2026 pide sacar una última copia antes de borrar, y hoy esas copias
están apagadas (`../../propuestas/copias-de-respaldo.md`). Esa función lleva
lo ya decidido el 25-dic-2026: la última copia se guarda 8 semanas y la
destruye un administrador.

Mientras tanto la base vieja cuesta unos US$ 10 al mes, sin uso.

### 7. Los papeles quedan al día

El inventario de datos personales dice la verdad en cada momento, no solo al
final:

- cuando las tablas de la comunidad llegan a la base pública;
- mientras los datos viven en las dos bases, durante la ventana;
- cuando la base vieja queda en reposo.

En la entrega que hace el cambio, además:

- las propuestas de la comunidad dicen que vive en la base pública, que el
  correo llega después y cuáles son las tres condiciones para abrir;
- la propuesta de las bases dice que la mudanza está hecha y que el apagado
  sigue pendiente;
- la lista cerrada de lo que vive fuera de los negocios nombra lo de la
  comunidad en la base pública.

### 8. Lo que el plan tiene que decidir

Son preguntas de cómo. Esta especificación solo fija lo que tiene que quedar
cierto:

- **El país y su hora.** Diez partes de la comunidad apuntan a una lista de
  países que la base pública no tiene. Queda cierto: el país y su zona horaria
  son datos.
- **Dónde vive el código del programa.** Corre como un programa del proyecto
  público (sección 5, punto 1). El plan dice si su código se queda con el
  sistema anterior o se muda al lugar nuevo. Queda cierto: las páginas no
  cambian de diseño ni de textos en esta función.
- **Con qué se reemplazan las firmas** de las 68 puertas. Queda cierto: cada
  caso de prueba de hoy tiene su par.
- **Cómo se leen el instante, las marcas y la cuenta** de la base vieja sin que nadie
  corra nada a mano. Queda cierto: al repositorio llegan solo el instante y números.
- **Cómo salen iguales las direcciones**, y cuál es la lista de búsquedas.
  Queda cierto: la sección 3.

## Lo que cumple

- **BD-01 y BD-18.** Cada tabla de la comunidad llega registrada con su clase
  y con su estado, como toda tabla de la base pública.
- **BD-05.** El programa de la comunidad entra con el permiso mínimo: no lee
  nada privado.
- **BD-09.** Cada fila lleva sus sellos, y los llena la base. Las
  conversaciones de la comunidad no anotan la cuenta, para no delatar a quien
  publica sin firma.
- **BD-14.** Las puertas de la comunidad se abren con la forma de la base
  pública, y lo que es de la comunidad no queda en lo común a las dos bases.
- **BD-15 y CT-01.** La comunidad llega a la base pública por el camino de
  siempre, con cambios fechados y sellados que solo agregan. Nadie corre nada
  a mano en una base real.
- **BD-16.** Lo reservado de la comunidad sigue en la lista cerrada, ahora en
  la base pública.
- **RNF-DIS-02.** Armar la comunidad dos veces deja lo mismo que una, y la
  copia de las guías se puede repetir sin daño.
- **RNF-DIS-03.** Dice qué pasa cuando la base pública no responde, cuando no
  da turno y cuando el sitio no responde.
- **RNF-PRI-06.** El inventario de datos personales dice la verdad en cada
  momento de la mudanza.
- **RNF-SEG-05.** Ningún asistente cambia una base real: los cambios llegan
  por su flujo, y lo que se lee de la base vieja lo lee un paso automático.

## Fuera de alcance

- **Apagar y borrar la base vieja**, con su última copia: su propia función,
  cuando las copias de respaldo propias estén encendidas.
- **Encender las copias de respaldo propias**: paso 4 de la propuesta de las
  bases.
- **El correo de los avisos**: su propia función, cuando haya servicio de
  correo y visto bueno del abogado.
- **Darle a la comunidad su llavero propio** y cerrar lo de los contadores:
  condiciones para abrir a escribir.
- **Abrir la comunidad para escribir**, en cualquier país.
- **«Entrar a la comunidad»** con la cuenta de Coddvisor, y las pantallas de
  seguir, de los avisos y de publicar.
- **Lo que falta para abrir** (las normas, los frenos, los guardianes, «¿Hay
  un problema?»): `../../propuestas/comunidad-etapa-4.md`.
- **Los textos legales** de la comunidad y su revisión por el abogado.
- **Cambiar el diseño o los textos** de las páginas de la comunidad.
- **Darle al ERP su propio programa** en Cloudflare, aparte del de la
  comunidad: paso 10 de la propuesta de las bases.
- **Cambiar el tamaño de la base pública** o encender su recuperación al
  minuto: pasos 2 y 13.
- **El sitio**, que sigue en su base y entrega sus preguntas como hoy.

## Terminado cuando

- Dada una base como la real, la comunidad se arma dos veces seguidas y la
  segunda no cambia nada.
- Cada caso de prueba que hoy tiene la comunidad tiene su par sobre la base
  pública y pasa, o figura en la lista de retirados con su porqué.
- La cuenta de la base vieja da cero en todo lo que escribe una persona, o un
  administrador decidió con el número a la vista. Queda anotado.
- Dadas la comunidad vieja y la nueva, la comprobación de la sección 3 no
  encuentra ninguna diferencia fuera de las dos admitidas, antes del cambio y
  al terminar la ventana.
- Dado el permiso de la comunidad, cuando intenta leer una cuenta, algo de una
  persona o algo de un negocio, la base se lo niega. Dado el permiso de
  Talento, cuando intenta leer lo reservado de la comunidad, también.
- Dada una pregunta publicada sin firma en una base de prueba, ninguna columna
  que otro permiso pueda leer guarda la cuenta de quien la publicó.
- Dado un intento de publicar, responder, marcar o seguir en la comunidad
  nueva, la base lo rechaza porque escribir está cerrado.
- Dado que la base pública no responde, o que el tope de conexiones de la
  comunidad está lleno, la comunidad se degrada como dice la sección 4 y no
  muestra ningún dato en el error.
- El cambio y la vuelta atrás se ensayaron enteros antes de hacerlos.
- comunidad.coddvisor.com responde desde la base pública. Terminada la
  ventana, nada le pide nada a la base vieja, que sigue entera y en reposo.
- Las tres condiciones para abrir a escribir están anotadas en la propuesta de
  la etapa 4, y los documentos de la sección 7 dicen lo nuevo.
- La verificación de los dos lugares pasa.

## Dudas

Ninguna abierta para una persona. Las de cómo las responde el plan (sección
8).

## Aclaraciones

Control de calidad del 25-dic-2026: una lectura independiente encontró 24
puntos. Tres pedían una decisión; los demás los responden las bases y las
propuestas, y están corregidos arriba.

- 2026-12-25, FA: ¿el programa de la comunidad comparte el llavero con el de
  Talento? Sí, por ahora. Queda escrito que no se abre para escribir sin
  llavero propio o sin aceptar el riesgo por escrito (sección 5).
- 2026-12-25, FA: ¿se apaga y se borra la base vieja en esta función? No.
  Queda en reposo, y apagarla es otra función, cuando las copias propias estén
  encendidas (sección 6). Antes, esta especificación la apagaba y la borraba.
- 2026-12-25, FA: ¿viaja el correo de los avisos? No: llega con su propia
  función. Antes viajaba apagado (sección 2).
- 2026-12-25, FA: ¿qué cubre «puesto al día»? La lista cerrada de la sección
  2, que ahora incluye la forma de abrir las 68 puertas. La responden las
  bases (BD-14; BD-15, regla 6).
- 2026-12-25, FA: ¿las preguntas de ejemplo conservan su fecha y su orden? Sí:
  viajan como dato. Y lo que el sitio quitó sigue quitado (sección 1). Lo
  responden la sección 3 y la base 02, «lo quitado no vuelve».
- 2026-12-25, FA: ¿qué se cuenta en la base vieja, quién y cuándo? Sección 1.
  Lo responde el paso 6 de la propuesta de las bases.
- 2026-12-25, FA: ¿qué compara la comprobación y qué diferencias admite?
  Sección 3. Antes decía «ninguna diferencia» en un lugar y admitía una en
  otro.
- 2026-12-25, FA: ¿qué puede leer el permiso de la comunidad? Nada privado; lo
  público de Talento, sí (sección 5, punto 2). Lo responde BD-05. Antes decía
  «nada de Talento», que pedía cambiar esa regla.
- 2026-12-25, FA: ¿quién fija la ventana y quién vuelve atrás? Un
  administrador (sección 4). Antes, «Terminado cuando» fijaba siete días.
- 2026-12-25, FA: ¿dónde se anotan las condiciones para abrir? En la propuesta
  de la etapa 4, como pide `../LEEME.md` para lo que sobrevive al plan.
- 2026-12-25, FA: ¿cuándo cambia el inventario de datos personales? En cada
  momento en que los datos cambian de lugar (sección 7). Lo responde
  RNF-PRI-06.
- 2026-12-25, FA: se quitaron de «Cumple» RNF-SEG-02 y RNF-PRI-03, que esta
  función no prueba, y se sumó BD-14.

Hallado al planear, el 25-dic-2026, con el diseño del arquitecto:

- 2026-12-25, FA: ¿dónde vive el programa de la comunidad? En el lugar nuevo
  del repositorio, como su propio programa del proyecto público (plan,
  decisión 1).
- 2026-12-25, FA: ¿cuántas preguntas de ejemplo hay y qué fecha llevan? 94,
  cargadas en un mismo instante; ninguna pregunta de las guías está publicada
  todavía. Antes decía «las 87» y «la fecha y el orden de cada una». Lo
  responden el mapa público y la carga del equipo.
- 2026-12-25, FA: ¿la lista de lo quitado entra al repositorio? No: es
  público. Viaja de base a base, y solo si hay algo quitado (sección 1).
- 2026-12-25, FA: ¿queda anotada la cuenta de quien publica sin firma? No. Es
  una excepción a los sellos de la base pública (sección 2), y por eso se sumó
  BD-09 a «Cumple».
- 2026-12-25, FA: ¿qué pasa con el perfil cuando se olvida una cuenta? Es la
  tercera condición para abrir a escribir (sección 5). Antes eran dos.
