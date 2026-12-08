# Talento: qué se aprende de las bolsas de trabajo del mundo

**Estado:** aprobada por el fundador el 30-nov-2026 y construida en `prototipos/talento/`,
salvo lo que se dice abajo en «Qué quedó hecho». Fecha: 30-nov-2026.
Completa [talento.md](talento.md), [talento-perfil.md](talento-perfil.md) y
[talento-negocio.md](talento-negocio.md).

Como manda el proyecto, aquí no se nombra ni se compara a otras empresas: se
cuentan los patrones. La comparación con nombres, y sus fuentes, se entregó al
fundador por fuera del repositorio.

## Qué quedó hecho en el prototipo

- **Postular en un toque:** en avisos sin preguntas y con una sola opción, un botón
  envía el perfil y el CV. Se puede deshacer unos segundos y retirar después. Los
  avisos con preguntas siguen pasando por la pantalla de revisión.
- **«Responde rápido»:** la etiqueta sale de la cifra, con 80 % o más y 3 días o menos
  (`respondeRapido` en `datos.js`).
- **Otro canal:** la conversación avisa cuando alguien quiere pasar a otra aplicación o
  a un enlace, además de cuando pide plata. Si hay las dos, se avisa del pago.
- **«Para volver a llamar»:** favoritos privados del negocio. La persona no se entera.
- **Invitar a un aviso (1-dic-2026):** desde «Para volver a llamar» el negocio invita a una
  persona guardada a un aviso activo en el que no postuló. Le llega a su campana con un mensaje
  corto (sin pago, sin otro canal, sin contacto directo, sin frases que discriminan) y hasta
  `maxInvitacionesPorDia` por negocio. Si postula, se abre el chat de Talento; si no, puede
  decir «Ahora no me interesa». **El negocio sigue sin ver celular ni correo:** el contacto es la
  invitación y el chat. Mostrar el celular con consentimiento de la persona queda como decisión
  del fundador (choca con lo decidido el 30-nov-2026 en `talento-avisos.md`).
- **«Su CV, gratis»:** un PDF armado con el perfil, con la marca, que se ve y se descarga.
  Incluye celular y correo porque la persona lo va a compartir.
- **Entrevista segura:** el aviso a alguien de confianza lleva día, hora y lugar, y hay un
  «Ya llegué» opcional que le llega a la empresa en el chat.
- **Avisos nuevos para usted** en «Mis postulaciones», según oficios y distritos, y alertas
  por correo y aquí. El aviso de vencimiento de documentos se puede apagar.
- **Hasta 3 preguntas por aviso** (`maxPreguntasPorAviso`).
- **Quince oficios nuevos,** con sus plantillas y habilidades. Primera tanda: recepción,
  electricidad, gasfitería, mecánica, confección y costura, peluquería y barbería,
  conducción, repostería y digitación. Segunda tanda: barista, atención en grifo, ventas de
  campo, reparto a pie o en bicicleta, jardinería y carpintería. «Mozo» y «limpieza de
  oficinas» no se agregaron: ya están en «Atención en mesas» y en «Limpieza». Los nombres no
  llevan sexo. «Costurera» ya no se sugiere: está dentro de «Confección y costura».
- **Documento para el abogado:** [talento-oficios-revision-legal.md](talento-oficios-revision-legal.md),
  con las preguntas de los tres oficios sensibles y lo que se haría con cada respuesta.

**Lo que no se hizo, a propósito:**

- Los tres oficios sensibles (construcción, cuidado de personas, seguridad) quedan en
  `oficiosEnRevision`, sin ofrecerse, hasta la revisión del abogado. Entregarle el
  documento y llevar su respuesta es del fundador.
- WhatsApp y los turnos por horas. Dependen del costo, de lo que se aprenda con personas
  reales y de la decisión del fundador.
- **El correo y las alertas son simulados** en el prototipo: no se envía nada.

## Qué se investigó y qué tan firme es

