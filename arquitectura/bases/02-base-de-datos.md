# Reglas de la base de datos

Dieciocho reglas. Cada una tiene un código, un porqué y una revisión automática
que impide unir a `main` un cambio que la incumpla. La revisión vive en
`sistema/base-de-datos/verificador/` y se corre con `npm run verificar`.

En el monorepo nuevo, el núcleo de la base vive en `paquetes/base` (desde el
6-dic-2026). Su verificador (`paquetes/base/verificador.ts`) recorre el catálogo
de PostgreSQL y hoy revisa BD-01, BD-05, BD-07 y BD-13; crece con cada regla que
una tabla nueva pueda romper. Sus migraciones van selladas por
`paquetes/base/candado.ts` (BD-15), con un sello por base, y cada sello se
compara además con el suyo de `main`.

Estas reglas son las más caras de cambiar del proyecto, porque se copian en
cada fila de cada cliente. Por eso se fijan antes de la primera tabla de negocio.

## Las siete clases de tabla

Toda tabla declara qué clase es. De la clase salen su aislamiento y sus permisos.

| Clase      | Qué guarda                                         | La aplicación puede | Ejemplo                   |
|------------|----------------------------------------------------|---------------------|---------------------------|
| `raiz`     | El cliente mismo                                   | Leer                | `nucleo.tenant`           |
| `negocio`  | Datos de un cliente que se editan                  | Leer, crear, editar | Las tablas del ERP que la aplicación edita. Hoy no hay ninguna: las dos de esta clase, `nucleo.empresa` y `nucleo.establecimiento`, la aplicación solo las lee (BD-05, «Lo que cambia solo por una puerta») |
| `libro`    | Datos de un cliente que solo se anexan             | Leer                | movimientos de stock, de caja, asientos |
| `custodia` | Datos de un cliente que solo cambia una puerta     | Leer                | `identidad.membresia`, `identidad.asignacion` |
| `catalogo` | Datos iguales para todos los clientes              | Leer                | `nucleo.moneda`, `nucleo.parametro_legal` |
| `control`  | Lo que vive fuera de las celdas (enrutador, identidad) | Nada            | `portero.llave`, `control.cuenta` |
| `comun`    | Datos de todos, que no son de ningún negocio       | Leer                | `comunidad.perfil`        |

Una tabla de `custodia` se aísla y se sella igual que una de `negocio`, pero la
aplicación no la puede escribir: si pudiera, un error en el servicio
reactivaría una membresía suspendida o le daría a alguien el rol de dueño. La
escribe una sola puerta de su módulo, que se da con nombre en la lista de
puertas.

Una tabla `comun` es de todos: guarda lo de la comunidad, que se ve sin entrar
a ningún negocio. No lleva `tenant_id` ni seguridad por fila, porque no hay
negocio que aislar. La aplicación solo la lee; la escriben las puertas firmadas
de su módulo (`comunidad`), igual que las de identidad, así un error del
servicio no puede publicar a nombre de otra persona. Lleva los sellos y el
candado de identidad de una tabla de negocio, sobre su `id`. Sus tablas van en
una lista cerrada, como las del plano de control (BD-16), y cuando haya varias
celdas no se reparte: vive junto al plano de control, como las cuentas. Ninguna
de las otras seis servía: las de un cliente esconden sus filas fuera de su
negocio, un catálogo solo lo cambia una migración y la aplicación no lee el
plano de control. (Clase nueva del 27-nov-2026, etapa 1 de la comunidad,
`../propuestas/comunidad-etapa-1.md`.)

**La octava clase, `persona`, en el monorepo nuevo.** Guarda lo que es de una
persona y no de un negocio: su perfil y sus postulaciones en Coddvisor
Talento. No lleva `tenant_id`: lleva la cuenta, y su seguridad por fila está
activa y forzada por la cuenta de la transacción (`nucleo.cuenta_actual()`, que
fija el portero con `portero.abrir_persona`). Lleva `cuenta_id`, `creado_en`,
`actualizado_en` y `version`, que pone la base; no lleva `creado_por` ni
`actualizado_por` (excepción a BD-09): quien la crea es la persona de
`cuenta_id`, y al olvidarla su cuenta no debe quedar en otra columna. Su id no
cambia y su cuenta solo se vacía. La aplicación solo la lee; la escriben las
puertas definer de su módulo. Así la base, y no el programa, impide que una
persona lea lo de otra. Un negocio no la lee por su clase: lee solo por una
puerta definer de su módulo, que anota cada lectura (`empleo.leer_postulaciones`).

Cada tabla de la persona tiene sus políticas, cada una para quien la usa:

- `aislamiento`, para todos: lo propio (`cuenta_id = nucleo.cuenta_actual()`),
  solo si no hay ninguna puerta escrita en la transacción
  (`not nucleo.hay_puerta()`). Con una puerta escrita, abierta o no, nadie ve
  lo suyo por esta política: quien usa una puerta del negocio actúa como el
  negocio, no como persona.
- Las de la puerta del negocio, solo para el rol de las puertas de su
  esquema, en las seis tablas que leen los negocios (`postulacion`,
  `mensaje`, `entrevista`, `postulacion_evento`, `celular_visto` y
  `bloqueo`): las filas de su negocio
  (`negocio_id = nucleo.negocio_de_la_puerta()`). Una política por orden, y
  solo las órdenes que usan sus puertas: `puerta_del_negocio_lee` en las
  seis, `puerta_del_negocio_anota` donde una puerta del negocio inserta y
  `puerta_del_negocio_cambia` donde actualiza. Un bloqueo solo se lee, y una
  postulación nunca se crea por esta puerta. Una orden nueva para una puerta
  nueva es otra migración. Las abre «la puerta» firmada del negocio
  (`nucleo.abrir_puerta`), que vale solo en su transacción y mientras siga
  firmado el contexto con que se abrió. Sin negocio firmado no abre (CV098).
- `puerta_sin_negocio`, solo para ese rol: las filas de todas las personas,
  mientras está abierta la puerta sin negocio
  (`nucleo.abrir_puerta_sin_negocio`). La abren solo once puertas, las de
  la lista `APERTURAS_SIN_NEGOCIO` del verificador: retirar una postulación,
  olvidar a una persona (la puerta, que reconoce su pedido repetido, y el núcleo
  que vacía lo suyo), volver a olvidar después de restaurar una copia y la que
  comprueba si quedó algo, anonimizar lo vencido, borrar el
  perfil de la dueña de un negocio pasada su fecha, el trabajo que revisa el RUC, el
  que mide cómo responde cada negocio (R58, RF-TAL-65: solo guarda sumas),
  las cifras del equipo de Coddvisor y la que reconoce un pedido ya hecho por
  su `op_id`. El trabajo del RUC busca los negocios
  con alguien en Me interesa y devuelve solo ids de negocios (R8,
  RF-TAL-23). Las cifras solo suman las postulaciones de todos los negocios y
  nunca devuelven una fila, un nombre ni un id (R13, RF-TAL-24). La del
  `op_id` (`empleo.operacion_de_persona_hecha`) mira si es de un pedido que ya
  se olvidó, cuya fila quedó sin cuenta, y solo sabe si está o no (RF-TAL-16).
  Volver a olvidar mira si a cada persona de la lista de afuera todavía le queda
  algo y qué postulación o entrevista es cada huella, y solo devuelve cuántas
  fueron; la que comprueba, cuántas faltan (R21, RF-TAL-16).
  La que borra el perfil de la dueña toca solo perfiles y sus guardados, y
  devuelve cuántos (R53, RF-TAL-60).
  (Cambio del 30-dic-2026: antes eran nueve.)
  (Cambio del 22-dic-2026: antes eran cuatro; faltaba la del RUC. Cambio del
  23-dic-2026: antes eran cinco; se suman la del `op_id` y la puerta de
  olvidar. Cambio del 28-dic-2026: antes eran siete; se suman volver a olvidar y
  su comprobación.)

Una puerta de la persona empieza sin nada escrito en la puerta (CV099): con
una puerta abierta y no cerrada, olvidar o retirar no vería lo de la persona y
lo daría por hecho a medias.

Cada fila de esas seis tablas guarda el negocio dueño del aviso
(`negocio_id`). Lo pone la base al insertar, desde el padre; una clave lo ata
al dueño del aviso y no cambia. Una fila que cuelga de una postulación tiene
la cuenta de su postulación o ninguna, la copia la base aunque la postulación
se esté vaciando, y no cambia de postulación. Un bloqueo hecho desde una
postulación dice el negocio y la cuenta de esa postulación, y un paso de la
línea de tiempo nombra una entrevista de su misma postulación. La aplicación
no ejecuta las funciones que leen la puerta, solo `nucleo.hay_puerta`, y cada
puerta sigue filtrando
por su negocio o su cuenta en cada consulta: la política es la segunda
barrera, no la primera. El verificador revisa la forma exacta de cada
política, con su orden, y la lista de las aperturas sin negocio, también en
las funciones escritas con `begin atomic`. No es un libro, porque se vacía al olvidar
a la persona. Entra con R3 de Talento (`20261209090000_clase_persona.sql`,
7-dic-2026), que cambia el check de `nucleo.tabla_registrada` y
`nucleo.preparar_tabla` con `-- reemplaza:`, con su prueba
(`clase-persona.test.ts`). Las políticas de la puerta y el negocio en la fila entran
con R11 (`20261216090000_puerta_del_negocio.sql`, 9-dic-2026), con sus pruebas
(`puerta-del-negocio.test.ts`). (Cambio del 6-dic-2026, plan de Talento:
`../modulos/empleo.md`. Antes: siete clases, y lo de una persona fuera de los
negocios era de clase `control`, que la aplicación no lee, o `comun`, que lee
todo el mundo. Cambio del 9-dic-2026, R11 de Talento:
`../talento/rondas/r11-la-puerta-del-negocio/`. Antes, una sola política
servía para la persona y para toda puerta, y la puerta no llevaba el
negocio.)

Nadie borra. Toda fila, de toda clase, dice su `estado` (BD-18):

| Estado      | Qué quiere decir                                   | En el sistema | En los reportes |
|-------------|----------------------------------------------------|---------------|-----------------|
| `activo`    | Se usa                                             | Se muestra    | Cuenta          |
| `inactivo`  | Se desactivó, pero no se eliminó                   | Se muestra    | No cuenta       |
| `eliminado` | Se eliminó                                         | No se muestra | No cuenta       |

Eliminar es cambiar el estado: la fila queda, para explicar de dónde sale cada
número. Lo que deja de usarse se archiva (`archivado_en`, y queda `inactivo`) o
se anula con un movimiento inverso. Un libro también lleva su estado, y es
siempre `activo`: sus filas no cambian. La columna se llama `estado` en todas
las tablas y significa lo mismo en todas; el ciclo de vida de algo (una
membresía pendiente, activa o de baja; una cuenta cerrada; un documento
emitido o anulado) va en otra columna, `situacion`. (Cambio del 2-dic-2026,
decisión de la fundadora en la revisión de las reglas.)

## Cómo se crea una tabla

1. Se crea en el esquema de su módulo, con sus columnas y sus comentarios.
2. Se llama una vez a `nucleo.preparar_tabla('modulo.tabla', 'clase')`.

Esa función activa y fuerza la seguridad por fila, crea la política de
aislamiento, da los permisos mínimos, pone los sellos y candados y le agrega
la columna `estado` con su regla (`nucleo.poner_estado`). El verificador no
confía en ella: mira el resultado real.

En el monorepo nuevo, una tabla con importes lleva además
`moneda_decimales smallint not null` junto a `moneda_codigo`, y
`preparar_tabla` le pone la regla del dinero (`nucleo.poner_moneda`, BD-07). La
plantilla de abajo es la de `sistema/`.

Plantilla de una tabla de negocio:

```sql
create table ventas.cotizacion (
  tenant_id uuid not null references nucleo.tenant (id),
  id uuid not null,
  empresa_id uuid not null,
  -- columnas propias
  total nucleo.importe not null,
  moneda_codigo text not null references nucleo.moneda (codigo),
  fecha_emision date not null,
  -- sellos: los llena la base
  creado_en timestamptz not null,
  creado_por uuid,
  actualizado_en timestamptz not null,
  actualizado_por uuid,
  version integer not null,
  -- estado (activo, inactivo, eliminado): lo agrega nucleo.preparar_tabla
  primary key (tenant_id, id),
  constraint cotizacion_empresa_fk
    foreign key (tenant_id, empresa_id) references nucleo.empresa (tenant_id, id)
);
create index cotizacion_empresa on ventas.cotizacion (tenant_id, empresa_id);
comment on table ventas.cotizacion is '...';
-- un comentario por columna
select nucleo.preparar_tabla('ventas.cotizacion', 'negocio');
```

## El portero

El cliente activo de una transacción no lo fija el programa: lo abre el
**portero**, un rol aparte, y solo con la firma del servicio. Lo guarda en una
tabla temporal de la conexión que el programa no puede leer, escribir ni
reemplazar, y que se vacía sola al terminar la transacción.

- El servicio entra a la base con `coddvisor_entrada`. Hereda los permisos de
  `coddvisor_app`, no puede cambiarse a ningún otro rol y no es dueño de nada.
  Nunca entra con el rol que aplica las migraciones.
- En Talento el servidor entra con tres roles, cada uno con una sola cosa que
  tomar: `coddvisor_entrada_servidor` toma `coddvisor_app`,
  `coddvisor_entrada_autenticacion` toma `coddvisor_autenticacion` y
  `coddvisor_entrada_trabajos` toma `coddvisor_trabajos`. Son tres y no uno
  porque cada función de Supabase (el servidor, el inicio de sesión y los
  trabajos) lleva su propio secreto: una se puede rotar o cerrar sin tocar a
  las otras, y ninguna puede tomar lo de otra. Los crea el flujo «Preparar la
  base de Talento» (`preparar-talento.yml`) con la misma forma que
  `coddvisor_entrada`: con inicio de sesión, sin superusuario, sin saltarse la
  seguridad por fila, sin ser dueño de nada y sin permisos propios; si uno ya
  existe con algo de más, el flujo se detiene antes de cambiar ninguna clave.
  (Cambio del 15-dic-2026.)
- Los flujos de GitHub que entran a la base de Talento tienen roles aparte, con
  la misma forma: `coddvisor_entrada_padron` toma `coddvisor_padron` (la carga
  del padrón) y `coddvisor_entrada_vigia` toma `coddvisor_trabajos` (su vigía).
  Su clave no la genera el programa: un administrador guarda la dirección como
  secreto del entorno de GitHub y «Preparar la base de Talento» se la pone al
  rol, porque una clave generada no la podría copiar nadie. Así se rota sin
  tocar ninguna función publicada. (Cambio del 17-dic-2026.)
- Para trabajar en un negocio se llama a una de las formas del portero (abajo).
  Una transacción trabaja en un solo negocio.
- En el monorepo nuevo, `nucleo.tenant_actual()` y `nucleo.actor_actual()`
  existen con su firma final y devuelven NULL hasta que llegue su portero: sin
  negocio activo no se ve ninguna fila. El portero les cambia solo el cuerpo,
  con `-- reemplaza:`. Nunca se usa `set_config('app.tenant_id', ...)`.
- Las políticas y los sellos leen de `nucleo.tenant_actual()`,
  `nucleo.actor_actual()` y `nucleo.dispositivo_actual()`. Un módulo nunca recibe
  el cliente como dato. `actor_actual()` es la membresía que actúa: la persona,
  el vendedor de la caja o la membresía automática; vacío con una caja sola.
- Desde el tramo 2b de la identidad, el portero comprueba la firma, abre el
  negocio y **recién ahí comprueba la membresía**, porque antes la seguridad por
  fila no se la deja ver. Si algo no cuadra, lanza un error que deshace la
  apertura. Para eso lee la membresía, la asignación, los roles y sus permisos
  (su lista cerrada, BD-05).

| Forma | Función | Propósito firmado | Campos firmados | Qué comprueba después de abrir |
|---|---|---|---|---|
| Persona | `portero.abrir_persona` | `abrir_persona` | negocio, cuenta, membresía, nivel del pase (`aal1` o `aal2`) | Que la membresía sea de esa cuenta y de ese negocio, esté activa, ya valga, no haya vencido y tenga al menos un rol vigente (si no, CV025), y que el nivel sea `aal2` si algún rol vigente pide dos pasos o si la cuenta tiene su app de códigos anotada (`control.cuenta.segundo_paso_anotado_en`, que lee por `identidad.cuenta_tiene_segundo_paso`), sea cual sea su rol (CV023). Una cuenta que esta base no tiene cuenta como cuenta con app: pide `aal2` (falla cerrado). Una membresía del soporte entra siempre con `aal2` y en solo lectura, salvo que un rol vigente suyo dé `identidad.soporte_puede_escribir`. Guarda el nivel en el contexto, para lo grave |
| Caja sola | `portero.abrir` | `abrir_caja` | negocio, caja | Nada más que la firma, igual que antes |
| Caja con vendedor | `portero.abrir_caja_con_vendedor` | `abrir_caja_vendedor` | negocio, caja, membresía del vendedor | Que la membresía exista en el negocio y sea de una persona, aunque esté de baja. Que estuviera activa a la hora de la venta lo comprueba el servicio. Una membresía con un rol de soporte, vigente o archivado, no abre: el soporte no vende en una caja (CV020) |
| Trabajo automático | `portero.abrir_trabajo` | `abrir_trabajo` | negocio, membresía | Que sea la membresía automática, activa y vigente. Solo con una llave de uso `trabajos` |

- **El dueño entra a trabajar con un paso; una cuenta con app, nunca.** Desde
  el 28-nov-2026 (decisión del fundador, opción A, fase 1; decisión 8 ter de
  `../propuestas/identidad-y-membresia.md`) el rol de dueño no pide los dos
  pasos para entrar (`identidad.rol.requiere_dos_pasos` en falso). Los piden el
  contador y el soporte, y toda cuenta que ya tiene su app anotada, tenga el
  rol que tenga: la anota `identidad.anotar_segundo_paso` cada vez que Supabase
  le dice al servicio que la cuenta tiene un factor confirmado, y nadie la
  quita. El nivel del pase queda en el contexto del portero, y solo las puertas
  de identidad lo leen (`portero.nivel_del_pase`). Si el negocio se abrió de
  otra forma (la caja, un trabajo, una puerta que abre mientras escribe), el
  nivel no está y cuenta como `aal1`: lo grave falla cerrado.
- **La persona ya no entra por `portero.abrir`.** Su propósito se versionó
  (`abrir` pasó a `abrir_persona`, con la cuenta y el nivel), y `portero.abrir`
  con una persona falla (CV016). Así la caja sola sigue byte por byte igual.
- **Cada llave dice para qué programa es** (`portero.llave.uso`): `servicio`
  (el que atiende personas y cajas) o `trabajos` (el de los trabajos de fondo).
  Una firma de un uso no vale para las formas del otro. Las puertas de
  identidad solo aceptan las del servicio, salvo el registro de entradas: las
  entradas `automatico` las firma el programa de los trabajos con su llave, y
  las demás el servicio con la suya. Hay a lo más dos llaves activas de cada uso.
- **Quien fue soporte sigue siendo soporte.** Es del soporte toda membresía que
  tiene o tuvo un rol con `es_de_soporte`, vigente o archivado. Si contaran solo
  los vigentes, el dueño podría archivarle el rol de soporte con
  `identidad.archivar_asignacion`, dejarle otro, y la membresía, todavía activa,
  entraría con `aal1` y con escritura. El registro de entradas usa la misma
  regla: la entrada de esa membresía es `soporte`. Si esa persona trabaja después
  en el negocio, entra con otra membresía.
- **Sin un rol vigente, la persona no entra.** Una membresía activa cuyos roles
  están todos archivados (o que nunca tuvo uno) no abre la forma persona
  (CV025, `sin_rol_vigente`): no tiene nada que hacer en el negocio, y así el
  portero no decide nada a partir de roles que ya no valen.
- **El soporte en solo lectura no recupera la escritura.** Si se abre dentro de
  un punto de guardado y ese punto se confirma, Postgres devuelve la escritura a
  la transacción. Por eso el contexto guarda la marca de solo lectura y
  `portero.contexto()` se niega a dar el negocio si la transacción ya no lo es
  (CV018).
- **Un solo negocio por transacción, aunque se borre la tabla del contexto.**
  La aplicación puede borrar la tabla temporal del portero con `DISCARD TEMP`.
  Por eso `portero.poner` traba también la tabla `portero.marca` (de control,
  sin filas) en modo `access share` hasta el final de la transacción. Ese
  candado no se suelta con `DISCARD` ni con `pg_advisory_unlock`. Si falta la
  tabla del contexto y el candado está, alguien la borró en esta transacción y
  no se abre nada más (CV014). Sin la tabla, el negocio activo queda vacío y la
  seguridad por fila no deja ver ni escribir. No es un candado consultivo: esos
  los toma cualquier rol, y la aplicación podía tomar el de otra conexión y
  dejarla sin abrir ningún negocio. Sobre `portero.marca` nadie más que el
  portero tiene permisos, y el portero solo `SELECT`, lo justo para el modo
  más suave, que no choca con el de otra conexión.
- **Un solo negocio por transacción no limpia la conexión.** La regla cubre el
  contexto del portero, no el resto del estado de la sesión. Un cursor
  `WITH HOLD`, un ajuste de sesión (`set`, `set_config(..., false)`) o una
  sentencia preparada sobreviven al fin de la transacción, y pueden llevar
  datos de un negocio a la transacción siguiente, que quizá es de otro negocio,
  en la misma conexión. Por eso:
  - el servicio limpia la sesión al final de cada pedido, **dentro de su
    transacción**: `close all`, `reset all`, `deallocate all`, `unlisten *`,
    `pg_advisory_unlock_all()` y `discard sequences`, las partes de
    `DISCARD ALL` que se pueden dar ahí. Detrás del repartidor de Supabase en
    modo transacción (Supavisor, puerto 6543) la sesión de Postgres no es de la
    conexión del servicio: apenas termina la transacción, el repartidor se la
    presta a otra, quizá de otra copia del servicio. `DISCARD ALL` no puede ir
    dentro de una transacción, y fuera de ella cae en cualquier sesión. Si el
    pedido falló, primero se vuelve a un punto de guardado del comienzo, se
    limpia y recién se deshace, porque una sentencia preparada o un candado
    consultivo no se deshacen con la transacción. Cuando la conexión es una
    sesión solo suya (directa o en modo sesión), además ejecuta `DISCARD ALL`
    al devolverla. Una conexión nueva por pedido no reemplaza esto: detrás del
    modo transacción, cerrar la conexión no limpia la sesión del servidor. Por
    lo mismo, si la limpieza falla, el pedido no se confirma y la conexión se
    retira, pero eso protege solo al servicio: la sesión del servidor que usaba
    puede volver al repartidor con lo que no se limpió. Qué hace Supavisor en
    ese caso está entre lo que falta probar (`sistema/supabase/LEEME.md`);
  - el servicio manda las firmas como parámetros de la consulta, nunca dentro
    del texto: otra conexión con el mismo rol ve el texto de cada consulta en
    `pg_stat_activity`, pero no sus parámetros. Y cada orden va sola, por el
    protocolo extendido: dos órdenes en un mismo texto se rechazan. Por cada
    conexión sale una orden a la vez, sin encadenarlas, como pide la
    documentación de Supabase para el modo transacción.

  La base no lo puede exigir: es parte del contrato del servicio. Lo cumplen
  `aplicaciones/servicio/base/conexion.ts` y su repartidor de Postgres
  (`base/postgres.ts`), el único archivo que importa el controlador (SV-02).
  (Cambio del 26-nov-2026, la función con base: antes decía solo `DISCARD ALL`
  al devolver la conexión.)

## Las puertas de identidad

