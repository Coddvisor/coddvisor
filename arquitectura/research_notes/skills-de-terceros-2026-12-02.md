# Skills de terceros: agents-inc, Grill me, Ponytail, caveman y apple-design

Investigación del 2-dic-2026, rama `claude/brave-bohr-bha9ff`. Responde a un
pedido del fundador: ver si conviene usar `npx agents-inc@latest init` para
encontrar más skills, si conviene guardarlas en el repositorio, y revisar otras
skills de terceros muy usadas: Grill me, Ponytail, caveman y appledesign.

Sigue a `skills-y-agentes-2026-12-01.md`, que ya revisó las skills oficiales de
cada librería y dejó una lista de revisión antes de instalar (sección 2). Esta
nota aplica esa lista a las cinco herramientas nuevas. El índice de toda la
investigación es
[`investigacion-del-stack-indice.md`](investigacion-del-stack-indice.md).

**Cómo se revisó.** Ninguna herramienta se ejecutó. Se leyeron sus archivos en
GitHub y, en el caso de agents-inc, el paquete publicado en npm (el registro de
paquetes de JavaScript), sin instalarlo.

**Niveles de evidencia.**
- **Leído:** se abrió el archivo en el repositorio o en el paquete.
- **Extracto:** lo dice el README (la portada del repositorio) o un buscador;
  no se comprobó.
- **Estimado:** cálculo propio, con sus supuestos.
- **Sin confirmar:** no hay fuente.

## Siglas y términos

- **Skill:** receta en un archivo `SKILL.md` que el asistente lee cuando la
  tarea la pide.
- **Plugin:** paquete que instala skills, subagentes y **ganchos** juntos.
- **Gancho (hook):** orden que el asistente corre solo, por ejemplo al abrir
  cada sesión o antes de cada mensaje. Es código que corre en la máquina.
- **Ámbito de usuario:** lo instalado en `~/.claude`. Vale para todos los
  proyectos de esa persona. **Ámbito de proyecto:** lo guardado en el
  repositorio. Vale para toda persona y toda sesión que lo abra.
- **CLI:** interfaz de línea de órdenes, un programa que se usa desde la
  terminal.
- **MIT y Apache-2.0:** licencias de código abierto. Permiten copiar y adaptar
  si se conserva el aviso de autor.
- **HIG:** Human Interface Guidelines, las guías de diseño de Apple.
- **YAGNI:** «no lo vas a necesitar», la idea de no escribir nada que nadie
  pidió.

## 1. Veredicto

**Criterio del fundador (2-dic-2026).** Las skills de terceros sí entran al
repositorio. Si hace falta, se traducen al español y **conservan su nombre en
inglés**. No se descartan por estar en inglés ni por traer algo que choca: lo
que choca se ajusta al traducir y se anota. La sección 7 dice cómo.

| Herramienta | Veredicto | Qué se ajusta |
|---|---|---|
| agents-inc (`npx agents-inc@latest init`) | **No usar la herramienta para instalar.** Su catálogo sí se hojea en GitHub y lo útil se trae como cualquier otra skill | Es un instalador, no una skill. Instala en todos tus proyectos, siempre la última versión y sin poder fijarla |
| `grill-me` y `grilling` (mattpocock/skills) | **Usar traducidas** | Buscan primero en las bases y en D1 a D34. Lo decidido va al glosario y a las decisiones que ya existen. `grill-with-docs` no se trae: crea un glosario aparte, en inglés |
| `ponytail` | **Usar traducida, sin sus ganchos** | Se reescriben las tres reglas que chocan con «nada fijo», la personalización y el dinero |
| `caveman` | **Usar traducida, solo a pedido y sin ganchos** | Sirve para respuestas cortas en el chat. No se traen `caveman-compress` ni sus ganchos: reescriben `CLAUDE.md` y se meten en los subagentes |
| `apple-design` | **Usar traducida, sin las 123 páginas de Apple** | Enlaza a cada página de Apple en vez de copiarla. Sin el papel de «estudio con punto de vista propio». Solo para la app de iPhone, desde F4, y 04 manda |

