# R11 La puerta del negocio solo abre lo suyo

Autor: FE
Fecha: 2026-12-09
Cumple: RNF-SEG-01, RF-TAL-10, BD-14
Aprobó: FE, 2026-12-09

## Para qué

R10 puso cada puerta de la base a nombre de un rol que no se salta la regla
de «cada uno ve solo lo suyo». Quedó un hueco, y su revisión adversaria lo
demostró con una prueba: la puerta firmada. Es el permiso con que una puerta
del negocio lee lo de la persona: su postulación, la conversación, las
entrevistas. Mientras está abierta, la base deja ver lo de todas las personas
y de todos los negocios. La única barrera es el filtro que escribió quien
programó cada puerta.

Ejemplo: Ana postuló a la Panadería Trigo Dorado y a una bodega de su
distrito. Mañana alguien cambia los mensajes del negocio y se le escapa el
filtro del negocio. La bodega leería la conversación de Ana con la panadería.
Hoy solo lo nota la prueba de salida, y solo si recorre esa puerta con dos
negocios. Después de esta ronda, la base misma se lo impide, y una prueba lo
nota antes de unir el cambio.

El código empieza cuando la solicitud 2 de R10 esté unida a `main`, porque
esta ronda cambia lo que ella deja (se unió el 9-dic-2026). Puede unirse antes
o después de que la solicitud 4 de R9 migre la base de Talento: si ya hay
filas, la misma migración completa el negocio de cada una, sin perder nada.

La decisión y su porqué: `../../propuestas/talento.md`, «Lo que se decidió el
9 de diciembre de 2026: la puerta del negocio solo abre lo suyo (R11)».

## Quién lo usa

- **Casi nadie lo ve en pantalla.** Lo sienten las personas que postulan: lo
  que conversan con un negocio no lo lee otro, aunque el programa se
  equivoque. Y los negocios: lo de sus postulantes queda protegido por la
  base, no solo por el programa.
- **Quien escribe la próxima puerta del negocio.** Si olvida el filtro de su
  negocio, la base no le entrega lo ajeno y la prueba lo nota.
- **Quien escribe una puerta que abre sin negocio.** La revisión automática
  le pide anotarla en la lista, a la vista de quien aprueba.

## Lo que hace

1. **La puerta de un negocio abre solo lo de ese negocio.** Cuando una puerta
   abre la puerta firmada para un negocio, la base le deja ver solo las
   postulaciones a los avisos de ese negocio y lo que usan de ellas: la
   conversación, las entrevistas, su historia y el celular que vio. De la
   persona ve además si bloqueó a ese negocio, porque con eso se le impide
   escribirle o proponerle una entrevista. Nada más: ni su perfil, ni los
   otros negocios que bloqueó, ni lo que silenció, ni sus operaciones. Las
   puertas del negocio de hoy entregan lo mismo que hoy.
2. **Dentro del negocio, solo el negocio.** Quien usa una puerta del negocio
   actúa como el negocio, no como persona. Si Rosa es dueña de una bodega y
   también postuló a la Panadería Trigo Dorado, una puerta de la bodega nunca
   le muestra su postulación a la panadería, aunque olvide su filtro.
3. **La puerta vale para el negocio con que se abrió.** Si dentro de la misma
   operación el negocio firmado cambia, la puerta deja de valer. Si se abre
   dos veces, manda la última apertura.
4. **Abrir sin negocio es la excepción, y está escrita.** Cuatro aperturas no
   son de un negocio: retirar una postulación, olvidar a una persona,
   anonimizar lo vencido y, desde R13, contar las cifras del equipo (eran tres
   al escribir esta ronda; cambio del 20-dic-2026). Siguen viendo todo lo de la
   persona, como hoy, salvo las cifras, que solo devuelven sumas. Cada una dice
   al abrir que es sin negocio, y una revisión automática frena una quinta que
   no esté en la lista. La revisión de un reporte por el equipo
   pasa a ser una puerta del negocio del aviso reportado: ya abre con ese
   negocio firmado, y desde ahora solo toca lo de ese negocio.
5. **Una apertura que no dice para quién es no abre.** Si una puerta pide
   abrir para un negocio y la conexión no trae un negocio firmado, la base la
   rechaza. No abre todo por defecto.
