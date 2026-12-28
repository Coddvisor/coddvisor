# Propuesta: cuántas bases tiene Coddvisor y qué vive en cada una

Estado: **aprobada**. Se unió en Coddvisor/coddvisor#566 el 20-dic-2026. No es
código, migración ni contratación: nada de lo que dice aquí está construido,
salvo donde lo aclara.

Ese mismo día, ya aprobada, la fundadora respondió cuatro preguntas más: el
tope de gasto, las copias de la base pública, qué se hace con
`coddvisor-sistema` al apagarla y la base D1 que sobra en Cloudflare. Están en
«Lo que decidió la fundadora después de aprobarla», y cada paso que tocan ya
las dice. El 21-dic-2026 aprobó el mapa que queda con ellas, en
Coddvisor/coddvisor#597.

**Reemplaza a la versión del 14-dic-2026**, que recomendaba una «base común»
para las cuentas, Talento, la comunidad y el ERP mientras fuera chico (su
opción C). Esa versión queda en el historial de este archivo. Nunca se aprobó.

## En corto

- **El ERP vive en su propia base desde su primera tabla nueva.** Se llamará
  `coddvisor-gestion`, en su propia organización de Supabase.
- **Las cuentas, Talento y la comunidad viven juntas** en la base que ya
  existe, `coddvisor-talento-comunidad`. Se llamaba `coddvisor-talento`: el
  20-dic-2026 la fundadora le cambió el nombre para que diga lo que guarda
  («Los nombres», abajo).
- **El ERP guarda una ficha de cada negocio**: una copia al día de su gente, sus
  locales, sus roles, su acceso y su plan. Con ella las tiendas entran y venden
  aunque Talento esté caído.
- **El sitio sigue aparte** (`coddvisor-web`). `coddvisor-sistema` se apaga
  cuando la comunidad se mude, y se borra después de una última copia propia.
  No se reusa para el ERP: adentro tiene el sistema viejo («La decisión»).
- **El límite, dicho de entrada:** con Talento caído, en el ERP no se puede
  invitar gente, cambiar roles, sumar locales, cambiar los datos del negocio ni
  su plan, ni dar de alta negocios nuevos. Vender, cobrar, entrar y quitar un
  acceso, sí.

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
era una sola, y al unir a `main` se aplica sola en `coddvisor-talento-comunidad`
(`.github/workflows/migraciones-talento.yml`). (Desde el 20-dic-2026, con el
paso 7, cada migración dice su base por su carpeta y lo de esa carpeta quedó
cerrado: `../bases/02-base-de-datos.md`, BD-15.) Hoy el ERP tiene ahí 9 tablas,
las 6 de medios de cobro y las 3 de los módulos. La caja, las ventas y los gastos suman 141 tareas en sus
planes, con 138 sin hacer: cada tabla que entre ahí habrá que sacarla después.
Lo mismo pasa con la siembra de los datos del Perú, que corre en esa misma base:
si un día escribiera en una tabla del ERP que no está ahí, la corrida fallaría y
Talento dejaría de publicarse, porque espera a ese flujo.

## El mapa

| Base | Qué guarda hoy | Qué va a guardar | Cuándo |
|---|---|---|---|
| `coddvisor-talento-comunidad`, la casa pública (antes `coddvisor-talento`) | El **registro original** de cuentas, negocios, locales, integrantes, roles, accesos y planes. Todo Talento. El equipo de Coddvisor y sus roles, y los parámetros legales del Perú. Y 9 tablas del ERP, las 6 de medios de cobro y las 3 de los módulos. Son datos de prueba del equipo: Talento todavía no abrió | Lo mismo, y además la comunidad, en su esquema y con su rol, y el padrón de la SUNAT cuando se carguen sus llaves (paso 2). Las 9 tablas del ERP se van a `coddvisor-gestion` | Ya existe. Talento abre con las cuentas adentro |
| `coddvisor-gestion`, la casa de los negocios | Todavía no existe | Todo el ERP: medios de cobro, caja, ventas, compras y gastos, catálogo, inventario, contabilidad, clientes y proveedores, facturación y las reglas de cada tienda, juntos, para que una venta se guarde entera o no se guarde. Sus sesiones, y la ficha de cada negocio. Nada de Talento ni de la comunidad | Se crea cuando la función `gestion` esté lista para publicarse, no antes. En São Paulo y en su propia organización |
| `coddvisor-web`, el sitio | El contador de visitas, que no guarda datos de nadie; los pedidos de «Quiero ser de los primeros»; el panel del equipo y sus accesos; las preguntas de las guías y el libro de reclamaciones | Lo mismo. Sin cuentas de clientes ni datos de negocios | Ya existe. No cambia |
| `coddvisor-sistema`, la que se retira | La comunidad, que hoy solo se lee. Las tablas de cuentas del sistema de `sistema/` siguen ahí, vacías: esas cuentas se olvidaron el 12-dic-2026 y solo quedan en las copias de respaldo hasta que venzan | Nada. Nada nuevo entra aquí, salvo lo que pida para la comunidad el acuerdo con el sitio mientras siga ahí: el 20-dic-2026 entró la migración 47, un tema nuevo | Se apaga cuando la comunidad responda desde `coddvisor-talento-comunidad`. Ese día se saca una última copia propia, se comprueba que se abre y se borra el proyecto (paso 6) |
| `coddvisor-cuentas`, si hace falta | Todavía no existe | El registro original, separado de Talento | Con la primera señal de «Cuándo se separan las cuentas» |
| `coddvisor-contacto`, la base D1 de Cloudflare que sobra | Los pedidos del sitio de antes del 24-nov-2026, con nombre y WhatsApp. Ya no se usa: el sitio guarda sus pedidos en `coddvisor-web` | Nada | Se borra después de comprobar que sus pedidos están en `sitio.pedidos_contacto`, y se cambia su fila en `banco-de-datos-personales.md` |

### Los nombres

El 20-dic-2026 la fundadora cambió el nombre de la base. Antes se llamaba
`coddvisor-talento`; ahora se llama `coddvisor-talento-comunidad`, porque ahí
vive Talento y ahí se va a mudar la comunidad (paso 6). Las cuentas de todos
los productos también viven ahí, hasta que se separen en `coddvisor-cuentas`.

- El nombre de un proyecto de Supabase es solo una etiqueta. Su dirección, sus
  llaves y sus copias no cambian, y ningún programa del repositorio lo lee.
- **`coddvisor-talento` sigue siendo el nombre de otras dos cosas, que no
  cambian:** el programa de Cloudflare que atiende talento.coddvisor.com y la
  cookie de la sesión de Talento, `__Host-coddvisor-talento`. Cambiar la cookie
  cerraría la sesión de todos; cambiar el programa obliga a publicarlo de nuevo.
