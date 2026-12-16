# R19 El aviso que viaja: el plan

Autor: FA
Fecha: 2026-12-16
Aprobó: FA, 2026-12-16

Dos entregas, cada una en su solicitud: **primera**, la dirección y la vista
previa al compartir, que van antes de abrir Talento; **segunda**, el cartel.

## Lo que se construye

| Qué | Dónde | Entrega | Cubre |
|---|---|---|---|
| Tabla `empleo.direccion_de_aviso` (id del aviso, código único, palabras) y la función `empleo.puede_viajar(text)` | Una migración nueva en `paquetes/base/migraciones/`, con fecha posterior a la última de `main` | 1 | RF-TAL-31 |
| Función `empleo.cartel(aviso)` | Otra migración | 2 | RF-TAL-31 |
| La cabecera armada, la ficha que acepta la dirección, y `direccion` en la lista, la ficha y el aviso | `modulos/empleo/servidor/rutas.ts`, `modulos/empleo/contratos/`; `@coddvisor/textos` pasa a ser dependencia de `empleo` | 1 | RF-TAL-31 |
| La ruta privada del cartel | Los mismos | 2 | RF-TAL-31 |
| La puerta pega la cabecera y redirige | `sistema/aplicaciones/repartidor/` (`repartidor.ts`, `configuracion.ts`), dentro de `atenderTalento` | 1 | RF-TAL-31 |
| Dos marcas alrededor del título y la imagen de la marca con nombre fijo | `aplicaciones/talento/index.html` y `vite.config.ts` | 1 | RF-TAL-31 |
| Pantalla `/aviso/$direccion`; `/trabajos/$id` lleva a ella; el contador la cuenta como «aviso» | `aplicaciones/talento/src/` (`rutas/trabajos.tsx`, `enrutador.ts`, `contador.ts`) | 1 | RF-TAL-31 |
| Pantalla del cartel, que se carga aparte; «El cartel para su puerta» y «Compartir el enlace» en el aviso publicado | `aplicaciones/talento/src/rutas/` | 2 | RF-TAL-31 |
| Componentes `Cartel`, `CodigoQR` y compartir (`CopiarEnlace` ya existe); el marco no sale al imprimir | `paquetes/ui-web` | 2 | RF-TAL-31 |
| Ajuste: los tamaños de papel del país (A4 y A5 en el Perú) | `paquetes/paises/pe/formato.json` | 2 | RF-TAL-31 |
| Textos | `paquetes/textos/catalogo/es-PE/talento.json` | 1 y 2 | RF-TAL-31 |
| La maqueta: sin la casilla del sueldo, con la dirección `/aviso/`, el resguardo, el aviso de la casa y las frases del pie | `prototipos/talento-rediseno/negocio.js` | 2 | RF-TAL-31 |
| Documentos | `arquitectura/modulos/empleo.md` | 1 y 2 | RF-TAL-31 |

La tabla nueva es de clase `comun`: no es de ningún negocio, como
`empleo.aviso_publicado`, y no baja a ningún teléfono. `palabras` se marca
`[personal]`, porque lleva el puesto y el distrito.

### Las rutas

| Ruta | Qué entrega |
|---|---|
| `GET /api/talento/publico/cabeceras/{referencia}` | `{ visible, camino, cabecera }`. Acepta la dirección o el identificador de antes. Pública, se guarda 60 s |
| `GET /api/talento/publico/avisos/{referencia}` | La ficha de hoy; además acepta la dirección y devuelve `direccion` |
| `GET /api/talento/avisos/{id}/cartel` | Puesto, opciones, distrito, nombre público o nada, dirección y papeles. Pide el permiso de publicar en ese local; sin caché; 404 si es de otro negocio o no está a la vista |

## Decisiones

**1. La dirección nace en la base y se busca solo por su código.**

- Se decidió: una tabla aparte, que llena un disparador cuando un aviso entra
  por primera vez en `empleo.aviso_publicado`. La puerta de publicar reescribe
  esa fila al volver a publicar, así que la dirección no cambia. La misma
  migración se la pone a lo ya publicado. El código son 6 caracteres al azar,
  sin `0`, `o`, `1`, `l` ni `i`, y se reintenta si ya existe. Las palabras son
  el puesto y el distrito, cortadas cerca de 40 caracteres: son adorno, y si no
  coinciden se lleva a la correcta. (Palabras y código: FA, 2026-12-16.)
