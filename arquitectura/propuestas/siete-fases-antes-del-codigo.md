# Propuesta: las siete fases antes del código

Estado: **diseño aprobado el 8-dic-2026** en la sesión que lo escribió. Las
reglas cambian cuando un administrador une las dos solicitudes que lo
construyen.

## En corto

- En el monorepo nuevo, una función se construye en siete fases, una skill por
  fase: constitución, especificar, aclarar, planear, tareas, implementar y
  validar. El orden viene del desarrollo guiado por especificación (SDD) del
  repositorio público `mouredev/hello-sdd`, adaptado a lo que Coddvisor ya
  tiene.
- Cada skill se adapta a la función que se trabaja: lee sus requerimientos, sus
  módulos y lo ya decidido, y pregunta solo lo que falta, con preguntas de
  opciones (AskUserQuestion).
- Cada fase deja escritas las iniciales de quien la hizo.
- **Es obligatorio.** Una sesión de Claude no puede escribir código en
  `aplicaciones/`, `paquetes/` ni `modulos/` sin un plan ya unido a `main`
  (un gancho), y GitHub no deja unir una solicitud con código sin su plan (una
  revisión obligatoria). Hay tres salidas a la vista para lo que no necesita
  un plan.
- **Costo: S/ 0.** Cuesta tiempo: una solicitud más por función, la del plan.

## Por qué

- **Hoy las decisiones llegan junto con el código.** De los 40 PR unidos del 5
  al 8-dic-2026, 13 cambian código del monorepo nuevo: 9 traen sus documentos en
  la misma solicitud que el código y 4 no tocan ningún documento.
  `arquitectura/modulos/empleo.md` e `identidad.md` tienen secciones que se
  llaman «Lo que se decidió al construir R1» y «…R2».
- **Nada frena hoy un cambio sin plan.** GitHub exige dos revisiones para unir
  («Reglas de la base, valores fijos y pruebas» y «Herramientas, formato, tipos
  y pruebas»). Cuidan la calidad, no el orden.
- **No queda constancia de quién hizo qué.** Los últimos 60 PR se abrieron con
  una sola cuenta de GitHub, y en los últimos 60 días los commits llevan cinco
  nombres distintos, uno de ellos «Claude» (99 commits).
- **Los planes no se ven.** La nota de skills del 2-dic propuso guardarlos en
  archivos `*.local.md`, que el repositorio ignora. Un plan que solo está en una
  computadora no se le puede exigir a nadie.

## Lo que ya se decidió (8-dic-2026)

| Decisión | Opción elegida |
|---|---|
| El modelo | El orden de hello-sdd, con los requerimientos que ya existen, más un candado en GitHub y en la sesión |
| Las fases | Una skill por fase, que pregunta con opciones para afinar la función |
| Quién hizo cada fase | Sus **iniciales**, de una lista del repositorio, sin nombres completos: los cuatro saben quién es quién y desde internet no se lee el reparto del equipo (`requerimientos/LEEME.md` lo trata como privado) |
| Lo que pasa sin plan | **Tres salidas a la vista:** arreglar un error con su prueba, actualizar dependencias, ordenar código sin cambiar lo que hace |
| Lo que ya está en curso | **Termina sin plan:** las ramas empezadas antes del candado pasan con la salida «empezado antes del candado» mientras dure la transición |
| Las iniciales | DR, DN, FE y FA |
| El encendido | **Antes de empezar la ola 1**, el mismo 8-dic-2026 si se puede. La constitución no lo frena: puede llegar después |

## Lo que se toma de hello-sdd y lo que no

| hello-sdd | Aquí |
|---|---|
| `docs/constitution.md`, 6 principios | `arquitectura/bases/00-constitucion.md`: resume las bases y dice qué hace cumplir cada artículo. No crea reglas |
| `AGENTS.md` | `CLAUDE.md`, como hoy |
| `specs/001-nombre/` | `arquitectura/funciones/AAAA-MM-DD-nombre/`. La nota del 2-dic pide escribir en `arquitectura/`, no en una carpeta aparte |
| RF-1, RF-2 por función, en notación EARS | Los códigos de `arquitectura/requerimientos/` (RF-VEN-03), con sus casos «Dado, cuando, entonces». El informe por ola no lee otra numeración: una prueba llamada «RF-4» pasaría sin contar para nada |
| Validar requisito por requisito a mano | El informe por ola de `pnpm verificar` hace la parte mecánica; la skill revisa lo que el informe no sabe (si una prueba cubre todos los casos) |
| Nada obliga a seguir el orden | Un gancho en la sesión y una revisión obligatoria en GitHub |

