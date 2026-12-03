# Prueba de diseño a ciegas: tres skills de terceros contra el estilo actual

2-dic-2026. Pedido del fundador, textual: «Las skills: frontend-design
design-taste-frontend refactoring-ui No deberían descartarse tan rapido [...]
tal vez esa estetica que me gusta mas que la que tenemos actualmente. Probemos
con eso antes de simplemente descartarlas». Y después: «SI eso que se hará solo
es de prueba y para medir las capacidades de las skills, hagamoslo entonces
solo para elegir si se quedan y luego empezamos con el desarrollo. Recuerda que
es un sistema web una app movil».

Después de la primera ronda pidió, textual: «quiero que design-taste-frontend
no juegue en desventaja y de todas manera podria ser util para mejorar la
pagina web de coddvisor». Eso es la segunda ronda (sección 4).

**Estado:** el fundador ya eligió, el 2-dic-2026. En la app ganó
`design-taste-frontend` con su kit, primera en las cuatro pantallas. En la
portada prefirió la de hoy. El resultado y la decisión D9 están en
la sección 5. En la tercera ronda (sección 4.4), la misma versión con los
colores de la marca fue primera en las cuatro pantallas: **gustó la skill, no
su paleta.** El fundador aprobó D9 el 2-dic-2026 tal como se recomendó
(sección 5.4): `design-taste-frontend` entra al set, traducida, para las
pantallas del sistema. En la ronda de letras (sección 5.7) ganó Geist en las
cuatro pantallas, y el fundador aprobó D10 el 3-dic-2026: **Geist en las
pantallas del sistema.**

La paleta y las letras de cada versión están en su `notas.md`.

## Siglas

- **WCAG 2.2 AA:** Pautas de Accesibilidad para el Contenido Web, versión 2.2,
  nivel AA. Pide, entre otras cosas, contraste de 4.5 a 1 en el texto normal.
- **axe-core:** la librería que revisa esas pautas en una página abierta.
- **KiB:** kibibyte, 1,024 bytes.
- **P0, P1, P2:** la gravedad de un hallazgo en la auditoría de
  `refactoring-ui`. P0 afecta el uso; P1, la coherencia; P2, el acabado.
- **MIT, ISC, CC0 y CC BY-SA 4.0:** licencias libres. Las tres primeras dejan
  usar sin condiciones que importen aquí. CC BY-SA 4.0 (Creative Commons con
  atribución y compartir igual) pide nombrar al autor y dejar la obra
  modificada con la misma licencia.

## 1. Cómo se hizo

| Parte | Qué |
|---|---|
| Encargo | `bench/diseno/encargo.md`: cuatro pantallas, las reglas de cómo habla y cómo se usa Coddvisor, y reglas técnicas. No dice nada de colores ni de letras |
| Datos | `bench/diseno/datos.json`: una bodega ficticia, productos sin marca, importes y fechas con el formato del Perú |
| Pantallas | Caja del teléfono (375 px), cobrar sin internet (375 px), inicio de la web como lista de tareas (1280 px) y lista de ventas (1280 px) |
| Versiones | Cuatro subagentes en paralelo, uno por guía, con el mismo encargo. Cada uno se revisó con capturas. En la segunda ronda, un quinto subagente rehízo la versión de `design-taste-frontend` con su kit completo |
| Comparación | `bench/diseno/comparar.html`, que arma `bench/diseno/armar-comparacion.mjs`. Letras sorteadas en el navegador, marco gris para no favorecer ninguna paleta, modo claro u oscuro forzado igual en las cuatro, y los comentarios del código quitados para que no delaten la guía |
| Medición | `bench/diseno/medir.mjs`, con Playwright 1.65.2 y axe-core 4.14.1 (versión fija en `bench/package.json`). Resultado en `bench/diseno/resultados/medicion.json` |

**Las guías, en versión fija:**

