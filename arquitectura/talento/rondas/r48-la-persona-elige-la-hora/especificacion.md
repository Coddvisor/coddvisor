# R48 La persona elige la hora de su entrevista

Autor: FA
Fecha: 2026-12-23
Cumple: RF-TAL-56, RF-TAL-14, RF-TAL-11, RF-TAL-09, RF-TAL-32, RF-TAL-16, EX-04, EX-11, EX-13, EX-18
Aprobó: FA, 2026-12-23

## Para qué

Hoy el negocio propone una entrevista a una hora fija, y la persona solo puede
aceptarla o cancelarla. Muchos faltan porque esa hora choca con el trabajo que
ya tienen o con el cuidado de sus hijos, y no se animan a decirlo. El negocio
deja de atender para esperar a alguien que no llega.

Ejemplo: Rosa invita a Carlos el sábado a las 3 de la tarde. Carlos sale de su
trabajo a las 4. Acepta por no quedar mal, y no llega. Si Rosa le hubiera
ofrecido de 3 a 6, él habría elegido las 5.

Está decidido desde el 3-dic-2026 en
`../../propuestas/talento-postular-con-criterio-y-sellos.md`, «La cita», y lo
dibuja la maqueta `prototipos/talento/`. FA pidió construirlo el 23-dic-2026.

## Quién lo usa

- La dueña y quien revisa postulantes en un local (RF-TAL-18), al invitar.
- Quien busca trabajo, desde su celular, al responder la invitación.

## Lo que hace

1. **El negocio ofrece horas de un día.** Al invitar dice el día, desde qué hora,
   hasta qué hora y cada cuántos minutos. El diálogo dice cuántas horas está
   ofreciendo («9 horas: de 15:00 a 17:40») y abre con valores ya puestos, que se
   pueden cambiar. Cómo será (por llamada o en el local) se elige como hoy. Todas
   las horas son futuras y caben en el plazo que ya existe para proponer; el rango
   no pasa de la medianoche. La última hora termina a más tardar cuando acaba el
   rango: de 15:00 a 17:50 cada 20 minutos, la última es la de las 17:20.
2. **También puede ofrecer una sola hora.** Rosa solo puede el martes a las 10:
   ofrece esa, y se dice «una sola hora». Dice también cuánto dura, para que no se
   le cruce con otra. Si todas las horas que ofrece ya están ocupadas en ese local, la
   invitación no se envía: el diálogo lo dice y ella elige otras. Si solo algunas lo
   están, se envía con las que quedan.
3. **La persona ve las horas y elige una.** Antes de elegir ve el día, cómo será
   la entrevista y las horas que quedan libres. Toca una, y con «Aceptar esta hora»
   la entrevista queda aceptada. Desde ahí todo sigue como hoy: el celular y la
   dirección se liberan, y los dos ven el día y la hora.
4. **Una hora ya tomada en ese local no se ofrece, ni otra que se le cruce.** Cada
   entrevista ocupa los minutos con que se ofreció: si Ana aceptó las 15:20 por 20
   minutos, Carlos, con horas cada 30, no ve las 15:00 ni las 15:30. Si la de Ana
   se cancela, su hora vuelve a quedar libre. Si los dos eligen la misma a la vez, es
   de quien llegó primero: el otro lee que esa hora se acaba de ocupar y ve las que
   quedan, sin perder nada. Si el negocio tiene otro local, las horas de cada uno van aparte.
5. **«Ninguna me acomoda».** La persona lo toca y se le pregunta antes de
   enviarlo. La invitación termina ahí, sin contar en contra de nadie. El negocio
   lo ve en la ficha, dicho sin reproche, con «Ofrecer otras horas» a la mano. La
   persona sigue en «Me interesa», y pueden conversar. Mientras no elige una hora,
   este botón va en lugar de «Cancelar la entrevista», que vuelve al elegirla. Si ya
   no quiere el puesto, retira su postulación, como hoy.
6. **Una hora que ya pasó no se puede elegir.** Si es sábado a las 4, quedan las
   de después de las 4. Si ya no queda ninguna, por el reloj o porque las tomaron
   otros, los dos leen que la invitación se quedó sin horas y el negocio puede
   ofrecer otras.
7. **Mientras nadie elige**, el negocio ve qué ofreció y que espera a que la
   persona elija. Puede cancelar la invitación, como hoy, y eso no cuenta como una
   entrevista aceptada que se canceló.
8. **Si una hora se cruza con otra entrevista que la persona ya aceptó** en otro
   local, del mismo negocio o de otro, se le dice, y puede elegirla igual. El negocio no se
   entera. Si es en el mismo local, esa hora no se le ofrece.
9. **Si la invitación cambió mientras la persona elegía** (el negocio la canceló o
   le ofreció otras horas), lee que cambió y ve lo que hay ahora.
