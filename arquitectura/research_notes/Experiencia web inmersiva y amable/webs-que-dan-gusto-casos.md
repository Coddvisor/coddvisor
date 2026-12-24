# Webs que dan gusto de usar: casos, medidas y contraejemplos

> **Correcciones.** Una verificación independiente revisó esta nota. Donde no coincidan, vale [verificacion.md](verificacion.md), parte 1. Lo que más cambia: el +2,4 % no compara filtros visibles con escondidos, y hoy la lista de Talento no tiene filtros.

*Investigado el 23-dic-2026. Tipos de evidencia: [ECA] prueba con grupos al azar en uso real, [ECA-lab] experimento de laboratorio, [Meta] junta muchos estudios, [Obs] observación o antes y después, [Guía] norma o guía oficial, [Empresa] dato que una empresa publica de sí misma, [Proveedor] dato de quien vende o publica la herramienta, [Encuesta], [Opinión]. «(res.)»: solo se leyó el resumen. «(sin verificar)»: salió de un resultado de búsqueda o de otra fuente, sin abrir la original.*

Producto: Coddvisor Talento. Dos públicos: quien busca trabajo desde un Android barato con red lenta, y el dueño de un negocio chico. Vale para celular y computadora. Lo ya probado en el informe móvil se cita por su tema y no se repite.

**La nota en cuatro frases.** Las webs que gustan coinciden en cosas poco vistosas: devuelven a la persona al mismo lugar, responden antes de 200 ms, nada salta y lo secundario se apaga. Casi ninguna publica una prueba de que lo bonito, solo, suba el uso. Lo redondeado y cálido es decisión de marca: con millones de usuarios, no movió los clics. La oportunidad está en cumplir entero lo que casi nadie cumple, no en decorar más.

---

## 1. Ocho rubros: qué hicieron, por qué, qué midieron y qué dejaron de hacer

**Conclusión.** Los equipos que publican números hablan de quitar: menos JavaScript, menos resultados pedidos de golpe, menos pines, menos separadores. Los que hablan de calma o de calidez casi nunca publican cifras. Sirve copiar el mecanismo, no el estilo.

### Hallazgos con su fuente