## Las siete fases

| Fase | Skill | Escribe | Termina cuando |
|---|---|---|---|
| 1. Constitución | `constitucion` | `arquitectura/bases/00-constitucion.md`. Se escribe una vez y después se mantiene; no es una función ni tiene carpeta | Un administrador la une |
| 2. Especificar | `especificar` | `especificacion.md` de la función, y los requerimientos nuevos en `requerimientos/RF-XXX.md` | La persona aprueba la especificación |
| 3. Aclarar | `aclarar` | La sección «Aclaraciones» de `especificacion.md` | No queda ningún «[NECESITA ACLARACIÓN]» |
| 4. Planear | `planear` | `plan.md` | La persona aprueba el plan |
| 5. Tareas | `tareas` | `tareas.md`, y abre la solicitud del plan | Un administrador une la solicitud del plan |
| 6. Implementar | `implementar` | Código y pruebas, una tarea a la vez, y marca cada tarea hecha | Terminan las tareas que eligió la persona |
| 7. Validar | `validar` | El «Cómo se comprobó» de la solicitud de código, y la abre | La persona ve el veredicto |

Las fases 2 a 5 van en **una sola solicitud**, la del plan: su especificación,
su plan, sus tareas y sus requerimientos nuevos. La fase 6 empieza cuando esa
solicitud está en `main`. Puede haber una o varias solicitudes de código por
plan, como prefiera quien implementa.

**No es el «modo plan» de Claude Code.** Ese modo no deja escribir ningún
archivo, tampoco la especificación. Aquí las fases 2 a 5 escriben sus
documentos libremente y solo el código queda cerrado hasta que el plan esté en
`main`.

**Si el plan cambia a mitad de camino**, se vuelve a `especificar` o `planear`
en modo cambio: el cambio va en su propia solicitud y se une antes de seguir
con el código.

### Qué hace cada skill

- **`constitucion`.** Lee `CLAUDE.md`, las bases y `requerimientos/LEEME.md` y
  propone de 8 a 12 artículos de una frase, cada uno con la regla de la que sale
  y la revisión que lo hace cumplir (o «nadie»). Agrega el artículo nuevo «no
  hay código sin plan unido antes». Lista aparte lo que ninguna revisión cubre,
  lo que se contradice entre las fuentes y lo que cambia en `CLAUDE.md` y en
  `bases/LEEME.md`. No usa «innegociable»: aquí una regla se cumple mientras
  existe y se cambia a la vista (06).
- **`especificar`.** Pregunta primero quién la hace. Lee los requerimientos del
  área, la ola, las páginas de los módulos y las funciones anteriores. Si el
  pedido es más de una función («el módulo entero de punto de venta»), lista
  las funciones candidatas desde los requerimientos y pregunta cuáles se
  especifican ahora: una carpeta por función. Escribe el **qué y el porqué**,
  sin stack ni archivos. Lo que no sabe lo marca «[NECESITA ACLARACIÓN:
  pregunta]», nunca lo inventa. Un requerimiento nuevo se escribe en
  `requerimientos/` con el formato de su `LEEME.md`; si entra a una ola
  abierta, avisa que lo aprueba un administrador y que recalcula la estimación.
  El trabajo que no cumple ningún requerimiento (un cimiento, un componente
  del catálogo) nombra las reglas de las bases que cumple (BD-01, EX-10,
  VF-03): no se inventan requerimientos de relleno.
- **`aclarar`.** Revisa la especificación como alguien de control de calidad:
  ambigüedades, contradicciones, casos límite que faltan y choques con la
  constitución o las bases. Primero lista, después pregunta cada punto con
  opciones y anota la respuesta, quién respondió y la fecha.
