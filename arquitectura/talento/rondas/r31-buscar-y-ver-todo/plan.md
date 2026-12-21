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
   publicado (la migración de empleo de R20). R31 suma el código a esos
   mismos caminos: si va antes, R20 tendría que redefinir las mismas
   funciones otra vez.
2. **Las pantallas esperan a #526** (R12, solicitud 4a), que rehace la lista
   pública y el inicio en los mismos archivos.
3. **La maqueta va antes de las pantallas** (T1), como toda pantalla de
   Talento.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| Columna `division_territorial` en `empleo.aviso_publicado`: el código del distrito del local, `[personal]` como el nombre, vacía si el local no tiene código. Se rellena en la misma migración para los avisos que ya existen, desde su local | Migración de empleo | RF-TAL-39 |
| Dos índices parciales sobre lo visible y activo: `(division_territorial, publicado_en desc, id desc)` y `(oficio_codigo, publicado_en desc, id desc)` | La misma migración | RF-TAL-39 |
| `empleo.exponer_aviso` copia el código junto con el nombre; la propagación de R20 al corregir un local también. Nunca queda el nombre de un distrito con el código de otro | La misma migración | RF-TAL-39, RF-TAL-07 |
| `GET /api/talento/publico/avisos` acepta `oficio` y `distrito`, optativos. Un código que no está en el catálogo o en la lista del país responde 400. La respuesta y su caché no cambian de forma | `modulos/empleo/servidor` | RF-TAL-39, RF-TAL-07 |
| `GET /api/talento/avisos` (Mis avisos) acepta `cursor` y `limite`, como la lista pública. `MisAvisos` suma `siguiente`, vacío en la última página: un campo nuevo que no rompe a quien lo ignora | `modulos/empleo/servidor` y `contratos` | RF-TAL-39, RF-TAL-18 |
| Los dos campos de filtro arriba de la lista, el resultado con su filtro, «Quitar los filtros» y el título (duda 1). El filtro vive en la dirección de la página. El de distrito usa la búsqueda de distritos de R20 y baja la lista al abrirse | `aplicaciones/talento` | RF-TAL-39, RF-TAL-27 |
| «Ver más avisos» en Mis avisos | `aplicaciones/talento` | RF-TAL-39, RF-TAL-18 |
| Los textos nuevos | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-39 |
| La maqueta: el buscador con la lista de oficios (duda 2) y el distrito, y «Ver más» en Mis avisos | `prototipos/talento-rediseno/` | RF-TAL-39 |
| `../../modulos/empleo.md` (la fila de `aviso_publicado` y la búsqueda), `../../propuestas/talento-alcance.md` (sección 10, «Hoy la lista pública no filtra») y la decisión en `../../propuestas/talento.md` | Documentos | RF-TAL-39 |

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
  escriben juntos.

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
| RF-TAL-39: filtro por oficio y distrito, solos y juntos | Servidor, con la base de prueba |
| RF-TAL-39: cursor con filtro, sin repetir ni saltar | Servidor |
| RF-TAL-39: dos distritos con el mismo nombre | Servidor, con la lista chica de R20 |
| RF-TAL-39: código desconocido, 400; la página lo suelta y lo dice | Servidor y navegador |
| RF-TAL-39: corregir el distrito del local mueve el aviso de filtro | Base |
| RF-TAL-39: aviso de un local sin código, sale sin filtro y no con filtro | Base y servidor |
| RF-TAL-39 y RF-TAL-07: la lista filtrada lleva la misma caché | Servidor, en la prueba de cabeceras |
| RF-TAL-39: con miles de avisos, la base usa el índice | Base, leyendo el plan de consulta |
| RF-TAL-39: el filtro queda en la dirección, «Atrás» lo conserva, «Quitar los filtros» | Navegador |
| RF-TAL-39 y RF-TAL-18: Mis avisos hasta el final, cada aviso una vez; el encargado solo ve su local | Servidor y navegador |
| RF-TAL-27: la página pública no pasa el techo | La prueba del peso de hoy |
| Persona sin contexto | Una persona sin contexto técnico busca «cocina en su distrito» sin ayuda; la solicitud de código dice cómo le fue |

## Riesgos

- **Dos a la vez.** Publicar y corregir el distrito del local al mismo tiempo:
  `exponer_aviso` lee el local dentro de su transacción, y la propagación de
  R20 corre en la del cambio; la última en terminar deja el nombre y el
  código juntos. Dos «Ver más» seguidos piden con el mismo cursor y reciben
  lo mismo.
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
  después. Si otra solicitud toma el número RF-TAL-39 antes de unir esta, el
  requerimiento se renumera aquí.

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
