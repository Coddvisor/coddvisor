# Tareas de «Estrenar el segundo paso»

Autor: FA
Fecha: 2026-12-23

La primera entrega, en siete solicitudes de código, en este orden. Cada tarea empieza por su
prueba, que falla. Con las cinco primeras (T1 a T47), R44 de Talento puede encender las
invitaciones del equipo.

## Solicitud 1: la base

- [ ] T1 Los siete plazos y `identidad.puede_dar_accesos(cuenta)`. Cumple: RF-NEG-15,
  RNF-CFG-01. Hecho cuando: dice sí para una dueña y quien administra el equipo, y no para un
  vendedor o quien busca trabajo.
- [ ] T2 La forma de la app, con sellos sin quién. Cumple: RF-NEG-15. Hecho cuando: pasan los
  estados imposibles de `app-de-codigos.test.ts`.
- [ ] T3 Las apps de antes. Necesita: T1, T2. Cumple: RF-NEG-15. Hecho cuando: las activas
  siguen valiendo si su cuenta ya da accesos, y las que no dieron su primer código quedan
  quitadas y sin clave.
- [ ] T4 La prueba de quién es y `anotar_prueba`. Necesita: T1. Cumple: RF-NEG-15. Hecho cuando:
  cierra la sesión de antes, conserva el negocio activo y rechaza otra cuenta u otro sistema.
- [ ] T5 `app_de` y `exigir_app_que_vale`, con su candado. Necesita: T3. Cumple: RF-NEG-15.
  Hecho cuando: cada situación sale de una sola función.
- [ ] T6 Preparar con la prueba y dar el primer código. Necesita: T4, T5. Cumple: RF-NEG-15.
  Hecho cuando: pasan 11 minutos, ya usada, otra sesión y la espera de 48 horas.
- [ ] T7 `mi_app`: lo que lee la pantalla, si hubo otra, y la fecha cuando la cuenta empieza a
  dar accesos. Necesita: T6. Cumple: RF-NEG-15. Hecho cuando: pasa «tenía app desde antes de
  tener negocio».
- [ ] T8 Quitar una app, cerrar las sesiones y `no_fui_yo`. Necesita: T6. Cumple: RF-NEG-15.
  Hecho cuando: funciona con el código bloqueado, y sobre una app que ya vale responde CV364.
- [ ] T9 `comprobar_mi_app`, y los códigos equivocados cierran la sesión que los mandó.
  Necesita: T6. Cumple: RF-NEG-15. Hecho cuando: comprobar gasta el código y no da accesos.
- [ ] T10 Las puertas del negocio miran la app. Necesita: T5. Cumple: RF-NEG-15, RF-NEG-05,
  RF-TAL-18. Hecho cuando: con la app en espera no se invita, cambia un rol ni reactiva, y sí se
  suspende.
- [ ] T11 Los pedidos de acceso. Necesita: T6. Cumple: RF-NEG-15, RF-NEG-12. Hecho cuando: sin
  el primer código no se acepta, y CV111 ya no anota una app.
- [ ] T12 `PUERTAS_QUE_DAN_ACCESO` en el verificador. Necesita: T10, T11. Cumple: RF-NEG-15,
  RF-NEG-05. Hecho cuando: una puerta inventada que suma a alguien hace fallar la revisión.
- [ ] T13 El servidor traduce CV360 a CV369, con sus textos. Necesita: T10. Cumple: RF-NEG-15,
  EX-04. Hecho cuando: invitar en espera responde con una frase, no con un 500.
- [ ] T14 Carreras: dos apps, «No fui yo» al terminar la espera, y dar mientras se quita.
  Necesita: T8, T10. Cumple: RF-NEG-15. Hecho cuando: cien vueltas dejan una sola situación.
- [ ] T15 El inventario, `DERIVA_PERMITIDA`, `identidad.md` y la revisión adversaria. Necesita:
  T7, T9, T12, T13, T14. Cumple: RF-NEG-15, RNF-PRI-06. Hecho cuando: cada hallazgo tiene su
  prueba.

