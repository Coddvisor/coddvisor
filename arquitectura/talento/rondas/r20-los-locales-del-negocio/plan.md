# R20 Los locales del negocio: el plan

Autor: FA
Fecha: 2026-12-16
Aprobó: FA, 2026-12-16

(Cambio del 20-dic-2026, sin aprobar todavía: falta la aprobación de la
fundadora. La línea «Aprobó» de arriba es de la versión del 16-dic-2026. Lo
cambiado lleva su fecha.)

(Cambio del 29-dic-2026, R53, decidido por FA: no se hace la página
`/negocio/locales` ni su fila en el menú; todo va en Mi negocio. R53 hace
corregir un local, el nombre único, el distrito que pasa al aviso y la pieza para
elegirlo, y guarda el distrito de antes en el aviso, no en dos columnas de la
postulación. Lo que queda aquí lo dicen las tareas, una por una.)

No hay módulo nuevo y las dependencias entre módulos no cambian. `identidad`
sigue dueña de las puertas del local. `empleo` cuida lo suyo con disparadores,
porque `identidad` no puede leer sus tablas.

## El orden de la ronda

(Cambio del 20-dic-2026: antes, el plan no decía el orden frente a R12, R26 ni
R8.)

1. **La base y el servidor van primero** (T4 a T6, T8 a T15 y T19): no chocan
   con nadie y no se pierden. Antes de la parte de base que toca la entrevista
   (T11 y T12), tienen que estar unidas R8 T23 (la entrevista recuerda su
   local) y R10; sin R8 T23, mover un aviso movería la cita. T13 espera además
   a R26 y a R8 T33 unidas, porque parte del cuerpo de
   `empleo.mi_postulacion` que deje la última de las dos.
2. **La maqueta va antes de las pantallas** (T3): «Sus locales», el distrito de
   la lista y el selector del aviso se dibujan y los aprueba la fundadora antes
   de construirlos. Es la regla de Talento: toda pantalla parte de la maqueta.
3. **Las pantallas van después de R12** (T2, T7, T16, T17 y T18): R12 rehace
   «Publicar» (T64 a T66) y «Su equipo» (T75 y T76), que son los mismos
   archivos (`editar-aviso.tsx` e `integrantes.tsx`). Si R20 las hiciera antes,
   se harían dos veces. Entra primero lo que R12 deje unido.
4. **R26 y R8 T33 van antes de T13** (`mi_postulacion`): las tres redefinen la
   misma función, y la última migración gana sin avisar. T13 parte del cuerpo
   que deje la última y conserva lo de las dos.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| Carga aparte de las pantallas del negocio, sin cambiar conducta. **Pendiente de decisión de la fundadora:** su justificación («unos 10 KB») quedó vieja, porque #550 sube el margen de R12 a 100 KiB y R23 saca Zod y baja el techo; R23 deja fuera partir la web. Se queda en R20, pasa a R23 o la hace R25 | `aplicaciones/talento` | RF-TAL-32 |
