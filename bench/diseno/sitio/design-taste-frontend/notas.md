GATE: PASS

# Notas de la portada (paso 7 de design-taste-frontend)

Portada de Coddvisor hecha con design-taste-frontend (taste-skill 2.5.1, MIT) desde
`assets/starter.html`, con el control final armado al empezar (`gate.mjs --start`, tipo
`software`, categoría «software de gestión para micro y pequeñas empresas», acción principal
«Quiero probarlo»). Licencia del kit: `LICENCIA-taste-skill.txt`.

Entrega: 48 archivos, 1.5 MB en disco. Lo más pesado:

- `assets/img/photo-f76601145-960.jpg`: 250 KB.
- `assets/img/photo-f150953241-500.jpg`: 161 KB.
- `assets/img/photo-f61843327-960.jpg`: 128 KB.
- `share.jpg`: 114 KB.
- `assets/system.css`: 101 KB.

Ninguna foto pasa de 1440 px de ancho.

## Dispensas (waivers.json)

Hay una sola dispensa, la única FAIL que quedó en el control.

- **copy-headings**, título «Emite boletas y facturas» y otros 11 como él. El revisor exige
  que cada título nombre un producto, una parte, un lugar o una sección. Busca esos sustantivos
  en una lista en inglés y no reconoce los títulos en español. Además, esos títulos nombran a
  propósito lo que hace el sistema para el negocio: emitir boletas, llevar el stock, cobrar y
  calcular la planilla.

## El reparto

Todo salió de los scripts (`start.mjs`, `gate.mjs --start`, `photos.mjs` e `icons.mjs`), no
del gusto.

- **Paleta.** Sale de `start.mjs brand` con los colores del cliente:
  - fondo #F7F9FC, superficie #EEF1F7 y tinta cobalto #0B1841;
  - fondo oscuro cobalto #0B1841 con superficie #18264D;
  - el ámbar #FF8F1F, oscurecido por pasos hasta #CE7217 para que el botón (texto #111111)
    pase el contraste.

  El azul real #1554E0 y el celeste #2CB7F5 no entraron, porque el bloque de marca deja un
  solo acento.
- **Letras.** El reparto «mona» trae Mona Sans para títulos y texto, y Geist Mono para cifras y
  montos. Se cargan de Google Fonts. No se usan Space Grotesk ni Space Mono de la marca: el
  reparto de letras de la skill manda, y el encargo lo permitía.
- **Héroe.** Es un «triptych»: una boleta con tres prendas cobradas, el cobro con Yape y una
  foto que cambia entre tres, con su botón de pausa.
- **El resto del armado:**
  - menú nav-mega: primero salió nav-cards, pero pide de dos a cuatro productos y Coddvisor es
    uno, así que se repartió de nuevo;
  - cierre close-word, con la palabra de la marca como imagen (`marca/coddvisor-palabra.svg`),
    nunca escrita;
  - pie footer-columns, ritmo «space», botones «solid» y fondo «sand»;
  - marca «stack», reemplazada por el logo del cliente.
