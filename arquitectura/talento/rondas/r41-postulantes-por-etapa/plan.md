# Plan de R41 Postulantes por etapa

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

La base dice en qué etapa está cada postulación y cuántas hay; la web solo lo
dibuja, con el diseño aprobado. No hay tablas, ajustes ni dependencias nuevas,
nada baja al teléfono y nada toca dinero.

**Cambio del 30-dic-2026.** La pantalla se rehace como `prototipos/talento/`, por
pedido de FA. Son las decisiones 9 a 12, que reemplazan a la 7, y las tareas T18
a T25.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| `empleo.etapa_de_postulacion` y `empleo.postulaciones_con_etapa`, internas: la etapa y las filas que el negocio ve | `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-49, RF-TAL-21 |
| `empleo.postulaciones_del_aviso` suma `p_etapa` (optativo) y devuelve además `etapa`, `nombre` y `se_puede_responder` | La misma migración | RF-TAL-10, RF-TAL-49 |
| `empleo.postulantes_por_etapa`: las primeras de cada etapa y cuántas son | La misma migración | RF-TAL-49 |
| `empleo.seguimiento_de_postulacion` suma los toques posibles y sus motivos | Otra migración | RF-TAL-12, RF-TAL-49 |
| Los contratos y las rutas (abajo) | `modulos/empleo/contratos/`, `modulos/empleo/servidor/` | RF-TAL-10, RF-TAL-12, RF-TAL-49 |
| `Pestanas` y `Tablero`, con sus historias. `Tablero` solo acomoda: cada columna es una `ListaDeFilas` | `paquetes/ui-web`, `paquetes/ui-recetas` | EX-08, EX-18 |
| Las columnas, la lista por etapa y «Responder» | `aplicaciones/talento/src/rutas/postulaciones.tsx` y sus piezas | RF-TAL-49, EX-04, EX-08 |
| «Postulantes» en el menú y la página `/postulantes` | `aplicaciones/talento/src/menu.ts` y su ruta | RF-TAL-49, EX-22 |
| La maqueta al día, los textos y la página del módulo | `prototipos/talento-rediseno/`, `talento.json`, `arquitectura/modulos/empleo.md` | RF-TAL-49, EX-22 |

Lo que suma el cambio del 30-dic-2026:

| Qué | Dónde | Cumple |
|---|---|---|
| `empleo.postulaciones_del_aviso` y `empleo.postulantes_por_etapa` devuelven además los toques posibles y, de lo ya abierto, el distrito y la experiencia de la copia | Una migración en `migraciones-talento-comunidad/` | RF-TAL-10, RF-TAL-12, RF-TAL-49 |
| La fila de la lista suma `toques`, `distrito` y `experiencia`, optativos | `modulos/empleo/contratos/`, `modulos/empleo/servidor/` | RF-TAL-10, RF-TAL-49 |
| `Tablero`: el color de cada columna, que sale de los tokens | `paquetes/ui-web`, `paquetes/ui-recetas`, `paquetes/tokens` | EX-08, EX-18 |
| El encabezado del aviso, las tarjetas y las etapas del celular | `aplicaciones/talento/src/rutas/pantalla-de-postulantes.tsx` y sus piezas | RF-TAL-49, EX-22 |
| La misma pantalla en la maqueta del rediseño, para que no haya dos | `prototipos/talento-rediseno/` | RF-TAL-49 |

| Ruta | Devuelve |
|---|---|
| `GET /api/talento/negocio/avisos/{id}/postulaciones?por=etapa` | Las primeras de cada etapa, cuántas hay en cada una y por dónde sigue |
| La misma, con `?etapa=nuevos&cursor=` | La página que sigue de esa etapa |
| La misma, sin nada | Todas, como hoy: es la pestaña «Todas» |
| `GET /api/talento/negocio/postulantes` (nueva) | Los avisos de los locales donde revisa, con cuántas esperan, ya en orden |
| `GET …/postulaciones/{id}/seguimiento` | Suma los toques posibles y los motivos |
| `POST …/toques` | No cambia |

## Decisiones

1. **La etapa se calcula en un solo lugar, la base.**
   - Se decidió: la lista y las cantidades salen de la misma consulta, con la
     misma hora. La web nunca calcula una etapa.
   - Se descartó: guardarla en una columna. Un aviso vence sin que nada escriba,
     y la columna quedaría vieja.
   - Se rompe si: nace una situación sin etapa. La función falla en vez de
     esconder a alguien, y una prueba recorre todo el catálogo.
2. **El nombre sale solo de lo que el negocio ya abrió.**
   - Se decidió: la base lo entrega si la postulación tiene su primera vista y no
     es de quien mira. Esa marca solo la pone la puerta de leer. Al retirarse o
     pedir el olvido, la copia ya se vacía; al bloquear, la fila sale.
   - Se descartó: guardar el nombre aparte o en el navegador, que sobreviviría a
     un olvido.
   - Se rompe si: otra puerta entrega el nombre de paso. `salida-vista-anotada`
     acepta solo estas dos, solo el nombre y solo de lo ya abierto.
   - La página de la lista deja de guardarse en memoria al salir, como la ficha,
     porque ahora trae nombres.
3. **Cada etapa se pide por páginas, desde la última vista.**
   - Se decidió: seguir por la fecha de envío y el identificador, que no cambian
     al responder. Seguir desde una postulación de otro aviso se rechaza; hoy
     devuelve la primera página sin decirlo.
   - Se descartó: por número de página, que se salta a alguien cuando otra
     persona responde en medio.
4. **Lo viejo y lo nuevo conviven.** El servidor se publica antes que la web. A la
   web vieja le llegan datos de más que no usa. Si la web nueva encuentra un
   servidor sin etapas, muestra la lista de hoy.
5. **Sin índice nuevo.**
   - Se decidió: contar recorre las postulaciones de un aviso, no la tabla, con
     el índice que ya existe.
   - Se rompe si: un aviso con 10,000 pasa de 200 ms. T5 lo mide con un millón en
     la tabla antes de seguir.
6. **El servidor elige a qué aviso lleva el menú.**
   - Se decidió: una ruta propia, que cuenta con la consulta de R30
     (`empleo.lo_que_espera_al_negocio`) los 200 avisos más recientes. La misma
     lista llena el selector.
   - Se descartó: elegir en la web con Mis avisos. R31 la parte en páginas, y el
     menú elegiría mal sin que nadie lo note.
7. **«Responder» desde la tarjeta pregunta lo mismo que la ficha.** (Reemplazada
   por la 9 el 30-dic-2026.)
   - Se decidió: al tocarlo se lee el seguimiento, que no gasta lecturas y trae la
     versión y la entrevista. Se usa la misma pieza de la ficha, con su pregunta
     si la respuesta cancela una entrevista.
   - Se descartó: tres botones en cada tarjeta, como la maqueta anterior. Con
     seis columnas, los botones ocupan más que la persona, y uno se toca sin
     querer.
8. **La pantalla baja aparte.**
   - Se decidió: Postulantes se descarga al abrirla, como ya hace el editor del
     aviso. Quien busca trabajo no la baja.
   - Se rompe si: aun así pasa el techo de peso (RF-TAL-27). El techo no sube: la
     web de esta ronda espera a R25.

9. **Un botón por respuesta en la tarjeta, como el modelo.**
   - Se decidió: el servidor dice en cada fila qué toques quedan, y la web dibuja
     esos y ninguno más. Al tocar uno se lee el seguimiento, como hoy: si cambió,
     lo dice. Pregunta solo si pide motivo o si cancela una entrevista.
   - Se descartó: que la web sepa qué toques tiene cada etapa. Es una regla del
     catálogo y cambiaría sin que ella se entere.
   - Se rompe si: alguien toca sin querer. «Me interesa» y «Para la próxima» salen
     al primer toque, igual que en la ficha; «Esta vez no» siempre pregunta.
10. **El distrito y la experiencia salen con la regla del nombre.**
    - Se decidió: los mismos dos candados. Solo de lo que el negocio ya abrió, y
      fuera al retirarse, bloquear o pedir el olvido.
    - Los dos son los que eligió de una lista. Lo escrito a mano se lee en la
      ficha: ahí cabe un celular, y lo hallaron los dos revisores de la S4.
      (Cambio del 30-dic-2026.)
    - Se rompe si: otra puerta los entrega. `salida-vista-anotada` suma los dos.
11. **El encabezado claro es de esta pantalla.**
    - Se decidió: no toca la portada de las demás. FA decide aparte si vale para
      todo Talento.
    - Cerrar el aviso usa la misma operación y la misma pregunta que Mis avisos.
      Compartir es un enlace con el puesto y la dirección pública, sin datos de
      nadie.
12. **Contratados y las cifras tienen su lugar previsto, no un hueco.** Las columnas
    salen de las etapas que manda el servidor: cuando R54 sume la suya, aparece en
    su orden sin tocar la pantalla.

## Pruebas

| Caso | Dónde |
|---|---|
| Cada situación en una sola etapa; las cantidades suman la lista; Nuevos es igual a lo que cuenta Mis avisos | Base, `postulantes-por-etapa.test.ts` (nueva) |
| Más de una página por etapa, respondiendo entre una y otra; seguir desde otro aviso | La misma |
| Contar y recorrer no gasta lecturas ni anota vistas | La misma |
| Entrevista cancelada; realizada y después cancelada | La misma |
| Aviso cerrado, vencido o fuera de plazo: Cerradas, sin trabajo | La misma |
| Retiro, bloqueo y olvido: ni nombre ni cantidad | La misma |
| Sin abrir, sin nombre; abierta, lo ve otro integrante del local sin otra vista; la propia, nunca | Base, `leer-postulaciones.test.ts` |
| Otro local, también con su número; quien no revisa | Base y servidor, las de integrantes |
| Responder otro día no gasta; sin abrir, se rechaza | Base y servidor |
| Dos responden a la vez: vale la primera, y la otra lee la etapa nueva | Base de verdad, carreras |
| El orden dentro de la etapa y la suma total | Servidor, `nada-automatico.test.ts` |
| A qué aviso lleva el menú, los empates y ninguno | Servidor, `postulantes-del-menu.test.ts` (nueva) |
| El recorrido de Rosa, con teclado, a 375 y a 1280 px, y con un servidor viejo | Punta a punta, `postulantes-por-etapa.e2e.ts` (nueva) |

| Cambio del 30-dic-2026: los toques de cada fila son los de la ficha, en cada situación | Base, `postulantes-por-etapa.test.ts` |
| Sin abrir, sin distrito ni experiencia; retirada, bloqueada u olvidada, tampoco | Base, `leer-postulaciones.test.ts` |
| Abre en columnas; responder con cada botón; «Esta vez no» pide motivo; sin abrir, solo «Abrir» | Punta a punta, `postulantes-por-etapa.e2e.ts` |
| El título, compartir y cerrar, con el aviso publicado, cerrado y sin permiso | La misma |
| Maqueta y pantalla lado a lado, a 1440 y a 375 px, en claro y en oscuro | `comparar`, con el visto bueno de FA |

**Las que no se enterarían solas** y se amplían en la misma tarea: en el servidor,
`postulaciones`, `nada-automatico` y `salida-aislamiento`; en la base,
`leer-postulaciones`; en la web, `lista-de-postulantes` y
`atras-tras-cambiar-de-cuenta`, que hoy no buscan nombres en la lista.

## Riesgos

- **Dos personas a la vez.** Si alguien propone una entrevista mientras otra
  persona responde, la respuesta la cancelaría. Se vuelve a leer justo antes de
  enviar, como en la ficha; queda una ventana mínima.
- **El peso.** La web está a menos de 1 KB de su techo con la solicitud 715.
  Partir la pantalla libera unos 15 KB y la ronda suma unos 5 a lo común; son
  estimados, y T11 los mide antes de construir encima.
- **El orden.** La base y el servidor pueden ir ya. La web va después de la 715,
  que cambia la misma pantalla. R25 y R8 la tocan más adelante: quien llegue
  segundo parte de lo nuevo.
- **La migración** lleva una fecha posterior a la última de `main` y a las que
  esperan en 717 y 723.
- **Seis columnas en una pantalla de 1024 px** pueden no caber: el tablero corre
  hacia el lado, y la página no.
- **Botones chicos.** Los del modelo miden menos de lo que pide EX-18. Aquí se tocan
  igual de fácil que los demás de Talento, aunque la tarjeta crezca un poco.
- **Sin internet:** la pantalla dice que no pudo leer y ofrece reintentar. Una
  respuesta que no salió no mueve la tarjeta.

## Qué no cambia

- Las lecturas al día de cada plan, y que abrir una ficha gasta una.
- Lo que ve quien busca trabajo, y lo que acepta al postular.
- La ficha: la entrevista, la conversación y sus respuestas.
- Mis avisos y sus números (RF-TAL-39).
- La base del sistema de gestión y la app.

## Skills y revisores

`implementar`, `base-de-datos`, `ruta-de-api`, `sistema-de-diseno`, `pantalla` y
`textos`. Pide `/revision-adversaria` antes de unir la base y el servidor, porque
la lista empieza a entregar un dato personal, y el `revisor-de-pantallas` en la
web.
