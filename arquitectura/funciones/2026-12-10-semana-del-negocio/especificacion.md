# La semana del negocio

Autor: DR
Fecha: 2026-12-10
Cumple: RF-CST-01, RF-CST-02, RF-CST-03, RF-CST-07, RF-CST-09, RNF-CFG-01, RNF-USA-01, RNF-POR-03
Aprobó: DR, 2026-12-11

## Para qué

Para que el dueño y su equipo sigan registrando todas sus ventas, día tras
día, después de que pasa la novedad. Coddvisor solo sirve si el registro está
completo: un día sin registrar deja la caja, el stock y la ganancia a medias.
La prueba de salida de la ola 3 lo mide así: «6 de cada 10 tiendas siguen
registrando 3 días o más por semana en su cuarta semana».

La idea viene de las apps que enganchan con rachas y premios, pero la
investigación (`../../reports/Gamificación para registrar ventas.md`) mostró
que copiarlas hace daño en un negocio. Una racha diaria se rompe por un
feriado, un día de enfermedad o un día sin señal, y quien la pierde registra
menos que si nunca la hubiera tenido. Por eso esta función cuenta **semanas
que perdonan**, no días seguidos. Y pone primero lo que mejor funcionó en
microempresas: que el registro le devuelva algo útil al dueño cada noche.

Es la primera de dos partes. La segunda, con los primeros pasos, la meta de
constancia, los avisos y la medición, está en
`../2026-12-11-primeros-pasos-y-avisos/especificacion.md`.

## Quién lo usa

- **El dueño**, que quiere saber si su negocio está registrando todo y cómo le
  fue. Decide qué días atiende cada sede, el umbral de la semana y qué ve su
  equipo.
- **El encargado y el cajero**, que abren y cierran la caja y ven el resumen
  al cerrar.
- **El vendedor**, que ve cómo va la semana de su sede, sin nombres.
- **El contador**, que ve qué días de cada sede están completos.

Se usa en la app de Android e iPhone, desarrollada al mismo tiempo para los
dos, y en la web (RNF-POR-03). Es para todos los planes: no es un derecho del
plan.

## Lo que hace

1. **El resumen al cerrar la caja** (RF-CST-01). Al cerrar, la persona ve lo
   cobrado frente al mismo día de la semana pasada, lo que falta para su meta
   del mes, lo que se está acabando, cuántas ventas registró y cómo va la
   semana. Una tienda de ropa que cierra el martes ve: «Cobró S/ 1,284.50, sube
   12 % frente al martes pasado. Hoy registró 23 ventas, 4 más que el martes
   pasado. Le faltan S/ 271.00 para su meta. Se están acabando las casacas
   negras talla M. Esta semana: 2 de 6». Cada rol ve lo que ya ve según
   RF-NEG-05: el vendedor, sin la meta salvo que el dueño lo permita. Un
   negocio que no lleva la caja (RF-CAJ-07, apagada de fábrica) ve lo mismo
   en el resumen del día (RF-REP-07).
2. **Qué hace que un día cuente** (RF-CST-02). Un día cuenta cuando cada caja
   que se abrió se cerró, y una diferencia fuera de la tolerancia tiene su
   explicación. Cuadrar no hace falta, para que nadie esconda una diferencia
   por no perder el día; cuadrar es una marca aparte que ve el dueño.
   - Una tienda que cierra a la 1:00 no parte su día en dos.
   - Una caja olvidada abierta hasta el día siguiente no le hace perder ese
     día si vendió y la cerró.
   - El encargado puede cerrar la caja de un cajero que se fue.
   - Un cierre hecho sin señal que sube al día siguiente repara su día solo,
     si la hora del teléfono es creíble.
   - Un negocio que no lleva la caja no abre ni cierra: su día cuenta si
     registró al menos una venta.
3. **La semana del negocio** (RF-CST-03). «4 de 6 esta semana», por sede.
   - La semana se cumple con un día de reserva.
   - Los feriados del país y de la región, y los días cerrados, no cuentan ni
     restan.
   - Un domingo de campaña suma.
   - Cada lunes se empieza de cero.
   - El dueño ve cada sede y la proporción de todas.
   - Se ven el calendario del mes y el total de semanas cumplidas, que solo
     crece. No hay contador de semanas seguidas ni palabras de pérdida.
4. **Quién ve qué, y cómo se apaga** (RF-CST-07). La constancia es de cada
   sede y del negocio. El detalle por persona viene apagado. Nunca hay puestos
   entre vendedores, puntos, premios con valor ni sorteos. Todo se apaga sin
   borrar nada.
