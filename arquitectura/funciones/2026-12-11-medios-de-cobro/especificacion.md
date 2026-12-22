# Plan al registrarse, medios de cobro y módulos que se apagan

Autor: DN
Fecha: 2026-12-11
Cumple: RF-CAJ-01, RF-REG-01, RF-REG-03, RF-PLA-01, RF-PLA-03, RNF-CFG-01, RNF-CFG-02, RNF-USA-01
Aprobó: DN, 2026-12-11

## Para qué

Es la primera pieza de la caja: todo lo demás la necesita. Vender pregunta
con qué se cobró (RF-VEN-05), la caja suma lo que cae en ella (RF-CAJ-02 a
RF-CAJ-04), y un gasto o una compra dicen con qué se pagaron (RF-CAJ-08 y
RF-CAJ-10). Sin medios de cobro como datos, cada una de esas piezas tendría
que escribir «efectivo», «Yape» y «Plin» en el programa, y eso es justo lo
que las bases prohíben (RNF-CFG-01).

La referencia es la maqueta del Básico sin RUC, pantalla de Ajustes
(`../../../prototipos/basico/PLAN.md`, punto 6), con sus mismas opciones.
Mandan los requerimientos.

## Quién lo usa

- **El dueño**, que en Ajustes enciende o apaga cada módulo, y agrega, renombra, apaga, prende y ordena sus
  medios de cobro, y elige dónde cae el dinero de cada uno.
- **El encargado y el vendedor**, que ven los medios de cobro, pero no los
  cambian (RF-NEG-05).
- **Coddvisor**, que decide con qué medios y qué módulos encendidos nace
  cada plan.
- **Las otras piezas del sistema** (vender, la caja, gastos, compras,
  reportes), que leen los medios prendidos, su orden y dónde cae su dinero.

## Lo que hace

Ningún medio de cobro está escrito en el programa. Todos son configurables:
el dueño activa los que quiera, desactiva los que no usa y agrega los suyos,
siempre desde Ajustes. Los de fábrica son solo el punto de partida, un dato
que se puede cambiar como cualquier otro.

1. **Al registrarse, el dueño elige su plan** (RF-PLA-03) y, dentro del
   plan, su situación tributaria. Ve todos los planes, pero por ahora solo
   puede elegir el Básico, el gratuito; los demás salen deshabilitados, con
   «Próximamente». Dentro del Básico, solo «sin RUC» se puede elegir; Nuevo
   RUS y con RUC salen deshabilitados hasta que estén construidos. Qué está
   disponible es un dato: cuando algo está listo, se habilita sin tocar el
   programa.
2. **El negocio nace con sus medios.** Al entrar por primera vez al sistema, tiene los
   medios de fábrica de su país y de su plan, prendidos y en orden. En el
   Perú, en el Básico: efectivo, que cae en la caja; Yape y Plin, que caen en
   una cuenta. Es lo habitual en un negocio pequeño.
3. **Coddvisor cambia los medios de fábrica de cada plan** sin tocar el
   programa: agrega o quita uno, por ejemplo la transferencia al plan del
   RUC. Rige para los negocios que entran después; los de antes no cambian.
   Un segundo país trae los suyos igual.
4. **Dónde cae el dinero de cada medio**, como en la maqueta: la caja, una
   cuenta o un aplicativo. Lo que no cae en la caja no suma a su efectivo.
5. **El dueño maneja sus medios en Ajustes**, en el panel de reglas
   (RF-REG-01): agrega uno con su nombre y dónde cae su dinero, lo renombra,
   lo prende o lo apaga, y ordena cómo salen al cobrar. Al cobrar salen solo
   los prendidos, en ese orden. Dos medios no se llaman igual, sin contar
   mayúsculas, tildes ni espacios.
6. **El efectivo siempre está.** No se apaga, no se elimina, cae siempre en
   la caja y es el único que da vuelto. Lo decide su dato, no su nombre: si el
   dueño lo renombra «Contado», sigue igual.
