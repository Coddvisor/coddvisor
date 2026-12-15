# Módulo `tesoreria`: los medios de cobro y la plata del negocio

Estado: **en construcción, sus medios de cobro** (12-dic-2026). La función
y sus decisiones están en `../funciones/2026-12-11-medios-de-cobro/` y en
`../requerimientos/RF-CAJ.md`. **Los gastos y las compras**, con su plan
aprobado en `../funciones/2026-12-11-gastos-y-compras/`, son todavía página
antes del código: su parte está en «Gastos y compras», abajo. La caja llega con
su propia función.

## Qué resuelve

- **Con qué se cobra** (RF-CAJ-01). Cada negocio tiene sus medios de cobro, que
  son datos: su nombre, su orden, si está prendido y dónde cae su dinero (la
  caja, una cuenta o un aplicativo).
- **Que lo de antes no cambie.** Cada cobro guarda una foto de su medio: su
  nombre y dónde cayó su dinero ese día.
- **Lo que se paga** (RF-CAJ-08, RF-CAJ-09, RF-CAJ-10). Toda compra y todo
  gasto del negocio, en una sola tabla con su tipo, y lo que se paga cada mes.

## De quién depende y quién depende de él

Usa a `nucleo`, `configuracion`, `identidad`, `terceros` y `contabilidad`, como
dice la tabla de `../bases/05-modulos.md`. Para sus medios de cobro le bastan
`nucleo`, por el dinero exacto y el país del negocio; `configuracion`, por el
plan del negocio; e `identidad`, por los permisos. Los gastos y las compras
suman `identidad` para los nombres de quien anotó, `terceros` para el nombre
del proveedor y `contabilidad` para el asiento de cada pago. `identidad` no usa a `tesoreria`: sería un
círculo. Por eso los medios de un negocio nuevo los siembra el servidor, en la
misma transacción que lo abre.

Lo usan `ventas`, `compras` y `constancia`.

## El dominio

Reglas puras, sin reloj, sin red y sin base: corren igual en el servidor, en la
web y en el teléfono sin conexión. Ninguna nombra un medio.

| Función | Qué decide | Cumple |
|---|---|---|
| `nombreComparable` | Si dos nombres son el mismo, sin contar mayúsculas, tildes (tampoco la de la ñ), espacios ni lo que no se ve | RF-CAJ-01 |
| `revisarNombre` | Si un nombre sirve para un medio nuevo o renombrado | RF-CAJ-01 |
| `revisarApagar`, `revisarMover` y `revisarEliminar` | Qué no se le puede hacer a un medio: al que siempre está, nada de eso; el que ya se usó no se elimina | RF-CAJ-01 |
| `mediosAlCobrar` | Los medios prendidos, en su orden | RF-CAJ-01 |
| `fotoDeCobro` | La copia del medio que guarda un cobro | RF-CAJ-01, RNF-CFG-02 |
| `esperadoEnCaja` | Cuánto de lo cobrado cayó en la caja | RF-CAJ-01 |
| `resumenPorMedio` | Cuánto se cobró con cada medio, con lo que decía su foto | RF-CAJ-01, RNF-CFG-02 |

## Las tablas

En el esquema `tesoreria` (`paquetes/base/migraciones/20261221090000_tesoreria_medios.sql`).
Cómo está hoy cada una, en `paquetes/base/foto/tesoreria.sql`.

| Tabla | Clase | Qué guarda |
|---|---|---|
| `medio_de_fabrica` | catálogo | Con qué medios nace un negocio, por país, por plan y desde una fecha. Cambiar un plan es agregar una fila: rige la última de cada nombre, y una inactiva lo quita. Cada plan trae exactamente un medio que da vuelto y cae en la caja (CV124) |
| `medio_de_cobro` | custodia | Los medios de cada negocio. Prendido es `activo`, apagado es `inactivo`, y `eliminado` es uno que nunca se usó. |
| `uso_de_medio` | libro | Qué medios ya se usaron. Va aparte para que dos ventas que estrenan el mismo medio a la vez no se esperen: cada una anota su fila. Solo se anota al estrenarlo; no cuenta los cobros |
| `version_de_medios` | custodia | Una fila por negocio: su versión sube en cada cambio |
| `cambio_de_medios` | libro | Cómo quedó cada medio después de cada cambio, y desde cuándo rige |
| `operacion` | custodia | Cada operación hecha, por su `op_id` |

