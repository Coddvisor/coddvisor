# Dar acceso por invitación

Autor: DR
Fecha: 2026-12-12

T1 empieza cuando este plan y la solicitud 1 de «Entrar con Google» están en `main`.
Antes de T28, la T9 de «Abrir y cerrar la caja» (`tesoreria.sembrar_cajas()`) tiene
que estar en `main`. Cada tarea empieza por la prueba que falla. T1 a T20 son la
solicitud 1 (la base); T21 a T32, la 2 (el correo y las rutas); T33 a T37, la 3 (la
web de la dueña); y T38 a T42, la 4 (la pestaña del equipo). T21 a T23 no necesitan
la base: pueden ir a la vez que la solicitud 1, en otra rama.

## Solicitud 1: la base

- [ ] T1 Las pruebas del negocio sin RUC, que fallan: «una empresa nace sin identificador», «una sede nace sin dirección ni distrito» y «el nombre del negocio no pasa del largo máximo». Cumple: RF-TRI-02, RF-NEG-03.
  Hecho cuando: las tres fallan por lo que falta, y «Talento sigue pidiendo RUC y dirección al abrir» pasa.
- [ ] T2 La migración `-- contraer:` que solo afloja el identificador, la dirección y la regla del lugar, y la que suma el largo del nombre. Necesita: T1. Cumple: RF-TRI-02, RF-NEG-03.
  Hecho cuando: T1 pasa, las pruebas de Talento pasan sin tocarlas, el verificador no tiene faltas, y el candado y la foto están rehechos.
- [ ] T3 Las pruebas de la situación tributaria, que fallan: «dos tramos que se cruzan, la base los impide», «la aplicación no la anota», «una situación con identificador no se anota a una empresa sin él» y «otro país siembra las suyas sin tocar el código». Cumple: RF-TRI-02, RNF-CFG-01.
  Hecho cuando: las cuatro fallan por lo que falta.
- [ ] T4 La migración de `configuracion.situacion_tributaria`, `situacion_del_negocio` y `anotar_situacion`, y las semillas del Perú. Necesita: T3. Cumple: RF-TRI-02, RNF-CFG-01.
  Hecho cuando: T3 pasa y el verificador no tiene faltas.
- [ ] T5 La oferta del registro: el país ofrecido, el plan y la situación en el registro, `oferta_del_registro` y `revisar_oferta`, sembrada con el Perú, el Básico y sin RUC. Necesita: T4. Cumple: RNF-CFG-01.
  Hecho cuando: pasan «de fábrica solo el Perú, el Básico y sin RUC están disponibles», «habilitar con RUC es una fila» y «un plan o una situación deshabilitados no pasan la revisión».
- [ ] T6 Las pruebas de invitar, que fallan: la parte, el segundo paso, un pendiente por correo, el tope, la huella, reenviar y cancelar. Cumple: RF-NEG-01, RNF-CFG-01.
  Hecho cuando: fallan por lo que falta, no por un error de la prueba.
- [ ] T7 La migración de `control.invitacion_al_sistema`, `control.anotacion_de_invitacion` y `control.envio_de_correo`; la columna del alta, sus reglas, la parte `invitaciones`, los 7 días y los 20 envíos en `identidad.regla`, y el disparador sin cadenas; la lista de BD-16 en el verificador y en 02, con la excepción de los sellos. Necesita: T6. Cumple: RF-NEG-01, RNF-CFG-01.
  Hecho cuando: pasan «la aplicación no lee ni escribe ninguna de las tres», «un rol que se ofrece por pedido no lleva la parte invitaciones» y «el correo y la nota solo viven mientras está pendiente».
- [ ] T8 Las puertas `revisar_correo_para_invitar` e `invitar_al_sistema`. Necesita: T5, T7. Cumple: RF-NEG-01, RNF-CFG-01.
  Hecho cuando: pasan «solo quien tiene la parte invitaciones, con su segundo paso, invita», «el mismo correo no tiene dos pendientes», «pasado el tope no se anota otro envío», «guarda la huella y nunca el enlace», «al dueño de un negocio de Talento no disponible no se le anota nada» y «revisar queda anotado».
