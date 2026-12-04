# RNF-CFG Lo que varía es un dato

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RNF-CFG-01 Lo que varía es un dato

Ola: 0

**La regla.** Lo que puede variar por tienda, país, rubro, plan, fecha o marca
es un dato, nunca una línea de código.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- La verificación busca valores fijos en el código y frena el cambio que tenga
  uno.

## RNF-CFG-02 Cada valor con su fecha de vigencia

Ola: 0

**La regla.** Todo valor legal y toda regla de tienda lleva su fecha de
vigencia, y lo calculado con el valor anterior no cambia. Ningún valor legal se
carga sin la firma de un contador.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Prueba con dos fechas, una a cada lado del cambio: cada operación usa el valor
  de su fecha, y lo anterior no cambia.
