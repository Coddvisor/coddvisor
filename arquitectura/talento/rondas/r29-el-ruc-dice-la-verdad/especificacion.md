# R29 El RUC dice la verdad

Autor: FA
Fecha: 2026-12-20
Cumple: RF-TAL-02, RF-TAL-04, RF-TAL-06, RF-TAL-38

> Aprobó: pendiente. Esta especificación se escribió el 20-dic-2026 sin la
> fundadora, sobre cuatro hallazgos de una revisión de seguridad y de negocio.
> Las cinco decisiones de producto quedan en «Dudas», con su opción
> recomendada. Cuando alguien del equipo la apruebe, la sesión que lo reciba
> escribe la línea «Aprobó: XX, AAAA-MM-DD» en la cabecera y quita este
> párrafo.

## Para qué

Talento muestra al lado de cada negocio la insignia «RUC activo y habido».
Quien busca trabajo la lee como «este negocio es quien dice ser». Hoy esa
lectura tiene cuatro huecos, todos en el momento de escribir el RUC:

1. **El RUC entra sin revisar.** La pantalla de registrar el negocio solo mira
   que el campo no esté vacío, y el servidor acepta cualquier texto de 1 a 40
   letras. Rosa escribe «20 1234567891» con un espacio, o se equivoca en un
   número, y el negocio se registra igual. Recién al publicar lee «Su RUC no
   figura activo y habido en la SUNAT. Regularícelo», aunque su RUC está bien:
   la pantalla trata igual al RUC mal escrito que al RUC de baja.
2. **El RUC no se puede corregir.** Ninguna pantalla ni ruta cambia el RUC de
   un negocio, y Mi cuenta ya no ofrece registrar otro. Rosa queda con un
   negocio que nunca va a publicar.
3. **Una cuenta puede quedarse con muchos RUC.** Abrir un negocio no cuenta
   cuántos abrió ya esa cuenta. Como un RUC tiene un solo negocio (RF-TAL-02),
   quien registra primero el RUC de otro le cierra la puerta al dueño real, y
   el padrón de RUC es público. R27 le da al dueño real un camino para que le
   pasen su negocio, pero es un camino de excepción, que atiende una persona
   del equipo: si una sola cuenta toma cientos de RUC, ese camino se ahoga.
4. **El nombre que se muestra no se compara con nada.** La pantalla pide la
   «razón social» y la ayuda dice «el nombre que figura en su RUC», pero lo
   escrito se guarda como el nombre del negocio, sale tal cual en lo público
   junto a la insignia, y nadie lo compara con la SUNAT. Un negocio con el RUC
   de una ferretería pequeña puede llamarse «Banco X Selección de Personal», y
   la persona del equipo que revisa su primer aviso no ve el RUC ni la razón
   social, solo el nombre escrito.

El ejemplo que más pesa es el último: un aviso falso con el nombre de una
empresa conocida y una insignia verdadera es la forma más común de estafa de
empleo. La insignia dice la verdad sobre el RUC, pero no sobre el nombre.

**Lo que esta ronda es.** Lo mínimo que cierra los cuatro huecos: revisar el
RUC al escribirlo, dejar corregirlo mientras el negocio no publicó, poner un
tope de negocios por cuenta y mostrar, para el RUC de una empresa, la razón
social que da el padrón de la SUNAT al lado del nombre escrito, en lo público y
en la cola del equipo.

