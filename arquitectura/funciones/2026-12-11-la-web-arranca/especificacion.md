# La web arranca

Autor: FE
Fecha: 2026-12-11
Aprobó: FA, 2026-12-20
Cumple: RNF-POR-01, RNF-POR-02, RNF-POR-03, RF-PLA-01, RF-NEG-05, RF-REG-03, RNF-CFG-01, RNF-SEG-01, EX-05, EX-22, EX-26, EX-17, EX-18

## Para qué

La web del sistema nuevo no existe. Desde el 11-dic-2026 app.coddvisor.com
responde una página de espera (`retirar-la-entrada-vieja.md`), y nada del
monorepo nuevo llega a producción. La ola 1 sale primero en la web
(RNF-POR-03, cambio del 11-dic-2026), y su primer corte es un habilitador desde
el 20-dic-2026 (HAB-09, `../../bases/07-primer-alcance.md` y
`../../propuestas/primer-corte-web-de-la-ola-1.md`): lo mínimo de «Entró y
salió» para anotar lo que entra y lo que sale y ver el día. Antes de la primera
pantalla hace falta que la dueña encuentre su negocio y un menú donde vive
cada pantalla. Si eso se arma después, cuando ya hay pantallas, cada arreglo
cuesta en todas.

Esta función entrega lo que la persona ve alrededor de cada pantalla: **el
marco con su menú**, y **el menú como dato**. No entrega la entrada, ni la
publicación, ni ninguna pantalla de trabajo:

- La entrada y la carpeta `aplicaciones/web` (su armazón, T22) son de «Entrar
  con Google» (`../2026-12-12-entrar-con-google/`), y la invitación es de «Dar
  acceso por invitación» (`../2026-12-12-dar-acceso-por-invitacion/`).
- Que lo que se une a `main` llegue sola a app.coddvisor.com es de «La web se
  publica sola» (`../2026-12-12-la-web-se-publica-sola/`).
- Las pantallas son de cada función: la primera es «Entró y salió», con
  Gastos y compras.

Es un habilitador de la ola 1, como `2026-12-11-la-app-arranca` lo es para la
app del teléfono. La guía de cómo se ve es la maqueta de `prototipos/basico/`:
lo que la maqueta muestra es lo que se construye.

## Quién lo usa

- **La dueña:** entra a app.coddvisor.com desde la computadora de su local y
  encuentra su negocio y el menú.
- **Su ayudante:** entra con su propia cuenta y ve solo lo que su rol le deja
  (RF-NEG-05).
- **Quien construye una pantalla:** la agrega como una fila del catálogo del
  menú, en la misma solicitud que la construye, y la ve cuando se publica.
- **Quien revisa una solicitud:** ve las pruebas de la web en el informe por
  ola, igual que las de `sistema/`.

## Lo que hace

Ejemplo: la dueña de la Tienda Mery, un negocio de ropa y calzado del Nuevo
RUS que es de los primeros pilotos, abre app.coddvisor.com en Chrome.

1. **Entra por la entrada nueva.** La entrada es la de la identidad del
   monorepo (`modulos/identidad`), con Google primero: la construye «Entrar con
   Google». Esta función no hace otra entrada ni un puente con la sesión de
   `sistema/`: la web vive detrás de esa entrada y usa su sesión. Si trabaja en
   dos negocios, elige en cuál entra: el negocio es el de la sesión, y otra
   pestaña del navegador que tenga abierto otro negocio recibe un aviso de que
   ya no es el activo y se le ofrece seguir en el que corresponde. Si el correo no tiene acceso, la entrada se lo dice
   («Ese correo todavía no tiene acceso a Coddvisor»), y esta función no
   muestra nada.
   - **Tiene la web quien tiene acceso, sin mirar el régimen.** Hasta que se
     abra al público, entra solo quien está invitado (la entrada cerrada de
     HAB-09). Un negocio sin RUC y uno del Nuevo RUS entran igual: el régimen
     no decide quién ve la web ni su menú. Eso es lo que la ola 1 dice de los
     negocios del Nuevo RUS, que la usan igual, y lo que muestra la maqueta.
     El régimen solo prende o apaga detalles dentro del plan Básico, y eso lo
     decide la función de cada pantalla.
   - **Formalizarse no le quita nada.** Un negocio que tiene la web la sigue
     teniendo si después saca su RUC o entra al Nuevo RUS, con todo lo que
     anotó: el menú no lee el régimen, así que cambiarlo no lo cambia
     (RF-PLA-01).
