# Las funciones

En el monorepo nuevo (`aplicaciones/`, `paquetes/` y `modulos/`), una función
se construye en siete fases, con una skill cada una. Aquí vive lo que escriben
las fases 2 a 5: la especificación, el plan y las tareas de cada función. El
porqué está en `../propuestas/siete-fases-antes-del-codigo.md`.

## Las siete fases

| Fase | Skill | Escribe |
|---|---|---|
| 1. Constitución | `/constitucion` | `../bases/00-constitucion.md`, una vez. No es una función |
| 2. Especificar | `/especificar` | `especificacion.md`, y los requerimientos nuevos en `../requerimientos/` |
| 3. Aclarar | `/aclarar` | La sección «Aclaraciones» de `especificacion.md` |
| 4. Planear | `/planear` | `plan.md` |
| 5. Tareas | `/tareas` | `tareas.md`, y abre la solicitud del plan |
| 6. Implementar | `/implementar` | Código y pruebas, una tarea a la vez |
| 7. Validar | `/validar` | «Cómo se comprobó», y abre la solicitud de código |

Las fases 2 a 5 van en **una sola solicitud**, la del plan. El código empieza
cuando esa solicitud está en `main`, porque solo un administrador une: así,
un plan en `main` es un plan que aprobó una persona. Si el plan cambia a mitad
de camino, el cambio va en su propia solicitud y se une antes de seguir.

## La carpeta de una función

Una carpeta por función, con el día en que nació y un nombre corto en
minúsculas, con guiones: `2026-12-09-cobro-parcial/`. La fecha evita que dos
personas que empiezan a la vez tomen el mismo número.

| Archivo | Qué dice |
|---|---|
| `especificacion.md` | Qué hace la función y por qué. Nada de stack ni de archivos |
| `plan.md` | Cómo se construye |
| `tareas.md` | Las tareas, en orden |

Arriba de las carpetas solo van esta página, `equipo.json` y `candado.json`.

### La cabecera

Cada archivo empieza con su título y, en líneas propias:

```markdown
# Cobro parcial

Autor: FA
Fecha: 2026-12-09
Cumple: RF-VEN-03, BD-01
```

- **Autor:** las iniciales de quien hizo esa fase, de `equipo.json`. Es la
  constancia de quién hizo qué: el repositorio es público, y las iniciales no
  dejan leer el reparto del equipo desde fuera.
- **Fecha:** el día en que se escribió, AAAA-MM-DD.
- **Cumple** (solo en la especificación): los códigos que cumple la función,
  separados por comas. Un requerimiento de `../requerimientos/` (RF-VEN-03,
  RNF-SEG-01) o una regla de las bases (BD-01, EX-10, VF-03) para el trabajo
  que no cumple ningún requerimiento, como un cimiento o un componente. Al
  menos uno. Si hace falta un requerimiento nuevo, se escribe en
  `../requerimientos/` con el formato de su `LEEME.md`.

### La especificación

Secciones, en este orden: **Para qué**, **Quién lo usa**, **Lo que hace**, **Lo
que cumple**, **Fuera de alcance**, **Terminado cuando**, **Dudas** y
**Aclaraciones**.

- Dice el qué y el porqué, con ejemplos de tienda. El stack, las tablas y los
  archivos van en el plan.
- Lo que no se sabe se marca `[NECESITA ACLARACIÓN: la pregunta]`. Nunca se
  inventa: un hueco a la vista es información, una suposición callada es
  deuda.
- **Aclaraciones** guarda cada pregunta de `/aclarar`, su respuesta, las
  iniciales de quien respondió y la fecha.

### El plan

Secciones: **Lo que se construye** (módulos, tablas, rutas, pantallas y
ajustes, cada parte con los códigos que cubre), **Decisiones** (cada una con
«Decidí», «Descarté» y «Se rompe si»), **Pruebas** (qué prueba cubre cada
código y cada caso), **Riesgos** (dos personas a la vez sobre lo mismo, sin
internet o con un servicio caído, una persona sin ayuda) y **Skills y
revisores** que pide.

### Las tareas

Una lista con casillas, numerada de corrido desde T1, en orden de dependencia.
Cada tarea es de unos 30 minutos y dice qué cumple y cuándo está hecha. Puede
seguir en las líneas de abajo, con sangría:

