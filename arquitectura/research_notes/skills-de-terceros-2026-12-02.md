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

| Herramienta | Veredicto | La razón principal |
|---|---|---|
| `npx agents-inc@latest init` | **No usarla.** Su catálogo se puede hojear en GitHub sin correr nada | Instala en todos tus proyectos y siempre la versión más nueva. Lo mantiene una sola persona. Sus skills de este stack están desactualizadas |
| Grill me (`mattpocock/skills`) | **No instalarla. Escribir una skill propia en español** a partir de su idea | La idea es buena y corta. Pero la versión con documentos escribe un glosario y decisiones en inglés que chocan con los nuestros |
| Ponytail | **No instalarla. Tomar 7 reglas** para el set propio | Bien hecha, pero tres reglas suyas chocan con «nada fijo» y con la personalización. Sus ganchos corren en cada sesión y guardan un registro en la máquina |
| caveman | **No usarla en Coddvisor** | Ahorra poco: el 8.5 % de la salida, según su propio README. Sus ganchos se meten también en los subagentes de revisión. Su compresor reescribe `CLAUDE.md` |
| apple-design (`dickwu/apple-design-skill`) | **No guardarla en el repositorio. Uso personal solo para la app de iPhone, en F4** | Copia 123 páginas del sitio de Apple: el repositorio es público y no debe redistribuirlas. Además, su revisor busca darle al diseño «un punto de vista propio», y Coddvisor ya tiene su marca |

En una frase: **ninguna de las cinco entra al repositorio tal cual.** Dos ideas
sí entran, reescritas por nosotros: las entrevistas de Grill me y las reglas de
reutilizar de Ponytail. La sección 7 propone el criterio general.

Esto no cambia la lista de skills oficiales de la nota del 1-dic (Expo,
PowerSync, Hono, shadcn y las demás). Esas siguen recomendadas: las escribe el
mismo equipo que hace la librería.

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

La idea encaja con cómo trabaja el fundador: decide él, con una recomendación
por pregunta. Pero no conviene instalarla:

- **`grill-with-docs` choca con el repositorio.** Coddvisor ya tiene su
  glosario y sus decisiones D1 a D34. Una skill que crea otro glosario en
  inglés duplica la fuente de verdad.
- **`grilling` sola es corta.** Reescribirla cuesta menos que mantener un
  plugin.

**Qué hacer:** una skill propia, por ejemplo `entrevista`, en
`arquitectura/propuestas/set-de-desarrollo/skills/`. Toma el método de
`grilling` y le suma lo nuestro:
- escribe en español y con frases cortas;
- busca primero en las bases y en D1 a D34, y pregunta solo lo que no está;
- cada pregunta trae 2 o 3 opciones con lo que se gana y lo que se paga, y una
  recomendación;
- lo decidido va a donde ya vive cada cosa (el glosario o una decisión nueva),
  nunca a un archivo aparte.

Como es una adaptación, la carpeta lleva el aviso de la licencia MIT del
original.

**Otras skills del mismo repositorio** (leídas por encima):
- `tdd` y `diagnosing-bugs` son buenas, pero también buscan `GLOSSARY.md` y
  ADR (registros de decisiones de arquitectura) en inglés. Las ideas útiles
  ya están en la skill `revision-adversaria` y en el método de pruebas primero
  del set.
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

No instalar el plugin. **Tomar estas 7 reglas** para el `CLAUDE.md` del set o
para la skill `modulo`. Ninguna choca con las bases:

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

Y una precisión que Ponytail no tiene: **«lo que nadie pidió» no incluye lo
que piden las bases.** Volver configurable un valor es parte del pedido, aunque
la persona no lo diga.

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

No usarla en Coddvisor, ni en el repositorio ni en la máquina de quien trabaja
en él:

- **Sus ganchos llegan a los subagentes.** Los revisores del set tienen que
  explicar cada hallazgo con una prueba. Un revisor que responde en
  fragmentos se entiende peor.
- **`caveman-compress` choca con las reglas.** `CLAUDE.md` y las bases están
  escritos para que los lea una persona: español, frases completas, trato de
  usted. Comprimirlos los rompe.
- **El fundador ya pidió lo que caveman busca:** frases cortas y un veredicto
  directo. Eso ya está en las reglas de la investigación y en EX-02.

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

### Por qué no va al repositorio

- **Redistribuye texto de Apple.** Las 123 páginas son contenido de Apple. La
  licencia MIT del repositorio cubre el código de su autor, no ese texto (sin
  confirmar con un abogado). Coddvisor es un repositorio público: guardarlas
  sería volver a publicarlas.
