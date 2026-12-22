# Primeros pasos, meta de constancia y avisos

Autor: DR
Fecha: 2026-12-11
Cumple: RF-CST-04, RF-CST-05, RF-CST-06, RF-CST-08, RNF-CFG-01, RNF-USA-01
Aprobó: DR, 2026-12-11

## Para qué

Es la segunda parte de «La semana del negocio»
(`../2026-12-10-semana-del-negocio/especificacion.md`), que la aprobó DR el
11-dic-2026 y que la aclaración partió en dos. La primera parte cuenta los
días y las semanas. Esta ayuda a que el negocio arranque, a que el dueño se
ponga su propia meta de constancia, le avisa cuando falta cerrar la caja y
permite saber si todo esto ayuda o si fue solo la novedad.

El porqué y la evidencia están en
`../../reports/Gamificación para registrar ventas.md`:

- **Los primeros pasos** con el primero ya marcado se completan más.
- **Las metas que se pone uno mismo, con días de reserva**, se cumplen más que
  las estrictas.
- **Los recordatorios específicos** («todavía no cerró la caja») funcionaron
  en el Perú; los genéricos, no.

## Quién lo usa

- **El dueño**, que se pone su meta de constancia y decide qué avisos llegan
  a su negocio.
- **El encargado y el cajero**, que reciben el aviso de cierre de la caja que
  abrieron.
- **El negocio nuevo**, que ve sus primeros pasos.
- **Coddvisor**, que mide si la función ayuda.

Los avisos son solo de la app de Android e iPhone. Los primeros pasos y la
meta de constancia se ven también en la web. Es para todos los planes.

## Lo que hace

1. **Los primeros pasos** (RF-CST-04). Una lista corta, del negocio y no de
   cada persona, con «crear la cuenta» ya marcado. Siguen cargar el catálogo,
   la primera venta, la primera caja cerrada, el primer cierre que no pidió
   explicar su diferencia o que la explicó, las primeras 10 y 100 ventas y la
   primera semana cumplida. No hay más escalones, y un paso reconocido no se retira.
2. **La meta de constancia** (RF-CST-05). Opcional, junto a la meta del mes en
   soles: «cerrar la caja cada día que abro este mes, con 3 días de reserva»,
   sumando todas las sedes.
3. **El aviso suave** (RF-CST-06).
   - Suena solo si la caja sigue abierta 30 minutos después de la hora de
     cierre, y le llega a quien la abrió («Hoy todavía no cerró la caja de la
     sede Centro»).
   - El aviso de cierre suena como mucho una vez al día. Los de la semana y
     los primeros pasos comparten 2 por semana.
   - Cada tipo se apaga con un toque.
   - El permiso se pide después del primer cierre. Si se niega, se ofrece una
     sola vez más.
4. **Medir si ayuda** (RF-CST-08).
   - El 10 % de los negocios nuevos, al azar y sin cambiar de grupo, ve el
     resumen y el aviso de cierre, pero no la semana. La política de
     privacidad lo dice.
   - Se mira la semana 4 y también las semanas 8 a 12.
   - Un día con 10 ventas o más de menos de S/ 1 en el mismo minuto queda en
     las medidas de alerta y no cuenta para los hitos.

Todo lo que puede variar es un dato con su valor de fábrica (RNF-CFG-01):

- la lista de primeros pasos, por país y rubro;
- el margen y los topes de los avisos;
- el tamaño del grupo de comparación;
- los umbrales de alerta.

Los textos tratan de usted y nunca hablan de perder (RNF-USA-01).

## Lo que cumple

- RF-CST-04, RF-CST-05, RF-CST-06 y RF-CST-08, nuevos, en
  `../../requerimientos/RF-CST.md`. Entran a la ola 3 y los aprueba un
  administrador del repositorio.
- RNF-CFG-01: lo que varía es un dato.
- RNF-USA-01: trato de usted, en palabras del dueño.

Necesita la primera parte (el día completo y la semana: RF-CST-02 y
RF-CST-03). Lanzarla también espera la revisión legal de RF-CST-09.

## Fuera de alcance

- **Lo de la primera parte:** el resumen al cerrar, el día, la semana y quién
  ve qué.
- **Avisos por WhatsApp.** Tienen costo, plantillas y la misma frontera entre
  servicio y publicidad.
- **Las novedades de Coddvisor por aviso.** Van por otro canal, apagado de
  fábrica y con su propio permiso, en otra función.
- **Hitos de cantidad en escalera, premios por persona o con valor.**
- **Una meta de cantidad de ventas que se pone el dueño.**

## Terminado cuando

- Un negocio nuevo ve sus primeros pasos con el primero ya marcado, y cada
  paso se reconoce una sola vez aunque dos teléfonos lo suban a la vez.
- La meta de constancia cuenta los días de todas las sedes y dice cuántos
  días de reserva quedan.
- El aviso de cierre suena sin conexión solo cuando la caja sigue abierta,
  respeta sus topes y se cancela si la caja se cerró en otro equipo, en
  Android y en iPhone.
