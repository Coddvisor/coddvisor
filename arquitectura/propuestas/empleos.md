# Propuesta: Empleos Coddvisor, la bolsa de trabajo gratis

Estado: **propuesta para aprobar**. Trae un prototipo navegable en
[`prototipos/empleos/`](../../prototipos/empleos/LEEME.md). No es código del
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
| **Página aparte, mismas cuentas** | Una sección pública propia (por ejemplo `coddvisor.com/empleos/`) con las cuentas de Coddvisor. El menú del sitio suma la entrada «Empleos» |
| **Primero, un prototipo navegable** | Páginas con datos de ejemplo en el navegador, fuera del sistema, para probar con personas antes de construir |
| **RUC opcional, con insignia** | Cualquiera publica. Quien valida su RUC lleva «RUC verificado» y sale primero. Sin RUC, un tope de avisos activos a la vez |
| **Tres publicaciones gratis al mes; los planes, después** | Publicar o renovar un aviso usa una publicación. Vuelven el día 1. Ver y hablar con los postulantes no cuenta ni se cobra. Los planes de pago se definen después, y son datos («Los planes», abajo) |
| **La empresa se califica en público; la persona, en privado** | Quien postuló o trabajó opina de la empresa con preguntas cerradas, y el sistema suma cifras propias. La empresa anota hechos de la persona que no se publican |
| **Tarjetas en el celular, columnas en la computadora** | Tres gestos: ✕ No esta vez, ♥ Me interesa y ✓ Contratar. En el celular también se desliza |
| **Chat interno y WhatsApp** | El chat se abre cuando la empresa marca ♥. WhatsApp, solo si la persona lo autoriza |
| **Se mira sin cuenta y se postula con un perfil rápido** | Se entra al postular, con Google o con el celular y un código. El CV es un añadido opcional |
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
postulantes. Eso es lo que distingue a Empleos.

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

1. Mira y filtra avisos sin cuenta: qué, dónde, horario y «solo RUC
   verificado». Cada aviso muestra el sueldo y cuánto responde la empresa.
2. Al postular entra con Google o con su celular y un código.
3. Llena un perfil rápido, una sola vez:
   - nombre y distrito;
   - oficios, experiencia y disponibilidad, que se eligen con botones;
   - su celular, y si autoriza WhatsApp;
   - su CV, si lo tiene.
4. Responde las preguntas de sí o no del aviso y, si quiere, deja un mensaje.
5. Ve su postulación avanzar: Enviada, Vista, Le interesa, Entrevista y
   Resultado. Una sola postulación por aviso: no hace falta volver a postular
   para que lo vean.
6. Cuando la empresa marca ♥, conversan en el chat.
7. Si la empresa no responde en el plazo, el sistema cierra la postulación con
   un mensaje amable y le muestra avisos parecidos.
8. Al terminar, opina de la empresa con preguntas cerradas.

### Quien busca personal

1. Entra con su cuenta de Coddvisor. Si su negocio ya usa Coddvisor, sus datos
   ya están.
2. Cuenta de su negocio y, si quiere, valida su RUC.
3. Publica en tres pasos:
   - **El oficio.** Una plantilla llena el título, las tareas, lo que busca y
     las preguntas, y todo se puede cambiar.
   - **El sueldo y el horario.** El sueldo es obligatorio.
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

Son datos, no código (`prototipos/empleos/datos.js`). Las cifras son de
ejemplo y se deciden aquí.

| Regla | En el prototipo |
|---|---|
| Publicaciones gratis al mes (publicar o renovar usa una; cerrar no la devuelve) | 3, vuelven el día 1 |
| El aviso vence solo | 30 días |
| Sin respuesta, la postulación se cierra con un mensaje amable | 10 días |
| Avisos activos a la vez sin RUC verificado | 2 |
| Opiniones mínimas para mostrar un resumen | 3 |
| Postulaciones mínimas para mostrar la cifra de respuesta | 5 |

## Los planes: qué se cobra y qué no

Hoy hay un solo plan, el gratis, con tres publicaciones al mes. Es una fila en
la lista de planes (`prototipos/empleos/datos.js`): un plan de pago se suma
como otra fila, sin tocar las pantallas. Así manda la regla «nada fijo en el
código»: nunca un «si el plan es…».