| Versión | Guía | Commit | Cómo se usó |
|---|---|---|---|
| Control | `marca/` y `arquitectura/bases/04-experiencia.md` | la rama | Tal cual |
| `frontend-design` | anthropics/skills, licencia Apache-2.0 | `6e83444f` | Su único archivo, `SKILL.md`, entero |
| `design-taste-frontend`, primera ronda | Leonxlnx/taste-skill 2.5.1, licencia MIT | `952435f6` | `SKILL.md`, `references/` y `library/`. **Sin sus scripts.** Queda en el repositorio, fuera de la comparación |
| `design-taste-frontend`, segunda ronda | la misma, mismo commit | `952435f6` | **Con su kit completo:** scripts, piezas y controles (sección 4) |
| `refactoring-ui` | edisonmbli/refactoring-ui-skill, licencia MIT | `6a699669` | Todo, y dos de sus tres scripts: `generate_palette.py` y `check_contrast.py` |

Las copias de las skills quedaron fuera del repositorio, en el scratchpad de la
sesión. No se instaló ninguna.

**Las tres en libertad, el control con la marca.** Las tres skills eligieron
paleta y letras sin atarse a `marca/colores.css`, porque la pregunta era si su
estética gusta más que la actual. Si una gana, falta una ronda más con los
colores de la marca (sección 5).

## 2. Lo medido en la app

Chromium 153 sin ventana, CPU frenada 4 veces y red de 1.6 Mbps con 150 ms de
ida y vuelta, mediana de 3. Medición repetida el 2-dic-2026, después de la
segunda ronda, con las cinco carpetas a la vez. Nivel: **medido**. La corrida
de la tercera ronda (sección 4.4) volvió a escribir `medicion.json` con las
seis carpetas: los tiempos se mueven unas centésimas, lo demás no cambia.

| Versión | Contraste bajo | Tocables chicos | Otros avisos de axe | Acción principal (px) | Peso por pantalla | Letras listas |
|---|---|---|---|---|---|---|
| Control | 0 | 0 | 6 | 56, 56, 64, 48 | 50 a 88 KiB | 0.94 a 1.00 s |
| `frontend-design` | 0 | 14 | 0 | 56, 56, 56, 48 | 69 a 98 KiB | 1.05 a 1.06 s |
| `design-taste-frontend`, primera ronda (fuera) | 0 | 14 | 1 | 56, 56, 88, **44** | 71 a 110 KiB | 1.05 a 1.06 s |
| `design-taste-frontend` con su kit | 0 | 4 | 0 | 48, 48, 80, 48 | 52 a 96 KiB | 0.92 a 0.99 s |
| `refactoring-ui` | 0 | 1 | 0 | 56, 56, 64, 48 | 43 a 68 KiB | 0.88 a 0.90 s |

Cómo leerla:

- **Las cinco pasan el contraste AA** en las cuatro pantallas. El primer
  pintado es igual en todas (unos 0.5 s): no hay diferencia de velocidad que
  importe.
- **Los «tocables chicos» se cuentan con una vara más estricta que WCAG:**
  menos de 44 px en el teléfono o de 24 px en la web. Los 13 o 12 de la lista
  de ventas de `frontend-design` y de la primera ronda de
  `design-taste-frontend` son los números de comprobante como enlaces de 18 px
  dentro de la tabla. WCAG los acepta por el espacio que tienen alrededor; un
  dedo en una tableta, no tanto.
- **Los 4 de la versión con kit** son el logo como enlace (20 px de alto, en
  las dos pantallas web) y dos enlaces de 23 px en el inicio.
- **La primera ronda dejó «Nueva venta» en 44 px**, y el encargo pedía 48. Con
  el kit quedó en 48.
- **Los avisos de axe del control** son de nombres accesibles que no repiten el
  texto visible (5 botones de producto en la caja) y una lista sin sus hijos
  esperados en ventas. Se arreglan sin tocar el diseño.
- **El peso lo deciden las letras.** De Google Fonts bajan entre 21 y 57 KiB
  por pantalla. `refactoring-ui` usó una sola familia en dos pesos y es la más
  liviana.

## 3. Lo que se vio de cada skill como herramienta

Esto no habla del gusto: dice cómo trabaja cada skill. Nivel: **leído** en las
skills; lo que dice cada subagente de sí mismo, **sin confirmar**.

