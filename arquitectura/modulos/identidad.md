# Módulo `identidad`: quién entra y qué puede hacer en cada negocio

Estado: **página antes del código** (6-dic-2026), como pide la skill `modulo`
y `../bases/05-modulos.md`, «Cuándo nace un módulo nuevo». Es el `identidad`
del monorepo nuevo (`modulos/identidad/`). Sale de
`../propuestas/identidad-y-membresia.md`, que sigue valiendo en lo que no
cambia aquí, y del plan para construir Coddvisor Talento como la ola 5
(`../propuestas/talento.md`, «Lo que se decidió el 6 de diciembre de 2026:
construir Talento de verdad»). El `identidad` de `sistema/` sigue igual hasta
que este lo reemplace.

Nace con la rebanada R1 de la ola 5. Lo que pide está en
`../requerimientos/RF-TAL.md` (RF-TAL-01, 02 y 18) y en
`../requerimientos/RF-NEG.md` (RF-NEG-01, 03, 04 y 05).

## Qué resuelve

- **Entrar.** Una persona tiene una sola cuenta para todo Coddvisor. En la
  ola 5 entra solo con Google.
- **La membresía.** A qué negocios puede entrar cada cuenta, con qué rol y en
  qué local.
- **El portero.** En cada pedido, abrir el negocio activo (o la persona, para
  lo suyo) con una firma del servidor, y revisar la membresía vigente.
- **Abrir un negocio.** Crear la empresa, el local y el dueño principal en una
  sola operación (RF-TAL-02).
- **El equipo de Coddvisor.** Quiénes del equipo leen la cola de revisión de
  Talento, fuera de todo negocio (decisión D4).

## De quién depende y quién depende de él

| Usa a | Para qué |
|---|---|
| `nucleo` | La cuenta (`control.cuenta`), el negocio (`nucleo.tenant`), la empresa y el local, y el contexto de la transacción (`nucleo.tenant_actual()`, `nucleo.actor_actual()` y `nucleo.cuenta_actual()`) |
| `configuracion` | Anotar el rubro y el plan del negocio que abre |

Lo usan `empleo` y los módulos de negocio que vengan. `identidad` no sabe que
`empleo` existe. Es la fila que ya tiene `../bases/05-modulos.md`.

## La cuenta es del núcleo; la lógica, de identidad

(Cambio del 6-dic-2026, a la vista en `../bases/05-modulos.md`, regla 2, y en
`../bases/02-base-de-datos.md`, BD-03.)

`control.cuenta` vive en la migración del núcleo (`paquetes/base`), no en la
de `identidad`. Toda tabla de todo módulo ya se refiere a una cuenta, empezando
por las columnas de quién creó y modificó cada fila (BD-09). Si la cuenta
fuera de `identidad`, esas referencias irían sin clave foránea y la integridad
quedaría en manos del programa. `identidad` sigue siendo la dueña de su
lógica: el alta, los proveedores, la sesión y la membresía.

## Sus tablas

En el núcleo (migración de `paquetes/base`):

| Tabla | Clase | Qué guarda |
|---|---|---|
| `control.cuenta` | `control` | La persona: su nombre y su correo (personales), su `estado` y su `situacion`. No guarda su identificador en el proveedor |

De `identidad`:

