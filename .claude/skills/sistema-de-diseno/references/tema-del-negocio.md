# El tema de cada negocio

Cada negocio puede darle su marca al sistema sin romper la legibilidad. Toca
pocos tokens semánticos; los componentes no cambian.

## Qué puede cambiar el negocio

| Puede | No puede |
|---|---|
| Un color de marca | Los neutros y los colores de texto |
| El logo | Los colores de estado: error, aviso, correcto |
| El radio, de una lista de tres | El anillo de foco |
| La densidad cómoda o compacta, solo en la web | Los primitivos |
| La tipografía, de una lista cerrada | Cualquier CSS escrito a mano |

En el teléfono la densidad no cambia: lo principal mide 48 píxeles (EX-18).
Cada fuente de la lista va empaquetada en la app y pesa (EX-20). La lista
empieza con Geist, y Geist Mono para códigos y comprobantes (D10). Las letras
de la marca, Space Grotesk y Space Mono, son del logo y del sitio, no de las
pantallas del sistema.

## Cómo se arma la paleta

`paquetes/tema-negocio` es una función pura:
`(colorMarca, radio, densidad, tipografia) → { claro, oscuro, informe }`.
Corre en el servidor al guardar y en el navegador para la vista previa.

1. Pasa el color a OKLCH con culori.
2. Arma la escala de 12 pasos. El generador de paletas propias de Radix
   (licencia MIT) sirve de modelo.
3. Valida cada pareja de texto y fondo con WCAG 2.2 AA: 4.5:1 para texto y 3:1
   para componentes. APCA es solo una señal secundaria: WCAG 3 aún no fija su
   fórmula.
4. Si el color no pasa, no se rechaza:
   - el color exacto queda para la identidad (logo, franja, gráficos), sin texto encima;
   - para el botón principal (las variables de `delNegocio`) se mueve solo la
     luminosidad en OKLCH hasta pasar,
     con texto blanco o tinta, el que dé más contraste;
   - si ninguno pasa, se usa la paleta por defecto y la vista previa lo explica.
5. Guarda el resultado como dato del negocio, con versión. Nunca CSS crudo:
   cada valor se vuelve a escribir desde culori.

## Cómo llega a la pantalla

- **Web.** Antes del primer pintado se escriben las variables que dice
  `delNegocio` (`@coddvisor/tokens`), con sus valores de claro y de oscuro, en
  los mismos selectores que usa `paquetes/tokens/generado/variables.css`:
  `:root`, `@media (prefers-color-scheme: dark) { :root:not([data-tema="claro"]) }`
  y `[data-tema="oscuro"]`. Esos bloques vuelven a declarar cada color, así que
  escribir solo en `:root` no cambia el modo oscuro. Se escriben sin capa: los
  tokens van en la capa `theme` de Tailwind, así que el tema del negocio les
  gana sin importar en qué orden se carguen las hojas. La escala de radios va en
  `data-radio` de la raíz. La variante `dark:` ya la declara `tema.web.css`.
- **Teléfono.** Antes de ocultar la pantalla de carga:
  `Uniwind.updateCSSVariables('light', claro)` y luego
  `Uniwind.updateCSSVariables('dark', oscuro)`. En nativo los valores viven solo
  en memoria: se reaplican en cada arranque desde la copia local, también sin
  red. Toda variable debe existir en los dos temas; si falta en uno, la app
  falla al correr. La vista previa usa `<ScopedVariables>`.

## Pruebas

- Mil colores al azar por la función: toda pareja de texto y fondo llega al umbral.
- Capturas de cada componente con tres colores extremos, en claro y oscuro.
- El tema se aplica sin red y sin parpadeo.
