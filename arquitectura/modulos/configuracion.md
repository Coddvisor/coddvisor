# Módulo `configuracion`: el plan y los módulos de cada negocio

Estado: **en la base** (12-dic-2026). Todavía no tiene carpeta en `modulos/`:
sus reglas viven en la base. Esta página cuenta lo de los módulos que se
encienden y se apagan (RF-REG-03). Plan:
`../funciones/2026-12-11-medios-de-cobro/`, parte F.

## Qué resuelve

- Qué plan tiene un negocio en una fecha.
- Qué módulos trae cada plan, cuáles nacen encendidos y cuáles tiene encendidos
  cada negocio, desde cuándo.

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
| `configuracion.modulos_del_negocio(fecha)` | Los módulos del negocio, con la versión que pide encenderlos o apagarlos. De aquí sale el menú | Todo integrante |
| `configuracion.sembrar_modulos()` | Le da al negocio los módulos de su plan. Repetirla no cambia nada. La llama el servidor al abrir el negocio, al elegirlo y al aceptar una invitación | Todo integrante |
| `configuracion.anotar_modulo(módulo, encendido, versión)` | Enciende o apaga uno. No revisa el permiso | Solo `identidad.encender_modulo` |