2. **El marco de la maqueta.** Es una variante del Marco compartido de
   `paquetes/ui-web`, el mismo que usa Talento, con el menú a la izquierda.
   Talento no cambia. Las pantallas llaman al Marco del catálogo y nunca lo
   dibujan.
   - En la computadora, el menú va a la izquierda: arriba el nombre del negocio
     y sus iniciales (el logo llega con la marca del negocio), después las filas con su ícono y, al pie, Ajustes.
   - En una pantalla angosta, el menú baja a una barra al pie, con hasta cuatro
     filas. «Más» aparece solo cuando hay más de cuatro.
   - El menú siempre marca dónde está usted, también abajo, y solo en un lugar
     (EX-26): una pantalla que no es una fila, como la cuenta o un aviso, deja
     marcada la cuenta. Cada pantalla es una sola fila, con un solo nombre
     (EX-22). El menú tiene pocas entradas (EX-05).
   - Se ve en claro y en oscuro. Los colores, las letras, los espacios y los
     movimientos salen de las medidas del sistema de diseño (EX-17), con el
     contraste y el tamaño para tocar de EX-18.
3. **El menú es un dato y lo trae una puerta.**
   - **Dónde vive.** Un catálogo de filas del módulo `configuracion`: el
     código de la fila, el módulo que la trae (o ninguno, si siempre está), los
     permisos que pide (basta con uno), su ícono, su orden y desde cuándo
     rige. Una puerta devuelve el menú de la persona en
     su negocio activo, y la web solo lo pide. La web no lee las tablas de
     `configuracion` ni de `identidad`.
   - **Qué filas muestra.** Una fila aparece cuando se cumplen las tres: su
     módulo está encendido en el negocio (RF-REG-03), el rol de la persona la
     deja (RF-NEG-05) y la web que se publicó ya trae su pantalla. Lo último
     importa porque la base y la web no cambian a la vez: si llega una fila cuya
     pantalla la web todavía no tiene, no se dibuja. El menú pregunta por el
     módulo y por el permiso, nunca por el nombre del plan, del régimen ni del
     rol.
   - **Las filas del primer corte.** «Inicio», la pantalla de quien vende: lo
     cobrado hoy, «Entró» y «Salió», el resumen del día y la tarjeta del mes
     (la construye «Entró y salió»). «Gastos y compras» (la construye esa
     función). Y Ajustes al pie. Las demás funciones suman sus filas cuando
     se construyen.
   - **Cuándo se vuelve a pedir.** Al cargar, al pasar de una fila a otra, al
     volver a la pestaña y cuando una operación responde que la persona ya no
     tiene el permiso. Si una fila desaparece mientras la persona la usa, la
     pantalla se lo dice y la lleva a la primera pantalla que sí puede ver.
4. **Los casos raros.**
   - **Sin ninguna fila de trabajo.** Un ayudante sin permisos, o un negocio
     que apagó el módulo, ve el marco con su cuenta marcada y un mensaje que
     dice qué pasa y qué hacer: si la persona ve alguna fila del pie, la lleva a
     ella; si no, «Todavía no tiene nada para ver aquí. Pídale a la dueña que
     le dé acceso».
   - **Una dirección escrita a mano** que no existe, está apagada o la persona
     no puede ver: una sola respuesta, que dice que esa pantalla no está
     disponible para usted y lleva a la primera pantalla que sí puede ver. No
     dice cuál de las tres fue.
   - **Sin conexión o con un error del servidor.** La web muestra los cuatro
     estados de una pantalla: vacía, cargando, con error y sin red.
5. **Dónde funciona.** En la computadora, con Chrome o Edge (RNF-POR-01).
   Mientras no hay app, también en el navegador del celular, con la vista de
   la maqueta a 375 px y el menú en la barra de abajo: muchas dueñas sin RUC no
   tienen computadora. La caja no se usa en el navegador del celular
   (RNF-POR-02).

Todo lo que puede variar es un dato con su valor de fábrica (RNF-CFG-01): las
filas del menú, su orden, su ícono y en qué pantallas salen abajo.

## Lo que cumple

- RNF-POR-01: la web, en la computadora con Chrome o Edge.
- RNF-POR-02, con el cambio del 11-dic-2026: mientras no hay app, la web se usa
  también en el navegador del celular, salvo la caja.
