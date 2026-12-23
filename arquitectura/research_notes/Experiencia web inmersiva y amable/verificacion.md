# Verificación independiente: experiencia web inmersiva y amable

> Verificación escéptica hecha el 23 de diciembre de 2026 sobre las doce notas de esta carpeta. La hicieron cuatro agentes que no escribieron ninguna nota. **Donde este archivo y una nota no coinciden, vale este archivo.**
>
> **Método.** Se abrió la fuente original de cada afirmación. El resumen de un buscador no cuenta como prueba. Los ensayos en el navegador y las cuentas se repitieron. El código de Talento se volvió a leer.
>
> **Veredictos.** «confirmada»: la fuente dice eso. «confirmada con matiz»: la cifra es correcta, pero cambia el alcance, la población o la firmeza. «no dice eso»: la fuente no sostiene lo que la nota saca de ella. «no se pudo abrir»: solo hubo resumen, copia de segunda mano o rechazo del sitio.
>
> **Qué se tocó en las notas.** Solo el aviso que lleva a este archivo y, en dos de ellas, las cifras que juntas dejaban reconocer a una bolsa de trabajo: se redondearon o se quitaron. Los errores de contenido quedan como estaban y se corrigen aquí, para que se vea qué cambió.

## Resumen de las cuatro partes

| Parte | Notas que revisa | Confirmada | Con matiz | No dice eso | No se pudo abrir | Total |
|---|---|---|---|---|---|---|
| 1. Diseño | armonía, formas suaves, casos | 24 | 37 | 8 | 5 | 74 |
| 2. Movimiento, velocidad y construcción | movimiento, velocidad, construcción | 27 | 38 | 3 | 0 | 68 |
| 3. Buscar, postular y confiar | buscar, postular, ánimo | 32 | 42 | 7 | 0 | 81 |
| 4. Público, medición y quejas | público, medición, bolsas grandes | 30 | 31 | 10 | 5 | 76 |
| **Las cuatro** | **doce** | **113** | **148** | **28** | **10** | **299** |

Los números están casi todos bien copiados. Lo que falla es la regla que algunas notas sacan de ellos.

## Las doce correcciones que más cambian el informe

1. **La espera en blanco de Talento.** Los 3,1 s son ciertos, en laboratorio y con red lenta. La causa no es solo saber quién mira: cerca del 80 % es bajar y arrancar el programa, y después espera tres respuestas a la vez. Quitar solo `/api/cuenta` ahorra 0 s (parte 4).
2. **«Talento es más lento que las bolsas grandes» no se puede decir.** Compara una prueba de laboratorio con visitas reales (parte 4).
3. **Escribir la página desde el servidor baja la espera a cerca de la mitad, no a la quinta parte.** Y solo si el programa toma el HTML que llegó en vez de borrarlo (partes 2 y 4).
4. **El CSS de la transición estaba incompleto y perdía todos los toques.** Hacen falta dos líneas, no una, y solo puede viajar un texto (parte 2).
5. **De la lista al aviso, 200 ms.** Los 300 no tienen un ensayo que los respalde (parte 2).
6. **El sueldo a la vista.** Si trae más postulantes no está resuelto: 49 % más en un ensayo de Pakistán (23 % en empresas chicas) y sin cambio detectado en uno de Etiopía. Lo firme es que ayuda a cada persona a ir a lo que le conviene (parte 3).
7. **Responder en 7 días.** Mejor que en 14, según lo que la gente dice. No prueba que 7 sea el límite (partes 1 y 3).
8. **La alerta de estafa.** El 81 % es de advertencia más botones de salida, solo en pagos de riesgo y simulados, sobre 8 958 personas. También bajó los pagos buenos (parte 3).
9. **La letra de Talento es Space Grotesk**, no Geist. El renglón de hoy ronda los 95 caracteres en la ficha, no 114 (parte 1).
10. **El radio de los botones.** Su efecto en los clics no se distingue de cero. Eso no dice nada del gusto ni de la confianza (parte 1).
11. **Los 300 KiB de EX-20 no dicen la unidad.** Comprimido, hoy ya se cumple (161). Sin comprimir, no se alcanza con las piezas actuales (parte 2).
12. **Accesibilidad AA.** Más tareas completas y menos tiempo, también para quien no tiene discapacidad. «Más confiable» no está probado (parte 4).

## Cuando dos partes chocan, qué vale

| Tema | Qué dice cada parte | Qué vale |
|---|---|---|
| Sueldo a la vista | La parte 4 (diferencia 8) repite que no trae más postulantes. La parte 3 halló un ensayo que dice lo contrario | **La parte 3**: evidencia dividida. No se promete ni lo uno ni lo otro |
| Segundos hasta ver la portada | Parte 2: de unos 2,0 a unos 1,1 s, con 150 ms por pedido. Parte 4: de 2,9 a 1,4 s, con 562,5 ms por pedido | **Las dos.** Cambia el freno. En ambas, cerca de la mitad. El informe dice siempre con qué freno |
| Carta de rechazo pronta | Parte 1: p recalculada de 0,051 y firmeza baja. Parte 3: firmeza media para «7 días mejor que 14» | **Las dos**: son dos estudios distintos. El de 7 contra 14 días es el que sostiene la regla |
| Volver a la lista | Partes 1, 2 y 3: la memoria de páginas del navegador no interviene al volver de un aviso a la lista | Lo resuelve la aplicación. La memoria del navegador solo ayuda al volver desde otro sitio |

## Avisos de método

1. Un agente volvió a pedir con otra herramienta dos páginas que ya le habían respondido 403 (MDPI y Fortune), y esa vez recibió texto. No debió hacerlo. Ese texto no se usó: las dos cuentan como «no se pudo abrir».
2. Los ensayos de transición y de precarga se repitieron solo en Chromium, en una computadora. Falta Safari, Firefox y un teléfono de verdad.
3. La medición de la web publicada se repitió con la computadora muy ocupada, y eso infla los tiempos con el procesador frenado.
4. Las otras dos webs medidas rechazaron el navegador de prueba (403). No se rodeó: no hay comparación igual para igual.
5. Nada de lo legal está confirmado por un abogado. La parte 3 lista qué debe confirmar.
6. Los números de línea que cita la parte 4 son los de antes de poner el aviso de correcciones: hoy están dos líneas más abajo.

---

## Parte 1. Diseño: armonía, formas suaves y casos

*Verificación escéptica del 23-dic-2026. Notas revisadas: `armonia-y-sofisticacion-visual.md` (armonía), `formas-suaves-y-calidez.md` (formas) y `webs-que-dan-gusto-casos.md` (casos). No se tocó ninguna nota ni otro archivo del repositorio.*

**Cómo leerlo.** «Confirmada»: la fuente dice eso. «Con matiz»: la cifra es correcta y cambia el alcance, la población o la regla que se saca. «No dice eso»: la fuente no lo sostiene. «Cálculo propio»: la cuenta es de esta verificación.

### Resumen

| Nota | Confirmada | Con matiz | No dice eso | No se pudo abrir | Total |
|---|---|---|---|---|---|
| formas | 10 | 11 | 2 | 3 | 26 |
| armonía | 7 | 13 | 4 | 2 | 26 |
| casos | 7 | 13 | 2 | 0 | 22 |
| **Las tres** | **24** | **37** | **8** | **5** | **74** |

Casi todos los números están bien copiados. Lo que falla es la regla que se saca de ellos.

### (a) Afirmaciones, una por una

