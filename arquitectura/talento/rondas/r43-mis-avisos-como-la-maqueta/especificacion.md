# R43 Mis avisos como la maqueta

Autor: FA
Fecha: 2026-12-23
Cumple: RF-TAL-51, RF-TAL-39, RF-TAL-40, RF-TAL-05, RF-TAL-18, EX-08, EX-14, EX-18, EX-19
Aprobó: FA, 2026-12-23

## Para qué

Mis avisos es lo primero que ve el negocio al entrar. Hoy es una lista de
todos sus avisos, del más nuevo al más viejo, con el puesto, la fecha en que
vence y el estado. No responde las tres preguntas con las que llega la dueña:

1. **¿Qué tengo abierto ahora?** Una panadería que publica desde marzo tiene
   un aviso abierto y ocho cerrados. Para hallar el abierto recorre la lista.
   El que vence mañana se ve igual que los demás, y se vence sin que ella lo
   note.
2. **¿Me quedan publicaciones?** Su plan trae unas cuantas al mes. Se entera
   de que las usó todas cuando ya llenó un aviso y toca «Publicar».
3. **¿Cuántas personas postularon?** Tiene que abrir aviso por aviso.

La maqueta navegable de Talento ya resuelve las tres en una pantalla. La
persona que dirige el producto pidió el 23-dic-2026 que Mis avisos siga esa
maqueta, en su diseño y en lo que hace. Esta ronda trae lo que ya tiene datos
de verdad detrás. No dibuja nada que Talento todavía no sepa.

Las preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: quien postula recibe respuesta porque el negocio ve que lo esperan |
| 2. Cuánto gana | No aplica: Talento no lleva cuentas |
| 3. Costo en Básico | Casi nada: unas cuentas al abrir Mis avisos, sin guardar nada nuevo |
| 4. Sin que nadie explique | Sí: cuatro botones con su nombre y su número, y una frase que dice cuántas publicaciones usó |
| 5. Qué enseña | Que un aviso está por vencer, y cuántas publicaciones le quedan antes de escribir el siguiente |
| 6. Anotar más o menos | Igual: no hay nada que anotar |
| 7. Qué mide | Nada nuevo |
| 8. Qué ve otro negocio | Nada. Cada integrante ve los avisos, y sus números, de los locales donde trabaja |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: las publicaciones de cada plan y los días de «Por vencer» son datos |
| 11. Bonito y rápido | Componentes del catálogo. Los filtros no recargan la página |
| 12. Asusta o promete | No ofrece un plan que todavía no se puede contratar |
| 13. Trae o retiene | Retiene: un aviso que no se vence sin querer y un negocio que responde vuelven a publicar |

## Quién lo usa

- **La dueña,** que publica y revisa en todos sus locales.
- **El encargado,** que ve los avisos de su local.
- **Quien solo publica o solo revisa** (RF-TAL-18): cada uno ve lo que su
  papel le deja.

## Lo que hace

1. **Dice cuánto usó de su plan.** Debajo del título: «Plan Gratis: usó 2 de 3
   publicaciones de este mes», con una barra que se llena. Cuando las usó
   todas, lo dice y agrega cuándo vuelven: «Vuelven el viernes 1 de enero de
   2027». La cuenta es la misma con la que Talento deja publicar o no: si la
   frase dice que le queda una, puede publicar una. La ve solo quien puede publicar en algún
   local: es de todo el negocio, y a quien solo revisa no le sirve.
2. **Se filtra con cuatro botones, cada uno con su número:** «Abiertos»,
   «Por vencer», «Cerrados» y «Todos». «Por vencer» son los abiertos a los que
   les quedan pocos días (cinco, como en la maqueta). Un aviso por vencer sale
   también en «Abiertos».
   - «Abiertos» trae también lo que todavía se puede terminar: el borrador, el
     que está en revisión, el pausado por el RUC y el no publicado. Su estado
     dice qué le falta. «Cerrados» trae todos los cerrados y los vencidos: uno
     cuya fecha ya pasó dice «Venció el domingo 17 de enero», nunca «Abierto».
   - Al entrar se ven los abiertos. Si no hay ninguno, se ven todos, para que
     la pantalla nunca parezca vacía a quien sí tiene avisos.
   - El número de cada botón es la cantidad de avisos que muestra, contados
     todos y no solo los que ya se cargaron en la pantalla.
   - Un filtro sin avisos lo dice en una línea y deja los botones a la mano.
   - Al abrir un aviso y volver, el filtro sigue como estaba: va en la
     dirección de la página, así que recargar tampoco lo pierde.
