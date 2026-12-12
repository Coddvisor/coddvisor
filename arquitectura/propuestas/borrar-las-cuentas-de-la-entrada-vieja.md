# Borrar las cuentas de la entrada vieja

Estado: **propuesta construida, para aprobar**. Va en la misma solicitud que su
migración y sus pruebas. Escrita el 11-dic-2026, leyendo `main` en `2d15c1e2`
(con #377 ya unida), y puesta al día el 12-dic-2026 con `319cd244`. Sigue la
decisión de la fundadora del 11-dic-2026: las cuentas que existen en
`coddvisor-sistema` no pasan al sistema nuevo, se borran. Es el punto 3 de «Lo
que queda pendiente de un administrador» en
[retirar-la-entrada-vieja.md](retirar-la-entrada-vieja.md).

## En corto

- **Una sola migración lo hace todo, al unir**:
  `sistema/base-de-datos/migraciones/20261212010000_olvidar_las_cuentas_de_la_entrada_vieja.sql`.
  La aplica el migrador, como toda migración, en una transacción: ocurre
  entera o no ocurre.
- **En la base de `sistema/`**, olvidar es vaciar. Cada dato personal de las
  cuentas y de los negocios que abrieron queda vacío, y las filas quedan con
  `estado = 'eliminado'`. Así nada que las nombre falla, y en esas filas no
  queda nada que diga quién era cada persona. Lo olvidado no cambia: un candado en cada tabla
  vaciada impide que una fila vuelva a tener datos.
- **Las huellas vencidas se borran** (la IP o el correo de los cupos y de los
  permisos de alta). Es la única fila de una tabla de Coddvisor que se borra:
  no se puede vaciar, porque la huella es su clave, y no explica ningún número.
  Una que todavía corre queda hasta la próxima migración de olvido.
- **Supabase Auth borra sus cuentas** en la misma migración: el correo, las
  formas de entrar, las apps de códigos, las sesiones y su registro. Si
  Supabase no deja hacerlo a quien migra, esa parte se deshace sola y lo hace un
  administrador en el panel (sección 3, «Si la migración no pudo»).
- **La regla «nada se borra» cambia a la vista**, en esta solicitud: olvidar a
  una persona es vaciar sus datos, con dos excepciones escritas, y las cuentas
  del proveedor se borran (sección 2). El verificador lo hace cumplir con
  listas cerradas (sección 5).
- **Costo: S/ 0.** No se contrata nada y no hace falta ninguna llave nueva.
- **El aviso de privacidad no se retira aquí**: se retira en la solicitud
  siguiente, cuando ninguna copia de respaldo guarde ya las cuentas, a lo más 63
  días después del borrado (sección 4).

## 1. Qué existe hoy por cada cuenta

Leído en las migraciones de `sistema/base-de-datos/migraciones/` y en el código
del servicio, no en la base real. Cuántas cuentas hay no se sabe desde aquí: la
propuesta y la migración sirven igual para una que para mil.

### En Supabase Auth (el esquema `auth` del proyecto)

| Tabla | Qué guarda de la persona |
|---|---|
| `auth.users` | El correo, la contraseña cifrada si tenía, lo que manda Google (nombre, enlace a la foto), las fechas de alta y de la última entrada |
| `auth.identities` | Cada forma de entrar (Google, correo) con lo que dijo el proveedor: correo, nombre, número de la cuenta de Google |
| `auth.mfa_factors` y `auth.mfa_challenges` | La clave de la app de códigos y cada vez que pidió un código |
| `auth.sessions`, `auth.refresh_tokens`, `auth.mfa_amr_claims` | Sus sesiones y los pases para renovarlas |
| `auth.one_time_tokens` | Códigos de un solo uso (confirmar el correo, recuperar la clave) |
| `auth.flow_state` | Los viajes a Google a medio hacer, con el pase que devolvió Google |
| `auth.audit_log_entries` | El registro de Supabase Auth: cada alta, entrada y salida, con el correo y la IP |

Las cinco primeras filas cuelgan de `auth.users` por claves que borran en
cascada: al borrar la cuenta se van con ella. Las dos últimas, y los pases de
renovar más viejos, no cuelgan de ninguna clave: la migración las borra aparte.

### En la base de `sistema/`

| Tabla | Qué guarda | ¿Es de la persona? |
|---|---|---|
| `control.cuenta` | Correo, nombre, el identificador que le da Supabase, la versión del aviso que vio, desde cuándo tiene app de códigos | Correo y nombre; el identificador lleva a su correo en Supabase |
| `control.acceso` | A qué negocios entra, con qué membresía y qué roles | El lazo cuenta-negocio |
| `identidad.membresia`, `identidad.asignacion` | Su permiso para entrar a cada negocio y sus roles | El lazo; sin datos propios |
| `control.sesion_cerrada` | Cada sesión que cerró al salir, por el identificador de Supabase | Un identificador que solo Supabase reconoce |
| `control.cupo_usado` | La huella SHA-256 de una IP, de un correo o del identificador de Supabase, por ventana de cinco minutos o de un día | Seudónima: una IPv4 se recupera en segundos |
| `control.alta_permitida` | La huella del correo de cada permiso de alta, por diez minutos | Seudónima |
| `control.negocio` | Copia del nombre de cada negocio | Puede ser el nombre de su dueña |
| `nucleo.tenant`, `nucleo.empresa`, `nucleo.establecimiento` | Nombre del negocio, de la empresa y del local, RUC, régimen, distrito | Todos: un RUC que empieza con 10 lleva el DNI, y el régimen de una persona natural deja ver sus ingresos |
| `configuracion.rubro_elegido` | El rubro que eligió (un libro) | No |
| `configuracion.detalle_del_rubro` | Lo que escribió en «¿A qué se dedica?» (un libro) | Sí: puede llevar su nombre |
| `identidad.entrada` | La IP de cada entrada (un libro) | Sí, pero **nadie la escribe**: el servicio nunca la llenó |
| Esquema `comunidad` (perfil, participante, lo sin firma, marcas, seguimientos, correos) | Lo que hace una cuenta en la comunidad | Sí, pero **ninguna ruta lo escribe**: nadie llama a `comunidad.crear_perfil` y la comunidad del Perú no está abierta para escribir |

### Fuera de la base

- **Las copias de respaldo.** Las semanales, cifradas, en `coddvisor-copias`:
  cada una se destruye en la primera corrida buena después de 56 días, a lo más
  63 si corren cada domingo (`sistema/herramientas/copias/LEEME.md`). Traen
  también las cuentas de Supabase Auth. Las diarias de Supabase, 7 días en el
  plan Pro.
- **Los registros de Supabase** (Logs): guardan pedidos con IP y correo los días
  que da el plan. No se pueden borrar: salen solos.
- **Cloudflare Turnstile** usó las señales del navegador de quien probó que era
  una persona, con su propio plazo. No hay nada que borrar de nuestro lado.

### Dentro de la base, pero fuera de las filas

Los encontró la revisión adversaria:
- **Los resúmenes de la base** (`pg_stats`): para planear las consultas, la
  base guarda una muestra de los valores de cada columna. Vaciar o borrar las
  filas no la borra. Las columnas personales de Coddvisor nacieron sin resumen
  (BD-17), salvo tres que la migración marca ahora: rehace su resumen ya
  vacías y después lo apaga. Las de Supabase Auth sí tienen resumen, y una
  tabla vacía no se vuelve a resumir: ahí quedan una muestra de correos,
  nombres e IP (sección 6).
- **Las versiones viejas de cada fila** en las páginas de la tabla: un
  `update` o un `delete` las deja hasta que la limpieza de la base (`vacuum`)
  las quita, y con pocas filas la limpieza automática no llega a correr. No se
  leen por SQL ni salen en las copias semanales; sí en las copias físicas
  diarias de Supabase y en su registro de cambios (sección 6).

## 2. «Nada se borra» y lo que pide la ley

**Lo que pide la ley.** Los datos personales se guardan solo el tiempo que
hace falta para su finalidad (Ley 29733, título I, los principios; el número
del artículo no lo pude leer en el texto oficial, que es una imagen: lo
confirma el abogado). Desde el 11-dic-2026 estas cuentas no tienen producto
detrás: su finalidad terminó. No borrar un dato que cumplió su fin es
infracción leve (reglamento, D.S. 016-2024-JUS, art. 132.3). La ley llama
procedimiento de anonimización al tratamiento que impide identificar a la
persona (Ley 29733, art. 2, numeral 12).

**Lo que dice la regla.** «Nada se borra»: eliminar es cambiar el `estado` y la
fila queda (`CLAUDE.md`, regla 4; 02, BD-18). Se escribió para poder explicar
siempre de dónde sale cada número, y para que nada que nombra una fila quede
apuntando al vacío. Las dos razones siguen valiendo. Lo que no dice es qué
pasa con el dato de una persona que ya no tiene fin. Dejar la fila
`eliminado` con el correo adentro cumple la regla y no cumple la ley.

**DECIDÍ: olvidar es vaciar.** Las columnas de la persona (`[personal]`) quedan
vacías y la fila queda, `eliminado`. Es lo que ya hacen
`comunidad.olvidar_perfil` y la clase `persona` del monorepo («su cuenta solo
se vacía»). Lo que queda en la fila (identificadores al azar, fechas, el país,
la moneda, el código del rubro, la zona horaria) no dice quién era. Una regla
nueva en cada tabla impide que una fila quede vacía sin estar eliminada.

**DECIDÍ: dos excepciones, escritas y cerradas.**

1. **Un libro se vacía, no se borra.** El detalle del rubro está en un libro,
   que no se edita «ni siquiera por el dueño de la base» (BD-10). Sus filas no
   tienen números, pero el texto es de la persona. La única edición que se le
   permite a un libro es vaciar una columna `[personal]`, en una migración de
   olvido, que apaga su candado y lo vuelve a encender en la misma transacción.
   La fila queda `activo`, como todo libro. Y lo nuevo aprende de esto: un dato
   personal que se pueda tener que olvidar no va en un libro.
2. **Las huellas vencidas se borran.** En `control.cupo_usado` y
   `control.alta_permitida` la huella es la clave de la fila: vaciarla no se
   puede, y la fila entera es el dato de la persona. Pasada su ventana no
   cuenta para nada ni explica ningún número. Se borran las vencidas, y solo
   en esas dos tablas (una lista cerrada que revisa el verificador). Lo
   anticipó el aviso de privacidad del sistema
   ([aviso-de-privacidad-del-sistema.md](aviso-de-privacidad-del-sistema.md),
   «Lo que el código todavía no hace», punto 1).

**DECIDÍ: las cuentas de Supabase Auth se borran enteras.** No son tablas de
Coddvisor: son del proveedor, y la regla no las cubre. Guardarlas vacías no
tiene sentido: Supabase no tiene «eliminado». Se nombra en la regla 4 de
`CLAUDE.md` junto a las dos excepciones, para que no sea una tercera a
escondidas, y el verificador solo deja borrar las cuatro tablas de Supabase Auth
que guardan algo de la persona sin una clave que borre en cascada.

**DECIDÍ: lo olvidado no cambia.** Una fila olvidada no vuelve a activo ni
recibe un nombre, un RUC o un correo, ni por la aplicación ni por quien migra:
un disparador en cada tabla vaciada lo rechaza (CV004) y solo deja vaciar más.
Lo encontró la revisión adversaria: sin él, la aplicación podía devolver a
`activo` una empresa olvidada con su nombre y su RUC. Y en el libro del
detalle, nada anexa un texto vacío (CV005): vacío lo deja solo el olvido.

DESCARTÉ:
- **Dejar las filas `eliminado` sin vaciarlas.** Cumple la regla de hoy y no la
  ley.
- **Borrar las filas enteras de la base.** Las claves que las nombran (los
  accesos, las sesiones cerradas, los roles) fallarían o habría que borrarlas
  también, en cascada, y BD-03 lo prohíbe con razón. Vaciar consigue lo que
  pide la ley sin eso.
- **Poner un texto en lugar del dato** («Cuenta eliminada»). Sería un dato
  falso con forma de dato. El vacío, con una regla que lo ata a `eliminado`, dice
  la verdad y la base lo hace cumplir.
- **Usar la marca `-- contraer:`.** Deja hacer todo, hasta borrar tablas: sería
  saltarse la regla a escondidas. La marca nueva, `-- olvidar:`, deja hacer solo
  lo de arriba (sección 5).

### Qué pasa con cada cosa

| Qué | Cómo queda |
|---|---|
| Correo y nombre de cada cuenta | Vacíos. La cuenta, `cerrada` y `eliminado` |
| El identificador de Supabase de cada cuenta | Vacío si Supabase borró sus cuentas en la misma migración. Si no pudo, queda hasta que el administrador las borra en el panel: así la misma cuenta de Supabase no puede registrarse como una cuenta nueva mientras siga existiendo. Lo vacía la solicitud siguiente |
| Nombre del negocio, de la empresa y del local; RUC, régimen y distrito | Vacíos. Negocio, empresa y local, archivados y `eliminado` |
| La copia del nombre en `control.negocio` | Vacía; archivada y `eliminado` |
| Accesos, membresías (también la automática de cada negocio) y roles | De baja y `eliminado` |
| Sesiones cerradas | `eliminado`. Su identificador era de Supabase, que lo borra: ya no lleva a nadie |
| «¿A qué se dedica?» | Vacío. La fila sigue `activo` (excepción 1) |
| El rubro elegido, el país, la moneda, la zona horaria, la versión del aviso que vio | Quedan: no dicen quién era |
| Huellas vencidas de cupos y permisos de alta | Se borran (excepción 2). Una que todavía corre, si la hubiera, queda |
| Cuentas de Supabase Auth, con todo lo que cuelga de ellas y su registro | Se borran |
| Comunidad y registro de entradas | Nada que olvidar: si tuvieran filas, la migración se detiene antes de tocar nada |
| Copias de respaldo y registros de Supabase | Salen solos (sección 4) |

## 3. Por qué camino corre

**DECIDÍ: todo en la migración, también Supabase Auth.** Nadie ejecuta SQL a
mano en la base real (regla 5); el camino revisado que llega a ella es el
migrador. La parte de Supabase Auth borra de `auth.users`, como lo permite la
documentación de Supabase («You may delete users directly or via the management
console», [User Management](https://supabase.com/docs/guides/auth/managing-user-data),
leída el 11-dic-2026). Fuera de Supabase (la base de prueba) el esquema `auth`
no existe y esa parte no hace nada.

Por qué no por la API de administración de Supabase, desde un flujo de GitHub:
- **Entera o nada.** En la migración, la base y Supabase Auth se olvidan en la
  misma transacción. Con la API serían dos pasos, y entre uno y otro quedaría
  una mitad.
- **Sin llave nueva.** La API pide la llave de servicio, que hoy no está en
  GitHub. Ponerla es un secreto más que cuidar para un solo uso.
- **Sin dejar el correo en el registro.** Borrar por la API anota en el registro
  de Supabase Auth un `user_deleted` con el correo de la cuenta
  ([Auth Audit Logs](https://supabase.com/docs/guides/auth/audit-logs)).
  Borrar en la base no anota nada.
- **Un flujo menos.** Un flujo de GitHub para correr una vez queda después sin
  uso, con permisos.

DESCARTÉ: **un administrador en el panel como camino principal.** Es a mano, no
se revisa antes, y en la organización hay otros proyectos (el de CAYLA, el de
Talento): un clic en el proyecto equivocado no tiene vuelta. Queda como camino
de respaldo.

### Lo que comprueba antes de tocar nada

La migración se detiene, sin cambiar nada, si:
- **Quien migra no ve todos los negocios.** En Supabase, `postgres` se salta la
  seguridad por fila; si no pudiera, lo que no ve quedaría sin olvidar. Es la
  misma guardia de `20261202120100_estado_en_toda_tabla.sql`.
- **Hay datos de la comunidad atados a una cuenta**, o **entradas anotadas**.
  Ninguna ruta los escribió. Si aparecen, alguien los escribió por otro camino,
  y olvidarlos pide su propio trabajo: la comunidad ya tiene su puerta para
  olvidar, que no cubre todo, y las entradas tienen una regla que no deja
  vaciar la IP.
- **Hay un permiso de alta vigente.** Dura diez minutos: se vuelve a correr
  cuando vence.

Si se detiene, el migrador no aplica nada más y «Desplegar el servicio» no
despliega hasta corregirla. Por eso el paso 2 de abajo lo mira antes de unir.

### Si la migración no pudo con Supabase Auth

Si Supabase no deja borrar a quien migra (por permisos, por una clave que no
borra en cascada, por un candado que no suelta en 10 segundos o por otra
cosa), esa parte se deshace entera, también el vaciado del identificador de
Supabase, y lo demás queda olvidado igual. La migración lo dice en un aviso,
con el código de Postgres y sin datos, pero el migrador de hoy no muestra los
avisos en su registro: por eso el paso 4 mira siempre el panel.

### Los pasos del administrador, en orden

Antes de unir:

1. **Apagar el registro** de Supabase Auth en `coddvisor-sistema`, como dice
   [retirar-la-entrada-vieja.md](retirar-la-entrada-vieja.md), punto 1. Sin eso,
   no se une: entre el borrado y el apagado podría nacer una cuenta.
2. **Mirar, sin escribir nada**, que no hay nada de lo que la migración no sabe
   olvidar. En Supabase, con el proyecto **coddvisor-sistema** abierto
   (compruébelo arriba a la izquierda): **Table Editor**, esquema `comunidad`,
   tabla `participante`: tiene que decir que no hay filas. Lo mismo en el
   esquema `identidad`, tabla `entrada`. Si alguna tiene filas, no se une: se
   avisa en la solicitud. Y en **Authentication → Users**: todas las cuentas
   son de la entrada vieja (la migración las borra todas).
3. **Unir.** «Migraciones a la base real» aplica la migración sola.
   - **Ya no hay que esperar ninguna hora** (corrección del 12-dic-2026). La
     primera versión se detenía si una huella de cupo todavía corría, y así
     falló en la base real al unir #385 (corrida 48988939730), sin cambiar
     nada. Las huellas de un día vencían esa noche a las 19:00 de Lima.
   - **Qué pasa ahora con una huella que todavía corre:** queda. No se borra
     antes de vencer (BD-18), y desde el corte de `/api` del panel nada la usa
     ni escribe otra. La borra, ya vencida, la migración de olvido que
     acompaña el retiro del aviso de privacidad (sección 4).
   - **Con un permiso de alta vigente se sigue deteniendo.** Dura diez minutos,
     y mientras corre alguien podría abrir una cuenta.

Después de unir:

4. **Comprobar en el panel**, cuando la corrida «Migraciones a la base real»
   termine en verde. En Supabase, proyecto **coddvisor-sistema**:
   **Authentication → Users** dice que no hay usuarios, y en **Table Editor**,
   `control.cuenta`, ninguna fila tiene correo. Si las dos cosas se cumplen,
   terminó (el 6 es opcional).
5. **Solo si quedan usuarios** (la migración no pudo con Supabase Auth): en
   **Authentication → Users**, marque la casilla de arriba de la lista (todas)
   → **Delete users** → confirme. Repita hasta que la lista quede vacía. Dos
   cosas no se hacen desde el panel: borrar el registro de Supabase Auth
   (`auth.audit_log_entries`) y vaciar el identificador de Supabase que quedó
   en `control.cuenta`. Avíselo en la solicitud siguiente, que lo resuelve con
   otra migración de olvido (lo olvidado deja vaciarse más) o, el registro,
   con el soporte de Supabase.
6. **Opcional, sin apuro:** apagar el proveedor Google en **Authentication →
   Sign In / Providers** y el widget de Turnstile de `app.coddvisor.com` en
   Cloudflare (punto 4 de la propuesta del retiro).

## 4. El aviso de privacidad

DECIDÍ: **se retira en la solicitud siguiente, no en esta.**

- Cuando esta solicitud se une, las cuentas todavía existen: las borra la
  migración que corre al unir, y el administrador comprueba después.
- Después del borrado, las cuentas siguen en las copias de respaldo hasta que
  salen. El aviso es lo que les dice a esas personas que siguen ahí, hasta
  cuándo, y cómo ejercer sus derechos.

**Cuándo se retira.** Cuando se cumplan las cuatro cosas:
1. La migración corrió y Supabase Auth no tiene ninguna cuenta (paso 4).
2. La copia semanal más vieja que guarda las cuentas ya se destruyó: en
   `coddvisor-copias`, todas las copias son de después del borrado. Si las
   copias corren cada domingo, a lo más 63 días después del borrado. Las de
   Supabase salen a los 7. Mientras tanto, «Copias de respaldo» tiene que
   seguir corriendo: si se apaga, las copias viejas no se destruyen.
3. Lo que queda dentro de la base fuera de las filas (sección 6) se resolvió,
   o el abogado dice que puede quedar.
4. Las huellas de cupos que todavía corrían cuando se olvidaron las cuentas
   se borraron: lo hace una migración de olvido en esa misma solicitud
   (sección 3, paso 3).

**Qué se retira entonces:** la página `sistema/aplicaciones/oficina/privacidad/`,
sus textos (`privacidad.*`) y las tres notas que la acompañan (`comun.privacidad`,
`entrar.google-nota`, `abrir.google.privacidad`), la prueba que guarda su
huella (`aplicaciones/servicio/pruebas/aviso.test.ts`), el enlace desde la
página de espera y lo que el Worker sirve en `/privacidad/`. Y si el banco de
datos de las cuentas del sistema (el 4) ya está inscrito en el registro
nacional, se modifica o se cancela, gratis
([banco-de-datos-personales.md](banco-de-datos-personales.md)).

DESCARTÉ: retirarlo en esta solicitud. Quedaría una ventana, desde que se une
hasta que las copias salen, con datos guardados y sin aviso.

**Lo que el aviso de hoy dice de más y de menos, mientras sigue publicado.**
Dice que las huellas vencidas y el registro de Supabase «hoy siguen guardados»
y que «estamos preparando que se borren solos» (`privacidad.tiempo.4`). Cuando
corra la migración, el registro ya no estará, y de las huellas quedarán solo
las de cupos que todavía corrían ese día. Lo que dice sigue siendo cierto para
esas, y no cambia de versión por eso. Y nombra solo las copias diarias de Supabase, de
siete días (`privacidad.tiempo.5`), no las semanales de `coddvisor-copias`, que
también guardan las cuentas: es la pregunta 3 para el abogado.

## 5. Las reglas que cambian, en esta solicitud

| Dónde | Qué cambia |
|---|---|
| `CLAUDE.md`, regla 4, y `00-constitucion.md`, punto 5 | Olvidar a una persona es vaciar sus datos y lo olvidado no cambia; las dos excepciones, y las cuentas del proveedor se borran |
| `01-principios.md`, principio 5 | Lo mismo, con el porqué |
| `02-base-de-datos.md`, BD-10 | El libro se vacía en una migración de olvido, y nada más |
| `02-base-de-datos.md`, BD-15 | La marca `-- olvidar: motivo`, en la primera línea, y lo único que deja hacer, sentencia por sentencia |
| `02-base-de-datos.md`, BD-18 | Olvidar es vaciar y lo olvidado no cambia (CV004, CV005); las huellas vencidas se borran |
| `02-base-de-datos.md`, «Lo que todavía no existe» | Las filas de las huellas vencidas |
| `sistema/base-de-datos/verificador/` | La marca nueva y sus cuatro listas cerradas (`configuracion.olvidar`): las columnas que se vacían, los libros que se vacían, las tablas de huellas y las tablas de cuentas del proveedor. Con sus pruebas, que incluyen cada forma de colarse que encontró la revisión adversaria |
| `arquitectura/brujula/17-datos-ley.md`, `datos-personales.md`, `aviso-de-privacidad-del-sistema.md`, `sistema/supabase/turnstile.md` | Lo pendiente que esta solicitud resuelve, y las tres columnas marcadas `[personal]` ahora |

La marca la reconoce hoy el verificador de `sistema/`. El de `paquetes/base`
la suma cuando la necesite una migración del monorepo: hasta entonces, allí lo
que la marca permite sigue rechazado, que es lo más estricto.

## 6. Lo que queda, y cuándo se rompe

- **Lo que queda no dice quién era, pero se puede adivinar con lo que uno ya
  sabe.** Con pocas cuentas, quien sepa cuándo abrió alguien su negocio puede
  suponer cuál fila vacía es la suya. La fila no le dice nada más: ni nombre,
  ni correo, ni RUC, ni distrito. Es la pregunta 1 para el abogado.
- **Las huellas de cupos que todavía corrían al olvidar las cuentas** quedan en
  `control.cupo_usado`: las de una ventana de un día del 12-dic-2026, de una IP
  (que se recupera en segundos) o del identificador de una cuenta en Supabase
  (que es al azar y ya no lleva a nadie). Nada las usa. Las borra la migración
  de olvido que acompaña el retiro del aviso (sección 4).
- SE ROMPE SI alguien escribe en la comunidad o en el registro de entradas
  antes de que corra la migración: la migración se detiene (sección 3).
- SE ROMPE SI el registro de Supabase Auth sigue encendido después del
  borrado: una cuenta nueva quedaría sin aviso ni producto. Lo cuida el paso 1.
- SE ROMPE SI Supabase cambia lo que deja hacer a `postgres` en `auth`: lo cubre
  el camino de respaldo (paso 5).

**Lo que queda dentro de la base y una migración no puede quitar:**
- **Los resúmenes de Supabase Auth.** Guardan una muestra de correos, nombres,
  IP y números de cuenta de Google de las cuentas borradas, y como sus tablas
  quedan vacías la base no los rehace. En PostgreSQL 17 solo los borra un
  superusuario; la base real no da ese permiso a nadie de Coddvisor. Los ven
  solo los roles con permiso sobre esas columnas (los de Supabase y
  `postgres`), no la aplicación. Se resuelven con el soporte de Supabase, o
  cuando la base pase a PostgreSQL 18, que trae `pg_clear_attribute_stats`.
  Va en la solicitud siguiente.
- **Las versiones viejas de las filas.** Quedan en las páginas de las tablas
  hasta un `vacuum`, que el migrador no puede correr (va en una transacción).
  Las copias físicas diarias de Supabase las llevan mientras sigan ahí. Se
  resuelven con un `vacuum` de las tablas olvidadas por un flujo revisado, en
  la solicitud siguiente; las de Supabase Auth, con su soporte.
- **`auth.scim_users`**, si el proyecto lo usara (solo con inicio de sesión
  empresarial, que no está encendido): su clave hacia las cuentas pone vacío,
  no borra.
- **Los identificadores de las sesiones cerradas** coinciden con los registros
  de Supabase mientras esos registros duren.

**Lo que la revisión encontró y no arregla esta solicitud**, porque ya estaba
antes y no lo empeora:
- La revisión de BD-15 tiene tres huecos viejos: `-- contraer:` deja hacer
  cualquier cosa, también borrar filas; un `delete` dentro de un `do $$` escrito
  en una sola línea pasa sin marca; y `sinComentarios` corta desde un `--`
  aunque esté dentro de un texto, así que lo que sigue no se revisa. Tampoco
  ve un `delete` dentro de un `with`. Van en su propia solicitud. (Uno de la
  misma familia sí entra aquí: BD-10 contaba como encendido un candado en modo
  réplica, que en una sesión normal no corre; ahora no.)
- La caja todavía abre un negocio eliminado con la membresía de baja de quien
  lo abrió (`portero.abrir_caja_con_vendedor` acepta membresías de baja, para
  subir ventas sin conexión), y la aplicación puede anexarle filas nuevas, como
  un local. No puede devolverle los datos olvidados (CV004). Hoy no hay ninguna
  caja: lo resuelve el contrato de la caja antes de publicarse.
- `identidad.registrar_entrada` acepta una entrada de una membresía de baja:
  podría anotar la IP de una persona olvidada en un libro. Nadie llama a esa
  puerta.
- La aplicación puede vaciar el nombre de una empresa viva al eliminarla
  (pone `estado = 'eliminado'` y el nombre vacío a la vez): la regla «vacío
  solo si está eliminado» lo deja, aunque eliminar no es olvidar. Una vez
  vacío, ya no vuelve (CV004). Ninguna ruta escribe empresas hoy; lo cierra la
  pantalla que las edite, en el sistema nuevo.

## Qué decide quien aprueba

1. **Aprobar el cambio de la regla «nada se borra»** (sección 2 y 5). Se
   recomienda aprobarlo. Si no responde, la solicitud no se une: sin el cambio,
   la migración no pasa el verificador.
2. **Que se borren todas las cuentas de Supabase Auth de `coddvisor-sistema`**,
   también las del equipo y la que usaba la comprobación del despliegue (sin
   uso desde #377). Se recomienda que sí: lo decidió la fundadora el 11-dic-2026
   y el sistema nuevo tiene sus propias cuentas. Si no responde, se entiende
   que sí.

## Para el abogado

1. ¿Una fila vaciada, de la que solo quedan identificadores al azar, fechas y
   códigos (país, moneda, rubro), cuenta como anonimizada (Ley 29733, art. 2,
   numeral 12)?
2. ¿En qué artículo de la ley está el plazo de conservación (sección 2)?
3. ¿Basta con que las cuentas salgan solas de las copias de respaldo: las
   diarias de Supabase a los 7 días, que el aviso nombra, y las semanales de
   `coddvisor-copias` a lo más a los 63, que el aviso no nombra?

## Cómo se comprobó

- `sistema/base-de-datos/pruebas/olvidar-las-cuentas.test.mjs`: arma cuentas y
  negocios por las puertas de verdad (registrar la cuenta, abrir el negocio
  con RUC, régimen, distrito y «¿A qué se dedica?», cerrar sesión, cupos y
  permisos de alta), aplica la migración como el migrador y busca cada dato de
  la persona en todas las tablas registradas: no queda en ninguna. Comprueba
  también lo que queda eliminado, que solo se borran las huellas vencidas, que
  el libro vuelve a tener su candado, que una fila vacía no puede quedar sin
  eliminar, que lo olvidado no cambia (tampoco por la aplicación con la caja
  abierta), que el libro no anexa un texto vacío, que cada columna que se puede
  vaciar es `[personal]`, que BD-10 ve un libro sin candado, lo de Supabase
  Auth con un esquema `auth` armado para la prueba (todo; y el camino de
  respaldo si niega el permiso, sin que la misma cuenta de Supabase nazca otra
  vez), que una huella de cupo que todavía corre no la detiene y queda, y las
  cuatro guardias.
- `sistema/base-de-datos/pruebas/migraciones.test.mjs`: lo que la marca
  `-- olvidar:` deja hacer y lo que sigue rechazando.
- «Ensayo en una base como la de Supabase» aplica la migración con el rol
  `postgres` de Supabase, que no es superusuario. Esa base no tiene cuentas: lo
  que no se puede probar antes de la base real es que `postgres` pueda borrar en
  `auth` del proyecto. Por eso el camino de respaldo.
