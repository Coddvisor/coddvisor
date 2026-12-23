# Correo y contraseña

Autor: DR
Fecha: 2026-12-12

T1 empieza cuando este plan está en `main`; la solicitud 1 de «Entrar con Google», que
también necesita, ya está. Cada tarea empieza por la prueba que falla, y cada clave del
catálogo de textos entra en la tarea que la usa primero, porque la revisión del catálogo
frena una clave que se usa y no existe, y una que existe y nadie usa. T26 a T28 pueden ir
a la vez que las de la base, en otra rama.

**La contraseña vive solo en la base del ERP** (22-dic-2026; `especificacion.md`,
«Dudas»). Las 31 tareas que esperaban esa respuesta quedan así:

| | Tareas | Esperan a |
|---|---|---|
| **Libres** (20) | T1 a T9, T11, T15 a T17, T19, T21 a T25 y T34, que se suman a T12 a T14 y T26 a T28, que ya lo estaban | Nadie. T15 necesita las pruebas del servidor del sistema sobre la base del ERP: las pasa la T9 de «Abrir y cerrar la caja» o, si llega antes, T15 |
| **Esperan a otro plan, y no a la ficha** (9) | T20 | «Dar acceso por invitación», solo por `paquetes/correo` (sus T21 a T23), que se puede hacer ya |
| | T29, T30, T31, T33 y T35 a T37 | La pantalla `/entrar`, que trae la T24 de «Entrar con Google». T33, además, a T20, y T35, al aviso de privacidad de la T26 de «Entrar con Google» |
| | T10 | Las T13 y T14 de «Dar acceso por invitación» |
| **Esperan a la ficha** (2) | T18 y T32 | Los pasos 9 y 12 de `../../propuestas/bases-por-producto.md`, y de «Dar acceso», la T28 (T18) y las T34 y T35 (T32) |

Las solicitudes son tres (el plan, «En qué solicitudes va»). La 1 lleva solo tareas libres y
se puede unir entera: T1 a T9, T11 a T17, T19, T21 a T25 y T34. La 2: T20, T26 a T31, T33 y
T35 a T37. La 3: T10, T18 y T32.

**T23 va apenas termine T12.** Mide si la contraseña cabe en el motor. Si no cabe, cambia
cómo se guarda, y conviene saberlo antes de construir encima. (Cambio del 22-dic-2026: antes
esperaba además a los correos.)

**Dónde van las migraciones:** en `paquetes/base/migraciones-gestion/`, salvo la columna de
`control.sesion`, `identidad.cerrar_sesiones_de` (T9), los resultados de
`control.entrada_por_dia` (T21) y los permisos de T5, T6 y T10, que van en
`migraciones-comun/`, y T10, en `migraciones-talento-comunidad/`. Las que tocan la base se prueban con
`baseMigrada("gestion")`, y T10 con la pública (el plan, «En qué base vive»).

## Solicitud 1: la base y el servidor

T10 y T18 son de la solicitud 3, y T20, de la 2.

- [ ] T1 Las pruebas de las tablas de la cuenta, que fallan. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: fallan por lo que falta: «la base no guarda una contraseña en claro», «una cuenta tiene una sola contraseña vigente y la anterior queda vacía», «un navegador reconocido para una cuenta no lo está para otra» y «la aplicación no lee las tablas nuevas».
- [ ] T2 La migración de `control.contrasena`, `control.navegador_reconocido` y `control.codigo_al_correo`; entran a `TABLAS_DE_CONTROL` y a BD-16, a `DESTINOS` y a la regla 6 de BD-15 como del ERP, y en 02 la excepción de BD-09 para los sellos de quien todavía no tiene sesión. Necesita: T1. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: T1 pasa, «la base pública no tiene ninguna de las tres» pasa, el verificador no tiene faltas, y el candado y la foto están rehechos.
- [ ] T3 Los números como datos, en catálogos del ERP: las claves de «Las claves» del plan en `identidad.regla_de_entrada` y en `identidad.tope_de_cupo` con su fecha, y `identidad.rol_sin_codigo`, releyendo antes en su fuente lo que se cita de NIST, OWASP y Supabase Auth. Necesita: T2. Cumple: RNF-CFG-01, RF-NEG-02.
  Hecho cuando: pasan «RNF-CFG-01: un tope sin fecha o con una espera menor que su ventana lo rechaza la base», «sembrar dos veces no cambia nada», «RF-NEG-02: de fábrica solo el dueño pide código» y «RF-NEG-02: un rol nuevo que nadie anotó pide código», y las filas dicen lo mismo que el «De fábrica» de RF-NEG-02, salvo el cupo de correos, que es del proveedor y no de la regla.
