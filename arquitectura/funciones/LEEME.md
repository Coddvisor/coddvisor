# Los planes: un solo formato

En el monorepo nuevo (`aplicaciones/`, `paquetes/` y `modulos/`), una función
se construye en siete fases, con una skill cada una. Las fases 2 a 5 escriben
el plan: su especificación, su plan y sus tareas. Esta página es el formato,
**uno solo para todo el repositorio**: lo leen las siete skills, el gancho, la
revisión de GitHub y `pnpm funciones`. El porqué está en
`../propuestas/siete-fases-antes-del-codigo.md` y
`../propuestas/un-solo-formato-de-plan.md`.

## Las siete fases

| Fase | Skill | Escribe |
|---|---|---|
| 1. Constitución | `/constitucion` | `../bases/00-constitucion.md`, una vez. No es un plan |
| 2. Especificar | `/especificar` | `especificacion.md`, y los requerimientos nuevos donde viven |
| 3. Aclarar | `/aclarar` | La sección «Aclaraciones» de `especificacion.md` |
| 4. Planear | `/planear` | `plan.md` |
| 5. Tareas | `/tareas` | `tareas.md`, y abre la solicitud del plan |
| 6. Implementar | `/implementar` | Código y pruebas, una tarea a la vez |
| 7. Validar | `/validar` | «Cómo se comprobó», y abre la solicitud de código |

Las fases 2 a 5 van en **una sola solicitud**, la del plan. El código empieza
cuando esa solicitud está en `main`, porque solo un administrador une: así,
un plan en `main` es un plan que aprobó una persona. Si el plan cambia a mitad
de camino, el cambio va en su propia solicitud y se une antes de seguir.

## Los dos lugares de un plan

Un formato, dos lugares. Cada lugar dice solo cómo se llama la carpeta de un
plan y quién aprueba. Todo lo demás es igual en los dos: **lo que un lugar
necesita entra al formato común para los dos, o no entra**.

| Lugar | Para | Carpeta de un plan | Quién aprueba |
|---|---|---|---|
| `arquitectura/funciones/` (aquí) | Las funciones del sistema | `AAAA-MM-DD-nombre-corto/` (`2026-12-09-cobro-parcial/`). La fecha evita que dos personas que empiezan a la vez tomen el mismo nombre | Un administrador del repositorio |
| `arquitectura/talento/rondas/` | Las rondas de Talento | `rN-nombre-corto/` (`r9-avisos-sin-discriminar/`). El número lo pone quien planifica Talento, y no se repite | Lo dice `../talento/rondas/LEEME.md` |

La lista de los dos lugares vive en una sola parte del código,
`LUGARES_DE_PLAN` (`../../.claude/hooks/plan-reglas.ts`). En las dos carpetas,
cada plan lleva los mismos tres archivos:

| Archivo | Qué dice |
|---|---|
| `especificacion.md` | Qué hace y por qué. Nada de stack ni de archivos |
| `plan.md` | Cómo se construye |
| `tareas.md` | Las tareas, en orden |

Arriba de las carpetas de las funciones van esta página, `equipo.json` y
`candado.json`. Arriba de las de las rondas, solo su `LEEME.md`.

### La cabecera

Cada archivo empieza con su título y, en líneas propias:

```markdown
# Cobro parcial

Autor: FA
Fecha: 2026-12-09
Cumple: RF-VEN-03, BD-01
Aprobó: DR, 2026-12-10
```

- **Autor:** las iniciales de quien hizo esa fase, de `equipo.json`. Es la
  constancia de quién hizo qué: el repositorio es público, y las iniciales no
  dejan leer el reparto del equipo desde fuera.
- **Fecha:** el día en que se escribió, AAAA-MM-DD.
- **Cumple** (solo en la especificación): los códigos que cumple, separados
  por comas. Un requerimiento (RF-VEN-03, RNF-SEG-01, RF-TAL-03) o una regla de
  las bases (BD-01, EX-10, VF-03) para el trabajo que no cumple ningún
  requerimiento, como un cimiento o un componente. Al menos uno. Si hace falta
  un requerimiento nuevo, se escribe donde viven (`../requerimientos/` o
  `../talento/RF-TAL.md`) con el formato de su `LEEME.md`. La ola no se
  escribe aquí: la dice cada requerimiento.
- **Aprobó** (en la especificación y en el plan): las iniciales de quien lo
  aprobó y el día, `Aprobó: XX, AAAA-MM-DD`. La escribe la sesión cuando esa
  persona aprueba. No hay plan sin la especificación aprobada, ni tareas sin
  el plan aprobado. Es una constancia, no una firma: GitHub no comprueba que
  las iniciales sean de quien une.
