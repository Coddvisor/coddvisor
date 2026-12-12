# R14 La Ficha RUC prueba que quien publica maneja el negocio

Autor: FE
Fecha: 2026-12-11
Cumple: RNF-SEG-07, RF-TAL-04
Aprobó: FE, 2026-12-11
En pausa: 2026-12-11

**En pausa desde el 11-dic-2026.** No hubo una Ficha RUC real para la
primera tarea (T1), y la Ficha obligatoria salió de los requerimientos:
RF-TAL-26 se descartó y lo que pedía de seguridad quedó como no funcional, en
RNF-SEG-07 (`../../../requerimientos/RNF-SEG.md`). Lo que sigue es lo que se
aprobó antes de la pausa, y no se construye así. Para retomarla se vuelve a
`/especificar` en modo cambio, con una Ficha real a la vista: lo funcional
tendrá un código nuevo, porque RF-TAL-26 no se vuelve a usar. Sus «Cumple»
nombran RNF-SEG-07 para que el plan siga en regla, pero ningún requerimiento
de hoy pide el plazo, la pausa, el cargo ni la subida que describen sus
tareas. Mientras esté en pausa, el gancho y la revisión «Plan antes del
código» no dejan construirla con este plan (`../LEEME.md`).

## Para qué

Hoy, para publicar, basta un RUC activo y habido (RF-TAL-04). Eso prueba que el
RUC existe, no que quien escribe maneje el negocio. El RUC de una panadería y
sus representantes legales se leen en la consulta pública de SUNAT. Alguien
puede copiarlos, abrir el negocio a su nombre en Talento y publicar un aviso
creíble para cobrarle a quien postula un «uniforme» o citarlo a un lugar que
no es la panadería.

Ejemplo: Rosa tiene la Panadería Trigo Dorado. Un estafador copia su RUC y
publica «Ayudante de panadería, S/ 1,500». Con esta ronda, ese aviso dura como
mucho un mes: si nadie sube la Ficha RUC que se baja con la clave de SUNAT de
la panadería, sus avisos se pausan. Rosa, en cambio, entra a SUNAT con su
propia clave, baja la Ficha, la sube en Talento en tres minutos y sigue
publicando con la insignia «Ficha RUC enviada desde SUNAT».

