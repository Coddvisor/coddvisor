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
esta ronda cambia lo que ella deja. No repara datos: puede unirse antes o
después de que la solicitud 4 de R9 migre la base de prueba.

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
   postulaciones a los avisos de ese negocio y lo que cuelga de ellas: la
   conversación, las entrevistas, su historia y el celular que vio. Nada más
   de la persona: ni su perfil, ni a quién bloqueó, ni lo que silenció, ni
   sus operaciones. Las nueve puertas del negocio de hoy entregan lo mismo que
   hoy.
2. **Abrir sin negocio es la excepción, y está escrita.** Hoy cuatro
   aperturas no son de un negocio: la revisión de un reporte por el equipo,
   retirar una postulación, olvidar a una persona y anonimizar lo vencido.
   Siguen viendo todo lo de la persona, como hoy. Cada una dice al abrir que
   es sin negocio, y una revisión automática frena una quinta que no esté en
   la lista.
3. **Una apertura que no dice para quién es no abre.** Si una puerta pide
   abrir para un negocio y la conexión no trae un negocio firmado, la base la
   rechaza. No abre todo por defecto.
4. **Leer lo propio cuesta lo mismo que hoy.** Con el volumen de tres años
   (unos 36 millones de postulaciones, `../r8-cerrar-un-aviso/plan.md`),
   comprobar que cada fila es del negocio no hace más lenta la lectura de un
   aviso. El plan lo mide.
5. **Lo escrito dice el límite nuevo.** BD-14 y la página de empleo dejan de
   nombrar este hueco y nombran las cuatro aperturas sin negocio.

## Lo que cumple

- **RNF-SEG-01**: un negocio no ve las postulaciones ni las conversaciones de
  otro, también dentro de las puertas y en la base real.
- **RF-TAL-10**: el negocio solo ve a quien le postuló. Suma un caso: la
  puerta que olvida el filtro de su negocio recibe solo lo de sus avisos.
- **BD-14**: la puerta firmada deja de ser una salida sin límite de la
  seguridad por fila.

## Fuera de alcance

- **Atar las cuatro aperturas sin negocio a un aviso o a una persona.** Se
  descartó al especificar: cambia trabajos delicados, como olvidar y
  anonimizar, y agranda la ronda. Siguen cuidadas por su propio filtro y por
  sus pruebas.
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
- Una puerta del negocio no ve el perfil, los bloqueos, los silencios ni las
  operaciones de la persona.
- La base rechaza una apertura para un negocio cuando la conexión no trae un
  negocio firmado.
- La revisión automática frena una apertura sin negocio que no está en la
  lista.
- Las pruebas de las puertas de hoy pasan sin cambiar lo que entregan.
- Con el volumen de tres años, la lectura de las postulaciones de un aviso
  cuesta lo mismo que hoy, medido.
- BD-14 y `../../../modulos/empleo.md` dicen el límite nuevo.

## Dudas

Ninguna.

## Aclaraciones
