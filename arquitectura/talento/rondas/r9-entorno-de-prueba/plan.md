# R9 La base de Talento y su apertura cerrada: el plan

Autor: FE
Fecha: 2026-12-08
Aprobó: FE, 2026-12-09

Confirmado por la fundadora en conversación el 15-dic-2026 (sin sus iniciales en «Aprobó:»), en cuatro puntos: la entrada solo del equipo, `noindex` hasta abrir, el mismo Worker `coddvisor-talento` y la primera publicación real a mano (A10). Ese día decidió también que el cliente de Google (A4) se publica ya, y que la primera publicación real sale con el diseño de hoy de la web real: el diseño aprobado de R12 se une después por el despliegue normal.

La especificación: `especificacion.md`, en esta carpeta. La decisión de dónde
corre Talento: `../../propuestas/talento.md`, «dónde corre Talento (R9)».
El 10-dic-2026 la ronda dejó el entorno de prueba aparte y pasó a montar
Talento en su propia base, con una apertura cerrada (decisiones 14 y 15, y
`talento.md`, «la apertura cerrada (R9)»). Lo que cambió se marca con esa
fecha.
El 14-dic-2026 cambió la decisión 4: el SQL de pgmq no pasa el candado, y en
vez de la cola propia se queda pgmq y el candado confía en el cuerpo de sus
funciones, fijado por su huella (Aclaraciones de `especificacion.md`).
El 14-dic-2026 la fundadora decidió que la web real se publica directo en
talento.coddvisor.com y que la maqueta sale de esa dirección en el mismo
cambio (decisión 17). Sale la dirección provisional, A3 deja de hacer falta,
A1 está hecho y T36 a T38, T42 y T47 cambian; T48 es nueva y la comprobación
pasa de T48 a T49.
(Cambio del 20-dic-2026, papel al día; la fundadora todavía no lo aprobó.) Se
pone al día con lo que pasó del 15 al 20-dic: la base de Talento está en la
organización Pro (decisión 16, y A8 y T49 miden contra el Pro); la web real
publica sola al unir a `main` (decisión 17, A10 y T42); A2 suma los dos
secretos del padrón, que hoy faltan; el flujo de aislamiento no está en `main`
(T46 se parte) y la guía del administrador y `empleo.md` (T47 y T50) esperan.
Cada cambio lleva esa fecha donde ocurre.
Cada dato lleva cómo se sabe: **[código]**, leído en el repositorio;
**[proveedor]**, de la documentación de Supabase, SUNAT, Google o GitHub, que
se confirma al construir; **[estimado]**, una cuenta propia.

Lo que encontró el recorrido del código antes de planear:

1. El repartidor que existe es `sistema/aplicaciones/repartidor/`, el de
   app.coddvisor.com. talento.coddvisor.com es otro Worker, `coddvisor-talento`, que solo publica
   los archivos de la maqueta con `.github/workflows/desplegar-talento.yml`
   [código]. Una prueba, `sistema/herramientas/desplegar/pruebas/talento.test.mjs`,
   vigila ese flujo [código].
2. Cuatro archivos no corren tal cual en el motor de Supabase: usan `Buffer`
   sin importarlo (`modulos/empleo/servidor/rutas.ts`,
   `modulos/identidad/servidor/segundo-paso.ts`, `rutas-de-integrantes.ts`)
   [código].
3. Solo un trabajo encola a otro: `planear_revision_de_ruc` encola un
   `revisar_ruc` por negocio y `anonimizar_vencidos` se encola a sí mismo con
   su cursor (`modulos/empleo/servidor/trabajos.ts`) [código].
4. El monorepo no tiene todavía una herramienta que migre una base real ni un
   registro de lo aplicado (`paquetes/base/aplicar.ts`: «llega aparte»).
   `migraciones.yml` solo aplica `sistema/` [código].
5. Ninguna migración usa extensiones: las pruebas corren en PGlite y en
   `postgres:17.12`, donde no existen pgmq, pg_cron ni pg_net [código].
6. La siembra del ensayo da por bueno el RUC 99 sin consultar
   (`aplicaciones/servidor/src/ensayo.ts:235`). Con la consulta real, la
   revisión de las 24 horas lo pausaría al día siguiente [código]. Desde el
   10-dic-2026, esa siembra se borra (T26).
7. El servidor no revisa hoy el secreto del repartidor; `empleo.md` diseña un
   404 y el servicio del sistema responde 403 [código].
8. Las copias son semanales, no de cada noche (`copias-de-respaldo.yml`)
   [código].