7. **Nada se pierde ni se reescribe.** Un medio que ya se usó no se elimina:
   se apaga. Uno que nunca se usó se elimina cambiando su estado, sin borrar
   la fila. Cada cobro guarda el nombre del medio y dónde cayó su dinero en
   ese momento, así que renombrar, apagar o cambiar dónde cae rige desde ese
   momento (RNF-CFG-02): las ventas, las cajas y los reportes de antes no
   cambian. Lo ya cobrado se sigue contando y devolviendo por un medio que hoy
   está apagado.
8. **Sin conexión, igual.** Si el dueño apaga Plin mientras otra caja, sin
   red, cobra con Plin, esa venta sube cobrada con Plin, tal cual.
9. **Dos personas a la vez.** Si dos dueños cambian los medios al mismo
   tiempo (uno ordena, otro apaga), ninguno pisa al otro sin verlo: el
   segundo ve lo que cambió y decide de nuevo.
10. **Cada plan trae al menos un medio que da vuelto y cae en la caja.** Un
    plan sin él no se guarda: así ningún negocio nace sin con qué cobrar.
11. **Los medios son del módulo de tesorería, y todo módulo se puede apagar**
    (RF-REG-03). Coddvisor es configurable por completo: en Ajustes, el dueño
    enciende o apaga cada módulo. Uno apagado no aparece en ningún menú ni
    pantalla, sin candados. Con tesorería apagada, el negocio sigue cobrando
    con sus medios; solo no ve la pantalla para cambiarlos. Al encenderla, los
    ve tal como estaban. Qué módulos vienen encendidos es un dato del plan; en
    el Básico, tesorería viene encendida.
12. **Lo de la ola 6 queda guardado y apagado.** Cada medio guarda si pide
    número de operación y desde qué monto queda por confirmar (RF-VEN-06),
    pero en la ola 1 valen «no» y «nunca», y Ajustes no los muestra.

Ejemplos de tienda, que son los casos de RF-CAJ-01:

- Una tienda nueva tiene efectivo, Yape y Plin prendidos, en ese orden.
- La dueña agrega «Vales», que cae en la caja; se cobran S/ 30 con él y lo
  esperado en la caja sube S/ 30.
- La dueña apaga Plin; Plin deja de salir al cobrar, y las ventas de antes lo
  siguen nombrando.
- La dueña renombra Plin «Plin del negocio»; las ventas de antes siguen
  diciendo «Plin».
- La dueña intenta agregar «yape» teniendo Yape: no se guarda.
- La dueña intenta eliminar Plin, que ya se usó: el sistema le ofrece
  apagarlo.
- La dueña cambia Yape para que caiga en la caja; el cierre de un turno ya
  cerrado no cambia.
- Coddvisor agrega «Transferencia» al plan del RUC: el negocio que se abre
  después nace con ella; los de antes, no.

Todos los textos tratan de usted y hablan como el dueño de un negocio
(RNF-USA-01).

Se construye en dos entregas, porque las pantallas necesitan una puerta por
donde entrar:

- **Entrega 1, ahora:** los medios y los módulos como datos, sus reglas y lo
  que piden las demás piezas (partes 2 a 12, sin sus pantallas). «Gastos y
  compras» la espera para usar los medios.
- **Entrega 2, cuando existan la entrada nueva y el marco de la web:** elegir
  el plan al registrarse (parte 1) y las pantallas de Ajustes (partes 5 y 11).

## Lo que cumple

- **RF-CAJ-01**, entero, con la pantalla del dueño en Ajustes. DN decidió
  el 11-dic-2026 construirla ya: RF-CAJ-01 pasa entero a la ola 0, lo
  aprueba un administrador en la solicitud del plan, y eso recalcula la
  estimación de la ola 0 (`../../requerimientos/LEEME.md`).
