# Adultos de 45 a 65 años y el teléfono: evidencia por edad y pautas de diseño móvil

> **Correcciones.** Las correcciones a esta nota están en [verificacion.md](verificacion.md), que volvió a abrir las fuentes. La nota queda como registro de lo que encontró su línea de investigación y no se reescribió. El 22-dic-2026 solo se tradujeron los encabezados de plantilla y se agregó este aviso.

Notas del 22-dic-2026. Casi ningún estudio usa las franjas pedidas, así que cada cifra lleva la edad real de su muestra. El laboratorio es casi todo con mayores de 60; lo de 45 a 64 es escaso.

Marcas. Tipo de fuente: [ECA] ensayo aleatorio, [ECA-lab] experimento de laboratorio, [Meta] metaanálisis o revisión sistemática, [Obs] observacional, [Guía] norma o guía oficial, [Empresa], [Proveedor], [Encuesta], [Opinión]. «(res.)»: solo se leyó el resumen del artículo. «(sin verificar)»: viene de un resumen de búsqueda o de una fuente secundaria. «px» es el punto de la app (en Android, dp: 0,159 mm nominales).

## 1. Vista: presbicia, contraste, deslumbramiento y tamaño de letra

### Conclusión
La vista de cerca falla desde los 42 a 44 años, el detalle fino con poco contraste se pierde desde los 40 a 50 y el deslumbramiento se duplica a los 65. Con eso, 16 px alcanza con lentes y buena luz, 13 px queda en el límite, y lo que más protege es que la letra crezca hasta 200 % sin romper la pantalla.

### Hallazgos citados

