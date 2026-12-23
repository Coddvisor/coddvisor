# Armonía visual y ergonomía en el teléfono: reglas y evidencia

> **Correcciones.** Las correcciones a esta nota están en [verificacion.md](verificacion.md), que volvió a abrir las fuentes. La nota queda como registro de lo que encontró su línea de investigación y no se reescribió. El 22-dic-2026 solo se tradujeron los encabezados de plantilla y se agregó este aviso.

Consulta del 22-dic-2026. Tipos de fuente: [ECA] ensayo aleatorio, [ECA-lab] experimento de laboratorio, [Meta] metaanálisis o revisión sistemática, [Obs] observación o medición, [Guía] guía oficial o norma, [Empresa] cifra de la propia empresa, [Opinión]. «(sin verificar)» quiere decir que la cifra viene de un resumen del buscador o de una fuente secundaria y no se pudo abrir el original.

Unidades: «dp» es la unidad de Android que no depende de la densidad de la pantalla. «pt» es el punto de iOS. «sp» es un dp que además sigue el tamaño de letra que eligió la persona. React Native usa el mismo número para dp y pt. «px CSS» es la unidad de WCAG; en una app se toma como 1 dp o 1 pt.

## 1. Armonía: jerarquía, escala, rejilla, agrupación, densidad, color y consistencia

### Conclusión
Las plataformas piden lo mismo: agrupar por cercanía y contenedor, alinear, ordenar por importancia, pocos pesos de letra, poco color y un botón destacado. Tienen respaldo experimental la agrupación, la baja complejidad visual y lo familiar. La rejilla de 4 u 8, la razón de la escala de letra y las proporciones de color son convención.

### Hallazgos citados

