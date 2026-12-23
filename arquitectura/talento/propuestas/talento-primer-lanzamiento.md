# Talento: el primer lanzamiento

Estado: **propuesta para decisión de la fundadora**. Fecha: 11-dic-2026.
La escribió una sesión de Claude Code, a pedido del equipo.

## Para qué

Hoy hay nueve planes con tareas pendientes entre Talento y el sistema (uno,
R14, en pausa), y se planea más rápido de lo que se construye: el
11-dic-2026 entraron a `main` 115 tareas nuevas y se terminaron 18. Esta
propuesta separa, de todo lo planeado, lo que hace falta para abrir Talento,
en dos hitos, y lo que puede esperar. No reemplaza «La lista para abrir» de
[talento.md](talento.md): la ordena por tareas y le pone camino.

Los números salen de las casillas de cada `tareas.md` en `main` el
11-dic-2026.

## Los dos hitos

1. **El ensayo cerrado.** Talento corre en su propia base, por el camino de
   producción, en talento.coddvisor.com (decidido el 14-dic-2026, sin dirección
   provisional; la publicación real es A10), y solo entran las cuentas invitadas, al principio las del
   equipo. Ahí se hace el ensayo de salida con cinco dueños y cinco
   personas ([talento-ensayo-de-salida.md](talento-ensayo-de-salida.md)).
2. **Abrir al público.** Se cumple toda «La lista para abrir», se quita la
   lista de invitados. La maqueta sale de talento.coddvisor.com en R9 (decidido el
   14-dic-2026; sigue publicada hasta la primera publicación real, A10).

## Hito 1: el ensayo cerrado

### Lo que se construye (140 tareas planeadas, una nueva: T48)

| Ronda | Solicitudes | Tareas que faltan | Por qué es imprescindible |
|---|---|---|---|
| R10 Cimientos de la base | 3, 4 y 6 | 13 | La solicitud 4 de R9 migra la primera base real y espera estas tres |
| R9 La base de Talento | 2, 3, 4 y 5 | 41 | La cola en la base, el padrón de SUNAT real, Talento alojado y la comprobación (T49, antes T48). Cubre HAB-01 (T45) y HAB-06 salvo el inventario completo (T33 a T35 y T42) |
| R12 La web con el diseño aprobado | 1 a 7 (ocho, con 6a y 6b) | 86 | El ensayo mide si las personas entienden lo que se va a abrir. Ensayar con otro diseño obliga a repetirlo |

**Por decidir:** R12 antes del ensayo es una recomendación, no algo escrito.
Sin R12, el ensayo podría hacerse antes con la web de hoy, pero sus resultados
valdrían para un diseño que no se va a abrir. Vea «Otra opción: el camino
corto», abajo.

### Lo que no es código (lo hace un administrador o la fundadora)

Esto es lo que más tarda y no depende de las sesiones. Conviene empezarlo
ya, a la par del código:

- **Lo legal (D1 y D3).** El abogado entrega el aviso de privacidad y el
  texto de consentimiento, y el banco de postulantes queda inscrito en el
  Registro Nacional de Protección de Datos Personales. Sin esto, el ensayo
  con personas reales no se hace.
- **Los pasos A1 a A7 del plan de R9**: crear el proyecto de la base de
  Talento (creado el 14-dic-2026 en São Paulo; desde el 15-dic-2026 va a la
  organización Pro «Coddvisor», unos USD 10 al mes, por decisión de la fundadora;
  transferido el 15-dic-2026, según la fundadora), el cliente de Google, con
  talento.coddvisor.com como origen, y las llaves, fuera del repositorio. La
  dirección provisional ya no hace falta.
- **Quién atiende la cola del equipo**, con su segundo paso (D4).
- **Los participantes**: cinco dueños con RUC y cinco personas que buscan
  trabajo, y el aparato de referencia (RNF-POR-01).

## Hito 2: abrir al público

### Lo planeado (38 tareas)

| Ronda | Solicitudes | Tareas que faltan | Por qué |
|---|---|---|---|
| R8 Cerrar un aviso | 2 a 5 | 33 | Que quien postuló sepa cuándo y por qué se cerró el aviso. Decidido el 17-dic-2026: va antes de abrir al público, sin frenar las tandas (vea «Lo que decide la fundadora»). (Cambio del 22-dic-2026, papel al día: antes decía que «La lista para abrir» no la nombraba y que lo decidía la fundadora.) |
| R10 Cimientos de la base | 5 y 7 | 5 | Lo vencido no pesa y lo que RF-TAL ya dice, con su prueba |

