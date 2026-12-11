# La web arranca

Autor: FE
Fecha: 2026-12-11
Cumple: RNF-POR-01, RNF-POR-02, RNF-POR-03, RF-TRI-02, RF-PLA-01, EX-05, EX-22, EX-26, EX-17, EX-18
Aprobó: FE, 2026-12-11

## Para qué

La web del sistema nuevo no existe. Hoy app.coddvisor.com sale de `sistema/`
(entrar, elegir el negocio y el inicio), y nada del monorepo nuevo llega a
producción. La ola 1 sale primero en la web (RNF-POR-03, cambio del
11-dic-2026). Antes de la primera pantalla, que es Gastos y compras
(`../2026-12-11-gastos-y-compras/especificacion.md`), hace falta tres cosas:

- que la web abra en app.coddvisor.com para la dueña, con su cuenta y su
  negocio;
- que tenga el marco de la maqueta del Básico sin RUC, con el menú;
- que se publique sola al unir a `main`, como hoy se publica `sistema/`.

Si eso se arma después, cuando ya hay pantallas, cada arreglo cuesta en todas.

Es un habilitador de la ola 1, como `2026-12-11-la-app-arranca` lo es para la
app del teléfono. La guía de cómo se ve es la maqueta
(https://claude.ai/artifact/NHjbSFvSf84rQR4mbxE8RC): lo que la maqueta muestra
es lo que se construye.

## Quién lo usa

- **La dueña:** entra a app.coddvisor.com desde la computadora de su local y
  encuentra su negocio y el menú.
- **Su ayudante:** entra con su propia cuenta y ve solo lo que su rol le deja
  (RF-NEG-05).
- **Quien construye una pantalla:** la agrega como una fila del menú y la ve
  publicada cuando se une su solicitud.
- **Quien revisa una solicitud:** ve las pruebas de la web en el informe por
  ola, igual que las de `sistema/`.

## Lo que hace

Ejemplo: la dueña de la Bodega Mery abre app.coddvisor.com en Chrome.

1. **Entra con lo que ya tiene.** Usa la misma cuenta y el mismo negocio con
   que entra hoy. No crea otra cuenta ni vuelve a responder las preguntas del
   registro. Si trabaja en dos negocios, elige en cuál entra.
   - **Convive con lo de hoy.** Entrar, elegir el negocio y el inicio siguen
     saliendo de `sistema/`, sin cambios. Las pantallas nuevas viven en sus
     propias direcciones de app.coddvisor.com (la primera,
     app.coddvisor.com/gastos), con el menú nuevo.
   - **Es para el negocio sin RUC.** Al registrarse, la dueña dice si tiene RUC
     y su régimen. Esa situación tributaria es un dato del negocio, con su
     fecha (RF-TRI-02), y cada régimen trae las funciones que le tocan, también
     como dato. De fábrica, solo el negocio sin RUC, el informal que no tiene
     RUC ni está en el Nuevo RUS, tiene la web nueva y su menú. Un negocio con
     RUC o del Nuevo RUS sigue con lo de hoy, y si abre una dirección nueva,
     vuelve a su inicio. El programa pregunta por la función que trae el
     régimen, nunca por el nombre del régimen.
   - **Formalizarse no le quita nada.** Un negocio que ya tiene la web nueva
     la sigue teniendo si después saca su RUC o entra al Nuevo RUS, con todo lo
     que anotó. Cambiar de régimen no cambia el plan (RF-PLA-01).
2. **El marco de la maqueta.**
   - En la computadora, el menú va a la izquierda: arriba el nombre del negocio
     y su logo, después las filas con su ícono y, al pie, Ajustes.
   - En una pantalla angosta, el menú baja a una barra al pie, con hasta cuatro
     filas y «Más».
   - El menú siempre marca dónde está usted, también abajo (EX-26). Cada
     pantalla es una sola fila, con un solo nombre (EX-22). El menú tiene pocas
     entradas (EX-05).
   - Se ve en claro y en oscuro. Los colores, las letras, los espacios y los
     movimientos salen de las medidas del sistema de diseño (EX-17), con el
     contraste y el tamaño para tocar de EX-18.
3. **El menú muestra solo lo que existe y lo que se puede.** Una fila aparece
   cuando su pantalla está construida. Además, tiene que estar encendida en el
   negocio (RF-REG-02) y el rol de la persona tiene que dejarla (RF-NEG-05). El
   menú pregunta por la función y por el permiso, nunca por el nombre del plan,
   del régimen ni del rol. Al empezar tiene una sola fila de trabajo: Gastos y
   compras.
4. **Se publica sola al unir.** Lo que se une a `main` llega a
   app.coddvisor.com sin que nadie lo suba a mano. Lo que no se une no llega a
   nadie. Si la publicación falla, sigue en línea la versión anterior y el
   equipo lo ve en la solicitud.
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
- RF-TRI-02 y RF-PLA-01: la web nueva la trae el régimen sin RUC, como dato, y
  no se pierde al cambiar de régimen.
- RNF-POR-03, con el cambio del 11-dic-2026: en la ola 1, la web va primero.
- EX-05, EX-22 y EX-26: el menú, con pocas entradas, una fila por pantalla y
  el lugar siempre marcado.
- EX-17 y EX-18: las medidas del sistema de diseño, el contraste y lo que se
  toca.

Usa lo que ya existe del monorepo nuevo: la cuenta, el negocio, los
integrantes y sus roles (`modulos/identidad`), y los colores y medidas
(`paquetes/tokens`).

## Fuera de alcance

- **Las pantallas de trabajo.** Cada una es su propia función; la primera es
  Gastos y compras.
- **La app del teléfono.** Va después (RNF-POR-03) y tiene sus propias
  funciones.
- **Vender sin conexión en la web.** Llega con la sincronización, en su propia
  función.
- **El registro con sus cuatro preguntas y Ajustes.** Tienen sus propias
  funciones.
- **Cambiar lo que hoy sirve `sistema/`.** Esta función no rehace entrar ni el
  inicio de hoy: conviven.
- **La web nueva para el negocio con RUC o del Nuevo RUS.** Se prende cambiando
  el dato de su régimen, en otra función.

## Terminado cuando

- La dueña de un negocio de ejemplo sin RUC entra a app.coddvisor.com con su
  cuenta de hoy, abre app.coddvisor.com/gastos y ve el menú con su negocio
  arriba, en claro y en oscuro.
- La dueña de un negocio con RUC sigue viendo lo de hoy, y la dirección nueva
  la devuelve a su inicio.
- Entrar y el inicio de `sistema/` siguen pasando sus pruebas, sin cambios.
- Un ayudante no ve en el menú lo que su rol no le deja.
- A 375 px, en el navegador del celular, el menú baja a la barra de abajo y
  marca dónde está.
- Un negocio sin RUC que pasa al Nuevo RUS sigue entrando a la web nueva, con
  lo que anotó.
- Una solicitud unida a `main` llega a app.coddvisor.com sola, y una publicación
  que falla deja en línea la versión anterior.
- Las pruebas de la web corren en cada solicitud y salen en el informe por ola.
- Cada código de «Cumple» tiene su prueba, que corrió y pasó.

## Dudas

Ninguna: las resolvió la aclaración del 11-dic-2026.

## Aclaraciones

- ¿La web nueva convive en app.coddvisor.com con lo que hoy sirve `sistema/`
  o lo reemplaza ya? Conviven: entrar y el inicio siguen en `sistema/`, y las
  pantallas nuevas suman sus propias direcciones. Solo para el negocio que
  marcó que es informal, sin RUC ni Nuevo RUS. (FE, 2026-12-11)
- Mientras no hay app, ¿la web se usa también en el navegador del celular? Sí,
  con la vista de la maqueta a 375 px y la barra de abajo. La caja no: sigue
  RNF-POR-02. (FE, 2026-12-11)
- Si un negocio sin RUC saca su RUC o entra al Nuevo RUS, ¿pierde la web
  nueva? No: sigue con ella y con todo lo que anotó. (FE, 2026-12-11)
