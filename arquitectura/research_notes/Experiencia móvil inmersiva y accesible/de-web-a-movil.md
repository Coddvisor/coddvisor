# De web a móvil: cómo se rediseña un sistema de gestión para el teléfono

> **Correcciones.** Las correcciones a esta nota están en [verificacion.md](verificacion.md), que volvió a abrir las fuentes. La nota queda como registro de lo que encontró su línea de investigación y no se reescribió. El 22-dic-2026 solo se agregó este aviso.

*Notas del 22-dic-2026. Tipos de evidencia: [ECA] ensayo aleatorio, [ECA-lab] experimento de laboratorio, [Obs] observacional, [Guía] guía oficial o norma, [Empresa] cifra de la propia empresa, [Proveedor], [Encuesta], [Opinión]. «(sin verificar)» marca lo que salió de un resumen porque la fuente no abrió. Las cifras usan punto decimal.*

## 1. ¿Qué principios se usan para pasar de escritorio a teléfono y en qué falla una web adaptable?

### Conclusión
Se rediseña por tarea, no por pantalla. «Una cosa por pantalla» sirve a quien es nueva o hace la tarea pocas veces. Quien la repite todo el día necesita una pantalla compacta.

### Hallazgos con su fuente
- El teléfono impone cinco límites: pantalla chica, sesiones cortas con interrupciones, una sola ventana, dedo en vez de ratón y red variable. La sesión media dura 72 segundos; en escritorio, 150. De ahí salen las reglas: guardar el estado siempre, mostrar primero lo esencial, reducir el tecleo, dar «deshacer» y usar cámara, ubicación y huella. 151 participantes en 7 años. [Obs] — [NN/g, 2015](https://www.nngroup.com/articles/mobile-ux/)
- «Una cosa por página» (una pregunta o una decisión por pantalla) ayuda a entender, a usar el teléfono y a recuperarse de un error. Las páginas se juntan solo si la investigación lo muestra; el ejemplo es personal que repite la tarea. [Guía] — [GOV.UK, 2018](https://www.gov.uk/service-manual/design/form-structure)
- Un asistente (un formulario partido en pasos) baja los errores y el agobio, cuesta más toques y frustra a quien ya sabe. Conviene a personas nuevas o a procesos poco frecuentes. [Opinión] — [NN/g, 2017](https://www.nngroup.com/articles/wizards/)
- Revelación progresiva (mostrar lo frecuente y dejar lo raro a un toque): mejora aprendizaje, rapidez y errores. Con más de 2 niveles, la usabilidad cae. [Opinión] — [NN/g, 2006](https://www.nngroup.com/articles/progressive-disclosure/)
- Reescribir un sitio para personas con poca práctica lectora subió su éxito de 46 % a 82 %, y el de las demás de 68 % a 93 %. 50 participantes. [ECA-lab] — [NN/g, 2005](https://www.nngroup.com/articles/writing-for-lower-literacy-users/)
- Estudio con más de 100 personas y 100 apps: los iconos con etiqueta «se usan mucho más»; tras una acción importante hace falta una respuesta visible; saltar de la app a una página web frustra. [Empresa] — [Google, 2016](https://www.thinkwithgoogle.com/_qs/documents/2544/Principles_of_Mobile_App_Design-_Download_the_Complete_Guide.pdf)
- La regla de «tres clics» no tiene respaldo: nadie abandona por pasar de 3. Importa el costo de cada paso. [Opinión] — [NN/g, 2019](https://www.nngroup.com/articles/3-click-rule/)

| Error típico de la web encogida | Evidencia |
|---|---|
| Menú escondido | Más de 20 % menos de descubrimiento (sección 2) |
| Formularios de varias columnas | Más campos saltados; 16 % de los sitios aún lo hace [Obs] — [Baymard, 2023](https://baymard.com/blog/avoid-multi-column-forms) |
| Teclado genérico para números | 54 % de 48 sitios móviles fallaba en 2015 [Obs] — [Baymard](https://baymard.com/blog/mobile-touch-keyboards) |
| Ignora el «atrás» del sistema | Android 16 activa por defecto el «atrás predictivo» (el gesto de volver muestra a dónde lleva) y obliga a dibujar de borde a borde [Guía] — [Android](https://developer.android.com/about/versions/16/behavior-changes-16) |

### Inferencias
- Hay dos ritmos. Paso a paso: registro, guía del RUC, primer producto, cierre del día. Compacto: vender y cobrar.
- Con sesiones de 72 segundos y un mostrador que interrumpe, una venta a medias debe sobrevivir a que la persona salga de la app.

### Vacíos
- No encontré casos publicados de un sistema de gestión llevado de escritorio a teléfono con medidas de antes y después. La evidencia viene de comercio electrónico, trámites y apps de consumo.

## 2. Navegación: del menú lateral a la barra inferior con «Más»

### Conclusión
Lo visible gana a lo escondido, con cifras. «Más» se comporta como menú escondido: ahí va solo lo poco frecuente, y lo importante se enlaza también desde Inicio.

### Hallazgos con su fuente
| Hallazgo | Cifra | Fuente y tipo |
|---|---|---|
| Menú escondido frente a visible, 179 participantes y 6 sitios | En el teléfono el menú se usó en 57 % de los casos si estaba escondido y en 86 % si una parte quedaba a la vista. Descubrir contenido cayó más de 20 %. La tarea tomó 15 % más y se sintió 21 % más difícil. Regla: con 4 enlaces o menos, todos visibles; con más, lo importante se enlaza también desde la página | [NN/g, 2016](https://www.nngroup.com/articles/hamburger-menus/) [ECA-lab] |
| Spotify cambió el menú escondido por barra inferior | +9 % de toques en general y +30 % en las entradas del menú | [TechCrunch, 2016](https://techcrunch.com/2016/05/03/spotify-ditches-the-controversial-hamburger-menu-in-ios-app-redesign/) [Empresa] |
| Android | Barra inferior para 3 a 5 destinos de igual importancia. Desde 2025 el cajón lateral (el menú que sale del costado) queda en retiro | [Android](https://developer.android.com/develop/ui/compose/components/navigation-bar) [Guía]; [9to5Google, 2025](https://9to5google.com/2025/05/14/material-3-expressive-navigation/) [Guía], citada por prensa |
| Apple (actualizada el 8-jun-2026) | Barra siempre visible y con etiquetas. No se ocultan ni se apagan pestañas. Se evita la pestaña «Más»: lo que guarda cuesta alcanzarlo y notarlo | [Apple](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md) [Guía] |
| Cómo se sostiene el teléfono: 1,333 observaciones, 780 tocando | 49 % con una mano, 36 % acunado (una mano sostiene y la otra toca), 15 % con dos. 75 % toca solo con un pulgar. El dedo acierta en 7 mm al centro y necesita 12 mm en las esquinas | [Hoober, 2013](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php); [2017](https://www.uxmatters.com/mt/archives/2017/03/design-for-fingers-touch-and-people-part-1.php) [Obs] |
| Samsung | Arriba se mira, abajo se toca | [One UI](https://developer.samsung.com/one-ui/layout/basic.html) [Guía] |
| Personas nuevas con el teléfono, 90 entrevistas en 4 países | 56 de 90 no entendían menús de varios niveles | [Medhi y otros, 2009](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/medhi_chi2009.pdf) [Obs] |
| Expo Router | Pestañas nativas con ruta estable desde el SDK 58. En Android, 5 como máximo | [Expo](https://docs.expo.dev/router/advanced/native-tabs/) [Guía] |

### Inferencias
- Con 11 pantallas, 4 destinos más «Más» respeta los límites citados.
- Pros de la barra: dice dónde está la persona y queda al pulgar. Contras: gasta alto de pantalla, y lo que cae en «Más» se usa menos.

### Vacíos
- No hallé estudios de la pestaña «Más» con personas de poca práctica. El estudio de NN/g midió sitios web, no apps.
- La página de Material 3 no abrió; el «3 a 5» sale de la documentación de Android.

## 3. Formularios y entrada de datos

### Conclusión
Una columna, etiqueta arriba y siempre visible, el teclado justo, validar al salir del campo y pocas opciones a la vista. Casi todo lo medido viene de la web.

### Hallazgos con su fuente
| Práctica | Qué se midió | Fuente y tipo |
|---|---|---|
| Una columna | Menos campos saltados y errores. Caben 2 o 3 campos en una línea si son un mismo dato, como una fecha | [Baymard, 2023](https://baymard.com/blog/avoid-multi-column-forms) [Obs] |
| Etiqueta arriba | El ojo salta de etiqueta a campo en 50 ms; con la etiqueta a la izquierda, 500 ms. Formularios de 4 campos; no dice cuántos participantes | [Penzo, 2006](https://www.uxmatters.com/mt/archives/2006/07/label-placement-in-forms.php) [ECA-lab] |
| Texto de ejemplo dentro del campo | Desaparece al escribir, se confunde con un dato y se lee mal | [NN/g, 2014](https://www.nngroup.com/articles/form-design-placeholders/) [Opinión] |
| Teclado correcto | 54 % de 48 sitios no lo mostraba. Las teclas del teclado numérico son 521 % más grandes | [Baymard, 2015](https://baymard.com/blog/mobile-touch-keyboards) [Obs] |
| Autocompletar | 75 % menos abandono y 35 % menos tiempo. Es correlación, en Estados Unidos | [Chrome, 2024](https://developer.chrome.com/blog/autofill-insights-2024) [Empresa] |
| Validar en el momento | +22 % de éxito, −22 % de errores, −42 % de tiempo. 22 participantes. Lo mejor: al salir del campo. Lo peor: antes de escribir | [Wroblewski, 2009](https://alistapart.com/article/inline-validation-in-web-forms/) [ECA-lab] |
| Validar en el momento | 31 % de los sitios no lo hace. El error se borra apenas se corrige | [Baymard, 2024](https://baymard.com/blog/inline-form-validation) [Obs] |
| Botones de menos y más | Para ajustes chicos cerca de un valor usual. Llevan campo para escribir, valor inicial y botones de 1 cm. No sirven para precios. Crítica experta | [NN/g, 2018](https://www.nngroup.com/articles/input-steppers/) [Opinión] |
| Listas desplegables | Malas con menos de 5 o más de 10 opciones. Otro autor las llama «el último recurso» | [Baymard, 2025](https://baymard.com/blog/drop-down-usability) [Obs]; [Wroblewski, 2015](https://www.lukew.com/ff/entry.asp?1950) [Opinión] |
| Formato y errores | Aceptar varios formatos en vez de exigir uno. El error va en su lugar y dice cómo arreglarlo | [Google, 2016](https://www.thinkwithgoogle.com/_qs/documents/2544/Principles_of_Mobile_App_Design-_Download_the_Complete_Guide.pdf) [Empresa] |

React Native da el teclado y la ayuda del sistema con `inputMode`, `autoComplete` y `enterKeyHint`. [Guía] — [React Native](https://reactnative.dev/docs/textinput)

### Inferencias
- De 2 a 4 opciones: botones a la vista. De 5 a 10: lista. Más de 10: buscar.

### Vacíos
- No hallé experimentos de formularios en apps nativas ni con adultos de poca escolaridad. Nadie midió pasos cortos frente a página larga en teléfono con grupos al azar.

## 4. Importes y cantidades

### Conclusión
La gente casi no revisa el número que tecleó, y el apuro lo empeora. La defensa es de la interfaz: teclas grandes, el importe repetido en grande, bloquear lo mal formado y confirmar solo lo raro o lo grave. No hay estudio directo del teclado propio frente al del sistema.

### Hallazgos con su fuente
- Pocos sistemas detectan errores al teclear números. Bloquear los mal formados, como los de dos puntos decimales, reduce a la mitad los errores «por diez». Es análisis y simulación, sin participantes. [Obs] — [Thimbleby y Cairns, 2010](https://doi.org/10.1098/rsif.2010.0112)
- Teclear un número tomó 4.95 segundos con teclado y 25.45 con flechas. El error fue igual: 1.36 % y 1.41 %. En 74.95 % de los casos nadie miró el número al terminar. Con una segunda tarea, la revisión completa bajó de 27.12 % a 17.7 %. En un estudio anterior, quienes debían revisar hallaron solo 36.18 % de sus errores. Otro estudio citado ahí halló que con flechas se notan más errores. 22 participantes, teclado físico. [ECA-lab] — [Wiseman y otros, 2015](https://research.gold.ac.uk/17451/1/VisualChecks.pdf)
- Tamaño de tecla: 7 mm al centro y 12 mm en las esquinas. [Obs] — [Hoober, 2017](https://www.uxmatters.com/mt/archives/2017/03/design-for-fingers-touch-and-people-part-1.php)
- Formato del Perú en la norma de datos regionales (CLDR): punto decimal, coma de miles, patrón `¤ #,##0.00` y símbolo «S/». [Guía] — [es_PE](https://raw.githubusercontent.com/unicode-org/cldr/main/common/main/es_PE.xml); [es_419](https://raw.githubusercontent.com/unicode-org/cldr/main/common/main/es_419.xml)
- Hay reportes de teclados decimales del sistema, entre ellos de Samsung, sin separador o con uno que no responde (sin verificar). [Opinión] — [reporte](https://lightrun.com/answers/facebook-react-native-decimal-pad-keyboardtype-not-showing-comma-separator-on-samsung-keyboards)
- Importes en trámites: aceptar con o sin símbolo, comas y espacios, hasta 2 decimales, sin error si la persona escribe el símbolo. La guía admite que falta investigación. [Guía] — [HMRC](https://design.tax.service.gov.uk/hmrc-design-patterns/currency-input/); [GOV.UK](https://design-system.service.gov.uk/components/text-input/)
- Confirmar solo lo grave: si se avisa de más, nadie lee. El aviso nombra el objeto y la consecuencia, y los botones llevan verbos. Un banco podría confirmar solo pagos fuera de lo normal. [Opinión] — [NN/g, 2018](https://www.nngroup.com/articles/confirmation-dialog/)
- Personas con poca lectura tecleaban dígitos sin problema y casi todas reconocían los números de un recibo. [Obs] — [Medhi y otros, 2009](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/medhi_chi2009.pdf)

### Inferencias
- Teclado propio: 12 teclas grandes, punto siempre presente y 1-2-3 arriba, como al marcar. Quita la sorpresa del teclado del sistema. Contras: hay que hacerlo accesible y no trae pegar ni dictar.
- «Perdonar el formato» no es adivinar. En el Perú «1,250» es mil doscientos cincuenta. Regla: coma con 3 cifras detrás son miles; con 1 o 2, decimales. Lo interpretado se muestra en grande: «S/ 1,250.00».
- Teclear ya gasta unos 5 de los 10 segundos de la venta simple.

### Vacíos
- No hallé estudios en pantalla táctil de teclado propio frente al del sistema para dinero. Tampoco de la entrada «de caja» (los dígitos entran por la derecha), de la confusión entre coma y punto, ni de la disposición 1-2-3 frente a 7-8-9.
- Los estudios de tamaño de tecla en personas mayores no abrieron.

## 5. Tablas y datos densos en el teléfono

### Conclusión
Es la decisión con menos respaldo. Nadie midió tablas con desplazamiento lateral frente a tarjetas o listas en personas de poca práctica. Las guías la aceptan con condiciones; un experto la rechaza; lo que se sabe de personas nuevas indica que lo escondido no se encuentra.

### Hallazgos con su fuente
| A favor de la tabla con desplazamiento | En contra |
|---|---|
| Es «algo aceptable» en tablas grandes si se nota que hay más. Flechas o columnas cortadas avisan mejor; los puntos pasan inadvertidos. Primera columna y encabezado fijos. Sin pruebas con personas. [Opinión] — [NN/g, 2017](https://www.nngroup.com/articles/mobile-tables/) | «Sigue estando mal»: desplazar en dos ejes confunde aun con columnas fijas. Con más de 6 columnas la gente se pierde. Propone menos columnas y el detalle al tocar la fila. [Opinión] — [Hoober, 2020](https://www.uxmatters.com/mt/archives/2020/07/designing-mobile-tables.php) |
| Congelar encabezados y primera columna si la tabla no cabe. [Opinión] — [NN/g, 2022](https://www.nngroup.com/articles/data-tables/) | Una columna fuera de la vista obliga a memorizar la otra. [Opinión] — misma fuente |
| La norma de accesibilidad exime a las tablas de datos de caber sin desplazar en dos sentidos. [Guía] — [WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | 48 de 90 personas nuevas no entendían ni la barra de desplazamiento vertical: no sabían que había algo «debajo». [Obs] — [Medhi y otros, 2009](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/medhi_chi2009.pdf) |
| Apilar cada fila como etiqueta y valor «no funciona»: se pierde la comparación. [Opinión] — [Hoober, 2020](https://www.uxmatters.com/mt/archives/2020/07/designing-mobile-tables.php) | Quien lee con dificultad pierde el hilo al desplazar y no ve lo que sale del flujo principal; le va mejor una columna. [ECA-lab] — [NN/g, 2005](https://www.nngroup.com/articles/writing-for-lower-literacy-users/) |

- La pantalla que parece completa esconde lo que sigue. El remedio es que algo asome cortado; una línea fuerte o un blanco grande se leen como final. [Opinión] — [NN/g, 2016](https://www.nngroup.com/articles/illusion-of-completeness/)
- Guía de Google para personas nuevas en internet: deslizar, arrastrar y mantener presionado están entre lo que más cuesta (sin verificar). [Empresa] — [Google Design, 2021](https://medium.com/google-design/improving-comprehension-through-intuitive-actions-f7e6336e12e6)
- Mitigaciones: dejar elegir columnas y no forzar el teléfono de lado ([NN/g, 2017](https://www.nngroup.com/articles/mobile-tables/)); abreviar, juntar campos y abrir un acordeón en la fila ([Hoober, 2020](https://www.uxmatters.com/mt/archives/2020/07/designing-mobile-tables.php)). [Opinión]

### Inferencias
- La tabla se defiende si funciona sin desplazar: primera columna, importe y a lo más una columna más responden la pregunta principal. Lo demás es secundario y también está en el detalle de la fila.
- Con dos columnas fijas en unos 360 a 411 dp de ancho (dp: la medida de Android que no depende de la pantalla), queda poco más de una columna móvil. La señal de «hay más» hay que diseñarla y medirla en el A16 y el A07.

### Vacíos
- Busqué experimentos de tablas con desplazamiento lateral frente a tarjetas, y de gestos laterales en personas de poca práctica. No encontré ninguno. Conviene una prueba propia: cuántas personas hallan la columna escondida sin ayuda.

## 6. Cifras y gráficos para quien tiene poca práctica leyéndolos

### Conclusión
La mayoría de adultos del Perú resuelve solo operaciones de un paso. Lo seguro es una cifra en soles con una frase; después, tablas cortas y barras. Tortas, líneas y porcentajes exigen una habilidad que no se puede suponer.

### Hallazgos con su fuente
- Perú, 7,289 adultos de 16 a 65 años, de agosto de 2017 a abril de 2018: cerca de 70 % queda en el nivel 1 o menos en lectura (OCDE: 20 %) y cerca de 75 % en matemática (OCDE: 24 %). El nivel 1 de matemática es contar, ordenar, aritmética básica y porcentajes simples. 44 % no pasó la prueba básica de computadora (OCDE: 16 %). [Encuesta] — [OCDE, nota del Perú](https://www.oecd.org/content/dam/oecd/en/about/programmes/edu/piaac/country-specific-material/cycle-1/Peru-Country-Note.pdf)
- 436 adultos de bajos ingresos en Estados Unidos: 52.1 % con poca práctica leyendo gráficos. Comprensión de 0 a 3: tabla 1.91, barras 1.85, pictogramas (figuras que se cuentan) 1.80. Saber leer gráficos fue lo que más predijo entender. [Encuesta] — [Durand y otros, 2020](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0241844)
- 2,412 personas y 6 formatos: los pictogramas ayudaron más a quien calcula poco (sin verificar). [ECA] — [Hawley y otros, 2008](https://cs.uwaterloo.ca/~jhoey/chil/wiki/images/e/e7/Hawley2008.pdf)
- Personas con poca lectura reconocían casi siempre los números de un recibo y qué significaban. [Obs] — [Medhi y otros, 2009](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/medhi_chi2009.pdf)

### Inferencias
- Quien maneja efectivo a diario puede rendir mejor con importes que en una prueba escrita. No hay dato que lo mida aquí.
- La diferencia se dice en soles («S/ 40 más que ayer») antes que en porcentaje.

### Vacíos
- No hallé estudios de tableros de negocio con microempresarios, ni una comparación directa de barras, líneas y tortas en personas de poco cálculo. Lo citado viene de salud y de pruebas generales.

## 7. Sin conexión y sincronización

### Conclusión
Las guías piden guardar primero en el teléfono, dejar trabajar, decir con palabras comunes qué se guardó y qué falta enviar, y no bloquear. No encontré cifras de cuánto tranquiliza cada patrón.

### Hallazgos con su fuente
| Patrón | Qué dice la guía | Fuente y tipo |
|---|---|---|
| Decir el estado y no bloquear | Avisar pronto del cambio y de lo que aún se puede hacer. La palabra «offline» no se entiende. Icono con texto, nunca solo color. Sin pantallas de carga completas: las tareas hacen cola | [web.dev, 2016](https://web.dev/articles/offline-ux-design-guidelines) [Guía] |
| Guardar primero en el teléfono | Es «la opción correcta» cuando el dato es crítico. Los conflictos piden versiones; lo común es «gana lo último escrito» | [Android](https://developer.android.com/topic/architecture/data-layer/offline-first) [Guía] |
| Tres estados conocidos | Reloj: aún no sale. Un visto: enviado. Dos: entregado | [WhatsApp](https://faq.whatsapp.com/665923838265756/) [Empresa] |
| PowerSync | `useStatus()` da `connected` y `hasSynced`. `hasSynced` solo dice que hubo una primera sincronización completa | [PowerSync](https://docs.powersync.com/client-sdks/usage-examples.md) [Guía] |

### Inferencias
- «Guardado en este teléfono» y «Enviado» calzan con un modelo conocido. Falta el total: «3 ventas por enviar».
- La interfaz optimista (mostrar el resultado antes de que el servidor responda) da rapidez, pero el servidor puede rechazar. Una venta se anexa y no choca. El stock sí: dos teléfonos venden la última unidad.
- Falta diseñar la hora 72: avisar antes y nunca perder la venta.

### Vacíos
- No hallé estudios que midan confianza o errores según cómo se comunica el estado sin red. La guía de web.dev es de 2016.

## 8. Capacidades del teléfono que cambian el diseño

### Conclusión
Lo que más rinde por su costo usa lo que la persona ya conoce: leer códigos, compartir por mensajería y entrar con huella. Avisos, vibración y voz piden más cuidado.

### Hallazgos con su fuente
| Capacidad | Qué dice la fuente | Costo en Expo (juicio propio) |
|---|---|---|
| Leer códigos | En Android, el lector de Google no pide permiso de cámara y trae su pantalla; requiere Android 6. En iPhone usa el lector del sistema desde iOS 16. [Guía] — [Google](https://developers.google.com/ml-kit/vision/barcode-scanning/code-scanner); [Expo](https://docs.expo.dev/versions/latest/sdk/camera/) | Bajo: `launchScanner` |
| Compartir | Usar la hoja de compartir del sistema (su lista para enviar algo a otra app), no una lista propia. Admite texto, imagen y PDF. [Guía] — [Android](https://developer.android.com/training/sharing/send) | Bajo |
| Huella o rostro | Baja la fricción de entrar. El botón nombra el método. [Empresa] — [Google, 2016](https://www.thinkwithgoogle.com/_qs/documents/2544/Principles_of_Mobile_App_Design-_Download_the_Complete_Guide.pdf); [Guía] — [Apple](https://developer.apple.com/design/human-interface-guidelines/managing-accounts.md) | Bajo |
| Avisos | Una persona recibía 56 al día en 2016. Molestan si no son relevantes. [Obs] — [NN/g, 2018](https://www.nngroup.com/articles/push-notification/) | Medio |
| Vibración | «Menos es más». Entre vibración zumbona y ninguna, ninguna. Más fuerte en lo importante. Un toque bueno dura de 10 a 20 ms; los motores baratos siguen sonando de 20 a 50 ms más. [Guía] — [Android](https://developer.android.com/develop/ui/views/haptics/haptics-principles) | Bajo |
| Accesos directos | El icono muestra hasta 4 atajos al mantenerlo presionado. [Guía] — [Android](https://developer.android.com/develop/ui/views/launch/shortcuts) | Bajo |
| Voz | Dictar fue 2.93 veces más rápido que teclear en condiciones ideales; no se probó con ruido (sin verificar). [ECA-lab] — [Stanford, 2016](https://news.stanford.edu/stories/2016/08/stanford-study-speech-recognition-faster-texting) | Alto |

### Inferencias
- Orden de valor por costo: leer códigos y compartir; huella; accesos directos; avisos; voz.
- La guía de vibración respalda «serena, con momentos especiales». Falta probar el motor del A16 y del A07.

### Vacíos
- No hallé cifras del ahorro de tiempo o de errores al leer códigos en negocios pequeños.

## 9. Entrar y permanecer: sesión, huella y permisos

### Conclusión
Las dos plataformas piden esperar a que la persona use la función y decir para qué. El experimento más directo muestra que la explicación pesa más que el momento.

### Hallazgos con su fuente
- Apple: pedir el permiso cuando la persona usa la función y no al abrir. La pantalla previa lleva un solo botón, que no dice «Permitir». [Guía] — [Apple](https://developer.apple.com/design/human-interface-guidelines/privacy)
- Android 13 o superior: los avisos nacen apagados. La app elige el momento; se sugiere tras un toque de la persona o al tercer o cuarto uso. [Guía] — [Android](https://developer.android.com/develop/ui/views/notifications/notification-permission)
- 473 participantes con apps simuladas: al abrir y sin explicación se concedió 74 %; en contexto y con explicación, 92 %. La razón de posibilidades (cuánto sube la posibilidad de aceptar) fue 2.73 para la explicación y 1.48 para el contexto. [ECA-lab] — [Elbitar y otros, 2021](https://www.usenix.org/conference/usenixsecurity21/presentation/elbitar)
- Aceptación mediana de avisos: Android bajó de 71.3 % en 2023 a 59.5 % en 2024; iPhone siguió en 49 %. [Proveedor] — [Airship, 2025](https://growth.airship.com/rs/313-QPJ-195/images/Airship-2025-Push-Notification-Benchmarks-EN.pdf). Otra medición, de julio de 2024 a julio de 2025: Android de 85 % a 67 % e iPhone de 58 % a 56 %. [Proveedor] — [Batch, 2025](https://batch.com/ressources/etudes/benchmark-notifications-push-crm-mobile)
- Apple: retrasar el registro, preferir llaves de acceso (entrar sin contraseña) y no poner un ajuste propio para la huella. [Guía] — [Apple](https://developer.apple.com/design/human-interface-guidelines/managing-accounts.md)
- Exigir registro antes de mostrar utilidad es «una barrera enorme». [Empresa] — [Google, 2016](https://www.thinkwithgoogle.com/_qs/documents/2544/Principles_of_Mobile_App_Design-_Download_the_Complete_Guide.pdf)
- Norma de identidad de Estados Unidos: en el nivel básico la sesión puede durar hasta 30 días. En el intermedio, 24 horas y 1 hora sin uso; ahí se admite volver a entrar con huella. [Guía] — [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html)

### Inferencias
- La sesión debe durar más que las 72 horas sin red.
- Cámara: se pide al tocar «Leer código». Avisos: tras el primer cierre del día, con una frase que diga qué llegará.

### Vacíos
- El experimento usó decisiones simuladas. No hallé cifras de aceptación en el Perú ni en apps de negocio. Las cifras de Google sobre llaves de acceso no abrieron.

## 10. Compartir diseño entre web y app sin que la app se sienta web

### Conclusión
Se comparten los valores y el contenido; el comportamiento lo pone cada plataforma. Lo que el sistema enseñó a la persona se respeta: volver, desplazar, teclado, pestañas y hoja de compartir.

### Hallazgos con su fuente
- Flutter separa dos casos. Las conductas del sistema (transiciones, volver, desplazamiento, edición de texto) se adaptan solas porque otra conducta «estaría mal». Las convenciones de diseño se eligen; interruptores y campos conviene dejarlos como en la plataforma. [Guía] — [Flutter](https://docs.flutter.dev/ui/adaptive-responsive/platform-adaptations)
- Los tokens (valores con nombre: color, medida, tipo) tienen formato estable desde el 28-oct-2025: un archivo genera código para iPhone, Android y web. [Guía] — [W3C](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/)
- Spotify: dos sistemas, web y teléfono, sobre una base común de tokens. Comparten jerarquía de botones, tamaños y nombres. Buscan «el camino medio entre la consistencia perfecta y la independencia total». [Empresa] — [Spotify, 2023](https://www.designsystems.com/how-spotifys-design-system-goes-beyond-platforms/)
- Las pestañas nativas de Expo usan la barra del sistema. Se personalizan menos y no admiten pestañas dinámicas. [Guía] — [Expo](https://docs.expo.dev/router/advanced/native-tabs/)
- La tienda de Apple pide que una app sea más que «un sitio web reempaquetado». [Guía] — [Apple, norma 4.2](https://developer.apple.com/app-store/review/guidelines/)
- Lo nativo gana en rapidez, funciones, uso sin red y aspecto; lo híbrido cuesta menos. Facebook dejó su app en HTML por una nativa en 2012. [Opinión] — [NN/g, 2013](https://www.nngroup.com/articles/mobile-native-apps/)

### Inferencias
- Pros de compartir: un equipo y una sola verdad de diseño. Contras: la tentación de reusar un patrón web donde el sistema tiene el suyo.

### Vacíos
- No hallé medidas publicadas de cuánto pesa la «sensación nativa» en tareas de negocio.

## 11. Qué se mide para saber si la versión del teléfono funciona

### Conclusión
Éxito, tiempo y errores por tarea, con personas reales, más la salud técnica. Los toques son una señal gruesa.

### Hallazgos con su fuente
| Qué | Cómo y referencia | Fuente y tipo |
|---|---|---|
| Éxito, tiempo, errores y satisfacción | Las cuatro medidas básicas; el éxito es la más simple. De 3 a 5 personas para hallar problemas; unas 20 por diseño para tener cifras | [NN/g, 2001](https://www.nngroup.com/articles/usability-metrics/) [Opinión] |
| Error al teclear un número | 1.36 % en laboratorio, como referencia | [Wiseman, 2015](https://research.gold.ac.uk/17451/1/VisualChecks.pdf) [ECA-lab] |
| Toques | Señal gruesa del costo; no predice abandono | [NN/g, 2019](https://www.nngroup.com/articles/3-click-rule/) [Opinión] |
| Respuesta | 0.1 s se siente inmediato; 1 s no corta el hilo; a los 10 s se pierde la atención | [NN/g, 1993](https://www.nngroup.com/articles/response-times-3-important-limits/) [Opinión] |
| Marco de producto | Felicidad, uso, adopción, retención y éxito de la tarea, cada meta con su medida | [Google, 2010](https://research.google/pubs/measuring-the-user-experience-on-a-large-scale-user-centered-metrics-for-web-applications/) [Empresa] |
| Salud técnica | Android baja la visibilidad con más de 1.09 % de usuarios con cierres o 0.47 % con bloqueos. Mide también el tiempo hasta el primer cuadro y hasta poder usar la app | [Android](https://developer.android.com/topic/performance/vitals); [arranque](https://developer.android.com/topic/performance/vitals/launch-time) [Guía] |

### Inferencias
- Tablero mínimo: éxito y segundos de «vender y cobrar»; ventas anuladas o corregidas; ventas en cola y horas en cola; aceptación de permisos; abandono del registro por paso.

### Vacíos
- No hallé valores de referencia para apps de gestión. Existe un modelo para estimar tiempos de tarea en pantalla táctil; no revisé su validación.

## Reglas que salen de esta evidencia para Coddvisor

| # | Regla | Número o medida | Fuente | Firmeza |
|---|---|---|---|---|
| 1 | Barra inferior siempre visible: 4 destinos con etiqueta y «Más». Lo de «Más» se enlaza también desde Inicio | Escondido, 57 % de uso; a la vista, 86 % | NN/g 2016; Apple; Android | Alta |
| 2 | Dos niveles como máximo | 56 de 90 personas nuevas no entendían más niveles | Medhi 2009; NN/g 2006 | Media |
| 3 | Dos ritmos: paso a paso en registro, guía del RUC y cierre del día; compacto en vender | Juntar pasos solo para quien repite | GOV.UK; NN/g 2017 | Media |
| 4 | Una columna y etiqueta arriba, siempre visible | 50 ms frente a 500 ms | Penzo 2006; Baymard 2023 | Media |
| 5 | Validar al salir del campo; borrar el error apenas se corrige | −22 % de errores, −42 % de tiempo | Wroblewski 2009; Baymard 2024 | Media |
| 6 | De 2 a 4 opciones, botones; de 5 a 10, lista; más de 10, buscar | Listas malas con menos de 5 o más de 10 | Baymard 2025 | Media |
| 7 | Cantidad con menos y más, valor inicial 1 y toque para escribir | Botones de 1 cm | NN/g 2018 | Baja |
| 8 | Importe con teclado propio y el importe repetido en grande | 74.95 % no revisa; teclas de 7 a 12 mm | Wiseman 2015; Hoober 2017 | Media, sin prueba directa |
| 9 | Perdonar el formato sin adivinar: aceptar «S/», espacios, coma o punto; bloquear lo mal formado | La mitad de errores «por diez»; coma de miles | Thimbleby 2010; CLDR; HMRC | Media |
| 10 | Confirmar solo lo grave, con importe y persona en el texto y verbos en los botones | Sin cifra | NN/g 2018 | Media |
| 11 | Tablas: lo principal sin desplazar, la columna siguiente asoma cortada, la fila abre el detalle, 6 columnas como máximo | 48 de 90 no notaban lo escondido | NN/g 2017; Hoober 2020; Medhi 2009 | Baja: probar |
| 12 | Una cifra en soles y una frase; barras, no tortas ni líneas | 75 % en nivel 1 o menos | OCDE; Durand 2020 | Media |
| 13 | Estado de envío con icono y texto, por registro y en total; nunca «offline» ni un aviso que bloquee | Sin cifra | web.dev; Android | Media |
| 14 | Cada permiso en su momento, tras un toque, con una frase que diga para qué | De 74 % a 92 % | Elbitar 2021; Apple; Android | Alta para la explicación |
| 15 | Leer códigos y compartir con las piezas del sistema | Sin permiso de cámara en Android | Google; Android | Alta; valor sin medir |
| 16 | Sesión larga con huella o PIN del teléfono, más larga que las 72 horas | Hasta 30 días | NIST; Apple | Media |
| 17 | Sin vibración en lo frecuente; clara y más fuerte en los hitos | De 10 a 20 ms; mejor ninguna que zumbona | Android | Media; probar en A16 y A07 |
| 18 | Se comparten tokens y contenido; volver, desplazar, teclado y pestañas son del sistema | Sin cifra | Flutter; W3C; Expo | Media |
| 19 | Medir éxito, segundos y errores por tarea con el público real | 20 personas por diseño | NN/g 2001 | Alta |

### Lo que confirma, matiza o contradice de lo ya decidido

- **Lo frecuente en tres toques; venta en diez segundos.** Matiza. Los toques no predicen abandono; se miden segundos y errores. Teclear un importe ya toma unos 5 segundos.
- **Una acción principal por pantalla.** Confirma, sobre todo para personas nuevas. Quien repite la tarea rinde más con todo junto.
- **Pocas entradas, dos niveles, barra inferior con «Más».** Confirma. «Más» es un menú escondido y Apple pide evitarlo; lo importante necesita otro camino a la vista.
- **Deshacer en vez de preguntar; confirmar mensaje, dinero o comprobante.** Confirma. La confirmación sirve si nombra importe y persona; repetida en cada venta deja de leerse.
- **Todo se guarda solo; «Guardado en este teléfono» o «Enviado».** Confirma. Falta icono con texto y un total de lo pendiente.
- **Se perdona el formato del importe.** Confirma, con un matiz fuerte: en el Perú la coma es de miles. Hace falta una regla, mostrar lo interpretado y bloquear lo mal formado.
- **Una pantalla vacía enseña y ofrece el primer paso.** Confirma: Apple pide [enseñar haciendo](https://developer.apple.com/design/human-interface-guidelines/onboarding.md) y explicar la sección vacía en vez de esconder su pestaña. [Guía]
- **Tablas también en el teléfono, nunca tarjetas.** Matiza, y es lo menos firme. No contradice que comparar pida tabla. Sí contradice confiar en el desplazamiento lateral con personas nuevas. El detalle de una fila sí es una lista de etiqueta y valor.
- **Una tarjeta, una cifra; la comparación en palabras.** Confirma, con el dato más fuerte del informe.
- **Objetivos táctiles de 48.** Matiza. 48 dp son unos 7.6 mm, porque [1 dp es 1/160 de pulgada](https://developer.android.com/training/multiscreen/screendensities) [Guía]. Alcanza al centro, no en bordes ni en el teclado de importes.
- **Usted y frases de 25 palabras o menos.** Confirma el sentido. Reescribir en simple casi duplicó el éxito.
- **Vender sin internet hasta 72 horas.** Confirma. Falta diseñar la hora 72, la sesión que la sobreviva y el choque de stock.
