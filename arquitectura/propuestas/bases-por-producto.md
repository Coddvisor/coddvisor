# Propuesta: cuántas bases tiene Coddvisor y qué vive en cada una

Estado: **propuesta para aprobar**. La aprueba el administrador que une la
solicitud que la trae. Fecha: 20-dic-2026. No es código, migración ni
contratación: nada de lo que dice aquí está construido, salvo donde lo aclara.

**Reemplaza a la versión del 14-dic-2026**, que recomendaba una «base común»
para las cuentas, Talento, la comunidad y el ERP mientras fuera chico (su
opción C). Esa versión queda en el historial de este archivo. Nunca se aprobó.

## En corto

- **El ERP vive en su propia base desde su primera tabla nueva.** Se llamará
  `coddvisor-gestion`, en su propia organización de Supabase.
- **Las cuentas, Talento y la comunidad viven juntas** en la base que ya
  existe, `coddvisor-talento`. No cambia de nombre.
- **El ERP guarda una ficha de cada negocio**: una copia al día de su gente, sus
  locales, sus roles, su acceso y su plan. Con ella las tiendas entran y venden
  aunque Talento esté caído.
- **El sitio sigue aparte** (`coddvisor-web`). `coddvisor-sistema` se apaga
  cuando la comunidad se mude.
- **El límite, dicho de entrada:** con Talento caído, en el ERP no se puede
  invitar gente, cambiar roles, sumar locales, cambiar los datos del negocio ni
  su plan, ni dar de alta clientes. Vender, cobrar, entrar y quitar un acceso,
  sí.

## Por qué cambió

La versión anterior ponía el ERP con Talento y esperaba tres señales para
separarlo. La tercera era que Talento ya hubiera frenado un pedido de la app. La
fundadora respondió cinco preguntas el 20-dic-2026, y la segunda descarta ese
orden:

| | Pregunta | Respuesta |
|---|---|---|
| R1 | ¿Una cuenta o varias? | Una sola cuenta para todo Coddvisor |
| R2 | ¿Qué le pasa al ERP si Talento se satura o se cae? | Nada: el ERP sigue |
| R3 | ¿Qué abre primero? | Talento |
| R4 | ¿Quién cuida las bases? | El equipo de Coddvisor, con Claude |
| R5 | ¿Qué pesa más? | Que dure años, no el costo |

Dos productos en un mismo proyecto de Supabase comparten procesador, memoria,
disco y conexiones. Dos proyectos, no. Y el tope de gasto, las llamadas
incluidas y la factura son de la organización, no del proyecto. Por eso R2 pide
las dos cosas: otro proyecto y otra organización.

Hay otra razón para decidirlo ahora. La cadena de `paquetes/base/migraciones/`
es una sola, y al unir a `main` se aplica sola en `coddvisor-talento`
(`.github/workflows/migraciones-talento.yml`). Hoy el ERP tiene ahí 6 tablas,
las de medios de cobro. La caja, las ventas y los gastos suman 141 tareas en sus
planes, con 138 sin hacer: cada tabla que entre ahí habrá que sacarla después.

## El mapa

| Base | Qué guarda | Cuándo |
|---|---|---|
| `coddvisor-talento`, la casa pública | El **registro original** de cuentas, negocios, locales, integrantes, roles, accesos y planes. Todo Talento. Después, la comunidad, en su esquema y con su rol | Ya existe. Talento abre con las cuentas adentro |
| `coddvisor-gestion`, la casa de los negocios | Todo el ERP: medios de cobro, caja, ventas, inventario, contabilidad, clientes y facturación, juntos, para que una venta se guarde entera o no se guarde. Sus sesiones, y la ficha de cada negocio. Nada de Talento ni de la comunidad | Se crea cuando la función `gestion` esté lista para publicarse, no antes. En São Paulo y en su propia organización |
| `coddvisor-web`, el sitio | Lo de hoy. Sin cuentas de clientes ni datos de negocios | Ya existe. No cambia |
| `coddvisor-sistema`, la que se retira | La comunidad de lectura, hasta mudarla. Nada nuevo entra aquí | Se apaga cuando la comunidad responda desde `coddvisor-talento` |
| `coddvisor-cuentas`, si hace falta | El registro original, separado de Talento | Con la primera señal de «Cuándo se separan las cuentas» |

