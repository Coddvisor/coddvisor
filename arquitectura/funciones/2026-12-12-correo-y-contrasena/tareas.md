# Correo y contraseña

Autor: DR
Fecha: 2026-12-12

T1 empieza cuando este plan, la solicitud 1 de «Entrar con Google» y la solicitud 1
de «Dar acceso por invitación» están en `main`. Cada tarea empieza por la prueba que
falla. T1 a T25 son la solicitud 1 (la base y el servidor) y T26 a T37, la solicitud
2 (la web). T12 a T14 no necesitan la base, y T26 a T29 pueden ir a la vez que la
solicitud 1, en otra rama.

Lo que esperan de «Dar acceso por invitación», además de su solicitud 1: T18 y T20,
su solicitud 2 (`paquetes/correo`, el trabajo `enviar_correos` y la ruta de la
dueña), o el correo falso mientras tanto; T33, su `/acceso` (su T34); y T35, su
pestaña del equipo (su T40).

## Solicitud 1: la base y el servidor

- [ ] T1 Las pruebas de las tablas de la cuenta, que fallan. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: fallan por lo que falta «la base no guarda una contraseña en claro», «una cuenta tiene una sola contraseña vigente y la anterior queda vacía», «un navegador reconocido para una cuenta no lo está para otra» y «la aplicación no lee las tablas nuevas».
- [ ] T2 La migración de `control.contrasena`, `control.navegador_reconocido` y `control.codigo_al_correo`; entran a `TABLAS_DE_CONTROL` y a BD-16. Necesita: T1. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: T1 pasa, el verificador no tiene faltas, y el candado y la foto están rehechos.
- [ ] T3 Los números como datos: las filas de `identidad.regla` (con el cupo de correos del día y su reserva para códigos), `identidad.rol.pide_codigo_en_navegador_nuevo` e `identidad.tope_de_cupo` con su fecha, releyendo antes en su fuente lo que se cita de NIST, OWASP y Supabase Auth. Necesita: T2. Cumple: RNF-CFG-01, RF-NEG-02.
  Hecho cuando: pasan «RNF-CFG-01: un tope sin fecha o con una espera menor que su ventana lo rechaza la base», «sembrar dos veces no cambia nada» y «RF-NEG-02: de fábrica solo el dueño pide código», y las filas dicen lo mismo que el «De fábrica» de RF-NEG-02.
- [ ] T4 `control.cupo_usado` y la puerta interna que cuenta y frena. Necesita: T3. Cumple: RF-NEG-02.
  Hecho cuando: pasan «al quinto fallo espera 15 minutos desde ese fallo», «a los 100 fallos en un día espera hasta el día siguiente», «un tope nuevo rige desde su fecha» y «la llave guardada es una huella de 32 bytes, nunca el correo».
- [ ] T5 La bandeja de «Dar acceso» suma la clase del correo, la cuenta a quien va y la parte cifrada, y el cupo del día guarda la reserva para códigos. Necesita: T3. Cumple: RF-NEG-02, RNF-CFG-01.
  Hecho cuando: pasan «la parte cifrada se vacía al enviarse o al vencer el código», «la aplicación no lee la parte cifrada» y «con el día lleno menos la reserva, una invitación espera al día siguiente y un código sale».
- [ ] T6 `identidad.empezar_entrada` e `identidad.terminar_entrada`, con la llave del portero del sistema y el candado por cuenta. Necesita: T4. Cumple: RF-NEG-02.
  Hecho cuando: pasan «tras 5 que no coinciden, un correo con cuenta y uno sin ella esperan igual», «desde un navegador conocido no la alcanza el freno del correo, sí el suyo», «con la llave de Talento no abre» y «sin cuenta o solo con Google responde igual, sin huella».
- [ ] T7 Quién pide el código. Necesita: T6. Cumple: RF-NEG-02.
  Hecho cuando: pasan «el vendedor entra sin código», «dueña en uno y vendedora en otro, con código», «dueña solo de un negocio sin el sistema, sin código» y «confirmado hace 29 días no lo pide, a los 31 sí».
- [ ] T8 El código en la base: crear, reusar, reemplazar, la espera, los topes, dejarlo cifrado en la bandeja y confirmar en una sentencia. Necesita: T5, T7. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: pasan «RNF-SEG-03: un código vencido no abre», «RF-NEG-02: un código usado o reemplazado no abre», «al quinto intento ni el correcto abre», «el código de un navegador no sirve en otro» y «pasado el tope no se encola otro».
- [ ] T9 `identidad.cambiar_contrasena_con_codigo`, `credencial_verificada_en` y el disparador de la sesión. Necesita: T8. Cumple: RF-NEG-02.
  Hecho cuando: pasan «recuperar cierra las sesiones de los dos sistemas», «los demás navegadores vuelven a pedir código», «una sesión verificada con la contraseña vieja no nace» y «quien solo tenía Google queda con contraseña y su Google sigue entrando».