- [ ] T4 `control.cupo_usado`, que entra a `TABLAS_DE_CONTROL` y a BD-16, y la puerta interna que cuenta y frena. Necesita: T3. Cumple: RF-NEG-02.
  Hecho cuando: pasan «al quinto fallo espera 15 minutos desde ese fallo», «a los 100 fallos en un día espera hasta el día siguiente», «una dirección de internet espera tras 30 fallos en 5 minutos o 200 en un día», «un tope nuevo rige desde su fecha» y «la llave guardada es una huella de 32 bytes, nunca el correo».
- [ ] T5 La bandeja del ERP, `control.envio_de_la_entrada`, que entra a `TABLAS_DE_CONTROL` y a BD-16, con sus puertas (el plan, «Las rutas y las puertas») y su cupo por el día UTC en que sale; y antes, en una común, el permiso para que los trabajos usen el esquema `identidad`. Necesita: T3. Cumple: RF-NEG-02, RNF-CFG-01.
  Hecho cuando: pasan «con el cupo del día lleno no se encola otro código», «pasado el 80 %, el aviso de contraseña cambiada toma un lugar de mañana, y un código sale hoy», «Su tienda está lista sale una sola vez por cuenta, también después de vaciarse, y solo a quien no tiene Google ni contraseña», «ese correo no espera por el 80 %, con el día lleno toma un lugar de mañana, y si no salió se vuelve a poner por enviar», «lo que se reintenta otro día cuenta en ese día», «la parte cifrada y el id de Resend se vacían al terminar o al vencer», «la bandeja no guarda el correo de nadie», «solo el servidor de la entrada y los trabajos toman un envío» y «pasado el aviso, la bandeja lo dice».
- [ ] T6 `identidad.empezar_entrada` e `identidad.terminar_entrada`, con la llave del portero del sistema y el candado por cuenta; y en una común, el permiso para que las puertas de identidad lean esa llave. Necesita: T4. Cumple: RF-NEG-02.
  Hecho cuando: pasan «tras 5 que no coinciden, un correo con cuenta y uno sin ella esperan igual», «desde un navegador conocido no la alcanza el freno del correo, sí el suyo», «con la llave de Talento no abre» y «sin cuenta o solo con Google responde igual, sin huella».
- [ ] T7 Quién pide el código, e `identidad.pedir_codigo_a_todos`. Necesita: T6. Cumple: RF-NEG-02.
  Hecho cuando: pasan «el vendedor entra sin código», «dueña en uno y vendedora en otro, con código», «dueña solo de un negocio sin el sistema, sin código», «confirmado hace 29 días no lo pide, a los 31 sí» y «después de pedir_codigo_a_todos, un vendedor lo pide la primera vez en cada navegador y no en cada entrada, y con una contraseña nueva ya no».
