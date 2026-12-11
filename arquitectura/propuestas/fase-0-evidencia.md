# La Fase 0: la evidencia

Acompaña a [fase-0.md](fase-0.md). Reúne lo que se investigó el 10 de
diciembre de 2026 para responder seis preguntas de la fundadora sobre los
dueños de negocios chicos del Perú, y una séptima que no hizo: quién paga.

No repite lo que ya está en el repositorio. Lo amplía:

- [comunidad-evidencia.md](comunidad-evidencia.md), sección 1 (a quién le
  hablamos) y sección 2 (qué ayuda de verdad a un negocio chico).
- `../research_notes/Arquitectura fundacional de Coddvisor/competencia_latam_y_peru.md`,
  secciones 5 y 6.
- `../research_notes/Arquitectura fundacional de Coddvisor/verificacion_peru_tributario.md`,
  para los regímenes.

Cómo leer cada fila:

- **Fuente primaria**: la publica quien levantó el dato (INEI, SUNAT, el autor
  del experimento).
- **Fuente secundaria**: alguien procesó el dato de otro (ComexPerú y la
  Cámara de Comercio de Lima procesan la ENAHO del INEI) o lo cuenta la prensa.
- *(sin confirmar)*: se vio en un resumen o en una sola fuente no oficial.
- Se separa siempre el **dato**, lo que **se infiere** de él y la
  **hipótesis** que solo se prueba en campo.

No se nombran empresas como ejemplo ni para comparar. Las aplicaciones de los
estudios se describen por lo que hacen.

## 1. Por qué no se formalizan

### Lo que declaran

La ENAHO del INEI le pregunta al dueño de un negocio sin RUC por qué no lo
registró. El INEI no publica esa tabla: la procesa el Instituto de Economía y
Desarrollo Empresarial de la Cámara de Comercio de Lima (IEDEP).

| Razón declarada | ENAHO 2022 | ENAHO 2023 | Edición de 2024 | Fuente |
|---|---|---|---|---|
| No es necesario | 51,2 % | 42 % *(sin confirmar)* | 52 % | IEDEP, secundaria |
| Su negocio es pequeño o produce poco | 33,1 % | 27 % *(sin confirmar)* | 33 % | IEDEP, secundaria |
| Es una actividad eventual | 8,5 % | 7 % *(sin confirmar)* | 8,5 % | IEDEP, secundaria |
| Teme no poder con los impuestos | 5,3 % | sin dato | 1,9 % | IEDEP, secundaria |

- **Conflicto.** La edición de junio de 2024 del IEDEP y la de 2022 dan casi las
  mismas cifras. Las de 2023 solo se vieron en prensa. No se pudo saber si
  la de 2024 trae datos nuevos o repite los de 2022. Se resuelve con los
  microdatos de la ENAHO.
- Según el mismo informe de 2022, el 39 % de los negocios sin RUC tiene menos de
  un año.
- Hay unos tres negocios informales por cada formal, unos 5,5 millones en
  2022 (IEDEP).

**Se infiere.** El impuesto no es la razón que dan: lo menciona entre el 2 % y el
5 %. La razón es que **no ven para qué**: «no es necesario» y «es muy
pequeño» suman más de ocho de cada diez.

**Hipótesis.** «No es necesario» puede esconder desconfianza o miedo a que
SUNAT los revise, que en una encuesta oficial no se dice. Solo se prueba
preguntando en confianza (guía de entrevistas en [fase-0.md](fase-0.md)).

### Lo que cuesta formalizarse

| Costo | Cifra | Fuente |
|---|---|---|
| Cuota del Nuevo RUS | S/ 20 al mes hasta S/ 5,000 de ventas o compras; S/ 50 hasta S/ 8,000 | SUNAT y gob.pe, primaria (ya verificada en el repositorio) |
| Licencia municipal en Lima | De S/ 121 a S/ 347 según el distrito y el riesgo | Guía privada de 2026 *(sin confirmar)*: cada municipio fija su tasa |
| Inspección de seguridad (ITSE) para bodegas | Llega hasta 6 meses después de la licencia provisional | gob.pe, primaria |
| Contador externo | De S/ 100 a S/ 450 al mes en el RER o el RMT; de S/ 400 a S/ 900 con planilla | Dos guías privadas *(sin confirmar)* |
| Emitir electrónicamente | Quien se inscribe en el RER, el RMT o el General es emisor desde ese día (desde el 1-jun-2026) | RS 000075-2026, primaria (ya verificada) |