- `aplicaciones/servidor/supabase/config.toml` dice
  `project_id = "coddvisor-talento"`: es una etiqueta interna de la herramienta
  de Supabase al armar la función. La base real se elige por su referencia
  (`TALENTO_SUPABASE_PROYECTO`), no por este nombre. Tampoco cambia.
- Los planes aprobados y las rondas terminadas conservan el nombre de cuando se
  escribieron. Donde digan «el proyecto `coddvisor-talento`», es este.

Cuando el ERP no quepa en una base, se divide **por grupos de negocios**, nunca
por módulos: son las celdas que ya prevé D4. Separar ventas de inventario
partiría una venta en dos.

## Una sola cuenta en dos bases

La persona tiene la misma cuenta, con el mismo identificador, en las dos bases.

- **Del ERP a Talento y a la comunidad:** toca el enlace, Talento le muestra de
  quién es la cuenta, y con un toque entra. Para eso el ERP firma un pase de un
  solo uso que vale 60 segundos y sirve para un solo sitio.
- **De Talento al ERP:** el ERP pregunta a Google por su cuenta.
- **Por qué no es igual en los dos sentidos:** Talento recibe a desconocidos de
  internet. Si su servidor pudiera fabricar pases para el ERP, quien lo tomara
  entraría a cualquier caja.

**Talento no puede tener ninguna llave del ERP.** El plan de la entrada compartía
el cliente de Google y la llave del segundo paso. Se corrigió el 22-dic-2026 (paso
8), y el ERP tiene las suyas (`2026-12-12-entrar-con-google`, «Las llaves del
servidor»).

**El pase tiene sus propias reglas**, porque abre caminos que hoy no existen: lo
pide Talento desde el mismo navegador que lo va a usar, solo lo recibe un
integrante que está en la ficha, nunca alguien del equipo de Coddvisor, y Talento
muestra de quién es la cuenta antes de enseñar nada personal. En la computadora
del mostrador, cualquiera podría tocar el enlace y ver las postulaciones del
cajero.

Dos cosas que todavía no cumplen «una sola cuenta» del todo:

1. Quien abrió su negocio sin Google y abre Talento directo no puede entrar, hasta que
   exista «sumar Google a una cuenta»
   (`../funciones/2026-12-12-correo-y-contrasena/plan.md`). Su contraseña no le sirve
   ahí, porque vive solo en el ERP (22-dic-2026).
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
- **Quitar un acceso desde el ERP no espera a nadie.** Vale desde el pedido
  siguiente, aunque el registro esté caído. Manda sobre cualquier ficha, vieja o
  nueva, hasta que el registro confirme ese mismo corte.
- **Dar un acceso sí espera al registro**, y también bajar a alguien de rol. Con
  el registro caído, a esa persona se la puede suspender.
- **Quitar un acceso desde Talento tiene un plazo.** Hoy vale desde el pedido
  siguiente; con dos bases vale cuando el ERP lee la ficha. Valor de trabajo:
  como máximo 5 minutos. Hasta entonces la pantalla dice «pendiente en el
  sistema», no que ya está.
- **Ninguna ficha cierra una tienda.** Si deja de llegar, la tienda sigue y suena
  una alarma. Si llega una que corta a muchos a la vez, se frena y avisa. La
  dueña principal no pierde su acceso por una ficha sin confirmar.

**Su especificación está escrita y espera aprobación (23-dic-2026):**
`../funciones/2026-12-23-la-ficha-del-negocio/especificacion.md`. Las decisiones que
faltan, el ensayo y la respuesta a cada punto de abajo están en
`la-ficha-entre-las-dos-bases.md`. Mientras no se apruebe, vale lo que dice aquí. Si se
aprueba, cambian el aviso de novedades, los puntos 1 y 9, la fila de BD-09 en «Las reglas
que cambian» y dónde va la historia de la hora de cada sede.

Lo que su especificación tiene que resolver, porque la base de hoy lo impide o
lo deja abierto:

1. La base rechaza una cuenta sin alta permitida y pisa la versión, el autor y
   la fecha de toda fila que entra. La copia tiene que conservar las del
   original.
2. La aplicación podía escribir directo en `nucleo.empresa` y
   `nucleo.establecimiento`. Desde el 21-dic-2026 ya no: las solo lee (BD-05,
   «Lo que cambia solo por una puerta», migración
   `migraciones-comun/20270106090000_empresa_y_local_por_su_puerta.sql`, en las
   dos bases). Queda para la ficha que en el ERP las escriba solo su puerta, y
   no las de identidad.
3. Qué viaja, en una lista cerrada, y para qué sirve cada dato. Para entrar con
   el registro caído hacen falta el identificador de Google, el segundo paso
   (`control.segundo_paso` y `control.segundo_paso_dado`): cuáles viajan y cómo se
   protegen. La contraseña y el navegador reconocido de «Correo y contraseña» no
   viajan: viven solo en el ERP (respondido el 22-dic-2026, «Solo en el sistema»).
   Se recomienda que el segundo paso no viaje y se anote otra vez en el ERP: el del
   registro lo puede leer quien tome Talento. La foto, los correos de invitaciones
   pendientes y la gente dada de baja no viajan sin un motivo escrito.
4. El camino de vuelta del corte, del ERP al registro: con qué rol entra, cuánto
   se repite, y que llegue antes de aceptar una invitación de esa persona o de
   mandar otra ficha. Mientras no llega, quien salió sigue viendo postulantes en
   Talento, y sus invitaciones pendientes siguen vivas.
5. Una persona en dos negocios viaja en dos fichas. Su cuenta necesita su propia
   versión, para que la ficha atrasada de uno no pise lo que trajo la del otro.
6. Si el registro se restaura a ayer, sus números retroceden y el ERP ignoraría
   un despido nuevo. Cada restauración necesita una marca propia. Si se restaura
   el ERP, se cierran todas las sesiones y se revisan los cortes que no llegaron
   a entregarse. También vuelven las contraseñas de esa hora, quizá una que se
   cambió porque la robaron: se corre `identidad.pedir_codigo_a_todos`, y todos
   entran con un código, tengan el rol que tengan («Correo y contraseña»,
   22-dic-2026).
7. Conservar el autor de cada fila trae cuentas de personas que ya no están. Hay
   que elegir entre copiarlas o dejar el autor vacío, también por la Ley 29733.
   En un libro no se puede vaciar sin más (BD-10).
8. Con qué rol y qué permisos lee el ERP el registro, y cada cuánto. Es un rol
   que ve a todos los negocios: necesita su propia prueba (RNF-SEG-01).
