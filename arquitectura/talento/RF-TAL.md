# RF-TAL Coddvisor Talento: publicar y postular

Coddvisor Talento (talento.coddvisor.com) de verdad, en el monorepo nuevo,
sobre lo compartido de la ola 0. Un negocio con RUC publica un aviso de
trabajo con el sueldo a la vista, una persona postula desde su celular y los
dos saben siempre en qué va la postulación. Lo construye el módulo `empleo`,
con las cuentas y los roles de `identidad` (`../modulos/empleo.md` y
`../modulos/identidad.md`). Lo que se decidió y por qué está en
`propuestas/talento.md`, «Lo que se decidió el 6 de diciembre de 2026:
construir Talento de verdad».

Cumplir estos requerimientos no abre Talento al público: eso pide además la
lista para abrir de esa propuesta (`../bases/07-primer-alcance.md`, «Construir
no es abrir»).

La constitución de Talento. Talento cumple los diez principios de
Coddvisor (`../bases/01-principios.md`) y, además, estos nueve. Valen para
todos y no se pueden configurar. Cada uno dice cómo se comprueba; si todavía
no se comprueba solo, también lo dice. Un principio se cambia a la vista, en
su propia solicitud, como dice el `CLAUDE.md` de la raíz. (Decidida por la
fundadora el 8-dic-2026. Reemplaza las tres reglas del dominio que había
aquí, que son los principios 2, 8 y 9.)

1. La especificación manda. Nada se construye sin su requerimiento en
   este archivo. Si falta una decisión, se detiene el trabajo y se pregunta.
   Se comprueba: el informe por ola de `pnpm verificar` frena toda prueba de
   `aplicaciones/talento/` o `modulos/empleo/` que no nombra un RF-TAL.
2. Nada automático decide sobre personas. Ninguna regla ni inteligencia
   artificial ordena, filtra ni esconde a quien postula. Se comprueba:
   RF-TAL-21, en `aplicaciones/servidor/pruebas/nada-automatico.test.ts`.
   (Cambio del 22-dic-2026, papel al día: antes decía «con su prueba todavía
   por escribir»; la prueba existe desde el 12-dic-2026, R10 T27.)
3. Los datos son de la persona. El negocio ve solo lo que ella envió, y
   olvidarla se cumple entero. Se comprueba: RF-TAL-10, 11, 16 y 20.
4. Un aviso que discrimina no se publica. Se comprueba en parte: hoy
   cualquiera lo reporta y el equipo lo retira (RF-TAL-17). Que no llegue a
   publicarse llega con R22 (`rondas/r22-contra-el-abuso/`, RF-TAL-36), antes
   de abrir al público. (Cambio del 17-dic-2026: antes decía R9, que no lo
   trae. Cambio del 22-dic-2026, papel al día: decía «en su propia ronda»; esa
   ronda es R22.)
5. El sueldo, a la vista y nunca bajo el mínimo. Se comprueba: RF-TAL-03.
   Queda un hueco conocido, guardado como falla esperada en
   `paquetes/base/pruebas/minimo-con-dias-migracion.test.ts`: si el mínimo
   sube mientras el aviso espera al equipo, al aprobarlo queda visible por
   debajo del mínimo nuevo. RF-TAL-03 todavía no tiene ese caso y ninguna
   ronda lo cierra. (Nota del 22-dic-2026, papel al día.)
6. A quien busca trabajo nunca se le cobra; paga el negocio. Se
   comprueba: RF-TAL-22, en `aplicaciones/servidor/pruebas/no-se-cobra.test.ts`.
   (Cambio del 22-dic-2026, papel al día: antes decía «con su prueba todavía
   por escribir»; la prueba existe desde el 12-dic-2026, R10 T28.)
7. Rápido, y sin red no se pierde nada. Un pedido repetido con el mismo
   número de operación da lo mismo que uno; el de antes de olvidarse se rechaza,
   para que nada vuelva (RF-TAL-16). Se comprueba: RF-TAL-02, 08 y 16,
   y el peso de cada página, RF-TAL-27. Lo que tarda un toque se mide aparte
   (RF-TAL-41). El borrador que se guarda sin red todavía no se comprueba.
8. El primer día no se cuenta fuera de Talento. Todavía no se comprueba:
   llega con el primer día, en R12.
9. La valoración y los motivos los ven solo la persona y ese negocio. Se
   comprueba: RF-TAL-12, para los motivos. La valoración llega en R13.

Cómo se lee, cómo se cambia y qué es cada parte:
`../requerimientos/LEEME.md`.

## RF-TAL-01 Entrar con Google

Ola: 5

**La regla.** Se entra a Talento con Google o con un código que llega al correo
(RF-TAL-55), con la misma cuenta de todo Coddvisor. (Cambio del 23-dic-2026, R47,
aprobado por FA ese día: antes decía «solo con Google». Lo que sigue es de
Google.) Entrar crea solo la cuenta, nunca un negocio (RF-NEG-01). A la
persona se la reconoce por el identificador que le da Google, nunca por su
correo. Con Talento cerrado, la cuenta nace solo si hay un alta permitida
vigente a esa fecha; con Talento abierto, nace sin ella (RF-TAL-33; cambio del
17-dic-2026, a aprobar por la fundadora). En los dos casos el correo viene
verificado por Google. Una vuelta de Google abre una sola sesión, y la entrada
vence a los 10 minutos. (Cambio del 23-dic-2026, R32, a aprobar
por FA en su solicitud: antes decía «la verificación de entrada se usa una vez y vence».)
Después de entrar, el regreso solo va al origen de Talento. No se
guardan los tokens de Google, se piden solo el identificador, el correo y el
perfil, y la sesión se guarda resumida. La cookie de la sesión es solo del
dominio de Talento: HttpOnly, Secure, SameSite Lax, con Path en la raíz y sin
Domain. Un pedido que cambia algo y no viene del origen de Talento se rechaza.
El nombre y la foto de la cuenta los da Google al entrar, y ninguna ruta deja
cambiarlos: ni Talento ni el sistema, que comparten la cuenta, tienen una
puerta para editarlos. (Cambio del 20-dic-2026, a aprobar por la fundadora:
antes, la regla no lo decía, y la ruta de la librería de cuentas que los
cambia seguía abierta.)
Empezar a entrar no escribe en la base: la verificación de entrada viaja
cifrada en una cookie del navegador que vence con ella. Empezar a entrar tiene
su propio tope, 30 veces por minuto por conexión, y una IPv6 cuenta por su red
/64. Unir otra cuenta de Google no existe. (Cambio del 22-dic-2026, R32,
aprobado por FA el 22-dic-2026: antes, la verificación de entrada quedaba en la
base para siempre, y solo el freno general acotaba cuántas veces se empezaba a
entrar.)

**De fábrica.** Nada: es igual para toda persona.

**Casos que cubre su prueba:**

- Dado una persona sin cuenta, cuando entra con Google, entonces nace solo su
  cuenta, queda su cookie con esos atributos y no nace ningún negocio.
- Dado una cuenta que ya existe, cuando Google devuelve el mismo identificador
  con otro correo, entonces es la misma cuenta. No si ese Google se soltó antes,
  porque alguien entró con un código a ese correo (RF-TAL-55).
- Dado una cuenta que ya existe, cuando llega el mismo correo con otro
  identificador de Google, entonces no se une a ella.
- Dado Talento cerrado y sin un alta permitida vigente a la fecha, o un correo
  que no viene verificado, cuando la persona entra, entonces no nace la cuenta.
- Dado una vuelta de Google que ya entró, cuando la misma vuelta se presenta
  otra vez, con el navegador o con la cookie copiada, entonces no abre otra
  sesión. (Cambio del 22-dic-2026, R32, aprobado por FA el 23-dic-2026: antes
  decía «una verificación de entrada ya usada».)
- Dado una entrada que empezó hace más de 10 minutos, cuando la persona vuelve
  de Google, entonces no abre la sesión.
- Dado una entrada que empezó, termine o no, entonces la base no guarda ninguna
  verificación de ella; y quien vuelve de Google antes de que venza termina de
  entrar.
- Dado una conexión que ya empezó a entrar tantas veces como su tope, cuando
  empieza otra vez, entonces la persona lee que hay demasiados intentos y
  cuánto esperar, y la base no guarda nada; desde otra conexión se entra como
  siempre.
- Dadas dos direcciones IPv6 de la misma red /64, cuando empiezan a entrar,
  entonces comparten el tope.
- Dado una persona con la sesión abierta, cuando pide unir otra cuenta de
  Google, entonces no existe la ruta y la base no guarda nada.
- Dado un regreso que apunta a otro sitio, cuando termina la entrada, entonces
  la persona vuelve al origen de Talento.
- Dado que Google no responde, cuando la persona intenta entrar, entonces la
  pantalla se lo dice en palabras del dueño y le deja reintentar, sin ofrecer
  correo y contraseña.
- Dado quien abre Talento dentro de otra aplicación (Facebook, Instagram y
  parecidos), cuando está por entrar, entonces lee que desde ahí no se entra
  con Google, con el enlace para copiarlo, y el botón de Google sigue. (21-dic-2026,
  a aprobar por la fundadora.) Si puede entrar con su correo (RF-TAL-55), eso va
  primero, en lugar del enlace y del botón. (Cambio del 23-dic-2026, R47.)
- Dado una entrada que terminó bien, entonces la base no guarda ningún token
  de Google y la sesión está guardada resumida.
- Dado un pedido que cambia algo sin el origen de Talento, entonces se
  rechaza. Dado un pedido sin sesión a la cuenta, entonces responde 401 con su
  clave de texto.
- Dado una persona con la sesión abierta, cuando pide cambiar el nombre o la
  foto de su cuenta, entonces no existe la ruta y la cuenta sigue como la dejó
  Google.

## RF-TAL-02 El negocio nace al publicar el primer aviso

Ola: 5

**La regla.** Quien publica su primer aviso abre su negocio en ese momento,
por pasos: nacen su empresa, con su RUC, su local, con su dirección y su
distrito, y su membresía de dueño principal (RF-NEG-03 y RF-NEG-04). Todo
ocurre entero o no ocurre, y el mismo número de operación no abre dos
negocios. Un RUC tiene un solo negocio activo en cada país: quien llega con un
RUC que ya usa otro negocio no abre uno nuevo, y lee que le pida a su dueño
que lo invite (RF-TAL-18) o, si el RUC es suyo y otra persona lo registró
primero, que pida que le pasen ese negocio (RF-TAL-38). (Cambio del 9-dic-2026,
R10: antes, el mismo RUC podía abrir varios negocios.) (Cambio del 20-dic-2026,
R27, a aprobar por la fundadora: antes, la pantalla solo ofrecía pedir la
invitación, y quien llegaba segundo con el RUC de su propio negocio no tenía
salida dentro de Talento.) (Cambio del 11-dic-2026: antes, desde R14 ese
mismo día, quien lo abría decía su cargo, y su plazo para subir la Ficha RUC
empezaba ese día. La Ficha queda como no funcional, en RNF-SEG-07.)
(Cambio del 16-dic-2026, R20: el distrito del local se elige de la lista
oficial del país, y la pantalla dice que es el primer local y que los demás se
suman después (RF-TAL-32). Antes, el distrito se escribía.)

El RUC se revisa al escribirlo con la regla del país (en el Perú, once
números, un prefijo conocido y su dígito verificador), sin consultar a la
SUNAT; si no pasa, no nace nada y el error sale junto al campo. La dueña
principal lo corrige mientras el negocio no haya enviado ningún aviso a
publicar, con la misma revisión y la misma regla de un RUC, un negocio, y la
corrección queda anotada con quién, cuándo y el RUC anterior. Lo que se supo
del RUC anterior (su consulta, su razón social) no vale para el nuevo. Una
cuenta abre negocios hasta un tope: cuentan los que abrió y donde sigue siendo
la dueña principal; los negocios donde la invitaron no cuentan. (Cambio
del 20-dic-2026, R29, aprobado por FA el 22-dic-2026: antes, el RUC entraba sin
revisar, no se podía corregir y una cuenta abría negocios sin límite.)

Quien ya guardó su perfil para buscar trabajo, o postuló, no abre su negocio con esa
cuenta: lee que use otro correo (RF-TAL-60). (Cambio del 29-dic-2026, R53; rige cuando lo
diga RF-TAL-60.)

**De fábrica.** Con fecha, como regla de identidad: los negocios que abre una
cuenta (3, confirmado por FA el 22-dic-2026 en la duda 1 de R29). La regla
del RUC es del paquete
del país.

**Casos que cubre su prueba:**

- Dado una cuenta sin negocio, cuando abre su negocio para publicar, entonces
  existen su empresa, su local y su dueño principal, y nada más.
- Dado un pedido de abrir el negocio que se repite con el mismo número de
  operación, entonces queda un solo negocio y la segunda respuesta es la
  misma que la primera.
- Dado que falla un paso del alta, entonces no queda ni la empresa, ni el
  local, ni la membresía.
- Dado un RUC que ya tiene un negocio activo en el país, cuando otra cuenta
  abre su negocio con ese RUC para publicar, entonces no nace ningún negocio
  y lee que le pida a su dueño que lo invite.
- Dado un RUC que ya tiene un negocio activo en el país, cuando otra cuenta
  intenta abrir su negocio con él, entonces lee las dos salidas, pedir la
  invitación a su dueño o pedir que le pasen el negocio (RF-TAL-38), y ninguna
  dice el nombre, el correo ni nada de quien lo registró primero. (R27, a
  aprobar por la fundadora.)
- Dado quien ya abrió su negocio o aceptó una invitación, cuando entra otra
  vez, desde el mismo equipo u otro, entonces ve su negocio sin registrarlo de
  nuevo. Si trabaja en más de uno, no se elige ninguno hasta que haya una
  pantalla para elegirlo, y nunca se elige uno donde ya no trabaja. (Cambio del
  17-dic-2026: antes, la sesión nueva nacía sin
  negocio y la cuenta ofrecía registrarlo otra vez.)
- Dado quien acaba de entrar y trabaja en un solo negocio, cuando lo primero
  que abre es el enlace de algo de su negocio (una postulación, un aviso, sus
  avisos o su equipo), entonces lo ve, responda o no antes su cuenta. (Cambio
  del 23-dic-2026: antes, si su cuenta tardaba, leía que no existe.)
- Dado quien trabaja en dos o más negocios y todavía no eligió, cuando va a lo
  de su negocio, entonces ve la lista con el nombre y su rol en cada uno, el
  último que usó primero, y ve y cambia solo lo del que elige. Buscar trabajo
  y postular no piden elegir. Puede cambiar de negocio sin volver a entrar.
  (R24; se cumple cuando se construya: hasta entonces rige el caso anterior.)
- Dado un RUC con espacios o guiones, cuando se registra, entonces se guarda
  solo con sus números. (R29, aprobado por FA el 22-dic-2026.)
- Dado un RUC con el dígito verificador mal, con menos números o con un
  prefijo que el país no conoce, cuando se registra, entonces no nace ningún
  negocio y el error sale junto al campo del RUC. (R29, aprobado por FA el 22-dic-2026.)
- Dado una cuenta que ya abrió los negocios de su tope, cuando abre otro,
  entonces no nace nada y lee a quién escribir. Dos aperturas a la vez de una
  cuenta a un negocio del tope dejan una sola. Repetir una apertura con su
  número de operación no choca con el tope. Un negocio que abrió y donde ya
  no es la dueña principal no cuenta. (R29, aprobado por FA el 22-dic-2026.)
- Dado una cuenta invitada a varios negocios, cuando abre el suyo, entonces
  esas invitaciones no cuentan para el tope. (R29, aprobado por FA el 22-dic-2026.)
- Dado la dueña principal de un negocio sin ningún aviso enviado a publicar,
  cuando corrige su RUC, entonces el negocio queda con el RUC nuevo y la
  corrección queda anotada. Con un aviso enviado, o sin ser la dueña
  principal, no se corrige. Si el RUC nuevo ya tiene un negocio, lee lo mismo
  que al registrar. Una consulta del RUC anterior no sirve para publicar con
  el nuevo. (R29, aprobado por FA el 22-dic-2026.)

## RF-TAL-03 Sueldo y unidad obligatorios, nunca bajo el mínimo

Ola: 5

**La regla.** Cada aviso tiene una o más opciones. Cada opción dice su sueldo
bruto, su unidad de pago (por hora, por día, por semana o al mes, de un
catálogo), sus horas por semana, sus días por semana y cuántas personas
busca. Las horas caben en los días. Al publicar, el sueldo de cada opción se
compara con el sueldo mínimo vigente a la fecha de publicar, convertido a su
unidad con la regla del país, que es un dato con fecha y fuente. Si el
promedio del día llega al umbral del país (4 horas en el Perú), lo que se
gana en la semana, llevado al mes, tampoco baja del mínimo mensual. El
promedio divide las horas entre la semana laboral de la empresa, 5 o 6 días:
6 si la opción trabaja 6 días o más, y 5 si trabaja menos. Lo de la semana
cuenta el descanso semanal pagado en proporción a los días trabajados. Si
queda debajo, no se publica. Un cambio del mínimo después no toca lo que ya
está publicado: rige al renovar. (Cambio del 8-dic-2026: antes, cada opción
no decía sus días y solo se comparaba el sueldo convertido a su unidad: 40
horas por semana a S/ 5.13 la hora se publicaban aunque en el mes dieran
menos del mínimo.)

**De fábrica.** El tope de opciones por aviso es un derecho del plan
(RF-PLA-02). El mínimo, su regla de conversión, el umbral de horas al día, la
semana laboral de 5 o 6 días y el descanso pagado vienen del paquete del país.
Con qué crece cada unidad (horas, días o ninguna) es un dato de su catálogo.

**Casos que cubre su prueba:**

- Dado una opción sin sueldo, sin unidad, sin horas o sin días por semana,
  cuando se publica, entonces se rechaza y la pantalla dice qué falta.
- Dado una opción con más horas que las que caben en sus días, cuando se
  guarda, entonces se rechaza.
- Dado una opción por día cuyo sueldo, convertido con la regla del país, queda
  bajo el mínimo vigente a la fecha de publicar, cuando se publica, entonces
  se rechaza.
- Dado una opción por hora de 40 horas en 5 días, cuando su sueldo llevado al
  mes con el descanso queda bajo el mínimo (S/ 5.97), entonces se rechaza; en
  el límite (S/ 5.98), se publica.
- Dado una opción justo en el umbral (20 horas en 5 días), cuando queda bajo
  el mínimo del mes, entonces se rechaza; con una hora menos rige solo la
  conversión por unidad.
- Dado un trabajo de fin de semana (16 horas en 2 días), cuando se publica a
  S/ 41 el día, entonces se publica: no llega a 4 horas de promedio sobre 5
  días.
- Dado un aviso publicado, cuando sube el mínimo al día siguiente, entonces el
  aviso sigue igual hasta que se renueve.
- Dado un aviso con más opciones que las de su plan, cuando se publica,
  entonces se rechaza.
- Dado un aviso nuevo, cuando se guarda sin publicar, entonces se abre su
  página y dice que quedó guardado. Mientras abre, el editor sigue ocupado y
  no recibe otro toque.
- Dado una opción con su sueldo, su unidad, sus horas y sus días, cuando queda
  bajo el mínimo, entonces la pantalla lo dice antes de publicar, con el monto
  mínimo para esas horas, y no pasa al paso siguiente; guardar sin publicar sí
  se puede. (R40, 23-dic-2026.)
- Dado cualquier opción, entonces lo que la pantalla dice del mínimo y lo que el
  servidor decide al publicar son lo mismo. (R40.)
- Dado que el mínimo no se pudo leer, entonces la pantalla no dice nada de él, se
  puede avanzar y el servidor decide al publicar. (R40.)

## RF-TAL-04 Solo publica un negocio con RUC activo y habido

Ola: 5

**La regla.** Solo publica un negocio cuyo RUC está activo y habido, según la
consulta del paquete del país. Si después el RUC deja de estarlo, sus avisos
públicos se pausan en la misma transacción que lo anota. El RUC que empieza
con 10, el de una persona, nunca sale en lo público, y no se guarda su razón
social.

Un trabajo de fondo vuelve a consultar el RUC de cada negocio con avisos a
la vista cuando su última consulta tiene más horas que las de la política. Si
la consulta no responde, no anota ni pausa nada. Cuando el RUC vuelve a estar
activo y habido, los avisos pausados no vuelven solos: el negocio los
reanuda. (Cambio del 7-dic-2026: antes, el RUC solo se consultaba al publicar
y no había nada de fábrica.)

En el Perú, la consulta lee el padrón de SUNAT, que se trae solo una vez al
día. Si el padrón de un día no llega, se usa el último que llegó mientras
no pase el plazo del país; pasado el plazo, la consulta cuenta como
que no responde. Ningún RUC publica sin pasar por el padrón. (Cambio del
8-dic-2026, R9: antes no había consulta real ni plazo. Cambio del
10-dic-2026, R9: salió la regla que daba por activo un RUC que empieza con
99 en una base marcada de prueba, porque ya no hay base de prueba.)

Para el RUC de una empresa, la carga del padrón guarda la razón social que
dice la SUNAT, solo de los RUC que tienen un negocio, y lo público la muestra
debajo del nombre que escribió el negocio. Al publicar, el RUC que no está en
el padrón se dice así («no figura en la SUNAT, revíselo»), distinto del RUC de
baja o no habido. (Cambio del 20-dic-2026, R29, aprobado por FA el 22-dic-2026:
antes, lo público mostraba solo el nombre escrito y nadie lo comparaba con la
SUNAT, y el RUC que no existe leía el mismo texto que el de baja.)

**De fábrica.** Con fecha, en la política de empleo: las horas entre una
consulta del RUC y la siguiente (24). Con fecha, como dato del país que
siembra su paquete: los días que puede tener el padrón antes de que la
consulta cuente como que no responde (3 en el Perú).

**Casos que cubre su prueba:**

- Dado un negocio con RUC de baja o no habido, cuando publica, entonces se
  rechaza y se le dice qué hacer.
- Dado un negocio con avisos publicados, cuando su RUC pasa a no habido,
  entonces sus avisos públicos se pausan en la misma transacción.
- Dado un aviso pausado, cuando el negocio toca «Publicar otra vez» con el
  RUC activo y habido, entonces vuelve a la vista; si el RUC sigue igual o la
  consulta no responde, sigue pausado y la pantalla dice qué hacer.
- Dado un aviso pausado que dos personas del negocio, o dos pestañas, ven
  pausado, cuando las dos tocan «Publicar otra vez», a la vez o una después,
  entonces la primera lo vuelve a mostrar y la segunda no lo renueva: no gasta
  otra publicación del mes, no crea otra versión ni cambia su vencimiento.
- Dado un negocio con avisos a la vista y su última consulta más vieja que el
  plazo, cuando corre el trabajo de fondo y el RUC ya no está activo y
  habido, entonces la consulta se anota y sus avisos se pausan; el mismo
  trabajo repetido anota una sola vez, y sin respuesta de la consulta no se
  pausa nada.
- Dado un negocio con RUC que empieza con 10, cuando publica, entonces lo
  público muestra la insignia «RUC activo y habido» sin el número ni el nombre
  de la persona.
- Dado un padrón que llegó hace más días que el plazo, cuando un negocio
  publica, entonces la consulta cuenta como que no responde: no publica, la
  pantalla dice que no está disponible y la revisión de fondo no pausa nada.
  Con un padrón dentro del plazo, la consulta responde con ese padrón.
- Dado un RUC que no está en el padrón, empiece con lo que empiece, cuando
  se publica, entonces se rechaza como un RUC que no existe.
- Dado ese rechazo, entonces el negocio lee que el RUC no figura en la SUNAT y
  que lo revise, y si todavía puede corregirlo (RF-TAL-02), el enlace para
  hacerlo. (R29, aprobado por FA el 22-dic-2026.)
- Dado un negocio con RUC de empresa, cuando corre la carga del padrón,
  entonces queda su razón social de la SUNAT y su ficha pública la muestra
  debajo del nombre escrito. Con un RUC que el catálogo del país no marca de
  persona jurídica (en el Perú, por ejemplo, el que empieza con 10), no se
  guarda ni se muestra ninguna razón social. (R29, aprobado por FA el 22-dic-2026.)

## RF-TAL-05 Las publicaciones salen del plan

Ola: 5

**La regla.** Cada publicación y cada renovación gasta una publicación del
mes, que se anota en un libro. No gasta volver a publicar un aviso que se cerró
para corregirlo, dentro del plazo para corregir y antes de su fecha de
vencimiento, que conserva (RF-TAL-23). (Cambio del 8-dic-2026.) Cuántas trae cada mes es un derecho del plan,
nunca un ajuste del negocio. Dos publicaciones a la vez no gastan juntas la
última. El plan de un negocio va por tramos con fecha, y dos tramos del mismo
negocio no se cruzan: la base rechaza el segundo. (Cambio del 9-dic-2026, R10:
antes no lo decía, y si dos tramos se cruzaban la base elegía uno sin avisar.)
El libro suma un asiento: la devolución de las publicaciones que gastó el
primero cuando se pasa un negocio (RF-TAL-38); no borra ninguno anterior.
(Cambio del 20-dic-2026, R27, a aprobar por la fundadora.)

**De fábrica.** Las publicaciones al mes de cada plan son filas de derechos
(RF-PLA-02). Las cambia un administrador del repositorio, no el negocio.

**Casos que cubre su prueba:**

- Dado un negocio con una publicación disponible en el mes, cuando publica dos
  avisos a la vez, entonces uno sale y el otro se rechaza.
- Dado el primer día de un mes nuevo, entonces vuelve a tener las de su plan
  sin que nada se reinicie: se cuentan las del mes.
- Dado un aviso cerrado para corregir, cuando se publica otra vez dentro del
  plazo y antes de vencer, entonces no gasta una publicación y conserva su
  fecha de vencimiento; fuera de ese plazo, gasta una renovación.
- Dado un tramo del plan de todo enero, cuando se guarda otro del 15 de enero
  al 15 de febrero para el mismo negocio, entonces se rechaza; uno que empieza
  cuando el otro termina, o el de otro negocio, se guarda.
- Dados dos tramos que se cruzan, guardados a la vez, entonces queda uno.
- Dado un negocio que pasó a otra dueña, entonces el libro tiene un asiento
  nuevo de devolución y los anteriores siguen sin cambio.
- Dado un negocio que usó 1 de sus 3 publicaciones del mes, cuando abre
  «Publicar un aviso», entonces lee que le quedan 2; con las 3 usadas, lee que
  no le queda ninguna y puede guardar el aviso sin publicarlo. (R40,
  23-dic-2026.)
- Dado un negocio, entonces solo quien puede publicar en alguno de sus locales
  lee cuántas le quedan, y nunca las de otro negocio. (R40.)

## RF-TAL-06 El equipo de Coddvisor lee el primer aviso

Ola: 5

**La regla.** El primer aviso de cada negocio no sale al público sin la
revisión del equipo de Coddvisor. Lo leen la fundadora, un administrador del
repositorio y quien ellos sumen con el rol de revisar o de administrar
(RF-TAL-52), con un rol del equipo que no es de ningún negocio. Mientras Talento
está cerrado (RF-TAL-33), revisar se abre con haber entrado con Google hace menos
de 12 horas, o con el segundo paso, que es el código de su app; antes de abrirlo,
el segundo paso vuelve a ser obligatorio. Usar la página no alarga las 12 horas.
(Cambio del 23-dic-2026, R50, aprobado por FA: antes, el segundo paso era
obligatorio siempre.) Cada lectura del equipo queda anotada, con quién, cuándo y
por qué puerta. El equipo no ve postulaciones, salvo las de un aviso
reportado. Aprobar libera el aviso; rechazar lo deja sin publicar, con su
motivo de una lista cerrada. (Decisión D4 de la fundadora, del 6-dic-2026.)
(Cambio del 11-dic-2026: antes, desde R14 ese mismo día, el primer aviso de
un negocio que abrió un cargo de apoyo no se aprobaba sin la Ficha RUC.)
Con el primer aviso ya aprobado, si una empresa suma un local o cambia la
dirección, el distrito, la ubicación o la referencia de uno, el equipo lo mira en un caso aparte y
dice si vale; el aviso no espera (RF-TAL-67). (Cambio del 29-dic-2026, R60,
decidido por FA: antes, la dirección se miraba solo con el primer aviso.) También esperan al equipo los avisos de RF-TAL-36. (Cambio del 17-dic-2026, a
aprobar por la fundadora.) El caso del primer aviso de una empresa muestra, al
lado del nombre escrito, su RUC y la razón social del padrón (RF-TAL-04), y no
se aprueba antes de que la carga del padrón la mire; si la miró y no la pudo
leer, el caso lo dice y el equipo la mira en la consulta pública de la SUNAT. (Cambio del 20-dic-2026,
R29, aprobado por FA el 22-dic-2026: antes, el equipo veía solo el nombre escrito.)

**De fábrica.** Quién forma el equipo es una lista que cambia un
administrador del repositorio, no un negocio. Esa lista es el piso fijo (la
fundadora y un administrador del repositorio): ningún pedido de acceso entre
sistemas la quita. Además entran quienes tienen un pedido aceptado por las dos
partes (RF-NEG-12). (Cambio del 10-dic-2026: antes, la lista era la única forma
de entrar al equipo.) También entra quien acepta una invitación de quien
administra (RF-TAL-52). (Cambio del 23-dic-2026, R44, aprobado por FA.) Qué
partes del panel se abren sin el segundo paso, por cuántas horas y hasta cuándo son
datos con fecha, que cambia un administrador del repositorio por el flujo revisado.
(R50.)

**Casos que cubre su prueba:**

- Dado el primer aviso de un negocio, cuando se publica, entonces queda en la
  cola del equipo y no sale en lo público.
- Dado una persona del equipo que entró con Google hace menos de 12 horas, sin el
  segundo paso, cuando abre la cola, entonces la ve y puede resolver un caso; a las
  12 horas ya no, aunque haya seguido usando la página, hasta que entra otra vez o
  da el segundo paso. (R50, aprobado por FA el 23-dic-2026: antes, sin el segundo
  paso no la veía.)
- Dada la regla de R50 cerrada, cuando una persona del equipo abre la cola sin el
  segundo paso, entonces no la ve, aunque acabe de entrar.
- Dada una cuenta de Google sin lugar en el equipo, cuando abre la revisión,
  entonces no ve nada de ella, y lee con qué correo entró. (R50.)
- Dado una persona del equipo que perdió la clave antes de su primer código,
  cuando abre la cola, entonces puede preparar otra y la anterior ya no sirve;
  con la app ya confirmada, no se le ofrece. (23-dic-2026, a aprobar con su
  solicitud.)
- Dado una persona del equipo, cuando lee un caso de la cola, entonces queda
  anotada su lectura.
- Dado una persona del equipo, cuando pide las postulaciones de un aviso sin
  reporte, entonces no las recibe.
- Dado el segundo aviso de un negocio con el primero aprobado, y sin frases de
  las listas (RF-TAL-36), cuando se publica, entonces sale sin pasar por la
  cola.
- Dado un aviso rechazado sin su motivo, cuando se guarda, entonces la base
  lo impide, aunque el programa lo intente.
- Dado el primer aviso de una empresa, cuando el equipo abre su caso,
  entonces ve el RUC y la razón social del padrón al lado del nombre escrito;
  si la carga todavía no la miró, el caso lo dice y aprobar se niega; si la
  miró y no la pudo leer, el caso pide mirarla en la consulta pública de la
  SUNAT y aprobar se puede. (R29, aprobado por FA el 22-dic-2026.)

## RF-TAL-07 La lista pública se ve sin cuenta

Ola: 5

**La regla.** Cualquiera ve los avisos publicados sin entrar: el puesto, las
opciones con su sueldo, el distrito con su provincia, el oficio y la fecha.
Lo público no trae
la dirección exacta ni dice qué negocio está detrás en su fila: el nombre y
la insignia salen de la ficha pública. Lo público se puede guardar en el
borde; todo lo demás responde sin guardarse en ninguna caché. Un aviso
publicado o pausado siempre tiene su fecha de publicación y la de
vencimiento, y la lista no recorre lo vencido. (Cambio del 9-dic-2026, R10:
antes, la base aceptaba un aviso publicado sin fechas, y la lista recorría lo
vencido cuando una página no se llenaba.)
(Cambio del 16-dic-2026, R20: el distrito va con su provincia. Antes, solo el
distrito, y dos ciudades podían verse iguales.)
El inicio muestra su encabezado sin esperar al servidor. (Cambio del
23-dic-2026, EX-20, a aprobar por la fundadora: antes, quedaba en blanco hasta
que respondían la cuenta, los avisos y los catálogos.)

**De fábrica.** Nada: es igual para todos.

**Casos que cubre su prueba:**

- Dado un aviso publicado, cuando alguien sin cuenta lo abre, entonces ve el
  puesto, el sueldo y el distrito, y no ve la dirección exacta.
- Dado una respuesta que no es pública, entonces lleva la orden de no
  guardarse en ninguna caché.
- Dado la lista pública, cuando se piden más avisos, entonces llegan por
  cursor y nunca sin límite.
- Dado un aviso publicado o pausado sin fecha de publicación o de
  vencimiento, entonces la base no lo guarda, aunque el programa lo intente.
- Dados miles de avisos vencidos y pocos a la vista, cuando se pide la última
  página, entonces solo se leen los publicados dentro de los días de
  publicación más largos de cualquier plan.
- Dado un aviso publicado con los días más largos de cualquier plan, entonces
  sigue en la lista hasta su último día.
- Dado que la lista no filtra por lugar, entonces los textos que hablan de
  ella no prometen trabajos cercanos. (21-dic-2026, a aprobar por la
  fundadora.)
- Dado que la cuenta, los avisos y los catálogos todavía no responden, cuando
  se abre el inicio, entonces su titular ya se ve y es el mismo hasta el
  final. La lista dice que está cargando y nunca que no hay avisos, y nada
  cambia de lugar al llegar cada respuesta (EX-20). (23-dic-2026, a aprobar
  por la fundadora.)
- Dado que la cuenta todavía no responde, cuando se ve el inicio, entonces la
  cabecera no ofrece entrar ni da por hecho que la persona entró. Y si la
  persona toca un aviso, la página nueva dice que está cargando hasta saber
  quién mira, y recién ahí ofrece postular (EX-20). (23-dic-2026, a aprobar
  por la fundadora.)

## RF-TAL-08 Postular

Ola: 5