- **`frontend-design`.** Una sola página de reglas, sin scripts ni ganchos.
  Obliga a planear en dos pasadas y a corregir lo genérico antes de construir.
  El subagente anotó siete cambios con su porqué. Va a buscar una identidad
  nueva para cada encargo: sirve para explorar, y choca con «Coddvisor se ve
  como Coddvisor» si se la deja suelta en el sistema.
- **`design-taste-frontend`.** Está hecha para sitios de empresa, no para
  pantallas de una app. Lo que la distingue son sus scripts: reparten paleta,
  composición y «momentos», y un gancho al cerrar corre una revisión de hasta
  10 minutos. En la primera ronda se usó solo su capa de reglas, y por eso
  compitió en desventaja. La segunda ronda la corrió entera (sección 4).
- **`refactoring-ui`.** Se declara una capa de restricciones y diagnóstico, no
  un generador de estética, y dice que un sistema de diseño que ya existe
  siempre gana. Generó la paleta con su script, comprobó el contraste de cada
  pareja con otro, y dejó el brief de restricciones al inicio de cada archivo.
  Su auditoría propia halló 3 P0 y 5 P1 en sus pantallas, y los corrigió. Esa
  auditoría sirve sobre cualquier diseño, gane quien gane.
- **El control.** Reutilizó las medidas de `sistema/diseno/medidas.css` y la
  marca tal cual. Por los colores de la marca, el fundador puede reconocerlo:
  **la prueba es ciega de verdad solo entre las tres skills.**

## 4. Las rondas de `design-taste-frontend` con su kit completo

### 4.1 Lo que se hizo antes de correr nada

- **Se bajó el kit** (github.com/Leonxlnx/taste-skill, commit `952435f6`), con
  permiso del fundador, al scratchpad de la sesión. No se corrió su
  `install.sh` ni se instaló como plugin.
- **Se leyeron los scripts antes de usarlos.** `gate.mjs` se leyó entero. Lo
  que se corrió, y con qué condiciones:
  - Chrome for Testing de la caché de Playwright, con su perfil dentro de una
    carpeta de trabajo nueva;
  - rutas relativas y `--root .`, para que ningún script mire fuera de esa
    carpeta;
  - un Chrome por vez, comprobando después de cada uno que no quedara ninguno
    vivo.
- **Lo que no se corrió:** `install.sh`, `gate --hook`, `icons.mjs measure`,
  los servidores de `effects.mjs` y `moments.mjs`, y `bake.mjs`. El formulario
  no lleva `data-endpoint`, que es lo único que haría que el JavaScript del kit
  mande datos afuera.
- **Excepción aprobada por el fundador el 2-dic-2026, solo para esta prueba:**
  fotos (de la biblioteca de la skill o de su búsqueda en vivo) e íconos o
  logos de otras marcas. Sus palabras: «No hay problema con los logos y las
  marcas, no lo utilizaremos para nada». Se usaron solo como herramientas o
  medios de pago, nunca como clientes ni testimonios. Esto no cambia la regla
  de `CLAUDE.md` para el sitio real ni para el sistema.

### 4.2 Las pantallas de la app

Encargo: `bench/diseno/encargo-kit-completo.md`. Entrega:
`bench/diseno/variantes/design-taste-frontend-kit/`, con su `notas.md`.

- **Reemplaza a la primera ronda en `comparar.html`.** La primera ronda queda
  en el repositorio, fuera de la comparación.
- **Lo que hicieron sus scripts** (nivel: **sin confirmar**, lo dice el
  subagente; las pantallas sí se revisaron con capturas):
  - el reparto de paleta, letras y radio salió de su script, no del gusto;
  - sus controles hicieron corregir siete fallas reales: foco invisible,
    botones tapados por la barra fija, una cifra con poco contraste y otras;
  - su revisión de peso no marcó ninguna falla.
- **Lo que sigue marcando su control** son reglas de sitio de empresa (héroe,
  una sección por pantalla, momentos). No aplican a una pantalla de caja.
- **Su punto débil, según su propio informe:** los botones secundarios se ven
  tenues, porque su fondo apenas se distingue del de la página.
