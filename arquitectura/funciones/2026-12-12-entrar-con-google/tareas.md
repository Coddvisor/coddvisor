# Entrar con Google

Autor: DR
Fecha: 2026-12-12

Nada de afuera la bloquea: T1 empieza cuando este plan está en `main`. Cada tarea
empieza por la prueba que falla. T1 a T15 son la solicitud 1 (la base y la
identidad) y T16 a T32, la solicitud 2 (la web). T16 y T18 a T21 no necesitan la
base: pueden ir a la vez que la solicitud 1, en otra rama.

El sistema tiene su propia base y sus propias llaves desde el 20-dic-2026. Ninguna
tarea de aquí espera por eso, y ninguna cambia: el plan dice qué vive dónde («En qué
base vive») y qué llaves no se comparten («Las llaves del servidor»).

## Solicitud 1: la base y la identidad

- [x] T1 Las pruebas del acceso, que fallan: «con la llave del sistema, un negocio sin el sistema no se abre», «con la de Talento, el mismo negocio se abre», «dos períodos del mismo sistema no se cruzan» y «la aplicación no escribe el acceso». Cumple: RF-NEG-01, RNF-SEG-01.
  Hecho cuando: las cuatro fallan por lo que falta, no por un error de la prueba. (hecha por DR, 2026-12-12)
- [x] T2 La migración del acceso: `control.sistema_del_negocio`, `requiere_acceso`, el sistema de cada llave del portero y el cuerpo nuevo de `portero.abrir_negocio`; la tabla entra a la lista del plano de control en el verificador y en BD-16. Necesita: T1. Cumple: RF-NEG-01, RNF-SEG-01.
  Hecho cuando: T1 pasa, las pruebas de Talento pasan sin tocarlas, el verificador no tiene faltas, y el candado y la foto están rehechos. (hecha por DR, 2026-12-12)
- [x] T3 Una sesión es de un solo sistema, en la base: `sistema_codigo` y `ultimo_uso_en` en `control.sesion`, y el disparador que exige el acceso al nacer. Necesita: T2. Cumple: RF-NEG-01.
  Hecho cuando: pasan «insertar a mano una sesión del sistema para quien solo está en Talento falla», «una sesión que ya existía queda como de Talento» y «una sesión no cambia de sistema». (hecha por DR, 2026-12-12)
- [x] T4 Una sesión es de un solo sistema, en el servidor: el adaptador de Better Auth solo ve las suyas, al leer y al cambiar. Necesita: T3. Cumple: RF-NEG-01, RNF-SEG-01.
  Hecho cuando: con la misma llave y la cookie renombrada, pasan «la de Talento no abre el sistema», «la del sistema no abre Talento ni se alarga ahí» y «`/api/auth/update-session` no cambia el sistema ni el último uso». (hecha por DR, 2026-12-12)
- [x] T5 Los tiempos como datos: los catálogos `identidad.sesion_de_rol` e `identidad.sin_uso_permitido`, la tabla `identidad.sesion_del_negocio`, y la pausa y el día de más en `identidad.regla`. Cumple: RF-NEG-13.
  Hecho cuando: pasan «un tiempo fuera de la lista lo rechaza la base», «uno mayor que el máximo también», «sembrar dos veces no cambia nada» y «otro negocio no lo ve». (hecha por DR, 2026-12-12)
- [x] T6 Cuándo vence: `identidad.vencimiento_de_sesion`. Necesita: T3, T5. Cumple: RF-NEG-13.
  Hecho cuando: con el reloj como dato pasan «a las 2 horas sigue, a las 12 sin uso se cerró», «el vendedor del lunes sigue el martes», «a las 24 horas trabajando no se corta», «con 15 minutos de pausa después del tope se cierra», «un día después del tope se cierra igual», «vendedora en uno y dueña de otro tiene los de dueña» y «un rol sin tiempos usa los más cortos». (hecha por DR, 2026-12-12)
