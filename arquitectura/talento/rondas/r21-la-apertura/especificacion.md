# R21 La apertura de Talento

Autor: FA
Fecha: 2026-12-17
Cumple: RF-TAL-01, RF-TAL-16, RF-TAL-28, RF-TAL-33, RF-TAL-34, RNF-PRI-04, RNF-PRO-05

## Para qué

Hoy Talento corre cerrado: solo entra quien un administrador invita. Quitar esa
lista no alcanza para abrir. Falta que lo legal se pueda leer y aceptar, que
los buscadores encuentren los avisos, que a quien se olvidó no vuelva al
restaurar una copia, y poder dejar de recibir cuentas nuevas si algo sale mal.

Ejemplo: Rosa le pasa a Luis el enlace de su aviso para ayudante de panadería.
Hoy Luis entra con Google y lee que solo pueden entrar los negocios invitados.
Con esta ronda, cuando la fundadora abre, Luis lee el aviso de privacidad,
entra, acepta los términos y postula. Si esa semana aparece un abuso, se vuelve
a cerrar: nadie nuevo entra, y Rosa y Luis siguen como estaban. Cerrar no frena
a quien ya entró (vea la duda 2).

El camino y su porqué: `../../propuestas/talento-primer-lanzamiento.md`, «Lo
que falta planear», y `../../propuestas/talento.md`, «La lista para abrir». Lo
legal que se publica: `../../propuestas/talento-terminos-privacidad-y-libro.md`.

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 4, la red (Talento trae negocios y personas), y la 3, la confianza |
| 2. Cuánto gana | No la ayuda por sí sola. Es condición de ley y de confianza para que entre gente de fuera |
| 3. Costo en Básico | La base de Talento, unos USD 10 al mes, ya se paga. Abrir no suma un costo fijo. Lo que crece con cada negocio es la persona que lee su primer aviso [HIPÓTESIS: sin medir] |
| 4. Sin que nadie explique | Una casilla y un texto corto. Se comprueba en el ensayo |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | Nada nuevo |
| 8. Qué ve otro negocio | Nada |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: cerrado o abierto, y las versiones de los textos, son datos con fecha |
| 11. Bonito y rápido | Dos páginas de texto. No pueden sumar peso a las demás (RF-TAL-27) |
| 12. Asusta o promete | No |
| 13. Trae o retiene | Talento es uno de los canales de llegada |

## Quién lo usa

- Cualquier persona o negocio que llega a Talento, el día que se abra.
- El administrador del repositorio, que abre, cierra e invita.
- Quien restaura una copia de la base, cuando haga falta.
- La persona del equipo que lee el primer aviso de cada negocio (RF-TAL-06):
  abrir es lo que le trae más avisos para leer.

## Lo que hace

La ronda va en dos entregas.

**Primera entrega, antes de la primera persona de fuera del equipo:**

1. Talento publica su aviso de privacidad y sus términos, y nadie postula ni
   publica sin haber aceptado los términos vigentes (RF-TAL-34).
2. Queda escrito el inventario de dónde están los datos de una persona: cada
   lugar, para qué, cuánto tiempo y en qué país, con quién de fuera los recibe.
   Si se guarda un dato personal nuevo y el inventario no lo dice, la
   verificación falla.
3. Restaurar una copia vuelve a olvidar a quien pidió que lo olvidaran, antes
   de que alguien entre (RF-TAL-16). Se ensaya una vez.

**Segunda entrega, para el día de abrir:**

4. Un administrador abre y vuelve a cerrar Talento, por el flujo revisado
   (RF-TAL-33). Con Talento cerrado todo sigue como hoy, también las
   invitaciones, salvo el mensaje a quien no está invitado: hoy le habla solo
   al negocio y también lo lee quien busca trabajo.
5. Con Talento abierto, los buscadores pueden mostrar lo que se ve sin cuenta.
   Cerrado, no muestran nada.

Construir la segunda entrega no abre Talento. Abrir es un acto de la fundadora,
cuando se cumple «La lista para abrir».

## Lo que cumple

