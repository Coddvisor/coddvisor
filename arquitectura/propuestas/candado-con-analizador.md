# Propuesta: que el candado de migraciones lea con el analizador de PostgreSQL

Estado: **sin decidir** (17-dic-2026). No agrega nada al producto: es la
medición, un prototipo que corre aparte y la recomendación.

## En corto

- El candado impide que una actualización de la base borre datos sin que se
  diga (BD-15). Para eso tiene que leer cada migración, y hoy la lee con reglas
  propias. Cada vuelta de revisión encontró una escritura que entendía mal.
- PostgreSQL tiene un lector propio, el que usa el servidor, y se puede usar
  fuera de él (`libpg-query`). Lee como PostgreSQL las tildes, las comillas,
  los escapes, los comentarios y los textos partidos: esa clase de hueco se
  acaba entera.
- **Se recomienda usar los dos a la vez**: hay falta si cualquiera la da. No
  se pierde ninguna regla de hoy y se suma la lectura exacta.
- Se paga: una dependencia que mantiene una sola persona, con dos fallos que ya
  encontramos, atada a la versión 17 de PostgreSQL.

## Qué se comparó

| Opción | Gana | Paga |
|---|---|---|
| **A. Quedarse** con el lector propio | Nada que instalar. 993 líneas que ya conocemos. | Los huecos del lector se descubren de a uno, y cada uno es código nuevo. |
| **B. El analizador solo** | Lee exactamente como PostgreSQL 17. El prototipo tiene 523 líneas frente a 993. | Depende de sus fallos (dos, abajo). Hay que rehacer los bloques de proveedor. |
| **B2. Los dos a la vez** (recomendada) | Lo de A y lo de B: ninguna regla se pierde. | Dos lectores que mantener, y los falsos positivos de los dos. |
| **C. Ejecutar la migración** en PGlite y comparar antes y después | Ve el efecto, se escriba como se escriba, también el SQL armado en el momento. | Un `delete` o un `update` no deja rastro en una tabla vacía: haría falta sembrar datos en cada tabla y mantenerlos. Lo que depende de una condición puede no correr. |

La opción C no se midió. Sirve como segunda pared para lo que cambia la forma de
la base (quitar, renombrar, cambiar de tipo, vaciar), no para los datos.

## Lo que se midió

Con `@libpg-query/parser` 17.8.0 (MIT, publicado en julio de 2026, 1,7 MB, solo
para desarrollo, sin scripts al instalar), sobre el código de la solicitud #523
(commit `26c56820`), con las 155 pruebas de `candado*`,
`guardias-de-proveedor`, `esquemas-de-proveedor`, `pgmq-sql` y `sin-proveedor`:

| Lector | En verde | Se comportan distinto |
|---|---|---|
| Hoy | 154 y 1 fallo esperado | ninguna |
| Analizador solo | 148 | 7 |
| Los dos a la vez | 152 y 1 fallo esperado | 2 |

Las 62 migraciones de hoy no reciben ninguna falta con el analizador. Tarda lo
mismo que el lector de hoy: entre 220 y 315 ms las dos formas, cinco corridas
cada una, en la Mac cargada.

Las 7 del analizador solo:

- **5 piden la regla «el cuerpo de una función no va entre comillas simples».**
  El analizador lee esos cuerpos y ve el borrado que haya dentro, así que la
  regla sobra. Un cuerpo inofensivo deja de dar falta.
- **1 es un falso positivo de hoy que queda resuelto** (V3-6a): un
  `format($q$…$q$, …)` con SQL fijo ya no se niega.
- **1 es más estricta:** el analizador lee un texto entre `$$` del bloque de
  pgmq que hoy no se lee, y señala su `DELETE` cuando ese bloque se revisa sin
  el perdón de pgmq.

Las 2 de los dos a la vez no dejan pasar nada: en una, la misma falta sale dos
veces; la otra es la última de la lista de arriba.

También acepta, sin falta, tres escrituras legítimas que hoy se niegan:
`on commit drop` dentro de un bloque, el `format($q$…$q$)` de arriba y una
función con cuerpo `'select 1'`.

## Lo que se encontró en el analizador

1. **No puede leer `variable.campo := valor`** cuando la variable es de un tipo
   compuesto o `%rowtype`: responde un JSON roto. Dos cuerpos de las 440
   funciones de hoy lo tienen (`empleo.proponer_entrevista`, ya unidas). Con los
   dos lectores no hay que frenar por eso: ese cuerpo lo sigue leyendo el de
   hoy, y el analizador solo avisa. Así falta hacerlo.
2. **Su partidor en fichas (`scanSync`) se rompe con un texto largo** (un
   comentario de 30 000 caracteres, el cuerpo de una función) y con un carácter
   de control. El prototipo no lo usa sobre archivos enteros: las marcas
   `-- contraer:` y `-- reemplaza:` las sigue leyendo el lector de hoy. Con el
   analizador solo, eso habría que resolverlo.

Los dos se deben avisar a quien lo mantiene antes de depender de él.

## Cuerpos PL/pgSQL y `EXECUTE`

- El analizador devuelve cada sentencia de un cuerpo PL/pgSQL, y cada una se
  analiza como SQL. Un cuerpo en SQL, o `begin atomic`, ya viene en el árbol.
- De un `EXECUTE` ve la expresión entera: un texto fijo (también `E'…'`, `$$…$$`
  o partido en dos líneas) se analiza; `pg_catalog.format` con plantilla fija se
  analiza con `%I` y `%L` cambiados por una marca; lo demás sigue siendo
  «armado en el momento».
- **Una plantilla con `%s` que mete un trozo de sentencia no se puede analizar.**
  Solo vale donde ya se confía (lo unido y `nucleo.preparar_tabla`), y ahí el
  prototipo la deja pasar sin mirarla. El lector de hoy sí busca en ella las
  palabras peligrosas. Es otra razón para usar los dos.
- Ningún lector ve lo que hace una función que la migración solo llama.

## La decisión

**DECIDÍ recomendar:** los dos lectores a la vez.

**DESCARTÉ** cambiar de lector de una vez, porque el analizador tiene dos fallos
abiertos y no lee las plantillas con `%s`: se ganarían unas protecciones y se
perderían otras.

**SE ROMPE SI** Supabase sube a PostgreSQL 18 y una migración usa sintaxis nueva
antes de cambiar la versión del analizador (se niega, porque no la puede leer);
o si el paquete se abandona. En los dos casos se quita y queda el lector de hoy.

## Si se aprueba

1. Avisar los dos fallos a `constructive-io/libpg-query-node`.
2. Agregar `@libpg-query/parser` 17.8.0 a `paquetes/base` (solo desarrollo) con
   su línea en el catálogo, y anotarlo en el stack.
3. Pasar el prototipo a `paquetes/base` como segundo lector, con plan y con sus
   pruebas primero; los cuerpos que no pueda leer avisan y no frenan.
4. Volver a mirar en un tiempo si el lector propio se puede achicar.

## Cómo repetir la medición

Con la solicitud #523 en la rama:

```bash
cd arquitectura/propuestas/candado-con-analizador && npm install --ignore-scripts --no-package-lock
```

```bash
cd paquetes/base && LECTOR=los-dos pnpm exec vitest run --config ../../arquitectura/propuestas/candado-con-analizador/vitest.config.mjs candado guardias-de-proveedor esquemas-de-proveedor pgmq-sql sin-proveedor
```

Sin `LECTOR=los-dos`, mide el analizador solo. El prototipo es para medir: no
está revisado para reemplazar a nada.
