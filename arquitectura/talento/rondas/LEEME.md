# Las rondas de Talento

Talento se construye por rondas. Una ronda es una parte que se puede usar sola
(publicar un aviso, postular, la entrevista) y se une a `main` en una o varias
solicitudes. Cada ronda tiene aquí su carpeta, con tres archivos:

| Archivo | Qué dice | Quién lo aprueba |
|---|---|---|
| `alcance.md` | Qué entra, qué queda fuera, qué requerimientos cumple y cuándo está terminada | La fundadora |
| `plan.md` | Qué se toca, en qué orden, qué se decidió y qué puede fallar | La fundadora |
| `tareas.md` | La lista de tareas, una por commit, cada una con la prueba que la da por hecha | Nadie: la arma y la sigue quien construye |

## Cómo se hace una ronda

1. **El alcance.** Copie `plantilla/` con el nombre de la ronda (`r8/`) y
   llene `alcance.md`. Los requerimientos nuevos o cambiados se escriben en
   `../RF-TAL.md`, con sus casos «Dado, cuando, entonces»: el alcance solo los
   nombra. Una sola fuente para cada requerimiento.
2. **Lo que falta decidir.** Se pregunta con la skill `grilling`, de una
   ronda de preguntas a la vez. Lo decidido va en `../propuestas/talento.md`,
   con su fecha y quién decidió, como las rondas anteriores. El alcance lo
   enlaza.
3. **El plan.** Si la ronda toca dos módulos o más, una tabla nueva o algo que
   el negocio debe poder cambiar, primero lo planifica el subagente
   `arquitecto`. Cada decisión de estructura dice qué se decidió, qué se
   descartó y en qué caso se rompe.
4. **Las tareas.** En orden: una tarea empieza cuando terminaron las que
   necesita. Cada una empieza por su prueba, que falla, y termina cuando pasa.
5. **La validación.** La ronda termina cuando cumple lo que dice «Termina
   cuando» de su alcance y el informe por ola de `pnpm verificar` muestra cada
   requerimiento suyo con una prueba que corrió y pasó.

Si al construir aparece algo que el alcance no previó, se detiene la tarea y
se vuelve al paso 2. No se decide en el código.

## Las rondas anteriores

R1 a R7 se hicieron antes de esta carpeta. Lo que se decidió en cada una está
en `../propuestas/talento.md` y en `../../modulos/empleo.md`, en las secciones
que nombran su ronda, y en sus solicitudes en GitHub.
