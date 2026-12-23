# R8 Cerrar un aviso le responde a quien esperaba

Autor: FE
Fecha: 2026-12-08
Cumple: RF-TAL-23, RF-TAL-05, RF-TAL-08, RF-TAL-12
Aprobó: FE, 2026-12-08

## Para qué

Hoy cerrar un aviso es un toque sin confirmación, y no le avisa a nadie.
Quien postuló sigue viendo «Esperando respuesta» de un aviso que ya no
existe. Lo mismo pasa cuando el aviso vence solo, que es como terminan casi
todos. Al mismo tiempo, cerrar es la única forma de corregir un aviso
publicado: si cerrar avisara siempre, corregir un error de tipeo despediría a
todos.

Ejemplo: la Panadería Trigo Dorado busca un ayudante y postulan ocho
personas. Rosa conversa con tres, entrevista a Ana y la contrata. Cuando
cierra el aviso, las cinco que nunca recibieron respuesta tienen que saberlo
ese mismo día. Ana, en cambio, no tiene que recibir «cerró el aviso, gracias
por postular». Otro día, Rosa ve que escribió «turno de mañana» en vez de «de
madrugada»: cierra para corregirlo, nadie recibe nada y corregir no le cuesta
una publicación.

La decisión y su porqué: `../../propuestas/talento.md`, «Lo que se decidió el
8 de diciembre de 2026: cerrar un aviso (R8)».

## Quién lo usa

- **La persona del negocio que publica** (RF-TAL-18), cuando cierra un aviso
  porque ya terminó o porque lo va a corregir, y cuando lo vuelve a publicar.
- **La persona que postuló**, que ve en Mis postulaciones qué pasó con su
  postulación y qué puede hacer.

## Lo que hace

1. **Cerrar pregunta por qué**, con dos respuestas: «Ya encontré a alguien o
   ya no lo necesito», y «Lo voy a corregir». Se cierra igual un aviso
   publicado que uno pausado por el RUC.
2. **Antes de confirmar**, el negocio ve a cuántas personas les llega el
   cierre y qué leen. La confirmación y el cierre cuentan con la misma
   consulta. Si en esos segundos alguien postula o se retira, el mensaje
   final dice el número real.
3. **Si ya terminó:**
   - Cada postulación que sigue enviada, sin respuesta del negocio, pasa a
     «El aviso se cerró». La persona lee «El negocio cerró este aviso», sin el
     motivo, con avisos parecidos para seguir buscando, y esa postulación deja
     de ocupar su cupo.
   - Quien está en Me interesa sigue su proceso entero: el negocio conversa
     con esa persona, le propone una entrevista y le responde como antes del
     cierre. Hoy Me interesa no tiene salida para el negocio; desde esta
     ronda puede responder Para la próxima o Esta vez no. En Mis avisos,
     Talento le recuerda al negocio cuántas personas siguen esperando su
     respuesta, y ese número baja cada vez que responde.
   - Para la próxima, Esta vez no y lo retirado no cambian.
4. **Si lo va a corregir:**
   - Nadie recibe nada. Quien esperaba lee «El negocio está corrigiendo este
     aviso». Quien está en Me interesa sigue como en el punto 3: corregir un
     error no congela una entrevista.
   - Si el negocio vuelve a publicarlo dentro del plazo para corregir y antes
     de su fecha de vencimiento, no gasta una publicación y conserva esa
     fecha. Quien esperaba sigue esperando respuesta.
   - Si la corrección cambia lo que la persona aceptó al postular (el puesto,
     las tareas, el lugar, o el sueldo, las horas o los días de la opción que
     eligió), Mis postulaciones le muestra lado a lado lo que aceptó y lo que
     dice ahora. Si la opción que eligió ya no está, se lo dice. Sigue
     esperando sin hacer nada, y puede retirarse.
   - Si el negocio decide no volver a publicarlo, en Mis avisos lo termina
     («Ya no lo voy a publicar») y quien esperaba recibe el cierre en ese
     momento, como en el punto 3.
   - Si no vuelve dentro del plazo, la postulación se lee como «El negocio
     cerró este aviso», sin un trabajo que pueda fallar. El plazo es de 10
     días desde el cierre, y es un dato propio, separado de los 10 días de
     respuesta. Nunca pasa de la fecha de vencimiento del aviso: si vence
     antes, el plazo termina ese día.