Las skills oficiales de la nota del 1-dic (Expo, PowerSync, Hono, shadcn y las
demás) siguen igual: se usan con versión fija. Son técnicas y su equipo las
actualiza con cada versión de la librería, así que pueden quedar en inglés.

Más candidatas de la comunidad, con su veredicto: sección 9. Todas juntas se
ven con «Consultar Skills» (sección 7).

## 2. agents-inc

### Qué es (leído)

| Dato | Valor |
|---|---|
| Paquete | `agents-inc` 0.177.0, publicado el 3-nov-2026, licencia MIT |
| Ritmo | 37 versiones entre el 31-jul y el 3-nov-2026 |
| Quién lo mantiene | Una sola persona |
| Repositorio de la CLI | 8 estrellas y 0 copias (forks). Último cambio: 15-nov-2026 |
| Catálogo `agents-inc/skills` | 28 estrellas, 476 archivos `SKILL.md`, 372 identificadores. Dice tener más de 200 skills. Último cambio: 27-oct-2026 |

### Qué hace `init` (leído en el paquete)

1. Abre un editor web en `agentsinc.sh/editor` para elegir skills. También
   acepta un identificador con `--from`.
2. Consulta `api.agentsinc.sh`.
3. Baja las skills con giget (un programa que copia carpetas de GitHub).
4. Corre `claude plugin marketplace add` y `claude plugin install` por su
   cuenta.
5. Escribe en `settings.json`.

**Por omisión instala como plugin y en ámbito de usuario**: vale para todos los
proyectos de la máquina, no solo para Coddvisor. `update` mueve todo a la
versión más nueva; no hay forma de fijar una. No tiene un script que corra al
instalar el paquete y no encontré envío de estadísticas.

### Por qué no conviene

- **Va contra dos reglas ya tomadas.** El stack pide esperar 7 días antes de
  usar una versión nueva (`minimumReleaseAge`) y fijar cada versión. `@latest`
  hace lo contrario, en un paquete que publicó 37 versiones en tres meses.
- **Rompe la lista de revisión.** El punto 1 pide el repositorio del
  proveedor. agents-inc es un intermediario: copia y reescribe skills de
  otros.
- **Sus skills de nuestro stack están detrás de las oficiales** (leído en su
  catálogo):
  - la de Drizzle supone Neon como base, no Supabase;
  - la de PowerSync enseña «sync rules» y «buckets», no Sync Streams, que es lo
    que eligió el stack;
  - la de Hono repite lo que trae la skill oficial de Hono;
  - no tiene skill de Uniwind.
- **Para analizar skills no hace falta correrla.** El catálogo está completo en
  GitHub. Leerlo ahí no instala nada.

**Si alguien quiere probarla igual:** en una carpeta de juguete, con un `HOME`
temporal y una versión fija (`npx agents-inc@0.177.0`). Nunca sobre la carpeta
de Coddvisor.

## 3. Grill me

### Qué es (leído)

Está en `mattpocock/skills`: licencia MIT, unas 337,600 estrellas, último
cambio el 30-nov-2026. El repositorio trae unas 40 skills.

- **`grill-me`** solo se llama a mano (`disable-model-invocation: true`) y
  carga `grilling`.
- **`grilling`** es una sola instrucción, sin scripts:
  - entrevista a la persona por rondas sobre el árbol de decisiones de un plan;
  - en cada ronda hace unas pocas preguntas numeradas, cada una con la
    respuesta que recomienda;
  - los datos que se pueden averiguar los busca un subagente; a la persona
    solo le pregunta lo que decide ella.
- **`grill-with-docs`** hace lo mismo y además llama a `domain-modeling`. Esta
  escribe `GLOSSARY.md` y decisiones en `docs/adr/`, en inglés.

### Veredicto

