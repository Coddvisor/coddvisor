---
name: base-de-datos
description: Diseña tablas, migraciones, índices y políticas de PostgreSQL para Coddvisor con Drizzle, cuidando el aislamiento entre negocios, los libros que solo se anexan y la sincronización con los teléfonos por PowerSync. Se usa al crear o cambiar una tabla, una columna, un índice, una política, un disparador o una migración, o al revisar una consulta que puede crecer. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Base de datos

Las reglas completas están en `arquitectura/bases/02-base-de-datos.md`. Esta
skill dice cómo se cumplen con el stack nuevo: PostgreSQL 17 en Supabase,
Drizzle y PowerSync.

## Antes de crear una tabla

1. **Clase.** raíz, negocio, libro, custodia, catálogo, control o común (02).
   La clase decide el aislamiento y los permisos. Una tabla que solo debe
   cambiar por una puerta que pide un permiso es de custodia, no de negocio:
   con negocio, la aplicación se saltaría el permiso con una sentencia directa
   (BD-05, «Lo que cambia solo por una puerta»).
2. **¿Es de verdad una tabla?** Lo que el negocio puede ampliar es un catálogo.
   Lo propio de un negocio va en `campos_propios`, no en columnas nuevas (skill
   `personalizacion`).
3. **¿Va al teléfono?** Entonces también aplica «Sincronización», abajo.

## Una tabla nueva, en orden

1. En el esquema de su módulo (`pgSchema('ventas')`). El nombre de la tabla es
   único en todo el sistema: en el teléfono llega sin el esquema.
2. `tenant_id uuid not null` e `id uuid not null`, clave `(tenant_id, id)`. El
   `id` es UUIDv7 y lo crea quien origina el dato (servidor o teléfono).
   Supabase no ofrece PostgreSQL 18: nada de `uuidv7()` nativo.
3. Si se sincroniza, además `unique (id)`: PowerSync no lo valida.
4. Claves foráneas compuestas `(tenant_id, x_id) → (tenant_id, id)`, con
   `on delete restrict`, cada una con su índice que empieza por `tenant_id`.
5. Tipos: `timestamptz`, `date`, `text`, `boolean`, `uuid`, `jsonb` y los
   dominios del núcleo para todo número con decimales. Con un importe, el par
   `moneda_codigo text not null` y `moneda_decimales smallint not null`:
   `preparar_tabla` les pone el check de la fracción y la clave hacia
   `nucleo.moneda (codigo, decimales)` (BD-07). `not null` en la columna, no en
   el dominio.
6. Sellos (`creado_en`, `creado_por`, `actualizado_en`, `actualizado_por`,
   `version`) en toda tabla que se edita. Los pone la base.
7. Comentario en la tabla y en cada columna. Datos de una persona: el
   comentario empieza con `[personal]` o `[sensible]`, y la columna lleva
   `set statistics 0`.
8. `nucleo.preparar_tabla('modulo.tabla', 'clase')`: fuerza la seguridad por
   fila, crea la política `aislamiento`, da los permisos y pone los sellos.
9. Libros: `revoke update, delete, truncate`; disparador por fila que falla
   ante `update` o `delete` y otro por sentencia ante `truncate`, los dos con
   `enable always`.
10. Vigencias: `tstzrange` con `exclude using gist (tenant_id with =, x_id with =,
    vigencia with &&)` y `btree_gist`.

La plantilla en SQL y en Drizzle está en `references/tabla-nueva.md`.

## El negocio activo

- Lo abre el portero (02, «El portero»), nunca el programa. Nada de
  `set_config('app.tenant_id', ...)` ni de `set` de sesión: es el agujero que
  el portero cerró el 25-nov-2026.
- `nucleo.tenant_actual()` y `nucleo.actor_actual()` ya existen en
  `paquetes/base`, con su firma final, y devuelven NULL hasta que llegue el
  portero del monorepo: sin negocio activo no se ve ninguna fila. El portero
  les cambia solo el cuerpo, con `-- reemplaza:`.
- En las políticas, siempre `(select nucleo.tenant_actual())`, envuelto en `select`.
- Con el repartidor de Supabase en modo transacción no hay `set` de sesión ni
  sentencias preparadas: `prepare: false` en el controlador.

## Migraciones

- Hoy las migraciones de `paquetes/base` se escriben a mano en SQL, con el
  nombre `AAAAMMDDHHMMSS_descripcion.sql` de BD-15, en la carpeta de su base
  (02, BD-15, regla 6; de quién es cada esquema y cada tabla lo dice
  `paquetes/base/destinos.ts`):
  - `migraciones-comun/` llega a las dos bases: lo común, las funciones de
    las cuentas y las filas de permisos, aunque nombren una acción del ERP;
  - `migraciones-talento-comunidad/` llega solo a la base pública: las tablas
    nuevas de las cuentas, de Talento y de la comunidad;
  - `migraciones-gestion/` llega solo a la base del ERP: medios de cobro, caja,
    ventas, catálogo, inventario, contabilidad y lo demás del ERP;
  - `migraciones/` es lo ya despachado y está cerrada: no recibe nada.

  Si el archivo cae en la carpeta equivocada, `pnpm verificar` lo frena y dice
  a cuál moverlo. `pnpm candado` sella las dos bases, y la fecha va después de
  lo último de `main` en cada base que lo recibe. Después, `pnpm foto` rehace
  las dos fotos del esquema (`paquetes/base/foto/`, la de la base pública, y
  `paquetes/base/foto-gestion/`, la del ERP; BD-15): para saber cómo está hoy
  una tabla o qué hace una función en una base, se lee su foto, no las
  migraciones. (Cambio del 20-dic-2026: antes había una sola carpeta, un solo
  sello y una sola foto.) drizzle-kit entra con la primera tabla de un módulo; entonces
  genera tablas, columnas, índices y claves, y lo que no genera va en una
  migración `--custom`: dominios, `comment on`, `force row level security`,
  disparadores, restricciones de exclusión y la llamada a `preparar_tabla`.