Cuando el ERP no quepa en una base, se divide **por grupos de negocios**, nunca
por módulos: son las celdas que ya prevé D4. Separar ventas de inventario
partiría una venta en dos.

## Una sola cuenta en dos bases

La persona tiene la misma cuenta, con el mismo identificador, en las dos bases.

- **Del ERP a Talento y a la comunidad:** toca el enlace y entra. El ERP firma
  un pase de un solo uso que vale 60 segundos y sirve para un solo sitio.
- **De Talento al ERP:** el ERP pregunta a Google por su cuenta.
- **Por qué no es igual en los dos sentidos:** Talento recibe a desconocidos de
  internet. Si su servidor pudiera fabricar pases para el ERP, quien lo tomara
  entraría a cualquier caja. Talento no tiene ninguna llave del ERP.

Dos cosas que todavía no cumplen «una sola cuenta» del todo:

1. Quien creó su acceso al ERP con correo y contraseña y abre Talento directo no
   puede entrar, hasta que exista «sumar Google a una cuenta»
   (`../funciones/2026-12-12-correo-y-contrasena/plan.md`).
2. Hoy el ERP siempre pide elegir la cuenta de Google. Mientras siga así, pasar
   de Talento al ERP cuesta un toque. Se recomienda dejarlo: en una computadora
   compartida, entrar sin elegir reabriría un sistema que ya se había cerrado
   (RF-NEG-13).

## La ficha

Es como la lista de personal que cada tienda tiene en su mostrador. El original
está en el registro y el ERP guarda la copia de sus negocios.

- **Viaja entera y numerada.** Si una se pierde, la siguiente lo arregla, y una
  vieja nunca pisa a una nueva.
- **El ERP la va a buscar.** El registro solo avisa que hay novedades, sin datos
  ni permisos.
- **Quitar un acceso no espera a nadie; darlo sí espera al registro.** Un corte
  hecho desde el ERP vale desde el pedido siguiente, aunque el registro esté
  caído, y ninguna ficha atrasada lo devuelve.
- **Una ficha vieja nunca cierra una tienda.** Si deja de llegar, suena una
  alarma.

Lo que su especificación tiene que resolver, porque la base de hoy lo impide o
lo deja abierto:

1. La base rechaza una cuenta sin alta permitida y pisa la versión, el autor y
   la fecha de toda fila que entra. La copia tiene que conservar las del
   original.
2. La aplicación puede escribir directo en `nucleo.empresa` y
   `nucleo.establecimiento`. En el ERP hay que cerrarlo, y eso cambia BD-01 y
   BD-05.
3. El segundo paso se anota en `control.cuenta`, que en el ERP sería copia: hay
   que decidir dónde vive ese dato.
4. Si el registro se restaura a ayer, sus números retroceden y el ERP ignoraría
   un despido nuevo. Cada restauración necesita una marca propia.
5. Conservar el autor de cada fila trae cuentas de personas que ya no están. Hay
   que elegir entre copiarlas o dejar el autor vacío, también por la Ley 29733.
6. Con qué rol y qué permisos lee el ERP el registro, y cada cuánto.
7. Un dueño o un rol nuevo que llegue en una ficha se confirma antes de valer:
   quien tome el servidor de Talento alcanza el registro.
8. Olvidar a una persona llega al ERP como un pedido que se repite hasta
   confirmarse.
9. La lista de personas olvidadas se guarda fuera de la base. Hoy
   `control.olvido` vive en la misma base que se restauraría.

## Qué pasa si

Es lo que tiene que cumplir cuando esté construido. Se comprueba con el ensayo
del paso 10.

