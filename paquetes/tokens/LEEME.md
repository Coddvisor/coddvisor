# `paquetes/tokens/`: los colores, las medidas y el movimiento en una sola fuente

Los tokens de diseño de Coddvisor (EX-17), en formato DTCG 2025.10. De aquí
salen el tema de la web y la lista de nombres que usan los paquetes de
interfaz. Cómo se usan y dónde va cada pieza lo dice la skill
`sistema-de-diseno`; cómo se ven, `design-taste-frontend`.

## Qué hay

| Carpeta o archivo        | Qué es                                                                                                                                                                                                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fuente/`                | Lo que se edita. Los tres niveles de EX-17: el valor (`primitivos.json`), el papel (`claro.json`, `oscuro.json`) y el componente (`medidas.json`), más la escena de la bienvenida (`escena.json`). `resolver.json` dice en qué orden se arman y qué cambia con el modo y con la escala de radios |
| `generar.ts`             | Lee `fuente/` con `@terrazzo/parser` y arma lo de `generado/`                                                                                                                                                                                                                                    |
| `escribir.ts`            | Escribe `generado/`: `pnpm --filter @coddvisor/tokens generar`                                                                                                                                                                                                                                   |
| `generado/variables.css` | Cada token como variable CSS: en `:root` el modo claro y los radios suaves; después el modo oscuro y las otras escalas de radio                                                                                                                                                                  |
| `generado/tema.web.css`  | Lo que importa la web, después de Tailwind 4: las variables, sin nada de lo que Tailwind trae de fábrica, y qué clase lee qué variable                                                                                                                                                           |
| `generado/nombres.ts`    | La lista tipada de las variables, los modos, las escalas de radio y lo que cambia el color del negocio                                                                                                                                                                                           |
| `generado/correo.ts`     | Los colores de un correo, en claro y ya resueltos: un correo no lee variables CSS. Los usa solo `paquetes/correo`                                                                                                                                                                                |
| `publico.ts`             | La puerta para el código: `@coddvisor/tokens`                                                                                                                                                                                                                                                    |

Lo generado no se edita: se cambia `fuente/` y se corre
`pnpm --filter @coddvisor/tokens generar`. Una prueba falla si lo guardado no es
lo que sale de `fuente/`.

## Lo que promete

- **Los colores son los de la marca.** Cada color dice lo mismo que
  `marca/colores.css`, en claro y en oscuro: si uno cambia y el otro no, falla
  una prueba. Un color nuevo entra en los dos lugares. Las excepciones son
  pocas y cada una dice por qué en `pruebas/marca.test.ts`: la franja, la luz
  de la tarjeta, la noche de la entrada (`scene-*`, la paleta con
  transparencia, y cada una dice de qué color sale) y el botón de Google
  (`google-*`), cuyos colores fijan las reglas de marca de Google.
- **Los nombres van en inglés** (D1, EX-17), como en los catálogos que se
  copian: `primary`, `foreground`, `border`. El error se llama `error` y no
  `destructive`: un color de estado nunca pinta un botón (EX-18).
- **Cada pareja de texto y fondo llega a 4.5 a 1, y el foco, el borde de un
  control y las barras de un gráfico, a 3 a 1** (WCAG 2.2, EX-18), en los dos
  modos. El borde que dice dónde está un control es `border-control`;
  `border-strong` no llega y es solo para separar.
- **Pocos tiempos y una sola curva** (EX-17): los seis tiempos con nombre,
  ninguno de más de 200 ms, y `ease-ui`. La única excepción es la escena de la
  bienvenida (`scene.*`, en `escena.json`): lo que responde a la persona
  (`scene.reply.*`) no pasa de 500 ms, lo que se repite en el fondo
  (`scene.cycle.*`) dura segundos y va con su curva, `scene.ease.drift`. Los
  tonos del gato (`illustration.cat.*`) no tienen clase propia de Tailwind:
  solo la receta de la escena los lee por su variable, y una prueba de
  `ui-recetas` cuida que ninguna otra lo haga.
- **La noche de la entrada se lee entera** (EX-18): sobre el cielo solo va la
  tinta; los enlaces, el texto suave y los controles van sobre la tarjeta de
  vidrio. La prueba mide el contraste con las capas que se pintan de verdad
  (cada luz, las dos de arriba juntas, la trama, el resplandor y el halo),
  porque axe no sabe qué color queda detrás de un degradado.
- **Tailwind no trae nada propio.** `bg-red-500`, `p-5`, `rounded-lg` o `md:`
  no existen. `bg-primary` lee `var(--primary)` sin copiar el valor, así que
  el tema del negocio cambia una variable y cambia en toda la pantalla. Un
  `transition` sin su tiempo dura 0 s: el tiempo se pide por su nombre,
  `duration-(--duration-press)`.
- **Tres cortes, y son los únicos** (EX-17, decidido el 10-dic-2026):
  `tablet` en 760 px, `desktop` en 980 y `wide` en 1200 (`tablet:p-4`,
  `desktop:p-4`, `wide:p-4`). Los mismos de la maqueta de Talento. Los anchos
  de las páginas, los lados y los paneles tienen su nombre en `size.*`
  (`content-wide`, `aside`, `panel`, `dialog`, `masthead`...).
- **La letra de un producto** (EX-17): `<html data-producto="talento">` cambia
  solo las letras: `font.family.sans` y `font.family.mono`, a Space Grotesk y
  Space Mono, y `font.family.google`, que sin la letra de Google cae a Space
  Grotesk, la que la web de Talento carga, y no a Geist.
  Un radio, un peso o un color en esa variante lo frena `generar.ts`.
  `data-producto="entrada"` hace lo mismo con las pantallas de entrar al
  sistema: Outfit. Lo pide `aplicaciones/web`, que carga esa letra, con
  `<MarcoDeEntrada producto="entrada">`; las pantallas de trabajo siguen con
  Geist. Sin `producto`, el marco lleva la letra de su página: así lo usan las
  páginas legales de Talento.

## Cómo se usa en la web

```css
@import "tailwindcss";
@import "@coddvisor/tokens/tema.web.css";
```

- El modo sigue la preferencia del equipo. `data-tema="claro"` en la raíz lo
  fija claro, y `data-tema="oscuro"` lo pone oscuro en la página o en un
  bloque. `dark:` sigue la misma regla. Lo que se dibuja fuera del bloque, como
  los menús y diálogos de Radix, que van en `<body>`, no hereda el modo del
  bloque. Cuando nazca `ui-web`, cada componente que se dibuja en un Portal le
  pasa al contenedor el `data-tema` y el `data-radio` del bloque (lo pide la
  skill `sistema-de-diseno`).
- Las variables van en la capa `theme` de Tailwind. Lo que se escribe sin capa,
  como el tema del negocio, les gana siempre.
- La escala de radios del negocio va en la raíz: `data-radio="recto"` o
  `data-radio="redondo"`. Sin el atributo, la suave. La píldora (`rounded-pill`)
  es redonda en las tres.
- Los espacios llevan el número de Tailwind, en pasos de 4 px: `p-1`, `p-2`,
  `p-3`, `p-4`, `p-6`, `p-8`, `p-12`, `p-16`, `p-24` y `p-32` (`p-6` mide 24 px,
  como en cualquier componente copiado). Los pasos que no están en la escala,
  como `p-5` o `h-9`, no existen. Además, los de cada pieza (`p-card`,
  `px-button-x`, `gap-screen-gap`); las alturas, `h-control`, `size-icon-md`. Los tiempos,
  las líneas, el foco y lo que se mueve al presionar son variables sin clase:
  `duration-(--duration-press)`, `border-(length:--line-selected)`.

## Lo que todavía no hace

- **El tema de la app.** `tema.movil.css`, en el formato de Uniwind, llega en
  su propia solicitud (T5 en `arquitectura/research_notes/investigacion-del-stack-indice.md`).
- **Las mezclas** (`primary-hover`, `row-hover`, `selection` y las demás de la
  skill `design-taste-frontend`, en `references/medidas.md`): las arma
  `paquetes/tema-negocio`, que todavía no existe.
- **El tema del negocio.** `nombres.ts` dice qué variables toca
  (`delNegocio`). Al escribirlas, hay que escribirlas también para el modo
  oscuro: el bloque oscuro vuelve a declarar cada color.
- **La densidad compacta de la web** y **las letras empaquetadas**: Geist y
  Geist Mono se nombran aquí, pero los archivos de las letras llegan con la web
  y con la app.
- **Las sombras del modo oscuro** tienen la opacidad estimada: se miden de
  nuevo con el primer componente que flote.

## Cómo se prueba

```bash
pnpm --filter @coddvisor/tokens pruebas
```

Las pruebas están en `pruebas/`: lo generado al día, la marca, el contraste,
las medidas y el tema compilado con Tailwind 4.3.5. `tailwindcss` es solo una
dependencia de desarrollo: la usa la prueba para compilar el tema como lo hará
la web.
