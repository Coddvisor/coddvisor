# Dar acceso por invitación

Autor: DR
Fecha: 2026-12-12
Aprobó: DR, 2026-12-12

Lo armó el subagente `arquitecto` con la especificación aprobada, las bases y el
código de `main` del 12-dic-2026 (`b9a3b9ee`, que ya trae los planes de la entrada y
el de la caja). Usó también los planes de «Entrar con Google», «La web se publica
sola», «Medios de cobro», «Abrir y cerrar la caja», R9, R13 y «Acceso entre
sistemas». Va después de «Entrar con Google» y le abre la puerta que ese plan dejó
cerrada (su decisión 4).

## Antes de empezar

Nada de afuera bloquea construir ni probar. Todo corre con PGlite, PostgreSQL en
Testcontainers, el Google falso (`modulos/identidad/pruebas/google-falso.ts`) y un
correo falso. Enviar correos de verdad espera a que un administrador contrate o
amplíe Resend para el sistema y sume el envío a Estados Unidos al trámite del banco
de datos.

**Qué espera a qué.**

- T1 empieza cuando este plan y la solicitud 1 de «Entrar con Google» están en
  `main`.
- La caja del negocio nuevo la siembra tesorería al entrar al negocio
  (`tesoreria.sembrar_cajas()`, la T9 de `../2026-12-12-abrir-y-cerrar-la-caja/`).
  Esta función no crea otra: su prueba de «nace con su caja» espera a esa tarea.
- La pestaña del equipo espera a las pantallas de R13 (su solicitud 4).

Lo que se encontró en el código, y que el plan resuelve:

- **Un negocio sin RUC ni dirección no cabe.** `nucleo.empresa.identificador_tributario`
  es `not null`, con la regla `empresa_identificador_presente`.
  `nucleo.establecimiento.direccion` es `not null`, y `establecimiento_lugar_presente`
  exige distrito o ubigeo. `GET /api/negocio` (`modulos/identidad/servidor/rutas.ts`) y
  su contrato `MiNegocio` dan los dos por texto, y Talento los muestra
  (`aplicaciones/talento/src/rutas/cuenta.tsx`).
- **La invitación de hoy es de un negocio.** `identidad.invitacion` (R6) es de clase
  custodia y pide `tenant_id`: no puede esperar a una dueña que todavía no tiene
  negocio. Crea un alta permitida (`control.alta_permitida.invitacion_id` y
  `negocio_id`, con una regla que exige los dos o ninguno).
- **Nadie puede crear la cuenta en el sistema todavía.** El gancho de Better Auth
  (`modulos/identidad/servidor/autenticacion.ts`) deja crear cualquier cuenta con un
  alta vigente, venga de donde venga, y la base lo repite con
  `identidad.revisar_alta_de_cuenta`. «Entrar con Google» lo cierra del todo en el
  sistema y pone un disparador que rechaza la sesión del sistema a quien no trabaja
  en ningún negocio con acceso.
- **No existen** una tabla de situación tributaria ni una lista de países que se
  ofrecen. Del país solo está `pais.zona_horaria`, en `nucleo.parametro_legal`, que
  sembró R13. Tampoco existe qué planes y situaciones se ofrecen al registrarse: es la
  base de la T16 de «Medios de cobro», sin construir.
- **El panel del equipo ya pregunta por partes.** `identidad.equipo_puede(parte)` mira
  el rol vigente en el sistema donde se abrió, y solo después del segundo paso
  (`portero.abrir_equipo`). Las partes de hoy son `cifras`, `cola`, `quienes` y
  `accesos`. Un disparador impide que `accesos` la lleve un rol que se ofrece por
  pedido.
- **El monorepo no envía correos.** Resend lo usa solo la comunidad, en `sistema/`. La
  lista de quién recibe datos (`arquitectura/consultas/destinatarios.json`) nombra a
  Google, Cloudflare, Fly.io y Supabase, y deja «el proveedor de correo» para después.
- **Toda escritura pide el origen de la web** (`aplicaciones/servidor/src/app.ts`): un
  aviso de Resend recibiría 403.
- **Los trabajos están cambiando.** Hoy corren con pg-boss, y R9 los lleva a pgmq y a
  la función `trabajos`. Cada trabajo se escribe como una `DefinicionDeTrabajo`.
- **Olvidar es hoy de empleo.** Solo el rol de empleo ejecuta `identidad.olvidar_cuenta`
  y solo él escribe en `control.olvido`.
- **La cuenta del monorepo no anota qué aviso de privacidad vio.** Esa columna existe
  solo en `sistema/`.
- **`control.alta_de_negocio (cuenta_id, op_id)`** ya hace que repetir un alta dé el
  mismo negocio.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| **El negocio cabe sin RUC ni dirección.** El identificador de la empresa y la dirección de la sede admiten vacío, y sale la regla «distrito o ubigeo». Va en una migración `-- contraer:` que solo afloja. Aparte, otra migración pone en la base un largo máximo para el nombre del negocio | Dos migraciones nuevas en `paquetes/base/migraciones/` | RF-TRI-02, RF-NEG-03, EX-13 |
