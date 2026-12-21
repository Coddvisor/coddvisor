# R31 Buscar avisos por oficio y distrito, y ver todos los suyos: el plan

Autor: FA
Fecha: 2026-12-20

> Aprobó: pendiente. La especificación todavía no está aprobada y tiene
> cuatro dudas abiertas. Este plan sigue la opción recomendada de cada una; si
> la fundadora elige otra, cambia la fila que la nombra. Cuando el plan se
> apruebe, la sesión escribe la línea «Aprobó: XX, AAAA-MM-DD» y quita este
> párrafo.

No hay módulo nuevo y las dependencias entre módulos no cambian. Todo es de
`empleo`, salvo leer el código de distrito del local, que es del núcleo y
`empleo` ya lee al publicar.

## El orden de la ronda

1. **Espera a R20 en la base.** El filtro de distrito necesita el catálogo de
   distritos (R20 T4) y que corregir un local pase el distrito al aviso
   publicado (R20 T13, que a su vez espera a R26). R31 suma el código a esos
   mismos caminos: si va antes, R20 tendría que redefinir las mismas
   funciones otra vez. El campo de distrito de la pantalla usa la búsqueda y
   la ruta de la lista de R20 (T5 y T6).
2. **`empleo.exponer_aviso` la redefinen varias rondas.** R20 (T13) y R29
   (solicitud #584, que suma la razón social a la lista pública) también la
   reescriben, y la última migración gana sin avisar. La migración de R31
   parte del cuerpo que dejó la última unida a `main` al construir, y su
   prueba comprueba que lo de las otras rondas sigue ahí.
3. **Mis avisos lo toca también R30** (solicitud #583), que suma a cada aviso
   cuántas personas esperan respuesta, en la misma ruta y el mismo contrato.
   La segunda en unirse calcula esas cuentas solo para los avisos de la
   página que se entrega, no para todos los del negocio.
4. **Mis avisos no espera a nadie de la base.** T5 y T9 no dependen de R20 y
   pueden ir primero, después de #526 la pantalla.
5. **Las pantallas esperan a #526** (R12, solicitud 4a), que rehace la lista
   pública y el inicio en los mismos archivos.
6. **La maqueta va antes de las pantallas** (T1), como toda pantalla de
   Talento.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| Columna `division_territorial` en `empleo.aviso_publicado`: el código del distrito del local, `[personal]` y sin estadísticas (`set statistics 0`) como el nombre, vacía si el local no tiene código. Junto con `pais_codigo` apunta a una fila del catálogo de R20: lo cuida la base con una llave compuesta (país, código) si las reglas de la base la permiten entre esos esquemas, o, si no, la función que copia, que rechaza un código fuera del catálogo. Se rellena en la misma migración para los avisos que ya existen, desde su local (por `control.aviso_publicado_de` y `empleo.aviso`), y solo con códigos que estén en el catálogo: antes de R20 el local guardaba el código sin revisarlo | Migración de empleo | RF-TAL-40 |
| Dos índices parciales sobre lo visible y activo: `(pais_codigo, division_territorial, publicado_en desc, id desc)` y `(oficio_codigo, publicado_en desc, id desc)`. Hoy ya existe `aviso_publicado_oficio (oficio_codigo)`, sin orden ni condición: T2 mira quién lo usa y, si nadie más lo necesita, la misma migración lo reemplaza en vez de sumar otro | La misma migración | RF-TAL-40 |
| `empleo.exponer_aviso` copia el código junto con el nombre, de la misma fila del local y en la misma sentencia; la propagación de R20 al corregir un local también. Ningún camino escribe uno sin el otro. Si algún día un camino vacía el nombre del distrito (olvidar a una persona), vacía también el código | La misma migración | RF-TAL-40, RF-TAL-07 |
| `GET /api/talento/publico/avisos` acepta `oficio` y `distrito`, optativos. El distrito lleva país y código. Un oficio que no está activo en el catálogo, o un distrito que no está activo en la lista de su país, responde 400. La respuesta y su caché no cambian de forma | `modulos/empleo/servidor` | RF-TAL-40, RF-TAL-07 |
| `GET /api/talento/avisos` (Mis avisos) acepta `cursor` y `limite`, como la lista pública. `MisAvisos` suma `siguiente`, vacío en la última página: un campo nuevo que no rompe a quien lo ignora | `modulos/empleo/servidor` y `contratos` | RF-TAL-40, RF-TAL-18 |
| Los dos campos de filtro arriba de la lista, el resultado con su filtro, «Quitar los filtros» y el título (duda 1). El filtro vive en la dirección de la página. El de distrito usa la búsqueda de distritos de R20 y baja la lista al abrirse | `aplicaciones/talento` | RF-TAL-40, RF-TAL-27 |
| «Ver más avisos» en Mis avisos | `aplicaciones/talento` | RF-TAL-40, RF-TAL-18 |
| Los textos nuevos | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-40 |
| La maqueta: el buscador con la lista de oficios (duda 2) y el distrito, y «Ver más» en Mis avisos | `prototipos/talento-rediseno/` | RF-TAL-40 |
| `../../modulos/empleo.md` (la fila de `aviso_publicado` y la búsqueda), `../../propuestas/talento-alcance.md` (sección 10, «Hoy la lista pública no filtra») y la decisión en `../../propuestas/talento.md` | Documentos | RF-TAL-40 |

## Decisiones

### El distrito se filtra por código, copiado en la lista pública

- **Se decidió:** `empleo.aviso_publicado` guarda también el código del
  distrito del local, y el filtro compara códigos.
- **Se descartó:** comparar el nombre ya compuesto («Comas, Lima»), porque un
  cambio de cómo se escribe un nombre deja avisos fuera del filtro; y unir
  con el local al leer, porque la lista pública tendría que leer tablas del
  negocio, que esa cara pública no toca a propósito, y no podría usar un
  índice propio.
- **Se rompe si:** un camino cambia el nombre del distrito de un aviso
  publicado y no el código. Lo cuida una prueba por cada camino que escribe
  `distrito` (publicar, corregir el local) y la regla de que los dos se
  copian de la misma fila del local en la misma sentencia. No se puede pedir
  a la base que el nombre «coincida» con el código: R20 acepta que un nombre
  guardado quede viejo si una provincia cambia de nombre.

### El distrito es país y código, nunca el código solo

- **Se decidió:** el filtro, la columna y el índice usan el par (país,
  código), como el catálogo de R20.
- **Se descartó:** filtrar por el código solo. Hoy hay un país; con el
  segundo, un mismo código puede nombrar dos lugares y la lista los mezclaría.
- **Se rompe si:** un país arma sus códigos de otra forma que el catálogo de
  R20. Ahí cambia el catálogo, no esta ronda.

### Una consulta por combinación de filtros, no una con «o vacío»

- **Se decidió:** la consulta pública se arma con solo las condiciones
  pedidas: sin filtro, con oficio, con distrito o con los dos. Son cuatro
  textos fijos, sin nada escrito por la persona dentro.
- **Se descartó:** una sola consulta con «si el filtro viene vacío, no
  filtra». Postgres puede guardar un plan genérico para ella que no usa los
  índices parciales.
- **Se rompe si:** se suma un tercer filtro y las combinaciones pasan de
  cuatro a ocho. Ahí se arma la consulta por partes, con una prueba del plan
  de consulta por cada una.

### Dos índices, no uno por combinación

- **Se decidió:** un índice por distrito y otro por oficio. Con los dos
  filtros, la base entra por el distrito y filtra el oficio en lo que queda.
- **Se descartó:** un tercer índice `(distrito, oficio, fecha)`. Los números
  no lo piden: al tercer año se esperan unos 7 500 avisos a la vista
  (`../../propuestas/talento.md`, «Los números»); el distrito más grande de
  Lima tendría unos pocos cientos, y filtrar el oficio en ellos es
  instantáneo. Cada índice más se paga en cada publicación.
- **Se rompe si:** un distrito junta más de unos 10 000 avisos a la vista.
  La prueba del plan de consulta con datos de ese tamaño lo avisa.

### Mis avisos por cursor, sin índice nuevo

- **Se decidió:** cursor `(creado_en, id)`, del más nuevo al más viejo, con
  páginas del mismo tamaño que la lista pública.
- **Se descartó:** subir el tope de 200, que solo mueve el corte; y un índice
  nuevo por negocio y fecha, porque un negocio con varios locales junta unos
  cientos de avisos en tres años (30 publicaciones al mes en el plan de
  varios locales), y ordenarlos es inmediato.
- **Se rompe si:** un negocio junta decenas de miles de avisos. Ahí el índice
  `(tenant_id, creado_en desc, id desc)` entra en su propia migración.
- `creado_en` lo pone la base y no cambia, así que una página nunca repite
  un aviso de otra. Un aviso creado mientras se pagina aparece arriba al
  volver a abrir Mis avisos, no en «Ver más».

### El filtro de distrito baja su lista al abrirse

- **Se decidió:** la lista de distritos (la de R20) se pide cuando la persona
  toca el campo, no al abrir la página.
- **Se descartó:** pedirla con la página, que suma su peso a cada visita,
  filtre o no.
- **Se rompe si:** la red es tan lenta que la lista no llega mientras la
  persona escribe. El campo lo dice y deja reintentar; la lista sin filtro
  sigue a la vista.

### Un código desconocido: el servidor lo rechaza, la página lo suelta

- **Se decidió:** la ruta responde 400 a un oficio o un distrito que no
  existe. La página, si su dirección trae uno así, lo quita, muestra la lista
  sin él y lo dice.
- **Se descartó:** responder una lista vacía, que se confunde con «no hay
  avisos» y deja guardar en el borde una respuesta por cada código inventado.
- **Se rompe si:** un distrito sale de la lista oficial y hay direcciones
  compartidas con él. La persona ve la lista sin ese filtro y un aviso, no un
  error.

## Pruebas

| Código y caso | Cómo |
|---|---|
| RF-TAL-40: filtro por oficio y distrito, solos y juntos | Servidor, con la base de prueba |
| RF-TAL-40: cursor con filtro, sin repetir ni saltar | Servidor |
| RF-TAL-40: dos distritos con el mismo nombre | Servidor, con la lista chica de R20 |
| RF-TAL-40: dos países con el mismo código | Base y servidor, con dos listas chicas |
| RF-TAL-40: el relleno copia solo códigos del catálogo; uno que no está queda vacío | Base |
| RF-TAL-40: un aviso renovado entre dos páginas no se repite | Servidor |
| RF-TAL-40: publicar y corregir el distrito a la vez dejan el nombre y el código nuevos | Base, en PostgreSQL de verdad, dentro de la prueba de carreras de R20 (T14) |
| RF-TAL-40: lo de R20 y R29 en `exponer_aviso` sigue ahí después de la migración | Base |
| RF-TAL-40: código desconocido, 400; la página lo suelta y lo dice | Servidor y navegador |
| RF-TAL-40: corregir el distrito del local mueve el aviso de filtro | Base |
| RF-TAL-40: aviso de un local sin código, sale sin filtro y no con filtro | Base y servidor |
| RF-TAL-40 y RF-TAL-07: la lista filtrada lleva la misma caché | Servidor, en la prueba de cabeceras |
| RF-TAL-40: con miles de avisos, la base usa el índice | Base, leyendo el plan de consulta |
| RF-TAL-40: el filtro queda en la dirección, «Atrás» lo conserva, «Quitar los filtros» | Navegador |
| RF-TAL-40 y RF-TAL-18: Mis avisos hasta el final, cada aviso una vez; el encargado solo ve su local | Servidor y navegador |
| RF-TAL-27: la página pública no pasa el techo | La prueba del peso de hoy |
| Persona sin contexto | Una persona sin contexto técnico busca «cocina en su distrito» sin ayuda; la solicitud de código dice cómo le fue |

## Riesgos

- **Dos a la vez.** Publicar y corregir el distrito del local al mismo
  tiempo. Sin más, publicar puede leer el distrito de antes, la corrección
  no halla todavía la fila pública que corregir, y el aviso queda con el
  distrito viejo aunque termine último. Lo evita el candado por local de R20
  (decisión «Un candado por local»): corregir lo toma, y publicar lo intenta
  antes de leer el local y, si está tomado, pide intentar de nuevo. R31 no
  suma otro candado: suma el código a la prueba de carreras de R20 (T14), en
  PostgreSQL de verdad, no en PGlite. Dos «Ver más» seguidos piden con el
  mismo cursor y reciben lo mismo. Un aviso renovado mientras alguien pagina
  sube arriba: no se repite en «Ver más», y si no se había leído, aparece al
  volver a abrir la lista.
- **Sin red o con un servicio caído.** La lista filtrada se guarda en el borde
  como la otra; si la base no responde, la página dice lo de hoy
  («No pudimos mostrar los trabajos») y el filtro sigue en la dirección para
  reintentar. Sin la lista de distritos, el campo lo dice y el oficio sigue
  funcionando.
- **Una persona sin ayuda.** Dos campos con nombre, un resultado que repite el
  filtro y una salida cuando no hay nada. Lo que no se prueba aquí es si
  «Oficio» se entiende como «qué trabajo busca»: se mira en la prueba con una
  persona.
- **La caché en el borde.** Diez oficios por unos 1 890 distritos dan unas
  19 000 combinaciones, y casi ninguna se pide dos veces en un minuto. El
  borde ayuda poco con el filtro y casi todo llega a la base: a unas 15
  búsquedas por segundo en la hora más alta y unos 2 ms cada una, alcanza
  (`../../propuestas/talento.md`, «Los números») [HIPÓTESIS: medido en una
  computadora; se repite en el servidor real antes de abrir].
- **Otras rondas.** R20 escribe el catálogo y la propagación del distrito:
  R31 va después. #526 rehace la lista pública: las pantallas de R31 van
  después. R29 (#584) y R20 redefinen `exponer_aviso`, y R30 (#583) Mis
  avisos: ver «El orden de la ronda». El requerimiento era RF-TAL-39 y pasó a
  RF-TAL-40 porque R30 ya usaba el 39; si otra solicitud toma el 40 antes de
  unir esta, se renumera aquí otra vez. R30 y R31 cambian la misma fila de la
  ola 5 en `07-primer-alcance.md`: la segunda en unirse junta las dos.
- **Lo que la ruta no conoce.** El borde guarda una respuesta por cada
  dirección distinta. La ruta rechaza lo que no reconoce en oficio y
  distrito; que otros parámetros desconocidos no multipliquen lo que llega a
  la base se revisa en `/revision-adversaria`, junto con la caché de hoy.

## Qué no cambia

El orden de la lista pública (lo más nuevo primero), lo que muestra cada
tarjeta y la ficha, postular, reportar, el contador de visitas, el contenido
de cada aviso en Mis avisos, sus permisos por local y las cifras del panel
del equipo. Nada de esta ronda lee, ordena ni filtra personas.

## Skills y revisores

`base-de-datos` (columna, índices y funciones), `ruta-de-api` (los dos
filtros y el cursor de Mis avisos), `pantalla` y `design-taste-frontend` (los
campos y el resultado), `textos` y, si hace falta un componente,
`sistema-de-diseno`. Revisan `revisor-de-base`, `revisor-de-pantallas` y
`/revision-adversaria`: hay una migración sobre una columna `[personal]` y un
cambio de contrato público.