**La regla.** La persona arma un perfil rápido y postula a una opción de un
aviso público. Solo postula quien cumple la edad mínima, que es la mayor entre
la de la ley del país y la de la política de Talento (18 al abrir). Hay una
postulación por aviso y cuenta, salvo que el aviso se cerró o venció sin
responderle: si vuelve a publicarse, puede postular otra vez, y la anterior
queda en su historia (RF-TAL-23). (Cambio del 8-dic-2026: antes, una sola
postulación por aviso y cuenta, siempre.) La postulación guarda la copia de lo que la
persona envió, la versión del aviso que aceptó y la versión del texto de
consentimiento. Las preguntas del aviso solo salen de un catálogo de
preguntas permitidas. Si se descubre que quien postuló es menor de la edad
mínima, se cierra todo lo suyo y se olvida (RF-TAL-16). El texto de una
versión del consentimiento no se edita nunca: lo que guarda la postulación es
su número, y ese número tiene que seguir diciendo lo que la persona aceptó.
Cambiar el texto es crear una versión nueva. (Cambio del 20-dic-2026, a aprobar
por la fundadora: antes, la regla no lo decía y nada impedía cambiar el texto
de una versión ya aceptada.)
Quien toca Postular sin sesión entra (RF-TAL-01) y vuelve al mismo aviso, en
el mismo paso: la entrada le dice a qué puesto va a postular. El regreso se
arma solo con el número de un aviso y lleva a la ficha de ese aviso en
Talento; nunca usa una dirección que llegó escrita en el pedido. (Cambio del
20-dic-2026, R30, aprobado por FA el 22-dic-2026: antes, entrar llevaba
siempre a la cuenta y el aviso se perdía.)

La cuenta de quien trabaja en un negocio no postula: lee que use otro correo
(RF-TAL-60). (Cambio del 29-dic-2026, R53; rige cuando lo diga RF-TAL-60.)

**De fábrica.** La edad mínima de la política de Talento es un dato con fecha
que cambia un administrador del repositorio; la de la ley viene del paquete
del país.

**Casos que cubre su prueba:**

- Dado una persona menor de la edad mínima, cuando postula, entonces se
  rechaza con palabras amables.
- Dado una persona que ya postuló a un aviso, cuando vuelve a postular a ese
  aviso, entonces no nace otra postulación.
- Dado una persona cuya postulación se cerró sin respuesta porque el aviso
  terminó, cuando el aviso se publica otra vez y vuelve a postular, entonces
  nace una postulación nueva y la anterior sigue cerrada; a quien el negocio
  ya respondió, no.
- Dado una postulación, entonces guarda la copia de lo enviado, la versión del
  aviso y la versión del consentimiento.
- Dado un aviso con una pregunta que no está en el catálogo permitido, cuando
  se publica, entonces se rechaza.
- Dado un pedido de postular repetido con el mismo número de operación,
  entonces queda una sola postulación.
- Dado que se descubre a un menor, cuando el equipo lo marca, entonces se
  cierran sus postulaciones y se olvida todo lo suyo.
- Dado una versión del consentimiento que ya existe, cuando cambia su texto
  sin crear una versión nueva, entonces la prueba falla; y toda versión del
  catálogo tiene su texto congelado.
- Dado una persona sin sesión que toca Postular en un aviso, cuando entra con
  Google, entonces vuelve a ese aviso y sigue el paso de postular; si su perfil
  está incompleto, va al perfil y de ahí al mismo aviso; si ya había
  postulado a ese aviso, la ficha lo dice y no le pide postular otra vez.
- Dado una entrada que recibe, en lugar del número de un aviso, una dirección
  u otro texto, cuando termina, entonces la persona va a su cuenta y nunca a
  lo que venía escrito.

## RF-TAL-09 Mis postulaciones y retirar

Ola: 5

**La regla.** La persona ve sus postulaciones, en qué va cada una con su
línea de tiempo, y puede retirar cualquiera. Retirar es revocar el
consentimiento de esa entrega. Una persona nunca ve nada de otra, ni pasando
su número en el pedido: la base lo impide por la cuenta, no el programa.
En cada postulación ve el pago y las horas de la opción a la que postuló,
tal como estaban, aunque el negocio corrija, cierre o retire el aviso, y el
negocio del aviso con su nombre público; el de un RUC de persona natural
nunca sale (RF-TAL-07). (Cambio del 17-dic-2026, R26, a aprobar por la
fundadora: antes, la postulación no decía ni el pago ni el negocio.)
En la lista, sin abrir cada una, la persona ve si tiene una entrevista
propuesta por responder o una aceptada, con su día y su hora, y si el último
mensaje de la conversación es del negocio. Cada fila dice una sola cosa, en
este orden: la entrevista por responder, el mensaje del negocio, la
entrevista aceptada. Una entrevista cuya hora ya pasó no se marca. Una
conversación silenciada, o con un negocio que la persona bloqueó, no marca
sus mensajes en la lista; la entrevista se marca siempre. (Cambio del
20-dic-2026, R30, aprobado por FA el 22-dic-2026: antes, la lista decía solo
la situación y había que abrir cada postulación para ver una invitación.) Una
invitación que ofrece varias horas dice su día y que elija una hora, sin nombrar
ninguna, y se marca mientras le quede una libre. (Cambio del 23-dic-2026, R48:
antes, toda propuesta tenía una sola hora.) Una propuesta que no se puede
aceptar, porque el proceso está detenido (RF-TAL-23) o porque es la primera en
un local que ya no la permite (RF-TAL-14), no se marca como por responder, y en
su postulación no se ofrece aceptarla; se sigue viendo y se puede cancelar.
(Cambio del 25-dic-2026, arreglo, a aprobar por un administrador: antes, la
lista pedía responderla y la base no dejaba aceptarla.)
Arriba de la lista ve lo que le piden de «Mi gente»: el permiso para guardarla y
la invitación a un aviso (RF-TAL-64). (Cambio del 30-dic-2026, R57.)

**De fábrica.** Nada: es igual para toda persona.

**Casos que cubre su prueba:**

- Dado dos personas con postulaciones, cuando la persona A pide la
  postulación de la persona B por su número, entonces recibe 404.
- Dado una postulación enviada, cuando la persona la retira, entonces el
  negocio ya no la ve y la línea de tiempo lo muestra.
- Dado una postulación a una opción de S/ 1,300.00 al mes, cuando el negocio
  corrige el aviso a S/ 1,250.00 y la persona abre su postulación, entonces ve
  S/ 1,300.00 al mes con las horas y días de esa opción.
- Dado una postulación a un aviso que se cerró, entonces la persona sigue
  viendo el pago y las horas de la opción a la que postuló.
- Dado un aviso de un negocio con RUC de persona natural, cuando la persona
  abre su postulación, entonces ve «Negocio de una persona» y nunca un nombre.
- Dado una postulación con una entrevista propuesta, cuando la persona abre
  Mis postulaciones, entonces esa fila dice que tiene una entrevista por
  responder, con su día y su hora en el huso del local.
- Dada una invitación de 15:00 a 18:00, cuando son las 16:00 y le quedan horas
  libres, entonces la fila la marca y pide elegir una hora; sin horas libres, no la
  marca.
- Dado una entrevista aceptada, entonces la fila dice su día y su hora; dado
  una cancelada, o una propuesta o aceptada cuya hora ya pasó, la fila ya no
  la marca.
- Dado una entrevista propuesta y un mensaje del negocio sin responder,
  entonces la fila dice la entrevista.
- Dado una propuesta con el proceso detenido, por el RUC o porque el aviso
  espera al equipo, o una primera en el local cuya dirección dejó de estar
  verificada, entonces la fila no pide responderla.
- Dado una conversación cuyo último mensaje es del negocio, entonces la fila
  lo marca; cuando la persona responde, deja de marcarlo. Si la conversación
  está silenciada, no lo marca.

## RF-TAL-10 El negocio ve la copia, nunca el perfil

Ola: 5

**La regla.** El negocio solo ve a quien le postuló, y solo la copia de lo que
esa persona envió, nunca su perfil de hoy. Lee por una sola puerta, que en la
misma transacción revisa el permiso, traba el cupo del día, lo descuenta,
anota la vista y recién entrega. Entrega el número de la postulación, nunca
el de la cuenta, y «cumple la edad», nunca la fecha de nacimiento. El
servidor no puede leer una postulación sin pasar por esa puerta. Si no se
puede anotar la vista, no se entrega.

La lista de quienes postulan no dice nada de la persona, con una sola
excepción: el nombre, el distrito y la experiencia de quien el negocio ya abrió
por esa puerta. (Cambio del 30-dic-2026, R41: antes, solo el nombre.) Lo ve
cualquier integrante que revise postulantes en el local del aviso, no gasta otra
lectura ni anota otra vista, y sale de la lista cuando la persona se retira,
bloquea al negocio o pide que la olviden. (Cambio del 23-dic-2026, R41: antes,
la lista no decía ningún nombre, y para saber cuál era cada quien había que
abrirla otra vez.)

Con las mismas condiciones, el Inicio del negocio dice el primer nombre de quien
tiene la próxima entrevista aceptada (RF-TAL-58). (Cambio del 28-dic-2026, R51:
antes, el nombre salía solo en la lista.)

Con esas condiciones, Novedades dice el primer nombre de quien aceptó o canceló una
entrevista (RF-TAL-63). (Cambio del 30-dic-2026, R56.)

El nombre de quien aceptó estar en «Mi gente» sale en esa lista mientras dure su
permiso (RF-TAL-64). Sale de la copia que envió, nunca de su perfil de hoy, y con
él no va ningún otro dato suyo. (Cambio del 30-dic-2026, R57.)

**De fábrica.** Las lecturas al día de cada plan son un derecho del plan
(RF-PLA-02).

**Casos que cubre su prueba:**

- Dado un negocio que lee una postulación, entonces queda anotada su vista y
  baja en uno su cupo del día.
- Dado un negocio con una lectura disponible, cuando dos integrantes leen a la
  vez, entonces una lectura sale y la otra se rechaza.
- Dado una persona que no le postuló, cuando el negocio pide su postulación,
  entonces recibe 404.
- Dado una postulación entregada, entonces no trae el número de la cuenta ni
  la fecha de nacimiento.
- Dado una postulación abierta, cuando en otra pestaña entra otra cuenta o se
  elige otro negocio, entonces la pantalla queda en la lista de su aviso y la
  postulación no se abre a nombre de quien no la tocó.
- Dado el rol del servidor, cuando consulta la tabla de postulaciones
  directamente, entonces la base no se lo permite.
- Dado una puerta del negocio que olvida filtrar por su negocio, cuando lee
  postulaciones, entonces la base le entrega solo las de sus avisos (R11).
- Dado una postulación que nadie del negocio abrió, cuando el negocio pide la
  lista, entonces no recibe su nombre ni ningún otro dato de la persona.
- Dado una postulación que un integrante ya abrió, cuando otro que revisa en ese
  local pide la lista, entonces recibe el nombre, el cupo del día no baja y no se
  anota otra vista; uno que no revisa en ese local no recibe la lista.
- Dado una persona cuyo nombre ya estaba en la lista, cuando se retira, bloquea
  al negocio o pide que la olviden, entonces la lista ya no lo entrega.

## RF-TAL-11 El celular y la dirección, solo con la entrevista aceptada

Ola: 5

**La regla.** El celular de la persona y la dirección exacta del local se
liberan solo cuando la persona acepta una entrevista. Antes, ninguna puerta
los entrega, tampoco en un PDF. El negocio ve el celular hasta 24 horas
después de la hora de la entrevista, y deja de verlo en el acto si la
entrevista se cancela. Cada vez que el negocio ve el celular queda anotado, y
la persona ve en Mis postulaciones cuándo lo vio. (Cambio del 9-dic-2026,
R10: la base ya lo hacía desde el 7-dic-2026, decisión 2 de R4, pero la regla
no lo decía.) Con el celular viene hasta cuándo se puede ver, y la pantalla deja
de mostrarlo al llegar esa hora, aunque la ficha siga abierta. (Cambio del
23-dic-2026, revisión adversaria de R12, T79: antes, una ficha abierta lo dejaba
a la vista.) Contratar a la persona no cambia esas horas: si su entrevista
aceptada sigue en pie, el negocio ve el celular igual que antes. (Cambio del
29-dic-2026, R54.)

**De fábrica.** Con fecha, en la política de empleo: las horas que el negocio
ve el celular después de la entrevista (24).

**Casos que cubre su prueba:**

- Dado una postulación sin entrevista aceptada, cuando el negocio la lee,
  entonces no recibe el celular.
- Dado una entrevista aceptada, entonces el negocio ve el celular y la persona
  ve la dirección exacta del local.
- Dado una entrevista aceptada, cuando pasan 24 horas de su hora, entonces el
  negocio ya no ve el celular.
- Dado un celular a la vista en una ficha abierta, cuando llega la hora que dijo
  el servidor, entonces deja de verse, aunque el reloj del equipo esté mal.
- Dado una entrevista aceptada que se cancela, entonces el negocio deja de ver
  el celular en ese momento.
- Dado que el negocio ve el celular, entonces queda anotado, y la persona ve en
  Mis postulaciones cuándo lo vio.
- Dado un aviso que cambia de local, cuando ya tenía una entrevista, entonces
  la entrevista sigue en el suyo.
- Dado un aviso pausado por el RUC, cuando el negocio lo cierra, entonces no
  recibe el celular.

## RF-TAL-12 Me interesa, Para la próxima y Esta vez no

Ola: 5

**La regla.** El negocio responde a cada postulación con uno de tres toques:
Me interesa, Para la próxima y Esta vez no. La postulación cambia de
situación solo por las transiciones de un catálogo. Después de Me interesa,
el negocio puede responder Para la próxima o Esta vez no, con lo que tenga
abierto: un aviso a la vista, cerrado o vencido (RF-TAL-23). (Cambio del
8-dic-2026: antes, Me interesa no tenía salida para el negocio.) También desde
Me interesa puede contratarla, y corregirlo si al final no trabajará ahí
(RF-TAL-61; cambio del 29-dic-2026, R54). Esta vez no lleva un
motivo de una lista cerrada, y un motivo que el aviso no respalda se rechaza.
Los motivos los ven solo la persona y ese negocio. A la persona siempre se le
dice el hecho y un paso que puede dar.

**De fábrica.** Nada: los motivos y las transiciones son un catálogo que se
cambia cambiando el requerimiento.

**Casos que cubre su prueba:**

- Dado una postulación enviada, cuando el negocio intenta un paso que el
  catálogo no tiene, entonces se rechaza.
- Dado un aviso que no pide experiencia, cuando el negocio elige Esta vez no
  con el motivo «le faltó experiencia», entonces se rechaza.
- Dado un motivo elegido, entonces lo ven la persona y ese negocio, y nadie
  más.
- Dado dos integrantes que responden la misma postulación a la vez, entonces
  el segundo ve que otra persona de su equipo ya respondió.
- Dado una postulación en Me interesa, cuando el negocio responde Para la
  próxima o Esta vez no, entonces cambia y la persona lee el hecho; si tenía
  una entrevista vigente y quien responde la vio, se cancela en la misma
  operación (RF-TAL-14).
- Dado un cambio de situación que el catálogo no tiene, o un motivo en una
  situación que no lo lleva, cuando llega a la base por cualquier camino (no
  solo al responder o al retirarse), entonces la base lo rechaza; olvidar a la
  persona sí la pasa a olvidada desde cualquier situación. (Caso nuevo del
  20-dic-2026, R28, aprobado por FA el 22-dic-2026.)

## RF-TAL-13 La conversación

Ola: 5

**La regla.** Desde Me interesa se abre una conversación entre la persona y
el negocio, dentro de Talento, y sigue abierta si la contrata (cambio del
29-dic-2026, R54). Antes no se puede escribir. Al abrirla, avisa
que no se escriban datos de salud, el DNI ni la religión. No hay búsqueda
sobre los mensajes. Los mensajes se vacían al olvidar a la persona. (Decisión
D2 de la fundadora, del 6-dic-2026: entra al final de la ola.) La persona
puede silenciar la conversación, y el negocio nunca lo sabe. También puede
bloquear al negocio: desde entonces no le escribe ni le propone entrevistas, y
su entrevista vigente con él queda cancelada por ella. Tampoco puede postular
a los avisos de ese negocio, y el negocio deja de ver y de leer todas las
postulaciones de ella a sus avisos, como si se hubiera retirado; lo que ella
ve no cambia. (Cambio del 20-dic-2026, R28, aprobado por FA el 22-dic-2026:
antes, bloquear solo cortaba escribir y proponer.) Ninguna puerta del negocio
responde distinto por un bloqueo que por un retiro de la persona, tampoco
cuando el equipo retira el aviso. (Arreglo del 23-dic-2026: antes, escribir y
proponer decían que la persona no recibía nada del negocio, y el retiro del
equipo separaba a quien bloqueó de quien se retiró.) Los mensajes no tienen
un tope a la vista, pero un freno contra el abuso corta a cada lado en los
mensajes del día por postulación, en el día del local. (Cambio del
9-dic-2026, R10: la base ya lo hacía desde el 7-dic-2026, decisión 4 de R4,
pero la regla no lo decía.)

**De fábrica.** Con fecha, en la política de empleo: los mensajes por día de
cada lado en una postulación (180).

**Casos que cubre su prueba:**

- Dado una postulación sin Me interesa, cuando cualquiera de los dos intenta
  escribir, entonces se rechaza.
- Dado una conversación recién abierta, entonces muestra el aviso sobre los
  datos que no se escriben.
- Dado una persona olvidada, entonces sus mensajes quedan vacíos.
- Dado un lado que ya escribió los mensajes del día en una postulación, cuando
  escribe otro, entonces se rechaza.
- Dado una conversación silenciada, entonces ninguna puerta del negocio deja
  saberlo.
- Dado un negocio bloqueado, cuando le escribe a la persona o le propone una
  entrevista, entonces se rechaza; su entrevista vigente con ella quedó
  cancelada por ella.
- Dado una persona que bloqueó a un negocio, cuando postula a otro aviso de
  ese negocio, entonces se rechaza, lee que lo bloqueó y su cupo no cambia.
- Dado una persona que bloqueó a un negocio y tenía otra postulación a otro
  aviso suyo, entonces el negocio no la ve en su lista ni puede leer su copia.
- Dado un aviso con una persona que se retiró y otra que bloqueó al negocio,
  entonces cada puerta del negocio responde lo mismo de las dos, con un pedido
  nuevo y con uno repetido, antes y después de que el equipo retire el aviso.

## RF-TAL-14 Una entrevista vigente por postulación

Ola: 5

**La regla.** El negocio propone una entrevista con su día, las horas que ofrece
y su lugar, y la persona la acepta eligiendo una hora o dice que ninguna le acomoda
(RF-TAL-56). Aceptada, la puede cancelar.
(Cambio del 23-dic-2026, R48: antes decía «con día, hora y lugar», y la hora era
una sola, la del negocio.) Hay una sola entrevista vigente por
postulación: para proponer otra, la anterior se cancela; una que se quedó sin horas
libres se cierra sola al ofrecer otras (RF-TAL-56). Al proponerla, el
negocio elige la modalidad: en el local del aviso o por llamada al celular de
la persona. Nadie escribe enlaces ni direcciones a mano, y la persona ve la
modalidad antes de aceptar. Si un negocio cancela 3 entrevistas aceptadas en
30 días, entra en la cola del equipo de Coddvisor (RF-TAL-06). (Cambio del
9-dic-2026, R10: la base ya lo hacía desde el 7-dic-2026, decisiones 1 y 2 de
R4, pero la regla no lo decía.)

Responder desde Me interesa cancela la entrevista vigente (RF-TAL-12), pero solo
la que vio quien responde. Si cambió desde entonces, porque otra persona del
equipo la propuso o porque la persona la aceptó o la canceló, no se responde ni
se cancela nada, y la ficha muestra cómo quedó. (Cambio del 23-dic-2026,
revisión adversaria de R12, T79: antes, la respuesta cancelaba una entrevista
que nadie había visto.)

La primera entrevista de una postulación se propone por llamada o
videollamada, con una línea que dice que conviene conocerse así antes de ir.
Es en el local solo si el negocio es persona jurídica (la última consulta de su
RUC lo dice: persona jurídica, activo y habido) y el equipo de Coddvisor
verificó la dirección de ese local, activo, tal como está hoy. La marca deja de
valer si la dirección cambia o si una consulta del RUC posterior ya no dice
persona jurídica activa y habida. Una persona natural, o un negocio sin una
consulta válida del RUC, hace la primera solo por llamada: cerrado por defecto,
lo que no es persona jurídica cuenta como persona natural. La base lo mira al
proponer, otra vez al aceptar y al mostrar la entrevista: si la dirección dejó
de estar verificada, la persona no recibe la dirección ni puede aceptarla.

Lo que la base hace cumplir es solo eso: la primera entrevista nunca es en el
local de una persona natural ni en una dirección sin revisar. Desde la segunda
entrevista (ya hubo una realizada; una cancelada no cuenta), rigen las reglas
de antes, también en el local de una persona natural. Qué RUC es de persona
jurídica es un dato del paquete del país, cerrado por defecto: solo el prefijo
que el catálogo marca así (hoy el 20) cuenta como persona jurídica. (Cambio del
12-dic-2026, decidido por la fundadora.)

**De fábrica.** Con fecha, en la política de empleo: las cancelaciones que
llevan a la cola (3) y los días en que se cuentan (30). En el paquete del Perú,
la clase de cada prefijo del RUC, con su fuente.

**Casos que cubre su prueba:**

- Dado una entrevista propuesta a la que le queda alguna hora libre, cuando el negocio
  propone otra sin cancelarla, entonces la base lo impide; si no le queda ninguna, se
  cierra sola y la nueva se propone.
- Dado una entrevista aceptada, cuando la persona la cancela, entonces el
  negocio lo ve en la línea de tiempo.
- Dado una postulación en Me interesa sin entrevista a la vista, cuando otra
  persona del equipo la propone y quien no la vio responde, entonces se rechaza
  y la entrevista sigue.
- Dado una entrevista que quien responde vio propuesta, cuando la persona la
  acepta antes de la respuesta, entonces la respuesta se rechaza, la entrevista
  sigue aceptada y no cuenta como cancelación del negocio.
- Dado una entrevista que quien responde vio, cuando la persona la cancela antes
  de la respuesta, entonces la respuesta se rechaza y la ficha lo muestra.
- Dado una entrevista propuesta, cuando la persona la lee, entonces ve su
  modalidad antes de aceptar; en el local, el lugar es el local que tenía el
  aviso cuando el negocio la propuso. (Cambio del 22-dic-2026, R8: antes, el
  del aviso, que podía cambiar después.)
- Dado un negocio que canceló 2 entrevistas aceptadas en 30 días, cuando
  cancela la tercera, entonces entra en la cola del equipo.
- Dado un negocio con RUC de persona natural, cuando propone la primera
  entrevista en el local, entonces no se acepta; por llamada, sí.
- Dado un negocio con RUC de persona jurídica, cuando propone la primera en el
  local sin la dirección verificada, entonces no se acepta; con la dirección
  verificada por el equipo, sí.
- Dada una marca de otro local o de otro negocio, revocada, de un local
  inactivo, de una dirección que después cambió o anterior a una consulta del
  RUC que ya no dice persona jurídica activa y habida, entonces no sirve.
- Dado un RUC que no pasa su dígito verificador, de baja o no habido, entonces
  cuenta como persona natural.
- Dada una primera entrevista en el local ya propuesta, cuando la dirección
  cambia antes de que la persona acepte, entonces la persona no ve la
  dirección ni puede aceptar, y el negocio lo ve.
- Dado una postulación con una entrevista realizada, cuando el negocio propone
  la siguiente en el local, entonces se acepta como antes; una cancelada no
  cuenta como realizada.
- Dado un negocio que mira la postulación, entonces ve si la que propondría es
  la primera y si puede ser en el local, sin la dirección.
- Dado una persona del equipo sin el segundo paso ni una entrada con Google de hace
  menos de 12 horas (RF-TAL-06, R50), o un negocio que es persona
  natural, cuando intenta verificar la dirección, entonces no se acepta;
  repetir lo mismo no anota otra vez.
- Dada una dirección que cambió entre que el equipo leyó el caso y la
  verificó, entonces no se verifica (RF-TAL-25).
- Dada una dirección que el equipo dejó de dar por verificada después de la
  última copia, cuando se restaura esa copia, entonces sigue sin verificar antes
  de que alguien pueda entrar (RF-TAL-16): la primera entrevista en ese local no
  se propone ni se acepta hasta que el equipo la verifique otra vez. (Caso sumado
  el 29-dic-2026, R21.)

## RF-TAL-15 El cupo de la persona y los 10 días

Ola: 5

**La regla.** Una persona tiene un cupo de postulaciones que esperan
respuesta. Una postulación ocupa cupo solo en sus primeros 10 días sin
respuesta, y mientras su aviso no terminó (RF-TAL-23). (Cambio del 8-dic-2026.) Lo vencido deja de contar al leer, por su fecha de vencimiento,
sin un trabajo que pueda fallar.
La postulación a un aviso al que un negocio la invitó desde «Mi gente» no ocupa
cupo, y se puede enviar con el cupo lleno (RF-TAL-64). (Cambio del 30-dic-2026,
R57.)

**De fábrica.** El cupo de la persona y los 10 días son datos con fecha que
cambia un administrador del repositorio.

**Casos que cubre su prueba:**

- Dado una persona con el cupo lleno, cuando postula, entonces se rechaza y se
  le dice cuándo se libera.
- Dado una postulación sin respuesta, cuando pasan los 10 días, entonces deja
  de ocupar cupo sin que corra ningún trabajo.
- Dado una persona con el cupo lleno y una invitación vigente a un aviso, cuando
  postula a ese aviso, entonces sale y su cupo no cambia; a otro, se rechaza.

## RF-TAL-16 Olvidarme

Ola: 5

**La regla.** La persona puede pedir que la olviden. Olvidar vacía su perfil,
sus postulaciones, sus eventos, sus mensajes, sus vistas, sus operaciones
guardadas, su nombre, su correo y su identificador de Google. No toca los
libros. Si la cuenta es integrante de un negocio, se olvida lo de Talento y la
cuenta sigue. Al olvidar la cuenta entera se vacía también la clave de su app de
códigos y se cierra su caso, si tenía uno; una app quitada no vuelve al restaurar
una copia (RF-NEG-15). (Cambio del 23-dic-2026, aprobado por FA.) Lo suyo queda
eliminado: el negocio ya no lo ve y no cuenta en
los números del aviso (RF-TAL-21). (Cambio del 9-dic-2026, R10: antes, su
postulación seguía activa, y sus entrevistas y mensajes pasaban a eliminados.) Se puede repetir sin daño, y queda en una lista aparte para
volver a olvidar después de restaurar una copia. Esa lista se guarda también
fuera de la base, y restaurar una copia no termina hasta volver a olvidar a
quien está en ella. (Cambio del 17-dic-2026, a aprobar por la fundadora.) Si
quien lo pide es la única persona de su negocio, puede pedir además que se borre
la dirección de sus locales: sus avisos se cierran, se vacían la calle, el
distrito, el código del distrito, el nombre, la referencia, el punto y la zona de
cada local (los tres últimos, desde el 29-dic-2026, R60), que queda eliminado
con el día en que se olvidó, y ninguna pantalla muestra la dirección guardada
del local. Los avisos ya cerrados guardan su distrito solo para quien postuló,
sin mostrarlo al público, y sus enlaces siguen abriendo. Se vacían también las
palabras del enlace de todo aviso del negocio, que sigue abriendo por su
código (RF-TAL-31). (Cambio del 21-dic-2026, R21, decidido por la fundadora:
antes, las palabras del enlace quedaban, y con ellas el distrito del local
olvidado.) El negocio queda sin locales y, para volver a publicar, suma uno
(RF-TAL-32). Se le dice antes, también lo que queda (la dirección sigue en
las copias de cada noche, unos 57 días mientras las copias salgan cada noche y, si dejan de salir, hasta unas
noches después de que vuelvan a salir; y en lo que ya se imprimió o se
compartió fuera de Talento), y lo confirma aparte. (Cambio del 17-dic-2026, a
aprobar por la fundadora.) (Cambio del 21-dic-2026, R21, decidido por la
fundadora: antes decía que la dirección «deja de leerse en todo Talento», sin
decir qué se vacía, y eso no se puede cumplir con las copias de cada noche ni
con lo impreso.) Borrar la dirección pide haber pedido antes que la olviden.
Al borrarla, se cancelan las invitaciones pendientes del negocio, y las citas
en el local que todavía no pasaron se cancelan por el negocio y cuentan como
cualquier cancelación (RF-TAL-14); las de llamada siguen. El local olvidado
entra en la lista para volver a olvidar y se vuelve a olvidar al restaurar una
copia, con sus avisos cerrados y sus citas canceladas. Si quien se vuelve a
olvidar tiene en la copia un rol vigente del equipo de Coddvisor, se le cierra
el rol y se la olvida. Restaurar una copia cierra todas las sesiones antes de
que alguien pueda entrar. (Cambio del 21-dic-2026, R21, aprobado por FA
el 22-dic-2026 con el plan de la ronda: antes no decía qué pasaba con las invitaciones, las citas, el
rol del equipo ni las sesiones, y la copia de cada noche se describía «hasta
57 días», que solo vale si las copias salen cada noche.) Restaurar una copia
no devuelve el acceso que se quitó después de ella. Antes de que alguien
pueda entrar, vuelve a quitar las bajas, las suspensiones y los cambios de
rol de integrantes (RF-TAL-18), los roles del equipo de Coddvisor cerrados
(RF-TAL-25), los permisos quitados a un rol
(RF-TAL-57), y las postulaciones retiradas (RF-TAL-09), las entrevistas
canceladas (RF-TAL-14) y los bloqueos (RF-TAL-13) de quien postula; vuelve a
retirar los avisos que el equipo retiró (RF-TAL-17) y a dejar sin verificar las
direcciones que dejó de dar por verificadas (RF-TAL-14); y cancela las
invitaciones pendientes. (Cambio del 29-dic-2026, R21, decidido por FA: antes,
un aviso retirado después de la copia volvía a la vista, el negocio volvía a
leer a quienes postularon, y una dirección que el equipo ya no daba por buena
volvía a servir para la primera entrevista.) Tampoco vuelve a publicarse la zona de un
local cuya ubicación se quitó, o que se corrigió a «en una casa», después de la
copia. (Cambio del 29-dic-2026, R60, aprobado por FA.) La lista no guarda por qué se retiró un aviso: al
restaurar, el negocio lee que el equipo ya lo había retirado. Cada uno queda en la lista que se
guarda fuera de la base, junto a los olvidados, con la huella de su
identificador, su tipo y su día, y quien se dio de baja no recupera su
membresía. Lo que se dio después de la copia (reactivar a alguien, un rol
nuevo, volver a invitar) se pierde con ella, y quien administra el negocio
lo vuelve a dar. (Cambio del 21-dic-2026, R21, decidido por la fundadora:
antes, una restauración devolvía la membresía dada de baja y el rol cerrado
después de la copia. La revisión del plan aplicó la misma decisión a los
demás caminos que quitan acceso, aprobado por FA el 22-dic-2026 con el plan.) Si tenía abierto un pedido de
que le pasen un negocio (RF-TAL-38), se cierra como retirado por quien lo hizo y su
celular se vacía. (Cambio del 20-dic-2026, R27, a aprobar por la fundadora.)
Olvidar vacía también lo suyo en «Mi gente», y restaurar una copia no devuelve a
esa lista a quien salió después de ella (RF-TAL-64). (Cambio del 30-dic-2026,
R57.)

Olvidar borra también cuándo abrió Novedades (RF-TAL-63). (Cambio del
30-dic-2026, R56.)

**De fábrica.** Nada: es igual para toda persona.

**Casos que cubre su prueba:**

- Dado una persona con postulaciones, mensajes y vistas, cuando pide que la
  olviden, entonces cada tabla del banco de postulantes queda sin un dato
  suyo, también las operaciones guardadas.
- Dado una persona olvidada, entonces los libros siguen iguales.
- Dado una cuenta que es integrante de un negocio, cuando pide que la olviden
  en Talento, entonces su membresía sigue.
- Dado un pedido de olvidar repetido, entonces da lo mismo que uno; si la persona
  guardó algo después, no lo borra ni dice que la olvidó: se rechaza, y si ella
  lo confirma otra vez en la pantalla, se borra. (Cambio del 23-dic-2026: antes,
  el repetido borraba lo nuevo.)
- Dado una integrante de un negocio que se olvidó y conserva su cuenta, cuando
  llega otra vez un pedido suyo de antes con el mismo número de operación,
  entonces no se hace y nada suyo vuelve; un pedido nuevo sí se hace. Tampoco se
  hace el de una postulación que vació el trabajo de cada noche. (Caso
  sumado el 23-dic-2026: antes, el reintento traía de vuelta lo olvidado.)
- Dado que en la misma computadora entró otra persona, cuando la primera confirma
  «Olvidar mis datos» en su pestaña, entonces no se olvida a nadie. (Caso sumado
  el 23-dic-2026.)
- Dado una persona olvidada, entonces su identificador resumido queda en la
  lista para volver a olvidar.
- Dado una persona olvidada después de la última copia, cuando se restaura esa
  copia, entonces queda olvidada otra vez antes de que alguien pueda entrar.
- Dado que la lista guardada fuera no se puede leer, cuando se restaura una
  copia, entonces nadie entra y la restauración dice por qué.
- Dado la única persona de un negocio que pide borrar también su dirección,
  entonces los avisos se cierran, la calle, el distrito, su código y el nombre
  de cada local quedan vacíos, el local queda eliminado con el día en que se
  olvidó, y ninguna pantalla muestra la dirección guardada del local.
- Dado un aviso ya cerrado de un local olvidado, entonces su enlace sigue
  abriendo, quien postuló ve su distrito y el público no.
- Dado un local olvidado, cuando alguien intenta volver a escribir su dirección
  o activarlo, entonces se rechaza.
- Dado un negocio con otra persona, cuando una pide que la olviden, entonces no
  se le ofrece borrar la dirección y los locales siguen igual.
- Dado la única persona de un negocio que no pidió que la olviden, cuando pide
  borrar la dirección, entonces se rechaza y los locales siguen igual.
- Dado un negocio con una invitación pendiente, cuando su única persona borra
  la dirección, entonces la invitación queda cancelada.
- Dado una cita en el local que todavía no pasó y otra por llamada, cuando se
  borra la dirección, entonces la del local queda cancelada por el negocio,
  quien postuló lo lee, y la de llamada sigue.
- Dado un local olvidado después de la última copia, cuando se restaura esa
  copia, entonces vuelve a quedar vacío, con sus avisos cerrados y sus citas
  canceladas, antes de que alguien pueda entrar.
