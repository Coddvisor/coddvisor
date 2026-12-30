# R47 Entrar con el correo y un código: las tareas

Autor: FA
Fecha: 2026-12-23

Van en seis solicitudes de código, en el orden del plan (la 4b se sumó el 29-dic-2026). Cada tarea empieza por su
prueba, que falla. Las solicitudes 1 y 2 pueden ir a la vez. La 4 espera a R25 en `main`,
y la 5, a que un administrador contrate Resend y el aviso de privacidad lo nombre. Hasta la 5 no cambia nada a la vista.

## Solicitud 1: el correo

T1 y T2 son las mismas piezas que T21 y T22 de `../r44-el-equipo-se-invita/tareas.md`. Las
escribe la ronda que llegue primero; la otra comprueba que le sirven y las marca.

- [x] T1 `paquetes/correo`: el puerto, Resend con la llave que evita el repetido, el falso y
  el apagado. Cumple: RF-TAL-55.
  Hecho cuando: pasan «manda la llave de idempotencia», «sin respuesta en 5 segundos lo
  dice» y «sin llave está apagado y no envía». (hecha por FA, 2026-12-23)
- [x] T2 `PlantillaDeCorreo`, con los colores del sistema y su versión en texto. Necesita:
  T1. Cumple: RNF-USA-01.
  Hecho cuando: pasan «no escribe un color a mano» y «un texto con marcas HTML sale como
  texto». (hecha por FA, 2026-12-23)

## Solicitud 2: la base

- [x] T3 `control.sesion.entro_con`, en una migración común y con el servidor que lo escribe: lo
  anterior queda en `google`, por el valor de la columna y sin tocar las filas, y entrar con
  Google lo dice desde esta solicitud. Cumple: RF-TAL-55.
  Hecho cuando: pasan «una sesión de antes dice google», «entrar con Google deja google» y
  «Better Auth no puede cambiarlo». (hecha por FA, 2026-12-24)
- [x] T4 `portero.abrir_equipo_de` exige `google`. Necesita: T3. Cumple: RF-TAL-55.
  Hecho cuando: pasan «con un código no abre, ni dando el segundo paso» y «una sesión que no
  dice cómo nació tampoco», y las pruebas de hoy del equipo. Si R50 ya se unió, vale también
  para la entrada sin la app de códigos, y conserva la firma de las partes. (hecha por FA, 2026-12-24)
- [x] T5 Un solo Google por cuenta, en la común, y `identidad.sumar_google` para la cuenta que
  no tiene ninguno, en la de Talento. Necesita: T3. Cumple: RF-TAL-01, RF-TAL-55.
  Hecho cuando: pasan «el primero se suma» y «un segundo Google no entra, ni a la vez». (hecha por FA, 2026-12-24)
- [x] T6 `identidad.puede_nacer(correo)`, y el disparador del alta la usa. Cumple: RF-TAL-01.
  Hecho cuando: pasa «dice lo mismo que el disparador», con alta vigente, vencida y sin ella. (hecha por FA, 2026-12-24)
- [x] T7 `control.codigo_de_entrada`, con para qué se pidió; sus números en `identidad.regla`;
  sus filas del inventario, de `destinos.ts` y de `DERIVA_PERMITIDA`; y su excepción en BD-09.
  Cumple: RF-TAL-55, RNF-PRI-06.
  Hecho cuando: pasan «no tiene dónde guardar el correo, el código ni la dirección» y «la
  aplicación no la lee ni la escribe», y el verificador y la deriva no dan faltas. (hecha por FA, 2026-12-24)
- [x] T8 Pedir un código: la base calcula la huella del correo, anula el anterior del mismo
  navegador, espera un minuto y cuenta los topes. Necesita: T7. Cumple: RF-TAL-55.
  Hecho cuando: pasan los topes por hora y por día de un correo y de una conexión, «lo
  rechazado no escribe», «lo que no salió gasta el de la conexión y no el del correo» y
  «cambiar el número cambia el tope». (hecha por FA, 2026-12-24)
- [x] T9 Comprobar un código: los intentos, vencido, usado, reemplazado y agotado. Necesita:
  T8. Cumple: RF-TAL-55.
  Hecho cuando: pasan los cinco casos, «un código pedido para otra cosa no entra» y «agotado, ni el correcto lo abre». (hecha por FA, 2026-12-24)