Las tablas mismas impiden lo que no puede pasar, aunque una puerta se equivoque:
dos medios con el mismo nombre o en el mismo lugar, apagar o mover el que siempre
está, eliminar uno usado y revivir uno eliminado.

El nombre comparable está en dos lugares, `nombreComparable` y
`tesoreria.nombre_comparable`. Una prueba les da la misma lista y cada carácter
que la base conoce (`modulos/tesoreria/pruebas/nombre-en-la-base.test.ts`).

## La puerta

`publico.ts` ofrece el dominio. La base ofrece estas puertas, con el negocio
abierto por el portero. La fila de cada una dice qué rechaza; los códigos están
en la cabecera de la migración.

| Puerta | Qué hace | Quién | Rechaza |
|---|---|---|---|
| `tesoreria.sembrar_medios()` | Le da al negocio los medios de fábrica de su país y de su plan. Repetirla no cambia nada. La llama el servidor en la transacción que abre el negocio, lo elige o acepta una invitación | Todo integrante | CV090, CV055, CV125 |
| `tesoreria.medios()` | Los medios no eliminados, en su orden, con la versión de los medios del negocio | Todo integrante | CV090 |
| `tesoreria.medio(id)` | Lo mismo de uno solo, también apagado. Uno eliminado no da ninguna fila | Todo integrante | CV090 |
| `tesoreria.marcar_medio_usado(id)` | La llama quien cobra o paga, en su misma transacción: anota que el medio ya se usó y entrega el nombre y el destino que esa operación guarda como copia. Acepta uno apagado. Nunca espera a otra venta ni al dueño que cambia los medios, salvo que lo esté eliminando | Solo las puertas que cobran o pagan: la aplicación no la ejecuta. Cada una le da el permiso a su rol | CV090, CV055, CV043 |
| `tesoreria.agregar_medio(op_id, versión, nombre, destino)` | Un medio nuevo, prendido y al final. Devuelve su id y la versión | Dueño | Las de todas, CV120, CV121, 22023 |
| `tesoreria.renombrar_medio(op_id, versión, id, nombre)` | Cambia su nombre | Dueño | Las de todas, CV043, CV120, CV121 |
| `tesoreria.prender_medio(op_id, versión, id)` y `tesoreria.apagar_medio(op_id, versión, id)` | Lo prende o lo apaga, sin que pierda su lugar | Dueño | Las de todas, CV043; apagar, CV122 |
| `tesoreria.mover_medio(op_id, versión, id, destino)` | Cambia dónde cae su dinero | Dueño | Las de todas, CV043, CV122, 22023 |
| `tesoreria.eliminar_medio(op_id, versión, id)` | Elimina uno que nunca se usó: la fila queda, suelta su nombre y no vuelve | Dueño | Las de todas, CV043, CV122, CV123 |
| `tesoreria.ordenar_medios(op_id, versión, ids)` | Ordena cómo salen al cobrar. La lista trae todos los no eliminados, también los apagados | Dueño | Las de todas, 22023 |

Cada puerta del dueño devuelve la versión que quedó y revisa en este orden: el
permiso `tesoreria.medios_de_cobro` (CV090, CV044), si la operación ya se hizo
(responde lo mismo; con otros datos, CV051), la versión (CV057; sin medios
sembrados, CV125), y al final la regla. El permiso se vuelve a revisar cuando
ya tiene su turno, por si se lo quitaron mientras esperaba a otro cambio. Esas son «las de
todas», junto con CV055 y, sin `op_id`, 22004. Dejar un medio como ya está no
sube la versión.

El plan del negocio lo pide a `configuracion.plan_vigente`: no lee sus tablas.

## Las rutas

En `modulos/tesoreria/servidor/rutas.ts`, con sus contratos en `contratos/`.
Todas usan el negocio activo de la sesión. Cada cambio manda su `opId`, la
`version` y el `negocioId` que vio el dueño, y responde la versión que quedó. Si
en otra pestaña eligió otro negocio, responde 409 y no cambia nada.

| Ruta | Qué hace |
|---|---|
| `GET /api/tesoreria/medios` | Los medios y su versión. Todo integrante |
| `POST /api/tesoreria/medios` | Agregar, con `nombre` y `destino` |
| `POST /api/tesoreria/medios/{id}/nombre` y `/destino` | Renombrar y mover |
| `POST /api/tesoreria/medios/{id}/prender`, `/apagar` y `/eliminar` | Lo que dicen |
| `POST /api/tesoreria/medios/orden` | Ordenar, con todos los ids |