Hoy solo el 20,6 % de las municipalidades simplificó el trámite de licencia
(ComexPerú 2024, ya en el repositorio).

### Lo que temen

- **Perder un programa social** (Pensión 65, Juntos). **No se encontró ninguna
  fuente** que diga que tener RUC lo hace perder. Pensión 65 pide pobreza
  extrema según el SISFOH y no recibir pensión (gob.pe). El SISFOH clasifica
  hogares, pero no afilia ni desafilia (prensa). Queda como **hipótesis** que
  se prueba en las entrevistas: el miedo puede existir aunque la regla no.
- **Que la plata quede a la vista** y **que SUNAT los revise**: no hay medición
  pública. Hipótesis.

### Lo que perciben que ganan

- El beneficio que perciben al formalizarse viene cayendo. Las mypes en
  etapa inicial o con prácticas precarias perciben menos beneficio, y en
  comercio la transición empieza con menos «capacidad formal» que en
  servicios o producción (ComexPerú 2024, índice de capacidad formal,
  secundaria).

### Lo que dicen los experimentos

Son estudios con grupo de comparación, el único tipo que separa lo que
funciona de lo que solo suena bien.

| Estudio | Dónde | Qué se probó | Qué pasó |
|---|---|---|---|
| Jaramillo (GRADE, 2009) | Cercado de Lima, negocios sin licencia | Pagarles todo el trámite de la licencia municipal y acompañarlos | **Solo 1 de cada 4 la sacó.** Pesan más los costos que vienen después (inspecciones, impuestos, temas laborales) que el trámite. Un tercio de quienes no la sacaron tuvo problemas con otras reglas, como la zonificación |
| Andrade, Bruhn y McKenzie (2016) | Brasil | Información; información más registro gratis y un año de contador; inspección municipal | Información y registro gratis: **efecto cero o negativo**. La inspección: un aumento significativo pero pequeño |
| Bruhn y McKenzie (2014), revisión | Varios países | Reformas para abrir empresas más fácil | La mayoría sube poco o nada el número de formales. **La mayoría de los negocios informales no gana en neto al formalizarse** |
| De Mel, McKenzie y Woodruff (2013) | Sri Lanka | Información, reembolso del trámite y pagos en dinero por formalizarse | Solo los pagos movieron a una parte importante. Los negocios se formalizan cuando el beneficio sube *(cifras exactas sin confirmar en el texto completo)* |

**Se infiere.** Bajar el costo o explicar el trámite no basta. Un negocio se
formaliza cuando ganar algo concreto lo pide: una clienta que exige
comprobante, un crédito, un proveedor o un comprador que solo trabaja con
RUC.

## 2. Tecnología: qué tienen y cómo operan

| Dato | Cifra | Año | Fuente |
|---|---|---|---|
| Hogares con celular | 94,2 % (Loreto 85,6 %, Lima 97,7 %) | 2024 | ENAHO vía ComexPerú, secundaria |
| Personas de 6 años o más que usan celular | 91,3 % | 3.er trimestre de 2025 | INEI, primaria |
| Usuarios de internet que entran por el celular | 90,7 % | 1.er trimestre de 2026 | INEI, primaria |
| Hogares con computadora | 37,8 % | 2.º trimestre de 2025 | INEI, primaria |
| Hogares con conexión a internet | 90,6 % | 2024 | ENAHO vía ComexPerú, secundaria |
| Hogares con conexión a internet | 62,7 % | 1.er trimestre de 2026 | INEI, primaria |
| Microempresarios con celular | 67,2 % | 2022 | ENAHO vía ComexPerú, secundaria |
| Mypes con local que tienen internet en el local | 5,9 % | 2022 | ENAHO vía ComexPerú, secundaria |
| Mujeres que dirigen una mype y usan su propio celular | 90,9 % | 2024 | PRODUCE con la ENAHO *(sin confirmar: visto en un resumen)* |
| Mipymes formales con computadora de escritorio | 70,9 % | 2023 | PRODUCE, Encuesta Económica Anual, primaria |
| Quienes usan mensajería y usan WhatsApp | 98,6 % | 2025 | OSIPTEL, ya en el repositorio |
| Emprendedores que usan WhatsApp para vender, comprar o gestionar | 97 % | 2025 | Prensa sin encuesta de origen *(sin confirmar)* |
| Mypes de ropa de Gamarra cuya principal plataforma digital son las redes sociales, WhatsApp incluido | 67,5 % de 385 | 2025 | Estudio académico, secundaria |