**Lo que no repite de R27.** R27 (`../r27-reclamo-del-ruc/especificacion.md`)
es el camino del dueño real cuando su RUC ya está tomado. Esta ronda hace que
ese caso sea raro (el tope) y que se note antes (la razón social a la vista).
R27 pide revisar el formato y el dígito del RUC de un pedido: esta ronda
construye esa revisión una vez, para el registro, y R27 la usa igual.

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: la insignia vale solo si el nombre que la acompaña es verdad |
| 2. Cuánto gana | No aplica |
| 3. Costo en Básico | Casi nada: la revisión del RUC corre en el servidor sin consultar a nadie, y la razón social se guarda solo para los RUC de empresa que tienen un negocio en Talento, unas decenas de letras cada uno, en la carga del padrón que ya corre cada día |
| 4. Sin que nadie explique | El error del RUC sale junto al campo, al registrar, y dice qué revisar. La corrección está en Mi cuenta, en la tarjeta de su negocio. Se comprueba con alguien sin contexto técnico |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | Nada nuevo. Las correcciones quedan anotadas y se pueden contar. Cuántos registros frenó el formato o el tope no se guarda: hoy no hay dónde contarlo sin anotar la cuenta, y esta ronda no lo construye |
| 8. Qué ve otro negocio | Nada nuevo. La razón social de una empresa es pública en la SUNAT. La de una persona natural nunca se guarda (RF-TAL-04) |
| 9. Cortar una venta | No toca ventas. El tope frena abrir un negocio nuevo, nunca uno que ya existe |
| 10. Valores a mano | Ninguno: el tope es una regla de identidad con fecha, y el formato del RUC y su dígito son del paquete del país |
| 11. Bonito y rápido | Un mensaje junto a un campo, un enlace en Mi cuenta, una línea más en la ficha y otra en el caso del equipo. Componentes del catálogo |
| 12. Asusta o promete | Ningún mensaje habla de sanciones. El del RUC dice «revíselo», no «es falso» |
| 13. Trae o retiene | Retiene: hoy Rosa, con un número mal escrito, se queda sin salida y se va |

## Quién lo usa

- **La dueña que registra su negocio** (Rosa, de la Panadería Trigo Dorado).
  Escribe su RUC desde el celular, a veces con espacios o un número cambiado.
- **Quien busca trabajo**, que lee la ficha del negocio antes de postular y
  confía en la insignia.
- **La persona del equipo de Coddvisor** que lee el primer aviso de cada
  negocio (RF-TAL-06).
- **Quien quiere quedarse con RUC ajenos**, al que esta ronda le pone un tope.

## Lo que hace

1. **El RUC se revisa al escribirlo.** Al registrar el negocio, el servidor
   quita los espacios y los guiones, y revisa el RUC con la regla del país: en
   el Perú, once números, un prefijo conocido y su dígito verificador. Si no
   pasa, no se registra nada y el error sale junto al campo del RUC: «Revise su
   RUC: son once números, sin espacios». La pantalla puede revisar lo mismo
   antes de enviar, para ahorrar un viaje, pero quien decide es el servidor.
   No se consulta a la SUNAT para registrar: si su padrón no llegó hoy, Rosa
   igual registra su negocio.
2. **El RUC se corrige mientras el negocio no publicó.** En Mi cuenta, la
   tarjeta de su negocio ofrece «Corregir mi RUC» a la dueña principal mientras
   el negocio no haya enviado ningún aviso a publicar. El RUC nuevo pasa la
   misma revisión del punto 1 y la misma regla de un RUC, un negocio: si ya lo
   usa otro negocio, lee lo mismo que al registrar (RF-TAL-02 y RF-TAL-38).
   Queda anotado quién lo corrigió, cuándo y cuál era el anterior. Desde el
   primer aviso enviado, el RUC ya no se corrige aquí (duda 3).
   Lo que se supo del RUC anterior no vale para el nuevo: una consulta a la
   SUNAT hecha antes de corregir no sirve para publicar, y la razón social que
   se guardó del RUC anterior se borra del negocio. Si alguien pidió ese
   negocio por el camino de R27, corregir cierra su pedido (duda 5).
3. **Una cuenta abre pocos negocios.** Una cuenta puede abrir hasta el tope de
   la regla de identidad (duda 1; la recomendación es 3). El tope cuenta los
   negocios que esa cuenta abrió, siguen activos y donde ella sigue siendo la
   dueña principal. No cuenta los negocios donde la invitaron: un contador que
   trabaja con diez negocios entra por invitación y el tope no lo toca. Tampoco
   cuenta el negocio que el equipo le pasó a su dueña real por R27: deja de
   contar para quien lo abrió, y no cuenta para la dueña real, que no lo abrió.
   Llegado al tope, no se registra nada y Rosa lee que ya
   registró los negocios que se permiten por cuenta, y que si necesita otro
   escriba al equipo. Dos pedidos de la misma cuenta a la vez no pasan el tope
   entre los dos.
