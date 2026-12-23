# R36 Cinco pantallas de primer nivel

Autor: FA
Fecha: 2026-12-22
Cumple: RF-TAL-19, EX-08, EX-10, EX-17, EX-18, EX-26
Aprobó: FA, 2026-12-22

## Para qué

La web real de Talento ya tiene la letra y los colores de la marca, pero
todavía se lee como un sitio de hace años. Cuatro cosas la envejecen:

- **Enlaces azules sueltos que hacen de menú.** En Mi cuenta, «Mi perfil»,
  «Mis postulaciones» y «Salir de su cuenta» son enlaces subrayados, centrados
  y a todo el ancho.
- **La misma tarjeta blanca repetida, con todo como «etiqueta y valor».** En
  un aviso, el sueldo sale en gris pequeño y las horas en negrita: al revés de
  lo que importa.
- **La computadora desaprovechada.** Todo va en una columna angosta.
- **Botones a todo el ancho** también en la computadora.

Ejemplo: Ana busca trabajo de ayudante de cocina. Abre un aviso y tiene que
leer nueve renglones iguales para encontrar cuánto pagan. Marta, la dueña de
la pollería, abre «Quienes postulan» y ve cinco tarjetas idénticas que dicen
«Postulación de hoy»: no sabe cuál llegó primero ni cuál ya abrió.

