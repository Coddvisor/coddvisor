# Háptica: hardware e implementación en Expo y React Native

> **Correcciones.** Las correcciones a esta nota están en [verificacion.md](verificacion.md), que volvió a abrir las fuentes. La nota queda como registro de lo que encontró su línea de investigación y no se reescribió. El 22-dic-2026 solo se tradujeron los encabezados de plantilla y se agregó este aviso.

Verificado al 22-dic-2026. Háptica es la vibración que responde al toque. Cada cifra lleva su fuente y su tipo entre corchetes. «(sin verificar)» marca lo que salió de un resumen de búsqueda o de una página que no abrió.

Términos que se repiten. API: el número interno de cada versión de Android (Android 10 es la API 29). AOSP: el código abierto de Android. CDD: el documento con lo que Google pide a un fabricante. One UI: la capa de Samsung sobre Android. UIKit: la biblioteca de interfaz de Apple. AHAP: el formato de archivo de Apple para un patrón de vibración. Jest: la herramienta de pruebas unitarias.

## 1. Motores: ERM frente a LRA, qué trae la gama baja y cómo degradar

### Conclusión
El Galaxy A16 comparte su pieza de vibración con el A15, A17, A18, A26 y A27, y una tienda la rotula «Motor DC», lo que apunta a un ERM de moneda; ningún desarme lo confirma. Un ERM tarda unos 47 ms en arrancar y no puede dar el clic de 10 a 20 ms que pide Google, cuya regla para motores toscos es: entre zumbido y nada, nada.

