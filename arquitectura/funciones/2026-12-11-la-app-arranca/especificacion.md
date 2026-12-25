# La app arranca

Autor: DR
Fecha: 2026-12-11
Cumple: EX-19, PL-04, FR-01, EX-08, RNF-PRO-08
Aprobó: DR, 2026-12-23

## Para qué

La app del teléfono no existe. Antes de construir la primera pantalla de la
ola 1 hace falta que la app abra en Android y en iPhone, que sus pruebas corran
solas en cada solicitud y que un importe o una fecha salgan iguales en el
teléfono y en la computadora. Si eso falla después, cuando ya hay pantallas,
cada arreglo cuesta en todas.

Es la primera de las tres funciones de los cimientos de la app
(`../../propuestas/la-app-del-telefono.md`, piezas 1, 4 y 5). Las otras dos son
`2026-12-11-tema-y-componentes-de-la-app` y
`2026-12-11-sincronizacion-en-la-app`. Las tres son «Habilitadores de la ola
1» (HAB-07 en `07-primer-alcance.md`): se construyen con la ola 0 abierta (decisión 1 de la propuesta, aprobada
por DR el 11-dic-2026).

## Quién lo usa

- **Quien construye la app:** abre la app en un teléfono o en un emulador, ve
  la pantalla de muestra y escribe pruebas que corren solas.
- **Quien revisa una solicitud:** ve en el informe por ola qué pruebas de la
  app corrieron y pasaron, igual que hoy las de la web.
- **La dueña de la tienda, más adelante:** cuando la app venda, «S/ 1,234.50»
  y «11/12/2026» le salen iguales en su celular y en la computadora del local.

## Lo que hace

Ejemplo: una persona del equipo cambia algo de la app y abre su solicitud.

1. **La app abre.** En un Android 10 o superior y en un iPhone se abre una
   pantalla de muestra. Existe en toda versión de la app que no va a una
   tienda de aplicaciones, y nunca llega a una dueña. Muestra un importe, uno
   de millones, una fecha, «Hoy», «Ayer» y un dato que falta, para que
   cualquiera vea los formatos de un vistazo. Sus textos salen del catálogo,
   con un espacio propio de la app (EX-19).
2. **Los formatos son uno solo.** El importe y la fecha salen de un solo
   lugar, compartido por la web y la app. Ese lugar no es el paquete de ningún
   país: lee el país como un dato (FR-01).
   - Los decimales los dice la moneda, nunca el código (PL-04).
   - Al mostrar, un importe de cuatro decimales se redondea desde la mitad,
     lejos del cero: S/ 1.0050 se ve S/ 1.01, S/ 1.0049 se ve S/ 1.00 y
     -S/ 1.0050 se ve -S/ 1.01, con el guion que la web usa hoy. Un negativo
     que redondea a cero se ve S/ 0.00, sin signo. El modo de redondeo es un
     dato del país. Lo guardado no cambia.
   - Mostrar redondea; cobrar no. Un importe que se cobra o se guarda sigue
     siendo exacto, y lo que no se puede decir exacto sigue siendo un error con
     nombre (RNF-INT-03). Que las filas de una tabla sumen el total que se ve lo
     hace la tabla, en `2026-12-11-tema-y-componentes-de-la-app`.
   - «Hoy» y «Ayer» se cuentan con el día del local, en su zona horaria. Un
     teléfono con otra zona horaria no los cambia. Corregir un teléfono con el
     reloj mal es de `2026-12-11-sincronizacion-en-la-app`, porque necesita la
     hora del servidor.
   - Un dato que falta se ve «—» (EX-19).
   - Hoy el formateador es de Talento y la app no lo puede usar. Pasa a ser
     de todos, y Talento sigue viéndose igual.
3. **Nada queda fijo en el Perú.** Los mismos formatos se prueban con Chile,
   que vive solo en las pruebas y nunca llega al producto. Su peso no lleva
   decimales, escribe los miles con punto y su hora cambia en el año.