**Usar traducidas `grill-me` y `grilling`.** La idea encaja con cómo trabaja el
fundador: decide él, con una recomendación por pregunta. La traducción ajusta
tres cosas:
- busca primero en las bases y en D1 a D34, y pregunta solo lo que no está;
- cada pregunta trae 2 o 3 opciones con lo que se gana y lo que se paga, y una
  recomendación;
- lo decidido va a donde ya vive cada cosa (el glosario o una decisión nueva),
  nunca a un `GLOSSARY.md` aparte.

`grill-with-docs` y `domain-modeling` no se traen: escriben un glosario y
decisiones en inglés que duplican los nuestros. Lo que aportan (anotar lo
decidido) ya queda en el tercer punto.

La carpeta lleva el aviso de la licencia MIT del original.

**Otras skills del mismo repositorio** (leídas por encima):
- `tdd` y `diagnosing-bugs` son buenas y candidatas a traducir. Al hacerlo,
  `GLOSSARY.md` y los ADR (registros de decisiones de arquitectura) se cambian
  por nuestro glosario y D1 a D34. Se superponen con `revision-adversaria` y
  con el método de pruebas primero: antes de traerlas, ver el catálogo
  («Consultar Skills»).
- `to-spec`, `to-tickets` y `triage` publican en un gestor de tareas: Coddvisor
  no lo usa.
- `git-guardrails-claude-code` bloquea órdenes peligrosas de git con un gancho.
  El `.claude/settings.json` del repositorio ya bloquea las más graves (unir a
  `main`, borrar protecciones).

## 4. Ponytail

### Qué es (leído)

`DietrichGebert/ponytail`: licencia MIT, unas 203,400 estrellas, último cambio
el 22-nov-2026. Plugin 5.3.3, con 6 skills. Su lema: «el mejor código es el que
nunca se escribe».

**La regla central** pide tomar la primera opción que sirva, en este orden:

1. ¿Hace falta?
2. ¿Ya existe en el código del proyecto?
3. ¿Lo trae el lenguaje o la plataforma?
4. ¿Lo trae una dependencia ya instalada?
5. ¿Cabe en una línea clara?
6. Si no, el mínimo código que funcione.

Nunca recorta la validación, el manejo de errores que evita perder datos, la
seguridad ni la accesibilidad. Su propia prueba dice que el código queda en
cerca del 52 % de las líneas (extracto: no se midió aquí).

**Sus ganchos** (leído):
- **Al abrir cada sesión:**
  - guarda un archivo de estado en `~/.claude`;
  - inyecta sus reglas;
  - corre un script que hace un mapa del código, con un límite de 3 segundos;
  - si no hay línea de estado configurada, le pide al asistente que la
    configure en `~/.claude/settings.json`.
- **Al empezar cada subagente:** inyecta sus reglas también ahí.
- **Antes de cada mensaje:** revisa si la persona cambió de nivel.
- **Un módulo de registro**, prendido por omisión: después de cada turno anota
  costo, tiempo, tokens y el nombre de la tarea en
  `~/.config/ponytail/band/<proyecto>.csv`. Puede enviarlo a una dirección web,
  pero eso viene apagado.

### Dónde choca con Coddvisor

| Regla de Ponytail | Regla de Coddvisor | Qué pasaría |
|---|---|---|
| «Nada de opciones, configuración ni código "para después" que nadie pidió» | **Nada fijo en el código** y «todo se piensa para crecer» | El asistente escribiría una tasa o un texto a mano porque «nadie pidió que fuera configurable» |
| «Omita funciones, opciones y flexibilidad que nadie pidió» | Personalización por capas (D2): el código declara qué se puede cambiar | Recortaría justo las capas de personalización |
| «Mantenga los valores en la forma que ya da la plataforma» | El dinero va con dinero.js o como texto exacto, nunca como `number` | Usaría `number` para importes: `1.10 + 2.20` da `3.3000000000000003` (medido el 1-dic) |
| Gancho en cada subagente | Los 8 subagentes del set revisan con sus propias reglas | El nivel `ultra` pondría en duda el pedido dentro de un revisor |

### Veredicto

