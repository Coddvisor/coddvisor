# Dar acceso por invitación

Autor: DR
Fecha: 2026-12-12
Aprobó: FA, 2026-12-20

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
- T16, T28, T29, T32 y T34 a T37 esperan a la ficha, los pasos 9 y 12 de
  `../../propuestas/bases-por-producto.md`: son las que tocan las dos bases («En qué
  base vive», abajo). Las demás no esperan por eso.
- La caja del negocio nuevo la siembra tesorería al entrar al negocio
  (`tesoreria.sembrar_cajas()`, la T9 de `../2026-12-12-abrir-y-cerrar-la-caja/`),
  por el mismo `alEntrarAlNegocio` que siembra los medios. Esta función no crea
  otra caja ni espera esa tarea: la prueba de la caja es de ese plan.
- La pestaña del equipo espera a las pantallas de R13 (su solicitud 4).
- Cada clave del catálogo de textos entra en la tarea que la usa primero: la
  revisión del catálogo frena una clave que se usa y no existe, y una que existe y
  nadie usa.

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

## En qué base vive

Este plan se escribió con una sola base. Desde el 20-dic-2026 son dos
(`../../propuestas/bases-por-producto.md`): la pública `coddvisor-talento-comunidad`,
que es el registro de las cuentas, y la del ERP, `coddvisor-gestion`, que trabaja con
una copia numerada de cada negocio, la ficha. La invitación y el negocio nacen en el
registro. Su tienda (los medios, los módulos, la caja y los tiempos de sesión) nace en
el ERP. (Cambio del 22-dic-2026, paso 8.)

| Qué | Base | Carpeta de `paquetes/base/` |
|---|---|---|
| El negocio cabe sin RUC ni dirección (T2) | Las dos: la copia del ERP tiene que admitir las mismas filas | `migraciones-comun/`, con `-- contraer:` |
| Ordenar la parte común de `identidad.abrir_negocio` (T12) | El registro. Escribe en tablas de las cuentas, y la revisión de la regla 6 frena una común que las llena, también desde el cuerpo de una función. La del ERP queda como está: ahí no nace ningún negocio | `migraciones-talento-comunidad/`. `abrir_negocio` y la función interna llevan su línea en `DERIVA_PERMITIDA` |
| La situación tributaria y lo que se ofrece al registrarse (T4 y T5) | El registro | `migraciones-talento-comunidad/`. Las tablas ya tienen dueño en `paquetes/base/destinos.ts`; `anotar_situacion`, `oferta_del_registro` y `revisar_oferta` se suman a `FUNCIONES`, como de las cuentas, y a la regla 6 de BD-15 |
| La invitación, lo anotado, la bandeja del correo, las claves de `identidad.regla` y la parte `invitaciones` (T7) | El registro | `migraciones-talento-comunidad/` |
| Las puertas del equipo y de la dueña, la puerta del alta, vencer, olvidar y la bandeja (T8 a T10 y T13 a T18) | El registro: nombran la invitación, que solo existe ahí | `migraciones-talento-comunidad/` |
| Las situaciones y la oferta del Perú | El registro | Semilla: `sembrarPeru`, en `paquetes/paises/pe/semillas.ts`, y no la del ERP |
| Las columnas nuevas de tablas que están en las dos (`control.alta_permitida`, y en `control.sistema_del_negocio` por qué invitación se dio) | Las dos, vacías en el ERP | `migraciones-comun/`, sin clave hacia la invitación, como ya está `invitacion_id` |
| Los permisos que un rol de las dos bases necesita sobre algo de las cuentas: que las puertas de identidad anexen en `control.sistema_del_negocio` (T14), que las de configuración lean la empresa y la sede (T4), y que los trabajos usen el esquema `identidad` (T18) | Las dos: dados en una sola, la hacen distinta de la otra | `migraciones-comun/`, antes de la migración que los usa |

Cada tabla o función que queda solo en el registro lleva su línea y su porqué en
`DERIVA_PERMITIDA` (`paquetes/base/deriva.ts`). Las que están en las dos y aquí se
reemplazan solo en el registro (`identidad.entrada_al_sistema`, la función del
disparador de la sesión e `identidad.olvidar_cuenta`) van además en `DE_CADA_BASE`
(`paquetes/base/destinos.ts`) y en la regla 6 de BD-15: así ninguna común las pisa
después y borra la parte de la invitación.

**Lo que deja de caber en una transacción.** Dos cosas:

- Que nazca el negocio y su tienda. La decisión 7 dice cómo se parte.
- Olvidar a una persona que ya está en el ERP. `identidad.olvidar_cuenta` vacía lo del
  registro, y el ERP vacía su copia y sus sesiones, repitiendo el pedido hasta que se
  confirme (el punto 10 de la ficha). A quien solo tuvo una invitación se la olvida entera
  en el registro (T17), porque nunca llegó al ERP.

**Lo que este plan le deja a la especificación de la ficha:**

- **Qué servidor atiende `/acceso`,** que escribe en el registro. Se recomienda uno del
  registro, **en su propia dirección y nunca bajo app.coddvisor.com**, con su cookie y su
  cliente de Google. A app.coddvisor.com el navegador le manda la cookie de la sesión del
  ERP: si ahí respondiera un servidor del registro, el más expuesto, quien lo tome
  entraría a la caja con ella. La otra salida es que la atienda `gestion`, con un rol que
  en el registro solo ejecuta las puertas de la dueña. Con cualquiera de las dos, ningún
  pedido que lleve la cookie del ERP llega a un servidor del registro.