- **Conflicto 1: internet en el hogar.** El 90,6 % de la ENAHO (vía ComexPerú) y
  el 62,7 % del INEI no miden lo mismo. **Se infiere**, sin confirmar, que la
  primera cuenta cualquier acceso, celular incluido, y la segunda un servicio
  contratado para el hogar. Para Coddvisor importa la primera: casi todos
  entran por el celular.
- **Conflicto 2: celular del hogar y celular del dueño.** El 94,2 % es de
  hogares; el 67,2 % de 2022 es de microempresarios. Hay dos años de
  diferencia y quizá otra pregunta. No se resolvió.
- **El 70,9 % con computadora es de mipymes formales** que responden una
  encuesta de empresas. No dice nada del negocio sin RUC.
- **Nadie midió cuántos negocios informales usan computadora para el
  negocio.** Se propone medirlo en las entrevistas.

**Se infiere.** El aparato de la dueña es el celular, casi siempre el suyo
propio. La computadora del negocio es rara fuera de las formales. El local
casi nunca tiene internet propio: vive de los datos del celular. Esto
confirma EX-20 (un Android de gama baja con red lenta) y la venta sin
conexión de la ola 1.

## 3. Lo que hacen todos los días y lo que les sirve

### Cómo llevan el negocio

| Dato | Cifra | Fuente |
|---|---|---|
| No lleva ningún registro de cuentas | 76,5 % (75,6 % en 2022) | ENAHO 2024 vía ComexPerú, secundaria |
| Solo apuntes personales de gastos o ingresos | 19,8 % | ídem |
| Libros contables o un sistema completo | 3,7 % | ídem |
| En comercio, lleva algún registro | 34 % | ídem |
| Tiene un local solo para el negocio | 47,8 %; el 52,2 % no tiene local | ídem |
| De los que tienen local: con luz de red pública, agua y desagüe | 59,3 %, 22,7 % y 13,2 % | ídem |
| En comercio, local propio | 57,9 % | ídem |
| En comercio, horas de trabajo a la semana de sus trabajadores | 20,9 | ídem |
| Tiene al menos un producto financiero formal | 54,1 % (en comercio, 50,8 %) | ídem |

«Local» incluye un puesto fijo en la vía pública, un puesto en un mercado y un
espacio dentro de la vivienda (definición de ComexPerú).

### Lo que ganan

| Dato | Cifra | Fuente |
|---|---|---|
| Ganancia anual promedio de una mype de comercio | S/ 10,717, la más baja de los tres grupos | ENAHO 2024 vía ComexPerú, secundaria |
| Lo mismo, al mes | S/ 893 (10,717 ÷ 12) | Cálculo propio |
| Sueldo promedio de un trabajador pagado en comercio | S/ 706 al mes, 24,4 % menos que en 2023 | ídem |
| Dueños que son jefes de hogar | 51,6 % (en comercio, 46,3 %) | ídem |

### Lo que se sabe que ayuda

Lo que ya está en [comunidad-evidencia.md](comunidad-evidencia.md), sección 2,
se resume en una línea. Lo nuevo va completo.

