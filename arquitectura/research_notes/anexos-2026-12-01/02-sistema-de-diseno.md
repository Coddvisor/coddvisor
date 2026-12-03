# Anexo 02: un diseño por componente en la web y la app, y el tema de cada negocio

Notas de trabajo de la investigación del 1-dic-2026. Las escribió un subagente
de investigación y se guardan sin editar, salvo este encabezado y las rutas de
archivos temporales, que se quitaron. La síntesis y las decisiones están en
[`../skills-y-agentes-2026-12-01.md`](../skills-y-agentes-2026-12-01.md).

Marcas de evidencia: **[L]** o «leído», se abrió la fuente; **[E]** o «extracto»,
solo el resumen de un buscador; **[P]** o «probado», se ejecutó (se repite con
`bench/base/negocio-activo.mjs`); «juicio», conclusión propia. Son datos de
trabajo: se verifican antes de usarlos para decidir.

---

# Un diseño por componente, dos plataformas y el tema de cada negocio (investigación al 1-dic-2026)

**Cómo leí las fuentes.** Esta sesión no puede abrir docs.uniwind.dev, tailwindcss.com, w3.org, designtokens.org, biomejs.dev ni adrianroselli.com. Por eso leí esa misma documentación en sus repositorios fuente de GitHub, y las versiones y fechas en el registro de npm. Marco «leído» lo que abrí y «extracto» lo que solo vi en el resumen del buscador. No modifiqué ningún archivo del repositorio.

**Qué hay hoy en el repositorio (leído)**
- `sistema/` usa npm (tiene `package-lock.json`). No hay `turbo.json` ni `pnpm-workspace.yaml`.
- Ya existen `marca/colores.css`, con los tres niveles de EX-17 y `data-tema="oscuro"`, y `sistema/diseno/medidas.css`.
- La guardia (`herramientas/guardia/`) usa el compilador de TypeScript y mira símbolos. `capas.json` ya lista qué paquetes de npm usa cada capa.
- La regla VF-03 no atrapa `bg-[#ff0000]`, porque el `#` va después de `[`. Tampoco atrapa `oklch(`.

## (a) Arquitectura recomendada

**Decisión:** dos paquetes de UI (web y móvil) con la misma interfaz de props. Comparten una sola fuente de tokens y unas mismas recetas de variantes. No recomiendo una base universal (sección 9).

**Paquetes**
1. **`paquetes/tokens`**: archivos JSON en formato DTCG 2025.10, con tres niveles.
   - Primitivos: escalas de color, radios, espacios y fuentes.
   - Semánticos: primary, primary-foreground, background, foreground, muted, border, ring, destructive, success y warning. El claro y el oscuro salen del módulo Resolver del DTCG.
   - De componente: control-height, cell-padding, radius-control. La densidad entra como un modificador más.
   - Terrazzo genera, a partir de ese JSON:
     - `tema.web.css`: el bloque `@theme` con plugin-tailwind, y `:root` y `[data-tema="oscuro"]` con las `permutations` de plugin-css.
     - `tema.movil.css`: el formato de Uniwind, `@layer theme { :root { @variant light/dark {…} } }`, usando la función `prepare` de plugin-css. Está documentada para envolver el CSS en cualquier selector, pero no lo probé.
     - `nombres.ts`: la lista tipada de variables que el tema del negocio puede tocar.
2. **`paquetes/ui-recetas`**: recetas `tv()` que solo usan clases de token (`bg-primary`, `rounded-control`, `h-control`), más los nombres de variantes y los tipos de props (`BotonProps`).
3. **`paquetes/ui-web`**: componentes de shadcn (base Radix), instalados con su modo monorepo. Cada uno extiende la receta común con `extend` y agrega lo propio de la web (`hover:`, `focus-visible:`, `inline-flex`). La tabla es TanStack Table (9.3.1) más el componente Table de shadcn.
4. **`paquetes/ui-movil`**: React Native Reusables, de su registro para Uniwind, con los mismos nombres y props. Agrega lo propio del celular (`active:`, `flex-row`).
5. **`paquetes/tema-negocio`**: una función pura `(colorMarca, radio, densidad, tipografía) → {claro, oscuro, informe}` hecha con culori. Corre en el servidor al guardar y en el cliente para la vista previa.
6. **Las aplicaciones** importan solo de ui-web o de ui-movil.