- [ ] T8 El código en la base: crear, reusar, reemplazar, la espera, los topes, dejarlo cifrado en la bandeja y confirmar en una sentencia; e `identidad.empezar_cambio`. Necesita: T5, T7. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: pasan «RNF-SEG-03: un código vencido no abre», «RF-NEG-02: un código usado o reemplazado no abre», «al quinto intento ni el correcto abre», «el código de un navegador no sirve en otro ni anula el suyo», «sin haber acertado la contraseña, el código para confirmar el navegador no nace», «con uno vencido o agotado se pide otro durante una hora desde que acertó, y pedirlo no la renueva», «con uno usado no se pide otro», «quien pidió un código puede elegir su contraseña durante los 10 minutos, no solo durante la espera», «el código guarda con qué contraseña se comprobó», «pasado el tope del correo no se encola otro» y «pasados 10 códigos por hora desde una dirección no se encola otro».
- [ ] T9 `identidad.cambiar_contrasena_con_codigo` y el disparador que revisa cómo entró cada sesión, que toma él mismo el candado de la cuenta. Antes, en su propio commit y en una migración común, `entro_con`, `credencial_id` e `identidad.cerrar_sesiones_de`, con la entrada con Google y `sesionDelSistema`, de las pruebas, diciendo «google», y con `control.sesion` y `control.entrada_por_dia` pasadas a lo común en `destinos.ts` y en la regla 6 de BD-15. Necesita: T8. Cumple: RF-NEG-02.
  Hecho cuando: pasan «recuperar cierra todas las sesiones del sistema en la misma transacción», «los demás navegadores vuelven a pedir código», «una sesión comprobada con una contraseña que ya no es la vigente no nace, aunque la comparación termine después del cambio», «una sesión que no dice cómo entró no nace en la base del ERP», «con contraseña y sin credencial, o con Google y con ella, la rechaza la tabla», «el disparador toma el candado aunque corra primero» y «quien solo tenía Google queda con contraseña y su Google sigue entrando», y la revisión de la deriva no tiene faltas.
- [ ] T10 `identidad.abrir_negocio_sin_google`, en el registro, y en una común, el permiso para que las puertas de identidad creen filas en `control.cuenta` y lo que dice la columna `tiene_correo_verificado`. Espera a las T13 y T14 de «Dar acceso». Cumple: RF-NEG-01.
  Hecho cuando: pasan «con una invitación vigente nacen en una transacción la cuenta, con el nombre que escribió, y su negocio, con el plan y la situación que eligió», «no nace ninguna sesión ni ninguna contraseña», «vencida o cancelada no crea nada», «si el correo ya tiene cuenta, no nace nada ni cambia nada de ella», «un nombre vacío no pasa» y «repetirla, con el mismo op_id o con otro, da el mismo negocio»; y, con Testcontainers, cien vueltas de «dos aperturas desde la misma invitación, una cuenta y un negocio» y «abrir mientras se cancela o vence, una sola situación».
- [ ] T11 Las carreras en PostgreSQL real. Necesita: T9. Cumple: RF-NEG-02.
  Hecho cuando: con Testcontainers, cien vueltas de cada una pasan: «dos confirmaciones del mismo código, una sesión», «diez fallos a la vez frenan desde el quinto», «dos pedidos a la vez, un correo», «dos cuentas distintas con un solo lugar en el cupo, un correo», «al responder y en la vuelta de los trabajos, sale una vez» y «la contraseña vieja mientras se recupera no deja sesión viva, ni directo ni por un código», con una pausa entre leer la huella y crear la sesión.
- [ ] T12 La contraseña en el servidor: normalizar, contar, frases, scrypt, cifrar y comparar, con la frase de ejemplo en el catálogo. Cumple: RF-NEG-02, RNF-SEG-03.
  Hecho cuando: pasan «15 con espacios valen y 14 no», «la ñ escrita de dos formas da la misma huella», «129 no se acepta y nunca se corta», «la frase de ejemplo del catálogo, con mayúsculas o un punto, no vale» y «la huella copiada a otra cuenta no abre».
- [ ] T13 El revisor de robadas: Pwned Passwords, uno falso y uno apagado, y su lugar en la lista de quién recibe datos. Cumple: RNF-SEG-03, RNF-PRI-03.
  Hecho cuando: pasan «RNF-SEG-03: una contraseña de la lista se rechaza», «solo salen cinco letras, con relleno», «si no responde a tiempo, no se guarda nada» y «RNF-PRI-03: la lista de quién recibe datos lo nombra, con su país».