## Solicitud 2: estrenar

- [ ] T16 Los ganchos de Better Auth. Necesita: T15. Cumple: RF-NEG-15. Hecho cuando: con el
  Google falso nace una sesión nueva con su prueba y la de antes queda cerrada.
- [ ] T17 Otro Google con y sin cuenta, Google caído y cancelar. Necesita: T16. Cumple:
  RF-NEG-15. Hecho cuando: en los cuatro la dueña sigue en su cuenta y no nace ninguna otra.
- [ ] T18 Ordenar: las rutas del segundo paso en su archivo, y un solo lugar que revisa el
  código. Necesita: T15. Cumple: RF-NEG-15. Hecho cuando: las pruebas de hoy pasan sin tocarlas.
- [ ] T19 Las rutas de preparar, comprobar y «No fui yo». Necesita: T17, T18. Cumple: RF-NEG-15,
  EX-04. Hecho cuando: pasa `estrenar-la-app.test.ts`, también con un pedido de otro sitio.
- [ ] T20 `GET /api/cuenta` dice la app. Necesita: T7, T18. Cumple: RF-NEG-15. Hecho cuando: el
  contrato solo suma un campo.
- [ ] T21 Las ayudas de las pruebas saben dejar «una app que ya vale». Necesita: T19. Cumple:
  RF-NEG-15. Hecho cuando: pasan todas las suites que hoy anotan una app.
- [ ] T22 La maqueta en `prototipos/talento-rediseno/`. Cumple: RF-NEG-15, RNF-USA-01. Hecho
  cuando: la persona la vio en el celular y en la computadora.
- [ ] T23 Diez personas miran la maqueta, cinco que anotaron su app y cinco que no. Necesita:
  T22. Cumple: RF-NEG-15, RNF-USA-01. Hecho cuando: cuatro de cada cinco aciertan, y se anota
  cuántas, sin nombres.
- [ ] T24 Los textos. Necesita: T23. Cumple: RF-NEG-15, EX-04, EX-19. Hecho cuando: ninguno se
  arma a mano y cada fecha sale completa.
- [ ] T25 `Marco` suma el hueco `aviso`, con su historia. Cumple: RF-NEG-15, RNF-USA-01. Hecho
  cuando: se ve a 375 px en claro y oscuro.
- [ ] T26 Ordenar: una sola pieza para preparar la app y dar el código. Cumple: RF-NEG-15. Hecho
  cuando: las pruebas de punta a punta de hoy pasan sin tocarlas.
- [ ] T27 Preparar con Google, en «Su equipo» y en el panel. Necesita: T19, T24, T26. Cumple:
  RF-NEG-15, RF-TAL-18, RF-TAL-06. Hecho cuando: vuelve al mismo lugar y sigue, también desde
  otra app.
- [ ] T28 El aviso arriba, con «Comprobar que es la mía» y «No fui yo». Necesita: T20, T24, T25.
  Cumple: RF-NEG-15. Hecho cuando: sale en dos sesiones, ninguna lo esconde y se relee al volver
  a la pestaña sin gastar lecturas.
- [ ] T29 La tarjeta en Mi cuenta, ofrecer la app al abrir el negocio y qué hacer después de «No
  fui yo». Necesita: T28. Cumple: RF-NEG-15, RNF-USA-01. Hecho cuando: pasan los tres
  recorridos.
- [ ] T30 Cerrar la puerta vieja. Necesita: T27. Cumple: RF-NEG-15. Hecho cuando:
  `anotar_mi_segundo_paso` y `anotar_segundo_paso` responden que se intente de nuevo, y `pnpm
  foto` lo muestra.
- [ ] T31 El recorrido del ataque entero. Necesita: T28, T30. Cumple: RF-NEG-15. Hecho cuando:
  la sesión de Luis termina cerrada y nadie entró.