- Se descartó: columnas en `aviso_publicado` rellenadas con un `update`, que
  movería `actualizado_en`, con el que se sabe cuándo se cerró; y generar el
  código en el servidor, porque publicar y aprobar son dos caminos.
- Se rompe si: algo escribe en `aviso_publicado` por fuera de la puerta y no
  debía tener dirección.

**2. El servidor arma la cabecera y la puerta solo la pega.**

- Se decidió: es el camino B de `../../propuestas/talento-alcance.md`. La
  puerta atiende `/aviso/*` y `/trabajos/{id}`, pide la página de la web a sus
  archivos y reemplaza lo que hay entre las dos marcas. A la vista: 200, o
  redirección si el camino es otro. Fuera de la vista o inexistente: 404 con la
  misma página, sin datos; y `/trabajos/{id}` entonces no redirige, porque la
  dirección nueva dice el puesto y el distrito. Si la función falla o el freno
  corta, sale la web sin cabecera.
- Se descartó: que la puerta arme el texto (tendría que cargar el catálogo y
  repetir las reglas); guardar la página armada (apuntaría al programa de una
  publicación anterior); y armar toda la web en el servidor.
- Se rompe si: la construcción quita los comentarios del HTML y las marcas
  desaparecen. Lo cubre una prueba sobre lo construido.

**3. Se guarda 60 segundos solo la cabecera, sin vaciado a mano.**

- Se decidió: por código, con el tiempo que ya usa lo público. Al cerrar o
  retirar un aviso, su enlace deja de mostrar datos en un minuto como mucho.
  RF-TAL-31 lo dice.
- Se descartó: borrar de la caché al cerrar, que solo llega a un centro de
  datos; purgar toda la zona, que pide una llave nueva en el servidor; y no
  guardar nada, que hace una llamada por cada robot y vista previa.
- Se rompe si: un aviso retirado por algo grave no puede esperar un minuto.

**4. Lo que puede viajar se decide en un solo lugar, la base.**

- Se decidió: `empleo.puede_viajar` frena 7 o más cifras (también con
  espacios, guiones, puntos o paréntesis), correos y enlaces. La usan las
  palabras de la dirección, la cabecera y el cartel, para el puesto y para el
  distrito, que también lo escribe el negocio. Si el puesto no pasa, sale el
  oficio; si el distrito no pasa, se omite. Con el oficio «Otro oficio» sale
  «Se necesita personal».
- Se descartó: repetir la regla en el servidor, y rechazar el aviso al
  publicar (la especificación pide sustituir).
- Se rompe si: el celular va escrito en palabras. Eso queda para los reportes.

**5. El servidor escapa todo valor de la cabecera.**

- Se decidió: escapa `& < > " '`, quita saltos de línea y caracteres de
  control, corta por largo antes de escapar y solo arma `<title>` y `<meta>`.
  La puerta reemplaza con una función, para que un `$` del puesto no cambie el
  resultado. La imagen y la dirección van completas, con el origen de Talento.
- Se descartó: escapar en la puerta.
- Se rompe si: la cabecera llega a llevar otra etiqueta que no sea `<title>` o
  `<meta>`.

**6. El código para escanear se arma en el teléfono.**

- Se decidió: la dependencia `qrcode-generator`, dibujada como SVG propio, en
  una pantalla que se carga aparte, e impresión con `window.print()`. A4 y A5
  tienen la misma proporción: un solo diseño que escala. El código lleva
  `?de=cartel` (ese origen ya existe); la dirección en letras, sin marca.
- Se descartó: un codificador propio, un PDF armado con una librería pesada y
  un código hecho en el servidor.
- Se rompe si: el navegador de dentro de un chat no deja imprimir, o un
  teléfono ignora el tamaño de papel. Se ensaya en teléfonos reales antes de
  dar la segunda entrega por hecha.

## Pruebas

Cada `it` empieza con `RF-TAL-31:`. Los casos son los de RF-TAL-31.

