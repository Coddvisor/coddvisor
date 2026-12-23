# Deleite y apps que enseñan jugando: qué se puede llevar a una app de trabajo serena

> **Correcciones.** Las correcciones a esta nota están en [verificacion.md](verificacion.md), que volvió a abrir las fuentes. La nota queda como registro de lo que encontró su línea de investigación y no se reescribió. El 22-dic-2026 solo se tradujeron los encabezados de plantilla y se agregó este aviso.

Notas del 22-dic-2026. Los tipos de evidencia son los del encargo. Los artículos de Nielsen Norman Group (NN/g) van como [Opinión] experta, o como [Obs] cuando relatan sus pruebas con usuarios. La prensa que cuenta un caso va como [Obs]. «(sin verificar)» marca lo que salió de un resumen del buscador o de una fuente secundaria porque el original no abrió: varias revistas y medios devolvieron error 403. Las cifras [Empresa] y [Proveedor] no tienen auditoría independiente. Todo está parafraseado; hay una sola cita textual.

Términos. «Háptico»: la vibración corta que se siente al tocar. «DAU»: las personas que usan la app en un día. «Retención a 7 días»: la parte de quienes siguen usándola una semana después. «d» o «g»: el tamaño de un efecto; 0,2 es pequeño y 0,5 es mediano. «Habituación»: la respuesta baja cuando el mismo estímulo se repite.

## 1. La app de idiomas más usada: mascota, vibración, sonido, mediciones y críticas

### Conclusión
La app de idiomas (Duolingo) anima a sus personajes con Rive y una «máquina de estados»: un diagrama que dice qué animación sigue según lo que pasa. Lo que midió por una animación es pequeño (+1,7 % de retención a 7 días en personas nuevas). Lo grande vino de la racha, que funciona por miedo a perder. Sobre sonido y vibración casi no publicó nada.

