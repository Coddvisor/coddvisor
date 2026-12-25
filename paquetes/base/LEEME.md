# `paquetes/base/`: el esquema de la base y sus migraciones

El núcleo de la base del monorepo nuevo: lo que comparten todos los módulos.
Las reglas son las de `arquitectura/bases/02-base-de-datos.md`; cómo se
cumplen con este stack, la skill `base-de-datos`. Lo usan los módulos por una
sola puerta: `@coddvisor/base` (`publico.ts`).

## Lo que promete

- **Un importe es exacto en la base.** `nucleo.importe` rechaza lo que no
  cabe y nunca lo redondea: hasta 4 decimales (`ESCALA_DE_LA_BASE` del
  núcleo; `scale(value) <= 4`, también con ceros) y el mismo tope que el
  Dinero. Va sobre `numeric` sin escala fija a propósito: `numeric(20,4)`
  guarda `10.00005` como `10.0001` sin avisar. No se «corrige» a
  `numeric(20,4)`.
- **La base rechaza la fracción que la moneda no tiene** (RNF-INT-03). Toda
  tabla con importes lleva `moneda_codigo` y `moneda_decimales`, y
  `nucleo.preparar_tabla` le pone el check de cada importe y la clave hacia
  `nucleo.moneda (codigo, decimales)`.
- **Los decimales de una moneda en uso no cambian.** Esa clave lo impide.
  Mientras ninguna fila usa la moneda, todavía se puede corregir.
- **Toda tabla pasa por `nucleo.preparar_tabla`**, con su clase. Antes revisa
  que la tabla tenga la forma de su clase: la clave `(tenant_id, id)` en las de
  un negocio (CV030), sus sellos (CV031), ningún `tenant_id` en un catálogo
  (CV029). Después le pone la seguridad por fila forzada, los permisos, los
  sellos, los candados de los libros, la regla del dinero y la columna
  `estado`. El registro de tablas solo se anexa.
- **El verificador no confía en `preparar_tabla`.** Mira en el catálogo el
  resultado real de cada tabla: su política, sus permisos, sus candados y sus
  claves entre negocios.
- **Sin negocio activo no se ve nada.** `nucleo.tenant_actual()`,
  `nucleo.actor_actual()` y `nucleo.cuenta_actual()` leen un contexto firmado
  que solo abre el portero (`portero.abrir_negocio` y `portero.abrir_persona`)
  con la llave del servidor. La base guarda solo el resumen de esa llave. El
  contexto vale en la transacción que lo firmó y con el sistema que firmó el
  portero: escrito a mano con `set_config`, copiado de otra transacción, o con
  el sistema firmado vaciado o cambiado después, devuelve NULL. El portero
  revisa la membresía vigente en cada pedido.
- **Nada de la aplicación se mete en una puerta por el esquema temporal**
  (BD-05 y BD-14). Toda función fija `search_path = pg_catalog, pg_temp`, así
  que un tipo o una tabla en `pg_temp` nunca reemplaza al de PostgreSQL, y la
  aplicación no puede crear nada ahí: la base le quita TEMPORARY a PUBLIC y
  corta las conexiones de la aplicación que ya estaban abiertas. Eso lo hace el
  dueño de la base, que en Supabase es quien migra; si no lo es, la migración
  frena con CV149. Para el SQL que el servidor manda fuera de las funciones,
  el servidor fija el mismo `search_path` en cada transacción.
- **La cuenta y el negocio son del núcleo** (ola 5): `control.cuenta` y sus
  tablas de entrada, que usa Better Auth con su propio rol
  (`coddvisor_autenticacion`, sin delete), y `nucleo.tenant`, `nucleo.empresa`
  y `nucleo.establecimiento`. La membresía, los roles y abrir un negocio son de
  `identidad` (`arquitectura/modulos/identidad.md`).
- **Un negocio tiene un solo dueño principal**, nunca cero ni dos (RF-NEG-04):
  un índice único parcial impide dos y un disparador al final de la
  transacción impide cero.
- **Nada se borra** en un libro (RNF-INT-02), tampoco como dueño de la base.
  En las cuentas, las sesiones, las verificaciones, el negocio y la membresía
  tampoco: `nucleo.prohibir_borrado` les pone un disparador siempre encendido
  (CV033), y eliminar es cambiar el `estado`.