5. **La revisión legal antes de lanzar** (RF-CST-09). Un abogado revisa que el
   reconocimiento sin valor no es una promoción, que los avisos son del
   servicio y qué se puede medir de los trabajadores. Sin su constancia, no se
   lanza.

Todo lo que puede variar es un dato con su valor de fábrica (RNF-CFG-01): los
días de atención, los feriados del país y de la región con su vigencia, el
umbral de la semana, el mínimo de días para evaluarla, la ventana de
reparación y la hora de la sede. Las reglas nuevas del dueño están en el panel
de reglas (RF-REG-01). Los textos tratan de usted y hablan como el dueño de un
negocio (RNF-USA-01).

## Lo que cumple

- RF-CST-01, RF-CST-02, RF-CST-03, RF-CST-07 y RF-CST-09, nuevos, en
  `../../requerimientos/RF-CST.md`. Entran a la ola 3, que todavía no se abre,
  y los aprueba un administrador del repositorio.
- RNF-CFG-01: lo que varía es un dato.
- RNF-USA-01: trato de usted, en palabras del dueño.
- RNF-POR-03: la función se ve en la web y en la app.

Cambia dos requerimientos que ya existen, con su nota de cambio:

- **RF-REG-01** suma las reglas de la constancia a la tabla del panel.
- **RF-NEG-05** suma la fila de quién ve la semana del negocio.

Usa, sin cambiarlos:

- RF-REP-04, el día en una cifra;
- RF-REP-05, la meta del mes;
- RF-CAJ-04, el cierre y su tolerancia;
- RF-CAT-11, lo que se acaba;
- RF-VEN-09, la venta sin conexión.

## Fuera de alcance

- **Lo de la segunda parte:** los primeros pasos, la meta de constancia, los
  avisos y el grupo de comparación (RF-CST-04, 05, 06 y 08).
- **Premios con valor**: meses gratis, descuentos, sorteos, puntos canjeables
  o crédito por historial de registro. Antes de pensarlos hace falta un
  abogado (el informe lista siete puntos) y defensas contra el fraude.
- **Puestos o comparaciones entre vendedores**, y la constancia por persona
  encendida de fábrica.
- **Comparar con negocios parecidos.** Pide escala y una revisión legal de los
  datos agregados.
- **El widget en la pantalla de inicio del teléfono.** La herramienta de Expo
  para widgets todavía no es estable.
- **Contar las ventas cobradas por billetera** contra los avisos de pago. El
  cierre que cuadra comprueba el efectivo, no que todas las ventas por Yape o
  Plin se hayan registrado.
- **Cambiar la prueba de salida de la ola 3.** Se propone en su propia
  solicitud: que «registrando» sea un día completo y que se miren también las
  semanas 8 a 12.
- **Contratar al abogado.** Lo decide un administrador del repositorio.

## Terminado cuando

- Al cerrar la caja en la app, en Android y en iPhone, aparece el resumen del
  día, y con los reconocimientos apagados sigue apareciendo. Sin caja, la
  semana se ve en el resumen del día.
- Una semana con un feriado, un día cerrado declarado al día siguiente, una
  caja olvidada abierta hasta el día siguiente y un cierre que subió tarde se
  cuenta como dicen RF-CST-02 y RF-CST-03, igual en la app y en la web.
- El vendedor y el contador ven la semana de su sede sin ningún nombre.
- Ningún texto de la función dice «racha», «perder», «puntos» ni «nivel».
- Cada caso de RF-CST-01, 02, 03 y 07 tiene su prueba, que corrió y pasó.
- RF-CST-09 tiene su constancia antes de lanzar la función a las tiendas.

## Dudas

Ninguna: las resolvió la aclaración del 11-dic-2026.

## Aclaraciones

- ¿En qué ola entra? En la ola 3, porque su prueba de salida mide la
  constancia y las altas de 5 en 5 permiten comparar. (DR, 2026-12-11)
- ¿Una función o dos planes? Dos: esta, con el resumen, el día, la semana,
  quién ve qué y la revisión legal; y
  `2026-12-11-primeros-pasos-y-avisos`, con los primeros pasos, la meta de
  constancia, los avisos y la medición. (DR, 2026-12-11)
- ¿Es para todos los planes? Sí, no es un derecho del plan. (DR, 2026-12-11)
- ¿Qué pasa con una caja que queda abierta de un día para otro? El día de su
  apertura cuenta al cerrarse, y el día siguiente cuenta si tuvo ventas en
  esa caja y se cerró ese día. El encargado puede cerrar la caja de otra
  persona de su sede, contando el efectivo. (DR, 2026-12-11)
