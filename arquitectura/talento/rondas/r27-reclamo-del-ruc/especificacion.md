# R27 El dueño real de un RUC pide que le pasen su negocio

Autor: FA
Fecha: 2026-12-20
Cumple: RF-TAL-38, RF-TAL-02, RF-TAL-04, RF-TAL-05, RF-TAL-06, RF-TAL-10, RF-TAL-13, RF-TAL-14, RF-TAL-16, RF-TAL-17, RF-TAL-18, RF-TAL-20, RF-TAL-25, RF-TAL-35, RNF-SEG-07

> Aprobó: pendiente. Falta la aprobación de la fundadora: esta especificación
> y el requerimiento RF-TAL-38 se escribieron el 20-dic-2026 sobre lo que ella
> decidió ese día, y no tienen todavía las iniciales de quien aprueba. Cuando
> las tenga, la sesión que las reciba escribe la línea «Aprobó: XX, AAAA-MM-DD»
> en la cabecera y quita este párrafo.

## Para qué

Desde R10, un RUC tiene un solo negocio activo en cada país
(`../r10-cimientos-de-la-base/especificacion.md`, punto 9). Eso frena que
alguien multiplique sus publicaciones, pero deja un hueco: quien registra
primero el RUC de una empresa que no es suya publica con la insignia «RUC
activo y habido», y la dueña real, al llegar, lee que el RUC ya está
registrado y no tiene a dónde ir. El RUC y sus representantes se leen en la
consulta pública de SUNAT, así que cualquiera puede hacerlo.

Ejemplo: Rosa tiene la Panadería Trigo Dorado y todavía no sabe que Talento
existe. Un estafador copia su RUC, abre un negocio con él y publica «Ayudante
de panadería, S/ 1,500» para cobrarle un «uniforme» a quien postule. Cuando
Rosa llega, Talento le dice que ese RUC ya tiene un negocio. Hoy solo puede
pedirle al estafador que la invite. Con esta ronda, Rosa pide que le pasen su
negocio, baja su Ficha RUC de SUNAT con su propia clave, se la manda al equipo
de Coddvisor, y una persona del equipo le pasa el negocio.

La fundadora lo decidió el 20-dic-2026, y fija tres cosas: lo resuelve el
equipo a mano al principio, con una cola de pedidos; pasa a plazos
automáticos si los pedidos pasan de unos 20 al mes; y la prueba es la Ficha RUC.
Antes, R21 decía que «en las tandas se atiende fuera del sistema» y que la
ronda iba antes de abrir al público. Con esta ronda, las tandas ya lo atienden
dentro de Talento, con su cola y su registro. Lo que se decidió está en
`../../propuestas/talento.md`, «El camino para que el dueño real de un RUC lo
reclame».

**Lo que esta ronda es y no es.** Es un camino de excepción: se espera que
sea raro, y por eso se atiende a mano. No es una verificación de todos los
negocios, ni vuelve obligatoria la Ficha RUC. R14 («Verificar el negocio»)
sigue en pausa y esta ronda no la retoma: usa la misma Ficha como prueba, pero
no usa ninguna otra parte de R14 (ver «Lo que cumple»).

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: una insignia de «RUC activo y habido» en un negocio que no es de quien dice ser rompe lo que Talento promete, y la 4, la red, porque Rosa es un negocio que llega |
| 2. Cuánto gana | No aplica |
| 3. Costo en Básico | Unos pedidos al mes que lee una persona del equipo, unos 5 minutos cada uno [HIPÓTESIS: sin medir hasta leer una Ficha real y un pedido de verdad]. A 20 al mes, unas dos horas [HIPÓTESIS: sale de la misma cifra]. Pasado ese tope, el costo de la persona crece con cada pedido, y por eso existe el modo con plazo |
| 4. Sin que nadie explique | La pantalla donde Rosa lee que el RUC ya está registrado le ofrece los dos caminos con una frase cada uno, y el pedido le dice qué falta, qué sigue y qué pasa con el aviso que estaba escribiendo. Se comprueba con alguien sin contexto técnico |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | El número de pedidos del mes y cuántos pasaron, no pasaron o se derivaron. Sin persona ni negocio |
| 8. Qué ve otro negocio | Nada. El primero no lee quién pidió su RUC, y quien pide no lee quién lo registró |
| 9. Cortar una venta | No toca ventas. Un negocio que usa el sistema de gestión queda fuera de este camino a propósito |
| 10. Valores a mano | Ninguno: el modo, los 15 días, el tope de 20 al mes, las horas de la Ficha, los pedidos abiertos por cuenta, los días de actividad que frenan el pase por silencio y el formato del RUC son datos con fecha o del país |
| 11. Bonito y rápido | Una pantalla de pedido, un aviso en el inicio del primero y una parte aparte del panel con su cola. Usa componentes del catálogo y no suma peso a la lista de avisos (RF-TAL-27) |
| 12. Asusta o promete | No promete un plazo de respuesta. Dice qué falta, no lo que le pasaría a Rosa |
| 13. Trae o retiene | Retiene: un negocio real que se va porque su RUC está tomado es un negocio perdido |