- [x] T7 La puerta `anotar_uso_de_sesion`. Necesita: T6. Cumple: RF-NEG-13.
  Hecho cuando: pasan «un uso nunca adelanta el cierre», «un uso del futuro cuenta como ahora», «un uso que llega tarde no revive una sesión vencida» y «una sesión de Talento no cambia». (hecha por DR, 2026-12-12)
- [x] T8 Lo que acorta: la puerta `cambiar_tiempo_de_sesion` con su permiso `identidad.tiempos_de_sesion`, y el cambio de rol, de situación y de acceso. Necesita: T7. Cumple: RF-NEG-13.
  Hecho cuando: pasan «bajar a 1 hora rige en las sesiones abiertas de ese rol en su negocio y no en otro», «bajar a 15 minutos no corta a quien usó el sistema hace media hora, tampoco a la dueña que lo cambió», «la vendedora que pasa a encargada tiene sus tiempos» y «encargado, vendedor y contador no pueden». (hecha por DR, 2026-12-12)
- [x] T9 Las carreras en PostgreSQL real: acortar mientras alguien entra, acortar mientras se anota un uso, y cambiar el rol mientras se anota un uso. Necesita: T8. Cumple: RF-NEG-13.
  Hecho cuando: con Testcontainers, cien vueltas de cada una dejan todas las sesiones con el tiempo nuevo. (hecha por DR, 2026-12-12)
- [x] T10 La entrada de cada aplicación: los campos opcionales de `EntradaDeLaAplicacion`, los ganchos de la cuenta y de la sesión, la puerta `identidad.entrada_al_sistema`, y cancelar en Google sin mensaje. Necesita: T4, T6. Cumple: RF-NEG-01, RF-NEG-13, EX-04.
  Hecho cuando: con el Google falso pasan «un Google sin acceso no deja cuenta ni sesión», «la cuenta que ya no trabaja en ninguno lee su propio mensaje», «la sesión nace con su vencimiento», «Better Auth no la renueva ni la guarda en la cookie», «la entrada siempre pide elegir la cuenta de Google», «`access_denied` vuelve sin error» y todas las pruebas de Talento sin tocarlas. (hecha por DR, 2026-12-12)
- [x] T11 Las rutas `GET /api/negocios`, `GET /api/sesion` y `POST /api/sesion/uso`, con sus contratos, y las llaves de los borradores por cuenta, negocio y día. Necesita: T7, T10. Cumple: RNF-SEG-01, RF-NEG-13.
  Hecho cuando: pasan «la lista trae solo los suyos con el sistema, el último usado primero», «ningún otro pedido alarga la sesión», «dos personas en el mismo negocio tienen llaves distintas», «la de mañana no sale hoy», «quien ya no trabaja ahí no recibe ninguna» y «la llave no sale en ningún registro». (hecha por DR, 2026-12-12)
- [x] T12 La persona y el negocio de la pestaña: los encabezados y sus respuestas 409 y 400. Necesita: T11. Cumple: RNF-SEG-01.
  Hecho cuando: pasan «con otro negocio activo, leer y guardar responden 409 y no se guarda nada», «con otra persona, también», «sin los encabezados, 400», «los encabezados no eligen el negocio» y «Talento no los pide». (hecha por DR, 2026-12-12)
- [x] T13 La preparación de las pruebas de los medios: dar el acceso y entrar por la puerta del sistema. Necesita: T10. Cumple: RF-NEG-01.
  Hecho cuando: las 22 pruebas de `medios-y-modulos.test.ts` y `carreras/rutas-de-medios-a-la-vez.test.ts` pasan con lo que comprobaban, y la del negocio nacido en Talento comprueba las dos mitades: sin acceso, 404 y nada sembrado; con acceso, recibe sus medios. (hecha por DR, 2026-12-12)