9. Las dos historias de migraciones, la de `sistema/` y la del monorepo,
   crean los mismos esquemas (`nucleo`, `control`, `identidad`, `portero`,
   `configuracion`) [código]. Talento no puede entrar a la base de
   producción del sistema mientras convivan (ver «Riesgos»).

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | El servidor como función de Supabase: un arranque delgado y un solo archivo empaquetado desde el árbol de pnpm, con las mismas versiones que prueba `pnpm-lock.yaml` | `aplicaciones/servidor/src/edge/talento.ts`, `vite.edge.config.ts`, `supabase/config.toml` | RNF-SEG-01, RNF-PRI-04 |
| B | La puerta del servidor: sin `x-coddvisor-repartidor` responde 403 antes de abrir la base; la IP sale de `x-coddvisor-ip` y solo se cree con el secreto; las conexiones por copia del motor son un dato | `aplicaciones/servidor/src/puerta.ts`, `src/edge/servir.ts`, `entorno.ts` | RNF-SEG-01 |
| C | `Buffer` se importa de `node:buffer` (ordenar) | Los tres archivos del hallazgo 2 | RNF-SEG-01 |
| D | El repartidor que ya existe suma una dirección Talento opcional, con su función, su secreto y `x-region`; el panel pasa a ser opcional. Talento se despliega como un Worker aparte, el mismo `coddvisor-talento` de la maqueta, directo en talento.coddvisor.com (decisión 17) | `sistema/aplicaciones/repartidor/`, `sistema/herramientas/repartidor/despliegue.ts` | RNF-SEG-01, RNF-PRI-04 |
| E | La cola en la base: pgmq como esquema de proveedor, con su SQL tal cual y su versión fija, y el esquema `cola`, solo de funciones (`encolar`, `tomar`, `terminar`, `reintentar`, `abandonar`, `hay_pendientes`) | Migración nueva en `paquetes/base/migraciones/`, `paquetes/base/verificador.ts`, `candado.ts` | RF-TAL-04, RF-TAL-20, RNF-PRO-05 |
| F | El trabajador sobre `cola.*`, sin tocar el puerto `ColaDeTrabajos`, y su arranque como función `trabajos`, con su propio secreto | `aplicaciones/servidor/src/trabajos.ts` (se reescribe), `src/edge/trabajos.ts` | RF-TAL-04, RF-TAL-20 |
| G | El reloj: un guion de plataforma prende pg_cron y pg_net, guarda en Vault la dirección y el secreto de `trabajos`, programa las horas que ya declara `trabajosDeEmpleo().cada`, despierta cada 5 minutos solo si hay pendientes y limpia cada semana su registro | `aplicaciones/servidor/src/programar-trabajos.ts` | RF-TAL-04, RF-TAL-20, RNF-PRO-05, RNF-PRI-04 |
| H | pg-boss se va: una migración `-- contraer:` quita el esquema `trabajos`; el rol `coddvisor_trabajos` sigue | Migración nueva, `pnpm-workspace.yaml`, `aplicaciones/servidor/package.json` | RNF-PRO-05 |
| I | El padrón en la base: `control.padron_bloque` y `control.padron_carga` (clase `control`), el rol `coddvisor_padron`, las funciones de carga y `situacion_en_padron` | Migración nueva | RF-TAL-04, RNF-PRI-04 |
| J | Lo del Perú: leer una línea de SUNAT, su tramo, su número y su estado en 2 bits; los días que vale el padrón como dato del país con fecha; la consulta como implementación de `ConsultaDeIdentificadorTributario` | `paquetes/paises/pe/padron.ts`, `consulta-del-padron.ts` | RF-TAL-04 |
| K | La carga de cada día y la vigía: la cola sin pendientes viejos, el vaciado reciente, el tamaño de la base y el padrón vigente | `aplicaciones/servidor/src/cargar-padron.ts`, `medir-padron.ts`, `.github/workflows/padron-sunat.yml` | RF-TAL-04, RF-TAL-20 |
| L | La herramienta que migra una base real del monorepo, con su registro de huellas, «solo mirar» y la siembra del Perú; un entorno de GitHub nuevo, `talento` | Migración `control.migracion_aplicada`, `paquetes/base/migrar.ts`, `.github/workflows/migraciones-talento.yml` | RNF-PRO-05 |
| M | El despliegue de la web, las dos funciones, sus secretos y el Worker `coddvisor-talento` en talento.coddvisor.com; se niega si el proyecto no está en sa-east-1 | `.github/workflows/desplegar-talento-real.yml` | RNF-PRI-04, RNF-SEG-01 |
| N | Preparar la base de Talento por un flujo revisado: las cuentas invitadas, quién atiende la cola, las claves de los roles de entrada y la llave del portero; se niega si el proyecto no es el de Talento | `aplicaciones/servidor/src/preparar-talento.ts`, `.github/workflows/preparar-talento.yml` | RNF-PRO-05, RNF-SEG-05 |
| O | La copia de cada noche, cifrada y restaurada en una base desechable, sin los datos del padrón ni de su carga | `sistema/herramientas/copias/configuracion.mjs`, `.github/workflows/copias-de-respaldo.yml` | RNF-PRI-04 |
| P | El asistente de IA solo lee: el conector de Supabase va con `--read-only` y la referencia del proyecto de Talento, y una prueba lo exige | `.mcp.json`, `.claude/settings.json`, `herramientas/conector-solo-lectura.test.ts` | RNF-SEG-05 |
| Q | Dos negocios en el motor y contra la base de Talento, sin dejar filas escritas | `aplicaciones/servidor/pruebas/motor/`, `pruebas/aislamiento.test.ts` | RNF-SEG-01 |
| R | Los documentos (T20, T32 y T47) | `arquitectura/`, `CLAUDE.md`, `.claude/` | RNF-PRO-05, RF-TAL-04, RNF-SEG-05 |
| S | El guion de los datos inventados del ensayo se borra, a la vista, con sus dos pruebas y su atajo (10-dic-2026) | `aplicaciones/servidor/src/ensayo.ts`, `sembrar-ensayo.ts`, `ensayo-datos.json`, `pruebas/ensayo.test.ts`, `pruebas/ensayo-revision.test.ts`, `package.json` | RF-TAL-04 |
| T | La maqueta deja de publicarse en talento.coddvisor.com, a la vista y en la misma solicitud que trae la web real: se borran `desplegar-talento.yml` y `prototipos/talento/wrangler.jsonc`, y la prueba que vigilaba ese flujo pasa a vigilar el real (14-dic-2026) | `.github/workflows/desplegar-talento.yml`, `prototipos/talento/wrangler.jsonc`, `sistema/herramientas/desplegar/pruebas/talento.test.mjs` | RNF-SEG-01 |

**Módulos.** `empleo` no cambia ni suma dependencias. El padrón (por
`pais_codigo` y tramo) y el esquema `cola` son infraestructura de
`paquetes/base`, como `portero`: el núcleo guarda bits sin saber de qué país
son. Lo del Perú vive solo en `paquetes/paises/pe`, y lo conecta
`aplicaciones/servidor`, como pide `empleo.md`. Al teléfono no baja nada y el
negocio no personaliza nada: la regla del RUC es de confianza y de ley.

### Lo que hace un administrador

No son tareas de código. Van antes de desplegar (solicitud 4), salvo A8, que es
del mes siguiente, y A10, que va después de T35 y T43. A3 ya no hace falta. Es
decir, antes de desplegar: A1, A2, A4 a A7 y A9 (cambio del 20-dic-2026: el
encabezado decía «A1 a A7»). Cambiaron el 10-dic-2026: se hacen una sola vez, para la base de
Talento, y no para un entorno de prueba. Cambiaron el 14-dic-2026: A1 está
hecho, A3 deja de hacer falta, A4 cambia y suman A9 y A10.

- A1. **Hecho el 14-dic-2026, y transferido a la organización Pro el
  15-dic-2026.** El proyecto `coddvisor-talento` se creó en sa-east-1 en la
  organización gratuita «CODDVISOR Talento» y, por decisión de la fundadora
  del 15-dic-2026 (decisión 16), pasa a la organización Pro «Coddvisor» con
  Project Settings, General, Transfer project: no se crea uno nuevo, y la
  transferencia conserva la referencia, la dirección, las llaves y las
  conexiones y no se puede deshacer [proveedor]. La hizo ella a mano: confirmado por la fundadora el 15-dic-2026 («listo, transferido»; lo relató la sesión «Desplegar talento a producción», que no pudo verlo en la base). Suma unos USD 10 al mes. Sin la
  integración de GitHub de Supabase: las migraciones solo entran por
  `migraciones-talento.yml`; un administrador confirma que el proyecto creado
  no la tiene. Nunca en el proyecto de otro sistema.
