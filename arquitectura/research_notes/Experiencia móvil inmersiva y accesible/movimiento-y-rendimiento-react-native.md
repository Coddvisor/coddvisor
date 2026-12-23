# Movimiento y rendimiento en React Native: Expo 58 y React Native 0.88 en un Android de gama baja y en iPhone

> **Correcciones.** Las correcciones a esta nota están en [verificacion.md](verificacion.md), que volvió a abrir las fuentes. La nota queda como registro de lo que encontró su línea de investigación y no se reescribió. El 22-dic-2026 solo se tradujeron los encabezados de plantilla y se agregó este aviso.

Estado al 22-dic-2026. Tipos de fuente: [Guía] guía oficial o código de la plataforma, [Proveedor] quien hace la herramienta, [Empresa] cifra propia de una empresa, [ECA-lab] medición de laboratorio, [Obs] reporte u observación, [Opinión]. «(sin verificar)»: viene de un resumen de búsqueda o de memoria, no de la página abierta. No hay ensayos aleatorios ni metaanálisis en estos temas.

Dos hilos: el de la interfaz dibuja y atiende los toques; el de JavaScript corre React y la lógica.

## 1. Animación: Reanimated, sus animaciones al estilo CSS, los worklets y la API Animated

### Conclusión
Expo 58 fija Reanimated 4.7.1, que solo funciona con la Nueva Arquitectura (el motor de dibujo Fabric y los módulos TurboModules). En transiciones cortas de transformación y opacidad cualquier motor entra en el presupuesto. El costo aparece con decenas de vistas animadas a la vez, con animaciones largas y en depuración.

### Hallazgos citados

| Pieza | Versión en Expo 58 | Nota |
|---|---|---|
| Expo SDK | 58, del 15-oct-2026 | Android 7 o superior, apunta a API 36; iOS 16.4 o superior |
| React Native y React | 0.88 (19-oct-2026) y 19.3.0 | ya existe 0.89, del 9-dic-2026 (página no abierta) |
| Reanimated y react-native-worklets | 4.7.1 y 0.13.3 | la última es 4.8.1, del 4-dic-2026 |
| Gesture Handler | ~3.3.0 | |
| react-native-screens (la pila nativa) | ~4.31.0 | |
| FlashList | ~2.3.2 | |
| react-native-keyboard-controller | 1.22.7 | |
| Lottie y Skia | ~7.5.0 y 2.14.0 | |