| **La situación tributaria con fecha.** `configuracion.situacion_tributaria` es un catálogo por país (código, clave de texto, orden y si pide identificador), sembrado por el paquete del Perú con sin RUC, Nuevo RUS y con RUC. `configuracion.situacion_del_negocio` (custodia) guarda tramos por día del local, sin cruces. La puerta `configuracion.anotar_situacion` la ejecuta solo identidad. Una situación que pide identificador no se anota a una empresa que no lo tiene | Migración nueva; `paquetes/paises/pe/semillas.ts` | RF-TRI-02, RNF-CFG-01 |
| **Qué se ofrece al registrarse.** `configuracion.pais_ofrecido`, `plan_en_el_registro` y `situacion_en_el_registro`: catálogos con fecha y `disponible`. Puertas `oferta_del_registro(pais)` y `revisar_oferta`. De fábrica: el Perú, el Básico y sin RUC. Es la base de la T16 de «Medios de cobro», adelantada; su pantalla sigue en su T17 | La misma migración | RNF-CFG-01, RF-NEG-01 |
| **La invitación.** `control.invitacion_al_sistema` (control, de identidad) guarda el correo y la nota (`[personal]`, solo mientras está pendiente), el país, el negocio de Talento si lo hay, la huella del enlace, el número de envío, `vence_en` y la situación (pendiente, usada, vencida o cancelada). Al usarse suma la cuenta que la usó, el negocio que nació o se encendió, la versión del aviso que vio y de dónde venía la cuenta. Hay un solo pendiente por correo. Da un alta permitida (`control.alta_permitida.invitacion_al_sistema_id`), que vence y se vacía con ella | Migración nueva; `paquetes/base/verificador.ts` (BD-16); `02-base-de-datos.md` | RF-NEG-01, RNF-CFG-01 |
| **Lo anotado.** `control.anotacion_de_invitacion` solo se anexa: revisó, invitó, reenvió, canceló, se usó y venció, con quién y cuándo. El quién se vacía pasados `identidad.anos_de_retencion_del_equipo` | La misma | RF-NEG-01, RNF-SEG-01 |
| **La bandeja del correo.** `control.envio_de_correo` (control) guarda cada correo que manda identidad: motivo, invitación, número de envío, situación (por enviar, enviado, entregado, rebotó, queja, no salió o cancelado), intentos, próximo intento y el id de Resend (`[personal]`, se vacía al terminar). No guarda el correo ni el enlace: salen de la invitación al enviar | La misma | RF-NEG-01 |
| **Los datos de Coddvisor.** En `identidad.regla`: los días de la invitación (7) y los envíos por día (20). En `control.parte_del_rol_del_equipo`: la parte `invitaciones`, solo del rol que administra. Un rol que se ofrece por pedido no la puede llevar | La misma | RNF-CFG-01, RF-NEG-01 |
| **Las puertas del equipo.** `revisar_correo_para_invitar`, `invitar_al_sistema`, `reenviar_invitacion_al_sistema` y `cancelar_invitacion_al_sistema` (las dos sobre la versión que vio la pantalla), `invitaciones_del_equipo` (por cursor y sin el negocio) y `cifras_de_invitaciones` (solo sumas). Todas piden `identidad.equipo_puede('invitaciones')` | La misma | RF-NEG-01, RNF-SEG-01, RNF-CFG-01 |
| **Las puertas de la dueña.** `ver_acceso(huella)`, sin sesión. `mi_acceso()`, con la persona abierta. `usar_invitacion_al_sistema(op_id, invitacion, nombre, plan, situacion, aviso)` hace en una transacción el negocio nuevo (empresa, sede, dueña principal, situación y acceso) o, si es de Talento, el acceso y la situación de ese negocio | La misma | RF-NEG-01, RF-NEG-03, RF-NEG-04, RF-TRI-02, EX-13 |
| **La puerta del alta en el sistema.** `identidad.entrada_al_sistema` y el disparador de la sesión, los dos de «Entrar con Google», aceptan también a quien tiene una invitación vigente para su correo. En el sistema, el gancho de la cuenta la crea solo con un alta que viene de una invitación al sistema | Migración (`-- reemplaza:`); `modulos/identidad/servidor/autenticacion.ts` | RF-NEG-01, RNF-SEG-01 |
| **Vencer y olvidar.** `identidad.vencer_invitaciones_al_sistema(lote)` vence, vacía, cancela los envíos pendientes y olvida la cuenta que nació con la invitación si no tiene nada más. `identidad.olvidar_cuenta` vence también las invitaciones al sistema | Migración | RF-NEG-01 |
| **El paquete del correo.** `paquetes/correo`, nuevo: el puerto `Correo`, Resend por `fetch` con llave de idempotencia y tiempo de espera, la firma de sus avisos con WebCrypto, un correo falso para las pruebas y `PlantillaDeCorreo`, hecha con los tokens | `paquetes/correo/` | RF-NEG-01, RNF-USA-01 |
| **Enviar.** Identidad arma el correo desde el catálogo y lo manda con `enviarCorreosPendientes`. En el servidor de trabajos corren `enviar_correos` y `vencer_invitaciones` | `modulos/identidad/servidor/correo.ts`, `aplicaciones/servidor/src/trabajos.ts` | RF-NEG-01, RNF-USA-01 |
| **Los avisos de Resend.** `POST /api/correo/avisos` es la única ruta que no pide el origen: pide la firma | `modulos/identidad/servidor/rutas-del-correo.ts`, `aplicaciones/servidor/src/app.ts` | RF-NEG-01, RNF-SEG-01 |
| **Las rutas del equipo,** en el servidor de Talento: `POST /api/equipo/invitaciones/revisar`, `POST /api/equipo/invitaciones`, `.../{id}/reenviar`, `.../{id}/cancelar`, `GET /api/equipo/invitaciones` y `GET /api/equipo/invitaciones/cifras` | `modulos/identidad/contratos/invitaciones.ts`, `servidor/rutas-de-invitaciones.ts` | RF-NEG-01, RNF-SEG-01, EX-04 |
| **Las rutas de la dueña,** en el servidor del sistema: `POST /api/acceso/ver` (sin sesión, con el freno por IP), `GET /api/acceso` y `POST /api/acceso/{id}/negocio`. Al nacer, el servidor llama a `alEntrarAlNegocio` en la misma transacción: siembra los medios, los módulos y, con la T9 de la caja, su caja | Los mismos archivos; `aplicaciones/servidor/src/gestion.ts` | RF-NEG-01, RF-NEG-03, EX-13 |
| **`GET /api/negocio`** responde con el RUC y la dirección que pueden faltar, y con la situación tributaria vigente | `modulos/identidad/contratos/negocio.ts`, `servidor/rutas.ts`; `aplicaciones/talento/src/rutas/cuenta.tsx` | RF-TRI-02 |
| **Resend, en la lista y en el aviso** | `arquitectura/consultas/destinatarios.json`, `herramientas/destinatarios.test.ts`, el aviso del sistema en `paquetes/textos/catalogo/es-PE/` | RNF-PRI-03 |
| **Textos:** `identidad.acceso.*`, `identidad.equipo.invitaciones.*`, el correo y los errores | `paquetes/textos/catalogo/es-PE/identidad.json` | RNF-USA-01, EX-04 |
| **La web de la dueña:** `/acceso` y `/acceso/negocio`. `/entrar` y `/elegir-negocio` llevan a la invitación | `aplicaciones/web/` | RF-NEG-01, EX-04, EX-10, EX-13, RNF-USA-01 |
| **La pestaña del equipo:** invitar con confirmación, la lista, reenviar, cancelar y las cifras | `aplicaciones/talento/src/rutas/equipo/` | RF-NEG-01, EX-04, EX-10 |
| **Documentos:** las páginas de identidad y configuracion, BD-16 y la excepción de sellos en 02, y `paquetes/LEEME.md` | `arquitectura/modulos/`, `arquitectura/bases/02-base-de-datos.md`, `paquetes/LEEME.md` | RF-NEG-01, RNF-SEG-01 |