4. **Lo del teléfono queda en su lugar.** Solo la app y los componentes del
   teléfono usan lo que es propio del teléfono, como pide la skill
   `sistema-de-diseno`. Si una pantalla lo usa directo, la revisión automática
   la rechaza, y un caso de control demuestra que la regla atrapa el error.
5. **Las pruebas corren solas.** Las pruebas de la app corren en cada
   solicitud que cambia la app o algo de lo que la app depende, como los
   textos, el tema o el núcleo.
   - Los flujos en el teléfono corren en GitHub, en un emulador de Android.
   - En un simulador de iPhone corren en una Mac del equipo. Los corre quien
     cambia la app, su versión de Expo o la forma de correr sus flujos, y quien
     cierra una ola. Su solicitud dice cómo salieron. En GitHub corren
     únicamente si alguien aprieta el botón.
   - Sus resultados llegan al informe por ola como los de la web.
   - Una solicitud que no cambia nada de eso no espera por ellas.
6. **Nadie más tiene que instalar nada.** Quien trabaja solo en la web o en
   Talento sigue trabajando sin instalar lo que pide la app.
7. **Las versiones nuevas no rompen la app.** La app se arma con piezas que
   se publican juntas y se piden unas a otras en una versión exacta.
   - Lo que llega solo son versiones de la línea en uso: sus arreglos y sus
     mejoras menores. Llegan todas en una misma solicitud y pasan por las
     mismas pruebas.
   - Pasar a una línea nueva de esas piezas lo decide una persona: no llega
     sola.
   - Una solicitud que deja una pieza en una versión que las demás no piden,
     o en otra línea, sale en rojo y dice cuál.

## Lo que cumple

- EX-19: los números y las fechas no se arman a mano; «Hoy», «Ayer» y la raya
  de lo que falta, iguales en la web y en la app, y los textos desde el
  catálogo.
- PL-04: los decimales de una moneda son un dato.
- FR-01: ni la app ni el formateador importan el paquete de un país por su
  nombre.
- EX-08: una sola forma de cada cosa. Las pantallas de la app no arman
  controles sueltos: los toman del catálogo de componentes.
- RNF-PRO-08: un requerimiento está terminado cuando sus pruebas pasan; el
  informe por ola ve también las pruebas de la app.

No cumple todavía ningún requerimiento de la ola 1: deja todo listo para que
cada uno se pruebe en la app (RNF-POR-03).

## Fuera de alcance

- Las pantallas de la ola 1. Esperan a que se abra la ola 1.
- El tema, los colores y los componentes: son de
  `2026-12-11-tema-y-componentes-de-la-app`. La pantalla de muestra usa lo
  mínimo para verse.
- La sincronización y vender sin internet: son de
  `2026-12-11-sincronizacion-en-la-app`.
- Entrar en la app con Google o con correo. Es su propia función, después de
  la sincronización.
- Medir la velocidad en el aparato de referencia (EX-20): llega cuando se
  compre (decisión 4 de la propuesta).
- Publicar en las tiendas de aplicaciones.
- Cualquier dato de Chile en el producto.

## Terminado cuando

- La pantalla de muestra abre en un emulador de Android y en un simulador de
  iPhone.
- Un flujo en el teléfono ve, en la zona de Lima: «S/ 1,234.50», «S/
  1,234,567.89», «11/12/2026», «Hoy», «Ayer» al cruzar la medianoche y «—» en
  el dato que falta. Corre en Android en cada solicitud que cambia la app o lo
  que la app usa, y en iPhone, en una Mac del equipo.
- Con el teléfono en otra zona horaria, «Hoy» sigue siendo el día de Lima.
- S/ 1.0050 se ve S/ 1.01, S/ 1.0049 se ve S/ 1.00, -S/ 1.0050 se ve -S/ 1.01
  y -S/ 0.0049 se ve S/ 0.00, igual en la app y en la web.
- Chile pasa las mismas pruebas sin cambiar ninguna línea de código: su peso
  se ve sin decimales, con los miles con punto; un importe en dólares se ve
  con coma decimal; un negativo se ve como lo escribe Chile; y «Hoy» se cuenta
  en su zona.
- La revisión automática rechaza el caso de control: una pantalla que usa
  directo lo propio del teléfono.