5. **Si vence solo:** cuando pasa su fecha de vencimiento, cada postulación
   sin respuesta se lee como «Este aviso terminó su plazo», con avisos
   parecidos, y deja de ocupar el cupo de la persona, sin un trabajo que
   pueda fallar. Quien está en Me interesa sigue su proceso entero.
6. **Volver a publicar un aviso que terminó** (cerrado porque terminó,
   vencido o fuera del plazo para corregir) es una renovación y gasta una
   publicación, como siempre. En la misma operación, lo que se leía cerrado
   queda cerrado: nadie vuelve a «Esperando respuesta» después de haber leído
   que el aviso se cerró. Quien recibió el cierre sin respuesta puede postular
   otra vez, y lo anterior queda en su historia. A quien el negocio ya
   respondió no le vuelve a abrir la puerta.
   Lo que la persona ya leyó como cerrado queda cerrado: el negocio no le
   responde después. La persona puede retirar cualquier postulación, también
   una cerrada (RF-TAL-09).
7. **Cerrar no se deshace.** Si el negocio se equivocó, lo publica otra vez.
   La maqueta y el prototipo dejan su «Deshacer» al cerrar, para no prometer
   lo que el sistema no hace.
8. **Dos cierres a la vez**, o el mismo pedido repetido, cierran y avisan una
   sola vez. Si la persona se retira en el mismo instante en que el negocio
   cierra, vale lo que llegó primero y lo otro lo encuentra hecho.

## Lo que cumple

- **RF-TAL-23**, nuevo en esta ronda. Entra a la ola 5, que está abierta: lo
  aprueba un administrador del repositorio y suma a la estimación de la ola.
- **RF-TAL-05** cambia: volver a publicar dentro del plazo para corregir no
  gasta una publicación.
- **RF-TAL-08** cambia: quien recibió el cierre de un aviso sin respuesta
  puede volver a postular cuando el aviso se publica otra vez.
- **RF-TAL-12** cambia: después de Me interesa, el negocio puede responder
  Para la próxima o Esta vez no.
- **Cambia tres reglas de R4** para quien sigue en Me interesa en un aviso
  cerrado o vencido. El negocio sigue viendo esas postulaciones, que antes
  eran «una postulación que no está». La conversación sigue. Y se puede
  proponer una entrevista nueva, que la decisión 5 de R4 no dejaba.

## Fuera de alcance

- **Avisar por fuera de Talento** (correo o WhatsApp). No hay un proveedor
  contratado: la persona lo ve en Mis postulaciones.
- **El aviso que retira el equipo de Coddvisor por un reporte.** Hoy cancela
  sus entrevistas, pero no le responde a quien esperaba. Queda para una ronda
  propia.
- **Un estado «contratada».** Llega con la relación laboral, fuera de la ola.
- **Corregir un aviso publicado sin cerrarlo.**
- **Guardar el motivo para algo más** que decidir a quién se avisa (reportes,
  cifras).
- **Responder a varias personas a la vez** de Me interesa. Es de la etapa 4
  del rediseño.
- **El reloj del anonimizado** (RF-TAL-20) no cambia: cuenta desde el cierre,
  y si el aviso vuelve a publicarse, deja de correr.

## Terminado cuando

- Pasan las pruebas de cada caso de RF-TAL-23 y de los casos nuevos de
  RF-TAL-05 y RF-TAL-08 sobre PostgreSQL, con la de dos cierres a la vez.
- En talento.coddvisor.com, cerrar pregunta por qué y dice cuántas personas
  reciben el cierre.
- El prototipo y la maqueta hacen lo mismo: el motivo, sin «Deshacer», Me
  interesa que sigue y lo que lee la persona en cada caso.
- Una persona sin ayuda cierra para corregir y entiende, antes de confirmar,
  que nadie recibe nada y que volver a publicar no le cuesta.

## Dudas

Ninguna: se aclararon el 8-dic-2026.

## Aclaraciones

