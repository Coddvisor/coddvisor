# Propuesta: cuántas bases tiene Coddvisor y qué vive en cada una

Estado: **propuesta para aprobar**. Es una investigación con su
recomendación. No es código, migración ni contratación. Lo que pide hacer en
Supabase lo hace un administrador del repositorio, cuando se apruebe.

**Cambio del 15-dic-2026:** `coddvisor-talento` ya está en la organización Pro
«Coddvisor» (decisión de la fundadora, que confirmó la transferencia; R9,
decisión 16). Donde abajo dice que está en un plan gratis, o pide pasarlo a
Pro, describe el 14-dic-2026. El resto de la propuesta sigue por aprobar.

Pregunta de la fundadora (14-dic-2026): cómo se organizan las bases de la
comunidad, Talento, la app y la web. ¿Cada una debe tener su propia base?
¿Lo de hoy está bien? Hoy hay dos organizaciones de Supabase: «Coddvisor»,
con el sistema y la web, y «CODDVISOR Talento», con Talento.

Los datos del proveedor se revisaron el 14-dic-2026 contra la documentación
oficial de Supabase, de Microsoft y de AWS, y contra el reglamento de la Ley
29733. Lo que no se pudo confirmar dice «por confirmar». El estado de las
organizaciones sale de los documentos del repositorio: la cuenta de Supabase
que se pudo leer en esta investigación no es la de Coddvisor.

## En corto

- **La web, aparte: está bien.** Es otro repositorio, otro riesgo y no usa
  las cuentas del sistema. Se queda como está.
- **Una base por producto: no.** Rompe «una sola cuenta», que ya está
  aprobada. Supabase no comparte las cuentas entre proyectos, y la ley no
  pide separar las bases.
- **El problema real no es cuántas bases hay.** Hoy la misma persona tendría
  **dos cuentas que no se conocen**: la de la comunidad, en
  `coddvisor-sistema`, y la de Talento y la app nueva, en
  `coddvisor-talento`. Además, la base que va a recibir los negocios del
  sistema nuevo está en un plan gratis, sin copias y sin garantía.
- **Recomendación: dos proyectos fijos en una sola organización Pro.**
  1. `coddvisor-web`, el sitio. Igual que hoy.
  2. Una **base común**, la que hoy se llama `coddvisor-talento`. Tiene las
     cuentas, los negocios, Talento, la comunidad y la app mientras sea
     chica.
  3. Cuando la app tenga negocios que pagan, sus datos pasan a **celdas**,
     como ya lo prevé D4, con la recuperación al minuto solo ahí.
- **Costo.** Pasar Talento a la organización Pro suma unos **US$ 10 al mes**.
  Mantener una segunda organización Pro costaría unos US$ 25 al mes. Dejarla
  gratis cuesta US$ 0, pero no conviene, por lo que se explica abajo.
- **Qué hacer ya**: tres cosas, en «Lo que se pide», antes de que Talento
  reciba datos de alguien que no es del equipo.

## Cómo está hoy

| Proyecto | Organización y plan | Qué guarda | Cuentas | Copias |
|---|---|---|---|---|
| `coddvisor-web` | Coddvisor, Pro | El sitio, sus herramientas, el libro de reclamaciones y el panel del equipo del sitio | Las del panel del sitio | Diaria de Supabase, 7 días. La propia del domingo está apagada (`copias-de-respaldo.md`) |
| `coddvisor-sistema` | Coddvisor, Pro | El sistema de hoy (`sistema/`) y el esquema `comunidad` | Supabase Auth del sistema de hoy | Igual que la web |
| `coddvisor-talento` | Coddvisor, Pro (decisión de la fundadora del 15-dic-2026; transferido, confirmado por la fundadora el 15-dic-2026 («listo, transferido»; lo relató la sesión «Desplegar talento a producción», que no pudo verlo en la base)). Creado en la organización gratuita «CODDVISOR Talento» el 14-dic-2026 (paso A1 de R9, hecho, según FE; el plan de `funciones/2026-12-12-la-web-se-publica-sola/` se corrigió ese día) | Talento. Al montarse corre **toda** la cadena de `paquetes/base/migraciones/`, que es una sola: `nucleo`, `control`, `identidad`, `portero`, `empleo`, `tesoreria`, `configuracion` y `trabajos`. La herramienta que la aplica a la base real (HAB-06) todavía no existe | Better Auth sobre `control.cuenta` (`modulos/identidad.md`) | **Ninguna de Supabase.** Solo la propia de cada noche de R9 (T44), que todavía no existe |

