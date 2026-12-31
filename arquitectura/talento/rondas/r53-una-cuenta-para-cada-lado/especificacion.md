# R53 Una cuenta para cada lado

Autor: FA
Fecha: 2026-12-29
Cumple: RF-TAL-60, RF-TAL-59, RF-TAL-02, RF-TAL-08, RF-TAL-18, EX-02, EX-04, EX-22
Aprobó: FA, 2026-12-29

## Para qué

R52 separó los menús, pero una misma cuenta todavía puede ser las dos cosas: tener
una panadería y buscar trabajo. Por eso quedó una fila provisional al final de Mi
cuenta que pasa de un lado al otro.

FA decidió el 28-dic-2026 que cada lado tenga su cuenta. Rosa usa la suya para su
panadería, y si además busca trabajo entra con otro correo. Así nadie ve mezclado lo
de su negocio con su búsqueda de empleo, y la fila provisional desaparece.

Las preguntas de la brújula (sección 20) que le tocan: suma confianza (la 1), porque
quien trabaja en un negocio no expone ahí que busca otro empleo; se entiende sin ayuda
(la 4), porque hay un solo lado y nada que elegir; y guarda menos (la 7), porque se
borran perfiles que ya no se usan. Lo que se paga: alguien puede abandonar el registro
de su negocio porque le pide otro correo [HIPÓTESIS: no está medido].

## Quién lo usa

- **Quien busca trabajo** y un día abre su negocio, o lo contratan y lo invitan.
- **La dueña y quien trabaja en un negocio** con Talento.
- **Quien hoy tiene las dos cosas** en una sola cuenta, como FA.

## Lo que hace

**La regla.** Una cuenta es del lado del negocio mientras trabaja en alguno, como dueña
o como integrante. Si no, es de quien busca trabajo. Nadie lo elige en una pantalla: lo
dice lo que la cuenta ya es. A quien suspenden sigue siendo del equipo hasta que le den de
baja: mientras tanto no busca trabajo con esa cuenta.

1. **La dueña que toca «Quiero postular».** Lee que esa cuenta es de su negocio y que
   para postular entre con otro correo. Un botón cierra la sesión y la lleva a entrar, y
   al entrar vuelve al mismo aviso. Mi perfil le dice lo mismo.
2. **Carlos ya guardó su perfil o postuló, y quiere registrar su bodega.** Antes de
   llenar nada, lee que esa cuenta es para buscar trabajo y que registre su negocio con
   otro correo. El botón lo lleva a entrar y vuelve al registro.
   - Quien todavía no guardó su perfil ni postuló registra su negocio como hoy.
   - Quien ya no quiere lo que armó puede pedir que lo olviden (RF-TAL-16) y registrar su
     negocio después con ese mismo correo.
3. **A Carlos lo contratan y lo invitan al mismo correo.** Antes de aceptar lee qué va a
   pasar, y recién ahí acepta:
   - Sus postulaciones a otros negocios se retiran, como si él las retirara (RF-TAL-09).
     La del negocio que lo invita queda como está, y la ve en la misma fila del punto 5.
   - Su perfil se guarda sin que ningún negocio lo vea.
   - Si no acepta, no cambia nada.
4. **Carlos deja ese trabajo.** Si ya no trabaja en ningún negocio, su cuenta vuelve a
   ser de quien busca trabajo, con el perfil que tenía. Lo retirado no vuelve.
   - No depende de que el negocio le dé la baja: Mi cuenta lleva «Dejar este negocio», con
     una pregunta antes. Sale en el momento, también si está suspendido, y el negocio lo ve
     de baja en Su equipo. Para volver necesita otra invitación.
   - La dueña principal no la tiene: su negocio no puede quedar sin nadie.
5. **Las cuentas que hoy tienen las dos cosas** quedan del lado del negocio desde el día
   en que la regla empieza a regir, con Talento abierto al público:
   - **Sus postulaciones en curso siguen hasta terminar.** Las ve y las responde desde
     una fila de Mi cuenta, «Sus postulaciones en curso», que sale solo si tiene alguna.
     No puede postular a otras.
   - **Si es la dueña,** su perfil se borra 30 días después de terminar la última. Mi
     cuenta se lo dice con la fecha. Los 30 días empiezan el día en que ve ese aviso, para
     que nadie pierda su perfil sin haberlo leído.
     Mientras tanto lo puede leer, para copiarlo a otra cuenta, y no lo cambia. Si antes
     deja de tener negocio, no se borra.
   - **Si trabaja en un negocio ajeno,** su perfil queda guardado, como el de Carlos.
6. **La fila provisional de R52 se quita,** en los dos sentidos.

La maqueta ya es así: cada cuenta tiene un solo lado. No tiene las pantallas que explican
los puntos 1, 2 y 3; se dibujan en `prototipos/talento/` antes del código. (Cambio del
30-dic-2026: decía `prototipos/talento-rediseno/`, que ya no manda desde el 29-dic-2026.)

### Lo que puede salir mal

| Qué pasa | Qué se hace |
|---|---|
| Postula en un celular y acepta la invitación en otro a la vez | Vale la primera. La otra lee por qué ya no puede, y nunca quedan las dos |
| Guarda su perfil y registra su negocio a la vez | Igual |
| Se corta internet al aceptar la invitación | O pasó todo (entró al negocio y se retiraron las otras) o nada. Repetirlo no hace daño |
| Tenía una entrevista aceptada con otro negocio | Se cancela, y ese negocio lo lee como hoy cuando alguien se retira |
| Trabaja en dos negocios y deja uno | Sigue del lado del negocio |

