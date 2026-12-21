# R30 Enterarse a tiempo: el plan

Autor: FA
Fecha: 2026-12-20
Aprobó: pendiente

Se planeó con las respuestas recomendadas de las cuatro «Dudas» de la
especificación. Si la fundadora elige otra, el plan cambia antes de aprobarse.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| Una función nueva de la base, `empleo.lo_que_espera_al_negocio()`: por cada aviso de los locales donde la cuenta publica o revisa hoy (`identidad.locales_con_permiso`, como `SELECT_AVISO`), cuántas postulaciones siguen `enviada` y cuántas `me_interesa` tienen como último mensaje uno de la persona. Corre con los permisos de su dueño, devuelve solo `(aviso_id, esperan_respuesta, le_escribieron)` y no toca `control.postulacion_vista` ni el cupo de lecturas | Migración nueva en `paquetes/base/migraciones/`, posterior a la última de `main` al construir | RF-TAL-39 |
| `empleo.mis_postulaciones` redefinida: suma la entrevista vigente (situación, `inicia_en` y el huso del local) y quién escribió el último mensaje, vacío si la persona silenció esa conversación (`empleo.silencio.esta_silenciada`) | La misma migración | RF-TAL-09 |
| Contratos: `Aviso` suma `esperanRespuesta` y `leEscribieron`; `MiPostulacionEnLista` suma `entrevista` (o nulo) y `ultimoMensajeDe` (`persona`, `negocio` o nulo) | `modulos/empleo/contratos/aviso.ts`, `postulacion.ts` | RF-TAL-39, RF-TAL-09 |
| `GET /api/talento/avisos` une los números a cada aviso en la misma respuesta; `GET /api/talento/mis-postulaciones` entrega los campos nuevos | `modulos/empleo/servidor/rutas.ts`, `rutas-de-postulaciones.ts` | RF-TAL-39, RF-TAL-09 |
| Mis avisos: la nota de cada fila dice los números, con enlace a la lista de quienes postulan a ese aviso; nada si los dos son cero | `aplicaciones/talento/src/rutas/avisos.tsx` | RF-TAL-39 |
| Mis postulaciones: la nota de la fila dice la entrevista o el mensaje, con la pastilla de algo por hacer cuando la entrevista espera respuesta | `aplicaciones/talento/src/rutas/mis-postulaciones.tsx` | RF-TAL-09, EX-19 |
| La entrada recibe `aviso` (solo un número de aviso válido), dice el puesto y vuelve a `/trabajos/$id?postular=1`; la ficha, con `postular=1`, corre el mismo paso que el botón | `rutas/entrar.tsx`, `rutas/trabajos.tsx`, `src/cliente.ts` | RF-TAL-08, RF-TAL-01 |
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
   - Cuánto pesa: un negocio grande con 50 avisos y 200 postulaciones cada uno
     son 10.000 filas leídas por índice al abrir Mis avisos, unos pocos
     milisegundos. Los avisos que se muestran ya están acotados por R8 (50).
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
   - Se decidió: `empleo.lo_que_espera_al_negocio()` es la única que cuenta lo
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
     la hoja.
5. **La entrevista siempre se marca, aunque la conversación esté
   silenciada.** Silenciar calla los mensajes, no una invitación con día y
   hora que espera respuesta. Se rompe si la fundadora decide que silenciar
   también calla las entrevistas; entonces es una línea de la función.

## Pruebas

Pruebas primero, cada una nombra su código.

| Prueba | Cubre |
|---|---|
| Base: tres `enviada` dan 3; responder una da 2; retirar y olvidar no cuentan; ni `control.postulacion_vista` ni el cupo de lecturas cambian | RF-TAL-39 |
| Base: un `me_interesa` con último mensaje de la persona cuenta; el negocio escribe y deja de contar | RF-TAL-39 |
| Base: con la conversación silenciada o el negocio bloqueado, los números son los mismos | RF-TAL-39 |
| Base: un integrante de un solo local no recibe los números de otro local | RF-TAL-39 |
| Base: `mis_postulaciones` trae la entrevista propuesta y la aceptada con su huso, no la cancelada, y el último mensaje vacío si está silenciada | RF-TAL-09 |
| Contrato: el servidor no entrega un número de aviso que no pidió, y los campos nuevos pasan su validación | RF-TAL-39, RF-TAL-09 |
| Web: la entrada con `aviso` válido dice el puesto y arma el regreso al aviso; con otra cosa, arma `/cuenta` | RF-TAL-08, RF-TAL-01 |
| Punta a punta: sin cuenta, Postular, entrar, la hoja abierta en el mismo aviso | RF-TAL-08 |
| Punta a punta: el negocio ve «3 esperan su respuesta», responde y ve 2; Rosa ve la entrevista en su lista | RF-TAL-39, RF-TAL-09 |
| Datos al límite: el puesto más largo con los dos números y la fila con la entrevista no se salen de su caja a 375 px | RF-TAL-39, RF-TAL-09 |

## Riesgos

- **Dos a la vez.** Contar solo lee. Si alguien postula mientras la dueña
  mira Mis avisos, el número sale con lo que había al leer y se pone al día al
  volver a la pantalla (R25, cada pantalla al abrirla). Dos integrantes que
  responden la misma postulación ya los separa RF-TAL-12.
- **Bloqueo.** Si la persona bloqueó al negocio y su último mensaje queda sin
  respuesta, «le escribió» sigue contándolo: el número no revela el bloqueo, y
  el negocio se entera solo como hoy, cuando intenta escribir.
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

## Qué no cambia

- La puerta que lee una postulación (RF-TAL-10): leer sigue gastando lectura
  y anotando la vista. Contar no la usa.
- Ninguna tabla nueva ni columna nueva. Nada nuevo de una persona se guarda.
- La conversación, el silencio y el bloqueo (RF-TAL-13), y las entrevistas
  (RF-TAL-14) funcionan igual.
- El perfil y su regreso al aviso, que ya existen.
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