| Caso | Dónde | Entrega |
|---|---|---|
| La dirección nace al publicar; cerrar, corregir y volver a publicar no la cambia; lo ya publicado la recibe sin mover `actualizado_en` | Base | 1 |
| Celular (también separado), documento, correo y enlace no pueden viajar ni entran en las palabras; «turno de 7:00 a 15:00» sí pasa | Base | 1 |
| La cabecera trae puesto, cada sueldo con su unidad y horas, distrito e imagen, y no trae nombre ni tareas | Servidor | 1 |
| Con un puesto que no puede viajar sale el oficio | Servidor | 1 |
| Un puesto con `<script>`, comillas y `$&` sale como texto | Servidor | 1 |
| Cerrado, vencido, pausado, retirado e inexistente responden igual, byte por byte | Servidor | 1 |
| La puerta pega una sola vez y conserva sus encabezados de seguridad y `noindex`; 404 sin datos; función caída o freno; 60 s por código; el panel no cambia | Puerta | 1 |
| La dirección de antes lleva a la nueva y conserva `?de=`; fuera de la vista no revela nada | Puerta | 1 |
| El contrato entre la puerta y el servidor | `herramientas/repartidor-de-talento.test.ts` | 1 |
| `/aviso/…` abre la ficha y se cuenta como «aviso»; lo construido conserva las marcas, y la imagen pesa menos de 600 KB y mide 300 px o más de ancho | Web | 1 |
| Con permiso hay cartel; sin permiso, de otro negocio o fuera de la vista, no | Base y servidor | 2 |
| Con RUC de persona natural no hay nombre | Servidor | 2 |
| Se ven el código, la dirección en letras, cada sueldo sin poder quitarlo, las frases del pie y el aviso de la casa antes de imprimir | Web, de punta a punta | 2 |
| El código se lee con un decodificador (solo de desarrollo) y da la dirección con `?de=cartel`; la visita cuenta como del cartel | Web | 2 |
| A4 y A5 salen en una sola hoja; las páginas sin cuenta no pesan más (RF-TAL-27) | Web | 2 |

## Riesgos

- **Dos a la vez.** Publicar dos veces no duplica la dirección: su clave es el
  aviso, y el código es único.
- **Lo ya enviado no se retira.** El chat guarda su vista previa, y la
  dirección lleva puesto y distrito aunque el aviso se cierre.
- **Sin red o función caída.** El enlace abre la web sin vista previa. El
  cartel necesita red para armarse; el papel impreso no cambia solo.
- **Una persona sin ayuda.** Imprimir desde el teléfono cambia según el
  aparato. La pantalla dice que también puede guardarlo y llevarlo a imprimir.
- **Que crezca.** Se busca por índice. Cada enlace que no está guardado es una
  llamada a la función: se mide contra el tope de llamadas del plan gratis.
- **Un fallo en la puerta toca el Worker del sistema.** Unir la primera entrega
  vuelve a publicar el Worker del sistema y de la comunidad
  (`desplegar-repartidor.yml` mira `sistema/aplicaciones/repartidor/`). El
  cambio queda dentro de `atenderTalento`, con prueba de que el panel no cambia,
  y la solicitud lo dice.
- **R12 cruza.** Tiene abiertas tareas de las mismas pantallas. La primera
  entrega toca lo mínimo; la segunda conviene después de la solicitud 2 de R12.
- **WhatsApp con 404.** Un aviso cerrado puede salir en el chat sin vista
  previa. No muestra datos, que es lo que se pide.

Publicar es a mano y en este orden: la migración (`migraciones-talento.yml`) y
después «Desplegar Talento real».

## Qué no cambia

Qué avisos se publican, lo que muestra la ficha, postular, reportar, el panel,
la comunidad y `noindex` hasta abrir. Ninguna fila existente se reescribe. No
entran la imagen para el estado, Google, el mapa del sitio ni compartir desde
la ficha para quien busca.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `pantalla`, `sistema-de-diseno`,
`design-taste-frontend`, `textos` y `dinero-y-leyes`; `/revision-adversaria` en
las dos entregas (puerta compartida, permisos y datos personales), con
`revisor-de-base` y `revisor-de-pantallas`. Como se toca `sistema/`, se corren
`npm run verificar` y `pnpm verificar`.