9. **Quien tome el servidor de Talento alcanza el registro.** Hoy ese servidor
   puede cambiar con qué cuenta de Google entra una dueña, y su ficha llegaría
   igual que siempre. Por eso se confirman antes de valer un dueño o un rol nuevo,
   todo acceso del equipo de Coddvisor y todo cambio de con qué se entra: el
   identificador de Google, el correo y el segundo paso. La contraseña no llega en
   la ficha, pero el correo sí, y con él se pide una nueva: hasta que se confirme,
   un correo cambiado no recibe códigos. Con qué se confirma lo dice la
   especificación. Se recomienda desde una sesión ya abierta en el ERP o con un
   código al correo anterior, nunca con el dato que acaba de llegar.
   (Cambio del 22-dic-2026, paso 8: antes no nombraba al equipo ni decía con qué.)
   «Cambio» incluye **agregar**: la base admite varias cuentas de Google para una
   persona, y a una dueña sin Google ponerle una es agregar. Quien la agregara
   entraría con su propio Google, y la contraseña de ella seguiría sirviendo. Incluye
   también a **cualquier integrante nuevo**, no solo a un dueño: un encargado o un
   contador entra sin código.
10. Olvidar a una persona. Hoy solo existe la puerta de Talento, que se queda en
    su base, y a quien fue integrante de un negocio no se le vacían el nombre ni
    el correo. Hay que escribir qué se vacía en cada base, repetir el pedido hasta
    que se confirme, y tener la lista de olvidados en las dos y además fuera de
    ellas. En el ERP, la ficha llama también a `identidad.olvidar_la_entrada`, de
    «Correo y contraseña», que se niega si la persona todavía tiene acceso. Y un olvido que llega del registro se frena si es de una
    dueña principal o si son muchos a la vez: quien tome Talento podría vaciar así
    todas las contraseñas. Hoy `control.olvido` vive en la misma base que se restauraría.

## Qué pasa si

Es lo que tiene que cumplir cuando esté construido. Se comprueba con el ensayo
del paso 13.

| Pasa esto | El ERP | Talento y la comunidad |
|---|---|---|
| Un aviso de Talento se vuelve viral | Entra, vende y cobra | Pueden ponerse lentos |
| Se cae la base de Talento, con el registro | Entra, vende, cobra y quita accesos. Espera lo del límite de arriba | No funcionan |
| La organización pública llega a su tope de gasto | Sigue | Pueden quedar restringidos hasta que se apague el tope o empiece el mes, y con ellos el sitio y su libro de reclamaciones, que están en la misma organización. Por eso el tope se apaga el día que abre Talento |
| Se cae la base del ERP | No vende | Siguen |
| Se vuelve Talento a una copia de ayer | Las ventas no se tocan. Los accesos se comparan antes de mandar fichas | Vuelven atrás |
| Se daña la base del ERP y se restaura | Con recuperación al minuto pierde como máximo los 2 últimos minutos. Se cierran las sesiones, pide todas las fichas otra vez y se revisan los cortes sin entregar. Si hay que volver a una hora anterior, se pierde lo escrito desde esa hora | No se enteran |
| Se cae el internet de la tienda, o la región | No vende | Con la región caída, tampoco |

La última fila no la arregla ningún reparto de bases. La arregla vender sin
conexión (RNF-DIS-01), que todavía no está construido.

## El primer corte web y sus pilotos (HAB-09)

El 20-dic-2026 se unió `primer-corte-web-de-la-ola-1.md`, que adelanta «Entró y
salió» para 1 a 3 negocios piloto, y dejó abierta la decisión D4: en qué base
vive. Esta propuesta la responde: **en `coddvisor-gestion`**. Dos consecuencias
para su calendario:

1. **El paso 7 de abajo va antes que sus tablas.** Sin él, cada tabla de ese
   corte, de la ola 0 y de la caja (HAB-08) caería en la base de Talento al
   unirse. (El paso 7 se hizo el 20-dic-2026: esas tablas van ahora en
   `paquetes/base/migraciones-gestion/`, y lo que esperaba solo al paso 7 ya
   puede seguir.) Los componentes, los textos y las reglas puras no esperan; las
   pantallas que necesitan esas tablas, sí. Un revisor contó las 164 tareas
   pendientes de las seis funciones de HAB-09 que ya tienen tareas: 77 no esperan
   nada, 68 esperan al paso 7 y 19 esperan a que se corrija su plan. De las 32 de
   la caja por dentro, 22 esperan al paso 7. (Los planes se corrigieron el
   22-dic-2026: qué espera hoy cada uno está en «Planes aprobados que suponían una
   sola base».)
2. **La ficha va antes de que entre el primer piloto.** No está en las unas 150
   tareas que estimó esa propuesta, así que la fecha de apertura se mueve.
   Cuánto, se sabe cuando exista su plan.

| Para los pilotos | Ganas | Pagas |
|---|---|---|
| **1. Entran cuando la ficha esté ensayada** (se recomienda) | R2 se cumple desde el primer negocio, y no hay que mudar a nadie | Los pilotos esperan |
| 2. Entran con una ficha que manda el equipo a mano, hasta 3 negocios | Se abre antes que con la 1. Las ventas nacen en su base, R2 se cumple para entrar y vender, y lo construido es la primera pieza de la ficha | Sumar gente o cambiar un rol espera al equipo, y el acceso al ERP se quita solo desde el ERP. Se rompe si la dueña despide a un cajero desde Talento y nadie manda la ficha |
| 3. Entran antes, con el ERP en `coddvisor-talento-comunidad` «por ahora» | Es lo más rápido | R2 no se cumple, y hay que mudar ventas reales de una base a otra |

Si quien aprueba no dice otra cosa, queda la 1. Si hay un piloto con fecha
prometida, conviene la 2. La 3 no se recomienda en ningún caso.

## Los pasos, en orden

**El primero de todos**

| # | Qué | Quién | Antes de |
|---|---|---|---|
| 1 | Aprobar esto. Desde ese día, ninguna tabla nueva del ERP entra en la base de Talento (`../bases/02-base-de-datos.md`, BD-15, regla 6; hasta el paso 7 era la pregunta 6 de «Reglas que revisa una persona») | Un administrador une la solicitud | La próxima migración del ERP |

**Lo de Talento, que abre primero.** No espera a nada del ERP.

