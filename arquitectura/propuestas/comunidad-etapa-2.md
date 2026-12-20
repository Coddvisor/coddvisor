# Propuesta: la comunidad, etapa 2 (publicar, responder y «Me sirvió»)

> **Cambio del 20-dic-2026.** La comunidad se muda a `coddvisor-talento-comunidad` antes de
> abrirse para escribir ([bases-por-producto.md](bases-por-producto.md), paso 6).
> Donde esta página dice `coddvisor-sistema`, manda esa.

Estado: **propuesta para aprobar**. No es código, migración ni contratación.
Sigue a [comunidad-etapa-1.md](comunidad-etapa-1.md), que trajo los perfiles y
los espacios (unida en Coddvisor/coddvisor#92 el 27-nov-2026), y respeta las
normas y su revisión legal ([comunidad-normas.md](comunidad-normas.md), con las
decisiones N1 a N7, unidas en Coddvisor/coddvisor#100). El código llega después,
en solicitudes aparte, cuando la fundadora apruebe esta.

El prototipo para el celular, aprobado por la fundadora el 28-nov-2026, está en
[Comunidad de Coddvisor, prototipo](https://claude.ai/artifact/6cpET2c5BHvLBqXrRVnbJZ)
(privado: lo abre la fundadora). Cada pantalla dice en qué etapa llega.

## En corto

- **Lo que trae la etapa**: preguntar o publicar algo corto, responder en hilo,
  marcar «Me sirvió», elegir la respuesta que resolvió, publicar sin firma, las
  vistas «Lo que más sirvió», «Lo nuevo» y «Sin responder», la búsqueda en
  español y la copia de las preguntas de las guías.
- **Al terminar la etapa, la comunidad se puede leer** en
  `comunidad.coddvisor.com`: las preguntas de ejemplo y las de las guías,
  respondidas por el equipo. Escribir sigue cerrado hasta la etapa 4. Leer y
  escribir son dos estados guardados como dato.
- **La comunidad vive en su propia dirección**, `comunidad.coddvisor.com`, con
  su propio cajón en el navegador. `www.coddvisor.com/comunidad/` lleva ahí sola.
- **La página la arma el servicio en São Paulo y la entrega el repartidor**, el
  mismo Worker de `app.coddvisor.com`. Sin gasto nuevo para construirla; para
  abrirla a todos hace falta el plan de 5 USD al mes de Cloudflare (sección 1).
- **Lo publicado sin firma lo ve al instante quien lo escribió.** Los demás lo
  ven entre 30 minutos y 3 horas después, en tandas, para que la hora no la
  delate. Lo que solo hace la autora pide su enlace propio.
- **Quién marcó «Me sirvió» no lo lee la aplicación**, solo los totales, y las
  marcas no llevan la cuenta sino un número al azar de cada persona.
- **Pedir que borren sus datos borra a la cuenta entera de la comunidad**, con una
  sola fila y sin que nada falle.
- **La etapa 3 cabe sin cambiar estas tablas**: cada aporte nace por una sola
  función, y ahí la etapa 3 suma los avisos.

## Lo que decidió la fundadora (28 de noviembre de 2026)

Se le preguntó por el diálogo, con lo que se gana y lo que se paga en cada
opción y una recomendación. En la dirección pidió que se le analizara la mejor
opción y eligió la recomendada. En la espera de lo sin firma pidió que la
pregunta se viera al instante, y se acordó que la vea al instante quien la
escribe.

| Pregunta | Decisión | Qué descartó |
|---|---|---|
| ¿Dónde vive la comunidad? | **En `comunidad.coddvisor.com`**, con su propio cajón en el navegador. `www.coddvisor.com/comunidad/` lleva ahí sola | `www.coddvisor.com/comunidad/`, como decía [comunidad.md](comunidad.md): compartía el cajón del navegador con el sitio y su panel del equipo |
| ¿Cuándo se ve lo sin firma? | **Quien lo escribe lo ve al instante**, con el aviso «Los demás lo verán en unas horas». Los demás lo ven **entre 30 minutos y 3 horas** después, en tandas | Que todos lo vean al instante (la hora delata a quien escribió), y entre 2 y 6 horas (demasiado lento para quien pide ayuda) |
| ¿Cómo maneja la autora lo que publicó sin firma? | **Con su enlace propio**, como hoy en las guías | Con su cuenta: el programa podría probar cuenta por cuenta hasta encontrarla |
| ¿Se puede leer antes de la etapa 4? | **Sí, desde que termina la etapa 2**: cualquiera lee las preguntas de ejemplo y las de las guías, respondidas por el equipo. Escribir sigue cerrado hasta la etapa 4 | Abrir del todo con la etapa 3, sin «¿Hay un problema?» ni moderación; y esperar a la etapa 4 para que se vea algo |
| ¿Está bien el prototipo? | **Sí, tal como está** | |

Y encargó a esta sesión las etapas 2 y 3, en ese orden: la 2 se diseña pensando
en la 3 (sección 12).

## Lo que había antes

Se revisó el 28-nov-2026, después de un `git fetch`: la carpeta
`arquitectura/propuestas/` de `origin/main` y `gh pr list --state all --search
comunidad`. Las solicitudes de la comunidad son la #63, #66, #67, #68, #85
(cerrada), #86, #90, #92, #94, #98 y #100. Ninguna está abierta y **ninguna trae
trabajo de la etapa 2**. Esta propuesta parte de:

- la #92: la etapa 1 y sus secciones «Lo que no trae, a propósito» y «Para la
  etapa 2» (el id público de lo sin firma no puede ser un UUID versión 7);
- la #100: lo que la etapa 4 tiene que diseñar, para que esta etapa no lo cierre;
- la #94 y la #98: lo que el contenido inicial le pide a esta etapa;
- los trece aprendizajes de la #85, en
  [comunidad-etapa-1.md](comunidad-etapa-1.md), «Lo que se aprendió al probar un
  modelo completo»;
- el prototipo de la #85 (rama `claude/coddvisor-community-app-484cc3`), que
  quedó viejo y sirvió solo como punto de partida.

## 1. Dónde vive y dónde corre la página

**La dirección.** `comunidad.coddvisor.com`, decidido por la fundadora. El
navegador guarda lo de cada dirección en su propio cajón. Todo
`www.coddvisor.com` comparte uno: las guías, las herramientas y el panel del
equipo, que guarda ahí su sesión (`web/public/equipo/sesion.js`). Si la comunidad
viviera ahí, guardaría en ese cajón las llaves de lo publicado sin firma, y un
error en cualquier página del sitio podría leerlas. En su propia dirección, un
error del sitio no llega a la comunidad, ni uno de la comunidad al panel del
equipo.

**El problema que se resuelve.** La comunidad se arma en el servidor, para que
Google la lea (aprobado en [comunidad.md](comunidad.md)). Sus datos viven en
`coddvisor-sistema`, en São Paulo. Supabase no deja que sus funciones entreguen
páginas en su propio dominio: las convierte en texto y les cambia la política de
seguridad, salvo con su dominio propio, que cuesta 10 USD al mes
([límites de las funciones](https://supabase.com/docs/guides/functions/limits),
leído el 28-nov-2026).

| Camino | Qué es | A favor | En contra |
|---|---|---|---|
| **A. El servicio arma la página y el repartidor la entrega** (recomendado) | `comunidad.coddvisor.com` es un dominio propio del Worker que ya atiende `app.coddvisor.com`. El Worker le pasa el pedido al servicio en São Paulo, que arma la página junto a la base y la devuelve como texto. El Worker, solo para esa dirección, la entrega como página | Una sola pieza tiene la sesión, las firmas, los textos y las páginas. El Worker no consulta la base. Se conecta igual que `app.coddvisor.com` | Depende de que Supabase no cambie cómo trata el texto |
| B. Cloudflare arma la página | El servicio devuelve los datos y el Worker arma la página | No depende de cómo Supabase trata el texto | La puerta de entrada del sistema cambia con cada texto de la comunidad, y el plan gratuito le da 10 milésimas de segundo de cálculo por pedido |
| C. El dominio propio de Supabase | La función entrega páginas en un dominio de Coddvisor | Lo que Supabase recomienda | 10 USD al mes |
| D. El sitio arma la página | Las arma el sitio (`web/`), con los datos del sistema | Comparte el menú y el pie del sitio | La comunidad queda partida en dos proyectos con reglas distintas, y las pruebas del sitio no corren en GitHub |

DECIDÍ: el camino A.
DESCARTÉ: B, porque cada cambio de un texto de la comunidad volvería a publicar
el Worker que reparte todo el sistema; C, porque es gasto nuevo; D, porque la
sesión, las firmas y las reglas de la comunidad viven en el sistema.
SE ROMPE SI Supabase empieza a cambiar también las respuestas de texto, o
prohíbe pasarlas por otro dominio. Entonces se va a C (lo decide la fundadora) o
a B (las plantillas son TypeScript común y se mudan al Worker).

**Lo que cambia en el repartidor**, cada cambio con su porqué:

- **Atiende dos direcciones.** Para `app.coddvisor.com`, todo sigue igual. Para
  `comunidad.coddvisor.com`, los archivos fijos de la comunidad (sus estilos y
  el programa del navegador que guarda las llaves) salen de Cloudflare, y lo
  demás va a la función «servicio», con la región, el secreto y la IP, como
  `/api`.
- **Frena por IP también la comunidad**: el freno ancho a todo, y el corto a
  «Entrar a la comunidad», que pide la prueba de que es una persona y gasta
  cupos, como exige `despliegue.test.ts` para toda ruta de entrar.
- **Guarda 60 segundos las páginas de quien no entró**, en la memoria de
  Cloudflare. Es un cambio a «solo reparte: no guarda nada»
  ([donde-corre-el-sistema.md](donde-corre-el-sistema.md), decisión 1): sin él,
  cada lector y cada visita de Google cuesta una llamada a São Paulo. Solo las
  páginas que son iguales para todos, nunca una con la cookie de la comunidad.
  SE ROMPE SI algo que su autor retiró sigue a la vista: dura como mucho 60
  segundos más.
- **La seguridad estricta solo en su dirección**: la política de seguridad de
  la comunidad no admite programas escritos dentro de la página, y el aviso de
  «solo con cifrado» (HSTS) vale solo para `comunidad.coddvisor.com`, sin tocar
  `www`.

**El cupo del plan gratuito de Workers es uno para toda la cuenta.** Son 100 000
pedidos al día, compartidos entre la comunidad y el `/api` del sistema de
gestión, y toda página de la comunidad hace correr el Worker, aunque la tenga
guardada. Con 20 páginas por segundo en la hora más alta y un cuarto de eso en
promedio, salen unas 430 000 al día. Si una publicación circula por WhatsApp,
el `/api` dejaría de responder a los negocios por el resto del día. Por eso,
antes de abrir para leer, la fundadora decide el plan de 5 USD al mes, que trae
10 millones de pedidos al mes (sección 19: lo decidió el 29-nov-2026, y la
alerta diaria que se pedía no existe para Workers).

## 2. Cómo firma el servicio y lo que la base protege

**No hay un programa ni una llave aparte para la comunidad.** En Supabase todas
las funciones de un proyecto ven los mismos secretos, así que una función de la
comunidad con su propia llave vería igual la llave del servicio. Por eso mismo
la llave de los trabajos todavía no se crea (`herramientas/migrador/configuracion.mjs`,
`LLAVES.trabajos.porque`).

DECIDÍ: la comunidad vive en el servicio. Sus rutas y sus páginas, en
`aplicaciones/servicio/comunidad/`; lo que firma y lee de la base, en un módulo
nuevo, `modulos/comunidad/`; sus archivos fijos, en
`aplicaciones/oficina/comunidad/`. Firma con la llave del servicio y los
propósitos `comunidad_`, que la base ya separa de los de identidad.
DESCARTÉ: una función aparte con una llave de uso `comunidad`. Costaría una
ceremonia de llave, cambiar las puertas de identidad que la comunidad usa y un
despliegue más, y no aislaría nada.
SE ROMPE SI hace falta aislar de verdad la comunidad del programa de los
negocios. Entonces va a otro proyecto de Supabase o a otro proveedor, con sus
propios secretos. Se revisa antes de abrir para escribir, en la etapa 4.

**Lo que la base protege y lo que no.** Supabase le pone a toda función,
además, la dirección de la base con el rol que migra (`SUPABASE_DB_URL`). El
servicio no la usa, a propósito (`supabase/functions/servicio/index.ts`), pero
la tiene. Las puertas y sus firmas protegen de un SQL colado por el rol de la
aplicación, de un error del servicio y de quien lea las tablas que la aplicación
ve. No protegen de quien tome el control del programa del servicio: ese puede
todo. Que el servicio no escriba como «Equipo de Coddvisor» lo cuidan su código
y su revisión, no la base.

**Cómo se atiende cada pedido:**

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
de una pregunta sin firma, solo de `comunidad.caso_de`. Desde la decisión g
(sección 23) lo impide la base: lo privado de un perfil y sus conteos están en lo
reservado, que la aplicación no lee, y las dos son puertas firmadas. «Mi perfil»
lee el de la propia cuenta por otra puerta firmada con esa cuenta,
`comunidad.perfil_de_la_cuenta`.

**La sesión de la comunidad es aparte de la del panel.** Una cookie propia,
`__Host-coddvisor-comunidad`, que solo existe en `comunidad.coddvisor.com`:
`HttpOnly`, `Secure`, `Path=/`, sin dominio y con `SameSite=Lax`. El prefijo
`__Host-` impide que otra dirección de `coddvisor.com` la ponga o la pise.

DECIDÍ: `Lax`.
DESCARTÉ: `Strict`, la del panel. Casi todos llegan por un enlace de WhatsApp, y
con `Strict` la primera página la mostraría como si no hubiera entrado.
SE ROMPE SI un pedido que cambia algo se acepta sin revisar su origen. Por eso
todo pedido que cambia algo exige el `Origin` de `comunidad.coddvisor.com`.

Las páginas funcionan sin JavaScript: los formularios se mandan como formularios,
con la misma revisión del origen, y el pase se renueva en el servidor al pedir
una página, cuando está por vencer. La única excepción es lo sin firma, que
necesita el programa del navegador para inventar y guardar la llave.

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

## 3. Abrir para leer y abrir para escribir

La fundadora decidió que la comunidad se lea desde que termina esta etapa, y que
se escriba recién con la etapa 4.

- **Dos estados, guardados como dato.** `comunidad.apertura`, un catálogo que
  solo se anexa, dice por país y desde qué instante la comunidad se puede leer y
  desde cuál se puede escribir. Abrir es una fila nueva en una migración, que
  aprueba la fundadora. Nada en el código pregunta por la etapa.
- **Lo cumple la base para escribir.** Toda puerta que escribe por una persona
  falla si la comunidad no está abierta para escribir (CV322). Las cargas del
  equipo no dependen de eso.
- **Lo cumple el servicio para leer.** Sin la fila de leer, cada página dice que
  la comunidad abre pronto y le pide a Google que no la guarde.
- **Qué se lee al terminar la etapa 2**: las 94 preguntas de ejemplo, con la
  respuesta del equipo y «Sale de». Las preguntas de las guías se suman cuando se
  encienda su copia (abajo, «Antes de encender la copia de las guías»): la
  fundadora decidió el 29-nov-2026 abrir solo con los ejemplos («Sí, solo
  ejemplos»), y la copia queda sin configurar hasta que exista la empresa. No se ve «Entrar» ni nada
  para escribir. Cada página invita a preguntar en las guías, con «Haga su
  pregunta», que sigue funcionando como hoy hasta la etapa 4.
- **Lo que lee Google**: cada página va armada en el HTML, con su título, su
  descripción y su dirección única en `comunidad.coddvisor.com`, y una lista de
  páginas para los buscadores.

**Lo que tiene que estar antes de abrir para leer.** Sale de lo pedido por la
fundadora y de «Antes de abrir: lo mínimo» en
[comunidad-normas.md](comunidad-normas.md), revisado contra
[comunidad-riesgos-legales.md](comunidad-riesgos-legales.md):

1. La fundadora aprueba las respuestas de ejemplo (hecho: la #164, el 29-nov-2026,
   con SUNAT y planilla revisadas y «Revísela con su contador», sin esperar a un
   contador).
2. *(Pasó a «Antes de encender la copia de las guías», abajo.)*
3. *(Pasó a «Antes de encender la copia de las guías», abajo.)*
4. **El aviso de privacidad del sitio** dice que las preguntas de las guías se
   muestran también en la comunidad, y dónde.
5. **Una corrección del sitio, con su propia solicitud**: que sus funciones
   públicas devuelvan solo lo que muestra la página. Es aparte de la comunidad.
   La copia no corre antes de esa corrección.
6. **Un camino para quien aparece en una pregunta y quiere que se quite**,
   mientras no exista «¿Hay un problema?» (etapa 4): el correo del equipo y el
   libro de reclamaciones del sitio, que ya existe desde la #103 (Ley 29571,
   arts. 150 y 151), enlazados al pie de cada página. Si el abogado pide algo más
   para abrir solo para leer, se suma.
7. **El plan de Workers** (sección 1) y la dirección `comunidad.coddvisor.com`
   conectada (sección 18).

**Antes de encender la copia de las guías.** Abrir para leer con solo los
ejemplos no copia nada de nadie: las preguntas de ejemplo son textos del equipo.
La copia trae a la base del sistema las firmas de las preguntas de las guías, y
eso pide antes (decisión de la fundadora del 29-nov-2026):

- **Las copias de respaldo semanales** (reglamento de datos, art. 51.1). Aplican
  desde que la base guarda datos personales, y la comunidad guardará las firmas
  de las preguntas de las guías. Era el punto 2.
- **El banco de datos inscrito y el envío a Brasil comunicado** (arts. 42.1 y
  21.2). Las firmas de las guías pasan de la base del sitio a la del sistema: es
  un banco de datos nuevo o uno que cambia. Los pasos y el texto de cada campo
  están en [banco-de-datos-personales.md](banco-de-datos-personales.md): el
  envío a Brasil va dentro del mismo formulario. Era el punto 3.
- Las correcciones de la copia en `main` (la #163 y las que la siguen) y sus dos
  variables (`sistema/herramientas/desplegar/LEEME.md`).

Las normas y los términos no se aceptan para leer: se aceptan al entrar, en la
etapa 4.

## 4. Los estados que nunca deben existir

Antes de las tablas, lo que la base tiene que hacer imposible. Cada uno con cómo
lo impide.

| Nunca debe existir | Cómo lo impide la base |
|---|---|
| Una respuesta sin hilo, o cuyo padre está en otro hilo o en otro país | Clave foránea compuesta del padre: su id, su hilo, su país y su nivel |
| Una respuesta a más de dos niveles | El nivel va de 0 a 2, y el del padre tiene que ser uno menos |
| Una publicación sin espacio, o una respuesta con espacio | Una regla de la tabla: el espacio va si y solo si el nivel es 0 |
| Un espacio de otro país que el de la publicación | Clave foránea por país y espacio |
| Un segundo espacio que no es de un rubro, o que acompaña a algo que no es un tema | Claves foráneas que llevan el tipo del espacio, y una regla de la tabla |
| Algo firmado sin perfil, o algo sin firma, del equipo o de una guía con perfil | Una regla de la tabla según la autoría |
| Una respuesta «sin firma», o una publicación de «Quien preguntó» | Una regla de la tabla: sin firma solo en el nivel 0, y «Quien preguntó» solo en respuestas |
| Lo sin firma fuera de un tema, o con un segundo espacio | Una regla de lo reservado y de la tabla: lo sin firma va solo en un tema. Un espacio de rubro o de región diría lo que el caso achicado esconde |
| «Quien preguntó» en un hilo que no se publicó sin firma | La puerta lo crea solo con la llave de la publicación de ese hilo, y la tabla lo impide: cada respuesta guarda la autoría de su hilo, con clave foránea compuesta |
| Algo publicado sin firma a la vista de los demás antes de su tanda | No existe en las tablas que lee la aplicación hasta que sale: espera en lo reservado |
| Una dirección de lo sin firma que dice cuándo se escribió | Su id público es al azar (versión 4), sorteado en su tanda, y su fila pública nace con la hora de la tanda. Su fila reservada también tiene un id al azar, y la tabla lo comprueba |
| Lo reservado que deja rastro en lo que lee la aplicación | Lo reservado no apunta con clave foránea a ninguna tabla que lee la aplicación, y ninguna puerta sin firma traba una fila pública al escribir. Postgres anota quién trabó cada fila, y una prueba compara esa anotación con cada puerta |
| Un caso que se afina, o que cambia, después de salir | El escalón es fijo, dato del país, y un disparador impide cambiar el caso después de salir |
| Algo sin firma o una marca en la misma transacción que algo firmado | Esas puertas, y la tanda, fallan si la transacción ya escribió algo, y la dejan marcada: lo firmado falla en una transacción marcada |
| El texto de lo retirado a la vista de la aplicación | Sale de lo publicado: pasa a una tabla reservada, que solo se anexa |
| Una respuesta elegida de otro hilo, que no es del primer nivel, o en algo que no es una pregunta | Clave foránea compuesta: la respuesta, su hilo y su nivel; y la pregunta con su tipo |
| La respuesta elegida es de quien preguntó, o está fuera de circulación | La puerta lo revisa con la pregunta trabada, y retirar la respuesta quita la elección en la misma transacción |
| Una respuesta, una marca o una elección sobre algo retirado | Una sola función saca de circulación, y toda puerta revisa la circulación con la raíz del hilo trabada |
| Dos «Me sirvió» de la misma persona sobre lo mismo | Índice único por persona y aporte |
| Un «Me sirvió» de la autora sobre lo que firmó | La puerta compara la cuenta del perfil con la de quien marca |
| Una marca que se pueda unir con la cuenta de quien pidió borrar sus datos | Las marcas llevan un número al azar de la persona, nunca su cuenta. Al olvidarla se suelta el único lazo entre ese número y la cuenta |
| Un total que no coincide con sus marcas | Los totales se mueven en la misma transacción que la marca, y una función los rehace desde las marcas |
| Una pregunta de una guía copiada dos veces | Índice único por origen y su id en el sitio |
| Algo firmado «Equipo de Coddvisor» que escribió una persona | Las puertas de las personas solo crean lo de un perfil o lo sin firma |
| Una persona que escribe cuando la comunidad está cerrada para escribir | Toda puerta que escribe por una persona revisa `comunidad.apertura` |
| El lazo de lo sin firma que se usa después de que la persona pidió borrar sus datos | La fila de la persona queda olvidada (N7), y toda puerta que usa el lazo la revisa |
| Una puerta que responde distinto según la cuenta sea o no la autora de algo sin firma | Lo que solo hace la autora pide su llave; sin llave, la autora es una persona más |

## 5. Las tablas

Todas en el esquema `comunidad`, con comentarios en cada columna, los datos de
una persona marcados `[personal]` y sin resúmenes (BD-17), y los sellos de la
base.

| Tabla | Clase | Qué guarda |
|---|---|---|
| `comunidad.aporte` | `comun` | Toda publicación y toda respuesta: un árbol por hilo |
| `comunidad.respuesta_elegida` | `comun` | La respuesta que resolvió cada pregunta |
| `comunidad.hilo` | `comun` | La proyección de las listas: una fila por hilo y por espacio donde se ve |
| `comunidad.conteo_de_aporte` | `comun` | A cuántas personas les sirvió cada publicación y cada respuesta |
| `comunidad.participante` | `control` | Una fila por cuenta que participa: el número al azar de sus marcas y si pidió que la olviden. Toda puerta que escribe por esa cuenta la traba primero |
| `comunidad.sin_firma` | `control` | Lo reservado de lo sin firma: quién lo escribió, la huella de su llave, su caso y lo que espera su tanda |
| `comunidad.marca` | `control` | Qué marcó «Me sirvió» cada número al azar |
| `comunidad.marca_en_hilo` | `control` | Cuántas marcas tiene cada número en cada hilo, para contar personas y no marcas |
| `comunidad.apertura` | `catalogo` | Desde cuándo se puede leer y desde cuándo escribir, por país. Solo se anexa |
| `comunidad.guia` | `catalogo` | Cada guía del sitio: su dirección, su título y el espacio de su tema |

Cuatro tablas de clase `control` entran a `tablasDeControl` y cuatro de clase
`comun` a `tablasComunes`, cada una con su porqué. Las dos listas las aprueba la
fundadora (BD-16).

### `comunidad.aporte`

Un solo concepto para publicaciones y respuestas, porque comparten lo que
importa: quién escribió, el texto, si salió de circulación, las marcas.

| Columna | Qué guarda |
|---|---|
| `id` | El identificador. Firmado: UUID versión 7 del servicio. Sin firma: versión 4, al azar, sorteado al salir |
| `tipo_codigo` | `pregunta`, `corto` (algo corto) o `respuesta` |
| `nivel`, `raiz_id`, `padre_id` | 0 es la publicación, 1 una respuesta y 2 la respuesta a una respuesta. La raíz es el hilo |
| `pais_codigo`, `espacio_codigo`, `segundo_espacio_codigo` | El espacio, y el de su rubro si lo tiene. Solo en el nivel 0 |
| `autoria_codigo` | `perfil`, `sin_firma`, `quien_pregunto`, `equipo` o `guia` |
| `perfil_id` | El perfil, solo si es `perfil` |
| `firma_de_guia_*` | `[personal]` La firma tal como la muestra la página del sitio, solo si es `guia` |
| `tambien_en_la_guia` | Cuántos tocaron «A mí también me pasa» en la guía. Nunca suma a «Me sirvió» |
| `texto` | `[personal]` Lo que escribió: texto simple, sin enlaces |
| `busqueda` | `[personal]` Lo que usa la búsqueda, calculado del texto por la base (columna `STORED`) |
| `origen_codigo`, `origen_clave` | De dónde vino: `comunidad`, `guia` (con el id de la pregunta del sitio) o `contenido_inicial` (con su código, como `planilla-01`) |
| `guia_codigo`, `fecha_guia_verificada` | La guía y la fecha en que se verificó, en lo que escribe el equipo |
| `publicado_en` | Cuándo se vio por primera vez. En lo sin firma, la hora de su tanda |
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
- Como toda tabla común, cada una tiene su `id`. El de `hilo` sale de su hilo y
  su espacio (versión 8, como el conteo de la etapa 1); el de las otras dos es el
  del aporte o de la pregunta.

### Lo reservado

- **`comunidad.participante`**: una fila por cuenta. Guarda un número al azar,
  que es lo único con que se firman sus marcas, cuántas veces pidió que la
  olviden y el día de la última, para la espera de quien vuelve (la hora queda
  en los sellos de la fila, como en toda fila reservada).
  Olvidar a una persona es cambiar esta fila y nada más: el número se
  suelta de la cuenta y el lazo de lo sin firma queda bloqueado. Así olvidar
  escribe siempre lo mismo, tenga la persona muchas cosas o ninguna, y nadie
  puede contar cuántas tenía.
- **`comunidad.sin_firma`**: una fila por cada cosa sin firma, una publicación o
  una respuesta de «Quien preguntó». Guarda la cuenta, la huella de la llave (solo
  en la publicación; sus respuestas apuntan a ella), el caso y el escalón con que
  salió, el texto mientras espera, su tanda, el id público cuando sale, si no
  salió, y si la autora lo retiró después de salir. No apunta con clave foránea a
  ninguna tabla que lea la aplicación: lo que necesita lo comprueba la puerta.
- **`comunidad.texto_retirado`**: el texto de lo que salió de circulación, con su
  instante. Solo se anexa. Así lo retirado deja de estar en lo que lee la
  aplicación, y queda guardado por si una autoridad lo pide; cuánto se guarda lo
  decide el abogado (pregunta P3 de las normas).
- **`comunidad.marca`** y **`comunidad.marca_en_hilo`**: el número al azar de la
  persona, el aporte o el hilo, y si sigue marcada. Desmarcar no borra.

## 6. Las puertas

Cada una exige la firma del servicio con su propósito (`comunidad_` y un nombre
de hasta 30 letras), sobre todos los datos que recibe. Ninguna abre un negocio.
Las que escriben por una persona traban primero su fila de participante y piden
la cuenta activa, un perfil vivo y la comunidad abierta para escribir, salvo las
de retirar, que no fallan para quien tiene el derecho. Las de lo sin firma,
«Me sirvió» y la tanda van además solas en su transacción: unidas a algo
firmado, Postgres anotaría las dos cosas con el mismo número.

| Puerta | Qué hace | Propósito firmado |
|---|---|---|
| `publicar` | Una pregunta o algo corto, firmado con el perfil | `comunidad_publicar` |
| `publicar_sin_firma` | Lo mismo, sin firma y solo en un tema: queda esperando su tanda en lo reservado | `comunidad_publicar_sin_firma` |
| `responder` | Una respuesta firmada, en un hilo en circulación | `comunidad_responder` |
| `responder_como_quien_pregunto` | Quien preguntó sin firma responde en su hilo, con su llave. Espera su tanda | `comunidad_responder_quien_pregunto` |
| `marcar` | Marca o desmarca «Me sirvió». Se puede repetir: marcar lo marcado no hace nada | `comunidad_marcar` |
| `elegir` | Quien preguntó con su perfil elige, cambia o quita la respuesta que resolvió | `comunidad_elegir` |
| `elegir_sin_firma` | Lo mismo, con la llave de la pregunta sin firma | `comunidad_elegir_sin_firma` |
| `retirar` | El autor retira lo que firmó | `comunidad_retirar` |
| `retirar_sin_firma` | La autora retira lo sin firma con su llave sola, aunque haya pedido que la olviden, con la dirección de la página: si espera, no sale; si salió, ella lo ve retirado al instante y los demás desde la tanda siguiente | `comunidad_retirar_sin_firma` |
| `mis_sin_firma` | Con las llaves que guarda el navegador, dice qué es de esta cuenta y cómo está, con el texto de lo que espera: así la autora lo ve al instante | `comunidad_mis_sin_firma` |
| `sacar_la_tanda` | Hace una sola cosa de la tanda por llamada, en una transacción propia: un retiro que ya toca o lo primero que espera salir | `comunidad_sacar_la_tanda` |
| `caso_de` | El caso de lo sin firma, con su escalón fijo: lee lo reservado y devuelve solo lo que se puede mostrar | `comunidad_caso_de` |
| `recibir_de_guia` | Copia una pregunta publicada de una guía, con su respuesta del equipo. Se puede repetir | `comunidad_recibir_de_guia` |
| `olvidar_perfil` | Cambia: olvida a la cuenta entera, con todos sus perfiles (sección 7) | `comunidad_olvidar_perfil`, igual que en la etapa 1 |

Y dos que no llevan firma, porque solo las ejecuta quien migra, como
`comunidad.reconstruir_conteo`: `comunidad.cargar_del_equipo` (las preguntas de
ejemplo, sección 10) y `comunidad.reconstruir_hilos`.

**Lo que sale de circulación, en un solo lugar** (aprendizaje 10). Una función,
`comunidad.sacar_de_circulacion`, es la única que saca un aporte: marca el
aporte, apaga sus filas en las listas y quita la elección si era la respuesta
elegida. Hoy la usa el retiro; la etapa 4 la usará para ocultar y para lo
retirado por orden legal. Toda puerta que responde, marca o elige revisa la
circulación con la raíz del hilo trabada, y sacar de circulación traba esa misma
fila. El texto pasa a `comunidad.texto_retirado`, y el aporte queda sin texto y
fuera de la búsqueda.

## 7. «Publicar sin firma», en detalle

**La autora la ve al instante; los demás, en su tanda** (decisión de la
fundadora). Al publicar, lo sin firma entra a `comunidad.sin_firma`, que la
aplicación no puede leer. La autora lo ve enseguida en su celular, con el aviso
«Los demás lo verán en unas horas»: su navegador tiene la llave, y
`mis_sin_firma` le devuelve su texto. Los demás lo ven en su tanda.

**Las tandas.** Cada lo sin firma recibe una hora de salida: la espera de un
ajuste (30 minutos) más un tramo al azar de otro ajuste (hasta 2 horas),
llevada a la tanda siguiente, que sale cada 30 minutos a una hora fija. Así sale
entre 30 minutos y 3 horas después, junto con lo de otros. Su `publicado_en` es
la hora de la tanda, no la del momento en que alguien la sacó.

**Cómo sale una tanda.** El servicio llama a `comunidad.sacar_la_tanda` antes de
mostrar una página, como mucho una vez por tanda, cada vez en una transacción
propia, separada del pedido de la persona, hasta que no quede nada. Cada llamada
hace una sola cosa: un retiro que ya toca, o lo primero que espera salir. Así
traba como mucho un hilo a la vez y no se cruza con las puertas: la revisión
probó que, sacando todo de una vez, dos tandas, o una tanda y una puerta, podían
trabarse entre sí. La puerta revisa en ese momento que el hilo y el padre sigan
en circulación; si no, lo que esperaba no sale. Crea la fila pública con un id al
azar y vacía el texto reservado. Con el país cerrado para escribir, lo que espera
no sale hasta que vuelva a abrir. Dos llamadas a la vez no sacan lo mismo: cada
una salta lo que la otra tiene trabado. Cuando exista el primer programa de
fondo, la tanda la puede sacar él a la hora exacta.

**El enlace propio** (decisión de la fundadora). Al publicar sin firma, el
navegador inventa una llave al azar, se la queda y manda solo su huella. Muestra
un enlace para guardar o mandarse por WhatsApp, como ya hace el sitio con «Haga
su pregunta», y avisa: «Quien vea este enlace sabrá que la pregunta es suya».
Con ese enlace la autora elige la respuesta, responde como «Quien preguntó» y
retira su texto. Ni el servicio ve la llave hasta que ella la usa.

- Para elegir y para responder, la llave tiene que venir con la misma cuenta, y
  la persona no tiene que haber pedido que la olviden. Así alguien que vio el
  enlace no puede responder como ella.
- Para retirar basta la llave, siempre: retirar su texto es su derecho, también
  después de pedir que la olviden. Lo que ya salió, ella lo ve retirado al
  instante, y los demás desde la tanda siguiente: retirarlo al momento uniría el
  retiro con lo que ella hace justo después, como pedir que la olviden (sección
  21, decisión b).

**La regla que cierra el hueco de la #85** (aprendizaje 1). Ninguna puerta
responde distinto según la cuenta sea o no la autora de algo sin firma, salvo que
traiga la llave. Sin llave no hay pregunta que hacerle a la base, así que
probar cuenta por cuenta no sirve. Tres consecuencias:

- La autora puede marcar «Me sirvió» en lo suyo sin firma, y cuenta. Si la puerta
  lo rechazara, o no lo contara, el total la delataría.
- En «Sin responder», lo que cuenta como respuesta de otros se decide por la
  autoría de cada respuesta, nunca por la cuenta reservada: la autora que responde
  con su firma en su propio hilo cuenta como otra persona.
- Cuando lleguen los topes por día (etapa 4), el de lo sin firma se aplica al
  salir en la tanda, no al escribir. Si se aplicara al escribir, el servicio
  podría preguntar cuánto le queda a cada cuenta y restar lo firmado.

**Sin rastro en lo que lee la aplicación** (aprendizaje 2, ampliado por la
revisión). Postgres anota en cada fila qué transacción la escribió y cuál la
trabó por última vez, y la aplicación puede leer esas anotaciones en toda tabla
común y en todo catálogo. Una clave foránea traba la fila a la que apunta. Por
eso lo reservado no apunta a ninguna tabla que lea la aplicación, ninguna puerta
sin firma traba una fila pública al escribir, el perfil se lee sin trabarlo, y la
circulación de lo que espera se revisa al salir. Una prueba corre cada puerta sin
firma y comprueba que ninguna fila legible quedó anotada con su transacción.

**Solo en un tema, y el caso a pedido.** Lo sin firma va solo en un espacio de
tema, sin segundo espacio: un espacio de rubro o de región diría lo que el caso
achicado esconde. El caso (rubro, región y tamaño) es opcional y nace vacío; si la
autora lo llena, la pantalla le avisa que igual a su perfil es más fácil
reconocerla. Se muestra con un escalón fijo, dato del país
(`sin_firma_orden_del_caso`, que nace en 3: el rubro amplio y la región), solo si
al salir lo compartían al menos diez perfiles, y mientras siga alcanzando. Si al
salir no alcanzaba, no se muestra nunca, aunque después alcance: si no, alguien
que cree perfiles falsos hasta juntar diez podría ver cuál es. Con «el escalón
más fino que alcance», que decía antes esta propuesta, lo que no se muestra deja
adivinar el resto: si dice «comercio en Arequipa» y no «bodega en Arequipa», no
es una de las bodegas, que son diez o más (sección 21, decisión a). El caso no
cambia después de salir.

DECIDÍ: el caso solo en lo sin firma.
DESCARTÉ: el caso en toda pregunta, como decía la propuesta de las etapas. Lo
firmado ya muestra la descripción de su autora, calculada al leer.
SE ROMPE SI una persona con dos negocios quiere preguntar por el que no está en
su perfil. Lo cuenta en el texto, o pregunta sin firma.

**Si pide borrar sus datos** (decisión N7). Se olvida la cuenta entera, no un
perfil: `olvidar_perfil` olvida todos los perfiles de esa cuenta y cambia su fila
de participante. Lo que todavía espera no sale, y su texto se vacía la primera
vez que corre la tanda, aunque el país esté cerrado. El lazo de lo que salió
queda bloqueado: nadie lo usa, solo sale ante
la orden de un juez. Sus marcas siguen contando, sin nada que las una a ella.
Borrar el lazo cuando vence el plazo legal llega con el primer programa de fondo
y el plazo que fije el abogado. Antes de olvidar, la pantalla ofrece retirar todo
lo que publicó. Para volver a la comunidad espera los días de un ajuste
(`dias_para_volver_despues_de_olvidar`, que nace en 30): sin la espera, una
cuenta sumaría «Me sirvió» sin límite, olvidándose y volviendo (sección 21,
decisión d). Olvidar suelta a la persona de lo que ven la aplicación y los
lectores; quien lea lo reservado o una copia de respaldo todavía podría unirla
por las horas, y eso es parte del lazo bloqueado de N7, con su plazo, que
confirma el abogado (decisión c).

**Lo que no cubre**, a la vista:

- **Quien vigile la base en vivo con el rol del servicio** ve, en las vistas
  internas de Postgres, el momento en que se escribe algo sin firma y cada vez que
  se usa una llave. La espera protege del lector y de quien lee las tablas, no de
  quien ya controla el servicio. Quitarle esas vistas a la aplicación no se puede
  en Supabase, donde quien migra no es superusuario.
- **Quien recién llega y pregunta enseguida** es más fácil de adivinar en una
  comunidad chica. Por eso las direcciones públicas nunca llevan el id del
  perfil, que dice cuándo se creó.
- Si pierde el enlace (cambia de celular sin guardarlo), no puede elegir
  respuesta ni retirar por su cuenta hasta la etapa 3, que manda un enlace nuevo
  a su correo (sección 12).
- La hora de las marcas, las elecciones y los retiros firmados se ve en sus
  totales y sus filas, que se mueven al momento. Es una señal chica y se acepta;
  moverlos en tandas se revisa en la etapa 4 (decisión e).
- Los perfiles falsos antes de publicar: cuestan cuentas de Google, la prueba de
  que es una persona y los cupos.
- La forma de escribir también delata, como dice la etapa 1.

## 8. «Me sirvió», la respuesta elegida y las vistas

**«Me sirvió».** Marca una persona con perfil vivo, en cualquier publicación o
respuesta en circulación, menos en lo que ella misma firmó. Se muestra el total
(«A 12 dueños les sirvió»), nunca quiénes. La puerta recibe el estado que se
quiere («marcada» o no), así un doble toque no cambia nada.

**El puntaje de «Lo que más sirvió».** Cuenta personas, no marcas: quien marca
tres respuestas del mismo hilo suma una persona. Lo nuevo pesa más con una regla
que no se recalcula sola: cada tantos días de antigüedad (un ajuste, que nace en
3), un hilo necesita diez veces más personas para quedar igual de arriba. Así el
puntaje cambia solo cuando alguien marca, y se guarda con su índice. Es un número
entero: la base no usa decimales sueltos (BD-07). Cambiar el ajuste va en una
migración que corre `comunidad.reconstruir_hilos()`, para no mezclar escalas.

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

«Lo que más sirvió» se sigue por su puntaje: si alguien marca entre una página y
la siguiente, una publicación puede subir a la que la persona ya vio y no salir
en ninguna de las dos. Se acepta (decisión j): con pocas marcas pesa poco, y
«Lo nuevo» no salta nada.

## 9. La búsqueda en español

- **Sin tildes**: «credito» encuentra «crédito». La base guarda, junto a cada
  publicación, sus palabras sin tildes y llevadas a su raíz en español: «venta»
  encuentra «ventas». La raíz no une palabras distintas: «vender» no encuentra
  «ventas», y «vendí» no encuentra «vender». La eñe se queda: «año» no es «ano».
  Se probó en la base en memoria.
- **Con la búsqueda de Postgres**, sin extensiones. La extensión que quita tildes
  obligaría a cambiar el verificador y la base de las pruebas; una función propia
  hace lo mismo.
- **Solo publicaciones en circulación**: nada que espera y nada retirado.
- **Ordenada por cuánto se parece**, de a 20, con cursor. Ordenar cuesta lo que
  suman todas las coincidencias, aunque se muestren 20: con los números de la
  sección 14 alcanza, y se mide con el primer millón de publicaciones. La
  consulta de búsqueda se arma una sola vez, no en cada fila (revisión de la
  segunda solicitud: cinco veces menos). La segunda solicitud trae la primera
  página; el «Ver más» queda anotado en «Lo que todavía no existe».

## 10. Lo que carga el equipo

**Las preguntas de ejemplo** (las 87 que tiene hoy
[comunidad-contenido-inicial.md](comunidad-contenido-inicial.md)) entran con una
migración que se arma desde el documento aprobado y se revisa en su propia
solicitud. La migración llama a `comunidad.cargar_del_equipo`, que solo puede
ejecutar quien migra, como `comunidad.reconstruir_conteo`, y que recibe todo como
parámetros, nunca armado en el texto. Cada pregunta guarda su código, su guía y la
fecha de la guía; la respuesta del equipo no queda elegida. Se puede repetir: el
código es la clave única.

**La copia de las preguntas de las guías corre sola**, porque la comunidad se lee
desde el fin de la etapa 2 y el equipo sigue respondiendo en las guías:

- El servicio la corre como mucho una vez por hora, cada pregunta en su
  transacción. La despierta el reloj del repartidor, no una página: el servicio
  no deja trabajos corriendo después de responder (regla PR-01), y así copia
  aunque nadie visite la comunidad. Cuándo corrió la última la guarda la base,
  para que corra una sola entre todas las copias del servicio. (Cambio del
  29-nov-2026, decisiones de la fundadora: «En la base» y «Reloj del Worker».)
- Lee del sitio por una función nueva del sitio, pública y paginada, que devuelve
  todas las preguntas publicadas con su id, y solo lo que la página muestra. La
  función de hoy devuelve como mucho 20 por guía.
- Escribe por `comunidad.recibir_de_guia`. Cada pregunta queda en el espacio del
  tema de su guía (`comunidad.guia`), con la firma como la muestra la página, la
  respuesta del equipo elegida y su «A mí también me pasa» aparte.
- Se puede repetir: el id del sitio es la clave única.
- Si el sitio no responde, la copia espera a la hora siguiente y la comunidad
  muestra lo que ya tenía. No se pierde nada.

Tres cambios a lo que decía la propuesta de las etapas, cada uno con su porqué:

- DECIDÍ que la copia la corra el servicio, con su firma. DESCARTÉ la llave de los
  trabajos (ese programa no existe, y su llave no se puede crear mientras los
  secretos de Supabase sean de todo el proyecto) y un flujo de GitHub a mano (la
  fundadora tendría que aprobar cada copia). SE ROMPE SI el servicio copia algo
  que no vino del sitio: lo cuidan su código y su revisión, no la base (sección
  2).
- DECIDÍ no copiar la huella del enlace de quien preguntó. Reclamar su pregunta
  sirve con los avisos, así que va con la etapa 3, y entonces la comunidad le
  pregunta al sitio por ese enlace en el momento. DESCARTÉ copiar la huella:
  haría falta una llave del sitio con más permisos que la pública. SE ROMPE SI el
  sitio no responde cuando alguien reclama: la pantalla dice que lo intente más
  tarde, y no se pierde nada.
- El formulario «Haga su pregunta» sigue escribiendo en el sitio hasta la etapa
  4. Que escriba en la comunidad «con la firma del servicio del sitio», como
  decidió la fundadora el 26-nov, se diseña con la etapa 4.

## 11. Las pantallas

Las del prototipo aprobado. Las arma el servicio en el servidor, con las reglas
de [04-experiencia.md](../bases/04-experiencia.md):

- **Los textos salen del catálogo de textos**, con su clave: un archivo
  TypeScript que se arma desde `diseno/textos/es-PE.json`, con una prueba de que
  dicen lo mismo. El servicio no puede leer el JSON directo (FR-07).
- **Los estilos y el programa del navegador** que guarda las llaves viven en
  `aplicaciones/oficina/comunidad/`, como archivos fijos. Así los revisan
  `tsconfig.navegador.json` y las pruebas de las páginas, como a los de entrar.
- **Las pruebas de las pantallas** arman cada página con datos de muestra y
  revisan lo mismo que las de la oficina: todo texto del catálogo, un solo botón
  ámbar, objetivos de 48 píxeles, sin el punto medio, frases cortas, y que todo
  texto de una persona salga escapado.

Es un cambio de frontera en [05-modulos.md](../bases/05-modulos.md), que dice
que el servicio solo entrega datos y que las pantallas son archivos fijos: las
de la comunidad las arma el servicio, porque Google tiene que leerlas.

Para verlas antes de abrir, `npm run probar:comunidad` arranca la comunidad en la
computadora, sin cuentas reales, como ya hace `probar:entrar`.

## 12. Lo que la etapa 3 necesita de esta

La etapa 3 trae seguir a una persona, un espacio o una pregunta, «Lo que sigo» y
los avisos, dentro de la comunidad y por correo. Llega con su propia propuesta y
sus migraciones van después de estas. Lo que necesita de esta etapa ya queda en
su diseño:

- **De dónde sale cada aviso.** Todo aporte nace por una sola función,
  `comunidad.al_nacer_un_aporte`, que llaman todos los caminos: responder, la
  tanda, la copia de las guías y la carga del equipo. Toda elección pasa por
  `comunidad.poner_eleccion`. La etapa 3 suma los avisos ahí, cambiando esas dos
  funciones, así toda respuesta genera los mismos avisos, la escriba quien la
  escriba (aprendizaje 3).
- **A quién se le avisa, sin delatar.** Los avisos y lo que cada persona sigue se
  guardan con su fila de participante, en tablas que la aplicación no lee.
  Nunca se guarda por cuenta un aviso de algo sin firma: la fila reservada lleva
  cuántas novedades hay, y la autora las ve con su llave.
- **El correo, solo si lo pide**, y se apaga con un botón ([comunidad.md](comunidad.md)).
  Solo cuenta lo que pasó en la comunidad: nada del sistema de Coddvisor, porque
  promoverlo lo volvería publicidad y pediría otro consentimiento (Ley 29571,
  art. 58, y Ley 28493). De lo sin firma dice solo que hay novedades, una vez al
  día, sin decir cuál pregunta.
- **Recuperar el enlace de lo sin firma** por correo: el correo llega siempre que
  se pide, tenga o no publicaciones sin firma, así el pedido no dice nada.
- **El servicio de correo** con dominio de Coddvisor todavía no existe: el correo
  incluido de Supabase solo entrega al equipo del proyecto. La propuesta de la
  etapa 3 le trae a la fundadora qué servicio usar, con cuántos correos al mes y
  lo que cuesta. No se contrata nada.

## 13. Los números con que nace

Son filas de `comunidad.ajuste`, por país y con el instante desde el que rigen:
se cambian con una fila nueva, sin tocar el programa. Si falta uno, la acción que
lo necesita no se hace (aprendizaje 12).

| Ajuste | Nace en | Qué es |
|---|---|---|
| `sin_firma_espera_minutos` | 30 | Lo mínimo que espera lo sin firma antes de que lo vean los demás |
| `sin_firma_tramo_minutos` | 120 | El tramo al azar que se le suma |
| `sin_firma_tanda_minutos` | 30 | Cada cuánto sale una tanda. Con los tres, sale entre 30 minutos y 3 horas después |
| `sin_firma_orden_del_caso` | 3 | El escalón fijo con que se muestra el caso de lo sin firma: el rubro amplio y la región |
| `dias_para_volver_despues_de_olvidar` | 30 | Los días que espera para volver quien pidió que la olviden |
| `dias_por_decena_de_puntaje` | 3 | Cada cuántos días de antigüedad un hilo necesita diez veces más personas |
| `largo_maximo_pregunta` | 1000 | Letras de una pregunta. Las del sitio tienen hasta 600 |
| `largo_maximo_corto` | 500 | Letras de algo corto, como dice [comunidad.md](comunidad.md) |
| `largo_maximo_respuesta` | 3000 | Letras de una respuesta. Las del equipo en el sitio tienen hasta 3000 |
| `largo_minimo` | 10 | Letras de lo más corto que se publica o se responde |

Y límites técnicos con nombre, en el código del módulo: 20 por página en las
listas, los hilos y la búsqueda, y 50 llaves por llamada a `mis_sin_firma`.

## 14. Para crecer

Números estimados a tres años, para elegir los índices y no adivinar:

- **Cuántas filas**: unos 20 000 perfiles, 200 000 publicaciones, un millón de
  respuestas y tres millones de marcas. Cabe holgado en una base Large.
- **Cuántas escrituras**: en la hora más alta, unas cinco por segundo. Una marca
  toca a lo más seis filas.
- **Cuántas lecturas**: unas veinte páginas por segundo en la hora más alta. Cada
  una es una lista por índice con tope de 20, más la descripción de hasta 100
  perfiles. Son unas 430 000 al día: el plan gratuito de Workers no alcanza
  (sección 1).
- **Nada sin límite**: listas, hilos y búsqueda van por cursor, con tope.
- **Un segundo país**: sus espacios, sus guías, su apertura y sus ajustes son
  filas. Ningún «si el país es Perú».
- **Nada fijo en el código**: las esperas, los largos, los días del puntaje y la
  apertura son datos; el tamaño de las páginas es un límite técnico con nombre.

## 15. Lo que se prueba con dos conexiones a la vez

PGlite tiene una sola conexión (aprendizaje 13). Estas pruebas corren en el
ensayo que GitHub ya hace en cada solicitud con un Postgres como el de Supabase
(`ensayo-en-supabase.yml`), y antes en un Postgres 17 de esta computadora:

- Dos personas marcan lo mismo a la vez: suman dos.
- La misma persona marca dos respuestas del mismo hilo a la vez: el hilo suma una
  persona.
- Un doble toque en «Me sirvió»: queda una marca.
- Dos llamadas sacan la misma tanda a la vez: cada cosa sale una vez, sin
  esperarse; y si las dos son del mismo hilo, la segunda espera a la primera.
- La tanda saca algo mientras alguien marca en el mismo hilo, en los dos órdenes.
- La tanda retira lo sin firma mientras alguien marca, en los dos órdenes, y la
  autora retira su respuesta mientras sale, o antes.
- La persona pide que la olviden mientras sale lo suyo sin firma.
- El autor retira mientras alguien responde, marca o elige: nunca queda algo
  retirado con una respuesta nueva, una marca nueva o elegido.
- Se retira la raíz mientras alguien responde a una respuesta del hilo.
- La persona pide que la olviden mientras marca o publica sin firma: nada queda
  unido a su cuenta.
- Y las tres que dejó la etapa 1: dos perfiles de la misma cuenta, dos cambios
  del mismo perfil y dos puertas sobre la misma combinación.

## 16. Lo que no trae, a propósito

| Qué | Por qué espera | Etapa |
|---|---|---|
| Corregir lo que uno escribió | Guardar la versión anterior protege a quien es nombrado y guarda el dato que la autora quiso quitar. Lo decide el abogado. Mientras, se retira y se vuelve a publicar | 4 |
| Enlaces e imágenes en lo que se publica | Llegan con los niveles de confianza. Hoy se rechazan | 4 |
| Topes por día y frenos de cuentas nuevas | Dependen de los niveles. Los de lo sin firma se aplicarán en la tanda | 4 |
| El aviso de datos personales y el freno de calificativos | Es la etapa de la convivencia | 4 |
| La confirmación que se guarda cuando alguien cuenta su plata (N4) | Es de la etapa 4. En lo sin firma vivirá en lo reservado, para no unir a la persona con su texto | 4 |
| La revisión de lo sin firma por un guardián | Los guardianes nacen en la etapa 4. Hoy sale solo, en su tanda | 4 |
| Reclamar su pregunta de una guía | Sirve con los avisos | 3 |
| Seguir, avisos y «Lo que sigo» | Su etapa | 3 |
| La recuperación del enlace de lo sin firma | Va por correo, con los avisos | 3 |
| El filtro «negocios como el mío» | Filtrar por la descripción de quien escribe deja adivinar lo que el achicado esconde. Se diseña aparte | después |
| Compartir por WhatsApp con imagen | No está en la lista de esta etapa ni de otra | por decidir |
| Borrar el lazo bloqueado de lo sin firma al vencer su plazo | Necesita el primer programa de fondo y el plazo del abogado | 4 |
| Mover en tandas los totales de «Me sirvió», las elecciones y los retiros firmados | Que su fila no diga a qué hora actuó cada quien. Se revisa con los topes (sección 21, decisión e) | 4 |
| Que la aplicación lea los perfiles sin la cuenta que los creó | Hoy la lee, desde la etapa 1. Va en su propia solicitud, antes de abrir para escribir (sección 21, decisión g) | antes de abrir |
| La descripción de lo firmado con un escalón fijo, como el caso de lo sin firma | La de la etapa 1 tiene el mismo problema que corrigió la decisión a. Va en su propia solicitud | aparte |

## 17. Lo que cambia en las bases

Es un cambio de reglas: tocar las listas del verificador es cambiar una regla
(`verificador/configuracion.mjs`), y lo aprueba la fundadora.

- **`tablasComunes`** suma `comunidad.aporte`, `comunidad.respuesta_elegida`,
  `comunidad.hilo` y `comunidad.conteo_de_aporte`.
- **`tablasDeControl`** suma `comunidad.participante`, `comunidad.sin_firma`,
  `comunidad.marca` y `comunidad.marca_en_hilo`. Son de clase `control` porque la
  aplicación no las debe leer. La revisión suma una quinta,
  `comunidad.texto_retirado` (sección 21, decisión f).
- **`permisosPorTabla`** de `coddvisor_comunidad` suma esas tablas y la lectura
  de `comunidad.espacio`, `comunidad.region`, `comunidad.tamano`,
  `comunidad.apertura` y `comunidad.busqueda_por_pais`; la de `comunidad.guia`,
  con la cuarta solicitud, que la usa.
- **`puertas`** suma las de la sección 6.
- **BD-03 suma una regla, con su revisión automática**: una tabla de control no
  apunta con clave foránea a una tabla común ni a un catálogo, porque la clave
  foránea traba la fila apuntada y deja a la vista cuándo escribió el plano de
  control. Hoy ninguna lo hace.
- **BD-06, una nota**: además de la proyección de la descripción, la base saca
  ids de versión 8 para la fila del hilo en cada espacio. Lo sin firma usa ids al
  azar (versión 4), en su fila reservada y en su id público; las marcas no llevan
  id; `respuesta_elegida` y `conteo_de_aporte` usan el id de su aporte.
- **[02-base-de-datos.md](../bases/02-base-de-datos.md)**: «Las puertas de la
  comunidad» pasa a decir que todas exigen firma salvo las que solo ejecuta quien
  migra, y suma su tabla, sus reglas y «Lo que todavía no existe».
- **[05-modulos.md](../bases/05-modulos.md)**: el módulo `comunidad` gana código
  (`modulos/comunidad/`), la comunidad vive en el servicio y sus páginas las arma
  el servicio (sección 11). Sigue usando solo a `nucleo` e `identidad`.

## 18. Las solicitudes en que se construye

Cada una con sus pruebas primero, `npm run verificar` en verde, sus migraciones
selladas y una revisión independiente antes de pedir que se una:

1. **Las tablas y las puertas**, con la regla nueva de BD-03, las pruebas en
   PGlite y las de dos conexiones en el ensayo.
2. **El servicio y las páginas**, con el repartidor en dos direcciones y el modo
   de prueba local.
3. **Entrar a la comunidad**: Google, la prueba de que es una persona, los cupos,
   la cookie y la prueba al crear un negocio.
4. **Lo que carga el equipo**: la migración de las preguntas de ejemplo, la
   función nueva del sitio y la copia de las guías.

Después, la etapa 3, con su propia propuesta.

## 19. Lo que decide la fundadora

1. **Aprobar o corregir esta propuesta** en su solicitud de revisión. Incluye el
   cambio de reglas de la sección 17.
2. **El plan de Workers de 5 USD al mes**, antes de abrir para leer. Si no se
   contrata, la comunidad no se abre para leer: un pico dejaría sin `/api` a los
   negocios. No se contrata sin su orden. Se recomendaba contratarlo antes de
   conectar `comunidad.coddvisor.com`, con una alerta diaria de pedidos.
   Decidido por la fundadora el 29-nov-2026: entra en su presupuesto aprobado y
   lo contrata ella, en cualquier momento antes de abrir para leer. No hace falta
   antes de conectar la dirección: cerrada, la comunidad no tiene nada que
   circule. Cloudflare no tiene una alerta diaria de pedidos para Workers: en su
   lugar, una alerta de gasto y una mirada cada lunes (la guía del repartidor,
   paso 8.7).

## 20. Lo que tiene que hacer la fundadora

**Los pasos exactos, en orden y con lo que ya está hecho**, están en el paso 8
de la guía del repartidor
([LEEME.md](../../sistema/herramientas/repartidor/LEEME.md), «8. La comunidad,
para abrirla a la lectura», del 29-nov-2026). El DNS ya está en Cloudflare; los
pasos 3 y 4 de esta lista no hacen falta para leer y van con «Entrar a la
comunidad». La lista de la propuesta era esta:

1. Mudar el DNS de `coddvisor.com` a Cloudflare, si no lo hizo todavía
   ([mudar-el-dns.md](../../sistema/herramientas/repartidor/mudar-el-dns.md)).
2. Conectar `comunidad.coddvisor.com` al Worker del repartidor, igual que
   `app.coddvisor.com`.
3. En Supabase, permitir la vuelta de Google a `comunidad.coddvisor.com`.
4. En Turnstile, permitir `comunidad.coddvisor.com`.
5. Decidir el plan de Workers (sección 19).
6. Lo de la sección 3: las respuestas de ejemplo, el contador, las copias
   semanales, el banco de datos y el aviso de privacidad.
7. En el servicio de Supabase, tres variables: `CODDVISOR_COMUNIDAD_PAIS` (`PE`),
   `CODDVISOR_COMUNIDAD_ORIGEN` (`https://comunidad.coddvisor.com`) y
   `CODDVISOR_SITIO_ORIGEN` (`https://www.coddvisor.com`). La segunda es la
   dirección única de cada página para Google; la tercera, adonde llevan las
   guías, el libro de reclamaciones y la privacidad del pie. Después, abra
   `comunidad.coddvisor.com`: si no se ve, una de las tres está mal escrita, y
   el registro del servicio dice cuál. Dos más, opcionales, encienden la copia de
   las preguntas de las guías (sección 10): `CODDVISOR_SITIO_BASE_DIRECCION` y
   `CODDVISOR_SITIO_BASE_CLAVE_PUBLICA` (`sistema/herramientas/desplegar/LEEME.md`).

## 21. Lo que cambió con la revisión de la primera solicitud

Antes de pedir que se una la primera solicitud, dos revisores que no partieron
de las conclusiones de la sesión intentaron romperla: uno desde la privacidad y
otro desde las reglas y la concurrencia. Encontraron 35 problemas, 6 graves.
Todo lo que dependía del código se corrigió y quedó en las secciones de arriba.
Lo que es una decisión suya va aquí, con lo recomendado, que es lo que ya está
hecho. Si no responde, queda así.

- **a. El caso de lo sin firma se muestra con un escalón fijo** (sección 7). El
  más fino que alcance dejaba adivinar por lo que no mostraba.
- **b. Retirar lo sin firma que ya salió, y elegir la respuesta de una pregunta
  sin firma**: ella lo ve al instante; los demás, desde la tanda siguiente, como
  mucho 30 minutos después. Descartado: al instante para todos, que une lo que
  hace con lo que hace justo después, como pedir que la olviden. (La elección se
  sumó en la segunda revisión, por la misma razón.)
- **c. Olvidar**: suelta a la persona de lo que ven la aplicación y los lectores.
  Quien lea lo reservado o una copia de respaldo todavía podría unirla por las
  horas: es parte del lazo bloqueado de N7, con su plazo. Lo confirma el abogado.
- **d. Volver después de olvidar** pide esperar 30 días, un ajuste del país; se
  toma el del país que más pide, para que otro país no deje volver antes.
- **e. La hora de las marcas** se ve en los totales, que se mueven al momento. Se
  acepta y queda en «Lo que no cubre»; moverlos en tandas se revisa en la
  etapa 4.
- **f. Una quinta tabla reservada**, `comunidad.texto_retirado`: lo retirado deja
  de estar en lo que lee la aplicación. Es un cambio de reglas (sección 17).
- **g. Lo del perfil que no se muestra pasa a lo reservado.** Desde la etapa 1 la
  aplicación lee la cuenta de cada perfil, su negocio entero y los conteos de su
  descripción. La segunda revisión encontró que, por eso, olvidar a una persona
  deja su descripción a la vista en esos conteos. Se corrige en su propia
  solicitud, antes de que «Entrar a la comunidad» cree perfiles de verdad: la
  cuenta, el negocio y los conteos van a lo reservado, y la aplicación ve solo lo
  que muestra `comunidad.descripcion_de`. Hoy no hay ningún perfil.

**La segunda revisión.** Otro revisor comprobó cada hallazgo contra el código
corregido y atacó lo nuevo, con ocho conexiones a la vez durante dos minutos y
medio (unas 250 000 acciones: ningún deadlock ni nada fuera de lugar). Encontró
2 problemas graves y 9 menores. Se corrigió: que lo firmado pudiera correr
después de algo sin firma en la misma transacción; la elección sin firma, que se
veía al instante (decisión b); lo que esperaba de una persona olvidada, que
quedaba mientras el país estaba cerrado; el orden de salida de varias tandas
juntas; la espera para volver (decisión d); retirar sin firma sin el ajuste de
las tandas; el caso de lo retirado y los catálogos que lo afinaban; el filtro
de direcciones, que ahora tiene su propio aviso; y elegir, que reconoce a quien
preguntó por su cuenta. El otro grave es la decisión g.

## 22. Lo que cambió con la revisión de la segunda solicitud

Antes de pedir que se una la segunda solicitud (el servicio y las páginas para
leer), un revisor que no partió de las conclusiones de la sesión intentó
romperla con siete programas contra la base en memoria. Encontró 20 problemas:
1 grave, 5 medianos y 14 menores. Lo que dependía del código se corrigió:

- Las direcciones con forma que hacían fallar a la base (un cursor fuera del
  rango de su vista, una búsqueda con un carácter nulo) dicen que no existen, o
  buscan las palabras. Un camino que no es de ninguna página no toca la base.
- El enlace a una guía lleva al sitio. Toda página lleva el pie del sitio (el
  correo del equipo, el libro de reclamaciones y la privacidad) y la invitación
  a preguntar, que enlaza a las guías.
- La búsqueda arma su consulta una sola vez.
- Un hilo largo lee primero la elegida y lo que más sirvió: hasta 100 respuestas
  del primer nivel, y 20 debajo de cada una.
- Si quien publicó retira su publicación, queda su lugar y siguen las respuestas
  de los demás (sección 5), sin que Google guarde la página. Sin respuestas que
  mostrar, responde 410.
- HEAD; el título que cuenta lo que se muestra; los espacios de una región y
  «Oportunidades», con su página y su nombre; la tanda, que no espera más de dos
  segundos por una fila tomada; los textos («Trabaja en un negocio», «Quien
  preguntó ya eligió…», sin «salió de circulación»); la firma de una guía sin
  nombre, como en el sitio; un solo tope para la búsqueda; el idioma de la
  página, desde el catálogo.
- La dirección única de cada página, la lista para los buscadores
  (`/sitemap.xml`, con las 5000 publicaciones más nuevas) y `/robots.txt`, que
  no deja recorrer la búsqueda, lo más caro.
- Una variable de la comunidad mal escrita ya no deja sin `/api` a los
  negocios: la comunidad no se atiende y queda en el registro.

Lo que es una decisión suya va aquí, con lo recomendado, que es lo que ya está
hecho. Si no responde, queda así.

- **h. Cómo firma quien publica en el espacio de un rubro o de una región.**
  El espacio también dice algo de quien publica ahí, y su nombre une todo lo
  que publica. Luz, la única botica de Lima, se presenta como «Dueña de un
  comercio en Lima». Si publica en «Botica», su nombre junto a ese espacio dice
  «una botica en Lima»: un solo perfil, lo que el mínimo de 10 tiene que
  esconder. Las páginas ya callan su negocio en toda página, en sus
  publicaciones y en lo que responde, mientras tenga algo en circulación en un
  espacio que diga lo que su descripción no dice. Eso no alcanza (segunda
  revisión de la segunda solicitud): si publica una vez en «Botica» y otra en
  «Cusco», los dos espacios dicen con su nombre «una botica en el Cusco», aunque
  las descripciones vayan calladas, y un espacio solo ya puede ser de pocos
  negocios. Para decidir antes de abrir para escribir:
  1. **Sin nombre en esos espacios (recomendado).** Lo que se publica en un
     espacio de rubro o de región sale como «Alguien de la comunidad», en toda
     página, y lo que su autora responde en ese hilo, como «Quien preguntó».
     Gana: nada une ese espacio con una persona, y se puede preguntar lo
     delicado de su rubro. Paga: ahí nadie se reconoce por su nombre.
  2. **Solo lo que ya dice su descripción.** La puerta deja publicar en un
     espacio de rubro o de región solo si la descripción de hoy ya dice ese
     rubro o esa región, y lo mismo lo de sus otras publicaciones. Gana: el
     nombre queda. Paga: justo los negocios de un rubro o una región chicos, que
     más lo necesitan, no podrán usar su espacio; y si la descripción se achica
     después, lo publicado sigue diciendo lo de antes.
  3. **Decirlo a la vista.** Publicar en esos espacios es decirlo con su nombre,
     y el formulario lo avisa. Gana: lo más simple. Paga: la persona no sabe
     cuántos comparten lo que dice; en un rubro chico de una región chica, queda
     reconocible.
  Si no responde: la tercera solicitud no deja publicar con perfil en un
  espacio de rubro o de región hasta que usted elija, y las páginas siguen
  callando por persona.
  (1-dic-2026: la fundadora eligió un camino propio. La persona elige si
  publica con su nombre o sin él, con un aviso si con su nombre queda
  reconocible. Ver [comunidad-etapa-4.md](comunidad-etapa-4.md), decisión 5.)
- **i. El índice de los espacios** muestra los temas y los rubros, como el
  prototipo. La puerta deja publicar en una región y en «Oportunidades», y esas
  páginas existen y tienen su nombre, pero el índice no las muestra. Mostrarlas
  es una línea.
- **j. «Lo que más sirvió»** puede saltar una publicación entre una página y la
  siguiente (sección 8). Se acepta.

Lo que este revisor pidió al Worker de la comunidad (armar la llave de la
memoria solo con `vista`, `desde` y `q`, no guardar nada con la cookie de la
comunidad, un freno más corto para `/buscar`, y no llamar a la función por
`favicon.ico`) va en la solicitud del repartidor, con sus pruebas.

**La segunda revisión de la segunda solicitud.** Otro revisor comprobó los 20
hallazgos contra el código corregido (15 corregidos, uno aceptado, uno anotado,
dos a medias y uno con un efecto nuevo) y atacó lo nuevo. Se corrigió:
callar el negocio por persona y no por publicación (la decisión h, reescrita
arriba, cuenta lo que todavía queda); en una publicación retirada, tampoco se
ve lo que respondió la misma persona, y la página tiene su título; un hilo
lleva como mucho unas 200 respuestas por página (50 del primer nivel y 3 debajo
de cada una); el aviso de «hay más» dice lo que de verdad muestra; el hilo ya no
da un número distinto del de su tarjeta; Google no guarda las listas con cursor,
y la lista para los buscadores deja fuera los espacios vacíos; la búsqueda dice
si hay más; la configuración no acepta que el origen de la comunidad sea el del
sitio o el del panel; los enlaces legales del pie salen del catálogo de cada
país. La llave de lo guardado en el Worker va por ruta, y el servicio dice el
tipo de cada página en un encabezado propio, porque Supabase cambia el HTML a
texto (revisión de la solicitud del repartidor).

## 23. La decisión g, hecha

La decisión g de la sección 21 va en su propia solicitud, antes de «Entrar a la
comunidad». Lo que encontró al construirla, y lo que es una decisión suya, con
lo recomendado, que es lo que ya está hecho. Si no responde, queda así.

**El problema era más grande.** No era solo olvidar: cada vez que se crea o se
cambia un perfil, la puerta escribe su fila y las filas de sus conteos en la
misma transacción. La aplicación podía unirlas por xmin y por las horas, y ver
la descripción entera de ese perfil, también la parte que el mínimo de 10 tenía
que esconder.

**Lo que se hizo.** Lo de la persona (la cuenta, el nombre, el rol, el negocio,
el país, las normas y las horas) pasa a `comunidad.perfil_reservado`, y los
conteos a `comunidad.conteo_reservado`: dos tablas reservadas, que la aplicación
no lee. `comunidad.perfil` queda con su id, para que lo publicado lo siga
citando: nace con el perfil y no se actualiza nunca. `comunidad.descripcion_de`
pasa a ser una puerta firmada, y devuelve lo mismo de antes. El servicio lee el
perfil propio de una cuenta (para «Mi perfil» y para firmar un cambio) por otra
puerta firmada con esa cuenta, `comunidad.perfil_de_la_cuenta`. Una prueba lo
comprueba fila por fila, con cada puerta en su transacción, mirando quién
escribió y quién trabó cada fila que la aplicación puede leer: crear un perfil
agrega solo su fila común; cambiarlo, dejar la comunidad u olvidarlo no toca
ninguna fila que la aplicación lee, tampoco lo que la persona publicó.

**Lo que encontró su revisión.** Un revisor que no partió de las conclusiones de
la sesión no encontró nada grave, y sí tres cosas medianas, ya corregidas:
Postgres lleva contadores por tabla que cualquier rol puede leer, y con ellos
la aplicación podía sondear si una combinación de negocio ya existía (ahora
todas las combinaciones de cada país se siembran de antemano, y ninguna puerta
inserta un conteo, solo suma); lo reservado había perdido el candado de
identidad de la fila (ahora lo tiene, y los códigos del perfil los comprueba la
tabla misma); y el servicio ya no tenía cómo leer el perfil propio (ahora tiene
su puerta). La migración, además, ya no copia: exige que no haya perfiles, y en
la base real no hay ninguno.

- **k. Dos tablas reservadas nuevas, y los permisos de su rol.** Es un cambio
  de las reglas BD-05 y BD-16: la lista de lo reservado suma
  `comunidad.perfil_reservado` y `comunidad.conteo_reservado`, y el rol de la
  comunidad lee además los roles y los países, para comprobar los códigos de un
  perfil (antes lo hacían las claves foráneas, que lo reservado no puede tener).
  Descartado: pasar las tablas de la etapa 1 enteras a lo reservado, sin
  partirlas. Una tabla registrada no cambia de clase ni se borra: es una regla
  del núcleo, y está bien que lo sea.
- **l. La proyección de la etapa 1 queda vacía.** `comunidad.conteo_descripcion`
  no se puede borrar (BD-01): queda vacía y nadie la vuelve a escribir. En la
  base real ya está vacía, porque no hay ningún perfil, y la migración lo exige.
- **m. Lo que los contadores de Postgres todavía dicen.** Con las combinaciones
  sembradas, ya no dicen si una combinación existía. Siguen diciendo que corrió
  una puerta del perfil y cuándo, y si se cambió el nombre o el negocio, pero no
  de quién ni qué. Se acepta, como BD-17 acepta que se estime cuántas filas tiene
  una tabla: los contadores son de Postgres, y Supabase no deja apagarlos para un
  rol. Si no responde, queda así.

