# La brújula de Coddvisor

[Índice](LEEME.md)

## 21. Decisiones abiertas y cambios a reglas que esta brújula pide

Esta brújula decide el rumbo, pero no cambia sola ninguna regla. Cada choque
con una base, un requerimiento o una propuesta va en su propia solicitud, a la
vista, con su prueba [APROBADO: CLAUDE.md, regla 7; `06-antes-de-unir.md`].
Así nadie se entera de un cambio por sorpresa, como cuando en una tienda se
cambia el precio en la caja sin cambiar la etiqueta del colgador.

Hay dos listas. La primera son decisiones que todavía no se toman. La segunda
son decisiones ya tomadas el 11-dic que chocan con algo escrito en el
repositorio.

### 21.1 Decisiones abiertas

Cada una trae la recomendación y quién decide. «Si no se decide» dice qué se
hace mientras tanto, para que nadie se quede bloqueado.

| N.º | La decisión | Recomendación | Quién decide | Para cuándo | Si no se decide |
|---|---|---|---|---|---|
| A1 | **Cuánto puede costar el plan Básico.** La fundadora rechazó la regla «el gratis no cuesta más que la mitad del margen de los pagantes» [DECIDIDO 11-dic], decisión 8 | Vigilar cada mes la proporción «costo del gratis / todo lo que entra», como alarma, sin cifra fija hasta tener datos de pilotos | La fundadora | Al cerrar el primer mes de pilotos | Se mide igual; nadie sube un consumo del Básico sin decir su costo (pregunta 3) |
| A2 | **Otras fuentes de ingreso:** donaciones, micropagos simbólicos (un informe a S/ 3,90), ingresos de la bolsa laboral | La investigación terminó (sección 13.8): pases de intensidad y paquetes con precio que nace de su costo, «apadrine a una dueña» con convenios en vez de donaciones, y Talento cobrando solo al negocio. Una fuente por trimestre. Ninguna se aprueba sin su costo legal y su efecto en la confianza | La fundadora | Cuando termine la investigación | No se construye ninguna fuera de los planes |
| A3 | **Precio fundador congelado** mientras siga pagando | Sí, y que cubra el precio, no las cuotas | La fundadora | Antes de publicar precios | No se promete en ningún texto |
| A4 | **La ruta B del comprobante:** que Coddvisor firme y envíe a SUNAT sin proveedor, a unos S/ 0 por documento. Reabre la decisión P1 del 3-dic, que eligió un proveedor (PSE) | Pedir al contador y al tributarista que la confirmen antes de publicar las cuotas. Sin ella, los 100 comprobantes del Básico no se sostienen | La fundadora, con un administrador del repositorio; confirma el contador | Antes de la ola 2 | El Básico se publica sin cuota de comprobantes |
| A5 | **El asistente por voz** («Vendí 50 cajas de manzana a don Lucho») | Evaluarlo después de la ola 1, con costo por uso medido, tiempo de guardado del audio y opinión legal sobre la voz como dato biométrico (D27) | La fundadora, con el abogado | Después de los pilotos de la ola 1 | Sigue fuera: la IA no entra en la ola 1 [APROBADO: `07-primer-alcance.md`] |
| A6 | **La herramienta para medir el uso** y su configuración | Una que agrupe eventos en lotes, sin grabar pantallas ni texto de campos, con datos en la región aprobada | Un administrador del repositorio | Antes de abrir la ola 1 | No se mide el nivel 2 (recorridos); el nivel 1 (conteos) se puede hacer en casa |
| A7 | **Desde qué ola se muestran las comparaciones** | Guardar desde la ola 1 lo que hace falta (rubro, zona, hora, horario). Mostrarlas solo cuando las celdas lleguen a 10 negocios y con prueba al azar | La fundadora | Al cerrar los pilotos | Solo se compara a la dueña consigo misma [APROBADO: RF-REP-04] |
| A8 | **El quinto indicador de impacto** («avance tecnológico del país») en forma medible | «Negocios que digitalizaron su registro por primera vez», porque el 76,5 % no anota nada | La fundadora | Antes de la primera postulación a un concurso | Se publican cuatro indicadores |
| A9 | **Metas y responsable de cada canal de llegada** | Una meta al mes y una persona por canal, como pide la prioridad número uno | El equipo | Antes de abrir la ola 1 | El plan escrito sigue en unos 16 negocios nuevos al mes |
| A10 | **Cuándo entran el abogado y el tributarista** | Antes de abrir la ola 1: condiciones del servicio, banco de datos 4, comparaciones, textos de impuestos y la revisión legal de RF-CST-09 | La fundadora | Antes de la ola 1 | No se abre la ola 1 al público |
| A11 | **Cuándo se contrata el diseño de marca** (identidad e ilustraciones de emprendedores peruanos) | Antes de los pilotos: la primera impresión no se repite | La fundadora | Antes de los pilotos | Se usa el sistema de diseño actual, sin ilustraciones generadas por IA como marca |
| A12 | **La cuota de IA del Básico frente a la regla «sin IA en la ola 1»** | La cuota existe como dato y vale desde que la primera función con IA entre en una ola. No contradice la regla: la completa | Un administrador del repositorio | Al escribir RF-PLA (C5) | La cuota queda en cero |