- **Fotos:** no hay. Su búsqueda solo trajo productos con marca legible, y el
  kit las prohíbe. **Marcas:** solo la de WhatsApp. Yape y Plin no están en los
  juegos de íconos que el kit permite, y van con su nombre.

### 4.3 La portada del sitio

Encargo: `bench/diseno/sitio/encargo-portada.md`, con los hechos de la portada
de hoy. Entrega: `bench/diseno/sitio/design-taste-frontend/`. La portada de hoy
se copió de la rama `main` a `bench/diseno/sitio/actual/`, cambiando solo las
rutas a relativas. La comparación es
`bench/diseno/sitio/comparar-portada.html`, con las dos en un marco del tamaño
de una pantalla real (1440 por 900 en computadora, 390 por 844 en celular).

**Esta comparación no es ciega de verdad:** el fundador conoce la portada de
hoy. Sirve para elegir, no para medir el gusto sin sesgo.

Lo que corrió del kit (nivel: **sin confirmar** en lo que dice el subagente;
**probado** lo que revisé yo):

- su control final (`gate.mjs`, armado al empezar y no como gancho) pasó en la
  primera de tres rondas, con una sola dispensa: su revisor de títulos busca
  sustantivos en una lista en inglés;
- la paleta salió de su script a partir de los colores de la marca: un solo
  acento, el ámbar oscurecido para que el botón pase el contraste;
- **las letras no son las de la marca:** manda su reparto, y el encargo lo
  permitía;
- fotos de muestra de Wikimedia Commons (dos CC0 y una CC BY-SA 4.0), con su
  crédito en `credits.html`, y los logos de Visa, Mastercard y WhatsApp (CC0,
  marcas de sus dueños, y el pie lo dice);
- revisé el texto visible contra la portada de hoy: **no inventa hechos del
  negocio.** Reescribe algunos («0 programas que instalar»).

**Lo medido**, con la misma vara de la app y el mismo servidor. Nivel:
**medido**. El peso es sin comprimir; en el sitio real el texto se comprime y
las fotos no.

| Portada | Contraste bajo | Tocables chicos (menos de 24 px) | Otros avisos de axe | Peso | Pedidos | Primer pintado | Mayor pintado | Letras listas |
|---|---|---|---|---|---|---|---|---|
| La de hoy | 0 en computadora, 0 en celular | 5 y 5 | 0 y 1 | 295 KiB | 12 | 1.24 s | 1.62 s | 1.70 s |
| `design-taste-frontend` | **17 y 4** | 11 y 0 | 3 y 0 | **981 KiB** | 41 | 2.34 s | **3.44 s** | 4.99 s |

Los tiempos son de la computadora; en celular dan casi lo mismo.

Cómo leerla:

- **Las 17 fallas de contraste** están dentro de las pantallas del sistema que
  la portada dibuja: horas y estados en gris (`#78849d`) a 3.75 a 1 sobre
  blanco. Lo comprobé con axe-core elemento por elemento.
- **Los 3 «otros avisos»** son las tres cifras del contador que gira (76.5 %,
  1 a 40 y 0). Llevan su texto en un atributo que los lectores de pantalla no
  respetan en un párrafo, así que pueden leer la tira de dígitos en vez de la
  cifra.
- **Los tocables chicos** son los enlaces del pie (21 px) y el de la fuente de
  ComexPerú (23 px).
- **Pesa más del triple y tarda el doble en pintar lo principal.** Lo
  explican, **estimado**, sus 41 pedidos: fotos, efectos y el JavaScript de sus
  piezas animadas, contra 12 de la portada de hoy.
- **Su propio control de peso dio 616 KiB** con otra forma de contar. La
  comparación justa es la de la tabla: las dos portadas, con la misma vara.

Lo que el fundador debe saber antes de elegir (nivel: **probado** en la
página):

- **La portada de hoy rotula sus maquetas** como «datos inventados». La de la
  skill no, y el encargo no lo pedía. Sus pantallas dibujadas llevan nombres
  de ejemplo (por ejemplo, Carmen Quispe) sin ese rótulo.
- **El botón del formulario dice «Quiero probarlo»** y no «Quiero ser de los
  primeros»: la skill exige repetir la acción principal palabra por palabra.
