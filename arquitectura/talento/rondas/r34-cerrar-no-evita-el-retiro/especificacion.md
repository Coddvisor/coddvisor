# R34 Cerrar no evita el retiro

Autor: FA
Fecha: 2026-12-22
Cumple: RF-TAL-17, RF-TAL-23, RF-TAL-20

> Aprobó: pendiente. Esta especificación y los cambios de RF-TAL-17,
> RF-TAL-20 y RF-TAL-23 se escribieron el 22-dic-2026 y no tienen todavía las
> iniciales de quien aprueba. Las «Dudas» de abajo esperan su respuesta.
> Cuando la tengan, la sesión que las reciba las pasa a «Aclaraciones»,
> escribe la línea «Aprobó: XX, AAAA-MM-DD» en la cabecera y quita este
> párrafo.

## Para qué

R28 prometió que, cuando el equipo de Coddvisor retira un aviso, el negocio
deja de leer y de escribirles a quienes postularon. Hoy el negocio puede
librarse de eso cerrando el aviso antes de que el equipo decida.

**Como lo vive Rosa.** Rosa postuló a «Ayudante de cocina» y el negocio la
marcó «Me interesa». Le proponen una entrevista y ella acepta. Algo no le
cuadra y reporta el aviso por posible trata. Esa tarde el negocio lo cierra.
Al día siguiente el equipo lee el reporte y quiere retirarlo, pero no puede:
solo le queda desestimar. El negocio sigue leyendo el nombre y la
presentación de Rosa, le sigue escribiendo, y la entrevista sigue en pie. Rosa
cree que reportar sirvió de algo.

No hace falta mala intención del negocio: le pasa lo mismo a quien reporta
desde Mis postulaciones un aviso que ya estaba cerrado. Talento le recibe el
reporte, y el equipo no puede hacer nada con él.

**Qué pasa exactamente hoy.** Se leyó en el código de `main` del 22-dic-2026 y
se comprobó con una prueba desechable en una base local. Las funciones están
en `paquetes/base/foto/empleo.sql`:

| Qué | Dónde |
|---|---|
| Retirar pide que el aviso esté publicado o pausado. Si no, responde CV054 y el reporte sigue pendiente | `empleo.resolver_revision`. Lo fija una prueba anterior a R28, en `paquetes/base/pruebas/reportar.test.ts`: «un aviso que ya no está a la vista solo se desestima» |
| Cerrar no toca el reporte pendiente | `empleo.cerrar_aviso` |
| Lo que corta el acceso es el retiro anotado en el caso. Sin retiro no hay corte | `empleo.retirada_por_el_equipo`, `empleo.la_ve_el_negocio` y `empleo.trabar_postulacion_del_negocio` |
| Con el aviso cerrado, el negocio lee la copia y escribe, y la entrevista aceptada sigue aceptada. El celular ya no se entrega | `empleo.leer_postulaciones`, `empleo.escribir_mensaje_del_negocio` y `empleo.contacto_de_postulacion` |
| El equipo lee el texto de ahora, no el que se reportó. Un negocio cierra, borra la frase por la que lo reportaron, y el equipo lee un aviso limpio | `empleo.leer_caso` y `empleo.guardar_aviso` |
| El orden cambia el resultado: si el negocio cierra después del retiro, el aviso pasa de «rechazado» a «cerrado». El corte se mantiene | `empleo.cerrar_aviso` |
| El reporte de quien postuló se anota con el texto de ese día, no con el que ella aceptó. Un negocio cierra, limpia el aviso y lo vuelve a publicar, y lo que Rosa reporta después parece hablar del aviso limpio | `empleo.reportar_desde_postulacion` y `empleo.anotar_reporte` |
| Pasado el tope de reportes del día, el reporte solo se cuenta y no guarda de qué texto habla | `empleo.anotar_reporte` |
| Un reporte a un aviso ya retirado puede abrir otro caso, que tampoco se puede retirar | `empleo.anotar_reporte`, si el retiro fue sobre una versión posterior a la reportada |

Un aviso **vencido** no tiene este problema: el equipo ya lo puede retirar, y
el corte vale igual.

Cuando R8 termine de construirse (`../r8-cerrar-un-aviso/plan.md`, decisión
6), el negocio que cierra también podrá proponerle otra entrevista a quien
está en «Me interesa» y recibir su celular. Sin esta ronda, la laguna crece.

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: reportar sirve aunque el negocio cierre |
| 2. Cuánto gana | No aplica: es Talento |
| 3. Costo en Básico | Ninguno: no suma servicios ni trabajos de fondo |
| 4. Sin que nadie explique | El equipo lee que el aviso está cerrado y que igual lo puede retirar; el negocio y Rosa leen los textos de R28 |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | Nada nuevo |
| 8. Qué ve otro negocio | Nada. El negocio retirado ve menos que hoy |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno |
| 11. Bonito y rápido | Ninguna pantalla nueva: cambian textos del caso, con los componentes de hoy |
| 12. Asusta o promete | No: dice el hecho |
| 13. Trae o retiene | Retiene: quien reporta y ve que sirve, vuelve |

