# R51 Inicio del negocio

Autor: FA
Fecha: 2026-12-28
Cumple: RF-TAL-58, RF-TAL-10, RF-TAL-39, RF-TAL-18, EX-04, EX-07, EX-10, EX-14, EX-15, EX-18, EX-19, EX-22, EX-26, EX-31
Aprobó: FA, 2026-12-29

## Para qué

Rosa tiene una panadería y entra a Talento dos o tres veces al día, entre un
cliente y otro. Hoy llega a una lista de avisos. Para saber qué le falta hacer
tiene que leerla entera y abrir cada aviso: a quién no le respondió, quién le
escribió, a qué hora viene la persona de la entrevista.

FA pidió el 28-dic-2026 construir el Inicio que dibuja la maqueta
`prototipos/talento/`, con su captura. Esta ronda trae lo que ya es verdad con
los datos de hoy. No dibuja nada que Talento todavía no sepa.

R12 y R30 lo dejaron fuera para su propia ronda: es esta. R33 (la portada
oscura en Mis avisos) sigue en pausa, y esta ronda no la retoma: la captura no
lleva portada oscura y Mis avisos no cambia.

Las preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: quien postula recibe respuesta porque el negocio ve que lo esperan y hasta cuándo |
| 2. Cuánto gana | No aplica: Talento no lleva cuentas |
| 3. Costo en Básico | Casi nada: unas cuentas al abrir la pantalla, sin guardar nada nuevo |
| 4. Sin que nadie explique | Sí: dos accesos con su nombre, tres cifras y una lista de cosas por hacer, cada una con su botón |
| 5. Qué enseña | A quién responder primero |
| 6. Anotar más o menos | Igual: no hay nada que anotar |
| 7. Qué mide | Nada nuevo |
| 8. Qué ve otro negocio | Nada. Cada integrante ve lo de los locales donde trabaja |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: los 10 días, los días de «por vencer» y las horas del saludo son datos |
| 11. Bonito y rápido | Componentes del catálogo. La pantalla baja aparte: quien busca trabajo no la descarga |
| 12. Asusta o promete | No ofrece planes que no se pueden contratar, ni muestra rayas |
| 13. Trae o retiene | Retiene: el negocio que responde a tiempo contrata y vuelve a publicar |

## Quién lo usa

- **La dueña,** que publica y revisa en todos sus locales.
- **El encargado,** con lo de su local.
- **Quien solo publica o solo revisa** (RF-TAL-18): cada uno ve su parte.

## Lo que hace

1. **«Inicio» es la primera fila del menú del negocio,** también en el celular.
   El botón del negocio en Mi cuenta y aceptar una invitación llevan ahí. El
   menú de la cuenta, con «Ir a mi negocio», es de R52. A dónde se vuelve después de entrar no cambia
   (RF-TAL-44).
2. **Saluda.** «Buenos días, Rosa», con el primer nombre de la cuenta: días
   desde las 5, tardes desde el mediodía y noches desde las 7. Debajo, el
   negocio, su distrito y la fecha: «Panadería Trigo Dorado, Los Olivos. Hoy es
   28/12/2026.» Con varios locales no dice distrito.
3. **Dos accesos.**
   - «Publicar un aviso», el único botón ámbar. No dice cuántas publicaciones
     le quedan: esa cuenta llega con R43.
   - «Revisar postulantes», con cuántas personas esperan respuesta o «Está al
     día». Abre el aviso con más personas esperando (la regla de RF-TAL-49).
4. **Tres cifras.**
   - «Avisos abiertos», con «Ver avisos»: el número del filtro «Abiertos» de
     Mis avisos.
   - «Postulantes nuevos»: cuántas personas esperan su primera respuesta.
   - «Entrevistas, próximos 7 días»: las aceptadas cuya hora no ha pasado, y
     debajo la primera: «30/12/2026, 15:40, Ana». Sin ninguna, «Ninguna».
