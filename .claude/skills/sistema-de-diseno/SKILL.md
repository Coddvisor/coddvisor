---
name: sistema-de-diseno
description: Crea, cambia o revisa un componente del sistema de diseño de Coddvisor (campo de texto, botón, tabla, diálogo, lista) para la web y la app a la vez, y los tokens de los que sale. Se usa antes de escribir cualquier control que no exista en el catálogo, al cambiar cómo se ve un componente, al tocar colores, radios, espacios o tipografía, o cuando una pantalla pide algo que el catálogo no tiene. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Sistema de diseño

La regla: **un componente, un diseño, en todas partes.** Una pantalla nunca
dibuja un control: lo llama. Si cambia el diseño del campo de texto, cambia en
toda la web y en toda la app, porque hay un solo campo de texto.

Para una pieza de Talento, el dibujo de partida es el de su maqueta navegable,
`prototipos/talento/` (`arquitectura/talento/CLAUDE.md`, «La maqueta que
manda»; cambio del 29-dic-2026, decisión de FA). La pieza sigue siendo una sola
para todo Coddvisor: si el dibujo pide otra forma, es una variante.

## Antes de crear nada

1. Buscar en el catálogo: lo que exportan `paquetes/ui-web/src/index.ts` y
   `paquetes/ui-movil/src/index.ts`, y las historias de Storybook.
2. Si existe, se usa. Si casi sirve, se agrega una **variante**, no un
   componente nuevo.
3. Un componente nuevo nace solo si lo usarán dos pantallas o más, o si es uno
   de los cuatro patrones de 04 (lista, documento, ficha, panel). La lista de
   registros es la `Tabla` del catálogo (EX-29): encabezado `th scope`,
   nombre de la tabla, primera columna fija y, en el teléfono, también la del
   importe principal, con las medidas `--size-table-header` y
   `--size-table-row`. Si el catálogo todavía no la tiene, nace aquí, para la
   web y la app a la vez.
4. Tres casos que ya tienen su forma, para no crear otra pieza (cambio del
   23-dic-2026, ronda R36 de Talento: sin esto, cada pantalla dibujaba la suya):
   - **Volver, salir, reportar:** el botón discreto, que es una variante de
     `Boton` y no un componente aparte. Lleva siempre ícono y palabra, los dos
     en `--texto-2` y nunca en el azul de los enlaces, sin relleno ni
     subrayado, con 48 px de alto (EX-18).
   - **«Postulantes»:** la misma `Tabla`, que pasa a filas que se tocan
     enteras según el ancho de su caja, no el de la pantalla. Es la única lista
     de registros que lo hace en el teléfono (EX-29).
   - **Una lista partida en grupos con sus cantidades:** `Pestanas`, y en la
     computadora, si conviene ver los grupos lado a lado, `Tablero`, con una
     `ListaDeFilas` de `forma="tarjetas"` por columna (cambio del 28-dic-2026,
     ronda R41 de Talento).
   - **La franja al pie de un bloque cobalto:** es del bloque, con su línea fina
     entre los dos. Cómo va lo dice la guía de marca, «La franja de siete
     tonos»; ninguna pantalla la pinta por su cuenta.

## Dónde vive cada pieza

| Pieza | Paquete | Qué guarda |
|---|---|---|
| Tokens | `paquetes/tokens` | JSON en formato DTCG 2025.10 en `fuente/`, en tres niveles: primitivo (`palette.*`, `radius-scale.*`, la escala de espacios `space.0` a `space.32`, `font.family.*` y `font.weight.*`), semántico (`color.*`) y de componente (los `space.*`, `size.*` y `radius.*` con nombre, como `space.card` o `radius.control`). `generar.ts` usa `@terrazzo/parser` y arma `variables.css`, `tema.web.css` y `nombres.ts`; `tema.movil.css` llega con T5. Lo generado no se edita. Ver su `LEEME.md` |
| Receta | `paquetes/ui-recetas` | La receta `tv()` de tailwind-variants, los nombres de las variantes y el tipo de las props. Solo clases de token |
| Web | `paquetes/ui-web` | Componentes de shadcn/ui (Radix), que extienden la receta |
| Móvil | `paquetes/ui-movil` | Componentes de React Native Reusables con Uniwind, con las mismas props |
| Tema del negocio | `paquetes/tema-negocio` | La función que arma la paleta del negocio desde su color. Ver `references/tema-del-negocio.md` |