## Quién lo usa

- **La dueña real de un RUC** (Rosa), que llegó a Talento y lee que su RUC ya
  tiene un negocio. Tiene su cuenta de Google y puede bajar su Ficha RUC de SUNAT.
- **Quien registró primero** (el primero). Puede ser un estafador, o puede ser su
  contador o un administrador que lo hizo con su permiso. La ronda no lo juzga.
- **El equipo de Coddvisor**: la persona con la parte «reclamos de un RUC» del
  panel y el segundo paso (RF-TAL-25), que lee el pedido y la Ficha, y decide.
  De fábrica la parte es solo del rol de administrar, no del de revisar: pasar
  un negocio es más que leer un aviso, y quien se suma al equipo por un pedido
  (RF-NEG-12) nunca la recibe. (Cambio del 23-dic-2026, R44: antes decía «desde el
  panel»; ahora también se suma por invitación, y ahí «Administra» sí la trae.)
- **Un administrador del repositorio**, que cambia el modo entre «a mano» y
  «con plazo» cuando el panel avisa que pasaron del tope.

## Lo que hace

1. **Una segunda salida donde hoy hay una.** Quien intenta abrir su negocio con
   un RUC que ya tiene uno lee dos caminos: «Mi negocio ya existe y me invitan»
   (RF-TAL-18) y «Este RUC es de mi negocio y lo registró otra persona».
   Ninguno le dice quién lo registró, ni su correo, ni el nombre del negocio.
2. **El pedido.** Quien elige el segundo dice el RUC y, si quiere, un celular, y
   lee un número de pedido. El pedido queda en la cola del equipo con su fecha y
   lo que falta. Se puede pedir sin que SUNAT responda: solo hace falta que el
   RUC tenga el formato que su país exige y pase su dígito verificador (en el
   Perú, once cifras: es un dato del paquete del país, no una regla de esta
   ronda). Una cuenta tiene a lo más tres pedidos abiertos y uno por RUC, y no
   puede pedir el RUC de un negocio del que ya es integrante. Dos cuentas
   distintas sí pueden pedir el mismo RUC.
   **El aviso que Rosa estaba escribiendo.** Cuando leyó que el RUC estaba
   tomado, tenía un aviso a medias, y todavía no hay un negocio al que
   pertenezca: el servidor no lo guarda. La pantalla lo conserva en su aparato
   mientras el pedido siga abierto, y se lo ofrece listo para publicar si el
   negocio pasa (esperará al equipo, como cualquier primer aviso); si el pedido
   no pasa, lo puede usar para abrir un negocio con otro RUC. Si el borrador
   sin red todavía no existe cuando se construya (RF-TAL, principio 7), la
   pantalla dice con todas las letras que el aviso no se guardó, y no promete
   lo que no hace.