Todo lo de la invitación es de `identidad`, y la situación y la oferta son de
`configuracion`. La caja es de `tesoreria`. La tabla de módulos de `05-modulos.md` no
cambia: identidad ya usa a configuracion, y `paquetes/correo` es un paquete, no un
módulo. Nada baja al teléfono. Lo único que es libro es
`control.anotacion_de_invitacion`. `configuracion.situacion_del_negocio` lleva tramos
que no se pisan.

### Las pantallas

| Pantalla | Patrón | Acción principal | Del catálogo |
|---|---|---|---|
| `/acceso` | La entrada (`MarcoDeEntrada`) | «Crear mi acceso con Google» (`BotonDeGoogle`) | Los dos los trae «Entrar con Google» |
| `/acceso/negocio` | Ficha corta, un solo campo | «Abrir mi negocio» | `Campos`, `Boton`, `Estados` |
| La pestaña del equipo | Lista (una tabla) con un panel lateral para invitar | «Invitar», con `Confirmacion` antes de enviar (EX-11) | La tabla, las píldoras y `TarjetaDeCifra` de R12; `PanelLateral` |

Falta en el catálogo solo `PlantillaDeCorreo`, en `paquetes/correo`. Se hace con la
skill `sistema-de-diseno`.

### Las llaves

| Llave | Dónde | Por qué |
|---|---|---|
| `GESTION_CORREO_LLAVE` | Solo en los trabajos | Envía. El servidor de Talento no la tiene |
| `GESTION_CORREO_REMITENTE` | En los trabajos. No es secreta | La dirección que firma, del subdominio propio del sistema |
| `GESTION_CORREO_AVISOS_SECRETO` | En el servidor del sistema | Comprueba la firma de los avisos de Resend |
| `GESTION_ORIGEN` | Ya existe. Ahora también en los trabajos | El enlace del correo |

**Lo que cambia el negocio:** nada. **Lo que cambia Coddvisor sin tocar el programa,**
con una migración que aprueba un administrador: los días que vale la invitación, el
tope de envíos por día, qué rol invita, qué países se ofrecen y qué plan y situación
están disponibles. **Lo que no se configura:** que el enlace sirva una sola vez y se
guarde solo su huella, el segundo paso, comparar el correo, vaciar lo personal al
terminar, y que el equipo no vea el negocio. Son seguridad y ley (skill
`personalizacion`).

## Decisiones

**1. La invitación vive en identidad, en el plano de control.**
- Se decidió: `control.invitacion_al_sistema`, de clase control y con identidad como
  dueña, como `control.pedido_de_acceso`. No es de un negocio, que todavía no existe,
  ni de una persona, que puede no tener cuenta. Da un alta permitida, como pide
  RF-NEG-01 y como ya hace R6, en una columna propia para no mezclarse con las
  invitaciones de un negocio. Sus sellos no repiten quién actuó: eso queda en lo
  anotado, que se vacía a los años. Es una excepción a BD-09, como la de
  `control.lectura_del_equipo`, y se escribe en 02 en la misma solicitud.
- Se descartó: `identidad.invitacion` de R6. Pide un negocio, y un negocio vacío que
  espera a la dueña no tendría principal (RF-NEG-04). También guardarla solo en
  `control.alta_permitida`: no tiene dónde poner la nota, el país, la situación ni
  quién, y el gancho de Better Auth lee esa tabla entera.
