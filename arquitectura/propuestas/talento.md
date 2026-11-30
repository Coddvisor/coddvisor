# Propuesta: Coddvisor Talento, la bolsa de trabajo gratis

Estado: **propuesta para aprobar**. Trae un prototipo navegable en
[`prototipos/talento/`](../../prototipos/talento/LEEME.md). No es código del
sistema, migración ni contratación. No entra en el primer alcance
([07-primer-alcance.md](../bases/07-primer-alcance.md)): para construirla hay
que aprobar esta página y la página del módulo `empleo`,
[talento-modulo-empleo.md](talento-modulo-empleo.md)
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
| **Solo publica un negocio verificado, por uno de dos caminos** | Cambió el 28-nov-2026: antes el RUC era opcional. Con RUC, se coteja con SUNAT y publica al momento. Sin RUC, una persona del equipo revisa el DNI del dueño y la dirección del local antes de que publique. Ver «Verificación del negocio», abajo |
| **El aviso muestra el distrito; la dirección, quien postula** | La dirección del local es obligatoria si el trabajo es presencial o híbrido |
| **Un aviso, varias opciones** | El mismo puesto se ofrece de varias formas (tiempo completo, medio tiempo, por horas, prácticas), cada una con su tipo de persona, horario, pago y vacantes. Quien postula elige una |
| **Tres publicaciones gratis al mes; los planes, después** | Publicar o renovar un aviso usa una publicación. Vuelven el día 1. Ver y hablar con los postulantes no cuenta ni se cobra. Los planes de pago se definen después, y son datos («Los planes», abajo) |
| **La empresa se califica en público; la persona, en privado** | Quien postuló o trabajó opina de la empresa con preguntas cerradas, y el sistema suma cifras propias. La empresa anota hechos de la persona que no se publican |
| **Tarjetas en el celular, columnas en la computadora** | Tres gestos: ✕ No esta vez, ♥ Me interesa y ✓ Contratar. En el celular también se desliza |
| **Chat interno y WhatsApp** | El chat se abre cuando la empresa marca ♥. WhatsApp, solo si la persona lo autoriza |
| **Se mira sin cuenta y se postula con un perfil rápido** | Se entra al postular, con Google. El CV es un añadido opcional. (Cambio del 30-nov-2026: decía «con Google o con el celular y un código». El código por celular queda para después, ver «Las cuentas», abajo) |
| **Sueldo obligatorio** | Ningún aviso se publica sin un monto o un rango, y si es al mes, por día o por hora |

## Lo que se decidió el 30 de noviembre de 2026

La fundadora pidió que Talento sea una plataforma aparte, con la forma de una
bolsa de trabajo, y no una pantalla más del panel. Se decidieron cuatro cosas,
explicadas en «La estructura de la plataforma», abajo.

| Decisión | Qué quiere decir |
|---|---|
| **Propia por fuera, con los cimientos de Coddvisor por dentro** | Como una segunda tienda de la misma dueña: otra puerta, otro letrero y otra vitrina, pero la misma caja fuerte, el mismo libro de clientes y la misma contadora. Talento tiene su dirección, su sesión, sus pantallas y su módulo. Comparte con el ERP y la comunidad las cuentas, los negocios, la base y el servicio. Así funciona hoy la comunidad |
| **El negocio que publica es un negocio de Coddvisor** | Al publicar su primer aviso se abre su negocio, con su empresa y su local, como al registrarse en el ERP. Quienes revisan postulantes son integrantes de ese negocio, con sus roles |
| **Su propia puerta de entrada** | Talento entra por su propio programa de Cloudflare, `coddvisor-talento`, con el mismo código que la puerta del panel. Un error en Talento no cierra el panel. La fundadora pidió ayuda para decidirlo: es la recomendación, y se confirma o se cambia al aprobar esta solicitud |
| **Se entra con Google; el celular, después** | Con Google, que ya existe y no cuesta. El alta con correo todavía no existe en Coddvisor y llega cuando la construya identidad. El código por celular se decide cuando se mida cuántas personas se traban al entrar |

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

## Cómo funciona

### Quien busca trabajo

1. Mira y filtra avisos sin cuenta: qué, dónde, horario y «solo RUC activo y
   habido». Cada aviso muestra el sueldo de cada opción, el distrito, qué
   revisó Coddvisor del negocio y cuánto responde.
2. Al postular entra con Google. (Cambio del 30-nov-2026: el celular y un
   código quedan para después.)
3. Llena un perfil rápido, una sola vez:
   - nombre y distrito;
   - oficios, estudios, experiencia y disponibilidad, que se eligen con
     botones;
   - su celular, y si autoriza WhatsApp;
   - su CV, si lo tiene.