Ninguna de estas pantallas le dice a un negocio que alguien de su equipo tiene perfil ni a
dónde postuló.

## Lo que cumple

- **RF-TAL-60 (nuevo):** todo lo de arriba, con sus casos, en `../../RF-TAL.md`. Entra a
  la ola 5.
- **RF-TAL-59 (cambia):** se quita la fila que pasa al otro lado.
- **RF-TAL-02 y RF-TAL-08 (cambian):** quién puede registrar un negocio y quién postular.
- **RF-TAL-18 (cambia):** aceptar una invitación pasa la cuenta al lado del negocio.
- **EX-02, EX-04 y EX-22:** palabras simples, errores que dicen qué hacer, y nada que se
  ofrezca y no se pueda usar.

## Fuera de alcance

- **Pasar el perfil de una cuenta a otra.** Se copia a mano.
- **Cambiar el correo de una cuenta.**
- **Averiguar si dos cuentas son de la misma persona.** No se busca ni se le dice a nadie.
- **El equipo de Coddvisor.** Su panel no es ninguno de los dos lados.
- **Elegir entre varios negocios.** Es de R24.
- **Los negocios del sistema de gestión.** Hoy los negocios de esta base son los de Talento.
  Cuando alguien cobre en una tienda con esta misma cuenta, habrá que decidir si eso también
  cuenta como trabajar en un negocio.
- **Avisar por correo** que el perfil se va a borrar. Los avisos por correo son de R37.
- **La app del teléfono** (R16): usa las mismas reglas del servidor, y sus pantallas las
  trae su ronda.

## Terminado cuando

Rosa, dueña de una panadería, toca «Quiero postular», entra con otro correo y termina de
postular al mismo aviso. Carlos, con su perfil guardado, no puede registrar su bodega con
esa cuenta y sí con otra. Marta lo invita a su equipo: lee qué se retira, acepta, y ve
solo el menú del negocio. Cuando Marta le da de baja, vuelve a ver su perfil. FA entra con
su cuenta, ve solo su negocio, y en Mi cuenta lee hasta cuándo se guarda su perfil. La
fila «Buscar trabajo» ya no existe. Se ve bien a 375 px y en computadora, en claro y en
oscuro.

## Dudas

Ninguna.

## Aclaraciones

- ¿Qué pasa con las cuentas que hoy tienen las dos cosas? Se quedan con el negocio. Se
  descartó que cada persona elija y dejarlas como están. FA, 2026-12-29.
- ¿Quien ya busca trabajo registra su negocio con esa cuenta? No: usa otro correo. FA,
  2026-12-29.
- ¿Y si lo invitan a un equipo al mismo correo? Su cuenta pasa al negocio, avisándole
  antes, y vuelve si deja ese trabajo. Se descartó pedir otro correo: muchos tienen uno
  solo. FA, 2026-12-29.
- ¿Cuánto antes se avisa que se borra el perfil de la dueña? 30 días, un número que se
  puede cambiar. FA, 2026-12-29. Que cuenten desde que ve el aviso lo propuso la sesión,
  porque todavía no hay avisos por correo.
- ¿Y quien hoy tiene las dos cosas sin ser dueño? Como quien acepta una invitación: su
  perfil queda guardado. FA, 2026-12-29.
- ¿Y a quien suspenden, sin darle de baja? No busca trabajo con esa cuenta hasta la baja.
  Así, si lo reactivan, no hay nada que deshacer. FA, 2026-12-29.
- Si el dueño no le da la baja, ¿queda trabado? No: puede salir él mismo desde Mi cuenta. Se
  descartó dejarlo en manos del negocio. FA, 2026-12-29.
- ¿Qué es una postulación «en curso»? La enviada con su aviso abierto y «Me interesa», hasta
  que el negocio responda o ella la retire. «Para la próxima» ya terminó. Se descartó
  contarla, porque nada la termina y el perfil quedaría guardado sin fecha. FA, 2026-12-29.
- Quien ya es dueña, ¿registra otro negocio? ¿Y quien ya trabaja en uno acepta otra invitación
  con postulaciones en curso? Sí, y no se le retiran: ya había pasado de lado. Está en el plan,
  decisión D. FA lo aprobó con él, 2026-12-29.
- ¿Cuándo empieza a regir? Cuando Talento esté abierto al público (RF-TAL-33). Cerrado, el otro
  correo no podría entrar. Se construye y se publica antes, apagada, y mientras tanto sigue la
  fila provisional. FA, 2026-12-29.
- Quien trabaja en un negocio ajeno y tiene su perfil guardado, ¿registra el suyo con esa
  cuenta? No: usa otro correo, o antes borra sus datos con «Olvidar mis datos». FA, 2026-12-29.
- ¿Pedir que le pasen un negocio (RF-TAL-38) cuenta como registrarlo? Sí: quien ya busca
  trabajo lo pide con otro correo, por la respuesta sobre registrar. Lo cumple R27 cuando se
  construya. Quien pierde su negocio por ese pedido vuelve a buscar trabajo.
- ¿Y si se restaura una copia de la base? Lo retirado se vuelve a retirar y la baja se vuelve
  a dar, como ya dice RF-TAL-16. Ninguna cuenta queda con las dos cosas.
