# R21 La apertura de Talento

Autor: FA
Fecha: 2026-12-17
Cumple: RF-TAL-01, RF-TAL-16, RF-TAL-28, RF-TAL-33, RF-TAL-34, RF-TAL-35, RNF-PRI-04, RNF-PRO-05
Aprobó: FE, 2026-12-17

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
a quien ya entró: para eso el equipo pausa un negocio.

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
  abrir es lo que le trae más avisos para leer, y es quien pausa un negocio.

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
4. Quien es la única persona de su negocio y pide que lo olviden puede borrar
   además la dirección de sus locales (RF-TAL-16).

**Segunda entrega, para el día de abrir:**

5. El equipo pausa un negocio que abusa y lo vuelve a activar (RF-TAL-35).
6. Un administrador abre y vuelve a cerrar Talento, por el flujo revisado
   (RF-TAL-33). Con Talento cerrado todo sigue como hoy, también las
   invitaciones, salvo el mensaje a quien no está invitado: hoy le habla solo
   al negocio y también lo lee quien busca trabajo.
7. Con Talento abierto, los buscadores pueden mostrar lo que se ve sin cuenta.
   Cerrado, no muestran nada.

Construir la segunda entrega no abre Talento. Abrir es un acto de la fundadora,
cuando se cumple «La lista para abrir».

## Lo que cumple

- **RF-TAL-33** (nuevo): cerrado o abierto, y se puede volver a cerrar.
- **RF-TAL-34** (nuevo): la privacidad y los términos, a la vista y aceptados.
- **RF-TAL-01** (cambia): la lista de invitados rige solo mientras esté cerrado.
- **RF-TAL-16** (cambia): lo olvidado sigue olvidado después de restaurar, y
  quien es la única persona de su negocio puede borrar la dirección de sus
  locales.
- **RF-TAL-35** (nuevo): el equipo pausa un negocio.
- **RF-TAL-28** (cambia): en la app, la lista rige también solo mientras esté
  cerrado.
- **RNF-PRI-04**: el inventario dice que los datos viven en São Paulo y qué sale
  del país.
- **RNF-PRO-05**: abrir, cerrar y volver a olvidar van por un flujo revisado,
  nunca a mano en la base.

## Fuera de alcance

La propuesta del primer lanzamiento juntaba diez puntos en esta ronda. Se
comprobaron en `main` el 17-dic-2026. Entran tres (el inventario, volver a
olvidar y quitar la lista), que van con lo que la lista no nombraba: las
páginas legales, los buscadores, pausar un negocio y la dirección del local.
Las salidas de esta tabla se decidieron el 17-dic-2026 («Aclaraciones»).

| Punto | Cómo está | Qué se decidió |
|---|---|---|
| Sacar Zod de la web (una librería que revisa formatos y es más de un tercio de lo que baja el celular) | Sin hacer. La web pesa 892 KiB de un techo de 902 (medido el 16-dic) | Su propia ronda, como se decidió el 10-dic. **Antes de abrir**, y conviene ya: quedan unos 10 KiB, y R8, R12, R18, R19 y R20 aún suman pantallas |
| Reclamar un RUC que otro registró primero | Sin hacer | Su propia ronda, como se decidió el 9-dic. **Antes de abrir al público**; en las tandas se atiende fuera del sistema. (Cambio del 20-dic-2026, a aprobar por la fundadora: al abrir, el equipo lo resuelve a mano con el pedido guardado en una cola, y pasa a plazos automáticos si pasan de unas 20 solicitudes al mes; la cola sigue sin ronda. Vea R10, «Fuera de alcance».) |
| Partir en partes la tabla de lecturas de postulaciones | Sin hacer | **Espera.** Con 1 000 negocios que leen 5 al día son unos 5,5 millones de filas en tres años; con 100 000, unos 550 millones. Se planea antes de 20 millones |
| Puerta: revisar de qué dirección llega cada cambio | **Ya está**: el servidor rechaza lo que no viene de Talento | Fuera |
| Puerta: guardar en el borde lo público y cambiar su secreto sin cortes | Sin hacer | **Espera.** Guardar en el borde, cuando las llamadas del mes pasen de la mitad de lo que incluye el plan. Hoy, cambiar el secreto deja Talento cortado mientras se cambia en los dos lados |
| Seguridad por fila en las tablas de control con datos de un negocio | Sin decidir. Las cuida la prueba de salida | **Espera.** No por ahora |
| Inventario de datos personales | Solo tiene la fila del padrón | **Entra** |
| Volver a olvidar tras restaurar | La lista de olvidados está solo dentro de la base | **Entra** |
| La revisión del RUC a gran escala | Revisa 200 negocios por hora: alcanza para unos 4 800 con avisos a la vista | **Espera.** Se cambia al llegar a 3 000 |
| Freno por IP que no es común a todo el sistema | La puerta ya frena por IP todo lo que se pide al servidor, y la base topa los reportes por aviso y por cuenta | **Espera** |
| Quitar la lista de invitados | Sin hacer | **Entra**, como abrir y cerrar |