3. **La Ficha RUC, que Talento no guarda.** La pantalla del pedido explica cómo
   bajar la Ficha en SUNAT con la clave del propio negocio, y que Talento nunca
   pide esa clave, ni una foto del DNI, ni una selfie (RNF-SEG-07). Rosa
   envía la Ficha al correo del equipo desde el correo de su cuenta, con su
   número de pedido. Una persona del equipo la lee fuera de Talento y anota solo
   que la vio, de qué RUC era, cuándo se emitió y que la firma de SUNAT estaba.
   Vale si es del RUC pedido, tiene la firma de SUNAT y se emitió hasta 72
   horas antes de verla (las que R14 decidió). **La vigencia se mide al
   verla y anotarla, no al pasar el negocio:** lo que la Ficha prueba es que
   quien pide tuvo en ese momento acceso a la clave del negocio, y un pedido
   «con plazo» pasa 15 días después. La base impide anotar una Ficha emitida
   más de 72 horas antes del momento de la anotación o con día de emisión
   futuro, y el pase solo mira que la anotación exista y valga.
   **Qué prueba y qué no.** La Ficha no dice quién pide: la puede enviar su
   contador, y una Ficha reciente se entrega a bancos y proveedores. Alguien
   con una Ficha prestada de un negocio real puede pedir su RUC. Por eso la
   Ficha sola no basta para quitarle un negocio con actividad a quien lo
   maneja (ver 6): es una condición, no la decisión.
   **Cómo se comprueba la firma, sin inventar.** Una persona no puede validar a
   ojo una firma digital. Lo que se sabe es lo que dice la investigación
   (`../../propuestas/talento-verificacion-gratuita.md`): la Ficha llega
   firmada y con un código QR, y si su firma se valida desde un programa sigue
   «por confirmar». Esta ronda no escribe qué mira exactamente la persona
   (el código QR contra la consulta pública, la fecha, el certificado) hasta
   tener una Ficha real a la vista. Esa es su primera tarea y la condición de
   planearla (ver «Antes de planear»). El correo con la Ficha no se guarda en
   la base: se tira cuando el pedido termina, y es la persona del equipo quien
   lo hace, porque ninguna regla de la base lo puede obligar; por eso la cola
   muestra «correo por tirar» en todo pedido terminado hasta que esa persona
   anota que lo tiró (cuándo y quién). El correo trae datos de los
   representantes del negocio: ver la duda 5.
4. **El primero se entera, sin saber de quién.** En su inicio lee que alguien
   pidió el RUC de su negocio. La base anota cuándo lo leyó por primera vez
   (el pedido se lo muestra, y anotar que lo vio es la única escritura de esa
   lectura). Contesta «Es mío» o «No es mío, que lo tome su dueño», o no
   contesta. Solo contesta el dueño del negocio; la respuesta se anota sin su
   cuenta. Lo que conteste no cambia nada del negocio por sí solo: se lo
   muestra al equipo.
5. **A mano, de fábrica.** Una persona del equipo con la parte «reclamos de un
   RUC» abre el pedido y ve si la Ficha llegó, si el primero lo leyó y qué
   contestó, cuántos avisos tiene a la vista, cuándo recibió su última
   postulación (solo la fecha, nunca de quién), si el negocio usa el sistema de
   gestión y desde cuándo, y si tiene otros pedidos abiertos. Con eso decide: pasa el negocio; no lo pasa
   con un motivo de una lista cerrada («La Ficha no llegó», «Es de otro RUC»,
   «No tiene la firma de SUNAT», «Tiene más horas de las permitidas», «El RUC
   ya no está activo y habido»); o lo deriva fuera de Talento («El primero
   también trajo su Ficha», «El negocio usa el sistema de gestión»). Un negocio
   con avisos a la vista y actividad reciente lo decide siempre una persona,
   nunca el silencio: la Ficha no dice quién pide. Cada lectura y cada decisión
   quedan anotadas, con quién, cuándo y qué.
6. **El modo con plazo.** El panel cuenta los pedidos del mes y, si pasan de
   20, lo dice. Un administrador del repositorio decide entonces pasar el modo a
   «con plazo», y anota su motivo. Nunca cambia solo: si cambiara por la cuenta,
   alguien podría llenar la cola de pedidos falsos para quitar la mirada de una
   persona. En ese modo el plazo es de 15 días, hasta la medianoche del país,
   y **corre desde que el primero lee el aviso del pedido, no desde el pedido**:
   Talento no tiene hoy otro canal para avisarle (correo o WhatsApp están fuera
   de alcance), y quien no abre la aplicación no se enteró; su silencio no es
   una respuesta. El negocio pasa solo en uno de estos dos casos, y siempre
   anotado con el actor «el plazo»:
   - el primero contesta «No es mío»; o
   - el primero lo leyó, pasaron los 15 días sin que contestara, y el negocio
     no tiene actividad reciente (ningún aviso a la vista y ninguna postulación
     en los últimos 30 días, un dato con fecha).
   Y, en los dos casos, se cumplen **todas**: la Ficha ya fue vista y vale;
   ninguna otra cuenta pidió el mismo RUC; el primero no dijo «Es mío»; el
   negocio no usa el sistema de gestión; el negocio no está pausado por el
   equipo (RF-TAL-35); y la consulta del RUC responde y lo da por activo y
   habido. Si falta una, o el primero nunca leyó el aviso, espera a una persona
   del equipo, que ve eso mismo y decide. Ver las dudas 1 y 2: hoy quien ve la
   Ficha es una persona, y el plazo es automático solo en lo que el negocio
   mismo dejó contestado o inactivo.
