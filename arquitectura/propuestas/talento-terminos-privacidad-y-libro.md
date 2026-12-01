# Talento: términos, privacidad y libro de reclamaciones

Estado: **propuesta para decisión de la fundadora**. Fecha: 30-nov-2026.
Dice qué documentos necesita Talento antes de recibir a personas reales, qué
debe llevar cada uno y qué se puede reutilizar de lo que ya existe. **No es un
texto legal** ni lo reemplaza: los textos los redacta y firma un abogado. Es la
lista de lo que hay que pedirle, con lo que ya se encontró.

Como manda el proyecto, no se nombra a otras empresas. Las resoluciones del
Indecopi se citan por su número.

## Cómo se leyó esto: qué se verificó y qué no

| Fuente | Estado |
|---|---|
| Lo que el repositorio ya verificó sobre el libro (Ley 29571 arts. 150 y 151, D.S. 006-2014-PCM, D.S. 101-2022-PCM), los términos de la comunidad y el aviso de privacidad del sistema | **Verificado** con texto oficial, según esas propuestas |
| Lo que dicen las notas de prensa y los estudios jurídicos sobre la Ley 32495 y su reglamento | **Secundario**. Se leyó solo el resumen de búsqueda |
| El texto de la Ley 32495, su fecha y el reglamento nuevo | **No se pudo abrir**: esta sesión no llega a `gob.pe`, `elperuano.pe` ni a los sitios de los estudios jurídicos |
| La investigación de datos personales de Talento (reglamento art. 6.1, consentimientos, plazos) | **Verificado** en el texto del D.S. 016-2024-JUS, según esa conversación |

Todo lo marcado «(?)» abajo se confirma con el texto oficial antes de redactar.

## 1. El libro de reclamaciones

### Hace falta, y es barato tenerlo

Talento **vende por internet** (publicaciones sueltas y planes, con pago en
línea). Eso lo vuelve comercio electrónico, y la ley pide el libro:

- **Lo que manda** (Ley 29571, arts. 150 y 151, modificados por la Ley 32495 de
  2025): todo establecimiento y toda plataforma digital de comercio electrónico
  lo tiene, con un enlace **visible y permanente**. Quien vende solo por
  internet lo pone en su página de inicio y le manda la hoja al correo de la
  persona. Se responde en 15 días hábiles, sin prórroga.
- **Quién lo vigila:** el Indecopi. La multa que se cita es de hasta 50 UIT (?),
  de blogs; se confirma con el texto.
- **Un libro por plataforma, no por producto.** Coddvisor ya tiene uno para todo
  el sitio y la comunidad (`/libro-de-reclamaciones/`). **Talento no necesita
  otro: necesita enlazarlo.**

### Qué hay que hacer

1. **Enlace en el pie de cada página de Talento**, sin cuenta, y también en la
   pantalla de planes y de pago y en el comprobante.
2. **Sumar «Talento» como uno de los servicios** en la lista de la hoja
   (`servidor/libro.js`), para que quien reclame diga de qué es.
3. **Completar al titular** (razón social, RUC y domicilio, hoy vacíos en
   `servidor/titular.js`): la hoja los pide por ley y es lo que impide abrir el
   libro al público.
4. **Distinguir el reclamo del reporte.** «¿Hay un problema con este aviso?» es
   un reporte de seguridad y lo atiende el equipo; el libro es lo que la ley
   pide para quien no está conforme con **el servicio de Talento**. Se explican
   las dos puertas en una línea, para que nadie use la equivocada.

### Dudas para el abogado

- **¿Alcanza al lado gratis?** Quien busca trabajo no paga. El Código cubre «lo
  gratis que tiene un propósito comercial» (Ley 29571, art. III.3, según las
  propuestas de la comunidad). Lo prudente es diseñarlo como si alcanzara.
- **¿Quién responde un reclamo sobre un negocio?** Hay un proyecto (no vigente
  (?)) que dice que quien administra la plataforma recibe y responde el reclamo
  por un libro único, aunque la responsabilidad por el contenido siga siendo de
  cada proveedor. Si se aprueba, Talento tendría que tener quién atienda los
  reclamos sobre negocios.
- **El reglamento nuevo** (la PCM publicó un proyecto en julio de 2026 (?)):
  si ya se aprobó y qué cambia en la hoja.

## 2. Términos y condiciones

### Uno solo, con dos partes

