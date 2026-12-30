# R56 La campana y Novedades: el plan

Autor: FA
Fecha: 2026-12-30
Aprobó: FA, 2026-12-30

Va en dos solicitudes de código. La primera (S1) trae el lado de quien busca trabajo
de punta a punta y no espera a nadie. La segunda (S2) trae el del negocio y espera la
base de Inicio, la solicitud #814 de R51. Entre una y otra, el negocio no tiene campana.

## Lo que se construye

El dueño es `empleo`. No hay dinero ni nada que baje al teléfono.

| Qué | Dónde | Cumple | Solicitud |
|---|---|---|---|
| La tabla `empleo.novedades_vistas`, clase `persona`: la cuenta, el negocio (vacío del lado de la persona) y hasta qué noticia vio. Olvidar la vacía | `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-63, RF-TAL-16, RF-TAL-59 | S1 |
| La política `talento.dias_de_novedades`, de fábrica 30 | La misma carpeta | RF-TAL-63 | S1 |
| Las puertas de la persona: `mis_pendientes`, `mis_noticias` y `marcar_novedades_vistas`. La regla de «todavía se puede responder» de `mis_postulaciones` pasa a una función que usan las dos | La misma carpeta | RF-TAL-63 | S1 |
| `GET /api/talento/mis-novedades` y su `/cuenta`, y `POST …/vistas`, con sus contratos | `modulos/empleo/contratos/novedades.ts`, `modulos/empleo/servidor/rutas-de-novedades.ts` | RF-TAL-63, RF-TAL-59 | S1 |
| La campana en la cabecera: ícono, cifra, nombre para el lector y su marca | `paquetes/ui-web/src/Marco.tsx`, `Iconos.tsx`, `paquetes/ui-recetas` | EX-18, EX-22, EX-26 | S1 |
| La página `/novedades`, que baja aparte | `aplicaciones/talento/src/rutas/novedades.tsx` y su pantalla | RF-TAL-63, EX-04, EX-14, EX-15, EX-19, EX-31 | S1 |
| Quién ve la campana y cuándo se pide su número | `aplicaciones/talento/src/menu.ts`, `numero-de-novedades.ts` (nuevo), `rutas/raiz.tsx` | RF-TAL-63, RF-TAL-59, EX-20 | S1 |
| Los textos | `paquetes/textos/catalogo/es-PE/talento.json`, claves `talento.novedades.*` | EX-19 | S1 y S2 |
| La maqueta, con lo que esta ronda decidió | `prototipos/talento/`, `prototipos/talento-rediseno/` | EX-31 | S1 |
| EX-26 dice qué se marca en el celular al estar en Novedades | `arquitectura/bases/04-experiencia.md` | EX-26 | S1 |
| «Por resolver» sale de la ruta de Inicio a un solo lugar que usan Inicio y Novedades | `modulos/empleo/servidor/por-resolver.ts` | RF-TAL-58, RF-TAL-39 | S2 |
| `noticias_del_negocio` y dos índices por negocio y fecha: los pasos de entrevista de la persona y los avisos aprobados | `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-63, RF-TAL-10, RF-TAL-18 | S2 |
| `GET /api/talento/negocio/novedades` y su `/cuenta`, y `POST …/vistas` | `rutas-de-novedades.ts` | RF-TAL-63, RF-TAL-18 | S2 |
| La campana y la página del lado del negocio | Los mismos archivos de la web | RF-TAL-63, RF-TAL-59 | S2 |
| «Lo que se decidió en R56» y el inventario de datos personales | `arquitectura/modulos/empleo.md`, `arquitectura/consultas/datos-personales.json` | RF-TAL-16 | S1 y S2 |

## Decisiones

1. **Una tabla para los dos lados.**
   - Se decidió: una fila por cuenta como persona y una por cuenta en cada negocio. Es
     de la persona, así que olvidarla la encuentra sin abrir ningún negocio.
   - Se descartó: una segunda tabla del negocio, que guardaría la cuenta en más columnas
     y obligaría a olvidar negocio por negocio.
   - Se rompe si: se lee con la puerta del negocio abierta, que la base no deja. Se lee
     antes de abrirla.
2. **Se guarda hasta qué noticia vio, no a qué hora entró.**
   - Se decidió: la fecha exacta de la más nueva que se mostró. Nunca retrocede ni pasa
     de la hora de la base, y repetirla no cambia nada: no pide `op_id`.
   - Se descartó: la hora de la visita. Una noticia que se está guardando en ese momento
     quedaría vista sin que nadie la viera.
   - Se rompe si: dos noticias se guardan a la vez y la más vieja termina después de que
     se mostró la otra. Sale en la lista, sin «sin leer». También si la fecha pasa por
     `Date`, que corta los microsegundos: viaja como texto.
3. **Los lados se separan por cómo se entra, no por un dato del pedido.**
   - Se decidió: rutas distintas. La de la persona no abre un negocio y la del negocio no
     abre a la persona. Marcar toma el lado de la ruta.
   - Se descartó: una ruta con `?lado=`, donde un error mezcla los dos.
   - Se rompe si: la ruta nueva no entra en la lista de las rutas de la persona. Lo
     vigila su prueba.
4. **El número se pide aparte y pocas veces.**
   - Se decidió: al saber quién mira, al volver a la pestaña y después de guardar algo.
     La página no lo espera. Vale para esa cuenta y ese lado: el que llega de otra se
     descarta. El servidor responde de 0 a 10, y 10 se lee «9+».
   - Se descartó: pedirlo en cada página, que gasta sin decir nada nuevo, y guardarlo
     sumado en la base, que habría que corregir en cada paso y se desajusta.
   - Se rompe si: alguien deja la página abierta sin tocarla. El número se atrasa hasta
     que vuelva o haga algo.
