# R27 El dueño real de un RUC pide que le pasen su negocio

Autor: FA
Fecha: 2026-12-20
Cumple: RF-TAL-38, RF-TAL-02, RF-TAL-06, RF-TAL-17, RF-TAL-18, RF-TAL-25, RNF-SEG-07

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
| 3. Costo en Básico | Unos pedidos al mes que lee una persona del equipo, unos 5 minutos cada uno. A 20 al mes, unas dos horas. Pasado ese tope, el costo de la persona crece con cada pedido, y por eso existe el modo con plazo |
| 4. Sin que nadie explique | La pantalla donde Rosa lee que el RUC ya está registrado le ofrece los dos caminos con una frase cada uno, y el pedido le dice qué falta y qué sigue. Se comprueba con alguien sin contexto técnico |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | El número de pedidos del mes y cuántos pasaron, no pasaron o se derivaron. Sin persona ni negocio |
| 8. Qué ve otro negocio | Nada. El primero no lee quién pidió su RUC, y quien pide no lee quién lo registró |
| 9. Cortar una venta | No toca ventas. Un negocio que usa el sistema de gestión queda fuera de este camino a propósito |
| 10. Valores a mano | Ninguno: el modo, los 15 días, el tope de 20 al mes, las horas de la Ficha y los pedidos abiertos por cuenta son datos con fecha |
| 11. Bonito y rápido | Una pantalla de pedido, un aviso en el inicio del primero y una pestaña de la cola. Usa componentes del catálogo y no suma peso a la lista de avisos (RF-TAL-27) |
| 12. Asusta o promete | No promete un plazo de respuesta. Dice qué falta, no lo que le pasaría a Rosa |
| 13. Trae o retiene | Retiene: un negocio real que se va porque su RUC está tomado es un negocio perdido |

## Quién lo usa

- **La dueña real de un RUC** (Rosa), que llegó a Talento y lee que su RUC ya
  tiene un negocio. Tiene su cuenta de Google y puede bajar su Ficha RUC de SUNAT.
- **Quien registró primero** (el primero). Puede ser un estafador, o puede ser su
  contador o un administrador que lo hizo con su permiso. La ronda no lo juzga.
- **El equipo de Coddvisor**: la persona con el rol de revisar y el segundo paso
  (RF-TAL-25), que lee el pedido y la Ficha, y decide.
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
   RUC tenga once cifras y pase su dígito verificador. Una cuenta tiene a lo más tres
   pedidos abiertos y uno por RUC, y no puede pedir el RUC de un negocio del
   que ya es integrante. Dos cuentas distintas sí pueden pedir el mismo RUC.
3. **La Ficha RUC, que Talento no guarda.** La pantalla del pedido explica cómo
   bajar la Ficha en SUNAT con la clave del propio negocio, y que Talento nunca
   pide esa clave, ni una foto del DNI, ni una selfie (RNF-SEG-07). Rosa
   envía la Ficha al correo del equipo desde el correo de su cuenta, con su
   número de pedido. Una persona del equipo la lee fuera de Talento y anota solo
   que la vio, de qué RUC era, cuándo se emitió y que tenía la firma de SUNAT.
   Vale si es del RUC pedido, tiene la firma de SUNAT y se emitió dentro de las
   horas de la política (72, las que R14 decidió). El correo con la Ficha no se
   guarda en la base: se tira cuando el pedido termina, y es la persona del
   equipo quien lo hace, porque ninguna regla de la base lo puede obligar.
4. **El primero se entera, sin saber de quién.** En su inicio lee que alguien
   pidió el RUC de su negocio. Contesta «Es mío» o «No es mío, que lo tome su
   dueño», o no contesta. Lo que conteste no cambia nada del negocio por sí solo:
   se lo muestra al equipo.
5. **A mano, de fábrica.** Una persona del equipo abre el pedido, ve si la
   Ficha llegó y si el primero contestó, y decide: pasa el negocio; no lo pasa
   con un motivo de una lista cerrada («La Ficha no llegó», «Es de otro RUC»,
   «No tiene la firma de SUNAT», «Tiene más horas de las permitidas», «El RUC
   ya no está activo y habido»); o lo deriva fuera de Talento («El primero
   también trajo su Ficha», «El negocio usa el sistema de gestión»). Cada lectura
   y cada decisión quedan anotadas, con quién, cuándo y qué.
