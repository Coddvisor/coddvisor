# R17 CV a toques y mi primer trabajo: el plan

Autor: FA
Fecha: 2026-12-16
Aprobó: FA, 2026-12-16

El plan sale de la especificación aprobada (`especificacion.md`) y de la
revisión del subagente `arquitecto` sobre el código de hoy.

## Lo que se construye

Todo vive en `aplicaciones/talento`. No hay tablas, rutas del servidor ni
contratos nuevos. Va en tres solicitudes: S1, datos y PDF, sin pantallas; S2,
las pantallas, todavía sin entrada en el inicio; S3, el cierre.

| Solicitud | Qué se toca | Qué hace | Cubre |
|---|---|---|---|
| S1 | `prototipos/talento-rediseno/` | Las pantallas del CV, para aprobar antes de programarlas | RF-TAL-29, EX-10 |
| S1 | `paquetes/paises/pe/cv.json` y un generador en `herramientas/` | Tarjetas por oficio y generales, las cuatro preguntas, tiempos, estudios, horarios y topes del Perú, como datos | RF-TAL-29 |
| S1 | `paquetes/textos/catalogo/es-PE/talento-cv.json` y la entrada `@coddvisor/textos/cv` | Las palabras del CV, fuera del archivo que baja toda página | RF-TAL-29, RF-TAL-27, EX-01, EX-04, EX-19 |
| S1 | `aplicaciones/talento/src/cv/modelo.ts` | Lo escrito, sus topes y qué entra al PDF | RF-TAL-29 |
| S1 | `aplicaciones/talento/src/cv/pdf.ts` | El PDF de una hoja, sin librería | RF-TAL-29 |
| S2 | `cv.html`, `src/cv/main.tsx` y `vite.config.ts` | `/cv` es una página aparte, con su entrada: no carga el resto de Talento | RF-TAL-29, RF-TAL-27, EX-20 |
| S2 | `src/cv/` | Las pantallas y su marco (nombre, línea de servicio privado y libro), con los componentes de `paquetes/ui-web`; cuenta una visita con `src/contador.ts` | RF-TAL-29, RF-TAL-19, EX-10, EX-12, EX-18 |
| S2 | `src/cv-guardado.ts`, `src/rutas/cuenta.tsx` y `talento.json` | Guardar, borrar y borrar al olvidar la cuenta, diciéndolo antes de confirmar | RF-TAL-29 |
| S3 | `src/rutas/inicio.tsx` y `talento.json` | La puerta: «Arme su CV sin cuenta. No le cuesta nada.» | RF-TAL-29 |
| S3 | Una migración que solo agrega, y la lista de tipos del contador | El tipo de página `cv` | RF-TAL-29 |

## Decisiones

### 1. El CV es una página aparte

- **Se decidió:** `/cv` tiene su propia entrada (`cv.html`) con React, los
  componentes y lo del CV; no carga el enrutador ni el resto de Talento. Sus
  enlaces a otras páginas se abren en otra pestaña, para no perder lo escrito.
- **Se descartó:** una ruta más de la web: ya baja 892 KiB de un techo de 902
  (compilado el 16-dic-2026) y el techo solo baja. También esperar a sacar Zod
  de toda la web, que dejaba el CV fuera de enero, y un techo propio.
- **Se rompe si:** un componente arrastra el catálogo de textos entero u otra
  pieza pesada, o la publicación no sirve `cv.html` en `/cv`. La prueba del
  peso y una prueba en pantalla de `/cv` lo frenan.

### 2. Abierto el CV, no sale nada

- **Se decidió:** la página no trae la sesión, los permisos ni el enrutador:
  carga lo suyo y las letras al entrar, y después solo sale el contador.
- **Se descartó:** apagar esos pedidos dentro de la web de hoy.
- **Se rompe si:** alguien suma un registro de errores o una precarga. Lo
  frena la prueba que falla ante cualquier pedido.

### 3. Cada pregunta es un paso del historial

- **Se decidió:** `?paso=n`, para que el «atrás» del teléfono vuelva una
  pregunta. La dirección nunca lleva lo escrito.
- **Se descartó:** el paso solo en memoria: «atrás» sacaría del CV.
- **Se rompe si:** el contador cuenta cada paso como una visita.

### 4. Las tarjetas son datos del país, no de la base

- **Se decidió:** `paises/pe/cv.json`, con las tarjetas y el tamaño de la
  hoja, convertido a código por un generador, como los formatos. Los topes,
  iguales en todo país, van en un solo dato sin país. Los oficios son los de la base (`empleo.oficio`); un
  oficio sin tarjetas usa las generales.
- **Se descartó:** una tabla (una migración para datos que solo cambian por
  solicitud) y una ruta del servidor (un pedido más, que además diría el
  oficio elegido).
- **Se rompe si:** cambia el código de un oficio. Lo frena una prueba contra la
  base.

### 5. Los textos del CV van en su propio catálogo

- **Se decidió:** `talento-cv.json` con su entrada, como la app del teléfono.
- **Se descartó:** `talento.json`: pesa en toda página.
- **Se rompe si:** las pruebas de los textos no miran la entrada nueva. T2 las
  suma.

### 6. El PDF se escribe sin librería

- **Se decidió:** A4, una columna, las letras estándar Helvetica con
  `WinAnsiEncoding` y su tabla de anchos para partir líneas. Las comillas y
  rayas que pone el teléfono tienen su equivalente.
- **Se descartó:** una librería de PDF, por su peso, e imprimir desde el
  navegador, que sale distinto en cada equipo.