- [x] T10 Del código acertado a la sesión: quien tiene cuenta y quien falta que diga su nombre,
  con sus 10 minutos. Necesita: T6, T9. Cumple: RF-TAL-55.
  Hecho cuando: pasan «sin decir el nombre no nace nada», «con la cuenta suspendida no abre»,
  «sin invitación se sabe antes del nombre» y
  «repetir la misma operación deja una sola sesión viva». (hecha por FA, 2026-12-24)
- [x] T11 Olvidar a la persona vacía sus huellas de los códigos. Necesita: T7. Cumple:
  RF-TAL-55.
  Hecho cuando: pasa «una persona olvidada no deja huella en ningún código», pedido por ella o
  por el trabajo que olvida solo. (hecha por FA, 2026-12-24)
- [x] T12 La puerta que limpia: la huella de la conexión al día siguiente y el código a los 30
  días. Necesita: T7. Cumple: RF-TAL-55, RNF-PRI-06.
  Hecho cuando: pasan los dos plazos y «correrla dos veces deja lo mismo». (hecha por FA, 2026-12-24)
- [x] T13 Las carreras en PostgreSQL real: el mismo código dos veces, dos pedidos a la vez y el
  tope. Necesita: T10. Cumple: RF-TAL-55.
  Hecho cuando: cien vueltas de cada una dejan una sola sesión y no más códigos que el tope. (hecha por FA, 2026-12-24)
- [x] T14 La revisión adversaria de la base. Necesita: T4, T5, T11, T12, T13. Cumple:
  RF-TAL-55.
  Hecho cuando: no queda un hallazgo sin su prueba. (hecha por FA, 2026-12-24)

## Solicitud 3: el servidor

- [x] T15 Ordenar: la clave de una conexión pasa a `paquetes/nucleo`. Cumple: RF-TAL-55.
  Hecho cuando: `freno.test.ts` y `clave-del-freno.test.ts` pasan sin cambiar lo que
  comprueban. (hecha por FA, 2026-12-28)
- [x] T16 El código calculado, la huella de la conexión y la cookie del navegador. Cumple: RF-TAL-55.
  Hecho cuando: pasan «el mismo pedido da el mismo código», «una cookie alterada no abre» y
  «con otro secreto no coincide». (hecha por FA, 2026-12-28)
- [x] T17 El correo del código, con sus textos en el catálogo. Necesita: T2, T16. Cumple:
  RF-TAL-55, RNF-USA-01, EX-02.
  Hecho cuando: pasan «sin nombres ni enlaces», «el asunto no lleva el código» y «una sola
  imagen, igual para todos». (hecha por FA, 2026-12-28)
- [x] T18 `POST /api/auth/codigo/pedir` y `GET /api/entrada`. Necesita: T8, T17. Cumple:
  RF-TAL-55, EX-04.
  Hecho cuando: pasan incompleto, tope con cuánto esperar, no salió, dos toques un correo,
  apagado, y «al volver dice el correo y la espera». (hecha por FA, 2026-12-28)
- [x] T19 `POST /api/auth/codigo/comprobar`. Necesita: T10, T18. Cumple: RF-TAL-55, RF-TAL-01.
  Hecho cuando: pasan «la cuenta de Google es la misma», los errores con cuántos quedan, el 403
  de quien no está invitado y el de la cuenta suspendida, cada uno con su texto, y «si
  se corta al crear la sesión, el código sigue sirviendo». (hecha por FA, 2026-12-28)
- [x] T20 `POST /api/auth/codigo/nombre`: nace la cuenta. Necesita: T19. Cumple: RF-TAL-55,
  RF-TAL-01.
  Hecho cuando: pasan «nace solo la cuenta, con ese nombre», «si la invitación venció mientras
  tanto, no nace nada» y «pasado el tiempo pide otro código». (hecha por FA, 2026-12-28)
- [x] T21 El Google que llega después: se suma si Google asegura ese correo, y si no, pide el
  código. Necesita: T5, T20. Cumple: RF-TAL-01, RF-TAL-55.
  Hecho cuando: pasan Gmail, una organización, un correo que Google no asegura y un segundo
  Google. (hecha por FA, 2026-12-28)
- [x] T22 La invitación a un equipo con la sesión de un código. Necesita: T20. Cumple:
  RF-TAL-18.
  Hecho cuando: pasan «con el correo invitado la acepta» y «con otro, 403». (hecha por FA, 2026-12-28)