- A2. Crear el entorno de GitHub `talento`, solo para `main`, con sus
  variables (la referencia del proyecto, el origen, la región) y sus secretos
  (la llave de Supabase limitada a ese proyecto, la conexión para migrar en
  modo sesión, la llave de Cloudflare, el cliente de Google y el correo de la
  cola). Los nombres, propuestos el 15-dic-2026 (T42 todavía no los fija; se
  escriben aquí para que T42 use los mismos, y la fundadora los confirma).
  Variables: `TALENTO_ORIGEN`, `TALENTO_REGION`, `TALENTO_SUPABASE_PROYECTO`,
  `CLOUDFLARE_ACCOUNT_ID`. Secretos: `GOOGLE_CLIENTE_ID`,
  `GOOGLE_CLIENTE_SECRETO`, `TALENTO_MIGRAR_CONEXION`, `SUPABASE_ACCESS_TOKEN`,
  `CLOUDFLARE_API_TOKEN` y `TALENTO_CORREO_COLA` (este depende de A5); los que
  pide `preparar-talento.yml` (`TALENTO_CUENTAS_INVITADAS`, las cuentas
  invitadas, y `TALENTO_TRABAJOS_SECRETO`, el secreto de los trabajos de
  fondo); y desde el 17-dic-2026 los dos del padrón,
  `BASE_DE_DATOS_URL_PADRON` y `BASE_DE_DATOS_URL_TRABAJOS` (abajo). El
  entorno `talento` ya existe y solo lo abre `main`. (Cambio del 20-dic-2026:
  antes decía que tenía las cuatro variables y ningún secreto, del 15-dic-2026.
  Hoy, según la lista de nombres del entorno, tiene las cuatro variables y
  ocho de los diez secretos: `CLOUDFLARE_API_TOKEN`, `GOOGLE_CLIENTE_ID`,
  `GOOGLE_CLIENTE_SECRETO`, `SUPABASE_ACCESS_TOKEN`, `TALENTO_CORREO_COLA`,
  `TALENTO_CUENTAS_INVITADAS`, `TALENTO_MIGRAR_CONEXION` y
  `TALENTO_TRABAJOS_SECRETO`. Faltan los dos del padrón. Solo se revisaron los
  nombres, no los valores. A2 queda a medias por esos dos.)
  **Uno más (22-dic-2026):** `TALENTO_REPARTIDOR_SECRETO`, el secreto que
  comparten la función y el Worker: 43 caracteres o más, solo letras, números,
  guion y guion bajo. (Cambio del 28-dic-2026: antes decía 32, y con uno de 32 a
  42 el Worker responde 503 a todo.) Lo genera y lo guarda un administrador,
  **antes** de unir la solicitud que lo estrena. Sirve, por ejemplo,
  este mandato, que lo genera y lo guarda sin mostrarlo:
  `openssl rand -base64 32 | tr '+/' '-_' | tr -d '=\n' | gh secret set TALENTO_REPARTIDOR_SECRETO --env talento --repo Coddvisor/coddvisor`.
  **Dos secretos más (17-dic-2026):** `BASE_DE_DATOS_URL_PADRON`
  (`coddvisor_entrada_padron`) y `BASE_DE_DATOS_URL_TRABAJOS`
  (`coddvisor_entrada_vigia`), para «Padrón de la SUNAT». Su forma está en el
  encabezado de `padron-sunat.yml`. Después de escribirlos se corre «Preparar
  la base de Talento», que crea cada rol con esa clave.
  (20-dic-2026) Hoy faltan los dos: «Padrón de la SUNAT» falla cada día desde el
  17-dic-2026 con «Falta BASE_DE_DATOS_URL_PADRON» y «Falta
  BASE_DE_DATOS_URL_TRABAJOS», y sin padrón cargado ningún RUC publica ni se
  revisa. Los carga un administrador, corre «Preparar la base de Talento» desde
  `main` y lanza «Padrón de la SUNAT» a mano hasta ver una corrida en verde. T49
  lo comprueba. Pendiente de la persona que administra.
  (23-dic-2026) Hecho: los dos secretos están, «Preparar la base de Talento»
  creó los dos roles y «Padrón de la SUNAT» salió en verde. A2 queda completo.
  DECIDÍ: la clave de un flujo la elige un administrador y sale de su secreto.
  DESCARTÉ: que la genere la preparación, como las del servidor, porque nadie
  podría copiarla sin que pase por un registro, y que la preparación escriba los
  secretos de GitHub, porque pide una llave con poder sobre todo el repositorio.
  SE ROMPE SI: alguien cambia el secreto y no corre la preparación; el flujo
  falla al entrar y GitHub avisa.
- A3. **Ya no hace falta (14-dic-2026).** No hay dirección provisional: la web
  real va directo a talento.coddvisor.com, que ya está conectado al Worker
  `coddvisor-talento` de la maqueta.
- A4. El cliente de Google publicado, solo con `openid`, `email` y `profile`,
  con su origen y su regreso en talento.coddvisor.com desde el principio.
- A5. Elegir quien atiende la cola y las cuentas del equipo: con ellas entra
  el equipo y hace el otro lado del ensayo, con sus negocios reales. Las
  cuentas del equipo van al permiso de alta que ya existe, por T40, sin abrir
  el alta (RF-TAL-01 no cambia). Los participantes se eligen e invitan
  después, cuando está lo legal de D1. Nada de esto entra al repositorio.
- A6. La llave del conector de IA, de solo lectura y limitada al proyecto de
  Talento [proveedor]. Pregunta abierta desde el 15-dic-2026: con las tres bases
  en una sola organización, una llave de cuenta (`SUPABASE_ACCESS_TOKEN`)
  alcanza también las de la web y del sistema. Si Supabase no deja limitarla a
  un proyecto, la fundadora decide; no se decide aquí.
- A7. La conexión de la copia en el entorno `copias`.
- A8. Revisar el mes siguiente: que el Spend cap siga encendido, que el
  cómputo del proyecto sea Micro y que el cobro sea el esperado, unos USD 10 al
  mes (decisión 16, 15-dic-2026).
- A9. Confirmar que el Worker `coddvisor-talento` ya no tiene conectado el
  armado automático de Cloudflare (Workers Builds).
  `prototipos/talento/LEEME.md` dice que se desconecta después de la primera
  publicación de **Desplegar Talento**; si siguiera conectado, pondría la
  maqueta encima de la web real con cualquier cambio de esa carpeta
  (decisión 17). Se confirma antes de desplegar [proveedor].
- A10. **Después** de T35 y T43 (la base migrada y preparada): correr a mano
  la primera publicación de la web real. Hasta entonces, talento.coddvisor.com
  sigue mostrando la última versión de la maqueta. Si su comprobación falla,
  se vuelve a la versión anterior en el panel de Cloudflare (pestaña
  Implementaciones) y se avisa. (Cambio del 17-dic-2026, anotado el 20-dic-2026:
  la primera publicación se hizo el 16-dic. Desde el 17-dic las siguientes salen
  solas al unir a `main`; vea la decisión 17.)

## Decisiones

**1. Primero, el módulo de cuentas en el motor, probado en cada cambio.**
- Se decidió: la prueba que abre la ronda levanta en Docker la imagen del
  motor de Supabase, la base 17.12 migrada y el Google falso que ya existe
  (`modulos/identidad/pruebas/google-falso.ts`). El servidor se empaqueta en
  un solo archivo; solo quedan afuera los módulos `node:`.
- Se descartó: el `deno.json` y el candado de Deno del servicio del sistema.
  Ese servicio tiene una sola librería; este servidor tiene siete, y Deno las
  resolvería con otras versiones que las probadas. Se descartó también
  probar recién en el proyecto real: no se repetiría en cada cambio.
- Se rompe si: el motor no trae algo que usan las librerías (`Buffer`,
  `AsyncLocalStorage`, AES-GCM de `node:crypto`) o el paquete pasa el tope de
  tamaño de una función. Si el módulo de cuentas no corre en el motor, la
  salida alquilada pide una tarjeta: contradice lo decidido y **vuelve a la
  fundadora** antes de seguir.
- Lo que encontró la solicitud 1 (9-dic-2026), probado en la imagen del
  motor v1.74.3 con los topes del plan gratis [código]:
  - El motor no trae `Buffer`, `setImmediate` ni `clearImmediate` como
    globales. El paquete los importa de `node:buffer` y `node:timers` al
    empezar (`vite.edge.config.ts`).
  - El `node:net` del motor no implementa la lectura en un búfer propio, y
    entrega mal la lectura que llena su búfer de 64 KB: llega con los bytes
    de la siguiente (lo encontró la revisión adversaria). Una respuesta de la
    base de más de 64 KB terminaba en un 500 o en un pedido colgado con su
    transacción abierta. En el motor, postgres.js habla por las conexiones de
    red de Deno: el paquete usa la entrada de postgres.js para Workers
    (`src/cf.js`), que pide sus conexiones a `cloudflare:sockets`, y
    `cloudflare:sockets` es `src/edge/enchufes-de-deno.ts`. En Node nada
    cambia. Se rompe si una versión nueva del motor cambia `Deno.connect` o
    postgres.js cambia su entrada para Workers: lo atrapa
    `motor/respuestas-grandes-en-el-motor.test.ts`.
  - La conexión con la base por TLS (`Deno.startTls`) no se probó: la base de
    las pruebas no la exige. Lo comprueba T42 en el proyecto real. Si Deno
    rechaza el certificado de la base de Supabase, el enchufe recibe su
    certificado raíz, que Supabase publica.
  - Cada copia del motor abre pocas conexiones, y nada cortaba una espera:
    dos pedidos frenados en un candado dejaban sin respuesta a todos los
    negocios de la copia hasta los 150 s. Cada transacción espera un candado
    a lo más 3 s (`ESPERA_POR_UN_CANDADO`), y postgres.js espera una conexión
    a lo más 10 s.
  - Si la base no respondía, Better Auth y better-call anotaban el error
    entero, con los parámetros de la consulta (el `code_verifier`, el
    `state`, el identificador de Google, el correo). En el motor ese registro
    lo guarda Supabase, y olvidar a la persona (RF-TAL-16) no llega ahí. Ahora
    se anota solo el nombre y el código de cada error
    (`modulos/identidad/servidor/registro.ts`).
  - El arranque de verdad y el de las pruebas son el mismo
    (`arrancarEnElMotor`): sin una llave, la copia no queda viva sin atender
    y el registro dice cuál.
  - `AsyncLocalStorage` y AES-GCM de `node:crypto` corren.
  - El paquete pesa unos 2,9 MB, contra un tope de 20 MB por función
    [proveedor]. La conexión sobre PGlite vive aparte
    (`src/conexion-pglite.ts`) para que el paquete no la cargue.

