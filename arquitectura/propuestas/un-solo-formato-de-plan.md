# Propuesta: un solo formato para los planes

Estado: **camino elegido el 8-dic-2026** («Lo que se decidió», al final). No
cambia ninguna regla ni ningún archivo: eso lo hace la solicitud «Un solo
formato de plan», después de unirse las siete fases. La decisión es de la
persona que encargó las siete fases y de quien lleva Talento.

## En corto

- Desde el 8-dic-2026 hay dos formas de escribir un plan antes del código: las
  **funciones** de las siete fases (`arquitectura/funciones/`, solicitudes #289
  y #290, abiertas) y las **rondas** de Talento (`arquitectura/talento/rondas/`,
  unidas en #284). Hacen el mismo trabajo: qué se construye, cómo y en qué
  tareas. El candado acepta las dos.
- Difieren en más de veinte puntos: quién queda escrito, si con nombre o con
  iniciales, cómo se escribe una tarea, cómo se marca hecha y quién revisa la
  forma.
- **Lo más urgente no es el formato:** `pnpm funciones` no revisa las rondas.
  Hoy una ronda pasa el candado con tres archivos que existan, digan lo que
  digan.
- **Recomendación: un solo formato, dos lugares** (camino B). Las funciones
  siguen en `arquitectura/funciones/` y las rondas en
  `arquitectura/talento/rondas/`, escritas igual y revisadas por la misma
  herramienta.
- **Por qué ahora:** no hay ninguna función ni ninguna ronda escrita con
  ninguno de los dos formatos, en ninguna rama (revisado el 8-dic-2026).
  Unificar hoy no obliga a convertir ningún documento. Cada plan que se escriba
  antes suma uno.
- **Costo: S/ 0.** Una solicitud de herramientas y documentos, sin código del
  producto.

## Cómo están hoy

Como una tienda con dos cuadernos de pedidos: los dos sirven, pero cada
vendedor anota distinto, y quien cuadra la caja tiene que aprender a leer los
dos.

| Punto | Funciones (siete fases) | Rondas de Talento |
|---|---|---|
| Dónde | `arquitectura/funciones/` | `arquitectura/talento/rondas/` |
| Nombre de la carpeta | `AAAA-MM-DD-nombre` (`2026-12-09-cobro-parcial`) | Libre en minúsculas, por costumbre el número de la ronda (`r8`); no puede llamarse `plantilla` |
| Los tres archivos | `especificacion.md`, `plan.md`, `tareas.md` | `alcance.md`, `plan.md`, `tareas.md` |
| Plantilla | No hay: el formato está en su `LEEME.md` y las skills escriben desde él | La carpeta `plantilla/`, que se copia |
| Cabecera | En líneas propias: `Autor: XX` y `Fecha: AAAA-MM-DD`; la especificación suma `Cumple:` | En una línea: `Ola: 0. Aprobado por: nombre, el 0-dic-2026.` (el plan dice además «Parte del alcance de `alcance.md`») |
| Quién queda escrito | Quien **hizo** cada fase | Quien **aprobó** el alcance y el plan |
| Cómo se nombra a la persona | Iniciales de `funciones/equipo.json` (DR, DN, FE, FA) | La plantilla pide un nombre; las propuestas de Talento usan el cargo |
| Quién aprueba | Un administrador, al unir; puede ser quien lo escribió (`06-antes-de-unir.md`) | La fundadora aprueba el alcance y el plan; las tareas, nadie. Desde el candado, además, un administrador al unir |
| Fecha | `2026-12-09` | `9-dic-2026` |
| La ola | No va: la dice cada requerimiento | `Ola: N` en la cabecera |
| Qué cumple | Línea `Cumple:` con requerimientos (RF-VEN-03) o reglas de las bases (BD-01) | Sección «Requerimientos», una lista de RF-TAL con su nombre |
| Secciones del primer documento | Para qué, Quién lo usa, Lo que hace, Lo que cumple, Fuera de alcance, Terminado cuando, Dudas, Aclaraciones | Para qué, Qué entra, Qué queda fuera, Requerimientos, Lo que faltaba decidir, Termina cuando |
| Lo que falta decidir | `[NECESITA ACLARACIÓN: …]` en la especificación; `/aclarar` responde en «Aclaraciones», con iniciales y fecha. `pnpm funciones` no deja plan con dudas abiertas | La skill `grilling`; lo decidido va a `propuestas/talento.md`, con fecha y quién decidió, y el alcance lo enlaza |
| Secciones del plan | Lo que se construye, Decisiones, Pruebas, Riesgos, Skills y revisores | Qué se toca (tabla), Decisiones, Qué puede fallar, Qué no cambia |
| Cómo se escribe una decisión | «Decidí», «Descarté», «Se rompe si» | «Se decidió», «Se descartó», «Se rompe si» |
| Una tarea | `- [ ] T1 Texto. Cumple: … Hecho cuando: …` | `- [ ] **T1** Texto. Necesita: T1. Cumple: … Hecho cuando: …` |
| De qué depende una tarea | Del orden de la lista | De su línea «Necesita:» |
| Tamaño de una tarea | Unos 30 minutos | Cabe en un commit |
| Tarea hecha | `- [x] … (hecha por XX, AAAA-MM-DD)`, obligatorio | `- [x]`, sin más |
| Cabecera de `tareas.md` | `Autor:` y `Fecha:` | Ninguna |
| Quién revisa la forma | `pnpm funciones`, dentro de `pnpm verificar` | Nadie |
| Cuándo termina | `/validar`: cada código con su prueba, «Terminado cuando» y un veredicto | «Termina cuando» de su alcance y el informe por ola |
| La constitución | `bases/00-constitucion.md`, que escribe `/constitucion` (todavía no existe) | Los nueve principios al inicio de `talento/RF-TAL.md` (unidos en #287) |

## Lo que ya se mezcló sin que nadie lo decidiera

Las dos formas se tocan en cinco puntos, y en cada uno el resultado depende de
quién escriba primero:

1. **El candado de Talento revisa que existan tres archivos, no qué dicen.**
   `pnpm funciones` lee solo `arquitectura/funciones/`. Una ronda con un
   `alcance.md` de una línea, un `plan.md` vacío y un `tareas.md` con
   `- [ ] T1` pasa el gancho y la revisión de GitHub. Una función así no pasa
   `pnpm verificar`.
2. **`/implementar` escribe la marca de las funciones en las rondas.** En una
   ronda pregunta las iniciales y agrega `(hecha por XX, AAAA-MM-DD)`, que su
   plantilla no prevé. La revisión de GitHub acepta la tarea marcada con o sin
   esa marca. Un mismo `tareas.md` de Talento puede terminar con tareas de las
   dos formas.
3. **Las tareas se leen de dos formas.** El gancho entiende `**T1**` y `T1`
   (`numeroDeTarea`); `pnpm funciones` solo `T1`. Una ronda que salta de T1 a
   T3, o con una tarea sin «Cumple:», no la frena nadie.
4. **Cada skill carga la diferencia.** `/implementar` y `/validar` dicen «la
   especificación (o el alcance, en una ronda de Talento)». Cada regla nueva de
   las siete fases se escribe dos veces o deja fuera a Talento.
5. **Dos constituciones que no se conocen.** `/constitucion` lee `CLAUDE.md`,
   las bases y `requerimientos/LEEME.md`, pero no `talento/RF-TAL.md`. Cuando
   escriba `00-constitucion.md`, no sabrá que Talento ya tiene nueve
   principios más.

Y uno de privacidad: la plantilla de las rondas pide «Aprobado por: nombre».
`requerimientos/LEEME.md` deja fuera del repositorio público los nombres y el
reparto del equipo, y las siete fases eligieron iniciales por eso.

## Tres caminos

### A. Las rondas pasan a ser funciones

Un formato, un lugar. Una ronda se escribe como una función más:
`arquitectura/funciones/2026-12-10-talento-r9-avisos-sin-discriminar/`.
`arquitectura/talento/rondas/` desaparece.

- **Gana:** lo más simple. Las herramientas casi no cambian: se quita el
  segundo lugar del candado y la lectura de `**T1**`.
- **Paga:** deshace la decisión del mismo día (#284) de reunir todo lo escrito
  de Talento en `arquitectura/talento/`. Los planes de dos productos quedan en
  una carpeta, y quien lleva Talento busca sus rondas entre las del sistema por
  el nombre.
- **Se rompe si** Talento se va a su propio repositorio, como el sitio el
  2-dic-2026: sus planes quedan mezclados con los del sistema y hay que
  separarlos a mano.

### B. Un formato, dos lugares (recomendado)

Un solo formato, escrito una vez en `arquitectura/funciones/LEEME.md`. Un plan
vive en uno de dos lugares, cada uno con dos datos propios: cómo se llama la
carpeta y quién aprueba. `pnpm funciones`, el gancho y la revisión de GitHub
leen los dos lugares con la misma regla.

- **Gana:** una forma de escribir, una revisión, unas skills sin ramas. Talento
  conserva su carpeta y su numeración de rondas, y si algún día se va a su
  propio repositorio se lleva su carpeta entera. El candado de Talento pasa a
  revisar la forma, igual que el del sistema.
- **Paga:** Talento cambia su plantilla y una palabra (alcance pasa a ser
  especificación). Hay que tocar tres herramientas protegidas por el candado y
  cuatro skills, en una solicitud a la vista.
- **Se rompe si** un lugar empieza a pedir secciones propias («las rondas,
  además, llevan…») y cada pedido se resuelve con una excepción para ese lugar.
  Así vuelve a haber dos formatos, escondidos. La regla que lo evita: lo que un
  lugar necesita entra al formato común para los dos, o no entra.

### C. Dos formatos, cada uno con su revisión

Nadie cambia cómo escribe. `pnpm funciones` aprende a revisar también las
rondas, con sus propias reglas.

- **Gana:** cero trabajo para quien escribe rondas hoy. Cierra el hueco del
  punto 1, que es lo urgente.
- **Paga:** dos formatos para siempre. Cada regla nueva se escribe dos veces:
  en dos guías, en dos revisiones y en una rama de cada skill. Las rondas
  siguen con nombres en vez de iniciales. Quien pasa de Talento al sistema
  aprende dos maneras de escribir lo mismo.
- **Se rompe si** llega un tercer producto con planes propios (la comunidad,
  por ejemplo): ya hay precedente para pedir su formato.

### La recomendación

- **DECIDÍ:** el camino B, un formato y dos lugares.
- **DESCARTÉ:** el A, porque deshace la carpeta de Talento que se acordó el
  mismo día; y el C, porque cada regla futura se paga dos veces y deja dos
  formas de escribir lo mismo en un repositorio que se lee como si lo hubiera
  escrito una sola persona.
- **SE ROMPE SI:** se aceptan excepciones por lugar. La primera vez que una
  sección exista solo para las rondas o solo para las funciones, el camino B se
  volvió el C sin que nadie lo decidiera.

## El formato común, punto por punto

Para el camino B. Toma de cada lado lo que el otro no tenía.

| Punto | Propuesta | Por qué |
|---|---|---|
| Carpeta de una función | `arquitectura/funciones/AAAA-MM-DD-nombre/`, como hoy | La fecha evita que dos personas que empiezan a la vez tomen el mismo nombre |
| Carpeta de una ronda | `arquitectura/talento/rondas/rN-nombre/` (`r9-avisos-sin-discriminar/`) | La constitución de Talento ya cita R9, R12 y R13. El número lo pone quien planifica Talento, no nace cuando alguien empieza, así que el choque que evita la fecha no ocurre. `pnpm funciones` frena dos rondas con el mismo número |
| El primer archivo | `especificacion.md` en los dos | Lo dicen las siete skills, el gancho y el primer principio de Talento («La especificación manda»). «Qué entra» y «Qué queda fuera» de la ronda son «Lo que hace» y «Fuera de alcance» |
| Cabecera | `Autor: XX` y `Fecha: AAAA-MM-DD` en los tres archivos; `Cumple:` en la especificación; `Aprobó: XX, AAAA-MM-DD` en la especificación y el plan (decisión 2, abajo) | Las iniciales cumplen lo que ya decidió el equipo para el repositorio público. La fecha AAAA-MM-DD la puede revisar una máquina |
| La ola | No va en la cabecera | Ya la dice cada requerimiento. Escrita dos veces, un plan puede decir «Ola: 5» y cumplir un requerimiento de la ola 6 |
| Lo que falta decidir | `[NECESITA ACLARACIÓN: …]` y la sección «Aclaraciones», con `/aclarar` | Una sola skill para esta fase. Lo que sobrevive al plan (una regla, un precio, un criterio legal) sigue yendo a las propuestas (`propuestas/talento.md` en Talento) y la especificación lo enlaza. La misma regla para los dos: el detalle de la función en la especificación, la decisión del producto en su propuesta |
| Secciones del plan | Lo que se construye (la tabla de «Qué se toca», cada fila con sus códigos), Decisiones, Pruebas, Riesgos, Qué no cambia y Skills y revisores | «Qué no cambia» viene de las rondas y evita que alguien crea que el plan toca lo que no toca. «Pruebas» viene de las funciones |
| Cómo se escribe una decisión | «Se decidió», «Se descartó», «Se rompe si» | Quien escribe el plan no siempre es quien decide: lo aprueba otra persona (`Aprobó:`) |
| Una tarea | `- [ ] T1 Texto. Necesita: T1. Cumple: … Hecho cuando: …`, sin negrita; «Necesita:» es optativa y solo nombra tareas anteriores | «Necesita:» viene de las rondas: dice qué tareas pueden ir a la vez, algo que el orden solo no dice. Dos personas toman T3 y T4 sabiendo que no se pisan |
| Tamaño | Cabe en un commit, de unos 30 minutos | Las dos reglas dicen lo mismo de dos formas |
| Tarea hecha | `(hecha por XX, AAAA-MM-DD)`, obligatorio en los dos | Talento no tenía constancia de quién hizo cada tarea |
| Plantilla | Se borra `rondas/plantilla/` | Las skills escriben desde el `LEEME.md`. Una plantilla es una segunda copia del formato que se desfasa de la primera, y obliga al candado a excluirla por nombre |
| Cuándo termina | «Terminado cuando» y `/validar` en los dos | Un nombre por sección |
| La constitución | Las dos se quedan donde están. `00-constitucion.md` vale para todo; la de Talento suma sus nueve principios. `/constitucion` lee `talento/RF-TAL.md` y la enlaza, sin copiarla | La de Talento ya está unida (#287) y tiene su revisión. Copiarla haría dos fuentes de lo mismo |

## Lo que cambia en el candado y en `pnpm funciones`

Para el camino B. Para el C, solo los puntos 1, 3 y 6, con reglas propias de
las rondas.

1. **Una sola lista de los lugares de un plan.** Hoy hay dos: el gancho tiene
   `TIPOS_DE_PLAN` (`.claude/hooks/plan-reglas.ts`) y `pnpm funciones` escribe
   `arquitectura/funciones/` a mano (`herramientas/funciones.mjs`). Queda una,
   que leen el gancho, la revisión de GitHub y `pnpm funciones`.
2. **`TIPOS_DE_PLAN`, el lugar de Talento:** sus documentos pasan a
   `especificacion.md` y `plan.md`, y el nombre de la carpeta a
   `^r\d+(-[a-z0-9]+)*$`. Ya no hace falta excluir `plantilla`.
3. **`herramientas/funciones.mjs`** lee los dos lugares. Arriba de las rondas
   solo va `LEEME.md`. Las dos usan el mismo `funciones/equipo.json`.
4. **`herramientas/funciones.ts`:**
   - `revisarFunciones` recibe el lugar (su carpeta y la forma de su nombre)
     en vez de escribir `arquitectura/funciones/` en cada mensaje;
   - frena dos rondas con el mismo número;
   - revisa «Necesita:»: solo tareas anteriores que existen;
   - revisa `Aprobó:`, si se elige en la decisión 2;
   - `numeroDeTarea` deja de leer `**T1**`, que ningún plan usa.
5. **`herramientas/plan-en-la-solicitud.ts`:** ninguna regla cambia. Cambian
   los mensajes que dicen la forma de la carpeta. La marca «hecha por» sigue
   optativa en la revisión de GitHub, porque `pnpm verificar` ya la exige.
6. **Las pruebas, primero:** una ronda con tareas sin «Cumple:» o salteadas, que
   hoy pasa, frena; una ronda llamada `plantilla`, `R9` o con el número de
   otra, frena; «Necesita: T5» en la tarea T3, frena.
7. **Las skills:** `/implementar` y `/validar` dicen «el plan» y su lugar, sin
   la rama de Talento. `/especificar` elige el lugar: si lo que cumple son
   requerimientos RF-TAL, es una ronda y pregunta su número. `/tareas` explica
   «Necesita:». `/constitucion` lee `talento/RF-TAL.md`. La skill `grilling`
   sigue para entrevistar sobre una idea, fuera de las fases.
8. **Los documentos:** `funciones/LEEME.md` pasa a ser el formato de los dos
   lugares y se queda donde está, porque el gancho lo usa como señal de que la
   copia tiene las siete fases (`SENAL`). `talento/rondas/LEEME.md` se reduce a
   lo propio de Talento (el nombre de la carpeta y quién aprueba) y enlaza el
   formato. `talento/CLAUDE.md` dice «especificación» donde dice «alcance».

Los archivos de los puntos 1 a 5 están protegidos por el candado
(`PROTEGIDOS`): el cambio va en su propia solicitud, sin código del producto,
como ya pide la regla.

## Orden

1. #289 y #290 se unen como están. No se reabren para esto.
2. Una solicitud, «Un solo formato de plan», con las pruebas del punto 6
   primero y después los cambios. Antes del primer plan de la próxima ronda y
   de la primera función.
3. Si para entonces ya existe algún plan escrito, se convierte en esa misma
   solicitud. Se cuenta ese día, en todas las ramas.

## Lo que no hace

- No toca R1 a R7: lo que decidieron sigue en `propuestas/talento.md` y en
  `modulos/empleo.md`.
- No cambia quién une a `main` (`06-antes-de-unir.md`), las salidas sin plan,
  la transición del candado ni el informe por ola.
- No cambia los requerimientos ni dónde viven.

## Riesgos

- **Alguien escribe una ronda de memoria, con la plantilla vieja:**
  `pnpm verificar` la frena y el mensaje dice la forma nueva.
- **Dos sesiones abren la misma ronda a la vez:** git avisa del choque al unir
  la segunda, y `pnpm funciones` frena dos carpetas con el mismo número.
- **`Aprobó:` es una constancia, no una firma.** Las últimas 60 solicitudes
  unidas se abrieron con una sola cuenta de GitHub y las unieron dos cuentas.
  GitHub no puede comprobar que las iniciales de `Aprobó:` sean de quien unió.
  Si se quiere que la máquina compruebe quién aprueba en cada lugar,
  `equipo.json` puede decir qué iniciales aprueban en cada uno; no se propone
  hasta que haga falta.

## Lo que hay que decidir

1. **El camino:** A, B (recomendado) o C.
2. **Qué queda escrito de quién aprueba:**
   - `Aprobó: XX, AAAA-MM-DD` en la especificación y el plan, en los dos lugares
     (recomendado). Gana: deja constancia de quién aprobó, que la unión no da
     con una sola cuenta, y Talento conserva lo que pedía, con iniciales. Paga:
     una línea más, que la sesión escribe cuando la persona aprueba.
   - Solo `Autor:`, y aprobar es unir, como las funciones hoy. Gana: nada
     nuevo. Paga: Talento pierde quién aprobó, y nada distingue «lo escribió y
     lo aprobó FA» de «lo escribió FA y nadie más lo leyó».
   - `Aprobó:` solo en las rondas. Es la excepción por lugar que rompe el
     camino B.
3. **El nombre del primer archivo:** `especificacion.md` (recomendado) o
   `alcance.md`.
4. **Cuándo:** una solicitud aparte después de #290 (recomendado), o dentro de
   #289 y #290 antes de unirlas.

## Lo que se decidió el 8-dic-2026

La persona que encargó las siete fases eligió, en las cuatro, la opción
recomendada:

| Decisión | Opción elegida |
|---|---|
| El camino | **B, un formato y dos lugares** |
| Quién aprobó | **`Aprobó: XX, AAAA-MM-DD`** en la especificación y el plan, en los dos lugares |
| El primer archivo | **`especificacion.md`**, también en las rondas |
| Cuándo | **Una solicitud aparte**, cuando estén unidas #289 y #290, antes del próximo plan |

Quien lleva Talento lo confirma al revisar esta solicitud, si no es la misma
persona. Hasta que se una «Un solo formato de plan», las rondas y las funciones
se escriben como dicen hoy sus guías.
