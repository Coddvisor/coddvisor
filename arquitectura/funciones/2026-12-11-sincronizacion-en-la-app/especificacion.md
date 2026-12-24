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
la app (`../../propuestas/la-app-del-telefono.md`, pieza 6), un «Habilitador de
la ola 1» (HAB-07 en `07-primer-alcance.md`) aprobado por DR el 11-dic-2026.

**Necesita antes** la forma de lo que sube sin red, su versión y las reglas
para aceptarlo, revisarlo o rechazarlo (HAB-03). HAB-03 es código del núcleo y
se especifica aparte, antes de planear esta función.

P6 y T2, en esta página, son una decisión y un tema de la investigación del
stack (`../../consultas/stack.json` y
`../../research_notes/investigacion-del-stack-indice.md`). HAB-03 y HAB-06 son
habilitadores de `07-primer-alcance.md`.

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
   teléfono, en el orden en que se hizo, sin depender del reloj del teléfono.
   Cuando vuelve la señal, primero sube lo del teléfono y después recibe lo
   nuevo. Si algo sube dos veces, el servidor lo guarda una sola vez. Si dos
   teléfonos suben a la vez, decide el servidor, y cada uno recibe lo que
   quedó.
4. **Nada se traba.** Si el servidor rechaza algo, el teléfono lo deshace, lo
   dice en palabras y sigue subiendo lo demás. Qué se acepta, qué se marca
   para revisar y qué se rechaza, también si la persona dejó de ser del
   negocio mientras estaba sin red, lo dicen las reglas de HAB-03.
5. **Su permiso se renueva solo.** El permiso para bajar datos dura poco, a lo
   más una hora, y el teléfono lo renueva sin que la persona lo note. Si
   vuelve la señal con el permiso vencido, primero lo renueva y después sube.
6. **Si se cae un servicio, se sigue trabajando.** Si el servidor o el
   servicio que reparte los datos no responde, la app sigue funcionando con su
   copia y no pierde nada (RNF-DIS-03).
7. **Un negocio por vez en el teléfono.** Quien está en dos negocios cambia de
   uno a otro así: primero sube todo lo pendiente del que deja, después borra
   su copia y baja la del otro. Sin red y con algo pendiente, la app no deja
   cambiar y lo dice en palabras.
8. **Lo guardado no se lee desde afuera.** La copia del teléfono va cifrada:
   sacada del teléfono, no se puede leer. Al cerrar la sesión, la app sube lo
   pendiente y borra su copia. Al saberse desconectado (RF-NEG-08), sube lo
   pendiente, que el servidor guarda en «Por resolver», y borra su copia.
9. **La hora del local, aunque el reloj del teléfono esté mal.** Cada vez que
   hay red, el teléfono aprende cuánto se aleja su reloj del del servidor, y
   usa esa diferencia para «Hoy» y «Ayer» y para la hora de lo que hace, también
   después, sin red. Antes de la primera vez con red no hay nada que mostrar,
   porque el negocio todavía no bajó.
10. **Mientras no exista entrar desde la app**, esta función se prueba con una
   sesión de prueba, que nunca llega a una tienda.

## Lo que cumple

- RNF-SEG-01: un negocio nunca ve datos de otro, tampoco en lo que baja a la
  app. Esta función lo prueba con la base y el servicio en Docker. Como dice
  `07-primer-alcance.md`, no cuenta como cumplido hasta correr en un proyecto
  real, que autoriza un administrador.
- RNF-DIS-03: si el servidor se cae, la app sigue sin conexión. Este
  requerimiento está propuesto: falta aprobarlo. Aquí se prueban dos de sus
  dependencias, el servidor y el servicio que reparte los datos; Google, el
  correo y la emisión quedan para sus funciones.

Avanza, sin cumplirlos, RF-NEG-08 (lo que hace la app al saberse
desconectada) y RNF-PRI-01 (los datos de las personas van aparte, también en
el teléfono). Sus pruebas no los nombran, porque el informe los contaría como
cumplidos.

## Fuera de alcance

- Entrar en la app con Google o con correo: es su propia función, la
  siguiente.
- Subir una venta, un gasto o cualquier operación de la ola 1: llegan con su
  pantalla. Aquí, lo que sube es una operación que existe solo en las
  pruebas.
- La forma de lo que sube sin red y sus reglas (HAB-03): es su propia
  función, antes que esta.
- La pantalla y el flujo para desconectar un aparato (RF-NEG-08). Aquí solo se
  cumple lo que hace la app al saberse desconectada.
- La caja de la computadora sin internet (T16).
- Un proyecto real en la nube: lo autoriza un administrador (HAB-06).

## Terminado cuando

Con dos negocios de prueba, A y B, y la base y el servicio que reparte los
datos corriendo en Docker, en GitHub, en cada solicitud que los toca:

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
- al cambiar del negocio A al B, en el teléfono no queda ninguna fila de A; y
  sin red, con algo pendiente, la app no deja cambiar;
- la copia sacada del teléfono no se puede leer;
- al cerrar la sesión, o al saberse desconectado, lo pendiente sube y la copia
  se borra;
- con el reloj del teléfono adelantado un día, después de una vez con red
  «Hoy» sigue siendo el día del local, también sin red;
- todo pasa en un emulador de Android en GitHub, y en un simulador de iPhone en
  una Mac del equipo («La app arranca», decisión 8).

## Dudas

Ninguna.

## Aclaraciones

- ¿Un administrador aprueba los cimientos de la app como «Habilitadores de la ola 1»? Sí: DR la aprueba como administrador del repositorio. DR, 2026-12-11.
- ¿El servicio que reparte los datos corre en su nube de São Paulo o en un servidor propio (P6)? Es del cómo: el plan empieza por la prueba T2 y por el acuerdo de protección de datos del proveedor. DR, 2026-12-11.
- ¿Qué forma tiene lo que sube sin red? La decide HAB-03, que se especifica aparte y antes de planear esta función. DR, 2026-12-11.
- ¿Qué pasa con lo guardado al cerrar la sesión o al desconectar el teléfono? La copia va cifrada; al cerrar la sesión o al saberse desconectado, sube lo pendiente y la borra. DR, 2026-12-11.
- ¿Qué pasa al cambiar de negocio en el mismo teléfono? Sube lo pendiente, borra la copia y baja la del otro; sin red y con algo pendiente, no deja cambiar. DR, 2026-12-11.
- ¿Dónde se prueba? En Docker, en GitHub. La prueba en un proyecto real queda para cuando un administrador lo autorice (HAB-06). DR, 2026-12-11.
- ¿Qué pasa si dos teléfonos suben a la vez? Decide el servidor, y cada teléfono recibe lo que quedó. DR, 2026-12-11.
- ¿Qué pasa si la persona dejó de ser del negocio mientras estaba sin red? Lo dicen las reglas de HAB-03. DR, 2026-12-11.
- Al planear «La app arranca»: ¿quién corrige un teléfono con el reloj mal? Esta función: aprende la diferencia con el reloj del servidor cada vez que hay red y la usa sin red. Antes estaba en «La app arranca», que no tiene la hora del servidor. DR, 2026-12-11.
- Al revisar las tareas de «La app arranca»: ¿qué usa el teléfono antes de la primera vez con red? Nada: el negocio todavía no bajó, así que no hay «Hoy» que mostrar. Se quitó «usa su propio reloj», que contradecía EX-19. DR, 2026-12-11.