| Estudio | Dónde | Qué pasó |
|---|---|---|
| Drexler, Fischer y Schoar (2014) | República Dominicana | Una regla práctica le ganó al curso de contabilidad: dos cajones separados, el del negocio y el de la casa, y un vale para pasar plata de uno a otro. **A fin de mes se cuenta el cajón del negocio y se sabe la ganancia.** Ventas en semanas malas unos 25 % más altas (ya en el repositorio) |
| Karlan y Valdivia (2011) | Lima y Ayacucho, clientas de un programa de microcrédito | La capacitación mejoró el registro de lo que se saca del negocio y la reinversión. **No subió las ventas ni la ganancia.** Pagarse un sueldo fijo y formalizarse no cambiaron. Sí subió la permanencia de las clientas en el programa |
| Valdivia (2015) | Lima, 1 979 dueñas | Ventas más de 15 % más altas a los dos años (ya en el repositorio) |
| Rodríguez-Lesmes y Gutiérrez (2023) | Colombia, tenderos | Una aplicación gratis de lecciones cortas, promovida por estudiantes del barrio con incentivo: **de cada 100 negocios invitados, 4 la instalaron y la usaron** |
| Medhi y otros (2011) | Varios países en desarrollo | Para quien tiene pocos años de estudio, una pantalla con texto resultó inservible la primera vez. En banca por celular, la pantalla con imágenes tuvo más tareas completadas; la voz fue más rápida para quien la entendía |

**Se infiere.**

1. Lo que funciona es **concreto y diario**: contar la plata, separar la del
   negocio de la de la casa. No funciona la teoría contable.
2. **Una aplicación no se adopta porque exista ni porque sea gratis.** Cuatro
   de cada cien la usaron. Coddvisor no puede contar con que la descarga
   traiga el uso: el primer día tiene que dar algo que el cuaderno no da.
3. Mejorar los registros no garantiza más ganancia. Coddvisor no debe prometer
   que su negocio ganará más: puede prometer que **sabrá** cuánto gana.

### Lo que pagan hoy

- Al contador, de S/ 100 a S/ 450 al mes un negocio en el RER o el RMT, según
  guías privadas *(sin confirmar)*. Quien no tiene RUC no paga contador.
- Los planes de Coddvisor que se suponen hoy son Gratis S/ 0, Emprende S/ 69,
  Negocio S/ 129 y Empresa S/ 249, con IGV ([modelo-de-negocio.md](modelo-de-negocio.md),
  hipótesis).
- **Cuánto pagaría la dueña por un sistema no está medido en el Perú.** Se
  propone medirlo en las entrevistas.

## 4. El rubro decidido: ropa y calzado

- El emporio de Gamarra tenía 31 737 establecimientos en 2016 y 39 630 en 2017.
  El 83,7 % de las empresas estaba registrado como persona natural (INEI,
  primaria; cifras vistas en un resumen *(sin confirmar)*).
- **No se encontró** cuántas tiendas de ropa y calzado hay en el país, con y
  sin RUC. El V Censo Nacional Económico de 2022 del INEI debería tenerlo.
- **No se encontró** cuántos contribuyentes hay en cada régimen (Nuevo RUS, RER,
  RMT, General). SUNAT no lo publicó en lo que se pudo leer. Hay 2,34 millones
  de mypes formales en 2024 (PRODUCE).
- La memoria para inversionistas cuenta 1,79 millones de negocios que podrían
  pagar ([modelo-de-negocio.md](modelo-de-negocio.md), anexo A10). No se
  verificó aquí.

## 5. Gamificación: qué dice la evidencia

| Estudio | Qué encontró |
|---|---|
| Sailer y Homner (2020), metaanálisis en educación | Efectos **pequeños**: g = 0,36 en motivación y g = 0,49 en aprendizaje |
| Metaanálisis de 2023 sobre motivación propia | Efecto pequeño: g = 0,26 |
| Anderson y otros (2013), insignias | Orientan a quien ya usa el producto; no atraen gente nueva (ya en el repositorio) |
| Silverman y Barasch (2023), rachas | Una racha intacta a la vista **aumenta** el uso siguiente. Una racha rota a la vista lo **reduce**, sobre todo si la persona se culpa a sí misma. El daño baja si la racha se puede **reparar**. Mucha gente abandona cuando se rompe |
| Karlan, McConnell, Mullainathan y Zinman (2016), recordatorios | Un recordatorio al mes subió el ahorro 6 %. En el Perú, el que nombraba **la meta concreta** de la persona lo subió 16 %; el genérico, nada |

**Se infiere.**

1. Los puntos y las insignias mueven poco. Un sistema de gestión ya tiene una
   recompensa propia y diaria: **ver la plata**.