**2. La puerta usa el mismo contrato que el servicio del sistema.**
- Se decidió: `x-coddvisor-repartidor`, `x-coddvisor-ip` y `x-region`, y 403
  sin el secreto, antes de abrir la base. `empleo.md` pasa a decir 403.
- Se descartó: el 404 de `empleo.md`: serían dos respuestas para la misma
  frontera.
- Se rompe si: alguien llama la dirección de Supabase directo y la revisión
  falta. La prueba de T5 lo cubre y el despliegue lo comprueba (T42).
- Dónde vive (9-dic-2026, al construir T5): la pone el arranque del motor
  (`src/edge/servir.ts`) delante de la app, y el entorno del motor exige el
  secreto (`REPARTIDOR_SECRETO`, solo letras visibles de ASCII, porque viaja
  en un encabezado) y lee la IP siempre de `x-coddvisor-ip`: en el motor,
  `CABECERA_DE_LA_IP` no se lee. Sin el secreto, la respuesta usa su propia
  clave, `identidad.errores.sin_repartidor`, como el servicio del sistema.
  En Node (las pruebas, el ensayo local, `pnpm arrancar`) no hay repartidor
  delante, así que no va dentro de `crearApp`: cada prueba en Node cargaría
  un secreto inventado que no prueba nada. Se rompe si un día el servidor corre en Node
  detrás del repartidor (la salida alquilada de la decisión 1): ese arranque
  tendría que poner la misma puerta.
- El repartidor **reemplaza** el `x-coddvisor-ip` que traiga el pedido, nunca
  le suma uno: si no, cualquiera elegiría su IP y se saltaría el freno de los
  reportes. Lo prueba la solicitud 4, junto con la dirección de Talento.

**3. El repartidor que ya existe suma una dirección, y cada entorno se
despliega aparte.**
- Se decidió: el mismo código, con una dirección Talento opcional, como se
  sumó la comunidad. Talento es un Worker aparte con sus variables.
  Lo eligió la fundadora el 9-dic-2026, sabiendo que toca el código que hoy
  sirve a app.coddvisor.com.
- Se descartó: un repartidor nuevo en el monorepo, que serían dos para el
  mismo contrato. Y sumar Talento al Worker de app.coddvisor.com: un
  producto nuevo quedaría dentro de la configuración del otro.
- Se rompe si: volver opcional el panel cambia lo que hace app.coddvisor.com.
  Sus pruebas de hoy pasan sin tocarlas (T36, T37).

**4. Los trabajos siguen la decisión 4 de
`../../../propuestas/donde-corre-el-sistema.md`: la cola de la base, y el
reloj que despierta la función `trabajos`.**
- Se decidió: pgmq, pg_cron y pg_net despiertan la función `trabajos`, que
  corre los manejadores de TypeScript por lotes. `trabajosDeEmpleo` está
  escrito contra el puerto `ColaDeTrabajos`, y la consulta va por país en
  TypeScript (`ConsultasPorPais`). pg_net es asíncrono y puede perder su
  respuesta: nada depende de ella, la verdad está en la cola y en las tablas.
  Una función dura 150 s como máximo en el plan gratis, y más en el Pro
  [proveedor]: cada corrida tiene 100 s, y cabe en los dos; la visibilidad de un mensaje es de 180 s y anonimizar hace una vuelta
  por mensaje; la peor vuelta tarda 60 s [código]. `cola.encolar` toma un
  candado por clave para cumplir `unoPorClave`, que pgmq no trae.
- Se descartó: que pg_cron llame funciones SQL que lo hagan todo. Un segundo
  país con consulta por internet no tendría dónde correr, y la orquestación
  ya probada se reescribiría en SQL.
- Se rompe si: el SQL de pgmq no se instala en PGlite o no pasa el candado.
  La salida es una cola propia de unas 80 líneas detrás de las mismas
  funciones `cola.*`, con el mismo contrato, y se vuelve al plan antes de
  seguir (T11).
- Cambió el 14-dic-2026: se comprobó que pgmq 1.5.1, la versión que trae la
  imagen de la base real (`supabase/postgres:17.12.0.005`), se instala en
  PGlite, crea la cola, encola y lee, pero no pasa el candado: 43 `EXECUTE`
  arman su SQL en el momento dentro de sus funciones, y cinco permisos de
  primer nivel van a `pg_monitor` [código]. Se decidió quedarse con pgmq y
  cambiar la regla del candado, no la cola propia:
  - Para un proveedor cuyo bloque se compara entero con el SQL de su versión
    (`pgmq-sql.test.ts`), el candado no revisa el cuerpo de sus funciones:
    ese texto ya está fijado por su huella, y no lo puede cambiar nadie sin
    que la prueba falle. Sigue revisando todo lo de primer nivel del bloque
    (otros esquemas, permisos, roles, el camino de búsqueda) y todo lo de
    fuera de las marcas. Para pg-boss nada cambia.
  - Los cinco permisos a `pg_monitor` no entran al bloque: se quitan, como a
    pg-boss se le quitaron su `begin` y su `commit`, y la migración lo dice.
    Los permisos del esquema son los nuestros, después del bloque.
  - Se descartó la cola propia: código nuevo nuestro con sus errores
    posibles, para algo que pgmq ya resuelve en la versión que corre la base
    real; y una tabla nuestra que borra sus mensajes chocaría con «nada se
    borra» (BD-10).
  - Se rompe si: una versión nueva de pgmq trae algo de primer nivel que el
    candado niega, o su bloque deja de calzar con la imagen. Subir de versión
    es una migración nueva, revisada otra vez. O si pg_net deja de despertar y nadie se entera: la vigía de
  cada día falla y GitHub avisa por correo.

**5. Lo que un trabajo encola se anota al terminarlo, en la misma
transacción que lo borra.**
- Se decidió: `cola.terminar(mensaje, siguientes)` borra el mensaje y encola
  lo que pidió el trabajo, todo o nada. Con pg-boss, `planear` podía quedar
  encolado a medias.
- Se descartó: encolar mientras corre: con la clave única, la continuación
  de anonimizar chocaría con su propio mensaje.
- Se rompe si: un trabajo llega a encolar cientos de miles de mensajes en una
  transacción. Hoy el lote tope es 1 000 [código].

**6. De pg-boss se quita el esquema; quedan su rol y su migración.**
- Se decidió: una migración `-- contraer:` quita el esquema `trabajos`.
  `coddvisor_trabajos` sigue, porque lo usan las funciones `empleo.trabajo_*`
  (CV083). `20261211100000_trabajos.sql` no se toca, y el candado la sigue
  reconociendo por una lista histórica.