```markdown
- [ ] T1 Guardar el cobro parcial. Cumple: RF-VEN-03.
  Hecho cuando: la prueba «un cobro de S/ 50 de una venta de S/ 120 deja S/ 70
  por cobrar» pasa.
- [x] T2 Mostrar lo que falta cobrar. Cumple: RF-VEN-03. Hecho cuando: … (hecha por DR, 2026-12-10)
```

Una tarea hecha cambia `- [ ]` por `- [x]` y termina, al final de su última
línea, con `(hecha por XX, AAAA-MM-DD)`. Nada más de su texto cambia.

### El equipo

`equipo.json` lista las iniciales y su estado. Nada se borra: quien deja el
equipo pasa a `inactivo`, y sus funciones siguen siendo válidas. Unas
iniciales nuevas se agregan en la misma solicitud que las usa por primera vez.

## Lo que revisa `pnpm verificar`

`pnpm funciones` (y `pnpm verificar`, que la incluye) frena si:

- una carpeta no se llama AAAA-MM-DD-nombre, tiene una fecha que no llegó o
  lleva otro archivo;
- falta la especificación;
- una cabecera no tiene autor del equipo o fecha válida;
- un código de «Cumple» no existe en los requerimientos ni en las bases;
- hay plan y la especificación todavía tiene un «[NECESITA ACLARACIÓN»;
- hay tareas sin plan, o una tarea sin «Cumple:», sin «Hecho cuando:», fuera
  de orden, o marcada sin quién la hizo.

Una carpeta solo con su especificación es válida: es una función en camino.

## El candado

Desde el 8-dic-2026, el código del monorepo nuevo espera a su plan, con dos
capas. Cada una cubre lo que la otra no ve.

Un plan es una función de esta carpeta o una ronda de Talento
(`../talento/rondas/<ronda>/`, con `alcance.md`, `plan.md` y `tareas.md`). El
candado les pide lo mismo a los dos: el plan completo en `main` antes del
código.

- **En la sesión, el gancho «plan antes del código»**
  (`../../.claude/hooks/plan-reglas.ts`). Antes de que Claude escriba en
  `aplicaciones/`, `paquetes/` o `modulos/`, pide que la copia tenga un plan
  en curso, completo en `origin/main` y con alguna de sus tareas en curso
  todavía pendiente en `main`, o una salida declarada en la rama actual. Las
  deja `/implementar` en `.funcion-en-curso.json`, en la raíz de la copia (git
  lo ignora), y `/validar` la borra. Los subagentes de la revisión adversaria
  pueden escribir pruebas, no código. Si no puede leer `main`, niega. Lo que se
  escribe con la terminal no lo ve: es una red, no el muro.
- **En GitHub, la revisión «Plan antes del código»**
  (`../../herramientas/plan-en-la-solicitud.ts`), obligatoria para unir a
  `main`. Corre con el código de `main`, no con el de la solicitud, así una
  solicitud no puede apagarla. Una solicitud que cambia código de esas
  carpetas dice en su descripción, en una línea propia,
  `Plan: arquitectura/funciones/<carpeta>` o
  `Plan: arquitectura/talento/rondas/<ronda>` (el plan completo ya en `main`;
  una línea por plan) y marca como hechas tareas de ese plan. Esa solicitud no
  cambia ni crea ninguna especificación, alcance o plan, en `tareas.md` solo
  marca tareas, y no toca el candado (su flujo, sus reglas ni `candado.json`):
  cada uno de esos cambios va en su propia solicitud.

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

- La primera pregunta de cada fase que escribe es **«¿Quién hace esta
  fase?»**, con las iniciales activas de `equipo.json` como opciones.
- Las preguntas se hacen con AskUserQuestion: una decisión por pregunta, de 2
  a 4 opciones, la recomendada primero y con «(Recomendado)». Cada opción dice
  lo que se gana y lo que se paga, con un ejemplo de tienda y sin códigos ni
  jerga.
- No se pregunta lo que ya responden las bases, los requerimientos, las
  páginas de los módulos (`../modulos/`) o una función anterior: se dice como
  lo que se va a hacer.
- Se pregunta en rondas de hasta tres, y se para cuando ninguna respuesta
  cambiaría lo que se construye.
- Cada fase se adapta a la función: lee sus requerimientos, su ola, sus
  módulos y lo ya decidido, y llama a las skills del tema según la tabla de
  `../../CLAUDE.md`.