- [ ] T10 `identidad.crear_cuenta_desde_invitacion`. Necesita: T9. Cumple: RF-NEG-01, RF-NEG-02.
  Hecho cuando: pasan «con una invitación vigente nace la cuenta con el nombre que escribió, su contraseña y el navegador confirmado», «vencida, usada o cancelada no crea nada», «si el correo ya tiene cuenta, se le suma la contraseña y no nace otra», «un nombre vacío no pasa» y «la invitación sigue pendiente hasta que nace el negocio».
- [ ] T11 Las carreras en PostgreSQL real. Necesita: T10. Cumple: RF-NEG-02.
  Hecho cuando: con Testcontainers, cien vueltas de cada una pasan: «dos confirmaciones del mismo código, una sesión», «diez fallos a la vez frenan desde el quinto», «dos pedidos a la vez, un correo», «la contraseña vieja mientras se recupera no deja sesión viva» y «dos creaciones desde la misma invitación, una cuenta».
- [ ] T12 La contraseña en el servidor: normalizar, contar, frases, scrypt, cifrar y comparar. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: pasan «15 con espacios valen y 14 no», «la ñ escrita de dos formas da la misma huella», «129 no se acepta y nunca se corta», «la frase de ejemplo del catálogo, con mayúsculas o un punto, no vale» y «la huella copiada a otra cuenta no abre».
- [ ] T13 El revisor de robadas: Pwned Passwords, uno falso y uno apagado, y su lugar en la lista de quién recibe datos. Cumple: RNF-SEG-03, RNF-PRI-03.
  Hecho cuando: pasan «RNF-SEG-03: una contraseña de la lista se rechaza», «solo salen cinco letras, con relleno», «si no responde a tiempo, no se guarda nada» y «RNF-PRI-03: la lista de quién recibe datos lo nombra, con su país».
- [ ] T14 Las huellas, el código parejo, la cookie del navegador y las dos llaves del entorno. Cumple: RF-NEG-02.
  Hecho cuando: pasan «el código sale parejo de 000000 a 999999», «una IPv6 cuenta por su /64», «la cookie lleva __Host-, HttpOnly, Secure y SameSite» y «sin una llave el servidor no arranca y dice cuál».
- [ ] T15 El complemento: `POST /api/auth/correo/entrar` sin código. Necesita: T6, T12, T14. Cumple: RF-NEG-02, EX-04.
  Hecho cuando: pasan «el vendedor entra y su sesión es del sistema, con su vencimiento y sin renovarse», «una contraseña equivocada responde no coinciden» y «la contraseña no sale en ningún registro ni como parámetro de la base».
- [ ] T16 El navegador nuevo: `entrar` con código, `confirmar` y `pedir-codigo` para el navegador. Necesita: T8, T15. Cumple: RF-NEG-02.
  Hecho cuando: pasan «sin el código no entra», «al día siguiente no se le pide», «otra dueña en el mismo navegador pide el suyo» y «recargar no manda otro correo».
- [ ] T17 Recuperar y crear: `pedir-codigo` para la contraseña y `contrasena`. Necesita: T9, T13, T16. Cumple: RF-NEG-02, RF-NEG-01.
  Hecho cuando: pasan «RF-NEG-02: con Google apagado, quien entró con Google pide código, elige su contraseña y entra», «recuperar cierra lo demás y encola un solo aviso» y «robada o sin revisar, el código no se gasta».
- [ ] T18 `POST /api/acceso/contrasena`: crear el acceso con contraseña desde la invitación. Necesita: T10, T13, T17. Cumple: RF-NEG-01, RF-NEG-02.
  Hecho cuando: pasan «con el enlace vigente nace la cuenta y su sesión del sistema sin otro código, y sigue a nacer su negocio», «con el enlace ya usado para eso no se acepta otra vez», «un enlace que no vale responde igual que en ver» y «robada o sin revisar no crea nada».
- [ ] T19 No decir quién tiene cuenta: la huella de relleno y el tiempo mínimo. Necesita: T17. Cumple: RF-NEG-02.
  Hecho cuando: pasa «con cuenta, sin cuenta y solo con Google: misma respuesta, y en 30 intentos las medianas no se separan más del margen».
- [ ] T20 Los correos: el código sale al responder y la bandeja lo reintenta; el aviso de contraseña nueva o cambiada; y el correo no disponible. Necesita: T5, T17. Cumple: RF-NEG-02, RNF-PRI-03.
  Hecho cuando: pasan «el código sale sin esperar la vuelta de los trabajos», «si Resend falla, la bandeja lo reintenta y sale una sola vez», «el correo dice el navegador, la hora y qué hacer si no fue ella», «el aviso sale una vez aunque se repita el op_id», «con el correo caído o el cupo de códigos lleno, la misma respuesta para cualquier correo, con Google» y «RNF-PRI-03: la lista dice que Resend recibe los códigos y los avisos».
- [ ] T21 `GET /api/entrada` con los números, y los conteos sin persona. Necesita: T15. Cumple: RNF-CFG-01, RF-NEG-02.
  Hecho cuando: pasan «cambiar el largo en la base cambia lo que responde» y «cada resultado suma uno en su día, sin decir de quién».
