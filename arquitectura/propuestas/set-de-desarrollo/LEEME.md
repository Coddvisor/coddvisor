# Set de desarrollo: skills, subagentes y reglas para el monorepo desde cero

Propuesta del 1-dic-2026, en fase de investigación: todavía no se construye. El porqué y las fuentes están en
`arquitectura/research_notes/skills-y-agentes-2026-12-01.md`. No está activo:
se activa cuando nace el monorepo nuevo, con la aprobación del fundador.

Construye sobre lo ya aprobado en `../desarrollo-aumentado.md`: la revisión
adversaria con cuatro revisores y un verificador (decisión 5), el revisor de
pantallas (decisión 6) y las reglas por carpeta (decisión 4).

## Qué hay

| Carpeta | Va a | Qué es |
|---|---|---|
| `CLAUDE.md` | la raíz del monorepo | Lo que toda sesión lee siempre: corto |
| `rules/` | `.claude/rules/` | Se cargan solas al tocar una carpeta: pantallas, base de datos, servidor |
| `skills/` | `.claude/skills/` | Diez recetas propias y una de terceros traducida, que una sesión sigue cuando la tarea lo pide |
| `agents/` | `.claude/agents/` | Ocho subagentes: un arquitecto y siete revisores |

### Las diez skills

| Skill | Para qué |
|---|---|
| `sistema-de-diseno` | Un componente, un diseño, en la web y la app a la vez; tokens y tema del negocio |
| `pantalla` | Armar una pantalla solo con el catálogo, los cuatro patrones y los cuatro estados |
| `personalizacion` | Volver dato lo que varía, en la capa correcta, y lo que no se vuelve configurable |
| `base-de-datos` | Tablas, migraciones, políticas e índices, y cómo afectan a la sincronización |
| `modulo` | La forma de un módulo, su puerta, su registro y quién hace cumplir sus fronteras |
| `ruta-de-api` | Una ruta de Hono con permiso, negocio activo, transacción, `op_id` y errores claros |
| `sin-conexion` | Qué baja al teléfono, cómo sube lo hecho sin red y cómo se prueba |
| `dinero-y-leyes` | Importes con dinero.js y leyes como datos con fecha |
| `textos` | Cómo habla el sistema y el catálogo de textos por capas |
| `revision-adversaria` | La revisión de cuatro ángulos con verificador, para cambios de riesgo |

### Skills de terceros traducidas

Van en la misma carpeta `skills/`, con su nombre original, su `ORIGEN.md`
(repositorio, commit, licencia y qué se cambió) y el aviso de su licencia.
Entran sin ganchos ni scripts.

| Skill | Para qué | De dónde |
|---|---|---|
| `design-taste-frontend` | Cómo se ven y se mueven las pantallas del sistema, en la web y la app: armado, piezas, letras, sombras, movimiento y modo oscuro, con los colores de la marca | taste-skill 2.5.1 (licencia MIT), traducida y recortada. La aprobó el fundador el 2-dic-2026 (D9 de `arquitectura/research_notes/prueba-de-diseno-2026-12-02.md`) |

Cuando una de estas choca con las bases o con una skill propia, manda la
propia. No se usan `frontend-design` ni `refactoring-ui` para dar estética:
perdieron la prueba a ciegas.

### Los ocho subagentes

| Subagente | Cuándo |
|---|---|
| `arquitecto` | Antes de una función que toca dos módulos o más. Solo lee y devuelve un plan |
| `revisor-de-pantallas` | Al terminar una pantalla o cambiar un componente |
| `revisor-de-base` | Con toda migración nueva |
| `revisor-estados-imposibles` | En la revisión adversaria |
| `revisor-reglas-del-proyecto` | En la revisión adversaria; también caza valores fijos |
| `revisor-privacidad` | En la revisión adversaria: fugas entre negocios y de datos personales |
| `revisor-concurrencia` | En la revisión adversaria, con un PostgreSQL de verdad |
| `verificador` | Al final de la revisión adversaria: descarta lo que no se reproduce |

Los revisores trabajan en su propia copia (`isolation: worktree`) y demuestran
cada hallazgo con una prueba que falla.

## Lo que hace cumplir las reglas de verdad

Una skill es un consejo: la sesión puede no cargarla o no seguirla. La garantía
la dan las revisiones automáticas, que se arman en F0 junto con el monorepo.

| Regla | Revisión automática |
|---|---|
| Ningún control dibujado fuera del catálogo | Biome `noRestrictedElements` (`input`, `button`, `select`, `textarea`, `table`) en aplicaciones y módulos |
| Primitivas nativas y de UI solo en sus paquetes | Biome `noRestrictedImports` con `overrides` por carpeta (`TextInput`, `Pressable`, `radix-ui`, `@rn-primitives/*`, `tailwind-variants`) |
| Ningún color ni medida a mano | Reglas de Tailwind de Biome (en nursery: avisan) y un complemento GritQL propio para `#hex`, `rgb(`, `oklch(` |
| La web y la app con el mismo componente | Prueba de paridad: mismos nombres exportados y props que cumplen el tipo de `ui-recetas` |
| Se ve igual y se puede leer | Storybook, capturas de Playwright y Maestro, axe con `wcag22aa`, mil colores de marca al azar |
| Fronteras entre módulos | dependency-cruiser (ciclos, la base de otro módulo, el núcleo que no conoce módulos) y pnpm con dependencias aisladas |
| Dominio puro | `tsconfig` sin tipos de Node ni del DOM y `noRestrictedImports` |
| Nada fijo | Complementos GritQL propios: comparar contra un país, plan o rubro; valores legales; `sql.raw` |
| Textos | Prueba del catálogo: claves que existen, 25 palabras, sin «·» |
| Base de datos | tbls (comentarios, `tenant_id`, índice de cada clave foránea), Squawk, pruebas de seguridad por fila con `set local role` y de los streams |
| Migraciones aceptadas | Candado de huellas en la revisión de GitHub |

Los complementos GritQL no ven alias ni reexportaciones: atrapan lo común, no
todo. Lo que se escapa lo atrapa `revisor-reglas-del-proyecto`.

## Ganchos que convendría sumar

Cambian `.claude/settings.json`, así que la pared le pregunta al fundador. Una
regla que debe cumplirse siempre va en un gancho, no en una skill.

- Después de editar un archivo: `biome check --write` sobre ese archivo.
- Antes de editar: negar los cambios a una migración ya sellada.
- Al terminar: pedir `pnpm verificar` si hubo cambios (decisión 8).

## Cómo se activa

1. El fundador aprueba esta propuesta.
2. Al crear el monorepo (F0), se copian `skills/`, `agents/` y `rules/` a
   `.claude/`, y `CLAUDE.md` a la raíz, en una solicitud propia.
3. Se comprueba con `/memory` que las reglas cargan al tocar su carpeta. El
   formato de `paths` tuvo fallas silenciosas en algunas versiones de Claude Code.
4. Cada skill se mide con `skill-creator`: al menos tres casos antes de confiar
   en ella, con y sin la skill.
5. Las skills de terceros se suman por fase, con versión fijada, como dice el informe.
   `design-taste-frontend` ya está traducida y se activa con las propias en F0,
   como `grill-me` (D7). Trabaja desde el primer componente.