- [x] T14 El servidor del sistema: su entrada, su cookie, sus llaves y `GET /api/entrada`; sin las rutas de empleo ni `POST /api/negocios`. Necesita: T12, T13. Cumple: RF-NEG-01, RNF-SEG-01.
  Hecho cuando: pasan «con la llave de Talento no arranca», «sin una llave no arranca y dice cuál», «esas rutas responden 404», «`GET /api/entrada` responde sin sesión» y una que recorre las rutas de un negocio y falla si alguna responde sin el acceso. (hecha por DR, 2026-12-12)
- [x] T15 Cuántos entran, y la página de identidad. Necesita: T14. Cumple: RF-NEG-01.
  Hecho cuando: pasan «cada resultado suma uno en su día» y «la tabla no tiene dónde guardar de quién»; `arquitectura/modulos/identidad.md` dice el acceso, la sesión por sistema, los tiempos y las llaves, y `pnpm verificar` pasa. (hecha por DR, 2026-12-12)

## Solicitud 2: la web

- [x] T16 `paquetes/cliente-web`: `pedir`, `operar` y el viaje a Google salen de Talento sin cambiar lo que hacen. Cada web le pasa cómo se dice un error, porque un paquete no usa un módulo. Es un commit que solo ordena. Cumple: EX-04.
  Hecho cuando: las pruebas de Talento pasan sin tocarlas, Talento ya no tiene su copia, y la revisión de fronteras pasa. (hecha por DR, 2026-12-12)
- [x] T17 `pedir` manda la persona y el negocio de la pestaña, y devuelve aparte el 409 de la pestaña. Necesita: T12, T16. Cumple: RNF-SEG-01.
  Hecho cuando: su prueba cubre con y sin negocio. (Cambio del 23-dic-2026: antes decía también «y Talento sigue sin mandarlos». La ronda R24 de Talento ya lo trajo a `paquetes/cliente-web`, en su T7, y su web los manda desde su T13: aquí solo se usa.) (hecha por FA, 2026-12-25)
- [x] T18 Los tokens de la escena, de la noche de la entrada y del botón de Google, con su porqué en la lista de excepciones de la marca. Cumple: EX-17, EX-18.
  Hecho cuando: pasan «lo que responde a la persona en la escena no pasa de 500 ms» y «lo que se repite en el fondo dura segundos», la prueba de 200 ms sigue igual para lo demás, y el contraste de cada par llega a WCAG AA de noche y de día. (hecha por DR, 2026-12-12)
- [x] T19 `BotonDeGoogle`, con el logo oficial y las reglas de marca de Google leídas ese día. Necesita: T18. Cumple: EX-10, EX-18.
  Hecho cuando: sus historias cubren normal, foco, presionado, trabajando y apagado; mide 48 píxeles o más; trabajando no se puede tocar otra vez, y al volver con «atrás» deja de trabajar. (hecha por DR, 2026-12-12)
- [x] T20 `MarcoDeEntrada`: el cielo, la tarjeta, noche y día a un toque, y el botón que detiene el fondo. Necesita: T18. Cumple: EX-10, EX-17, EX-18.
  Hecho cuando: sus historias pasan axe en los dos modos a 375 y 1280 píxeles, el modo y la pausa se recuerdan en el equipo, y con «reducir movimiento» el fondo está quieto. (hecha por DR, 2026-12-12)
- [x] T21 `EscenaDeEntrada` (el gato) y `ListaParaElegir`. Necesita: T20. Cumple: EX-17, EX-18.
  Hecho cuando: pasan «la pantalla se usa entera sin la escena», «se detiene fuera de la vista y con la pestaña oculta», «con reducir movimiento no se mueve» y la lista se usa solo con el teclado. (hecha por DR, 2026-12-12)
- [x] T22 El armazón de `aplicaciones/web`: rutas, letra Outfit con su licencia y las dos fronteras. Necesita: T17. Cumple: RNF-POR-01.
  Hecho cuando: arma y muestra una página, y una pantalla que importa el servidor, o que pide sin `pedir`, no pasa la revisión. (hecha por FA, 2026-12-25)
