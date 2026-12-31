# Módulo `configuracion`: el plan y los módulos de cada negocio

Estado: **en la base** (12-dic-2026). Todavía no tiene carpeta en `modulos/`:
sus reglas viven en la base. Esta página cuenta lo de los módulos que se
encienden y se apagan (RF-REG-03). Plan:
`../funciones/2026-12-11-medios-de-cobro/`, parte F. También cuenta el
catálogo del menú, que es **página antes del código** (22-dic-2026). Plan:
`../funciones/2026-12-11-la-web-arranca/`.

## Qué resuelve

- Qué plan tiene un negocio en una fecha.
- Qué módulos trae cada plan, cuáles nacen encendidos y cuáles tiene encendidos
  cada negocio, desde cuándo.
- Qué filas tiene el menú de la web, desde cuándo, y qué módulo y qué permisos
  pide cada una (vea «El catálogo del menú»).

Usa solo a `nucleo`. No conoce a `identidad`: por eso el permiso de encender un
módulo se revisa allá (`identidad.md`, «Encender y apagar módulos»).

## Las tablas de los módulos

En `paquetes/base/migraciones/20261221080000_modulos_del_negocio.sql`. Cómo
están hoy, en `paquetes/base/foto/configuracion.sql`.

| Tabla | Clase | Qué guarda |
|---|---|---|
| `modulo` | catálogo | Los módulos que existen, y si se pueden apagar |
| `modulo_de_fabrica` | catálogo | Los módulos que trae cada plan, desde una fecha, y si nacen encendidos |
| `modulo_del_negocio` | custodia | Los tramos de cada módulo de un negocio: encendido o apagado, desde y hasta cuándo |

## Qué módulos tiene un negocio

1. **Los de su plan.** Un plan sin módulos propios trae los del plan de
   fábrica. Si tiene alguno propio, lo que no nombra no lo trae.
2. **Los que su plan traía cuando lo tomó.** Cambiar un plan no les quita nada
   a los negocios de antes. Lo que el plan suma después les sale apagado, y el
   dueño lo enciende si quiere.
3. **Al pasar a otro plan**, solo los del plan nuevo. Lo anotado queda
   guardado, por si vuelve.

Lo que el plan nunca trajo no sale (RF-PLA-02). Un negocio sin sembrar ve sus
módulos como nacerán; si el dueño cambia uno antes, la base siembra primero los
demás.

**Cambiar lo que trae un plan** es agregar una fila con su fecha, nunca editar
la que hay. Para quitar un módulo se agrega una fila inactiva: rige para los
negocios que se abren después.

## Las puertas

| Puerta | Qué hace | Quién |
|---|---|---|
| `configuracion.plan_vigente(fecha)` | El plan del negocio abierto, desde cuándo, y cuál es el de fábrica. Otro módulo lo pide aquí, sin leer las tablas | Todo integrante y las puertas de tesorería |
| `configuracion.plan_de_fabrica()` | El plan que se tiene sin pedir ninguno, al que se vuelve solo (RF-TAL-62) | Todo integrante |
| `configuracion.planes_del_negocio(derechos)` | Los planes activos y el del negocio abierto, con cuánto trae cada uno de los derechos pedidos y hasta cuándo vale el suyo (RF-TAL-62). No revisa el permiso: lo hace la ruta | Todo integrante |
| `configuracion.modulos_del_negocio(fecha)` | Los módulos del negocio, con la versión que pide encenderlos o apagarlos. De aquí sale el menú | Todo integrante |
| `configuracion.sembrar_modulos()` | Le da al negocio los módulos de su plan. Repetirla no cambia nada. La llama el servidor al abrir el negocio, al elegirlo y al aceptar una invitación | Todo integrante |
| `configuracion.anotar_modulo(módulo, encendido, versión)` | Enciende o apaga uno. No revisa el permiso | Solo `identidad.encender_modulo` |
| `configuracion.filas_del_menu(pantallas)` | Las filas del menú vigentes, de un módulo encendido o sin módulo, de entre las pantallas pedidas. No mira permisos. Llega con «La web arranca» | `identidad.menu_de_la_persona` |

