# R20 Los locales del negocio

Autor: FA
Fecha: 2026-12-16
Cumple: RF-TAL-32, RF-TAL-02, RF-TAL-07, RF-TAL-31
Aprobó: FA, 2026-12-16

## Para qué

Un negocio suele trabajar en más de un sitio. Hoy Talento ya deja sumar un
segundo local, pero está escondido en la pantalla del equipo, ninguno se puede
corregir ni quitar, y al preparar un aviso viene marcado el primero y solo se
ve su nombre.

Ejemplo: una panadería tiene su tienda y su taller en una ciudad y otra tienda
en otra. Escribe mal el número de la calle del taller y no puede arreglarlo.
Después prepara un aviso para la tienda de la otra ciudad y, si no se fija,
sale con el distrito del primer local. Ya publicado, el aviso no cambia de
local: hay que cerrarlo y publicar otro.

## Quién lo usa

- El dueño del negocio, o quien administre todo el negocio: ve, suma, corrige y
  quita locales.
- Quien prepara un aviso: elige el local.
- Quien busca trabajo: lee en qué distrito y provincia es el puesto.

## Lo que hace

1. Al registrar el negocio se pide el primer local: el lugar donde trabajará la
   persona que contrate. La pantalla dice que los demás se suman después.
2. «Sus locales», en el menú, muestra cada local con su nombre, dirección,
   distrito y provincia. Desde ahí se suma, se corrige, se quita y se vuelve a
   activar. La pantalla del equipo y la de la cuenta llevan allí, sin tener su
   propia lista.
3. El distrito se elige de la lista oficial: la persona escribe unas letras y
   toca el suyo, con su provincia al lado. Vale igual al registrar el negocio.
   El buscador entiende «gamarra», «sjl» o «surco». Si no halla nada, lo dice.
4. El nombre se corrige siempre. La dirección y el distrito también, aunque
   haya avisos publicados; si hay una entrevista en ese local que aún no pasó,
   primero se cancela, y la pantalla avisa que esa cancelación cuenta.
5. Antes de guardar un cambio de dirección o distrito, la pantalla dice lo que
   trae: que ese local deja de estar revisado y la primera cita allí es por
   llamada, y cuántos avisos y postulantes lo verán. Cuando exista el cartel,
   también que se vuelva a imprimir.
6. Quien ya postuló y sigue en curso lee en su postulación que el distrito
   cambió, cuál era antes y cuál es ahora.
7. Al quitar un local, si algo lo impide, la pantalla dice qué es y lleva a
   resolverlo. Lo cerrado de ese local se sigue viendo.
8. Al preparar un aviso se ve dónde se trabajará. Con dos o más locales hay que
   elegir uno; ninguno viene marcado. Quien administra el negocio puede sumar
   otro ahí mismo, y lo escrito se conserva aunque falle la señal.
9. El aviso, su lista, su enlace compartido y su cartel dicen el distrito con
   la provincia.
10. El mensaje «Complete este dato» se va al escribir, sin esperar a volver a
    pulsar el botón.

## Lo que cumple

RF-TAL-32 (nuevo), y RF-TAL-02, RF-TAL-07 y RF-TAL-31 con su cambio del
16-dic-2026. Los casos están en `../../RF-TAL.md`.

## Fuera de alcance

- Que Coddvisor revise la dirección de un local que no salió en el primer
  aviso, o que volvió a cambiar. Va en la ronda siguiente.
- Traer los locales desde la SUNAT con el RUC. Queda para más adelante.
- Mapa, punto exacto, zona, tipo de local y referencia en un campo aparte.
- La dirección fiscal.
- Negocios sin un lugar fijo de trabajo (reparto, obra, trabajo remoto).
- Cobrar o limitar por cantidad de locales.
- Borrar del todo la dirección de un local cuando la persona pide olvidar sus
  datos: hoy no hay cómo, y se resuelve antes de abrir al público.
- Cambios en las pantallas del sistema de gestión, que comparte los locales.

## Terminado cuando

- Un negocio suma, corrige, quita y vuelve a activar un local desde «Sus
  locales», y publica un aviso en el local que eligió.
- Quien busca trabajo lee el distrito con su provincia, y quien ya postuló lee
  que cambió.
- Los casos de RF-TAL-32 pasan.

## Dudas

Ninguna.

## Aclaraciones

- ¿Se piden todas las direcciones al registrar? No: una, la del primer local;
  las demás cuando se necesitan. FA, 2026-12-16.
- ¿Se corrige un local con un aviso publicado? Sí, salvo que haya una
  entrevista en ese local que aún no pasó. Se descartó exigir que no haya
  avisos abiertos. FA, 2026-12-16.
- ¿Cómo se sabe de qué ciudad es un distrito? Se elige de la lista oficial y se
  muestra con su provincia. Se descartó un campo «Ciudad» escrito a mano. FA,
  2026-12-16.
- ¿Se traen los locales desde la SUNAT? Más adelante, quizá. FA, 2026-12-16.
- ¿Se revisan en esta ronda las direcciones de los demás locales? No: en la
  siguiente. FA, 2026-12-16.
- ¿Se avisa a quien postuló si cambia el distrito? Sí, en su postulación. FA,
  2026-12-16.
- Lo que sale de las reglas y del código, anotado al atacar la especificación
  (FA, 2026-12-16): el nombre se corrige siempre y solo una cita en el local
  frena cambiar la dirección; esa cancelación cuenta como cualquiera; un aviso
  vencido no impide quitar un local; lo cerrado de un local quitado se sigue
  viendo; nada se publica en un local quitado.
- Del plan (FA, 2026-12-16): un aviso con una cita en el local pendiente no
  cambia de local, porque la persona vería otra dirección. La línea de volver a
  imprimir el cartel llega con el cartel (R19), que aún no está construido.