**Usar traducida como `ponytail`, sin el plugin ni sus ganchos.** Se trae solo
`skills/ponytail/SKILL.md`, en español. Al traducir cambian tres reglas:

| Dice el original | Dice la traducción |
|---|---|
| «Nada de opciones ni configuración que nadie pidió» | Nada que nadie pidió, **salvo lo que piden las bases**: un valor que puede variar por cliente, país, rubro, plan o fecha va como dato, aunque la persona no lo diga |
| «Omita la flexibilidad que nadie pidió» | Igual, salvo las capas de personalización que declara cada módulo (D2) |
| «Mantenga los valores en la forma que da la plataforma» | Salvo el dinero: siempre dinero.js o texto exacto, nunca `number` |

Tampoco se trae el nivel `ultra` para los subagentes de revisión. Las reglas que
más sirven quedan tal cual:

1. Antes de escribir, buscar si ya existe en el proyecto y usarlo como lo usa
   el código vecino.
2. Después, lo que trae el lenguaje o una dependencia ya instalada.
3. No sumar una dependencia por pocas líneas.
4. Al corregir un error, buscar a todos los que llaman a esa función y
   arreglar la causa una sola vez.
5. Un atajo con un límite conocido lleva un comentario: `atajo: <el límite>,
   <cuándo cambiarlo>`.
6. Lógica nueva de dinero, permisos o un analizador lleva al menos una prueba
   pequeña.
7. Entre dos opciones del mismo tamaño, la que acierta en los casos límite.

## 5. caveman

### Qué es (leído)

`JuliusBrussee/caveman`: licencia **Apache-2.0** (un buscador decía MIT; el
repositorio dice Apache), unas 124,400 estrellas, último cambio el
1-dic-2026. Plugin 5.1.0 con 28 skills.

- **La skill `caveman`** pide respuestas muy cortas, sin artículos ni relleno,
  hasta que la persona la apague. Mantiene el idioma de la persona. No se
  aplica a lo que se guarda: código, documentos y mensajes de cambio.
- **Sus ganchos** corren al abrir la sesión, al empezar cada subagente, antes
  de cada mensaje y al cerrar. Leen y escriben `~/.claude` y
  `~/.config/caveman/config.json`, corren otros programas y llevan
  estadísticas.
- **`caveman-compress`** reescribe archivos de memoria como `CLAUDE.md` en
  estilo comprimido. Para eso manda el texto al proveedor del modelo.

### Cuánto ahorra

- Su README dice que en una prueba A/B bajó la salida un 8.5 % (extracto).
- La regla suma de 1,000 a 1,500 tokens de entrada en cada sesión (extracto).
- **Estimado:** en esta investigación, la mayor parte del consumo es leer
  documentos y normas, no la respuesta. Un 8.5 % de la salida es poco frente a
  eso. La cuenta solo cambiaría con sesiones de muchas respuestas cortas.

### Veredicto

**Usar traducida `caveman`, solo la skill y a pedido.** Quien quiera respuestas
cortas en el chat la llama con `/caveman`; no se prende sola.

No se traen:
- **sus ganchos:** llegan a los subagentes, y los revisores del set tienen que
  explicar cada hallazgo con una prueba. En fragmentos se entienden peor;
- **`caveman-compress`:** reescribe `CLAUDE.md` y las bases, que están escritos
  para que los lea una persona.

La traducción suma una regla: nunca se aplica a lo que lee el dueño del
negocio ni a los documentos del repositorio. El ahorro es poco (ver arriba): es
una comodidad, no una forma de gastar menos.

## 6. apple-design

### Qué es (leído)

`dickwu/apple-design-skill`: licencia MIT, unas 4,650 estrellas, último cambio
el 27-nov-2026. Un solo `SKILL.md` de 425 líneas, más una carpeta
`references/` con 123 páginas de las HIG «sacadas de developer.apple.com» y un
script que las vuelve a bajar. No tiene ganchos.