| Regla | Qué dice la fuente | Tipo |
|---|---|---|
| Agrupar y ordenar | Lo relacionado se agrupa con espacio vacío, formas contenedoras o líneas. Lo más importante va arriba. Lo alineado se entiende como relacionado; la sangría, como subordinado. [Apple, Layout](https://developer.apple.com/design/human-interface-guidelines/layout) | [Guía] |
| Rejilla | Android: rejilla de 8 dp para pantalla, componentes y espacios, y de 4 dp para íconos y letra («stick to measurements of 4 and 8»). [Android, Grids and units](https://developer.android.com/design/ui/mobile/guides/layout-and-content/grids-and-units). Apple no da medidas de margen ni de espacio para iOS. [Apple, Layout](https://developer.apple.com/design/human-interface-guidelines/layout) | [Guía] |
| Escala de letra | Material 3: 15 papeles, de 57 a 11 sp; cuerpo 16, 14 y 12; pesos base Regular y Medium. [Material, Typography](https://github.com/material-components/material-components-android/blob/master/docs/theming/Typography.md). Apple: cuerpo 17 pt, mínimo 11 pt, evitar pesos finos, pocos tipos de letra. [Apple, Typography](https://developer.apple.com/design/human-interface-guidelines/typography). Android: cuerpo nunca menor de 12 sp. [Android, Accessibility](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility) | [Guía] |
| Botón destacado | Uno o dos por vista; se distingue por estilo, no por tamaño. La gente a veces toca el principal sin leerlo: lo destructivo nunca lleva ese papel. [Apple, Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons) | [Guía] |
| Color | Uso consistente; el mismo color no significa dos cosas; se reserva para estados y acción principal. [Apple, Color](https://developer.apple.com/design/human-interface-guidelines/color) | [Guía] |

- Cercanía: el agrupamiento depende solo de la distancia relativa entre elementos («pure distance law»). Cercanía y semejanza se suman. [Wagemans et al. 2012](https://pubmed.ncbi.nlm.nih.gov/22845751/) [ECA-lab, revisión]
- Región común (lo que comparte un contorno se ve como grupo): las formas repetidas se identifican más rápido dentro del mismo contorno. [Wagemans et al. 2012](https://pubmed.ncbi.nlm.nih.gov/22845751/) [ECA-lab, revisión]
- Complejidad: 548 voluntarios puntuaron 450 sitios; el modelo explica casi la mitad de la variación del atractivo, y la complejidad pesa más que el colorido. [Reinecke et al. 2013](https://research.google/pubs/pub38315/) [ECA-lab] (sin verificar)
- Lo simple y lo familiar gana: con 119 capturas, baja complejidad y alta «prototipicidad» (parecerse a lo esperado) dieron la mejor primera impresión. El juicio se forma en 50 ms. [Tuch et al. 2012 y Lindgaard et al. 2006](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/) [ECA-lab] (sin verificar)
- Material 3 Expressive: 46 estudios y más de 18 000 participantes; los elementos clave se ven hasta 4 veces más rápido. La misma fuente avisa: la banca debe respetar los patrones conocidos, quitar etiquetas bajó la usabilidad y una minoría fuerte prefiere versiones calmadas. [Google Design](https://design.google/library/expressive-material-design-google-research) [Empresa]

### Inferencias
- «Armonioso» se puede medir: poca complejidad, parecido a lo conocido y grupos claros. La sobriedad ya decidida va en esa dirección.
- La escala de espacios funciona si la distancia dentro de un grupo es claramente menor que entre grupos (por ejemplo 8 dentro y 24 entre). El valor absoluto importa menos.
- Primero se agrupa con espacio. La tarjeta agrupa fuerte, pero cada borde suma complejidad.

### Vacíos
- No encontré experimentos que validen la rejilla de 4 frente a 8, las razones de la escala modular, la regla 60-30-10 ni un juego de radios. Son convención.
- m3.material.io no se puede leer con las herramientas (solo carga con JavaScript). Usé la documentación de Android y el repositorio de Material. No verifiqué los interlineados de Material 3.
- No hay estudios de preferencia visual con dueños de negocios pequeños de América Latina.

## 2. Objetivos táctiles: guías, milímetros, separación y personas mayores

### Conclusión
Las guías piden 44 pt (Apple) y 48 dp (Android). WCAG pide 24 px en el nivel AA y 44 en el AAA. La investigación en milímetros pide más: 9,2 a 9,6 mm para el pulgar, 11 a 12 mm en los bordes y 14 mm para mayores de 65. En un Galaxy A16, 48 dp miden entre 8,3 y 8,9 mm.

### Hallazgos citados

| Fuente | Tamaño | Separación | Tipo |
|---|---|---|---|
| [Apple, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) (revisada en 2025) | 44 x 44 pt por defecto; mínimo 28 x 28 pt en iOS | Unos 12 pt de relleno si el control tiene borde; unos 24 pt si no | [Guía] |
| [Android, ayuda de accesibilidad](https://support.google.com/accessibility/android/answer/7101858) | 48 x 48 dp, «about 9mm»; rango recomendado 7 a 10 mm | 8 dp o más | [Guía] |
| [WCAG 2.2, criterio 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) (AA) | 24 x 24 px CSS, o un círculo de 24 px que no toque otro objetivo. Se eligió mirando sitios muy visitados, no por ergonomía | Dentro de la excepción | [Guía] |
| [WCAG 2.2, criterio 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) (AAA) | 44 x 44 px CSS | No dice | [Guía] |

| Estudio | Quiénes y con qué | Resultado | Tipo |
|---|---|---|---|
| [Parhi, Karlson y Bederson 2006](https://dx.doi.org/10.1145/1152215.1152260) | Pulgar, una mano | 9,2 mm en toques sueltos; 9,6 mm en toques seguidos | [ECA-lab] |
| MIT Touch Lab, citado por [NN/g 2019](https://www.nngroup.com/articles/touch-target-size/) y [Leitão y Silva](https://mural.maynoothuniversity.ie/6045/1/PS-Target-Spacing.pdf) | Medidas de la mano | Yema 10 a 14 mm; dedo 16 a 20 mm; pulgar 25 mm. NN/g recomienda 1 cm x 1 cm | [Obs] secundaria |
| [Hoober 2017, parte 3](https://www.uxmatters.com/mt/archives/2017/07/design-for-fingers-touch-and-people-part-3.php) y [resumen de su libro](https://www.smashingmagazine.com/2023/04/accessible-tap-target-sizes-rage-taps-clicks/) | Observación y revisión de estudios | 7 mm en el centro; 11 mm arriba; 12 mm abajo y en las esquinas; filas de 9 a 10 mm. Con una mano ocupada, la esquina lejana pide más de 30 mm. Cita estudios donde el error pasa de 40 % bajo 8 mm. Aconseja diseñar 20 % más grande | [Obs] |
| [Leitão y Silva 2012](https://mural.maynoothuniversity.ie/6045/1/PS-Target-Spacing.pdf) | 40 personas de 65 a 95 años (media 76,9); teléfono de 52 x 87 mm | Tocar: 14 mm o más (acierto mayor de 97 %). Deslizar: 17,5 mm. La separación de 0 a 10,5 mm no cambió nada | [ECA-lab] |
| Gao y Sun 2015, en el [resumen del W3C](https://www.w3.org/WAI/GL/mobile-a11y-tf/wiki/Summary_of_Research_on_Touch/Pointer_Target_Size) | Mayores y jóvenes; pantalla de 23 pulgadas | Mejor con más de 15,9 x 9,0 mm. La separación solo importa con botones muy chicos o muy grandes | [ECA-lab] secundaria |

- El Galaxy A16 tiene 6,7 pulgadas, 1080 x 2340 y unos 385 píxeles por pulgada. [GSMArena](https://www.gsmarena.com/samsung_galaxy_a16-13383.php) [Obs] (sin verificar). El iPhone 17 tiene 460 por pulgada. [Apple](https://www.apple.com/iphone-17/specs/) [Empresa]

### Inferencias

Milímetros reales (cálculo propio; la densidad lógica de Samsung no se pudo comprobar, por eso van dos casos):

| Medida | Nominal (160 por pulgada) | Galaxy A16, densidad 420 / 450 | Galaxy A07 (unos 262 por pulgada), densidad 280 / 300 | iPhone 17 |
|---|---|---|---|---|
| 24 | 3,8 | 4,2 / 4,5 | 4,1 / 4,4 | 4,0 |
| 28 | 4,4 | 4,8 / 5,2 | 4,8 / 5,1 | 4,6 |
| 44 | 7,0 | 7,6 / 8,2 | 7,5 / 8,0 | 7,3 |
| 48 | 7,6 | 8,3 / 8,9 | 8,1 / 8,7 | 8,0 |
| 56 | 8,9 | 9,7 / 10,4 | 9,5 / 10,2 | 9,3 |
| 64 | 10,2 | 11,1 / 11,9 | 10,9 / 11,6 | 10,6 |
| 76 | 12,1 | 13,2 / 14,1 | 12,9 / 13,8 | 12,6 |

- 48 queda por debajo de los 9,2 a 9,6 mm de Parhi y de los 11 a 12 mm que Hoober pide en los bordes. En iPhone el mismo número mide menos.
- La acción principal necesita 56 y, pegada al borde inferior, 64. Para mayores de 65 la evidencia pide 14 mm, es decir 76 o más.
- El tamaño pesa más que la separación. Con objetivos de 48 o más, 8 de separación basta. Con objetivos chicos, separar no compensa.
- 24 mide 4,0 a 4,5 mm: sirve como tamaño visible de un ícono, no como zona de toque.
- El ajuste «Zoom de pantalla» de Samsung cambia estos milímetros. Hay que medir con regla en el teléfono real.

### Vacíos
- No hay estudios con personas de 50 a 65 años. Los de «mayores» empiezan en 60 o 65 y usan teléfonos viejos o pantallas fijas.
- No encontré la densidad lógica de fábrica del A16 ni del A07. Se lee con `adb shell wm density`.
- Las dos pautas de Baymard sobre tamaño y separación (actualizadas en nov-2026) son de pago; no pude leer sus cifras.
- Jin, Plocher y Kiff 2007 (mayores, pantalla fija de 17 pulgadas): no abrí el original y las fuentes secundarias no coinciden. El [W3C](https://www.w3.org/WAI/GL/mobile-a11y-tf/wiki/Summary_of_Research_on_Touch/Pointer_Target_Size) cita 11,43 mm y [otra revisión](https://pmc.ncbi.nlm.nih.gov/articles/PMC3572909) cita 19,05 mm. Tampoco abrí Hwangbo 2013 (mayores, 5, 8 y 12 mm).

## 3. Agarre y alcance: dónde van la acción principal, la navegación y lo destructivo

### Conclusión
Casi la mitad de los toques se hace con una mano y tres de cada cuatro con un pulgar. El pulgar alcanza cómodo unos 36 cm², un tercio de una pantalla de 6,7 pulgadas, y esa zona no crece con el teléfono. La navegación visible abajo gana al menú escondido en los experimentos.

### Hallazgos citados
- 1 333 observaciones en la calle, 780 tocando la pantalla: 49 % con una mano, 36 % acunando con dos (72 % con el pulgar), 15 % con dos manos. La gente cambia de agarre «sometimes every few seconds». Sin datos de edad; el teléfono más grande era un Galaxy Note 2. [Hoober 2013](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php) [Obs]
- 75 % toca solo con un pulgar. La gente prefiere mirar y tocar el centro. El mapa clásico de «zona del pulgar» es «well-known, but incorrect». Contenido principal al centro, acciones secundarias arriba y abajo, lo terciario en menús. [Hoober 2017, parte 1](https://www.uxmatters.com/mt/archives/2017/03/design-for-fingers-touch-and-people-part-1.php) [Obs]
- 16 personas de 19 a 30 años, diestras, con cuatro teléfonos de 76,6 a 132,2 cm² de cara: el área cómoda del pulgar fue 33,6 a 41,9 cm² (media 36,4) y no creció con el teléfono. Con teléfonos grandes la mano sube. La esquina superior izquierda no se alcanza sin cambiar el agarre. [Le et al. 2018](https://www.medien.ifi.lmu.de/pubdb/publications/pub/le2018fingersrange/le2018fingersrange.pdf) [ECA-lab]
- El pulgar rinde peor muy doblado: teclas junto a su base, en la esquina inferior derecha. Rinde mejor en teléfonos chicos y con dos manos. [Trudeau et al. 2012](https://pubmed.ncbi.nlm.nih.gov/22858316/) [ECA-lab] (sin verificar)
- Samsung divide la pantalla: arriba se mira, abajo se opera, «even on large screen devices». [One UI](https://developer.samsung.com/one-ui/layout/basic.html) [Guía] (sin verificar)
- Menú escondido frente a navegación visible, 179 participantes y 6 sitios. En el teléfono, la escondida se usó en 57 % de los casos y la parcialmente visible en 86 %. Con la escondida, las tareas tardaron 15 % más, se descubrió más de 20 % menos de contenido y la dificultad percibida subió 21 %. [NN/g 2016](https://www.nngroup.com/articles/hamburger-menus/) [ECA-lab]
- Spotify probó la barra de pestañas en iOS: 9 % más de toques en general y 30 % más en elementos de navegación, sin dañar la retención. No sabía si valdría igual en Android. [TechCrunch, 3-may-2016](https://techcrunch.com/?p=1316422) [Empresa]
- Apple: la barra de pestañas navega, no ejecuta acciones; siempre visible; no se esconden pestañas; llevan etiqueta. [Apple, Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) [Guía]. Material: de 3 a 5 destinos; 80 dp de alto, 64 en la variante Expressive. [Material, Navigation bar](https://github.com/material-components/material-components-android/blob/master/docs/components/BottomNavigation.md) [Guía]. NN/g: barra hasta 5 opciones; el menú es lo «least discoverable». [NN/g 2015](https://www.nngroup.com/articles/mobile-navigation-patterns/) [Opinión]
- En contra: las pestañas en el borde son contenido secundario, y en sus pruebas el 100 % halló la opción del menú en segundos. [Hoober 2017, parte 1](https://www.uxmatters.com/mt/archives/2017/03/design-for-fingers-touch-and-people-part-1.php) [Obs]
- Lo destructivo va lejos de otros controles o se puede deshacer. Acciones clave «in the middle half to two-thirds of the screen». [Hoober 2017, parte 3](https://www.uxmatters.com/mt/archives/2017/07/design-for-fingers-touch-and-people-part-3.php) [Opinión]

### Inferencias
- La pantalla del A16 mide unos 71 x 155 mm, cerca de 110 cm² (cálculo). El pulgar cubre cómodo un tercio, en la parte media y baja, no en la esquina.
- Acción principal: botón ancho, abajo y centrado, encima de la barra. Arriba se lee (título, total, estado). En las esquinas de arriba no va nada frecuente.
- Lo destructivo no va junto a la acción principal ni en la esquina inferior del lado de la mano.
- Con una mano ocupada en el mostrador, la precisión cae. Eso refuerza los 56 a 64 de la acción principal.

### Vacíos
- No hay datos de agarre en América Latina ni detrás de un mostrador. Las observaciones son de 2013.
- No encontré estudio de alcance con teléfonos de 6,5 a 6,7 pulgadas y adultos de 30 a 65. El de 2018 llega a 5,96 pulgadas y 30 años.
- No encontré una prueba A/B pública sobre poner el botón principal abajo o arriba en apps de pago.

## 4. Letra: tamaño, interlineado, letra escalable y rasgos legibles

### Conclusión
Las guías dan 16 a 17 de cuerpo y 11 a 12 de mínimo. La ciencia de la visión pone el límite de lectura fluida en 0,2 grados de altura de la x: a 36 a 40 cm, 16 queda apenas encima y 13 queda en el límite o debajo. Más de una quinta parte de la gente agranda la letra. Hay que resistir 200 % en Android y hasta 310 % en iOS.

### Hallazgos citados

| Tema | Qué dice | Fuente |
|---|---|---|
| iOS | 17 pt por defecto, 11 pt mínimo. Dynamic Type (la letra escalable de iOS) lleva el cuerpo de 14 a 23 pt, y con los cinco tamaños de accesibilidad a 28, 33, 40, 47 y 53 pt. Interlineado del cuerpo: 22 con 17 | [Apple, Typography](https://developer.apple.com/design/human-interface-guidelines/typography) [Guía] |
| Cuánto agrandar | «at least 200 percent». La etiqueta «Larger Text» de la tienda exige 200 % o el máximo del sistema, sin texto encimado ni cortado. Dynamic Type pasa de 200 % en AX3 y de 300 % en AX5. Las barras de pestañas no crecen: se usa el visor de contenido grande | [Apple, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) y [criterios de Larger Text](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/larger-text-evaluation-criteria) [Guía] |
| Android | Desde Android 14, hasta 200 % con curva no lineal: lo grande crece menos. Letra e interlineado en sp; nunca sp para rellenos ni alturas. Probar al 200 % | [Android 14](https://developer.android.com/about/versions/14/features#non-linear-font-scaling) [Guía] |
| WCAG | 1.4.4: 200 % sin perder contenido; falla si el texto queda cortado, truncado o tapado. 1.4.12: nada se rompe con interlineado de 1,5 veces la letra. 1.4.10: sin desplazamiento en dos sentidos a 320 px; las tablas de datos quedan exceptuadas | [1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html), [1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html), [1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) [Guía] |
| Cómo no cortar | Apilar en vertical lo que estaba lado a lado; filas que crecen; menos columnas; truncar lo mínimo; agrandar también los íconos con significado | [Apple, Layout](https://developer.apple.com/design/human-interface-guidelines/layout) y [Typography](https://developer.apple.com/design/human-interface-guidelines/typography) [Guía] |

- Uso: en Países Bajos, con datos de «five million users», más de una quinta parte agranda la letra en iOS y en Android. [Appt](https://appt.org/en/stats/font-size) [Obs]. Una copia de 2023 daba 23,8 % más grande y 11,1 % más chica en iOS, y 23,3 % y 13,6 % en Android. [Appt, archivo](https://web.archive.org/web/20230410145530/https://appt.org/en/stats) (sin verificar)
- En una app de consumo, 18 % tiene la letra por encima de lo normal (2026). [David Smith](https://www.david-smith.org/blog/2026/03/12/display-zoom-stats/) [Empresa]
- Lectura fluida: entre 0,2 y 2 grados de altura de la x (la altura de una «x» minúscula). El tamaño crítico, bajo el cual la velocidad cae en picada, es 0,2 grados (rango 0,15 a 0,3) con vista normal, y es al menos el doble del tamaño de agudeza. A 40 cm, 0,2 grados son 1,4 mm de altura de la x. [Legge y Bigelow 2011](https://doi.org/10.1167/11.5.8) [ECA-lab, revisión]
- Distancia de lectura del teléfono: 36,2 cm para mensajes (17,5 a 58) y 32,2 cm para páginas (19 a 60). [Bababekova et al. 2011](https://pubmed.ncbi.nlm.nih.gov/21499163/) [Obs] (sin verificar)
- Presbicia (vista cansada): 1 800 millones de personas en 2015; 826 millones ven mal de cerca por falta de lentes. [Fricke et al. 2018](https://pubmed.ncbi.nlm.nih.gov/29753495/) [Meta] (sin verificar). Quien la tiene corregida elige letra más grande (p < 0,01), aleja el teléfono y tarda más (p < 0,001). [Abraham et al. 2026](https://www.optometrytimes.com/view/study-corrected-presbyopes-use-larger-text-longer-viewing-distances-on-smartphones) [Obs]
- Mayores y teléfono, 12 estudios: prefieren letra más grande, pero «bigger may not always mean better». En teléfono se recomendó de 8 a 12 pt (51 a 78 años) y de 10,5 a 14,5 pt según la tarea (57 a 70 años). [Hou et al. 2022](https://www.frontiersin.org/articles/10.3389/fpsyg.2022.931646/full) [Meta]
- Cifras: el 1 angosto y sin base, el 3 y el 9 abiertos, y el 7 de pata recta se reconocen mejor. [Beier, Bernard y Castet 2018](https://dl.designresearchsociety.org/drs-conference-papers/drs2018/researchpapers/126) [ECA-lab] (sin verificar)
- Geist: hecha «for interfaces and body copy», 9 pesos, 652 glifos, 9 juegos estilísticos. [Página de Geist](https://vercel.com/font) [Empresa]

### Inferencias

Ángulo de la altura de la x, en grados (cálculo propio; supone altura de la x de 0,52 veces el tamaño, sin verificar para Geist):

| Tamaño | A16 a 36 cm | A16 a 40 cm | iPhone 17 a 36 cm | iPhone 17 a 40 cm |
|---|---|---|---|---|
| 13 | 0,19 a 0,20 | 0,17 a 0,18 | 0,18 | 0,16 |
| 16 | 0,23 a 0,25 | 0,21 a 0,22 | 0,22 | 0,20 |
| 20 | 0,29 a 0,31 | 0,26 a 0,28 | 0,27 | 0,25 |

- 16 es el piso de la lectura fluida con vista normal, no un tamaño holgado. 13 está en el tamaño crítico o debajo.
- Lo que se lee con apuro (precio, total, vuelto) pide 20 o más.
- Con presbicia la persona aleja el teléfono y el ángulo baja. La defensa real es respetar la letra del sistema.
- Hay que resistir 200 % sin cortar nada. En iOS, hasta AX5 (310 %) cambiando la disposición.
- Los dos pesos (400 y 500) coinciden con la base de Material 3. En letra chica y en cifras conviene 500.

### Vacíos
- No hay cifras de uso del tamaño de letra de todo Android ni del Perú.
- No hay estudio de legibilidad de Geist. No verifiqué su altura de la x, si trae cifras tabulares (del mismo ancho) ni el nombre de sus juegos estilísticos.
- Interlineado en teléfono con mayores y alfabeto latino: no hallé evidencia directa.
- No verifiqué cómo React Native 0.88 aplica la curva no lineal de Android 14 ni el tope de letra de Samsung en Android 10 a 13.

## 5. Legibilidad al sol y en pantallas baratas; claro frente a oscuro

### Conclusión
Al sol manda el brillo máximo y el reflejo del vidrio, no el contraste del diseño. Un A07 (468 nits) a 10 000 lux convierte un par de 4,5:1 en 2,7:1. El modo claro rinde mejor en interiores y con letra chica; bajo luz fuerte la ventaja desaparece. El oscuro ayuda a quien tiene cataratas.

### Hallazgos citados
- Galaxy A16 5G (AMOLED): 824 nits con brillo automático y 413 con el brillo manual al tope; Samsung anuncia 800. («nit» es la unidad de brillo de una pantalla). [GSMArena](https://www.gsmarena.com/samsung_galaxy_a16_5g-review-2758p3.php) [Obs] (sin verificar: la página redirige)
- Galaxy A07 4G (LCD, 720 x 1600): 451 nits con el control al tope y 468 de máximo; contraste 1128:1; el brillo automático no sube más con luz fuerte. [GSMArena](https://www.gsmarena.com/samsung_galaxy_a07_4g-review-2883p3.php) [Obs] (sin verificar)
- iPhone 17: 1 000 nits típicos, 3 000 al aire libre y capa antirreflejo. [Apple](https://www.apple.com/iphone-17/specs/) [Empresa]
- Luz ambiente en lux: interior 300; sombra cerrada 2 000; nublado 5 000; día sin sol directo 10 000 a 20 000; sol indirecto 40 000; sol directo 120 000. A 20 000 lux las imágenes eran «barely visible». [DisplayMate](https://displaymate.com/Smartphone_Brightness_ShootOut_1.htm) [Obs]
- Contraste con luz ambiente = (brillo encendido + reflejo) / (brillo apagado + reflejo), con reflejo = lux / π x reflectancia. Un vidrio sin capa antirreflejo refleja 4,2 %. Al subir la luz, «high brightness gradually takes over». [Chen, Tan y Wu 2017](https://api.creol.ucf.edu/Publications/12305.pdf) [ECA-lab]
- Reflectancia medida en un teléfono de gama alta de 2020: 4,4 %, récord de su momento. [DisplayMate](https://www.displaymate.com/Galaxy_S20_ShootOut_1U.htm) [Obs]
- WCAG eligió 4,5:1 para compensar la pérdida de contraste de una vista 20/40; 7:1 cubre 20/80. La fórmula solo suma un reflejo fijo de 0,05: no contempla el sol. [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) [Guía]
- Polaridad positiva (oscuro sobre claro): mejor agudeza y mejor corrección de textos en jóvenes (18 a 33) y en mayores (60 a 85). Cuanto más chica la letra, mayor la ventaja. En personas con cataratas, las 7 de 7 leyeron más rápido con fondo oscuro. [NN/g 2020, que resume a Piepenbrock y a Legge](https://www.nngroup.com/articles/dark-mode/) [ECA-lab] secundaria
- Con luz diurna simulada no hubo diferencia entre polaridades. Lo peor fue fondo oscuro con poca luz. [Dobres et al. 2017](https://pubmed.ncbi.nlm.nih.gov/28166901/) [ECA-lab] (sin verificar)
- NN/g: no poner oscuro de fábrica para público general y dejar cambiarlo. [NN/g 2020](https://www.nngroup.com/articles/dark-mode/) [Opinión]. Apple: seguir el ajuste del sistema y evitar un ajuste propio de la app; mínimo 4,5:1 y buscar 7:1 en letra chica. [Apple, Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) [Guía]
- Apple pide probar los colores «outside on a sunny day»: con mucha luz se ven más oscuros y apagados. [Apple, Color](https://developer.apple.com/design/human-interface-guidelines/color) [Guía]
- Astigmatismo: 40,4 % de los adultos del mundo y 45,6 % en las Américas. [Hashemi et al. 2018](https://pubmed.ncbi.nlm.nih.gov/29564404/) [Meta] (sin verificar)

### Inferencias

Contraste que queda (cálculo propio con la fórmula anterior y reflectancia de 4,5 %; un teléfono barato puede reflejar más):

| Luz | A16 automático, negro sobre blanco | A16 manual | A07, negro sobre blanco | A07, par de 4,5:1 | A07, par de 7:1 |
|---|---|---|---|---|---|
| 5 000 lux (nublado) | 12,5 | 6,8 | 7,5 | 3,4 | 4,5 |
| 10 000 lux (día, sin sol directo) | 6,8 | 3,9 | 4,3 | 2,7 | 3,2 |
| 20 000 lux | 3,9 | 2,4 | 2,6 | 2,0 | 2,3 |
| 100 000 lux (sol directo) | 1,6 | 1,3 | 1,3 | 1,3 | 1,3 |

- AA vale para interiores. A la sombra de la calle solo sobrevive el par de contraste máximo, y con letra grande y gruesa.
- Bajo sol directo nada se lee, con cualquier diseño. La persona da la espalda al sol. El diseño solo ayuda con pocas cosas muy grandes.
- El A16 pierde la mitad del brillo sin el brillo automático.
- Con los mismos dos colores, el contraste es igual en claro y en oscuro. Los temas oscuros usuales usan grises suaves y por eso rinden peor afuera.
- No hallé estudio revisado sobre astigmatismo y modo oscuro. El «halo» de la letra clara viene de blogs.

### Vacíos
- No pude abrir las mediciones del A16 y del A07; las cifras son del resumen del buscador.
- No hay medición de reflectancia de estos teléfonos ni estudio de claro frente a oscuro con sol real.
- No hallé datos de vista cansada sin corregir en el Perú.

## 6. Color: daltonismo, cifras y dinero

### Conclusión
Uno de cada doce hombres confunde rojo y verde. El color nunca va solo, y el rojo cambia la conducta frente al dinero: quita ganas de arriesgar. Un color debe significar una sola cosa.

### Hallazgos citados
- Daltonismo rojo-verde: cerca de 8 % de los hombres y 0,4 % de las mujeres de origen europeo; 4 a 6,5 % de los hombres de origen chino y japonés. [Birch 2012](https://pubmed.ncbi.nlm.nih.gov/22472762/) [Obs, revisión] (sin verificar)
- WCAG 1.4.1 (nivel A): el color no es el único medio para informar, pedir una acción o distinguir algo. Ejemplo de falla: «error is shown in red». «Some older users may not be able to see color well.» [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) [Guía]
- WCAG 1.4.11 (AA): 3:1 para lo que identifica un control y su estado, y para los gráficos necesarios. [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) [Guía]
- Apple: rojo-verde y azul-naranja son pares difíciles; sumar formas o íconos. «Avoid using the same color to mean different things.» El rojo es peligro en unas culturas y algo bueno en otras. [Apple, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) y [Color](https://developer.apple.com/design/human-interface-guidelines/color) [Guía]
- Ocho experimentos con 1 451 personas: ver datos financieros en rojo baja la toma de riesgo y las expectativas. No ocurre en daltónicos y es menor en China, donde el rojo es prosperidad. [Bazley, Cronqvist y Mormann 2021](https://econpapers.repec.org/RePEc:inm:ormnsc:v:67:y:2021:i:9:p:5616-5641) [ECA-lab] (sin verificar)

### Inferencias
- El ámbar es solo «acción principal». Si también marca «pendiente» o «atención», un color significa dos cosas.
- Para quien teme equivocarse, el rojo dice «algo salió mal». Una deuda o un gasto no es un error: va con signo, palabra («Debe», «Gasto») y color neutro. El rojo queda para el error y lo irreversible.
- Ganancia y pérdida en verde y rojo fallan para 1 de cada 12 hombres si no llevan signo y palabra.
- Un ámbar claro sobre blanco suele quedar bajo 3:1. Hay que medir el borde del botón, el ícono y el texto encima.

### Vacíos
- No hay cifra de daltonismo del Perú en lo que encontré.
- No hallé investigación sobre colores de estado de dinero en apps para negocios pequeños.

## 7. Convenciones de cada plataforma y cuándo vale un diseño propio idéntico

### Conclusión
Se respeta lo que es conducta del sistema: atrás, desplazamiento, texto y teclado, barras del sistema y permisos. Se puede unificar lo que es estilo: color, letra, espacios, tarjetas, botones y la barra propia. Android 16 ya obliga a usar el atrás moderno y a dibujar de borde a borde.

### Hallazgos citados

| Tema | Android | iOS |
|---|---|---|
| Atrás | Con destino Android 16 (API 36), las animaciones de «atrás con vista previa» vienen activas, `onBackPressed` ya no se llama y `KEYCODE_BACK` no llega. [Android 16](https://developer.android.com/about/versions/16/behavior-changes-16) [Guía] | Botón Atrás arriba, más el gesto desde el borde como atajo: los atajos suman, no reemplazan. [Apple, Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures) [Guía] |
| Bordes | De borde a borde obligatorio con destino SDK 35; sin salida con API 36. Los gestos del sistema ocupan los lados y la franja inferior. [Android, Edge-to-edge](https://developer.android.com/develop/ui/views/layout/edge-to-edge) [Guía] | Respetar el área segura. [Apple, Layout](https://developer.apple.com/design/human-interface-guidelines/layout) [Guía] |
| Hojas | No verificado | Medio alto y alto completo, asa, cierre deslizando hacia abajo y aviso si hay cambios sin guardar; Cancelar al inicio y Listo al final; una hoja a la vez. [Apple, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) (marzo de 2026) [Guía] |
| Teclado | No verificado | Se elige según el dato: numérico, decimal, teléfono. [Apple, Virtual keyboards](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards) [Guía] |
| Permisos | En contexto; tras dos negativas el diálogo no vuelve; seguir funcionando sin insistir. [Android, Permissions](https://developer.android.com/training/permissions/requesting) [Guía] | Solo cuando hace falta y no al abrir; pantalla previa con un solo botón «Continuar», nunca «Permitir». [Apple, Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy) [Guía] |

- Flutter separa dos clases: conductas del sistema que «would be "wrong"» si cambian (edición de texto, desplazamiento, atrás, rebote) y convenciones de componentes, que son elección de diseño. «Since tab bars are persistent across your app, they should match your own branding.» Los campos de texto siguen la plataforma. [Flutter](https://docs.flutter.dev/ui/adaptive-responsive/platform-adaptations) [Guía]
- Caso en contra del diseño idéntico: en octubre de 2021 Google dejó en mantenimiento sus componentes Material para iOS y pasó a los de Apple, porque los propios se alejaban «further and further from Apple platform fundamentals». [MacRumors](https://www.macrumors.com/2021/10/11/google-apps-for-ios-to-switch-to-uikit/) [Empresa] (sin verificar)
- Caso a favor: Spotify mantiene una base común de decisiones y dos subsistemas, móvil y web. [Publicación de Figma](https://designsystems.com/how-spotifys-design-system-goes-beyond-platforms/) [Empresa] (sin verificar). Una app de mensajería publicó interfaces «absolutely identical» en las dos plataformas, mientras una de fotografía siguió a cada una. [Smashing 2015](https://www.smashingmagazine.com/2015/09/approaches-for-multiplatform-ui-design-adaptation/) [Opinión] (sin verificar)

### Inferencias
- El diseño propio es aceptable si no pisa una conducta del sistema, si cada control dice su papel y su estado, y si se parece a las apps que el público ya usa.
- Para este público la referencia son las billeteras y la mensajería, que usan diseño propio en las dos plataformas.
- La barra inferior propia es segura. Atrás, teclado, permisos, selección de texto y bordes no se tocan.
- Fechas: atajos («Hoy», «Ayer») y, para lo demás, el selector del sistema.

### Vacíos
- No pude leer las pautas de Material 3 sobre selectores de fecha, interruptores ni hojas.
- No verifiqué en la guía de Apple el gesto de atrás desde cualquier punto de la pantalla.
- No hallé relatos de primera mano de billeteras sobre su diseño idéntico.

## 8. Leyes de la experiencia con respaldo

### Conclusión
Fitts, pico y final y el aislamiento tienen respaldo fuerte y sirven directo en la venta. Hick y Miller se citan mal: Hick casi no aplica a menús conocidos y el número real de Miller es 4. Lo estético ayuda en la primera impresión, no tapa una mala usabilidad. Tesler es una heurística.

### Hallazgos citados

| Ley | Enunciado y fuente original | Respaldo y límites | En la pantalla de venta |
|---|---|---|---|
| Fitts | El tiempo para alcanzar un objetivo depende de su distancia y su tamaño. [Fitts 1954](https://doi.org/10.1037/h0055392); [resumen](https://lawsofux.com/fittss-law/) | [ECA-lab] muy replicado. Con el dedo, los objetivos chicos fallan más de lo que predice. [FFitts, 2013](https://research.google/pubs/ffitts-law-modeling-finger-touch-with-fitts-law/) (sin verificar) | «Cobrar» ancho, abajo y cerca del total |
| Hick | Decidir tarda más con más opciones. [Hick 1952](https://doi.org/10.1080/17470215208416600); [resumen](https://lawsofux.com/hicks-law/) | [ECA-lab]. En interfaces rara vez se cumple el supuesto; pesa más la búsqueda visual. [Liu et al. 2020](https://archivesic.ccsd.cnrs.fr/INFRES/hal-02867301v1) (sin verificar) | Tres o cuatro medios de pago a la vista y el resto en «Otro medio» |
| Jakob | La gente pasa casi todo su tiempo en otras apps y espera que la suya funcione igual. [Nielsen 2000](https://www.nngroup.com/articles/end-of-web-design/); [resumen](https://lawsofux.com/jakobs-law/) | [Opinión], coherente con la «prototipicidad» de la sección 1 | Teclado de monto y comprobante como en las billeteras |
| Miller, revisada | Miller 1956: 7 más o menos 2. [Original](https://doi.org/10.1037/h0043158). Cowan 2001: el límite real es cerca de 4 bloques. [Original](https://doi.org/10.1017/S0140525X01003922) | [ECA-lab]. La misma divulgación pide no usar el 7 para limitar diseños. [Resumen](https://lawsofux.com/millers-law/) | Nada que recordar entre pantallas: total y cantidad siempre visibles |
| Estética y usabilidad | Lo bello se juzga más usable: 252 personas y 26 pantallas de cajero. [Kurosu y Kashimura 1995](https://doi.org/10.1145/223355.223680); [resumen](https://lawsofux.com/aesthetic-usability-effect/) | [ECA-lab]. Con 80 personas, tras usar el producto la estética no cambió la usabilidad percibida, y la mala usabilidad sí bajó la belleza percibida. [Tuch et al. 2012](https://research.google/pubs/is-beautiful-really-usable-toward-understanding-the-relation-between-usability-aesthetics-and-affect-in-hci/) (sin verificar) | El cuidado gana confianza al inicio; el cobro se prueba con tareas |
| Pico y final | Una experiencia se recuerda por su momento más intenso y por su final. [Kahneman et al. 1993](https://doi.org/10.1111/j.1467-9280.1993.tb00589.x); [resumen](https://lawsofux.com/peak-end-rule/) | [Meta]: r = 0,581 en 174 efectos; la duración casi no cuenta. [Alaybek et al. 2022](https://doi.org/10.1016/j.obhdp.2022.104149) (sin verificar) | El momento fuerte va en «Venta registrada» y en el cierre del día; el error se resuelve suave |
| Von Restorff | Entre cosas parecidas, se recuerda la distinta. [Von Restorff 1933](https://doi.org/10.1007/BF02409636); [resumen](https://lawsofux.com/von-restorff-effect/) | [ECA-lab] | Un solo elemento ámbar. El aviso se distingue por forma e ícono |
| Tesler | Toda tarea tiene una complejidad que no se elimina: la carga el sistema o la persona. Larry Tesler, años ochenta. [Resumen](https://lawsofux.com/teslers-law/) | [Opinión], sin experimento | La app calcula vuelto e impuesto y reintenta sola; la persona solo escribe lo recibido |

### Inferencias
- «Serena, con momentos especiales» coincide con pico y final y con Von Restorff: si todo se mueve, nada destaca.
- Hick no justifica esconder opciones conocidas. Justifica ordenar y destacar la más usada.

### Vacíos
- Abrí los resúmenes de lawsofux.com, no los artículos originales de Fitts, Hick, Nielsen, Miller, Cowan, Kurosu, Kahneman ni Von Restorff; sus enlaces son la referencia.

## 9. WCAG2Mobile: la guía del W3C para aplicar WCAG 2.2 a apps

### Conclusión
Sigue en borrador: nota de grupo del 6-may-2025 y borrador de editores del 3-dic-2026 con muchas secciones pendientes. No es norma. Traduce «página web» a pantalla de la app, mantiene los 24 px de objetivo y señala que el riesgo está en los componentes propios.

### Hallazgos citados
- Título: «Guidance on Applying WCAG 2.2 to Mobile Applications (WCAG2Mobile)». Estado: «Group Draft Note» del 6-may-2025, que el W3C no respalda aún. Deja fuera relojes, portátiles y hardware. [W3C](https://www.w3.org/TR/wcag2mobile-22/) [Guía]
- El borrador de editores (3-dic-2026) define «page» como «a distinct part of a mobile application that presents specific content or functionality»; los diálogos y menús son parte de su pantalla. [Borrador](https://w3c.github.io/matf/) [Guía]
- Siguen como «Work in progress»: 1.4.3 contraste, 1.4.4 agrandar texto, 1.4.10 reflujo, 1.4.11 contraste no textual, 2.1.1 teclado, 2.4.3 orden del foco y 2.4.7 foco visible. [Borrador](https://w3c.github.io/matf/) [Guía]
- 1.3.4: cada orientación que la app admite cumple todos los criterios. 2.4.2: cada pantalla lleva un título visible y propio, por ejemplo en la barra superior o como pestaña activa. [Borrador](https://w3c.github.io/matf/) [Guía]
- 2.5.1 y 2.5.7: pellizcar, deslizar con dos dedos, carruseles, deslizadores, «tirar para actualizar» y arrastrar necesitan una alternativa de un toque. [Borrador](https://w3c.github.io/matf/) [Guía]
- 2.5.8: conserva «at least 24 by 24 CSS pixels» y suma la excepción del control que define la plataforma. Anuncia medidas en unidades nativas, pero la equivalencia con dp y pt no aparece en lo que pude leer. [Borrador](https://w3c.github.io/matf/) [Guía]
- 4.1.2: los componentes estándar ya cumplen; el criterio es «primarily for software developers who develop or use custom user interface components». 4.1.3: los mensajes de estado se anuncian por los servicios de accesibilidad. [Borrador](https://w3c.github.io/matf/) [Guía]
- WCAG 2.2 es norma ISO/IEC 40500:2025 desde octubre de 2025. [W3C](https://www.w3.org/WAI/news/2025-10-21/wcag22-iso) [Guía] (sin verificar)

### Inferencias
- Un diseño propio en las dos plataformas es justo el caso que 4.1.2 vigila. La hipótesis «cada control dice su nombre y su estado» es exigencia.
- Mientras no haya equivalencia oficial, 24 px CSS se audita como 24 dp o 24 pt.
- Los gestos de la dirección «inmersiva» (deslizar para cobrar, arrastrar) necesitan siempre un botón equivalente.

### Vacíos
- La herramienta cortó partes del documento. No pude leer el glosario completo ni 2.5.8 hasta el final.
- La guía no cubre criterios AAA como 2.5.5.

## 10. Pruebas visuales rápidas

### Conclusión
Cada prueba mira una cosa: entrecerrar, la jerarquía; 5 segundos, el mensaje; grises, la dependencia del color; letra al máximo, lo que se corta; el sol, el contraste real. Miden primera impresión, no uso.

### Hallazgos citados

| Prueba | Cómo se hace | Qué detecta | Fuente |
|---|---|---|---|
| Entrecerrar los ojos | Mirar la pantalla con los ojos entrecerrados o desenfocada | Qué atrae primero y si coincide con lo prioritario | [NN/g 2023](https://www.nngroup.com/videos/squint-test/) [Opinión] |
| 5 segundos | Mostrar 5 segundos, tapar y preguntar qué recuerda y para qué sirve | Si la pantalla comunica su propósito. Sirve en pantallas de un solo fin, no en portadas. Cada prueba tomó 10 minutos. Mide impresión, no usabilidad | [Perfetti 2007](https://articles.centercentre.com/five_second_test/) [Opinión]; límites en [Smashing 2023](https://smashingmagazine.com/2023/12/five-second-testing-case-study) (sin verificar) |
| Escala de grises | Poner la pantalla en grises | Estados que dependen solo del color y jerarquía que no se sostiene por claridad | [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) [Guía]; método sin fuente formal |
| Letra al máximo | iOS: tamaños de accesibilidad más grandes. Android: letra al 200 % | Texto cortado, encimado o truncado | [Apple, Typography](https://developer.apple.com/design/human-interface-guidelines/typography) y [Android 14](https://developer.android.com/about/versions/14/features#non-linear-font-scaling) [Guía] |
| Al sol | Salir con el teléfono un día soleado | Colores que se apagan y pares que dejan de leerse | [Apple, Color](https://developer.apple.com/design/human-interface-guidelines/color) [Guía] |
| Objetivos | Pasar el escáner de accesibilidad de Android | Zonas de toque menores de 48 dp | [Android](https://support.google.com/accessibility/android/answer/7101858) [Guía] |
| Una mano | Usar la pantalla con un pulgar y la otra mano ocupada | Controles fuera de alcance o muy chicos en los bordes | [Hoober 2017](https://www.uxmatters.com/mt/archives/2017/07/design-for-fingers-touch-and-people-part-3.php) [Opinión] |

### Inferencias
- Para Coddvisor conviene hacerlas en el A07, que es el peor caso de brillo y de resolución.
- Ninguna reemplaza la prueba de tareas con personas del público.

### Vacíos
- No encontré una fuente formal para la prueba de grises como método de diseño.

## Reglas que salen de esta evidencia para Coddvisor

| N.º | Regla y medida | Fuente | Firmeza |
|---|---|---|---|
| 1 | Zona de toque de 48 o más en todo lo que se toca al vender. El piso absoluto es 28, no 24. 24 es tamaño visible de ícono | Apple (44 y 28), Android (48), WCAG 2.5.8 | Alta |
| 2 | Acción principal de 56 de alto como mínimo y 64 en vender, cobrar y cerrar el día; ancho completo | Parhi (9,2 a 9,6 mm), Hoober (12 mm abajo), Leitão y Silva (14 mm en mayores de 65) | Media |
| 3 | Filas tocables de 56 de alto; toda la fila es la zona de toque | Hoober (9 a 10 mm) | Media |
| 4 | 8 o más entre objetivos. Lo destructivo no va junto a la acción principal ni con su estilo; pide confirmación o permite deshacer | Android, Apple, Hoober | Alta en la guía, baja en la medida |
| 5 | Acción principal abajo y centrada, encima de la barra. Barra inferior de 3 a 5 destinos con etiqueta, siempre visible. Arriba se lee, no se opera | Le 2018, Hoober, NN/g 2016, Apple, Material | Media a alta |
| 6 | Cuerpo de 16 como piso. Precio, total y vuelto de 20 o más. 13 solo en rótulos accesorios; mejor 14 | Legge y Bigelow (0,2 grados), Apple (17), Material (16) | Media |
| 7 | Toda la letra sigue el ajuste del sistema. Cada pantalla se prueba al 200 % en Android y en AX3 a AX5 en iOS: nada cortado ni encimado; lo horizontal pasa a vertical | Apple, Android 14, WCAG 1.4.4 | Alta |
| 8 | AA es el piso de interior. Lo que se lee con luz de calle (total, monto, estado, texto del botón principal) usa el par de contraste máximo, letra de 20 o más y peso 500 | Chen 2017, mediciones del A16 y del A07, WCAG 1.4.3 | Media |
| 9 | Claro de fábrica siguiendo el ajuste del sistema; oscuro disponible y también en AA | Piepenbrock, NN/g, Apple | Alta en interior; abierta al sol |
| 10 | Un color, un significado. Ámbar solo para la acción principal. Estado con ícono, palabra y, en dinero, signo. Rojo solo para error o irreversible. Íconos y bordes con 3:1 | WCAG 1.4.1 y 1.4.11, Apple, Bazley 2021 | Alta; media en el rojo |
| 11 | El espacio dentro de un grupo es claramente menor que entre grupos. Primero espacio, después contenedor | Wagemans 2012 | Media |
| 12 | Un botón destacado por pantalla, dos como máximo; se distingue por estilo | Apple, Von Restorff | Alta |
| 13 | No se tocan: atrás del sistema, teclado según el dato, permisos en contexto, selección de texto, bordes y áreas seguras | Android 16, Apple, Flutter | Alta |
| 14 | Todo gesto tiene un botón equivalente. Todo control propio declara nombre, papel y estado | WCAG 2.5.1, 2.5.7 y 4.1.2; WCAG2Mobile | Alta |
| 15 | Tres o cuatro medios de pago a la vista; el resto, detrás de una opción | Hick con sus límites | Baja a media |
| 16 | El momento fuerte va al final de la venta y del cierre del día; el resto es sereno | Alaybek 2022 (r = 0,581) | Media a alta |
| 17 | Cada pantalla pasa seis pruebas en un A07: entrecerrar, 5 segundos, grises, letra al máximo, luz de calle y una mano | Sección 10 | Media |

### Lo que confirma, matiza o contradice de lo ya decidido
- Contraste AA: **confirma** como piso. **Matiza**: no cubre la calle; en un A07 a 10 000 lux un par de 4,5:1 baja a 2,7:1.
- Objetivos de 48, 44 y 24: **confirma** 48 y 44. **Matiza**: la acción principal pide 56 a 64. **Contradice** en parte el «nunca menos de 24» como zona de toque: el piso de Apple en iOS es 28.
- Texto de 16 y mínimo de 13: **confirma** 16 como piso. **Matiza** el 13: está en el tamaño crítico de lectura, o debajo, a la distancia normal.
- Geist en 400 y 500: **confirma** los dos pesos. La letra no tiene evidencia propia; falta comprobar sus cifras.
- Escala de espacios y tres radios: compatible con la rejilla de 4 y 8 de Android. Es convención.
- Un botón principal ámbar y nueve partes neutras: **confirma**. **Matiza**: el ámbar no puede significar también «atención» y debe llegar a 3:1.
- Estado con ícono y palabra: **confirma** (WCAG 1.4.1, Apple).
- Cifra principal la más grande y una cifra por tarjeta: **confirma** por jerarquía y por lectura con luz fuerte.
- Barra inferior siempre visible: **confirma** (Apple, Material, NN/g 2016, Spotify).
- Sin sombras en reposo: compatible con buscar poca complejidad. Sin evidencia directa.
- Claro de fábrica y oscuro disponible: **confirma**. **Matiza**: Apple pide seguir el ajuste del sistema y no poner un ajuste propio; al sol no hay prueba de que el claro gane.
- Tablas con primera columna fija: **confirma** en parte. NN/g pide fijar la columna de rótulos si hay desplazamiento horizontal, dar una pista visible y pocas columnas legibles sin acercar ([NN/g 2017](https://www.nngroup.com/articles/mobile-tables/) [Opinión]). **Matiza**: con letra al 200 % casi no cabe; hace falta una vista de lista.
- Probar con la letra más grande: **confirma**; ya no es hipótesis, lo exigen Apple, Android y WCAG, y más de una quinta parte la agranda.
- Cada control dice su nombre y su estado: **confirma**; con componentes propios es el punto de mayor riesgo.
