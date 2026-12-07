# Origen de `design-taste-frontend`

Skill de terceros, traducida y adaptada como pide la sección 7 de
`arquitectura/research_notes/skills-de-terceros-2026-12-02.md`.

Las notas de investigación que se citan aquí están en
`arquitectura/research_notes/`, y las variantes de la prueba en `bench/`.

## De dónde viene

| Dato | Valor |
|---|---|
| Repositorio | github.com/Leonxlnx/taste-skill |
| Carpeta | `skills/taste-skill/`, con `name: design-taste-frontend` |
| Versión | 2.5.1 |
| Commit | `952435f63acece7d2fcb4b4d3c1786c1c43603e0` |
| Licencia | MIT, Copyright (c) 2026 Leonxlnx. El aviso va entero en `LICENCIA.txt` |
| Fecha de la revisión | 2-dic-2026 |
| Lo que se leyó para traducir | `SKILL.md` entero; de `references/`: `system.md`, `motion.md`, `icons.md`, `copy-voice.md` y `cards.md`; los valores de `assets/system.css`, `assets/motion/` y `assets/icons/icon.css` |
| Lo que no se hizo | No se corrió ningún script del kit ni su instalador para esta traducción |
| La prueba | `arquitectura/research_notes/prueba-de-diseno-2026-12-02.md`, secciones 4 y 5 |

## La aprobación

El fundador aprobó el 2-dic-2026 que la skill entre al set de desarrollo para
las pantallas del sistema, en la app y en la web (decisión D9, en
`arquitectura/research_notes/investigacion-del-stack-indice.md`).

Ganó a ciegas en las cuatro pantallas de la prueba, primero con su paleta y
después con los colores de la marca. Entra con las condiciones de la sección
5.4 de la prueba:

- traducida al español, con su nombre en inglés;
- con los colores de `marca/colores.css`, nunca con su reparto de paleta;
- sin sus reglas de sitio de empresa ni su control final como gancho;
- con modo oscuro.

**No se usa para el sitio público:** su portada no gustó.

**Las letras (D10):** el fundador aprobó el 3-dic-2026 las de la versión que
ganó: Geist, y Geist Mono en códigos y comprobantes. Ganaron la ronda a ciegas
de letras en las cuatro pantallas. Las de la marca, Space Grotesk y Space Mono,
siguen en el logo y el sitio. Licencia de Geist: SIL Open Font License 1.1
(github.com/vercel/geist-font, leída el 3-dic-2026).

## Qué se quitó y por qué

| Qué | Por qué |
|---|---|
| **Las reglas de sitio:** el héroe y su entrada al cargar, una sección por pantalla, los momentos repartidos, los fondos y los efectos (sombreadores, WebGL, escenas), las secciones y su biblioteca, las fotos y su búsqueda, los logos de otras marcas, las metas para compartir, el menú fijo de sitio, el pie, los formularios de reserva, las direcciones y los horarios | Miden una página de venta. Una pantalla de trabajo no tiene héroe ni momentos: la pantalla misma es el producto. En la prueba, su control marcó esas reglas como fallas en pantallas donde no aplican (notas del kit en `bench/`) |
| **Los bucles de las tarjetas y los números que cuentan** | Son de páginas de tecnología. En el sistema, un importe se muestra de una vez |
| **El reparto de paleta y de letras** (sus órdenes `deal`, `css` y `brand`) y la regla de repartir en vez de elegir | Coddvisor ya tiene marca. La tercera ronda probó que gustó la skill, no su paleta. Por lo mismo se quitó su prohibición del violeta: los colores los dice la marca |
| **Todos los scripts y el control final con gancho:** el gancho al cerrar, que corría su revisión hasta 10 minutos, y sus controles de consistencia, armado, capturas, peso, fotos, íconos y momentos, más el instalador | La sección 7 de la nota de terceros: sin ganchos ni scripts salvo que un administrador del repositorio los apruebe. Esos controles los hacen los del set: Biome, Storybook, Playwright, axe y Maestro |
| **`copy-lint`** y su revisor de títulos | Buscan palabras en listas en inglés. En español dan avisos falsos o no revisan nada (prueba, sección 6) |
| **La capa de textos de venta:** la ficha de hechos, los registros de voz, el presupuesto de recursos y la prueba de poner el nombre de un rival | Sirven para textos de una página de venta. Cómo habla el sistema lo manda `textos` |
| **Las comparaciones con otras empresas:** el original pone de vara los sitios de dos empresas, nombra a otras para describir cada estilo de botón y de tarjeta, y mide sus tarjetas contra las de ellas | `CLAUDE.md`: ni el sitio ni el sistema nombran, comparan ni ponen de ejemplo a otra empresa. Se quitaron todas. La vara ahora es `04-experiencia.md` y el resultado de la prueba |