- El informe por ola de `pnpm verificar` muestra los resultados de las pruebas
  de la app, también en GitHub.
- Talento pasa todas sus pruebas y se ve igual que antes.
- Una solicitud que no cambia la app, lo que la app usa ni la forma de correr
  sus flujos no los corre.
- Una orden corre las tres corridas en un simulador de iPhone de una Mac, sin
  cambiarle la hora ni pedir su clave. En GitHub, el iPhone no arranca solo.
- Una solicitud que deja una pieza de la app en una versión que las demás no
  piden, o en otra línea, sale en rojo y dice cuál.
- Las versiones nuevas de esas piezas que llegan solas son de la línea en uso,
  y llegan en una sola solicitud.

## Dudas

Ninguna.

## Aclaraciones

- ¿Un administrador aprueba los cimientos de la app como «Habilitadores de la ola 1» (decisión 1 de la propuesta)? Sí: DR la aprueba como administrador del repositorio. DR, 2026-12-11.
- ¿Cuál es el segundo país de prueba? Chile, solo en las pruebas: su peso no lleva decimales, escribe los miles con punto y su hora cambia en el año. DR, 2026-12-11.
- ¿Dónde corren los flujos en un simulador de iPhone? En GitHub, en macOS, cuando alguien lo pide y antes de cerrar cada ola. DR, 2026-12-11. (Cambiada el 22-dic-2026: también en la solicitud que cambia la carpeta de la app, sus versiones o la forma de correr sus flujos. Cambiada otra vez el 23-dic-2026: en una Mac del equipo; lo dice la última aclaración.)
- ¿Cómo se redondea al mostrar un importe de cuatro decimales? Desde la mitad hacia arriba (S/ 1.0050 se ve S/ 1.01), con el modo como dato de la moneda o del país; lo guardado no cambia. DR, 2026-12-11. (Cambiada al planear: desde la mitad, lejos del cero, y el modo es un dato del país.)
- ¿«Solo en la versión de desarrollo» incluye lo que prueba GitHub? Sí: la pantalla de muestra existe en toda versión que no va a una tienda de aplicaciones. DR, 2026-12-11.
- ¿Qué cuenta como «tocar la app» para correr sus flujos? La app y todo lo que usa: textos, tema, componentes y núcleo. DR, 2026-12-11. (Cambiada el 22-dic-2026: eso vale para Android. En el iPhone, desde el 23-dic-2026, los corre a mano quien cambia la app; lo dice la última aclaración.)
- ¿FR-01 es la regla de no usar lo propio del teléfono fuera de su lugar? No: FR-01 dice qué capa usa a cuál, y por ella la app no importa el paquete de un país por su nombre. Lo del teléfono lo pide la skill `sistema-de-diseno`. DR, 2026-12-11.
- ¿«Hoy» cambia si el teléfono tiene otra zona o el reloj mal? No: se cuenta con el día del local (EX-19). DR, 2026-12-11. (Cambiada al planear: aquí se cumple lo de la zona; el reloj mal es de la sincronización.)
- Al planear: ¿cómo se ve un importe negativo, como -S/ 1.0050? -S/ 1.01: se redondea desde la mitad, lejos del cero, igual que el positivo y como la web muestra hoy. DR, 2026-12-11.
- Al planear: ¿esta función corrige un teléfono con el reloj mal? No: sin red el teléfono solo tiene su reloj. Aquí se cumple lo de la zona horaria, y la hora llega como un dato; corregir el reloj con la hora del servidor pasa a `2026-12-11-sincronizacion-en-la-app`. DR, 2026-12-11.
- Al dividir en tareas: ¿qué regla cumple la revisión que rechaza una pantalla que usa directo lo propio del teléfono? EX-08, una sola forma de cada cosa. Se suma a «Cumple». DR, 2026-12-11.
- Al planear: ¿dónde vive el formateador y de dónde saca el país? En `paquetes/textos`, con el formato de cada país como dato, juntado sin nombrar ningún país (plan, decisión 2). DR, 2026-12-11.
- Al revisar las tareas: ¿con qué signo se ve un negativo, y qué pasa con uno que redondea a cero? Con el guion que la web usa hoy (-S/ 1.01), y -S/ 0.0049 se ve S/ 0.00, sin signo. DR, 2026-12-11.
- Al revisar las tareas: ¿qué ve la dueña cuando las filas redondeadas no suman el total? Las filas se muestran repartidas para que sumen el total que se ve; lo hace la tabla, en `2026-12-11-tema-y-componentes-de-la-app`. Cobrar sigue exigiendo el importe exacto. DR, 2026-12-11.
- Al revisar las tareas: ¿quién asegura que los flujos corrieron en iPhone antes de cerrar una ola? Corren en la solicitud que cierra la ola, y quien aprueba ese cierre revisa que pasaron. DR, 2026-12-11. (Cambiada el 23-dic-2026: los corre en su Mac quien cierra la ola, y su solicitud lo dice.)
- Al revisar las tareas: ¿qué cumplen las tareas del taller (el reporter, el conversor, el informe y los trabajos de GitHub)? RNF-PRO-08, el informe por ola. Se suma a «Cumple». DR, 2026-12-11.
- Al terminar S3: ¿quién arranca los flujos en el simulador de iPhone? Hasta
  hoy, una persona, a mano, o la solicitud que cierra una ola. Una sesión no
  lanza flujos de GitHub, y por eso T14 y T31 seguían sin marcar. Desde hoy
  arrancan solos también en la solicitud que cambia la carpeta de la app, sus
  versiones, el propio flujo o el programa que corre los flujos en el aparato,
  sin ser una revisión obligatoria (plan, decisión 8; tareas T32 y T33). Las
  versiones se sumaron al revisar: la app las pide al catálogo, y Expo 59
  había entrado ese día sin pasar por un iPhone. Otro paquete que la app usa
  no los arranca: sigue para el cierre de la ola. T14 y T31 pedían lanzarlos a
  mano en las ramas de S1 y de S3, que ya se unieron: su «Hecho cuando» pasa a
  decir lo que hoy se puede comprobar. T14 queda marcada: su flujo y su prueba
  entraron con la solicitud 439, y el 15-dic-2026 corrió en GitHub, en la
  solicitud 464, y dijo «No hay app que probar» (corrida 49634691984). DR,
  2026-12-22 (modo cambio).