| # | Qué | Quién | Antes de |
|---|---|---|---|
| 2 | Pasar `coddvisor-talento-comunidad` de Nano a Micro (mismo precio, el doble de memoria). El 20-dic-2026 la fundadora decidió dejarla en Nano mientras se construye: se cambia antes de abrir. Cargar las llaves de las copias. Las del padrón de la SUNAT (`BASE_DE_DATOS_URL_PADRON` y `BASE_DE_DATOS_URL_TRABAJOS`, en el entorno `talento`) ya están: se cargaron el 23-dic-2026 y ese día «Padrón de la SUNAT» salió en verde. Mirar si el plan pagado de Cloudflare está activo, y comprobar que el tope de gasto sigue encendido. Apagar el registro abierto de Supabase Auth (**Allow new users to sign up**): Talento entra por su propio servidor, no por Supabase Auth. El tope de gasto sigue encendido mientras se construye y se apaga el día que abre Talento, con las tres protecciones de «Lo que decidió la fundadora después de aprobarla» | Administrador, en los paneles | Abrir Talento |
| 3 | Preparar Talento para un pico: guardar 60 segundos en Cloudflare lo público, un freno general, topes de conexiones por rol y una revisión de salud que consulte la base. Y las dos protecciones del tope de gasto: el tope diario de pedidos contado en la puerta de Talento y la alerta diaria que compara la puerta con lo que cuenta Supabase. Si el día de abrir falta alguna, el tope sigue encendido | Sesiones, con solicitud | Abrir Talento |
| 4 | Construir y encender la copia propia de cada noche (R9, T44, sin hacer), con la lista de personas olvidadas afuera, y restaurarla una vez. Encender también la copia semanal del sitio y de `coddvisor-sistema` (`copias-de-respaldo.yml`): está construida, pero el entorno `copias` de GitHub no tiene ninguna llave. Hoy ninguna base tiene copia propia; la única es la diaria de Supabase, que dura 7 días. El sitio ya guarda datos de personas, entre ellos el DNI y el domicilio del libro de reclamaciones | Sesiones; un administrador carga las llaves y aprueba el ensayo | El primer dato de alguien que no es del equipo. La del sitio, cuanto antes |
| 5 | Prueba de carga apenas termine el paso 3, y otra vez en la semana de la apertura. Con su resultado se elige el tamaño, y un administrador escribe el presupuesto del mes, la tercera protección del tope de gasto | Sesiones la corren; un administrador cambia el tamaño y escribe el presupuesto | Abrir Talento |
| 6 | Mudar la comunidad a `coddvisor-talento-comunidad`. Antes, su especificación (aprobada el 25-dic-2026: `../funciones/2026-12-25-la-comunidad-se-muda/especificacion.md`; ese día se decidió que cubre solo la mudanza, y que apagar `coddvisor-sistema` es otra función, cuando las copias propias del paso 4 estén encendidas) y su plan (aprobado ese mismo día, en la misma carpeta, en cuatro etapas); faltan sus tareas. Tienen que resolver tres cosas: la cadena nueva no tiene `nucleo.pais`, al que apuntan 10 llaves de la comunidad; si la comunidad se copia o se rearma desde el repositorio y el sitio, de donde sale su contenido; y cómo se cubren, ahora junto al registro de cuentas, los riesgos por los que la decisión 6 de `comunidad-etapa-3.md` pedía aislarla en su propio proyecto. La decisión ya tiene respuesta: va en `coddvisor-talento-comunidad`, con su esquema y su rol. Contar sus filas justo antes, comparar las direcciones de su mapa público (111 el 20-dic-2026) y recién entonces apagar `coddvisor-sistema`. Apagarla es rehacer el armado del Worker `coddvisor-app`, que hoy pide su proyecto; retirar los flujos que la usan y sacarla de las copias; retirar los secretos y las variables del entorno `base-real` que dejan de servir; y sacar una última copia con `copias-de-respaldo.yml`, que ya restaura y comprueba, y borrar el proyecto. Esa copia no se destruye sola, porque las 4 más nuevas de cada base se guardan siempre: la especificación dice hasta cuándo se guarda y quién la destruye. Un proyecto de plan pagado no se puede pausar | Sesiones; un administrador borra el proyecto | Que alguien pueda escribir en la comunidad |

**Lo del ERP.** Corre al lado de lo de Talento. Los pasos 7, 8 y 9 pueden empezar
el mismo día que se aprueba.

| # | Qué | Quién | Antes de |
|---|---|---|---|
| 7 | **Hecho el 20-dic-2026** (`../funciones/2026-12-20-cada-migracion-dice-su-base/`). Cada migración nueva dice para qué base es por la carpeta donde vive: `paquetes/base/migraciones/` queda cerrada con lo ya despachado, y lo nuevo va en `migraciones-comun/` (las dos bases), `migraciones-talento-comunidad/` (la pública) o `migraciones-gestion/` (la del ERP), con un sello por base. Se separaron también la siembra del país, la base de pruebas, la foto y el verificador, y la máquina revisa la regla 6 de BD-15. La base del ERP nace ya sin Talento: su primera migración le retira el esquema `empleo`, las 13 tablas de control de Talento y su rol de puertas, que el paso 11 iba a retirar. El migrador que hoy toca la base real lleva lo mismo que antes. (Cambio del 20-dic-2026: antes el plan era dejar `migraciones/` para la de Talento y lo común, y sumar una sola carpeta para el ERP) | Sesiones, con solicitud | La próxima tabla del ERP, y el paso 11 |
| 8 | **Hecho el 22-dic-2026.** Los trece planes de «Planes aprobados que suponían una sola base» dicen en qué base vive cada cosa y en qué carpeta va cada migración. También, qué deja de caber en una transacción y qué tareas esperan. Eran diez: los otros tres aparecieron al corregirlos. La pregunta que quedaba, en qué base vive la contraseña, se respondió ese mismo día: solo en la del ERP (`../funciones/2026-12-12-correo-y-contrasena/especificacion.md`, «Dudas») | Sesiones, con solicitud | Las tareas que esa lista nombra |
| 9 | Ensayar si una cuenta puede nacer en otra base: **ensayado el 23-dic-2026, y puede** (`la-ficha-entre-las-dos-bases.md`, «El ensayo»). Después, especificar la ficha (escrita el 23-dic-2026, espera aprobación) y planearla (falta) | Sesiones | El paso 12 |
| 10 | Darle al ERP su propio programa en Cloudflare. Hoy `app.coddvisor.com` y `comunidad.coddvisor.com` comparten el mismo (`coddvisor-app`), y un error ahí puede tumbar a los dos. Cambió la decisión 1 del plan «La web se publica sola». Ahora cuesta menos: en app.coddvisor.com solo hay una página de espera | Sesiones; un administrador muda el dominio | La T9 de «La web se publica sola» |
| 11 | Crear la organización del ERP y `coddvisor-gestion`, y preparar la base: su migrador (que lleve `migracionesDe("gestion")` con su sello), sus roles, sus secretos y sus flujos, y la salida para una migración común que se aplicó en una base real y falla en la otra. Retirar de la base pública las 9 tablas del ERP que esperan ahí (las 6 de medios de cobro y las 3 de los módulos), con `-- contraer:`, después de contar sus filas; dos de medios de cobro son libros, y BD-10 no deja retirarlos sin más. Crear también su función de trabajos con su reloj, que hoy existe solo en el proyecto de Talento: sin ella nadie va a buscar la ficha, ni reintenta un código, ni limpia lo vencido. Crear el equipo de Resend del ERP, con su subdominio, su remitente y un cupo aparte del de las invitaciones y del de la comunidad, y guardar en la bóveda `CONTRASENAS_LLAVE`, `GESTION_ENTRADA_SECRETO` y `GESTION_CORREO_LLAVE`, que nunca se cargan en el proyecto de Talento. Antes del primer correo a una persona, el aviso de privacidad publicado nombra a Resend y está hecho el trámite del banco de datos por ese envío. Poner la llave de solo lectura del conector para esta base (RNF-SEG-05). Sumar la base a `banco-de-datos-personales.md`, a `datos-personales.md`, a `../consultas/destinatarios.json` y al aviso de privacidad del sistema. (Cambio del 20-dic-2026: el retiro de Talento de la base del ERP se adelantó al paso 7) | Administrador crea; sesiones preparan | Publicar `gestion` por primera vez |
| 12 | Construir la ficha con su camino de vuelta, el pase, las llaves propias del ERP, lo que falta de «Dar acceso por invitación» y la pantalla para quitar un acceso, que hoy tiene su ruta pero no su pantalla | Sesiones, con revisión adversaria | El primer negocio en el ERP |
| 13 | Encender en `coddvisor-gestion` la recuperación al minuto (RNF-SEG-04) y su copia propia de cada noche, y ensayar la restauración. Encender también la recuperación al minuto de `coddvisor-talento-comunidad`, que antes pasa a Small (decidido el 20-dic-2026). Ensayo general, con vender ya construido: se corta una hora la conexión del ERP con el registro, sin apagar Talento; después, el registro lento y una ficha que llega tarde, mientras otro programa entra y vende (RNF-DIS-04). Talento saturado se ensaya en una copia, nunca en la base abierta al público | Administrador enciende; sesiones ensayan; la fundadora aprueba el resultado | El primer negocio en el ERP |

