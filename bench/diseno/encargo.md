# Encargo común de la prueba de diseño (2-dic-2026)

Esto es una **prueba**, no el sistema. Sirve para decidir si tres skills de
diseño de terceros se quedan en el repositorio. Nada de lo que se haga aquí se
usa después como código: son maquetas estáticas, con datos ficticios, para
mirarlas y medirlas.

Cuatro versiones hacen las mismas cuatro pantallas con los mismos datos. Una
sigue el estilo actual de Coddvisor; las otras tres siguen cada una su skill.
La fundadora las compara a ciegas.

## Qué es Coddvisor

Un sistema de gestión para micro y pequeñas empresas del Perú: vender, comprar,
cobrar, pagar, emitir boletas y facturas electrónicas (SUNAT es la autoridad
tributaria), y saber cuánto tiene el negocio. Tiene dos caras:

- **La app móvil** (se hará con React Native). La usa la dueña de una bodega en
  un Android modesto, con red lenta, a veces sin internet, de pie detrás del
  mostrador y con una mano ocupada.
- **El sistema web** (se hará con React y Tailwind). Lo usa la misma dueña en
  una computadora, o su contador o administrador, con listas largas y filtros.

La persona para quien se diseña: secundaria completa, hoy lleva un cuaderno o
nada, no conoce términos contables. Lo que ella entiende, lo entiende todo el
mundo.

## Las cuatro pantallas

Los textos, cifras y nombres están en `bench/diseno/datos.json`. Úselos tal
cual: no invente otros importes, productos ni personas. Puede omitir algo si
la pantalla queda mejor sin eso, y decirlo en sus notas.

1. **`movil-caja.html`: la caja en el teléfono.** Para un ancho de 375 px y un
   alto de 812 px (que no se rompa en 360 px). La dueña busca o escanea un
   producto, toca los frecuentes para agregarlos, ve el carrito con
   cantidades que puede subir o bajar, y el total. La acción principal es
   «Cobrar S/ 55.30». Abajo, la barra de la app con `menu_movil`.
2. **`movil-cobrar.html`: cobrar esa venta.** Mismo tamaño. Elige el medio de
   pago (Efectivo, Yape, Plin, Tarjeta), dice con cuánto le pagan, ve el
   vuelto, elige boleta o factura y confirma. El teléfono está **sin
   internet**: la pantalla lo dice con el texto de `conexion`, sin asustar.
3. **`web-inicio.html`: el inicio del sistema web.** Para 1280 × 800 (que se
   vea bien de 1024 a 1440). **Es una lista de tareas, no un tablero:** tres o
   cuatro acciones grandes, las tres cifras en palabras («Cuánto tiene», «Lo
   que le deben», «Lo que usted debe»), y debajo «Para hoy», ordenado por
   cuánto importa en soles, cada pendiente con su botón. Lo que vendió hoy y
   los productos por acabarse pueden ir en un lugar secundario. **Sin
   gráficos** en esta pantalla.
4. **`web-ventas.html`: la lista de ventas.** Mismo tamaño. Una tabla densa
   con los filtros guardados con nombre, los filtros de fecha, estado y medio
   de pago, una casilla por fila para actuar sobre varias a la vez, el botón
   «Exportar», el resumen del periodo y la paginación. El estado de cada venta
   es **una sola frase con ícono y texto** («Por cobrar, vence el 09/12/26»).

Las dos pantallas web llevan el menú lateral (`menu_web`, y abajo
`menu_web_abajo`), una búsqueda que siempre está a la mano (`buscar_texto`) y
un botón «Crear» visible.

## Reglas que valen para las cuatro versiones

Son las reglas de Coddvisor sobre cómo habla y cómo se usa el sistema. No
dicen nada de colores ni de letras: eso lo decide cada versión.

**Cómo habla**

- Trata a la persona de **usted** y usa las palabras del negocio, sin jerga
  contable ni técnica. Frases cortas.
- El menú usa sustantivos del negocio; cada botón dice con un verbo lo que
  hace («Cobrar», «Pagar», «Exportar»).