10. **Lo que ya estaba propuesto sigue igual.** Una entrevista propuesta a una hora
    fija antes de este cambio se lee como una invitación con una sola hora.

## Lo que cumple

- RF-TAL-56, nuevo: ofrecer horas, elegir una y decir que ninguna acomoda.
- RF-TAL-14: cambia. La entrevista se propone con las horas de un día, no con una
  hora fija. Lo demás no cambia: una vigente por postulación, la primera por
  llamada salvo un local revisado, y las cancelaciones que cuentan.
- RF-TAL-09: cambia. En Mis postulaciones, la fila de una invitación con varias horas
  dice el día y que elija una, y se marca mientras quede alguna libre.
- RF-TAL-32: cambia. Una invitación en el local impide corregir su dirección mientras
  no pase la última hora que ofreció.
- RF-TAL-16: olvidar a una persona suelta su hora y vacía cómo terminó su invitación.
- RF-TAL-11: el celular se libera al elegir la hora, y las horas para verlo se
  cuentan desde la hora elegida.
- EX-13: cada campo abre con un valor puesto. EX-04 y EX-11: lo que falla dice qué
  hacer, y lo que no se deshace se pregunta antes. EX-18: se usa entero con el
  teclado y el lector de pantalla.

## Fuera de alcance

- **Ofrecer varios días** en la misma invitación.
- **Cambiar la hora ya aceptada** sin cancelar. Hoy tampoco se puede.
- **Pedir un ajuste** (otro piso, ir con alguien, un intérprete), **el código de
  llegada**, marcar si alguien no vino y **confirmar el mismo día**. La maqueta los
  dibuja y van después, cada uno con su ronda.
- **El lugar escrito a mano y si tiene escalones.** RF-TAL-14 no deja escribir
  direcciones a mano, y no cambia.
- **Contratar** desde la ficha: tiene su propia ronda anotada en R41.
- **Confirmar el celular con un SMS** antes de elegir la primera hora.
- Avisar por correo, que es de R37, o por el celular, que todavía no es de ninguna
  ronda.

## Terminado cuando

Rosa invita a Carlos y a Ana el sábado, de 3 a 6, cada 20 minutos. Ana elige las
15:20 desde su celular. Carlos ya no ve las 15:20, elige las 17:00, y Rosa ve las
dos entrevistas con su hora. Luis toca «Ninguna me acomoda»: Rosa lo ve en su
ficha y le ofrece el lunes a las 19:00, una sola hora, y él la acepta. Nadie
necesitó escribir por la conversación para acordar una hora.

## Dudas

Ninguna.

## Aclaraciones

- ¿Qué puede hacer la persona si no le acomoda ninguna hora? Tocar «Ninguna me
  acomoda», y el negocio le ofrece otras. FA, 2026-12-23.
- ¿Puede el negocio ofrecer una sola hora? Sí. FA, 2026-12-23.
- ¿Qué número lleva la ronda? R48. FA, 2026-12-23.
- ¿Una hora tomada deja de ofrecerse en todo el negocio, como en la maqueta, o solo
  en ese local? Solo en ese local: otra tienda, con otra persona a cargo, no pierde
  sus horas. FA, 2026-12-23.
- ¿Se ofrece una hora que se cruza con la de otra persona en ese local? No: cada
  entrevista ocupa los minutos con que se ofreció. FA, 2026-12-23.
- ¿Qué ve la persona además de las horas, mientras no elige? Solo «Ninguna me
  acomoda»; «Cancelar la entrevista» vuelve con la hora elegida. FA, 2026-12-23.
- ¿Y si a esa hora ya tiene otra entrevista? Se le avisa y ella decide; el negocio no
  se entera. FA, 2026-12-23.
- ¿Y si esa otra entrevista es en el mismo local, por otro aviso? No se le ofrece: el
  local ya la recibe a esa hora. FA, 2026-12-23.
- ¿Se envía una invitación con todas sus horas ocupadas? No: se le dice al negocio en
  el diálogo. FA, 2026-12-23.
- ¿Y una sin horas libres que ya se envió? Se cierra sola cuando el negocio ofrece
  otras, sin que tenga que cancelarla. Lo dice el plan, decisión 5.
- ¿Cuánto dura una entrevista aceptada antes de esta ronda? Los minutos de fábrica.
  Lo dice el plan, decisión 3.
- ¿Y si el negocio cambia la invitación mientras ella elige? Lee que cambió, como hoy
  con una entrevista que cambió (RF-TAL-14). Lo responde la regla.
- ¿Y si el toque se repite por mala señal? No elige dos veces: lleva el mismo número
  de operación. Lo responde la constitución de Talento, principio 7.