- [ ] T32 axe, `revisor-de-pantallas` y la revisión adversaria. Necesita: T29, T31. Cumple:
  RF-NEG-15, RNF-USA-01. Hecho cuando: no queda un hallazgo sin su prueba.

## Solicitud 3: confirmar

- [ ] T33 `exigir_codigo_del_equipo`, nueva o reemplazando la de R44. Necesita: T15. Cumple:
  RF-NEG-15, RF-TAL-25. Hecho cuando: un código repetido se rechaza, y una app en espera
  también.
- [ ] T34 La confirmación y la estancia continua. Necesita: T15. Cumple: RF-NEG-15, RF-TAL-06.
  Hecho cuando: cambiar de rol la conserva; salir y volver, no.
- [ ] T35 La parte `apps`, nunca en un rol que se da por pedido. Cumple: RF-NEG-15, RF-TAL-25.
  Hecho cuando: quien revisa no la tiene.
- [ ] T36 El caso: la tabla, abrirlo, la cuenta detenida y las invitaciones en pausa. Necesita:
  T15. Cumple: RF-NEG-15, RF-TAL-18. Hecho cuando: nadie da ni acepta con un caso abierto.
- [ ] T37 `apps_por_confirmar` y `confirmar_app`. Necesita: T33, T34, T35, T36. Cumple:
  RF-NEG-15, RF-TAL-25. Hecho cuando: pasan sí, «No fue él» en espera y ya valiendo, uno mismo,
  y una app que cambió.
- [ ] T38 Carreras: confirmar una app que se quita, y aceptar al abrirse el caso. Necesita: T37.
  Cumple: RF-NEG-15. Hecho cuando: cien vueltas sin mezcla ni traba.
- [ ] T39 El guion `app-del-equipo.ts`, con su ensayo: confirmar o quitar. Necesita: T37.
  Cumple: RF-NEG-15, RF-TAL-06. Hecho cuando: con otra hora se niega, y no dice ningún correo.
- [ ] T40 Las rutas y su contrato. Necesita: T37. Cumple: RF-NEG-15, RF-TAL-25, EX-04. Hecho
  cuando: quien no tiene la parte recibe 404 y repetir da lo mismo.
- [ ] T41 La pantalla de apps por confirmar. Necesita: T32, T40. Cumple: RF-NEG-15, RF-TAL-25,
  RNF-USA-01. Hecho cuando: dice la hora y si reemplaza a otra.
- [ ] T42 Su recorrido de punta a punta. Necesita: T41. Cumple: RF-NEG-15, RF-TAL-06. Hecho
  cuando: Marta confirma y queda anotado.
- [ ] T43 La guía del administrador y la revisión adversaria. Necesita: T38, T39, T42. Cumple:
  RF-NEG-15. Hecho cuando: no queda un hallazgo sin su prueba.

## Solicitud 4: el flujo

- [ ] T44 `app-del-equipo.yml`, con ensayo en la imagen de Supabase y su prueba en
  `herramientas/`. Necesita: T43. Cumple: RF-NEG-15, RF-TAL-06. Hecho cuando: el ensayo pasa dos
  veces.
- [ ] T45 Confirmar la app de cada persona del equipo. Lo hace un administrador del repositorio.
  Necesita: T44. Cumple: RF-NEG-15, RF-TAL-06. Hecho cuando: el guion dice que no falta ninguna.

## Solicitud 5: el panel lo exige

- [ ] T46 `portero.abrir_equipo_de` pide la confirmación, sin un caso y con un código dado
  después de la app. Necesita: T45. Cumple: RF-NEG-15, RF-TAL-06, RF-TAL-25. Hecho cuando: una
  app sin confirmar no abre, por más tiempo que pase.
- [ ] T47 El panel dice qué falta y quién lo da, y la revisión adversaria. Necesita: T46.
  Cumple: RF-NEG-15, EX-04, RF-TAL-06. Hecho cuando: pasa el recorrido de una persona nueva.

## Solicitud 6: los casos