| Tabla | Clase | Qué guarda |
|---|---|---|
| `control.proveedor_cuenta` | `control` | La cuenta en cada proveedor. Única por proveedor e identificador en el proveedor: a la persona se la reconoce por ese identificador (el `sub` de Google), nunca por el correo. No guarda los tokens del proveedor |
| `control.sesion` | `control` | Las sesiones, con el token guardado resumido, su vencimiento y su cierre |
| `control.verificacion` | `control` | Las verificaciones de entrada (el estado y el código de PKCE): el identificador resumido, el valor en claro, de un solo uso y con vencimiento a los 10 minutos (vea «Lo que se decidió al construir R1») |
| `control.alta_permitida` | `control` | Quién puede crear una cuenta, con vigencia. Exige el correo verificado por el proveedor |
| `control.equipo_coddvisor` | `control` | Las personas del equipo de Coddvisor que leen la cola de Talento, con su rol del equipo y su vigencia. No es de ningún negocio y exige segundo paso. Se llama así para no confundirla con un integrante de un negocio |
| `identidad.rol`, `identidad.permiso`, `identidad.permiso_de_rol` | `catalogo` | Los cuatro roles de fábrica y sus permisos, con los dos de Talento (RF-NEG-05). El código pregunta por el permiso, nunca por el rol |
| `identidad.membresia` | `custodia` | La cuenta en un negocio. Su ciclo de vida (invitada, activa, suspendida, de baja) va en `situacion`. Un índice único parcial impide dos dueños principales, y un disparador diferido impide cero (RF-NEG-04) |
| `identidad.asignacion` | `negocio` | Qué rol tiene cada membresía, en todo el negocio o en un local |
| `identidad.invitacion` | `negocio` | Las invitaciones a sumarse a un negocio, con el token guardado resumido, su correo y su vencimiento |
| `identidad.entrada` | `libro` | Quién entró a qué negocio y cuándo, solo con identificadores |
| `identidad.entrada_red` | `negocio` | La IP de cada entrada, fuera del libro y con plazo, para poder borrarla al vencer sin tocar el libro |
| `control.alta_de_negocio` | `control` | Cada alta de negocio ya hecha, por cuenta y `op_id`, con solo el negocio que abrió: repetirla devuelve lo mismo. Reemplaza a `identidad.operacion` para el alta: antes del alta no hay negocio al que la fila pueda pertenecer |
| `control.llave_del_portero` | `control` | El resumen sha256 de la llave del servidor. La llave misma nunca entra a la base |

`identidad.invitacion`, `identidad.entrada` y `identidad.entrada_red` no
nacen en R1: llegan con la rebanada que las usa.

Toda tabla se registra con `nucleo.preparar_tabla` y lleva su `estado`
(BD-18). Nadie borra: un disparador rechaza `delete` en las tablas de cuentas
y sesiones, y eliminar es cambiar el `estado` (RNF-INT-02).

## Su puerta pública

| Puerta | Quién la llama | Qué hace |
|---|---|---|
| `portero.abrir_negocio` | El servidor, firmado, al empezar cada pedido de un negocio | Abre el negocio activo para la cuenta y revisa que su membresía esté vigente en ese momento. Si no, el pedido responde 404 |
| `portero.abrir_persona` | El servidor, firmado, al empezar cada pedido de lo propio de una persona | Fija la cuenta de la transacción para la seguridad por fila de la clase `persona`, sin abrir ningún negocio |
| `identidad.abrir_negocio` | El servidor, en la ruta que abre el negocio | Crea el negocio, la empresa, el local y la membresía del dueño principal, y anota el rubro y el plan en `configuracion`. Con su `op_id` |
| `identidad.quedan_duenos` | Las puertas que quitan o ceden | Dice si el negocio sigue con un dueño principal |
| `identidad.invitar`, `identidad.aceptar_invitacion`, `identidad.cambiar_rol`, `identidad.ceder_principal` | El servidor, con el negocio abierto y el permiso revisado | Las altas, los cambios de rol y la cesión del principal (RF-TAL-18, rebanada R6) |
| `identidad.puede` | Las rutas y las puertas de otros módulos | Si la membresía activa tiene un permiso, en todo el negocio o en un local |

Las rutas de `identidad` en el servidor son `/api/auth/*`, `GET /api/cuenta`,
`POST /api/sesion/negocio`, `POST /api/negocios` y las de integrantes e
invitaciones. Las reglas de todas las rutas están en `empleo.md`, «Las rutas».

## Entrar: Better Auth solo para entrar

(Decisión C8 del 6-dic-2026, anotada en
`../research_notes/investigacion-del-stack-indice.md`, sección 5.)