4. Si el aviso tiene varias opciones, elige a cuál postula. Las de prácticas
   solo se abren a quien estudia o egresó. Responde las preguntas de sí o no
   y, si quiere, deja un mensaje.
5. Al postular ve la dirección exacta del local, con un enlace al mapa.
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
   - Los costos por aviso son, sobre todo, los mensajes de WhatsApp a los
     postulantes y la comisión del pago. Un mensaje cuesta unos S/ 0.10; desde
     el 1 de octubre de 2026 también se cobran las respuestas. Cobrar con
     tarjeta cuesta de 3.4 % a 4.5 % más IGV, y con Yape, de 1.5 % a 3 %.
     Todas son cifras de fuentes secundarias.
   - Con un costo supuesto de S/ 2 por aviso, Contrata seguido gasta hasta
     S/ 24 de S/ 49 y Varias sedes hasta S/ 60 de S/ 99.
   - Para que el costo no crezca con cada postulante, WhatsApp se usa solo
     para lo importante: le interesa, entrevista, resultado y un resumen de
     avisos nuevos. Lo demás va dentro de la página.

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
| Qué pide | RUC, DNI de quien publica, sus nombres, su cargo, celular | DNI del dueño, sus nombres, dirección del local, celular |
| Cómo se comprueba | El RUC debe estar **activo y habido** en el padrón reducido de SUNAT. RUC 10: el DNI tiene que ser el que va dentro del RUC. RUC 20: el DNI tiene que figurar entre los representantes legales; si no figura, pasa a una persona del equipo | Una persona del equipo revisa el DNI y la dirección, y llama o escribe al celular si falta algo |
| Cuándo publica | Al momento | Cuando el equipo aprueba, normalmente en 1 día |
| Insignia | «RUC activo y habido» | «Negocio revisado por Coddvisor» |
| Tope de avisos activos | El de su plan | 2 a la vez, hasta que registre su RUC |

Los dos confirman su celular con un código. Un RUC de baja, suspendido o no
habido no publica: SUNAT no ubica ese negocio, y la persona no debería ir a
una entrevista ahí. Si el negocio sin RUC saca su RUC, lo registra y la
verificación anterior queda en su historial: nada se borra.

### De dónde sale cada dato

| Dato | Fuente | Costo | Quién lo ve |
|---|---|---|---|
| Estado y condición del RUC, razón social, domicilio fiscal | Padrón reducido de SUNAT, que se descarga entero cada día | Gratis | El RUC 20 se muestra; es público |
| Representantes legales de un RUC 20 | Consulta RUC de SUNAT; al inicio, cotejo manual del equipo | Gratis | Nadie: solo se dice «figura como representante» |
| DNI de quien publica | Lo escribe la persona | — | Nadie fuera del equipo. El dueño ve solo sus últimos 3 dígitos |
| Nombre según el DNI | Al inicio, revisión del equipo. Cotejar con RENIEC pide un convenio pagado: queda para después | Convenio | Nadie |
| Celular | Código por SMS | El del SMS | El postulante solo si la empresa lo escribe |
| Dirección del local | La escribe el negocio | — | Quien postula a ese aviso |

Reglas de cuidado de los datos (Ley 29733 y DS 016-2024-JUS):

- Del DNI se guarda **solo el número**, para cotejar, nunca una foto. No se
  muestra a los postulantes ni se usa para otra cosa, y la persona lo acepta
  con un texto claro antes de enviarlo.
- El RUC 10 **no se muestra**: lleva el DNI del dueño dentro.
- **Nunca se pide la Clave SOL.** No hay forma segura de entrar con ella desde
  otro sitio, y pedirla enseña a la gente a darla.
- No se usan servicios de terceros que devuelven el nombre de un DNI: su
  fuente no es clara.
- El banco de datos de verificación se inscribe junto con el de postulantes.

### Lo que ve quien postula

Cada aviso dice qué se revisó, punto por punto, no solo «verificado»: «RUC
activo y habido en SUNAT», «Quien publica figura como representante legal»,
«Celular confirmado», o, sin RUC, «Una persona de Coddvisor revisó el DNI del
dueño y la dirección del local», con la fecha de la revisión.

### Para después

- La verificación de identidad con foto del DNI y la cara, con un proveedor,
  si los avisos falsos de negocios sin RUC crecen. Se contrata solo si el
  fundador lo pide.
- Revisar de nuevo el RUC cada día contra el padrón: si pasa a baja o no
  habido, sus avisos se pausan.

## El lugar y las opciones del aviso

- **Dónde.** Presencial, híbrido o remoto. El aviso muestra siempre el
  distrito; la dirección exacta y la referencia las ve solo quien postula,
  con un enlace al mapa. Así nadie arma una lista de locales con sus
  horarios, y la persona sabe a dónde va antes de la entrevista. La dirección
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
   (`prototipos/talento/LEEME.md`, «Publicarlo»). El producto usa esa misma
   puerta, con el código del repartidor (decidido el 30-nov-2026, «La
   estructura de la plataforma», punto 3).
