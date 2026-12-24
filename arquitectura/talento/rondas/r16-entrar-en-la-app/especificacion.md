# R16 Entrar en la app del teléfono

Autor: DR
Fecha: 2026-12-15
Cumple: RF-TAL-28, RF-TAL-55, EX-04, EX-10, EX-17, EX-18, EX-20
Aprobó: DR, 2026-12-23

(Cambio del 23-dic-2026: se quita la pausa. Lo aprobó DR ese día; antes, la
aprobación era del 15-dic-2026. Ese día DR decidió además que la app entre
también con el correo y un código: lo que eso cambia en este documento se
escribió después de su aprobación, y lo lee al unir la solicitud. Qué aprobó
y qué falta que lea está junto en «Aclaraciones».)

## Para qué

Talento tendrá su propia app para el teléfono, nativa, en la tienda de Android
y en la de iPhone, aparte de la app del ERP y con lo mismo que la web salvo
vender. Es la ola 7, «Talento en el teléfono», que corre al lado de las demás.
La propuesta y su porqué: `../../propuestas/talento.md`, «Lo que se propone el
15 de diciembre de 2026: la app del teléfono, nativa y aparte». Aprobar esta
especificación aprueba esa propuesta y la ola 7. (Cambio del 23-dic-2026: la
fundadora ya había aprobado esa propuesta. Lo confirmó DR ese día, y está en
«Aclaraciones».)

Esta es la primera ronda de la app: la abre y deja entrar. Sin entrar no se
postula, no se ve en qué va una postulación ni se publica un aviso, y todas las
rondas que siguen la necesitan.

Va sobre los cimientos que comparte con la app del ERP: «La app arranca» y
«Tema y componentes de la app». Lo que no dibuja nada en el teléfono se
adelanta, sin esperarlos enteros; las pantallas esperan a los componentes del
teléfono. (Cambio del 23-dic-2026: antes, toda la ronda empezaba cuando los dos
estuvieran hechos. El porqué está en «Aclaraciones».)

Ejemplo: Lucía busca trabajo de vendedora. Ya postuló desde la web, con su
cuenta de Google. Baja «Coddvisor Talento» de la tienda, toca el botón de
Google, elige su cuenta en la pantalla de Google de su celular y vuelve a la
app ya dentro, con la misma cuenta que usa en la web. Un mes después abre la
app desde el ícono «Talento» y sigue dentro, sin volver a entrar. Rosa no usa
Google: escribe su correo de Hotmail, le llega un código de 6 números, lo
escribe en la app y entra.

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A ninguna por sí sola: es la puerta. La app es la
  que recibe las notificaciones, y así Talento avisa a tiempo (punto 17).
- **¿Cuánto cuesta en el plan Básico?** Entrar con Google no cuesta por uso.
  Cada código sí es un correo que se envía, por el mismo servicio que usa la
  web. Lo que más cuesta es la app: cada pantalla de Talento se hace dos veces,
  en la web y en la app, y las tiendas cobran al publicar, que no es de esta
  ronda.
- **¿Se entiende sin nadie que explique?** Se prueba con cinco personas que
  buscan trabajo: al menos cuatro entran solas.
- **¿Qué mide?** Conteos sin persona: entró, Google no respondió, no tenía
  alta, tuvo que actualizar. Nunca su pantalla ni lo que escribe.
- **¿Qué ve otro negocio?** Nada.

## Quién lo usa

- **Quien busca trabajo:** entra para postular y ver sus postulaciones, cuando
  lleguen sus rondas.
- **Quien publica avisos por su negocio:** entra con la misma cuenta y ve el
  nombre de su negocio en su cuenta. Lo demás del negocio llega con sus rondas.
- **Quien todavía no tiene cuenta:** la crea al entrar, si hay un alta
  permitida vigente, como en la web.
- **Quien no usa Google:** entra con su correo y un código, como en la web.

## Lo que hace

1. **La app abre.** En un Android 10 o superior y en un iPhone, con el gato y
   el nombre «Talento» bajo su ícono, de día y de noche, como el resto de
   Coddvisor.