- **Cómo sabe `/entrar` que hay una invitación o un negocio en camino.** La base del ERP
  no conoce ninguno de los dos hasta que llega la ficha. Tiene que preguntarle al
  registro, con un tiempo máximo y sin frenar a quien ya tiene negocio. Con eso se
  reescribe la decisión 6.
- **Con qué sesión mira la dueña su invitación.** Todavía no tiene negocio, y la base
  del ERP rechaza su sesión. Cuando su negocio llega al ERP, entra con Google otra vez,
  porque el registro no puede fabricarle la entrada.
- **Qué ve mientras su tienda se prepara,** y qué lee si tarda. Son dos casos: si la
  ficha no llegó, solo lo sabe el registro, y lo dice `/acceso`; si llegó y falló la
  siembra, lo dice el ERP.
- **El plan del negocio tiene que viajar.** Sin él, la siembra toma los módulos y los
  medios del plan gratuito, y volver a entrar no los corrige. La puerta que recibe la
  ficha rechaza una sin plan, sin empresa con su país o sin sede.
- **La situación tributaria tiene que viajar.** `GET /api/negocio` la responde, y vender
  la va a necesitar para sus asientos. Sus dos tablas nacen solo en el registro: el paso
  12 las crea también en el ERP. La situación de una empresa es un dato personal, porque
  la de una persona natural deja ver en qué rango están sus ingresos: su columna va
  marcada `[personal]`, viaja con su finalidad escrita y se vacía en las dos bases.
