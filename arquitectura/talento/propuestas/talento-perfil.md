# Talento: el perfil de quien busca trabajo

**Estado:** aprobada por el fundador el 30-nov-2026. Las fases 1 y 2 están construidas en `prototipos/talento/`. La fase 3 (foto) sigue pendiente.
**Alcance:** la pantalla «Mi perfil» de `prototipos/talento/` y lo que
guarda por detrás. Completa la sección «Quien busca trabajo» de
[talento.md](talento.md).

## Qué se investigó y qué no

Se revisaron las ayudas públicas de las bolsas de trabajo más grandes y la
normativa peruana. Lo comprobado y lo que no:

| Tema | Estado |
|------|--------|
| Campos de perfil de una bolsa grande: experiencia, estudios, habilidades, certificados, idiomas y preferencias (puestos, jornada, pago, distancia, remoto) | Comprobado en su ayuda pública |
| Esa bolsa **no muestra al empleador** el pago que la persona prefiere | Comprobado |
| El CV armado y subir PDF o Word en una bolsa grande de la región | Comprobado en parte. No se halló la lista de campos obligatorios |
| Una foto con rostro atractivo recibe más llamadas: 36 % más en un experimento con CV falsos en Argentina | Comprobado en el estudio. Es un solo país |
| Una foto es dato personal y pide consentimiento (Ley 29733) | Comprobado. No hay fallo de la autoridad sobre fotos en CV |
| La Ley 26772 prohíbe requisitos que discriminan en los avisos | Comprobado. La ley no menciona la foto |
| Cifras de «más visitas con foto o con habilidades» | **No sirven.** Vienen de blogs, sin fuente primaria |
| La clasificación peruana de ocupaciones (CNO 2015) sigue la internacional (CIUO-08) | Comprobado, publicada por INEI |

Lo que falta: la lista exacta de campos de cada competidor del Perú y la
lectura legal firme sobre fotos. Ninguna de las dos cosas cambia lo que sigue.

## El principio: poco obligatorio, lo demás crece después

La persona de referencia (secundaria, Android modesto, red lenta, ver `04-experiencia.md`) no llena
formularios largos. Cada campo obligatorio cuesta postulantes. Por eso:

- **Obligatorio** es lo que la empresa necesita para decidir si llama.
- **Opcional** es lo que ayuda a destacar. Se ofrece después de la primera
  postulación, con la barra «Su perfil va bien» como guía.
- **No se pide** lo que no ayuda a contratar o invita a discriminar.

## Qué se pide y qué no

| Dato | Regla | Por qué |
|------|-------|---------|
| Nombre, distrito, celular | Obligatorio (ya está) | Sin esto la empresa no puede llamar |
| Oficios que busca (hasta 5) | Obligatorio (ya está) | Es lo que se cruza con los avisos |
| Estudios, experiencia, cuándo puede trabajar | Obligatorio (ya está) | Los estudios abren o cierran las prácticas |
| Correo | **Opcional.** Se ofrece al entrar con celular | Muchas personas no tienen. Sirve para recuperar la cuenta. El canal principal sigue siendo el celular |
| Lo que sé hacer (botones por oficio: cobrar con Yape, manejar moto, carné de sanidad, inglés básico, quechua) | Opcional | Es lo que más ayuda a coincidir con un aviso. Sale de un catálogo, no de texto libre |
| Jornada que busca y distritos a los que puede ir | Opcional | En Lima el trayecto decide. Los avisos ya filtran por distrito |
| Experiencia reciente (hasta 3 lugares: tipo de oficio, tipo de negocio y tiempo por rangos) | Opcional | Más útil que un párrafo. Se elige con botones |
| «Disponible ahora», con vencimiento a los 14 días | Opcional | Una disponibilidad vieja esconde avisos y frustra a las empresas |
| Documentos y certificados | Opcional, ver abajo | El carné de sanidad y el brevete se piden seguido |
| Foto | **Aún no.** Ver abajo | Riesgo de sesgo y de ley |
| Sueldo que espera | **No se pide a la vista de la empresa.** Si se agrega, es privado y solo filtra avisos para la persona | El aviso ya muestra el sueldo. Pedirlo baja la oferta y aumenta el sesgo |
| Edad, sexo, estado civil, hijos, religión, DNI, foto del DNI | **Nunca** | Ley 26772. El DNI no se le pide a nadie, tampoco a quien publica (1-dic-2026) |
| Referencias de terceros | **No por ahora.** (Cambio del 3-dic-2026: un compañero puede confirmar desde su propia cuenta que trabajaron juntos, con su consentimiento; ver [talento-postular-con-criterio-y-sellos.md](talento-postular-con-criterio-y-sellos.md)) | Lleva datos de otra persona que no dio su consentimiento |
| Texto libre largo («objetivo profesional») | **No** | Excluye a quien escribe poco y pide moderación |

## Oficios: más nombres y una cola de sugerencias

