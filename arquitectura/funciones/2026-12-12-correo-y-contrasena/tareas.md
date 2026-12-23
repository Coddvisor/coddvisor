# Correo y contraseña

Autor: DR
Fecha: 2026-12-12

T1 empieza cuando este plan, la solicitud 1 de «Entrar con Google» y la solicitud 1
de «Dar acceso por invitación» están en `main`. Cada tarea empieza por la prueba que
falla, y cada clave del catálogo de textos entra en la tarea que la usa primero,
porque la revisión del catálogo frena una clave que se usa y no existe, y una que
existe y nadie usa. T1 a T25 son la solicitud 1 (la base y el servidor) y T26 a T37,
la solicitud 2 (la web). T12 a T14 no necesitan la base, y T26 a T28 pueden ir a la
vez que la solicitud 1, en otra rama.

**Desde el 22-dic-2026, solo T12 a T14 y T26 a T28 se pueden empezar.** Las demás esperan
que la fundadora diga en qué base vive la contraseña (`especificacion.md`, «Dudas»), y
algunas, además, a la ficha (el plan, «En qué base vive»). Con su respuesta se corrigen
aquí antes de construirlas: hoy están escritas para una sola base.

Lo que esperan de «Dar acceso por invitación», además de su solicitud 1: T18 y T20,
su solicitud 2 (`paquetes/correo`, el trabajo `enviar_correos` y la ruta de la
dueña), o el correo falso mientras tanto; T32, su `/acceso` (su T34); y T34, su
pestaña del equipo (su T40).

## Solicitud 1: la base y el servidor

- [ ] T1 Las pruebas de las tablas de la cuenta, que fallan. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: fallan por lo que falta: «la base no guarda una contraseña en claro», «una cuenta tiene una sola contraseña vigente y la anterior queda vacía», «un navegador reconocido para una cuenta no lo está para otra» y «la aplicación no lee las tablas nuevas».
- [ ] T2 La migración de `control.contrasena`, `control.navegador_reconocido` y `control.codigo_al_correo`; entran a `TABLAS_DE_CONTROL` y a BD-16, y en 02 la excepción de BD-09 para los sellos de quien todavía no tiene sesión. Necesita: T1. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: T1 pasa, el verificador no tiene faltas, y el candado y la foto están rehechos.
- [ ] T3 Los números como datos: las claves de «Las claves» del plan en `identidad.regla` y en `identidad.tope_de_cupo` con su fecha, e `identidad.rol.pide_codigo_en_navegador_nuevo`, releyendo antes en su fuente lo que se cita de NIST, OWASP y Supabase Auth. Necesita: T2. Cumple: RNF-CFG-01, RF-NEG-02.
  Hecho cuando: pasan «RNF-CFG-01: un tope sin fecha o con una espera menor que su ventana lo rechaza la base», «sembrar dos veces no cambia nada» y «RF-NEG-02: de fábrica solo el dueño pide código», y las filas dicen lo mismo que el «De fábrica» de RF-NEG-02.
- [ ] T4 `control.cupo_usado`, que entra a `TABLAS_DE_CONTROL` y a BD-16, y la puerta interna que cuenta y frena. Necesita: T3. Cumple: RF-NEG-02.
  Hecho cuando: pasan «al quinto fallo espera 15 minutos desde ese fallo», «a los 100 fallos en un día espera hasta el día siguiente», «una dirección de internet espera tras 30 fallos en 5 minutos o 200 en un día», «un tope nuevo rige desde su fecha» y «la llave guardada es una huella de 32 bytes, nunca el correo».
- [ ] T5 El cupo de correos del día en la bandeja de «Dar acceso»: lo enviado por día UTC, la reserva para códigos y el aviso. Necesita: T3. Cumple: RF-NEG-02, RNF-CFG-01.
  Hecho cuando: pasan «con el día lleno menos la reserva, una invitación espera al día siguiente y un código sale», «la parte cifrada de un código se vacía al enviarse o al vencer» y «pasado el aviso, la bandeja lo dice».
- [ ] T6 `identidad.empezar_entrada` e `identidad.terminar_entrada`, con la llave del portero del sistema y el candado por cuenta. Necesita: T4. Cumple: RF-NEG-02.
  Hecho cuando: pasan «tras 5 que no coinciden, un correo con cuenta y uno sin ella esperan igual», «desde un navegador conocido no la alcanza el freno del correo, sí el suyo», «con la llave de Talento no abre» y «sin cuenta o solo con Google responde igual, sin huella».
