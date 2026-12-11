# La brújula de Coddvisor

[Índice](LEEME.md)

## 11. El producto por olas

Esta sección dice qué se construye primero, en qué orden y por qué. También cruza lo que se dijo en las reuniones del 10 y el 11-dic con lo que ya está escrito, y dice cómo encaja cada cosa.

Manda `arquitectura/bases/07-primer-alcance.md`, y el estado de cada ola vive en `arquitectura/requerimientos/olas.json`. Lo que hace cada pieza lo dicen los requerimientos de `arquitectura/requerimientos/`. Esta brújula no cambia nada de eso por su cuenta: donde pide un cambio, lo dice en 11.4 y va en su propia solicitud. [APROBADO: 07]

### 11.1 Cómo se ordena el trabajo

Piense en una campaña de diciembre. No se abre la segunda tienda antes de que la primera venda bien. Y no se dice «abrimos el 15» si todavía no llegó la mercadería: se abre cuando está lista. Las olas funcionan así. [APROBADO: 07, «La regla del orden»]

1. **Cada ola atraviesa todas las capas.** Vender todo el día toca a la vez el núcleo, la base, la sincronización, la app y la web. No se construye «primero toda la base y después todas las pantallas».
2. **Una ola se termina completa antes de empezar la siguiente.** Está terminada cuando cumple su prueba de salida, no cuando llega una fecha.
3. **Ninguna ola tiene fecha comprometida.** Las fechas son estimaciones con el día en que se calcularon. Lo que entra en una ola no sale para llegar antes. El alcance de una ola que no empezó sí puede cambiar, por decisión de la fundadora y en una solicitud.
4. **Cada pieza se entrega completa,** de la pantalla a la base, con sus pruebas (RNF-PRO-08).
5. **Dentro de una ola,** primero va lo que otras piezas necesitan, después lo más riesgoso y al final lo que más valor da.

El número de una ola la nombra, no la ordena. El orden es: Habilitadores, 0, 5, 1, 6, 2, 3 y 4.

¿Por qué sin fechas? Porque una fecha fija invita a recortar justo lo que no se ve: las pruebas, el aislamiento entre negocios, la venta que no se duplica. Esas son las cosas que, si fallan, hacen perder la confianza de la dueña para siempre (10.2).

### 11.2 Dónde estamos hoy

Estado al 11-dic-2026, según `arquitectura/requerimientos/olas.json`. [APROBADO]

| Orden | Ola | Estado | Requerimientos |
|---|---|---|---|
| 1 | 0. Cimientos | Abierta | Completos |
| 2 | 5. Talento: publicar y postular | Abierta | Completos |
| 3 | 1. Vender sin complicarse | Pendiente | Completos |
| 4 | 6. Vender todo el día | Pendiente | Completos |
| 5 | 2. Emitir | Pendiente | Por pasar al repositorio |
| 6 | 3. Tienda de ropa completa | Pendiente | Por pasar al repositorio |
| 7 | 4. Canales y abastecimiento | Pendiente | Por pasar al repositorio |

Los Habilitadores no tienen fila propia: se hacen antes y durante la ola 0, y la ola 0 no termina sin ellos.

### 11.3 Cada ola: qué entra, para quién y por qué en ese orden