2. Una racha diaria es peligrosa en un negocio. El día sin ventas (enfermedad,
   feriado, lluvia) la rompe sin culpa de la dueña. Y si se culpa, abandona.
3. **Un recordatorio rinde cuando nombra algo concreto de ella**: su meta, su
   cifra, la clienta que le debe.
4. Ningún estudio encontrado probó la gamificación en un sistema de gestión de
   negocios chicos. Es un vacío.

## 6. Lo que más valoran

**No hay medición peruana** de qué momento de un sistema valora más la dueña.
Hay pistas:

- El 52,4 % empezó por necesidad, y el 51,6 % es jefe de hogar: el ingreso de
  la casa depende del negocio (ComexPerú 2024).
- La regla que funcionó en República Dominicana termina en un momento: **contar
  el cajón del negocio y saber la ganancia** (Drexler y otros, 2014).
- Lo que más preocupa a los gremios: extorsión e inseguridad, crédito y
  trámites (ya en el repositorio, sin método publicado).
- El lienzo ya eligió como promesa que «cada noche sabe cuánto ganó su
  tienda» ([lienzo-de-coddvisor.md](lienzo-de-coddvisor.md)).

Todo lo demás es hipótesis y se prueba en las entrevistas.

## 7. Quiénes son

| Dato | Comercio | Servicios | Producción | Todas | Fuente |
|---|---|---|---|---|---|
| Dirigidas por mujeres | 73,6 % | 37,3 % | 46,9 % | 51,4 % | ENAHO 2024 vía ComexPerú |
| Edad promedio del dueño | 46 años | 43 | 45 | 44 | ídem |
| Estudios | Secundaria completa | Técnicos incompletos | Secundaria completa | Secundaria completa | ídem |
| Empezó por necesidad | | | | 52,4 % (48,8 % en 2019) | ídem |
| Trabajadores que son familiares | 88,6 % | | | 81,4 %; de ellos, el 95,2 % sin sueldo | ídem |

- **La hija o el hijo que enseña.** Entre el 30 % y el 40 % de los padres
  aprendió a usar la computadora e internet de sus hijos. Pasa más en mujeres
  y en familias de menos ingresos (Correa, 2014, en el Journal of
  Communication; secundaria, leído en la nota de prensa; el país de la muestra
  *(sin confirmar)*). No se encontró un estudio sobre negocios familiares.
- **El contador.** Hay más de 63 mil contadores colegiados en el país (Colegio
  de Contadores Públicos de Lima, año sin confirmar). **No se encontró** a
  cuántos negocios atiende cada uno.
- **La lengua materna** del dueño no aparece en lo que se pudo leer. Está en la
  ENAHO y se saca de sus microdatos.

## Lo que no se pudo confirmar

- La tabla del INEI con las razones para no registrarse, año por año, y si la
  edición de 2024 del IEDEP trae datos nuevos.
- Si tener RUC hace perder un programa social, o si solo se teme.
- Cuántos negocios informales usan computadora para el negocio.
- Cuántas tiendas de ropa y calzado hay en el país, con y sin RUC.
- Cuántos contribuyentes hay en cada régimen.
- A cuántos negocios atiende un contador.
- Cuánto pagaría una dueña por un sistema.
- Las cifras exactas de De Mel, McKenzie y Woodruff (2013) y de PRODUCE sobre
  el celular de las dueñas.
- La lengua materna de los dueños.
- Cualquier estudio de gamificación en sistemas de gestión de negocios
  chicos.

## Fuentes