Revisa un diseño en cinco pasos, de los cuales los dos primeros pesan más:
1. **Accesibilidad:** texto que crece con el ajuste del teléfono, contraste de
   4.5 a 1, botones de 44 por 44 puntos, nada dicho solo con color.
2. **Convenciones de iPhone y Mac:** barra de pestañas, hojas, búsqueda,
   zonas seguras de la pantalla.

Antes de citar una regla, abre el archivo y la copia textual.

Hay otras versiones, como `raintree-technology/apple-hig-skills` (ahora
hig-doctor, 162 estrellas) y copias en directorios. No se revisaron a fondo.

### Veredicto

**Usar traducida como `apple-design`, con tres cambios:**
- **Sin la carpeta `references/hig/`.** Las 123 páginas son contenido de Apple.
  La licencia MIT del repositorio cubre el código de su autor, no ese texto
  (sin confirmar con un abogado). Coddvisor es un repositorio público:
  guardarlas sería volver a publicarlas. En su lugar, la tabla de páginas
  enlaza a cada una en developer.apple.com y la skill la abre al revisar. Las
  guías propias del autor (`cross-platform.md`, `code-audit.md`) sí se
  traducen.
- **Sin el papel de estudio con punto de vista propio.** La skill se presenta
  como «el líder de diseño de un estudio cuyos clientes pagan por un punto de
  vista». Es lo que hizo descartar `frontend-design`: Coddvisor ya tiene su
  marca (cobalto, ámbar, el gato) y la vara de 04, que manda cuando choca.
  Ese descarte está en revisión desde el 2-dic-2026: ver
  `prueba-de-diseno-2026-12-02.md`.
- **Solo para la app de iPhone, desde F4.** 04 diseña para un Android modesto,
  y la propia skill dice que a una app de Android solo le aplican los
  principios generales. Sus reglas de accesibilidad (texto que crece,
  contraste de 4.5 a 1, botones de 44 puntos) sí sirven en todas partes.

## 7. Cómo entran las skills de terceros

**Decidido por el fundador el 2-dic-2026:** las de terceros sí entran. Si hace
falta, se traducen al español y conservan su nombre en inglés.

**Cuándo se traduce.**
- **Se traducen** las de método (planificar, revisar, depurar, escribir) y las
  que tocan lo que ve la persona: textos, pantallas, diseño. Son las que más
  chocan con el idioma, el trato de usted y «nada fijo».
- **Pueden quedar en inglés** las técnicas de una librería (Expo, Hono,
  PowerSync). Su equipo las actualiza con cada versión: traducirlas obligaría a
  traducir cada actualización.

**Cómo se guarda cada una** (propuesta):
- en `.claude/skills/<nombre-original>/`, con el mismo `name:` del original;
- con un archivo `ORIGEN.md`: repositorio, commit, licencia, fecha de la
  revisión y qué se cambió al traducir;
- con el aviso de licencia del original (MIT y Apache-2.0 lo piden);
- sin ganchos ni scripts, salvo que el fundador los apruebe después de pasar la
  lista de revisión;
- cuando el original cambia, se compara con el commit de `ORIGEN.md` y se
  traduce solo la diferencia.

**Antes de agregar una, mirar el catálogo.** «Consultar Skills» arma una página
con todas las skills del repositorio y las candidatas, lo que hace cada una y
con cuáles se superpone. Sirve para decidir si se agrega sin más o si
reemplaza a otra. Los datos de las candidatas viven en
`arquitectura/consultas/catalogo-skills.json`.

**Sobre los plugins personales.** Lo que cada persona instale en su máquina
vale también cuando abre Coddvisor. La regla que propongo: mientras se trabaja
en Coddvisor, ningún plugin personal con ganchos que inyecten reglas en cada
sesión o en los subagentes. Claude Code parece permitir apagar un plugin solo
para un proyecto desde su `.claude/settings.json` (sin confirmar: falta
probarlo).

## 8. Decisiones para el fundador

**D6. Criterio para las skills de terceros.** **Tomada** por el fundador el
2-dic-2026: entran, traducidas al español cuando haga falta y con su nombre en
inglés (sección 7).