- RNF-POR-03, con el cambio del 11-dic-2026: en la ola 1, la web va primero.
- RF-PLA-01: cambiar de régimen no cambia el plan ni quita la web.
- RF-NEG-05: el menú solo muestra lo que el rol deja.
- RF-REG-03: un módulo apagado no aparece en el menú.
- RNF-CFG-01: las filas del menú, su orden y su ícono son datos.
- RNF-SEG-01: el menú es el del negocio de la sesión; una pestaña con otro
  negocio no dibuja sus filas.
- EX-05, EX-22 y EX-26: el menú, con pocas entradas, una fila por pantalla y
  el lugar siempre marcado.
- EX-17 y EX-18: las medidas del sistema de diseño, el contraste y lo que se
  toca.

Usa lo que ya existe del monorepo nuevo: la cuenta, el negocio, los
integrantes y sus roles (`modulos/identidad`), los módulos encendidos por
negocio (`configuracion`), el Marco y los componentes de `paquetes/ui-web`, y
los colores y medidas (`paquetes/tokens`).

## Fuera de alcance

- **La entrada, la carpeta `aplicaciones/web` y la invitación.** Son de
  «Entrar con Google» y de «Dar acceso por invitación».
- **Publicar.** Que la web llegue sola a app.coddvisor.com, que una
  publicación que falla deje en línea la versión anterior, y encender la web
  son de «La web se publica sola».
- **Las pantallas de trabajo.** Cada una es su propia función; las del primer
  corte son «Entró y salió» y Gastos y compras.
- **La app del teléfono.** Va después (RNF-POR-03) y tiene sus propias
  funciones.
- **Vender sin conexión en la web.** Llega con la sincronización, en su propia
  función.
- **El registro con sus preguntas, la situación tributaria y Ajustes.** Tienen
  sus propias funciones. Esta función no lee el régimen.
- **Cambiar el Marco de Talento.** Talento sigue con su cabecera.

## Terminado cuando

- La dueña de un negocio de ensayo sin RUC y la de uno del Nuevo RUS, las dos
  invitadas, entran a la web con la entrada nueva y ven el menú con su negocio
  arriba y sus filas, en claro y en oscuro. Con las filas de ensayo del ensayo
  local; con «Inicio» y «Gastos y compras» reales, en la solicitud que agregue
  la primera de esas pantallas.
- Un correo sin acceso no ve el menú: la entrada le dice que todavía no tiene
  acceso.
- Un ayudante no ve en el menú lo que su rol no le deja, y si no le deja nada
  ve el mensaje de «nada para ver aquí», con su cuenta marcada.
- Una fila de un módulo apagado no aparece, y una fila cuya pantalla la web no
  trae no se dibuja (con filas de ensayo hasta que haya pantallas reales).
- A 375 px, en el navegador del celular, el menú baja a la barra de abajo, marca
  dónde está, y «Más» solo aparece con más de cuatro filas.
- Un negocio sin RUC que pasa al Nuevo RUS sigue entrando a la web, con lo que
  anotó.
- Una dirección que no existe, está apagada o no se puede ver responde lo
  mismo, y lleva a la primera pantalla que la persona puede ver.
- Si el permiso de la persona cambia con la web abierta, el menú se corrige en
  la siguiente operación, y la pantalla se lo explica.
- Las pruebas de la web corren en cada solicitud y salen en el informe por ola.
- Cada código de «Cumple» tiene su prueba, que corrió y pasó.

## Dudas

Ninguna.

## Aclaraciones

Aclaración del 20-dic-2026, hecha por FA a pedido de la fundadora, con lo que
cambió desde el 11-dic-2026 (HAB-09, la entrada vieja retirada, «Entrar con
Google» en `main`).

- ¿Cómo se decide quién tiene la web nueva? La tiene quien tiene acceso,
  por invitación, sin mirar el régimen. Reemplaza a «solo el negocio sin RUC»
  y a la página «aún no disponible para su régimen»: la regla dejaba sin
  entrada a los pilotos del Nuevo RUS que recomienda HAB-09 y contradecía a la
  ola 1 y a la maqueta. No hace falta una tabla de funciones por régimen. (FA,
  2026-12-20)
- ¿Dónde vive la lista de filas del menú? En un catálogo del módulo
  `configuracion` y una puerta que devuelve el menú de la persona, filtrado por
  módulo encendido (RF-REG-03) y por permiso (RF-NEG-05). Reemplaza a «encendida
  en el negocio (RF-REG-02)»: esa regla son cuatro interruptores de la ola 1.
  (FA, 2026-12-20)