El 21-dic-2026 se dibujaron tres propuestas sobre cinco pantallas, las
puntuaron tres jueces, se juntó lo mejor, se intentó romper y se corrigió. El
resultado es el lienzo «Talento: antes y después»
(https://claude.ai/artifact/MYy8RgiFSAMxmZ8wPA87cc), que muestra cada pantalla
como es hoy y como queda, en la computadora y en el teléfono. FA pidió
construirlo el 22-dic-2026.

Esta ronda lleva ese «después» a la web real. Cambia cómo se ve y cómo se
ordena cada una de las cinco pantallas. No cambia lo que hace: ninguna regla
de Talento cambia, y el servidor entrega lo mismo que hoy.

Las decisiones y su porqué: `../../propuestas/talento.md`, «Lo que se decidió
el 22 de diciembre de 2026: cinco pantallas de primer nivel (R36)».

## Quién lo usa

- **Quien busca trabajo**, casi siempre desde un teléfono de gama baja: ve el
  Inicio, la Ficha del trabajo y Mi cuenta.
- **El negocio**, del dueño al encargado de un local: registra su negocio y
  revisa «Quienes postulan».
- **Quien construye la próxima pantalla de Talento**: encuentra hechas una
  sola vez las piezas nuevas (la portada, el botón discreto, el sueldo).

## Lo que hace

### 1. Lo que comparten las cinco pantallas

- **La portada cobalto.** Cada pantalla abre con una banda cobalto que dice
  dónde está la persona: el título, una línea debajo y, si hay adónde volver,
  «Volver» arriba del título. La franja de siete tonos la cierra por abajo, y
  se ven los siete: una línea fina la separa del cobalto. Es baja en todas las
  pantallas y alta solo en el Inicio.
- **El botón discreto.** Lo que hoy es un enlace azul suelto (volver, salir,
  reportar) pasa a ser un ícono con su palabra, sin relleno y sin subrayado,
  de 48 px de alto. El subrayado queda solo para un enlace dentro de una
  frase.
- **Las filas se tocan enteras.** Ir a otra pantalla desde una lista es una
  fila con ícono, título y flecha, no un enlace.
- **El sueldo manda.** Todo sueldo se escribe igual: la cifra grande, la
  moneda y los céntimos chicos, y la unidad al lado («al mes», «por día»).
  Las horas y las personas van junto a él, en letra normal.
- **Un solo ancho.** El logotipo, la portada, el contenido y el pie comparten
  el borde izquierdo. En la computadora, lo que tiene dos temas va en dos
  columnas.
- **Un solo botón ámbar por pantalla**, del ancho de su texto en la
  computadora (EX-10). Lo secundario con peso («Ver más avisos») es tonal.
- **Claro y oscuro**, con la letra del navegador respetada: si la persona la
  agranda, nada se corta ni se sale.

### 2. Las cinco pantallas

| Pantalla | Lo que cambia | Lo que no se pierde |
|---|---|---|
| Mi cuenta | El nombre y el correo suben a la portada, con las iniciales. «¿Tiene un negocio?» dice qué tener a la mano (el RUC y la dirección del local) y lleva el botón ámbar. «Si busca trabajo» va al lado, con Mi perfil y Mis postulaciones como filas. «Salir de su cuenta» es discreto. «Olvidar mis datos de Talento» va al final, en su zona aparte | Su negocio, si ya lo tiene. Olvidar mis datos, con su texto completo y su confirmación (RF-TAL-16). Salir |
| Inicio | La portada alta, con el título, la bajada, el botón ámbar y los tres pasos para un negocio (registrar, publicar, responder). El texto ya no nombra al proveedor de la cuenta. Las tarjetas de trabajo van en dos columnas en la computadora: el puesto, el distrito y el oficio, cada opción con su sueldo grande, y al pie cuándo se publicó y «Ver el aviso». La tarjeta entera se toca. La lista se titula «Trabajos publicados» | Varias opciones por aviso. «Ver más avisos». La tarjeta no dice qué negocio está detrás (RF-TAL-07). Lo que ve quien ya entró («Ir a su cuenta») |
| Ficha del trabajo | El puesto y el negocio suben a la portada. Debajo, en una línea, «RUC activo y habido», el distrito y cuándo se publicó. «Experiencia» y «Qué hará» como bloques con título. A la derecha, el panel «Opciones de pago» con cada opción, el botón «Postular», hasta cuándo se puede postular y que antes de enviar se acepta lo que el negocio verá. En el teléfono, «Postular» queda fijo abajo | La insignia del RUC y «Negocio de una persona con RUC». Reportar sin cuenta (RF-TAL-17). Para postular se entra y se completa el perfil, como hoy (RF-TAL-08) |
| Quienes postulan | Una tabla en vez de tarjetas, a todo el ancho mientras R12 no traiga la ficha de la persona al lado, y más angosta cuando la traiga: la postulación con su hora, en qué va (con ícono y palabra) y cuándo se abrió por primera vez («Sin abrir» si no). El aviso del tope va una sola vez, arriba, junto a «Aquí no ve datos personales». «Para la próxima» tiene su ícono y no parece pendiente. En el teléfono, cada postulación es una fila que se toca entera | Abrir una postulación gasta una lectura y se dice antes (RF-TAL-10). De la más reciente a la más antigua, sin orden que elegir (RF-TAL-21). «Es suya», sin poder abrirla. «Ver más postulaciones». La pantalla vacía |
| Registre su negocio | El formulario en dos grupos, «Su empresa» y «Su primer local», con el campo del RUC del ancho de once números. Arriba dice que aquí se registra un local y que los demás se suman después. Al lado, «Así lo verá quien busca trabajo»: el nombre y el distrito, que cambian al escribir, y que la dirección exacta solo la ve quien acepta una entrevista. Si el RUC es de una persona, la vista previa dice «Negocio de una persona con RUC», como lo dirá el aviso | Un RUC que ya tiene negocio no abre otro (RF-TAL-02). La zona horaria, solo si el país tiene varias. Sin internet, lo escrito sigue ahí |

### 3. Lo que el diseño dice y hoy no es cierto

El lienzo corrige tres textos que prometen algo que Talento no hace:

- «Trabajos cerca de usted» pasa a «Trabajos publicados»: la lista va por
  fecha, no por cercanía. R31 ya lo decidió; aquí se hace si R31 no llegó
  antes.
- El registro ya no promete que se verá el nombre del negocio cuando el RUC
  es de una persona.
- «Abierta por primera vez» dice «Sin abrir» en vez de callar.

### 4. Las reglas que cambian con el diseño

Dos reglas escritas estorban este diseño. Se cambian a la vista, en la
solicitud que trae cada mejora:

- **El botón discreto es una tercera forma de botón.** EX-18 pide subrayar
  todo enlace suelto y las guías de diseño nombran solo el principal, el
  tonal y el enlace. EX-18 pasa a decir que un botón discreto (ícono y
  palabra) se reconoce por su ícono y su alto, como una fila, y que el
  subrayado es para el enlace dentro de una frase.
- **«Quienes postulan» en el teléfono es una lista de filas.** EX-29 pide la
  misma tabla en el teléfono. Una postulación no es un registro que el
  negocio anota ni se compara fila con fila por un importe; EX-29 suma esa
  excepción para Talento, con su porqué.

También se anota en la guía de marca cómo se separa la franja de un bloque
cobalto.

### 5. La maqueta dice lo mismo

La maqueta aprobada el 7-dic-2026 (`prototipos/talento-rediseno/`) gana las
piezas nuevas y las cinco pantallas, para que no haya dos diseños
(`../../CLAUDE.md`, «Por dónde empezar», punto 4).

## Lo que cumple

- RF-TAL-19: cada página sigue diciendo «Coddvisor Talento», la línea de
  servicio privado y el libro de reclamaciones, sin faltas de accesibilidad.
- EX-08: cada pieza nueva se hace una sola vez, para todo Coddvisor.
- EX-10: un solo botón ámbar por pantalla.
- EX-17: los anchos, los tamaños y los colores nuevos son medidas con nombre.
- EX-18: contraste AA, 48 px para tocar, estado con ícono y palabra; cambia
  lo que dice del enlace suelto.
- EX-26: el menú sigue marcando dónde está la persona.

Los requerimientos de cada pantalla (RF-TAL-02, 07, 08, 10, 16, 17 y 21) no
cambian: sus casos tienen que seguir pasando.

## Fuera de alcance

- **Las demás pantallas** (Mi perfil, Mis postulaciones, una postulación, Mis
  avisos, publicar, una persona, Su equipo, la revisión de avisos, Entrar y
  la invitación). Ya están dibujadas con esta dirección, pero nadie las
  aprobó: van en otra ronda. Ganan solas lo que venga de las piezas comunes.
- **Lo que le falta a R12.** R12 termina como está. Esta ronda va encima.
- **La opción que eligió cada persona, en la lista de quienes postulan.** El
  servidor no se la da al negocio en la lista.
- **Los conteos arriba de «Quienes postulan».** Con varias páginas, el
  servidor tendría que dar los totales.
- **«Postuló hoy» en la ficha para quien ya postuló.** Hoy sigue viendo
  «Postular»: es un error de hoy y va en su propio arreglo.
- **Sumar, corregir o quitar locales.** Es de R20.
- **Datos nuevos del servidor.** Ninguno.
- **Safari y un teléfono real** se prueban al construir; el dibujo se midió
  solo en Chromium.

## Terminado cuando

- Las cinco pantallas de la web real se ven como el «después» del lienzo a
  375 y a 1440 px, en claro y en oscuro, y lo único distinto son los datos.
- Ninguna de las cinco tiene un enlace azul suelto, más de un botón ámbar ni
  un botón a todo el ancho en la computadora.
- De 320 a 1440 px no hay desborde, ningún control mide menos de 48 px, el
  contraste es AA y con la letra del navegador al doble nada se corta.
- Los casos de RF-TAL-02, 07, 08, 10, 16, 17, 19 y 21 siguen pasando.
- EX-18, EX-29, la guía de marca y la maqueta dicen lo que se construyó.
- Una persona sin contexto técnico dice cuánto paga un aviso sin buscarlo, y
  un negocio dice cuál postulación le falta abrir.

## Dudas

Ninguna.

## Aclaraciones

- **Cambio del 23-dic-2026.** ¿«Mi cuenta» toma la portada del lienzo? No:
  conserva el diseño de las imágenes que pasó FA, que ya está en producción (R12
  y R35), y suma las tarjetas que le faltan en sus propias rondas (R39). Todo lo
  que esta especificación y su plan dicen de «Mi cuenta» queda sin efecto. Las
  otras cuatro pantallas siguen igual. Se paga que «Mi cuenta» no lleve la
  portada de las demás. FA, 2026-12-23.
- Lo que se comprobó antes de escribir (FA, 2026-12-22): el lienzo no pide
  ningún dato nuevo del servidor; `venceEn` sí cierra la postulación, así que
  «Puede postular hasta el…» es verdad, aunque el aviso puede cerrarse antes;
  el servidor trata como persona todo RUC que no empieza en 20; la lista de
  postulaciones del negocio no trae la opción elegida. La fuente del dibujo
  (un solo archivo, con sus mediciones) está fuera del repositorio hasta que
  la maqueta la reciba.
- ¿Cómo entra el diseño nuevo, si R12 sigue a medias? En una ronda nueva,
  encima: R12 termina como está. Se descartó cambiar R12, que obliga a
  rehacer su plan y frena lo que está en curso. Se paga tocar dos veces
  algunas pantallas, como la del aviso. FA, 2026-12-22.
- ¿Qué pantallas entran? Las cinco del lienzo y sus piezas comunes. Se
  descartó vestir todo Talento en una ronda: el plan sería mucho más largo y
  las demás pantallas todavía no se vieron. FA, 2026-12-22.
- ¿Tiene que estar antes de abrir Talento al público? No frena la apertura:
  entra por partes. Se paga que las primeras personas puedan ver el diseño de
  hoy unas semanas. FA, 2026-12-22.
- ¿Qué número lleva? Se eligió el 32, el siguiente libre al empezar. Ese
  mismo día otra ronda lo tomó en `main` y esta pasó a ser la 36. FA,
  2026-12-22.
- ¿Qué queda en la computadora en «Quienes postulan»: la lista y la ficha
  lado a lado de R12 o la tabla del lienzo? Las dos: la lista toma el dibujo
  del lienzo y, cuando R12 traiga la ficha al lado (T70 a T73), la tabla se
  angosta. Se descartaron soltar la ficha al lado, que cambia el plan de R12,
  y dejar la pantalla fuera de esta ronda. FA, 2026-12-22.
- ¿«Mi perfil» y «Mis postulaciones» se quedan en Mi cuenta? Se quedan, como
  filas: en el teléfono ayudan a llegar al perfil. Se paga que el mismo
  destino salga en dos lugares. FA, 2026-12-22.
- ¿La fundadora tiene que ver el lienzo antes de construir? No: aprueba
  cualquier integrante activo (`../LEEME.md`), y la maqueta cambia en esta
  misma ronda. FA, 2026-12-22.
- Al planear (FA, 2026-12-22) aparecieron tres choques con R12, y FA decidió:
  - **El Inicio en la computadora son las tarjetas del lienzo**, en dos
    columnas, y cada una abre la página del aviso. Se deshace «el aviso al
    lado» que R12 construyó (T35 a T38); sus pruebas se reescriben de página
    a página, sin borrar ninguna. Se descartó conservar el aviso al lado, que
    deja el Inicio distinto del lienzo.
  - **La portada del Inicio le habla al negocio**, como el lienzo. Cuando R12
    haga «Para negocios» (T44), los tres pasos se mudan ahí. Se paga que
    quien busca trabajo no tenga por ahora un título para él en la portada.
  - **El botón se llama «Postular»** y el formulario de hoy no cambia por
    dentro: el panel lateral lo trae R12 (T42). Se descartó el diálogo del
    lienzo, que lleva un segundo botón ámbar.
- Lo que se resolvió al construir Registre su negocio (T12, 23-dic-2026), sin
  preguntarlo, porque el lienzo no lo dibuja o dice otra cosa. FA lo confirma
  al revisar la solicitud:
  - **Si el registro se queda sin respuesta, la pantalla dice que no lo sabe**
    y conserva lo escrito. Repetirlo no crea otro negocio: si el primero sí se
    guardó, pasa a Mi cuenta, que lo muestra. También pasa sin tocar nada, si
    sale a ver su señal y vuelve a la pestaña. Si antes de repetirlo la persona
    cambió otro dato, vale lo que se guardó primero, y ningún mensaje se lo
    dice: haría falta un texto nuevo, y lo decide FA. Si lo que cambió es el
    RUC, quedan dos negocios: elegir entre ellos llega con R24 (RF-TAL-02).
  - **Lo escrito es de una cuenta.** En un navegador compartido, si en otra
    pestaña entró otra cuenta, no se registra en la de ella: el formulario
    queda vacío y lo dice con un texto nuevo («En este navegador entró otra
    cuenta, y lo que estaba escrito no se registró en ella…»).
  - **«Corregir mi RUC» dice lo mismo que el registro** si se pierde la
    respuesta: que no sabe si el RUC se cambió. Antes decía que no se cambió, y
    a veces sí. El campo mide lo mismo que al registrar, 240 px.
  - **El rótulo de la vista previa va fuera de la tarjeta**, con el peso del
    nombre de un campo, como en el lienzo, pero sin el ojo. La nota de la
    dirección también va fuera, con su candado: la explica, y quien busca
    trabajo no la ve.
  - **Con la letra del teléfono agrandada, la barra de abajo de quien busca
    trabajo dice un solo nombre**, el de la página donde está la persona,
    porque «Mis postulaciones» no deja lugar a los otros dos. Las otras
    pestañas quedan con su ícono, y el lector de pantalla las nombra. Empieza
    con la letra al 150 % en un teléfono de 320 px; con la letra al doble, pasa
    en casi todos. Las barras de la visita y del negocio dicen siempre sus tres
    nombres. Vale para todo Talento.
  - **Estas medidas siguen la escala del catálogo y no el lienzo.** Cambiarlas
    ahí cambia las demás pantallas:
    - Los títulos de los grupos miden 24 px. En el lienzo, los grupos y los
      nombres de los campos van un paso más chicos.
    - «Aquí registra un local…» va en tinta y su ícono, en gris. En el lienzo,
      el texto es un poco más claro y el ícono, azul.
    - El distrito de la vista previa y la nota de la dirección van en el gris de
      las ayudas. En el lienzo son un poco más oscuros.
    - Las dos columnas se separan 24 px y la del lado mide 360. En el lienzo
      son 48 y 340.
    - En el teléfono, la vista previa y el botón se separan 24 px de lo que
      tienen encima, como un campo de otro. En el lienzo es algo más.
    - Ninguna línea separa el botón del registro de su formulario.
- Lo que cambió al traer `main` el 23-dic-2026 con la pantalla ya hecha (T12).
  FA lo confirma al revisar la solicitud:
  - **El registro baja en su propio archivo**, como el editor de avisos (R12), y
    lleva también «Corregir mi RUC», que hace la misma persona. Quien busca
    trabajo no lo descarga (RF-TAL-27). Se paga esto: si se publicó otra versión
    con la página abierta, al abrir el registro la página se recarga una vez. En
    el registro no hay nada escrito todavía, pero lo escrito y sin guardar en Mi
    perfil o en un mensaje, en esa misma pestaña, se pierde sin aviso, como al
    recargar a mano. Avisarlo pide un texto nuevo, y lo decide FA. Lo mismo pasa
    si ese archivo no llega y la persona toca «Intentar otra vez»: primero lo pide
    de nuevo y, si hay conexión y sigue sin llegar, recarga. En Safari hace falta
    siempre, porque en la misma página no vuelve a pedir un archivo que falló. Sin
    conexión no recarga: dice que no hay internet.
  - **Quien tiene otro negocio puede leer que su propio RUC es de otro.** Si el
    RUC ya tiene un negocio, el registro mira si es el de su sesión, el único que
    dice su RUC. Con otro negocio suyo, responde «Ese RUC ya tiene un negocio
    registrado. Pídale a quien lo maneja…» en dos casos, vistos en la
    pantalla (el primero, dejando la sesión como quedaría tras el corte):
    - el segundo negocio quedó guardado, pero la base se cortó antes de anotarlo
      en la sesión, que sigue en el primero;
    - trabaja en dos o más, no eligió ninguno y vuelve a registrar uno que ya
      tiene. Mi cuenta todavía se lo ofrece; lo cierra la T15 de R24.
  - **La lista de R24 no alcanza para corregirlo:** `GET /api/negocios` da el
    nombre y los roles de cada uno, no su RUC. Se descartó entrar en cada negocio
    para leerlo: cambia el negocio de la sesión, y lo que otra pestaña guarde en
    ese momento caería en el que no es. Lo tiene que decir el servidor, en la
    misma respuesta que frena: que ese negocio es suyo y cuál es, solo a quien
    trabaja en él. Con eso, el registro entra en ese y lleva a Mi cuenta. Falta
    decidir si va en R24 o en su propia tarea.
  - **Para la T13 de R24:** cuando la pestaña empiece a decir en qué negocio está,
    registrar otro la tiene que pasar al nuevo antes de leer nada, también si la
    respuesta se perdió. Si no, esa misma pregunta sale con el negocio anterior, y
    en vez de llegar a Mi cuenta lee que está en otro negocio. Hoy no pasa: al
    registrar otro, la pestaña queda en el nuevo.
  - **También para R24:** el registro pregunta quién mira justo antes de enviar, y
    entre esa pregunta y el envío queda un instante en que podría entrar otra
    cuenta. Solo lo cierra el servidor: `POST /api/negocios` está en su lista de lo
    que no compara la persona de la pestaña, y la T13 de R24 no lo cambia.
- «Trabajos publicados» ya está en el catálogo de textos: ese punto de la
  sección 3 ya se cumple.
- Lo que `main` trajo el mismo 22-dic-2026, mientras se escribía este plan:
  Mi cuenta se alineó dos veces con la maqueta del 7-dic (la columna y «Cómo
  entra»); R33, la portada en Mis avisos, quedó en pausa porque la maqueta la
  dibuja sin portada; y R35 suma a Mi cuenta la tarjeta «Apariencia», antes
  de «Olvidar mis datos de Talento». Esta ronda cambia la maqueta a
  propósito (sección 5) y conserva la tarjeta de R35 donde esté. Quien une
  el plan confirma que las cinco pantallas dejan la maqueta del 7-dic.