| Ola | Qué entra | Para quién | Sale cuando | Por qué va aquí | A qué ventaja suma |
|---|---|---|---|---|---|
| Habilitadores | La forma de lo que la caja sube sin red, con su `op_id` (HAB-03). El importe exacto con su moneda (HAB-05, RNF-INT-03). El conector de IA de la base en solo lectura (HAB-01, RNF-SEG-05). Las migraciones por herramienta, nunca a mano. La región y el inventario de datos personales (HAB-06) | El equipo | La ola 0 no cumple su prueba sin ellos | Todo lo demás se apoya aquí. Cambiarlo después cuesta copiar millones de filas | El historial comprobado: sin dinero exacto ni operación única, no hay historial confiable |
| 0. Cimientos | Entrar, la empresa con su sede y su caja, dueños y roles, situación tributaria, catálogo con talla y color, carga por hoja de cálculo, panel de reglas, asiento básico | Nadie vende todavía | El catálogo real de una tienda se carga desde su hoja sin tocar código, dos negocios de prueba no se ven entre sí y la restauración de una copia está ensayada | Sin empresa, catálogo ni aislamiento no se puede vender nada | La confianza: un negocio nunca ve a otro (RNF-SEG-01) |
| 5. Talento | La bolsa de trabajo de verdad: publicar avisos, postular, conversar, entrevistar, olvidar a una persona (RF-TAL) | Hoy, negocios con RUC activo y habido, y personas mayores de 18 | 5 dueños y 5 personas reales hacen solos el recorrido; 4 de 5 de cada lado lo terminan. Con el aviso de privacidad del abogado y el banco de datos inscrito | Usa poco de la ola 0 y trae negocios desde el primer día | El motor de llegada (sección 15) y el empleo con sueldo de ley (sección 16) |
| 1. Vender sin complicarse | El sistema mínimo para dejar el cuaderno: vender, cobrar con varios medios, fiado, anular, devolver, vender sin conexión, historial, gastos y compras aparte, el día en una cifra, la ganancia, lo más vendido, la meta, el medidor del régimen y la guía del RUC. Caja, stock, costo, talla y color vienen apagados (RF-REG-02) | Negocios sin RUC y del Nuevo RUS con talonario. En Android, iPhone sin imprimir y computadora | Cada requerimiento tiene su prueba en la web y en la app. Y 5 personas sin RUC que nunca usaron un sistema hacen solas el recorrido; lo terminan al menos 4 de 5 | Es la base gratis del embudo (sección 4) y la respuesta a la misión: saber cuánto gana | El historial comprobado empieza aquí. El consejero, también |
| 6. Vender todo el día | Tope de descuento por rol, autorizaciones, Yape o Plin por confirmar, anotar para después sin conexión, reglas de devolución, varias cajas, equipo de piso, permiso para mensajes | Los mismos negocios, cuando venden con equipo | Cinco días seguidos sin perder ni duplicar una venta, cada cierre cuadra al céntimo y la venta simple toma 10 segundos y 3 toques | Lo que pide un negocio que ya creció: más gente y más cajas | La intensidad que se paga (sección 13) |
| 2. Emitir | Boleta, factura, nota de crédito y guía de remisión electrónicas | Nuevo RUS con boleta electrónica y negocios con RUC | Dos semanas con menos de 1 % de rechazos y nada pendiente al cierre | Formalizarse es un paso del crecimiento: aquí el sistema acompaña ese paso | El camino de crecimiento y el indicador de formalización (sección 16) |
| 3. Tienda de ropa completa | Separación con adelanto, vales, etiquetas, promociones, precio por mayor, comisiones, roles a medida, conteo por partes, reposición. La constancia (RF-CST) | Altas de 5 en 5 tiendas | 6 de cada 10 tiendas siguen registrando 3 días o más por semana en su cuarta semana | El primer rubro, completo | La profundidad del rubro y la constancia |
| 4. Canales y abastecimiento | WhatsApp e Instagram, ferias como canal de venta, tienda en línea, importación, confección, consignación, traslados, pagos a proveedores | Según lo pidan las tiendas | Por definir antes de empezarla | Lo que el negocio necesita cuando vende fuera del mostrador | La red entre negocios |

Fuente de cada fila: `07-primer-alcance.md`, tabla «Las olas», y la línea «Ola:» de cada requerimiento. [APROBADO]

**Las fechas.** Ninguna está al día. La ola 0 se estimó para el 31-dic-2026 el 23-nov, antes de las respuestas del 3-dic. La ola 2 tenía la primera boleta real el 15-mar-2027, la ola 3 abril y mayo de 2027, y la ola 4 junio a setiembre de 2027. Todas se calcularon antes de que la ola 1 cambiara el 10-dic y falta recalcularlas. Las olas 1, 5 y 6 están sin estimar. [APROBADO: 07, «Las fechas»]

**La ola 1, más de cerca.** La maqueta del plan Básico (`prototipos/basico/PLAN.md`, actualizada el 11-dic) tiene diez pantallas: Inicio, Vender, Ventas, Le deben, Gastos y compras, Productos, Reportes (que pasa a llamarse «Mi negocio»), Caja (solo si se enciende), Ajustes, y el registro con la guía del RUC. La reunión del 10-dic había acordado unas seis opciones de menú; la maqueta las respeta y suma Le deben, Ajustes y el registro. [APROBADO; el nombre «Mi negocio» es DECIDIDO 11-dic]

**Lo más riesgoso va primero.** Vender sin conexión (RF-VEN-09) empieza con la prueba HAB-02 en la primera semana de la ola 1. Su resultado decide si el iPhone vende sin conexión. [APROBADO: 07]

