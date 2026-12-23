# Movimiento e inmersión: principios, números y riesgos para una app de trabajo serena

> **Correcciones.** Las correcciones a esta nota están en [verificacion.md](verificacion.md), que volvió a abrir las fuentes. La nota queda como registro de lo que encontró su línea de investigación y no se reescribió. El 22-dic-2026 solo se agregó este aviso.

Consulta: 22 de diciembre de 2026. Todo va parafraseado en español; hay una sola cita textual.

Etiquetas: [ECA-lab] experimento de laboratorio. [Obs] observacional. [Guía] guía, norma o código de una plataforma. [Empresa] cifra de la propia empresa. [Proveedor] documentación o código de una biblioteca. [Opinión] opinión experta, revisión narrativa o prensa. «(sin verificar)»: viene de un resumen; no pude abrir el original.

Términos. Resorte: animación que imita un muelle; no tiene duración fija, tiene rigidez y amortiguación. Amortiguación crítica: llega lo más rápido posible sin pasarse. Rebote: resorte que se pasa y vuelve. Curva: ritmo con que una animación arranca y frena. Ficha (token): valor con nombre. Fotograma: cada imagen que pinta la pantalla.

## 1. ¿Qué principios enumera Apple para interfaces fluidas y cuáles valen para una app de trabajo?

### Conclusión
Apple define la fluidez como comportamiento, no como adorno: responder al instante, dejar interrumpir, mantener el lugar de las cosas y seguir al dedo. Para una app de trabajo valen esos cuatro y el resorte sin rebote. Estirar, rebotar y dar «carácter» es cosa del sistema operativo o de juguete.