Better Auth hace solo la entrada con Google (PKCE, la sesión y su cookie). La
membresía, los roles, los permisos y las invitaciones quedan en `identidad`:
no se usan sus organizaciones. Antes de escribir rutas se ensaya, en una
tarde, que cumpla seis condiciones:

1. Sus tablas y columnas en español, en el esquema `control`, con Drizzle 0.45
   y PGlite.
2. Identificadores uuid y sin `on delete cascade`.
3. No guarda los tokens de Google, y pide solo openid, email y profile.
4. La sesión se guarda resumida.
5. Unir cuentas por correo, apagado.
6. El gancho antes de crear la cuenta puede negar el alta, y borrar pasa a
   cambiar el `estado`: un adaptador cambia `delete` por `estado =
   'eliminado'`, un disparador rechaza `delete`, y `deleteUser` está apagado.

Si falla una, se cambia a una librería de OIDC con la sesión propia, guardada
resumida. Lo decide el equipo.

## Lo que se decidió al construir R1 (6-dic-2026)

- **El mismo correo con otro identificador de Google se rechaza.** Better
  Auth vuelve a `/entrar?error=account_not_linked`, y la pantalla muestra
  `identidad.entrar.errores.cuenta_ya_existe`, que pide escribir a soporte.
  No se une por correo: el correo de Google puede cambiar de dueño.
- **La verificación guarda el estado y el código de PKCE en claro.** Better
  Auth 1.7.29 necesita leer el valor para terminar la entrada, y solo resume
  el identificador. Se acepta porque la fila es de un solo uso, vence a los 10
  minutos y sin la cookie firmada del navegador no sirve. Su retención (cuándo
  pasan a `eliminado` las vencidas) queda en la lista de la apertura.
- **Índices parciales `where estado <> 'eliminado'`** en `control.sesion` y
  `control.verificacion`: lo eliminado no pesa en la búsqueda.
- **La cookie se llama `__Host-coddvisor-talento`.** Con
  `useSecureCookies: false`, su propio nombre y `secure: true`, `httpOnly`,
  `sameSite: lax` y `path: /`, sin dominio. El prefijo `__Host-` obliga al
  navegador a todo eso. Lo prueba el servidor.
- **Better Auth apaga sus revisiones del origen y del regreso cuando corre en
  pruebas.** Aquí se encienden siempre (`disableOriginCheck: false` y
  `disableCSRFCheck: false`), para que las pruebas prueben lo que corre en
  producción. El servidor, además, rechaza con 403 todo lo que cambia algo
  sin el origen de Talento.
- **El portero firma el contexto.** `portero.abrir_negocio` y
  `abrir_persona` revisan la llave del servidor contra su resumen en
  `control.llave_del_portero` y escriben el contexto con una firma atada a la
  transacción. Un contexto escrito a mano con `set_config`, o copiado de otra
  transacción, no vale.
- **El rubro y el plan no se anotan todavía.** `configuracion` no existe aún
  en el monorepo nuevo; el alta crea el negocio, la empresa, el local y el
  dueño principal.
- **La clase `persona` llega con R3.** Ninguna tabla de R1 es de una persona;
  `portero.abrir_persona` ya fija la cuenta para cuando la haya.

## Lo que no hace

- **No guarda los tokens de Google** ni pide más que el identificador, el
  correo y el perfil.
- **No une cuentas por correo.** El mismo correo con otro identificador es otra
  cuenta.
- **No decide qué puede hacer un rol por su nombre.** Pregunta por el permiso.
- **No ofrece correo y contraseña en Talento** (RF-NEG-02 no se adelanta a la
  ola 5).
- **No lee nada de Talento.** No sabe de avisos ni de postulaciones; olvidar a
  una persona en Talento lo hace `empleo`, y la cuenta sigue si es integrante
  de un negocio.
- **No guarda la IP en un libro.** La IP va en `identidad.entrada_red`, con
  plazo.
- **No usa `set_config` para abrir un negocio.** Abre solo el portero, firmado
  por el servidor.