- [ ] T14 Las huellas, el código parejo, la cookie del navegador y las dos llaves del entorno. Cumple: RF-NEG-02.
  Hecho cuando: pasan «el código sale parejo de 000000 a 999999», «una IPv6 cuenta por su /64», «la cookie lleva __Host-, HttpOnly, Secure y SameSite», «GET /api/entrada la pone si falta y no cambia la que hay» y «sin una llave el servidor no arranca y dice cuál».
- [ ] T15 El complemento: `POST /api/auth/correo/entrar` sin código, con las claves de sus errores. Necesita: T6, T12, T14. Cumple: RF-NEG-02, EX-04.
  Hecho cuando: pasan «el vendedor entra y su sesión es del sistema, con su vencimiento y sin renovarse», «una contraseña equivocada responde no coinciden» y «la contraseña no sale en ningún registro ni como parámetro de la base».
- [ ] T16 El navegador nuevo: `entrar` con código, `confirmar` y `pedir-codigo` para el navegador, con las claves de sus errores. Necesita: T8, T15. Cumple: RF-NEG-02.
  Hecho cuando: pasan «sin el código no entra», «al día siguiente no se le pide», «otra dueña en el mismo navegador pide el suyo», «recargar no manda otro correo» y «sin haber acertado la contraseña, pedir y confirmar un código no abre ninguna sesión».
- [ ] T17 Recuperar y crear: `pedir-codigo` para la contraseña y `contrasena`, con las claves de sus errores. Necesita: T9, T13, T16. Cumple: RF-NEG-02, RF-NEG-01.
  Hecho cuando: pasan «RF-NEG-02: con Google apagado, quien entró con Google pide código, elige su contraseña y entra», «recuperar cierra lo demás y encola un solo aviso», «sin haber pedido un código desde ese navegador no se consultan las robadas ni se calcula nada, y responde igual con cuenta y sin ella», «pasado el cupo de la dirección responde la espera», «repetir el op_id crea la sesión perdida solo en ese navegador y mientras el código seguiría vigente» y «robada o sin revisar, el código no se gasta».
- [ ] T18 `POST /api/acceso/sin-google`: abrir el negocio sin Google desde la invitación, en el servidor del registro que diga la ficha y con la misma función que `POST /api/acceso/{id}/negocio`, con las claves de sus errores. Espera a la ficha y a la T28 de «Dar acceso». Necesita: T10. Cumple: RF-NEG-01, EX-04.
  Hecho cuando: pasan «con el enlace vigente nace el negocio y la respuesta no trae ninguna sesión», «nace con el mismo plan y la misma situación que con Google, y con su origen anotado si «De dónde llega cada negocio» ya está», «el enlace que ya abrió su negocio responde el mismo, también con otro op_id», «si el correo ya tiene cuenta, 409 y cómo seguir, sin decir de qué es la cuenta», «un enlace que no vale responde igual que en ver» y «tiene el freno por dirección de internet».
- [ ] T19 No decir quién tiene cuenta: la huella de relleno y el tiempo mínimo. Necesita: T17. Cumple: RF-NEG-02.
  Hecho cuando: pasa «con cuenta, sin cuenta y solo con Google: misma respuesta, también al pedir dos códigos seguidos, y en 30 intentos las medianas no se separan más del margen».
- [ ] T20 Los correos de verdad, con sus claves en el catálogo: el código sale al responder y la bandeja lo reintenta; el aviso de contraseña nueva o cambiada; «Su tienda está lista»; y el correo no disponible. Espera a `paquetes/correo` (T21 a T23 de «Dar acceso»). Si la T31 de «Dar acceso» todavía no puso a Resend en la lista de quién recibe datos, lo pone esta. Necesita: T5, T17. Cumple: RF-NEG-02, RNF-PRI-03.
  Hecho cuando: pasan «el código sale sin esperar la vuelta de los trabajos», «si Resend falla, la bandeja lo reintenta y sale una sola vez», «el correo dice el navegador, la hora y qué hacer si no fue ella», «el asunto no lleva el código», «el aviso sale una vez aunque se repita el op_id», «Su tienda está lista lleva la dirección de la entrada, sin ningún pase, y si no salió se intenta otra vez al día siguiente», «con el correo caído o el cupo del día lleno, la misma respuesta para cualquier correo, con Google», «RNF-PRI-03: la lista dice que Resend recibe los códigos, los avisos, el navegador y la hora» y, en la imagen del motor, «el envío después de responder termina».