- Un negocio del grupo de comparación ve el resumen y no ve la semana.
- Cada caso de RF-CST-04, 05, 06 y 08 tiene su prueba, que corrió y pasó.

## Dudas

Ninguna: las resolvió la aclaración del 11-dic-2026, junto con la primera
parte.

## Aclaraciones

- ¿«El primer cierre que cuadra» se queda entre los primeros pasos? No: pasa
  a ser «el primer cierre con su diferencia en cero o explicada», para no
  premiar que se esconda una diferencia. (DR, 2026-12-11)
- ¿Un hito se retira si después se anulan ventas? No: lo reconocido se queda.
  (DR, 2026-12-11)
- ¿Qué deja un día en las medidas de alerta? 10 ventas o más de menos de S/ 1
  dentro del mismo minuto en una caja, como dato que cambia Coddvisor.
  (DR, 2026-12-11)
- ¿Cuál es el tope de avisos? El de cierre, uno por día; la semana y los
  primeros pasos comparten 2 por semana. (DR, 2026-12-11)
- ¿Cuánto margen después de la hora de cierre? 30 minutos. (DR, 2026-12-11)
- ¿Qué pasa si se niega el permiso? Todo sigue sin avisos y se ofrece una
  sola vez más; en iPhone se empieza con el permiso que entrega en silencio.
  (DR, 2026-12-11)
- ¿Hay grupo de comparación? Sí, el 10 % de los negocios nuevos, y la política
  de privacidad lo dice. (DR, 2026-12-11)
- ¿Cómo se cuenta la meta de constancia con dos sedes? Sumando los días de
  todas, y una sede nueva entra desde su alta. (DR, 2026-12-11)
- Cada aviso nombra su negocio y su sede, para quien trabaja en dos. Lo
  decidió la sesión. (DR, 2026-12-11)
- Al planear la primera parte, después de traer `main`: con la caja apagada
  (RF-CAJ-07, de fábrica desde el 10-dic-2026), los primeros pasos de la caja
  no aparecen, no hay aviso de cierre y el permiso para avisar se pide después
  de la primera venta. Lo decidió la sesión, siguiendo RF-CAJ-07 y la respuesta
  de DR sobre el día sin caja. (DR, 2026-12-11)
- Al planear: ¿cómo se sortea el grupo de comparación? Con una huella del
  negocio y una sal del experimento, guardada al empezar a vender: se puede
  repetir para auditarlo y no cambia si cambia el porcentaje. (DR, 2026-12-11)
- Al planear: ¿cuándo se reconocen las primeras 10 y 100 ventas? Al terminar
  el día de la sede, para que una ráfaga de ventas falsas no alcance a darlas.
  (DR, 2026-12-11)
- Al planear: ¿dónde viven los avisos y sus topes? En el teléfono: se
  programan ahí, sus topes se cuentan ahí y lo que suena no sube al servidor.
  (DR, 2026-12-11)
- Al planear: ¿qué dicen los avisos de la semana y de los primeros pasos? El
  de la semana suena el último día de atención, solo si con ese día se cumple;
  el de primeros pasos, si pasan 3 días sin avanzar, y nombra el paso
  siguiente. (DR, 2026-12-11)
- Al planear: «cargar el catálogo» son 5 productos, un dato. El paso del
  primer cierre cuenta un cierre que no pidió explicar su diferencia (dentro de
  la tolerancia) o que la explicó. (DR, 2026-12-11)
- Al planear: la meta de constancia sigue puesta mes tras mes hasta que el
  dueño la quite, y el grupo de comparación no la ve. Los negocios que ya
  existían al lanzar ven sus pasos con lo hecho marcado y no entran al sorteo.
  (DR, 2026-12-11)
- Al planear: una venta devuelta del todo no cuenta para los hitos; una
  devolución parcial no la saca. El permiso para avisar se pide en cada
  teléfono después del primer cierre de caja del negocio, así también lo
  recibe quien solo abre. Lo decidió la sesión. (DR, 2026-12-11)
- ¿En qué base viven los pasos y la medición, ahora que el ERP tiene la suya
  (`../../propuestas/bases-por-producto.md`)? En la del ERP, `coddvisor-gestion`. La
  lectura de la medición por el equipo de Coddvisor espera a que se decida cómo entra el
  equipo a esa base (paso 9); la medida se guarda mientras tanto. (FA, 2026-12-22, modo
  cambio; se le avisa a DR, que lo escribió)
- ¿Cuándo empieza un negocio, si ya no hay un evento que lo avise? La primera vez que
  alguien entra a él en el sistema: ahí se fija su lista, se marca «crear la cuenta» y se
  sortea. **Esto cambia un punto de lo que hace la función:** entra al sorteo el negocio
  que recibió el sistema desde que empezó la medición, aunque entre días después, y no el
  que ya lo tenía. Antes decía «los que empiezan a vender». RF-CST-08 cambia igual. La
  medición empieza al lanzar, cuando los reconocimientos ya se ven y el aviso de
  privacidad ya la anuncia. (FA, 2026-12-22, modo cambio; se le avisa a DR, que lo
  escribió)