Tampoco es de esta ronda confirmar el celular: se abre sin eso.

Antes de abrir hace falta además, y no es de esta ronda:

- Una ronda propia que frene las frases que discriminan, alerte cuando un aviso
  o un chat hable de pagar y haga leer antes de publicar todo aviso con viaje o
  alojamiento.
- R8, avisar a quien postuló cuando se cierra un aviso (9 de 42 tareas), antes
  de abrir al público, no antes de las tandas.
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
- El equipo pausa un negocio y sus avisos salen de la vista, y los vuelve a
  activar.
- La única persona de un negocio pide que la olviden, borra la dirección y esta
  ya no se lee en ningún lado.
- El inventario está escrito y su comprobación pasa.
- En las pruebas, abrir deja entrar a una cuenta no invitada y volver a cerrar
  frena a la siguiente.

## Dudas

Ninguna.

## Aclaraciones

- ¿Qué textos legales deben estar listos antes de la primera persona de fuera
  del equipo? Todos los básicos: aviso de privacidad, términos para la persona
  y para el negocio, consentimiento, banco inscrito y saber avisar una fuga en
  48 horas. Se descartó empezar solo con privacidad, consentimiento y banco.
  FE, 2026-12-17.
- ¿El abogado ya entregó los textos? Sí. Todavía no están en el repositorio y
  se cargan en la primera entrega. FE, 2026-12-17.
- ¿Se construye pausar un negocio antes de abrir? Sí, en esta ronda. FE,
  2026-12-17.
- ¿Van antes de abrir el freno a las frases que discriminan, la alerta de pagos
  y la lectura de avisos con viaje o alojamiento? Sí, las tres, en una ronda
  propia antes de abrir al público. FE, 2026-12-17.
- ¿Se abre sin confirmar el celular? Sí. Sale de «La lista para abrir» hasta
  que un abuso lo justifique. FE, 2026-12-17.
- ¿La ronda es corta o lleva los diez puntos? Corta; sacar Zod y el reclamo del
  RUC van en rondas propias. FE, 2026-12-17.
- ¿Por tandas o de una vez? Por tandas, con la invitación que ya existe. FE,
  2026-12-17.
- ¿R8 va antes de abrir? Antes de abrir al público, sin frenar las tandas. FE,
  2026-12-17.
- ¿Basta recuperar la base como estaba hasta un día antes? Sí, con la
  recuperación ensayada; al minuto desde la primera venta. FE, 2026-12-17.
- ¿Salen de «La lista para abrir» las mejoras que solo importan con miles de
  negocios? Sí, cada una con su señal para hacerla. FE, 2026-12-17.
- ¿Se puede borrar la dirección del local de quien pide que lo olviden? Sí, en
  esta ronda. FE, 2026-12-17.
- ¿Se pone la seguridad por fila en los reportes y las revisiones del equipo
  antes de abrir? No por ahora: las sigue cuidando una prueba. FE, 2026-12-17.