- **`planear`.** Llama al subagente `arquitecto` y a las skills del tema según
  la tabla de `CLAUDE.md` (dinero, tablas, pantallas, sin conexión, textos). Las
  decisiones de estructura las pregunta con hasta tres opciones, con lo que se
  gana y lo que se paga y una recomendada. Cada decisión queda como «Decidí,
  descarté, se rompe si». Cada parte del plan dice qué códigos cubre.
- **`tareas`.** Divide el plan en tareas de unos 30 minutos, en orden de
  dependencia, cada una con sus códigos y una línea «Hecho cuando:» que se
  pueda comprobar. Corre la revisión de forma de la carpeta y abre la solicitud
  del plan con la plantilla. Se detiene ahí.
- **`implementar`.** Trae `main` (`git fetch`) y comprueba que el plan esté
  ahí. Pregunta quién implementa y qué tareas: la siguiente, varias o todas las
  pendientes. Antes, muestra las solicitudes abiertas de la misma función para
  que dos personas no hagan la misma tarea. Por cada tarea: la prueba que falla
  y nombra su código, el código mínimo, ordenar, marcar la tarea con las
  iniciales y la fecha, y un commit. Al final corre `pnpm verificar` y se
  detiene. También declara una salida cuando el cambio es una de las tres.
- **`validar`.** Corre `pnpm verificar`. Por cada código de la especificación
  dice qué prueba lo cubre, si pasó y si cubre todos sus casos; revisa «Terminado
  cuando»; da un veredicto. Si el cambio toca dinero, tablas, migraciones,
  permisos, datos personales o sincronización, pide `/revision-adversaria`.
  Llena «Cómo se comprobó» y abre la solicitud de código con su línea `Plan:`.

### Cómo pregunta cada skill

- La primera pregunta de cada fase que escribe es **«¿Quién hace esta fase?»**,
  con las iniciales activas de `arquitectura/funciones/equipo.json` como
  opciones. Unas iniciales nuevas («Otra») se agregan a la lista en la misma
  solicitud.
- Una pregunta, una decisión. De 2 a 4 opciones, la recomendada primero y con
  «(Recomendado)». Cada opción dice lo que se gana y lo que se paga, con un
  ejemplo de tienda, sin códigos ni jerga.
- No pregunta lo que ya responden las bases, los requerimientos, las páginas de
  los módulos o una función anterior: lo dice como lo que va a hacer.
- Pregunta en rondas de hasta tres y se detiene cuando ninguna respuesta
  cambiaría lo que se construye.

## La carpeta de una función

`arquitectura/funciones/` lleva una carpeta por función, con la fecha en que
nació y un nombre corto: `2026-12-09-cobro-parcial/`. La fecha en el nombre
evita que dos personas que empiezan a la vez tomen el mismo número.

```
arquitectura/funciones/
  LEEME.md                       el formato, que leen las siete skills
  equipo.json                    las iniciales del equipo, con su estado
  2026-12-09-cobro-parcial/
    especificacion.md
    plan.md
    tareas.md
```

- **Cabecera de cada archivo:** el título, y en líneas propias `Autor:` (las
  iniciales) y `Fecha:` (AAAA-MM-DD). `especificacion.md` agrega `Cumple:` con
  los códigos que cumple: requerimientos (RF-VEN-03, RNF-SEG-01) o reglas de
  las bases (BD-01, EX-10), al menos uno.
- **`especificacion.md`:** Para qué, Quién lo usa, Lo que hace, Lo que cumple,
  Fuera de alcance, Terminado cuando, Dudas y Aclaraciones.
- **`plan.md`:** Lo que se construye (módulos, tablas, rutas, pantallas y
  ajustes, cada parte con sus códigos), Decisiones, Pruebas, Riesgos (dos
  personas a la vez, sin internet o con un servicio caído, una persona sin
  ayuda) y las skills y revisores que pide.
