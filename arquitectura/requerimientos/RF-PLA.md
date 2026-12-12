# RF-PLA Planes

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-PLA-01 El plan es un dato aparte

Ola: 0

**La regla.** El plan comercial es un dato aparte, que define derechos y
límites. Cambiar de régimen no cambia el plan.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un negocio que pasa de no tener RUC al Nuevo RUS, entonces su plan sigue
  igual.

## RF-PLA-02 Derechos del plan como datos

Ola: 0

**La regla.** Los derechos de cada plan son datos, por ejemplo cuántas cajas a
la vez o cuántos comprobantes al mes. Los precios de los planes también son
datos. El programa nunca pregunta por el nombre del plan.

**De fábrica.** Si una tienda pasa el cupo de cajas de su plan, el sistema la
deja abrir y avisa al dueño. Está propuesto, y el documento lo pone en el panel
de reglas (RF-REG-01).

**Casos que cubre su prueba:**

- Dado un plan de una caja a la vez, cuando se abre una segunda, entonces se
  deja abrir y se avisa al dueño el mismo día. No se cobra ni se corta nada por
  cuenta propia.
- Dado un cambio de precio de un plan, entonces se cambia el dato sin tocar el
  programa.

## RF-PLA-03 Elegir el plan al registrarse

Ola: 0

**La regla.** Al registrarse, el dueño elige a qué plan pertenece su
negocio y, dentro del plan, su situación tributaria (sin RUC, Nuevo RUS o con
RUC). Se ven todos los planes y todas las situaciones, pero solo se pueden
elegir los que ya están construidos; los demás salen deshabilitados, con
«Próximamente». Qué plan y qué situación están disponibles es un dato de cada
uno, que Coddvisor cambia sin tocar el programa: cuando uno está listo, se
habilita. El plan elegido define con qué medios de cobro (RF-CAJ-01) y qué
módulos (RF-REG-03) nace el negocio. Cambiar de situación tributaria después
no cambia el plan (RF-PLA-01). (Requerimiento nuevo del 11-dic-2026, a pedido
de DN.)

**De fábrica.** Solo el plan Básico, el gratuito, está disponible, y dentro
de él solo «sin RUC». Nuevo RUS y con RUC, y todos los planes que no son el
Básico, salen deshabilitados hasta que estén construidos.

**Casos que cubre su prueba:**

- Dado el registro, entonces el plan Básico se puede elegir y los demás
  planes salen deshabilitados, con «Próximamente».
- Dado el plan Básico, entonces «sin RUC» se puede elegir, y Nuevo RUS y con
  RUC salen deshabilitados.
- Dado un pedido que llega con un plan o una situación deshabilitados,
  entonces el negocio no se abre y la base lo impide.
- Dado que Coddvisor habilita Nuevo RUS en el Básico, entonces el siguiente
  registro lo puede elegir, sin tocar el programa.
- Dado un negocio sin RUC del Básico, cuando después cambia su régimen,
  entonces su plan sigue siendo el Básico.