- **Para que cada sección quepa en una pantalla de celular,** esconde textos:
  un párrafo, una frase con su enlace y la quinta pregunta frecuente.

### 4.4 Tercera ronda: el kit con los colores de la marca

El fundador la aprobó el 2-dic-2026, después de ver el resultado de la
sección 5. Responde una sola pregunta: **¿gustó la skill o gustaron sus
colores?**

- **Encargo:** `bench/diseno/encargo-kit-marca.md`. **Entrega:**
  `bench/diseno/variantes/design-taste-frontend-marca/`, con su `notas.md`.
- **Solo cambia el color.** Se partió de la versión del kit y cada color salió
  de `marca/colores.css`, en su papel: botón principal ámbar con texto cobalto,
  botón secundario hielo con texto azul real, enlaces en azul real. Comprobé
  que el cuerpo y el JavaScript de las cuatro pantallas son idénticos a los de
  la versión del kit, letra por letra. Nivel: **probado**.
- **Lo que propuso el script de marca del kit** era distinto: el botón lleno
  en cobalto, porque el ámbar se separa poco del fondo claro. Mandó la marca.
- **El foco y lo elegido** pasaron al azul real de los enlaces, porque el
  ámbar no llega a 3 a 1 sobre fondo claro.
- **Comparación:** `bench/diseno/comparar-marca.html`, a ciegas, con tres
  versiones: el estilo actual, la del kit con su paleta y esta. La de la
  segunda ronda (`comparar.html`) quedó sin tocar.

Lo medido, con la misma vara de la sección 2, en una corrida nueva. Nivel:
**medido**.

| Versión | Contraste bajo | Tocables chicos | Otros avisos de axe | Acción principal (px) | Peso por pantalla | Letras listas |
|---|---|---|---|---|---|---|
| Control | 0 | 0 | 6 | 56, 56, 64, 48 | 50 a 90 KiB | 0.87 a 0.93 s |
| Kit con su paleta | 0 | 4 | 0 | 48, 48, 80, 48 | 52 a 96 KiB | 0.85 a 0.92 s |
| Kit con la marca | 0 | 4 | 0 | 48, 48, 80, 48 | 53 a 97 KiB | 0.86 a 0.94 s |

**El orden del fundador**, 2-dic-2026, en `bench/diseno/comparar-marca.html`.
Con tres versiones, cada pantalla da 2 puntos al primer puesto, 1 al segundo y
0 al último. Las letras se leyeron de su navegador después de que eligió.

| Letra | Versión | Caja | Cobrar | Inicio | Ventas | Puntos |
|---|---|---|---|---|---|---|
| A | Kit con la marca | 1.º | 1.º | 1.º | 1.º | **8** |
| B | Control (estilo actual) | 3.º | 2.º | 2.º | 2.º | 3 |
| C | Kit con su paleta | 2.º | 3.º | 3.º | 3.º | 1 |

Su nota, textual, en la caja de la versión A: «Falta un buen modo oscuro
simplemente».

Cómo leerlo:

- **Gustó la skill, no su paleta.** Con los colores de la marca, la versión del
  kit le ganó al control en las cuatro pantallas.
- **Con la marca, la versión del kit gustó más que con su propia paleta.** No
  hace falta ningún cambio de marca en los colores.
- **Lo que distingue a la ganadora del control** es el armado, las piezas y las
  letras del kit: Geist en vez de Space Grotesk. Las letras de la marca no se
  probaron con ese armado: eso es la ronda de letras (sección 4.6).
- **Le falta el modo oscuro.** La versión del kit no lo tiene; el control sí.

### 4.5 Un arreglo en el bench

El servidor del bench (`bench/comun/servidor.mjs`) entregaba los SVG sin su
tipo de archivo, y el navegador no los dibujaba con `<img>`: el logo de la
portada de la skill se veía roto. Se agregaron los tipos de imágenes y letras.
La medición de arriba es posterior al arreglo.

### 4.6 Ronda de letras (D10)

Pedido del fundador, textual: «Sí, ármala». Responde D10: ¿Geist, que usó la
versión que ganó, o las letras de la marca?