**Alojamiento: lista, mapa y filtros (Airbnb).**
- En una lista, la atención cae con el puesto. Si el primero recibe 1,0 de clics, el segundo recibe cerca de 0,63, el tercero 0,5 y el puesto 16, cerca de 0,13. En un mapa no hay puestos: la atención se reparte entre los pines [Empresa, con pruebas A/B] ([Airbnb, KDD 2024](https://arxiv.org/abs/2407.00091)).
- Mostrar menos pines y mejores subió las reservas no canceladas 1,7 % y las estadías de cinco estrellas 1,6 %. La gente vio 14 % menos opciones antes de elegir [ECA, contado por la empresa] ([misma fuente](https://arxiv.org/abs/2407.00091)).
- Poner a la vista los filtros más útiles subió las reservas 2,4 % en la barra de filtros (p < 0,05) y 0,28 % dentro del panel (p < 0,05) [ECA, contado por la empresa] ([Airbnb, 2026](https://arxiv.org/html/2602.23717v1)). El filtro que se ve rinde más que el escondido (inferencia: son dos pruebas distintas).
- Enviar la página por partes adelantó unos 100 ms lo primero que se ve, en todas las páginas probadas [Empresa] ([InfoQ, 2023](https://www.infoq.com/news/2023/06/airbnb-web-http-streaming/)).

**Vivienda en alquiler: el caso más parecido a Talento (QuintoAndar, Brasil).** Fichas, fotos y filtros, mucho uso en celular.
- La demora al tocar, medida con INP, bajó de 1 006 a 216 ms en celular durante 2024. INP es el tiempo entre el toque y el cambio que se ve. Las páginas «buenas» pasaron de 42 % a 78 % [Empresa] ([web.dev, 2025](https://web.dev/case-studies/quintoandar-inp)).
- Las visitas agendadas subieron 36 % en un año. La propia empresa dice que no fue solo por eso: no es prueba de causa.
- Qué dejaron: medidores de terceros y estilos calculados con JavaScript. Qué agregaron: la pantalla acusa el toque antes de recalcular los filtros. Publicaron por partes, al 1, 10, 65 y 100 %, con vuelta atrás automática.

**Viajes (redBus, India).** Pedir 10 resultados por vez, en lugar de 30, bajó el INP de 870 a 900 ms hasta 350 a 370 ms. Las ventas subieron 7 % en el conjunto del trabajo, sin grupo de control descrito [Empresa] ([web.dev](https://web.dev/case-studies/redbus-inp)). En reservas y citas en línea, mostrar el trabajo que el sistema está haciendo sube el valor percibido de la espera, en cinco experimentos [ECA-lab] (res.) ([Buell y Norton, 2011](https://pubsonline.informs.org/doi/10.1287/mnsc.1110.1376)).

**Compras (Mercado Libre y Etsy).**
- Mercado Libre midió en un Moto G4, para acercarse a los teléfonos de México. Partió el JavaScript y aplazó lo que no se ve. La demora máxima posible al primer toque bajó 90 %; el paquete principal, de 950 KB, bajó 16 % [Empresa] ([web.dev, 2020](https://web.dev/case-studies/how-mercadolibre-optimized-web-vitals)).
- Etsy probó la lista sin fin. La gente vio, tocó, guardó y compró menos desde la búsqueda. Se retiró. Después probó las dos ideas de base por separado: más resultados casi no ayudaba, y hacer la búsqueda más lenta a propósito no cambió las compras [ECA, contado por quien lo hizo, sin porcentajes] ([McKinley](https://mcfunley.com/continuous-experimentation/)). Lección: probar la premisa antes de construir.

**Pagos y formularios (Stripe).** De 800 tiendas grandes de Europa, 94 % tenía al menos cinco errores básicos en su página de pago y 20 % no abría el teclado de números en el celular [Proveedor]. Decir por qué se rechazó el pago subió hasta 3,5 % los reintentos, y completar sola la dirección, cerca de 0,8 % la conversión [Proveedor, sin método publicado] ([Stripe, 2021](https://stripe.com/en-gi/guides/european-checkouts-in-2021)).

**Herramientas de trabajo rápidas (una de tareas y una de notas).**
- La de tareas rediseñó dos veces para bajar el ruido. En 2024 pasó de 98 variables de color a 3 y oscureció el texto en modo claro ([su equipo, 2024](https://linear.app/now/how-we-redesigned-the-linear-ui)). En 2026 atenuó el menú lateral, achicó y quitó íconos, borró líneas divisorias, redondeó bordes y pasó de gris azulado a gris cálido ([su equipo, 2026](https://linear.app/now/behind-the-latest-design-refresh)). Principio: lo que no se ganó la atención, retrocede. No publicó ninguna métrica [Empresa, Opinión].
- La de notas guardó datos en el navegador y pasó de página 20 % más rápido (33 % en la India). Pero la librería, de cientos de KB, empeoró la primera carga y tuvo que cargarla aparte. En Android viejos, leer el disco era tan lento que mejoró el caso típico y empeoró el peor 5 %. La salida fue pedir a la vez al disco y a la red, y usar lo que llegue primero [Empresa] ([su equipo, 2024](https://www.notion.com/blog/how-we-sped-up-notion-in-the-browser-with-wasm-sqlite)).

**Servicios públicos (GOV.UK).**
- Quitar una librería de 32 KB hizo que un teléfono barato con red 2G, simulado, mostrara la página completa en 9,4 s en vez de 11,3 (17 % menos) [Obs de laboratorio] ([GOV.UK, 2022](https://insidegovuk.blog.gov.uk/2022/08/15/the-impact-of-removing-jquery-on-our-web-performance)).
- Subió la letra en celular: el cuerpo es de 19 px en toda pantalla y se eliminó el tamaño 14; el menor es 16 [Guía] ([registro de cambios](https://github.com/alphagov/govuk-frontend/blob/main/CHANGELOG.md)).
- «Una cosa por página»: más fácil para quien tiene poca confianza con la tecnología, y mejor en celular. El equipo admite que no tenía dato cuantitativo y que exige páginas muy rápidas [Opinión, con pruebas de uso] ([GOV.UK, 2015](https://designnotes.blog.gov.uk/2015/07/03/one-thing-per-page/)).

**Enciclopedia (Wikipedia, versión de computadora de 2022).** La cabecera que queda fija bajó 15 % el desplazamiento por sesión en personas con cuenta. El índice al costado subió 45,5 % los clics al índice en anónimos. El buscador más visible subió 13,4 % las búsquedas sin cuenta. No subieron las páginas vistas [Empresa, con pruebas A/B] ([MediaWiki](https://www.mediawiki.org/wiki/Reading/Web/Desktop_Improvements/Features)).

**Idiomas (Duolingo).** En 2022 cambió un árbol con opciones por un solo camino, porque la gente no sabía si lo estaba usando bien. No publicó resultados [Empresa] ([Duolingo, 2022](https://blog.duolingo.com/new-duolingo-home-screen-design/)). Lo que sí se sabe de su racha ya está en el informe móvil, tema 10.

**Banca amable (Monzo y Wise).**
- Monzo: primero previsible, después mágico. No todo momento merece un pico, y hay «buena fricción» antes de endeudarse o pagar mucho [Opinión] ([Monzo, 2022](https://monzo.com/blog/2022/11/04/how-we-design-magic-moments-at-monzo)).
- Wise: rediseñó con color vivo y descubrió que el contraste 7 a 1 no siempre bastaba en algunas parejas de color. Descartó íconos gruesos porque fallaban en accesibilidad y probó radios y bordes en miles de pantallas [Empresa] ([The Brand Identity, 2023](https://the-brandidentity.com/interview/how-the-ragged-edge-and-wise-teams-came-together-to-craft-a-pivotal-rebrand-for-the-worlds-money)).

**Expresivo contra calmado (Google).** En 46 estudios con más de 18 000 personas, los diseños expresivos hacían ver la acción clave hasta 4 veces más rápido, y los mayores de 45 la hallaban tan rápido como los jóvenes. El mismo trabajo avisa: quitar palabras y romper un patrón conocido bajó la facilidad de uso, y una minoría fuerte prefiere lo calmado [Proveedor, sin muestras por estudio] ([Google Design, 2025](https://design.google/library/expressive-material-design-google-research)).

### El catálogo: mecanismo, costo y si le sirve a Talento

| Patrón | Mecanismo | Costo en un Android barato | ¿Sirve? |
|---|---|---|---|
| Acusar el toque y recalcular después | La vista cambia antes que los datos | Ninguno; quita trabajo | Sí, primero |
| Lotes chicos de resultados | Menos tarjetas que dibujar de golpe | Ninguno | Sí: 20 por lote, dibujados de 10 en 10 |
| Filtros útiles a la vista | Se usa lo que se ve | Muy bajo | Sí: oficio y distrito, siempre visibles |
| Lo secundario se apaga | El contraste se guarda para lo que importa | Ninguno | Sí, sin bajar de 4,5 a 1 en texto |
| Página enviada por partes | Se ve algo antes de tener todo | Bajo | Sí, en el aviso público |
| Una pregunta por paso | Menos que pensar por vez | Alto si cada paso espera a la red | Sí, solo si el paso no espera |
| Decir por qué falló | La persona sabe corregir | Ninguno | Sí (EX-04) |
| Cabecera fija en computadora | Menos subir y bajar | Bajo | Sí en computadora; en celular quita alto |
| Mapa de avisos | Reparte la atención, sin puestos | Alto: librería, imágenes y datos | No por ahora. Distrito y lista bastan |
| Guardar datos en el navegador | Evita la red | Puede empeorar el peor 5 % | Solo con carrera contra la red |
| Momento mágico | Un pico que se recuerda | Medio | Uno: la primera respuesta de un negocio |

### En contra
- Etsy hizo más lenta la búsqueda y no vendió menos. La velocidad no es palanca segura de conversión en toda web. En Talento se defiende por otra razón: red lenta y teléfonos lentos, donde la demora sí decide si la página abre.
- El caso famoso de «una cosa por página» (dos millones de pedidos más al año) compara una semana antes y otra después, y la multiplica por 52 ([Silver, 2017](https://www.smashingmagazine.com/2017/05/better-form-design-one-thing-per-page/)). No es una prueba. Trátese como anécdota.
- Las cifras de empresas salen de lo que quisieron contar. Un fracaso rara vez se publica.

### Inferencias
- La calma y la velocidad son el mismo trabajo: cada cosa que se quita pesa menos y distrae menos.
- El patrón de despliegue (partes chicas, vuelta atrás) vale tanto como el diseño: permite equivocarse barato.

### Vacíos
- Medium y su red rechazaron la lectura automática (403). La nota técnica de Wise sobre accesibilidad quedó sin abrir.
- No se halló un equipo que publique una prueba A/B de «más calidez visual» con uso o regreso como resultado.

---

## 2. Bolsas de trabajo con diseño amable: patrones sin nombres

**Conclusión.** No se halló ninguna bolsa que publique qué efecto tuvo su diseño. Los patrones útiles son de información, no de estilo: sueldo en la tarjeta, cuánto demora en responder ese negocio, quién contrata y oficios con palabras comunes. Hay además un antipatrón claro: usar la web solo como puerta para bajar la app.

El 23-dic-2026 se leyó el texto público de nueve portadas de bolsas de Europa y América, y de algunos de sus avisos, sin cuenta ni formularios. De otras tres, de Asia, Oceanía y EE. UU., se leyó lo que publican sobre su producto. Por la regla del repositorio no se nombran ni se enlazan. La lista con nombres queda fuera de él.

### Hallazgos con su fuente
Todo es [Obs] propia, de una sola lectura del texto y el código de la página, sin capturas de pantalla.

| Patrón visto | Por qué parece funcionar (inferencia) | Para Talento |
|---|---|---|
| Rango de sueldo en la tarjeta, por hora o por mes. En la misma lista había tarjetas sin sueldo | Se decide sin abrir | Ya es regla: en el 100 % de los avisos |
| Días que demora el negocio en responder, número de postulaciones y última revisión, dentro del aviso | Convierte la espera en un dato | El de más valor. Encaja con «respuesta a toda postulación» |
| Quién contrata, con nombre y última actividad | Hay una persona al otro lado | Sí, con permiso del negocio |
| Oficios con la palabra de la calle: camarero, limpieza, reparto | Se reconoce sin aprender | Sí: el catálogo de oficios |
| Cantidad al lado de cada opción de filtro | Evita elegir algo que dará cero | Sí, si contar no demora la lista |
| Cantidad dentro del botón de buscar | Dice que vale la pena | Solo con cantidades que no den pena |
| Datos en pares fijos: lugar, jornada, contrato | Se compara de un vistazo | Sí: mismo orden en todas las tarjetas |
| Sugerencia opcional de oficios parecidos y distritos vecinos. Muestra qué se amplió y deja deshacerlo | Ayuda a quien no sabe el nombre del puesto | Sí, a pedido y con botón para quitar |
| Rechazar cookies, tan visible como aceptar | Trato honesto desde el primer segundo | Sí |
| Estados de la postulación en columnas o pasos | Se sabe dónde está cada una | Sí, con palabras y fecha |
| Tarjeta de presentación en vez de CV | Quien no tiene CV puede postular | Ya va en ese camino: el CV se arma a toques (RF-TAL-29) |
| Postular solo desde la app | Sube descargas, corta el camino | No. En Talento se postula en la web |

- El HTML de sus portadas pesó de 110 a 538 KB sin comprimir, con 7 a 83 archivos de programa.
- Dos bolsas publican su sistema de diseño. Coinciden con lo de la sección 3: base de 4 px, control de 48 px en una de ellas, radios de 2 a 24 px y respuesta al toque de 100 a 200 ms.

### En contra
- «Se ve amable» no prueba que consiga empleo. Una de las más pulidas descarta sola a quien no cumple un requisito, lo contrario de lo que promete Talento.
- Mostrar el número de postulaciones puede desanimar a quien duda de sí mismo. No se halló estudio en oficios (vacío).

### Inferencias
- Lo más difícil de copiar es cumplir, no dibujar: el tiempo de respuesta visible obliga a responder.

### Vacíos
- Las encuestas sobre el silencio tras postular las publican las propias bolsas, así que no se citan aquí.
- Una bolsa pública devolvió 503 y la lista de avisos de otra rechazó la lectura automática (403). No se rodearon.

---

## 3. Sistemas de diseño: en qué coinciden, con números

**Conclusión.** Diez sistemas públicos coinciden en lo que no se ve: una base de 4 u 8 px, respuesta de 100 a 200 ms y controles de 40 a 48 px. No coinciden en el radio: el más probado con público general usa esquinas rectas. Las medidas de Talento ya están dentro del rango, y su tarjeta es más redonda que casi todas.

### Hallazgos con su fuente
Medidas leídas en el código publicado de cada sistema [Guía o Proveedor]. «n. l.»: no se leyó.

| Sistema | Letra de cuerpo (px) | Control (px) | Radios (px) | Espacios (px) | Tiempos (ms) | Ancho |
|---|---|---|---|---|---|---|
| [GOV.UK 6.6](https://github.com/alphagov/govuk-frontend/tree/main/packages/govuk-frontend/src/govuk/settings) | 19 en toda pantalla | Campo 40, borde 2 | 0 | 5 a 60, de 5 y 10 | n. l. | 960; [75 letras por línea](https://design-system.service.gov.uk/styles/layout/) |
| [NHS](https://github.com/nhsuk/nhsuk-frontend/tree/main/packages/nhsuk-frontend/src/nhsuk/core/settings) | 16 en chico, 19 en grande | Borde 2, foco 4 | 4 | n. l. | n. l. | 960 |
| [USWDS (EE. UU.)](https://designsystem.digital.gov/components/typography/) | 16 como piso, interlineado 1,5 | Borde 2 | 2, 4 y 8 | Base 8 | n. l. | 45 a 90 letras; 66 ideal |
| [Material para web](https://github.com/material-components/material-web/tree/main/tokens/versions/v0_192) | 14 y 16 | Botón 40 | 4, 8, 12, 16, 28 y píldora | n. l. | 50 a 200 cortos; 250 a 400 medios | n. l. |
| [Primer 11.10](https://unpkg.com/@primer/primitives/dist/css/functional/size/size.css) | n. l. | 28, 32, 40, 48; con el dedo, 44 | 3, 6 y 12 | 8, 16, 24 | n. l. | n. l. |
| [Atlassian 20.17](https://unpkg.com/@atlaskit/tokens/dist/esm/artifacts/themes/atlassian-shape.js) | 14 y 16 | n. l. | 2 a 16 | 2 a 80, base 4 | 50 a 600 | n. l. |
| [Carbon 11.59](https://unpkg.com/@carbon/motion/lib/index.js) | n. l. | n. l. | n. l. | Base 8 | 70, 110, 150, 240, 400, 700 | n. l. |
| [Ant Design 6.7](https://unpkg.com/antd/es/theme/themes/seed.js) | 14 | 32 | 6 | Base 4 | Pasos de 100 | n. l. |
| [Wise 8.27](https://unpkg.com/@transferwise/neptune-tokens/tokens.css) | 14 a 17, interlineado 1,5 | 32, 40, 48, 56, 72 | 10, 16, 24, 32 | 16, 32, 40, 56 | 150 en casi todo | n. l. |
| [Orbit 11 (viajes)](https://unpkg.com/@kiwicom/orbit-design-tokens@11.0.0/dist/index.js) | 15 | n. l. | 2 a 16 | 2 a 64, base 4 | 150, 300, 400 | n. l. |
| **Talento hoy** (`paquetes/tokens`) | 16, interlineado 1,55 | 48; 44 y 36 en densas | 8 control, 12 panel, 20 tarjeta | 4 a 128 | 90 a 200 | 880, 1 024 y 1 240 |

**Las coincidencias, contadas.**
- **Letra.** Herramientas para expertos: 14. Público general: 16 a 19. Los servicios públicos con más investigación van de 16 hacia arriba.
- **Lectura.** 66 a 75 letras por línea. A 16 px, entre 560 y 640 px de ancho (cálculo aproximado, con media letra de ancho por carácter).
- **Radio del control.** De 4 a 10. La tarjeta, de 8 a 16.
- **Micromovimiento.** De 100 a 200 ms; paneles, de 200 a 300.
- **Borde de campo.** 2 px en los tres servicios públicos.

### En contra
- Un sistema dice qué decidió su equipo, no qué funciona. Que diez coincidan puede ser copia mutua.
- La letra: 632 diseños hechos por usuarios de Wikipedia en 13 idiomas. 52 % subió letra e interlineado; 28 % dejó los de fábrica [Obs, voluntarios con cuenta] ([MediaWiki](https://www.mediawiki.org/wiki/Reading/Web/Accessibility_for_reading/Repository/Community_prototype_testing/Analysis)). No todos la quieren más grande: por eso debe seguir el ajuste del teléfono (informe móvil, tema 5).

### Inferencias
- «Para nada sharp» ya está resuelto en las medidas: control de 8 y tarjeta de 20. Subir más el radio no suma. Lo que hoy puede sentirse duro es otra cosa: bordes fuertes en todo, líneas divisorias de más, gris frío y textos cortantes.
- El campo que se llena puede llevar borde fuerte (3 a 1). La tarjeta y el separador, borde suave. Ese contraste entre bordes da la calma sin perder la pista.

### Vacíos
- No se abrió la letra base de Primer ni de Carbon. Las cifras cambian con cada versión: valen para la fecha de la nota.

---

## 4. Lo placentero: qué dicen los modelos y qué está probado

**Conclusión.** Los modelos famosos ordenan bien la conversación, pero casi ninguno está probado. Lo que sí tiene números: lo útil y lo fácil pesan más en una herramienta, la belleza ayuda poco al rendimiento, y el gusto de la primera mirada viene de lo simple y lo conocido. El orden de inversión es útil, confiable, fácil, y placentero desde el primer día en lo que no cuesta: espacio, letra, orden y trato.

### Hallazgos con su fuente

| Modelo | Qué dice | Qué lo respalda |
|---|---|---|
| Norman: visceral, conductual, reflexivo | Gusta al verlo, al usarlo y al recordarlo | Marco descriptivo. No se halló una validación del modelo entero [Opinión] ([Norman](https://jnd.org/emotional-design/)) |
| Hassenzahl: pragmático y hedónico | Lo útil evita el disgusto; lo hedónico motiva | Más de 500 experiencias relatadas [Encuesta] (sin verificar) ([2010](https://doi.org/10.1016/j.intcom.2010.04.002)) |
| Jordan: cuatro placeres | Físico, social, psicológico y de valores | Libro de 2000. No se halló prueba [Opinión] |
| Walter: funcional, confiable, usable, placentero | Pirámide tomada de Maslow | No se halló validación. La pirámide de origen tampoco tiene apoyo firme [Opinión] (sin verificar) ([comparación, 2018](https://vasilis.nl/research/2018/02/a-comparison-of-three-pyramids/)) |
| Kano: básico, de rendimiento, que encanta | Lo que encanta hoy se da por hecho mañana | En webs, un trabajo conceptual de 1999 (sin verificar) ([von Dran y otros](https://aisel.aisnet.org/amcis1999/314/)). No se halló seguimiento en el tiempo |
| «Calm technology», Weiser y Case | La tecnología informa desde el borde de la atención | Poca prueba de que baje la carga. Un experimento de doble tarea sí mostró recoger información sin perder rendimiento [ECA-lab] (sin verificar) ([tesis, Waterloo](https://uwspace.uwaterloo.ca/handle/10012/4065)) |

**La belleza y el rendimiento.** En 2019, 25 estudios con 3 025 personas dieron un efecto chico (g = 0,12). Solo en webs fue 0,06, sin diferencia clara de cero [Meta] ([Thielsch y otros](https://www.uni-muenster.de/imperia/md/content/owms/2019_thielsch_et_al.pdf)). En 2026, 31 estudios con 18 794 personas dieron 0,29, con resultados muy dispares entre sí [Meta] (res.) ([Schlamann y otros](https://zenodo.org/records/18777943)). Un «g» de 0,2 es chico y uno de 0,5, mediano.

**La primera mirada.** Entre 17 y 50 ms ya hay un juicio de gusto. Gana lo simple y lo típico de su rubro; lo complejo se ve menos bonito aunque sea conocido [ECA-lab] (res.) ([Tuch y otros, 2012, contado por Google](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/)).

**El disfrute en lo utilitario.** En 185 estudios de 1992 a 2011, disfrutar pesó en la intención de uso también en sistemas de trabajo [Meta] (res.) ([Gerow y otros, 2013](https://ideas.repec.org/a/taf/tjisxx/v22y2013i3p360-380.html)).

**Volver y recomendar.** Con 20 usuarios de teléfono, quien recordaba un atractivo que crecía con el tiempo estaba más satisfecho y recomendaba más. Lo atractivo tendía a bajar con los meses; lo fácil y lo útil, a subir [Obs] (res.) ([Kujala y otros, 2011](https://ktisis.cut.ac.cy/handle/20.500.14279/13336)). En 146 personas, la facilidad percibida explicó cerca de 36 % de la variación en recomendar (sin verificar) [Encuesta] ([Sauro, 2017](https://measuringu.com/wp-content/uploads/2017/08/IntroMetrics2017.pdf)).

### En contra
- En sistemas utilitarios, otro metaanálisis halló que lo útil pesa más que lo disfrutable [Meta] (sin verificar) ([Wu y Lu, 2013](https://aisel.aisnet.org/jais/vol14/iss3/1)).
- Con 303 relatos sobre teléfonos, lo que alegraba era la utilidad y la comodidad, no la belleza. La mala calidad técnica era lo que molestaba (sin verificar) [Encuesta] ([Tuch y Hornbæk, 2015](https://doi.org/10.1145/2724710)). Contradice a Hassenzahl.
- «Deje de deleitar, baje el esfuerzo» es de atención al cliente, no de webs, y no se halló una réplica (sin verificar) [Encuesta] ([HBR, 2010](https://store.hbr.org/product/stop-trying-to-delight-your-customers/R1007L)).
- Que lo atractivo se relacione con recomendar no prueba causa: quien está contento ve todo más bonito.

### Inferencias
- El orden no es una pirámide que se sube por etapas. Lo limpio y familiar se paga desde el día uno; el deleite puntual se guarda para uno o dos momentos.
- Para quien busca trabajo, el pico no es un dibujo. Es «lo vieron», «le respondieron» y «lo citan». Ahí va el cuidado (coincide con el informe móvil, tema 10).

### Vacíos
- No se halló ningún estudio que relacione placer de uso con regresar a una bolsa de trabajo, ni datos del Perú.
- El repositorio de Basilea estaba cerrado por fiestas y MeasuringU rechazó la lectura (403).

---

## 5. Detalles que la gente nota: cuáles tienen evidencia

**Conclusión.** Tres detalles tienen pruebas: volver al mismo lugar, que nada salte y que lo que se toca parezca tocable. La vista previa del chat tiene una guía técnica clara, pero no un efecto medido. Los atajos, el humor en la página de error y la impresión son opinión o caso puntual.

### Hallazgos con su fuente

| Detalle | Evidencia | Qué dice | Qué hacer en Talento |
|---|---|---|---|
| **Vuelta exacta** | Fuerte | 59 % de los sitios de compra falla en al menos una de cuatro expectativas de «Atrás»; 27 % no deshace filtros u orden [Obs] ([Baymard, 2020](https://baymard.com/blog/back-button-expectations)). 13 % devuelve al inicio de la lista, y se vio gente irse por eso [Obs] ([Baymard, 2020](https://baymard.com/research-articles/return-same-place)) | Volver al mismo aviso, con el mismo filtro |
| **Volver al instante** | Fuerte | 1 de cada 5 pasos en celular es atrás o adelante [Obs] ([web.dev](https://web.dev/articles/bfcache)). En una web de noticias, dos semanas con grupo de control: las vueltas instantáneas pasaron de 0,04 % a 54,07 % y las páginas vistas subieron 2,26 % [ECA, contado por la empresa] ([Yahoo! JAPAN](https://web.dev/case-studies/yahoo-japan-news-bfcache)) | Página pública sin `unload` y sin `no-store` |
| **Nada salta** | Media | Al quitar saltos (CLS de 0,2 a 0), 15,1 % más páginas por sesión. Fue antes y después, sin control [Obs] ([Yahoo! JAPAN](https://web.dev/case-studies/yahoo-japan-news)). CLS suma cuánto se corre lo que se ve | CLS de 0,1 o menos en 75 de cada 100 visitas ([umbral](https://web.dev/articles/cls)) |
| **Que se note qué se toca** | Media a fuerte | Con 71 personas en computadora, las pistas débiles sumaron 22 % de tiempo [ECA-lab] ([NN/g, 2017](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/)) | Forma, borde, ícono con palabra o subrayado |
| **Vista previa en WhatsApp** | Guía | Los datos van en los primeros 300 KB del HTML. Imagen con dirección completa, menos de 600 KB y 300 px de ancho o más. Título en dos líneas; descripción de unas 80 letras [Guía] ([Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/)) | Ya es RF-TAL-31. Falta medirlo |
| **Estado vacío** | Opinión con ejemplos | Decir qué pasa, enseñar y dar el camino. Nunca decir «no hay» mientras carga [Opinión] ([NN/g, 2021](https://www.nngroup.com/articles/empty-state-interface-design/)) | Confirma EX-14 |
| **Modo oscuro** | Media | El claro se lee mejor, más aún con letra chica. Aun así, conviene ofrecer el oscuro [Opinión, con revisión de estudios] ([NN/g, 2020](https://www.nngroup.com/articles/dark-mode/)) | Claro de fábrica, oscuro a elección |
| **Atajos de teclado** | Débil | En un producto de escritorio, 5 % de la gente hizo 90 % del uso (sin verificar) [Proveedor] ([Command AI](https://command.ai/blog/selecting-keyboard-shortcuts-for-your-app)). Los expertos casi no se pasan a atajos (sin verificar) [Obs] ([Lane y otros, 2005](https://dblp.uni-trier.de/rec/journals/ijhci/LaneNPS05.html)) | Solo `/` para buscar y `Esc` para cerrar |
| **Página de error con gracia** | Opinión | No se halló ninguna prueba del humor. Lo útil es buscar y volver | El gato, más dos salidas |
| **Impresión** | Caso puntual | GOV.UK define letra de 14 puntos para papel [Guía] ([código](https://github.com/alphagov/govuk-frontend/blob/main/packages/govuk-frontend/src/govuk/settings/_typography-responsive.scss)). Nadie publica cuánta gente imprime | El cartel ya cubre lo que importa |

**Cómo está Talento hoy en la vuelta exacta (leído en el código el 23-dic-2026).** Va mejor que lo común: el filtro queda en la dirección y lo cargado con «Ver más» se recuerda. Pero hay dos cortes, en `aplicaciones/talento/src/lo-cargado.ts`. Lo recordado vence a los 5 minutos. Y si un aviso de la primera página se cerró, la lista empieza de nuevo. Quien iba por el aviso 45 vuelve a ver solo los primeros 20. También se pierde al recargar, y un Android con poca memoria recarga solo las pestañas (inferencia).

### En contra
- La ganancia de 9 % en ingresos de la web de noticias viene de anuncios. No se traslada a Talento.
- Personas con cataratas leen más rápido en oscuro. Por eso la elección tiene que existir (informe móvil, tema 5).
- «75 % se va al ver un error 404» circula sin fuente original. Trátese como mito.

### Inferencias
- Una imagen al compartir de 300 KB o menos deja margen bajo el tope de 600 y carga antes con datos móviles.
- El efecto de los detalles se acumula, pero nadie lo midió junto.

### Vacíos
- No hay dato público de cuántos peruanos usan modo oscuro, imprimen avisos o abren un enlace de WhatsApp por su vista previa. Los tres se pueden medir en Talento.

---

## 6. Contraejemplos: rediseños bonitos que empeoraron el uso

**Conclusión.** Lo que falla casi nunca es la belleza: es cambiar de golpe lo que la gente ya sabía hacer, u obligarla a empezar de nuevo. El segundo error es creer un número grande con muestra chica.

### Hallazgos con su fuente

| Caso | Qué pasó | Causa |
|---|---|---|
| Botones redondos | Un estudio con 919 visitas dijo +55 % de clics. Tres pruebas con 7,1 millones de usuarios dieron +0,21 % en conjunto, sin diferencia clara de cero (p = 0,08) [ECA] ([Kohavi y otros, 2026](https://arxiv.org/abs/2512.24521)) | Muestra chica: solo se ve el efecto si sale exagerado |
| Tienda Marks & Spencer, 2014 | Ventas en línea −8,1 % en las 13 semanas al 28 de junio [Obs] ([Irish Times](https://www.irishtimes.com/business/retail-and-services/sales-slip-at-m-s-due-to-redesigned-website-1.1859118)) | Había que registrarse otra vez y aprender a navegar |
| Snapchat, 2018 | De 191 a 188 millones de personas al día. La empresa lo atribuyó sobre todo al rediseño [Empresa] ([Digital Trends](https://www.digitaltrends.com/social-media/snapchat-re-design-drops-users-second-quarter-2018)) | Se movió lo conocido. Los ingresos subieron 44 % |
| Digg, 2010 | Visitas −26 % en EE. UU. y −34 % en el Reino Unido en un mes [Obs] ([Computerworld](https://www.computerworld.com/article/1515228/users-drop-digg-after-unpopular-redesign.html)) | Se quitó peso a los usuarios más fieles. Ya había una baja previa |
| App de Sonos, 2024 | Ingresos −16 % en un trimestre; arreglarla costaría 20 a 30 millones de dólares (sin verificar) [Obs] ([MacRumors](https://www.macrumors.com/2025/01/13/sonos-ceo-steps-down-after-app-redesign)) | Salió sin funciones que ya existían |
| Wikipedia, 2022 | Al mover el cambio de idioma, sus clics bajaron 44,57 % y hubo que rehacerlo ([MediaWiki](https://www.mediawiki.org/wiki/Reading/Web/Desktop_Improvements/Features)). Hubo quejas por el espacio en blanco y acuerdo aproximado para volver al ancho libre ([votación, 2023](https://en.wikipedia.org/wiki/Wikipedia:V22RFC2)) | Se escondió algo usado. El aire de más se sintió desperdicio |
| Lista sin fin en Etsy | Menos clics, guardados y compras desde la búsqueda ([McKinley](https://mcfunley.com/continuous-experimentation/)) | Se construyó antes de probar la premisa |

### En contra
- Marks & Spencer volvió a crecer en línea en el cuarto trimestre (sin verificar) ([Internet Retailing](https://internetretailing.net/?p=32572)). Parte de la caída es la sorpresa, no el diseño.
- Ninguno de estos casos, salvo los de prueba A/B, separa el rediseño de lo demás que pasó.

### Inferencias
- NN/g aconseja evolucionar de a poco y admite el cambio grande cuando la estructura ya no da más [Opinión] ([NN/g, 2009](https://www.nngroup.com/articles/fresh-vs-familiar-aggressive-redesign/)). Talento tiene pocos usuarios hoy: este es el momento barato para el cambio grande. Después, cambios chicos.
- Una prueba A/B de detalles no tiene sentido con pocas visitas. Con el tráfico inicial sirven cinco personas por ronda y métricas de campo.

### Vacíos
- No hay cifras públicas de rediseños fallidos de bolsas de trabajo.

---

## Reglas que salen de aquí

| Regla | Medida exacta | Por qué, con su fuente | Firmeza |
|---|---|---|---|
| Volver deja en el mismo aviso | Misma tarjeta en el mismo alto, con ±1 tarjeta de tolerancia, tras 30 minutos, tras recargar y aunque un aviso se haya cerrado. En 9 de 10 vueltas | 13 % de los sitios falla y la gente se va ([Baymard](https://baymard.com/research-articles/return-same-place)) | Alta |
| La vuelta es instantánea | La lista y el aviso públicos pasan la prueba de vuelta de Chrome. 0 `unload` y 0 `no-store` en esas páginas | 1 de cada 5 pasos en celular es atrás o adelante ([web.dev](https://web.dev/articles/bfcache)); +2,26 % de páginas ([ECA](https://web.dev/case-studies/yahoo-japan-news-bfcache)) | Alta |
| «Atrás» deshace lo último | Cierra el panel abierto; si no hay, quita el último filtro; si no hay, vuelve de página | 59 % de los sitios falla en algo de esto ([Baymard](https://baymard.com/blog/back-button-expectations)) | Alta |
| Por lotes, nunca sin fin | 20 avisos por lote, con «Ver más». El pie se alcanza siempre | Etsy la retiró ([McKinley](https://mcfunley.com/continuous-experimentation/)); pedir 10 en vez de 30 bajó el INP a menos de la mitad ([redBus](https://web.dev/case-studies/redbus-inp)) | Media a alta |
| Tocar un filtro responde ya | INP de 200 ms o menos en 75 de cada 100 visitas de celular. La opción se marca antes de que lleguen los avisos | [Umbral](https://web.dev/articles/inp); [QuintoAndar](https://web.dev/case-studies/quintoandar-inp) | Alta |
| Nada salta | CLS de 0,1 o menos en 75 de cada 100 visitas. Alto reservado para logo, foto y avisos que llegan tarde | [Umbral](https://web.dev/articles/cls); [Yahoo! JAPAN](https://web.dev/case-studies/yahoo-japan-news) | Media a alta |
| Los dos filtros, siempre a la vista | Oficio y distrito visibles sin abrir un panel, a 360 px y en computadora | +2,4 % en la barra visible ([Airbnb](https://arxiv.org/html/2602.23717v1)) | Media |
| Lo que se toca, lo parece | Cada cosa tocable tiene al menos una pista además del color: relleno, borde de 3 a 1, ícono con palabra o subrayado | 22 % más de tiempo con pistas débiles ([NN/g](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/)) | Media a alta |
| Ícono siempre con su palabra | 0 íconos solos en acciones, salvo cerrar y buscar | Quitar palabras bajó la facilidad ([Google](https://design.google/library/expressive-material-design-google-research)) | Media |
| Lo secundario retrocede | 1 botón lleno por pantalla. 0 líneas divisorias donde alcanza el espacio. Texto secundario, 4,5 a 1 o más | Mecanismo de una herramienta de tareas, sin métricas ([2026](https://linear.app/now/behind-the-latest-design-refresh)) | Media |
| El radio es marca, no palanca | Control 8, panel 12, tarjeta 20. No subir ni probar en A/B | +0,21 % con 7,1 millones ([Kohavi y otros](https://arxiv.org/abs/2512.24521)) | Alta |
| Letra de lectura | 16 px como piso; tareas y requisitos del aviso, 18 px a prueba. Línea de 75 letras o menos | GOV.UK usa 19 en celular ([cambios](https://github.com/alphagov/govuk-frontend/blob/main/CHANGELOG.md)); [75 letras](https://design-system.service.gov.uk/styles/layout/) | Alta en 16 y 75; media en 18 |
| Un paso, una pregunta, sin espera | Cada paso de postular aparece en 200 ms o menos, sin ir a la red. Si no se puede, menos pasos | [GOV.UK](https://designnotes.blog.gov.uk/2015/07/03/one-thing-per-page/) | Media |
| Vista previa del enlace | Puesto en dos líneas, sueldo y distrito en 80 letras, imagen de 300 KB o menos, datos en los primeros 300 KB | [Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/) | Alta en lo técnico; sin dato de efecto |
| Un solo momento especial | 1 por persona: la primera respuesta de un negocio. 1,5 s como mucho y se corta con un toque | [Monzo](https://monzo.com/blog/2022/11/04/how-we-design-magic-moments-at-monzo); informe móvil, tema 10 | Media |
| Publicar por partes | Un cambio grande de lista o de postular sale por porcentajes, con vuelta atrás en minutos | [QuintoAndar](https://web.dev/case-studies/quintoandar-inp); contraejemplos de la sección 6 | Media |

## Qué confirma, matiza o contradice de las reglas EX

**Confirma**
- **EX-03 y EX-18, palabra con ícono.** Quitar palabras baja la facilidad.
- **EX-04.** Decir por qué falló sube los reintentos.
- **EX-06.** Un buscador más visible se usa más (+13,4 % sin cuenta).
- **EX-10 y EX-14.** Una acción principal, y un vacío que enseña.
- **EX-17, tiempos de 90 a 200 ms.** Están en el rango de los sistemas revisados.
- **EX-18, claro de fábrica y oscuro disponible.**

**Matiza**
- **EX-17, «amable».** El radio no sube el uso. La suavidad que falta sale del gris, los bordes suaves, el espacio y el trato. Conviene escribir dos bordes: el del control, fuerte, y el de la tarjeta, suave.
- **EX-18, botón discreto sin subrayar.** Las pistas débiles cuestan tiempo, aunque funcionan con poca densidad y lugar conocido. Se sostiene si pasa la prueba: 9 de cada 10 personas hallan «Volver» y «Reportar» en 5 segundos o menos.
- **EX-14.** Falta decir que un «no hay» nunca sale mientras carga.
- **EX-20.** Falta el CLS, la medida en campo (75 de cada 100 visitas) y la vuelta instantánea. «300 KiB» habla de una pantalla de oficina: la lista pública pide un tope propio y menor.
- **EX-12.** «Nunca se pierde lo escrito» debería alcanzar al lugar: nunca se pierde dónde iba.

**Contradice**
- **EX-18, las entradas abren de noche.** El claro se lee mejor con letra chica, y en la entrada se escribe. Talento ya lo resolvió el 23-dic-2026: su «Entrar» sigue lo elegido. La contradicción queda para el resto del sistema.
- **La lista de Talento vuelve al inicio** a los 5 minutos o si un aviso se cerró. No es una regla EX, sino una decisión del código, y va contra una de las evidencias más firmes de esta nota.

## Cómo supera a las bolsas grandes

Esta nota no midió a las dos bolsas principales del Perú: lo que sigue son inferencias desde los patrones vistos en otras.

1. **Cumplir la vuelta exacta.** Es barato, casi nadie lo cumple entero y se nota en cada aviso que se abre.
2. **Sueldo en todas las tarjetas, no en algunas.** Permite comparar sin abrir. Medida: 100 %.
3. **Tiempo de respuesta real de cada negocio**, contado por el sistema y no por el negocio: «Responde en 3 días». Convierte la promesa en dato. No se halló en los requisitos de hoy. Con menos de 5 postulaciones respondidas no se muestra número.
4. **Postular entero en la web.** Sin bajar nada ni salir a otra página.
5. **Calma como ventaja.** 0 ventanas que tapan, 0 anuncios entre avisos, 0 cuentas regresivas.
6. **Ampliar sin decidir por la persona.** Con pocos resultados: «Ver también en distritos vecinos», a pedido, con lo ampliado a la vista y un botón para quitarlo.
7. **El enlace que se entiende en el chat.** Puesto, sueldo y distrito, sin abrir.

**Orden sugerido.** Primero 1 y 3; luego INP, CLS y peso; después bordes, gris y espacio; al final, el momento especial.

## Las diez cifras de más peso, para verificar

| # | Cifra | Fuente | Población |
|---|---|---|---|
| 1 | Botones redondos: +0,21 % combinado (p = 0,08), frente a +55 % con 919 visitas | [Kohavi y otros, 2026](https://arxiv.org/abs/2512.24521) | 7,1 millones de usuarios, tres sitios |
| 2 | Vuelta instantánea: +2,26 % de páginas vistas en celular | [Yahoo! JAPAN](https://web.dev/case-studies/yahoo-japan-news-bfcache) | Lectores de noticias, Japón, dos semanas |
| 3 | 59 % de los sitios falla en alguna expectativa de «Atrás» | [Baymard, 2020](https://baymard.com/blog/back-button-expectations) | Sitios grandes de compra que revisa Baymard |
| 4 | 13 % devuelve al inicio de la lista | [Baymard, 2020](https://baymard.com/research-articles/return-same-place) | Los mismos |
| 5 | INP de 1 006 a 216 ms, y visitas agendadas +36 % (no solo por eso) | [QuintoAndar, 2025](https://web.dev/case-studies/quintoandar-inp) | Celulares, Brasil, 2024 |
| 6 | Filtros a la vista: +2,4 % de reservas | [Airbnb, 2026](https://arxiv.org/html/2602.23717v1) | Usuarios de alojamiento, mundo |
| 7 | Pistas débiles: 22 % más de tiempo | [NN/g, 2017](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/) | 71 personas, computadora |
| 8 | Belleza y rendimiento: g = 0,12 en general y 0,06 en webs (2019); 0,29 (2026) | [2019](https://www.uni-muenster.de/imperia/md/content/owms/2019_thielsch_et_al.pdf); [2026](https://zenodo.org/records/18777943) | 3 025 y 18 794 personas |
| 9 | 32 KB menos: página completa 17 % antes en 2G | [GOV.UK, 2022](https://insidegovuk.blog.gov.uk/2022/08/15/the-impact-of-removing-jquery-on-our-web-performance) | Teléfono barato simulado |
| 10 | Rediseño con registro obligado: ventas en línea −8,1 % | [Irish Times, 2014](https://www.irishtimes.com/business/retail-and-services/sales-slip-at-m-s-due-to-redesigned-website-1.1859118) | Clientes de una tienda, Reino Unido, 13 semanas |
