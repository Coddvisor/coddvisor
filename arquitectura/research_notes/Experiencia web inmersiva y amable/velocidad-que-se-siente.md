# Velocidad que se siente: cómo lograr que la web parezca instantánea en un Android barato

> **Correcciones.** Una verificación independiente revisó esta nota. Donde no coincidan, vale [verificacion.md](verificacion.md), parte 2. Lo que más cambia: la portada escrita tarda cerca de la mitad, no la quinta parte, y «de 216 a 125 ms» mezcla dos relojes.

*23-dic-2026. Evidencia: [ECA] ensayo aleatorio, [ECA-lab] experimento de laboratorio, [Obs] observación o medición, [Guía] norma o guía oficial, [Empresa] cifra de la propia empresa, [Proveedor] de quien vende la herramienta, [Opinión], y [Medición propia] hecha hoy para esta nota. «(res.)»: solo se leyó un resumen de la página. «(sin verificar)»: viene de un buscador o de una fuente secundaria.*

**Palabras que se repiten.**

- **LCP**: segundos hasta que se ve lo más grande de la pantalla. **FCP**: hasta que se ve lo primero.
- **INP**: milisegundos entre un toque y el siguiente cuadro pintado. **CLS**: cuánto salta la página sola (0 es nada).
- **P75 y P95**: el valor que cumplen 75 o 95 de cada 100 visitas. Mirar P95 es cuidar a quien peor la pasa.
- **Viaje**: ida y vuelta de un pedido por la red. **KiB en la red**: lo que baja ya comprimido. **KiB crudo**: sin comprimir.
- **SPA**: web que llega vacía y se arma en el teléfono con JavaScript. **HTML armado**: la página llega ya escrita.
- **Navegación blanda**: cambiar de página dentro de una SPA, sin recargar.

**En una línea.** La velocidad no da gusto por sí sola, pero su falta lo quita. Talento ya responde bien al toque (30 a 40 ms hasta el siguiente cuadro). Lo que le falta es llegar con la página escrita y pedir el aviso un instante antes.

---

## 1. Core Web Vitals a diciembre de 2026

**Conclusión.** Los umbrales siguen iguales: LCP 2,5 s, INP 200 ms y CLS 0,1, en el P75. Son un piso de «no molesta», rebajado a lo que los sitios podían cumplir. La propia investigación que los sustenta apunta a cerca de 100 ms para el toque. Para «dar gusto» hay que pedir más, y pedirlo en P95.

**Hallazgos con su fuente**

- **De dónde salen.** Google explica el origen de cada número ([web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds)) [Guía]:
  - LCP: la investigación habla de 0,3 a 3 s. Se descartó 1 s porque menos del 10 % de los sitios lo lograba.
  - INP: la investigación apunta a 100 ms. Se eligió 200 ms para que fuera alcanzable en celulares de gama baja.
  - CLS: 0,1 se nota y no molesta; desde 0,15 molesta. Cerca de la mitad de los sitios ya estaba en 0,05 o menos.