- Dado una persona olvidada con un rol vigente del equipo en la copia, cuando
  se restaura, entonces se le cierra el rol y queda olvidada otra vez.
- Dado una sesión abierta en la copia, cuando se restaura, entonces esa sesión
  ya no sirve.
- Dado un aviso de un negocio cuya única persona borra la dirección de sus
  locales, entonces las palabras de su enlace quedan vacías y el enlace sigue
  abriendo.
- Dado una integrante dada de baja después de la última copia, cuando se
  restaura esa copia, entonces sigue de baja y sin sus roles antes de que
  alguien pueda entrar.
- Dado una integrante suspendida, o que cambió de rol, después de la última
  copia, cuando se restaura esa copia, entonces sigue suspendida, o queda sin
  rol, antes de que alguien pueda entrar.
- Dado un rol del equipo de Coddvisor cerrado después de la última copia,
  cuando se restaura esa copia, entonces sigue cerrado.
- Dado una integrante dada de baja y vuelta a invitar antes de la copia, cuando
  se restaura esa copia, entonces sigue activa.
- Dado una postulación retirada después de la última copia, cuando se
  restaura esa copia, entonces sigue retirada, y el negocio no ve su copia,
  su celular ni la conversación.
- Dado una entrevista cancelada, o un negocio bloqueado, después de la última
  copia, cuando se restaura esa copia, entonces la entrevista sigue cancelada
  por el mismo lado y el negocio sigue bloqueado.
- Dado un aviso que el equipo retiró después de la última copia, cuando se
  restaura esa copia, entonces sigue retirado antes de que alguien pueda
  entrar: nadie lo ve publicado, el negocio no lee a quienes postularon, y si
  lo vuelve a publicar espera otra vez al equipo. (Caso sumado el 29-dic-2026,
  R21.)
- Dado un aviso retirado después de la última copia que en esa copia era un
  borrador o esperaba al equipo, cuando se restaura, entonces no queda a la
  vista sin que el equipo lo lea otra vez, aunque su negocio ya esté aprobado.
  (Caso sumado el 29-dic-2026, R21.)
- Dado una invitación pendiente en la copia, cuando se restaura, entonces
  queda cancelada y su enlace ya no sirve.
- Dado una lista guardada fuera con una entrada sin tipo, con una huella mal
  formada o con un día que no es fecha, cuando se restaura, entonces no se
  aplica nada y nadie entra.
- Dado una persona olvidada, entonces su postulación, sus entrevistas y sus
  mensajes quedan eliminados, y el aviso deja de contarla.
- Dado una persona con un pedido de RF-TAL-38 abierto, cuando pide que la
  olviden, entonces el pedido queda retirado por quien lo hizo y sin su celular.

## RF-TAL-17 Reportar un aviso

Ola: 5

**La regla.** Cualquiera, con cuenta o sin ella, puede reportar un aviso
público con un motivo de una lista cerrada, sin texto libre. La persona que
postuló a un aviso también lo reporta desde Mis postulaciones, aunque el aviso
ya no esté a la vista (por ejemplo, después de bloquear al negocio). El
reporte llega a la cola del equipo de Coddvisor (RF-TAL-06): un caso pendiente
por aviso, que suma los reportes. Un reporte solo anota; el equipo lo
desestima (el aviso sigue a la vista) o retira el aviso con un motivo del
equipo: deja de mostrarse y sus entrevistas vigentes se cancelan por
Coddvisor. Desde el retiro, el negocio ya no lee, no responde ni escribe en
las postulaciones que el aviso recibió hasta ese momento, ni lee su
conversación, y lee que el equipo retiró el aviso; eso sigue aunque el aviso
vuelva a publicarse. De quien ya se había retirado o lo bloqueó, sigue leyendo
que esa postulación no está (RF-TAL-13). (Cambio del 20-dic-2026, R28, aprobado por FA el
22-dic-2026: antes, retirar no cortaba lo que el negocio leía ni su
conversación.) El equipo puede retirar un aviso con un reporte pendiente
aunque el negocio ya lo haya cerrado, haya vencido o se esté corrigiendo, y
retirarlo corta lo mismo. El caso le muestra el texto que se reportó, y si
reporta quien postuló, también el que aceptó al postular, aunque el negocio lo
haya cambiado después, y dice cómo está el aviso ahora. Un
reporte a un aviso ya retirado se suma al caso que lo retiró. (Cambio del
22-dic-2026, R34, aprobado por FA el 22-dic-2026: antes, un aviso cerrado solo se
podía desestimar, y cerrar a tiempo evitaba el corte.) Si el negocio vuelve a
publicar un aviso retirado, espera otra vez al equipo, como un primer aviso.
«Posible trata» va primero en la cola.
Nunca se guarda la IP ni se dice al negocio ni al equipo quién reportó.
Reportar no deja marca en el aviso ni en nada que lea el negocio. El caso
queda escrito con lo que pasó: desestimado, o retirado por el equipo, que no
se confunde con un aviso que el negocio cerró. (Cambio del 9-dic-2026, R10:
antes, la base dejaba una marca en la fila del aviso, en su cara pública y en
el motivo, y guardaba desestimar como «aprobada» y retirar como «rechazada».)
(Cambio del 7-dic-2026: antes, la regla solo decía que el reporte llega a la
cola del equipo con un motivo de una lista cerrada, y no había nada de
fábrica.) Los motivos con que el equipo retira un aviso suman «Cambió el dueño
del negocio», que solo usa el pase de un negocio (RF-TAL-38) y no se ofrece al
leer un reporte. (Cambio del 20-dic-2026, R27, a aprobar por la fundadora.)
Suman también «Ya lo habíamos retirado», que nadie elige: lo pone la base al
volver a retirar un aviso después de restaurar una copia (RF-TAL-16), y es el
único con que un caso se resuelve sin decir quién. (Cambio del 29-dic-2026,
R21, decidido por FA.)

La lista cerrada de motivos (el catálogo de motivos de reporte de empleo,
decisión D2 de la fundadora y el abogado, 7-dic-2026):

- Le cobran a quien postula.
- Discrimina (por sexo, edad, origen u otra razón).
- No es un trabajo.
- El sueldo o los datos no son los que dice.
- Pide datos que no debe pedir.
- Posible trata o explotación (el más grave: va primero).

**De fábrica.** La lista de motivos se cambia cambiando el requerimiento. Con
fecha, en la política de empleo: los reportes por aviso al día (50: pasado el
tope, el reporte solo se cuenta), los reportes por cuenta al día (10, que
suman también los que solo se contaron) y los
días tras desestimar (7: antes, un reporte se suma al caso desestimado;
después, si el aviso cambió de versión o si el motivo es más grave que los del
caso desestimado, abre uno nuevo). También abre uno nuevo, una sola vez, si
reporta quien postuló a un texto que el caso desestimado no tiene. (Cambio del
28-dic-2026, R34, a aprobar por la fundadora: antes se sumaba al desestimado, y
el equipo no leía el texto que esa persona aceptó.) El día de los dos topes es el del
calendario del país, como en las lecturas: en el Perú empieza a la medianoche
de Lima. (Cambio del 9-dic-2026, R10: antes no decía qué día, y la base
contaba las últimas 24 horas para la cuenta y el día UTC para el aviso.)
Pasado el tope del día, el reporte se cuenta por motivo y su motivo sube igual la prioridad del caso; el primer
reporte de un caso nuevo se guarda siempre. Lo que solo se cuenta y vino sin
cuenta no guarda su número de operación: repetirlo suma otra vez a la cuenta de
ese día, porque guardarlo sería una fila por reporte, lo que el tope evita (D3);
lo decide la fundadora. Con cuenta esa fila ya existe, para el tope de la
cuenta, y guarda también el número, sin el aviso ni el motivo: repetirlo no suma
otro. (Cambio del 23-dic-2026, a aprobar por la fundadora: antes, tampoco con
cuenta se guardaba, y repetirlo después de olvidarse volvía a anotar la cuenta,
RF-TAL-16.) El servidor frena además, en su memoria y sin guardarla, la IP que
reporta demasiado. Cuenta una IPv4 entera y una IPv6 por su red /64, la misma
clave con que cuenta la puerta de Talento: un hogar o un teléfono recibe una
red /64 entera, y contar cada dirección dejaría saltar el freno cambiando de
dirección dentro de ella. (Cambio del 20-dic-2026, a aprobar por la fundadora:
antes, la regla no decía cómo se cuenta una IPv6, y el servidor contaba cada
dirección aparte.)

**Casos que cubre su prueba:**

- Dado un aviso público, cuando alguien lo reporta, entonces el caso aparece
  en la cola del equipo con su motivo.
- Dados diez reportes del mismo aviso, entonces hay un solo caso pendiente con
  los diez.
- Dado el mismo número de operación repetido, entonces no suma otro
  reporte; con otros datos, se rechaza.
- Dado un reporte con cuenta que solo se contó, cuando llega otra vez con el
  mismo número de operación, entonces no suma otro (de ese no se guarda qué
  aviso ni qué motivo era, así que tampoco se compara); y si su cuenta ya se
  vació, porque se olvidó o porque pasaron los dos días, se rechaza y su cuenta
  no vuelve a anotarse.
- Dado un aviso cerrado, vencido o que no existe, cuando se reporta desde la
  ficha, entonces responde 404.
- Dado un motivo que no es de la lista, entonces se rechaza.
- Dada una cuenta que llegó a su tope del día, entonces responde 429 con
  cuándo se libera.
- Dado un tope del día alcanzado a las 11 de la noche en Lima, cuando pasa la
  medianoche de Lima, entonces se libera, el de la cuenta y el del aviso.
- Dado un aviso que pasó su tope del día, entonces el reporte se cuenta sin
  guardarse, por motivo, y un «posible trata» de más sube el caso al primer
  lugar.
- Dado un caso desestimado por un motivo leve, cuando llega uno más grave,
  entonces abre un caso nuevo.
- Dado un aviso retirado, cuando el negocio lo vuelve a publicar, entonces
  espera al equipo antes de volver a lo público, aunque después se haya
  desestimado otro caso del mismo aviso.
- Dada una cuenta que reporta avisos que pasaron su tope, entonces esos
  reportes también suman a su tope del día.
- Dado un caso de cancelaciones pendiente del mismo aviso, cuando llega un
  reporte, entonces los dos casos conviven.
- Dado un caso desestimado, entonces el aviso sigue a la vista; retirado, deja
  de mostrarse con su motivo y sus entrevistas vigentes quedan canceladas por
  Coddvisor.
- Dado un aviso retirado con una postulación en Me interesa, cuando el negocio
  intenta leer su copia, responderla, leer o escribir en su conversación o ver
  su seguimiento, entonces se rechaza y lee que el equipo retiró el aviso; y
  si el aviso vuelve a publicarse, esa postulación sigue cerrada para el
  negocio, mientras una que llega después se lee como siempre.
- Dado un aviso reportado que el negocio cerró, o un reporte que llega después
  del cierre, cuando el equipo lo retira, entonces el corte y la cancelación de
  sus entrevistas son los mismos que con el aviso a la vista.
- Dado un aviso reportado que el negocio cierra en el mismo instante en que el
  equipo lo retira, entonces queda retirado, con el mismo corte y las mismas
  entrevistas canceladas en los dos órdenes.
- Dado un aviso reportado que el negocio cerró, cuando el equipo desestima el
  reporte, entonces nada cambia para el negocio.
- Dado un aviso que el negocio cambió después del reporte, cuando el equipo
  abre el caso, entonces lee el texto que se reportó y que después cambió.
- Dado un aviso que el negocio corrigió y volvió a publicar, cuando quien
  postuló al texto de antes lo reporta desde Mis postulaciones, entonces el
  equipo lee el texto que esa persona aceptó y el de ahora, sin saber quién es;
  también si el equipo ya había desestimado un reporte del texto de ahora.
- Dado un aviso retirado que no volvió a publicarse, cuando llega otro reporte,
  entonces se suma al caso que lo retiró y no abre otro.
- Dado un aviso con un reporte pendiente, cuando el negocio lo cierra, entonces
  lee lo mismo que si no lo tuviera.
- Dado un caso, cuando el equipo lo lee, entonces no sabe quién reportó.
- Dado un reporte, entonces la fila del aviso, su cara pública y el motivo
  quedan como estaban: nada que lea el negocio cambia.
- Dado un caso de reportes, cuando el equipo lo desestima, entonces queda
  desestimado; cuando retira el aviso, queda retirado por el equipo; y un
  caso que se cerró porque el negocio cerró su aviso no cuenta como retirado
  por el equipo.
- Dada la persona que bloqueó al negocio, cuando reporta el aviso de su
  postulación aunque esté cerrado, entonces llega; otra cuenta recibe 404.
- Dadas dos direcciones IPv6 de la misma red /64, entonces comparten el tope
  de la IP; una de otra red /64 tiene el suyo, y la puerta y el servidor dan
  la misma clave para cada dirección.

## RF-TAL-18 Integrantes que publican y revisan

Ola: 5

**La regla.** El dueño invita a su equipo y le da un rol (RF-NEG-05). El
encargado publica y revisa solo los avisos de su local, y el vendedor no
publica. Una baja o una suspensión vale desde el pedido siguiente: el permiso
se revisa en cada pedido. Quien postuló a un aviso y después se suma al
negocio no lee ni toca su propia postulación por ninguna puerta del negocio,
y la lista del aviso se la marca. (Cambio del 8-dic-2026: antes, la regla no
decía nada de la postulación propia.)
Aceptar una invitación pasa la cuenta al lado del negocio, y se le dice antes qué se
retira (RF-TAL-60). (Cambio del 29-dic-2026, R53; rige cuando lo diga RF-TAL-60.)

**De fábrica.** Los permisos de cada rol son los de RF-NEG-05.

**Casos que cubre su prueba:**

- Dado un encargado, cuando pide las postulaciones de un aviso de otro local,
  entonces recibe 404.
- Dado un vendedor, cuando intenta publicar, entonces se rechaza.
- Dado un integrante suspendido con la sesión abierta, cuando hace el pedido
  siguiente, entonces recibe 404.
- Dado un integrante que postuló a un aviso de su negocio, cuando la lee, la
  responde, propone o cancela una entrevista, ve el celular, escribe o lee la
  conversación o mira su seguimiento, entonces se rechaza con 403; y la lista
  del aviso le marca la suya, y solo la suya.
- Dado quien prepara su app de códigos, entonces puede abrirla de un toque,
  copiar la clave o leerla para escribirla en otro equipo. (21-dic-2026, a
  aprobar por la fundadora.)

## RF-TAL-19 Coddvisor Talento en cada página

Ola: 5

**La regla.** Cada página dice «Coddvisor Talento» completo, la línea de
servicio privado de Coddvisor y el enlace al libro de reclamaciones, que
salen del catálogo de textos. Ninguna página tiene faltas de accesibilidad.

**De fábrica.** Nada: es igual en toda página.

**Casos que cubre su prueba:**

- Dado cada página de Talento, cuando se abre, entonces dice «Coddvisor
  Talento», la línea de servicio privado y el enlace al libro de
  reclamaciones, y la revisión de accesibilidad no encuentra faltas.

## RF-TAL-20 Lo que vence se anonimiza

Ola: 5

**La regla.** Un trabajo de fondo vacía lo que ya no hace falta guardar de
una persona, sin que nadie lo pida: la postulación a un aviso que terminó
(venció, o se cerró antes) hace más días que los de la política, con sus
mensajes, sus entrevistas y su historia; la postulación vista de hace más de
su plazo, que deja de decir cuál era y sigue contando para el negocio; el
perfil de la cuenta que no entra hace más de su plazo, que se olvida como en
RF-TAL-16, salvo si es integrante de un negocio o del equipo de Coddvisor; y
quién reportó, en los casos resueltos hace más de su plazo, que cuenta desde el
reporte si llegó con su caso ya resuelto. (Cambio del 28-dic-2026, revisión
adversaria de R34, por aprobar: antes, quien reportaba un aviso retirado hacía
tiempo perdía su cuenta el mismo día, y con ella su tope.) También vacía el
correo de una invitación a un negocio que venció sin aceptarse, y el de su
alta permitida, que deja de valer. (Cambio del 8-dic-2026: antes, el correo
de una invitación vencida quedaba en su alta permitida.) Lo que se vacía
queda vacío y eliminado, como al olvidar (RF-TAL-16): el aviso deja de contar
esa postulación. Los libros no cambian. Cada vuelta lee solo lo que le falta
vaciar, no toda la historia, y un aviso que se vuelve a publicar se vacía otra
vez cuando termina. (Cambio del 9-dic-2026, R10: antes, la postulación vaciada
seguía activa y contaba, y cada vuelta releía todos los avisos terminados.) También vacía qué cuenta
hizo un pedido de RF-TAL-38 resuelto hace más días que los de la política.
(Cambio del 20-dic-2026, R27, a aprobar por la fundadora.) Y, 2 años después de
quitarse una app de códigos, quién la tuvo, quién la confirmó y quién resolvió su
caso (RF-NEG-15). (Cambio del 23-dic-2026, aprobado por FA.) También vacía a quien
venció en «Mi gente» y la pregunta que nadie respondió a tiempo (RF-TAL-64).
(Cambio del 30-dic-2026, R57.) Si la persona está
haciendo algo en ese momento, el trabajo la salta y la toma en la vuelta
siguiente. Correrlo dos veces, o dos a la vez, no vacía nada dos veces.

**De fábrica.** Con fecha y por país, en la política de empleo, pendientes de
confirmar con el abogado (decisiones D7 y D8): los días para vaciar una
postulación desde que terminó su aviso (730), los días de una postulación
vista (730), los días de un perfil sin uso (730) los días de quién reportó
en un caso resuelto (180) y los de la cuenta de un pedido de RF-TAL-38 resuelto
(180).

**Casos que cubre su prueba:**

- Dada una postulación a un aviso que terminó hace más que el plazo, cuando
  corre el trabajo, entonces queda vacía con sus mensajes, sus entrevistas y
  su historia, y una postulación reciente no cambia.
- Dado un aviso cerrado antes de vencer, entonces el plazo cuenta desde que
  se cerró, también si el equipo lo retira después (cambio del 22-dic-2026,
  R34, aprobado por FA el 22-dic-2026).
- Dado un plazo distinto para un país desde una fecha, entonces vale para los
  avisos de ese país desde esa fecha.
- Dada una postulación vista hace más que el plazo, entonces la vista deja de
  decir cuál era y el negocio la sigue contando.
- Dado un perfil sin entrar hace más que el plazo, entonces se olvida; si la
  cuenta es integrante de un negocio o del equipo, o entró hace poco, no.
- Dado un caso de reportes resuelto hace más que el plazo, entonces ya no
  dice quién reportó; quien reportó con el caso ya resuelto, cuando pasa el
  plazo desde su reporte.
- Dado el trabajo corrido dos veces, o dos a la vez, entonces cada fila se
  vacía una sola vez.
- Dada la persona postulando u olvidándose en ese momento, cuando corre el
  trabajo, entonces la salta sin esperarla y la vacía en la vuelta siguiente,
  sin tocar lo que acaba de escribir.
- Dado otro rol que no es el de los trabajos, cuando llama al trabajo,
  entonces se rechaza.
- Dada una invitación que venció sin aceptarse, cuando corre el trabajo,
  entonces queda vencida y sin correo, su alta permitida queda inactiva y sin
  el correo, y una invitación vigente no cambia.
- Dada una postulación vaciada, entonces queda eliminada y el aviso deja de
  contarla.
- Dado un aviso que una vuelta ya vació, cuando corre la siguiente, entonces
  no lo vuelve a leer.
- Dado un aviso vaciado que se vuelve a publicar, cuando termina otra vez y
  pasa el plazo, entonces sus postulaciones nuevas se vacían.
- Dado un pedido de RF-TAL-38 resuelto hace más que el plazo, cuando corre el
  trabajo, entonces deja de decir qué cuenta lo hizo, y repetido no cambia nada.

## RF-TAL-21 Nada automático ordena, filtra ni esconde a quien postula

Ola: 5

**La regla.** El negocio ve a quienes postularon a su aviso de la postulación
más reciente a la más antigua. Ninguna regla ni inteligencia artificial les
pone un puntaje, los reordena, los filtra ni los esconde. Solo sale de la
lista quien retiró su postulación o pidió que lo olviden: lo decide la
persona, no el sistema (principio 2).

**De fábrica.** Nada: es igual en todo negocio y no se puede configurar.

**Casos que cubre su prueba:**

- Dado un aviso con tres postulaciones, cuando el negocio pide la lista,
  entonces ve las tres, de la más reciente a la más antigua.
- Dado una postulación que no responde lo que el aviso pregunta como el
  negocio querría, cuando el negocio pide la lista, entonces la ve igual que
  las demás.
- Dado una postulación que la persona retiró, cuando el negocio pide la
  lista, entonces ya no está.
- Dado una lista agrupada por etapa (RF-TAL-49), entonces cada postulación está
  en una sola etapa, la etapa depende solo de lo que el negocio respondió, de su
  entrevista y de si el aviso terminó, y juntas suman todas las de la lista.
  (Caso nuevo del 23-dic-2026, R41.)

## RF-TAL-22 A quien busca trabajo no se le cobra

Ola: 5

**La regla.** Ver los avisos, postular, conversar con el negocio, ir a la
entrevista y pedir que la olviden no le cuestan nada a la persona. Talento
nunca le pide un medio de pago ni le ofrece pagar por más postulaciones, por
salir primero o por ver más. Lo que se cobra es al negocio, por sus
publicaciones (RF-TAL-05 y principio 6).

**De fábrica.** Nada: es igual para toda persona y no se puede configurar.

**Casos que cubre su prueba:**

- Dado una persona sin negocio, cuando postula, conversa y acepta una
  entrevista, entonces ningún paso le pide un pago ni un plan.
- Dado una persona con el cupo lleno (RF-TAL-15), cuando quiere postular otra
  vez, entonces se le dice cuándo se libera, y nunca se le ofrece pagar para
  postular antes.

## RF-TAL-23 Cerrar un aviso le responde a quien esperaba

Ola: 5

**La regla.** Al cerrar un aviso, publicado o pausado, el negocio dice por
qué: «Ya encontré a alguien o ya no lo necesito», o «Lo voy a corregir».
Antes de confirmar ve a cuántas personas les llega el cierre y qué leen; la
confirmación y el cierre cuentan con la misma consulta, y el mensaje final
dice el número real. Cerrar no se deshace: si se equivocó, lo publica otra
vez.

- Si ya terminó, cada postulación que sigue enviada, sin respuesta, pasa a
  «El aviso se cerró»: la persona lee el hecho, sin el motivo, con avisos
  parecidos, y deja de ocupar cupo (RF-TAL-15). Quien está en Me interesa
  sigue su proceso entero: conversación, entrevista nueva y respuesta. Para
  la próxima, Esta vez no y lo retirado no cambian.
- Si lo va a corregir, nadie recibe nada: quien esperaba ve que el negocio lo
  está corrigiendo, y Me interesa sigue igual. Si vuelve a publicarse dentro
  del plazo para corregir y antes de su fecha de vencimiento, no gasta una
  publicación (RF-TAL-05), conserva esa fecha y quien esperaba sigue
  esperando. Si la corrección cambia lo que la persona aceptó (el puesto, las tareas,
  el lugar o su opción), ella ve lo que aceptó y lo que dice ahora. El lugar es
  el distrito: pasar a otro local del mismo distrito no se anuncia. (Cambio del
  23-dic-2026, R8, a aprobar por FA en su solicitud: antes no decía qué es el
  lugar.) Si el negocio decide no volver a publicarlo, lo termina y quien esperaba recibe el
  cierre en ese momento. Si no vuelve dentro del plazo, su postulación se lee
  como cerrada, sin un trabajo que pueda fallar. El plazo nunca pasa de la
  fecha de vencimiento del aviso.
- Si vence solo, cada postulación sin respuesta se lee como «Este aviso
  terminó su plazo» y deja de ocupar cupo, sin un trabajo que pueda fallar, y
  Me interesa sigue.
- Volver a publicar un aviso que terminó es una renovación. En la misma
  operación, lo que se leía cerrado queda cerrado, y quien no recibió
  respuesta puede postular otra vez (RF-TAL-08).
- Lo que la persona ya leyó como cerrado queda cerrado: el negocio no le
  responde después. Quien está en Me interesa sí recibe su respuesta
  (RF-TAL-12). La persona puede retirar cualquier postulación, también una
  cerrada (RF-TAL-09).
- Dos cierres a la vez, o un pedido repetido con el mismo número de operación,
  cierran y avisan una sola vez. Si la persona se retira en el mismo instante,
  vale lo que llegó primero.
- Cerrar no evita ni deshace un retiro del equipo (RF-TAL-17): un aviso
  retirado sigue retirado aunque el negocio lo cierre, y retirarlo termina su
  plazo para corregir. Quien ya había leído «El aviso se cerró» lo sigue
  leyendo. (Cambio del 22-dic-2026, R34, aprobado por FA el 22-dic-2026: antes, la regla no lo decía.)

Cambia tres reglas de R4 para quien sigue en Me interesa en un aviso cerrado o
vencido: el negocio sigue viendo esas postulaciones, la conversación sigue y
se puede proponer una entrevista nueva (`propuestas/talento.md`, «Lo que se
decidió el 8 de diciembre de 2026: cerrar un aviso (R8)»).

**De fábrica.** El plazo para corregir es de 10 días desde el cierre: un dato
con fecha, propio y separado de los 10 días de respuesta (RF-TAL-15), que
cambia un administrador del repositorio.

**Casos que cubre su prueba:**

- Dado un aviso con cinco postulaciones sin respuesta y dos en Me interesa,
  cuando el negocio lo cierra porque ya encontró a alguien, entonces las cinco
  pasan a «El aviso se cerró» y dejan de ocupar cupo, y las dos siguen en Me
  interesa.
- Dado el negocio a punto de cerrar ese aviso, entonces la confirmación dice
  cinco personas, las mismas que después reciben el cierre; si una sexta
  postula antes de confirmar, el cierre le llega y el mensaje final dice seis.
- Dado un aviso cerrado porque terminó, cuando el negocio le escribe o le
  propone una entrevista a quien sigue en Me interesa, entonces llega.
- Dado un aviso que se cierra para corregir, entonces ninguna postulación
  cambia y la persona ve que el negocio lo está corrigiendo.
- Dado un aviso cerrado para corregir y publicado otra vez dentro del plazo,
  entonces no gasta una publicación, conserva su fecha de vencimiento y quien
  esperaba sigue esperando respuesta.
- Dado un aviso corregido que cambió el sueldo de una opción, entonces quien
  postuló a esa opción ve lo que aceptó y lo que dice ahora.
- Dado un aviso corregido que cambió sus tareas, o al que se le borró la
  opción que la persona eligió, entonces ella lo ve, y si se reordenaron las
  opciones, compara con la suya y no con otra.
- Dado un aviso corregido que pasó a un local de otro distrito, entonces quien
  postuló ve el distrito que aceptó y el de ahora; si pasó a otro local del
  mismo distrito, no se le anuncia nada.
- Dado un aviso que se corrige, cuando el negocio decide no volver a
  publicarlo, entonces quien esperaba recibe el cierre en ese momento.
- Dado una postulación que ya se lee como cerrada, cuando el negocio intenta
  responderle, entonces se rechaza; a una en Me interesa, no.
- Dado un aviso cerrado para corregir que no vuelve dentro del plazo, entonces
  sus postulaciones sin respuesta se leen como cerradas y dejan de ocupar
  cupo, sin que corra ningún trabajo.
- Dado un aviso que vence solo, entonces sus postulaciones sin respuesta se
  leen como «Este aviso terminó su plazo» y dejan de ocupar cupo, sin que
  corra ningún trabajo, y Me interesa sigue.
- Dado un aviso vencido o fuera del plazo para corregir que se publica otra
  vez, entonces gasta una renovación, lo que se leía cerrado sigue cerrado y
  quien no recibió respuesta puede postular de nuevo.
- Dado dos integrantes que cierran el mismo aviso a la vez, o un pedido de
  cerrar repetido con el mismo número de operación, entonces el aviso se
  cierra y cada persona recibe el cierre una sola vez.
- Dado una persona que se retira en el mismo instante en que el negocio
  cierra, entonces su postulación queda en una sola de las dos, la que llegó
  primero.
- Dado un aviso que el equipo retiró, cuando el negocio lo cierra, entonces
  sigue retirado con su motivo y el negocio lee que el equipo lo retiró.
- Dado un aviso cerrado para corregir, cuando el equipo lo retira, entonces su
  plazo para corregir termina y volver a publicarlo espera al equipo.

## RF-TAL-24 El equipo ve las cifras de Talento, nunca a una persona

Ola: 5

**La regla.** El equipo de Coddvisor ve en su panel cuánta gente visita
Talento y cómo se usa, por día, semana o mes: las visitas, las postulaciones,
cuántas recibieron respuesta dentro de los 10 días de RF-TAL-15, los negocios
verificados, los avisos abiertos y pausados, lo más visto, de dónde llegan y
desde qué equipo. Todo son cifras sumadas: ninguna nombra a una persona ni a
un negocio, ni deja llegar a ellos. Lo más visto se cuenta por tipo de
página, nunca por cada aviso. Aparte, cuántas veces se abrió cada aviso lo ve
solo su negocio, con los resguardos de RF-TAL-61; el equipo no lo ve. (Cambio
del 29-dic-2026, R54: antes no se contaba.) Las visitas las cuenta el mismo Talento, en su
propia base, por hora y por tipo de página: sin cookies, sin la dirección de
quien visita y sin un servicio de afuera. Cuenta solo la web real, no el
prototipo. No se cuentan los robots, las recargas ni las páginas del panel.
El día es el del país donde opera Talento. Contar una visita nunca frena ni
rompe la página que se visita: una visita que no se pudo anotar se pierde. (Decidido por la fundadora el
10-dic-2026: `propuestas/talento.md`, «Lo que se decidió el 10 de diciembre
de 2026: el panel del equipo (R13)».)
De dónde llega una visita se reconoce primero por la marca del enlace. Además
del cartel de la puerta, se reconocen las marcas que pone
www.coddvisor.com: una herramienta, una guía o un artículo, la portada, el
menú o el pie del sitio, y un enlace que se compartió. Una marca que no está en
el catálogo no rompe nada: la visita se reconoce por el dominio, como antes.
La vuelta de Google después de entrar no es una visita nueva y no se cuenta.
(Cambio del 22-dic-2026, R38, aprobado por FA el 23-dic-2026: antes solo se reconocía el cartel, y
una visita desde www con su marca se contaba como «Otro sitio».)

**De fábrica.** Qué cuenta como robot es una lista que cambia un
administrador del repositorio. La zona horaria del día es la del país, un
dato. Las marcas que se reconocen y su nombre en las cifras son un catálogo
con fecha, que cambia una migración revisada.

**Casos que cubre su prueba:**

- Dado tres visitas a la lista de avisos en un día, cuando el equipo abre sus
  cifras, entonces ve tres en ese día y en esa página, y ningún dato de quien
  visitó.
- Dado una visita de un robot, una recarga o una página del panel, entonces
  no se cuenta.
- Dado visitas a dos avisos de dos negocios, cuando el equipo mira lo más
  visto, entonces ve «Un aviso» con dos visitas y el nombre de ningún
  negocio.
- Dado un día sin visitas en la semana que se mira, entonces ese día muestra
  cero.
- Dado que contar la visita falla, entonces la página se ve igual.
- Dado una persona del equipo con el rol de solo cifras, cuando pide la cola
  o la lista de negocios, entonces no la recibe.
- Dado una cuenta que no es del equipo, o una del equipo sin el segundo paso
  de esta sesión ni una entrada con Google de hace menos de 12 horas (RF-TAL-06,
  R50), cuando pide las cifras, entonces no las recibe.
- Dado una visita que llega desde www.coddvisor.com con la marca
  `herramienta`, `articulo`, `sitio` o `compartido`, cuando el equipo mira de
  dónde llegan, entonces la ve con el nombre de esa marca y no como «Otro
  sitio». (R38, aprobado por FA el 23-dic-2026.)
- Dado una visita con una marca que no está en el catálogo, entonces se
  reconoce por el dominio de donde viene, como si no trajera marca. (R38,
  aprobado por FA el 23-dic-2026.)
- Dado una persona que vuelve de Google después de entrar, cuando se pinta la
  página a la que vuelve, entonces esa apertura no se cuenta, ni como visita
  ni como llegada desde los buscadores. (R38, aprobado por FA el 23-dic-2026.)

## RF-TAL-25 Quién ve el panel del equipo, y lo que leyó

Ola: 5

**La regla.** Cada persona del equipo de Coddvisor tiene un rol, y su rol
dice qué parte del panel ve: solo las cifras (RF-TAL-24); además, los
negocios y la cola que revisa (RF-TAL-06, 14 y 17); o, además, quién ve el
panel. Revisar y administrar son de quienes nombra RF-TAL-06. Todos entran
con Google. Las cifras, la lista de negocios y la cola se abren como dice RF-TAL-06.
Todo lo demás pide siempre el segundo paso: quién ve el panel, lo que leyó cada
uno, los accesos, y toda parte nueva mientras una decisión escrita no la saque de
ahí. La base impide anotar que una parte que da accesos se abra sin él.
(Cambio del 23-dic-2026, R50, aprobado por FA: antes, todo el panel pedía el
segundo paso.) Quién forma el equipo y con
qué rol lo cambia un administrador del repositorio, por un flujo revisado, o
quien administra el equipo, desde el panel (RF-TAL-52); nunca a mano en la base.
A quien ya es del equipo de Coddvisor en otro sistema se le puede sumar también
por un pedido que aceptan las dos partes con el segundo paso (RF-NEG-12), solo
con los roles de solo cifras o de revisar. El piso fijo solo cambia por el flujo
revisado. (Cambio del 23-dic-2026, R44, aprobado por FA: antes, desde el panel
solo se sumaba por un pedido, y el rol de administrar salía solo del flujo
revisado.) Aparte de esas tres, el panel tiene una parte de accesos: dar
acceso al sistema a un negocio nuevo, con su lista de invitaciones y sus cifras
(RF-NEG-01). De fábrica la tiene solo el rol de administrar; dársela a otro rol
es un dato con fecha, y nunca a un rol que se da por un pedido. (Cambio del
12-dic-2026, a aprobar por la fundadora: antes, el panel no daba acceso al
sistema.) Hay además una parte «reclamos de un RUC»: la cola de pedidos de
RF-TAL-38 y la facultad de pasar un negocio. De fábrica la tiene solo el rol de
administrar; dársela a otro rol es un dato con fecha, y nunca a un rol que se
da por un pedido. El rol de revisar no la tiene. Y una parte «apps»: confirmar la
app de códigos de otra persona del equipo y resolver un caso (RF-NEG-15), también
solo de administrar. (Cambio del 23-dic-2026, aprobado por FA.) (Cambio del 20-dic-2026,
R27, a aprobar por la fundadora: antes, lo que el panel mostraba a quien revisa
eran RF-TAL-06, 14 y 17, y ninguna parte decidía quién se queda con un negocio.) El panel lo muestra: cada
persona, su rol y su última vez. Cada lectura que nombra a un negocio o a una
persona (abrir un caso, la lista de negocios) y cada decisión quedan
anotadas con quién, cuándo y qué; mirar las cifras sumadas no se anota. Lo
anotado solo se anexa. Pasados 2 años, la anotación sigue, sin quién, y
tampoco dice quién resolvió el caso.
(Decidido por la fundadora el 10-dic-2026.) Lo anotado prueba una lectura
real: un pedido que el navegador marca como venido de otro sitio o de otra
dirección de Coddvisor (un enlace o un formulario de otra página, también de
la comunidad o del panel) no cuenta con la sesión en las rutas privadas de
avisos y postulaciones, las del equipo, las del negocio y las de la persona.
Responde como sin
sesión y no deja huella: ni la lectura del equipo ni la vista del negocio a
una conversación (RF-TAL-13). (Cambio del 20-dic-2026, a aprobar por la
fundadora: antes, la cookie de la sesión viajaba en ese pedido y la lectura
quedaba anotada. El 21-dic-2026 se sumó la otra dirección de Coddvisor, que
el navegador marca «same-site»: la web de Talento siempre pide desde su
propio origen.)