5. **Una sola cuenta para Inicio y Novedades.**
   - Se decidió: mover lo que arma «Por resolver» a un lugar común. Inicio pide 5 filas y
     Novedades 20.
   - Se descartó: pedir la ruta de Inicio desde Novedades, que trae solo cinco y calcula
     además lo que aquí no se usa.
   - Se rompe si: el negocio tiene decenas de miles de postulaciones, porque se cuentan
     todas aunque el número corte en 10. Se mide antes de unir.
6. **Lo que cambió se arma al leer.**
   - Se decidió: sale de los pasos ya guardados, sin una tabla de avisos, como dice
     `../../propuestas/talento-avisos.md`. El aviso que venció se calcula: no deja paso.
   - Se descartó: guardar cada noticia, que duplica datos personales y hay que olvidar.
   - Se rompe si: un aviso se vuelve a publicar. Su noticia de que terminó desaparece, y
     es lo correcto: ya no terminó.
7. **En el celular, en Novedades se marca la campana.**
   - Se decidió: la barra de abajo no marca nada y la campana lleva la marca. Cambia
     EX-26, que hoy pide siempre una pestaña de la barra.
   - Se descartó: que se marque «Cuenta», como pasaría hoy, que diría que está en otro
     lugar.
   - Se rompe si: no aplica.
8. **«Su aviso ya se ve» sale solo si hoy se ve.** El equipo puede aprobarlo y quedar
   pausado por el RUC; ahí manda «Por hacer». Se descartó decir «aprobado», que no le
   sirve a quien no lo encuentra publicado. Se rompe si no aplica.

## Pruebas

Cada una se escribe antes que su código, falla y nombra RF-TAL-63.

| Prueba | Cumple |
|---|---|
| Base, `novedades-vistas.test.ts`: no retrocede ni adelanta el reloj, conserva los microsegundos, separa lados y negocios, y olvidar la vacía | RF-TAL-63, RF-TAL-16, RF-TAL-59 |
| Base, `mis-novedades.test.ts`: cada noticia, 30 días, una por postulación, silencio, bloqueo, quitada, vencido y vuelto a publicar; propuesta con la hora pasada o el proceso detenido | RF-TAL-63 |
| Base, `noticias-del-negocio.test.ts`: por local y por papel; el nombre abierto, sin abrir y propio; aprobado y pausado; retiro, bloqueo y olvido; la ficha, solo a quien la administra | RF-TAL-63, RF-TAL-10, RF-TAL-18 |
| Servidor, `novedades.test.ts`: las mismas filas que Inicio; una cuenta con los dos lados; dos negocios; no gasta lecturas ni anota vistas | RF-TAL-58, RF-TAL-39, RF-TAL-59 |
| Web, `numero-de-novedades.test.ts`: 9 y «9+»; falla; llega tarde; llega de otra cuenta | RF-TAL-63, EX-20 |
| Web, `menu.test.ts` y `rutas-por-quien.test.ts` se amplían: quién ve la campana | RF-TAL-59, EX-22 |
| Componentes: la campana con y sin cifra, su nombre, el teclado, claro y oscuro | EX-18, EX-26 |
| Navegador, `novedades.e2e.ts`: el recorrido de Carlos y el de Rosa; vacía; falla y reintenta; 360, 375 y 1440 px; letra al 200 %; axe | RF-TAL-63, EX-04, EX-14, EX-15, EX-19, EX-31 |
| Se amplían las listas de tablas, puertas, olvido y salida de la base, `aislamiento-en-talento`, `marco` y `peso` | RF-TAL-10, RF-TAL-16 |

## Riesgos

- **Dos personas a la vez.** Leer no cambia nada. Marcar visto dos veces a la vez deja
  la fecha mayor.
- **Sin internet.** La campana queda sin número, sin decir que no hay nada. La página lo
  dice y deja reintentar.
- **Una persona sin ayuda.** Dos listas con su título, y cada fila lleva a su lugar.
- **Que un lado se cuele en el otro.** Es lo que más se prueba. Las dos solicitudes pasan
  por la revisión adversaria.
- **Cuánto tarda.** Se mide en PostgreSQL con 300 avisos, 20,000 postulaciones y un millón
  de pasos. El número no puede pasar de 100 ms; si pasa, se corrige antes de unir.
- **El peso.** La página baja aparte, pero la campana suma a la primera bajada. El techo no
  sube.
- **La #814.** Está en borrador y sus migraciones quedaron detrás de las de `main`. Si
  cambia, cambia S2. Los textos de cada fila los comparten S2 y la pantalla de Inicio: la
  primera que se una los crea.

## Qué no cambia

- Lo que dicen y cuentan Inicio, Mis avisos y Mis postulaciones.
- Las lecturas del día, responder, aceptar y cancelar.
- El menú de cada lado, y cómo se pasa de uno a otro.
- Los avisos por correo, que son de R37.
- `sistema/` y la app del teléfono.

## Skills y revisores

`implementar`, `base-de-datos`, `ruta-de-api`, `personalizacion`, `sistema-de-diseno`,
`design-taste-frontend`, `pantalla` y `textos`. Las dos solicitudes piden
`/revision-adversaria`, `revisor-de-base` y `revisor-de-pantallas`. El plan lo revisó el
subagente `arquitecto`. Ninguna pantalla se une sin que FA la vea junto a la maqueta, a
1440 y a 375 px.
