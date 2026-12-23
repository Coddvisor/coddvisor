# Armonía y sofisticación visual en la web: qué se puede medir

> **Correcciones.** Una verificación independiente revisó esta nota. Donde no coincidan, vale [verificacion.md](verificacion.md), parte 1. Lo que más cambia: el d de 1,60 no compara versiones, y el renglón de hoy ronda los 95 caracteres, no 114.

*Consulta del 23-dic-2026. Tipos de evidencia: [ECA] ensayo aleatorio, [ECA-lab] experimento de laboratorio o en línea, [Meta] metaanálisis o revisión, [Obs] observación o medición, [Guía] norma o guía oficial, [Empresa] cifra de la propia empresa, [Proveedor] de quien ofrece la herramienta, [Encuesta], [Opinión]. «(res.)»: solo se leyó el resumen. «(sin verificar)»: la cifra viene de un buscador o de una fuente secundaria. «Medición propia»: se midió para esta nota y dice cómo.*

**Palabras que se usan.**

- **Complejidad visual**: cuánto hay que mirar a la vez (grupos de texto, imágenes, bordes).
- **Prototípico**: que se parece a lo que la gente espera de un sitio de su tipo.
- **d**: tamaño de una diferencia. Cerca de 0,2 es chica, 0,5 mediana, 0,8 o más grande.
- **r**: qué tan juntas van dos medidas, de 0 a 1.
- **px**: el píxel de la web (px CSS), no el punto físico de la pantalla.

**Una corrección antes de empezar.** El encargo dice que la letra es Geist. En la web de Talento no lo es. `paquetes/tokens/generado/variables.css` cambia la familia a Space Grotesk para `data-producto="talento"`, y `aplicaciones/talento/src/letras.css` carga Space Grotesk y Space Mono (decidido el 7-dic-2026, según `estilos.css`). Geist queda para las pantallas del sistema. El cambio mueve las cuentas de lectura de la sección 3: por eso se dan las dos.

## 1. La primera impresión y la belleza de un sitio

### Conclusión

La gente juzga un sitio en menos de un segundo, y lo que más baja ese juicio es la complejidad visual. Lo que más lo sube es que el sitio sea simple y se parezca a lo esperado, las dos cosas juntas. La belleza abre la puerta y mejora un poco el desempeño, pero no tapa un sitio difícil: usarlo mal lo afea.

### Hallazgos con su fuente

**Qué se ve primero**