- Se rompe si: la aplicación recibe permiso de leerla. Solo la leen sus puertas, y una
  prueba lo mira.

**2. El enlace es una huella, va en el fragmento y cambia en cada envío.**
- Se decidió: el enlace sale de la firma de la base sobre la invitación y su número de
  envío, como `identidad.token_de_invitacion`, y se guarda solo su SHA-256. Va después
  de `#`, que no llega a ningún registro. Reenviar sube el número, y el enlace
  anterior ya no encuentra nada. Mirarlo no lo gasta: lo gasta usarlo. La huella queda
  después de terminar, para que el título diga si venció, se usó o se canceló. Resend
  envía sin seguimiento de clics ni de aperturas.
- Se descartó: guardar el enlace cifrado en la cola, porque quedaría en la base y en el
  registro de la cola. También una fila por envío: más filas para lo mismo, y un
  enlace reemplazado debe responder igual que uno inventado.
- Se rompe si: cambia el secreto de la base, porque los enlaces pendientes dejan de
  valer y hay que reenviar. O si el dominio de Resend envuelve los enlaces, porque la
  huella pasaría por sus servidores. La guía lo pide apagado, y se comprueba con un
  correo de prueba al encender.

**3. Quién invita lo dice un dato y lo exige la base.**
- Se decidió: una parte nueva del panel, `invitaciones`, en
  `control.parte_del_rol_del_equipo`, sembrada solo para el rol que administra. Cada
  puerta del equipo pide `identidad.equipo_puede('invitaciones')`, que ya exige el
  segundo paso. Dársela a otro rol es una fila con fecha. Como pasa con `accesos`, un
  rol que se ofrece por pedido no la puede llevar. Hoy es del rol de Talento, porque el
  panel vive ahí.
- Se descartó: reusar `accesos`, que da entrada a personas del equipo; la
  especificación pide un permiso aparte, y separarlas después obliga a migrar roles.
  También un permiso de `identidad.permiso`, que es de los negocios.
- Se rompe si: el sistema tiene su propio panel del equipo. Entonces la parte se suma a
  su rol, con otra fila.

**4. Vence por el reloj, y la vacían el primer toque o la vuelta del trabajo.**
- Se decidió: toda puerta compara `vence_en` con el reloj, así que una vencida no
  sirve aunque nadie la haya marcado. La puerta que la toca la marca y la vacía en la
  misma transacción. Una vuelta del trabajo, `identidad.vencer_invitaciones_al_sistema`,
  va por lotes y no espera candados: vacía las que nadie tocó y cancela sus envíos.
  Además olvida la cuenta que nació con la invitación si no tiene nada más: ni
  membresía, ni lugar en el equipo, ni ninguna sesión de Talento. Con eso identidad lo
  sabe sola, sin leer empleo. El olvido es `identidad.olvidar_cuenta`, que deja su
  resumen en `control.olvido`, y la migración le da a identidad permiso de anexar ahí.
  En el monorepo las cuentas son de Better Auth en `control`, y olvidar las vacía.
- Se descartó: vencer solo al leer, porque el correo quedaría para siempre si nadie
  vuelve. También colgarlo de `empleo.anonimizar_vencidos`, que no es de identidad, y
  olvidar con `empleo.olvidar_persona_de`, porque empleo decidiría algo del sistema.
- Se rompe si: alguien guarda datos de una persona fuera de Talento sin dejar rastro en
  su sesión. La regla queda escrita en `identidad.md`.

**5. El correo es un paquete, con una bandeja de identidad y su propia cuenta en
Resend** (DR, 12-dic-2026).
- Se decidió:
  - `paquetes/correo` trae el puerto, Resend por `fetch` (corre en Deno y en Node,
    PO-01), la firma de los avisos, el correo falso y la plantilla. No tiene tablas ni
    conoce módulos.
  - La bandeja `control.envio_de_correo` es de identidad, que hoy es la única que
    envía. Invitar anota el envío en su misma transacción (principio 6). El trabajo lo
    toma con `for update skip locked`, arma el correo con la dirección y el enlace de
    la invitación, lo envía con la llave `invitacion:{id}:{envio}` y anota el id de
    Resend. Si Resend no responde, reintenta con esperas que crecen, que son límites
    técnicos con nombre, hasta que la invitación vence. Una dirección que Resend
    rechaza queda como «no salió». Cancelar o reenviar cancela el envío pendiente en la
    misma transacción.
  - Los avisos de Resend llegan firmados. Un rebote o una queja se anotan en su envío
    y no bajan a «entregado». Un aviso sin firma, o con más de 5 minutos, no toca nada.
  - Va aparte del sitio y de la comunidad: otro equipo de Resend, un subdominio propio,
    su remitente y su llave. Si la comunidad agota su cupo o pierde su llave, las
    invitaciones siguen saliendo.
  - «Correo y contraseña» reusa el paquete, la bandeja (con su propio motivo), la ruta
    de avisos y el trabajo.
- Se descartó: un módulo `correo` con su esquema, porque cambia 05 y el enlace tendría
  que vivir en su tabla. También enviar dentro del pedido: con Resend caído no habría
  reintento, y el servidor de Talento tendría la llave. Y la cuenta de la comunidad,
  con la que se comparten cupo y reputación.