- [ ] T21 `GET /api/entrada` con los números, y los conteos sin persona, en una común con `-- contraer:`, porque cambia un candado. Necesita: T15. Cumple: RNF-CFG-01, RF-NEG-02.
  Hecho cuando: pasan «cambiar el largo en la base cambia lo que responde» y «cada resultado suma uno en su día, sin decir de quién».
- [ ] T22 Talento no cambia, y `account_not_linked` en el sistema, con su texto en el catálogo. Necesita: T15. Cumple: RF-NEG-01.
  Hecho cuando: pasan «en Talento las rutas de la contraseña responden 404, y su servidor arranca sin `CONTRASENAS_LLAVE`» y «en el sistema, quien tiene contraseña y toca Google vuelve con su texto», y todas las pruebas de Talento pasan sin tocarlas.
- [ ] T23 La huella en el motor, con un arranque de prueba si la función `gestion` (T4 de «La web se publica sola») todavía no está. Necesita: T12. Cumple: RF-NEG-02.
  Hecho cuando: en la imagen del motor pasa «una huella cabe en su CPU y cuatro a la vez en su memoria». Si no pasa, el plan se corrige en su propia solicitud antes de seguir.
- [ ] T24 La limpieza y el olvido: `identidad.limpiar_la_entrada` y su trabajo diario, con `-- contraer:` porque borra cupos; `identidad.olvidar_la_entrada`; y BD-05, BD-14 y BD-18 cambiados a la vista, con la excepción cerrada en la revisión del verificador. Que el trabajo corra solo es del paso 11, y que la ficha llame al olvido, del 12. Necesita: T11. Cumple: RF-NEG-02.
  Hecho cuando: pasan «un cupo vencido se borra y uno vigente no», «ningún otro rol ni otra tabla borra», «un código o un envío de hace 31 días queda vacío y eliminado», «un navegador con sus dos fechas vencidas queda vacío y eliminado» y «olvidar vacía la contraseña, los navegadores, los códigos y los envíos de esa cuenta, y de ninguna otra, y se niega si todavía tiene acceso»; y, con Testcontainers, cien vueltas de «quitarle el acceso y olvidarla mientras pide un código o cambia su contraseña no deja ningún dato suyo».
- [ ] T25 La página de identidad, 02 y el inventario de datos personales (RNF-PRI-06), si su revisión ya está en `main`. Necesita: T22, T24. Cumple: RNF-PRI-03, RF-NEG-02.
  Hecho cuando: `identidad.md` dice las decisiones 10 y 19 con su «Se rompe si», el inventario nombra las columnas nuevas, con cuánto se guardan y qué pasa al olvidar, y `pnpm verificar` pasa.

## Solicitud 2: los correos y la web

T32 es de la solicitud 3, y T34, de la 1.

- [ ] T26 `CampoDeContrasena`. Cumple: EX-18, RF-NEG-02.
  Hecho cuando: sus historias cubren ver, mayúsculas, lo que falta y el error; axe pasa de noche y de día; el botón de ver mide 48 px y no envía el formulario; y el lector no repite cada letra.
- [ ] T27 `CampoDeCodigo`. Cumple: EX-18, RF-NEG-02.
  Hecho cuando: pegar «123 456» o «123-456» deja 123456, lleva `one-time-code` y numérico, y el largo llega como dato.
- [ ] T28 `Separador` y la espera del `Boton`. Cumple: EX-10, EX-18.
  Hecho cuando: el separador se lee como uno, y la espera dice cuánto falta y se anuncia solo al empezar y al terminar.