## Qué se adaptó

- **Los colores, a los papeles de la marca.** Es la tabla de la tercera ronda
  (`bench/diseno/variantes/design-taste-frontend-marca/notas.md`):
  - la tinta del kit es `--tinta`; su texto suave, `--texto-3`;
  - su botón lleno es `--boton` con `--boton-texto`;
  - su secundario tonal es `--boton-2` con `--boton-2-texto`;
  - su foco y lo elegido van en `--enlace`, porque el ámbar no llega a 3 a 1
    sobre claro;
  - sus líneas son `--borde` y `--borde-fuerte`; su tarjeta, `--tarjeta`; su
    superficie, `--superficie`; su error, `--error`.
- **El acento.** El kit pide un solo acento y casi nada de color. Con la marca:
  el ámbar solo en el botón principal, y el azul solo en lo que se toca o se
  elige.
- **El CSS, a tokens y recetas.** Ningún valor se pega. Las medidas entraron a
  `paquetes/tokens` el 7-dic-2026, por `sistema-de-diseno`;
  `references/medidas.md` guarda de dónde salió cada una y cómo se llama en los
  tokens. Las mezclas de color que el kit escribe dentro de cada
  regla pasan a ser tokens que arma el tema del negocio.
- **Las tres escalas de radio del kit** sirven de lista cerrada para el radio
  que elige el negocio.
- **La voz, a `textos`.** De su capa de voz quedan cuatro hábitos que ya caben
  ahí: hechos en vez de adjetivos, el botón como verbo, sin signos de
  admiración, y errores cortos que dicen qué hacer.
- **El modo oscuro, agregado.** La versión que ganó no lo tenía y el fundador lo
  pidió. La luz de 1 px de la tarjeta oscura y la sombra más honda salen del
  propio kit (`references/cards.md` y `assets/motion/motion.css`).
- **El método.** El original planea la página por pantallas, pide decir por qué
  se mueve cada cosa y cierra con una lista y una mirada contra los sitios de
  referencia. Aquí queda: la idea en una frase, la tarea, el patrón y el para qué
  de cada movimiento antes de construir; y al final una autocrítica de dos o tres
  líneas por pantalla, como pidió el encargo de la prueba
  (`bench/diseno/encargo.md`).
- **La escala de títulos,** un paso más chica: la del kit es para sitios. Así lo
  hizo la versión que ganó.
- **Las alturas:** el botón del kit mide 44; lo principal sube a 48 (EX-18). En
  la web, botones, enlaces y campos van a 48, porque así lo revisa la prueba
  de EX-18. Los 44 y 36 que usó la versión que ganó quedan solo para el
  teléfono hasta que un administrador del repositorio decida otra cosa.
- **Los logos:** la versión que ganó dibujó el de una plataforma de mensajes,
  con la excepción que el fundador aprobó solo para la prueba en `bench/`. En
  el sistema, una plataforma se nombra con un ícono genérico (`CLAUDE.md`).
- **El teléfono:** solo lo que React Native puede dibujar, sin nada que dependa
  del puntero.
- **Una regla que el kit ya tenía a medias:** la casilla del kit usa un borde
  que llega a 3 a 1. La skill lo pide a todo borde que marque un control. Ver
  la última tabla de `references/medidas.md`.

## Cómo se actualiza

1. Antes de bajar una versión nueva, se pide permiso a un administrador del
   repositorio y se pasa la lista de revisión de
   `skills-y-agentes-2026-12-01.md`, sección 2.
2. Se compara la versión nueva con el commit anotado arriba, solo en los
   archivos que se tradujeron (`SKILL.md`, las cinco referencias, `system.css`,
   `assets/motion/` e `icon.css`).
3. Se traduce **solo la diferencia** que aplica a pantallas de trabajo. Lo de la
   tabla «Qué se quitó» sigue fuera.
4. Si cambia un valor, se cambia en `paquetes/tokens/fuente/` por la skill
   `sistema-de-diseno`, y se anota su fuente en `references/medidas.md`.
5. Se anotan aquí el commit nuevo, la fecha y lo que cambió.
6. Nunca se corre un script del kit ni su instalador sin la aprobación de un
   administrador del repositorio.