### Hallazgos citados
- **Herramienta.** Usa Rive; lo contó en 2022. La eligió por el peso bajo de los archivos, porque calzaba con su app y porque el animador entrega directo al ingeniero. Cada personaje sale en un solo archivo. Unos estados mueven la pose y otros la boca, y corren a la vez. [Empresa] [blog, 10-nov-2022](https://blog.duolingo.com/world-character-visemes/)
- **Sincronía con el habla.** Con diez personajes y más de 100 cursos, no podían animar bocas a mano. Cada sonido va a un «visema» (una forma de boca; dibujaron más de 20) y los tiempos salen de su propio reconocimiento de voz. [Empresa] [mismo artículo](https://blog.duolingo.com/world-character-visemes/)
- **Estados de ánimo.** En reposo el personaje asiente, parpadea y mueve las cejas; al terminar el ejercicio reacciona al acierto o al error. En la videollamada con un personaje hay más: escucha, «piensa» mientras el sistema demora, se confunde o se impresiona. Ocho animaciones de cabeza y ocho de cuerpo dan más de 64 variantes en un archivo de menos de 1 MB. [Proveedor] [Rive, 20-mar-2025](https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life). Rive dice que la app bajó 15 veces el peso de sus animaciones. [Proveedor] [Rive, act. oct-2026](https://rive.app/blog/rive-as-a-lottie-alternative)
- **Sonido y celebración.** Tras cada ejercicio hay un sonido agradable y una celebración breve de un personaje; al cerrar la sesión, un refuerzo mayor. La empresa dice que un mundo cálido y de poca presión social baja la ansiedad de quien teme equivocarse. [Empresa] [documento de método, 2023](https://duolingo-papers.s3.amazonaws.com/reports/Duolingo_whitepaper_duolingo_method_2023.pdf)
- **Vibración.** El mismo documento dice que los hápticos, en ráfagas cortas y de poca amplitud, resultan agradables; cita un estudio de 2009. [Empresa] [documento de método, 2023](https://duolingo-papers.s3.amazonaws.com/reports/Duolingo_whitepaper_duolingo_method_2023.pdf). Las preferencias traen interruptores separados para efectos de sonido, vibración, animaciones y mensajes de ánimo. [Empresa] [blog, 20-ene-2026](https://blog.duolingo.com/learning-with-hearing-aids/)
- **Lo que midió.**

| Cambio | Efecto | Fuente |
|---|---|---|
| Animación nueva al extender la racha | +1,7 % de personas nuevas que siguen a los 7 días | [Empresa] [blog, 31-ene-2022](https://blog.duolingo.com/how-duolingo-streak-builds-habit/) |
| Permitir dos «protectores de racha» | +0,38 % de DAU | mismo artículo |
| Todo el sistema, en 4 años | retención de usuarios actuales +21 %; DAU por 4,5; más de la mitad del DAU con racha de 7 días o más | [Empresa] [su ex jefe de producto, 28-feb-2023](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth) |
| Contador de movimientos copiado de un juego | neutro, tras dos meses de trabajo | mismo artículo |
| Insignias | +2,4 % de DAU. La insignia por registrarse no movió nada y se retiró | [Empresa] [su jefa de crecimiento, 17-jul-2017](https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker) |
| Mensajes de un «entrenador» en la app | +7,2 % de retención a 14 días | mismo artículo |

- **Críticas.** (a) La propia empresa admite que perder la racha desmotiva y que el miedo a perderla frena a algunos antes de empezar. [Empresa] [blog, 31-ene-2022](https://blog.duolingo.com/how-duolingo-streak-builds-habit/). (b) Siete experimentos con más de 4 000 participantes: con la racha intacta, 66,23 % repitió la actividad; con la racha rota, 57,86 %. Resaltar la rotura baja la constancia, más si la persona se culpa; poder repararla lo atenúa. [ECA-lab] [INSEAD, sobre el artículo del Journal of Consumer Research](https://knowledge.insead.edu/marketing/consumer-streaks-are-motivating-key-keeping-them-alive). (c) Un análisis académico halló interfaces claras, pero también notificaciones excesivas e imágenes con carga emocional. [Obs] [Castro y Valença, 2025](https://deceptive.design/articles/teaching-or-manipulating-on-the-adoption-of-bright-and-deceptive-patterns-by-duolingo).

### Inferencias
- Se puede llevar: un personaje con pocos estados (reposo, mirar, reaccionar), una reacción breve al terminar algo y un interruptor por cada canal.
- No se puede llevar: la racha y lo que vive de la culpa. Un negocio cierra algunos días; una racha castigaría el descanso.
- El efecto de una animación es chico y se vio en personas nuevas. Apoya gastar el deleite en los primeros días y en hitos.

### Vacíos
- No encontré un artículo oficial sobre cómo diseñó sus sonidos de acierto y de fin de lección, ni sobre sus hápticos. Lo que circula es de terceros.
- Ninguna cifra pública aísla el efecto de la mascota. Las cifras son de 2017 a 2023, sin actualización.

## 2. Cariño sin presión en otras apps de consumo

### Conclusión
Fuera del juego, el cariño sale de cuatro cosas baratas: una voz propia donde no hay tarea, una celebración ocasional que se apaga, un buen rato cuando algo falla y un resumen del período. Casi ninguna trae cifras de efecto.

### Hallazgos citados
- **Mascota y microtextos fuera de la tarea.** Una plataforma de correo masivo pone saludos al azar de su mascota arriba de cada página. El autor del artículo dice que crean expectativa, que nunca llevan avisos, cifras ni ayuda, y que a algunas personas no les gustará. Otra plataforma baja su tono juguetón en las herramientas de trabajo. Sin cifras. [Opinión] [A List Apart, 18-oct-2011](https://alistapart.com/article/personality-in-design/)
- **Celebración ocasional.** En una herramienta de gestión de tareas para equipos, unas criaturas cruzan la pantalla al completar tareas. No salen cada vez: pueden aparecer tras varias seguidas. Se encienden o se apagan en los ajustes. Sin cifras. [Empresa] [su blog, mar-2016](https://asana.com/inside-asana/new-celebrations)
- **Sin internet.** El juego del dinosaurio de Chrome sumaba 270 millones de partidas al mes, la mayoría en países con datos caros o inestables, como India, Brasil, México e Indonesia. Se hizo para que quedarse sin red molestara menos. [Empresa] [Google, 6-sep-2018](https://blog.google/products/chrome/chrome-dino/)
- **Resumen del período.** El resumen anual de Spotify tuvo en 2025 más de 200 millones de personas en 24 horas (+19 %) y más de 500 millones de veces compartido (+41 %). Cuenta a quien vio al menos una historia. La edición de 2024 fue criticada por traer pocos datos. [Empresa, vía prensa] [TechCrunch, 4-dic-2025](https://techcrunch.com/2025/12/04/spotify-says-wrapped-2025-is-its-biggest-yet-with-200m-users-in-its-first-day)

### Inferencias
- Un resumen de la semana o del mes es el pariente sereno de la racha: mira hacia atrás y no exige volver mañana. Gusta por los datos propios, no por la fiesta.

### Vacíos
- No hallé cifras del efecto de las pantallas vacías con personalidad ni de los microtextos.

## 3. Deleite: cuándo ayuda, cuándo irrita y qué es la habituación

### Conclusión
El deleite de superficie suma solo sobre una base usable y lejos de la tarea con apuro. Repetido, cansa. Lo bonito sí compra paciencia ante fallas menores, no ante las graves.

### Hallazgos citados
- **Dos deleites.** El de superficie es local: una animación, un microtexto, un sonido. El profundo llega cuando todo lo demás está cubierto, en este orden: funcional, confiable, usable y, recién arriba, placentero. Se recuerda más lo malo que lo bueno. El humor forzado puede restar confianza a una marca formal. [Opinión] [NN/g, 5-mar-2017](https://www.nngroup.com/articles/theory-user-delight/)
- **Ánimo y tarea.** El ánimo positivo vuelve a la gente más tolerante con dificultades menores. El estrés estrecha la atención. Lo que se usa bajo estrés exige el diseño más cuidado y sin distracciones; lo que se usa en calma puede ganar con lo placentero. [Opinión, con base experimental] [Norman, «Emotion & Design», 2002](https://jnd.org/emotion-design-attractive-things-work-better/)
- **Efecto estética-usabilidad.** 252 personas calificaron 26 variantes de un cajero automático. Lo bonito se asoció más con la facilidad percibida que con la real. Hace perdonar problemas chicos, no los grandes. [ECA-lab] [NN/g, 3-feb-2024, revisado sep-2026](https://www.nngroup.com/articles/aesthetic-usability-effect/)
- **Irrita al repetirse.** En pruebas con usuarios, una animación gustó la primera vez y molestó después. Las que se ven seguido estorban y alargan la tarea. [Obs] [NN/g, 21-sep-2014](https://www.nngroup.com/articles/animation-usability/). Un háptico agradable de vez en cuando cansa si suena seguido. [Guía] [Apple](https://developer.apple.com/design/human-interface-guidelines/playing-haptics). Demasiada vibración lleva a apagarla toda. [Guía] [Android](https://developer.android.com/develop/ui/views/haptics/haptics-principles). El humor en un error se gasta si el error se repite. [Opinión] [NN/g, 14-may-2023](https://www.nngroup.com/articles/error-message-guidelines/)
- **El clip de Office (1997 a 2007).** Se probaron más de 250 personajes. Los grupos de prueba ya señalaban su mirada como inquietante. Aparecía con ofertas no pedidas, seguía interrumpiendo a quien ya sabía y se repetía. Se apagó de fábrica hacia 2001 y se retiró en 2007. [Obs] [Mental Floss, 31-jul-2023](https://www.mentalfloss.com/technology/computers/tragic-life-clippy-worlds-most-hated-virtual-assistant); [Wikipedia](https://en.wikipedia.org/wiki/Office_Assistant). Una tesis de Stanford (2003) halló que pesan la etiqueta social del agente, su apariencia y cómo se lo presenta. [ECA-lab] [resumen de la tesis](https://jerz.setonhill.edu/?p=1399).
- **Habituación, con evidencia.** Avisos de seguridad que cambian de forma resisten mejor la habituación, medida en el cerebro; en un estudio posterior la ventaja se mantuvo cinco días. [ECA-lab] (resúmenes, sin abrir: [CHI 2015](https://dblp.uni-trier.de/rec/conf/chi/AndersonKJEHV15.html)). Con 756 estudiantes y 14 semanas, el efecto de la ludificación cayó desde la semana 4 y se recuperó en parte entre la 6 y la 10. [Obs] (resumen: [Rodrigues y otros, 2022](https://link.springer.com/article/10.1186/s41239-021-00314-6)). El regulador británico lo recoge: la novedad del confeti y de las felicitaciones se diluye. [Opinión] [FCA, jun-2024](https://www.fca.org.uk/publication/research-notes/research-note-digital-engagement-practices-trading-apps-experiment.pdf)

| Se gasta con la repetición | Se gasta poco o nada |
|---|---|
| La misma animación, muchas veces | La respuesta que confirma causa y efecto: el mejor háptico no se nota, pero se extraña al apagarlo (Apple) |
| El chiste en un error frecuente | La base clara y agradable (estética-usabilidad) |
| Confeti y felicitaciones | Lo que cambia de forma cada vez |
| La ludificación entera, hacia la semana 4 | Lo que llega una vez por período con datos propios (el resumen anual aún crecía 19 % en 2025) |

### Inferencias
- Tres remedios con respaldo: rareza, variación y control (se salta y se apaga).
- El clip no fracasó por ser un personaje. Fracasó por interrumpir, no aprender y no callarse.

### Vacíos
- No encontré un ensayo que mida satisfacción con y sin micro-animaciones en una app de trabajo.
- No verifiqué en fuente primaria los tres niveles de Norman (visceral, conductual, reflexivo): su ensayo de 2002 no los trae.

## 4. Micro-interacciones: el modelo de Saffer y una venta

### Conclusión
Una micro-interacción es un momento que hace una sola tarea chica. Tiene cuatro partes. En una venta, la «respuesta» es lo visible y los «ciclos» deciden cómo cambia con la repetición.

### Hallazgos citados
- **Las cuatro partes.** Disparador: lo que la inicia, sea un toque o una condición del sistema. Reglas: el orden de lo que pasa y lo que se puede hacer. Respuesta: cómo la persona entiende las reglas. Ciclos y modos: cuánto dura, si se repite y cómo cambia con el tiempo; los modos, solo para acciones críticas y raras. [Opinión] [Saffer, en Smart Design](https://smartdesignworldwide.com/ideas/microinteractions-details-matter/)
- **Tiempos.** La respuesta a un toque debe empezar antes de 0,1 s. [Obs] [NN/g, 2014](https://www.nngroup.com/articles/animation-usability/). Una respuesta simple dura unos 100 ms y un cambio grande de pantalla, de 200 a 300 ms; cuanto más frecuente, más corta y sutil; pasados 500 ms se siente como demora. [Opinión] [NN/g, 9-feb-2020](https://www.nngroup.com/articles/animation-duration/)
- **Vibración.** Lo muy frecuente, muy sutil; lo importante, como enviar un formulario, más fuerte. Un buen clic dura de 10 a 20 ms. Entre una vibración que zumba y ninguna, ninguna. [Guía] [Android](https://developer.android.com/develop/ui/views/haptics/haptics-principles). El iPhone trae tres tipos para el resultado de una tarea: éxito, advertencia y error. [Guía] [Apple](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)

### Inferencias
Ejemplos propuestos; no vienen de una fuente.

| Momento | Disparador | Regla | Respuesta | Ciclo |
|---|---|---|---|---|
| Agregar un producto | Toque en el producto | Suma 1. Si ya está, sube la cantidad | La fila aparece en menos de 100 ms y el total cambia de golpe. Tic sutil | Igual en la venta 1 y en la 1 000 |
| Cambiar una cantidad | Toque en más o menos, o mantener | Mínimo 1. Bajo 1 pregunta si se quita | El número cambia al instante. Al mantener, acelera | Si la persona siempre escribe, abre el teclado numérico |
| Cobrar | Toque en «Cobrar» | Se guarda entera o no se guarda. Sin red queda en cola | El botón pasa a «Cobrado» con un visto. Vibración de confirmación, más fuerte que los tics | La primera vez es un hito; después, siempre igual |

### Vacíos
- No pude abrir el libro (403). Las definiciones vienen del artículo del autor.

## 5. La regla del pico y el final: cerrar el día y el primer uso

### Conclusión
La gente recuerda una experiencia por su momento más intenso y por su final, casi sin contar cuánto duró. Es firme en psicología. En productos digitales la evidencia es parcial: clara para el esfuerzo percibido, irregular para el gusto y la preferencia.

### Hallazgos citados
- **El experimento original.** Mano en agua a 14 °C por 60 s, contra lo mismo más 30 s a 15 °C. El 69 % eligió repetir la versión larga. [ECA-lab] [citado en Gutwin y otros, CHI 2016](https://www.cs.mcgill.ca/~jeromew/data/COMP766/CHI2016/p5608-gutwin.pdf). NN/g da 80 % para el mismo estudio: las fuentes no coinciden. [NN/g, 30-dic-2018](https://www.nngroup.com/articles/peak-end-rule/)
- **Ensayo clínico.** 682 pacientes de colonoscopía. A la mitad se le añadió un final menos doloroso. Calificaron ese final 1,7 contra 2,5 sobre 10 y el total 4,4 contra 4,9. Volvieron más a repetir el examen (razón de probabilidades 1,41; p = 0,038). [ECA] [Redelmeier, Katz y Kahneman, 2003](https://sparq.stanford.edu/sites/g/files/sbiybj19021/files/media/file/redelmeier_et_al._2003_-_memories_of_colonoscopy.pdf)
- **Metaanálisis.** 174 efectos: la correlación del pico y el final con la evaluación posterior es 0,58 (de 0,49 a 0,66). La duración casi no cuenta. El promedio de la experiencia predice parecido. [Meta] (resumen, sin abrir el texto: [Alaybek y otros, 2022](https://ideas.repec.org/a/eee/jobhdp/v170y2022ics0749597822000334.html))
- **En pantallas.** Con formularios, la gente prefirió las secuencias con el pico y el final menos trabajosos, aunque solo en una de tres condiciones (sin verificar: [CHI 2015](https://researchr.org/publication/CockburnQG15)). En juegos casuales (12 participantes en el primer experimento), el orden cambió con fuerza la dificultad recordada; la diversión y las ganas de repetir mejoraron en un juego y no cambiaron en otros. [ECA-lab] [Gutwin y otros, 2016](https://www.cs.mcgill.ca/~jeromew/data/COMP766/CHI2016/p5608-gutwin.pdf). En 2017 se halló que lo último pesa en la preferencia y lo primero no. [ECA-lab] (resumen, sin abrir: [versión aceptada](https://ir.canterbury.ac.nz/bitstream/10092/14654/2/accepted-version.pdf))
- **Aplicación.** Cerrar en alto; lo negativo se recuerda más; ante un corte, decir qué pasó y cuánto falta. [Opinión] [NN/g, 2018](https://www.nngroup.com/articles/peak-end-rule/). En experiencias de un día entero la regla predice peor. [Obs] [Wikipedia](https://en.wikipedia.org/wiki/Peak%E2%80%93end_rule)

### Inferencias
- Cerrar el día es, literalmente, el final del episodio. La última pantalla debe ser una confirmación serena y cierta. Un faltante de caja se muestra antes, con su salida, y no como lo último que se ve.
- Quitar picos negativos (una venta perdida, un error que asusta) rinde más que añadir picos positivos.
- En el primer uso manda el abandono (sección 8), no la memoria: lo primero no pesó en la preferencia.

### Vacíos
- No hallé un estudio del pico y el final en apps de trabajo ni en jornadas largas con cien tareas.

## 6. Mascotas y personajes: aprendizaje, confianza, edad y bancos

### Conclusión
Un personaje mejora un poco el aprendizaje y bastante la percepción, sobre todo en niños. En adultos el efecto es pequeño. No hallé ningún estudio con adultos de 50 a 65 años y una mascota en una app de dinero.

### Hallazgos citados
- **Efecto persona.** Con 100 escolares, la sola presencia de un personaje mejoró cómo percibían la experiencia, aun con un personaje poco expresivo. [ECA-lab] (resumen: [Lester y otros, CHI 1997](https://chi1997.acm.org/proceedings/paper/jl.html))
- **Agentes que enseñan.** 43 estudios y 3 088 participantes: efecto pequeño pero significativo, mayor en escolares que en universitarios, y mayor con texto en pantalla que con voz. [Meta] [Schroeder, Adesope y Gilbert, 2013](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/How-Effective-are-Pedagogical-Agents-for/99900601056901842). Otro, con 32 efectos y 2 104 participantes: g = 0,20. Los agentes en 2D (0,38) tienden a rendir más que los 3D (0,11). El movimiento, la voz y los gestos no cambian el resultado. [Meta] [Castro-Alonso y otros, 2021](https://repub.eur.nl/pub/133141)
- **Caras y colores en el material.** 33 muestras y 2 924 personas: recuerdo d = 0,39; comprensión 0,32; motivación propia 0,26; agrado apenas 0,11; dificultad percibida −0,21. La motivación sube más en niños (indicio provisional). [Meta] [Brom, Stárková y D'Mello, 2018](https://artemis.ms.mff.cuni.cz/main/papers/emodesign_manuscript_1rev_180928_FINAL_norev.pdf)
- **Edad.** Entre los 25 y los 60 años, el tiempo por tarea sube 0,8 % por año (61 personas; dato de 2008). No justifica pautas aparte para alguien de 50. [Obs] [NN/g, 2008](https://www.nngroup.com/articles/middle-aged-web-users/)
- **Dinero y personajes.** Con 1 256 personas, un asistente financiero con rasgos humanos bajó el riesgo percibido porque subió la confianza, con efecto adverso en quienes saben poco de finanzas. [ECA-lab] (sin verificar: [prepublicación, 2026](https://arxiv.org/html/2602.13625v1))
- **Un banco con personajes.** Kakao Bank (Corea) abrió un millón de cuentas en 5 días; cerca de un millón pidió la tarjeta con su personaje favorito. El análisis lo explica también por comodidad y comisiones. [Obs] [KEI, 10-ago-2017](https://keia.org/analysis/koreas-new-craving-for-kakao-bank/). Después creció entre mayores: de 1,67 a 2,28 millones de clientes de 50 a 59 años en un año. La nota lo atribuye a la interfaz y a la familiaridad con la mensajería, no a los personajes. [Obs] [Asia Economy, 23-feb-2022](https://view.asiae.co.kr/en/article/2022022308470095306)

### Inferencias
- A un adulto la mascota no le estorba si no interrumpe. Tampoco es una palanca: es un gesto de marca.
- Basta un personaje 2D con pocos estados. Más movimiento no da más efecto.
- El único dato de dinero aconseja cuidado: un personaje puede bajar la guardia de quien menos sabe.

### Vacíos
- Sin estudios de mascotas en bancos o billeteras con adultos de 50 a 65 años. Sin casos latinoamericanos medidos: un banco grande del Perú usa un cuy en sus campañas de ahorro, sin cifras públicas (sin verificar: [Mercado Negro](https://www.mercadonegro.pe/marketing/bcp-effie-2026-gran-effie/)).

## 7. Celebrar en un contexto de trabajo y de dinero

### Conclusión
Los reguladores no persiguieron el confeti por alegre. Persiguieron lo que empuja a repetir una conducta: puntos, sorteos, listas y avisos. La evidencia sobre el confeti solo es mixta. La pauta más útil viene de un equipo de software financiero: celebrar lo que logró la persona, y pocas veces.

### Hallazgos citados
- **El caso.** Una app de inversión (Robinhood) soltaba confeti en los «primeros»: la primera operación, el primer paso con efectivo, un referido. Lo quitó el 31-mar-2021 y dijo que distraía. [Obs] [CNBC, 31-mar-2021](https://www.nbcboston.com/news/business/money-report/robinhood-gets-rid-of-confetti-feature-amid-scrutiny-over-gamification-of-investing/2343214/). Massachusetts la había denunciado en 2020. El acuerdo de ene-2024 costó US$ 7,5 millones y prohíbe imágenes de celebración ligadas a operar seguido y funciones que imiten juegos de azar. La empresa niega que su app fuera un juego. [Obs] [WealthManagement, 18-ene-2024](https://www.wealthmanagement.com/regulation-compliance/robinhood-pays-7-5m-to-settle-massachusetts-gamification-charge)
- **Ensayos de reguladores.**

| Ensayo | Muestra | Resultado |
|---|---|---|
| [ECA] [Regulador de Ontario, 2022](https://www.getsmarteraboutmoney.ca/learning-path/research-reports/gamification-other-behavioural-techniques/) | 2 430 | Puntos sin valor: 39 % más operaciones. Lista de «más negociadas»: 14 % más probable operar esas acciones |
| [ECA] [FCA, Reino Unido, jun-2024](https://www.fca.org.uk/news/press-releases/fca-keeps-trading-apps-under-review-over-gaming-concerns) | 9 140 | Avisos emergentes: +11 % de operaciones. Puntos con sorteo: +12 %. Precios que parpadean y tabla de posiciones: sin efecto significativo. Efectos mayores en mujeres, en quien sabe menos de finanzas y en menores de 35 |

- **El confeti solo.** La revisión del regulador británico cita un experimento donde el confeti y los mensajes de ánimo no cambiaron el riesgo tomado, y otro donde felicitaciones e insignias subieron el volumen 5,2 %, y 12,5 % entre quienes prefieren apps más festivas, que sabían menos de finanzas. [ECA-lab, citados por el regulador] [FCA, nota completa](https://www.fca.org.uk/publication/research-notes/research-note-digital-engagement-practices-trading-apps-experiment.pdf)
- **Pauta de un equipo de software financiero y contable.** Celebrar lo que la persona logró, no lo que hizo la empresa. Demasiado seguido o por poca cosa resulta molesto o condescendiente. Preguntar cada cuánto ocurre el momento: si es diario, mejor un mensaje simple de éxito. En una prueba, un cliente dijo ante una celebración por un solo paso: «Why are you celebrating? There's still so much to do». [Opinión, con una prueba de uso] [guía de contenido](https://contentdesign.intuit.com/?p=10293)
- **Corte.** No hacer esperar a que una animación termine, menos si se ve más de una vez; evitar movimiento propio en lo que ocurre seguido. [Guía] [Apple, movimiento](https://developer.apple.com/design/human-interface-guidelines/motion)
- **Vibración.** Usar los patrones del sistema según su significado, no abusar y permitir apagarla. [Guía] [Apple](https://developer.apple.com/design/human-interface-guidelines/playing-haptics). En iPhone no suena con ahorro de batería ni con la cámara activa. En Android conviene la función que usa las constantes del sistema («confirmar», «rechazar»): no pide permiso de vibración. [Guía] [Expo SDK 58](https://docs.expo.dev/versions/latest/sdk/haptics/)
- **Sonido.** En modo silencio la gente espera que callen los sonidos no esenciales, incluidos los efectos, y que el volumen del sistema gobierne todo. [Guía] [Apple, audio](https://developer.apple.com/design/human-interface-guidelines/playing-audio). En adultos mayores, sumar señal sonora a la respuesta de una pantalla táctil mejoró el desempeño. [ECA-lab] [Lee, Poliakoff y Spence, 2009](https://ora.ox.ac.uk/objects/uuid:82d330bc-9460-4dc8-97be-7fe4234f0b2b). En la India, más de 20 millones de comercios usan un parlante que anuncia cada pago. [Obs] [TechCrunch, 22-feb-2024](https://techcrunch.com/2024/02/22/google-pay-takes-its-qr-sound-box-to-small-merchants-in-india-after-trial-run)

### Inferencias
- La línea que trazan los ensayos: no premiar la frecuencia. Un hito que pasa una vez no empuja a repetir nada.
- Quien tiene menos estudios responde más a estos empujones. Es una razón ética para no ludificar.
- Vibración de confirmación al cobrar: sí, la del sistema. Sonido de fiesta: apagado. Un sonido informativo de cobro es otra decisión; la nota de billeteras la desarrolla.

### Vacíos
- Ninguna fuente fija cuántos segundos dura una celebración de hito ni cada cuánto conviene. Los 1,5 s del proyecto no tienen evidencia a favor ni en contra.
- No hallé pruebas publicadas del confeti en billeteras o apps de pago, ni medición de la vergüenza por un sonido delante de la clienta.
- No se confirmó qué motor de vibración trae el Galaxy A16; los baratos suelen traer el más tosco (sin verificar: [SamMobile](https://www.sammobile.com/news/how-do-phone-vibration-motors-work/)).

## 8. Bienvenida y primeros pasos

### Conclusión
Lo que tiene evidencia: aprender haciendo, dar valor antes de pedir el registro y poder saltar. El recorrido de pantallas no mejora el desempeño.

### Hallazgos citados
- **Evitar el recorrido.** Los tutoriales en tarjetas no mejoraron el desempeño en las pruebas de NN/g: cuestan toques y memoria. Si hay recorrido, breve, opcional y con «saltar» bien visible. Mejor, ayuda en contexto. [Obs] [NN/g, 21-jun-2020](https://www.nngroup.com/articles/mobile-app-onboarding/)
- **Depende de la complejidad.** Con más de 45 000 jugadores y ocho diseños de tutorial, el tutorial subió hasta 29 % el tiempo de juego en el juego más complejo y no sirvió en los dos simples. [ECA] [Andersen y otros, CHI 2012](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/)
- **Valor antes del registro.** Mover el registro unos pasos atrás subió cerca de 20 % el DAU de la app de idiomas; afinar los avisos de registro que se pueden posponer sumó 8,2 %. [Empresa] [2017](https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker)
- **Avance a la vista.** En un lavadero, la tarjeta con 2 sellos regalados de 10 se completó en 34 % de los casos; la de 8 sellos vacía, en 19 %. [ECA] (sin verificar: [Nunes y Drèze, 2006](https://msbfile03.usc.edu/digitalmeasures/jnunes/intellcont/Endowed%20Progress%20Effect-1.pdf) no abrió)
- **Abandono.** 25 % de las personas deja una app tras una sola sesión (12 000 apps, oct-2018 a mar-2019). [Proveedor] [Localytics](https://uplandsoftware.com/localytics/?p=1576). En Android, entre 20 % y 24 % vuelve al día siguiente según informes de 2025. [Proveedor] (sin verificar: [Adjust](https://www.adjust.com/blog/what-makes-a-good-retention-rate/) dio 429)

### Inferencias
- Vender es una mecánica que se descubre probando: mejor una primera venta de práctica que un recorrido.
- El avance a la vista sirve para la puesta en marcha, que termina. No para metas de ventas, que no terminan.

### Vacíos
- Las cifras de abandono son generales y viejas. No hay dato de apps de negocio en el Perú.

## 9. Errores, sin internet y pantallas vacías como momentos de marca

### Conclusión
En un error, la marca se nota por la calma y la salida, no por el chiste. El humor cabe solo en fallas raras.

### Hallazgos citados
- **Error.** Lenguaje llano, sin culpar, cerca del lugar del problema, con la solución y sin perder lo escrito. Nunca solo color o animación. Nada de humor si el error puede repetirse. [Opinión] [NN/g, 2023](https://www.nngroup.com/articles/error-message-guidelines/)
- **Mayores.** En pruebas con 123 personas de 65 o más, suelen culparse de los errores y les cuesta leer mensajes oscuros o mal ubicados. Piden diseño que perdone. [Obs] [NN/g, 8-sep-2019](https://www.nngroup.com/articles/usability-for-senior-citizens/)
- **Vacío.** Una pantalla totalmente vacía confunde: no se sabe si carga, si falló o si no hay nada. Tres pautas: decir el estado del sistema, enseñar en contexto y dar un camino directo a la tarea. Un ejemplo ofrece datos de muestra para explorar. [Opinión] [NN/g, 19-sep-2021](https://www.nngroup.com/articles/empty-state-interface-design/)
- **Sin internet.** Ante un corte, decir qué pasa y cuánto falta. [Opinión] [NN/g, 2018](https://www.nngroup.com/articles/peak-end-rule/). Un momento lúdico lo vuelve tolerable (el dinosaurio, sección 2).

### Inferencias
- Para quien teme equivocarse, el momento de marca es oír: su venta está guardada, esto pasó, esto sigue.
- La mascota puede acompañar la espera sin red si no tapa el mensaje ni la salida.

### Vacíos
- No hallé mediciones de ilustración o mascota en errores.

## 10. Animación de mascota en teléfonos baratos: Rive y Lottie

### Conclusión
Rive rinde más y sus archivos pesan menos, pero suma megabytes a la app. Lottie ya suele estar instalada y hoy se acerca en peso de archivo. Nadie publicó mediciones en un Galaxy A16 o A07.

### Hallazgos citados
| Medida | Rive | Lottie | Fuente |
|---|---|---|---|
| Peso del archivo | 10 a 15 veces menor que el JSON de Lottie; un caso, de 240 KB a 16 KB | El formato comprimido pesa 80 % menos que el JSON; dice ser comparable | [Proveedor] [Rive](https://rive.app/blog/rive-as-a-lottie-alternative); [Proveedor] [LottieFiles, 20-mar-2026](https://lottiefiles.com/blog/lottie-animations/lottiefiles-or-rive) |
| Peso de la librería en Android | 2,40 MB de descarga y 7,03 MB instalada (64 bits); 2,32 y 6,00 (32 bits) | Sin cifra hallada | [Proveedor] [Rive, ene-2026](https://rive.app/docs/runtimes/runtime-sizes) |
| Lo mismo, medido por un tercero | Paquete +14,8 MB; descarga +5 a 6 MB; instalada +11 a 12 MB (con 2,7 MB de animaciones) | Solo suma las animaciones | [Obs] [Wikimedia, ago-2026](https://phabricator.wikimedia.org/T433250) |
| Cuadros por segundo, teléfono de 2014 | cerca de 60 | cerca de 17 | [Obs] [Callstack, 2023](https://callstack.com/blog/lottie-vs-rive-optimizing-mobile-app-animation) |
| Memoria en esa prueba | 276 MB (gráficos 184) | 246 MB (gráficos 123) | mismo; los parciales no suman el total |

- **Decisión de Wikimedia.** Se quedó con Lottie: ya estaba integrada, el texto debía seguir nativo por accesibilidad y Rive sumaba peso. [Obs] [misma tarea](https://phabricator.wikimedia.org/T433250)
- **React Native.** El paquete nuevo de Rive pide React Native 0.78 o superior, Expo SDK 53 o superior, Android 7 y, desde React Native 0.87, Nitro Modules 0.36.2 o superior. Permite poner tope a los cuadros por segundo. No trata «reducir movimiento» ni gama baja. [Guía] [Rive](https://rive.app/docs/runtimes/react-native/react-native).
- **Reducir movimiento.** Reanimated 4 obedece el ajuste del sistema por defecto: la animación salta a su valor final. [Guía] [Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/). La norma pide poder apagar el movimiento que nace de una interacción, salvo que sea esencial (WCAG 2.3.3, nivel AAA). [Guía] [W3C](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

### Inferencias
- Para una mascota de pocos estados que vive en la vitrina, el costo de sumar Rive (de 2,4 a 6 MB de descarga) pesa más que su ventaja. Vale la pena solo si la mascota va a reaccionar a datos en varios lugares.
- Con Rive o con Lottie, «reducir movimiento» hay que programarlo a mano: se muestra la pose final quieta.

### Vacíos
- Sin mediciones de procesador ni de batería en gama baja con Android actual. La única prueba independiente de cuadros por segundo es de 2023, con un teléfono de 2014.
- No verifiqué qué versión de Lottie para React Native acompaña a Expo 58.

## 11. Qué es apto para «serena con momentos especiales» y qué queda fuera

### Conclusión
Apto: lo raro, breve, saltable, apagable y ligado a un logro propio. Fuera: lo que premia la frecuencia, interrumpe o usa la culpa.

### Hallazgos citados
- Las fuentes de cada criterio están en las secciones 1 a 10 y en la tabla de reglas del cierre.

### Inferencias
- **Ocho criterios.** Es raro. No demora. Se salta. Se apaga. Respeta «reducir movimiento» y el silencio. Varía. No empuja a repetir. No interrumpe. Sus medidas están en la tabla de reglas.
- **Apto.** Mascota 2D en la bienvenida, las pantallas vacías, la espera sin red y los hitos. Frase corta con ícono. Vibración de confirmación del sistema. Resumen de la semana o del mes que informa sin felicitar. Primera venta de práctica.
- **Fuera.** Celebrar cada venta, como la app de idiomas celebra cada ejercicio. Racha, puntos, niveles, insignias por actividad. Caras tristes o reclamos por no entrar. Humor en errores. Sonido de fiesta encendido de fábrica. Ayudante que aparece solo.

### Vacíos
- Ningún criterio se probó con dueñas de negocio peruanas. Son hipótesis para una prueba con 5 a 8 personas.

## Reglas que salen de esta evidencia para Coddvisor

Firmeza: alta, con ensayos o varias fuentes independientes; media, con una guía oficial o cifras de empresa coherentes; baja, por inferencia o un estudio lejano.

| N.º | Regla | Número o medida | Fuente | Firmeza |
|---|---|---|---|---|
| 1 | El deleite vive en la vitrina. En el mostrador, solo respuesta funcional | 0 animaciones decorativas al vender y cobrar; la respuesta empieza antes de 100 ms | Norman 2002; Apple; NN/g 2014 y 2020 | Alta |
| 2 | Se celebra lo que la persona logró y pasa pocas veces | 1 vez por hito y por cuenta; lo diario no se celebra | Guía de software financiero; NN/g 2014; FCA 2024 | Media a alta |
| 3 | Nada premia la frecuencia | 0 puntos, sorteos, rachas, tablas e insignias por actividad | Ontario 2022 (+39 %); FCA 2024 (+12 %); rachas rotas 2023 (66 % contra 58 %) | Alta, aunque los ensayos son de inversión |
| 4 | Los hitos por cantidad no se anuncian ni muestran avance | 0 barras hacia «10 ventas» o «100 ventas» | Progreso regalado 2006 (34 % contra 19 %, sin verificar); Ontario 2022 | Media, por inferencia |
| 5 | La celebración se corta con cualquier toque y no tapa la siguiente acción | Hasta 1,5 s (cifra del proyecto, sin fuente); transiciones de 100 a 300 ms | Apple; NN/g 2020 | Media |
| 6 | Cada hito tiene su propia pieza | 0 repeticiones de la misma animación | Avisos que cambian de forma; NN/g 2014 | Baja a media |
| 7 | Vibración: la confirmación del sistema al cobrar y en hitos | «Confirmar» en Android y «éxito» en iPhone; 0 vibraciones largas hechas a mano; si zumba en el teléfono de referencia, ninguna | Android; Apple; Expo SDK 58 | Media; falta probar en A16 y A07 |
| 8 | Sonido de celebración apagado de fábrica. Todo sonido obedece silencio y volumen | 0 sonidos de fábrica | Apple, audio | Media |
| 9 | Cuatro interruptores, y obedecer «reducir movimiento» | Sonido, vibración, animaciones y mensajes; con el ajuste del sistema, pose final quieta | App de idiomas 2026; WCAG 2.3.3; Reanimated 4 | Alta |
| 10 | La mascota nunca interrumpe ni ofrece ayuda no pedida | 0 apariciones propias al vender y cobrar | El clip de Office; A List Apart 2011 | Media a alta |
| 11 | Mascota 2D, pocos estados, sin culpa | 3 a 5 estados; 0 caras tristes por no usar la app | Castro-Alonso 2021 (2D 0,38 contra 3D 0,11); Castro y Valença 2025 | Media |
| 12 | El cierre del día termina en una confirmación serena | Última pantalla: 1 frase de hecho y el resumen; lo negativo va antes y con salida | Redelmeier 2003; metaanálisis 2022 (0,58); NN/g 2018 | Media: en pantallas la evidencia es parcial |
| 13 | Primer uso: aprender haciendo | 0 carruseles; 1 venta de práctica en la primera sesión; el registro, lo más tarde que se pueda | NN/g 2020; Andersen 2012; app de idiomas (+20 % de DAU) | Media a alta |
| 14 | Error y sin internet: sin humor, sin culpa, con salida | Cada mensaje dice qué pasó y qué hacer; lo escrito no se pierde | NN/g 2023 y 2019 | Alta |
| 15 | La pantalla vacía dice el estado, enseña y da el primer paso | 3 elementos | NN/g 2021 | Alta |
| 16 | En vez de racha, un resumen del período que informa | Semanal o mensual; no cuenta días seguidos ni felicita por el monto | Resumen anual 2025; rachas rotas 2023 | Baja a media |
| 17 | Antes de sumar una librería de animación, medir su peso | Rive: de 2,4 a 6 MB de descarga; archivo de personaje bajo 1 MB | Rive 2026; Wikimedia 2026; Callstack 2023 | Media; falta medir en A16 y A07 |

### Lo que confirma, matiza o contradice de lo ya decidido
- **Confirma las dos capas.** Lo que se usa con apuro pide cero distracción; lo que se usa en calma gana con lo placentero (Norman, Apple, NN/g).
- **Confirma** celebrar solo lo raro con frase corta e ícono; nunca racha, puntos ni nivel; nada que premie anotar más; pantalla vacía que enseña y ofrece el primer paso; cierre con cualquier toque sin tapar el botón.
- **Matiza los 200 ms.** Calza con la respuesta al toque (100 ms). Una hoja o una pantalla grande que entra puede pedir de 200 a 300 ms.
- **Matiza los hitos de 10 y 100 ventas.** Valen si llegan sin anuncio. Con anuncio o barra de avance se vuelven meta, y eso sí premia anotar más.
- **Matiza «la primera semana cumplida».** Debe contarse por calendario desde la primera venta. Contada por días seguidos con ventas, es una racha con otro nombre.
- **Resuelve la vibración.** Sí, con el patrón del sistema, apagable, y sobre todo como confirmación del cobro. Queda probarla en el teléfono barato.
- **Resuelve el sonido.** Apagado de fábrica para celebrar. Un sonido informativo de cobro es otra decisión, que trata la nota de billeteras.
- **Matiza la mascota.** Puede salir de la entrada hacia la vitrina. Su efecto en adultos es pequeño: es un gesto de marca, no una palanca de uso.
- **Sin evidencia propia.** Los 1,5 s, «sin adjetivos» y «un importe nunca cuenta hacia arriba». Son coherentes con poder cortar la animación y con no demorar lo frecuente.
- **Contradice.** Nada de frente. La racha sí retiene (retención +21 % en cuatro años en la app de idiomas), pero lo hace por miedo a perder y con costos medidos. La app de idiomas celebra cada ejercicio: eso sirve en un juego de tres minutos y se gastaría en cien ventas al día.