- **Dónde corre el envío del correo.** La bandeja vive en el registro, y en Supabase las
  llaves son de todo el proyecto: quien tome el servidor de Talento podría mandar
  correos con el remitente del sistema (ver «Riesgos»).

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| **El negocio cabe sin RUC ni dirección.** El identificador de la empresa y la dirección de la sede admiten vacío, y sale la regla «distrito o ubigeo». Va en una migración `-- contraer:` que solo afloja. Una prueba de `empleo` comprueba que un negocio sin ellos no publica | Una migración nueva en `paquetes/base/migraciones-comun/`; `modulos/empleo/pruebas/` | RF-TRI-02, RF-NEG-03, RF-TAL-04 |
| **La situación tributaria con fecha.** `configuracion.situacion_tributaria` es un catálogo por país (código, clave de texto, orden y si pide identificador), sembrado por el paquete del Perú con sin RUC, Nuevo RUS y con RUC. `configuracion.situacion_de_la_empresa` (custodia) guarda tramos por empresa, por día en la zona de su sede, sin cruces. La puerta `configuracion.anotar_situacion` la ejecuta solo identidad. Una situación que pide identificador no se anota a una empresa que no lo tiene | Migración nueva; `paquetes/paises/pe/semillas.ts` | RF-TRI-02, RNF-CFG-01 |
| **Qué se ofrece al registrarse.** `configuracion.pais_ofrecido`, `plan_en_el_registro` y `situacion_en_el_registro`: catálogos con fecha, orden y `disponible` o `proximamente`, con la forma que pide la T16 de «Medios de cobro». Puertas `oferta_del_registro(pais)` y `revisar_oferta`. De fábrica: el Perú, el Básico y sin RUC disponibles, y lo demás próximamente. Es esa T16, adelantada; su pantalla sigue en su T17 | La misma migración | RF-PLA-03, RNF-CFG-01, RF-NEG-01 |
| **La invitación.** `control.invitacion_al_sistema` (control, de identidad) guarda el correo y la nota (`[personal]`, solo mientras está pendiente), el país, el negocio de Talento si lo hay, la huella del enlace, el número de envío, `vence_en` y la situación (pendiente, usada, vencida o cancelada). Al usarse suma la cuenta que la usó, el negocio que nació o se encendió, la versión del aviso que vio y de dónde venía la cuenta. Hay un solo pendiente por correo. Da un alta permitida (`control.alta_permitida.invitacion_al_sistema_id`), que vence y se vacía con ella | Migración nueva; `paquetes/base/verificador.ts` (BD-16); `02-base-de-datos.md` | RF-NEG-01, RNF-CFG-01 |
| **Lo anotado.** `control.anotacion_de_invitacion` solo se anexa: revisó (solo quién y cuándo, nunca el correo revisado), invitó, reenvió, canceló, se usó y venció, con quién y cuándo. El quién se vacía pasados `identidad.anos_de_retencion_del_equipo` | La misma | RF-NEG-01, RNF-SEG-01 |
| **La bandeja del correo.** `control.envio_de_correo` (control) guarda cada correo que manda identidad: su motivo (hoy, solo invitación), la invitación a la que va, el número de envío, la situación (por enviar, enviado, entregado, rebotó, queja, no salió o cancelado), los intentos, el próximo intento y el id de Resend (`[personal]`, se vacía al terminar). No guarda el correo ni el enlace: salen de la invitación al enviar. Nace solo con lo que esta función usa: los códigos de «Correo y contraseña» salen de otra bandeja, la del ERP (cambio del 22-dic-2026) | La misma | RF-NEG-01 |
| **Los datos de Coddvisor.** En `identidad.regla`, claves nuevas: `dias_de_la_invitacion_al_sistema` (7), `invitaciones_al_sistema_por_dia` (20) y `largo_del_nombre_del_negocio` (80). `dias_de_la_invitacion` (R6) sigue siendo de las invitaciones de un negocio. En `control.parte_del_rol_del_equipo`: la parte `invitaciones`, solo del rol que administra. Un rol que se ofrece por pedido no la puede llevar | La misma | RNF-CFG-01, RF-NEG-01, RF-TAL-25 |
| **Las puertas del equipo.** `revisar_correo_para_invitar`, `invitar_al_sistema`, `reenviar_invitacion_al_sistema` y `cancelar_invitacion_al_sistema` (las dos sobre la versión que vio la pantalla), `invitaciones_del_equipo` (por cursor y sin el negocio) y `cifras_de_invitaciones` (solo sumas). Todas piden `identidad.equipo_puede('invitaciones')` | La misma | RF-NEG-01, RNF-SEG-01, RNF-CFG-01, RF-TAL-25 |
| **Las puertas de la dueña.** `ver_acceso(huella)`, sin sesión. `mi_acceso()`, con la persona abierta. `usar_invitacion_al_sistema(op_id, invitacion, nombre, plan, situacion, aviso)` hace en una transacción el negocio nuevo (empresa, sede, dueña principal, situación de la empresa y acceso) o, si es de Talento, el acceso y la situación de su empresa | La misma | RF-NEG-01, RF-NEG-03, RF-NEG-04, RF-TRI-02, RF-PLA-03, EX-13 |
| **La puerta del alta en el sistema.** `identidad.entrada_al_sistema` y el disparador de la sesión, los dos de «Entrar con Google», aceptan también a quien tiene una invitación vigente para su correo. En el sistema, el gancho de la cuenta la crea solo con un alta que viene de una invitación al sistema | Migración (`-- reemplaza:`); `modulos/identidad/servidor/autenticacion.ts` | RF-NEG-01, RNF-SEG-01 |
| **Vencer y olvidar.** `identidad.vencer_invitaciones_al_sistema(lote)` vence, vacía, cancela los envíos pendientes y olvida la cuenta que nació con la invitación si no tiene nada más. `identidad.olvidar_cuenta` vence también las invitaciones al sistema | Migración | RF-NEG-01 |
| **El paquete del correo.** `paquetes/correo`, nuevo: el puerto `Correo`, Resend por `fetch` con llave de idempotencia y tiempo de espera, la firma de sus avisos con WebCrypto, un correo falso para las pruebas y `PlantillaDeCorreo`, hecha con los tokens | `paquetes/correo/` | RF-NEG-01, RNF-USA-01 |
| **Enviar.** Identidad arma el correo desde el catálogo y lo manda con `enviarCorreosPendientes`. En el servidor de trabajos corren `enviar_correos` y `vencer_invitaciones` | `modulos/identidad/servidor/correo.ts`, `aplicaciones/servidor/src/trabajos.ts` | RF-NEG-01, RNF-USA-01 |
| **Los avisos de Resend.** `POST /api/correo/avisos` es la única ruta que no pide el origen: pide la firma | `modulos/identidad/servidor/rutas-del-correo.ts`, `aplicaciones/servidor/src/app.ts` | RF-NEG-01, RNF-SEG-01 |
| **Las rutas del equipo,** en el servidor de Talento: `POST /api/equipo/invitaciones/revisar`, `POST /api/equipo/invitaciones`, `.../{id}/reenviar`, `.../{id}/cancelar`, `GET /api/equipo/invitaciones` y `GET /api/equipo/invitaciones/cifras` | `modulos/identidad/contratos/invitaciones.ts`, `servidor/rutas-de-invitaciones.ts` | RF-NEG-01, RNF-SEG-01, EX-04 |
| **Las rutas de la dueña,** en el servidor que diga la ficha: `POST /api/acceso/ver` (sin sesión, con el freno por IP), `GET /api/acceso` y `POST /api/acceso/{id}/negocio`. El negocio nace en el registro. Después, al entrar al sistema, `alEntrarAlNegocio` siembra en la base del ERP los medios, los módulos y, desde la T9 de la caja, su caja (decisión 7) | Los mismos archivos; `aplicaciones/servidor/src/gestion.ts` | RF-NEG-01, RF-NEG-03, EX-13 |
| **`GET /api/negocio`** responde con el RUC y la dirección que pueden faltar, y con la situación tributaria vigente de su empresa. La cuenta de Talento muestra «Sin RUC» | `modulos/identidad/contratos/negocio.ts`, `servidor/rutas.ts`; `aplicaciones/talento/src/rutas/cuenta.tsx` | RF-TRI-02, RF-TAL-02 |
| **Resend, en la lista y en el aviso** | `arquitectura/consultas/destinatarios.json`, `herramientas/destinatarios.test.ts`, el aviso del sistema en `paquetes/textos/catalogo/es-PE/` | RNF-PRI-03 |
| **Textos:** `identidad.acceso.*`, `identidad.equipo.invitaciones.*`, el correo y los errores | `paquetes/textos/catalogo/es-PE/identidad.json` | RNF-USA-01, EX-04 |
| **La web de la dueña:** `/acceso` y `/acceso/negocio`. `/entrar` y `/elegir-negocio` llevan a la invitación | `aplicaciones/web/` | RF-NEG-01, EX-04, EX-10, EX-13, RNF-USA-01 |
| **La pestaña del equipo:** invitar con confirmación, la lista, reenviar, cancelar y las cifras. Es la parte de accesos del panel, que suma RF-TAL-25 en esta solicitud (a aprobar por la fundadora) | `aplicaciones/talento/src/rutas/equipo/`; `arquitectura/talento/RF-TAL.md` | RF-NEG-01, RF-TAL-25, EX-04, EX-10 |
| **Documentos:** las páginas de identidad y configuracion, BD-16 y la excepción de sellos en 02, y `paquetes/LEEME.md` | `arquitectura/modulos/`, `arquitectura/bases/02-base-de-datos.md`, `paquetes/LEEME.md` | RF-NEG-01, RNF-SEG-01 |

