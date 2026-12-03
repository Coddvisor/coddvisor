# Segunda ronda de design-taste-frontend: el kit completo (2-dic-2026)

En la primera ronda, design-taste-frontend se aplicó solo con sus reglas
escritas, sin sus scripts ni sus piezas. El fundador pidió que no juegue en
desventaja. En esta ronda rehace las mismas cuatro pantallas de
`encargo.md`, con los mismos datos (`datos.json`), pero con su kit entero:

| Pieza del kit | Qué hace aquí |
|---|---|
| `start.mjs deal` y `css` | Reparte la paleta, las letras y el radio para un software, en vez de elegirlos a mano |
| `assets/system.css`, `system.js`, `assets/motion/` | Su sistema de medidas, botones, foco y movimiento. Se copian **dentro** de cada HTML (licencia MIT) |
| `assets/ui/` | Sus piezas de interfaz (búsqueda, avisos, listas, cifras), reescritas con los datos de Coddvisor |
| `icons.mjs` | Íconos reales a todo color (por ejemplo, el de una tarjeta o WhatsApp) |
| Fotos (`photos.mjs`) | Fotos de la biblioteca de la skill o de su búsqueda en vivo, si la pantalla las pide (por ejemplo, los productos) |
| `copy-lint.mjs`, `consistency.mjs`, `shoot.mjs`, `perf.mjs` | Sus controles de texto, de diseño, de capturas y de peso |

## Lo que cambia respecto de `encargo.md`

- **Fotos e íconos de otras marcas: permitidos en esta prueba.** El fundador lo
  autorizó el 2-dic-2026 porque nada de esto se usará. Solo como medios de pago
  o herramientas, nunca como clientes ni testimonios. Cada foto va con su
  licencia en `notas.md`.
- **Código del kit:** se puede pegar su CSS y su JS dentro de cada página. Sigue
  sin cargarse nada de terceros desde internet, salvo las letras de Google
  Fonts y las fotos que la página use.

## Lo que no cambia

- Las cuatro pantallas, sus tamaños, sus datos y sus títulos.
- Usted, español, verbos en los botones, «S/ 1,234.50» y «02/12/26», sin «·».
- Un estado nunca depende solo del color. Contraste AA. Táctiles de 24 px en
  la web, 44 px en el teléfono y 48 px la acción principal.
- En el teléfono, solo lo que React Native puede dibujar: es una regla del
  producto, no una desventaja de la skill.
- Ninguna página menciona la skill ni dice que es una prueba.

## Lo que no aplica del kit

El kit está hecho para sitios de empresa. Sus reglas de página (una sección
por pantalla, héroe que entra al cargar, momentos repartidos, control final
`gate.mjs`) no tienen sentido en una pantalla de caja. Se corren igual sus
controles y se anota en `notas.md` qué dijeron y por qué un aviso no aplica.
El terreno natural de la skill, un sitio, se prueba aparte en
`sitio/encargo-portada.md`.