**Construir no es abrir.** Cumplir la prueba de la ola 1 no la abre a todo el público. Primero entran la tanda A (1 o 2 tiendas acompañadas) y la tanda B (3 a 5 que trabajan solas). La primera tienda sin RUC entra recién con la opinión escrita del tributarista (RF-TRI-03). Lo mismo vale para Talento: cumplir la ola 5 no lo abre. [APROBADO: 07]

**Lo que no entra todavía.** Ninguna función con inteligencia artificial en la ola 1. Ningún otro rubro antes de terminar la ola 4, aunque el modelo de datos no lo impide. Talento sí recibe negocios de cualquier rubro, porque no vende. [APROBADO: 07, «Lo que no entra todavía»]

### 11.4 Lo que esta brújula pide cambiar en las olas

Cada punto es una propuesta a la vista. Ninguno rige hasta que su solicitud se apruebe. La lista completa de cambios a reglas está en la sección 21.

**1. Los planes ya no son olas.** [DECIDIDO 11-dic, decisión 7; cambio pendiente]
Hoy `07-primer-alcance.md` dice que «el plan Básico trae lo que trae la ola 1, y lo de la ola 6 en adelante es de los planes pagados». La maqueta del Básico repite que lo de la ola 6 «es de los planes pagados». El 11-dic la fundadora decidió otra cosa: los cuatro planes traen todas las funciones, y lo que cambia es la intensidad (cajas a la vez, sedes, integrantes, comprobantes, consultas a la IA, mensajes).

La propuesta: **las olas ordenan la construcción; los planes ordenan la intensidad.** Son dos cosas distintas. Cuando la ola 6 esté lista, el tope de descuento o las reglas de devolución también llegan al plan Básico. Lo que el Básico limita es, por ejemplo, una caja a la vez. Se cambia la sección «La ola 1 es el plan Básico» de `07` y el plan de la maqueta. RF-PLA-02 ya lo permite, porque cada derecho de un plan es un dato.

Por qué importa: una dueña que prueba una función y le gusta, la recomienda. Una dueña a quien se le esconde, ni siquiera sabe que existe. «Nunca cortarle las alas a quien quiere probar.»

**2. Medir el uso desde la ola 1.** [DECIDIDO 11-dic, decisión 3; falta el requerimiento]
No existe ningún requerimiento que mida qué pantallas y qué acciones se usan. Hay que escribirlo antes de abrir la ola 1, con sus dos niveles: conteos sin persona desde el primer día, y recorridos con identificador seudónimo que la persona puede apagar (sección 9). Sin eso, los pilotos de la ola 1 no enseñan lo que podrían enseñar.

**3. El consejero ya tiene piezas en la ola 1.** [DECIDIDO 11-dic, decisión 6; ABIERTO el requerimiento]
El aviso de lo que se acaba (RF-CAT-11), la meta del mes (RF-REP-05), el medidor del régimen (RF-TRI-07) y el recordatorio de un gasto que se repite (RF-CAJ-09) ya enseñan con sus cifras. Falta la regla común: como máximo un aviso al día, cada tipo silenciable, lo de impuestos con fecha y fuente. Recomendación: un requerimiento propio antes de abrir la ola 1, para que cada pieza siga la misma regla.

**4. La constancia, antes de la ola 3.** [ABIERTO; recomendación]
RF-CST es de la ola 3, «Tienda de ropa completa», que va después de Emitir. Pero la constancia le sirve sobre todo a la dueña sin RUC de la ola 1. Y RF-CST-02 se mejora con el «día confirmado» (sección 8), que cuenta un día sin ventas si ella lo confirma.

La recomendación: **dejarla fuera de la ola 1 y pasarla a la ola 6.** Fuera de la ola 1, porque sus pilotos son pocos: de 4 a 7 tiendas. RF-CST-08 pide un grupo de comparación al azar, y con tan pocas no se puede armar. Esos pilotos, en cambio, miden cuántas dueñas siguen anotando sin constancia: es la línea de base. A la ola 6, porque esperar hasta después de Emitir deja meses sin enganche a las primeras dueñas. Lo decide la fundadora; la ola 6 todavía no empieza y su alcance puede cambiar (07, regla 3).

**5. Las comparaciones dependen de cuántos negocios hay, no de una ola.** [DECIDIDO 11-dic, decisión 5; ABIERTO cuándo]
La regla pide al menos 10 negocios parecidos por grupo, de rubro y zona, y que ninguno pese más del 50 %. Con los pilotos ningún grupo llega a 10. Por eso la comparación no se ata a una ola: se enciende sola en cada grupo cuando ese grupo cumple el mínimo. Se empieza por la división territorial más grande que llegue a 10, y se baja de nivel cuando hay más negocios.

