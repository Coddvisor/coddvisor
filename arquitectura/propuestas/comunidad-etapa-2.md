# Propuesta: la comunidad, etapa 2 (publicar, responder y «Me sirvió»)

Estado: **propuesta para aprobar**. No es código, migración ni contratación.
Sigue a [comunidad-etapa-1.md](comunidad-etapa-1.md), que trajo los perfiles y
los espacios (unida en Coddvisor/coddvisor#92 el 27-nov-2026), y respeta las
normas y su revisión legal ([comunidad-normas.md](comunidad-normas.md), con las
decisiones N1 a N7, unidas en Coddvisor/coddvisor#100). El código llega después,
en solicitudes aparte, cuando la fundadora apruebe esta.

## En corto

- **Lo que trae la etapa**: preguntar o publicar algo corto, responder en hilo,
  marcar «Me sirvió», elegir la respuesta que resolvió, publicar sin firma, las
  vistas «Lo que más sirvió», «Lo nuevo» y «Sin responder», la búsqueda en
  español y la copia de las preguntas de las guías. Al terminarla, en el entorno
  de pruebas, una persona puede leer, preguntar, responder y marcar lo que le
  sirvió. El público la ve recién al terminar la etapa 4.
- **La página la arma el servicio del sistema, en São Paulo, y la entrega
  Cloudflare en `www.coddvisor.com/comunidad/`.** Sin gasto nuevo.
- **La comunidad no tiene un programa ni una llave aparte.** En Supabase todas
  las funciones de un proyecto ven los mismos secretos: una llave «propia» no
  aislaría nada. La comunidad vive dentro del servicio, en su propia carpeta, y
  firma como él con sus propósitos `comunidad_`.
- **Lo publicado sin firma no entra a las tablas que lee la aplicación hasta que
  sale.** Espera en lo reservado, sale con una espera al azar, y su dirección no
  lleva la hora en que se escribió.
- **Nadie puede averiguar quién escribió algo sin firma probando cuenta por
  cuenta.** Lo que solo hace la autora (elegir la respuesta, responder como
  «Quien preguntó», retirar su texto) pide su enlace propio, como ya hacen las
  guías del sitio.
- **Quién marcó «Me sirvió» no lo lee la aplicación, solo los totales.** Lo que
  cada persona marca dice qué problemas tiene su negocio.
- **Lo que carga el equipo** (las preguntas de ejemplo y la copia de las guías)
  entra por puertas que solo ejecuta quien migra, desde flujos de GitHub que
  aprueba la fundadora. El servicio no puede escribir como «Equipo de Coddvisor».
- **Crear un negocio pide la prueba de que es una persona, venga de donde venga
  la cuenta.** Así una cuenta nacida en la comunidad no abre negocios por un
  camino más fácil que «Abra su negocio».

## Lo que había antes

Se revisó el 28-nov-2026, después de un `git fetch`: la carpeta
`arquitectura/propuestas/` de `origin/main` y `gh pr list --state all --search
comunidad`. Las solicitudes de la comunidad son la #63, #66, #67, #68, #85
(cerrada), #86, #90, #92, #94, #98 y #100, todas unidas salvo la #85. Ninguna está
abierta y **ninguna trae trabajo de la etapa 2**. Esta propuesta parte de:

- la #92: la etapa 1 y sus secciones «Lo que no trae, a propósito» y «Para la
  etapa 2» (el id público de lo sin firma no puede ser un UUID versión 7);
- la #100: lo que la etapa 4 tiene que diseñar, para que esta etapa no lo cierre;
- la #94 y la #98: lo que el contenido inicial le pide a esta etapa;
- los trece aprendizajes de la #85, en
  [comunidad-etapa-1.md](comunidad-etapa-1.md), «Lo que se aprendió al probar un
  modelo completo».

## 1. Dónde corre la página

La comunidad se ve en `www.coddvisor.com/comunidad/` y se arma en el servidor,
para que Google la lea (aprobado en [comunidad.md](comunidad.md)). Sus datos
viven en `coddvisor-sistema`, en São Paulo. La etapa 1 dejó para esta etapa qué
programa la sirve.

Hay un obstáculo: **Supabase no deja que sus funciones entreguen páginas** en su
propio dominio. Si una función responde una página, Supabase la convierte en
texto y le cambia la política de seguridad, salvo con su dominio propio, que
cuesta 10 USD al mes
([límites de las funciones](https://supabase.com/docs/guides/functions/limits),
leído el 28-nov-2026). La fundadora decidió el 26-nov: sin gasto nuevo.

| Camino | Qué es | A favor | En contra |
|---|---|---|---|
| **A. El servicio arma la página y el repartidor la entrega** (recomendado) | El Worker de Cloudflare que ya atiende `app.coddvisor.com` atiende también `www.coddvisor.com/comunidad/`. Le pasa el pedido al servicio en São Paulo, que arma la página junto a la base y la devuelve como texto. El Worker, solo en esa ruta, la entrega como página | Una sola pieza tiene la sesión, las firmas, los textos y las páginas. El Worker sigue sin consultar la base ni guardar nada. Cero costo | Depende de que Supabase no cambie cómo trata el texto. Necesita el DNS de `coddvisor.com` en Cloudflare |
| B. Cloudflare arma la página | El servicio devuelve los datos y el Worker arma la página | No depende de cómo Supabase trata el texto | La puerta de entrada del sistema cambia con cada texto de la comunidad, y el plan gratuito de Workers le da 10 milésimas de segundo de cálculo por pedido |
| C. El dominio propio de Supabase | La función entrega páginas en un dominio de Coddvisor | Lo que Supabase recomienda | 10 USD al mes: gasto nuevo |
| D. El sitio arma la página | Las páginas de la comunidad las arma el sitio (`web/`), con los datos del sistema | Comparte el menú y el pie del sitio | La comunidad queda partida en dos proyectos con reglas distintas, y las pruebas del sitio no corren en GitHub |

DECIDÍ: el camino A.
DESCARTÉ: B, porque cada cambio de un texto de la comunidad volvería a publicar
el Worker que reparte todo el sistema; C, porque es gasto nuevo; D, porque la
sesión, las firmas y las reglas de la comunidad viven en el sistema.
SE ROMPE SI Supabase empieza a cambiar también las respuestas de texto, o
prohíbe pasarlas por otro dominio. Entonces se va a C (lo decide la fundadora) o
a B (las plantillas son TypeScript común y se mudan al Worker).

Cómo queda, para quien lo programe:

- La ruta `www.coddvisor.com/comunidad/*` se suma al repartidor. El Worker le
  pone al pedido la región, el secreto y la IP, como a `/api`, y lo manda a la
  función «servicio» bajo el camino `/comunidad/`. A una respuesta marcada como
  página le pone `text/html` y los encabezados de seguridad de la comunidad. La
  marca la pone el servicio y el Worker la quita.
- El dominio de Supabase nunca muestra una página: la función ya responde 403 a
  todo pedido que no trae el secreto del Worker (`rutas/puerta.ts`).
- Las páginas de quien no entró son iguales para todos: el Worker las guarda 60
  segundos. Así Google y los lectores no gastan llamadas a São Paulo.
- **Se rompe también si** la comunidad gasta el plan gratuito de Workers (100 000
  pedidos al día, compartidos con el `/api` del sistema). Ya se mide cada mes
  ([donde-corre-el-sistema.md](donde-corre-el-sistema.md), «Lo que se mide
  después»): pasado 70 000 al día, el plan de 5 USD al mes, que decide la
  fundadora.

## 2. Cómo firma el servicio y cómo llama las puertas

**No hay un programa ni una llave aparte para la comunidad.** La idea era que la
comunidad, que lee cualquiera, corriera en su propia función con su propia
llave, para que un error suyo no pudiera abrir ningún negocio. En Supabase eso no
aísla: los secretos de las funciones son de todo el proyecto, así que la función
de la comunidad vería igual la llave del servicio. Por eso mismo la llave de los
trabajos todavía no se crea (`herramientas/migrador/configuracion.mjs`,
`LLAVES.trabajos.porque`).

DECIDÍ: la comunidad vive en el servicio. Sus rutas y sus páginas, en
`aplicaciones/servicio/comunidad/`; lo que firma y lee de la base, en un módulo
nuevo, `modulos/comunidad/`. Firma con la llave del servicio y los propósitos
`comunidad_`, que la base ya separa de los de identidad.
DESCARTÉ: una función aparte con una llave de uso `comunidad`. Costaría una
ceremonia de llave, cambiar las puertas de identidad que la comunidad usa y un
despliegue más, y no aislaría nada.
SE ROMPE SI hace falta aislar de verdad la comunidad del programa de los
negocios. Entonces va a otro proyecto de Supabase o a otro proveedor, con sus
propios secretos. Se revisa antes de abrir, en la etapa 4.

Cómo se atiende cada pedido:

1. El servicio verifica el pase que trae la cookie de la comunidad, como el
   panel.
2. En una sola transacción, lee la cuenta (`identidad.leer_cuenta_de_sesion`) y
   llama a la puerta de la comunidad, firmada con su propósito y sus campos en un
   orden fijo. Una prueba exige que el servicio y la base armen los mismos bytes.
3. Ninguna puerta de la comunidad trabaja con un negocio abierto (CV014, desde la
   etapa 1).

**La aplicación lee la descripción del negocio solo a través de lo que aplica el
mínimo de 10 perfiles.** Las listas y los hilos se leen con `SELECT`, pero la
descripción de quien escribe sale solo de `comunidad.descripcion_de`, y el caso
de una pregunta sin firma, solo de `comunidad.caso_de`. La base no lo puede
impedir con permisos (BD-05 da permisos por tabla, nunca por columna), así que lo
revisa una prueba: lee cada consulta del módulo y falla si alguna saca el rubro,
la región o el tamaño de `comunidad.perfil`. La única excepción es «Mi perfil»,
que lee solo el de la propia cuenta.

**La sesión de la comunidad es aparte de la del panel.** Una cookie propia,
`__Secure-coddvisor-comunidad`, solo para `www.coddvisor.com/comunidad/`:
`HttpOnly`, `Secure`, sin dominio y con `SameSite=Lax`.

DECIDÍ: `Lax`.
DESCARTÉ: `Strict`, la del panel. Casi todos llegan a la comunidad por un enlace
de WhatsApp, y con `Strict` la primera página la mostraría como si no hubiera
entrado.
SE ROMPE SI un pedido que cambia algo se acepta sin revisar su origen. Por eso
todo pedido que cambia algo exige el `Origin` de `www.coddvisor.com`, como el
panel exige el suyo.

**Entrar a la comunidad** es con Google, como el alta de «Abra su negocio»:

1. La prueba de que es una persona (Turnstile) y los cupos propios de la
   comunidad, como filas nuevas de `identidad.tope_de_cupo`.
2. El permiso de alta de la comunidad (`identidad.permitir_alta_en_la_comunidad`,
   desde la etapa 1).
3. Google, con el canje en el servidor, y a la vuelta `identidad.registrar_cuenta`.
4. Si la cuenta no tiene perfil, «Cree su perfil», con la primera palabra del
   nombre que manda Google.

La comunidad no pide los dos pasos a quien solo publica (decidido en la etapa 1).
La cuenta que nace así no tiene ninguna membresía.

**Crear un negocio pide la prueba de que es una persona.** Hoy «Crear mi negocio»
pide solo la sesión del panel. Una cuenta nacida en la comunidad entra al panel
con «Continuar con Google» sin pasar por el permiso de «Abra su negocio», y podría
abrir cinco negocios al día sin otra prueba. Es el «Se rompe si» que dejó la
etapa 1.

DECIDÍ: «Crear mi negocio» pide la prueba de Turnstile siempre, venga de donde
venga la cuenta.
DESCARTÉ: marcar las cuentas nacidas en la comunidad y pedirles algo distinto.
Sería un caso especial, y una cuenta de «Abra su negocio» tiene el mismo hueco
desde el segundo negocio.
SE ROMPE SI alguien resuelve las pruebas de Turnstile a escala. Entonces hace
falta un tope de negocios nuevos por día para todo el sistema, que hoy no existe.

## 3. Los estados que nunca deben existir

Antes de las tablas, lo que la base tiene que hacer imposible. Cada uno con cómo
lo impide.

| Nunca debe existir | Cómo lo impide la base |
|---|---|
| Una respuesta sin hilo, o cuyo padre está en otro hilo o en otro país | Clave foránea compuesta del padre: su id, su hilo, su país y su nivel |
| Una respuesta a más de dos niveles (la respuesta a una respuesta a una respuesta) | El nivel va de 0 a 2, y el del padre tiene que ser uno menos |
| Una publicación sin espacio, o una respuesta con espacio | Una regla de la tabla: el espacio va si y solo si el nivel es 0 |
| Un espacio de otro país que el de la publicación | Clave foránea por país y espacio |
| Un segundo espacio que no es de un rubro, o que acompaña a un espacio que no es un tema | Claves foráneas que llevan el tipo del espacio, y una regla de la tabla |
| Algo firmado sin perfil, o algo sin firma, del equipo o de una guía con perfil | Una regla de la tabla según la autoría |
| Una respuesta «sin firma», o una publicación de «Quien preguntó» | Una regla de la tabla: sin firma solo en el nivel 0, y «Quien preguntó» solo en respuestas |
| «Quien preguntó» en un hilo que no se publicó sin firma | La puerta lo crea solo con la llave de la publicación de ese hilo |
| Algo publicado sin firma que se ve antes de su hora | No existe en las tablas que lee la aplicación hasta que sale: espera en lo reservado |
| Una dirección de lo sin firma que dice cuándo se escribió | Su id sale de la huella de su fila reservada (UUID versión 8), y su fila pública nace a la hora en que sale |
| Una respuesta elegida de otro hilo, que no es del primer nivel, o en algo que no es una pregunta | Clave foránea compuesta: la respuesta, su hilo y su nivel; y la pregunta con su tipo |
| La respuesta elegida es de quien preguntó, o está fuera de circulación | La puerta lo revisa con la pregunta y la respuesta trabadas |
| Una respuesta, una marca o una elección sobre algo retirado | Una sola función dice qué está fuera de circulación, y toda puerta la consulta con la fila trabada |
| Dos «Me sirvió» de la misma persona sobre lo mismo | Índice único por cuenta y aporte |
| Un «Me sirvió» de la autora sobre lo que firmó | La puerta compara la cuenta del perfil con la de quien marca |
| Un total que no coincide con sus marcas | Los totales se mueven en la misma transacción que la marca, y una función los rehace desde las marcas |
| Una pregunta de una guía copiada dos veces | Índice único por origen y su id en el sitio |
| Algo firmado «Equipo de Coddvisor» que escribió el servicio | Las puertas que firma el servicio solo crean lo de un perfil o lo sin firma; lo del equipo lo crean puertas que solo ejecuta quien migra |
| El lazo de lo sin firma que se usa después de que la persona pidió borrar sus datos | Queda bloqueado (N7), y toda puerta que lo usa falla con él bloqueado |
| Una puerta que responde distinto según la cuenta sea o no la autora de algo sin firma | Lo que solo hace la autora pide su llave; sin llave, la autora es una persona más |

## 4. Las tablas

Todas en el esquema `comunidad`, con comentarios en cada columna, los datos de
una persona marcados `[personal]` y sin resúmenes (BD-17), y los sellos de la
base.

| Tabla | Clase | Qué guarda |
|---|---|---|
| `comunidad.aporte` | `comun` | Toda publicación y toda respuesta: un árbol por hilo |
| `comunidad.respuesta_elegida` | `comun` | La respuesta que resolvió cada pregunta |
| `comunidad.hilo` | `comun` | La proyección de las listas: una fila por hilo y por espacio donde se ve |
| `comunidad.conteo_de_aporte` | `comun` | A cuántas personas les sirvió cada publicación y cada respuesta |
| `comunidad.sin_firma` | `control` | Lo reservado de lo sin firma: quién lo escribió, la huella de su llave, el caso y lo que espera para salir |
| `comunidad.marca` | `control` | Quién marcó «Me sirvió» en qué |
| `comunidad.marca_en_hilo` | `control` | Cuántas marcas tiene cada persona en cada hilo, para contar personas y no marcas |
| `comunidad.guia` | `catalogo` | Cada guía del sitio: su dirección, su título y el espacio de su tema |

Tres tablas de clase `control` entran a `tablasDeControl` y cuatro de clase
`comun` a `tablasComunes`, cada una con su porqué. Las dos listas las aprueba la
fundadora (BD-16).

### `comunidad.aporte`

Un solo concepto para publicaciones y respuestas, porque comparten todo lo que
importa: quién escribió, el texto, si salió de circulación, las marcas.

| Columna | Qué guarda |
|---|---|
| `id` | El identificador. Firmado: UUID versión 7 del servicio. Sin firma: versión 8, de la huella de su fila reservada |
| `tipo_codigo` | `pregunta`, `corto` (algo corto) o `respuesta` |
| `nivel`, `raiz_id`, `padre_id` | 0 es la publicación, 1 una respuesta y 2 la respuesta a una respuesta. La raíz es el hilo |
| `pais_codigo`, `espacio_codigo`, `segundo_espacio_codigo` | El espacio, y el de su rubro si lo tiene. Solo en el nivel 0 |
| `autoria_codigo` | `perfil`, `sin_firma`, `quien_pregunto`, `equipo` o `guia` |
| `perfil_id` | `[personal]` El perfil, solo si es `perfil` |
| `firma_de_guia_*` | `[personal]` La firma tal como se publicó en el sitio, solo si es `guia` |
| `texto` | `[personal]` Lo que escribió: texto simple, sin enlaces |
| `busqueda` | `[personal]` Lo que usa la búsqueda, calculado del texto por la base |
| `origen_codigo`, `origen_clave` | De dónde vino: `comunidad`, `guia` (con el id de la pregunta del sitio) o `contenido_inicial` (con su código, como `planilla-01`) |
| `guia_codigo`, `fecha_guia_verificada` | La guía y la fecha en que se verificó, en lo que escribe el equipo |
| `publicado_en` | Cuándo se vio por primera vez. En lo sin firma, cuándo salió |
| `retirado_en` | Cuándo su autor lo retiró. Queda «El autor retiró este texto» y las respuestas de los demás siguen |

### Las proyecciones

- **`comunidad.hilo`**: una fila por hilo en cada espacio donde se ve (uno o dos),
  y una marca de cuál es el principal. Lleva lo que ordenan las listas: cuándo se
  publicó, cuántas respuestas de otros tiene, a cuántas personas les sirvió algo
  del hilo, su puntaje, si sigue en circulación y si está sin responder. Seis
  índices parciales sirven las tres vistas, en todo el país y en cada espacio.
- **`comunidad.conteo_de_aporte`**: a cuántas personas les sirvió cada aporte.
  Ordena las respuestas de un hilo: lo que sirve sube.
- Las dos se mueven en la misma transacción que la marca, la respuesta o el
  retiro, y `comunidad.reconstruir_hilos()` las rehace desde lo de verdad (la
  corre quien migra). Van aparte del aporte para que una marca no cambie la
  versión de lo que alguien escribió.

### Lo reservado

- **`comunidad.sin_firma`**: una fila por cada cosa sin firma, una publicación o
  una respuesta de «Quien preguntó». Guarda la cuenta, la huella de la llave (solo
  en la publicación; sus respuestas apuntan a ella), el caso, el texto mientras
  espera, la hora desde la que puede salir, el id público cuando sale y, si la
  persona pidió borrar sus datos, desde cuándo está bloqueada. Al salir, el texto
  pasa a la fila pública y se vacía aquí: no queda dos veces.
- **`comunidad.marca`**: la cuenta y el aporte, y si sigue marcada. Desmarcar no
  borra: cambia la marca.
- **`comunidad.marca_en_hilo`**: cuántas marcas vivas tiene cada cuenta en cada
  hilo. Cuando pasa de 0 a 1, el hilo suma una persona; de 1 a 0, la resta. Trabar
  esa fila pone en fila a la misma persona marcando dos respuestas a la vez.

## 5. Las puertas

Cada una exige la firma del servicio con su propósito (`comunidad_` y un nombre
de hasta 30 letras), sobre todos los datos que recibe. Ninguna abre un negocio.
Todas piden la cuenta activa y un perfil vivo, salvo las de retirar, que no
fallan para quien tiene el derecho.

| Puerta | Qué hace | Propósito firmado |
|---|---|---|
| `publicar` | Una pregunta o algo corto, firmado con el perfil | `comunidad_publicar` |
| `publicar_sin_firma` | Lo mismo, sin firma: queda esperando en lo reservado | `comunidad_publicar_sin_firma` |
| `responder` | Una respuesta firmada, en un hilo en circulación | `comunidad_responder` |
| `responder_como_quien_pregunto` | Quien preguntó sin firma responde en su hilo, con su llave. Espera como lo sin firma | `comunidad_responder_quien_pregunto` |
| `marcar` | Marca o desmarca «Me sirvió». Se puede repetir: marcar lo marcado no hace nada | `comunidad_marcar` |
| `elegir` | Quien preguntó con su perfil elige, cambia o quita la respuesta que resolvió | `comunidad_elegir` |
| `elegir_sin_firma` | Lo mismo, con la llave de la pregunta sin firma | `comunidad_elegir_sin_firma` |
| `retirar` | El autor retira lo que firmó | `comunidad_retirar` |
| `retirar_sin_firma` | La autora retira lo sin firma con su llave: si espera, no sale; si salió, se retira | `comunidad_retirar_sin_firma` |
| `mis_sin_firma` | Con las llaves que guarda el navegador, dice qué es de esta cuenta y cómo está | `comunidad_mis_sin_firma` |
| `publicar_lo_que_espera` | Saca lo sin firma cuya hora llegó. No lleva firma: no recibe nada y solo hace lo que ya tocaba | ninguno |

Y dos lecturas, que corren con los permisos de quien las llama salvo la segunda:

- `comunidad.descripcion_de`, de la etapa 1, para quien escribe.
- `comunidad.caso_de`, el caso de lo sin firma, achicado con la misma regla de
  los escalones. Es una puerta, porque lee lo reservado, y devuelve solo lo que
  se puede mostrar.

Las puertas que cargan lo del equipo están en la sección 9.

**Lo que sale de circulación, en un solo lugar** (aprendizaje 10). Una función,
`comunidad.fuera_de_circulacion`, dice si un aporte o su hilo salieron. Hoy, si
su autor los retiró; la etapa 4 le suma lo oculto y lo retirado por orden legal,
cambiando esa función y nada más. Toda puerta que responde, marca o elige la
consulta con la fila trabada, y el retiro traba la misma fila: si alguien
responde mientras el autor retira, una espera a la otra.

## 6. «Publicar sin firma», en detalle

**Dónde espera.** Lo que se publica sin firma entra a `comunidad.sin_firma`, que
la aplicación no puede leer, con una hora de salida: la espera de un ajuste más
un tramo al azar de otro ajuste. Mientras espera, no está en ninguna tabla que
lea la aplicación, así que ninguna lista puede mostrarlo por error. La etapa 4 le
suma la revisión de un guardián dentro de esa espera.

**Cómo sale.** `comunidad.publicar_lo_que_espera` saca lo que ya llegó a su hora:
crea su fila pública, con su id de versión 8 y la hora en que sale, y vacía el
texto reservado. El servicio la llama antes de mostrar una lista y en cada
publicación. Así sale con el primer vistazo después de su hora, sin un programa
de fondo que todavía no existe. Dos llamadas a la vez no sacan lo mismo dos veces:
cada una salta lo que la otra tiene trabado.

**El enlace propio** (recomendado; lo decide la fundadora, sección 17). Al
publicar sin firma, el navegador inventa una llave al azar, se la queda y manda
solo su huella. Muestra un enlace para guardar o mandarse por WhatsApp, como ya
hace el sitio con «Haga su pregunta». Con ese enlace la autora elige la
respuesta, responde como «Quien preguntó» y retira su texto. Ni el servicio ve la
llave hasta que ella la usa.

**La regla que cierra el hueco de la #85** (aprendizaje 1). Ninguna puerta
responde distinto según la cuenta sea o no la autora de algo sin firma, salvo
que traiga la llave. Sin llave no hay pregunta que hacerle a la base, así que
probar cuenta por cuenta no sirve. Dos consecuencias a la vista:

- La autora puede marcar «Me sirvió» en lo suyo sin firma, y cuenta. Si la puerta
  lo rechazara, o no lo contara, el total delataría a la autora ante cualquiera
  que probara.
- «Mis publicaciones sin firma» es lo que guarda su navegador. La puerta solo
  confirma las llaves que le llegan.

**El caso.** Una pregunta sin firma puede llevar su caso: rubro, región y tamaño,
que se proponen desde su perfil. El caso exacto queda en lo reservado y se
muestra achicado con los escalones de la etapa 1, contando perfiles. Si se
guardara en la fila pública, quien leyera las tablas de la aplicación podría
cruzarlo con los perfiles y reducir a la autora a dos o tres personas.

DECIDÍ: el caso solo en lo sin firma.
DESCARTÉ: el caso en toda pregunta, como decía la propuesta de las etapas. Lo
firmado ya muestra la descripción de su autora, calculada al leer.
SE ROMPE SI una persona con dos negocios quiere preguntar por el que no está en
su perfil. Lo cuenta en el texto, o pregunta sin firma.

**Lo que no suma a su perfil** (aprendizaje 4). En esta etapa ningún número del
perfil se muestra. Cuando lleguen las insignias, contarán solo lo firmado.

**Sin rastro técnico** (aprendizaje 2). Publicar sin firma no traba ninguna fila
que la aplicación lea con el nombre de la persona, ni usa un candado consultivo.

**Si pide borrar sus datos** (decisión N7). Un disparador sobre el perfil
olvidado hace el resto: lo que todavía espera ya no sale, el lazo de lo que salió
queda bloqueado, sus marcas pierden la cuenta pero siguen contando, y nada falla
(aprendizaje 6). Borrar el lazo cuando vence el plazo legal llega con el primer
programa de fondo y el plazo que fije el abogado.

**Lo que no cubre:**

- Si pierde el enlace (cambia de celular sin guardarlo), no puede elegir
  respuesta ni retirar por su cuenta. La recuperación por correo llega con los
  avisos de la etapa 3.
- La hora en que elige una respuesta se ve. Es una señal chica y se acepta.
- La forma de escribir también delata, como dice la etapa 1.

## 7. «Me sirvió», la respuesta elegida y las vistas

**«Me sirvió».** Marca una persona con perfil vivo, en cualquier publicación o
respuesta en circulación, menos en lo que ella misma firmó. Se muestra el total
(«A 12 dueños les sirvió»), nunca quiénes. La puerta recibe el estado que se
quiere («marcada» o no), así un doble toque no cambia nada.

**El puntaje de «Lo que más sirvió».** Cuenta personas, no marcas: quien marca
tres respuestas del mismo hilo suma una persona. Lo nuevo pesa más con una regla
que no se recalcula sola: cada tantos días de antigüedad (un ajuste, que nace en
3), un hilo necesita diez veces más personas para quedar igual de arriba. Así el
puntaje cambia solo cuando alguien marca, y se guarda con su índice. Es un número
entero: la base no usa decimales sueltos (BD-07).

**La respuesta elegida.** La elige quien preguntó, entre las respuestas del
primer nivel que escribieron otros y siguen en circulación. La puede cambiar o
quitar. Queda arriba del hilo. Las preguntas copiadas de las guías traen la
respuesta del equipo ya elegida; las preguntas de ejemplo no traen ninguna
(contenido inicial, «Las reglas»).

**Respuestas en hilo, en dos niveles.** Las respuestas a la publicación, y la
respuesta a una respuesta. Más hondo no se lee en un celular.

**Las tres vistas**, en todo el país y en cada espacio, con 20 por página y
«Ver más» por cursor:

| Vista | Qué muestra | Orden |
|---|---|---|
| «Lo que más sirvió» (la primera) | Publicaciones en circulación | Por puntaje |
| «Lo nuevo» | Publicaciones en circulación | La más nueva primero |
| «Sin responder» | Preguntas en circulación sin respuestas de otros. Lo que responde quien preguntó no cuenta | La más nueva primero |

## 8. La búsqueda en español

- **Sin tildes**: «credito» encuentra «crédito». La base guarda, junto a cada
  publicación, sus palabras sin tildes y llevadas a su raíz en español: «venta»
  encuentra «ventas». La raíz no une palabras distintas: «vender» no encuentra
  «ventas». La eñe se queda: «año» no es «ano». Se probó en la base en memoria.
- **Con la búsqueda de Postgres**, sin extensiones. La extensión que quita tildes
  obligaría a cambiar el verificador y la base de las pruebas; una función propia
  hace lo mismo.
- **Solo publicaciones en circulación**: nada que espera y nada retirado.
- **Ordenada por cuánto se parece**, de a 20, con cursor.

## 9. Lo que carga el equipo

**Las preguntas de ejemplo** (las 72 de
[comunidad-contenido-inicial.md](comunidad-contenido-inicial.md)) entran con una
migración que se arma desde el documento aprobado y se revisa en su propia
solicitud. La migración llama a `comunidad.cargar_del_equipo`, que solo puede
ejecutar quien migra, como `comunidad.reconstruir_conteo`. Cada pregunta guarda
su código, su guía y la fecha de la guía; la respuesta del equipo no queda
elegida. Se puede repetir: el código es la clave única.

**La copia de las preguntas de las guías** corre en un flujo de GitHub nuevo,
«Copiar las preguntas de las guías», a mano y con la aprobación de la fundadora,
en el entorno protegido `base-real`. Lee del sitio solo lo publicado, por la
misma función pública con que cada guía muestra sus preguntas, y escribe en la
comunidad por `comunidad.recibir_de_guia`, que solo ejecuta quien migra. Primero
corre en «solo mirar». Cada pregunta queda en el espacio del tema de su guía
(`comunidad.guia`), con la firma tal como se publicó, la respuesta del equipo
elegida y su «A mí también me pasa». Se puede repetir: el id del sitio es la
clave única.

Dos cambios a lo que decía la propuesta de las etapas, cada uno con su porqué:

- DECIDÍ que lo carga quien migra, desde un flujo que aprueba la fundadora.
  DESCARTÉ firmarlo con la llave de los trabajos: ese programa no existe, y su
  llave no se puede crear mientras los secretos de Supabase sean de todo el
  proyecto. SE ROMPE SI alguien usa el flujo para cargar algo que no es del
  equipo. Por eso las dos puertas solo crean lo del equipo y lo copiado de una
  guía, y el flujo solo lee del sitio.
- DECIDÍ no copiar la huella del enlace de quien preguntó. Reclamar su pregunta
  sirve de verdad con los avisos, así que va con la etapa 3, y entonces la
  comunidad le pregunta al sitio por ese enlace en el momento, con la misma
  función que ya usa la página `/pregunta/`. DESCARTÉ copiar la huella: haría
  falta una llave del sitio con más permisos que la pública. SE ROMPE SI el sitio
  no responde cuando alguien reclama. Entonces la pantalla dice que lo intente
  más tarde, y no se pierde nada.

## 10. Las pantallas

Todas armadas en el servidor, con sus textos en el catálogo de textos y las
reglas de [04-experiencia.md](../bases/04-experiencia.md). Funcionan sin
JavaScript, salvo lo que guarda la llave de lo sin firma.

1. **El inicio de la comunidad**: las tres vistas, los espacios, la búsqueda y el
   botón ámbar «Preguntar».
2. **Un espacio**: lo mismo, solo con lo suyo.
3. **Un hilo**: la publicación, la respuesta elegida arriba, las demás por lo que
   sirvieron, «Me sirvió», responder y, para quien preguntó, elegir.
4. **Preguntar o publicar algo corto**: el espacio, el texto y «Publicar sin
   firma», con el aviso que revisa el abogado.
5. **La búsqueda.**
6. **Entrar a la comunidad**, con Google.
7. **Mi perfil**: crearlo, cambiarlo, dejar la comunidad y pedir que borren sus
   datos (las puertas de la etapa 1).
8. **Mis publicaciones sin firma**, con las llaves que guarda su navegador.

Para verlas antes de abrir, `npm run probar:comunidad` arranca la comunidad en la
computadora, sin cuentas reales, como ya hace `probar:entrar`.

## 11. Los números con que nace

Son filas de `comunidad.ajuste`, por país y con el instante desde el que rigen:
se cambian con una fila nueva, sin tocar el programa. Si falta uno, la acción que
lo necesita no se hace (aprendizaje 12).

| Ajuste | Nace en | Qué es |
|---|---|---|
| `sin_firma_espera_minutos` | Lo decide la fundadora (se recomiendan 120) | Lo mínimo que espera lo sin firma antes de salir |
| `sin_firma_tramo_minutos` | Lo decide la fundadora (se recomiendan 240) | El tramo al azar que se le suma: con los dos, sale entre 2 y 6 horas después |
| `dias_por_decena_de_puntaje` | 3 | Cada cuántos días de antigüedad un hilo necesita diez veces más personas |
| `largo_maximo_pregunta` | 1000 | Letras de una pregunta. Las del sitio tienen hasta 600 |
| `largo_maximo_corto` | 500 | Letras de algo corto, como dice [comunidad.md](comunidad.md) |
| `largo_maximo_respuesta` | 3000 | Letras de una respuesta. Las del equipo en el sitio tienen hasta 3000 |
| `largo_minimo` | 10 | Letras de lo más corto que se publica o se responde |

Y un límite técnico con nombre, en el código del módulo: 20 por página en las
listas, los hilos y la búsqueda.

## 12. Para crecer

Números estimados a tres años, para elegir los índices y no adivinar:

- **Cuántas filas**: unos 20 000 perfiles, 200 000 publicaciones, un millón de
  respuestas y tres millones de marcas. Cabe holgado en una base Large.
- **Cuántas escrituras**: en la hora más alta, unas cinco por segundo. Una marca
  toca a lo más cinco filas.
- **Cuántas lecturas**: unas veinte páginas por segundo. Cada una es una lista
  por índice con tope de 20, más la descripción de hasta 100 perfiles.
- **Nada sin límite**: listas, hilos y búsqueda van por cursor, con tope.
- **Un segundo país**: sus espacios, sus guías y sus ajustes son filas. Ningún
  «si el país es Perú».
- **Nada fijo en el código**: las esperas de lo sin firma, los largos de los
  textos, los días del puntaje y el tamaño de las páginas son ajustes o límites
  técnicos con nombre.

## 13. Lo que se prueba en un Postgres real con dos conexiones

PGlite tiene una sola conexión (aprendizaje 13). Esta computadora tiene Docker:
las pruebas levantan la misma imagen de Postgres del ensayo de Supabase, abren
dos conexiones a la vez y la apagan al terminar. Corren a mano antes de pedir que
se una la solicitud de las tablas, y su resultado va en la solicitud.

- Dos personas marcan lo mismo a la vez: suman dos.
- La misma persona marca dos respuestas del mismo hilo a la vez: el hilo suma una
  persona.
- Un doble toque en «Me sirvió»: queda una marca.
- Dos llamadas sacan a la vez lo sin firma que espera: sale una vez.
- El autor retira mientras alguien responde o elige: nunca queda algo retirado
  con una respuesta nueva o elegido.
- Y las tres que dejó la etapa 1: dos perfiles de la misma cuenta, dos cambios
  del mismo perfil y dos puertas sobre la misma combinación.

## 14. Lo que no trae, a propósito

| Qué | Por qué espera | Etapa |
|---|---|---|
| Corregir lo que uno escribió | Guardar la versión anterior protege a quien es nombrado y guarda el dato que la autora quiso quitar. Lo decide el abogado. Mientras, se retira y se vuelve a publicar | 4 |
| Enlaces e imágenes en lo que se publica | Llegan con los niveles de confianza. Hoy se rechazan | 4 |
| Topes por día y frenos de cuentas nuevas | Dependen de los niveles. Cuando lleguen, cuentan por la cuenta, con firma o sin ella | 4 |
| El aviso de datos personales y el freno de calificativos | Es la etapa de la convivencia | 4 |
| La revisión de lo sin firma por un guardián | Los guardianes nacen en la etapa 4. Hoy sale solo, a su hora | 4 |
| Reclamar su pregunta de una guía | Sirve con los avisos | 3 |
| Seguir, avisos y «Lo que sigo» | Su etapa | 3 |
| La recuperación del enlace de lo sin firma | Va por correo, con los avisos | 3 |
| El filtro «negocios como el mío» | Filtrar por la descripción de quien escribe deja adivinar lo que el achicado esconde. Se diseña aparte | después |
| Compartir por WhatsApp con imagen | No está en la lista de esta etapa ni de otra | por decidir |
| Borrar el lazo bloqueado de lo sin firma al vencer su plazo | Necesita el primer programa de fondo y el plazo del abogado | 4 |

## 15. Lo que cambia en las bases

No cambia ninguna regla. Cambian las listas que las reglas leen, y lo que dicen
dos páginas:

- **`tablasComunes`** suma `comunidad.aporte`, `comunidad.respuesta_elegida`,
  `comunidad.hilo` y `comunidad.conteo_de_aporte`.
- **`tablasDeControl`** suma `comunidad.sin_firma`, `comunidad.marca` y
  `comunidad.marca_en_hilo`. Son de clase `control` porque la aplicación no las
  debe leer.
- **`permisosPorTabla`** de `coddvisor_comunidad` suma esas siete tablas y la
  lectura de `comunidad.espacio`, `comunidad.tamano` y `comunidad.guia`.
- **`puertas`** suma las once de la sección 5 y `comunidad.caso_de`.
- **[02-base-de-datos.md](../bases/02-base-de-datos.md)**: la tabla de «Las
  puertas de la comunidad», sus reglas y «Lo que todavía no existe». En BD-06, una
  nota: el id público de lo sin firma es un UUID versión 8 sacado de la huella de
  su fila reservada, como el de la proyección de la descripción, porque un
  versión 7 llevaría la hora en que se escribió.
- **[05-modulos.md](../bases/05-modulos.md)**: el módulo `comunidad` gana código
  (`modulos/comunidad/`) y la comunidad vive en el servicio. Sigue usando solo a
  `nucleo` e `identidad`.

## 16. Las solicitudes en que se construye

Cada una con sus pruebas primero, `npm run verificar` en verde, sus migraciones
selladas y una revisión independiente antes de pedir que se una:

1. **Las tablas y las puertas**, con las pruebas en PGlite y en un Postgres real
   con dos conexiones.
2. **El servicio y las páginas**, con el modo de prueba local.
3. **Entrar a la comunidad**: Google, la prueba de que es una persona, los cupos,
   la cookie y la prueba al crear un negocio.
4. **Lo que carga el equipo**: la migración de las preguntas de ejemplo y el flujo
   que copia las preguntas de las guías.

## 17. Lo que decide la fundadora

1. **Aprobar o corregir esta propuesta** en su solicitud de revisión.
2. **Dos preguntas, por el diálogo**: cuánto espera lo publicado sin firma antes
   de salir, y cómo maneja la autora lo que publicó sin firma (con su enlace
   propio o con su cuenta). Sus respuestas se anotan abajo. Si no responde, se
   construye con las dos recomendaciones: entre 2 y 6 horas, y el enlace propio.
3. **Las listas cerradas de afuera** (BD-16): las tres tablas de `control` y las
   cuatro de `comun` de la sección 15 entran con esta aprobación.

## 18. Lo que tiene que hacer la fundadora

**Hoy, nada en Supabase ni en Cloudflare.** Esta propuesta no se aplica a
ninguna base real y no contrata nada. Antes de probar la comunidad en
`www.coddvisor.com`, en la etapa 4, la sesión que lo construya le dará los pasos
exactos:

1. Mudar el DNS de `coddvisor.com` a Cloudflare, si no lo hizo todavía
   ([mudar-el-dns.md](../../sistema/herramientas/repartidor/mudar-el-dns.md)).
2. Sumar la ruta `www.coddvisor.com/comunidad/*` al Worker del repartidor.
3. En Supabase, permitir la vuelta de Google a `www.coddvisor.com/comunidad/`.
4. En Turnstile, permitir `www.coddvisor.com`.
5. El día que abra, correr «Copiar las preguntas de las guías».