Lo que dicen los documentos y casi nadie dice en voz alta:

1. **`coddvisor-talento` ya es la base del sistema nuevo.** Los planes de las
   funciones ponen ahí la app de los negocios:
   - `arquitectura/funciones/2026-12-12-entrar-con-google/plan.md` dice que «Talento vive en el
     mismo» proyecto.
   - `aplicaciones/servidor/src/entorno.ts` comparte con Talento el cliente
     de Google y las conexiones, porque «las cuentas y la base son las
     mismas».
   - `retirar-la-entrada-vieja.md` espera a que el servidor «tenga base real
     (R10 y R9)».

   Ninguna propuesta ni ninguna base lo recoge. `donde-corre-el-sistema.md`
   todavía pone todo en `coddvisor-sistema`.
2. **La comunidad está en el proyecto que se va a retirar.** Vive en
   `coddvisor-sistema`, con sus cuentas. Esas cuentas se borran al retirar la
   entrada vieja y no pasan al sistema nuevo
   (`retirar-la-entrada-vieja.md`). No hay ningún plan para mover la
   comunidad. Las personas todavía no escriben en ella, pero el servicio sí:
   la copia de las guías y la tanda de lo sin firma
   (`sistema/aplicaciones/servicio/comunidad/rutas.ts`). Lo que hay que mudar
   es poco, y se cuenta antes.
3. **«Una sola cuenta» está aprobada, pero no se cumple.** La brújula, en la
   sección 12, dice «La dueña entra con la misma cuenta al sistema, a la
   comunidad y a Talento». También lo dicen `identidad-y-membresia.md`
   («Las cuentas quedan en un solo proyecto») y `talento.md` («una sola
   cuenta (`control.cuenta`)»). Con la comunidad en un proyecto y Talento en
   otro, son dos sistemas de cuentas, en dos organizaciones.
4. **Hay datos viejos.** La especificación de R9 y el ensayo de salida
   todavía dicen «plan Pro, unos USD 10». Lo cambió la decisión del
   12-dic-2026 en `talento.md`, que pasó Talento al plan gratis.

## Lo que se comprobó

### Supabase

| Qué | Dato | Fuente |
|---|---|---|
| Plan Pro | US$ 25 al mes **por organización**. Una segunda organización Pro paga otra suscripción completa | supabase.com/pricing; docs, «Billing on Supabase» |
| Cómputo de cada proyecto | Micro ~US$ 10, Small ~15, Medium ~60, Large ~111 al mes. El crédito de US$ 10 cubre un Micro por organización | docs, «Compute usage» |
| Plan gratis | 500 MB de base. Se pausa tras una semana sin uso. **Sin copias automáticas.** Máximo 2 proyectos gratis por persona, sumando todas sus organizaciones | supabase.com/pricing; docs, «Backups» |
| Mezclar planes | Un proyecto gratis y uno de pago **no conviven** en la misma organización | docs, «Billing on Supabase» |
| Garantía de servicio | Solo la tiene el plan Enterprise (99,9 %). Free, Pro y Team no tienen ninguna | supabase.com/sla |
| Pasar un proyecto a otra organización | Conserva los datos, la URL, las llaves y las cadenas de conexión. Normalmente sin corte. Lo hace el dueño de las dos organizaciones. Lo bloquea una conexión con GitHub. No se deshace | docs, «Project transfer» |
| Compartir cuentas entre proyectos | **No hay forma oficial.** Cada proyecto tiene su Auth. La guía oficial solo copia usuarios una vez. «Third-party auth» acepta Clerk, Firebase, Auth0, Cognito, WorkOS u otro emisor OIDC. Que un proyecto de Supabase sea el emisor de otro: por confirmar, sin guía oficial | docs, «Third-party auth»; «Migrating auth users between projects» |
| Varios esquemas en un proyecto | Sí, se exponen por la API con sus permisos. Varias bases de datos dentro de un proyecto: no documentado | docs, «Using custom schemas» |
| Recuperación al minuto (PITR) | ~US$ 100 al mes por proyecto, 7 días. Hoy la documentación dice que sirve con cualquier cómputo. `copias-de-respaldo.md` (29-nov) decía que pedía Small: **por confirmar** | docs, «Point-in-time recovery»; «Backups» |
| Conexiones | Micro: 60 directas y 200 por el repartidor. Small: 90 y 400. Large: 160 y 800 | docs, «Compute and disk» |