**D7. Traer `grill-me` traducida.** Reemplaza la idea anterior de escribir una
skill propia llamada `entrevista`.
- **A (recomendada):** sí, en el set propuesto, para activarla con el resto en
  F0.
- **B:** no; las preguntas las hace cada sesión como hoy, sin método fijo.

**D8. Plugins personales con ganchos.** Si se permite usarlos mientras se
trabaja en Coddvisor.
- **A (recomendada):** no, salvo los que el fundador apruebe y queden escritos.
- **B:** sí, cada persona decide. Más libertad, pero las sesiones y los
  revisores dejan de comportarse igual para todos.

## 9. Más candidatas de la comunidad

A pedido del fundador se buscaron más skills muy usadas: repositorios con
muchas estrellas y cambios recientes. Dos subagentes las leyeron en GitHub, sin
instalar ni ejecutar nada: uno las de método y proceso, otro las de librerías,
diseño, accesibilidad y base de datos. Revisaron 28 repositorios y 37 skills.
Las estrellas, la licencia y la fecha de cada repositorio se volvieron a
comprobar aquí con `gh api` (leído). Lo que dicen de cada skill es lectura de
los subagentes: se abrieron los `SKILL.md` principales, no todos los archivos.

Cada una tiene su ficha en «Consultar Skills». Aquí van las que más importan.

**Para traer** (usar, o usar traducida):

| Skill | Repositorio | Por qué |
|---|---|---|
| `skill-inspector` | NVIDIA/SkillSpector, 28,500 estrellas, Apache-2.0 | Decide si una skill de terceros es segura, revisando la versión fijada. Es el proceso de esta nota hecho skill. Se superpone con `skill-scanner`: elegir una |
| `security-audit` | cloudflare/security-audit-skill, 81,500, MIT | Auditoría de seguridad con una guía de aislamiento entre negocios, que calza con `tenant_id` y la seguridad por fila. Escribe sus informes fuera del repositorio |
| `zod` | anivar/zod-skill, 25, MIT | Unas 30 reglas de Zod 4 con ejemplos que se compilan contra la versión 4.6.7. Un solo autor: fijar el commit |
| `doubt-driven-development` | addyosmani/agent-skills, 122,000, MIT | Cada decisión importante pasa por un revisor sin contexto que intenta refutarla. Corta y sin ganchos |
| `documentation-and-adrs` | ídem | Registra decisiones y caza documentos desactualizados. Pide respetar la forma que ya existe: D1 a D34 |
| `property-based-testing` | trailofbits/skills, 8,600, **CC-BY-SA-4.0** | Pruebas por propiedades para dinero, redondeos y sincronización. Su licencia obliga a que la traducción siga con CC-BY-SA |
| `core-web-vitals` | addyosmani/web-quality-skills, 3,200, MIT | Rendimiento de la web medido, para teléfonos modestos y red lenta |

**Para adaptar** (se toma la idea con cambios de fondo):
- **Base de datos:** `postgres-database-migration` (timescale/pg-aiguide) trae
  una tabla de qué bloquea cada cambio de la base; hay que quitarle los
  `rollback`, porque aquí las migraciones solo agregan.
  `drizzle-migration-conflict` resuelve choques de migraciones entre ramas, lo
  que va a pasar con varias sesiones en paralelo; hay que amarrarla a BD-15.
- **Accesibilidad:** `mobile-accessibility` (Community-Access) es la única
  seria para React Native y Expo. Se trae solo la skill, sin su plugin, que
  frena toda edición. `accessibility` (addyosmani) sirve para la web.
- **Textos y pantallas:** `ux-writing`, `form-design` y `humanizer`, reescritas
  en español peruano y de usted.
- **Revisión y seguridad:** `differential-review` y `silent-failure-hunter`
  como ideas para 06 y para los subagentes; `guard` (gstack) como modelo de un
  gancho propio que bloquee `DELETE` o `DROP` en migraciones y editar una
  migración aceptada.
