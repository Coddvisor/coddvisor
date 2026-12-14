# Módulo `terceros`: a quién se le paga y a quién se le vende

Estado: **página antes del código** (12-dic-2026), como pide la skill `modulo`.
Nace mínimo con «Gastos y compras» (`../funciones/2026-12-11-gastos-y-compras/`,
decisión D7 de su plan): solo el nombre del proveedor de un pago. La ficha
completa de clientes y proveedores llega con Productos y con el fiado.

## Qué resuelve

- **El nombre, aparte.** A quién se le pagó es un dato que puede ser de una
  persona (la señora que vende las bolsas). No va dentro del pago, que es un
  libro y no se edita: va aquí, en una fila que se puede olvidar (RNF-PRI-01).
- **Una sola lista.** El proveedor de un gasto, el de una compra con líneas y,
  después, el cliente del fiado son la misma ficha. Así no hay dos listas de
  nombres que unir.
- **Sugerir mientras se escribe.** Al anotar un pago, los nombres ya usados
  del negocio salen como sugerencia.

## De quién depende y quién depende de él

Usa solo a `nucleo`, como dice la tabla de `../bases/05-modulos.md`: el
negocio, el contexto de la transacción y `nucleo.preparar_tabla`.

Lo usan `tesoreria`, `ventas` y `compras`. `terceros` no sabe que existen.

## Las tablas

En el esquema `terceros`, con su migración (T7 del plan).

| Tabla | Clase | Qué guarda |
|---|---|---|
| `tercero` | custodia | El nombre (`[personal]`, con estadísticas en 0 para que el planificador no lo copie), su forma para comparar (sin mayúsculas, tildes ni espacios de más) y `olvidado_en`. El mismo nombre escrito con otras tildes o mayúsculas es el mismo tercero |

Olvidar a una persona es vaciar su nombre y dejar la fila `eliminado` (regla
4 de `../../CLAUDE.md`). Los pagos que la nombraban siguen, con su id.

## La puerta

| Puerta | Qué hace | Quién |
|---|---|---|
| `terceros.anotar_proveedor(nombre)` | Devuelve el id del tercero con ese nombre en el negocio abierto, y lo crea si no existe. Repetirla no crea otro | Solo el rol de puertas de `tesoreria` |
| `terceros.sugerir(empieza)` | Hasta 10 nombres del negocio abierto que empiezan así | Solo el rol de puertas de `tesoreria` |
| `terceros.nombres(ids)` | El nombre de cada id, solo del negocio abierto. Uno olvidado no da nombre | Solo el rol de puertas de `tesoreria` |

Corren a nombre de `coddvisor_puertas_terceros`. La aplicación no las
ejecuta: pasa por las puertas de la tesorería, que revisan el permiso. Tampoco
lee la tabla, ni el rol de los libros: los nombres salen solo por las puertas
(`CUSTODIA_SIN_LECTURA`, 02). El nombre se limpia con rangos escritos, sin
depender del idioma de la base: todo espacio cuenta como uno y lo que no se ve
se quita. Lo olvidado queda `eliminado` y ya no cambia.

## Lo que registra

`registro.ts`: el espacio de textos `terceros`. No tiene permisos propios
todavía.