7. **Al pasar, entero o nada.**
   - Rosa queda dueña principal.
   - Los integrantes de antes quedan retirados y sus invitaciones pendientes se
     cancelan. Rosa puede volver a invitar a quien quiera, incluido el primero
     si era su contador.
   - Cada aviso del negocio se retira por Coddvisor con el motivo «Cambió el
     dueño del negocio», y sus entrevistas vigentes se cancelan por Coddvisor,
     como en RF-TAL-17. Quien esperaba lee un aviso retirado.
   - Lo que la gente envió antes del paso no pasa a Rosa: ni postulaciones, ni
     copias del perfil, ni conversaciones. Eran para el negocio que registró
     el primero, no para ella.
   - Las publicaciones del mes que gastó el primero se le devuelven con un
     asiento nuevo en el libro, que solo se anexa. Si no, el estafador agotaría
     el mes de Rosa antes de que llegara.
   - Su primer aviso espera al equipo, como cualquiera que vuelve a publicarse
     después de un retiro (RF-TAL-17 y RF-TAL-06).
   - Los otros pedidos del mismo RUC se cierran con «ya no hacía falta».
   - Si el equipo había pausado el negocio (RF-TAL-35), sigue pausado: la
     pausa es del negocio, no de su dueño, y la levanta el equipo.
   - La suerte del aviso a medias de Rosa está en el punto 2.
8. **El primero no es juzgado.** Pasar el negocio no dice que actuó de mala fe, ni
   toca su cuenta, ni sus postulaciones como persona. Si un negocio publicó
   avisos que estafan, eso va por RF-TAL-17 o por la pausa de RF-TAL-35.
9. **Lo que no es de Talento.** Un negocio que ya usa el sistema de gestión
   (ventas, caja, stock) nunca pasa por este camino, ni a mano ni con plazo:
   pasarlo entregaría también los datos de su tienda.
   **La señal.** «Usa el sistema de gestión» es un dato del registro de
   negocios, con su fecha: desde cuándo el negocio tiene dado un acceso al
   sistema de gestión (RF-NEG-01) o activó vender (RF-NEG-03). Lo escribe, en
   la misma transacción, el flujo que da ese acceso o activa vender: ni el
   primero ni el pedido. El registro de negocios vive en la base de Talento
   aunque el sistema de gestión pase a la suya (`../../propuestas/bases-por-producto.md`,
   `../../CLAUDE.md`), así que el pase lo lee dentro de su propia transacción,
   sin consultar a la otra base: si el sistema de gestión está caído, el pase ni
   lo nota. Hoy ese dato no tiene quién lo escriba, porque el sistema nuevo no
   existe: vale «no usa», y la ronda que construya el sistema de gestión sobre
   su base fija cuál de los dos hechos lo escribe (duda 4).
   **Se lee al decidir, no al pedir.** Si el primero activa vender después del
   pedido, al decidir ya no pasa desde Talento: el pedido queda «derivado: usa
   el sistema de gestión», con la Ficha ya anotada, y lo resuelve el equipo a
   mano y fuera de Talento. Eso no entrega el negocio ni lo da por defendido: la
   persona ve la fecha en que se activó, y si es posterior al pedido, lo pesa.
   **Lo que falta.** Ese camino fuera de Talento todavía no tiene escrito su
   método: RF-NEG-03 solo dice que quien llega con un RUC ya usado le pide a su
   dueño que lo invite. Hasta que se escriba, lo resuelve el equipo a mano, sin
   pantalla, y no hay plazo que lo acelere.
10. **Cuando SUNAT no responde.** Guardar el pedido y que el primero conteste no
    necesitan a SUNAT. Pasar el negocio sí necesita una consulta del RUC que
    responda y lo dé por activo y habido (RF-TAL-04). Si no responde, ni el
    equipo ni el plazo deciden: el pedido espera, no se rechaza y nada se
    pierde, y el plazo de los 15 días no corre mientras tanto. Un padrón más
    viejo que el plazo del país cuenta como que no responde, como en RF-TAL-04.
11. **Todo queda anotado y nada se borra.** Cada pedido termina en una situación
    que se lee: pasó, no pasó con su motivo, derivado, retirado por quien lo
    hizo, o ya no hacía falta. El celular que dejó se vacía al terminar. Lo
    anotado sigue 2 años con quién, y después sin quién (RF-TAL-25). Pasados
    los días de la política para lo resuelto, el pedido deja de decir qué
    cuenta lo hizo, como pasa con quién reportó (RF-TAL-20).