| Qué cambia | Cifra | Fuente |
|---|---|---|
| Presbicia (vista cansada: el ojo pierde el enfoque de cerca) | Síntomas desde los 42 a 44 años. Enfoque perdido del todo entre los 50 y 55. En el mundo, 45 % de quienes la tienen no tiene lentes adecuados (res.) | [EyeWiki, AAO](https://eyewiki.aao.org/Presbyopia) [Opinión]; [Fricke 2018](https://doi.org/10.1016/j.ophtha.2018.04.013) [Meta] |
| Tamaño crítico de letra (la más chica que aún se lee a velocidad plena; en logMAR, donde más es peor) | 0,08 hasta los 23 años; 0,21 a los 68; 0,34 a los 81. Velocidad máxima: 200 palabras por minuto de 16 a 40 años; 175 a los 81. 645 personas con vista normal (res.) | [Calabrèse 2016](https://doi.org/10.1167/iovs.16-19580) [Obs] |
| Sensibilidad al contraste (ver diferencias leves entre claro y oscuro) | En detalle fino baja desde los 40 a 50; en detalle grueso no cambia. Entra menos luz al ojo. 91 personas de 19 a 87 (res.) | [Owsley 1983](https://doi.org/10.1016/0042-6989%2883%2990210-9) [Obs] |
| Deslumbramiento (luz que se dispersa dentro del ojo) | Se duplica a los 65 y se triplica a los 77. 2 422 conductores (res.) | [van den Berg 2007](https://doi.org/10.1016/j.ajo.2007.05.037) [Obs] |

- Letra en teléfono. Revisión de 12 estudios: en un teléfono de 5,5 pulgadas, personas de entre 57 y 79 años (el artículo da dos rangos) rindieron mejor con 14 px para buscar un dato, 17 px para leer con atención y 17 a 20 px para textos largos (otra tabla suya dice 10,5 a 14,5 puntos). Prefieren letra grande, pero «más grande no siempre es mejor» — [Hou 2022](https://www.frontiersin.org/articles/10.3389/fpsyg.2022.931646/full) [Meta].
- Web para mayores de 65: 12 puntos o más (16 px) y dejar agrandar — [NN/g 2013](https://www.nngroup.com/articles/usability-seniors-improvements/) [Obs]. A los 40 ya hace falta letra algo mayor que a los 20 — [NN/g 2019](https://www.nngroup.com/articles/usability-for-senior-citizens/) [Obs].
- 40 pruebas con mayores de 60: «use letra grande», sin acuerdo en la cifra (de 10 a 30 puntos) — [Gomez-Hernandez 2023](https://mhealth.jmir.org/2023/1/e43186) [Meta].
- Contraprueba: en 49 personas de 20 a 82 años, cambiar el tamaño del texto no cambió el desempeño en ninguna edad; rediseñar el sitio sí (res.) — [Chadwick-Dias 2003](https://doi.org/10.1145/957205.957212) [ECA-lab].
- ¿Cuántos agrandan la letra? En unos 5 millones de usuarios de apps de los Países Bajos, más de 1 de cada 5. Sin corte por edad — [Appt](https://appt.org/en/stats) [Proveedor].
- Plataformas: Android 14 en adelante agranda la letra hasta 200 % y pide probar a ese tamaño — [Android](https://developer.android.com/about/versions/14/features) [Guía]. Apple solo deja declarar «Larger Text» en su tienda si el texto crece al menos 200 % sin solaparse ni cortarse — [Apple](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/larger-text-evaluation-criteria) [Guía]. WCAG (la norma de accesibilidad del W3C) pide texto ampliable a 200 % y contraste 4,5:1 (nivel AA) o 7:1 (AAA), y los señala para la edad — [W3C](https://www.w3.org/WAI/older-users/developing/) [Guía].
- Fondo claro: en pantallas comunes, texto oscuro sobre claro se lee más rápido y con menos errores (res., hallazgo previo que el artículo cita) — [Ergonomics 2025](https://doi.org/10.1080/00140139.2025.2457470) [ECA-lab].

### Inferencias
- Cálculo propio con Calabrèse (interpolación lineal). Frente a los 23 años, la letra mínima para leer a plena velocidad es 10 % mayor a los 37; 16 % a los 45; 24 % a los 55; 32 % a los 65; 82 % a los 81. Es el mejor caso: lentes al día y buena luz.
- Cálculo propio (altura de la «x» = 52 % del cuerpo). A 50 cm, brazo estirado como lee quien no tiene lentes, 16 px mide 9,1 minutos de arco; 14 px, 7,9; 13 px, 7,4. El umbral de Calabrèse es 7,0 a los 45; 7,4 a los 55; 8,0 a los 65. Entonces 13 px cae en el umbral desde los 55.
- Con la fórmula de van den Berg, la luz dispersa sube 23 % a los 45, 51 % a los 55 y 100 % a los 65. Al sol, el contraste AA es un piso.

### Vacíos
- No hay cifra de contraste a los 45, 55 y 65: la revisión de Owsley de 2011 no abrió. La fórmula de Hofstetter para el enfoque por edad (5,0 dioptrías a los 45; 2,0 a los 55) quedó sin verificar y no coincide con EyeWiki.
- No encontré estudios de lectura en teléfono al sol con 45 a 65, ni dato por edad o del Perú de cuántos agrandan la letra, ni de presbicia sin corregir en el Perú.

## 2. Pulso y tacto: precisión, tamaño de objetivos y gestos

### Conclusión
Las personas mayores tocan más lento pero casi igual de preciso si el objetivo es grande: de 65 a 95 años la precisión cae por debajo de 14 mm y sigue «aceptable» sobre 10,5 mm; en adultos jóvenes el piso es 9 a 10 mm. 48 px (7,6 a 9 mm) es el mínimo de plataforma, no el óptimo, y lo que falla son arrastrar, deslizar con precisión y los gestos escondidos.

### Hallazgos citados

| Estudio | Quiénes | Resultado |
|---|---|---|
| [Leitão y Silva 2012](https://mural.maynoothuniversity.ie/6045/1/PS-Target-Spacing.pdf) [ECA-lab] | 40 personas de 65 a 95 (media 76,9), centros de día; teléfono; 5 tamaños de 7 a 21 mm | Tocar: peor por debajo de 14 mm; igual de 14 hacia arriba; «aceptable» sobre 10,5 mm. Deslizar: 97 % de acierto recién con 17,5 mm. La separación (0 a 10,5 mm) no influyó |
| [Hwangbo 2013](https://doi.org/10.1080/10447318.2012.729996) [ECA-lab] (res.) | Personas mayores; teléfono; 5, 8 y 12 mm | Tamaño, separación y ubicación influyen. Sonido más vibración rindió mejor |
| [Findlater 2013](https://faculty.washington.edu/wobbrock/pubs/chi-13.04.pdf) [ECA-lab] | 20 de 61 a 86 y 20 de 19 a 51; tableta; objetivo mínimo 9,2 mm | Mayores 1,34 s por intento; jóvenes 0,72 s. Errores al tocar: 0,75 % y 0,26 % (sin diferencia significativa). Arrastrar fue lo más lento. Pellizcar: 2 % de error o menos |
| [Palin 2019](https://www.pokristensson.com/pubs/PalinEtAlMobileHCI2019.pdf) [Obs] | 37 370 voluntarios; escribir en el teléfono | Palabras por minuto: 32,2 (30 a 39); 28,9 (40 a 49); 26,3 (50 a 59). Muestra autoseleccionada |

- Los mayores fallan más por no atinar que por resbalar (res.) — [Sultana y Moffatt 2019](https://doi.org/10.1145/3300178) [ECA-lab]. Al escribir, el temblor se correlaciona con los errores (res.) — [Nicolau y Jorge 2012](https://doi.org/10.1145/2384916.2384939) [ECA-lab].
- Plataformas: Android pide 48 × 48 dp («unos 9 mm»; rango 7 a 10 mm) y 8 dp de separación — [Google](https://support.google.com/accessibility/android/answer/7101858?hl=en) [Guía]. WCAG 2.2 pide 24 × 24 px en AA — [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) [Guía]. NN/g: 1 cm × 1 cm — [NN/g 2019](https://www.nngroup.com/articles/touch-target-size/) [Opinión].
- 40 pruebas con mayores de 60: «agrandar y separar los controles» es una de sus 2 reglas de oro (15 estudios). Pide zona táctil mayor que el dibujo, nada pegado al borde, tocar antes que gestos y poco teclado. Vieron 2 o 3 toques involuntarios al querer tocar una vez. Por piel envejecida o temblor el dedo pierde contacto y el gesto no se reconoce — [Gomez-Hernandez 2023](https://mhealth.jmir.org/2023/1/e43186) [Meta].
- Gestos escondidos: la mayoría de las personas mayores no habría resuelto las tareas con los gestos habituales sin ayuda. Con tutoriales animados en contexto aprendieron a tocar y deslizar (res.) — [Leitão 2012, tesis](https://doi.org/10.34626/d4yd-1r32) [ECA-lab].
- Una mano: 49 % de 780 usos observados — [Hoober 2013](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php) [Obs].
- Samsung trae ajustes para el pulso: duración del toque, ignorar toques repetidos y retardo de pulsación larga — [Samsung](https://www.samsung.com/us/support/answer/ANS10001944) [Guía].

### Inferencias
- Conversión propia: 24 px = 3,8 mm; 44 = 7,0; 48 = 7,6; 56 = 8,9; 64 = 10,2; 88 = 14,0.
- Para 45 a 65 no hay estudio propio. La franja queda entre el piso de adultos jóvenes (9 a 10 mm) y el de 65 a 95 (10,5 aceptable; 14 óptimo). Lo prudente: 56 a 64 px en lo que se toca con apuro y 48 como piso general.
- La repetición sin daño que el proyecto ya exige (`op_id`) es la defensa correcta contra el doble toque involuntario.

### Vacíos
- La editorial bloqueó dos estudios clásicos. [Jin 2007](https://doi.org/10.1007/978-3-540-73279-2_104) habría recomendado 19,05 mm, pero en una pantalla de 17 pulgadas (sin verificar). [Kobayashi 2011](https://doi.org/10.1007/978-3-642-23774-4_9), con 20 mayores, halló que una semana de práctica los mejoró (sin verificar); no confirmé que recomiende 8 mm.
- No hallé tasas de fallo de pulsación larga o doble toque en 45 a 65, ni estudio controlado de dedos secos o de toques con la palma. De dedos secos solo hay divulgación — [How-To Geek](https://www.howtogeek.com/841094/why-does-my-smartphone-not-detect-my-finger-sometimes/) [Opinión].

## 3. Atención, memoria y aprendizaje

### Conclusión
La edad cuesta poco en velocidad hasta los 60 (0,8 % por año) y mucho después. Lo que hunde a las personas mayores es la complejidad (menús, íconos sin palabra, funciones escondidas): con interfaces simples igualan a los jóvenes.

### Hallazgos citados

| Medida, [NN/g 2013](https://www.nngroup.com/articles/usability-seniors-improvements/) [Obs] | 65 o más (n=31) | 21 a 55 (n=20) |
|---|---|---|
| Tareas logradas | 55,3 % | 74,5 % |
| Tiempo por tarea (min:s) | 7:49 | 5:28 |
| Errores | 2,4 | 1,1 |
| Se culpan del problema | 90 % | 58 % |
| Dudan ante lo nuevo | 45 % | sin cifra |

- De 25 a 60 años el tiempo por tarea web sube 0,8 % por año; n=61. Mayores de 65: 74 % más lentos. Pesa más la diferencia entre personas: el 5 % más lento tarda 5 veces lo del 5 % más rápido — [NN/g 2008](https://www.nngroup.com/articles/middle-aged-web-users/) [Obs].
- Novatos de 50 a 64 frente a 20 a 35: navegaron peor los menús, pero igualaron a los jóvenes con el teléfono menos complejo (res.) — [Ziefle y Bay 2005](https://doi.org/10.1080/0144929042000320009) [ECA-lab].
- Menús de 1 a 3 capas: la edad alarga el tiempo; los errores de modo (creer que se está en otro lugar) dependen de haber usado interfaces de software antes de los 25 años (res.) — [Docampo Rama 2001](https://doi.org/10.4017/gt.2001.01.01.003.00) [ECA-lab].
- 22 mayores, 19 tareas: navegan mejor por el contenido que por menús y botones, y les cuesta entender los íconos (res.) — [Li y Luximon 2019](https://doi.org/10.1080/0144929x.2019.1622786) [Obs].
- Resaltar 3 opciones dejó a los mayores tan rápidos como los jóvenes al buscar una función (res.) — [Yu y Chattopadhyay 2024](https://doi.org/10.1145/3613904.3642796) [ECA-lab].
- 40 pruebas con mayores de 60: simplificar (15 estudios); menos caminos; salida segura en cada pantalla; una acción a la vez; íconos concretos y con palabra; no dar por sabidos símbolos como «?» o «→»; mensajes cortos; más tiempo antes de que algo desaparezca — [Gomez-Hernandez 2023](https://mhealth.jmir.org/2023/1/e43186) [Meta].
- 55 a 64 (n=10) frente a 65 o más (n=19), misma app: 111 y 287 problemas de uso; nota SUS (cuestionario de 10 preguntas, de 0 a 100) de 42,0 y 26,7 — [Broekhuis 2019](https://www.scitepress.org/Papers/2019/76808/76808.pdf) [Obs].
- Media de 23 frente a 58 años (n=60), teléfonos: los jóvenes fueron más rápidos; en los mayores, la nota que dan sigue al logro y no al tiempo (res.) — [Sonderegger 2016](https://doi.org/10.1016/j.apergo.2015.06.012) [ECA-lab].

### Inferencias
- 0,8 % × 25 años = 20 %: una persona de 60 tarda un quinto más que una de 35. Es poco frente a la diferencia entre personas.
- Quien tiene 45 a 65 años en 2026 nació entre 1961 y 1981 y conoció el teléfono inteligente pasados los 30. Cabe esperar más errores de modo: conviene decir siempre dónde se está.

### Vacíos
- No hallé prueba directa de 2 frente a 3 niveles de menú en teléfonos con 45 a 65, ni evidencia con este público sobre guardado automático o tablas con desplazamiento lateral.
- Cautela general: de 52 artículos con 434 pautas táctiles para mayores, solo el 15 % las validó (res.) — [Nurgalieva 2019](https://doi.org/10.1109/ACCESS.2019.2898467) [Meta].

## 4. Actitud: miedo a equivocarse, confianza y quién enseña

### Conclusión
El freno no es la capacidad sino la ansiedad y la poca confianza, y el ensayo y error ya cae desde los 50. Piden pasos exactos, una demostración y practicar a su ritmo sin malograr nada.

### Hallazgos citados
- 1 204 personas de 18 a 91 años: la ansiedad ante la computadora y las capacidades cognitivas predicen el uso de tecnología; la edad actúa a través de ellas (res.) — [Czaja 2006](https://doi.org/10.1037/0882-7974.21.2.333) [Obs].
- Encuesta a 131 personas y campo con 6 — [Leung 2012](https://www.cs.ubc.ca/labs/edapt/papers/leung2012.pdf) [Encuesta]:

| Preferencia para aprender | 20 a 49 | 50 a 64 | 65 o más |
|---|---|---|---|
| Ensayo y error entre sus 3 métodos | 86 % | Significativamente menos (p = 0,006) | 33 % |
| Manual | menos de 36 % | sin cifra | 63 % |
| Pasos exactos frente a entender en general | Igual de importantes | Pasos primero | Pasos primero |

- Además: todas las edades prefieren aprender solas, pero las mayores piden demostraciones. No prueban por frustración y por miedo a «malograr» el aparato. Una lista ordenada de tareas motivó a 4 de 6 — [Leung 2012](https://www.cs.ubc.ca/labs/edapt/papers/leung2012.pdf).
- 18 personas de 65 a 76: faltan instrucciones claras («manuales escritos por técnicos»), falta confianza y los familiares no tienen paciencia. Aun así quieren aprender — [Vaportzis 2017](https://doi.org/10.3389/fpsyg.2017.01687) [Obs].
- El apoyo de otra persona decide que empiecen; después aprenden «jugando» (res.) — [Tsai 2017](https://doi.org/10.1177/0733464815609440) [Obs]. Hoy piden ritmo propio y apoyo a distancia (res.) — [Pang 2021](https://doi.org/10.1145/3411764.3445702) [Obs].
- Practicar equivocándose ayuda. Con errores guiados, 40 jóvenes y 40 mayores cometieron menos errores y ganaron confianza (res.) — [Struve y Wandke 2009](https://doi.org/10.1145/1525840.1525844) [ECA-lab]. Una guía interactiva que deja probar superó al video en 18 personas de 60 o más (res.) — [prototipo, 2022](https://doi.org/10.1145/3550321) [ECA-lab].
- En pruebas de uso, volver a mostrarles sus errores bajó su confianza — [Franz 2019](https://faculty.washington.edu/wobbrock/pubs/springer-19.pdf) [Obs].
- 17 países de América Latina, 19 205 personas: confiar en las entidades financieras sube 62 % la probabilidad de usar pagos digitales (res.) — [Economies 2025](https://doi.org/10.3390/economies13050140) [Obs].

### Inferencias
- Deshacer, salida visible y un lugar de práctica atacan la causa (miedo a malograr). El lenguaje sin culpa responde al 90 % que se culpa.
- La otra persona sirve para empezar; después manda la práctica a ritmo propio.

### Vacíos
- No encontré comparación directa entre deshacer y confirmar con este público, ni medición de un «modo práctica» en una app, ni estudio peruano sobre miedo a equivocarse.

## 5. Respuesta por varios sentidos: ver, sentir, oír

### Conclusión
En laboratorio, sumar sonido y vibración a lo visual mejora el desempeño de las personas mayores. Pero puede traer más fallos y molestar, la vibración sola no siempre se nota y no hay evidencia en tiendas con ruido.

### Hallazgos citados
- Mayores, doble tarea, pantalla táctil: añadir sonido mejoró el desempeño y la valoración (res.) — [Lee, Poliakoff y Spence 2009](https://ora.ox.ac.uk/objects/uuid:82d330bc-9460-4dc8-97be-7fe4234f0b2b) [ECA-lab].
- Sonido más vibración rindió más que cada uno por separado (res.) — [Hwangbo 2013](https://doi.org/10.1080/10447318.2012.729996) [ECA-lab].
- En contra: con ratón, sonido o vibración aceleraron a todas las edades, pero subieron los fallos y a los usuarios les resultaron indeseables (res.) — [tesis, 2009](https://stars.library.ucf.edu/cgi/viewcontent.cgi?article=4954&context=etd) [ECA-lab].
- 40 pruebas: varios sentidos si se puede; respuesta clara, porque lo sutil no se nota; no usar la vibración como vía principal (motores débiles; se percibe menos pasados los 50) — [Gomez-Hernandez 2023](https://mhealth.jmir.org/2023/1/e43186) [Meta].
- Pérdida auditiva que limita, EE. UU.: 5 % de 45 a 54; 10 % de 55 a 64; 22 % de 65 a 74 — [NIDCD](https://www.nidcd.nih.gov/health/statistics/quick-statistics-hearing) [Encuesta]. Cuestan más los agudos — [W3C](https://www.w3.org/WAI/older-users/) [Guía].

### Inferencias
- Vibración: sí, como refuerzo de un estado que se ve y se queda. Nunca sola.
- Sonido: el laboratorio lo favorece, pero con ruido, clientes delante y teléfonos en silencio su valor es incierto. «Apagado de fábrica» es defendible si la bienvenida lo ofrece. Si hay sonido, que no sea agudo.

### Vacíos
- No hallé estudios de campo en comercios, ni sobre vibración «de celebración», ni con motores de gama baja. Quedó sin verificar un estudio (22 jóvenes y 22 mayores) que no halla pérdida al sentir vibración en la yema del dedo — [BMC Geriatrics 2003](https://doi.org/10.1186/1471-2318-3-1).

## 6. Movimiento: ¿ayuda o distrae?

### Conclusión
Hay poca evidencia directa. La que hay dice que el movimiento que explica ayuda y el que adorna o corre solo distrae.

### Hallazgos citados
- A favor: tutoriales animados en contexto enseñaron gestos a personas mayores que no los descubrían solas (res.) — [Leitão 2012, tesis](https://doi.org/10.34626/d4yd-1r32) [ECA-lab].
- En contra: el W3C pone la distracción por movimiento entre las barreras de la edad y pide poder parar lo que se mueve más de 5 segundos — [W3C](https://www.w3.org/WAI/older-users/developing/) [Guía].
- Pasados los 60 se pierde gran parte de la ventaja de ver algo cuando se mueve (res.) — [Owsley 1983](https://doi.org/10.1016/0042-6989%2883%2990210-9) [Obs].
- 35,4 % de los mayores de 40 en EE. UU. falló una prueba de equilibrio ligada al oído interno, y sube con la edad; n=5 086 (res.) — [Agrawal 2009](https://doi.org/10.1001/archinternmed.2009.66) [Encuesta].
- React Native deja leer «reducir movimiento» y, en Android, el tiempo que la persona pidió para leer avisos («Tiempo para actuar») — [React Native](https://reactnative.dev/docs/accessibilityinfo) [Guía].

### Inferencias
- 200 ms de movimiento está bien. Lo que debe durar es el resultado: el estado final y los avisos se quedan hasta que se lean.
- La celebración no puede tapar el dato que la persona necesita (monto cobrado, vuelto).

### Vacíos
- No encontré experimentos sobre transiciones de apps y edad.

## 7. Primeros pasos para este público

### Conclusión
Los tutoriales de bienvenida no mejoran el desempeño. A este público le sirve una demostración, pasos exactos en el momento, práctica sin riesgo y una persona al inicio.

### Hallazgos citados
- 70 personas, 4 apps: con tutorial 91 % de logro y sin él 94 % (sin diferencia). Con tutorial la tarea se sintió más difícil: 4,92 frente a 5,49 sobre 7 (p = 0,047). Población general — [NN/g 2020](https://www.nngroup.com/articles/mobile-tutorials/) [ECA].
- Mayores de 60: capacitación inicial cara a cara si se puede, sobre todo en salud y dinero; video antes que texto; ayuda en contexto y paso a paso — [Gomez-Hernandez 2023](https://mhealth.jmir.org/2023/1/e43186) [Meta].
- 50 % de las personas de 65 o más prefiere la ayuda del propio aparato; piden tarjetas de referencia rápida — [Leung 2012](https://www.cs.ubc.ca/labs/edapt/papers/leung2012.pdf) [Encuesta].
- Guiar cada acción rinde más durante la práctica; guiar la atención rinde más después, en jóvenes y mayores (res.) — [Hickman 2007](https://doi.org/10.1093/geronb/62.special_issue_1.77) [ECA-lab].

### Inferencias
- Sin carrusel inicial. Primera venta guiada con datos de ejemplo. Ayuda del paso en la misma pantalla. Video corto optativo. Tarjeta de pasos para imprimir o enviar por WhatsApp. Persona de apoyo en el arranque.

### Vacíos
- No hallé comparación de video, texto y acompañamiento con adultos de 45 a 65 y secundaria.

## 8. Perú y región: uso de teléfonos y apps por edad

### Conclusión
En el Perú de 2026 el teléfono es casi la única puerta: 86 % de quienes tienen 41 a 59 años usa internet y 98 % de ellos entra por celular. Ya usan WhatsApp y billeteras; el salto está en los 60 y en quienes solo tienen primaria, y el parque es Android (84 %).

### Hallazgos citados

| [INEI, ENAHO, II trimestre 2026](https://www.inei.gob.pe/media/MenuRecursivo/boletines/boletin-tic-iit2026.pdf) [Encuesta] | 25 a 40 | 41 a 59 | 60 o más |
|---|---|---|---|
| Usa internet | 95,2 % | 86,0 % | 56,7 % |
| De quienes usan internet, entra por celular | 98,0 % | 98,4 % | 97,7 % |
| Usa teléfono celular, propio o ajeno | 98,2 % | 96,4 % | 85,2 % |

- Además (9 134 viviendas): en 2023 usaba internet el 76,5 % de 41 a 59. Con secundaria, 91,3 %; con primaria o menos, 50,9 %. El 94,1 % de los usuarios entra todos los días — [INEI](https://www.inei.gob.pe/media/MenuRecursivo/boletines/boletin-tic-iit2026.pdf).
- OSIPTEL, encuesta Erestel, por prensa [Encuesta]: hogares con teléfono inteligente, 95,4 % en 2025 (rural 85 %). Personas de 30 a 35 años: 94,9 % — [Mobile Time](https://mobiletime.la/noticias/22/05/2026/hogares-peruanos-smartphone/). Mayores de 51: 45,3 % en 2019 y 66,9 % en 2024 — [Andina](https://andina.pe/agencia/noticia-telecomunicaciones-948-hogares-peruanos-cuenta-un-smartphone-1047472.aspx).
- Apps, Erestel 2025: mensajería 68,6 % (WhatsApp en 98,6 % de quienes la usan). Billeteras 62,3 % (Yape en 96,8 % de quienes usan billetera; Plin en 25 %; 64,8 % las usa para pagar en tiendas). De 30 a 35 años, 81,5 % usa billetera — [Mobile Time](https://mobiletime.la/noticias/01/06/2026/servicios-digitales-peruanos/); [Caretas](https://caretas.pe/sociedad/osiptel-revela-que-aplicaciones-usan-mas-los-peruanos-whatsapp-yape-e-inteligencia-artificial-lideran/).
- Yape: 17 millones de usuarios activos al mes al tercer trimestre de 2026 (sin verificar) — [Gestión](https://gestion.pe/tu-dinero/yape-alcanza-los-17-millones-de-usuarios-activos-en-que-se-enfocara-ahora-noticia/) [Empresa].
- 67 % de los adultos tenía cuenta o billetera digital a fines de 2025 (42 % en 2020), según la SBS — [Revista Economía](https://www.revistaeconomia.com/billeteras-y-transferencias-digitales-ganan-terreno-67-de-adultos-peruanos-ya-tiene-una-cuenta-o-billetera-digital/) [Encuesta]. Pagos digitales por adulto en 2025: 625 según [El Peruano](https://elperuano.pe/noticia/286471-bcr-aumenta-el-uso-de-pagos-digitales-en-adultos) y 655 según Revista Economía, los dos citando al BCRP: no coinciden.
- Bodegas de Lima: 73,3 % de las ventas se cobra con billetera y 25 % en efectivo; muestra no publicada — [Logiconsult, por DF](https://www.df.cl/ripe/billeteras-yape-y-plin-dominan-pagos-en-bodegas-de-lima-73-de-ventas) [Encuesta].
- Uso en nov-2026: Android 84,0 %; iOS 16,0 % — [StatCounter](https://gs.statcounter.com/os-market-share/mobile/peru) [Proveedor]. Por marca: Samsung 24,9 %; Xiaomi 19,8 %; Apple 16,0 %; Honor 9,5 %; Motorola 7,6 % — [StatCounter](https://gs.statcounter.com/vendor-market-share/mobile/peru) [Proveedor]. En envíos del segundo trimestre de 2026 Samsung tuvo 25 % — [Omdia, por TelecomLead](https://telecomlead.com/smart-phone/peru-smartphone-market-q2-2026-xiaomi-leads-samsung-as-claro-bitel-and-entel-battle-for-mobile-customers-127567) [Proveedor].

### Inferencias
- La franja de 41 a 59 del INEI es la más cercana al público. Su brecha con 25 a 40 es de 9 puntos en internet y casi nula en celular. Subió 9,5 puntos en tres años.
- El público ya sabe tocar, desplazar, escribir un monto y leer una confirmación de pago. Ese es el vocabulario que la app puede dar por conocido.

### Vacíos
- No se publica el uso de Yape o Plin por edad. La tabla por edad de Erestel 2025 no apareció (solo 30 a 35 años). Los informes del BCRP y la nota de la SBS bloquearon la lectura.
- No hay dato de gama de teléfono por edad ni reparto de precios de 2026; el último es de 2022 — [Gestión](https://gestion.pe/tendencias/cae-venta-de-celulares-de-gama-media-pero-crecen-dispositivos-premium-por-que-noticia/). Quedó sin verificar que 80 % de los adultos peruanos tuvo nivel bajo en lectura o cálculo en 2018 — [OCDE 2026](https://www.oecd.org/en/publications/2026/02/education-and-skills-in-peru_ed96bd36/full-report/skills-and-lifelong-learning-enhancing-peru-s-capacity-for-workforce-development-and-economic-transformation_fb687f58.html).

## 9. Método: cómo probar con personas de 50 a 65 años

### Conclusión
Cinco personas por rubro sirven para encontrar problemas, no para demostrar «9 de cada 10». Con este público: en su tienda, sesiones cortas, tareas reales, en pareja cuando se pueda y sin recordarles sus errores.

### Hallazgos citados
- 60 usuarios, muestras al azar: grupos de 5 hallaron entre 55 % y 99 % de los problemas; con 10 el mínimo sube a 80 %; con 20, a 95 % (res.) — [Faulkner 2003](https://doi.org/10.3758/BF03195514) [Obs].
- 5 personas por prueba cualitativa; 20 o más para cifras; con grupos distintos, 3 o 4 por grupo — [NN/g 2012](https://www.nngroup.com/articles/how-many-test-users/) [Opinión].
- Para tasas de logro con muestras chicas, intervalo «Wald ajustado»: sumar 2 logros y 2 fallos antes de calcular (res.) — [Sauro y Lewis 2005](https://doi.org/10.1177/154193120504902407) [Obs].
- 12 personas mayores frágiles: pensar en voz alta mientras se trabaja funcionó solo con las no frágiles, y se callan cuando no saben qué hacer. Comentar después un video les recordó sus errores. En pareja hablaron toda la sesión. Recomiendan parejas de nivel parecido, decir el propósito, ayudar si lo piden y tarjetas con la tarea — [Franz 2019](https://faculty.washington.edu/wobbrock/pubs/springer-19.pdf) [Obs].
- Prácticas vistas: 5 minutos por tarea — [Broekhuis 2019](https://www.scitepress.org/Papers/2019/76808/76808.pdf). Una hora para jóvenes y hasta dos para mayores — [Findlater 2013](https://faculty.washington.edu/wobbrock/pubs/chi-13.04.pdf). Reclutar en centros comunitarios, con papel además de lo digital — [Leung 2012](https://www.cs.ubc.ca/labs/edapt/papers/leung2012.pdf).

### Inferencias

| Resultado observado | 5 de 5 | 4 de 5 | 9 de 10 | 18 de 20 | 27 de 30 |
|---|---|---|---|---|---|
| Intervalo de 95 % (cálculo propio, Wald ajustado) | 51 a 100 % | 36 a 98 % | 57 a 100 % | 69 a 98 % | 74 a 97 % |

- Con 5 personas ni el resultado perfecto descarta un 51 %. La meta de 9 de cada 10 se confirma al acumular 20 a 30 personas entre rubros y rondas. Contar intentos (5 personas × 10 tareas) no equivale a 50 casos.
- Cuota por ronda: al menos 2 de cada 5 con 55 a 65 años y 2 con secundaria o menos.
- En la tienda, con su teléfono, 45 a 60 minutos y 6 a 8 tareas. Medir logro sin ayuda y una sola pregunta de facilidad. Pareja natural: dueña y ayudante.

### Vacíos
- No hallé estudios de método con comerciantes de 45 a 65, ni sobre escalas simples con baja escolaridad en el Perú. Las pautas de [Dickinson 2007](https://doi.org/10.1080/01449290601176948) para investigar con mayores no abrieron.

## 10. Pautas oficiales y modos simplificados

### Conclusión
El W3C dice que sus pautas ya cubren la mayoría de las necesidades de la edad. Los modos fáciles agrandan, quitan opciones, ponen palabra a todo y dan más tiempo al toque: una app normal puede hacer las cuatro cosas sin modo aparte.

### Hallazgos citados
- «Older Users and Web Accessibility» (actualizada el 20-nov-2025): con la edad bajan el contraste, el enfoque de cerca, la motricidad fina, el oído para agudos, la memoria corta y la concentración. Las normas existentes cubren la mayoría — [W3C](https://www.w3.org/WAI/older-users/) [Guía]. Dato que usa (2008): temblor en hasta 5 % de mayores de 40 y 20 % de mayores de 65 — [W3C](https://www.w3.org/WAI/older-users/literature/) [Guía].
- WCAG 2.2 (5-oct-2023) añade: objetivo de 24 × 24 px (2.5.8, AA); alternativa de un toque a todo arrastre (2.5.7, AA); no pedir dos veces el mismo dato (3.3.7, A); ayuda en el mismo lugar (3.2.6, A); entrar sin prueba de memoria (3.3.8, AA) — [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) [Guía]. Su aplicación a apps sigue en borrador del 6-may-2025 — [WCAG2Mobile](https://www.w3.org/TR/wcag2mobile-22/) [Guía].
- Samsung, Modo fácil (sin verificar; páginas de equipos anteriores y de terceros): íconos y letra más grandes, inicio más simple con el zoom al máximo, menos opciones en los menús, teclado de alto contraste y más retardo para la pulsación larga (0,3 a 1,5 s) — [Samsung](https://www.samsung.com/co/support/mobile-devices/galaxy-a71-how-to-activate-easy-mode); [Xataka](https://www.xatakandroid.com/tutoriales/como-activar-modo-sencillo-one-ui-samsung-galaxy-sirve) [Opinión].
- Apple, Assistive Access (guía para iOS 27): pensado para discapacidad cognitiva; lo configura una persona de confianza; cuadrícula o lista grande; imágenes antes que texto; apps propias reducidas — [Apple](https://support.apple.com/guide/assistive-access-iphone/welcome/ios) [Guía].

### Inferencias
- Qué copiar: una acción por pantalla, palabra en cada ícono, «Atrás» siempre en el mismo lugar, objetivos grandes y nada que dependa de la pulsación larga.
- Qué no copiar: un «modo mayores» aparte. La revisión de 2023 pide un solo diseño para todas las edades.
- Probar la app con el Modo fácil activo: zoom máximo y letra grande son el caso real de parte del público.

### Vacíos
- No encontré la ficha oficial del Modo fácil para la versión actual de One UI, ni cuánta gente lo activa.

## 11. 30 a 44 frente a 55 a 65, y si diseñar para mayores ayuda a los jóvenes

### Conclusión
Entre 30 a 44 y 55 a 65 cambian poco la velocidad y la precisión, y mucho la vista de cerca, la forma de aprender y la confianza. En los estudios que lo midieron, diseñar para los mayores mejoró también a los jóvenes.

### Hallazgos citados

| Dimensión | 30 a 44 | 45 a 54 | 55 a 65 | Más de 65 | Fuente (enlaces arriba) |
|---|---|---|---|---|---|
| Tiempo por tarea web | base | +0,8 % por año | +0,8 % por año | 43 % a 74 % más | NN/g 2008 y 2013 |
| Escribir en el teléfono, palabras por minuto | 32,2 | 28,9 (40 a 49) | 26,3 (50 a 59) | sin dato | Palin 2019 |
| Enfoque de cerca | normal | síntomas desde 42 a 44 | perdido desde 50 a 55 | perdido | EyeWiki |
| Letra mínima frente a los 23 años (cálculo propio) | +10 % | +16 a +24 % | +24 a +32 % | +32 a +82 % | Calabrèse 2016 |
| Luz dispersa en el ojo (cálculo propio) | +8 % | +23 a +51 % | +51 a +100 % | +100 a +200 % | van den Berg 2007 |
| Pérdida auditiva que limita, EE. UU. | sin dato | 5 % | 10 % | 22 % | NIDCD |
| Ensayo y error como método preferido | 86 % (20 a 49) | baja desde los 50 | baja desde los 50 | 33 % | Leung 2012 |
| Usa internet, Perú 2026 | 95,2 % (25 a 40) | 86,0 % (41 a 59) | 86,0 % (41 a 59) | 56,7 % (60 o más) | INEI |
| Problemas de uso por persona, misma app | sin dato | sin dato | 11 (55 a 64) | 15 | Broekhuis 2019 |

- Ayuda a todos: tras rediseñar para los problemas de los mayores de 55, el desempeño mejoró de forma significativa en mayores y en jóvenes (res.) — [Chadwick-Dias 2003](https://doi.org/10.1145/957205.957212) [ECA-lab]. El teléfono menos complejo fue mejor para las dos edades (res.) — [Ziefle y Bay 2005](https://doi.org/10.1080/0144929042000320009) [ECA-lab].
- Límite: con más de 700 personas de 18 a 83 años, la relación entre edad y desempeño al tocar es continua, y la edad sola no permite suponer el desempeño de nadie (res.) — [Findlater y Zhang 2020](https://doi.org/10.1145/3373625.3417031) [Obs].

### Inferencias
- La diferencia real entre 30 a 44 y 55 a 65 es de lentes, de luz y de confianza, no de dedos. Por eso letra, contraste, pasos a la vista y deshacer rinden más que agrandarlo todo.

### Vacíos
- Casi ningún estudio separa 45 a 54 de 55 a 64. La evidencia de «ayuda a todos» es antigua (2003 a 2009) y de web o de teléfonos de teclas.

## Reglas que salen de esta evidencia para Coddvisor

| N.º | Regla y medida | Fuente | Firmeza |
|---|---|---|---|
| 1 | Letra: cuerpo 16 px; piso 14 px para todo lo que se lee; importes, totales y vuelto de 20 a 24 px | Calabrèse 2016; Hou 2022; cálculo propio | Media |
| 2 | La letra crece con el sistema hasta 200 % sin cortes ni solapes; se prueba al máximo | Android; Apple; WCAG | Alta |
| 3 | Contraste: 4,5:1 como piso; 7:1 en importes, estados y botón principal | Owsley 1983; van den Berg 2007; W3C | Media |
| 4 | Objetivos: botón principal y todo lo del mostrador, 56 a 64 px (9 a 10 mm); resto, 48 px; 24 px solo dentro de un texto y con zona táctil ampliada; separación de 8 px | Leitão 2012; Findlater 2013; Google; NN/g | Alta en «más grande es mejor hasta 14 mm»; media en la cifra |
| 5 | Gestos: todo se logra con un toque. Arrastrar, deslizar una fila, pulsación larga, doble toque y pellizcar solo como atajo con botón equivalente. Escribir lo mínimo; teclado numérico grande para montos | Gomez-Hernandez 2023; Leitão, tesis; WCAG 2.5.7; Palin 2019 | Alta |
| 6 | Doble toque involuntario: el botón se bloquea al primer toque y la operación se puede repetir sin daño | Gomez-Hernandez 2023; Samsung | Media |
| 7 | Navegación: dos niveles; entrar por listas y tarjetas antes que por menús; «Atrás» o «Cancelar» en toda pantalla; decir siempre dónde se está | Ziefle y Bay 2005; Li y Luximon 2019; Docampo Rama 2001 | Alta |
| 8 | Una acción a la vez: un botón principal, lo secundario fuera de la vista, el siguiente paso resaltado | Gomez-Hernandez 2023; Yu y Chattopadhyay 2024 | Media |
| 9 | Ícono siempre con palabra; ningún símbolo que haya que saber | Gomez-Hernandez 2023; Li y Luximon 2019 | Alta |
| 10 | Tiempo: ningún límite; los avisos duran lo que pide «Tiempo para actuar» o hasta cerrarlos | WCAG 2.2.1; Gomez-Hernandez 2023; React Native | Alta |
| 11 | Errores: deshacer en lo cotidiano; revisar y confirmar solo lo que mueve dinero o no tiene vuelta; mensajes sin culpa que dicen qué hacer | NN/g 2013; Leung 2012; WCAG 3.3.4 | Media |
| 12 | Respuesta: cambio visible fuerte en 200 ms o menos; en hitos, además vibración; nunca vibración sola; sonido optativo y no agudo | Gomez-Hernandez 2023; Lee 2009; Hwangbo 2013; NIDCD | Media |
| 13 | Movimiento: solo el que explica; nada en bucle ni automático de más de 5 s; el resultado se queda en pantalla | W3C; Leitão, tesis; Owsley 1983 | Baja |
| 14 | Primeros pasos: sin carrusel; primera venta guiada con datos de ejemplo; ayuda del paso en la misma pantalla; tarjeta de pasos; persona de apoyo al inicio | NN/g 2020; Leung 2012; Gomez-Hernandez 2023; Struve y Wandke 2009 | Media |
| 15 | Pruebas: 5 por rubro para hallar problemas; cuota de 55 a 65; en la tienda; «9 de 10» se declara con 20 a 30 personas acumuladas | Faulkner 2003; Sauro y Lewis 2005; Franz 2019 | Alta |
| 16 | Teléfono de prueba: Android de gama baja o media, letra del sistema al máximo, Modo fácil activo, al sol y con una mano | StatCounter; Samsung; Hoober 2013 | Media |

### Lo que confirma, matiza o contradice de lo ya decidido

Confirma:
- Un solo botón principal. Ícono con palabra (de lo más firme). Menú corto y dos niveles. Texto corrido de 16 px. Contraste AA, como piso. Modo claro de fábrica. Usted y frases cortas.
- Respuesta al toque en 200 ms o menos. Añade: bloquear el doble toque.

Matiza:
- Objetivos de 48, 44 y 24. 48 es el piso de Android, no el óptimo: 44 queda debajo de ese piso y lo principal rinde mejor con 56 a 64. 24 solo dentro de un texto.
- Deshacer en vez de «¿Está seguro?». La evidencia apoya el fondo (miedo a malograr). Para lo que mueve dinero o no tiene vuelta, WCAG 3.3.4 admite revisar o confirmar. No hay comparación directa.
- Todo se guarda solo. Sin evidencia directa. Lo sutil no se nota: mostrar «Guardado» a la vista.
- Movimiento de 200 ms como tope. Bien para el gesto; el resultado y los avisos deben quedarse más. Excepción útil: la animación que enseña un gesto.
- Tablas con desplazamiento lateral. Sin evidencia directa. Riesgo: los gestos escondidos no se descubren. Dar pista visible de que hay más columnas y abrir la ficha con un toque en la fila.
- Vibración en la celebración: sí, como refuerzo de algo que se ve. Sonido apagado de fábrica: defendible, pero el laboratorio favorece el sonido en mayores; ofrecerlo en la bienvenida.

Contradice en parte:
- «Nada menor de 13». A brazo estirado, 13 px cae en el umbral de lectura desde los 55. Piso de 14 para lo que se lee (cálculo propio; firmeza media).
- «Cinco personas y nueve de cada diez». Cinco hallan entre 55 % y 99 % de los problemas, pero 5 de 5 solo garantiza 51 %. La meta se mide acumulando rondas.