- Se rompe si: un segundo módulo manda correos. Entonces la bandeja pasa a un módulo
  `correo`, en su propia función. También si el reloj de los trabajos tarda: una
  invitación sale en la vuelta siguiente, que hoy son hasta 5 minutos (R9).

**6. La puerta del alta se abre solo con una invitación vigente del mismo correo.**
- Se decidió: es lo primero, como dice la decisión 4 de «Entrar con Google». En el
  sistema, el gancho de la cuenta la crea solo si el correo verificado tiene un alta
  vigente que viene de una invitación al sistema; la de un negocio de Talento no sirve.
  La sesión del sistema nace si la cuenta trabaja en un negocio con acceso o si tiene
  una invitación vigente para su correo. Lo dicen `identidad.entrada_al_sistema` y el
  disparador. Esa sesión sin negocio solo ve su invitación. Quien entra por `/entrar`
  con el Google invitado llega a su invitación, porque la web la busca antes de decir
  que no tiene acceso. Quien ya tiene cuenta entra con la misma, porque se la reconoce
  por Google y nunca por el correo. Después de Google el enlace ya no hace falta: la
  invitación se encuentra por el correo de la cuenta. Con otro Google se vuelve a
  `/acceso` con el correo invitado a la vista.
- Se descartó: pedir el enlace para crear la cuenta, porque quien entra por `/entrar`
  leería que no tiene acceso. También crear la cuenta al usar la invitación: Better
  Auth la crea cuando vuelve de Google.
- Se rompe si: Google devuelve un correo distinto del que escribió el equipo, como un
  Gmail con puntos. Se compara exacto y en minúsculas. La pantalla lo dice, y el equipo
  reenvía al correo de su Google.

**7. Nacer el negocio es una puerta, una transacción y una invitación.**
- Se decidió: `identidad.usar_invitacion_al_sistema` toma primero el candado de la
  invitación. Dos toques o dos equipos esperan en fila, y el segundo recibe el mismo
  negocio aunque traiga otro `op_id` u otro nombre. El `op_id` va a
  `control.alta_de_negocio`. En el mismo paso nacen:
  - la empresa sin identificador y la sede, que se llama como el negocio, sin dirección
    y con la zona de su país (`pais.zona_horaria`);
  - la dueña como principal y la situación desde el día de hoy en la zona de la sede;
  - el acceso, en `control.sistema_del_negocio`, que dice quién invitó y por qué
    invitación.

  Después, en la misma transacción, el servidor llama a `alEntrarAlNegocio`, que
  siembra los medios, los módulos y la caja de su sede (la T9 de la caja). Si algo
  falla no queda nada, y la invitación sigue pendiente. El plan y la situación llegan
  de «Su plan». Mientras esa pantalla no exista, el servidor toma la única combinación
  disponible de la oferta, sin nombrarla en el código, y con más de una pide elegir.
  Lo que se escribe antes de terminar vive en la pantalla: cerrarla no deja nada en la
  base. Al volver, la invitación sigue pendiente y la web vuelve al paso del nombre.
- Se descartó: crear el negocio al poner el nombre y completarlo en «Su plan», porque
  quedaría a medias y nadie lo podría abrir. Usar `identidad.abrir_negocio` tal cual
  tampoco sirve: pide RUC y dirección, y es de Talento. Su parte común se ordena en una
  función interna que llaman las dos. Y crear la caja aquí: el plan de la caja ya la
  siembra en tesorería, una por sede.
- Se rompe si: «Su plan» manda un plan o una situación que ya no se ofrecen. La base lo
  revisa con `configuracion.revisar_oferta` y la pantalla pide elegir otra vez.

**8. La situación tributaria y la oferta, en configuracion, y las construye esta
función** (DR, 12-dic-2026).
- Se decidió: la situación es el perfil fiscal con fecha de
  `03-nada-fijo-en-el-codigo.md`, y 05 le da los perfiles a `configuracion`. Sus
  códigos los siembra el paquete del país. Qué se ofrece es una decisión comercial con
  fecha y vive en una migración de `configuracion`. Identidad la anota con
  `configuracion.anotar_situacion`, que la aplicación no ejecuta. La invitación guarda
  el país sin clave foránea, porque entre módulos solo se apunta al núcleo, y lo revisa
  la puerta. Esta función adelanta la base de la T16 de «Medios de cobro», porque la
  necesita para nacer y para el negocio de Talento. A «Medios de cobro» le queda la
  pantalla «Su plan» (su T17).
- Se descartó: esperar a la T16 de «Medios de cobro», que espera a la web: ninguna
  dueña entraría antes. También una columna `situacion` en `nucleo.empresa`, porque no
  tendría fecha (RF-TRI-02).
- Se rompe si: «Medios de cobro» construye su T16 por su lado. Por eso va en «Lo que
  esto le cambia a otras funciones», y DN lo confirma en la solicitud de este plan.

**9. Al negocio de Talento se le enciende el sistema solo si cabe en la oferta.**
- Se decidió: si el correo es dueño principal de un negocio activo sin el sistema, la
  invitación lo nombra y no puede abrir otro. Invitar revisa que su país tenga un plan
  disponible con una situación disponible que pida identificador, porque ese negocio lo
  tiene. Hoy no hay ninguno: el equipo lee «Su situación tributaria todavía no está
  disponible» y no se anota nada. Al usarla se revisa otra vez que siga siendo su
  principal. Se anotan el acceso y la situación: la única disponible, o la que elija en
  «Su plan». Su gente entra con sus roles, porque el acceso es del negocio.