- **Empuja una identidad propia.** La skill se presenta como «el líder de
  diseño de un estudio cuyos clientes pagan por un punto de vista». Es el
  mismo problema que hizo descartar `frontend-design`: Coddvisor ya tiene su
  marca (cobalto, ámbar, el gato) y la vara de 04.
- **Cubre la parte menor del público.** 04 diseña para un Android modesto. La
  propia skill dice que a una app solo para Android le aplica únicamente los
  principios generales.

### Para qué sí sirve

Para revisar la app de iPhone en F4, en ámbito de usuario, con dos límites:
- solo los pasos de accesibilidad y de convenciones de iPhone;
- 04 manda cuando choca.

Lo que importa de ella ya cabe en el subagente `revisor-de-pantallas` del set:
cinco o seis convenciones de iPhone, cada una con su enlace a la página de
Apple, sin copiar el texto.

## 7. Qué se guarda en el repositorio: el criterio

Es una decisión estratégica: afecta a toda persona y toda sesión que trabaje en
Coddvisor.

**A. Propias en español más oficiales fijadas; lo comunitario se reescribe
(recomendada).**
- En el repositorio entran solo dos tipos de skill:
  - las propias, en español;
  - las oficiales de cada librería, copiadas en una versión fija, con un
    archivo que dice de dónde salieron, en qué versión, con qué licencia y
    cuándo se revisaron.
- De las skills comunitarias se toma la idea y se escribe una propia, con el
  aviso de licencia cuando se adapta texto (Grill me y Ponytail).
- Nada con ganchos entra al proyecto sin pasar la lista de revisión y la
  aprobación del fundador.
- **Se gana:** una sola voz y una sola fuente de verdad. Lo que se guarda en el
  repositorio público se revisó. Nada corre sin que se sepa.
- **Se paga:** hay que escribir y medir las skills propias (T15). Las mejoras de
  los autores originales no llegan solas: se miran a mano cada cierto tiempo.

**B. Instalar también las comunitarias como plugins del proyecto, con versión
fija.**
- **Se gana:** menos trabajo propio. Las mejoras de los autores llegan al
  subir la versión.
- **Se paga:** sus ganchos corren en cada sesión de cada persona, también en la
  nube. Hablan en inglés y chocan con «nada fijo» y con el glosario. Cada
  actualización hay que volver a revisarla.

**C. Nada de terceros, ni siquiera las oficiales.**
- **Se gana:** control total.
- **Se paga:** se pierden las skills de Expo, PowerSync o Hono, que su propio
  equipo actualiza con cada versión de la librería. Es más trabajo y más
  riesgo de quedar atrás.

**La falta de certeza no justifica esperar.** El criterio A se puede decidir
hoy. Lo que queda abierto (cuánto rinden las skills propias) se mide con T15 al
activar el set.

**Sobre los plugins personales.** Lo que cada persona instale en su máquina
vale también cuando abre Coddvisor. La regla que propongo: mientras se trabaja
en Coddvisor, ningún plugin personal con ganchos que inyecten reglas en cada
sesión o en los subagentes. Claude Code parece permitir apagar un plugin solo
para un proyecto desde su `.claude/settings.json` (sin confirmar: falta
probarlo).

## 8. Decisiones para el fundador

**D6. Criterio para guardar skills en el repositorio.** Opciones en la
sección 7. Recomendada: A.

**D7. Skill `entrevista`.** Sumar al set una skill propia que entreviste antes
de construir, adaptada de `grilling`.
- **A (recomendada):** sí, en el set propuesto, para activarla con el resto en
  F0.
- **B:** no; las preguntas las hace cada sesión como hoy, sin método fijo.

**D8. Plugins personales con ganchos.** Si se permite usarlos mientras se
trabaja en Coddvisor.
- **A (recomendada):** no, salvo los que el fundador apruebe y queden escritos.
- **B:** sí, cada persona decide. Más libertad, pero las sesiones y los
  revisores dejan de comportarse igual para todos.

## 9. Lo no confirmado

- Si la licencia MIT de `dickwu/apple-design-skill` permite redistribuir el
  texto de Apple. Lo prudente es suponer que no.
- Si un proyecto puede apagar un plugin del ámbito de usuario desde su
  `.claude/settings.json`.
- El ahorro real de caveman y de Ponytail: solo sus propias cifras (extracto).
- Las cifras de estrellas son las que dio GitHub el 2-dic-2026. Que un
  repositorio tenga muchas estrellas no prueba que sus skills sean seguras ni
  buenas.

## 10. Fuentes

Todas leídas el 2-dic-2026.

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