- **Método:** `spec-driven-development`, `egm-review` y `planning-with-files`,
  esta última con los planes en archivos `*.local.md`.

**No usar o solo referencia**, con su razón principal:
- `claude-mem`: graba todo lo que hace el asistente, llaves incluidas, fuera
  del repositorio.
- `verification-loop` (ECC): `npm run verificar` ya lo cubre, y el plugin
  trae decenas de ganchos.
- `impeccable`: empuja una identidad visual propia y además baja un programa a
  tu carpeta personal.
- `react-native-vision-camera` (margelo): buena, pero el repositorio no tiene
  licencia; solo se puede leer.
- `review` (gstack) y `security-guidance`: corren scripts o llamadas de pago en
  cada turno.

**En prueba desde el 2-dic-2026:** `frontend-design`, `design-taste-frontend`
y `refactoring-ui`. El fundador pidió no descartarlas tan rápido y probar si su
estética gusta más que la actual. La prueba y sus mediciones están en
`prueba-de-diseno-2026-12-02.md`. Ahí también se corrigió un dato: la licencia
de `refactoring-ui` es MIT, y su texto no copia el libro del que salen sus
reglas.

**Hallazgos que no hace falta volver a buscar:**
- No hay skills oficiales para usar Drizzle, Tailwind, React Hook Form ni
  Zustand. Zod, Vitest y React tienen `.claude/skills`, pero son para quien
  contribuye a esas librerías, no para quien las usa.
- Tres licencias piden cuidado: CC-BY-SA en trailofbits (la traducción hereda
  la licencia), ninguna en margelo (no se copia) y propietaria en
  `claude-security` de Anthropic (no se copia ni se traduce).
- Varias cifras de estrellas parecen infladas: repositorios de pocos meses con
  más de 100,000. Se anotan como las da GitHub; no prueban calidad.

## 10. Lo no confirmado

- Si la licencia MIT de `dickwu/apple-design-skill` permite redistribuir el
  texto de Apple. Lo prudente es suponer que no.
- Si un proyecto puede apagar un plugin del ámbito de usuario desde su
  `.claude/settings.json`.
- El ahorro real de caveman y de Ponytail: solo sus propias cifras (extracto).
- Las cifras de estrellas son las que dio GitHub el 2-dic-2026. Que un
  repositorio tenga muchas estrellas no prueba que sus skills sean seguras ni
  buenas.

## 11. Fuentes

Todas leídas el 2-dic-2026.

- Los 28 repositorios de la sección 9: metadatos con `gh api` y los
  `SKILL.md` principales, leídos por dos subagentes. La lista completa, con
  repositorio y licencia, está en `arquitectura/consultas/catalogo-skills.json`.

- Paquete `agents-inc` 0.177.0 en npm (archivo `.tgz` descargado y leído sin
  instalar) y los repositorios `agents-inc/cli` y `agents-inc/skills`.
- `mattpocock/skills`: `skills/productivity/grill-me`, `grilling`,
  `skills/engineering/grill-with-docs`, `domain-modeling`, `tdd`,
  `diagnosing-bugs`, `to-spec`, `skills/productivity/handoff` y
  `skills/misc/git-guardrails-claude-code`.
- `DietrichGebert/ponytail`: `.claude-plugin/plugin.json`,
  `skills/ponytail/SKILL.md`, `hooks/claude-codex-hooks.json`,
  `hooks/claude-band.json`, `hooks/ponytail-activate.js`,
  `hooks/ponytail-runtime.js` y `hooks/band/metrics.ts`.
- `JuliusBrussee/caveman`: el plugin, sus ganchos (`caveman-activate.js`,
  `caveman-mode-tracker.js`, `caveman-stats.js`), la skill `caveman` y
  `caveman-compress`.
- `dickwu/apple-design-skill`: `SKILL.md`, `README.md` y la lista de archivos.
- `skills-y-agentes-2026-12-01.md`, sección 2: la lista de revisión.
- `arquitectura/bases/04-experiencia.md`: para quién se diseña y EX-02.