5. **«Por resolver».** Una fila por cosa, con su ícono, qué pasa, hasta cuándo y
   un botón, en este orden:
   - un aviso pausado por el RUC o no publicado por el equipo, con su motivo;
   - personas que esperan su primera respuesta, un renglón por aviso, primero
     el que tiene la fecha más cercana: «2 personas esperan su respuesta.
     Limpieza del local. Responda hasta el 01/01/2027»;
   - personas que le escribieron y esperan que conteste, un renglón por aviso;
   - un aviso que está por vencer: «Caja: vence mañana».

   Se ven las primeras cinco; si hay más, dice cuántas y lleva a Mis avisos.
   Sin ninguna: «Está todo al día».
6. **La fecha para responder** son los 10 días en que la postulación le ocupa
   cupo a la persona (RF-TAL-15), contados desde que postuló, o el día en que el
   aviso termina, si llega antes: cuando vence o, si se cerró para corregirlo,
   cuando acaba el plazo para volver a publicarlo. En un renglón manda la más
   cercana. Pasados los 10 días todavía puede responder, y el renglón lo dice
   sin fecha: «La primera espera desde hace más de 10 días».
7. **«Lo que lograron sus avisos»:** cuántas personas postularon en total, con
   la misma regla de las listas de postulantes. Sin ninguna, no sale.
8. **Cada quien ve su parte.** Quien no publica no ve «Publicar un aviso» ni los
   avisos por corregir o por vencer. Quien no revisa postulantes no ve ningún
   número de personas, ni entrevistas, ni nombres: la cifra no sale, nunca un
   cero.
9. **Un negocio sin avisos** ve el saludo y una sola invitación: qué hará aquí y
   «Publicar un aviso».

## Lo que cumple

- **RF-TAL-58 (nuevo):** todo lo de arriba.
- **RF-TAL-10 (cambia):** el primer nombre de quien tiene la próxima entrevista
  también sale en Inicio, con las condiciones de la lista.
- **RF-TAL-39:** los números de Inicio son la suma de los de Mis avisos.
- **RF-TAL-18:** cada integrante ve lo de sus locales.
- **EX-07 y EX-15:** el Inicio es una lista de tareas; cada una, un toque.
- **EX-10, EX-14, EX-18, EX-19, EX-22, EX-26, EX-31 y EX-04:** una acción
  principal, la pantalla vacía que enseña, estados con ícono y texto, las
  fechas, el nombre y la marca del menú, cada cosa una vez, y qué hacer si algo
  no carga.

## Fuera de alcance

Lo que la captura dibuja y Talento todavía no sabe. Se comprobó en el código el
28-dic-2026, y cada cosa llega con su propia ronda:

| En la captura | Por qué no |
|---|---|
| «Llamar a mi gente» y «Su gente» | Nada guarda con quién trabajó antes el negocio |
| «Responde a tiempo, 93 %» y su sello | No se calcula ninguna cifra de respuesta ni existen los sellos |
| «Ana Torres pide un ajuste» | Una entrevista solo se acepta o se cancela. R48 también lo dejó fuera |
| «Vieron sus avisos» | Las visitas se cuentan por tipo de página, no por aviso (RF-TAL-24) |
| «2 contrató» y «Valore a Bruno» | No hay un paso para contratar ni valoraciones |
| La campana con su número | Es la página Novedades, sin construir (R30) |
| «Planes» y «Ver planes» | No hay página de planes ni cómo contratar uno (R43) |
| «Postulantes» en el menú | Lo trae R41, en su tarea T16 |
| «Le queda 1 este mes» | La cuenta es de R43 (sus tareas T13 y T14), que no está en `main`. La frase se suma cuando esté |
| «Renovar» | Lo trae R8, en sus tareas T38 y T39. Mientras, el botón abre el aviso |

Tampoco entran el menú de la cuenta, que es de R52 (separar lo que ve un negocio
de lo que ve quien busca trabajo), la portada oscura de R33, la app del teléfono ni cambios en Mis
avisos.

## Terminado cuando