2. **La entrada.** Un título, una línea y el botón de Google, el mismo de la
   web. Debajo, «o con su correo»: el campo y «Enviarme el código», como en la
   web. Son las dos formas de entrar, desde la primera versión. (Cambio del
   23-dic-2026, por decisión de DR: antes, el botón de Google era la única
   acción de la pantalla.)
3. **Google, en su propia pantalla.** Al tocar el botón, el teléfono muestra la
   pantalla de Google para elegir la cuenta. La persona nunca escribe su
   contraseña dentro de la app.
4. **Con su correo y un código.** Escribe su correo, le llega un código de 6
   números y lo escribe en la app. La primera vez dice cómo se llama. Es lo
   mismo que en la web, con sus avisos y sus topes: no hay otra forma propia
   de la app. Si sale de la app para leer el correo, al volver sigue en el
   paso del código, con su correo puesto. El código sirve en el teléfono que
   lo pidió. (Suma del 23-dic-2026.)
5. **Es la misma cuenta,** con Google o con el código, en la web o en la app.
   Quien creó su cuenta con un código entra con Google si Google asegura de
   quién es ese correo; si no, la app le ofrece el código. (Suma del
   23-dic-2026.)
6. **Ya dentro.** Ve su cuenta: su nombre, su correo y, si lo tiene, el nombre
   de su negocio, como en «Su cuenta» de la web.
7. **Sigue dentro.** Al cerrar y volver a abrir la app, no vuelve a entrar. La
   sesión dura 90 días y se renueva con el uso: quien abre la app una vez al
   mes sigue dentro.
8. **Salir.** Cierra la sesión de ese teléfono en el servidor, la borra del
   teléfono y vuelve a la entrada. Si entró en dos teléfonos, el otro sigue
   dentro.
9. **Olvidarme desde la web** cierra también la sesión de la app: la próxima
   vez que la app pida algo, vuelve a la entrada.
10. **Cuando algo falla,** sin red, con Google que no responde, sin alta
    permitida, con un código que no coincide o que ya venció, la pantalla lo
    dice en palabras del dueño y deja reintentar. Nunca se muestra un código
    de error.
11. **Una app vieja pide actualizarse.** Si la app es más vieja que la versión
    mínima que el servidor acepta, no muestra errores: dice que hay una
    versión nueva de Talento y ofrece un botón que abre su tienda. Lo escrito
    no se pierde.
12. **Mientras el envío de correos no esté encendido,** la app muestra solo el
    botón de Google. Encenderlo no es de esta ronda: lo contrata y lo enciende
    un administrador, para la web y para la app a la vez. (Suma del
    23-dic-2026.)

## Lo que cumple

RF-TAL-28: entrar en la app, con las reglas de la cuenta de RF-TAL-01 y lo que
en la app reemplaza la cookie y el origen. Los casos están en
`../../RF-TAL.md`. RF-TAL-55: entrar con el correo y un código, con sus reglas
y sus números, en la app (suma del 23-dic-2026; RF-TAL-28 cambia con ella). Las
reglas de experiencia: un error dice qué hacer (EX-04), una acción principal
(EX-10), las medidas del tema (EX-17), claro y oscuro y legible (EX-18) y la
velocidad en un Android de gama baja (EX-20).

## Fuera de alcance

- **Entrar con Apple.** Va en una ronda propia, después de decidir el punto 18
  de `talento.md` (una persona, una sola cuenta, aunque entre con Google y con
  Apple), y antes de llevar la app a la tienda de iPhone.
- Ver avisos sin entrar, postular, las postulaciones y todo lo de un negocio:
  cada uno es su ronda, en el orden de la web. Hasta la ronda de los avisos, la
  app abre en la entrada y no se publica en las tiendas.
- Olvidarme (RF-TAL-16) desde la app. Las tiendas piden poder borrar la cuenta
  desde la app, así que llega antes de la primera publicación.
- Las notificaciones y su permiso.
- Contratar el envío de correos, preparar su dominio y poner su llave. Lo hace
  un administrador, y es lo mismo que espera la web (R47).
- Aceptar desde la app una invitación a un equipo, y abrir Talento dentro de
  otra aplicación: son de la web o llegan con sus rondas.