6. **El modo con plazo.** El panel cuenta los pedidos del mes y, si pasan de
   20, lo dice. Un administrador del repositorio decide entonces pasar el modo a
   «con plazo». Nunca cambia solo: si cambiara por la cuenta, alguien podría
   llenar la cola de pedidos falsos para quitar la mirada de una persona.
   En ese modo, desde el pedido el primero tiene 15 días, hasta la medianoche
   del país, para decir que es suyo, y el negocio pasa solo si, al vencer el
   plazo o si el primero dice «No es mío», se cumplen **todas**:
   la Ficha ya fue vista y vale; ninguna otra cuenta pidió el mismo RUC; el
   primero no dijo «Es mío»; el negocio no usa el sistema de gestión; y la
   consulta del RUC responde y lo da por activo y habido. Si falta una, espera
   a una persona del equipo. Ver la duda 1: hoy, quien ve la Ficha es una
   persona, y solo el plazo es automático.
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
8. **El primero no es juzgado.** Pasar el negocio no dice que actuó de mala fe, ni
   toca su cuenta, ni sus postulaciones como persona. Si un negocio publicó
   avisos que estafan, eso va por RF-TAL-17 o por la pausa de RF-TAL-35.
9. **Lo que no es de Talento.** Un negocio que ya usa el sistema de gestión
   (ventas, caja, stock) nunca pasa por este camino, ni a mano ni con plazo:
   pasarlo entregaría también los datos de su tienda. El pedido se guarda y
   el equipo lo resuelve fuera de Talento. El mismo RUC, con el sistema,
   tiene su propio camino: RF-NEG-03 pide lo mismo y no se toca aquí.
10. **Cuando SUNAT no responde.** Guardar el pedido y que el primero conteste no
    necesitan a SUNAT. Pasar el negocio sí necesita una consulta del RUC que
    responda y lo dé por activo y habido (RF-TAL-04). Si no responde, ni el
    equipo ni el plazo deciden: el pedido espera, no se rechaza y nada se
    pierde, y el plazo de los 15 días no corre mientras tanto. Un padrón más
    viejo que el plazo del país cuenta como que no responde, como en RF-TAL-04.
11. **Todo queda anotado y nada se borra.** Cada pedido termina en una situación
    que se lee: pasó, no pasó con su motivo, derivado, retirado por quien lo
    hizo, o ya no hacía falta. El celular que dejó se vacía al terminar. Lo
    anotado sigue 2 años con quién, y después sin quién (RF-TAL-25).

### Lo que no puede existir

La base misma debe hacer imposibles estos estados, y la prueba de cada uno
intenta provocarlo por la puerta pública:

- Un negocio pasado sin una Ficha vista y vigente anotada, o pasado por una
  persona que no es del equipo con el rol de revisar y el segundo paso.
- Un pedido que «pasó» sin que la que pidió sea dueña principal activa de ese
  negocio, o un negocio que al terminar el paso no tiene dueño principal activo.
- Dos negocios activos con el mismo RUC en el país (ya lo impide R10; no se
  debilita), o un pedido cuyo negocio ya no esté activo y aun así pase.
- Dos pedidos abiertos de la misma cuenta para el mismo RUC.
- Un pedido que pasa solo, sin persona, cuando el modo es «a mano», cuando hay
  otro pedido abierto del mismo RUC, cuando el primero dijo «Es mío», cuando el
  negocio usa el sistema, o antes del plazo (salvo «No es mío»).
- Un pedido que pasa, y el plazo del primero sigue corriendo; o que el primero
  conteste «Es mío» después de pasado.
- Un pedido terminado sin su situación, o «no pasó» sin su motivo, o con una
  decisión sin quién y cuándo (salvo pasados los 2 años, que se anota sin quién).
- Una Ficha vista sin quién la vio, sin el RUC que decía y sin su día de emisión.
- El documento de la Ficha en la base: no existe una columna ni una tabla que
  lo pueda guardar.