- **RF-TAL-33** (nuevo): cerrado o abierto, y se puede volver a cerrar.
- **RF-TAL-34** (nuevo): la privacidad y los términos, a la vista y aceptados.
- **RF-TAL-01** (cambia): la lista de invitados rige solo mientras esté cerrado.
- **RF-TAL-16** (cambia): lo olvidado sigue olvidado después de restaurar.
- **RF-TAL-28** (cambia): en la app, la lista rige también solo mientras esté
  cerrado.
- **RNF-PRI-04**: el inventario dice que los datos viven en São Paulo y qué sale
  del país.
- **RNF-PRO-05**: abrir, cerrar y volver a olvidar van por un flujo revisado,
  nunca a mano en la base.

## Fuera de alcance

La propuesta del primer lanzamiento juntaba diez puntos en esta ronda. Se
comprobaron en `main` el 17-dic-2026. Entran tres (el inventario, volver a
olvidar y quitar la lista), que van con dos cosas que la lista no nombraba: las
páginas legales y los buscadores. Las salidas de esta tabla son una
recomendación: faltan las respuestas de «Dudas».

| Punto | Cómo está | Qué se propone |
|---|---|---|
| Sacar Zod de la web (una librería que revisa formatos y es más de un tercio de lo que baja el celular) | Sin hacer. La web pesa 892 KiB de un techo de 902 (medido el 16-dic) | Su propia ronda, como se decidió el 10-dic. **Antes de abrir**, y conviene ya: quedan unos 10 KiB, y R8, R12, R18, R19 y R20 aún suman pantallas |
| Reclamar un RUC que otro registró primero | Sin hacer | Su propia ronda, como se decidió el 9-dic. **Antes de abrir al público**; en las tandas se atiende fuera del sistema |
| Partir en partes la tabla de lecturas de postulaciones | Sin hacer | **Espera.** Con 1 000 negocios que leen 5 al día son unos 5,5 millones de filas en tres años; con 100 000, unos 550 millones. Se planea antes de 20 millones |
| Puerta: revisar de qué dirección llega cada cambio | **Ya está**: el servidor rechaza lo que no viene de Talento | Fuera |
| Puerta: guardar en el borde lo público y cambiar su secreto sin cortes | Sin hacer | **Espera.** Guardar en el borde, cuando las llamadas del mes pasen de la mitad de lo que incluye el plan. Hoy, cambiar el secreto deja Talento cortado mientras se cambia en los dos lados |
| Seguridad por fila en las tablas de control con datos de un negocio | Sin decidir. Las cuida la prueba de salida | **Espera**, con su decisión en «Dudas» |
| Inventario de datos personales | Solo tiene la fila del padrón | **Entra** |
| Volver a olvidar tras restaurar | La lista de olvidados está solo dentro de la base | **Entra** |
| La revisión del RUC a gran escala | Revisa 200 negocios por hora: alcanza para unos 4 800 con avisos a la vista | **Espera.** Se cambia al llegar a 3 000 |
| Freno por IP que no es común a todo el sistema | La puerta ya frena por IP todo lo que se pide al servidor, y la base topa los reportes por aviso y por cuenta | **Espera** |
| Quitar la lista de invitados | Sin hacer | **Entra**, como abrir y cerrar |

Antes de abrir hace falta además, y no es de esta ronda:

- Terminar R9 (45 de 49 tareas) y R12, el diseño aprobado (38 de 86).
- La primera entrega de R19, el enlace del aviso, y la lista de requisitos de
  R18 revisada por el abogado.
- El ensayo de salida pasado, 4 de 5 de cada lado.
- Lo legal que confirma el abogado, el banco inscrito, el protocolo de fugas y
  trata, DMARC y quién atiende la cola.
- La razón social, el RUC y el domicilio en la hoja del libro de reclamaciones,
  que la ley pide (el 30-nov estaban vacíos).

Tampoco entran: abrir por país o por rubro, una lista de espera o un formulario
para pedir invitación, y abrir al Nuevo RUS (pide su cambio de requerimiento
con un abogado laboral).

## Terminado cuando

- Con Talento cerrado, una cuenta invitada entra como hoy, una no invitada no, y
  ningún buscador lo muestra.
- Las páginas de privacidad y términos se leen sin cuenta, con los textos del
  abogado, y nadie postula ni publica sin haber aceptado los vigentes.
- Se restauró una copia en una base de ensayo y la persona olvidada después de
  la copia quedó olvidada otra vez.