**De fábrica.** Los tres roles y lo que ve cada uno son datos con fecha, que
cambia un administrador del repositorio. Cuatro de esas casillas las mueve también
quien administra, desde el panel (RF-TAL-57). (Cambio del 23-dic-2026, R49, aprobado por FA: antes, solo un
administrador del repositorio.) Los 2 años del nombre en lo
anotado también son un dato.

**Casos que cubre su prueba:**

- Dado una persona del equipo con el rol de solo cifras y los permisos de fábrica,
  cuando abre el panel, entonces su menú y sus pedidos solo llegan a las cifras.
- Dado una persona del equipo que revisa, con los permisos de fábrica, cuando
  pide quién ve el panel, entonces no lo recibe; un administrador del equipo, sí.
- Dada una persona que entró solo con Google, cuando quien administra mira quién ve
  el panel, entonces lee la hora en que entró. (R50.)
- Dado un administrador del equipo que entró con Google sin dar el segundo paso,
  cuando pide quién ve el panel, lo que leyó cada uno o dar un acceso, entonces se
  rechaza, aunque lo pida sin la pantalla; con el segundo paso, no. (R50.)
- Dada una parte nueva del panel, cuando se pide sin el segundo paso, entonces se
  rechaza sin que nadie haya escrito nada para ella. (R50.)
- Dado una persona del equipo que aprueba un caso de la cola, entonces queda
  anotado con su nombre, el día y lo que decidió, y nadie puede cambiar ni
  quitar esa anotación.
- Dado una persona del equipo que mira las cifras, entonces no queda nada
  anotado.
- Dado una anotación de hace más de 2 años, cuando quien administra mira lo
  anotado, entonces dice qué se decidió y cuándo, pero no quién.
- Dado un intento de agregar al equipo, por un pedido, a alguien que no es
  del equipo de Coddvisor en otro sistema, entonces no existe la forma de
  hacerlo: se le invita (RF-TAL-52).
- Dado un pedido aceptado por las dos partes, cuando se elige el rol de
  administrar, entonces no se acepta: se da por el flujo revisado o por
  invitación.
- Dado una persona del equipo con el rol de revisar, o una que se sumó por un
  pedido, cuando pide la cola de reclamos de un RUC, entonces se rechaza.
- Dado un pedido marcado como venido de otro sitio o de otra dirección de
  Coddvisor, con la cookie de una
  persona del equipo, del negocio o de quien postula, cuando abre la cola o
  los mensajes del negocio o Mis postulaciones, entonces responde como sin
  sesión y no queda anotada ninguna lectura ni vista; el mismo pedido desde la
  web, o sin esa marca, sigue igual.

## RF-TAL-27 Cada página baja poco JavaScript

Ola: 5

**La regla.** Talento se abre en el celular de quien busca trabajo, que suele
ser uno de gama baja con una red lenta (EX-20). Ninguna página que se abre sin
cuenta baja más JavaScript que el techo, contado sin comprimir y sin caché,
como en la primera visita: el teléfono lee todos los bytes aunque la red
lleve menos. Si una página pasa el techo, la prueba dice cuánto pesa y de qué
archivo. El techo solo baja. La web no lleva la librería que revisa formatos
(Zod), que se queda en el servidor, y con eso el techo es de 570 KiB. Los 300
KiB de EX-20 quedan como meta sin fecha: con las bibliotecas de hoy no se
alcanzan sacando Zod. (Cambio del 17-dic-2026, R23, a aprobar por la
fundadora: antes, el techo era de 902 KiB y decía que sacar Zod bajaba a 300.)
Es lo que comprueba el principio 7, «Rápido». (Escrito el 12-dic-2026, a
aprobar por la fundadora:
la prueba del peso de R12 no nombraba ningún requerimiento de Talento. Se escribió
como RF-TAL-26 y pasó a RF-TAL-27 el mismo día: RF-TAL-26 fue la Ficha RUC,
descartada el 11-dic-2026, y no se vuelve a usar.)

Lo que se abre sin cuenta (los avisos, un aviso, entrar, «Para negocios», la
invitación y la página que no existe) llega con la primera bajada. Toda otra
pantalla baja en su propio archivo la primera vez que se abre, o un momento
antes, cuando la persona toca su enlace o pasa por él. Antes de abrirla baja
solo la pantalla, nunca sus datos: pedirlos anotaría un acceso, o gastaría una
lectura, que nadie pidió (RF-TAL-10). Si la pantalla no baja, el Marco sigue en
su lugar, la página lo dice y deja intentar otra vez (RF-TAL-19). La lista de
las que se abren sin cuenta está en un solo lugar
(`aplicaciones/talento/src/menu.ts`), y una pantalla nueva que no sigue la
regla hace fallar la verificación. (Cambio del 28-dic-2026, R25.)

**De fábrica.** El techo, con la fecha de su medición, escrito junto a su
prueba. Lo cambia una solicitud revisada, y solo para bajarlo.

**Casos que cubre su prueba:**

- Dado cada página que se abre sin cuenta, cuando se abre sin caché,
  entonces el JavaScript que baja, sin comprimir, no pasa el techo.
- Dado más JavaScript que el margen que queda, como si alguien sumara una
  librería, cuando se mide la página, entonces pasa el techo y la prueba falla.
- Dado que algo de la web vuelve a traer Zod, cuando se comprueba lo que baja,
  entonces la prueba falla y dice por dónde entró.
- Dado cada página que se abre sin cuenta, cuando se abre, entonces no baja
  ninguna pantalla del negocio, de la cuenta ni del equipo.
- Dado una ruta nueva que no se abre sin cuenta y cuya pantalla llegaría con la
  primera bajada, cuando se corre la verificación, entonces falla y dice cuál.
- Dado una pantalla que no baja porque se fue la señal, cuando se abre,
  entonces se ve el Marco con el mensaje y «Intentar otra vez», y con señal se
  abre donde estaba.
- Dado que se publicó otra versión y la pantalla vieja ya no existe, cuando la
  persona intenta otra vez, entonces se abre la nueva.
- Dado un enlace a una pantalla, cuando la persona pasa por él o lo toca,
  entonces baja la pantalla y no se pide ningún dato hasta abrirla.
- Dado un archivo de la web que lleva la huella de su contenido en el nombre,
  cuando se sirve entero, entonces el celular lo guarda un año sin volver a
  preguntar; la página y lo que no se sirvió entero, no. Quien ya lo tenía
  guardado sin ese plazo lo recibe una vez más. (21-dic-2026, a aprobar por la
  fundadora.)

## RF-TAL-28 Entrar en la app del teléfono

Ola: 7

**La regla.** Talento tiene su propia app para el teléfono, aparte de la del
ERP, que se baja de la tienda de Android (10 o superior) y de la de
iPhone. En ella se entra con la misma cuenta de Coddvisor que en la web, con
Google o con el correo y un código (RF-TAL-55), desde su primera versión. De
RF-TAL-01 valen las reglas de la cuenta: a quien entra con Google se le
reconoce por el identificador que le da Google, nunca por su correo; la cuenta
nace con el correo verificado y, mientras Talento esté cerrado, solo con un
alta permitida vigente (RF-TAL-33); entrar nunca crea un negocio; no se guardan
los tokens de Google, y la sesión se guarda resumida.
De RF-TAL-55 valen las reglas del código, con sus mismos números y sus mismos
avisos: donde esa regla dice «el navegador que lo pidió», en la app es el
teléfono que lo pidió. Mientras el envío de correos no esté encendido, la app
ofrece solo Google.
La cookie y el origen de RF-TAL-01 son de la web; en la app los reemplaza
esto: la sesión de la app se guarda en el lugar protegido del teléfono, donde
otra app no la lee, y cada pedido la lleva. Es solo de Talento: no abre el
ERP, y una sesión de la web no abre la app ni al revés. La persona escribe
su contraseña de Google solo en la pantalla de Google del teléfono, nunca en
una pantalla de la app. Salir cierra la sesión en el servidor y la borra del
teléfono. Cada teléfono tiene su propia sesión: salir en uno no saca del
otro. Olvidarme (RF-TAL-16), pedido desde la web o desde la app, cierra todas
las sesiones de la app. Sin red, la app lo dice y deja reintentar. Una app
más vieja que la versión mínima que el servidor acepta no muestra errores: pide
actualizarla, con un botón a su tienda. La app usa los cimientos
de la app del ERP («La app arranca» y «Tema y componentes de la app»), que
son habilitadores de la ola 1 (HAB-07). (Escrito el 15-dic-2026 con R16:
`propuestas/talento.md`, «Lo que se propone el 15 de diciembre de 2026». Abre
la ola 7, Talento en el teléfono. La fundadora ya lo aprobó: lo confirmó DR el
23-dic-2026, y antes decía «a aprobar por la fundadora». Cambio del
23-dic-2026, al retomar R16 y por decisión de DR: antes, en la app se entraba
solo con Google.)

**De fábrica.** Datos de Coddvisor, iguales para toda persona:

- la sesión de la app dura 90 días y se renueva con el uso;
- la versión mínima de la app que el servidor acepta, que sube cuando un
  cambio deja de servirle a una app más vieja;
- los números del código, que son los de RF-TAL-55.

**Casos que cubre su prueba:**

- Dado una persona sin cuenta, cuando entra con Google en la app, entonces
  nace solo su cuenta, la misma que vería en la web, y no nace ningún negocio.
- Dado una cuenta que nació en la web, cuando la persona entra en la app con
  el mismo Google, entonces es la misma cuenta.
- Dado una cuenta que ya existe, cuando llega a la app el mismo correo con
  otro identificador de Google, entonces no se une a ella.
- Dado que no hay un alta permitida vigente a la fecha, o que el correo no
  viene verificado, cuando la persona entra en la app, entonces no nace la
  cuenta y la pantalla lo dice en palabras del dueño.
- Dado una prueba de Google ya usada, vencida o hecha para otra app, cuando
  llega al servidor, entonces no abre la sesión.
- Dado una sesión de la app, cuando se presenta al ERP o a la web,
  entonces no los abre; y una sesión de la web no abre la app.
- Dado una entrada que terminó bien, entonces la sesión queda solo en el lugar
  protegido del teléfono, y no en un archivo que otra app pueda leer.
- Dado una persona que entró en dos teléfonos, cuando sale en uno, entonces
  sigue dentro en el otro.
- Dado una persona con la app abierta, cuando pide Olvidarme desde la web,
  entonces su sesión de la app ya no abre nada y la app vuelve a la entrada.
- Dado una sesión que no se usó en 90 días, cuando la app la presenta,
  entonces no abre nada; y una que se usó ayer sigue abriendo.
- Dado una app más vieja que la versión mínima, cuando pide algo al
  servidor, entonces la pantalla pide actualizarla, con un botón a su tienda, y
  lo que la persona escribió no se pierde.
- Dado una persona que tocó Salir, cuando se vuelve a usar esa sesión,
  entonces el servidor responde 401 y el teléfono ya no la guarda.
- Dado que Google no responde o no hay red, cuando la persona intenta entrar,
  entonces la pantalla se lo dice en palabras del dueño y le deja reintentar.
- Dado una entrada que terminó bien, entonces la base no guarda ningún token
  de Google y la sesión está guardada resumida.
- Dado quien no usa Google, cuando escribe en la app su correo y el código que
  le llega, entonces entra a su cuenta, la misma que vería en la web; y si no
  tenía cuenta, nace cuando dice su nombre, con las condiciones de RF-TAL-55.
- Dado un código pedido en un teléfono, cuando se escribe en otro, entonces no
  abre la sesión.
- Dado que la persona salió de la app para leer el correo, cuando vuelve,
  entonces sigue en el paso del código, con su correo puesto.
- Dado una cuenta que nació con un código, cuando la persona entra en la app
  con el Google de ese mismo correo y Google asegura de quién es, entonces
  entra a esa misma cuenta.
- Dado una cuenta que nació con un código, cuando la persona entra en la app
  con un Google cuyo correo Google no asegura, entonces no entra ni se une, y
  la app le ofrece el código.
- Dado que el envío de correos no está encendido, cuando la persona abre la
  app, entonces ve solo el botón de Google.

## RF-TAL-29 Armar el CV a toques, sin cuenta

Ola: 5

**La regla.** Cualquiera arma su CV en Talento sin cuenta, una pregunta por
pantalla, y lo baja en PDF. No le cuesta nada. Las tareas salen como tarjetas
según el oficio y la persona toca solo las que hizo: nada entra al CV si ella
no lo tocó o lo escribió. Puede poner hasta 3 trabajos, con hasta 6 tareas
cada uno, y entre ellas hasta 2 escritas con sus palabras, de 120 letras como
máximo. Quien todavía no ha trabajado tiene otra entrada, «Mi primer
trabajo»: cuatro preguntas de sí o no sobre hechos (si ha vendido algo, si ha
atendido a personas, si ha organizado, ordenado o llevado cuentas, y si ha
preparado, limpiado, reparado o armado algo). Cada «sí» muestra sus tareas.
Se guarda la tarea, nunca el parentesco, para quién la hizo ni a quién cuidó,
y por ese camino no se preguntan estudios. El PDF es de una columna y una
hoja, con texto que se puede seleccionar, y no lleva foto, edad, fecha de
nacimiento, DNI, estado civil, sexo ni puntaje. El celular va solo si la
persona lo escribe. Ninguna inteligencia artificial redacta, califica ni
ordena. Lo escrito no sale del teléfono: abierto el CV, lo único que puede
salir es el contador de visitas (RF-TAL-24), y contar un PDF bajado no se
hace. No se guarda en el teléfono salvo que la persona toque «Guardar en este
teléfono», y «Borrar» queda a la vista. Guardado, cada cambio se guarda solo;
olvidar la cuenta en ese teléfono (RF-TAL-16) también lo borra, y salir de la
cuenta no. Abierto, sigue funcionando sin red,
también el PDF. El CV es una
página aparte: no baja el resto de Talento, y las demás páginas no bajan nada
suyo (RF-TAL-27). El nombre y el distrito llevan hasta 120 letras, el nombre
del lugar hasta 60 y el celular hasta 15 números. (Escrito el 16-dic-2026 con R17, a aprobar por la fundadora.)

**De fábrica.** Datos de Coddvisor, iguales para toda persona, que cambia una
solicitud revisada: las tarjetas de cada oficio de cada país (en el Perú, los
nueve oficios de Talento y unas generales para «Otro»), las tareas de «Mi
primer trabajo», las opciones de tiempo, estudios y horarios, y los topes de
trabajos, de tareas y de letras.

**Casos que cubre su prueba:**

- Dado una persona sin cuenta, cuando entra al CV, entonces responde una
  pregunta por pantalla, puede volver atrás sin perder lo escrito y al final
  baja el PDF sin entrar.
- Dado una persona que trabajó en cocina, cuando elige ese oficio, entonces
  ve las tarjetas de cocina, ninguna marcada, y el CV lleva solo las que
  tocó.
- Dado el oficio «Otro», cuando elige tareas, entonces ve las generales.
- Dado un trabajo con 6 tareas, cuando intenta sumar otra, entonces la
  pantalla le dice que quite una; dado 3 trabajos, no ofrece un cuarto.
- Dado una persona que todavía no ha trabajado, cuando responde «sí» a haber
  atendido a personas, entonces ve esas tareas, y ni las preguntas ni las
  tarjetas dicen un parentesco, para quién fue ni a quién cuidó, y no se le
  preguntan estudios.
- Dado las cuatro preguntas respondidas con «no», cuando termina, entonces
  igual baja un CV con su nombre, su distrito, los oficios que busca y sus
  horarios, sin secciones vacías.
- Dado el CV más largo que permiten los topes, cuando baja el PDF, entonces
  es una hoja, de una columna, con las tildes y la eñe bien escritas, y sin
  foto, edad, fecha de nacimiento, DNI, estado civil, sexo ni puntaje.
- Dado que no escribió su celular, cuando baja el PDF, entonces no lleva
  ninguno.
- Dado el CV abierto, cuando lo llena entero, lo baja y falla algo de la
  página, entonces no sale ningún pedido salvo el contador de visitas.
- Dado el CV abierto y sin red, cuando cambia de oficio y baja el PDF,
  entonces funciona.
- Dado que no tocó «Guardar en este teléfono», cuando cierra y vuelve a
  abrir, entonces no queda nada; si lo tocó, vuelve a estar lo escrito, y con
  «Borrar» deja de estar.
- Dado un CV guardado, cuando la persona cambia algo, entonces queda guardado
  el cambio; si olvida su cuenta en ese teléfono, deja de estar, y si solo
  sale, sigue.
- Dado cualquier página de Talento que no es el CV, cuando se abre, entonces
  no baja las tarjetas ni lo que arma el PDF.

## RF-TAL-30 Indispensable, suma o se enseña aquí

Ola: 5

**La regla.** Al publicar, el negocio marca los requisitos del puesto en tres
grupos: indispensables (3 como máximo), lo que suma y lo que se enseña en el
local. Los elige de un catálogo que carga Coddvisor, por oficio y país; no
escribe los suyos. El catálogo no admite criterios que discriminan (Ley
26772): nada de sexo, edad, apariencia, estado civil, hijos, embarazo, salud,
discapacidad, religión, origen, antecedentes ni dónde vive. Un permiso que
la ley exige para el puesto, como el carné de sanidad, no es un criterio de
salud. Un requisito va en
un solo grupo, y el catálogo dice en cuáles puede ir (una licencia no se
enseña en el local). Para publicar o renovar, el negocio marca al
menos un requisito o dice «No pido nada en especial», y eso lo lee la
persona: «No pide requisitos en especial». Lo de la experiencia se sigue
diciendo aparte (RF-TAL-12). Lo publicado antes sigue igual hasta que se
renueve, y un aviso pausado que sigue vigente vuelve a la vista como estaba. Cada requisito dice a quién deja fuera, y el negocio lo lee al
marcarlo como indispensable. La persona ve los tres grupos en el aviso y antes
de postular, y puede postular siempre. Lo que el aviso pide queda en su
versión: lo que la persona aceptó no cambia después, y lo ve en el detalle de
su postulación. Marcar requisitos no
ordena, filtra, cuenta ni esconde a nadie (principio 2 y RF-TAL-21): la lista
de postulantes y lo que el negocio ve de cada persona quedan igual. Lo que la
persona marcó en su perfil viaja entero en su copia (RF-TAL-53), sin compararlo
con lo que pide el aviso. (Cambio del 23-dic-2026, R45, aprobado por FA: antes, la
persona no podía marcar en su perfil lo que sabe hacer.) No hay
preguntas al postular. Sin inteligencia artificial. (Escrito el 16-dic-2026
con R18: `propuestas/talento.md`, «Lo que se decidió el 16 de diciembre de
2026: los requisitos del aviso».)

**De fábrica.** El catálogo, por oficio y país, es un dato que carga
Coddvisor. El tope de indispensables (3) es un dato con fecha de la política de
Talento. Ningún requisito viene marcado.

**Casos que cubre su prueba:**

- Dado un aviso de cocina, cuando el negocio abre los requisitos, entonces ve
  solo los de su oficio y su país, más los que sirven para todo oficio.
- Dado un aviso sin requisitos marcados ni «No pido nada en especial»,
  cuando se publica, entonces se rechaza y la pantalla dice qué falta.
- Dado un aviso con «No pido nada en especial», cuando se publica, entonces
  la persona lee que no pide requisitos en especial.
- Dado un aviso con «No pido nada en especial», cuando marca un requisito,
  entonces esa respuesta se quita.
- Dado un requisito que no puede ir en un grupo, cuando se marca en ese grupo,
  entonces se rechaza.
- Dado un aviso publicado antes de este cambio, entonces sigue a la vista sin
  requisitos y sin decir que no pide ninguno.
- Dado un aviso con 3 indispensables, cuando marca un cuarto, entonces la
  pantalla dice que el máximo es 3, y la base lo rechaza aunque llegue sin
  pasar por la pantalla.
- Dado un requisito marcado indispensable, entonces la pantalla le dice al
  negocio a quién deja fuera.
- Dado un requisito que no está en el catálogo de ese oficio y país, cuando se
  guarda, entonces se rechaza.
- Dado un aviso que repite un requisito en dos grupos, cuando se guarda,
  entonces se rechaza.
- Dado un borrador con requisitos, cuando el negocio cambia su oficio,
  entonces los que no son del oficio nuevo dejan de estar marcados y la
  pantalla lo dice.
- Dado un aviso publicado con requisitos, cuando una persona abre el aviso o va
  a postular, entonces ve cada grupo con sus requisitos, y puede postular.
- Dado un aviso publicado, cuando el negocio cambia sus requisitos, entonces
  nace una versión nueva, y la persona que ya postuló sigue viendo en su
  postulación lo que aceptó.
- Dado un aviso pausado y vigente, publicado sin requisitos, cuando vuelve a
  la vista, entonces no se le exige responder; renovado o vencido, sí.
- Dado un requisito que Coddvisor retira del catálogo, entonces los avisos que
  ya lo tenían lo siguen mostrando y ningún aviso nuevo lo puede marcar.
- Dado un aviso con requisitos, cuando el negocio pide la lista de postulantes,
  entonces ve a todas las personas, en el mismo orden que sin requisitos, sin
  marcas ni conteos.
- Dado el primer aviso de un negocio, cuando el equipo lo lee (RF-TAL-06),
  entonces ve sus requisitos.

## RF-TAL-31 El aviso se comparte y se pega en la puerta

Ola: 5

**La regla.** Cada aviso publicado tiene una dirección que se lee y se puede
escribir a mano, y que no cambia mientras el aviso exista, salvo en el caso
que se dice abajo. Al compartirla, el
chat muestra el puesto, el sueldo con su unidad y el distrito con su provincia,
sin abrir la
página y sin el nombre del negocio. Quien puede publicar saca de su aviso un
cartel para su puerta, con un código para escanear, la dirección en letras y
el nombre público del negocio. Lo que viaja fuera de Talento no se puede
retirar: si el puesto trae un celular, un número de documento, un correo o un
enlace, sale el nombre del oficio; el distrito que los traiga no sale. Un
aviso que dejó de estar a la vista no muestra ningún dato suyo en su enlace,
sea cual sea la razón (RF-TAL-17), en un minuto como mucho. Lo
demás de lo público sigue como en RF-TAL-07. La imagen para el estado de
WhatsApp y la búsqueda de empleos de Google no entran aquí. (Escrito el
16-dic-2026 con R19, a aprobar por la fundadora.)
(Cambio del 16-dic-2026, R20: el distrito va con su provincia. La dirección del
aviso no cambia al corregir su local y, desde que haya cartel, la pantalla dice
que se vuelva a imprimir.) Cuando la única persona de un negocio borra la
dirección de sus locales (RF-TAL-16), la dirección de cada aviso del negocio
pierde sus palabras y se queda con su código: el enlace de antes sigue
abriendo, y la dirección nueva sale sin palabras. (Cambio del 21-dic-2026,
R21, decidido por la fundadora: antes, la dirección no cambiaba nunca mientras
el aviso existiera, y sus palabras seguían diciendo el distrito del local
olvidado.)

**De fábrica.** La imagen de la marca, la forma de la dirección y los textos
del cartel son de Coddvisor, iguales para todos. Los tamaños de papel, la
moneda y la unidad del sueldo son datos del país.

**Casos que cubre su prueba:**

- Dado un aviso publicado, cuando algo que no ejecuta el programa de la página
  pide su dirección, entonces recibe el puesto, el sueldo con su unidad, el
  distrito y la imagen, y no el nombre del negocio ni las tareas.
- Dado un puesto con un celular, un número de documento, un correo o un
  enlace, entonces el enlace y el cartel muestran el oficio en su lugar.
- Dado un puesto con las marcas de una página web, entonces llega como texto y
  no cambia la página.
- Dado un aviso cerrado, vencido, pausado, retirado o que no existe, cuando se
  pide su dirección, entonces responde lo mismo en los cinco casos, sin
  puesto, sueldo, distrito ni nombre.
- Dado un aviso cerrado para corregir y publicado otra vez, entonces su
  dirección es la misma y muestra lo que dice ahora.
- Dado la dirección anterior de un aviso, entonces lleva a la nueva.
- Dado un aviso de un negocio que borró la dirección de sus locales, cuando se
  pide su dirección de antes, con sus palabras, entonces abre por su código, y
  la dirección nueva sale sin palabras.
- Dado un aviso publicado, cuando quien puede publicar abre su cartel,
  entonces ve el código, la dirección en letras, el sueldo y que postular no
  cuesta.
- Dado un negocio con RUC de persona natural, entonces su cartel no lleva
  ningún nombre.
- Dado un aviso de otro negocio, o que no está a la vista, cuando se pide su
  cartel, entonces no lo hay.
- Dado alguien que escanea el código, entonces llega a ese aviso y la visita
  se cuenta como del cartel.

## RF-TAL-32 Los locales del negocio

Ola: 5

**La regla.** Un negocio tiene uno o varios locales, cada uno con su nombre, su
dirección y su distrito. Quien administra todo el negocio los ve, suma,
corrige, quita y vuelve a activar en Mi negocio. (Cambio del 29-dic-2026, R60,
decidido por FA: antes, en una página aparte, «Sus locales».) Un negocio queda sin
locales en un solo caso: cuando su única persona pide que la olviden y borra la
dirección de sus locales (RF-TAL-16). Entonces no publica ningún aviso hasta
sumar uno, y lo suma en Mi negocio. En todo lo demás, quitar el último local
activo sigue prohibido. (Cambio del 21-dic-2026, R21, decidido por la
fundadora: antes, un negocio tenía siempre al menos un local.) El distrito se
elige de la lista oficial del país, no se escribe, y donde se muestra va con su
provincia.
La búsqueda no mira tildes ni mayúsculas, halla por una parte del nombre y
entiende los nombres conocidos que no son oficiales. Dos locales activos no
llevan el mismo nombre, sin mirar mayúsculas ni espacios de más.

El nombre se corrige siempre. La dirección y el distrito se corrigen aunque el
local tenga avisos publicados, pero no mientras haya en él una entrevista en el
local, propuesta o aceptada, que aún no pasó; una invitación con varias horas no
pasó mientras no pase la última que ofreció (RF-TAL-56). Las entrevistas por llamada
no lo impiden, ni para corregir ni para quitar. Cancelar una para corregir cuenta
como cualquier cancelación (RF-TAL-14), y la pantalla lo dice antes. Al cambiar
la dirección o el distrito, la marca de dirección revisada deja de valer, lo
público muestra el distrito nuevo sin gastar una publicación, y quien aceptó ese
local al postular y sigue en curso lee en su postulación el distrito que aceptó
y el de ahora del aviso, también si el aviso ya pasó a otro local. (Cambio del
23-dic-2026, R8, a aprobar por FA en su solicitud: antes decía «quien postuló a
un aviso de ese local».)

Quitar un local lo deja inactivo, porque nada se borra: sus avisos cerrados y
sus postulantes se siguen viendo, marcados. No se puede quitar si es el último
activo, si tiene un aviso sin vencer en revisión, publicado o pausado, o una
entrevista en el local, propuesta o aceptada, que aún no pasó, ni si un
integrante o una invitación vigente vale solo en él. Cada impedimento se
nombra, con cómo resolverlo. Ningún aviso se publica, se renueva ni vuelve a la
vista en un local quitado. Un aviso puede
cambiar de local aunque tenga entrevistas en curso: cada entrevista recuerda su
local, y la persona va a la dirección que le dijeron. Lo único que se veta es
cambiar la dirección de un local mientras tenga una cita pendiente en él, para
que esa dirección no cambie debajo de quien ya la aceptó. (Cambio del
20-dic-2026, sin aprobar todavía: por defecto, hasta que la fundadora lo
confirme. Antes, un aviso con una entrevista pendiente en su local no podía
cambiar de local.)

Al preparar un aviso se elige el local viendo su nombre, su dirección y su
distrito. Con dos o más donde esa persona publica, ninguno viene marcado. Quien
administra todo el negocio puede sumar otro desde ahí sin perder lo escrito.
(Escrito el 16-dic-2026 con R20, a aprobar por la fundadora.)

El distrito escrito, mientras Talento está cerrado: quien tiene abierta la
web anterior puede registrar un distrito escrito, sin su código: queda como los
locales de antes. Cuando Talento abre al público (RF-TAL-33), el registro y
sumar un local piden el código si el país tiene lista, y la base rechaza el
distrito escrito. (Escrito el 20-dic-2026 con R20, a aprobar por la fundadora.)

**De fábrica.** La lista de distritos y sus nombres conocidos son del paquete
del país, con su fuente y su fecha.

**Casos que cubre su prueba:**

- Dado un negocio con un local, cuando suma otro, entonces los dos salen al
  preparar un aviso y ninguno viene marcado.
- Dado un negocio con un solo local, entonces el aviso dice dónde se trabajará
  sin pedir que se elija.
- Dado quien prepara un aviso y administra todo el negocio, cuando suma un
  local desde ahí, entonces queda elegido y lo escrito sigue; a un encargado no
  se le ofrece.
- Dado dos distritos con el mismo nombre, entonces se distinguen por su
  provincia al elegirlos y al mostrarlos.
- Dado una búsqueda sin tildes, por una parte del nombre o por un nombre
  conocido, entonces halla el distrito; si no halla ninguno, lo dice.
- Dado un aviso publicado, cuando se corrige el distrito de su local, entonces
  el aviso sigue publicado, quien mira ve el distrito nuevo y quien postuló y
  sigue en curso lee el cambio.
- Dado un aviso que pasó a otro local después de que alguien postuló, cuando se
  corrige el distrito de cualquiera de los dos, entonces esa persona lee el
  distrito que aceptó, no el corregido, y el de ahora del aviso.
- Dado una entrevista en el local que aún no pasó, cuando se intenta cambiar la
  dirección de ese local, entonces se rechaza y se dice por qué; cambiar su
  nombre sí se acepta.
- Dado una entrevista por llamada que aún no pasó, entonces no impide corregir
  ni quitar el local.
- Dado un local con la dirección revisada, cuando cambia su dirección, entonces
  deja de estar revisada.
- Dado dos personas que corrigen el mismo local, entonces la segunda no pisa a
  la primera y lee que cambió.
- Dado el mismo pedido repetido, entonces no quedan dos locales ni dos cambios.
- Dado una entrevista que se propone mientras se corrige o se quita el local,
  entonces solo una de las dos cosas queda hecha.
- Dado un local con un aviso abierto sin vencer, un integrante o una invitación
  vigente solo en él, cuando se intenta quitar, entonces se rechaza y se dice
  qué lo impide.
- Dado un local cuyo único aviso ya venció, entonces se puede quitar.
- Dado dos pedidos a la vez que quitan los dos únicos locales, entonces queda
  al menos uno activo.
- Dado un negocio cuya única persona borró la dirección de sus locales al pedir
  que la olviden, entonces queda sin locales, puede sumar uno y no publica hasta
  tenerlo; fuera de ese caso, quitar el último local activo se rechaza.
- Dado un local quitado con un aviso cerrado con postulantes, entonces el aviso
  y sus postulantes se siguen viendo.
- Dado un aviso con una entrevista pendiente en su local, cuando el negocio lo
  pasa a otro local, entonces el aviso cambia de local, la entrevista sigue en
  el suyo y la persona lee la dirección de ese local, no la del nuevo.
- Dado un aviso vencido o pausado en un local quitado, cuando se intenta
  renovarlo o sacarlo de la pausa, entonces se rechaza, igual que publicarlo.
- Dado Talento abierto al público y un país con lista de distritos, cuando
  llega un distrito escrito sin su código, entonces se rechaza; cerrado, se
  acepta y queda como los locales de antes.
- Dado un borrador o un aviso cerrado de un local quitado, cuando se intenta
  publicar, entonces pide elegir y confirmar otro local.
- Dado un encargado o un vendedor, cuando intenta corregir o quitar un local,
  entonces se rechaza.
- Dado un local de otro negocio, cuando se intenta verlo o cambiarlo, entonces
  responde 404.
- Dado un nombre igual al de otro local activo, también al volver a activar uno,
  entonces no se guarda.
- Dado un local anotado antes de que hubiera lista, entonces se muestra como
  está, puede publicar, y corregir solo su nombre no pide elegir distrito.

## RF-TAL-33 Talento cerrado o abierto

Ola: 5

**La regla.** Talento está cerrado o abierto, y eso es un dato con fecha que
cambia un administrador del repositorio por un flujo revisado. Cerrado, la
cuenta nace solo con un alta permitida vigente (RF-TAL-01) y los buscadores no
muestran ninguna página. Abierto, cualquiera con un correo verificado por
Google, o probado con un código (RF-TAL-55; cambio del 23-dic-2026, R47), crea su
cuenta, y los buscadores pueden mostrar lo que se ve sin cuenta.
Se puede volver a cerrar: nadie nuevo entra sin alta, y quien ya tiene cuenta
sigue igual. Abrir y cerrar no borra ni mueve ningún dato, y no cambia ninguna
otra regla: la edad mínima, el RUC, el primer aviso que lee el equipo y los
cupos siguen iguales. Vale para la web y para la app. (Escrito el 17-dic-2026,
a aprobar por la fundadora.) No se abre mientras alguna parte del panel del equipo
se abra sin el segundo paso (RF-TAL-06). (Cambio del 23-dic-2026, R50, aprobado por
FA.)