- Se descartó: dejar el esquema vacío, un proveedor que nadie usa y que se
  revisa para siempre. Y corregir la migración sellada: BD-15 solo lo
  permite si no se puede aplicar.
- Se rompe si: alguna base real ya tuviera trabajos de pg-boss. No hay
  ninguna: el monorepo todavía no migró una base real [código].

**7. El padrón es un mapa de 2 bits por número de RUC, en bloques de 8 KB
por prefijo.**
- Se decidió: el RUC se lee como prefijo, 8 cifras y dígito; el dígito se
  revisa antes de consultar. Cada prefijo tiene 10⁸ números posibles; a 2
  bits, un prefijo entero pesa 25 MB. Cada bloque cubre 32 768 números y solo
  se guardan los que tienen algún RUC. Los 4 estados: no existe, activo y
  habido, activo y no habido, de baja o no activo. Un estado que el paquete
  no conoce nunca publica, y la carga lo cuenta. Tamaño: unos 36 MB, y 72 MB
  como máximo mientras la base limpia las versiones viejas [estimado]. Leer
  un RUC es abrir un bloque: menos de 1 ms [estimado]. La carga corre en
  GitHub Actions, gratis en un repositorio público [proveedor], con el rol
  `coddvisor_padron`, que solo ejecuta las funciones de carga; sube solo los
  bloques que cambiaron.
- Se descartó: una fila por RUC (unos 0,9 GB [estimado], veinticinco veces
  el mapa);
  guardar solo los activos (siguen siendo millones de filas y no distingue
  de baja de no habido); guardarlo fuera de la base (una puerta más); y
  cargarlo desde una función (2 s de cálculo no alcanzan para 1 GB).
- Se rompe si: SUNAT no deja bajar el padrón desde fuera del Perú, cambia su
  formato o alguien lo altera en el camino. La medición de T21 va antes de
  construir, y las cotas de la carga (filas dentro de ±5 % de la anterior,
  RUC conocidos presentes) frenan un archivo raro.

**8. Lo que dura el padrón se anota con cada carga, y el puerto no cambia.**
- Se decidió: cada carga anota hasta cuándo vale: la fecha del padrón más
  los días del país (3), un dato con fecha que siembra el paquete del Perú en
  la base, como el sueldo mínimo, y que la carga lee. Pasado ese día,
  `situacion_en_padron` no responde: el puerto devuelve `null`, publicar dice
  «no disponible» y la revisión no pausa nada.
- Se descartó: ponerlo en la política de empleo. La consulta tendría que
  leer tablas de empleo, o el puerto devolver la fecha, y eso es cambiar su
  contrato.
- Se rompe si: Talento quiere un plazo distinto del de otro producto para el
  mismo padrón. Entonces el puerto suma la fecha, en una versión nueva.

**9. Ningún RUC publica sin pasar por el padrón (cambió el 10-dic-2026).**
- Se decidió: no hay regla de los 99 ni marca de base de prueba. No se crea
  `nucleo.es_base_de_prueba()`, y el guion de los datos inventados se borra
  (T26).
- Se descartó: lo decidido el 8-dic-2026, un RUC 99 activo en una base
  marcada de prueba. Sin base de prueba, la marca solo sería un riesgo en la
  base real.
- Se rompe si: alguien vuelve a necesitar datos inventados. Van en la base de
  una computadora o de la imagen, nunca en la de Talento.

**10. La copia no lleva los datos del padrón ni los de su carga.**
- Se decidió: al restaurar, la consulta no responde y no pausa nada hasta la
  carga siguiente.
- Se descartó: copiar el padrón, que SUNAT vuelve a dar; y copiar solo la
  carga: diría «padrón vigente» con los bloques vacíos, todo RUC saldría «no
  existe» y la revisión pausaría todos los avisos.
- Se rompe si: alguien excluye solo los bloques. La prueba de la copia lo
  cubre.

**11. La base de Talento se migra con la herramienta del monorepo y su propio
entorno de GitHub.**
- Se decidió: `paquetes/base/migrar.ts` y el entorno `talento` (hasta el
  10-dic-2026, `talento-prueba`).
- Se descartó: el migrador de `sistema/`, que lee otras migraciones y otro
  candado; y el entorno `base-real`, el de la base del sistema: dos bases con
  historias distintas en un entorno hacen que un nombre mal puesto migre la
  base equivocada.
- Se rompe si: alguien copia el secreto de un entorno al otro. El migrador se
  niega ante una base que trae las migraciones del sistema.

**12. Lo que solo existe en Supabase va en un guion de plataforma, no en
migraciones.**
- Se decidió: pg_cron, pg_net, Vault y las invitaciones van en guiones con
  su prueba sobre la imagen de Supabase.
- Se descartó: migraciones con «si existe la extensión»: lo probado en PGlite
  no sería lo que corre. Y prender las extensiones a mano en el panel: no se
  repite al restaurar.
- Se rompe si: el dueño de la base del proyecto no puede crear pg_cron. Entonces queda como paso del administrador, en la guía.

**13. RNF-SEG-01 se prueba en dos capas.**
- Se decidió: dos negocios en el motor, con el Google falso (T7), y la
  prueba de aislamiento contra la base de Talento, con el mismo código (T46).
  Desde el 10-dic-2026 no deja nada escrito: siembra y prueba dentro de
  transacciones que se deshacen. Lo que va de una transacción a otra se
  prueba solo leyendo, sobre los dos primeros negocios reales (decisión 15).
- Se descartó: entrar con Google de verdad en una prueba automática, que
  Google no permite; y fabricar sesiones con la llave del módulo de cuentas,
  una puerta trasera que se podría copiar a producción.
- Se rompe si: el repartidor de conexiones real se comporta distinto que la
  imagen. La prueba contra la base real lo cubre.

**14. Una sola base, la de Talento, con una apertura cerrada (10-dic-2026).**
- Se decidió: Talento se monta una sola vez, en el proyecto `coddvisor-talento`
  (desde el 15-dic-2026, en la organización Pro «Coddvisor»; vea la decisión 16), por el
  camino de producción, en talento.coddvisor.com (desde el 14-dic-2026; antes,
  en una dirección provisional: decisión 17).
  Solo entran las cuentas invitadas: la lista es el alta permitida que ya
  existe, y la llena el flujo de N. El ensayo es el primer uso real. Abrir es
  quitar la lista, en su propia solicitud. Lo decidió la fundadora.
- Se descartó: el entorno de prueba gratis del 8-dic-2026, un segundo
  entorno con sus llaves, su marca y sus datos inventados que hay que montar
  y cuidar. Y probar con datos inventados en la base de Talento para
  limpiarlos después: nada se borra, y quedarían junto a los reales.
- Se rompe si: el abogado demora meses. Nadie de fuera del equipo entra hasta
  que estén las tres cosas de D1, y el ensayo no tiene cuándo empezar. La
  salida sería volver a una base de prueba con datos inventados.

**15. Ninguna prueba deja datos en la base de Talento, y el otro lado del
ensayo es el equipo (10-dic-2026).**
- Se decidió: lo que una prueba escribe en la base de Talento, lo escribe en
  una transacción que se deshace. Lo que solo se ve de una transacción a otra
  se prueba leyendo. Los dos primeros negocios son del equipo, reales, con su
  RUC: publican, y con ellos se prueba el padrón y el aislamiento. El otro
  lado del ensayo lo hace el equipo con sus propias cuentas, y al terminar
  cada integrante pide que lo olviden.