- [ ] T9 Reenviar y cancelar, sobre la versión vista. Necesita: T8. Cumple: RF-NEG-01.
  Hecho cuando: pasan «reenviar deja sin valor el enlace anterior», «cancelar deja sin valor al instante y el envío pendiente no sale», «otra persona que administra cancela la invitación de quien dejó el equipo» y «con una versión vieja responde que ya cambió».
- [ ] T10 Las lecturas del equipo: `invitaciones_del_equipo` y `cifras_de_invitaciones`. Necesita: T9. Cumple: RF-NEG-01, RNF-SEG-01.
  Hecho cuando: pasan «la lista trae la situación, quién y cuándo, y nunca el negocio», «las cifras solo suman» y «solo cifras ve las cifras y no la lista».
- [ ] T11 Las pruebas de la dueña, que fallan: ver, la suya por correo y nacer. Cumple: RF-NEG-01, RF-NEG-03, RF-NEG-04, RF-TRI-02.
  Hecho cuando: fallan por lo que falta.
- [ ] T12 Ordenar: la parte que funda (empresa, sede, membresía principal y asignación) sale de `identidad.abrir_negocio` a una función interna, sin cambiar lo que hace. Necesita: T2. Cumple: RF-NEG-04.
  Hecho cuando: las pruebas de abrir un negocio en Talento pasan sin tocarlas.
- [ ] T13 `ver_acceso` y `mi_acceso`. Necesita: T8, T11. Cumple: RF-NEG-01.
  Hecho cuando: pasan «vencida, usada o cancelada dicen cuál y nunca el correo», «un enlace inventado y uno reemplazado responden igual» y «mi_acceso la encuentra por el correo de la cuenta».
- [ ] T14 `usar_invitacion_al_sistema` para un negocio nuevo. Necesita: T5, T12, T13. Cumple: RF-NEG-01, RF-NEG-03, RF-NEG-04, RF-TRI-02.
  Hecho cuando: pasan «nace con empresa sin RUC, sede sin dirección con la zona de su país, dueña principal, sin RUC desde hoy y acceso al sistema», «con otro correo no nace nada», «repetirla con otro op_id devuelve el mismo negocio», «queda la versión del aviso y de dónde venía la cuenta» y «el correo y la nota quedan vacíos».
- [ ] T15 `usar_invitacion_al_sistema` para el negocio de Talento. Necesita: T14. Cumple: RF-NEG-01.
  Hecho cuando: pasan «con con RUC habilitado, el mismo negocio tiene el sistema y no nace otro», «su encargado entra con su rol» y «si ya no es su principal, no se usa».
- [ ] T16 La puerta del alta en la base: `entrada_al_sistema` y el disparador de la sesión aceptan la invitación vigente. Necesita: T13. Cumple: RF-NEG-01, RNF-SEG-01.
  Hecho cuando: pasan «con una invitación vigente nace la sesión del sistema; vencida o cancelada, la base la rechaza» y «la invitación de otro correo no sirve».
- [ ] T17 Vencer y olvidar: `vencer_invitaciones_al_sistema` y el reemplazo de `olvidar_cuenta`. Necesita: T14. Cumple: RF-NEG-01.
  Hecho cuando: pasan «vence sola aunque nadie la mire, sin correo ni nota», «la cuenta que nació con ella y no tiene nada más queda olvidada», «la que venía de Talento no» y «olvidar a la persona vence su invitación al sistema».
- [ ] T18 La bandeja: `correos_por_enviar`, `anotar_envio` y `anotar_aviso_del_correo`. Necesita: T9. Cumple: RF-NEG-01.
  Hecho cuando: pasan «una invitación cancelada no sale», «un envío reemplazado no sale», «un rebote no baja a entregado» y «solo el rol de los trabajos la toma».
