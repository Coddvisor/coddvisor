# R38 Puentes con www: las tareas

Autor: FA
Fecha: 2026-12-22

Tres solicitudes de código, en el orden de `plan.md`, «El orden de la
ronda»: la primera (T1 y T2) no espera a nadie y va antes de prender la
bandera de www; la segunda (T3 a T6) espera a la #671 (R30), que crea
`regreso.ts`; la tercera (T7 a T9) espera a que en www existan `/talento/` y
el ancla `#buscar-trabajo`. Volver al aviso después de entrar, abrir el panel
de postular y lo que se copia dentro de otra aplicación no son tareas de esta
ronda: los hace la #671. Cada tarea empieza por su prueba, que falla.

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

## Solicitud 2: volver a «Publicar un aviso»

Depende de la #671 (R30, solicitud 1): sin `regreso.ts` unido, no empieza.

- [ ] T3 Un destino más en `regreso.ts`: `A_PUBLICAR` y la lectura de la
  marca `para`, que solo acepta `publicar`; `/entrar` la lee después del
  número de aviso de R30. Con sus pruebas primero, en `regreso.test.ts`.
  Cumple: RF-TAL-44, RF-TAL-01.
  Hecho cuando: «RF-TAL-44: para=publicar vuelve a Publicar un aviso y, si
  Google falla, a entrar con la misma marca», «RF-TAL-44: otra palabra, una
  dirección u otro texto en para lleva a la cuenta» y «RF-TAL-44: con un
  aviso válido, manda el regreso del aviso» pasan, y los casos de R30 siguen
  pasando sin cambiar.
- [ ] T4 «Publicar un aviso» sin sesión entra con `para=publicar`; sin
  negocio, va a registrarlo con la misma marca y, al terminar, vuelve.
  Registrar desde la cuenta sigue en la cuenta. Necesita: T3. Cumple:
  RF-TAL-44.
  Hecho cuando: «RF-TAL-44: el dueño sin sesión ni negocio vuelve a Publicar
  un aviso» pasa de punta a punta y «RF-TAL-44: registrar desde la cuenta
  vuelve a la cuenta» pasa.
- [ ] T5 «Para negocios» lleva a «Publicar un aviso»: `DESDE_PARA_NEGOCIOS`
  vuelve ahí y, con sesión, la acción es «Publicar un aviso». Necesita: T3.
  Cumple: RF-TAL-45, RF-TAL-44.
  Hecho cuando: «RF-TAL-45: Para negocios, con y sin sesión, lleva a Publicar
  un aviso» pasa de punta a punta.
- [ ] T6 La vuelta de Google no se cuenta: la nota de la pestaña al ir a
  Google y el contador que la lee y la borra. Vale para toda vuelta, también
  la del aviso de R30. Cumple: RF-TAL-24.
  Hecho cuando: «RF-TAL-24: la primera página después de volver de Google no
  se cuenta; la siguiente sí» y «RF-TAL-24: sin almacenamiento, se cuenta como
  antes» pasan, y `revisor-privacidad` no encuentra nada de la persona en la
  nota (la solicitud lo dice). Con T3 a T5, la solicitud pasa por
  `/revision-adversaria`.

## Solicitud 3: de vuelta a www

- [ ] T7 La maqueta muestra la lista vacía con «Mientras tanto, arme su CV y
  su mensaje» y el pie con «Guías para buscar trabajo» y la línea de
  confianza, en `prototipos/talento-rediseno/`. Cumple: RF-TAL-45.
  Hecho cuando: la maqueta lo muestra a 375 píxeles en claro y oscuro, sus
  pruebas pasan y la fundadora la aprobó (la solicitud lo dice).
- [ ] T8 El marco acepta la línea de confianza optativa, con su historia y su
  prueba; los textos y los dos destinos con `utm_campaign=talento` entran al
  catálogo. Necesita: T7. Cumple: RF-TAL-45, RF-TAL-19.
  Hecho cuando: «RF-TAL-45: el marco pinta la línea de confianza solo si se
  la pasan» y «RF-TAL-45: los destinos a www salen del catálogo y solo llevan
  la marca de campaña» pasan, y la captura del pie a 360 píxeles no se corta.
- [ ] T9 La lista vacía con su enlace y el pie de cada página con el enlace
  a las guías y la línea. Necesita: T8. Cumple: RF-TAL-45, RF-TAL-19,
  RF-TAL-07.
  Hecho cuando: «RF-TAL-45: la lista vacía ofrece las herramientas de www; con
  avisos, no» y «RF-TAL-19: cada página dice Coddvisor Talento, la línea
  privada, el libro, las guías y la línea de confianza, sin faltas de
  accesibilidad» pasan, la prueba del peso sigue bajo el techo, y
  https://www.coddvisor.com/talento/ responde 200 el día que se une (la
  solicitud lo dice).