Todo lo de la invitación es de `identidad`, y la situación y la oferta son de
`configuracion`. La caja es de `tesoreria`. La tabla de módulos de `05-modulos.md` no
cambia: identidad ya usa a configuracion, y `paquetes/correo` es un paquete, no un
módulo. Nada baja al teléfono. Lo único que es libro es
`control.anotacion_de_invitacion`. `configuracion.situacion_de_la_empresa` lleva
tramos que no se pisan.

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
| `ACCESO_CORREO_LLAVE` | En los trabajos del registro, donde está la bandeja | Envía. Es una llave que solo envía y solo desde el subdominio del sistema: el programa de Talento no la lee, pero vive en su mismo proyecto (ver «Riesgos») |
| `ACCESO_CORREO_REMITENTE` | En los trabajos. No es secreta | La dirección que firma, del subdominio propio del sistema |
| `ACCESO_CORREO_AVISOS_SECRETO` | En el servidor de Talento, que es el del registro (T26) | Comprueba la firma de los avisos de Resend. (Cambio del 22-dic-2026: las tres empezaban con `GESTION_`, que ahora nombra solo lo del ERP. Él tiene su propia llave del correo, y no puede terminar aquí) |
| `ACCESO_ORIGEN` (nombre por confirmar) | En los trabajos del registro. No es secreta | La dirección de `/acceso`, que va en el enlace del correo. Su valor lo dice la ficha. (Cambio del 22-dic-2026: antes era `GESTION_ORIGEN`, la dirección del ERP) |

**Lo que cambia el negocio:** nada. **Lo que cambia Coddvisor sin tocar el programa,**
con una migración que aprueba un administrador: los días que vale la invitación, el
tope de envíos por día, el largo del nombre del negocio, qué rol invita, qué países
se ofrecen y qué plan y situación están disponibles. Los dos topes del día se
cuentan por el día UTC, que es el del proveedor de correo. **Lo que no se configura:** que el enlace sirva una sola vez y se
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
  `control.lectura_del_equipo`, y se escribe en 02 en la solicitud 1 (T7), junto
  con la revisión que la permite y su prueba.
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
  Ese permiso es una excepción a BD-05, cerrada a esa función y a esa tabla, y se
  escribe en 02 en la solicitud 1 (T17), con su prueba.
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
    envía. Nace solo con lo que pide esta función. (Cambio del 22-dic-2026: antes
    traía ya el motivo «código» y una parte cifrada para «Correo y contraseña». Sus
    códigos salen de una bandeja propia del ERP, y aquí quedarían sin uso.) Invitar
    anota el envío en su misma transacción (principio 6). El trabajo lo toma con
    `for update skip locked`, arma el correo con la dirección y el enlace de la
    invitación, lo envía con la llave `invitacion:{id}:{envio}` y anota el id de Resend. Si Resend no responde, reintenta con esperas que crecen, que son límites
    técnicos con nombre, hasta que la invitación vence. Una dirección que Resend
    rechaza queda como «no salió». Cancelar o reenviar cancela el envío pendiente en la
    misma transacción.
  - Los avisos de Resend llegan firmados. Un rebote o una queja se anotan en su envío
    y no bajan a «entregado». Un aviso sin firma, o más viejo que
    `ANTIGUEDAD_MAXIMA_DEL_AVISO` (5 minutos, un límite técnico en
    `paquetes/correo/limites.ts`), no toca nada.
  - Va aparte del sitio y de la comunidad: otro equipo de Resend, un subdominio propio,
    su remitente y su llave. Si la comunidad agota su cupo o pierde su llave, las
    invitaciones siguen saliendo.
  - «Correo y contraseña» reusa solo el paquete. Su bandeja, su equipo de Resend y su
    trabajo son del ERP, porque la contraseña vive solo ahí (su decisión 19).
- Se descartó: un módulo `correo` con su esquema, porque cambia 05 y el enlace tendría
  que vivir en su tabla. También enviar dentro del pedido: con Resend caído no habría
  reintento. Y la cuenta de la comunidad,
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
  que no tiene acceso. Quien ya tiene cuenta entra con la misma, porque Google la
  reconoce por su identificador y un Google distinto no se une por el correo.
  «Correo y contraseña» suma otra forma de probar el buzón, con un código, sin unirle
  otro Google a la cuenta (su decisión 10). Este enlace no sirve de prueba: con él, quien
  no usa Google abre su negocio, y nada más (su decisión 18). Después de Google el enlace
  ya no hace falta: la invitación se encuentra por el correo de la cuenta. Con otro Google se vuelve a
  `/acceso` con el correo invitado a la vista.
