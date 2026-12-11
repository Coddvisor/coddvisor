# La sincronización en la app

Autor: DR
Fecha: 2026-12-11
Cumple: RNF-SEG-01, RNF-DIS-03
Aprobó: DR, 2026-12-11

## Para qué

La tienda vende sin internet: en el mercado o en la galería, la señal va y
viene, y el local casi nunca tiene red propia. Para eso, el teléfono guarda una
copia de los datos de su negocio, trabaja con ella sin red y, cuando vuelve la
señal, sube lo que hizo y recibe lo nuevo. Si esa pieza pierde o duplica algo,
o le muestra a un negocio datos de otro, nada de lo que se construya encima
sirve.

Esta función arma esa pieza con lo que ya existe, el negocio y su local, para
probarla aislada antes de la ola 1. Es la tercera función de los cimientos de
la app (`../../propuestas/la-app-del-telefono.md`, pieza 6).

## Quién lo usa

- **Quien construye las pantallas de la ola 1:** lee los datos del negocio en
  el teléfono, sin esperar a la red, y deja lo que la persona hace para que
  suba solo.
- **La dueña de la tienda, más adelante:** abre la app sin señal y ve su
  negocio; cuando vuelve la señal, todo queda al día sin que ella haga nada.

## Lo que hace

Ejemplo: una tienda de ropa en una galería sin señal, con dos negocios de
prueba, A y B.

1. **Baja solo lo suyo.** El teléfono de una persona del negocio A recibe los
   datos del negocio A: hoy, el negocio y su local. Nunca recibe nada del
   negocio B, aunque los dos estén en el mismo servidor (RNF-SEG-01).
2. **Funciona sin red.** Con el teléfono en modo avión, la app abre y muestra
   el negocio y su local con lo último que bajó.
3. **Sube una sola vez, en orden.** Lo que se hizo sin red espera en el
   teléfono, en el orden en que se hizo. Cuando vuelve la señal, primero sube
   lo del teléfono y después recibe lo nuevo. Si algo sube dos veces, el
   servidor lo guarda una sola vez.
4. **Nada se traba.** Si el servidor rechaza algo, el teléfono lo deshace, lo
   dice en palabras y sigue subiendo lo demás.
5. **Su permiso se renueva solo.** El permiso para bajar datos dura poco, a lo
   más una hora, y el teléfono lo renueva sin que la persona lo note. Si
   vuelve la señal con el permiso vencido, primero lo renueva y después sube.
6. **Si se cae un servicio, se sigue trabajando.** Si el servidor o el
   servicio que reparte los datos no responde, la app sigue funcionando con su
   copia y no pierde nada (RNF-DIS-03).
7. **Mientras no exista entrar desde la app**, esta función se prueba con una
   sesión de prueba, que nunca llega a una tienda.

## Lo que cumple

- RNF-SEG-01: un negocio nunca ve datos de otro, tampoco en lo que baja a la
  app.
- RNF-DIS-03: si el servidor se cae, la app sigue sin conexión. Este
  requerimiento está propuesto: falta aprobarlo.

## Fuera de alcance

- Entrar en la app con Google o con correo: es su propia función, la
  siguiente.
- Subir una venta, un gasto o cualquier operación de la ola 1: llegan con su
  pantalla. Aquí, lo que sube es una operación que existe solo en las
  pruebas.
- La forma de lo que sube sin red, su versión y las reglas para aceptarlo,
  revisarlo o rechazarlo (HAB-03): es código del núcleo, con su propia función.
- Desconectar un aparato (RF-NEG-08).
- La caja de la computadora sin internet (T16).

## Terminado cuando

Con dos negocios de prueba, A y B, en un servidor de prueba armado por el mismo
camino que producción:

- el teléfono de A nunca recibe una fila de B;
- con el teléfono en modo avión, la app abre y muestra el negocio y su local;
- una operación hecha sin red sube una sola vez al volver la señal, aunque se
  intente subir dos veces;
- si la app se cierra a la fuerza en medio de una escritura, al abrirla no se
  perdió ni se duplicó nada;
- una operación rechazada se deshace en el teléfono, se dice en palabras y no
  frena las que siguen;
- al volver la señal con el permiso vencido, primero se renueva y después
  sube todo;
- con el servicio que reparte los datos apagado, la app sigue funcionando con
  su copia;
- todo pasa en un emulador de Android en GitHub, y una vez en un simulador de
  iPhone.

## Dudas

- [NECESITA ACLARACIÓN: ¿El servicio que reparte los datos corre en su nube de São Paulo o en un servidor propio? La decisión P6 lo deja a la prueba T2 y al acuerdo de protección de datos del proveedor.]
- [NECESITA ACLARACIÓN: ¿Qué forma tiene lo que sube sin red? Lo decide HAB-03, que se especifica aparte.]
- [NECESITA ACLARACIÓN: Al cerrar la sesión o desconectar el teléfono, ¿se borra lo que bajó? Lo decide la prueba «El aparato desconectado» de la propuesta.]
- [NECESITA ACLARACIÓN: ¿Un administrador aprueba los cimientos de la app como «Habilitadores de la ola 1» (decisión 1 de la propuesta)?]

## Aclaraciones
