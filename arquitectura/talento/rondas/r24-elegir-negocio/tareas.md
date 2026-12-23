# R24 Elegir en qué negocio entrar: las tareas

Autor: FA
Fecha: 2026-12-22

Dos solicitudes: la primera, el servidor y el cliente, sin nada nuevo a la
vista; la segunda, la maqueta y las pantallas. Ninguna empieza hasta que el
plan, aprobado el 23-dic-2026, esté en `main`.

## Solicitud 1: el servidor y el cliente

- [x] T1 Pasar el plan por el subagente `arquitecto` y mirar qué cambió en
  `main` desde el 22-dic-2026: R30 (#671) en el cliente y la T17 de «Entrar
  con Google». Lo que cambie una decisión se escribe en el plan y se vuelve a
  aprobar. Cumple: RNF-SEG-01.
  Hecho cuando: el plan dice qué encontró el arquitecto y qué se hizo.
  (hecha por FA, 2026-12-23)
- [x] T2 `GET /api/negocios` en su propio montaje, que `rutasDeLaSesion`
  reutiliza, y montada en Talento. Prueba primero: «con dos negocios vienen
  los dos, con el rol de cada uno y el último usado primero, también después
  de salir y volver a entrar; no viene uno donde la suspendieron ni el de otra
  persona; sin sesión, 401». Necesita: T1. Cumple: RF-TAL-02, RF-TAL-18,
  RNF-SEG-01.
  Hecho cuando: esa prueba pasa y las rutas de la sesión del sistema de
  gestión siguen pasando sin cambiarlas. (hecha por FA, 2026-12-23)
- [x] T3 `negocioPorElegir` en `GET /api/cuenta`, optativo: el sistema de
  gestión no lo manda. Prueba primero: «con dos es
  verdadero y no se elige ninguno; con uno entra y es falso; sin ninguno es
  falso; si al entrar al único se cruza con otro pedido, es verdadero». Una
  prueba cuenta las consultas de quien ya tiene negocio activo: las mismas que
  hoy. Necesita: T1. Cumple: RF-TAL-02.
  Hecho cuando: esas pruebas pasan, con la carrera en `pruebas/carreras/`.
  (hecha por FA, 2026-12-23)
- [x] T4 `lectorDeSesion` lee la sesión una sola vez por pedido, también entre
  dos lectores de la misma aplicación, y recuerda el negocio recién anotado
  (plan, decisión 5 y «Lo que encontró el arquitecto»). Empieza cuando el
  arreglo de la entrada esté en `main`. Prueba primero: «dos llamadas en el
  mismo pedido, desde dos lectores, hacen una consulta; en el pedido siguiente
  a una baja, ya no entra; publicar como primer pedido de una sesión nueva, con
  un solo negocio, lee una vez y anota una vez». Necesita: T1. Cumple:
  RNF-SEG-01, RF-TAL-18.
  Hecho cuando: esa prueba pasa y también las de elegir, abrir un negocio y
  aceptar una invitación. (hecha por FA, 2026-12-23)
- [x] T5 `exigirLaPestana` con la opción de comparar solo si los encabezados
  llegan. Prueba primero: «sin encabezados pasa y no lee la sesión; con otro
  negocio, 409; con otra persona, 409 con su texto; con un solo negocio y la
  sesión vacía, el encabezado de ese negocio pasa; sin la opción, faltar sigue
  siendo 400». Necesita: T4. Cumple: RNF-SEG-01.
  Hecho cuando: esa prueba pasa y las que ya tenía el sistema de gestión siguen
  igual. (hecha por FA, 2026-12-23)
- [x] T6 Montarla en Talento, después del tope del cuerpo, con sus rutas libres
  anotadas; lo no anotado es de negocio (plan, decisión 4). Prueba primero:
  «con otro negocio, invitar, sumar un local, guardar y publicar un aviso y
  responder una postulación dan 409 y la base queda igual; postular, el perfil
  y lo público no comparan», y otra que exige que cada ruta de Talento esté
  anotada como de negocio, de la persona o libre, con `POST /api/negocios`
  fuera de las de negocio. Necesita: T5.
  Cumple: RNF-SEG-01, EX-12.
  Hecho cuando: las dos pasan, y la carrera «cambia de negocio entre la
  comprobación y el guardado» no guarda en el otro. (hecha por FA, 2026-12-23)
- [x] T7 `pedir` manda la persona y el negocio de la pestaña y entrega aparte
  el 409 de otro negocio y el de otra persona. Si la T17 de «Entrar con
  Google» ya lo trajo, solo se usa; se corrige ahí su «Talento sigue sin
  mandarlos» (plan, decisión 9). Prueba primero: «manda los dos cuando los
  sabe y ninguno cuando no; lo público y `/api/auth` salen sin ellos; el 409
  avisa una vez, por su clave, y la respuesta sigue llegando a quien pidió; ese
  409 conserva el número de la operación, y lo pendiente de un negocio no se
  usa en otro». Necesita: T6. Cumple: RNF-SEG-01, EX-12.
  Hecho cuando: esa prueba pasa y las de `paquetes/cliente-web` siguen
  pasando. (hecha por FA, 2026-12-23)
- [x] T8 Poner al día `arquitectura/modulos/identidad.md`: Talento sirve la
  lista, dice si falta elegir y compara la pestaña si dice quién es; corregir
  los comentarios de `pestana.ts` y de su prueba que dicen que Talento no la
  monta.
  Necesita: T3, T7. Cumple: RF-TAL-02.
  Hecho cuando: el documento y el comentario dicen lo que hace el código.
  (hecha por FA, 2026-12-23)
- [x] T9 `pnpm verificar` y `npm run verificar`, `/revision-adversaria` y la
  solicitud 1 en borrador. Necesita: T2, T3, T7, T8. Cumple: RNF-SEG-01.
  Hecho cuando: las dos verificaciones pasan y cada hallazgo tiene su arreglo
  con prueba o su motivo.
  (hecha por FA, 2026-12-23)

## Solicitud 2: la maqueta y las pantallas

- [ ] T10 Dibujar en `prototipos/talento-rediseno/` la lista, el nombre del
  negocio, «Cambiar de negocio», el aviso de dos pestañas, «ya no tiene
  acceso» con varios, uno y ningún negocio, y la lista que no cargó.
  Necesita: T9. Cumple: EX-10, EX-18.
  Hecho cuando: las pruebas de la maqueta pasan a 375 px y en computadora, en
  claro y en oscuro, y quien aprueba la vio.
- [ ] T11 Los textos nuevos en el catálogo, con la skill `textos`, y el nombre
  de cada rol desde el catálogo que ya existe. Necesita: T10. Cumple: EX-04.
  Hecho cuando: la revisión de textos pasa y ninguna pantalla nueva escribe un
  texto a mano.
- [ ] T12 El regreso con lista cerrada en `src/negocio.ts`, y los cargadores
  que dicen qué pantalla se pidió. Prueba primero: «acepta las siete pantallas
  de negocio y Mi cuenta; con otra dirección, otro sitio o un
  número mal escrito va a `/avisos`», y otra que recorre las rutas de negocio y
  exige que estén en la lista. Necesita: T9. Cumple: RF-TAL-02.
  Hecho cuando: las dos pasan.
- [ ] T13 La pantalla `/elegir-negocio` con `ListaParaElegir`, y el negocio de
  la pestaña guardado en un solo lugar (plan, decisión 6). Prueba primero:
  «muestra nombre, rol y el último usado; al tocar abre lo pedido, el menú pasa
  a ser el del negocio y “atrás” no vuelve a la lista; quien nunca tuvo uno va
  a su cuenta; si la lista no carga lo dice y deja reintentar; si elegir
  falla, se queda con su error». Al fijar la pestaña, los pedidos empiezan a
  decir quién es: otra prueba exige que las acciones de negocio de la web
  manden los dos encabezados (plan, decisión 4). Si la persona de la pestaña
  cambia sin recargar, se llama a `olvidarOperaciones`, si hace falta.
  Necesita: T11, T12. Cumple: RF-TAL-02, RF-TAL-18, RNF-SEG-01, EX-04, EX-10,
  EX-18.
  Hecho cuando: esas pruebas pasan y la ruta está declarada en
  `pruebas-e2e/rutas-por-quien.ts`.
- [ ] T14 `sinNegocio()` lleva a la lista cuando falta elegir, con la pantalla
  pedida. Prueba primero, de punta a punta: «con dos negocios, Mis avisos
  muestra la lista y después solo los avisos del elegido; el enlace de un
  aviso y postular no la muestran; con uno entra como hoy».
  Necesita: T13. Cumple: RF-TAL-02.
  Hecho cuando: esas tres pasan.
- [ ] T15 Mi cuenta ofrece elegir a quien trabaja en alguno, y registrar solo
  a quien no tiene ninguno. Prueba primero: «con dos, y con la baja en la
  sesión abierta, no aparece “Todavía no registró su negocio”; si la cuenta no
  responde, tampoco». Necesita: T13. Cumple: RF-TAL-02, EX-04.
  Hecho cuando: esa prueba pasa.
- [ ] T16 El marco pide la lista sin esperarla y, con dos o más, dice el
  negocio y ofrece «Cambiar de negocio»; a quien le falta elegir, el menú le
  ofrece «Ir a mi negocio». Prueba primero: «con dos y sin elegir, desde el
  inicio se llega a la lista por el menú; con la lista detenida, la página de
  quien tiene uno ya se ve; con uno no aparece nada; si
  falla, se vuelve a pedir al regresar; quien no tiene negocio no la pide».
  Necesita: T13. Cumple: RF-TAL-02, EX-10.
  Hecho cuando: esa prueba pasa y el nombre, al llegar, no mueve la página.
- [ ] T17 Cambiar sin recargar: se anota, se vacía lo guardado del anterior,
  se relee quién mira y se abre Mis avisos. Prueba primero, de punta a punta:
  «cambia sin pasar por Google y no se ve ni un momento un aviso del otro; el
  aviso a medio escribir no aparece en la boutique y está igual al volver a la
  panadería». Necesita: T16. Cumple: RF-TAL-02, RNF-SEG-01, EX-12.
  Hecho cuando: esa prueba pasa.
- [ ] T18 El aviso de dos pestañas al guardar. Prueba primero, de punta a
  punta: «con una invitación a medio escribir y el negocio cambiado en otra
  pestaña, no se guarda, lo escrito sigue ahí, “Seguir en” permite enviarla al
  negocio correcto y cerrar el aviso no cambia nada; guardar un aviso a medio
  escribir hace lo mismo; con la sesión sin negocio, ofrece seguir o elegir; el
  409 de un pedido que salió antes de cambiar de negocio en la misma pestaña no
  saca el aviso (`alNoCoincidir`)».
  Necesita: T17.
  Cumple: RNF-SEG-01, EX-04, EX-12.
  Hecho cuando: esa prueba pasa.
- [ ] T19 El mismo aviso al volver a la pestaña, y cuando el marco se relee, en
  una pantalla de negocio. Prueba primero: «si cambió el negocio, sale el aviso
  y no se vuelve a leer la página; `router.invalidate()` después de guardar no
  pasa la pestaña al otro negocio; si cambió la persona, o en otra pantalla, se
  vuelve a leer como
  hoy». Necesita: T18. Cumple: RNF-SEG-01, EX-12.
  Hecho cuando: esa prueba pasa y las de `al-volver.test.ts` que no hablan del
  negocio siguen igual.
- [ ] T20 La baja con la sesión abierta, al abrir una pantalla y al guardar.
  Prueba primero, de punta a punta: «la sacan de la boutique y en lo siguiente
  que toca lee que ya no tiene acceso y se le ofrece la panadería; sin
  ninguno, lo lee en palabras; un aviso que no es de este negocio no se toma
  por una baja». Necesita: T14, T15. Cumple: RF-TAL-18, RNF-SEG-01, EX-04.
  Hecho cuando: esa prueba pasa.
- [ ] T21 Datos al límite y revisión de pantallas: nombres largos y muchos
  negocios, 375 px y computadora, claro y oscuro, teclado y lector, el peso de
  la web, y el subagente `revisor-de-pantallas`. Necesita: T17, T19, T20.
  Cumple: EX-10, EX-18.
  Hecho cuando: las pruebas pasan y cada hallazgo tiene su arreglo o su
  motivo.
- [ ] T22 En `RF-TAL.md`, el caso de R24 pasa a regir y se retira el que decía
  que con más de uno no se elige ninguno; el comentario de `app.ts` que dice
  que Talento no tiene esta pantalla se corrige. Necesita: T20.
  Cumple: RF-TAL-02.
  Hecho cuando: el requerimiento, el comentario y las pruebas dicen lo mismo.
- [ ] T23 `pnpm verificar` y `npm run verificar`, `/revision-adversaria`,
  `/validar` y la solicitud 2 en borrador. Necesita: T21, T22.
  Cumple: RNF-SEG-01.
  Hecho cuando: las verificaciones pasan y el veredicto está en la solicitud.
- [ ] T24 La prueba con una persona que no es del equipo: en su celular, con
  dos negocios de prueba, llega a los avisos de uno y pasa al otro sin que
  nadie le explique. La hace una persona, no una sesión. Necesita: T23.
  Cumple: RF-TAL-02, EX-10.
  Hecho cuando: la solicitud dice qué hizo, dónde dudó y qué se corrigió.
