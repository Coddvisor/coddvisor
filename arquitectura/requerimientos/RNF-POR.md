# RNF-POR Equipos

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RNF-POR-01 Dónde funciona la caja

Ola: 1

**La regla.** La caja funciona como app en Android 10 o superior y en iPhone, y
como web en computadora con Chrome o Edge. El aparato de referencia es un Galaxy
A16; está propuesto.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- En cada ola, las pruebas pasan en el aparato de referencia, en un iPhone y en
  una computadora.

## RNF-POR-02 La misma caja en la app y en la web

Ola: 1

**La regla.** La caja es la misma en la app y en la web: las mismas funciones,
reglas y permisos, y las dos venden sin internet. Solo cambia el aparato. En
celular y tablet se usa la app, con tiquetera Bluetooth y la cámara para
escanear. En computadora se usa la web en Chrome o Edge, con impresora y lector
USB. En el navegador del celular no hay caja: ahí se usa la app. Los cálculos
viven en el núcleo compartido, nunca en una pantalla.

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- La misma lista de casos (vender, cobrar, devolver, cerrar caja) pasa en la app
  y en la web.

## RNF-POR-03 Cada función en la web y en la app

Ola: 1

**La regla.** Desde la ola 1, cada función está en la web y en la app. Las dos
se construyen a la vez, con su propia gente, y ninguna espera a la otra.
Salen al público juntas: ninguna función se publica en una sin la otra.
(Cambio del 10-dic-2026, decisión de la fundadora: antes, cada función tenía
que estar en las dos, pero no se decía que se construyeran a la vez ni que
salieran juntas.)

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Un requerimiento se da por terminado (RNF-PRO-08) solo si sus pruebas pasan en
  las dos.
- Dado una función terminada en la app y no en la web, entonces no se publica
  en ninguna de las dos.