- Se descartó: deducir su régimen del RUC, que Talento no sabe.
- Se rompe si: el negocio paga un plan de Talento y toma el Básico del sistema. Lo
  decide «Medios de cobro» antes de vender un plan pagado.

**10. Lo anotado y las cifras, y el equipo no ve el negocio.**
- Se decidió: cada acción del equipo deja su fila en `control.anotacion_de_invitacion`.
  Revisar un correo también, porque muestra nombres de negocios. La lista dice la
  situación, quién y cuándo, y nunca qué negocio nació. Las cifras solo suman por mes:
  enviadas, usadas, vencidas, canceladas y la mediana de horas desde que se invita
  hasta que se usa. Si quien invitó deja el equipo, nada cambia, porque al usarse nadie
  pregunta por él, y otra persona que administra la puede cancelar.
- Se descartó: `control.anotacion_del_equipo`, cuya lista de tipos es de los accesos
  del equipo y que para ampliarse pide `-- contraer:`. También
  `control.lectura_del_equipo`, que es de empleo.
- Se rompe si: el panel lee datos del negocio. RF-NEG-11 sigue pidiendo el permiso de
  la dueña.

**11. `GET /api/negocio`, con lo que falta.**
- Se decidió: `empresa.identificadorTributario` y `locales[].direccion` pueden ser
  `null`, y se suma `situacion` (código y desde). Talento muestra «Sin RUC». Ninguna
  web en línea lee esta ruta, porque Talento hoy publica solo su maqueta, así que
  cambia en la misma solicitud que su pantalla.
- Se descartó: un valor de relleno, como un RUC vacío o una dirección «por completar»,
  que sería un dato falso.
- Se rompe si: una pantalla da por hecho que hay RUC. Su prueba cubre el negocio sin
  RUC.

**12. El país se elige de una lista, y el tope del día es de 20** (DR, 12-dic-2026,
el tope).
- Se decidió: el equipo elige el país de `configuracion.pais_ofrecido`; hoy solo está
  el Perú, ya puesto. El negocio nace con la zona, los medios y las situaciones de ese
  país, y el correo sale en el idioma de su catálogo. El equipo envía hasta 20
  invitaciones por día entre todos, contando los reenvíos: alcanza para la meta de hoy
  (unos 16 negocios al mes) y frena a una cuenta robada.
- Se descartó: tomar el país del servidor, que sería una constante. Un tope de 50, que
  deja a una cuenta robada gastar la mitad del cupo gratis del día, que comparten los
  códigos de «Correo y contraseña».
- Se rompe si: un país se ofrece sin su paquete sembrado. La oferta lo revisa al
  habilitarlo.

**13. Resend entra en la lista y en el aviso antes del primer correo.**
- Se decidió: Resend se suma a `destinatarios.json` como encargado: envía los correos
  del sistema, recibe el correo y el enlace, y está en Estados Unidos. El aviso del
  sistema lo nombra, con nueva versión y nueva huella. Una prueba cruza el aviso con la
  lista. Lo anotado al usar la invitación dice qué versión vio. La llave de envío la
  pone un administrador después del trámite.
- Se descartó: esperar al primer envío para escribirlo.
- Se rompe si: el aviso se publica sin revisión legal. «La web se publica sola» ya la
  pide antes de encender.

## Pruebas

B es la base; C, una carrera en PostgreSQL; S, el servidor; W, el navegador con
Playwright; H, las herramientas del repositorio.

