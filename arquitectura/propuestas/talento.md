# Propuesta: Coddvisor Talento, la bolsa de trabajo gratis

Estado: **propuesta para aprobar**. Trae un prototipo navegable en
[`prototipos/talento/`](../../prototipos/talento/LEEME.md). No es código del
sistema, migración ni contratación. No entra en el primer alcance
([07-primer-alcance.md](../bases/07-primer-alcance.md)): para construirla hay
que aprobar esta página y escribir la página del módulo
([05-modulos.md](../bases/05-modulos.md), «Cuándo nace un módulo nuevo»).

## La idea en una frase

Una bolsa de trabajo para la micro y pequeña empresa donde **lo esencial es
gratis**: tres avisos al mes, y ver y hablarles a todos sus postulantes sin
pagar nunca. Al postulante no se le cobra nada. Es más clara que lo que hay
hoy: el sueldo siempre a la vista, cada postulación con su estado y nadie se
queda esperando una respuesta que no llega.

## Lo que se decidió el 28 de noviembre de 2026

| Decisión | Qué quiere decir |
|---|---|
| **Página aparte, mismas cuentas** | Un sitio propio, en el subdominio `talento.coddvisor.com` (decidido el 28-nov-2026, «La dirección», abajo), con las cuentas de Coddvisor. El menú del sitio suma la entrada «Talento» |
| **Primero, un prototipo navegable** | Páginas con datos de ejemplo en el navegador, fuera del sistema, para probar con personas antes de construir |
| **Solo publica un negocio verificado, por uno de dos caminos** | Cambió el 28-nov-2026: antes el RUC era opcional. Con RUC, se coteja con SUNAT y publica al momento. Sin RUC, una persona del equipo revisa los datos del dueño y la dirección del local antes de que publique. Ver «Verificación del negocio», abajo |
| **El aviso muestra el distrito y una zona; la dirección, quien va a entrevista** | La dirección del local es obligatoria si el trabajo es presencial o híbrido. Cambió el 30-nov-2026: antes la veía quien postulaba |
| **Un aviso, varias opciones** | El mismo puesto se ofrece de varias formas (tiempo completo, medio tiempo, por horas, prácticas), cada una con su tipo de persona, horario, pago y vacantes. Quien postula elige una |
| **Tres publicaciones gratis al mes; los planes, después** | Publicar o renovar un aviso usa una publicación. Vuelven el día 1. Ver y hablar con los postulantes no cuenta ni se cobra. Los planes de pago se definen después, y son datos («Los planes», abajo) |
| **La empresa se califica en público; la persona, en privado** | Quien postuló o trabajó opina de la empresa con preguntas cerradas, y el sistema suma cifras propias. La empresa anota hechos de la persona que no se publican |
| **Tarjetas en el celular, columnas en la computadora** | Tres gestos: ✕ No esta vez, ♥ Me interesa y ✓ Contratar. En el celular también se desliza |
| **Chat interno, sin WhatsApp** | El chat se abre cuando la empresa marca ♥. La conversación queda dentro de Talento. Cambió el 30-nov-2026: antes, WhatsApp si la persona lo autorizaba |
| **Se mira sin cuenta y se postula con un perfil rápido** | Se entra al postular, con Google o con su correo (un enlace que vale 5 minutos). El CV es un añadido opcional |
| **Sueldo obligatorio** | Ningún aviso se publica sin un monto o un rango, y si es al mes, por día o por hora |

## Lo que encontró la investigación

Se revisaron las bolsas de trabajo del Perú y de otros países, sus precios, sus
flujos y las quejas de sus usuarios. Como manda el proyecto, aquí no se nombran
ni se comparan: se cuentan los patrones. Las fuentes con nombre quedaron en
notas privadas, fuera del repositorio. Las páginas de las bolsas no se pudieron
abrir desde la sesión de trabajo; lo que sigue viene de resúmenes de búsqueda y
hay que confirmarlo antes de citarlo en público.

**Cómo cobran.** Casi todas dejan publicar gratis, pero con trampa:

- Cobran por destacar el aviso, por ver los datos o el CV de los postulantes o
  por tener más de un aviso a la vez.
- Algunas cortan el aviso gratis a las pocas postulaciones.
- Otras dan unos pocos avisos gratis al mes y cobran el resto.

Para una microempresa, nadie es gratis de verdad. Dar unos avisos gratis al mes
ya existe. Lo que no existe es no cobrar nunca por ver y hablarles a los
postulantes. Eso es lo que distingue a Talento.

**De qué se queja la gente:**

1. Que nadie responde: es la queja número uno en las encuestas de postulantes.
2. Avisos «urgentes» que siguen publicados por meses.
3. Estafas que cobran «por la planilla», el uniforme o el examen médico.
4. Correos masivos y cuentas difíciles de borrar.