- **Cuántos los pasan en celular.** El 48 % de los sitios cumple los tres; en computadora, el 56 %. En 2024 era 44 % y en 2023, 36 %. Por métrica, en celular: LCP 62 %, INP 77 %, CLS 81 % ([Web Almanac 2025](https://almanac.httparchive.org/en/2025/performance), datos de julio de 2025) [Obs] (res.). Es la edición más reciente: la de 2026 no existe todavía.
- **El dato más nuevo.** En noviembre de 2026, de 17 965 345 sitios, el 57,5 % cumple los tres: LCP 70,1 %, INP 85,2 %, CLS 82,0 % ([notas de CrUX](https://developer.chrome.com/docs/crux/release-notes)) [Obs] (res.). Suma todos los aparatos: no se compara con el 48 % de arriba.
- **El JavaScript estorba cada vez más.** El tiempo en que la página queda trabada al cargar (TBT, prueba de laboratorio) tiene mediana de 1 916 ms en celular y 92 ms en computadora. Subió 58 % en un año (mismo capítulo) [Obs] (res.).
- **Lo que no se medía: la navegación blanda.** Hasta este año, en una SPA solo contaba la primera carga. La medida llegó con Chrome 151 y está en CrUX como experimento desde el 13-oct-2026. La versión estable se espera para mayo de 2027. No existe en Firefox ni en Safari ([web.dev](https://web.dev/blog/crux-experimental-soft-navs/), [Chrome](https://developer.chrome.com/docs/web-platform/soft-navigations)) [Guía].
- **Cómo cambia la nota de una SPA.** Entre los sitios que navegan casi siempre así (75 a 100 % de sus vistas), los que tienen buen LCP en Android pasan de 26 % a 87 % al contar esas vistas. La fuente aclara que no es porque una SPA sea más rápida: el segundo clic lo es (misma nota) [Obs].
- **La suavidad sigue sin medida oficial.** Google tiene una propuesta de cuadros perdidos, sin umbral de aprobado ([web.dev](https://web.dev/articles/smoothness)) [Guía] (res.). Lo que sí hay es el registro de cuadros largos, de más de 50 ms, en Chrome y Edge desde la versión 123 ([Chrome](https://developer.chrome.com/docs/web-platform/long-animation-frames)) [Guía] (res.).

**En contra**

- Alex Russell, que trabajó en Chrome, propone usar esos mismos números como meta de P95, no de P75 ([dic-2026](https://infrequently.org/2026/12/contemporary-web-architecture-guidance/)) [Opinión] (res.). O sea: el número puede servir, lo flojo es a cuánta gente deja afuera.
- Cumplir los tres no prueba agrado. Ninguna de las fuentes leídas mide «me gustó» contra Core Web Vitals.

**Inferencias**

- Talento arranca con una nota injusta y una real a la vez. La primera carga es su punto débil de verdad, y es la que ve quien llega por un enlace de WhatsApp.
- Metas razonables para dar gusto: INP de 100 ms en P75 y 200 ms en P95; CLS de 0,02 en laboratorio; LCP de 1,5 s en P75 y 2,5 s en P95.

**Vacíos**

- No se halló ningún anuncio de 2026 sobre una medida estable de suavidad.
- No se consultó CrUX por país ni por memoria del teléfono: pide una consulta aparte.

---

## 2. Qué hace la gente cuando la web es más rápida

**Conclusión.** Hay efecto y es causal, pero chico: décimas de punto por cada 100 ms en los ensayos grandes. Las cifras enormes vienen de observaciones o de sitios que partían de muy lentos. La cifra del 53 % que abandona a los 3 segundos tiene fuente, pero no sirve como ley. Sobre el gusto, la evidencia dice que la velocidad casi no predice la satisfacción mientras no sea mala.

**Hallazgos: ensayos con grupos al azar**

| Quién y cuándo | Qué se cambió | Qué pasó | Tipo |
|---|---|---|---|
| [Google, 2009](https://services.google.com/fh/files/blogs/google_delayexp.pdf), buscador | 100 a 400 ms más lento | De 0,2 % a 0,6 % menos búsquedas por persona. Con 50 ms, nada. El efecto crece con las semanas y sigue 5 semanas después | [ECA] |
| [Bing, KDD 2014](https://www.exp-platform.com/Documents/2014%20experimentersRulesOfThumb.pdf), computadora | 100 y 250 ms más lento, 10 % de usuarios cada uno, dos semanas | Cada 100 ms valen 0,6 % de los ingresos | [ECA] |
| [Vodafone Italia, 2021](https://web.dev/case-studies/vodafone) | LCP de 8,3 a 5,7 s, misma apariencia, mitad y mitad, unas 34 000 visitas al día por versión | 8 % más ventas, 15 % más visitas a contacto | [ECA] [Empresa] |
| [Trendyol](https://web.dev/case-studies/trendyol-inp) | INP de cerca de 1 400 a 650 ms | 1 % más clics | [ECA] [Empresa] (res.) |
| [Rakuten 24](https://web.dev/case-studies/rakuten) | 0,4 s menos y CLS 93 % menor, un mes | 53 % más ingreso por visita: demasiado para el cambio, tomar con cautela | [ECA] [Empresa] |

**Hallazgos: observaciones (dicen «van juntos», no «causa»)**

- Deloitte y 55, por encargo de Google: 37 marcas de Europa y EE. UU., más de 30 millones de sesiones a fines de 2019. Con 0,1 s menos: 8,4 % más conversión en tiendas y 21,6 % más envíos de formulario en sitios que captan contactos ([web.dev](https://web.dev/case-studies/milliseconds-make-millions)) [Obs]. Lo segundo es lo más parecido a postular. Compara horas rápidas con horas lentas: no es un experimento.
- Akamai, 2017: 100 ms más, hasta 7 % menos conversión, en unas 10 000 millones de visitas de sus clientes ([nota](https://www.akamai.com/newsroom/press-release/akamai-releases-spring-2017-state-of-online-retail-performance-report)) [Obs] [Proveedor] (res.). Vende la herramienta.

**La cifra del 53 %.** La publicó Google el 8-sep-2016: las visitas «are likely to be abandoned» si la carga pasa de 3 s ([nota](https://blog.google/products/admanager/the-need-for-mobile-speed/)) [Empresa]. La nota al pie dice de dónde sale: datos agregados de 3 700 sitios móviles que aceptaron compartir los suyos, en marzo de 2016. No publica el método, no es un ensayo y tiene diez años. **Veredicto: existe, pero no se sostiene como ley.** No debe usarse como meta ni citarse como hecho.

**Mitos.** «Amazon pierde 1 % por cada 100 ms» no tiene estudio publicado que se haya podido hallar ([crítica](https://calendar.perfplanet.com/the-inconvenient-truth), sin verificar). «La respuesta optimista baja 40 % la espera percibida» circula sin citar ningún estudio.

**En contra: la velocidad sola no da gusto**

- **Wikipedia, 2018.** 62 740 personas respondieron si la página cargó bastante rápido. El 84,8 % dijo que sí y el 7,5 % que no. Un modelo con 115 datos, 32 de ellos de rendimiento, acertó 59 % (al azar: 50 %). Las páginas más lentas sí juntan más respuestas malas ([Salutari y otros, WWW 2019](https://nonsns.github.io/paper/rossi19www.pdf)) [Obs]. Solo respondió el 3,6 % de quienes vieron la encuesta.
- **Búsqueda en el propio celular.** 30 personas: sin diferencia de ánimo entre 0,3 s y 5,8 s de espera. La caída clara llegó recién entre 8,65 y 12,98 s ([Arapakis y otros, CHIIR 2021](https://arxiv.org/abs/2101.09086)) [ECA-lab]. La muestra es chica.
- **Lado a lado frente a solo.** La gente nota cuál carga más rápido si ve las dos versiones juntas. Si ve una sola, no la valora distinto, salvo en redes lentas ([Rüth y otros, CoNEXT 2019](https://arxiv.org/abs/1910.07729)) [ECA-lab]. Lo que mejor calza con su voto es cuánto se ve pintado a cada momento, no cuándo termina de cargar todo.
- **Importa qué parte tarda.** En Bing, atrasar 250 ms el panel derecho no cambió nada (mismo artículo de KDD) [ECA].

**Inferencias**

- La velocidad es condición, no encanto. Bajar de 2,1 s a 1 s evita la molestia; no reemplaza un aviso claro ni un trato amable.
- La inversión rinde más en red lenta, que es donde la gente sí lo valora y donde está el público de Talento.
- Conviene gastar en lo que se ve primero (título, sueldo, distrito), no en acabar antes todo lo demás.

**Vacíos**

- No se halló ningún ensayo publicado en una bolsa de trabajo ni en el Perú.
- El PDF completo de Deloitte no se pudo bajar: se leyó el resumen oficial.

---

## 3. La realidad peruana

**Conclusión.** La red 4G promedio del Perú es mejor que la de nuestra prueba: 12,88 Mbps y 54 ms. Pero es un promedio, y no dice cómo le va al que está peor. El límite más duro es el teléfono: poca potencia para correr JavaScript y muchas entradas desde el navegador metido en otra app.

**Hallazgos con su fuente**

- **Red.** Primer semestre de 2026, 4G: bajada 12,88 Mbps (11,71 en 2025), subida 3,16 Mbps, latencia 53,96 ms, pérdida de paquetes 0,74 % ([OSIPTEL, nota del 13-ago-2026](https://www.osiptel.gob.pe/media/iscfqhdo/13-8-26-np-internet-móvil-es-más-rápido-que-hace-un-año-según-osiptel.pdf)) [Obs]. Entre operadoras va de 12,30 a 13,31 Mbps.
- **Prepago.** 18,69 millones de 39,64 millones de líneas: el 47 % ([El Peruano, 2.º trimestre de 2026](https://elperuano.pe/noticia/303879-mas-peruanos-prefieren-la-modalidad-pospago-en-su-celular-crecio-11-respecto-a-2025)) [Obs] (res.). Pero solo mueve el 15,8 % de los datos; el promedio general es 25,06 GB al mes ([El Peruano, 24-sep-2026](https://elperuano.pe/noticia/305415-osiptel-el-84-del-trafico-de-internet-movil-ya-se-concentra-en-planes-pospago-y-control)) [Obs] (res.).
- **Con qué se conectan.** Segundo trimestre de 2026: el 90,2 % de quienes usan internet lo hace por celular; en el campo, 89,0 %. Hay internet en el 64,5 % de los hogares (27,1 % en el campo) y computadora en el 36,4 % (8,9 % en el campo). Entre quienes tienen secundaria, el 91,3 % usa internet ([INEI, Encuesta Nacional de Hogares](https://www.inei.gob.pe/media/MenuRecursivo/boletines/boletin-tic-iit2026.pdf)) [Encuesta].
- **Marcas en uso.** Noviembre de 2026: Samsung 24,9 %, Xiaomi 19,8 %, Apple 16,0 %, Honor 9,5 %, Motorola 7,6 % ([StatCounter](https://gs.statcounter.com/vendor-market-share/mobile/peru)) [Obs] (res.). En envíos del segundo trimestre: Xiaomi 28 %, Samsung 25 %, Motorola 14 % ([Omdia, por TelecomLead](https://telecomlead.com/smart-phone/peru-smartphone-market-q2-2026-xiaomi-leads-samsung-as-claro-bitel-and-entel-battle-for-mobile-customers-127567)) [Obs] (sin verificar).
- **Navegador.** Chrome 84,9 %, Safari 11,7 %, Samsung Internet 1,5 % ([StatCounter, nov-2026](https://gs.statcounter.com/browser-market-share/mobile/peru)) [Obs] (res.). La tabla no separa los navegadores metidos en Facebook, TikTok o WhatsApp.
- **El navegador dentro de otra app.** No soporta toda la plataforma web y no se recomienda para abrir sitios ajenos ([web.dev](https://web.dev/articles/web-on-android)) [Guía] (res.). Volver atrás al instante y preparar páginas por adelantado son ajustes que cada app decide encender ([Android](https://developer.android.com/reference/androidx/webkit/WebSettingsCompat)) [Guía] (res.). Facebook usa en Android su propia versión de Chromium, que se actualiza con la app ([Meta, 2022](https://engineering.fb.com/2022/09/30/android/launching-a-new-chromium-based-webview-for-android/)) [Empresa].
- **Qué puede el teléfono.** «The Performance Inequality Gap, 2026» toma como base 9 Mbps de bajada, 3 de subida y 100 ms de latencia. Como teléfono recomienda un Galaxy A24 4G o equivalente: entre ellos nombra el A16 4G y el A07 4G, con chip Helio G99. La cuarta parte de la gente estará peor que eso ([Russell, nov-2025](https://infrequently.org/2025/11/performance-inequality-gap-2026/)) [Opinión con datos].
  - En un núcleo, la gama baja es 9 veces más lenta que un iPhone actual y la media, más de 3,5 veces.
  - Para cargar en 3 s, el tope de JavaScript es 0,3 MiB en la red si la página es sobre todo HTML. Sube a 0,62 MiB si la mitad del peso es JavaScript, pero el total baja de 2,0 a 1,2 MiB.
  - Quien apunta a países emergentes debe guiarse por P90 o P95, no por P75.

**En contra**

- El autor es crítico declarado de las SPA y de React. Sus datos de red y de chips son de terceros; sus consejos son opinión.
- La prueba de Talento (1,6 Mbps y 150 ms) es unas 8 veces más lenta en bajada y casi 3 veces en latencia que el promedio peruano. Es un caso malo, no el típico. Conviene decirlo al leer cada cifra.
- Esa prueba frena la CPU 4 veces. Es lo que trae Lighthouse para imitar una gama media; para gama baja su tabla sugiere 10 veces, entre 5 y 20 ([Lighthouse](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md)) [Guía]. O sea: la red de la prueba es dura, pero el teléfono simulado es blando.

**Inferencias**

- Con 47 % de las líneas y 15,8 % de los datos, una línea prepago movería cerca de 8 GB al mes y una de plan, cerca de 40 GB (cálculo propio, aproximado). Cada KiB le cuesta más a quien busca trabajo.
- Con la latencia de OSIPTEL en vez de 150 ms, abrir un aviso bajaría de 216 a unos 120 ms (216 − 150 + 54), sin contar la base de datos.
- No hay que contar con las ayudas modernas de Chrome cuando la visita entra desde Facebook o TikTok. Lo básico tiene que ser rápido sin ellas.

**Vacíos**

- Ookla y Opensignal no dejaron leer sus páginas; no se rodeó. Falta la velocidad mediana y la del 10 % peor.
- No hay una lista pública confiable de los modelos más usados en el Perú.
- Nadie publica cuántas visitas peruanas llegan desde el navegador de otra app. Talento puede contarlo sin identificar a nadie.

---

## 4. Técnicas y su ganancia medida

**Conclusión.** Lo que más rinde para Talento es que la página pública llegue escrita. En la prueba propia, el título pasa de verse en 1,64 s a verse en 0,30 s con la misma red. Después viene precargar el aviso al apoyar el dedo, que quita casi todo el viaje. El resto suma, pero menos.

### Medición propia de la portada [Medición propia]

Portada con 20 avisos, 11 vueltas por casilla, mediana y 95 % (con 11 vueltas, casi la peor). Pantalla de 360 px, Chromium 160 sin ventana, sin caché, en una Mac con chip M4 y la CPU frenada. Valores en milisegundos.

| Red y CPU | Hoy: llega vacía, LCP | HTML armado, FCP | HTML y estilos juntos, FCP | Igual y sin rehacer la página, LCP |
|---|---|---|---|---|
| 1,6 Mbps, 150 ms, CPU 4x (la de Talento) | 1 640 / 1 652 | 540 / 564 | 256 / 264 | **304 / 340** |
| 9 Mbps, 100 ms, CPU 4x (Russell) | 708 / 724 | 324 / 344 | 204 / 236 | **212 / 224** |
| 12,88 Mbps, 54 ms, CPU 4x (OSIPTEL) | 524 / 540 | 232 / 240 | 168 / 220 | **184 / 228** |
| 1,6 Mbps, 150 ms, CPU 6x | 1 788 / 1 948 | 608 / 624 | 276 / 436 | **360 / 388** |

Lo que enseña:

- **Armar el HTML sin cuidar el arranque no mejora el LCP.** Si React borra lo escrito y lo pinta otra vez, el LCP vuelve a 1 760 ms, peor que hoy. Tiene que «hidratar»: tomar el HTML que llegó y solo conectarle los toques.
- **El HTML con 20 avisos cuesta poco**: 40,9 KiB crudos, 3,7 KiB en la red. Con los estilos adentro, 15,1 KiB.
- **CLS**: 0,029 hoy en red lenta y 0 con el HTML armado.

Lo que **no** prueba. No simula la conexión inicial: buscar el nombre del sitio y abrir el canal seguro son hasta 3 viajes, unos 450 ms más a 150 ms en todas las columnas. No usa el servidor ni la base reales. La última columna mide cuándo se ve la página y no ejecuta el programa: el costo de hidratar no está. La Mac estaba ocupada con otros trabajos. Y no es un teléfono.

### Hallazgos con su fuente

| Técnica | Ganancia medida | Fuente y tipo |
|---|---|---|
| HTML desde el servidor en vez de SPA pura | Recomendado sobre rehacer todo en el teléfono. En Vodafone fue parte del cambio que subió 8 % las ventas | [web.dev](https://web.dev/articles/rendering-on-the-web) [Guía] (res.), [Vodafone](https://web.dev/case-studies/vodafone) [Empresa] |
| Precargar al apoyar el dedo | Unos 180 ms menos en celular y 130 en computadora, en un ensayo de Shopify. Sin dato de ventas | [Shopify](https://performance.shopify.com/blogs/blog/speculation-rules-at-shopify) [ECA] [Empresa] (res.) |
| Tiempo que regala el dedo | Unos 90 ms entre apoyar y soltar | [instant.page](https://instant.page/) [Proveedor] (sin método publicado) |
| Preparar la página entera por adelantado | LCP móvil de 4,69 a 2,66 s en Ray-Ban | [web.dev, 2025](https://web.dev/case-studies/rayban-speculation-rules) [Empresa] |
| Volver atrás al instante (bfcache) | En las listas de Ray-Ban, el acierto pasó de 0,02 % a 72,9 % y el CLS de 0,46 a 0,08 | misma fuente [Empresa] |
| Prioridad alta a la imagen principal | LCP de 2,6 a 1,9 s en Google Flights | [web.dev](https://web.dev/articles/fetch-priority) [Empresa] (res.) |
| `content-visibility: auto` (no pintar lo que no se ve) | Pintado de 232 a 30 ms, en una demostración | [web.dev](https://web.dev/articles/content-visibility) [Guía] (res.) |
| Imágenes AVIF | 60 % más livianas que JPEG y 35 % que WebP, según Imgix, sin método | [web.dev](https://web.dev/articles/avif-updates-2023) [Proveedor] (res.) |
| Letras WOFF2 | 30 % más livianas que WOFF | [web.dev](https://web.dev/articles/font-best-practices) [Guía] (res.) |

- **Atrás y adelante pesan.** En celular, 1 de cada 5 navegaciones es volver o avanzar; en computadora, 1 de cada 10 ([web.dev](https://web.dev/articles/bfcache)) [Guía] (res.).
- **Precarga en el enrutador que Talento ya usa.** TanStack Router trae `defaultPreload: 'intent'`: al apoyar el dedo pide de inmediato; con el puntero espera 50 ms. Lo pedido vale 30 s ([documentación](https://tanstack.com/router/latest/docs/framework/react/guide/preloading)) [Guía] (res.). Hoy Talento no lo tiene encendido.
- **Reglas de especulación** (pedirle al navegador que prepare la siguiente página): solo en navegadores hechos con Chromium, con tope de 2 o 10 a la vez ([Chrome](https://developer.chrome.com/docs/web-platform/implementing-speculation-rules)) [Guía] (res.). Dentro de una SPA, lo equivalente es la precarga del enrutador.
- **Partir el trabajo largo.** Más de 50 ms seguidos traba el toque. `scheduler.yield` lo parte y está en Chrome y Edge 129 y Firefox 142, no en Safari ([web.dev](https://web.dev/articles/optimize-long-tasks)) [Guía] (res.).
- **Letras.** Mostrar texto de inmediato con `swap` evita la espera, pero la letra propia puede mover la página al llegar. Se corrige dando a la letra de respaldo las mismas medidas (`size-adjust`). Precargar solo la principal ([web.dev](https://web.dev/articles/font-best-practices)) [Guía] (res.).
- **El primer envío cabe en unos 14 KiB.** El servidor puede mandar hasta 10 paquetes, 14 600 bytes, antes de esperar respuesta ([RFC 6928](https://www.rfc-editor.org/rfc/rfc6928)) [Guía].
- **Hay camino sin cambiar de enrutador.** TanStack Start, hecho sobre TanStack Router, salió estable el 13-oct-2026 y deja elegir página por página qué arma el servidor ([InfoQ](https://infoq.com/news/2026/12/tanstack-start-v1-stable), [documentación](https://tanstack.com/start/latest/docs/framework/react/selective-ssr)) [Obs] [Guía] (res.). Es una opción por estudiar, no una recomendación probada aquí.

**En contra**

- **Hidratar cuesta.** Preply midió unos 120 ms de hidratación en una página con INP de 248 ms ([Preply, 2025](https://medium.com/preply-engineering/how-preply-improved-inp-on-a-next-js-application-without-react-server-components-and-app-router-491713149875)) [Empresa] (sin verificar). Entre que se ve y que responde hay un hueco: por eso los enlaces deben funcionar sin JavaScript.
- **La precarga gasta datos.** Precargar todo lo visible descarga avisos que nadie abre, y lo paga quien va en prepago. Al apoyar el dedo, casi no hay desperdicio.
- **Las cifras de preparar páginas están infladas.** Solo cuentan a quien tocó el enlace, que ya estaba más interesado. En otro caso, en celular solo el 2,9 % de las vistas llegó preparado ([Monrif, 2025](https://web.dev/case-studies/monrif-cwv)) [Empresa].
- **Una SPA rinde si se navega mucho.** Russell la justifica desde unas 10 navegaciones por sesión [Opinión] (res.); un archivo público halla cerca de una por carga ([Performance Calendar, 2025](https://calendar.perfplanet.com/2025/the-curious-case-of-the-shallow-session-spas)) [Obs] (res.). El panel del negocio podría llegar; quien abre un aviso compartido, no.
- **Service worker:** no se halló una ganancia medida que se pueda trasladar aquí, y suma riesgo de mostrar avisos viejos.

**Inferencias**

- Precargar el **aviso** al apoyar el dedo no rompe la cuenta de visitas: Talento la cuenta después de pintar, no al pedir (RF-TAL-24, `src/contador.ts`).
- La **ficha de quien postula no se precarga**: pedirla gasta una lectura (RF-TAL-10). Ahí se gana juntando dos viajes en uno.
- Con 90 ms regalados y 150 ms de red, abrir un aviso bajaría de 216 a unos 125 ms. Con 54 ms de red, el viaje cabe entero en el toque.
- La respuesta optimista (pintar el mensaje enviado antes de que conteste el servidor) quita el viaje de la vista. No hay ensayo que mida cuánto agrada, y exige decir claro si falló.

**Vacíos**

- No se midió en un A16 ni en un A07 de verdad. Es lo primero que falta.
- No se midió el costo de hidratar la portada de Talento.

---

## 5. Presupuesto para Talento, por tipo de página

**Conclusión.** La meta es que lo importante se vea con menos de 45 KiB bajados y que abrir algo no pase de 200 ms ni en la red mala. Hoy el toque ya cumple; faltan la carga inicial y los viajes en fila. Los 300 KiB crudos de JavaScript no son alcanzables con React y TanStack Router: solo ellos pesan unos 290.

**Cuánto pesa hoy** [Medición propia, archivos armados el 22-dic-2026]

| Pieza | Crudo | En la red (brotli 4) |
|---|---|---|
| HTML (vacío) | 0,8 KiB | 0,5 KiB |
| CSS | 57,6 KiB | 11,7 KiB |
| JavaScript de entrada, igual para toda página | 552,5 KiB | 161,3 KiB |
| Letras: Space Grotesk 21,8; Space Mono 9,2 y 9,3 | 40,3 KiB | 40,3 KiB |
| Imágenes (dibujos SVG) | menos de 3 KiB | menos de 3 KiB |

- Total: unos 215 KiB en la red. Es muy poco: la página móvil mediana pesa 2 164 KB, 646 de ellos en JavaScript ([Web Almanac 2025](https://almanac.httparchive.org/en/2025/page-weight)) [Obs] (res.).
- De los 552,5 KiB, **React con React DOM pesan 214 y con TanStack Router, 290** (92 en la red), en un ejemplo mínimo armado hoy. El resto son las pantallas, los componentes y los textos.
- Los 161 KiB tardan 0,82 s en bajar a 1,6 Mbps. Con 120 KiB serían 0,61 s.
- El margen es corto: en otra rama en curso el JavaScript va en 558,6 KiB, a 11,4 KiB del techo de 570.

**Tope propuesto, en KiB en la red** (entre paréntesis, crudo)

| Página | HTML | CSS | JavaScript | Letras | Imágenes |
|---|---|---|---|---|---|
| Portada | 8 | 12 (60) | 120 (400) | 41, una sola precargada (22) | 30, nunca antes que el título |
| Lista de avisos, 20 por tanda | 8 | 12 (60) | 120 (400) | 41 | 20, solo dibujos |
| Aviso | 6 | 12 (60) | 120 (400) | 41 | 20, logo del negocio incluido |
| Postular | 4 | 12 (60) | 130 (440) | 41 | 0 |
| Panel del negocio | 1, puede llegar vacío | 12 (60) | 150 (510), editor de avisos aparte | 41 | 20 |

**Tope propuesto, en tiempo** (1,6 Mbps, 150 ms, CPU 4x, con la conexión inicial incluida)

| Página | LCP | INP, P75 / P95 | CLS | Abrirla desde adentro | Hoy |
|---|---|---|---|---|---|
| Portada | 1,2 s | 100 / 200 ms | 0,02 | 100 ms | LCP 1,64 s, cerca de 2,1 s con la conexión. CLS 0,029 |
| Lista de avisos | 1,2 s | 100 / 200 ms | 0,02 | 200 ms; al volver, 100 ms y en el mismo punto | Volver no se midió |
| Aviso | 1,2 s | 100 / 200 ms | 0,02 | 150 ms con precarga, 200 ms en P95 | 216 / 225 ms; con el aviso ya pedido, 58 |
| Postular | 1,5 s | 100 / 200 ms | 0,02 | 100 ms, sin viaje | 206 / 217 ms |
| Panel del negocio | 2,0 s | 100 / 200 ms | 0,05 | 200 ms y un solo viaje. Mensaje propio a la vista en 100 ms | Ficha 395 / 400 ms, mensaje 371 / 383 ms |

Los tiempos de «hoy» desde adentro salen de `aplicaciones/talento/herramientas/linea-base-del-toque.md` (30 vueltas, mediana y 95 %).

**El porqué de cada número**

- **HTML de 8 KiB**: entra en el primer envío de 14 KiB y deja sitio para las cabeceras. La portada armada midió 3,7.
- **JavaScript de 120 KiB**: los 92 de React y el enrutador, más 28 para las pantallas públicas. Se logra partiendo por ruta: quien mira un aviso no necesita el panel del negocio. Queda muy por debajo de los 0,3 MiB de Russell para 3 s.
- **LCP de 1,2 s**: 0,30 medidos, 0,45 de conexión y cerca de 0,2 para el servidor y la base, con algo de margen.
- **INP de 100 ms**: es lo que pide la investigación, no lo que pide Google. El acuse visible en 100 ms ya está en el informe móvil, tema 1. Hoy el siguiente cuadro sale en 30 a 40 ms.
- **CLS de 0,02**: con el HTML armado midió 0; se deja margen para la letra.
- **Un solo viaje por toque**: cada viaje cuesta 150 ms en la red mala. Dos en fila ya pasan de 200 ms, por rápido que sea el teléfono.
- **El panel puede seguir como SPA**: es privado, no se comparte por enlace y se navega más por sesión.

**En contra**

- El LCP de 1,2 s supone que el servidor responde en 0,2 s. No se midió con la base real.
- La política de seguridad de hoy solo admite estilos en archivo aparte (`style-src 'self'`). Con ella, la referencia es 540 ms de FCP y no 256. No conviene aflojarla solo por esto: la meta de 1,2 s se puede alcanzar igual.
- Bajar JavaScript no acelera el toque de hoy, que ya cumple. Acelera la primera visita.

**Inferencias**

- El tope debe contarse **en la red y en crudo**: la red paga lo comprimido y el teléfono paga lo crudo.
- Los 400 KiB crudos son cálculo, no prueba: falta partir la web y pesarla.

**Vacíos**

- Falta medir la carga inicial de la lista, el aviso, postular y el panel por separado.

---

## 6. Lo que pesan la publicidad y los rastreadores

**Conclusión.** En sitios que viven de publicidad, los programas de terceros se comen una parte visible del trabajo del teléfono. En los demás pesan menos, pero casi todos los llevan. Talento no los tiene, y esa es una ventaja que se conserva con una regla, no con un esfuerzo.

**Hallazgos con su fuente**

- Más del 90 % de las páginas usa terceros. La mediana en celular es de 79 pedidos a terceros; entre los mil sitios más visitados, 106 ([Web Almanac 2025](https://almanac.httparchive.org/en/2025/third-parties)) [Obs] (res.).
- En 350 sitios de noticias, la mitad gasta más del 15 % del cómputo de carga en publicidad, y uno de cada cinco, más del 30 %. En sitios generales la mediana es 5 %. Más del 88 % de ese costo es código, no imágenes ([adPerf, 2020](https://arxiv.org/abs/2002.05666)) [Obs].
- Bloquear rastreadores en 200 sitios de noticias bajó 39 % los datos y 44 % el tiempo mediano de carga (Firefox, 2015) [Obs] (sin verificar: se leyó en una fuente secundaria).
- En 2016, casi la mitad de los 214 pedidos de una página móvil era de publicidad (misma nota de Google del 53 %) [Empresa].

**En contra**

- Quitar terceros no garantiza rapidez: en sitios generales el costo mediano es 5 %, y el código propio suele pesar más.
- Los estudios son de noticias, no de avisos clasificados, y los más citados tienen de 6 a 11 años.

**Inferencias**

- Un rastreador también frena el gusto por otra vía: ventanas de permiso, saltos de la página y desconfianza. Esta nota no lo mide.
- Un solo programa de terceros de 30 KiB en la red se comería todo el espacio de las pantallas públicas del presupuesto.

**Vacíos**

- No se halló un estudio público sobre sitios de clasificados o de empleo.

---

## Reglas que salen de aquí

| # | Regla | Medida exacta | Por qué | Firmeza |
|---|---|---|---|---|
| 1 | La portada, la lista y el aviso llegan escritos desde el servidor | Con JavaScript apagado se leen puesto, sueldo y distrito. LCP de 1,2 s a 1,6 Mbps y 150 ms | 1 640 a 304 ms en la medición propia; Vodafone, 8 % más ventas | Alta en la dirección, media en el número |
| 2 | React toma lo escrito y no lo rehace | Un solo LCP por carga; 0 avisos de hidratación en la prueba | Rehacerlo devuelve el LCP a 1 760 ms | Alta |
| 3 | El aviso se pide al apoyar el dedo | `defaultPreload: 'intent'`; abrir en 150 ms de mediana y 200 ms en P95. Nunca la ficha de quien postula | Shopify, unos 180 ms menos en celular; RF-TAL-10 | Alta |
| 4 | Un toque, un viaje | 0 pedidos en fila después de un toque | Ficha y mensaje: 371 a 400 ms con dos viajes | Alta |
| 5 | El JavaScript se parte por ruta | 120 KiB en la red y 400 crudos en páginas públicas; la máquina detiene lo que pase | 161 KiB son 0,82 s; Russell, tope de 0,3 MiB en la red | Media |
| 6 | El toque se juzga con dos relojes | Siguiente cuadro: 100 ms en P75 y 200 en P95. Resultado a la vista: 200 ms en P95 | Origen del INP; informe móvil, tema 1 | Alta |
| 7 | Nada se mueve solo | CLS de 0,02 en laboratorio y 0,05 en la calle, P75 | La mitad de los sitios ya logra 0,05 | Media |
| 8 | Una letra se adelanta, las otras esperan | 1 archivo precargado, 22 KiB; total 41; respaldo con medidas ajustadas | Guía de letras de web.dev | Media |
| 9 | Volver atrás es instantáneo | 100 ms, 0 viajes, en el mismo punto de la lista. 0 usos de `unload` | 1 de cada 5 navegaciones en celular es atrás o adelante | Alta |
| 10 | Todo enlace público es un enlace de verdad | 100 % con `href`; abre aunque el JavaScript no haya llegado | El hueco entre verse y responder; navegadores dentro de otras apps | Media |
| 11 | Cero publicidad y rastreadores de terceros | 0 pedidos a otros dominios antes de entrar con cuenta | adPerf: 15 % del cómputo en noticias, 5 % en general | Alta |
| 12 | Ningún trabajo traba el toque | 0 tareas de más de 50 ms después de cargar, con CPU 6x | Definición de tarea larga; Lighthouse sugiere 10x para gama baja | Media |
| 13 | Se prueba en tres redes y en un teléfono real | 1,6/150, 9/100 y 12,88/54 (Mbps/ms), CPU 4x y 6x; una vez por entrega, en un A16 o A07 | El 4x es de gama media; OSIPTEL 2026 | Alta |
| 14 | No se promete con cifras ajenas | 0 menciones al 53 % ni a «100 ms son 1 %» en textos y planes | Sin método publicado | Alta |

---

## Qué confirma, matiza o contradice de las reglas EX

| Regla | Veredicto | Qué cambia |
|---|---|---|
| EX-20, respuesta a un toque en 200 ms | **Matiza** | Falta decir qué reloj y qué porcentaje. Propuesta: siguiente cuadro 100 ms en P75 y 200 en P95; resultado a la vista 200 ms en P95. Resuelve lo que RF-TAL-41 dejó pendiente |
| EX-20, JavaScript de unos 300 KiB (dicho para la oficina; Talento lo tomó como meta en RF-TAL-27) | **Contradice** | En crudo no se puede con React y TanStack Router, que ya pesan unos 290. Propuesta: 120 KiB en la red y 400 crudos en páginas públicas. O dejar esas páginas sin React, que es otra decisión |
| EX-20, teléfono de referencia A16 o A07 | **Confirma** | Son los que nombra Russell para 2026. Falta medir en uno de verdad: frenar 4x una Mac no lo reemplaza |
| EX-20, lo que no dice | **Falta** | No tiene meta de LCP, de CLS ni de volver atrás |
| RF-TAL-27, techo de 570 KiB | **Matiza** | Sirve de freno, pero no hace rápida la página. El límite que se siente es el LCP |
| EX-17, animar solo transformación, opacidad y color | **Confirma** | El 40 % de las páginas móviles anima lo que obliga a repintar ([Web Almanac 2025](https://almanac.httparchive.org/en/2025/performance)) [Obs] (res.) |
| EX-12, nunca se pierde lo escrito | **Confirma** | Va antes que la velocidad: la respuesta optimista solo se usa si el texto se conserva cuando falla |
| Más de 1 s muestra avance | **Confirma** | Ya está en el informe móvil, tema 1. Con estas metas casi ninguna pantalla debería necesitarlo |

---

## Cómo supera a las bolsas grandes

No se midió a ninguna bolsa para esta nota. Lo que sigue es patrón general.

- **Sin peso ajeno.** La página móvil mediana hace 79 pedidos a terceros. Talento hace cero, y puede prometerlo.
- **Diez veces más liviana.** Unos 215 KiB frente a 2 164 KB de la mediana. En datos prepago eso se nota.
- **Se lee antes de cargar.** Sueldo, puesto y distrito a la vista cerca de 1 s en red mala, también dentro del navegador de otra app.
- **Volver no castiga.** La misma lista, en el mismo punto, sin esperar.
- **La trampa.** Hoy Talento es liviana pero llega vacía. Un sitio más pesado que llega escrito puede mostrar algo antes. Sin las reglas 1 y 2, la ventaja de peso no se ve.

---

## Las diez cifras de más peso, para verificar

| Cifra | Fuente | Población |
|---|---|---|
| LCP de 1 640 a 304 ms con el HTML armado y sin rehacer | Medición propia, 23-dic-2026 | Portada con 20 avisos, 11 vueltas, Mac M4 frenada 4x, 1,6 Mbps y 150 ms, sin conexión inicial |
| React y TanStack Router: 290 KiB crudos, 92 en la red | Medición propia, 23-dic-2026 | Ejemplo mínimo con las versiones del repositorio |
| 12,88 Mbps y 53,96 ms | [OSIPTEL](https://www.osiptel.gob.pe/media/iscfqhdo/13-8-26-np-internet-móvil-es-más-rápido-que-hace-un-año-según-osiptel.pdf) | 4G del Perú, primer semestre de 2026, promedios |
| 90,2 % usa internet por celular | [INEI](https://www.inei.gob.pe/media/MenuRecursivo/boletines/boletin-tic-iit2026.pdf) | Usuarios de internet de 6 años a más, 2.º trimestre de 2026 |
| 48 % de sitios pasa los tres en celular | [Web Almanac 2025](https://almanac.httparchive.org/en/2025/performance) | Sitios del mundo, julio de 2025 |
| 26 % a 87 % con buen LCP al contar navegaciones blandas | [web.dev](https://web.dev/blog/crux-experimental-soft-navs/) | Sitios de Android con 75 a 100 % de navegaciones blandas, 2026 |
| 100 ms valen 0,6 % de los ingresos | [Bing, KDD 2014](https://www.exp-platform.com/Documents/2014%20experimentersRulesOfThumb.pdf) | Usuarios del buscador en computadora, dos semanas |
| El modelo acierta 59 %, contra 50 % al azar | [Salutari y otros, 2019](https://nonsns.github.io/paper/rossi19www.pdf) | 62 740 respuestas en Wikipedia, 2018 |
| Unos 180 ms menos al precargar en el toque | [Shopify](https://performance.shopify.com/blogs/blog/speculation-rules-at-shopify) | Tiendas de la plataforma, celular, ensayo A/B |
| 53 % a los 3 s: no usar | [Google, 2016](https://blog.google/products/admanager/the-need-for-mobile-speed/) | 3 700 sitios móviles que compartieron datos, marzo de 2016 |