**Lo que sobra fuera de Supabase.** No espera a nada.

| # | Qué | Quién | Antes de |
|---|---|---|---|
| 14 | Comparar los pedidos de la base D1 `coddvisor-contacto` con `sitio.pedidos_contacto`, en el panel del equipo del sitio («Quiénes dejaron sus datos»). Si falta alguno, se carga como dice la guía del sitio (`web/LEEME.md`, «Los pedidos de antes»), nunca en una migración, porque lleva nombres y WhatsApp. Después, quitar su conexión en Cloudflare Pages, vaciarla y borrarla, y cambiar su fila en `banco-de-datos-personales.md` (decidido el 20-dic-2026) | Un administrador, en Cloudflare y en el panel del equipo; una sesión cambia la fila | Cuanto antes |

## Lo que decidió la fundadora después de aprobarla

El 20-dic-2026, con la propuesta ya unida, la fundadora respondió cuatro
preguntas. En las cuatro eligió la opción recomendada. Las dos primeras eran
las «dos decisiones antes de abrir Talento» que esta propuesta dejaba abiertas.
El 21-dic-2026 aprobó el mapa que queda con estas respuestas («El mapa» y «Los
pasos, en orden», arriba), con estas palabras: «Si sigamos».

| Pregunta | Respuesta | Por qué |
|---|---|---|
| El tope de gasto de la organización pública | Encendido mientras se construye. Se apaga el día que abre Talento, y desde ese día un administrador revisa el consumo cada lunes | Encendido, un mes viral puede restringir Talento, el registro y también el sitio con su libro de reclamaciones, porque están en la misma organización. Hoy, sin público, protege de un error que llame mil veces a la base |
| Las copias de la base pública | Talento abre con la copia diaria de Supabase y la propia de cada noche (paso 4). La recuperación al minuto se enciende cuando entre el primer negocio real del ERP, pague o no (RNF-SEG-04): unos US$ 105 más al mes desde ese día (paso 13) | Hasta entonces, volver atrás pierde como máximo un día de cuentas y postulaciones. Desde ese día la base guarda quién entra a qué caja, y perder un día obligaría a revisar a mano los accesos de cada negocio. Adelanta un poco lo decidido el 30-nov-2026, «cuando pague el primer cliente» (`../talento/propuestas/talento.md`, punto 16): un piloto entra antes de pagar |
| Qué se hace con `coddvisor-sistema` al apagarla | Una última copia propia, se comprueba que se abre y se borra el proyecto. Lo borra un administrador en el panel (paso 6) | Un proyecto de plan pagado no se puede pausar. Pasarlo a una organización gratuita para pausarlo solo da 90 días para volver con un botón; después habría que decidir otra vez |
| La base D1 `coddvisor-contacto` de Cloudflare | Comprobar que sus pedidos están en `sitio.pedidos_contacto` de `coddvisor-web`, vaciarla y borrarla (paso 14) | La ley pide borrar un dato que ya no sirve: no hacerlo es infracción leve (reglamento de la Ley 29733, art. 132.3). Se compara primero para no perder ningún contacto |

**El tope se apaga con tres protecciones puestas**, las que pidió la
investigación del 30-nov-2026 (`../talento/propuestas/talento.md`, punto 14):
un tope diario de pedidos de Talento contado en su puerta, que al llenarse
sirve solo lo guardado; una alerta diaria que compare lo que pasó por la puerta
con lo que cuenta Supabase; y un presupuesto escrito. El freno por IP solo no
pone techo, y la función se puede llamar directo en su dirección de Supabase,
sin pasar por Cloudflare. Las protecciones las construyen las sesiones junto con
el paso 3. El presupuesto lo fija un administrador con el resultado de la prueba
de carga (paso 5).

**Lo que preguntó la fundadora y no se le dio a elegir:** reusar
`coddvisor-sistema` como base del ERP. No conviene; el porqué está en
«Descarté».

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
| Reusar `coddvisor-sistema` como `coddvisor-gestion`, en vez de crear otra (lo preguntó la fundadora el 20-dic-2026) | Adentro tiene el sistema viejo: 64 tablas, 14 de ellas con el mismo nombre que en la cadena nueva y otro contenido. El migrador nuevo se detiene ante migraciones que no conoce (`paquetes/base/migrar.ts`), y el armado del Worker la rechaza como base de `gestion` (`sistema/herramientas/repartidor/despliegue.ts`). Vaciarla es retirar 64 tablas con `-- contraer:`, tres de ellas libros que BD-10 no deja retirar sin más, en una base cuya cadena el migrador nuevo no acepta: más trabajo y más riesgo que empezar una vacía. Cambiarle el nombre solo cambia la etiqueta. Y cuesta lo mismo: en los dos casos quedan tres proyectos en dos organizaciones, unos US$ 60 al mes antes de la recuperación al minuto («Cuánto cuesta»). Solo cambia si `coddvisor-gestion` nace antes de borrar `coddvisor-sistema`: unos US$ 10 más esos meses. La organización no es razón: un proyecto se puede pasar a otra |