- Publicar en las tiendas, sus fichas y sus cuentas: las abre la empresa
  inscrita, con su D-U-N-S, cuando lo pida la fundadora.
- Los cimientos que comparte con la app del ERP: los construyen sus propios
  planes. Las pantallas de esta ronda esperan a sus componentes del teléfono.
  (Cambio del 23-dic-2026: antes decía «antes de esta ronda».)
- El ícono final: lo aprueba la fundadora, porque toca la identidad. Mientras
  tanto, la app lleva el que se elija para probar.

## Terminado cuando

- Las pruebas de RF-TAL-28 del servidor y de la app pasan, y los flujos en el
  teléfono pasan en Android y en el simulador de iPhone.
- Se entra con el correo y un código en la app, con un correo de prueba. Con
  un correo de verdad, cuando un administrador encienda el envío.
- Cinco personas que buscan trabajo prueban entrar, y al menos cuatro entran
  solas.
- `pnpm verificar` y `npm run verificar` en `sistema/` pasan.

## Dudas

Ninguna abierta. Las cinco de la especificación y las tres que aparecieron al
retomar la ronda, el 23-dic-2026, se respondieron en «Aclaraciones».

## Aclaraciones

- ¿En qué ola va la app de Talento? En una ola propia, la 7, «Talento en el
  teléfono», que corre al lado de las demás: la ola 5 cierra sin esperar la app
  y la ola 1 del ERP no la espera. Cambian `07-primer-alcance.md`, `olas.json`
  y el `LEEME.md` de los requerimientos, y RF-TAL-28 pasa a la ola 7. DR,
  2026-12-15.
- ¿Entrar con Apple va en esta ronda? No: en una ronda propia, después de
  decidir el punto 18 de `talento.md` y antes de llevar la app a la tienda de
  iPhone. DR, 2026-12-15.
- ¿Esta ronda espera los cimientos de la app del ERP o hace los suyos? Los
  espera: primero se terminan «La app arranca» (partes 2 y 3) y «Tema y
  componentes de la app», y R16 va encima. DR, 2026-12-15.
- ¿Cuánto dura la sesión en la app? 90 días, renovados con el uso, como dato de
  Coddvisor. DR, 2026-12-15.
- ¿Con qué nombre aparece la app? «Coddvisor Talento» en las tiendas y
  «Talento» bajo el ícono. DR, 2026-12-15.
- ¿Qué pasa con una app vieja cuando el servidor cambia? Pide actualizarse, con
  un botón a su tienda, sin perder lo escrito; la versión mínima es un dato.
  DR, 2026-12-15.
- Casos que faltaban, resueltos por las reglas: cada teléfono tiene su propia
  sesión y Salir cierra solo la de ese teléfono; Olvidarme desde la web cierra
  también la sesión de la app (RF-TAL-16). DR, 2026-12-15.
- ¿Sigue la ronda en pie? Se pausó el 15-dic-2026, a pedido de quien lleva
  Talento, para que las sesiones terminaran primero R9, la base real y la
  primera publicación de la web de Talento: faltaban 29 tareas, y de ellas
  dependía el ensayo cerrado. Además, la propuesta del 11-dic-2026 pedía no
  abrir planes nuevos de Talento hasta abrir
  (`../../propuestas/talento-primer-lanzamiento.md`). Para retomarla pedía dos
  cosas: que R9 hubiera hecho la primera publicación real (su paso A10) y que
  el ensayo cerrado hubiera empezado. (Cambio del 23-dic-2026: esto estaba
  arriba de los tres archivos, en un párrafo que se quitó al retomarla.)