- **`tareas.md`:** una lista `- [ ] T1 …` con `Cumple:` y `Hecho cuando:`. Una tarea hecha queda `- [x] T1 … (hecha por FA, 2026-12-10)`.
- **`equipo.json`:** las iniciales de cada integrante y su estado. Nada se
  borra: quien deja el equipo pasa a `inactivo` y sus funciones siguen siendo
  válidas. Las iniciales de los cuatro las da un administrador al construir.

**Lo que revisa `pnpm verificar`** (una herramienta nueva, como la de los
requerimientos, con su prueba):

- cada carpeta tiene un nombre `AAAA-MM-DD-nombre` y solo los archivos de
  arriba;
- cada cabecera tiene autor con iniciales de `equipo.json` y una fecha que ya
  pasó;
- cada código nombrado existe en `requerimientos/` o es una regla definida en
  las bases (en ellas, cada regla se define con su código en negrita, como
  «**BD-01.**», o en la primera celda de una tabla, como «VF-01»);
- si hay `plan.md`, la especificación no tiene ningún «[NECESITA ACLARACIÓN]»;
- si hay `tareas.md`, hay `plan.md`, y cada tarea tiene sus códigos y su «Hecho
  cuando».

Una carpeta solo con su especificación es válida: es una función en camino. El
código pide la carpeta completa (abajo).

## El candado

Dos capas, porque cada una cubre lo que la otra no ve. La pared ya lo dice de sí
misma: «es una red, no un muro: el muro es la segunda pared, en GitHub».

### En la sesión: el gancho «plan antes del código»

- **Promete:** antes de que Claude escriba o edite un archivo dentro de
  `aplicaciones/`, `paquetes/` o `modulos/` (Edit, Write, MultiEdit,
  NotebookEdit), lo niega salvo que la copia de trabajo tenga una función en
  curso cuyo plan completo ya está en `origin/main`, o una salida declarada. El
  mensaje dice el camino: `/especificar` para empezar, `/implementar` si el
  plan ya está en `main`, o `git fetch` si se unió hace poco.
- **Cómo sabe:** `implementar` escribe `.funcion-en-curso.json` en la raíz de la
  copia (lo ignora git) con la carpeta, las tareas y las iniciales, o con la
  salida y su motivo. El gancho lee ese archivo y busca el plan en
  `origin/main` con git, sin red.
- **Asume:** que la sesión carga `.claude/settings.json` de la copia principal.
  Rige en una computadora cuando su copia principal ya tiene este cambio.
- **No cubre:** lo que se escribe con la terminal (`sed`, `cat >`, un
  generador). Eso lo frena GitHub.
- **Si falla adentro, niega**, como la pared, con un mensaje para avisar a un
  administrador.
- **Las salidas también pasan:** `implementar` las declara en el mismo archivo
  (arreglo, dependencias, ordenar o empezado antes del candado). El gancho no
  juzga si la salida es verdad: eso lo comprueba GitHub.
- **Los revisores de `/revision-adversaria` y el verificador pueden escribir.**
  Escriben pruebas que demuestran un problema, en su propia copia de trabajo,
  donde no existe el archivo de la función en curso. Cómo los reconoce el
  gancho (por el tipo de agente, si Claude Code se lo dice, o por una marca
  compartida entre las copias de la misma computadora) lo resuelve quien
  construye, con su prueba.
- Sigue la forma de los ganchos del monorepo: las reglas en código puro
  (`.claude/hooks/plan-reglas.ts`), el corredor aparte (`plan.mjs`) y sus
  pruebas en `herramientas/ganchos.test.ts`.

Así, «elabore el módulo entero de punto de venta» no llega al código: la sesión
carga `especificar` por su descripción, y si intenta escribir código igual, el
gancho la devuelve a esa fase.

### En GitHub: la revisión «Plan antes del código»

- **Corre** en cada solicitud, también cuando se edita su descripción. Va en un
  flujo propio y corto, porque `cimientos.yml` tarda hasta 15 minutos y no debe
  repetirse por un cambio de texto. Después de unir, un administrador la marca
  como obligatoria en la protección de `main`.
- **Toca código** la solicitud que cambia algún archivo dentro de
  `aplicaciones/`, `paquetes/` o `modulos/`.