### Lo que falta planear (una ronda de apertura)

(Nota del 22-dic-2026, papel al día: desde el 17-dic-2026 esta ronda es R21,
y cada punto de abajo tiene su salida en
`../rondas/r21-la-apertura/especificacion.md`, «Fuera de alcance»: entra en
R21, va en su propia ronda o espera su señal.)

Estos puntos de «La lista para abrir», y los que el plan de R9 deja para
antes de abrir, no están en ninguna ronda. Se propone juntarlos en una sola
ronda, la de apertura, con su especificación:

- Sacar Zod de la web real. Es R23 (`../rondas/r23-la-web-sin-zod/`): la web
  pasa de 905,6 a 516,1 KiB (medido el 20-dic-2026) y el techo, a 570. Los 300
  de EX-20 quedan como meta sin fecha. (Cambio del 20-dic-2026: antes decía que
  con esto se llegaba a 300.)
- El camino para que el dueño real de un RUC lo reclame si otro lo registró
  primero. (Cambio del 20-dic-2026: es R27, `../rondas/r27-reclamo-del-ruc/`;
  ya tiene su especificación, a aprobar por la fundadora, y antes no estaba en
  ninguna ronda.)
- La partición de `postulacion_vista`.
- Lo que falta de la puerta `coddvisor-talento` (`../../modulos/empleo.md`)
  después de R9: la caché del borde para lo público y rotar el secreto con
  dos valores vigentes a la vez. Hay que confirmar si R9 cubre la revisión
  del `Origin`.
- Decidir si las tablas de control con datos de un negocio llevan seguridad
  por fila o cambian de clase.
- El inventario completo de dónde quedan los datos de una persona.
- RNF-SEG-04: volver a olvidar después de restaurar. La restauración ya la
  ensaya R9 (T44 y T49).
- La escala de la revisión del RUC: con cien mil negocios, una sola consulta
  por conjunto en vez de lotes de mil (plan de R9, «Riesgos»).
- El freno por IP de los reportes, que hoy vive en cada copia del motor y no
  es global (plan de R9, «Riesgos»).
- Quitar la lista de invitados.

### Lo que no es código

- El ensayo de salida pasado: al menos 4 de 5 de cada lado.
- Lo que el abogado confirma de R3, R4, R5, R6 y R10 («La lista para
  abrir», «Lo legal»), RNF-PRI-02 con su ensayo de 48 horas y el protocolo
  de trata, y RNF-PRI-04 con su constancia.
- DMARC y el proveedor de WhatsApp o SMS para confirmar el celular.
- Abrir Talento al Nuevo RUS: la fundadora lo decidió el 11-dic-2026
  (`../../brujula/11-producto-olas.md`, sección 11.4), pero falta el
  cambio de L4 con la revisión de un abogado laboral. Cambia quién puede
  publicar desde el primer día.

## Lo que espera hasta después de abrir (39 tareas)

| Qué | Tareas | Por qué puede esperar |
|---|---|---|
| R13, solicitudes 2 a 4 (el contador, las cifras y las pantallas del panel) | 20 | La cola del equipo ya funciona con el rol de revisor de la solicitud 1. Las cifras sirven cuando haya visitas reales |
| El acceso entre sistemas | 19 | Sirve cuando el sistema de gestión y Talento estén los dos al aire |

R14, la Ficha RUC, está en pausa desde el 11-dic-2026: la Ficha volvió a
ser opcional (RNF-SEG-07). No entra en este camino ni en esta cuenta.

## El orden, en tres carriles a la par

| Carril | Qué | Orden |
|---|---|---|
| A. La base | R10 y R9 | R10 3, 4 y 6, una tras otra (cada una trae su migración). R9 2 y 3 avanzan a la par y se unen en orden de migraciones. Después R9 4 y 5. Por último R10 5 y 7, y después R8 2 a 5, que esperan las solicitudes 1 a 6 de R10 |
| B. La web | R12 | Sus ocho solicitudes, en el orden de su plan: la 1 y la 2 pueden ir a la vez, las demás una por una. Puede empezar hoy: no espera a la base |
| C. Lo de fuera | El abogado, el registro, el proyecto de la base, la cola y los participantes | Empezar ya. Es lo más largo y no lo acortan las sesiones |