**Camino de un token:** JSON → Terrazzo → CSS → Tailwind (web, con `@import`) o Uniwind (Metro, con `cssEntryFile`) → utilidad `bg-primary` → receta `tv()` → componente.

**Cómo se aplica el tema del negocio**
- **Al guardar:** el servidor genera la paleta en OKLCH, valida el contraste y guarda el resultado versionado como dato del negocio. Nunca guarda CSS crudo.
- **En la web:** antes del primer pintado, se escriben las variables en `:root` y en `[data-tema="oscuro"]`.
  - Funciona porque Tailwind convierte cada variable de `@theme` en una variable CSS que la utilidad lee (leído).
  - Trampa: con `@theme inline`, la utilidad copia el valor. Si ese valor es literal, sobrescribir la variable no cambia nada. Dentro de `inline` solo deben ir referencias `var(--x)` (leído).
  - Modo oscuro: `@custom-variant dark (&:where([data-tema=oscuro], [data-tema=oscuro] *));` (leído).
- **En el celular:** antes de ocultar la pantalla de carga, se llama `Uniwind.updateCSSVariables('light', claro)` y luego `('dark', oscuro)`.
  - La firma `updateCSSVariables(theme, variables)` está confirmada en el código fuente (leído). Existe desde la versión 1.1.0, del 4-dic-2025 (extracto del buscador más la fecha de npm).
  - En nativo los valores quedan solo en memoria (`UniwindStore.vars`), así que hay que reaplicarlos en cada arranque desde la copia local, también sin red.
  - La variable debe existir antes en todos los temas; si falta en uno, falla al correr (leído).
  - La vista previa usa `<ScopedVariables>` (desde 1.11). El modo oscuro se elige con `Uniwind.setTheme('system' | 'light' | 'dark')` (leído).

**Qué puede personalizar cada negocio**
- Un color de marca y el logo.
- El radio, de una lista de tres.
- La densidad cómoda o compacta, solo en la web. En el celular se mantienen los 48 px que exige EX-18.
- La tipografía, de una lista cerrada. En nativo cada fuente va empaquetada en la app, y Uniwind acepta una sola familia sin respaldo (leído).
- Nunca: neutros, colores de texto, estados (error, aviso, correcto), el anillo de foco ni los primitivos.

**Decisión pendiente para el fundador: los nombres de los tokens semánticos.** shadcn, React Native Reusables y las reglas de Biome usan `primary`, `foreground` y similares. EX-17 pide papeles en español (`--boton`, `--tinta`). Propongo nombres en inglés, porque CLAUDE.md pide inglés para lo técnico. La otra opción obliga a reescribir las clases de cada componente que se copie.

**Color elegido por el cliente**
- **Generar la paleta:** se pasa el color a OKLCH con culori (exporta `wcagContrast`, `toGamut` y `clampChroma`; leído en el paquete 4.0.2). Hay dos modelos:
  - El generador de paletas propias de Radix (licencia MIT): trabaja en OKLCH, arma 12 pasos y elige el color del texto con APCA (leído).
  - Leonardo: genera colores por razón de contraste objetivo y acepta `formula: 'wcag2' | 'wcag3'` (leído).
- **Validar con WCAG 2.2 nivel AA**, como exige EX-18: 4.5:1 para texto y 3:1 para componentes. APCA sirve solo como señal secundaria; el borrador de WCAG 3 dice «The contrast algorithm used in WCAG 3 is yet to be determined» (leído en el repositorio w3c/wcag3).
- **Si el color no pasa, no se rechaza:**
  1. El color exacto queda para la identidad: logo, franja y gráficos, siempre sin texto encima.
  2. Para botones y enlaces se mueve solo la luminosidad en OKLCH hasta pasar, con texto blanco o tinta (el que dé más contraste).
  3. Si ninguno de los dos pasa, se usa la paleta por defecto y se explica con una vista previa.