**SE ROMPE SI:**

1. La ficha deja de llegar y la alarma no suena: alguien despedido desde Talento
   seguiría entrando a la caja.
2. Llega el primer cliente del ERP antes de que la ficha esté ensayada y, por
   apuro, el ERP se publica en `coddvisor-talento-comunidad` «por ahora».
3. «Al ERP no le pasa nada» incluye invitar, cambiar roles y dar de alta con
   Talento caído. Entonces `coddvisor-cuentas` se crea antes de la primera
   tienda. Los pasos 1 a 11 no cambian.
4. Alguien toma el servidor de Talento: aunque no tenga ninguna llave del ERP,
   alcanza el registro de accesos. Las confirmaciones del punto 9 de la ficha lo
   reducen, no lo eliminan; solo separar las cuentas lo resuelve.

**En qué es débil.** Esta propuesta descarta la base única porque posterga una
mudanza, y ella posterga otra: la de las cuentas. También construye un puente
propio entre dos bases, que la versión anterior ponía como ejemplo de lo que no
conviene. Se acepta porque R3 manda, y porque la ficha que se construye es la
misma que haría falta para separar las cuentas después. Y deja juntos el registro
de accesos y el producto más expuesto a internet: es el motivo más fuerte para no
demorar esa separación cuando llegue la primera señal.

## Cuándo se separan las cuentas

Con la primera que se cumpla. Los números son valores de trabajo: los fija el
administrador que aprueba.

1. 100 negocios que pagan el ERP.
2. 50 000 cuentas.
3. La base de Talento pasa del 60 % de su procesador o de sus conexiones en hora
   pico, 3 días de una misma semana.
4. El ERP necesita una segunda base.
5. Alguien usa sin permiso una llave del servidor de Talento, aunque no haya
   llegado a ningún dato.

## Cuánto cuesta

Calculado con los precios de «Lo que se comprobó». Se confirma en el panel antes
de contratar.

| | Al mes |
|---|---|
| Hoy: la organización Pro con sus tres proyectos | ~US$ 45 |
| La organización del ERP, con un proyecto Micro | ~US$ 25 más |
| La recuperación al minuto del ERP, que pide un Small | ~US$ 105 más |
| La recuperación al minuto de la base pública, con un Small, desde el primer negocio del ERP (decidido el 20-dic-2026) | ~US$ 105 más |
| Borrar `coddvisor-sistema`, al mudar la comunidad | ~US$ 10 menos |

El presupuesto que había, de hasta unos US$ 60 al mes, era para abrir la comunidad
(`copias-de-respaldo.md`). Este gasto es nuevo: lo aprueba un administrador, y
llega cuando el ERP se publique, no antes.

**El tamaño cambia D4**, que pide una máquina Large desde la primera base real
(`donde-corre-el-sistema.md`, «Lo que esta propuesta no decide»). Se propone
empezar en Micro y subir con la medida de la prueba de carga: con 1 a 3 negocios
una Large estaría casi vacía, y cambiar de tamaño es una operación del panel con
una pausa corta.

## Las reglas que cambian

**En la solicitud que trae esta propuesta**, porque no piden código:

| Documento | Cambio |
|---|---|
| `CLAUDE.md` y `../talento/CLAUDE.md` | Talento y el ERP comparten las cuentas, el servidor y los componentes; las tablas de cada uno van en su base |
| `../bases/02-base-de-datos.md`, «Reglas que revisa una persona» | Regla 6: cada tabla va en la base de su producto. Con el paso 7 pasó a BD-15, y la revisa la máquina |
| `../bases/05-modulos.md`, regla 2 | Una tabla apunta a la cuenta de su propia base |
| `../bases/06-antes-de-unir.md` y la plantilla de las solicitudes | Una pregunta más: si cada tabla va en la base de su producto. Con el paso 7, la carpeta, los dos sellos y las dos fotos pasaron a la lista de la máquina, y a la persona le queda si `destinos.ts` da a cada esquema nuevo su dueño |
| `../bases/07-primer-alcance.md` | El corte HAB-09 vive en `coddvisor-gestion`, y la ficha va antes del primer piloto y es parte de HAB-09 |
| `../requerimientos/RNF-DIS.md` | RNF-DIS-04: si Talento se cae, la tienda sigue |
| `../brujula/12-lo-que-va-alrededor.md` | Se cierra el punto abierto del tope de gasto y se corrige 12.4 |
| `primer-corte-web-de-la-ola-1.md`, `donde-corre-el-sistema.md` (con el tamaño, D4), `comunidad.md` y sus etapas 1 a 4, e `identidad-y-membresia.md` | Una nota que remite aquí. La de la etapa 3 llegó el 20-dic-2026, con las decisiones de la fundadora |

**Con el código que las cumple**, porque su documento, su revisión y su prueba
cambian juntos (`../bases/06-antes-de-unir.md`):

| Regla | Qué cambia | En qué paso |
|---|---|---|
| BD-15 | Cada migración nueva dice para qué base es por su carpeta; el sello, la siembra, la foto y el verificador son por base; la regla 6 la revisa la máquina | 7, hecho el 20-dic-2026 |
| BD-16 | Qué tablas de control van en cada base y cuáles son copia | 7 (hecho: cada base, su plano de control) y 12 (las copias) |
| BD-01 | Una migración que contrae y retira tablas borra del registro las filas de esas tablas | 7, hecho el 20-dic-2026 |
| BD-14 | Cada base tiene su `nucleo.rol_de_puertas` | 7, hecho el 20-dic-2026 |
| BD-01 y BD-05 | La empresa y el local copiados no los escribe la aplicación; la puerta que recibe la ficha entra en la lista cerrada | 12 |
| BD-09 | En una fila copiada se conservan la versión, el autor y la fecha del original. El 23-dic-2026 se propuso no cambiarla (`la-ficha-entre-las-dos-bases.md`, decisión 4) | 12 |
| BD-15, regla 6 | Hoy frena la puerta que recibe la ficha, en la común y en la del ERP: se comprobó corriéndola el 23-dic-2026. Cómo cambia, con su prueba, está propuesto en `la-ficha-entre-las-dos-bases.md`, decisión 5 | 12 |
| RF-TAL-01 | A Talento se entra con Google, o con el pase del ERP | 12 |
| «Una baja o una suspensión vale desde el pedido siguiente» (`../talento/RF-TAL.md`, los integrantes, y `../modulos/identidad.md`) | Sigue igual en la base donde se hace. En la otra vale con el plazo de la ficha, y la pantalla lo dice | 12 |

**Planes aprobados que suponían una sola base.** Se corrigieron el 22-dic-2026
(paso 8), y cada uno tiene su sección «En qué base vive», salvo «La web se publica
sola», que no crea tablas y lo dice en su texto. Esperan solo las tareas
de esta lista; las demás de cada plan siguen. Todas, para llegar a una base real
del ERP, esperan además al paso 11.