Las decisiones y su porqué: `../../propuestas/talento-verificacion-gratuita.md`,
decidida el 10-dic-2026 (#333, #335, #336 y #340). La investigación de las
pruebas gratuitas que existen en el Perú está en esa propuesta: la Ficha RUC es
la única gratuita, para el negocio y para Coddvisor, que prueba que se maneja
el RUC sin entregar la clave.

## Quién lo usa

- **El dueño del negocio** (RF-TAL-02), o quien tiene permiso para publicar
  (RF-TAL-18), que sube la Ficha y ve cuántos días le quedan.
- **Quien abre el negocio con un cargo de apoyo** (un administrador, el
  contador), que sube la Ficha para que su primer aviso salga.
- **Quien busca trabajo**, que ve la insignia en el aviso y deja de ver los
  avisos del negocio que no la envió a tiempo.
- **El equipo de Coddvisor**, que ve en la cola qué negocios tienen el plazo
  vencido, extiende un plazo con su motivo y no aprueba el primer aviso de un
  cargo de apoyo sin la Ficha. No revisa cada Ficha a mano: la revisión es
  automática.

## Lo que hace

1. **Subir la Ficha.** Mi negocio le muestra los pasos para bajar la Ficha RUC
   en SUNAT con la clave del negocio, y un botón para subirla desde el celular
   o la computadora. La sube el dueño o quien tiene permiso para publicar; un
   vendedor no. Talento nunca pide la clave de SUNAT, ni el DNI, ni una foto
   de un documento.
2. **La Ficha se revisa sola.** Talento comprueba tres cosas: que la firma sea
   de SUNAT, con un certificado vigente, que la Ficha sea del RUC del negocio y
   que se haya emitido en las últimas 72 horas. Si las tres se cumplen, anota
   el resultado, la fecha y quién la subió, y descarta el documento. Si alguna
   falla, no cambia nada y quien la subió lee por qué: «es de otro RUC», «no
   tiene la firma de SUNAT» o «es de hace más de 72 horas». Solo se revisa un
   PDF firmado: otro archivo, o uno más grande que el tope, se rechaza sin
   leerlo.
3. **El cargo de quien abre el negocio.** Al abrir el negocio (RF-TAL-02), la
   persona dice su cargo. Los que firman por el negocio (titular, gerente,
   representante legal, socio) siguen como hoy. Los de apoyo (administrador,
   encargado, jefe de personal, contador, otro) también publican su primer
   aviso, que espera en la cola del equipo como el de todos, pero el equipo no
   lo aprueba sin la Ficha: la Ficha muestra que maneja el RUC con permiso del
   dueño. El cargo lo ve solo el equipo.
4. **El plazo.** Corre desde que el negocio nace, al publicar su primer aviso.
   Un negocio que ya existía cuando empezó la regla cuenta su plazo desde ese
   día. Mientras corre, el negocio publica como siempre y su inicio le dice
   cuántos días le quedan; en la última semana, el aviso es urgente.
5. **El equipo puede extender el plazo**, con segundo paso, una fecha nueva y
   su motivo, por ejemplo si SUNAT no le deja bajar la Ficha a un negocio.
   Queda anotado quién, cuándo y por qué. Una extensión nueva se anexa; no
   borra la anterior. Si el negocio ya tenía avisos pausados por la Ficha,
   vuelven solos.
6. **Si vence sin la Ficha, sus avisos se pausan.**
   - Nadie los ve en la lista pública ni puede postular.
   - Quien ya postuló sigue esperando, y el negocio le puede responder.
   - El vencimiento de cada aviso sigue corriendo.
   - El negocio no puede publicar, renovar ni volver a publicar: lee que falta
     la Ficha y dónde enviarla.
7. **Cuando llega la Ficha, vuelven solos.** Los avisos pausados por esta regla
   vuelven a la vista, sin gastar publicaciones del mes. Los que vencieron
   mientras tanto quedan vencidos. Un aviso pausado por el RUC (RF-TAL-04)
   sigue con la regla de RF-TAL-04: lo reanuda el negocio cuando el RUC vuelve
   a estar activo y habido.
8. **La insignia dice lo que se probó.** Con la Ficha, el negocio pasa de «RUC
   activo y habido» a «Ficha RUC enviada desde SUNAT». La explicación de la
   insignia dice que prueba que se maneja el RUC en SUNAT, y no quién es la
   persona. El RUC que empieza con 10 sigue sin salir en lo público.
9. **Nadie sale más arriba por verificar.** La Ficha no cambia el orden de la
   lista ni los cupos.
10. **El régimen no importa.** Un negocio del Nuevo RUS, del Régimen Especial,
    del Régimen MYPE Tributario o del General sube la misma Ficha. Talento no
    pregunta el régimen.

## Lo que cumple

- **RF-TAL-26**, nuevo en esta ronda. Entra a la ola 5, que está abierta: lo
  aprueba un administrador del repositorio y suma a la estimación de la ola en
  `../../../bases/07-primer-alcance.md`. (Descartado el 11-dic-2026: hoy
  cumple RNF-SEG-07, como dice «En pausa», arriba.)
- **RF-TAL-04** no cambia su regla, pero convive con una segunda razón de pausa:
  un aviso puede estar pausado por el RUC, por la Ficha o por las dos, y cada
  una se levanta con su regla.
- **RF-TAL-02** cambia: quien abre el negocio dice su cargo, y ese día empieza
  su plazo.
- **RF-TAL-06** cambia: el primer aviso de un negocio que abrió un cargo de
  apoyo no se aprueba sin la Ficha.

## Fuera de alcance

- **La firma con DNI electrónico** (nivel 3, opcional). Decidida, pero para
  pocos: va en una ronda propia. Sus requerimientos se escriben cuando entre a
  una ola.
- **Las señales sin RUC.** Solo sirven cuando se abra el camino sin RUC, que al
  abrir Talento está cerrado (`../../propuestas/talento.md`, 30-nov-2026).
- **Bajar el tope de avisos activos mientras corre el plazo.** Se decidió no
  hacerlo todavía: primero se mide con la lectura del primer aviso (RF-TAL-06)
  y los reportes (RF-TAL-17).
- **Avisar por fuera de Talento** (correo o WhatsApp) que el plazo vence. No hay
  un proveedor contratado: el dueño lo ve en su inicio.
- **Revisar de nuevo la Ficha** pasado un tiempo. Una vez subida, vale mientras
  el RUC siga activo y habido.
- **Recibir la Ficha por correo** desde SUNAT. Se decidió que solo se sube: lo
  que prueba que es real es la firma de SUNAT, no el correo.
- **La cola de sugerencias de cargos** del prototipo («Otro cargo» que se
  suma a la lista). En el sistema, «otro» cuenta como cargo de apoyo.
- **Cambiar el cargo** después de abrir el negocio, o pedirlo a los
  integrantes invitados (RF-TAL-18), que ya los invitó el dueño.

## Terminado cuando

- Pasan las pruebas de cada caso de RF-TAL-26 sobre PostgreSQL, con la de dos
  Fichas a la vez y la del trabajo de fondo repetido.
- Con una Ficha real de SUNAT, y una de un negocio del Nuevo RUS, la revisión
  automática la acepta. Con una Ficha alterada, de otro RUC o vieja, la rechaza.
  La primera tarea baja una Ficha real para ver su firma.
- El prototipo y la maqueta hacen lo mismo que el sistema: subir la Ficha (el
  prototipo hoy muestra un correo de un solo uso y cambia a subirla), el
  plazo, la pausa, la vuelta, la insignia y el cargo de apoyo.
- Un dueño sin ayuda entiende en Mi negocio qué tiene que subir, de dónde lo
  baja, y que nadie le pedirá su clave.

## Dudas

Ninguna. Las tres que tenía se resolvieron en Aclaraciones.

## Aclaraciones

- ¿Por dónde llega la Ficha: correo desde SUNAT, subirla, o las dos? Solo se
  sube en Mi negocio. Lo que prueba que es real es la firma de SUNAT dentro del
  PDF. FE, 2026-12-11.
- ¿La regla del cargo de apoyo queda solo en el prototipo o entra al sistema?
  Entra al sistema: quien abre el negocio dice su cargo. FE, 2026-12-11.
- Sin datos del titular, ¿cómo confirma el equipo que un cargo de apoyo puede
  publicar? Le pide la Ficha: su primer aviso no se aprueba sin ella. FE,
  2026-12-11.
- ¿Quién puede extender el plazo? Una persona del equipo, con segundo paso, una
  fecha nueva y su motivo. FE, 2026-12-11.
- ¿Desde cuándo corre el plazo: desde que nace el negocio o desde que sale su
  primer aviso? Desde que nace, al publicar su primer aviso. FE, 2026-12-11.
- ¿Quién del negocio puede subir la Ficha? El dueño y quien tiene permiso para
  publicar; un vendedor no. FE, 2026-12-11.
- Un archivo que no es un PDF firmado, o uno enorme: se rechaza sin leerlo, con
  un tope de tamaño en la política (lo piden las bases: un dato, no un número en
  el código). FE, 2026-12-11.
- Cuando SUNAT cambie el certificado con que firma: los certificados que se
  reconocen son un dato del país, con su vigencia; una Ficha firmada con uno
  vencido no vale. FE, 2026-12-11.
- Si el equipo extiende el plazo de un negocio que ya tenía avisos pausados por
  la Ficha, ¿vuelven solos? Sí, igual que cuando llega la Ficha. Apareció al
  planear. FE, 2026-12-11.
- «Antes de planear la revisión, se baja una Ficha real» pasa a ser la primera
  tarea de la ronda: el plan se detiene ahí si la Ficha no trae una firma que
  se pueda revisar. Apareció al planear. FE, 2026-12-11.
- ¿La Ficha RUC sigue obligatoria sin una Ficha real para la primera tarea?
  No: sale de los requerimientos funcionales, queda como no funcional en
  RNF-SEG-07 y la ronda queda en pausa. RF-TAL-02 y RF-TAL-06 vuelven a como
  estaban, sin el cargo. FE, 2026-12-11.
- ¿Cómo se hace cumplir la pausa? La especificación lleva «En pausa:
  2026-12-11» en su cabecera: el gancho y la revisión «Plan antes del código»
  no dejan construir esta ronda con su plan mientras esté. FE, 2026-12-12.