12. **Quien pidió se olvida (RF-TAL-16).** Sus pedidos abiertos se cierran
    «retirado por quien lo hizo», el celular se vacía, y lo anotado queda sin
    dato suyo: el pedido no lleva nombre ni correo, solo el identificador de la
    cuenta, que al olvidar queda sin identificador de Google ni correo. Si la
    persona del equipo ya había visto la Ficha, el correo con ella sigue en «por
    tirar» hasta que se tire. Si el pedido ya había pasado, quien pidió es
    dueña de un negocio y olvidar sigue lo que dice RF-TAL-16 para quien es
    integrante.
### Lo que no puede existir

La base misma debe hacer imposibles estos estados, y la prueba de cada uno
intenta provocarlo por la puerta pública:

- Un negocio pasado sin una Ficha vista y vigente anotada (vigente medida al
  anotarla, como dice el punto 3), o pasado por alguien que no es del equipo con
  la parte «reclamos de un RUC» y el segundo paso, o pasado por «el plazo»
  fuera del modo con plazo o sin cumplir las condiciones del punto 6.
- Un pedido que pasa por silencio cuando el primero nunca leyó el aviso, o
  cuando el negocio tiene avisos a la vista o una postulación reciente.
- Un pedido que «pasó» sin que la que pidió sea dueña principal activa de ese
  negocio, o un negocio que al terminar el paso no tiene dueño principal activo.
- Dos negocios activos con el mismo RUC en el país (ya lo impide R10; no se
  debilita), o un pedido cuyo negocio ya no esté activo y aun así pase.
- Dos pedidos abiertos de la misma cuenta para el mismo RUC.
- Un pedido con dos decisiones finales: dos personas del equipo, o una persona
  y el plazo, o dos pedidos del mismo RUC que pasan a dos cuentas distintas. Gana
  el que llegó primero y los demás leen que ya no hace falta.
- Un pedido que pasa solo, sin persona, cuando el modo es «a mano», cuando hay
  otro pedido abierto del mismo RUC, cuando el primero dijo «Es mío», cuando el
  negocio usa el sistema o está pausado, o antes del plazo (salvo «No es mío»).
- Un pedido que pasa, y el plazo del primero sigue corriendo; o que el primero
  conteste «Es mío» después de pasado.
- Un pedido terminado sin su situación, o «no pasó» sin su motivo, o con una
  decisión sin quién y cuándo (salvo pasados los 2 años, que se anota sin quién,
  y el pase del plazo, que se anota con el actor «el plazo»).
- Una Ficha vista sin quién la vio, sin el RUC que decía y sin su día de emisión.
- El documento de la Ficha en la base: no existe una columna ni una tabla que
  lo pueda guardar, y una prueba revisa el esquema.
- Un integrante retirado, cualquiera de ellos, que sigue leyendo algo del
  negocio, o una nueva dueña que lee una postulación o una conversación de
  antes del paso.
- Una devolución de publicaciones sin el asiento que la dice, o un asiento
  anterior borrado.
- El modo cambiado por algo que no sea un administrador, o sin su motivo anotado.
- Un negocio cuyo uso del sistema de gestión empieza sin dejar su fecha en el
  registro.

## Lo que cumple

- **RF-TAL-38**, nuevo en esta ronda: todo lo de arriba, con sus casos. Entra a
  la ola 5, que está abierta: lo aprueba un administrador del repositorio y
  suma a la estimación de la ola en `../../../bases/07-primer-alcance.md`,
  que hoy sigue sin estimar.
- **RF-TAL-02** cambia: la pantalla que dice que el RUC ya está registrado
  ofrece también pedir que le pasen el negocio. El caso nuevo está escrito en
  `../../RF-TAL.md`.
- **RF-TAL-04** se usa tal cual: la consulta del RUC que pide pasar el negocio es
  la del padrón que ya existe.
- **RF-TAL-05** cambia: el libro de publicaciones suma un asiento nuevo, la
  devolución de las publicaciones que gastó el primero al pasar el negocio.
  Sigue solo anexando. Lo escribe `../../RF-TAL.md`, con su nota.
- **RF-TAL-06** no cambia su regla: el pedido llega a la cola del equipo, y su
  primer aviso después del paso espera como cualquier aviso retirado. Pero el
  pedido no lo decide quien lee los avisos, sino quien tiene la parte
  «reclamos de un RUC» (RF-TAL-25).