- El inventario está escrito y su comprobación pasa.
- En las pruebas, abrir deja entrar a una cuenta no invitada y volver a cerrar
  frena a la siguiente.

## Dudas

En orden de importancia. Cada recomendación espera la respuesta de la
fundadora.

**1.** [NECESITA ACLARACIÓN: ¿están ya los textos del abogado y cuáles hacen
falta antes de que entre la primera persona de fuera del equipo? El 12-dic se
anotó «lo legal de D1 está listo» y los planes de R9 del 14 y 15-dic dicen que
todavía se espera.]

| Opción | Se gana | Se paga |
|---|---|---|
| A. Antes de la primera persona de fuera: aviso de privacidad, términos para la persona y para el negocio (con su promesa de cuidar los datos de quien postula), el texto de consentimiento confirmado, el banco de datos inscrito y saber avisar una fuga en 48 horas (recomendada) | Nadie entra sin lo que protege a esa persona y a Coddvisor | La primera tanda espera al abogado |
| B. Antes de la primera persona de fuera solo aviso de privacidad, consentimiento y banco; los términos, antes de abrir al público | Las tandas empiezan antes | Los negocios invitados publican sin haber prometido por escrito cómo cuidan esos datos. Obliga a cambiar RF-TAL-34 |

**2.** [NECESITA ACLARACIÓN: hoy, si un negocio abusa, el equipo puede retirar
un aviso reportado, pero no impedir que ese negocio publique otro. Con la lista
de invitados casi no importa; abierto, sí. ¿Se construye pausar un negocio
antes de abrir? El protocolo contra la trata lo pide.]

| Opción | Se gana | Se paga |
|---|---|---|
| A. Sí, en la segunda entrega de esta ronda: el equipo pausa un negocio, sus avisos salen de la vista y no puede publicar (recomendada) | Un abuso se corta un sábado en la noche, sin programar | La ronda crece y necesita su requerimiento |
| B. A mano, con un cambio revisado, cuando pase | No se construye nada | El abuso sigue a la vista hasta que una persona lo programe y se publique |

**3.** [NECESITA ACLARACIÓN: se decidió que un aviso con frases que
discriminan no se publica, que se avisa cuando un aviso o un chat habla de
pagar, y que el equipo lee antes de publicar todo aviso con viaje o
alojamiento. Ninguna de las tres está construida ni está en otra ronda (la
constitución de Talento dice que la primera llegaba en R9). ¿Van antes de
abrir?]

| Opción | Se gana | Se paga |
|---|---|---|
| A. Las tres, en una ronda propia antes de abrir al público (recomendada) | Lo que corta la estafa y la captación está cuando llega gente desconocida. La ley contra la discriminación alcanza también a quien difunde el aviso | Una ronda más |
| B. Abrir con la lectura del primer aviso y los reportes | Se abre antes | Desde el segundo aviso, un negocio publica sin que nadie lo lea antes |

**4.** [NECESITA ACLARACIÓN: «La lista para abrir» pide confirmar el celular
por WhatsApp o SMS, y ninguna ronda lo construye. ¿Se abre sin eso?]

| Opción | Se gana | Se paga |
|---|---|---|
| A. Sí, y sale de la lista hasta que haya un abuso que lo justifique (recomendada) | No se contrata a nadie ni se paga por mensaje | Una cuenta es un correo de Google: cuesta poco crear otra |
| B. Antes de abrir | Cada negocio tiene un número que contestó | Un proveedor que contratar, entre USD 0,18 y 0,35 por SMS a precio de lista, y otra ronda |

**5.** [NECESITA ACLARACIÓN: ¿la ronda de apertura es esta, corta, o lleva los
diez puntos?]

| Opción | Se gana | Se paga |
|---|---|---|
| A. Esta, corta, y dos rondas aparte: una para Zod y otra para el reclamo del RUC (recomendada) | Cada una se revisa y se une sola; Zod puede ir ya | Más planes, aunque se había propuesto no abrir otros |
| B. Los diez puntos en una sola ronda | Un solo plan que seguir | Mucho más que las quince tareas que se revisan bien: lo urgente espera a lo que puede esperar |