- [ ] T7 Quién pide el código. Necesita: T6. Cumple: RF-NEG-02.
  Hecho cuando: pasan «el vendedor entra sin código», «dueña en uno y vendedora en otro, con código», «dueña solo de un negocio sin el sistema, sin código» y «confirmado hace 29 días no lo pide, a los 31 sí».
- [ ] T8 El código en la base: crear, reusar, reemplazar, la espera, los topes, dejarlo cifrado en la bandeja y confirmar en una sentencia. Necesita: T5, T7. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: pasan «RNF-SEG-03: un código vencido no abre», «RF-NEG-02: un código usado o reemplazado no abre», «al quinto intento ni el correcto abre», «el código de un navegador no sirve en otro», «pasado el tope del correo no se encola otro» y «pasados 10 códigos por hora desde una dirección no se encola otro».
- [ ] T9 `identidad.cambiar_contrasena_con_codigo`, `credencial_verificada_en` y el disparador de la sesión. Necesita: T8. Cumple: RF-NEG-02.
  Hecho cuando: pasan «recuperar cierra las sesiones de los dos sistemas», «los demás navegadores vuelven a pedir código», «una sesión verificada con la contraseña vieja no nace» y «quien solo tenía Google queda con contraseña y su Google sigue entrando».
- [ ] T10 `identidad.crear_cuenta_desde_invitacion`. Necesita: T9. Cumple: RF-NEG-01, RF-NEG-02.
  Hecho cuando: pasan «con una invitación vigente nace la cuenta con el nombre que escribió, su contraseña y el navegador confirmado», «vencida, usada o cancelada no crea nada», «si el correo ya tiene cuenta, se le suma la contraseña y no nace otra», «si esa cuenta ya tiene contraseña, el enlace no la reemplaza», «un nombre vacío no pasa» y «la invitación sigue pendiente hasta que nace el negocio».
- [ ] T11 Las carreras en PostgreSQL real. Necesita: T10. Cumple: RF-NEG-02.
  Hecho cuando: con Testcontainers, cien vueltas de cada una pasan: «dos confirmaciones del mismo código, una sesión», «diez fallos a la vez frenan desde el quinto», «dos pedidos a la vez, un correo», «la contraseña vieja mientras se recupera no deja sesión viva», «dos creaciones desde la misma invitación, una cuenta» y «crear desde la invitación mientras se cancela o vence, una sola situación».
- [ ] T12 La contraseña en el servidor: normalizar, contar, frases, scrypt, cifrar y comparar, con la frase de ejemplo en el catálogo. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: pasan «15 con espacios valen y 14 no», «la ñ escrita de dos formas da la misma huella», «129 no se acepta y nunca se corta», «la frase de ejemplo del catálogo, con mayúsculas o un punto, no vale» y «la huella copiada a otra cuenta no abre».
- [ ] T13 El revisor de robadas: Pwned Passwords, uno falso y uno apagado, y su lugar en la lista de quién recibe datos. Cumple: RNF-SEG-03, RNF-PRI-03.
  Hecho cuando: pasan «RNF-SEG-03: una contraseña de la lista se rechaza», «solo salen cinco letras, con relleno», «si no responde a tiempo, no se guarda nada» y «RNF-PRI-03: la lista de quién recibe datos lo nombra, con su país».
- [ ] T14 Las huellas, el código parejo, la cookie del navegador y las dos llaves del entorno. Cumple: RF-NEG-02.
  Hecho cuando: pasan «el código sale parejo de 000000 a 999999», «una IPv6 cuenta por su /64», «la cookie lleva __Host-, HttpOnly, Secure y SameSite» y «sin una llave el servidor no arranca y dice cuál».
- [ ] T15 El complemento: `POST /api/auth/correo/entrar` sin código, con las claves de sus errores. Necesita: T6, T12, T14. Cumple: RF-NEG-02, EX-04.
  Hecho cuando: pasan «el vendedor entra y su sesión es del sistema, con su vencimiento y sin renovarse», «una contraseña equivocada responde no coinciden» y «la contraseña no sale en ningún registro ni como parámetro de la base».