| Plan | Qué se corrigió | Tareas que esperan |
|---|---|---|
| `2026-12-12-la-web-se-publica-sola` | Publicaba con las llaves de Talento y en el programa de Cloudflare de la comunidad; ahora, con los suyos. El armado rechaza el proyecto del sitio y el de la base vieja, pero no el de Talento: lo suma su T7 | T7 y T8, al paso 11. T9 a T15, además al paso 10 |
| `2026-12-12-dar-acceso-por-invitacion` | El negocio y la siembra de su caja nacían en una transacción. Con dos bases se parte: primero el negocio en el registro, después la siembra en el ERP, que se puede repetir. Cambia un punto de lo que hace: si falla la siembra, el negocio queda y se completa al volver a entrar | T16, T28, T29, T32 y T34 a T37, a los pasos 9 y 12 |
| `2026-12-12-entrar-con-google` | El cliente de Google, la llave del segundo paso y la conexión a la base dejan de ser compartidos con Talento | Ninguna, pero se corrige antes de cargar las llaves del ERP |
| `2026-12-11-medios-de-cobro` | Su texto: en qué base viven sus 6 tablas, y cuándo se siembran | T17, y con ella T21 y T22: su paso «Su plan» usa la ruta de la T28 de «Dar acceso», que espera a los pasos 9 y 12 |
| `2026-12-12-abrir-y-cerrar-la-caja` | La caja se sembraba al nacer el negocio y al sumar un local, que quedan en la otra base. Ahora se siembra al entrar al ERP (su D13) | Ninguna. Esperaban al paso 7, ya hecho. Las pruebas del servidor del sistema, que su T9 tenía que pasar antes a la base del ERP, ya corren ahí (23-dic-2026), y con eso las rutas de gastos y de ventas ya no esperan a su T9 por las pruebas. Sembrar la caja de un local que se suma después espera a la ficha |
| `2026-12-12-entro-y-salio` | En qué base van sus tablas. Un permiso que depende de una regla de la tienda se lee con una pieza propia de cada base (D7), y el vuelto se cuida sin cambiar una de las 9 tablas (D20) | Ninguna. Esperaban al paso 7, ya hecho |
| `2026-12-11-gastos-y-compras` | En qué base van sus tablas, sus permisos y sus semillas | Ninguna. Esperaban al paso 7, ya hecho |
| `2026-12-12-de-donde-llega-cada-negocio` | Nada de su base: sus tablas son del registro y anotan en la misma transacción en que nace el negocio. Solo su texto | Por las dos bases, solo T17, T19 y T20, con la T28 de «Dar acceso». Casi todas las demás esperan a su T7, que no espera a la ficha |
| `2026-12-12-correo-y-contrasena`, con su decisión 19 | Dónde vive la contraseña: solo en el ERP (respondido el 22-dic-2026), con su propia bandeja y su propio cupo de correos. Cambia tres puntos de lo que se ve: quien no usa Google abre primero su negocio y después elige su contraseña; lo abierto en Talento se cierra unos minutos después; y la pestaña del equipo ya no cuenta los correos del día | T18 y T32, a los pasos 9 y 12, con «Dar acceso». En parte, que corran solos el reintento de un código (T20), la limpieza (T24) y la vigía (T34), al paso 11. Las demás no esperan a la ficha |
| `2026-12-10-acceso-entre-sistemas` | El equipo y sus pedidos viven en el registro. El pase no sirve para el equipo | Ninguna. Que un pedido abra de verdad el ERP espera a los pasos 9 y 12 |
| `2026-12-11-la-web-arranca` | El menú no tenía dueño: es del ERP, con las filas que traen «Entró y salió», «Gastos y compras» y «Medios de cobro» | T24 y T55, al paso 12, que crea en el ERP la situación tributaria. T21 a T23 ya no esperan: las pruebas del servidor del sistema corren sobre la base del ERP desde el 23-dic-2026 |
| `2026-12-10-semana-del-negocio` | El esquema `constancia` y los feriados del país no tenían dueño: son del ERP. Nada se parte en dos | T33 (la hora de la sede), a los pasos 9 y 12. En parte: ver los nombres en T20, al paso 12; que los eventos y el barrido de T13 a T15 corran solos, al paso 11; y que la función se vea en una tienda (T32), a los pasos 10, 12 y 13. Las demás ya esperaban a la caja y a las ventas |
| `2026-12-11-primeros-pasos-y-avisos` | Sus tablas son del ERP. Esperaba un aviso de que el negocio empezó a vender, que con dos bases no llega: el inicio se anota al entrar al sistema (su decisión 11). Cambia un punto de lo que hace: qué negocios entran al sorteo de la medición (RF-CST-08) | T22, a los pasos 9 y 12. En parte: que los eventos y los barridos de T16 a T20 corran solos, al paso 11. T34, a que el aviso de privacidad anuncie la medición y a la T32 de «La semana del negocio». Las demás ya esperaban a la primera parte |

**Lo que el paso 8 le deja a la especificación de la ficha** (paso 9), además de
los 10 puntos de «La ficha». Cada punto tiene su respuesta propuesta en
`la-ficha-entre-las-dos-bases.md`, «Lo que dejó el paso 8, respondido»:

- Qué servidor atiende la invitación de la dueña (`/acceso`), que escribe en el
  registro, y con qué sesión la mira ella antes de tener negocio. Ningún pedido que
  lleve la cookie del ERP llega a un servidor del registro.
- Cómo sabe la entrada del ERP que hay una invitación o un negocio en camino, con un
  tiempo máximo y sin frenar a quien ya tiene negocio. Y qué ve la dueña mientras su
  negocio llega y se prepara su tienda.
- Cómo entra la primera dueña. Un dueño nuevo se confirma antes de valer (punto 9),
  pero en la primera ficha de un negocio no hay nadie adentro que lo confirme. Se
  propone que esa ficha valga sola únicamente si la cuenta no existía en el ERP; si
  existía, no cambia con qué se entra. Y que valga sola solo para la dueña principal: los
  demás integrantes esperan a que ella los confirme desde adentro. Si el negocio se abrió
  sin Google, la ficha lo dice y no trae ninguna cuenta de Google. Queda un hueco que
  ninguna confirmación cierra: un correo cambiado en el registro antes de esa primera
  ficha.
- Que viajen el plan del negocio (sin él, la siembra toma el gratuito y ya no se
  corrige sola), los nombres de los integrantes (los usan «Gastos y compras» y «La semana
  del negocio») y la situación tributaria (la va a usar «Vender»). Las dos tablas de la
  situación tributaria nacen solo en el registro: el paso 12 las crea también en el ERP, y
  antes cambia a la vista la regla 6 de BD-15, que hoy no lo deja.
