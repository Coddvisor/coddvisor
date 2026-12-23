# R47 Entrar con el correo y un código: las tareas

Autor: FA
Fecha: 2026-12-23

Van en cinco solicitudes de código, en el orden del plan. Cada tarea empieza por su
prueba, que falla. Las solicitudes 1 y 2 pueden ir a la vez. La 4 espera a R25 en `main`,
y la 5, a que un administrador contrate Resend. Hasta la 5 no cambia nada a la vista.

## Solicitud 1: el correo

T1 y T2 son las mismas piezas que T21 y T22 de `../r44-el-equipo-se-invita/tareas.md`. Las
escribe la ronda que llegue primero; la otra comprueba que le sirven y las marca.

- [ ] T1 `paquetes/correo`: el puerto, Resend con la llave que evita el repetido, el falso y
  el apagado. Cumple: RF-TAL-55.
  Hecho cuando: pasan «manda la llave de idempotencia», «sin respuesta en 5 segundos lo
  dice» y «sin llave está apagado y no envía».
- [ ] T2 `PlantillaDeCorreo`, con los colores del sistema y su versión en texto. Necesita:
  T1. Cumple: RNF-USA-01.
  Hecho cuando: pasan «no escribe un color a mano» y «un texto con marcas HTML sale como
  texto».

## Solicitud 2: la base

- [ ] T3 `control.sesion.entro_con`, en una migración común: lo anterior queda en `google` y
  lo nuevo lo dice siempre. Cumple: RF-TAL-55.
  Hecho cuando: pasan «una sesión de antes dice google» y «Better Auth no puede cambiarlo».
- [ ] T4 `portero.abrir_equipo_de` exige `google`. Necesita: T3. Cumple: RF-TAL-55.
  Hecho cuando: pasan «con un código no abre, ni dando el segundo paso» y «una sesión que no
  dice cómo nació tampoco», y las pruebas de hoy del equipo.
- [ ] T5 Un solo Google por cuenta, y `identidad.sumar_google` para la cuenta que no tiene
  ninguno. Necesita: T3. Cumple: RF-TAL-01, RF-TAL-55.
  Hecho cuando: pasan «el primero se suma» y «un segundo Google no entra, ni a la vez».
- [ ] T6 `identidad.puede_nacer(correo)`, y el disparador del alta la usa. Cumple: RF-TAL-01.
  Hecho cuando: pasa «dice lo mismo que el disparador», con alta vigente, vencida y sin ella.
- [ ] T7 `control.codigo_de_entrada`, sus números en `identidad.regla` y sus filas del
  inventario. Cumple: RF-TAL-55, RNF-PRI-06.
  Hecho cuando: pasan «no tiene dónde guardar el correo, el código ni la dirección» y «la
  aplicación no la lee ni la escribe», y el verificador no da faltas.
- [ ] T8 Pedir un código: anula el anterior del mismo navegador, espera un minuto y cuenta los
  topes. Necesita: T7. Cumple: RF-TAL-55.
  Hecho cuando: pasan los topes por hora y por día de un correo y de una conexión, «lo
  rechazado no escribe», «lo que no salió no gasta» y «cambiar el número cambia el tope».
- [ ] T9 Comprobar un código: los intentos, vencido, usado, reemplazado y agotado. Necesita:
  T8. Cumple: RF-TAL-55.
  Hecho cuando: pasan los cinco casos y «agotado, ni el correcto lo abre».
- [ ] T10 Del código acertado a la sesión: quien tiene cuenta y quien falta que diga su nombre,
  con sus 10 minutos. Necesita: T6, T9. Cumple: RF-TAL-55.
  Hecho cuando: pasan «sin decir el nombre no nace nada», «con la cuenta suspendida no abre» y
  «repetir la misma operación deja una sola sesión viva».
- [ ] T11 Olvidar a la persona vacía sus huellas de los códigos. Necesita: T7. Cumple:
  RF-TAL-55.
  Hecho cuando: pasa «una persona olvidada no deja huella en ningún código», antes y después
  de tener cuenta.
- [ ] T12 La puerta que limpia: la huella de la conexión al día siguiente y el código a los 30
  días. Necesita: T7. Cumple: RF-TAL-55, RNF-PRI-06.
  Hecho cuando: pasan los dos plazos y «correrla dos veces deja lo mismo».