| Catálogo `nucleo.division_territorial` (país, código, nombre, nombre a la vista, otros nombres, fuente, fecha, estado) | Migración 1 del núcleo | RF-TAL-32, RF-TAL-02 |
| Si cambia el código de distrito de un local y su país tiene catálogo, el código existe y está activo, y `distrito` queda como «Distrito, Provincia» | La migración 1 | RF-TAL-32, RF-TAL-02, RF-TAL-07, RF-TAL-31 |
| Nombre único entre los locales activos, sin mirar mayúsculas ni espacios. A los que ya se repiten: el más antiguo conserva su nombre y a los demás se les suma « (2)», « (3)» | Migración 2 del núcleo, aparte: no se puede escribir antes de saber cuántos repiten ni deshacerse sin tocar la primera | RF-TAL-32 |
| Puertas `identidad.mis_locales`, `corregir_local` (con `op_id` y versión) y `cambiar_estado_local` | Migración de identidad | RF-TAL-32 |
| `identidad.locales_con_permiso` incluye los locales quitados, para que sus avisos sigan en la lista | La misma migración | RF-TAL-32 |
| Vetos: aviso en un local quitado, sea publicar, renovar o salir de la pausa; cita en el local quitado; corregir la dirección con una cita en el local pendiente; quitar con aviso abierto o con una cita en el local pendiente. Las llamadas no frenan nada. **Ya no hay veto al cambio de local de un aviso con cita pendiente** (cambio del 20-dic-2026): la entrevista recuerda su local (R8, decisión 13) | Migración de empleo | RF-TAL-32 |
| Al corregir: el distrito nuevo pasa al aviso publicado y a las postulaciones en curso, con el de antes | La misma migración: dos columnas en `empleo.postulacion` | RF-TAL-32, RF-TAL-07 |
| `empleo.uso_del_local`: revisado, avisos abiertos, entrevistas pendientes y postulantes en curso | La misma migración | RF-TAL-32 |
| Rutas para listar, corregir, quitar y reactivar un local; contratos nuevos | `modulos/identidad` | RF-TAL-32 |
| Ruta del uso de un local (con sesión, sin caché) | `modulos/empleo` | RF-TAL-32 |
| Ruta de la lista de distritos: **pública, sin sesión y con caché**, porque la web la pide al registrar el negocio, cuando la persona aún no tiene ninguno abierto. Vive junto a las demás rutas públicas de Talento (`modulos/empleo/servidor/`), aunque el catálogo sea del núcleo, y lo único que guarda en caché es esa lista. Su prueba comprueba la cabecera, como `avisos.test.ts` lo hace con la lista pública de avisos | `modulos/empleo` | RF-TAL-32, RF-TAL-02 |
| Pantalla «Sus locales» (`/negocio/locales`) y su fila en el menú; la pantalla de integrantes (`integrantes.tsx`) y la de la cuenta quitan su lista y enlazan. No es `equipo.tsx`, que es el panel del equipo de Coddvisor | `aplicaciones/talento` | RF-TAL-32 |
| Elegir distrito con `CampoDeTexto` y `ListaParaElegir`, con la búsqueda como función aparte; el texto del primer local; «Complete este dato» se va al escribir. La tarea final exige el código cuando Talento abre (RF-TAL-33) | `aplicaciones/talento` y la base | RF-TAL-32, RF-TAL-02 |
| Editor del aviso: con un local se muestra; con dos o más se elige, sin marcar. Al cambiar el local de un aviso con entrevistas en curso, la pantalla lo deja y dice que esas entrevistas siguen en su local | `aplicaciones/talento` | RF-TAL-32 |
| Lo que lee quien postuló cuando cambió el distrito | `aplicaciones/talento` | RF-TAL-32 |
| Lista de distritos del Perú y nombres conocidos, con fuente y fecha | `paquetes/paises/pe` | RF-TAL-32 |
| Textos, `modulos/identidad.md`, `modulos/empleo.md` y una frase en 05 | Textos y documentos | RF-TAL-32 |
| La maqueta de «Sus locales», el distrito de la lista y el selector del aviso, **antes de las pantallas** | `prototipos/talento-rediseno/` | RF-TAL-32 |

Los contratos publicados no cambian de forma. Los locales son del negocio; la
lista y sus nombres conocidos son datos del país.

## Decisiones

### El distrito a la vista se guarda ya compuesto

- **Se decidió:** `distrito` guarda «Distrito, Provincia», armado al guardar.
- **Se descartó:** unir con el catálogo al leer. Obliga a redefinir varias
  puertas que otras rondas también tocan.
- **Se rompe si:** una provincia cambia de nombre. Lo guardado queda con el
  anterior hasta corregirlo.

### Los vetos viven en la base, del lado de empleo

- **Se decidió:** disparadores en las tablas. Valen para los cambios de la
  aplicación y sus puertas, no para la cuenta dueña de la base: las pruebas de
  la primera entrevista cambian la dirección con ella para comprobar que la
  persona deja de verla, y siguen iguales.
- **Se descartó:** poner las puertas del local en `empleo` (parte la propiedad
  del local) o que `identidad` lea `empleo` (hace un círculo).
- **Se rompe si:** algo cambia un local con la cuenta dueña fuera de una prueba.
  Nadie ejecuta SQL a mano en una base real.

### Dos migraciones del núcleo, y los nombres repetidos se numeran

- **Se decidió:** el catálogo y la regla del distrito van en una migración (T4)
  y el nombre único en otra (T8), porque las migraciones solo se agregan y la
  segunda depende de lo que se encuentre en la base. Si un negocio ya tiene
  locales activos con el mismo nombre, la migración deja el nombre del más
  antiguo y suma « (2)», « (3)» a los demás, y vuelve a contar si el resultado
  se repite. Se prueba sobre un negocio con dos locales del mismo nombre y
  otro con tres, con mayúsculas y espacios distintos. (Cambio del 20-dic-2026:
  antes, el plan decía una sola migración y no decía cómo se corregían.)
- **Se descartó:** que el índice único se aplique solo a lo nuevo (los viejos
  repetidos quedarían, y el índice no se puede crear con ellos) y borrar uno de
  los repetidos (nada se borra).