- **RF-REG-01**: los medios y los módulos viven en el panel de reglas.
- **RF-REG-03**, nuevo, en `../../requerimientos/RF-REG.md`: encender y
  apagar módulos. Entra a la ola 0 y lo aprueba un administrador.
- **RF-PLA-01**: el plan es un dato aparte; cada negocio nace con su plan.
- **RF-PLA-03**, nuevo, en `../../requerimientos/RF-PLA.md`: elegir el plan
  al registrarse. Entra a la ola 0 y lo aprueba un administrador.
- **RNF-CFG-01**: los medios de fábrica son un dato del país y del plan.
- **RNF-CFG-02**: cada cambio rige desde su fecha.
- **RNF-USA-01**: trato de usted, en palabras del dueño.

Cambia RF-CAJ-01, con su nota de cambio del 11-dic-2026: los medios de
fábrica son un dato del país y del plan, nacen al abrir el negocio, y todo
pasa a la ola 0. (Desde el 22-dic-2026 nacen al entrar por primera vez al
sistema, también con su nota.)

Usa, sin cambiarlos: RF-NEG-05 (quién cambia qué), RF-PLA-02 (los derechos
del plan son datos), RF-VEN-05 (cobrar con uno o varios medios) y RF-VEN-06 (por
confirmar, ola 6).

## Fuera de alcance

- **Las cuentas con nombre** («BCP de Rosa») y la pregunta de las cuentas al
  registrarse: DN las deja para después, el 11-dic-2026. Ahora el dinero cae
  en la caja, una cuenta o un aplicativo, como en la maqueta.
- **Lo demás de tesorería** (cuentas, bancos, cobros y pagos): este alcance
  crea el módulo solo con sus medios de cobro.
- **Entrar y el marco con su menú**: son de la entrada nueva y de «La web
  arranca». Guardar la situación tributaria del negocio (sin RUC) es de «Dar
  acceso por invitación» (su T4).
- **Cobrar**: la pantalla de vender y el vuelto al cobrar son de RF-VEN-05.
  Esta función deja listos los medios prendidos, su orden y cuál da vuelto.
- **Abrir y cerrar la caja**, entradas, salidas, gastos y compras
  (RF-CAJ-02 a RF-CAJ-10): son las funciones siguientes de la caja.
- **El número de operación y el cobro por confirmar** (RF-VEN-06): ola 6.
- **Una pantalla para que Coddvisor cambie los medios de un plan**: se cambia
  como se cambia todo dato de fábrica, sin pantalla.

## Terminado cuando

- Cada caso de RF-CAJ-01 tiene su prueba, que nombra el código, y pasa.
- Un negocio nuevo del Perú nace con efectivo, Yape y Plin, sin que el
  programa nombre a ninguno.
- Cambiar los medios de fábrica de un plan cambia los negocios que se abren
  después, y no los de antes.
- El efectivo no se puede apagar, eliminar ni mover de la caja, aunque se
  renombre.
- Un cambio de nombre, de destino o de prendido no cambia nada de lo de antes.
- El encargado y el vendedor ven, pero no cambian.
- Cada caso de RF-PLA-03 tiene su prueba y pasa: al registrarse se elige el
  Básico sin RUC, y lo demás sale deshabilitado.
- Cada caso de RF-REG-03 tiene su prueba y pasa: apagar tesorería la saca de
  todo menú y pantalla, y se sigue cobrando.
- `pnpm verificar` pasa.

## Dudas

Ninguna: las resolvió `/aclarar` el 11-dic-2026.

## Aclaraciones

Aclaró DN el 11-dic-2026.

- ¿La pantalla de Ajustes, de la ola 1, se construye ya? Sí: RF-CAJ-01 pasa
  entero a la ola 0, con la aprobación de un administrador en la solicitud
  del plan. DN, 2026-12-11.