- Con dos cajas y una sin cerrar, ¿qué pasa? El día no cuenta hasta que se
  cierra la segunda; el encargado puede cerrarla. (DR, 2026-12-11)
- ¿Un día que la sede no atiende, pero en que abrió la caja, cuenta? Suma
  como día completo y sirve de reserva. (DR, 2026-12-11)
- ¿Cómo se cuenta con dos sedes? Por sede; el dueño ve cada sede y la
  proporción de todas. (DR, 2026-12-11)
- ¿Cuál es el umbral de fábrica? Un día menos que los que atiende la sede,
  nunca menos de 1. (DR, 2026-12-11)
- ¿Cómo se cuenta un negocio nuevo o una semana corta? Solo los días desde el
  alta, y una semana con menos de 3 días de atención (un dato) no se cumple ni
  se falla. (DR, 2026-12-11)
- ¿Se puede declarar cerrado un día en que ya se abrió la caja? No.
  (DR, 2026-12-11)
- ¿Qué ve el contador? La semana y el calendario de cada sede, sin detalle por
  persona. (DR, 2026-12-11)
- ¿Cómo se cuentan un cambio de la hora de la sede y los feriados regionales?
  El cambio de hora rige desde el día siguiente y no vuelve a contar lo
  pasado; los feriados regionales son un dato de cada sede. (DR, 2026-12-11)
- ¿Qué significa «registrando» en la prueba de salida de la ola 3? Se propone,
  en otra solicitud, que sea un día completo y que se miren también las
  semanas 8 a 12. (DR, 2026-12-11)
- ¿La revisión del abogado frena el lanzamiento? Sí: RF-CST-09 pide su
  constancia. (DR, 2026-12-11)
- ¿Las reglas nuevas van en la tabla de RF-REG-01? Sí, en esta solicitud,
  porque RF-REG-01 pide que todas las reglas de la tienda estén en un solo
  panel. Lo decidió la sesión siguiendo esa regla. (DR, 2026-12-11)
- La hora del teléfono es creíble si no es posterior a cuando el cierre llegó
  al servidor. Un cierre que sube dos veces cuenta una vez. Cada rol ve en el
  resumen lo que ya ve según RF-NEG-05. Lo decidió la sesión: lo responden el
  informe, RNF-DIS-02 y RF-NEG-05. (DR, 2026-12-11)
- Al planear: una tienda que vende a las 0:30 y cierra a la 1:00, ¿cuenta dos
  días? No. Lo vendido antes de la hora de corte de la sede (de fábrica, las
  5:00, en el panel de reglas) es de la jornada anterior. (DR, 2026-12-11)
- Al planear: ¿desde cuándo corren las 72 horas de reparación, y se perdona un
  reloj adelantado? Desde el fin del día de la jornada, y se acepta un reloj
  adelantado hasta 5 minutos, un dato que cambia Coddvisor. (DR, 2026-12-11)
- Al planear: encendido, ¿qué muestra el detalle por persona? Los días en que
  cada persona abrió y cerró una caja y sus cierres con diferencia explicada,
  nunca sus ventas ni un orden entre personas. (DR, 2026-12-11)
- Al planear: el alta de una sede es el día en que abrió su primera caja;
  declarar un día cerrado pide conexión, y la marca se retira en el mismo
  plazo. Lo decidió la sesión: son reversibles y no cambian lo que el dueño
  ve. (DR, 2026-12-11)
- Al planear, después de traer `main`: desde el 10-dic-2026 la caja viene
  apagada de fábrica (RF-CAJ-07). ¿Qué hace que cuente el día de un negocio
  sin caja? Que registró al menos una venta ese día; con caja, sigue la regla
  del cierre, y si la caja se prende o se apaga a mitad del día, vale
  cualquiera de las dos. El resumen se ve en el resumen del día (RF-REP-07).
  (DR, 2026-12-11)
- ¿En qué base viven el día, la semana y los feriados, ahora que el ERP tiene la suya
  (`../../propuestas/bases-por-producto.md`)? En la del ERP, `coddvisor-gestion`, junto a
  la caja y las ventas, y ninguna operación cruza a la otra. La hora de cada sede vive en
  el registro, con la sede: desde dónde la cambia el dueño lo dice la especificación de
  la ficha (paso 9), y esa fila del panel espera a eso (T33). En el detalle por persona,
  a quien ya no está y no tiene nombre se le dice «Alguien que ya no trabaja aquí». Lo
  demás de la función no cambia.
  (FA, 2026-12-22, modo cambio; se le avisa a DR, que lo escribió)