2. **Las páginas públicas no son fijas.** Los avisos cambian todo el día y
   Google tiene que leerlos con sus datos de oferta de empleo. Por eso no
   pueden ser páginas fijas, como el resto del sitio. Las privadas (mi
   perfil, mis postulaciones, el tablero) pueden ser archivos fijos que piden
   datos, como el panel del ERP. (Cambio del 30-nov-2026: decía que las
   públicas se arman en el borde de Cloudflare. Las arma el servicio, junto a
   la base, como las de la comunidad, y la puerta las entrega; ver «La
   estructura de la plataforma», punto 3.)
3. **La sesión.** Es la misma cuenta, pero cada sitio guarda su propia sesión:
   la cookie del ERP no sirve en Talento, ni al revés. Así, un descuido en un
   sitio no abre el otro. Quien entra con Google ve la misma cuenta en los
   dos. Decidido el 30-nov-2026, «La estructura de la plataforma», punto 4.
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

- **Un módulo nuevo, `empleo`**, que usa `nucleo`, `identidad` (la cuenta y
  el negocio) y `configuracion` (cuántas publicaciones trae cada plan).
  Publicar como negocio abre un negocio en Coddvisor
  (`identidad.abrir_negocio`). Esa es la puerta de entrada al sistema de
  gestión.
- **Su página** es [talento-modulo-empleo.md](talento-modulo-empleo.md): qué
  resuelve, sus tablas, su puerta pública, los estados que la base hace
  imposibles y de quién depende.
- **Las clases de tabla** quedaron en «La estructura de la plataforma», punto
  2. El borrador del 28-nov-2026 ponía la postulación, sus eventos y la
  conversación dentro del negocio, la opinión suelta en `comun` y el perfil
  por decidir. Cambió el 30-nov-2026: lo de la persona vive en el banco de
  postulantes, fuera de los negocios, y lo público de las opiniones es su
  resumen.

## La estructura de la plataforma

Decidida el 30-nov-2026 con la fundadora, que pidió que Talento sea «como una
plataforma, así como son las bolsas de trabajo», y no una pantalla más del
panel. Una bolsa de trabajo tiene tres lados: quien busca trabajo, quien busca
personal y el equipo que cuida que los avisos sean de verdad. Esta sección dice
dónde vive cada pieza.

### 1. Dónde vive el código

Como una segunda tienda de la misma dueña: otra puerta, otro letrero y otra
vitrina, pero la misma caja fuerte, el mismo libro de clientes y la misma
contadora.

| Lo propio de Talento | Lo que comparte con Coddvisor |
|---|---|
| Su dirección, `talento.coddvisor.com` | La cuenta de cada persona (`control.cuenta`) y cómo se entra |
| Su sesión, en una cookie que solo existe ahí | El negocio: su empresa, sus locales, sus integrantes y sus roles (`nucleo`, `identidad`) |
| Sus pantallas de bolsa de trabajo: la portada con avisos, cada aviso, la ficha del negocio, mi perfil, mis postulaciones y el tablero del negocio | La base `coddvisor-sistema`, en São Paulo, con sus diecisiete reglas |
| Su módulo, `empleo`: su esquema en la base, sus tablas y sus puertas | El servicio, la función `servicio` de Supabase: Talento es un grupo más de rutas y páginas, como la comunidad |
| Su puerta de entrada en Cloudflare (punto 3) | La marca, las medidas, el catálogo de textos y el verificador |

En el repositorio, cada pieza lleva el nombre del negocio, `empleo`, y no el de
la marca, que ya cambió una vez:

- `sistema/modulos/empleo/`: lo que lee y firma de la base.
- `sistema/aplicaciones/servicio/empleo/`: sus rutas y sus páginas públicas,
  que arma el servicio para que Google las lea, como las de la comunidad.
- `sistema/aplicaciones/empleo/`: sus archivos fijos (estilos, logos y las
  pantallas privadas), que publica su propia puerta. Se declara en
  `capas.json` como carpeta del navegador, igual que `aplicaciones/oficina/`.
- `prototipos/talento/` sigue siendo el prototipo y no se mezcla con el
  producto.