**De fábrica.** Cerrado.

**Casos que cubre su prueba:**

- Dado Talento cerrado, cuando entra una persona sin alta, entonces no nace su
  cuenta, y lee por qué en palabras que sirven a quien busca trabajo y a quien
  publica.
- Dado Talento abierto, cuando entra una persona sin alta con su correo
  verificado, entonces nace solo su cuenta y ningún negocio.
- Dado Talento abierto, cuando llega un correo sin verificar, entonces no nace
  la cuenta.
- Dado una cuenta creada con Talento abierto, cuando Talento se vuelve a cerrar,
  entonces esa cuenta sigue entrando y una persona nueva sin alta no.
- Dado Talento cerrado, cuando un buscador pide cualquier página, entonces
  recibe la orden de no mostrarla.
- Dado Talento abierto, cuando un buscador pide una página que se ve sin
  cuenta, entonces no recibe esa orden.
- Dado que no se puede leer si está abierto, cuando entra una persona sin alta,
  entonces no nace la cuenta.
- Dada la revisión de avisos abierta sin el segundo paso (RF-TAL-06), hoy o con una
  fecha que todavía no llega, cuando se pide abrir Talento, entonces no se abre y dice
  qué falta. (R50; lo construye la segunda
  entrega de R21.)

## RF-TAL-34 La privacidad y los términos, a la vista y aceptados

Ola: 5

**La regla.** Talento publica en su dirección su aviso de privacidad y sus
términos, con una parte para quien busca trabajo y otra para el negocio, que
lleva la cláusula de encargo de sus datos. Cada texto dice su versión y su
fecha, se lee sin cuenta y se enlaza desde cada página y desde la entrada,
antes de entrar. Nadie postula ni publica sin haber aceptado los términos
vigentes, con una casilla propia que no viene marcada, aparte de la privacidad y
del consentimiento de cada postulación (RF-TAL-08). La parte de quien busca
trabajo la acepta cada persona; la del negocio, una vez por negocio, quien
publica por él. Queda quién aceptó, qué versión y cuándo. Se pide la primera
vez y después solo ante un cambio de fondo. Los textos los entrega el abogado y
salen del catálogo de textos. (Escrito el 17-dic-2026, a aprobar por la
fundadora.) Salen del catálogo de textos como documentos con versión: cada
versión es un documento entero, tal como lo escribió el abogado, y una versión
ya publicada no se edita. «Cada texto dice su versión» se lee por parte y por
país: el aviso de privacidad, la parte de la persona y la del negocio llevan
cada uno su versión en cada país, y un cambio de fondo en una parte se pide
aceptar solo a quien acepta esa parte. (Cambio del 21-dic-2026, R21, aprobado
por FA el 22-dic-2026 con el plan de la ronda: antes decía solo que salen del catálogo de textos, sin
decir que cada versión es un documento entero ni que la versión se lleva por
parte y por país.)

**De fábrica.** Ningún texto, hasta que el abogado los entregue. Sin ellos no se
invita a nadie de fuera del equipo ni se abre.

**Casos que cubre su prueba:**

- Dado cada página de Talento, entonces enlaza el aviso de privacidad y los
  términos, que se leen sin cuenta.
- Dado la pantalla de entrar, entonces enlaza el aviso de privacidad antes de
  que la persona entre.
- Dado una persona que no aceptó los términos vigentes, también si ya postuló
  antes, cuando postula, entonces la postulación no sale hasta que acepta, y
  queda la versión y la fecha.
- Dado un negocio que no aceptó los términos vigentes, cuando alguien publica
  por él, entonces el aviso no se publica hasta que acepta, y queda quién.
- Dado un negocio que ya los aceptó, cuando publica otro integrante con permiso,
  entonces no se le vuelven a pedir.
- Dado una versión nueva con un cambio de fondo, cuando se vuelve a postular o a
  publicar, entonces se pide aceptar otra vez.
- Dado un cambio de fondo solo en la parte del negocio, cuando una persona
  vuelve a postular, entonces no se le pide aceptar otra vez; cuando el negocio
  vuelve a publicar, sí.
- Dado un texto que cambió sin subir su versión, entonces la prueba falla.

## RF-TAL-35 El equipo pausa un negocio

Ola: 5

**La regla.** Una persona del equipo de Coddvisor, con segundo paso, pausa un
negocio con un motivo de una lista cerrada, y lo vuelve a activar. Es una parte
propia del panel, distinta de la cola, y pide siempre el segundo paso (RF-TAL-25;
cambio del 23-dic-2026, R50, aprobado por FA). Mientras
está pausado, sus avisos no se ven ni reciben postulaciones, no publica,
renueva ni vuelve a la vista ninguno, no propone entrevistas ni escribe, y sus
entrevistas vigentes se cancelan por Coddvisor, como al retirar un aviso
(RF-TAL-17). El negocio lee que está pausado y cómo pedir que se revise. Cada
pausa y cada activación quedan anotadas, con quién, cuándo y por qué. No borra
nada. Al activarlo, sus avisos no vuelven solos: publicar otra vez espera al
equipo, como un primer aviso. (Escrito el 17-dic-2026, a aprobar por la
fundadora.)

**De fábrica.** Ningún negocio pausado. Los motivos son los de retirar un aviso.

**Casos que cubre su prueba:**

- Dado un negocio con avisos publicados, cuando el equipo lo pausa, entonces
  ninguno se ve ni recibe postulaciones.
- Dado un negocio pausado, cuando intenta publicar, renovar, proponer una
  entrevista o escribir, entonces se rechaza y lee que está pausado.
- Dado un negocio pausado con una entrevista vigente, entonces queda cancelada
  por Coddvisor.
- Dado alguien que no es del equipo, o del equipo sin segundo paso, cuando
  intenta pausar o activar, entonces se rechaza.
- Dado un negocio que se vuelve a activar, entonces sus avisos no salen solos y
  publicar otra vez espera al equipo.
- Dado una pausa o una activación repetida, entonces da lo mismo que una.

## RF-TAL-36 El aviso dudoso espera al equipo

Ola: 5

**La regla.** Cada vez que un aviso se publica, o se vuelve a publicar
corregido, su puesto y sus tareas se comparan con tres listas del país: frases
que pueden discriminar, frases que piden plata a quien postula y frases de
viaje pagado o alojamiento. No importan las mayúsculas ni las tildes. Si
coincide, el negocio lee qué frase y por qué. La puede cambiar. Si la frase es
de discriminación y sostiene que no es un requisito, escribe por qué y el aviso
espera al equipo. Un aviso que pide plata o que ofrece viaje o alojamiento
espera al equipo. Lo que espera no se ve en lo público hasta que una persona
del equipo lo aprueba; si lo rechaza, queda sin publicar con su motivo
(RF-TAL-06). La aprobación vale mientras el puesto y las tareas sean los
mismos: renovar o reactivar no vuelve a esperar. Lo corregido que se aprueba
conserva su fecha de vencimiento (RF-TAL-05). La publicación del mes se gasta
al enviarlo y no se devuelve si se rechaza; cambiar la frase antes de enviar no
gasta nada. Las listas son datos con fecha: cambiarlas no retira solo ningún
aviso publicado. Los que pasen a coincidir, también los pausados que vuelvan,
siguen a la vista y entran a la cola; si el equipo rechaza uno, se retira como
uno reportado (RF-TAL-17). Nada de esto ordena, filtra ni esconde a quien postula
(RF-TAL-21). (Escrito el 17-dic-2026, a aprobar por la fundadora.)

**De fábrica.** Las tres listas de cada país, que cambia un administrador del
repositorio. Las del Perú las revisa un abogado antes de abrir.

**Casos que cubre su prueba:**

- Dado un aviso sin ninguna frase de las listas, de un negocio con el primero
  aprobado, cuando se publica, entonces sale al momento.
- Dado un aviso con «buena presencia» en las tareas, cuando se publica,
  entonces el negocio lee la frase y por qué, y no se publica.
- Dado ese aviso, cuando el negocio sostiene que no es un requisito y escribe
  por qué, entonces espera al equipo y no se ve en lo público.
- Dado la misma frase en mayúsculas y sin tildes, entonces también coincide.
- Dado un aviso que pide depositar o pagar un uniforme o un curso, entonces
  espera al equipo.
- Dado un aviso que dice que se cobra con Yape, sin pedir plata a quien
  postula, entonces no espera por eso.
- Dado un aviso que ofrece viaje pagado o alojamiento, entonces espera al
  equipo.
- Dado un aviso aprobado que se renueva o se reactiva, entonces no vuelve a
  esperar.
- Dado un aviso que espera al equipo y se rechaza, entonces la publicación del
  mes queda gastada.
- Dado un aviso publicado que pasa a coincidir con una lista nueva y el equipo lo
  rechaza, entonces se retira como uno reportado.
- Dado una lista que cambia, entonces los avisos publicados que pasan a
  coincidir siguen a la vista y entran a la cola.
- Dado que las listas no se pueden leer, cuando se publica un aviso, entonces
  no sale al público sin que el equipo lo lea.

## RF-TAL-37 Nunca se paga por postular

Ola: 5

**La regla.** Todo aviso dice, a la vista, que nunca se paga para postular ni
para empezar. La conversación también lo dice arriba, siempre. Además, cuando un
mensaje habla de pagar (Yape, depósito, uniforme, examen, curso y las demás de
la lista), las dos partes ven una alerta fija junto a ese mensaje. El mensaje
llega igual, sin cambios, y nadie de Coddvisor lee la conversación por esto.
(Escrito el 17-dic-2026, a aprobar por la fundadora.)

**De fábrica.** La lista de palabras de cada país, que cambia un administrador
del repositorio.

**Casos que cubre su prueba:**

- Dado cualquier aviso publicado, cuando alguien lo abre, entonces lee que no
  se paga para postular ni para empezar.
- Dado una conversación abierta, entonces arriba dice que no se paga para
  postular ni para empezar.
- Dado un mensaje del negocio que dice «deposite por Yape», entonces la persona
  y el negocio ven la alerta junto a ese mensaje, y el mensaje llega igual.
- Dado un mensaje de la persona con una de esas palabras, entonces la alerta
  también se ve.
- Dado un mensaje sin ninguna, entonces no hay alerta.
- Dado una conversación con alerta, entonces el equipo no recibe nada ni puede
  leerla por eso.

## RF-TAL-38 El dueño real de un RUC pide que le pasen su negocio

Ola: 5

**La regla.** Un RUC tiene un solo negocio activo (RF-TAL-02), y quien lo
registra primero queda como su dueño aunque el RUC no sea suyo: el RUC y sus
representantes son públicos. Si ocurre, quien maneja el RUC lo pide desde
Talento y el equipo de Coddvisor le pasa el negocio. Lo que prueba que se
maneja el RUC es la Ficha RUC de SUNAT, que el propio negocio baja con su clave
(RNF-SEG-07); la Ficha sigue siendo opcional para todo lo demás, y publicar no
la pide. La Ficha prueba el acceso a la clave del negocio, no quién pide: la
puede enviar su contador. Por eso es una condición del pase, nunca la única, y
nada que tenga actividad pasa solo por ella.

- El pedido. Lo hace una cuenta con sesión (RF-TAL-01) que no es integrante
  activa de ese negocio, desde la pantalla donde RF-TAL-02 le dijo que el RUC ya
  está registrado. Dice el RUC y, si quiere, un celular. Queda guardado en la
  cola del equipo (RF-TAL-06) con un número que ella lee, su fecha y qué le
  falta. Una cuenta tiene a lo más tres pedidos abiertos, y uno por RUC.
  Dos cuentas distintas sí pueden pedir el mismo RUC: quien lo registró bien
  puede no ser quien lo maneja, y bloquear al segundo sería regalarle el RUC a
  quien pida primero. Repetir el pedido con el mismo número de operación da uno.
  Para guardarlo no hace falta que SUNAT responda: solo que el RUC tenga el
  formato que su país exige y pase su dígito verificador (en el Perú, once
  cifras: un dato del paquete del país).
- El aviso a medias. El que la persona estaba escribiendo cuando leyó que el
  RUC estaba tomado no se guarda en el servidor, porque todavía no hay negocio
  al que pertenezca. La pantalla lo conserva en su aparato mientras el pedido
  siga abierto y se lo ofrece listo si el negocio pasa; si el borrador sin red
  no existe, dice que el aviso no se guardó y no promete lo contrario.
- La Ficha. La pantalla le dice cómo bajarla en SUNAT con la clave de su
  negocio y que Talento nunca le pide esa clave, ni una foto del DNI, ni una
  selfie. Envía la Ficha al correo del equipo, desde el correo de su cuenta y
  con el número de su pedido. La Ficha no entra a la base de Talento: la lee
  una persona del equipo fuera de ella, y la base anota solo que la vio, quién,
  cuándo, el RUC que decía, el día en que se emitió y que la firma de SUNAT
  estaba. Vale si es del RUC pedido, tiene esa firma y se emitió hasta las
  horas de la política antes del momento de anotarla: la vigencia se mide al
  verla y anotarla, no al pasar el negocio. Qué mira exactamente la persona
  para dar por buena la firma se escribe con una Ficha real a la vista, antes
  de planear (R27, «Antes de planear»). El negocio nunca pasa sin una Ficha
  vista y vigente: ni a mano ni con plazo. El correo con la Ficha se tira
  cuando el pedido termina; lo hace una persona y queda anotado cuándo y quién,
  y la cola lo muestra como «correo por tirar» hasta entonces.
- El primero. Quien registró el negocio lee en su inicio que alguien pidió
  el RUC, sin saber quién, y la base anota cuándo lo leyó por primera vez. Su
  dueño contesta «Es mío» o «No es mío, que lo tome su dueño»; la respuesta se
  anota sin su cuenta. «Es mío» saca el pedido de todo paso automático: lo decide
  una persona del equipo, que también le pide su Ficha. Si los dos la traen,
  Talento no elige: el equipo lo resuelve fuera y deja anotado que lo derivó.
  Lo que el primero conteste no cambia por sí solo nada del negocio.
- A mano (de fábrica). Una persona del equipo con la parte «reclamos de un RUC»
  del panel y su segundo paso (RF-TAL-25) abre el pedido, ve si la Ficha llegó,
  si el primero lo leyó y qué contestó, cuántos avisos tiene a la vista, la fecha
  de su última postulación (nunca de quién), si el negocio usa el sistema de
  gestión y desde cuándo, y si está pausado, y decide: pasa el negocio, no lo
  pasa con un motivo de una lista cerrada, o lo deriva fuera de Talento con el
  suyo. Cada lectura y cada decisión quedan anotadas, con quién, cuándo y qué.
  Un negocio con avisos a la vista y actividad reciente lo decide siempre una
  persona. Un pedido tiene una sola decisión final.
- Con plazo. Un administrador del repositorio puede cambiar el modo a «con
  plazo», que es un dato con fecha y con su motivo anotado: no cambia solo, para
  que nadie lo active llenando la cola de pedidos falsos. El panel cuenta los
  pedidos del mes y avisa cuando pasan del tope, para que se tome la decisión.
  En ese modo el primero tiene 15 días, hasta la medianoche del país, y el
  plazo corre desde que lee el aviso del pedido, no desde el pedido: Talento no
  tiene otro canal para avisarle, y quien no abre la aplicación no se enteró.
  El negocio pasa solo, con el actor «el plazo», en uno de dos casos: el primero
  dice «No es mío», o el primero lo leyó, pasaron los 15 días sin respuesta y el
  negocio no tiene actividad reciente (ningún aviso a la vista ni postulación
  en los últimos días de la política). Además, en los dos casos, se cumplen
  todas: la Ficha ya fue vista y vigente, no hay otro pedido abierto para ese
  RUC, el primero no dijo «Es mío», el negocio no usa el sistema de gestión ni
  está pausado, y la consulta del RUC responde y lo da por activo y habido. Si
  falta una, o el primero nunca leyó el aviso, no pasa solo: espera a una
  persona del equipo.
- Al pasar, entero o nada. En una sola transacción: la que pidió queda
  dueña principal; quienes eran integrantes quedan retirados, con el pedido
  como motivo, y sus invitaciones pendientes se cancelan; cada aviso publicado,
  pausado o esperando al equipo se retira por Coddvisor con el motivo «Cambió el
  dueño del negocio», y sus entrevistas vigentes se cancelan por Coddvisor,
  como en RF-TAL-17; las publicaciones del mes que gastó el primero se
  devuelven con un asiento nuevo en el libro (RF-TAL-05); y los otros pedidos
  del mismo RUC se cierran. Lo que la gente envió antes del paso no pasa a la
  nueva dueña: ni postulaciones, ni copias del perfil, ni conversaciones.
  Publicar otra vez espera al equipo, como un primer aviso (RF-TAL-06). Un
  negocio pausado por el equipo (RF-TAL-35) sigue pausado. El primero no pierde
  su cuenta ni sus postulaciones como persona, y la dueña puede volver a
  invitarlo (RF-TAL-18). Pasar no dice nada de si el primero actuó de mala fe:
  eso, si hace falta, va por RF-TAL-17 o RF-TAL-35.
- Cuando no se puede decidir. El negocio de un RUC que no está activo y
  habido no pasa: el pedido se cierra con ese motivo y puede volver a pedirse
  cuando lo esté. Si la consulta del RUC no responde, ni el equipo ni el plazo
  deciden: el pedido espera, con su plazo detenido, y no pierde nada. Un negocio
  que ya usa el sistema de gestión (ventas, caja, stock) nunca pasa por este
  camino: el pedido se guarda y lo resuelve el equipo a mano, fuera de Talento,
  porque pasar ese negocio entregaría también los datos de su tienda. La señal
  es un dato del registro de negocios, con su fecha, que escribe la misma
  transacción que da el acceso al sistema de gestión o activa vender; se lee al
  decidir, y si el primero lo activa después del pedido, el pedido se deriva en
  vez de pasar. Ese camino fuera de Talento no tiene método escrito todavía.
- Nada se borra. Cada pedido termina en una situación que se lee: pasó, no
  pasó con su motivo, derivado, retirado por quien lo hizo, o ya no hacía falta.
  El celular, si lo dejó, se vacía al terminar. Pasados 2 años, la anotación
  sigue sin quién, como en RF-TAL-25, y pasados los días de la política para
  lo resuelto, el pedido deja de decir qué cuenta lo hizo (RF-TAL-20). Si quien
  pidió se olvida (RF-TAL-16), sus pedidos abiertos se cierran como retirados
  por quien los hizo y su celular se vacía.
- Nadie lee al otro. Quien pide no lee nada del negocio ni de quien lo
  registró: ni su nombre, ni su correo, ni lo que publicó. El primero no lee
  quién pidió.

**De fábrica.** Con fecha, en la política de empleo: el modo («a mano»), los
días del primero para decir que es suyo (15), el tope de pedidos del mes para
atender a mano (20), las horas que puede tener la Ficha al verla (72, como las
decidió R14), los pedidos abiertos por cuenta (3), los días de actividad que
frenan el pase por silencio (30) y los días para vaciar la cuenta de un pedido
resuelto (180, como quién reportó). La lista de motivos de «no pasó» y de
«derivado» es un dato del país, y también lo es el correo del equipo que recibe
las Fichas y el formato del RUC. La parte «reclamos de un RUC» del panel es de
fábrica solo del rol de administrar (RF-TAL-25). (Escrito el 20-dic-2026, R27,
a aprobar por la fundadora.)

**Casos que cubre su prueba:**

- Dado un RUC con un negocio activo, cuando otra cuenta lo pide, entonces queda
  un pedido en la cola del equipo con su número, y no cambia nada del negocio.
- Dado el mismo pedido repetido con el mismo número de operación, entonces
  queda uno y la segunda respuesta es la misma que la primera.
- Dado una cuenta con un pedido abierto de un RUC, cuando pide el mismo otra
  vez con otro número de operación, entonces se rechaza y lee que ya tiene uno.
- Dado una cuenta con tres pedidos abiertos, cuando hace un cuarto, entonces se
  rechaza.
- Dado un RUC que no pasa el formato ni el dígito verificador de su país,
  entonces se rechaza sin consultar a SUNAT; dado uno que sí los pasa y una
  consulta que no responde, entonces el pedido se guarda igual.
- Dado quien es integrante activa del negocio, cuando pide su RUC, entonces se
  rechaza.
- Dado un RUC sin negocio activo, cuando alguien lo pide, entonces se rechaza y
  lee que abra su negocio: no hay nada que pasar.
- Dado quien pide con un aviso a medias, entonces el servidor no lo guarda y la
  pantalla se lo conserva en su aparato, o dice que no se guardó.
- Dado un pedido sin Ficha vista, cuando una persona del equipo intenta pasarlo,
  entonces la base lo impide, aunque el programa lo intente.
- Dado una Ficha de otro RUC, o sin la firma de SUNAT, o emitida más de las
  horas de la política antes de anotarla, o con un día de emisión futuro,
  cuando la persona del equipo la anota, entonces no vale y el pedido queda con
  el motivo de la lista.
- Dado una Ficha anotada a las 71 horas de su emisión y un pase que ocurre
  15 días después, entonces pasa; dada una anotada a las 73, entonces no vale.
- Dado un pedido con la Ficha vista, cuando el equipo lo pasa, entonces en una
  sola transacción la que pidió es dueña principal, los integrantes y las
  invitaciones de antes quedan retirados y cancelados, y los avisos quedan
  retirados con su motivo.
- Dado un paso que falla en cualquier punto, entonces no cambia ni el dueño, ni
  los integrantes, ni los avisos, ni las publicaciones.
- Dado un negocio con entrevistas vigentes, cuando pasa, entonces quedan
  canceladas por Coddvisor y quien esperaba lo lee como un aviso retirado.
- Dado un negocio que pasó, cuando la nueva dueña lo abre, entonces no ve
  postulaciones, copias del perfil ni conversaciones de antes del paso.
- Dado un negocio que pasó, cuando la dueña publica otra vez, entonces espera
  al equipo y no sale en lo público.
- Dado un negocio pausado por el equipo, cuando pasa a mano, entonces sigue
  pausado; y con plazo no pasa solo.
- Dado un negocio cuyo primero gastó dos publicaciones del mes, cuando pasa,
  entonces la dueña las tiene otra vez, con un asiento nuevo y sin borrar el
  anterior.
- Dado un negocio con tres integrantes, cuando pasa, entonces los tres quedan
  retirados y ninguno lee nada del negocio; y el primero conserva su cuenta y
  sus postulaciones como persona.
- Dado un negocio que usa el sistema de gestión, cuando se pide su RUC, entonces
  el pedido se guarda y el negocio no puede pasar desde aquí, ni a mano ni con
  plazo.
- Dado un negocio cuyo primero activa vender después del pedido, cuando se
  decide, entonces no pasa, el pedido queda derivado con su Ficha anotada, y la
  persona ve la fecha en que se activó.
- Dado el acceso al sistema de gestión que se da a un negocio, entonces el
  registro anota su fecha en la misma transacción, y si falla una cosa falla la
  otra.
- Dado un RUC que ya no está activo y habido, cuando se decide, entonces no
  pasa y el pedido se cierra con ese motivo.
- Dado que la consulta del RUC no responde, cuando el equipo o el plazo intentan
  decidir, entonces no pasa, no se rechaza y no se pierde nada, y el plazo no
  corre mientras tanto.
- Dado el primero que contesta «Es mío», cuando vence el plazo, entonces no
  pasa solo: queda para una persona del equipo.
- Dado un primero que nunca leyó el aviso del pedido, cuando pasan los 15 días,
  entonces no pasa solo y el pedido queda para una persona, que ve que nunca lo
  leyó.
- Dado un negocio con un aviso a la vista o una postulación reciente, cuando el
  primero lo leyó y pasan los 15 días sin respuesta, entonces no pasa solo;
  sin esa actividad, pasa.
- Dado el modo «con plazo» y un pedido con todas las condiciones, cuando vence
  el plazo, entonces el negocio pasa solo y queda anotado con el actor «el
  plazo»; con una sola condición que falte, no.
- Dado el modo «con plazo» y dos cuentas que pidieron el mismo RUC, entonces
  ninguna pasa sola.
- Dado el trabajo de fondo que pasa los vencidos, cuando corre dos veces o dos a
  la vez, entonces el negocio pasa una sola vez.
- Dado el primero que contesta «Es mío» a la vez que vence el plazo, entonces
  gana lo que llegó primero y nunca ocurren las dos cosas.
- Dado el plazo que vence a la vez que una persona del equipo decide el mismo
  pedido, entonces queda una sola decisión y la otra lee que ya no hace falta.
- Dado dos personas del equipo que deciden a la vez el mismo pedido, entonces
  queda una sola decisión y la otra lee que ya está decidido.
- Dado dos pedidos del mismo RUC de cuentas distintas que pasan a la vez,
  entonces pasa uno, el otro se cierra con «ya no hacía falta», y el negocio
  tiene una sola dueña principal.
- Dado el modo «a mano» y veintiún pedidos del mes, entonces el panel avisa que
  pasaron del tope y el modo no cambia solo.
- Dado alguien que no es administrador del repositorio, o uno que cambia el modo
  sin su motivo, cuando intenta cambiarlo, entonces se rechaza y el modo no
  cambia.
- Dado un pedido, cuando se mira el esquema de la base, entonces ninguna tabla
  ni columna puede guardar el documento de la Ficha.
- Dado un pedido, cuando lo ve el primero, entonces no lee quién lo pidió; y
  quien lo pidió no lee quién registró el negocio.
- Dado cualquier texto de la pantalla del pedido, entonces ninguno le pide la
  clave del negocio, una foto del DNI ni una selfie (RNF-SEG-07).
- Dado un pedido, cuando se mira lo anotado, entonces dice quién lo leyó y lo
  decidió, cuándo y qué; pasados 2 años, sin quién; y nadie puede cambiarlo ni
  quitarlo.
- Dado un pedido terminado cuyo correo con la Ficha no se tiró, entonces la cola
  lo muestra como «correo por tirar» hasta que una persona anota que lo tiró,
  con cuándo y quién.
- Dado alguien que pidió y se olvida (RF-TAL-16), cuando tenía un pedido
  abierto, entonces el pedido queda cerrado como retirado por quien lo hizo, su
  celular vacío, y lo anotado sin dato suyo.
- Dado un pedido resuelto hace más que los días de la política, cuando corre el
  trabajo de fondo (RF-TAL-20), entonces deja de decir qué cuenta lo hizo, y
  correrlo dos veces no cambia nada.
- Dado alguien que no es del equipo, o del equipo sin el segundo paso o sin la
  parte «reclamos de un RUC», o uno que se sumó por un pedido (RF-NEG-12),
  cuando pide la cola de pedidos o decide uno, entonces se rechaza.

## RF-TAL-39 El negocio ve qué espera su respuesta

Ola: 5

**La regla.** En Mis avisos, cada aviso dice, sin abrir nada, cuántas
postulaciones esperan su primera respuesta y en cuántas conversaciones
abiertas (Me interesa, RF-TAL-13) el último mensaje es de la persona. Dice
también cuántas personas postularon en total. (Cambio del 23-dic-2026, R43:
antes eran solo los dos primeros.) Son solo
tres números por aviso: ningún nombre, ninguna copia y ningún dato de una
persona. Contar no es leer: no pasa por la puerta de RF-TAL-10, no anota
vistas ni gasta lecturas del día, porque no entrega ninguna postulación. Cada
integrante ve los números solo de los avisos de los locales donde revisa
postulantes (RF-TAL-18); quien solo publica no los ve. Los números cuentan
las mismas postulaciones que muestra la lista de quienes postulan a ese
aviso, con la misma regla, ni una más ni una menos: lo que sale de la lista
(lo retirado, lo olvidado) deja de contar al mismo tiempo. Así nunca dejan
saber algo que la lista no diga, como si una persona silenció la
conversación o bloqueó al negocio (RF-TAL-13). (Escrito el 20-dic-2026, R30,
aprobado por FA el 22-dic-2026.)

**De fábrica.** Nada: es igual para todo negocio.

**Casos que cubre su prueba:**

- Dado un aviso con tres postulaciones sin respuesta, cuando el negocio abre
  Mis avisos, entonces ese aviso dice 3, y su cupo de lecturas del día no
  baja ni se anota ninguna vista.
- Dado que el negocio responde una de ellas, cuando vuelve a Mis avisos,
  entonces dice 2.
- Dado una persona que retira su postulación, entonces deja de contar.
- Dado una conversación en Me interesa cuyo último mensaje es de la persona,
  entonces cuenta en su aviso; cuando el negocio responde, deja de contar.
- Dado una persona que silenció la conversación, entonces los números son los
  mismos que si no lo hubiera hecho.
- Dado cualquier aviso, entonces cada número es igual a lo que muestra la
  lista de quienes postulan a ese aviso, también cuando la persona bloqueó al
  negocio.
- Dado un integrante con permiso en un solo local, entonces no ve los números
  de los avisos de otro local, ni pasando su número en el pedido.
- Dado un integrante que publica en un local pero no revisa postulantes,
  entonces no ve los números de los avisos de ese local.

## RF-TAL-40 Buscar avisos por oficio y distrito, y ver todos los suyos

Ola: 5

**La regla.** Ninguna lista de avisos se corta en silencio ni obliga a leerla
entera para hallar lo que se busca.

- Quien busca trabajo filtra la lista pública (RF-TAL-07) por oficio, por
  distrito o por los dos, uno de cada uno. Los dos se eligen de su lista: el
  oficio, del catálogo de oficios; el distrito, de la lista oficial del país
  (RF-TAL-32). Nunca se escriben a mano, para que dos distritos con el mismo
  nombre no se mezclen. El distrito se reconoce por su país y su código,
  nunca por el código solo: dos países pueden usar el mismo código para
  lugares distintos. La lista filtrada es la misma de RF-TAL-07, con lo
  mismo a la vista y lo mismo oculto: del más nuevo al más viejo, por cursor,
  y se puede guardar en el borde. El filtro queda en la dirección de la
  página: se comparte y «Atrás» lo conserva. Si no hay avisos con ese filtro,
  la página lo dice y ofrece quitarlo. Un aviso cuyo local todavía no tiene
  distrito de la lista sale sin filtro y no sale al filtrar por distrito.
- El filtro elige avisos, nunca personas. No ordena por parecido, no puntúa y
  no esconde nada que no pida quien busca (principio 2).
- El negocio ve todos sus avisos en Mis avisos, de los locales donde publica
  o revisa (RF-TAL-18), por páginas y con «Ver más», del más nuevo al más
  viejo. Ninguno desaparece porque el negocio tenga muchos.

**De fábrica.** Nada: es igual para todos. Los oficios son el catálogo de
Talento y los distritos, la lista del país.

**Casos que cubre su prueba:**

- Dado avisos de cocina en dos distritos y uno de caja, cuando se filtra por
  cocina y uno de esos distritos, entonces llegan solo los de cocina de ese
  distrito, del más nuevo al más viejo.
- Dado una lista filtrada con más avisos que una página, cuando se piden más,
  entonces llegan por cursor con el mismo filtro, y ninguno se repite ni se
  salta.
- Dado una lista filtrada que se está leyendo por páginas, cuando un aviso ya
  leído se renueva entre una página y la siguiente, entonces no vuelve a
  llegar en las páginas que siguen.
- Dado dos distritos con el mismo nombre en provincias distintas, cuando se
  filtra por uno, entonces no llegan los avisos del otro.
- Dado dos países cuyas listas usan el mismo código para lugares distintos,
  cuando se filtra por el distrito de uno, entonces no llegan los avisos del
  otro.
- Dado un oficio que no está en el catálogo o un distrito que no está en la
  lista del país, cuando se pide la lista, entonces se rechaza como dato
  inválido.
- Dado un local que corrige su distrito (RF-TAL-32), cuando se filtra por el
  distrito nuevo, entonces su aviso publicado sale ahí y ya no en el de antes.
- Dado un local que corrige su distrito al mismo tiempo que se publica un
  aviso suyo, cuando terminan los dos, entonces el aviso publicado tiene el
  nombre y el código del distrito nuevo, nunca uno del de antes.
- Dado un aviso de un local sin distrito de la lista, entonces sale en la
  lista sin filtro y no sale al filtrar por ningún distrito.
- Dado la lista filtrada, entonces lleva la misma orden de caché que la lista
  sin filtro.
- Dados miles de avisos a la vista, cuando se filtra por un distrito o por un
  oficio, entonces la base lee con un índice y no recorre la tabla.
- Dado un negocio con más avisos que una página, cuando abre Mis avisos y
  pide «Ver más» hasta el final, entonces ve cada aviso una vez, también los
  más antiguos.
- Dado un encargado de un local, cuando pide más avisos en Mis avisos,
  entonces solo llegan los de su local.

(Escrito el 20-dic-2026, R31, aprobado por FA el 22-dic-2026. Se escribió como
RF-TAL-39 y pasó a RF-TAL-40 el mismo día, porque la solicitud de R30 ya
usaba el 39. Antes, buscar y
filtrar estaba fuera de R12 como ronda propia, y Mis avisos traía a lo más
200 avisos, sin decirlo.)

## RF-TAL-41 Cuánto tarda la web en responder a un toque

Ola: 5

**La regla.** Lo que tarda Talento en responder a un toque se mide siempre
igual, para poder comparar una medición con la siguiente (EX-20). La medición
corre a 360 px, con la CPU frenada cuatro veces y una red de 1,6 Mbps con 150
ms de ida y vuelta. De cada toque se dice la mediana y el 95 %, frente a una
meta de 200 ms o menos, y un toque cumple solo si cumplen los dos. Se dan dos
tiempos por separado: hasta el siguiente cuadro y hasta que se ve el
resultado. Sin medidas no hay cifra: se dice, no se pone un cero.

Este requerimiento comprueba que la cuenta esté bien hecha, no que la web
llegue a la meta. La medición no corre en `pnpm verificar`, porque varía de
una máquina a otra: se anota con su fecha y sus condiciones. Una computadora
frenada no es un teléfono: solo lo confirma una medición en uno de verdad.

**De fábrica.** Nada: es igual para todos. Las condiciones y la meta están en
un solo lugar, `aplicaciones/talento/herramientas/medicion.ts`, y las cambia
una solicitud revisada.