## Quién lo usa

- **Quien busca trabajo** y postuló a un aviso reportado.
- **El equipo de Coddvisor,** que decide sobre el reporte.
- **El negocio,** que puede cerrar su aviso cuando quiera, como hoy.

## Lo que hace

1. **El reporte manda, no el cierre.** Mientras un reporte esté pendiente, el
   equipo puede retirar el aviso si alguna vez salió al público, esté como
   esté: a la vista, pausado, vencido, cerrado, corrigiéndose, esperando al
   equipo o no aprobado al volver. También si el reporte llegó después del
   cierre.
2. **Retirar un aviso cerrado hace lo mismo que retirar uno a la vista.** Es
   el corte de R28, para siempre, sobre todo lo enviado hasta la última
   versión que salió al público. Las entrevistas que no pasaron se cancelan
   por Coddvisor y no cuentan como cancelaciones del negocio. Volver a
   publicar espera al equipo.
3. **Cerrar sigue libre y no dice nada.** El negocio cierra como hoy, y nada
   le deja saber que hay un reporte: ni una negativa ni un texto distinto.
4. **El equipo decide sobre lo que se reportó.** El caso dice cómo está el
   aviso («El negocio ya cerró este aviso. Lo puede retirar igual.») y muestra
   el texto que estaba a la vista cuando lo reportaron. Si reporta quien
   postuló, muestra también el que ella aceptó al postular, aunque el negocio
   ya hubiera publicado otro. Si se reportaron varias versiones, muestra cada
   una, también las de los reportes que solo se contaron por pasar el tope del
   día; si el negocio lo cambió después, lo dice. Nada de eso dice quién
   reportó. Con el aviso cerrado, desestimar no promete «sigue a la vista»
   (segunda duda).
5. **Mientras el equipo decide, todo sigue como hoy** (primera duda).

Cada caso, con su resultado:

| Caso | Qué pasa |
|---|---|
| Cerrado, con reporte pendiente | El equipo retira o desestima. Hoy solo desestima |
| Cerrado, y el reporte llega después | Igual |
| Cerrado, corregido y otra vez a la vista | Retirar baja la versión nueva y corta también lo enviado a la anterior. Ya funciona así |
| Cerrado, corregido y esperando al equipo | Retirar termina también esa espera. No queda un caso que nadie pueda resolver |
| Retirado, corregido y esperando al equipo, y el negocio lo cierra | Se cierra, como hoy, y deja de esperar. Lo de antes sigue cortado, y publicarlo otra vez vuelve a esperar al equipo |
| Vencido | Se retira, como hoy |
| Ya retirado, y llega otro reporte | Se suma al caso que lo retiró. No abre otro ni pide retirarlo dos veces |
| Retirado, aprobado y otra vez a la vista | Un reporte nuevo abre un caso nuevo. Lo de antes sigue cortado |
| Dos reportes del mismo aviso | Un solo caso y una sola decisión. Si dos personas del equipo deciden distinto a la vez, vale la primera y la otra lee que ya se resolvió, como hoy |
| Rosa reportó y además bloqueó al negocio | El equipo decide igual. Lo que el bloqueo ya cortó sigue cortado, y la entrevista que ella canceló queda cancelada por ella |
| Quien reportó pide que la olviden antes de la decisión | El reporte sigue pendiente, sin decir quién fue, y el equipo retira o desestima |
| Cerrado, y el equipo pausa al negocio (RF-TAL-35, sin construir) | La pausa no resuelve el reporte: se retira igual, y activar al negocio no devuelve lo cortado |
| El reporte se desestima | Al negocio no se le devuelve nada, porque nunca se le quitó nada: el corte nace solo con el retiro. El aviso cerrado sigue cerrado |
| Desestimado, y llega un reporte más grave | Abre otro caso, como hoy, y ese sí se puede retirar aunque el aviso esté cerrado |