- **Las migraciones solo agregan y van selladas** (RNF-PRO-05). Una ya unida
  a `main` no se edita.

## Cómo se agrega una migración

Hay dos bases: la pública, `coddvisor-talento-comunidad` (las cuentas,
Talento y la comunidad), y la del ERP, `coddvisor-gestion`, que hoy existe
solo en las pruebas. La carpeta del archivo dice a cuál llega (02, BD-15,
regla 6; `bases.ts` y `destinos.ts`):

| Carpeta                          | Llega a    | Qué lleva                                                      |
| -------------------------------- | ---------- | -------------------------------------------------------------- |
| `migraciones/`                   | las dos    | lo ya despachado; está cerrada y no recibe nada                |
| `migraciones-comun/`             | las dos    | lo común, las funciones de las cuentas y las filas de permisos |
| `migraciones-talento-comunidad/` | la pública | las tablas nuevas de las cuentas, de Talento y de la comunidad |
| `migraciones-gestion/`           | la del ERP | todo lo del ERP                                                |

1. Un archivo `AAAAMMDDHHMMSS_descripcion.sql` en la carpeta de su base, con
   una fecha posterior a lo último de cada base que lo recibe: una común,
   después de lo último de las dos; una de una sola base, después de lo
   último de la suya. Sin `begin` ni `commit`: el aplicador corre cada
   archivo en su transacción. Si cae en la carpeta equivocada,
   `pnpm verificar` lo frena y dice a cuál moverlo.
2. Una tabla nueva sigue la plantilla de la skill `base-de-datos` y termina
   con `select nucleo.preparar_tabla('modulo.tabla', 'clase');`. Un importe
   nuevo en una tabla ya preparada termina con
   `select nucleo.poner_moneda('modulo.tabla');`. Un esquema nuevo suma su
   dueño en `destinos.ts` y en la regla 6 de 02, en la misma solicitud.
3. `pnpm candado` en la raíz sella las dos bases: la pública en
   `migraciones.candado.json` y la del ERP en
   `migraciones-gestion.candado.json`. Una común queda en los dos sellos.
   Después, `pnpm foto` rehace las dos fotos del esquema: `foto/` (la
   pública) y `foto-gestion/` (la del ERP).
4. Si todavía no se unió a `main` y hay que corregirla: se corrige, se borra su
   línea de cada sello y se vuelve a sellar. Una ya unida no se toca; la única
   excepción es la de BD-15, anotada en las correcciones de cada base que la
   recibe (`migraciones.correcciones.json` y
   `migraciones-gestion.correcciones.json`).

(Cambio del 20-dic-2026, plan «Cada migración dice para qué base es»: antes
toda migración iba en `migraciones/`, con un solo sello, un solo archivo de
correcciones y una sola foto.)

## Lo que todavía no hace

- Las filas de las monedas. `nucleo.moneda` nace vacía: el núcleo no conoce
  países, y el sol y el dólar llegan con `paquetes/paises/pe`. El nombre de cada
  moneda va al catálogo de textos.
- La clase `persona` (02, «La octava clase»): llega con su primera tabla, el
  perfil de Talento (rebanada R3). Hasta entonces la base acepta siete clases.
- Poner la llave del portero en una base real: `portero.poner_llave` la corre
  quien despliega (HAB-06). Las pruebas la ponen al crear su base.
- Tablas particionadas: una partición no hereda el candado de `truncate` de su
  madre, así que `preparar_tabla` las rechaza (CV032) hasta que la primera
  traiga su camino.
- Los otros dominios (`precio_unitario`, `cantidad`, `tasa`, `tipo_cambio`):
  llegan con su primer uso, con el mismo patrón que el importe.
- drizzle-kit, Squawk y tbls: llegan con la primera tabla de un módulo y con
  PostgreSQL 17 en Docker (RNF-PRO-02).
- Poner la llave del portero y las claves de los roles de entrada en una base
  real: lo hace la preparación de Talento (`aplicaciones/servidor/src/preparar-talento.ts`).

## Cómo se aplican a una base real

`migrar.ts` es el migrador (HAB-06, RNF-PRO-05). Nadie ejecuta SQL a mano en
una base real: las migraciones llegan por él, desde `migraciones-talento.yml`.

