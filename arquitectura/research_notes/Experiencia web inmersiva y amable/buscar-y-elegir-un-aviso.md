# Buscar y elegir un aviso de trabajo

> **Correcciones.** Una verificación independiente revisó esta nota. Donde no coincidan, vale [verificacion.md](verificacion.md), parte 3. Lo que más cambia: si el sueldo a la vista trae más postulantes no está resuelto, y el 37 % no mide solo la fecha.

*Nota del 23-dic-2026. Evidencia: ensayos aleatorios en servicios reales [ECA], experimentos de laboratorio [ECA-lab], metaanálisis [Meta], mediciones y pruebas de uso [Obs], normas y guías [Guía], cifras de empresas [Empresa], de proveedores [Proveedor], encuestas [Encuesta] y opinión experta [Opinión]. «(res.)»: solo se leyó el resumen. «(sin verificar)»: la cifra viene de un buscador o de una fuente secundaria.*

**Lo más importante, en cinco líneas**

1. El oficio y el distrito van a la vista desde el primer segundo. Esconderlos en una ventana en el celular bajó de 18,3 % a 17,2 % a quienes abren un aviso.
2. El sueldo manda en los oficios. Publicarlo no trae más postulantes en total: reparte mejor a los que hay.
3. La fecha pesa mucho. Un aviso uno o dos días más viejo recibe 37 % menos interés.
4. La gente mira mucho y abre poco: de cada 100 avisos de la lista abre 4 o 5. La tarjeta decide.
5. Para esta parte hay más pruebas de tiendas y de docentes que de oficios. Lo que falta se prueba con personas de aquí.

**De dónde sale lo que más se cita.** El equipo de un servicio público inglés que publica avisos para escuelas dejó abierta su historia de diseño, con sus pruebas A/B. Es la mejor evidencia pública encontrada sobre pantallas de búsqueda de empleo. Su límite es claro: son docentes de Inglaterra, no personas de oficios del Perú. Aquí se le llama «el servicio público inglés».

**Cómo está Talento hoy** (código leído el 23-dic-2026): la portada tiene un bloque alto con título y bajada, y luego la lista con «Ver más». No hay buscador, filtros ni cuenta de avisos. La tarjeta muestra sueldo, puesto, distrito, oficio, fecha y jornada. En pantallas de 980 px o más, el aviso se abre al lado. El filtro por oficio y distrito está escrito en RF-TAL-40.

---

## 1. La portada

**Conclusión.** La portada responde tres preguntas en la primera pantalla: qué hay aquí, cómo busco lo mío y cuánto pagan. Muestra el buscador y, debajo, avisos de verdad; no pide buscar antes de enseñar algo. La evidencia dice que tener portada o ir directo a la lista da casi igual, así que lo que importa es no estorbar.

**Hallazgos con su fuente**