- Un aviso dice qué pasó y qué hacer, sin culpar ni asustar.
- Importes y fechas con el formato del Perú: «S/ 1,234.50» y «02/12/26».
- No use el punto medio «·» como separador.
- Todo en español. El título de cada página es «Coddvisor | Vender»,
  «Coddvisor | Cobrar», «Coddvisor | Inicio» y «Coddvisor | Ventas».

**Cómo se usa**

- Una sola acción principal por pantalla; lo demás, secundario.
- Un estado nunca depende solo del color: lleva ícono y texto.
- Contraste de texto según WCAG 2.2 nivel AA (4.5 a 1 el texto normal, 3 a 1
  el grande).
- Ningún objetivo táctil mide menos de 24 × 24 px; la acción principal, 48 px
  de alto o más. En el teléfono, todo lo que se toca, 44 px o más.
- En el teléfono, una columna y una decisión por pantalla. En la web, listas
  densas.
- Modo claro obligatorio. El modo oscuro es opcional (con
  `prefers-color-scheme`).
- El foco del teclado se ve en la web.

**Lo que no se hace**

- Ninguna otra empresa: ni logos ajenos, ni comparaciones, ni nombres de
  marcas en los productos. Yape, Plin, WhatsApp y SUNAT se nombran solo como
  texto, sin su logo.
- Ninguna foto ni imagen bajada de internet. Los íconos van como SVG en línea,
  dibujados por usted o tomados de Lucide (licencia ISC). Si la skill pide
  fotos, use iniciales, un ícono o un recuadro de color.
- Puede usar el logo de Coddvisor de `marca/logo/` copiando el SVG dentro de
  la página. No es obligatorio.

## Reglas técnicas

- Un archivo HTML por pantalla, completo y sin dependencias: el CSS dentro de
  `<style>`, sin frameworks y sin JavaScript de terceros. Solo se permite
  cargar letras de Google Fonts con `<link>`.
- JavaScript solo si hace falta para mostrar un estado (por ejemplo, el foco);
  la pantalla tiene que verse completa sin él.
- Los colores, letras, espacios, radios y sombras van como variables CSS con
  nombre en `:root`, y los componentes usan esas variables.
- **Pantallas móviles:** use solo lo que React Native puede dibujar: cajas con
  flexbox (React Native no tiene grid), bordes, radios, sombras simples,
  texto y SVG. Nada de `backdrop-filter`, `mix-blend-mode`, texto con
  degradado, ni nada que dependa de pasar el puntero.
- La pantalla web puede usar cualquier CSS moderno.
- Ninguna página menciona la skill que la guió, ni en el texto ni en el título.
  Los comentarios del código sí pueden.

## Qué entrega cada versión

En su carpeta, `bench/diseno/variantes/<su-carpeta>/`:

- `movil-caja.html`, `movil-cobrar.html`, `web-inicio.html` y
  `web-ventas.html`;
- `notas.md`, en español y corto: el plan (paleta con sus hex, letras, idea
  del diseño), lo que pidió la guía y cómo se aplicó, lo que no se pudo
  aplicar y por qué, y una autocrítica de dos o tres líneas por pantalla.

## Cómo revisar su trabajo

Puede tomar capturas con el Chromium sin ventana de la computadora y mirarlas:

```bash
"$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell" \
  --screenshot=<carpeta-temporal>/captura.png --window-size=375,812 \
  --hide-scrollbars --virtual-time-budget=4000 "file://<ruta-absoluta>/movil-caja.html"
```

Para la web use `--window-size=1280,800`. Para ver la página entera, suba el
alto. Las capturas van en una carpeta temporal, nunca en el repositorio.

## Lo que no se toca

- Nada fuera de su carpeta de variante: ni `sistema/`, ni `arquitectura/`, ni
  `marca/`, ni `.claude/`, ni otras variantes.
- No instale paquetes, no haga commits, no ejecute scripts de terceros salvo
  los que su encargo autorice por nombre.