- [x] T23 Nada dice si un correo tiene cuenta. Necesita: T20. Cumple: RF-TAL-55.
  Hecho cuando: la respuesta y la mediana de 30 pedidos son iguales con cuenta, sin cuenta y
  sin invitación. (hecha por FA, 2026-12-28)
- [x] T24 El trabajo diario `limpiar_codigos`. Espera a la T25 de `../r44-el-equipo-se-invita/`,
  que deja que un trabajo no sea de `empleo`; si no llegó, la hace antes en un commit que solo
  ordena. Necesita: T12. Cumple: RF-TAL-55.
  Hecho cuando: corre en su vuelta y el ensayo cuenta una tarea más. (hecha por FA, 2026-12-30)
- [x] T25 La vigía cuenta los códigos pedidos, enviados, acertados y vencidos, y avisa si no
  salen. Necesita: T18. Cumple: RF-TAL-55.
  Hecho cuando: pasan «no dice de quién» y «avisa cuando ninguno sale». (hecha por FA, 2026-12-28)
- [x] T26 El envío en el motor de Supabase. Necesita: T18. Cumple: RF-TAL-55.
  Hecho cuando: con Resend lento, el motor responde dentro de su tiempo. (hecha por FA, 2026-12-28)
- [x] T27 Resend para los códigos en la lista de quién recibe datos, con su país. Necesita:
  T18. Cumple: RNF-PRI-03, RNF-PRI-06.
  Hecho cuando: las pruebas de la lista y del inventario pasan. (hecha por FA, 2026-12-28)
- [x] T28 La revisión adversaria del servidor y `arquitectura/modulos/identidad.md`. Necesita:
  T21, T22, T23, T24, T25, T26, T27. Cumple: RF-TAL-55, RF-TAL-01.
  Hecho cuando: no queda un hallazgo sin su prueba y la página dice cómo se entra con un
  código. (hecha por FA, 2026-12-30)

## Solicitud 4: las pantallas

Empieza con R25 en `main`.

- [x] T29 Medir la web con R25 adentro y anotar cuánto queda bajo el techo. Cumple: RF-TAL-55.
  Hecho cuando: la solicitud trae la medida y alcanza. Si no alcanza, se para y se vuelve al
  plan (decisión 10). (hecha por FA, 2026-12-28)
- [x] T30 `CampoDeCodigo`, con su historia. Cumple: EX-18, RF-TAL-55.
  Hecho cuando: se pega entero, un lector encuentra un solo campo, axe no da faltas a 320 y el
  largo llega como dato. (hecha por FA, 2026-12-28)
- [x] T31 `Separador` y la espera del `Boton`, con sus historias. Cumple: EX-10, EX-18.
  Hecho cuando: la espera se lee y no se anuncia cada segundo. (hecha por FA, 2026-12-28)
- [x] T32 Los textos de las pantallas y de los errores, y los de hoy que dicen «con su cuenta
  de Google», con la skill `textos`. Cumple: RNF-USA-01, EX-02, EX-04.
  Hecho cuando: la revisión del catálogo pasa y cada error dice qué hacer. (hecha por FA, 2026-12-28)
- [x] T33 El paso del correo en `/entrar` y `/para-negocios`, con el correo mal escrito que se
  corrige de un toque. La lista de esos errores vive en el catálogo. Necesita: T18, T29, T31, T32. Cumple: RF-TAL-55, EX-10, EX-12.
  Hecho cuando: hay un solo botón ámbar, el error no borra lo escrito, el primer toque nunca se
  pierde y, con el correo apagado,
  la pantalla es la de hoy. (hecha por FA, 2026-12-28)
- [x] T34 El paso del código, y volver a él. Necesita: T19, T30, T33. Cumple: RF-TAL-55, EX-04,
  EX-12.
  Hecho cuando: pasan cada error, «el mismo código dos veces gasta un intento», pedir otro, usar
  otro correo y «la página que se cerró abre en el código». (hecha por FA, 2026-12-28)
- [x] T35 El paso del nombre, y Mi perfil llega con él. Necesita: T20, T34. Cumple: RF-TAL-55.
  Hecho cuando: pasan «se pregunta una vez» y «quien venía de un aviso vuelve a ese aviso a
  postular». (hecha por FA, 2026-12-28)