6. **Cerrar y retirar a la vez dan lo mismo.** Gana siempre el retiro:
   - Si el negocio cierra primero, el equipo retira lo cerrado.
   - Si el equipo retira primero, el cierre no cambia nada y el negocio lee:
     «Nuestro equipo retiró este aviso. Ya no hace falta cerrarlo.»

   En los dos órdenes, el aviso queda retirado con su motivo, el corte alcanza
   las mismas postulaciones y las mismas entrevistas quedan canceladas por
   Coddvisor. Repetir cualquiera de los dos pedidos no cambia nada.

   Con R8 construida, una sola cosa dependerá del orden: si el cierre porque
   ya terminó llegó primero, quien no tenía respuesta ya leyó «El aviso se
   cerró» y recuperó su cupo, y el retiro no se lo quita, porque lo que se leyó
   cerrado queda cerrado (RF-TAL-23). Si el retiro llegó primero, su cupo se
   libera a los 10 días, como en todo retiro (R28).

   Si en ese instante el negocio corrige o vuelve a publicar, también gana el
   retiro: el aviso queda retirado, nada queda a la vista y se corta todo lo
   enviado. Si publicar llegó primero, la publicación que gastó queda gastada,
   como en todo retiro.

**Lo que ve cada uno.** Son los textos de R28 y los de hoy, más el del punto 6:

- **El negocio,** al abrir una postulación: «Nuestro equipo retiró este aviso.
  Sus postulaciones ya no se pueden abrir.» En Mis avisos, el motivo.
- **Rosa,** al escribir: «Nuestro equipo retiró este aviso: la conversación
  quedó cerrada.» En su entrevista: «Coddvisor canceló la entrevista porque
  retiró el aviso.» Su postulación sigue en su lista. Nadie le dice al negocio
  quién reportó.

**Lo que nunca debe existir.** La base lo hace imposible, no solo la pantalla:

- Un reporte pendiente, de un aviso que salió al público, que el equipo solo
  pueda desestimar.
- Un aviso retirado cuyas postulaciones de antes el negocio lea, responda o
  use para escribir.
- Un aviso retirado con una entrevista de antes todavía por ocurrir.
- Un retiro que se pierde porque el negocio cerró, corrigió o publicó.
- Un aviso retirado que vuelve a la vista sin una aprobación del equipo
  posterior al retiro.
- Dos retiros del mismo aviso sin una vuelta aprobada entre ellos: hoy cada
  retiro pide su propia aprobación, y el segundo lo dejaría trabado.
- Un reporte pendiente de un aviso ya retirado que no volvió a la vista: no
  habría nada que retirar.
- Un aviso retirado que todavía espera al equipo por un caso de antes, o que
  sigue con su plazo para corregir.

**Si esto sale mal,** el peor caso es Rosa yendo a esa entrevista. El equipo
cree que cortó el contacto y ella cree que alguien lo revisó. El segundo peor
es el contrario: un negocio honesto que cerró porque ya contrató pierde las
conversaciones que seguía. Por eso el corte lo da una persona del equipo con
su motivo, nunca el reporte solo.

## Lo que cumple

- **RF-TAL-17** (cambia): el equipo retira también un aviso cerrado con un
  reporte pendiente, lee lo que se reportó, y un aviso ya retirado no abre
  otro caso.
- **RF-TAL-23** (cambia): cerrar no deshace ni evita un retiro. Lo que falta
  construir de R8 lo respeta: retirar termina el plazo para corregir, porque
  su plan cuenta con que el equipo nunca aprueba un aviso con ese plazo
  abierto (`../r8-cerrar-un-aviso/plan.md`, decisión 4).
- **RF-TAL-20** (se aclara): retirar un aviso ya cerrado no alarga lo que se
  guarda de quien postuló. Hoy el plazo de un aviso cerrado se mide desde su
  último cambio, y retirarlo lo correría, como mucho hasta el día en que el
  aviso vencía.

La regla y sus casos están en `../../RF-TAL.md`.

**Lo que no cambia:**

- **Olvidar** (RF-TAL-16, R21): se olvida a una persona igual, con el aviso
  cerrado, retirado o a la vez que lo retiran. Retirar no trae de vuelta nada
  olvidado, y el texto reportado no muestra la dirección ni el distrito de un
  local olvidado.
- **El pase del negocio** (RF-TAL-38, R27, sin aprobar): la dueña nueva sigue
  sin recibir lo que la gente envió antes. Un reporte pendiente de un aviso
  cerrado no se pierde con el pase. Pero el pase retira cada aviso, así que no
  puede dejar un aviso retirado con su reporte por resolver. Cómo se juntan lo
  dice el plan de R27.
- **Los números y las listas** (RF-TAL-39 y RF-TAL-40, R30 y R31): cuentan lo
  mismo que la lista, así que lo cortado sale de los dos a la vez. Nada
  distingue antes de la decisión un aviso reportado de otro.
- Quién puede reportar, los topes, el orden de la cola y el cupo de la persona.

## Fuera de alcance

- **Avisarle a Rosa** que el aviso se retiró y devolverle el cupo al instante:
  R28 lo dejó para su propia ronda.