- Se descartó: pedir el enlace para crear la cuenta, porque quien entra por `/entrar`
  leería que no tiene acceso. También crear la cuenta al usar la invitación: Better
  Auth la crea cuando vuelve de Google.
- Se rompe si: Google devuelve un correo distinto del que escribió el equipo, como un
  Gmail con puntos. Se compara exacto y en minúsculas. La pantalla lo dice, y el equipo
  reenvía al correo de su Google.
- **Con dos bases se reescribe en la ficha** (cambio del 22-dic-2026). Las sesiones del
  sistema viven en la base del ERP, que no conoce la invitación: ahí no puede nacer «esa
  sesión sin negocio», ni la web encontrarla al entrar por `/entrar`. Lo que se mantiene
  es la regla: sin una invitación vigente del mismo correo no se crea la cuenta. Con qué
  sesión la mira y quién le avisa a `/entrar` está en «En qué base vive».

**7. Nacer el negocio es una puerta, una transacción y una invitación; su tienda viene
después.** (Cambio del 22-dic-2026: antes el negocio y su tienda nacían en la misma
transacción, y si la siembra fallaba no quedaba ninguno.)
- Se decidió: `identidad.usar_invitacion_al_sistema` toma primero el candado de la
  invitación. Dos toques o dos equipos esperan en fila, y el segundo recibe el mismo
  negocio aunque traiga otro `op_id` u otro nombre. El `op_id` va a
  `control.alta_de_negocio`. En el mismo paso nacen:
  - la empresa sin identificador y la sede, que se llama como el negocio, sin dirección
    y con la zona de su país (`pais.zona_horaria`);
  - la dueña como principal y la situación desde el día de hoy en la zona de la sede;
  - el acceso, en `control.sistema_del_negocio`, que dice quién invitó y por qué
    invitación.

  Esa transacción es toda del registro: si algo falla no queda nada, y la invitación
  sigue pendiente. Lo que sigue pasa en la base del ERP, en otra:
  - la ficha lleva el negocio, su plan, su empresa, su sede, su gente y su acceso.
    Mientras no llega, `/acceso` le dice a la dueña que su tienda se está preparando;
  - al entrar, `alEntrarAlNegocio` siembra los medios, los módulos, los tiempos de
    sesión y la caja de su sede (la T9 de la caja). Se puede repetir: si falla, la
    dueña lee lo mismo en el sistema y volver a entrar la completa.
    Nunca entra a una tienda sin medios ni caja, y la invitación ya usada no hace falta
    otra vez.

  El plan y la situación llegan
  de «Su plan». Mientras esa pantalla no exista, y solo hasta entonces, el servidor
  toma la única combinación disponible de la oferta, sin nombrarla en el código, y con
  más de una pide elegir. Se prueba en el servidor y no en la pantalla, porque
  RF-PLA-03 pide mostrar todo, con lo que no está disponible apagado, y eso lo trae
  «Su plan». El nombre no puede ir vacío ni pasar de
  `identidad.largo_del_nombre_del_negocio`, que la web lee de la misma respuesta. Lo
  que se escribe antes de terminar vive en la pantalla: cerrarla no deja nada en la
  base. Al volver, la invitación sigue pendiente y la web vuelve al paso del nombre.
- Se descartó: crear el negocio al poner el nombre y completarlo en «Su plan», porque
  quedaría a medias y nadie lo podría abrir. Usar `identidad.abrir_negocio` tal cual
  tampoco sirve: pide RUC y dirección, y es de Talento. Su parte común se ordena en una
  función interna que llaman las dos. Y crear la caja aquí: el plan de la caja ya la
  siembra en tesorería, una por sede. También que el registro escriba la tienda en la
  base del ERP al nacer el negocio: pondría una llave del ERP en el servidor más
  expuesto. Y esperar a que la tienda esté lista para dar por usada la invitación: con
  el ERP caído, la dueña no podría ni crear su negocio.
- Se rompe si: «Su plan» manda un plan o una situación que ya no se ofrecen. La base lo
  revisa con `configuracion.revisar_oferta` y la pantalla pide elegir otra vez. O si la
  ficha no llega: el negocio existe y nadie lo puede abrir. Lo cuida la alarma de la
  ficha, y la dueña lee qué pasa, no un error.

**8. La situación tributaria y la oferta, en configuracion, y las construye esta
función** (DR, 12-dic-2026).
- Se decidió: la situación es el perfil fiscal de la empresa, con fecha, como dicen
  `03-nada-fijo-en-el-codigo.md` y la skill `dinero-y-leyes`, y 05 le da los perfiles
  a `configuracion`. Se guarda por empresa, porque un negocio puede tener más de una.
  Sus códigos los siembra el paquete del país. Qué se ofrece es una decisión comercial
  con fecha y vive en una migración de `configuracion`, con la forma que pide la T16
  de «Medios de cobro»: cada plan y cada situación, disponible o próximamente, con su
  orden. Identidad la anota con `configuracion.anotar_situacion`, que la aplicación no
  ejecuta. La invitación guarda el país sin clave foránea, porque entre módulos solo
  se apunta al núcleo, y lo revisa la puerta. Esta función adelanta esa T16, porque la
  necesita para nacer y para el negocio de Talento. A «Medios de cobro» le queda la
  pantalla «Su plan» (su T17).