Un documento, «Términos de Talento», con una parte para quien busca trabajo y
otra para el negocio. Dos documentos separados se desactualizan. Mismo modelo
que los términos de la comunidad: «En corto» arriba, cláusulas numeradas, notas
para la revisión y preguntas al abogado.

### Qué debe decir

1. **Quién es Coddvisor.** Razón social, RUC y domicilio (hoy pendientes).
2. **Qué es Talento, y qué no.** Una plataforma que junta a negocios y personas.
   **No es el empleador, no es agencia de empleo** y no elige ni recomienda
   candidatos. No garantiza empleo ni que el aviso sea cierto. Esto último
   toca la pregunta del RENAPE (D.S. 020-2012-TR) y por eso el texto no puede
   decir «Talento le encuentra a la persona ideal».
3. **La cuenta.** Mayores de 18 (la persona lo confirma), veracidad, una cuenta
   por persona, cómo se cierra.
4. **Quien busca trabajo.** Es gratis siempre. Qué ve el negocio, cuándo y por
   qué. Que el puntaje solo se envía si la persona lo envía. Nunca se le pide
   plata, claves, fotos de documentos ni antecedentes.
5. **El negocio.** Verificación obligatoria y qué se revisa; el cambio de local
   se revisa antes de mostrarse; sueldo obligatorio y no menor al mínimo de ley;
   prohibido discriminar (Ley 26772) y cobrar a quien postula; las reglas de las
   prácticas. Publicaciones y planes: precios con IGV, 30 días, nada se cobra
   solo, comprobante.
6. **La valoración.** Preguntas cerradas, doble ciego, réplica, retiro solo de lo
   que rompe las reglas, prohibido condicionar el certificado o el pago a una
   buena valoración.
7. **Lo prohibido.** Aviso falso, pedir pagos, sacar la conversación a otro
   canal, cuentas falsas, datos de menores, valoraciones inventadas.
8. **Qué hace Coddvisor ante un problema.** El reporte, la revisión por una
   persona, consecuencias **graduales y con reglas objetivas**: no puede
   quedarse con la facultad de suspender «a su criterio».
9. **Responsabilidad.** Se dice lo que Coddvisor hace, no se promete que
   «no se responsabiliza».
10. **Cambios.** Con aviso previo y salida sin costo (Ley 29571, arts. 47 y 51).
11. **Datos.** Remite al aviso de privacidad de Talento.
12. **Reclamos.** El libro y el Indecopi.
13. **Ley y jueces.** «Ante el Indecopi o ante los jueces que correspondan según
    la ley», sin fijar jueces.

### Lo que los términos no pueden decir

Esto no se negocia, porque lo cubre el Código y el Indecopi lo ha sancionado:

- **Cláusulas que liberan a Coddvisor de su propia culpa.** El Indecopi
  sancionó términos de una plataforma por eximirse de daños (Resolución
  0635-2025/SPC y otras de esa línea) y ordenó retirarlas y publicar un aviso.
  Aplica el art. 1398 del Código Civil y el art. 50 de la Ley 29571.
- **Cambiar los términos sin avisar ni dejar salir.** Se cuestionan las
  cláusulas que dejan al proveedor modificar sin que la persona pueda
  oponerse.
- **Suspender o cerrar la cuenta a su gusto.**
- **Pantallas que empujen a aceptar sin leer.** La casilla no va marcada.

### Cómo se acepta

- Al primer postular y a la primera publicación, con una casilla propia y un
  texto corto. No se acepta «todo» junto con la privacidad.
- Se guarda **qué versión aceptó y cuándo**, por cuenta. Es el mismo modelo del
  aviso del sistema (`privacidad.version`, con una prueba que guarda la huella
  del texto para que nadie lo cambie sin subir la versión).
- **Un cambio de fondo pide aceptar de nuevo**, con motivo y plazo.

## 3. La política de privacidad

### Un aviso propio de Talento

Igual que para el sistema, y por lo mismo: es **otro banco de datos** con otra
finalidad. Talento guarda postulantes, verificación de negocios y valoraciones;
quien abre su negocio en el sistema no tiene por qué leerlo. Se publica en
`talento.coddvisor.com/privacidad/`, con su versión.

### Qué debe llevar

El reglamento (D.S. 016-2024-JUS, art. 6.1) pide informar, antes de recopilar,
una lista de contenidos (diez según la investigación de datos personales de
Talento); la Ley 29733, art. 18, dice qué se informa. Para Talento, lo que
cambia respecto del sitio:

| Tema | Qué se dice |
|---|---|
| **Quién responde** | Coddvisor responde del perfil, del puntaje y de los avisos. Cada negocio responde de las postulaciones que recibe. Coddvisor puede ser encargado del negocio para etapas, notas y chat |
| **Tres permisos aparte** | Postular, recibir avisos por correo y dejar que otros negocios vean su puntaje. Se pueden retirar cada uno por separado y se atienden en 10 días hábiles |
| **Postular es una transferencia** | El perfil llega al negocio al que postula. Se informa y se prueba (reglamento arts. 13 y 14) |
| **Lo que no se pide** | Antecedentes, edad, sexo, estado civil, fotos del DNI. El DNI no se le pide a nadie, tampoco al negocio (1-dic-2026) |
| **Decisiones automáticas** | Ninguna: no se ordena ni filtra a nadie por puntaje (reglamento art. 87 y el reglamento de IA, D.S. 115-2025-PCM) |
| **Cuánto se guarda** | Ninguna norma fija el plazo para las postulaciones: se fija y se informa. Propuesta: lo visible de una valoración cuenta 24 meses, y lo demás según la propuesta de valoración |
| **Sus datos fuera del Perú** | Las bases están en São Paulo (Brasil). Se dice, como en el aviso del sistema |
| **Derechos** | Información 8 días hábiles, acceso 20, rectificación, cancelación y oposición 10. Gratis |
| **Fugas** | Aviso a la autoridad y a las personas en 48 horas |
| **Correo de avisos** | Solo cuando hay algo que hacer o cambia una postulación. Sin enlaces ni detalles |
| **Edad mínima** | 18 años |

### Lo que se suma a la lista de pendientes

- **Inscribir el banco** de Talento. El formulario no trae «postulantes»: va
  como «Otros (detallar)».
- **El oficial de datos.** Una resolución de 2025 pone números al «gran
  volumen» (50 000 personas o más ya bastan). Talento llega por varias vías; la
  fecha depende de las ventas de Coddvisor.
- **Un contrato de encargo y las condiciones de quien recibe**, porque cada
  negocio que recibe una postulación se vuelve responsable de esos datos. Casi
  ninguna microempresa lo cumplirá sola: mientras menos datos salgan de Talento
  (sin descarga de CV), más queda bajo el encargo de Coddvisor, que sí puede
  cumplirlo por todos.

## 4. Otros textos que conviene tener

| Texto | Para qué | Dónde |
|---|---|---|
| **Normas de publicación** | Qué puede y qué no puede decir un aviso (discriminación, pagos, ilegalidad) | Dentro de los términos y como ayuda al publicar |
| **Cómo se valora** | Una página corta que explica el doble ciego, las preguntas y la réplica | Enlace desde «Su trabajo» |
| **Cómo reportar** | Qué pasa después de «¿Hay un problema con este aviso?» y en cuánto tiempo | Enlace desde el botón |
| **Cookies y almacenamiento** | Qué se guarda en el navegador. En el prototipo todo va en el navegador; el sistema real lo decide al construirlo | Dentro de la privacidad |

## 5. Qué hay que hacer, en orden

1. **La fundadora** completa el titular (razón social, RUC, domicilio).
2. **Un abogado** recibe esta página junto con la de valoración, la de avisos y
   la de «Mi negocio», porque las preguntas se cruzan. Antes de que entre una
   persona real.
3. **Se enlaza el libro** en el prototipo y, después, en el sistema. Es lo único
   que no depende del abogado.
4. **Se redactan y se firman** los términos y el aviso, con su versión y su
   prueba.
5. **Se construye la aceptación** con versión y fecha.

## Lo que le pido decidir

1. **¿Se enlaza el libro único de Coddvisor en Talento, en lugar de crear uno
   aparte?** Recomendación: sí.
2. **¿Un solo documento de términos con dos partes?** Recomendación: sí.
3. **¿Un aviso de privacidad propio de Talento?** Recomendación: sí.
4. **¿Se acepta con casilla propia, sin marcar, y se guarda la versión?**
   Recomendación: sí.
5. **¿Nada de esto sale a personas reales sin la lectura del abogado?**
   Recomendación: sí. Para el prototipo, con datos de ejemplo, no hace falta.
6. **¿Se leen los textos oficiales?** Esta sesión no llega a `gob.pe` ni a
   `elperuano.pe`. Si se habilitan esos dominios en la red del entorno, leo la
   Ley 32495, el reglamento y las resoluciones y confirmo lo marcado (?). Cambiar
   la red lo decide usted.