Rosa abre Talento en su celular a las 9 de la mañana y toca «Inicio». Lee
«Buenos días, Rosa» y que 6 personas esperan respuesta. Arriba en «Por resolver»
están las 2 de Limpieza del local, que esperan hasta el 01/01/2027. Toca
«Revisar», responde a las dos, vuelve a Inicio y ese renglón ya no está; la
cifra dice 4. Ve que el miércoles a las 15:40 viene Ana. El encargado de su otro
local, que entra a la vez, solo ve lo de su local. La pantalla se ve como la
captura a 375 px y en computadora, en claro y en oscuro.

## Dudas

Ninguna.

## Aclaraciones

- ¿Qué fecha se le muestra para responder? Los 10 días de cada postulación, o el
  vencimiento del aviso si llega antes. Pasada la fecha, se dice que esperan
  desde hace más de 10 días. Se descartaron la sola fecha del aviso, que con 30
  días no apura a nadie, y no decir fecha. FA, 2026-12-28.
- ¿Sale el nombre de quien tiene la próxima entrevista? Sí, solo el primero. Lo
  ve quien revisa postulantes en ese local, y solo de lo que el negocio ya
  abrió. FA, 2026-12-28.
- ¿Qué va en el lugar de «Llamar a mi gente» y «Responde a tiempo»? Nada: dos
  accesos y tres cifras, repartidos en la fila. Se descartó una cuarta cifra,
  «Le escribieron». FA, 2026-12-28.
- ¿Entonces, dónde se ve quién le escribió? En «Por resolver», aunque la captura
  no lo dibuja: sin ese renglón, la pantalla diría «Está todo al día» con una
  persona esperando. Es el dato de RF-TAL-39. FA, 2026-12-28.
- ¿Con portada oscura, como `prototipos/talento-rediseno/`, o clara, como la
  captura? Clara, como la captura que mandó FA. La portada oscura de este Inicio
  entró a la maqueta del rediseño el 22-dic-2026, en la solicitud 646, y esta
  ronda la cambia. No se le preguntó aparte a FA: la solicitud de este plan lo
  deja a la vista como decisión de quien aprueba.
- ¿Las fechas van como en la captura («viernes 1 de enero»)? No: 01/01/2027, como
  manda EX-19 para todo Coddvisor. R43 lo resolvió igual.
- ¿«Esta semana» o siete días? Siete días desde hoy, a la hora del local, y el
  rótulo lo dice: el domingo, «esta semana» no se entiende.
- ¿Y si en un renglón una persona pasó los 10 días y otra no? Habla de la
  primera: «La primera espera desde hace más de 10 días». «Esperan» sería falso
  para la otra. Lo encontró el arquitecto al planear.
- ¿El número de postularon es de siempre? No: baja si alguien se retira o cuando
  lo suyo se anonimiza (RF-TAL-20), igual que las listas. Dice «postularon», sin
  prometer un historial.
- ¿Quién cambia el menú de la cuenta? R52 (RF-TAL-59), que nació el mismo día de
  un pedido de FA. Esta ronda solo suma la fila «Inicio». Se quitó de aquí antes
  de unir el plan, después de que FA lo aprobara. 2026-12-28.
- ¿Dos personas del equipo responden a la vez? La pantalla solo lee: dice lo que
  había al abrirla y se corrige al volver.
- ¿Y sin internet? Si no carga, lo dice y deja reintentar, nunca con un cero.
- ¿La pantalla espera a que R43 diga cuántas publicaciones quedan? No: sale sin
  esa frase, que se suma cuando R43 esté en `main`. Antes, S3 esperaba a R43, que
  quedó detenida. Quien ya usó todas lo lee al publicar, como hoy. FA, 2026-12-29.
- ¿A dónde lleva el logo de quien está en su negocio? A Inicio, y también el paso
  «Ir a mi negocio» de R52. El plan de R52 los dejó en Mis avisos hasta que Inicio
  exista. FA, 2026-12-29.
- ¿Y si un país no dice a qué hora se saluda? El saludo sale sin la hora. En el
  Perú no cambia nada. FA, 2026-12-29.
