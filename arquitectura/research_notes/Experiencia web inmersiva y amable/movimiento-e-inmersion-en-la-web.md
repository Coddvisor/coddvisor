# Movimiento e inmersión en la web: absorber sin estorbar

> **Correcciones.** Una verificación independiente revisó esta nota. Donde no coincidan, vale [verificacion.md](verificacion.md), parte 2. Lo que más cambia: de la lista al aviso son 200 ms, no 300, y viaja solo el título.

*Consulta: 23 de diciembre de 2026. Tipos de evidencia: [ECA] ensayo aleatorio, [ECA-lab] experimento de laboratorio, [Meta] revisión, [Obs] observación o medición, [Guía] norma o guía oficial, [Empresa] cifra de la propia empresa, [Proveedor] de quien vende la herramienta, [Encuesta], [Opinión]. «(res.)»: solo se leyó el resumen. «(sin verificar)»: viene de un resultado de búsqueda o de una fuente secundaria. Todo va parafraseado.*

Esta nota es la hermana web de dos notas móviles: `movimiento-e-inmersion-principios.md` y `deleite-y-apps-que-ensenan-jugando.md`. Lo que ellas ya probaron se cita como «informe móvil, tema N» y no se repite.

Términos. **Inmersión**: estar metido en lo que se hace, sin notar la herramienta. **Transición de vista**: función del navegador que toma una foto de la pantalla vieja y otra de la nueva, y anima el paso. **Elemento compartido**: algo que está en las dos pantallas (el título de un aviso) y viaja de una a otra. **Curva**: el ritmo con que un movimiento arranca y frena. **Cuadro**: cada imagen que pinta la pantalla; a 60 Hz hay uno cada 16,7 ms. **Paralaje**: el fondo se mueve a otro ritmo que el frente. **Scroll secuestrado**: la página cambia la velocidad o la dirección del desplazamiento de la persona.

## 1. ¿Qué es la inmersión en una web de tareas, qué la produce y qué la rompe?

### Conclusión
Inmersión no es espectáculo: en los estudios de la web es atención enfocada, control y un reto a la medida, y aparece más cuando hay una meta que cuando se pasea. Lo que la rompe está mejor medido que lo que la produce: interrumpir a mitad de una tarea y mover el contenido.

### Hallazgos con su fuente