- [ ] T16 El navegador nuevo: `entrar` con código, `confirmar` y `pedir-codigo` para el navegador, con las claves de sus errores. Necesita: T8, T15. Cumple: RF-NEG-02.
  Hecho cuando: pasan «sin el código no entra», «al día siguiente no se le pide», «otra dueña en el mismo navegador pide el suyo» y «recargar no manda otro correo».
- [ ] T17 Recuperar y crear: `pedir-codigo` para la contraseña y `contrasena`, con las claves de sus errores. Necesita: T9, T13, T16. Cumple: RF-NEG-02, RF-NEG-01.
  Hecho cuando: pasan «RF-NEG-02: con Google apagado, quien entró con Google pide código, elige su contraseña y entra», «recuperar cierra lo demás y encola un solo aviso» y «robada o sin revisar, el código no se gasta».
- [ ] T18 `POST /api/acceso/contrasena`: crear el acceso con contraseña desde la invitación, con las claves de sus errores. Necesita: T10, T13, T17. Cumple: RF-NEG-01, RF-NEG-02.
  Hecho cuando: pasan «con el enlace vigente nace la cuenta y su sesión del sistema sin otro código, y sigue a nacer su negocio», «si la cuenta ya tiene contraseña, el enlace no la reemplaza y la pantalla ofrece entrar o recuperarla», «un enlace que no vale responde igual que en ver» y «robada o sin revisar no crea nada».
- [ ] T19 No decir quién tiene cuenta: la huella de relleno y el tiempo mínimo. Necesita: T17. Cumple: RF-NEG-02.
  Hecho cuando: pasa «con cuenta, sin cuenta y solo con Google: misma respuesta, y en 30 intentos las medianas no se separan más del margen».
- [ ] T20 Los correos, con sus claves en el catálogo: el código sale al responder y la bandeja lo reintenta; el aviso de contraseña nueva o cambiada; y el correo no disponible. Necesita: T5, T17. Cumple: RF-NEG-02, RNF-PRI-03.
  Hecho cuando: pasan «el código sale sin esperar la vuelta de los trabajos», «si Resend falla, la bandeja lo reintenta y sale una sola vez», «el correo dice el navegador, la hora y qué hacer si no fue ella», «el aviso sale una vez aunque se repita el op_id», «con el correo caído o el cupo de códigos lleno, la misma respuesta para cualquier correo, con Google» y «RNF-PRI-03: la lista dice que Resend recibe los códigos y los avisos».
- [ ] T21 `GET /api/entrada` con los números, y los conteos sin persona. Necesita: T15. Cumple: RNF-CFG-01, RF-NEG-02.
  Hecho cuando: pasan «cambiar el largo en la base cambia lo que responde» y «cada resultado suma uno en su día, sin decir de quién».
- [ ] T22 Talento no cambia, y `account_not_linked` en el sistema, con su texto en el catálogo. Necesita: T15. Cumple: RF-NEG-01.
  Hecho cuando: pasan «en Talento las rutas de la contraseña responden 404» y «en el sistema, quien tiene contraseña y toca Google vuelve con su texto», y todas las pruebas de Talento pasan sin tocarlas.
- [ ] T23 La huella y el envío en el motor. Necesita: T12, T20. Cumple: RF-NEG-02.
  Hecho cuando: en la imagen del motor pasan «una huella cabe en su CPU y cuatro a la vez en su memoria» y «el envío después de responder termina». Si no pasan, el plan se corrige en su propia solicitud antes de seguir.
- [ ] T24 La limpieza y el olvido: el trabajo diario, y BD-05, BD-14 y BD-18 cambiados a la vista, con la excepción cerrada en la revisión del verificador. Necesita: T11. Cumple: RF-NEG-02.
  Hecho cuando: pasan «un cupo vencido se borra y uno vigente no», «ningún otro rol ni otra tabla borra», «un código de hace 31 días queda vacío y eliminado», «un navegador con sus dos fechas vencidas queda vacío y eliminado» y «olvidar a la persona vacía su contraseña, sus navegadores y sus códigos».