- ¿Qué cambia de «el nombre de su negocio» con lo que se hizo después? Nada de
  lo que ve la persona. (Cambio del 20-dic-2026, que se aprueba junto con el
  del 23-dic-2026.) La web ya entra sola al único negocio de quien tiene uno
  (solicitud #538), y quien tiene dos o más lo trata R24. La app sigue
  mostrando el nombre de su negocio en «Su cuenta» si la cuenta tiene uno solo,
  y ninguno si tiene dos o más, como la web de ese día. Lo que queda de R16 es
  la parte de la app, con su prueba (tarea T16 y el caso 15 del plan). Si la
  app deja elegir a quien tiene dos o más se respondió el 23-dic-2026, abajo.
- ¿Qué aprobó DR el 23-dic-2026? Lo que sigue lo escribió la sesión con
  `/especificar` en modo cambio, que es la forma de cambiar un plan ya
  aprobado. DR lo aprobó ese día, en la conversación que coordina las
  sesiones, y respondió las tres dudas de abajo. Aprobó:
  - Retomar la ronda sin que conste que el ensayo cerrado empezó.
  - Adelantar lo que no dibuja nada en el teléfono, sin esperar a que los
    cimientos de la app estén hechos. Cambia una nota de
    `../../../bases/07-primer-alcance.md`, el punto 7 de la propuesta del
    15-dic-2026 en `../../propuestas/talento.md` y la decisión 11 del plan de
    «Tema y componentes de la app».
  - Los cambios del 20-dic-2026, que esperaban aprobación.
  - El plan como quedó, con lo que decide del cómo (`plan.md`, «Lo que cambió
    al retomarla»).

  DR, 2026-12-23.
- ¿Qué se escribió después de esa aprobación, y falta que DR lea? Lo que pide
  su respuesta sobre el correo y el código. DR decidió que la app entre
  también así; cómo queda escrito no lo vio todavía, y lo lee al unir la
  solicitud. Es esto:
  - En esta especificación: el ejemplo de Rosa y el costo del correo, en «Para
    qué»; quien no usa Google, en «Quién lo usa»; los puntos 2, 4, 5, 10 y 12
    de «Lo que hace»; RF-TAL-55, en la cabecera y en «Lo que cumple»; y lo que
    se sumó a «Fuera de alcance» y a «Terminado cuando».
  - En `../../RF-TAL.md`: la regla de RF-TAL-28 y sus seis casos nuevos.
  - En el plan: la decisión M, la parte S3, los casos 16 a 19 y los puntos 9 y
    10 de «Lo que todavía no se sabe».
  - En las tareas: T32 a T36, y que las de los documentos y las personas pasan
    a ser T37 y T38.

  También se puso al día lo del iPhone, que desde ese mismo día se prueba en
  una Mac del equipo y no en GitHub («La app arranca», decisión 8).
- ¿La app nativa y aparte de Talento está decidida, y quién la decidió? Sí: la
  fundadora ya la aprobó. Lo confirmó DR el 23-dic-2026; la fecha en que ella
  lo dijo no quedó escrita. El 30-nov-2026 ella había decidido la web
  envuelta, y el 15-dic-2026 DR propuso la app nativa. Hasta este cambio, la
  propuesta y su punto 17 en `../../propuestas/talento.md`,
  `../../../bases/07-primer-alcance.md` y RF-TAL-28 decían que faltaba
  decidirlo y que regía la web envuelta: se ponen al día en esta misma
  solicitud. DR, 2026-12-23.
- ¿La app deja elegir el negocio a quien trabaja en dos o más, ya en esta
  ronda? Todavía no. R24 dejó escrito que la app, cuando se retome, «elige el
  negocio igual que aquí» (`../r24-elegir-negocio/especificacion.md`, «Fuera
  de alcance»), y esta ronda no tiene ninguna pantalla del negocio: «Su
  cuenta» muestra el nombre del negocio si la persona trabaja en uno solo, y
  ninguno si trabaja en dos o más. La lista llega con la primera ronda de la
  app que traiga algo del negocio. DR, 2026-12-23.
- ¿Qué pasa en la app con quien creó su cuenta con el correo y un código?
  Entra también en la app, ya: la primera versión de la app entra con Google y
  con el correo y un código. La sesión había recomendado otra cosa, que
  entrara desde la web hasta que la app tuviera esa entrada en su propia
  ronda. R47, «Entrar con el correo y un código», se aprobó el 23-dic-2026 y
  deja fuera la app (`../r47-entrar-con-el-correo/especificacion.md`, «Fuera
  de alcance»): lo de la app lo trae esta ronda, reusando todo lo de R47. DR,
  2026-12-23.
- ¿Por qué se retoma el 23-dic-2026, si la pausa pedía dos cosas? Por decisión
  de DR de ese día, sin esperar la que falta, para adelantar lo que la entrada
  de la app necesita por dentro. La pantalla de entrada no se adelanta: sigue
  esperando a los componentes del teléfono. Cómo está cada cosa ese día:
  - **La primera publicación real, cumplida.** Se hizo el 16-dic-2026 (es el
    paso A10 del plan de R9), y desde el 17 la web se publica sola al unir.
    talento.coddvisor.com muestra la web real, cerrada.
  - **El ensayo cerrado, sin constancia de que haya empezado.** No hay ninguna
    nota suya en el repositorio, y sigue pendiente la tarea T49 de R9, que
    comprueba todo en la base real antes de invitar a nadie. Desde el
    23-dic-2026, con el padrón cargado, el equipo ya puede hacer su primer
    tiempo, con sus propias cuentas
    (`../../propuestas/talento-ensayo-de-salida.md`, «Cuándo se hace»).
  - **El motivo de la pausa ya no pesa igual.** A R9 le quedan 2 de sus 50
    tareas, T46 y T49: son comprobaciones en la base real que corre un
    administrador, no trabajo de las sesiones.
  - **Lo que se paga.** Las sesiones se reparten entre la app y lo que falta
    para abrir la web, sobre todo R21, la apertura. La propuesta del
    11-dic-2026 de no abrir planes nuevos sigue sin decidir: su casilla, que
    es de las que decide la fundadora, está sin marcar.
  - **Quién pidió la pausa.** La pidió quien lleva Talento. Este cambio no
    trae su parecer: la retoma DR.
- ¿La ronda sigue esperando a que los cimientos estén hechos para empezar? No
  entera. Lo pidió DR el 23-dic-2026: lanzar ya lo que no espera a los
  componentes del teléfono. Cambia su respuesta del 15-dic-2026. A «La app
  arranca» le faltan dos tareas, las corridas en el simulador de iPhone de una
  Mac, que ya están en revisión. «Tema y componentes de la app» está aprobada y
  su primera parte se lanzó el 23-dic-2026; los componentes del teléfono llegan
  con su última parte. Se adelanta lo que no dibuja nada en el teléfono: el
  taller, el servidor, la base y, de la app, sus paquetes sin pantalla y su
  esqueleto. Las pantallas (la entrada, «Su cuenta», la de actualizar y sus
  recorridos en el teléfono) esperan a los componentes del teléfono. Qué tarea
  es cada cosa lo dice `tareas.md`.
- ¿Qué cambia por «La entrada no llena la base» (R32)? Lo decidió R32, que
  aprobó FA el 22-dic-2026, y aquí solo se sigue: dejó escrito que la entrada
  de la app, al retomarse, hace lo que ella decidió
  (`../r32-la-entrada-no-llena-la-base/especificacion.md`, «Fuera de
  alcance»). Empezar a entrar no guarda nada en la base y tiene su propio
  freno por conexión. La persona no nota nada. El cómo está en el plan
  (decisión B).
- ¿Cuándo se hace la prueba con cinco personas? Son personas de fuera del
  equipo que entran a Talento de verdad, con su cuenta. Esperan lo mismo que
  la primera persona de fuera del equipo en la web: lo legal, la primera
  entrega de R21 y la copia de cada noche
  (`../../propuestas/talento-ensayo-de-salida.md`, «Cuándo se hace»). Ninguna
  otra tarea la espera. Lo de R21 y la copia se decidió el 17 y el
  21-dic-2026, después de esta especificación. Prueban las dos formas de
  entrar si el envío de correos ya está encendido; si no, con Google.
- ¿Qué más cambió desde el 15-dic-2026? Lo demás es del cómo y está en el
  plan: en qué carpeta va la migración desde que cada producto tiene su base,
  qué puede viajar junto en una solicitud y cómo corren las pruebas en el
  iPhone.
- ¿Quién aprueba los cambios del 20-dic-2026, que decían «a aprobar por la
  fundadora»? Así se aprobaba una ronda hasta ese día. Desde el 20-dic-2026 la
  aprueba cualquier integrante activo (`../LEEME.md`): se aprueban junto con
  el cambio del 23-dic-2026, con el «Aprobó:» de la cabecera.