- **Encargo:** `bench/diseno/encargo-letras.md`. Compiten tres versiones:
  - la que ganó la tercera ronda, sin cambios: Geist en todo;
  - `design-taste-frontend-letras-marca`: Space Grotesk en todo y Space Mono en
    códigos y comprobantes, como dice la guía de marca;
  - `design-taste-frontend-letras-mezcla`: Space Grotesk en títulos y cifras
    grandes, y Geist en el texto. La agregué al armar la ronda; el fundador no
    la pidió.
- **Solo cambian las letras** y el espaciado de los títulos: -0.035em con
  Geist, ajustado para ella, y -0.02em con Space Grotesk, el que la guía de
  marca da a sus títulos. Las dos versiones nuevas las arma
  `bench/diseno/armar-letras.mjs`, que falla si cambia otra línea. Nivel:
  **probado**.
- **Revisado en el navegador:** cada versión carga sus letras, nada se sale a
  lo ancho, las cifras quedan del mismo ancho con las tres familias y los
  títulos miden lo mismo de alto. Nivel: **probado**.
- **Una diferencia que se ve:** Space Grotesk es más ancha. En «Ventas (web)»,
  a 1280 px, el nombre de un cliente y dos estados («Por cobrar, vence el…»)
  ocupan más líneas, y dos filas crecen de 48 a 58 px. Nivel: **medido**.

Medido el 2-dic-2026 (`bench/diseno/resultados/medicion-letras.json`):
Chromium 153, CPU frenada 4 veces, red de 1.6 Mbps, tres repeticiones.

| Versión | Letras que baja | Peso de las letras | Fallas de contraste | Letras listas (mediana) |
|---|---|---|---|---|
| Geist, la que ganó | Geist; en «Ventas», también Geist Mono | 30.1 KiB; 40.1 en «Ventas» | 0 | 850 a 929 ms |
| Letras de la marca | Space Grotesk; en «Ventas», también Space Mono | 23.3 KiB; 32.7 en «Ventas» | 0 | 822 a 887 ms |
| Mezcla | Geist y Space Grotesk; en «Ventas», también Geist Mono | 52.2 KiB; 62.1 en «Ventas» | 0 | 954 a 1,027 ms |

Las letras vienen de Google Fonts, así que su tiempo depende de la red de esta
computadora. En la app las letras van dentro de la app: el peso cuenta en la
web.

**Cómo se compara:** `bench/diseno/comparar-letras.html`, a ciegas, con el
servidor del bench (sección 5.6). Arriba dice que solo cambian las letras.
Cómo leer el resultado está en el encargo. **No es del todo a ciegas:** el
fundador ya vio la versión con Geist en la tercera ronda.

## 5. El resultado y lo que sigue

### 5.1 La app

Orden del fundador, 2-dic-2026, en `bench/diseno/comparar.html`. Cada pantalla
da 3 puntos al primer puesto, 2 al segundo, 1 al tercero y 0 al último. No
dejó notas.

| Letra | Versión | Caja | Cobrar | Inicio | Ventas | Puntos |
|---|---|---|---|---|---|---|
| B | `design-taste-frontend` con su kit | 1.º | 1.º | 1.º | 1.º | **12** |
| C | Control (estilo actual con la marca) | 2.º | 3.º | 2.º | 2.º | 7 |
| A | `refactoring-ui` | 3.º | 2.º | 3.º | 3.º | 5 |
| D | `frontend-design` | 4.º | 4.º | 4.º | 4.º | 0 |

Las letras se sortearon en su navegador y se leyeron de ahí después de que
eligió.

### 5.2 La portada

Prefirió **la de hoy**. Sus notas, textuales:

- **De la de hoy:** «Tiene mucho texto en algunas partes, ademas que no usa
  imagenes reales y se ven muy planas ciertas secciones. Aun no hay ningun
  avance del ERP y la pagina ya muestra pantallas inventadas».
- **De la de la skill:** «Nada me gustó, está muy simple».

### 5.3 Cómo leerlo

- **La misma skill ganó la app y perdió la portada.** Gustó en pantallas de
  trabajo, que no son su terreno, y no en un sitio, que sí lo es.
