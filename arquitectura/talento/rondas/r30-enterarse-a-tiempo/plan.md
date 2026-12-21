# R30 Enterarse a tiempo: el plan

Autor: FA
Fecha: 2026-12-20

> Aprobó: pendiente. Falta aprobar primero la especificación. Cuando se
> apruebe este plan, la sesión que lo reciba escribe la línea «Aprobó: XX,
> AAAA-MM-DD» en la cabecera y quita este párrafo.

Se planeó con las respuestas recomendadas de las cinco «Dudas» de la
especificación. Si la fundadora elige otra, el plan cambia antes de aprobarse.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| Una puerta nueva de la base, `empleo.lo_que_espera_al_negocio(uuid[])`: recibe los avisos que la ruta ya trajo (hasta 200; los avisos nunca se borran, y contar todos los de tres años sería leer por nada) y, de esos, solo por cada aviso de los locales donde la cuenta revisa postulantes hoy (`identidad.locales_con_permiso('talento.revisar_postulantes')`, Duda 5), cuántas postulaciones de las que muestra `empleo.postulaciones_del_aviso` siguen `enviada` y cuántas `me_interesa` tienen como último mensaje uno de la persona. Usa la misma condición que esa lista, escrita una sola vez (si R8 ya trajo `empleo.postulacion_a_la_vista`, esa), para que el número y la lista nunca digan cosas distintas. Es `security definer`, se registra con `nucleo.preparar_puerta` y abre y cierra la puerta firmada (`nucleo.abrir_puerta`, `nucleo.cerrar_puerta`) como `postulaciones_del_aviso`: sin ella, la seguridad por fila de las tablas de la persona le muestra cero filas sin dar error, y los dos números saldrían siempre 0. Si lee una tabla que ninguna puerta de empleo leía, la migración le da ese permiso al rol de puertas de empleo, tabla por tabla. Devuelve solo `(aviso_id, esperan_respuesta, le_escribieron)` y no toca `control.postulacion_vista` ni el cupo de lecturas | Migración nueva en `paquetes/base/migraciones/`, posterior a la última de `main` al construir | RF-TAL-39 |
| `empleo.mis_postulaciones` con más columnas: la entrevista vigente (`empleo.entrevista_vigente`, con su situación pasada por `empleo.situacion_a_la_vista`, `inicia_en` y el huso del local, sacado del mismo lugar que `empleo.mi_entrevista`) y quién escribió el último mensaje, vacío si la persona silenció esa conversación (`empleo.silencio.esta_silenciada`) o bloqueó al negocio (`empleo.negocio_bloqueado`). Como cambia lo que devuelve, no se puede reemplazar: la migración elimina la vieja y crea la nueva con `nucleo.preparar_puerta` y su permiso, como R8 con `cerrar_aviso` | La misma migración | RF-TAL-09 |
| Contratos: `Aviso` suma `esperanRespuesta` y `leEscribieron`; `MiPostulacionEnLista` suma `entrevista` (o nulo) y `ultimoMensajeDe` (`persona`, `negocio` o nulo) | `modulos/empleo/contratos/aviso.ts`, `postulacion.ts` | RF-TAL-39, RF-TAL-09 |
| `GET /api/talento/avisos` une los números a cada aviso en la misma respuesta; `GET /api/talento/mis-postulaciones` entrega los campos nuevos | `modulos/empleo/servidor/rutas.ts`, `rutas-de-postulaciones.ts` | RF-TAL-39, RF-TAL-09 |
| Mis avisos: la nota de cada fila dice los números, con enlace a la lista de quienes postulan a ese aviso; nada si los dos son cero | `aplicaciones/talento/src/rutas/avisos.tsx` | RF-TAL-39 |
| Mis postulaciones: la nota de la fila dice la entrevista o el mensaje, con la pastilla de algo por hacer cuando la entrevista espera respuesta | `aplicaciones/talento/src/rutas/mis-postulaciones.tsx` | RF-TAL-09, EX-19 |
| La entrada recibe `aviso` (solo un número de aviso válido), lee el puesto del aviso público (`GET /api/talento/publico/avisos/{id}`; si no está a la vista, dice su texto de siempre) y vuelve a `/trabajos/$id?postular=1`; la ficha, con `postular=1`, corre el mismo paso que el botón, salvo que la persona ya haya postulado o el aviso ya no reciba; el perfil, al completarse, vuelve al aviso también con `postular=1` | `rutas/entrar.tsx`, `rutas/trabajos.tsx` (tras #526, la ficha vive en `src/piezas/aviso.tsx`), `rutas/perfil.tsx`, `src/cliente.ts` | RF-TAL-08, RF-TAL-01 |
| Los textos nuevos | `paquetes/textos/catalogo/es-PE/talento.json` | todos |
| La maqueta, si dibuja algo distinto | `prototipos/talento-rediseno/` | todos |
| «Lo que se decidió en R30» | `arquitectura/modulos/empleo.md` | todos |

## Decisiones

1. **Los números se calculan al pedir Mis avisos, no se guardan.**
   - Se decidió: una función que cuenta con los índices que ya existen
     (`postulacion_del_aviso`, `mensaje_de_la_postulacion`).
   - Se descartó: un contador por aviso que sube y baja con cada postulación y
     cada respuesta. Cada escritura de postular, responder y escribir tendría
     que tocarlo, y un contador desfasado no se nota hasta que alguien lo
     compara a mano.
   - Cuánto pesa: Mis avisos trae hoy hasta 200 avisos (`limit 200` en
     `GET /api/talento/avisos`; el tope de 50 de R8 es solo de
     `quienes_esperan`, que no se construyó). Un negocio grande con 200
     avisos y 200 postulaciones cada uno son 40.000 filas leídas por índice
     al abrir Mis avisos, unas decenas de milisegundos. La función recibe solo
     los avisos que la ruta ya trajo, nunca todos los del negocio.
   - Se rompe si: un negocio llega a miles de postulaciones vivas por aviso y
     abre Mis avisos varias veces por minuto. Entonces se guarda el número,
     con su prueba de que cuadra.
2. **«Le escribió» mira quién escribió el último mensaje, no qué se leyó.**
   - Se decidió: derivarlo de `empleo.mensaje.quien` del último mensaje de la
     postulación, en las dos puntas (Duda 3).
   - Se descartó: una marca de leído por cuenta. Pide una tabla nueva, una
     escritura cada vez que alguien abre una conversación, y decidir si un
     integrante que lee lo marca para todo el negocio.
   - Se rompe si: las conversaciones terminan seguido con un «gracias» que no
     pide respuesta y la marca molesta. Entonces se suma la marca de leído en
     su propia ronda.
3. **Una sola definición de «esperar».**
   - Se decidió: `empleo.lo_que_espera_al_negocio(uuid[])` es la única que cuenta lo
     que espera al negocio. Cuando R8 construya T36 («cuántas siguen
     esperando» al cerrar), suma su columna a esta función en vez de crear
     `empleo.quienes_esperan` (Duda 4). Ese cambio al plan de R8 va en su
     propia solicitud.
   - Se descartó: dos funciones. Dos definiciones de «esperar» terminan
     diciendo números distintos para el mismo aviso.
   - Se rompe si: R8 se construye antes que R30 sin ese cambio. Entonces R30
     amplía la de R8 y no crea otra.
4. **El regreso se arma con el número del aviso, nunca con una dirección.**
   - Se decidió: la entrada recibe `aviso`, lo acepta solo si tiene la forma
     de un número de aviso, y arma ella misma `/trabajos/<número>?postular=1`.
     El tipo de `entrarConGoogle` sigue siendo una lista cerrada de destinos,
     con uno nuevo que solo se construye a partir de ese número.
   - Se descartó: pasar la dirección de regreso en la entrada. Aunque el
     servidor solo devuelve al origen de Talento (RF-TAL-01), dentro de
     Talento llevaría a cualquier pantalla que alguien escriba en un enlace.
     También se descartó guardarlo en el almacenamiento del navegador: se
     pierde si la persona entra desde otra pestaña.
   - `postular=1` solo abre la hoja, como tocar el botón: nunca envía nada.
     La persona sigue eligiendo la opción y aceptando el consentimiento.
   - Se rompe si: el aviso se cierra mientras la persona entra. Entonces la
     ficha dice que el aviso ya no recibe postulaciones, como hoy, y no se abre
     la hoja. Lo mismo si ya había postulado: la ficha lo dice y la hoja no se
     abre.
5. **La entrevista siempre se marca, aunque la conversación esté
   silenciada.** Silenciar calla los mensajes, no una invitación con día y
   hora que espera respuesta. Se rompe si la fundadora decide que silenciar
   también calla las entrevistas; entonces es una línea de la función.
6. **El número es la lista, contada.**
   - Se decidió: los dos números salen de la misma condición que decide qué
     muestra la lista de quienes postulan (`postulaciones_del_aviso`), escrita
     una sola vez.
   - Se descartó: una condición propia de la cuenta («`enviada` sin retirar
     ni olvidar»). Si otra ronda esconde algo más de la lista, el número
     dejaría de cuadrar con ella. R28 (#585, a aprobar) planea justamente eso:
     esconder de la lista las postulaciones de quien bloqueó al negocio. Con
     dos condiciones, el negocio vería «3 esperan» y una lista de dos, y
     deduciría el bloqueo, que RF-TAL-13 manda callar.
   - Se rompe si: una ronda cambia la lista con una condición escrita a mano
     en vez de usar la compartida. La prueba de base «el número es igual a
     las filas de la lista» lo frena.
7. **Una sola línea por fila, la primera que toque.** Propuesta por
   responder, después el mensaje del negocio, después la aceptada. Una
   propuesta o una aceptada cuya hora pasó no se marca:
   `empleo.aceptar_entrevista` ya rechaza aceptar una propuesta pasada
   (CV077), y `situacion_a_la_vista` ya ve realizada la aceptada pasada. Se
   rompe si la pantalla decide el orden en vez de la base: entonces la web y
   la app podrían decir cosas distintas.

## Pruebas

Pruebas primero, cada una nombra su código.

| Prueba | Cubre |
|---|---|
| Base: tres `enviada` dan 3; responder una da 2; retirar y olvidar no cuentan; ni `control.postulacion_vista` ni el cupo de lecturas cambian | RF-TAL-39 |
| Base: un `me_interesa` con último mensaje de la persona cuenta; el negocio escribe y deja de contar | RF-TAL-39 |
| Base: con la conversación silenciada, los números son los mismos; para cada aviso, el número es igual a las filas que da `postulaciones_del_aviso`, también con un bloqueo | RF-TAL-39 |
| Base: un integrante de un solo local no recibe los números de otro local, ni pasando su aviso en la lista; uno que solo publica no recibe ninguno | RF-TAL-39 |
| Base: la cuenta corre con el rol de la aplicación (`set local role`), no como superusuario, y da 3, no 0 | RF-TAL-39 |
| Base: `mis_postulaciones` trae la entrevista propuesta y la aceptada con su huso; no la cancelada, ni la propuesta ni la aceptada cuya hora pasó; el último mensaje vacío si está silenciada o si bloqueó al negocio; con entrevista propuesta y mensaje del negocio a la vez, dice la entrevista | RF-TAL-09 |
| Contrato: el servidor no entrega un número de aviso que no pidió, y los campos nuevos pasan su validación | RF-TAL-39, RF-TAL-09 |
| Web: la entrada con `aviso` válido dice el puesto y arma el regreso al aviso; con otra cosa, arma `/cuenta` | RF-TAL-08, RF-TAL-01 |
| Punta a punta: sin cuenta, Postular, entrar, la hoja abierta en el mismo aviso; con el perfil incompleto, perfil y de vuelta con la hoja abierta; si ya postuló, la hoja no se abre | RF-TAL-08 |
| Punta a punta: el negocio ve «3 esperan su respuesta», responde y ve 2; Rosa ve la entrevista en su lista | RF-TAL-39, RF-TAL-09 |
| Datos al límite: el puesto más largo con los dos números y la fila con la entrevista no se salen de su caja a 375 px | RF-TAL-39, RF-TAL-09 |

## Riesgos

- **Dos a la vez.** Contar solo lee. Si alguien postula mientras la dueña
  mira Mis avisos, el número sale con lo que había al leer y se pone al día al
  volver a la pantalla (R25, cada pantalla al abrirla). Dos integrantes que
  responden la misma postulación ya los separa RF-TAL-12.
- **Bloqueo.** El número cuenta lo mismo que muestra la lista (decisión 6).
  Hoy la lista sigue mostrando la postulación de quien bloqueó, así que el
  número también la cuenta, y el negocio se entera como hoy, cuando intenta
  escribir. Si R28 (#585) se une y la lista la esconde, el número la deja de
  contar en el mismo momento, igual que una retirada: no se distingue de un
  retiro, y no revela el bloqueo.
- **Sin red o con Google caído.** Los números llegan con la misma respuesta de
  Mis avisos: si no llega, no llega la pantalla, como hoy. Si Google no
  responde al entrar, la entrada sigue diciendo el puesto y el aviso se
  conserva en su dirección; reintentar no lo pierde.
- **Una persona sin ayuda.** «3 esperan su respuesta» se entiende sin saber
  qué es una postulación. «Le proponen una entrevista... Respóndala» dice qué
  hacer. Se prueba con alguien que nunca usó Talento.
- **R8 y R30 tocan lo mismo.** Las dos redefinen `mis_postulaciones` y la
  respuesta de Mis avisos. La que se construya después parte de la otra y
  conserva sus campos.
- **Otras solicitudes abiertas que tocan lo mismo.** R28 (#585) cambia
  `postulaciones_del_aviso` (decisión 6). R12 S4a (#526) mueve la ficha del
  aviso de `rutas/trabajos.tsx` a `src/piezas/aviso.tsx`: la T4 parte de
  donde esté al construir. Las dos se revisan antes de la T1 y de la T4.

## Qué no cambia

- La puerta que lee una postulación (RF-TAL-10): leer sigue gastando lectura
  y anotando la vista. Contar no la usa.
- Ninguna tabla nueva ni columna nueva. Nada nuevo de una persona se guarda.
- La conversación, el silencio y el bloqueo (RF-TAL-13), y las entrevistas
  (RF-TAL-14) funcionan igual.
- El perfil y su regreso al aviso, que ya existen; solo suma `postular=1` al
  volver.
- No se envía ningún correo ni aviso fuera de Talento.

## Skills y revisores

- `base-de-datos` y el subagente `revisor-de-base` para la función y la
  redefinición.
- `ruta-de-api` para las dos rutas.
- `pantalla`, `sistema-de-diseno`, `design-taste-frontend` y el subagente
  `revisor-de-pantallas`, con capturas a 375 px en claro y en oscuro.
- `textos` para cada línea nueva.
- `/revision-adversaria`: sí, porque cuenta datos de personas para un negocio
  y cambia el regreso de la entrada. Que `revisor-privacidad` compruebe que los
  números no dejan saber nada de una persona, y que el regreso no se puede
  llevar a otra pantalla.
- El subagente `arquitecto`, antes de construir, porque toca `empleo` e
  `identidad` (los permisos por local) y la web.