En el Perú, casi siete de cada diez víctimas de estafas laborales fueron
contactadas por publicaciones en internet, según un estudio de Promsex de 2025
([Gestión](https://gestion.pe/peru/como-identificar-ofertas-de-trabajo-falsas-en-redes-sociales-noticia/)).
SUNAFIL advirtió que las ofertas falsas pueden ocultar trabajo forzoso
([El Peruano](https://elperuano.pe/noticia/305493-falsas-ofertas-de-empleo-pueden-ocultar-trabajo-forzoso-sunafil-pide-reportar-casos-de-forma-segura)).

**Lo que funciona en otros países:**

- Mirar y filtrar avisos sin cuenta.
- El sueldo obligatorio para publicar gratis.
- Postular en un toque, con un perfil que se completa poco a poco.
- Que el postulante vea en qué va su postulación.
- Para oficios y turnos, llamar o escribir directo, y las alertas por WhatsApp.

**Lo que falta en el Perú:**

- No encontramos ninguna bolsa privada que avise por WhatsApp. La bolsa
  gratuita del Estado empezó a hacerlo en agosto de 2026
  ([El Peruano](https://elperuano.pe/noticia/298476-mtpe-activa-alertas-laborales-en-whatsapp-y-linkedin-para-acceso-agil-al-empleo-formal-informate-mas)).
- No encontramos ninguna que obligue a la empresa a responder.

*Cambió el 30-nov-2026:* Talento no avisa por WhatsApp. Avisa en la página y
por correo ([talento-avisos.md](talento-avisos.md)), así que ese punto ya no es
un diferenciador.

## Cómo funciona

### Quien busca trabajo

1. Mira y filtra avisos sin cuenta: qué, dónde, horario y «solo RUC activo y
   habido». Cada aviso muestra el sueldo de cada opción, el distrito, qué
   revisó Coddvisor del negocio y cuánto responde.
2. Al postular entra con Google o con su correo: le llega un enlace que vale 5
   minutos y sirve una sola vez.
3. Llena un perfil rápido, una sola vez:
   - nombre y distrito;
   - oficios, estudios, experiencia y disponibilidad, que se eligen con
     botones;
   - su celular (sirve para entrar; la empresa no lo ve);
   - su CV, si lo tiene.
4. Si el aviso tiene varias opciones, elige a cuál postula. Las de prácticas
   solo se abren a quien estudia o egresó. Responde las preguntas de sí o no
   y, si quiere, deja un mensaje.
5. Ve la zona aproximada del local en el mapa. La dirección exacta y el punto, desde que la empresa lo invita a una entrevista
   ([talento-negocio.md](talento-negocio.md)).
6. Ve su postulación avanzar: Enviada, Vista, Le interesa, Entrevista y
   Resultado. Una sola postulación por aviso: no hace falta volver a postular
   para que lo vean.
7. Cuando la empresa marca ♥, conversan en el chat.
8. Si la empresa no responde en el plazo, el sistema cierra la postulación con
   un mensaje amable y le muestra avisos parecidos.
9. Al terminar, opina de la empresa con preguntas cerradas.

### Quien busca personal

1. Entra con su cuenta de Coddvisor. Si su negocio ya usa Coddvisor ERP, el
   sistema de gestión, sus datos ya están.
2. Cuenta de su negocio, la dirección de su local, y lo verifica por uno de
   los dos caminos («Verificación del negocio», abajo). Sin verificar puede
   preparar un aviso, pero no publicarlo.
3. Publica en tres pasos:
   - **El puesto.** Una plantilla por oficio llena el título, las tareas, lo
     que busca y las preguntas, y todo se puede cambiar. Puede marcar
     «Acepto personas sin experiencia».
   - **Dónde, horario y pago.** Presencial, híbrido o remoto; la dirección
     sale del local y es obligatoria si no es remoto. Después, una o más
     opciones (hasta 4): cada una con su tipo de persona («Tipos de
     trabajador», abajo), su horario, su pago fijo o un rango aproximado, al
     mes, por día o por hora, y sus vacantes. El pago es obligatorio y no
     puede bajar del mínimo de ley («El mínimo de ley en cada opción», abajo).
     En las prácticas se llama subvención y tiene sus propias reglas.
   - **Las preguntas y la revisión.** El sistema revisa frases que pueden ser
     discriminación o pedidos de plata. Antes de publicar, la empresa ve cómo
     queda el aviso.
4. Revisa a los postulantes con tres gestos. Cada gesto le manda a la persona
   su mensaje: «le interesa su perfil», «esta vez seguimos con otras
   personas» o «le eligió». Todo se puede deshacer.
5. Invita a la entrevista con día, hora y lugar.
6. Al cubrir las vacantes, cierra el aviso con un toque, y los demás reciben
   un mensaje amable.
7. El aviso vence solo y se renueva con un toque, que usa una publicación del
   mes. No se republica para aparecer arriba.

## Las reglas que corren solas

Son datos, no código (`prototipos/talento/datos.js`). Las cifras son de
ejemplo y se deciden aquí.

| Regla | En el prototipo |
|---|---|
| Publicaciones gratis al mes (publicar o renovar usa una; cerrar no la devuelve) | 3, vuelven el día 1 |
| El aviso vence solo | 30 días |
| Sin respuesta, la postulación se cierra con un mensaje amable | 10 días |
| Sin verificar, el negocio no publica | Con RUC, al momento; sin RUC, revisa una persona en 1 día |
| Avisos activos a la vez del negocio revisado sin RUC | 2 |
| Opciones por aviso | Hasta 4 |
| El pago de cada opción no baja del mínimo de ley | S/ 1,230 al mes desde el 1-oct-2026 (DS 015-2026-TR), S/ 41 por día y S/ 5.13 por hora; parámetro legal con vigencia, sube a S/ 1,300 en 2027 |
| Las prácticas preprofesionales solo para quien estudia; las profesionales, para egresados | Según los estudios del perfil |
| Opiniones mínimas para mostrar un resumen | 3 |
| Postulaciones mínimas para mostrar la cifra de respuesta | 5 |

## Tipos de trabajador: qué se busca y por dónde empezar

El negocio elige qué tipo de persona busca, y quien busca trabajo filtra por
lo mismo. Son cinco, y son datos (`tiposDePuesto` en
`prototipos/talento/datos.js`):

| Tipo | Para quién | Qué cambia |
|---|---|---|
| **Oficios y atención** | Ventas, cocina, reparto, almacén, limpieza. No pide estudios | Nada: contrato de trabajo y sueldo mínimo |
| **Técnicos** | Estudios en un instituto o un CETPRO | Nada |
| **Profesionales** | Bachiller o título universitario | Nada; suelen pedir CV |
| **Prácticas preprofesionales** | Quien todavía estudia | Es una modalidad formativa (Ley 28518), no un contrato de trabajo: convenio, subvención, seguro, horas máximas y registro en T-Registro |
| **Prácticas profesionales** | Egresados | Igual que las preprofesionales, con otra jornada máxima |

Además, cualquier aviso puede marcar **«Acepta personas sin experiencia»**,
para el primer empleo. Es un filtro en la portada.

**Qué se busca más.** La Encuesta de Demanda Ocupacional del MTPE proyecta
425,625 contrataciones nuevas en el sector privado para 2026
([El Peruano](https://elperuano.pe/noticia/286279-mtpe-peru-generaria-mas-de-425-mil-nuevas-oportunidades-laborales-en-este-2026)).
Las ocupaciones que más se repiten en sus informes son vendedores, personal
de limpieza, de seguridad y asistentes de oficina
([MTPE, 2023](https://www.gob.pe/institucion/mtpe/informes-publicaciones/4479189-demanda-de-ocupaciones-en-peru-2023)).
Entre las carreras técnicas piden gestión y administración, marketing y
contabilidad. No se encontró una cifra de qué estudios contrata la
microempresa; eso se mide con el uso.

**Por dónde empezar: oficios y técnicos.**

1. Es lo que más contrata una microempresa. Su dueña busca quien atienda, cocine,
   reparta o lleve las cuentas, más que un gerente.
2. No pide ningún trámite fuera del contrato de trabajo. El sistema solo
   cuida el sueldo mínimo.
3. Calza con lo que ya tiene el prototipo: perfil rápido, sin CV, desde el
   celular.
4. Es donde las bolsas grandes atienden peor. Los profesionales ya tienen
   dónde buscar, con CV y procesos largos.

**Después, las prácticas.** Interesan a los dos lados: el estudiante gana
experiencia, que la Ley 31396 reconoce para postular al Estado, y el negocio
recibe ayuda que aprende. Pero el negocio carga obligaciones. El prototipo
las muestra antes de publicar:

- convenio con la persona y su centro de estudios;
- seguro contra accidentes o enfermedades;
- registro en T-Registro de SUNAT
  ([SUNAT](https://www.sunat.gob.pe/ayuda/tributos/tregistro-E-P/T-RegistroFormacion-H04.html));
- una subvención no menor al sueldo mínimo en la jornada máxima.

Si el practicante hace un trabajo normal sin formación, la Corte Suprema lo
trata como trabajador
([El Peruano](https://elperuano.pe/noticia/299260-practicante-o-trabajador-corte-suprema-fija-reglas-para-evitar-la-desnaturalizacion)).
Para abrirlas bien hace falta un convenio modelo y que el abogado confirme
tres cosas:

- **La jornada máxima.** SUNAFIL dice seis horas al día o 30 a la semana para
  las preprofesionales
  ([El Peruano](https://elperuano.pe/noticia/302469-haces-practicas-pre-o-profesionales-sunafil-explica-que-derechos-deben-respetar-las-empresas)),
  y otras fuentes dicen 36.
- **El tope de practicantes por número de trabajadores.** Pesa mucho en una
  microempresa de tres personas.
- **Si una persona de 16 o 17 años puede hacer prácticas.**

**Los profesionales, al final.** Funcionan con lo mismo, pero no son donde
Talento se distingue.

**En el prototipo están los cinco**, para probarlos con dueños:

- En la portada, atajos: Todos, Oficios y atención, Técnicos, Profesionales y
  Prácticas.
- El perfil pregunta los estudios. Quien no estudia no puede postular a
  prácticas para estudiantes, y el sistema le dice por qué.
- Publicar empieza por el tipo de persona. Si son prácticas, muestra las
  obligaciones y cambia «sueldo» por «subvención».

## Los planes

*Qué incluye cada plan, los medios de pago y qué hace falta para cobrar de verdad:
[talento-planes-y-pagos.md](talento-planes-y-pagos.md).*

### Lo que una microempresa necesita

Una microempresa contrata poco y a ratos: una persona para la campaña, otra
cuando alguien se va. Una suscripción mensual no le calza: pagaría meses en
que no busca a nadie. Por eso el plan gratis alcanza para la mayoría, y hay
dos caminos para quien necesita más:

- **Pagar solo cuando contrata.** Una publicación suelta.
- **Un plan mensual** para quien busca gente todos los meses: restaurantes,
  pollerías, tiendas con rotación, reparto.

### La propuesta

Son datos (`planes` en `prototipos/talento/datos.js`). Los precios, con IGV
incluido, son **hipótesis para probar con dueños**, no decisiones. Se ajustó
el 28-nov-2026: Contrata seguido baja a 12 publicaciones y Varias sedes a 30.

| | Gratis | Publicación suelta | Contrata seguido | Varias sedes |
|---|---|---|---|---|
| Precio | S/ 0 | S/ 19 cada una | S/ 49 por 30 días | S/ 99 por 30 días |
| Publicaciones | 3 al mes | Una más, sin cambiar de plan | 12 | 30 |
| Precio por publicación | | S/ 19 | S/ 4.08 | S/ 3.30 |
| Le conviene si publica al mes | 1 a 5 | Cuando se le acaban | 6 a 14 | 15 o más |
| Personas del negocio que revisan postulantes | 1 | | 3 | 10, cada una con su sede |

Y una quinta vía, la que conviene a Coddvisor: **quien usa Coddvisor ERP suma
10 publicaciones al mes sin pagar aparte**, y la persona que
contrata entra a su equipo con un toque. Así Talento lleva al sistema y el
sistema le da más valor a Talento.

### Por qué estas cifras: un cobro proporcional

Las cuatro reglas que se usaron:

1. **El precio por publicación baja con el volumen.** S/ 19 la suelta, S/ 4.08
   en Contrata seguido y S/ 3.30 en Varias sedes, 19 % menos. Quien publica
   más paga menos por cada aviso, pero nunca menos de lo que cuesta atenderlo
   (punto 4).
2. **Cada escalón se salta en el mismo punto.** Un plan conviene cuando el
   negocio ya compraría unas tres publicaciones sueltas:
   - Gratis más 3 sueltas cuesta S/ 57, más que Contrata seguido.
   - Contrata seguido más 3 sueltas cuesta S/ 106, más que Varias sedes.
   - Por eso los cortes caen en 6 y en 15 avisos al mes.
   - La página de planes trae una calculadora: el negocio mueve cuántos
     avisos publica y ve cuál le conviene.
3. **Nunca conviene comprar dos planes chicos.** Dos Contrata seguido cuestan
   S/ 98 por 24 publicaciones; Varias sedes cuesta S/ 99 por 30, y además trae
   las sedes y más personas.
4. **Cada plan deja margen aunque se usen todas sus publicaciones.**
   - Los costos por aviso son, sobre todo, la comisión del pago. (Hasta el
     30-nov-2026 se contaban también los mensajes de WhatsApp, a unos S/ 0.10
     cada uno; ya no se usan para avisar, y el correo cuesta casi nada.) Cobrar con
     tarjeta cuesta de 3.4 % a 4.5 % más IGV, y con Yape, de 1.5 % a 3 %.
     Todas son cifras de fuentes secundarias.
   - Con un costo supuesto de S/ 2 por aviso, Contrata seguido gasta hasta
     S/ 24 de S/ 49 y Varias sedes hasta S/ 60 de S/ 99.
   - Los avisos van en la página y, si la persona lo pide, por correo, solo
     cuando hay algo que hacer o cambia una postulación. El costo no crece con
     cada postulante.

**Frente a lo que cobra el mercado.** Un aviso de pago en las bolsas grandes
del país cuesta varias veces más; las cifras con nombre están en las notas
privadas. Con S/ 19, una publicación suelta cuesta menos que medio día de
sueldo mínimo. Si Coddvisor ERP llega a costar alrededor de S/ 70 al mes, como
la emisión electrónica de referencia del informe de arquitectura, Talento no
debería costar más que el sistema entero.

### Cómo se cobra

- **Un plan pagado dura 30 días desde el día en que se paga**, no el mes
  calendario. Así nadie pierde días por pagar a fin de mes. El plan gratis
  sí va por mes calendario: sus publicaciones vuelven el día 1.
- **Subir de plan cobra la diferencia proporcional a los días que faltan.** Si
  quedan 20 de 30 días, pasar de S/ 49 a S/ 99 cuesta S/ 50 × 20 ÷ 30 = S/ 33,
  redondeado al sol. El plan sigue venciendo el mismo día y las publicaciones
  usadas siguen contando.
- **Bajar de plan o volver al gratis empieza cuando termina el plan actual.**
  No se devuelve nada, porque nada se cobró por adelantado de más.
- **Nada se cobra solo.** Yape no permite cobros automáticos, y un cargo
  sorpresa rompe la confianza. Tres días antes de vencer, el panel avisa y
  ofrece renovar. Si el negocio no renueva, vuelve al gratis y sus avisos
  siguen activos.
- **Cada pago queda anotado y no se borra:** qué plan, desde cuándo, hasta
  cuándo y cuánto. Cada pago lleva su comprobante.

**Pago anual, para después.** Pagar 10 meses y recibir 12 (S/ 490 y S/ 990)
sirve a quien ya probó un plan. Se suma como un dato cuando haya clientes que
lo pidan.

**Cómo se prueban.**
- En las pruebas con dueños se pregunta en voz alta: «¿pagaría S/ 19 por
  publicar uno más?» y «¿pagaría S/ 49 por 12 al mes?».
- Después se mide en el sistema:
  - cuántos negocios agotan las publicaciones gratis;
  - cuántos pagan sueltas y cuántos pasan a un plan;
  - cuántas publicaciones de cada plan se usan de verdad.
- Con eso se ajustan los precios, que son datos.

### Lo que no se cobra en ningún plan

Es la promesa, y el sitio la puede repetir:

- Postular, para la persona que busca trabajo.
- Ver, filtrar y hablar con todos los postulantes de un aviso.
- Las cifras de respuesta y las opiniones. Nadie paga por mejorar su nota.
- El orden de la lista. Nadie paga por salir arriba. Cobrar por «destacar» un
  aviso rompería el orden justo (primero el RUC activo y habido, después el más
  nuevo). También chocaría con lo que decidió la comunidad: nadie paga por
  aparecer (decisión N3, [comunidad.md](comunidad.md)).

Cobrarle a la empresa no choca con la prohibición de cobrarle al buscador de
empleo (DS 020-2012-TR). Igual, el abogado lo confirma junto con la pregunta
de si Talento cuenta como agencia de empleo. Los precios se muestran con IGV
incluido, y cada pago lleva su comprobante.

## Las calificaciones: hechos, no culpables

Siguen el mismo principio que la comunidad
([comunidad-riesgos-legales.md](comunidad-riesgos-legales.md)): hechos, no
culpables, y nada de texto libre en la primera versión.

- **Solo opina quien tuvo una relación real** por Coddvisor: la empresa le
  marcó ♥, lo entrevistó o lo contrató. Una opinión por postulación.
- **Preguntas cerradas:**
  - ¿El trabajo era como decía el aviso?
  - ¿El sueldo era el del aviso?
  - ¿Recibió un trato respetuoso?
  - ¿Le pagaron en la fecha acordada? (solo quien fue contratado)
- **Cifras que calcula el sistema**, sin opinión de nadie: qué parte de las
  postulaciones recibió respuesta y en cuántos días.
- **Se muestra en conjunto** («6 de 6 dicen que…») y solo desde un mínimo,
  para que nadie reconozca a quien opinó.
- **La persona no se califica en público.** La empresa anota solo hechos,
  como «vino a la entrevista», que ven ella y nadie más. Nunca hay listas de
  «no contratar».
- **Nadie paga por mejorar su nota.** La empresa no ve quién opinó.

## Verificación del negocio

Decidido el 28-nov-2026. El aviso falso es la estafa más común en las bolsas
de trabajo: alguien inventa un puesto para cobrar un «uniforme» o un «curso»,
o para citar a la persona a un lugar que no es un negocio. La regla es que
**solo publica un negocio que comprobamos**, sin dejar fuera a la mype que
todavía no tiene RUC. Se piden datos que el dueño de verdad tiene a la mano y
que un estafador no consigue fácil.

### Los dos caminos

| | Con RUC | Sin RUC |
|---|---|---|
| Qué pide | RUC, nombres de quien publica, su cargo, correo, celular de contacto | Nombres del dueño, dirección del local, correo, celular de contacto (obligatorio) |
| Cómo se comprueba | El RUC debe estar **activo y habido** en el padrón reducido de SUNAT. RUC 10: el nombre escrito tiene que coincidir con el titular, que sale del padrón. RUC 20: se comprueba que esté activo y habido, y **no** que quien publica sea su representante: no hay una fuente gratuita para eso | Una persona del equipo revisa los datos y la dirección, y llama o escribe al celular si falta algo |
| Cuándo publica | Al momento | Cuando el equipo aprueba, normalmente en 1 día |
| Insignia | «RUC activo y habido» | «Negocio revisado por Coddvisor» |
| Tope de avisos activos | El de su plan | 2 a la vez, hasta que registre su RUC |

Los dos confirman su **correo**, no su celular. Quien entró con Google o con un enlace a su correo ya lo confirmó. Si escribe otro correo, le llega un código de 6 dígitos que vale 5 minutos y sirve una sola vez. Tras 5 intentos fallidos se anula, y no se puede pedir otro antes de 60 segundos. El celular se pide solo como contacto: no se verifica, y el equipo lo usa si necesita aclarar algo. (Cambio del 30-nov-2026: el SMS cuesta por mensaje y el correo no.) Un RUC de baja, suspendido o no
habido no publica: SUNAT no ubica ese negocio, y la persona no debería ir a
una entrevista ahí. Si el negocio sin RUC saca su RUC, lo registra y la
verificación anterior queda en su historial: nada se borra.

### De dónde sale cada dato

| Dato | Fuente | Costo | Quién lo ve |
|---|---|---|---|
| Estado y condición del RUC, razón social, domicilio fiscal | Padrón reducido de SUNAT, que se descarga entero cada día | Gratis | El RUC 20 se muestra; es público |
| Nombre del titular de un RUC 10 | Razón social del padrón reducido | Gratis | Nadie |
| Nombres de quien publica | Los escribe la persona | — | Nadie fuera del equipo |
| Correo | Cuenta de Google, enlace al correo o código de 6 dígitos por correo, de 5 minutos | Gratis | Nadie |
| Celular de contacto | Lo escribe la persona; no se verifica | — | El postulante solo si la empresa lo escribe |
| Dirección del local | La escribe el negocio | — | Quien postula a ese aviso |

Reglas de cuidado de los datos (Ley 29733 y DS 016-2024-JUS):

- **No se pide el DNI** (decidido el 30-nov-2026). Sin una fuente legal para
  cotejarlo, un número escrito a mano no verifica nada y suma obligaciones de
  datos personales. Cotejarlo con RENIEC exige un convenio de pago. Si algún día
  se contrata, se vuelve a pedir con su consentimiento. Nunca una foto.
- El RUC 10 **no se muestra**: lleva el DNI del dueño dentro.
- **Nunca se pide la Clave SOL.** No hay forma segura de entrar con ella desde
  otro sitio, y pedirla enseña a la gente a darla.
- No se usan servicios de terceros que devuelven datos de un DNI: su fuente
  no es clara y la autoridad de datos personales ya examinó casos parecidos.
- El banco de datos de verificación se inscribe junto con el de postulantes.

### Lo que ve quien postula

Cada aviso dice qué se revisó, punto por punto, no solo «verificado»: «RUC
activo y habido en SUNAT», «El nombre de quien publica coincide con el titular del RUC»,
«Correo confirmado», o, sin RUC, «Una persona de Coddvisor revisó los datos del
dueño y la dirección del local», con la fecha de la revisión.

### Para después

- La verificación de identidad con foto del DNI y la cara, o el cotejo del DNI
  con RENIEC, con un proveedor,
  si los avisos falsos de negocios sin RUC crecen. Se contrata solo si el
  fundador lo pide.
- Revisar de nuevo el RUC cada día contra el padrón: si pasa a baja o no
  habido, sus avisos se pausan.

## El lugar y las opciones del aviso

- **Dónde.** Presencial, híbrido o remoto. El aviso muestra siempre el
  distrito y una zona aproximada del mapa; la dirección exacta, la referencia
  y el punto las ve quien la empresa invita a una entrevista (cambió el
  30-nov-2026, ver [talento-negocio.md](talento-negocio.md)). Así nadie arma
  una lista de locales con sus horarios, y la persona sabe a dónde va antes
  de ir. La dirección
  es obligatoria si es presencial o híbrido.
- **Las opciones.** Un aviso puede ofrecer el mismo puesto de hasta 4 formas.
  Cada opción tiene su tipo de persona, su horario, su pago (fijo o un rango
  aproximado; al mes, por día o por hora) y sus vacantes. Quien postula elige
  una, y el tablero cuenta cuántas personas postularon a cada opción. Es
  mejor que publicar el mismo puesto tres veces: no gasta tres publicaciones
  y no llena la lista de copias.

### El mínimo de ley en cada opción

Sale del sueldo mínimo, que es un parámetro legal con vigencia:

| Pago | Mínimo | Qué hace el sistema |
|---|---|---|
| Al mes, tiempo completo o por turnos | S/ 1,230 | Bloquea si es menos |
| Por día, jornada completa | S/ 41 (S/ 1,230 ÷ 30) | Bloquea si es menos |
| Por hora, cualquier horario | S/ 5.13 (S/ 41 ÷ 8) | Bloquea si es menos |
| Al mes, medio tiempo | S/ 615, proporcional | Bloquea si es menos, y **avisa** si es menos de S/ 1,230: con 4 horas o más al día, SUNAFIL ha pedido el mínimo completo |
| De noche (10 p. m. a 6 a. m.) | 35 % más: S/ 1,660.50 al mes | El negocio lo marca en el aviso y el mínimo sube |
| Prácticas en su jornada máxima | S/ 1,230 de subvención | Bloquea si es menos; con menos horas, proporcional |

Lo confirma un abogado antes de salir, junto con las demás preguntas de
abajo.

## Confianza y estafas

- La verificación del negocio, la insignia que dice qué se revisó y una
  advertencia en los avisos de negocios sin RUC: «Nunca pague para postular
  ni para empezar».
- La conversación queda dentro de Coddvisor; WhatsApp, solo si la persona lo
  autoriza.
- Si un chat o un aviso menciona pagos (Yape, depósito, uniforme, examen,
  curso), las dos partes ven una alerta.
- Un botón «¿Hay un problema con este aviso?», con motivos en palabras de la
  persona.
- Frases que pueden ser discriminación («buena presencia», edad, sexo, estado
  civil): el aviso no se publica hasta que la empresa las cambia o confirma
  que no son un requisito.

## Dónde vive en Coddvisor

### La dirección: `talento.coddvisor.com`

**El nombre: «Coddvisor Talento».** Decidido el 28-nov-2026, después de
comparar varias opciones:
- **«Empleos»** se descartó: no gustó, y se confunde con «Empleos Perú», la
  bolsa del Estado.
- **«Oportunidades»** se descartó: la comunidad ya tiene un espacio con ese
  nombre.
- **«Talento»** sirve a los dos lados (el negocio busca talento, la persona
  muestra el suyo), crece hacia técnicos, profesionales y prácticas, y
  funciona en otro país. Para que no suene a empresa grande, va con el
  eslogan «Trabajo cerca de usted, con el sueldo a la vista».
- **En singular, no «Talentos».** El singular nombra la capacidad, que es de
  los dos lados; el plural nombraría solo a las personas y dejaría fuera al
  negocio. Cada lado lo lee en su frase:
  - el negocio: «Encuentre talento cerca de su negocio»;
  - la persona: «Muestre su talento y consiga trabajo cerca de casa».
- **`talentos.coddvisor.com` se puede conectar también** al mismo Worker,
  para quien lo escriba en plural. Es gratis.

El módulo del sistema sigue llamándose `empleo`, que es el término del
negocio; «Talento» es la marca que ven las personas.

Decidido el 28-nov-2026: Talento vive en su propio subdominio,
`talento.coddvisor.com`. Es gratis, porque es parte del dominio que ya se tiene.
No se compra otro dominio.

| Sitio | Qué tiene |
|---|---|
| `www.coddvisor.com` | El sitio, el blog, las herramientas y la comunidad |
| `app.coddvisor.com` | Coddvisor ERP, el sistema de gestión |
| `talento.coddvisor.com` | La bolsa de trabajo: avisos, postulantes y negocios |

**Por qué un subdominio.**
- **Sigue siendo Coddvisor.** Lleva la marca, las mismas cuentas y el mismo
  diseño, y desde el ERP se llega con un toque.
- **Aísla lo que publican otros.** Los avisos y los perfiles son contenido de
  terceros, y un aviso falso o reportado queda en un sitio aparte, no en el
  del producto principal.
- **Crece sin mudarse.** Tiene su propio programa en Cloudflare y su propio
  ritmo de cambios.

**Lo que se acepta a cambio.** Para Google, un subdominio crece casi como un
sitio aparte: no hereda del todo lo que ya ganó `www.coddvisor.com`. Se
compensa con enlaces entre los dos sitios: el menú y el pie de `www` llevan a
Talento, y Talento lleva al sitio y al ERP. El subdominio se da de alta como
propiedad propia en Search Console, con su mapa de avisos.

**Qué implica construirlo.**

1. **En Cloudflare**, el programa que sirva Talento lleva el dominio
   personalizado `talento.coddvisor.com`, y Cloudflare crea el registro del
   DNS y el certificado solos. El prototipo se publica ahí como un Worker con
   archivos fijos, `coddvisor-talento`
   (`prototipos/talento/LEEME.md`, «Publicarlo»).
2. **Las páginas públicas se arman en el borde de Cloudflare.** Los avisos
   cambian todo el día y Google tiene que leerlos con sus datos de oferta de
   empleo. Por eso no pueden ser páginas fijas, como el resto del sitio. Las
   privadas (mi perfil, mis postulaciones, el tablero) pueden ser archivos
   fijos que piden datos, como el panel del ERP. El plan gratuito de Workers
   tiene un tope diario de pedidos; pasarlo es un gasto que decide el
   fundador.
3. **La sesión.** Es la misma cuenta, pero cada sitio guarda su propia sesión:
   la cookie del ERP no sirve en Talento, ni al revés. Así, un descuido en un
   sitio no abre el otro. Quien entra con Google ve la misma cuenta en los
   dos. Esta decisión se confirma en la página del módulo, con la de
   identidad.
4. **El menú del sitio** suma `{ texto: 'Talento', href:
   'https://talento.coddvisor.com/' }` en `web/src/datos/navegacion.ts` el día
   en que Talento exista, porque ese archivo manda que solo entre lo que ya
   existe. El ERP, para quien ya es cliente, suma un acceso a «Contratar».
5. **Las direcciones dentro del subdominio**, pensadas para Google y para
   crecer:
   - `/`: la portada.
   - `/lima/los-olivos/cocina/`: páginas por lugar y oficio.
   - `/aviso/ayudante-de-panaderia-los-olivos-a1`: cada aviso.
   - `/negocio/panaderia-trigo-dorado`: la ficha de cada negocio.
   - `/mi-perfil`, `/mis-postulaciones` y `/panel`: privadas, que Google no
     lee.

**Se rompe si:**
- **Talento se vuelve una marca propia, con otro público.** Se pasa a un
  dominio propio con redirecciones permanentes.
- **El abogado pide que la bolsa opere con otra razón social.** Puede pedir
  otro dominio a su nombre.
- **Llega un segundo país.** Se decide entre `talento.coddvisor.com/co/` y un
  dominio de ese país.

### Los nombres y la pantalla

**Dos productos, dos nombres.** Talento es la bolsa de trabajo. **Coddvisor
ERP** es el sistema de gestión: vender, cobrar y llevar la caja. Las pantallas
de Talento lo nombran así para no confundirlos, y la primera vez lo explican
en palabras del dueño: «el sistema con el que vende, cobra y lleva su caja».
«ERP» es una sigla técnica, y la regla EX-01 pide no usar jerga: por eso el
nombre siempre va con su explicación. El nombre es un dato
(`productos.erp` en `prototipos/talento/datos.js`). Si se decide otro, se
cambia en un solo lugar.

**Toda la pantalla.** En la computadora, Talento usa todo el ancho:
- avisos en tantas columnas como quepan;
- el detalle, el panel, la postulación y la conversación en dos columnas, con
  lo principal a la izquierda y el resumen, el chat o la vista previa a la
  derecha;
- al publicar, el aviso se arma a la derecha mientras se escribe.

En el celular, lo mismo va en una columna, en el orden más útil.

### El módulo

- **Un módulo nuevo, `empleo`**, que usa `nucleo` e `identidad` (la cuenta).
  Publicar como negocio abre un negocio en Coddvisor
  (`identidad.abrir_negocio`). Esa es la puerta de entrada al sistema de
  gestión.
- **Borrador de clases de tabla**, para la página del módulo:

| Tabla | Clase propuesta | Por qué |
|---|---|---|
| `aviso` | `negocio` | Es del negocio que publica |
| `aviso_opcion` | `negocio` | Cada forma del puesto: tipo de persona, horario, pago y vacantes |
| `verificacion_negocio` | `custodia` | Solo la mueven las puertas de verificación y el equipo; no guarda el DNI y nunca se publica |
| `aviso_publicado` | `comun` | Lo que se ve sin entrar a ningún negocio; lo escribe la puerta que publica |
| `postulacion` | `custodia` | Es del negocio, pero su etapa solo la mueven las puertas: un error no puede contratar ni descartar a nadie |
| `postulacion_evento`, `mensaje` | `libro` | Solo se anexan |
| `opinion` | `comun` | Es pública y no es de ningún negocio |
| `perfil_postulante` | Por decidir | Es de la persona, no de un negocio; se comparte con cada negocio al postular |

## Lo que falta antes de construir

1. **Aprobar esta página** y decidir si Talento entra antes o después de la
   entrega 1 del primer alcance.
2. **Que la vea un abogado.** Son las preguntas que la investigación no pudo
   cerrar:
   - ¿Una bolsa gratuita que solo publica avisos es una «agencia privada de
     empleo», que debe inscribirse en el RENAPE (DS 020-2012-TR)? Por
     prudencia, el diseño no selecciona ni recomienda candidatos a la empresa.
   - La inscripción del banco de datos de postulantes y el consentimiento
     (Ley 29733 y su reglamento, DS 016-2024-JUS).
   - La lista de frases que discriminan (Ley 26772 y sus cambios).
   - El libro de reclamaciones de las plataformas digitales (Ley 32495). El
     sitio ya tiene el suyo (`web/src/pages/libro-de-reclamaciones.astro`):
     falta confirmar que alcanza a Talento.
     La propuesta de qué enlazar, qué decir y qué pedirle al abogado está en
     [talento-terminos-privacidad-y-libro.md](talento-terminos-privacidad-y-libro.md).
   - La edad mínima: en la primera versión, solo mayores de 18.
   - El medio tiempo: si con 4 horas o más al día corresponde el sueldo
     mínimo completo, y cómo se calcula el pago de los fines de semana.
   - Cuánto tiempo se guardan los datos de verificación del negocio y con qué
     texto de consentimiento.
   - Las prácticas: la jornada máxima de cada una, el tope de practicantes
     por número de trabajadores y un convenio modelo.
3. **Probar el prototipo** con cinco dueños y cinco personas que buscan
   trabajo. Pasa cuando una dueña publica sola en menos de 3 minutos y una
   persona postula sola desde el celular en menos de 2.
4. **Verificar el RUC de verdad** con el padrón reducido de SUNAT, que es
   gratis, y armar la cola de revisión del equipo para los negocios sin RUC.
   Nada se contrata sin que el fundador lo pida.
5. **Ordenar la relación con «Oportunidades»** de la comunidad
   ([comunidad.md](comunidad.md)), que hoy incluye ofertas de trabajo. La
   propuesta es que el trabajo viva en Talento, y que «Oportunidades» enlace
   ahí.
6. **Confirmar los plazos y topes** de la tabla de reglas.
7. **Aprobar los planes y sus precios** después de probarlos con dueños, y
   decidir cuántas publicaciones trae Coddvisor ERP.
8. **Elegir con qué tipos se abre.** La recomendación: oficios y técnicos
   primero, prácticas cuando el abogado confirme sus reglas, y profesionales
   después.
