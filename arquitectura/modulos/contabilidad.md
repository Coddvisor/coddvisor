# Módulo `contabilidad`: el asiento de cada hecho

Estado: **página antes del código** (12-dic-2026), como pide la skill `modulo`.
Nace con «Gastos y compras» (`../funciones/2026-12-11-gastos-y-compras/`,
decisión D3 de su plan) y cumple RF-CON-01 en lo básico: cada pago deja su
asiento, aunque la dueña no lo vea. La contabilidad completa (libros
oficiales, cierres, estados financieros) llega después.

## Qué resuelve

- **Un hecho, un asiento.** Cada pago que registra la tesorería deja un asiento
  con sus líneas, en la misma transacción: si el asiento falla, no queda el
  pago (RNF-INT-01).
- **Que cuadre.** La base no confirma un asiento cuyo debe y haber no son
  iguales al céntimo.
- **Nada se edita.** Anular un pago deja un asiento inverso enlazado al
  primero. Un asiento se revierte una sola vez.
- **Las reglas son datos.** Qué cuentas mueve cada hecho sale de un catálogo
  por país, con fecha de vigencia. Una regla nueva no cambia lo ya asentado.

## De quién depende y quién depende de él

| Usa a | Para qué |
|---|---|
| `nucleo` | El negocio, el país de su empresa, el dinero exacto (`nucleo.importe`, `nucleo.moneda`) y el contexto de la transacción |
| `configuracion` | Nada todavía. La fila de `../bases/05-modulos.md` lo permite para cuando las cuentas dependan del régimen o del plan |

No llama a ningún módulo de negocio: cada uno le entrega el hecho, y la
contabilidad decide el asiento con sus reglas. Hoy la usa `tesoreria`. Después
la usarán `ventas`, `compras` e `inventario`, como dice la tabla de 05.

## Las tablas

En el esquema `contabilidad`, con la migración de la contabilidad básica (T4 del
plan).

| Tabla | Clase | Qué guarda |
|---|---|---|
| `cuenta` | catálogo | Las cuentas mínimas de cada país, con su vigencia. Las del Perú las siembra `paquetes/paises/pe/`, con la constancia del contador asesor (RNF-CFG-02) |
| `cuenta_por_clave` | catálogo | Qué cuenta corresponde a cada clave (el concepto, como compra o gasto, y el destino del medio: caja, cuenta o aplicativo), por país y vigencia |
| `regla_de_asiento` | catálogo | Qué líneas lleva cada tipo de hecho (un pago, su anulación), por país y vigencia, escritas con claves y no con cuentas |
| `asiento` | libro | Un asiento por hecho: el negocio, el tipo y el id del hecho, su fecha, su moneda y, si es un reverso, a qué asiento revierte (`revierte_a_id`, único) |
| `linea_de_asiento` | libro | Las líneas de cada asiento: la cuenta, el debe o el haber (solo uno mayor que cero) y la categoría del hecho |

Ningún libro guarda un dato de una persona (RNF-PRI-01): el asiento nombra el
hecho por su id, y lo personal vive en `terceros` y en la nota de la tesorería.

Un disparador diferido revisa, al confirmar la transacción, que cada asiento
cuadre (CV150). Así una línea suelta no puede quedar, aunque una puerta se
equivoque. Otro revisa que la cuenta de cada línea rija en el país del negocio
el día del asiento (CV152): la clase libro deja anotar al rol de los libros, y
así tampoco él asienta una cuenta inventada o dada de baja.

## La puerta

| Puerta | Qué hace | Quién |
|---|---|---|
| `contabilidad.contabilizar(tipo, hecho_id, fecha, moneda, importe, partes, categoria_id)` | Busca la regla vigente del país del negocio a esa fecha, arma las líneas con la cuenta de cada clave (`partes`: `{"concepto": "gasto", "destino": "caja"}`) y guarda el asiento. Repetirla con el mismo hecho, la misma moneda y el mismo importe devuelve el mismo asiento; con otros, CV154. Sin regla del país, CV151; una clave sin una cuenta que rija, CV152; una moneda que no existe, CV155. Nada queda | Solo el rol de puertas de `tesoreria`. La aplicación no la ejecuta |
| `contabilidad.revertir(asiento_id, tipo, hecho_id, fecha)` | Guarda el asiento inverso, enlazado al primero, con la fecha de la anulación (no antes que el asiento: CV156). Repetirla devuelve el mismo reverso. Un asiento de otro negocio o que no existe, CV153 | Solo el rol de puertas de `tesoreria` |

Las dos corren dentro de la transacción de quien las llama, y a su nombre
(`coddvisor_puertas_contabilidad`). `nucleo.rol_de_puertas` conoce este
esquema desde la misma migración.

## Lo que registra

`registro.ts`: el espacio de textos `contabilidad`. No tiene permisos propios:
nadie la llama desde una pantalla.

## Pendiente

- La fecha del asiento inverso (la de la anulación) la confirma el contador
  asesor, junto con las cuentas mínimas.
- Ventas necesitará base imponible e IGV: llega con una versión nueva de
  `contabilizar`, no forzando esta.