- **Se rompe si:** el negocio ve un « (2)» que no escribió y no entiende por
  qué. Hoy Talento está cerrado a invitados y se espera que no haya ninguno; el
  negocio lo corrige desde «Sus locales». El ensayo de migraciones corre sobre
  una base vacía, así que esta prueba arma sus repetidos dentro de la prueba.

### Un candado por local, sin esperas cruzadas

- **Se decidió:** corregir y quitar toman el candado del local; proponer y
  publicar lo intentan y, si está tomado, piden intentar de nuevo.
- **Se descartó:** trabar la fila del local. Pide más permisos y dos pedidos
  pueden quedar esperándose.
- **Se rompe si:** otra puerta toma el candado esperando.

### Antes y ahora, en la postulación

- **Se decidió:** dos columnas en la postulación. El «antes» se conserva en
  correcciones seguidas y, si el distrito vuelve al original, no se muestra
  nada. (Nota del 23-dic-2026: R8 guarda en cada versión cuál local, no su
  distrito, y lee el de hoy. Por eso el «antes» lo guarda solo quien
  aceptó ese local, también en un aviso que ya pasó a otro, y es lo que R8
  muestra como aceptado. Está en la T13.)
- **Se descartó:** una tabla de historial.
- **Se rompe si:** el negocio tenía esa postulación abierta al corregir: su
  primer toque responde «cambió» una vez.

### La lista de distritos baja una vez al teléfono

- **Se decidió:** el servidor entrega la lista (unas 1900 filas, cerca de 25 KB
  comprimida, estimado) al abrir el formulario, y se busca en el teléfono.
- **Se descartó:** meterla en el programa de la web (no cabe en su peso) o
  buscar en el servidor en cada tecla (con mala señal se cruzan las respuestas).
- **Se rompe si:** un país trae decenas de miles de lugares. Ahí la búsqueda
  pasa al servidor.

### Una pestaña con la web anterior sigue pudiendo registrar, hasta que Talento abra

- **Se decidió:** mientras Talento está cerrado (RF-TAL-33), se acepta el
  distrito escrito sin código, y queda como los locales de antes. La última
  tarea (T20) exige el código cuando Talento abre: el registro y sumar un local
  lo piden si el país tiene lista, y la base rechaza el distrito escrito.
  (Cambio del 20-dic-2026: antes, ninguna tarea cerraba la tolerancia y el
  texto libre quedaba abierto para siempre.)
- **Se descartó:** exigir el código ya. Quien tenga la página abierta quedaría
  trabado. Y dejar la tolerancia sin fecha: RF-TAL-02 y RF-TAL-32 dicen que el
  distrito «no se escribe», y sin cierre esa regla no se cumpliría nunca.
- **Se rompe si:** Talento abre antes de que T20 esté unida: entra gente con el
  distrito escrito y cada local así queda sin provincia. Por eso T20 va antes
  de la apertura de R21.

### Las llamadas no frenan, ni corregir ni quitar

- **Se decidió:** solo una cita en el local (propuesta o aceptada, que aún no
  pasó) frena corregir la dirección o quitar el local. Una cita por llamada no
  frena nada, porque no ocurre en el local. En un local quitado no se proponen
  citas en el local; por llamada, sí, porque el negocio puede responder a quien
  ya postuló. `uso_del_local` cuenta las citas en el local y no las llamadas.
  (Cambio del 20-dic-2026: antes, quitar decía «una entrevista que aún no
  pasó» sin distinguir.)
- **Se descartó:** que las llamadas frenen quitar. Un aviso vencido puede tener
  una llamada pendiente, y obligar a esperarla deja un local que ya no se usa
  sin poder quitarse.
- **Se rompe si:** alguien entiende que quitar el local cierra la selección.
  Los avisos abiertos ya impiden quitarlo. Por defecto, hasta que la fundadora
  lo confirme.

### Un aviso cambia de local aunque haya citas; la dirección no cambia con una cita

- **Se decidió:** la entrevista recuerda su local (R8, decisión 13) y el aviso
  se puede mover. El único veto es cambiar la dirección de un local mientras
  tenga una cita pendiente en él. (Cambio del 20-dic-2026, por defecto,
  hasta que la fundadora lo confirme: antes, un aviso con una cita pendiente no
  cambiaba de local.)
- **Se descartó:** vetar el cambio de local del aviso con una cita pendiente.
  Ataba corregir un aviso a cada cita, y R8 vuelve normal corregir con
  entrevistas en curso.
- **Se rompe si:** la entrevista no guarda su local (R8 T23 sin hacer): al
  mover el aviso, la persona iría a otra dirección sin que nadie le avise.
  Por eso T11 y T12 esperan a R8 T23.