- Un archivo no abre ni cierra su transacción: la abre el aplicador
  (`paquetes/base/aplicar.ts`), una por archivo.
- Solo agregan. Para quitar algo: primero deja de usarse, después se contrae en
  una migración aparte.
- `set lock_timeout = '1s'` y `statement_timeout`, con reintento.
- Un índice sobre una tabla grande que ya existe va en un paso aparte con
  `create index concurrently`, fuera de `drizzle-kit migrate`, que corre dentro
  de una transacción.
- Squawk revisa cada migración. La regla `ban-create-domain-with-constraint`
  choca con los dominios del núcleo: se apaga con su porqué escrito.
- Nadie ejecuta SQL a mano en una base real.
- Toda función, sea puerta o no, lleva `set search_path = pg_catalog, pg_temp`,
  así, sin comillas (BD-14). El vacío buscaba los tipos primero en `pg_temp`, y
  un tipo de la aplicación se metía dentro de las puertas. Igual se nombra con
  su esquema cada tabla, cada función y cada tipo que no sea de PostgreSQL.
- Una puerta (`security definer`), en la misma migración que la crea, pasa por
  `select nucleo.preparar_puerta('esquema.funcion(argumentos)')`, que le da
  como dueño el rol de puertas de su área (`nucleo.rol_de_puertas`, BD-14).
  Ese rol solo tiene los permisos que la puerta usa, dados tabla por tabla en
  la migración: leer, agregar y cambiar, nunca `delete`. De una tabla de
  `control`, que no tiene seguridad por fila, recibe solo las columnas que
  lee. La foto los muestra.
- En una tabla de la persona, una puerta del negocio abre con
  `nucleo.abrir_puerta` y la base le deja ver solo su negocio (`negocio_id`),
  con una política por orden (`puerta_del_negocio_lee`, `_anota` y
  `_cambia`), solo las que usan sus puertas; la puerta sin negocio
  (`nucleo.abrir_puerta_sin_negocio`) la abren solo las de
  `APERTURAS_SIN_NEGOCIO` del verificador (02, la clase `persona`).
- Una migración que rellena o reescribe filas de tablas en uso traba al
  empezar, con `lock table`, todas las tablas que va a tocar, y fija
  `lock_timeout` y `statement_timeout`: si una está ocupada, se deshace y se
  reintenta; si las consigue, nadie queda en un bloqueo mutuo con ella.
- Un disparador que copia un dato del padre lo lee `for share`: si otra
  transacción está vaciando al padre, espera y copia lo que quedó.

## Sincronización

- El rol de PowerSync se salta la seguridad por fila. En el teléfono, el
  aislamiento depende **solo** del filtro del Sync Stream por el negocio del
  token. Ese filtro se prueba como una política.
- Al teléfono llega `id` (texto) y `tenant_id` como columna normal. No hace
  falta concatenar claves.
- `numeric` llega como texto y `jsonb` también: el teléfono los lee con
  `dineroDesdeBase` del núcleo y `json_extract`.
- Una columna nueva en una tabla sincronizada se agrega nula y sin valor por
  defecto; el valor se calcula en el stream con `coalesce`. Un libro no se
  actualiza para llenarla.
- Subir de versión mayor de PostgreSQL obliga a que todos los teléfonos vuelvan
  a sincronizar: se planea como un corte.

## Pruebas

- PGlite corre como superusuario y se salta la seguridad por fila: toda prueba
  de aislamiento hace `set local role` a un rol de la aplicación.
- Usar la misma versión que la base real: PGlite 0.4.x es PostgreSQL 17; la
  0.5.x ya es 18 y acepta lo que Supabase rechaza.
- Las ayudas están en `paquetes/base/pruebas/apoyo.ts`: `baseMigrada()` aplica
  las migraciones de la base pública, y `baseMigrada("gestion")`, las de la del
  ERP, con un rol que, como el `postgres` de Supabase, no es
  superusuario, se salta la seguridad por fila y es el dueño de la base (así
  le quita TEMPORARY a PUBLIC, BD-05). Una prueba que quiera ver una puerta sin
  esa barrera le devuelve el permiso a la aplicación dentro de su transacción,
  como `tipos-temporales.test.ts`; las carreras, en la imagen de
  Supabase, migran con su propio `postgres`. `enTransaccion()` deshace todo al
  terminar; `comoRol()` y `codigoDeError()`.
- Concurrencia y cosas de Supabase: Testcontainers con la imagen
  `supabase/postgres` 17.
- tbls revisa que toda columna tenga comentario, que toda tabla de negocio
  tenga `tenant_id` y que toda clave foránea tenga índice, y dibuja el diagrama.

## Lo que nunca

`enum`, `serial`, `identity`, secuencias, `json`, `money`, coma flotante,
`timestamp` sin zona, `varchar(n)`, `on delete cascade`, `delete` de filas de
un cliente, la extensión `pg_uuidv7`, `supa_audit` (no conoce `tenant_id`) y
`set` de sesión.

## Skill de terceros

`supabase-postgres-best-practices` sirve como lista de revisión, no como
regla. Choca con esta en cinco puntos: claves `identity` o `pg_uuidv7`,
`enum`, `on delete cascade`, borrar particiones y `set` de sesión. Mandan las
reglas de Coddvisor.