- Se descartó: dos negocios inventados sembrados para probar, que quedarían
  para siempre. Y un RUC de baja ajeno en un intento de publicar: dejaría en
  la base el RUC de alguien que no participa. Ese caso se consulta solo
  leyendo, y su pantalla la prueba la imagen.
- Se rompe si: el equipo no tiene dos negocios con RUC activo y habido. Con
  uno solo, el aislamiento entre transacciones espera al primer dueño
  invitado.

**16. El proyecto de Talento vive en la organización Pro «Coddvisor», Micro, unos USD 10 al mes (15-dic-2026).**
- Se decidió (la fundadora, 15-dic-2026; lo relató la sesión «Desplegar talento a producción»): en la sesión «Despliega todo lo realizado a producción» dijo «Aceptaría el pagar los 10 dólares» y, después, «Sí, pásala». La transferencia terminó, confirmado por la fundadora el 15-dic-2026 («listo, transferido»; lo relató la sesión «Desplegar talento a producción», que no pudo verlo en la base). El proyecto
  `coddvisor-talento` se transfirió a la organización Pro «Coddvisor» para que
  la base de Talento no quede fuera de ella, y se acepta pagar unos USD 10 al
  mes (cómputo Micro, con el Spend cap encendido). La transferencia no crea otro
  proyecto: conserva la referencia, la dirección, las llaves y las conexiones, y
  no se puede deshacer [proveedor]. Lo que pide R9 (las funciones, pg_cron,
  pg_net y Vault) está en ese plan [proveedor]. Antes, el 12-dic-2026, esta
  decisión era empezar en una organización gratuita aparte, para no sumar ese
  costo.
- DECIDÍ: la base de Talento en la organización Pro «Coddvisor», Micro.
- DESCARTÉ: seguir en la organización gratuita «CODDVISOR Talento» porque la
  base quedaba fuera de la organización, sin copias de Supabase, con pausa por
  poca actividad y con topes de 500 MB y 500 000 llamadas al mes; y crear un
  proyecto nuevo, porque habría que mudar los datos y cambiar las llaves.
- SE ROMPE SI: el cobro del mes pasa de lo esperado (el Spend cap se apagó o el
  cómputo no es Micro: lo mira A8), o Supabase no deja limitar una llave de
  cuenta a un solo proyecto y la fundadora no acepta que alcance las tres bases
  (pregunta abierta de A6).
- Cambia: A1, A6 y A8, y la copia de cada noche (O, T44): con el plan Pro hay
  copia diaria de Supabase por 7 días, así que ya no es la única copia. Se
  propone que T44 se quede, porque el Art. 51 pide comprobar que se puede
  recuperar y la de Supabase no está comprobada por nosotros; la fundadora
  decide si se achica (por ejemplo, menos copias guardadas). La vigía de K deja
  de medir contra los 500 MB del plan gratuito y mide contra lo que incluye el
  Pro: 8 GB de disco, con la falla a los 6 GB, y 2 millones de llamadas al mes.
  (Cambio del 20-dic-2026) T49 conservaba el criterio del plan gratuito; ahora
  pide el 70 % de lo que incluye el Pro, unos 5,6 GB y 1,4 millones de llamadas
  al mes, más el cobro de unos USD 10. **El 70 % es una cifra a confirmar por la
  fundadora**: se mantiene el 70 % que ya usaba T49, pero no se le preguntó si
  vale para el Pro. Otra opción es un tope propio más estricto, por ejemplo 1 GB
  y 100 000 llamadas, para que el aviso salte pronto.

**17. La web real entra directo en talento.coddvisor.com, la maqueta sale en el
mismo cambio y al principio solo entra el equipo (14-dic-2026).**
- Se decidió (la fundadora, 14-dic-2026): la web real de Talento
  (`aplicaciones/talento` con su servidor) se publica directo en
  talento.coddvisor.com. No hay dirección provisional: A3 deja de hacer falta
  y A4 se arma con talento.coddvisor.com desde el principio. La maqueta
  (`prototipos/talento`) sale de esa dirección **en el mismo cambio** en que
  entra la web real, para que nunca quede vacía. Para comparar el avance, la
  fundadora usa un artefacto aparte con las pantallas reales junto a la
  maqueta. El proyecto de Supabase ya existe (A1 hecho, según FE).
- Confirmado por la fundadora en conversación el 15-dic-2026: al principio solo
  entra el equipo, con su cuenta de Google, por el alta permitida que ya
  existe (RF-TAL-01 no cambia); y pasar el proyecto a la organización Pro no
  es condición hoy, solo antes de la primera cuenta de fuera del equipo
  (Aclaraciones de la especificación).
- Cómo queda, para construirlo (lo propone esta sesión; lo aprueba la
  fundadora con el plan):
  - **El mismo Worker (confirmado el 15-dic-2026).** La web real se publica en el Worker `coddvisor-talento`,
    el que ya tiene conectado talento.coddvisor.com. El dominio no se mueve de
    un Worker a otro, y volver atrás es promover la versión anterior en el
    panel de Cloudflare, que es la maqueta. Una publicación de un Worker
    reemplaza la versión entera, así que la dirección siempre responde con una
    o con la otra [proveedor: se confirma en T42].
  - **Una sola solicitud, la 4.** T42 trae el flujo real, que reemplaza a
    `desplegar-talento.yml`, y T48 retira a la vista el flujo y la
    configuración de la maqueta y reescribe la prueba que los vigilaba: ninguna
    de sus garantías se debilita (solo main, entorno protegido, vigencia, un
    solo paso con el token, acciones fijadas por huella, una publicación a la
    vez), y suma una que exige que nada publique `prototipos/talento`. El
    `wrangler.jsonc` de la maqueta también se borra: lleva el mismo nombre de
    Worker, y quien corriera Wrangler ahí pisaría la web real.
  - **Unir no publica.** Hasta T35 y T43, la base no está migrada ni
    preparada. El flujo real se corre a mano la primera vez, después de ellas
    (A10), y mientras tanto la dirección sigue mostrando la última versión de
    la maqueta. Retirar el flujo de la maqueta no deja la dirección vacía:
    deja de cambiarla.
    **(Cambio del 17-dic-2026, anotado el 20-dic-2026.) Esto ya no vale.** La
    primera publicación (A10) se hizo el 16-dic. Desde el 17-dic,
    `desplegar-talento-real.yml` publica solo al unir a `main` un cambio de la
    web, las funciones o el Worker (la especificación lo dice en sus
    Aclaraciones): espera a toda migración de Talento que corre en `main`, no
    publica si la última falló o se canceló, y no pisa un cambio más nuevo. El
    botón a mano sigue. El riesgo cambia: cualquier solicitud que toque la web
    sale al público apenas se une, con diseños viejos y nuevos mezclados,
    mientras `noindex` y la lista de invitados la mantienen cerrada. Cada
    publicación rota el secreto compartido de la puerta, y `/api` responde 403
    unos minutos en cada una. (Cambio del 22-dic-2026: ya no. El secreto es el
    del entorno, `TALENTO_REPARTIDOR_SECRETO`, y no cambia al publicar.) (Cambio del
    31-dic-2026: publica la versión más nueva en verde cuando terminan los cimientos de
    `main`, y una unión no cancela a otra:
    `../../../funciones/2026-12-30-talento-publica-lo-mas-nuevo-en-verde/`.)
  - **Se mantiene `noindex` (confirmado el 15-dic-2026).** La web real lleva `X-Robots-Tag: noindex` hasta
    abrir, como la maqueta, y la comprobación de T42 lo mira. La dirección
    ya no es una que no se anuncia: es la definitiva.
  - **Quién entra.** Solo las cuentas de la lista; la web real la puede ver
    cualquiera, pero sin alta no nace una cuenta (T3). El equipo entra con sus
    cuentas por T40; no se siembran cuentas inventadas en la base real.
