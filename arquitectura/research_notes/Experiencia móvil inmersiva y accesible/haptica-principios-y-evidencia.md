# Háptica en apps móviles: principios, evidencia medida y combinación con lo que se ve y lo que suena

> **Correcciones.** Las correcciones a esta nota están en [verificacion.md](verificacion.md), que volvió a abrir las fuentes. La nota queda como registro de lo que encontró su línea de investigación y no se reescribió. El 22-dic-2026 solo se agregó este aviso.

Notas del 22-dic-2026. Tipos de fuente: [ECA-lab] experimento de laboratorio, [Meta] metaanálisis, [Obs] observacional, [Guía] guía oficial o norma, [Empresa], [Opinión]. «(sin verificar)»: viene de un resumen o de una fuente secundaria que no se pudo abrir. Las guías van parafraseadas.

Términos. **Háptica**: vibración que responde al toque. **Actuador**: el motor que vibra. **LRA**: actuador de masa con resorte; da golpes cortos y limpios. **ERM**: motor con un peso descentrado; arranca y frena lento, por eso zumba. **Umbral**: la vibración más débil que se llega a sentir. **dB**: escala de proporción; 6 dB es el doble de amplitud y 10 dB, unas 3 veces.

## 1. ¿Qué reglas dan Apple y Google sobre cuándo vibrar, con qué señal y cuándo no?

### Conclusión
Las dos plataformas piden lo mismo: poca vibración, corta, con el significado estándar, junto con lo visual y nunca como único canal. Google agrega una regla decisiva para teléfonos baratos: si el aparato solo zumba, es mejor no vibrar en los toques.

### Hallazgos citados
**Apple, «Playing haptics»** [Guía]. Últimos cambios: 7-may-2024 y 21-jun-2023; leída el 22-dic-2026. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)

1. Usar los patrones del sistema solo con su significado documentado.
2. Ser consistente: cada vibración tiene su causa. Sin causa y efecto, confunde y parece gratuita.
3. Complementar lo visual y el sonido, con la misma intensidad y nitidez que la animación.
4. No abusar: lo que agrada de vez en cuando cansa si es frecuente.
5. Vibraciones cortas para eventos puntuales. Las largas diluyen el significado.
6. Que sea opcional: se apaga y la app sigue sirviendo.
7. No estorbar a la cámara, al giroscopio ni al micrófono.
8. Los controles estándar ya vibran solos en iPhone.