- **RF-TAL-10 y RF-TAL-13** no cambian: lo que ven la copia del perfil y la
  conversación sigue siendo del negocio que las recibió, y la nueva dueña no
  las hereda.
- **RF-TAL-14** no cambia: sus entrevistas vigentes se cancelan por Coddvisor
  al pasar, como al retirar un aviso.
- **RF-TAL-16** cambia solo en lo que suma: olvidar a quien pidió cierra sus
  pedidos abiertos y vacía su celular (punto 12). Nota en `../../RF-TAL.md`.
- **RF-TAL-17** cambia: su lista de motivos del equipo para retirar un aviso
  suma «Cambió el dueño del negocio», que solo usa el pase de un negocio. Nota
  en `../../RF-TAL.md`.
- **RF-TAL-18** no cambia: la dueña invita a su equipo como siempre.
- **RF-TAL-20** cambia: el trabajo de fondo que vacía lo vencido suma el pedido
  terminado, que deja de decir qué cuenta lo hizo. Nota en `../../RF-TAL.md`.
- **RF-TAL-25** cambia: el panel suma una parte aparte, «reclamos de un RUC», con
  la cola de pedidos y la facultad de pasar un negocio, que de fábrica es solo
  del rol de administrar y nunca de un rol que se da por un pedido, como la
  parte de accesos. Antes, lo que veía el rol de revisar eran RF-TAL-06, 14 y 17.
  La lectura y la decisión de un pedido se anotan como las demás, y los 2 años
  del nombre valen igual. Nota en `../../RF-TAL.md`.
- **RF-TAL-35** no cambia: un negocio pausado por el equipo no pasa solo, y si
  pasa a mano sigue pausado.
- **RNF-SEG-07 cambia.** Decía «Hoy Talento no la pide» y que la firma «se
  revisará en el servidor». Esta ronda sí pide la Ficha, solo a quien pide que
  le pasen un negocio, y la firma la mira una persona hasta que haya una Ficha
  real que pruebe que un programa puede validarla. Lo que se mantiene: la
  Ficha sigue siendo opcional para publicar, abrir un negocio y la insignia;
  Talento no pide la clave, ni el DNI, ni una selfie; no guarda el documento;
  y se anota el resultado, cuándo y quién lo vio (en vez de quién lo subió,
  porque no se sube). El cambio se escribe en `../../../requerimientos/RNF-SEG.md`
  en esta misma solicitud, con su nota «(Cambio del 20-dic-2026)».
- **R14 queda en pausa.** Esta ronda no retoma su plazo, su pausa de avisos, el
  cargo de quien abre el negocio, la subida de la Ficha a Talento ni su revisión
  automática. **Revierte una cosa suya, a la vista:** R14 descartó recibir la
  Ficha por correo («solo se sube: lo que prueba que es real es la firma de
  SUNAT, no el correo»). Esta ronda la recibe por correo y la lee una persona,
  porque subirla a Talento la guardaría y es lo que RNF-SEG-07 pide no hacer
  para esta prueba; ver «Aclaraciones». Usa de R14 solo dos cosas, escritas aquí
  de nuevo y como datos de esta ronda: que la Ficha se emita hace pocas horas
  (72) y que Talento nunca guarda el documento. Si R14 se retoma con una Ficha
  real a la vista (`../r14-verificar-el-negocio/especificacion.md`), su
  revisión automática podría reemplazar la lectura de la persona, y eso se
  escribe en su momento con `/especificar` en modo cambio.

## Fuera de alcance

- **La Ficha subida a Talento, y su revisión automática.** Es R14, en pausa.
- **Quitarle el negocio al primero sin que nadie lo pida.** Esta ronda solo
  responde a un pedido de quien maneja el RUC. Un negocio dudoso sin pedido lo
  atienden los reportes (RF-TAL-17) y la pausa (RF-TAL-35).
- **Pasar el negocio de un RUC que ya usa el sistema de gestión.** Va por el
  equipo, a mano y fuera de Talento, hasta que se escriba su camino para el
  sistema.
- **Resolver una disputa entre dos personas que traen su Ficha.** Talento no
  elige; el equipo lo resuelve fuera y deja anotado que lo derivó.
- **Avisar al primero por correo o WhatsApp.** No hay proveedor contratado. El
  primero lo ve en su inicio, y por eso, mientras no haya otro canal, su
  silencio no pasa un negocio con actividad ni uno que nunca lo leyó (punto 6).
  Quien pidió lo ve en la pantalla de su pedido y por el correo que el equipo le
  escribe a mano si falta algo.
