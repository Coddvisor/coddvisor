# Módulo `tesoreria`: los medios de cobro y la plata del negocio

Estado: **en construcción, solo sus medios de cobro** (12-dic-2026). La función
y sus decisiones están en `../funciones/2026-12-11-medios-de-cobro/` y en
`../requerimientos/RF-CAJ.md`. Los gastos, las compras y la caja llegan con sus
propias funciones y suman aquí lo suyo.

## Qué resuelve

- **Con qué se cobra** (RF-CAJ-01). Cada negocio tiene sus medios de cobro, que
  son datos: su nombre, su orden, si está prendido y dónde cae su dinero (la
  caja, una cuenta o un aplicativo).
- **Que lo de antes no cambie.** Cada cobro guarda una foto de su medio: su
  nombre y dónde cayó su dinero ese día.

## De quién depende y quién depende de él

Usa a `nucleo`, `identidad`, `terceros` y `contabilidad`, como dice la tabla de
`../bases/05-modulos.md`. Para sus medios de cobro le bastan `nucleo`, por el
dinero exacto, e `identidad`, por los permisos; `terceros` y `contabilidad`
llegan con los gastos y las compras. `identidad` no usa a `tesoreria`: sería un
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

Todavía no hay. Llegan con T5, en el esquema `tesoreria`: `medio_de_fabrica`,
`medio_de_cobro`, `version_de_medios`, `cambio_de_medios` y `operacion`.

## La puerta

Hoy, `publico.ts` ofrece el dominio. Con T7 llega la lectura para los demás
módulos: los medios no eliminados de un negocio, en su orden, y cualquiera de
ellos por su id, también uno apagado. Cada uno con su id, su nombre, su destino,
su orden y si está prendido.

## Lo que registra

`registro.ts`: el espacio de textos `tesoreria`. Los permisos llegan con T5.