- [ ] T13 Las carreras en PostgreSQL real: el mismo código dos veces, dos pedidos a la vez y el
  tope. Necesita: T10. Cumple: RF-TAL-55.
  Hecho cuando: cien vueltas de cada una dejan una sola sesión y no más códigos que el tope.
- [ ] T14 La revisión adversaria de la base. Necesita: T4, T5, T11, T12, T13. Cumple:
  RF-TAL-55.
  Hecho cuando: no queda un hallazgo sin su prueba.

## Solicitud 3: el servidor

- [ ] T15 Ordenar: la clave de una conexión pasa a `paquetes/nucleo`. Cumple: RF-TAL-55.
  Hecho cuando: `freno.test.ts` y `clave-del-freno.test.ts` pasan sin cambiar lo que
  comprueban.
- [ ] T16 El código calculado, las huellas y la cookie del navegador. Cumple: RF-TAL-55.
  Hecho cuando: pasan «el mismo pedido da el mismo código», «una cookie alterada no abre» y
  «con otro secreto no coincide».
- [ ] T17 El correo del código, con sus textos en el catálogo. Necesita: T2, T16. Cumple:
  RF-TAL-55, RNF-USA-01, EX-02.
  Hecho cuando: pasan «sin nombres ni enlaces», «el asunto no lleva el código» y «una sola
  imagen, igual para todos».
- [ ] T18 `POST /api/auth/codigo/pedir` y `GET /api/entrada`. Necesita: T8, T17. Cumple:
  RF-TAL-55, EX-04.
  Hecho cuando: pasan incompleto, tope con cuánto esperar, no salió, dos toques un correo,
  apagado, y «al volver dice el correo y la espera».
- [ ] T19 `POST /api/auth/codigo/comprobar`, para quien ya tiene cuenta. Necesita: T10, T18.
  Cumple: RF-TAL-55, RF-TAL-01.
  Hecho cuando: pasan «la cuenta de Google es la misma», los errores con cuántos quedan y «si
  se corta al crear la sesión, el código sigue sirviendo».
- [ ] T20 `POST /api/auth/codigo/nombre`: nace la cuenta. Necesita: T19. Cumple: RF-TAL-55,
  RF-TAL-01.
  Hecho cuando: pasan «nace solo la cuenta, con ese nombre», «sin invitación no nace nada y
  dice por qué» y «pasado el tiempo pide otro código».
- [ ] T21 El Google que llega después: se suma si Google asegura ese correo, y si no, pide el
  código. Necesita: T5, T20. Cumple: RF-TAL-01, RF-TAL-55.
  Hecho cuando: pasan Gmail, una organización, un correo que Google no asegura y un segundo
  Google.
- [ ] T22 La invitación a un equipo con la sesión de un código. Necesita: T20. Cumple:
  RF-TAL-18.
  Hecho cuando: pasan «con el correo invitado la acepta» y «con otro, 403».
- [ ] T23 Nada dice si un correo tiene cuenta. Necesita: T20. Cumple: RF-TAL-55.
  Hecho cuando: la respuesta y la mediana de 30 pedidos son iguales con cuenta, sin cuenta y
  sin invitación.
- [ ] T24 El trabajo diario `limpiar_codigos`. Necesita: T12. Cumple: RF-TAL-55.
  Hecho cuando: corre en su vuelta y el ensayo cuenta una tarea más.
- [ ] T25 La vigía cuenta los códigos pedidos, enviados, acertados y vencidos, y avisa si no
  salen. Necesita: T18. Cumple: RF-TAL-55.
  Hecho cuando: pasan «no dice de quién» y «avisa cuando ninguno sale».
- [ ] T26 El envío en el motor de Supabase. Necesita: T18. Cumple: RF-TAL-55.
  Hecho cuando: con Resend lento, el motor responde dentro de su tiempo.
- [ ] T27 Resend para los códigos en la lista de quién recibe datos, con su país. Necesita:
  T18. Cumple: RNF-PRI-03, RNF-PRI-06.
  Hecho cuando: las pruebas de la lista y del inventario pasan.
- [ ] T28 La revisión adversaria del servidor y `arquitectura/modulos/identidad.md`. Necesita:
  T21, T22, T23, T24, T25, T26, T27. Cumple: RF-TAL-55, RF-TAL-01.
  Hecho cuando: no queda un hallazgo sin su prueba y la página dice cómo se entra con un
  código.

## Solicitud 4: las pantallas

Empieza con R25 en `main`.