- [ ] T19 Las carreras en PostgreSQL: dos nacimientos, nacer contra cancelar y contra vencer, dos reenvíos, dos invitaciones al mismo correo y el tope. Necesita: T15, T16, T17, T18. Cumple: RF-NEG-01, RNF-CFG-01.
  Hecho cuando: con Testcontainers, cien vueltas de cada una dejan un solo negocio, una sola situación y no más envíos que el tope.
- [ ] T20 El segundo negocio y lo que el equipo no ve. Necesita: T14. Cumple: RNF-SEG-01, RF-NEG-01.
  Hecho cuando: pasan «quien ya usa el sistema tiene dos negocios y ninguno ve los datos del otro» y «quien invitó no abre el negocio que nació».

## Solicitud 2: el correo y las rutas

- [ ] T21 Las pruebas de `paquetes/correo`, que fallan. Cumple: RF-NEG-01.
  Hecho cuando: fallan «manda la llave de idempotencia», «sin respuesta a tiempo dice que no respondió», «una firma válida pasa; vieja, alterada o de otro secreto, no» y «la plantilla no escribe un color».
- [ ] T22 `paquetes/correo`: el puerto, Resend por `fetch` y el correo falso. Necesita: T21. Cumple: RF-NEG-01.
  Hecho cuando: las pruebas del envío pasan y la revisión de PO-01 no encuentra nada de Node.
- [ ] T23 La firma de los avisos y `PlantillaDeCorreo`, con su historia. Necesita: T22. Cumple: RF-NEG-01, RNF-USA-01.
  Hecho cuando: las pruebas de la firma y de la plantilla pasan.
- [ ] T24 Identidad arma el correo desde el catálogo, y `enviarCorreosPendientes`. Necesita: T18, T23. Cumple: RF-NEG-01, RNF-USA-01.
  Hecho cuando: pasan «el correo trae su saludo, qué es, hasta qué día vale y un solo botón», «el enlace lleva la huella después de #», «con Resend caído queda por enviar con su próximo intento» y «una dirección rechazada queda como no salió».
- [ ] T25 Los trabajos `enviar_correos` y `vencer_invitaciones`, con su entorno. Necesita: T17, T24. Cumple: RF-NEG-01.
  Hecho cuando: pasan «Resend vuelve y sale una sola vez», «sin la llave del correo no envía y lo dice» y «vencer corre en su vuelta».
- [ ] T26 `POST /api/correo/avisos`. Necesita: T18, T23. Cumple: RF-NEG-01, RNF-SEG-01.
  Hecho cuando: pasan «un rebote firmado se ve en la invitación», «sin firma, 401 y nada cambia» y «es la única ruta que no pide el origen».
- [ ] T27 Los contratos y las rutas del equipo, en el servidor de Talento. Necesita: T10. Cumple: RF-NEG-01, RNF-SEG-01, EX-04.
  Hecho cuando: pasan «404 a quien no tiene la parte», «409 si ya tiene una pendiente», «429 al tope», «422 si su negocio de Talento no está disponible» y «la misma operación dos veces da lo mismo».
- [ ] T28 Los contratos y las rutas de la dueña, en el servidor del sistema. Necesita: T15, T16. Cumple: RF-NEG-01, RF-NEG-03, EX-13.
  Hecho cuando: pasan «ver responde sin sesión y con el freno», «usar deja el negocio en la sesión con sus medios, sus módulos y la caja de su sede», «si la siembra falla no queda negocio y la invitación sigue» y «el plan y la situación salen solos con una sola opción».
- [ ] T29 Los ganchos de Better Auth en el sistema. Necesita: T16, T28. Cumple: RF-NEG-01, RNF-SEG-01.
  Hecho cuando: con el Google falso pasan «el Google invitado crea su cuenta», «otro Google no deja cuenta ni sesión y vuelve a /acceso con su error», «quien tiene cuenta de Talento entra con la misma» y todas las pruebas de Talento sin tocarlas.