## (b) Herramientas

| Herramienta | Versión y fecha (npm) | Veredicto |
|---|---|---|
| DTCG 2025.10 | estable, 28-oct-2025 | **Adoptar** como formato fuente (leído en el README del repositorio). |
| Terrazzo | 2.11.0, 27-nov-2026 | **Adoptar.** Desde la 2.0 (17-mar-2026) cumple «Full support for the DTCG v2025.10 spec, including resolvers» y tiene plugin oficial para Tailwind v4 (leído). |
| Style Dictionary | 5.8.0, 3-nov-2026 | **No.** Soporta 2025.10 por partes (color en 5.3, dimensión en 5.4, duración en 5.7). Su changelog no menciona el Resolver ni un formato oficial para Tailwind v4 (leído). |
| Tailwind CSS | 4.3.5 | **Adoptar.** |
| Uniwind | 1.14.0, 17-nov-2026 | **Adoptar**; la versión gratuita basta. Pide Expo SDK 54+ y React Native 0.81+ (leído). |
| React Native Reusables | CLI 0.7.1, 14-mar-2026 | **Adoptar como base, con reservas.** Su registro para Uniwind comparte 29 de los 64 componentes de shadcn. Faltan, entre otros: table, calendar, combobox, command, sheet, drawer, sidebar, sonner, form, field, slider y pagination (leído; comparé los dos registros). No pude ver la actividad del repositorio. |
| tailwind-variants | 4.1.0, 26-nov-2026 | **Adoptar.** Tiene slots, `extend` múltiple y su propia fusión de clases, sin depender de tailwind-merge. Uniwind lo documenta (leído). |
| cva | 0.7.1 (nov-2024); la 1.0 sigue en beta | **No** para recetas propias. Queda en el código copiado hasta migrarlo. |
| Registro de shadcn y su servidor MCP | shadcn 4.23.1 | **Útil, no imprescindible.** Acepta registros privados con encabezados, y un repositorio de GitHub con `registry.json` sirve de registro sin servidor (leído). Ayuda a que los asistentes encuentren los componentes propios. |
| Biome | 2.6.9 | **Opcional**, solo por sus reglas de Tailwind, que siguen en nursery. |
| @shadcn/lint | 0.2.5 | Alternativa con ESLint u Oxlint. |
| turbo boundaries | turbo 2.11.13 | **No.** Sigue siendo «Experimental» (leído), y `capas.json` ya cubre lo mismo. |
| Storybook | 11.0.0, publicado hoy | **Adoptar.** Para nativo: `@storybook/react-native` 11 en el aparato y `@storybook/react-native-web-vite` con el plugin `uniwind/vite` (leído). Conviene esperar los primeros parches. |
| Playwright `toHaveScreenshot` | 1.65.2 | **Adoptar**, en un entorno fijo: el renderizado cambia con el sistema y el equipo (leído). |
| @axe-core/playwright | 4.14.1 | **Adoptar** con la etiqueta `wcag22aa`; las reglas de WCAG 2.2 vienen apagadas (leído). |
| Maestro `assertScreenshot` | — | **Adoptar** para las pantallas nativas clave (leído). |
| Chromatic | complemento 5.6.1 | **No por ahora.** Es de pago y su soporte para nativo está en acceso anticipado (extracto). Contratarlo lo decide el fundador. |
| Componentes DOM de Expo | SDK 58 | Solo como salida de emergencia para piezas web (un gráfico, un editor), no para la UI base. |

## (c) Cómo hacer cumplir la regla