- ¿Con el aviso cerrado porque terminó, el negocio puede proponer una
  entrevista nueva a quien sigue en Me interesa? Sí: su proceso sigue
  entero, y cambia la decisión 5 de R4 para este caso. FE, 2026-12-08.
- ¿Volver a publicar después de corregir gasta una publicación? No, si
  vuelve dentro del plazo para corregir: conserva su fecha de vencimiento,
  para que corregir no alargue el aviso gratis. Si esa fecha ya pasó, es una
  renovación como cualquiera. FE, 2026-12-08.
- ¿Si la corrección cambia lo que la persona aceptó, qué ve y qué hace? Ve lo
  que aceptó y lo que dice ahora, lado a lado; sigue esperando sin hacer
  nada y puede retirarse. FE, 2026-12-08.
- ¿El mensaje dice el motivo del cierre? No: dice el hecho, «El negocio cerró
  este aviso» o «Este aviso terminó su plazo», con avisos parecidos.
  FE, 2026-12-08.
- ¿Qué otros finales del aviso le responden a quien esperaba? El aviso que
  vence solo, en esta ronda. El retiro por el equipo queda fuera.
  FE, 2026-12-08.
- ¿Quien recibió «El aviso se cerró» puede postular otra vez si el aviso
  vuelve? Sí, solo quien no recibió respuesta; a quien el negocio ya
  respondió, no. FE, 2026-12-08.
- Deducido de lo ya decidido y mostrado a FE antes de las preguntas, sin
  objeción (2026-12-08):
  - «sin respuesta» es la postulación que sigue enviada;
  - el plazo para corregir es un dato propio, con 10 días de fábrica;
  - volver a publicar fuera del plazo no revive lo que se leía cerrado;
  - Me interesa sigue igual mientras el aviso se corrige;
  - si el número cambia antes de confirmar, el mensaje final dice el real;
  - si la persona se retira en el mismo instante en que el negocio cierra,
    vale lo que llegó primero;
  - un aviso pausado se cierra con las mismas reglas.
- Deducido al planear, sin preguntar, para que un aviso terminado no ocupe
  cupo por ningún camino: el que vence solo también libera el cupo de quien
  esperaba. Se confirma al aprobar el plan (2026-12-08).
- ¿Le damos salida a Me interesa en esta ronda? Sí: el negocio puede
  responder Para la próxima o Esta vez no después de Me interesa (RF-TAL-12).
  FE, 2026-12-08.
- ¿El negocio puede terminar un aviso que se está corrigiendo sin volver a
  publicarlo? Sí, «Ya no lo voy a publicar», y quien esperaba recibe el
  cierre en ese momento. FE, 2026-12-08.
- ¿Cómo se guarda el lugar en cada versión del aviso? Se guarda cuál local, y
  el distrito se lee de ahí: copiarlo dejaría un dato personal en un libro que
  no se corrige. «El lugar» es el distrito, lo único que lee quien postula:
  pasar a otro local del mismo distrito no se anuncia, y corregir el distrito
  de un mismo local lo cuenta R20. FA, 2026-12-23.
- Deducido al planear, sin preguntar, y se confirma al aprobar el plan
  (2026-12-08):
  - lo aceptado incluye el puesto, las tareas y el lugar, no solo la opción:
    el ejemplo de esta misma especificación, «de mañana» por «de madrugada»,
    es un cambio de tareas;
  - el plazo para corregir nunca pasa del vencimiento del aviso, porque
    volver a publicar conserva esa fecha;
  - lo que la persona ya leyó como cerrado no recibe respuesta después;
  - la persona retira cualquier postulación, también una cerrada (RF-TAL-09);
  - avisos parecidos son los del mismo oficio en el mismo país.
- ¿Si la persona retira lo que ya leyó como cerrado, puede volver a postular
  cuando el aviso vuelve? Sí: retirar lo quita de su lista y borra su copia y
  su celular, pero no le quita lo que promete RF-TAL-08. FE, 2026-12-09.
- ¿Si el negocio responde Esta vez no o Para la próxima a alguien con una
  entrevista aceptada que todavía no ocurre? La entrevista se cancela y
  cuenta como cancelación del negocio, igual que si la cancelara
  (RF-TAL-14). FE, 2026-12-09.