- [ ] T25 La página de identidad, 02 y el aviso de privacidad. Necesita: T22, T24. Cumple: RNF-PRI-03, RF-NEG-02.
  Hecho cuando: `identidad.md` dice la decisión 10 con su «Se rompe si», el aviso sube de versión con su prueba de huella, y `pnpm verificar` pasa.

## Solicitud 2: la web

- [ ] T26 `CampoDeContrasena`. Cumple: EX-18, RF-NEG-02.
  Hecho cuando: sus historias cubren ver, mayúsculas, lo que falta y el error; axe pasa de noche y de día; el botón de ver mide 48 px y no envía el formulario; y el lector no repite cada letra.
- [ ] T27 `CampoDeCodigo`. Cumple: EX-18, RF-NEG-02.
  Hecho cuando: pegar «123 456» o «123-456» deja 123456, lleva `one-time-code` y numérico, y el largo llega como dato.
- [ ] T28 `Separador` y la espera del `Boton`. Cumple: EX-10, EX-18.
  Hecho cuando: el separador se lee como uno, y la espera dice cuánto falta y se anuncia solo al empezar y al terminar.
- [ ] T29 `/entrar` con correo y contraseña bajo Google, con sus textos. Necesita: T15, T26, T28. Cumple: RF-NEG-02, EX-10, EX-12.
  Hecho cuando: Playwright cubre entrar sin código, no coinciden con el correo en su sitio, frenada con recuperar, el gestor de contraseñas que la ofrece y un solo botón ámbar.
- [ ] T30 El paso del código, con sus textos. Necesita: T16, T27, T29. Cumple: RF-NEG-02, EX-12.
  Hecho cuando: cubre pegar, otro tras la espera, uno vencido, «atrás» con el correo en su sitio y recargar sin perder el paso.
- [ ] T31 Recuperar y crear su contraseña, con sus textos. Necesita: T17, T30. Cumple: RF-NEG-02, RNF-SEG-03, EX-12.
  Hecho cuando: cubre lo que falta, robada, revisor caído con lo escrito en su sitio, un código equivocado que no borra la contraseña nueva, y entrar al final.
- [ ] T32 Crear el acceso con contraseña en `/acceso`, con sus textos: «¿Cómo se llama?» y la contraseña, debajo de Google. Necesita: T18, T26, T31. Cumple: RF-NEG-01, RF-NEG-02, EX-12.
  Hecho cuando: Playwright cubre «crea su acceso con su nombre y su contraseña, no se le pide código y sigue al nombre de su negocio», «robada o sin revisar no pierde lo escrito» y «si ya tiene contraseña, le ofrece entrar o recuperarla».
- [ ] T33 Google y el correo caídos, con sus textos. Necesita: T20, T31. Cumple: RF-NEG-01, EX-04.
  Hecho cuando: cubre Google que no responde con el correo en su sitio, quien tiene contraseña y toca Google, y el correo no disponible con Google a la mano.
- [ ] T34 El cupo de correos del día en la pestaña de accesos del equipo, con sus textos. Necesita: T20. Cumple: RF-TAL-25, EX-04.
  Hecho cuando: Playwright cubre, en pruebas nombradas «RF-TAL-25: …», «al pasar el aviso del día, la pestaña lo dice» y «una invitación que no cupo dice que sale mañana».
- [ ] T35 La revisión de los textos de la entrada, de los errores y de los correos, ya en el catálogo, con la skill `textos`. Necesita: T32, T33, T34. Cumple: RNF-USA-01, EX-04.
  Hecho cuando: pasa «RNF-USA-01: ningún texto de la entrada dice clave», las pruebas de palabras siguen pasando, y cada error dice qué pasó y qué hacer.
- [ ] T36 Teclado, lector, noche y día, 375 y 1280, Chrome y Edge. Necesita: T35. Cumple: EX-18, EX-10.
  Hecho cuando: axe no tiene faltas en cada paso y modo, todo se usa con el teclado, el foco va al título de cada paso, y la revisión de pantallas no deja nada grave.
- [ ] T37 La guía de la entrada, con la medida de la brújula. Necesita: T36. Cumple: RF-NEG-02.
  Hecho cuando: `aplicaciones/web/LEEME.md` dice cómo probar la entrada con el correo falso, y anota cuántas de cinco personas sin contexto crearon su contraseña y entraron solas, o dice que todavía no se midió.