- Se descartó: esperar a la T16 de «Medios de cobro», que espera a la web: ninguna
  dueña entraría antes. También una columna `situacion` en `nucleo.empresa`, porque no
  tendría fecha (RF-TRI-02), y guardarla por negocio, porque el perfil fiscal es de la
  empresa.
- Se rompe si: «Medios de cobro» construye su T16 por su lado. Lo impide que su T16 ya
  dice que la trae la T5 de aquí. (Cambio del 22-dic-2026.)

**9. Al negocio de Talento se le enciende el sistema solo si cabe en la oferta.**
- Se decidió: si el correo es dueño principal de un negocio activo sin el sistema, la
  invitación lo nombra y no puede abrir otro. Invitar revisa que su país tenga un plan
  disponible con una situación disponible que pida identificador, porque ese negocio lo
  tiene. Hoy no hay ninguno: el equipo lee «Su situación tributaria todavía no está
  disponible» y no se anota nada. Al usarla se revisa otra vez que siga siendo su
  principal. Se anotan el acceso y la situación de su empresa: la única disponible, o
  la que elija en «Su plan». Su gente entra con sus roles, porque el acceso es del negocio.
- Se descartó: deducir su régimen del RUC, que Talento no sabe.
- Se rompe si: el negocio paga un plan de Talento y toma el Básico del sistema. Lo
  decide «Medios de cobro» antes de vender un plan pagado.

**10. Lo anotado y las cifras, y el equipo no ve el negocio.**
- Se decidió: cada acción del equipo deja su fila en `control.anotacion_de_invitacion`.
  Revisar un correo también, porque muestra nombres de negocios, pero solo anota quién
  y cuándo, nunca el correo revisado, que es dato de una persona. La lista dice la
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
  `null`, y se suma `situacion` (código y desde, la de su empresa). Talento muestra
  «Sin RUC». Ninguna web en línea lee esta ruta, porque Talento hoy publica solo su
  maqueta, así que cambia en la misma solicitud que su pantalla. El orden de 02
  («primero deja de usarse en el programa y después se quita») se cumple aunque la
  migración que afloja vaya en la solicitud 1: ningún negocio nace
  sin RUC hasta la ruta de la dueña (T28), y la pantalla de Talento (T30) va antes
  que esa ruta. Mientras tanto, una prueba de `empleo` comprueba que
  un negocio sin RUC o sin dirección no publica (RF-TAL-04).
- Se descartó: un valor de relleno, como un RUC vacío o una dirección «por completar»,
  que sería un dato falso.
- Se rompe si: una pantalla da por hecho que hay RUC. Su prueba cubre el negocio sin
  RUC.

**12. El país se elige de una lista, y el tope del día es de 20** (DR, 12-dic-2026,
el tope).
- Se decidió: el equipo elige el país de `configuracion.pais_ofrecido`; hoy solo está
  el Perú, ya puesto. El negocio nace con la zona, los medios y las situaciones de ese
  país, y el correo sale en el idioma de su catálogo. El equipo envía hasta 20
  invitaciones por día entre todos (`identidad.invitaciones_al_sistema_por_dia`),
  contando los reenvíos y por el día UTC: alcanza para la meta de hoy (unos 16
  negocios al mes) y frena a una cuenta robada.