3. **La tabla dice de cada aviso:**
   - el puesto y, debajo, la jornada y lo que paga;
   - **Postulantes:** cuántas personas postularon y, debajo, cuántas esperan
     su respuesta y cuántas le escribieron. Son los números de RF-TAL-39, con
     sus mismas reglas: iguales a lo que muestra la lista de postulantes, y
     solo para quien revisa en ese local. Tocarlos abre esa lista;
   - **Vence:** la fecha en palabras, como la maqueta («Domingo 17 de enero»).
     Un aviso cerrado, o que nunca se publicó, no la lleva. Los días se cuentan a la hora del local;
   - **Estado,** con su ícono. A uno por vencer le dice «Vence hoy», «Vence
     mañana» o «Vence en 3 días».
4. **El menú de cada aviso** conserva lo de hoy (abrir y ver postulantes) y
   suma dos acciones, para los avisos abiertos: **«Cómo lo ven»,** que abre
   el aviso como lo ve quien busca trabajo, y **«Copiar el enlace»,** para
   pasarlo por WhatsApp. Al copiar, lo dice; si el teléfono no deja, muestra
   el enlace para copiarlo a mano.
5. **Llega a todos los avisos.** Trae una página de cada filtro y «Ver más
   avisos» hasta el último, del más nuevo al más viejo. Hoy se corta en 200
   sin decirlo.
6. **En el celular** cada aviso se lee sin mover la pantalla hacia los lados:
   la fecha en que vence pasa a segundo plano y lo demás queda.
7. **Lo que ya funciona sigue igual:** la pantalla de quien todavía no tiene
   avisos, el motivo de un aviso no publicado o pausado, y el nombre del
   local cuando el negocio tiene varios.

## Lo que cumple

- **RF-TAL-51 (nuevo):** los cuatro filtros con su cuenta, el uso del plan y
  las dos acciones del menú.
- **RF-TAL-39:** los números de quienes esperan, ahora en la columna
  «Postulantes». Esta ronda reemplaza cómo los iba a mostrar la T6 de R30 (una
  nota debajo de la fila); lo que cuentan no cambia.
- **RF-TAL-40:** la parte de Mis avisos, que R31 tenía en sus tareas T5 y T9:
  las páginas y «Ver más avisos».
- **RF-TAL-05:** el uso del plan sale del mismo libro que deja publicar.
- **RF-TAL-18:** cada integrante ve lo de los locales donde trabaja.
- **EX-08, EX-14, EX-18 y EX-19:** el diseño aprobado, la pantalla vacía que
  enseña el primer paso, cada estado con su ícono y su texto, y las fechas como
  las escribe todo Coddvisor.

## Fuera de alcance

- **La columna «Vistas» y el recuadro «Ver planes».** Talento no cuenta las
  visitas de cada aviso (RF-TAL-24 lo dice: se cuentan por tipo de página) y
  todavía no hay una página de planes ni cómo contratar uno. Mostrar una
  columna con rayas y ofrecer un plan que no se puede comprar sería prometer
  en vano. Será su propia ronda.
- **Cerrar, renovar, corregir y publicar otra vez desde el menú.** Son de R8
  (sus tareas T38 y T39), que ya tiene su plan. Cuando lleguen, van en este
  mismo menú.
- **El precio de una publicación suelta** («La siguiente cuesta…»): hoy no se
  puede comprar una.
- **Duplicar un aviso y el cartel para la puerta.**
- **La portada oscura con saludo** (R33), que sigue en pausa.
- **La app del teléfono.**

## Terminado cuando

- Una panadería con un aviso abierto y tres cerrados entra y ve solo el
  abierto, con los botones «Abiertos 1», «Por vencer 0», «Cerrados 3» y
  «Todos 4».
- El aviso que vence mañana sale en «Por vencer» y dice «Vence mañana».
- Con más avisos que una página, los números de los botones cuentan todos.
- Con el plan gratis y 2 publicaciones usadas, lee «usó 2 de 3»; publica una
  más, vuelve y lee «usó 3 de 3» y cuándo vuelven. Talento no le deja publicar
  otra, como hoy.
- Un aviso con ocho postulaciones y cuatro sin respuesta dice 8 y 4, igual que
  su lista de postulantes.
- El encargado de un local no ve, ni contados en los botones, los avisos de
  otro local. Quien solo publica no ve números de postulantes.
- «Copiar el enlace» deja en el portapapeles la dirección del aviso, y quien
  la abre sin cuenta ve el aviso.
- La pantalla se ve como la maqueta a 375 px y en computadora, en claro y en
  oscuro, y la maqueta del rediseño vuelve a llevar los cuatro filtros.

## Dudas

Ninguna.

## Aclaraciones

