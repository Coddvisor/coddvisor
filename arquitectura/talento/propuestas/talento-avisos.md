# Talento: los avisos al usuario, por la página y por correo

Estado: **decidida el 30-nov-2026**: Talento avisa **en la página y por
correo**, y **no por WhatsApp**. El prototipo trae la campana y la página de
avisos (paso 18 del `LEEME` de `prototipos/talento/`). Cambia lo que decía
[talento.md](talento.md) sobre las alertas por WhatsApp; esa página quedó
corregida en lo que toca a avisar.

(Nota del 30-dic-2026, R56: la página se llama «Novedades». Qué fila trae cada lado
lo dice RF-TAL-63. Del negocio, los mensajes y quienes esperan respuesta van en «Por
hacer», una fila por aviso, igual que en Inicio.)

## Qué avisa y qué no

Solo lo que cambia el estado de la persona o le pide hacer algo. Dos niveles:

| Nivel | Ejemplos | Por correo |
|---|---|---|
| **Para hacer** | Valorar un trabajo terminado, confirmar o disputar un cierre, responder a quien espera, el plan que vence | Sí |
| **Novedad** | Le interesa, entrevista, resultado, un mensaje, se publicó una valoración | Solo le interesa, entrevista y resultado |

Lo de «para hacer» **sigue en la campana mientras esté pendiente**, aunque ya
se haya abierto. Las novedades se marcan como leídas al abrir la página. Nunca
hay promociones.

## Cómo es cada canal

- **La página.** Siempre. Una campana en la cabecera con el número de avisos que
  piden algo o no se han abierto, y una página «Avisos» con lo de hacer arriba.
  Los avisos no se guardan: se arman del estado. Solo se guarda qué abrió cada
  cuenta.
- **El correo.** Si la persona lo pide y deja su dirección. Dice que hay una
  novedad y manda a entrar al sitio. **Sin nombres, sin detalles y sin
  enlaces**: así nadie puede copiarlo para engañar, y la persona aprende un
  único camino (escribir la dirección o abrir su marcador), no a tocar enlaces
  de correos. El texto es un dato (`avisos.correo` en `datos.js`).

## Lo que esto cuesta, y lo que no cuesta

- **Sale de la cuenta de costos.** Los avisos por WhatsApp eran el costo mayor
  por aviso publicado en los planes. Sin ellos, el margen de cada plan mejora y
  el correo cuesta casi nada. El texto de `talento.md` quedó corregido.
- **Se pierde un diferenciador.** La propuesta decía que ninguna bolsa privada
  del Perú avisaba por WhatsApp. Ya no es una razón para elegir Talento.
- **Un hueco real: la persona sin correo.** El perfil propone el correo como
  **opcional**, porque muchas personas no lo tienen. Esa persona solo recibe
  avisos si abre la página, y es justo quien menos la abre. Tres salidas, a
  decidir:
  1. Pedir el correo al postular, con una explicación clara. Cuesta algo de
     postulantes.
  2. Avisos del navegador del celular (notificaciones web), gratis y sin correo.
     Funcionan en Android si la persona los acepta; en iPhone, solo si instaló
     la página.
  3. Aceptar el hueco en la primera versión y medirlo.

## Cuidados

- **Un correo de Coddvisor no pide plata, claves ni documentos**, y lo dice.
  Es la regla que protege del engaño más común de este rubro.
- **La campana no muestra datos sensibles a quien mire por encima del hombro**:
  el correo no lleva detalles.
- **Reglas del correo:** dominio con DMARC en rechazo, y revisar si Talento
  cuenta como remitente masivo para el proveedor de correo (ver la
  investigación de seguridad técnica de Talento).
- **Para la revisión legal:** el consentimiento para el correo (Ley 29733) y si
  los correos de avisos caen bajo la ley del correo no solicitado (Ley 28493,
  no verificada). Un aviso de estado de una postulación propia no debería ser
  publicidad.

## Lo que quedó decidido y lo que falta

1. **¿Qué se hace con la persona sin correo?** Recomendación: la salida 2
   (notificaciones del navegador) junto con la 3 en la primera versión.
2. **Se quitó el botón «Escribir por WhatsApp»** del negocio a la persona, y
   con él la casilla del perfil que lo autorizaba. La conversación queda dentro
   de Talento (decidido el 30-nov-2026). Es también una defensa: la
   investigación de fraude halló que casi todas las estafas laborales sacan la
   conversación a mensajería privada. El celular de la persona ya no lo ve la
   empresa; sirve para entrar y recuperar la cuenta.
3. **Se quedan dos botones que abren WhatsApp** y los envía quien los toca, no
   Talento: «avisar a alguien de confianza» antes de una entrevista (seguridad
   de la persona) y «compartir el aviso» del negocio. No son avisos ni
   conversación de Talento.