## Pruebas

Cada prueba nombra su código y se escribe antes que el código que la hace pasar.

| Caso | Prueba |
|---|---|
| RF-TAL-32: dos locales sin marcar; uno solo sin elegir | Navegador |
| RF-TAL-32: sumar desde el aviso conserva lo escrito, también si falla; a un encargado no se le ofrece | Navegador |
| RF-TAL-32: dos distritos con el mismo nombre | Semilla del país y búsqueda |
| RF-TAL-32: sin tildes, parcial, nombre conocido y sin resultados | Búsqueda |
| RF-TAL-32: corregir con aviso publicado; quien postuló lee el cambio | Base y navegador |
| RF-TAL-32: la cita en el local frena la dirección y no el nombre | Base |
| RF-TAL-32: deja de estar revisado | Base |
| RF-TAL-32: la segunda persona no pisa; el mismo pedido repetido | Base y servidor |
| RF-TAL-32: cita propuesta mientras se corrige o quita; dos quitan los dos últimos | Dos a la vez, en PostgreSQL |
| RF-TAL-32: cada impedimento de quitar, y el aviso vencido que no impide | Base y navegador |
| RF-TAL-32: lo cerrado de un local quitado se sigue viendo | Servidor |
| RF-TAL-32: borrador de un local quitado pide elegir; el aviso con cita pendiente cambia de local y la entrevista sigue en el suyo (cambio del 20-dic-2026) | Base y navegador |
| RF-TAL-32: un aviso vencido o pausado en un local quitado no se renueva ni sale de la pausa | Base |
| RF-TAL-32: la llamada no frena corregir ni quitar, y `uso_del_local` no la cuenta | Base y servidor |
| RF-TAL-32: nombres repetidos que ya había (dos, y tres con otras mayúsculas) quedan numerados | Base |
| RF-TAL-32: con Talento abierto y país con lista, el distrito escrito se rechaza; cerrado, se acepta | Base y servidor |
| RF-TAL-32: la lista de distritos se entrega sin sesión y con su cabecera de caché; el resto de lo del local, sin caché | Servidor |
| RF-TAL-32: encargado y vendedor, rechazados; local ajeno, 404 | Servidor |
| RF-TAL-32: nombre repetido, también al reactivar; local anterior a la lista | Base |
| RF-TAL-02: distrito de la lista, código que no existe y «los demás se suman después» | Servidor y navegador |
| RF-TAL-07 y RF-TAL-31: lo público trae el distrito con provincia | Servidor y base |

## Riesgos

- **Peso de la página.** Al programa de Talento le quedan unos 10 KB (dato de
  un armado anterior, por medir). La carga aparte (T1) iba primero, pero su
  motivo cambió: #550 sube el margen de R12 a 100 KiB y R23 saca Zod, y R23 deja
  fuera partir la web. Si T1 se queda en R20, su «Hecho cuando» pasa a una cifra
  (cuántos KiB baja la primera página y el techo baja en la misma solicitud).
  La fundadora decide.
- **Dos a la vez.** Lo cubren la versión, el `op_id`, el candado por local y el
  de integrantes al quitar. Postular justo mientras se corrige puede quedar sin
  el aviso de cambio.
- **Sin señal.** Sin la lista no se elige distrito: la pantalla lo dice y deja
  reintentar, y lo escrito queda mientras no se recargue.
- **Sin ayuda.** Con un solo local no hay que elegir nada. Cada impedimento
  lleva a donde se resuelve.
- **Lista de distritos.** La oficial es del INEI y hay que descargarla, con
  permiso de la persona, y aprobar los nombres conocidos. No se comprobó
  cuántos distritos trae ni su fecha.
- **Otros planes.** «Dar acceso por invitación» crearía sedes sin dirección: la
  lista las mostraría como «Falta la dirección» y no se publicaría en ellas. Eso
  vale solo si llegó su migración «contraer»: hoy `nucleo.establecimiento`
  exige la dirección (`not null`), así que T10 y T16 no tratan sedes sin
  dirección hasta que llegue. R19 lee el distrito ya compuesto. R26 y R8 (T33)
  redefinen `empleo.mi_postulacion` antes que T13; R8 hace que la entrevista recuerde su
  local antes que T11 y T12.

## Qué no cambia

El perfil de quien busca trabajo, el país y la zona horaria del local, el
sistema de gestión, cómo el equipo revisa una dirección, los cobros y los topes.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `pantalla`, `textos` y, si aparece un
componente, `sistema-de-diseno`. `revisor-de-base`, `revisor-de-pantallas` y
`/revision-adversaria`: hay migraciones, permisos y datos personales.