**Qué la produce**
- El modelo de flujo para la web dice que lo determinan tres cosas: habilidad y control altos, reto y activación altos, y atención enfocada. La interactividad y la sensación de presencia lo refuerzan. Se probó con una encuesta grande hecha en la propia web. El resumen no da el tamaño. [Encuesta] (res.) [Novak, Hoffman y Yung, 2000](https://ideas.repec.org/a/inm/ormksc/v19y2000i1p22-42.html)
- Contra lo que se creía, los mismos autores hallaron más señales de flujo en actividades con una meta que en las de paseo. Usaron relatos de personas que respondieron una gran encuesta de usuarios de la web. [Encuesta] (res., sin verificar) [Novak, Hoffman y Duhachek, 2003](https://myscp.onlinelibrary.wiley.com/doi/abs/10.1207/S15327663JCP13-1&2_01)
- La «absorción cognitiva» tiene cinco partes: perder la noción del tiempo, inmersión enfocada, disfrute, control y curiosidad. Se midió con usuarios de la web y se asoció con ver la herramienta más útil y más fácil. [Encuesta] (res.) [Agarwal y Karahanna, 2000](https://aisel.aisnet.org/misq/vol24/iss4/5)
- Dos réplicas la matizan. Con 251 estudiantes que aprendían un sistema de trabajo, la absorción no subió directamente la utilidad percibida: solo lo hizo a través de la facilidad. [Encuesta] (res.) [Shah y Soror, 2019](https://aisel.aisnet.org/trr/vol5/iss1/6). Con 326 estudiantes y redes sociales, el modelo se sostuvo en lo principal, con diferencias en la utilidad. [Encuesta] (res.) [réplica de 2019](https://aisel.aisnet.org/trr/vol5/iss1/4)

**Qué la rompe**

| Lo que rompe | Medida | Fuente |
|---|---|---|
| Interrumpir a mitad de la tarea, contra hacerlo entre una tarea y otra | De 3 a 27 % más tiempo, el doble de errores, de 31 a 106 % más molestia y el doble de aumento de ansiedad. 50 personas, en computadora. Aplazar el aviso unos segundos, hasta que termine el paso, quita buena parte del daño | [ECA-lab] [Bailey y Konstan, 2006](https://interruptions.net/literature/Bailey-CHB06_1.pdf) |
| Ventanas que tapan y contenido que se reacomoda | Entre 23 formatos de anuncio, en el celular fueron los dos más odiados: ventana encima y anuncio que reacomoda el texto. Molestia media: 5,45 de 7 en el celular y 5,09 en la computadora. 452 adultos de Estados Unidos | [Encuesta] [NN/g, 2017](https://www.nngroup.com/articles/most-hated-advertising-techniques/) |
| Saltos de diseño después de cargar | 41 personas compararon videos de 34 recorridos. Lo que más frustró fueron los saltos al desplazarse y al cambiar de pantalla dentro de la misma web. Eran colegas del equipo, no público | [Empresa] [equipo de Chrome](https://web.dev/articles/better-layout-shift-metric) |
| Cuánto salto se tolera | Con 0,15 o más, molesta siempre. Con 0,1 o menos se nota sin estorbar mucho. De ahí sale el tope de 0,1 (la medida se llama CLS) | [Guía] [web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds) |
| Perder el lugar al volver | 1 de cada 5 navegaciones en el celular, y 1 de cada 10 en la computadora, son «atrás» o «adelante» | [Obs] [web.dev, datos de Chrome](https://web.dev/articles/bfcache) |

### En contra
- **Una ventana que salta no siempre ahuyenta.** En un sitio de noticias, con 83 136 visitantes (dic-2000), ofrecer un boletín en la primera página bajó las páginas vistas de 3,45 a 3,06. En la segunda página las subió de 7,07 a 7,53, y en la cuarta no cambió nada. El control fue otro día de la semana, no un grupo al azar, y era un sitio de paseo. [Obs] [Moe, 2006](https://www.interruptions.net/literature/Moe-JIM06.pdf)
- **Flujo y absorción son conceptos resbaladizos.** Sus propios autores dicen que son difíciles de medir. [Opinión] (res.) [Hoffman y Novak, 2009](https://ideas.repec.org/a/eee/joinma/v23y2009i1p23-34.html). Casi todo son encuestas con estudiantes: muestran asociación, no causa.
- **Perder la noción del tiempo no es una meta buena aquí.** Sirve a un juego. A quien busca trabajo con datos contados le sirve terminar pronto (inferencia).

### Inferencias
- Para Talento, inmersiva se traduce en cuatro cosas que se pueden comprobar: nada tapa la tarea, nada salta, nada se pierde al volver y todo responde al instante.
- El camino con más respaldo va por la facilidad: absorbe lo que se entiende y se controla.
- Lo que no es la tarea (crear una alerta, instalar la app, calificar) espera a que la postulación termine. Nunca sale en la primera pantalla.

### Vacíos
- No hallé un estudio de flujo en bolsas de trabajo ni con personas de baja escolaridad.
- No hallé un experimento que mida cuánto desorienta una recarga con pantalla en blanco. El trabajo más cercano, sobre parpadeos entre páginas, rechazó la lectura automática.

## 2. ¿Sirven el 3D, el paralaje o el desplazamiento contado donde la gente busca trabajo?

### Conclusión
No. El paralaje puede dar un poco más de diversión, pero no mejora la usabilidad, y quien viene con una tarea es quien menos lo aguanta. El scroll secuestrado hace daño, más en el celular, y el 3D rindió peor que lo plano en la comparación más cercana que pude leer.

### Hallazgos con su fuente
- **Paralaje, ensayo con grupos.** 86 personas usaron un sitio con paralaje o el mismo sin él. No hubo diferencias en usabilidad, satisfacción, disfrute ni atractivo. Solo subió «divertido». [ECA-lab] (res.) [Frederick, Purdue, 2013](https://docs.lib.purdue.edu/cgttheses/27/)
- **Paralaje, pruebas de uso.** La mayoría ni lo comenta. Lo elogia si el investigador pregunta, aunque antes haya tropezado con él. El movimiento fuerte del texto puede marear. Se recomienda solo para ocio y en imágenes de fondo. No dice cuántas personas. [Obs] [NN/g, 2019](https://www.nngroup.com/articles/parallax-usability/)
- **Scroll secuestrado.** La mayoría se desorientó al menos un poco; varios creyeron que la página estaba rota y recargaron o se fueron. Quien tenía una meta fue quien menos paciencia tuvo. Lo peor fue mezclarlo con texto que hay que leer. En el celular empeora: el tramo se alarga y la red lenta lo traba. No dice cuántas personas. [Obs] [NN/g, 2023](https://www.nngroup.com/articles/scrolljacking-101/)
- **Texto que aparece al bajar.** La gente cree que la página terminó y no ve el contenido. Un fundido de cerca de 500 ms o más se pasa de largo antes de completarse. Se recomienda evitarlo en el celular. [Obs] [NN/g, 2023](https://www.nngroup.com/articles/scroll-fading-101/)
- **Se confunde con lentitud.** Las personas no distinguieron la demora de la animación de la demora del sistema. En sitios de tareas (salud, dinero, trabajo) lo sienten como tiempo perdido. [Obs] [NN/g](https://www.nngroup.com/articles/scroll-animations/)
- **3D.** Con 39 personas y una misma tienda en la web, la versión plana ganó en eficiencia, satisfacción y usabilidad. Era 3D con efecto de profundidad (estereoscópico), no el 3D común de pantalla. [ECA-lab] (res.) [Chistyakov y otros, 2018](https://www.scipedia.com/public/Chistyakov_et_al_2018a)

### En contra
- Con 295 personas, el paralaje subió la participación porque el sitio parecía más moderno y más vívido. [ECA-lab] (sin verificar: la ficha rechazó la lectura) [Wang y Sundar, 2018](https://pure.psu.edu/en/publications/how-does-parallax-scrolling-influence-user-experience-a-test-of-t/)
- Con 40 personas, en una tienda con paralaje encontraron un producto casi en la mitad del tiempo. [ECA-lab] (sin verificar) [Mahardika y otros, 2018](https://scite.ai/authors/wahyu-mahardika-an9Wj1)
- Otro estudio halló mejor el 3D para examinar un producto y decidir. Un puesto de trabajo no se examina girándolo (inferencia). (sin verificar: la ficha rechazó la lectura) [estudio de gráficos 3D en la web](https://www.bohrium.com/paper-details/understanding-usability-and-user-experience-of-web-based-3d-graphics-technology/811931933746397185-2624)
- En las pruebas de NN/g, el scroll secuestrado se toleró cuando revelaba información útil en uno o dos gestos. Es el caso de un reportaje, no de una lista de avisos.

### Inferencias
- El efecto a favor es de imagen de marca. Cabe, si acaso, en una página de presentación, nunca entre la persona y un aviso.
- Una web armoniosa se nota moderna por orden, letra y aire. No necesita profundidad simulada.

### Vacíos
- Nada medido en un Android de gama baja, ni en bolsas de trabajo.

## 3. ¿Qué duraciones y curvas convienen en la web? ¿Se sostienen los 200 ms y la curva única?

### Conclusión
Para lo chico y lo mediano, sí: la guía de Material daba justamente de 150 a 200 ms para la computadora. Para el cambio de pantalla, las guías y el navegador usan algo más, de 250 a 400 ms. La curva de la casa tiene un límite que no estaba escrito: a los 50 ms ya recorrió 77 % del camino, así que sirve para 4 a 24 px y en distancias grandes se ve como un salto.

### Hallazgos con su fuente

**Qué piden las guías**

| Fuente | Chico | Mediano | Grande | Nota |
|---|---|---|---|---|
| [Material 1](https://m1.material.io/motion/duration-easing.html) [Guía], sin mantenimiento | | **Computadora: 150 a 200 ms** | Teléfono: 300, hasta 375 | En la computadora se espera respuesta inmediata, y una animación corta esconde los cuadros perdidos |
| [Carbon, de IBM](https://carbondesignsystem.com/elements/motion/overview/) [Guía] | 70 y 110 ms | 150 y 240 | 400 | Escala con la distancia. Separa movimiento de trabajo y movimiento para momentos |
| [NN/g, 2020](https://www.nngroup.com/articles/animation-duration/) [Opinión] | Cerca de 100 | 200 a 300 | 400 solo en recorridos grandes | A 500 ya es un lastre (informe móvil, tema 4) |
| [Norma de transiciones de vista](https://www.w3.org/TR/css-view-transitions-1/) [Guía] | | | **250 ms de fábrica** | Lo que hace el navegador si nadie lo cambia |
| [Fluent 2, de Microsoft](https://fluent2.microsoft.design/motion) [Guía] | | | Sin cifra | Entre secciones principales, un fundido rápido: mover superficies grandes desorienta |

**Qué mide el laboratorio**
- Desplazar con animación un documento bajó hasta 54 % los errores al leer y hasta 3,1 % el tiempo, con 300 ms. En documentos de símbolos, hasta 24 % el tiempo, con 500 ms. Se probaron cuatro velocidades. [ECA-lab] (res., sin verificar) [Klein y Bederson, 2005](https://researchr.org/publication/KleinB05)
- En mapas de metro, acercar y alejar con animación hizo la tarea el doble de rápida y con menos errores. Las animaciones cortas rindieron igual que las largas. [ECA-lab] (res.) [Shanmugasundaram e Irani, 2008](https://hci.cs.umanitoba.ca/publications/details/the-effect-of-animated-transitions-in-zooming-interfaces)
- Mover las cosas de una en una, en cascada, no ayuda a seguirlas y a veces estorba. [ECA-lab] (res., sin verificar: el texto completo rechazó la lectura) [Chevalier, Dragicevic y Franconeri, 2014](https://hal.archives-ouvertes.fr/hal-01054408v1)
- El ritmo que mejor se sigue arranca y frena suave (informe móvil, nota de principios, pregunta 3).

**Qué hace la curva de la casa** (cálculo propio con `cubic-bezier(0.2, 0.8, 0.2, 1)`)

| Recorrido | Primer cuadro a 60 Hz, 200 ms | Primer cuadro a 90 Hz, 200 ms | ¿Se ve moverse? |
|---|---|---|---|
| 24 px (un menú que baja) | 8 px | 5 px | Sí |
| 480 px (un panel lateral) | 160 px | 108 px | Apenas: es un salto |
| 900 px (una tarjeta que cruza la pantalla) | 301 px | 202 px | No |

En la mitad del tiempo (100 ms) ya está al 95 %. Con la curva estándar de Material 1, `(0.4, 0, 0.2, 1)`, y 300 ms, el mayor salto por cuadro en 480 px baja a 72 px, y el primer cuadro mueve menos de 10.

**Respuesta al puntero** ([NN/g](https://www.nngroup.com/articles/timing-exposing-content/)) [Opinión]
- Señal visible al entrar el puntero: en 100 ms o menos.
- Abrir algo por pasar encima: esperar de 300 a 500 ms, para no dispararlo al cruzar.
- Cerrarlo al salir: más de 500 ms, para que dé tiempo a llegar en diagonal.
- Con un clic no se espera nada: el clic ya dice la intención.

**Propiedades.** En la demostración de web.dev, mover con `top` y `left` perdió 50 % de los cuadros; con `transform`, 1 %. [Guía] [web.dev](https://web.dev/articles/animations-guide)

### En contra
- Una tesis con un sitio web no halló que las transiciones cambiaran la experiencia. [ECA-lab] (res., sin tamaño de muestra) [Noponen, Jyväskylä, 2019](http://jyx.jyu.fi/jyx/Record/jyx_123456789_65031)
- Los estudios a favor de animar usan mapas, gráficos o documentos, no listas de avisos.
- Material 1 y NN/g no coinciden del todo: uno acorta en pantalla grande porque hay prisa; el otro alarga porque hay más distancia. Los dos se cumplen si en la computadora **se recorta la distancia** en vez de alargar el tiempo.

### Inferencias
- La regla que falta no es solo de tiempo: es de **distancia**. Un panel entra desde 4 a 24 px con fundido, no desde el borde de la pantalla. Así 200 ms alcanzan en una pantalla de 1 440 px.
- Lo que de verdad cruza la pantalla (el elemento compartido) necesita otra curva y hasta 300 ms.

### Vacíos
- No hallé ningún experimento que compare 200, 250 y 300 ms al abrir una ficha desde una lista en la web.
- La espera de 300 a 500 ms al pasar el puntero es consejo de expertos, sin medición publicada.

## 4. ¿Cómo pasa una lista a su detalle sin que la persona se pierda?

### Conclusión
La gente prefiere el paso en que la tarjeta se vuelve ficha, y lo gradual a lo brusco. En diciembre de 2026 ya se puede hacer sin librerías en las tres familias de navegadores. El riesgo está en los comportamientos de fábrica, que chocan con reglas de la casa.

### Hallazgos con su fuente
- **Preferencia.** El equipo de Material probó siete transiciones y ninguna, en una app de pedir comida. Una mayoría clara prefirió que la tarjeta se convierta en la ficha: sentían que no habían salido de la página. El corte seco y el fundido se vieron rápidos, pero incómodos. No publica cuántas personas. [Empresa] [contado por 9to5Google, 2022](https://9to5google.com/2022/01/20/google-material-transition/)
- **Orientación.** 40 personas (media de 36 años, de 26 a 66) vieron cambiar una web de golpe, con vista previa o de forma gradual. Dieron 4 o 5 de 5 a lo gradual el 77,5 %, y a lo inmediato el 37,5 %. Tras el cambio gradual, la tarea siguiente salió 2 s más rápida; tras el cambio de golpe, 5 s más lenta (p = 0,001). Era un rediseño entero de la pantalla, más grande que abrir un aviso. [ECA-lab] [Donati, Mori y Paternò, 2020](https://openportal.isti.cnr.it/data/2020/405863/2020_%20405863.preprint.pdf)

**Estado en los navegadores** [Guía] ([datos de compatibilidad de MDN, versión 8.1.14, 17-dic-2026](https://github.com/mdn/browser-compat-data))

| Función | Chrome Android | Samsung Internet | Safari de iPhone | Firefox |
|---|---|---|---|---|
| Transición dentro de la misma web | 111 | 22 | 18 | 144 (14-oct-2025) |
| Transición entre páginas distintas | 126 | 28 | 18.2 | 162 (8-dic-2026) |
| Transición de un solo trozo de la pantalla | 147 | 31 | No | No |
| Animación atada al desplazamiento, en CSS | 115 | 23 | 26 | 159 (27-oct-2026) |

- **Con las piezas de Talento.** React 19.3 volvió estable su componente de transición el 9-sep-2026, y el repositorio usa la 19.3.1. [Guía] [React](https://react.dev/blog/2026/09/09/react-19-3). El enrutador trae la opción `viewTransition`, apagada de fábrica; si el navegador no puede, la ignora. [Guía] [TanStack Router](https://tanstack.com/router/latest/docs/framework/react/api/router/NavigateOptionsType)

**Lo que hay que cuidar**

| Comportamiento de fábrica | Por qué importa | Fuente |
|---|---|---|
| Mientras se prepara el cambio, la página queda congelada y ningún toque llega a los botones | Los datos se piden antes de empezar, nunca durante | [Chrome](https://developer.chrome.com/docs/web-platform/view-transitions/same-document) y [la norma](https://www.w3.org/TR/css-view-transitions-1/) [Guía] |
| Si el elemento compartido cambia de tamaño, se animan su ancho y su alto, con cálculo de diseño en cada cuadro | **Choca con EX-17** («nunca el ancho ni el alto»). Se evita compartiendo solo algo que mide lo mismo en las dos pantallas | [Chrome](https://developer.chrome.com/docs/web-platform/view-transitions/same-document) [Guía] |
| El componente de React espera hasta 500 ms por letras e imágenes | En red lenta, medio segundo quieto tras el toque. Rompe la meta de EX-20 | [React](https://react.dev/reference/react/ViewTransition) [Guía] |
| React no anima el botón «atrás» clásico del navegador | Es bueno: volver es inmediato y conserva el lugar | [React](https://react.dev/reference/react/ViewTransition) [Guía] |
| React no apaga nada con «reducir movimiento» | Hay que escribirlo a mano | [React](https://react.dev/reference/react/ViewTransition) [Guía] |

- **Costo medido.** En 5 sitios y más de 500 000 páginas vistas, la transición **entre páginas distintas** sumó unos 70 ms al pintado principal en el celular y unos 5 ms en una computadora rápida. Cuanto más lento el procesador, más costó. No mide la transición dentro de una misma web, que es la de Talento. [Proveedor] [corewebvitals.io](https://www.corewebvitals.io/pagespeed/view-transition-web-performance)

### En contra
- Es una mejora que gusta, no una que apure la tarea. En una lista que se abre cincuenta veces, NN/g advierte que lo que encanta la primera vez cansa después (informe móvil, tema 10).
- En la computadora, con lista y ficha lado a lado, no hay nada que transportar: la ficha cambia en su sitio (inferencia).

### Inferencias
- Lo que viaja debe ser **uno**: el título del aviso o el cuadro con la inicial del negocio, del mismo tamaño en los dos lados. Lo demás, fundido.
- Si a los 100 ms del toque no hay datos, no se espera: se cambia de pantalla con lo que la lista ya sabe (puesto, sueldo, negocio, distrito) y el resto llega a su lugar reservado.

### Vacíos
- No hallé una medición pública de esta transición en un Galaxy A16 o A07. Hay que hacerla.
- No comprobé qué anima el enrutador al volver atrás. Lo que dice React vale para su propio componente.

## 5. ¿Cuándo ayudan las animaciones atadas al desplazamiento y cuánto cuestan?

### Conclusión
Ayudan poco y solo para orientar: una barra que se fija o una marca de avance en una lectura larga. En una lista de avisos estorban, y que hoy sean baratas en CSS no las vuelve útiles: la prohibición se sostiene.

### Hallazgos con su fuente
- **Costo.** Hechas con JavaScript, se traban cuando la página está ocupada. Hechas en CSS, siguen fluidas porque el navegador las corre aparte. El artículo lo muestra sin publicar cifras. [Guía] [Chrome](https://developer.chrome.com/blog/scroll-animation-performance-case-study)
- **Alcance.** Desde el 27 de octubre de 2026 las tres familias de navegadores las traen (tabla de la sección 4).
- **Daño.** Ver la sección 2: contenido que parece no existir, demora que parece lentitud y mareo.
- **Norma.** El paralaje y lo que se mueve de adorno al desplazar cuentan como movimiento que la persona debe poder apagar. [Guía, nivel AAA] [WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

### En contra
- NN/g admite el fundido si ocurre una sola vez, con texto corto y entre 100 y 400 ms. Lo ve menos dañino en sitios de ocio. [Obs] [NN/g, 2023](https://www.nngroup.com/articles/scroll-fading-101/)

### Inferencias
- Lo que sí conviene: que los filtros y «Postular» se queden a la vista. Fijarse no es animarse.
- Desplazar por la persona (llevarla al primer campo con error) solo se anima si el salto es corto. Si es de más de una pantalla, mejor llegar de una vez y mover el foco.

### Vacíos
- Sin medición publicada de batería ni de cuadros perdidos en gama baja.

## 6. ¿Qué microinteracciones tienen evidencia, cuántas son demasiadas y cómo se aplica el pico y el final?

### Conclusión
Lo probado es la respuesta inmediata; no hay un número publicado de cuántas animaciones son demasiadas. La regla del pico y el final se sostiene en episodios cortos y simples, y falla en los variados. En una búsqueda de trabajo, lo que sí está medido es la respuesta del negocio: llegar pronto cambia lo que la persona siente y si volvería.

### Hallazgos con su fuente

**Respuesta y filtros**
- Hasta unos 100 ms, la persona siente que ella causó el cambio. Entre 100 y 200 ms duda, y desde 200 ms se pierde. Con 85 ms o menos, 75 % sintió la respuesta simultánea al toque. [Guía, con sus estudios] [web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds)
- Filtros: aplicar cada uno al tocarlo solo si el resultado llega en menos de 1 s. Si no, y sobre todo en el celular, elegir varios y tocar un botón. Mientras llega, atenuar la lista; no hacer parpadear cada fila. No saltar al inicio mientras la persona sigue eligiendo. [Opinión] [NN/g](https://www.nngroup.com/articles/applying-filters/)
- Si no se ve cuántos resultados trae cada opción, la persona no sabe qué efecto tendrá. [Obs] (sin verificar: solo el resumen de la pauta) [Baymard](https://baymard.com/guidelines/467-indicating-the-number-of-matches-for-filtering-options)

**Pico y final** (la base está en la nota móvil de deleite, sección 5)
- **A favor, en la web.** Una tesis halló efectos fuertes de pico, final y de lo último en la evaluación de un sitio. Se debilitaron con el tiempo. [ECA-lab] (res.) [Noponen, 2019](http://jyx.jyu.fi/jyx/Record/jyx_123456789_65031)
- **En contra.** 40 estudiantes vieron una película de 14 minutos en realidad virtual. Al terminar, el pico predijo el agrado y el final no pesó. Una semana después, el promedio de toda la experiencia predijo mejor el agrado (46 % de la variación) que el pico y el final (29 %). En la intensidad casi empataron (44 % los dos). Los autores concluyen que la regla no vale para experiencias variadas. [ECA-lab] [Strijbosch y otros, 2019](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.01705/full)

**Recibir respuesta**
- Dos estudios con personas que postularon a un puesto real en Italia (264 y 259). Un rechazo a los 7 días, contra uno a los 14, subió la justicia percibida (3,58 contra 2,80 sobre 5, en el primero) y las ganas de volver a postular (3,56 contra 2,67). El segundo repitió la dirección, con efectos algo menores. Contestó 52 % y 60 % de los invitados. [Obs, casi experimento] [Barattucci y otros, 2025](https://doi.org/10.1017/jmo.2025.11)
- Rechazar tarde en el proceso duele más que en la primera revisión (mismo estudio).

### En contra
- No hallé un ensayo que compare una web con microanimaciones y sin ellas. Los artículos que prometen subidas no citan estudio.

### Inferencias

| Momento | Qué se ve | Medida |
|---|---|---|
| Guardar un aviso | El ícono se llena y la palabra cambia a «Guardado», antes de que conteste el servidor. Se deshace con otro toque | Señal en 100 ms o menos; cambio en 90 a 150 ms |
| Filtrar en la computadora | La cuenta y la lista cambian solas; la lista vieja se atenúa hasta que llega la nueva | Menos de 1 s en el 75 % de los casos; sin parpadeo por fila |
| Filtrar en el celular | Panel con un botón fijo: «Ver 48 avisos». La cuenta cambia de golpe, sin rodar | Cuenta nueva en menos de 1 s |
| Postular | El botón dice «Enviando» y, solo cuando el servidor confirma, «Postulación enviada». Queda en su sitio, con la fecha tope de respuesta y el paso siguiente | «Enviando» en 100 ms o menos; la confirmación no se cierra sola |
| Recibir respuesta | Primero la palabra (sí, no, en revisión), después el detalle y qué hacer ahora. Un «no» sale sin animación y con avisos parecidos | Sin movimiento propio; un visto de hasta 200 ms en el «sí» |

- **Guardar puede adelantarse; postular no.** Guardar se deshace y no compromete. Decir «enviada» cuando no lo está rompe la promesa central.
- **Demasiadas, dicho de forma comprobable:** más de una cosa que se mueve a la vez por cada toque, o cualquier movimiento sin toque.
- Talento ya cuenta 10 días sin respuesta para liberar el cupo de la persona (RF-TAL-15). El estudio no probó 10: solo dice que 7 se vive mejor que 14.
- Quitar el pico malo (el silencio, el formulario que falla) rinde más que sumar uno bueno.

### Vacíos
- No hallé un experimento que compare recibir respuesta con no recibirla.
- Los dos estudios italianos son de un puesto de jefe de compras y de puestos administrativos; no de oficios.

## 7. ¿Qué piden las normas sobre movimiento, mareo y destellos, y cuánta gente lo reduce?

### Conclusión
Las normas son claras y casi todo se puede revisar con una máquina. No hallé ningún dato público de cuántas personas activan «reducir movimiento»: el porcentaje que circula no trae fuente.

### Hallazgos con su fuente

| Norma | Nivel | Qué pide |
|---|---|---|
| [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) [Guía] | A | Lo que se mueve solo, dura más de 5 s y convive con otro contenido lleva pausa |
| [WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) [Guía] | A | No más de tres destellos por segundo. El área de riesgo es 25 % de un campo de 341 por 256 px |
| [WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) [Guía] | AAA | El movimiento que dispara la persona se puede apagar, salvo que sea esencial. Color y opacidad no cuentan. **Una corrección oficial ya no excluye el desenfoque** |

- Cerca de la mitad de las páginas del mundo ya consulta el ajuste: 50,55 % en el celular y 49,99 % en la computadora. Eso cuenta páginas, no personas. [Obs] [Web Almanac 2025](https://almanac.httparchive.org/en/2025/accessibility)
- **Sin fuente:** «entre 5 y 30 % de las personas lo activa». Lo dice [una página](https://skill-wiki.github.io/atom/frontend-design/fact-reduced-motion-priority) que no cita ningún dato. No se usa.
- La guía de Chrome recomienda una alternativa suave, porque reducir no es quitar. [Guía] [Chrome](https://developer.chrome.com/docs/web-platform/view-transitions/same-document). Coincide con lo que Apple pide (informe móvil, tema 4).

### En contra
- 2.3.3 es nivel AAA, el más exigente, y EX-18 pide AA. Cumplirlo sería una decisión propia, no una obligación de esa regla.

### Inferencias
- Conviene cumplir 2.3.3 siempre, porque aquí es barato: hay poco movimiento.
- Un conteo del ajuste, en suma y sin identificar a nadie, daría en un mes un dato que hoy no publica nadie.

### Vacíos
- Cuántos equipos en el Perú lo traen encendido, sea por elección o por el ahorro de batería.

## 8. ¿Qué funciona mientras se espera, además de lo que ya dice el informe móvil?

### Conclusión
Hay un dato nuevo y fuerte: la velocidad del giro importa. Una rueda que da una vuelta cada 2 a 2,5 s acorta la espera sentida frente a una rápida, una lenta o nada. La silueta sigue sin una prueba limpia, y la interfaz que se adelanta al servidor sigue sin ningún ensayo.

### Hallazgos con su fuente
- **Velocidad del giro.** Vuelta de 2 000 a 2 500 ms (moderada), contra 400 a 500 (rápida), 10 000 (lenta) y quieta. Con más de 1 400 participantes, la moderada dio la menor espera sentida, en varios aparatos y tiempos de 7 a 30 s. [ECA-lab] [Stanford, 2025](https://gsb.stanford.edu/insights/wait-it-faster-isnt-always-better-when-online-content-loading), [resumen del artículo, Ding y Kyung](https://www.gsb.stanford.edu/faculty-research/publications/optimizing-animation-speed-convex-effects-perceived-waiting-time)
- **Y cambia lo que la gente hace.** Con 30 s de espera, terminaron un estudio más de dos tercios con la moderada, cerca de la mitad con la rápida y menos de un tercio con la imagen quieta. [ECA] [Stanford, 2025](https://gsb.stanford.edu/insights/wait-it-faster-isnt-always-better-when-online-content-loading)
- **Silueta.** Con 134 personas y siete combinaciones, la mejor fue silueta más animación en bucle. No separa cuánto aporta cada una. [ECA-lab] (res.) [Khuc, Drexel, 2024](https://researchdiscovery.drexel.edu/esploro/outputs/graduate/991021889414404721)
- **Formas redondas.** Con 20 jóvenes, un indicador redondo se sintió más corto que uno cuadrado: 5,65 contra 7,05, para 7 s reales. Muestra chica. [ECA-lab] [Luo y otros, 2026](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2026.1977311/full)
- **Barra.** Unas franjas que corren hacia atrás bajaron 11 % la espera sentida. [ECA-lab] (sin verificar) [Harrison y otros, 2010](https://www.figlab.com/research/2010/faster-progress-bars)
- **Mostrar el trabajo.** Ver qué hace el sitio puede gustar más que un resultado instantáneo. [ECA-lab] (res., sin verificar) [Buell y Norton, 2011](https://ideas.repec.org/a/inm/ormnsc/v57y2011i9p1564-1579.html)

### En contra
- La silueta perdió ante la rueda en la prueba con 136 personas ya citada en la nota móvil de principios (pregunta 4).
- Las esperas de Stanford son de 7 a 30 s. No prueban nada para 1 o 2 s, que es lo normal en Talento si se cumple EX-20.
- Fingir trabajo para que la espera guste sería un engaño. No se propone.

### Inferencias
- Antes de 1 s no se muestra nada. Después, silueta quieta si es la pantalla entera y rueda lenta si es una parte.
- La silueta mide lo mismo que lo que reemplaza. Si no, trae un salto de diseño y rompe más de lo que arregla.

### Vacíos
- Ningún experimento controlado sobre la interfaz que se adelanta al servidor. Los textos de práctica suponen que de 97 a 99 % de los pedidos salen bien (sin verificar: [Smashing Magazine, 2016](https://www.smashingmagazine.com/2016/11/true-lies-of-optimistic-user-interfaces/)) [Opinión].

## Reglas que salen de aquí

| N.º | Regla | Medida exacta | Por qué, con su fuente | Firmeza |
|---|---|---|---|---|
| 1 | Nada interrumpe la tarea | 0 ventanas que saltan entre abrir un aviso y ver «Postulación enviada»; 0 en la primera pantalla. Toda invitación sale después | [Bailey y Konstan](https://interruptions.net/literature/Bailey-CHB06_1.pdf); [Moe](https://www.interruptions.net/literature/Moe-JIM06.pdf) | Alta |
| 2 | Nada salta | CLS de 0,1 o menos en el 75 % de las visitas; meta propia, 0,05. Medido también al filtrar y al cambiar de pantalla | [web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds) | Alta la dirección; media la cifra |
| 3 | Volver devuelve el lugar | Mismo desplazamiento (margen propuesto de 8 px), mismos filtros, sin animación y sin esperar a la red | 1 de cada 5 navegaciones en el celular es ir atrás o adelante, [web.dev](https://web.dev/articles/bfcache) | Alta |
| 4 | El toque se acusa ya | Cambio visible en 100 ms o menos | [web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds) | Alta |
| 5 | Lo chico y lo mediano siguen con el tope de hoy | 90 a 200 ms, con la curva de la casa | [Material 1](https://m1.material.io/motion/duration-easing.html), 150 a 200 en la computadora; [Carbon](https://carbondesignsystem.com/elements/motion/overview/) | Alta |
| 6 | La curva de la casa solo mueve distancias cortas | Hasta 24 px. Un panel entra 4 a 24 px con fundido, nunca desde el borde | Cálculo propio: un tercio del camino en el primer cuadro | Media |
| 7 | El cambio de pantalla puede llevar un elemento compartido | Uno solo, del mismo tamaño en las dos pantallas; hasta 300 ms, curva `(0.4, 0, 0.2, 1)`; el resto, fundido de 150 a 200 ms | [Material](https://9to5google.com/2022/01/20/google-material-transition/); [Donati y otros](https://openportal.isti.cnr.it/data/2020/405863/2020_%20405863.preprint.pdf); [Chrome](https://developer.chrome.com/docs/web-platform/view-transitions/same-document) | Media |
| 8 | La transición nunca espera a la red | Si a los 100 ms no hay datos, se cambia con lo que la lista ya sabe. No se usa la espera de 500 ms del componente de React | [React](https://react.dev/reference/react/ViewTransition) | Alta |
| 9 | Nada aparece ni se mueve al desplazar | 0 paralaje, 0 fundidos al bajar, 0 scroll secuestrado, 0 carruseles que giran solos | [NN/g](https://www.nngroup.com/articles/scrolljacking-101/); [Purdue](https://docs.lib.purdue.edu/cgttheses/27/) | Alta |
| 10 | Una lista entra entera | Sin cascada: 0 ms de diferencia entre filas | [Chevalier y otros](https://hal.archives-ouvertes.fr/hal-01054408v1) | Media |
| 11 | Un toque, un movimiento | Como mucho 1 cosa que se mueve por acción; 0 sin acción (salvo las excepciones de EX-17) | Inferencia, con [NN/g](https://www.nngroup.com/articles/scroll-animations/) | Media |
| 12 | Lo que se abre al pasar el puntero espera; lo del clic, no | Señal en 100 ms; abrir a los 300 a 500; cerrar pasados 500 | [NN/g](https://www.nngroup.com/articles/timing-exposing-content/) | Media |
| 13 | Los filtros dicen cuántos quedan | Computadora: al instante si llega en menos de 1 s. Celular: botón fijo con la cuenta | [NN/g](https://www.nngroup.com/articles/applying-filters/) | Media |
| 14 | «Enviada» solo si está enviada | Guardar se adelanta al servidor; postular no. La confirmación se queda hasta que la persona sale | Inferencia; sin ensayos | Media |
| 15 | La respuesta tiene fecha | Fecha tope a la vista desde que se postula. Los 10 días de RF-TAL-15 son hoy del cupo de la persona, no una promesa a la vista; la evidencia compara 7 con 14, así que conviene probar 7 | [Barattucci y otros](https://doi.org/10.1017/jmo.2025.11) | Media |
| 16 | La rueda gira despacio | Una vuelta cada 2 000 a 2 500 ms, y solo pasado 1 s | [Stanford](https://gsb.stanford.edu/insights/wait-it-faster-isnt-always-better-when-online-content-loading) | Media: medido con esperas de 7 a 30 s |
| 17 | «Reducir movimiento» es fundido | 0 desplazamientos y 0 desenfoques animados; fundido de 100 a 200 ms. Se escribe a mano | [WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html); [React](https://react.dev/reference/react/ViewTransition) | Alta |

## Qué confirma, matiza o contradice de las reglas EX

| Regla de hoy | Veredicto | Qué se propone |
|---|---|---|
| EX-17, tope de 200 ms | **Confirma** en la web para puntero, presión, casilla, menú y panel. **Contradice** solo en el cambio de pantalla | Una excepción con nombre: el elemento compartido, hasta 300 ms. Más angosta que la escala que propone el informe móvil |
| EX-17, una sola curva | **Matiza** | Ponerle alcance: hasta 24 px de recorrido. Una segunda curva, de ida y vuelta, solo para el elemento compartido |
| EX-17, «nunca el ancho, el alto ni los márgenes» | **Confirma**, con una alerta | La transición del navegador anima ancho y alto de fábrica si el elemento cambia de tamaño. Se comparte solo lo que mide igual |
| EX-17, solo se mueve lo que responde a la persona | **Confirma** | Ninguno |
| Skill de diseño, nada se mueve al desplazar | **Confirma** con fuerza | Ninguno. Que ahora sea barato en CSS no cambia el motivo |
| EX-17, con «reducir movimiento» nada se desplaza | **Confirma; matiza** | Fundido en vez de corte. Sumar el desenfoque a lo que se apaga |
| EX-20, respuesta en 200 ms | **Matiza** | Partir: señal en 100, resultado en 200. Igual que el informe móvil |
| EX-20, más de 1 s muestra avance | **Confirma; añade** | La velocidad del giro: 2 a 2,5 s por vuelta |
| EX-11, deshacer en vez de preguntar | **Confirma** | Es la condición para que «Guardar» se adelante al servidor |
| EX-10, una acción principal | **Confirma** | Ninguna invitación compite con «Postular» |
| EX-12, nunca se pierde lo escrito | **Confirma; añade** | Tampoco se pierde el lugar en la lista ni los filtros |

## Cómo supera a las bolsas grandes

Estas ventajas salen de la evidencia de arriba. No describen a ninguna bolsa en particular; lo observado en ellas va en la línea de competencia.

1. **Ninguna ventana encima.** Los dos formatos más odiados en el celular son la ventana que tapa y el anuncio que reacomoda el texto. Talento puede prometer cero de los dos.
2. **Volver es gratis.** Quien compara avisos entra y sale muchas veces. Lista, filtros y lugar intactos, sin red.
3. **Se siente una sola pieza.** El título del aviso viaja de la lista a la ficha. Es lo que la gente prefirió y cuesta pocas líneas, sin librerías.
4. **El final existe.** Una fecha tope y una respuesta cierta, buena o mala. Contestar en una semana y no en dos cambió la justicia percibida más que cualquier animación de esta nota (inferencia: son medidas distintas).
5. **Calma medible.** Cero movimiento sin permiso. Es una cifra que una prueba automática puede vigilar en cada cambio.

## Las diez cifras de más peso, para verificar

| N.º | Cifra | Fuente | Población |
|---|---|---|---|
| 1 | Interrumpir a mitad de tarea: 3 a 27 % más tiempo, doble de errores, 31 a 106 % más molestia | [Bailey y Konstan, 2006](https://interruptions.net/literature/Bailey-CHB06_1.pdf) | 50 personas, laboratorio, computadora |
| 2 | Molestia de los anuncios: 5,45 de 7 en el celular; ventana encima y reacomodo, los peores | [NN/g, 2017](https://www.nngroup.com/articles/most-hated-advertising-techniques/) | 452 adultos, Estados Unidos |
| 3 | Computadora: 150 a 200 ms | [Material 1](https://m1.material.io/motion/duration-easing.html) | Guía, sin mantenimiento |
| 4 | La curva de la casa recorre 33 % en el primer cuadro y 77 % a los 50 ms | Cálculo propio, a 60 Hz y 200 ms | No aplica |
| 5 | Cambio gradual: 77,5 % de notas altas, contra 37,5 % del inmediato; tarea siguiente 2 s más rápida, contra 5 s más lenta | [Donati, Mori y Paternò, 2020](https://openportal.isti.cnr.it/data/2020/405863/2020_%20405863.preprint.pdf) | 40 personas de 26 a 66 años |
| 6 | Paralaje: solo sube «divertido»; nada más cambia | [Frederick, 2013](https://docs.lib.purdue.edu/cgttheses/27/) | 86 personas |
| 7 | Transiciones entre páginas en los tres motores desde el 8-dic-2026 (Firefox 162) | [Datos de MDN](https://github.com/mdn/browser-compat-data) | Versión 8.1.14 |
| 8 | Transición entre páginas: unos 70 ms más de pintado principal en el celular | [corewebvitals.io](https://www.corewebvitals.io/pagespeed/view-transition-web-performance) | 5 sitios, más de 500 000 páginas; de un proveedor |
| 9 | Rueda de 2 000 a 2 500 ms por vuelta: más de dos tercios terminan, contra menos de un tercio con la imagen quieta | [Stanford, 2025](https://gsb.stanford.edu/insights/wait-it-faster-isnt-always-better-when-online-content-loading) | Espera de 30 s; muestra de ese estudio, no publicada en la nota |
| 10 | Rechazo a los 7 días contra 14: justicia 3,58 contra 2,80; volver a postular 3,56 contra 2,67 | [Barattucci y otros, 2025](https://doi.org/10.1017/jmo.2025.11) | 264 postulantes reales, Italia |