- El juicio de atractivo a 50 ms se parece al que se da con más tiempo (r de 0,97 a 0,98 entre condiciones). [ECA-lab] (sin verificar; leído dentro de Tuch y otros, 2012) ([Lindgaard y otros, 2006](https://doi.org/10.1080/01449290500330448)).
- **Simple y familiar, las dos.** 59 personas en Basilea, casi todas estudiantes, vieron unas 120 capturas de sitios de empresa en computadora. Con poca complejidad, lo prototípico ganó por d = 1,96; con complejidad media, por 1,79; con complejidad alta, solo por 0,24. Basta que falle una para perder casi todo. [ECA-lab] ([Tuch y otros, 2012](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/38315.pdf)).
- **Pasarse cuesta más que quedarse corto.** 32 222 voluntarios de 179 países puntuaron 430 capturas vistas 500 ms, de 2012 a 2013. El atractivo llega a su pico con complejidad de 4,2 sobre 10. Un sitio muy complejo cae d = 1,4 desde el pico; uno muy simple, d = 0,6. [ECA-lab en línea] ([Reinecke y Gajos, 2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf)).
- **Qué hace complejo a un sitio.** Un modelo con las notas de 122 personas explica 65 % de la complejidad percibida de los sitios. Pesan el área sin texto (β = 0,52), el área de texto (0,41), el número de grupos de texto (0,34) y el de imágenes (0,19). El color casi no pesa (0,08). [ECA-lab en línea] ([Reinecke y otros, 2013](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf)).

**A quién le gusta qué** ([Reinecke y Gajos, 2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf), la misma muestra; el colorido va de 1 a 9)

| Grupo | Colorido que más gusta | Complejidad que más gusta (sobre 10) |
|---|---|---|
| Todos | 6,1 | 4,2 |
| Sin llegar a la secundaria | 6,9 | 4,7 |
| Con doctorado | 5,0 | 4,0 |
| Mujeres / hombres | 6,3 / 5,8 | parecida |
| 31 a 40 años | 5,6 | (no se anotó) |
| Menores de 20 y mayores de 50 | 6,5 | 4,7 en mayores de 50 |
| Chile | 6,9 | 4,6 a 4,8 |

A quienes tienen menos estudios, un sitio descolorido les gusta mucho menos que su pico (d = 1,7). **Perú no aparece** entre los países con resultados. «Sin llegar a la secundaria» traduce «pre-high school», del sistema de Estados Unidos: equivale más o menos a primaria o a los primeros años de la secundaria peruana (inferencia).

**Lo simple también se encuentra más rápido.** 165 personas de 12 a 75 años, en línea: hallar una respuesta tomó 4,2 s en los sitios simples y 7,3 s en los más complejos. Pasó también con quienes *prefieren* lo complejo (5,2 contra 8,9 s). No hubo diferencia en errores. [ECA-lab] ([Baughan y otros, 2020](https://par.nsf.gov/servlets/purl/10156432)).

**Cuánto pesa la belleza en lo demás**

- **En el desempeño, poco.** 31 estudios y 18 794 personas: g = 0,29, con mucha variación sin explicar. Influyen el dispositivo y haber cambiado la tipografía. [Meta] (res.) ([Schlamann, Nestler y Thielsch, 2026](https://zenodo.org/records/18777943)). La revisión anterior, con 25 estudios y 3 025 personas, daba g = 0,12. [Meta] (res.) ([Thielsch y otros, 2019](https://dl.gi.de/items/62d21781-de5f-4159-95f4-5410f80438df/full)).
- **En volver, bastante.** El cuestionario VisAWI (18 frases, escala de 1 a 7) mide cuatro caras de la belleza: simplicidad, diversidad, colorido y oficio (que se note el cuidado). Su puntaje va con la intención de volver con r = 0,51. Con la facilidad percibida va con 0,64 al solo mirar, y baja a 0,31 tras usar el sitio (78 personas). Siete estudios, más de 2 000 personas, Alemania. [Obs] ([Moshagen y Thielsch, 2010](https://www.uni-muenster.de/OWMS/uploads/drafts_thielsch/pdf/moshagen_2010.pdf)).
- **En la confianza, evita perderla.** La desconfianza viene sobre todo de problemas gráficos y de estructura. La confianza la suben otras cosas: señales de seguridad, contenido, honestidad. [Encuesta] (res.) ([Seckler y otros, 2015](https://doi.org/10.1016/j.chb.2014.11.064)).
- **Los defectos restan en cadena.** 272 estudiantes: errores, mal estilo y partes incompletas bajan la calidad percibida, la calidad baja la confianza, y la confianza, la intención de comprar. Cuenta el defecto que se nota. Un análisis aparte sugiere que cada defecto adicional resta menos que el anterior. [ECA-lab] (res.) ([Everard y Galletta, 2005](https://jmis-web.org/articles/326)).

### En contra

- **Los famosos 50 ms están inflados.** 92 personas en Alemania: buena parte de la correlación sale de mostrar dos veces la misma captura. Sin repetir, a 50 ms la versión borrosa se parece a la nítida con apenas r = 0,32. Los autores ven esos 50 ms menos importantes de lo que se dice; a 500 ms el juicio ya se parece al de 10 s. [ECA-lab] ([Thielsch y Hirschfeld, 2012](https://uni-muenster.de/OWMS/uploads/drafts_thielsch/pdf/thielsch_hirschfeld_2012.pdf)). «Tiene 50 milisegundos para gustar» es una lectura exagerada.
- **Casi todo es gusto de cada uno.** El modelo grande explica 47 % de la variación, pero solo 7 % sale de lo que se midió del sitio y del grupo de personas. El resto es la persona y el sitio concretos ([Reinecke y Gajos, 2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf)).
- **Sobre estudios y color, los datos chocan.** En 2013, con 242 personas, quienes tenían secundaria preferían *poco* colorido, casi como los doctores ([Reinecke y otros, 2013](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf)). El estudio de 2014 es mucho mayor y muestra una pendiente clara, pero no da en texto el valor de «secundaria completa». El 6,9 es de quien no llegó a ella.
- **Lo bonito no siempre parece más fácil.** 80 personas en una tienda en línea: la belleza *no* cambió la facilidad percibida. La mala facilidad *sí* bajó la belleza percibida después de usar, por la frustración. [ECA-lab] (res.) ([Tuch, Roth y otros, 2012](https://research.google/pubs/is-beautiful-really-usable-toward-understanding-the-relation-between-usability-aesthetics-and-affect-in-hci/)). Con 331 personas en línea, la estética tampoco cambió el desempeño en búsqueda ni en creatividad. [ECA] (res.) ([Thielsch, Haines y Flacke, 2019](https://doaj.org/article/9938e3a786f84995923f3302fcee9895)).
- **La belleza puede esconder fallas en una prueba.** El efecto perdona fallas chicas, no graves, y la gente elogia el aspecto mientras se traba. [Opinión, sobre un estudio de 252 personas] ([NN/g](https://www.nngroup.com/articles/aesthetic-usability-effect/)).
- **El 46,1 % de Fogg no es un efecto.** Es la parte de *comentarios* de credibilidad que hablaban del aspecto (2 684 personas, 2002). [Obs] (sin verificar) ([Consumer Reports](https://advocacy.consumerreports.org/research/how-do-people-evaluate-a-web-sites-credibility)). No dice que el diseño valga 46 % de la confianza.

### Inferencias

- **Subir el color, no los elementos.** El público de Talento quizá prefiera algo más de color, y todos encuentran más rápido en lo simple. No chocan: el color casi no suma complejidad (0,08) y cada grupo de texto sí (0,34).
- La belleza y la facilidad se cuidan en ese orden solo en la portada. Desde el segundo toque manda la facilidad, que además protege la belleza.
- Innovar en la forma de la lista de avisos sale caro: cobra por el lado de lo familiar. La personalidad va en el color, la ilustración, las palabras y el acabado, no en inventar dónde está el buscador.

### Vacíos

- Ningún estudio con personas del Perú, ni con quien busca trabajo en oficios, ni en un Android de gama baja. Casi todo es mirar capturas de computadora, sin usarlas.
- No se pudo abrir el artículo completo de Seckler, Everard, Lindgaard ni los dos metaanálisis.

## 2. Composición: rejilla, aire, grupos y densidad

### Conclusión

Lo que tiene prueba es agrupar por distancia, tener pocos grupos y limitar el ancho del texto. El aire ayuda hasta cerca de la mitad de la pantalla; pasado eso, estorba. La rejilla de 4 u 8 y las proporciones «áureas» son orden de trabajo, no ciencia.

### Hallazgos con su fuente

- **Agrupar por cercanía** ya está en el informe móvil, tema 5: lo cercano se ve junto, y basta que el espacio dentro del grupo sea claramente menor que entre grupos ([Wagemans y otros, 2012](https://pubmed.ncbi.nlm.nih.gov/22845751/)). Aquí se suma el costo: en el modelo de 2013, cada grupo de texto agrega 0,052 puntos de complejidad y cada imagen 0,056, con lo demás igual ([Reinecke y otros, 2013](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf)). Diez grupos menos bajan medio punto.
- **El aire tiene techo.** Con 25, 50 y 75 % de espacio en blanco, más de 50 % empeoró la usabilidad; por debajo no hubo efecto claro. [ECA-lab] (res.) ([Coursaris y Kripintris, 2012](https://ideas.repec.org/a/igg/jebr00/v8y2012i1p35-53.html)).
- **El aire alrededor del texto gusta y cambia la lectura.** Los márgenes afectaron velocidad y comprensión; el interlineado, solo el gusto. [ECA-lab] (sin verificar) ([Chaparro y otros, 2004](https://portfolio.erau.edu/en/publications/reading-online-text-a-comparison-of-four-white-space-layouts/)).
- **Ancho de lectura.** Una revisión recomienda de 55 a 75 caracteres por línea; en una columna, 55 se comprendió mejor que 25 y que 100. [Meta] ([Nanavati y Bias, 2005](https://journals.uc.edu/index.php/vl/article/view/5765)). La norma pide no pasar de 80 en su nivel más alto, AAA. [Guía] ([WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)). El Gobierno británico fija 75, con el texto en dos tercios de la página y un ancho máximo de 1020 px. [Guía] ([GOV.UK, Layout](https://design-system.service.gov.uk/styles/layout/)).
- **Qué se mira.** 120 personas, más de 130 000 miradas, monitor de 1920 x 1080: 57 % del tiempo se fue en la primera pantalla, y 74 % en las dos primeras. Un bloque muy vacío crea un «falso final»: conviene que el contenido asome cortado. [Obs] ([NN/g, 2018](https://www.nngroup.com/articles/scrolling-and-attention/)).
- **Las pantallas reales del Perú**, noviembre de 2026 [Obs] (StatCounter: visitas, no personas):

| Computadora | Parte | Teléfono | Parte |
|---|---|---|---|
| 1920 x 1080 | 30,2 % | 384 x 832 | 9,2 % |
| 2560 x 1600 | 14,1 % | 414 x 896 | 7,9 % |
| 1280 x 1200 | 11,3 % | 360 x 800 | 7,2 % |
| 1366 x 768 | 10,9 % | 393 x 873 | 5,5 % |
| 1536 x 864 | 9,7 % | 390 x 844 | 3,2 % |

Fuentes: [computadora](https://gs.statcounter.com/screen-resolution-stats/desktop/peru) y [teléfono](https://gs.statcounter.com/screen-resolution-stats/mobile/peru). Las de 2560 x 1600 y 1280 x 1200 son raras en laptops corrientes y pueden incluir tráfico automático (inferencia). Una de cada cinco computadoras tiene 864 px de alto o menos.

- **Simetría.** En páginas realistas, más grupos bajaron el atractivo. [ECA-lab] (res., sin verificar) ([Bauerly y Liu, 2006](https://typeset.io/papers/computational-modeling-and-experimental-investigation-of-4ujd3864j3)). La simetría gustó en figuras geométricas simples, y en el modelo de 2013 no quedó como predictor de complejidad.

**Medición propia: qué hace hoy el código.**

- El párrafo del catálogo (`parrafo` en `paquetes/ui-recetas/recetas.ts`) no tiene ancho máximo. Lo pone la página: 448, 880, 1024 o 1240 px.
- Se midió Space Grotesk con un aviso de ejemplo de unos 300 caracteres en español, con el archivo de `marca/fuentes`. El ancho medio es 0,484 em (un em es el tamaño de la letra).

| Ancho de la caja | Caracteres a 16 px | A 18 px | Lectura |
|---|---|---|---|
| Teléfono de 384, márgenes de 16 (352) | 45 | 40 | Bien para un teléfono |
| Teléfono de 360, dentro de una tarjeta con 24 (280) | 36 | 32 | Corto: quitar la caja o el relleno |
| Columna, 448 | 58 | 51 | Bien |
| Panel, 560 | 72 | 64 | Bien |
| Angosta, 880 | 114 | 101 | Demasiado |
| Común, 1024 | 132 | 118 | Demasiado |

- **Trampa con la unidad `ch`.** `ch` mide el ancho del cero, y el cero de Space Grotesk es ancho: 0,640 em. `max-width: 70ch` no da 70 caracteres, da unos 92. Con esta letra, 70 caracteres son 34 em (544 px a 16; 612 px a 18).

### En contra

- 20 universitarios leyeron noticias más rápido con 95 caracteres por línea que con 35. [ECA-lab] (res.) ([Shaikh, 2005](https://portfolio.erau.edu/en/publications/the-effects-of-line-length-on-reading-performance-of-online-news-/)). El tope de 75 cuida la comprensión y el gusto, no la velocidad.
- En el modelo de 2013 el área sin texto también suma complejidad: llenar el aire con imágenes no simplifica.
- No hay experimento que valide la rejilla de 4 u 8, la escala modular, la regla 60-30-10 ni la proporción áurea en una interfaz (lo dejó dicho la nota hermana, y no se encontró nada nuevo). Son convención útil porque ahorran decisiones. **Quien las presente como ciencia repite un mito.**
- Lo muy vacío también se castiga: los mayores de 50 y las mujeres rechazan más lo muy simple ([Reinecke y Gajos, 2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf)).

### Inferencias

- La razón entre espacios importa más que el valor. Con la escala de hoy: 8 dentro de un dato, 16 entre datos del mismo grupo, 32 o más entre grupos. Cada salto dobla al anterior, y por eso se ve borroso sin perder los grupos.
- Una pantalla de 1366 x 768 deja unos 620 a 650 px de alto útil, y menos la barra de 72 quedan unos 560. Ahí tienen que caber el título, la búsqueda y el primer aviso, con el segundo asomando.
- Densidad: el dueño que revisa postulantes compara y necesita más filas; quien busca trabajo decide y necesita menos cosas por aviso. Dos densidades, la misma escala.

### Vacíos

- Coursaris no se pudo abrir completo: no se sabe con exactitud qué contó como espacio en blanco. El 50 % es una alarma, no una frontera.
- No hay estudios de ancho de línea en teléfonos con lectores de baja escolaridad en español.

## 3. Tipografía web

### Conclusión

El tamaño y el ancho de línea mueven la lectura más que la familia. En la computadora, 16 px de Space Grotesk quedan por debajo del tamaño que pide la lectura fluida: el texto que se lee de corrido sube a 18. Para verse sofisticado bastan pocos tamaños, dos pesos y cero descuidos.

### Hallazgos con su fuente

- **El umbral.** Por debajo de 0,2 grados de altura de la «x» la lectura cae rápido ([Legge y Bigelow, 2011](https://doi.org/10.1167/11.5.8), ya en el informe móvil, tema 5).
- **Cuánto mide nuestra letra.** Medición propia: la «x» de Space Grotesk es 0,486 del tamaño; la de Geist, 0,530; la de Roboto, 0,528 (coincide con las [métricas públicas de Capsize](https://unpkg.com/@capsizecss/metrics@4.5.0/entireMetricsCollection/spaceGrotesk/index.mjs)). Space Grotesk a 16 se ve como Geist a 14,7; a 14, como Geist a 12,8.

Altura aparente de la «x», en grados. Cálculo propio, a 36 cm del teléfono y 60 a 65 cm de la computadora:

| Pantalla | 14 px | 16 px | 18 px | 20 px | Tamaño que llega a 0,2 |
|---|---|---|---|---|---|
| Galaxy A16, Space Grotesk | 0,20 | 0,23 | 0,26 | 0,29 | 14 px |
| Laptop de 15,6", 1366 x 768 | 0,16 | 0,19 | 0,21 | 0,24 | 17 px |
| Laptop de 15,6", 1920 x 1080 al 125 % | 0,15 | 0,17 | 0,19 | 0,21 | 19 px |
| Monitor de 24", 1920 x 1080 | 0,17 | 0,19 | 0,21 | 0,24 | 17 px |
| La misma laptop al 125 %, con Geist | 0,16 | 0,18 | 0,21 | 0,23 | 18 px |

La distancia a la computadora sale de un estudio de 114 trabajadores: 56 a 62 cm. [Obs] (sin verificar) ([estudio en PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10920617)).

- **Más grande ayuda, hasta 24 px.** 104 personas de 14 a 54 años leyeron Wikipedia en un monitor de 17" (1024 x 768): mejoró hasta 18 puntos, que son 24 px. Con interlineado de 0,8 bajó la comprensión, y con 1,8, la comprensión sentida. [ECA-lab] ([Rello, Pielot y Marcos, 2016](https://www.slideshare.net/slideshow/make-it-big-the-effect-of-font-size-and-line-spacing-on-online-readability-62004998/62004998)).
- **Un sistema de referencia usa 19 px** de cuerpo con 25 de alto en teléfono y computadora, y 16 como mínimo de toda la escala. [Guía] ([GOV.UK, Type scale](https://design-system.service.gov.uk/styles/type-scale/)).
- **No hay una letra mejor para todos.** 352 personas, 16 letras, en sus propios aparatos: entre la letra más rápida y la más lenta *de cada persona* hay 35 %, y la preferida no fue la más rápida. En teléfono se leyó a 223 palabras por minuto; en computadora de escritorio, a 267. [ECA-lab en línea] ([Wallace y otros, 2022](https://jeffhuang.com/papers/Readability_TOCHI22.pdf)).
- **El peso.** Los trazos muy finos y los muy gruesos se reconocen peor en cualquier tamaño. Engrosar ayuda en letra chica, no en grande. [ECA-lab] (res.) ([Beier y Oderkerk, 2019](https://adk.elsevierpure.com/en/publications/smaller-visual-angles-show-greater-benefit-of-letter-boldness-tha)).
- **El espaciado apretado.** Separar menos las letras alarga cada mirada; separarlas más la acorta. [ECA-lab] (sin verificar) ([Slattery y Rayner, 2013, citado en este estudio](https://publikationen.ub.uni-frankfurt.de/files/54469/fpsyg-11-00444.pdf)).
- **Cuántos tamaños.** No más de tres por diseño (chico, mediano y grande), y no más de dos elementos en el mayor. [Opinión] ([NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)).

**Medición propia: qué hace hoy el código.** Las recetas nombran 16 px 34 veces y 14 px 32 veces: casi la mitad del texto va en 14, muchas veces en gris (`text-muted-foreground`). Los títulos usan un espaciado de -0,035 em. La ficha de medidas dice que ese valor es «con Geist» y que con otra letra «se mide de nuevo»; Talento no lo cambia. Las cifras de Space Grotesk tienen anchos distintos (el 1 mide 0,417 em y el 4, 0,624), pero el archivo trae cifras del mismo ancho (0,620): `tabular-nums` funciona.

### En contra

- Los 24 px salen de un monitor viejo, con universitarios en su mayoría (92 de 104). En una lista, 24 px alargan la página y suman recorrido.
- El umbral de 0,2 grados es de velocidad máxima, y varía entre personas. Con 16 px se puede leer; se lee más lento.
- El informe móvil recoge una revisión con personas de 57 a 79 años: 14 para buscar un dato y 17 para leer. Más grande no siempre es mejor.
- Space Grotesk y Geist no tienen estudio de legibilidad publicado que se haya encontrado. Elegir entre ellas es marca, no ciencia.
- Una letra variable ahorra archivos: un solo archivo cubre de 300 a 700. No se encontró prueba de que se lea mejor.

### Inferencias

- **El salto de letra al cargar también resta oficio.** Las dos letras se cargan con `font-display: swap`: primero se ve la del aparato y luego cambia. Roboto es más angosta (0,445 contra 0,489 em, según Capsize), y el texto se vuelve a acomodar. Un respaldo con `size-adjust: 110%` iguala el ancho. Falta probarlo.
- El gris suave en 14 px suma dos rebajas: menos tamaño y menos contraste. Para una nota se usa una, no las dos.
- Mientras Talento use Space Grotesk, su piso debería ser 14 y no 13: a 13 se ve como Geist a 11,9.

### Vacíos

- Nada probado en pantallas baratas de noche o con brillo bajo, ni en laptops viejas de baja densidad con lectores peruanos.

## 4. Color

### Conclusión

La armonía que se midió es de tonos vecinos, parejos y con buena diferencia de claridad, no de opuestos. El color sube el gusto si va en superficies grandes y suaves, con pocos tonos. La paleta de Coddvisor ya cumple lo primero; lo que falta decidir es cuánto color va en la «vitrina».

### Hallazgos con su fuente

- **Qué es armónico.** 48 personas en California y 992 pares de 32 colores: se ven armónicos los pares de tono parecido, fríos y poco saturados. Gustan los mismos, con más diferencia de claridad. Los opuestos no son ni preferidos ni armónicos. El color del *fondo* pesa más en el gusto (15 %) que el de la figura (6,7 %). [ECA-lab] ([Schloss y Palmer, 2011](https://palmerlab.berkeley.edu/pdf/Schloss&Palmer(2011).pdf)).
- **Demasiado saturado resta.** 50 sitios de 10 rubros: la saturación alta baja el atractivo y la confianza, según el rubro. [ECA-lab] (res.) ([Skulmowski y otros, 2016](https://ouci.dntb.gov.ua/works/4MyaJGb4)).
- **El color que agrada va con la confianza.** Con participantes de Canadá, Alemania y Japón, el agrado del color predijo confianza y satisfacción, con diferencias entre culturas. [ECA-lab] (res.) ([Cyr, Head y Larios, 2010](https://experts.mcmaster.ca/scholarly-works/58866)).
- **Muchos tonos restan categoría.** Más de 400 000 imágenes de marcas y un experimento: a más tonos y más distintos entre sí, menos categoría percibida, siempre. [Obs y ECA-lab] (res.) ([Adam y Wen, 2026](https://ideas.repec.org/p/hal/journl/hal-05704517.html)).
- **Detalles que casi no se ven, cuentan.** Un buscador oscureció apenas el azul y el verde de los títulos y aclaró un poco el negro de los textos. Más búsquedas terminaron bien y en menos tiempo, y el resultado se repitió con 32 millones de personas. [Empresa, ECA] ([Kohavi y Thomke, 2017](https://web-docs.stern.nyu.edu/executive/The%20Surprising%20Power%20of%20Online%20Experiments.pdf)).
- **Un fondo gris azulado puede frenar la lectura.** 341 hispanohablantes de España leyeron textos cortos en computadora. Con fondo gris azulado (#DBE1F1), quienes no tienen dislexia tardaron 53 % más que con durazno (#EDD1B0): 18,8 contra 12,3 s. Los fondos cálidos ganaron en los dos grupos. [ECA-lab en línea] ([Rello y Bigham, 2017](https://www.changedyslexia.org/publications/pdfs/2017-ASSETS-Good%20Background%20Colors.pdf)).

**Medición propia: la paleta de hoy** (tono y viveza en OKLCH, una escala pareja para el ojo; contraste con la fórmula de WCAG)

| Color | Tono | Viveza | Dato |
|---|---|---|---|
| Tinta cobalto #0b1841 | 267 | 0,080 | 16,3 a 1 sobre el fondo. Negro sobre blanco da 21 |
| Azul #1554e0 | 263 | 0,222 | 5,9 a 1 sobre el fondo |
| Celeste #2cb7f5 | 234 | 0,143 | vecino del azul |
| Hielo #e3f5fe | 229 | 0,023 | claro: 0,960 |
| Fondo #f7f9fc | 258 | 0,005 | claridad 0,981: casi blanco |
| Borde #d9dfec | 266 | 0,019 | claridad 0,903 |
| Gris azulado del estudio #DBE1F1 | 269 | 0,023 | claridad 0,910 |
| Ámbar #ff8f1f | 58 | 0,173 | casi opuesto al azul. 2,2 a 1 sobre el fondo |

- La familia es armónica por construcción: tinta, grises, azul y celeste caen entre 229 y 268 grados. El ámbar está a unos 205 grados del azul: es el acento que rompe, y por eso debe ser poco.
- El **borde** de hoy es casi idéntico al peor fondo del estudio de lectura. El **fondo** de página no: es mucho más claro.
- Cuánto color hay de verdad: en las seis capturas claras de la maqueta de Talento (`prototipos/talento/capturas/`), los neutros ocupan de 72 a 78 % de los píxeles, los fríos con color de 21 a 23 %, y los cálidos de 1 a 6 %. El ámbar llega a 5,4 % en la más cálida. Se contó como neutro lo que tiene viveza menor de 0,05. Es una maqueta, no la web en vivo.

### En contra

- El estudio de fondos tiene límites serios: textos muy cortos, no comparó con blanco ni con casi blanco, y el efecto es demasiado grande para creerlo sin repetición. Un estudio de 2020 con 20 adultos jóvenes no halló efecto del color de fondo en la velocidad. [ECA-lab] (sin verificar) ([Vision Research, 2020](https://colorimaginglab.ugr.es/pages/pdfs/visionresearch_2020/!)). **No alcanza para pintar la web de crema.**
- Los pares de Schloss y Palmer son cuadros de color, no páginas, y el gusto varió mucho entre personas (de r = -0,03 a 0,70).
- «60-30-10» no tiene fuente experimental. Tampoco la tienen «6 de 10» ni «9 de 10 partes neutras»: son dos convenciones de la casa que chocan entre sí.
- En el estudio de 2013 el colorido pesó poco en el gusto; la complejidad pesó más.

### Inferencias

- **Los dos estudios de color se concilian así: más superficie de color, no más tonos.** Al público de menos estudios le puede faltar color; a cualquiera le sobran tonos. La salida es la familia fría suave (hielo, celeste claro, cobalto) en bloques grandes, y un solo cálido.
- El choque C19 de la brújula (6 de 10 neutras contra 9 de 10) se resuelve midiendo. La maqueta de Talento está en 7,5 de 10, entre las dos. Propuesta: *vitrina* (portada, entrada, vacíos, éxito) de 65 a 75 % neutro; *mostrador* (formularios, tablas, bandeja) de 85 a 90 %.
- El claro sigue de fábrica por las razones del informe móvil, tema 5. En oscuro se conservan las mismas proporciones, con la viveza más baja en superficies grandes.

### Vacíos

- No se halló un estudio que mida la proporción neutro-acento en una interfaz.
- Falta probar en el Perú: fondo de hoy contra un crema muy claro (claridad de 0,97 o más), leyendo un aviso real de 150 palabras, con 40 personas o más.

## 5. Qué se ve cuidado, qué se ve barato y cómo se mide

### Conclusión

Lo que más separa un sitio cuidado de uno descuidado es el **oficio**: que nada parezca parchado. No es el lujo. Los anuncios molestos echan a la gente, y los defectos visibles bajan la confianza. La armonía se revisa con cinco mediciones baratas, y ninguna reemplaza ver a una persona usarla.

### Hallazgos con su fuente

- **El oficio gana.** 375 personas compararon versiones cuidadas y descuidadas del mismo sitio. La diferencia mayor estuvo en oficio (d = 1,60), luego colorido (1,12), simplicidad (0,94) y diversidad (0,49). Cambiar *solo* los colores movió solo el colorido (0,57). [ECA-lab] ([Moshagen y Thielsch, 2010](https://www.uni-muenster.de/OWMS/uploads/drafts_thielsch/pdf/moshagen_2010.pdf)).
- **Qué mira la gente para creer.** Orden, etiquetas claras, colores e imágenes que van con el rubro, aire, fotos buenas, cero faltas y cero enlaces rotos. Y datos completos desde el comienzo. [Opinión, sobre sus pruebas con usuarios] ([NN/g](https://nngroup.com/articles/trustworthy-design/)).
- **El aire se lee como prestigio** porque se aprendió así de la publicidad. [ECA-lab] (res.) ([Pracejus, Olsen y O'Guinn, 2006](https://eurekalert.org/news-releases/802605)).
- **Lo intermedio se ve menos fino.** En las imágenes de marcas, los bordes hacen una U: muy limpio o muy trabajado sube la categoría, y lo de en medio la baja. El efecto pasa por dos ideas: «está curado» y «es exclusivo». [Obs y ECA-lab] (res.) ([Adam y Wen, 2026](https://ideas.repec.org/p/hal/journl/hal-05704517.html)).
- **Los anuncios molestos cuestan.** 1 223 personas clasificaban correos por paga. Sin anuncios vieron 25 % más páginas que con anuncios molestos; con anuncios discretos, 19 % más. Entre discretos y ninguno no hubo diferencia clara. [ECA] ([Goldstein y otros, 2014](https://sigecom.hosting.acm.org/exchanges/volume_13/2/GOLDSTEIN.pdf)).
- **Qué formato molesta más.** Más de 2 500 personas y 104 formatos. En el celular: ventanas emergentes, pantallas previas, más de 30 % de la página en anuncios, destellos, video que suena solo y barras fijas grandes. [Encuesta] ([Coalition for Better Ads](https://www.iab.com/news/coalition-better-ads-releases-initial-better-ads-standards-desktop-mobile-web-north-america-europe)).
- **Lo plano sin señales confunde.** 71 personas en 9 sitios: con botones y enlaces poco marcados tardaron 22 % más. No pasó en páginas con poca información, forma conocida y buen contraste. [ECA-lab] ([NN/g, 2017](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/)).

**Cómo se mide**

| Medición | Qué dice | Con qué respaldo |
|---|---|---|
| VisAWI corto (4 frases, de 1 a 7) | Si el sitio se ve bien. Corte: 4,5 | Un sitio típico saca 3,99. [Proveedor, los autores] ([VisAWI](https://aupsy.uni-wuppertal.de/en/instrumente/visawi/)). **No hay versión en español validada** |
| Prueba borrosa | Si los grupos y la acción se ven sin leer | Lo que se ve borroso es lo que llega primero. Los autores filtraron con un desenfoque gaussiano de 6,1 px en capturas de 1024 x 768 ([Thielsch y Hirschfeld, 2012](https://uni-muenster.de/OWMS/uploads/drafts_thielsch/pdf/thielsch_hirschfeld_2012.pdf)). Se hace con un programa: entrecerrar los ojos cambia con cada persona |
| Prueba de 5 segundos | Qué recuerdan y qué sintieron | Validación solo parcial: sirve para la impresión, no para la facilidad. [ECA-lab] (res.) ([Gronier, 2016](https://uxpajournal.org/?p=3503)) |
| Desorden de la imagen | Si hay más que mirar que antes | Tres medidas del MIT van con lo que se tarda en encontrar algo. [ECA-lab] (res.) ([Rosenholtz y otros, 2007](https://dspace.mit.edu/handle/1721.1/37593)). Aalto junta 17 medidas en un servicio abierto ([AIM, 2018](https://interfacemetrics.aalto.fi)) |
| Conteo a mano | Grupos, tonos, tamaños, pesos | Grupos e imágenes son los que mejor explican la complejidad percibida entre lo que se cuenta a mano (sección 1) |

### En contra

- La prueba de 5 segundos se vende como prueba de facilidad y no lo es.
- Las métricas automáticas explican como mucho la mitad del gusto: hasta 51 % en 140 capturas. [ECA-lab] (sin verificar) ([Miniukovich y De Angeli](https://iris.unitn.it/handle/11572/116796)). Sirven para comparar una pantalla con su versión anterior, no para poner nota.
- El estudio de los anuncios es de tarea pagada, no de buscar trabajo.
- El aire como prestigio viene de la publicidad impresa.

### Inferencias

- **Sofisticado, para Talento, es cuidado, no exclusivo.** La fineza de lujo trabaja en parte por «no es para cualquiera», y eso ahuyenta a quien busca un puesto de cocina. Se copia el orden y se deja fuera la distancia: nada de letra finísima, gris pálido ni portada vacía.
- Como el primer defecto parece costar más que el quinto, «casi sin errores» no alcanza. El oficio se trata como una prueba que pasa o no pasa.
- La categoría cae en lo intermedio. Se elige: la lista de avisos, muy limpia; la ilustración de la vitrina, muy trabajada. Lo tibio (íconos de más, tarjetas dentro de tarjetas, sombras y bordes a la vez) es lo que se ve barato.

**Señales concretas para revisar**

| Se ve cuidado | Se ve barato o cargado |
|---|---|
| Un solo juego de íconos, un trazo | Íconos de tres familias |
| Bordes alineados a la misma columna | Saltos de 2 a 6 px entre bloques |
| Datos con el mismo formato («S/ 1 200 al mes») | «S/.1200», «1,200 soles» y «A tratar» en la misma lista |
| Fotos con la misma proporción | Logos estirados o borrosos |
| Una acción que resalta | Tres botones llenos que compiten |
| Nada se mueve al terminar de cargar | El texto salta cuando llega la letra o la foto |
| Vacíos y errores diseñados | Una pantalla blanca o un código de error |
| Cero anuncios, cero ventanas que tapan | Banderas, contadores y avisos que parpadean |

### Vacíos

- No se halló un estudio que mida qué se percibe como «cuidado» o «barato» en una bolsa de trabajo.
- Esta línea **no** midió ninguna bolsa. La comparación queda para quien lleve esa parte.

## Reglas que salen de aquí

| # | Regla | Medida exacta | Por qué, con su fuente | Firmeza |
|---|---|---|---|---|
| 1 | Pocos grupos a la vista | Primera pantalla: 5 grupos o menos en el celular, 9 o menos en la computadora. Un aviso en la lista: 4 datos (puesto, sueldo, distrito, cuándo) y una señal | La complejidad es lo que más baja el gusto (d = 1,4), y la búsqueda pasa de 4,2 a 7,3 s ([2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf), [2020](https://par.nsf.gov/servlets/purl/10156432)) | Alta en «menos»; baja en los números, que son propuesta |
| 2 | La forma conocida no se inventa | Buscador arriba, filtros junto a la lista, aviso con el puesto como título. 0 novedades de estructura en la lista; la novedad va en color, dibujo y palabras | Lo familiar gana por d = 1,8 a 2,0 cuando además es simple ([Tuch, 2012](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/38315.pdf)) | Alta |
| 3 | El texto tiene techo de ancho | 34 em como máximo (544 px a 16, 612 a 18): 70 caracteres. Nunca en `ch`. Lo pone el componente de párrafo, no la página | Revisión: 55 a 75; norma AAA: 80. Hoy llega a 114 y 132 (medición propia) | Alta en el rango; media en la cifra |
| 4 | El texto de lectura crece en la computadora | 16 px en el celular y 18 px desde 980 px (el tamaño ya existe en los tokens), con alto de 1,5 a 1,6. Vale para la descripción del aviso, la ayuda y los mensajes | A 60 cm, Space Grotesk a 16 da 0,17 a 0,19 grados, bajo el umbral de 0,2 (cálculo propio). Leer mejoró hasta 24 px ([Rello, 2016](https://www.slideshare.net/slideshow/make-it-big-the-effect-of-font-size-and-line-spacing-on-online-readability-62004998/62004998)) | Media |
| 5 | Piso de letra en Talento | 14 px, y solo para un dato de un renglón. Nada en 13. Una frase completa nunca va en 14 y gris a la vez | Space Grotesk a 14 se ve como Geist a 12,8 (medición propia) | Media |
| 6 | Pocos tamaños y dos pesos | 4 tamaños por pantalla como máximo; pesos 400 y 500; 2 elementos como máximo en el tamaño mayor | Tres tamaños, dos grandes ([NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)). Lo muy fino y lo muy grueso se reconoce peor ([Beier, 2019](https://adk.elsevierpure.com/en/publications/smaller-visual-angles-show-greater-benefit-of-letter-boldness-tha)) | Media; baja en el 4 |
| 7 | La distancia agrupa | 8 dentro de un dato, 16 entre datos del grupo, 32 o más entre grupos: cada nivel, el doble o más que el anterior | Cercanía ([Wagemans, 2012](https://pubmed.ncbi.nlm.nih.gov/22845751/)) | Alta en la razón; baja en los valores |
| 8 | Aire con techo | En la primera pantalla, de 25 a 50 % sin contenido. Más de 50 %, se revisa. Siempre asoma algo cortado abajo | Más de 50 % empeoró el uso ([Coursaris, 2012](https://ideas.repec.org/a/igg/jebr00/v8y2012i1p35-53.html)). Falso final ([NN/g, 2018](https://www.nngroup.com/articles/scrolling-and-attention/)) | Media |
| 9 | La primera pantalla cabe en una laptop corriente | A 1366 x 650 se ven el título, la búsqueda y un aviso entero, y asoma el segundo. En el celular, lo mismo a 360 x 640 | 57 % de la mirada se queda ahí. Una de cada cinco computadoras tiene 864 px de alto o menos ([StatCounter](https://gs.statcounter.com/screen-resolution-stats/desktop/peru)) | Media |
| 10 | Más color, no más tonos | Vitrina: 65 a 75 % neutro, 20 a 30 % de azules y celestes suaves, 3 a 6 % de cálido. Mostrador: 85 a 90 % neutro. 3 familias de tono como máximo, sin contar los estados | Gusta más color a quien tiene menos estudios (6,9 de 9); muchos tonos restan categoría ([2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf), [2026](https://ideas.repec.org/p/hal/journl/hal-05704517.html)) | Media en la dirección; baja en los porcentajes |
| 11 | Un solo cálido, y poco | Ámbar solo en el botón principal, el dibujo y el éxito: 6 % de la pantalla o menos | Es casi opuesto al azul (205 grados), y los opuestos no se ven armónicos ([Schloss, 2011](https://palmerlab.berkeley.edu/pdf/Schloss&Palmer(2011).pdf)) | Media |
| 12 | Superficie de lectura muy clara | Claridad de 0,95 o más y viveza de 0,025 o menos en OKLCH. El tono del borde (#d9dfec) nunca va detrás de un párrafo | El gris azulado fue el más lento ([Rello y Bigham, 2017](https://www.changedyslexia.org/publications/pdfs/2017-ASSETS-Good%20Background%20Colors.pdf)) | Baja: un estudio, con otro en contra |
| 13 | Oficio: pasa o no pasa | 0 faltas, 0 enlaces rotos, 0 fotos estiradas, 0 bloques corridos 1 px o más de su columna, 1 juego de íconos, 1 formato de sueldo | Es la cara que más separa lo cuidado de lo descuidado (d = 1,60). Los defectos bajan la confianza ([2010](https://www.uni-muenster.de/OWMS/uploads/drafts_thielsch/pdf/moshagen_2010.pdf), [2005](https://jmis-web.org/articles/326)) | Alta |
| 14 | Nada tapa ni interrumpe | 0 anuncios de terceros, 0 ventanas que salen solas, 0 barras fijas de más de 20 % del alto | 25 % más páginas vistas sin anuncios molestos ([Goldstein, 2014](https://sigecom.hosting.acm.org/exchanges/volume_13/2/GOLDSTEIN.pdf)) | Alta; el 20 % es propuesta |
| 15 | La armonía se revisa con números | Por pantalla nueva: borrosa a 6 px por cada 1024 de ancho (8 px a 1366, y 3 a 5 px en el celular), y tres personas de cinco señalan la acción. VisAWI corto: 4,5 o más, con 30 personas | Lo borroso llega primero ([2012](https://uni-muenster.de/OWMS/uploads/drafts_thielsch/pdf/thielsch_hirschfeld_2012.pdf)). Corte de los autores ([VisAWI](https://aupsy.uni-wuppertal.de/en/instrumente/visawi/)) | Media; la traducción al español no está validada |

**Lo que se propone probar antes de volverlo regla:** la letra de lectura a 18 px desde 980 px (regla 4), el fondo cálido muy claro (regla 12) y la proporción de color de la vitrina (regla 10). Las tres caben en una sola prueba con 40 personas del público de Talento.

## Qué confirma, matiza o contradice de las reglas EX

- **EX-10 (una acción principal, un solo ámbar): confirma.** Suma una razón: el ámbar es casi opuesto al azul, y como acento único se ve; repetido, desarma la armonía.
- **EX-17 (medidas con nombre, primero peso y luego tamaño, pocos tamaños): confirma y le pone número.** 4 tamaños por pantalla y 2 en el mayor. **Le falta el ancho de lectura**: no se halló ninguna regla que lo fije, y hoy un párrafo puede llegar a 114 o 132 caracteres.
- **EX-17 (escalón de tono y borde fino, sin sombra en reposo): confirma, con cuidado.** Cada borde suma, y lo intermedio se ve menos fino. Escalón de tono o borde: en la vitrina basta uno.
- **EX-18 (contraste AA, claro de fábrica): confirma.** La tinta da 16,3 a 1 y el texto suave 5,4 a 1. Tinta azulada en vez de negro baja la dureza y sigue muy por encima del piso.
- **Skill de diseño, cuerpo de 16 y etiquetas de 13: contradice en Talento.** Esas medidas se aprobaron con Geist. Con Space Grotesk, 13 se ve como 11,9 y 16 queda corto en la computadora.
- **Skill de diseño, espaciado de títulos de -0,035 em: pendiente.** Está medido con Geist y Talento lo aplica a Space Grotesk sin medirlo. Se propone partir de -0,02 em y mirarlo a 30 y 48 px.
- **Skill de diseño, «9 de 10 partes neutras»: contradice en la vitrina.** La maqueta de Talento tiene de 7,2 a 7,8. Para el mostrador se mantiene. La guía de marca (6 de 10) queda algo más cargada que lo medido. Es el choque C19 de la brújula.
- **Skill de diseño, «una cifra nunca más grande que el título»: sin evidencia a favor ni en contra.** En un aviso, el puesto y el sueldo pueden compartir el tamaño mayor: son los dos elementos que admite la regla 6.
- **EX-20 (velocidad): matiza.** El salto de la letra al cargar es una falla de oficio, no solo de velocidad.
- **EX-14 (la pantalla vacía enseña): confirma.** Un vacío diseñado es una señal de cuidado, y es el lugar natural del color y el dibujo.

## Cómo supera a las bolsas grandes

Esta línea no midió ninguna bolsa. Lo que sigue es la vara: se toma la misma captura (portada, lista y aviso, a 360 y a 1366 px) de cada sitio y se cuenta lo mismo.

| Qué se cuenta | Meta de Talento | Por qué ahí se gana |
|---|---|---|
| Grupos de texto e imágenes en la primera pantalla | La mitad o menos que una bolsa grande | Es lo que más pesa en la complejidad percibida |
| Parte de la pantalla con anuncios, ventanas o avisos ajenos | 0 % | La casa ya decidió no poner anuncios. Un sitio que vive de ellos difícilmente lo iguala (inferencia) |
| Datos de cada aviso con el mismo formato y en el mismo lugar | 100 % | El sueldo obligatorio lo permite. Donde el sueldo es opcional, la lista sale dispareja (inferencia) |
| Botones llenos que compiten | 1 | La acción se ve hasta con la captura borrosa |
| Caracteres por línea en la descripción | 36 a 45 en el celular, hasta 70 en la computadora | Es el rango de la revisión en la computadora. En el celular lo limita la pantalla |
| Defectos visibles por página | 0 | Cuanto más del aviso se escriba en campos y menos en una caja libre, menos se puede desordenar (inferencia) |
| Tiempo en hallar el sueldo y el distrito de un aviso | Menos de 5 s, con 10 personas | En sitios simples, hallar una respuesta tomó 4,2 s |
| VisAWI corto, las mismas 30 personas viendo los dos sitios | 4,5 o más, y 0,5 por encima | La diferencia mínima que importa ronda 0,46 (sin verificar) ([discusión](https://arxiv.org/pdf/2305.08945)) |

La ventaja de fondo no es un estilo. Es que las promesas de Talento (sueldo a la vista, negocio con RUC, respuesta a todos, sin anuncios) **quitan** cosas de la pantalla o las vuelven parejas. Lo que otros tienen que decorar, aquí se ve ordenado solo. Y el diseño no reemplaza esas promesas: el aspecto evita la desconfianza, la confianza la dan los hechos.

## Las diez cifras de más peso, para verificar

| # | Cifra | Fuente | Población |
|---|---|---|---|
| 1 | Complejidad alta: d = 1,4 bajo el pico. Muy simple: 0,6. Pico en 4,2 de 10 | [Reinecke y Gajos, 2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf), leído completo | 32 222 voluntarios, 179 países, en inglés, 2012 y 2013 |
| 2 | Colorido preferido: 6,9 de 9 sin llegar a la secundaria, 5,0 con doctorado | La misma | La misma. Perú no aparece |
| 3 | Lo familiar gana por d = 1,96 en lo simple y por 0,24 en lo complejo | [Tuch y otros, 2012](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/38315.pdf), leído completo | 59 personas, Basilea, sitios de empresa en computadora |
| 4 | Hallar una respuesta: 4,2 contra 7,3 s | [Baughan y otros, 2020](https://par.nsf.gov/servlets/purl/10156432), leído | 165 personas de 12 a 75 años, en línea |
| 5 | Oficio: d = 1,60 entre lo cuidado y lo descuidado | [Moshagen y Thielsch, 2010](https://www.uni-muenster.de/OWMS/uploads/drafts_thielsch/pdf/moshagen_2010.pdf), leído completo | 375 personas, Alemania |
| 6 | La belleza mejora el desempeño: g = 0,29 | [Schlamann y otros, 2026](https://zenodo.org/records/18777943), resumen | 31 estudios, 18 794 personas |
| 7 | Grupos de texto (β = 0,34) contra color (0,08) en la complejidad percibida | [Reinecke y otros, 2013](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf), leído en parte | 122 voluntarios de 16 a 70 años, de un conjunto de 450 sitios |
| 8 | Más de 50 % de espacio en blanco empeora el uso | [Coursaris y Kripintris, 2012](https://ideas.repec.org/a/igg/jebr00/v8y2012i1p35-53.html), resumen | Muestra no vista |
| 9 | Space Grotesk: «x» de 0,486, ancho medio de 0,484 em y cero de 0,640 em. 16 px en 880 px dan 114 caracteres | Medición propia con el archivo de `marca/fuentes` y un texto de unos 300 caracteres | Se repite con cualquier lector de fuentes |
| 10 | Sin anuncios molestos, 25 % más páginas vistas | [Goldstein y otros, 2014](https://sigecom.hosting.acm.org/exchanges/volume_13/2/GOLDSTEIN.pdf), leído | 1 223 trabajadores en línea, en computadora |