4. **La razón social viene de la SUNAT.** Para el RUC de una empresa (el que
   el catálogo del país marca de persona jurídica; en el Perú, hoy, el que
   empieza con 20), la carga diaria del padrón guarda la razón social que dice
   la SUNAT, solo para los RUC que tienen un negocio en Talento y ya se
   consultaron al enviar un aviso. Si la SUNAT la cambia, la carga del día
   siguiente la cambia. Si la línea de ese RUC no se puede leer, la carga anota
   que la miró y no la pudo leer. La del RUC de una persona natural, y la de
   cualquier prefijo que el catálogo no marca de persona jurídica, nunca se
   guarda (RF-TAL-04).
5. **Lo público muestra las dos.** La ficha del negocio de una empresa muestra
   el nombre que escribió el negocio y, debajo, «Razón social en la SUNAT:» con
   la del padrón (duda 2). La de una persona natural no cambia: la insignia sin
   número ni nombre.
6. **El equipo ve el RUC y la razón social.** El caso del primer aviso de una
   empresa en la cola del equipo muestra, al lado del nombre escrito, el RUC y
   la razón social del padrón. Si la carga todavía no la miró (el negocio
   envió su aviso hoy y la carga corre mañana), el caso lo dice, y el equipo no
   puede aprobarlo hasta que la carga la mire (duda 4). Si la carga la miró y
   no la pudo leer, el caso lo dice y pide mirarla en la consulta pública de la
   SUNAT: ahí el equipo sí puede aprobar, para que ningún aviso espere para
   siempre. Nada automático decide: la persona compara y decide, como hoy.
   La lista de negocios del panel sigue sin mostrar el RUC ni la razón social:
   solo el caso del primer aviso de una empresa los muestra, y esa lectura
   queda anotada como hoy.
7. **El RUC que no existe se dice así.** Al publicar, si el padrón dice que el
   RUC no existe, Rosa lee «Ese RUC no figura en la SUNAT. Revíselo», con el
   enlace para corregirlo si todavía puede. El RUC de baja o no habido sigue
   con el mensaje de hoy.
8. **La pantalla de registrar dice lo que pide.** El campo que hoy se llama
   «Razón social» pasa a pedir «Nombre de su negocio», el que conoce su
   clientela, porque la razón social ya no la escribe nadie: la trae la SUNAT.

### Lo que no puede existir

- Un negocio nuevo cuyo RUC no pasa la regla de su país.
- Una cuenta con más negocios abiertos por ella que su tope, ni siquiera con
  dos pedidos a la vez.
- Un RUC corregido en un negocio que ya envió un aviso a publicar.
- Una corrección sin su anotación de quién, cuándo y el RUC anterior.
- Un aviso publicado con la consulta de un RUC que el negocio ya no tiene.
- Una razón social guardada de un RUC de persona natural, o la de un RUC que
  ya no es el del negocio.
- Un pedido de R27 abierto sobre un negocio que ya cambió de RUC.
- Un primer aviso de una empresa aprobado antes de que la carga mire su razón
  social.
- Un primer aviso que espera para siempre una razón social que la carga no
  puede leer.

## Lo que cumple

- **RF-TAL-02 cambia:** el RUC se revisa con la regla del país al registrar,
  se corrige mientras no se publicó y cada cuenta abre negocios hasta su tope.
  Los casos nuevos están en `../../RF-TAL.md`, a aprobar.
- **RF-TAL-04 cambia:** para el RUC de una empresa se guarda la razón social del
  padrón y lo público la muestra; el RUC que no existe tiene su propio mensaje.
  Casos en `../../RF-TAL.md`, a aprobar.
- **RF-TAL-06 cambia:** el caso del primer aviso de una empresa trae el RUC y la
  razón social del padrón, y no se aprueba antes de que la carga la mire.
  Casos en `../../RF-TAL.md`, a aprobar.