**Apple, WWDC** [Guía].
- 2019, sesión 810. Tres principios: causalidad (es obvio qué causó la respuesta), armonía (se siente como se ve y como suena, en sincronía) y utilidad (solo donde aporta valor claro). Para la confirmación de pago del sistema, dos toques simples funcionaron mejor que copiar la onda del sonido. Pide imaginar el uso número 100. No da milisegundos. — [WWDC19 810](https://developer.apple.com/videos/play/wwdc2019/810/)
- 2021, sesión 10278. Audio y háptica se reservan para momentos significativos. Se prueba en teléfono real. — [WWDC21 10278](https://developer.apple.com/videos/play/wwdc2021/10278/)

**Google, «Haptics design principles»** [Guía]. — [Android Developers](https://developer.android.com/develop/ui/views/haptics/haptics-principles)

1. Menos es más: mucha vibración molesta, adormece la mano y lleva a apagar toda la háptica.
2. Tres usos: avisar, confirmar un cambio de estado y deleitar.
3. Tres clases: clara (golpe limpio), rica (texturas; pocos teléfonos) y zumbona (larga, con cola; actuadores baratos).
4. Entre zumbar o nada, para la respuesta al toque: nada («choose no haptics»).
5. Preferir las constantes predefinidas: dan consistencia, accesibilidad y repuesto del sistema.
6. Fuerza según importancia y frecuencia: lo muy frecuente, muy sutil; enviar un formulario, más fuerte que un interruptor.
7. Diseñar juntos imagen, sonido y vibración. Fuera de sincronía, la persona cree que el motor está roto.
8. Evitar la vibración antigua de un disparo. Un buen clic dura de 10 a 20 ms y el actuador sigue sonando de 20 a 50 ms más.

**Otras páginas de Google** [Guía].
- `View.performHapticFeedback` es lo recomendado: no pide permiso y respeta el ajuste del usuario. CONFIRM se espera corta y ligera; REJECT, más fuerte. Si un efecto no existe, mejor nada. — [Add haptic feedback](https://developer.android.com/develop/ui/views/haptics/haptic-feedback)
- Presionar vibra más que soltar. Una vibración larga y súbita asusta en un lugar callado. Sin ritmo, se percibe como zumbidos al azar y se ignora. — [AOSP, diseño](https://source.android.com/docs/core/interaction/haptics/haptics-ux-design), [AOSP, fundamentos](https://source.android.com/docs/core/interaction/haptics/haptics-ux-foundation)
- Material Design 2: vibrar solo si el usuario lo tiene encendido; la vibración comunica cosas simples. — [Material, Android haptics](https://m2.material.io/design/platform-guidance/android-haptics.html)

### Inferencias
- «Serena, con momentos especiales» coincide con las dos plataformas.
- En React Native, un control nativo hereda la vibración del sistema. Uno dibujado a mano, no.

### Vacíos
- Material se leyó con un lector de texto, porque no carga sin JavaScript. No se revisó Material Design 3.
- Ninguna charla de Apple da cifras de sincronía.

## 2. ¿Cuál es el vocabulario estándar y qué significa cada señal?

### Conclusión
El vocabulario se define por significado, no por forma de onda. iOS tiene 9 señales; Android, unas 20 constantes por acción. Las dos comparten tres ideas: confirmar, rechazar y el «tic» de selección.

### Hallazgos citados
**iOS** [Guía]. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)

| Familia | Señal | Significado oficial |
|---|---|---|
| Notificación | éxito, aviso, error | la tarea se completó, produjo una advertencia o falló |
| Impacto | ligero, medio, fuerte | choque entre objetos pequeños, medianos o grandes |
| Impacto | rígido, suave | choque entre objetos duros o blandos |
| Selección | selección | los valores de un control están cambiando |

A medida: evento **transitorio** (golpe breve) o **continuo** (sostenido), con **intensidad** (fuerza) y **nitidez** (de redondo a seco).

**Android, `HapticFeedbackConstants`** [Guía]. — [Referencia](https://developer.android.com/reference/android/view/HapticFeedbackConstants)

| Constante | Desde | Acción |
|---|---|---|
| LONG_PRESS | API 3 | toque largo que dispara una acción |
| VIRTUAL_KEY y su RELEASE | 5 y 27 | presionar y soltar una tecla en pantalla |
| KEYBOARD_TAP (igual a KEYBOARD_PRESS) y KEYBOARD_RELEASE | 8 y 27 | tecla del teclado |
| CLOCK_TICK | 21 | marca de hora o minuto |
| CONTEXT_CLICK | 23 | clic de contexto |
| TEXT_HANDLE_MOVE | 27 | mover el cursor de texto |
| CONFIRM, REJECT | 30 (Android 11) | éxito o fallo de una interacción |
| GESTURE_START, GESTURE_END | 30 | inicio y fin de un gesto |
| TOGGLE_ON, TOGGLE_OFF | 34 (Android 14) | interruptor |
| SEGMENT_TICK, SEGMENT_FREQUENT_TICK | 34 | pasar por opciones; la «frecuente» es muy suave y puede no vibrar |
| GESTURE_THRESHOLD_ACTIVATE y _DEACTIVATE | 34 | cruzar el umbral de un gesto |
| DRAG_START | 34 | levantar algo para arrastrarlo |

- Efectos predefinidos (Android 10): TICK ligero, CLICK medio, HEAVY_CLICK fuerte, DOUBLE_CLICK el de más energía. — [AOSP, diseño](https://source.android.com/docs/core/interaction/haptics/haptics-ux-design)
- Primitivas (Android 11 y 12): CLICK (clic seco), TICK y LOW_TICK (muy cortas, para repetir), THUD (caída con golpe), SPIN, QUICK_RISE, SLOW_RISE, QUICK_FALL. — [Composition](https://developer.android.com/reference/android/os/VibrationEffect.Composition)
- Una composición con una primitiva no soportada no vibra. Sin control de amplitud, toda intensidad se vuelve encendido o apagado. — [Haptics APIs](https://developer.android.com/develop/ui/views/haptics/haptics-apis)
- Expo 58 (`expo-haptics` ~58.0.8): `impactAsync`, `notificationAsync` y `selectionAsync` usan en Android el servicio Vibrator, que la misma página desaconseja. `performAndroidHapticsAsync` usa las constantes del sistema y no pide permiso. — [Expo Haptics](https://docs.expo.dev/versions/latest/sdk/haptics/)

### Inferencias
- En Android 10 (API 29) no existen CONFIRM ni REJECT. Hace falta un repuesto por versión; lo coherente con Google es «nada».
- El mapa por significado es directo: éxito con CONFIRM, error con REJECT, selección con SEGMENT_TICK.

### Vacíos
- Ninguna plataforma publica la forma de onda de sus señales; varía por teléfono.
- No se halló si el Galaxy A16 o el A07 llevan ERM o LRA ni si controlan la amplitud. Hay que medirlo.

## 3. ¿Qué evidencia medida hay de que la háptica mejora algo, y de que estorba?

### Conclusión
En pantallas actuales, vibrar en cada toque no mejora velocidad ni precisión; mejora la confianza que la persona dice sentir. Sí mejora el rendimiento cuando el dedo tapa lo que cambia y cuando la carga de trabajo es alta. No se halló ninguna prueba A/B publicada por una empresa de consumo.

### Hallazgos citados
| Estudio | Tarea y muestra | Resultado | Tipo |
|---|---|---|---|
| [Gordon y Zhai, 2019](https://doi.org/10.1145/3290605.3300603). LRA de 155 Hz y 1,67 G; edad media de 29 a 33 | Tocar un botón, 17 personas | Sin mejora en tiempo (p = 0,144) ni en precisión (p = 0,622), sentado o caminando. Cinco dijeron sentir más confianza | [ECA-lab] |
| Mismo | Arrastrar y soltar, 8 personas | Acierto de 46,9 % a 72,4 % en el objetivo más chico y de 84,4 % a 87,5 % en el mayor, sin costo de tiempo | [ECA-lab] |
| [Brewster, 2007](https://eprints.gla.ac.uk/43793); [Hoggan, 2008](https://doi.org/10.1145/1357054.1357300) | Teclado en pantallas antiguas, que había que apretar | Más texto y menos errores con vibración; en el metro ayudó poco. Sin cifras: se conocen por su resumen y por la reseña de Gordon y Zhai | [ECA-lab] |
| [Ma y otros, 2015](https://www.microsoft.com/en-us/research/publication/haptic-keyclick-feedback-improves-typing-speed-and-reduces-typing-errors-on-a-flat-keyboard/) | Teclado plano sin teclas móviles | El clic háptico subió la velocidad y bajó los errores. El sonido solo ayudó menos; sumarlo no agregó nada | [ECA-lab] |
| [Burke y otros, 2006](https://doi.org/10.1145/1180995.1181017) | 43 estudios | Sumar un canal al visual mejora el rendimiento. Con sonido rinde más en una sola tarea (g = 0,87); con tacto, con varias tareas (g = 0,77) y carga alta (g = 0,84). Ninguno bajó los errores | [Meta] |
| [Kaaresoja y otros, 2014](https://doi.org/10.1145/2611387) | Botón con respuesta retrasada | La nota de calidad cae si la vibración o el sonido llegan entre 70 y 100 ms | [ECA-lab] |
| [Visa, 2019](https://usa.visa.com/about-visa/newsroom/press-releases.releaseId.16426.html) | Señal de pago animada, sonora y háptica en comercios; muestra no publicada | 12 % más de clientes dicen que el comercio cuida su seguridad; 14 % más de percepción positiva de la marca | [Empresa] |
| [Manshad y Brannon, 2021](https://pubmed.ncbi.nlm.nih.gov/32934427/) | Vibración al apretar «comprar» | La de baja intensidad redujo la disposición a gastar | [ECA-lab] |
| [Hampton y Hildebrand, 2020](https://proceedings.emac-online.org/pdfs/A2020-64727.pdf), acta de congreso | Duración de la vibración | La intermedia se percibe como premio y puede subir la compra; la corta es neutra y la larga, castigo | [ECA-lab] |

- Gordon y Zhai explican el choque con los estudios viejos: aquellas pantallas no confirmaban el contacto; las de hoy sí, con el roce del dedo. La valoración subjetiva fue más positiva que el rendimiento: los ocho del arrastre dijeron ser más rápidos y no lo fueron. — [Gordon y Zhai](https://doi.org/10.1145/3290605.3300603)
- Un clic bien afinado: pico de 1,25 g en unos 50 ms. El modelo anterior daba 0,5 g en unos 100 ms. — [Gordon y Zhai](https://doi.org/10.1145/3290605.3300603)
- Cuándo estorba [ECA-lab]: una vibración o un sonido inesperados empeoran la detección de la señal siguiente si llegan menos de 350 ms antes; a 1 050 ms ya no. — [Asplund y otros, 2020](https://arxiv.org/abs/2003.09100)

### Inferencias
- Para quien teme equivocarse, el valor está en la confianza. Eso pide vibrar en los resultados (venta guardada, cobro hecho), no en cada tecla.
- Vale en gestos donde el dedo tapa el objetivo: arrastrar, deslizar para borrar, toque largo.
- La vibración puede premiar o inhibir. No se usa para empujar conductas; refuerza la decisión de no tener rachas ni puntos.

### Vacíos
- Ninguna prueba A/B publicada por empresas de consumo. Lo más cercano es la cifra interna de una red de pagos.
- No se pudieron abrir Brewster 2007 ni Hoggan 2008: sin cifras de errores al teclear.
- Participantes jóvenes y del sector tecnológico. Nada con comerciantes de 50 a 65 años ni sobre habituación a largo plazo.

## 4. ¿Cómo cambia la percepción de la vibración con la edad?

### Conclusión
La sensibilidad baja con la edad en las frecuencias altas, que son las de los actuadores de teléfono (150 a 300 Hz). La caída es gradual hasta los 65 y se acelera después. En la yema del dedo los estudios no coinciden. No se consiguieron umbrales absolutos por edad.

### Hallazgos citados
| Estudio | Lugar y frecuencia | Personas | Resultado |
|---|---|---|---|
| [Verrillo, 1980](https://pubmed.ncbi.nlm.nih.gov/7410775/) | Palma (base del pulgar), 11 frecuencias | 5 grupos de edad media 10, 20, 35, 50 y 65 | Baja progresiva con la edad en frecuencias altas. Sin cambio a 25 y 40 Hz |
| [Gescheider, 1994, I](https://pubmed.ncbi.nlm.nih.gov/7778411/) | Palma | De 10 a 89 años | El umbral sube con la edad y más rápido después de los 65. Pierden más los receptores de Pacini, que sienten la vibración rápida. Las mujeres suelen ser más sensibles |
| [Parte II](https://pubmed.ncbi.nlm.nih.gov/7778412/) | Palma, 250 Hz | 16, de 19 a 81 | Correlación entre edad y umbral de 0,94 a 0,96. Los mayores suman peor en el tiempo: una señal corta les cuesta más |
| [Parte III, 1996](https://pubmed.ncbi.nlm.nih.gov/8725651/) | Palma, 250 Hz | 16, de 19 a 91 | Distinguir intensidades se conserva, salvo cerca del umbral |
| [Stuart, 2003](https://link.springer.com/article/10.1186/1471-2318-3-1) | Yema, antebrazo, hombro y mejilla; 30 y 200 Hz | 22 jóvenes y 22 mayores (55 a 90, media 68,6) | Umbral más alto en mayores en todo menos en la yema |
| [Venkatesan, 2015](https://pubmed.ncbi.nlm.nih.gov/25248543/) | Yema del índice; 5 a 300 Hz | 18 jóvenes y 18 mayores | Umbral más alto en mayores (p < 0,05) |
| [Lindsell y Griffin, 2003](https://eprints.soton.ac.uk/429466/) (sin verificar) | Yema; 31,5 y 125 Hz | 1 008 personas | En 25 años, unos 2 dB más a 31,5 Hz y hasta 10 dB más a 125 Hz |
| [Seah y Griffin, 2008](https://link.springer.com/article/10.1007/s00420-007-0252-6) (sin verificar) | Yema; 31,5 y 125 Hz | De 20 a 65 años | Sin efecto significativo de la edad |

Todos [ECA-lab], de corte transversal.

- Los LRA resuenan cerca de 150 Hz o entre 200 y 300 Hz, donde la piel es más sensible. La API nueva de Android garantiza al menos 10 dB sobre el umbral de detección. [Guía] — [Android, actuadores](https://developer.android.com/develop/ui/views/haptics/actuators)

### Inferencias
- El teléfono vibra en la banda donde más se pierde con la edad. Un margen de 10 dB pensado para jóvenes puede quedarse corto a los 60.
- Para 50 a 65 años: confirmaciones de fuerza media o mayor, nunca la «ligera».
- Distinguir las señales por número de golpes, no por pequeñas diferencias de fuerza.
- Un solo tic de 10 a 20 ms no debe llevar un significado importante.
- La mano que sostiene el teléfono siente con la palma. Con el teléfono sobre el mostrador casi no llega nada.

### Vacíos
- No hay umbrales en micras o dB a los 30, 50 y 65 años: los resúmenes no traen cifras y los textos completos son de pago.
- Ningún estudio con actuadores de teléfono y adultos mayores.

## 5. ¿Qué desfase entre imagen, vibración y sonido se percibe todavía como «a la vez»?

### Conclusión
Tras el toque, la vibración debe empezar antes de 50 ms, el sonido antes de 70 ms y la imagen antes de 85 a 100 ms. Entre sí, imagen y vibración toleran unos 45 ms; sonido y vibración, unos 24 ms. Lo que llega tarde se califica como peor calidad.

### Hallazgos citados
**PSS** (punto de simultaneidad subjetiva): el retraso con el que más personas dicen «fue a la vez». Todos [ECA-lab].

| Par | Medida | Fuente |
|---|---|---|
| Toque y vibración | PSS 5 ms. La calidad cae entre 70 y 100 ms. Recomendado: 5 a 50 ms | [Kaaresoja, 2014](https://doi.org/10.1145/2611387) |
| Toque y sonido | PSS 19 ms. Cae entre 70 y 100 ms. Recomendado: 20 a 70 ms | Igual |
| Toque e imagen | PSS 32 ms. Cae entre 100 y 150 ms. Recomendado: 30 a 85 ms | Igual |
| Cualquier canal a 300 ms | La peor nota de todas | Igual |
| Imagen con vibración | Imagen hasta 100 ms y vibración hasta 55 ms | [Tesis, 2016](https://theses.gla.ac.uk/7075/) |
| Imagen con sonido | Imagen hasta 95 ms y sonido hasta 70 ms | Igual |
| Vibración con sonido | Vibración hasta 25 ms y sonido hasta 100 ms | Igual |
| Imagen contra tacto | El desfase se nota desde 45 ms en promedio | [Vogels, 2004](https://doi.org/10.1518/hfes.46.1.118.30394) |
| Sonido contra tacto | Diferencia apenas perceptible: 24 ms, dure el sonido 1, 50 o 200 ms | [Adelstein, 2003](https://researchr.org/publication/AdelsteinBAW03) |

- Fuera de sincronía, la persona puede creer que el actuador está roto. La cola del actuador dura de 20 a 50 ms tras un clic de 20 ms. [Guía] — [Android](https://developer.android.com/develop/ui/views/haptics/haptics-principles)

### Inferencias
- En React Native, la orden de vibrar cruza de JavaScript a nativo. Hay que medir el retraso real en el Galaxy A16.
- Si la vibración no puede salir dentro de unos 100 ms de su evento visual, es mejor no emitirla.
- La confirmación de un resultado se dispara al aparecer la marca visual, no al terminar la animación.

### Vacíos
- Estudios con adultos jóvenes. Sin ventanas medidas para 50 a 65 años.
- Sin medición publicada del retraso háptico de Expo en gama baja.

## 6. ¿Qué dicen las guías sobre el sonido y qué se sabe de los avisos sonoros de cobro?

### Conclusión
Las guías reservan el sonido para momentos escasos y lo excluyen de lo frecuente, de lo privado y del modo silencio. El aviso sonoro de cobro tiene adopción masiva en la India, pero casi toda la evidencia es de la industria. Con la edad se pierde sobre todo por encima de 3 000 Hz.

### Hallazgos citados
**Guías** [Guía].
- Material: el sonido va en momentos estratégicos. No conviene donde se pide privacidad o discreción, con quien pidió no ser interrumpido ni en acciones frecuentes. El sonido «héroe» celebra, da la bienvenida o confirma un momento clave, y ocurre pocas veces. Los avisos deben oírse a distancia y con ruido. — [Material, aplicar sonido](https://m2.material.io/design/sound/applying-sound-to-ui.html)
- Apple: en silencio solo suena lo que la persona inicia; se callan clics y efectos. El volumen del sistema manda. Nada importante se comunica solo con sonido. — [Apple HIG, audio](https://developer.apple.com/design/human-interface-guidelines/playing-audio)

**Parlantes de cobro con QR en la India.**
- A favor: en 2023 había parlantes en unos 8,5 millones de tiendas, contra unos 4 millones que aceptaban tarjeta. Gustan en mercados y esquinas ruidosas. [Obs, prensa] — [TechCrunch, 2023](https://techcrunch.com/2023/09/04/indian-fintechs-amplify-sound-box-pitches-to-woo-merchants)
- A favor: en 2024, más de 20 millones de comerciantes usaban uno. Sirve para rebatir reclamos falsos. Google dice que su piloto redujo el tiempo de cobro, sin dar cifra. [Empresa] — [TechCrunch, 2024](https://techcrunch.com/2024/02/22/google-pay-takes-its-qr-sound-box-to-small-merchants-in-india-after-trial-run)
- En contra: un vendedor de verduras perdió 700 rupias porque el aparato no anunció un pago y no tenía cómo verificarlo. Los modelos con voz traen riesgo de órdenes imitadas o regrabadas. [Obs, prensa, un caso] — [Business Today, 2026](https://www.businesstoday.in/technology/news/story/bt-exclusive-can-the-soundbox-become-a-bank-branch-552573-2026-09-01)

**Oído y edad.**
- Pérdida auditiva incapacitante (35 dB o más en el mejor oído): 5 % de 45 a 54 años, 10 % de 55 a 64 y 22 % de 65 a 74. [Obs] — [NIDCD](https://www.nidcd.nih.gov/health/statistics/quick-statistics-hearing)
- Aporte de la edad al umbral auditivo, en dB [Guía]. — [OSHA 1910.95, apéndice F](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.95AppF)

| Edad | 1 000 Hz | 2 000 Hz | 3 000 Hz | 4 000 Hz | 6 000 Hz |
|---|---|---|---|---|---|
| Hombres, 30 | 6 | 4 | 6 | 9 | 12 |
| Hombres, 50 | 9 | 9 | 16 | 22 | 27 |
| Hombres, 60 o más | 11 | 13 | 23 | 33 | 38 |
| Mujeres, 30 | 8 | 6 | 5 | 5 | 9 |
| Mujeres, 50 | 12 | 10 | 11 | 12 | 17 |
| Mujeres, 60 o más | 14 | 12 | 16 | 17 | 22 |

- Con ruido ambiente, el sonido deja de ayudar cerca de 94 dB (sin verificar). [ECA-lab] — [Hoggan y otros, 2009](https://doi.org/10.1145/1518701.1519045)

### Inferencias
- De los 30 a los 60, la edad quita de 5 a 6 dB a 1 000 Hz y de 12 a 26 dB entre 4 000 y 6 000 Hz. Un sonido de interfaz debe llevar su energía entre 1 000 y 3 000 Hz.
- El caso de las 700 rupias marca el riesgo: quien se fía del sonido pierde cuando falla. El sonido confirma; la pantalla manda.
- Decir el monto en voz alta choca con la regla de privacidad de Material.

### Vacíos
- Ningún estudio independiente sobre vergüenza, molestia o fraude evitado con avisos sonoros.
- Sobre el Perú no se halló nada verificable.
- La norma ISO 7029:2017, con las medianas por edad y sexo, es de pago.

## 7. ¿Cuándo no vibrar?

### Conclusión
El sistema ya apaga la vibración en varios casos, así que nunca puede ser el único aviso. La app suma los casos propios: acciones frecuentes, cámara en uso y actuador que solo zumba.

### Hallazgos citados
| Situación | Qué pasa | Fuente |
|---|---|---|
| El usuario apagó la respuesta táctil | Android respeta el ajuste y desde API 33 una app normal no puede saltarlo. iPhone tiene el interruptor «System Haptics» | [Android](https://developer.android.com/develop/ui/views/haptics/haptics-apis), [Apple Support](https://support.apple.com/guide/iphone/change-sounds-and-vibrations-iph07c867f28/ios) |
| Ahorro de batería en Android | Solo pasan timbre, alarma, solicitud de comunicación y dos usos de hardware. La vibración de toque se descarta | [AOSP, VibrationSettings](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/java/com/android/server/vibrator/VibrationSettings.java) |
| Bajo consumo en iPhone | El motor háptico no hace nada | [Expo Haptics](https://docs.expo.dev/versions/latest/sdk/haptics/) |
| Modo silencio en Android | Solo se apagan las vibraciones de timbre y de notificación | [AOSP, mismo archivo](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/java/com/android/server/vibrator/VibrationSettings.java) |
| Cámara o dictado activos en iPhone | El motor háptico no hace nada | [Expo Haptics](https://docs.expo.dev/versions/latest/sdk/haptics/) |
| Grabación de audio en iPhone | Háptica y sonidos del sistema apagados de fábrica desde iOS 13 | [Apple, AVAudioSession](https://developer.apple.com/documentation/avfaudio/avaudiosession/allowhapticsandsystemsoundsduringrecording) |
| App en segundo plano en Android | Solo pasan los avisos de atención | [AOSP, mismo archivo](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/java/com/android/server/vibrator/VibrationSettings.java) |
| Actuador que solo zumba | Para toques, no vibrar | [Android](https://developer.android.com/develop/ui/views/haptics/haptics-principles) |
| Acciones muy frecuentes | Muy sutil o nada | [Android](https://developer.android.com/develop/ui/views/haptics/haptics-principles), [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/playing-haptics) |
| Personas sensibles a los estímulos | Interruptor propio y, mejor, control de fuerza, aunque el sistema tenga el suyo | [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/include-toggle-slider-for-any-haptics/) |

Todas [Guía]; el archivo de AOSP es código fuente.

### Inferencias
- Leer códigos de barras con la cámara del iPhone deja sin vibración la confirmación de lectura. Tiene que ser visual.
- Un teléfono de gama baja pasa mucho tiempo en ahorro de batería. Ahí la app no vibra aunque quiera.
- Quedarse sin internet no es un error de la persona y ocurre seguido: no lleva vibración.

### Vacíos
- No se halló cómo trata One UI de Samsung la vibración de toque en silencio y en ahorro de batería.
- No se verificó el efecto de «no molestar» sobre la vibración de toque.
- Las pautas WCAG no tratan la vibración.

## 8. ¿La respuesta multimodal ayuda más a las personas mayores o con poca experiencia digital?

### Conclusión
Sí, con un matiz: lo que más ayuda a mayores y a inexpertos es sumar sonido. Vibración con imagen, sin sonido, no ayudó a los inexpertos.

### Hallazgos citados
- Adultos mayores en una tarea de arrastrar y soltar, en tres grupos según experiencia. Los expertos respondieron bien a toda combinación. Los inexpertos rindieron bien con sonido más tacto y mal con tacto más imagen. [ECA-lab] — [Jacko y otros, 2004](https://scholars.nova.edu/en/publications/the-effects-of-multimodal-feedback-on-older-adults-task-performan/)
- Adultos mayores en pantalla táctil con doble tarea: la respuesta multimodal con señal auditiva mejoró el rendimiento y la valoración frente a la visual sola. [ECA-lab] — [Lee, Poliakoff y Spence, 2009](https://ora.ox.ac.uk/objects/uuid:82d330bc-9460-4dc8-97be-7fe4234f0b2b)
- Jóvenes y mayores responden más rápido a un estímulo visual y auditivo a la vez. Los mayores ganan más y alcanzan el tiempo de los jóvenes. [ECA-lab] — [Laurienti y otros, 2006](https://pubmed.ncbi.nlm.nih.gov/16039016/)
- El tacto añadido rinde más con varias tareas (g = 0,77) y carga alta (g = 0,84). [Meta] — [Burke y otros, 2006](https://doi.org/10.1145/1180995.1181017)

### Inferencias
- El mostrador con apuro es doble tarea y carga alta: ahí rinde el segundo canal.
- Con el sonido apagado de fábrica, la vibración no lo reemplaza del todo. Por eso cada estado lleva ícono y palabra.

### Vacíos
- Estudios de computadoras y pantallas de 2003 a 2009. Nada con teléfonos actuales ni con personas de poca escolaridad.
- No se consiguieron los números de Jacko ni de Lee.

## 9. ¿Cuántas señales distintas distingue y recuerda una persona sin entrenamiento?

### Conclusión
Con entrenamiento y actuadores de laboratorio, de 5 a 7. Sin entrenamiento y en un teléfono barato, lo prudente es 3 o 4, distinguidas por ritmo y no por fuerza.

### Hallazgos citados
- 7 íconos táctiles aprendidos en unos 3 minutos; cada uno se identifica en 2,5 s con 95 % de acierto, sin carga de trabajo. [ECA-lab] — [Chan, MacLean y McGrenere, 2005](https://www.cs.ubc.ca/labs/lci/papers/docs2005/maclean_chana.pdf)
- Señales de dos parámetros: 71 % de acierto total; el ritmo, 93 %; la aspereza, 80 %. [ECA-lab] — [Brown y otros, 2005](https://doi.org/10.1109/WHC.2005.6)
- Con un tercer parámetro: 48 %. Sube a 81 % al quitarle un nivel a uno de ellos. [ECA-lab] — [Brown y otros, 2006](https://research.monash.edu/en/publications/multidimensional-tactons-for-non-visual-information-presentation-/)
- Señales que varían frecuencia, amplitud y perfil: de 73 % a 83 % de acierto y 2,41 bits, unas 5 categorías seguras. [ECA-lab] — [Azadi y Jones, 2014](https://doi.org/10.1109/TOH.2013.2296051)
- Cuatro golpes muy seguidos se sienten como tres. [Guía] — [WWDC19 810](https://developer.apple.com/videos/play/wwdc2019/810/)

### Inferencias
- El ritmo es la dimensión más robusta. La fuerza y la textura fallan más y dependen del actuador.
- Vocabulario propuesto: tic de selección, confirmación, rechazo e hito.

### Vacíos
- Los estudios entrenan a la persona y usan actuadores dedicados. No hay cifra para personas sin entrenamiento, de 50 a 65 años, con un teléfono de gama baja.

## Reglas que salen de esta evidencia para Coddvisor

| # | Regla | Medida | Fuente | Firmeza |
|---|---|---|---|---|
| 1 | Vocabulario cerrado | 4 señales como máximo: selección, confirmación, rechazo, hito | Chan 2005; Azadi y Jones 2014; Brown 2005 | Media: laboratorio, jóvenes |
| 2 | Solo señales del sistema, por significado | iOS: éxito, error, selección. Android: CONFIRM, REJECT, SEGMENT_TICK con `performAndroidHapticsAsync`. En Android 10, nada | Apple HIG; Android; Expo | Alta |
| 3 | Sin vibración en el toque corriente | Botones, teclas y filas: 0 | Gordon y Zhai 2019; Apple; Android | Alta |
| 4 | Vibración en resultados | Venta guardada y cobro hecho: confirmación. Fallo que bloquea: rechazo | Android; Gordon y Zhai (confianza) | Media |
| 5 | Vibración donde el dedo tapa | Arrastrar, deslizar para borrar, toque largo | Gordon y Zhai: de 46,9 % a 72,4 % | Media: 8 personas |
| 6 | Si el teléfono zumba, nada en los toques | Medir en A16 y A07 el control de amplitud y las primitivas | Android | Alta como regla; falta el dato del aparato |
| 7 | Sincronía tras el toque | Vibración antes de 50 ms, sonido antes de 70 ms, imagen antes de 85 a 100 ms | Kaaresoja 2014 y 2016 | Media alta |
| 8 | Sincronía entre canales | Imagen y vibración, menos de 45 ms. Sonido y vibración, menos de 24 ms. Si pasa de unos 100 ms, no vibrar | Vogels 2004; Adelstein 2003; Android | Media |
| 9 | Duración | Clic de 10 a 20 ms. Sin vibraciones largas | Android; Apple; Hampton y Hildebrand | Media |
| 10 | Nunca solo vibración ni solo sonido | Cada estado con ícono y palabra | AOSP; Expo; Apple, audio | Alta |
| 11 | Respetar el sistema y dar interruptor propio | Un ajuste «Vibración» en la app | Apple HIG; Android | Alta |
| 12 | Fuerza para 50 a 65 años | Confirmación media o mayor. Distinguir por número de golpes. Probar con personas de esa edad | Gescheider 1994 y 1996; Verrillo 1980 | Baja: inferencia |
| 13 | Sonido | Apagado de fábrica; 0 sonidos en acciones frecuentes. Sonido de cobro opcional, sin decir montos, entre 1 000 y 3 000 Hz | Material; Apple; OSHA; prensa de la India | Alta lo primero; baja lo opcional |
| 14 | Sin vibración al quedarse sin internet | 0 | Android (frecuencia); Asplund 2020 | Media: inferencia |

### Lo que confirma, matiza o contradice de lo ya decidido
- **Confirma** «serena, con momentos especiales»: es la regla de las dos plataformas y de la evidencia.
- **Confirma** cada estado con ícono y palabra: el sistema apaga la vibración en ahorro de batería, con la cámara y por ajuste del usuario.
- **Confirma** el sonido apagado de fábrica. **Matiza**: conviene ofrecer el sonido de «cobro hecho» como opción, porque el sonido es el canal que más ayuda a mayores e inexpertos.
- **Confirma** los objetivos de 48 y 44: la vibración no mejoró la precisión al tocar.
- **Recomendación para lo pendiente**: la celebración sí lleva vibración, la señal de éxito del sistema, una vez, al empezar la animación. El sonido de celebración queda apagado de fábrica.
- **Matiza** «respuesta en 200 ms o menos»: 200 ms sirve para terminar la transición. La primera señal visual debe empezar antes de 85 a 100 ms y la vibración antes de 50 ms.
- **Matiza** la celebración de 1,5 s: la vibración no dura eso. Son uno o dos golpes al inicio.
- **Contradice** una lectura posible de «respuesta en cada toque»: si se entendía con vibración, la evidencia dice que no. La respuesta al toque es visual.