- **La versión B no usó los colores de la marca, y le ganó al control, que sí
  los usa.** No se sabe todavía si gustó la skill o su paleta.
- **`frontend-design` quedó última en las cuatro pantallas.**
- **`refactoring-ui` quedó detrás del control en tres de cuatro.**

### 5.4 D9: qué skills de diseño se quedan

Aprobada por el fundador el 2-dic-2026, tal como se recomendó. Textual: «Si
apruebo así para añadir esa skill y actualiza los documentos de Stack y de
Set». La skill traducida está en
`arquitectura/propuestas/set-de-desarrollo/skills/design-taste-frontend/`.

- **`design-taste-frontend`: entra para las pantallas del sistema** (app y
  web). Con los colores de la marca le ganó al control en las cuatro
  pantallas (sección 4.4). Entra así:
  - traducida al español, con su nombre en inglés;
  - con los colores de `marca/colores.css`, nunca con su reparto de paleta;
  - sin sus reglas de sitio de empresa (héroe, una sección por pantalla,
    momentos, fotos, logos de otras marcas) ni su control final como gancho;
  - con modo oscuro, que pidió el fundador y la versión del kit no tiene.

  Quedaba una pregunta, **D10: las letras.** La ganadora usa Geist; la marca,
  Space Grotesk y Space Mono. En la ronda que cambia solo las letras ganó
  Geist, y el fundador aprobó D10 el 3-dic-2026 (sección 5.7). Para el sitio público no se usa: su portada no
  gustó.
- **`frontend-design`: no se usa.** Fue última en todo.
- **`refactoring-ui`: no se usa para dar estética.** Queda abierto si su
  auditoría entra sola, como se dijo en la sección 3.

### 5.5 La portada de hoy

Las notas del fundador piden cambios en `web/`: menos texto en algunas
partes, fotos reales, secciones menos planas y no mostrar pantallas
inventadas mientras el sistema no avance. Ese trabajo va en su propia rama,
con su aprobación.

**Hay que confirmar una frase con el fundador.** La portada de hoy dice, en
«En qué etapa estamos»: «El sistema ya funciona. Venta, caja, inventario,
asistencia y planilla, con varias sedes, en uso todos los días». Su nota dice
«Aun no hay ningun avance del ERP». Si las dos hablan del mismo sistema, la
frase de la portada no es cierta.

### 5.6 Cómo repetir las comparaciones

Las comparaciones se abren con el servidor del bench (cargan las páginas en un
marco). Desde `bench/`:

```bash
node -e 'import("./comun/servidor.mjs").then(({arrancar}) => arrancar({puerto: 4791}))'
```

Y después, en el navegador:

- `http://127.0.0.1:4791/diseno/comparar.html` (la segunda ronda);
- `http://127.0.0.1:4791/diseno/sitio/comparar-portada.html` (la portada);
- `http://127.0.0.1:4791/diseno/comparar-marca.html` (la tercera ronda);
- `http://127.0.0.1:4791/diseno/comparar-letras.html` (la ronda de letras).

En todas, el botón «Copiar resultado» deja la elección y las notas listas para
pegar. Lo
que se elige queda en el navegador de quien elige, no en el repositorio.

El catálogo (`arquitectura/consultas/catalogo-skills.json`) ya anota D9:
`design-taste-frontend` como «Usar traducida», `frontend-design` como «No
usar» y `refactoring-ui` como «Referencia», por su auditoría.

### 5.7 La ronda de letras y D10

Orden del fundador, 2-dic-2026, en `bench/diseno/comparar-letras.html`
(sección 4.6). Cada pantalla da 2 puntos al primer puesto, 1 al segundo y 0 al
tercero. No dejó notas.

| Letra | Versión | Caja | Cobrar | Inicio | Ventas | Puntos |
|---|---|---|---|---|---|---|
| A | Geist, la que ganó la tercera ronda | 1.º | 1.º | 1.º | 1.º | **8** |
| B | Mezcla: Space Grotesk en títulos y cifras grandes, Geist en el texto | 2.º | 2.º | 2.º | 3.º | 3 |
| C | Letras de la marca: Space Grotesk y Space Mono | 3.º | 3.º | 3.º | 2.º | 1 |