- [x] T23 El ensayo local de la web: el servidor del sistema con el Google falso, negocios de ensayo y una pantalla con un formulario que solo existe ahí. Necesita: T14, T22. Cumple: RNF-POR-01.
  Hecho cuando: un comando la abre en el navegador, y una prueba comprueba que la pantalla de ensayo no sale en lo que se arma para publicar. (hecha por FA, 2026-12-25)
- [ ] T24 `/entrar`: la entrada con Google, sus errores y sus textos. Necesita: T19, T21, T23. Cumple: RF-NEG-01, EX-04, EX-10, RNF-USA-01.
  Hecho cuando: Playwright cubre entrar y salir, «atrás» después de salir, un Google sin acceso, cancelar, Google que falla al volver, sin internet y dos toques seguidos, a 375 y 1280 píxeles, en Chrome y en Edge.
- [ ] T25 `/pedir-acceso`. Necesita: T23. Cumple: RF-NEG-01, RNF-USA-01.
  Hecho cuando: Playwright la recorre y el botón lleva a donde dice `GET /api/entrada`, también si ese dato cambia.
- [ ] T26 `/aviso-de-privacidad`, con su versión y su huella. Necesita: T23. Cumple: RNF-USA-01.
  Hecho cuando: cambiar el aviso sin cambiar su versión rompe una prueba, la entrada lo enlaza, y él enlaza al viejo.
- [ ] T27 `/elegir-negocio` y `/`: entra directo con uno, elige con dos o más, cambia sin volver a entrar, y lee un mensaje si ya no trabaja en ninguno. Necesita: T24. Cumple: RNF-SEG-01, RNF-POR-02.
  Hecho cuando: Playwright cubre uno, dos y ninguno, dos pestañas con dos negocios, dos pestañas con dos personas, y que la saquen del negocio estando adentro.
- [ ] T28 El uso y el cierre de la sesión en la web. Necesita: T27. Cumple: RF-NEG-13.
  Hecho cuando: con el reloj del navegador adelantado pasan «sin gestos se cierra y no queda nada a la vista ni con atrás», «un gesto la alarga y un refresco no», «otra pestaña en uso no deja cerrarla», «Salir cierra todas las pestañas», «si alguien acortó el tiempo, la pestaña se entera», «al despertar tapa primero y pregunta después» y «sin red se tapa y no se borra nada».
- [ ] T29 Los borradores cifrados: `usarBorrador(pantalla)` y volver donde estaba, en la pantalla de ensayo. Necesita: T28. Cumple: RF-NEG-13, EX-12.
  Hecho cuando: pasan «vuelve a la misma pantalla con lo escrito y su op_id», «la ayudante no lo ve», «leyendo IndexedDB no se sabe qué pantalla era ni de quién», «en otro negocio no aparece», «a los 30 días se borra» y «con otra llave empieza en blanco, sin error».
- [ ] T30 «Salir» con algo sin guardar: pregunta antes, y después borra los borradores. Necesita: T29. Cumple: EX-12, EX-04.
  Hecho cuando: pasan «pregunta solo si hay algo», «quedarse no pierde nada», «salir los borra» y «sin red dice que no se pudo salir».
- [ ] T31 La accesibilidad y el peso. Necesita: T25, T26, T30. Cumple: EX-17, EX-18, EX-20, RNF-POR-02.
  Hecho cuando: axe pasa en cada pantalla de noche y de día, todo se usa con el teclado, una prueba mide el JavaScript de cada pantalla contra EX-20, y la revisión de pantallas no deja nada grave.
- [ ] T32 La guía de la web, con lo que se midió con personas y en el teléfono. Necesita: T31. Cumple: EX-20, RNF-USA-01.
  Hecho cuando: `aplicaciones/web/LEEME.md` dice cómo abrirla y cómo usar `usarBorrador`, y anota la medida en el teléfono de referencia y el resultado de cinco personas sin contexto, de las que cuatro entran solas. Si no se pudo medir, lo dice y la tarea queda sin marcar.