- ¿Las cuentas del negocio llevan nombre y tipo, y se anotan al
  registrarse? Primero se aclaró que sí; al planear, DN lo cambió: este
  primer alcance usa las opciones de la maqueta (la caja, una cuenta o un
  aplicativo) y las cuentas con nombre quedan para después. DN, 2026-12-11.
- ¿Nace un módulo de tesorería? Primero DN dijo que no; al aprobar el plan
  lo cambió: el módulo existe, y como Coddvisor es configurable por completo,
  cada negocio lo puede ocultar. Se construye como algo general, para todo
  módulo (RF-REG-03). Con tesorería oculta se sigue cobrando con los medios
  del negocio. Qué módulos vienen encendidos es un dato del plan; en los
  gratuitos, tesorería viene encendida. DN, 2026-12-11.
- ¿De qué depende con qué medios nace un negocio? Del país y del plan:
  efectivo, Yape y Plin por defecto, porque es lo habitual en un negocio
  pequeño, y Coddvisor agrega o quita medios a cada plan, también a los
  gratuitos (sin RUC, Nuevo RUS y RUC). Nada en el programa. DN, 2026-12-11.
- ¿Cuándo nacen? Al abrir el negocio. DN, 2026-12-11.
- Respondido por las bases, sin preguntar: un medio nunca usado se elimina
  cambiando su estado (BD-18); cada plan trae al menos un medio que da vuelto
  (RNF-CFG-01); dos dueños que cambian los medios a la vez no se pisan sin
  verlo (principio 6). DN, 2026-12-11.
- ¿Al registrarse se elige el plan? Sí: se ven todos, y por ahora solo el
  Básico, el gratuito, se puede elegir; todos los demás salen deshabilitados.
  Dentro del Básico, solo «sin RUC»; Nuevo RUS y con RUC, deshabilitados
  hasta que estén construidos. Qué está disponible es un dato (RF-PLA-03).
  DN, 2026-12-11.
- Los nombres de los planes que no son el Básico todavía no están definidos
  como datos: hasta que la fundadora los defina, el registro muestra solo los
  planes que existan en el catálogo. DN, 2026-12-11.
- ¿Dónde se construye? En el programa nuevo (el monorepo), no en `sistema/`.
  El plan unido en la solicitud 378 decía `sistema/`, porque servía la entrada
  de app.coddvisor.com. La solicitud 377, unida el mismo día, retiró esas
  pantallas y cortó su `/api`: la función habría quedado sin puerta. Lo que la
  función hace no cambia; cambian el plan, las tareas y que se entregue en dos
  partes. DN, 2026-12-11.
- ¿Qué trae «La web arranca» (`../2026-12-11-la-web-arranca/`) y qué trae esta
  función? «La web arranca» trae el marco, el menú como dato y el filtro que
  esconde lo apagado; no trae el negocio sin RUC, que es la situación
  tributaria de «Dar acceso por invitación». Esta función siembra la fila
  `ajustes` con su pantalla, abierta a todo integrante (cada parte muestra lo
  que su rol puede), y su T20 solo prueba que el interruptor apaga y enciende
  las filas. Lo que hace la función no cambia. FA, 2026-12-20 (modo
  cambio; se le avisa a DN, que lo escribió).
- ¿En qué base viven los medios y cuándo se siembran, ahora que hay dos
  (`../../propuestas/bases-por-producto.md`)? En la del ERP, y se siembran cuando
  el negocio entra al ERP, después de nacer en el registro. Son dos
  transacciones: si la segunda falla, volver a entrar la completa, y nadie entra
  a una tienda sin medios. Lo que se ofrece al registrarse vive en el registro.
  **Esto cambia un punto de lo que hace la función:** los medios nacen al entrar por
  primera vez, no al abrir el negocio, así que rige lo que Coddvisor traía de fábrica
  ese día. Reemplaza a «¿Cuándo nacen?», de arriba. FA, 2026-12-22 (modo cambio; lo
  escribió DN, que ya no está en el equipo).