### La ley peruana (Ley 29733 y su reglamento, D.S. 016-2024-JUS)

- **Art. 51**: las copias de respaldo se sacan **al menos cada semana**, y se
  comprueba que se pueden recuperar. Un proyecto gratis no trae ninguna: la
  copia tiene que ser propia y estar funcionando **antes** del primer dato
  real.
- **El reglamento no pide bases separadas.** Un banco de datos puede estar
  «centralizado, descentralizado o repartido de forma funcional». Separar
  bases no es una exigencia legal. Lo que sí se pide es inscribir cada banco
  y tener un documento de seguridad con el inventario (arts. 42 a 47), y eso
  ya está en `banco-de-datos-personales.md`.

### La práctica de otras arquitecturas

- **Una identidad por persona** en una familia de productos, con un solo
  proveedor de cuentas. Construir puentes propios entre cuentas es un
  antipatrón (Microsoft, Azure Architecture Center, «Identity in multitenant
  solutions»).
- **Se separa una base cuando cambia algo que importa**: las llaves, las
  copias y la restauración, el país donde se guarda o quién puede
  administrarla. Si no cambia nada de eso, compartir es más barato y simple
  (Azure, «Storage and data approaches»).
- **Las celdas**, varios grupos de clientes en bases iguales, son para
  cuando se necesita aislar una falla o crecer más allá de una base. Suman
  costo y una capa que reparte. No se arman antes de tiempo (AWS
  Well-Architected, «Cell-based architecture»).

## Las tres opciones

### A. Una base por producto (web, app, Talento y comunidad)

- **A favor**: si Talento se llena, no frena a la app. Cada una tiene sus
  propias copias y su propio techo.
- **En contra**:
  - Rompe «una sola cuenta». Supabase no la comparte entre proyectos, y la
    salida sería contratar un proveedor de cuentas de afuera o construir un
    puente propio, que es justo lo que no se recomienda.
  - El negocio que llega por Talento no se convierte en cliente de la app,
    que es la razón de Talento en la brújula.
  - Talento, la comunidad y la app usan las mismas tablas de cuentas y de
    negocios (`control.cuenta`, `nucleo.empresa`). Habría que copiarlas o
    llamarlas de una base a otra.
  - Cuesta unos US$ 10 más al mes por cada proyecto, y cada uno con su propia
    copia y su propia restauración.
- **Veredicto**: no. Resuelve un problema que no hay hoy y crea uno que sí.

### B. Dejarlo como está

- **A favor**: no cuesta nada ni pide trabajo.
- **En contra**:
  - Deja dos sistemas de cuentas.
  - Deja la comunidad atada a cuentas que se van a borrar.
  - Deja la base de los negocios nuevos en un plan que se pausa, no trae
    copias, no tiene garantía y se traba en 500 MB.
  - Y gasta uno de los dos proyectos gratis de la persona dueña.
- **Veredicto**: no. Lo que se ahorra (US$ 10 al mes) es menos que el riesgo
  del primer incidente con datos de postulantes.

### C. Recomendada: la web aparte, una base común y, después, celdas

| Proyecto | Qué guarda | Cuándo |
|---|---|---|
| `coddvisor-web` | El sitio. Igual que hoy | Ya existe |
| Base común (hoy `coddvisor-talento`) | Las cuentas, los negocios, Talento, la comunidad, el repartidor de celdas y la **primera celda de la app**, mientras sea chica | Se pasa a la organización Pro **ya** |
| `coddvisor-sistema` | El sistema de hoy, hasta que se retire | Se apaga cuando el sistema nuevo lo reemplace |
| Celdas de la app | Los datos de los negocios que usan la app: ventas, caja, stock y contabilidad, con su recuperación al minuto | Cuando llegue el primer negocio que paga, o cuando se cumpla una de las señales de abajo |