**Lo que pidió verificar de Biome 2.**
- **Prohibir `<input>`:** sí. La regla `noRestrictedElements` existe desde 2.0.0 y está pensada para obligar a usar un componente propio (leído).
- **Prohibir importar `TextInput` de react-native fuera de `packages/ui`:** sí. `noRestrictedImports` acepta `importNames`, y los `overrides` permiten limitarla por carpeta (leído).
- **Prohibir clases como `bg-[#ff0000]`:** sí, con `noTailwindArbitraryValue` (desde 2.5.7, categoría color).
  - `noTailwindRawColors` (desde 2.5.15) atrapa `bg-red-500`, pero «does not check arbitrary values».
  - `noTailwindRestyledComponents` (desde 2.6.0) reporta `<Button className="rounded-none">`.
  - Las tres siguen en nursery, es decir, no son estables (leído en el código fuente).
- **Complementos GritQL:**
  - Desde 2.5 (5-jun-2026) aceptan `includes` por carpeta y correcciones automáticas.
  - Desde 2.6 (15-oct-2026) existen complementos en JavaScript, en vista previa para desarrolladores.
  - GritQL sí reconoce JSX e imports, pero «no tienen acceso al modelo semántico» (leído), así que no ve alias ni reexportaciones.
- **Con ESLint:** `no-restricted-imports` (con `paths` e `importNames`) y `no-restricted-syntax` (por ejemplo `JSXOpeningElement[name.name='input']`).

**Recomendación para este repositorio:** ampliar la guardia, que ya mira símbolos, en lugar de sumar otro linter.
- **DI-01:** en `aplicaciones/*` no se usan `input`, `select`, `textarea`, `button` ni `table` como elementos JSX directos.
- **DI-02:** fuera de ui-movil no se importan de react-native `TextInput`, `Text`, `Pressable`, `Switch`, `Modal` ni `Touchable*`. La regla resuelve el símbolo, no el nombre.
- **DI-03, en `capas.json`:** solo ui-web y ui-movil pueden usar `radix-ui`, `@rn-primitives/*`, `tailwind-variants` y `class-variance-authority`.
- **DI-04, prueba de paridad:** ui-web y ui-movil exportan los mismos nombres, y cada componente cumple (`satisfies`) el tipo de props de ui-recetas.
- **Ampliar VF-03:** que atrape `-[#`, `oklch(`, `color(`, `lab(` y las clases de paleta (`bg-red-500` y similares).
- **Pruebas automáticas:**
  - Cada componente en Storybook, en claro y oscuro, con el tema por defecto y tres colores extremos (amarillo, casi negro y neón), y en las dos densidades.
  - Capturas con Playwright más axe con `wcag2aa` y `wcag22aa`.
  - Una prueba que pasa mil colores al azar por el generador y exige que toda pareja de texto y fondo llegue al umbral de contraste.

## (9) Base universal frente a dos paquetes

- React Native Web convierte roles en elementos, pero su lista no incluye table, tr ni td (leído en `propsToAccessibilityComponent.ts`). Una tabla densa quedaría hecha de divs con ARIA. Que eso empeore copiar celdas o imprimir es una inferencia mía; no lo medí.
- React Native Reusables no tiene tabla, calendario, combobox, command ni sidebar, que es justo lo que pide la oficina.
- Expo dice de sus componentes DOM: «We recommend building truly native apps using universal primitives… DOM components only support standard JavaScript, which is slower» (leído).
- El costo de dos paquetes es construir cada componente dos veces. Se mitiga con tokens, recetas y tipos compartidos, la prueba de paridad y las capturas.
- **Veredicto:** dos paquetes.

## (d) Riesgos