- Se descartó: tomar el país del servidor, que sería una constante. Un tope de 50, que
  deja a una cuenta robada gastar la mitad del cupo gratis del día.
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
| RF-NEG-01 | Si nacer falla a mitad de camino, no queda negocio ni acceso, y la invitación sigue pendiente | S |
| RF-NEG-01 | Si lo que falla es sembrar la tienda, el negocio existe, la dueña lee que se está preparando y volver a entrar la completa, una sola vez | S |
| RF-NEG-01 | Cada acceso creado dice qué versión del aviso vio y si la cuenta venía de Talento | B |
| RF-NEG-01 | Dos toques, o dos equipos a la vez: nace un solo negocio y los dos reciben el mismo | C |
| RF-NEG-01 | Cancelar o vencer mientras nace: nace entero o no nace, y la invitación queda en una sola situación | C |
| RF-NEG-01 | Dos personas reenvían a la vez: una gana y la otra lee que ya cambió | C |
| RF-NEG-01 | Dos invitaciones al mismo correo a la vez: queda una pendiente | C |
| RF-NEG-03 | Nace con una empresa sin identificador y una sede sin dirección con la zona de su país | B |
| RF-NEG-03 | Al entrar por primera vez, su sede tiene su caja | De «Abrir y cerrar la caja» (su T9), por el mismo `alEntrarAlNegocio` |
| RF-NEG-04 | Ella queda como dueña principal. El negocio de Talento conserva a su principal | B |
| RF-TRI-02 | Nace «sin RUC» desde ese día en la zona de su sede. La base impide dos tramos que se cruzan. Una situación con identificador no se anota a una empresa sin él | B |
| RF-TRI-02 | `GET /api/negocio` responde sin RUC ni dirección, con la situación de su empresa | S |
| RF-TAL-02 | La cuenta de Talento muestra «Sin RUC» para un negocio nacido en el sistema | W |
| RF-TAL-04 | Un negocio sin RUC o sin dirección no publica | B |
| RF-PLA-03 | De fábrica, el Perú, el Básico y sin RUC están disponibles, y lo demás próximamente. Habilitar con RUC es una fila. Un plan o una situación que no están disponibles no dejan nacer | B |
| RF-PLA-03 | Mientras no exista «Su plan», el servidor toma la única opción disponible; con dos, pide elegir | S |
| RNF-SEG-01 | Quien invitó no abre el negocio que nació (404), y la lista del equipo no trae ni su nombre ni su id | B, S |
| RNF-SEG-01 | Quien ya usa el sistema tiene dos negocios, y ninguno ve los datos del otro | B, S |
| RNF-SEG-01 | Las rutas del equipo responden 404 a quien no es del equipo o no tiene la parte. Las de la dueña no le responden a otra cuenta | S |
| RNF-PRI-03 | La lista de quién recibe datos incluye a Resend, con su país | H |
| RNF-PRI-03 | El aviso del sistema nombra a cada destinatario de la lista que recibe datos del sistema | H |
| RNF-CFG-01 | Con los días en 3, vence a los 3. Una fila le da la parte a otro rol. Con el tope en 2, la tercera no sale | B |
| RNF-CFG-01 | Con el tope en 2, muchas invitaciones a la vez dejan solo dos | C |
| RNF-CFG-01 | Un segundo país de ensayo en la lista sale para elegir, y su negocio nace con su zona | B |
| RF-TAL-25 | Un rol que se suma desde el panel no lleva la parte `invitaciones`, y darla a otro rol es una fila | B |
| RF-TAL-25 | La pestaña de accesos solo aparece a quien tiene la parte; invitar, la lista, reenviar, cancelar y las cifras | W |
| RNF-USA-01 | Todo texto, también el del correo, sale del catálogo, trata de usted y pasa su revisión | S, W |
| EX-04 | Sin internet, o con Google o el servidor caídos, la pantalla dice qué pasó y qué hacer, y el nombre escrito sigue ahí | W |
| EX-10 | Un solo botón principal por pantalla; axe de noche y de día, solo con el teclado, a 375 y a 1280 píxeles | W |
| EX-13 | Solo se pregunta el nombre. Un nombre vacío o más largo que `identidad.largo_del_nombre_del_negocio` dice cómo arreglarlo. Dos negocios se pueden llamar igual | B, W |

Lo que pide la brújula, que cinco dueñas sin contexto lleguen solas a su negocio, se
mide a mano y se anota en la guía (T37). No es parte de la definición de terminado:
RNF-USA-02 la dejó diferida, así que no va en el nombre de ninguna prueba.

**Una prueba que ya existe cambia a la vista:** la de «Entrar con Google» que dice que
el gancho del sistema «niega toda cuenta nueva». Pasa a decir «toda cuenta nueva sin
una invitación al sistema». Lo que comprueba para un Google sin invitación sigue
igual.

## Riesgos

- **Dos a la vez.** Los candados van siempre en este orden: el tope del día, la
  invitación y después su alta. Nacer, cancelar, reenviar y vencer toman el de la
  invitación. La vuelta del trabajo nunca espera (`skip locked`). Reenviar y cancelar
  van sobre la versión que vio la pantalla. Abrir el negocio sin Google («Correo y
  contraseña») toma el mismo candado de la invitación, y después el de la cuenta. Las
  carreras de arriba lo prueban cien veces cada una.
- **Resend caído, o tres días sin red.** La invitación existe desde que se escribe, y
  su envío espera en la bandeja. La lista dice «Todavía no sale» y después «Enviado».
  Si Resend vuelve, sale una sola vez, gracias a la llave de idempotencia. Si pasan los
  7 días, vence, y el equipo puede reenviar mientras tanto. Lo que vence sin salir no
  deja correo guardado.
- **El negocio nace y su tienda no.** Son dos bases: entre una y otra puede caerse
  algo. La siembra se repite sin daño, y la ficha avisa si no llega.
- **La llave del correo vive junto a Talento.** Los trabajos corren en el proyecto del
  registro, y ahí las llaves son de todo el proyecto. Quien tome el servidor de Talento
  podría escribirle a una dueña como si fuera el sistema y llevarla a una página falsa. Se
  reduce con una llave que solo envía y solo desde ese subdominio. La ficha decide si el
  envío se muda.
- **Un enlace fabricado.** El de alguien de afuera no abre nada, porque se compara con su
  huella. Pero la huella y la firma viven en el registro: quien lo tome puede fabricar una
  invitación buena a cualquier correo. Con ella solo nace un negocio nuevo. El ERP nunca la
  acepta como prueba de que alguien recibe ese correo, ni le abre con ella una cuenta que
  ya existe.