DECIDÍ: Talento es un sitio propio sobre el sistema: un módulo `empleo` en
`sistema/`, sus rutas y páginas en el servicio, su sesión y su puerta.
DESCARTÉ: una plataforma aparte, con su base, sus cuentas y su servicio. Cada
persona tendría dos cuentas, y el puente con el ERP (las publicaciones que
trae y sumar a quien se contrata a su equipo) pasaría a ser una conexión entre
dos sistemas. Además, un proyecto más de Supabase suma unos 10 USD al mes de
cómputo al plan Pro que ya se paga ([precios de
Supabase](https://supabase.com/pricing), leída el 30-nov-2026). Descarté
también una pantalla dentro del panel, porque Talento le habla a gente que no
tiene negocio y Google tiene que leer sus avisos.
SE ROMPE SI el abogado responde que Talento es una agencia privada de empleo
que debe operar con otra razón social: entonces sus datos tendrían que salir de
la base de Coddvisor. Por eso todo lo de Talento vive en su propio esquema y
entra al resto solo por puertas. Separarlo seguiría siendo una mudanza, pero de
un esquema con fronteras claras, no de tablas mezcladas con las del ERP.

### 2. Los datos: tres dueños

Cada cosa tiene un dueño. Lo que otra persona necesita ver se le muestra por
una puerta, nunca abriéndole la tabla.

- **El negocio** es dueño de sus avisos y de lo que anota de cada
  postulación. Eso vive dentro de su negocio, aislado por fila, como sus
  ventas.
- **La persona** es dueña de su perfil, de sus postulaciones y de sus
  conversaciones. No es un negocio ni tiene uno: es una cuenta
  (`control.cuenta`), como en la comunidad. Lo suyo vive en el banco de
  postulantes de Coddvisor, fuera de los negocios, en tablas que la
  aplicación no puede leer: solo las puertas de `empleo`.
- **Todos** ven lo público: el aviso publicado, la ficha del negocio y el
  resumen de opiniones, en tablas de la clase `comun`.

**El negocio que publica es un negocio de Coddvisor.** Al publicar su primer
aviso, el negocio se abre con `identidad.abrir_negocio` y la prueba de que es
una persona, como cualquier negocio (comunidad-etapa-2.md, sección 2).

DECIDÍ: el negocio que publica es un negocio de Coddvisor.
DESCARTÉ: una ficha de empresa propia de Talento. Quienes revisan postulantes
(1, 3 o 10 personas según el plan, cada una con su sede) serían un segundo
sistema de equipo y roles, distinto del de `identidad`, y pasar al ERP
obligaría a mudar los datos.
SE ROMPE SI muchos negocios se abren solo para publicar una vez: quedan
negocios sin uso. Guardarlos no cuesta (unas pocas filas cada uno), pero hay que
contarlos aparte al medir cuántos negocios usan el ERP.

**Por qué la postulación no vive en el negocio.** Carlos postula a quince
negocios. Si cada postulación viviera dentro de su negocio, «Mis
postulaciones» tendría que entrar a quince negocios, y Carlos no es integrante
de ninguno: el portero no lo deja entrar, y está bien que no lo deje. Además,
la Ley 29733 le da derecho a pedir que lo olviden. Con su perfil copiado en
quince negocios, habría que corregirlo en quince lugares.

DECIDÍ: la postulación, su historia y su conversación viven en el banco de
postulantes, fuera de los negocios. El negocio las ve por una puerta que exige
tres cosas: su negocio abierto, un integrante con permiso y que la postulación
sea a un aviso suyo. Carlos las ve por otra puerta, firmada con su cuenta. El
perfil no se copia: el negocio ve el perfil vigente mientras la postulación
está abierta y durante un plazo después. Ese plazo es un dato y lo confirma el
abogado. Olvidar a una persona vacía sus datos en el banco, en un solo lugar,
como en la comunidad (`comunidad.olvidar_perfil`): el perfil, el CV, sus
respuestas y el texto de sus mensajes quedan vacíos, con `olvidado_en`. Lo que
el negocio anota no lleva datos de la persona: es un hecho elegido de una lista
cerrada, pegado a la postulación, así que olvidarla no toca el libro del
negocio (BD-10: un libro no se vacía).
DESCARTÉ: una copia del perfil en cada negocio al postular, porque deja copias
que no se pueden olvidar. Descarté también una forma nueva del portero para
que la persona entre a un negocio a leer su postulación, porque abriría los
negocios a cuentas que no son de ellos.
SE ROMPE SI la base se parte en varias celdas. Lo de cada negocio queda en su
celda, y el banco y lo público, junto al plano de control. Lo que hoy pasa en
una transacción y toca los dos lados (publicar, mover una postulación) pasa a
ser un paso que se repite sin duplicar, como la copia del índice de accesos de
identidad (02-base-de-datos.md, «Las puertas de identidad»). Con los números de
abajo, unos 10 GB en tres años, el banco cabe junto al plano de control.

| Tabla | Dueño | Clase | Por qué |
|---|---|---|---|
| `aviso` | Negocio | `negocio` | El aviso que el negocio prepara y edita |
| `aviso_opcion` | Negocio | `negocio` | Cada forma del puesto: tipo de persona, horario, pago y vacantes |
| `publicacion_usada` | Negocio | `libro` | Una fila por publicación o renovación. Las del mes se cuentan sumando: el día 1 no hay nada que reiniciar |
| `nota_del_negocio` | Negocio | `libro` | Los hechos que el negocio anota de una postulación, elegidos de una lista cerrada («vino a la entrevista»), sin texto libre ni datos de la persona. Solo los ve él |
| `verificacion_negocio` | Negocio, cuidado por Coddvisor | `control` | Por qué camino se verificó, qué se revisó, cuándo y quién. Guarda el número de DNI y nunca se publica. Vive en el banco y no dentro del negocio, porque el equipo la resuelve sin abrir ningún negocio: hoy el soporte entra a un negocio solo para leer |
| `perfil_postulante` | Persona | `control` | El perfil rápido y el CV. La aplicación no lo lee: una puerta se lo da a la persona y a los negocios a los que postuló |
| `postulacion` | Persona y negocio | `control` | Una por cuenta y aviso, con la opción elegida y su etapa. Solo las puertas la mueven |
| `postulacion_evento`, `mensaje` | Persona y negocio | `control` | La historia de la postulación y la conversación. Solo se anexan, salvo al olvidar, que vacía lo personal y deja `olvidado_en` |
| `opinion` | Persona | `control` | Cada opinión por separado, que nadie ve suelta, para que no se reconozca a quien opinó |
| `negocio_publicado` | Coddvisor | `control` | Qué negocio está detrás de cada ficha y cada aviso públicos. Lo público no lo dice dentro de su fila |
| `aviso_publicado` | Todos | `comun` | La cara pública del aviso, sin la dirección exacta |
| `ficha_publica`, `resumen_de_opiniones` | Todos | `comun` | La ficha del negocio, su insignia, su cifra de respuesta y el resumen de opiniones, desde el mínimo. El resumen se recalcula por tandas y con margen sobre el mínimo, como en la comunidad, para que el negocio no deduzca quién opinó al verlo cambiar |

**Lo público de un negocio es nuevo para la base.** Un aviso publicado es de un
negocio, pero lo ve todo el mundo. Hoy la base no tiene nada así. La clase
`comun` es «de todos, que no son de ningún negocio» y no lleva `tenant_id`
(BD-02). Además, vive solo en el esquema `comunidad` (BD-16), y las puertas que
la escriben no trabajan con un negocio abierto (CV014), para que sus sellos no
queden con la membresía de un negocio. La propuesta, que se cierra con la
primera migración de `empleo`:

- **Lo público no dice dentro de su fila de qué negocio es.** Tiene su propio
  identificador, y qué negocio está detrás lo guarda el banco
  (`negocio_publicado`), que la aplicación no lee.
- **Publicar va en dos pasos, cada uno entero.** Con el negocio abierto, una
  puerta gasta la publicación, marca el aviso y deja un pedido en el banco.
  Después, sin ningún negocio abierto, otra puerta escribe la cara pública,
  como la tanda de la comunidad (`comunidad.sacar_la_tanda`). Si el segundo
  paso falla, el pedido espera y se repite: el aviso aparece unos segundos
  después y nada se pierde. Cerrar y pausar van igual.
- **Cambian varias reglas**, cada una como manda 06-antes-de-unir.md (la
  página, la revisión automática y una prueba) y con la aprobación de la
  fundadora:
  - la definición de la clase `comun` (02-base-de-datos.md), para que admita
    lo que un negocio publica sin decir cuál es;
  - BD-16, para que una tabla común viva en el esquema de su módulo, y para
    sumar las tablas `control` nuevas a su lista cerrada (`tablasDeControl`);
  - una puerta nueva del portero que revise las firmas de `empleo`, como
    `portero.exigir_firma_de_comunidad`, y un rol propio con sus permisos por
    tabla (BD-05). Ese rol lee la empresa y el local de un negocio, algo que el
    rol de la comunidad no hace.

DECIDÍ: lo público de un negocio va sin `tenant_id`, con su vínculo guardado
en el banco, y se escribe en un segundo paso sin ningún negocio abierto.
DESCARTÉ: una clase nueva de tabla, con `tenant_id`, que todos puedan leer.
Bastaría una política mal escrita para dejar a la vista los datos de un
negocio, y el aislamiento por negocio es la protección principal de la base.
SE ROMPE SI hace falta que el aviso se vea en el mismo segundo en que se
publica: entre un paso y otro pasan unos segundos.

### 3. Cómo se sirve

Hoy hay dos puertas de entrada en Cloudflare. Por `coddvisor-app`, el
repartidor, entran el panel y la comunidad. En `coddvisor-talento` está el
prototipo, publicado a mano.

DECIDÍ: Talento entra por su propia puerta, `coddvisor-talento`, con el mismo
código del repartidor (`aplicaciones/repartidor/`), configurado solo para
`talento.coddvisor.com`. La puerta hace lo mismo que hace con la comunidad:
sirve los archivos fijos, frena por IP, guarda hasta 60 segundos las páginas
que son iguales para todos y pasa lo demás a la función `servicio`. Se publica
solo con GitHub Actions, desde `main` y con la aprobación de la fundadora, como
la del panel. El día en que el producto ocupe la dirección, el prototipo deja
de subirse a mano.
DESCARTÉ: sumar Talento como tercera dirección de `coddvisor-app`, porque cada
cambio de sus pantallas volvería a publicar la puerta por la que los negocios
venden y cobran, y un error ahí los dejaría sin panel. Descarté también un
programa escrito solo para Talento, porque el freno, los encabezados de
seguridad y el trato con la función se escribirían dos veces.
SE ROMPE SI el código del repartidor se llena de casos especiales para
Talento. Entonces cada puerta se arma con piezas comunes, en vez de compartir
un solo programa.

No cuesta más: el plan de Workers de 5 USD al mes es por cuenta, y las dos
puertas comparten sus 10 millones de pedidos al mes. Tampoco aísla todo: la
base y la función son las mismas.

La comunidad sigue entrando por la puerta del panel. Con esta decisión, la
regla queda así: el panel tiene su puerta, y cada sitio público tiene la suya,
con el mismo código. Mudar la comunidad a su propia puerta es un cambio aparte,
que se propondrá después.

**Si algo se cae:**

| Se cae | Qué pasa | Qué no se pierde |
|---|---|---|
| La puerta de Talento, por un mal despliegue | Talento no responde, pero el panel y la comunidad siguen. Se vuelve a la versión anterior en Cloudflare, como con la del panel | Nada: los datos están en la base |
| La puerta del panel | El panel y la comunidad no responden, pero Talento sigue | Nada |
| La función `servicio` o la base | Los tres sitios dejan de traer datos. Talento muestra lo que tiene guardado (hasta 60 segundos) y después un aviso de que no puede cargar | Ninguna postulación queda a medias: se guarda entera en una transacción, o no se guarda y la persona ve que no salió |
| Google, para entrar | Quien ya tiene su sesión sigue. Quien no la tiene mira avisos sin cuenta, pero no puede postular hasta que Google vuelva: al abrir no hay otra forma de crear una cuenta | Nada |
| El padrón de SUNAT del día no se descarga | Se coteja con el último padrón bueno, hasta un plazo que es un dato. Pasado el plazo, el negocio nuevo con RUC pasa a revisión del equipo en vez de publicar al momento | Ningún negocio publica sin cotejar |
| WhatsApp | Los avisos importantes quedan dentro de la página | Ninguno: WhatsApp es un aviso más, no el lugar donde se guarda el mensaje |

### 4. Las cuentas

Es la misma cuenta de Coddvisor. Quien entra con Google a Talento, a la
comunidad o al panel es la misma persona, con una sola cuenta
(`control.cuenta`).

**Cómo se entra a Talento sin entrar al panel:**

- **Quien busca trabajo** entra en `talento.coddvisor.com` con Google. Se crea
  su cuenta, sin ningún negocio (`identidad.registrar_cuenta`), y llena su
  perfil. Nunca ve el panel. Para eso Talento necesita su propio permiso de
  alta, como lo tiene la comunidad («Lo que falta antes de construir»,
  punto 6).
- **Quien busca personal** entra igual. Al publicar su primer aviso abre su
  negocio desde las pantallas de Talento, y revisa a sus postulantes en
  `talento.coddvisor.com/panel`, no en el ERP. Si ya tiene un negocio en el
  ERP, lo elige y sigue.
- **Una persona puede ser las dos cosas**: buscar trabajo y tener un negocio.
  Es una sola cuenta, y Talento le pregunta qué viene a hacer.

DECIDÍ: la misma cuenta, con una sesión propia de Talento: la cookie
`__Host-coddvisor-talento`, que solo existe en su dirección y es `HttpOnly`,
`Secure` y `SameSite=Lax`, como la de la comunidad, porque casi todos llegan
por un enlace de WhatsApp. Todo pedido que cambia algo exige el origen de
`talento.coddvisor.com`. Se entra con Google, que ya existe y no cuesta.
DESCARTÉ: una sola sesión para todo `coddvisor.com`, porque un error en un
sitio con contenido de otras personas, como Talento o la comunidad, llegaría a
la sesión del panel, donde está la plata. Además, el prefijo `__Host-` no lo
permite. Descarté también el código por celular desde el inicio: Coddvisor no
lo tiene, y cada SMS al Perú cuesta entre 0,18 y 0,35 USD a precio de lista
([Plivo](https://www.plivo.com/sms/pricing/pe/), leída el 30-nov-2026). Los
400 000 perfiles de «Los números» son unas 11 000 personas nuevas al mes en
promedio, y unas 22 000 al mes en el tercer año. Eso serían entre 4 000 y
7 700 USD al mes en el tercer año, y entre 360 y 700 USD al mes con las
primeras 2 000 personas nuevas al mes. Se suma cada vez que alguien vuelve a
entrar sin sesión.
SE ROMPE SI muchas personas se traban al entrar. Se mide desde el primer día:
de cada diez que tocan «Postular», cuántas terminan el paso de entrar. Si se
van más de tres (un dato), se decide el celular, por SMS o por WhatsApp.

**El alta con correo no existe todavía.** Hoy una persona nueva solo puede
crear su cuenta con Google (02-base-de-datos.md, «Abrir un negocio con una
cuenta real»: «Falta: el alta con correo»). Cuando identidad la construya,
Talento la suma sin cambiar nada de esta estructura.

### 5. Los números

Son suposiciones para dimensionar, no metas. Al tercer año, 5 000 negocios
publican cada mes 1,5 avisos cada uno, es decir, 7 500 avisos al mes, con 30
postulaciones por aviso. Si se crece parejo desde cero, en tres años se junta
la mitad de 36 meses como el tercero.

| Qué | En tres años | Cómo se calcula |
|---|---|---|
| Avisos | Unos 135 000 | 7 500 × 36 ÷ 2 |
| Opciones de aviso | Unas 200 000 | 1,5 por aviso |
| Postulaciones | Unos 4 millones | 30 por aviso |
| Eventos de postulación | Unos 20 millones | 5 por postulación: enviada, vista, le interesa, entrevista y resultado |
| Mensajes | Unos 6,5 millones | 2 de cada 10 postulaciones conversan, con 8 mensajes |
| Perfiles | Unos 400 000 | Cada persona postula a 10 avisos |
| Espacio en la base | Unos 10 GB | Sobre todo eventos y mensajes, con sus índices |

**Los pedidos del tercer año.** Con 7 500 avisos activos y 40 visitas al día
cada uno, son 300 000 páginas al día, unos 9 millones al mes. Eso da 3,5 por
segundo en promedio y unas 15 en la hora más alta. Postgres lo atiende con
índices por estado, lugar, oficio y fecha, y con listas por cursor. Para abrir
no hace falta una cola ni una memoria especial. Lo que sí cuesta:

- El plan de Workers trae 10 millones de pedidos al mes para toda la cuenta.
  La comunidad calcula por su lado unas 430 000 páginas al día, unos 13
  millones al mes (comunidad-etapa-2.md, sección 1). Con los 9 millones de
  Talento son unos 22 millones, y los 12 millones de más cuestan unos 3,6 USD
  al mes, a 0,30 USD el millón.
- Un aviso con 40 visitas al día se pide una vez cada 36 minutos, así que los
  60 segundos de memoria no lo ayudan: casi toda visita llega a São Paulo. El
  plan Pro trae 2 millones de llamadas a la función al mes
  ([donde-corre-el-sistema.md](donde-corre-el-sistema.md)). Lo que pase de eso
  se paga aparte, y su precio se confirma antes de abrir. La portada y las
  listas por lugar y oficio sí se guardan, porque se piden seguido.

## Lo que falta antes de construir

En este orden. Lo que puede cambiar la estructura va primero.

1. **Aprobar esta página y la del módulo**
   ([talento-modulo-empleo.md](talento-modulo-empleo.md)), y decidir si
   Talento entra antes o después de la entrega 1 del primer alcance.
2. **Que la vea un abogado**, antes de escribir código. La primera pregunta va
   primero porque es la única que puede cambiar la estructura: si Talento
   tiene que operar con otra razón social, sus datos salen de la base de
   Coddvisor («La estructura de la plataforma», punto 1). Son las preguntas
   que la investigación no pudo cerrar:
   - ¿Una bolsa gratuita que solo publica avisos es una «agencia privada de
     empleo», que debe inscribirse en el RENAPE (DS 020-2012-TR)? Por
     prudencia, el diseño no selecciona ni recomienda candidatos a la empresa.
   - La inscripción del banco de datos de postulantes y el consentimiento
     (Ley 29733 y su reglamento, DS 016-2024-JUS).
   - La lista de frases que discriminan (Ley 26772 y sus cambios).
   - El libro de reclamaciones de las plataformas digitales (Ley 32495). El
     sitio ya tiene el suyo (`web/src/pages/libro-de-reclamaciones.astro`):
     falta confirmar que alcanza a Talento.
   - La edad mínima: en la primera versión, solo mayores de 18.
   - El medio tiempo: si con 4 horas o más al día corresponde el sueldo
     mínimo completo, y cómo se calcula el pago de los fines de semana.
   - Guardar el número de DNI para verificar al negocio: el texto del
     consentimiento y cuánto tiempo se guarda.
   - Las prácticas: la jornada máxima de cada una, el tope de practicantes
     por número de trabajadores y un convenio modelo.
   - Cuánto tiempo ve el negocio el perfil de una persona después de cerrar
     su postulación (punto 2 de «La estructura de la plataforma»).
3. **Probar el prototipo** con cinco dueños y cinco personas que buscan
   trabajo. Pasa cuando una dueña publica sola en menos de 3 minutos y una
   persona postula sola desde el celular en menos de 2.
4. **Decidir dónde vive el padrón de SUNAT.** La propuesta lo descarga entero
   cada día, gratis. Tiene unos diez millones de filas: es una cifra inferida
   de un programa publicado en 2022, que se confirma al descargarlo. Cargarlo
   cada día en la base donde trabajan los negocios la volvería pesada para el
   ERP. Además, el ERP también va a preguntar si un RUC está activo y habido,
   al vender con factura y al recibir una compra. Por eso se diseña una sola
   vez, para los dos, en el paquete del Perú y no dentro de Talento. Nada se
   contrata sin que la fundadora lo pida.
5. **La base de `empleo`**: el esquema, sus tablas y sus puertas, en
   migraciones que solo agregan, con los cambios de reglas del punto 2 («Lo
   público de un negocio es nuevo para la base»). Las puertas que unen un
   negocio con el banco de postulantes pasan por una revisión independiente,
   con casos adversos, antes de darlas por listas.
6. **El alta desde Talento.** Hoy Supabase deja crear una cuenta solo con
   Google, y solo si viene de «Abra su negocio» o de «Entrar a la comunidad»
   (`control.alta_permitida`). Talento necesita lo mismo que hizo la comunidad
   en su etapa 1: su propio origen, su permiso de alta, la prueba de que es
   una persona y sus cupos.
7. **El servicio**: las rutas de Talento y sus páginas públicas, con los datos
   de oferta de empleo que lee Google, armadas como las de la comunidad.
8. **La puerta `coddvisor-talento`**, publicada desde GitHub Actions con su
   flujo de despliegue y su comprobación. Desde ese día el prototipo deja de
   subirse a mano.
9. **La cola del equipo, el tercer lado de la bolsa**: revisar a los negocios
   sin RUC y atender los reportes de avisos. Supongamos que en el tercer año
   llegan 500 negocios nuevos al mes (uno de cada diez de los 5 000 que
   publican) y que la mitad no tiene RUC. Serían 250 revisiones al mes, unas
   11 por día hábil. Con 6 minutos cada una, es más de una hora diaria de una
   persona, sin contar los reportes. Falta decidir quién la atiende y con qué
   pantallas. También falta algo que es nuevo: cómo se autoriza a una persona
   del equipo a trabajar fuera de un negocio, porque hoy el soporte entra a un
   negocio solo para leer y el acceso de emergencia no existe
   (02-base-de-datos.md).
10. **Sumar personas al equipo del negocio.** Los 3 o 10 revisores de los
    planes, y «sumar a su equipo» a quien se contrata, usan
    `identidad.invitar`. Esa puerta pide antes la fase 2 del segundo paso
    para lo grave (02-base-de-datos.md). Hasta entonces revisa postulantes
    solo el dueño, que es lo que trae el plan gratis.
11. **Cómo se confirma el celular del negocio.** La verificación del
    28-nov-2026 lo pide con un código, que tampoco existe hoy. Con esos 500
    negocios nuevos al mes y entre 0,18 y 0,35 USD por SMS, serían unos 90 a
    175 USD al mes. Decide la fundadora entre un proveedor de SMS, WhatsApp o
    una llamada del equipo.
12. **Abrir por partes.** La recomendación: primero oficios y técnicos, con
    negocios con RUC, que se verifican solos. Después, los negocios sin RUC,
    cuando la cola del equipo esté lista. Las prácticas, cuando el abogado
    confirme sus reglas, y los profesionales, al final. El día en que abra,
    el menú del sitio suma «Talento» (`web/src/datos/navegacion.ts`).
13. **Ordenar la relación con «Oportunidades»** de la comunidad
    ([comunidad.md](comunidad.md)), que hoy incluye ofertas de trabajo. La
    propuesta es que el trabajo viva en Talento, y que «Oportunidades» enlace
    ahí.
14. **Confirmar los plazos y topes** de la tabla de reglas, y los nuevos:
    cuánto vale el último padrón bueno y cuántas personas que se traban al
    entrar deciden el celular.
15. **Aprobar los planes y sus precios** después de probarlos con dueños, y
    decidir cuántas publicaciones trae Coddvisor ERP.