- **Pasa** si:
  1. no toca código; o
  2. la abrió Dependabot; o
  3. la descripción dice `Plan: arquitectura/funciones/<carpeta>` (una línea por
     plan), cada carpeta ya está completa en la base de la solicitud, la
     solicitud no cambia su especificación ni su plan, y en `tareas.md` solo
     marca tareas como hechas; o
  4. dice `Sin plan: arreglo. <motivo>` y cambia o agrega una prueba; o
     `Sin plan: dependencias. <motivo>` y solo cambia `package.json` y el
     archivo de versiones; o `Sin plan: ordenar. <motivo>` (que no cambia lo
     que hace lo comprueba quien aprueba); o
  5. dice `Sin plan: empezado antes del candado`, el commit más antiguo de la
     rama que no está en `main` es de antes del encendido, y la transición no
     terminó.
- **Frena** lo demás, con un mensaje que dice qué falta y qué hacer.
- **Las salidas se cuentan** con la búsqueda de GitHub `is:pr is:merged "Sin
  plan:"` y la fecha. Si pasan de ser la excepción, se revisa esta regla.

### La transición

`arquitectura/funciones/candado.json` guarda el día del encendido y el día en
que termina la transición: 14 días después. Los pone la solicitud que enciende
el candado.

La transición es **por rama**, no por proyecto: termina sin plan la rama que ya
tenía commits antes del encendido. Lo que se empiece después, aunque sea de un
proyecto en curso (la siguiente etapa de Talento, cualquier cosa de la ola 1,
que todavía no empezó), pasa por las siete fases.

## Lo que cambia en otras páginas

- **`CLAUDE.md`:** las siete fases en «Antes de escribir código» y en la tabla
  de skills. Una línea: en el monorepo nuevo, las siete fases mandan sobre
  cualquier skill personal de planificación (por ejemplo, las de un complemento
  instalado en una sola computadora).
- **`06-antes-de-unir.md` y la plantilla de solicitud:** en «Lo que revisa la
  máquina», la línea de la revisión nueva; en la plantilla, una sección «Plan»
  con `Plan:` o `Sin plan:`. La prueba de la plantilla
  (`sistema/herramientas/plantilla-de-solicitud.test.mjs`) exige que las dos
  digan lo mismo.
- **`.claude/LEEME.md` y la consulta de skills:** las siete skills nuevas y el
  gancho.
- **`.gitignore`:** `.funcion-en-curso.json`.

## Enfoques considerados

| Enfoque | Por qué no, o por qué sí |
|---|---|
| Pasarse tal cual a hello-sdd | No obliga a nada y pide reescribir los 18 archivos de requerimientos y su informe, o vivir con dos numeraciones |
| Solo la costumbre (las skills sin candado) | Es lo que ya pasa con las propuestas: se cumple cuando alguien se acuerda (principio 10) |
| El candado solo en GitHub | La sesión escribe el módulo entero y recién al abrir la solicitud se entera: trabajo perdido |
| El candado solo en la sesión | Una persona con su editor, o una orden de la terminal, lo salta |
| El «modo plan» de Claude Code | Cierra también la especificación y el plan, y cada persona lo apaga en su sesión |
| Aprobar el plan dentro de la sesión | Lo aprobaría la misma sesión que lo escribió. Que esté en `main` prueba que lo unió una persona, porque la pared no deja unir a una sesión |
| **Las siete fases con dos candados** | **Elegido:** orden visible, obligatorio para personas y sesiones, y conserva el informe por ola |

## Lo que no hace

- No vale para `sistema/`, que no recibe funciones nuevas, ni para
  `herramientas/` y `.claude/`, que siguen con su revisión de siempre.
- No juzga si un plan es bueno: comprueba que existe, su forma y el orden. La
  calidad la ve quien une la solicitud del plan.
- No pide que el plan lo apruebe otra persona distinta de quien lo escribió.
  Hoy quien abre una solicitud la puede unir (06). Si se quiere, se agrega
  después, con un archivo de dueños por carpeta.
- No usa la notación EARS ni otra numeración de requisitos.

**Lo que sería un fracaso aunque funcione:** planes escritos solo para pasar el
candado, salidas que se vuelven la regla, o un arreglo de una línea que espera
siete fases (para eso están las salidas).

