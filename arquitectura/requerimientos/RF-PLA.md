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
