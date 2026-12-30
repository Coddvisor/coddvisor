# R55 Planes: el plan

Autor: FA
Fecha: 2026-12-30
Aprobó: FA, 2026-12-30

Va en tres solicitudes: la base y la ruta; la página con el menú y el pedido; y los
botones «Ver planes». Lo revisó el subagente arquitecto contra el código.

## Lo que se construye

El dueño es `empleo`. No hay tablas nuevas y nada baja al teléfono.

| Qué | Dónde | Cumple | Solicitud |
|---|---|---|---|
| `configuracion.planes_del_negocio(claves)`: los planes activos y el suyo, con su texto, si es el suyo, hasta cuándo vale y los derechos pedidos | Migración en `paquetes/base/migraciones-talento-comunidad/`; `configuracion.md` y la regla 6 de BD-15 la nombran | RF-TAL-62, RF-PLA-02 | 1 |
| La columna `se_elige` en `empleo.asunto_de_mensaje`; los catálogos dan en `asuntos` solo los que se eligen y en `asuntosAparte` los demás | Migración, `modulos/empleo/servidor/rutas.ts`, `contratos/escribanos.ts` | RF-TAL-47 | 1 |
| `GET /api/talento/negocio/planes`: los planes y lo que traen, solo para quien publica en algún local | `modulos/empleo/servidor/rutas-de-planes.ts`, `contratos/planes.ts` | RF-TAL-62, RF-TAL-18, RF-PLA-02 | 1 |
| El asunto `otro_plan` | Migración | RF-TAL-47 | 2 |
| La página `/negocio/planes`, que baja aparte | `aplicaciones/talento/src/rutas/planes.tsx` y `pantalla-de-planes.tsx`. Lo usado lo pide a `publicaciones-del-mes`, de R43 | RF-TAL-62, RF-TAL-05, RF-TAL-51, EX-04, EX-08, EX-10, EX-18, EX-19 | 2 |
| «Me interesa este plan»: el diálogo que escribe a Coddvisor | `aplicaciones/talento/src/piezas/` | RF-TAL-62, RF-TAL-47 | 2 |
| «Planes» en la cabecera de la computadora y en la cuenta del celular | `src/menu.ts`, `Marco` | RF-TAL-59, EX-22, EX-26 | 2 |
| Variantes del catálogo: `Tarjeta` oscura, `Rejilla` de tres columnas, y `Marco` y `Menu` con una fila de un solo ancho | `paquetes/ui-web`, `paquetes/ui-recetas` | EX-08, EX-18 | 2 |
| «Ver planes» en Mis avisos, junto a la frase de R43, y en Postulantes, con las postulaciones por día | `lista-de-mis-avisos.tsx`, `pantalla-de-postulantes.tsx` | RF-TAL-62, RF-TAL-51 | 3 |
| Lo mismo en Inicio, en «Lo que lograron sus avisos», con lo usado | La pantalla de R51 | RF-TAL-62 | 3 |

## Decisiones

1. **Los planes se leen por una función de `configuracion`.**
   - Se decidió: `empleo` la llama con los cinco derechos que muestra. Un plan
     inactivo sale solo si es el suyo. Si el negocio tiene dos tramos seguidos del
     mismo plan, «vale hasta» es el fin del último.
   - Se descartó: leer las tablas desde `empleo`. Los permisos alcanzan, pero un
     módulo no lee tablas de otro.
   - Se rompe si: hay decenas de planes. Hoy son tres.
2. **Lo usado sale de R43, sin contarlo otra vez.**
   - Se decidió: la página y el botón de Inicio piden `publicaciones-del-mes`, y esta
     ronda solo suma la ruta de los planes. R43 ya la tiene escrita, en su propia
     sesión, con la misma cuenta que deja publicar.
   - Se descartó: que esta ronda construyera también esa cuenta, como decía el plan que
     aprobó FA. Se cambió el mismo día, al saber que ya estaba hecha.
   - Se rompe si: uno de los dos pedidos falla. La página se ve sin la barra y lo dice;
     nunca con un cero.
3. **Lo que trae un plan es una lista de derechos, no de planes.**
   - Se decidió: la ruta pide las claves que Talento hace cumplir y la web pone el texto
     de cada una. Cuando otra ronda sume un derecho, como las cifras de cada aviso
     (R54), agrega su clave y su texto, y sale en la tabla.
   - Se descartó: mostrar todo derecho que haya en la base. Saldría uno sin texto, o uno
     que la pantalla todavía no respeta.
   - Se rompe si: un derecho nuevo no es un número, sino un sí o no. Su texto lo dice.
4. **El asunto va en una lista aparte y llega después que su filtro.**
   - Se decidió: la columna en la solicitud 1 y la fila en la 2. Si llegaran
     juntas, el servidor viejo lo ofrecería por unos minutos a quien busca trabajo.
   - Se descartó: usar «Una consulta», que no deja ver ni contar cuántos piden un
     plan sin abrir cada mensaje.
   - Se rompe si: la solicitud 2 se publica antes que la 1. Espera a que la 1 esté
     publicada.