## Riesgos

- **Dos personas en la misma función:** dos ramas marcan tareas en el mismo
  `tareas.md`. Git avisa del choque al unir. `implementar` muestra antes las
  solicitudes abiertas de esa función.
- **Dos carpetas con el mismo nombre el mismo día:** git avisa del choque al
  unir la segunda.
- **GitHub caído:** no se une el plan y no se empieza el código. Lo hecho no se
  pierde: queda en la rama.
- **Una sesión escribe `.funcion-en-curso.json` a mano** apuntando a otro plan:
  el gancho la deja pasar, pero la solicitud de código nombra su plan y quien
  aprueba la ve. El gancho es una red, no el muro.
- **Se rompe si** las solicitudes de plan se unen sin leer. El candado
  garantiza el orden, no la reflexión.

## Orden de construcción

Dos solicitudes, para que encender lo obligatorio sea un paso a la vista:

1. **«Las siete fases»** (se usa, pero todavía no obliga): esta propuesta,
   `arquitectura/funciones/` con su `LEEME.md` y `equipo.json`, la revisión de
   forma en `pnpm verificar` con su prueba, las siete skills y los cambios en
   `CLAUDE.md`, `.claude/LEEME.md` y la consulta de skills.
2. **«El candado»** (obliga): el gancho con sus pruebas y su registro en
   `.claude/settings.json`, el flujo «Plan antes del código» con su prueba,
   `candado.json`, la sección «Plan» de la plantilla y la línea de 06. Al
   unirla, un administrador marca la revisión como obligatoria en `main`.

La constitución se escribe con `constitucion` y se une en su propia solicitud,
antes o después del encendido: no lo frena. Mientras no exista, `aclarar` y
`planear` revisan contra las bases.

## Lo que decidió quien escribió esta propuesta

Son decisiones que se pueden corregir al aprobarla:

- Las carpetas llevan la fecha y un nombre corto, no un número seguido, para
  que dos personas que empiezan a la vez no tomen el mismo.
- La transición dura 14 días.
- `herramientas/`, `.claude/` y `sistema/` quedan fuera del candado.
- Si el gancho falla adentro, niega.
- La revisión de GitHub va en un flujo propio y corto.
- Una función cumple requerimientos o reglas de las bases. No hay una cuarta
  salida para el trabajo sin requerimiento.
- La constitución es una página que se escribe una vez, no una función.
- Los revisores de la revisión adversaria pueden escribir pruebas sin una
  función en curso.

## Lo que queda a quien construye

El nombre exacto de los archivos de la herramienta de forma y del flujo, cómo se
leen las cabeceras y las tareas, los textos de los mensajes (con la skill
`textos`) y la forma de cada `SKILL.md`, siguiendo las del repositorio.

## Después de la revisión independiente (8-dic-2026)

Una revisión independiente intentó saltarse el candado. Lo que encontró se
arregló antes de abrir las solicitudes, cada arreglo con su prueba:

- **La revisión de GitHub corre con el código de `main`** (`pull_request_target`),
  no con el de la solicitud: antes, una solicitud podía cambiar el flujo o las
  reglas y ponerse en verde sola. Además, con código, una solicitud no puede
  tocar el candado (su flujo, sus reglas ni `candado.json`).
- **Una tarea de varias líneas** se marca igual para `pnpm funciones` y para
  GitHub: las dos leen las tareas con la misma función.
- **`Plan:` ata el código a su plan:** la solicitud marca como hechas tareas
  de ese plan, y no cambia ni crea especificaciones o planes.
- **Dependabot y el lanzamiento a mano** pasan solo si no cambian código.
- **El gancho:** los revisores escriben solo pruebas y solo como subagentes; la
  marca vence cuando sus tareas están hechas en `main`; una salida vale solo
  en su rama; si git falla, niega.
- **Talento:** el mismo 8-dic se unieron las rondas de Talento
  (`arquitectura/talento/rondas/`). Por decisión de la persona, el candado
  acepta ese plan igual que una función. Unificar los dos formatos queda como
  trabajo aparte.
