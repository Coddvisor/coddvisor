# R10 Los cimientos de la base, antes de migrar

Autor: FE
Fecha: 2026-12-09
Cumple: RNF-SEG-01, RF-TAL-02, RF-TAL-05, RF-TAL-06, RF-TAL-07, RF-TAL-11, RF-TAL-13, RF-TAL-14, RF-TAL-16, RF-TAL-17, RF-TAL-20, RF-TAL-21, RF-TAL-22, BD-03, BD-08, BD-11, BD-13, BD-14, BD-15, RF-NEG-03
Aprobó: FE, 2026-12-09

## Para qué

La revisión de la base del 9-dic-2026
(`../../propuestas/talento-revision-de-la-base.md`) encontró seis cosas que
arreglar antes de que una base real reciba datos. La más grave: en la base
real, las puertas por donde cada negocio y cada persona leen y escriben se
saltan la regla de «cada uno ve solo lo suyo». Ahí la única barrera es el
filtro que escribió quien programó cada consulta. Las pruebas no pueden ver
si falta, porque en ellas la regla sigue puesta.

Hoy ninguna migración llegó a una base real, así que cada arreglo cuesta una
migración nueva. La solicitud 4 de R9 migra la base de Talento.
Desde ese día, cada arreglo es una reparación sobre una base con datos, quizá
de personas reales. Por eso esta ronda se une antes.

Ejemplo: Ana postuló a la Panadería Trigo Dorado y a una bodega de su
distrito. Mañana alguien cambia Mis postulaciones y se le escapa el filtro de
la cuenta. Hoy las pruebas pasan, y en la base real Ana vería las
postulaciones de todas las personas. Después de esta ronda, la base misma se
lo impide, y una prueba lo nota antes de unir el cambio.

La decisión y su porqué: `../../propuestas/talento.md`, «Lo que se decidió el
9 de diciembre de 2026: los cimientos antes de migrar». Lo que se decidió al
aclararla, en la misma propuesta: «los cimientos de la base (R10)».

## Quién lo usa

- **Casi nadie lo ve en pantalla.** Solo cambia lo que lee quien llega con
  un RUC que ya usa otro negocio (punto 9). Lo sienten los negocios y las personas: lo de cada uno queda
  protegido por la base, no solo por el programa.
- **El equipo de Coddvisor en la cola** (RF-TAL-06 y RF-TAL-17), que lee sus
  casos con palabras que dicen lo que pasó.
- **Quien construye**, que lee cada función de la base en su versión vigente,
  en un solo lugar, y ve en cada solicitud qué cambió de verdad.
- **Quien lee RF-TAL**, que encuentra escrita cada regla que la base hace
  cumplir.

## Lo que hace

1. **Las puertas no se saltan la regla de cada uno.** Cada función que
   atiende a un negocio o a una persona corre con un permiso que no puede
   saltarse la seguridad por fila, también en la base real (BD-14). Cada área
   tiene el suyo: el núcleo, las cuentas y empleo, y ninguna toca lo de otra
   sin una función de esa área. Las pruebas corren la base como correrá la
   base real: en una tabla con seguridad por fila, si una consulta olvida su
   filtro, la prueba falla. En las demás (las de control, las comunes y los
   catálogos), la red sigue siendo la prueba de salida. Una revisión
   automática lo exige a toda puerta nueva, también a las de R8. Vale para los
   dos productos, porque las cuentas son de los dos.
2. **La base rechaza un aviso imposible**, aunque el programa se equivoque:
   un aviso rechazado sin su motivo (RF-TAL-06), y uno publicado o pausado
   sin fecha de publicación o de vencimiento.
3. **Un reporte no se nota en el aviso.** Hoy, cuando alguien reporta un
   aviso, la base deja una marca en la fila del aviso, en su cara pública y en
   el motivo. Quien lee esas filas sabe que hubo un reporte, cuándo y por qué.
   Si el negocio rechazó a alguien un minuto antes, puede deducir quién
   reportó. Después de esta ronda, reportar no deja marca en nada que lea el
   negocio (BD-03, RF-TAL-17), y una revisión automática lo vigila.
4. **Lo vencido no pesa.** Con 100 000 negocios que publican un aviso al mes,
   en tres años hay unos 3,6 millones de avisos, más del 95 % vencidos. La
   lista pública (RF-TAL-07) y el vaciado de lo vencido (RF-TAL-20) leen solo
   lo que todavía les toca, no toda la historia.
