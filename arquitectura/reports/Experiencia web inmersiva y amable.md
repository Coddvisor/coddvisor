# Mostrar al instante, no tapar nada y contestar siempre

Una web da gusto cuando muestra algo útil de inmediato, no interrumpe y nunca deja a la persona sin saber qué pasó. El adorno pesa mucho menos. Interrumpir en mitad de una tarea, y no entre una y otra, subió la molestia entre **31 y 106 %** y duplicó los errores, con 25 personas por grupo [ECA-lab] ([Bailey y Konstan, 2006](https://interruptions.net/literature/Bailey-CHB06_1.pdf)). En cambio, redondear los botones movió los clics menos de medio punto por ciento, un efecto que no se distingue de cero, con más de 7,1 millones de personas [ECA] ([Kohavi y otros, publicado en Econ Journal Watch, marzo de 2026](https://arxiv.org/pdf/2512.24521v2)). Las formas curvas sí gustan más, con un efecto entre chico y mediano, en 61 estudios [Meta] ([metaanálisis, 2022](https://research-api.cbs.dk/ws/portalfiles/portal/93945556/erick_g_chuquichambi_et_al_how_universal_is_preference_for_visual_curvaturepublishersversion.pdf)). La conclusión es doble: **la suavidad hace que la web se quiera mirar; la calma y la respuesta hacen que se quiera usar.**

Coddvisor Talento parte con una ventaja clara. En el celular no tapa nada, mientras las dos bolsas de trabajo grandes del mercado peruano cubren del **29 al 42 %** de la pantalla en la primera visita [Obs] ([medición propia](../research_notes/Experiencia%20web%20inmersiva%20y%20amable/medicion-de-tres-webs.md)). También parte con tres huecos: todavía no tiene avisos publicados, no deja buscar y, con el freno fuerte (una red lenta de prueba que se explica más abajo), su portada queda en blanco unos **3,1 s**. Diseñar mejor arregla los dos últimos. El primero, no.

**La receta para Coddvisor Talento, en diez puntos:**

1. **El titular no espera a nadie.** Se ve antes de cualquier respuesta del servidor: en 1,5 s o menos con el mismo freno fuerte en que hoy tarda 3,1 s.
2. **Nada tapa ni interrumpe.** Cero ventanas, cero velos y cero avisos de registro fijos antes de postular.
3. **Cada toque se ve en 100 milisegundos (ms) o menos.** Abrir un aviso toma 200 ms o menos.
4. **Se busca desde la primera pantalla.** Oficio y distrito, en dos campos siempre a la vista. Volver del aviso deja la lista en el mismo punto.
5. **Pocas cosas, bien agrupadas.** Hasta cinco grupos en la primera pantalla del celular, cuatro tamaños de letra, dos grosores y renglones de unos 70 caracteres.
6. **Suave, con bordes que se ven.** Esquinas de 8, 12 y 20, cero sombras en reposo, y todo lo que se toca se distingue de su fondo.
7. **Lo que se mueve dura 200 ms o menos y nunca se come un toque.** Nada se anima al volver ni al cargar.
8. **Postular no se repite.** Con el perfil listo, cero teclas y cuatro toques o menos. Nada de lo escrito se pierde.
9. **Toda postulación recibe respuesta.** La meta es de siete días, también para el «no», con su motivo y un paso siguiente.
10. **La confianza se muestra con hechos.** Sueldo, fecha y estado del registro único de contribuyentes (RUC) en cada aviso. La alerta de estafa sale solo ante una señal, con dos botones para salir.

Que el resultado guste no se declara mirando la pantalla. Se comprueba con personas del público, con su propio teléfono y con cuarenta de ellas antes de afirmar que funciona.

## Qué se analizó del informe móvil y qué cambia en la web

La investigación móvil que entró al repositorio el 23 de diciembre de 2026, «Responder al instante y celebrar solo los hitos», trata de la app de gestión que usa un comerciante en su mostrador. Aquí el público es otro: quien busca trabajo, casi siempre desde un celular, y el negocio que publica. Por eso se comparó tema por tema.

| Tema del informe móvil | En la web de Talento | Qué cambia y por qué |
|---|---|---|
| El toque se acusa en 100 ms | **Se hereda igual** | La investigación detrás de la norma web apunta al mismo número, aunque la norma acepta 200 ms. Aquí se exige 100, y la página nueva también tiene su tope |
| Palabras simples, ícono siempre con palabra, importes en soles | **Se hereda igual** | El 70 % de los adultos peruanos lee en el nivel más bajo o debajo de él (tema 12) |
| Letra de 16, piso de 14, contraste AA, zonas de toque de 48, tema claro de fábrica | **Se hereda igual** | En computadora la letra puede subir a 18 y el renglón necesita tope: en el teléfono, el ancho ya lo pone |
| Se celebra lo raro, sin puntos ni rachas; la mascota no interrumpe | **Se hereda y se endurece** | Quien busca trabajo suele llegar con desánimo (tema 9). El gato no aparece junto a un sueldo, un permiso, un error o un «no» |
| El error dice dónde quedó lo hecho | **Se ajusta** | La web no guarda todo en el aparato: lo que se conserva es lo escrito y el lugar de la lista |
| El movimiento se mide por tamaño, de 90 a 300 ms y más | **Se ajusta** | En la web el tope sigue en 200 ms. No hay una transición de sistema que respetar |
| Revisar el campo al salir de él | **Cambia** | El servicio público británico pide revisar al tocar «Continuar» [Guía] ([GOV.UK](https://design-system.service.gov.uk/patterns/validation/)). La diferencia es real y aquí vale esta regla |
| Silueta quieta o rueda si la espera pasa de 1 s | **Se ajusta** | Antes de la silueta va el titular verdadero, que la web puede mandar ya escrito |
| La vibración confirma; el sonido queda apagado | **No aplica** | La web no los usa. La confirmación es una frase, un ícono y un lugar donde volver a verla |
| Gestos de borde y cambio de pantalla de 450 ms | **No aplica** | Los pone el sistema del teléfono, no la página |
| Cinco personas por ronda para hallar problemas | **Se hereda, con más personas al final** | Para declarar éxito aquí se piden 40; el informe móvil pedía de 20 a 30 (ver «Cómo se comprueba») |

**Lo que solo existe en la web**, y el informe móvil no podía decir: la página que llega escrita desde el servidor; el peso del programa que se baja en cada visita; el botón «Atrás»; el enlace que se comparte por mensaje; el navegador metido dentro de otra app, donde no se puede entrar con Google; la computadora, con ratón, teclado y pantallas anchas; y el lector de pantalla, que recorre la página por sus títulos.

## Cómo se leen las cifras

Las fuentes se consultaron hasta el 23 de diciembre de 2026. Después, cuatro revisores que no escribieron las notas revisaron 299 afirmaciones, y en casi todas volvieron a abrir la fuente. Sus correcciones ya están aplicadas aquí. El detalle está en `verificacion.md`, junto a las doce notas, en `arquitectura/research_notes/Experiencia web inmersiva y amable/`. Cada cifra lleva su enlace y su tipo:

- **[ECA]**: ensayo con grupos al azar, unos con el cambio y otros sin él. Es la prueba más fuerte de causa y efecto.
- **[ECA-lab]**: lo mismo, en laboratorio, con una tarea artificial o con capturas de pantalla.
- **[Meta]**: un metaanálisis o una revisión, que junta muchos estudios.
- **[Obs]**: observación o medición, sin grupos al azar. Muestra que dos cosas van juntas, no que una cause la otra.
- **[Guía]**: norma, guía oficial o documentación.
- **[Empresa]** y **[Proveedor]**: cifra que publica la propia empresa, o quien vende la herramienta, sin revisión externa.
- **[Encuesta]** y **[Opinión]**: lo que dice cada nombre.

Hay tres marcas más. **(res.)**: solo se leyó el resumen. **(sin verificar)**: no se pudo abrir la fuente original. **Cálculo** o **inferencia**: no lo dice una fuente; lo dedujo la investigación. Donde dice **medición propia**, la fuente es la nota [medicion-de-tres-webs.md](../research_notes/Experiencia%20web%20inmersiva%20y%20amable/medicion-de-tres-webs.md) con las correcciones de `verificacion.md`.

La **firmeza** es alta (varias fuentes o una norma), media (un estudio, una guía o un dato de otro rubro) o baja (una inferencia o un estudio lejano). El tamaño de un efecto se da en g o en d: 0,2 es chico y 0,5, mediano. Las medidas de pantalla van en píxeles (px). NN/g es Nielsen Norman Group y Baymard, un instituto que estudia tiendas en línea; WCAG es la norma de accesibilidad web, y su nivel AA, el que se suele exigir.

**Cómo se cuenta la espera.** Se usaron dos frenos y nunca se mezclan. El **freno fuerte** demora 562,5 ms cada pedido, baja la red a 1 475 kbps y vuelve el procesador 4 veces más lento. El **freno suave** demora 150 ms, con la red a unos 1,6 Mbps, y también vuelve el procesador 4 veces más lento. Cada tiempo medido de este informe dice con cuál se midió.

**Las dos bolsas grandes no se nombran.** Se dice «una» y «la otra». Sus cifras van en rangos, y los enlaces a sus páginas están en la carpeta privada.

## Dónde está hoy Talento frente a las dos bolsas grandes

Talento ya las supera en calma, en peso y en la accesibilidad que se midió. Pierde donde más duele: no hay avisos ni buscador. **En conjunto, hoy no se puede decir que las supere.** Se puede decir en qué ya va adelante, en qué puede pasarlas pronto y en qué el diseño no alcanza.

**Las condiciones.** Se midió el 23 de diciembre de 2026, desde una computadora, con anchos de 375 y 1 440 px, sin cuenta y con una sola búsqueda en Lima. Lo que dice «(simulado)» usa la web real de Talento con 20 avisos inventados dentro del navegador, porque todavía no abrió [Obs] ([medición propia](../research_notes/Experiencia%20web%20inmersiva%20y%20amable/medicion-de-tres-webs.md)).

| Qué se midió | Las dos bolsas grandes | Talento hoy | Quién va adelante |
|---|---|---|---|
| Pantalla del celular tapada en la primera visita | De 29 a 42 %, con velo oscuro en tres de cuatro casos | 0 % | **Talento** |
| Toques de más para leer la primera lista | 1 a 2 | 0 | **Talento** |
| Peso de la portada en celular | De unos 500 a 1 700 KiB (kilobytes) y de 30 a más de 130 pedidos (sin verificar) | Unos 220 KiB y de 12 a 14 pedidos | **Talento**, en parte porque aún no tiene buscador ni fotos |
| Avisos que se ven sin cuenta | En una, no todos | Todos | **Talento** |
| Al postular, el muro de entrada dice a qué puesto iba | Ninguna | Sí (simulado) | **Talento** |
| Tocables de menos de 44 px en la lista | De 31 a 48, cerca de la mitad | 0 de 26 (simulado) | **Talento** |
| Foco del teclado a la vista | Una sí, la otra no | Sí | **Talento** |
| Fecha en el aviso | Una sí. La otra no la muestra, y 9 de sus primeros 20 pasaban de 30 días; pueden ser avisos renovados (sin verificar) | En la tarjeta y en el aviso (simulado) | **Talento**, por regla |
| Sueldo en los primeros 20 avisos | En una, casi todos. En la otra, menos de la mitad. Un oficio, un día, una ciudad (sin verificar) | Todos, por requisito; hoy hay 0 avisos | Empate con una de ellas |
| Volver a la lista en celular | Mismo punto | Mismo punto (simulado) | Empate |
| Hallar un aviso de un oficio en un distrito | 2 campos y 3 toques | No se puede: hay que leer toda la lista | **Las grandes** |
| Marcar lo ya visto | Las dos | No | **Las grandes** |
| Formas de entrar | De 2 a 3 | 1: Google | **Las grandes** |
| Dónde empieza el primer aviso en celular | De 260 a 304 px, con buscador incluido | 334 px, sin nada que buscar (simulado) | **Las grandes** |
| Nombre del negocio en la tarjeta | 38 de 40 lo nombran | Ninguna lo nombra, por regla | Las grandes, con un costo que se explica en el tema 7 |

**La rapidez se cuenta aparte, porque no se midió igual.** En una prueba de laboratorio con el freno fuerte, la portada de Talento queda en blanco unos 3,1 s; sin freno, cerca de 1 s [Obs] (medición propia). No hay visitas reales de Talento, ni se pudo medir a las otras dos con la misma prueba. Así que no se puede decir que sea más lenta. De ellas se sabe otra cosa: en visitas reales de celular, tres de cada cuatro ven lo principal de la portada en 0,8 s o menos en una y en 2,0 s o menos en la otra. Esas visitas no son solo del Perú e incluyen páginas ya guardadas [Obs] ([cómo se arma el dato](https://developer.chrome.com/docs/crux/methodology)). La lectura útil es una sola: **la rapidez no es una ventaja ganada; es un piso que Talento todavía debe demostrar.**

**De qué se queja la gente.** Se leyeron las quejas en las reseñas de sus apps de iPhone, de seis países. Solo 28 de 369 en una y 2 de 122 en la otra son del Perú, así que indican temas, no porcentajes peruanos [Obs] ([nota de quejas y elogios](../research_notes/Experiencia%20web%20inmersiva%20y%20amable/bolsas-grandes-quejas-y-elogios.md); los enlaces están en la carpeta privada).

| Tema de la queja | Una (margen de 4 puntos) | La otra (margen de 6 a 7 puntos) | Qué puede hacer el diseño |
|---|---|---|---|
| Fallas técnicas y congelamientos, contados por palabras | 32 % | 33 % | Bastante: temas 1 y 8. Son fallas de sus apps; llevarlo a la web es inferencia |
| Nadie responde | 19 % | 18 % | Bastante, junto con una regla para el negocio: tema 9 |
| Avisos falsos o dudosos | 12 % | 15 % | Bastante: tema 10 |
| Entrar a la cuenta | 10 a 11 % en las dos | 10 a 11 % en las dos | Bastante: tema 8, con la misma salvedad |

También hay elogios. Entre 21 y 25 % de las reseñas favorables dice «fácil», y entre 11 y 18 % cuenta que consiguió trabajo o entrevistas, contado por palabras. Sus notas en las tiendas de apps pasan de 4,5. Son servicios que funcionan para mucha gente.

**Qué se gana con diseño y qué no:**

| Ya supera | Puede superar pronto | No se gana con diseño |
|---|---|---|
| Nada encima del contenido | Buscar por oficio y distrito, con el plan aprobado y la maqueta lista | La cantidad de avisos: una bolsa grande del país declara cientos de miles al año |
| Peso de la portada | Portada escrita desde el servidor | La costumbre y el nombre conocido: millones de visitas al mes |
| Lista completa sin cuenta | Respuesta a toda postulación | El lugar que ya ocupan en los buscadores |
| Accesibilidad en lo que se midió | Aviso con sueldo, fecha y negocio comprobado | Que los negocios publiquen: eso pide trabajo de calle |

En la tercera columna, las visitas las estiman dos medidores externos y lo demás sale de páginas públicas, leídas el 23-dic-2026; los enlaces están en la carpeta privada. De ahí sale una recomendación que se repite al final: **abrir por pocos distritos y oficios**, con avisos suficientes para que la lista nunca se sienta vacía. Tener más de 100 postulaciones por aviso, como sale de lo que declara una bolsa grande del país (cálculo de las notas), tampoco es una virtud para quien postula. Ahí una bolsa chica puede tratar mejor a cada persona.

## Doce temas: cada regla con su medida, su porqué y su firmeza

### 1. El titular aparece antes que el programa

La espera en blanco de Talento es, sobre todo, un problema de orden. Cerca del 80 % es bajar y arrancar el programa: unos 2,3 s con el freno fuerte. Después espera tres respuestas del servidor (la cuenta, los avisos y los catálogos) y recién entonces pinta algo [Obs] ([verificación](../research_notes/Experiencia%20web%20inmersiva%20y%20amable/verificacion.md)). Un programa más liviano acorta esa espera; una página que llega escrita la evita. El programa tiene que tomar esa página tal como llegó, y a ese paso se le llama hidratar.

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| El titular no espera a ningún pedido del servidor | 1,5 s o menos con el freno fuerte; 1,2 s o menos con el suave | Con el freno fuerte se vería en unos 1,4 s en vez de 2,9 en la copia local de prueba. Con el suave, de unos 2,0 a unos 1,1 s, con conexión y servidor supuestos; la web publicada dio 2,96 s con ese freno, en una sola carga y con la computadora ocupada. Quitar solo el pedido de la cuenta ahorra 0 s [Obs] ([verificación](../research_notes/Experiencia%20web%20inmersiva%20y%20amable/verificacion.md)) | Alta la causa; media la meta |
| El programa toma lo que llegó escrito; no lo borra | 0 parpadeos: el titular aparece una sola vez | Con el programa de hoy, el titular escrito se ve a los 1,38 s, desaparece a los 2,41 y vuelve a los 3,02, con el freno fuerte [Obs] (la misma verificación) | Alta |
| Acuse y resultado del toque | Acuse: 100 ms en tres de cada cuatro toques y 200 en 95 de cada 100. Página nueva: 200 ms en 95 de cada 100 | 100 ms se siente inmediato [Guía] ([web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds)). Hoy, con el freno suave, abrir un aviso toma 216 ms en la mitad de los casos y 225 en el 95 %. Abrir la ficha de quien postula, 395 y 400 [Obs] ([línea base del toque](../../aplicaciones/talento/herramientas/linea-base-del-toque.md)) | Alta |
| El dedo regala tiempo: el aviso se pide al apoyar, no al soltar | Se adelanta el pedido del aviso tocado, nunca la ficha de quien postula | Con los datos demorados 150 ms y un dedo de 80, lo que se espera desde que se suelta bajó de 181 a 81 ms [Obs] (la misma verificación). El ahorro es lo que dura el dedo apoyado, no más | Media: un navegador, en computadora |
| Presupuesto de programa | 120 KiB por la red en páginas públicas | Hoy viajan unos 161 a 170 KiB. Un experto en teléfonos baratos pone como tope 0,3 MiB, con una red mejor, de 9 Mbps [Opinión] ([Russell, 2025](https://infrequently.org/2025/11/performance-inequality-gap-2026/)). De los 120, 92 están medidos y 28 no | Media: es una meta por probar |
| Nada salta mientras carga | Saltos de página (CLS): 0,02 en laboratorio y 0,05 en la calle | La meta pública es 0,1 [Guía] ([web.dev](https://web.dev/articles/vitals)). Un portal de noticias corrigió sus saltos y vio 15,1 % más páginas por sesión, comparando antes y después [Empresa] ([caso publicado](https://web.dev/case-studies/yahoo-japan-news)) | Alta la norma; la meta es propia |
| Si algo pasa de 1 s, se ve el avance | Primero el titular real; después, una silueta quieta o una rueda lenta | Con 136 personas, la espera se sintió más larga con silueta (2,82 s) que con rueda (2,41) o en blanco (2,29) [ECA-lab] ([Viget, 2017](https://www.viget.com/articles/a-bone-to-pick-with-skeleton-screens)). Otra prueba, con 134, favorece la silueta animada [ECA-lab] ([Khuc, 2024](https://researchdiscovery.drexel.edu/esploro/outputs/graduate/991021889414404721) (res.)): el punto está dividido | Baja: por eso manda el titular |

**A favor y en contra.** A favor hay ensayos en otros negocios. Demorar los resultados entre 100 y 400 ms bajó las búsquedas entre 0,2 y 0,6 % [ECA] ([Google, 2009](https://services.google.com/fh/files/blogs/google_delayexp.pdf)). En un buscador, 100 ms valieron 0,6 % de los ingresos, medido solo en computadora [ECA] ([Kohavi y otros, 2014](https://www.exp-platform.com/Documents/2014%20experimentersRulesOfThumb.pdf)). Una operadora bajó lo principal de 8,3 a 5,7 s y vendió 8 % más, aunque cambió varias cosas a la vez [ECA] ([caso publicado, 2021](https://web.dev/case-studies/vodafone)). En contra, 30 personas no notaron diferencia hasta los 5,8 s en un buscador [ECA-lab] ([Arapakis y otros, 2021](https://arxiv.org/abs/2101.09086)). **Ninguno de estos estudios mide postulaciones**: la rapidez se defiende porque respeta a quien tiene poco saldo y un teléfono modesto, no porque prometa una cifra. El freno suave es más lento que el promedio nacional de 4G, de 12,88 Mbps y 54 ms de demora, y más blando que la red lenta estándar de las pruebas. Ninguno dice cómo le va a la cuarta parte más lenta [Obs] ([OSIPTEL, 2026](https://www.osiptel.gob.pe/media/iscfqhdo/13-8-26-np-internet-móvil-es-más-rápido-que-hace-un-año-según-osiptel.pdf)).

### 2. La inmersión es no interrumpir

En una web, estar inmerso es tener la atención puesta en la meta y sentir que uno manda [Encuesta] ([Novak y otros, 2000](https://ideas.repec.org/a/inm/ormksc/v19y2000i1p22-42.html) (res.)). No la dan los efectos: la da que nada corte el hilo. Los formatos de anuncio recibieron, en promedio, 5,45 de 7 en molestia en el celular y 5,09 en computadora, según 452 adultos que vieron dibujos de cada uno [Encuesta] ([NN/g, 2017](https://www.nngroup.com/articles/most-hated-advertising-techniques/)).

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Nada se pone encima del contenido | 0 ventanas, 0 velos y 0 mensajes que se abren solos en portada, lista y aviso | Interrumpir durante la tarea, y no entre una y otra, molestó más y duplicó los errores, con 25 personas por grupo [ECA-lab] ([Bailey y Konstan, 2006](https://interruptions.net/literature/Bailey-CHB06_1.pdf)). Lo que interrumpía era otra tarea: llevarlo a ventanas es una extensión razonable | Media a alta |
| Si hace falta un aviso, es una franja | 10 % del alto o menos, sin tapar botones | Google recomienda franjas pequeñas en vez de ventanas, y nombra las que invitan a instalar una app [Guía] ([Google](https://developers.google.com/search/docs/appearance/avoid-intrusive-interstitials)). El 10 % es propio | Alta la guía; media la medida |
| Sin barra fija ni ventana de registro antes de postular | 0. La entrada se ofrece al tocar «Postular» | En un servicio público inglés, una barra fija sumó 130 cuentas y quitó 1 400 búsquedas por cada 100 000 personas, con 209 526 en la prueba [ECA] ([registro de la prueba](https://tv-design-history.herokuapp.com/ab-test-account-creation/)) | Media: no publicó su margen |
| El dedo manda sobre la página | 0 desplazamientos secuestrados, 0 fondos que se mueven a otra velocidad, 0 videos que arrancan solos | Alterar el desplazamiento quita control [Obs] ([NN/g](https://www.nngroup.com/articles/scrolljacking-101/)); el fondo en movimiento aporta poco [Obs] ([NN/g](https://www.nngroup.com/articles/parallax-usability/)) | Media |
| Las barras fijas tienen tope | 20 % del alto o menos, también con zoom de 200 %. Con 450 px de alto o menos, una sola | Hoy dos barras tapan 30 % del aviso en una ventana de 720 × 450 (simulado) [Obs] (medición propia). El 20 % es propio | Media |
| Lo que pasa de fondo espera su turno | Las novedades se juntan; ninguna corta una lectura o un formulario | Recibir avisos en tandas mejoró el ánimo frente a recibirlos uno a uno, con 237 personas en la India [ECA] ([Fitz y otros, 2019](https://doi.org/10.1016/j.chb.2019.07.016)) | Media |

**A favor y en contra.** Las ventanas existen porque funcionan para quien las pone: traen instalaciones y cuentas. En la misma prueba inglesa, una caja quieta con su botón trajo 210 cuentas sin pérdida reportada [ECA] (la misma fuente). Ese es el camino si Talento quiere más registros: ofrecer sin tapar. Y hay un reparo a la regla: en una web de contenidos, una ventana en la primera página bajó lo visto de 3,45 a 3,06 páginas, pero en la segunda lo subió de 7,07 a 7,53 [Obs] ([Moe, 2006](https://www.interruptions.net/literature/Moe-JIM06.pdf)). No toda interrupción ahuyenta. Aquí se elige la calma por coherencia y porque es la ventaja más clara de Talento, no porque esté probado que siempre rinda más.

### 3. La armonía se cuenta: pocos grupos, tres distancias y una forma conocida

Lo que se percibe como sofisticado es, sobre todo, orden. Entre complejidad y color, la complejidad pesó más en el gusto por una página vista medio segundo, con 32 222 voluntarios. El gusto cae entre 1,4 y 2,0 (en d) en lo muy complejo, y entre 0,4 y 0,6 en lo muy simple; el artículo da dos pares distintos [ECA-lab] ([Reinecke y Gajos, 2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf)). Lo ideal fue sencillo, no vacío: 4,2 en una escala de 10. El Perú no aparece en la muestra, y todo lo medido explica 7 % de las diferencias.

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Pocos grupos en la primera pantalla | Hasta 5 en celular y 9 en computadora | En páginas complejas, hallar un dato tomó 7,3 s contra 4,2 en las simples; 165 personas, con capturas [ECA-lab] ([Baughan y otros, 2020](https://par.nsf.gov/servlets/purl/10156432)). Los topes son propios | Media |
| La forma es la que ya se conoce | Lista de tarjetas en celular; lista y aviso lado a lado desde 980 px | Entre las páginas simples, las de forma típica gustaron mucho más (d de 1,96) que las raras. En las complejas, casi no (0,24) [ECA-lab] ([Tuch y otros, 2012](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/38315.pdf)) | Media: 59 personas, capturas de empresas |
| La distancia dice qué va junto | 8 px dentro de un dato, 16 entre datos y 32 entre grupos | Los grupos de texto suben la complejidad que se percibe, menos que las áreas con y sin texto [ECA-lab] ([Reinecke y otros, 2013](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf)). Doblar en cada nivel es criterio propio | Media |
| Aire sin desperdicio | En la primera pantalla, más de la mitad en blanco es demasiado | Pasar de 50 % de espacio vacío empeoró el uso percibido, en una tienda [ECA-lab] ([Coursaris y Kripintris, 2012](https://ideas.repec.org/a/igg/jebr00/v8y2012i1p35-53.html) (res.)) | Baja |
| Lo que importa entra sin desplazar | Puesto, sueldo, distrito y botón caben en 360 × 640 y en 1366 × 650 | En computadora, 57 % de la mirada quedó en la primera pantalla, con 120 personas [Obs] ([NN/g, 2018](https://www.nngroup.com/articles/scrolling-and-attention/)). En el Perú, una de cada cinco computadoras tiene 864 px de alto o menos [Obs] ([StatCounter](https://gs.statcounter.com/screen-resolution-stats/desktop/peru)) | Media |
| Cero descuidos | 0 faltas de ortografía, 0 enlaces rotos, 0 textos cortados | Los defectos que se notan bajan la calidad percibida y la confianza en una tienda; 272 estudiantes [ECA-lab] ([Everard y Galletta, 2005](https://jmis-web.org/articles/326) (res.)) | Media |

**A favor y en contra.** ¿Lo bello se usa mejor? Un poco, y no está asegurado. Una revisión de 2026 halló un efecto de 0,29, y otra de 2019, de 0,12 en general y 0,06 en webs, este último sin firmeza [Meta] ([Schlamann y otros, 2026](https://zenodo.org/records/18777943) (res.); [Thielsch y otros, 2019](https://www.uni-muenster.de/imperia/md/content/owms/2019_thielsch_et_al.pdf)). Lo bello sí va junto con las ganas de volver, con una correlación de 0,51 [Obs] ([Moshagen y Thielsch, 2010](https://www.uni-muenster.de/OWMS/uploads/drafts_thielsch/pdf/moshagen_2010.pdf)). Las reglas de oficio que se citan como ciencia no lo son: la rejilla de 8, el reparto 60-30-10 y la proporción áurea son convenciones útiles para que un equipo no discuta cada medida.

### 4. La letra crece y el renglón se acorta

En una bolsa de trabajo casi todo es texto. La letra de Talento es Space Grotesk, y sus minúsculas son algo bajas: la «x» mide 0,486 del tamaño, así que conviene darle más cuerpo que a otras (medición de las notas). El problema de hoy está en la computadora: la ficha de un aviso llega a unos **95 caracteres por renglón**, y las guías piden hasta 75 u 80 [Obs] ([verificación](../research_notes/Experiencia%20web%20inmersiva%20y%20amable/verificacion.md)).

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Tope de renglón | 34 em, unos 70 caracteres: 544 px con letra de 16 y 612 con letra de 18. «Em» es una medida que crece con la letra | El servicio público británico pide 75 como máximo [Guía] ([GOV.UK](https://design-system.service.gov.uk/styles/layout/)). La norma, 80 en su nivel más alto [Guía] ([WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)) | Alta |
| Letra de lectura | 16 en celular; 18 desde 980 px, a prueba | Leer en un monitor mejoró hasta los 24 px, con 104 personas y otra letra [ECA-lab] ([Rello y otros, 2016](https://www.slideshare.net/slideshow/make-it-big-the-effect-of-font-size-and-line-spacing-on-online-readability-62004998/62004998)). GOV.UK usa 19 en todas las pantallas [Guía] ([GOV.UK](https://design-system.service.gov.uk/styles/type-scale/)) | Media: apoya pasar de 16, no el 18 exacto |
| Piso de letra | 14. Hoy hay textos de 13 | Por debajo de cierto tamaño, la velocidad de lectura cae rápido [Meta] ([Legge y Bigelow, 2011](https://doi.org/10.1167/11.5.8)) | Media |
| Pocos tamaños y pocos grosores | 4 tamaños por pantalla y 2 grosores (400 y 500) | Con pocos escalones se distingue qué manda [Opinión] ([NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)). Hoy la lista usa 6 (simulado). El 4 es propio | Media |
| La letra propia no mueve la página | Una sola letra pedida por adelantado (22 KiB) y otra de respaldo con sus mismas medidas | Así el cambio de letra no empuja los renglones [Guía] ([web.dev](https://web.dev/articles/font-best-practices)) | Alta |
| Los títulos dicen el contenido | Cada bloque del aviso empieza con su título: «Cuánto paga», «Qué va a hacer» | Quien recorre una página salta de título en título si los títulos informan [Obs] ([NN/g](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)). Con lector de pantalla, 67,8 % navega por títulos [Encuesta] ([WebAIM, encuesta 11](https://webaim.org/projects/screenreadersurvey11/)) | Alta |

**A favor y en contra.** No hay una letra mejor para todos: con 352 personas, la más rápida de leer cambiaba de una persona a otra, y no era la que más les gustaba [ECA-lab] ([Wallace y otros, 2022](https://jeffhuang.com/papers/Readability_TOCHI22.pdf)). Por eso no se propone cambiar Space Grotesk por una letra «más cálida»: la calidez se gana con el tamaño, el renglón corto y las palabras. Una revisión recomienda renglones de 55 a 75 caracteres [Meta] ([Nanavati y Bias, 2005](https://journals.uc.edu/index.php/vl/article/view/5765)), en línea con el tope.

### 5. Suave sin puntas, con bordes que se ven y un solo acento

Amable no quiere decir borroso. Lo duro de una pantalla viene de la esquina recta, del borde fuerte en todas partes, de las líneas que separan cada fila y del texto seco. Lo que no se puede suavizar es la señal de «esto se toca». Con señales débiles, la gente tardó 22 % más en encontrar lo que buscaba, con 71 personas en computadora [ECA-lab] ([NN/g, 2017](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/)). Los radios de Talento (8, 12 y 20) y su paleta ya van por buen camino: se confirman, no se rehacen.

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Nada suelto con esquina recta | 8 en botón y campo, 12 en paneles, 20 en tarjetas, y píldora solo para elegir y para estados | La preferencia por la curva es de 0,39 en g, con 11 023 personas [Meta] ([metaanálisis, 2022](https://research-api.cbs.dk/ws/portalfiles/portal/93945556/erick_g_chuquichambi_et_al_how_universal_is_preference_for_visual_curvaturepublishersversion.pdf)). Una app con formas redondas se vio más atractiva: 5,00 contra 4,30, con 187 estudiantes y capturas [ECA-lab] ([Zhuo y Oh, 2025](https://uxpajournal.org/index.php/jux/article/download/23/14/35)) | Media |
| Esquinas que encajan una dentro de otra | Radio de adentro = radio de afuera menos el relleno | Es la guía de Apple [Guía] ([Apple, 2025](https://developer.apple.com/videos/play/wwdc2025/356/)). El menú de hoy deja 21 % más de hueco en la esquina; con relleno de 4 en vez de 8 queda exacto (cálculo de las notas) | Media |
| Dos clases de borde | El de un campo, fuerte: 3 a 1 contra su fondo. El de una tarjeta, suave. Cero líneas entre filas si la distancia ya separa | El 3 a 1 lo pide la norma para los controles [Guía] ([WCAG 2.2](https://www.w3.org/TR/WCAG22/)) | Alta |
| Todo botón se reconoce sin pasar el ratón | Borde o relleno de 3 a 1, o ícono con verbo | El botón secundario de hoy apenas se separa: 1,12 a 1 contra la tarjeta y 1,06 contra el fondo (cálculo de la verificación). Lo salva su texto azul. El principal ámbar tampoco llega con su relleno, 2,3 a 1: lo salvan su texto oscuro y su línea tostada de abajo, que no se puede quitar | Alta |
| Sin sombra ni vidrio en reposo | 0 sombras en listas y formularios; 0 desenfoques en lo que se desplaza | Un fondo desenfocado puede obligar a redibujar al desplazar: lo supone un ingeniero de un navegador [Opinión] ([Mozilla](https://bugzilla.mozilla.org/show_bug.cgi?id=1732817)) | Media: falta medir en un teléfono barato |
| Fondo tranquilo, más color en la vitrina | Vitrina (portada): 65 a 75 % neutro. Mostrador (panel del negocio): 85 a 90 % | Muchos tonos restan categoría a una marca, en imágenes y videos [ECA-lab] ([Adam y Wen, 2026](https://ideas.repec.org/p/hal/journl/hal-05704517.html) (res.)). La maqueta de Talento tiene de 72 a 78 % neutro | Media la dirección; baja la cifra |
| Un solo acento cálido | Ámbar en el botón principal, el dibujo y el éxito: 6 % de la pantalla o menos | El ámbar es casi opuesto al azul, y los opuestos no se ven armónicos juntos, aunque sí destacan sobre el fondo; 48 personas [ECA-lab] ([Schloss y Palmer, 2011](https://palmerlab.berkeley.edu/pdf/Schloss&Palmer%282011%29.pdf)). El tope es propio | Media |
| El gato, poco y lejos de lo serio | 1 por pantalla como máximo; 0 junto a un sueldo, un permiso, la verificación, un error o un «no» | Una ternura ingeniosa mejoró un poco la opinión sobre una marca competente: 5,33 contra 4,99, con 321 personas [ECA-lab] ([Wang y otros, 2026](https://www.frontiersin.org/articles/10.3389/fpsyg.2026.1730776)). El lugar y el tope son inferencia | Media en «poco»; baja en el lugar |

**A favor y en contra.** La suavidad gusta; no vende. Con los botones redondeados, el intervalo de lo medido va de −0,02 a +0,44 % de clics [ECA] ([Kohavi y otros, 2026](https://arxiv.org/pdf/2512.24521v2)). Nadie debería prometer más postulaciones por una esquina. En personas expertas en diseño no se detectó la preferencia por la curva, con pocos datos [Meta] (el mismo metaanálisis). El contraste ya es bueno: tinta de 16,3 a 1 sobre el fondo y texto suave de 5,3 a 1 (cálculo de las notas). Que el negro puro canse no está probado [ECA-lab] ([Rello y Baeza-Yates, 2012](https://w3.org/WAI/RD/2012/text-customization/r11)), así que la tinta azulada se queda por gusto y no se aclara más.

**La calidez se escribe.** En el tono de una web, la confianza explicó 52 % de las ganas de recomendarla y la simpatía sumó 8 %, con 100 adultos de Estados Unidos [Obs] ([NN/g](https://www.nngroup.com/articles/tone-voice-users/)). El humor es variable: en ese estudio subió 0,4 la confianza en una web de seguridad para el hogar y la bajó 0,3 en una aseguradora. Una carita en un mensaje formal bajó la competencia percibida de 5,10 a 4,79 [ECA-lab] ([Glikson y otros, 2018](https://pure.uva.nl/ws/files/30232658/1948550617720269.pdf)). Los 800 textos de Talento no tienen hoy ni un tuteo ni un signo de admiración (conteo propio). Conviene que siga así.

### 6. El movimiento explica y no se come ningún toque

En la web el movimiento tiene un solo trabajo: mostrar de dónde salió algo o qué cambió. Hoy Talento usa 90 y 120 ms en lo recorrido [Obs] (medición propia). La novedad que tienta es la transición que hace el propio navegador entre dos páginas. En los ensayos, **con su ajuste de fábrica se perdieron casi todos los toques** que cayeron mientras se movía: 0 de 5 a los 200 ms [Obs] ([verificación](../research_notes/Experiencia%20web%20inmersiva%20y%20amable/verificacion.md)).

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Tope de duración | 200 ms. De fábrica, la transición del navegador dura 250: hay que escribirlo | Google recomendaba de 150 a 200 ms en computadora y unos 300 en celular [Guía] ([Material](https://m1.material.io/motion/duration-easing.html)). No hay ensayo que compare 200 con 300 | Media |
| Ningún movimiento detiene ni pierde un toque | 5 de 5 toques sobre un botón, con el dedo apoyado de 40 a 80 ms, a mitad de la animación | Con dos líneas de estilo se recuperan todos; con una sola, ninguno [Obs] (la misma verificación) | Alta en Chromium; falta Safari, Firefox y un teléfono |
| Distancias cortas con la curva de la casa | Hasta 24 px. Nada entra desde el borde | Esa curva recorre un tercio del camino en el primer cuadro: 8 px de 24, pero 160 de 480 (cálculo de la verificación) | Media |
| Una sola cosa cruza la pantalla, y es opcional | El título del aviso, que pasa de la tarjeta a la página, del mismo tamaño en las dos | Un cambio gradual tuvo más notas altas que uno brusco, 77,5 contra 37,5 %, pero no se distinguió de una vista previa, 67,5 %; 40 personas y tareas distintas [ECA-lab] ([Donati y otros, 2020](https://openportal.isti.cnr.it/data/2020/405863/2020_%20405863.preprint.pdf)) | Baja: nadie midió un título que viaja |
| Volver y cargar no se animan | 0 ms al volver, en la primera visita y entre filas de una lista | La entrada en cascada no ayudó a seguir objetos y a veces estorbó [ECA-lab] ([Chevalier y otros, 2014](https://hal.archives-ouvertes.fr/hal-01054408v1) (res.)). Llevarlo a filas es inferencia | Media |
| Lo que se abre con el ratón espera; el clic no | Señal a los 100 ms, abrir entre 300 y 500, cerrar pasados 500 | [Opinión] ([NN/g](https://www.nngroup.com/articles/timing-exposing-content/)) | Media |
| «Reducir movimiento» se respeta | Fundido o cambio directo; 0 desplazamientos | Es la guía de la norma en su nivel más alto [Guía] ([WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)) | Alta |

Si algún día viaja el título, este es el estilo que no pierde toques. Las dos primeras líneas van juntas:

```css
:root { view-transition-name: none; }
::view-transition { pointer-events: none; }
::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-duration: 200ms; }
@media (prefers-reduced-motion: reduce) { ::view-transition-group(*) { animation: none; } }
```

Tiene dos límites. Lo que viaja no recibe toques mientras viaja: por eso viaja un texto, nunca un botón, un enlace ni la tarjeta entera. Y el resto de la pantalla cambia de golpe, sin fundido.

**A favor y en contra.** Una transición entre documentos sumó unos 70 ms al pintado principal en celulares, sobre 120 000 vistas de 5 sitios en 7 días [Proveedor] ([corewebvitals.io](https://www.corewebvitals.io/pagespeed/view-transition-web-performance)). Talento no cambia de documento, así que ese costo no se le aplica tal cual, y el proveedor no publicó su margen. **La recomendación es construir primero la rapidez y dejar el título viajero para el final**, como prueba con personas. Si no convence, no se pierde nada: ninguna otra regla depende de él.

### 7. Buscar y elegir: dos campos, seis datos y volver al mismo punto

La gente mira muchos avisos y abre pocos. En un laboratorio de búsqueda real de empleo, cada persona vio 528 avisos por semana, abrió 24, guardó 9,9 y postuló a 2,4; fueron 295 personas en Edimburgo [Obs] ([IZA 11814](https://docs.iza.org/dp11814.pdf)). **La tarjeta decide.** Y la portada no es la única entrada: en un servicio público inglés, 9 % de 14,2 millones de visitas llegó por la portada, 35 % por una lista y 19 % directo a un aviso [Obs] ([registro del equipo](https://tv-design-history.herokuapp.com/posts_archived/2022-11-15-changing-the-homepage-to-be-the-job-listings-page/)). Cada página tiene que servir de portada.

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Oficio y distrito, siempre a la vista | 2 campos de 48 px o más, a 360 px de ancho. Bienvenida y buscador en 420 px o menos; la primera tarjeta asoma 80 | En la lista de resultados, en celular, esconder la búsqueda en una ventana bajó de 18,3 a 17,2 % a quienes abren un aviso. El efecto es firme y chico; 188 927 personas [ECA] ([registro de la prueba](https://tv-design-history.herokuapp.com/ab-test-mobile-search-result-popup/)). En la portada es inferencia | Alta en la lista; media en la portada |
| Se busca como se habla | Perdona tildes, un error en palabras de 4 a 7 letras y dos en las más largas. «Mozo» y «mesero» dan lo mismo, por una lista de sinónimos por país | La clasificación oficial reúne esos nombres, y también gasfitero y plomero, pero le faltan «barista» o «delivery» [Guía] ([INEI, 2015](https://www.inei.gob.pe/media/Clasificador_Nacional_de_Ocupaciones_2015_publicado.pdf)). En tiendas, 54 % de los buscadores falla con abreviaturas [Obs] ([Baymard](https://baymard.com/blog/ecommerce-search-query-types)) | Media |
| Sugerencias que llevan a algo | En 200 ms o menos; de 4 a 8 en celular y 10 en computadora; 0 que terminen en cero avisos | Es el rango que recomienda Baymard en tiendas [Obs] ([Baymard](https://baymard.com/blog/autocomplete-design)) | Media |
| Tarjeta de seis datos, siempre en el mismo orden | Sueldo con su unidad, puesto, distrito, horas y días por semana, «Sin experiencia» si aplica y fecha. Un solo destino por toque | 64 % de las tiendas no muestra los mismos datos en todas sus tarjetas [Obs] ([Baymard](https://baymard.com/blog/list-item-design-ecommerce)). El orden es propio | Media |
| La fecha se ve sin abrir | «Hoy», «Ayer» o la fecha. Del más nuevo al más viejo, y la lista lo dice | De dos avisos casi iguales, el publicado uno o dos días antes, que además salía más abajo, recibió 37 % menos guardados [ECA-lab] ([IZA 11814](https://docs.iza.org/dp11814.pdf)) | Media |
| Filtros pocos y con cuenta | 5 al inicio, y solo los que parten la lista. El botón dice «Ver 34 avisos» | Un filtro de más lo usó 0,5 % en celular [Obs] ([registro del equipo](https://tv-design-history.herokuapp.com/ab-test-subject-filters/)). 28 % de las tiendas no deja ver los filtros puestos [Obs] ([Baymard](https://baymard.com/blog/how-to-design-applied-filters)) | Media |
| Con cero avisos hay salida | 3 salidas con su cuenta: quitar un filtro, distritos vecinos y oficios parecidos | Sugerir oficios parecidos subió las entrevistas 44 %, con evidencia débil (al 10 %). Lo firme es 75 % más en quienes buscaban en pocas ocupaciones [ECA] ([IZA 10068](https://docs.iza.org/dp10068.pdf)) | Media |
| Volver deja todo como estaba | La misma tarjeta a 8 px o menos, en 200 ms, hasta 30 minutos después y también al recargar | 13 % de las tiendas devuelve al inicio de la lista [Obs] ([Baymard, 2020](https://baymard.com/blog/return-same-place)). Hoy Talento lo cumple al instante, pero la lista vuelve al inicio a los 5 minutos del último «Ver más» o al recargar [Obs] (verificación) | Alta la regla; los minutos son propios |
| Lo ya hecho se marca | «Visto», «Guardado» y «Ya postuló», con palabra e ícono | Distinguir lo visitado evita vueltas inútiles [Opinión] ([NN/g](https://www.nngroup.com/articles/change-the-color-of-visited-links/)). Las dos bolsas grandes ya marcan lo visto [Obs] (medición propia) | Media |

**A favor y en contra.** «Ver más» se prefiere al desplazamiento sin fin. Una tienda grande retiró el suyo, pero cambió tantas cosas a la vez que la causa no se supo [Empresa] ([McKinley](https://mcfunley.com/continuous-experimentation/)). El mapa puede esperar: en una prueba, 95 % tocó la lista y no el mapa [Obs] ([registro de la prueba](https://tv-design-history.herokuapp.com/ab-test-map-based-search-results/)). Al ampliar la zona de búsqueda no se detectó un efecto claro [ECA] ([registro de la prueba](https://tv-design-history.herokuapp.com/ab-test-radius-expansion/)).

**¿El nombre del negocio en la tarjeta?** Las grandes lo muestran en 38 de 40 [Obs] (medición propia). Talento lo guarda para la ficha, para que nadie copie de un vistazo la lista de quién contrata. Esa razón sigue valiendo. Un punto medio es mostrar el rubro en la tarjeta y el nombre al abrir. Es una decisión, no un arreglo (decisión 8).

### 8. El aviso y la postulación: lo indispensable arriba y nada se escribe dos veces

Quien abre un aviso quiere cuatro respuestas: cuánto paga, dónde es, en qué horario y si lo pueden tomar. Van primero. Entre quienes buscaron trabajo desde el teléfono, 47 % se topó con avisos mal mostrados, 38 % tuvo problemas para escribir y 37 % para enviar archivos [Encuesta] ([Pew, Estados Unidos, 2015](https://www.pewresearch.org/internet/2015/11/19/2-job-seeking-in-the-era-of-smartphones-and-social-media/)). El dato tiene once años y la lección no cambió: **teclear es lo caro.**

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Lo esencial en la primera pantalla del aviso | Puesto, sueldo, distrito, horario y hasta 3 requisitos indispensables en 640 px. Lo demás, bajo «Suma si tiene». Hoy el aviso guarda horas y días por semana, no la hora de entrada: sumarla pide cambiar RF-TAL-03 | Quitar requisitos opcionales trajo 7 % más postulaciones en una empresa tecnológica [ECA] ([RAND](https://www.rand.org/pubs/external_publications/EP70613.html) (res.)) | Media |
| Un sueldo por opción, bien dicho | Cifra, unidad, horas y días en el 100 % de las opciones, sin rangos | Publicarlo ayuda a que cada persona vaya a lo que le conviene. Si trae más postulantes no está resuelto: en un ensayo grande de Pakistán subieron 49 % (23 % en empresas chicas) y en uno de Etiopía no se detectó cambio [ECA] ([Jalal](https://amenjalal.com/docs/Jalal_ScreeningWomenOut_JMP.pdf); [IZA 18220](https://docs.iza.org/dp18220.pdf)) | Media |
| La entrada recuerda todo | Tras entrar con Google, vuelve al mismo aviso, con la opción que había elegido | En tiendas, 18 % abandona cuando le piden una cuenta [Encuesta] ([Baymard](https://baymard.com/blog/cart-abandonment-rate)). Hoy el regreso solo lleva el número del aviso | Media |
| Con el perfil listo, casi nada que hacer | 0 teclas y 4 toques o menos: «Postular», la opción si hay varias, la casilla de permiso y «Enviar» | Cuando una persona llamaba y ofrecía iniciar la postulación, se pasó de unas 2 a unas 15 por cada 1 000 avisos enviados, con casi la misma tasa de entrevista. Un botón no se probó [ECA] ([Vyborny y otros, Lahore](https://sites.duke.edu/ericafield/files/2024/12/wp_2024_11_Why_Dont_Jobseekers_Search_More_Pakistan.pdf)) | Baja para el botón |
| La primera vez, una pregunta por pantalla | En celular, 4 pasos o menos, con «Paso 2 de 4». En computadora, hasta 5 campos juntos. Se anuncia: «Son 4 datos, una sola vez» | De a una pregunta, 79,2 % respondió todo contra 68,0 %; son encuestas, 12 461 sesiones [ECA] ([Nosek y otros, 2012](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0036771)). No retuvo más gente | Media |
| El error se revisa al tocar «Continuar» | 0 errores antes de terminar. Excepción: el celular al noveno número y el RUC al undécimo. Se borra al corregir | [Guía] ([GOV.UK](https://design-system.service.gov.uk/patterns/validation/)). En contra, una prueba con 22 personas favoreció revisar al salir del campo [ECA-lab] ([Wroblewski, 2009](https://alistapart.com/article/inline-validation-in-web-forms/)) | Media |
| Un mensaje por causa | El foco va al primer error; 0 letras perdidas | 98 % de las tiendas usa mensajes genéricos [Obs] ([Baymard](https://baymard.com/blog/adaptive-validation-error-messages)) | Alta |
| Casi nada opcional | Si queda algo opcional, se marcan los dos tipos | Baymard pide marcar ambos [Obs] ([Baymard](https://baymard.com/blog/required-optional-form-fields)); GOV.UK, solo lo opcional [Guía] ([GOV.UK](https://design-system.service.gov.uk/patterns/question-pages/)) | Media |
| Antes de enviar, un resumen; después, una constancia | Resumen de 6 líneas con «Cambiar». Constancia con qué envió, a quién, qué sigue y dónde verlo, en 360 × 640 | [Guía] ([GOV.UK, revisar](https://design-system.service.gov.uk/patterns/check-answers/); [GOV.UK, confirmar](https://design-system.service.gov.uk/patterns/confirmation-pages/)) | Media |
| Ningún archivo es requisito | 0 pasos obligatorios de subir archivos; lo dado una vez no se vuelve a pedir | La norma pide no repetir lo ya escrito [Guía] ([WCAG 3.3.7](https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html)) | Alta |

**La trampa del enlace compartido.** Muchos avisos llegarán por un mensaje o una red social, y se abrirán dentro de esa app. Google no permite entrar con su cuenta desde ahí [Guía] ([políticas de Google](https://developers.google.com/identity/protocols/oauth2/policies)). La persona lee el aviso sin problema y se topa con un muro al postular. La salida: avisar justo al tocar «Postular», con «Abrir en Chrome» en Android y «Copiar enlace» en los dos sistemas, y volver al mismo aviso. No se probó todavía dentro de esas apps.

**A favor y en contra.** Postular muy fácil puede llenar de postulaciones a un negocio chico. En un mercado de encargos en línea, cerrar el aviso a las 50 postulaciones o a los 5 días las bajó 11 %, sin cambio al contratar [ECA] ([Horton y Vasserman](https://john-joseph-horton.com/papers/autopause.pdf)). Talento puede ofrecer esa pausa al negocio, que la levanta con un toque. La barra de avance no retiene por sí sola: así salió en 32 experimentos de encuestas [Meta] ([Villar y otros, 2013](https://research.google/pubs/where-am-i-a-meta-analysis-of-experiments-on-the-effects-of-progress-indicators-for-web-surveys/) (res.)). Decir «Paso 2 de 4» orienta; no convence a nadie.

### 9. Toda postulación recibe respuesta, y el «no» también cuida

Aquí está la mayor oportunidad de Talento. Entre 18 y 19 % de las quejas leídas sobre las bolsas grandes dice que nadie responde [Obs] (nota de quejas, con las salvedades ya dichas). El silencio además se le cobra a la plataforma: en 27 entrevistas a personas de bajos ingresos en Estados Unidos, la desconfianza cayó en ella y no en la empresa [Obs] ([Kingsley y otros, 2024](https://par.nsf.gov/servlets/purl/10545009)). Y quien busca suele llegar golpeado: 34 % de las personas sin empleo tiene problemas psicológicos, contra 16 % de quienes trabajan [Meta] ([Paul y Moser, 2009](https://cris.fau.de/publications/117729304) (res.)).

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Todos saben algo en siete días | Meta de 7 días. El tope de 10 del cupo se queda | Responder a los 7 días y no a los 14 mejoró lo que la gente dice de la justicia (3,58 contra 2,80) y de volver a postular (3,56 contra 2,67); 264 personas en Italia [ECA; sus autores lo llaman casi experimento] ([Barattucci y otros, 2025](https://doi.org/10.1017/jmo.2025.11)). No prueba que 7 sea el límite | Media |
| Un plazo se muestra solo si se cumple | El que ese negocio cumplió 9 de cada 10 veces. Si no hay historia, no se muestra ninguno | Prometer un plazo y fallar dejó a la gente menos satisfecha que no prometer nada [ECA-lab] ([Kumar y otros, 1997](https://ideas.repec.org/a/inm/ormksc/v16y1997i4p295-314.html) (res.)) | Media; el umbral es propio |
| La línea de tiempo dice hechos con su hora | «Enviada», «Respondió», «Entrevista propuesta». 0 pasos fingidos | Mostrar el trabajo hecho sube el valor percibido (5,36 contra 4,96), y lo baja si el resultado es malo (2,47 contra 3,24) [ECA-lab] ([Buell y Norton, 2011](https://www.hbs.edu/ris/Publication%20Files/Norton_Michael_The%20labor%20illusion%20How%20operational_f4269b70-3732-4fc4-8113-72d0c47533e0.pdf)) | Media: el segundo caso era un sitio de citas |
| El «no» habla del puesto y ofrece un paso | 25 palabras o menos: la decisión, un motivo de encaje y qué hacer ahora. 0 frases sobre cuánto costó elegir | Decir que otros encajaban más hizo volver a postular al 10,8 % de las mujeres, contra 6,7 y 7,3 % con otros motivos. En hombres no hubo diferencia [ECA] ([Bapna y otros](http://www.aeaweb.org/conference/2024/program/paper/ssSYbRBb)) | Media |
| El «no» no irrumpe | 0 correos o avisos que digan «no». Los del mismo día van juntos, plegados y con avisos parecidos al lado | Ver los rechazos seguidos bajó la búsqueda entre 21 y 26 %, en un juego con 203 jóvenes [ECA-lab] ([Zizzamia, 2025](https://ora.ox.ac.uk/objects/uuid:64531bf5-bd53-4dbc-917d-da9ae5294a29/files/s7d278w387)). Juntarlos no se probó | Media |
| La novedad se avisa sin contarla | Un correo neutro: «Hay una novedad en su postulación». 1 al día como máximo, apagado de fábrica y con baja de un toque | Anunciar menos correos (uno en tres meses y no uno al mes) bajó las bajas de 0,49 a 0,30 % [ECA] ([Damgaard y Gravert, 2016](https://repec.econ.au.dk/repec/afn/wp/16/wp16_03.pdf)) | Media. Pide cambiar RF-TAL-46 |
| Un solo momento especial | El primer «me interesa» que recibe la persona: hasta 1,5 s, se corta con un toque. El «no» nunca se anima. Necesita la excepción para hitos que la brújula ya decidió (C17) y que EX-17 todavía no dice | Primero previsible y después especial: así lo recomienda el equipo de diseño de un banco [Opinión] ([equipo de diseño, 2022](https://monzo.com/blog/2022/11/04/how-we-design-magic-moments-at-monzo), sin segunda revisión) | Baja: criterio |

**A favor y en contra.** Explicar ayuda menos de lo que se cree. La relación entre dar explicaciones y sentir justicia fue de 0,14, y en procesos reales de 0,04, que no se distingue de cero [Meta] ([Hausknecht y otros, 2004](https://ecommons.cornell.edu/server/api/core/bitstreams/5ac4063d-154a-4a1d-ad93-6cf84fe5defe/content)). Lo que pesa es que la respuesta llegue. Mostrar «Vista» calmaría una duda real, y también puede doler más si después no pasa nada. Hoy ese paso no existe en Talento, y conviene probarlo antes de sumarlo.

### 10. La confianza se muestra con hechos y la alerta sale solo ante una señal

Pedir dinero es una de las principales señales de una oferta falsa, según el Ministerio de Trabajo. Las otras tres son funciones poco claras, enlaces sospechosos y una empresa que no se puede identificar [Guía] ([El Peruano, 10-dic-2026](https://elperuano.pe/noticia/310717-cuidado-al-buscar-trabajo-estas-senales-pueden-revelar-una-falsa-oferta-de-empleo)). Una web puede decir eso de dos maneras: gritarlo en todas partes, y que deje de verse, o ponerlo justo cuando hace falta.

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| La promesa es una línea quieta | «Nunca pague para postular ni para empezar.», cerca del botón y en la conversación, como pide RF-TAL-37. 15 palabras o menos, sin rojo ni triángulo | Una advertencia repetida deja de verse, según una prueba con 15 a 16 personas y advertencias de programas [ECA-lab] ([Vance y otros, 2017](https://www.cl.cam.ac.uk/events/shb/2017/vance1.pdf)). No se probó con una línea quieta | Media |
| La alerta sale ante una señal y ofrece la salida | Cuatro señales: pago, documento, prisa, y otra app o enlace. La ven las dos partes, y solo quien postula ve dos botones: «No pagar y reportar» y «Seguir en Talento» | Frente a las advertencias usuales de un banco, sumar botones para cancelar o posponer solo en los pagos de riesgo bajó 81 % los engaños (de 22 a 4 %). Añadir más mensajes en todos los pagos los bajó 18 % [ECA-lab] ([Akesson y otros, 2023](https://www.nottingham.ac.uk/cedex/documents/papers/cedex-discussion-paper-2023-08.pdf)) | Media: 8 958 personas, pagos simulados |
| La comprobación se dice con palabras | «RUC activo y habido, según el padrón de SUNAT del 22/12/2026.» 0 insignias solas. El RUC de una persona natural no se muestra en público | Una insignia de verificado, sola, no cambió la credibilidad [ECA-lab] ([Vaidya y otros, 2019](https://seclab.cs.georgetown.edu/papers/twitter-credibility-chi2019.pdf)). Sitios con un sello comprado tenían más del doble de probabilidad de no ser confiables [Obs] ([Edelman, 2009](https://www.benedelman.org/adverse-selection-in-online-trust-certifications/)) | Media |
| La privacidad va pegada al botón | La casilla de hoy ya dice qué verá el negocio: nombre, distrito, oficios y lo que la persona cuenta de sí. Falta una frase: «Su celular, solo si acepta una entrevista» | Explicar junto a cada dato subió las respuestas de 56 a 67 %, con 52 estudiantes [ECA-lab] ([Kobsa y Teltzrow, 2005](https://grouplens.org/beyond2005/full/kobsa.pdf)) | Media |
| Cero trucos | 0 cuentas regresivas, 0 casillas ya marcadas, 0 «quedan pocos cupos», 0 avisos pagados sin la palabra «Pagado» | Los trucos suaves subieron la aceptación de 11,3 a 25,8 % y los agresivos, a 41,9 %, con 1 762 personas [ECA] ([Luguri y Strahilevitz](https://oag.ca.gov/sites/all/files/agweb/pdfs/privacy/shining-a-light-on-dark-patterns.pdf)). Otros, como la cuenta regresiva, no movieron nada. Aquí se renuncia a todos | Alta |
| Expectativa honesta | El aviso dice en cuánto responde el negocio, si ya tiene historia. Cuántos postularon queda como prueba, no como regla | Un portal en la India bajó el empleo 9 puntos, 4 donde había muchos avisos, porque la gente esperó más de lo que llegó [ECA] ([Kelley y otros, 2022](https://www.povertyactionlab.org/sites/default/files/research-paper/WP_3740_Online-Job-Portals_India_Magruder_June2022.pdf)) | Media: egresados técnicos |
| Reportar es fácil y tiene a dónde ir | 2 toques o menos, y el enlace a la denuncia sin nombre de la inspección del trabajo | [Guía] ([Sunafil](https://aplicativosweb7.sunafil.gob.pe/si.alerta/)) | Media |

**A favor y en contra.** La alerta también tiene un costo: en esa prueba, los pagos buenos bajaron de 57 a 50 %. Una palabra como «uniforme» o «depósito» puede ser inocente. Por eso la alerta no bloquea: muestra, ofrece salir y deja seguir.

**Lo legal, por confirmar.** La norma sanciona como muy grave exigir un pago por el servicio de colocación, según las reglas de las agencias privadas de empleo. Si alcanza a un negocio que cobra por su cuenta lo confirma un abogado [Guía] ([DS 009-2021-TR](https://busquedas.elperuano.pe/api/visor_html/1944838-2)). También debe confirmar si Talento cuenta como agencia privada de empleo, y si un correo con avisos nuevos cuenta como publicidad, que exige permiso previo [Guía] ([Código de Consumo, art. 58](https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=17)). Quedan cuatro consultas más: qué pasa si un negocio retiene documentos; quién responde por un aviso que excluye, el negocio o Talento; el texto oficial del reglamento de datos personales; y si alguna norma obliga a publicar el sueldo, que no se halló.

### 11. Publicar toma minutos y contestar, tres toques

Sin negocios contentos no hay avisos, y sin avisos nada de lo anterior importa. De 994 empresas peruanas, 53,0 % buscó personal por redes personales, 47,5 % con avisos y 34,1 % por redes sociales [Encuesta] ([IZA 16671](https://docs.iza.org/dp16671.pdf)). Para el dueño de un negocio chico, la competencia no es otra web: es preguntarle a un conocido. Publicar tiene que costar casi lo mismo.

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Todo claro antes de entrar | «Para negocios» dice cuánto cuesta, cuánto tarda la revisión y muestra un aviso de ejemplo | Hoy esa página es solo la entrada [Obs] (medición propia). De unas 23 quejas de empleadores en un sitio de opiniones, unas 17 son por cobros (sin verificar, y ninguna del Perú) | Media |
| Publicar es corto | 5 minutos o menos en la mitad de los casos; 10 campos como máximo | Un borrador automático bajó 44 % el tiempo de escribir el aviso, que promediaba 8 minutos [ECA] ([Wiles y Horton](http://www.emmawiles.com/storage/jobot.pdf)) | Media |
| El aviso se arma solo, y pide algo propio | Se elige el puesto y salen las tareas. Antes de publicar, 1 dato del negocio: «¿Cómo es un día de trabajo ahí?» | En esa prueba hubo 19 % más avisos, pero no se detectó aumento de contrataciones, y cada aviso publicado contrató 15 % menos. Quienes editaron entrevistaron 88 % más, lo que es asociación. Era texto de inteligencia artificial para encargos en línea; 180 324 empleadores | Media |
| El aviso no excluye | Se advierte al tocar «Continuar» si pide sexo, edad o estado civil, con una frase de reemplazo. La regla ya existe (RF-TAL-36) y falta construirla | La ley prohíbe esos requisitos sin una razón del puesto [Guía] ([Ley 26772](https://faolex.fao.org/docs/pdf/per201903.pdf); [Ley 27270](https://faolex.fao.org/docs/pdf/per201916.pdf)). El alcance lo confirma un abogado | Alta la guía |
| Responder cuesta casi nada | 3 toques por persona: la respuesta, el motivo y «Siguiente persona». No se abre sola, porque cada ficha abierta descuenta del cupo del día (RF-TAL-10). La ficha abre en 200 ms | Hoy la ficha toma 395 ms (tema 1). Los 3 toques son propios | Baja: falta ensayo |
| Un recordatorio anunciado | Se avisa al publicar que llegará. 1 al día como máximo, agrupado | Un recordatorio subió 4,7 puntos, sobre 26 %, los negocios que aceptaron una comisión más baja, y anunciarlo sumó 2; 34 000 negocios chicos de México [ECA] ([Kellogg](https://insight.kellogg.northwestern.edu/article/why-small-firms-take-a-pass-on-profitable-opportunities), nota de la universidad). Llevarlo a responder personas es inferencia | Media |
| El aviso vivo se confirma | A los 7 días se pregunta si el puesto sigue libre; si nadie contesta en 3, el aviso se pausa | En una bolsa de tecnología de Estados Unidos, la mitad de los avisos duró 7 días o menos [Obs] ([IZA 16903](https://docs.iza.org/dp16903.pdf)) | Media; los plazos son propios |

**A favor y en contra.** Ayudar al negocio rinde. En Francia, ayudar a redactar el aviso y a preseleccionar trajo 24 % más avisos y 10 % más contratos permanentes, con 7 438 empresas, casi tres cuartos con menos de 26 personas [ECA] ([J-PAL](https://www.povertyactionlab.org/print/pdf/node/6291881?lang=en)). En la India, sumar postulantes con el documento comprobado subió 68 % la contratación por el portal, con 1 576 empresas; llenar la vacante subió bastante menos, 11 % [ECA] ([Fernando y otros, 2023](https://www.aeaweb.org/doi/10.1257/aeri.20220566)). El reparo es el choque entre responder rápido y EX-11, que pide confirmar todo lo que envía un mensaje. Hoy Talento responde sin confirmar y sin poder deshacer, salvo si hay una entrevista de por medio. La propuesta: el mensaje espera unos segundos antes de salir, con «Deshacer» a la vista. Está por probar.

### 12. Se entiende leyendo poco, con letra grande y desde el teléfono que haya

El público no es el de los estudios. En el Perú, 90,2 % de los usuarios de internet entra por celular y 14,0 %, por computadora [Encuesta] ([INEI, abril a junio de 2026](https://www.inei.gob.pe/media/MenuRecursivo/boletines/boletin-tic-iit2026.pdf)). El 45,6 % de los hogares solo tiene conexión móvil, y apenas 5,3 % de los usuarios buscó empleo por internet [Encuesta] ([OSIPTEL, 2025](https://sociedadtelecom.pe/wp-content/uploads/2026/05/OSIPTEL_ERESTEL-2025.pdf)). El 70 % de los adultos lee en el nivel 1 o debajo, y 44 % no tenía base de computadora, con datos de 2017 y 2018 [Encuesta] ([OCDE](https://www.oecd.org/content/dam/oecd/en/about/programmes/edu/piaac/country-specific-material/cycle-1/Peru-Country-Note.pdf)).

| Regla | Medida | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Se cumple AA entera | 0 fallas automáticas por página, y revisión a mano de lo que la máquina no ve | Con AA, 61 estudiantes completaron 82,1 % de las tareas contra 65,0, y 15 % más rápido, sin tener discapacidad [ECA-lab] ([Schmutz y otros, 2016](https://www.gwern.net/doc/design/typography/2016-schmutz.pdf)). Con 110 personas pasaron de 58,1 a 75,4 % en quienes ven mal y de 83,6 a 89,2 % en quienes ven bien [ECA-lab] ([Schmutz y otros, 2017](https://www.gwern.net/doc/design/typography/2017-schmutz.pdf)) | Alta |
| Aguanta letra grande y pantalla angosta | Letra al 200 % y 320 px de ancho, sin cortar ni mover de lado | Lo pide la norma [Guía] ([WCAG, letra](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html); [WCAG, ancho](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)). Chrome ya puede seguir la letra del teléfono desde la versión 146 [Guía] ([Chrome](https://developer.chrome.com/release-notes/146)) | Alta; falta probar Talento al 200 % |
| Se diseña para los teléfonos que hay | Capturas a 320, 360, 384, 414 y 1 280 px | Los anchos más comunes suman menos de 30 %: no hay uno que mande [Obs] ([StatCounter](https://gs.statcounter.com/screen-resolution-stats/mobile/peru)) | Alta |
| Frases cortas y palabras de todos | De 15 a 20 palabras por frase, con 25 de techo | Simplificar un sitio subió las tareas logradas de 46 a 82 %; 50 personas en total [ECA-lab] ([NN/g, 2005](https://www.nngroup.com/articles/writing-for-lower-literacy-users/)) | Media |
| Todo se hace con el teclado y se oye bien | Foco siempre visible y a la vista completo (la norma pide que no se tape del todo); títulos en orden; 0 documentos PDF como única vía | [Guía] ([WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)). El PDF es un problema para 85,6 % de quienes usan lector de pantalla [Encuesta] ([WebAIM, encuesta 11](https://webaim.org/projects/screenreadersurvey11/)) | Alta |
| El aviso viaja bien por mensaje | «Enviar por WhatsApp» a la vista, sin bajar. Vista previa con puesto en dos líneas, y sueldo y distrito en 80 letras | 96,0 % de los usuarios usa redes o mensajería (la misma encuesta de OSIPTEL). El formato es de Meta [Guía] ([Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/)) | Alta en lo técnico; media en el efecto |
| El correo nunca es la única vía | Dos vías para todo lo que tiene plazo, como una entrevista | Solo 46,3 % de los usuarios de internet usa correo (la misma encuesta) | Alta |
| El aviso cuenta cómo es el lugar | Escaleras, de pie, carga y ruido, de una lista. Nunca se pregunta si la persona tiene discapacidad | 5,3 % de quienes tienen de 45 a 59 años vive con una discapacidad, y 20,5 % desde los 60 [Obs] ([INEI, Censo 2025](https://proyectos.inei.gob.pe/dir-segmentacion-ci/postcensal/prod/adjuntos/publicaciones/Presentacion_resultados.pdf)) | Media: inferencia |

**A favor y en contra.** La ventaja aquí es real y poco vistosa: 95,9 % de las portadas más visitadas del mundo tiene fallas de accesibilidad detectables [Obs] ([WebAIM, 2026](https://webaim.org/projects/million/)). En lo medido, Talento no tuvo ninguna, aunque nadie la probó con lector de pantalla. Dos límites. Que una web accesible se vea «más confiable» no está probado. Y una revisión automática encuentra cerca de 57 % de los problemas, según quien vende la herramienta [Proveedor] ([Deque](https://www.deque.com/automated-accessibility-coverage-report/)): el resto lo encuentra una persona. La ley de discapacidad alcanza también a webs de entidades privadas; a cuáles obliga lo confirma un abogado [Guía] ([Ley 29973, art. 23.2](https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=90011)). Casi la mitad de la gente **busca** trabajo sobre todo por conocidos (47,8 %, en ciudades, 2009 y 2010) [Encuesta] ([Banco Mundial](https://documents1.worldbank.org/curated/en/732801468293405763/pdf/616990ESW0whit0ficial0Use0Only00090.pdf)). Por eso compartir pesa tanto como postular.

## Los momentos, paso a paso

Los textos son ejemplos: van de usted, sin adjetivos y sin signos de admiración. Los tiempos son metas con el freno suave, salvo donde dice otra cosa. Lo que hoy no existe en Talento se marca con «(nuevo)»; parte de eso ya tiene su regla escrita y falta construirlo.

**Momento 1. Entrar y buscar.** Es la vitrina: aquí hay color y aire, y algo que hacer desde el primer segundo.

| Paso | Qué hace la persona | Qué ve y qué dice el texto | En cuánto |
|---|---|---|---|
| 1 | Toca un enlace o escribe la dirección | El titular, «Trabajos con el sueldo a la vista», y dos campos: «Oficio» y «Distrito» (nuevo). Abajo asoma la primera tarjeta. Nada encima | Titular en 1,2 s; en 1,5 s con el freno fuerte. Llega escrito y no parpadea |
| 2 | Escribe «moso» | Una sugerencia: «Mozo o mesero, 14 avisos» (nuevo) | 200 ms desde la última letra |
| 3 | Elige el distrito y toca «Buscar» | «14 avisos de mozo o mesero en Breña. Los más nuevos primero.» La búsqueda queda en la dirección: se puede compartir y volver a abrir | Acuse en 100 ms; lista en 200 |
| 4 | Abre los filtros y marca «Desde S/ 1,500» | El botón cuenta antes de aplicar: «Ver 6 avisos» (nuevo). Los filtros puestos quedan a la vista, cada uno con su «Quitar» | Cuenta en 200 ms |
| Si no hay avisos | Lee el vacío | «Todavía no hay avisos de panadero en Breña. Hay 3 en Jesús María y 5 de ayudante de cocina en Breña.» Tres botones: «Quitar el distrito» y uno por cada salida (nuevo). Aquí sí puede estar el gato | Igual que la lista. Mientras carga, nunca dice que no hay |

**Momento 2. Abrir un aviso y volver.** Es el recorrido que más se repite. Tiene que salir gratis.

| Paso | Qué hace la persona | Qué ve y qué dice el texto | En cuánto |
|---|---|---|---|
| 1 | Toca una tarjeta | La tarjeta se marca y se abre el aviso. Arriba: «Ayudante de cocina. S/ 1,500 al mes. 48 horas por semana, en 6 días. Breña, Lima. Publicado ayer.» | Acuse en 100 ms; aviso en 200 en 95 de cada 100 toques |
| 2 | Baja leyendo títulos | «Qué va a hacer», «Lo indispensable» y «Suma si tiene» (nuevo), «Cómo es el lugar» (nuevo) y «Sobre este negocio». En el último: «RUC activo y habido, según el padrón de SUNAT del 22/12/2026.» | Nada aparece al desplazar |
| 3 | Decide | Botón «Postular», fijo abajo. A su lado, «Guardar» y «Enviar por WhatsApp». Una línea quieta: «Nunca pague para postular ni para empezar.» (nuevo) | «Guardado» en 100 ms, sin esperar al servidor, y con «Deshacer» (nuevo) |
| 4 | Toca «Atrás» | La lista en el mismo punto, con la tarjeta marcada: «Visto» (nuevo) | 200 ms o menos, sin animación |
| En computadora | Hace clic en otra tarjeta | El aviso cambia al lado y la lista no se mueve. Antes de elegir, el panel dice qué hacer y no queda vacío | 200 ms |
| Si el aviso se cerró | Abre un enlace viejo | «Este aviso ya no está. Vea otros avisos.» No dice por qué ni muestra ningún dato del aviso | 200 ms |

**Momento 3. Postular.** Cada pantalla pide una decisión y dice cuánto falta.

| Paso | Qué hace la persona | Qué ve y qué dice el texto | En cuánto |
|---|---|---|---|
| 1 | Toca «Postular» sin haber entrado | «Para postular a Ayudante de cocina, entre con su cuenta de Google. Volverá a este mismo aviso.» | 100 ms |
| Si está dentro de otra app | Toca «Postular» | «Google no deja entrar desde esta app. Abra el aviso en su navegador.» Botones: «Abrir en Chrome», solo en Android, y «Copiar enlace» (nuevo: hoy se avisa recién en la entrada) | 100 ms |
| 2 | Completa sus datos, solo la primera vez | «Son 4 datos, una sola vez.» Después, «Paso 1 de 4», con una pregunta por pantalla, la etiqueta arriba y el teclado que toca (nuevo). Acepta los términos, en una casilla aparte sin marcar (RF-TAL-34) | Cada paso en 200 ms. Lo escrito se guarda en cada paso |
| Si algo está mal | Toca «Continuar» | Bajo el campo: «Al celular le falta 1 número.» El aviso se va al corregir | 100 ms |
| 3 | Elige la opción, si hay varias, revisa y marca su permiso | Un resumen de 6 líneas con «Cambiar» en cada una (nuevo). Sobre el botón, la casilla sin marcar con lo que verá el negocio. Debajo: «Su celular, solo si acepta una entrevista.» (nuevo) | 200 ms |
| 4 | Toca «Enviar postulación» | El botón dice «Enviando» y se bloquea. Solo cuando el servidor confirma: «Postulación enviada. Si el negocio responde, lo verá aquí.» Botones: «Ver mis postulaciones» y «Seguir buscando» (nuevo) | «Enviando» en 100 ms. La constancia se queda hasta que la persona sale |
| Si se corta la red | Espera | «No recibimos respuesta y no sabemos si se envió. Toque otra vez cuando tenga señal: no se envía dos veces.» Botón: «Reintentar» | Avisa apenas falla |

**Momento 4. Recibir una respuesta, también el «no».** Se escribe para leerlo en un mal día.

| Paso | Qué pasa | Qué ve y qué dice el texto | En cuánto |
|---|---|---|---|
| 1 | Espera | «Enviada el 23/12/2026.» Si el negocio tiene historia: «Respondió en 3 días o menos a 9 de cada 10 personas.» (nuevo) Si no la tiene, no se muestra ningún plazo | A la vista, sin buscarlo |
| 2 | Hay novedad | En la web, un «1» junto a «Mis postulaciones». Si pidió correos: «Hay una novedad en su postulación.» (nuevo) No dice cuál | El mismo día |
| 3 | El negocio quiere seguir | «El negocio quiere conversar con usted sobre Ayudante de cocina.» Botón: «Ver la conversación». La primera vez en la vida de esa cuenta, el gato saluda | Hasta 1,5 s, y se corta con un toque |
| 4 | El negocio dice que no | «Esta vez no. Gracias por postular. Buscaban a alguien con experiencia en el puesto. Hay 5 avisos que no la piden.» Botón: «Ver esos avisos» | Sin animación, sin rojo, sin gato |
| 5 | Pasan 7 días sin respuesta | «El negocio todavía no responde. Mientras tanto, puede postular a otros.» (nuevo) | Al abrir la lista |
| 6 | Un mensaje pide dinero | Junto al mensaje: «Este mensaje habla de un pago. Nunca pague para postular ni para empezar.» Botones: «No pagar y reportar» y «Seguir en Talento». El negocio ve la frase, sin los botones (nuevo) | Con el mensaje, no después |

**Momento 5. Publicar un aviso y responder.** Es el mostrador: compacto, con poco color y sin pasos de más.

| Paso | Qué hace el negocio | Qué ve y qué dice el texto | En cuánto |
|---|---|---|---|
| 1 | Abre «Para negocios» | Cuánto cuesta, cuánto tarda la revisión y un aviso de ejemplo, antes de pedirle que entre (nuevo) | Titular en 1,2 s |
| 2 | Elige el puesto | El aviso aparece armado, con las tareas de ese puesto. Marca las que van (nuevo) | 200 ms |
| 3 | Pone sueldo, horas, días y distrito | «Cuente algo propio: ¿cómo es un día de trabajo ahí?» (nuevo) | Meta: 5 minutos en total |
| Si excluye | Escribe «señorita de 18 a 25» | «La ley pide una razón del puesto para exigir sexo o edad. Pruebe: “Persona para atención al público”.» (nuevo: la regla RF-TAL-36 existe y falta construirla; el texto lo revisa un abogado) | Al tocar «Continuar» |
| 4 | Toca «Publicar aviso» | Ve el aviso como lo verá la gente. Después: «Su aviso está en revisión. Le diremos aquí cuando salga.» También: «Le recordaremos si hay personas esperando.» (nuevo) | «Enviando» en 100 ms |
| 5 | Abre «Mis avisos» | «3 personas esperan su respuesta. La primera, desde hace 2 días.» (nuevo: el servidor ya cuenta cuántas, la pantalla no lo muestra, y desde cuándo no existe) | Panel en 200 ms |
| 6 | Responde | Tres botones con palabra: «Me interesa», «Para la próxima» y «Esta vez no», que pide el motivo. Queda «Deshacer» a la vista y un botón, «Siguiente persona» (nuevo) | 3 toques por persona; ficha en 200 ms |
| 7 | A los 7 días | «¿El puesto sigue libre?» Botones: «Sí, sigue» y «Ya lo cubrí», que abre la confirmación de cierre de hoy: a cuántas personas les llega y qué leen (nuevo) | Un toque si sigue |

## Qué cambia en cada pantalla de Talento

| Pantalla | Qué cambia | El aviso que más pesa |
|---|---|---|
| Portada | Llega escrita. La franja de bienvenida, que hoy ocupa 38 % del celular (medición propia), se achica para que entren los dos campos. El vacío ofrece un botón | El titular «Trabajo cerca de su casa» y la frase de encima prometen lo que la lista todavía no hace. O cambian ya, o salen junto con el filtro (RF-TAL-07) |
| Lista de avisos | Seis datos en el mismo orden, cuenta de resultados, «Visto» y 20 avisos por tanda con «Vio 20 de 48» | En celular cada aviso ocupa hoy 263 px de alto (simulado). Con 168 entra cerca de la mitad más (cálculo de este informe) |
| Aviso | Renglón de 34 em, sueldo y horas arriba, bloque «Sobre este negocio» con la fecha del padrón | Con poca altura, una sola barra fija |
| Entrada | Nombra el puesto y devuelve con todo lo elegido. Avisa si se abrió dentro de otra app | Una segunda forma de entrar, sin contraseña, es una decisión (decisión 6) |
| Postular | Una pregunta por pantalla en celular; los mismos datos juntos en computadora. Fecha de nacimiento escrita, en tres campos | El teclado no puede tapar el botón: hoy la página no lo pide |
| Mis postulaciones | Hechos con hora, novedades arriba y los «no» del mismo día juntos | Decir «Vista» puede doler más que ayudar: se prueba antes |
| Conversación | Alerta junto al mensaje, con cuatro señales y dos salidas | Una alerta falsa molesta a un negocio honesto: no bloquea |
| Para negocios | Precio, plazo de revisión y ejemplo, sin entrar | Sin textos legales a la vista pierde fuerza: RF-TAL-34 espera al abogado |
| Publicar un aviso | Pide un dato propio y avisa si una frase excluye | El borrador que nadie edita trae más avisos, no más contrataciones |
| Mis avisos y ficha de quien postula | Cuántas personas esperan y desde cuándo. La ficha se abre en 200 ms, con un solo viaje al servidor | La ficha nunca se pide por adelantado: cada lectura queda anotada y descuenta del cupo del día (RF-TAL-10) |
| Página de error o sin red | Qué pasó, qué quedó guardado y un botón | «No hay» y «no cargó» son cosas distintas: se dicen distinto |

## Cómo se construye

Talento es hoy una página casi vacía que un programa llena en el teléfono. Está hecha con React, la librería que dibuja la pantalla, y TanStack Router, el enrutador que decide qué se ve en cada dirección. Su programa pesa **559 KiB sin comprimir, con un techo de 570** que una prueba vigila, y por la red viajan de 161 a 170 [Obs] ([verificación](../research_notes/Experiencia%20web%20inmersiva%20y%20amable/verificacion.md)). Quedan 11 KiB en lo publicado y 3,5 en `main`, construido y medido al cerrar este informe (566,5 KiB). Hoy solo el editor de avisos viaja aparte. Creció unos 43 KiB en tres días. **El buscador no cabe si antes no se parte la web o se baja su peso.**

**Presupuesto por tipo de página.** Son topes propuestos. El peso va en KiB por la red; el tiempo, con el freno suave.

| Página | Texto (HTML) | Programa | Imágenes | Lo principal a la vista | Abrirla desde adentro |
|---|---|---|---|---|---|
| Portada | 8 | 120 | 30 | 1,2 s | 100 ms |
| Lista de avisos | 8 | 120 | 20 | 1,2 s | 200 ms; al volver, 100 y en el mismo punto |
| Aviso | 6 | 120 | 20 | 1,2 s | 200 ms en 95 de cada 100 toques |
| Postular | 4 | 130 | 0 | 1,5 s | 100 ms, sin viaje al servidor |
| Panel del negocio | 1 | 150 | 20 | 2,0 s | 200 ms y un solo viaje |

A todas se suman 12 KiB de estilos y 41 de letras. De los 120 de programa, 92 son React y el enrutador, ya medidos, y 28 son una meta sin medir. El tope de 1,2 s deja solo de 100 a 150 ms para hidratar, que tampoco se midió. Los toques se juzgan aparte: la primera señal en la pantalla, en 100 ms en tres de cada cuatro toques y en 200 en 95 de cada 100.

| Técnica | Qué hacer | Por qué |
|---|---|---|
| Pedir el aviso al apoyar el dedo | **Adoptar ya**, tarjeta por tarjeta | Es chico y se nota con mala red. Se pide el destino que de verdad se abre: en computadora no es el mismo que en celular |
| Partir el programa por ruta | **Adoptar ya** | Quien mira un aviso no necesita el panel del negocio. Libera sitio para el buscador |
| Teclado, letra de respaldo y márgenes del teléfono | **Adoptar ya** | Desde Chrome 108, el teclado tapa lo que está fijo abajo, y hay que pedir lo contrario [Guía] ([Chrome](https://developer.chrome.com/blog/viewport-resize-behavior)) |
| Autocompletar nombre, celular y correo | **Adoptar ya** | Quien lo usa abandona 75 % menos los formularios; es asociación [Proveedor] ([Chrome](https://developer.chrome.com/blog/autofill-insights-2024)) |
| Espera del enrutador | **Adoptar ya** | De fábrica tarda 1 000 ms en mostrar que carga y luego deja la espera a la vista 500 más. Hay que escribir los dos tiempos, no uno [Obs] ([verificación](../research_notes/Experiencia%20web%20inmersiva%20y%20amable/verificacion.md)) |
| Datos del aviso dentro del HTML | **Adoptar pronto** | Ahorra un viaje. Lo permite la política de seguridad de hoy, sin cambiarla |
| Página escrita en el servidor, ruta por ruta | **Probar con plan** | TanStack Start, que lo permite, llegó a su versión 1.0 el 13-oct-2026 [Proveedor] ([TanStack](https://tanstack.com/blog/tanstack-start-1-0)). Cinco componentes ponen medidas desde el programa; escritas en el servidor, la política de seguridad las ignoraría |
| Título que viaja entre pantallas | **Al final, a prueba** | Con el estilo del tema 6 y sin animar al volver. Se apaga donde el navegador no distingue ida de vuelta |
| Esquina de curva continua | **Solo adorno** | Chrome y Edge desde la versión 139 y Safari desde la 27.3; Firefox no [Guía] ([datos de MDN](https://raw.githubusercontent.com/mdn/browser-compat-data/main/css/properties/corner-shape.json)) |
| Precargar páginas enteras con reglas del navegador | **No adoptar** | No actúan dentro de una web de una sola página, y la política de seguridad las bloquea |
| Animar alto, ancho o al desplazar; vidrio en listas | **No adoptar** | En una demostración, mover la posición perdió 50 % de los cuadros y la forma recomendada, 1 % [Proveedor] ([web.dev](https://web.dev/articles/animations-guide)) |
| Guardar toda la lista en el teléfono | **No adoptar todavía** | La memoria del navegador ya guarda lo cargado. Otra base local es peso y fallas nuevas |

**El orden: primero lo que más se nota por lo que cuesta.** Uno, que la portada no espere a ningún pedido y que el aviso se pida al apoyar el dedo. Dos, las guardias: saltos, 320 px de ancho y toque a mitad de movimiento, también en Safari y Firefox. Tres, teclado, letra de respaldo y márgenes. Cuatro, partir por ruta. Cinco, el buscador. Seis, los datos dentro del HTML. Siete, la página del aviso escrita en el servidor. Ocho, las salidas suaves y el título viajero.

**Lo primero que haría:**

| N.º | Cambio | Efecto esperado | Tamaño | Regla o requerimiento que toca |
|---|---|---|---|---|
| 1 | La portada no espera a la cuenta ni a la lista para mostrar su titular | De unos 2,9 a 2,3 s con el freno fuerte, medido en local | Chico | EX-20 |
| 2 | El titular deja de prometer cercanía, y el vacío ofrece un botón | La web cumple lo que dice | Chico | RF-TAL-07 y EX-14 |
| 3 | Pedir el aviso al apoyar el dedo | De 50 a 130 ms menos con los datos demorados 150, según cuánto dure el toque | Chico | RF-TAL-41: antes hay que fijar qué reloj manda |
| 4 | Partir el programa por ruta | Sitio para crecer. La primera visita baja menos | Mediano | RF-TAL-27 |
| 5 | Construir el buscador por oficio y distrito, con «Visto» y vuelta al mismo punto | Empata lo que las grandes ya dan | Grande | RF-TAL-40, con plan aprobado |
| 6 | Meta de 7 días para responder, a la vista del negocio, y novedad por correo a quien lo pida | Ataca la queja que diseño y reglas pueden mover | Mediano | RF-TAL-15, 39 y 46 |
| 7 | La página del aviso llega escrita y el programa la toma | Cerca de la mitad de la espera, y buena vista previa al compartir | Grande | EX-20 y RF-TAL-31 |

## Qué confirma, qué matiza y qué contradice de las reglas de hoy

Son propuestas. Ninguna regla cambia aquí: cada cambio va en su propia solicitud. La evidencia está en el tema que se indica.

| Regla de hoy | Veredicto | Cambio que se propone | Tema |
|---|---|---|---|
| EX-01, trato de usted; EX-10, un solo botón ámbar; EX-17, radios y sombras | **Confirma** | Un arreglo: el relleno del menú, de 8 a 4. No hay evidencia peruana sobre usted o tú en empleo | 5 |
| EX-02, frases de 25 palabras o menos | **Matiza** | Meta de 15 a 20, con 25 de techo | 12 |
| EX-04 y EX-13, el error ayuda y se perdona el formato | **Confirma; añade** | En la web se revisa al tocar «Continuar», no al salir del campo | 8 |
| EX-09, lo frecuente en tres toques | **Matiza** | Vale como piso para buscar. No prueba que sea fácil | 7 |
| EX-11, deshacer en vez de preguntar | **Matiza** | Al responder a muchas personas, el mensaje espera unos segundos con «Deshacer». Hoy sale sin confirmar y sin deshacer | 11 |
| EX-12, nunca se pierde lo escrito | **Confirma; añade** | Tampoco se pierde el lugar en la lista ni los filtros | 7 |
| EX-14, el vacío enseña con un botón | **Se incumple hoy** | Darle a la portada vacía su botón | 7 |
| EX-17, nada pasa de 200 ms | **Confirma**, con una excepción por escribir | Escribir la duración: de fábrica, la transición del navegador dura 250. Y sumar la celebración de un hito, que la brújula ya decidió (C17) | 6 y 9 |
| EX-17, una sola curva | **Matiza**, solo si algo viaja | «Una curva para recorridos de hasta 24 píxeles y otra, con nombre, para el único elemento que cruza la pantalla» | 6 |
| EX-17, no lo dice | **Añade** | «Ninguna animación detiene ni pierde un toque» | 6 |
| EX-17, medidas de letra y espacio | **Añade** | Tope de renglón de 34 em y piso de 14 en Talento | 4 |
| EX-18, contraste, foco y 48 px | **Confirma; tiene huecos** | Nombrar la letra al 200 %, los 320 px de ancho y el foco nunca tapado del todo: la norma que cita los exige. Que se vea completo es pedir más | 12 |
| EX-18, un botón se reconoce por su forma | **Matiza** | El secundario se separa 1,12 a 1. Un borde de 3 a 1 lo arregla, y pide cambiar la skill de diseño | 5 |
| EX-20, unos 300 KiB de JavaScript | **Matiza: falta la unidad** | «300 KiB en la red». Y una meta aparte de 120 para páginas públicas. Hoy viajan de 161 a 170. Pide cambiar también RF-TAL-27, que cuenta esos 300 sin comprimir | 1 |
| EX-20, más de 1 s muestra avance | **Se incumple hoy** en la primera carga | El titular no espera a ningún pedido | 1 |
| EX-20, teléfono de referencia | **Matiza** | «A24 4G o equivalente; el A16 4G y el A07 4G sirven de reemplazo» | 1 |
| EX-29, registros en tabla con páginas | **Confirma, con alcance** | Escribir que la lista pública de avisos no es un registro | 7 |
| RF-TAL-03, sueldo, horas y días por opción | **Confirma; añade** | Sumar el turno o la hora de entrada, que hoy no se guarda | 8 |
| RF-TAL-05, cuánto dura publicado un aviso | **Añade** | Preguntar a los 7 días si el puesto sigue libre y pausarlo si nadie contesta en 3. Hoy la única pausa automática es por el RUC (RF-TAL-04) | 11 |
| RF-TAL-07, sin prometer cercanía | **Se incumple hoy**; ese caso espera la aprobación de la fundadora | Cambiar el titular y la frase de encima. Decidir si la tarjeta dice el rubro | 7 |
| RF-TAL-08, volver al mismo aviso | **Matiza** | Guardar también lo elegido: hoy vuelve solo con el número del aviso | 8 |
| RF-TAL-09, línea de tiempo | **Matiza** | Si se suma el paso «Vista», hay que cambiar este requerimiento. Primero se prueba | 9 |
| RF-TAL-12, motivos del «no» | **Matiza** | Revisar «Elegimos a otra persona para el puesto.», que no dice en qué encajaba más, y sumar motivos. Es criterio de trato, no un resultado probado | 9 |
| RF-TAL-15, 10 días | **Añade; matiza** | Una meta de 7 días. Los 10 siguen como tope del cupo. Revisar la frase de hoy, «El negocio tiene hasta el {fecha} para responderle.»: se lee como una promesa que nadie asegura | 9 |
| RF-TAL-27, techo de 570 KiB | **Confirma; añade** | Medir también lo que viaja por la red, y por página | 1 |
| RF-TAL-31, enlace y vista previa | **Confirma; matiza** | Ofrecer avisos parecidos al cerrado revela su oficio y su distrito. Hoy no se permite: habría que cambiarlo | 7 |
| RF-TAL-36, frases que excluyen | **Confirma; añade** | Una frase de reemplazo, y avisar al tocar «Continuar», antes de publicar | 11 |
| RF-TAL-37, aviso y alerta de pago | **Confirma; añade** | Tres señales más, y dos botones de salida solo para quien postula | 10 |
| RF-TAL-39, cuántas esperan | **Confirma; añade** | Mostrarlo en la pantalla, que falta, y decir también desde cuándo | 11 |
| RF-TAL-40, un oficio y un distrito | **Confirma; matiza** | Permitir varios distritos a la vez, sumar sueldo y sin experiencia, y buscar por puesto y no solo por oficio. Lo último toca RF-TAL-48, cuya lista de puestos hoy no baja a quien busca | 7 |
| RF-TAL-41, medir el toque | **Añade** | Escribir el reloj: desde que se suelta el dedo, con un toque de 40 a 80 ms | 1 |
| RF-TAL-46, correos | **Matiza** | Sumar un correo neutro de novedad y otro de avisos nuevos, apagados de fábrica. Una entrevista, siempre por dos vías: pide prender ese correo de fábrica o sumar otro canal (decisión 7) | 9 y 12 |
| RF-TAL-48, el aviso se arma por puesto | **Confirma; añade** | Pedir un dato propio antes de publicar | 11 |

## Cómo se comprueba

| Dónde | Qué se comprueba | Pasa si |
|---|---|---|
| **La máquina**, en cada solicitud | Peso por página, saltos al cargar y al filtrar, 320 px de ancho, letra al 200 %, foco nunca tapado y toque a mitad de movimiento | Cumple los topes. Cada guardia se rompe a propósito una vez para ver que avisa |
| **La máquina**, en cada solicitud | Frases de más de 25 palabras, tuteo, signos de admiración, enlaces rotos, y sueldo y fecha en el 100 % de los avisos | 0 casos |
| **El laboratorio** | Las mismas cinco páginas con cuatro redes: el freno fuerte; el suave; 9 Mbps y 100 ms; 12,88 y 54. Procesador 4 y 6 veces más lento | Titular en 1,5 s con el freno fuerte y en 1,2 con el suave |
| **El laboratorio** | Un A16 o un A07 de verdad, con saldo y dentro de una app de mensajes y de una red social | Se lee el aviso, y al postular se entiende cómo salir al navegador |
| **La calle**, cuando haya visitas | Lo principal, la respuesta al toque y los saltos, en tres de cada cuatro visitas | 2,5 s, 200 ms y 0,1 como mínimo [Guía] ([web.dev](https://web.dev/articles/vitals)). Hoy Talento no mide rapidez real |
| **Las personas** | Cinco por ronda, cada dos semanas: una con necesidad de acceso, una de 45 años o más y tres con secundaria o menos. En persona y con su propio teléfono | Se arregla lo que traba a dos o más |

**Cinco tareas, leídas en voz alta.** Abrir un aviso que llegó por mensaje. Hallar un trabajo de su oficio en su distrito. Decir cuánto pagan y si el negocio es real. Postular. Saber si le respondieron. Se anota si terminó sin ayuda, dónde se detuvo y cuánto tardó. No se pregunta si le gustó.

**Cuántas personas hacen falta.** Cinco de cinco solo permite decir que lo logra más de la mitad: desde 51 %. Con 36 de 40, el logro real está entre 76 y 97 % (cálculo de las notas). Por eso se declara éxito con 40. El gusto se mide con un cuestionario corto de ocho preguntas, el UEQ-S, y 60 personas. No está validado para personas con poca lectura: se prueba antes con cinco y, si no se entiende, se pregunta si lo recomendaría. La meta es llegar a la banda «bueno»: 1,55 en lo práctico y 1,25 en lo placentero [Obs] ([Hinderks y otros, 2018](https://scitepress.org/Papers/2018/71883/pdf/index.html)). Las mismas personas ven Talento y una de las grandes, en orden sorteado. **Recién ahí se podrá decir si la supera.**

**Lo que no conviene hacer todavía:** pruebas de dos versiones con el público. Con pocas visitas no detectan nada. El caso de los botones necesitó millones de personas y aun así quedó en duda. La ventaja de ser nuevo es otra: hoy un cambio grande no molesta a nadie acostumbrado a lo anterior [Opinión] ([NN/g](https://www.nngroup.com/articles/fresh-vs-familiar-aggressive-redesign/)).

## Las decisiones que le tocan a quien dirige el producto

| N.º | Decisión | Recomendación | A favor | En contra | Qué falta para decidir |
|---|---|---|---|---|---|
| 1 | ¿Se parte la web y se escribe desde el servidor antes de sumar más funciones? | Sí: partir primero, el buscador después y luego la página del aviso | Quedan 3,5 KiB libres en `main`. Escribirla baja la espera a cerca de la mitad | Atrasa el buscador unas tareas, y Start es reciente | Un ensayo en una sola ruta, con la hidratación medida |
| 2 | ¿Talento se compromete a que todos reciban respuesta en 7 días? | Sí, como meta visible para el negocio, sin prometerlo a quien postula hasta tener historia | Es la queja que el diseño y una regla pueden mover juntos | El negocio puede sentirlo como presión | Medir cuánto tardan hoy los primeros negocios (RF-TAL-24 es lo más cercano) |
| 3 | ¿Se abre en todo el país o por pocos distritos y oficios? | Por pocos, con avisos suficientes | Una lista corta y viva se siente mejor que una grande y vacía | Se renuncia a visitas de otras zonas | Elegir distritos. Vara propuesta: 20 avisos reales, o más de un oficio con avisos, antes de invitar |
| 4 | ¿Cambia ya el titular «Trabajo cerca de su casa»? | Sí, hasta que exista el filtro | La web cumple lo que promete | Se pierde una frase cálida | Nada técnico: dos textos, el titular y la frase de encima |
| 5 | ¿Se mantiene la promesa de cero ventanas, también cuando exista la app? | Sí, por escrito | Es la ventaja más visible de hoy | Menos instalaciones y menos cuentas | Decidir la franja: al pie de la lista, 10 % del alto |
| 6 | ¿Una segunda forma de entrar, sin contraseña? | Sí, después del buscador | Dentro de otra app no se puede entrar con Google | Más código, más soporte y más datos que cuidar | Contar cuántos se quedan en ese muro. Un código por mensaje cuesta plata: falta la cifra |
| 7 | ¿Se avisa a la persona por correo que hay novedad? | Sí, neutro y apagado de fábrica | Nadie tiene que entrar a mirar si pasó algo | Menos de la mitad usa correo | Qué segunda vía se suma y cuánto cuesta |
| 8 | ¿La tarjeta dice algo del negocio? | El rubro sí; el nombre, al abrir | Ayuda a elegir sin regalar la lista de quién contrata | Las grandes muestran el nombre | Verlo con cinco personas |
| 9 | ¿Se muestra el paso «Vista»? | No todavía | Evita la espera más amarga: visto y sin respuesta | Mucha gente querría saberlo | Prueba con personas que hayan postulado este mes |
| 10 | ¿Letra de lectura de 18 en computadora y piso de 14? | Sí al piso; el 18, a prueba | Se lee mejor a la distancia de un monitor | Cabe menos texto | Una prueba con 40 personas |
| 11 | ¿El botón secundario lleva borde? | Sí | Se reconoce sin depender del color del texto | La skill de diseño lo prohíbe hoy: hay que cambiarla a la vista | Dos maquetas y cinco personas |
| 12 | ¿Quién revisa lo legal antes de abrir? | Un abogado, con la lista del tema 10 | Agencia de empleo, avisos que excluyen, correos y accesibilidad | Tiempo y costo | Encargarlo |

## Los límites de la evidencia

**Lo que no se encontró.** Ningún estudio mide qué web da más gusto a quien busca trabajo en un negocio chico, en el Perú ni en la región. Casi todo viene de tiendas, buscadores, servicios públicos o laboratorio con estudiantes. Varios estudios de belleza usan capturas de pantalla, y uno de los más grandes las mostró medio segundo. No hay ensayo sobre juntar los «no», mostrar «Vista», una línea quieta contra estafas ni un título que viaja. Nadie midió cuántas postulaciones trae un segundo menos de espera.

**Lo que hizo la verificación.** De 299 afirmaciones, 113 quedaron confirmadas y 148, con un matiz. En 28, la fuente no decía eso, y 10 no se pudieron abrir. Las que más cambiaron este informe son cinco: la espera en blanco no se debe solo a la cuenta; escribir la página la baja a la mitad y no a la quinta parte; el estilo de la transición perdía todos los toques; el sueldo a la vista tiene evidencia dividida; y los 7 días son una meta, no un límite probado. Después, dos revisores más cotejaron el informe ya escrito con las notas, los requerimientos y el código de Talento, y se corrigió lo que hallaron.

**Lo que sigue sin verificar o sin confirmar.** El estudio que prefirió radios de 12 y 18 no se pudo abrir, y por eso no sostiene ninguna regla. Las quejas de empleadores vienen de un sitio de opiniones que rechazó la lectura. Los sueldos, las fechas y el peso de las dos bolsas grandes constan solo en el conteo propio de ese día: en la segunda visita rechazaron el navegador de prueba. Las reglas sobre agencias privadas de empleo no se pudieron leer. El reglamento de datos personales se leyó en traducción automática. Lo que publicó cada empresa no tiene auditoría.

**Lo que limita las medidas propias.** Es un solo día, una sola búsqueda y una computadora, a veces muy ocupada. Los ensayos de toque y de precarga se hicieron solo en Chromium, la base de Chrome. Falta un teléfono de verdad, Safari y Firefox. Las dos bolsas grandes rechazaron el navegador de prueba, y no se rodeó: por eso no hay carrera de igual a igual. Y Talento se vio con avisos inventados. Con avisos reales, largos y desordenados, puede verse peor.

## Conclusión

La pregunta pedía una web armoniosa, sofisticada y nada cortante. La evidencia dice que ese aspecto ya está casi resuelto en Talento: los radios, el contraste y la calma se confirman, y quedan arreglos chicos. Lo que falta es de otra clase. **Sofisticado, para quien busca trabajo, es que la página esté antes que la duda y que alguien conteste.** Por eso el mejor diseñador de esta web, en los próximos meses, será en parte quien parta el programa y en parte quien consiga que cada negocio responda.

Hay también una lección de tamaño. Una bolsa con cientos de miles de avisos no puede pedirle a cada empresa que conteste a cada persona. Una chica, sí. La ventaja de Talento no es hacer lo mismo con menos: es hacer lo que solo se puede hacer siendo chico, y guardarlo como regla antes de crecer. Superar por mucho a las grandes en cantidad no va a pasar pronto. Superarlas en cómo se siente una persona después de postular puede pasar en su primer distrito.

## Glosario

- **CLS, saltos de la página:** cuánto se mueve lo que ya se veía mientras termina de cargar. Cero es nada.
- **Freno fuerte y freno suave:** los dos ajustes con que se imitó una red lenta. Demoran 562,5 y 150 ms cada pedido.
- **Hidratar:** que el programa tome la página que llegó escrita, sin borrarla ni volver a dibujarla.
- **HTML:** el texto con que llega escrita una página web.
- **INP, respuesta al toque:** cuánto tarda la pantalla en mostrar algo después de tocar.
- **KiB:** 1 024 letras o números de computadora. «Por la red» es comprimido; «sin comprimir», ya abierto en el teléfono.
- **LCP, lo principal a la vista:** cuánto tarda en aparecer el elemento más grande de la primera pantalla.
- **Partir por ruta:** que cada página baje solo el programa que usa.
- **Contraste 4,5 a 1:** cuánto se separa el texto de su fondo. Es el piso del nivel AA. Para bordes de campos, 3 a 1.
- **Em:** una medida igual al tamaño de la letra. Con letra de 16, un em son 16 px.
- **Política de seguridad de la página:** la lista de qué puede cargar y ejecutar. Protege de código ajeno.
- **Silueta:** el dibujo gris de lo que está por aparecer.
- **Vitrina y mostrador:** la parte que invita, con color y aire, y la parte donde se trabaja, compacta.
- **Padrón de SUNAT:** la lista pública de contribuyentes. «Activo y habido» quiere decir que está vigente y que se le ubica en su dirección.
- **RUC 10 y RUC 20:** el de una persona con negocio y el de una empresa. El primero lleva dentro el número de documento de la persona.