| Pasa esto | El ERP | Talento y la comunidad |
|---|---|---|
| Un aviso de Talento se vuelve viral | Entra, vende y cobra | Pueden ponerse lentos |
| Se cae la base de Talento, con el registro | Entra, vende, cobra y quita accesos. Espera lo del límite de arriba | No funcionan |
| La organización pública llega a su tope de gasto | Sigue | Pueden quedar restringidos hasta que se apague el tope o empiece el mes |
| Se cae la base del ERP | No vende | Siguen |
| Se vuelve Talento a una copia de ayer | Las ventas no se tocan. Los accesos se comparan antes de mandar fichas | Vuelven atrás |
| Se vuelve el ERP a una hora anterior | Pierde como máximo 2 minutos si tiene recuperación al minuto, y pide todas las fichas otra vez | No se enteran |
| Se cae el internet de la tienda, o la región | No vende | Con la región caída, tampoco |

La última fila no la arregla ningún reparto de bases. La arregla vender sin
conexión (RNF-DIS-01), que todavía no está construido.

## El primer corte web y sus pilotos (HAB-09)

El 20-dic-2026 se unió `primer-corte-web-de-la-ola-1.md`, que adelanta «Entró y
salió» para 1 a 3 negocios piloto, y dejó abierta la decisión D4: en qué base
vive. Esta propuesta la responde: **en `coddvisor-gestion`**. Dos consecuencias
para su calendario:

1. **El paso 2 de abajo va antes que sus tablas.** Sin él, cada tabla de ese
   corte caería en la base de Talento al unirse. Sus pantallas, sus textos y lo
   que no crea tablas no esperan.
2. **La ficha va antes de que entre el primer piloto.** No está en las unas 150
   tareas que estimó esa propuesta, así que la fecha de apertura se mueve.
   Cuánto, se sabe cuando exista su plan.

| Para los pilotos | Ganas | Pagas |
|---|---|---|
| **1. Entran cuando la ficha esté ensayada** (se recomienda) | R2 se cumple desde el primer negocio, y no hay que mudar a nadie | Los pilotos esperan |
| 2. Entran antes, con el ERP en `coddvisor-talento` «por ahora» | Se abre antes | R2 no se cumple, y hay que mudar ventas reales de una base a otra |

Si quien aprueba no dice otra cosa, queda la 1. Con cualquiera de las dos, lo que
no crea tablas se sigue construyendo.

## Los pasos, en orden

| # | Qué | Quién | Antes de |
|---|---|---|---|
| 1 | Aprobar esto. Desde ese día, ninguna tabla nueva del ERP entra en la base de Talento (`../bases/02-base-de-datos.md`, «Reglas que revisa una persona», 6) | Un administrador une la solicitud | La próxima migración del ERP |
| 2 | Que cada migración nueva diga para qué base es, y que el migrador, la foto y el verificador la lean. Pasa por las siete fases. Las 63 migraciones de hoy no se tocan, y las de Talento siguen como están hasta entonces | Sesiones, con solicitud | La próxima migración del ERP |
| 3 | Pasar `coddvisor-talento` de Nano a Micro (mismo precio, el doble de memoria). Cargar las llaves del padrón de la SUNAT y las de las copias. Mirar si el plan pagado de Cloudflare y el tope de gasto de Supabase están activos | Administrador, en los paneles | Abrir Talento |
| 4 | Preparar Talento para un pico: guardar 60 segundos en Cloudflare lo público, un freno general, topes de conexiones por rol y una revisión de salud que consulte la base | Sesiones, con solicitud | Abrir Talento |
| 5 | Encender la copia propia de cada noche (R9, T44), con la lista de personas olvidadas afuera, y restaurarla una vez | Sesiones; un administrador carga las llaves y aprueba el ensayo | El primer dato de alguien que no es del equipo |
| 6 | Prueba de carga apenas termine el paso 4, y otra vez en la semana de la apertura. Con su resultado se elige el tamaño | Sesiones la corren; un administrador cambia el tamaño | Abrir Talento |
| 7 | Mudar la comunidad a `coddvisor-talento`. Contar sus filas justo antes, comparar las 111 direcciones de su mapa público y recién entonces apagar `coddvisor-sistema` | Sesiones; un administrador apaga el proyecto | Que alguien pueda escribir en la comunidad |
| 8 | Crear la organización del ERP y `coddvisor-gestion`, y preparar la base: su cadena, sus roles, sus secretos y sus flujos. Retirar de cada base las tablas que no son suyas, con `-- contraer:` | Administrador crea; sesiones preparan | Publicar `gestion` por primera vez |
| 9 | Construir la ficha y el pase, y darle al ERP su propio programa en Cloudflare. Hoy `app.coddvisor.com` y `comunidad.coddvisor.com` comparten el mismo (`coddvisor-app`), y un error ahí puede tumbar a los dos | Sesiones, con revisión adversaria | El primer negocio en el ERP |
| 10 | Encender la recuperación al minuto en `coddvisor-gestion` (RNF-SEG-04) y ensayar la restauración. Ensayo general: registro apagado una hora, registro lento, Talento saturado y una ficha que llega tarde, mientras otro programa entra y vende (RNF-DIS-04) | Administrador enciende; sesiones ensayan; la fundadora aprueba el resultado | El primer negocio en el ERP |