**Casos que cubre su prueba:**

- Dado las medidas de un toque en cualquier orden, cuando se resumen,
  entonces salen su mediana y su 95 %, y la lista no cambia.
- Dado un toque sin medidas, o con una que es negativa o no es un número,
  entonces se rechaza y no se inventa una cifra.
- Dado un toque de 200 ms justos, entonces cumple la meta; con 201 ms, no.
- Dado un toque con la mediana dentro de la meta y el 95 % fuera, entonces
  la tabla dice que no cumple.
- Dado la medición, entonces usa las condiciones de esta regla, y la red se le
  pasa al navegador en bytes por segundo, no en bits.

(Escrito el 22-dic-2026, a aprobar por la fundadora: las pruebas de la
medición del toque de R12, T83, no nombraban ningún requerimiento de Talento.
Queda por decidir cuál de los dos tiempos se compara con la meta de EX-20.)

(RF-TAL-42, la portada en Mis avisos, se descartó el 23-dic-2026 con R33 en
pausa, y no se vuelve a usar.)

## RF-TAL-43 Elegir cómo se ve Talento

Ola: 5

**La regla.** Quien tiene cuenta elige en «Mi cuenta» si ve Talento claro,
oscuro o igual que su dispositivo. La elección se aplica al tocarla, sin botón
de guardar, y vale en todas las páginas, también sin haber entrado. Se guarda
solo en ese dispositivo: no se manda al servidor, no dice nada de la persona y
sigue ahí al salir de la cuenta y al olvidar los datos (RF-TAL-16). Cada página
abre ya con lo elegido, sin pasar antes por el otro color. Lo que siempre es
oscuro (la cabecera, el pie, una portada) no cambia, y el cartel impreso sale
siempre claro. «Entrar» sigue lo elegido: es la excepción de Talento a las
pantallas de entrada que abren de noche (EX-18).

**De fábrica.** Claro, para quien nunca eligió (EX-18), aunque su dispositivo
esté en oscuro.

**Casos que cubre su prueba:**

- Dado alguien que nunca eligió, con su dispositivo en oscuro, cuando abre
  Talento, entonces lo ve claro y en «Mi cuenta» está marcado «Claro».
- Dado que elige «Oscuro», entonces la página cambia en ese momento, y al
  recargar, al pasar a otra página y al salir de la cuenta sigue oscura.
- Dado que eligió «Oscuro», cuando abre una página, entonces nunca se ve clara
  antes de verse oscura.
- Dado que elige «Igual que mi dispositivo», cuando el dispositivo pasa de
  claro a oscuro, entonces la página cambia con él, sin recargar.
- Dado que elige, entonces ningún pedido al servidor lleva la elección.
- Dado que olvida sus datos, entonces la elección de ese dispositivo sigue.
- Dado un navegador que no deja guardar, cuando elige, entonces la página
  cambia hasta que se recargue o se cierre, y la tarjeta dice que no se pudo
  guardar.
- Dado Talento abierto en dos pestañas, cuando elige en una, entonces la otra
  cambia sin recargar.
- Dado un valor guardado que no es de la lista, entonces se ve claro.
- Dado cada una de las tres opciones, entonces se elige con el teclado y la
  revisión de accesibilidad no encuentra faltas.

(Escrito el 23-dic-2026 con R35, según la maqueta de «Mi cuenta».)

## RF-TAL-44 Quien viene a publicar vuelve a «Publicar un aviso»

Ola: 5

**La regla.** Quien abre «Publicar un aviso» sin sesión entra con Google y,
después de entrar, vuelve a «Publicar un aviso», no a su cuenta. Si la cuenta
todavía no tiene negocio, va a registrarlo y, al terminar, vuelve a «Publicar
un aviso». La acción de «Para negocios» lleva al mismo lugar. El regreso lo
arma la propia página con el mismo mecanismo de la vuelta al aviso de
RF-TAL-08 (R30): la dirección solo lleva una marca fija que dice «venía a
publicar», y la página la cambia por un destino de una lista cerrada; nunca
usa una dirección que llegó escrita en el pedido. Una marca que no es esa se
ignora y la persona llega a su cuenta, como antes. Si Google falla o la
persona cancela, vuelve a la página de entrar con la misma marca, para el
siguiente intento. Quien registra un negocio desde su cuenta sigue llegando a
su cuenta. Volver a postular a un aviso es de RF-TAL-08, no de esta regla.
(Escrito el 22-dic-2026 con R38, aprobado por FA el 23-dic-2026; cambio del 23-dic-2026: la vuelta
al aviso salió de aquí porque ya la decidió R30, y esta regla usa su mismo
mecanismo.)

**De fábrica.** Nada: es igual para todos. Los destinos a los que se vuelve
están en un solo lugar del código (`regreso.ts`, el de R30) y los cambia una
solicitud revisada, porque son una defensa, no una preferencia.

**Casos que cubre su prueba:**

- Dado una persona sin sesión, cuando abre «Publicar un aviso» y entra con
  Google, entonces vuelve a «Publicar un aviso».
- Dado una cuenta sin negocio, cuando abre «Publicar un aviso», entonces va a
  registrar su negocio y, al terminar, vuelve a «Publicar un aviso».
- Dado una cuenta con negocio, cuando registra otro desde su cuenta, entonces
  sigue llegando a su cuenta, como antes.
- Dado una persona sin sesión, cuando toca la acción de «Para negocios» y
  entra con Google, entonces llega a «Publicar un aviso».
- Dado una entrada o un registro de negocio que reciben, en lugar de la marca
  de publicar, otra palabra, una dirección u otro texto, cuando terminan,
  entonces la persona llega a su cuenta y nunca a lo que venía escrito.
- Dado que Google falla o la persona cancela, cuando vuelve a la página de
  entrar y reintenta, entonces después de entrar llega a «Publicar un aviso».
- Dado Talento cerrado y una persona sin alta, cuando entra para publicar,
  entonces lee por qué no puede entrar, como en RF-TAL-33.
- Dado la vuelta después de entrar, entonces la dirección no lleva ningún dato
  de la persona ni del negocio.

## RF-TAL-45 Talento y www.coddvisor.com se enlazan

Ola: 5

**La regla.** Talento devuelve a www.coddvisor.com a quien todavía no encuentra
lo que busca, y lleva al dueño que viene a publicar directo a publicar. La
lista de avisos vacía ofrece «Mientras tanto, arme su CV y su mensaje», hacia
las herramientas para buscar trabajo de www. El pie de cada página de Talento
lleva «Guías para buscar trabajo», hacia la sección de www para quien busca
trabajo, y una línea de confianza: «Coddvisor Talento nunca le pide dinero ni
le escribe primero por WhatsApp.» «Para negocios» lleva a «Publicar un
aviso», con la vuelta de RF-TAL-44. Los textos y los destinos salen del
catálogo de textos, nunca de una página. Un enlace hacia www lleva a lo sumo
una marca fija de campaña, la misma para todos, para que www sepa que llegó
desde Talento: nunca un dato de la persona, de un aviso ni de un negocio. Se
abre en la misma pestaña. Esto no cambia nada de www: lo que www enlaza a
Talento lo decide su bandera, en su propio repositorio. (Escrito el
22-dic-2026 con R38, aprobado por FA el 23-dic-2026.)

**De fábrica.** Los textos y las direcciones de destino, en el catálogo de
textos del país.

**Casos que cubre su prueba:**

- Dado una lista pública sin avisos, cuando alguien la abre, entonces lee que
  todavía no hay avisos y ve el enlace «Mientras tanto, arme su CV y su
  mensaje», que lleva a las herramientas para buscar trabajo de www.
- Dado una lista pública con avisos, entonces no muestra ese enlace.
- Dado cada página de Talento, cuando se abre, entonces su pie lleva «Guías
  para buscar trabajo» hacia www y la línea de confianza, además de lo que
  pide RF-TAL-19.
- Dado los enlaces hacia www, entonces su texto y su destino salen del
  catálogo de textos, y el destino no lleva más que la marca fija de campaña.
- Dado una persona con sesión, cuando abre «Para negocios», entonces su acción
  lleva a «Publicar un aviso». (Sin sesión, lo cubre RF-TAL-44.)
- Dado la página con el enlace de vuelta, cuando la revisa la prueba de
  accesibilidad, entonces no encuentra faltas.

## RF-TAL-46 Avisos por correo

Ola: 5

**La regla.** Talento avisa por correo tres cosas y ninguna más: al equipo de
Coddvisor, que hay casos en su cola; a cada integrante que revisa postulantes en
un local, que alguien espera su respuesta; y, de la entrevista, a la persona
cuando se la proponen o se la cancelan, y a quien revisa en ese local cuando la
persona la acepta o la cancela. El correo dice que hay algo y manda a entrar. Ni
el asunto ni el texto llevan un nombre, un puesto, un negocio, un local, un día,
una hora, un motivo o una cantidad, y no llevan enlaces ni nada que cuente quién
lo abrió. Va solo a la dirección de la cuenta. Justo antes de enviar se mira
otra vez: si ya no hace falta, o si quien lo recibe ya no puede ver lo que
avisa, no sale. Los de las postulaciones se agrupan: uno por persona y negocio
hasta que pase el plazo entre dos correos. Los de la cola, uno hasta que alguien
del equipo la abra o pase el plazo; un reporte grave no espera, una vez por
caso. Si la persona retira su postulación, bloquea al negocio o pide el olvido,
al negocio no le sale ningún correo en ninguno de los tres casos, para que no
deduzca cuál fue. Los de postulaciones salen dentro de las horas del día, en el
huso del local; los de la entrevista, a cualquier hora, y los de quien busca
trabajo, con un tope en 24 horas y otro más bajo por negocio. Cada persona apaga
cada clase en «Mi cuenta» o con la baja de un toque, sin entrar, y vale desde
ese momento. A una dirección que no existe, o cuyo dueño marcó el correo como no
deseado, no se le escribe más, y «Mi cuenta» se lo dice. El otro lado nunca sabe
si a alguien le llegan los correos. Repetir un pedido o un trabajo no manda dos
correos. Lo que la persona hizo nunca espera al correo ni falla por él: si el
proveedor no responde, se reintenta hasta un plazo y después se da por no
enviado. Restaurar una copia no manda correos viejos ni vuelve a prender lo que
alguien apagó después de ella. Sin proveedor configurado no sale ni se junta
nada. Antes del primer correo, el proveedor está en la lista de quién recibe
datos (RNF-PRI-03), en el inventario (RNF-PRI-06) y en el aviso de privacidad
(RF-TAL-34). (Escrito el 22-dic-2026 con R37, a aprobar.)

**De fábrica.** Propuesto, a aprobar con R37. Con fecha, en la política de
empleo: las horas entre dos correos agrupados (24), las horas del día en que
salen los de postulaciones (de 8:00 a 20:00), los correos de entrevista a quien
busca trabajo en 24 horas (5) y los que de ellos puede causar un mismo negocio
(3), las horas de reintentos (20, siempre menos de lo que el proveedor recuerda
un correo repetido) y los días que se guarda lo anotado de cada envío (30). Los
del equipo salen de 8:00 a 20:00 en un huso que también es un dato, salvo un
reporte grave (gravedad 2 o más), que sale a cualquier hora y a lo sumo uno por
hora. Los del equipo y los del negocio vienen prendidos; los de quien
busca trabajo, apagados hasta que los pida. Los textos, en el catálogo del país.

**Casos que cubre su prueba:**

- Dado un caso que entra a la cola, entonces recibe un correo cada persona del
  equipo que hoy puede ver la cola, y nadie más.
- Dado tres casos más antes de que alguien abra la cola y dentro del plazo,
  entonces no sale otro.
- Dado un reporte de posible trata de noche, con otro igual de grave ya avisado
  y sin atender, entonces sale su correo sin esperar a la mañana; otro reporte
  del mismo caso no manda otro.
- Dado una postulación nueva, entonces recibe un correo quien revisa postulantes
  en el local del aviso; no lo reciben quien revisa en otro local, quien solo
  publica ni quien está suspendido.
- Dado nueve postulaciones más dentro del plazo, entonces no sale otro correo;
  pasado el plazo sale uno, solo si queda por responder alguna que llegó
  después del último.
- Dado una postulación que llega fuera de las horas del día del local, entonces
  el correo sale al empezar esas horas en el huso del local, no en el del
  servidor.
- Dado una entrevista propuesta de noche, entonces el correo de la persona no
  espera a la mañana.
- Dado una entrevista propuesta y cancelada antes de que salga el correo,
  entonces no sale ninguno; cancelada después, sale otro.
- Dado una entrevista que la persona acepta o cancela, entonces recibe un correo
  quien revisa en ese local.
- Dado una entrevista que cancela Coddvisor al retirar el aviso, o el negocio al
  responderle a la persona, entonces recibe un correo la persona.
- Dado una persona con una entrevista aceptada que retira su postulación,
  bloquea al negocio o pide el olvido, entonces en los tres casos el negocio no
  recibe ningún correo.
- Dado un negocio que propone y cancela hasta su tope, cuando otro negocio le
  propone una entrevista a la misma persona, entonces ese correo sí sale.
- Dado una persona que ya recibió los correos de entrevista de su tope, cuando
  le proponen otra, entonces no sale el correo y la entrevista queda igual.
- Dado una postulación que el negocio ya respondió, que la persona retiró, de
  una persona que bloqueó al negocio, o de un aviso que se cerró, venció o fue
  retirado y ya no espera respuesta, entonces el correo que estaba por salir no
  sale.
- Dado un integrante que postuló a un aviso de su negocio, entonces no recibe un
  correo por su propia postulación.
- Dado nombres, puestos, negocios, locales, fechas y motivos puestos a
  propósito, entonces ninguno aparece en el asunto ni en el texto de ningún
  correo, y ningún correo lleva enlaces, imágenes de fuera ni píxeles.
- Dado una persona que busca trabajo y no pidió los correos, entonces no recibe
  ninguno.
- Dado una persona que apaga una clase con un correo por salir, entonces no
  sale, y las otras clases siguen.
- Dado la baja de un toque, entonces apaga sin entrar; y un programa que solo
  abre su dirección no apaga nada.
- Dado un rebote definitivo o una queja, entonces no se le escribe más a esa
  dirección, «Mi cuenta» lo dice y el otro lado no lo ve en ninguna parte; dado
  un rebote pasajero, se le sigue escribiendo.
- Dado un aviso de rebote sin la firma del proveedor, entonces no cambia nada.
- Dado el mismo pedido con el mismo número de operación, o dos trabajos a la
  vez, entonces sale un solo correo.
- Dado un proveedor que no responde, cuando la persona postula, entonces la
  postulación queda y el correo espera; al volver sale a lo sumo uno por
  persona, clase y negocio, y pasado el plazo se da por no enviado.
- Dado que no hay proveedor configurado, entonces todo funciona igual, y al
  configurarlo no sale ningún aviso de antes.
- Dado una copia restaurada con correos por salir, entonces no sale ninguno, y
  quien se dio de baja o rebotó después de esa copia sigue sin recibir.
- Dado una persona olvidada con un correo por salir, entonces no sale, y no
  queda nada suyo de estos avisos.

(RF-TAL-44 y RF-TAL-45 los usa R38, todavía sin unir.)

## RF-TAL-47 Escribirle a Coddvisor

Ola: 5

**La regla.** Quien entró a Talento, busque trabajo o tenga un negocio, le
escribe a Coddvisor desde «Mi cuenta»: elige sobre qué, de una lista cerrada, y
escribe su mensaje. El mensaje llega a la cola del equipo (RF-TAL-25), a quien
revisa y a quien administra. Quien lo atiende lee el mensaje, el nombre y el
correo de la cuenta y, si tiene uno, el nombre de su negocio; le responde desde
el correo de Coddvisor para esto y, después de confirmarlo, lo marca como
respondido, que no se deshace. Talento no manda la respuesta ni la guarda: la
copia que queda en ese correo se borra a los mismos días que el mensaje, por una
regla de ese buzón que cuida quien lo administra, y Privacidad lo dice. Abrir un mensaje y marcarlo quedan anotados, como toda lectura del
equipo que nombra a una persona. Abrirlo pide siempre el segundo paso, aunque la
cola se abra sin él (RF-TAL-06): la lista dice solo el asunto y cuándo llegó.
(Cambio del 23-dic-2026, R50, aprobado por FA.) Un mensaje no es un reporte (RF-TAL-17) ni un
reclamo formal: la tarjeta lleva al libro de reclamaciones, y un mensaje sobre un
aviso sospechoso no lo retira ni lo pausa. Enviarlo dos veces con el mismo
número de operación guarda uno solo. Ningún negocio ve que alguien escribió.

El texto y quién lo escribió se vacían cuando pasa el plazo desde que se
respondió o, si nadie lo respondió, desde que llegó (RF-TAL-20), y en el momento si la persona pide que la olviden
(RF-TAL-16): entonces el caso se cierra, aunque nadie lo haya respondido, y no
vuelve al restaurar una copia.

**De fábrica.** Los asuntos: una consulta, algo no funciona, una sugerencia, un
aviso o un negocio sospechoso, y cerrar mi negocio en Talento. Son un catálogo.
Hay uno más, pedir otro plan, que no sale en esa lista: se ofrece solo en Planes
(RF-TAL-62). (Cambio del 30-dic-2026, R55.)
Con fecha y por país, en la política de empleo: el largo del mensaje (de 5 a
1000 letras), los mensajes por cuenta al día (5, con el día del calendario del
país, como en RF-TAL-17), los días que se guarda uno respondido (180) y los de
uno que nadie respondió (365), pendientes de confirmar con el abogado.

**Casos que cubre su prueba:**

- Dado alguien que entró, cuando elige un asunto, escribe y envía, entonces la
  tarjeta dice que se recibió y a qué correo se le responde, y el mensaje
  aparece en la cola del equipo.
- Dado alguien que no entró, cuando pide enviar uno, entonces se rechaza.
- Dado un mensaje vacío, de menos letras que el mínimo o de más que el máximo,
  entonces no se envía y se dice qué falta, también si lo pide sin la pantalla.
- Dado un asunto que no es de la lista, entonces se rechaza.
- Dado que se corta la red al enviar, entonces lo escrito sigue ahí, y volver a
  enviarlo guarda uno solo.
- Dada una cuenta que llegó a su tope del día, entonces responde 429 y dice
  desde cuándo puede volver a escribir.
- Dado una persona del equipo con el rol de solo cifras, entonces no recibe los
  mensajes ni pidiéndolos al servidor.
- Dado quien revisa, que entró con Google hace menos de 12 horas y no dio el segundo
  paso, mientras la cola se abra así (RF-TAL-06), entonces ve en la lista el asunto y
  cuándo llegó, y no puede abrir el mensaje ni marcarlo, tampoco pidiéndolo al
  servidor, y no queda anotada ninguna lectura; sin esa entrada, tampoco ve la lista.
  (R50.)
- Dado quien revisa, cuando abre un mensaje, entonces queda anotada su lectura.
- Dadas dos personas del equipo que marcan el mismo mensaje a la vez, entonces
  vale la primera y la otra ve que ya se respondió.
- Dado un mensaje respondido hace más que el plazo, cuando corre el trabajo,
  entonces quedan vacíos el texto y quién lo escribió, y uno reciente no cambia.
- Dado un mensaje que nadie respondió y llegó hace más que su plazo, entonces
  queda vacío y sale de la cola.
- Dado quien toca «Marcar como respondido», entonces se le pregunta antes, y sin
  confirmar el mensaje sigue en la cola.
- Dado una persona que escribió y pide que la olviden, entonces su mensaje queda
  vacío y sale de la cola, y sigue así al restaurar una copia anterior.
- Dado un mensaje con código dentro, cuando el equipo lo abre, entonces se ve
  como texto y no corre nada.
- Dado un negocio, entonces nada de lo que lee dice que alguien escribió sobre
  él.

(Escrito el 23-dic-2026 con R39, según la maqueta de «Mi cuenta».)

## RF-TAL-48 El aviso se arma al elegir el puesto

Ola: 5

**La regla.** Al preparar un aviso, el negocio busca el puesto escribiendo o lo
elige entre los frecuentes. Elegirlo llena el nombre del puesto, su oficio y sus
tareas, y todo se puede cambiar. Un puesto que no está en la lista se escribe a
mano y se publica igual. Elegir otro puesto no borra lo que el negocio escribió:
cambia solo lo que él no tocó y le ofrece las tareas nuevas. La lista no trae
ningún criterio que discrimine (Ley 26772): ni sexo, ni edad, ni apariencia, y
sus tareas no piden plata a quien postula. (Escrito el 23-dic-2026 con R40; lo
aprobó FA.)

**De fábrica.** Los puestos, sus otros nombres, su oficio, sus tareas y cuáles
son los frecuentes son datos de cada país, que cambia Coddvisor con una
solicitud. Los frecuentes del Perú son una propuesta de Coddvisor hasta que se
cuenten de los avisos publicados.

**Casos que cubre su prueba:**

- Dado quien escribe «caj», entonces ve «Cajero» entre los puestos; con tildes,
  sin tildes o en mayúsculas ve lo mismo.
- Dado un puesto con otro nombre en la lista, cuando se escribe ese otro nombre,
  entonces también sale.
- Dado un aviso vacío, cuando elige un puesto, entonces se llenan su nombre, su
  oficio y sus tareas, y puede cambiar cada uno.
- Dado quien usa solo el teclado o un lector de pantalla, entonces puede buscar,
  recorrer los puestos y elegir uno.
- Dado un puesto que no está en la lista, cuando lo escribe, elige su oficio y
  publica, entonces se publica.
- Dado un puesto elegido sin cambiar sus tareas, cuando elige otro, entonces las
  tareas pasan a ser las del nuevo.
- Dado unas tareas que el negocio cambió, cuando elige otro puesto, entonces
  siguen como las dejó y puede tocar «Usar las tareas de» ese puesto.
- Dado un aviso guardado, cuando se abre para cambiarlo, entonces nada de lo
  guardado cambia solo.
- Dado un negocio de un país sin lista de puestos, entonces escribe el puesto a
  mano, sin buscador ni error.
- Dado que la lista no se pudo bajar, entonces escribe el puesto a mano y puede
  publicar.
- Dado cada puesto de la lista, entonces su oficio existe en el catálogo de
  Talento, tiene al menos una tarea y cabe en lo que admite un aviso.
- Dado quien busca trabajo, entonces no descarga la lista de puestos.

## RF-TAL-49 Postulantes por etapa

Ola: 5

**La regla.** El negocio ve a quienes postularon a un aviso agrupados por lo que
ya les respondió: Nuevos, Me interesan, Entrevista, Contratados, Para la próxima,
Esta vez no y, si hay alguna, Cerradas. (Cambio del 29-dic-2026, R54: antes no
había Contratados.) Está en Entrevista quien tiene una propuesta,
aceptada o realizada, según la última; si se cancela, vuelve a Me interesan.
Cerradas son las que esperaban cuando el aviso terminó (RF-TAL-23).

Cada etapa dice cuántas postulaciones tiene en total, con la misma regla que la
lista: lo que no se ve en ella no se cuenta. Contar no es leer: no gasta lecturas
ni anota vistas. Dentro de una etapa, la más reciente va primero (RF-TAL-21).

Una postulación que el negocio ya abrió se responde también desde la lista, con
un botón para cada toque que le queda y las mismas reglas que en su ficha
(RF-TAL-12), sin gastar otra lectura, si todavía le queda una respuesta posible.
Una que nadie abrió no se responde.

Quien revisa postulantes llega desde el menú: abre el aviso con más personas
esperando su primera respuesta o, si nadie espera, el publicado más
recientemente, entre los de los locales donde revisa. Si empatan, un aviso que
hoy no está publicado, pausado ni cerrado va después: el equipo pudo retirarlo, y
ahí no hay a quién ver. (Cambio del 24-dic-2026, revisión adversaria de R41.)

**De fábrica.** Nada: las etapas son las del catálogo de situaciones y son
iguales para todo negocio.

**Casos que cubre su prueba:**

- Dado un aviso con postulaciones en cada situación, cuando el negocio pide las
  etapas, entonces cada una dice su cantidad, y juntas suman las de la lista.
- Dado un aviso con más postulaciones que las que entrega una página, entonces la
  cantidad de cada etapa las cuenta todas, y cada etapa se sigue leyendo sin
  repetir ni saltar ninguna.
- Dado que el negocio cuenta o recorre las etapas, entonces su cupo de lecturas
  no baja y no queda anotada ninguna vista.
- Dado una entrevista que se cancela, entonces la persona vuelve a Me interesan,
  aunque antes haya tenido otra realizada.
- Dado un aviso que se cerró o venció, entonces quien esperaba está en Cerradas y
  no en Nuevos, sin que corra ningún trabajo.
- Dado una postulación ya abierta, cuando el negocio la responde desde la lista
  otro día, entonces cambia de etapa y su cupo de lecturas no baja.
- Dado una postulación que nadie abrió, cuando el negocio pide responderla,
  entonces se rechaza.
- Dado dos integrantes que responden la misma a la vez desde la lista, entonces
  vale la primera, y el segundo lee que ya se respondió y ve en qué etapa quedó.
- Dado una persona que se retira o bloquea al negocio, entonces deja de contar en
  su etapa.
- Dado un integrante que revisa en un solo local, entonces no recibe las etapas
  de un aviso de otro, ni pasando su número en el pedido, y el menú no lo lleva a
  él.
- Dado un integrante que no revisa postulantes, entonces no ve «Postulantes» en
  el menú.
- Dado un aviso que retiró el equipo, aunque el negocio lo guarde otra vez,
  cuando nadie espera en ninguno, entonces el menú abre el que sigue publicado.

(Escrito el 23-dic-2026 con R41, desde la maqueta aprobada y la anterior.)

## RF-TAL-51 Mis avisos se filtra y dice cuánto queda del plan

Ola: 5

**La regla.** En Mis avisos, el negocio filtra sus avisos por abiertos, por
vencer, cerrados o todos, y cada filtro dice cuántos tiene. La cuenta es de
todos los avisos de los locales donde esa persona publica o revisa
(RF-TAL-18), también los de las páginas que no se han cargado (RF-TAL-40), y
nunca de otro local ni de otro negocio. «Abiertos» trae también lo que todavía
se puede terminar (el borrador, el que está en revisión, el pausado y el no
publicado) y «Cerrados», los cerrados y los vencidos. «Por vencer» son los
abiertos a los que les quedan pocos días, a la hora del local, y salen también
en «Abiertos». Al entrar se ven los abiertos; si no hay ninguno, todos. La pantalla dice además cuántas
publicaciones del mes usó el negocio y cuántas trae su plan, con la misma
cuenta que deja publicar o no (RF-TAL-05), y, si las usó todas, cuándo
vuelven. Eso lo ve solo quien puede publicar en algún local. De un aviso a la
vista se puede ver cómo lo ve quien busca trabajo y copiar su enlace
(RF-TAL-31). (Escrito el 23-dic-2026, R43, aprobado por FA el 23-dic-2026.) Dice
también cuántas vistas tuvo cada aviso, como manda RF-TAL-61. (Cambio del
29-dic-2026, R54.)

**De fábrica.** Los días que cuentan como «por vencer» son cinco: un dato que
cambia un administrador del repositorio. Las publicaciones de cada plan son
las de RF-TAL-05.

**Casos que cubre su prueba:**

- Dado un negocio con un aviso abierto y tres cerrados, cuando entra a Mis
  avisos, entonces ve el abierto, y los filtros dicen 1, 0, 3 y 4.
- Dado un aviso abierto que vence mañana, entonces sale en «Por vencer» y en
  «Abiertos»; uno que ya venció sale en «Cerrados».
- Dado un borrador, uno en revisión, uno pausado y uno no publicado, entonces
  los cuatro salen en «Abiertos», cada uno con su estado, y ninguno en «Por
  vencer».
- Dado un negocio sin avisos abiertos y con cerrados, cuando entra, entonces
  los ve todos.
- Dado un negocio con más avisos que una página, entonces cada filtro cuenta
  todos y «Ver más» trae solo los de ese filtro, sin repetir ni saltar.
- Dado un encargado de un local, entonces los avisos de otro local no se
  muestran ni se cuentan, ni pasando su número en el pedido.
- Dado un negocio que usó dos de sus tres publicaciones del mes, entonces la
  pantalla dice 2 de 3, y después de publicar otra dice 3 de 3 y cuándo
  vuelven.
- Dado un integrante que solo revisa postulantes, entonces no recibe el uso del
  plan.
- Dado el primer día de un mes nuevo, a la hora del negocio, entonces dice que
  no usó ninguna.
- Dado un aviso abierto, cuando se copia su enlace y se abre sin cuenta,
  entonces se ve ese aviso.

## RF-TAL-52 Sumar y quitar al equipo desde el panel

Ola: 5

**La regla.** Quien administra el equipo de Coddvisor en Talento invita a una
persona por su correo, con su nombre y uno de los roles de RF-TAL-25. A la
persona le llega un correo, y quien invita ve además el enlace una vez, para
mandarlo por otro medio. La invitación vale por un plazo y una sola vez, y solo
la acepta quien entra con la cuenta de ese correo: el enlace solo no alcanza, y
a quien lo abre con otra no se le dice cuál se invitó. Mientras vale, permite
crear la cuenta de ese correo, también con Talento abierto solo a invitados. Se acepta
entrando con Google, no con un código al correo (RF-TAL-55; cambio del 23-dic-2026,
R47). Para aceptar, la persona prepara su propia app de códigos o escribe su código,
si ya la tiene. Un correo tiene una sola invitación pendiente. Quien administra
puede enviarla otra vez, con un enlace nuevo que anula el anterior, o
cancelarla; cambiar el nombre que se muestra y el rol de una persona, y quitarle
o devolverle el acceso. Invitar, dar un rol y devolver el acceso piden un código
nuevo de la app; quitar y cancelar, no. Lo que se quita deja de valer en el
pedido siguiente. Quitar el acceso no toca la cuenta de la persona ni lo que
tenga en Talento por su lado, y no borra nada. Nadie se cambia el rol ni se
quita a sí mismo, y el piso fijo de RF-TAL-06 no se mueve desde aquí. Hay un
tope de invitaciones por día. Si el correo no sale, la invitación queda hecha y
la pantalla lo dice. Cada invitación y cada cambio quedan anotados con quién, a
quién, qué y cuándo. Antes del primer correo, el servicio que lo manda está en
la lista de quién recibe datos (RNF-PRI-03) y en el inventario (RNF-PRI-06).
Aceptar no abre el panel hasta que otra persona que administra confirme la app
(RF-NEG-15), y nadie puede invitar, cambiar un rol ni devolver un acceso
mientras esa confirmación no exista. A quien se le devuelve el acceso se le
confirma la app otra vez; a quien se le cambia el rol, no. Al restaurar una
copia, las invitaciones pendientes se cancelan. El correo y el nombre de quien
no aceptó se vacían al vencer o cancelar su invitación. (Escrito el 23-dic-2026
con R44, aprobado por FA ese día.) Mientras revisar se abra sin el segundo paso
(RF-TAL-06), lo que se abre así se ve al aceptar, y la confirmación de la app hace
falta para lo demás. (Cambio del 23-dic-2026, R50, aprobado por FA.)

**De fábrica.** La invitación vale 7 días y el tope es de 10 por día, contando
las que se envían otra vez. Las personas y las invitaciones se ven de 10 en 10,
y el historial de 20 en 20. Lo anotado guarda el quién por 2 años, como en
RF-TAL-25. Un rol se ofrece solo si tiene una pantalla que ver. Los números son
datos, y los textos están en el catálogo.

**Casos que cubre su prueba:**

- Dado quien administra el equipo, cuando invita a una persona con un rol,
  entonces sale un correo para ella y se ve el enlace una vez.
- Dado una persona invitada que entró con la cuenta de ese correo, preparó su app
  y aceptó, cuando otra persona que administra confirma su app, entonces ve lo
  que su rol deja, y nada más; antes de eso ve solo lo que se abre sin el segundo paso
  (RF-TAL-06, R50).
- Dado que la confirmación de la app no existe todavía, cuando alguien invita,
  cambia un rol o devuelve un acceso, también sin la pantalla, entonces se
  rechaza.
- Dado una invitación que venció o se canceló, entonces ya no guarda el correo
  ni el nombre de la persona.
- Dado alguien que abre el enlace con otra cuenta, entonces no entra y no lee
  qué correo se invitó.
- Dado una invitación vencida, cancelada o ya usada, cuando se abre, entonces no
  da acceso y dice qué hacer.
- Dado un correo con una invitación pendiente, cuando se invita otra vez,
  entonces no nace otra y se ofrece enviarla de nuevo.
- Dado una invitación enviada otra vez, cuando se abre el enlace anterior,
  entonces no da acceso.
- Dado quien administra, cuando corrige un nombre, también el suyo, entonces se
  muestra el nuevo y el anterior queda en el historial.
- Dado un código que falta o que ya se usó, cuando se invita, se da un rol o se
  devuelve un acceso, entonces no se hace.
- Dado una persona del equipo con el panel abierto, cuando le quitan el acceso,
  entonces su pedido siguiente no recibe nada, y su cuenta sigue como estaba.
- Dado una persona a la que se le quitó el acceso, cuando se lo devuelven,
  entonces conserva el rol que tenía, sin otra invitación, y entra cuando otra
  persona confirma su app.
- Dado una persona invitada sin cuenta en Talento, cuando entra con el Google de
  ese correo, entonces su cuenta nace; con la invitación vencida o cancelada, no.
- Dado una invitación pendiente en una copia, cuando se restaura, entonces queda
  cancelada y su enlace ya no sirve.
- Dado quien administra, cuando intenta cambiarse el rol, quitarse o mover a
  alguien del piso fijo, entonces la base lo impide, aunque el programa lo
  intente.
- Dado quien revisa o solo ve cifras, cuando invita, entonces se rechaza; cuando
  pide la lista del equipo, también, salvo que su rol tenga el permiso de verla
  (RF-TAL-57).
- Dado el tope del día cumplido, cuando se invita a otra persona, entonces se
  rechaza y dice desde cuándo se puede.
- Dado que el servicio de correo no responde, cuando se invita, entonces la
  invitación queda hecha y la pantalla dice que el correo no salió.
- Dado una invitación que se acepta y se cancela a la vez, entonces vale una de
  las dos, entera.
- Dado el mismo pedido enviado dos veces, entonces queda una sola invitación.
- Dado una invitación, un cambio de rol o un acceso quitado o devuelto, entonces
  queda anotado con quién, a quién, qué y cuándo; pasado el plazo, la anotación
  sigue, sin nombres.

## RF-TAL-53 El perfil se arma a toques