- **En pausa** (solo en la cabecera de la especificación, y solo si el plan
  está en pausa): `En pausa: AAAA-MM-DD`, el día en que se pausó, escrita así,
  al empezar la línea. Escrita de otra forma, también pausa, y `pnpm funciones`
  pide esta.
  - **Qué hace:** un plan en pausa sigue en `main` pero no se construye con su
    plan. El gancho no deja escribir su código, y la revisión «Plan antes del
    código» frena la solicitud que lo nombra, aunque traiga también una salida.
  - **Lo que no ve:** lo que entre por una salida («arreglo», «ordenar» o la
    transición) sin nombrar el plan lo juzga quien aprueba la solicitud.
  - **Arriba de sus tres archivos**, un párrafo dice por qué está en pausa y
    qué hace falta para retomarlo.
  - **Se retoma** con `/especificar` en modo cambio, en su propia solicitud:
    se quitan la línea y el párrafo, «Aclaraciones» dice por qué se retoma, y
    la especificación se vuelve a aprobar.

  (Cambio del 12-dic-2026: antes, la pausa solo la veía quien revisaba.)

### La especificación

Secciones, en este orden: **Para qué**, **Quién lo usa**, **Lo que hace**, **Lo
que cumple**, **Fuera de alcance**, **Terminado cuando**, **Dudas** y
**Aclaraciones**.

- Dice el qué y el porqué, con ejemplos de tienda. El stack, las tablas y los
  archivos van en el plan.
- Lo que no se sabe se marca `[NECESITA ACLARACIÓN: la pregunta]`. Nunca se
  inventa: un hueco a la vista es información, una suposición callada es
  deuda. Si la pregunta llega con el plan ya aprobado y frena solo algunas
  tareas, va en **Dudas** sin la marca, que las frenaría todas: dice para quién
  es y qué tareas esperan, y las tareas lo repiten. (Cambio del 22-dic-2026.)
- **Aclaraciones** guarda cada pregunta de `/aclarar`, su respuesta, las
  iniciales de quien respondió y la fecha.
- Lo que sobrevive al plan (una regla, un precio, un criterio legal) va a la
  propuesta del producto (`../propuestas/` o `../talento/propuestas/`), y la
  especificación la enlaza.

### El plan

Secciones: **Lo que se construye** (una tabla de lo que se toca: módulos,
tablas, rutas, pantallas y ajustes, cada fila con los códigos que cubre),
**Decisiones** (cada una con «Se decidió», «Se descartó» y «Se rompe si»),
**Pruebas** (qué prueba cubre cada código y cada caso), **Riesgos** (dos
personas a la vez sobre lo mismo, sin internet o con un servicio caído, una
persona sin ayuda), **Qué no cambia** (para que nadie crea que el plan toca lo
que no toca) y **Skills y revisores** que pide.

### Las tareas

Una lista con casillas, numerada de corrido desde T1, sin negrita, en orden de
dependencia. Cada tarea cabe en un commit, de unos 30 minutos, y dice qué
cumple y cuándo está hecha. «Necesita:» es optativa y nombra solo tareas
anteriores: dice qué tareas pueden ir a la vez, algo que el orden solo no dice.
Una tarea puede seguir en las líneas de abajo, con sangría:

```markdown
- [ ] T1 Guardar el cobro parcial. Cumple: RF-VEN-03.
  Hecho cuando: la prueba «un cobro de S/ 50 de una venta de S/ 120 deja S/ 70
  por cobrar» pasa.
- [ ] T2 Mostrar lo que falta cobrar. Necesita: T1. Cumple: RF-VEN-03. Hecho cuando: …
- [x] T3 El recibo dice el saldo. Necesita: T1. Cumple: RF-VEN-03. Hecho cuando: … (hecha por DR, 2026-12-10)
```

Una tarea hecha cambia `- [ ]` por `- [x]` y termina, al final de su última
línea, con `(hecha por XX, AAAA-MM-DD)`. Nada más de su texto cambia.

### El equipo

`equipo.json` lista las iniciales y su estado, para los dos lugares. Nada se
borra: quien deja el equipo pasa a `inactivo`, y sus planes siguen siendo
válidos. Unas iniciales nuevas se agregan en la misma solicitud que las usa
por primera vez.

## Lo que revisa `pnpm verificar`

`pnpm funciones` (y `pnpm verificar`, que la incluye) revisa los dos lugares
con la misma regla, y frena si:

- una carpeta no tiene la forma de su lugar, tiene una fecha que no llegó, lleva
  otro archivo, o repite el número de otra ronda;
- falta la especificación;
- una cabecera no tiene autor del equipo o fecha válida, o un «En pausa:» no
  es un día que ya pasó;