**6. El catálogo público, antes de la tienda en línea.** [DECIDIDO 11-dic, decisión 11; ABIERTO la ola]
La reunión del 11-dic pidió una página para cada negocio: «sería un catálogo sencillo». Hoy solo existe la tienda en línea, en la ola 4, con carrito y cobros. Son cosas distintas. Un catálogo para compartir por WhatsApp sale solo del catálogo que ella ya cargó en la ola 0, sin carrito ni pagos.

La recomendación: separar los dos y poner el catálogo público justo después de la ola 1, porque es parte del motor de llegada, la prioridad número uno. Antes hay que aclarar RF-TRI-03, que dice «un negocio sin RUC no entrega nada a quien compra: ni impreso ni por mensaje». Un catálogo no es un comprobante, pero la frase es amplia. Lo aclara el tributarista. [ABIERTO]

**7. Talento abre al Nuevo RUS.** [DECIDIDO 11-dic, decisión 14; cambio pendiente]
La ola 5 está abierta y hoy solo publica un negocio con RUC activo y habido (decisión L4 de `arquitectura/propuestas/modelo-de-negocio.md`, y la tabla de la ola 5 en `07`). La fundadora decidió abrirla al Nuevo RUS, con medidas de seguridad e información clara al postulante. Como la ola se está construyendo, conviene decidir el detalle pronto: lo revisa un abogado laboral, cambia L4 a la vista y el sueldo nunca baja del mínimo. Sin RUC, nunca (recomendación).

**8. La voz y la IA siguen fuera de la ola 1.** [APROBADO: 07, EX-16; ABIERTO el asistente de voz]
La demo de la reunión del 10-dic se evalúa aparte: costo por uso, cuánto se guarda un audio y si la voz es dato biométrico (D27). No tiene ola. Cuando llegue, nunca será la única forma de hacer algo.

**9. El trato y los nombres, antes de la tanda A.** [DECIDIDO 11-dic, decisión 16; cambio pendiente]
El paso a tú y el nombre «Mi negocio» conviene resolverlos antes de que entren las primeras tiendas. Cambiar el trato después confunde a quien ya aprendió a usar el sistema. Como los textos viven en el catálogo (EX-19), el cambio es de datos.

Un detalle de nombres: en la reunión del 10-dic, «Mi negocio» también era candidato para el módulo de aprendizaje («mi imperio», «aprendizaje», «etapa de crecimiento»). Como ahora es el nombre de los reportes, ese módulo necesita otro. Una pantalla, un nombre (EX-22). [ABIERTO]

**10. La vitrina llega con la ola 1.** [HIPÓTESIS, sección 10]
El kit inicial de ilustraciones y las celebraciones de los primeros pasos conviene tenerlos antes de la tanda A. Sin eso, las primeras dueñas conocen un sistema correcto pero frío.

**11. Las piezas del motor de llegada entran en la ola 1.** [ABIERTO: lo decide la fundadora; recomendación]
De las siete piezas de 15.9, cuatro conviene tenerlas desde la ola 1: la pregunta «¿Cómo conoció Coddvisor?», el código de canal, el botón para recomendar y la medición del primer día (piezas 1, 2, 5 y 7). Sin ellas, los pilotos no dicen qué canal sirve, y el motor es la prioridad número uno. El catálogo público y la invitación al contador (piezas 3 y 4), justo después. Va en su propia solicitud: C21 y C23 (sección 21).

### 11.5 Lo dicho en las reuniones y cómo encaja en cada ola

Las fuentes son las cinco reuniones del 10 y el 11-dic-2026, cruzadas con el repositorio. Las marcas de tiempo están en las transcripciones originales.