Se leyeron las ayudas públicas y la prensa de bolsas generales, de una
plataforma de turnos por horas, de una aplicación para obreros de la India y de
servicios de WhatsApp en México. La evidencia es **débil casi siempre**: casi
todas las cifras de resultados las publica la misma empresa que las vende. Se
usan como pista, no como prueba.

| Tema | Firmeza |
|---|---|
| Qué datos pide cada perfil y qué muestra al empleador | Comprobado en la ayuda pública |
| Cifras de «más postulaciones con tal función» | Autoinformadas por las empresas |
| Un formulario más corto completa más: a partir de 50 preguntas, casi la mitad menos | De un proveedor de avisos; el método no se pudo ver |
| Una foto con rostro atractivo recibe más llamadas | Un estudio, en un país |
| Una etiqueta de empleador que responde | Comprobada su existencia; el umbral (algo más de la mitad en 30 días) lo da la propia plataforma |
| Detalle de los servicios de WhatsApp para obreros | Solo lo dicen sus fundadores |
| Costos de WhatsApp por mensaje en el Perú | Las fuentes no coinciden: no se usa como dato |

## Lo que ya tenemos y las bolsas grandes no hacen bien

- **Sueldo a la vista y obligatorio.** Se promete en la portada.
- **Quien no responde se dice.** La cifra de respuesta es pública y la
  postulación se cierra a los 10 días.
- **Verificación punto por punto.** No una insignia sola.
- **Perfil sin CV, con un CV armado.**
- **Seguridad antes de ir:** zona aproximada, dirección solo desde la
  entrevista, aviso a alguien de confianza.
- **Nada de pagar por destacar ni por ver postulantes.**

Esto es el centro de la diferencia. No hay que diluirlo con funciones que se ven
bien en una presentación.

## Qué copiar (poco costo, buena razón)

| Idea | Por qué | Costo | Recomendación |
|---|---|---|---|
| **Postular en un toque** con el perfil completo | Las grandes dicen que casi todo se postula desde el celular y en menos de un minuto | Bajo: ya hay perfil guardado | **Sí.** Que el botón «Postular» no pida nada que ya se sabe |
| **Distintivo «Responde rápido»** | Una etiqueta de empleador que responde cambia a quién se postula | Bajo: la cifra ya existe | **Sí.** Con umbral propio, por ejemplo 80 % en 3 días, escrito en palabras |
| **Alertas por oficio y distrito** | Es lo que hace volver | Medio si es por WhatsApp | Sí, primero dentro del sitio y por correo |
| **Detectar que pasan la conversación a otro canal** | Las plataformas grandes dicen que ahí empieza la estafa | Bajo | **Sí.** Sumar a la lista de frases de estafa: pasar a otra aplicación, enlaces, «escríbame a» |
| **Favoritos privados del negocio** («volver a llamar») | Las plataformas de turnos lo usan para repetir con quien ya funcionó | Bajo | Sí, y **privado**: nadie se califica en público |
| **Preguntas de filtro cortas** | Ya hay, y cada pregunta extra cuesta postulantes | Cero | Mantener hasta 3 por aviso |

## Qué no copiar, y por qué

- **Calificar en público a quien postula.** Choca con lo decidido: la persona no
  se califica; el negocio anota hechos que solo él ve.
- **Foto de perfil como centro.** Ya está en pausa y por buenas razones.
- **Pedir el sueldo que espera, a la vista.** Baja la oferta; el aviso ya trae el sueldo.
- **Formularios largos o cuestionarios al postular.**
- **Cobrar por ver el contacto de los postulantes.** Es lo que se prometió no hacer.
- **Chat con inteligencia artificial como única vía.** EX-16: nunca es la única forma.

## Cargos y oficios: ampliar con fuentes abiertas

Hoy hay **13 oficios** en el catálogo. Es poco para la variedad de las mypes.

**De dónde sacar el catálogo sin pagar:**