- **Fondos.** Puntos (bg-dots) en el héroe y banda (bg-band) en #funciones.
- **Efecto.**
  - gradient-mesh en el único marco [data-visual] (#recorrido), y otra vez quieto como fondo
    del cierre de caja (#cobros, tono salvia);
  - fondos de tarjeta painterly-landscape, quietos, en el grupo de #funciones y bajo la lista
    de #etapa.
- **Momentos.** counter-rolls en las cifras de #cuentas, e iris-opens al entrar a #funciones.
- **Pulsos.** #cuentas, #funciones y #recorrido, con una sección tranquila entre cada uno. El
  último tercio es tranquilo.
- **Piezas de interfaz.**
  - ventana (#sistema y #recorrido), documento, aviso, búsqueda y lista de pasos;
  - en #cobros, una lista de medios de pago con sus marcas reales;
  - no hay diagramas: el eje y la línea de tiempo se reemplazaron.

## Resultados de las comprobaciones

### gate.mjs (el control final)

1. **Primera construcción: PASS en la ronda 1 de 3**, con la dispensa de arriba.
2. **Después hubo un cambio que solo afecta a tabletas** (ver «Cambios después del control»).
   El control ya había cerrado la construcción, así que se armó de nuevo con `--start`.
3. **Segunda construcción: PASS en la ronda 1 de 3.** 0 FAIL abiertas y 38 WARN, que no
   bloquean.

Las 38 WARN, por tipo:

- **section-gaps (6) y section-air (2):** espacios entre #sistema y #funciones, entre #cobros
  y #recorrido, y entre #etapa y #preguntas.
- **nav-labels (6) y nav-current (1):** el menú no marca la sección en la que está.
- **cut-text (3), overlap-text (2), text-contrast (2) y fade-cut (2).** Todas caen dentro de
  las pantallas dibujadas del sistema:
  - una nota sobre la boleta;
  - un texto cortado con puntos suspensivos;
  - una hora gris a 3.56:1;
  - filas que se desvanecen al borde.
- **busy-ground (3) y orphan (1).** Dos de los busy-ground y el orphan son números de la
  tira del contador. El tercer busy-ground es el título de #funciones sobre el grano de la
  banda, en 390.
- **copy-buttons (1):** «Quiero probarlo» no empieza con un verbo de la lista en inglés.
- **action-repeat (1):** la acción aparece en el menú y en el héroe.
- **loop-cycle (1):** un ciclo corto en la ventana de #recorrido.
- **scroll-reveal (1):** el contador arranca al entrar en pantalla.
- **text-only (1) y copy-length (1):** en #preguntas.
- **photo-credit (1):** las fotos son de muestra, no del negocio del cliente.
- **cta (1), proximity (1) y nav (1):** en el teléfono; el menú se ve 13 px desparejo.

### consistency.mjs, corrida completa por ancho

| Ancho | FAIL | Qué queda |
| --- | --- | --- |
| 1440 | 2 | copy-headings (dispensada) y forms |
| 1024 | 1 | busy-ground (falso positivo, abajo) |
| 820 | 2 | copy-headings (dispensada) y forms |
| 768 | 0 | |
| 390 | 0 | |

- **forms:** el formulario manda a «#». Lo pide el encargo y por eso queda.
- **busy-ground a 1024:** marca un «0» de la tira del contador. Ese dígito está escondido por
  el recorte de su columna y cae sobre la banda de #funciones. En la captura no se ve ningún
  número ahí.
- **Cuándo se corrió cada ancho:** 1440, 1024 y 390 se corrieron antes del último cambio, que
  solo toca de 640 a 1023 px. 820 y 768 se corrieron después.

### Las demás comprobaciones

- **copy-lint.mjs:** 0 FAIL y 0 WARN (676 palabras).
- **Revisión de diseño** (`assets/layout/check.mjs`) en 1440x900, 1024x768, 820x1180, 768x1024
  y 390x844: sin hallazgos.

### perf.mjs, una corrida en 1440 y 390

Pasan:

- 616 KiB transferidos en 46 pedidos;
- 2 familias de letras;
- 0 tareas largas;
- LCP relativo de 140 y 128 ms;
- layout shift de 0.022 y 0.000.

**Lo que no pasa:**

- **FAIL «broken requests: /%23n».** Es un falso positivo del propio perf.mjs. Su revisión de
  fondos lee el `url(%23n)` que va dentro del SVG de grano (un `data:`) como si fuera otra
  dirección, y la pide. La página no hace ese pedido: no aparece en el registro del servidor
  de prueba.
- **WARN «imagen bajo el pliegue sin lazy» (el logo del menú):** el menú es fijo y perf lo mide
  después de bajar hasta el final.
- **WARN logo SVG «sobredimensionado» y palabra SVG «agrandada»:** son vectores, así que no se
  pierde calidad.
- **WARN `photo-f150953241-500.jpg`:** se muestra a 214 px.
- **WARN painterly-landscape declarado y no dibujado al final, en 390.**

## Fotos e íconos

Las fotos son de muestra, no del negocio del cliente. Vienen de la búsqueda en vivo de
`photos.mjs` (Wikimedia Commons) y su crédito está en `credits.html`, enlazado desde la línea
«Fotos vía Wikimedia Commons» del pie.

| Archivo | Qué muestra | Autor | Licencia | Origen |
| --- | --- | --- | --- | --- |
| photo-f61843327-500/-960.jpg | Ganchos de ropa en una barra | Christian Fregnan | CC0 | https://commons.wikimedia.org/wiki/File:Clothes_hangers_on_railing_(Unsplash).jpg |
| photo-f76601145-500/-960.jpg | Barras de ropa en una tienda | MAKY.OREL | CC BY-SA 4.0; se muestra recortada y en menor tamaño | https://commons.wikimedia.org/wiki/File:Clothing_racks_in_second_hand_shop,_Prague.jpg |
| photo-f150953241-500.jpg | Muestras de tela | Thegreatmutata | CC0 | https://commons.wikimedia.org/wiki/File:Fabric_swatches.jpg |

`share.jpg` es la captura del héroe que hace `shoot.mjs`, copiada como dice la skill.

| Ícono | Uso | Fuente | Licencia |
| --- | --- | --- | --- |
| visa.svg, mastercard.svg | Medios de pago en el cierre de caja | gilbarbara/logos (icons.mjs) | CC0; son marcas de sus dueños, y lo dice el pie |
| whatsapp.svg | Junto a «Le respondemos por WhatsApp» | gilbarbara/logos (icons.mjs) | CC0; marca de su dueño |
| Billete, celular, código QR (en línea dentro del HTML) | Efectivo, Yape y Plin en el cierre de caja | Lucide, por icons.mjs | ISC |

`icons.mjs` no trae las marcas de Yape ni de Plin. Por eso van con íconos de línea
genéricos, y el nombre escrito al lado.

## Lo que no se pudo cumplir o se cumplió distinto

- **Texto del botón del formulario.** El encargo dice «Quiero ser de los primeros». La skill
  manda que el botón del formulario sea la acción principal palabra por palabra, así que dice
  «Quiero probarlo». Si se prefiere el texto del encargo, es un cambio de una línea.
- **Letras de la marca.** Space Grotesk y Space Mono no se usan; manda el reparto de la skill.
  Las letras se cargan de Google Fonts y no van como archivos en la carpeta.
- **photos.mjs sin ffmpeg.** No hay ffmpeg en esta Mac:
  - photos.mjs dejó solo JPEG, sin AVIF ni WebP;
  - descartó los tamaños de más de 250 KB, por eso la foto de telas solo tiene su versión de
    500 px.

  Las fotos se achicaron con `sips`.
- **Formulario.**
  - Lleva `action="#"` y `method="post"`, sin `data-endpoint`, sin `fetch` y sin mailto. No
    manda nada a ningún lado.
  - Por eso consistency.mjs marca «forms» (FAIL) en su corrida completa; el control final no lo
    marca.
  - No hay línea de «recibido», porque la skill prohíbe mostrarla si nada se envió.
- **Correo.** `equipo@coddvisor.com` no aparece. «Contacto», en el pie, lleva al formulario.
- **Canonical.** `www.coddvisor.com` queda solo dentro de un comentario, para que la página no
  apunte ni cargue nada de ese dominio.
- **Datos de muestra en las pantallas dibujadas.** Hay nombres (Carmen Quispe, Lucía Mamani y
  otros), prendas, montos y horas inventados, que se muestran como datos de ejemplo dentro del
  sistema. No se presentan como clientes ni como testimonios. Si el fundador los considera
  «hechos inventados», hay que cambiarlos por rótulos genéricos.
- **Frases que reescriben hechos del encargo.**
  - «0 programas que instalar» reescribe «no hay que instalar nada».
  - La quinta pregunta, «¿Cómo me responden?», reescribe «le responden por WhatsApp».
- **Recortes en el teléfono.** Para que cada sección quepa en una pantalla, en el teléfono se
  esconden:
  - el párrafo largo de #recorrido;
  - la frase y el enlace de #preguntas;
  - la quinta pregunta.
- **Piezas del kit ajustadas desde la página, sin editar archivos del kit.** El control
  confirma que ningún archivo de `assets/` difiere del kit.
  - Las filas que no caben se esconden, para que ningún texto quede medio cortado: en la
    ventana de #sistema, con consultas de contenedor; en los paneles de #funciones, con
    consultas de ancho.
  - El aro de iris-opens se dibuja como un degradado sobre el escenario, y no como una caja que
    cambia de ancho y alto. La pieza original hacía que perf.mjs midiera un layout shift de
    0.447 (FAIL), y su propia regla pide no animar medidas. Con el cambio quedó en 0.022.
  - El escenario de iris-opens se separa del borde de la banda con su propio margen, y en
    tableta va sobre el margen de la página.

## Cambios después del primer control

Ninguno cambia el armado.

1. En teléfonos de menos de 380 px, los montos del cierre de caja bajan bajo el nombre de cada
   medio de pago. Antes se pisaban a 320 px.
2. La boleta del héroe quedó con dos prendas y un total de S/ 238.90, para que las cuentas
   cuadren en todos los anchos. En el teléfono se escondía una prenda y el total no sumaba.
3. El aro de iris-opens se dibuja como degradado (ver arriba).
4. Los íconos y logos bajo el pliegue cargan con `loading="lazy"`.
5. El escenario de iris-opens va sobre el margen de la página en tableta. Este es el único
   cambio posterior al primer PASS; luego vino el segundo PASS.

## Nota del proceso

- Una corrida temprana de consistency.mjs usó el perfil de Chrome de la carpeta temporal del
  sistema. Se detuvo y se repitió con `.taste-skill/chrome-check`.
- Las capturas de 1440 y 390 (shoot.mjs) se revisaron sección por sección. Los cambios
  posteriores, que son pequeños, se comprobaron en el navegador y con las corridas de arriba,
  sin volver a capturar.