- **RF-TAL-38 no cambia:** usa la misma revisión del RUC que construye esta
  ronda.

## Fuera de alcance

- **Consultar a la SUNAT al registrar.** El padrón se usa al publicar, como
  hoy. El tope frena el acaparamiento sin depender del padrón.
- **Cambiar el RUC de un negocio que ya publicó.** Es otro negocio para quien
  busca trabajo; va por el equipo, a mano, como R27.
- **Volver a revisar los negocios ya aprobados.** Al llegar la razón social,
  su ficha la muestra; el equipo no los vuelve a poner en la cola. Hoy son los
  de las tandas cerradas (R21).
- **Comparar los nombres con un programa.** El nombre comercial casi nunca es
  igual a la razón social («Panadería Trigo Dorado» frente a «Inversiones
  Trigo E.I.R.L.»); una marca que salte en casi todos los casos enseña a no
  mirarla. Compara la persona del equipo.
- **El nombre comercial de la SUNAT.** El padrón reducido no lo trae.
- **Cerrar o borrar un negocio para registrar otro.** No existe hoy y no lo
  trae esta ronda.

## Terminado cuando

- Una persona sin contexto técnico escribe su RUC con un espacio o un número
  cambiado, lee junto al campo qué revisar y lo corrige sola.
- Una dueña con un negocio sin publicar corrige su RUC desde Mi cuenta, y uno
  con un aviso enviado ya no ve la opción.
- Con el tope en 3, la cuarta apertura de una cuenta no deja nada en la base, y
  dos aperturas a la vez de una cuenta con 2 negocios dejan uno solo.
- Tras la carga del padrón, la ficha de una empresa muestra su razón social de
  la SUNAT, y la de una persona natural no muestra ningún nombre.
- El caso del primer aviso de una empresa muestra RUC y razón social; antes de
  que la carga la mire no se aprueba, y si la carga no la pudo leer, el caso
  lo dice y sí se aprueba.
- Una dueña que consultó su RUC, lo corrige y publica sin volver a consultar
  no publica: la consulta del RUC anterior no vale para el nuevo.
- Pasan las pruebas de cada caso nuevo de RF-TAL-02, 04 y 06 sobre PostgreSQL,
  y una prueba de punta a punta que nombra RF-TAL-02 recorre el error del RUC y
  su corrección en la web.

## Dudas

- [NECESITA ACLARACIÓN: duda 1, el tope de negocios por cuenta. (a) 3
  (recomendada): cubre a la dueña con su RUC de persona natural y el de su
  empresa, y uno más; el contador entra por invitación y no cuenta. Paga: quien
  de verdad maneja más de tres RUC escribe al equipo. (b) 1: lo más fuerte
  contra el acaparamiento; paga quien tiene dos RUC de verdad, que no es raro.
  (c) 10: casi no molesta a nadie; deja tomar diez RUC por cuenta, y crear
  cuentas de Google cuesta poco.]
- [NECESITA ACLARACIÓN: duda 2, qué nombre ve quien busca trabajo. (a) El nombre
  escrito y, debajo, la razón social de la SUNAT (recomendada): la persona
  reconoce la tienda por su letrero y puede comprobar quién está detrás. Paga
  una línea más en la ficha. (b) Solo la razón social: lo más seguro, pero
  «Inversiones Trigo E.I.R.L.» no dice que es la panadería de la esquina. (c)
  Solo el nombre escrito, y la razón social solo para el equipo: lo de hoy en
  lo público; deja el hueco abierto para los avisos que siguen al primero.]
- [NECESITA ACLARACIÓN: duda 3, hasta cuándo se corrige el RUC. (a) Hasta enviar
  el primer aviso a publicar (recomendada): quien busca trabajo nunca vio otro
  RUC detrás de ese negocio. (b) Hasta que el equipo apruebe el primer aviso:
  más margen para Rosa, pero un aviso en la cola cambiaría de RUC mientras se
  lee. (c) Siempre, con el equipo: es otro camino a mano, como R27.]