5. **Los tramos del plan de un negocio no se cruzan.** Hoy pueden convivir un
   tramo de enero y otro del 15 de enero al 15 de febrero, y la base elige uno
   sin avisar. Lo cobrado dejaría de coincidir con lo que el negocio puede
   publicar (RF-TAL-05). Toca los dos productos.
6. **Lo menor, ahora que cuesta poco:**
   - toda relación con una persona tiene su índice, y la prueba de índices
     también revisa lo de las personas (BD-11);
   - la cuenta de quien reporta lleva la marca de dato personal (BD-13);
   - los nombres que no dicen qué guardan se corrigen (BD-08), los 32 de los
     dos productos (18 al especificar y 14 que llegaron después; cambios del
     12 y del 14-dic-2026): los sí o no con su prefijo, las fechas con `fecha_`, y
     quién canceló una entrevista con un nombre que no se confunda con una
     cuenta. BD-08 acepta además `_desde` y `_hasta` en el instante que abre
     o cierra una vigencia. Hoy es cambiar un nombre; con datos, cada cambio
     pide dos migraciones;
   - una persona olvidada queda escrita de una sola manera en todo lo suyo
     (RF-TAL-16): hoy su postulación sigue `activo` y sus entrevistas y
     mensajes pasan a `eliminado`. Lo mismo vale para la postulación que el
     vaciado de lo vencido deja vacía (RF-TAL-20).
7. **La cola del equipo usa sus palabras** (RF-TAL-17). Desestimar un reporte
   se guarda como desestimado, y retirar el aviso, como retirado por el
   equipo. Hoy se guardan al revés, como «aprobada» y «rechazada», y
   «retirada» quiere decir que el negocio cerró su aviso. Un reporte de
   avisos retirados contaría los que cerró el negocio.
8. **El «día» de los reportes es el del calendario del país** para los dos
   topes de RF-TAL-17, como ya cuentan las lecturas: en el Perú empieza a la
   medianoche de Lima. Hoy el tope por cuenta mira las últimas 24 horas, y el
   tope por aviso, el día UTC, que en el Perú empieza a las 7 de la noche.
9. **Un RUC, un negocio.** Un RUC tiene un solo negocio activo en cada país.
   Así nadie multiplica las publicaciones del plan (RF-TAL-05) ni vuelve a
   empezar con otro negocio después de que el equipo le retira un aviso.
   Quien llega con un RUC que ya usa otro negocio lee que le pida a su dueño
   que lo invite (RF-TAL-18). Toca los dos productos. Si quien lo registró
   primero no es de esa empresa, el dueño real necesita reclamarlo: ese
   camino va antes de abrir, en su propia ronda.
10. **RF-TAL escribe cada regla que la base hace cumplir**, con su caso y su
    prueba. Hoy la base las cumple y sus pruebas existen, pero quien lee solo
    RF-TAL no sabe que están:
    - la entrevista es en el local o por llamada (RF-TAL-14);
    - el celular se ve hasta 24 horas después de la entrevista, y cada vez que
      el negocio lo ve queda anotada (RF-TAL-11). RF-TAL-11 deja de decir
      «De fábrica: nada», porque esas 24 horas son una política con su valor;
    - el tope de mensajes por día, y silenciar y bloquear (RF-TAL-13);
    - tres cancelaciones de entrevistas aceptadas llevan al negocio a la cola
      del equipo (RF-TAL-14).
11. **RF-TAL-21 y RF-TAL-22 tienen su prueba.** Son los principios 2 y 6 de
    Talento, y hoy no se comprueban. La guía del ensayo de salida deja de
    decir «22 de 22».
12. **La foto del esquema.** Un archivo dice cómo queda la base después de
    todas las migraciones: cada tabla con sus reglas y cada función en su
    versión vigente. Lo escribe una herramienta, y una prueba falla si alguien
    lo edita a mano o se olvida de rehacerlo. Hoy, para saber qué hace
    publicar un aviso, hay que encontrar la última de sus cinco versiones. No
    se edita ninguna migración unida (BD-15).

## Lo que cumple

- **RNF-SEG-01**: cada negocio ve solo lo suyo también dentro de las puertas,
  en la base real, y una prueba lo nota.
- **RF-TAL-17**: la cola del equipo con sus palabras, el «día» de los dos
  topes en el calendario del país, y un reporte que no se nota en el aviso.
