# Investigación del stack: índice y cómo seguir

Estado al 3-dic-2026. **Fase: investigación.** El 1-dic-2026 el fundador pidió
no construir todavía; el 3-dic-2026 pidió empezar F0, los cimientos, en una rama
y una solicitud propias (`claude/f0-cimientos`). Esta rama sigue siendo de
investigación. Esta página es la entrada a todo lo
investigado sobre las herramientas para desarrollar Coddvisor. Cualquier
sesión, de cualquier cuenta, la lee primero.

- **Rama en GitHub:** `claude/brave-bohr-bha9ff`. En la sesión que la creó, la
  rama local se llamaba `investigacion/stack`.
- **Lo que no toca:** `sistema/` ni `arquitectura/bases/`. Lo que habría que
  cambiar en las bases se propone por escrito; no se cambia.

**Nota del 3-dic-2026: la investigación entra a `main`.** El fundador pidió
que no fuera en la solicitud de F0 (#215), sino en una propia. Así entraron
esta página, las notas que lista y `bench/`. Lo que no entró:

- **`../propuestas/set-de-desarrollo/`.** El set vive en `.claude/` desde F0
  (#215). La versión con la que se investigó queda en la rama
  `claude/brave-bohr-bha9ff`, commit `cc02a6e`.
- **`../consultas/` y las skills `consultar-skills` y `consultar-stack`.**
  Ya estaban en `main`: llegaron con F0 (#215).
- **Una parte de `bench/diseno/`:** las páginas de comparación, que se vuelven
  a armar, y las dos portadas. Ver «Lo que no está en el repositorio» en
  `bench/LEEME.md`.

Para seguir se parte de `main`. Las secciones 1 («GitHub») y 9 se escribieron
antes de esta nota: donde digan otra cosa, vale esta nota.

## 1. Reglas para la sesión que sigue

Las pidió el fundador para esta investigación:

- **Idioma.** Siempre en español, con frases cortas. Toda sigla lleva su
  significado en español entre paréntesis la primera vez.
- **Nombre.** El fundador es Felipe Alvarez, sin tilde en Alvarez.
- **Alcance.**
  - No se construye el sistema.
  - No se toca `sistema/` ni `arquitectura/bases/`.
  - El código de medición va en `bench/`, fuera del sistema.
- **Fuentes.** Fuentes primarias, y medir con código cuando se pueda. Cada dato
  lleva su nivel:
  - **medido:** se midió con el código de `bench/`;
  - **probado:** se ejecutó en esta sesión;
  - **leído:** se abrió la fuente primaria;
  - **extracto:** solo el resumen del buscador;
  - **estimado:** cálculo propio, con sus supuestos;
  - **sin confirmar:** no hay fuente, o las fuentes se contradicen.
- **Cómo presentar.**
  - En lo táctico, un veredicto directo.
  - En lo estratégico, 2 o 3 opciones con lo que se gana y lo que se paga, y
    una recomendación.
  - No validar una idea por defecto.
  - Decir cuándo la falta de certeza no justifica posponer una decisión.
- **GitHub.** Esta rama se subió a pedido del fundador para seguir desde otra
  sesión. No se une a `main`. Una solicitud de revisión se abre solo si lo
  pide un administrador del repositorio (al empezar, el fundador pidió no
  abrirlas).
- **El repositorio es público.**
  - Nada de llaves, contraseñas ni documentos privados.
  - No se contrata ni se compra nada.
  - En la investigación se nombran herramientas y librerías. Otras empresas de
    software de gestión no se ponen de ejemplo.

## 2. Qué se pidió y qué se entregó

| Fecha | Pedido del fundador | Entregado |
|---|---|---|
| 30-nov | Buscarle fallas al análisis previo del stack (pestaña «Stack técnico» del documento «Requerimientos de Coddvisor»), con fuentes y mediciones | `investigacion-stack-2026-11-30.md` y `bench/` |
| 30-nov | Analizar una lista (TypeScript, Node con Express o Hono, PostgreSQL, Docker, Drizzle, Better Auth, React, React Hook Form, TanStack Query, shadcn/ui con Tailwind, Zustand) y hacer un archivo visual del stack ideal | `stack-para-empezar-2026-11-30.html` |
| 1-dic | Una app móvil para Android e iOS con todas las funciones del sistema más las ventajas de una app, desarrollada en paralelo | Se incorporó en la página siguiente |
| 1-dic | «Hagamos de cuenta que empezamos desde 0»: lo construido no cuenta | `stack-desde-cero-2026-12-01.html` |
| 1-dic | Revisar una tabla de 16 tecnologías (Zod, pnpm, Turborepo, Expo, TanStack Router, Table y Virtual, OpenAPI, Vitest, Testcontainers, GitHub Actions, Sentry, OpenTelemetry, Storybook, decimal.js, Biome) contra lo elegido, y un mapa visual del stack, por partes y en orden de uso | `herramientas-adicionales-2026-12-01.md`, `mapa-del-stack-2026-12-01.html` y `bench/herramientas/` |
| 1-dic | Investigar skills y agentes de diseño y arquitectura para un sistema modular, con un diseño único por componente, lo más personalizable posible y con una base bien diseñada | `skills-y-agentes-2026-12-01.md`, `anexos-2026-12-01/` y `../propuestas/set-de-desarrollo/` |
| 1-dic | Guardar todo en el repositorio para seguir desde otra sesión y otra cuenta; todavía no construir | Esta página, `bench/base/` y la rama en GitHub |
| 2-dic | Seguir con el tema T1: comprobante electrónico | `comprobante-electronico-2026-12-02.md` y `bench/comprobante/` |
| 2-dic | Ver si conviene `npx agents-inc@latest init` para encontrar más skills, si conviene guardarlas en el repositorio, y revisar Grill me, Ponytail, caveman y appledesign | `skills-de-terceros-2026-12-02.md` |
| 2-dic | Las skills de terceros sí entran: traducidas al español cuando haga falta y con su nombre en inglés. Seguir buscando skills muy usadas. Que «Consultar Skills» y «Consultar stack» armen cada uno una página visual | Sección 9 de `skills-de-terceros-2026-12-02.md`, `arquitectura/consultas/` y `.claude/skills/` |
| 2-dic | No descartar tan rápido `frontend-design`, `design-taste-frontend` y `refactoring-ui`: probar si su estética gusta más que la actual. Solo como prueba, para elegir si se quedan, y pensando en el sistema web y la app móvil | `prueba-de-diseno-2026-12-02.md` y `bench/diseno/` (abrir `comparar.html`) |
| 2-dic | Que `design-taste-frontend` no juegue en desventaja: correrla con su kit completo, en la app y en la portada del sitio contra la de hoy. Para esta prueba se permiten fotos y logos de otras marcas | Sección 4 de `prueba-de-diseno-2026-12-02.md` y `bench/diseno/sitio/` (abrir `comparar-portada.html`) |
| 2-dic | Una tercera ronda con los colores de la marca, para saber si gustó la skill o su paleta | Sección 4.4 de `prueba-de-diseno-2026-12-02.md` (abrir `comparar-marca.html`) |
| 2-dic | Aprobar D9 como se recomendó, añadir la skill al set y actualizar los documentos del stack y del set | `../propuestas/set-de-desarrollo/skills/design-taste-frontend/`, el LEEME y el `CLAUDE.md` del set, `sistema-de-diseno`, `../consultas/stack.json` y esta página |
| 2-dic | Armar la ronda a ciegas de las letras para decidir D10 | Sección 4.6 de `prueba-de-diseno-2026-12-02.md` y `bench/diseno/` (abrir `comparar-letras.html`) |
| 3-dic | Subir el stack y el set al repositorio, para que quien trabaje en Coddvisor tenga esas herramientas instaladas antes de empezar, y que la consulta diga qué es cada una y para qué sirve | Empezar F0 con el set activo, en la rama `claude/f0-cimientos` y su solicitud de revisión. D10 aprobada en la skill y en esta página |
| 3-dic | Recibir como preguntas lo que esperaba su aprobación en F0, cada una con su recomendación, lo que gana y lo que paga | D1, D7, D8 y dos de los tres ganchos decididos (sección 5). Entran en la rama `claude/ganchos-grill-me-d1` y su solicitud de revisión |
| 3-dic | Empezar lo que sigue en F0: Dependabot y la guardia de valores fijos del monorepo nuevo | Dependabot entra en la rama `claude/actualizaciones-automaticas` y su solicitud de revisión. La guardia va aparte |

Desde el 3-dic-2026 no hay un fundador único: pide y decide cualquiera de los
administradores del repositorio.

| Fecha | Pedido de un administrador | Entregado |
|---|---|---|
| 3-dic | Registrar las decisiones del 3-dic sobre el stack y el orden: la caja igual en la web y en la app, las olas y quién decide | Rama `claude/caja-olas-administradores` y su solicitud de revisión: `../consultas/stack.json`, T16 y las secciones 4 y 5 de esta página, y `../bases/07-primer-alcance.md` reescrita a pedido expreso (la regla de no tocar las bases era de la rama de investigación) |

## 3. Los documentos y su estado

| Archivo | Qué es | Estado |
|---|---|---|
| `investigacion-stack-2026-11-30.md` | Primer informe: 14 fallas del análisis previo, mediciones, costos, riesgos y preguntas | **Histórico en parte.** Su arquitectura (caja como página web instalable con Preact) la reemplazó el stack desde cero. Sigue valiendo lo de la sección 6 de esta página |
| `stack-para-empezar-2026-11-30.html` | Página visual de la primera lista | **Reemplazada** por la siguiente |
| `stack-desde-cero-2026-12-01.html` | El stack desde cero: web, Android e iOS con un núcleo compartido, costos y lo que quedaba por decidir | **Vigente** |
| `herramientas-adicionales-2026-12-01.md` | Las 16 herramientas: 9 ya estaban, 5 se suman, 1 se reemplaza, 1 espera | **Vigente**, con una corrección anotada (importes en el teléfono) |
| `mapa-del-stack-2026-12-01.html` | Mapa visual: qué hace cada herramienta, dónde va y en qué fase entra | **Vigente**, salvo la fase de Storybook: ver la decisión D4 |
| `skills-y-agentes-2026-12-01.md` | Skills y agentes, sistema de diseño, personalización y base de datos | **Vigente** |
| `comprobante-electronico-2026-12-02.md` | T1: caminos de emisión, requisitos de PSE y OSE, QR sin red (medido), costos, opciones y preguntas para el contador | **Vigente**. Reemplaza lo dicho del comprobante en el primer informe (puntos 12 y 13, pruebas 10 y 11, pregunta 3) |
| `skills-de-terceros-2026-12-02.md` | agents-inc, Grill me, Ponytail, caveman y apple-design; cómo entran las skills de terceros; 37 candidatas más de la comunidad | **Vigente**. Completa la sección 2 de `skills-y-agentes-2026-12-01.md` |
| `prueba-de-diseno-2026-12-02.md` | Prueba a ciegas: cuatro versiones de cuatro pantallas (caja y cobro en el teléfono, inicio y ventas en la web), una con el estilo actual y tres con skills de diseño de terceros, con mediciones. Segunda ronda de `design-taste-frontend` con su kit completo, y su portada contra la de hoy | **Vigente.** El fundador ya eligió: en la app ganó `design-taste-frontend` con su kit, también con los colores de la marca; en la portada, la de hoy. D9 tomada el 2-dic-2026: entra `design-taste-frontend`. En la ronda de letras ganó Geist en las cuatro pantallas; D10 aprobada el 3-dic-2026 |
| `../consultas/` | Las dos consultas visuales: `catalogo-skills.json` y `stack.json` son los datos; `generar-*.mjs` arman `skills.html` y `stack.html` | **Vigente.** Se regeneran escribiendo «Consultar Skills» o «Consultar stack» |
| `../../.claude/skills/` | `consultar-skills` y `consultar-stack`: las skills que responden a esas dos frases | **Activas.** Solo leen datos y arman las páginas |
| `anexos-2026-12-01/` | Las cuatro notas de trabajo de esa investigación, sin editar | Datos de trabajo: se verifican antes de decidir |
| `../propuestas/set-de-desarrollo/` | Borrador del set: `CLAUDE.md`, 3 reglas por carpeta, 10 skills propias, 1 de terceros traducida (`design-taste-frontend`) y 8 subagentes | **Se activa con F0** (D3, 3-dic-2026), en la rama `claude/f0-cimientos`. Aquí queda la versión con la que se investigó |
| `../../bench/` | Código de todas las mediciones y sus resultados | Se repite con `bench/LEEME.md` |

**Las páginas visuales** se abren en el navegador desde el repositorio. Toman
los colores de `marca/colores.css` y, si no lo encuentran, traen su propia
paleta.

**Las páginas publicadas en claude.ai.** El 1-dic-2026 el fundador autorizó que
sean visibles para todos. El acceso lo cambia el dueño de cada página, desde
su menú «Compartir». Si un enlace pide permiso, ese cambio todavía no se hizo; la copia
completa de cada página es su `.html` en esta carpeta.

| Página | Enlace | Estado |
|---|---|---|
| Mapa del stack | https://claude.ai/artifact/5vG1jVPT9e3RkzDhbEqnvv | Vigente |
| Stack desde cero | https://claude.ai/artifact/2SZmXjy5j34t4abGG6dRCd | Vigente |
| Stack para empezar | https://claude.ai/artifact/VvV1ahhY3Uaes9Lpv6NS8m | Reemplazada |

Otra cuenta que necesite cambiar una página la publica de nuevo desde la copia
del repositorio: una página de claude.ai solo la edita su dueño.

**Lo que no se comparte.** El documento de Claude Docs «Requerimientos de
Coddvisor», donde nació el pedido, sigue privado y no está en el repositorio.

## 4. El stack vigente

Versiones leídas en el registro de npm el 1-dic-2026, salvo que diga otra cosa.
Las fases son las del mapa: F0 cimientos, F1 núcleo, F2 servidor y datos, F3
sincronización, F4 app, F5 web, F6 publicar y crecer. Desde el 3-dic-2026 son
capas del stack, no el calendario: cada ola de `../bases/07-primer-alcance.md`
las atraviesa todas.

| Parte | Herramientas | Fase |
|---|---|---|
| Taller | TypeScript 7.0.2, pnpm (esperar 7 días: `minimumReleaseAge: 10080`, y catálogos), Turborepo 2.11.13, Biome 2.6.9, Vitest 5, los tipos de Node (`@types/node` 26.6.11 desde el 4-dic-2026; antes, 24.19.4, desde el 3-dic-2026), GitHub Actions, Dependabot con `cooldown` de 7 días (desde el 3-dic-2026), Docker; la skill `design-taste-frontend` (de taste-skill 2.5.1, D9), que da la dirección visual de las pantallas | F0 |
| Compartido | Zod 4.6.7, el Dinero propio del núcleo, sin librerías (desde el 5-dic-2026; antes, dinero.js 2.0.2 en modo `bigint`: el del núcleo, traído de `sistema/nucleo`, guarda la escala de la base, no se desarma ni se suma con `+` y reparte por resto mayor), reglas del negocio, catálogo de textos, tokens de diseño en formato DTCG (Design Tokens Community Group) generados con Terrazzo 2.11.0, recetas con tailwind-variants 4.1.0 | F1 |
| Servidor | Node 26 (desde el 4-dic-2026; antes, 24), Hono 4.13.23 con @hono/zod-openapi 1.6.3 y Scalar, Better Auth 1.7.29 (organizaciones, segundo paso, Google, Apple, plugin `jwt`), las Edge Functions de Supabase en São Paulo detrás del Worker de Cloudflare, y para los trabajos de fondo la cola (`pgmq`) y el reloj (`pg_cron`) de la base (desde el 8-dic-2026, R9 de Talento; antes, pg-boss y Fly.io) | F2 |
| Base | PostgreSQL 17 en Supabase Pro (São Paulo), con seguridad por fila; Drizzle 0.45.4 (la 1.0 está en candidata rc.6) y drizzle-kit con migraciones a mano para lo que no genera; Squawk; tbls | F2 |
| Pruebas del servidor | Testcontainers con `supabase/postgres` 17, PGlite 0.4.x (es PostgreSQL 17) | F2 |
| Sincronización | PowerSync: servicio en su nube de São Paulo o propio en Docker; SDK de React Native 2.4.1 y web 2.7.0; Sync Streams | F3 |
| App | Expo 58.1.0 con React Native 0.88.1, Expo Router, React Native Reusables con Uniwind 1.14.0, FlashList, SQLite nativo, cámara, impresión Bluetooth (en iPhone solo BLE o MFi), notificaciones, huella o Face ID con llavero, PDF y compartir, fotos, EAS Build, Update y Submit; jest-expo y Maestro | F4 |
| Web | React 19 con Vite, TanStack Router, Table 9.3.1 y Virtual, shadcn/ui con Tailwind 4.3.5, Cloudflare; Playwright 1.65.2 y axe | F5 |
| Caja en la computadora (desde el 3-dic-2026) | La misma caja que la app, en Chrome o Edge y sin internet: SQLite en el navegador, en un Worker, con una sola pestaña dueña y una segunda copia de lo que no subió; tiquetera USB y lector de códigos USB. Qué SQLite y qué impresión: T16. En el navegador del celular no hay caja: se usa la app | F3 (la base) y F5 (la caja) |
| Más adelante | OpenTelemetry, Knip; Storybook 11.0.6 en F4 (D4) | F4 a F6 |

## 5. Decisiones

**Tomadas por el fundador:**

| Fecha | Decisión |
|---|---|
| 30-nov | Le gustó el stack propuesto («Listo, me gusta ese stack») |
| 1-dic | La app de Android e iOS tiene todas las funciones del sistema y las ventajas de una app, y se desarrolla en paralelo con la web |
| 1-dic | Se empieza desde cero: lo que hay en el repositorio no cuenta |
| 1-dic | Todavía no se construye: se sigue investigando las herramientas |
| 2-dic | Las skills de terceros entran al repositorio. Si hace falta se traducen al español y conservan su nombre en inglés. No se descartan por estar en inglés |
| 2-dic | D9, como se recomendó: `design-taste-frontend` entra para las pantallas del sistema (app y web), traducida, con los colores de `marca/colores.css`, sin sus reglas de sitio de empresa ni su control final como gancho, y con modo oscuro. No se usa para el sitio público. `frontend-design` no se usa. `refactoring-ui` no se usa para dar estética; queda abierto si su auditoría entra sola |
| 3-dic | Empezar F0 ahora: el esqueleto del monorepo en la raíz, al lado de `sistema/`, que sigue igual, con un control que no deja seguir si falta una herramienta |
| 3-dic | D3: el set se activa ya, con F0, en `.claude/` |
| 3-dic | D10, como se recomendó: Geist en las pantallas del sistema (app y web) y Geist Mono en códigos y comprobantes. Space Grotesk y Space Mono siguen en el logo, el sitio y las piezas de la marca |
| 3-dic | Lo que se activa va en una rama nueva desde `main` y en su propia solicitud de revisión, sin la investigación ni `bench/` |
| 3-dic | La investigación y `bench/` entran a `main` en su propia solicitud de revisión, aparte de F0 |
| 3-dic | D1, como se recomendó: en el código del monorepo nuevo, los colores y las medidas se nombran en inglés por su papel (`primary`, `foreground`). Cambió EX-17 en `04-experiencia.md`. `sistema/` sigue con sus nombres |
| 3-dic | D7, como se recomendó: `grill-me` y `grilling` entran traducidas al set, en `.claude/skills/` |
| 3-dic | D8, distinto de lo recomendado: cada persona decide qué plugins personales usa, también los que traen ganchos. Lo que esto cambia está en `.claude/LEEME.md`, «Los plugins personales» |
| 3-dic | Dos ganchos del set: formato al editar y verificar al terminar. El tercero propuesto, negar cambios a una migración sellada, no entra |
| 3-dic | Entran los tipos de Node (`@types/node` 24.19.4) al monorepo nuevo, para revisar los tipos de las herramientas y de los ganchos |
| 3-dic | Lo que sigue en F0 empieza por Dependabot, que viene con GitHub, y por la guardia de valores fijos del monorepo nuevo |

**Tomadas por un administrador del repositorio** (desde el 3-dic-2026 decide
cualquiera de ellos, como dice `CLAUDE.md`):

| Fecha | Decisión |
|---|---|
| 3-dic | La caja es igual en la web y en la app: las mismas funciones, reglas y permisos, y las dos venden sin internet. En la computadora: Chrome o Edge, tiquetera USB y lector USB. En el navegador del celular no hay caja: se usa la app. Los cálculos viven en el núcleo compartido, y la misma lista de casos de la caja corre en la app (Maestro) y en la web (Playwright) |
| 3-dic | Cada ola atraviesa todas las capas; las fases F0 a F6 son capas, no el calendario. Una ola se termina completa antes de empezar la siguiente, sin cortar nada; si se pasa la fecha, la fecha se corre. Está en `../bases/07-primer-alcance.md` |
| 3-dic | No hay un fundador único: decide cualquiera de los administradores del repositorio. Las decisiones anteriores quedan como se anotaron |
| 3-dic | P1, distinto de lo que recomendaba `comprobante-electronico-2026-12-02.md`: Coddvisor arma el comprobante y su QR en la caja, con internet o sin él. Un PSE (proveedor de servicios electrónicos) lo firma con su propio certificado, sin cambiarlo, y lo envía a SUNAT: firmar con otra llave no cambia el QR (medido). Así Coddvisor no guarda certificados ni claves SOL de los negocios. Primero se le pregunta a Lucode; si no está inscrito como PSE o no acepta el archivo sin cambiarlo, Coddvisor firma con el certificado del negocio y envía directo a SUNAT. Antes de construir: el contador, la prueba en el servicio beta de SUNAT y cotizar dos OSE (operadores de servicios electrónicos) que solo validen. El detalle está en la sección 8 de ese documento |
| 3-dic | P2, como se recomendó: la copia diaria de Supabase alcanza en la ola 0. Desde la primera venta real, la recuperación al minuto (unos US$ 130 al mes) y una copia propia fuera de la cuenta, en un destino con acuerdo de protección de datos |
| 3-dic | P3, como se recomendó: WhatsApp por enlace, que la persona toca. La API se decide antes de la ola 4, con la T12 investigada |
| 3-dic | P4, como se recomendó: se permiten en la red del entorno solo los sitios de la lista de la sección 8. Falta cambiar la configuración |
| 3-dic | P5, como se recomendó, con la fecha de la empresa: el D-U-N-S se pide el día en que salga el RUC de la empresa, que se constituye cerca del 10 u 11 de diciembre de 2026. Las cuentas de las tiendas (US$ 124 el primer año) se pagan cuando llegue. Si se atrasa, la tanda A empieza con Android, instalando la app directo, y con la caja de la computadora; el iPhone espera |
| 3-dic | P6, como se recomendó: PowerSync en su nube de São Paulo para las olas 0 y 1, si su acuerdo de protección de datos cubre el plan; si no, servidor propio en Docker. Al usar su nube, se suma a los bancos de datos y al aviso de privacidad. Se vuelve a mirar al cerrar la ola 1 |
| 3-dic | D2, como se recomendó: la base completa de la personalización desde la ola 0 (ajustes con vigencia, campos propios, términos y roles como datos). Las pantallas para configurar se abren por etapas: marca, términos, series y roles básicos primero. `skills-y-agentes-2026-12-01.md` decía «desde F1»: con las fases como capas, es desde la ola 0 |
| 3-dic | D4, como se recomendó: Storybook entra con el primer componente del catálogo, en la ola 0, después de la prueba T9. Si la T9 falla, al principio solo para la web |
| 3-dic | D5, como se recomendó: Drizzle 0.45.4. El adaptador de PowerSync para Drizzle (0.8.0) pide una versión menor que la 1.0, y la 1.0 sigue en candidata rc.6, del 20-nov (leído en npm el 3-dic). Se vuelve a mirar cuando la 1.0 sea estable y el adaptador la acepte |
| 3-dic | **Reemplazada el 4-dic-2026 por las dos filas siguientes.** La tanda A de la ola 1 se planea para la semana del 8-feb-2027. La fecha firme se fija al cerrar la ola 0, con el ritmo medido. Está en `../bases/07-primer-alcance.md` |
| 4-dic | **Su última frase, la de la fecha firme, la reemplaza la fila siguiente.** Cambia la fila anterior: manda la ola completa. Las tiendas acompañadas entran cuando el trabajo de la ola 1 está completo, no la semana del 8-feb-2027 con una parte de ella. El trabajo queda completo entre el 1-mar y el 13-abr-2027, más la tanda de la caja en computadora. La fecha firme se sigue fijando al cerrar la ola 0, con el ritmo medido. Está en `../bases/07-primer-alcance.md` |
| 4-dic | Ninguna ola tiene fecha comprometida ni límite, tampoco la ola 0. Cada ola empieza cuando la anterior cumple su prueba de salida. Las tiendas de la tanda A entran cuando la ola 1 está completa: si termina antes, entran antes. Las fechas son estimaciones, con el día en que se calcularon, y se recalculan según avanza la ola. La del 3-dic pone la ola 1 entre el 1-mar y el 13-abr-2027, más la tanda de la caja en computadora. Ya no hay fecha firme que fijar al cerrar la ola 0. Está en `../bases/07-primer-alcance.md` |
| 4-dic | El monorepo nuevo pasa de Node 24 a Node 26 antes de construir el servidor (F2), porque hoy solo están los cimientos (F0) y cambiar cuesta poco. Node 24 está en mantenimiento desde el 20-oct-2026 y recibe arreglos hasta el 30-abr-2028; Node 26 tiene soporte largo desde el 28-oct-2026 hasta el 30-abr-2029 (calendario de nodejs/Release). Antes se comprobó que cada herramienta del stack corre en Node 26. `sistema/` sigue en Node 24, porque se va a reemplazar |
| 6-dic | C8, con el plan de Coddvisor Talento (ola 5): Better Auth solo para entrar (Google con PKCE, la sesión y su cookie). La membresía, los roles, los permisos y las invitaciones quedan en el módulo `identidad`, no en las organizaciones de Better Auth. Sujeta al ensayo de las seis condiciones, de una tarde, antes de escribir rutas: tablas y columnas en español en `control` con Drizzle 0.45 y PGlite; ids uuid y sin `on delete cascade`; no guarda los tokens de Google y pide solo openid, email y profile; la sesión se guarda resumida; unir cuentas por correo, apagado; y el gancho antes de crear la cuenta puede negar el alta, con el borrado cambiado por `estado` y `deleteUser` apagado. Si falla una, se cambia a una librería de OIDC con la sesión propia. Lo decide el equipo. Está en `../modulos/identidad.md`, «Entrar: Better Auth solo para entrar» |
| 8-dic | Dónde corre el servidor del monorepo nuevo, decidido con la R9 de Talento: en las Edge Functions de Supabase, en São Paulo y detrás del Worker de Cloudflare, como el servicio del sistema, y los trabajos de fondo con la cola y el reloj de la base (decisión 4 de `../propuestas/donde-corre-el-sistema.md`). Sale Fly.io y sale pg-boss: sin servidor alquilado ni tarjeta nueva, en prueba y en producción. El código se sigue escribiendo y probando en Node. El entorno de prueba vive en un proyecto gratis de Supabase aparte. Porqué y lo descartado: `../talento/propuestas/talento.md`, «dónde corre Talento (R9)» |
| 23-dic | D4, confirmada, y D11, nueva (los formularios), con las dos pruebas de «El tema y los primeros componentes de la app» (S0): el catálogo de los componentes del teléfono entra en el navegador, y los formularios se hacen con React Hook Form. Los informes están en `../../bench/resultados/` |

**Pendientes.** Las decide cualquiera de los administradores del repositorio.
Para cada una: dónde está y qué se recomienda. Las de la lista anterior se
tomaron el 3-dic-2026 y están arriba.

| # | Decisión | Dónde | Recomendación |
|---|---|---|---|
| P7 | Quién paga lo que cobre el PSE de P1: dentro del plan o aparte | `comprobante-electronico-2026-12-02.md`, sección 8 | Decidirlo con el precio de Lucode, que se cotiza el 20-dic |

De las preguntas del 30-nov ya no aplican dos:
- **El iPhone sin red en el navegador:** en el celular la caja es la app; en
  su navegador no hay caja.
- **Deno:** el servidor pasó a Node.

**Imprimir desde el navegador vuelve a aplicar** desde el 3-dic-2026, solo en la
computadora y por USB: la caja de la web vende sin internet e imprime en la
tiquetera USB. En el teléfono, la app imprime por Bluetooth nativo. Ver T16.

## 6. Hallazgos que no hace falta volver a investigar

| Hallazgo | Nivel | Dónde |
|---|---|---|
| `1.10 + 2.20` da `3.3000000000000003` con `number`; dinero.js reparte S/ 100 en 33.34 + 33.33 + 33.33 | medido | `bench/herramientas/dinero.mjs` |
| `allocate` de dinero.js no sirve para separar el IGV: da 50.77 y 9.13 en vez de 50.76 y 9.14 | medido | ídem |
| Una ruta de Hono con Zod da a la vez OpenAPI, validación y cliente tipado; TypeScript 7 la revisa en 0.57 s | medido | `bench/herramientas/openapi-rpc.ts` |
| Después del commit, `current_setting('app.tenant_id', true)` queda en `''` y `''::uuid` falla: hace falta `nullif` | probado | `bench/base/negocio-activo.mjs` |
| PGlite corre como superusuario y se salta la seguridad por fila aunque esté forzada; con `set local role` funciona | probado | ídem |
| `uuidv7()` y `WITHOUT OVERLAPS` existen en PostgreSQL 18, no en 17; PGlite 0.5 ya es 18 | probado | ídem |
| Supabase ofrece PostgreSQL 15.20 y 17.12, no 18 | leído | anexo 04 |
| PowerSync no admite claves compuestas en el teléfono; basta sincronizar el `id` único y `tenant_id` como columna | leído | anexo 04 |
| El rol de PowerSync se salta la seguridad por fila: en el teléfono, el aislamiento es el filtro del stream | leído | anexo 04 |
| PowerSync entrega `numeric` y `jsonb` al teléfono como texto | leído | anexo 04 |
| Drizzle no genera dominios, comentarios, `force row level security`, disparadores ni exclusiones | leído | anexo 04 |
| Biome tiene `noRestrictedElements` y `noRestrictedImports` con `overrides`; sus reglas de Tailwind siguen en nursery | leído | anexo 02 |
| `Uniwind.updateCSSVariables(tema, variables)` aplica un tema en tiempo de ejecución; en nativo vive solo en memoria | leído | anexo 02 |
| React Native Reusables, en su registro para Uniwind, trae 29 de los 64 componentes de shadcn; faltan tabla, calendario y combobox | leído | anexo 02 |
| `z.toJSONSchema()` es estable desde Zod 4.0; `z.fromJSONSchema()` es experimental | leído | anexo 03 |
| Better Auth 1.7.29 tiene «Dynamic Access Control» para roles por organización | leído | anexo 03 |
| No hay skill oficial de Drizzle, Zod, Zustand, React Hook Form, TanStack Query, pg-boss, PGlite, Vitest, Biome, Testcontainers, Maestro ni React Native Reusables | leído | anexo 01 |
| El freno de CPU de DevTools no frena los Workers | medido | `bench/comun/probar-freno.mjs` |
| opfs-sahpool borra la base si falla al arrancar, salvo con `preserveOnInitFailure` (vale para la web) | medido | `bench/sqlite/arranque.mjs` |
| La recuperación al minuto de Supabase exige el tamaño Small: unos US$ 130 al mes | leído | primer informe |
| Apple rechaza webs envueltas (regla 4.2) y exige entrar con Apple si se ofrece Google (regla 4.8) | extracto | `stack-desde-cero` |
| El «valor resumen» del QR es el resumen SHA-1 de la firma y no depende de la llave: la caja lo calcula sin red con una plantilla canónica, igual al de la firma hecha después en 100 de 100 boletas | medido | `bench/comprobante/valor-resumen.mjs` |
| Sangría, otro prefijo o `18.0` en vez de `18` cambian el resumen; comillas, orden de atributos y `<x/>` no | medido | ídem |
| El QR con resumen tiene 85 caracteres, versión 7 y unos 10.6 mm de lado como mínimo | medido | ídem |
| El QR lleva RUC, tipo, serie, número, IGV, total, fecha, documento del cliente y valor resumen; el resumen puede ir fuera del QR | leído | anexo B de la R.S. 114-2019 |
| Firma de SUNAT: XMLDSig enveloped, C14N 1.0, RSA con SHA-1; envío por SOAP con usuario secundario SOL | leído | manual del programador v2.1 (2021) |
| Un PSE es quien actúa con su propio certificado o clave SOL; ser PSE pide 150 UIT, 5 trabajadores e ISO 27001; ser OSE, además carta fianza y 99.96 % de disponibilidad | leído | R.S. 199-2015, 309-2018 y 117-2017 |
| 20 OSE en el padrón al 25-nov-2026; Lucode no figura | leído | padrón de OSE |
| El CDT de SUNAT es gratis, dura 3 años y sirve solo para firmar comprobantes del titular | leído | R.S. 038-2020 y sus términos |
| `agents-inc init` instala como plugin en ámbito de usuario, corre `claude plugin install` y `update` siempre va a la última versión; su skill de PowerSync no enseña Sync Streams | leído | `skills-de-terceros-2026-12-02.md` |
| Ponytail y caveman inyectan sus reglas con ganchos al abrir cada sesión y al empezar cada subagente; Ponytail además anota costo y nombre de cada tarea en `~/.config/ponytail/` | leído | ídem |
| Tres reglas de Ponytail («nada de configuración que nadie pidió», «omita la flexibilidad», «valores en la forma de la plataforma») chocan con «nada fijo», D2 y el manejo del dinero | leído | ídem |
| `dickwu/apple-design-skill` trae 123 páginas copiadas del sitio de Apple: se traduce sin ellas, con enlaces | leído | ídem |
| No hay skills oficiales para usar Drizzle, Tailwind, React Hook Form ni Zustand; las de Zod, Vitest y React son para quien contribuye a esas librerías | leído por subagentes | `skills-de-terceros-2026-12-02.md`, sección 9 |
| trailofbits/skills es CC-BY-SA-4.0 (la traducción hereda la licencia); margelo/react-native-skills no tiene licencia | leído | ídem |
| Con el mismo encargo, las cuatro versiones de la prueba de diseño pasan el contraste WCAG 2.2 AA y pintan en unos 0.5 s; el peso de cada pantalla (43 a 110 KiB) lo deciden las letras de Google Fonts | medido | `prueba-de-diseno-2026-12-02.md` y `bench/diseno/` |
| `design-taste-frontend` está hecha para sitios de empresa: sus scripts pesan más de 1 MB, uno baja fotos de internet y su gancho al cerrar corre hasta 10 minutos | leído | ídem |
| Con su kit completo, `design-taste-frontend` pasa el contraste en las cuatro pantallas de la app. Su portada falla el contraste en 17 textos de las pantallas que dibuja y, sin comprimir, pesa 981 KiB contra 295 KiB de la de hoy, con el mayor pintado en 3.44 s contra 1.62 s (CPU frenada 4 veces, red lenta) | medido | `prueba-de-diseno-2026-12-02.md`, sección 4 |
| A ciegas, el fundador puso primera en las cuatro pantallas de la app la versión de `design-taste-frontend` con su kit, y última la de `frontend-design`. El control quedó segundo. En la portada prefirió la de hoy | elegido por el fundador, 2-dic-2026 | `prueba-de-diseno-2026-12-02.md`, sección 5 |
| Con los colores de la marca, la misma versión de `design-taste-frontend` quedó primera en las cuatro pantallas, por encima del control y de su propia paleta: gustó la skill, no su paleta | elegido por el fundador, 2-dic-2026 | `prueba-de-diseno-2026-12-02.md`, sección 4.4 |

## 7. Lo no confirmado

- **La sintaxis exacta de Sync Streams** con el token de Better Auth: falta una
  prueba de punta a punta.
- **El formato de Uniwind desde Terrazzo:** que la función `prepare` arme los
  temas. La mitad de la web quedó probada el 7-dic-2026 en `paquetes/tokens`:
  un solo JSON genera las variables y el tema de Tailwind 4.3.5, y una prueba
  lo compila.
- **Herramientas sin probar:**
  - pdfme en la app sin red;
  - el tipo precompilado de `pg_jsonschema` en Supabase;
  - `typescript-lsp` con TypeScript 7.
- **La licencia de `better-auth/skills`:** el repositorio no trae archivo de
  licencia.
- **Solo vistos en extractos:**
  - los incidentes de skills maliciosas;
  - las fallas de LiquidJS y Handlebars;
  - las reglas 4.2 y 4.8 de Apple;
  - los precios de EAS;
  - las 12 personas por 14 días de Google Play.
- **El comprobante (T1).** Se confirmó en la norma que el QR lleva el valor
  resumen, y se midió que la caja lo calcula sin red. Quedan para un contador:
  si se puede firmar en el servidor después de entregar la boleta, si firmar con
  el certificado del negocio exige ser PSE, y si el CDT gratuito sigue con las
  mismas condiciones. Ver la sección 9 de `comprobante-electronico-2026-12-02.md`.
  Con el camino decidido el 3-dic-2026 (P1), quedan además para Lucode: si
  está inscrito como PSE y si acepta el archivo que arma Coddvisor sin
  cambiarlo.
- **Que SUNAT acepte la boleta del bench:** falta enviarla a su servicio beta.
  Un administrador del repositorio dio el permiso el 3-dic-2026.
- **La caja de la computadora sin internet:** qué SQLite usa la web, qué hace
  si falla al arrancar y cómo imprime por USB. Ver T16 en la sección 8.
- **Skills de terceros:** si un proyecto puede apagar un plugin del ámbito de
  usuario desde su `.claude/settings.json`, y el ahorro real de caveman y
  Ponytail (solo hay cifras de sus autores).

## 8. Qué investigar después

Ordenado por lo que más pesa en el costo o en el riesgo. Cada tema dice cómo se
resuelve.

| # | Tema | Por qué importa | Cómo se resuelve |
|---|---|---|---|
| T1 | Comprobante electrónico: PSE u OSE, costo por documento, firma, QR sin red | Es el costo que manda y puede romper la venta sin red | **Investigado el 2-dic-2026** en `comprobante-electronico-2026-12-02.md`, con normas de SUNAT (Superintendencia Nacional de Aduanas y de Administración Tributaria) leídas y el QR medido. El camino se decidió el 3-dic-2026 (P1). Falta: la consulta al contador, las preguntas a Lucode, el servicio beta de SUNAT y cotizar dos OSE que solo validen |
| T2 | PowerSync en su nube o propio: costos, operación y una prueba de punta a punta con Better Auth y Sync Streams | Es el corazón de la venta sin red | `bench/` con PowerSync propio en Docker y PostgreSQL 17. Para P6, decidida el 3-dic-2026: ver si el acuerdo de protección de datos de PowerSync cubre el plan de su nube |
| T3 | Impresión Bluetooth en Expo: librería ESC/POS (el lenguaje de las tiqueteras) para Android (clásico) e iPhone (BLE o MFi), y modelos de tiqueteras que se venden en el Perú | Sin ticket no hay caja | Repositorios de las librerías, compatibilidad con Expo y una prueba en un aparato real |
| T16 | La caja de computadora sin internet: SQLite en el navegador, tiqueteras USB y lector USB (desde el 3-dic-2026) | La caja es igual en la web y en la app, y las dos venden sin internet. En la computadora la base vive en el navegador: si se borra, se pierden ventas | Lo medido el 30-nov y lo que falta están debajo de esta tabla |
| T4 | Formularios: React Hook Form frente a TanStack Form | El diseño único pide un registro de componentes por tipo de campo, y TanStack Form trae `createFormHook({ fieldComponents })` | **Resuelta el 23-dic-2026: React Hook Form.** Con las reglas dadas una sola vez en Zod, cada tecla vuelve a dibujar solo el campo donde se escribe; TanStack Form lo logra solo con las reglas repartidas campo por campo. El campo de texto del teléfono puede seguir controlado. En la app, TanStack Form pesa 42 KiB menos: se eligió por los dibujos por tecla. Medido en el navegador, en un simulador de iPhone y en un emulador de Android: `../../bench/resultados/formularios.md`. Falta un Android de gama baja, y ninguna tarea lo tiene a su cargo |
| T5 | Tokens: un solo JSON que genere el tema de Tailwind 4 y el de Uniwind con Terrazzo | Es la base del «un componente, un diseño» | **La web, resuelta el 7-dic-2026** en `paquetes/tokens` (Terrazzo 2.11.0 con `@terrazzo/parser` y su complemento de CSS, sin su CLI). Falta el tema de Uniwind, con su prueba, en el mismo paquete |
| T6 | Huecos de React Native Reusables en el teléfono: tabla, calendario, combobox | La app tiene todas las funciones del sistema | Comparar alternativas y medir en un Android de gama baja |
| T7 | Formatos en Hermes, el motor de JavaScript de la app: `Intl.NumberFormat` y fechas en es-PE, e i18next 27 | «S/ 1,234.50» tiene que salir igual en la web y en la app | Prueba en Expo con Android e iOS |
| T8 | Biome: reglas y complementos GritQL para las revisiones automáticas del set | Sin ellas, el diseño único depende de la memoria | Prueba en `bench/` con casos que deben fallar |
| T9 | Storybook 11 con React Native Web, Vite y Uniwind | El catálogo visual de los dos paquetes | **Resuelta el 23-dic-2026: pasa en sus ocho criterios** y el catálogo del teléfono entra en el navegador (D4), con Storybook 11.0.6, React Native Web 0.21.4 y Uniwind 1.14.0: `../../bench/resultados/catalogo-movil.md`. Las esquinas se cambian con la vista abierta. Falta verlo en un aparato, y dos cosas quedan para las tareas de los componentes. De las 564 clases de las recetas, 137 no llegan al teléfono y Uniwind no avisa: lo tiene que cuidar su tarea T12, y a su lista le faltan 79. Y jest-expo ve las clases solo con una preparación, no de fábrica |
| T10 | Búsqueda de productos: FTS5 en el teléfono y `pg_trgm` o búsqueda de texto en PostgreSQL | Vender rápido con miles de productos | Prueba en `bench/` |
| T11 | Compras por foto: lectura de comprobantes (OCR, reconocimiento de texto en imágenes) | Está en el primer alcance | Comparar servicios y librerías, con costo por documento |
| T12 | WhatsApp: el enlace frente a la API, y sus tarifas en el Perú | Recordatorios y envío del comprobante | Documentación y tarifas oficiales de Meta, antes de la ola 4 (P3) |
| T13 | Cobros con Yape, Plin y tarjetas: qué permite cada uno y cómo se registra | «Cobros» es la pantalla que decide | Documentación oficial de cada medio |
| T14 | Copias, recuperación y subida de versión mayor de PostgreSQL con PowerSync (todos los teléfonos vuelven a sincronizar) | Riesgo de operación | Documentación de Supabase y PowerSync |
| T15 | Medir las skills del set con `skill-creator` propias y de terceros traducidas | Una skill sin medir es decoración | Al activarlas; se puede ensayar antes en un repositorio de juguete |

### T16: la caja de computadora sin internet

**Lo decidido el 3-dic-2026.** La caja de la web es la misma que la de la app:
las mismas funciones, reglas y permisos, y vende sin internet. En la
computadora funciona con Chrome o Edge, una tiquetera USB y un lector de
códigos USB. En el navegador del celular no hay caja: se usa la app.

**Una caja, dos pantallas.** Los cálculos de la caja (precios, IGV, cobro y
cierre) viven en el núcleo compartido, no en la app ni en la web. La misma
lista de casos de la caja (por ejemplo: abrir caja, vender, cobrar y cerrar
caja) corre en la app con Maestro y en la web con Playwright. Si un caso pasa
en una y no en la otra, la caja no está lista.

**Lo medido el 30-nov** (`investigacion-stack-2026-11-30.md`, puntos 2 y 3 y
la tabla del contrato de la caja; `bench/sqlite/`). Se midió con el SQLite
oficial 3.54.1 en WebAssembly y su almacén opfs-sahpool, que guarda la base en
el sistema de archivos privado del navegador (OPFS):

- **`preserveOnInitFailure`.** Con las opciones por omisión, un solo error
  pasajero al abrir borró 100 de 100 ventas; con `preserveOnInitFailure: true`
  quedaron las 100 (medido, `bench/sqlite/arranque.mjs`). La opción existe
  desde la 3.54.1 (leído en su código). La caja nunca usa `clearOnInit`. Tras
  un fallo se reintenta con un Worker nuevo o recargando, porque el mismo
  Worker repite el error (leído).
- **Una sola pestaña dueña.** La caja toma un candado exclusivo con Web Locks
  (`navigator.locks.request`). Las demás pestañas dicen «La caja ya está
  abierta en otra ventana». opfs-sahpool ya impide una segunda conexión
  (leído). La prueba con una segunda pestaña y diez recargas rápidas falta
  (sin medir).
- **Una segunda copia.** Cada venta que no subió también se guarda en
  IndexedDB con `durability: 'strict'`. Guardar una venta ahí tarda 1.6 ms, y
  10.4 ms con la CPU (procesador) frenada (medido). La escritura doble, en
  SQLite y en IndexedDB, está sin medir.
- **WAL** (registro de escritura anticipada): cobrar bajó de 219 a 99 ms con la
  CPU a un cuarto (medido).
- **Peso:** el SQLite oficial con su JavaScript son 1,072 KiB crudos y 402 KiB
  comprimidos con brotli (medido, `bench/sqlite/pesos.mjs`). Se baja una vez.

**Lo que falta:**

1. **Qué SQLite usa la web.** PowerSync usa en la web wa-sqlite con
   OPFSCoopSyncVFS, no el SQLite oficial con opfs-sahpool (leído el 30-nov), y
   `preserveOnInitFailure` es del oficial. Falta ver qué hace el de PowerSync
   si falla al arrancar, con la misma prueba de `bench/sqlite/arranque.mjs`.
   Con el diario por omisión, los dos rindieron igual al vender (medido el
   30-nov).
2. **Las tiqueteras USB.** Si imprimen por WebUSB o por Web Serial (las
   conexiones USB y serie del navegador) en Chrome y en Edge, si el navegador
   puede tomar la tiquetera cuando el sistema ya le instaló su controlador
   (sin confirmar), y si el permiso sigue tras recargar. Se prueba con 2 o 3
   modelos USB que se venden en el Perú: 50 tiquetes con logo, tildes, «Ñ» y
   código de barras, y la tiquetera apagada a mitad, como la prueba 3 del
   30-nov.
3. **El lector USB.** Escribe como un teclado. Falta probar que la caja
   distinga un código leído de lo que escribe la persona (sin probar).
4. **La segunda pestaña y las recargas rápidas** en Chrome y en Edge, como la
   prueba 4 del 30-nov.

**Dominios que la red de esta sesión no dejó abrir.** Para pasar los extractos
a «leído», hay que permitirlos en la configuración de red del entorno. Se
aprobó permitir solo estos el 3-dic-2026 (P4); falta cambiar la configuración:

- supabase.com, docs.powersync.com, powersync.com, postgresql.org;
- zod.dev, better-auth.com, tailwindcss.com, biomejs.dev, docs.uniwind.dev;
- w3.org, designtokens.org;
- developers.facebook.com (el 2-dic-2026 ya abrieron www.sunat.gob.pe,
  orientacion.sunat.gob.pe y los PDF de cpe.sunat.gob.pe; las páginas HTML de
  cpe.sunat.gob.pe muestran un control de robots que no se intentó saltar);
- webkit.org, sqlite.org;
- snyk.io, arxiv.org, catonetworks.com.

## 9. Cómo retomar desde otra sesión u otra cuenta

1. **Acceso.** Abrir una sesión de Claude Code sobre el repositorio
   `Coddvisor/coddvisor`. El repositorio es público: cualquiera lo lee. Para
   subir cambios, la cuenta de GitHub conectada a esa cuenta de Claude necesita
   permiso de escritura.
2. **Traer esta rama y trabajar desde ella:**

   ```bash
   git fetch origin claude/brave-bohr-bha9ff
   ```

   ```bash
   git checkout -b <rama-de-la-nueva-sesion> FETCH_HEAD
   ```

3. **Leer** esta página y después solo el documento del tema que se va a seguir.
   Para ver el estado de un vistazo: escribir «Consultar stack» o «Consultar
   Skills» en la sesión.
4. **Repetir una medición:** `cd bench && npm install` y la orden de
   `bench/LEEME.md`. Hace falta Node 22 o superior.
5. **Guardar** lo nuevo en `arquitectura/research_notes/` con la fecha en el
   nombre. Actualizar esta página: la tabla de documentos, las decisiones y lo
   que se investigó de la sección 8.

**Un pedido para pegar en la sesión nueva:**

```text
Vamos a seguir la investigación de herramientas para desarrollar Coddvisor.
Todavía no se construye nada. Trae la rama claude/brave-bohr-bha9ff y lee
primero arquitectura/research_notes/investigacion-del-stack-indice.md: ahí
están las reglas, el estado, las decisiones pendientes y los temas por
investigar. No toques sistema/ ni arquitectura/bases/. Escribe en español, con
frases cortas, y explica cada sigla la primera vez. Sigue con el tema <T1, T2...>.
Al terminar, guarda el resultado en arquitectura/research_notes/, actualiza el
índice y sube la rama.
```