6. **Cada fila dice de qué negocio es.** La postulación y lo que usa de ella
   guardan el negocio del aviso, y la base no deja que digan otro. Así la
   regla compara un dato de la misma fila, como todas las del sistema, y leer
   lo propio cuesta lo mismo que hoy con el volumen de tres años (unos 36
   millones de postulaciones, `../r8-cerrar-un-aviso/plan.md`). Deja posible,
   sin construirlo, que el negocio vea todas sus conversaciones juntas, que
   lo suyo baje al teléfono y que una tabla se parta por negocio.
7. **La cuenta de cada fila es la de su postulación.** El mensaje, la
   entrevista, la historia y el celular visto toman de la base la cuenta de
   quien postuló, nunca de la puerta que escribe. Ninguna puerta puede dejar
   una fila con la cuenta de otra persona, que la vería como suya. Olvidar a
   una persona sigue vaciando su cuenta en todas.
8. **Lo que ve la persona no cambia.** Ninguna respuesta suya trae el negocio
   guardado en la fila. Un aviso que no dice su negocio, como el de un RUC de
   persona natural, lo sigue sin decir.
9. **Lo escrito dice el límite nuevo.** BD-14 y la página de empleo dejan de
   nombrar este hueco y nombran las aperturas sin negocio (tres al escribir esto, cuatro desde el 20-dic-2026).

## Lo que cumple

- **RNF-SEG-01**: un negocio no ve las postulaciones ni las conversaciones de
  otro, también dentro de las puertas y en la base real.
- **RF-TAL-10**: el negocio solo ve a quien le postuló. Suma un caso: la
  puerta que olvida el filtro de su negocio recibe solo lo de sus avisos.
- **BD-14**: la puerta firmada deja de ser una salida sin límite de la
  seguridad por fila.

## Fuera de alcance

- **Atar las cuatro aperturas sin negocio a un aviso o a una persona** (eran tres al escribir esto; las cifras del equipo, la cuarta, solo devuelven sumas). Se
  descartó al especificar: cambia trabajos delicados, como olvidar y
  anonimizar, y agranda la ronda. Siguen cuidadas por su propio filtro y por
  sus pruebas.
- **La bandeja del negocio, lo que baja al teléfono y partir tablas.** Esta
  ronda los deja posibles; cada uno llega con su propia ronda.
- **La seguridad por fila en las tablas de control** (los reportes, las
  lecturas anotadas, las cuentas, los integrantes). Sigue en «La lista para
  abrir», como la dejó R10.
- **Que el equipo vea las postulaciones de un aviso reportado** (RF-TAL-06).
  Sigue igual: no las ve.
- **Cambiar lo que entrega una puerta.** Ninguna pantalla ni ninguna
  respuesta cambia.

## Terminado cuando

- Con la base corrida como la real, una puerta del negocio que olvida el
  filtro de su negocio recibe solo lo de sus avisos. La prueba que R10 dejó
  como falla esperada pasa como prueba normal.
- Una puerta del negocio no ve el perfil, los bloqueos a otros negocios, los
  silencios ni las operaciones de la persona, ni lo propio de quien la usa.
- Una puerta abierta para un negocio deja de valer si el negocio firmado
  cambia.
- La base rechaza una apertura para un negocio cuando la conexión no trae un
  negocio firmado.
- La revisión automática frena una apertura sin negocio que no está en la
  lista.
- La base rechaza una fila que dice un negocio distinto del dueño de su
  aviso.
- La base pone en cada fila la cuenta de su postulación, aunque la puerta
  mande otra, y solo deja cambiarla para vaciarla al olvidar.
- La revisión de un reporte por el equipo toca solo lo del negocio
  reportado.
- Las pruebas de las puertas de hoy pasan sin cambiar lo que entregan.
- Con el volumen de tres años, la lectura de las postulaciones de un aviso
  cuesta lo mismo que hoy, medido.
- BD-14 y `../../../modulos/empleo.md` dicen el límite nuevo.

## Dudas

Ninguna.

## Aclaraciones

- ¿Dentro de una puerta del negocio, quien la usa ve también lo propio (su
  postulación a otro negocio)? No: dentro del negocio actúa solo como el
  negocio. FE, 2026-12-09.