- un código de «Cumple» no existe en los requerimientos ni en las bases;
- hay plan y la especificación todavía tiene un «[NECESITA ACLARACIÓN» o no
  dice «Aprobó:»; hay tareas y el plan no dice «Aprobó:»; o un «Aprobó:» no
  tiene iniciales del equipo y un día que ya pasó;
- hay tareas sin plan, o una tarea sin «Cumple:», sin «Hecho cuando:», fuera
  de orden, con «Necesita:» de una tarea que no es anterior, o marcada sin
  quién la hizo.

Una carpeta solo con su especificación es válida: es un plan en camino.

## El candado

Desde el 8-dic-2026, el código del monorepo nuevo espera a su plan, con dos
capas. Cada una cubre lo que la otra no ve.

El candado les pide lo mismo a los dos lugares: el plan completo en `main`
antes del código.

- **En la sesión, el gancho «plan antes del código»**
  (`../../.claude/hooks/plan-reglas.ts`). Antes de que Claude escriba en
  `aplicaciones/`, `paquetes/` o `modulos/`, pide una de dos cosas:
  - un plan en curso, completo en `origin/main`, que no esté en pausa y con
    alguna de sus tareas en curso todavía pendiente en `main`;
  - una salida declarada en la rama actual.

  Las deja `/implementar` en `.funcion-en-curso.json`, en la raíz de la copia (git
  lo ignora), y `/validar` la borra. Los subagentes de la revisión adversaria
  pueden escribir pruebas, no código. Si no puede leer `main`, niega. Lo que se
  escribe con la terminal no lo ve: es una red, no el muro.
- **En GitHub, la revisión «Plan antes del código»**
  (`../../herramientas/plan-en-la-solicitud.ts`), obligatoria para unir a
  `main`. Corre con el código de `main`, no con el de la solicitud, así una
  solicitud no puede apagarla. Una solicitud que cambia código de esas
  carpetas dice en su descripción, en una línea propia,
  `Plan: arquitectura/funciones/<carpeta>` o
  `Plan: arquitectura/talento/rondas/<rN-nombre>` (el plan completo ya en `main`
  y que no esté en pausa; una línea por plan) y marca como hechas tareas de ese
  plan. Esa solicitud no
  cambia ni crea ninguna especificación ni plan, en `tareas.md` solo
  marca tareas, y no toca el candado (su flujo, sus reglas ni `candado.json`):
  cada uno de esos cambios va en su propia solicitud. Lo que una solicitud
  trae idéntico a como estaba en `main` no cuenta, porque ya pasó esta revisión
  al entrar a `main`. Así, poner al día con `main` una rama intermedia (la
  integración de un rediseño) no frena. Lo que trae distinto se revisa igual.

### Las salidas

Lo que no necesita las siete fases se dice a la vista, con su motivo:

| Línea en la descripción | Cuándo | Lo que comprueba la revisión |
|---|---|---|
| `Sin plan: arreglo. <motivo>` | Arreglar un error | Que cambie o agregue una prueba (`.test`, `.spec` o `.e2e`) en el código |
| `Sin plan: dependencias. <motivo>` | Actualizar dependencias | Que solo cambien `package.json`, `pnpm-lock.yaml` y `pnpm-workspace.yaml` |
| `Sin plan: ordenar. <motivo>` | Ordenar código sin cambiar lo que hace | Nada: lo comprueba quien aprueba |
| `Sin plan: empezado antes del candado` | Una rama que ya existía | Que su commit más antiguo sea del día del encendido o de antes, y que la transición siga |

Las solicitudes de Dependabot pasan solas si solo cambian dependencias.
Lanzada a mano, la revisión solo pasa en la rama de «REA al día» y si esa rama
no cambia código. Las salidas se cuentan con la
búsqueda de GitHub `is:pr is:merged "Sin plan:"`: si dejan de ser la
excepción, se revisa esta regla.

### La transición

`candado.json` dice el día del encendido y el último día de la transición (14
días después). La revisión lo lee de `main`, así una solicitud no se alarga la
transición sola. La transición es por rama: lo que se empiece después del
encendido, aunque sea de un proyecto en curso, pasa por las siete fases.

## Cómo pregunta cada skill

- **Quién trabaja no se pregunta: se lee de la computadora.** En este orden:
  `git config coddvisor.iniciales` y, si no dice nada, las iniciales del
  nombre de `git config user.name` (Ana Díaz da AD). Si son de un integrante
  activo de `equipo.json`, la sesión las usa y lo dice en una línea («Firmo
  como AD»). Solo si ninguna de las dos da un integrante activo (puede pasar
  en la nube) pregunta una vez y lo guarda con
  `git config coddvisor.iniciales XX` (la pared pide permiso esa vez). Si la
  persona dice que es otra, vale lo que diga.
- **La aprobación sí se pregunta; quién aprueba, no.** Se pregunta solo si se
  aprueba, y el «Aprobó:» lleva las iniciales de quien responde, sacadas
  igual.

  (Cambio del 20-dic-2026: antes, cada fase preguntaba quién la hacía y quién
  aprobaba.)
- Las preguntas se hacen con AskUserQuestion: una decisión por pregunta, de 2
  a 4 opciones, la recomendada primero y con «(Recomendado)». Cada opción dice
  lo que se gana y lo que se paga, con un ejemplo de tienda y sin códigos ni
  jerga.
- No se pregunta lo que ya responden las bases, los requerimientos, las
  páginas de los módulos (`../modulos/`) o una función anterior: se dice como
  lo que se va a hacer.
- Se pregunta en rondas de hasta tres, y se para cuando ninguna respuesta
  cambiaría lo que se construye.
- Cada fase se adapta al plan: lee sus requerimientos, su ola, sus módulos y
  lo ya decidido, y llama a las skills del tema según la tabla de
  `../../CLAUDE.md`.