Los pasos 3 a 6 son de Talento y no esperan a los del ERP.

**Dos decisiones de la fundadora antes de abrir Talento:**

1. Si se apaga el tope de gasto de la organización pública. Se recomienda
   apagarlo y revisar el consumo cada semana: encendido, un mes viral puede
   restringir Talento y el registro.
2. Si Talento abre con copia diaria, que puede perder hasta un día de
   postulaciones, o con recuperación al minuto, unos US$ 105 más al mes.

## La decisión

**DECIDÍ:** dos bases principales, una pública con el registro de cuentas y otra
del ERP con su ficha, y el sitio aparte.

**DESCARTÉ:**

| Alternativa | Su costo concreto |
|---|---|
| Todo en una base, con compartimentos (la opción C del 14-dic) | No cumple R2. Un tope de conexiones por producto no reparte procesador, memoria ni disco |
| Las cuentas en su propia base desde ahora | Es lo más resistente, y queda como destino. Hoy pone un proyecto nuevo, las copias y las rutas de entrada cambiadas delante de Talento, para proteger un ERP que todavía no se publica. Choca con R3 |
| Una base por producto, con una página de entrada común | Cinco bases que cuidar, cuando hoy el padrón falla y las copias propias están apagadas (R4). Y si un pico de Talento deja lenta esa página, nadie entra a su caja |
| Las cuentas en la base del ERP y solo Talento aparte | Cada persona nueva de Talento se escribiría en la base donde se vende, y el servidor más expuesto tendría una llave de esa base |
| Que el ERP consulte las cuentas en cada pedido | Es lo que hace hoy el código, leyendo de la misma base. Una hora de caída del registro cerraría todas las tiendas |

**SE ROMPE SI:**

1. La ficha deja de llegar y la alarma no suena: alguien despedido desde Talento
   seguiría entrando a la caja.
2. Llega el primer cliente del ERP antes de que la ficha esté ensayada y, por
   apuro, el ERP se publica en `coddvisor-talento` «por ahora».
3. «Al ERP no le pasa nada» incluye invitar, cambiar roles y dar de alta con
   Talento caído. Entonces `coddvisor-cuentas` se crea antes de la primera
   tienda. Los pasos 1 a 8 no cambian.
4. Alguien toma el servidor de Talento: no tiene llave del ERP, pero alcanza el
   registro de accesos. La confirmación del punto 7 de la ficha lo frena; solo
   separar las cuentas lo resuelve del todo.

**En qué es débil.** Esta propuesta descarta la base única porque posterga una
mudanza, y ella posterga otra: la de las cuentas. También construye un puente
propio entre dos bases, que la versión anterior ponía como ejemplo de lo que no
conviene. Se acepta porque R3 manda, y porque la ficha que se construye es la
misma que haría falta para separar las cuentas después.

## Cuándo se separan las cuentas

Con la primera que se cumpla. Los números son valores de trabajo: los fija el
administrador que aprueba.

1. 100 negocios que pagan el ERP.
2. 50 000 cuentas.
3. La base de Talento pasa del 60 % de su procesador o de sus conexiones en hora
   pico, 3 días de una misma semana.
4. El ERP necesita una segunda base.