- **Qué lleva.** Hoy solo la base pública: las migraciones de
  `migracionesDe("talento-comunidad")` (lo despachado, lo común y lo de
  Talento y la comunidad) con su sello, `leerCandado("talento-comunidad")`.
  La del ERP llega con el paso 11 de
  `arquitectura/propuestas/bases-por-producto.md`.
- **Qué hace.** Comprueba cada archivo contra el sello de su base, lee
  qué anotó `control.migracion_aplicada` y aplica solo lo nuevo, cada archivo en
  su transacción junto con la fila que lo anota. Se detiene ante una huella
  distinta, una migración nueva que va antes de la última aplicada, una
  migración anotada que este repositorio no conoce (es de otra base: la del
  sistema) o una base con tablas de Coddvisor y sin registro.
- **La primera vez** (la base no tiene el registro, que crea una migración)
  aplica en una sola transacción todo lo anterior al registro y el registro
  mismo, y lo anota junto: si algo falla, la base queda vacía como estaba.
  Entre un archivo y otro comprueba lo que las restricciones diferidas dejaron
  pendiente, como lo haría el cierre de su transacción.
  Lo que un archivo fija solo para su transacción (esperas, ruta de búsqueda)
  vuelve a lo de fábrica antes del siguiente. Lo que esa única transacción no
  puede imitar es que `now()` no avanza y que una restricción diferida no puede compartir nombre, en su esquema, con una que no lo es: el ensayo de cada solicitud (la primera
  corrida en la imagen de Supabase) lo hace saltar antes de llegar a la base real.
- **Con quién habla.** Migrar, preparar y programar el reloj comprueban el
  certificado del servidor, contra la raíz de Supabase
  (`aplicaciones/servidor/supabase/prod-ca-2021.crt`, pública, bajada del
  panel: Database, Settings, SSL Configuration), y su nombre. Si no cuadra, se
  detienen antes de mandar el usuario. La conexión guardada no necesita
  `?sslmode=`, y el que traiga no baja la comprobación. Sin cifrar solo va
  contra una base de esta computadora. Si Supabase cambia su raíz, se baja la
  nueva del panel y entra por solicitud. (Cambio del 16-dic-2026: antes
  cifraba sin comprobar.)
- **Dos corridas a la vez** se esperan: cada paso toma un candado de la base y,
  si otra corrida ya aplicó lo mismo, lo dice y sigue. Un candado ajeno que no
  se suelta en 2 s cancela el paso y se reintenta hasta 3 veces, para no dejar
  encoladas las consultas de la caja detrás de una migración. Eso limita la
  espera, no cuánto dura el candado una vez tomado: una migración que trabaja
  mucho sí deja esperando a la caja, y se parte en pasos cortos.
- **«Solo mirar»** dice qué aplicaría y no toca nada.
- **La marca de la base** (`confirmarProyecto`): la conexión tiene que ser del
  proyecto de Talento (usuario `postgres.<referencia>` en el repartidor de
  Supabase, o servidor `db.<referencia>.supabase.co`). Con otra, se niega sin
  tocar la base.
- **La siembra del país** corre al terminar, también cuando no había nada
  nuevo, en una transacción (el país entero o nada), y se puede repetir sin daño.
- **El registro de la corrida es público.** Ningún mensaje lleva la conexión ni
  un dato; de un error de la base solo se dice la primera línea.

Lo corre `aplicaciones/servidor/src/migrar-talento.ts` (la conexión con
postgres.js y la siembra del Perú); aquí vive la lógica, que no habla con una
base: recibe un `Ejecutor`.

## Cómo se prueba

```bash
pnpm --filter @coddvisor/base pruebas
```

Las pruebas corren en PGlite 0.4, que es PostgreSQL 17, el de Supabase.
PGlite es superusuario y se salta la seguridad por fila: toda prueba de
permisos pasa por `comoRol()` (`pruebas/apoyo.ts`).

Las migraciones de verdad se comparan con `origin/main` en
`herramientas/sellos-contra-main.test.ts`, que corre siempre con
`pnpm verificar` y necesita la historia (`git fetch`). Lo hace con
`contra-main.ts`: si `main` avanzó y la rama todavía no lo trae, no es una
falta. (Cambio del 23-dic-2026: antes corría con las pruebas de este paquete.)