Por qué así:

- **Una sola cuenta, sin puentes.** Las cuentas, Talento y la comunidad
  viven donde viven las cuentas. Es lo que ya dicen `identidad-y-membresia.md`
  y `02-base-de-datos.md`: fuera de las celdas solo viven las cuentas, el
  índice de accesos, el repartidor y la comunidad.
- **No contradice el aislamiento entre negocios.** El portero, `tenant_id` y
  la clave `(tenant_id, id)` aíslan igual en una base o en varias. Tiene sus
  pruebas (RNF-SEG-01).
- **Se separa donde cambia algo que importa.** Los libros de los negocios
  piden la recuperación al minuto (RNF-SEG-04, D31). Talento y la comunidad
  no. Pagar PITR solo en las celdas, y no en todo, es más barato.
- **La web sigue aparte**, porque ahí sí cambia todo: otro repositorio, un
  conector de IA que escribe y otras cuentas.

En contra, dicho claro:

- **Todo lo de la base común comparte el techo de la organización.** La
  brújula ya avisa que, si Talento o la comunidad agotan lo incluido, frenan
  también a los negocios. Separar proyectos **dentro de la misma
  organización** no arregla eso: el tope de gasto y las llamadas incluidas
  son de toda la organización (según la página de facturación; por confirmar
  en la factura). Se arregla con cupos por producto, que el sistema ya tiene,
  y con las celdas. Solo una organización aparte separaría la factura, a US$
  25 al mes.
- **Pasar los negocios de la base común a una celda es una mudanza**: hay
  que copiar las filas de cada negocio a otra base. Es más fácil si nace
  temprano, antes de que haya muchos negocios. Por eso las señales de abajo
  son concretas.

## Las señales para crear la primera celda de la app

Se crea apenas se cumple **una** de estas:

1. Llega el primer negocio que paga: RNF-SEG-04 pide recuperar al minuto
   desde la primera tienda real.
2. La base común pasa los 6 GB, o las conexiones del repartidor pasan del
   70 % de su tope durante una semana.
3. Talento o la comunidad frenan un pedido de la app: un error de tope o una
   pantalla de la app lenta en las horas de más visitas de Talento.

Ninguna de las tres pasa hoy. No hay que diseñar las celdas ahora: D4 ya las
prevé y el repartidor está decidido. Esperar a tener todo resuelto antes de
mover Talento sería frenar lo urgente por lo que no corre prisa.

## Cuánto cuesta

| | Al mes |
|---|---|
| Hoy: la organización Pro, dos Micro y el crédito, más Talento gratis | ~US$ 35 |
| **Recomendada**: los tres proyectos en la organización Pro | **~US$ 45** |
| Talento en una segunda organización Pro | ~US$ 60 |
| La primera celda con recuperación al minuto (Small y PITR), cuando llegue | ~US$ 115 más |

Lo último pasa el presupuesto de US$ 60 al mes de `copias-de-respaldo.md`. Es
una decisión de la fundadora, pero llega con el primer negocio que paga y no
antes.

## Lo que se pide

Para la fundadora:

1. **Aprobar la opción C**, o elegir otra.
2. **Pasar `coddvisor-talento` a la organización Coddvisor (Pro): la
   transferencia se hizo el 15-dic-2026.** Se pedía antes del primer dato de
   alguien que no es del equipo. Conserva la URL, las llaves y los datos. Lo hace la persona dueña de las dos organizaciones, desde el
   panel de Supabase, con la conexión a GitHub desactivada mientras dura.
   Después se puede cerrar la organización «CODDVISOR Talento».
   Recomendación: cambiarle el nombre al proyecto a uno que no diga Talento,
   porque guarda más que Talento. El identificador del proyecto no cambia.