La app del servidor las monta solo en la entrada del sistema de gestión
(`gestion` en `aplicaciones/servidor/src/app.ts`). Con ella, abrir, elegir o
aceptar entrar a un negocio le siembra sus módulos y sus medios en la misma
transacción (`src/gestion.ts`). Talento no las monta ni siembra nada. La entrada
nueva enciende `gestion` al montarse.

## Antes de publicar

- **Sembrar el Perú otra vez.** Los medios de fábrica están en las semillas del
  país (`sembrarPeru`, en `paises/pe`). En una base real es un paso aparte, que
  corre un administrador (`../talento/propuestas/talento-ensayo-de-salida.md`).
  Sin él, `sembrar_medios` responde CV125 y no se puede abrir, elegir ni aceptar entrar a un negocio en el
  sistema de gestión.
- **Pendiente para ventas.** Un cobro hecho sin red con un medio que el dueño
  eliminó antes de que llegara recibe CV043. Qué se hace con esa venta lo
  decide el plan de ventas.

## Gastos y compras

Lo que suma la función `../funciones/2026-12-11-gastos-y-compras/`. Es página
antes del código: cada parte entra con su tarea.

### Las tablas

| Tabla | Clase | Qué guarda |
|---|---|---|
| `operacion` | custodia | La que ya existe, con su huella: el op_id, el sha256 de lo que no es personal y lo que respondió |
| `nota` | custodia | La nota de un pago, lo especificado en «Otros» y el motivo de una anulación. Puede traer un nombre: por eso va aparte del libro |
| `categoria_de_fabrica` | catálogo | Las categorías de cada país (y de cada rubro, cuando el rubro llegue), por tipo, orden y vigencia |
| `categoria_de_pago` | custodia | Las del negocio: las de fábrica que ya usó y las que añadió la dueña. El nombre no se repite por tipo, sin contar mayúsculas, tildes ni espacios |
| `pago` | libro | Tipo (gasto o compra), sede, fecha del pago, importe y moneda, categoría, medio, y el nombre y el destino del medio congelados. Sin columnas `[personal]` |
| `anulacion_de_pago` | libro | Una por pago, con su fecha, su nota y quién anuló. Si tiene anulación, el pago está anulado |
| `gasto_que_se_repite` | custodia | Lo que se paga cada mes |
| `version_de_gasto_que_se_repite` | libro | Desde qué mes rige, el día (1 a 31), el importe, la categoría y el medio |
| `mes_de_gasto_que_se_repite` | libro | Cada mes decidido: pagado (con su pago) o no pagado |

### La puerta

| Puerta | Qué hace | Quién |
|---|---|---|
| `registrar_pago` | El pago, su tercero, su nota y su asiento, juntos o nada, con su op_id | `anotar_gasto` o `anotar_compra`, según el tipo |
| `anular_pago` | La anulación y el asiento inverso | `anular_pago` |
| `pagos`, `pagado_en`, `pago(id)` | La lista por cursor, las cifras y la ficha, con el alcance de quien lee | `ver_pagos`, o solo lo suyo con `anotar_gasto` |
| `opciones_para_pagar` | Las categorías y los medios para el formulario | `anotar_gasto` |
| `anadir_categoria` | Una categoría propia del negocio | `anadir_categoria` |
| `recordatorios`, `confirmar_mes`, `descartar_mes`, `cambiar_repetido`, `quitar_repetido` | Lo que se paga cada mes | `manejar_repetidos` |

Llama, dentro de su misma transacción, a `contabilidad.contabilizar` y
`contabilidad.revertir`, a `terceros.anotar_proveedor`, `terceros.sugerir` y
`terceros.nombres`, a una puerta nueva de identidad con los nombres de los
integrantes del negocio, y a `marcar_medio_usado` para congelar el medio.

### Los permisos

`anotar_gasto` (dueño; encargado y vendedor, en su local), `anotar_compra`
(dueño, encargado), `anular_pago` (dueño, encargado), `ver_pagos` (dueño;
encargado, en su local; contador), `manejar_repetidos` (dueño, encargado) y
`anadir_categoria` (dueño). Son filas de identidad, como sus demás permisos.

## Lo que registra

`registro.ts`: el espacio de textos `tesoreria` y el permiso
`tesoreria.medios_de_cobro`, que de fábrica tiene solo el dueño.