- Un integrante retirado que sigue leyendo algo del negocio, o una nueva
  dueña que lee una postulación o una conversación de antes del paso.
- Una devolución de publicaciones sin el asiento que la dice, o un asiento
  anterior borrado.
- El modo cambiado por algo que no sea un administrador y su motivo anotado.

## Lo que cumple

- **RF-TAL-38**, nuevo en esta ronda: todo lo de arriba, con sus casos. Entra a
  la ola 5, que está abierta: lo aprueba un administrador del repositorio y
  suma a la estimación de la ola en `../../../bases/07-primer-alcance.md`,
  que hoy sigue sin estimar.
- **RF-TAL-02** cambia: la pantalla que dice que el RUC ya está registrado
  ofrece también pedir que le pasen el negocio. El caso nuevo está escrito en
  `../../RF-TAL.md`.
- **RF-TAL-06** no cambia su regla: el pedido llega a la misma cola del equipo,
  con el rol de revisar y el segundo paso, y su primer aviso después del paso
  espera como cualquier aviso retirado.
- **RF-TAL-17** no cambia: sus retiros sirven al pasar, con un motivo nuevo en la
  lista del equipo.
- **RF-TAL-18** no cambia: la dueña invita a su equipo como siempre.
- **RF-TAL-25** no cambia: la lectura y la decisión de un pedido se anotan como
  las demás, y los 2 años del nombre valen igual.
- **RNF-SEG-07** se cumple al pie de la letra. La Ficha sigue siendo opcional
  para todo lo demás: publicar, abrir un negocio y la insignia no la piden. Este
  camino la pide solo a quien pide que le pasen un negocio, porque es la única
  prueba gratuita que el Estado firma y que el propio negocio baja con su clave.
  Talento no pide la clave, ni el DNI, ni una selfie, y no guarda el documento.
- **RF-TAL-04** se usa tal cual: la consulta del RUC que pide pasar el negocio es
  la del padrón que ya existe.
- **R14 queda en pausa.** Esta ronda no retoma su plazo, su pausa de avisos, el
  cargo de quien abre el negocio, la subida de la Ficha a Talento ni su revisión
  automática. Usa de R14 solo dos cosas, escritas aquí de nuevo y como datos
  de esta ronda: que la Ficha se emita hace pocas horas (72) y que Talento
  nunca guarda el documento. Si R14 se retoma con una Ficha real a la vista
  (`../r14-verificar-el-negocio/especificacion.md`), su revisión automática
  podría reemplazar la lectura de la persona en el paso 6, y eso se escribe en
  su momento con `/especificar` en modo cambio. Esta ronda no depende de eso.

## Fuera de alcance

- **La Ficha subida a Talento, y su revisión automática.** Es R14, en pausa.
- **Quitarle el negocio al primero sin que nadie lo pida.** Esta ronda solo
  responde a un pedido de quien maneja el RUC. Un negocio dudoso sin pedido lo
  atienden los reportes (RF-TAL-17) y la pausa (RF-TAL-35).
- **Pasar el negocio de un RUC que ya usa el sistema de gestión.** Va por el
  equipo, fuera de Talento, hasta que se escriba su camino para el sistema.
- **Resolver una disputa entre dos personas que traen su Ficha.** Talento no
  elige; el equipo lo resuelve fuera y deja anotado que lo derivó.
- **Avisar por correo o WhatsApp.** No hay proveedor contratado. El primero lo ve
  en su inicio, y quien pidió, en la pantalla de su pedido y por el correo
  que el equipo le escribe a mano si falta algo.
- **Un plan pagado.** Hoy no se cobra. Si el negocio pasado tuviera pagos, qué
  pasa con ellos se decide cuando se cobre.
- **Reclamar un RUC que está de baja o no habido.** El pedido se cierra con ese
  motivo y se pide otra vez cuando lo esté.
- **Un correo o un WhatsApp dentro de Talento** para que Rosa y el equipo se
  escriban. Se escriben por el correo, fuera de Talento.
- **La pantalla de elegir negocio** (R24) y **cualquier cambio de la cola** que no
  sea sumarle esta clase de caso.

## Terminado cuando