- **Google caído.** La dueña lee en `/acceso` que Google no respondió y puede
  reintentar. Cuando exista «Correo y contraseña», podrá abrir su negocio sin Google y
  elegir una contraseña después, con un código a su correo.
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
  pendiente. Los códigos de «Correo y contraseña», unos 4 millones al año, van en otra
  bandeja, la del ERP. Las filas de esta no guardan nada personal después de vaciarse, y se
  parte por fecha cuando pase el millón de filas. El tope por día es un freno: con cientos de negocios al mes, hay que volver a mirar esta
  función (sección 15 de la brújula).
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
| 1a. La base | El negocio sin RUC, la situación, la oferta, la invitación, la bandeja, las puertas, vencer y olvidar, y las carreras (T1 a T15 y T17 a T20) | Este plan en `main` y la solicitud 1 de «Entrar con Google» |
| 1b. La puerta del alta | La sesión de quien trae una invitación (T16) | La 1a y la ficha (pasos 9 y 12) |
| 2a. El correo y el equipo | `paquetes/correo`, los trabajos, la ruta de avisos, las rutas del equipo, `GET /api/negocio` y Resend en la lista y el aviso (T21 a T27, T30 y T31) | La 1a. El aviso espera además la solicitud 2 de «Entrar con Google» |
| 2b. Las rutas de la dueña | Las rutas de la dueña, los ganchos y la revisión de los textos (T28, T29 y T32) | La 1b, la 2a y la ficha |
| 3. La web de la dueña | `/acceso`, `/acceso/negocio`, y los cambios en `/entrar` y `/elegir-negocio` (T33 a T37) | La 2b y la solicitud 2 de «Entrar con Google» |
| 4. La pestaña del equipo | Invitar, la lista y las cifras (T38 a T42) | La 2a, y la solicitud 4 de R13 (la tabla, las píldoras y el marco de R12) |

(Cambio del 22-dic-2026: la 1 y la 2 se partieron, para que lo que toca una sola base no
espere a la ficha. No se invita a nadie de verdad hasta que la 3 esté en línea: la
pestaña del equipo se puede unir antes, y la llave del correo la pone un administrador al
final.)

El paquete `paquetes/correo` no necesita la base y puede ir a la vez que la 1a, en
otra rama.

## Lo que esto le cambia a otras funciones

- **«Entrar con Google»:** se reemplazan su `identidad.entrada_al_sistema` y su
  disparador de la sesión, y el gancho de la cuenta deja pasar a quien trae una
  invitación. `/elegir-negocio` y `/` preguntan por la invitación antes de decir «sin
  acceso». Una sesión sin roles usa los tiempos más cortos, como ya dice su decisión 2.
- **«Medios de cobro» (DN):** su T16 (la oferta del registro y la situación) la
  construye la T5 de esta función, con la forma que pide su plan. Su T17 queda con la
  pantalla «Su plan», que lee `configuracion.oferta_del_registro` y manda el plan y la
  situación a `POST /api/acceso/{id}/negocio`. Su T16 ya lo dice.
- **«Abrir y cerrar la caja» (DN):** nada cambia. Su T9 siembra la caja del negocio que
  nace aquí cuando entra al sistema, por `alEntrarAlNegocio`, y su prueba lo cubre.
- **«Correo y contraseña»:** reusa `paquetes/correo`, y nada más de aquí: ni esta
  bandeja, ni `POST /api/correo/avisos`, ni el trabajo, ni la pestaña del equipo. Le suma a
  `/acceso` la forma de abrir el negocio sin Google, con la misma pieza que
  `usar_invitacion_al_sistema` usa por dentro: conviene que T14 la deje aparte, y que T28
  deje en una sola función del servidor lo que hace nacer el negocio. Quien abre un enlace
  que ya abrió su negocio así lee que ya se abrió y cómo seguir, no que pida otra. El enlace
  no pone una contraseña ni queda en el navegador: `/acceso` lo borra al salir. (Cambio
  del 22-dic-2026: la contraseña vive solo en la base del ERP.)
- **R13 y RF-TAL-25:** la pestaña de accesos suma las invitaciones. La parte
  `invitaciones` entra al catálogo de partes y las cifras de invitaciones al panel.
  RF-TAL-25 lo dice desde esta solicitud, a aprobar por la fundadora, y las pruebas de
  la pestaña lo nombran.
- **«Acceso entre sistemas»:** su disparador «sin cadenas» cuida también la parte
  `invitaciones`.
- **R9:** el servidor de trabajos suma `enviar_correos` y `vencer_invitaciones`, con sus
  llaves. Quien una segundo trae `main`.
- **«La web se publica sola»:** los avisos de Resend los atiende el servidor del registro, y la
  invitación también si la ficha lo decide. Esas direcciones no pasan por el programa de
  app.coddvisor.com, que solo lleva a la función `gestion`.
- **Talento:** `GET /api/negocio` puede venir sin RUC ni dirección. Un negocio nacido
  en el sistema que quiera publicar en Talento completa antes su RUC y su dirección.
  `empleo.trabajo_ruc_de` responde «sin RUC» cuando no hay identificador, y una prueba
  nueva de `empleo` (RF-TAL-04) lo cuida.
- **«La web arranca» (FE y FA):** la situación tributaria de la empresa ya existe como dato
  con fecha, y el menú no la lee: sale por los módulos encendidos y los permisos
  (RF-PLA-01). Sus pruebas de que pasar de sin RUC al Nuevo RUS no cambia el menú
  (T24 y T55 de su `tareas.md`) usan `configuracion.anotar_situacion` y esperan a T4. Si
  el menú nace en la base del ERP, como se propone, esperan además al paso 12, que lleva
  ahí la situación tributaria.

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