La membresía, la asignación, la cuenta y el índice de accesos no los escribe la
aplicación ni el portero: los escribe `coddvisor_identidad`, un rol que no
inicia sesión, no hereda, no se salta la seguridad por fila y solo es dueño de
sus funciones. Toca solo las tablas de su lista cerrada (`permisosPorTabla` en
la configuración del verificador): crear el negocio, crear y leer cuentas,
escribir membresías, asignaciones y el índice, copiar el nombre y la celda de
cada negocio a `control.negocio` y, al abrir un negocio, crear y leer su primera
empresa y su primer local y leer el país y sus regímenes. Ninguna otra tabla de
negocio, y nunca edita la empresa ni el local. (La empresa y el local entran el
26-nov-2026, con abrir un negocio: fundar y escribir la empresa en dos pedidos
dejaría un negocio sin empresa que su dueño, sin los dos pasos todavía, no
puede abrir para completar. Desde el 28-nov-2026 el dueño sin app sí lo abre
con un paso, pero fundar y abrir siguen juntos: un negocio no nace sin su
empresa.)

La aplicación llega a esas tablas solo por sus puertas, en el esquema
`identidad`. Cada una:

- exige una firma del servicio con la llave del portero, con un propósito
  propio y sobre los datos que recibe. La verifica el portero
  (`portero.exigir_firma_de_identidad`), que es el único que lee la llave. Un
  SQL colado en la aplicación puede llamar a una puerta, pero sin la llave no
  la puede firmar;
- si trabaja dentro de un negocio, exige el negocio abierto por el portero, y
  la firma lleva también ese negocio y la membresía que actúa;
- comprueba el permiso de quien actúa (`nucleo.actor_actual()`, su membresía)
  en `identidad.permiso_de_rol`, en el lugar donde vale el rol. Nunca pregunta
  por el nombre de un rol. Desde el 28-nov-2026 lo pregunta por una sola
  entrada, `identidad.exigir_permiso`, que además pide los dos pasos si el
  permiso es grave (ver «Lo grave», abajo);
- copia la situación de la membresía al índice (`control.acceso`) en la misma
  transacción. Hoy hay una sola celda; con varias, esa copia pasa a ser un
  trabajo que se puede repetir sin duplicar.

**La copia de los roles en el índice es solo para mostrar.** Desde el
26-nov-2026 (decisión del fundador), `control.acceso.rol_codigos` guarda los
códigos de los roles vigentes de cada membresía, sin repetir y ordenados, para
que «¿A qué negocio entra?» diga con qué rol entra la persona sin abrir cada
negocio. La escriben `copiar_al_indice` y, a través de ella, las puertas que dan
o archivan una asignación y las que cambian la situación de una membresía, en la
misma transacción. `copiar_al_indice` pone en fila a quienes copian la misma
membresía antes de leer sus asignaciones, para que dos cambios a la vez no
dejen una copia vieja. Esa copia **nunca decide nada y puede ir atrasada**: qué deja
entrar y qué deja hacer lo deciden adentro `portero.abrir_persona` e
`identidad.asignacion`, que no la leen. Ninguna puerta ni el portero pueden
tomarla en cuenta para dar o negar algo; una prueba cambia la copia a mano y
comprueba que el portero sigue igual. La pantalla pone el nombre de cada rol
desde el catálogo de textos, nunca el código. Se descartó leer los roles
adentro de cada negocio: costaría una consulta por negocio, y la lista de un
contador con 40 negocios tiene que salir rápido en funciones con poco tiempo.

| Puerta | Qué hace | Propósito firmado | Pide negocio abierto y permiso |
|---|---|---|---|
| `registrar_cuenta` | Crea la cuenta de quien ya probó su correo. Con el mismo id del proveedor devuelve la misma | `identidad_registrar_cuenta` | No |
| `leer_cuenta` | La cuenta del id del proveedor (el `sub` del pase), su situación y desde cuándo valen sus pases. Sin correo ni nombre. Sin fila si no existe | `identidad_leer_cuenta` | No |
| `leer_acceso` | La membresía viva de una cuenta en un negocio y su situación. Nunca listas ni correos | `identidad_leer_acceso` | No |
| `listar_negocios` | Los negocios de una cuenta que no están de baja, con su membresía, su situación, su nombre (de `control.negocio`) y la copia de sus roles (`rol_codigos`, solo para mostrar), ordenados por negocio y por cursor. El tamaño de la página va de 1 a un tope con nombre dentro de la puerta (50); fuera de eso falla (CV217). Nunca correos ni una lista sin límite. Una cuenta sin membresías recibe una lista vacía. Lista lo mismo que deja entrar `leer_acceso`: quién entra lo dice solo `control.acceso`, y la puerta que archive un negocio dará de baja sus accesos en la misma transacción | `identidad_listar_negocios`, sobre la cuenta, el cursor (vacío en la primera página) y el tamaño | No |
| `fundar_negocio` | El negocio, su dueño activo en todo el negocio, su membresía automática, el índice y su fila en `control.negocio`, juntos. Se puede repetir | `identidad_fundar` | No: lo abre mientras escribe y lo cierra |
| `abrir_negocio` | Lo mismo que fundar y, en la misma transacción, la primera empresa (con o sin número tributario, con su régimen o sin régimen elegido, en la moneda del país), el primer local (con su localidad y la zona horaria del país) y el rubro elegido por esa empresa, que anexa `configuracion.anotar_rubro`. Se puede repetir con los mismos datos; si el negocio ya existe, solo acepta su propia repetición (el dueño firmado con el rol del fundador, su membresía automática y la empresa firmada ya creada), y con otra cuenta, otro miembro, otra empresa u otros datos falla (CV209). Una cuenta abre a lo más 5 negocios en 24 horas, un tope con nombre dentro de la puerta (CV220, que el servicio responde 429); la repetición no cuenta. El tope de altas de cuentas queda para el proveedor real. La forma del número la revisa antes el paquete del país | `identidad_abrir_negocio`, sobre todos los datos | No: lo abre mientras escribe y lo cierra |
| `detallar_rubro` | Lo que la persona escribió en «¿A qué se dedica?» al elegir un rubro que lo permite («Otro»), sobre la elección del rubro que hizo esa misma membresía al abrir el negocio; lo anexa `configuracion.anotar_detalle_del_rubro`. El servicio la llama en la misma transacción, después de `abrir_negocio`, siempre que el rubro elegido lo permite: con el texto, o sin él (null) si no escribió nada, y entonces no anexa nada. Si el rubro no lo permite falla (CV222), y si la elección no es de ese negocio o no la hizo esa membresía, también (CV223). Se puede repetir con los mismos datos; falla (CV209) con el mismo id y otro texto u otra elección, con otro id para la misma elección, sin texto si la elección ya tiene uno, y con un texto nuevo para una elección que no se hizo en esta transacción (`rubro_elegido.creado_en = now()`): repetir la operación nunca le agrega ni le quita el texto a un negocio. El largo (de 2 a 60 caracteres) y los espacios alrededor (los que quita `trim()` de JavaScript, con los de Unicode) los revisa la tabla. Nace el 28-nov-2026, con la decisión del fundador de los trece rubros | `identidad_detallar_rubro`, sobre el negocio, la membresía, el detalle, la elección y el texto (sin texto, nada, como los textos opcionales de `abrir_negocio`) | No: lo abre mientras anexa y lo cierra. Si ya hay un negocio abierto, no anexa (CV014) |
| `invitar` | Una membresía pendiente para una cuenta ya registrada, con un rol que puede dar el dueño | `identidad_invitar` | Sí, `identidad.invitar`, que es grave: con el negocio abierto con `aal2` (CV224 si no) |
| `aceptar_invitacion` | La cuenta invitada activa su propia membresía | `identidad_aceptar` | No: lo abre mientras escribe y lo cierra |
| `cambiar_estado` | Suspender, reactivar o dar de baja. La firma lleva la versión de la membresía | `identidad_cambiar_estado` | Sí, `identidad.administrar` en todo el negocio, que es grave: con `aal2` |
| `dar_asignacion`, `archivar_asignacion` | Dar o quitar un rol. La firma de archivar lleva la versión de la asignación | `identidad_dar_asignacion`, `identidad_archivar_asignacion` | Sí, `identidad.administrar` en ese lugar, que es grave: con `aal2` |
| `anotar_aviso_de_privacidad` | Anota en la cuenta el aviso de privacidad del sistema que se le mostró al crearla, con su catálogo y su versión (`control.cuenta.aviso_version`, como `es-PE/2026-11-29`). El servicio la llama después de `registrar_cuenta`, en la misma transacción, con el aviso que dice la página, si es uno publicado. Anota solo si la cuenta nació en esa transacción y no tenía versión: la de quien vuelve a pasar por el alta queda como estaba, y las que nacieron antes del aviso quedan vacías. Se puede repetir. El disparador de la cuenta lo cuida para todos, también para quien migra: la versión se pone una vez y no cambia. Nace el 29-nov-2026 | `identidad_anotar_aviso_de_privacidad`, sobre la cuenta y la versión | No |
| `anotar_segundo_paso` | Anota que la cuenta del proveedor tiene una app de códigos confirmada (`control.cuenta.segundo_paso_anotado_en`). Pone la hora solo si estaba vacía, así que se puede repetir; una cuenta que Coddvisor no tiene no anota nada. El servicio la llama al confirmar la app, al escribir el código y cada vez que entra (con contraseña, con Google o al volver del alta) una cuenta cuyo `user.factors` trae un factor confirmado. La ruta de renovar también la llama, pero hoy ninguna página renueva. Las cuentas que ya tenían app las anota su migración, desde `auth.mfa_factors`, si quien migra la puede leer. Nace el 28-nov-2026 | `identidad_anotar_segundo_paso`, sobre el id de la cuenta en el proveedor | No |
| `registrar_entrada` | Anota en el libro `identidad.entrada` quién entró, cuándo, desde qué caja o dirección de internet y cómo (`contrasena`, `google`, `pin`, `soporte`, `automatico`). Una vez por sesión y negocio, aparte del pedido. Se puede repetir. Las entradas `automatico` las firma el programa de los trabajos con su llave; las demás, el servicio | `identidad_registrar_entrada` | No: lo abre mientras anota y lo cierra. Si ya hay un negocio abierto, no anota (CV014). Que vaya en su propia transacción, y no antes del pedido en la misma, lo cumple el servicio |

Desde el 2-dic-2026, la membresía, la cuenta y el índice guardan su ciclo de
vida en `situacion` (pendiente, activa, suspendida, de baja; cerrada) y su
`estado` es el de toda tabla (BD-18). Las puertas no cambiaron por fuera:
siguen entregando la situación con el nombre `estado`, y `cambiar_estado`
conserva su nombre, para que el servicio que ya está desplegado siga andando
mientras se aplica la migración. Cambiar esos nombres queda para una
solicitud aparte.

**El rubro lo anexa su módulo.** `configuracion.rubro_elegido` es un libro de
`configuracion`, por empresa (`empresa_id`, como dice hoy 03; la decisión 1
del molde de rubro, que lo llevaría a la cuenta, sigue sin aprobar). Lo
escribe solo `configuracion.anotar_rubro`, del rol de los
libros, que corre con sus permisos, anexa en el negocio abierto y se puede
repetir con el mismo id. La ejecuta solo `coddvisor_identidad`, desde
`abrir_negocio`: la aplicación no la puede llamar.

Lo mismo vale, desde el 28-nov-2026, para lo que la persona escribe al elegir
«Otro»: `configuracion.detalle_del_rubro` es un libro, una fila por elección
del rubro, con el texto tal cual (`[personal]`, porque la persona puede poner
datos suyos). Lo escribe solo `configuracion.anotar_detalle_del_rubro`, del rol
de los libros, que exige que la elección sea del negocio abierto y la haya
hecho quien actúa, que su rubro lo permita (`configuracion.rubro.permite_detalle`,
un dato del catálogo) y, para un texto nuevo, que la elección se haya hecho en
la misma transacción. La ejecuta solo `coddvisor_identidad`, desde
`detallar_rubro`. Qué rubros se ofrecen, y en qué orden, también es un dato:
`configuracion.orden_del_rubro`, por país y según la empresa tenga o no número
tributario, con `configuracion.rubro.orden` como orden de respaldo para un país
sin el suyo. Un rubro que deja de ofrecerse se archiva (`archivado_en`), no se
borra.

Dos reglas valen en todas: **un negocio nunca se queda sin dueño**, es decir,
sin una membresía activa con `identidad.administrar` en todo el negocio; y **la
membresía automática no se toca** por estas puertas.

- **Quitar un dueño va en fila y solo en «read committed».** Las dos puertas
  que pueden dejar a alguien sin administrar (cambiar la situación y archivar una
  asignación) toman un candado por negocio y, después de él, revisan el
  permiso de quien actúa y cuántos dueños quedan. En «repeatable read» o
  «serializable» la foto de la transacción es anterior al candado y dos dueños
  podrían quitarse el uno al otro: ahí fallan cerradas (CV213).
- **Una firma copiada no deshace un cambio posterior.** Cambiar la situación y
  archivar firman la versión de la fila que vio el servicio; si la fila cambió,
  fallan (CV214) y el servicio vuelve a leer.
- **Fundar y aceptar no dejan el negocio abierto.** Lo abren con
  `portero.poner` solo mientras escriben (el negocio que se funda todavía no
  existe, y una membresía pendiente no podrá abrirlo cuando el portero
  compruebe la membresía) y lo cierran con `portero.quitar` antes de terminar.
  Las dos las ejecuta solo el rol de identidad. Para trabajar después en ese
  negocio, el servicio lo abre con `portero.abrir_persona`, que revisa la
  membresía y el nivel de los dos pasos: así cubre también al dueño que acaba
  de fundar y al invitado que acaba de aceptar. Lo mismo hace el registro de
  entradas, que abre solo mientras anota. La propuesta decía que fundar sería una forma
  propia del portero; queda como puerta de identidad porque escribe tablas de
  identidad, y el portero solo pone y quita el negocio.
- **Un reintento no choca con el primer intento.** Fundar, invitar y dar una
  asignación ponen en fila las llamadas con el mismo identificador: la segunda
  espera a la primera y devuelve sin hacer nada.

Lo que todavía no hacen: invitar a un correo que no tiene cuenta (tramo 3). Una
invitación así no es una membresía sin cuenta.

## Lo grave

Desde el 28-nov-2026 (decisión del fundador, opción A, fase 1; decisión 8 ter
de `../propuestas/identidad-y-membresia.md`), dar o quitar quién manda en un
negocio pide los dos pasos aunque se tenga el permiso.

- **Qué es grave es un dato**: `identidad.permiso.es_grave`. Hoy,
  `identidad.invitar` e `identidad.administrar`. Un permiso que nace grave (dónde
  le pagan, archivar un negocio, cerrar una cuenta, aprobar al soporte, dar de
  alta una caja) llega con su fila en la misma migración que su módulo.
- **Una sola entrada pregunta el permiso**: `identidad.exigir_permiso(permiso,
  empresa, local)`. Sin el permiso, CV202, como antes. Con un permiso grave y un
  negocio que no se abrió con `aal2`, CV224 (`falta_el_paso_para_lo_grave`). Las
  cuatro puertas que dan o quitan roles y membresías la llaman en el mismo lugar
  donde preguntaban por `identidad.actor_tiene_permiso`. El nivel lo lee de
  `portero.nivel_del_pase`; si falta, cuenta como `aal1`.
- **La revisión automática no deja preguntar el permiso de otra forma**: en
  BD-05, ninguna función, corra o no con los permisos de su dueño, llama a
  `identidad.actor_tiene_permiso` salvo `identidad.exigir_permiso`, ninguna
  vista la llama (una puerta que leyera la vista se saltaría lo grave sin
  nombrarla; se suma en la segunda revisión del 28-nov-2026), y ninguna
  función ni vista lee `identidad.permiso_de_rol` por su cuenta, salvo tres con
  su porqué escrito: `identidad.actor_tiene_permiso` (la que pregunta),
  `identidad.quedan_duenos` (si al negocio le queda un dueño, no el permiso de
  quien actúa) y `portero.abrir_persona` (si el soporte puede escribir; entra
  siempre con `aal2`). Las dos listas están en `preguntarElPermiso`, en la
  configuración del verificador, y una función nueva entra con su porqué y la
  aprobación de un administrador. Así marcar un permiso como grave es solo cambiar su
  fila. Es una red: no ve un nombre armado con texto en un `EXECUTE`, y eso lo
  mira quien revisa. (Lo de la tabla se suma en la revisión del 28-nov-2026.)
- **Cuándo se recuerda inscribir la app** también es un dato:
  `identidad.recordatorio_de_app`, por rol y con su fecha (hoy, al dueño, cada 7
  días). El servicio lo lee dentro del negocio abierto y la página guarda la
  hora de «Más tarde».
- **Lo que falta, la fase 2**, es condición antes de que exista cualquier ruta
  del servicio que llame a esas cuatro puertas (hoy ninguna; una prueba,
  `aplicaciones/servicio/pruebas/lo-grave.test.ts`, falla si aparece una): la
  espera después de la primera app, el factor con que se escribió el código, el
  gancho de Supabase que anota las apps y su prueba en un proyecto de pruebas,
  volver a entrar con Google antes de inscribir, los códigos de respaldo y la
  recuperación de la cuenta.

**En el monorepo nuevo, lo grave da acceso; quitarlo no espera** (cambio del
8-dic-2026, Talento R6, decisión 1 de `../talento/propuestas/talento.md`, aplicada con
la recomendación). Lo que da acceso con un permiso grave (invitar, cambiar el
rol de un integrante, reactivarlo) pide el segundo paso dado en la sesión que
hace el pedido: la misma app de códigos del equipo de Coddvisor
(`control.segundo_paso`, `control.segundo_paso_dado`), que ahora puede anotar
cualquier cuenta. Sin él, CV088. Lo que quita acceso (suspender y dar de baja)
**no** lo pide: es lo que se hace en una emergencia, con el teléfono perdido o
la app sin anotar, y no abre nada a nadie. Una sola entrada pregunta,
`identidad.exigir_permiso(permiso, local, en_todo, sesion, da_acceso)`, y el
segundo paso lo mira solo si `da_acceso` y el permiso es grave. Cuántas horas
vale el segundo paso, cuántos códigos equivocados aguanta y cuántos minutos se
bloquea son datos de `identidad.regla` (para el equipo, los de su fila). Lo de
arriba (aal2, CV224) es del sistema de `sistema/`.

**Una app de códigos recién anotada espera antes de dar accesos** (RF-NEG-15,
24-dic-2026, solo en la base pública). El código no alcanza: la app tiene que valer
ya. Sin una que sirva, CV360; con una que espera, CV361. Cuántas horas espera es un
dato de `identidad.regla`. Toda función que da acceso figura en la lista cerrada
`PUERTAS_QUE_DAN_ACCESO` del verificador; una que lo dé sin estar en ella, o sin mirar
la app, hace fallar la revisión. Cómo funciona: `../modulos/identidad.md`, «La app de
códigos espera antes de dar accesos».

**Lo que falta en el monorepo nuevo.** La fase 2, que en `sistema/` va antes de
cualquier ruta que invite, no se cumplió al sumar estas rutas. La espera ya frena a quien
anota su propio celular con una sesión ajena, pero preparar la primera app todavía pide
solo una sesión abierta, ninguna pantalla ofrece aún «No fui yo» y no está construido
cómo quitar una app que ya vale. Lo cierran las solicitudes 2 a 6 de
`../funciones/2026-12-23-estrenar-el-segundo-paso/`. Deja fuera, a propósito, los
códigos de respaldo. (Nota del 23-dic-2026, puesta al día el 24.)

## Las puertas de la comunidad

Las tablas comunes (el perfil y su proyección desde la etapa 1; lo publicado,
la respuesta elegida y sus proyecciones desde la etapa 2) no las escribe la
aplicación: las escribe `coddvisor_comunidad`, un rol como el de identidad, que
no inicia sesión, no hereda, no se salta la seguridad por fila y solo es dueño
de sus funciones. Toca solo las tablas de su lista cerrada (`permisosPorTabla`):
las comunes, sus siete tablas reservadas del plano de control, y para leer los
catálogos con que comprueba lo que recibe. Ninguna tabla de un negocio, y del
resto del plano de control nada: de una cuenta solo sabe si está activa, por
`identidad.cuenta_activa`, y, desde la etapa 3, su dirección de correo en el
momento de mandar el correo del día, por `identidad.correo_para_la_comunidad`,
que solo llama `comunidad.tomar_correos`.
Con `SELECT` sobre `control.cuenta`, que la propuesta pedía para leer su estado,
leería también todos los correos: los permisos se dan por tabla.

Cada puerta exige una firma del servicio con un propósito propio, que verifica
el portero (`portero.exigir_firma_de_comunidad`, solo para propósitos que
empiezan con `comunidad_`: una firma de identidad no vale en la comunidad, ni al
revés). Ninguna abre un negocio: si la transacción tiene uno abierto, fallan
(CV014). Por eso los sellos de lo común no guardan quién actúa; lo dice
`cuenta_id`.