### Hallazgos citados
- Dos motores. ERM (motor de masa excéntrica): gira un peso descentrado. LRA (actuador lineal resonante): una masa sobre un resorte que vibra a una frecuencia fija. Google dice que el LRA es el más común en Android y que resuena a 200 a 300 Hz (seco) o a unos 150 Hz (más suave). [Guía] [Actuadores](https://developer.android.com/develop/ui/views/haptics/actuators)

| Medida (g = aceleración) | ERM | LRA | Fuente |
|---|---|---|---|
| Arranque | 47 ms | 43 ms y 93 ms (dos modelos) | [TI SLOA207A, tabla 4-1, 3,6 V](https://www.ti.com/document-viewer/lit/html/SLOA207A/GUID-CFCD378D-B38A-49A3-9434-E6F27F7472C1) [Proveedor] |
| Frenado | 37 ms | 17 ms y 24 ms | Igual |
| Fuerza máxima | 0,75 g | 1,25 g y 1,75 g | Igual |
| Eficiencia | 3,95 g/W | 6,25 y 9,71 g/W | Igual |
| LRA con control de resonancia | no aplica | frena en 14,5 ms; sin él, 71,6 ms | [TI SLOA194A, tabla 4-1](https://www.ti.com/document-viewer/lit/html/SLOA194A/GUID-BB1D56D2-B369-4830-B688-13F11CC4B45B) [Proveedor] |

- Duración mínima útil. Un buen clic dura de 10 a 20 ms; tras 20 ms de señal, el motor puede seguir sonando de 20 a 50 ms más. [Guía] [Principios](https://developer.android.com/develop/ui/views/haptics/haptics-principles)
- Un impulso único de más de 20 ms «se percibe como zumbido»; por debajo de 0,1 g no se siente. [Guía] [Evaluación](https://source.android.com/docs/core/interaction/haptics/hardware), [Mapa](https://source.android.com/docs/core/interaction/haptics/compare)
- Lo que Google pide al fabricante (CDD de Android 16, sección 7.10): tener vibrador no es obligatorio. Si lo hay, «SHOULD NOT» usar ERM. Es recomendación, no obligación. [Guía] [CDD](https://source.android.com/docs/compatibility/16/android-16-cdd)
- Única medición pública por gama: 28 modelos de 10 fabricantes, 12-abr-2020. Gama alta (600 USD o más), 17; media, 5; baja (hasta 300 USD), 6. Motores: 24 LRA y 4 ERM. [Guía] [Mapa de rendimiento](https://source.android.com/docs/core/interaction/haptics/compare)

| Prueba | Pasan | Gama baja | ERM |
|---|---|---|---|
| Clic predefinido (`EFFECT_CLICK`) | 24 de 28 (85,7 %) | 4 de 6 | 1 de 4 |
| Impulso de 20 ms | 25 de 28 (89,3 %) | 4 de 6 | 1 de 4 |
| Dos fuerzas distintas (50 % y 100 %) | 9 de 28 (32,1 %) | 0 de 6 | 0 de 4 |

- Del mismo mapa. Mejor clic: 8,4 ms a 1,01 g (LRA, gama alta). Único ERM que pasó: 68,3 ms a 0,93 g. Tres de los cuatro ERM no traían el clic del fabricante. Los LRA de gama baja dieron de 9,6 a 42 ms. La tercera tabla rotula distinto a 9 aparatos; la página no lo explica.
- Galaxy A16. La pieza GH31-00800A sirve a A15 4G y 5G, M15, M35, A16 4G y 5G, A26, A17 4G y 5G, A27 y A18. [Proveedor] [Tienda de repuestos](https://2repair.parts/product/samsung-vibrating-motor-49552)
- Otra tienda la titula «Motor DC Vibration» (sin verificar: [la página](https://spares2repair.co.uk/samsung-vibration-motor-for-mobile-phone-gh31-00800a-motor-dc-vibration-SKU1553088) dio error 503; el título sale del buscador). La pieza de un plegable de gama alta se describe «LINEAR VIBRATOR». [Proveedor] [Ficha](https://shop.headlane.co.uk/shop/product/motor-linear-vibration-sm-f926u-sla0620a-26361)
- Galaxy A07: pieza GH81-28091A; la ficha no dice el tipo. [Proveedor] [Ficha](https://2repair.parts/product/samsung-sm-a075-galaxy-a07-vibrating-motor-49192)
- El A16 5G sí tiene el ajuste «Vibration intensity» con deslizador. [Empresa] [Guía de un operador](https://www.verizon.com/support/knowledge-base-309354/)
- Sin control de amplitud (la fuerza de la vibración), toda amplitud mayor que cero sube al 100 %. Se consulta con `Vibrator.hasAmplitudeControl()`. [Guía] [API de hápticos](https://developer.android.com/develop/ui/views/haptics/haptics-apis)
- Primitivas (efectos cortos que el fabricante afinó): si falta una sola, la composición entera no suena. Envolventes (curvas de fuerza y frecuencia): desde Android 16; sin soporte, se ignoran. [Guía] [Efectos a medida](https://developer.android.com/develop/ui/views/haptics/custom-haptic-effects)
- Degradar con gracia, según Google: «Given the choice of buzzy haptics or no haptics for touch feedback, choose no haptics». Si falta un efecto, «consider falling back to nothing». Se apaga el conjunto completo, no solo el efecto que falta. [Guía] [Principios](https://developer.android.com/develop/ui/views/haptics/haptics-principles), [Respuesta háptica](https://developer.android.com/develop/ui/views/haptics/haptic-feedback)
- «An entry-level phone might have only the hardware capabilities to produce a single haptic waveform.» [Guía] [Mapeo de constantes](https://source.android.com/docs/core/interaction/haptics/haptics-map-constants)

### Inferencias
- «Motor DC» (corriente continua) describe un ERM; un LRA se maneja con corriente alterna. Es lectura de un rótulo, no un dato de ficha.
- En el A16 hay que suponer un solo nivel útil. Ligero, medio y fuerte no se distinguirán. La diferencia entre señales debe venir de la pantalla.

### Vacíos
- No encontré desarme ni ficha con el tipo de motor del A16, A07, A06 o A15 (busqué iFixit, tiendas de repuestos y foros). [La guía de iFixit del A15](https://www.ifixit.com/Guide/Samsung+Galaxy+A15+Vibration+Motor+Replacement/174132) no lo nombra.
- No existe cifra pública de qué proporción de Android tiene control de amplitud, primitivas o envolventes. El mapa de 2020 es lo único, y es viejo. En el A16 se mide con `hasAmplitudeControl()`.

## 2. Android: `performHapticFeedback` frente a `Vibrator`, constantes por versión y ajustes

### Conclusión
`View.performHapticFeedback` con `HapticFeedbackConstants` no pide permiso, trae plan B de la plataforma y obedece el ajuste de respuesta táctil: es el camino que Google marca «recommended». `Vibrator` pide el permiso VIBRATE, y Google desaconseja con fuerza sus duraciones escritas a mano.

### Hallazgos citados

| | `View.performHapticFeedback` | `Vibrator` con `VibrationEffect` |
|---|---|---|
| Permiso | Ninguno | `VIBRATE` |
| Qué se pide | Una acción (`CONFIRM`, `REJECT`) | Un efecto, una duración o una curva |
| Plan B | Lo pone la plataforma | Solo en efectos predefinidos |
| Ajuste del sistema | Lo respeta siempre | Depende del uso declarado |
| Postura de Google | «recommended» | Duraciones: «strongly discourage» |

Fuentes: [Respuesta háptica](https://developer.android.com/develop/ui/views/haptics/haptic-feedback), [API de hápticos](https://developer.android.com/develop/ui/views/haptics/haptics-apis) [Guía].

| Android (API) | Constantes nuevas | Otras piezas |
|---|---|---|
| 9 o menos | `LONG_PRESS` (3), `VIRTUAL_KEY` (5), `KEYBOARD_TAP` (8), `CLOCK_TICK` (21), `CONTEXT_CLICK` (23); `KEYBOARD_PRESS`, `KEYBOARD_RELEASE`, `VIRTUAL_KEY_RELEASE`, `TEXT_HANDLE_MOVE` (27) | `createOneShot`, `createWaveform`, `hasAmplitudeControl` (26) |
| 10 (29) | Ninguna | Efectos predefinidos: `EFFECT_TICK`, `CLICK`, `HEAVY_CLICK`, `DOUBLE_CLICK` |
| 11 (30) | `CONFIRM`, `REJECT`, `GESTURE_START`, `GESTURE_END` | Primitivas, `VibrationAttributes` |
| 13 (33) | Ninguna; `FLAG_IGNORE_GLOBAL_SETTING` queda obsoleta | `USAGE_MEDIA`, `USAGE_ACCESSIBILITY` |
| 14 (34) | `TOGGLE_ON`, `TOGGLE_OFF`, `SEGMENT_TICK`, `SEGMENT_FREQUENT_TICK`, `DRAG_START`, `GESTURE_THRESHOLD_ACTIVATE`, `GESTURE_THRESHOLD_DEACTIVATE`, `NO_HAPTICS` | |
| 15 y 16 (35 y 36) | Ninguna | Envolventes y `areEnvelopeEffectsSupported` (36) |
| 37.2 | Ninguna | `VibrationEffect.Builder` con plan B automático; `MultisensoryManager` |

Fuentes: [HapticFeedbackConstants](https://developer.android.com/reference/android/view/HapticFeedbackConstants), [VibrationAttributes](https://developer.android.com/reference/android/os/VibrationAttributes), [VibrationEffect.Builder](https://developer.android.com/reference/android/os/VibrationEffect.Builder), [Bases de UX](https://source.android.com/docs/core/interaction/haptics/haptics-ux-foundation) [Guía]. La referencia fecha `VibrationEffect.Builder` en la «version 37.2» y la guía dice «Android 16 (26Q4)»: las dos páginas de Google no coinciden.

- Desde la API 33, «only privileged apps can ignore user settings for touch feedback». [Guía] [HapticFeedbackConstants](https://developer.android.com/reference/android/view/HapticFeedbackConstants)
- Qué suena por cada constante en el código de Android (el fabricante puede cambiarlo): `CONFIRM`, `VIRTUAL_KEY` y `GESTURE_START` dan `EFFECT_CLICK`. `REJECT` da `EFFECT_DOUBLE_CLICK`. `LONG_PRESS` da `EFFECT_HEAVY_CLICK`. `CONTEXT_CLICK` y `SEGMENT_TICK` dan `EFFECT_TICK`. `CLOCK_TICK` da el más suave. Todo va con el uso `USAGE_TOUCH`. [Guía] [Código de AOSP](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/java/com/android/server/vibrator/HapticFeedbackVibrationProvider.java)
- Ajustes por uso (código de Android): el toque sigue la intensidad de respuesta táctil. Una vibración sin uso declarado sigue la de multimedia. El modo silencio corta solo timbre y notificación. En segundo plano el toque no vibra. Con el ahorro de batería solo pasan timbre, alarma, pedido de comunicación y respuesta de hardware; el toque se descarta. [Guía] [VibrationSettings](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/java/com/android/server/vibrator/VibrationSettings.java)
- Pantalla de ajustes de Android: Accesibilidad, «Vibration & haptics», con interruptor general y cuatro controles: timbre, notificación, respuesta táctil y alarma. [Guía] [Ayuda de Google](https://support.google.com/accessibility/android/answer/9078946)
- One UI de Samsung: en «Sonidos y vibración» hay dos menús. «System vibration»: intensidad e interruptores para toques, teclado de marcar, teclado Samsung, carga, gestos y cámara. «Vibration intensity»: llamada, notificaciones, sistema y multimedia. [Obs] [SamMobile, 24-nov-2023](https://sammobile.com/news/control-haptic-feedback-galaxy-phones)
- Caso real en Samsung (Note 20 y S22, Android 13): la vibración de una app de notas salía «always... maximum», ignoraba el deslizador salvo en cero, y el interruptor de toques solo la bajaba un poco. [Obs] [Foro de usuarios](https://forum.obsidian.md/t/add-an-option-in-the-mobile-app-to-turn-off-vibration/72725)

### Inferencias
- Quien tiene el ahorro de batería puesto puede no sentir nada. La vibración nunca puede ser el único aviso.
- Una vibración pedida a `Vibrator` sin uso declarado queda bajo el ajuste de multimedia, no bajo el de toques. Coincide con el caso de Samsung.
- `REJECT` es un doble clic. En un motor tosco los dos pulsos pueden fundirse en un zumbido.

### Vacíos
- Samsung no publica cómo cambia este código. No verifiqué si «Touch interactions» equivale al ajuste de Android, ni si el ahorro de energía de One UI corta el toque.
- La guía de diseño háptico de One UI da principios, sin duraciones ni API. No encontré constantes propias de One UI para apps de terceros.

## 3. iOS: UIFeedbackGenerator, Core Haptics y cuándo no suena nada

### Conclusión
En iPhone la app no hace vibrar: avisa al sistema y el sistema decide. No hay forma de saber si sonó. `prepare()` solo baja la latencia si se llama con anticipación.

### Hallazgos citados
- `UIFeedbackGenerator` (iOS 10 o superior) tiene cuatro familias: impacto (ligero, medio, fuerte, rígido, suave), selección, notificación (éxito, aviso, error) y lienzo. [Guía] [Apple](https://developer.apple.com/documentation/uikit/uifeedbackgenerator), [Guías de diseño](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)
- El sistema decide «based on the device, the app state, the amount of battery power remaining, and other factors». Solo suena con hardware háptico, con la app al frente y con el ajuste de hápticos encendido. Apple pide no condicionar la llamada: «The system ignores any requests that it can't fulfill». [Guía] [Apple](https://developer.apple.com/documentation/ApplePencil/playing-haptic-feedback-in-your-app)
- `prepare()`: deja el motor listo «for a short period of time». Llamarlo y disparar de inmediato «does not improve latency». El motor vuelve al reposo tras disparar o a los pocos segundos, para ahorrar energía. Apple no publica milisegundos. [Guía] [prepare()](https://developer.apple.com/documentation/uikit/uifeedbackgenerator/prepare())
- Core Haptics (iOS 13 o superior): patrones a medida con eventos breves o continuos, con intensidad y nitidez, en código o en archivos AHAP. El motor se detiene por interrupción de audio, app suspendida o inactividad, y hay que reiniciarlo. [Guía] [Apple](https://developer.apple.com/documentation/corehaptics/preparing-your-app-to-play-haptics), [CHHapticEngine](https://developer.apple.com/documentation/corehaptics/chhapticengine)
- iPad: «Some devices don't support haptic feedback, including iPad, iPod touch, and Apple Vision Pro». [Guía] [Core Haptics](https://developer.apple.com/documentation/corehaptics/preparing-your-app-to-play-haptics)
- Expo lista cuatro casos en que el motor no hace nada: modo de bajo consumo, motor apagado en ajustes, cámara activa y dictado activo. [Guía] [Expo](https://docs.expo.dev/versions/latest/sdk/haptics/)
- Para permitir hápticos mientras graba el micrófono existe `setAllowHapticsAndSystemSoundsDuringRecording(_:)` (iOS 13). [Guía] [Apple](https://developer.apple.com/documentation/avfaudio/avaudiosession/setallowhapticsandsystemsoundsduringrecording(_:))
- Fuentes en conflicto sobre el bajo consumo: la prensa informó en 2022 que no apaga la háptica del teclado. Apple solo dice que esa háptica «might affect the battery life». [Obs] [MacRumors, 20-sep-2022](https://www.macrumors.com/2022/09/20/ios-16-haptic-keyboard-battery-life/)
- Diseño: usar cada patrón según su significado documentado, «avoid overusing haptics», preferir hápticos cortos y no estorbar a la cámara ni al micrófono. [Guía] [Guías de diseño](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)
- Novedades: iOS 17.5 trajo `init(view:)` y el generador de lienzo; `init()` figura obsoleto. [Guía] [init(view:)](https://developer.apple.com/documentation/uikit/uifeedbackgenerator/init(view:))
- Las notas de iOS 26 y de iOS 27 no mencionan hápticos: cero apariciones de «haptic», «Taptic», «UIFeedbackGenerator» o «vibration». [Guía] [iOS 27](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes), [iOS 26](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-26-release-notes)

### Inferencias
- Las tres familias de UIKit bastan para una dirección serena. Core Haptics solo haría falta para un patrón propio de hito.
- Como la app no sabe si vibró, ningún estado puede depender de la vibración.

### Vacíos
- Apple no documenta qué pasa con `UIFeedbackGenerator` en modo de bajo consumo. Hay que probarlo en un iPhone.
- No confirmé si un patrón de Core Haptics suena con «Vibración del sistema» apagada. No hay cifras públicas de latencia.

## 4. Expo y React Native: qué da `expo-haptics` 58 y qué alternativas hay

### Conclusión
`expo-haptics` 58 tiene dos caminos en Android. El viejo (`impactAsync`, `notificationAsync`, `selectionAsync`) pide a `Vibrator` duraciones de 40 a 60 ms sin mirar el aparato. El nuevo (`performAndroidHapticsAsync`) usa las constantes del sistema y es el único que cumple la guía de Google.

### Hallazgos citados
- Expo SDK 58 salió el 15-oct-2026 con React Native 0.88. `expo-haptics` va en ~58.0.8, para Android, iOS y web. [Guía] [Notas del SDK 58](https://expo.dev/changelog/sdk-58), [Expo](https://docs.expo.dev/versions/latest/sdk/haptics/)
- Permiso: el paquete agrega `VIBRATE` solo. `performAndroidHapticsAsync` no lo necesita. Expo escribe que la API `Vibrator` «is not recommended». [Guía] [Expo](https://docs.expo.dev/versions/latest/sdk/haptics/)
- `performAndroidHapticsAsync` acepta 19 tipos, entre ellos `Confirm`, `Reject`, `Virtual_Key`, `Keyboard_Tap`, `Long_Press`, `Clock_Tick`, `Segment_Tick` y `Toggle_On`. [Guía] [Expo](https://docs.expo.dev/versions/latest/sdk/haptics/)
- Lo que el camino viejo pide en Android, sin consultar `hasAmplitudeControl`, sin declarar uso y sin mirar ajustes:

| Función | Señal pedida (amplitud de 0 a 255) |
|---|---|
| Impacto ligero y suave; selección | 50 ms, amplitud 30 |
| Impacto medio y rígido | 43 ms, amplitud 50 |
| Impacto fuerte | 60 ms, amplitud 70 |
| Notificación de éxito | 40 ms, pausa de 100, 40 ms |
| Notificación de error | 60 ms, pausa de 100, 40 ms, pausa de 80, 50 ms |

Fuente: [HapticsTypes.kt](https://raw.githubusercontent.com/expo/expo/main/packages/expo-haptics/android/src/main/java/expo/modules/haptics/arguments/HapticsTypes.kt), [HapticsModule.kt](https://raw.githubusercontent.com/expo/expo/main/packages/expo-haptics/android/src/main/java/expo/modules/haptics/HapticsModule.kt) [Guía].

- El camino nuevo llama a `performHapticFeedback` sobre la vista raíz, en el hilo principal. No tiene plan B: si la versión de Android no llega, lanza `HapticTypeNotSupportedException`. Mínimos: API 30 para `confirm` y `reject`; API 34 para `toggle` y `segment`. [Guía] [Código](https://raw.githubusercontent.com/expo/expo/main/packages/expo-haptics/android/src/main/java/expo/modules/haptics/arguments/HapticsTypes.kt)
- Historial: 14.1.0 (4-abr-2025) agregó `performAndroidHapticsAsync`. 58.0.0 (10-sep-2026) arregló que ese método no hiciera nada. [Guía] [CHANGELOG](https://raw.githubusercontent.com/expo/expo/main/packages/expo-haptics/CHANGELOG.md)
- En iOS crea un generador nuevo en cada llamada y llama a `prepare()` justo antes de disparar. [Guía] [HapticsModule.swift](https://raw.githubusercontent.com/expo/expo/main/packages/expo-haptics/ios/HapticsModule.swift)
- Nueva Arquitectura (el motor interno actual de React Native): desde la 0.82 (8-oct-2025) es la única. [Guía] [React Native 0.82](https://reactnative.dev/blog/2025/10/08/react-native-0.82)

| Librería | Versión y fecha | Android | Notas |
|---|---|---|---|
| `expo-haptics` | 58.0.x, sep a oct 2026 | Dos caminos (arriba) | La mantiene Expo |
| `react-native-haptic-feedback` | 3.0.0, 29-mar-2026; la anterior, 18-sep-2024 | Primero `performHapticFeedback`; si no, `Vibrator` con `USAGE_TOUCH` desde la API 33 | 982 estrellas. Unos 35 tipos, AHAP, `setEnabled()`, doble para Jest |
| `react-native-nitro-haptics` | 0.2.3, 15-mar-2026 | Igual que Expo; sin guarda de versión | 228 estrellas, 25 cambios. Se llama desde worklets |
| `react-native-pulsar` | 1.7.0, 11-ago-2026 (nació el 1-oct-2025) | Constantes, efectos, primitivas y envolventes | Licencia MIT. Más de 150 patrones. Informa la capacidad del motor. Pide `react-native-worklets` |
| `Vibration` de React Native | Documentación de la 0.89 | `VIBRATE`; 400 ms de fábrica | En iOS dura unos 400 ms fijos |

Fuentes: [haptic-feedback](https://github.com/mkuczera/react-native-haptic-feedback), [su guía de Android](https://mkuczera.github.io/react-native-haptic-feedback/guide/android.html) y [su registro](https://registry.npmjs.org/react-native-haptic-feedback); [nitro-haptics](https://github.com/oblador/react-native-nitro-haptics), [su código](https://raw.githubusercontent.com/oblador/react-native-nitro-haptics/master/android/src/main/java/com/haptics/HybridHaptics.kt) y [su registro](https://registry.npmjs.org/react-native-nitro-haptics); [Pulsar](https://docs.swmansion.com/pulsar/sdk/react-native/) y [su registro](https://registry.npmjs.org/react-native-pulsar); [Vibration](https://reactnative.dev/docs/vibration) [Proveedor y Guía].

- Worklet: función de JavaScript que corre en el hilo de la interfaz. Expo recomienda Pulsar para patrones a medida y «worklet support». [Guía] [Expo](https://docs.expo.dev/versions/latest/sdk/haptics/)
- Fuentes en conflicto: `react-native-haptic-feedback` dice que `VibrationEffect` no pide permiso en Android moderno; [Google](https://developer.android.com/develop/ui/views/haptics/haptics-apis) dice que siempre lo pide. [Proveedor] [Guía de Android](https://mkuczera.github.io/react-native-haptic-feedback/guide/android.html)
- Pulsar no dice si respeta los ajustes del sistema; solo documenta su propio `enableHaptics`. [Proveedor] [Pulsar](https://docs.swmansion.com/pulsar/sdk/react-native/)

### Inferencias
- En un motor sin control de amplitud, las amplitudes 30, 50 y 70 suben al 100 %. Con 43 a 60 ms, el camino viejo da un zumbido a toda fuerza: lo contrario de lo que pide Google.
- Respeta mejor el ajuste de Android todo lo que pasa por `performHapticFeedback`.
- `expo-haptics` basta para Coddvisor. Pulsar o `nitro-haptics` solo se justifican si se mide que el hilo de JavaScript retrasa la señal.
- En iOS, el `prepare()` inmediato de Expo no baja la latencia, según el propio texto de Apple.

### Vacíos
- No pude abrir las páginas de npm (error 403): no hay descargas semanales.
- La documentación no dice si `expo-haptics` se puede llamar desde un worklet.

## 5. Capa de señales con nombre

### Conclusión
Las plataformas ya nombran por significado: Android por acción, Apple por resultado, y Android estrena una biblioteca de fichas. La capa propia es una tabla: señal, tipo en iOS, constante en Android, versión mínima y plan B.

### Hallazgos citados
- Google: las apps deben usar constantes «action-oriented», y así «the platform can provide fallback behavior». Si la acción está cubierta, «use that constant». [Guía] [Principios](https://developer.android.com/develop/ui/views/haptics/haptics-principles)
- Google publicó el Multisensory Design System: «a tokenized component library for consistent audio and haptics». Trae 23 fichas, entre ellas `TOKEN_TAP_LOW_EMPHASIS`, `TOKEN_SUCCESS`, `TOKEN_FAILURE` y `TOKEN_SWITCH_ON`. Solo existe desde la versión 37.2. [Guía] [MSDS](https://developer.android.com/develop/ui/views/haptics/msds), [MultisensoryManager](https://developer.android.com/reference/android/os/multisensory/MultisensoryManager)
- Apple: si el uso documentado de un patrón no encaja, no se usa para otra cosa. Cada háptico necesita una relación causal clara con su acción. [Guía] [Guías de diseño](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)
- Ejemplo publicado: una app de código abierto para el hogar define siete señales (éxito, aviso, falla, ligero, medio, fuerte, selección). En Android hace «best-effort match» con las constantes. [Proveedor] [Documentación](https://companion.home-assistant.io/docs/integrations/haptics)
- Límites de percepción: dos fuerzas se distinguen si difieren 1,4 veces o más. No más de tres niveles (0,5, 0,7 y 1,0). Una pausa de 5 a 10 ms no se nota; hacen falta 50 ms o más. [Guía] [Efectos a medida](https://developer.android.com/develop/ui/views/haptics/custom-haptic-effects)
- Fuerza según importancia: lo muy frecuente, muy sutil; enviar un formulario, más fuerte que un interruptor. `CONFIRM` es corto y ligero; `REJECT`, más fuerte. [Guía] [Principios](https://developer.android.com/develop/ui/views/haptics/haptics-principles), [Respuesta háptica](https://developer.android.com/develop/ui/views/haptics/haptic-feedback)

### Inferencias
Propuesta armada con esas fuentes (falta probarla en el A16):

| Señal | Cuándo | iPhone | Android | Android 10 | Plan B |
|---|---|---|---|---|---|
| toque | Tecla del teclado de cobro | Impacto ligero | `Keyboard_Tap` | Igual | Nada |
| elegido | Talla, color, medio de cobro | Selección | `Segment_Tick` (API 34); si no, `Clock_Tick` | `Clock_Tick` | Nada |
| hecho | Venta cobrada, día cerrado | Notificación de éxito | `Confirm` (API 30) | `Virtual_Key` | Ícono y palabra |
| rechazado | Error que bloquea tras una acción | Notificación de error | `Reject` (API 30) | `Long_Press` | Ícono y palabra |
| hito | Primera venta, primer cierre | Notificación de éxito | `Confirm` | `Virtual_Key` | La animación |

- El hito usa la misma vibración que «hecho». En un motor de un solo nivel no hay «más fuerte» sin zumbido; la diferencia la pone la animación.
- Dos pulsos seguidos para el hito se confundirían con «rechazado», que es un doble clic.

### Vacíos
- No pude abrir dos artículos de diseño sobre fichas hápticas entre plataformas (error 403). No encontré la tabla publicada de una app de consumo grande.

## 6. Costos: batería y latencia

### Conclusión
La batería no es el problema: un clic gasta menos de 2 µAh (millonésimas de amperio hora). La latencia sí: el margen de laboratorio para sentir el toque como simultáneo es de 5 a 50 ms, y un ERM ya gasta unos 47 ms en arrancar.

### Hallazgos citados
- Energía por clic a 5 V: ERM, 124 mA durante 50 ms, 1,72 µAh. LRA, 52,6 mA durante 40 ms, 0,58 µAh, un 67 % menos. [Proveedor] [TI SLOA194A, sección 2.2](https://www.ti.com/document-viewer/lit/html/SLOA194A/GUID-FE02BC80-70A6-4323-BDB1-502620A3FFF1)
- Android descarta la vibración de toque con el ahorro de batería. [Guía] [VibrationSettings](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/java/com/android/server/vibrator/VibrationSettings.java)
- Latencia aceptable en botones de pantalla táctil. Sola: visual de 30 a 85 ms, sonora de 20 a 70 ms, táctil de 5 a 50 ms. Juntas: visual hasta 100 ms y táctil hasta 55 ms. [ECA-lab] [Tesis de Kaaresoja, Universidad de Glasgow, 2016](https://theses.gla.ac.uk/7075)
- Si el háptico va fuera de tiempo con lo que se ve, la persona puede creer que el motor está roto. [Guía] [Principios](https://developer.android.com/develop/ui/views/haptics/haptics-principles)
- Costo de cruzar de JavaScript a nativo, en 100 000 llamadas: módulos de Expo, 434,85 ms; Turbo, 115,86 ms; Nitro, 7,27 ms. El autor avisa que son casos extremos. [Proveedor] [Nitro](https://nitro.margelo.com/docs/what-is-nitro)

### Inferencias
- Trescientos pulsos al día en un ERM son 0,5 mAh (cálculo propio). Frente a una batería de unos 5 000 mAh (ficha no abierta) es cerca del 0,01 %.
- Cruzar a nativo cuesta unos 4 µs por llamada aun en el peor caso. El riesgo real es un hilo de JavaScript ocupado (guardar en SQLite, redibujar) en un teléfono lento.
- La señal se pide primero y el trabajo pesado después. «Hecho» se pide cuando el resultado aparece en pantalla.
- El tope ya decidido de 200 ms vale para lo visual. Para la vibración, el margen de laboratorio es 50 a 55 ms.

### Vacíos
- No encontré ninguna medición publicada de la latencia entre toque y vibración con `expo-haptics` o React Native, y menos en gama baja. Solo hay promesas de proveedores, sin cifras.
- No encontré medición del gasto de batería de la háptica de interfaz en un teléfono entero.

## 7. Vibración del sistema apagada e interruptor propio

### Conclusión
Si la persona apagó la vibración, la app no hace nada y no avisa: las dos plataformas lo resuelven solas cuando se usan sus señales. Apple pide además que la háptica sea opcional, y el caso de Samsung muestra que un interruptor propio evita quejas.

### Hallazgos citados
- Android: `performHapticFeedback` «honors the system setting». Una implementación a medida puede leer `HAPTIC_FEEDBACK_ENABLED`. [Guía] [Respuesta háptica](https://developer.android.com/develop/ui/views/haptics/haptic-feedback), [API de hápticos](https://developer.android.com/develop/ui/views/haptics/haptics-apis)
- iOS: la app no puede leer el ajuste. Lo dice un hilo de usuarios de 2020, sin respuesta del personal de Apple. [Opinión] [Foro de Apple](https://developer.apple.com/forums/thread/128238)
- Apple: «Let people turn off or mute haptics, and make sure people can still enjoy your app or game without them». [Guía] [Guías de diseño](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)
- Google: demasiada vibración «may lead the user to quickly turn off all haptics». [Guía] [Principios](https://developer.android.com/develop/ui/views/haptics/haptics-principles)
- La app de un asistente de IA de consumo masivo trae su propio interruptor en Ajustes, y lo muestra solo en aparatos compatibles. [Empresa] [Ayuda](https://help.openai.com/en/articles/8144762-haptic-feedback-in-the-chatgpt-android-app)
- Una app de notas sin interruptor recibió quejas de oct-2023 a ene-2024: vibración «annoying and loud». Su equipo respondió que era cosa del sistema. [Obs] [Foro](https://forum.obsidian.md/t/add-an-option-in-the-mobile-app-to-turn-off-vibration/72725)
- La app de código abierto para el hogar sigue el ajuste del sistema en iOS y ofrece su propio interruptor en Android. [Proveedor] [Documentación](https://companion.home-assistant.io/docs/integrations/haptics)

### Inferencias
- Conviene un interruptor propio, «Vibración al tocar», encendido de fábrica: la señal ya hereda lo que la persona eligió en su teléfono.
- No conviene compensar la vibración apagada con sonido.

### Vacíos
- No encontré qué proporción de personas apaga la háptica del sistema.
- No encontré cómo lo resuelven las apps de mensajería ni las billeteras: la búsqueda por nombre no devolvió nada.

## 8. Cómo se prueba

### Conclusión
Una máquina puede probar qué señal se pidió, no qué se sintió. El simulador y Maestro no sienten nada; el teléfono de referencia en la mano y sobre el mostrador es insustituible.

### Hallazgos citados
- Pruebas unitarias: Expo trae dobles de prueba de fábrica para sus paquetes con `jest-expo`. [Guía] [Expo](https://docs.expo.dev/modules/mocking/)
- El patrón es afirmar la llamada, por ejemplo con `toHaveBeenCalledWith("notificationSuccess", ...)`. [Proveedor] [Guía de pruebas](https://mkuczera.github.io/react-native-haptic-feedback/guide/testing.html)
- Registro en el aparato: `adb shell dumpsys vibrator_manager` lista las vibraciones recientes, y `adb shell cmd vibrator_manager feedback` dispara una constante. (sin verificar: sale de mensajes de cambios de AOSP vistos en el buscador)
- Android registra el motivo de cada descarte: ajustes, ahorro de energía, segundo plano o modo de timbre. [Guía] [VibrationSettings](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/java/com/android/server/vibrator/VibrationSettings.java)
- Maestro tiene 48 órdenes; ninguna observa vibración. [Guía] [Maestro](https://docs.maestro.dev/api-reference/commands)
- iOS: Core Haptics no corre en el simulador. [Proveedor] [haptic-feedback](https://github.com/mkuczera/react-native-haptic-feedback)

### Inferencias
- Tres capas. Unitaria: cada señal de la tabla pide lo esperado por plataforma y versión, y nada con el interruptor apagado. Registro: `dumpsys` en el A16 confirma que la vibración salió o por qué se descartó. Manual: lista de comprobación en el A16.
- La lista manual cubre: en la mano y sobre vidrio o madera; intensidad al mínimo y al máximo; toques apagados; ahorro de batería puesto; modo silencio.
- La latencia se mide con video en cámara lenta del toque y del teléfono.

### Vacíos
- No confirmé si el emulador de Android informa un vibrador ni si llena el registro.
- El formato de `dumpsys` cambia por versión; no lo verifiqué en One UI.

## 9. Riesgos conocidos

### Conclusión
Los tres riesgos del mostrador son reales y tienen fuente: la vibración larga cansa y lleva a apagarlo todo, el teléfono apoyado suena, y dos unidades del mismo modelo no vibran igual.

### Hallazgos citados
- Vibración larga. Demasiada vibración puede ser «annoying and even numbing to the hands». Una larga y súbita sobresalta y produce zumbido audible. [Guía] [Principios](https://developer.android.com/develop/ui/views/haptics/haptics-principles), [Bases de UX](https://source.android.com/docs/core/interaction/haptics/haptics-ux-foundation)
- Repetición en motor tosco: los intervalos se borran y «the outcome is one long buzz». [Guía] [Bases de UX](https://source.android.com/docs/core/interaction/haptics/haptics-ux-foundation)
- Superficie dura. En la mano casi no suena porque los dedos son blandos; sobre una mesa, el teléfono «hits the surface causing a noise». [Proveedor] [Precision Microdrives](https://www.precisionmicrodrives.com/reducing-audible-noise-in-vibration-motors)
- Samsung admite que la intensidad y el sonido cambian «on hard surfaces like desks or tables». [Empresa] [Samsung](https://www.samsung.com/ae/support/mobile-devices/why-the-vibration-mode-does-not-work-properly-on-galaxy-s22-series/)
- Diferencias entre unidades: 21 LRA con la misma ficha (230 Hz) cayeron en 7 grupos de frecuencia real. Con control de resonancia la fuerza fue pareja; sin él, «mixed results». [Proveedor] [TI SLOA188A](https://ti.com/document-viewer/lit/html/SLOA188A/GUID-E5CABAEF-EEBA-40A0-ABEA-01AC6192239E)
- Sorpresa: la respuesta háptica «should never come as a surprise»; debe seguir a una acción o a un cambio visible. [Guía] [Apple](https://developer.apple.com/documentation/ApplePencil/playing-haptic-feedback-in-your-app)

### Inferencias
- Un teléfono apoyado en un mostrador de vidrio convierte cada pulso en un golpe audible. Otra razón para pulsos únicos y cortos.
- Perder internet no es una acción de la persona: no lleva vibración.
- Una venta que sube sola con la app en segundo plano tampoco vibra; Android y iOS la descartarían.

### Vacíos
- No encontré mediciones de ruido de un teléfono vibrando sobre vidrio o madera, ni datos de variación entre unidades de un mismo Galaxy A.

## Reglas que salen de esta evidencia para Coddvisor

| N.º | Regla | Medida | Fuente | Firmeza |
|---|---|---|---|---|
| 1 | En Android solo se llama `performAndroidHapticsAsync`. Nunca `impactAsync`, `notificationAsync`, `selectionAsync` ni `Vibration` | 0 duraciones escritas a mano | Guía de Google; código de Expo | Alta |
| 2 | Ningún impulso propio pasa de 20 ms; en motor tosco, el plan B es no vibrar | 20 ms; 0 zumbidos | Evaluación de hardware y principios de Android | Alta |
| 3 | Cinco señales con nombre (toque, elegido, hecho, rechazado, hito), como datos del paquete de componentes | 5 señales; tope de 3 niveles de fuerza | Principios de Android; guías de Apple | Alta el método; media la tabla, hasta probarla en el A16 |
| 4 | Guarda de versión por señal, con plan B | API 30 para `Confirm` y `Reject`; API 34 para `Segment_Tick` | Código de Expo | Alta |
| 5 | La vibración nunca es el único aviso | 100 % de las señales con ícono y palabra | Apple; código de Android | Alta |
| 6 | No se salta ni se lee el ajuste del sistema; con vibración apagada no hay aviso ni sonido de reemplazo | 0 excepciones | Android API 33; Apple | Alta |
| 7 | Interruptor propio «Vibración al tocar», encendido de fábrica | 1 interruptor | Guías de Apple; caso en Samsung | Media |
| 8 | La señal se pide antes del trabajo pesado y se mide en el A16 | Meta de 50 ms del toque a la vibración | Tesis de Glasgow (laboratorio, otra población) | Media |
| 9 | El hito vibra igual que «hecho»: un pulso | 1 pulso; 0 patrones largos | Principios de Android; mapa de 2020 | Media |
| 10 | No se vibra en navegación, listas ni tablas; «toque» solo en el teclado de cobro | 0 vibraciones al desplazar | Principios de Android; guías de Apple | Media |
| 11 | Sin vibración por eventos que la persona no causó (sin internet, sincronización) | 0 | Apple; código de Android | Alta |
| 12 | `expo-haptics` 58.0.0 o superior, envuelto en el paquete de componentes. Otra librería solo si se mide que JavaScript retrasa la señal más de 50 ms | 58.0.0; 50 ms | CHANGELOG de Expo; tesis de Glasgow | Alta la versión; media el umbral |
| 13 | Prueba unitaria de cada señal, más lista manual en el A16, en la mano y sobre el mostrador | 5 señales por 2 plataformas | Expo; Maestro; Samsung | Alta |

### Lo que confirma, matiza o contradice de lo ya decidido
- Confirma «serena, con momentos especiales»: Google («less is more») y Apple («avoid overusing») piden lo mismo.
- Confirma «cada estado con ícono y palabra»: la vibración puede no sonar por ahorro de batería, ajuste apagado, cámara, dictado o iPad.
- Confirma «todo valor es un dato con nombre» y «la app no importa módulos nativos fuera de su paquete de componentes»: las plataformas ya nombran sus señales, y la capa vive en ese paquete.
- Confirma celebrar solo hitos raros: la fuerza crece con la importancia y baja con la frecuencia.
- Matiza «vibración fuerte solo en hitos»: en un A16 «fuerte» probablemente no existe sin zumbido. El hito se distingue por la animación.
- Matiza «respuesta a un toque en 200 ms o menos» y «nada pasa de 200 ms»: valen para lo visual. La vibración necesita llegar en unos 50 ms y durar 20 ms o menos por impulso.
- Matiza lo no resuelto. Sí conviene una vibración en la celebración, corta y con la constante del sistema, encendida de fábrica porque hereda el ajuste del teléfono. El sonido sigue apagado de fábrica; esta investigación no lo cubrió.
- Contradice un supuesto posible, no una decisión escrita: usar las funciones de estilo iPhone de `expo-haptics` en las dos plataformas. En Android van contra la guía de Google.
