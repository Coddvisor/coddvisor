# R20 Los locales del negocio: el plan

Autor: FA
Fecha: 2026-12-16
Aprobó: FA, 2026-12-16

No hay módulo nuevo y las dependencias entre módulos no cambian. `identidad`
sigue dueña de las puertas del local. `empleo` cuida lo suyo con disparadores,
porque `identidad` no puede leer sus tablas.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| Carga aparte de las pantallas del negocio, sin cambiar conducta | `aplicaciones/talento` | RF-TAL-32 |
| Catálogo `nucleo.division_territorial` (país, código, nombre, nombre a la vista, otros nombres, fuente, fecha, estado) | Migración del núcleo | RF-TAL-32, RF-TAL-02 |
| Si cambia el código de distrito de un local y su país tiene catálogo, el código existe y está activo, y `distrito` queda como «Distrito, Provincia» | La misma migración | RF-TAL-32, RF-TAL-02, RF-TAL-07, RF-TAL-31 |
| Nombre único entre los locales activos, sin mirar mayúsculas ni espacios | La misma migración | RF-TAL-32 |
| Puertas `identidad.mis_locales`, `corregir_local` (con `op_id` y versión) y `cambiar_estado_local` | Migración de identidad | RF-TAL-32 |
| `identidad.locales_con_permiso` incluye los locales quitados, para que sus avisos sigan en la lista | La misma migración | RF-TAL-32 |
| Vetos: aviso en un local quitado; cambio de local de un aviso con cita pendiente; cita en el local quitado; corregir la dirección con cita pendiente; quitar con aviso abierto o entrevista pendiente | Migración de empleo | RF-TAL-32 |
| Al corregir: el distrito nuevo pasa al aviso publicado y a las postulaciones en curso, con el de antes | La misma migración: dos columnas en `empleo.postulacion` | RF-TAL-32, RF-TAL-07 |
| `empleo.uso_del_local`: revisado, avisos abiertos, entrevistas pendientes y postulantes en curso | La misma migración | RF-TAL-32 |
| Rutas para listar, corregir, quitar y reactivar un local; contratos nuevos | `modulos/identidad` | RF-TAL-32 |
| Rutas del uso de un local y de la lista de distritos (con caché) | `modulos/empleo` | RF-TAL-32, RF-TAL-02 |
| Pantalla «Sus locales» (`/negocio/locales`) y su fila en el menú; equipo y cuenta quitan su lista y enlazan | `aplicaciones/talento` | RF-TAL-32 |
| Elegir distrito con `CampoDeTexto` y `ListaParaElegir`, con la búsqueda como función aparte; el texto del primer local; «Complete este dato» se va al escribir | `aplicaciones/talento` | RF-TAL-32, RF-TAL-02 |
| Editor del aviso: con un local se muestra; con dos o más se elige, sin marcar | `aplicaciones/talento` | RF-TAL-32 |
| Lo que lee quien postuló cuando cambió el distrito | `aplicaciones/talento` | RF-TAL-32 |
| Lista de distritos del Perú y nombres conocidos, con fuente y fecha | `paquetes/paises/pe` | RF-TAL-32 |
| Textos, `modulos/identidad.md`, `modulos/empleo.md`, una frase en 05 y la maqueta | Textos y documentos | RF-TAL-32 |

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

### Un candado por local, sin esperas cruzadas

- **Se decidió:** corregir y quitar toman el candado del local; proponer y
  publicar lo intentan y, si está tomado, piden intentar de nuevo.
- **Se descartó:** trabar la fila del local. Pide más permisos y dos pedidos
  pueden quedar esperándose.
- **Se rompe si:** otra puerta toma el candado esperando.

### Antes y ahora, en la postulación

- **Se decidió:** dos columnas en la postulación. El «antes» se conserva en
  correcciones seguidas y, si el distrito vuelve al original, no se muestra
  nada.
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

### Una pestaña con la web anterior sigue pudiendo registrar

- **Se decidió:** en esta ronda se acepta el distrito escrito sin código, y
  queda como los locales de antes.
- **Se descartó:** exigir el código ya. Quien tenga la página abierta quedaría
  trabado.
- **Se rompe si:** hay mucho público con la web anterior. Hoy no hay público.

### Las llamadas siguen en un local quitado

- **Se decidió:** en un local quitado no se proponen citas en el local; por
  llamada, sí, porque el negocio puede responder a quien ya postuló.
- **Se descartó:** vetar toda cita.
- **Se rompe si:** alguien entiende que quitar el local cierra la selección.
  Los avisos abiertos ya impiden quitarlo.

## Pruebas

Cada prueba nombra su código y se escribe antes que el código que la hace pasar.

| Caso | Prueba |
|---|---|
| RF-TAL-32: dos locales sin marcar; uno solo sin elegir | Navegador |
| RF-TAL-32: sumar desde el aviso conserva lo escrito, también si falla; a un encargado no se le ofrece | Navegador |
| RF-TAL-32: dos distritos con el mismo nombre | Semilla del país y búsqueda |
| RF-TAL-32: sin tildes, parcial, nombre conocido y sin resultados | Búsqueda |
| RF-TAL-32: corregir con aviso publicado; quien postuló lee el cambio | Base y navegador |
| RF-TAL-32: la cita en el local frena la dirección y no el nombre; la llamada no frena | Base |
| RF-TAL-32: deja de estar revisado | Base |
| RF-TAL-32: la segunda persona no pisa; el mismo pedido repetido | Base y servidor |
| RF-TAL-32: cita propuesta mientras se corrige o quita; dos quitan los dos últimos | Dos a la vez, en PostgreSQL |
| RF-TAL-32: cada impedimento de quitar, y el aviso vencido que no impide | Base y navegador |
| RF-TAL-32: lo cerrado de un local quitado se sigue viendo | Servidor |
| RF-TAL-32: borrador de un local quitado pide elegir; aviso con cita no cambia de local | Base y navegador |
| RF-TAL-32: encargado y vendedor, rechazados; local ajeno, 404 | Servidor |
| RF-TAL-32: nombre repetido, también al reactivar; local anterior a la lista | Base |
| RF-TAL-02: distrito de la lista, código que no existe y «los demás se suman después» | Servidor y navegador |
| RF-TAL-07 y RF-TAL-31: lo público trae el distrito con provincia | Servidor y base |

## Riesgos

- **Peso de la página.** Al programa de Talento le quedan unos 10 KB (dato de
  un armado anterior, por medir). La carga aparte va primero.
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
- **Otros planes.** «Dar acceso por invitación» crea sedes sin dirección: la
  lista las muestra como «Falta la dirección» y no se publica en ellas. R19 lee
  el distrito ya compuesto.

## Qué no cambia

El perfil de quien busca trabajo, el país y la zona horaria del local, el
sistema de gestión, cómo el equipo revisa una dirección, los cobros y los topes.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `pantalla`, `textos` y, si aparece un
componente, `sistema-de-diseno`. `revisor-de-base`, `revisor-de-pantallas` y
`/revision-adversaria`: hay migraciones, permisos y datos personales.