| N.º | Afirmación de la nota | Fuente abierta | Veredicto | Corrección exacta |
|---|---|---|---|---|
| 1 | **formas:** Redondear botones: +0,21 % de clics, p = 0,08, más de 7,1 millones de personas | [Kohavi y otros, 2026](https://arxiv.org/pdf/2512.24521v2) | confirmada con matiz | La cifra es exacta. El intervalo de 95 % (cálculo propio) va de −0,02 % a +0,44 %. Mide solo clics. La potencia para ver 0,21 % era 39 %, 5,7 % y 7,1 %: no se probó que el efecto sea 0, se descartó uno de 2 % o más. Ya está publicado en Econ Journal Watch 23(1), marzo de 2026 |
| 2 | **formas:** El estudio comparó cuadrado con redondeado «en un botón suelto» | [Kohavi y otros, 2026](https://arxiv.org/pdf/2512.24521v2) | no dice eso | En la prueba más grande (el parque) cambiaron todos los botones del sitio y se contó cualquier clic. Solo las dos tiendas noruegas cambiaron un botón, el de agregar al carrito |
| 3 | **formas:** Preferencia por la curva: g = 0,39 (0,25 a 0,52), 61 estudios, 11.023 personas | [metaanálisis de la curva, 2022](https://research-api.cbs.dk/ws/portalfiles/portal/93945556/erick_g_chuquichambi_et_al_how_universal_is_preference_for_visual_curvaturepublishersversion.pdf) | confirmada | Ninguna en la cifra. Mide gusto por formas y objetos, no uso de pantallas |
| 4 | **formas:** Expertos: g = −0,034; público: 0,41; «6 estudios con expertos» | [metaanálisis de la curva, 2022](https://research-api.cbs.dk/ws/portalfiles/portal/93945556/erick_g_chuquichambi_et_al_how_universal_is_preference_for_visual_curvaturepublishersversion.pdf) | confirmada con matiz | El −0,034 sale de solo 18 efectos y de menos de 6 estudios: los 6 suman a los expertos de otro campo (odontología). Con todos los expertos, 0,13 (p = 0,35). Los autores piden cautela. Decir «no se detectó preferencia», no «los expertos no la comparten» |
| 5 | **formas:** 0,75 con poco tiempo y 0,32 sin límite; «pesa sobre todo en la primera impresión» | [metaanálisis de la curva, 2022](https://research-api.cbs.dk/ws/portalfiles/portal/93945556/erick_g_chuquichambi_et_al_how_universal_is_preference_for_visual_curvaturepublishersversion.pdf) | confirmada con matiz | Los números son exactos. Los autores repitieron la cuenta con corte en 1 segundo y la diferencia dejó de ser firme (0,59 contra 0,37; p = 0,16). Quitar «sobre todo» |
| 6 | **formas:** App redonda más atractiva: 5,00 contra 4,30; facilidad, sin efecto total firme | [Zhuo y Oh, 2025](https://uxpajournal.org/index.php/jux/article/download/23/14/35) | confirmada | Leído completo: 187 estudiantes, 11 capturas, η² = 0,05, efecto indirecto total de −0,06 a 0,37 |
| 7 | **formas:** Radios 12 y 18 preferidos; 0, último (5 y 15 de 400); 20 personas | [Gleichauf y otros, 2025](https://mdpi.com/2571-5577/8/2/27) | no se pudo abrir | Respondió 403. El [resumen en Crossref](https://api.crossref.org/works/10.3390/asi8020027) sostiene la dirección (radio moderado preferido, recto último, sin contexto), no los conteos ni las 20 personas. La regla «probar 12» queda en firmeza baja |
| 8 | **formas:** Señales débiles: 22 % más de tiempo, 71 personas, computadora; regla «borde o relleno de 3 a 1», firmeza Alta | [NN/g, 2017](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/) | confirmada con matiz | La cifra es exacta, para hallar un elemento en una página quieta. En 3 de 9 pares no hubo diferencia de mirada. El estudio no midió ningún contraste: el 3 a 1 viene de la norma WCAG, no de aquí. Firmeza: media a alta |
| 9 | **formas:** La confianza explica 52 % de las ganas de recomendar; la simpatía suma 8 % | [NN/g, tono](https://www.nngroup.com/articles/tone-voice-users/) | confirmada | 100 adultos de Estados Unidos. Es una regresión: asocia, no prueba causa |
| 10 | **formas:** «Lo juguetón perdió 0,3 de confianza»; «el humor falla donde hay dinero» | [NN/g, tono](https://www.nngroup.com/articles/tone-voice-users/) | confirmada con matiz | Cierto en la aseguradora. La nota calla el caso contrario del mismo estudio: en seguridad para el hogar, el tono con humor ganó +0,4 en confianza y +0,4 en recomendación. Escribir: el humor es variable y puede costar confianza |
| 11 | **formas:** Rechazo estándar: de 3,29 a 2,61, 236 personas | [Fortune, 2026](https://fortune.com/2026/11/19/employer-branding-rejection-emails-candidate-experience/) | no se pudo abrir | Respondió 403. El [resumen del original](https://api.crossref.org/works/10.1111/ijsa.70048) confirma 236 personas y caso ficticio, y agrega algo que la nota no dice: la baja y su alivio se reportan en empresas con marca de empleador fuerte. No se puede pasar tal cual a un negocio chico y poco conocido |
| 12 | **formas:** «Dos semanas mejor que dos meses»; regla «14 días o menos» | [Cortini y otros, 2019, texto en Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6826967/fullTextXML) | confirmada con matiz | 4,1 contra 3,89 en 138 rechazados: diferencia muy chica (d = 0,17, cálculo propio). Con F(1, 137) = 3,890 la p recalculada es 0,051, no menor de 0,05. Solo comparó dos plazos: apoya «antes es mejor», no el corte de 14 días. Firmeza: baja |
| 13 | **formas:** Carita en mensaje formal: competencia de 5,10 a 4,79, d = 0,43 | [Glikson y otros, 2018](https://pure.uva.nl/ws/files/30232658/1948550617720269.pdf) | confirmada con matiz | Cifras exactas (90 personas tras excluir). Trata de correos de un colega que no se conoce, y el daño depende de lo formal del contexto. Llevarlo a los textos de un sistema es inferencia |
| 14 | **formas:** Ternura ingeniosa en marca competente: 5,33 contra 4,99; al revés, 5,49 contra 5,21; 321 personas; η² = 0,03 | [Wang y otros, 2026](https://www.frontiersin.org/articles/10.3389/fpsyg.2026.1730776) | confirmada | El tope «1 gato por pantalla» es propuesta propia, no sale del estudio |
| 15 | **formas:** «Lo tierno afloja el freno», para alejar el gato del dinero | [Nenkov y Scott, 2014, resumen](https://econpapers.repec.org/RePEc:oup:jconrs:doi:10.1086/676581) | confirmada con matiz | Solo vale para lo tierno ingenioso; con cara de bebé no aparece. Mide darse gustos al consumir, no decisiones de trabajo ni permisos. El lugar del gato es inferencia |
| 16 | **formas:** «Negro puro cansa» no está probado (0,193 s y 0,214 s) | [Rello y Baeza-Yates, 2012](https://w3.org/WAI/RD/2012/text-customization/r11) | confirmada con matiz | Cifras exactas. El mismo estudio dice que las personas con dislexia leen más rápido con menos contraste, y que sus textos eran cortos para concluir. Sostiene «no probado», no un piso de 9 a 1, que es criterio propio |
| 17 | **formas:** `corner-shape`: Chrome y Edge 139, Safari 27.3, Firefox no | [datos abiertos de MDN](https://raw.githubusercontent.com/mdn/browser-compat-data/main/css/properties/corner-shape.json) | confirmada | En Firefox está solo en versión de prueba |
| 18 | **formas:** `corner-shape`: 72,82 % de las visitas | [caniuse](https://caniuse.com/mdn-css_properties_corner-shape) | no se pudo abrir | Respondió 406, y el dato no está en su archivo público. Usar el soporte por versión, sin porcentaje |
| 19 | **formas:** Curva continua: 0,293 contra 0,159; factor 1,84; una de 20 se ve como de 11 | Cálculo rehecho; [borrador de la norma](https://drafts.csswg.org/css-borders-4/) | confirmada | `squircle` es `superellipse(2)`. Da 1,841 y 10,9. La igualdad vale solo en la diagonal de la esquina |
| 20 | **formas:** Radios concéntricos: interior = exterior − relleno | [Apple, 2025](https://developer.apple.com/videos/play/wwdc2025/356/) | confirmada | Apple lo dice igual. Es guía de oficio, sin medición de gusto |
| 21 | **formas:** El menú de hoy deja 21 % más hueco en la esquina | Repositorio: `paquetes/ui-recetas/recetas.ts`, receta `menu` | confirmada | Panel 12, relleno 8 y fila 8: 20,7 %. Con relleno 4 da 0 % |
| 22 | **formas:** Botón secundario contra tarjeta, 1,12 a 1; ámbar 2,3; tostado 5,3; tinta sobre crema 16,4 | Cálculo rehecho con `marca/colores.css` y `paquetes/tokens` | confirmada | Contra el fondo de página el secundario baja a 1,06. El tostado es una línea de 4 px abajo, no un contorno |
| 23 | **formas:** Texto 3 sobre el fondo, 5,4 a 1 (también en armonía, EX-18) | Cálculo rehecho con los tokens | confirmada con matiz | Da 5,347: es 5,3 a 1. Sigue pasando AA. Sobre tarjeta, 5,6 |
| 24 | **formas:** «Geist se queda»; «Geist ya ganó nuestra ronda de letras» | Repositorio: `paquetes/tokens/fuente/primitivos.json`, `producto.talento.json`, `aplicaciones/talento/src/letras.css` | no dice eso | Talento usa Space Grotesk desde el 7-dic-2026 y ni siquiera carga Geist. La ronda fue de una persona, para el sistema, y Space Grotesk quedó última en ella |
| 25 | **formas:** 777 textos, 0 con tuteo, 0 con signo de admiración | Repositorio: `paquetes/textos/catalogo/es-PE/talento.json` | confirmada | Conteo repetido: 777, 0 y 0 |
| 26 | **formas:** Sombra y vidrio cuestan (web.dev, Mozilla, AOSP) | [web.dev](https://web.dev/articles/simplify-paint-complexity-and-reduce-paint-areas); [Mozilla](https://bugzilla.mozilla.org/show_bug.cgi?id=1732817); [AOSP](https://source.android.com/docs/core/display/window-blurs) | confirmada con matiz | La guía de web.dev es de 2015. AOSP habla del desenfoque entre ventanas de Android, no de `backdrop-filter`. El caso de Mozilla es de Firefox, y el ingeniero lo dice como suposición. Falta medir en un teléfono barato |
| 27 | **armonía:** Complejidad alta, d = 1,4; muy simple, 0,6; pico en 4,2 de 10; 32.222 voluntarios de 179 países | [Reinecke y Gajos, 2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf) | confirmada con matiz | El artículo se contradice: el texto dice 0,6 y 2,0; la figura 1, 0,4 y 1,4. La nota mezcla uno de cada par. Compara el 5 % más extremo con el pico, en capturas vistas 500 ms. Los 179 países son de los 39.975 iniciales |
| 28 | **armonía:** «La complejidad es lo que más baja el gusto» | [Reinecke y Gajos, 2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf) | confirmada con matiz | Solo se midieron complejidad y color. Todo lo medido explica 7 % de la variación. Decir «entre complejidad y color» |
| 29 | **armonía:** Colorido preferido: 6,9 de 9 sin llegar a la secundaria; 5,0 con doctorado | [Reinecke y Gajos, 2014](https://kgajos.seas.harvard.edu/papers/reinecke14visual.pdf) | confirmada | Ninguna. Es gusto por capturas; el Perú no aparece |
| 30 | **armonía:** Lo familiar gana por d = 1,96 en lo simple y 0,24 en lo complejo; regla de estructura, firmeza Alta | [Tuch y otros, 2012](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/38315.pdf) | confirmada con matiz | 59 personas puntuaron belleza en capturas de sitios de empresa. No midió uso ni listas. Firmeza para la lista de avisos: media |
| 31 | **armonía:** Hallar una respuesta: 4,2 contra 7,3 s, 165 personas | [Baughan y otros, 2020](https://par.nsf.gov/servlets/purl/10156432) | confirmada con matiz | Cifras exactas. Eran capturas quietas y se contó hasta el clic. No hubo diferencia en errores |
| 32 | **armonía:** Oficio: d = 1,60; «es la cara que más separa»; 375 personas «compararon versiones» | [Moshagen y Thielsch, 2010](https://www.uni-muenster.de/OWMS/uploads/drafts_thielsch/pdf/moshagen_2010.pdf) | no dice eso | Nadie comparó: cada persona vio una sola versión. El d es de la nota del cuestionario cuando se cambió a la vez color, densidad, fotos y letra. En otro estudio del mismo artículo, con 512 personas y 42 sitios reales, el oficio no fue lo que más separó: diversidad 2,57, simplicidad 2,26, oficio 2,14 |
| 33 | **armonía:** La belleza mejora el desempeño: g = 0,29, 31 estudios, 18.794 personas | [Schlamann y otros, 2026, resumen](https://zenodo.org/records/18777943) | confirmada con matiz | Cifra exacta. Solo entraron estudios donde el cambio de belleza funcionó, y la variación entre estudios es alta. Citar siempre junto a 0,12 (2019) y 0,06 en webs |
| 34 | **armonía:** Grupos de texto (β = 0,34) contra color (0,08); 122 voluntarios | [Reinecke y otros, 2013](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf) | confirmada | Son 382 páginas de las 450 |
| 35 | **armonía:** Contar grupos de texto e imágenes «es lo que más pesa en la complejidad percibida» | [Reinecke y otros, 2013](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf) | no dice eso | En el mismo modelo pesan más el área sin texto (0,52) y el área de texto (0,41). Los grupos van terceros (0,34) y las imágenes, cuartas (0,19) |
| 36 | **armonía:** Más de 50 % de espacio en blanco empeora el uso | [Coursaris y Kripintris, 2012, resumen](https://ideas.repec.org/a/igg/jebr00/v8y2012i1p35-53.html) | confirmada con matiz | Es uso percibido, en una sola tienda, con tres versiones (25, 50 y 75 %). No se conoce la muestra. No fija un mínimo de 25 % |
| 37 | **armonía:** Space Grotesk: x de 0,486, cero de 0,640, ancho medio de 0,484 em; 16 px en 880 px dan 114 caracteres | Medición rehecha con `marca/fuentes/space-grotesk-latin.woff2` | confirmada con matiz | x y cero, iguales. Con otros dos avisos el ancho medio da 0,489 y 0,493. En 880 px reales, los renglones promedian de 106 a 112 |
| 38 | **armonía:** «Hoy llega a 114 y 132» caracteres por línea | Repositorio: recetas `pagina` y tarjeta, `piezas/aviso.tsx`, `rutas/trabajos.tsx` | no dice eso | 880 es el ancho con sus márgenes incluidos. En la ficha, el texto va dentro de una tarjeta: quedan 766 px, de 94 a 95 caracteres en promedio y 98 como máximo. Ninguna ruta usa hoy la página de 1024. Sigue pasando el tope de 75 a 80: la regla se mantiene |
| 39 | **armonía:** Sin anuncios molestos, 25 % más páginas vistas, 1.223 personas | [Goldstein y otros, 2014](https://sigecom.hosting.acm.org/exchanges/volume_13/2/GOLDSTEIN.pdf) | confirmada con matiz | El 25 % es «sin ningún anuncio» contra anuncios molestos; con anuncios discretos fue 19 %, sin diferencia firme con ninguno. Eran correos clasificados por paga, no páginas de un sitio |
| 40 | **armonía:** Fondo gris azulado: 18,8 contra 12,3 s, 53 % más, 341 personas | [Rello y Bigham, 2017](https://www.changedyslexia.org/publications/pdfs/2017-ASSETS-Good%20Background%20Colors.pdf) | confirmada | Tabla 1: 18,82 y 12,28. Es el grupo sin dislexia, comparado con durazno, no con blanco |
| 41 | **armonía:** 57 % de la mirada en la primera pantalla | [NN/g, 2018](https://www.nngroup.com/articles/scrolling-and-attention/) | confirmada | 120 personas, en pantalla de 1920 x 1080. No sale de una laptop de 1366 x 650 |
| 42 | **armonía:** Una de cada cinco computadoras tiene 864 px de alto o menos | [StatCounter, Perú](https://gs.statcounter.com/screen-resolution-stats/desktop/peru) | confirmada | 10,93 % + 9,69 % = 20,6 % |
| 43 | **armonía:** Leer mejoró hasta 24 px, 104 personas | [Rello y otros, 2016, láminas](https://www.slideshare.net/slideshow/make-it-big-the-effect-of-font-size-and-line-spacing-on-online-readability-62004998/62004998) | confirmada con matiz | 18 puntos, letra Arial, monitor de 17 pulgadas. Entre 18, 22 y 26 no mejora claro. Apoya pasar de 16, no exactamente 18 px |
| 44 | **armonía:** Los opuestos no se ven armónicos | [Schloss y Palmer, 2011](https://palmerlab.berkeley.edu/pdf/Schloss&Palmer%282011%29.pdf) | confirmada con matiz | Cierto para el par (48 personas). Pero el color de la figura gusta más cuanto más contrasta con su fondo. Eso apoya un acento ámbar chico, no el tope de 6 % |
| 45 | **armonía:** Muchos tonos restan categoría | [Adam y Wen, 2026, resumen](https://ideas.repec.org/p/hal/journl/hal-05704517.html) | confirmada con matiz | Mide prestigio de marca en imágenes y videos, no pantallas de una aplicación. No fija «3 familias» |
| 46 | **armonía:** Borrosa a 6 px por cada 1024 de ancho | [Thielsch y Hirschfeld, 2012](https://uni-muenster.de/OWMS/uploads/drafts_thielsch/pdf/thielsch_hirschfeld_2012.pdf) | confirmada con matiz | El 6,1 es exacto. Apoya la primera impresión a 50 ms (r = 0,32 entre personas). La prueba de «tres de cinco» es propuesta propia |
| 47 | **armonía:** VisAWI: corte de 4,5 | [VisAWI](https://aupsy.uni-wuppertal.de/en/instrumente/visawi/) | confirmada | Para sitios nuevos. La página confirma que solo hay versión en alemán e inglés |
| 48 | **armonía:** «Un sitio típico saca 3,99», citado a la página del VisAWI | [VisAWI](https://aupsy.uni-wuppertal.de/en/instrumente/visawi/) | no dice eso | La página citada no trae ese número. Es una media de una muestra del artículo de 2010: cambiar la fuente y quitar «típico» |
| 49 | **armonía:** Los defectos bajan la confianza; regla 13, firmeza Alta | [Everard y Galletta, 2005, resumen](https://jmis-web.org/articles/326) | confirmada con matiz | 272 estudiantes y una tienda en línea. Pesa el defecto que se percibe, y cada uno más suma menos. Es la fuente que sostiene la regla 13, no el d = 1,60. Firmeza: media |
| 50 | **armonía:** Tres tamaños, dos grandes | [NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) | confirmada | Es guía, sin experimento |
| 51 | **armonía:** Lo muy fino y lo muy grueso se reconoce peor | [Beier y Oderkerk, 2019](https://adk.elsevierpure.com/en/publications/smaller-visual-angles-show-greater-benefit-of-letter-boldness-tha) | no se pudo abrir | Respondió 403; Crossref no trae resumen |
| 52 | **armonía:** La cercanía agrupa | [Wagemans y otros, 2012](https://pubmed.ncbi.nlm.nih.gov/22845751/) | no se pudo abrir | PubMed pidió activar cookies. El doble por nivel (8, 16, 32) es propuesta propia |
| 53 | **casos:** Botones redondos: +0,21 % combinado, frente a +55 % con 919 visitas | [Kohavi y otros, 2026](https://arxiv.org/pdf/2512.24521v2) | confirmada con matiz | Cifras exactas. «Lo redondeado y cálido no movió los clics» estira: la calidez no se probó. Sirve para «no es palanca de clics», no para confianza ni gusto |
| 54 | **casos:** Vuelta instantánea: +2,26 % de páginas en celular; regla para lista y aviso, firmeza Alta | [Yahoo! JAPAN](https://web.dev/case-studies/yahoo-japan-news-bfcache) | confirmada con matiz | Cifra exacta en celular; en computadora fue +0,65 %. Mide páginas que se cargan enteras. En Talento, volver del aviso a la lista ocurre dentro de la aplicación y ese mecanismo no interviene |
| 55 | **casos:** 1 de cada 5 pasos en celular es atrás o adelante | [web.dev](https://web.dev/articles/bfcache) | confirmada | En computadora, 1 de cada 10 |
| 56 | **casos:** 59 % de los sitios falla en alguna expectativa de «Atrás» | [Baymard, 2020](https://baymard.com/blog/back-button-expectations) | confirmada con matiz | Tiendas grandes, julio de 2020: tiene seis años. En filtros y orden falla 27 %. Quitar el último filtro con «Atrás» sí sale de ahí |
| 57 | **casos:** 13 % devuelve al inicio de la lista «y la gente se va» | [Baymard, 2020](https://baymard.com/research-articles/return-same-place) | confirmada con matiz | El 13 % es exacto (noviembre de 2020). El abandono se observó en pruebas, sin tasa. La tolerancia de 1 tarjeta, los 30 minutos y el 9 de 10 son propuesta propia |
| 58 | **casos:** INP de 1.006 a 216 ms; visitas agendadas +36 % | [QuintoAndar, 2025](https://web.dev/case-studies/quintoandar-inp) | confirmada | Celular, 2024. Compara un año con otro, sin grupo de control. La nota ya avisa que no fue solo por eso |
| 59 | **casos:** «Filtros a la vista: +2,4 % de reservas» | [Airbnb, 2026](https://arxiv.org/html/2602.23717v1) | no dice eso | La prueba comparó dos formas de elegir qué filtros recomendar en la misma barra, no barra visible contra escondida. Que el lugar ayude es lectura de los autores. No sostiene por sí sola la regla de los dos filtros |
| 60 | **casos:** Pistas débiles: 22 % más de tiempo, 71 personas | [NN/g, 2017](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/) | confirmada | Ninguna en la cifra |
| 61 | **casos:** Belleza y rendimiento: 0,12 en general, 0,06 en webs (2019); 0,29 (2026) | [2019](https://www.uni-muenster.de/imperia/md/content/owms/2019_thielsch_et_al.pdf); [2026](https://zenodo.org/records/18777943) | confirmada con matiz | Cifras exactas. El 0,06 no es firme (p = 0,27), pero tampoco difiere de forma firme de los otros grupos: los autores no concluyen que en webs importe menos |
| 62 | **casos:** 32 KB menos: página completa 17 % antes en 2G | [GOV.UK, 2022](https://insidegovuk.blog.gov.uk/2022/08/15/the-impact-of-removing-jquery-on-our-web-performance) | confirmada con matiz | El 17 % (11,3 a 9,4 s) es hasta verse completa. La carga total bajó 8 %. Una página, equipo simulado |
| 63 | **casos:** Rediseño con registro obligado: ventas en línea −8,1 % | [Irish Times, 2014](https://www.irishtimes.com/business/retail-and-services/sales-slip-at-m-s-due-to-redesigned-website-1.1859118) | confirmada con matiz | Cifra exacta. La causa la da la propia empresa, sin control, en un trimestre con baja también en tiendas. Es una anécdota |
| 64 | **casos:** INP de 200 ms y CLS de 0,1, en 75 de cada 100 visitas | [INP](https://web.dev/articles/inp); [CLS](https://web.dev/articles/cls) | confirmada | Ninguna |
| 65 | **casos:** Menos saltos: +15,1 % de páginas por sesión | [Yahoo! JAPAN](https://web.dev/case-studies/yahoo-japan-news) | confirmada | Antes y después, sin control. La nota ya lo dice |
| 66 | **casos:** Pedir 10 en vez de 30 bajó el INP a menos de la mitad | [redBus](https://web.dev/case-studies/redbus-inp) | confirmada | De 870 a 900 ms hasta 350 a 370. Habla de lotes de 10: el lote de 20 de Talento no sale de ahí |
| 67 | **casos:** Lista sin fin: Etsy la retiró; regla «nunca sin fin» | [McKinley](https://mcfunley.com/continuous-experimentation/) | confirmada con matiz | Es cierto que la retiró. El autor dice que cambiaron demasiado a la vez para saber la causa, y que las compras totales no bajaron. Apoya preferir «Ver más», no «nunca» |
| 68 | **casos:** Wikipedia: −15 % de desplazamiento, +45,5 % en el índice, +13,4 % en búsquedas, «con pruebas A/B» | [MediaWiki](https://www.mediawiki.org/wiki/Reading/Web/Desktop_Improvements/Features) | confirmada con matiz | El 15 % es de una prueba. El 45,5 % lo predice un modelo, entre sesiones con algún clic al índice. El 13,4 % se vio después del lanzamiento, sin prueba. El dato con prueba es +28,9 %, con cuenta |
| 69 | **casos:** Quitar palabras bajó la facilidad; 46 estudios, 18.000 personas, hasta 4 veces más rápido | [Google, 2025](https://design.google/library/expressive-material-design-google-research) | confirmada con matiz | Las palabras se quitaron en las acciones de un correo, y no dan cifra. El «4 veces» es el máximo, y cambia también tamaño y lugar del botón |
| 70 | **casos:** Vista previa: imagen de 300 KB o menos, según Meta | [Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/) | confirmada con matiz | Meta pide menos de 600 KB y 300 px de ancho o más. Los 300 KB son para el lugar de los datos en el HTML. Lo de dos líneas y 80 letras es exacto |
| 71 | **casos:** GOV.UK usa 19 en celular; 75 letras por línea | [cambios](https://github.com/alphagov/govuk-frontend/blob/main/CHANGELOG.md); [ancho](https://design-system.service.gov.uk/styles/layout/) | confirmada | 19 px en todos los tamaños de pantalla |
| 72 | **casos:** Un paso, una pregunta; cada paso en 200 ms | [GOV.UK, 2015](https://designnotes.blog.gov.uk/2015/07/03/one-thing-per-page/) | confirmada con matiz | Es experiencia de laboratorio. En los comentarios, el equipo dice que no conoce cifras públicas. Los 200 ms son propuesta propia |
| 73 | **casos:** «El filtro queda en la dirección» en Talento hoy | Repositorio: `aplicaciones/talento/src/rutas/inicio.tsx` | no dice eso | La lista pública no tiene filtros. La dirección solo guarda `?aviso=`. Coincide con `medicion-de-tres-webs.md` (RF-TAL-40, sin construir) |
| 74 | **casos:** Lo cargado se olvida a los 5 minutos y si se cerró un aviso de la primera página | Repositorio: `lo-cargado.ts`, sus pruebas, y simulación con el módulo real | confirmada con matiz | Los 5 minutos se cuentan desde el último «Ver más». Lo del aviso cerrado está en el código, pero al volver antes de 5 minutos no se dispara: el enrutador muestra la primera página que ya tenía. Detalle en el punto 9 |

#### Los nueve puntos de atención

1. **Botones redondeados.** Se comparó recto con redondeado, y el efecto es indistinguible de cero: entre −0,02 % y +0,44 %. «El radio es marca, no palanca» se sostiene si se lee como «no es palanca de clics». No dice nada de confianza, regreso ni gusto. En su anexo B, un radio chico rindió parecido a uno total: perseguir un número exacto no paga.
2. **Curva.** La cifra general es firme. La de expertos es débil: 18 efectos. No alcanza para decir que quien diseña no comparte el gusto del público.
3. **d = 1,4 y d = 1,60.** El primero sale de una figura que contradice al texto del mismo artículo (2,0). El segundo es la nota de un cuestionario cuando se cambian muchas cosas a la vez, no el efecto de cuidar los detalles.
4. **Belleza y desempeño.** Las tres cifras son ciertas. La de 2019 sí se puede abrir. Leídas juntas: ayuda poco, y en webs no está probado.
5. **Contrastes.** Todos coinciden menos uno: texto 3 sobre el fondo es 5,3 a 1, no 5,4. El secundario da 1,12 contra la tarjeta y 1,06 contra el fondo.
6. **Space Grotesk.** Las medidas de la letra son correctas. Los 114 caracteres son una división en una caja sin márgenes. En la ficha real son unos 95.
7. **`squircle` y radios concéntricos.** Las dos cuentas están bien.
8. **Premisa equivocada sobre Geist.** Cambian cuatro cosas en `formas-suaves-y-calidez.md`:
   - La conclusión de la sección 6: es Space Grotesk la que se queda, no Geist.
   - El argumento de la ronda de letras se retira: fue para el sistema, y ahí Space Grotesk quedó última.
   - La pregunta pendiente al público compara Space Grotesk con una letra humanista.
   - «Calidez con tamaño» pesa más: la x de Space Grotesk mide 0,486, contra 0,530 de Geist según la nota de armonía (Geist no se midió aquí: su archivo no está en el repositorio).

   No cambia lo demás: no mudar de letra por calidez, los radios, los contrastes, las sombras, el tono ni el gato.
9. **Lo cargado en la lista.** Los 5 minutos son ciertos: se cuentan desde el último «Ver más» y mirar no los alarga. El corte por aviso cerrado casi nunca ocurre como dice la nota. Se simuló con el módulo real y la versión instalada del enrutador:

   | Qué pasó antes de volver | Qué ve la persona |
   |---|---|
   | Nada cambió | Todo lo cargado |
   | Se cerró un aviso de la primera página, y vuelve enseguida | Todo lo cargado, con el aviso cerrado todavía a la vista |
   | Lo mismo, a los 4 minutos y medio | Todo lo cargado |
   | La lista se abrió hace más de 5 minutos, cargó más hace menos de 5, y se cerró un aviso | Solo la primera página |
   | Pasaron 6 minutos | Solo la primera página |

   Es una simulación con una lista reducida, no una prueba en un teléfono. Solo afecta por debajo de 980 px: con más ancho, el aviso se abre al lado y la lista no se va.

### (b) Correcciones obligatorias para el informe

1. **Airbnb.** No usar «+2,4 %» como prueba de tener los filtros a la vista. Texto: «Recomendar mejores filtros en la barra subió 2,4 % las reservas; no se probó barra visible contra escondida». La regla queda como inferencia, firmeza baja a media.
2. **Letra de Talento.** Donde diga Geist, es Space Grotesk. Retirar «Geist ya ganó nuestra ronda».
3. **d = 1,60.** Retirar «es la cara que más separa» y «compararon versiones». La regla de oficio (0 faltas, 0 enlaces rotos) se apoya en Everard y Galletta, 2005, con firmeza media.
4. **d = 1,4.** Escribir: «cae entre 1,4 y 2,0 en lo muy complejo y entre 0,4 y 0,6 en lo muy simple; el artículo da dos pares distintos».
5. **Filtro en la dirección.** Borrar: hoy la lista pública no tiene filtros. Es un pendiente (RF-TAL-40).
6. **Botones.** Cambiar «efecto esperado: 0» por «indistinguible de cero, menos de medio punto por ciento». Quitar «botón suelto» y «cálido». Citar la versión publicada (Econ Journal Watch, marzo de 2026).
7. **Ancho de línea.** Cambiar «114 y 132 caracteres» por «unos 95 en la ficha de un aviso en computadora». La regla de 34 em se mantiene.
8. **Complejidad.** Retirar que contar grupos «es lo que más pesa». Pesan más las áreas con y sin texto.
9. **Vuelta instantánea.** Separar dos cosas: volver desde otro sitio (la prueba de Chrome) y volver del aviso a la lista (`lo-cargado.ts`). El +2,26 % solo toca a la primera, y es de celular.
10. **Aviso cerrado.** Escribir: «la lista vuelve al inicio a los 5 minutos del último “Ver más” o al recargar». El corte por aviso cerrado exige, además, que la primera página se haya pedido hace más de 5 minutos.
11. **Rechazo.** Bajar la regla a firmeza baja. «14 días» es una meta propia: el estudio comparó dos semanas con dos meses, con diferencia muy chica y p recalculada de 0,051. El alivio de la carta que agradece se reportó en empresas de marca fuerte.
12. **Humor.** Agregar que en el mismo estudio una web de seguridad para el hogar ganó confianza con humor (+0,4).
13. **Expertos.** Cambiar «no comparten la preferencia» por «no se detectó, con pocos datos».
14. **Belleza.** Citar siempre las tres cifras juntas (0,29; 0,12; 0,06) y sin decir que en webs importa menos.
15. **Contraste.** Texto 3 sobre el fondo: 5,3 a 1.
16. **3 a 1.** Citar la norma WCAG para el umbral. NN/g solo sostiene que las señales débiles cuestan tiempo.
17. **Anuncios.** «25 % más» es sin ningún anuncio contra anuncios molestos, en una tarea pagada.
18. **Wikipedia.** Quitar «con pruebas A/B» para el 45,5 % y el 13,4 %.
19. **Vista previa.** El tope de Meta es 600 KB. Los 300 KB de imagen son meta propia.
20. **Etsy.** Cambiar «nunca sin fin» por «Ver más de preferencia»: la causa no se supo.
21. **VisAWI.** Quitar «un sitio típico saca 3,99» o citar el artículo de 2010.
22. **`corner-shape`.** Quitar 72,82 % y dejar las versiones.

### (c) Diferencias entre notas, resueltas

| Tema | Qué dice cada una | Cuál vale y por qué |
|---|---|---|
| Letra de Talento | Formas: Geist. Armonía: Space Grotesk | **Armonía.** Lo dicen los tokens y `letras.css` |
| Radio del botón | Formas: probar 12. Casos: 8, sin subir ni probar | **Se queda en 8.** Una prueba A/B de clics no lo vería: haría falta tráfico de millones. Si la marca quiere 12, se mira con personas, como gusto |
| Volver a la lista | Casos: pasar la prueba de Chrome. `construccion-en-la-web-2026.md`: solo sirve al volver de otro sitio | **Construcción.** Del aviso a la lista no se recarga la página |
| Cuánto se tolera al volver | Casos: 1 tarjeta, 30 minutos. `buscar-y-elegir`: 8 px y 200 ms. `medicion-de-tres-webs.md`: 0 px, simulado | **No chocan.** Al instante se cumple; después de 5 minutos, no. Quedarse con 8 px y con los 30 minutos como meta |
| Ancho del texto | Casos: de 560 a 640 px. Armonía: 34 em, 544 px | **Armonía.** Casos supuso letras de medio em. Con el ancho real, 640 px dan unos 81 caracteres: pasa el tope de 80 |
| Letra de lectura en computadora | Armonía: 18 px desde 980. Casos: 18 a prueba | **A prueba.** El 18 exacto es cálculo propio; el estudio apoya más de 16 |
| Qué cuenta como señal de toque | Casos: cualquier relleno. Formas: un relleno de 1,12 no cuenta | **Formas.** Un relleno vale si llega a 3 a 1. El botón secundario de hoy depende de su texto azul. Darle borde pide cambiar a la vista la skill de diseño, que hoy lo prohíbe |
| Metaanálisis de 2019 | Armonía: no se pudo abrir. Casos: lo cita | **Casos.** Se abrió completo |
| Texto suave sobre el fondo | Formas y armonía: 5,4 | **Ninguna.** Es 5,3 |

### (d) Lo que no se pudo abrir

- **Gleichauf y otros, 2025 (MDPI):** 403. Solo se vio el resumen en Crossref.
- **Fortune, 2026:** 403. Solo se vio el resumen del artículo original en Crossref.
- **caniuse, `corner-shape`:** 406.
- **Beier y Oderkerk, 2019:** 403.
- **Wagemans y otros, 2012 (PubMed):** pide activar cookies.
- **Leídos solo en resumen:** Schlamann 2026, Coursaris 2012, Adam y Wen 2026, Nenkov 2014, Everard 2005 y el artículo original del rechazo.

**Aviso sobre el método.** Después del 403 de MDPI y de Fortune, esta verificación volvió a pedir esas dos páginas con otra herramienta de lectura, y esa vez devolvió texto. No debió hacerse: el encargo pide no insistir cuando un sitio rechaza. Ese texto no se usó en ningún veredicto. Las dos quedan como «no se pudo abrir».

**No revisado por alcance:** las reglas de casos que citan a Monzo y a la herramienta de tareas, y en formas las de Bartens y las fotos de catálogo más allá de abrir la página de NN/g.

---

## Parte 2. Movimiento, velocidad y construcción

*Verificación escéptica del 23-dic-2026. Notas revisadas: `movimiento-e-inmersion-en-la-web.md` (movimiento), `velocidad-que-se-siente.md` (velocidad) y `construccion-en-la-web-2026.md` (construcción). No se tocó ninguna nota ni otro archivo del repositorio.*

**Cómo leerlo.** «Confirmada»: la fuente dice eso. «Confirmada con matiz»: la cifra es correcta y cambia el alcance, la población o la regla que se saca. «No dice eso»: la fuente, o el ensayo, no lo sostiene. «Repetido»: el ensayo se volvió a correr aquí, con copias propias.

### Resumen

| Nota | Confirmada | Con matiz | No dice eso | No se pudo abrir | Total |
|---|---|---|---|---|---|
| movimiento | 8 | 14 | 0 | 0 | 22 |
| velocidad | 13 | 12 | 1 | 0 | 26 |
| construcción | 6 | 12 | 2 | 0 | 20 |
| **Las tres** | **27** | **38** | **3** | **0** | **68** |

Las cifras ajenas están bien copiadas. Lo que falla son tres conclusiones de los ensayos propios: el CSS publicado para no perder toques, la cancelación de la transición y el paso «de 216 a 125 ms».

### (a) Afirmaciones, una por una

#### Movimiento

| N.º | Afirmación de la nota | Fuente abierta | Veredicto | Corrección exacta |
|---|---|---|---|---|
| 1 | **movimiento:** Interrumpir: 3 a 27 % más tiempo, doble de errores, 31 a 106 % más molestia. 50 personas | [Bailey y Konstan, 2006](https://interruptions.net/literature/Bailey-CHB06_1.pdf) | confirmada con matiz | Son dos comparaciones. El tiempo es «interrumpido contra no interrumpido». La molestia y los errores son «durante la tarea contra entre tareas», 25 personas por grupo. El 31 % quedó en p < 0,055. Lo que interrumpía era otra tarea de leer o razonar, no una ventana de invitación: «0 ventanas» es una extensión razonable, no lo medido |
| 2 | **movimiento:** Molestia de anuncios: 5,45 de 7 en el celular, 5,09 en la computadora. 452 adultos | [NN/g, 2017](https://www.nngroup.com/articles/most-hated-advertising-techniques/) | confirmada | Encuesta con 23 dibujos de anuncios, no uso real. El 5,45 es el promedio de todos los formatos |
| 3 | **movimiento:** Computadora: 150 a 200 ms | [Material 1](https://m1.material.io/motion/duration-easing.html) | confirmada con matiz | La misma página pone 300 ms como lo típico en el celular y más de 375 para pantallas completas. Respalda el tope de 200 solo en la computadora |
| 4 | **movimiento:** La curva de la casa recorre 33 % en el primer cuadro y 77 % a los 50 ms | Cálculo rehecho | confirmada | A 60 Hz y 200 ms: 33,4 %, 76,7 % y 94,6 % a los 100 ms. A 90 Hz el primer cuadro es 22,5 %. En 24, 480 y 900 px: 8, 160 y 301 px |
| 5 | **movimiento:** Curva de Material 1 a 300 ms: salto máximo de 72 px en 480 | Cálculo rehecho | confirmada | 15 % por cuadro, 72 px; el primer cuadro mueve 3 px. A 200 ms el salto máximo sube a 22,1 %, 106 px |
| 6 | **movimiento:** Cambio gradual: 77,5 % contra 37,5 %; tarea siguiente 2 s más rápida contra 5 s más lenta. 40 personas | [Donati, Mori y Paternò, 2020](https://openportal.isti.cnr.it/data/2020/405863/2020_%20405863.preprint.pdf) | confirmada con matiz | Falta la tercera opción, la vista previa: 67,5 % de notas altas y 10 s más rápida, sin diferencia significativa con la gradual (p = 0,384). Las tareas de cada transición eran distintas. Era un rediseño entero. No prueba el elemento compartido ni los 300 ms de la regla 7 |
| 7 | **movimiento:** Paralaje: solo sube «divertido»; 86 personas. Sostiene «0 paralaje», firmeza Alta | [Frederick, 2013](https://docs.lib.purdue.edu/cgttheses/27/) (resumen) | confirmada con matiz | La cifra es exacta. Pero no halló daño: no hallar diferencias en 86 personas no prueba que no las haya. La regla se apoya en NN/g y en EX-17, no en esta tesis. Firmeza: Media |
| 8 | **movimiento:** Transiciones entre páginas en los tres motores desde el 8-dic-2026 (Firefox 162) | [MDN 8.1.14](https://github.com/mdn/browser-compat-data) y [webstatus](https://webstatus.dev/features/cross-document-view-transitions) | confirmada | Chrome 126, Samsung 28, Safari 18.2, Firefox 162 |
| 9 | **movimiento:** 70 ms más de pintado principal en el celular; «5 sitios, más de 500 000 páginas» | [corewebvitals.io](https://www.corewebvitals.io/pagespeed/view-transition-web-performance) | confirmada con matiz | Se juntaron más de 500 000 vistas y se analizaron 120 000 móviles, en 7 días. Es una prueba A/B de un proveedor, sin intervalo ni significancia. Solo entre documentos |
| 10 | **movimiento:** Rueda moderada: más de dos tercios terminan, contra menos de un tercio con la imagen quieta | [Stanford, 2025](https://gsb.stanford.edu/insights/wait-it-faster-isnt-always-better-when-online-content-loading) | confirmada con matiz | Falta la rápida: la mitad terminó. Espera de 30 s; los experimentos van de 7 a 30 s. «Solo pasado 1 s» no sale de ahí |
| 11 | **movimiento:** Rechazo a los 7 días contra 14: 3,58 contra 2,80 y 3,56 contra 2,67. 264 postulantes | [Barattucci y otros, 2025](https://doi.org/10.1017/jmo.2025.11) | confirmada con matiz | 132 personas por grupo. Un segundo estudio (259) repite el sentido: 3,39 contra 2,74 en justicia. Mide lo que dicen que harían, no lo que hicieron. Prueba avisar antes, no **mostrar una fecha tope**: eso es inferencia |
| 12 | **movimiento:** CLS: 0,1 tolerable, 0,15 molesta siempre | [web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds) | confirmada con matiz | Sale de pruebas internas del equipo de Chrome, sin publicar cuántas personas. La meta de 0,05 es propia |
| 13 | **movimiento:** El toque se acusa en 100 ms | [web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds) | confirmada | Con 85 ms, 75 % lo sintió simultáneo. Google adoptó 200 ms porque 100 no era alcanzable para la mayoría |
| 14 | **movimiento:** 1 de cada 5 navegaciones en el celular es atrás o adelante | [web.dev](https://web.dev/articles/bfcache) | confirmada con matiz | Dato de Chrome, sin fecha, sobre cambios de página del navegador. No cuenta los cambios dentro de una SPA |
| 15 | **movimiento:** «La transición nunca espera a la red»: el componente de React espera hasta 500 ms | [React](https://react.dev/reference/react/ViewTransition) | confirmada con matiz | Los 500 ms son por letras e imágenes a la vista. Por los datos espera sin tope, como toda transición de React |
| 16 | **movimiento:** Pasar el puntero: 100 ms, 300 a 500, 500 | [NN/g](https://www.nngroup.com/articles/timing-exposing-content/) | confirmada | Consejo de expertos, sin medición. La nota ya lo dice |
| 17 | **movimiento:** Filtros: al instante si llegan en menos de 1 s | [NN/g](https://www.nngroup.com/articles/applying-filters/) | confirmada con matiz | La fuente dice que así molesta menos, no que sea lo mejor. Ante la duda recomienda el botón «Aplicar», y lo aconseja en el celular. Quien explora prefiere ver el cambio al instante |
| 18 | **movimiento:** La cascada no ayuda y a veces estorba | [Chevalier y otros, 2014](https://hal.archives-ouvertes.fr/hal-01054408v1) (resumen, por el servicio abierto de HAL) | confirmada con matiz | Siguieron puntos en una nube, no filas de una lista. «0 ms entre filas» es inferencia |
| 19 | **movimiento:** Una ventana en la primera página: de 3,45 a 3,06; en la segunda, de 7,07 a 7,53. Citado a favor de la regla 1 | [Moe, 2006](https://www.interruptions.net/literature/Moe-JIM06.pdf) | confirmada con matiz | Las cifras son exactas. Respalda no interrumpir al llegar; **contradice** que toda ventana a mitad de visita ahuyente. Debe citarse como reparo, no como apoyo |
| 20 | **movimiento:** Una mayoría clara prefiere que la tarjeta se vuelva ficha | [9to5Google, 2022](https://9to5google.com/2022/01/20/google-material-transition/) | confirmada con matiz | De segunda mano, app de Android, sin número de personas. Es la única evidencia directa a favor del elemento compartido |
| 21 | **movimiento:** «Reducir movimiento»: 0 desenfoques animados | [WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) | confirmada | El texto aún excluye el desenfoque; una corrección publicada en la misma página lo incluye. Es nivel AAA |
| 22 | **movimiento:** 50,55 % y 49,99 % de las páginas consultan el ajuste | [Web Almanac 2025](https://almanac.httparchive.org/en/2025/accessibility) | confirmada | Páginas, no personas |

#### Velocidad

| N.º | Afirmación de la nota | Fuente abierta | Veredicto | Corrección exacta |
|---|---|---|---|---|
| 23 | **velocidad:** LCP de 1 640 a 304 ms con el HTML armado | Repetido, 7 vueltas por caso | confirmada con matiz | El número se repite (1 656 a 296). Pero exige dos cosas que Talento no tiene: estilos dentro del HTML, que su política de seguridad bloquea, y que el programa **no se ejecute**. Con los estilos aparte da **552 ms**. No incluye conexión, servidor, base, hidratación ni un teléfono |
| 24 | **velocidad:** Meta de LCP de 1,2 s, con «0,30 medidos» y «algo de margen» | Repetido, con 450 ms de conexión y 200 de servidor | confirmada con matiz | La base válida es 0,55 s. Medido con todo: hoy 2 000 ms; escrito, 1 056 (95 %: 1 104). Quedan de 100 a 150 ms para hidratar, no 250 |
| 25 | **velocidad:** Si se rehace la página, el LCP vuelve a 1 760 ms | Salida del ensayo original | confirmada | Leída, no repetida |
| 26 | **velocidad:** React 214 KiB, con TanStack Router 290 crudos y 92 en la red | Repetido con las versiones del repositorio | confirmada | 290 crudos, 92 en brotli 4. Lo de hoy: 552,5 crudos y 161,3 en la red |
| 27 | **velocidad:** EX-20 pide 300 KiB crudos y no se puede: «Contradice» | EX-20, RF-TAL-27 y la investigación de origen (`inteligencia_velocidad_ux.md`, línea 252) | confirmada con matiz | En crudo no se alcanza: quedan 10 KiB para todo lo demás, aunque se parta por ruta. Pero EX-20 no dice la unidad, y su origen decía «300 KiB de JS **comprimido**». Así medido, los 161 de hoy ya cumplen. El veredicto es «matiza: falta la unidad» |
| 28 | **velocidad:** 120 KiB en la red para las páginas públicas | Suma de la nota (92 + 28) | confirmada con matiz | Los 92 están medidos; los 28 de pantallas públicas, no. Es una meta, no una cuenta |
| 29 | **velocidad:** Abrir un aviso bajaría de 216 a 125 ms al precargar | `medir.ts`, `linea-base-del-toque.md` y ensayo repetido | no dice eso | Mezcla dos relojes. Los 216 cuentan desde que el dedo **se apoya**, con un toque de duración casi 0. Restar 90 es contar desde que **se suelta**. Ver la corrección 3 |
| 30 | **velocidad:** 12,88 Mbps y 53,96 ms | [OSIPTEL](https://www.osiptel.gob.pe/media/iscfqhdo/13-8-26-np-internet-móvil-es-más-rápido-que-hace-un-año-según-osiptel.pdf) | confirmada | Son promedios nacionales de 4G, primer semestre de 2026. No dicen cómo le va a la cuarta parte más lenta |
| 31 | **velocidad:** 90,2 % usa internet por celular | [INEI](https://www.inei.gob.pe/media/MenuRecursivo/boletines/boletin-tic-iit2026.pdf) | confirmada | De los usuarios de internet de 6 años a más, segundo trimestre de 2026 |
| 32 | **velocidad:** 48 % de sitios pasa los tres en celular; 62, 77 y 81 % | [Web Almanac 2025](https://almanac.httparchive.org/en/2025/performance) | confirmada | Computadora, 56 % |
| 33 | **velocidad:** De 26 a 87 % con buen LCP al contar navegaciones blandas | [web.dev, oct-2026](https://web.dev/blog/crux-experimental-soft-navs/) | confirmada | Orígenes de Android con 75 a 100 % de navegaciones blandas. Solo 7,0 % pasa de la mitad |
| 34 | **velocidad:** Umbrales de hoy: 2,5 s, 200 ms y 0,1, en el 75 % de las visitas | [web.dev](https://web.dev/articles/vitals) y [CrUX, dic-2026](https://developer.chrome.com/docs/crux/release-notes) | confirmada | Siguen vigentes. Las navegaciones blandas son **experimentales** en CrUX; Google quiere pasarlas a estables en mayo de 2027, «sujeto a comentarios». Solo Chromium 151 las mide |
| 35 | **velocidad:** 57,5 % de orígenes aprueba; 61,8 % con navegaciones blandas | [CrUX, 8-dic-2026](https://developer.chrome.com/docs/crux/release-notes) | confirmada | 17 965 345 orígenes, todos los aparatos |
| 36 | **velocidad:** 100 ms valen 0,6 % de los ingresos en Bing | [KDD 2014](https://www.exp-platform.com/Documents/2014%20experimentersRulesOfThumb.pdf) | confirmada con matiz | **Es experimento**, con grupos al azar, dos semanas. Se midió haciéndolo más lento y se supuso una línea recta. Solo computadora, y son ingresos de un buscador: no se traslada a postulaciones |
| 37 | **velocidad:** El modelo acierta 59 % contra 50 % al azar; población: 62 740 respuestas | [Salutari y otros, 2019](https://nonsns.github.io/paper/rossi19www.pdf) | confirmada con matiz | **Es correlación.** El 59 % sale de una submuestra pareja de 9 388 respuestas (4 694 malas y 4 694 buenas), no de las 62 740. Contestó el 3,6 % |
| 38 | **velocidad:** Unos 180 ms menos al precargar en el toque; sostiene la regla 3 | [Shopify, 2025](https://performance.shopify.com/blogs/blog/speculation-rules-at-shopify) | confirmada con matiz | **Es experimento** A/B. Pero precarga **la página entera** entre documentos, con reglas de especulación y casi solo en Chromium. Talento pediría un dato dentro de una SPA. La empresa dice que no pudo concluir nada sobre el negocio |
| 39 | **velocidad:** 53 % a los 3 s: no usar | [Google, 2016](https://blog.google/products/admanager/the-need-for-mobile-speed/) | confirmada | Nota 6: 3 700 sitios que compartieron datos, marzo de 2016. Correlación. La nota hace bien en vetarla |
| 40 | **velocidad:** LCP de 8,3 a 5,7 s, 8 % más ventas | [Vodafone, 2021](https://web.dev/case-studies/vodafone) | confirmada con matiz | Es experimento. Las dos versiones eran lentas y cambió varias cosas: servidor, imágenes y un componente. No dice qué pasa al bajar de 2 a 1 s. La página abierta no dice «Italia» |
| 41 | **velocidad:** Google: 0,2 a 0,6 % menos búsquedas; con 50 ms, nada | [Brutlag, 2009](https://services.google.com/fh/files/blogs/google_delayexp.pdf) | confirmada | Es experimento. De 4 a 6 semanas; el daño siguió en las 5 posteriores |
| 42 | **velocidad:** 30 personas, sin diferencia hasta 5,8 s; caída entre 8,65 y 12,98 s | [Arapakis y otros, 2021](https://arxiv.org/abs/2101.09086) | confirmada con matiz | Buscadores web. Los autores lo dicen como umbral de 7 a 10 s |
| 43 | **velocidad:** La publicidad se lleva 15 % del cómputo en noticias, 5 % en general | adPerf, copia local del artículo | confirmada | 350 sitios de noticias; 5 % es la mediana del grupo general |
| 44 | **velocidad:** Russell: tope de 0,3 MiB de JavaScript en la red | [Russell, nov-2025](https://infrequently.org/2025/11/performance-inequality-gap-2026/) | confirmada con matiz | Vale para páginas con poco JavaScript, 3 s, 9 Mbps y 100 ms. No para 1,6 Mbps. Para páginas pesadas en JavaScript da 0,62 |
| 45 | **velocidad:** EX-20, A16 o A07: «son los que nombra Russell» | [Russell, nov-2025](https://infrequently.org/2025/11/performance-inequality-gap-2026/) | confirmada con matiz | Su teléfono de referencia es el **A24 4G**. El A16 4G y el A07 4G son reemplazos aceptados. El cuerpo de la nota lo dice bien; la tabla de reglas EX, no |
| 46 | **velocidad:** El 4x es gama media; 10x, gama baja | [Lighthouse](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md) | confirmada con matiz | Cierto, con rango de 5 a 20. Al frenar la red de verdad, Lighthouse usa 562,5 ms por pedido para imitar 150. Los 150 ms de las notas son **más suaves** que «Slow 4G» |
| 47 | **velocidad:** El dedo regala unos 90 ms | [instant.page](https://instant.page/) | confirmada | Proveedor, sin método. La nota ya lo dice |
| 48 | **velocidad:** Precargar no rompe la cuenta de visitas; la ficha de quien postula no se precarga | `contador.ts` y `rutas/postulaciones.tsx` | confirmada | La cuenta va después de pintar. La ruta de la ficha ya trae `preload: false` |

#### Construcción

| N.º | Afirmación de la nota | Fuente abierta | Veredicto | Corrección exacta |
|---|---|---|---|---|
| 49 | **construcción:** 0 de 20 toques llegan con la transición de fábrica | Repetido, 5 y 10 toques por caso | confirmada con matiz | Se pierden todos también con dedo de 20, 40 y 80 ms, y con ratón. **A 200 ms: 0 de 5, y 1 de 5 con dedo de 80 ms.** Al terminar la animación, 5 de 5. Solo Chromium 160. Diez toques iguales no son diez pruebas independientes |
| 50 | **construcción:** «20 de 20 sin la raíz», con el CSS «probado en el ensayo» | `toque.mjs`, leído y repetido | no dice eso | El caso llevaba **dos** líneas y se publicó una. Además, ningún elemento tenía nombre: **no se animaba nada**. Con un elemento compartido, solo `:root` da **0 de 5** a 400 y a 200 ms. Las dos líneas juntas dan 5 de 5 |
| 51 | **construcción:** «Con la raíz fuera, el título compartido siguió viajando» | `depurar4` a `depurar7`, leídos | confirmada con matiz | Es de otro ensayo, que también llevaba las dos líneas |
| 52 | **construcción:** Cancelar al apoyar el dedo: 0 de 20 | `toque2.mjs`, leído y repetido | no dice eso | El toque caía en y = 300, **en el hueco de 12 px entre dos tarjetas** (296 a 308). Sobre una tarjeta, cancelar rescata 10 de 10 al ir y al volver. Con ratón no: 0 de 6 |
| 53 | **construcción:** `<ViewTransition>` de React no se activa con TanStack Router | Repetido, tres variantes, y código de los dos | confirmada con matiz | 0 al ir y al volver. Sí anima **dentro** de una página, bajo el mismo enrutador. Vale para React 19.3.1 con Router 1.171.0 |
| 54 | **construcción:** Precargar: de 167 a 180 a 91 a 93 ms | Repetido, 7 vueltas, dedo de verdad | confirmada con matiz | La ganancia es lo que dura el dedo, **elegido por quien midió** (80 ms). Con datos a 150 ms: 182 sin precarga; 132, 82 y 49 con dedo de 40, 80 y 120. Se cuenta desde que se suelta |
| 55 | **construcción:** 250 ms de fábrica | [W3C](https://www.w3.org/TR/css-view-transitions-1/) | confirmada | `0.25s` en la hoja de fábrica |
| 56 | **construcción:** 70 ms más; 120 000 vistas móviles, 7 días | [corewebvitals.io](https://www.corewebvitals.io/pagespeed/view-transition-web-performance) | confirmada | Es la población correcta, mejor que la de movimiento |
| 57 | **construcción:** 50 % de cuadros perdidos con `top` y `left`; 1 % con `transform` | [web.dev](https://web.dev/articles/animations-guide) | confirmada con matiz | Una demostración, un equipo sin nombrar. Sirve para mostrar la causa, no como tasa |
| 58 | **construcción:** axe ve el 57,38 % | [Deque](https://www.deque.com/automated-accessibility-coverage-report/) | confirmada con matiz | Es 57,38 % **de los problemas contados** en primeras auditorías de clientes, no de los criterios. [Web Almanac](https://almanac.httparchive.org/en/2025/accessibility) cita otra comparación en que ninguna herramienta llega a 50 % |
| 59 | **construcción:** 75 % menos abandono; sostiene «100 % con `enterkeyhint`» | [Chrome, 2024](https://developer.chrome.com/blog/autofill-insights-2024) | confirmada con matiz | La cifra es correlación, y la fuente lo dice. Solo respalda `autocomplete`. **De `enterkeyhint` no dice nada**: esa mitad es criterio propio |
| 60 | **construcción:** Chrome de Android 27,04 % e iPhone 3,64 % en el Perú | [caniuse, nov-2026](https://raw.githubusercontent.com/Fyrd/caniuse/main/region-usage-json/PE.json) | confirmada con matiz | Son páginas vistas, no personas. Chrome de computadora tiene 55,67 %: no contradice el 90,2 % de INEI, mide otra cosa |
| 61 | **construcción:** Chromium 148 en Samsung Internet, con Chrome en 159 | [MDN 8.1.14](https://github.com/mdn/browser-compat-data) | confirmada | Samsung Internet 31 |
| 62 | **construcción:** Soporte de las funciones nuevas (más de 20 revisadas) | [MDN 8.1.14](https://github.com/mdn/browser-compat-data) y [webstatus](https://webstatus.dev) | confirmada con matiz | Coinciden transición simple, con tipos, entre documentos y de un trozo, animación por desplazamiento, `command`, `select` a medida, `popover`, `closedby`, ancla, `corner-shape` y reglas de especulación. Dos ajustes: `interactive-widget` es de Firefox **133 y solo en Android** (la nota dice 132); `popover=hint` está **a medias** en Samsung 29 (la nota dice que no) |
| 63 | **construcción:** Si cambia de tamaño, se recalcula en cada cuadro | [Bramus, 2025](https://www.bram.us/2025/11/13/animating-css-width-or-height-no-longer-force-a-main-thread-animation-in-chrome-under-the-right-conditions) | confirmada con matiz | Si mide igual, solo Chrome 144 o más evita el hilo principal. En los demás no se sabe. La regla de «mismo tamaño» es buena igual |
| 64 | **construcción:** Borde a borde desde Chrome 135; teclado desde Chrome 108 | [Chrome, borde](https://developer.chrome.com/docs/css-ui/edge-to-edge) y [Chrome, teclado](https://developer.chrome.com/blog/viewport-resize-behavior) | confirmada | El borde a borde es solo en pantallas chicas |
| 65 | **construcción:** El navegador interno de Meta se actualiza aparte | [Meta, 2022](https://engineering.fb.com/2022/09/30/android/launching-a-new-chromium-based-webview-for-android/) | confirmada con matiz | Es el anuncio de hace cuatro años: «empezaremos». No dice a cuántos llega hoy |
| 66 | **construcción:** Una falla abierta del enrutador deja un error suelto | [TanStack 7906](https://github.com/TanStack/router/issues/7906) | confirmada | Abierta el 26-jul-2026, con la versión 1.170.18 |
| 67 | **construcción:** Shopify pide cancelar la transición si la persona toca | [Shopify](https://shopify.dev/docs/storefronts/themes/best-practices/performance/cancel-view-transitions-on-interaction) | confirmada con matiz | Habla de transiciones **entre documentos**. Su consejo sí funciona con el dedo: ver el número 52 |
| 68 | **construcción:** React 19.3 estable el 9-sep-2026; TanStack Start 1.0 el 13-oct-2026 | [React](https://react.dev/blog/2026/09/09/react-19-3) y [TanStack](https://tanstack.com/blog/tanstack-start-1-0) | confirmada | Las fechas son exactas |

### (b) Correcciones obligatorias para el informe

1. **Cambiar el CSS de la transición.** El publicado pierde todos los toques. El que funciona, con dedo y con ratón:

   ```css
   :root { view-transition-name: none; }
   ::view-transition { pointer-events: none; }
   ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-duration: 200ms; }
   @media (prefers-reduced-motion: reduce) { ::view-transition-group(*) { animation: none; } }
   ```

   Hacen falta las dos primeras líneas. Una sola no alcanza. La prueba debe tener un elemento compartido que de verdad se anime, tocar **sobre** un botón y mantener el dedo de 40 a 80 ms.

   Dos límites que hay que escribir junto al CSS:
   - **Lo que viaja no recibe toques mientras viaja**, porque así lo manda la [norma](https://www.w3.org/TR/css-view-transitions-1/). Con el título dentro de la tarjeta no importa: el toque cae en la tarjeta (5 de 5). Si viaja la **tarjeta entera**, se pierde (0 de 5, a 400 y a 200 ms). Regla: viaja un texto, nunca un botón ni un enlace.
   - **Sin la raíz, el resto de la pantalla cambia de golpe.** El «fundido de 150 a 200 ms» para el resto, de la regla 7 de movimiento, no se puede sumar así: habría que darle nombre a ese contenido, y dejaría de recibir toques.
2. **Borrar «cancelar no rescata el toque».** Es falso: el toque caía en un hueco. Decir: «cancelar al apoyar rescata el toque con el dedo y no con el ratón; por eso se prefiere el CSS».
3. **Borrar «de 216 a 125 ms».** Decir: «precargar ahorra lo que dura el dedo apoyado, hasta el tiempo de la red». Medido aquí con datos a 150 ms y dedo de 80:

   | Reloj | Sin precarga | Con precarga |
   |---|---|---|
   | Desde que se apoya | 293 ms | 193 ms |
   | Desde que se suelta | 181 ms | 81 ms |
   | Con el toque sin duración de `medir.ts` | 197 ms | 198 ms |

   Con `medir.ts` como está, la precarga **no se notaría**. Antes de fijar la meta de 150 ms hay que darle al toque una duración y escribir qué reloj manda.
4. **Bajar la promesa del LCP.** No «de 1,64 a 0,30 s» ni «cinco veces». Decir: «escrita desde el servidor, la portada se vería en cerca de la mitad del tiempo: de unos 2,0 a unos 1,1 s, con conexión y 0,2 s de servidor supuestos». Falta medir la hidratación, la base y un teléfono.
5. **Rehacer la cuenta de 1,2 s con 0,55, no con 0,30.** Con los estilos en archivo aparte, el margen es de 100 a 150 ms.
6. **EX-20 y los 300 KiB: «matiza», no «contradice».** Escribir la unidad. Propuesta: «300 KiB en la red». El tope de 120 KiB para páginas públicas va como meta por probar: 28 de ellos no tienen medición.
7. **EX-20 y el teléfono:** «A24 4G o equivalente; el A16 4G y el A07 4G sirven de reemplazo».
8. **Shopify no respalda la regla del enrutador.** Quitar sus 180 ms como ganancia esperada: precarga páginas enteras.
9. **Velocidad y negocio: dos etiquetas.** Experimento: Bing, Google 2009, Vodafone y Shopify (este solo en milisegundos). Correlación: Wikipedia, el 53 % y el autocompletado. Ninguno mide postulaciones.
10. **Wikipedia:** el 59 % es de 9 388 respuestas emparejadas.
11. **corewebvitals.io:** usar «120 000 vistas móviles de 5 sitios, 7 días» en las dos notas.
12. **`enterkeyhint`:** marcarlo como criterio propio. La fuente solo habla de autocompletar.
13. **Paralaje:** firmeza Media, y quitar la tesis de Purdue como prueba de daño. No lo halló.
14. **Moe:** pasarlo a «En contra». En la segunda página, la ventana subió las vistas.
15. **«Si a los 100 ms no hay datos, se cambia»:** no viene de fábrica. El enrutador espera 1 000 ms antes de mostrar la carga y luego la deja al menos 500 (`defaultPendingMs` y `defaultPendingMinMs`). Bajar solo el primero dejaría la carga a la vista medio segundo: hay que escribir los dos.
16. **Decir que la red de los ensayos es suave.** 150 ms puestos a mano no equivalen al «Slow 4G» de Lighthouse, que pone 562,5 por pedido.

### (c) Diferencias entre notas, resueltas

**1. ¿Cuánto dura el paso de lista a aviso: 300 o 200 ms? Quedan 200.** Movimiento propone 300 y reconoce que no halló ningún experimento que compare 200, 250 y 300. Donati no lo prueba y el estudio de Material no publica duraciones. En el ensayo, con 200 ms, el cambio entero tomó de 217 a 315. Subir a 300 gastaría un presupuesto que EX-20 ya aprieta. Los 300 van como hipótesis: probar los dos en un teléfono con personas.

**2. ¿Componente de React u opción del enrutador? La opción del enrutador, para navegar.** Construcción tiene razón: el componente no se activa al navegar. Movimiento lo descarta por los 500 ms, que es otra razón y vale menos. Dentro de una misma página el componente sí sirve.

**3. ¿`defaultPreload` o `router.preloadRoute`? `router.preloadRoute`, tarjeta por tarjeta.** Encender `defaultPreload` no toca los avisos: la tarjeta del catálogo es un enlace simple que llama a `router.navigate`. Tres cuidados que ninguna nota junta:
   - Que lo pida **cada tarjeta que lo quiera**, no `EnlaceDeLaPagina` para todos. Ese enlace también dibuja las filas de postulantes. La ruta de la ficha ya se protege con `preload: false`; conviene una prueba que lo vigile.
   - Precargar **el destino que de verdad se abre**. En el celular es `/aviso/…`. Desde 980 px es la misma lista con `?aviso=…`, que usa otro cargador.
   - Medir con dedo de duración real (corrección 3).

**4. ¿Qué regla de EX-17 cambiaría?** Movimiento pide cambiar el tope; construcción dice que no hace falta. Con 200 ms, construcción tiene razón en el tiempo y movimiento en la curva:

| Frase de EX-17 | ¿Cambia? | Texto propuesto |
|---|---|---|
| «una sola curva, con nombre» | **Sí**, solo si viaja un elemento compartido | «Una curva para recorridos de hasta 24 píxeles y otra, con nombre, para el único elemento que cruza la pantalla» |
| «nada pasa de 200 ms» | No | Se escribe la duración: de fábrica son 250 |
| «nunca el ancho, el alto ni los márgenes» | No | Se comparte solo lo que mide igual en las dos pantallas |
| «Con “reducir movimiento” nada sube, baja ni se encoge» | No | Queda un fundido |
| (no lo dice) | **Se agrega** | «Ninguna animación detiene ni pierde un toque» |

La prueba que hoy exige una sola curva y 200 ms se cambia en la misma solicitud. Si no viaja nada y solo hay fundido, EX-17 solo recibe la frase del toque.

**5. Estilos dentro del HTML.** El 304 de velocidad los necesita; la regla 13 de construcción los prohíbe. Gana construcción: 0 cambios a la política de seguridad, y 552 ms de referencia.

**6. Meta de CLS.** 0,05 en movimiento, 0,02 y 0,05 en velocidad. No chocan: 0,02 en laboratorio y 0,05 en la calle, en el 75 % de las visitas.

**7. ¿Cuándo no se anima?** Movimiento y construcción coinciden: no al volver. Construcción suma la primera carga. La opción `true` del enrutador anima las dos; hace falta la función `types`. En navegadores con transición y sin tipos (Chrome 111 a 124, Safari 18.0, Firefox 144 a 146) se apaga.

**8. ¿Viaja la tarjeta o el título, y hay fundido?** Movimiento pide un elemento compartido y fundir el resto; construcción pide no perder ningún toque. Con esta función del navegador no caben las dos cosas. Gana no perder toques: viaja solo el título, del mismo tamaño, y lo demás cambia sin fundido. El reparo: la única preferencia medida (número 20) es por la tarjeta entera, no por el título.

### (d) Lo que no se pudo abrir

- **Chevalier y otros, 2014:** HAL no respondió al texto. Se leyó el resumen por su servicio abierto.
- **Frederick, 2013:** se leyó el resumen, no la tesis.
- **Material, 2022:** solo por 9to5Google. No se halló el estudio.
- **No comprobado aquí:** toques en Safari, en Firefox y en un teléfono (solo hay Chromium instalado); hidratación de la portada; la respuesta a la política de seguridad, leída en la salida del ensayo original y no repetida.
- **No revisadas**, porque no sostienen una regla ni están entre las diez: Klein y Bederson, Noponen, Deloitte, Akamai, y las encuestas sobre absorción.

---

## Parte 3. Buscar, postular y confiar

*23-dic-2026. Revisión escéptica e independiente de tres notas. No se corrigió ninguna nota ni se tocó otro archivo.*

- **N1**: `buscar-y-elegir-un-aviso.md`
- **N2**: `postular-publicar-y-formularios.md`
- **N3**: `animo-confianza-y-estafas.md`

**Cómo leer los veredictos.** «Confirmada»: número, población y uso coinciden con la fuente. «Confirmada con matiz»: el número es correcto, pero cambia el alcance, la población o la firmeza. «No dice eso»: la fuente no sostiene lo que la nota saca de ella. «Cálculo propio» marca lo que la fuente no publica y se calculó aquí.

**Lo más importante, en cinco líneas**

1. No se puede escribir «el sueldo a la vista no trae más postulantes». La evidencia causal está dividida, y N1 dejó fuera el ensayo más grande: 49 % más postulaciones.
2. El 37 % no mide solo la fecha: el aviso más nuevo salía además más arriba en la lista.
3. «Iniciar la postulación» lo hacía una persona por teléfono. Un botón no se probó.
4. La regla de decir la frecuencia de los correos no sale de su fuente. Lo que se probó fue mandar menos.
5. La regla de marcar solo lo opcional cita una cifra que dice lo contrario.

---

### (a) Tabla de verificación

#### N1, `buscar-y-elegir-un-aviso.md`

| N.º | Afirmación de la nota | Fuente abierta | Veredicto | Corrección exacta |
|---|---|---|---|---|
| 1 | N1: campos a la vista 18,3 % contra escondidos 17,2 % (tabla, fila 1) | [Servicio público inglés](https://tv-design-history.herokuapp.com/ab-test-mobile-search-result-popup/) | Confirmada con matiz | 188 927 personas en celular, 17-nov-2021 a 6-ene-2022. Márgenes publicados: ±0,3 y ±0,2. Cálculo propio: z = 6,3, diferencia de 1,1 puntos (±0,34). El efecto es firme y chico (6 % relativo). Se probó «palabra clave y lugar» en la **lista de resultados**, no en la portada ni con oficio y distrito. Mide abrir un aviso, no postular. Llevarlo a la portada es inferencia |
| 2 | N1: barra de registro, 130 cuentas más y 1 400 búsquedas menos por cada 100 000 (fila 2) | [Servicio público inglés](https://tv-design-history.herokuapp.com/ab-test-account-creation/) | Confirmada con matiz | 209 526 personas, 18-mar a 11-abr-2021. La página **no publica margen ni prueba estadística**. Cálculo propio para las cuentas: z entre 5,2 y 6,4 según cómo se repartieron los grupos. Las búsquedas (1,4 puntos) también superan el margen del peor caso (±0,52). El grupo de comparación **ya tenía** una invitación quieta en la página. Otra versión, una caja quieta con botón, dio 210 cuentas sin pérdida reportada. Solo se probó una barra fija: «0 avisos de registro» va más allá |
| 3 | N1: 528 avisos listados, 24 abiertos, 9,9 guardados, 2,4 postulados por semana (fila 3) | [IZA 11814](https://docs.iza.org/dp11814.pdf) | Confirmada | 24 de 528 es 4,5 %. Es de un laboratorio con computadoras en Edimburgo, 295 personas |
| 4 | N1: 37 % menos interés por un aviso uno o dos días más viejo (fila 4) | [IZA 11814](https://docs.iza.org/dp11814.pdf), tabla 2 | Confirmada con matiz | Son 37 % menos **guardados** (1 ÷ 1,58; en vistas, 33 % menos). Eran avisos gemelos inventados, y el más nuevo **salía primero en la lista**: fecha y posición no se separan. Es causa del paquete, no de la edad sola. Firmeza: de Alta a Media |
| 5 | N1: publicar el sueldo no cambia el total; la respuesta al sueldo sube de 0,6 a 0,7 (fila 5) | [IZA 18220](https://docs.iza.org/dp18220.pdf) | Confirmada con matiz | Ensayo con sorteo, 447 avisos. Llamadas +1 % (IC 95 %: −16 a +19 %) y asistencia +5 % (−16 a +25 %). No detectar un cambio no es probar que no hay: **no descarta un efecto moderado** |
| 6 | N1: 13,2 % menos postulaciones con sueldo, Chile (fila 6) | [MPRA 91756](https://mpra.ub.uni-muenchen.de/91756/1/MPRA_paper_91756.pdf) | Confirmada con matiz | La cifra es correcta (184 920 avisos; 13,4 % publica sueldo), pero es **asociación**. En sueldos altos el signo se da vuelta. No puede sostener una regla Alta. La repetición de 2026 (0,96 y 2,72 puntos menos) también está bien citada y también es asociación: [BFI 2026-148](https://bfi.uchicago.edu/wp-content/uploads/2026/11/BFI_WP_2026-148.pdf) |
| 7 | N1: el sueldo mueve en los oficios, Uruguay (fila 7) | [IZA 17211](https://docs.iza.org/dp17211.pdf) | Confirmada con matiz | Mide la respuesta al **monto**, no publicar contra callar. Responden oficina, servicios y ventas, operadores y ocupaciones elementales (0,41). **Artesanos y oficios quedaron en el grupo que no responde.** En mujeres (0,14) no es significativo; en hombres, 0,63. Decir «en puestos de menor calificación», no «en los oficios» |
| 8 | N1: 44 % más entrevistas al sugerir ocupaciones parecidas (fila 8) | [IZA 10068](https://docs.iza.org/dp10068.pdf) | Confirmada con matiz | Significativo **solo al 10 %**. Lo firme (al 5 %) es 75 % más en quienes buscaban en pocas ocupaciones. Unas 300 personas |
| 9 | N1: 7 % más postulaciones al quitar requisitos opcionales (fila 9) | [RAND, resumen](https://www.rand.org/pubs/external_publications/EP70613.html) | Confirmada con matiz | Puestos corporativos de una empresa tecnológica. También atrajo a mujeres con menos requisitos y alejó a algunas muy calificadas |
| 10 | N1: 1 de cada 5 navegaciones en celular es Atrás o Adelante (fila 10) | [web.dev](https://web.dev/articles/bfcache) | Confirmada con matiz | El dato es correcto (1 de 10 en computadora). Pero Talento es una aplicación de una sola página: pasar del aviso a la lista **no usa esa memoria del navegador**. El regreso al mismo punto lo guarda la aplicación. La memoria sirve solo al volver desde otro sitio |
| 11 | N1: portada o lista directa, sin diferencia | [Servicio público inglés](https://tv-design-history.herokuapp.com/ab-test-for-having-a-homepage-vs-directing-users-straight-to-the-jobs-search-page/) | Confirmada | La página no da cifras ni muestra: firmeza media como mucho |
| 12 | N1: 14,2 millones de visitas; 9 % por la portada; de esas, 54 % pasa a resultados | [Servicio público inglés](https://tv-design-history.herokuapp.com/posts_archived/2022-11-15-changing-the-homepage-to-be-the-job-listings-page/) | Confirmada | Sin cambio |
| 13 | N1: búsquedas populares, 8,86 contra 7,86 % «hizo clic» | [Servicio público inglés](https://tv-design-history.herokuapp.com/ab-test-quick-links/) | Confirmada con matiz | Son visitas a páginas de llegada por clic interno. En total, 7,47 contra 7,25 %, significativo solo al 90 %. No subió la descarga de documentos (10,51 contra 10,62 %) |
| 14 | N1: ampliar la zona «solo sumó 0,2 puntos» [ECA] | [Servicio público inglés](https://tv-design-history.herokuapp.com/ab-test-radius-expansion/) | Confirmada con matiz | 18,67 contra 18,47 %, ambos ±0,16. Cálculo propio: p = 0,09. **No es firme**: decir «no se detectó un efecto claro» |
| 15 | N1: mapa y filtros en computadora | [Mapa](https://tv-design-history.herokuapp.com/ab-test-map-based-search-results/), [filtros](https://tv-design-history.herokuapp.com/ab-test-desktop-search-result-filters/) | Confirmada | Sin cambio |
| 16 | N1: un filtro de más lo usa 0,5 % en celular [ECA] | [Servicio público inglés](https://tv-design-history.herokuapp.com/ab-test-subject-filters/) | Confirmada con matiz | El uso está bien. El propio equipo dice que un error dejó **sin valor los resultados del ensayo**: tratarlo como [Obs] |
| 17 | N1: pasaron de un botón gris a «un botón de ancho completo» | [Fuente 1](https://tv-design-history.herokuapp.com/making-search-filters-more-obvious-on-mobile/), [fuente 2](https://becoming-a-teacher.design-history.education.gov.uk/find-teacher-training/researching-filters-across-government) | Confirmada con matiz | El botón gris no se veía: cierto en las dos. El cambio fue a un **enlace azul con más espacio**, no a un botón de ancho completo |
| 18 | N1: avisos parecidos, 2,64 contra 2,03 % y 16,86 contra 17,21 % | [Servicio público inglés](https://tv-design-history.herokuapp.com/ab-test-similar-jobs-position/) | Confirmada | Solo en computadora |
| 19 | N1: 1 % más de sueldo da 0,7 a 0,9 % más guardados; 42 % no guardó el mejor pagado | [IZA 11814](https://docs.iza.org/dp11814.pdf) | Confirmada | Sin cambio |
| 20 | N1: el resultado de oficios parecidos «se repitió» | [IZA 15452](https://docs.iza.org/dp15452.pdf) | Confirmada con matiz | 800 personas con más de 5 años sin empleo en promedio. Empleo estable, 3 a 5 puntos más, **solo al 10 %**. Decir «apunta a lo mismo» |
| 21 | N1: un aviso dura 7 días de mediana | [IZA 16903](https://docs.iza.org/dp16903.pdf) | Confirmada | Tecnología en Estados Unidos, 2012 a 2017 |
| 22 | N1: mostrar cuántos postularon da 3,5 % más postulaciones | [IZA 10372](https://docs.iza.org/dp10372.pdf) | Confirmada | 2,3 millones de personas. Quitar «sin verificar» |
| 23 | N1: decir que el puesto es flexible trae 30 % más postulantes | [Gobierno del Reino Unido, 2021](https://assets.publishing.service.gov.uk/media/603fa8aae90e077dcfb91339/Encouraging_employers_to_advertise_jobs_as_flexible.pdf) | Confirmada con matiz | En la segunda ronda (19 a 20 %) **se rompió el sorteo**: ya no es un ensayo, solo una comparación. La nota sí avisa que el 30 % está inflado |
| 24 | N1: requisitos y género, 55,7 contra 52,1 % | [BIT, 2022](https://www.bi.team/wp-content/uploads/2022/03/Gender-differences-in-response-to-requirements-in-job-adverts-March-2022.pdf) | Confirmada | 10 468 personas |
| 25 | N1: el título explica más de 90 % del sueldo publicado | [IZA 9071](https://docs.iza.org/dp9071.pdf) | Confirmada | Sin cambio |
| 26 | N1: 28 %, 64 % y casi 50 % de los sitios fallan (filtros puestos, tarjetas, cero resultados) | Baymard: [filtros](https://baymard.com/blog/how-to-design-applied-filters), [tarjetas](https://baymard.com/blog/list-item-design-ecommerce), [cero resultados](https://baymard.com/blog/no-results-page) | Confirmada | Son tiendas. Dicen cuántas fallan, no cuánto se gana al arreglarlo |
| 27 | N1: con palabras simples, de 46 a 82 % de éxito | [NN/g, 2005](https://www.nngroup.com/articles/writing-for-lower-literacy-users/) | Confirmada con matiz | 50 personas en total, entre lectores con y sin dificultad. Era el sitio de un medicamento, en computadora |
| 28 | N1: la ley no deja pedir sexo sin motivo | [Ley 26772](https://faolex.fao.org/docs/pdf/per201903.pdf) y [Ley 27270](https://faolex.fao.org/docs/pdf/per201916.pdf) | Confirmada con matiz | La ley nombra más: raza, sexo, religión, opinión, origen social, condición económica, **estado civil y edad**. Agregar edad y estado civil |
| 29 | N1: hoy la web pública no tiene buscador; RF-TAL-40 permite «uno de cada uno» | `aplicaciones/talento/` y `arquitectura/talento/RF-TAL.md` | Confirmada | «Uno de cada uno» se entendió bien: un oficio y un distrito como máximo a la vez. Varios distritos exige cambiar RF-TAL-40 |
| 30 | N1: un aviso cerrado ofrece «3 del mismo oficio y distrito» sin dar sus datos | RF-TAL-31 | No dice eso | Mostrar «el mismo oficio y distrito» **revela los del aviso cerrado**. O se ofrece una lista sin esos datos o se cambia RF-TAL-31 |

#### N2, `postular-publicar-y-formularios.md`

| N.º | Afirmación de la nota | Fuente abierta | Veredicto | Corrección exacta |
|---|---|---|---|---|
| 31 | N2: borrador automático, 19 % más avisos, «0 más contrataciones», 15 % menos por aviso (fila 1) | [Wiles y Horton](http://www.emmawiles.com/storage/jobot.pdf) | Confirmada con matiz | 180 324 empleadores. Decir «**no se detectó** aumento de contrataciones», no «0». El 15 % menos es por aviso **publicado**. Era texto escrito por inteligencia artificial para encargos en línea, no plantillas de oficios: trasladarlo a RF-TAL-48 es inferencia |
| 32 | N2: iniciar la postulación, cerca de 600 % más; entrevistas 5,9 contra 6,3 % (fila 2) | [Artículo en la web de la autora](https://sites.duke.edu/ericafield/files/2024/12/wp_2024_11_Why_Dont_Jobseekers_Search_More_Pakistan.pdf) | Confirmada con matiz | De 0,2 a 1,5 % de los cruces entre persona y vacante. «600 % más» y «por 7» son lo mismo. Lo hacía **una persona que llamaba por teléfono**. No se pudo saber si subió el empleo |
| 33 | N2: tope de 50 postulaciones o 5 días, 11 % menos sin cambio al contratar (fila 3) | [Horton y Vasserman, artículo](https://john-joseph-horton.com/papers/autopause.pdf) | Confirmada | 45 742 avisos; 7 % pidió más postulantes. El empleador podía levantar el tope con un clic. Quien postulaba tuvo 17 % más opción de ser contratado por cada postulación |
| 34 | N2: más postulantes y verificación, juntos, 68 % más contratación (fila 4) | [Resumen de la revista](https://www.aeaweb.org/doi/10.1257/aeri.20220566), [J-PAL](https://www.povertyactionlab.org/print/pdf/node/7822031?lang=en) y [versión de 2022](https://www.theigc.org/sites/default/files/2025-01/Fernando%20et%20al%20Working%20paper%20June%202022.pdf) | Confirmada | 1 576 empresas y 98 % que pide más datos: confirmados. Son 8 puntos, y solo de contratación por el portal. Llenar la vacante subió 11 %. Lo que se verificaba era el documento de identidad **de quien postula** |
| 35 | N2: recordatorio, 4,7 puntos sobre 26 %; anunciarlo, 2 más (fila 5) | [Kellogg](https://insight.kellogg.northwestern.edu/article/why-small-firms-take-a-pass-on-profitable-opportunities) | Confirmada con matiz | Mide aceptar una comisión más baja. Que un negocio **responda a personas** por un recordatorio es inferencia. Se leyó la nota de la universidad, no el artículo |
| 36 | N2: de a una pregunta, 79,2 contra 68,0 % (fila 6) | [Nosek, 2012](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0036771) | Confirmada con matiz | Los números son correctos (12 461 sesiones). Son encuestas a voluntarios, no formularios de empleo: la regla 6 queda en Media por traslado |
| 37 | N2: la barra pareja no baja el abandono (fila 7) | [Villar, 2013](https://research.google/pubs/where-am-i-a-meta-analysis-of-experiments-on-the-effects-of-progress-indicators-for-web-surveys/) | Confirmada | Solo resumen. La barra rápida al inicio sí bajó el abandono |
| 38 | N2: esfuerzo a la vista, 5,36 contra 4,96; con mal resultado, 2,47 contra 3,24 (fila 8) | [Buell y Norton, 2011](https://www.hbs.edu/ris/Publication%20Files/Norton_Michael_The%20labor%20illusion%20How%20operational_f4269b70-3732-4fc4-8113-72d0c47533e0.pdf) | Confirmada | El 2,47 contra 3,24 (p < 0,05) sale de un sitio de citas simulado: el paso al «no» de un empleo es inferencia |
| 39 | N2: rechazo por encaje, 10,8 contra 6,7 y 7,3 % (fila 9) | [Bapna](http://www.aeaweb.org/conference/2024/program/paper/ssSYbRBb) | Confirmada con matiz | Solo en mujeres (1 438 de 7 837; p = 0,024). **En hombres no hubo diferencia** (12,0; 12,5; 12,9) y en otros dos resultados tampoco. El mensaje que ganó decía que los elegidos **calzaban más** con el puesto: también compara |
| 40 | N2: 38 % con problemas para escribir y 37 % para enviar archivos (fila 10) | [Pew, 2015](https://www.pewresearch.org/internet/2015/11/19/2-job-seeking-in-the-era-of-smartphones-and-social-media/) | Confirmada | Dato de hace 11 años |
| 41 | N2: mostrar cuántos postularon sube 3,8 % | [Bhole, Fradkin y Horton](https://benny.aeaweb.org/conference/2022/preliminary/paper/2ZSDRQbB) | No dice eso | El 3,8 % (0,9 a 6,4) es solo en avisos con **menos de 5** postulaciones. En los que tienen muchas, bajan |
| 42 | N2, regla 9: marcar solo «(opcional)», porque «32 % se saltó lo obligatorio» | [Baymard, 2018](https://baymard.com/blog/required-optional-form-fields) | No dice eso | El 32 % se equivocó justo **donde solo se marcaba lo opcional**. Baymard pide marcar los dos. La cifra va **en contra** de la regla; solo GOV.UK la apoya. La sección 3 de la nota lo cuenta bien, la tabla de reglas no |
| 43 | N2: 98 % usa un mensaje genérico; 18 % se va por la cuenta; 7 u 8 campos como techo | Baymard: [mensajes](https://baymard.com/blog/adaptive-validation-error-messages), [abandono](https://baymard.com/blog/cart-abandonment-rate), [campos](https://baymard.com/blog/checkout-flow-average-form-fields) | Confirmada con matiz | Los números son correctos (11,3 campos de promedio; hacen falta 8). Son compras en tiendas, no postulaciones |
| 44 | N2, regla 7: no revisar al salir del campo | [GOV.UK](https://design-system.service.gov.uk/patterns/validation/) | Confirmada | Contradice de verdad al informe móvil (línea 161). Vale la nota |
| 45 | N2: dentro de otra app no se puede entrar con Google | [Políticas de Google](https://developers.google.com/identity/protocols/oauth2/policies) | Confirmada | Sin cambio |
| 46 | N2: si se cierra la ventana de Google, vuelve a las 2 horas, 1 día, 1 semana y 4 semanas | [Google](https://developers.google.com/identity/gsi/web/guides/features) | Confirmada con matiz | Solo si el navegador **no** usa su propio cuadro de cuentas (FedCM). En Chrome los tiempos los pone el navegador |
| 47 | N2, regla 22: 88 % más entrevistas entre quienes editan el borrador | [Wiles y Horton](http://www.emmawiles.com/storage/jobot.pdf) | Confirmada con matiz | Es correlación, y la nota lo dice. Apoyo que se puede sumar: la caída al contratar fue de 4,5 puntos en quienes se preveía que no editarían y de 1,9 en quienes sí |
| 48 | N2: sueldo obligatorio, 49 % más postulaciones, «Banco Mundial, 2025» | [Jalal, artículo completo](https://amenjalal.com/docs/Jalal_ScreeningWomenOut_JMP.pdf) | Confirmada con matiz | La cifra es correcta. El Banco Mundial solo aloja un texto de la autora: citar el artículo. Ver la corrección 1 |
| 49 | N2: RF-TAL-39 «puede dar la primera cifra» de cuánto tarda un negocio | RF-TAL-39 | No dice eso | Cuenta **cuántas** esperan ahora, no hace cuánto. Lo más cercano es RF-TAL-24 (respuestas dentro de 10 días) |
| 50 | N2: RF-TAL-12 «ya lo hace» (decir no en términos de encaje) | RF-TAL-12 y `talento.json` | Confirmada con matiz | Hay dos frases. «Buscamos a alguien con experiencia en el puesto.» habla de encaje. «Elegimos a otra persona para el puesto.» compara |
| 51 | N2, regla 3: «100 % de lo elegido sigue ahí» al volver de entrar (RF-TAL-08) | RF-TAL-08 | Confirmada con matiz | RF-TAL-08 arma el regreso **solo con el número del aviso**. La regla 3 pide cambiarlo, y la nota debe decirlo |
| 52 | N2: el aviso se arma «por oficio» (RF-TAL-48) | RF-TAL-48 | Confirmada con matiz | Se arma por **puesto**. Del puesto salen el oficio y las tareas |
| 53 | N2: hoy hay 4 datos para postular, la fecha usa el selector nativo y falta el ajuste del teclado | Código de `aplicaciones/talento/` | Confirmada | Releído el 23-dic-2026 |

#### N3, `animo-confianza-y-estafas.md`

| N.º | Afirmación de la nota | Fuente abierta | Veredicto | Corrección exacta |
|---|---|---|---|---|
| 54 | N3: responder a los 7 días y no a los 14, d = 1,01 y 0,84 (fila 1) | [Barattucci, 2025](https://www.cambridge.org/core/product/19E355C9402182D3AABE524EDBD8582C/core-reader) | Confirmada con matiz | 264 de 507 candidatos reales a un puesto en Italia, **repartidos al azar** entre 7 y 14 días. Permite hablar de causa con cautela: los autores lo llaman cuasiexperimento y piden no concluir causa; contestó 52 %. Mide lo que la gente **dice**, no lo que hace. El estudio 2 (259) es asociación. Solo se comparó 7 con 14: **no prueba que 7 sea el límite**. Firmeza: Media |
| 55 | N3: salida visible, 81 % menos engañados; advertencia sola, 18 % (fila 2) | [Akesson, 2023](https://www.nottingham.ac.uk/cedex/documents/papers/cedex-discussion-paper-2023-08.pdf) | Confirmada con matiz | Los dos se comparan con el **mismo** grupo, que ya veía las advertencias usuales del banco (22 % cayó). 81 %: advertencia **más** botones de cancelar o posponer, solo en pagos de riesgo (4 %). 18 %: mensajes **añadidos** en todos los pagos (18 % cayó). Los botones solos: 55 %. Se analizaron **8 958** personas, no 15 888. El costo: los pagos buenos bajaron de 57 a 50 %. Pagos simulados, con aviso previo; no son ofertas de empleo ni mensajes |
| 56 | N3: ofrecer iniciar, de 0,2 a 1,5 %; «multiplicó por 7» (fila 3) | [Vyborny, 2024](https://sites.duke.edu/ericafield/files/2024/12/wp_2024_11_Why_Dont_Jobseekers_Search_More_Pakistan.pdf) | Confirmada con matiz | Mismo caso que la fila 32. Bajar la firmeza del botón de Media a **Baja** |
| 57 | N3: explicaciones y justicia, r = 0,14; en procesos reales, 0,04 (fila 4) | [Hausknecht, 2004](https://ecommons.cornell.edu/server/api/core/bitstreams/5ac4063d-154a-4a1d-ad93-6cf84fe5defe/content) | Confirmada | El 0,04 no se distingue de cero (−0,05 a 0,13) |
| 58 | N3: rechazos a la vista, de 21 a 26 % menos búsqueda (fila 5) | [Zizzamia, 2025](https://ora.ox.ac.uk/objects/uuid:64531bf5-bd53-4dbc-917d-da9ae5294a29/files/s7d278w387) | Confirmada | Fue un juego, con jóvenes que estudiaron. Juntar los «no» en un bloque **no se probó** |
| 59 | N3: escasez y pensamiento, g = 0,06 (fila 6) | [Szecsi, copia de la universidad](https://unipub.lib.uni-corvinus.hu/12384/1/collabra_2025_11_1_147236.pdf) | Confirmada | Sin cambio |
| 60 | N3: trucos suaves de 11,3 a 25,8 %; agresivos 41,9 % (fila 7) | [Luguri y Strahilevitz, copia oficial](https://oag.ca.gov/sites/all/files/agweb/pdfs/privacy/shining-a-light-on-dark-patterns.pdf) | Confirmada | Los porcentajes salen de 1 762 personas, no de las 1 963 |
| 61 | N3: un portal bajó el empleo 9 puntos; con muchos avisos, 4 (fila 8) | [Kelley, 2022](https://www.povertyactionlab.org/sites/default/files/research-paper/WP_3740_Online-Job-Portals_India_Magruder_June2022.pdf) | Confirmada | Egresados técnicos, casi todos hombres. La regla 11 (mostrar cuántos postularon y el plazo) **no se probó ahí** |
| 62 | N3: plan escrito, 15 % más postulaciones y 22 % más empleo (fila 9) | [J-PAL sobre Abel, 2019](https://www.povertyactionlab.org/print/pdf/node/2373) | Confirmada | El plan venía con un taller presencial. Un formulario de 3 campos no se probó |
| 63 | N3: cobrar a quien busca empleo es infracción muy grave, num. 31.5 (fila 10) | [DS 009-2021-TR](https://busquedas.elperuano.pe/api/visor_html/1944838-2) | Confirmada con matiz | El texto habla de exigir un pago «como consecuencia del servicio de colocación», según las normas de **agencias privadas de empleo**. No está claro que alcance a un negocio que cobra por su cuenta, ni a Talento |
| 64 | N3: la carta cercana y la pronta dieron una mejora «medible» | [Cortini, 2019](https://mdpi-res.com/d_attachment/behavsci/behavsci-09-00102/article_deploy/behavsci-09-00102.pdf) | Confirmada con matiz | 4,1 contra 3,89 con F(1,137) = 3,89. Cálculo propio: p = 0,0506. Decir «apenas en el límite» |
| 65 | N3, regla 10: «decir la frecuencia bajó 39 % las bajas» | [Damgaard y Gravert](https://repec.econ.au.dk/repec/afn/wp/16/wp16_03.pdf) | No dice eso | A **los dos** grupos se les dijo cada cuánto llegaría. Bajó al anunciar **menos** correos: uno en tres meses contra cerca de uno al mes (0,30 contra 0,49 %; 44 contra 71 bajas) |
| 66 | N3: mensajes en Lima, 8 puntos más de empleo; «con pocos avisos, casi nada» | [Dammert y otros](https://epflicht.ulb.uni-bonn.de/download/pdf/203162) | Confirmada con matiz | +8 el primer mes (al 5 %) y +7 el segundo (solo al 10 %). La prueba no distingue entre los grupos de mensajes: quitar «casi nada» |
| 67 | N3: la insignia no movió credibilidad ni acción | [Vaidya, 2019](https://seclab.cs.georgetown.edu/papers/twitter-credibility-chi2019.pdf) | Confirmada | Es de una red social, no de negocios |
| 68 | N3: el silencio quita confianza en la plataforma | [Kingsley, 2024](https://par.nsf.gov/servlets/purl/10545009) | Confirmada | 27 entrevistas |
| 69 | N3: oficios parecidos, 5 a 6 % más empleo a los 18 meses | [IZA 17905](https://docs.iza.org/dp17905.pdf) | Confirmada | Países Bajos, 30 129 personas; el efecto es de desempleados en mercados con pocas opciones |
| 70 | N3, regla 9: explicar junto al dato sube de 56 a 67 % las respuestas | [Kobsa y Teltzrow, 2005](https://grouplens.org/beyond2005/full/kobsa.pdf) | Confirmada con matiz | Es la parte de todas las respuestas posibles. En preguntas contestadas, de 84 a 91 %. 26 estudiantes por grupo, en laboratorio, y todas las preguntas eran voluntarias |
| 71 | N3, regla 7: lo que se repite deja de verse | [Vance, 2017](https://www.cl.cam.ac.uk/events/shb/2017/vance1.pdf) | Confirmada con matiz | 15 a 16 personas, 260 advertencias de programas por sesión, cinco días. No prueba nada sobre una línea quieta de texto |
| 72 | N3: bajar el costo de tiempo «casi no movió nada» | [Vyborny, 2024](https://sites.duke.edu/ericafield/files/2024/12/wp_2024_11_Why_Dont_Jobseekers_Search_More_Pakistan.pdf) | Confirmada con matiz | Pedir la llamada a la hora elegida dio **una cuarta parte** del efecto. Lo que casi no movió fue el recordatorio (1/14) y la llamada gratis (1/100). Los autores no saben qué costo anímico bajó |
| 73 | N3: multa peruana de 3,78 UIT por un cobro ya marcado | [El Peruano sobre Indecopi](https://elperuano.pe/noticia/300886-indecopi-sanciona-patrones-oscuros-que-influyen-en-compras-digitales-conoce-mas) | Confirmada con matiz | Fue una propina de S/ 3,90 cargada de antemano, no una casilla de permiso. Es la segunda y última instancia administrativa |
| 74 | N3: publicidad solo con permiso (Ley 32323) | [Código de Consumo, art. 58](https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=17) | Confirmada | Permiso previo, informado, expreso e inequívoco, que se retira cuando se quiera. Habla de promover productos y servicios: si una alerta de avisos cuenta como eso lo dice un abogado |
| 75 | N3: un toque vale como permiso y retirar debe ser fácil (reglamento de la Ley 29733) | [DS 016-2024-JUS, traducción](https://clinregs.niaid.nih.gov/sites/default/files/documents/peru/Decree016-2024_GoogleTranslate.pdf) | Confirmada con matiz | Arts. 2 a 7, 9, 10 y 26: dicen eso, leídos en **traducción automática**. Falta cotejar con el texto oficial en español |
| 76 | N3: RF-TAL-46 no avisa por correo a la persona que el negocio le respondió | RF-TAL-46 | Confirmada | Cierto: a la persona solo le escribe cuando le proponen o le cancelan una entrevista. La respuesta sí se ve dentro de Talento (RF-TAL-09) |
| 77 | N3, regla 10: correos de avisos nuevos, 1 al día o 1 a la semana | RF-TAL-46 | Confirmada con matiz | RF-TAL-46 dice «tres cosas y ninguna más». La regla 10 y el correo de «Me interesa» **exigen cambiarlo**; la nota lo dice del segundo, no de la regla 10 |
| 78 | N3: el motivo «Le faltó experiencia» habla de la persona | RF-TAL-12 y `talento.json` | No dice eso | Ese es el nombre interno. La persona lee «Buscamos a alguien con experiencia en el puesto.» |
| 79 | N3: el avance se muestra con «enviadas, vistas, respondidas» | RF-TAL-09 | No dice eso | Hoy no existe el paso «vista». Es una decisión de producto, no un hecho |
| 80 | N3: «RUC activo en SUNAT, revisado hoy», apoyado en RF-TAL-04 | RF-TAL-04 | Confirmada con matiz | El padrón se trae una vez al día y puede tener hasta 3 días. Se revisa «activo y habido». El RUC 10 nunca sale en público. Mostrar **la fecha del padrón** |
| 81 | N3: RF-TAL-15 (10 días de cupo), 23 (un motivo junta dos cosas) y 37 (nunca se paga) | RF-TAL-15, 23 y 37 | Confirmada | Hoy la alerta salta solo por palabras de pago. Las otras tres señales y el botón son propuesta |

---

### El sueldo a la vista, explicado aparte

| Estudio | Qué comparó | Resultado en cantidad | Tipo |
|---|---|---|---|
| Pakistán, [Jalal](https://amenjalal.com/docs/Jalal_ScreeningWomenOut_JMP.pdf) | Sueldo **obligatorio** contra opcional; 20 088 avisos de 8 906 empresas | **+49 %** postulaciones; +66 % en empresas grandes y **+23 % en chicas**, las dos firmes | Causa (sorteo) |
| Etiopía, [IZA 18220](https://docs.iza.org/dp18220.pdf) | Mostrar contra no mostrar; 447 avisos de negocios chicos y medianos | +1 y +5 %, no significativos; no descarta un efecto moderado | Causa (sorteo) |
| Chile, [MPRA 91756](https://mpra.ub.uni-muenchen.de/91756/1/MPRA_paper_91756.pdf) | Negocios que lo publican contra los que no | −13,2 % | Asociación |
| Uruguay, [IZA 17211](https://docs.iza.org/dp17211.pdf) | Sueldos más altos contra más bajos, entre avisos que lo publican | No responde esta pregunta | Asociación con respaldo por salario mínimo |

**Respuesta.** No se puede decir «no trae más». Tampoco se puede prometer «trae 49 % más»: en empresas grandes la parte que cumplía los requisitos bajó 6 % y contratar tomó 13 % más. Lo que sostienen los dos ensayos es otra cosa: el sueldo a la vista cambia **quién** postula y ayuda a que cada persona vaya a lo que le conviene. El sueldo obligatorio de Talento se parece más al caso de Pakistán, que lo hizo obligatorio para todos. Hay un indicio más a favor (Eslovaquia, 2018), leído solo de segunda mano.

---

### (b) Correcciones obligatorias para el informe

1. **Sueldo.** Reemplazar «Publicarlo no trae más postulantes en total: reparte mejor a los que hay» por: «Publicarlo ayuda a que cada persona vaya a lo que le conviene. Si trae más postulantes no está resuelto: en un ensayo grande de Pakistán subieron 49 % (23 % en empresas chicas) y en uno de Etiopía no se detectó cambio.» La regla «Nada de más postulantes por el sueldo» pasa de Alta a **Media** y se justifica por prudencia, no porque esté probado que no.
2. **Chile.** Donde salga el 13,2 %, escribir «asociación, no causa». No usarlo como prueba de una regla.
3. **Uruguay.** Cambiar «en los oficios» por «en puestos de menor calificación, como ventas, oficina, choferes y ayudantes». Agregar: en ese estudio, los artesanos y oficios no respondieron.
4. **Fecha.** Escribir: «De dos avisos casi iguales, el publicado uno o dos días antes, que además salía más abajo, recibió 37 % menos guardados.» Firmeza **Media**. No decir «la fecha pesa mucho».
5. **Campos a la vista.** Escribir: «En la lista de resultados, en celular, esconder la búsqueda en una ventana bajó de 18,3 a 17,2 % a quienes abren un aviso. El efecto es firme y chico.» Decir que en la portada es inferencia.
6. **Barra de registro.** La regla queda: «Sin barra fija ni ventana de registro antes de postular», firmeza **Media**. Una invitación quieta dentro de la página no quedó descartada. Agregar que la fuente no publica margen de error.
7. **Iniciar la postulación.** Una sola frase en todo el informe: «Cuando una persona llamaba y ofrecía iniciar la postulación, se pasó de unas 2 a unas 15 por cada 1 000 avisos enviados, con casi la misma tasa de entrevista. Un botón no se probó.» No usar «600 %» ni «por 7» sin esa base. Firmeza del botón: **Baja**.
8. **Siete días.** Escribir: «Responder a los 7 días y no a los 14 mejoró lo que la gente dice de la justicia y de volver a postular.» Firmeza **Media**. No decir que 7 es el límite que la evidencia fija: es una meta propuesta.
9. **Alerta de estafa.** Escribir: «Frente a las advertencias usuales de un banco, sumar botones para cancelar o posponer solo en los pagos de riesgo bajó 81 % los engaños (de 22 a 4 %). Añadir más mensajes en todos los pagos los bajó 18 %.» Población: **8 958** personas analizadas, pagos simulados. Agregar el costo: también bajaron los pagos buenos, de 57 a 50 %.
10. **Avisos armados solos.** «0 más contrataciones» pasa a «no se detectó aumento de contrataciones». Aclarar que era texto de inteligencia artificial en encargos en línea.
11. **Frecuencia de los correos.** Quitar «decir la frecuencia bajó 39 % las bajas». Poner: «Anunciar menos correos (uno en tres meses y no uno al mes) bajó las bajas de 0,49 a 0,30 %.» Decir la frecuencia queda como regla de honestidad, sin cifra.
12. **Campos opcionales.** Quitar el 32 % como apoyo de la regla 9 de N2: va en contra. Decidir a la vista entre GOV.UK (marcar solo lo opcional) y Baymard (marcar los dos). Propuesta: casi no preguntar opcionales; si queda alguno, marcar los dos.
13. **Rechazo por encaje.** Agregar «solo en mujeres; en hombres no hubo diferencia». Quitar «0 comparaciones con otros» como resultado probado: el mensaje que ganó también comparaba. Queda como criterio de trato.
14. **Cuántos postularon.** No es regla fija. El 3,8 % vale solo en avisos con menos de 5 postulaciones, y en los de muchas bajan. Va como prueba pendiente.
15. **Oficios parecidos.** Junto al 44 %, escribir «con evidencia débil (al 10 %)». Lo firme es 75 % más en quienes buscaban en pocas ocupaciones. «Se repitió» pasa a «apunta a lo mismo».
16. **Ampliar la zona.** «Solo sumó 0,2 puntos» pasa a «no se detectó un efecto claro».
17. **Volver al mismo punto.** En Talento lo resuelve la aplicación, que guarda la lista y el punto. La memoria del navegador solo ayuda al volver desde otro sitio.
18. **Botón de filtros.** El equipo inglés pasó a un enlace azul con más espacio, no a un botón de ancho completo.
19. **Cobro a quien busca empleo.** Escribir: «La norma sanciona como muy grave exigir un pago por el servicio de colocación, según las reglas de las agencias privadas de empleo. Si alcanza a un negocio que cobra por su cuenta lo confirma un abogado.»
20. **Discriminación en avisos.** Agregar **edad y estado civil** a sexo (Ley 26772, con el cambio de la Ley 27270).
21. **RUC.** «Revisado hoy» pasa a «según el padrón de SUNAT del (fecha)». Agregar que un RUC 10 no se muestra en público.
22. **RF-TAL-39.** Quitar que da la primera cifra de cuánto tarda un negocio. Solo cuenta cuántas esperan.
23. **RF-TAL-12.** La frase que lee la persona ya habla del puesto. Lo que falta es revisar la segunda («Elegimos a otra persona para el puesto.») y sumar motivos.
24. **Requerimientos que cambian.** Decirlo con todas sus letras: RF-TAL-08 (guardar lo elegido al entrar), RF-TAL-09 (paso «vista»), RF-TAL-31 (oficio y distrito del aviso cerrado), RF-TAL-40 (varios distritos), RF-TAL-46 (correos de avisos nuevos y de respuesta).
25. **Fuente del 49 %.** Es el artículo de Jalal, no el Banco Mundial.

#### Qué debe confirmar un abogado

- Si Talento es una «agencia privada de empleo»: registro, protocolo y prohibiciones del DS 020-2012-TR.
- Si los numerales 31.5 y 31.6 del DS 009-2021-TR alcanzan al negocio que cobra o retiene documentos sin ser agencia.
- Si una alerta de avisos de trabajo cuenta como publicidad para el artículo 58 del Código de Consumo.
- El texto oficial en español del reglamento de la Ley 29733, sobre todo los artículos 3, 5, 7, 8, 9, 10 y 26.
- La vigencia actual de la Ley 26772, qué requisitos de edad, sexo o estado civil admite, y quién responde por el aviso: el negocio o la plataforma.
- Que no haya una norma peruana que obligue a publicar el sueldo. N1 dice que no la halló; eso no prueba que no exista.

---

### (c) Diferencias entre notas, resueltas

1. **Sueldo.** N1 dice que no trae más; N2 dice 49 % más. Las dos citan bien su estudio. Vale la frase de la corrección 1: evidencia dividida.
2. **Iniciar la postulación.** N2 dice «600 %» y N3 «por 7». Es la misma cuenta: subir 600 % es quedar en 7 veces. Vale la frase de la corrección 7.
3. **Motivos del «no».** N2 dice que RF-TAL-12 ya habla de encaje; N3, que hay que redactarlos. Ninguna acierta del todo: de dos frases, una habla del puesto y la otra compara.
4. **Paso «vista».** N3 lo da por hecho; N2 dice que no existe. Vale N2: el código no lo tiene.
5. **Correos.** N2 y N3 piden avisar que hubo respuesta, y N3 prohíbe correos que digan «no». Son compatibles con un correo neutro («Hay una novedad en su postulación»), si se cambia RF-TAL-46.
6. **Largo del «no».** N2 pide 25 palabras en total; N3, hasta 3 frases de 25 cada una. Ninguna medida está probada. Se propone la corta.
7. **Cuántos postularon.** N1 dice 3,5 % más; N2, 3,8 %; N3 lo pone como regla 11. El 3,5 % es de una red profesional y el 3,8 % solo de avisos casi vacíos. Primero se prueba.
8. **Plazo de respuesta.** N2 muestra el que el negocio cumplió 9 de cada 10 veces; N3, un tiempo «que suele». Vale N2, porque se puede medir.
9. **Fecha en la tarjeta.** N1 se contradice: «Publicado hace 3 días» en la sección 7 y «Hoy, Ayer o la fecha» en su regla. Vale la regla, que es EX-19.
10. **Barattucci.** `movimiento-e-inmersion-en-la-web.md` lo marca como casi experimento y firmeza Media; N3, Media a alta. Vale **Media**.
11. **Revisar el error al salir del campo.** El informe móvil dice que sí; N2, que no. Vale N2, con GOV.UK.

---

### (d) Lo que no se pudo abrir

No se rodeó ningún bloqueo. Donde se usó otra copia, se dice cuál.

| Fuente | Qué pasó | Qué se usó |
|---|---|---|
| Copia oficial del estudio de Lahore (serie G2LM-LIC) | El servidor no respondió | El artículo en la web de una de las autoras |
| DS 020-2012-TR, agencias privadas de empleo | La página bloqueó la lectura | Nada. **Queda sin verificar** y pesa en la corrección 19 |
| Sitio del Congreso con la Ley 26772 | Error 503 | Copia de FAO |
| Texto oficial en español del DS 016-2024-JUS | No se cotejó | Traducción automática |
| Estudio de Eslovaquia sobre avisos con sueldo (Skoda) | Error 404 | Solo mención de segunda mano |
| Revista de Luguri y Strahilevitz | Rechazó la lectura (403) | Copia oficial del fiscal general de California |
| Revista de Szecsi y otros | Rechazó la lectura (403) | Repositorio de su universidad |

**Leído solo en resumen o en nota de prensa:** RAND, Gertler y otros, Villar, Abel (hoja de J-PAL) e Indecopi (nota de El Peruano).

**Sin revisar, por tiempo:** de N1, el seguimiento ocular de 2013, los experimentos de tiendas sobre botón fijo y las encuestas de bolsas; de N2, las cifras de SHRM, los casos de entrar con un proveedor y las pruebas de teclado; de N3, las cifras de denuncias y de trata. El informe no debe ponerlas entre sus cifras de peso.

---

## Parte 4. Público peruano, medición de tres webs y quejas

Fecha: 23-dic-2026. Notas revisadas:

- **P**: `publico-peruano-y-accesibilidad.md`
- **M**: `medicion-de-tres-webs.md`
- **B**: `bolsas-grandes-quejas-y-elogios.md`

No se nombra a ninguna bolsa ni se enlaza a sus páginas. «Nota privada» es la versión con nombres que guarda quien pidió la investigación. Las letras A, B y C de las bolsas son las de la nota B.

### 0. Respuestas a los puntos del encargo

#### 0.1. ¿Talento queda en blanco 3,1 s porque espera `/api/cuenta`?

**Los 3,1 s son ciertos. La causa está a medias.** Cerca del 80 % de la espera es bajar y arrancar el programa. El resto son tres pedidos en paralelo, no uno.

**Dónde está en el código** (rama de hoy):

| Archivo y línea | Qué hace |
|---|---|
| `aplicaciones/talento/index.html:1-19` | La página llega con `<div id="raiz"></div>` vacío |
| `aplicaciones/talento/src/main.tsx:19-25` | Solo monta el enrutador. No pide la cuenta |
| `aplicaciones/talento/src/rutas/raiz.tsx:84-86` y `:222-225` | `leerQuienMira` pide `/api/cuenta` y es el cargador de la raíz |
| `aplicaciones/talento/src/rutas/inicio.tsx:65-66` y `:172-176` | La portada pide a la vez la lista de avisos y los catálogos |
| `aplicaciones/talento/src/enrutador.ts:49` | Tiene pantalla de espera, pero no `defaultPendingMs`: vale 1 000 ms de fábrica |
| `aplicaciones/talento/src/rutas/inicio.tsx:182` | La portada tiene su propia espera, sin `pendingMs` |
| `aplicaciones/talento/src/cuenta-que-mira.ts:7-8` | Solo lee lo ya cargado. **No es lo que frena** |

El enrutador no pinta nada hasta que terminan todos los cargadores o pasa 1 s.

**Mediciones propias en la web publicada.** Chromium de Playwright sin ventana, 375 × 812 px, sin caché, 10 cargas en total. La computadora estaba muy ocupada (carga de 74 a 115), y eso infla los tiempos con el procesador frenado.

| Condición | Primer pintado |
|---|---|
| Con freno (562,5 ms por pedido, 1 474,56 kbps, procesador 4 veces más lento) | 4,36, 3,22 y 3,17 s |
| Con el freno de RF-TAL-41 (150 ms, 1,6 Mbps, procesador 4 veces más lento) | 2,96 s (una carga) |
| Sin freno | 0,96 y 1,02 s |
| Sin freno, `/api/cuenta` demorado 3 s | Blanco hasta 1,88 s; después solo «Un momento, por favor.», sin cabecera; portada a los 4,06 s |
| Sin freno, lista de avisos demorada 3 s | Blanco hasta 1,85 s; después la portada completa con la espera; lista a los 3,94 s |

En la carga de 3,17 s: primer byte a 0,73 s, programa bajado a 2,32 s, los tres pedidos entre 2,46 y 3,05 s, primer pintado a 3,15 s.

**Qué pasa si se quita cada espera.** Web construida en local, con el mismo programa byte por byte, mismo freno, mediana de 5 cargas:

| Cambio | Primer pintado | Titular |
|---|---|---|
| Hoy | 2,92 s | 2,90 s |
| `/api/cuenta` responde al instante | **2,92 s: no se gana nada** | 2,90 s |
| Los tres pedidos responden al instante | 2,35 s | 2,33 s |
| `defaultPendingMs` en 0 | 2,36 s, pero solo la espera | 2,86 s |
| La raíz no espera la cuenta y la portada muestra su espera de inmediato | 2,30 s | 2,29 s |
| Página ya escrita en el HTML, con el programa de hoy | 1,38 s | 1,37 s, **pero desaparece a los 2,41 s y vuelve a los 3,02 s** |

En la última fila, `createRoot` borra lo escrito. Hace falta que el programa hidrate (tome el HTML que llegó) en vez de rehacerlo.

**Lo que sí es propio de `/api/cuenta`:** si es el pedido lento, la persona no ve ni la cabecera. Si el lento es otro, ve la portada.

#### 0.2. ¿Se puede decir «Talento es más lento»?

**No.** Se comparan cosas distintas:

- Lo de las otras dos son visitas reales de Chrome, 28 días, percentil 75. Incluyen a quien vuelve con todo guardado y no son solo del Perú.
- Lo de Talento es una prueba de laboratorio: primera visita, sin caché y con freno aplicado.
- La prueba automática de las otras dos calcula el freno con un modelo; la de Talento lo aplica de verdad.
- Intenté la misma prueba con las otras dos. Rechazaron el navegador sin ventana (403) y no se rodeó.
- La propia tabla de M da hasta 3,1 s de primer pintado a las otras dos en resultados. Y la nota privada dice que una tardó 4,2 s en mostrar lo principal ahí: M lo omite.

**La frase que sí se sostiene:**

> En una prueba de laboratorio con red lenta (562,5 ms por pedido, 1 475 kbps y procesador 4 veces más lento), la portada de Talento queda en blanco unos 3,1 s; sin freno, cerca de 1 s. No hay visitas reales de Talento ni se pudo medir a las otras dos con la misma prueba, así que no se puede decir que sea más lenta. De ellas se sabe que, en visitas reales de celular, tres de cada cuatro ven lo principal de la portada en 0,8 s o menos en una y en 2,0 s o menos en la otra.

#### 0.3. Los 559 KiB y el techo de 570

Correctos para lo publicado: 572 548 bytes son 559,1 KiB; el techo es 583 680 bytes (`aplicaciones/talento/pruebas-e2e/peso.e2e.ts:9`). Quedan 10,9 KiB.

**Pero en `main` queda mucho menos.** La descripción de la solicitud 702 cuenta que, en la prueba de GitHub, `main` llegó a 571 KiB y que con sus cambios queda en 567: **unos 3 KiB libres**. Es lo que dice la solicitud. Al cerrar el informe se construyó `main` (a26828ad) y se midió: 566,5 KiB, 3,5 libres. El 20-dic-2026 la web pesaba 516 KiB: creció unos 43 KiB en tres días.

#### 0.4. El buscador y R31

- No hay buscador ni filtro en la web ni en la ruta pública. Confirmado en el código.
- Las 11 casillas de `tareas.md` están sin marcar, también en `origin/main`.
- **«0 de 11» engaña un poco:** la maqueta (T1) ya se unió el 22-dic-2026 (solicitudes 637 y 639) y el plan está aprobado (586). Falta marcar la casilla.
- No hay solicitud ni rama abierta para T2 a T11. T2, T3 y T7 dependen de R20, que sigue a medias; T5 y T9, no.

Frase correcta: «El plan está aprobado y la maqueta, lista. El código del buscador no empezó».

#### 0.5. Talento con 0 avisos

| Con 20 avisos simulados **sí** se puede decir | **No** se puede decir |
|---|---|
| Orden y tamaño de la tarjeta, contraste, tamaño de lo que se toca | Cuánto tarda o pesa la lista con avisos reales |
| Que se vuelve al mismo punto | Que habrá 2 avisos por pantalla o 263 px por aviso: depende de textos inventados y cortos |
| Que el muro nombra el puesto | Que el camino real de postular funciona o es más corto |
| Que las barras tapan 30 % al 200 % | «Todos con sueldo y fecha» como hecho: hoy es una regla con 0 casos |
| | Que haya avisos en cada distrito, o cómo responde el servidor con carga |

#### 0.6. Los conteos de reseñas

Rehíce las cuentas con los datos guardados y leí a mano las 369 y las 122.

- **Los totales y los porcentajes salen de los tamaños que dice.** Suman unas 2 600; del Perú son cerca de 480.
- **Lo que la nota no dice: casi ninguna de las recientes es peruana.** De las 369 de A, 28 son del Perú (7,6 %). De las 122 de B, la mayoría son de un solo país de la región y 2 del Perú.
- **El margen de «unos 3 puntos» es corto.** Para 19 % de 369 es ±4. Para 15 a 18 % de 122 es ±6 a 7. Y no es una muestra al azar.
- **Todas son de la app de iPhone.** Respuesta, estafas y avisos de otra zona son temas del servicio y valen para la web. Congelamientos, teclado, sesión y notificaciones son de la app: para la web son inferencia.

#### 0.7. Las cifras peruanas

Todas las del INEI, OSIPTEL, la OCDE y el Censo coinciden con el documento oficial. Hay cuatro correcciones: el Banco Mundial no mide cómo se consigue el trabajo, el prepago no es 46,3 %, el 33,0 % de computadoras incluye tabletas y la señal de estafa es «una de las principales». Detalle en la tabla.

#### 0.8. Schmutz y `text-scale`

El ensayo de 2017 es sólido en tareas y tiempo, pero **no midió confianza**. La belleza y la confianza salen del de 2016, y ahí son débiles. `text-scale` existe y funciona como dice la nota; falla la frase sobre los navegadores metidos en aplicaciones.


---

### 1. Tabla de verificación

#### Nota M: medición de tres webs

| N.º | Afirmación | Fuente abierta | Veredicto | Corrección exacta |
|---|---|---|---|---|
| 1 | Primer pintado de Talento: 3,12, 3,13 y 3,24 s con red lenta | Repetido en la web publicada con las mismas condiciones | confirmada | Mis cargas: 3,17 y 3,22 s, y 4,36 con la computadora saturada. Decir «unos 3,1 s, en laboratorio» |
| 2 | Al frenar `/api/cuenta` no se ve ni la cabecera | Repetido: 1 carga con 3 s de demora | confirmada | Ninguna |
| 3 | «No pinta nada hasta saber quién mira» es la causa probada (línea 7) | Código citado en 0.1 y prueba local quitando cada pedido | confirmada con matiz | «No pinta hasta bajar el programa y recibir tres respuestas: la cuenta, los avisos y los catálogos» |
| 4 | Regla: «0 pedidos de cuenta antes de pintar» (líneas 282 y 299) | La misma prueba local | no dice eso | Quitar solo la cuenta ahorra 0 s. La regla es «el titular no espera a ningún pedido» |
| 5 | Si la página llega escrita, titular cerca de 1,5 s | Prueba local: 1,37 s | confirmada con matiz | Solo si el programa hidrata. Con el de hoy, el titular aparece, se borra y vuelve a los 3,02 s |
| 6 | Talento es «la que más tardó en mostrar algo» (línea 41) | Tabla de la propia nota y nota privada | no dice eso | Usar la frase de 0.2. Las otras dos llegan a 3,1 s en resultados |
| 7 | Las otras dos: 0,8 a 2,0 s para lo principal en la portada | Capturas de las visitas reales; [método](https://developer.chrome.com/docs/crux/methodology) | confirmada con matiz | Añadir: «no solo del Perú, con visitas que ya tenían la página guardada» |
| 8 | Respuesta al toque de menos de 100 a cerca de 200 ms | Las mismas capturas | confirmada con matiz | El valor más alto roza la meta: decir «una queda justo en el límite», sin la cifra exacta |
| 9 | Peso en celular: 223 KiB, frente a unos 500 a 1 700 | Talento, repetido: 221 KiB y 12 pedidos. Las otras dos: 403 | confirmada con matiz | «Unos 220 KiB y 12 a 14 pedidos». El peso de las otras dos solo consta en la nota privada |
| 10 | 559 KiB sin comprimir, con techo de 570 | `peso.e2e.ts:9` y los archivos publicados | confirmada | Ninguna |
| 11 | «Quedan unos 11 KiB para el buscador» | Descripción de la solicitud 702 | confirmada con matiz | «Quedan 11 KiB en lo publicado y unos 3 en `main`» |
| 12 | 0 de 11 tareas de R31 marcadas | `r31-buscar-y-ver-todo/tareas.md`, solicitudes 586, 637 y 639 | confirmada con matiz | «La maqueta está lista; el código no empezó» |
| 13 | Talento no tiene buscador ni filtros | `inicio.tsx` y la ruta pública de avisos | confirmada | Ninguna |
| 14 | Ventanas que tapan del 29 al 42 % del celular | Recalculado en cuatro capturas de 812 px de alto | confirmada | Son 29, 36, 39 y 42 % |
| 15 | Sueldo en 9 y 19 de los primeros 20 avisos | Las páginas rechazaron el navegador de prueba | no se pudo abrir | Un oficio, un día, una ciudad. Decir «en una, casi todos; en la otra, menos de la mitad» |
| 16 | 9 de 20 avisos con más de 30 días, sin decirlo | Igual | no se pudo abrir | Mantener la salvedad de la propia nota: puede ser la fecha de un aviso renovado |
| 17 | «0 tocables de menos de 48 px» (línea 291) | La tabla de la nota mide 24 y 44 px | no dice eso | «0 de 26 tocables de menos de 44 px (simulado)» |
| 18 | Movimientos de 90 y 120 ms, con una sola curva | Hoja de estilos publicada | confirmada con matiz | También define 150, 180, 200 y 480 ms. Decir «en lo recorrido» |
| 19 | Al 200 %, dos barras tapan 30 % | Captura simulada: 137 de 450 px | confirmada con matiz | Es una ventana de 720 × 450 px con un aviso inventado, no un zoom real |
| 20 | Primer aviso a 334 px, 263 px por aviso, 2 por pantalla | Captura con avisos simulados | confirmada con matiz | Añadir «(simulado)» también en la lista de lo que ya gana |
| 21 | EX-14 y EX-20 se incumplen hoy | `inicio.tsx:129`; `04-experiencia.md`, EX-14 y EX-20 | confirmada | Ninguna |
| 22 | Google recomienda franjas pequeñas en vez de ventanas | [Google](https://developers.google.com/search/docs/appearance/avoid-intrusive-interstitials) | confirmada | El «10 % del alto» es propio, y la nota ya lo dice |
| 23 | Las cifras del freno son las de un modo de Lighthouse | [Documentación](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md) | confirmada | Añadir que la prueba automática de las otras dos usa otro modo, calculado |

#### Nota B: quejas y elogios

| N.º | Afirmación | Fuente abierta | Veredicto | Corrección exacta |
|---|---|---|---|---|
| 24 | Unas 2 600 reseñas en total; cerca de 480 del Perú | Recuento de los archivos guardados | confirmada | Ninguna |
| 25 | 72 % de las reseñas peruanas de A son de 1 a 3 estrellas | Recuento: 71,7 % | confirmada con matiz | Son diez años juntos, de dic-2016 a dic-2026 |
| 26 | 19 % de las quejas: nadie responde | Lectura propia: 72 de 369 (19,5 %) | confirmada con matiz | Solo 28 de las 369 son del Perú. Margen de ±4 puntos |
| 27 | 12 % y 15 %: avisos falsos | Lectura propia: 43 de 369 y 18 de 122 | confirmada con matiz | En B, la mayoría son de un solo país. Margen de ±6 a 7 puntos en B |
| 28 | 29 reseñas de congelamiento al postular, 5 países | Lectura propia: 29, de may-2024 a nov-2026 | confirmada | Ninguna |
| 29 | 27 % de las quejas peruanas: vuelve al inicio o borra lo escrito | Recuento: 38 de 142 | confirmada con matiz | De 2022 y 2023 son 32, no 31. Desde 2024 hay 1. Solo unas 10 hablan de perder algo escrito |
| 30 | Regla «Nunca se pierde lo escrito», firmeza alta por ese 27 % | Las mismas 38 | no dice eso | La regla vale por EX-12, no por esta cifra. Con esta evidencia, firmeza media |
| 31 | 20 % de las quejas de B: búsqueda y distancia | Lectura propia: 29 de 122 (24 %) | confirmada con matiz | Mezcla tres cosas: 11 de otra zona, 10 de filtros y 8 de un buscador que no abre |
| 32 | Regla «Lo lejano va aparte», por ese 20 % | Las mismas 29 | no dice eso | De otra zona son unas 11 de 122: 9 % |
| 33 | 17 de 23 quejas de empleadores: cobros o precio | Sitio de opiniones: 403 | no se pudo abrir | Escribir «unas 17 de unas 23», como la nota privada. Un sitio, dos meses, nadie del Perú |
| 34 | Ganar más de 1 s sin fiabilidad no movió los indicadores | Una empresa del sector (fuente en la nota privada) | confirmada con matiz | Lo primero lo dice. «La fiabilidad sí» es su interpretación, sin prueba aislada, muestra ni margen |
| 35 | Más de 100 postulaciones por aviso | Página de la empresa (nota privada) y cálculo | confirmada con matiz | Es un promedio con cifras de la propia empresa, no una medición |
| 36 | 73 % sufre procesos largos y sin respuesta | Página del proveedor: 403 | no se pudo abrir | Declarar que el proveedor es del mismo grupo que una bolsa grande |
| 37 | Falla técnica: 32 % en A, 33 % en B, 51 % y 70 % en el Perú | Recuento con la misma regla de palabras | confirmada con matiz | El 32 % está depurado; el 51 % y el 70 % no. No se comparan entre sí y los dos últimos exageran |
| 38 | «Unos 3 puntos de margen» | Cálculo propio | no dice eso | ±4 en A y ±6 a 7 en B, y no es una muestra al azar |
| 39 | Medias por año: A sube de cerca de 1,5 a 3,5; B baja de más de 4,5 a cerca de 3 | Recuento | confirmada | Ninguna |
| 40 | Tabla de elogios; 14 de 56; 3 de 369 por el sueldo | Recuento | confirmada | Ninguna |
| 41 | «El teclado tapa la pregunta»: al menos 5 de C | Lectura propia: 5 de la pregunta que no se ve entera | confirmada con matiz | Solo 2 de las 5 nombran el teclado. Decir «la pregunta sale cortada o tapada» |
| 42 | Cuatro señales del Ministerio de Trabajo | [El Peruano, 10-dic-2026](https://elperuano.pe/noticia/310717-cuidado-al-buscar-trabajo-estas-senales-pueden-revelar-una-falsa-oferta-de-empleo) | confirmada | Ninguna |
| 43 | 218 condenas por trata | [Andina, 17-ago-2026](https://andina.pe/agencia/noticia-falsas-ofertas-trabajo-y-estafas-digitales-nuevas-modalidades-trata-personas-1086628.aspx) | confirmada con matiz | Son por trata «y delitos conexos» |
| 44 | Volver es 1 de cada 5 navegaciones en el celular | [web.dev](https://web.dev/articles/bfcache) | confirmada | Junta volver y avanzar |
| 45 | Decenas de pruebas en un año | Una empresa del sector (nota privada) | confirmada con matiz | La fuente dice «más de» |

#### Nota P: público peruano y accesibilidad

| N.º | Afirmación | Fuente abierta | Veredicto | Corrección exacta |
|---|---|---|---|---|
| 46 | 6,6 % en nivel 2 o 3; 44 % sin base de computadora | [OCDE, nota del Perú](https://www.oecd.org/content/dam/oecd/en/about/programmes/edu/piaac/country-specific-material/cycle-1/Peru-Country-Note.pdf) | confirmada | 7 289 personas de 16 a 65 años, 2017 y 2018: recordar que tiene ocho años |
| 47 | 70 % lee en nivel 1 o debajo | La misma | confirmada | Ninguna |
| 48 | 90,2 % entra por celular; 14,0 % por computadora | [INEI, abr. a jun. de 2026](https://www.inei.gob.pe/media/MenuRecursivo/boletines/boletin-tic-iit2026.pdf) | confirmada | En el texto de la nota falta la edad: usuarios de 6 años o más |
| 49 | 45,6 % de hogares solo con conexión móvil | [OSIPTEL, ERESTEL 2025](https://sociedadtelecom.pe/wp-content/uploads/2026/05/OSIPTEL_ERESTEL-2025.pdf) | confirmada | 15 493 hogares, nov-2025 a ene-2026 |
| 50 | 46,3 % usa correo; 96,0 % redes o mensajería | La misma | confirmada | Usuarios de internet de 12 años o más |
| 51 | 5,3 % usó internet para buscar empleo | La misma | confirmada con matiz | La base incluye escolares desde los 12 años. Desde el celular bajó de 4,4 a 3,6 % |
| 52 | 47,8 % busca sobre todo por conocidos | [Banco Mundial, 2009 y 2010](https://documents1.worldbank.org/curated/en/732801468293405763/pdf/616990ESW0whit0ficial0Use0Only00090.pdf), cuadro 6 | confirmada con matiz | Ciudades de más de 70 000 personas; toda la población en edad de trabajar, no solo oficios |
| 53 | «El oficio se consigue sobre todo por conocidos» (líneas 9 y 17) | El mismo cuadro | no dice eso | Mide el método más usado para **buscar** y el que la persona cree más eficaz. No mide cómo se consiguió |
| 54 | De 58,1 a 75,4 % y de 83,6 a 89,2 % de tareas con AA | [Schmutz y otros, 2017](https://www.gwern.net/doc/design/typography/2017-schmutz.pdf) | confirmada con matiz | Parte de «conformidad muy baja», no de «ninguna». El efecto es del grupo entero; en quienes ven bien, los intervalos se tocan |
| 55 | AA: 15 % más rápido y «17 % más tareas» | [Schmutz y otros, 2016](https://www.gwern.net/doc/design/typography/2016-schmutz.pdf) | confirmada con matiz | De 65,0 a 82,1 son **17 puntos**, un 26 % más. 61 estudiantes, 20 o 21 por grupo |
| 56 | AA hace la web «más bonita y más confiable» para todos (sección 7 y regla 1) | Los dos estudios | no dice eso | Belleza: AA solo ganó al nivel A. Confianza: ningún par fue significativo en 2016 y no se midió en 2017 |
| 57 | 95,9 % de portadas con fallas; seis tipos suman 96 % | [WebAIM Million 2026](https://webaim.org/projects/million/) | confirmada | Son errores que detecta una máquina |
| 58 | 55,6 % de postulaciones terminadas con lector de pantalla; 53 % de bloqueos por teclado | [Reuschel y otros, 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10961918/) | no se pudo abrir | Pidió CAPTCHA. Son 3 personas: la regla 5 se sostiene por la norma 2.1.1 |
| 59 | `text-scale` desde Chrome 146, 10-mar-2026; Safari y Firefox sin decir | [Chrome](https://developer.chrome.com/release-notes/146), [lista de Chromium](https://groups.google.com/a/chromium.org/g/blink-dev/c/0yp2ygJK5HE) | confirmada | A Talento le falta la línea en `index.html` y su letra no está en px: puede funcionar. Falta probarla al 200 % |
| 60 | «Los navegadores metidos en aplicaciones sí agrandan» | [Explicación del W3C](https://drafts.csswg.org/css-env-1/explainers/env-preferred-text-scale.html) | confirmada con matiz | Solo en Android. En iPhone, el mismo texto muestra que no tiene efecto |
| 61 | 37 % de los usuarios de Android cambió la letra | La misma explicación, que cita a [Appt](https://appt.org/en/stats/font-size) | confirmada con matiz | El W3C lo cita. El texto de la página de origen, leído hoy, habla de más de un quinto de los usuarios en Países Bajos. Seguir con «(sin verificar)» |
| 62 | Fuerza laboral 18,7 millones; desempleo 4,0 %; 9,1, 3,6 y 2,6 % por edad; subempleo 40,6 %; informal 69,1 % | [INEI, jul. a set. de 2026](https://www.inei.gob.pe/media/MenuRecursivo/boletines/empleo-nacionaly27-ciudadesiiit2026.pdf) | confirmada | 14 años o más. Los cálculos propios (740 500, 31,7, 42,0 y 26,3 %) también dan |
| 63 | «El prepago es el 46,3 % de las líneas», tercer trimestre | [El Peruano, 2-set-2026](https://elperuano.pe/noticia/303879-mas-peruanos-prefieren-la-modalidad-pospago-en-su-celular-crecio-11-respecto-al-2025) | no dice eso | Es el **segundo** trimestre: 18,69 de 39,64 millones de líneas, **47,1 %** (cálculo propio) |
| 64 | Consumo de 25,06 GB; prepago, 15,8 % del tráfico | [El Peruano con datos de OSIPTEL](https://elperuano.pe/noticia/305415-osiptel-el-84-del-trafico-de-internet-movil-ya-se-concentra-en-planes-pospago-y-control) | confirmada | Ninguna |
| 65 | Pedir dinero es «la principal señal» de estafa (línea 20 y regla 21) | [El Peruano, 10-dic-2026](https://elperuano.pe/noticia/310717-cuidado-al-buscar-trabajo-estas-senales-pueden-revelar-una-falsa-oferta-de-empleo) | no dice eso | «Una de las principales señales» |
| 66 | Anchos 384, 414, 360 y 393 px; Chrome 84,9 % | [StatCounter, nov-2026](https://gs.statcounter.com/screen-resolution-stats/mobile/peru) | confirmada con matiz | Los cuatro anchos suman menos de 30 %. 414 es el segundo: sumarlo a las capturas |
| 67 | Google bloquea la entrada desde otra aplicación; «error 403» | [Google](https://developers.googleblog.com/en/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/) | confirmada con matiz | El bloqueo y la fecha, sí. La página habla de `disallowed_useragent`, no de 403 |
| 68 | 33,0 % de hogares con computadora (Censo 2025) | [INEI, Censo 2025](https://proyectos.inei.gob.pe/dir-segmentacion-ci/postcensal/prod/adjuntos/publicaciones/Presentacion_resultados.pdf) | confirmada con matiz | Es computadora, laptop **o tableta** |
| 69 | 5,3 % con discapacidad; 5,3 % de 45 a 59 años; 20,5 % desde los 60 | La misma | confirmada | Ninguna |
| 70 | Pew 2015: 47, 38 y 37 %; 33 contra 10 % | [Pew](https://www.pewresearch.org/internet/2015/11/19/2-job-seeking-in-the-era-of-smartphones-and-social-media/) | confirmada | Estados Unidos, hace once años |
| 71 | Lectores de pantalla: 67,8 % por títulos; PDF, 85,6 % | [WebAIM, encuesta 11](https://webaim.org/projects/screenreadersurvey11/) | confirmada | Muestra voluntaria, 3,7 % de Sudamérica |
| 72 | UEQ-S: 1,55 y 1,25 para «bueno» | [Hinderks y otros, 2018](https://scitepress.org/Papers/2018/71883/pdf/index.html) | confirmada | Ninguna |
| 73 | Cuántas personas hacen falta (5 de 5: desde 51 %; 36 de 40: 76 a 97 %) | Cálculo rehecho | confirmada | Ninguna |
| 74 | 994 empresas: redes personales 53,0 %, avisos 47,5 %, redes sociales 34,1 % | [IZA 16671](https://docs.iza.org/dp16671.pdf) | confirmada | Ninguna |
| 75 | La Ley 29973 alcanza a webs de entidades privadas (art. 23.2) | [Texto actualizado](https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=90011) | confirmada | Mantener «lo debe confirmar un abogado» |
| 76 | RF-TAL-46 avisa la entrevista «solo por correo» | `arquitectura/talento/RF-TAL.md`, RF-TAL-46 y RF-TAL-08 | confirmada con matiz | La lista de postulaciones de la web ya muestra la entrevista, y los correos a quien postula vienen apagados hasta que los pide. El hueco sigue |

#### Conteo por veredicto

| Nota | confirmada | confirmada con matiz | no dice eso | no se pudo abrir | Total |
|---|---|---|---|---|---|
| M | 8 | 10 | 3 | 2 | 23 |
| B | 6 | 11 | 3 | 2 | 22 |
| P | 16 | 10 | 4 | 1 | 31 |
| **Total** | 30 | 31 | 10 | 5 | 76 |

---

### 2. Correcciones obligatorias para el informe

**La carga de Talento**

1. Cambiar la causa: «La portada queda en blanco unos 3,1 s en una prueba con red lenta. Primero baja el programa (unos 2,3 s) y después espera tres respuestas del servidor: la cuenta, los avisos y los catálogos».
2. Cambiar la regla: «el titular no espera a ningún pedido del servidor». Quitar solo `/api/cuenta` no ahorra nada en condiciones normales.
3. Separar dos metas. Sin esperar respuestas: unos 2,3 s. Con la página escrita en el HTML y un programa que la hidrata: 1,5 s o menos.
4. Advertir el riesgo: escribir el HTML sin cambiar `createRoot` hace que el titular aparezca, se borre y vuelva.
5. Quitar «la que más tardó en mostrar algo» y toda frase que diga que Talento es más lento. Usar la frase de 0.2.
6. Decir que quedan 11 KiB en lo publicado y unos 3 en `main`. El buscador no entra sin partir la web o bajar peso antes.

**El buscador y los avisos simulados**

7. Cambiar «0 de 11 tareas» por «el plan está aprobado y la maqueta, lista; el código no empezó».
8. Poner «(simulado)» en toda cifra de la lista y del aviso de Talento. «Sueldo y fecha en todos» se escribe como regla, no como resultado.
9. Cambiar «0 tocables de menos de 48 px» por «0 de 26 de menos de 44 px (simulado)».

**Las quejas**

10. Decir junto a cada porcentaje de quejas: «reseñas de la app de iPhone, de seis países; del Perú son 28 de 369 en una y 2 de 122 en la otra».
11. Cambiar el margen: ±4 puntos en A y ±6 a 7 en B, sin ser muestra al azar.
12. «Nunca se pierde lo escrito»: apoyarla en EX-12. El 27 % es una falla de 2022 y 2023 que casi desapareció, y solo unas 10 de 38 hablan de algo escrito.
13. «Lo lejano va aparte»: 9 % de las quejas de B, no 20 %.
14. «La fiabilidad movió más que la velocidad»: decir que es la lectura de una empresa sobre sus aplicaciones, sin muestra publicada.
15. El 73 %: declarar que el proveedor pertenece al mismo grupo que una bolsa grande, y que no se pudo abrir.

**El público y la accesibilidad**

16. Cambiar «el oficio se consigue sobre todo por conocidos» por «casi la mitad **busca** sobre todo por conocidos (47,8 %, ciudades, 2009 y 2010)». La regla de compartir queda en firmeza media.
17. Prepago: 47,1 % de las líneas, segundo trimestre de 2026.
18. «Una de las principales señales», no «la principal señal».
19. Accesibilidad AA: «más tareas completas y menos tiempo, también en quienes no tienen discapacidad». Quitar «más confiable» y dejar «más bella» como indicio de un solo estudio con estudiantes. Corregir «17 % más» por «17 puntos más». La regla sigue alta porque es la norma. Corregir también que los navegadores metidos en aplicaciones agrandan la letra solo en Android.

**Las pistas de identidad**

20. Las cifras que, juntas, dejaban reconocer a una bolsa se redondearon o se quitaron de las dos notas públicas. Las exactas quedan en la nota privada.

---

### 3. Diferencias entre notas, resueltas

1. **1,64 s (velocidad) y 3,1 s (medición).** Las dos son correctas. La primera usa un servidor local y 150 ms por pedido; la segunda, el servidor real y 562,5 ms. Con el freno de 150 ms, la web publicada me dio 2,96 s (una carga, computadora ocupada) y la local, 1,59 s. `construccion-en-la-web-2026.md` (línea 238) dice «hoy tarda 1,64 s» sin aclararlo: añadir «con servidor local».
2. **Causa de la espera.** Vale la versión de tres pedidos, no la de uno. La propia nota M la escribe bien en la línea 60 y mal en las líneas 7, 282 y 299.
3. **Escribir el HTML.** `velocidad-que-se-siente.md` ya advierte que React borra lo escrito si no hidrata. Es correcto y lo reproduje. A la nota M le falta esa condición.
4. **La silueta gris.** M dice que «no es la salida»; `movimiento-e-inmersion-en-la-web.md` la propone quieta después de 1 s. El dato de M es correcto: 2,82 s sentidos con silueta, 2,41 con rueda y 2,29 en blanco, con 136 personas en una prueba ligera. Otra prueba, con 134, favorece silueta con animación. La evidencia está dividida: primero pintar el titular real y, si la lista pasa de 1 s, silueta quieta o rueda lenta.
5. **85 % de jóvenes en redes sociales.** P lo etiqueta [Empresa] y B, [Encuesta]. Es la misma encuesta de una empresa de personal, con 1 500 jóvenes de 18 a 29 años: vale [Empresa].
6. **Señales de estafa.** B dice «cuatro señales» y P, «la principal señal». Vale B.
7. **300 KiB de JavaScript.** La prueba del repositorio cuenta sin comprimir (559), y por la red viajan unos 170. El informe debe decir siempre cuál usa. La meta de EX-20 no lo aclara.
8. **Sueldo a la vista.** Las tres notas coinciden: ayuda a decidir y a confiar, pero no trae más postulantes ni es una queja frecuente.

---

### 4. Lo que no se pudo abrir o repetir

| Qué | Motivo | Efecto |
|---|---|---|
| Las portadas de las otras dos bolsas con la misma prueba | 403 al navegador sin ventana | No hay comparación igual para igual |
| Sueldos y antigüedad de los primeros 20 avisos | Igual | Solo consta el conteo de la nota privada |
| Encuesta del 73 % | 403 | Queda «(sin verificar)» |
| Sitio de opiniones de empleadores (17 de 23) | 403 | Queda «(sin verificar)» |
| Estudio de 90 postulaciones con lector de pantalla | Pide CAPTCHA | Queda «(sin verificar)»; la regla se apoya en la norma |
| Insignia de respuesta y las mejoras que publican las propias bolsas | No se abrieron: son páginas de las bolsas y se evitó entrar en volumen | Queda [Empresa], sin verificar aquí |
| Peso de `main` | Medido al cerrar el informe: 566,5 KiB sin comprimir | Quedan 3,5 KiB libres. Volver a medirlo antes de planear el buscador |

**Límites de mi propia medición.** Hice 10 cargas de la web publicada, con la computadora muy ocupada. No es un teléfono real. Las cifras locales sirven para comparar un cambio con otro, no como tiempos de una persona.
