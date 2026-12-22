# Las rondas de Talento

Talento se construye por rondas. Una ronda es una parte que se puede usar sola
(publicar un aviso, postular, la entrevista) y se une a `main` en una o varias
solicitudes.

**Una ronda es un plan como cualquier otro.** Se escribe en el formato común de
todo el repositorio, `../../funciones/LEEME.md`, con las siete fases
(`/especificar`, `/aclarar`, `/planear`, `/tareas`, `/implementar`,
`/validar`), y la revisan `pnpm funciones`, el gancho y la revisión de GitHub
«Plan antes del código», igual que una función del sistema. Aquí va solo lo
propio de Talento. (Cambio del 8-dic-2026: antes cada ronda tenía su
`alcance.md`, su plantilla y su forma de escribir las tareas;
`../../propuestas/un-solo-formato-de-plan.md`.)

## Lo propio de Talento

| Qué | Cómo |
|---|---|
| La carpeta de una ronda | `rN-nombre-corto/`, aquí: `r9-avisos-sin-discriminar/`. El número lo pone quien planifica Talento, y dos rondas no lo repiten |
| Lo que cumple | Los requerimientos de `../RF-TAL.md`. Uno nuevo o cambiado se escribe ahí, con sus casos «Dado, cuando, entonces»: la especificación solo lo nombra. También puede cumplir los no funcionales de `../../requerimientos/` que le tocan, como RNF-SEG-01 o RNF-SEG-07 (cambio del 11-dic-2026) |
| Quién aprueba | La especificación y el plan, cualquier integrante activo de `equipo.json`: su «Aprobó:» lleva sus iniciales. Las tareas no se aprueban aparte: las arma y las sigue quien construye. (Cambio del 20-dic-2026: antes aprobaba la fundadora.) |
| Lo que se decide | Lo que sobrevive a la ronda va a `../propuestas/talento.md`, con su fecha y quién decidió. La especificación lo enlaza |
| La constitución | Los principios del comienzo de `../RF-TAL.md`, que se suman a los de todo el repositorio |

Si al construir aparece algo que la especificación no previó, se detiene la
tarea y se vuelve a `/especificar` en modo cambio. No se decide en el código.

**Una ronda en pausa** lleva `En pausa: AAAA-MM-DD` en la cabecera de su
especificación (`../../funciones/LEEME.md`, «La cabecera»), lo dice arriba de
sus tres archivos, con el porqué y qué hace falta para retomarla, y su
especificación lo anota en «Aclaraciones». Mientras esté en pausa, el gancho
no deja escribir su código y la revisión «Plan antes del código» frena la
solicitud que la nombra, aunque traiga también una salida. Lo que entre por
una salida sin nombrarla lo juzga quien aprueba. Se retoma con `/especificar`
en modo cambio. (Cambio
del 11-dic-2026: R14 es la primera ronda en pausa. Cambio del 12-dic-2026:
antes, la pausa solo la veía quien revisaba la solicitud.)

## Las rondas anteriores

R1 a R7 se hicieron antes de esta carpeta. Lo que se decidió en cada una está
en `../propuestas/talento.md` y en `../../modulos/empleo.md`, en las secciones
que nombran su ronda, y en sus solicitudes en GitHub.
