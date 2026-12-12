# La brújula de Coddvisor

[Índice](LEEME.md)

## 17. Datos y ley

Esta sección dice qué puede hacer Coddvisor con los datos de una dueña, qué no puede hacer nunca y qué tiene que estar listo antes del primer dato. No reemplaza al abogado. Le dice al equipo dónde está la pared, para no construir algo que después hay que tirar.

Piense en la libreta de fiado de una bodega. La bodeguera sabe cuánto le debe cada vecina. Nunca le enseña la libreta a otra vecina, nunca se la presta al banco y nunca la usa para chismear. Si lo hiciera una sola vez, la cuadra entera dejaría de fiarle. Coddvisor guarda miles de libretas así. La confianza que se gana guardándolas bien es una de las ventajas más difíciles de copiar (sección 6). La que se pierde no vuelve.

Por eso esta sección no es un trámite. Es parte del producto.

### 17.1 La ley en siete frases

La ley que manda es la Ley 29733, de Protección de Datos Personales, y su reglamento, el D.S. 016-2024-JUS, vigente desde el 31-mar-2025 [APROBADO: D27 del informe fundacional].

| # | Lo que dice la ley | Lo que significa para Coddvisor | Dónde está |
|---|---|---|---|
| 1 | Dato personal es todo lo que identifica a una persona natural, o la hace identificable con medios razonables | Una dueña sin RUC o con RUC 10 es persona natural: sus datos están dentro de la ley. Los de una empresa con RUC 20 quedan fuera | Ley 29733, arts. 2.4 y 2.16 |
| 2 | El reglamento suma la localización, los identificadores en línea y los aspectos económicos | El distrito del local, el número de una cuenta y las cifras del negocio son datos personales | Reglamento, art. III.4 (por cotejar) |
| 3 | Los «ingresos económicos» son datos sensibles | Las ventas de una dueña persona natural son, en la práctica, sus ingresos | Ley 29733, art. 2.5 |
| 4 | Un dato sensible pide consentimiento por escrito: firma manuscrita, digital o electrónica, u otro método que asegure la voluntad | Un clic sirve como expreso para lo común; para ingresos hace falta algo más firme | Ley 29733, art. 13.6; reglamento, art. 8 (por cotejar) |
| 5 | Usar un dato para una finalidad distinta de la que motivó recogerlo está prohibido, salvo que se anonimice o disocie | Lo que se recogió para llevar la caja no se usa para otra cosa sin avisar y pedir permiso | Ley 29733, art. 28.4 |
| 6 | No hace falta consentimiento si el dato se anonimizó | Una cifra agregada que ya no se puede separar por negocio queda fuera de la ley | Ley 29733, art. 14.8 |
| 7 | Condicionar un servicio a entregar datos que no son indispensables quita libertad al consentimiento. Ofrecer un beneficio a cambio no la quita | «Quien comparte, recibe» es lícito. «Quien usa gratis, entrega» no lo es | Reglamento, arts. 3.2 y 3.3 (por cotejar) |