- **RF-TAL-11, RF-TAL-13 y RF-TAL-14** suman los casos de las reglas que la
  base ya hace cumplir. RF-TAL-11 cambia su «De fábrica».
- **RF-TAL-21 y RF-TAL-22**: sus primeras pruebas.
- **RF-TAL-05**: los tramos del plan no se cruzan.
- **RF-TAL-06**: un aviso rechazado siempre lleva su motivo.
- **RF-TAL-07 y RF-TAL-20**: lo vencido no pesa en la lista ni en el
  vaciado.
- **RF-TAL-16**: lo de una persona olvidada, escrito de una sola manera.
- **BD-03, BD-08, BD-11, BD-13 y BD-14**: los arreglos de las reglas de la
  base. **BD-15**: la foto no edita la historia.
- **RF-TAL-02** y **RF-NEG-03** cambian: un RUC, un negocio. RF-NEG-03 es de
  la ola 0, que está abierta: lo aprueba un administrador del repositorio y
  recalcula la estimación de la ola.

## Fuera de alcance

- **Los motivos del equipo para retirar un aviso.** Hoy ninguno es «posible
  trata» ni «pide datos que no debe pedir». Espera al abogado: qué lee el
  negocio cuando el equipo retira su aviso por posible trata (pregunta 2 de la
  revisión).
- **Que el equipo vea las postulaciones de un aviso reportado** (RF-TAL-06).
  Hoy no las ve nunca, que es más estricto que el requerimiento. Llega cuando
  el equipo las necesite.
- **Partir las lecturas anotadas por fecha.** Serán unos 550 millones de filas
  en tres años, pero con los datos del ensayo pesan poco, y partirlas con
  pocas filas cuesta casi lo mismo antes o después del ensayo. Sigue en «La
  lista para abrir».
- **Lo que RF-TAL ya pide y la base todavía no hace** (RF-TAL-05, 08, 12 y
  15). Lo trae R8.
- **Juntar las 22 migraciones en una sola.** Se descartó: rompe «una
  migración unida no se edita» (BD-15), y la foto da la misma lectura.
- **El reclamo del RUC por su dueño real** (punto 9). Hoy nadie comprueba
  que quien registra un RUC sea de esa empresa, y con esta ronda quien llega
  primero deja fuera al dueño. Va antes de abrir, en su propia ronda («La
  lista para abrir»). Mientras tanto, el ensayo usa RUC de sus participantes
  o inventados, y un reclamo se resuelve fuera del sistema.
  (Cambio del 20-dic-2026, a aprobar por la fundadora. Fuente: su respuesta,
  el 20-dic-2026, a la pregunta sobre el reclamo del RUC de la auditoría de ese
  día; la respuesta no está escrita en ningún otro documento del repositorio,
  esta nota es su primer registro. Lo que ella respondió: al abrir, el equipo
  lo resuelve a mano, pero con el pedido guardado en el sistema en una cola,
  con quién lo pidió, cuándo y qué documento mostró, para que quede anotado; si
  pasan de unas 20 solicitudes al mes, se pasa a plazos automáticos. Esa cola
  no tiene todavía ronda unida: su especificación (R27) está en la solicitud
  #567, en borrador, que también pone al día la fila de R21. Hasta que se una,
  vale la frase de arriba: un reclamo se resuelve fuera del sistema. Si se une,
  manda R27, y esta nota queda solo como el registro de la respuesta.)
- **La seguridad por fila en las tablas de control con datos de un
  negocio** (los reportes, las lecturas anotadas, las revisiones del
  equipo). Ahí la única red es la prueba de salida. Si llevan la regla o
  cambian de clase se decide aparte, antes de abrir («La lista para abrir»).
- **Lo que el plan de R9 deja para antes de abrir**: la escala de la revisión
  del RUC, cambiar el secreto del repartidor y el freno por IP de los
  reportes.

## Terminado cuando

- Con la base corrida como la real, una prueba falla si una puerta olvida el
  filtro de su negocio o de su persona en una tabla con seguridad por fila, y
  pasa con todas las puertas de hoy.
- La revisión automática frena una puerta nueva que puede saltarse la
  seguridad por fila, y una relación que deja ver un reporte en el aviso.
- La base rechaza un aviso imposible y dos tramos cruzados del plan, aunque
  el programa lo intente.