Las letras se sortearon en su navegador y se leyeron de ahí después de que
eligió. El orden guardado coincide con el que pegó.

**Cómo leerlo:**

- **Geist ganó en las cuatro pantallas.** Las letras de la marca quedaron
  últimas en tres.
- **Cuanta más Space Grotesk, menos gustó.** La mezcla, que solo la usa en los
  títulos, quedó segunda en tres de cuatro.
- **Límites:** es una sola muestra, y no fue del todo a ciegas, porque el
  fundador ya había visto la versión con Geist.

**D10, aprobada.** El 3-dic-2026 el fundador eligió «Sí, Geist (Recomendado)» a
la pregunta de si aprobaba Geist en las pantallas del sistema. Queda así:

- **Las pantallas del sistema, en la app y en la web, usan Geist,** y Geist
  Mono en códigos y comprobantes.
- **Space Grotesk y Space Mono siguen en el logo, el sitio público y las
  piezas de la marca.** El fundador prefirió la portada de hoy, que las usa
  (sección 5.2).
- **Hay que cambiar una línea de la guía de marca.** Hoy dice Space Grotesk
  «para todo: títulos, párrafos, botones y pantallas del sistema». La guía se
  mantiene en otro lugar y `marca/` es una copia (`marca/LEEME.md`), así que el
  cambio se hace allá y después se copia.
- **Peso:** en la web, Geist baja 30.1 KiB de letras, 6.8 KiB más que Space
  Grotesk (medido, sección 4.6). En la app las letras van dentro.
- **Licencia:** SIL Open Font License 1.1 (leído en github.com/vercel/geist-font,
  el 3-dic-2026). Se puede empaquetar en la app y en la web sin pagar, con el
  aviso de licencia junto a los archivos de la letra.

Con la aprobación cambiaron la skill `design-taste-frontend` (letras, medidas
y ORIGEN), la lista cerrada de letras del tema del negocio
(`sistema-de-diseno`), y D10 en el índice y en el stack. Las letras de los
tokens se fijan cuando nazca `paquetes/tokens`. La línea de la guía de marca se
cambia donde se mantiene la marca.

## 6. Lo que falló o queda débil

- **Una sola muestra por skill.** Otra corrida de la misma skill daría otro
  diseño. La prueba dice cómo empuja cada skill, no cuál es su mejor resultado
  posible.
- **Las letras vienen de internet.** Su tiempo varía con la red de la
  computadora que mide.
- **Los subagentes de la primera ronda compartieron el scratchpad.** Uno
  reescribió el script de capturas de otro. Solo afectó capturas de revisión,
  no las pantallas entregadas: cada versión quedó en su propia carpeta y
  ninguna tocó nada fuera de ella (revisado con `git status`). En la segunda
  ronda cada subagente tuvo su propia carpeta de trabajo.
- **Dos controles del kit solo sirven en inglés.** El de textos (`copy-lint`)
  y el de títulos buscan palabras en listas en inglés. En español dan avisos
  falsos o no revisan nada.
- **Sin ffmpeg en esta computadora,** el buscador de fotos del kit no pudo
  pasarlas a formatos más livianos. Con ffmpeg, la portada de la skill pesaría
  algo menos.
- **El panel de la app no abre `comparar.html` como archivo** (611 KiB). En la
  sesión se vio con el servidor del bench en 127.0.0.1.

## 7. Fuentes

- `SKILL.md` de cada skill, en los commits de la sección 1, leídos enteros. De
  taste-skill también se leyó la lista de sus 1,572 archivos y, en la segunda
  ronda, los scripts que se corrieron; de refactoring-ui, sus 28 archivos y
  los `import` de sus dos scripts.
- `bench/diseno/variantes/*/notas.md` y
  `bench/diseno/sitio/design-taste-frontend/notas.md`: lo que anotó cada
  versión.
- `bench/diseno/resultados/medicion.json` y
  `bench/diseno/resultados/medicion-portada.json`: las mediciones.