| Puerta | Qué hace | Propósito firmado |
|---|---|---|
| `crear_perfil` | El perfil de una cuenta activa, con su nombre y su negocio descrito (cada parte, opcional), y su descripción sumada a la proyección. Se puede repetir: si la cuenta ya tiene un perfil vivo, devuelve ese. Desde la etapa 2, quien pidió que la olviden espera los días del ajuste `dias_para_volver_despues_de_olvidar` (CV325): sin la espera, una cuenta sumaría «Me sirvió» sin límite olvidándose y volviendo | `comunidad_crear_perfil`, sobre todos los datos |
| `cambiar_perfil` | Reemplaza el nombre, el rol y la descripción. Firma la versión que vio el servicio (CV304 si cambió). Rubro, región, tamaño y país, como mucho una vez cada tantos días (ajuste `dias_entre_cambios_de_descripcion`, CV305); el primer cambio después de crear no espera | `comunidad_cambiar_perfil`, sobre todos los datos y la versión |
| `archivar_perfil` | La persona deja la comunidad: su perfil se archiva y su descripción se resta. Lo que publicó queda como «Alguien que dejó la comunidad». Se puede siempre y se puede repetir | `comunidad_archivar_perfil`, sobre el perfil y la cuenta |
| `olvidar_perfil` | La persona pide borrar sus datos (Ley 29733). Desde la etapa 2 olvida a la cuenta firmada entera: todos sus perfiles, también los archivados, se vacían (el nombre, la descripción y la cuenta), y cada fila queda con `olvidado_en` para que nada que la cite falle; su fila de participante cambia (ver abajo). Solo se niega si nombra el perfil vivo de otra cuenta (CV302): un perfil ya olvidado no la detiene. No pide la cuenta activa ni ningún ajuste, y se puede repetir: no falla para quien tiene el derecho | `comunidad_olvidar_perfil`, sobre el perfil y la cuenta |
| `publicar` | Una pregunta o algo corto, firmado con el perfil vivo de la cuenta, en un espacio de su país y, si es un tema, también en el de un rubro | `comunidad_publicar` |
| `publicar_sin_firma` | Lo mismo, sin firma y solo en un tema, con su caso si lo contó. Espera su tanda en lo reservado, con un id al azar | `comunidad_publicar_sin_firma`, con la huella de la llave |
| `responder` | Una respuesta firmada, a la publicación o a una respuesta del primer nivel, en un hilo en circulación | `comunidad_responder` |
| `responder_como_quien_pregunto` | Quien publicó sin firma responde en su hilo, con su llave y desde la misma cuenta. Espera su tanda | `comunidad_responder_quien_pregunto` |
| `marcar` | «Me sirvió», con el estado que se quiere: marcar lo marcado no hace nada. Lo propio firmado no se marca (CV318) | `comunidad_marcar` |
| `elegir` y `elegir_sin_firma` | Quien preguntó elige, cambia o quita la respuesta que resolvió: con su cuenta (aunque haya dejado la comunidad y vuelto), o con su llave y desde la misma cuenta. La elección sin firma se pone en la tanda siguiente; ella la ve desde ya | `comunidad_elegir` y `comunidad_elegir_sin_firma` |
| `retirar` y `retirar_sin_firma` | El autor retira lo que firmó; la autora, lo sin firma con su llave sola, aunque haya pedido que la olviden, y con el id de la página o el reservado. Lo sin firma que espera no sale; lo que ya salió, ella lo ve retirado al instante y los demás desde la tanda siguiente. No piden la cuenta activa ni la comunidad abierta, y se pueden repetir | `comunidad_retirar` y `comunidad_retirar_sin_firma` |
| `mis_sin_firma` | Con las llaves del navegador (hasta 50), lo sin firma de esta cuenta y cómo está, con el texto de lo que espera | `comunidad_mis_sin_firma` |
| `sacar_la_tanda` | Hace una sola cosa de la tanda por llamada: anula lo que esperaba de quien pidió que la olviden, o pone un retiro o una elección sin firma que ya toca, o saca algo de lo que espera, al azar entre lo que ya llegó. Devuelve 1 si hizo algo y 0 si no queda nada: el servicio la llama, cada vez en su transacción, hasta que devuelva 0. Con el país cerrado para escribir, lo que espera no sale | `comunidad_sacar_la_tanda`, sin campos |
| `caso_de` | El caso de lo sin firma, con su escalón fijo: lee lo reservado y devuelve solo lo que se puede mostrar, nunca el de lo retirado (hasta 100 por llamada). Lo que muestra un escalón y el rubro amplio de un rubro no cambian (CV328): se archivan | `comunidad_caso_de` |
| `recibir_de_guia` | Copia una pregunta que el sitio publica, con su respuesta del equipo elegida, en el tema de su guía (`comunidad.guia`, por la ruta) y con la firma como la muestra la página. Se puede repetir: con un cambio más nuevo en el sitio (la marca firmada), reemplaza la pregunta, la firma y la respuesta sin guardar lo de antes, como el sitio; con uno igual o más viejo, solo sube el «A mí también me pasa». De la firma, un código que la comunidad no conoce se calla, y el tamaño solo va si se publica y acompaña al negocio. Lo que el sitio quitó no vuelve. Una guía que no está en el catálogo (CV330) falla, y se intenta de nuevo en la copia siguiente. El texto se revisa con las reglas de todos solo cuando llega una versión nueva (no copiada, o con una marca más nueva): si no las cumple, falla. Lo que espera su corrección (ver `apartar_de_guia`) vuelve a circulación con el cambio que esperaba o uno más nuevo, en la misma dirección y con su respuesta elegida; con uno más viejo sigue esperando | `comunidad_recibir_de_guia`, sobre todo lo que recibe |
| `quitar_de_guia` | Saca de circulación, con su respuesta, la pregunta de una guía que el sitio ya no publica (la archivó, por ejemplo por traer datos de una persona, o la quitó a pedido de quien la hizo), y lo anota aunque nunca se haya copiado. De lo copiado no queda nada: ni el texto ni la firma. Se puede repetir | `comunidad_quitar_de_guia`, con la pregunta y el país |
| `apartar_de_guia` | El servicio la llama cuando una pregunta de la lista del sitio no se pudo copiar, sea por lo que sea (un texto que la comunidad no acepta, una guía que no conoce, una pregunta sin forma, la base), con la marca de esa versión. Si la pregunta ya estaba copiada, no se quitó y lo copiado es más viejo, ella y su respuesta salen de circulación sin guardar su texto ni la firma (es lo de antes de una corrección, y el sitio no lo guarda), y la marca espera en `comunidad.copia_de_guia.cambio_sin_copiar_en`. Así no queda a la vista lo que el equipo corrigió en el sitio, por ejemplo un DNI. La marca que espera nunca pasa de ahora: una del futuro la dejaría esperando hasta esa fecha. true solo si sacó algo de la vista. Se puede repetir: con una marca más nueva, la que espera sube (revisión del aviso de privacidad, #162) | `comunidad_apartar_de_guia`, con la pregunta, el país y la marca |
| `tomar_la_copia_de_guias` | Le dice a una sola copia del servicio, cada vez que pasa el ajuste `copia_de_guias_cada_minutos` (60), menos la holgura de `copia_de_guias_holgura_minutos` (2; si no es menor que cada cuánto, ninguna), que le toca copiar las preguntas de las guías: le da su seña y desde qué marca del sitio basta lo liviano. A las demás, y si falta el ajuste, no les devuelve nada | `comunidad_tomar_la_copia_de_guias`, con el país |
| `terminar_la_copia_de_guias` | La copia que la tomó avisa que leyó la lista entera. El corte de lo liviano lo pone la base: la marca más nueva que vio la copia, menos lo que tardó y el margen del ajuste `copia_de_guias_margen_minutos` (10; en cero no mueve el corte), antes de la marca de lo que falló, y nunca después de la toma menos el margen. Sin un corte anterior y sin de dónde sacarlo, no pone ninguno. Con otra seña no hace nada | `comunidad_terminar_la_copia_de_guias`, con el país, la seña, la marca más nueva y la de lo que falló |
| `tambien_de_guia` | Sube, nunca baja, el «A mí también me pasa» de una pregunta copiada que viajó liviana. Si no está copiada, o lo copiado es más viejo que la marca que trae, devuelve false: quien copia la anota como fallida, para que viaje entera la vez siguiente (así un corte mal puesto se corrige solo). Lo que el sitio quitó no vuelve: true, sin tocarlo. La versión que espera su corrección, o una más vieja, también: true, para que no vuelva a viajar entera cada hora mientras el sitio no la corrija | `comunidad_tambien_de_guia`, con la pregunta, el país, la marca y el número |

Desde la decisión g de la etapa 2, `comunidad.descripcion_de` (hasta 100
perfiles por llamada, CV308) también es una puerta, firmada como `caso_de`
(`comunidad_descripcion_de`, con la lista de perfiles): lee lo reservado del
perfil y sus conteos, que la aplicación ya no lee. No lo son
`comunidad.para_buscar`, `comunidad.busqueda_de`, `comunidad.permite_leer` y
`comunidad.permite_escribir`.
Dos funciones no llevan firma porque solo las ejecuta quien migra:
`comunidad.reconstruir_conteo` y `comunidad.reconstruir_hilos`. Una tercera,
`comunidad.cargar_del_equipo` (las preguntas de ejemplo con su respuesta, desde
la cuarta solicitud de la etapa 2), tampoco: es del rol de la comunidad, no
corre con los permisos de su dueño y solo la ejecuta ese rol, que toma quien
migra en la migración que carga (`grant ... with set true`, y se retira al
final). Va así porque todo aporte nace por `comunidad.al_nacer_un_aporte`, que
es de ese rol, y en Supabase quien migra no hereda sus permisos.

**Lo que carga el equipo, desde la cuarta solicitud de la etapa 2.** Cada texto
que el equipo escribe para lo de ejemplo es una edición (`comunidad.edicion`,
reservada, solo se anexa), y el aporte lleva el número y el texto de la última:
rehacer una respuesta anexa otra, con la misma dirección y sus «Me sirvió». Es
reservada porque un texto que sale de circulación no puede seguir a la vista en
sus ediciones. Las guías de donde sale cada edición de una respuesta de ejemplo,
en orden y con la fecha de la guía que se usó, están en `comunidad.fuente`
(común, solo se anexa): de ahí sale «Sale de», porque el texto no lleva
enlaces. Cada fecha en que una guía se verificó está en
`comunidad.guia_verificada` (catálogo, solo se anexa); una fuente cita una de
esas fechas, y la lleva siempre si la guía se verifica contra una norma. La
respuesta cuya fuente es más vieja que la última fecha de su guía quedó para
revisar. Al terminar cada transacción, la base revisa que lo de ejemplo siga
atado a su última edición y a sus fuentes (CV333), y una pregunta de ejemplo no
tiene respuesta elegida. Lo copiado de una guía no tiene historial: se
reemplaza en su lugar, como en el sitio, que no guarda lo que corrige. De cada
pregunta del sitio, `comunidad.copia_de_guia` (reservada) guarda el último
cambio copiado, el que no entró y si el sitio la quitó: una lista vieja no pisa una
corrección, lo que espera su corrección no vuelve con una versión anterior, y lo
quitado no vuelve. De cada país, `comunidad.copia_de_las_guias` (reservada)
guarda quién tomó la última copia y hasta qué marca ya se copió todo: así corre
una sola copia por hora entre todas las copias del servicio, y lo que no cambió
viaja liviano (decisión de la fundadora del 29-nov-2026). En el aporte, `guia_codigo` dice solo dónde se hizo una
pregunta copiada de una guía, que va en el tema de esa guía, y
`fecha_guia_verificada` queda siempre vacía (decisiones de la fundadora del
29-nov-2026).

**Lo publicado, desde la etapa 2**
([comunidad-etapa-2.md](../propuestas/comunidad-etapa-2.md), secciones 4 a 8):

- **Leer y escribir son dos estados guardados como dato**, por país, en
  `comunidad.apertura`, que solo se anexa. Sin fila, el país está cerrado. Toda
  puerta que escribe por una persona falla si no está abierto para escribir
  (CV322); retirar y las cargas del equipo no dependen de eso. Leer lo cumple el
  servicio.
- **Toda puerta que escribe por una cuenta traba primero su fila de
  participante**, también las del perfil de la etapa 1. Así olvidar y lo que la
  persona hace se ponen en fila. Olvidar cambia solo esa fila: sube su número de
  olvidos, cambia el número al azar de sus marcas, que siguen contando sin nada
  que las una a ella, y guarda el día del último olvido, para la espera de quien
  vuelve (la hora queda en sus sellos, que solo lee quien lee lo reservado). Lo
  sin firma guarda el número de olvidos con que se escribió: si ya no coincide,
  su lazo quedó bloqueado, nadie lo usa para ver ni elegir, y lo que esperaba no
  sale: la tanda lo anula la primera vez que corre, aunque el país esté cerrado.
  Retirar su texto sigue siendo su derecho. Quien vuelve espera los días del
  ajuste más largo de todos los países.
- **Lo sin firma, «Me sirvió» y la tanda van solos en su transacción**
  (`comunidad.exigir_transaccion_propia`, CV324): si la transacción ya escribió
  algo, fallan, y si no, la dejan marcada: ninguna puerta firmada corre después
  en ella (`comunidad.exigir_que_nada_vaya_solo`), en ningún orden ni en la
  misma sentencia. Unidos a algo firmado, Postgres anotaría las dos cosas con
  el mismo número y una diría quién hizo la otra.
- **Lo sin firma no deja rastro en lo que lee la aplicación.** Espera su tanda
  en `comunidad.sin_firma`, que no apunta a ninguna tabla común ni a un
  catálogo (BD-03); la puerta lee el perfil sin trabarlo, y la circulación de lo
  que espera se revisa al salir. Su id reservado y su id público son al azar
  (versión 4, que la tabla comprueba): uno con la hora diría cuándo se escribió.
  Una prueba corre cada puerta sin firma y comprueba que ninguna fila legible
  quedó anotada con su transacción.
- **Sale en tandas**, entre 30 minutos y 3 horas después (los ajustes
  `sin_firma_espera_minutos`, `sin_firma_tramo_minutos` y
  `sin_firma_tanda_minutos`), con la hora de la tanda y una cosa por llamada,
  cada una en su transacción. Así la tanda traba como mucho un hilo a la vez y
  no se cruza con las puertas. Dos llamadas a la vez no sacan lo mismo: cada una
  salta lo que la otra tiene trabado. Retirar lo que ya salió también espera la
  tanda: al instante, uniría el retiro con lo que la autora hace justo después.
- **El caso de lo sin firma se muestra con un escalón fijo** (el ajuste
  `sin_firma_orden_del_caso`, que nace en 3: el rubro amplio y la región), solo
  si al salir lo compartían al menos `descripcion_minimo` perfiles, y mientras
  siga alcanzando. Si al salir no alcanzaba, no se muestra nunca. Con «el escalón
  más fino que alcance», lo que no se muestra dejaría adivinar el resto. El caso
  no cambia después de salir (CV326).
- **Ninguna puerta responde distinto según la cuenta sea o no la autora de algo
  sin firma**, salvo que traiga la llave: lo que solo hace la autora la pide, y
  para elegir y responder pide además la misma cuenta.
- **Lo que sale de circulación, en un solo lugar**: `comunidad.sacar_de_circulacion`
  traba la raíz del hilo para escribir, y las puertas que responden, marcan o
  eligen la traban para leer. Así nunca queda algo retirado con una respuesta,
  una marca o una elección nueva. Su texto pasa a `comunidad.texto_retirado`,
  que la aplicación no lee y solo se anexa, y el aporte queda sin texto y fuera
  de la búsqueda. Desde el 29-nov-2026 su cuerpo vive en
  `comunidad.dejar_fuera_de_circulacion`, que puede no guardar el texto: así sale
  lo copiado de una guía cuyo cambio no entró (`apartar_de_guia`), porque es lo
  de antes de una corrección. Lo único que vuelve a circulación es eso, por
  `comunidad.volver_a_circulacion`, que solo llama `recibir_de_guia`: lo que se
  guardó en `comunidad.texto_retirado` no vuelve nunca (CV332). La etapa 4, que
  suma lo oculto y lo retirado por orden legal, tiene que impedir que vuelva algo
  que se retiró mientras esperaba. Lo que el sitio dejó de publicar también sale
  sin guardar el texto (`quitar_de_guia`): su original lo guarda el sitio (lo
  quitado a pedido de quien preguntó, bloqueado dos años y después vaciado, como
  promete su aviso de privacidad; lo archivado por otro motivo, sin plazo), y
  aquí no se podría borrar. No vuelve por la marca de `comunidad.copia_de_guia`.
  Todo lo que sale de circulación queda además sin firma de guía, en la misma
  sentencia que el texto (la regla `aporte_retirado_sin_firma_de_guia`). (Cambio
  del 29-nov-2026, migración `20261129230000`, pendiente de la aprobación de la
  fundadora.) `comunidad.texto_retirado` rechaza el texto de lo copiado de una
  guía, y el de un aporte que todavía no existe, venga de la puerta que venga
  (CV334, migración `20261201010000`): una
  pieza nueva que quiera guardarlo, como archivar lo oculto en la etapa 4,
  tiene que cambiar esa regla a la vista. Y un barrido de toda la base busca el
  nombre, el DNI y el texto de la persona en cada tabla después de copiar,
  corregir, apartar y quitar (`comunidad-lo-quitado-de-una-guia.test.mjs`): ve
  las tablas que se sumen, pero solo con lo que llenen esos caminos, así que la
  etapa que sume otro (ocultar, archivar) lo suma al barrido. No ve lo que viva
  fuera de esta base. (30-nov-2026.)
- **Las filas se traban siempre en el mismo orden**: participante, raíz, hilo.
  La tanda traba primero su fila reservada y después lo mismo, para leer. Las
  puertas de la copia de las guías traban primero la copia de la pregunta
  (`comunidad.copia_de_guia`) y después la raíz y el hilo; las de las personas
  nunca la traban.
- **La búsqueda usa la configuración del país** (`comunidad.busqueda_por_pais`;
  el Perú, en español), guardada en cada aporte, sin tildes ni mayúsculas.
- **Todo aporte nace por `comunidad.al_nacer_un_aporte`, y toda elección pasa
  por `comunidad.poner_eleccion`.** Los avisos de la etapa 3 no se escriben ahí:
  se cuentan al leer, y ninguna de las dos cambia por ellos. Cada respuesta nace
  con su número en el hilo, que le pone un disparador de la tabla
  (`comunidad.numerar_en_el_hilo`) con las filas del hilo trabadas.
- **Las proyecciones** (`comunidad.hilo`, `comunidad.conteo_de_aporte` y la
  marca en el hilo) se mueven en la misma transacción que la respuesta, la marca
  o el retiro, y `comunidad.reconstruir_hilos` las rehace desde los aportes y las
  marcas.

**Seguir y los avisos, desde la etapa 3**
([comunidad-etapa-3.md](../propuestas/comunidad-etapa-3.md), secciones 3 a 12).
Los avisos no se escriben: se cuentan al leer. Cada persona guarda solo lo que
sigue y hasta qué número lo vio, en `comunidad.seguimiento`, de clase
`control`, por el número al azar de sus marcas; lo propio (las preguntas de sus
500 aportes firmados más recientes) se sigue solo, sin fila. Publicar y
responder no tocan ninguna tabla de esta etapa. Lo visto de lo sin firma va en
`comunidad.visto_sin_firma`, sin cuenta, y solo con la llave. El correo del día
guarda a quién y cuándo, nunca qué ni la dirección: `comunidad.correo_del_dia`,
`comunidad.corrida_del_correo`, `comunidad.envio_de_correo` y las pruebas del
consentimiento en `comunidad.consentimiento_de_correo`, que solo se anexa.
Todo lo que enciende algo (seguir, pedir el correo) falla con el país cerrado
para escribir (CV322); dejar de seguir y apagar el correo no fallan nunca.

| Puerta | Qué hace | Propósito firmado |
|---|---|---|
| `seguir` | Sigue o deja de seguir una pregunta, un espacio o a quien escribió un aporte, con el estado que se quiere. A una persona, solo desde algo que las páginas firman con su nombre (`comunidad.firma_a_la_vista`, la única regla). Tope de 200 personas y 500 preguntas a mano (CV335) | `comunidad_seguir` |
| `ya_lo_vi` | Hasta qué número vio una pregunta que sigue o escribió con su firma, o que vio los avisos de sus espacios. Lo que solo leyó no deja fila | `comunidad_ya_lo_vi` |
| `mis_seguimientos`, `lo_que_sigo`, `mis_avisos`, `mi_correo` | Solo leen. De una persona dan el id de su fila y un aporte suyo, nunca el id de su perfil. No leen lo sin firma | Uno por puerta |
| `novedades_sin_firma`, `ya_vi_lo_sin_firma` | Con la llave y la misma cuenta: cuántas respuestas nuevas tiene lo suyo sin firma, y hasta dónde lo vio. Solo lo no bloqueado. Van solas, y nunca en una transacción donde corrió una puerta de la cuenta (CV324) | Uno por puerta |
| `poner_correo`, `apagar_correo_por_enlace` | Piden o apagan el correo, y anexan la prueba. El enlace solo apaga y no pide entrar | Uno por puerta |
| `armar_el_resumen`, `tomar_correos`, `anotar_correo`, `casos_del_correo`, `anotar_aviso` | El correo del día: una sola copia arma, una sola toma a la vez, con la ficha de su toma, y el aviso a la fundadora. Van solas | Uno por puerta |

Lo que traba cada una, para no esperarse en círculo con la tanda (que traba lo
sin firma primero): `seguir`, `ya_lo_vi` y `poner_correo`, su fila de
participante y después su fila de seguimiento o su prueba; las que solo leen,
nada; `ya_vi_lo_sin_firma`, solo su fila de lo visto, y es la única que escribe
por una persona sin trabar antes su fila de participante, porque la tanda traba
lo sin firma primero (su clave foránea toma el candado más suave, que convive
con el de la tanda); `apagar_correo_por_enlace`, participante y después los
correos de esa persona; `armar_el_resumen`, un candado de aviso del país y del
día que intenta sin esperar, y después la fila de la corrida (saltar solo la
fila no alcanzaba: crearla espera a la otra copia que la está creando); `tomar_correos`, la fila del envío y después los correos,
saltando los trabados, y nunca participante; `anotar_correo`, el correo (y antes
la fila del envío si se acabó el cupo); `anotar_aviso`, la fila del envío.

**La descripción se achica sola.** Se muestra el primer escalón de
`comunidad.escalon`, por orden, cuya combinación comparten al menos
`descripcion_minimo` perfiles vivos del mismo país (nace en 10, decisión de la
fundadora del 26-nov-2026). Se calcula al leer, con los ajustes que rigen ahora,
sobre la proyección `comunidad.conteo_reservado`, que las puertas mueven en la
misma transacción que el perfil y `comunidad.reconstruir_conteo` rehace. Es
reservada desde la decisión g: si la aplicación la leyera, por xmin y por las
horas uniría cada perfil con su descripción entera. Todas sus combinaciones se
siembran de antemano (`comunidad.sembrar_conteos`), así ninguna puerta inserta
una fila y los contadores de Postgres no dicen si una combinación existía: la
migración que sume un rubro, una región, un tamaño o un escalón vuelve a
sembrar. La proyección de la etapa 1, `comunidad.conteo_descripcion`, queda vacía
(una tabla registrada no se borra). Sube
rápido y baja despacio: la primera vez abre con el mínimo; si cae bajo el
mínimo, cierra al momento y vuelve recién con el mínimo más `descripcion_margen`.
Cada escalón muestra lo mismo o menos que el anterior, y si ninguno alcanza la
descripción no dice nada del negocio: solo el rol. Un tamaño que no es visible
(`comunidad.tamano.es_visible`) no se muestra nunca. El nombre de pila y el rol
no se cuentan.

Tres reglas valen en todas, por los requisitos 6, 9 y 12 de
`comunidad-etapa-1.md`:

- **Olvidar a una persona no puede fallar.** Bajar un conteo nunca falla: sin el
  mínimo de su país, cierra, y no baja de cero si la proyección se atrasó.
- **Lo que se revoca se revoca con fecha, no borrando.** Un perfil se archiva o
  se olvida con su instante, y no vuelve ni pasa a otra cuenta (un disparador lo
  impide, CV309); un espacio o un escalón se archivan; un ajuste nuevo es una
  fila nueva, y la tabla de ajustes solo se anexa.
- **Un ajuste que falta rechaza la acción.** Sumar a la proyección sin el mínimo
  y el margen del país, o cambiar la descripción sin el ajuste de los días, falla
  (CV306). Leer sin el mínimo no muestra nada del negocio.

Dos perfiles nuevos de la misma cuenta a la vez dan uno solo (el índice único
del perfil vivo pone en fila al segundo, que devuelve el primero), y dos puertas
que mueven la misma combinación se ponen en fila en su fila, que se tocan en el
orden de su id. PGlite tiene una sola conexión: eso se prueba en un Postgres
real con dos.

## Las reglas

### Aislamiento

**BD-01. Toda tabla está registrada con su clase, y nada vive en `public`.**
Las herramientas que exportan, mueven o dan de baja a un cliente recorren el
registro `nucleo.tabla_registrada`. No existe una lista de tablas escrita a
mano en ningún programa.

El registro solo se anexa, como un libro: una fila registrada no se edita, no
se borra y la tabla no se vacía, ni siquiera por quien migra, salvo la
excepción de abajo. De la clase
registrada sale todo lo que se le exige a una tabla; si una migración pudiera
pasar una tabla de custodia a negocio y después darle a la aplicación permiso de
escribir, todas las reglas pasarían. La revisión exige los dos disparadores del
registro encendidos, y una migración que actualice el registro (o que cambie
`session_replication_role`, que apaga los disparadores) es destructiva para
BD-15. Si una tabla tuviera que cambiar de clase, se crea otra y se mueven sus
datos. (Cambio del 26-nov-2026, auditoría de seguridad de la identidad.)

Una sola excepción: una migración que empieza con `-- contraer:` y retira
tablas borra del registro las filas de esas mismas tablas, y de ninguna otra.
Apaga el candado del registro (`inmutable`), borra y lo vuelve a encender con
`enable always trigger`, en la misma migración, con la forma de la excepción
de olvido de BD-10. Si las filas quedaran, el registro afirmaría tablas que no
existen, y `nucleo.preparar_tabla` no dejaría volver a usar sus nombres
(CV003). La primera que lo hace es el retiro de Talento en la base del ERP
(BD-15, «La base del ERP nace sin Talento»), que quita 42 filas; la que sigue
será el paso 11, que retira de la base pública las 9 tablas del ERP que esperan
ahí. En cada base lo cuidan dos reglas del verificador: «no está registrada»
frena si se borra la fila de una tabla que sigue existiendo, y «está
registrada y no existe» frena si queda una fila sin su tabla. Además, el
registro está en `TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN`
(`paquetes/base/verificador.ts`): el verificador exige en las dos bases que su
candado siga siempre encendido. Lo prueban
`paquetes/base/pruebas/registro-de-tablas.test.ts` y
`retiro-de-talento.test.ts`. (Cambio del 20-dic-2026, plan «Cada migración
dice para qué base es», D13: antes, una fila registrada no se borraba nunca, y
en el monorepo nuevo el verificador no miraba el candado del registro.)

**Esquemas de proveedor.** (Pendiente de la aprobación de un administrador del
repositorio; plan de R5 de Talento, decisión D10, 7-dic-2026; desde el
14-dic-2026, plan de R9, decisiones 4 y 6.) Una herramienta de terceros que
trae sus propias tablas vive en un esquema suyo, de una lista cerrada: hoy
solo `pgmq`, la cola de la base para los trabajos de fondo, encima de la cual
el esquema `cola`, que es nuestro, pone sus funciones. Hasta el 14-dic-2026
la lista era `trabajos`, el esquema de pg-boss; lo quitó
`20261228090000_sin_pg_boss.sql`. Sus tablas no pasan por
`nucleo.preparar_tabla`: no llevan `tenant_id`, sellos ni `estado`, y la
herramienta borra sus mensajes terminados. A cambio:

- Su SQL entra tal cual en una migración nuestra con fecha, con la versión de
  la herramienta fija, entre las líneas «-- proveedor: esquema, desde aquí» y
  «-- proveedor: esquema, hasta aquí». Una prueba fija ese texto por la huella
  del archivo original (`paquetes/base/pruebas/pgmq-sql.test.ts`, pgmq 1.5.1
  de la imagen de la base real, sin sus permisos a `pg_monitor`). Subir de
  versión es una migración nueva. La herramienta no crea nada en marcha: una
  cola nueva va en una migración.
- pgmq vive como SQL nuestro y no como la extensión de Supabase, porque la
  base de las pruebas (PGlite y `postgres:17.12`) no la tiene. Por eso, en un
  proyecto de Supabase, la extensión `pgmq` no se prende (las «Queues» del
  panel): con nuestra copia instalada, `create extension pgmq` falla
  («relation meta already exists»). Se comprobó en la imagen de la base real
  el 13-dic-2026.
- El candado de las migraciones (`paquetes/base/candado.ts`) deja de revisar
  lo que va entre las marcas solo en la migración de ese proveedor
  (`MIGRACIONES_DE_PROVEEDOR`, una lista histórica: hoy
  `20261226090000_pgmq.sql`, y `20261211100000_trabajos.sql`, de pg-boss, que
  sigue sellada y se sigue revisando aunque su esquema ya no exista), y solo en
  su primer bloque: un segundo bloque es una falta y se revisa como lo
  nuestro. En cualquier otra migración, las marcas no valen y todo se
  revisa. Dentro del bloque, a cualquier profundidad de cuerpos, se sigue
  revisando toda sentencia que:
  - nombre un esquema que no sea el del proveedor ni `pg_catalog`, también
    entre comillas dobles;
  - escriba, cambie, cree, borre o vacíe un objeto sin esquema (lo resuelve
    el camino de búsqueda y puede ser de otro) o de otro esquema, revisando
    cada nombre de la lista de un `DROP` o un `TRUNCATE`;
  - toque permisos, roles, el camino de búsqueda o
    `session_replication_role`.

  Un `EXECUTE` solo vale con un texto fijo (`'…'` o `format('…', …)` sin
  `%s`), cuyo SQL se revisa igual, o con una función del propio esquema del
  proveedor; cualquier otro `EXECUTE` arma su SQL en el momento y es una
  falta. La única excepción es `pgmq` (`EXECUTE_ARMADO_PERDONADO` en el
  candado): sus funciones arman su SQL para nombrar sus tablas, y como su
  bloque se compara entero con el SQL de su versión, ese `EXECUTE` no es una
  falta. Todo lo demás de su bloque, cuerpos incluidos, se revisa igual (plan
  de R9 de Talento, decisión 4, 14-dic-2026).
- Nada de un negocio ni de una persona vive ahí: un trabajo lleva solo ids.
- El verificador (`paquetes/base/verificador.ts`) no le pide nuestras reglas
  (`ESQUEMAS_DE_PROVEEDOR`) y a cambio revisa:
  - que el esquema, sus tablas, sus funciones y sus tipos no se den a ningún
    rol que no sea `coddvisor_trabajos` o su dueño (tampoco a PUBLIC);
  - que `coddvisor_trabajos` no reciba el rol de nadie, y que ningún rol que
    herede o pueda tomar `coddvisor_trabajos` herede o tome además otro rol
    de la aplicación (`coddvisor_*`). La pertenencia que PostgreSQL da a
    quien creó el rol, solo para administrarlo, no cuenta;
  - que en él no haya nada que no esté en `OBJETOS_DE_PROVEEDOR`, la lista de
    lo que crea la herramienta: cada relación de cualquier clase (tablas,
    vistas, secuencias, tipos compuestos; sin los índices, que van con su
    tabla, ni las particiones de una relación suya), cada función por su
    firma completa (nombre y argumentos) y cada disparador. Una prueba
    (`paquetes/base/pruebas/pgmq-sql.test.ts`) compara lo que deja la
    migración con la lista, ni más ni menos;
  - que toda función `security definer` del esquema fije
    `search_path = pg_catalog, pg_temp` (BD-14; hasta el 12-dic-2026, el
    vacío);
  - y que ninguna columna del esquema diga guardar datos de una persona
    (`[personal]` o `[sensible]` en su comentario).

  Un esquema que no está en la lista cumple todas las reglas.

Agregar un esquema a la lista es cambiar la lista y esta página en la misma
solicitud, con su porqué, y lo aprueba un administrador.

**Extensiones de la base.** (R10 de Talento, T14, decisión 7 de su plan,
9-dic-2026.) Una extensión de PostgreSQL vive en el esquema `extensions`, como
en Supabase, y solo una de la lista cerrada `EXTENSIONES_DE_LA_BASE` del
verificador: hoy `btree_gist`, para las exclusiones de vigencias (los tramos
del plan de un negocio). Supabase tiene el esquema y la extensión disponible,
pero no instalada: la migración la crea con
`create extension if not exists ... with schema extensions`, y antes se
detiene si ya estaba instalada en otro esquema, porque entonces quedaría ahí
sin aviso. Lo que trae la extensión no es nuestro: no lleva comentarios ni
nuestras reglas, y la foto muestra el esquema pero no lo que trae. A cambio,
el verificador revisa que en `extensions` no haya nada nuestro (de un rol que
no es superusuario, como el que migra) que no traiga una extensión de la
lista: ni relación, ni función, ni tipo, ni operador, ni clase de operadores,
ni colación. Lo que puso un superusuario, como las funciones propias de
Supabase, no es nuestro. También revisa que ni la aplicación, ni un rol de
puertas, ni PUBLIC puedan crear ahí. Los roles de la aplicación no necesitan
permiso sobre `extensions`: la exclusión se revisa al escribir, y la tabla de
los tramos la escribe solo quien cobra. Agregar una extensión es cambiar la
lista y esta página en la misma solicitud, con su porqué.

**Extensiones de la plataforma.** (14-dic-2026, plan de R9 de Talento,
decisión 12.) Lo que solo existe en Supabase (pg_cron, pg_net y Vault) no va
en una migración: lo probado en PGlite no sería lo que corre, y una migración
con «si existe la extensión» haría dos bases distintas. Va en un guion de
plataforma, con su prueba en la imagen de la base real, que corre con el
`postgres` del proyecto y deja lo mismo cada vez que se repite. Hoy hay uno:
`aplicaciones/servidor/src/programar-trabajos.ts`, el reloj de los trabajos.
Prende pg_cron y pg_net, guarda en Vault la dirección y el secreto de la
función `trabajos` y deja sus tareas con su hora. Lo que el reloj registra
(`cron.job_run_details`) es de pg_cron, no de Coddvisor, y el mismo guion lo
limpia cada semana. Ninguna tabla nuestra depende de una extensión de la
plataforma, y la base de las pruebas no la necesita.

**BD-02. Toda tabla de un cliente lleva `tenant_id` e `id`, y su clave es `(tenant_id, id)`.**
Con el cliente dentro de la clave, la tabla se puede repartir entre varias
bases el día que una sola no alcance, sin rediseñar nada.

Al revés, un catálogo no lleva `tenant_id`. El catálogo es igual para todos los
clientes, no tiene seguridad por fila y la aplicación lo lee entero: con
`tenant_id` guardaría filas de un negocio a la vista de todos los demás, y
ninguna otra regla lo notaría. Si los datos son de un cliente, la tabla es de
negocio, libro o custodia. (Cambio del 26-nov-2026, auditoría de seguridad de
la identidad.)

Una tabla común tampoco lleva `tenant_id`, por lo mismo, y su clave es `id`
(UUID). (Cambio del 27-nov-2026, etapa 1 de la comunidad.)

**BD-03. Una fila de un cliente nunca puede apuntar a otro cliente, y nada se borra en cascada.**
Toda relación entre datos de un cliente incluye `tenant_id`. Así lo impide la
propia base, aunque el programa se equivoque. Ninguna tabla de un cliente
apunta al plano de control, y ningún catálogo apunta a datos de un cliente.

Lo común queda aparte de los negocios en los dos sentidos: ninguna tabla de un
negocio apunta a una tabla común, y ninguna común apunta a una de un negocio.
Así la comunidad no llega a las ventas de nadie, ni un negocio depende de la
comunidad. Una tabla común puede apuntar a los catálogos y, del plano de
control, solo a `control.cuenta` (`controlQueCitaLoComun` en la configuración
del verificador). (Cambio del 27-nov-2026, etapa 1 de la comunidad.)

Una tabla de control no apunta a una tabla común, a un catálogo, a una tabla de
custodia ni a una de persona. Una clave foránea traba la fila a la que apunta
cada vez que se escribe, y Postgres anota en esa fila qué transacción la trabó.
La aplicación lee lo común, los catálogos, la custodia y lo de la persona: con
una clave así vería cuándo escribió el plano de control, por ejemplo cuándo
alguien publicó sin firma o cuándo reportó un aviso. Lo que la tabla de control
necesita de allí lo comprueba la puerta que escribe. Del plano de control a sí
mismo, sí: `control.acceso` apunta a `control.cuenta`. Hacia la raíz
(`nucleo.tenant`) también puede apuntar. Hay una lista cerrada de tres
excepciones, cada una con su razón (`CONTROL_QUE_APUNTA_FUERA` en
`paquetes/base/verificador.ts`):

- `control.aviso_publicado_de` hacia `empleo.aviso`: la escribe el mismo
  negocio al publicar, que ya traba su propio aviso;
- `control.cancelacion_del_negocio` hacia `empleo.entrevista`: la misma
  transacción que cancela ya traba la entrevista;
- `control.postulacion_vista` hacia `empleo.postulacion`: la primera vista ya se
  muestra como `vista_primera_en`, así que la marca no dice nada nuevo.

Una excepción cuya clave ya no existe se quita de la lista, y el verificador
la señala. (Cambio del 28-nov-2026, etapa 2 de la comunidad,
[comunidad-etapa-2.md](../propuestas/comunidad-etapa-2.md), sección 17.
Ampliado el 10-dic-2026, R10 de Talento: custodia y persona, y la lista
cerrada.)

En el monorepo nuevo, `control.cuenta` es parte del núcleo (`05-modulos.md`,
regla 2): toda tabla, de un cliente o de una persona, puede apuntarle con
clave foránea, empezando por quién creó y modificó cada fila (BD-09). Es la
única tabla del plano de control a la que apunta una tabla de un cliente.
(Cambio del 6-dic-2026, plan de Talento. Antes: ninguna tabla de un cliente
apuntaba al plano de control, y la cuenta se guardaba sin clave foránea.)

**BD-04. La seguridad por fila está activa y forzada, y toda política filtra por el cliente activo.**
Es la segunda barrera: si el programa olvida filtrar, la base no devuelve
nada. Sin cliente activo en la transacción, no se ve ninguna fila. El cliente
activo sale de `nucleo.tenant_actual()`, que lee del portero: su cuerpo está
escrito en la configuración del verificador, y cambiarlo es cambiar esta regla.
Una vista consulta con los permisos de quien la usa (`security_invoker`), y no
hay vistas materializadas.

Una tabla de un cliente (raíz, negocio, libro o custodia) lleva una sola
política: la que pone `nucleo.preparar_tabla`. Se llama `aislamiento`, es
permisiva, vale para todas las órdenes y todos los roles, y su `USING` y su
`WITH CHECK` son exactamente `id = (select nucleo.tenant_actual())` en la raíz y
`tenant_id = (select nucleo.tenant_actual())` en las demás, tal como los
escribe Postgres (`configuracion.mjs`, `aislamiento`). Antes bastaba con que el
texto de la política nombrara a `nucleo.tenant_actual()`, y una política de más
como `using (nucleo.tenant_actual() is not null)` lo nombra y abre todos los
negocios. Cualquier otra política es una falta. (Cambio del 26-nov-2026,
auditoría de seguridad de la identidad.)

**BD-05. Los permisos son los mínimos.**
La aplicación no borra, no escribe directo en un libro, no cambia un catálogo
y ningún objeto queda abierto a todos los roles. Los roles de la aplicación
no pueden saltarse la seguridad por fila. Además:

- El servicio entra solo con un rol de entrada, que hereda de la aplicación.
  Ningún rol puede volverse otro, y nadie puede volverse portero.
- El portero y el dueño de las puertas de identidad (`coddvisor_identidad`)
  tocan solo las tablas de su lista cerrada, una por una. Por clase no tienen
  nada. Ninguno inicia sesión ni se salta la seguridad por fila. La lista del
  portero es la llave, `portero.marca` (solo `SELECT`, para trabarla en el modo
  más suave) y, para comprobar quién entra, la membresía, la
  asignación, los roles y sus permisos, solo para leer y solo en el negocio
  que acaba de abrir; la de identidad incluye anexar al registro de entradas
  y, desde abrir un negocio, crear y leer la primera empresa y el primer local
  y leer el país y sus regímenes. (Cambios del 26-nov-2026, tramo 2b de la
  identidad y abrir un negocio.) Desde los cupos compartidos, la de identidad
  lee el catálogo `identidad.tope_de_cupo` y lee, anexa y actualiza
  `control.cupo_usado`, solo por su puerta `identidad.usar_cupos`, que el
  servicio ejecuta con su firma. (Cambio del 27-nov-2026, pendiente de la
  aprobación del fundador.) Desde el segundo paso para lo grave, la de
  identidad actualiza también `control.cuenta`, solo para anotar que tiene su
  app (`identidad.anotar_segundo_paso`); como los permisos se dan por tabla, un
  disparador (`identidad.revisar_cambio_de_cuenta`, CV225) no deja que quien no
  es el dueño de la tabla cambie otra columna, y no deja que nadie quite la
  anotación. Y lee el catálogo `identidad.permiso`, para saber qué es grave. El
  portero no recibe `control.cuenta`: pregunta solo si la cuenta tiene su app,
  por la puerta `identidad.cuenta_tiene_segundo_paso`, que solo él ejecuta, como
  la comunidad pregunta por `identidad.cuenta_activa`. Y la de identidad lee el
  nivel del pase por `portero.nivel_del_pase`, que solo ella ejecuta. (Cambio
  del 28-nov-2026, fase 1 de la decisión 8 ter de identidad; pendiente de la
  aprobación del fundador.)
- Una tabla de custodia, la aplicación y el rol de los libros solo la leen. La
  escribe una puerta, y nadie por su clase. Las de identidad las escriben las
  puertas de `coddvisor_identidad`, que la aplicación ejecuta con la firma del
  servicio. (Cambio del 26-nov-2026, tramo 2a de la identidad.)
- Lo que sale solo por una puerta: una tabla de custodia que guarda lo que no
  debe leer cualquier integrante (el correo de una invitación, el resumen de su
  token, la huella firmada de lo pedido) no se lee directo, ni la aplicación ni
  el rol de los libros. Sale solo por la puerta de su módulo que pide el
  permiso. Hoy son `identidad.invitacion` e `identidad.operacion`; la lista
  cerrada vive en el verificador (`CUSTODIA_SIN_LECTURA`) y se cambia con su
  porqué aquí. (Cambio del 8-dic-2026, revisión adversaria de Talento R6: una
  vendedora leía con un select los correos invitados.)
- Lo que cambia solo por una puerta: una tabla que solo debe cambiar por una
  puerta que pide un permiso no la escribe la aplicación directo, porque una
  sentencia directa se saltaría ese permiso. **Una tabla nueva así es de
  `custodia`**, no de `negocio`. La lista cerrada `NEGOCIO_SOLO_POR_PUERTA` del
  verificador es solo para dos tablas de `negocio` que ya existían y que la
  aplicación solo lee: `nucleo.empresa` y `nucleo.establecimiento`. Hoy se crean
  solo por las puertas de identidad (`identidad.abrir_negocio`, y
  `identidad.agregar_local`, que pide `identidad.administrar`). No se
  cambiaron de clase como permite BD-01 (crear otra y mover los datos) porque
  casi todas las tablas de Talento apuntan a ellas y Talento ya está publicado:
  mudarlas cuesta más y arriesga más que la lista. Hasta que exista la puerta
  que edita un local o una empresa, nadie los corrige, los desactiva ni los
  quita: hoy ninguna pantalla ni ruta lo hace, y la función que lo pida trae esa
  puerta, con su permiso de `update` para `coddvisor_puertas_identidad`. La
  lista se cambia con su porqué aquí, y el verificador avisa si nombra una tabla
  que ya no existe o no es de `negocio`. (Cambio del 21-dic-2026: el ensayo de
  la ficha encontró que una vendedora cambiaba el RUC o sumaba un local con un
  update directo. La migración que lo cierra es común, porque las dos bases
  tienen las dos tablas: `migraciones-comun/20270106090000_empresa_y_local_por_su_puerta.sql`.)
- Una tabla común, la aplicación solo la lee y el rol de los libros no la toca.
  La escriben las puertas de su módulo, y nadie por su clase. (Cambio del
  27-nov-2026, etapa 1 de la comunidad.)
- El dueño de las puertas de la comunidad (`coddvisor_comunidad`) es como el de
  identidad: por clase no tiene nada, toca solo las tablas de su lista cerrada
  (el perfil y su proyección; para leer, el rubro, los escalones y los ajustes),
  no inicia sesión ni se salta la seguridad por fila. Ninguna tabla de un negocio
  ni del plano de control: de una cuenta solo pregunta si está activa, por la
  puerta `identidad.cuenta_activa`, que solo él ejecuta. Lee el contexto del
  portero, como todos los sellos. (Cambio del 27-nov-2026, etapa 1 de la
  comunidad; lo aprueba el fundador.) Desde la etapa 2 su lista suma lo
  publicado, la respuesta elegida y sus proyecciones; sus cinco tablas
  reservadas del plano de control (quién participa, lo sin firma, las marcas, la
  marca en el hilo y el texto de lo retirado, que solo lee y anexa); y para
  leer, los espacios, las regiones, los tamaños, la apertura y la búsqueda de
  cada país. Del resto del plano de control, nada. (Cambio del 28-nov-2026,
  aprobado con la propuesta de la etapa 2; el texto de lo retirado, pendiente
  de su aprobación.) Desde la decisión g suma dos reservadas más, lo del perfil
  y sus conteos, y para leer los roles y los países, con que comprueba los
  códigos de un perfil; de la fila común del perfil ya solo inserta, y la
  proyección vieja ya no la escribe. (Cambio del 28-nov-2026, decisión g de la
  etapa 2; lo aprueba la fundadora.) Desde la etapa 3 suma seis reservadas: lo
  que sigue cada persona, lo visto de lo sin firma, las pruebas del
  consentimiento del correo (que solo anexa), los correos del día, su corrida y
  el envío. Del plano de control fuera de lo suyo sigue sin nada: de una cuenta,
  si está activa y su dirección, por las dos funciones de identidad. Solo
  `comunidad.tomar_correos` pide la dirección; ninguna función de la comunidad
  arma SQL en texto, y ninguna columna de su esquema guarda un correo: lo revisa
  el verificador (`correoDeLaComunidad`). (Cambio aprobado con la propuesta de la
  etapa 3, #143 y #180; lo vuelve a ver la fundadora en esta solicitud.)
- Los permisos se dan por tabla, nunca por columna.
- Ningún rol de la aplicación es dueño de una tabla ni crea objetos.
- La aplicación no crea tablas temporales ni ningún otro objeto en su esquema
  temporal. En el monorepo nuevo, la migración
  `20261223090000_nada_antes_que_pg_catalog.sql` le quita TEMPORARY a PUBLIC y
  se lo devuelve, por nombre, a los servicios de la plataforma que lo tenían.
  Al final corta las conexiones abiertas de la aplicación: lo que ya habían
  creado en su esquema temporal no se borra con el permiso, y el SQL que el
  servidor manda fuera de las funciones buscaba ahí los tipos. Por eso el
  servidor también fija `search_path = pg_catalog, pg_temp` en cada
  transacción de la aplicación y de los trabajos (`CAMINO_DE_BUSQUEDA`).
  Quitarlo lo puede solo el dueño de la base; en Supabase es `postgres`, el
  mismo que migra. Si quien migra no es el dueño, la migración frena (CV149)
  en vez de dejar el permiso. El verificador falla si lo vuelve a tener un rol
  de Coddvisor o quien lo hereda, como el rol con que entra el servicio. Un
  rol de la plataforma que se cree después y lo necesite lo recibe por nombre,
  en una migración. El rol con que entra el servicio se crea sin él. Restaurar una copia en una base nueva no copia los
  permisos de la base: la restauración se lo vuelve a quitar a PUBLIC.
  (Cambio del 12-dic-2026; ver BD-14.)
- Una función que corre con los permisos de su dueño es una puerta: quién puede
  ejecutarla figura, con nombre, en la lista de puertas.
- El permiso de quien actúa se pregunta solo por `identidad.exigir_permiso`:
  ninguna otra función llama a `identidad.actor_tiene_permiso`, y ninguna
  función ni vista lee `identidad.permiso_de_rol` salvo las tres de su lista,
  cada una con su porqué; así lo grave no se salta (ver «Lo grave»). (Cambio
  del 28-nov-2026.)
- Una lectura que solo esconde lo que la persona no puede usar, como el menú
  (`identidad.menu_de_la_persona`), puede preguntar con
  `identidad.tiene_permiso`. Esconder no es decidir: quien decide si la
  operación se hace sigue siendo `identidad.exigir_permiso`, en la puerta de
  cada operación. (Cambio del 22-dic-2026, «La web arranca».)
- Un solo rol que no es de Coddvisor figura en esa lista: `supabase_auth_admin`,
  con el que Supabase Auth ejecuta su gancho «antes de crear una cuenta»
  (`ganchos.antes_de_crear_cuenta`). No recibe ninguna tabla: solo ejecutar esa
  función y usar el esquema `ganchos`, que no guarda tablas. La función corre
  como `coddvisor_identidad`, que suma a su lista cerrada leer y anexar
  `control.alta_permitida`. (Cambio del 26-nov-2026, barrera de altas de la
  decisión 8 bis de identidad; lo aprueba el fundador.) Aquí se aparta de la
  guía de Auth Hooks de Supabase, que recomienda no usar `security definer` y
  dar a `supabase_auth_admin` permiso directo sobre las tablas que lee el
  gancho: se prefiere que un rol ajeno no reciba ninguna tabla, y que la
  función corra con un dueño sin sesión que solo lee y anexa lo suyo, con
  `search_path` fijo.

### Tipos

**BD-06. No se usan tipos que pierden exactitud, que no llevan zona horaria o que fijan listas en el esquema.**
Prohibidos: coma flotante, `money`, `timestamp` sin zona, `json`, `char`,
`varchar(n)`, tipos `ENUM`, `serial`, `identity` y secuencias. Los
identificadores son UUID versión 7 y los crea quien origina el dato (el
servidor o la caja sin internet), no la base.

Las excepciones las saca la base de un dato que ya existe, con un UUID versión
8 (el SHA-256 de lo que lo define), y no llevan la hora: la combinación de la
descripción (`comunidad.conteo_reservado`), la fila de un hilo en un espacio
(`comunidad.hilo`), y lo que carga el equipo o se copia de una guía, que sale
de su origen y de su clave (`comunidad.id_de_lo_cargado`), con sus fuentes. Lo sin firma usa UUID versión 4, al azar: su fila
reservada (`comunidad.sin_firma`, que la tabla comprueba) y su id público, que
la base sortea en la tanda. Uno con la hora diría cuándo se escribió, y uno que
saliera del id reservado lo uniría con su fila. `respuesta_elegida` y
`conteo_de_aporte` usan el id de su aporte, y las marcas no llevan id: su clave
es el número al azar de la persona y lo que marcó. Ese número
(`comunidad.participante.marcador_id`) lo sortea la base, para que el servicio no
lo vea nunca. (Cambio del 28-nov-2026, etapa 2 de la comunidad.)

**BD-07. Todo número con decimales usa un dominio del núcleo, y todo importe lleva su moneda.**
Los dominios son `nucleo.importe`, `nucleo.precio_unitario`,
`nucleo.cantidad`, `nucleo.tasa` y `nucleo.tipo_cambio`. La escala se decide
una vez, ahí. Una tabla con importes tiene una columna `moneda_codigo`.

En el monorepo nuevo (cambio del 6-dic-2026, RNF-INT-03):

- Un dominio rechaza lo que no cabe, nunca lo redondea. Por eso va sobre
  `numeric` sin escala fija, con `scale(value) <= 4`: `numeric(20,4)`
  redondea antes de mirar el check y guarda `10.00005` como `10.0001`. La
  escala se mira tal cual, también con ceros, para que lo que la base guarda
  el Dinero lo pueda leer. El 4 es
  `ESCALA_DE_LA_BASE` de `@coddvisor/nucleo`, y el tope del importe es el del
  Dinero, ±922337203685477.5807. Lo prueba `paquetes/base/pruebas/importe.test.ts`.
  Los otros cuatro dominios llegan con su primer uso, con el mismo patrón.
- Una tabla con importes lleva el par `moneda_codigo text not null` y
  `moneda_decimales smallint not null`. `preparar_tabla` le pone, por cada
  importe, el check `<tabla>_<columna>_en_su_moneda` (la base rechaza la
  fracción que la moneda no tiene) y una clave hacia
  `nucleo.moneda (codigo, decimales)` con `on update restrict`: nadie miente los
  decimales y los de una moneda en uso no cambian. Mientras ninguna fila la usa,
  una moneda cargada mal todavía se puede corregir.
- Un importe va en su propia columna `nucleo.importe`: dentro de un dominio,
  un arreglo o un tipo compuesto esquivaría su regla, y `preparar_tabla` lo
  rechaza (CV027). Para sumar un importe a una tabla ya preparada, la misma
  migración llama a `nucleo.poner_moneda('modulo.tabla')`; el verificador lo
  exige.
- Una moneda por tabla. Una tabla con importes en dos monedas pide otra
  convención, que se decide con su primer caso.
- La clave hacia la moneda no lleva índice: `nucleo.moneda` casi no cambia y su
  cambio en uso ya está prohibido, así que el índice costaría espacio en cada
  tabla grande sin servir a ninguna consulta.

**BD-08. El nombre de una columna dice qué guarda.**

| Lo que guarda          | Tipo          | Cómo se llama                              |
|------------------------|---------------|--------------------------------------------|
| Un instante            | `timestamptz` | termina en `_en`: `ocurrido_en`; o en `_desde`, `_hasta` si abre o cierra un periodo: `vigente_desde` |
| Una fecha de negocio   | `date`        | `fecha_algo`, o termina en `_desde`, `_hasta` |
| Un identificador       | `uuid`        | `id`, o termina en `_id`; `_por` si es quien lo hizo |
| Un código de catálogo  | `text`        | termina en `_codigo`: `moneda_codigo`      |
| Un sí o no             | `boolean`     | empieza con `es_`, `esta_`, `tiene_`, `permite_`, `requiere_`, `usa_`, `incluye_` |

Una columna que termina en `_id` o `_por` es un identificador (`uuid`). El
revisor de la base mira el tipo de cada columna, también el de un dominio, y
señala el nombre que no le corresponde (cambio del 12-dic-2026, R10).

### Historia

**BD-09. Toda tabla que se edita lleva sus sellos.**
`creado_en`, `creado_por`, `actualizado_en`, `actualizado_por` y `version`.
Los pone la base, no el programa, así que no se pueden falsear. `version`
sube en cada cambio y permite avisar cuando dos personas editan lo mismo.
Vale también para una tabla de custodia, para una común (con el candado de su
`id`; cambio del 27-nov-2026, etapa 1 de la comunidad) y para una tabla de
control que alguien edita. Unas pocas tablas de control dejan vacío quién, a
propósito: cada una dice su excepción y su porqué en BD-16.

**BD-10. Un libro solo se anexa.**
No se edita, no se borra y no se vacía, ni siquiera por el dueño de la base.
Un error se corrige con un movimiento inverso. Stock, caja, contabilidad,
costo y eventos fiscales son libros. Un libro también lleva su `estado`, y
solo acepta `activo` (BD-18): como sus filas no cambian, nunca se desactivan
ni se eliminan.

Una sola excepción: vaciar una columna `[personal]` cuando la ley pide olvidar
a la persona. Lo hace una migración de olvido (BD-15), que apaga el candado
del libro (`inmutable`), vacía la columna y lo vuelve a encender, en la misma
transacción. La fila queda, `activo`, con sus números. Lo nuevo no pone en un
libro un dato personal que se pueda tener que olvidar: va en una tabla que se
vacía, como la clase `persona`. (Cambio del 11-dic-2026: el texto de «¿A qué
se dedica?», en `configuracion.detalle_del_rubro`, al olvidar las cuentas de
la entrada vieja, `../propuestas/borrar-las-cuentas-de-la-entrada-vieja.md`.)

### Velocidad

**BD-11. Todo índice empieza por `tenant_id` y toda relación entre datos de un cliente tiene su índice.**
El filtro de aislamiento usa ese índice en cada consulta. Una relación sin
índice obliga a recorrer la tabla entera, y eso se nota recién con muchos datos.
Las excepciones van en una lista cerrada que revisa la prueba
`paquetes/base/pruebas/indices.test.ts`:

- `identidad.membresia_cuenta`, por `cuenta_id`, porque una cuenta lista sus
  negocios, que son de varios clientes. (Cambio del 6-dic-2026, revisión de R1.)
- `nucleo.empresa_un_negocio_por_identificador`, por país e identificador
  tributario, porque compara entre negocios a propósito: un RUC, un negocio.
  (Cambio del 12-dic-2026, R10 de Talento, decisión 10.)

### Claridad

**BD-12. Los nombres van en español, en minúsculas con guion bajo y con la tabla en singular.**
Sin tildes ni eñes. Los términos técnicos admitidos son `id`, `tenant_id` y
`version`.

**BD-13. Toda tabla, columna y función explica qué es, y los datos personales están marcados.**
El comentario es el glosario vivo. Una columna con datos de una persona empieza
su comentario con `[personal]` o `[sensible]`; así el inventario de datos
personales que pide la ley sale de una consulta.

### Disciplina

**BD-14. Toda función fija su `search_path`, tiene una sola firma y no corre con permisos de más.**
Al cambiar la firma de una función, la anterior se elimina en la misma
migración. Una función que corre con los permisos de su dueño pertenece a un
rol que no puede saltarse la seguridad por fila y fija
`search_path = pg_catalog, pg_temp`. En el monorepo nuevo, desde el
12-dic-2026, toda función, corra o no con los permisos de su dueño, lo fija
(en `sistema/`, que ya le quitó TEMPORARY a PUBLIC el 25-nov-2026, su
verificador lo pide a las puertas): con el
esquema temporal nombrado al final, ningún tipo ni tabla temporal se usa antes
que el de verdad. Se escribe así, sin comillas: `'pg_catalog, pg_temp'` entre
comillas es un solo esquema con ese nombre, que no existe, y el temporal
volvería a ir primero.

En el monorepo nuevo (cambio del 9-dic-2026, R10 de Talento), nadie ejecuta
una función sin un permiso con nombre: PUBLIC no. Una puerta es una función
que corre con los permisos de su dueño (`security definer`). Nombra cada
tabla, cada función y cada tipo que no sea de PostgreSQL con su esquema.

Hasta el 12-dic-2026 el monorepo dejaba el `search_path` vacío, y no
alcanzaba: con el vacío, PostgreSQL busca los tipos y las tablas primero en el
esquema temporal. La aplicación podía crear ahí un dominio `pg_temp.uuid` cuyo
CHECK corría dentro de toda función que nombrara `uuid` sin esquema, también en
medio de una puerta que había firmado el contexto de otro negocio, y anotar ese
contexto para usarlo después. Lo halló la revisión adversaria de «Entrar con
Google» (`paquetes/base/pruebas/tipos-temporales.test.ts`). Vale para toda
función, no solo para las puertas: la que no es puerta corre dentro de una, con
el contexto que ella firmó. La migración
`20261223090000_nada_antes_que_pg_catalog.sql` cambió todas,
`nucleo.preparar_puerta` exige el valor (CV096) y el verificador de
`paquetes/base` lo revisa en cada función. La segunda barrera es de BD-05: la
aplicación no crea nada en su esquema temporal. (Cambio del 12-dic-2026.)

El dueño de una puerta es el rol de puertas de su área:
`coddvisor_puertas_nucleo` (el núcleo y el portero),
`coddvisor_puertas_identidad`, `coddvisor_puertas_empleo`,
`coddvisor_puertas_configuracion` o `coddvisor_puertas_tesoreria` (los dos
últimos, desde el 12-dic-2026). El área de cada
esquema la dice `nucleo.rol_de_puertas`, en un solo lugar de cada base. Cada
base tiene la suya: la de la base pública nombra `empleo`, y la de la base del
ERP, que escribe el retiro de Talento (BD-15), no lo conoce, porque ahí no hay
Talento ni su rol. Las dos coinciden en los esquemas que comparten: lo exige
`paquetes/base/pruebas/deriva.test.ts`. Una migración común no la reemplaza,
porque le daría a una base la lista de la otra (lo frena
`regla-6-en-el-texto.test.ts`): cada base escribe su versión en su carpeta.
(Cambio del 20-dic-2026, plan «Cada migración dice para qué base es», D5:
antes había una sola, la de la base pública.) La migración que
crea la puerta llama a `nucleo.preparar_puerta('esquema.funcion(argumentos)')`,
que le pone ese dueño y le quita el permiso a PUBLIC; un `create or replace`
posterior conserva el dueño. El porqué: PostgreSQL decide si una puerta se
salta la seguridad por fila mirando a su dueño, no a quien la llama, y en
Supabase migra `postgres`, que se la salta. Con el rol de su área como dueño,
una puerta que olvida filtrar por negocio no recibe las filas de otro en una
tabla con seguridad por fila. Esa red tiene dos huecos que cuida el código de
cada puerta y sus pruebas: las tablas del esquema `control` no tienen
seguridad por fila, y una puerta que firma el contexto de otro negocio o de
otra persona pasa como ese negocio o esa persona. Por eso de `control` cada
rol recibe solo las columnas que usa. La puerta firmada de la clase `persona`
no es un hueco: la del negocio deja ver solo las filas de su negocio, y la sin
negocio la abren solo las puertas de `APERTURAS_SIN_NEGOCIO`. El verificador
falla si otra puerta la abre o si una de la lista ya no la abre, y solo el rol
de las puertas de empleo ejecuta las funciones que leen la puerta. (Cambio del
9-dic-2026, R11 de Talento.)

Un rol de puertas no entra, no se salta la seguridad por fila, no crea roles
ni objetos, no es dueño de tablas ni de esquemas y no recibe el rol de nadie.
Ningún rol de la aplicación lo hereda, lo toma ni lo administra. Sobre una
tabla solo lee, agrega y cambia, y un libro solo lo anexa. Lo que cada uno
lee, escribe y ejecuta, tabla por tabla, está en la foto del esquema (BD-15).
Un área nueva suma su línea a `nucleo.rol_de_puertas` en la migración que crea
su rol, en cada base donde vive el área: un área del ERP, solo en la versión
de la base del ERP (`paquetes/base/migraciones-gestion/`). El verificador revisa
todo esto en cada `pnpm verificar`, en las dos bases
(`paquetes/base/verificador.ts`).

**BD-15. Las migraciones llevan fecha, solo agregan y no se editan después de aceptadas.**
El nombre es `AAAAMMDDHHMMSS_descripcion.sql`. Para quitar algo, primero deja
de usarse en el programa y después se quita en una migración aparte que
empieza con `-- contraer: motivo`. Cambiar el cuerpo de algo que ya existe
(`CREATE OR REPLACE`) solo vale en una migración que lo declare con
`-- reemplaza: qué y por qué`. Borrar filas de una tabla temporal de la
transacción (`pg_temp`) no borra datos y no cuenta como quitar algo: así cierra
el portero el negocio que abrió una puerta de identidad. (Cambio del
26-nov-2026, tramo 2a de la identidad.) El sello de cada base guarda la huella
de cada archivo que recibe: en `sistema/`, `migraciones.candado.json`; en el
monorepo nuevo, uno por base (abajo). Nadie ejecuta SQL a mano en producción.

**Una carpeta y un sello por base.** Desde el 20-dic-2026 el ERP vive en su
propia base, `coddvisor-gestion`, aparte de la base pública,
`coddvisor-talento-comunidad`, donde viven las cuentas, Talento y la comunidad
(`../propuestas/bases-por-producto.md`). La base del ERP todavía no existe en
Supabase: se crea en el paso 11 de esa propuesta, y hasta entonces vive solo en
las pruebas. En el monorepo nuevo, la carpeta donde se guarda una migración
dice a qué base llega (`paquetes/base/bases.ts`):

| Carpeta de `paquetes/base/` | Llega a | Se sella en |
|---|---|---|
| `migraciones/` | Las dos bases. Es lo ya despachado: las 64 migraciones selladas antes de este cambio. Está cerrada: no recibe ningún archivo más, ni nuevo ni de fecha vieja | Los dos sellos |
| `migraciones-comun/` | Las dos bases | Los dos sellos, con la misma huella |
| `migraciones-talento-comunidad/` | Solo la base pública | `migraciones.candado.json` |
| `migraciones-gestion/` | Solo la base del ERP | `migraciones-gestion.candado.json` |

Cada base junta sus tres carpetas y aplica los archivos por la fecha del
nombre, no por la carpeta. Qué va en cada carpeta lo dice la regla 6 (abajo).
Un archivo nuevo en lo ya despachado, una carpeta `migraciones*` que no es de
ninguna base y una subcarpeta, que nadie lee, son faltas, y el mensaje nombra
la carpeta correcta (`paquetes/base/pruebas/bases.test.ts`).

Cada base tiene su sello y sus correcciones: la pública,
`migraciones.candado.json` y `migraciones.correcciones.json`; la del ERP,
`migraciones-gestion.candado.json` y `migraciones-gestion.correcciones.json`.
`pnpm candado` sella las dos: una común queda en los dos sellos con la misma
huella, y una de una sola base, solo en el suyo. Lo que está en los dos sellos
es exactamente lo ya despachado más lo común, con la misma huella. La revisión
automática compara cada base con su sello de `main`; si `main` todavía no
tiene el del ERP, usa el de la base pública sin lo que es solo de ella
(`herramientas/sellos-contra-main.test.ts`). El sello de la base pública no cambió ni un byte
con este cambio: es la prueba de que recibe lo mismo que antes, nombre por
nombre y huella por huella (`bases.test.ts`). (Cambio del 20-dic-2026, plan
«Cada migración dice para qué base es», D2 y D3: antes la cadena de
`paquetes/base/migraciones/` era una sola, con un solo sello, y todo lo que se
unía a `main` llegaba a la base pública.)

**La regla 6: cada tabla va en la base de su producto.** Las de las cuentas,
Talento y la comunidad viven en la base pública; las del ERP, en la suya. Para
saber de quién es una tabla, se mira qué producto escribe sus filas. Cada
esquema y cada tabla de hoy tiene su dueño en una lista cerrada que lee la
máquina, `DESTINOS` en `paquetes/base/destinos.ts`, y esta lista dice lo
mismo en palabras: lo exige `herramientas/destinos-en-02.test.ts`. Un esquema
que no está en la lista es una falta: se suma con su dueño a la lista y a esta
regla, en la misma solicitud.

- **Lo común** llega a las dos bases, y va en `migraciones-comun/`: los
  esquemas `extensions`, `cola` y `pgmq`, y las tablas
  `nucleo.tabla_registrada`, `nucleo.moneda`, `nucleo.parametro_legal` y
  `control.migracion_aplicada`.
- **Las cuentas** viven en la base pública, y sus tablas nuevas van en
  `migraciones-talento-comunidad/`: los esquemas `nucleo`, `control`,
  `identidad` y `portero`, salvo las tablas que esta lista da a otro dueño. Y
  de `configuracion`, los planes y lo que trae cada uno
  (`configuracion.plan`, `configuracion.plan_del_negocio` y
  `configuracion.derecho`), la situación tributaria
  (`configuracion.situacion_tributaria` y
  `configuracion.situacion_de_la_empresa`) y lo que se ofrece al registrarse
  (`configuracion.pais_ofrecido`, `configuracion.plan_en_el_registro` y
  `configuracion.situacion_en_el_registro`), con sus funciones
  `configuracion.plan_vigente()`, `configuracion.plan_de_fabrica()`,
  `configuracion.planes_del_negocio()` y
  `configuracion.derecho_del_negocio()`.
- **Talento y la comunidad** llegan solo a la base pública, y van en
  `migraciones-talento-comunidad/`: los esquemas `empleo` y `comunidad`, y las
  18 tablas de control de Talento, `control.acceso_retirado`,
  `control.aviso_publicado_de`,
  `control.cambio_de_ficha`, `control.cancelacion_del_negocio`,
  `control.direccion_verificada`,
  `control.intento_de_revisar_ruc`, `control.lectura_del_equipo`,
  `control.mensaje_a_coddvisor`, `control.olvido`, `control.postulacion_vista`,
  `control.reporte_contado_de_cuenta`, `control.reporte_de_aviso`,
  `control.reportes_del_dia`, `control.respuesta_del_negocio`,
  `control.revision_del_equipo`,
  `control.verificacion_negocio`, `control.version_del_caso` y
  `control.visita_por_hora`. Su rol de puertas es `coddvisor_puertas_empleo`. El
  rol `coddvisor_olvidos` ejecuta las funciones de volver a olvidar después de
  restaurar una copia, y nada más.
- **El ERP** llega solo a la base del ERP, y va en `migraciones-gestion/`: los
  esquemas `tesoreria`, `ventas`, `catalogo`, `inventario`, `contabilidad` y
  `terceros`. Y de `configuracion`, los módulos, las reglas de la tienda, las
  trabas y las opciones para anotar: `configuracion.modulo*`,
  `configuracion.regla_de_tienda*`, `configuracion.traba*` y
  `configuracion.opcion_para_anotar*` (el asterisco vale por la tabla con ese
  nombre y por las que lo siguen con un guion bajo). También las funciones de los
  módulos, `configuracion.anotar_modulo()`,
  `configuracion.modulos_del_negocio()`, `configuracion.modulos_del_plan()`,
  `configuracion.sembrar_modulos()`, `configuracion.trabar_modulos()` e
  `identidad.encender_modulo()`. Hasta el paso 11, las de `configuracion` se
  corrigen en una común, como toda función de las 9 tablas: el servidor las usa
  en la base pública. Las próximas versiones de `identidad.encender_modulo()`
  nacen en `migraciones-gestion/` (plan «Cada migración dice para qué base es»,
  D5).

Lo común lleva también las funciones de las cuentas (las de `nucleo`,
`identidad`, `portero` y `control`, y las de los planes), porque las dos bases
tienen sus tablas. Y lleva las filas de permisos (`identidad.permiso` y
`identidad.permiso_de_rol`), aunque nombren una acción del ERP: el registro de
las cuentas las lee para dar accesos. No lleva `nucleo.rol_de_puertas`, que
cada base tiene a su manera (BD-14), ni nombra nada que exista en una sola
base: ni del ERP, ni de Talento o la comunidad, ni una tabla nacida en
`migraciones-talento-comunidad/` o en `migraciones-gestion/`.

Las 9 tablas del ERP que ya estaban en la base pública esperan ahí al paso 11
de la propuesta, que las retira contando sus filas: las 6 de los medios de
cobro (`tesoreria.cambio_de_medios`, `tesoreria.medio_de_cobro`,
`tesoreria.medio_de_fabrica`, `tesoreria.operacion`, `tesoreria.uso_de_medio`
y `tesoreria.version_de_medios`) y las 3 de los módulos
(`configuracion.modulo`, `configuracion.modulo_de_fabrica` y
`configuracion.modulo_del_negocio`). La base del ERP las recibe con lo ya
despachado. Hasta el paso 11 son iguales en las dos bases: ningún cambio les
suma columnas ni les cambia la forma, y una corrección de lo que falla llega a
las dos como cambio común, con `-- reemplaza:` sobre sus funciones. Las tablas
nuevas del ERP que viven en su mismo esquema, como la caja, van solo en
`migraciones-gestion/`.

La siembra de cada país sigue la misma regla. En el Perú, `sembrarPeru`
(`paquetes/paises/pe/semillas.ts`) siembra la base pública con lo común (la
moneda y los parámetros legales), con los medios de cobro de fábrica, que
siguen ahí, como sus tablas, hasta el paso 11, y con la lista oficial de
distritos, que manda sobre su catálogo: lo que sale de ella queda inactivo, y
solo una migración lo deja eliminado (cambio del 23-dic-2026, R20 de Talento).
Igual siembra las listas del perfil y los requisitos de Talento (cambio del
28-dic-2026, R45 de Talento). `sembrarGestionPeru`
(`semillas-de-gestion.ts`) siembra la del ERP con lo mismo y con lo que sume
el ERP, que nunca llega a la base pública. Cada siembra es todo o nada, y
repetirla no cambia nada (`paquetes/paises/pe/pruebas/semillas.test.ts` y
`semillas-de-gestion.test.ts`). Sumar un país es sumar su siembra.

La regla la revisa la máquina en dos lugares, y cada mensaje dice a qué carpeta
mover el archivo. En el texto de cada migración nueva (`revisarDestinos`, que
lee también lo que corre un `EXECUTE`) frena:

- una migración nueva en lo ya despachado, que está cerrado;
- una de la base pública que crea o llena una tabla del ERP, que le cambia la
  forma, que crea un esquema o una vista del ERP, o que crea o reemplaza una
  función del ERP (la corrección de una función de las 9 tablas, también la de
  un módulo, va en una común; la de `identidad.encender_modulo()`, en la del
  ERP);
- una del ERP que crea o llena una tabla de las cuentas, de Talento o de la
  comunidad, también una fila de permisos, que va en una común; o que
  reemplaza una función de las 9 tablas, que va en una común (salvo
  `identidad.encender_modulo()`, que nace allí);
- una común que crea un esquema o una tabla que no es común; que llena una que no es común,
  salvo las filas de permisos y las 9 tablas; que cambia la forma de una tabla
  del ERP o de Talento; o que nombra algo que existe en una sola base;
- una común que reemplaza `nucleo.rol_de_puertas`;
- un esquema sin dueño en la lista;
- una migración sin sellar, o con una fecha que no va después de lo último de
  sus bases.

Lo prueban `paquetes/base/pruebas/regla-6-en-el-texto.test.ts`,
`bases.test.ts`, `sellos-por-base.test.ts` y
`herramientas/sellos-contra-main.test.ts`. En el catálogo de cada base de
pruebas (`revisarDuenos`), todo esquema, tabla y función tiene dueño; la base
pública no tiene ningún esquema, tabla ni vista del ERP fuera de las 9 tablas y
su esquema, y cada una sigue existiendo; y la del ERP no tiene ningún esquema, tabla, función ni rol de
Talento o de la comunidad (`destinos.test.ts` y `retiro-de-talento.test.ts`).
Lo que la máquina no ve lo revisa una persona: que un esquema nuevo tenga en la
lista el dueño correcto; que una función común no lea una columna que existe
en una sola base (eso lo atrapa la base de pruebas del ERP cuando corre); que
la base pública no reciba una función del ERP por otro camino que el texto, que
ya la frena (el catálogo todavía no las mira: hoy hay 32 junto a las 9 tablas);
y los nombres que una migración arma con `%I` dentro de un `EXECUTE`
(`format('insert into %I.%I …', 'identidad', 'permiso')`), que el texto no ve.
(Cambio del 20-dic-2026, plan «Cada migración dice para qué base es», D8:
antes era la pregunta 6 de «Reglas que revisa una persona». Decía que la
cadena de `paquetes/base/migraciones/` era una sola y que ninguna migración ni
siembra nueva creaba ni llenaba una tabla del ERP hasta que una migración
pudiera decir su base. Ahora la regla nombra los cuatro dueños, dice que una
fila de permisos común puede nombrar una acción del ERP, y la revisa la
máquina.)

**La base del ERP nace sin Talento.** Recibe lo ya despachado, igual que la
pública, y el primer archivo de `migraciones-gestion/`
(`20270102090000_el_erp_nace_sin_talento.sql`, que empieza con
`-- contraer:`) le retira en seguida lo de Talento: el esquema `empleo` con
todo lo suyo, las 13 tablas de control de Talento, sus 42 filas del registro
de tablas (la excepción de BD-01) y el rol `coddvisor_puertas_empleo` con sus
permisos. Después escribe su versión de `nucleo.rol_de_puertas`, sin `empleo`
(BD-14). Así lo que comparten las dos bases sale del mismo texto, sin
escribirlo dos veces. Se quedan `cola` y `pgmq`, que no son de Talento. Las
cuentas y los negocios llegan vacíos, y los planes, los roles y los permisos,
con sus filas de fábrica, hasta que la ficha (pasos 9 y 12 de la propuesta)
decida cómo llegan de verdad.

Antes de tocar nada, su guardia se niega (CV191) si hay una fila en
`control.cuenta`, en `control.llave_del_portero` o en cualquier tabla
registrada de Talento que no sea un catálogo: solo corre en una base recién
nacida. Si por error llegara a la base pública, se detiene sin tocar nada. Lo
prueba `paquetes/base/pruebas/retiro-de-talento.test.ts`. Y
`nace-gestion.test.ts` arma la base del ERP con el migrador de verdad: anota
cada archivo en su registro desde el primero, queda sin nada de Talento ni de
la comunidad, y una segunda corrida no aplica nada. Su carrera
(`aplicaciones/servidor/pruebas/carreras/nace-gestion.test.ts`) hace lo mismo
en la imagen de Supabase. (Cambio del 20-dic-2026, D1: la propuesta dejaba
este retiro para el paso 11. Se adelantó porque hoy la base del ERP no existe
y cuesta poco.)

El cuerpo de una función o de un `DO` va entre `$$` (o `$etiqueta$`), nunca
entre comillas simples (`as '…'`, `E'…'`, `U&'…'`, `do '…'`). Entre comillas
tiene demasiadas formas para leerlo bien: dos textos separados por un salto
de línea se unen, `E'…'` admite escapes octales y `\u`, y el lenguaje de un
`DO` puede ir como texto. El candado no lo descifra, lo niega, en lo nuestro y
entre las marcas de proveedor (`paquetes/base/sql.ts`). (Cambio del
14-dic-2026: antes, lo que borraba un cuerpo entre comillas pasaba sin aviso.)

El SQL de un `EXECUTE` también se revisa. Su texto va fijo y simple: un
`'…'`, o `pg_catalog.format('…', …)` con la plantilla como primer argumento, y nada más
(ni `||`, ni `E'…'`, ni `U&'…'`, ni dos textos seguidos). Dentro de la
plantilla, `%I` es un nombre y `%L` un valor, y solo valen donde va uno: `%I`
va después de un punto, un paréntesis, una coma, un `=` o una palabra que pide
un nombre (`table`, `on`, `from`…), nunca como el verbo (`format('%I table t',
'drop')` borra la tabla), ni pegado a una palabra, ni dentro de un comentario,
un texto, un nombre entre comillas dobles o un `$tag$`. Una sentencia puede traer
más de un `EXECUTE` (`for … in execute … loop execute …`): se leen todos. El
candado lo lee como el resto del archivo, a cualquier profundidad. Lo demás, un `EXECUTE` que arma su SQL
en el momento (`execute v_sql`, `execute 'drop ' || …`) o que lo mete con `%s`
(en cualquiera de sus formas: `%1$s`, `%-5s`), no se puede leer, y es una
falta. `%s` solo vale dentro de `nucleo.preparar_tabla` y en lo ya unido a
`main`, que ya se revisó y no cambia; en una migración nueva se usa `%I` o
`%L`. Una política se crea solo en un `EXECUTE` de `nucleo.preparar_tabla`,
con su firma `(p_tabla regclass, p_clase text)`. Todo esto cuenta con que
corre el `format` de PostgreSQL, así que en una migración nueva se escribe
`pg_catalog.format`: sin el esquema, un `public.format(text, text)` o un
dominio llamado `format` le ganan, y ahí nadie puede crear nada. Tampoco vale un
nombre `U&"…"`, que no se puede leer, ni un `set_config` cuyo ajuste no sea un
texto `'…'` simple; y un nombre entre comillas dobles pegado a una palabra
(`delete from"t"`) se lee como si tuviera su espacio. (Cambio del 16-dic-2026.) Se leen como
PostgreSQL los nombres con tilde o ñ, el comentario que corta un retorno de
carro y el texto `E'…'` que sigue en la línea de abajo. Quitar o vaciar una cola
de pgmq y un `UPDATE` de `pg_settings` piden `-- contraer:`. El candado lee el
texto de la migración: es una red contra descuidos, no reemplaza a quien revisa.
(Cambio del 17-dic-2026.)
(Cambio del 14-dic-2026:
antes, en lo nuestro, el texto de un `EXECUTE` no lo leía nadie; entre las
marcas de proveedor, sí. Cambio del 15-dic-2026, con la tercera
vuelta de la revisión de la base: lo de arriba sobre el lugar de `%I` y `%L`, los
varios `EXECUTE` por sentencia, y tres cosas más que ahora son falta: un
texto que sea solo `session_replication_role` o `standard_conforming_strings`
(se cambia con `set_config`), `standard_conforming_strings` y un `MERGE …
when matched then delete`.)

Olvidar a personas tampoco es contraer el esquema. Una migración cuya primera
línea es `-- olvidar: motivo` puede, y solo eso, y solo sobre las listas
cerradas de `configuracion.olvidar` del verificador de `sistema/`:
- quitarle el `not null` a una columna de las que se vacían al olvidar
  (`columnasQueSeVacian`, todas `[personal]`: una prueba lo exige);
- apagar el candado de un libro de los que se vacían (`librosQueSeVacian`,
  hoy solo `configuracion.detalle_del_rubro`) y volver a encenderlo después en
  la misma migración. Nunca el del registro de clases (ese lo apaga solo una
  migración que contrae y retira tablas, BD-01) ni el de migraciones;
- borrar las huellas vencidas (`tablasDeHuellas`, siempre con su condición) y
  las cuentas del proveedor (`tablasDeCuentasDelProveedor`: `auth.users` y lo
  que Supabase Auth guarda de ellas sin una clave que borre en cascada).

Cada una va en su propia sentencia, suelta: dentro de otra no cuenta. Todo lo
demás sigue siendo destructivo. Lo que el archivo no deja ver lo revisa una
persona (que la condición diga «vencidas», que el `update` del libro solo
vacíe), y que el libro quede con su candado lo revisa además BD-10 sobre la
base migrada. Sumar algo a una lista es cambiar esta regla, con su porqué. El
verificador de `paquetes/base` todavía no reconoce la marca, así que allí se
rechaza todo eso; si la suma, el candado del libro vuelve con
`enable always trigger`, como allí se pone. (Cambio del 11-dic-2026,
`../propuestas/borrar-las-cuentas-de-la-entrada-vieja.md`: antes solo existía
`-- contraer:`, que deja hacer cualquier cosa.)

Las migraciones son la historia; la foto del esquema es su resultado. Cada
base tiene la suya: `paquetes/base/foto/` es la de la base pública, y
`paquetes/base/foto-gestion/`, la del ERP. Cada una tiene un archivo por
esquema que dice cómo queda su base después de todas sus migraciones: cada
tabla con sus columnas, reglas,
índices, disparadores, políticas y permisos, y cada función en su versión
vigente, con su dueño y quién la ejecuta. Los roles van en `roles.sql`. Para
saber qué hace hoy una función se lee la foto, no la última migración que la
reemplazó. La foto no se ejecuta ni se edita: `pnpm foto` rehace las dos, cada
una desde una base de prueba migrada con lo que recibe su base, y
`paquetes/base/pruebas/foto.test.ts`, dentro de `pnpm verificar`, falla si
una no dice lo mismo que las migraciones de su base. Quien agrega una
migración rehace las dos fotos en la misma solicitud, y la revisión lee su
diferencia, que muestra lo que la migración cambió de verdad. Deja fuera los
esquemas de proveedor y lo que trae una extensión. (Cambio del 9-dic-2026, R10
de Talento. Cambio del 20-dic-2026, D7: antes había una sola foto.)

Las dos fotos se comparan entre sí (`paquetes/base/deriva.ts`). Lo común, lo
de las cuentas y las 9 tablas del ERP que esperan en la base pública al paso
11 dicen lo mismo en las dos, salvo una lista cerrada con su porqué
(`DERIVA_PERMITIDA`, BD-14): hoy `nucleo.rol_de_puertas`, el catálogo de
distritos `nucleo.division_territorial` con la función de su disparador, que
llegaron en una migración de Talento unida antes del paso 7, lo de R29 de
Talento (el tope de negocios, la corrección del identificador y la razón
social del padrón), lo de R50 de Talento (`control.entrada_sin_codigo`,
`identidad.partes_de_la_entrada` e `identidad.mis_partes_sin_codigo`: qué
partes del panel se abren sin el código; en la del ERP se pide siempre) y lo
de R16 de Talento (`identidad.olvidar_cuenta`, que en la base pública cierra
siempre las sesiones de la app del teléfono; en la del ERP no nace ninguna).
El disparador que
ejecuta una función de esa lista no hace derivar la tabla donde vive; lo demás
de esa tabla se sigue comparando. Los roles de una sola base (`ROLES` de
`paquetes/base/destinos.ts`, con su dueño) y sus permisos no cuentan como
diferencia: el de Talento, que el retiro quita, y el de cada área nueva del
ERP, que se suma ahí en la misma solicitud que la migración que lo crea. Si una
foto dice distinto que la otra, alguien escribió algo de las dos bases en la
carpeta de una sola, y la otra base no lo va a recibir
(`paquetes/base/pruebas/deriva.test.ts`). Desde el 24-dic-2026 la lista lleva
también lo de entrar con un código (R47 de Talento): la tabla de los códigos, sus
puertas, la que le suma su Google a una cuenta (`identidad.sumar_google`) y la que se
lo saca (`identidad.soltar_google`), con el disparador que la acompaña. Los
permisos que esas puertas usan sobre las tablas de las cuentas, y el de los
trabajos sobre el esquema `identidad`, van en una común aunque la base del ERP no
tenga quién los use: las dos fotos dicen lo mismo de lo que comparten. Y lleva lo de
la invitación al equipo (R44 de Talento): `control.invitacion_al_equipo`,
`control.nombre_del_equipo`, `control.cambio_del_equipo` y `control.envio_de_correo`,
con las funciones de sus disparadores, y las puertas y ayudas de `identidad` que las leen o
las escriben (invitar, aceptar, cambiar un rol, las listas y las demás). Una tabla nueva de las cuentas nace
en `migraciones-talento-comunidad/` (regla 6) y suma su línea a esa lista: es
el inventario de lo que el paso 12 de la propuesta tendrá que resolver.
(Cambio del 20-dic-2026, D7. Cambio del 21-dic-2026: el catálogo de distritos
y la regla del disparador, al traer a `main` la migración de distritos. Cambio
del 22-dic-2026: lo de R29. Cambio del 23-dic-2026: lo de R16. Cambio del
24-dic-2026: lo de R50, que estaba en la lista y aquí no se nombraba. Cambio del
25-dic-2026: lo de R44. Cambio del 28-dic-2026: las puertas de R44.)

Una migración nueva va después de todas las que `main` ya tiene selladas en
cada base que la recibe: la fecha y hora de su nombre es posterior a la de la
última. En el monorepo nuevo, una común va después de lo último de las dos
bases, y una de una sola base, después de lo último de la suya: una pública
puede llevar una fecha anterior a la de una del ERP, porque nunca llegan a la
misma base. El migrador aplica
en orden de nombre y se niega a aplicar una nueva que va antes de la última
que la base ya tiene; desde ese momento tampoco se despliega el servicio, y
sacar el archivo de `main` no se puede, porque lo aceptado no desaparece. Por
eso se revisa antes de unir: CT-01 compara cada migración de la solicitud que
`main` todavía no tiene con la última sellada en `main`, en el sello de cada
base que la recibe. Si mientras una solicitud espera entra a `main` una
migración posterior en una de sus bases, la de la solicitud se cambia de
nombre con una fecha después de esa, se quita su línea vieja de cada sello y
se vuelve a sellar (`pnpm candado` en el monorepo nuevo, `npm run candado` en
`sistema/`). No hace
falta exigir que toda solicitud esté al día con `main`: dos solicitudes que
sellan una migración nueva para una misma base, si ninguna sale de la rama de
la otra, siempre chocan en las últimas líneas de su sello, así que la segunda
tiene que traer `main` y su revisión vuelve a correr. En el monorepo nuevo, una común y una del ERP chocan en el
sello del ERP; una común y una pública, en el de la base pública; dos del ERP,
en el del ERP; y dos comunes, en los dos. Una pública y una del ERP no chocan:
nunca llegan a la misma base. Una prueba de CT-01 lo comprueba con git, en los
cinco pares (`paquetes/base/pruebas/choque-de-sellos.test.ts`), y otra, con el
migrador de verdad, que la base del ERP se niega a recibir una común o una del
ERP fuera de orden (`nace-gestion.test.ts`). Eso vale mientras cada
sello tenga una línea por migración, en orden, como lo escribe
`pnpm candado` (o `npm run candado`): escrito a mano fuera de orden, dos
solicitudes se podrían unir sin chocar. Por eso BD-15 rechaza un sello que no
está escrito así. La corrección que permite la
excepción de abajo no cuenta como nueva: el archivo ya está en `main`. (Cambio
del 29-nov-2026, por la revisión de la solicitud que abre la comunidad para
leer. Pendiente de aprobación. Cambio del 20-dic-2026, D2: antes había un solo
sello, y dos solicitudes con una migración cada una chocaban siempre.)

En el monorepo nuevo, que `main` avance mientras una solicitud espera no es una
falta de esa solicitud. Una migración que no está como en `main` se frena solo
si la cambió la rama. Eso se sabe comparándola con el `main` que la rama ya
trae: su ancestro común con `origin/main`. Editar o borrar una que `main` ya
tenía cuando corrió la revisión se frena
(`paquetes/base/pruebas/main-avanza.test.ts`), y una nueva se compara con la
última del `main` de ahora, como dice el párrafo de arriba. Esta revisión
depende de la historia de git y no solo de los archivos, así que corre siempre,
sin la memoria de Turbo. Hay algo que no ve: una rama que sale de otra y se
revisa antes de que esa otra entre a `main`. Si cambia, borra o pone fuera de
orden una migración respecto de la rama de abajo, después se une sin chocar y
sin volver a revisarse, porque GitHub no exige que la rama esté al día. Ya era
así, y cómo cerrarlo está pendiente de decisión. (Cambio del 23-dic-2026: antes
una solicitud sin migraciones salía en rojo si otra unía las suyas mientras
GitHub la probaba. Pasó dos veces ese día.)

Ninguna común se une sin aplicarse antes en las bases de pruebas de las dos,
armadas como nacerán (`nace-gestion.test.ts` y su carrera). Qué se hace si
una común falla en una base real después de llegar a la otra lo escribe el
paso 11 de la propuesta, antes del primer cambio real del ERP: hasta entonces,
la base del ERP solo existe en las pruebas. (Cambio del 20-dic-2026, plan «Cada
migración dice para qué base es», D2 y D9: antes había una sola base.)

Hay una sola excepción: corregir una migración aceptada que **nunca llegó a
una base real y que no se puede aplicar**. Que no se puede aplicar lo demuestra
una corrida contra la base real que falló en ella, con su transacción deshecha
entera, o el ensayo en una base como la de Supabase. Agregar otro archivo no
sirve, porque el que falla va antes y seguiría fallando. Se corrige el archivo
y se vuelve a sellar con `npm run candado -- --rehacer archivo.sql`. El cambio
de huella se anota en `migraciones.correcciones.json`, en la misma solicitud:
qué archivo, la huella de antes y la de después, la fecha, el motivo y quién lo
aprobó. En el monorepo nuevo cada base tiene sus correcciones, y el cambio se
anota en las de cada base que recibe el archivo: uno de lo ya despachado o
uno común, en `migraciones.correcciones.json` y en
`migraciones-gestion.correcciones.json`. (Cambio del 20-dic-2026, D2.) Las correcciones solo se agregan y las aprueba un administrador del
repositorio (`06-antes-de-unir.md`, «Quién aprueba»). Antes de aprobar una,
corre «Migraciones a la base real» con «solo mirar» y
confirma que el archivo aparece como «se aplicaría», es decir, que la base real
no lo tiene. La revisión automática (CT-01) acepta solo el cambio de huella
exacto que anota una corrección nueva de esa misma solicitud: una corrección
ya unida no vuelve a servir. Si una base real tuviera aplicada la versión de
antes, el migrador se niega a seguir, porque compara cada huella aplicada con
la del archivo. (Cambio del 27-nov-2026: la primera corrida contra la base
real falló, porque en Supabase quien migra no es superusuario.)

### Afuera de los negocios

**BD-16. Afuera de los negocios viven solo las tablas de dos listas cerradas.**
El plano de control (las tablas de clase `control`) es lo único que no es de
ningún negocio: las cuentas, el índice de accesos, la lista de en qué celda vive
cada negocio y con qué nombre se muestra (`control.negocio`, decisión 14 de
identidad: así la persona elige a qué negocio entra sin abrir ninguno; es una
copia del nombre de `nucleo.tenant`, que `fundar_negocio` escribe en la misma
transacción), la llave del portero y la marca que el portero traba al abrir
un negocio (`portero.marca`, sin filas) y los permisos de alta que anotan «Abra su negocio» y, desde la etapa 1 de la comunidad, «Entrar a la comunidad»
para que el gancho de Supabase Auth deje crear la cuenta (`control.alta_permitida`,
solo la huella del correo y su vencimiento) y el registro de las migraciones
que el migrador aplicó a la base, con su huella (`control.migracion_aplicada`,
que solo se anexa) y lo usado de cada cupo compartido de intentos y de permisos
de alta, por la huella de su clave y por ventana (`control.cupo_usado`: la IP, el
correo o la sesión que se cuentan no tienen negocio todavía) y lo
reservado de la comunidad, que la aplicación no lee: quién participa, lo
publicado sin firma, las marcas de «Me sirvió» y el texto de lo retirado
(`comunidad.participante`, `comunidad.sin_firma`, `comunidad.marca`,
`comunidad.marca_en_hilo` y `comunidad.texto_retirado`, desde la etapa 2), y lo
del perfil y cuántos comparten cada descripción (`comunidad.perfil_reservado` y
`comunidad.conteo_reservado`, desde la decisión g). Lo
que es de un negocio vive dentro del negocio, donde lo cuidan el aislamiento y
los sellos. La lista está en la configuración del verificador
(`tablasDeControl`). Una tabla de control que no figura en ella es una falta, y
el esquema `control` no guarda tablas de otra clase. Para agregar una se cambia
la lista con su porqué, y lo aprueba un administrador. (`control.negocio` entra el
26-nov-2026, con el tramo 3 de la identidad; `control.alta_permitida`, el mismo
día, con la barrera de altas, pendiente de la aprobación del fundador;
`control.migracion_aplicada`, el mismo día, con el camino de las migraciones,
también pendiente de su aprobación; `control.cupo_usado`, el 27-nov-2026, con
los cupos compartidos, pendiente de su aprobación; cuatro de la comunidad, el
28-nov-2026, aprobadas con la propuesta de la etapa 2, y
`comunidad.texto_retirado`, el mismo día, por la revisión de la primera
solicitud: así lo retirado deja de estar en lo que lee la aplicación. Pendiente
de su aprobación.)

La segunda lista es la de lo común (`tablasComunes`): las tablas de clase
`comun`, que son de todos y no de un negocio. Toda tabla común figura en ella y
vive en el esquema `comunidad`; una que no figure, o que viva en otro esquema,
es una falta, y una de la lista que no exista también. Entra a la lista con su
porqué, y lo aprueba un administrador. (Cambio del 27-nov-2026, etapa 1 de la
comunidad. El 28-nov-2026, con la etapa 2, entran `comunidad.aporte`,
`comunidad.respuesta_elegida`, `comunidad.hilo` y `comunidad.conteo_de_aporte`.
El 29-nov-2026, con la cuarta solicitud de la etapa 2, `comunidad.fuente`; y a
la lista de control, `comunidad.edicion` y `comunidad.copia_de_guia`, y con la
quinta, `comunidad.copia_de_las_guias`. Pendiente de su aprobación.)

En el monorepo nuevo, una tabla común vive en el esquema de su módulo, no
solo en `comunidad`, y ese módulo figura en la lista: la primera es
`empleo.aviso_publicado`, la cara pública de un aviso de Coddvisor Talento, sin
la dirección exacta y sin decir en su fila de qué negocio es. A la lista de
control entran, con la ola 5, `control.proveedor_cuenta`, `control.sesion`,
`control.verificacion`, `control.alta_permitida`, `control.equipo_coddvisor`,
`control.verificacion_negocio`, `control.revision_del_equipo`,
`control.reporte_de_aviso` y `control.olvido`, cada una con su porqué en
`../modulos/identidad.md` y `../modulos/empleo.md`. (Cambio del 6-dic-2026,
plan de Talento. Antes: toda tabla común vivía en `comunidad`, y la lista de
control no tenía tablas de Talento.)

Con R2 de Talento (7-dic-2026) entran a la lista de lo común
`empleo.opcion_publicada`, las opciones de sueldo de cada aviso visible, y a la
de control `control.segundo_paso`, `control.segundo_paso_dado` y
`control.lectura_del_equipo` (el código de app del equipo de Coddvisor y lo que
el equipo leyó de cada negocio) y `control.aviso_publicado_de`, que dice de qué
negocio es cada aviso público sin ponerlo en su fila. Su porqué está en
`../modulos/empleo.md`. Pendiente de la aprobación de un administrador.

Con R13 de Talento (11-dic-2026) entran a la lista de control
`control.rol_del_equipo` y `control.parte_del_rol_del_equipo`: los roles del
equipo de Coddvisor y qué parte del panel ve cada uno, con fecha. Son del plano
de control porque no son de ningún negocio, y porque `control.equipo_coddvisor`
apunta a ellos con una clave foránea y la regla de fronteras (RF-TAL-10) no deja
que una tabla de `control` apunte a una de `identidad`. La aplicación no lee
nada de ellas: solo las puertas. Su porqué está en
`../talento/rondas/r13-el-panel-del-equipo/plan.md`. Pendiente de la aprobación
de un administrador.

Con el acceso entre sistemas del equipo (11-dic-2026) entra a la lista de
control `control.sistema_del_equipo`: los sistemas de Coddvisor donde una
persona del equipo puede tener un rol (Talento y el sistema). Es del plano de
control porque no es de ningún negocio, y porque `control.equipo_coddvisor` y
`control.rol_del_equipo` apuntan a ella con una clave foránea, y la regla de
fronteras (RF-TAL-10) no deja que una tabla de `control` apunte a una de
`identidad`. La aplicación no lee nada de ella: solo las puertas. Su porqué está
en `../funciones/2026-12-10-acceso-entre-sistemas/plan.md`. Pendiente de la
aprobación de un administrador.

Con la espera de la app de códigos (RF-NEG-15, 24-dic-2026) entra a la lista de
control `control.prueba_de_quien_es`: cada vez que una persona vuelve a probar quién es
para anotar su app de códigos o pedir ayuda con ella, con solo identificadores y fechas.
Es del plano de control porque es de la cuenta y no de ningún negocio, y porque apunta a
`control.cuenta`, `control.sesion` y `control.segundo_paso`. La aplicación no lee nada de
ella: solo las puertas. Lleva sellos sin quién, igual que desde ahora
`control.segundo_paso` (excepción a BD-09): la persona ya está en `cuenta_id`, la única
columna que habrá que vaciar pasados los años. Vaciarla llega con la solicitud 7 (T62). Vive solo en la base pública. Su porqué está en
`../funciones/2026-12-23-estrenar-el-segundo-paso/plan.md`. Pendiente de la aprobación de
un administrador.

Con el pedido de acceso entre sistemas (T4 a T6, 11-dic-2026) entran a la lista de
control `control.pedido_de_acceso` (cada pedido y su ciclo de vida),
`control.anotacion_del_equipo` (un libro: quién pidió, decidió, respondió o
suspendió, solo con identificadores) y `control.operacion_del_equipo` (el número
de operación de cada pedido, para que repetirlo dé lo mismo). Son del plano de
control porque no son de ningún negocio. La aplicación no lee nada de ellas:
solo las puertas. Las dos que solo se anexan cambian en una sola cosa:
pasados los años de `identidad.anos_de_retencion_del_equipo` se vacía la
persona (`actor_id` y `cuenta_id`), nada más. El ciclo del pedido lo cierra la
base y no solo cada puerta: un solo camino de `situacion`, el rol dado entre los
que se ofrecen por pedido, y un acceso por pedido que es de la misma persona,
del sistema destino y del rol dado. Su porqué está en
`../funciones/2026-12-10-acceso-entre-sistemas/plan.md`. Pendiente de la
aprobación de un administrador.

Con la invitación al equipo de Coddvisor (R44 de Talento, T1 y T2, 23-dic-2026)
entran a la lista de control `control.invitacion_al_equipo` (a quién se invitó y
con qué rol; el correo y el nombre viven solo mientras espera),
`control.nombre_del_equipo` (cada nombre con que se mostró a una persona),
`control.cambio_del_equipo` (el historial, un libro que solo lleva
identificadores) y `control.envio_de_correo` (la bandeja de los correos por
mandar, sin el correo ni el enlace). Son del plano de control porque no son de
ningún negocio. La aplicación no lee nada de ellas: solo las puertas de
`identidad` (28-dic-2026; `../modulos/identidad.md`, «El equipo de Coddvisor se invita
desde el panel»). Excepción a BD-09: sus sellos, y los que suman
`control.equipo_coddvisor` y `control.operacion_del_equipo`, no dicen quién. El quién vive solo en el historial,
donde se vacía pasados los años de `identidad.anos_de_retencion_del_equipo`; en
los sellos quedaría para siempre. Los pone `control.sellar_sin_quien`. Su porqué
está en `../talento/rondas/r44-el-equipo-se-invita/plan.md`, decisiones 1, 2 y 6.
Pendiente de la aprobación de un administrador.

Con «Entrar con Google» (12-dic-2026) entra a la lista de control
`control.sistema_del_negocio`: qué negocio tiene qué sistema, desde cuándo y
quién se lo dio, sin períodos cruzados. El acceso al sistema es del negocio y no
de la cuenta (RF-NEG-01), y lo da el equipo de Coddvisor: no es de ningún
negocio. El portero la lee en cada pedido, porque la llave con que abre dice de
qué sistema es. La aplicación no la lee ni la escribe: solo el portero y las
puertas de identidad. Su porqué está en
`../funciones/2026-12-12-entrar-con-google/plan.md`, decisión 1. Pendiente de la
aprobación de un administrador. Con la misma función entra
`control.entrada_por_dia`: cuántas entradas a cada sistema terminaron en cada
resultado, por día. No es de un negocio ni de una persona: solo suma, y sus
sellos de quién quedan siempre vacíos, como los de `control.visita_por_hora`.
Excepción a BD-09: sus sellos de cuándo guardan solo el día, sin la hora, para
que no digan cuándo entró alguien.
La escribe `identidad.contar_entrada`, con el rol de Better Auth; la aplicación
no la lee. Pendiente de la aprobación de un administrador.

Con R3 de Talento (7-dic-2026) entran a la lista de control
`control.postulacion_vista` (cada lectura de una postulación por un negocio,
que solo se anexa y cuenta las lecturas del día), `control.olvido` (el resumen
de cada cuenta olvidada, para volver a olvidarla al restaurar una copia) y
`control.membresia_de_cuenta` (la copia de en qué negocios tiene membresía cada
cuenta, que escribe un disparador de `identidad.membresia`: la seguridad por
fila esconde las de otros negocios, y postular y olvidar necesitan saber si la
cuenta es integrante sin abrir cada negocio). En el monorepo nuevo la lista es
`TABLAS_DE_CONTROL`, en `paquetes/base/verificador.ts`, junto con el registro
de tablas del núcleo. Pendiente de la aprobación de un administrador.

Con R21 de Talento (T29, 24-dic-2026) `control.olvido` dice además qué se
olvidó, una cuenta o un local, y pasa a la lista de las tablas de control que
solo se anexan (`TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN`, en
`paquetes/base/verificador.ts`), con `control.migracion_aplicada` y el registro
de tablas: su `estado` es siempre `activo` y sus dos candados están siempre
encendidos. Si una fila se pudiera cambiar, borrar o apagar, restaurar una copia
devolvería a quien pidió que lo olvidaran, y nadie lo notaría. Pendiente de la
aprobación de un administrador.

Con la cuarta solicitud de R21 de Talento (T53, 28-dic-2026) entra a la lista de
control, y a la de las que solo se anexan, `control.acceso_retirado`: cada vez que
una fila dejó de dar acceso a los datos de quienes postulan, o de dejar que un
negocio les escriba, por la huella de su id, cómo quedó y el día. No es de un
negocio ni de una persona: junta lo de las membresías, el equipo de Coddvisor, las
postulaciones, las entrevistas y los bloqueos. Hace falta porque una copia
restaurada devuelve también ese acceso, y nada más dice cuál se quitó después de
tomarla. Su huella es un dato personal seudónimo y lleva sus estadísticas en 0,
como la de `control.olvido`. La escriben las puertas de identidad y las de empleo;
la aplicación no la lee. Su porqué está en
`../talento/rondas/r21-la-apertura/plan.md`, decisión 25. Pendiente de la
aprobación de un administrador. Con la solicitud 11 de R21 (T110, 29-dic-2026) la
tabla anota también lo que el equipo de Coddvisor le quitó a un negocio: un aviso
que retiró y la dirección de un local que dejó de dar por verificada. La huella de
un aviso no lo esconde, porque su id es público; por eso la entrada no dice el
motivo, que quedaría para siempre en la lista de afuera (decisiones 26 y 27 del
mismo plan).

Con R4 de Talento (decisiones de la fundadora del 7-dic-2026) entra a la lista
de control `control.cancelacion_del_negocio`: cada entrevista ya aceptada que
un negocio canceló, sin datos de la persona y que solo se anexa. De ahí sale la
cuenta que lleva al negocio a la cola del equipo sin recorrer sus
postulaciones, que son de la persona. Su porqué está en `../modulos/empleo.md`.
Pendiente de la aprobación de un administrador.

Con R5 de Talento (7-dic-2026) entran a la lista de control
`control.reporte_de_aviso` (ya nombrada con el plan de Talento: cada reporte
de un aviso, con su motivo de la lista cerrada, sin IP ni texto libre, que
solo se anexa y cuya cuenta solo se vacía) y `control.reportes_del_dia` (los
reportes de un aviso que llegaron pasado el tope del día, que solo se
cuentan por motivo, sin cuenta). Su porqué está en `../modulos/empleo.md`.
Pendiente de la aprobación de un administrador. Con la revisión adversaria
de R5 entran además `control.reporte_contado_de_cuenta` (la cuenta y la hora
de lo que solo se contó, para que cuente en el tope de la cuenta, y que se
vacía pasado el día; desde el 23-dic-2026, también el número del pedido, para no
contarlo dos veces) y `control.intento_de_revisar_ruc` (cuándo el trabajo
planeó por última vez consultar el RUC de cada negocio, para que uno que no
se puede consultar no tape a los demás). Pendiente de la aprobación de un
administrador.

Con R13 de Talento (11-dic-2026), además, `control.lectura_del_equipo` anota también la lista de negocios y cada
decisión del equipo, sigue solo anexándose y su cuenta, como la de
`control.reporte_de_aviso`, solo se vacía: pasados los años de
`talento.anios_con_nombre_en_lo_anotado` (2 de fábrica), la fila sigue sin
quién (el plan de R13, decisión 4). La base lo hace cumplir: lo anotado
nace con quién y su cuenta no se vacía antes de ese plazo, y lo mismo vale
para quién resolvió cada caso de `control.revision_del_equipo`. Excepción a
BD-09: los sellos de `control.lectura_del_equipo` no repiten a la persona
(`creado_por` y `actualizado_por` quedan vacíos), porque si la repitieran el
nombre seguiría ahí al vaciar la cuenta. Por lo mismo, lo que el equipo
escribe en las tablas del negocio al resolver un caso se firma sin cuenta,
como el sistema. (Revisión adversaria de R13, 11-dic-2026.)

Con R39 de Talento (23-dic-2026) entra a la lista de control
`control.mensaje_a_coddvisor`: lo que alguien con cuenta le escribió a Coddvisor
desde «Mi cuenta» (RF-TAL-47). Es de Coddvisor y no de un negocio, y la
aplicación no la lee: el equipo la lee por una puerta que anota la lectura en
`control.lectura_del_equipo`, que desde aquí nombra también el mensaje. Lo
personal es la cuenta y el texto, que se vacían al olvidar a la persona y a su
plazo. No es de la clase `persona`, porque esa clase le abriría al equipo una
puerta sin negocio a lo de quien busca trabajo (plan de R39, decisión 2).
Excepción a BD-09: sus sellos no repiten a la persona. Pendiente de la
aprobación de un administrador.

Con R46 de Talento (28-dic-2026) entra a la lista de control
`control.cambio_de_ficha`: el nombre o la frase nuevos de un negocio que el
equipo de Coddvisor ya aprobó, mientras esperan su lectura, y cómo terminó cada
uno (RF-TAL-54). La aplicación no la lee: lo que espera no se puede mostrar en
ningún otro sitio por error. El negocio lee el suyo por la puerta de su ficha, y
el equipo, por una que anota la lectura en `control.lectura_del_equipo`, que
desde aquí nombra también el cambio. Uno solo espera por negocio, y resuelto
solo se vacía su texto, a su plazo o al olvidar (plan de R46, decisión 1).
Pendiente de la aprobación de un administrador.

Con R58 de Talento (30-dic-2026) entra a la lista de control
`control.respuesta_del_negocio`: qué parte de quienes postularon a un negocio
recibió respuesta a tiempo y en cuántos días, una fila por negocio. La cifra la
pone solo el trabajo de cada día, y borrar la dirección la vacía (RF-TAL-65). La aplicación no la lee porque, con un
RUC de persona, el número es un dato de su dueño y permitiría unir sus avisos:
el público lo pide por una puerta que lo quita. No guarda cuántas personas (plan
de R58, decisión 1). Pendiente de la aprobación de un administrador.

Con la solicitud 2 de R13 (11-dic-2026) entra a la lista de control
`control.visita_por_hora`: cuántas visitas tuvo Talento en cada hora del día
del país, por tipo de página, origen y equipo. No es de un negocio ni de una
persona, solo suma y no guarda a quién ni qué aviso; la escribe la puerta que
anota cada visita y la leen las cifras del equipo. Su porqué está en el plan de
R13, decisión 1. Pendiente de la aprobación de un administrador. Excepción a
BD-09: sus sellos guardan solo la hora, sin minutos ni quién, porque con una
sola visita en la hora el instante del sello sería el de esa visita y se
podría cruzar con los registros del servidor. (Revisión adversaria de la
solicitud 2 de R13, 11-dic-2026.)

Con la primera entrevista por llamada (decisión de la fundadora del
12-dic-2026, R15 de Talento) entra a la lista de control
`control.direccion_verificada`: cada marca del equipo de Coddvisor sobre la
dirección de un local, con la huella de la dirección y no la dirección, que
solo se anexa y en la que manda la última. La huella va firmada con el secreto
de la base y es `[personal]` (BD-17): sin el secreto, una lista de direcciones
no la confirma. Cambian solo dos cosas: quién marcó, que se vacía pasados los
años de lo anotado por el equipo, como en `control.lectura_del_equipo`, y la
huella, que se vacía una vez, con su fecha, cuando se borra la dirección del
local (RF-TAL-16). (Cambio del 24-dic-2026, R21 de Talento: antes, lo único que
cambiaba era quién marcó.) Una sola marca nace sin quién: la que vuelve a
quitar la dirección después de restaurar una copia, con la fuente
`al_restaurar` y solo si `control.acceso_retirado` dice que se había quitado.
(Cambio del 29-dic-2026, R21 de Talento.) No es
de un negocio: el negocio no la escribe ni la lee, y sin una marca vigente su
primera entrevista no es en el local. Su porqué está en `../talento/propuestas/talento.md`, «Lo que se decidió
el 12 de diciembre de 2026: la primera entrevista». Pendiente de la aprobación
de un administrador.

Con la solicitud 4 de R9 (T33, 15-dic-2026) entra a la lista de control
`control.migracion_aplicada` en el monorepo nuevo: el registro de las
migraciones que `paquetes/base/migrar.ts` aplicó a una base real, con su
huella. Ya figuraba en la lista del sistema; aquí se vuelve a pedir porque la
lista del monorepo nuevo es otra (`TABLAS_DE_CONTROL` del verificador). No es
de un negocio ni de una persona, solo la escribe quien migra y nadie más la
lee. Solo se anexa, como un libro: ni quien migra edita, borra ni vacía una
fila. Su porqué está en el plan de R9, decisión 11. Pendiente de la
aprobación de un administrador.

Con R9 de Talento (16-dic-2026) entran a la lista de control
`control.padron_bloque` y `control.padron_carga`: el padrón de identificadores
tributarios de cada país, como un mapa de 2 bits por número, y el registro de
sus cargas. No son de ningún negocio y la aplicación no los lee: pregunta por
un número con `nucleo.situacion_en_padron`. Los escribe la carga de cada día
con el rol `coddvisor_padron`, que solo ejecuta sus funciones. El mapa es
`[personal]` (BD-17): en el tramo de las personas naturales cada número es el
de una. La copia propia de cada noche (por construir) no debe llevar sus datos; la
copia diaria del proveedor sí los incluye. Su porqué está en el plan de
R9, decisiones 7, 8 y 10. Pendiente de la aprobación de un administrador.

Con R29 de Talento (22-dic-2026) entra a la lista de control
`control.correccion_del_identificador`: cada corrección del identificador de
un negocio, con quién, cuándo, el anterior y el nuevo (los dos `[personal]`).
Solo se anexa. Una consulta anterior a la última corrección no vale para
publicar. Vive solo en la base pública. El rol `coddvisor_padron` pide además
los identificadores de las empresas con negocio y anota su razón social, por
dos funciones; nunca los de una persona natural. El tope de negocios que abre
una cuenta es una fila de `identidad.regla`, así que la versión de
`identidad.abrir_negocio` que lo cuenta vive también solo en la base pública:
en la del ERP nadie registra un negocio. Su porqué está en el plan de R29,
decisiones 2, 3 y 4.

Con R47 de Talento (24-dic-2026) entra a la lista de control
`control.codigo_de_entrada`: cada código pedido para entrar con el correo
(RF-TAL-55). Es de las cuentas y no de un negocio, y quien lo pide todavía no es
nadie. Guarda la huella del correo, la de la conexión (las dos `[personal]`) y el
resumen del código (`[sensible]`), y nunca el correo, el código, el nombre ni la
dirección de internet. No la leen ni la escriben la aplicación, Better Auth ni los
trabajos: solo las puertas de identidad. De sus filas salen los topes. También
dice qué sesión abrió (`sesion_id`), para que repetir la operación no deje dos:
por ahí se llega a la cuenta, así que se vacía con lo demás, junto con la hora en
que se acertó. La huella de la conexión se vacía en la primera limpieza desde que
cumple un día, y lo demás, a los 30 días o al olvidar a la persona. Vive solo en la base pública. Excepción a BD-09: sus sellos no dicen
quién (`creado_por` y `actualizado_por` quedan vacíos, y una regla lo exige). Su
porqué está en `../talento/rondas/r47-entrar-con-el-correo/plan.md`, decisiones 1,
2 y 6. Pendiente de la aprobación de un administrador.

Con R34 de Talento (28-dic-2026) entra a la lista de control
`control.version_del_caso`: qué versiones de su aviso tocaron los reportes de un
caso, para que el equipo lea lo que se reportó aunque el negocio lo haya borrado
(RF-TAL-17). Es del plano de control porque dice que alguien reportó, y el
negocio no debe saberlo. Solo se anexa, con los candados de un libro
(`TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN`). Vive solo en la base pública: la
escriben y la leen las puertas de Talento, y la aplicación no. Excepción a BD-09:
sus sellos guardan solo el día y nunca una cuenta, y dos reglas lo exigen. Con la
hora, cualquier copia de los datos se podría juntar con
`control.reporte_contado_de_cuenta` y decir quién reportó qué. Tampoco lleva una
clave hacia `empleo.aviso_version`: marcaría una fila que el negocio lee. Su
porqué está en
`../talento/rondas/r34-cerrar-no-evita-el-retiro/plan.md`, decisión 6. Pendiente
de la aprobación de un administrador.

**Cada base, su plano de control.** En el monorepo nuevo las listas cerradas
del verificador (`TABLAS_DE_CONTROL`, `CONTROL_QUE_APUNTA_FUERA` y
`APERTURAS_SIN_NEGOCIO`, en `paquetes/base/verificador.ts`) siguen siendo una
sola, y cada base las cumple solo en lo que existe en ella según la regla 6 de
BD-15 (`revisarCatalogo(consultar, base)`). La base pública lleva todo su plano
de control. La del ERP lleva lo común, que empieza por el registro de los
cambios aplicados (`control.migracion_aplicada`, donde su migrador anota cada
archivo desde el primero) y sigue con el registro de tablas; y lo de las
cuentas, que llega vacío con lo ya despachado. No lleva las tablas de control
de Talento: el retiro le quita 13 (BD-15), y las que nacieron después,
`control.mensaje_a_coddvisor`, `control.cambio_de_ficha`,
`control.acceso_retirado`, `control.version_del_caso` y
`control.respuesta_del_negocio`, nunca llegaron a ella.
Las reglas son las mismas
en las dos, y el verificador da cero faltas en cada una
(`paquetes/base/pruebas/verificador-por-base.test.ts`). Qué tablas de las
cuentas serán una copia en la base del ERP lo decide la ficha, en el paso 12
de `../propuestas/bases-por-producto.md`. (Cambio del 20-dic-2026, plan «Cada
migración dice para qué base es», D8: antes había una sola base y el
verificador revisaba solo esa.)

Con R50 de Talento (23-dic-2026) entra a la lista de control
`control.entrada_sin_codigo`: qué partes del panel del equipo se abren entrando
con Google, sin el código de la app, por cuántas horas y desde cuándo hasta
cuándo. Es del plano de control porque dice quién entra al panel de Coddvisor y
no es de ningún negocio. Vive solo en la base pública, y la aplicación no la lee
ni la escribe: la lee la puerta `identidad.partes_de_la_entrada`, y cada fila la
pone y la cierra una migración. La base no deja anotar una parte que dé accesos.
Su porqué está en `../talento/rondas/r50-revisar-sin-el-codigo/plan.md`,
decisión 3. Pendiente de la aprobación de un administrador.

**BD-17. Los datos personales no dejan rastro en los resúmenes de la base.**
La base guarda resúmenes de cada columna (los valores más frecuentes, los
rangos) para planear las consultas, y los guarda mezclando a todos los
clientes. Por ahí se podrían ver correos o nombres de otro negocio. Toda
columna marcada `[personal]` o `[sensible]` se crea con `SET STATISTICS 0`.
En una tabla que tenga una de esas columnas, además, toda expresión de todo
índice lleva `SET STATISTICS 0` (`ALTER INDEX ... ALTER COLUMN n SET STATISTICS 0`),
y no se crean estadísticas extendidas. Antes se miraba solo lo que el catálogo
liga a la columna personal, y una expresión que toma la fila entera
(`create index ... ((cuenta))`) no queda ligada a ninguna columna: guardaba
resúmenes del correo sin que la revisión lo viera. Ahora la revisión no intenta
saber qué expresión usa qué columna. (Cambio del 26-nov-2026, auditoría de
seguridad de la identidad.) Lo que esto no cierra, y se acepta: la base igual
deja estimar cuántas filas tiene otro negocio.

`SET STATISTICS 0` no borra el resumen que ya existe: solo deja de rehacerlo.
Una columna que se marca personal después de nacer, y que la base quizá ya
resumió, pierde su resumen en la misma migración que la marca: se cambia a su
mismo tipo (`ALTER COLUMN x TYPE text, ALTER COLUMN x SET STATISTICS 0`). En
PostgreSQL 17 eso borra su fila de `pg_statistic` sin reescribir la tabla ni
rehacer sus índices, y lo puede hacer el dueño de la tabla, sin superusuario.
Pero traba la tabla mientras vuelve a comprobar, fila por fila, cada regla de
esa columna: la migración fija su `lock_timeout`. El candado lo lee como un
cambio de tipo, así que la migración empieza con `-- contraer:` y su motivo,
aunque no quita nada. `marcas-sin-resumen.test.ts` lo comprueba en PGlite, y
su carrera, en la imagen de Supabase. Por eso la marca va desde que la columna
nace: después cuesta una migración que traba la tabla. (Cambio del
11-dic-2026: lo encontró la revisión de
`../propuestas/borrar-las-cuentas-de-la-entrada-vieja.md`. Cambio del
23-dic-2026: R21 midió cómo vaciar el resumen sin superusuario; antes decía
que el resumen viejo quedaba hasta PostgreSQL 18 o hasta que lo borrara un
superusuario.)

### Estado de cada fila

**BD-18. Toda tabla lleva su `estado`, y en un libro siempre es `activo`.**
Toda tabla registrada, de cualquier clase, tiene la columna `estado`: `text`,
no nula, con `'activo'` como valor inicial y una sola regla, que acepta
`activo`, `inactivo` o `eliminado`. En un libro la regla acepta solo `activo`.
Si la tabla tiene `archivado_en`, otra regla impide que una fila archivada
siga `activo`. La columna la pone `nucleo.preparar_tabla` (a través de
`nucleo.poner_estado`), así que nadie la escribe a mano.

Por qué: hasta ahora cada tabla decía a su manera si algo seguía en uso
(`archivado_en`, `retirado_en`, `olvidado_en`, una columna `estado` con otros
valores). Así, cada pantalla y cada reporte tendría que saber la manera de
cada tabla, y alguno se equivocaría. Con una sola columna que significa lo
mismo en todas, la regla es una: el sistema muestra lo que no está
`eliminado` y los reportes cuentan solo lo `activo`. Eliminar sigue siendo no
borrar: la fila queda, con su estado.

`estado` no se usa para otra cosa. El ciclo de vida de algo, con sus propios
pasos (una membresía pendiente, activa o de baja; un documento emitido o
anulado), va en otra columna, `situacion`. Una tabla cuya columna `estado`
acepta otros valores es una falta. Quién creó y modificó cada fila, y cuándo,
lo siguen poniendo los sellos (BD-09).

La migración que trae la regla le puso `estado` a las tablas que ya existían:
`inactivo` a lo archivado, `eliminado` al perfil olvidado y `activo` a lo
demás. Lo retirado y lo anulado de la comunidad (`retirado_en`, `anulado_en`)
todavía no pasa a `eliminado`, y las lecturas todavía miran `archivado_en`;
las dos cosas quedan para una solicitud aparte. (Cambio del 2-dic-2026,
decisión de la fundadora en la revisión de las reglas. Pendiente de
aprobación.)

**Olvidar a una persona es vaciar.** Cuando su dato ya no tiene finalidad (la
Ley 29733 pide guardarlo solo ese tiempo), sus columnas `[personal]` quedan
vacías y la fila queda `eliminado`. Una regla de la tabla ata lo vacío a
`eliminado`, para que nada quede vacío a medias, y un disparador
(`olvidado_no_cambia`, CV004) no deja que una fila olvidada vuelva a tener
datos ni a estar activa: solo admite vaciarse más. Lo que queda
(identificadores, fechas, códigos) no dice quién era, y lo que nombra la fila
no falla. Es lo que ya hacían `comunidad.olvidar_perfil` y la clase `persona`.
En un libro se vacía la columna y la fila sigue `activo` (BD-10); otro
disparador (CV005) impide anexar una fila que nazca vacía.

En el monorepo nuevo, el local de un negocio también se olvida: su única
persona, que ya pidió que la olviden, borra la dirección (RF-TAL-16). Quedan
vacíos el nombre, la dirección, el distrito y su código, con la fecha en
`olvidado_en`, y la misma regla y el mismo disparador (CV004) valen para él. Una
excepción a la vista: las palabras del enlace de un aviso
(`empleo.direccion_de_aviso.palabras`), que llevan el distrito, se vacían y la
fila sigue `activo`, porque el enlace tiene que seguir abriendo por su código
(RF-TAL-31). Un disparador deja cambiar solo eso, y solo a vacío. (Cambio del
24-dic-2026, plan de R21 de Talento, decisiones 17 y 20.)

**Las huellas vencidas se borran.** En `control.cupo_usado` y
`control.alta_permitida` cada fila es entera la huella de una persona (una IP,
un correo), y la huella es su clave: no se puede vaciar. Pasada su ventana no
cuenta para nada ni explica ningún número, así que se borra. Es la única
excepción a esta regla en las tablas de Coddvisor, y solo en esas dos tablas.
Hoy las borra una migración de olvido (BD-15); cuando las borre un trabajo de
fondo, esta regla cambia con él para decirlo. Las cuentas de Supabase Auth no
son tablas de Coddvisor: al olvidar a la persona se borran enteras. (Cambio del
11-dic-2026, `../propuestas/borrar-las-cuentas-de-la-entrada-vieja.md`.)

## Reglas que revisa una persona

No todo se puede revisar con un programa. Quien revisa un cambio pregunta:

1. **¿Qué pasa con un millón de filas?** Ninguna consulta trae una lista sin
   límite. Las listas se recorren por cursor, no por número de página.
2. **¿Es una lista que el negocio puede ampliar?** Entonces es una tabla de
   catálogo. Si el programa tiene que entender cada valor uno por uno (la
   situación de un documento, en su columna `situacion`), es `text` con
   `CHECK`.
3. **¿El saldo se calcula o se guarda?** Los saldos se guardan como una
   proyección que se actualiza en la misma transacción que el movimiento, y
   se pueden reconstruir desde el libro.
4. **¿La operación se puede repetir sin daño?** Toda escritura que llega de
   fuera lleva un identificador de operación único por cliente.
5. **¿Lo propio de un cliente va en columnas nuevas?** No. Va en un campo
   `campos_propios` validado contra su definición. Lo fiscal y lo que se
   filtra o se suma va en columnas con tipo.
6. **¿La tabla va en la base de su producto?** Desde el 20-dic-2026 lo revisa
   la máquina: es la regla 6 de BD-15, «La regla 6: cada tabla va en la base de
   su producto». A quien revisa le queda lo que la máquina no ve: que un esquema
   nuevo tenga en `paquetes/base/destinos.ts` el dueño que escribe sus filas, y
   que una función común no lea una columna que existe en una sola base.
   (Cambio del 20-dic-2026, plan «Cada migración dice para qué base es»: antes
   la respondía entera una persona, porque la cadena de
   `paquetes/base/migraciones/` era una sola, y ninguna migración ni siembra
   nueva podía crear ni llenar una tabla del ERP.)

## Lo que todavía no existe

Los cimientos no cierran estas piezas. Cada una llega con su documento:

| Pieza | Depende de |
|---|---|
| Invitar a un correo que todavía no tiene cuenta, con su enlace de un solo uso | Tramo 3 de la identidad (decisión 10) |
| El acceso de emergencia: otra forma del portero, de un solo negocio, de solo lectura, de 4 horas como máximo y aprobada por dos personas de Coddvisor con segundo paso | Que Coddvisor tenga dos personas para aprobarlo (decisión 12). Hasta entonces no existe |
| La puerta con que el dueño aprueba un pedido de soporte, su membresía temporal y el permiso de escribir (`identidad.soporte_puede_escribir`, que hoy no tiene ningún rol) | Panel del soporte (decisión 12) |
| La tarea anotada de la que nace cada trabajo automático, y que el portero compruebe que el negocio firmado es el de esa tarea. Trae un propósito nuevo, con el id de la tarea en la firma, y el programa de los trabajos cambia su firma | Primer trabajo de fondo (decisión 7) |
| La tabla de cajas, a la que apunten la caja del contexto y la de cada entrada. Y si el sello guarda también la caja (hoy guarda solo `actor_actual()`, así que una fila escrita desde la caja no se distingue de una escrita desde el panel): se decide antes de crear la primera tabla de la caja, porque un libro no se corrige hacia atrás | Contrato de la caja, al publicarse (decisiones 6 y 11) |
| Cuánto se guardan las entradas (al menos dos años, como dato) y los intentos fallidos (`control.intento`) | Conservación de datos y propuesta de identidad, decisiones 13 y 14 |
| La fase 2 del segundo paso para lo grave: la espera después de la primera app (como dato), el factor con que se escribió el código, el gancho de Supabase que anota las apps (con su prueba en un proyecto de pruebas), volver a entrar con Google antes de inscribir la app, los códigos de respaldo y la recuperación de la cuenta. Y lo que dejó la revisión de seguridad: el código reciente para lo grave, las formas de entrar aceptadas por cuenta (y cambiar el correo), un aviso para el dueño que queda afuera, el gancho que falla abierto para entrar y cerrado para lo grave, el freno de volver a entrar dentro del gancho, los códigos probados directo en Supabase y las otras acciones graves con su fila en `identidad.permiso.es_grave`. Quitar `identidad.rol.requiere_dos_pasos` del dueño no hace falta: ya está en falso | Antes de la primera ruta del servicio que llame a `identidad.invitar`, `identidad.cambiar_estado`, `identidad.dar_asignacion` o `identidad.archivar_asignacion` (decisión 8 ter de identidad; `aplicaciones/servicio/pruebas/lo-grave.test.ts`) |
| Que pasarse del cupo de códigos fallidos cierre la sesión aal1. Los cupos compartidos ya cuentan en la base, para todas las copias del servicio, por IP, por correo y por cuenta (`control.cupo_usado`, con sus topes como datos en `identidad.tope_de_cupo`; cupos compartidos, 27-nov-2026). Los códigos se cuentan por cuenta, en todas sus sesiones: renovar el pase o entrar otra vez no da intentos nuevos | Proveedor de cuentas real y `control.intento` (decisiones 13 y 14) |
| Revocar todos los pases de una cuenta (cambiar la contraseña, suspender a alguien) con una puerta que fije `control.cuenta.pases_revocados_en`. Cerrar una sesión al salir ya existe (`control.sesion_cerrada`, tramo 3, parte 2) | Recuperar la contraseña y suspender membresías (decisiones 5 y 9) |
| Archivar las filas de `control.sesion_cerrada` cuyo pase ya venció: solo importan una hora, y la tabla crece con cada salida | Primer trabajo de fondo (decisión 7) |
| Copiar el índice de accesos (su estado y la copia de los roles) con un trabajo que se puede repetir, en vez de en la misma transacción, y el trabajo que revisa que coincida con lo de adentro | Enrutador de celdas, cuando haya más de una |
| Confirmar en el proyecto real lo que la base en memoria no puede probar del controlador de Postgres: el portero y la limpieza detrás de Supavisor en modo transacción (la tabla temporal del contexto en una sesión que comparten varias conexiones), el cifrado con `sslmode=verify-full`, la contraseña de `coddvisor_entrada` y el usuario `coddvisor_entrada.<proyecto>`. La lista está en `sistema/supabase/LEEME.md`. El controlador ya existe (`aplicaciones/servicio/base/postgres.ts`, postgres.js), solo él lo importa (SV-02) y lo prueban `postgres.test.ts` y la prueba de la función contra la base en memoria detrás de un puerto que se comporta como el modo transacción | Primera base real (decisiones D27 y D30) y la contraseña de `coddvisor_entrada`, que pone el fundador |
| El enrutador de celdas para más de una celda, los intentos fallidos y los códigos de respaldo en el esquema `control` (los códigos de respaldo son también condición de la fase 2 de lo grave). La lista de en qué celda vive cada negocio ya existe (`control.negocio`, tramo 3, parte 1). Con más de una celda, antes de abrir la segunda, la anotación de la app de la cuenta (`control.cuenta.segundo_paso_anotado_en`) tiene que llegar a la celda: firmada en `portero.abrir_persona` o copiada como el índice. Mientras no llegue, el portero de esa celda pide `aal2` a toda cuenta cuya fila no tiene (falla cerrado), así que nadie entraría ahí con un solo paso | Propuesta de identidad, decisiones 13 y 14 |
| Auditoría por disparador y su partición por fecha | Primer módulo de negocio |
| Una clase de tabla para los saldos: los lee la aplicación y solo los escriben las funciones de los libros | Primer libro (tesorería o inventario) |
| Tablas de intercambio entre dos clientes, con regla de dos partes | Red entre negocios (después del primer alcance) |
| Identificador de operación (`op_id`) en las tablas. El contrato de la caja ya existe, en borrador, en `sistema/contratos/caja/` | Protocolo de sincronización (D12) |
| Campos propios y su definición | Módulo de configuración (D16) |
| Valores legales del Perú en `parametro_legal`, entre ellos los topes, categorías y tasas de cada régimen tributario, y la norma y la fecha legal de cada régimen (`nucleo.regimen_tributario.norma_fuente` está vacía, y su `vigente_desde`, 2017-01-01, es la fecha desde la que el sistema ofrece la opción, no el inicio legal), y la nota de la primera pregunta de «Abra su negocio» sobre qué comprobantes entrega cada régimen | Confirmación del contador asesor, con norma y fecha |
| El historial del régimen de una empresa (el perfil fiscal con vigencia): hoy `nucleo.empresa.regimen_codigo` guarda el que eligió al abrir | La primera pantalla que deje cambiar de régimen |
| Abrir un negocio con una cuenta real. Ya existen el proveedor real, el gancho que deja pasar solo las altas con Google cuyo correo pasó por «Abra su negocio» o, desde la etapa 1 de la comunidad, por «Entrar a la comunidad» (`ganchos.antes_de_crear_cuenta` y `control.alta_permitida`, que dice de qué botón vino cada permiso) y las rutas y las pantallas para pedir el correo de Google antes de ir a Google y para inscribir la app de códigos (`aplicaciones/oficina/entrar/abrir-con-google.html` y `app-de-codigos.html`). Falta: el alta con correo y su enlace de un solo uso (el programa aparte con la llave de administrador, que usa `POST /admin/users` y nunca `/invite`: según el código de GoTrue, las invitaciones pasan por el gancho y las altas del administrador no; se confirma en el proyecto de pruebas), y que el programa de administrador revise él mismo la prueba de que no es un robot (Supabase no la pide a `POST /admin/users`). La prueba (Cloudflare Turnstile) y los cupos compartidos de permisos y de altas por día ya existen (`sistema/supabase/turnstile.md`); el de negocios abiertos por cuenta lo pone `abrir_negocio`. La pantalla que pide el correo dice que use exactamente el de su cuenta de Google: el permiso se compara con la huella exacta, y Google devuelve el correo principal (sin los puntos o el googlemail.com que la persona pueda escribir). La primera cuenta, la del fundador, nace por una excepción única: la crea él en el panel sin confirmar y Google la confirma al unirse por «Abra su negocio» (decisión 10 de identidad, nota del 28-nov-2026; `sistema/supabase/LEEME.md`, «La primera cuenta, la del fundador») | Pantallas de «Abra su negocio» y programa de administrador (decisiones 8 bis y 10) |
| Aceptar una invitación entrando con Google, para alguien que todavía no tiene cuenta: el gancho la niega porque su correo no tiene un permiso de «Abra su negocio». La invitación tendrá que anotar su propio permiso (la huella del correo en `control.alta_permitida` o en una tabla hermana). La decisión 8 bis lo pone como condición: la barrera no está completa sin esto | Invitaciones (decisión 8 bis) |
| Cómo pasar a Supabase la IP de la persona sin la llave secreta (decisión 10). Y el camino directo a Supabase Auth con la clave pública, que no pasa por los cupos del servicio: su segundo paso admite 15 códigos por minuto por IP, sin poder cambiarlo (`sistema/supabase/LEEME.md`, «Lo que los cupos del servicio no cubren»). Que la función acepte solo pedidos del Worker ya existe (`aplicaciones/servicio/rutas/puerta.ts`) | Fundador, antes de abrir al público (`sistema/supabase/LEEME.md`) |
| Borrar los permisos de alta vencidos (`control.alta_permitida`): solo importan diez minutos, y son la huella de un correo (BD-18, «Las huellas vencidas se borran»). Los vencidos cuando corre `20261212010000_olvidar_las_cuentas_de_la_entrada_vieja.sql` los borra esa migración; desde el corte de `/api` del panel nadie anota otros | Primer trabajo de fondo (decisión 7), si alguien vuelve a anotarlos, y con él el cambio de BD-18 que lo deje borrar |
| Borrar las filas de `control.cupo_usado` cuya ventana ya venció: solo importan cinco minutos o un día, son la huella de una IP o de un correo, y la tabla crece con cada clave y cada ventana (BD-18). Las vencidas cuando corre esa misma migración las borra ella; las que todavía corrían ese día quedan por borrar | La migración de olvido que acompaña el retiro del aviso de privacidad (`../propuestas/borrar-las-cuentas-de-la-entrada-vieja.md`, sección 4), para las que quedaron. Si alguien vuelve a gastar cupos, el primer trabajo de fondo (decisión 7), y con él el cambio de BD-18 |
| Que cada rubro proponga sus plantillas (la tabla que une `configuracion.rubro` con `plantilla`) | La primera plantilla publicada (`molde-de-rubro.md`) |
| Las pantallas para escribir en la comunidad (preguntar, responder, «Me sirvió», elegir, retirar, lo sin firma y su enlace) y el código que firma esas puertas. Las páginas para leer, lo que leen y los textos de sus catálogos ya existen (`modulos/comunidad/`, `aplicaciones/servicio/comunidad/`). La tercera solicitud pasa siempre el perfil de la propia cuenta (de `comunidad.perfil_de_la_cuenta`), nunca uno que venga del pedido: dejar la comunidad y olvidar responden distinto con el perfil de otra cuenta, y eso diría quién pidió que la olviden | Tercera solicitud de la etapa 2 de la comunidad, con «Entrar a la comunidad» |
| Que comunidad.coddvisor.com llegue a las páginas. El repartidor ya la atiende en dos direcciones: guarda 60 segundos lo que es igual para todos, con la llave por ruta (`vista` y `desde` en el inicio y en cada espacio, `q` en `/buscar`, nada en lo demás), pone el tipo de cada página desde `x-coddvisor-tipo` (Supabase cambia el HTML a texto) y frena aparte `/buscar` (`sistema/herramientas/repartidor/LEEME.md`). Falta que la fundadora contrate el plan de Workers (lo decidió el 29-nov-2026), ponga en el entorno `base-real` de GitHub `CODDVISOR_COMUNIDAD_PAIS`, `CODDVISOR_COMUNIDAD_ORIGEN` (de ahí sacan la dirección de la comunidad el repartidor y el servicio) y `CODDVISOR_SITIO_ORIGEN`, y agregue el dominio al Worker. Sin el país, el servicio no atiende la comunidad; con algo mal escrito, tampoco, y lo deja en el registro, pero el `/api` de los negocios arranca igual | Los pasos de la fundadora antes de abrir para leer (comunidad-etapa-2.md, sección 20, y el paso 8 de la guía del repartidor) |
| Seguir con «Ver más» la búsqueda (sección 9 de comunidad-etapa-2.md) y las respuestas de un hilo después de sus topes (50 del primer nivel, la elegida y las que más sirvieron primero, y 3 debajo de cada una: como mucho 200 por página). Hoy la búsqueda muestra una página y dice si hay más, y el hilo dice que hay más | Su propia solicitud, antes de que una búsqueda o un hilo pasen de esos topes |
| La lista de páginas para los buscadores en varias partes (un índice de listas): hoy `/sitemap.xml` lleva las 5000 publicaciones más nuevas | Cuando la comunidad pase de 5000 publicaciones en circulación |
| Que la fundadora decida cómo firma quien publica en el espacio de su rubro o de su región (decisión h de comunidad-etapa-2.md). Hoy las páginas callan lo del negocio cuando el espacio diría algo que su descripción no dice (`modulos/comunidad/dominio/negocio.ts`) | Antes de abrir para escribir (tercera solicitud de la etapa 2) |
| Que el índice de los espacios muestre las regiones y «Oportunidades» (decisión i). La puerta deja publicar ahí y sus páginas existen, pero el índice muestra los temas y los rubros | Decisión de la fundadora, antes de abrir para escribir |
| La copia de las preguntas de las guías y las preguntas de ejemplo. Ya existen en la base `comunidad.cargar_del_equipo`, `comunidad.recibir_de_guia`, `comunidad.quitar_de_guia`, el catálogo de las guías con sus fechas, las ediciones y las fuentes. Ya existen también la función pública y paginada del sitio, con la marca del último cambio de cada pregunta, y en la base la fila que dice cuándo corre la copia y desde qué marca basta lo liviano (`comunidad.copia_de_las_guias`, con sus tres puertas). Y el servicio que copia: lo despierta el reloj del repartidor, copia cada pregunta en su transacción y quita lo que el sitio ya no publica solo después de leer la lista entera (`aplicaciones/servicio/comunidad/copia.ts`). Y las 94 preguntas de ejemplo, cargadas por la migración `20261129140000`, que arma `herramientas/comunidad/armar-carga.mjs ejemplos PE` desde el documento aprobado. Y en la página del hilo, «Sale de» con las guías de cada respuesta y el aviso de la respuesta vieja. No falta nada de esta fila | Hecho |
| Borrar el lazo de lo sin firma cuando vence su plazo legal (`comunidad.sin_firma.lazo_borrado_en` nace vacío) | Primer trabajo de fondo (decisión 7) y el plazo que fije el abogado (N7) |
| Los topes por día de lo que se publica, que en lo sin firma se aplicarán al salir en la tanda, y la confirmación de N4, que en lo sin firma vivirá en lo reservado | Etapa 4 de la comunidad |
| Mover en tandas los totales de «Me sirvió», las elecciones y los retiros firmados, para que su fila no diga a qué hora actuó cada quien. Hoy se mueven al momento | Etapa 4 de la comunidad |
| Que la descripción de lo firmado (`comunidad.descripcion_de`, etapa 1) se muestre con un escalón fijo, como el caso de lo sin firma | Su propia solicitud (revisión de la primera solicitud de la etapa 2) |
| Comprobar que ni la base ni el servicio guardan en sus registros los datos que reciben las puertas de la comunidad (los textos y las llaves de lo sin firma) | Segunda solicitud de la etapa 2 de la comunidad |
| Las pantallas de seguir, «Lo que sigo», los avisos, «Avisos por correo» y la página de baja, y que las páginas firmen con `comunidad.firma_a_la_vista`, la misma regla de «Lo que sigo» | Segunda solicitud de la etapa 3 |
| La pieza que manda el correo del día, la baja de un toque sin el freno por IP y la línea del panel del equipo. Las puertas de la base ya existen y nada las llama | Tercera solicitud de la etapa 3, después de que la fundadora cree el servicio de correo |
| Seguir en la comunidad la pregunta que alguien hizo en una guía (`/guia/<id>`), y retirarla desde el sitio. Reclamarla es seguirla desde la cuenta (decisión 3 de la etapa 3) | Cuarta solicitud de la etapa 3, y que la copia de las guías también retire |
| Cuánto se guardan los correos del día y las pruebas del consentimiento, y qué pasa con ellos al olvidar a la persona. Olvidar cambia su número del correo y no borra ninguna fila | El abogado, antes de abrir para escribir, y el primer trabajo de fondo |
| Anotar los rebotes y las quejas que avisa el servicio de correo | Cuando pase de 1 000 correos al día, o antes de cambiar a un servicio que lo pida |
| Recuperar por la cuenta el enlace de lo sin firma: no se hace (decisión 5 de la etapa 3). Ninguna puerta dice qué publicó sin firma una cuenta | — |
| Que la comunidad se entere cuando una cuenta se cierra: hoy su perfil sigue vivo hasta que el servicio lo archive u olvide. La identidad no usa a la comunidad, así que lo hará un trabajo que lea las cuentas cerradas | La puerta que cierre una cuenta (decisión 9 de identidad) y el primer trabajo de fondo (decisión 7) |
| El trabajo que compara la proyección de la descripción con los perfiles. Hoy `comunidad.reconstruir_conteo` la rehace, y la corre quien migra | Primer trabajo de fondo (decisión 7) |
| El botón «Entrar a la comunidad» y su ruta, que piden la prueba de que es una persona y gastan sus propios cupos (topes como filas de `identidad.tope_de_cupo`) antes de `identidad.permitir_alta_en_la_comunidad`. Y que abrir un negocio le pida a una cuenta nacida en la comunidad las mismas protecciones que «Abra su negocio» (comunidad-etapa-1.md: «Se rompe si...»); se prueba en el proyecto de pruebas | Etapa 2 de la comunidad |

Desde el 27-nov-2026 las migraciones llegan a la base real por un solo camino
(`sistema/herramientas/migrador/`: GitHub Actions al unir a `main`, en el entorno
protegido `base-real`, con la aprobación de un administrador). La región está elegida
(D30); el inventario y la lista de quién más trata los datos (D27) están en
[../propuestas/datos-personales.md](../propuestas/datos-personales.md), para
que un administrador los apruebe antes de abrir el registro al público. La primera
persona real es el fundador (decisión 10 de identidad, nota del 28-nov-2026).