## Cuánto cuesta

Calculado con los precios de «Lo que se comprobó». Se confirma en el panel antes
de contratar.

| | Al mes |
|---|---|
| Hoy: la organización Pro con sus tres proyectos | ~US$ 45 |
| La organización del ERP, con un proyecto Micro | ~US$ 25 más |
| La recuperación al minuto del ERP, que pide un Small | ~US$ 105 más |
| La recuperación al minuto de Talento, si se elige, con un Small | ~US$ 105 más |
| Apagar `coddvisor-sistema`, al mudar la comunidad | ~US$ 10 menos |

`copias-de-respaldo.md` pone un presupuesto de hasta unos US$ 60 al mes. Pasarlo
lo aprueba un administrador, y llega con el primer negocio real, no antes.

## Las reglas que cambian

**En la solicitud que trae esta propuesta**, porque no piden código:

| Documento | Cambio |
|---|---|
| `CLAUDE.md` y `../talento/CLAUDE.md` | Talento y el ERP comparten las cuentas, el servidor y los componentes; las tablas de cada uno van en su base |
| `../bases/02-base-de-datos.md`, «Reglas que revisa una persona» | Regla 6: cada tabla va en la base de su producto |
| `../bases/05-modulos.md`, regla 2 | Una tabla apunta a la cuenta de su propia base |
| `../bases/07-primer-alcance.md` | El corte HAB-09 vive en `coddvisor-gestion`, y la ficha va antes del primer piloto |
| `../requerimientos/RNF-DIS.md` | RNF-DIS-04: si Talento se cae, la tienda sigue |
| `../brujula/12-lo-que-va-alrededor.md` | Se cierra el punto abierto del tope de gasto y se corrige 12.4 |
| `primer-corte-web-de-la-ola-1.md`, `donde-corre-el-sistema.md`, `comunidad.md` e `identidad-y-membresia.md` | Una nota que remite aquí |

**Con el código que las cumple**, porque su documento, su revisión y su prueba
cambian juntos (`../bases/06-antes-de-unir.md`):

| Regla | Qué cambia | En qué paso |
|---|---|---|
| BD-15 | Cada migración nueva dice para qué base es; el candado, la foto y el verificador son por base | 2 |
| BD-16 | Qué tablas de control van en cada base y cuáles son copia | 2 y 9 |
| BD-01 y BD-05 | La empresa y el local copiados no los escribe la aplicación; la puerta que recibe la ficha entra en la lista cerrada | 9 |
| BD-09 | En una fila copiada se conservan la versión, el autor y la fecha del original | 9 |
| RF-TAL-01 | A Talento se entra con Google, o con el pase del ERP | 9 |

**Planes aprobados que suponen una sola base.** Cada uno se corrige antes de
retomar su código, no en esta solicitud:

- `2026-12-12-entrar-con-google`
- `2026-12-12-la-web-se-publica-sola`
- `2026-12-12-dar-acceso-por-invitacion`: hoy el negocio y la siembra de su caja
  nacen en una transacción. Con dos bases se parte: primero el negocio en el
  registro, después la siembra en el ERP, que se puede repetir
- `2026-12-12-correo-y-contrasena`, con su decisión 15
- `2026-12-10-acceso-entre-sistemas`
- `2026-12-11-medios-de-cobro`, solo para revisar sus 6 tablas

## Lo que se comprobó

### Supabase

Revisado el 14-dic-2026. Las filas con asterisco, otra vez el 20-dic-2026.