El catálogo vive como datos, no como código. Cada oficio lleva un código de la
clasificación nacional de ocupaciones. Así sirve para un segundo país, que
comparte la base internacional.

**Cuando el oficio no está en la lista** (es la misma cola que usa «Mi negocio» para
rubros y cargos, ver [talento-negocio.md](talento-negocio.md): una sola):

1. La persona elige «Otro» y escribe el nombre. Puede postular igual.
2. El sistema lo normaliza: minúsculas, sin tildes, sinónimos conocidos.
3. Agrupa los que se parecen y cuenta **personas distintas y negocios
   distintos** que lo piden. Los avisos pesan más que los perfiles: son
   demanda real.
4. Al pasar un umbral (por ejemplo, diez personas y tres negocios), entra a una
   **cola de revisión**. El sistema propone un nombre, un código de
   clasificación y las tareas probables.
5. **Una persona del equipo decide.** Revisa tres cosas: que la actividad sea
   legal (no ilícita, no para menores, no riesgosa), que el nombre no lleve
   sexo ni edad, y que no duplique uno existente. Luego lo agrega al catálogo
   con una clave.

El sistema nunca declara «legal» una ocupación por su cuenta. Solo descarta lo
que está en una lista de prohibidos y avisa lo dudoso (EX-16: propone, la
persona confirma).

**Primera tanda por revisar** (el orden lo da el uso): recepción, ayudante de
construcción, electricidad, gasfitería, mecánica, confección y costura,
peluquería y barbería, cuidado de personas, seguridad (pide licencia
vigente), conducción, repostería, digitación.

## Documentos y certificados

- Tipos desde un catálogo: carné de sanidad, licencia de conducir, certificado
  de curso, constancia o título de estudios, otro.
- PDF o foto (JPG o PNG), porque muchos documentos están en el celular. Hasta cinco documentos de 5 MB cada uno. Fecha de vencimiento opcional: el
  carné de sanidad vence, y un aviso a tiempo le sirve a la persona.
- Las mismas tres acciones que el CV: **ver, descargar y quitar**, y quitar sin
  preguntar, con Deshacer (EX-11).
- Dice «Lo subió la persona. Coddvisor no lo verificó».
- **Cada postulación elige cuáles envía.** Ninguno se muestra por defecto.
- Un aviso al subir: «No suba su DNI». Los documentos con datos de más no
  deben circular.
- Se adjuntan a la postulación como archivos aparte. Unirlos en un solo PDF
  queda para después.

## La foto: no en esta fase

Es lo que más pidió el fundador y lo que más conviene frenar.

- **Choca con lo que ya se decidió.** La propuesta bloquea avisos con «buena
  presencia». Mostrar una foto desde el primer filtro devuelve ese criterio
  por otra puerta.
- **El sesgo está medido.** La atractiva recibe más llamadas. Ese beneficio no
  es mérito y perjudica a quien menos tiene.
- **La ley la trata como dato personal.** Pide consentimiento claro, y la
  autoridad no se ha pronunciado sobre fotos en bolsas de trabajo.
- **Cuesta.** Hay que moderar imágenes, pesan en una red lenta y se guardan.

**Si se hace, con estas condiciones:**

1. Opcional y apagada para las empresas al inicio.
2. Visible solo desde «Le interesa» o la entrevista, con un texto de
   consentimiento aparte.
3. No va en el CV armado, salvo que la persona lo active.
4. Revisión legal firmada antes de lanzar.

## Fases recomendadas

| Fase | Contenido | Por qué en este orden |
|------|-----------|-----------------------|
| 1 | Correo opcional, «Lo que sé hacer», jornada y distritos, experiencia reciente, «Otro oficio» con su cola, «Disponible ahora» | Mejora el cruce con avisos sin alargar el alta |
| 2 | Documentos y certificados con vencimiento | Pide más almacenamiento y más cuidado de datos |
| 3 | Foto, solo con revisión legal y con las condiciones de arriba | Es la de más riesgo y la de menos beneficio |

## Cómo se decide si funciona

Es una hipótesis hasta probarla con cinco personas reales por rubro, como
pide `04-experiencia.md`.

- Alta del perfil en menos de tres minutos desde un celular modesto.
- Cuántas personas completan cada campo opcional. Si menos de una de cada
  cinco lo usa, se quita.
- Postulaciones con y sin esos campos, para ver si ayudan a que respondan.

## Pendientes

- Leer el texto oficial del Art. 14 de la Ley 29733 (consentimiento en procesos
  de selección) y el reglamento de la Ley 26772 (DS 002-98-TR).
- Preguntar a la autoridad de datos personales por la foto en bolsas de
  trabajo.
- Definir el umbral de la cola de sugerencias con datos del piloto.
- Decidir si el tope de oficios por persona es cinco. (Decidido el 23-dic-2026,
  R45: sí, como un dato con fecha.)