## Pasos para un componente nuevo o un cambio

1. **Tokens.** Si falta un valor, se agrega en su nivel. Un componente usa solo
   tokens semánticos (`primary`, `foreground`, `border`) o de componente
   (`size.control`, `radius.control`), nunca primitivos (`palette.*`,
   `radius-scale.*`). Los únicos primitivos que se usan directo son la escala
   de espacios (`p-4`, `gap-2`; su número es el de Tailwind, en pasos de 4 px),
   las dos letras (`font-sans`, `font-mono`) y los tres pesos (`font-regular`,
   `font-medium` y `font-bold`, este solo para la cifra grande y el rótulo,
   como en coddvisor.com; cambio del 17-dic-2026). Un
   color nuevo entra también en `marca/colores.css`: una prueba exige que
   digan lo mismo. Después se corre `pnpm --filter @coddvisor/tokens generar`.
2. **Receta.** En `ui-recetas`: `tv({ base, variants, defaultVariants })` con
   clases de token (`bg-primary`, `h-control`, `rounded-control`) y el tipo de
   props exportado. Las utilidades propias se declaran en `twMergeConfig`, o la
   fusión de clases las borra.
3. **Web.** Extiende la receta con `extend` y suma lo propio de la web
   (`hover:`, `focus-visible:`). Etiqueta asociada, foco visible, teclado. Lo
   que se dibuja en un Portal de Radix (diálogo, menú, lista de opciones) le
   pasa al contenedor el `data-tema` y el `data-radio` del bloque donde se
   abre, o el Portal va dentro del bloque: si no, sale con el modo y los radios
   de la página.
4. **Móvil.** Las mismas props. Suma lo propio del teléfono (`active:`).
   Objetivo táctil de 48 por 48 en lo principal (EX-18).
5. **Historia.** En Storybook: cada variante y estado, en claro y en oscuro,
   con el tema por defecto y tres colores extremos (amarillo, casi negro, neón),
   y en las dos densidades de la web.
6. **Pruebas.**
   - Paridad: `ui-web` y `ui-movil` exportan los mismos nombres y cada
     componente cumple (`satisfies`) el tipo de props de `ui-recetas`.
   - Capturas: `toHaveScreenshot` de Playwright en la web; `assertScreenshot`
     de Maestro en las pantallas nativas clave.
   - Accesibilidad: axe con las etiquetas `wcag2aa` y `wcag22aa`.
7. **La solicitud** dice qué cambia en todas partes y trae capturas de antes y
   después.

## Lo que nunca

- `<input>`, `<button>`, `<select>`, `<textarea>` o `<table>` en una aplicación o
  en un módulo. Lo frena `noRestrictedElements` de Biome.
- Importar `TextInput`, `Text`, `Pressable`, `Switch`, `Modal` o `Touchable*` de
  `react-native` fuera de `ui-movil`. Lo frena `noRestrictedImports` con
  `overrides` por carpeta.
- Un color escrito a mano: `#hex`, `rgb(`, `oklch(`, `bg-[#…]`, `bg-red-500`.
- Cambiar la forma de un componente desde una pantalla con `className`
  (`<Button className="rounded-none">`). Si hace falta otra forma, es una variante.
- `@theme inline` con valores literales: la utilidad copia el valor y el tema del
  negocio deja de aplicarse. Dentro de `inline`, solo `var(--x)`.
- Editar lo que genera Terrazzo.
- Importar `radix-ui`, `@rn-primitives/*` o `tailwind-variants` fuera de los
  paquetes de UI.

## Skills de terceros

`design-taste-frontend` da la dirección visual: el armado, las piezas, las
sombras y el movimiento de una pantalla o un componente. Esta skill manda en
dónde vive cada pieza (catálogo, recetas, tokens, tema del negocio) y en los
colores, que salen siempre de la marca. La aprobó el fundador el 2-dic-2026
(D9).

Si están instaladas, `shadcn` y `uniwind` dan el detalle de cada librería.
Cuando chocan con esta skill, manda esta. `frontend-design` no se usa aquí:
empuja una identidad visual nueva y Coddvisor ya tiene la suya.
