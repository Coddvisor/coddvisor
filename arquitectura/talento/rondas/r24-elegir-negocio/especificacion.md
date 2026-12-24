# R24 Elegir en qué negocio entrar

Autor: FE
Fecha: 2026-12-17
Cumple: RF-TAL-02, RF-TAL-18, RNF-SEG-01, EX-04, EX-10, EX-12, EX-18
Aprobó: FA, 2026-12-22

## Para qué

Quien trabaja en dos o más negocios entra hoy a Talento y no ve ninguno: la
cuenta le ofrece registrar otro, como si no tuviera. Con un solo negocio ya
entra directo (solicitud #538). Falta que quien tiene más de uno elija.

Ejemplo: Ana es dueña de una panadería y encargada de la boutique de una
amiga. Quiere publicar un aviso para su panadería. Hoy Talento no le muestra
ni la panadería ni la boutique, y puede terminar registrando su panadería
otra vez.

Las preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: cada quien ve su negocio y solo el suyo |
| 2. Cuánto gana | No aplica |
| 3. Costo en Básico | Ninguno |
| 4. Sin que nadie explique | Sí: una lista con el nombre de cada negocio y el rol |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | Igual: un toque para elegir |
| 7. Qué mide | Nada nuevo |
| 8. Qué ve otro negocio | Nada |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno |
| 11. Bonito y rápido | La lista no suma espera a quien tiene un solo negocio ni a quien busca trabajo |
| 12. Asusta o promete | No |

## Quién lo usa

- **Quien trabaja en dos o más negocios:** la dueña de dos, o quien es dueña
  de uno y encargada o vendedora en otro.
- **Quien trabaja en uno solo:** no nota ningún cambio.
- **Quien busca trabajo:** no nota ningún cambio, aunque además trabaje en dos
  negocios.

## Lo que hace

1. **Al ir a lo de su negocio, elige.** Si trabaja en dos o más y todavía no
   eligió, antes de mostrar Mis avisos, publicar, los postulantes, Mi negocio
   o el equipo, Talento le muestra la lista: el nombre de cada negocio y su
   rol en él. El último que usó sale primero. Toca uno y llega a la pantalla
   que pidió, no al inicio.
2. **Buscar trabajo no pide elegir.** Si Ana abre un enlace a un aviso, lo ve
   y postula sin ver la lista. La lista le sale recién cuando va a lo de su
   negocio.
3. **Cambiar sin salir.** En el menú de la cuenta, quien trabaja en dos o más
   ve el negocio en el que está y puede pasar a otro. Las pantallas de negocio
   dicen siempre en cuál está.
4. **Lo escrito no cambia de negocio.** Un aviso a medio escribir para la
   panadería queda con la panadería. Si cambia a la boutique no aparece ahí, y
   al volver a la panadería está como lo dejó.
5. **Dos pestañas.** Si en una pestaña cambió de negocio, lo que intente en la
   otra no se guarda en el negocio que no corresponde: se lo dice y le ofrece
   seguir en el que sí.
6. **La sacan de un negocio mientras está dentro.** En lo siguiente que toque
   lee que ya no tiene acceso a ese negocio y se le ofrecen los demás. Si solo
   le queda uno, se le ofrece ese. Si no le queda ninguno, lo lee en palabras.
   Nunca ve datos del negocio del que salió.
7. **Si la lista no carga** (sin internet o el servidor no responde), lo dice
   y le deja reintentar. Nunca se muestra como «no tiene negocio», porque eso
   la llevaría a registrarlo otra vez.

La lista muestra los mismos negocios que hoy cuentan para entrar directo:
aquellos donde la persona trabaja hoy. Se resuelve igual que en el sistema de
gestión («Entrar con Google», punto 5): la misma lista, el mismo orden y los
mismos nombres de rol. La pantalla se dibuja primero en la maqueta
`prototipos/talento-rediseno/`, que todavía no la tiene.

## Lo que cumple

- **RF-TAL-02:** quien trabaja en más de un negocio lo elige, y nunca se le
  ofrece registrar uno que ya tiene. El caso nuevo está escrito en
  `../../RF-TAL.md`.
- **RF-TAL-18:** la baja o la suspensión vale desde el pedido siguiente, y el
  rol que se muestra es el que tiene en ese negocio.
- **RNF-SEG-01:** elegir o cambiar de negocio nunca muestra datos de uno donde
  la persona no trabaja.
- **EX-04 y EX-12:** el error dice qué hacer y nada escrito se pierde.
- **EX-10 y EX-18:** una acción principal por pantalla, contraste y tamaño de
  lo que se toca.

## Fuera de alcance

- **La app del teléfono (R16).** Cuando se retome, elige el negocio igual que
  aquí. (Cambio del 23-dic-2026: decía «en pausa». R16 se retoma con el cambio
  de ese día. DR respondió entonces que su primera ronda todavía no deja
  elegir: llega con la primera pantalla de negocio de la app.)
- **Sumar un segundo negocio propio desde Talento.** Hoy se ofrece registrar
  un negocio solo a quien no tiene ninguno, y eso no cambia.
- **Elegir local dentro de un negocio:** es de R20.
- **Fijar un negocio como favorito** o que Talento entre solo al último usado.
- **El sistema de gestión,** que ya tiene su lista.

## Terminado cuando

- Ana, con dos negocios, entra a Mis avisos, ve los dos con su rol, elige uno
  y ve solo los avisos de ese.
- Cambia al otro desde el menú sin volver a pasar por Google.
- Abre el enlace de un aviso y postula sin que le salga la lista.
- La sacan de la boutique con la sesión abierta y en lo siguiente que toca se
  le ofrece la panadería.
- Quien tiene un solo negocio entra como hoy.
- Una persona que no es del equipo elige su negocio en el celular sin que
  nadie le explique.

## Dudas

Ninguna abierta.

## Aclaraciones

- ¿Qué ve al entrar quien trabaja en dos o más? Una lista para elegir, el
  último usado primero, como en el sistema de gestión. FE, 2026-12-17.
- ¿Puede cambiar de negocio sin cerrar sesión? Sí, desde el menú de la cuenta.
  FE, 2026-12-17.
- ¿Qué pasa si la sacan del negocio mientras está dentro? Lee el aviso y se le
  ofrecen los demás. FE, 2026-12-17.
- ¿La lista sale antes de buscar o postular? No: solo al ir a lo de su
  negocio. FE, 2026-12-17.