Ola: 5

**La regla.** Quien busca trabajo arma su perfil eligiendo de listas: los
oficios que busca, sus estudios, sus años de experiencia, dónde trabajó antes
(qué hizo, en qué tipo de negocio y cuánto tiempo, nunca el nombre del
negocio), cuándo puede, qué jornada busca, a qué distritos puede ir y lo que
sabe hacer. Lo que sabe hacer sale de la lista de requisitos de los avisos
(RF-TAL-30), según los oficios que busca, sin lo que solo se enseña en el local
ni lo que la lista marca como que no va en un perfil. El distrito donde vive y
los distritos a los que puede ir se eligen de la lista oficial del país
(RF-TAL-32); si no se pudo bajar, el suyo se escribe.
Un solo cuadro de texto, corto, queda para lo que no entra en las listas.
Todo eso es opcional: postular pide lo mismo que siempre (RF-TAL-08). La
pantalla muestra cómo la verá el negocio mientras elige, y es lo mismo que el
negocio recibe en la copia (RF-TAL-10): nunca el correo, el celular ni la fecha
de nacimiento, y lo que no llenó no se menciona. La copia lleva solo lo que dice
la versión del consentimiento que la persona aceptó, y ese texto nombra el
carné de sanidad y la licencia de conducir, que viajan con lo que sabe hacer. «Puedo empezar ya» se apaga solo cuando pasa su plazo. El avance
del perfil lo ve solo la persona: no llega al negocio ni cambia nada para ella.
Nada de esto se compara con lo que pide el aviso, ni ordena, filtra, puntúa o
esconde a nadie (RF-TAL-21). (Escrito el 23-dic-2026 con R45; lo
aprobó FA. Cambio del 29-dic-2026, decidido por FA: el texto que se acepta nombra
esos documentos, y con «Sin experiencia» no viaja lo que la persona escribió antes
de sus trabajos.)

**De fábrica.** Las listas son datos de cada país, que cambia Coddvisor con una
solicitud: estudios, experiencia, tiempos, tipos de negocio, horarios y
jornadas. Los estudios, los tiempos y los horarios son los mismos del CV a
toques (RF-TAL-29). Con fecha, en la política de Talento: cuántos oficios se
buscan (5), cuántos trabajos anteriores (3), cuántos distritos (5) y los días
que dura «Puedo empezar ya» (14).

**Casos que cubre su prueba:**

- Dado un perfil con solo el nombre, la fecha de nacimiento, el distrito y el
  celular, cuando la persona postula, entonces la postulación sale.
- Dado una persona que elige de cada lista y guarda, cuando vuelve a entrar,
  entonces todo sigue como lo dejó.
- Dado ese perfil, cuando postula, entonces el negocio lee en la copia lo mismo
  que ella vio en «Así le ven los negocios», y la copia no lleva su correo, su
  celular ni su fecha de nacimiento.
- Dado una postulación enviada, cuando la persona cambia su perfil, entonces la
  copia no cambia.
- Dado una postulación de antes de este cambio, entonces el negocio la lee como
  se envió, sin espacios vacíos por lo nuevo.
- Dado una persona que aceptó el texto anterior, cuando postula otra vez,
  entonces acepta la versión nueva, y sus postulaciones de antes conservan la
  suya.
- Dado más oficios, trabajos anteriores o distritos que su tope, cuando se
  guarda, entonces la pantalla dice cuál es el máximo, y la base lo rechaza
  aunque llegue sin pasar por la pantalla.
- Dado una persona que ya tenía 7 oficios cuando el tope pasó a 5, entonces guarda
  un cambio en su celular sin quitar ninguno, puede quitar oficios y no puede sumar
  otro hasta tener menos de 5.
- Dado un valor que no está en su lista, cuando se guarda, entonces se rechaza.
  Dado uno que Coddvisor retiró después, entonces quien ya lo tenía lo sigue
  viendo y puede guardar lo demás, y nadie más lo puede marcar.
- Dado una persona que cambia los oficios que busca, entonces lo que sabe hacer
  ofrece lo de sus oficios nuevos, y lo que ya había marcado no se pierde sin que
  ella lo quite.
- Dado «Puedo empezar ya» marcado hace más de su plazo, entonces su perfil ya no
  lo dice, y una postulación nueva tampoco.
- Dado un distrito escrito a mano antes de este cambio, entonces la persona puede
  postular con él, y la pantalla le pide elegirlo de la lista.
- Dado que la lista de distritos no se pudo bajar, entonces la persona escribe el
  suyo y guarda todo lo demás.
- Dado una persona que marca «Sin experiencia», entonces su perfil puede quedar
  completo sin trabajos anteriores, y si tenía alguno, no viaja en la copia.
  Tampoco viaja lo que escribió antes sobre sus trabajos: lo sigue viendo en su
  pantalla hasta que lo quite, y vuelve a viajar si cambia su respuesta.
- Dado lo que una persona escribió en «Dónde trabajó antes» antes de este cambio,
  entonces lo ve y viaja en su copia, y cuando lo quita deja de viajar.
- Dado una página abierta desde antes de este cambio, cuando guarda, entonces nada
  de lo nuevo se borra; y cuando postula con el texto anterior, se le pide aceptar
  el nuevo.
- Dado una postulación con «Puedo empezar ya», cuando el negocio la lee semanas
  después, entonces lee que podía empezar ya cuando postuló.
- Dado un perfil al que le falta algo para postular, entonces el avance lo dice
  antes que lo opcional.
- Dado un aviso con tres postulaciones, una con el perfil completo y dos con lo
  mínimo, cuando el negocio pide la lista, entonces ve las tres de la más
  reciente a la más antigua, sin marcas ni avance.
- Dado una persona olvidada, entonces no queda nada de lo que eligió, ni en su
  perfil ni en sus copias.

## RF-TAL-54 Mi negocio: la ficha que ve quien busca trabajo

Ola: 5

**La regla.** Cada negocio tiene una ficha: su nombre, a qué se dedica, desde
qué año trabaja, cuántas personas trabajan ahí (en rangos) y una frase que
cuenta cómo es. Solo el nombre es obligatorio. En «Mi negocio», quien
administra todo el negocio la llena y la corrige, y ve al lado, mientras
escribe, lo mismo que verá quien busca trabajo. Los demás integrantes la ven
sin cambiarla. (Cambio del 30-dic-2026, R58: junto a la ficha sale cómo responde el
negocio, RF-TAL-65, que nadie escribe.) La misma pantalla dice su RUC, si está activo y habido, y sus
locales. El RUC de una persona lleva su DNI: lo ve solo quien administra todo el
negocio. (Cambio del 30-dic-2026, R46: si tiene un aviso a la vista, la pantalla
muestra también el último, igual que sale en la lista.) La página de cada aviso
muestra la ficha; la lista de avisos sigue sin
decir qué negocio está detrás (RF-TAL-07). Lo que el negocio no llenó no se
muestra ni se nota que falta.

Lo que se elige de una lista (a qué se dedica y cuántas personas) y el año no
esperan a nadie: pasan a todos sus avisos a la vista o pausados, sin gastar una
publicación, y el público los ve en un par de minutos. Lo que se escribe a mano
y ve el público, el nombre y la frase, espera al equipo de Coddvisor si el
equipo ya aprobó un primer aviso de ese negocio, aunque hoy esté cerrado o
retirado: mientras tanto se ve lo anterior, y la pantalla lo dice. Quitar la
frase, o volver a escribir lo que ya se ve, no espera: no hay nada que leer, y
cancela lo que estaba en espera. El nombre en espera no se usa en ninguna otra
parte: la invitación, la lista de negocios y el equipo leen el vigente. El equipo lee lo de antes y lo nuevo, junto al
RUC y la razón social, y lo aprueba o no, con un motivo de una lista cerrada que
el negocio lee. Aprueba solo lo que leyó: si cambió mientras tanto, lo vuelve a
leer. Un negocio tiene un solo cambio en espera: guardar otro reemplaza al
anterior, y puede cancelarlo. Antes de su primer aviso aprobado no hay espera
aparte, porque el equipo lee el nombre y la frase con ese aviso (RF-TAL-06). El
caso de un reporte (RF-TAL-17) también muestra la frase.

Si el RUC es de una persona, el público sigue sin ver su nombre (RF-TAL-04) y
tampoco una frase: Talento no se la pide. Sí ve a qué se dedica, desde qué año
y cuántas personas trabajan. El texto de un cambio cancelado se vacía al
momento, y el de uno resuelto, a su plazo (RF-TAL-20). (Escrito el 23-dic-2026, R46, aprobado por FA el
23-dic-2026.)

**De fábrica.** Son datos que cambia un administrador del repositorio: la lista
de a qué se dedica un negocio, la de cuántas personas trabajan, los motivos del
equipo, el largo de la frase (160 letras) y los días que se guarda el texto de
un cambio resuelto (180, como los mensajes a Coddvisor; lo confirma el abogado
antes de abrir).

**Casos que cubre su prueba:**

- Dado un negocio con RUC de empresa que llenó toda su ficha, cuando alguien sin
  cuenta abre uno de sus avisos, entonces ve su nombre, a qué se dedica, desde
  qué año, cuántas personas y la frase.
- Dado un negocio que no llenó su ficha, entonces su aviso se ve como hoy, sin
  espacios vacíos ni «sin datos».
- Dado un negocio con un aviso a la vista, cuando quien publica o revisa en ese
  local abre «Mi negocio», entonces ve ese aviso igual que en la lista, sin el nombre
  del negocio; si ve varios, el último publicado. Un vendedor no ve el bloque. Los borradores, los pausados, los vencidos
  y los cerrados no salen ahí, y sin ninguno a la vista el bloque no está.
- Dado un negocio con RUC de persona natural y su ficha llena, entonces lo
  público dice a qué se dedica, desde qué año y cuántas personas, y ninguna
  respuesta trae su nombre ni una frase. «Mi negocio» no le pide la frase.
- Dado quien administra el negocio, cuando cambia a qué se dedica, el año o
  cuántas personas, entonces sus avisos a la vista y los pausados lo llevan, sin gastar una
  publicación ni cambiar su vencimiento ni su versión, y los cerrados no se
  tocan.
- Dado un negocio con su primer aviso aprobado, también si hoy está cerrado o
  retirado por un reporte, cuando cambia su nombre o su frase,
  entonces lo público sigue mostrando lo anterior, el cambio entra a la cola del
  equipo y «Mi negocio» dice que está en espera.
- Dado ese cambio, cuando el equipo lo aprueba, entonces todos sus avisos a la
  vista muestran lo nuevo; si no lo aprueba, muestran lo anterior y el negocio
  lee el motivo.
- Dado un cambio en espera, cuando el negocio guarda otro, entonces queda uno
  solo en la cola, el último; cuando lo cancela, no queda ninguno.
- Dado una persona del equipo que abrió un cambio, cuando el negocio lo
  reemplaza y ella toca aprobar, entonces no se aprueba nada y lee que cambió.
- Dado un negocio sin ningún aviso aprobado, cuando cambia su nombre o su frase,
  entonces no nace otro caso en la cola, y el de su primer aviso muestra lo
  último; si cambió después de abrirlo, aprobar se niega hasta volver a leerlo.
- Dado un cambio de solo mayúsculas, tildes o espacios entre palabras en el
  nombre, entonces también espera al equipo; los espacios de los bordes se
  quitan solos y no cuentan como cambio.
- Dado un cambio en espera, cuando el negocio quita la frase o vuelve a escribir
  lo que ya se ve, entonces vale al momento y no queda nada en la cola.
- Dado un nombre en espera, entonces la invitación a su equipo, la lista de
  negocios y los demás casos del equipo dicen el nombre vigente.
- Dado quien postula después de que se aprobó un nombre nuevo, entonces su
  postulación dice el nombre nuevo; quien postuló antes sigue leyendo el de ese
  día (RF-TAL-09).
- Dado un cambio que trae a la vez un dato de lista y una frase nueva, entonces
  el dato de lista se ve al momento y la frase espera.
- Dado un encargado o un vendedor, cuando abre «Mi negocio», entonces ve la
  ficha sin poder cambiarla, y si intenta guardar, se rechaza.
- Dado dos personas que corrigen la ficha a la vez, entonces la segunda no pisa
  a la primera, lee que cambió y no pierde lo que escribió.
- Dado el mismo pedido repetido, entonces no quedan dos cambios ni dos casos.
- Dado un encargado o un vendedor de un negocio con RUC de persona, entonces
  ninguna respuesta de Talento le trae ese número.
- Dado un año que todavía no llega, un nombre vacío o de más de 120 letras, una opción que no está en la lista o una
  frase más larga que el tope, entonces no se guarda y el error sale junto a su
  campo.
- Dado una frase con un enlace, un correo o un número de teléfono, entonces no
  se guarda y dice por qué.
- Dado un integrante dado de baja con la sesión abierta, cuando pide la ficha,
  entonces responde 404; y cancelar el cambio de otro negocio, también.
- Dado una persona del equipo sin el rol de revisar, o sin el segundo paso ni una
  entrada con Google de hace menos de 12 horas (RF-TAL-06, R50),
  entonces no ve ni resuelve el cambio; con ellos, su lectura queda anotada.
- Dado la única persona de un negocio que pide borrar su dirección (RF-TAL-16),
  entonces su frase queda vacía, también en sus avisos, y el cambio en espera,
  cancelado y vacío.
- Dado un cambio resuelto hace más días que su plazo, entonces su texto queda
  vacío y la decisión sigue anotada, con quién y cuándo.

## RF-TAL-55 Entrar con el correo y un código

Ola: 5

**La regla.** Quien no usa Google, o abrió Talento dentro de otra aplicación,
entra escribiendo su correo y el código que le llega ahí. No hay contraseña. El
código sirve una sola vez y en el navegador que lo pidió, y pedir otro ahí anula el
anterior.
Acertarlo prueba que ese correo es suyo: con el correo de una cuenta que ya
existe se entra a esa cuenta, y quien empezó con el correo entra a la misma si
después usa Google con él y Google asegura de quién es ese correo; si no lo asegura,
se le pide el código. Acertar un código manda sobre un Google que no asegura ese
correo: se suelta de la cuenta y se cierran las sesiones que abrió. (Cambio del
29-dic-2026, decisión de FA: antes seguía entrando.) Si no hay una, nace, con las mismas condiciones que con
Google (RF-TAL-01 y RF-TAL-33), cuando la persona dice cómo se llama, que se le
pregunta esa única vez. La invitación a un equipo (RF-TAL-18) se acepta igual con
el correo invitado.
La pantalla responde igual para cualquier correo: nunca dice si tiene cuenta o
invitación antes de acertar el código. Una cuenta suspendida no entra, y se le dice. El correo lleva el código y qué hacer si
no se pidió, sin nombres, sin enlaces y sin contar quién lo abrió, y el asunto no
lleva el código. Entrar así no abre el panel del equipo (RF-TAL-06). (Escrito el
23-dic-2026 con R47; lo aprobó FA.)

**De fábrica.** Datos de Coddvisor, con los números que ya fijó RF-NEG-02: el
código tiene 6 números, vale 10 minutos y deja 5 intentos; se puede pedir otro
pasado 1 minuto; salen como mucho 5 por hora y 10 por día para un correo; y se
vacía a los 30 días. El tope por conexión es propio de Talento, 100 por hora y 500
por día, porque muchos celulares pueden compartir una dirección de internet.

**Casos que cubre su prueba:**

- Dado un correo sin cuenta y Talento abierto, cuando la persona acierta el
  código y dice su nombre, entonces nace solo su cuenta, con ese nombre y sin
  ningún negocio, y queda adentro. Si no llega a decirlo, no nace nada.
- Dado quien ya tiene cuenta, cuando entra con el código, entonces no se le
  pregunta el nombre.
- Dada una invitación a un equipo, cuando la persona entra con el código del correo
  invitado, entonces la acepta; con otro correo, no.
- Dado que el celular cerró la página mientras leía el correo, cuando vuelve,
  entonces sigue en el paso del código con su correo puesto.
- Dado un correo que ya tiene cuenta con Google, cuando la persona acierta el
  código, entonces entra a esa misma cuenta.
- Dada una cuenta con un Google que no asegura su correo, como uno de Hotmail,
  cuando alguien acierta un código de ese correo, entonces ese Google deja de
  entrar a la cuenta, sus sesiones se cierran, y con él se lee que pida un código.
- Dada una cuenta de Gmail, cuando la persona acierta un código, entonces su Google
  y sus sesiones siguen igual. Con el Google de una organización, vuelve a entrar
  a la misma cuenta con él.
- Dado una cuenta que nació con un código, cuando la persona entra con el Google de
  ese mismo correo y Google asegura de quién es, entonces entra a esa misma cuenta.
- Dado una cuenta que nació con un código, cuando llega un Google cuyo correo Google no
  asegura, entonces no entra ni se une, y la persona lee que pida un código.
- Dado Talento cerrado y un correo sin alta permitida, cuando pide el código,
  entonces ve la misma pantalla que cualquiera; y al acertarlo no nace la cuenta
  y lee por qué, antes de escribir su nombre.
- Dada una cuenta suspendida, cuando acierta el código, entonces no se abre la sesión
  y lee por qué.
- Dado un código usado, vencido o reemplazado por otro, entonces no abre la
  sesión, y la persona lee qué hacer.
- Dado un código con sus intentos gastados, entonces ni el correcto lo abre.
- Dado el mismo código en dos pantallas a la vez, entonces abre una sola sesión.
- Dado un correo o una conexión que llegó a su tope, cuando pide otro código,
  entonces no sale ningún correo, la persona lee cuánto esperar, y con Google se
  entra como siempre.
- Dado que el correo no puede salir, entonces la pantalla lo dice y lo que
  escribió sigue ahí.
- Dado quien venía de un aviso, cuando entra con el código, entonces vuelve a ese
  aviso a seguir postulando.
- Dado quien abre Talento dentro de otra aplicación, entonces puede entrar con su
  correo sin salir de ella.
- Dado alguien del equipo de Coddvisor, cuando entra con un código, entonces no
  ve el panel.
- Dado una persona olvidada, entonces no queda su correo en ningún código.
- Dado el correo que se envía, entonces no lleva nombres, enlaces ni imágenes que
  cuenten quién lo abrió, y el asunto no lleva el código.

## RF-TAL-56 La persona elige la hora de su entrevista

Ola: 5

**La regla.** Al proponer una entrevista (RF-TAL-14), el negocio ofrece horas de un
solo día: desde cuándo, hasta cuándo y cada cuántos minutos, o una sola hora. La
persona ve las que quedan libres y elige una: con eso la acepta. Las horas se
cuentan en el huso del local.

Cada entrevista ocupa los minutos con que se ofreció, y la última hora termina a más
tardar cuando acaba el rango. Un rango donde no cabe ninguna no se envía, y se dice.
Una hora que otra persona ya aceptó en ese local, o que se le cruza, no se ofrece a
nadie más; las de otro local del negocio van aparte. Si dos la eligen a la vez, es de
la primera, y la segunda lee que se acaba de ocupar y elige otra. Una hora que ya pasó
no se puede elegir. Una invitación con todas sus horas ocupadas no se envía.

La persona puede decir que ninguna le acomoda. La invitación termina, no cuenta en
contra de nadie, la postulación sigue en Me interesa y el negocio puede ofrecer otras
horas. Mientras no elige, no se le ofrece cancelar: esa salida es para una hora ya
elegida. Si la dirección del local dejó de estar revisada (RF-TAL-14), no ve horas:
lee por qué, y puede decir que ninguna le acomoda.

Si una hora se cruza con otra entrevista que la persona ya aceptó en otro local, se le
avisa a ella sola y puede elegirla igual. Si la invitación se queda sin horas libres,
los dos lo leen y el negocio puede ofrecer otras, sin cancelarla antes.

**De fábrica.** Con fecha y por país, datos de Coddvisor: cada cuántos minutos se
puede ofrecer (hoy, 15, 20, 30 o 60) y el valor con que abre (20). Un cambio no toca
lo ya ofrecido.

**Casos que cubre su prueba:**

- Dado un negocio que ofrece de 15:00 a 18:00 cada 20 minutos, cuando la persona
  abre la invitación, entonces ve 9 horas, de 15:00 a 17:40.
- Dada una hora de las ofrecidas, cuando la persona la elige, entonces la entrevista
  queda aceptada a esa hora y los dos la ven igual.
- Dada una hora que el negocio no ofreció, cuando alguien la pide sin pasar por la
  pantalla, entonces se rechaza.
- Dado un negocio que ofrece una sola hora, entonces la persona la acepta o dice que
  no le acomoda.
- Dada una hora que otra persona ya aceptó en ese local, entonces no se ofrece; si su
  entrevista se cancela, vuelve a ofrecerse.
- Dada una entrevista aceptada a las 15:20 por 20 minutos, cuando a otra persona de ese
  local se le ofrecen horas cada 30 minutos desde las 15:00, entonces no ve las 15:00 ni
  las 15:30, y sí las 16:00.
- Dado un rango de 15:00 a 17:50 cada 20 minutos, entonces la última hora es la de las
  17:20.
- Dada una primera entrevista en el local cuya dirección dejó de estar revisada, entonces
  la persona no ve horas, lee por qué y puede decir que ninguna le acomoda.
- Dado un negocio que ofrece solo horas ya ocupadas en ese local, entonces la invitación
  no se envía y se le dice; si alguna está libre, se envía con las que quedan.
- Dada una persona con otra entrevista aceptada en otro local que se cruza con una hora,
  cuando va a elegirla, entonces lee que ya tiene una, puede elegirla igual y ninguna puerta del
  negocio deja saberlo.
- Dada una persona con otra entrevista aceptada a esa hora en el mismo local, por otro
  aviso, entonces esa hora no se le ofrece.
- Dada una invitación que el negocio cambió mientras la persona elegía, entonces su
  elección se rechaza y ve lo que hay ahora.
- Dada una hora tomada en un local, entonces en otro local del mismo negocio se sigue
  ofreciendo.
- Dadas dos personas que eligen la misma hora a la vez, entonces queda con la
  primera, y la segunda lee que se ocupó y ve las que quedan.
- Dada una hora que ya pasó en el huso del local, cuando la persona la elige,
  entonces se rechaza y ve las que quedan.
- Dada una persona que dice que ninguna le acomoda, entonces la invitación termina,
  el negocio lo ve, puede ofrecer otras horas y ninguna cancelación se cuenta.
- Dada una invitación sin horas libres, entonces los dos lo leen y el negocio puede
  ofrecer otras.
- Dada una elección repetida con el mismo número de operación, entonces da lo mismo
  que una.
- Dada una entrevista propuesta a una hora fija antes de este cambio, entonces la
  persona la acepta como una invitación con una sola hora.

(Escrito el 23-dic-2026 con R48, desde la maqueta de `prototipos/talento/`.)

## RF-TAL-57 Cambiar qué puede cada rol desde el panel

Ola: 5

**La regla.** Quien administra el equipo de Coddvisor en Talento ve en una tabla
qué puede hacer cada rol de RF-TAL-25, y cambia desde ahí cuatro casillas: a quien
revisa, ver las cifras, ver los negocios y ver el equipo; a quien solo ve cifras, ver
el equipo. Las demás se ven fijas y la base impide moverlas. Cada rol conserva
siempre lo que le da nombre: quien revisa, revisar avisos; quien solo ve cifras,
verlas; quien administra, todo. Quien solo ve cifras nunca recibe la cola ni los
negocios. Administrar el equipo, dar acceso al sistema, decidir de quién es un RUC y
configurar son solo de quien administra. Dar un permiso pide un código nuevo de la
app; quitarlo, no. El cambio vale desde el pedido siguiente de cada persona con ese
rol. Un permiso se mueve solo si existe su pantalla. Ver el equipo muestra el nombre,
el rol y la última vez de cada persona, sin su correo, el historial ni lo que leyó.
Mientras no exista la confirmación de la app (RF-NEG-15), como en RF-TAL-52, la tabla
se ve y nadie la cambia. Cada cambio queda anotado con quién, qué rol, qué permiso y
cuándo. (Escrito el 23-dic-2026 con R49, aprobado por FA ese día.)

**De fábrica.** Cada rol puede lo mismo que antes de esta regla: solo cifras ve las
cifras; quien revisa, además, revisa avisos y ve los negocios; quien administra, todo.
Lo anotado guarda el quién por 2 años, como en RF-TAL-25. Los permisos de cada rol y
qué casillas se mueven son datos, y los textos están en el catálogo.

**Casos que cubre su prueba:**

- Dado quien administra, cuando quita un permiso a un rol, entonces una persona con
  ese rol y el panel abierto deja de recibir esa parte en su pedido siguiente.
- Dado quien administra, cuando da un permiso con un código nuevo, entonces quienes
  tienen ese rol reciben esa parte, y nada más.
- Dado un código que falta o que ya se usó, cuando se da un permiso, entonces no se
  da; quitar uno no lo pide.
- Dado quien administra con su app todavía en espera (RF-NEG-15), cuando da un permiso,
  entonces no se da y lee desde cuándo podrá.
- Dado que la confirmación de la app no existe todavía, cuando alguien da o quita un
  permiso, también sin la pantalla, entonces se rechaza, y la tabla se ve.
- Dado una casilla fija, cuando alguien intenta moverla, entonces la base lo impide,
  aunque el programa lo intente.
- Dado un permiso cuya pantalla no existe todavía, cuando alguien lo da o lo quita,
  entonces no se hace, y su fila dice que no está lista.
- Dado quien revisa o solo ve cifras, cuando pide la tabla o cambia un permiso,
  entonces se rechaza.
- Dado un rol con el permiso de ver el equipo, cuando una persona de ese rol lo abre,
  entonces ve quiénes son, sin el correo ni el historial, y no puede cambiar nada.
- Dado quien revisa sin el permiso de ver los negocios, cuando abre un caso, entonces
  ve los datos de ese negocio que hacen falta para decidir, y no la lista.
- Dado dos personas que administran y cambian lo mismo a la vez, entonces vale la
  primera y la otra ve cómo quedó.
- Dado el mismo pedido enviado dos veces, entonces queda un solo cambio anotado.
- Dado un cambio de permiso, entonces queda anotado con quién, qué rol, qué permiso y
  cuándo, y quien administra lo lee en el historial; pasado el plazo, la anotación
  sigue, sin quién.
- Dado un permiso que se quitó después de la última copia, cuando se restaura esa
  copia, entonces sigue quitado antes de que alguien pueda entrar.
- Dado el día en que esto se publica, entonces cada rol puede lo mismo que el día
  anterior.

## RF-TAL-58 El Inicio del negocio

Ola: 5

**La regla.** El negocio tiene un Inicio, la primera fila de su menú, que dice qué le
falta hacer. Saluda con el primer nombre de la cuenta, según la hora del negocio, y
ofrece publicar y revisar postulantes, que abre el aviso que dice RF-TAL-49. (Cambio
del 29-dic-2026, R51: antes, el acceso para publicar decía cuántas publicaciones le
quedan. Se suma cuando la cuenta de R43 esté en `main`.)

Muestra tres cifras: los avisos abiertos (los del filtro de RF-TAL-51), las personas
que esperan su primera respuesta (la suma de RF-TAL-39) y las entrevistas aceptadas de
los próximos siete días cuya hora no ha pasado, con el día, la hora y el primer nombre
de la más cercana. El nombre sale solo si el negocio ya abrió esa postulación y no es
de quien mira (RF-TAL-10). Quien revisa postulantes en todos los locales ve una cuarta,
cómo responde el negocio (RF-TAL-65). (Cambio del 30-dic-2026, R58: antes, solo tres.) Dice también cuántas personas postularon en total.

«Por resolver» lista, en este orden: los avisos pausados o no publicados, quienes
esperan su primera respuesta, quienes le escribieron y los avisos por vencer. Muestra
las primeras cinco y dice cuántas más hay. Quienes esperan van en un renglón por aviso,
el más urgente primero, con su fecha: cuando la primera de ellas cumple los días de
RF-TAL-15 o cuando el aviso termina (vence o acaba su plazo para corregirlo), lo que llegue
antes. Si esos días ya pasaron, dice que la primera espera desde hace más, sin fecha, y
todavía se puede responder.

Cada integrante ve lo de los locales donde publica o donde revisa (RF-TAL-18); lo que
no le toca no sale, nunca como cero. Contar no es leer: no gasta lecturas ni anota
vistas. Lo que Talento no sabe no se dibuja.

Con alguien en «Mi gente», suma el acceso «Llamar a mi gente»; y debajo de «Por
resolver», «Su gente», con las cinco más recientes y el paso a su página (RF-TAL-64). (Cambio del 30-dic-2026, R57.)

**De fábrica.** Las horas del saludo (5, 12 y 19) son datos del país. Los días para
responder son los de RF-TAL-15 y los de «por vencer», los de RF-TAL-51. Los siete
días de las entrevistas son una política con fecha.

**Casos que cubre su prueba:**

- Dado un negocio con 2 personas que esperan en un aviso y 4 en otro, cuando abre
  Inicio, entonces la cifra dice 6, igual que la suma de Mis avisos, y hay un renglón
  por aviso, el de fecha más cercana primero.
- Dado que responde a las 2, cuando vuelve, entonces dice 4 y ese renglón no está.
- Dado un aviso que vence antes de los 10 días de quien espera, entonces la fecha es la
  del aviso.
- Dado una persona que espera hace más de 10 días en un aviso abierto, entonces cuenta,
  y su renglón lo dice sin fecha.
- Dado una entrevista aceptada dentro de siete días, entonces cuenta y dice su día, su
  hora en el huso del local y el primer nombre; propuesta, cancelada, ya pasada o en
  ocho días, no cuenta.
- Dado una persona que se retira, bloquea al negocio o pide que la olviden, entonces
  deja de contar y su nombre no sale.
- Dado un integrante que tenía una postulación propia con entrevista, entonces no ve su
  nombre.
- Dado un encargado de un local, entonces no recibe ningún número, aviso ni nombre de
  otro local.
- Dado quien solo publica, entonces no recibe números de personas, entrevistas ni
  nombres; dado quien solo revisa, no ve «Publicar un aviso» ni los avisos por
  corregir o por vencer.
- Dado que abre Inicio, entonces su cupo de lecturas no baja ni se anota una vista.
- Dado más de cinco cosas por resolver, entonces ve cinco y cuántas más hay.
- Dado un negocio sin nada pendiente, entonces lee que está al día; sin ningún aviso, ve
  cómo publicar el primero.
- Dadas las 4:59, las 5:00, las 12:00 y las 19:00 del negocio, entonces saluda con
  noches, días, tardes y noches, aunque el celular esté en otra zona.
- Dado que Inicio no carga, entonces lo dice y deja reintentar, sin ninguna cifra.

(Escrito el 28-dic-2026 con R51, desde la maqueta de `prototipos/talento/`.)

## RF-TAL-59 El menú de cada lado, sin mezclarlos

Ola: 5

**La regla.** El menú de las iniciales lleva solo lo del lado de quien mira. El
negocio: Mi negocio, Su equipo, si su papel lo deja, Mi cuenta y Salir; en el celular,
también Planes, si publica (RF-TAL-62; cambio del 30-dic-2026, R55). Quien busca trabajo: Mi
perfil, Mi cuenta y Salir. Ninguno ofrece el otro lado. Quien tiene un negocio está
del lado de su negocio al abrir Talento y en toda página que valga para los dos,
también al recargar, y el logo lo lleva al inicio de ese lado. Mientras una misma
cuenta pueda tener los dos, Mi cuenta lleva al final una fila para pasar al otro, solo
para quien tiene negocio; lo elegido dura en esa pestaña del navegador y vale solo
para esa cuenta con ese negocio. El panel tiene los colores de la página, no los de la cabecera. El
menú del equipo de Coddvisor y el de la visita no cambian. (Escrito el 28-dic-2026 con
R52. Deshace lo que decidió R12 el 10-dic-2026: que ese menú llevara al otro lado.
«Mi negocio» se sumó el 29-dic-2026, cuando R46 unió su página.)
La fila para pasar al otro lado se quita con RF-TAL-60. (Cambio del 29-dic-2026, R53; rige
cuando lo diga RF-TAL-60.)

**De fábrica.** Con negocio, el lado del negocio. Los textos están en el catálogo.

**Casos que cubre su prueba:**

- Dada una dueña en Mis avisos, cuando abre el menú de sus iniciales, entonces lee Mi
  negocio, Su equipo, Mi cuenta y Salir, y nada de quien busca trabajo.
- Dado un encargado que no ve Su equipo, entonces su menú no lo lleva.
- Dada una persona sin negocio, entonces lee Mi perfil, Mi cuenta y Salir, y nada de un
  negocio, tampoco en Mi cuenta el paso al otro lado.
- Dada una dueña que abre Mi cuenta y recarga, entonces el menú sigue siendo el de su
  negocio.
- Dada una dueña que toca el logo o mira uno de sus avisos como lo ve el público,
  entonces sigue del lado de su negocio.
- Dada una dueña que toca «Buscar trabajo» en Mi cuenta, entonces ve el menú de quien
  busca trabajo, también al recargar, hasta que toca «Ir a mi negocio» o abre una página
  del negocio.
- Dada una persona que abrió Mi perfil, cuando registra su negocio en la misma pestaña,
  entonces queda del lado de su negocio.
- Dada una pestaña donde alguien pasó a buscar trabajo, cuando entra otra cuenta con
  negocio, entonces ve el lado de su negocio.
- Dada una integrante a quien le cortaron el acceso, entonces no ve nada del negocio en
  su menú.
- Dada una página en claro, entonces el panel es claro sobre la cabecera oscura; en
  oscuro, es oscuro y se lee.

## RF-TAL-60 Una cuenta para cada lado

Ola: 5

**La regla.** Una cuenta es del lado del negocio mientras trabaja en alguno, como dueña o
integrante, también si lo suspendieron y no le dieron de baja; si no, es de quien busca
trabajo. Nunca es las dos cosas. La del negocio no
postula ni guarda un perfil, y la que ya guardó su perfil o postuló no registra un
negocio, tampoco si trabaja en uno ajeno: a las dos se les dice que usen otro correo, y al
entrar vuelven a donde estaban. Quien ya es dueña principal sí registra otro.
Aceptar una invitación pasa la cuenta al lado del negocio: se le dice antes, se retiran
sus postulaciones a otros negocios y su perfil se guarda sin que nadie lo vea. Si deja de
trabajar en todos, vuelve a buscar trabajo con ese perfil. Todo integrante, menos la dueña
principal, puede dejar su negocio desde Mi cuenta, también suspendido. Las cuentas que ya tenían las
dos cosas quedan del lado del negocio: sus postulaciones en curso siguen hasta terminar;
el perfil de la dueña se borra pasado un plazo desde que lee el aviso, y el de quien
trabaja en un negocio ajeno queda guardado. A ningún negocio se le dice que alguien de su
equipo tiene perfil ni a dónde postuló. (Escrito el 29-dic-2026 con R53, decisión de FA.
Cambia que una persona pudiera ser las dos cosas con una sola cuenta. Rige desde que Talento
esté abierto, RF-TAL-33, y se encienda en su propia solicitud; hasta entonces vale lo de
antes.)