- Con el volumen de tres años, la lista pública y el vaciado de lo vencido no
  recorren lo vencido.
- La foto del esquema está en el repositorio, y su prueba falla si no
  coincide con las migraciones.
- El informe por ola dice que RF-TAL-21 y RF-TAL-22 tienen su prueba.
- Lo que costaría una reparación con datos está unido antes de que la
  solicitud 4 de R9 migre la base de Talento: todo, salvo el tope de lo
  vencido (solo agrega) y las pruebas de RF-TAL-21 y RF-TAL-22 (no tocan la
  base), que pueden ir antes o después.

## Dudas

Ninguna: se aclararon el 9-dic-2026.

## Aclaraciones

- ¿Un RUC, un negocio? Sí: un solo negocio activo por RUC y país. Quien
  llega con un RUC ya usado lee que le pida a su dueño que lo invite
  (RF-TAL-18). Toca también el sistema (RF-NEG-03). FE, 2026-12-09.
- ¿El «día» de los dos topes de reportes es el del calendario del país? Sí,
  como ya cuentan las lecturas: en el Perú empieza a la medianoche de Lima.
  FE, 2026-12-09.
- Deducido al especificar, sin preguntar, y confirmado por FE el 2026-12-09:
  - una persona olvidada queda `eliminado` en todo lo suyo, también su
    postulación, porque RF-TAL-21 la saca de la lista del negocio y
    `eliminado` es lo que ya no se muestra. Deja de contar en los números del
    aviso;
  - las pruebas de RF-TAL-21 y RF-TAL-22 entran en esta ronda. No estaban en
    la lista de la revisión, pero son cimientos: sin ellas la ola 5 no
    cierra;
  - partir las lecturas anotadas queda fuera, por lo que dice «Fuera de
    alcance».
- Al planear, FE decidió el 2026-12-09:
  - las puertas tienen tres dueños, uno por área (núcleo, cuentas y empleo),
    y no uno solo: así una puerta de avisos con un error no lee la llave que
    firma quién es cada negocio ni se hace dueña de uno ajeno;
  - la promesa del punto 1 vale para las tablas con seguridad por fila, y se
    corrige aquí. Si las tablas de control con datos de un negocio llevan la
    regla se decide aparte, antes de abrir;
  - el reclamo del RUC por su dueño real va antes de abrir, en su propia
    ronda;
  - se corrigen los 18 nombres de los dos productos, y BD-08 acepta las
    vigencias;
  - los tramos del plan usan la extensión btree_gist, que Supabase ya trae;
  - el vaciado a los 730 días deja la postulación `eliminado`, como el
    olvido, y el aviso deja de contarla;
  - al aprobar el plan: la solicitud 4 de R9 espera solo lo que costaría una
    reparación con datos (las solicitudes 1, 2, 3, 4 y 6 de esta ronda), y no
    lo vencido ni las pruebas de RF-TAL-21 y RF-TAL-22.
- Al implementar la solicitud 6, en modo cambio, FE decidió el 2026-12-12:
  la regla BD-08, medida sobre `main`, marca 31 columnas, no 18. Las 13
  nuevas llegaron con migraciones unidas después del plan: los módulos del
  negocio, tesorería, el contador de visitas y el acceso entre sistemas. Se
  suman a la misma migración, por la misma razón de la decisión 11 del plan:
  con datos, cada nombre cuesta después dos migraciones, y una lista de
  excepciones es lo que esa decisión descartó.
- El 2026-12-14, otra vez en modo cambio, se suma la columna 32:
  `control.direccion_verificada.verificada`, que llegó con la primera
  entrevista por llamada después del cambio anterior. Por la misma razón; lo
  confirma quien une la solicitud que lo trae.
- El 2026-12-14, en modo cambio, el plan recoge lo que se supo al construir
  la solicitud 5 (#442):
  - la decisión 8 decía que bajar los días de un plan solo rompía la lista
    si se editaba su fila en vez de agregar otra con fecha, pero
    `configuracion.derecho` no tiene fecha: bajarlos es siempre cambiar la
    fila. Ahora dice que es un cambio planeado, con su prueba. Lo
    encontró `revisor-de-base`;
  - sin el derecho, la lista responde CV041 en vez de vaciarse en silencio;
  - `aviso_publicado_vence` no pasa a parcial, porque lo lee el panel del
    equipo, y el vaciado tiene su propio índice.
  Lo confirma quien une la solicitud que lo trae.