- **Un plan pagado.** Hoy no se cobra. Si el negocio pasado tuviera pagos, qué
  pasa con ellos se decide cuando se cobre.
- **Reclamar un RUC que está de baja o no habido.** El pedido se cierra con ese
  motivo y se pide otra vez cuando lo esté.
- **Un correo o un WhatsApp dentro de Talento** para que Rosa y el equipo se
  escriban. Se escriben por el correo, fuera de Talento.
- **La pantalla de elegir negocio** (R24) y **cualquier cambio de la cola** que no
  sea sumarle esta clase de caso.

## Antes de planear

Esta ronda **no se planea** hasta que se cumplan dos cosas, como R14 con su
primera tarea:

1. **Una Ficha RUC real a la vista.** Se baja una con una cuenta propia, y se
   confirma qué trae (el código QR, la fecha de emisión, la firma, los datos de
   los representantes) y qué mira exactamente la persona del equipo para dar por
   buena su firma sin un programa. Si trae datos de personas, se confirma qué
   hace falta con ellos (duda 5). Sin esto, la regla «vale si tiene la firma de
   SUNAT» es una promesa que ninguna persona sabe cumplir.
2. **Las dudas 1 a 5 contestadas** por la fundadora.

## Terminado cuando

- Con un RUC que ya tiene un negocio, una cuenta sin contexto técnico lee los dos
  caminos, elige el segundo, deja su pedido y entiende qué falta, qué sigue y
  qué pasa con el aviso que estaba escribiendo, sin que nadie le explique.
- Una persona del equipo con la parte de reclamos abre el pedido, ve si la
  Ficha llegó, anota que la vio, pasa el negocio y Rosa es dueña principal. Todo
  pasa en una sola transacción, y si falla un paso no cambia nada.
- Con un negocio que usa el sistema, el negocio no pasa, ni a mano ni con plazo,
  aunque el primero lo haya activado después del pedido.
- Con el modo «con plazo», un pedido con todas las condiciones pasa solo, y con
  una que falte, no. Un primero que nunca leyó el aviso, o un negocio con
  actividad reciente, nunca pasa por silencio. El trabajo que lo hace,
  repetido, pasa una sola vez.
- Con la consulta del RUC caída, nada pasa ni se rechaza, y el plazo no corre.
- Pasan las pruebas de cada caso de RF-TAL-38 sobre PostgreSQL, con las de dos
  decisiones a la vez (dos personas del equipo sobre un pedido; el plazo contra
  una persona; dos pedidos del mismo RUC de cuentas distintas) y la del trabajo
  de fondo repetido.
- Una prueba de punta a punta que nombra RF-TAL-38 lo comprueba en la web real, y
  otra comprueba que ningún texto de la pantalla pide la clave del negocio, el
  DNI ni una selfie.
- Antes de abrir al público, el primer pedido corrió completo con un negocio y
  un RUC del ensayo, y **con una Ficha real** a la vista; lo del ensayo solo no
  alcanza.

## Dudas

- [NECESITA ACLARACIÓN: cuando los pedidos pasen del tope y el modo sea «con
  plazo», ¿quién ve la Ficha? Hoy la ve una persona, y el plazo es automático
  solo donde el negocio mismo dejó contestado «No es mío» o no tiene actividad:
  ahorra perseguir al primero, no leer la Ficha. Leer una Ficha toma unos
  minutos [HIPÓTESIS], y el plazo ahorra días. Si el volumen sigue creciendo, la
  lectura también pesa, y la salida es retomar R14 solo en su revisión
  automática de la firma (sin su plazo, su pausa ni su cargo), cuando haya una
  Ficha real. Recomendación: mantener la lectura de la persona hasta que R14 se
  retome, y no pasar nada solo sin la Ficha vista.]
- [NECESITA ACLARACIÓN: el escenario que más pesa. Un dueño legítimo, activo,
  contra alguien con una Ficha prestada (la envía un contador, o se entrega a un
  proveedor). Si el dueño no abre Talento, no se entera: no hay otro canal. Esta
  especificación lo cierra así: el silencio solo pasa un negocio que el primero
  leyó y que no tiene actividad; todo lo demás lo decide una persona. Eso deja a
  quien registró de verdad un negocio que nunca vuelve a Talento sin que el
  plazo lo libere. Alternativas: (a) contratar un proveedor de correo y avisar
  también por ahí, y contar el plazo desde el envío; (b) que ningún pase sea
  automático hasta tener ese canal. Recomendación: la (a), cuando haya
  proveedor; mientras, lo escrito.]