### Hallazgos citados
Fuente de la tabla: [Apple, WWDC 2018, «Designing Fluid Interfaces»](https://developer.apple.com/videos/play/wwdc2018/803/) [Guía]. La última columna es inferencia mía.

| Principio | Qué pide | ¿Vale en una app de trabajo? |
|---|---|---|
| Respuesta al instante | El botón se resalta al bajar el dedo y la acción se confirma al levantarlo, así se puede cancelar arrastrando fuera. Evitar temporizadores: aceptar doble toque retrasa cerca de 0,5 s cada toque simple | Sí, es el núcleo |
| Redirección e interrupción | Un gesto se puede cambiar a mitad de camino. Pensar y mover a la vez es más rápido que decidir antes | Sí: ninguna animación bloquea el toque siguiente |
| Coherencia espacial | Lo que sale vuelve por el mismo camino | Sí |
| Seguir al dedo uno a uno | Al arrastrar, el contenido va pegado al dedo. El deslizamiento se reconoce tras unos 10 puntos | Solo donde hay arrastre: hoja inferior, atrás, tirar para actualizar |
| Conservar la velocidad y proyectar | Al soltar, la animación sigue con la velocidad del dedo y elige destino según a dónde llegaría | Sí, en la hoja inferior |
| Resortes | Partir de amortiguación 100 % (sin pasarse). Algo de rebote solo si el gesto traía impulso: abrir con un toque, 100 %; cerrar deslizando, 80 % | Sí, sin rebote |
| Banda elástica en los bordes, insinuar, amplificar un toque ligero, estirar formas, «carácter» | Dan vida al sistema y a su pantalla de inicio | No: lo da el sistema o es adorno |
| Enseñar gestos | Explicar con texto solo un gesto que se usa todo el tiempo | Sí, con mesura |

- La guía de Apple (revisada el 9-sep-2025) pide movimiento con propósito, que nunca sea la única forma de comunicar algo, respuesta breve y precisa, no añadir movimiento propio a lo frecuente y no obligar a esperar el final de una animación. [HIG, Motion](https://developer.apple.com/design/human-interface-guidelines/motion) [Guía]
- En iOS 18, un avance de pantalla interrumpido se convierte en retroceso: una transición puede empezar en cualquier momento. [Apple, WWDC 2024](https://developer.apple.com/videos/play/wwdc2024/10145/) [Guía]
- Ver y sentir: la vibración complementa, con intensidad y nitidez iguales a las de la animación (Apple). Fuera de sincronía, la persona puede creer que el motor está roto (Android). [HIG, Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics), [Android, principios hápticos](https://developer.android.com/develop/ui/views/haptics/haptics-principles) [Guía]

### Inferencias
- Para Coddvisor, «inmersiva» significa que no hay esperas ni saltos, no que haya más movimiento.
- Los principios de arrastre tocan tres piezas: hoja inferior, atrás y tirar para actualizar. Lo demás se resuelve con el acuse inmediato del toque.

### Vacíos
- La charla no da milisegundos de latencia ni reglas de sincronía con la vibración. Apple no publica pruebas con usuarios de estos principios.

## 2. ¿Qué duraciones y curvas recomiendan Material 3 y Apple, qué cambió con Material 3 Expressive y qué midió su investigación?

### Conclusión
Material 3 escala la duración con el tamaño del cambio: 50 a 200 ms lo chico, 250 a 400 lo mediano, 450 a 600 lo que cruza la pantalla, y salir dura menos que entrar. Desde mayo de 2025 cambia curvas por resortes en dos esquemas; el «standard», casi sin rebote, es el que indica para productos utilitarios. La investigación de Expressive midió el paquete visual entero, no el rebote.

### Hallazgos citados
Sistema de curvas y duraciones. Sigue en uso para transiciones entre pantallas, pero ya no se mantiene.

| Dato | Valor | Fuente |
|---|---|---|
| Fichas de duración | Corta 50, 100, 150, 200 ms. Media 250 a 400. Larga 450 a 600. Extra larga 700 a 1 000 | [Material para Android](https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md) [Guía] |
| Pares sugeridos | Entrar: 400 ms (enfática) o 250 (estándar). Salir: 200. Empieza y termina en pantalla: 500 o 300 | [M3, curvas y duración](https://m3.material.io/styles/motion/easing-and-duration/applying-easing-and-duration) [Guía] |
| Curvas | Estándar `(0.2, 0, 0, 1)`. De entrada `(0, 0, 0, 1)` y `(0.05, 0.7, 0.1, 1)`. De salida `(0.3, 0, 1, 1)` y `(0.3, 0, 0.8, 0.15)` | Material para Android [Guía] |
| Regla de tamaño | Área chica, 200 ms. Área grande, 500 ms. Escalar con el área da una sensación constante de velocidad. Ni tan corta que sobresalte ni tan larga que se sienta espera | M3, curvas y duración [Guía] |
| Juego estándar | Para transiciones utilitarias que deben ser rápidas, y como respaldo en iOS y web | M3, curvas y duración [Guía] |
| Fundido de componentes | Entra en 150 ms, sale en 75 | Material para Android [Guía] |
| Material original (sin mantenimiento) | Teléfono 300 ms; pantalla completa 375; entrar 225; salir 195; más de 400 puede sentirse lento | [Material 1](https://m1.material.io/motion/duration-easing.html) [Guía] |

Resortes de Material 3 Expressive, con amortiguación y rigidez. Fuentes: fichas de Compose [standard](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt) y [expressive](https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt), y [M3, especificaciones](https://m3.material.io/styles/motion/overview/specs) [Guía].

| Ficha | Esquema standard | Esquema expressive | Equivalente en web |
|---|---|---|---|
| Espacial rápido (botones, interruptores) | 0,9 y 1 400 | 0,6 y 800 | 350 ms |
| Espacial normal (hoja inferior, paneles) | 0,9 y 700 | 0,8 y 380 | 500 ms |
| Espacial lento (pantalla completa) | 0,9 y 300 | 0,8 y 200 | 750 ms; 650 en expressive |
| Efectos (color, opacidad): rápido, normal, lento | 1,0 con 3 800, 1 600 y 800 | Igual | 150, 200 y 300 ms |

- La guía dice que expressive va en la mayoría de los casos, sobre todo en momentos estelares, y que standard, más funcional y con rebote mínimo, va en productos utilitarios. Se puede cambiar de esquema en un elemento para subrayar un momento clave. Los resortes espaciales (posición, tamaño, giro) pueden pasarse; los de efectos, nunca. [M3, cómo funciona](https://m3.material.io/styles/motion/overview/how-it-works) [Guía]
- La referencia de Compose acota más: standard para lo utilitario y recurrente; expressive para lo destacado. [Compose, MotionScheme](https://developer.android.com/reference/kotlin/androidx/compose/material3/MotionScheme) [Guía]
- Apple no publica tabla de duraciones. Desde iOS 17, la animación de fábrica de SwiftUI, su marco de interfaz, es un resorte de respuesta 0,55 s y amortiguación 1,0; antes era una curva. Un resorte nuevo nace con duración 0,5 s y rebote 0. [Apple, Animation.default](https://developer.apple.com/documentation/swiftui/animation/default), [Apple, Spring](https://developer.apple.com/documentation/swiftui/spring/init%28duration:bounce:%29) [Guía]

Investigación de Expressive ([Google Design](https://design.google/library/expressive-material-design-google-research) [Empresa]):

- 46 estudios, más de 18 000 participantes, tres años; seguimiento ocular, encuestas, grupos, experimentos y pruebas de uso.
- Preferencia en todos los grupos de edad, hasta 87 % entre 18 y 24 años. Percepción de subcultura +32 %, de modernidad +34 %, de rebeldía +30 %. Los elementos clave se encontraron hasta 4 veces más rápido, en 10 apps.
- Edad: lo habitual es que las personas mayores tarden más en ubicar un elemento. Con los diseños expresivos esa diferencia desapareció en el tiempo de fijación de la mirada: quienes tenían 45 años o más rindieron a la par de los jóvenes. El artículo añade que los botones grandes y los contenedores de alto contraste ayudan a personas con distinta visión y movilidad.
- Límites que admite: no sirve para todo (una app bancaria debe respetar patrones conocidos); una lista de canciones «expresiva» no se reconoció como lista; quitar etiquetas de texto bajó la usabilidad; una minoría fuerte prefirió versiones más calmadas.
- Único estudio publicado: 48 participantes y 10 apps; fijación en el elemento correcto 33 % más rápida y tarea 20 % más rápida. El resumen no trae resultados por edad. [Google Research, CHI 2026](https://research.google/pubs/usability-hasnt-peaked-exploring-how-expressive-design-overcomes-the-usability-plateau/) [ECA-lab] [Empresa]

Críticas y el caso de Liquid Glass (Apple, iOS 26):

- Crítica independiente a ese rediseño, comparable por su movimiento: la animación deleita la primera vez y distrae la centésima; los controles se animan beneficie o no a la persona. «Motion for motion's sake is not usability» ([NN/g, 10-oct-2025](https://www.nngroup.com/articles/liquid-glass/)) [Opinión]
- Apple corrigió dos veces: opción «Tinted» en iOS 26.1 ([MacRumors](https://www.macrumors.com/2025/10/20/ios-26-1-transparency-option-liquid-glass/), sin verificar) y deslizador de transparencia con mejor difusión en iOS 27 ([MacRumors, jun-2026](https://www.macrumors.com/2026/06/10/how-liquid-glass-is-changing-in-ios-27/)) [Opinión]

### Inferencias
- Lo que igualó a los mayores de 45 fue encontrar antes el botón principal, y eso depende de tamaño, contraste y contención. Coddvisor ya lo decidió. Ningún dato atribuye la mejora al rebote.
- Sobrepaso calculado con las fichas: standard, menos de 1 % (no se ve); expressive rápido, cerca de 9 a 10 %. Cálculo propio.
- «Standard» equivale a «serena». Cambiar a expressive en un hito equivale a «momentos especiales». La guía prevé esa mezcla.
- Liquid Glass no aporta reglas a una app de trabajo; aporta una advertencia sobre translucidez y movimiento en los controles.

### Vacíos
- 45 de los 46 estudios no están publicados: no se conocen muestras, tareas ni tamaño del efecto por edad. No hallé réplica independiente.
- Sobre Expressive solo hallé prensa favorable y blogs de opinión que no pude abrir; ninguna crítica formal de método.

## 3. ¿Qué evidencia hay de que una transición ayuda a orientarse o estorba, y qué duraciones se perciben lentas?

### Conclusión
En laboratorio, una transición animada ayuda a no perderse y a reconstruir dónde está cada cosa, sin costo de tiempo, y la gente la prefiere. Pero esos estudios usan cerca de 1 s en computadora: no dicen qué duración conviene en un teléfono. Las guías coinciden en que desde 400 a 500 ms se siente lenta y en que lo frecuente debe ser más corto.

### Hallazgos citados
| Estudio | Muestra | Qué comparó | Resultado |
|---|---|---|---|
| [Bederson y Boltman, 1999](https://www.cs.umd.edu/projects/hcil/jazz/learn/papers/CS-TR-3964.pdf) [ECA-lab] | 20 personas de 20 a 44 años, casi todas estudiantes | Cambio de vista animado (1 s) o instantáneo | Errores al reconstruir el espacio: 0,4 con animación y 1,8 sin ella (p = 0,001). Tiempo por pregunta igual: 18,6 s y 18,9 s. Satisfacción igual: 6,0 y 5,9 de 9. La ventaja apareció cuando la animación fue la segunda condición |
| [Heer y Robertson, 2007](https://homes.cs.washington.edu/~jheer/files/2007-AnimatedTrans-InfoVis.pdf) [ECA-lab] | 24 personas de 26 a 62 años (media 49,6), entre ellas dueños de pequeños negocios | Cambio entre gráficos: instantáneo, animado (1,25 s) o por etapas | Menos error al seguir objetos con animación (p < 0,001) y fuerte preferencia. En un caso, las etapas cortas dieron más error; varios pidieron animaciones más lentas. Regla: tan larga como haga falta y no más; muy lenta alarga la tarea y aburre; muy rápida sube los errores |
| [Dragicevic y otros, 2011](https://cs.au.dk/~elm/pdf/timedistort.pdf) [ECA-lab] | 12 estudiantes | Ritmo de una animación de 1 s | Arrancar y frenar suave superó a los demás ritmos, con diferencias según el tipo de transición |
| [Tversky y otros, 2002](https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf) [Opinión], revisión | No aplica | Animación contra gráfico fijo para aprender | Muchas ventajas venían de que la animación traía más información. Ayuda en cambios de orientación en tiempo real (sin verificar: solo resumen) |
| [Huhtala y otros, 2010](https://cris.vtt.fi/en/publications/animated-ui-transitions-and-perception-of-time-a-user-study-on-an/) [ECA-lab] | Pantalla de teléfono | Variantes de transición entre dos imágenes | Mostrar antes la imagen siguiente fue lo que más hizo sentir rápida la transición (sin verificar: solo resumen) |

- [NN/g, 2020](https://www.nngroup.com/articles/animation-duration/) [Opinión]: casi toda animación entre 100 y 500 ms. Respuesta simple (una casilla), cerca de 100 ms. Cambio grande (una ventana), 200 a 300 ms: aparecer en 300 y desaparecer en 200 a 250. 400 ms solo para recorridos grandes; a 500 ms ya es un lastre. Es más común que sobre duración a que falte. Cuanto más frecuente, más corta y sutil.
- El ojo detecta movimiento en la periferia, por eso distrae: la animación debe ser discreta, breve y sutil. [NN/g, 2020](https://www.nngroup.com/articles/animation-purpose-ux/) [Opinión]
- Material: adelante y atrás desliza con fundido en Android, lo que acorta el recorrido; entre destinos principales, solo fundido; la hoja inferior y el teclado entran por abajo. Así se arma un modelo espacial coherente. [M3, transiciones](https://m3.material.io/styles/motion/transitions/transition-patterns) [Guía]

### Inferencias
- La transición sirve para conservar el mapa mental, y su duración útil depende de la distancia. Las duraciones de fábrica de la navegación ya son el compromiso de las plataformas.
- En Heer y Robertson, personas de mediana edad se beneficiaron y pidieron más lentitud. No hay base para acortar por debajo de lo nativo «porque son mayores», ni para alargar.

### Vacíos
- No hallé estudio que compare 200, 300 y 400 ms en el cambio de pantalla de un teléfono con adultos de 30 a 65 años o de baja escolaridad.

## 4. ¿Cómo se logra la percepción de rapidez y qué evidencia hay?

### Conclusión
Lo que más pesa es el acuse inmediato: algo visible antes de 100 ms del toque. Después, mostrar el resultado sin esperar a la red. La ventaja del esqueleto sobre la rueda no está probada, y la interfaz optimista no tiene ningún ensayo.

### Hallazgos citados
| Límite | Valor | Fuente |
|---|---|---|
| Tres límites de respuesta | 0,1 s se siente instantáneo. 1 s conserva el hilo de pensamiento; desde ahí, mostrar que trabaja. 10 s retiene la atención; desde ahí, avance y forma de interrumpir | [Nielsen, 1993](https://www.nngroup.com/articles/response-times-3-important-limits/), con Miller (1968) y Card (1991) [Opinión] |
| Umbral de Doherty | Menos de 400 ms (IBM, 1982) | [Resumen secundario](https://lawsofux.com/doherty-threshold/) (sin verificar el original) [Opinión] |
| Modelo RAIL (web) | Respuesta visible en 100 ms, procesando el toque en 50; cada fotograma en 10 ms de un tope de 16 | [web.dev](https://web.dev/articles/rail) [Guía] |
| INP (del toque al siguiente pintado, web) | Bueno hasta 200 ms; malo sobre 500, al percentil 75 | [web.dev](https://web.dev/articles/inp) [Guía] |
| Acuse que se siente simultáneo al toque | Visual, entre 30 y 85 ms; sonoro, 20 a 70; táctil, 5 a 50. Juntos: visual hasta 100 y táctil hasta 55 | [Kaaresoja, 2016](https://theses.gla.ac.uk/7075/) [ECA-lab] |
| Fotogramas | 60 por segundo dan 16 ms por fotograma; 90 dan 11; 120 dan 8. El que llega tarde se descarta. Congelado: más de 700 ms | [Android](https://developer.android.com/topic/performance/vitals/render) [Guía] |

- React Native: si el hilo de JavaScript se ocupa 200 ms, se pierden 12 fotogramas y el toque tarda en acusarse; la navegación nativa anima en el hilo principal y no sufre esas caídas ([documentación](https://reactnative.dev/docs/performance)) [Guía]. El estado presionado dura al menos 130 ms ([código](https://github.com/facebook/react-native/blob/main/packages/react-native/Libraries/Pressability/Pressability.js)) [Proveedor].
- Esqueleto (pantalla de carga que dibuja la silueta del contenido): con menos de 1 s, nada; hasta 10 s, esqueleto si carga la pantalla entera o rueda si carga un módulo; con más de 10 s, barra con avance. El esqueleto animado puede distraer o molestar. [NN/g, 2023](https://www.nngroup.com/articles/skeleton-screens/) [Opinión]
- Evidencia en contra: con 136 personas, la espera percibida fue de 2,82 s con esqueleto, 2,41 con rueda y 2,29 con pantalla en blanco; dijeron que cargó rápido 59 %, 74 % y 66 %. Prueba ligera, con imágenes simuladas y sin prueba de significancia. [Viget, 2017](https://www.viget.com/articles/a-bone-to-pick-with-skeleton-screens) [ECA-lab]
- Evidencia a favor: el esqueleto puntuó mejor en rapidez percibida, sin diferencia significativa (sin verificar). [Mejtoft y otros, 2018](https://doi.org/10.1145/3232078.3232086) [ECA-lab]
- Interfaz optimista (mostrar el resultado antes de que conteste el servidor): solo hay textos de práctica. Piden usarla cuando la acción casi nunca falla y se puede deshacer (sin verificar: resúmenes). [Charla de 2024](https://www.wearedevelopers.com/videos/1573/optimistic-ui-updates-enhancing-user-experience-and-improving-interaction-to-next-paint-inp), [Smashing Magazine, 2016](https://www.smashingmagazine.com/2016/11/true-lies-of-optimistic-user-interfaces/) [Opinión]

### Inferencias
- En Coddvisor la venta se guarda en el teléfono. Mostrarla al instante no es una promesa: es un hecho local. Lo único pendiente es la sincronización, que merece su propio estado con ícono y palabra.
- La regla «respuesta en 200 ms o menos» conviene partirla: acuse visible en 100 ms o menos; resultado en 200 ms cuando es local.
- Los A16 y A07 traen pantalla de 90 Hz ([Samsung](https://www.samsung.com/levant/smartphones/galaxy-a/galaxy-a07-black-128gb-sm-a075fzkgmea/), [GSMArena](https://www.gsmarena.com/samsung_galaxy_a16-13383.php); sin verificar) [Proveedor]. Su presupuesto real por fotograma es 11 ms, no 16.

### Vacíos
- Ningún experimento controlado sobre interfaz optimista. Nada medido con red lenta y gama baja.
- La menor diferencia de latencia que se nota al tocar (55 o 69 ms, según quién cite a [Deber y otros, 2015](https://doi.org/10.1145/2702123.2702300)) quedó sin verificar.

## 5. ¿Qué diferencia hay entre rebote y amortiguación crítica, por qué los gestos piden resortes y se puede lograr sensación viva sin rebote?

### Conclusión
Sí se puede: Apple usa resortes sin rebote en todo iOS. Los gestos piden resorte porque es la única animación que arranca con la velocidad que traía el dedo y se redirige sin salto. «Sin rebotes» es compatible con resortes; lo que no encaja es «una curva y una duración fijas» para lo que sigue al dedo.

### Hallazgos citados
- Rebote 0 es amortiguación crítica; positivo, hasta 1, da cada vez más rebote; negativo es sobreamortiguado, más plano. [Apple, Spring](https://developer.apple.com/documentation/swiftui/spring/init%28duration:bounce:%29) [Guía]
- Valores: ante la duda, rebote 0. Cerca de 0,15 aún no se siente rebote; con 0,3 ya se nota; más de 0,4 exagera. El rebote cabe cuando se busca juego o al final de un gesto. Los resortes sin rebote se usan en todo iOS. [Apple, WWDC 2023](https://developer.apple.com/videos/play/wwdc2023/10158/) [Guía]
- Por qué en los gestos: una curva fija no puede representar una velocidad inicial; el resorte sí. Si se interrumpe, sigue hacia el nuevo destino con la velocidad que llevaba. Su duración es «perceptual»; el asentamiento real es impredecible, así que no se espera al final para dejar actuar. [Apple, WWDC 2023](https://developer.apple.com/videos/play/wwdc2023/10158/) [Guía]
- Con impulso y sin nada de exceso, el gesto puede sentirse roto; sin impulso (un toque), 100 % de amortiguación. [Apple, WWDC 2018](https://developer.apple.com/videos/play/wwdc2018/803/) [Guía]
- React Navigation reproduce la transición de iOS con un resorte de rigidez 1 000, amortiguación 500 y masa 3, con tope que impide pasarse. Una biblioteca de hoja inferior muy usada trae lo mismo, y 250 ms en Android. [Código de React Navigation](https://github.com/react-navigation/react-navigation/blob/main/packages/stack/src/TransitionConfigs/TransitionSpecs.tsx), [código de la hoja](https://github.com/gorhom/react-native-bottom-sheet/blob/master/src/constants.ts) [Proveedor]

### Inferencias
- En un toque, una curva de frenado y un resorte crítico se ven casi igual. La diferencia aparece al soltar un arrastre y al interrumpir.
- La viveza sale de tres cosas sin rebote: acuse al bajar el dedo, seguimiento uno a uno y continuidad de velocidad al soltar. Material coincide: sus resortes existen para manejar gestos, interrupciones y cambios de destino ([M3](https://m3.material.io/styles/motion/overview/how-it-works)) [Guía].

### Vacíos
- No hallé experimento público que compare error o preferencia con rebote y sin él en adultos de 30 a 65 años.

## 6. ¿Qué gestos son estándar hoy y cuáles deben tener siempre un botón equivalente?

### Conclusión
Son estándar: atrás desde el borde, el atrás predictivo de Android, deslizar hacia abajo para cerrar una hoja y tirar para actualizar. Las normas piden que ninguno sea la única vía: siempre hay un botón o un toque simple que hace lo mismo.

### Hallazgos citados
| Gesto | Estado a diciembre de 2026 | Equivalente |
|---|---|---|
| Atrás en iOS | Desde el borde; iOS 26 lo acepta desde el medio, salvo sobre controles ([MacRumors](https://www.macrumors.com/2025/06/10/ios-26-tweaks-swipe-back-gesture/), sin verificar) [Opinión]. En la navegación nativa de React Navigation el gesto es solo de iOS ([documentación](https://reactnavigation.org/docs/native-stack-navigator/)) [Proveedor] | Botón Atrás en la barra superior: la guía lo da por esperado y trata el gesto como atajo ([HIG, Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)) [Guía] |
| Atrás predictivo en Android (se ve el destino mientras se desliza; soltar confirma, volver cancela) | De fábrica para apps que apuntan a Android 16 en equipos con Android 16; se puede excluir por app o por pantalla ([Android 16](https://developer.android.com/about/versions/16/behavior-changes-16)) [Guía]. En Expo 58 viene apagado: `android.predictiveBackGestureEnabled` ([Expo](https://docs.expo.dev/versions/latest/config/app/)) [Proveedor] | Atrás del sistema o de la app |
| Cerrar una hoja deslizando | Apple: se espera; si hay cambios sin guardar, se confirma ([HIG, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)). Material: se cierra tocando fuera, deslizando o con un control de cierre ([M3, hoja inferior](https://m3.material.io/components/bottom-sheets/guidelines)) [Guía] | Apple: Cancelar o Cerrar además de Listo; el asa responde al toque y al lector de pantalla. Material: cambia de altura y se cierra sin arrastrar; zona táctil superior de 48 dp ([M3, accesibilidad](https://m3.material.io/components/bottom-sheets/accessibility)) [Guía] |
| Tirar para actualizar | Convención general | La norma exime el del navegador; el de una app es del autor ([WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)) [Guía] |

- WCAG 2.5.1 (nivel A): lo que use gestos de trayectoria o de varios dedos debe poder hacerse con un toque simple. No cubre los gestos del sistema. [W3C](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html) [Guía]
- WCAG 2.5.7 (nivel AA): lo que se haga arrastrando debe poder hacerse sin arrastrar, salvo que sea esencial o lo fije el sistema. [W3C](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) [Guía]

### Inferencias
- Con una mano ocupada y miedo a equivocarse, manda el botón visible y el gesto es atajo. Tirar para actualizar necesita su botón.
- El atrás predictivo calma el miedo, porque muestra a dónde se vuelve antes de confirmar. En Expo hay que encenderlo y probarlo.

### Vacíos
- No verifiqué si los A16 y A07 traen de fábrica navegación por botones o por gestos, ni cómo se comporta el atrás predictivo entre pantallas en React Native 0.88.

## 7. ¿Qué riesgos tiene el movimiento, qué pasa con la edad y cómo se respetan los ajustes del sistema?

### Conclusión
Los riesgos son tres: mareo por movimientos grandes, de escala o desacompasados con el dedo; distracción; y fotogramas perdidos en gama baja. La evidencia sobre edad es mixta: nada prueba que los adultos de 30 a 65 prefieran menos movimiento, pero los problemas de equilibrio son comunes desde los 40. No hallé cifra fiable de cuánta gente activa «reducir movimiento».

### Hallazgos citados
- WCAG 2.3.3 (nivel AAA): la animación de movimiento que dispara una interacción debe poder desactivarse, salvo que sea esencial. Los cambios de color y de opacidad no cuentan como movimiento. Reacciones: mareo, náusea y dolor de cabeza. [W3C](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) [Guía]
- WCAG 2.2.2 (nivel A): lo que se mueve solo, dura más de 5 s y convive con otro contenido necesita pausa. Más de 3 destellos por segundo, grandes y brillantes, pueden provocar convulsiones. [W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) [Guía]
- 35,4 % de los adultos de Estados Unidos de 40 años o más (69 millones; n = 5 086, prueba de equilibrio) tenía disfunción vestibular, es decir, del oído interno. Sube con la edad; es 40,3 % menos probable con estudios superiores a la secundaria y 70 % más con diabetes. [Agrawal y otros, 2009](https://pubmed.ncbi.nlm.nih.gov/19468085/) [Obs]
- Lo que dispara malestar: el tamaño del movimiento respecto de la pantalla, una dirección o velocidad distinta de la del dedo, y una gran distancia aparente. Opacidad, color y desenfoque rara vez dan problemas. [Head, 2015](https://alistapart.com/article/designing-safer-web-animation-for-motion-sensitivity/) [Opinión]
- Apple: son problemáticos la escala, el giro, el movimiento periférico, la profundidad simulada y el movimiento en varios ejes. Con «Reducir movimiento» se cambia por disolvencia, fundido de resalte o cambio de color. No se quita del todo una animación que comunica un cambio de estado o de jerarquía. [Apple, criterios](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria) [Guía]
- Edad y percepción: los efectos del envejecimiento sobre la percepción del movimiento son desiguales y dependen de la tarea (sin verificar: resumen). [Billino y Pilz, 2019](https://jlupub.ub.uni-giessen.de/items/aca90004-00b9-409e-ade8-34053e868e01) [Opinión]
- Uso de ajustes, 5 millones de usuarios en Países Bajos: tiene al menos un ajuste de accesibilidad 50 % en iOS y 72 % en Android; letra más grande, 26 % en ambos; transparencia apagada, 4,8 % en iOS. No publica el dato de «reducir movimiento». [Appt, dic-2025](https://appt.org/en/stats) [Obs]
- Ajustes: Android tiene «Quitar animaciones» desde Android 9 ([web.dev](https://web.dev/articles/prefers-reduced-motion)); iOS tiene «Reducir movimiento» y «Preferir transiciones con fundido». React Native los lee con `AccessibilityInfo.isReduceMotionEnabled()` y, en iOS, `prefersCrossFadeTransitions()` ([React Native](https://reactnative.dev/docs/accessibilityinfo)). [Guía]
- Reanimated 4, con el ajuste encendido: las animaciones saltan al valor final, las de entrada llegan de inmediato y las de salida se omiten, salvo las marcadas `ReduceMotion.Never`. [Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/) [Proveedor]
- Costo: en Android es barato animar traslación, giro y opacidad; animar el diseño (márgenes, tamaños) hace perder fotogramas. [Android](https://developer.android.com/topic/performance/vitals/render) [Guía]

### Inferencias
- La alternativa correcta a un desplazamiento es un fundido, no un corte seco. Reanimated corta por defecto: el fundido hay que programarlo.
- El riesgo vestibular de la regla actual es bajo: recorridos cortos, sin escala ni paralaje. El mayor recorrido es el cambio de pantalla nativo, y Android ya lo reduce a 10 % del ancho con fundido (ver pregunta 9).
- La escolaridad baja y la diabetes suben la probabilidad de disfunción vestibular: el público de Coddvisor no está en el extremo favorable.

### Vacíos
- Qué porcentaje activa «reducir movimiento» o «quitar animaciones»: busqué en estadísticas de uso y de analítica web, y no hay dato fiable.
- No hallé estudio de preferencia de movimiento por edad dentro del rango de 30 a 65, ni el costo medido del desenfoque en un A16.

## 8. ¿Qué reglas prácticas da el modelo de micro-interacciones de Dan Saffer?

### Conclusión
Una micro-interacción hace una sola cosa y tiene cuatro partes: disparador, reglas, respuesta, y ciclos y modos. Sus reglas piden usar lo que ya se sabe, traer el dato al frente y responder con lo mínimo que alcance.

### Hallazgos citados
Fuente: resúmenes de capítulos de [Saffer, «Microinteractions», O'Reilly](https://www.oreilly.com/library/view/microinteractions/9781449342760/) (sin verificar: no pude abrir el texto) [Opinión].

| Parte | Qué es | Regla práctica |
|---|---|---|
| Disparador | Lo que la inicia: la persona o el sistema | Traer el dato al frente: el disparador ya muestra lo que hace falta saber |
| Reglas | Qué pasa, en qué orden y qué no se puede | No empezar de cero: usar lo que ya se sabe (hora, último valor, contexto) |
| Respuesta | Cómo se entera la persona: visual, sonora o háptica | Pensar en humano y usar lo que suele pasarse por alto: un elemento que ya está en pantalla |
| Ciclos y modos | Cuánto dura, si se repite y qué estados especiales tiene | Ejemplo del libro: traer datos cada 30 s |

- Una micro-interacción es un par de disparador y respuesta. Sirve para mostrar el estado del sistema, prevenir errores y comunicar la marca. No debe ser relleno y la respuesta debe ser sutil. [NN/g, 2018](https://www.nngroup.com/articles/microinteractions/) [Opinión]

### Inferencias
- Aplicado a cobrar: el botón muestra el importe (dato al frente); la app propone el medio de pago de la última vez (no empezar de cero); la respuesta es una marca con su palabra en el mismo botón; el ciclo es el estado de sincronización.

### Vacíos
- Conviene confirmar en el libro lo que recuerdo y no pude citar: pocas reglas, pocos modos, la menor respuesta posible y «ciclos largos» (la interacción cambia cuando la persona ya la conoce).

## 9. ¿La regla de Coddvisor coincide con las guías, dónde se queda corta y tiene sentido una regla por tamaño?

### Conclusión
Coincide en lo chico y lo mediano, y acierta en «sin rebote». Se queda corta en tres casos que la app no controla o no debe forzar: el cambio de pantalla nativo, la hoja que sigue al dedo y el teclado. Las guías proponen justamente una regla por tamaño.

### Hallazgos citados
Etiquetas de la tabla: [Guía], salvo NN/g [Opinión], Kaaresoja y Dragicevic [ECA-lab], y los códigos de bibliotecas [Proveedor].

| Caso | Regla actual | Guías y plataformas | Veredicto |
|---|---|---|---|
| Presionar | 90 ms | Cerca de 100 ms ([NN/g](https://www.nngroup.com/articles/animation-duration/)); fichas cortas de 50 a 100 (Material); acuse dentro de 30 a 85 ms del toque ([Kaaresoja](https://theses.gla.ac.uk/7075/)) | Coincide |
| Abrir un panel | 200 ms | Área chica, 200 ms ([M3](https://m3.material.io/styles/motion/easing-and-duration/applying-easing-and-duration)); 200 a 300 (NN/g) | Coincide |
| Cerrarlo | 120 ms | Salir en 200 (M3), 195 (Material 1), 200 a 250 (NN/g); fundido de salida, 75 | Algo corto; vale si es opacidad |
| Cambio de pantalla | Tope de 200 ms | Android 13 o superior: 450 ms, desliza 10 % del ancho con fundido de 83 ms; Android anterior: 200 ms; deslizar completo: 400 ms ([código de react-native-screens](https://github.com/software-mansion/react-native-screens/tree/main/android/src/main/res), [Android](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/res/res/values/config.xml)). iOS: resorte del sistema de duración no configurable; las demás animaciones, 500 ms ([React Navigation](https://reactnavigation.org/docs/native-stack-navigator/)). Área grande, 500 ms (M3) | Corta: no forzar |
| Hoja inferior | 200 y 120 ms | Sigue al dedo y conserva su velocidad (Apple). Resorte espacial normal, cerca de 500 ms ([M3](https://m3.material.io/styles/motion/overview/specs)). Reproducción de la hoja de Material: 400 al entrar y 350 al salir ([React Navigation](https://github.com/react-navigation/react-navigation/blob/main/packages/stack/src/TransitionConfigs/TransitionSpecs.tsx)) | Corta: resorte sin rebote y sin duración fija |
| Teclado | No dice | Android: 285 ms con curva `(0.2, 0, 0, 1)` ([código de Android](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/android/view/InsetsController.java)). iOS: el sistema entrega la duración y la curva para acompasarse ([Apple](https://developer.apple.com/documentation/uikit/uiresponder/keyboardanimationdurationuserinfokey)) | El sistema manda; la app acompaña |
| Una sola curva | `(0.2, 0.8, 0.2, 1)` | Es de frenado, como las de entrada de Material. Material usa otra para salir y otra para moverse dentro de la pantalla; arrancar y frenar suave ayuda a seguir objetos ([Dragicevic](https://cs.au.dk/~elm/pdf/timedistort.pdf)) | Vale para entradas |
| Sin rebote | Sí | Apple: partir de 100 % y rebote 0 de fábrica. Material: esquema standard para lo utilitario | Confirmada |
| Regla por tamaño | No hay | Material: escalar con el área. Material 1: según distancia. Resortes rápido, normal y lento según el tamaño | Tiene sentido |

### Inferencias
- El tope único de 200 ms no se puede cumplir: la transición nativa dura más y en iOS no se configura. Reemplazarla por una propia de 200 ms costaría rendimiento y rompería el gesto de atrás.
- Escala propuesta: chico (botón, casilla, aviso), 90 a 150 ms; mediano (menú, panel, hoja parcial), 200 a 300; grande (pantalla u hoja completa), lo nativo, hasta 500. Salir dura entre 60 % y 80 % de entrar.

### Vacíos
- Apple no publica la duración del cambio de pantalla ni la del teclado; el valor habitual de 250 ms para el teclado quedó sin verificar.
- No vi en la guía de Material la duración oficial de la hoja inferior; viene del código de una biblioteca.

## Reglas que salen de esta evidencia para Coddvisor

| N.º | Regla y medida | Fuente | Firmeza |
|---|---|---|---|
| 1 | Acuse visible del toque en 100 ms o menos (ideal, 30 a 85). Se pinta al bajar el dedo; la acción se confirma al levantarlo | Nielsen; RAIL; Kaaresoja; Apple 2018 | Firme |
| 2 | Ninguna animación bloquea el toque siguiente: toda se interrumpe o se salta | Apple 2018 y HIG | Firme (guía, sin cifra) |
| 3 | Duración por tamaño: chico, 90 a 150 ms; mediano, 200 a 300; pantalla completa, la nativa, nunca más de 500. Salir dura menos que entrar | M3; Material 1; NN/g; react-native-screens | Firme la escala; media los cortes |
| 4 | Lo que sigue al dedo usa resorte con amortiguación crítica, arranca con la velocidad del dedo y no tiene duración fija | Apple 2018 y 2023; M3 | Firme |
| 5 | Sin rebote en el trabajo: amortiguación 1,0, o el 0,9 de Material, que no se ve. Rebote visible (0,15 a 0,3 en la escala de Apple) solo en un hito | Apple 2023; M3 | Firme lo primero; débil lo segundo |
| 6 | La curva actual queda para entradas. Las salidas son cortas y de opacidad. Lo que se mueve dentro de la pantalla arranca y frena suave | M3; NN/g; Dragicevic | Media |
| 7 | El teclado se acompaña con la animación del sistema (285 ms en Android); la app no impone la suya | Código de Android; Apple | Media |
| 8 | Todo gesto tiene botón: Atrás visible, Cerrar o Cancelar en la hoja, asa que responde al toque con zona de 48 dp, y botón para actualizar | WCAG 2.5.1 y 2.5.7; HIG; M3 | Firme |
| 9 | El atrás predictivo de Android se enciende a propósito (en Expo 58 viene apagado) y se prueba en el teléfono de referencia | Android 16; Expo | Media |
| 10 | Con «reducir movimiento», desplazamientos y escalas pasan a fundidos de 100 a 200 ms, no a cortes; el fundido se programa aparte | Apple, criterios; WCAG 2.3.3; Reanimated | Firme |
| 11 | Espera: menos de 1 s, nada; de 1 a 10 s, esqueleto quieto o rueda en el módulo; más de 10 s, avance y salida | Nielsen; NN/g; Viget | Media: el esqueleto no está probado |
| 12 | Primero lo local: el resultado se muestra con lo guardado en el teléfono y la sincronización se avisa aparte | Práctica; coherente con 0,1 s | Débil en evidencia |
| 13 | Presupuesto de 11 ms por fotograma a 90 Hz; animar solo transformación y opacidad por el hilo nativo; medir en versión de producción | Android; React Native | Firme |
| 14 | Lo que se repite muchas veces al día no lleva animación propia más allá del acuse | HIG; NN/g | Firme (guía) |
| 15 | Vibración corta, solo en hechos importantes, sincronizada con lo que se ve y con patrones del sistema; se puede apagar; si el motor zumba, mejor ninguna | HIG; Android | Media |

### Lo que confirma, matiza o contradice de lo ya decidido
- **Confirma.** Sin rebotes. Solo transformación y opacidad. Presionar en 90 ms. Abrir un panel en 200 ms. Cerrar más rápido que abrir. Con «reducir movimiento», nada se desplaza. Nada aparece al desplazar la pantalla. Celebrar solo hitos raros, con animación que se salta. Un solo botón principal y objetivos grandes: va en la línea de los diseños con que Google borró la diferencia por edad (botón clave grande y destacado).
- **Matiza.** «Respuesta en 200 ms o menos»: el acuse visible debe llegar en 100 ms. «Una sola curva»: sirve para entradas; lo que sigue al dedo necesita resorte. «Reducir movimiento»: se reemplaza por fundido, no por corte. Vibración en la celebración: las dos guías la avalan si es corta, sincronizada y apagable, con cautela en motores de gama baja.
- **Contradice.** «Nada pasa de 200 ms»: el cambio de pantalla nativo (450 ms en Android 13 o superior), la hoja inferior (400 a 500 ms) y el teclado (285 ms en Android) duran más, y las guías lo piden así. Hace falta una regla por tamaño.
- **Sin evidencia hallada.** «Un importe nunca cuenta hacia arriba»: ninguna fuente lo trata; es coherente con no añadir movimiento a lo frecuente. El sonido quedó fuera de esta nota.