- [ ] T22 Talento no cambia, y `account_not_linked` en el sistema. Necesita: T15. Cumple: RF-NEG-01.
  Hecho cuando: pasan «en Talento las rutas de la contraseña responden 404» y «en el sistema, quien tiene contraseña y toca Google vuelve con su texto», y todas las pruebas de Talento pasan sin tocarlas.
- [ ] T23 La huella y el envío en el motor. Necesita: T12, T20. Cumple: RF-NEG-02.
  Hecho cuando: en la imagen del motor pasan «una huella cabe en su CPU y cuatro a la vez en su memoria» y «el envío después de responder termina». Si no pasan, el plan se corrige en su propia solicitud antes de seguir.
- [ ] T24 La limpieza y el olvido, con BD-05 y BD-18 cambiados a la vista. Necesita: T11. Cumple: RF-NEG-02.
  Hecho cuando: pasan «un cupo vencido se borra y uno vigente no», «un código de hace 31 días queda vacío y eliminado» y «olvidar a la persona vacía su contraseña, sus navegadores y sus códigos».
- [ ] T25 La página de identidad, 02 y el aviso de privacidad. Necesita: T22, T24. Cumple: RNF-PRI-03, RF-NEG-02.
  Hecho cuando: `identidad.md` dice la decisión 10 con su «Se rompe si», el aviso sube de versión con su prueba de huella, y `pnpm verificar` pasa.

## Solicitud 2: la web

- [ ] T26 Los textos de la entrada, de crear el acceso con contraseña, de los errores y de los correos. Cumple: RNF-USA-01, EX-04.
  Hecho cuando: pasa «RNF-USA-01: ningún texto de la entrada dice clave» y las pruebas de palabras siguen pasando.
- [ ] T27 `CampoDeContrasena`. Cumple: EX-18, RF-NEG-02.
  Hecho cuando: sus historias cubren ver, mayúsculas, lo que falta y el error; axe pasa de noche y de día; el botón de ver mide 48 px y no envía el formulario; y el lector no repite cada letra.
- [ ] T28 `CampoDeCodigo`. Cumple: EX-18, RF-NEG-02.
  Hecho cuando: pegar «123 456» o «123-456» deja 123456, lleva `one-time-code` y numérico, y el largo llega como dato.
- [ ] T29 `Separador` y la espera del `Boton`. Cumple: EX-10, EX-18.
  Hecho cuando: el separador se lee como uno, y la espera dice cuánto falta y se anuncia solo al empezar y al terminar.
- [ ] T30 `/entrar` con correo y contraseña bajo Google. Necesita: T15, T26, T27, T29. Cumple: RF-NEG-02, EX-10, EX-12.
  Hecho cuando: Playwright cubre entrar sin código, no coinciden con el correo en su sitio, frenada con recuperar, el gestor de contraseñas que la ofrece y un solo botón ámbar.
- [ ] T31 El paso del código. Necesita: T16, T28, T30. Cumple: RF-NEG-02, EX-12.
  Hecho cuando: cubre pegar, otro tras la espera, uno vencido, «atrás» con el correo en su sitio y recargar sin perder el paso.
- [ ] T32 Recuperar y crear su contraseña. Necesita: T17, T31. Cumple: RF-NEG-02, RNF-SEG-03, EX-12.
  Hecho cuando: cubre lo que falta, robada, revisor caído con lo escrito en su sitio, un código equivocado que no borra la contraseña nueva, y entrar al final.
- [ ] T33 Crear el acceso con contraseña en `/acceso`: «¿Cómo se llama?» y la contraseña, debajo de Google. Necesita: T18, T27, T32. Cumple: RF-NEG-01, RF-NEG-02, EX-12.
  Hecho cuando: Playwright cubre «crea su acceso con su nombre y su contraseña, no se le pide código y sigue al nombre de su negocio», «robada o sin revisar no pierde lo escrito» y «con el mismo enlace no se acepta otra vez».
- [ ] T34 Google y el correo caídos. Necesita: T20, T32. Cumple: RF-NEG-01, EX-04.
  Hecho cuando: cubre Google que no responde con el correo en su sitio, quien tiene contraseña y toca Google, y el correo no disponible con Google a la mano.
- [ ] T35 El cupo de correos del día en la pestaña del equipo. Necesita: T20. Cumple: RF-NEG-01, EX-04.
  Hecho cuando: Playwright cubre «al pasar el 80 % del día, la pestaña lo dice» y «una invitación que no cupo dice que sale mañana».
- [ ] T36 Teclado, lector, noche y día, 375 y 1280, Chrome y Edge. Necesita: T33, T34, T35. Cumple: EX-18, EX-10.
  Hecho cuando: axe no tiene faltas en cada paso y modo, todo se usa con el teclado, el foco va al título de cada paso, y la revisión de pantallas no deja nada grave.
- [ ] T37 La guía y las cinco personas. Necesita: T36. Cumple: RNF-USA-01.
  Hecho cuando: `aplicaciones/web/LEEME.md` dice cómo probar la entrada con el correo falso y anota a cinco personas sin contexto, de las que cuatro crean su contraseña y entran solas. Si no se midió, lo dice y la tarea queda sin marcar.