- [NECESITA ACLARACIÓN: duda 4, el primer aviso de una empresa sin razón social
  todavía. (a) El equipo espera a que la carga del día siguiente la mire
  (recomendada): la cola ya tarda horas, y aprobar sin comparar es justo el
  hueco. Paga: como la carga solo mira los RUC que ya se consultaron al enviar
  un aviso, toda empresa nueva publica su primer aviso, como pronto, al día
  siguiente de enviarlo. Si la carga no puede leer la línea, el equipo aprueba
  mirando la consulta pública de la SUNAT. (b) El equipo aprueba igual y la
  ficha muestra la razón social cuando llegue: más rápido, pero el primer
  aviso sale sin comparar.]
- [NECESITA ACLARACIÓN: duda 5, qué pasa con un pedido de R27 cuando el
  negocio pedido corrige su RUC. (a) Corregir cierra el pedido con «ya no
  hacía falta» y quien lo pidió lee que ese RUC ya no tiene negocio y puede
  registrarlo (recomendada): la dueña real no espera al equipo. Paga: quien
  registró el RUC ajeno se va sin que el equipo lo mire. (b) Mientras haya un
  pedido abierto, «Corregir mi RUC» no se ofrece y decide el equipo: nada
  escapa a la revisión, pero la dueña real espera al equipo aunque el otro ya
  quería soltar el RUC. En las dos, nunca queda un pedido abierto sobre un
  negocio que ya tiene otro RUC: el equipo pasaría a la dueña real un negocio
  con un RUC que no es el suyo.]

## Aclaraciones

- Los cuatro hallazgos se comprobaron en el código el 20-dic-2026: el contrato
  de abrir un negocio acepta de 1 a 40 letras y la base solo pide que no esté
  vacío; ninguna función ni ruta cambia el RUC de una empresa; abrir un negocio
  traba solo la operación y no cuenta los negocios de la cuenta; la carga del
  padrón descarta el nombre («El nombre nunca se guarda»), la columna de la
  razón social de la empresa existe y queda vacía, el nombre público sale del
  nombre escrito, y el caso del equipo no trae ni el RUC ni la razón social. FA,
  2026-12-20.
- La propuesta de Talento ya preveía que la razón social del RUC 20 saliera del
  padrón y se mostrara (`../../propuestas/talento.md`, «De dónde sale cada
  dato»). Esta ronda la cumple solo para los RUC que tienen negocio. FA,
  2026-12-20.
- La numeración. R27 está en `main`. El número R29 lo dio quien planifica Talento
  esta noche, que reservó R28 para otra ronda; si R28 no llega a `main`, el
  número igual no se repite. FA, 2026-12-20.
- La revisión independiente del 20-dic-2026 (arquitecto y revisores de
  concurrencia y de privacidad, leyendo el código) cambió cinco cosas. (1)
  Hoy publicar usa la consulta más reciente del negocio, sin mirar de qué RUC
  era: si una corrección no la dejara sin valor, un RUC corregido publicaría
  con la insignia del anterior. Por eso el punto 2 dice que lo sabido del RUC
  anterior no vale. (2) La duda 4 tal como estaba dejaba un estado sin salida:
  una línea del padrón que no se puede leer (la primera medición encontró
  tres) no daba nunca la razón social, y el aviso esperaba para siempre. Por
  eso el punto 6 separa «todavía no la miró» de «la miró y no la pudo leer».
  (3) El tope contaba los negocios abiertos, y R27 puede pasarle uno a la
  dueña real: ahora cuenta solo donde quien lo abrió sigue siendo la dueña
  principal. (4) Corregir el RUC con un pedido de R27 abierto dejaba ese
  pedido apuntando a un negocio con otro RUC: se suma la duda 5. R27 todavía
  no tiene plan: la ronda que se construya segunda cumple esa regla. (5) El
  contrato de hoy de la lista de negocios del panel dice «nunca el RUC, la
  razón social ni la dirección». Esta ronda no cambia esa lista: suma el RUC y
  la razón social solo al caso del primer aviso de una empresa, a propósito y
  a la vista, y nunca para una persona natural. FA, 2026-12-20.
