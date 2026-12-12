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
viven en el núcleo compartido, nunca en una pantalla. Mientras la app no
existe, en la ola 1, las demás pantallas de la web, como Gastos y compras, se
usan también en el navegador del celular, a 375 px; la caja no. (Cambio del
11-dic-2026, a pedido de FE, y lo confirma el administrador que une la solicitud del plan de Gastos y compras: antes, el navegador
del celular no tenía ninguna pantalla del sistema.)

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- La misma lista de casos (vender, cobrar, devolver, cerrar caja) pasa en la app
  y en la web.
- Dado la ola 1 sin app todavía, cuando la dueña abre Gastos y compras en el
  navegador de su celular, a 375 px, entonces registra un gasto con el menú en
  la barra de abajo; y si abre la caja, se le dice que la caja se usa en la
  app.

## RNF-POR-03 Cada función en la web y en la app

Ola: 1 y 6

**La regla.** Cada función está en la web y en la app. En la ola 1, la web va
primero: cada función sale al público en la web, en app.coddvisor.com, apenas
está lista, y llega a la app después, con las mismas reglas y permisos
(RNF-POR-02). Desde la ola 6, las dos se construyen a la vez, ninguna espera a
la otra y salen juntas: ninguna función se publica en una sin la otra.
Cada función de la ola 1 llega a la app cuando la app tiene sus cimientos
(`../funciones/2026-12-11-la-app-arranca/`), en el orden en que salieron en la
web. (Cambio del 11-dic-2026, a pedido de FE, y lo confirma el administrador que une la solicitud del plan de Gastos y compras: antes, también en la ola 1 las dos se construían a la vez y
salían juntas.)
(Cambio del 10-dic-2026, decisión de la fundadora: antes, cada función tenía
que estar en las dos, pero no se decía que se construyeran a la vez ni que
salieran juntas.)

**De fábrica.** Nada: no es una regla de la tienda.

**Casos que cubre su prueba:**

- Desde la ola 6, un requerimiento se da por terminado (RNF-PRO-08) solo si sus
  pruebas pasan en las dos. En la ola 1, se da por terminado en la web cuando
  pasan en la web, y en la app cuando pasan en la app.
- Dado una función de la ola 1 terminada en la web y no en la app, entonces se
  publica en la web, y la app la suma cuando la tenga.
- Dado una función de la ola 6 terminada en la app y no en la web, entonces no
  se publica en ninguna de las dos.