Los números de artículo del reglamento que dicen «por cotejar» salen de una traducción automática. El texto oficial en español no se pudo bajar el 11-dic. El abogado los coteja con El Peruano antes de citarlos en un texto público [ABIERTO: verificación del 11-dic, v-datos-ley]. Los artículos 42.1, 21.2, 51.1, 43.3, 44.1, 45.2, 46.3, 47.1, 132.4 y 133.13 sí se comprobaron contra el texto oficial (`arquitectura/propuestas/banco-de-datos-personales.md`, sección 7) [APROBADO: unido en la solicitud #161].

**Lo que cuesta equivocarse.** Una infracción grave se multa con más de 5 y hasta 50 UIT. Con la UIT de 2026 (S/ 5.500, D.S. 301-2025-EF) son hasta S/ 275.000 [Fuente: `banco-de-datos-personales.md`, sección «En corto»]. La autoridad sí multa: informó multas por más de S/ 11 millones en 2025 ([Minjus](https://www.gob.pe/institucion/minjus/noticias/1331848-anpd-impuso-multas-por-mas-de-s-11-millones-y-reforzo-la-proteccion-de-datos-personales-durante-el-2025)). Para una empresa que recién empieza, una multa así es el cierre.

### 17.2 Las ventas de la dueña son un dato sensible

Este es el punto que más cambia el producto, y el que más se pasa por alto.

En las reuniones se habló de «los datos de miles de negocios gratis» como un activo para vender o usar libremente. La ley lo ve de otra forma. El 86,8 % de las mypes no tenía RUC en 2024 (ComexPerú con la ENAHO 2024, [reporte](https://www.comexperu.org.pe/upload/articles/reportes/reporte-mypes-2024.pdf)). Casi toda la base gratis serán personas naturales. Sus ventas diarias son sus ingresos. Y los ingresos están en la lista más protegida de la ley [APROBADO: Ley 29733, art. 2.5].

**Qué se decide:**

- Toda columna de ventas, caja, fiado, gastos o ganancia de un negocio de persona natural se marca `[sensible]`, no solo `[personal]` [HIPÓTESIS: recomendación de v-datos-ley; la regla de marcar está APROBADA en BD-13 de `02-base-de-datos.md`]. Se trata como sensible hasta que el abogado diga lo contrario. Ya existe un precedente: la deuda, el adelanto y la comisión de una persona se tratan como sensibles por la misma razón [APROBADO: RNF-PRI-05, ola 1].
- El régimen tributario de una persona natural deja ver en qué rango están sus ingresos. Por eso la pregunta del régimen es opcional («No estoy seguro») y el abogado dirá si basta o hace falta una casilla [ABIERTO: aviso-de-privacidad-del-sistema.md, «Para el abogado»].

**Por qué importa al diseñar.** Cualquier función que use las ventas de una dueña para algo distinto de mostrárselas a ella misma necesita una de dos cosas: su permiso por escrito, o que la cifra ya esté anonimizada de verdad (17.4). No hay tercera vía.

### 17.3 De quién es cada dato: responsable o encargado

La ley distingue dos papeles. El **responsable** decide para qué se usa un dato y responde por él. El **encargado** solo lo trata por cuenta de otro, como un contador que guarda los papeles de su cliente pero no puede usarlos para sí.

Coddvisor tiene los dos papeles a la vez, según el dato [APROBADO: RNF-PRI-02; PROPUESTA: `datos-personales.md`, «Quién responde por cada dato»; el abogado confirma los nombres].

| Dato | Quién es el responsable | Qué puede hacer Coddvisor |
|---|---|---|
| La cuenta de quien entra (correo, nombre, IP, segundo paso) | Coddvisor | Usarla para dar el servicio y protegerla, según su aviso de privacidad |
| Los datos del negocio (nombre, RUC, distrito, régimen, rubro) | El negocio, y Coddvisor para su cuenta | Dar el servicio. Usarlo en comparaciones solo agregado y con permiso |
| Las cifras propias del negocio (ventas totales, rotación, días de venta) | El negocio | Mostrárselas a la dueña. Usarlas en comparaciones solo si ella comparte, y solo agregadas |
| Lo que el negocio carga sobre **sus** clientas, colaboradores y proveedores (DNI de una boleta, fiado de una vecina, sueldo de una colaboradora) | El negocio | **Solo tratarlo por encargo.** Nunca usarlo para fines propios ni pasarlo a nadie |

La última fila es la más delicada. El encargado tiene prohibido transferir esos datos a terceros, salvo que lo autorice el negocio y consienta la persona cuando la ley lo pide (reglamento, art. 31.1, por cotejar). Si Coddvisor usa el fiado de la vecina para sus propios fines, deja de ser encargado. Pasa a responder como responsable sin base legal [Fuente: `v-datos-ley.md`, punto 1c].

**Regla de diseño que sale de aquí** [DECIDIDO 11-dic, decisión 2]: las comparaciones, el aprendizaje de miles de negocios y el expediente para un banco salen **solo de las cifras del propio negocio**. Nunca de los datos de sus clientas, colaboradores o proveedores. Una tabla que mezcle las dos cosas para un cálculo agregado está mal diseñada.

Las condiciones del servicio deben decir esto con todas sus letras: es el contrato de encargo que pide D27 [ABIERTO: D27, con el abogado; hoy no existen condiciones del servicio escritas].

### 17.4 Anónimo de verdad: las reglas de las comparaciones

La fundadora decidió que las comparaciones con otros negocios van, con reglas [DECIDIDO 11-dic, decisión 5]. Esta subsección explica de dónde sale cada regla. La sección 8 dice cómo se ven.

**Seudónimo no es anónimo.** Si Coddvisor cambia el nombre del negocio por un código, pero guarda la tabla que traduce el código, la cifra sigue siendo un dato personal. La ley llama a eso disociación, y se puede deshacer. La anonimización no se puede deshacer (Ley 29733, arts. 2.14 y 2.15). El repositorio ya lo reconoce para la huella de una IP: «es seudónima, no anónima» [PROPUESTA: `datos-personales.md`]. Y para la comunidad: el mínimo de 10 perfiles «protege a la persona de los lectores, no saca el dato de la ley» [PROPUESTA: `comunidad-riesgos-legales.md`, borrador para el abogado].

**Consecuencia técnica.** Anónimo de verdad es solo el resultado ya agregado, que no se puede volver a separar por negocio. Por eso el agregado se calcula dentro del sistema y se guarda solo el agregado. Nunca se exportan filas por negocio para «analizarlas afuera» [HIPÓTESIS: recomendación de v-datos-ley, punto 1d; el abogado la confirma].

**El mínimo de 10.** Ni la ley ni el reglamento fijan un número. El reglamento deja la técnica al responsable, según el riesgo (art. 41.2, por cotejar). Como referencia de práctica estadística, la política de los CMS de Estados Unidos prohíbe mostrar celdas con menos de 11 personas ([HHS](https://www.hhs.gov/guidance/document/cms-cell-suppression-policy)). Coddvisor usa 10, el mismo número que ya usa la comunidad, para tener un solo criterio en todo el sistema [DECIDIDO 11-dic, decisión 5; el número es un dato, no está escrito en el código].

Las reglas completas, cada una con el ataque que evita:

| Regla | Qué evita | Estado |
|---|---|---|
| Al menos 10 negocios distintos por grupo comparado | Que en un grupo de tres tiendas se adivine la cifra de cada una | [DECIDIDO 11-dic] |
| Ningún negocio pesa más del 50 % de lo contado | En un distrito con una tienda grande y nueve chicas, el promedio es casi la cifra de la grande | [DECIDIDO 11-dic] |
| Zonas fijas por división territorial del país (distrito, provincia, región), nunca un radio libre | Que dos consultas que difieren en un solo negocio despejen su cifra por resta | [DECIDIDO 11-dic] |
| Un nivel se bloquea si restarlo del nivel de al lado deja menos de 10 negocios | El mismo ataque por diferencia, entre distrito y provincia | [HIPÓTESIS: e-critica, sección D] |
| Solo semanas o meses cerrados | Que la cifra de hoy revele lo que vendió una tienda esta mañana | [DECIDIDO 11-dic] |
| Solo porcentajes redondeados, nunca montos, precios, nombres ni el horario de un negocio | Que la comparación exponga datos sensibles o sirva para coordinar precios (17.5) | [DECIDIDO 11-dic] |
| Ninguna consulta libre: solo las tarjetas del catálogo | Que alguien arme su propio ataque con filtros | [HIPÓTESIS: v-datos-ley, punto 1e] |
| Se usa el distrito, nunca la coordenada GPS ni la dirección | La localización es dato personal; el distrito puede ser donde vive la dueña | [APROBADO: `nucleo.establecimiento.localidad` ya está marcado `[personal]`] |
| Solo para quien acepta compartir sus cifras | Que el plan gratis se pague con datos (17.1, fila 7) | [DECIDIDO 11-dic: «quien comparte, recibe»] |

Cuando la celda no llega al mínimo, la pantalla lo dice sin rodeos y ofrece mirar a la propia dueña:

```
Todavía no hay suficientes tiendas parecidas en su zona
para comparar sin que nadie se reconozca.

Mientras tanto, compare este mes con el anterior:
vendió 12 % más que en noviembre.

[Ver mi mes]
```

**Lo que esto anticipa.** En Lima, muchos distritos pasarán el umbral pronto. En muchos distritos de provincia, por un buen tiempo, no [HIPÓTESIS: v-datos-ley, punto 1e]. El diseño debe funcionar bien en ese caso, que será el más común al inicio. Si las celdas reales no llegan a 10, solo se compara a la dueña consigo misma, como ya hacen RF-REP-04 y RF-REP-09 [APROBADO].

**Cómo se pide el permiso.** Separado de todo lo demás, con su finalidad, revocable. Si la dueña lo apaga, Coddvisor tiene 10 días para dejar de usar sus cifras (reglamento, arts. 10.1 y 10.2, por cotejar). Y sigue usando el sistema completo:

```
¿Quiere ver cómo le va frente a tiendas parecidas?

Para eso sumamos sus cifras, sin su nombre, con las de
al menos 10 tiendas de su rubro y su zona. Nadie ve
sus montos, sus precios ni su nombre. Ni nosotros los
mostramos a nadie.

Puede apagarlo cuando quiera en Mi cuenta.
Si no acepta, Coddvisor funciona igual.

[Sí, quiero compararme]   [Ahora no]
```

Antes de encender las comparaciones se hace una evaluación de impacto. El reglamento la deja voluntaria, pero la recomienda justo para datos sensibles, perfiles y grandes volúmenes (art. 40) [ABIERTO: recomendación, antes de la ola que las encienda].

### 17.5 Libre competencia: nunca los precios de la tienda de al lado

Este riesgo es aparte de los datos personales, y vale aunque todos los datos fueran anónimos.

Imagine que tres tiendas de ropa del mismo jirón ven en Coddvisor a cuánto vende la casaca cada una. En la campaña de diciembre, ninguna baja el precio porque sabe que las otras tampoco. Eso, sin que nadie lo planee, es lo que la ley de competencia teme: intercambiar información sensible que facilita coordinar precios. El D. Leg. 1034 lo sanciona, y el informe fundacional ya lo señalaba para la «inteligencia de precios» [APROBADO: Arquitectura fundacional, párrafo sobre inteligencia de precios].

Indecopi publicó el 11-jun-2026 una «Guía de colaboración entre competidores» que recomienda políticas sobre información comercial sensible. Se leyó en resúmenes de estudios de abogados, no completa ([resumen 1](https://www.cuatrecasas.com/es/latam/publico/art/publicacion-guia-colaboracion-competidores), [resumen 2](https://www.garrigues.com/es_ES/noticia/peru-indecopi-orienta-colaboracion-competidores-traves-guia-fija-test-dos-pasos)) [ABIERTO: leerla completa con el abogado].

**Qué se decide:**

- Las comparaciones muestran **prácticas y su cifra**, no precios ni montos [DECIDIDO 11-dic, decisión 5]. «6 de cada 10 prendas que vendió tenían su costo» es una práctica. «La casaca se vende a S/ 89 en su zona» es un precio.
- Se empieza por lo que no es precio: si tiene costo, si cobra el fiado a tiempo, qué días vende más [HIPÓTESIS: catálogo inicial de 10 prácticas, e-critica, sección D].
- Las prácticas de horario por hora y por franja (H-01, H-03, H-04 y H-05) esperan la opinión legal y datos del piloto. Solo H-02, días de más venta, entra en el catálogo inicial [HIPÓTESIS: e-critica, sección D]. La fundadora pidió sumar el horario de atención; entra cuando el abogado lo revise [DECIDIDO 11-dic, con revisión legal pendiente].
- Mostrar precios por zona queda fuera hasta una revisión de libre competencia escrita [APROBADO: informe fundacional; DECIDIDO 11-dic].

### 17.6 Crédito: el expediente que la dueña pide, nunca una central de riesgos

En una reunión del 10-dic se dijo: «integrarlo con los bancos ya que nosotros tendremos sus datos». La idea suena natural. Así planteada, no se puede.

**Por qué no.** Hay tres paredes:

1. **Los ingresos son sensibles.** Mandarlos a un banco pide consentimiento por escrito de cada persona, que nombre al destinatario y la finalidad (Ley 29733, art. 2.5; reglamento, arts. 6.1, 8 y 13.1, por cotejar).
2. **La excepción de solvencia no sirve.** La ley no pide consentimiento para datos de «solvencia patrimonial y de crédito, conforme a ley» (art. 14.3). Pero esa ley es la Ley 27489, de las centrales privadas de información de riesgos. Según una resolución de la autoridad de 2019, solo esas centrales quedan exceptuadas ([RD 26-2019](https://cdn.www.gob.pe/uploads/document/file/1378487/RD-26-2019.pdf.pdf), leída en resumen). Si Coddvisor entregara historial a bancos de forma habitual, podría volverse una central regulada.
3. **Un puntaje es un perfil.** Calificar el riesgo de una persona es elaborar un perfil de su situación económica. La persona tiene derecho a no quedar sujeta a decisiones automáticas que la afecten (reglamento, arts. III.11 y 87, por cotejar).

**Lo que sí se hace** [APROBADO: D34; DECIDIDO 11-dic, decisión 13]:

- Coddvisor **no presta, no guarda dinero, no retiene cobros y no entrega puntajes** (D34).
- La dueña pide su **constancia de ventas anotadas** y elige a qué entidad supervisada mandarla. Cada envío lleva su firma, con el nombre de la entidad y la finalidad, y se puede revocar.
- No hay envío en lote. Nunca sale una lista de negocios hacia nadie.
- Encaja con el derecho de portabilidad: la persona puede pedir que sus datos pasen directamente de un responsable a otro (reglamento, art. 76, por cotejar).
- La finalidad «evaluación crediticia» ya tiene lugar en la tabla `consentimiento` (D34).
- **Ningún texto promete crédito** hasta tener un aliado firmado [DECIDIDO 11-dic; APROBADO: L7 de `modelo-de-negocio.md` quitó «datos que le abren puertas»].

Así se ve el envío, una vez por entidad:

```
Enviar su constancia de ventas

A: Caja Municipal de su elección (la elige usted)
Qué se envía: sus ventas anotadas del 01/06/2026 al 30/11/2026,
por mes, y cuántas cuadran con sus boletas.
Para qué: que evalúen su pedido de préstamo.
Qué NO se envía: los nombres de sus clientas, lo que
le deben ni los sueldos de su equipo.

Esta constancia muestra lo que usted anotó. No es una
calificación ni una promesa de préstamo.

[Firmar y enviar]   [Cancelar]

Puede retirar este permiso en Mi cuenta.
```

**Pendiente con el abogado** [ABIERTO: D34]: que derivar la solicitud no exige licencia de la SBS y que el expediente no convierte a Coddvisor en central de riesgos. El texto consolidado de la Ley 27489 no se pudo leer el 11-dic: el PDF disponible era una imagen escaneada.

**Por qué esto es mejor negocio, no solo más legal.** Un banco confía más en una constancia que la dueña firma y que cuadra con sus boletas que en un puntaje de una empresa que nadie supervisa. Y la dueña confía más en un sistema que no la vende. Las dos confianzas son el foso [DECIDIDO 11-dic, decisión 2].

### 17.7 Medir el uso sin espiar

La fundadora decidió medir el uso desde el primer día, en dos niveles [DECIDIDO 11-dic, decisión 3]. Hoy no existe un requerimiento que lo pida: hay que escribirlo [ABIERTO: cambio a la vista, sección 21].

| Nivel | Qué se guarda | ¿Es dato personal? | Condiciones |
|---|---|---|---|
| 1. Conteos sin persona | Módulo, acción, día, rubro, región. Sin `tenant_id` ni cuenta | No: queda fuera de la ley | Desde la ola 1. Es lo mismo que ya hace el sitio con «las visitas, las señales de uso y "¿Le sirvió?"», que son sumas por día sin persona [Fuente: `banco-de-datos-personales.md`, sección 8] |
| 2. Recorridos por cuenta | El camino de una cuenta por las pantallas, con un identificador seudónimo | Sí: los identificadores en línea están en la definición (reglamento, art. III.4) | Nombrados en el aviso de privacidad (finalidad, destinatario, país y plazo). La persona puede apagarlos en Mi cuenta. A los 90 días se reducen a conteos |

**Lo que nunca se mide** [DECIDIDO 11-dic]:

- **Grabar pantallas** (lo que en inglés llaman *session replay*). En una pantalla de venta grabaría el DNI de una clienta o el sueldo de una colaboradora, datos de los que Coddvisor es solo encargado (17.3).
- **Capturar el texto de los campos.** Se cuenta que alguien tocó «Guardar venta», nunca qué escribió.
- **Medir a las personas que trabajan en el negocio** para compararlas entre sí. La medición compara negocios, nunca personas [APROBADO: RF-CST-08]. Qué se puede medir de los colaboradores lo revisa el abogado [APROBADO: RF-CST-09].

**Base legal por confirmar.** La ley permite enviar datos al extranjero sin consentimiento para la «mejora y soporte del servicio» (art. 15.4). Pero esa excepción es del envío, no del consentimiento en general. Si la analítica por cuenta es «necesaria» para el contrato (art. 14.5) lo decide el abogado [ABIERTO]. Mientras tanto: aviso y opción de apagarla.

**Que no frene la app** [DECIDIDO 11-dic]. Los eventos se guardan en memoria y se mandan en lotes, nunca esperan a la red. Sin conexión, se encolan con la sincronización. Los crudos **nunca van a la base de los negocios**. La estimación de v-datos-ley, con 10.000 negocios activos, da unos 2,25 millones de eventos al día y unos 800 millones de filas crudas al año [HIPÓTESIS: estimación, no medición]. Eso hincharía las copias y las consultas de la caja. Los conteos del nivel 1 son, como mucho, unos 3,7 millones de filas al año (9.3): poco frente a los crudos. El riesgo real de lentitud es el peso del paquete de terceros, que no se verificó [ABIERTO].

**Sentry, que ya está y no está declarado.** Sentry figura en el stack. Por defecto registra el rastro de clics y el contexto del usuario, y tiene grabación de sesiones opcional. No figura en la lista de quién recibe datos [ABIERTO: v-datos-ley, punto 2c]. Antes de encenderlo en `app.coddvisor.com`:

1. Apagar la grabación de sesiones y el envío de datos personales.
2. Limpiar el texto de los clics registrados.
3. Sumarlo a `datos-personales.md`, al aviso de privacidad (que sube de versión) y a la sección VI del banco 4 si envía datos fuera del país.

**Cada proveedor nuevo entra a la lista antes de recibir el primer dato**, en el mismo cambio que lo conecta [APROBADO: RNF-PRI-03; PROPUESTA: `datos-personales.md`]. Una herramienta de analítica externa no es excepción.

### 17.8 Lo que tiene que existir antes del primer dato de un negocio

Una tienda no abre sin licencia aunque tenga la mercadería lista. Coddvisor no recibe el primer negocio de fuera del equipo sin esto:

| # | Qué | Para qué | Estado |
|---|---|---|---|
| 1 | Aviso de privacidad del sistema, con su versión guardada en cada cuenta | La ley pide informar antes de recopilar (Ley 29733, art. 18; reglamento, art. 6.1) | [PROPUESTA: construida y unida a `main`, para aprobar; `aviso-de-privacidad-del-sistema.md`. Sube de versión con cada finalidad nueva] |
| 2 | Bancos de datos inscritos en el SIPDP, con la sección VI (envío a Brasil y Estados Unidos) | No inscribir es infracción leve, de 0,5 a 5 UIT (reglamento, art. 132.4). Si la autoridad lo pide y no se inscribe, pasa a grave (art. 133.13). Es gratis y automático (arts. 43.3 y 45.2) | [ABIERTO: la guía está lista en `banco-de-datos-personales.md`; el trámite lo hace la fundadora. Si ya se hizo, se anota aquí la fecha] |
| 3 | Lista de quién recibe datos, con su país | Saber a quién se le confían las libretas | [APROBADO: RNF-PRI-03; PROPUESTA: `datos-personales.md`] |
| 4 | Aviso y trámite por los datos en São Paulo | La base vive fuera del país | [APROBADO: RNF-PRI-04, ola 1: «antes de que entre la primera tienda»] |
| 5 | Condiciones del servicio con el contrato de encargo | Que el negocio sepa que Coddvisor trata los datos de sus clientas por su cuenta y no para sí | [ABIERTO: D27, con el abogado] |
| 6 | Procedimiento para avisar un incidente en 48 horas, ensayado una vez | Si algo se filtra, avisar a tiempo | [APROBADO: RNF-PRI-02] |
| 7 | Documento de seguridad con fecha cierta e inventario de sensibles | Lo pide el reglamento (art. 47.1) | [ABIERTO: banco-de-datos-personales.md, sección 5] |
| 8 | Registro de quién hizo qué con los datos, guardado dos años | Lo pide el reglamento (art. 46.3) | [ABIERTO] |
| 9 | Oficial de datos personales | Obligatorio con datos sensibles o grandes volúmenes (art. 37.1). Para una microempresa, desde el 30-nov-2028; para una pequeña, desde ~nov-2027 | [ABIERTO: fecha según el tamaño de la empresa al constituirse] |
| 10 | Evaluación de impacto | Voluntaria, recomendada para sensibles y perfiles (art. 40) | [ABIERTO: recomendada antes de comparaciones y expediente] |

**Por qué antes y no después.** Cada dato que entra sin finalidad declarada queda sin base legal para usarse después de forma agregada. No se puede arreglar hacia atrás: el permiso de hoy no cubre los datos de ayer [HIPÓTESIS. Fuente: cruce del 11-dic, «Lo que no se pidió»]. Si el aprendizaje de miles de negocios es parte del foso, su base legal se pone desde la primera venta.

### 17.9 «Nada se borra» frente al derecho a cancelar

Aquí hay un choque entre dos reglas que hay que resolver a la vista.

- La regla 4 del `CLAUDE.md` dice que nada se borra: eliminar es cambiar el estado [APROBADO].
- La ley da a la persona el derecho a pedir que se borren sus datos (cancelación, en 10 días hábiles). Y no borrar un dato que ya cumplió su fin es infracción leve (reglamento, arts. 82 y 132.3) [Fuente: reglamento citado; también en `aviso-de-privacidad-del-sistema.md`].

**Cómo se reconcilian.** Las dos tienen razón en su terreno. Un libro de caja no se borra porque es la prueba de lo que pasó, como el cuaderno de ventas que se guarda años para la SUNAT. Pero el nombre de la vecina dentro de ese libro sí se puede vaciar. Por eso los datos de una persona se guardan aparte y se referencian, para poder anonimizarlos sin tocar el libro [PROPUESTA: un cambio a RNF-PRI-01, ola 0]. Cuando hay que guardarlos por ley y no se pueden borrar, se disocian o anonimizan (reglamento, arts. 84 y 85, por cotejar).

**Lo que falta** [ABIERTO: `aviso-de-privacidad-del-sistema.md`, «Lo que el código todavía no hace»]:

1. Proponer, en su propia solicitud, la excepción a la regla 4 para los datos personales que cumplieron su fin. [PROPUESTA: `borrar-las-cuentas-de-la-entrada-vieja.md`, 11-dic-2026: olvidar es vaciar, con dos excepciones]
2. Una puerta para cerrar una cuenta a pedido, que vacíe el correo y el nombre, como ya hace `comunidad.olvidar_perfil`. [ABIERTO: ya no en `sistema/`, cuyas cuentas se olvidan todas; la trae la entrada nueva del monorepo]
3. Borrar las huellas vencidas de los cupos de intentos. [PROPUESTA: la misma solicitud las borra con una migración de olvido]

### 17.10 Las preguntas que van al abogado

Juntas, para que una sola consulta las resuelva [ABIERTO: D27]:

1. ¿Las ventas diarias de una persona natural son «ingresos económicos» aunque no se muestren por persona? Recomendación mientras tanto: tratarlas como sensibles.
2. ¿La analítica por cuenta entra en la excepción del contrato (art. 14.5) o pide consentimiento? Recomendación: aviso y opción de apagarla.
3. ¿Entregar la constancia que pide la dueña a la entidad que ella elige convierte a Coddvisor en central de riesgos (Ley 27489) o exige licencia de la SBS?
4. ¿Qué técnica de anonimización basta para las comparaciones? ¿Alcanza el mínimo de 10 con la regla del 50 %?
5. ¿Las comparaciones de prácticas y de horario pasan la revisión de libre competencia (D. Leg. 1034 y la guía de Indecopi de 2026)?
6. ¿Basta la pregunta opcional del régimen, o hace falta una casilla de consentimiento?
7. ¿Cuánto se guardan los datos de un negocio que deja Coddvisor?
8. ¿Cuánto se guarda un audio, si un día entra la voz, y la voz cuenta como dato biométrico? [ABIERTO: D27; sección 11]
9. ¿Qué se puede medir de los colaboradores y qué hay que avisarles? [APROBADO como pendiente: RF-CST-09]
10. Cotejar con el texto oficial los artículos del reglamento marcados «por cotejar»: 3, 6, 8, 10, 13, 31, 37, 41, 76, 82, 84, 85, 87 y III.

Contratar al abogado lo decide un administrador del repositorio [APROBADO: RF-CST-09].

### 17.11 La promesa, en palabras de la dueña

Todo lo anterior se resume en tres frases que se pueden decir en público y cumplir [DECIDIDO 11-dic, decisión 2]:

```
Sus datos son suyos.
Lo que compartimos es anónimo, y siempre junto con
al menos 10 negocios.
A un banco solo va lo que usted firma.
```

Cada frase tiene detrás una regla que la hace verdad: la portabilidad y el exportar sin límite (sección 13), el mínimo de 10 con la regla del 50 % (17.4) y la firma por envío (17.6). Si un día una de las tres deja de poder cumplirse, se cambia la frase antes que el producto la desmienta.

---

---

Anterior: [16. Impacto social](16-impacto-social.md) | [Índice](LEEME.md) | Siguiente: [18. Lo que nunca haremos](18-lo-que-nunca-haremos.md)