| Código | Caso | Dónde |
|---|---|---|
| RF-NEG-01 | Solo quien tiene la parte `invitaciones` y dio su segundo paso invita, reenvía y cancela. Quien solo mira cifras, quien revisa y quien administra sin segundo paso no pueden, aunque llamen a la puerta | B, S |
| RF-NEG-01 | Se guarda la huella del enlace y nunca el enlace. Un correo no tiene dos pendientes, y una vencida que nadie marcó no estorba | B |
| RF-NEG-01 | Reenviar deja sin valor el enlace anterior y el nuevo vale 7 días | B, S |
| RF-NEG-01 | Cancelar: el enlace dice que se canceló, el gancho ya no crea la cuenta y el envío pendiente no sale | B, S |
| RF-NEG-01 | Al usarse, vencer o cancelarse, el correo y la nota quedan vacíos, también en su alta y en su envío | B |
| RF-NEG-01 | Con el Google invitado nacen la cuenta y el negocio. Con otro Google no queda cuenta, sesión ni negocio, y la pantalla muestra el correo invitado | S, W |
| RF-NEG-01 | Vencida, usada o cancelada: el título dice cuál y nunca el correo. Un enlace inventado responde igual que uno reemplazado | S, W |
| RF-NEG-01 | Quien entra por `/entrar` con el Google invitado llega a su invitación | W |
| RF-NEG-01 | Quien tiene cuenta de Talento entra con la misma, y no nace otra | S |
| RF-NEG-01 | Negocio de Talento: con «con RUC» habilitado en un ensayo, el mismo negocio tiene el sistema y su encargado entra con su rol. Sin habilitarlo, el equipo lo lee y no se anota nada | B, S |
| RF-NEG-01 | Queda anotado quién invitó, reenvió y canceló. Si esa persona deja el equipo, la invitación vale y otra la cancela | B |
| RF-NEG-01 | Un rebote firmado se ve en la lista. Sin firma, o con más de 5 minutos, 401 y nada cambia | S |
| RF-NEG-01 | Resend no responde: queda por enviar, se reintenta y sale una sola vez | S |
| RF-NEG-01 | Vence sin usarse: la cuenta que nació con ella y no tiene nada más queda olvidada; la que venía de Talento no | B |
| RF-NEG-01 | Si la siembra falla a mitad de camino, no queda negocio ni acceso, y la invitación sigue pendiente | S |
| RF-NEG-01 | Cada acceso creado dice qué versión del aviso vio y si la cuenta venía de Talento | B |
| RF-NEG-01 | Dos toques, o dos equipos a la vez: nace un solo negocio y los dos reciben el mismo | C |
| RF-NEG-01 | Cancelar o vencer mientras nace: nace entero o no nace, y la invitación queda en una sola situación | C |
| RF-NEG-01 | Dos personas reenvían a la vez: una gana y la otra lee que ya cambió | C |
| RF-NEG-01 | Dos invitaciones al mismo correo a la vez: queda una pendiente | C |
| RF-NEG-03 | Nace con una empresa sin identificador y una sede sin dirección con la zona de su país | B |
| RF-NEG-03 | Al nacer por la ruta, su sede tiene su caja (con la T9 de la caja en `main`) | S |
| RF-NEG-04 | Ella queda como dueña principal. El negocio de Talento conserva a su principal | B |
| RF-TRI-02 | Nace «sin RUC» desde ese día en la zona de su sede. La base impide dos tramos que se cruzan. Una situación con identificador no se anota a una empresa sin él | B |
| RF-TRI-02 | `GET /api/negocio` responde sin RUC ni dirección, con su situación, y Talento muestra «Sin RUC» | S, W |
| RNF-SEG-01 | Quien invitó no abre el negocio que nació (404), y la lista del equipo no trae ni su nombre ni su id | B, S |
| RNF-SEG-01 | Quien ya usa el sistema tiene dos negocios, y ninguno ve los datos del otro | B, S |
| RNF-SEG-01 | Las rutas del equipo responden 404 a quien no es del equipo o no tiene la parte. Las de la dueña no le responden a otra cuenta | S |
| RNF-PRI-03 | La lista de quién recibe datos incluye a Resend, con su país | H |
| RNF-PRI-03 | El aviso del sistema nombra a cada destinatario de la lista que recibe datos del sistema | H |
| RNF-CFG-01 | Con los días en 3, vence a los 3. Una fila le da la parte a otro rol. Con el tope en 2, la tercera no sale | B |
| RNF-CFG-01 | Con el tope en 2, muchas invitaciones a la vez dejan solo dos | C |
| RNF-CFG-01 | Un segundo país de ensayo en la lista sale para elegir, y su negocio nace con su zona. Un plan o una situación deshabilitados no dejan nacer | B |
| RNF-USA-01 | Todo texto, también el del correo, sale del catálogo y pasa su revisión. Cinco dueñas sin contexto: cuatro llegan solas | S, W, y a mano |
| EX-04 | Sin internet, o con Google o el servidor caídos, la pantalla dice qué pasó y qué hacer, y el nombre escrito sigue ahí | W |
| EX-10 | Un solo botón principal por pantalla; axe de noche y de día, solo con el teclado, a 375 y a 1280 píxeles | W |
| EX-13 | Solo se pregunta el nombre: el país, el plan y la situación salen solos cuando hay una sola opción. Un nombre vacío o muy largo dice cómo arreglarlo. Dos negocios se pueden llamar igual | B, W |

**Una prueba que ya existe cambia a la vista:** la de «Entrar con Google» que dice que
el gancho del sistema «niega toda cuenta nueva». Pasa a decir «toda cuenta nueva sin
una invitación al sistema». Lo que comprueba para un Google sin invitación sigue
igual.

## Riesgos

- **Dos a la vez.** Los candados van siempre en este orden: el tope del día, la
  invitación y después su alta. Nacer, cancelar, reenviar y vencer toman el de la
  invitación. La vuelta del trabajo nunca espera (`skip locked`). Reenviar y cancelar
  van sobre la versión que vio la pantalla. Las carreras de arriba lo prueban cien
  veces cada una.
- **Resend caído, o tres días sin red.** La invitación existe desde que se escribe, y
  su envío espera en la bandeja. La lista dice «Todavía no sale» y después «Enviado».
  Si Resend vuelve, sale una sola vez, gracias a la llave de idempotencia. Si pasan los
  7 días, vence, y el equipo puede reenviar mientras tanto. Lo que vence sin salir no
  deja correo guardado.
- **Google caído.** La dueña lee en `/acceso` que Google no respondió y puede
  reintentar. Cuando exista «Correo y contraseña», crea una contraseña desde el mismo
  enlace.
- **Un correo que ya salió y se cancela.** El correo llega, pero el enlace dice que se
  canceló.
- **Una persona sin ayuda.** Si la dueña entra con otro Google, ve cuál es el correo
  invitado. Si no encuentra el correo, entra por `/entrar`. Si la invitación venció, el
  título se lo dice y le ofrece pedir otra. El equipo ve si el correo rebotó, y cuánto
  tarda cada dueña es una cifra que se mira [HIPÓTESIS: 10 minutos del equipo por
  negocio; se mide con los primeros 20].
- **Un Gmail con puntos.** Google devuelve la forma de la cuenta, y si el equipo la
  escribió distinta, no coincide. La pantalla lo dice y el equipo reenvía. Se cuenta
  con los primeros 20.