- **Volver a postular** a quien quedó cortada por un retiro hecho por error:
  está preguntado en la solicitud #652.
- **Retirar un aviso cerrado sin ningún reporte.** El equipo no revisa por su
  cuenta lo que nadie reportó.
- **Los otros avisos del mismo negocio.** De eso se ocupa pausar el negocio
  (RF-TAL-35), que todavía no está construido: hasta entonces, el equipo retira
  aviso por aviso, y solo los que tienen un reporte.
- **Deshacer un retiro.** R28 decidió que el corte es para siempre.
- **Cambiar lo que Mis avisos dice de un retirado** («No publicado»), aunque
  sí se publicó: es igual para todo retiro.

## Terminado cuando

- Una persona en «Me interesa», con una entrevista aceptada, reporta el aviso;
  el negocio lo cierra y el equipo lo retira. El negocio ya no lee, responde,
  escribe ni ve esa postulación en su lista, y la entrevista queda cancelada
  por Coddvisor.
- Lo mismo pasa si el reporte llega después del cierre.
- El negocio cierra y borra la frase reportada, y el equipo la sigue leyendo
  en el caso. Si lo vuelve a publicar corregido, el equipo ve que cambió.
- El negocio cierra, borra la frase y vuelve a publicar; recién entonces Rosa
  reporta desde Mis postulaciones, y el equipo lee el texto que ella aceptó y
  el de ahora. Lo mismo si su reporte llegó pasado el tope del día.
- Cerrar y retirar en el mismo instante, en los dos órdenes, sobre PostgreSQL
  con dos conexiones: el aviso, el corte y las entrevistas quedan idénticos. Al
  corregir y al volver a publicar, el aviso queda retirado, nada queda a la
  vista y todo lo enviado queda cortado, en los dos órdenes.
- Desestimar el reporte de un aviso cerrado no cambia nada de lo que el
  negocio lee.
- Un aviso retirado estando cerrado vuelve a publicarse y espera al equipo.
  Con una sola aprobación sale a la vista, y lo de antes sigue cortado.
- Otro reporte a un aviso ya retirado no abre un caso nuevo.
- Cerrar responde lo mismo con un reporte pendiente que sin él.
- Lo enviado a un aviso que se cerró antes de vencer y se retiró días después
  se vacía en la fecha que ya tenía.
- La prueba vieja que esperaba CV054 cambia a la vista, con su motivo.
- Las pruebas nombran RF-TAL-17, RF-TAL-23 y RF-TAL-20.

## Dudas

1. [NECESITA ACLARACIÓN: ¿qué puede hacer el negocio con lo ya recibido
   mientras el equipo todavía no decide?
   **a) Lo mismo que hoy (Recomendado).** Ganas: un reporte falso no le corta
   nada a un negocio honesto, y nadie descubre que lo reportaron. Pagas: hasta
   que el equipo decida, el negocio reportado sigue escribiendo, y con R8
   construida también puede recibir el celular; «posible trata» va primero en
   la cola, pero nada asegura cuánto tarda. Mientras tanto Rosa puede
   bloquearlo, que lo corta al instante, pero reportar no se lo dice.
   **b) Cortar al cerrar, si hay un reporte de posible trata, y devolver el
   acceso si se desestima.** Ganas: nadie gana tiempo cerrando. Pagas: el
   negocio nota el corte y sabe que lo reportaron, y un solo reporte falso le
   quita a una tienda honesta las conversaciones con quien iba a contratar.
   Si no responde: se planea con la a.]
2. [NECESITA ACLARACIÓN: ¿el equipo lee el texto reportado en esta ronda o en
   otra?
   **a) En esta (Recomendado).** Ganas: poder retirar sirve de poco si el
   equipo lee un aviso ya limpiado y desestima. Pagas: la ronda toca también
   lo que muestra el caso.
   **b) En otra ronda.** Ganas: esta es más chica y llega antes. Pagas: sigue
   abierto otro camino para salvarse, cerrar y borrar la frase; y el texto
   reportado sale también de RF-TAL-17.
   Si no responde: se planea con la a.]
3. [NECESITA ACLARACIÓN: ¿Talento puede abrir al público sin esto?
   **a) No: entra en «La lista para abrir» (Recomendado),** en
   `../../propuestas/talento.md`. Ganas: lo que R28 promete se cumple desde el
   primer día. Pagas: una tarea más antes de abrir.
   **b) Sí: se hace después.** Ganas: se abre antes. Pagas: el primer negocio
   que cierre a tiempo conserva los datos de quienes lo reportaron.
   Si no responde: no se suma a la lista y queda anotado aquí como
   recomendado antes de abrir.]

## Aclaraciones