Mientras dure el primer lanzamiento, se propone no abrir planes nuevos de
Talento salvo la ronda de apertura, y que las rondas de la tabla «Lo que
espera» no tomen sesiones.

## En números

| | Tareas que faltan |
|---|---|
| Hito 1, el ensayo cerrado | 140 |
| Hito 2, abrir (lo planeado) | 38, más R21, la ronda de apertura: su primera entrega, de 107 tareas, se planeó el 22-dic-2026; la segunda, todavía no |
| **Total para abrir** | **178, más R21** |
| Espera hasta después de abrir | 39 (y R14, en pausa, con 21) |

(Cambio del 22-dic-2026, papel al día: el total decía 177, la suma del
11-dic-2026. El 15-dic-2026 el hito 1 sumó T48 de R9 y pasó a 140, y el total
no se puso al día. El 22-dic-2026 van 123 hechas de esas 178. La ronda de
apertura decía «por planear»: es R21, con su primera entrega planeada.)

De las 295 tareas que faltaban en todo el repositorio el 11-dic-2026, 177
son de este camino. Las 58 del sistema de gestión (la semana del negocio y
primeros pasos y avisos) son de otro producto y no entran en esta cuenta.

## Otra opción: el camino corto (cambio del 11-dic-2026)

Se pidió tener Talento disponible lo antes posible, con lo básico, y sumar
lo demás después. El camino corto lo logra con **54 tareas** en vez de 140
antes del ensayo:

| Ronda | Solicitudes | Tareas que faltan |
|---|---|---|
| R10 Cimientos de la base | 3, 4 y 6 | 13 |
| R9 La base de Talento | 2, 3, 4 y 5 | 41 |

Con eso, Talento corre de verdad en su base, con la web real de hoy:
publicar, postular, responder, la entrevista y la conversación. Lo demás
llega como actualizaciones, cada una publicada al unirse:

1. **El ensayo cerrado** con la web de hoy, apenas estén las 54 tareas y lo
   que no es código del hito 1 (lo legal, los pasos A1 a A7, quién atiende
   la cola y los participantes).
2. **Abrir de a poco con la lista de invitados de R9.** Pasado el ensayo
   (al menos 4 de 5 de cada lado), se invita a más negocios y personas, por
   tandas, por el mismo flujo revisado (T40 y T43). R9 está pensada para las
   diez cuentas del ensayo: ampliarla lo decide la fundadora, y decide
   también qué parte de lo legal de «La lista para abrir» hace falta antes
   (las condiciones de los negocios con su cláusula de encargo, el banco de
   verificación inscrito y el consentimiento confirmado por el abogado, que
   hoy es la versión 1, de prueba).
3. **Las actualizaciones, en este orden:** R12 (el diseño aprobado), que va
   a la par desde hoy porque no espera a la base; R10 5 y 7; después R8
   (avisar a quien postuló cuando cierra el aviso), que espera las
   solicitudes 1 a 6 de R10; y la ronda de apertura.
4. **Abrir del todo**, sin lista, cuando se cumple «La lista para abrir».

(Cambio del 22-dic-2026, papel al día.) El código del camino corto está
unido: 52 de sus 54 tareas, y faltan T46 y T49 de R9, que son comprobaciones
en la base real. Para el primer tiempo del ensayo, con las cuentas del equipo
(`talento-ensayo-de-salida.md`, «Cuándo se hace»), faltaba además un paso de un
administrador, hecho el 23-dic-2026: los dos secretos del padrón (A2 de R9).
Con ellos, «Padrón de la SUNAT» cargó ese día por primera vez y un negocio ya
puede publicar (`talento-ensayo-de-salida.md`, «La base», paso 2). Para la
primera persona de fuera del equipo se sumaron dos condiciones después de
escribir esta lista:
la primera entrega de R21, decidida el 17-dic-2026
(`../rondas/r21-la-apertura/`), y la copia de cada noche con el
plan Team de GitHub, decidida el 21-dic-2026 (`talento.md`, «Lo que se decidió
el 21 de diciembre de 2026: la apertura, primera entrega (R21)», punto 1). El
punto 1 de arriba se lee con ellas.