- Al volver a Expo 58: ¿cómo llegan las versiones nuevas de Expo? El
  22-dic-2026 las actualizaciones automáticas trajeron la 59, que Expo aún
  publicaba como línea de prueba, repartida en tres solicitudes (627, 629 y
  636). Cada una pasó sus revisiones, y `main` quedó con medio Expo en la 59 y
  medio en la 58. La solicitud 684 lo devolvió a la 58. Pasó por dos cosas. La
  versión más nueva de la 58 no había cumplido la espera de siete días, y
  entonces se ofreció la más alta que sí la había cumplido, que era de la 59.
  Y el grupo que debía traer todo Expo junto dejó fuera once paquetes. Desde
  hoy llegan solas solo las versiones de la línea en uso, en una sola
  solicitud; una línea nueva se sube a mano, entera; y una prueba frena la
  subida a medias (plan, decisión 13; tareas T34 a T39). Se suma el punto 7 de
  «Lo que hace», con sus dos líneas en «Terminado cuando». DR, 2026-12-23
  (modo cambio).
- Al probar T31: ¿hace falta que los flujos corran en el iPhone de GitHub? No:
  basta con una Mac del equipo. Desde el 22-dic-2026 arrancaban solos, y GitHub
  muchas veces no tuvo una máquina: de cuatro intentos en la solicitud 664,
  tres se cortaron en la cola. Desde hoy GitHub no los arranca solo. Las tres
  corridas se hacen en un simulador de una Mac, y la zona se le pone solo a él
  (plan, decisión 8; tareas T31, T40 y T41). Se pierde que una máquina lo haga
  sin que nadie se acuerde: lo cubre quien aprueba, que mira «Cómo se
  comprobó». DR, 2026-12-23 (modo cambio).