- ¿Dónde queda la frontera con «La web se publica sola»? Esta función no publica
  nada: el punto de publicarse sola y su criterio de terminado pasan a «La web
  se publica sola». (FA, 2026-12-20)
- ¿Cómo se arma el marco de la maqueta? Como una variante lateral del Marco
  compartido de `ui-web`; Talento no cambia. (FA, 2026-12-20)
- ¿Qué filas tiene el menú del primer corte? «Inicio», «Gastos y compras» y
  Ajustes al pie. Reemplaza a «una sola fila de trabajo: Gastos y compras». (FA,
  2026-12-20)

Ajustes que trajo el plan (`plan.md`, 20-dic-2026), a confirmar por quien
apruebe: una fila pide uno o varios permisos y basta con uno («Gastos y
compras» sale con `anotar_gasto` o con `ver_pagos`), y puede no depender de un
módulo; y como las pantallas y sus filas llegan con sus propias funciones, esta
función se comprueba con filas y pantallas de ensayo, y con filas reales en la
solicitud que agregue cada pantalla. Cuatro ajustes más, del plan y de su
revisión: el negocio es el de la sesión y no el de cada pestaña (lo decidió
«Entrar con Google»); «lleva a Inicio» pasa a «lleva a la primera pantalla que
la persona puede ver»; el marco muestra las iniciales del negocio hasta que haya
logo; y el mensaje del menú vacío tiene dos textos, según la persona vea o no una
fila del pie. (Sesión, 2026-12-20)

Sin pregunta, porque ya lo dicen las bases o las funciones vecinas, y escrito
arriba: «con su cuenta de hoy» pasa a la entrada nueva con Google, porque las
cuentas de la entrada vieja no pasan (`../2026-12-12-entrar-con-google/`);
las referencias a que `sistema/` sirve la entrada y el inicio se quitan; «su
plan todavía no está en `main`» se quita, porque «Entrar con Google» ya lo
tiene; «Cumple» suma RF-NEG-05, RF-REG-03 y RNF-CFG-01, que el cuerpo ya
usaba, y quita RF-TRI-02, que esta función ya no cumple; el menú vacío, la
dirección escrita a mano, cuándo se vuelve a pedir el menú, el negocio por
pestaña y «Más» con más de cuatro filas siguen lo que piden EX-26 y «Entrar con
Google», y quien apruebe esta especificación puede cambiarlos. (FA, 2026-12-20)

Aclaraciones del 11-dic-2026 que siguen o cambiaron:

- Mientras no hay app, ¿la web se usa también en el navegador del celular? Sí,
  con la vista de la maqueta a 375 px y la barra de abajo. La caja no: sigue
  RNF-POR-02. Sigue. (FE, 2026-12-11)
- Si un negocio sin RUC saca su RUC o entra al Nuevo RUS, ¿pierde la web
  nueva? No: sigue con ella y con todo lo que anotó. Sigue, y ahora no depende
  del régimen. (FE, 2026-12-11)
- ¿La web nueva convive en app.coddvisor.com con lo que hoy sirve `sistema/` o
  lo reemplaza ya? Reemplazada: el 11-dic-2026 se retiró la entrada vieja y
  app.coddvisor.com muestra una página de espera hasta que se encienda la web
  nueva. (FE, 2026-12-11; cambio del 20-dic-2026)
- ¿Cómo sabe la web nueva quién entró? Por la entrada nueva de
  app.coddvisor.com, con la identidad del monorepo, que construye «Entrar con
  Google». Sin puente con la sesión de `sistema/`. (FE, 2026-12-11)
- Al corregir «Medios de cobro»: ¿qué permisos pide la fila «Ajustes»?
  Ninguno (`'{}'`): el encargado, el vendedor y el contador ven los medios de
  cobro y solo el dueño los cambia, así que todo integrante entra y cada parte
  muestra lo que su rol puede. «Inicio» pide `ventas.vender` o
  `ventas.vender_por_monto`. Cambia D8 del plan; lo que hace la función no
  cambia. FA, 2026-12-20 (modo cambio).
- ¿En qué base vive el menú, ahora que el ERP tiene la suya
  (`../../propuestas/bases-por-producto.md`)? En la del ERP, `coddvisor-gestion`, con
  las filas que traiga cada pantalla. Ninguna operación cruza a la otra. La prueba de
  que pasar al Nuevo RUS no cambia el menú espera, además, a que la situación
  tributaria exista en esa base (paso 12). Lo que hace la función no cambia. FA,
  2026-12-22 (modo cambio).