5. **El nombre del plan va fuera de lo que se escribe.** La web lo pone al comienzo
   del mensaje al enviar. Dentro del campo, se podría borrar sin querer.
   - Se descartó: guardar el plan en su propia columna, que cambia la puerta de
     escribir para un dato que lee una persona.
   - Se rompe si: hay que contar pedidos por plan. Ahí sí se guarda.
6. **«Todavía no se puede contratar» es un texto, no un dato.** Hoy no existe cómo
   contratar ninguno. La ronda del cobro lo cambia junto con lo que cobra.
   - Se descartó: una columna «disponible» que nadie puede encender con verdad.
   - Se rompe si: el cobro llega para un plan y no para otro. Ahí es un dato, como
     pide RF-PLA-03.
7. **«Su plan hoy» va en oscuro,** como `prototipos/talento/`, la maqueta con la que
   FA comparó. `prototipos/talento-rediseno/` se pone igual en la solicitud 2.
8. **En el celular, «Planes» marca «Cuenta».** El `Marco` calcula la marca de la
   barra de abajo aparte de la de la cabecera, para que siempre haya una (EX-26).
   - Se descartó: una quinta pestaña abajo. Con «Inicio» y «Postulantes» no cabe.

## Pruebas

Cada una se escribe antes que su código y falla.

| Prueba | Cumple |
|---|---|
| Base: sin plan propio, el de fábrica; uno vigente con fin; dos tramos seguidos; uno vencido; uno inactivo que es el suyo; otro negocio no lo ve | RF-TAL-62, RF-PLA-02 |
| Servidor: un derecho cambiado en la base sale nuevo; nunca llega un precio; otro negocio no lo ve | RF-TAL-62, RF-PLA-02 |
| Servidor: quien solo revisa recibe 403; sin negocio, 404 | RF-TAL-62, RF-TAL-18 |
| Servidor: `otro_plan` no sale en `asuntos`, se envía, la cola lo nombra, repetirlo guarda uno y el plan no cambia | RF-TAL-62, RF-TAL-47 |
| Unidad: el menú de quien publica y de quien no; una sola marca en cada ancho | RF-TAL-59, EX-22, EX-26 |
| Navegador: el recorrido de Rosa, y Planes dice lo mismo que Mis avisos, también después de publicar; la dirección escrita a mano por quien solo revisa; sin red; el tope de mensajes del día, dicho en el diálogo | RF-TAL-62, RF-TAL-47, EX-04 |
| Navegador: 375 y 1440 px, claro y oscuro, letra grande, axe, una acción ámbar, las fechas | EX-08, EX-10, EX-18, EX-19 |
| Navegador: si el dato falla, Mis avisos, Postulantes e Inicio se ven sin la frase ni el botón | RF-TAL-62, RF-TAL-51 |

## Riesgos

- **Dos personas a la vez.** La página solo lee. Dos pedidos son dos mensajes.
- **Sin internet.** La página lo dice y deja reintentar. Lo escrito no se pierde.
- **Una persona sin ayuda** puede creer que ya cambió de plan. El diálogo dice que no
  antes de enviar, y el recibido dice que le responderán por correo.
- **El tope de 5 mensajes al día** es el mismo de «Escríbanos». Al llegar, lo dice.
- **Las postulaciones por día.** Un plan que limita cuántas se abren choca con «ver a
  todos los que postulan nunca se cobra» (`talento-planes-y-pagos.md`). Es anterior a
  esta ronda. FA decidió mostrar el número tal como es.
- **El peso** (RF-TAL-27). La página baja aparte; el menú y sus textos suman a la
  primera bajada. Se mide antes y después, y el techo no sube.
- **Lo que espera a otra ronda.** La página espera a la solicitud 2 de R43, y el botón
  de Inicio, a la pantalla de R51. Si Inicio no está, su botón va después y no frena a
  los otros dos. La solicitud 1 no espera a nadie.
- **Otras solicitudes abiertas** tocan los sellos de la base. Las
  fechas de las migraciones se piden al estar listas.

## Qué no cambia

- Cuántas publicaciones trae cada plan, ni quién puede cambiarlo.
- Publicar, renovar y cerrar un aviso.
- «Escríbanos» en Mi cuenta y sus asuntos.
- El contador de visitas del equipo, `sistema/` y la app del teléfono.
- No se cobra, no se contrata un proveedor y no se guarda ningún dato de pago.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `personalizacion`, `sistema-de-diseno`, `pantalla`,
`design-taste-frontend` y `textos`. La solicitud 1 pasa por `/revision-adversaria`, con
`revisor-de-base`; la 2 y la 3, por `revisor-de-pantallas` y
`revisor-reglas-del-proyecto`. Ninguna pantalla se une sin el visto bueno de FA, con la
maqueta al lado, a 1440 y a 375 px.