1. Que los dos paquetes se separen con el tiempo; lo frenan DI-04 y las capturas.
2. React Native Reusables tiene 35 huecos, la tabla entre ellos; depende de un equipo pequeño.
3. Las reglas de Biome en nursery y turbo boundaries pueden cambiar.
4. Inyección de CSS: cada valor del negocio se valida y se vuelve a escribir desde culori, nunca como texto crudo.
5. Que el tema cargue tarde y se vea un parpadeo, o que falte sin red; se aplica antes de pintar o del arranque y se guarda una copia local.
6. Si a un tema de Uniwind le falta una variable, la app falla al correr.
7. Cada fuente agrega peso a la app (EX-20).
8. Storybook 11 salió hoy.
9. Las utilidades propias como `h-control` necesitan `twMergeConfig` desde `tailwind-variants/config`, o la fusión puede borrar clases (leído).
10. Uniwind Pro y Chromatic son de pago: los decide el fundador.

## (e) Fuentes (consultadas el 1-dic-2026)

- Versiones del DTCG: https://github.com/design-tokens/community-group/blob/main/README.md (2025.10, 28-oct-2025); anuncio: https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/ (extracto)
- Terrazzo: https://github.com/terrazzoapp/terrazzo/blob/main/packages/cli/CHANGELOG.md, …/www/src/pages/docs/integrations/tailwind.md y …/css.md
- Style Dictionary: https://github.com/amzn/style-dictionary/blob/main/CHANGELOG.md
- Tailwind: https://github.com/tailwindlabs/tailwindcss.com/blob/main/src/docs/theme.mdx y …/dark-mode.mdx
- Uniwind: https://github.com/uni-stack/uniwind/blob/main/skills/uniwind/references/theming.md, …/styling-patterns.md, …/SKILL.md, …/setup.md; código: …/packages/uniwind/src/core/config/config.ts y config.native.ts
- React Native Reusables: https://github.com/founded-labs/react-native-reusables/blob/main/apps/docs/registry/uniwind.json
- shadcn: https://github.com/shadcn-ui/ui/tree/main/apps/v4/content/docs (registry/namespace, authentication, github, (root)/mcp, monorepo, theming); registro: …/apps/v4/registry/bases/radix/ui/_registry.ts
- tailwind-variants: https://github.com/heroui-inc/tailwind-variants/blob/main/README.md
- Biome: https://github.com/biomejs/website/blob/main/src/content/docs/en/linter/plugins.mdx, …/blog/biome-v2-5.mdx (5-jun-2026), …/blog/biome-v2-6.mdx (15-oct-2026); reglas en https://github.com/biomejs/biome/tree/main/crates/biome_js_analyze/src/lint
- @shadcn/lint: https://github.com/shadcn-ui/lint
- Turborepo: https://github.com/vercel/turborepo/blob/main/apps/docs/content/docs/reference/boundaries.mdx
- Storybook: https://github.com/storybookjs/storybook/blob/next/docs/releases/migration-guide.mdx y …/docs/writing-tests/accessibility-testing.mdx
- Playwright: https://github.com/microsoft/playwright/blob/main/docs/src/test-snapshots-js.md; axe: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
- Maestro: https://github.com/mobile-dev-inc/maestro-docs/blob/main/api-reference/commands-available/assertscreenshot.md
- Chromatic para nativo: https://chromatic.com/docs/react-native (extracto)
- Generador de Radix: https://github.com/radix-ui/website/blob/main/components/generate-radix-colors.tsx; Leonardo: https://github.com/adobe/leonardo/blob/main/packages/contrast-colors/index.d.ts
- Borrador de WCAG 3: https://github.com/w3c/wcag3/blob/main/guidelines/groups/text-and-wording/text-appearance/text-contrast-sufficient-minimum.md; reseña de abril de 2026: https://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html (extracto)
- Expo, componentes DOM: https://github.com/expo/expo/blob/main/docs/pages/guides/dom-components.mdx
- React Native Web: https://github.com/necolas/react-native-web/blob/master/packages/react-native-web/src/modules/AccessibilityUtil/propsToAccessibilityComponent.ts
- Versiones y fechas: https://registry.npmjs.org/ (uniwind, tailwindcss, storybook, @storybook/react-native, @terrazzo/cli, style-dictionary, tailwind-variants, cva, @biomejs/biome, turbo, culori, expo, react-native)