### 21.2 Cambios a reglas que esta brújula pide

Cada fila es una solicitud aparte. El orden de la tabla es el orden
recomendado. Todos los archivos se comprobaron en el repositorio el 11-dic.

| N.º | El cambio | Archivo exacto | Qué cambia | Su solicitud |
|---|---|---|---|---|
| C1 | **Del usted al tú** [DECIDIDO 11-dic], decisión 16 | `arquitectura/bases/04-experiencia.md` (EX-01 y los ejemplos que dicen «usted»); `arquitectura/bases/00-constitucion.md` (principio 9); `CLAUDE.md` («Idioma y trato»); `.claude/skills/textos/SKILL.md`; `.claude/agents/revisor-de-pantallas.md`; el catálogo de textos en `paquetes/textos/`; `arquitectura/requerimientos/RNF-USA.md` (RNF-USA-01, «Trato de usted»); `marca/identidad-de-marca.html` (la voz) | El trato pasa a tú en todo texto que lee la dueña. Antes se prueba con dueñas reales. Talento y quien busca trabajo: [ABIERTO; recomendación, decidirlo en esta misma solicitud, para que una sola cuenta no hable de dos formas] | Una sola solicitud, «Trato de tú», después de la prueba con dueñas. Hasta entonces, todo en usted |
| C2 | **«Reportes» pasa a llamarse «Mi negocio»** [DECIDIDO 11-dic], decisión 16 | `arquitectura/bases/04-experiencia.md` (EX-25 y EX-26, nombres del menú); el catálogo de textos; el menú de `prototipos/erp/` | Cambia la palabra en pantalla. El código interno RF-REP no cambia: los códigos no se renumeran | «Mi negocio en el menú» |
| C3 | **Gastos separados de compras de mercadería, con una línea que explica la diferencia** [DECIDIDO 11-dic] | `arquitectura/requerimientos/RF-CAJ.md` (RF-CAJ-08 y RF-CAJ-10) | Ya están separados [APROBADO]. Se suma el texto que explica que la mercadería es lo que el negocio necesita para seguir vendiendo | Puede ir con C2 |
| C4 | **Talento abierto a negocios del Nuevo RUS** [DECIDIDO 11-dic], decisión 14 | `arquitectura/talento/RF-TAL.md` (RF-TAL-04, «Solo publica un negocio con RUC activo y habido»); `arquitectura/talento/propuestas/talento.md` (lista para abrir e insignias) | RUC del Nuevo RUS activo y habido también publica, con información clara al postulante (régimen, si ofrece planilla), sueldo visible nunca bajo el mínimo, mayores de 18. Sin RUC, nunca | «Talento para el Nuevo RUS», después del abogado laboral. Lee antes `arquitectura/talento/CLAUDE.md` |
| C5 | **Las reglas del precio, como requerimiento** [DECIDIDO 11-dic como hipótesis], decisión 7 | `arquitectura/requerimientos/RF-PLA.md` (hoy solo tiene RF-PLA-01 y RF-PLA-02) | Requerimientos nuevos con su prueba: «las ventas, los gastos o la cantidad de ventas anotadas nunca cambian el precio ni consumen una cuota»; el límite se aplica al crear, nunca al operar; contadores siempre a la vista («2 de 3 integrantes»); pase de temporada de 30 días al año; 30 días de prueba al intentar crear algo que el plan no trae; 3 meses de Emprende al salir del Nuevo RUS | «Reglas del precio» |
| C6 | **Todas las funciones en todos los planes** [DECIDIDO 11-dic], decisión 7 | `arquitectura/bases/07-primer-alcance.md`, sección «La ola 1 es el plan Básico» | Hoy dice que «lo de la ola 6 en adelante es de los planes pagados» (decisión del 10-dic). Pasa a decir que todos los planes traen todas las funciones y cambia la intensidad | Con C5 |
| C7 | **El día confirmado** [DECIDIDO 11-dic], decisión 4 | `arquitectura/requerimientos/RF-CST.md` (RF-CST-02); `arquitectura/funciones/2026-12-10-semana-del-negocio/especificacion.md` y `plan.md`; `arquitectura/propuestas/fase-0.md` (G2); `arquitectura/propuestas/camino-de-crecimiento.md` (sección 5) | En un negocio sin caja, hoy un día cuenta «si se registró al menos una venta». Pasa a contar el día confirmado, con tres respuestas que valen igual. Suma el horario propuesto a las 3 semanas, el día de reserva y los feriados de una tabla por país | «Día confirmado». Debe unirse antes de implementar la tarea B del plan de la semana del negocio, que hoy guarda «la primera venta de cada sede en el día» |
| C8 | **Medición del uso en dos niveles** [DECIDIDO 11-dic], decisión 3 | Requerimiento nuevo en `arquitectura/requerimientos/` (hoy no existe ninguno) y su línea en `olas.json`; `arquitectura/propuestas/aviso-de-privacidad-del-sistema.md`; `arquitectura/propuestas/banco-de-datos-personales.md` (banco 4) | Nivel 1: conteos sin persona desde la ola 1. Nivel 2: recorridos con seudónimo, nombrados en el aviso, que la persona apaga, reducidos a conteos a los 90 días. Prohibido grabar pantallas o texto de campos | «Medir el uso». Pasa por `/revision-adversaria` (datos personales) |
| C9 | **Sentry declarado y sin datos personales** [DECIDIDO 11-dic], decisión 3 | `arquitectura/requerimientos/RNF-PRI.md` (RNF-PRI-03, la lista de quién recibe datos); `arquitectura/propuestas/datos-personales.md` («Los que llegan después») | Sentry entra a la lista con su país y su configuración sin datos personales. Hoy solo aparece en notas de investigación y en el revisor de privacidad | Con C8 o sola |
| C10 | **Los principios de gamificación G1 a G6 pasan a ser base** [APROBADO en lo esencial por RF-CST; DECIDIDO 11-dic el ajuste] | `arquitectura/propuestas/fase-0.md` (G1 a G6, «por aprobar»); `arquitectura/propuestas/camino-de-crecimiento.md` (C3); `arquitectura/bases/04-experiencia.md` | G1 cambia a «nunca puntos; logros solo por hechos únicos del negocio» (C3). G2 cambia con el día confirmado (C7). Quedan como reglas de experiencia | «Gamificación sana en las bases», después de C7 |
| C11 | **Un solo nombre para el plan gratis: Básico** | `arquitectura/propuestas/lienzo-de-coddvisor.md` y `arquitectura/propuestas/modelo-de-negocio.md` (dicen «Gratis»); `07-primer-alcance.md` ya dice «Básico» | «Gratis» pasa a ser el precio, no el nombre. Los precios S/ 69, 129 y 249 pasan a S/ 49,90, 99,90 y 249,90, como [HIPÓTESIS] para pilotos | «Nombres y precios de los planes» |
| C12 | **Los números honestos en el modelo** [DECIDIDO 11-dic], decisión 9 | `arquitectura/propuestas/modelo-de-negocio.md` (tabla de cinco cifras: «Unos 267 con el gasto de S/ 26,400»; y «Un negocio Gratis cuesta S/ 7.20 al mes») | 267 pasa a unos 550, con el rango de 550 a 830 según el paso a pago. El costo del Básico pasa a ~S/ 1 si se confirma la ruta B (A4); si no, se recalcula. Se suma la sexta cifra: el costo del gratis | Con C11 |
| C13 | **Mínimo de 10 negocios por grupo comparado** [DECIDIDO 11-dic], decisión 5 | `arquitectura/propuestas/camino-de-crecimiento.md` (sección 6: «grupos de 20 negocios o más») | Para las comparaciones dentro del producto, pasa a 10 por grupo, ninguno que pese más del 50 %, y el bloqueo por resta entre niveles vecinos. Para las cifras que salen afuera (jurados, prensa) sigue el mínimo de 20 (secciones 12.8 y 16.8). Los dos mínimos son datos | Con C7 o sola |
| C14 | **El consejero como requerimiento** [DECIDIDO 11-dic], decisión 6 | Requerimiento nuevo; se coordina con `RF-CST.md` (RF-CST-06, topes de avisos) | Máximo un aviso al día (dato), cada tipo silenciable, una regla simple por vez, con cifras de la dueña. Lo de impuestos con fecha, fuente y «revíselo con su contador» | «El consejero» |
| C15 | **Las prácticas comparables** [DECIDIDO 11-dic], decisión 5 | Requerimiento nuevo (catálogo de prácticas como dato) | Las 10 prácticas iniciales, las tres reglas para no mentir y la prueba al azar | «Prácticas comparables», después de A7 y A10 |
| C16 | **Reabrir P1 si se confirma la ruta B** | `arquitectura/research_notes/comprobante-electronico-2026-12-02.md`, sección 8 («Lo que se decidió») | Hoy: «Coddvisor arma, un PSE firma y envía». Se suma la ruta B para el Nuevo RUS si el contador la confirma | Solo si A4 sale que sí |
| C17 | **Celebración de hitos en EX-17** [DECIDIDO 11-dic], decisión 18 | `arquitectura/bases/04-experiencia.md` (EX-17) y sus pruebas en `sistema/`; `marca/identidad-de-marca.html`, sección 8 | Una segunda excepción, «la celebración de un hito»: no pide nada, no bloquea ningún botón, se detiene fuera de la vista, queda quieta con «reducir movimiento» y la pantalla sale igual si no carga (7.4 y 10.13, fila 1) | «Celebrar hitos». Antes de C10 |
| C18 | **La cifra principal puede ser lo más grande de la pantalla** [DECIDIDO 11-dic], decisión 18 | `.claude/skills/design-taste-frontend/SKILL.md` (hoy: «Una cifra nunca es más grande que el título de la pantalla») | La cifra principal, una sola, puede ser lo más grande. Las demás siguen la regla de hoy (10.13, fila 2) | «Números que sobresalen». Va con C17 o sola |
| C19 | **Dos capas: el mostrador y la vitrina** [HIPÓTESIS; la decide la fundadora con el diseñador] | `arquitectura/bases/04-experiencia.md` (una regla nueva para la vitrina); `marca/identidad-de-marca.html` (la proporción de seis partes neutras); `.claude/skills/design-taste-frontend/SKILL.md` (nueve de diez) | Una sola proporción de color por capa: en el mostrador manda la guía (seis de diez); en la vitrina, más color de marca y de ilustración. El mostrador también lleva calidez sin peso (10.4) | «Mostrador y vitrina», después de la prueba con dueñas |
| C20 | **RF-PLA-02: la caja de más se abre como prueba de 30 días** [DECIDIDO 11-dic], decisión 7 | `arquitectura/requerimientos/RF-PLA.md` (RF-PLA-02: si una tienda pasa el cupo de cajas, «se deja abrir y se avisa») | Al intentar crear algo que el plan no trae, se abre con 30 días de prueba del plan siguiente. Nunca se corta una venta (7.10 y 13.2) | Con C5 |
| C21 | **El catálogo público, separado de la tienda en línea** [DECIDIDO 11-dic], decisión 11 | Requerimiento nuevo en `arquitectura/requerimientos/` y su línea en `olas.json`; `arquitectura/bases/07-primer-alcance.md` (su ola); `arquitectura/requerimientos/RF-TRI.md` (aclarar RF-TRI-03: un catálogo no es un comprobante) | El catálogo sale solo de lo que ella cargó, sin carrito ni pagos, justo después de la ola 1 (11.4, punto 6) | «Catálogo público», después de que el tributarista aclare RF-TRI-03 |
| C22 | **La brújula en las instrucciones** | `CLAUDE.md` («Antes de escribir código»); `.claude/skills/especificar/SKILL.md`; `.claude/skills/pantalla/SKILL.md` | Una línea en el `CLAUDE.md`: «Antes de diseñar una pantalla, función o tabla, lea las secciones 1 y 20 de `arquitectura/brujula/` (y 7 y 10 si es una pantalla)». En `especificar`, que las preguntas de 20.1 vayan en «Para qué». La línea del `CLAUDE.md` va en la misma solicitud que trae esta brújula; las dos skills quedan para su propia solicitud, porque las sesiones no editan `.claude/skills/` | «Leer la brújula». Conviene que sea la primera |
| C23 | **Las piezas del motor de llegada en la ola 1** [ABIERTO: lo decide la fundadora; recomendación] | Requerimiento nuevo en `arquitectura/requerimientos/` y su línea en `olas.json`; `arquitectura/bases/07-primer-alcance.md` | La pregunta «¿Cómo conoció Coddvisor?», el código de canal, el botón para recomendar y la medición del primer día entran en la ola 1. El catálogo (C21) y la invitación al contador, justo después (11.4, punto 11; 15.9) | «Motor de llegada» |

**Por qué cada cambio va en su propia solicitud.** Si todo va junto, un
problema en uno detiene a los demás. Y quien revisa no puede aprobar el precio
y rechazar el trato de tú en la misma firma. Es como no mezclar en una sola
boleta la venta de una prenda y la devolución de otra.

**Qué cambio protege algo delicado.** C4, C7, C8, C9, C15 y C23 tocan datos
personales, el aislamiento entre negocios o lo que ve un tercero. Se cambian
con más cuidado: la prueba muestra que la protección sigue
[APROBADO: `06-antes-de-unir.md`, «Una regla que protege la plata, los datos o
a los clientes»].

---

---

Anterior: [20. Cómo usar esta brújula al construir](20-como-usar-brujula-construir.md) | [Índice](LEEME.md) | Siguiente: [22. Glosario](22-glosario.md)