- [ ] T48 `pedir_ayuda`. Necesita: T47. Cumple: RF-NEG-15. Hecho cuando: pide la prueba, cierra
  las demás sesiones, y otro toque no abre otro ni cierra nada.
- [ ] T49 `identidad.acceso_dado`, lo que se rellena de antes y las tres puertas que escriben.
  Necesita: T47. Cumple: RF-NEG-15, RF-TAL-18. Hecho cuando: invitar, cambiar un rol y reactivar
  dejan su fila.
- [ ] T50 A quién se le dio acceso con esa app, con la cadena de esa tienda, y quitarlo sin
  cambiar de negocio. Necesita: T48, T49. Cumple: RF-NEG-15. Hecho cuando: nadie de otra tienda
  sale.
- [ ] T51 `resolver_caso`, con sus tres respuestas. Necesita: T48. Cumple: RF-NEG-15, RF-TAL-25.
  Hecho cuando: cancela las invitaciones, cierra el acceso del equipo si no era suya, y nadie
  resuelve el propio.
- [ ] T52 La cola, si el RUC es de ella, y cada lectura anotada. Necesita: T48. Cumple:
  RF-NEG-15, RF-TAL-25. Hecho cuando: no dice en qué tiendas trabaja.
- [ ] T53 Carreras: abrir y dar, dos que resuelven, olvidar con un caso. Necesita: T51. Cumple:
  RF-NEG-15. Hecho cuando: ningún acceso nace después del caso.
- [ ] T54 Las rutas. Necesita: T50, T51, T52. Cumple: RF-NEG-15, EX-04, RF-TAL-25. Hecho cuando:
  pasa `casos-de-apps.test.ts`.
- [ ] T55 La maqueta de Rosa y del panel. Cumple: RF-NEG-15, RNF-USA-01. Hecho cuando: la
  persona la vio.
- [ ] T56 Las pantallas de Rosa: las tres salidas, el caso y a quién se le dio acceso. Necesita:
  T54, T55. Cumple: RF-NEG-15, EX-04, RNF-USA-01. Hecho cuando: avisa antes que no podrá sumar
  gente.
- [ ] T57 El panel de casos. Necesita: T54, T55. Cumple: RF-NEG-15, RF-TAL-25. Hecho cuando:
  solo ofrece quitar o dejar.
- [ ] T58 La alarma en la vigía. Necesita: T48. Cumple: RF-NEG-15. Hecho cuando: la segunda vez
  en 30 días y un caso de 2 días hacen fallar la corrida, solo con cuentas.
- [ ] T59 Recuperar de punta a punta, axe y la revisión adversaria. Necesita: T53, T56, T57,
  T58. Cumple: RF-NEG-15. Hecho cuando: la app siguiente espera como la primera.

## Solicitud 7: olvidar, plazos y copias

- [ ] T60 Olvidar vacía la clave y cierra el caso. Necesita: T59. Cumple: RF-NEG-15, RF-TAL-16.
  Hecho cuando: si la cuenta sigue por su negocio, nada cambia.
- [ ] T61 Descartar las apps sin primer código y vaciar a los 2 años. Necesita: T59. Cumple:
  RF-NEG-15, RNF-PRI-06. Hecho cuando: quedan solo números, y repetirlo no cambia nada.
- [ ] T62 Su fase en `anonimizar_vencidos`. Necesita: T61. Cumple: RF-NEG-15, RNF-PRI-06. Hecho
  cuando: dos trabajadores no toman lo mismo.
- [ ] T63 La app quitada y el caso, en `control.acceso_retirado`. Espera a R21 (sus T49 a T63);
  si R21 va después, la hace R21. Necesita: T60. Cumple: RF-NEG-15, RF-TAL-16. Hecho cuando:
  restaurar no revive una app quitada y un caso abierto vuelve a detener la cuenta.
- [ ] T64 Los documentos y la revisión adversaria. Necesita: T62, T63. Cumple: RF-NEG-15,
  RF-TAL-16, RNF-PRI-06. Hecho cuando: el inventario y `identidad.md` dicen lo que hace el
  código.