- [ ] T29 `/entrar` con correo y contraseña bajo Google, con sus textos. Necesita: T15, T26, T28. Cumple: RF-NEG-02, EX-10, EX-12.
  Hecho cuando: Playwright cubre entrar sin código, no coinciden con el correo en su sitio, frenada con recuperar, el gestor de contraseñas que la ofrece y un solo botón ámbar.
- [ ] T30 El paso del código, con sus textos. Necesita: T16, T27, T29. Cumple: RF-NEG-02, EX-12.
  Hecho cuando: cubre pegar, otro tras la espera, uno vencido, pasada la hora la vuelta sola a la contraseña, «atrás» con el correo en su sitio y recargar sin perder el paso.
- [ ] T31 Recuperar y crear su contraseña, con sus textos. Necesita: T17, T30. Cumple: RF-NEG-02, RNF-SEG-03, EX-12.
  Hecho cuando: cubre lo que falta, robada, revisor caído con lo escrito en su sitio, un código equivocado que no borra la contraseña nueva, y entrar al final.
- [ ] T32 Abrir el negocio sin Google en `/acceso`, con sus textos: «No uso Google» y «¿Cómo se llama?», y después los mismos pasos que con Google. Espera a la ficha y a las T34 y T35 de «Dar acceso». Necesita: T18, T20, T31. Cumple: RF-NEG-01, RF-NEG-02, EX-04, EX-10, EX-12, EX-18.
  Hecho cuando: Playwright cubre «abre su negocio, recibe el correo de que su tienda está lista, elige su contraseña con un código y entra», «mientras se prepara lo dice y no ofrece crear la contraseña», «volver por el enlace dice que ese negocio ya se abrió y cómo seguir, no que pida otra invitación», «quien sí usa Google lee, antes de crear, que después entra con contraseña» y «si ya tiene cuenta, le dice cómo entrar»; y axe pasa de noche y de día.
- [ ] T33 Google y el correo caídos, con sus textos. Necesita: T20, T31. Cumple: RF-NEG-01, EX-04.
  Hecho cuando: cubre Google que no responde con el correo en su sitio, quien tiene contraseña y toca Google, y el correo no disponible con Google a la mano.
- [ ] T34 La vigía del ERP avisa al equipo cuando los correos del día pasan del aviso del cupo. Que corra sola es del paso 11. Necesita: T5. Cumple: RF-NEG-02, RNF-CFG-01.
  Hecho cuando: pasan «si hoy o ayer se pasó del aviso, la vigía falla y dice cuántos correos salieron, nunca a quién», «si un «Su tienda está lista» no pudo salir, dice cuántos» y «si todo salió y no se pasó del aviso, no dice nada».
- [ ] T35 La revisión de los textos de la entrada, de los errores y de los correos, ya en el catálogo, con la skill `textos`; y el aviso de privacidad, que suma la contraseña, los códigos y lo que recibe Resend. Espera a la T26 de «Entrar con Google», que crea el aviso. Los textos de `/acceso` se revisan en T32. Necesita: T33. Cumple: RNF-USA-01, RNF-PRI-03, EX-04.
  Hecho cuando: el aviso sube de versión con su prueba de huella, pasa «RNF-USA-01: ningún texto de la entrada dice clave», las pruebas de palabras siguen pasando, y cada error dice qué pasó y qué hacer.
- [ ] T36 Teclado, lector, noche y día, 375 y 1280, Chrome y Edge. Necesita: T35. Cumple: EX-18, EX-10.
  Hecho cuando: axe no tiene faltas en cada paso y modo, todo se usa con el teclado, el foco va al título de cada paso, y la revisión de pantallas no deja nada grave.
- [ ] T37 La guía de la entrada, con la medida de la brújula. Necesita: T36. Cumple: RF-NEG-02.
  Hecho cuando: `aplicaciones/web/LEEME.md` dice cómo probar la entrada con el correo falso, y anota cuántas de cinco personas sin contexto crearon su contraseña y entraron solas, o dice que todavía no se midió.