| Qué | Dato | Fuente |
|---|---|---|
| Plan Pro | US$ 25 al mes por organización. Una segunda paga otra suscripción completa | supabase.com/pricing |
| Cómputo | Micro ~US$ 10, Small ~15, Medium ~60, Large ~111 al mes. El crédito de US$ 10 cubre un Micro por organización | docs, «Compute usage» |
| Nano y Micro* | En una organización de pago, Nano se cobra como Micro | docs, «Compute and disk» |
| Cada proyecto* | Es una máquina y una base dedicadas | docs, «Billing FAQ» |
| Tope de gasto y restricciones* | Son de la organización y alcanzan en general a todos sus proyectos. El tope no cubre el tamaño de la máquina ni la recuperación al minuto | docs, «Cost control»; «Billing FAQ» |
| Pasar un proyecto a otra organización* | Se puede. No sirve para cambiar de región | docs, «Project transfer» |
| Copias y restauración* | La copia diaria dura 7 días. Se restaura el proyecto entero. La recuperación al minuto pierde como máximo 2 minutos, pide Small y cuesta ~US$ 100 al mes por proyecto | docs, «Backups» |
| Secretos* | Son del proyecto: quedan disponibles para todas sus funciones, y cada una recibe la conexión directa a su base | docs, «Functions secrets» |
| Conexiones* | Micro: 60 directas y 200 por el repartidor. Small: 90 y 400 | docs, «Compute and disk» |
| Compartir cuentas entre proyectos | No hay forma oficial. Por eso la ficha | docs, «Third-party auth» |

### El código

Leído el 20-dic-2026 en `main` (`7d28fdfb`):

- Separar Talento son 41 tablas: las 28 de `empleo` y 13 de `control` que solo
  usa `empleo`. Ninguna llave de otra parte apunta a ellas.
- `tesoreria` tiene 6 tablas y ninguna llave de otro esquema le apunta. No hay
  tablas de ventas, caja, stock, contabilidad ni facturación.
- La sesión, la cuenta y la membresía se leen de la base en cada pedido.
- La sesión del dueño, el encargado y el contador dura 12 horas sin uso y 24 en
  total (RF-NEG-13): entran casi todos los días. La entrada al ERP no puede
  depender de Talento.

### La ley peruana (Ley 29733 y su reglamento, D.S. 016-2024-JUS)

- **Art. 51:** las copias se sacan al menos cada semana y se comprueba que se
  pueden recuperar.
- El reglamento no pide bases separadas. Sí pide inscribir cada banco de datos y
  un documento de seguridad con su inventario (arts. 42 a 47): la base nueva se
  suma a `banco-de-datos-personales.md`.

### Cómo lo hacen otros

- **Los datos se reparten por cliente, no por función** (Shopify, «A Pods
  Architecture to Allow Shopify to Scale»), y las cuentas van en un servicio
  aparte que solo dice quién es la persona (Shopify, «Implement a Secure Central
  Authentication Service»).
- **Primero la frontera en las reglas y después la mudanza física** (GitHub,
  «Partitioning GitHub's relational databases to handle scale»).
- **Lo que usa el cliente sigue aunque se caiga lo que lo administra**, y se
  prueba apagándolo de verdad (Cloudflare, informe de su caída del 2-nov-2023;
  AWS Well-Architected, «Control plane and data plane»).
- **Una identidad por persona, sin puentes propios entre cuentas** (Microsoft,
  Azure Architecture Center, «Identity in multitenant solutions»). La ficha se
  aparta de esto en parte: no une dos cuentas, copia una.

## Lo que no se pudo comprobar

- Si el tope de gasto de Supabase está encendido.
- Si el plan pagado de Cloudflare está contratado. Su cupo es de toda la cuenta:
  en el plan gratuito, un aviso viral también frenaría la entrada del ERP.
- Cuántas filas hay en las bases reales. Todo indica que la comunidad no tiene
  datos de personas; se cuenta justo antes de mudarla.
- Si la librería de cuentas deja que una cuenta nazca en otra base. Se ensaya
  antes de escribir la ficha. Si falla, se rediseña ese paso; el reparto de bases
  no cambia.

## De dónde sale

Cuatro diseños independientes, comparados por tres críticos (caídas y picos;
cuentas, permisos y datos personales; costo de cambiar y de operar) y revisados
por un verificador que volvió al código y a la documentación oficial. Los hizo
Claude en una sesión del 20-dic-2026, a pedido de la fundadora. Dos de los tres
críticos eligieron este reparto; el de caídas prefería las cuentas en su propia
base desde ahora. De 28 afirmaciones, el verificador confirmó 23, corrigió 4 y no
pudo comprobar una; las correcciones están aplicadas aquí.