- Se descartó: la dirección provisional en Cloudflare, con su cliente de Google
  aparte y su cambio de dirección al abrir; dejar la maqueta publicada hasta
  abrir, con dos cosas distintas en la misma dirección; y abrir el alta a
  cualquiera, que cambiaría RF-TAL-01 y pide su propia especificación.
- Se paga con que la maqueta ya no se ve en ningún sitio público, y con que la
  web real, aunque cerrada, se ve en la dirección definitiva desde el primer
  día, incluso a medias.
- Se rompe si: la primera publicación real falla su comprobación (se vuelve a
  la versión anterior y se avisa); Cloudflare no deja reemplazar el Worker
  con el dominio conectado sin quitarlo (T42 se detiene y vuelve a la
  fundadora: la dirección no puede quedar vacía); o el armado automático de
  Cloudflare sigue conectado (A9).

## Pruebas

Las de la base corren en PGlite. Las carreras y el guion de plataforma corren
en la imagen de Supabase de la base real (17.12); las carreras que hoy usan
17.11 pasan a esa imagen. El motor corre en la imagen del motor de Supabase.
Las dos imágenes van fijadas por su huella y se bajan del registro de GitHub,
como en el ensayo en Supabase: el de Amazon frena a quien baja sin cuenta.

| Código | Caso | Prueba |
|---|---|---|
| RNF-SEG-01 | El servidor empaquetado arranca en el motor; con alta permitida entra con Google y recibe su cookie; sin alta, no nace la cuenta | `aplicaciones/servidor/pruebas/motor/entrar-en-el-motor.test.ts` |
| RNF-SEG-01 | Dos negocios en el motor: ninguno ve un aviso, un borrador ni una postulación del otro | `motor/aislamiento-en-el-motor.test.ts` |
| RNF-SEG-01 | Sin el secreto, o con otro, 403 sin abrir la base; la IP solo se cree con el secreto | `pruebas/puerta.test.ts` |
| RNF-SEG-01 | El paquete no deja importaciones sueltas, salvo `node:` | `pruebas/empaquetado.test.ts` |
| RNF-SEG-02 | En el motor, sin una llave o con un secreto que no cabe en un encabezado, no arranca y dice cuál | `pruebas/entorno.test.ts`, `pruebas/servir-en-el-motor.test.ts`, `motor/arranque-sin-llave.test.ts` |
| RF-TAL-16 | Si la base falla, el registro no guarda datos de la persona, en Node y en el motor | `pruebas/registro-sin-datos.test.ts`, `motor/registro-del-motor.test.ts` |
| RF-TAL-17 | En el motor, la IP del freno sale siempre del repartidor, aunque el entorno diga otro encabezado | `pruebas/entorno.test.ts`, `pruebas/puerta.test.ts` |
| RNF-DIS-03 (propuesto) | En el motor, una respuesta de la base de más de 64 KB llega entera; dos pedidos frenados en un candado no dejan sin respuesta a otro negocio | `motor/respuestas-grandes-en-el-motor.test.ts`, `motor/conexiones-por-copia.test.ts` |
| RNF-SEG-01 | Dos negocios contra la base de Talento, dentro de transacciones que se deshacen: no queda ninguna fila escrita | `pruebas/aislamiento.test.ts` con `BASE_REAL_DE_TALENTO` |
| RNF-SEG-01, RNF-PRI-04 | La dirección Talento manda `/api` a su función, con su secreto y `x-region: sa-east-1`; app.coddvisor.com no cambia | `sistema/aplicaciones/repartidor/pruebas/talento.test.ts` |
| RNF-SEG-01 | El flujo real publica solo desde main, en el entorno `talento`, después de revisar la vigencia y con un solo paso que ve el token; ningún flujo ni configuración publica `prototipos/talento`; el Worker es `coddvisor-talento`, con `noindex` hasta abrir (cada garantía de hoy se conserva) | `sistema/herramientas/desplegar/pruebas/talento.test.mjs` (se reescribe, a la vista, en T48) |
| RF-TAL-04 | Una línea de SUNAT da su estado: activo y habido, no habido, de baja, suspendido, y uno desconocido que no publica | `paquetes/paises/pe/pruebas/padron.test.ts` |
| RF-TAL-04 | Un RUC que no está en el padrón no existe, empiece con lo que empiece | `paquetes/paises/pe/pruebas/consulta-del-padron.test.ts` |
| RF-TAL-04 | Con el padrón vigente, un RUC activo publica; uno de baja no publica y la respuesta dice qué hacer; pasados los 3 días, «no disponible» | `aplicaciones/servidor/pruebas/padron.test.ts` |
| RF-TAL-04 | `revisar_ruc` con el padrón: si pasó a baja, pausa; con el padrón vencido, no anota ni pausa; repetido, anota una vez | `pruebas/trabajos.test.ts` |
| RF-TAL-04 | La carga: el mismo archivo dos veces no cambia nada; cortada a mitad, la siguiente la termina; un archivo fuera de cotas no carga | `pruebas/cargar-padron.test.ts`, con una muestra inventada |
| RF-TAL-04 | Publicar mientras se carga un bloque lee el viejo o el nuevo, nunca uno a medias; dos cargas a la vez: una se niega | `pruebas/carreras/padron-a-la-vez.test.ts` |
| RF-TAL-04 | La aplicación no lee las tablas del padrón; el rol del padrón solo carga | `paquetes/base/pruebas/padron-permisos.test.ts` |
| RF-TAL-04, RF-TAL-20 | La cola: una clave no se encola dos veces mientras espera o corre; `terminar` borra y encola en una transacción; el reintento lleva el mismo id; se abandona después de 3 | `paquetes/base/pruebas/cola.test.ts` |
| RF-TAL-04, RF-TAL-20 | Los casos de hoy de pg-boss, uno por uno, sobre la cola | `pruebas/carreras/trabajos-a-la-vez.test.ts` |
| RF-TAL-20 | Anonimizar sigue desde su cursor en el mensaje siguiente, dentro del tiempo de la corrida | `pruebas/trabajos.test.ts` |
| RF-TAL-04, RF-TAL-20, RNF-PRI-04 | El guion deja cuatro tareas con su hora; repetido, no duplica; sin pendientes no despierta; con pendientes, despierta con `x-region` | `pruebas/carreras/programar-trabajos.test.ts` |
| RF-TAL-04, RF-TAL-20 | La función `trabajos` en el motor: sin su secreto, 403; con él, toma lo pendiente y termina a tiempo | `motor/trabajos-en-el-motor.test.ts` |
| RNF-PRO-05 | El migrador aplica en orden y la segunda vez no aplica nada; se niega ante una huella distinta, una migración fuera de orden y la base del sistema | `paquetes/base/pruebas/migrar.test.ts` |
| RNF-PRO-05 | El bloque de pgmq tiene la huella de su versión y deja solo lo que lista el verificador | `paquetes/base/pruebas/pgmq-sql.test.ts` |
| RNF-PRO-05 | Después de todas las migraciones no queda el esquema `trabajos`, y `coddvisor_trabajos` conserva solo sus permisos | `paquetes/base/pruebas/sin-pg-boss.test.ts` |
| RNF-PRO-05 | El candado sigue revisando el bloque sellado de pg-boss | `paquetes/base/pruebas/guardias-de-proveedor.test.ts` |
| RNF-PRO-05 | En el bloque de pgmq, el candado no revisa el cuerpo de sus funciones y sí lo de primer nivel; en el de pg-boss sigue revisando todo (cambio del 14-dic-2026) | `paquetes/base/pruebas/guardias-de-proveedor.test.ts` |
| RNF-PRO-05 | Preparar la base de Talento se niega fuera de su proyecto; repetido, no duplica las invitaciones ni a quien atiende la cola | `pruebas/preparar-talento.test.ts` |
| RNF-SEG-05 | Todo conector de Supabase lleva `--read-only` y la referencia del proyecto, y las herramientas que escriben están negadas | `herramientas/conector-solo-lectura.test.ts` |
| RNF-PRI-04 | El despliegue se niega si el proyecto no está en sa-east-1 | `pruebas/region.test.ts` |