3. **Que la copia propia de R9 (T44) corra y se pruebe restaurándola antes
   del primer dato real.** El plan Pro trae copias diarias de 7 días, pero la
   ley pide comprobar que se pueden recuperar.

Para el equipo, en solicitudes aparte, cuando se apruebe:

4. **Mover la comunidad a la base común**: como módulo del monorepo, en su
   esquema `comunidad` de `paquetes/base`, sobre `control.cuenta`. Antes se
   cuentan sus filas: hoy solo tiene lo que escribe el servicio (la copia de
   las guías). Una vez ahí, sale de `coddvisor-sistema`.
5. **Poner al día los documentos que dicen otra cosa**:
   - `donde-corre-el-sistema.md`, que pone todo en `coddvisor-sistema`.
   - La especificación de R9 y `talento-ensayo-de-salida.md`, que dicen
     «Pro, unos USD 10».
   - La decisión del 12-dic-2026 en `talento.md`, el punto 2.
   - `comunidad.md`, que dice que la comunidad vive en `coddvisor-sistema`.
   - Y la sección 12 de la brújula: el techo compartido dice «ABIERTO» y
     remite a `repo-talento-datos.md`, que no existe en el repositorio. Pasa
     a remitir aquí.
6. **Cupos por producto** en la base común (Talento, comunidad y app), para
   que uno no agote lo que usa el otro, antes de abrir Talento al público.

## Lo que se descartó y por qué

- **Una segunda base de datos dentro de un mismo proyecto.** Supabase no lo
  documenta, y `pg_net` trabaja con una sola base (`talento.md`, 12-dic).
- **Unir las cuentas de dos proyectos con un emisor OIDC propio.** No tiene
  guía oficial. Agrega una pieza de seguridad que hay que construir y cuidar,
  y no hace falta si las cuentas viven en un solo lugar.
- **Poner Talento en `coddvisor-sistema`.** Las dos cadenas de migraciones
  crean las mismas tablas y chocarían (`talento.md`, 12-dic). Ese proyecto,
  además, se retira.
- **Poner Talento en `coddvisor-web`.** Compartiría llaves, copia y
  restauración con el sitio, y el conector de IA del sitio escribe
  (`talento.md`, 12-dic).

## Se rompe si

- Supabase empieza a cobrar las llamadas o los topes por proyecto y no por
  organización. Entonces conviene revisar si Talento va en su propio
  proyecto.
- Un país o un cliente grande pide que sus datos vivan en otra región.
  Entonces ese negocio va a su propia celda, como ya prevé D4.
- La comunidad o Talento crecen mucho más rápido que la app. Entonces la
  señal 3 llega antes, y conviene sacar a Talento a su propio proyecto,
  aceptando unir las cuentas con un proveedor de afuera.

## Fuentes

- Supabase: supabase.com/pricing; supabase.com/sla;
  supabase.com/docs/guides/platform/billing-on-supabase;
  …/platform/manage-your-usage/compute;
  …/platform/manage-your-usage/point-in-time-recovery;
  …/platform/backups; …/platform/project-transfer;
  …/platform/project-transfer/what-changes;
  …/platform/compute-and-disk;
  …/auth/third-party/overview; …/auth/third-party/custom-oidc;
  …/auth/signing-keys; …/auth/oauth-server;
  …/troubleshooting/migrating-auth-users-between-projects;
  …/api/using-custom-schemas.
- Microsoft, Azure Architecture Center:
  learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/storage-data;
  …/multitenant/considerations/identity.
- AWS Well-Architected: «When to use a cell-based architecture»;
  «Use bulkhead architectures».
- Reglamento de la Ley 29733, D.S. 016-2024-JUS (El Peruano, 30-nov-2024),
  arts. 34–35, 42–47 y 51.
- Del repositorio: `talento.md` (decisiones del 10 y del 12-dic-2026),
  `r9-entorno-de-prueba/`, `identidad-y-membresia.md`, `comunidad.md`,
  `retirar-la-entrada-vieja.md`, `copias-de-respaldo.md`,
  `donde-corre-el-sistema.md`, `bases/02-base-de-datos.md`, la brújula
  (sección 12) y el informe fundacional (D4 y D31).