**6.** [NECESITA ACLARACIÓN: pasado el ensayo, ¿se abre por tandas o de una
vez?]

| Opción | Se gana | Se paga |
|---|---|---|
| A. Tandas, con la invitación que ya existe (recomendada) | Se aprende con pocos, y la cola del equipo no se llena de golpe. No hay que construir nada | Un administrador carga cada tanda a mano |
| B. Abrir de una vez al pasar el ensayo | Un paso menos | El primer problema les pasa a todos a la vez |
| C. Tandas con lista de espera en la web | La gente se anota sola | Otra pantalla, más datos personales y más semanas |

**7.** [NECESITA ACLARACIÓN: ¿R8, avisar a quien postuló cuando se cierra un
aviso, va antes de abrir? Le faltan 33 de 42 tareas.]

| Opción | Se gana | Se paga |
|---|---|---|
| A. Antes de abrir al público, sin frenar las tandas (recomendada) | Nadie de fuera se queda viendo «Esperando respuesta» de un puesto que ya no existe | La apertura pública espera esas tareas |
| B. Después de abrir | Se abre antes | Las primeras personas aprenden que Talento no contesta |
| C. Antes de la primera tanda | Los invitados ya lo viven completo | Las tandas se atrasan |

**8.** [NECESITA ACLARACIÓN: si la base se daña, ¿basta con recuperarla como
estaba un día antes, o antes de abrir se paga recuperarla como estaba hace
unos minutos (RNF-SEG-04)? `../../../bases/07-primer-alcance.md` lo pone como
condición para abrir Talento, y R9 dice que llega con la primera venta.]

| Opción | Se gana | Se paga |
|---|---|---|
| A. Copia diaria, más la copia propia de cada noche cuando esté hecha, con la recuperación ensayada; al minuto con la primera venta (recomendada) | No suma costo | Se puede perder hasta un día de avisos y postulaciones |
| B. Al minuto desde que se abre | Se pierden a lo más unos minutos | Unos USD 105 más al mes (documentación de Supabase, leída el 17-dic-2026) |

**9.** [NECESITA ACLARACIÓN: hay cinco mejoras que solo importan con miles de
negocios, las que la tabla de arriba deja en «Espera» (sin contar la de la
duda 11). Ninguna cambia lo que ve la primera persona. ¿Salen de «La lista
para abrir»?]

| Opción | Se gana | Se paga |
|---|---|---|
| A. Sí, cada una con su señal para hacerla (recomendada) | Se abre antes y nada se construye para un tamaño que no hay | Alguien tiene que mirar esas señales cada mes |
| B. No: todo antes de abrir | Nada queda pendiente para después | Semanas de trabajo |

**10.** [NECESITA ACLARACIÓN: el dueño que trabaja desde su casa y pide
olvidar sus datos, ¿puede borrar la dirección de su local? R20 dice que hoy no
hay cómo y que se resuelve antes de abrir, y ninguna ronda lo tiene.]

| Opción | Se gana | Se paga |
|---|---|---|
| A. En la primera entrega de esta ronda (recomendada) | Se cumple lo que R20 dejó prometido | La entrega crece, y toca los locales que comparte el sistema de gestión |
| B. En la ronda que siga a R20, la que revisa las direcciones | Se resuelve junto con lo suyo | Esa ronda no está escrita: puede pasar la apertura |
| C. A mano, con un cambio revisado, cuando alguien lo pida | No se construye nada | Cada pedido toma el trabajo de una persona, con plazo de ley |

**11.** [NECESITA ACLARACIÓN: el programa ya muestra a cada negocio solo lo
suyo. En casi todas las tablas la base además lo impide, aunque el programa se
equivoque; en los reportes y las revisiones del equipo, no. ¿Se pone ese
segundo candado antes de abrir? Se anotó el 9-dic que había que decidirlo.]

| Opción | Se gana | Se paga |
|---|---|---|
| A. No por ahora: las sigue cuidando una prueba (recomendada) | Ningún cambio a la base antes de abrir. Ponerlo después no obliga a rehacer los datos | Si alguien olvida un filtro en algo nuevo, solo la prueba lo nota |
| B. Sí, antes de abrir | La base misma lo impide | Otra ronda de cambios sobre la base real |

## Aclaraciones