`trabajos-sql.test.ts` y el bloque «pg-boss de punta a punta» se borran **a la
vista**, en la misma solicitud que trae sus casos sobre la cola: ninguno se
debilita.

## Riesgos

- **Migrar antes de los cimientos.** La solicitud 4 migra la primera base
  real. Empieza cuando están unidas a `main` las solicitudes 1, 2, 3, 4 y 6
  de la ronda de cimientos (decidido el 9-dic-2026,
  `../../propuestas/talento.md`, «los cimientos antes de migrar» y «los
  cimientos de la base (R10)»). Si se migra antes, los arreglos 1 y 3 de la revisión de la base
  piden reparar una base con datos. Las solicitudes 1 a 3 no esperan.
- **Dos a la vez.** Dos despertares no toman el mismo mensaje: la
  visibilidad y el `skip locked` de pgmq [proveedor]. El mismo `revisar_ruc`
  dos veces anota una sola, porque lleva el id del trabajo [código].
  Anonimizar salta filas trabadas, como ya hace [código]. Hay una sola carga
  «en curso» por país. Publicar mientras se carga lee el bloque viejo o el
  nuevo, porque cada bloque es una fila.
- **SUNAT caído.** Vale el último padrón por 3 días. Después, publicar dice
  «no disponible» y la revisión no pausa nada. GitHub avisa por correo de la
  corrida fallida. No se pierde ningún dato.
- **Supabase caído.** Cae todo Talento. El repartidor responde 503 y no la
  página de Cloudflare. No se pierde nada en curso: la cola y las tablas
  guardan el estado.
- **La pausa de 7 días** ya no pesa: un proyecto del plan Pro no se pausa
  por falta de uso [proveedor]. (Cambió el 10-dic-2026.)
- **El disco.** El plan Pro incluye 8 GB por proyecto [proveedor]. Padrón
  72 MB como máximo, registro del reloj unos 2,5 MB, datos del ensayo de
  pocos MB y lo propio de Supabase, que se mide [estimado]. La vigía falla al
  pasar 6 GB, tres cuartos de lo incluido.
- **Los límites del plan.** Desde la decisión 16 (15-dic-2026), el Pro: 2
  millones de llamadas a funciones al mes [proveedor], compartidas con los demás
  proyectos de la organización; se usarían unas 1 500 de `trabajos` y menos de
  50 000 del ensayo. Entre el 12 y el 15-dic-2026 fue el gratuito, con 500 000. Treinta
  copias de menos de 20 MB son unos 600 MB de salida [estimado].
- **Una persona sin ayuda.** Google en modo de prueba muestra una advertencia
  de app no verificada que asusta: el cliente se publica con lo básico, y la
  entrada la limita la lista de invitados, que es el alta permitida que ya
  existe. Desde el 14-dic-2026 no hay dirección provisional: lo que la persona
  ve ya es talento.coddvisor.com.
- **La web real a la vista de todos, con la entrada cerrada.** Cualquiera abre
  talento.coddvisor.com, pero sin alta no nace una cuenta (RF-TAL-01, T3).
  Mientras tanto, los buscadores no la muestran (`noindex`). Las pantallas que
  todavía no estén al nivel de la maqueta se ven igual en la dirección
  definitiva.
- **Cambiar de maqueta a web real.** La publicación reemplaza la versión entera
  del Worker. Si la comprobación falla, se promueve la versión anterior desde el
  panel y la dirección vuelve a mostrar la maqueta. Hasta la primera
  publicación real, nada cambia en la dirección (decisión 17, A9 y A10).
  (Anotado el 20-dic-2026: esa primera publicación ya ocurrió, y desde el
  17-dic-2026 cada unión a `main` que toca la web publica sola.)
- **La base de Talento.** Desde la decisión 16 (15-dic-2026) cuesta unos USD 10
  al mes: organización Pro «Coddvisor», Micro, con Spend cap, sin pausa por poca
  actividad y con la copia diaria de Supabase por 7 días [proveedor]. Las dos historias de
  migraciones crean los mismos esquemas (hallazgo 9), así que Talento no
  puede vivir en la base del sistema mientras convivan. Decidido el
  10-dic-2026.
- **Lo legal marca la fecha del ensayo.** Con datos reales desde el primer
  día, nadie de fuera del equipo entra antes de las tres cosas de D1
  (decisión 14).
- **Otros proyectos en la misma organización.** Si la organización del plan
  Pro guarda proyectos de otro sistema, toda llave de Talento se limita a su
  proyecto: la del despliegue, la de migrar y la del conector de IA
  [proveedor]. Un integrante con un rol de toda la organización vería todos.
- **Escala.** Con 100 000 negocios con avisos, revisar cada 24 horas pide
  unos 4 200 por hora y el lote topa en 1 000 [código]: es deuda de R5. Con el
  padrón dentro de la base, la revisión puede volverse una sola consulta por
  conjunto. Se anota para abrir.
- **Cambiar el secreto del repartidor.** `empleo.md` promete rotarlo con dos
  valores vigentes a la vez, pero la puerta acepta uno, igual que la del
  servicio del sistema. Hoy, cambiarlo deja 403 a todos hasta que el
  repartidor y la función tienen el nuevo. No pesa en el ensayo; se decide
  antes de abrir, para los dos productos.
- **El freno por IP de los reportes** vive en la memoria de cada copia del
  motor y no es global, y una copia vive a lo más 150 s: el tope por hora
  vuelve a empezar con cada copia. No pesa en el ensayo; se arregla antes de
  abrir.

## Qué no cambia

- app.coddvisor.com y su Worker siguen igual. talento.coddvisor.com mostraba
  la maqueta hasta la primera publicación real (A10, 16-dic-2026); desde ahí
  muestra la web real, y la maqueta queda en el repositorio sin publicarse
  (decisión 17). Desde el 17-dic-2026 la web real se publica sola al unir.
- No cambian `modulos/empleo/servidor/trabajos.ts`, `ColaDeTrabajos`,
  `ConsultaDeIdentificadorTributario`, las funciones `empleo.trabajo_*` ni sus
  plazos (24 horas, 730 y 180 días). Ninguna tabla de `empleo` cambia.
- `coddvisor_trabajos` y CV083 siguen. El punto 6 de la decisión 4 («cada
  paso pasa por el portero con la llave `trabajos`») se cumple con ese rol.
- Nada baja al teléfono.
- Siguen fuera la recuperación al minuto (RNF-SEG-04), WhatsApp y SMS, la
  caché del borde para lo público y el sistema de hoy.

## Skills y revisores

- Skills: `base-de-datos` (pgmq, `cola`, el padrón, el registro de
  migraciones y la de contraer), `ruta-de-api` (la puerta y la salud),
  `personalizacion` (para confirmar que nada se vuelve ajuste del negocio) y
  `textos`, si nace un mensaje.
- Subagentes: `revisor-de-base` en cada migración y `revisor-concurrencia` en
  la cola y en el padrón.
- `/revision-adversaria` en cuatro solicitudes: la puerta, la cola, el padrón
  (datos personales y confianza) y la de preparar y migrar, que escriben en
  una base real.