- ¿Van la columna «Vistas» y «Ver planes» en esta ronda? No, después: Mis
  avisos sale antes con lo que ya tiene datos, y falta una columna de la
  maqueta. Se descartó incluirlas ahora, que pedía cambiar la regla de las
  visitas y armar la página de planes. FA, 2026-12-23.
- ¿Qué hace el menú de cada aviso? Suma «Cómo lo ven» y «Copiar el enlace».
  Cerrar y volver a publicar llegan con R8, sin hacerlos dos veces. Se
  descartó esperar a tener el menú completo. FA, 2026-12-23.
- ¿Vuelven los filtros que R31 quitó de la maqueta del rediseño? Sí. R31 los
  dejó fuera de su alcance y preguntó si se aprobaba así; la persona que
  dirige el producto pidió el 23-dic-2026 seguir la maqueta que los tiene. Las
  páginas y «Ver más» de R31 se quedan: el filtro se aplica a todos los
  avisos, no solo a los cargados. FA, 2026-12-23.
- ¿En qué botón salen el borrador, el que está en revisión, el pausado y el no
  publicado? En «Abiertos»: la dueña ve al entrar todo lo que puede terminar,
  aunque el número cuente avisos que la gente todavía no ve. Se descartaron
  «Cerrados», como la maqueta, donde un borrador nunca publicado se olvida, y
  dejarlos solo en «Todos», donde no se ven al entrar y los números no suman.
  FA, 2026-12-23.
- ¿Quién ve cuántas publicaciones se usaron? Solo quien puede publicar en
  algún local. Quien solo revisa no ve un dato del plan que no puede usar. Se
  descartó mostrarlo a todos, que le decía a quien revisa en un local cuánto
  publica el negocio entero. FA, 2026-12-23.
- ¿Qué pasa con un aviso que se vence con la pantalla abierta, o que otra
  persona cierra a la vez? La pantalla dice lo que había al abrirla, como hoy,
  y se corrige al volver a entrar. Lo que ya responden las reglas no se
  preguntó. FA, 2026-12-23.
- ¿Y sin internet? Si la lista no llega, la pantalla lo dice y deja
  reintentar, como hoy (EX-04). Si falla solo el uso del plan, la lista se ve
  igual, sin esa frase: nunca con un cero inventado. FA, 2026-12-23.
- ¿Dónde sale el aviso cerrado mientras la web no pregunta por qué se cierra?
  En «Cerrados», siempre. Hoy la web cierra todo como «para corregir» (R8 trae
  la pregunta en su T38): ponerlo en «Abiertos» dejaría ahí por días el aviso
  de quien ya contrató. Cuando la web pregunte, R8 pasa el que se corrige a
  «Abiertos». FA, 2026-12-23.
- ¿Quién hace las páginas y «Ver más avisos» de Mis avisos, que eran de R31?
  Esta ronda: el filtro, su número y la página son la misma consulta, y así se
  escribe una vez. R31 queda con la búsqueda de la lista pública. FA,
  2026-12-23.
- ¿Las fechas van como en la maqueta («Domingo 17 de enero»)? No: van como
  manda EX-19 para todo Coddvisor, 17/01/2027. No se preguntó porque la regla
  ya lo responde; cambiarla toca los dos productos y es otra decisión.
- ¿La frase del plan usa la cuenta que deja publicar u otra aparte? La misma:
  la pantalla y el límite nunca se contradicen. FA, 2026-12-23.
- ¿Por qué es R43 y RF-TAL-51? Se aprobó como R40 y RF-TAL-48 el 23-dic-2026.
  Antes de unirse, otra ronda llegó a `main` con esos números, y dos ramas más
  usaban los que siguen. Solo cambió el número.
- ¿Y si la maqueta y EX-19 no dicen lo mismo de la fecha? Cambio del
  30-dic-2026: va como la maqueta, «Lunes 25 de enero», con el año solo si no es
  el actual. Reemplaza lo decidido el 23-dic-2026, unas líneas arriba. Al comparar
  lo publicado con la maqueta, FA dijo «nada que ver con lo diseñado en la
  maqueta, está muy lejos de ser», y después que la maqueta navegable «manda en
  todas». EX-19 cambia junto con el código de esta ronda, para las pantallas de
  Talento; las demás las pasa R59. FA, 2026-12-30, en la sesión de coordinación.
- ¿Cómo se llama el estado de un aviso a la vista? «Abierto», como su filtro y
  como la maqueta, en la lista y en la página del aviso. Antes, «Publicado». FA,
  2026-12-30, al aprobar la pantalla.
- ¿Qué mes cuenta la frase del plan si los locales están en meses distintos? El
  del que menos le queda. El plan decía el del que va más atrás, y la revisión
  adversaria mostró que así podía prometer una publicación que ya no había.
  2026-12-30.