- Con un RUC que ya tiene un negocio, una cuenta sin contexto técnico lee los dos
  caminos, elige el segundo, deja su pedido y entiende qué falta y qué sigue, sin
  que nadie le explique.
- Una persona del equipo abre el pedido, ve si la Ficha llegó, anota que la vio,
  pasa el negocio y Rosa es dueña principal. Todo pasa en una sola transacción, y
  si falla un paso no cambia nada.
- Con un negocio que usa el sistema, el negocio no pasa, ni a mano ni con plazo.
- Con el modo «con plazo», un pedido con todas las condiciones pasa solo al
  vencer el plazo, y con una que falte, no. El trabajo que lo hace, repetido, pasa
  una sola vez.
- Con la consulta del RUC caída, nada pasa ni se rechaza, y el plazo no corre.
- Pasan las pruebas de cada caso de RF-TAL-38 sobre PostgreSQL, con las de dos
  decisiones a la vez, dos pedidos del mismo RUC y la del trabajo de fondo
  repetido.
- Una prueba de punta a punta que nombra RF-TAL-38 lo comprueba en la web real, y
  otra comprueba que ningún texto de la pantalla pide la clave del negocio, el
  DNI ni una selfie.
- Antes de abrir al público, el primer pedido real corrió completo con un
  negocio y un RUC del ensayo.

## Dudas

- [NECESITA ACLARACIÓN: cuando los pedidos pasen del tope y el modo sea «con
  plazo», ¿quién ve la Ficha? Hoy la ve una persona, y solo el plazo es
  automático: ahorra perseguir al primero, no leer la Ficha. Leer una Ficha
  toma unos minutos, y el plazo ahorra días. Si el volumen sigue creciendo, la
  lectura también pesa, y la salida es retomar R14 solo en su revisión
  automática de la firma (sin su plazo, su pausa ni su cargo), cuando haya una
  Ficha real. Recomendación: mantener la lectura de la persona hasta que R14 se
  retome, y no pasar nada solo sin la Ficha vista; sin ella, quien no abra Talento
  en 15 días perdería su negocio.]
- [NECESITA ACLARACIÓN: en el modo a mano, ¿el equipo espera una respuesta del
  primero antes de decidir, o decide con la Ficha sola? Esta especificación dice
  que decide con la Ficha, mirando lo que el primero contestó si ya lo hizo. Un
  contador que registró con permiso pierde el acceso unos días, y Rosa lo puede
  volver a invitar. Si la fundadora prefiere una espera mínima (por ejemplo, 2
  días desde el pedido), es un dato más de la política.]
- [NECESITA ACLARACIÓN: la fundadora dijo «15 días para que el primero confirme».
  Esta especificación lo lee como «para que confirme que el negocio es suyo»: si
  lo hace, no pasa solo; si no, pasa. La otra lectura, «confirmar que acepta el
  cambio», haría que el que no contesta nunca pierda el negocio, y eso no cumple
  el modo automático. Confirmar la lectura.]

## Aclaraciones

- ¿Quién resuelve el reclamo de un RUC al principio, y qué pasa cuando crece?
  El equipo, a mano, con una cola de pedidos; pasa a plazos automáticos si
  pasan de unas 20 solicitudes al mes. FE, 2026-12-20.
- ¿Qué prueba maneja el RUC quien lo pide? La Ficha RUC de SUNAT, la misma de
  R14, que sigue siendo opcional para todo lo demás (RNF-SEG-07). Las otras dos
  opciones que había (volver a pedir la Ficha obligatoria a todos y dejar el
  reclamo fuera del sistema) no se retoman: la primera revierte el 11-dic-2026
  y la segunda es lo que R21 decía para las tandas. FE, 2026-12-20.
- Lo que esta especificación decidió sin que se lo pidieran, para que la
  fundadora lo apruebe o lo cambie al aprobarla: la Ficha no entra a la base,
  el modo con plazo lo cambia un administrador (nunca la cuenta de pedidos), un
  negocio con el sistema de gestión no pasa por aquí, y lo que la gente
  envió antes del paso no pasa a la nueva dueña. FA, 2026-12-20.
- La numeración. R25 está en la solicitud #547, aún sin unir, y R26 ya está en
  `main`; esta es R27. FA, 2026-12-20.