- La **clasificación nacional de ocupaciones** del INEI (2015), que sigue la
  internacional. Da el código y el nombre oficial. Es la columna vertebral.
- Una **base abierta de ocupaciones de otro país** (licencia de atribución,
  verificada) con tareas y habilidades por ocupación. Sirve de punto de partida
  para las plantillas, que se adaptan y se traducen.
- Una **clasificación europea de ocupaciones y habilidades**, que se descarga
  gratis en español. **No se pudo comprobar su licencia de uso**: antes de usarla
  hay que leerla.

**Cómo entran:** por tandas, con revisión de una persona y de un abogado cuando el
oficio pide un permiso. Cada oficio nuevo lleva su código, su plantilla de aviso,
sus habilidades y, si corresponde, el documento que se pide. Todo como datos.

**Primera tanda propuesta** (la ordena el uso real de la cola de sugerencias):

| Oficio | Documento o permiso que suele pedir | Cuidado |
|---|---|---|
| Recepción y atención al público | Ninguno | — |
| Ayudante de construcción | Seguro de trabajo de riesgo | A confirmar con el abogado |
| Electricidad | Certificación o experiencia | Riesgo físico |
| Gasfitería | Experiencia | — |
| Mecánica | Experiencia | — |
| Confección y costura | Ninguno | — |
| Peluquería y barbería | Carné de sanidad o curso | — |
| Cuidado de personas | Antecedentes | **Sensible: revisión legal antes** |
| Seguridad y vigilancia | Licencia vigente de la autoridad del sector | **Se exige que la tenga: a confirmar** |
| Conducción | Licencia de conducir de la categoría | Se pide el documento |
| Repostería | Carné de sanidad | — |
| Digitación y datos | Ninguno | — |

**Segunda tanda (hecha):** barista, atención en grifo, ventas de campo, reparto a pie o en
bicicleta, jardinería y carpintería.

**Cargos del que publica** ya están ordenados en `talento-negocio.md` (los que
firman y los de apoyo). No hay más que agregar por ahora.

## Cómo diferenciarnos

Ordenadas por lo que más cuenta con menos riesgo:

1. **«Su CV, gratis».** Hoy el CV armado se ve; falta que se **descargue en PDF**
   bien diseñado y se pueda mandar por fuera. Es lo que más piden quienes no
   tienen CV, y las bolsas grandes lo cobran o lo esconden. Costo bajo, valor claro.
2. **Entrevista segura como función, no como aviso.** Ya hay zona y dirección
   tardía. Falta: compartir con alguien de confianza la hora y el lugar en un
   toque, y un «ya llegué» opcional.
3. **Documentos con vencimiento** (carné de sanidad, licencia). Ya está el aviso
   dentro del sitio; sumar el recordatorio por correo.
4. **Postular y recibir respuestas por WhatsApp.** Es el canal que ya usan.
   **No se recomienda construirla antes de saber el costo real por mensaje**, que
   no se pudo confirmar, y antes de probar con personas.
5. **Turnos por horas con «volver a llamar».** Para negocios que necesitan
   refuerzo un fin de semana. Es una línea nueva: se decide después del piloto.

Lo que **no** hace falta inventar: un puntaje de confiabilidad, un asistente de
voz, una comunidad. Se pueden probar después, si las personas lo piden.

## Lo que no se pudo comprobar

- La licencia de la clasificación europea.
- Los costos actuales de WhatsApp en el Perú.
- Si alguna de las bolsas peruanas tiene alertas por WhatsApp o funciones de
  matching hoy.
- Que los permisos de cada oficio de la tabla sean exactamente esos.

## Orden recomendado

1. Postular en un toque, «Responde rápido» y la detección de otro canal.
2. «Su CV, gratis» en PDF.
3. Primera tanda de oficios, con revisión legal de los sensibles.
4. Probar con cinco personas reales por rubro, como pide `04-experiencia.md`.
5. Decidir WhatsApp y turnos con lo que se aprenda.