- **Portada o lista directa: sin diferencia.** El servicio público inglés mandó a la mitad de las visitas directo a la lista (3 al 17-dic-2024). El rebote y los clics cambiaron de forma insignificante, y dejaron la portada. [ECA] ([fuente](https://tv-design-history.herokuapp.com/ab-test-for-having-a-homepage-vs-directing-users-straight-to-the-jobs-search-page/))
- **Casi nadie entra por la portada.** De 14,2 millones de visitas en un año (set-2021 a ago-2022), 9 % llegó a la portada, 35 % a una lista y 19 % directo a un aviso. [Obs] ([fuente](https://tv-design-history.herokuapp.com/posts_archived/2022-11-15-changing-the-homepage-to-be-the-job-listings-page/))
- **Quien llega a la portada quiere buscar.** De 1,29 millones de visitas a ella, 54 % pasó a los resultados, 26 % se fue, 6 % usó una búsqueda popular y 0,29 % entró a su cuenta. Menos de 1 % tocó crear cuenta. [Obs] (misma fuente)
- **Las búsquedas populares ayudan un poco en computadora.** Con enlaces de búsquedas populares hizo clic 8,86 % frente a 7,86 % en computadora, y 6,99 % frente a 6,88 % en celular (200 302 personas, feb-2022). [ECA] ([fuente](https://tv-design-history.herokuapp.com/ab-test-quick-links/))
- **Empujar a crear cuenta cuesta búsquedas.** Una barra fija subió las cuentas de 150 a 280 por cada 100 000 personas, pero 1 400 personas menos completaron una búsqueda. La descartaron (209 526 personas, mar a abr-2021). [ECA] ([fuente](https://tv-design-history.herokuapp.com/ab-test-account-creation/))

**En contra**

- El mismo equipo pensó que mostrar la lista al inicio, con la cuenta de avisos, daba credibilidad. La prueba posterior no halló ventaja. Mostrar la lista no hace magia.
- Una cuenta de avisos sirve cuando el número es grande. Con pocos avisos, un número chico en letras grandes puede restar confianza. No se halló un estudio que lo mida.

**Inferencias**

- Como solo una parte chica entra por la portada, **cada página es una portada**: el aviso y la lista filtrada tienen que explicar solos dónde está la persona y dejarla buscar.
- Con pocos avisos, conviene decir la cuenta del resultado («12 avisos en San Juan de Lurigancho») y no el total del Perú.
- Un bloque alto con título y bajada empuja los avisos fuera de la primera pantalla. En un teléfono de 360 px de ancho, con las barras del navegador, quedan unos 640 px útiles (cálculo propio, por medir en un A07). Ahí caben título de dos líneas, dos campos, un botón y el inicio de la primera tarjeta, si el bloque no pasa de unos 420 px.
- Que asome la primera tarjeta, al menos 80 px, avisa que hay más abajo.
- Los oficios más pedidos van como accesos de un toque: 4 a 6, con su cuenta.

**Vacíos.** No hay una prueba pública de portada con personas de oficios, ni en español. No se sabe desde qué número una cuenta de avisos ayuda.

---

## 2. El buscador

**Conclusión.** Se escribe para hallar y se elige de la lista: las dos cosas van juntas. El buscador perdona tildes, errores y nombres distintos del mismo oficio, y nunca ofrece algo que lleva a cero avisos. Para quien lee o escribe con esfuerzo, el buscador que corrige vale más que cualquier filtro.

**Hallazgos con su fuente**

*Sugerencias al escribir*

- **Todos las tienen, pocos las hacen bien.** 80 % de las tiendas grandes sugiere al escribir y solo 19 % lo hace del todo bien. Baymard pide un máximo de 10 sugerencias en computadora y de 4 a 8 en celular, resaltar lo que se predice y no lo tecleado, permitir el teclado y no usar barra de desplazamiento dentro de la lista (ago-2022). [Obs] ([fuente](https://baymard.com/blog/autocomplete-design))
- **Se usan menos de lo que se cree.** Las personas eligieron una sugerencia en 23 % de las ocasiones (31 de 136, margen de 7 puntos, 2018). En el celular funciona mejor el texto simple. [Obs] ([fuente](https://www.nngroup.com/articles/site-search-suggestions/))
- **Cómo se construye para que la lea un lector de pantalla:** campo con rol `combobox`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, y flechas, Enter y Escape. El patrón no cubre bien el toque: hay que probarlo con TalkBack. [Guía] ([W3C](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/))

*Errores de escritura y nombres distintos*

- **Quien lee poco también sufre al escribir.** En una prueba con 50 personas (2005, computadora), quienes leen con dificultad tenían problemas para escribir lo que buscaban y tocaban el primer resultado aunque no fuera el mejor. Con el sitio reescrito en palabras simples, su éxito subió de 46 % a 82 %, y el de quienes leen bien, de 68 % a 93 %. [Obs] ([fuente](https://www.nngroup.com/articles/writing-for-lower-literacy-users/))
- **69 % de las tiendas no sugiere bien cuando hay un error de tipeo** (sin verificar). [Obs] ([fuente](https://baymard.com/blog/offer-autocomplete-suggestions-for-misspellings))
- **Las búsquedas que más fallan no son las raras.** En más de 170 sitios, fallan las abreviaturas en 54 %, buscar por el uso en 43 % y describir un problema en 37 %; la búsqueda exacta falla en 12 % (act. abr-2026). [Obs] ([fuente](https://baymard.com/blog/ecommerce-search-query-types))
- **El clasificador peruano ayuda, pero no alcanza.** El Clasificador Nacional de Ocupaciones 2015 del INEI ya reúne bajo un mismo grupo «mozo», «mesero», «hostess» y una clase de «azafata». También junta «gasfitero» con «plomero», y registra «jalador», «impulsador», «reponedor», «remallador» y «conductor de mototaxi». En su texto no aparecen «barista», «delivery» ni «counter», y «motorizado» solo describe vehículos (búsqueda propia en el PDF, 472 páginas). [Guía] ([fuente](https://www.inei.gob.pe/media/Clasificador_Nacional_de_Ocupaciones_2015_publicado.pdf))

*Cero resultados*

- **Casi la mitad de los sitios deja a la persona en un callejón sin salida.** Los consejos de ortografía no bastan. Sirve ofrecer una categoría vecina, otra búsqueda o ayuda (act. feb-2025). [Obs] ([fuente](https://baymard.com/blog/no-results-page))
- **Ofrecer una zona más amplia con su cuenta no hizo milagros.** 18,67 % frente a 18,47 % halló un aviso (margen de 0,16; 439 120 personas, may a jun-2021). La alerta por correo la creó 0,38 % en ambos grupos. [ECA] ([fuente](https://tv-design-history.herokuapp.com/ab-test-radius-expansion/))

*Oficios parecidos*

- **Mostrar oficios vecinos abre puertas.** En Edimburgo, con unas 300 personas sin empleo, sugerir ocupaciones relacionadas subió 44 % las entrevistas; entre quienes buscaban en un solo oficio, 75 %. [ECA-lab] ([fuente](https://docs.iza.org/dp10068.pdf))
- **Se repitió fuera del laboratorio.** Un ensayo posterior en el Reino Unido, con personas que llevaban mucho tiempo sin empleo, halló efectos positivos en conseguir trabajo estable, claros en quienes buscaron al menos una vez (res.). [ECA] ([fuente](https://docs.iza.org/dp15452.pdf))

*Zona y tiempo de viaje*

- **Ir lejos pesa.** En Lima se van 1 h 43 min al día en ir y volver, 13 distritos pasan de 2 horas y solo 18 % de los empleos formales queda a menos de 45 minutos en transporte público (informe de una consultora citado en un editorial, mar-2026). [Obs] ([fuente](https://elcomercio.pe/opinion/editorial/el-costo-del-trafico-de-lima-noticia/)). Un estudio del Banco Central con encuestas de 2010 y 2024 confirma que una parte alta viaja más de 2 horas y que Lima norte está peor (res.). [Obs] ([fuente](https://ideas.repec.org/p/rbp/wpaper/2025-009.html))
- **La distancia quita postulaciones.** En Chile, la probabilidad de postular a un aviso parecido baja de 25 % a distancia cero a cerca de 10 % a 600 km. [Obs] ([fuente](https://bfi.uchicago.edu/wp-content/uploads/2026/11/BFI_WP_2026-148.pdf)).
- **El mapa no es la respuesta.** Con mapa y lista juntos, 95 % tocó la lista, y hallar un aviso no cambió (246 500 búsquedas, may a jun-2022; sin prueba estadística). [Obs] ([fuente](https://tv-design-history.herokuapp.com/ab-test-map-based-search-results/))

**En contra**

- Las sugerencias se eligen en menos de una de cada cuatro ocasiones. Si demoran o tapan el campo, estorban más de lo que ayudan.
- Un sinónimo mal puesto confunde. «Azafata» puede ser de restaurante, de evento o de avión: hay que mostrar el oficio elegido y dejar cambiarlo.
- El ensayo de Edimburgo es chico y se hizo en computadora, en un lugar supervisado.

**Inferencias**

- La lista de puestos (unos 390) y la de distritos (1 874) caben en el teléfono. Con una búsqueda dentro del navegador, la sugerencia sale sin esperar a la red. Peso estimado: menos de 40 KiB comprimidos las dos, y se bajan al tocar el campo, no antes (cálculo propio, por medir).
- Los sinónimos son **un dato**, no código: una tabla de nombres por oficio y país, que crece con lo que la gente escribe y no encuentra. Lo escrito sin resultado se guarda sin decir quién lo escribió.
- Primera lista de sinónimos por comprobar con personas: motorizado, repartidor, delivery; mozo, mesera, azafata, anfitriona; ayudante de cocina, cocinero; counter, recepcionista; reponedor, almacenero; costurera, remalladora, confeccionista; vigilante, agente de seguridad; gasfitero, plomero.
- Talento solo publica el distrito. No puede decir «a 25 minutos» sin inventar. Sí puede ofrecer **distritos vecinos** con su cuenta. El tiempo de viaje queda para cuando el negocio acepte mostrar un punto aproximado.
- Las búsquedas recientes (3 a 5) se guardan en el teléfono, se borran con un toque y salen al tocar el campo vacío.

**Vacíos.** No se halló ningún estudio sobre cómo busca oficios una persona en el Perú, ni una prueba que mida filtrar por tiempo de viaje en una bolsa de trabajo. La cifra de tiendas no se traslada tal cual a empleos.

---

## 3. Los filtros

**Conclusión.** Pocos, a la vista y con su cuenta. Oficio y distrito no son filtros: son la búsqueda y siempre se ven. Los demás (sueldo desde, turno, sin experiencia) van en un panel corto. En el celular se aplican con un botón que dice cuántos avisos quedan; en computadora, al instante si la respuesta llega en menos de un segundo.

**Hallazgos con su fuente**

- **Esconder los campos en el celular sale caro.** Con oficio y lugar dentro de una ventana, 17,2 % abrió un aviso; a la vista, 18,3 % (188 927 personas, nov-2021 a ene-2022). La ventana subió el uso de filtros de 3,1 % a 4,3 %, pero 27,0 % afinaba su búsqueda sin ella y solo 20,1 % con ella. Los volvieron a dejar a la vista. [ECA] ([fuente](https://tv-design-history.herokuapp.com/ab-test-mobile-search-result-popup/))
- **Más de la mitad corrige su búsqueda.** 53 % la afina antes de hallar un aviso que abre. [Obs] (misma fuente)
- **Usar más filtros no es hallar más.** En computadora, subir los campos de oficio y lugar llevó el uso de filtros de 11,7 % a 16,1 %, y abrir un aviso quedó igual: 30,25 % y 30,34 % (74 478 personas). [ECA] ([fuente](https://tv-design-history.herokuapp.com/ab-test-desktop-search-result-filters/))
- **Lo abierto se usa casi el doble que lo plegado.** Con los filtros abiertos en vez de plegados, las búsquedas con filtro pasaron de cerca de 10 % a cerca de 18 % (2021; antes y después, sin grupo de comparación). [Obs] ([fuente](https://tv-design-history.herokuapp.com/filter-updates/))
- **Un filtro de más casi no se usa.** El filtro por materia lo usó cerca de 1 %: 3 % en computadora y 0,5 % en celular (264 313 personas). [ECA] ([fuente](https://tv-design-history.herokuapp.com/ab-test-subject-filters/))
- **Un botón gris de «filtros» no se ve en el celular.** Dos equipos del mismo ministerio lo hallaron: la gente pedía filtros que ya existían. Pasaron a un botón de ancho completo, con los filtros puestos como etiquetas. El botón de aplicar funciona mejor abajo del panel. [Obs] ([fuente 1](https://tv-design-history.herokuapp.com/making-search-filters-more-obvious-on-mobile/), [fuente 2](https://becoming-a-teacher.design-history.education.gov.uk/find-teacher-training/researching-filters-across-government))
- **Cómo se arman.** De 5 a 10 atributos, no más de 20; cuenta por opción; varios valores a la vez (14 % de los sitios no lo permite). En celular, un botón fijo que dice cuántos resultados hay y se actualiza solo. [Obs] ([fuente](https://baymard.com/blog/ecommerce-filter-ui))
- **Lo que está puesto se ve y se quita ahí mismo.** 28 % de los sitios no muestra un resumen de filtros puestos. En celular sirve una fila que corre de lado, con la última etiqueta cortada a la mitad, y además el número escrito. Un número solo no basta (act. may-2026). [Obs] ([fuente](https://baymard.com/blog/how-to-design-applied-filters))
- **¿Al instante o con botón?** NN/g recomienda aplicar en conjunto en el celular, y al instante solo si responde en menos de un segundo, sin mover la lista bajo el dedo. [Opinión] ([fuente](https://www.nngroup.com/articles/applying-filters/))

**En contra**

- Los filtros se usan poco: entre 3 % y 18 % según la pantalla. Un panel grande cuesta más de lo que rinde. Es mejor invertir en la búsqueda y en la tarjeta.
- En un oficio con 8 avisos en el distrito, filtrar deja la lista vacía. Con pocos avisos, los filtros que no cambian nada sobran.

**Inferencias**

- Orden para un trabajo de oficio: distrito, oficio, sueldo desde, turno y «sin experiencia». El distrito va primero porque descarta más rápido, y el sueldo porque es lo que manda (sección 4).
- El sueldo se elige con 4 o 5 escalones armados con los avisos que hay, no con una barra deslizante: tocar un escalón de 48 px es más fácil que acertar en una barra. Los escalones salen de los datos, nunca del código.
- **El distrito acepta varios.** RF-TAL-40 hoy permite uno de cada uno. Quien vive en el borde de tres distritos hoy tendría que buscar tres veces.
- Un filtro se muestra solo si parte la lista en dos: si todos los avisos son de día, «turno» no sale.
- Todo queda en la dirección de la página con palabras legibles, así se comparte por WhatsApp y «Atrás» lo respeta.
- El filtro elige avisos, nunca personas. Ninguno pregunta edad ni sexo.

**Vacíos.** Nadie publica qué filtros usan las personas de oficios. Que «turno» y «sin experiencia» vayan entre los cinco es criterio propio.

---

## 4. La lista

**Conclusión.** La tarjeta decide: por cada 100 avisos de una lista se abren 4 o 5. Primero el sueldo con su unidad y el puesto, luego distrito, turno y fecha. «Ver más» gana por poco a las páginas y con claridad al desplazamiento sin fin, siempre que al volver la persona caiga en el mismo punto.

**Hallazgos con su fuente**

*Qué se mira y qué mueve a postular*

- **El embudo real.** En Edimburgo, cada persona tuvo en pantalla 528 avisos por semana, abrió 24, guardó 9,9 y postuló a 2,4 (295 personas sin empleo, computadora). Abrir es 4,5 % de lo listado (cálculo propio). [ECA-lab] ([fuente](https://docs.iza.org/dp11814.pdf))
- **El sueldo atrae, pero no es lo único.** En ese estudio, 1 % más de sueldo dio entre 0,7 y 0,9 % más guardados. Aun así, 42 % de quienes guardaron el aviso que pagaba menos no guardó su gemelo mejor pagado. [ECA-lab] (misma fuente)
- **En los oficios el sueldo va primero.** En Uruguay, el sueldo publicado mueve las postulaciones en las ocupaciones de menor calificación y no en las de mayor. En las primeras, los beneficios solo suman cuando el aviso no dice el sueldo (bolsa grande del país, 2011 a 2020; autoras de la OIT entre ellos). [Obs] ([fuente](https://docs.iza.org/dp17211.pdf))
- **Publicar el sueldo reparte, no multiplica.** En Adís Abeba, con 447 avisos reales de 315 negocios chicos y medianos (2022), mostrar el sueldo no cambió el total de postulantes. Subió la respuesta al sueldo de 0,6 a 0,7: el que paga más recibe más, y el que paga menos, menos. La calidad de quienes postulan no cambió. [ECA] ([fuente](https://docs.iza.org/dp18220.pdf))
- **La fecha.** El aviso publicado uno o dos días antes que su gemelo recibió 37 % menos interés en Edimburgo. En una bolsa de tecnología de EE. UU., 45 % de 125 millones de postulaciones fue a avisos de 48 horas o menos, y 60 % a los de 96 horas o menos. [ECA-lab] [Obs] ([fuente 1](https://docs.iza.org/dp11814.pdf), [fuente 2](https://docs.iza.org/dp16903.pdf))
- **Qué se mira en el aviso.** Un mapa de calor de una red profesional con 450 personas (2018) puso primero el pago y los beneficios, y al final la cultura de la empresa. [Empresa] ([fuente](https://www.shrm.org/topics-tools/news/talent-acquisition/salary-important-part-job-ad)). En el Reino Unido, 66 % dice que el sueldo es lo más importante del aviso y 41 % no postularía sin verlo (2026, encuesta de una bolsa, sin verificar). [Encuesta] ([fuente](https://www.staffingindustry.com/news/global-daily-news/uk-candidates-wont-apply-for-a-job-if-the-ad-skips-the-salary))
- **El puesto dice casi todo del sueldo.** En una bolsa de EE. UU., las palabras del título explican más de 90 % de la variación del sueldo publicado (res.). Un título preciso vale mucho. [Obs] ([fuente](https://docs.iza.org/dp9071.pdf))
- **El horario flexible se dice en la tarjeta.** Los avisos que lo decían recibieron cerca de 30 % más postulantes en una primera ronda y 20 % en la segunda (Reino Unido, 2019; 780 000 avisos en la primera). Los autores avisan que es una sobreestimación probable. [Obs] ([fuente](https://assets.publishing.service.gov.uk/media/603fa8aae90e077dcfb91339/Encouraging_employers_to_advertise_jobs_as_flexible.pdf))

*Cómo se arma la tarjeta*

- **Los mismos datos, en el mismo lugar.** 64 % de las tiendas no muestra los mismos datos en productos parecidos, y 40 % no separa un dato de otro. Un listado difícil de recorrer estorbó casi tanto como no dar el dato (2023). Si falta algo, se dice que falta. [Obs] ([fuente](https://baymard.com/blog/list-item-design-ecommerce))
- **Una tarjeta, un solo toque.** En el teléfono, varias zonas que llevan a lugares distintos confunden (sin verificar). [Obs] ([fuente](https://baymard.com/blog/mobile-product-list-hit-areas))
- **Lo visto cambia de aspecto.** Es una costumbre de la web desde 1993. Marcarlo evita abrir dos veces lo mismo. [Opinión] ([fuente](https://www.nngroup.com/articles/change-the-color-of-visited-links/))

*Páginas, «Ver más» o sin fin*

- **«Ver más» salió mejor en pruebas de uso** (más de 50 sitios, 2016). En el celular, tandas de 15 a 30. Con el desplazamiento sin fin la gente ve más y lee menos, y no alcanza el pie. [Obs] ([fuente](https://www.smashingmagazine.com/2016/03/pagination-infinite-scrolling-load-more-buttons/))
- **Sin fin no, si se busca algo concreto,** se compara o la red es mala (2022). [Opinión] ([fuente](https://www.nngroup.com/articles/infinite-scrolling-tips/))

*Volver*

- **En el celular, una de cada cinco navegaciones es Atrás o Adelante;** en computadora, una de cada diez. El navegador puede devolver la página al instante desde su memoria. Una cabecera `no-store` en la página o una conexión abierta puede impedirlo (act. oct-2026). [Guía] ([fuente](https://web.dev/articles/bfcache))
- **Volver al inicio de la lista hace que la gente se vaya.** Pasa en 13 % de los sitios. En el teléfono es peor: 40 elementos ocupan unas 20 pantallas (2020). [Obs] ([fuente](https://baymard.com/blog/return-same-place))
- **Más de la mitad de los sitios falla en «Atrás».** 59 % rompe al menos una de cuatro expectativas; los filtros, en 27 % (sin verificar). [Obs] ([fuente](https://baymard.com/blog/back-button-expectations))

*Lado a lado*

- **Solo hay guías, no pruebas.** Microsoft recomienda lista y detalle juntos desde 641 px, y uno a la vez por debajo. [Guía] ([fuente](https://learn.microsoft.com/windows/apps/design/controls/list-details)). Apple pide que lo elegido siga marcado en la lista. [Guía] ([fuente](https://developer.apple.com/design/human-interface-guidelines/split-views))

**En contra**

- **El sueldo a la vista puede bajar postulaciones.** En Chile, los avisos con sueldo recibieron 13,2 % menos, sobre todo los que pagan poco (184 920 avisos). [Obs] ([fuente](https://mpra.ub.uni-muenchen.de/91756/1/MPRA_paper_91756.pdf)). Un trabajo de 2025, con dos de los mismos autores, [lo repite](https://bfi.uchicago.edu/wp-content/uploads/2026/11/BFI_WP_2026-148.pdf): 0,96 puntos menos de probabilidad en personas sin empleo y 2,72 en quienes ya trabajan. Ahí publicar es voluntario, así que se comparan negocios distintos. El ensayo de Etiopía, que sí sorteó, no halló cambio en el total.
- **A favor de las páginas.** En un experimento con teléfonos (2016), con páginas se hallaron más documentos útiles y se tocó antes que desplazando (res., sin tamaño de muestra). [ECA-lab] ([fuente](https://www.microsoft.com/en-us/research/?p=434346))
- **La fecha no pesa igual para todos.** En Chile cada semana más de antigüedad casi no cambia nada: 0,087 puntos menos en personas sin empleo y cero en quienes trabajan.
- **Contar postulantes.** Decir cuántas personas postularon subió 3,5 % las postulaciones terminadas en un ensayo con 2,3 millones de personas (sin verificar). [ECA] ([fuente](https://docs.iza.org/dp10372.pdf)). Era una red profesional: en oficios podría desanimar.

**Inferencias**

- **Orden de la tarjeta:** sueldo con su unidad, puesto, distrito con provincia, turno o jornada, «Sin experiencia» si aplica, y fecha. Son seis datos, en cuatro líneas y con un alto de 132 a 168 px. En el teléfono de referencia entran cuatro, o algo más.
- Entre sueldo y puesto primero, la evidencia no decide. El seguimiento ocular más citado puso primero el título, con 15 personas (2013, sin verificar). Talento puede dejar el sueldo arriba, como hoy, y probarlo.
- **«Negocio verificado» no va en cada tarjeta:** si todos lo están, no ayuda a elegir. Se dice una vez arriba de la lista y con detalle dentro del aviso.
- **Lo que sí ayuda a elegir** es cuánto demora en responder ese negocio, cuando haya datos suficientes. Un negocio nuevo dice «Negocio nuevo en Talento», sin castigo.
- Los estados «Visto», «Guardado» y «Ya postuló» se dicen con palabra e ícono. «Visto» baja el tono del puesto, nunca el del sueldo, y conserva el contraste AA.
- **Orden de la lista:** del más nuevo al más viejo, y se dice arriba. Es simple, se explica en una frase y coincide con lo que la gente prefiere.
- En computadora, lado a lado: lista de 360 a 400 px, aviso de 560 a 720 px y flechas para pasar de uno a otro. Si nadie eligió, el panel invita a elegir. No abre el primero solo, porque contaría como visto algo que nadie tocó.

**Vacíos.** No hay un estudio público que compare lado a lado con página completa en avisos de trabajo. Tampoco seguimiento ocular con personas de oficios, ni en celular.

---

## 5. El aviso

**Conclusión.** En la primera pantalla se responde si conviene: qué es, cuánto paga, dónde, en qué horario y qué piden. Los requisitos son pocos y separan lo indispensable de lo que suma. Quitar requisitos opcionales sube las postulaciones de todos.

**Hallazgos con su fuente**

- **Menos requisitos, más postulantes.** Quitar los opcionales subió 7 % las postulaciones, parejo en hombres y mujeres (60 000 personas, más de 600 puestos de una empresa tecnológica global) (res.). [ECA] ([fuente](https://www.rand.org/pubs/external_publications/EP70613.html))
- **Mito: «ellas postulan solo con el 100 % de los requisitos; ellos, con el 60 %».** No tiene datos detrás. Un experimento en línea con 10 468 personas del Reino Unido halló 55,7 % en mujeres y 52,1 % en hombres. La diferencia existe y es chica. [ECA-lab] ([fuente](https://www.bi.team/wp-content/uploads/2022/03/Gender-differences-in-response-to-requirements-in-job-adverts-March-2022.pdf))
- **Las palabras con género pesan poco.** En unos 300 000 avisos, un tono más femenino movió cerca de 0,3 % la mezcla de postulantes (2023, sin verificar). [Obs] ([fuente](https://econpapers.repec.org/RePEc:inm:ormnsc:v:69:y:2023:i:11:p:6912-6939)). En español, el lenguaje neutro atrajo más mujeres a avisos de tecnología, pero solo cuando los demás avisos no lo usaban. A gran escala, el efecto podría ser insignificante (res.). [ECA] ([fuente](https://ideas.repec.org/p/nbr/nberwo/31314.html))
- **La ley peruana sí importa aquí.** El aviso no puede pedir un sexo, y todo requisito tiene que salir de una necesidad del puesto. Sunafil recomienda «personal de ventas» en lugar de «vendedor» (27-set-2026). La norma de fondo es la Ley 26772; no se comprobó su texto vigente. [Guía] ([fuente](https://elperuano.pe/noticia/305582-necesitas-personal-y-vas-a-publicar-un-aviso-de-empleo-recomendaciones-para-evitar-discriminacion))
- **Palabras simples ayudan a todos,** también a quien lee bien (sección 2). La base sobre lectura en el Perú, la frase de 15 a 20 palabras y el ícono con su palabra ya están en el informe móvil, temas 6 y 7.
- **Señales de una oferta falsa, según el Ministerio de Trabajo** (9-dic-2026): piden un depósito, no explican las funciones, la empresa no se puede identificar o piden datos por enlaces dudosos. [Guía] ([fuente](https://elperuano.pe/noticia/310717-cuidado-al-buscar-trabajo-estas-senales-pueden-revelar-una-falsa-oferta-de-empleo))

**En contra**

- **El largo ideal no se conoce.** Una red profesional dice que los avisos de menos de 150 palabras reciben 17,8 % más postulaciones que los de 450 a 600 (2019, sin verificar) [Empresa]. Un proveedor halla que convierten mejor los de 250 a 2 000 (sin verificar). [Proveedor] ([fuente](https://www.shrm.org/topics-tools/news/technology/study-job-seekers-abandon-online-job-applications)). Ninguno está revisado por pares.
- **El botón fijo tiene pruebas cruzadas.** Hay tiendas que ganan 8 a 10 % y otras que pierden cerca de 3 % por visita (blogs de agencias, sin verificar). [Proveedor] ([una a favor](https://zipify.com/mobile-sticky-button-split-test-results/), [una en contra](https://convertibles.dev/blogs/optimization/does-sticky-add-to-cart-increase-conversions)). Sirve en páginas largas y sobra si el botón ya se ve.
- **Los avisos parecidos distraen poco y rinden poco.** Al costado recibieron más clics que abajo (2,64 % frente a 2,03 %), pero menos gente bajó los documentos para postular (16,86 % frente a 17,21 %, con 85 % de confianza). [ECA] ([fuente](https://tv-design-history.herokuapp.com/ab-test-similar-jobs-position/))
- Quitar requisitos trajo más gente, pero no una mezcla más diversa. No hay que prometerlo.

**Inferencias**

- **Orden:** puesto, sueldo con unidad, distrito, horario y días, «Lo indispensable», «Lo que hará», «Suma si tiene», «Lo que paga además», quién es el negocio y cuándo se publicó. Hoy «Lo que piden» va después de las tareas. Subirlo ahorra lectura a quien no cumple.
- **Medio minuto son unas 75 a 100 palabras** para quien lee entre 150 y 200 por minuto. Lo que decide debe caber ahí; el resto queda más abajo.
- Lo indispensable: hasta 3 puntos. Si el negocio escribe más, el formulario pregunta cuál se puede aprender en el puesto.
- La confianza se muestra con hechos: razón social, RUC activo, desde cuándo está en Talento, cuánto demora en responder y «Nadie paga por postular» junto al botón.
- El botón «Quiero postular» queda fijo al pie en el celular porque el aviso pasa de una pantalla. En computadora va arriba, dentro del panel, y se queda a la vista. No se repite dos veces en la misma pantalla.

**Vacíos.** No hay pruebas publicadas del botón fijo en avisos de trabajo, ni del orden de las secciones con personas de oficios.

---

## 6. ¿Demasiadas opciones?

**Conclusión.** Tener muchos avisos no es el problema; tener que compararlos con esfuerzo, sí. El efecto promedio de la sobrecarga es casi cero. Aparece cuando la tarea es difícil y la persona no tiene claro qué quiere. No se esconden avisos: se facilita comparar.

**Hallazgos con su fuente**

- **El estudio famoso.** Con 24 mermeladas compró 3 %; con 6, 30 % (2000, sin verificar). [ECA] ([fuente](https://faculty.washington.edu/jdb/345/345%20Articles/Iyengar%20&%20Lepper%20%282000%29.pdf))
- **El promedio de todos los estudios.** 50 experimentos y 5 036 personas: efecto medio casi cero, con mucha variación (2010, res.). [Meta] ([fuente](https://econpapers.repec.org/RePEc:oup:jconrs:v:37:y:2010:i:3:p:409-425))
- **Cuándo sí aparece.** 99 observaciones y 7 202 personas: con tarea difícil, opciones complejas, gustos inciertos y ganas de hacer poco esfuerzo (2015, res.). [Meta] ([fuente](https://www.kellogg.northwestern.edu/academics-research/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual/))

**En contra**

- Buscar trabajo cumple varias de las condiciones de riesgo: es difícil, importa y las opciones son complejas. El promedio cero no autoriza a mostrar una pared de avisos.

**Inferencias**

- Tandas de 15 en el celular y 30 en computadora, con un final claro: «Vio 15 de 48».
- Guardar y comparar hasta 3 avisos lado a lado en sueldo, distrito y horario ayuda más que esconder opciones.
- Nunca «elegidos para usted» sin decir por qué. Los oficios vecinos se ofrecen como enlace y la persona decide.

**Vacíos.** No se halló un experimento de sobrecarga con avisos de trabajo y personas de oficios.

---

## 7. Avisos fantasma, repetidos y vencidos

**Conclusión.** Un aviso que ya no existe gasta el tiempo y la esperanza de quien menos tiene. Pasa mucho, aunque casi todas las cifras son flojas. La solución es de datos antes que de pantalla: el aviso vence, el negocio confirma y la fecha se ve.

**Hallazgos con su fuente**

- **Los avisos llenos se quedan publicados.** En un gran sitio de clasificados de EE. UU., los avisos se reparten parejo por semana de antigüedad: señal de que no se retiran al llenarse. En una plataforma de alojamiento, 15 % de los primeros intentos falló por información vieja. [Obs] ([fuente](https://docs.iza.org/dp13704.pdf))
- **Un aviso vive poco.** En la bolsa de tecnología de EE. UU., la mitad de los avisos duró 7 días o menos (media, 9,4). Y 19 % de los que publica directo la empresa no recibió a nadie en 14 días. [Obs] ([fuente](https://docs.iza.org/dp16903.pdf))
- **«Hasta 21 % de los avisos son fantasma»: con cuidado.** Sale de 269 347 reseñas de entrevistas leídas por un modelo de lenguaje, no de contar avisos. Con palabras clave daba 1,6 %. [Obs] ([fuente](https://arxiv.org/abs/2410.21771))
- **Los repetidos.** Un proveedor que recoge avisos en ocho países dice que cada uno se publica de 2 a 5 veces, y que de 50 a 80 % son copias (sin verificar). Cuenta entre muchos sitios, no dentro de uno. [Proveedor] ([fuente](https://www.textkernel.com/newsroom/online-job-postings-have-many-duplicates-but-how-can-you-detect-them-if-they-are-not-exact-copies-of-each-other/))
- **Ya hay ley en otra parte.** En Ontario, desde el 1-ene-2026, las empresas de 25 personas o más deben decir en el aviso si el puesto existe hoy y cuánto pagan, y avisar el resultado a quien entrevistaron en 45 días. [Guía] ([fuente](https://www.littler.com/news-analysis/asap/canada-new-ontario-job-posting-requirements-force-january-1-2026))

**En contra**

- Un aviso viejo no siempre es falso: en oficios con mucha rotación el puesto se abre cada semana. Hay que decir «busca siempre», no castigarlo.

**Inferencias**

- A los 7 días sin movimiento, el negocio recibe una pregunta con dos botones: «Sigo buscando» y «Ya encontré». Sin respuesta en 3 días, el aviso se pausa y se le dice cómo volver a mostrarlo.
- La tarjeta dice «Publicado hace 3 días» y, si el negocio lo confirmó, «Confirmado hoy». Volver a publicar no borra la primera fecha.
- Un aviso cerrado no muestra error. Dice que ya no recibe postulaciones y ofrece hasta 3 del mismo oficio y distrito. RF-TAL-31 pide no dar datos del aviso cerrado: se ofrece la búsqueda, no sus datos.
- Mismo negocio, puesto y distrito con dos avisos abiertos: se avisa al publicar y se propone sumar vacantes al primero.

**Vacíos.** No hay cifras del Perú sobre avisos falsos, vencidos o repetidos. Tampoco se halló una ley peruana que obligue a publicar el sueldo.

---

## Reglas que salen de aquí

| Regla | Medida exacta | Por qué | Firmeza |
|---|---|---|---|
| Oficio y distrito siempre a la vista | Dos campos de 48 px o más, visibles sin tocar nada a 360 px de ancho, en portada y lista. Nunca dentro de una ventana | 18,3 % frente a 17,2 % abre un aviso (188 927 personas) [ECA] | Alta en el sentido; media en oficios |
| La portada enseña avisos | A 360 × 640 px asoma la primera tarjeta, 80 px o más. Bloque de bienvenida de 420 px o menos, con el buscador incluido | 54 % de quien llega pasa a resultados [Obs]; la medida es cálculo propio | Media |
| Ninguna cuenta estorba la búsqueda | 0 barras, ventanas o avisos de registro antes de tocar «Quiero postular» | 1 400 búsquedas menos por 130 cuentas más, por cada 100 000 [ECA] | Alta |
| Sugerencias cortas y rápidas | 4 a 8 en celular, 10 como máximo en computadora; filas de 48 px; salen en 200 ms o menos; 0 sugerencias que lleven a cero avisos | Baymard y NN/g [Obs] | Media |
| El buscador perdona | Encuentra sin tildes, con 1 error en palabras de 4 a 7 letras y 2 en las de 8 o más. 95 % de una lista de 100 búsquedas reales de prueba halla su oficio | Quien lee poco escribe con errores [Obs]; los umbrales son propios | Media |
| Los sinónimos son un dato | Cada oficio, 1 nombre visible y sus otros nombres en una tabla por país. Se revisa cada mes lo escrito sin resultado | INEI y tipos de búsqueda que fallan [Guía] [Obs] | Media |
| Cero avisos nunca es el final | 3 salidas o más, cada una con su cuenta: quitar un filtro, distritos vecinos, oficios parecidos | Casi 50 % no da salida [Obs]; oficios parecidos, 44 % más entrevistas [ECA-lab]. En contra: ampliar la zona solo sumó 0,2 puntos [ECA] | Media |
| Pocos filtros | 5 al inicio, 10 como máximo. Se ve solo el que parte la lista | Un filtro de más lo usa 0,5 % en celular [ECA] | Media |
| El botón de aplicar dice cuántos | En celular, botón fijo al pie de 48 px o más: «Ver 34 avisos». En computadora, al instante si responde en 1 s o menos | Baymard [Obs], NN/g [Opinión] | Media |
| Lo puesto se ve y se quita | Una etiqueta por filtro, de 48 px de zona de toque, y «Quitar todo» desde 2. Todo queda en la dirección | 28 % de los sitios no lo muestra [Obs] | Media |
| Tarjeta de seis datos, siempre iguales | Sueldo con unidad, puesto, distrito, turno, «sin experiencia» si aplica, fecha. Mismo orden en el 100 % de las tarjetas. Un solo destino por toque | El sueldo manda en oficios [Obs]; 64 % de las tiendas falla en ser constante [Obs] | Alta en el sueldo; media en el orden |
| La fecha se ve sin abrir | «Hoy», «Ayer» o la fecha en el 100 % de las tarjetas. Lista del más nuevo al más viejo, y se dice | Un día o dos más: 37 % menos interés [ECA-lab] | Alta |
| «Ver más», nunca sin fin | 15 por tanda en celular (30 como tope) y 30 en computadora, con «Vio 15 de 48» y el pie siempre alcanzable | Baymard [Obs]. En contra: un experimento a favor de las páginas [ECA-lab] | Media |
| Volver al mismo punto | Al volver, la misma tarjeta a 8 px o menos de donde estaba, en 200 ms o menos y sin pedir la lista otra vez. Página apta para la memoria del navegador | 1 de cada 5 navegaciones en celular es Atrás o Adelante [Guía] | Alta |
| Lo que ya hizo se nota | «Visto», «Guardado» y «Ya postuló», con palabra e ícono, contraste de 4,5:1 o más | Convención y EX-18 [Opinión] [Guía] | Media |
| Lado a lado solo con espacio | Desde 980 px: lista de 360 a 400 px y aviso de 560 px o más, con la tarjeta elegida marcada. Debajo de 980, página completa | Solo guías [Guía] | Baja |
| Lo que decide, sin desplazar | Puesto, sueldo, distrito, horario y lo indispensable en los primeros 640 px a 360 px de ancho, en 100 palabras o menos | Cálculo de 30 s; palabras simples: de 46 a 82 % de éxito [Obs] | Media |
| Pocos requisitos | 3 indispensables como máximo; el resto en «Suma si tiene». Aviso completo de 150 a 300 palabras | 7 % más postulaciones sin los opcionales [ECA]. El largo no está probado | Media en requisitos; baja en largo |
| Un aviso vive si alguien lo confirma | Pregunta a los 7 días, pausa 3 días después. Cerrado, sale de la lista en 1 minuto o menos | Mediana de 7 días por aviso [Obs]; los plazos son propios | Media |
| Nada de «más postulantes» por el sueldo | 0 textos que lo prometan al negocio. Se dice: «Le escribe quien acepta ese sueldo» | El total no cambió [ECA]; en Chile, 13,2 % menos [Obs] | Alta |

---

## Qué confirma, matiza o contradice de las reglas EX

| Regla de hoy | Qué dice esta nota |
|---|---|
| EX-06 Buscar siempre a la mano | **Confirma, y obliga:** la web pública de hoy no tiene buscador. Es el cambio de más peso |
| EX-08 Una columna en el celular, píldoras para pocas opciones | **Confirma.** Los filtros puestos usan la misma forma de píldora |
| EX-10 Un solo botón ámbar | **Matiza.** En la lista el ámbar es «Buscar». En el aviso es «Quiero postular». Con lista y aviso lado a lado, el ámbar es del aviso y «Buscar» pasa a segundo |
| EX-13 Preguntar lo mínimo y perdonar | **Confirma y extiende** al buscador: tildes, errores y nombres distintos |
| EX-14 Una pantalla vacía enseña | **Confirma y le pone medida:** 3 salidas con su cuenta |
| EX-18 Se lee y se toca sin esfuerzo | **Confirma.** Los estados de la tarjeta van con palabra e ícono |
| EX-19 Hoy, ayer o la fecha | **Confirma.** Después de «Ayer», la fecha completa, salvo que se cambie la regla: «hace 3 días» se entiende sin calcular y conviene probarlo |
| EX-20 200 ms y avance si pasa de 1 s | **Confirma.** De ahí sale filtrar al instante solo con respuesta rápida |
| EX-21 Una tarjeta, un tema, una cifra | **Confirma:** la cifra es el sueldo. **Matiza:** con varias opciones de jornada, se ve el rango y las opciones van dentro del aviso |
| EX-29 Los registros van en tabla con páginas | **Contradice, si se leyera para la lista pública.** Un aviso se elige, no se revisa: va en tarjetas con «Ver más». La regla ya deja fuera las tarjetas; conviene escribirlo con todas sus letras |

**Requisitos de Talento que toca**

- **RF-TAL-40, «uno de cada uno»:** se propone permitir varios distritos. Es la contradicción más clara.
- **RF-TAL-40, «nunca se escriben a mano»:** es compatible. Se escribe para hallar y se elige de la lista. Conviene aclararlo en el texto.
- **RF-TAL-40, del más nuevo al más viejo y sin puntuar:** queda confirmado.
- **RF-TAL-07, la fila no dice qué negocio es:** se mantiene. «Verificado» se dice una vez arriba de la lista.
- **RF-TAL-31, el aviso cerrado no da datos:** se mantiene, y se le suma una salida útil.

---

## Cómo supera a las bolsas grandes

Son patrones contados por estudios, sin nombres. El recorrido por las bolsas del país va en otra nota.

1. **Sueldo en el 100 % de los avisos.** En una bolsa grande de Chile lo publicaba 13,4 %, y en una de Uruguay, 20 %. En los oficios es lo que más mueve.
2. **Avisos vivos.** Lo común es que el aviso quede publicado después de llenarse. Aquí vence, se confirma y se pausa solo.
3. **Buscar sin cuenta ni ventanas.** La cuenta aparece recién al postular, y al volver se cae en el mismo aviso (RF-TAL-08).
4. **Habla como la gente.** «Motorizado», «delivery» y «repartidor» llevan al mismo lugar, aunque se escriban con errores.
5. **Una lista que se explica.** Del más nuevo al más viejo, sin avisos pagados disfrazados ni un orden secreto.
6. **Volver no castiga.** Mismo punto, mismos filtros, sin esperar a la red.
7. **Requisitos honestos.** El formulario ayuda al negocio a separar lo indispensable de lo que suma, y no deja pedir edad ni sexo sin motivo.
8. **Un callejón nunca es el final.** Cero avisos trae distritos vecinos y oficios parecidos, con su cuenta.

**Lo que no se puede decir todavía:** que esto consigue trabajo más rápido. Eso se mide aquí. Prueba mínima propuesta: 8 personas de oficios, con su propio teléfono y tres tareas (hallar un aviso de su oficio cerca de casa, decidir si le conviene, volver y abrir otro). Meta: 7 de 8 terminan cada tarea sin ayuda, y la primera en 60 segundos o menos.

---

## Las diez cifras de más peso, para verificar

| Cifra | Fuente | Población |
|---|---|---|
| 18,3 % frente a 17,2 % abre un aviso con los campos a la vista o escondidos | [Servicio público inglés, 2021 a 2022](https://tv-design-history.herokuapp.com/ab-test-mobile-search-result-popup/) [ECA] | 188 927 personas, docentes de Inglaterra, celular |
| Barra de registro: 130 cuentas más y 1 400 búsquedas menos, por cada 100 000 | [Servicio público inglés, 2021](https://tv-design-history.herokuapp.com/ab-test-account-creation/) [ECA] | 209 526 personas, docentes de Inglaterra |
| 528 avisos listados, 24 abiertos, 9,9 guardados y 2,4 postulados por semana | [Belot, Kircher y Muller](https://docs.iza.org/dp11814.pdf) [ECA-lab] | 295 personas sin empleo, Edimburgo, 2013 a 2014, computadora |
| 37 % menos interés por un aviso uno o dos días más viejo | [Belot, Kircher y Muller](https://docs.iza.org/dp11814.pdf) [ECA-lab] | La misma |
| Publicar el sueldo no cambia el total; la respuesta al sueldo sube de 0,6 a 0,7 | [IZA 18220](https://docs.iza.org/dp18220.pdf) [ECA] | 447 avisos de 315 negocios, Adís Abeba, 2022 |
| 13,2 % menos postulaciones en avisos con sueldo | [Banfi y Villena-Roldán](https://mpra.ub.uni-muenchen.de/91756/1/MPRA_paper_91756.pdf) [Obs] | 184 920 avisos de una bolsa grande de Chile |
| El sueldo mueve en oficios, y los beneficios solo cuando no hay sueldo | [IZA 17211](https://docs.iza.org/dp17211.pdf) [Obs] | Bolsa grande de Uruguay, 2011 a 2020 |
| 44 % más entrevistas al sugerir ocupaciones relacionadas | [Belot, Kircher y Muller](https://docs.iza.org/dp10068.pdf) [ECA-lab] | Unas 300 personas sin empleo, Edimburgo |
| 7 % más postulaciones al quitar requisitos opcionales | [RAND, resumen](https://www.rand.org/pubs/external_publications/EP70613.html) [ECA] | 60 000 personas, más de 600 puestos de una empresa tecnológica |
| 1 de cada 5 navegaciones en celular es Atrás o Adelante | [web.dev, oct-2026](https://web.dev/articles/bfcache) [Guía] | Navegaciones en Chrome, según Google |

**Fuentes que no se pudieron abrir** (rechazaron la lectura automática o ya no están; no se rodearon): el estudio de seguimiento ocular de 2013 con 15 personas, la página oficial de Ontario (se usó un estudio de abogados), los textos completos de NBER y del BID, y el PDF del Banco Central del Perú. El resumen de RAND se leyó, pero ese sitio rechaza algunas lecturas.
