# R16 Entrar en la app del teléfono

Autor: DR
Fecha: 2026-12-15
Cumple: RF-TAL-28, EX-04, EX-10, EX-17, EX-18, EX-20
Aprobó: DR, 2026-12-15
En pausa: 2026-12-15

**En pausa desde el 15-dic-2026.** Se pausó para que las sesiones terminen primero
R9, la base real y la primera publicación de la web de Talento: faltan 29
tareas, y de ellas depende el ensayo cerrado. R16 no acerca ese ensayo, y la
propuesta del 11-dic-2026 pedía no abrir planes nuevos de Talento hasta abrir
(`../../propuestas/talento-primer-lanzamiento.md`). Lo que sigue es lo que se
aprobó antes de la pausa, sin cambios. Para retomarla hace falta que R9 haya
hecho la primera publicación real (su paso A10) y que el ensayo cerrado haya
empezado; entonces se vuelve a `/especificar` en modo cambio y se revisa que
los cimientos de la app del ERP («La app arranca» y «Tema y componentes de la
app») sigan como el plan los espera. Mientras esté en pausa, el gancho y la
revisión «Plan antes del código» no dejan construirla con este plan
(`../LEEME.md`).

## Para qué

Talento tendrá su propia app para el teléfono, nativa, en la tienda de Android
y en la de iPhone, aparte de la app del ERP y con lo mismo que la web salvo
vender. Es la ola 7, «Talento en el teléfono», que corre al lado de las demás.
La propuesta y su porqué: `../../propuestas/talento.md`, «Lo que se propone el
15 de diciembre de 2026: la app del teléfono, nativa y aparte». Aprobar esta
especificación aprueba esa propuesta y la ola 7.

Esta es la primera ronda de la app: la abre y deja entrar. Sin entrar no se
postula, no se ve en qué va una postulación ni se publica un aviso, y todas las
rondas que siguen la necesitan.

Empieza cuando estén hechos los cimientos que comparte con la app del ERP: «La
app arranca» (sus partes 2 y 3) y «Tema y componentes de la app», que todavía
necesita su plan.

Ejemplo: Lucía busca trabajo de vendedora. Ya postuló desde la web, con su
cuenta de Google. Baja «Coddvisor Talento» de la tienda, toca el botón de
Google, elige su cuenta en la pantalla de Google de su celular y vuelve a la
app ya dentro, con la misma cuenta que usa en la web. Un mes después abre la
app desde el ícono «Talento» y sigue dentro, sin volver a entrar.

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A ninguna por sí sola: es la puerta. La app es la
  que recibe las notificaciones, y así Talento avisa a tiempo (punto 17).
- **¿Cuánto cuesta en el plan Básico?** Entrar con Google no cuesta por uso.
  Lo que sí cuesta es la app: cada pantalla de Talento se hace dos veces, en la
  web y en la app, y las tiendas cobran al publicar, que no es de esta ronda.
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

## Lo que hace

1. **La app abre.** En un Android 10 o superior y en un iPhone, con el gato y
   el nombre «Talento» bajo su ícono, de día y de noche, como el resto de
   Coddvisor.
2. **La entrada.** Un título, una línea y el botón de Google, el mismo de la
   web. Es la única acción de la pantalla.
3. **Google, en su propia pantalla.** Al tocar el botón, el teléfono muestra la
   pantalla de Google para elegir la cuenta. La persona nunca escribe su
   contraseña dentro de la app.
4. **Ya dentro.** Ve su cuenta: su nombre, su correo y, si lo tiene, el nombre
   de su negocio, como en «Su cuenta» de la web.
5. **Sigue dentro.** Al cerrar y volver a abrir la app, no vuelve a entrar. La
   sesión dura 90 días y se renueva con el uso: quien abre la app una vez al
   mes sigue dentro.
6. **Salir.** Cierra la sesión de ese teléfono en el servidor, la borra del
   teléfono y vuelve a la entrada. Si entró en dos teléfonos, el otro sigue
   dentro.
7. **Olvidarme desde la web** cierra también la sesión de la app: la próxima
   vez que la app pida algo, vuelve a la entrada.
8. **Cuando algo falla,** sin red, con Google que no responde o sin alta
   permitida, la pantalla lo dice en palabras del dueño y el mismo botón deja
   reintentar. Nunca se muestra un código.
9. **Una app vieja pide actualizarse.** Si la app es más vieja que la versión
   mínima que el servidor acepta, no muestra errores: dice que hay una versión
   nueva de Talento y ofrece un botón que abre su tienda. Lo escrito no se
   pierde.

## Lo que cumple

RF-TAL-28: entrar en la app, con las reglas de la cuenta de RF-TAL-01 y lo que
en la app reemplaza la cookie y el origen. Los casos están en
`../../RF-TAL.md`. Las reglas de experiencia: un error dice qué hacer (EX-04),
una acción principal (EX-10), las medidas del tema (EX-17), claro y oscuro y
legible (EX-18) y la velocidad en un Android de gama baja (EX-20).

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
- Publicar en las tiendas, sus fichas y sus cuentas: las abre la empresa
  inscrita, con su D-U-N-S, cuando lo pida la fundadora.
- Los cimientos que comparte con la app del ERP: los construyen sus propios
  planes, antes de esta ronda.
- El ícono final: lo aprueba la fundadora, porque toca la identidad. Mientras
  tanto, la app lleva el que se elija para probar.

## Terminado cuando

- Las pruebas de RF-TAL-28 del servidor y de la app pasan, y los flujos en el
  teléfono pasan en Android y en el simulador de iPhone.
- Cinco personas que buscan trabajo prueban entrar, y al menos cuatro entran
  solas.
- `pnpm verificar` y `npm run verificar` en `sistema/` pasan.

## Dudas

Ninguna abierta. Las cinco de la especificación se respondieron en
«Aclaraciones».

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
  Talento, para concentrar las sesiones en terminar R9. El porqué y qué hace
  falta para retomarla están arriba.
- ¿Qué cambia de «el nombre de su negocio» con lo que se hizo después? Nada de
  lo que ve la persona. (Cambio del 20-dic-2026, a aprobar por la fundadora.) La
  web ya entra sola al único negocio de quien tiene uno (solicitud #538), y
  quien tiene dos o más lo trata R24. La app sigue mostrando el nombre de su
  negocio en «Su cuenta» si la cuenta tiene uno solo, y ninguno si tiene dos o
  más, como la web de hoy. Lo que queda de R16 es la parte de la app, con su
  prueba (tarea T16 y el caso 15 del plan).