- [NECESITA ACLARACIÓN: en el modo a mano, ¿el equipo espera una respuesta del
  primero antes de decidir, o decide con la Ficha sola? Esta especificación dice
  que decide con la Ficha, mirando lo que el primero contestó si ya lo hizo, y
  mirando su actividad. Un contador que registró con permiso pierde el acceso
  unos días, y Rosa lo puede volver a invitar. Si la fundadora prefiere una
  espera mínima (por ejemplo, 2 días desde el pedido), es un dato más de la
  política.]
- [NECESITA ACLARACIÓN: la señal de «usa el sistema de gestión». Esta
  especificación pide un dato del registro de negocios con su fecha, escrito en
  la misma transacción que da el acceso (RF-NEG-01) o activa vender (RF-NEG-03).
  Falta saber cuál de los dos hechos es, porque la caja nace en la base del
  sistema de gestión y el registro vive en la de Talento
  (`../../propuestas/bases-por-producto.md`). Se resuelve cuando se escriba la
  ficha del sistema de gestión; hasta entonces el dato vale «no usa» porque el
  sistema nuevo no existe. Pendiente: que quien lleva esa propuesta lo confirme.]
- [NECESITA ACLARACIÓN: el correo con la Ficha trae los datos de los
  representantes del negocio (nombres y documentos de personas), y se guarda
  fuera de la base hasta que una persona lo tira. ¿Cuenta como banco de datos
  personales, hay que inscribirlo, y cuánto puede esperar para tirarse? Lo
  confirma el abogado, como lo de RF-TAL-20 (decisiones D7 y D8), antes de abrir.]
- [NECESITA ACLARACIÓN: la fundadora dijo «15 días para que el primero confirme».
  Esta especificación lo lee como «para que confirme que el negocio es suyo»: si
  lo hace, no pasa solo; si no, y solo si lo leyó y no tiene actividad, pasa. La
  otra lectura, «confirmar que acepta el cambio», haría que el que no contesta
  nunca pierda el negocio, y eso no cumple el modo automático. Confirmar la
  lectura.]

## Aclaraciones

- ¿Quién resuelve el reclamo de un RUC al principio, y qué pasa cuando crece?
  El equipo, a mano, con una cola de pedidos; pasa a plazos automáticos si
  pasan de unas 20 solicitudes al mes. FE, 2026-12-20.
- ¿Qué prueba maneja el RUC quien lo pide? La Ficha RUC de SUNAT, la misma de
  R14, que sigue siendo opcional para todo lo demás (RNF-SEG-07). Las otras dos
  opciones que había (volver a pedir la Ficha obligatoria a todos y dejar el
  reclamo fuera del sistema) no se retoman: la primera revierte el 11-dic-2026
  y la segunda es lo que R21 decía para las tandas. FE, 2026-12-20.
- **Esta ronda revierte una decisión de R14, sin que la fundadora lo haya
  dicho:** R14 resolvió que la Ficha «solo se sube» a Talento, no se recibe
  por correo. Aquí se recibe por correo y la lee una persona, para no guardarla
  (RNF-SEG-07) y porque la prueba solo se pide a quien reclama. Si la fundadora
  prefiere subirla, el pedido guardaría el documento y entraría la revisión
  automática de R14: es la salida de la duda 1. FA, 2026-12-20.
- Lo que esta especificación decidió sin que se lo pidieran, para que la
  fundadora lo apruebe o lo cambie al aprobarla: la Ficha no entra a la base,
  el modo con plazo lo cambia un administrador (nunca la cuenta de pedidos), un
  negocio con el sistema de gestión no pasa por aquí, lo que la gente
  envió antes del paso no pasa a la nueva dueña, el silencio solo pasa un
  negocio que el primero leyó y que no tiene actividad, la parte «reclamos de un
  RUC» es solo del rol de administrar, y el aviso a medias de quien pide se
  conserva en su aparato. FA, 2026-12-20.
- La numeración. R25 está en la solicitud #547, aún sin unir, y R26 ya está en
  `main`; esta es R27. FA, 2026-12-20.
- (Cambio del 23-dic-2026, R46) Al pasar un negocio se cancela también el nombre o
  la frase que esperaba al equipo: lo escribió quien ya no lo maneja. FA,
  2026-12-23.