Fuentes: [versiones que fija Expo 58](https://raw.githubusercontent.com/expo/expo/sdk-58/packages/expo/bundledNativeModules.json) [Proveedor]; [tabla de Expo 58](https://docs.expo.dev/versions/v58.0.0) [Guía]; [React Native 0.88](https://reactnative.dev/blog/2026/10/19/react-native-0.88) [Guía]; [React Native 0.89](https://reactnative.dev/blog/2026/12/09/react-native-0.89) (sin verificar).

- Reanimated 4 solo admite la Nueva Arquitectura y separa los worklets (funciones de JavaScript que corren en el hilo de la interfaz) en `react-native-worklets`. — [Expo SDK 54](https://expo.dev/changelog/sdk-54) [Proveedor]
- Hitos de 2026: 4.4.0 (26-may) motor CSS apoyado en la plataforma en iOS; 4.7.0 (18-sep) motor nuevo de animaciones de diseño (entrada, salida y cambio de lugar) activo de fábrica y más transiciones CSS por vía nativa en Android; 4.8.0 (19-nov) elementos compartidos activos de fábrica. 4.7.2 y 4.8.1 corrigen fallos de Android: entradas y salidas, y cierres al cambiar de pantalla. — [cambios de Reanimated](https://swmansion.com/changelog/react-native-reanimated/) [Proveedor]
- Elementos compartidos (un elemento que viaja entre pantallas): de 4.2 a 4.7 van tras la bandera `ENABLE_SHARED_ELEMENT_TRANSITIONS`; duran 500 ms de fábrica; en Android piden react-native-screens 4.28 o más. — [doc de Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/shared-element-transitions/overview/) [Proveedor]
- Transiciones CSS: `transitionProperty` más `transitionDuration`. La doc desaconseja `all`. Las propiedades discretas no se animan. — [doc de Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/css-transitions/transition-property/) [Proveedor]
- Costo por cuadro en el hilo de la interfaz, en milisegundos. Moto G8 Plus (gama media según el artículo), producción con banderas, React Native 0.83, Reanimated 4.3.0:

| Vistas animadas a la vez | API nativa (librería Ease) | Reanimated, valores compartidos | Reanimated, CSS | Animated con controlador nativo |
|---|---|---|---|---|
| 10 | 2,34 | 7,25 | 5,56 | 5,13 |
| 100 | 3,92 | 11,98 | 10,26 | 9,93 |
| 500 | 6,63 | 39,94 | 23,29 | 21,85 |

  En depuración, con 50 vistas, Reanimated sube de unos 11 ms a unos 28 ms: «Debug builds lie», dice el artículo. En un iPhone 15 Pro todo queda bajo 7 ms aun con 500 vistas. En transiciones de un solo disparo (presionar, avisos, modales) el costo es despreciable con cualquier librería. — [blog de Expo, 28-abr-2026](https://expo.dev/blog/the-real-cost-of-react-native-animations-benchmarking-every-approach) [Proveedor: el autor mantiene la librería que gana]
- Guía de Reanimated: máximo 100 componentes animados a la vez en Android de gama baja y 500 en iOS. `transform` y `opacity` cuestan menos que las propiedades de diseño. Leer `.value` desde JavaScript bloquea ese hilo. — [doc de Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/) [Proveedor]
- Las banderas de camino rápido bajan el costo entre 11 % y 19 % en Android con 50 vistas. Son opcionales: pueden dar fallos visuales y alteran la detección de toques en vistas con transformación animada. — [blog de Expo](https://expo.dev/blog/the-real-cost-of-react-native-animations-benchmarking-every-approach) [Proveedor]; [doc de Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/) [Proveedor]
- React Native 0.85 (7-abr-2026) trae un motor de animación compartido para Animated y Reanimated, experimental. Con él, Animated anima el diseño con el controlador nativo (la opción que pasa la animación al hilo de la interfaz). — [React Native 0.85](https://reactnative.dev/blog/2026/04/07/react-native-0.85) [Guía]

### Inferencias
- En el hilo de la interfaz corren worklets, valores compartidos, gestos, desplazamiento, animaciones de diseño y CSS. No corren ahí el render de React ni las llamadas de vuelta a JavaScript.
- A 90 Hz el cuadro dura 11 ms. Diez vistas ya gastan de 5,6 a 7,3 ms en el Moto G8 Plus. El Helio G99 no tiene cifra publicada.
- Animated con controlador nativo basta para un disparo sin gesto. Como keyboard-controller exige Reanimated, conviene usar sus transiciones CSS para cambios de estado y los valores compartidos solo para gestos y desplazamiento.
- Expo 58 fija 4.7.1, anterior a los arreglos de 4.7.2 y 4.8.1: hay que revisar si se sube el parche. El benchmark es de 4.3.0, anterior a los motores CSS de plataforma.

### Vacíos
- Sin mediciones de Reanimated 4.7 o 4.8 en un Helio G99 ni a 90 Hz.
- La doc no dice si las animaciones CSS respetan «reducir movimiento». No revisé la compatibilidad de 4.8 con 0.88 ni la API de gestos de Gesture Handler 3.

## 2. Navegación: pila nativa, pestañas nativas y atrás predictivo

### Conclusión
La pila de Expo Router es nativa: la transición la mueve el sistema, no JavaScript. En Android dura unos 200 ms de fábrica y no acepta duración. En iOS solo algunas animaciones la aceptan. El atrás predictivo (el gesto que deja ver a dónde se vuelve antes de soltar) no existe aún entre pantallas en la pila estable, y Expo lo deja apagado.

### Hallazgos citados
- La pila de fábrica es nativa. La de JavaScript (`expo-router/js-stack`) pierde las optimizaciones de navegación de iOS. — [Expo Router, pila](https://docs.expo.dev/router/advanced/stack/) [Guía]
- `animation` admite `default`, `fade`, `fade_from_bottom`, `flip`, `simple_push`, `slide_from_bottom`, `slide_from_right`, `slide_from_left` y `none`. `animationDuration` es solo de iOS, vale 350 ms de fábrica y solo aplica a `slide_from_bottom`, `fade_from_bottom`, `fade` y `simple_push`. No cambia `default`, ni modales, ni hojas. — [Expo Router, pila](https://docs.expo.dev/router/advanced/stack/) [Guía]. React Navigation 7 da 500 ms para la misma opción — [React Navigation](https://reactnavigation.org/docs/native-stack-navigator) [Proveedor]
- Animación de fábrica en Android (recurso base): escala de 85 % a 100 % en 200 ms, más un fundido de 100 ms que empieza a los 100 ms. Hay otra variante para Android 13 o superior que no leí. — [recurso de react-native-screens](https://raw.githubusercontent.com/software-mansion/react-native-screens/main/android/src/main/res/base/anim/rns_default_enter_in.xml) [Proveedor]
- `freezeOnBlur` (no renderizar pantallas de fondo) vale `false` de fábrica — [Expo Router, pila](https://docs.expo.dev/router/advanced/stack/) [Guía]. Congelar el fondo bajó hasta 70 % el tiempo de navegación en algunas pantallas de la app de una empresa global de comercio — [su blog de ingeniería, 5-mar-2024](https://shopify.engineering/improving-shopify-app-s-performance) [Empresa]
- Android 16, apps que apuntan a API 36: las animaciones predictivas del sistema vienen activas; `onBackPressed` ya no se llama. Se sale con `android:enableOnBackInvokedCallback="false"`. — [Android 16](https://developer.android.com/about/versions/16/behavior-changes-16) [Guía]
- Expo 58: `android.predictiveBackGestureEnabled` vale `false` de fábrica. Expo 54 planeaba encenderlo en 55 o 56. — [configuración de Expo 58](https://docs.expo.dev/versions/v58.0.0/config/app/) [Guía]; [Expo SDK 54](https://expo.dev/changelog/sdk-54) [Proveedor]
- El mantenedor de react-native-screens dijo en julio de 2025 que el atrás predictivo entre pantallas muy probablemente no llegará a la versión 4. Expo 56 trae una pila v5 experimental con soporte inicial. — [discusión 2540](https://github.com/software-mansion/react-native-screens/discussions/2540) [Opinión]; [Expo SDK 56](https://expo.dev/changelog/sdk-56) [Proveedor]
- Usuarios reportan que, apuntando a API 36, el botón atrás cierra la app en Android 16; se evita con la bandera en `false`. Ningún mantenedor lo confirmó. — [discusión 2540](https://github.com/software-mansion/react-native-screens/discussions/2540) [Obs]
- Pestañas nativas (la barra del sistema): estables desde Expo 58. Límites: máximo 5 en Android; no se anidan; no se mide el alto de la barra; no se agregan en vivo; todas las pantallas se montan al iniciar; el teclado en Android pide Android 11 o superior; en iOS 26 o superior usan Liquid Glass (fondo translúcido). — [pestañas nativas](https://docs.expo.dev/router/advanced/native-tabs/) [Guía]
- En iOS 26 o superior los encabezados nativos usan Liquid Glass y no se apaga por pantalla. La salida (`UIDesignRequiresCompatibility`) desaparece en iOS 27; la otra es la pila en JavaScript. — [Expo Router, pila](https://docs.expo.dev/router/advanced/stack/) [Guía]

### Inferencias
- «Nada pasa de 200 ms» se cumple en Android de fábrica. En iOS la transición `default` es del sistema; forzar 200 ms exige `simple_push` o `fade` con `animationDuration`.
- Las pestañas nativas convienen si son 5 o menos, fijas, con ícono y palabra. Costos: montan todo al iniciar (lo pesado se difiere al primer foco) y traen fondo translúcido en iOS 26.
- Lo prudente: atrás predictivo apagado hasta que la pila v5 sea estable, y probar el botón atrás en Android 16.

### Vacíos
- Duración de la transición `default` en iOS y de la variante de Android 13 o superior.
- Estado de react-native-screens 5 (vi alfas y betas en búsquedas, sin abrir).

## 3. Hojas inferiores, diálogos y menús

### Conclusión
Hay tres familias: la hoja de la pila nativa, la hoja nativa de Expo UI y las hojas en JavaScript. No encontré comparación medida en gama baja. Por diseño, las nativas no dependen de JavaScript para el gesto ni la animación.

### Hallazgos citados

| Opción | Cómo funciona | Límites conocidos |
|---|---|---|
| Hoja de la pila nativa (`presentation: 'formSheet'`) | Pantalla de la pila. Alturas con `sheetAllowedDetents`: fracciones o `fitToContents` | Android: máximo 3 alturas; sin encabezado ni pila anidada; `flex: 1` con `fitToContents` no se muestra; agarradera solo en iOS; `sheetElevation` vale 24 |
| Hoja de Expo UI (`@expo/ui/community/bottom-sheet`) | Hoja modal de Jetpack Compose en Android y de SwiftUI en iOS. Copia la API de la librería en JavaScript más usada | Ignora las props de animación, fondo propio, pie y teclado; sin hoja persistente |
| Hoja en JavaScript (`@gorhom/bottom-sheet` 5.x) | Reanimated más Gesture Handler | Hecha sobre Reanimated 3 y Gesture Handler 2; compatibilidad con Gesture Handler 3 sin confirmar (sin verificar) |

Fuentes: [Expo Router, modales](https://docs.expo.dev/router/advanced/modals/) [Guía]; [React Navigation](https://reactnavigation.org/docs/native-stack-navigator) [Proveedor]; [hoja de Expo UI](https://docs.expo.dev/versions/latest/sdk/ui/drop-in-replacements/bottomsheet/) [Guía]; [npm](https://www.npmjs.com/package/@gorhom/bottom-sheet) (sin verificar).

- Expo recomienda el `Modal` de React Native para avisos y confirmaciones rápidas, y una pantalla modal para flujos con navegación. — [Expo Router, modales](https://docs.expo.dev/router/advanced/modals/) [Guía]

### Inferencias
- Para un panel con una o dos alturas, la hoja de la pila nativa es la de menor riesgo. Para «sin sombras» va `sheetElevation: 0`.
- La duración de las hojas nativas la fija la plataforma: es otra excepción a «abrir 200, cerrar 120».

### Vacíos
- Sin medición comparada de hojas en gama baja.
- De React Native Reusables solo confirmé que se presenta como el traslado de shadcn/ui a React Native ([repositorio](https://github.com/founded-labs/react-native-reusables) [Proveedor]). Su sitio devolvió la página vacía: falta saber si trae hoja y cómo anima diálogos y menús.

## 4. Teclado

### Conclusión
En Expo 58 la ventana ya no se achica con el teclado en Android. `KeyboardAvoidingView` solo sirve con ajuste por plataforma. La opción recomendada es react-native-keyboard-controller. Para importes: `inputMode="decimal"`.

### Hallazgos citados
- `KeyboardAvoidingView` sirve para prototipos y pide configuración por plataforma. En Android, por el borde a borde, la ventana ya no cambia de tamaño con el teclado. Sin `behavior` la vista queda bajo el teclado. Combinar `softwareKeyboardLayoutMode: 'pan'` con `behavior="padding"` mueve el campo dos veces. — [guía de teclado de Expo, 3-nov-2026](https://docs.expo.dev/guides/keyboard-handling/) [Guía]
- keyboard-controller: `KeyboardAwareScrollView` lleva a la vista el campo con foco; `KeyboardToolbar` da anterior, siguiente y listo; `KeyboardStickyView` pega una vista al borde del teclado; `useKeyboardHandler` da su posición en cada cuadro. Exige Reanimated y no va en Expo Go. — [guía de Expo](https://docs.expo.dev/guides/keyboard-handling/) [Guía]; [componentes](https://kirillzyusko.github.io/react-native-keyboard-controller/docs/guides/components-overview) [Proveedor]
- También precarga el teclado para evitar la demora del primer foco. — [repositorio](https://github.com/kirillzyusko/react-native-keyboard-controller) [Proveedor]
- React Native 0.88 declara obsoleto `InputAccessoryView` y sugiere `KeyboardStickyView`. — [React Native 0.88](https://reactnative.dev/blog/2026/10/19/react-native-0.88) [Guía]
- `inputMode` manda sobre `keyboardType`; incluye `decimal` y `numeric`. `enterKeyHint` admite `done`. `selectTextOnFocus` selecciona todo al enfocar. — [TextInput, 0.89](https://reactnative.dev/docs/textinput) [Guía]

### Inferencias
- Campo de importe: `inputMode="decimal"`, `enterKeyHint="done"`, `selectTextOnFocus`, y el botón principal dentro de `KeyboardStickyView`.
- En Android 10 es probable que el teclado no se siga cuadro a cuadro: hay que probarlo.

### Vacíos
- La doc abierta no dice qué hace keyboard-controller por versión de Android.
- Sin fuente sobre el separador decimal del teclado de Samsung según la región.

## 5. Listas largas y tablas con columna fija

### Conclusión
FlashList 2 es JavaScript puro, solo para la Nueva Arquitectura, y ya no pide tamaños estimados. No hay mediciones publicadas de la versión 2 en gama baja ni patrón documentado de tabla con columna fija: hay que prototipar y medir.

### Hallazgos citados
- Versión 2 (31-jul-2025): reescritura sin código nativo ni estimaciones; hasta 50 % menos área en blanco que la versión 1, sin decir en qué aparatos. — [blog de ingeniería de FlashList](https://shopify.engineering/flashlist-v2) [Proveedor]
- Guía: medir en producción (en desarrollo puede verse más lenta que FlatList); memorizar las props importa más en la versión 2; no usar `key` dentro de las filas; `getItemType` crea grupos de reciclado separados (reciclar es volver a usar la fila que sale de pantalla). — [doc de FlashList](https://shopify.github.io/flash-list/docs/fundamentals/performance) [Proveedor]
- Los encabezados fijos solo existen en listas verticales. — [doc de FlashList](https://shopify.github.io/flash-list/docs/usage) (sin verificar)
- Versión 1 (2022): cerca de 7,5 veces más cuadros por segundo en JavaScript que FlatList en un Moto G, según un tuit del autor. — [blog de ingeniería](https://shopify.engineering/instant-performance-upgrade-flatlist-flashlist) [Proveedor]
- Las filas pueden parpadear si se montan mientras corre una animación de Reanimated (incidencia 52373 de React Native). Para el parpadeo de estilos ligados al desplazamiento hay banderas desde React Native 0.81. — [doc de Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/) [Proveedor]

### Inferencias
- Diseño candidato: un desplazamiento horizontal nativo que envuelve la FlashList vertical, y la primera celda de cada fila con `translateX` igual al desplazamiento, movida en el hilo de la interfaz. Da inercia nativa en los dos ejes y anima una vista por fila visible (10 a 15).
- Riesgos: los dos parpadeos citados. Filas de alto fijo y un solo tipo por tabla dan el mejor reciclado.

### Vacíos
- Sin medición de FlashList 2 en un aparato barato ni patrón oficial de columna fija.

## 6. Borde a borde, barras del sistema y áreas seguras

### Conclusión
No hay salida: Expo 58 apunta a Android 16 y dibuja siempre de borde a borde (la app ocupa también la zona bajo las barras del sistema). El trabajo es de áreas seguras, barras y teclado.

### Hallazgos citados
- Android 16: la opción para salir del borde a borde queda desactivada en apps que apuntan a API 36. — [Android 16](https://developer.android.com/about/versions/16/behavior-changes-16) [Guía]
- Desde Expo 54 está activo en toda app Android y no se apaga. — [Expo SDK 54](https://expo.dev/changelog/sdk-54) [Proveedor]
- React Native 0.81 declaró obsoleto su `SafeAreaView` y recomienda `react-native-safe-area-context`. — [React Native 0.81](https://reactnative.dev/blog/2025/08/12/react-native-0.81) [Guía]
- Expo: las áreas seguras (los márgenes que dejan libres las barras y la muesca) evitan chocar con las barras; `expo-status-bar` y `expo-navigation-bar` fijan el estilo. Expo Router ya incluye el proveedor; se usa `SafeAreaView` o `useSafeAreaInsets`. — [barras del sistema](https://docs.expo.dev/develop/user-interface/system-bars/) [Guía]; [áreas seguras, 30-nov-2026](https://docs.expo.dev/develop/user-interface/safe-areas/) [Guía]
- Con pestañas nativas, Android aplica solo el margen inferior. — [pestañas nativas](https://docs.expo.dev/router/advanced/native-tabs/) [Guía]
- `userInterfaceStyle` vale `light` de fábrica. — [configuración de Expo 58](https://docs.expo.dev/versions/v58.0.0/config/app/) [Guía]

### Inferencias
- Todo botón pegado abajo debe sumar el margen inferior. Con navegación de tres botones ese margen es mayor.

### Vacíos
- No abrí fuente sobre el velo de contraste de la barra de tres botones: hay que verlo en el aparato.

## 7. Rendimiento en gama baja: aparato, presupuestos y herramientas

### Conclusión
El A16 4G y el A07 4G comparten procesador y pantalla de 90 Hz: el presupuesto real es 11 ms por cuadro, no 16. La versión de 4 GB es la que sufre. Nadie publica cifras de React Native 0.88 en estos aparatos: hay que medir en el propio teléfono.

### Hallazgos citados

| | Galaxy A16 4G | Galaxy A07 4G |
|---|---|---|
| Procesador | MediaTek Helio G99: 2 núcleos Cortex-A76 a 2,2 GHz y 6 Cortex-A55 a 2,0 GHz; gráfica Mali-G57 MP2 | El mismo |
| Memoria | 4 GB y 128 GB (probado), hasta 8 y 256; UFS 2.2 | 4, 6 u 8 GB; 64 a 256 GB; UFS 2.2 según GSMArena, eMMC 5.1 según Kimovil (sin verificar) |
| Pantalla | 6,7 pulgadas, Super AMOLED, 2340 × 1080, 90 Hz, 733 nits medidos | 6,7 pulgadas, LCD, 1600 × 720, 90 Hz; 468 nits (sin verificar) |
| Sistema | Android 14, seis actualizaciones mayores | Android 15 (sin verificar) |
| Pruebas | Geekbench 6: 728 y 1943; AnTuTu 10: unos 387 mil (sin verificar) | AnTuTu 10: unos 394 mil (sin verificar) |
| Juicio | Tirones menos frecuentes que lo usual en su precio | La base de 4 y 64 GB es lenta en el uso diario |

Fuentes: [prueba del A16 4G, 19-abr-2025](https://www.notebookcheck.net/Samsung-Galaxy-A16-4G-Review-OLED-display-smartphone-for-under-180-Euros.1002095.0.html) [ECA-lab]; [ficha del A07](https://www.notebookcheck.net/Samsung-Galaxy-A07.1169741.0.html) [Obs]; [GSMArena A16](https://www.gsmarena.com/samsung_galaxy_a16_4g-review-2770p4.php) y [GSMArena A07](https://www.gsmarena.com/samsung_galaxy_a07_4g-review-2883p4.php) (sin verificar: el sitio bloquea la lectura automática).

- Presupuesto por cuadro: 16 ms a 60 cuadros por segundo, 11 ms a 90 y 8 ms a 120. Pasarse por 1 ms pierde el cuadro entero. Más de 700 ms es un cuadro congelado. Animar traslación, rotación y transparencia cuesta mucho menos que animar el diseño. — [Android, renderizado lento](https://developer.android.com/topic/performance/vitals/render) [Guía]
- Arranque: Android mide el tiempo hasta el primer cuadro (TTID) y hasta poder usar la app (TTFD, con `reportFullyDrawn`). Se lee con `adb shell am start -S -W`. — [Android, tiempo de inicio](https://developer.android.com/topic/performance/vitals/launch-time) [Guía]
- Metas de un equipo: pantallas en menos de 500 ms y arranque en menos de 2 s, en P75 (el valor que cumple el 75 % de las sesiones). Partían de 1400 ms y unos 4 s. `inlineRequires` dio 17 % en el arranque. — [blog de ingeniería de una empresa global de comercio](https://shopify.engineering/improving-shopify-app-s-performance) [Empresa]
- Expo 56 en Android: arranque en frío cerca de 40 % más rápido; tiempo hasta interactuar de 531 ms frente a 797 ms, sin decir el aparato. Sus actualizaciones por diferencias pesan 58 % menos en promedio. Hermes V1 (el motor de JavaScript) pasa a ser el de fábrica. — [Expo SDK 56](https://expo.dev/changelog/sdk-56) [Proveedor]
- El compilador de React (memoriza componentes solo) viene en la plantilla desde Expo 54. Expo 58 activa R8 (el reductor de código de Android) en producción. — [Expo SDK 54](https://expo.dev/changelog/sdk-54) [Proveedor]; [Expo SDK 58](https://expo.dev/changelog/sdk-58) [Proveedor]
- Fuentes: el plugin de `expo-font` las incrusta al compilar y quedan listas al abrir. Los íconos de fuente salen invisibles la primera vez si no se precargan. — [fuentes en Expo](https://docs.expo.dev/develop/user-interface/fonts/) [Guía]

| Herramienta | Qué mide | Fuente |
|---|---|---|
| Flashlight | Cuadros por segundo, procesador por hilo y memoria; repite flujos de Maestro; solo Android | [doc](https://docs.flashlight.dev/) [Proveedor]; puntaje y aparato de su nube, un Galaxy A10s (sin verificar) |
| Perfetto y las barras de «perfil de GPU» | Cuadros lentos y congelados, por hilo | [Android](https://developer.android.com/topic/performance/vitals/render) [Guía] |
| Métricas de cuadros (`adb shell dumpsys gfxinfo` con `framestats`) | Por cuadro: entrada, animación, diseño, dibujo y total | [Android 7.0](https://developer.android.com/about/versions/nougat/android-7.0) [Guía] |
| React Native DevTools, panel de rendimiento | JavaScript, React, red y marcas propias; no muestra cuadros | [doc](https://reactnative.dev/docs/react-native-devtools) [Guía] |
| Reassure | Pruebas de rendimiento sobre las pruebas de componentes | [sitio](https://oss.callstack.com/reassure/) [Proveedor] |

### Inferencias
- El A07 dibuja menos píxeles pero su pantalla es más opaca al sol: el contraste importa más ahí.
- Meta inicial razonable: cuadros de 11 ms en toda animación y hasta 2 s para poder usar la app. Es prestada: primero hay que medir la línea base propia.

### Vacíos
- Ninguna cifra publicada de Expo 58 en un Helio G99. Sin evidencia sobre presupuestos de memoria.
- Los umbrales de Android vitals (5 s en frío, 2 s en tibio, 1,5 s en caliente) van de memoria (sin verificar).
- No comprobé qué variantes se venden en el Perú. El A16 5G usa otro procesador (sin verificar).

## 8. Respuesta al toque

### Conclusión
Con el `Pressable` del núcleo, el estilo «presionado» y la onda de Android salen de un manejador de JavaScript: si ese hilo está ocupado, la respuesta se atrasa. El `Touchable` de Gesture Handler 3 dibuja la respuesta en la plataforma. Dentro de listas, Android mismo espera 100 ms antes de marcar algo como presionado.

### Hallazgos citados
- `Pressable`: `unstable_pressDelay` es la espera antes de `onPressIn` y no trae valor de fábrica; el área táctil nunca sale de los límites del padre. — [Pressable, 0.89](https://reactnative.dev/docs/pressable) [Guía]
- En el código, el estado presionado dura al menos 130 ms y la pulsación larga llega a los 500 ms. — [Pressability.js](https://raw.githubusercontent.com/facebook/react-native/main/packages/react-native/Libraries/Pressability/Pressability.js) [Guía]
- `android_ripple` (la onda de Material): los manejadores de JavaScript envían a la vista las órdenes `hotspotUpdate` y `setPressed`. — [useAndroidRippleForView.js](https://raw.githubusercontent.com/facebook/react-native/main/packages/react-native/Libraries/Components/Pressable/useAndroidRippleForView.js) [Guía]
- Android espera 100 ms para saber si un toque es toque o desplazamiento; el estado presionado dura 64 ms; la pulsación larga llega a los 400 ms; el dedo puede moverse 8 dp. — [ViewConfiguration de Android](https://raw.githubusercontent.com/aosp-mirror/platform_frameworks_base/master/core/java/android/view/ViewConfiguration.java) [Guía]
- `Touchable` de Gesture Handler 3 reemplaza a los botones anteriores. Opacidad, capa de fondo y escala se hacen por completo en la plataforma. `animationDuration` vale 50 ms de entrada y 100 ms de salida y se ajusta. La onda de Android viene apagada. — [doc de Gesture Handler](https://docs.swmansion.com/react-native-gesture-handler/docs/components/touchable) [Proveedor]
- Los botones anteriores (`RectButton` y otros) quedan obsoletos. En contenedores con desplazamiento demoran el resaltado para no marcar durante un deslizamiento. Para lectores de pantalla piden una vista `accessible` con rol de botón. — [doc de Gesture Handler](https://docs.swmansion.com/react-native-gesture-handler/docs/components/buttons) [Proveedor]
- El `Pressable` de Gesture Handler conserva los 130 ms mínimos. — [doc de Gesture Handler](https://docs.swmansion.com/react-native-gesture-handler/docs/components/pressable) [Proveedor]

### Inferencias
- El `Pressable` del núcleo no añade espera propia: marca al tocar aunque el dedo vaya a desplazar, y depende de JavaScript. Los componentes nativos esperan unos 100 ms en listas de Android; la acción igual se dispara al soltar.
- Recomendación: `Touchable` para botones y filas, con entrada de 90 ms. Fuera de listas responde en el mismo cuadro.
- «Agregar un producto en menos de 100 ms» pide pintar la fila antes de escribir en SQLite, y medir desde que se suelta el dedo.

### Vacíos
- Sin mediciones publicadas de latencia entre toque y píxel en React Native en gama baja.
- No verifiqué la espera equivalente de iOS ni en qué hilo reconoce el toque `Touchable`.

## 9. Accesibilidad desde el código

### Conclusión
Reanimated apaga el movimiento con el ajuste del sistema de fábrica, pero lee el valor al abrir la app. La letra llega a 200 % en Android 14 y la pantalla puede achicarse hasta 320 dp de ancho: tablas y botones deben aguantar las dos cosas.

### Hallazgos citados
- `AccessibilityInfo.isReduceMotionEnabled()` y el evento `reduceMotionChanged`; en Android también dan verdadero con la escala de animación de transición apagada. `getRecommendedTimeoutMillis()` devuelve en Android el tiempo que la persona pidió para actuar. — [AccessibilityInfo, 0.89](https://reactnative.dev/docs/accessibilityinfo) [Guía]
- Reanimated: toda animación usa `ReduceMotion.System` de fábrica. Con el ajuste activo, `withTiming` y `withSpring` saltan al valor final, las de entrada y de diseño llegan al final al instante, y las de salida y de elementos compartidos se omiten. — [doc de Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/) [Proveedor]
- `ReducedMotionConfig` fija el modo para toda la app. `useReducedMotion` devuelve el valor de cuando arrancó la app y no vuelve a renderizar si cambia. — [ReducedMotionConfig](https://docs.swmansion.com/react-native-reanimated/docs/device/ReducedMotionConfig/) [Proveedor]; [useReducedMotion](https://docs.swmansion.com/react-native-reanimated/docs/device/useReducedMotion/) [Proveedor]
- Android 14: letra hasta 200 % con curva no lineal (lo grande crece menos). Hay que probar al 200 %. No se calcula con `fontScale`. La suma de tamaños ya no es proporcional. — [Android 14](https://developer.android.com/about/versions/14/features#non-linear-font-scaling) [Guía]
- `Text`: `allowFontScaling` vale `true`; `maxFontSizeMultiplier` pone tope (0 es sin tope); `numberOfLines` con `ellipsizeMode` corta. — [Text, 0.89](https://reactnative.dev/docs/text) [Guía]
- «Tamaño de visualización» agranda o achica todo, hasta un mínimo de 320 dp de ancho. Android pide probar a ese ancho. — [Android 7.0, cambios](https://developer.android.com/about/versions/nougat/android-7.0-changes) [Guía]
- Roles: `button`, `link` (solo para abrir una dirección externa; las acciones dentro de la app llevan `button`), `header`, `tab`, `switch`, `checkbox`, `alert`. Estados: `disabled`, `selected`, `checked`, `busy`, `expanded`. `accessibilityLiveRegion` anuncia cambios en Android. `accessibilityViewIsModal` aísla un modal en iOS. Para revisar: Accessibility Inspector de Xcode y TalkBack por `adb`. — [Accesibilidad, 0.89](https://reactnative.dev/docs/accessibility) [Guía]
- Otras herramientas: `eslint-plugin-react-native-a11y` (reglas estáticas), `react-native-accessibility-engine` (`toBeAccessible()` en pruebas de componentes) y axe DevTools Mobile — [npm](https://www.npmjs.com/package/eslint-plugin-react-native-a11y), [npm](https://www.npmjs.com/package/react-native-accessibility-engine), [Deque](https://www.deque.com/axe/devtools/mobile-accessibility/react-native/) (sin verificar). Expo 58 trae interruptores de accesibilidad en `expo-device-hub` — [Expo SDK 58](https://expo.dev/changelog/sdk-58) [Proveedor]

### Inferencias
- `ReducedMotionConfig` en modo sistema, más `reduceMotionChanged` para lo que no es Reanimated (Lottie, por ejemplo).
- Un tope de letra menor que 2 chocaría con WCAG 1.4.4, que pide 200 % (norma no abierta en esta sesión).
- En tablas, dos líneas por celda antes que cortar el texto.

### Vacíos
- No verifiqué cómo aplica React Native 0.88 la curva no lineal ni qué devuelve `PixelRatio.getFontScale()` al 200 %.
- Tamaños de letra de iOS: de memoria, 17 puntos de fábrica y hasta 53 en el máximo (sin verificar). El nombre del ajuste en Samsung («Reducir animaciones» o «Quitar animaciones») también va sin verificar.
- No confirmé el mantenimiento de las herramientas de revisión.

## 10. Animaciones de celebración: Lottie, Rive o Skia

### Conclusión
Para una celebración de 1,5 s el costo de procesador es marginal con cualquier motor. Deciden el peso y el riesgo. Lo más liviano es Reanimated solo, que ya está en el paquete.

### Hallazgos citados

| Opción | Peso que suma | Rendimiento medido |
|---|---|---|
| Reanimated, transformación y opacidad | Nada | 10 vistas: de 5,6 a 7,3 ms por cuadro en un Moto G8 Plus |
| Lottie (alineado con Expo 58) | No encontré cifra | Unos 17 cuadros por segundo en un Sony Xperia Z3 (2023) |
| Rive (motor nuevo de julio de 2026; no está en la lista de Expo 58) | Unos 12 MB de librerías nativas en Android, sumando cuatro arquitecturas (sin verificar) | Motor viejo (2023): cerca de 60 cuadros por segundo en el mismo Xperia, con más memoria total (276 MB frente a 246 MB). Motor nuevo: 24 vistas en 29 ms frente a 2716 ms, solo en un iPhone 13 mini |
| Skia | Unos 4 MB en Android y 6 MB en iOS (sin verificar) | Lottie sobre Skia: 63 % más cuadros que Lottie en gama baja, dato del proveedor (sin verificar) |

Fuentes: [blog de Expo](https://expo.dev/blog/the-real-cost-of-react-native-animations-benchmarking-every-approach) [Proveedor]; [Callstack, 11-ene-2023](https://callstack.com/blog/lottie-vs-rive-optimizing-mobile-app-animation) [ECA-lab]; [Margelo, 9-jul-2026](https://margelo.com/blog/rewriting-rive-react-native-with-nitro-modules) [Proveedor]; [nota de Wikimedia](https://phabricator.wikimedia.org/T433250), [doc de Skia](https://shopify.github.io/react-native-skia/docs/getting-started/bundle-size) y [Skottie](https://github.com/margelo/react-native-skottie) (sin verificar).

### Inferencias
- Para un hito raro no se justifica sumar Rive ni Skia. Bastan Reanimated solo o un Lottie chico.
- Pausar fuera de la vista: montar la celebración solo mientras se ve y desmontarla al terminar o al tocar. Con «reducir movimiento», mostrar el estado final quieto.

### Vacíos
- Sin cifras de Android para el motor nuevo de Rive ni del peso de Lottie. No abrí documentación sobre cómo pausa cada librería.

## 11. Errores que hacen que una app «se sienta web»

### Conclusión
Casi todos nacen de lo mismo: hacer en JavaScript lo que la plataforma ya hace sola, y probar solo en depuración o en un teléfono caro.

### Hallazgos citados

| Error | Cómo se evita | Fuente |
|---|---|---|
| Respuesta al toque que depende de JavaScript | Respuesta visual nativa | [Gesture Handler](https://docs.swmansion.com/react-native-gesture-handler/docs/components/touchable) [Proveedor] |
| Transiciones de pantalla en JavaScript | Pila nativa | [Expo Router](https://docs.expo.dev/router/advanced/stack/) [Guía] |
| Teclado que tapa el campo o lo mueve dos veces | keyboard-controller; nunca `pan` con `padding` | [guía de Expo](https://docs.expo.dev/guides/keyboard-handling/) [Guía] |
| Listas hechas recorriendo un arreglo | Lista con reciclado | [blog de Expo, 11-dic-2025](https://expo.dev/blog/from-web-to-native-with-react) [Opinión] |
| Animar ancho, alto o márgenes | Solo transformación y opacidad | [Android](https://developer.android.com/topic/performance/vitals/render) [Guía] |
| Juzgar la fluidez en depuración | Medir en producción y en un aparato lento | [Android](https://developer.android.com/topic/performance/vitals/render) [Guía] |
| Vibración en todo | Usarla poco | [blog de Expo](https://expo.dev/blog/from-web-to-native-with-react) [Opinión] |

### Inferencias
- El desplazamiento conserva la inercia nativa mientras se use ScrollView o FlashList. Se pierde al mover contenido con un gesto propio.
- Resaltar filas al instante mientras el dedo desplaza se ve ajeno a la plataforma.

### Vacíos
- No encontré un estudio que mida qué defectos notan las personas: la lista sale de guías y de opinión experta.

## Reglas que salen de esta evidencia para Coddvisor

| N.º | Regla y medida | Fuente | Firmeza |
|---|---|---|---|
| 1 | El cuadro dura 11 ms en el A16 y el A07 (90 Hz) | Android; fichas de los aparatos | Firme |
| 2 | Solo se animan transformación y opacidad | Android; Reanimated | Firme |
| 3 | Meta de 10 vistas animadas a la vez o menos; nunca más de 100 | Reanimated; benchmark de Expo | Media: otro aparato |
| 4 | Se mide en producción y en el teléfono de referencia | Expo; Android; FlashList | Firme |
| 5 | Respuesta al toque con `Touchable` de Gesture Handler, entrada de 90 ms | Gesture Handler; código de React Native | Media: falta medir |
| 6 | En listas se acepta la espera de 100 ms de Android para marcar; la acción no se atrasa | Código de Android | Media |
| 7 | Pila nativa siempre. Android queda en 200 ms; iOS usa la del sistema | Expo Router; react-native-screens | Media |
| 8 | Atrás predictivo apagado y prueba del botón atrás en Android 16 | Expo; Android 16; discusión 2540 | Media |
| 9 | Pestañas nativas si son 5 o menos y fijas; lo pesado se difiere al primer foco | Expo Router | Media |
| 10 | Hoja de la pila nativa con 3 alturas o menos y `sheetElevation: 0` | Expo Router; React Navigation | Media: sin medición |
| 11 | Teclado con keyboard-controller; importes con `inputMode="decimal"` | Expo; React Native | Firme |
| 12 | FlashList 2 con `getItemType`, filas de alto fijo y sin `key` internas. La tabla con columna fija pide prototipo | FlashList | Firme en lo general; débil en la tabla |
| 13 | Todo botón inferior suma el margen del área segura; nada usa el `SafeAreaView` del núcleo | Android 16; React Native 0.81; Expo | Firme |
| 14 | Meta inicial: hasta 2 s para usar la app y 500 ms por pantalla, en P75 | Empresa global de comercio; Android | Débil: meta prestada |
| 15 | `ReducedMotionConfig` en modo sistema, más `reduceMotionChanged` para lo que no es Reanimated | Reanimated; React Native | Media |
| 16 | Sin tope de letra menor que 2; se prueba al 200 % y a 320 dp de ancho | Android 14; Android 7 | Firme |
| 17 | Rol y estado en todo control; `button` para acciones; anuncio en totales y avisos | React Native; Gesture Handler | Firme |
| 18 | Celebración con Reanimated o un Lottie chico; se desmonta al terminar o al tocar | Benchmarks y pesos | Media |
| 19 | Fuentes incrustadas al compilar | Expo | Firme |

### Lo que confirma, matiza o contradice de lo ya decidido
- Confirma: movimiento solo con transformación y opacidad; FlashList para registros; Maestro para flujos (Flashlight lo reutiliza para medir); modo claro de fábrica; celebración corta que se salta.
- Matiza «nada pasa de 200 ms»: la transición de iOS, las hojas nativas y los elementos compartidos (500 ms de fábrica) los fija la plataforma o la librería.
- Matiza «presionar 90 ms»: el `Pressable` del núcleo mantiene el estado al menos 130 ms; con `Touchable` sí se ajusta.
- Matiza «respuesta en 200 ms y agregar en menos de 100 ms»: en listas, Android espera 100 ms para marcar. El plazo debe contarse desde que se suelta el dedo.
- Matiza «con reducir movimiento nada se desplaza»: Reanimated lo cumple solo, pero lee el ajuste al abrir; las transiciones CSS no están documentadas y las nativas las decide el sistema.
- Matiza «sin sombras en reposo»: la hoja nativa trae elevación 24 en Android.
- Contradice «sin desenfoques»: en iOS 26 o superior los encabezados y pestañas nativos usan Liquid Glass y no se apaga por pantalla; la salida desaparece en iOS 27. Evitarlo exige navegación en JavaScript, con costo de fluidez. Queda como decisión abierta.
- Matiza «tablas con primera columna fija con FlashList»: no hay patrón oficial y los encabezados fijos no existen en horizontal.
- Matiza «objetivos táctiles de 48 y 44»: el área táctil ampliada no sale de los límites del padre.
- Matiza «Android 10 o superior»: Expo 58 lo admite, pero el teclado con pestañas nativas pide Android 11.