- [ ] T29 Medir la web con R25 adentro y anotar cuánto queda bajo el techo. Cumple: RF-TAL-55.
  Hecho cuando: la solicitud trae la medida y alcanza. Si no alcanza, se para y se vuelve al
  plan (decisión 10).
- [ ] T30 `CampoDeCodigo`, con su historia. Cumple: EX-18, RF-TAL-55.
  Hecho cuando: se pega entero, un lector encuentra un solo campo, axe no da faltas a 320 y el
  largo llega como dato.
- [ ] T31 `Separador` y la espera del `Boton`, con sus historias. Cumple: EX-10, EX-18.
  Hecho cuando: la espera se lee y no se anuncia cada segundo.
- [ ] T32 Los textos de las pantallas y de los errores, y los de hoy que dicen «con su cuenta
  de Google», con la skill `textos`. Cumple: RNF-USA-01, EX-02, EX-04.
  Hecho cuando: la revisión del catálogo pasa y cada error dice qué hacer.
- [ ] T33 El paso del correo en `/entrar` y `/para-negocios`, con el correo mal escrito que se
  corrige de un toque. Necesita: T18, T29, T31, T32. Cumple: RF-TAL-55, EX-10, EX-12.
  Hecho cuando: hay un solo botón ámbar, el error no borra lo escrito y, con el correo apagado,
  la pantalla es la de hoy.
- [ ] T34 El paso del código, y volver a él. Necesita: T19, T30, T33. Cumple: RF-TAL-55, EX-04,
  EX-12.
  Hecho cuando: pasan cada error, pedir otro, usar otro correo y «la página que se cerró abre
  en el código».
- [ ] T35 El paso del nombre, y Mi perfil llega con él. Necesita: T20, T34. Cumple: RF-TAL-55.
  Hecho cuando: pasan «se pregunta una vez» y «quien venía de un aviso vuelve a ese aviso a
  postular».
- [ ] T36 La misma pieza en `/invitacion`. Necesita: T22, T35. Cumple: RF-TAL-18.
  Hecho cuando: una persona invitada con un correo que no es de Google acepta sin salir de la
  página.
- [ ] T37 Dentro de Facebook o Instagram, el correo primero y sin Google. Necesita: T35. Cumple:
  RF-TAL-55, RF-TAL-01.
  Hecho cuando: entra sin salir de ahí y, con el correo apagado, queda el enlace de hoy. La
  prueba que exige el botón cambia a la vista.
- [ ] T38 Google no asegura ese correo, y el panel del equipo pide Google. Necesita: T21, T34.
  Cumple: RF-TAL-01, EX-04.
  Hecho cuando: los dos casos dicen qué hacer, y el menú no ofrece el panel a quien entró con un
  código.
- [ ] T39 `prototipos/talento-rediseno/` queda igual que la web. Necesita: T35. Cumple:
  RF-TAL-55.
  Hecho cuando: sus pruebas pasan y la entrada es la misma en los dos.
- [ ] T40 Teclado, lector, claro y oscuro, 320 y 1280, el peso y `revisor-de-pantallas`.
  Necesita: T36, T37, T38, T39. Cumple: EX-18, RNF-USA-01.
  Hecho cuando: axe no da faltas, `peso.e2e.ts` pasa sin tocarlo y no queda un hallazgo sin
  respuesta.

## Solicitud 5: encenderlo

Espera a que un administrador contrate Resend para los códigos y prepare su dominio.

- [ ] T41 Las llaves en el flujo, solo en el entorno «talento». Necesita: T28, T40. Cumple:
  RF-TAL-55.
  Hecho cuando: pasa «ningún otro flujo las nombra» y, sin ellas, el flujo termina bien.
- [ ] T42 El aviso de privacidad nombra a Resend. Lo escribe el abogado. Cumple: RNF-PRI-03.
  Hecho cuando: la versión publicada lo dice, antes del primer correo a alguien de fuera del
  equipo.
- [ ] T43 La revisión adversaria de lo encendido y un código de verdad a un buzón de FA.
  Necesita: T41. Cumple: RF-TAL-55, RNF-USA-01.
  Hecho cuando: FA entra con él, y el correo se lee bien en Gmail y en el del iPhone, en claro,
  en oscuro y sin imágenes.
- [ ] T44 Con celulares de verdad, desde Facebook, y con cinco personas que buscan trabajo.
  Necesita: T42, T43. Cumple: RNF-USA-01, EX-12.
  Hecho cuando: en un Android y en un iPhone se vuelve al paso del código, y al menos cuatro de
  las cinco entran solas.