- [ ] T30 `GET /api/negocio` sin RUC ni dirección, con su situación, y la pantalla de la cuenta en Talento. Necesita: T14. Cumple: RF-TRI-02.
  Hecho cuando: pasan «responde sin RUC ni dirección y con su situación» y «Talento muestra Sin RUC».
- [ ] T31 Resend en la lista y en el aviso del sistema, con su versión nueva. Cumple: RNF-PRI-03.
  Hecho cuando: pasan «RNF-PRI-03: la lista de quién recibe datos incluye a Resend, con su país» y «RNF-PRI-03: el aviso del sistema nombra a cada destinatario de la lista», y cambiar el aviso sin cambiar su versión rompe su prueba.
- [ ] T32 Los textos del acceso, del equipo, del correo y de los errores. Necesita: T27, T28. Cumple: RNF-USA-01, EX-04.
  Hecho cuando: la revisión del catálogo pasa y cada error de las rutas tiene su clave.

## Solicitud 3: la web de la dueña

- [ ] T33 Las pruebas de Playwright de `/acceso`, que fallan. Cumple: RF-NEG-01.
  Hecho cuando: fallan por lo que falta, no por un error de la prueba.
- [ ] T34 `/acceso`: ver, crear el acceso con Google, vencida, usada, cancelada, otro Google, y borrar el enlace al salir. Necesita: T29, T33. Cumple: RF-NEG-01, EX-04, EX-10.
  Hecho cuando: Playwright cubre los seis casos a 375 y a 1280 píxeles, en Chrome y en Edge.
- [ ] T35 `/acceso/negocio`: el nombre, nacer, dos toques y sin internet. Necesita: T34. Cumple: EX-13, RF-NEG-01.
  Hecho cuando: pasan «dos toques dejan un negocio», «cerrar y volver sigue en el nombre» y «sin red lo dice y no pierde lo escrito».
- [ ] T36 `/entrar` y `/elegir-negocio` llevan a la invitación, y el segundo negocio. Necesita: T35. Cumple: RF-NEG-01.
  Hecho cuando: pasan «con el Google invitado, /entrar lleva a su invitación» y «quien ya usa el sistema elige entre sus dos negocios».
- [ ] T37 La accesibilidad, y cinco dueñas sin contexto. Necesita: T36. Cumple: EX-10, RNF-USA-01.
  Hecho cuando: axe pasa de noche y de día y todo se usa con el teclado. La guía anota cuántas de cinco llegaron solas; si no se midió, lo dice y la tarea queda sin marcar.

## Solicitud 4: la pestaña del equipo

- [ ] T38 Las pruebas de Playwright de la pestaña, que fallan. Cumple: RF-NEG-01.
  Hecho cuando: fallan por lo que falta.
- [ ] T39 Invitar: el correo, la nota, el país y la confirmación, con sus mensajes (ya pendiente, ya tiene acceso, Talento no disponible y el tope). Necesita: T27, T38. Cumple: RF-NEG-01, EX-04, EX-10.
  Hecho cuando: Playwright cubre los cuatro mensajes y el envío confirmado.
- [ ] T40 La lista: la situación, quién y cuándo, el rebote, reenviar, cancelar y las cifras. Necesita: T39. Cumple: RF-NEG-01.
  Hecho cuando: pasan «un rebote se ve en la lista», «reenviar y cancelar cambian la fila» y «las cifras no dicen nombres».
- [ ] T41 La accesibilidad y la revisión de pantallas. Necesita: T40. Cumple: EX-10, RNF-USA-01.
  Hecho cuando: axe pasa a 375 y a 1280 píxeles y `revisor-de-pantallas` no deja nada grave.
- [ ] T42 Los documentos: `identidad.md`, `configuracion.md` y `paquetes/LEEME.md`. Necesita: T41. Cumple: RF-NEG-01.
  Hecho cuando: las páginas dicen lo que hace el código y `pnpm verificar` pasa.