**De fábrica.** 30 días entre leer el aviso y borrar el perfil, con fecha.

**Casos que cubre su prueba:**

- Dada una dueña, cuando postula o guarda un perfil, entonces no se guarda nada y lee que
  use otro correo; al entrar con otro, vuelve al mismo aviso.
- Dada una persona con su perfil guardado o una postulación, cuando registra un negocio,
  entonces no nace nada y lee que use otro correo.
- Dada una persona con perfil, cuando registra con un RUC que ya tiene negocio o con uno libre,
  entonces lee lo mismo.
- Dado un integrante con su perfil guardado, cuando registra un negocio propio, entonces no
  nace nada; una dueña principal sí registra otro.
- Dado un pedido atrasado de dejar un negocio, cuando ya lo invitaron otra vez y aceptó,
  entonces no lo saca.
- Dada una persona sin perfil ni postulaciones, cuando registra su negocio, entonces nace.
- Dada una persona a quien olvidaron, cuando registra su negocio con el mismo correo,
  entonces nace.
- Dada una persona con perfil y tres postulaciones, cuando acepta la invitación de uno de
  esos negocios, entonces las otras dos quedan retiradas, la de ese negocio queda como
  está, y ningún negocio ve su perfil. Si algo falla, no cambia nada, y repetirlo da lo
  mismo.
- Dada una persona que lee la invitación y no la acepta, entonces todo sigue igual.
- Dado un integrante con perfil guardado, cuando le dan de baja de su único negocio,
  entonces ve su perfil otra vez y puede postular; lo retirado no vuelve.
- Dado un integrante, activo o suspendido, cuando deja su negocio desde Mi cuenta, entonces
  queda de baja en el momento, el negocio lo ve así y él puede postular. La dueña principal
  no puede.
- Dado quien trabaja en dos negocios, cuando deja uno, entonces sigue sin poder postular.
- Dado un integrante suspendido, entonces no postula con esa cuenta hasta que le den de baja.
- Dada una misma cuenta que postula y acepta una invitación a la vez, o que guarda su
  perfil y registra su negocio a la vez, entonces nunca queda con las dos cosas.
- Dada una cuenta que ya tenía las dos cosas, entonces responde sus postulaciones en curso
  y no puede postular a otras.
- Dada una dueña con una postulación en «Para la próxima» y ninguna otra, entonces no tiene
  nada en curso; con una en «Me interesa», sí.
- Dada una dueña con perfil y sin postulaciones en curso, cuando pasa el plazo desde que
  leyó el aviso, entonces su perfil se borra; si no lo leyó, no se borra.
- Dado un integrante que ya tenía las dos cosas, entonces su perfil no se borra.
- Dada cualquier cuenta, entonces Mi cuenta no lleva una fila para pasar al otro lado.

## RF-TAL-61 A quién contrató el negocio y las cifras de su aviso

Ola: 5

**La regla.** El negocio dice a quién contrató: desde Me interesa, con entrevista
o sin ella, y también con el aviso cerrado o vencido. La persona lo lee en Mis
postulaciones, la conversación sigue, la entrevista ya aceptada sigue en pie y una
propuesta sin aceptar se retira sin contar como cancelación (RF-TAL-14). Puede
corregirlo: la persona vuelve a Me interesa y lo lee.

Postulantes dice a cuántas contrató de las que busca el aviso, que es la suma de
sus opciones, y cuántas le faltan. Al completar ofrece cerrarlo porque terminó
(RF-TAL-23); nunca se cierra solo. Contratar a más de las que buscaba se puede. La
cuenta sigue si el aviso se publica otra vez, salvo que ya se hubiera completado:
entonces empieza de cero. Cuenta solo a quien está en la lista (RF-TAL-39).

De cada aviso, quien revisa postulantes en su local ve cuántas veces se abrió,
cuántas personas postularon, a cuántas les dijo que le interesan y siguen, y cuánto
tardó en promedio su primera respuesta. Quien solo publica ve nada más las vistas.
Contar no es leer: no gasta lecturas ni anota vistas de una postulación.

Una vista es una vez que se abrió el aviso, sin los robots, las recargas ni quien
está del lado de un negocio. No se guarda quién fue, desde dónde, desde qué equipo ni
a qué hora, y no pone nada en el navegador. Al negocio le llega un solo total, contado
hasta el día de ayer: con menos de 10 dice solo que son menos, y desde ahí se redondea
hacia abajo, de 10 en 10, para que una persona más no cambie la cifra. La pantalla
nunca recibe el número exacto. Nunca se les llama personas. Contar nunca frena ni rompe
la página.

Las vistas, cuántas le interesaron y cuánto tardó son un derecho del plan. Cuántas
postularon y a cuántas contrató son gratis siempre.

**De fábrica.** Todos los planes traen las cifras mientras un plan no se pueda
contratar, y la pantalla lo dice; después, los que decida un administrador del
repositorio. Las vistas van de 10 en 10, un dato con fecha. El día
es el del país.

**Casos que cubre su prueba:**

- Dado un aviso que busca a 3, con opciones de 1 y de 2, cuando el negocio contrata a
  una, entonces lee que contrató a 1 de 3 y le faltan 2, y la persona lee que la
  eligieron.
- Dado una postulación en Nuevos, en Para la próxima, en Esta vez no o cerrada, cuando
  el negocio intenta contratar, entonces se rechaza; una en Me interesa de un aviso
  cerrado o vencido, no.
- Dado una postulación que nadie abrió, o la propia de un integrante, cuando intenta
  contratar, entonces se rechaza.
- Dado dos integrantes que responden a la misma a la vez, uno Contratar y otro Esta vez
  no, entonces vale la primera y la otra lee que ya se respondió; un pedido repetido
  con el mismo número de operación contrata una sola vez.
- Dado una entrevista aceptada, cuando la contrata, entonces sigue en pie y el celular
  se ve hasta sus horas de siempre; dado una propuesta sin aceptar, se retira y no
  cuenta como cancelación del negocio.
- Dado una persona contratada, cuando el negocio lo corrige, entonces vuelve a Me
  interesan, o a Entrevista si la suya sigue en pie, la cuenta baja y la persona lo lee.
- Dado un aviso que completó, entonces ofrece cerrarlo; al cerrarlo, quien esperaba
  recibe el cierre y ninguna persona contratada lo recibe.
- Dado un aviso que completó y se publica otra vez, entonces la cuenta empieza de cero y
  las personas de antes siguen en Contratados; dado uno al que le faltaban, la cuenta
  sigue.
- Dado una persona contratada que se retira, bloquea al negocio o pide que la olviden,
  entonces deja de contar y su nombre no sale.
- Dado un integrante de otro local, entonces no recibe ni la cuenta ni las cifras, ni
  pasando su número en el pedido; dado quien solo publica, recibe solo las vistas.
- Dado 25 veces que se abrió un aviso ayer y 5 hoy, entonces el negocio lee 20 o
  más; mañana, 30 o más. Con 9 hasta ayer, lee que son menos de 10.
- Dado un robot, una recarga, alguien del lado de un negocio, un aviso que no existe o
  uno que ya no está a la vista, entonces no se cuenta.
- Dado lo que se guarda y lo que se entrega de una vista, entonces no trae la cuenta, la
  dirección de quien miró, su equipo, de dónde llegó ni la hora; y el panel del equipo
  no recibe vistas por aviso.
- Dado que contar falla o tarda, entonces el aviso se ve igual.
- Dado un aviso publicado antes de que se contara, entonces dice desde qué día se cuenta.
- Dado un plan sin el derecho, entonces el negocio no recibe las tres cifras y lee con
  qué plan vienen; cuántas postularon y a cuántas contrató siguen ahí.
- Dado un aviso sin ninguna respuesta, entonces dice que todavía no respondió, sin cero ni
  raya.

(Escrito el 29-dic-2026 con R54, desde la maqueta de `prototipos/talento/`. Aprobado
por FA ese día.)

## RF-TAL-62 La página de los planes

Ola: 5

**La regla.** Quien publica en algún local de un negocio (RF-TAL-18) tiene la página
«Planes». Dice qué plan tiene el negocio, cuántas publicaciones del mes usó y cuántas
trae, con la misma cuenta que deja publicar (RF-TAL-05), cuándo vuelven y, si el plan
tiene fecha de fin, hasta cuándo vale. Al lado muestra los demás planes activos con lo
que trae cada uno. Lo que trae sale de los derechos del plan (RF-PLA-02), y solo se
muestra lo que Talento ya hace cumplir.

Mientras Talento no pueda cobrar, los demás planes dicen que todavía no se pueden
contratar y no muestran un precio. Pedir uno manda un mensaje a Coddvisor (RF-TAL-47)
con su propio asunto y el nombre del plan. No cambia el plan del negocio, y la pantalla
lo dice antes de enviar.

Mis avisos, Postulantes e Inicio llevan «Ver planes» junto a un dato cierto de su
plan, solo para quien ve la página. Si ese dato no llega, no salen ni la frase ni el
botón. «Planes» es una pestaña del negocio en la computadora y una fila de la cuenta
en el celular.

**De fábrica.** Los planes y sus derechos son los de RF-PLA-02. Los cambia un
administrador del repositorio, no el negocio.

**Casos que cubre su prueba:**

- Dado un negocio sin otro plan que usó 2 de sus 3 publicaciones, cuando abre Planes,
  entonces lee Gratis, 2 de 3 y cuándo vuelven, igual que en Mis avisos.
- Dado un negocio con otro plan vigente y con fecha de fin, entonces ese es «Su plan» y
  dice hasta cuándo vale; vencido, vuelve a leer Gratis.
- Dado que se cambia un derecho de un plan en la base, entonces la página dice el valor
  nuevo sin tocar el programa.
- Dado un plan que se desactivó, entonces no sale entre los demás, y quien lo tiene lo
  sigue viendo como el suyo.
- Dado cualquier plan que no es el suyo, entonces dice que todavía no se puede contratar
  y la página no muestra ningún precio.
- Dado quien publica, cuando pide un plan y envía, entonces el equipo recibe el mensaje
  con ese asunto y el nombre del plan, y el plan del negocio no cambia.
- Dado que se corta la red al enviar y vuelve a tocar, entonces llega un solo mensaje.
- Dado quien busca trabajo, entonces el asunto de los planes no sale en «Escríbanos».
- Dado un integrante que solo revisa postulantes, entonces no ve Planes, ni el botón, ni
  recibe los datos pidiéndolos al servidor.
- Dado un negocio, entonces nunca recibe lo usado por otro.
- Dado que lo usado no carga, entonces Mis avisos, Postulantes e Inicio se ven igual, sin
  la frase ni el botón.

(Escrito el 30-dic-2026 con R55, desde la maqueta de `prototipos/talento/`.)

## RF-TAL-63 La campana y Novedades

Ola: 5

**La regla.** Quien busca trabajo y quien trabaja en un negocio tienen en la cabecera
una campana que lleva a Novedades. La visita y las páginas del equipo de Coddvisor, no. Novedades
tiene dos listas:

- Por hacer: lo que pide algo. Del negocio, las filas de «Por resolver» de
  RF-TAL-58, con su orden y sacadas de la misma cuenta. De quien busca trabajo, las
  entrevistas propuestas que todavía puede responder (RF-TAL-09), la más cercana
  primero. Siguen ahí hasta que se hagan.
- Lo que cambió: las noticias de los últimos días, la más nueva primero. De quien
  busca trabajo: la última respuesta del negocio a cada postulación (me interesa, si no le
  propuso después una entrevista; para la próxima; esta vez no),
  la entrevista que le cancelaron, el último mensaje si es del negocio, y el aviso que
  terminó sin responderle. Del negocio: el último paso que una persona dio en su entrevista (la aceptó o la canceló),
  el aviso que el equipo aprobó y lo que el equipo decidió del nombre o la frase de su
  ficha (RF-TAL-54). Lo que cancela una respuesta no se dice dos veces.

El número de la campana suma las filas de Por hacer y las de Lo que cambió posteriores
a la noticia más nueva que Novedades le mostró a esa cuenta en ese lado; más de nueve se dice «9+».
Abrirla guarda solo esa fecha, una por cuenta como persona y una por cuenta en cada
negocio. Ninguna página espera el número, y si no llega no se dice que no hay nada.

Los dos lados de una cuenta no se juntan (RF-TAL-59): la campana de uno no cuenta, dice
ni insinúa nada del otro, y tampoco de otro negocio. Cada integrante ve lo de los
locales donde publica o revisa (RF-TAL-18). El primer nombre sale con las condiciones
de RF-TAL-10; si no, «Una persona». Contar y mirar no gastan lecturas ni anotan vistas.
Lo retirado, bloqueado u olvidado no sale ni cuenta, y una conversación silenciada no
avisa.

**De fábrica.** Lo que cambió muestra 30 días: es una política con fecha. Cada lista
trae 20 filas por vez.

**Casos que cubre su prueba:**

- Dada una persona con una entrevista por responder y una respuesta nueva, entonces su
  campana dice 2; cuando abre Novedades y sale, dice 1; cuando acepta la entrevista, no
  dice nada.
- Dada una entrevista propuesta cuya hora pasó o cuyo proceso está detenido, entonces no
  sale ni cuenta.
- Dado un negocio con personas que esperan en dos avisos, entonces Por hacer tiene las
  mismas filas que Inicio, en el mismo orden; cuando responde a las de uno, esa fila no
  está en ninguna de las dos.
- Dada una postulación con «me interesa» y después una entrevista propuesta o «esta vez
  no», entonces «le interesa» no sale; dada una entrevista aceptada y después cancelada
  por la persona, entonces el negocio lee solo que la canceló.
- Dada una noticia que llega después de leer la lista y antes de guardar la visita,
  entonces sigue sin ver.
- Dada una dueña que abre Novedades, entonces el número del encargado no cambia.
- Dada una cuenta con negocio que también postuló, entonces la campana del negocio no
  cuenta ni dice nada de sus postulaciones, ni la de quien busca trabajo algo del
  negocio; abrir una no toca la otra.
- Dado un encargado de un local, entonces no recibe nada de otro local; dado quien solo
  publica, nada de personas ni entrevistas; dado quien solo revisa, nada de avisos por
  corregir o por vencer.
- Dada una persona que aceptó su entrevista, entonces el negocio que la abrió lee su
  primer nombre; quien es esa misma persona, «Una persona».
- Dada una persona que se retira, bloquea al negocio o pide que la olviden, entonces nada
  suyo sale ni cuenta en la campana del negocio.
- Dada una conversación silenciada o un negocio bloqueado, entonces su mensaje no avisa.
- Dada una entrevista cancelada al responder «esta vez no», entonces sale una sola fila.
- Dada una noticia de hace más de 30 días, entonces no sale ni cuenta.
- Dada una persona que pide que la olviden, entonces no queda cuándo abrió Novedades.
- Dado un número mayor que nueve, entonces dice «9+», y el lector de pantalla también
  sabe que hay más de nueve.
- Dado que el número no llega, entonces la página se ve igual y la campana no dice que no
  hay nada.
- Dado que no hay nada, entonces Novedades dice que está todo al día; si no carga, lo dice
  y deja reintentar.
- Dado que abre Novedades, entonces el cupo de lecturas no baja ni se anota una vista.

(Escrito el 30-dic-2026 con R56, desde la maqueta de `prototipos/talento/`.)

## RF-TAL-64 Mi gente: guardar con permiso y volver a llamar

Ola: 5

**La regla.** Un negocio guarda en «Mi gente» a quien le respondió «Para la próxima» y a
quien contrató (RF-TAL-61), solo si esa persona lo acepta. Guardar es preguntarle: hasta
que responde, no está en la lista. Antes de responder lee qué se guarda (su nombre y el
puesto), para qué, hasta cuándo, que su celular no se muestra y que puede salir cuando
quiera. Nada viene marcado, y queda qué versión del texto aceptó y cuándo. Se le pregunta
una sola vez por postulación, y la pregunta sin respuesta se cierra a su plazo.

La lista es del local de ese aviso. La ve, la usa y la cambia quien revisa postulantes en
él (RF-TAL-18). Dice el nombre, el puesto, de dónde viene y hasta cuándo está, de la más
reciente a la más antigua; ninguna regla la ordena por mérito ni sugiere a quién llamar
(RF-TAL-21). Nunca dice el celular, y tiene un máximo por local, que cuenta también a
quienes no han respondido.

«Llamar a mi gente» invita a un aviso abierto de ese local a las personas que el negocio
elige, una sola vez por aviso. La persona ve el negocio, el puesto, el pago y el distrito, y
postula como siempre, con sus datos al día, o responde que esta vez no. Esa postulación no
ocupa cupo (RF-TAL-15). El negocio lee si no ha respondido, si postuló o si esta vez no
puede. La invitación termina con su aviso.

El permiso dura unos meses. La persona lo renueva cerca del final o sale cuando quiera. Sale
en el acto si toca salir, si retira la postulación por la que la guardaron, si bloquea al
negocio, si pide que la olviden o si el equipo de Coddvisor retira ese aviso; el negocio
también puede quitarla, y no se deshace. Quien dijo que no, no respondió, salió, se retiró o
bloqueó no está, y ninguna puerta de Mi gente dice por qué ni responde distinto. Al salir o
vencer se vacían su nombre y el puesto.

**De fábrica.** Con fecha y por país, en la política de empleo, pendientes de confirmar con
el abogado: los meses en la lista (12), los días para responder la pregunta (30), los días
antes del final en que se puede renovar (30) y el máximo por local (30). El texto del
permiso lo entrega el abogado antes de abrir al público.

**Casos que cubre su prueba:**

- Dado una postulación en «Para la próxima», cuando el negocio la guarda, entonces la
  persona recibe la pregunta y la lista no la tiene hasta que acepta; en otra situación, se
  rechaza.
- Dado una persona que acepta, entonces el negocio ve su nombre, el puesto y la fecha, y
  ninguna respuesta trae su celular, su cuenta ni otro dato suyo; y queda la versión del
  texto que aceptó.
- Dado una persona que cambia el nombre de su perfil, entonces la lista sigue diciendo el
  que envió.
- Dado una postulación por la que ya se preguntó, cuando se pregunta otra vez, entonces se
  rechaza, haya respondido lo que haya respondido.
- Dado una pregunta sin respuesta al cumplirse su plazo, entonces ya no se puede aceptar,
  sin que corra ningún trabajo.
- Dado un encargado de otro local, o quien no revisa postulantes, entonces no ve la lista,
  no pregunta, no invita y no quita; otro negocio, tampoco.
- Dado una persona en la lista que sale, retira esa postulación, bloquea al negocio o pide
  que la olviden, entonces el negocio deja de verla en ese momento, sus invitaciones dejan
  de valer y cada puerta de Mi gente responde lo mismo en los cuatro casos.
- Dado el equipo de Coddvisor que retira el aviso de donde salió, entonces deja de estar;
  salvo que su postulación ya se hubiera vaciado por su plazo (RF-TAL-20), porque entonces
  la lista ya no dice de qué aviso salió. (Cambio del 30-dic-2026, al construir la
  solicitud 1 de R57, a aprobar por FA: antes no decía la excepción.)
- Dado un aviso que se vuelve a publicar, cuando el negocio quiere invitar a quien ya había
  postulado a él, entonces no se la ofrece, y lee que un aviso nuevo sí sirve, sin que diga
  por qué.
- Dado quien renovó y cuya postulación ya se vació por su plazo (RF-TAL-20), entonces sigue
  en la lista con su nombre.
- Dado un aviso abierto y tres personas en la lista, cuando el negocio invita a dos, entonces
  la tercera no recibe nada y las dos ven el pago antes de responder.
- Dado un aviso cerrado, vencido, pausado, retirado o de otro local, cuando el negocio invita
  a él, entonces se rechaza.
- Dado una persona que ya postuló a ese aviso, que ya fue invitada a él o que es del equipo
  del negocio, entonces no se la puede invitar.
- Dado una persona invitada que postula, entonces el negocio lee que ya postuló y recibe la
  postulación como cualquier otra, sin un lugar aparte; si responde que esta vez no, lo lee.
- Dado el máximo del local ya completo, cuando se pregunta a otra persona, entonces se
  rechaza y lo dice.
- Dado el último mes, cuando la persona renueva, entonces suma los meses de fábrica desde ese
  día; antes de ese mes no se ofrece.
- Dado el final del plazo, entonces deja de verse en ese momento, y el trabajo de cada noche
  vacía su nombre.
- Dado alguien que salió después de la última copia, cuando se restaura esa copia, entonces
  sigue fuera antes de que alguien pueda entrar.
- Dado dos integrantes que preguntan o invitan a la misma persona a la vez, o el mismo pedido
  repetido, entonces queda una sola pregunta o una sola invitación.
- Dado un negocio sin nadie en su lista, entonces no ve «Llamar a mi gente» y lee cómo se
  llena.

(Escrito el 30-dic-2026 con R57, desde la maqueta de `prototipos/talento/`. Lo de quien
contrató se suma cuando R54 esté en `main`.)

## RF-TAL-65 Cómo responde el negocio

Ola: 5

**La regla.** Talento calcula, de cada negocio, qué parte de quienes postularon recibió
su primera respuesta (RF-TAL-12) dentro de los días de RF-TAL-15 y en cuántos días en
promedio. Sale solo de fechas guardadas: nadie la escribe, la compra ni la corrige.

Una postulación entra a la cuenta cuando se cumplen sus días, con respuesta o sin ella.
Cuenta como sin respuesta la que se respondió después y la que terminó con el aviso
cerrado o vencido. No cuentan la que la persona retiró, o cuyo negocio bloqueó, sin
respuesta; ni la que el negocio no pudo responder porque el equipo retiró el aviso; las
dos, solo si pasó antes de cumplirse sus días y antes de que el aviso terminara. Tampoco
la olvidada ni la de un integrante del negocio. Retirarse y bloquear pesan igual: por la
cifra no se sabe cuál fue.

Hay cifra solo desde un mínimo de personas distintas en la ventana reciente, medida por
el día en que se cumplen sus días; si no llega, se mira la ventana larga. El porcentaje
es sobre postulaciones. El porcentaje se redondea hacia abajo y los días, al
entero más cercano, desde 1. Se calcula una vez al día y es la misma en todas partes.

La página de cada aviso la dice, alta o baja, con la etiqueta «Responde rápido» si la
gana. Si el RUC es de una persona, lo público dice solo la etiqueta (RF-TAL-04). Sin el
mínimo no dice nada; el porqué lo lee solo el negocio, en Mi negocio. En Inicio la ve
quien revisa postulantes en todos los locales; si el RUC es de una persona, solo quien
administra el negocio. No ordena, filtra ni esconde personas ni
avisos (RF-TAL-21), y la lista de avisos no la lleva (RF-TAL-07).

**De fábrica.** Datos con fecha y por país que cambia un administrador del repositorio:
el mínimo (5 personas), las ventanas (90 y 365 días) y desde dónde es «Responde rápido»
(80% o más, en 3 días o menos). Ningún plan los cambia.

**Casos que cubre su prueba:**

- Dado un negocio con RUC de empresa y 15 postulaciones con sus días cumplidos, 14
  respondidas a los 2 días, entonces su aviso dice que responde al 93% en 2 días y
  «Responde rápido».
- Dado 40 postulaciones recientes y 5 ya respondidas, cuando todavía no se cumplen sus
  días, entonces ninguna cuenta.
- Dado 5 respondidas y 35 que terminaron con el aviso cerrado, cuando se cumplen sus
  días, entonces dice 12%.
- Dado una respuesta un minuto antes de cumplirse los días, entonces cuenta como
  respondida; un minuto después, como sin respuesta.
- Dado un negocio que respondió Me interesa y después Esta vez no, entonces vale la
  fecha de la primera.
- Dado una postulación sin respuesta retirada, o de quien bloqueó al negocio, antes de
  cumplirse sus días, entonces no cuenta; retirada después de cumplirse, o ya
  respondida, sí.
- Dado un aviso cerrado sin responder, cuando después una persona se retira y otra
  bloquea al negocio, entonces las dos cuentan como sin respuesta.
- Dado un aviso pausado por el RUC y una respuesta a tiempo, entonces cuenta.
- Dado una persona olvidada, un integrante del negocio o un aviso retirado por el equipo
  antes de cumplirse los días de una sin respuesta, entonces no cuenta.
- Dado 4 personas distintas, aunque sumen 9 postulaciones, entonces no hay cifra; con 5,
  sí.
- Dado menos del mínimo en la ventana reciente y suficientes en la larga, entonces usa la
  larga.
- Dado que nadie recibió respuesta, entonces dice 0%, sin días.
- Dado 80% en 3 días, entonces lleva «Responde rápido»; con 79%, o con 4 días, no.
- Dado un RUC de persona, o que todavía no se sabe de quién es, entonces ninguna respuesta
  pública trae el porcentaje, los días ni cuántas personas.
- Dado un encargado de un solo local, entonces no recibe la cifra de Inicio; con RUC de
  persona, tampoco quien no administra el negocio.
- Dado un negocio que deja de llegar al mínimo, entonces su cifra deja de salir.
- Dado el trabajo corrido dos veces, o dos a la vez, entonces la cifra queda igual y una
  sola vez.
- Dado que cambia un valor de fábrica desde una fecha, entonces la cifra de antes de esa
  fecha no cambia sola y la del día siguiente usa el nuevo.
- Dado la lista pública y la lista de postulantes, entonces responden igual que antes, en
  el mismo orden.

(Escrito el 30-dic-2026 con R58, desde la maqueta de `prototipos/talento/`. Lo que dice
quien trabajó en un negocio es otra entrega, con su propio requerimiento.)

## RF-TAL-66 Cada pantalla se ve como la maqueta que manda

Ola: 5

**La regla.** Las pantallas de quien busca trabajo, de quien visita y lo común a todas
se ven como su par en `prototipos/talento/`, en el celular y en la computadora, en claro
y en oscuro. Lo que la maqueta dibuja y Talento todavía no hace no se muestra ni se
promete. Si la maqueta choca con una regla de accesibilidad, privacidad, una ley o la
marca, gana la regla. Nada de lo que una pantalla ya hacía se pierde.

El Inicio le habla a quien busca trabajo. En la computadora, el aviso elegido se lee al
lado de la lista; en el celular, tocar un aviso abre su página. El pie dice qué es
Talento y lleva a «Para negocios», al libro de reclamaciones y a «Privacidad» solo si
esa página está publicada.

**De fábrica.** Nada: es igual para todos. Los textos están en el catálogo.

**Casos que cubre su prueba:**

- Dada una persona sin cuenta, cuando abre el Inicio, entonces su título habla de
  conseguir trabajo, y los pasos para un negocio están en «Para negocios».
- Dada una persona que entró, entonces la portada la saluda por su nombre encima del
  título, que es el mismo para todos y no cambia al llegar la cuenta (RF-TAL-07).
- Dada una computadora y una persona con postulaciones, entonces la portada muestra la más
  avanzada; sin postulaciones o sin cuenta, un ejemplo que dice que lo es, sin cifras de
  ningún negocio. En el celular esa tarjeta no va.
- Dada una computadora, cuando toca un aviso de la lista, entonces lo lee al lado sin
  dejar la lista, y «Atrás» vuelve al anterior; en un celular, abre su página. Al abrir el
  Inicio en una computadora, el primero de la lista ya está al lado.
- Dada la tarjeta de un aviso con varias opciones, entonces muestra primero el sueldo de la
  primera y cuántas más hay, y no dice qué negocio es; al abrirlo se leen todas.
- Dada la ficha de un trabajo, entonces va sobre fondo claro y sigue teniendo reportar, la
  razón social, el plazo para postular y qué verá el negocio.
- Dado que la página de privacidad no está publicada, entonces el pie no la ofrece; dado
  que sí, la ofrece.
- Dado el panel de postular abierto, entonces «Enviar postulación» es el único botón ámbar
  a la vista.
- Dada una página larga, cuando baja, entonces la cabecera sigue arriba y no tapa lo que se
  enfoca con el teclado.
- Dada una fecha en una pantalla, entonces se lee en palabras («Lunes 25 de enero»), con el
  año si no es el actual; con hora, en un campo o fuera de Talento, sigue en cifras.
- Dada una función que Talento no tiene (guardar, buscar, fotos, mapa), entonces ninguna
  pantalla muestra su botón ni su hueco.
- Dado un ancho de 320 a 1440 px o la letra al doble, entonces nada se sale ni se corta, y
  todo lo que se toca mide 48 px de alto.
- Dada cualquiera de estas pantallas, entonces el JavaScript no pasa el techo de RF-TAL-27.

(Escrito el 29-dic-2026 con R59, desde la maqueta de `prototipos/talento/`.)

## RF-TAL-67 El local y la zona que ve el público

Ola: 5

**La regla.** Quien administra todo el negocio dice en Mi negocio cómo es cada
local (a la calle; dentro de un mercado, galería o centro comercial; en una casa
o departamento) y puede dejar una referencia y su ubicación, que se pega como un
enlace largo de Google Maps o dos coordenadas. Lo que se pega se lee en Talento,
sin preguntarle a nadie de fuera.

De la ubicación sale la zona: un círculo que contiene el local. El centro no es
el local, y ningún lugar del círculo es más probable que otro. La zona no cambia
con cada visita, ni mientras el local siga dentro de ella, ni al quitar y volver
a poner la misma ubicación. El público la ve en la página del aviso, dibujada, y
puede abrirla en Google Maps, centrada en la zona. Nunca viajan a quien solo mira
la dirección, la referencia, el punto ni a cuánto queda del centro. La lista de
avisos no trae la zona.

Un local en una casa, con RUC de empresa, lleva un círculo más grande. Con RUC de
persona, o si todavía no se sabe de quién es el RUC, no lleva zona: el público lee
el distrito y que el negocio funciona en una casa.

La referencia y el punto los ve quien aceptó una entrevista en ese local, con las
mismas reglas que la dirección (RF-TAL-11 y RF-TAL-14); en la primera entrevista,
solo si el equipo ya los miró. Una ubicación ya puesta no se mueve con una
entrevista en el local que aún no pasó, como la dirección (RF-TAL-32); ponerla por
primera vez, quitarla, y corregir la referencia o el tipo, sí se puede. Si un
negocio con RUC de empresa, con su primer aviso ya aprobado, suma un local o cambia
la dirección, el distrito, la ubicación o la referencia de uno, entra a la cola del
equipo, que dice si vale, con un motivo si no (RF-TAL-06). El negocio lee en ese
local cómo va y, si no valió, por qué. Olvidar el local los borra, también en sus avisos y al
restaurar una copia (RF-TAL-16). (Escrito el 29-dic-2026 con R60, aprobado por
FA.)

**De fábrica.** Los tres tipos de local, con los metros de su círculo (300, 300 y
600), los límites del país, con su fuente, para rechazar un punto que cae fuera, y, con
fecha, cuántas zonas nuevas puede pedir un local por día (20).

**Casos que cubre su prueba:**

- Dado un local a la calle con su ubicación, cuando cualquiera abre un aviso de
  ese local, entonces recibe un centro y 300 m, el local está dentro y nada de la
  respuesta trae el punto, la dirección, la referencia ni la distancia.
- Dado muchos locales con la misma ubicación, entonces el lugar del punto dentro
  de su círculo se reparte por todo el círculo, no en un anillo.
- Dado un local con su zona, cuando la ubicación se quita y se vuelve a poner
  igual, se corrige sin salir del círculo, o se prueba otra sin guardarla, entonces
  la zona es la misma.
- Dado un local que pasa de un círculo de 300 m a uno de 600, entonces el grande
  contiene entero al chico.
- Dado un local en una casa con RUC de empresa, entonces el círculo es de 600 m;
  con RUC de persona o sin revisar, no hay zona y el aviso dice que funciona en
  una casa.
- Dado un negocio cuya consulta del RUC pasa a decir que es de una persona, con su
  local en una casa, entonces la zona deja de verse en sus avisos.
- Dado un local sin ubicación, entonces el aviso dice el distrito, sin dibujo.
- Dado un enlace corto, un texto sin coordenadas o un punto fuera del país,
  entonces no se guarda, y la pantalla dice por qué y cómo conseguirlo.
- Dado una entrevista en el local que aún no pasó, cuando se intenta mover la
  ubicación, entonces se rechaza y se dice por qué; ponerla por primera vez,
  quitarla, y cambiar la referencia, el tipo o el nombre sí se puede.
- Dado una entrevista en el local aceptada, entonces la persona ve la referencia y
  el punto; propuesta, por llamada, cancelada o con la dirección por revisar, no.
- Dado una ubicación corregida, entonces los avisos a la vista muestran la zona de
  ahora sin gastar una publicación.
- Dado un local olvidado, entonces no queda su referencia, su punto ni su zona,
  tampoco en sus avisos ni después de restaurar una copia.
- Dado un encargado o un vendedor, entonces lee sus locales sin poder cambiarlos,
  y si lo intenta, se rechaza; un local de otro negocio responde 404.
- Dado dos personas que corrigen el mismo local, entonces la segunda no pisa a la
  primera, lee que cambió y no pierde lo escrito.
- Dado que lo del local no pasa, cuando se guardan los cambios, entonces la ficha
  tampoco se guarda, el error sale en su campo y lo escrito sigue.
- Dado un local sin tipo elegido, entonces no hay zona, aunque tenga ubicación.
- Dado una primera entrevista aceptada en el local con un punto que el equipo no
  miró, entonces la persona ve la dirección y no el punto ni la referencia.
- Dado un negocio con RUC de empresa ya aprobado que cambia su dirección, entonces
  el equipo lo ve en su cola; si dice que vale, la primera entrevista puede volver
  a ser en el local. Si el local cambió mientras lo leía, no se aprueba.
- Dado un negocio con RUC de empresa ya aprobado que suma un local, entonces
  también entra a la cola.
- Dado un local que el equipo dijo que no vale, entonces el negocio lee el motivo
  en ese local, y al corregirlo vuelve a la cola.
- Dado un negocio con RUC de persona que cambia su dirección, entonces no hay caso.
- Dado una ubicación quitada, o un local corregido a «en una casa», después de la
  última copia, cuando se restaura esa copia, entonces la zona no se publica.