- ¿Una puerta del negocio ve los bloqueos de la persona? Solo si bloqueó a
  ese negocio: dos puertas lo revisan antes de escribirle o proponerle una
  entrevista, y deben entregar lo mismo que hoy. Los demás, no. Lo dice el
  código de hoy; corregido al aclarar. FE, 2026-12-09.
- ¿Y sus silencios? No: ninguna puerta del negocio los usa, y un rol de
  puertas tiene solo lo que usan sus puertas (BD-14). FE, 2026-12-09.
- ¿La puerta vale para el negocio de cuando se abrió o para el del momento?
  Para el de cuando se abrió, y solo mientras siga firmado: si cambia, deja
  de valer. Si se abre dos veces, manda la última. Falla cerrado, como el
  contexto firmado. FE, 2026-12-09.
- ¿Una persona olvidada sigue en las postulaciones del negocio? Igual que
  hoy: su postulación sigue siendo del aviso, sin su cuenta, y el negocio la
  ve como hoy. FE, 2026-12-09.
- ¿Dónde vive la lista de las aperturas sin negocio? En la revisión
  automática, como las demás reglas de BD-14. No es un dato del negocio: no
  varía por cliente, país ni plan. FE, 2026-12-09.
- ¿La revisión de un reporte por el equipo abre sin negocio? No: ya abre con
  el negocio del aviso reportado firmado, así que pasa a ser una puerta de ese
  negocio y la lista queda en tres (en cuatro desde que R13 sumó las cifras del equipo, cambio del 20-dic-2026). Con cien mil negocios, un error en ella
  toca a lo más el negocio reportado. Lo encontró el plan. FE, 2026-12-09.
- ¿Cómo sabe la base de qué negocio es cada fila? Cada fila lo guarda, atado
  por la base al dueño del aviso. Se descartó preguntarlo al dueño del aviso
  en cada lectura: cuesta más por lectura, sería la única regla del sistema
  que cruza tablas, y cambiar de idea con 280 millones de filas cuesta horas
  de relleno. Hoy, sin datos reales, cuesta una migración. El análisis y lo
  medido, en el plan. FE, 2026-12-09.
- ¿La base le oculta a la persona el negocio guardado en sus filas? No. La
  clase persona le deja leer su fila entera, y ocultar una columna cambia dos
  reglas del revisor para cuidar poco: el id no dice el nombre, y solo lo
  tiene de los negocios a los que postuló. Ninguna respuesta suya lo trae.
  FE, 2026-12-09.
- ¿Atar la cuenta de cada fila a la de su postulación va en esta ronda? Sí:
  el disparador que copia el negocio desde la postulación copia también la
  cuenta, en las mismas tablas y la misma migración. Se descartó una clave
  entre tablas: al olvidar, la base vacía la postulación antes que su
  historia, y la clave lo rechazaría. Se descartó una ronda propia: otra
  migración sobre las mismas tablas. Lo notó el arquitecto al planear. FE,
  2026-12-09.
- ¿Qué cambió después de la revisión adversaria? Cuatro cosas, porque las
  pruebas mostraron que lo planeado dejaba huecos. La puerta del negocio hace
  solo lo que hacen sus puertas: con una regla para todo, una puerta de A con
  un error levantaba el bloqueo que la persona le puso a A. Cada fila queda
  atada a su postulación: un mensaje no pasa a la conversación de otra
  persona. Olvidar o retirar con una puerta abierta y no cerrada no empieza
  (CV099): antes respondía «olvidada» y dejaba lo de la persona a la vista
  del negocio. Y la migración traba todo lo suyo al empezar: quien postula en
  ese momento espera, en vez de perder su postulación. El porqué, en el plan,
  decisiones 12 a 15. Propuesto al implementar, 2026-12-09; lo aprueba quien
  une su solicitud.
- (Cambio del 20-dic-2026) Son cuatro las aperturas sin negocio, no tres: R13 sumó la cuarta, `empleo.cifras_de_talento`, las cifras del equipo de Coddvisor (RF-TAL-24), que solo devuelve sumas y nunca una fila. Donde este documento dice «tres», era lo cierto cuando se escribió. La lista vigente es `APERTURAS_SIN_NEGOCIO` de `paquetes/base/verificador.ts`. Lo que no cambia: lo que decidió esta ronda.
