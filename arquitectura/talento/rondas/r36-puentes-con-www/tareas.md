# R36 Puentes con www: las tareas

Autor: FA
Fecha: 2026-12-22

Tres solicitudes de código, en el orden de `plan.md`, «El orden de la
ronda»: la primera (T1 y T2) no espera a nadie y va antes de prender la
bandera de www; la segunda (T3 a T10) y la tercera (T11 a T13) esperan a la
#660 (R12, solicitud 4b), y la tercera además a que en www existan
`/talento/` y el ancla `#buscar-trabajo`. Cada tarea empieza por su prueba,
que falla.

## Solicitud 1: las marcas de www

- [ ] T1 La migración de las cuatro marcas (`herramienta`, `articulo`,
  `sitio` y `compartido`) en `paquetes/base/migraciones-talento-comunidad/`,
  sellada con `pnpm candado` y con la foto rehecha. Primero la prueba en el
  motor. Cumple: RF-TAL-24.
  Hecho cuando: «RF-TAL-24: ?de=herramienta, articulo, sitio y compartido se
  reconocen por su marca» y «RF-TAL-24: el catálogo sigue completo y sin
  cruces con las cuatro marcas» pasan, y `pnpm candado` no pide nada.
- [ ] T2 Los nombres de las cuatro marcas en el catálogo de textos (duda 6),
  y la prueba de que la marca desconocida sigue por dominio. Necesita: T1.
  Cumple: RF-TAL-24.
  Hecho cuando: «RF-TAL-24: cada origen tiene su nombre en el catálogo» y
  «RF-TAL-24: una marca desconocida se reconoce por el dominio» pasan.

## Solicitud 2: volver adonde estaba

- [ ] T3 La forma de la dirección de un aviso pasa a un archivo sin Zod de
  los contratos de `empleo`, y el servidor la usa. Solo ordena: no cambia lo
  que acepta. Cumple: RF-TAL-44.
  Hecho cuando: las pruebas de hoy de la dirección del aviso en el servidor
  pasan sin cambiar, y la web puede importar la forma sin cargar Zod
  (`sin-zod.test.ts` pasa).
- [ ] T4 La lista cerrada de vueltas, `aplicaciones/talento/src/vuelta.ts`,
  con sus pruebas primero. Necesita: T3. Cumple: RF-TAL-44, RF-TAL-01.
  Hecho cuando: «RF-TAL-44: se vuelve a un aviso y a Publicar un aviso» y
  «RF-TAL-44: otro sitio, //, \, .., búsqueda, ancla, otra página y un texto
  largo no son vuelta» pasan.
- [ ] T5 Entrar con una vuelta: `/entrar` lee `?volver=` por la lista, pide a
  Google volver ahí y, si falla, vuelve a entrar con la misma vuelta; el botón
  de Google de la #660 la recibe. Necesita: T4. Cumple: RF-TAL-44, RF-TAL-01.
  Hecho cuando: «RF-TAL-44: el regreso a Google es la vuelta y el de error
  conserva la vuelta» y «RF-TAL-44: una vuelta fuera de la lista se lee como
  sin vuelta» pasan.
- [ ] T6 «Quiero postular» sin sesión manda a entrar con la vuelta de su
  aviso, en la página del aviso y en el aviso al lado de la lista. Necesita:
  T5. Cumple: RF-TAL-44, RF-TAL-08.
  Hecho cuando: «RF-TAL-44: sin sesión, postular vuelve al mismo aviso» pasa
  de punta a punta, en las dos formas de abrir el aviso.
- [ ] T7 «Publicar un aviso» sin sesión entra con su vuelta; sin negocio, va
  a registrarlo con la vuelta y, al terminar, vuelve. Registrar desde la
  cuenta sigue en la cuenta. Necesita: T5. Cumple: RF-TAL-44.
  Hecho cuando: «RF-TAL-44: el dueño sin sesión ni negocio vuelve a Publicar
  un aviso» pasa de punta a punta y «RF-TAL-44: registrar desde la cuenta
  vuelve a la cuenta» pasa.
- [ ] T8 «Para negocios» lleva a «Publicar un aviso»: el botón de Google
  vuelve ahí y, con sesión, la acción es «Publicar un aviso». Necesita: T7.
  Cumple: RF-TAL-45, RF-TAL-44.
  Hecho cuando: «RF-TAL-45: Para negocios, con y sin sesión, lleva a Publicar
  un aviso» pasa de punta a punta.
- [ ] T9 Dentro de otra aplicación, la página de entrar copia la dirección del
  aviso, y se quita la nota «no lleva al trabajo» (su clave sale del
  catálogo). Necesita: T5. Cumple: RF-TAL-44, RF-TAL-01.
  Hecho cuando: «RF-TAL-44: dentro de otra aplicación se copia el aviso» pasa
  y la prueba de textos no encuentra la clave vieja en uso.
- [ ] T10 La vuelta de Google no se cuenta: la nota de la pestaña al ir a
  Google y el contador que la lee y la borra. Necesita: T5. Cumple:
  RF-TAL-24.
  Hecho cuando: «RF-TAL-24: la primera página después de volver de Google no
  se cuenta; la siguiente sí» y «RF-TAL-24: sin almacenamiento, se cuenta como
  antes» pasan, y `revisor-privacidad` no encuentra nada de la persona en la
  nota (la solicitud lo dice). Con T4 a T9, la solicitud pasa por
  `/revision-adversaria`.

## Solicitud 3: de vuelta a www

- [ ] T11 La maqueta muestra la lista vacía con «Mientras tanto, arme su CV y
  su mensaje» y el pie con «Guías para buscar trabajo» y la línea de
  confianza, en `prototipos/talento-rediseno/`. Cumple: RF-TAL-45.
  Hecho cuando: la maqueta lo muestra a 375 píxeles en claro y oscuro, sus
  pruebas pasan y la fundadora la aprobó (la solicitud lo dice).
- [ ] T12 El marco acepta la línea de confianza optativa, con su historia y su
  prueba; los textos y los dos destinos con `utm_campaign=talento` entran al
  catálogo. Necesita: T11. Cumple: RF-TAL-45, RF-TAL-19.
  Hecho cuando: «RF-TAL-45: el marco pinta la línea de confianza solo si se
  la pasan» y «RF-TAL-45: los destinos a www salen del catálogo y solo llevan
  la marca de campaña» pasan, y la captura del pie a 360 píxeles no se corta.
- [ ] T13 La lista vacía con su enlace y el pie de cada página con el enlace
  a las guías y la línea. Necesita: T12. Cumple: RF-TAL-45, RF-TAL-19,
  RF-TAL-07.
  Hecho cuando: «RF-TAL-45: la lista vacía ofrece las herramientas de www; con
  avisos, no» y «RF-TAL-19: cada página dice Coddvisor Talento, la línea
  privada, el libro, las guías y la línea de confianza, sin faltas de
  accesibilidad» pasan, la prueba del peso sigue bajo el techo, y
  https://www.coddvisor.com/talento/ responde 200 el día que se une (la
  solicitud lo dice).