Formalización:
[IEDEP, Informalidad 360°, 2024](https://www.camaralima.org.pe/wp-content/uploads/2025/09/Informalidad-360.pdf),
[IEDEP, Informalidad 360°, 2023](https://www.camaralima.org.pe/wp-content/uploads/2023/06/iedep-informalidad-360%C2%BA.pdf),
[Gestión, 51 %](https://gestion.pe/economia/el-51-de-empresas-informales-en-el-peru-considera-que-no-debe-registrarse-a-la-sunat-negocios-noticia/),
[La Cámara, 42 %](https://lacamara.pe/peru-cuenta-con-55-millones-de-negocios-informales-de-los-cuales-42-considera-no-necesaria-la-formalizacion/),
[Jaramillo, GRADE](https://www.grade.org.pe/upload/publicaciones/archivo/download/pubs/AI13.pdf),
[Jaramillo, IDOS 2009](https://www.files.ethz.ch/isn/104049/2009-12e.pdf),
[De Mel, McKenzie y Woodruff](https://www.nber.org/system/files/working_papers/w18019/w18019.pdf),
[Bruhn y McKenzie](https://thedocs.worldbank.org/en/doc/706571530043783793-0160022017/original/Mar92pmEntryRegulationandFormalization.pdf),
[Bruhn y McKenzie, resumen de CEPR](https://grp.cepr.org/publications/pedl-policy-insights/entry-regulation-and-formalization-microenterprises-developing),
[Licencia en Lima, guía privada](https://tramitesperu.com/calculadoras/licencia-funcionamiento/),
[Licencia provisional para bodegas, gob.pe](https://www.gob.pe/22325-obtener-licencia-provisional-de-funcionamiento-para-bodegas),
[Pensión 65, requisitos](https://www.gob.pe/623-acceder-a-servicios-para-personas-adultas-mayores-programa-pension-65-condiciones-para-afiliarte),
[SISFOH, prensa](https://www.expreso.com.pe/economia/sepa-como-recibir-una-pension-de-s-250/).

Tecnología:
[ComexPerú, Mypes 2024](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf),
[ComexPerú, Mypes 2022](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/8482/reporte-mypes-2022.pdf),
[INEI, TIC del 2.º trimestre de 2025](https://www.inei.gob.pe/media/MenuRecursivo/boletines/informetecnico_tics_iit25.pdf),
[INEI, TIC del 3.er trimestre de 2025](https://m.inei.gob.pe/media/MenuRecursivo/boletines/tic-iii-trimestre_2025_1.pdf),
[INEI, hogares con internet, 1.er trimestre de 2026](https://www.gob.pe/institucion/inei/noticias/1412359-el-62-7-de-los-hogares-del-pais-tuvo-conexion-a-internet-entre-los-meses-de-enero-y-marzo-de-2026),
[PRODUCE, Mipyme en cifras 2024](https://www.producempresarial.pe/wp-content/uploads/2025/11/La-Mipyme-en-Cifras-2024_.pdf),
[Infobae, WhatsApp y mypes](https://www.infobae.com/peru/2025/12/13/del-efectivo-al-chat-conveniencia-para-las-mype-en-whatsapp/),
[Estudio de mypes de ropa en Gamarra](https://revistas.udes.edu.co/aibi/article/download/3530/3309/36163).

Lo que ayuda:
[Drexler, Fischer y Schoar](https://web.mit.edu/aschoar/www/KIS-DFS-March2013.pdf),
[Karlan y Valdivia](https://documents1.worldbank.org/curated/en/737211468139183866/pdf/WPS5642.pdf),
[Rodríguez-Lesmes y Gutiérrez](https://link.springer.com/article/10.1007/s40821-025-00293-y),
[Medhi y otros](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf),
[Contador, guía privada](https://cuantomecuesta.com/pe/contador-contabilidad/),
[Contador, segunda guía](https://laley.pe/contador-externo-vs-contador-interno-que-conviene-a-tu-negocio-en-peru/).

Rubro:
[INEI, Gamarra 2017](https://www.inei.gob.pe/media/MenuRecursivo/publicaciones_digitales/Est/Lib1555/libro.pdf),
[PRODUCE vía Andina, mypes formales 2024](https://andina.pe/agencia/noticia-peru-numero-empresas-formales-crecio-2024-y-suman-234-millones-1029970.aspx).

Gamificación:
[Sailer y Homner](https://link.springer.com/article/10.1007/s10648-019-09498-w),
[Metaanálisis de 2023](https://link.springer.com/article/10.1007/s11423-023-10337-7),
[Silverman y Barasch](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions),
[Karlan y otros, recordatorios](https://www.nber.org/papers/w16205).

Perfiles:
[Correa, padres que aprenden de sus hijos](https://sciencedaily.com/releases/2014/01/140124082717.htm),
[Contadores colegiados, El Peruano](https://elperuano.pe/noticia/304895-mas-alla-de-numeros-el-valor-del-contador).