- **Se rompe si:** un segundo país usa un alfabeto que esa letra no tiene.

### 7. Lo que la letra no tiene se avisa

- **Se decidió:** un emoji u otro signo que no existe se cambia por su letra
  base o se quita al pasar de pregunta, diciéndolo; «Revise su CV» muestra lo
  que saldrá.
- **Se descartó:** quitarlo al armar el PDF, sin avisar.
- **Se rompe si:** un nombre queda vacío: entonces cuenta como que falta.

### 8. Bajar el PDF

- **Se decidió:** descarga directa. Si no baja (el navegador dentro de otra
  app), una ayuda a la vista dice que abra la página en su navegador.
- **Se descartó:** abrir el PDF en otra pestaña, que en el teléfono se pierde,
  y un botón para compartirlo, que nadie pidió.
- **Se rompe si:** un iPhone no guarda el archivo. Se prueba a mano.

### 9. Guardado en el navegador, solo al tocar

- **Se decidió:** el almacenamiento del navegador, con su versión; desde que se
  toca, cada cambio se guarda; «Borrar» y olvidar la cuenta lo quitan.
- **Se descartó:** guardar solo, sin pedirlo (hay celulares prestados).
- **Se rompe si:** no hay espacio o el navegador no deja: se dice y el PDF se
  baja igual.

### 10. Las visitas al CV se cuentan aparte

- **Se decidió:** un tipo de página `cv`, por una migración que solo agrega.
- **Se descartó:** contarlo como «otra»: no se sabría si se usa.
- **Se rompe si:** su fecha queda antes de una migración de otra ronda al
  unir: se renombra antes de unir.

### 11. El PDF se prueba con un lector de verdad

- **Se decidió:** `pdfjs-dist` solo para las pruebas.
- **Se descartó:** comparar los bytes a mano, que no prueba que un lector
  muestre las tildes.
- **Se rompe si:** entra al código de la web. La prueba del peso lo frena.

## Pruebas

Todas nombran RF-TAL-29 salvo donde se dice. En pantalla van en
`pruebas-e2e/cv.e2e.ts`.

| Caso de RF-TAL-29 | Prueba |
|---|---|
| Una pregunta por pantalla, atrás sin perder, baja sin entrar | En pantalla, con «Atrás» y con el atrás del navegador |
| Cocina: ninguna marcada, solo las tocadas | En pantalla, y de la función que arma el documento |
| «Otro» ve las generales | De los datos y en pantalla |
| 6 tareas, 2 propias de 120 letras, 3 trabajos y el largo de cada campo | De los topes y en pantalla |
| Mi primer trabajo, sin parentesco ni estudios | De los textos y tarjetas, con una lista de palabras que no van; en pantalla |
| Cuatro «no», sin secciones vacías | Del PDF y en pantalla |
| El más largo cabe en una hoja, con tildes y eñe, sin datos vetados | Del PDF, leído con `pdfjs-dist` |
| Sin celular no lleva ninguno | Del PDF |
| Ningún pedido salvo el contador | En pantalla: tras entrar, falla ante cualquier pedido, con foco, vuelta a la página y descarga |
| Sin red cambia de oficio y baja | En pantalla, sin red |
| Guardar y borrar | En pantalla con recarga; sin espacio y dato dañado, del guardado |
| Guardado se actualiza; olvidar lo borra, salir no | En pantalla |
| Otras páginas no bajan el CV | `peso.e2e.ts`, que nombra RF-TAL-27: ninguna de las otras trae una tarjeta; `/cv` sí, sin el resto de Talento y bajo el techo |

Además: `/cv` entra en `marco.e2e.ts` (RF-TAL-19) y en las páginas del peso
(RF-TAL-27, EX-20); las pruebas de los textos cubren EX-01, EX-04 y EX-19; las
pantallas pasan `revisar()` (EX-10, EX-18) y capturas a 360 px, en claro y en
oscuro; abrir un enlace o cambiar «¿Ha trabajado antes?» no borra lo escrito, y con
un CV guardado la entrada ofrece seguir o borrar (EX-12); y la migración
tiene su caso en la prueba de los catálogos del contador.

## Riesgos

- **Dos personas en el mismo teléfono:** la segunda ve lo guardado. Se avisa
  antes de guardar y «Borrar» está a la vista. No se puede proteger más sin
  cuenta.
- **Dos pestañas:** gana lo último que se guardó.
- **Sin internet:** abierto, todo funciona. Sin red al entrar, la página dice
  que no cargó y deja reintentar.
- **Recargar sin guardar** pierde lo escrito; un teléfono con poca memoria
  puede recargar solo. Es lo que pide la especificación: no se guarda sin
  permiso.
- **Quien nunca armó un CV:** una pregunta por pantalla y se prueba con cinco
  personas.
- **Las otras dos rondas** (R18 y R19) suman al final de `RF-TAL.md`, de la
  propuesta y de la fila de la ola 5: quien una después conserva los tres
  bloques.
- **Cien mil personas** no cargan la base ni el servidor. Un segundo país pide
  su `cv.json` y sus textos.

## Qué no cambia

El perfil, postular, los avisos, las cuentas, el servidor, los contratos, la
app del teléfono y la publicación. El CV no se envía ni llena el perfil. La
lista de oficios es la misma.

## Skills y revisores

`implementar`, `pantalla`, `textos`, `sistema-de-diseno` con
`design-taste-frontend`, `base-de-datos` (la migración) y
`/revision-adversaria` antes de unir S3 (datos personales y la migración).