**Esto cambia una decisión de la fundadora.** El 9-dic-2026 descartó
abrir con el diseño de hoy y cambiarlo después, porque «los primeros
negocios aprenderían una pantalla y la verían cambiar» ([talento.md](talento.md),
«la web real con el diseño aprobado (R12)», punto 1). Esa misma decisión
dice cuándo se rompe: «si la ronda se alarga tanto que retrasa la apertura
más que lo legal». El camino corto solo conviene en ese caso: si R12 va a
tardar más que el abogado y el registro. Si la fundadora lo elige, se anota
en `talento.md` con su fecha.

Lo que no cambia: lo legal sigue siendo la puerta. Ninguna persona real
entra, ni con invitación, sin el aviso de privacidad, el consentimiento y el
banco de postulantes inscrito.

| | El camino de arriba | El camino corto |
|---|---|---|
| Tareas antes del ensayo | 140 | 54 |
| Con qué web se ensaya | La del diseño aprobado (R12) | La de hoy |
| Lo que se gana | El ensayo mide lo que se va a abrir | Talento real semanas antes, y las mejoras llegan con gente ya usándolo |
| Lo que se paga | Más tiempo antes de la primera persona real | Parte del ensayo puede repetirse cuando llegue R12, con otras personas (quien ya lo vio no cuenta dos veces), y los invitados ven un diseño que después cambia, que es lo que la fundadora quiso evitar el 9-dic-2026 |

El carril B (R12) sigue a la par en los dos caminos. Lo que cambia es si el
ensayo lo espera o no.

## Lo que decide la fundadora

- [ ] Los dos hitos y esta lista como el camino del primer lanzamiento.
- [x] El camino de arriba (R12 antes del ensayo) o el camino corto (R12
      después, como actualización). Se pidió el camino corto. Elegirlo
      cambia el punto 1 de la decisión del 9-dic-2026 sobre R12, y conviene
      si R12 va a tardar más que lo legal. **Elegido el camino corto el
      12-dic-2026**, con lo legal ya listo y la base en un proyecto aparte (desde el 15-dic-2026, en la organización Pro)
      ([talento.md](talento.md), decisión del 12-dic-2026). (Nota del
      22-dic-2026, papel al día: lo legal no tiene constancia en el
      repositorio. El abogado ya entregó los textos, según lo anotado el
      17-dic-2026, y entran con la primera entrega de R21
      (`../rondas/r21-la-apertura/especificacion.md`, «Aclaraciones»). Del
      banco de postulantes inscrito no hay anotación, y la guía
      `../../propuestas/banco-de-datos-personales.md` no lo cuenta entre sus
      cinco bancos. Lo decidido el 14-dic-2026 (con lo que se confirmó el
      15), el 17 y el 21-dic-2026, más RF-TAL-34, los siguen pidiendo antes
      de la primera persona de fuera del equipo. Lo acredita un administrador
      con una nota fechada en `talento.md`, sin subir documentos privados.)
- [x] Si el camino corto: ampliar la lista de invitados por tandas después
      del ensayo, antes de abrir del todo. Decidido el 17-dic-2026: se abre
      por tandas, con la invitación que ya existe, y antes de la primera
      persona de fuera del equipo están todos los textos básicos y el banco
      inscrito ([talento.md](talento.md), «la apertura (R21)», puntos 1 y 6;
      `../rondas/r21-la-apertura/especificacion.md`, «Aclaraciones»).
- [x] R8 antes de abrir. Decidido el 17-dic-2026: antes de abrir al público,
      sin frenar las tandas ([talento.md](talento.md), «la apertura (R21)»,
      punto 7).
- [x] La ronda de apertura, con los diez puntos que no tienen plan. Decidido
      el 17-dic-2026: es R21 (`../rondas/r21-la-apertura/`). Es corta: Zod y
      el reclamo del RUC van aparte (R23 y R27), y cinco puntos salen de la
      lista, cada uno con su señal ([talento.md](talento.md), «la apertura
      (R21)», puntos 5 y 9).
- [ ] No abrir planes nuevos de Talento hasta abrir, salvo la de apertura.