| Lo que se dijo | Reunión | Lo que dice el repositorio | Cómo queda | Ola | Estado |
|---|---|---|---|---|---|
| Una versión «primitiva», súper simple, para los informales | 10-dic, producto digital | La ola 1 es para negocios sin RUC, con todo lo opcional apagado (RF-REG-02) | Coincide | 1 | APROBADO |
| Unas seis opciones de menú: vender, historial, gastos, caja, productos, reportes | 10-dic, producto digital | La maqueta del Básico tiene diez pantallas, con esas seis más Le deben, Ajustes y el registro | Coincide y crece | 1 | APROBADO |
| «Reportes» es la palabra menos amigable; nadie la dice | 10-dic, gastos y caja | La maqueta y los títulos de RF-REP dicen «Reportes» | La pantalla se llama «Mi negocio» | 1 | DECIDIDO 11-dic; cambio pendiente |
| Gastos y compras de mercadería por separado, con una línea que explique la diferencia | 10-dic, gastos y caja | RF-CAJ-08, 09 y 10 | Coincide | 1 | APROBADO |
| La caja es opcional | 10-dic, producto digital | RF-CAJ-07: viene apagada | Coincide | 1 | APROBADO |
| El inventario es opcional, «si quiere lo usa» | 10-dic, producto digital | RF-REG-02, RF-CAT-08 y RF-CAT-11, apagados de fábrica | Coincide | 1 | APROBADO |
| «¿Van a manejar talla y color?» «No creo» | 10-dic, producto digital | RF-CAT-01 los trae en las olas 0 y 1, apagados de fábrica | Quedan, apagados. En ropa, sin talla no hay stock útil; quien no los quiere no los ve | 0 y 1 | APROBADO |
| Medios de cobro por negocio: efectivo fijo, Yape y Plin arriba y desactivables | 10-dic, producto digital | RF-CAJ-01 (olas 0 y 1) y RF-VEN-05 | Coincide. Confirmar el cobro con su número de operación es la ola 6 (RF-VEN-06) | 1 y 6 | APROBADO |
| Recordatorio de pagos, como la cuota del RUS | 10-dic, producto digital | RF-CAJ-09: el gasto que se repite se recuerda el día que toca | Coincide | 1 | APROBADO |
| «Te estás quedando sin chompas» | 10-dic, producto digital | RF-CAT-11, el aviso de lo que se acaba | Coincide, con el stock encendido | 1 | APROBADO |
| Ganancia por prenda y por categoría | 10-dic, producto digital | RF-REP-01, RF-REP-06 y RF-REP-09 | Coincide, con el costo encendido | 1 | APROBADO |
| Nota de venta para quien no tiene RUC | 10-dic, producto digital | RF-TRI-03: sin RUC no sale nada hacia el cliente, hasta la opinión del tributarista | No entra mientras el tributarista no opine | 1 | ABIERTO |
| Tres versiones según el régimen; las funciones «se van desbloqueando» | 10 y 11-dic | `07`: el Básico es la ola 1 y lo pagado empieza en la ola 6 | Las dos se corrigen: todas las funciones en todos los planes; el régimen nunca cambia el precio (11.4, punto 1) | Todas | DECIDIDO 11-dic |
| Primero la web, después la app | 10-dic, producto digital | RNF-POR-03: la web y la app se construyen a la vez y salen juntas | Queda el repositorio: la dueña vive en el teléfono y la caja tiene que ser igual en los dos | 1 | APROBADO |
| Las notificaciones exigen app; hace falta un iPhone y las cuentas de las tiendas de apps | 10-dic, producto digital | La ola 1 corre en iPhone sin imprimir; HAB-02 decide si vende sin conexión | Coincide. Comprar el iPhone y las cuentas lo aprueba un administrador del repositorio | 1 | ABIERTO |
| Logros por la primera venta y la venta 1000, animaciones, «insignias del emprendedor» | 10-dic, producto digital | RF-CST-04: primeros pasos con 10 y 100 ventas, sin escalera. RF-CST-03: animación solo en hitos raros | Sí a los hechos únicos. No a la venta 1000: sería el inicio de una escalera que premia anotar más | 3 (propuesta: 6) | APROBADO; ola ABIERTO |
| Puntos y racha diaria como un juego de idiomas; que los negocios compitan | 10-dic, modelo freemium | RF-CST-03: sin racha, puntos ni nivel, sin contador de semanas seguidas | Descartado. Premia anotar más y castiga a la más chica | No aplica | APROBADO; DECIDIDO 11-dic |
| Comparar con negocios de la zona, porque «el peruano es picón» | 10 y 11-dic | Solo se compara a la dueña consigo misma (RF-REP-04 y 09) | Sí, con reglas: privada, mínimo 10 por grupo, solo porcentajes y prácticas, solo para quien comparte | Sin ola: depende del volumen (11.4, punto 5) | DECIDIDO 11-dic |
| «Coddvisor es consejero»: consejos que no invaden, en toda la app | 11-dic | Solo EX-15 y EX-16, que son reglas de forma | Principio de toda pantalla. La ola 1 ya trae piezas; falta la regla común | 1 en adelante | DECIDIDO 11-dic |
| Saber en qué módulos aterriza cada persona | 11-dic | No hay requerimiento | Se escribe, con dos niveles y sin datos de ventas | 1 | DECIDIDO 11-dic; falta el requerimiento |
| Asistente de voz: «vendí cincuenta cajas de manzana» | 10-dic, producto digital | Ninguna IA en la ola 1 (07). EX-16: nunca la única forma | Se evalúa aparte: costo, audio y voz como dato biométrico (D27) | Sin ola | ABIERTO |
| Una página web para cada empresa, «un catálogo sencillo» | 11-dic | Solo la tienda en línea, en la ola 4 | Catálogo público aparte, antes, para compartir por WhatsApp | Propuesta: después de la ola 1 | DECIDIDO 11-dic; ola ABIERTO |
| La bolsa laboral atrae a negocios del RUS | 10-dic, modelo freemium | L4: solo negocios con RUC activo | Se abre al Nuevo RUS con medidas; sin RUC, nunca | 5 | DECIDIDO 11-dic; cambio pendiente |
| Red de mayoristas y proveedores que se comuniquen | 10-dic, producto digital | La regla de intercambio entre negocios de D4 en el informe fundacional, y la tabla `producto_proveedor` | Idea sin fecha, después de la ola 4 | Después de la 4 | ABIERTO |
| Créditos e integrarse con bancos «porque tendremos sus datos» | 10 y 11-dic | D34: Coddvisor no presta ni da puntajes | Solo un expediente que la dueña pide y firma cada vez. Ningún texto promete crédito sin un aliado firmado | Sin ola | DECIDIDO 11-dic |
| «Ferias Coddvisor», eventos propios para capacitar | 11-dic | En la ola 4, «ferias» es un canal de venta | Son dos cosas distintas. Los eventos son una idea sin fecha | Sin ola | ABIERTO |
| Más color, ilustraciones de emprendedores peruanos, un diseñador | 10-dic, diseño | `04`: un sistema sobrio y rápido | Sección 10: dos capas, ilustrador profesional, celebraciones sin demorar | Kit antes de la tanda A | DECIDIDO 11-dic |
| «Hay que arrancar producción»; no matarse en el perfeccionismo | 10-dic, diseño | Olas sin fecha, que no se recortan | Se avanza por pruebas de salida. Lo visual se pule; lo que no se deshace, no se recorta | Todas | APROBADO |
| Enfocarse en tiendas de ropa, no ir a todo a la vez | 10-dic, producto digital | Olas 0 a 4 para ropa y calzado | Coincide | 0 a 4 | APROBADO |
| Un módulo de aprendizaje: «mi imperio», «mi negocio», la etapa de crecimiento | 10-dic, producto digital | `arquitectura/propuestas/camino-de-crecimiento.md` (propuesta) | Sigue como propuesta. No puede llamarse «Mi negocio» (EX-22) | Sin ola | ABIERTO |
| El Estado como aliado visible, concursos, pedir a la SUNAT que deje boletear | 10 y 11-dic | Si hay alianza, va por detrás. La boleta electrónica gratis de la SUNAT ya existe | El Estado por detrás; ningún logo del Estado en pantalla; ningún dato de un negocio al Estado | No aplica | DECIDIDO 11-dic |

### 11.6 Cómo usar esta sección al planear

Antes de proponer una función, quien la propone responde cuatro preguntas:

1. **¿En qué ola está?** Si no tiene ola, se propone una, con su porqué, en una solicitud.
2. **¿Qué ventaja alimenta?** La tabla de 11.3 dice cuál alimenta cada ola. Si no suma a ninguna, se discute antes.
3. **¿Ayuda a la dueña a saber cuánto gana?** Si dos diseños compiten, gana el que la ayuda (sección 3).
4. **¿Qué cuesta en el plan gratis?** Cada función llega a todos los planes; lo que se limita es la intensidad (sección 13).

Después sigue el camino de siempre: las siete fases del monorepo nuevo (`/especificar` a `/validar`) y su plan unido a `main` antes del código. [APROBADO: `CLAUDE.md`]

---

---

Anterior: [10. Estética e identidad](10-estetica-e-identidad.md) | [Índice](LEEME.md) | Siguiente: [12. Lo que va alrededor](12-lo-que-va-alrededor.md)