**Lo que no se cobra en ningún plan.** Es la promesa, y el sitio la puede
repetir:

- Postular, para la persona que busca trabajo.
- Ver, filtrar y hablar con todos los postulantes de un aviso.
- Las cifras de respuesta y las opiniones. Nadie paga por mejorar su nota.

**Lo que podría llevar un plan.** Queda por decidir:

- Más publicaciones al mes.
- Más avisos activos a la vez.
- Varias personas del negocio revisando postulantes, o varias sedes.
- Incluido en los planes del sistema de gestión: quien ya usa Coddvisor
  publica más sin pagar aparte.

**Lo que se recomienda no vender.** No conviene cobrar por «destacar» un
aviso para que salga arriba. Rompe el orden justo de la lista (primero el RUC
verificado, después el más nuevo). También choca con lo que decidió la
comunidad: nadie paga por aparecer (decisión N3, [comunidad.md](comunidad.md)).

**Cómo se decide.** Cuando un negocio usa sus tres publicaciones, ve cuándo
vuelven y un botón «Quiero publicar más». En el prototipo ese botón anota el
pedido. En el sistema real, contar cuántos negocios lo tocan dice cuándo vale
la pena lanzar un plan y para quién.

Cobrarle a la empresa no choca con la prohibición de cobrarle al buscador de
empleo (DS 020-2012-TR). Igual, el abogado lo confirma junto con la pregunta
de si Empleos cuenta como agencia de empleo.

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

## Confianza y estafas

- La insignia «RUC verificado» y una advertencia en los avisos sin RUC:
  «Nunca pague para postular ni para empezar».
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

- **En el sitio**, una entrada «Empleos» en el menú: es una línea en
  `web/src/datos/navegacion.ts`. Se agrega cuando la página exista, porque ese
  archivo manda que solo entre lo que ya existe.
- **Los avisos públicos**, en `coddvisor.com/empleos/`, para que los
  encuentren los buscadores. Cada aviso puede llevar los datos estructurados
  de oferta de empleo que leen los buscadores.
- **Un módulo nuevo, `empleo`**, que usa `nucleo` e `identidad` (la cuenta).
  Publicar como negocio abre un negocio en Coddvisor
  (`identidad.abrir_negocio`). Esa es la puerta de entrada al sistema de
  gestión.
- **Borrador de clases de tabla**, para la página del módulo:

| Tabla | Clase propuesta | Por qué |
|---|---|---|
| `aviso` | `negocio` | Es del negocio que publica |
| `aviso_publicado` | `comun` | Lo que se ve sin entrar a ningún negocio; lo escribe la puerta que publica |
| `postulacion` | `custodia` | Es del negocio, pero su etapa solo la mueven las puertas: un error no puede contratar ni descartar a nadie |
| `postulacion_evento`, `mensaje` | `libro` | Solo se anexan |
| `opinion` | `comun` | Es pública y no es de ningún negocio |
| `perfil_postulante` | Por decidir | Es de la persona, no de un negocio; se comparte con cada negocio al postular |

## Lo que falta antes de construir

1. **Aprobar esta página** y decidir si Empleos entra antes o después de la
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
     falta confirmar que alcanza a Empleos.
   - La edad mínima: en la primera versión, solo mayores de 18.
3. **Probar el prototipo** con cinco dueños y cinco personas que buscan
   trabajo. Pasa cuando una dueña publica sola en menos de 3 minutos y una
   persona postula sola desde el celular en menos de 2.
4. **Verificar el RUC de verdad**, con una fuente de SUNAT, sin contratar
   nada sin que el fundador lo pida.
5. **Ordenar la relación con «Oportunidades»** de la comunidad
   ([comunidad.md](comunidad.md)), que hoy incluye ofertas de trabajo. La
   propuesta es que el trabajo viva en Empleos, y que «Oportunidades» enlace
   ahí.
6. **Confirmar los plazos y topes** de la tabla de reglas.
7. **Definir los planes de pago** cuando el botón «Quiero publicar más» muestre
   demanda: qué incluyen, cuánto cuestan y si los planes del sistema de
   gestión traen más publicaciones.
