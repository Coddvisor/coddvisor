# R14 La Ficha RUC prueba que quien publica maneja el negocio

Autor: FE
Fecha: 2026-12-11
Cumple: RF-TAL-24, RF-TAL-04
Aprobó: FE, 2026-12-11

## Para qué

Hoy, para publicar, basta un RUC activo y habido (RF-TAL-04). Eso prueba que el
RUC existe, no que quien escribe maneje el negocio. El RUC de una panadería y
sus representantes legales se leen en la consulta pública de SUNAT. Alguien
puede copiarlos, abrir el negocio a su nombre en Talento y publicar un aviso
creíble para cobrarle a quien postula un «uniforme» o citarlo a un lugar que
no es la panadería.

Ejemplo: Rosa tiene la Panadería Trigo Dorado. Un estafador copia su RUC y
publica «Ayudante de panadería, S/ 1,500». Con esta ronda, ese aviso dura como
mucho un mes: si nadie envía la Ficha RUC desde la cuenta de SUNAT de la
panadería, sus avisos se pausan. Rosa, en cambio, entra a SUNAT con su propia
clave, envía la Ficha en tres minutos y sigue publicando con la insignia
«Ficha RUC enviada desde SUNAT».

Las decisiones y su porqué: `../../propuestas/talento-verificacion-gratuita.md`,
decidida el 10-dic-2026 (#333, #335, #336 y #340). La investigación de las
pruebas gratuitas que existen en el Perú está en esa propuesta: la Ficha RUC es
la única gratuita, para el negocio y para Coddvisor, que prueba que se maneja
el RUC sin entregar la clave.

## Quién lo usa

- **El dueño del negocio** (RF-TAL-02), que envía la Ficha desde SUNAT y ve
  cuántos días le quedan.
- **Quien busca trabajo**, que ve la insignia en el aviso y deja de ver los
  avisos del negocio que no la envió a tiempo.
- **El equipo de Coddvisor**, que ve en la cola qué negocios tienen el plazo
  vencido. No revisa cada Ficha a mano: la revisión es automática.

## Lo que hace

1. **Una dirección de un solo uso.** Mi negocio le muestra al dueño una
   dirección de correo que sirve una sola vez y solo para su negocio, y los
   pasos para enviar la Ficha desde SUNAT. Talento nunca pide la clave de
   SUNAT, ni el DNI, ni una foto del documento.
2. **La Ficha se revisa sola.** Cuando llega, Talento comprueba tres cosas: que
   la firma sea de SUNAT, que la Ficha sea del RUC del negocio y que se haya
   emitido en las últimas 72 horas. Si las tres se cumplen, anota el
   resultado, la fecha y por qué puerta llegó, y descarta el documento. Si
   alguna falla, no cambia nada y el dueño lee por qué: «es de otro RUC», «no
   tiene la firma de SUNAT» o «es de hace más de 72 horas».
3. **El plazo.** Corre desde que el negocio nace, al publicar su primer aviso.
   Un negocio que ya existía cuando empezó la regla cuenta su plazo desde ese
   día. Mientras corre, el negocio publica como siempre y su inicio le dice
   cuántos días le quedan; en la última semana, el aviso es urgente.
4. **Si vence sin la Ficha, sus avisos se pausan.**
   - Nadie los ve en la lista pública ni puede postular.
   - Quien ya postuló sigue esperando, y el negocio le puede responder.
   - El vencimiento de cada aviso sigue corriendo.
   - El negocio no puede publicar, renovar ni volver a publicar: lee que falta
     la Ficha y dónde enviarla.
5. **Cuando llega la Ficha, vuelven solos.** Los avisos pausados por esta regla
   vuelven a la vista, sin gastar publicaciones del mes. Los que vencieron
   mientras tanto quedan vencidos. Un aviso pausado por el RUC (RF-TAL-04)
   sigue con la regla de RF-TAL-04: lo reanuda el negocio cuando el RUC vuelve
   a estar activo y habido.
6. **La insignia dice lo que se probó.** Con la Ficha, el negocio pasa de «RUC
   activo y habido» a «Ficha RUC enviada desde SUNAT». La explicación de la
   insignia dice que prueba que se maneja el RUC en SUNAT, y no quién es la
   persona. El RUC que empieza con 10 sigue sin salir en lo público.
7. **Nadie sale más arriba por verificar.** La Ficha no cambia el orden de la
   lista ni los cupos.
8. **El régimen no importa.** Un negocio del Nuevo RUS, del Régimen Especial,
   del Régimen MYPE Tributario o del General envía la misma Ficha. Talento no
   pregunta el régimen.

## Lo que cumple

- **RF-TAL-24**, nuevo en esta ronda. Entra a la ola 5, que está abierta: lo
  aprueba un administrador del repositorio y suma a la estimación de la ola en
  `../../../bases/07-primer-alcance.md`.
- **RF-TAL-04** no cambia su regla, pero convive con una segunda razón de pausa:
  un aviso puede estar pausado por el RUC, por la Ficha o por las dos, y cada
  una se levanta con su regla.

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
- **Revisar de nuevo la Ficha** pasado un tiempo. Una vez enviada, vale mientras
  el RUC siga activo y habido.

## Terminado cuando

- Pasan las pruebas de cada caso de RF-TAL-24 sobre PostgreSQL, con la de dos
  Fichas a la vez y la del trabajo de fondo repetido.
- Con una Ficha real de SUNAT, y una de un negocio del Nuevo RUS, la revisión
  automática la acepta. Con una Ficha alterada, de otro RUC o vieja, la rechaza.
- El prototipo, que ya lo muestra desde #335, y la maqueta hacen lo mismo que
  el sistema: el plazo, la pausa, la vuelta y la insignia.
- Un dueño sin ayuda entiende en Mi negocio qué tiene que enviar, desde dónde,
  y que nadie le pedirá su clave.

## Dudas

- [NECESITA ACLARACIÓN: ¿cómo llega la Ficha desde SUNAT? Antes de planear hay
  que bajar una Ficha real, también de un negocio del Nuevo RUS, y confirmar
  que SUNAT la envía por correo a cualquier dirección, desde qué remitente, si
  el correo viene firmado y si la firma de SUNAT se puede revisar sin una
  persona. Si SUNAT no la envía a cualquier dirección, el dueño la sube desde
  Mi negocio, y cambia el punto 1.]
- [NECESITA ACLARACIÓN: el prototipo deja que un cargo de apoyo (quien
  administra o lleva las cuentas) quede verificado con la Ficha sin la llamada
  del equipo. En el sistema real no hay cargos: quien abre el negocio es su
  dueño principal (RF-TAL-02) y no hay llamada. ¿Se deja la regla del cargo de
  apoyo solo en el prototipo, o el sistema real empieza a preguntar el cargo?]
- [NECESITA ACLARACIÓN: ¿quién puede extender el plazo de un negocio, por
  ejemplo si SUNAT no le envía la Ficha? La propuesta recomienda una persona
  del equipo, desde su cola, con el motivo anotado.]

## Aclaraciones