- **Cien mil negocios.** Es una invitación por negocio, uno a tres envíos cada una, y lo
  anotado crece con cada acción. Todo va por cursor, con índices parciales sobre lo
  pendiente. Los códigos de «Correo y contraseña» sumarán cerca de un millón de envíos
  al año. Sus filas no guardan nada personal después de vaciarse, y si crecen de más se
  parten por fecha. El tope por día es un freno: con cientos de negocios al mes, hay que
  volver a mirar esta función (sección 15 de la brújula).
- **Un segundo país.** Trae sus situaciones, su zona y su catálogo de textos. Se ofrece
  con una fila. El enlace, la huella y el tope no dependen del país.

## Qué no cambia

- Talento: abrir un negocio (RF-TAL-02), su alta, sus rutas, su cookie y la invitación
  del dueño a su gente (R6).
- `identidad.abrir_negocio` hace lo mismo; solo se ordena su parte común.
- El portero, y cómo se abre un negocio con la llave de Talento.
- La caja: la siembra tesorería, como dice su plan.
- La comunidad, su cuenta de Resend y su remitente. `sistema/` y el sitio.
- La tabla de módulos de 05. Nada baja al teléfono.

## En qué solicitudes va

| Solicitud | Qué trae | Espera a |
|---|---|---|
| 1. La base | El negocio sin RUC, la situación, la oferta, la invitación, la bandeja, las puertas, la puerta del alta, vencer y olvidar, y las carreras | Este plan en `main` y la solicitud 1 de «Entrar con Google» |
| 2. El correo y las rutas | `paquetes/correo`, los trabajos, la ruta de avisos, las rutas, `GET /api/negocio`, Resend en la lista y el aviso, y los textos | La 1, y la T9 de la caja para la prueba de la caja. El aviso espera además la solicitud 2 de «Entrar con Google» |
| 3. La web de la dueña | `/acceso`, `/acceso/negocio`, y los cambios en `/entrar` y `/elegir-negocio` | La 2 y la solicitud 2 de «Entrar con Google» |
| 4. La pestaña del equipo | Invitar, la lista y las cifras | La 2, y la solicitud 4 de R13 (la tabla, las píldoras y el marco de R12) |

El paquete `paquetes/correo` no necesita la base y puede ir a la vez que la 1, en
otra rama.

## Lo que esto le cambia a otras funciones

- **«Entrar con Google»:** se reemplazan su `identidad.entrada_al_sistema` y su
  disparador de la sesión, y el gancho de la cuenta deja pasar a quien trae una
  invitación. `/elegir-negocio` y `/` preguntan por la invitación antes de decir «sin
  acceso». Una sesión sin roles usa los tiempos más cortos, como ya dice su decisión 2.
- **«Medios de cobro» (DN):** la base de su T16 (la oferta del registro y la situación)
  la construye esta función. Su T17 queda con la pantalla «Su plan», que lee
  `configuracion.oferta_del_registro` y manda el plan y la situación a
  `POST /api/acceso/{id}/negocio`. DN confirma en la solicitud de este plan la
  aclaración «la dueña elige su plan al crear su acceso».
- **«Abrir y cerrar la caja» (DN):** nada cambia. Su T9 siembra la caja del negocio que
  nace aquí, por `alEntrarAlNegocio`.
- **«Correo y contraseña»:** reusa `paquetes/correo`, la bandeja (con su motivo),
  `POST /api/correo/avisos` y el trabajo. Crea la contraseña desde la invitación con el
  enlace como prueba del buzón. Por eso el enlace no queda en el navegador: `/acceso`
  lo borra al salir.
- **R13:** la pestaña de accesos suma las invitaciones. La parte `invitaciones` entra
  al catálogo de partes y las cifras de invitaciones al panel.
- **«Acceso entre sistemas»:** su disparador «sin cadenas» cuida también la parte
  `invitaciones`.
- **R9:** el servidor de trabajos suma `enviar_correos` y `vencer_invitaciones`, con sus
  llaves. Quien una segundo trae `main`.
- **«La web se publica sola»:** el aviso de Resend pasa por el Worker hacia la función
  `gestion`, que suma `GESTION_CORREO_AVISOS_SECRETO`.
- **Talento:** `GET /api/negocio` puede venir sin RUC ni dirección. Un negocio nacido
  en el sistema que quiera publicar en Talento completa antes su RUC y su dirección.
  `empleo.trabajo_ruc_de` responde «sin RUC» cuando no hay identificador.
- **«La web arranca» (FE):** la situación tributaria ya existe como dato con fecha, y su
  menú la puede leer.

## Skills y revisores

- **La base:** skill `base-de-datos` y subagente `revisor-de-base`. La lista de BD-16 y
  la excepción de sellos van a la vista en 02 (06-antes-de-unir).
- **Las rutas:** `ruta-de-api`. **Los datos de Coddvisor:** `personalizacion`. **El país
  y la situación:** `dinero-y-leyes`.
- **El correo, las pantallas y los textos:** `sistema-de-diseno` con
  `design-taste-frontend` para `PlantillaDeCorreo`; `pantalla` y `textos`; subagente
  `revisor-de-pantallas`.
- **Revisores:** `revisor-concurrencia` y `revisor-estados-imposibles` en la 1;
  `revisor-reglas-del-proyecto` en todas.
- **`/revision-adversaria`** en las solicitudes 1 y 2: tocan quién entra, datos
  personales, una ruta que acepta pedidos de afuera y una llave nueva.
- `pnpm verificar` en la raíz y `npm run verificar` en `sistema/`.