- [x] T36 La misma pieza en `/invitacion`. Necesita: T22, T35. Cumple: RF-TAL-18.
  Hecho cuando: una persona invitada con un correo que no es de Google acepta sin salir de la
  página. (hecha por FA, 2026-12-28)
- [x] T37 Dentro de Facebook o Instagram, el correo primero y sin Google. Necesita: T35. Cumple:
  RF-TAL-55, RF-TAL-01.
  Hecho cuando: entra sin salir de ahí y, con el correo apagado, queda el enlace de hoy. La
  prueba que exige el botón cambia a la vista. (hecha por FA, 2026-12-28)
- [x] T38 Google no asegura ese correo, y el panel del equipo pide Google. Necesita: T21, T34.
  Cumple: RF-TAL-01, EX-04.
  Hecho cuando: los dos casos dicen qué hacer, y el menú no ofrece el panel a quien entró con un
  código. (hecha por FA, 2026-12-28)
- [x] T39 «Mi cuenta» dice con qué entra cada quien, y «Su equipo» pide el correo de la persona,
  no uno de Google. Necesita: T32. Cumple: RF-TAL-55, RF-TAL-18.
  Hecho cuando: quien entró con un código no lee «Con su cuenta de Google», y la invitación
  acepta un correo que no es de Google. (hecha por FA, 2026-12-28)
- [x] T40 `prototipos/talento-rediseno/` queda igual que la web. Necesita: T35. Cumple:
  RF-TAL-55.
  Hecho cuando: sus pruebas pasan y la entrada es la misma en los dos. (hecha por FA, 2026-12-28)
- [x] T41 Teclado, lector, claro y oscuro, 320 y 1280, el peso y `revisor-de-pantallas`.
  Necesita: T36, T37, T38, T39, T40. Cumple: EX-18, RNF-USA-01.
  Hecho cuando: axe no da faltas, `peso.e2e.ts` pasa sin tocarlo y no queda un hallazgo sin
  respuesta. (hecha por FA, 2026-12-28)

## Solicitud 4b: sacar al Google que no asegura el correo

Espera a la 3 en `main`. Se sumó el 29-dic-2026, por decisión de FA (plan, decisión 12).

- [x] T42 La puerta de la base que suelta ese Google y cierra sus sesiones, y lo que busca un
  Google mira solo los activos. Necesita: T23. Cumple: RF-TAL-55, RF-TAL-01.
  Hecho cuando: pasan «el Google soltado ya no es de la cuenta», «con Gmail no cambia nada» y
  «se puede volver a sumar». (hecha por FA, 2026-12-29)
- [x] T43 Entrar con un código la llama en su misma transacción, con su revisión adversaria.
  Necesita: T42. Cumple: RF-TAL-55, RF-TAL-01.
  Hecho cuando: ese Google lee que pida un código, su sesión abierta deja de valer, el de una
  organización vuelve a entrar a la misma cuenta, y si algo falla en el camino no se suelta nada. (hecha por FA, 2026-12-29)

## Solicitud 5: encenderlo

(Cambio del 29-dic-2026: sus tareas eran T42 a T45.)

Espera a que un administrador contrate Resend para los códigos y prepare su dominio, y a que
el aviso de privacidad lo nombre. La llave es el único interruptor: con ella puesta, cualquiera
puede pedir un código.

- [ ] T44 El aviso de privacidad nombra a Resend, y está hecho el trámite por enviar datos a
  otro país. Los hacen el abogado y un administrador. Cumple: RNF-PRI-03.
  Hecho cuando: la versión publicada lo dice y el trámite tiene su constancia.
- [ ] T45 Las llaves en el flujo, solo en el entorno «talento». Necesita: T28, T41, T44, T43. Cumple:
  RF-TAL-55.
  Hecho cuando: pasa «ningún otro flujo las nombra» y, sin ellas, el flujo termina bien.
- [ ] T46 La revisión adversaria de lo encendido y un código de verdad a un buzón de FA.
  Necesita: T45. Cumple: RF-TAL-55, RNF-USA-01.
  Hecho cuando: FA entra con él, y el correo se lee bien en Gmail y en el del iPhone, en claro,
  en oscuro y sin imágenes.
- [ ] T47 Con celulares de verdad, desde Facebook, y con cinco personas que buscan trabajo.
  Necesita: T46. Cumple: RNF-USA-01, EX-12.
  Hecho cuando: en un Android y en un iPhone se vuelve al paso del código, y al menos cuatro de
  las cinco entran solas.
