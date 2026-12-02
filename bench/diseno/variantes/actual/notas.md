# Variante «actual»: notas

Guía: el estilo de Coddvisor de hoy, sin skills de terceros. Se leyeron
`marca/LEEME.md`, `marca/colores.css`, `marca/identidad-de-marca.html`,
`arquitectura/bases/04-experiencia.md` y, para copiar las medidas que ya usa el
equipo, `sistema/diseno/medidas.css` y `sistema/aplicaciones/oficina/comun/oficina.css`
(solo lectura).

## Plan

- **Paleta:** la de `colores.css`, copiada tal cual en cada `:root`, con su modo
  oscuro. Cobalto `#0B1841` (tinta, menú y cabecera), ámbar `#FF8F1F` (solo el
  botón principal y el gato), azul real `#1554E0` (enlaces, botones
  secundarios, lo elegido), hielo `#E3F5FE` (fondo de lo secundario), fondo
  `#F7F9FC`, tarjeta `#FFFFFF`, bordes `#D9DFEC` y `#A7B0C6`, textos `#3A476B`
  y `#5B6785`. Estados con su pareja: correcto `#0B6B41`/`#DDF3E8`, aviso
  `#5C4300`/`#FFF1C2` y error `#C4203F`. La franja de siete tonos firma cada
  pantalla. Único color fuera del archivo: la sombra, en cobalto con
  transparencia.
- **Letras:** Space Grotesk para todo. Space Mono solo para los rótulos cortos
  en mayúsculas y para la columna «Total» de la tabla, donde las cifras deben
  cuadrar. Los demás importes van en Space Grotesk con cifras de igual ancho.
- **Idea:** un 60 % de neutros, un 30 % de cobalto (cabecera del teléfono y
  menú lateral) y un 10 % de color vivo, como pide la guía. Un solo botón ámbar
  por pantalla; lo demás va en hielo con texto azul, como `oficina.css`.

## Lo que pidió la guía y cómo se aplicó

- **EX-07:** el inicio es una lista de tareas. Tiene cuatro acciones grandes
  (solo «Vender» en ámbar), las tres cifras en palabras y «Para hoy», ordenado
  por soles, con un botón por fila. Lo vendido hoy y lo que se acaba van a un
  costado, sin gráficos.
- **EX-08:** la lista tiene filtros guardados con nombre, filtros de fecha,
  estado y medio de pago, una casilla por fila con su barra de acciones,
  «Exportar», resumen y paginación. El estado es una frase con ícono y texto.
- **EX-10:** un solo ámbar: «Cobrar S/ 55.30», «Confirmar cobro», «Vender» y
  «Nueva venta». «Crear» es secundario.
- **EX-17:** colores, letras, espacios, radios, toques y sombra son variables
  con nombre. Los componentes piden el papel (`--boton`, `--enlace`), no el
  valor. Dentro del menú y de la cabecera cobalto se usa `data-tema="oscuro"`,
  como dice `colores.css`.
- **EX-18:** se midió en el navegador. En el teléfono todo lo que se toca mide
  44 px o más, y la acción principal, 56. En la web nada baja de 24 px y la
  acción principal mide 48. Todas las parejas de texto pasan 4.5 a 1, en claro
  y en oscuro. El foco del teclado se ve (raya azul de 3 px).
- **Marca:** el logotipo horizontal para fondo oscuro va en el menú. El gato
  solo va en la cabecera del teléfono y en el menú angosto, porque se permite
  dentro del sistema. Los SVG se copiaron sin cambiarles el color.
- **Teléfono y React Native:** solo cajas con flexbox, bordes, radios, una
  sombra simple, texto y SVG. La franja son siete cajas, no un degradado.

## Lo que no se pudo aplicar, o se hizo distinto

- **EX-19 (catálogo de textos):** no aplica a una maqueta estática; los textos
  van escritos en el HTML. Agregué textos de interfaz que no están en los datos
  («Frecuentes», «En la venta», «a S/ 9.50 cada uno», «Vuelto», «Total del
  periodo», «Guardar este filtro», «Dueña»...). No agregué importes,
  productos ni personas.
- **Acciones de cada fila:** «Ver» es el número de la venta. Las otras tres
  acciones van en el botón «...» (en su título y su nombre accesible). El menú
  no se dibujó abierto para no tapar filas.
- **«Volver a la venta»:** va como enlace arriba a la izquierda, no como
  segundo botón abajo, para dejar una sola decisión en el pie. La pantalla de
  cobrar no lleva la barra de la app: es un paso de la venta.
- **Tabla a 1280 px:** con siete columnas, la casilla y las acciones, la fecha
  va en dos líneas (día y hora). Los estados largos («Por cobrar, vence el
  09/12/26») también se parten en dos líneas.
- **De 1024 a 1100 px:** el menú lateral se vuelve un riel angosto, con el
  ícono arriba y la palabra debajo. Así la tabla entra entera.
- **JavaScript:** una sola línea, para mostrar la casilla de arriba «a medias»
  porque hay tres filas elegidas.
- **Medida a 360 px:** el texto de la búsqueda del teléfono baja a 15 px con
  `@media`. En React Native se haría con el ancho de la pantalla.

## Autocrítica

- **movil-caja:** entra entera en 375 × 812, pero apretada: con 360 px la
  última línea de la venta queda bajo el pie (se desplaza). «Leche evaporada
  400 g» ocupa tres líneas en su cuadro. El hielo de los frecuentes se parece
  al de los botones del contador.
- **movil-cobrar:** se entiende de arriba abajo y el vuelto se ve grande. El
  aviso sin internet usa el amarillo de aviso: es tranquilo, pero podría
  leerse como un problema. Yape y Plin llevan el mismo ícono de teléfono.
- **web-inicio:** cumple con la lista de tareas y cabe a 1280 × 800. Las
  cuatro acciones pesan casi lo mismo que las cifras. La lista «Por acabarse»
  queda en parte bajo el pliegue.
- **web-ventas:** es densa y se lee, y los estados no dependen del color. Las
  filas de dos líneas le quitan densidad. A 1280 × 800 se ven unas siete
  filas, y las acciones de cada fila quedan escondidas en «...».