## El catálogo del menú

(RNF-CFG-01, RF-REG-03, RF-PLA-01, EX-22. Plan:
`../funciones/2026-12-11-la-web-arranca/`, D1, D2, D5 y D8. Llega con su
solicitud S1: hasta entonces, esta sección es lo que se va a construir.)

Qué filas tiene el menú de la web es un dato, no una lista en el código. Lo
cambia Coddvisor con una migración, igual para todos los negocios. Cada negocio
ve las suyas según sus módulos encendidos y los permisos de cada persona.

**La tabla `configuracion.fila_del_menu`**, de clase catálogo: sin negocio y
solo se agrega, como `modulo_de_fabrica`. Vive solo en la base del ERP, igual que su
función: su foto va en `paquetes/base/foto-gestion/configuracion.sql`.

| Columna | Qué guarda |
|---|---|
| `codigo` | El código de la fila, que es el de su pantalla: una fila, una pantalla (EX-22) |
| `vigente_desde` | Desde cuándo rige. La clave es `(codigo, vigente_desde)` |
| `modulo_codigo` | El módulo que la apaga. Vacío: la fila no depende de un módulo y siempre está |
| `permisos` | Los permisos que la muestran: con **alguno de** basta. Vacío, `'{}'`, solo para una fila que de verdad ve todo integrante, escrito a propósito y justificado en el comentario de la fila |
| `clave_de_texto` | La clave de su nombre en el catálogo de textos, que un negocio puede cambiar con Términos |
| `icono_codigo` | El ícono, que la web entiende con `iconoDelMenu` |
| `orden` | El lugar de la fila, mayor que cero |
| `es_del_pie` | Si va al pie, abajo y separada |
| `esta_en_la_barra` | Si sale en la barra de abajo cuando hay más de cuatro filas |

**Cambiar una fila es agregar otra** con una fecha posterior. Quitarla es
agregar una inactiva. Un disparador rechaza todo `update` y todo `delete`.

**Un `codigo` no se renombra nunca**, una vez unido a `main`. Está en la base,
en la web publicada y en las pestañas abiertas, que no cambian a la vez. Para
cambiarlo se agrega otro y se inactiva el viejo (D5). Es lo más caro de
deshacer del menú.

**Quién siembra cada fila.** La migración que trae su pantalla, en la misma
solicitud, y el `registro.ts` del módulo donde vive la pantalla la nombra en
`menu: [...]`. Las filas sin módulo, como Inicio y Ajustes, las nombra el de
`identidad`. Una prueba compara las filas de la base con las de los registros.
Sembrar una fila de fábrica en este catálogo no cuenta como usar a
`configuracion` (`../bases/05-modulos.md`, regla 2).

**Que cada permiso exista** en `identidad.permiso` y que algún rol lo tenga no
lo dice una clave foránea (`configuracion` no conoce a `identidad`): lo
comprueba una prueba.

**La función `configuracion.filas_del_menu(pantallas)`** lee el catálogo para
el negocio abierto, sin `security definer`:

1. Sin negocio abierto, CV090, antes de consultar nada.
2. Una lista nula o vacía, cero filas.
3. Por cada `codigo`, la última fila vigente; si es inactiva, la fila no sale.
4. Solo las de la lista pedida, y de un módulo encendido para el negocio o sin
   módulo (`modulos_del_negocio`).
5. Ordenadas por pie, orden y código.

No mira permisos. Tampoco lee ni nombra el régimen o el plan: lo que el plan
trae ya lo dicen los módulos encendidos (RF-PLA-01). Los permisos los mira
`identidad.menu_de_la_persona`, la puerta que usa la web
(`identidad.md`, «El menú de la persona»).