- Que viaje desde cuándo tuvo cada negocio el sistema la primera vez, y no solo su
  período vigente: lo usa el sorteo de «Primeros pasos y avisos». Sin quién se lo dio,
  que es una persona del equipo.
- Si viaja el nombre de quien ya no trabaja en el negocio. Se recomienda que no: «La
  semana del negocio» muestra días pasados y ya tiene un texto para cuando falta. Y que
  la copia del nombre se vacíe al olvidar a la persona (punto 10).
- Dónde vive el original del tiempo de sesión que elige cada negocio
  (`identidad.sesion_del_negocio`), que se usa solo en el ERP.
- Sembrar la caja cuando llega un local nuevo en la ficha. La llama el servidor que
  la recibe: una puerta de identidad no puede usar a tesorería.
- Si el equipo de Coddvisor entra al ERP, cómo y con qué permiso. Ningún plan lo
  dice, y lo espera la lectura de la medición de «Primeros pasos y avisos» (su T22).
  También cuánto se guarda esa medida, que es de cada negocio.
- La hora de cada sede con su historia. Hoy es una sola columna que nada cambia, y ningún
  plan crea la historia que pide «La semana del negocio» (su decisión 3). Es una tabla de
  las cuentas: la especificación la nombra y el paso 12 la crea. También dice desde dónde
  la cambia la dueña, que tiene su panel en el ERP (T33). El cambio rige desde el día
  siguiente al que llega al ERP.
- Cómo recibe el ERP las filas de los catálogos de las cuentas que él también lee
  (`identidad.regla`, `identidad.rol`, `configuracion.plan` y
  `configuracion.derecho`). Hoy la regla 6 de BD-15 no deja que las
  llenen ni una migración suya ni una común.
- En qué carpeta nace la puerta que recibe la ficha, y cómo se corrige en el ERP una
  función que escribe en una tabla de las cuentas. La misma regla frena hoy a las dos,
  en la común y en la del ERP, porque lee también el cuerpo de cada función. La
  especificación propone cómo cambia, a la vista.
- Desde dónde se envían las invitaciones: su bandeja y su llave viven en el registro,
  junto a Talento. Los códigos y los avisos de la contraseña ya no: salen del ERP, con su
  propia bandeja y su propio equipo de Resend (22-dic-2026).
- **El local olvidado** (R21 de Talento, su fila 35; 24-dic-2026). La base del ERP ya
  tiene su forma: `nucleo.establecimiento.olvidado_en`, con el nombre, la dirección, el
  distrito y su código vacíos. El contrato es este. Un local olvidado viaja en la ficha
  como olvidado, solo con su identificador y su fecha. El ERP vacía su copia al recibirlo
  y nunca lo devuelve lleno al registro, tampoco si le llega tarde o repetido. El ERP no
  ofrece borrar la dirección hasta que este paso esté construido. Y mientras un negocio
  use el sistema de gestión, borrarla se rechaza: ese veto lo suma este paso donde está el
  de Talento, en `empleo.al_olvidar_un_local` (decisión 21 de R21).
- Quien abrió su negocio sin Google crea su contraseña en el ERP, y eso recién funciona
  cuando su ficha llegó. Al recibir la primera, el ERP le envía «Su tienda está lista», una
  sola vez: la ficha llama a `identidad.avisar_tienda_lista` («Correo y contraseña»,
  decisión 18). Falta decir cuántas primeras fichas acepta por día, para que nadie gaste
  los correos del día fabricándolas.
- Cómo se cierra lo que una persona tiene abierto en Talento cuando cambia su contraseña
  en el ERP. A la dueña se le dice «unos minutos después»: la ficha lo cumple o se cambia
  ese texto.
- Cómo usa una segunda invitación quien no tiene Google. El enlace no actúa sobre una
  cuenta que ya existe, y en el registro esa persona no tiene con qué entrar.
- Qué se hace con un negocio abierto sin Google cuya dueña nunca creó su contraseña. Su
  cuenta ya es de un negocio, así que ni vencer la invitación ni olvidar a quien solo fue
  invitado la alcanzan. Se propone un plazo, que es un dato, y una lista para el equipo.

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
| Pausar un proyecto | Uno de plan pagado no se puede pausar: hay que pasarlo antes a una organización gratuita. Pausado, se restaura con un botón durante 90 días; después solo se baja su archivo. Revisado el 20-dic-2026 | docs, «Project Pausing» |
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

### GitHub

Leído el 20-dic-2026, sin tocar ninguna base:

- El entorno `copias` no tiene ningún secreto. La copia semanal corre cada
  domingo y no copia nada.
- Al entorno `talento` le faltan 2 de sus 10 secretos, los del padrón.
- `coddvisor-sistema` sigue recibiendo migraciones: la 47 se aplicó el
  20-dic-2026.
- Solo hay tres entornos: `base-real`, `copias` y `talento`. El del ERP se crea
  en el paso 11.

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

- Si el tope de gasto de Supabase sigue encendido. El 15-dic-2026 lo estaba
  (`../talento/propuestas/talento-ensayo-de-salida.md`, paso 1); se comprueba
  en el paso 2.
- Si el plan pagado de Cloudflare está contratado. Su cupo es de toda la cuenta:
  en el plan gratuito, un aviso viral también frenaría la entrada del ERP.
- Cuántas filas hay en las bases reales. Todo indica que la comunidad no tiene
  datos de personas; se cuenta justo antes de mudarla.
- Ya se comprobó (23-dic-2026): la librería de cuentas deja que una cuenta nazca en
  otra base con el mismo identificador, y ahí funcionan su sesión, su Google y su
  contraseña. Se ensayó con Better Auth 1.7.30 y dos bases locales
  (`la-ficha-entre-las-dos-bases.md`, «El ensayo»). Falta probarlo con dos conexiones a
  la vez y entre dos proyectos de verdad.

## De dónde sale

Cuatro diseños independientes, comparados por tres críticos (caídas y picos;
cuentas, permisos y datos personales; costo de cambiar y de operar) y revisados
por un verificador que volvió al código y a la documentación oficial. Los hizo
Claude en una sesión del 20-dic-2026, a pedido de la fundadora. Dos de los tres
críticos eligieron este reparto; el de caídas prefería las cuentas en su propia
base desde ahora. De 28 afirmaciones, el verificador confirmó 23, corrigió 4 y no
pudo comprobar una; las correcciones están aplicadas aquí.

Después, tres revisores leyeron este texto: uno las reglas, uno el orden de los
pasos y uno la seguridad y los datos personales. Ninguno cambió el reparto de
bases. Sí cambiaron el orden de los pasos, las tareas que esperan y casi toda la
ficha, que es la parte más difícil de esta propuesta y la que todavía no tiene
especificación.
