# R21 La apertura de Talento

Autor: FA
Fecha: 2026-12-17
Cumple: RF-TAL-01, RF-TAL-08, RF-TAL-16, RF-TAL-28, RF-TAL-31, RF-TAL-32, RF-TAL-33, RF-TAL-34, RF-TAL-35, RNF-PRI-03, RNF-PRI-04, RNF-PRI-06, RNF-PRO-05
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
| 3. Costo en Básico | La base de Talento, `coddvisor-talento-comunidad` (antes `coddvisor-talento`; el nombre cambió el 20-dic-2026), unos USD 10 al mes, ya se paga. Abrir suma un costo fijo: el plan Team de GitHub, US$ 16 al mes con 4 integrantes (US$ 4 por integrante, `../../../propuestas/copias-de-respaldo.md:9`), que enciende la copia de cada noche y guarda fuera de la base la lista de quienes pidieron que los olviden (decidido el 21-dic-2026; antes decía que abrir no sumaba un costo fijo). Lo que crece con cada negocio es la persona que lee su primer aviso [HIPÓTESIS: sin medir] |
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
   publica sin haber aceptado los términos vigentes (RF-TAL-34). Cada versión
   de cada texto es un documento entero, como lo escribió el abogado. El
   consentimiento de cada postulación pasa a ser el del abogado, como versión
   2; la versión 1 sigue diciendo lo que aceptó quien postuló con ella
   (RF-TAL-08).
2. Queda escrito el inventario de dónde están los datos de una persona: cada
   lugar, para qué, cuánto tiempo y en qué país, con quién de fuera los recibe.
   La verificación falla si el inventario no nombra una columna marcada como
   dato personal, una columna cuyo nombre lo sugiere y no dice si lo es, un
   flujo con conexión a una base real o una empresa de la lista de quién
   recibe datos, y al revés
   (RNF-PRI-06). Lo que una máquina no ve lo pregunta la lista de revisión de
   cada cambio. La lista de quién recibe datos se pone al día (RNF-PRI-03).
3. Restaurar una copia vuelve a olvidar a quien pidió que lo olvidaran, antes
   de que alguien entre (RF-TAL-16). La lista de quienes lo pidieron se guarda
   también fuera de la base, con la copia de cada noche. Lo mismo con todo
   acceso que se quitó después de la copia: quien se dio de baja, fue
   suspendida o dejó el equipo de Coddvisor no vuelve a entrar, y el negocio
   no vuelve a ver lo que una persona retiró o canceló. Se ensaya una vez.
4. Quien es la única persona de su negocio y pide que lo olviden puede borrar
   además la dirección de sus locales (RF-TAL-16): se vacían la calle, el
   distrito, el código del distrito y el nombre de cada local, y las palabras
   del enlace de sus avisos, que sigue abriendo (RF-TAL-31). El negocio queda
   sin locales y, para volver a publicar, suma uno (RF-TAL-32).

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
  Cambia el 21-dic-2026: salen del catálogo de textos como documentos con
  versión, por parte y por país.
- **RF-TAL-08**: el consentimiento del abogado entra como versión 3, con su
  texto congelado como el de toda versión. (Cambio del 23-dic-2026, FA: era la 2,
  que ahora es la de R45, `../r45-mi-perfil-como-la-maqueta/`. El abogado recibe
  la lista de lo que el perfil envía desde R45.)
- **RF-TAL-01** (cambia): la lista de invitados rige solo mientras esté cerrado.
- **RF-TAL-16** (cambia): lo olvidado sigue olvidado después de restaurar, y
  quien es la única persona de su negocio puede borrar la dirección de sus
  locales. Cambia el 21-dic-2026: dice qué se vacía, también las palabras
  del enlace de los avisos, que ninguna pantalla muestra la dirección
  guardada del local, y que restaurar no devuelve el acceso que se quitó
  después de la copia.
- **RF-TAL-31** (cambia el 21-dic-2026): la dirección del aviso pierde sus
  palabras cuando se borra la dirección del local, y el enlace sigue abriendo
  por su código.
- **RF-TAL-32** (cambia el 21-dic-2026): un negocio queda sin locales cuando su
  única persona los borra al pedir que la olviden. Quitar el último local sigue
  prohibido en todo lo demás.
- **RF-TAL-35** (nuevo): el equipo pausa un negocio.
- **RF-TAL-28** (cambia): en la app, la lista rige también solo mientras esté
  cerrado.
- **RNF-PRI-06** (nuevo, 21-dic-2026): el inventario al día, con una prueba
  que falla si dice de menos o de más en lo que la máquina comprueba, y cada
  empresa del inventario en la lista de quién recibe datos, y al revés.
- **RNF-PRI-03**: la lista de quién recibe datos, al día (sale Fly.io; entran
  GitHub y Zoho).
- **RNF-PRI-04**: el inventario dice que los datos viven en São Paulo y qué sale
  del país. Se acredita con su constancia, no con una prueba.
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
| Sacar Zod de la web (una librería que revisa formatos y es más de un tercio de lo que baja el celular) | Hecho en R23: la web pasa de 905,6 a 516,1 KiB y el techo, a 570 (medido el 20-dic-2026) | Su propia ronda, R23 (`../r23-la-web-sin-zod/`), como se decidió el 10-dic. (Cambio del 20-dic-2026: antes decía «Sin hacer», con 892 KiB de un techo de 902) |
| Reclamar un RUC que otro registró primero | Sin hacer | Su propia ronda, como se decidió el 9-dic. **Antes de abrir al público**; en las tandas se atiende fuera del sistema (Cambio del 20-dic-2026: la ronda es R27, `../r27-reclamo-del-ruc/especificacion.md`, y las tandas ya lo atienden dentro de Talento, con su cola a mano; antes, fuera del sistema) |
| Partir en partes la tabla de lecturas de postulaciones | Sin hacer | **Espera.** Con 1 000 negocios que leen 5 al día son unos 5,5 millones de filas en tres años; con 100 000, unos 550 millones. Se planea antes de 20 millones |
| Puerta: revisar de qué dirección llega cada cambio | **Ya está**: el servidor rechaza lo que no viene de Talento | Fuera |
| Puerta: guardar en el borde lo público y cambiar su secreto sin cortes | Sin hacer | **Espera.** Guardar en el borde, cuando las llamadas del mes pasen de la mitad de lo que incluye el plan. Hoy, cambiar el secreto deja Talento cortado mientras se cambia en los dos lados |
| Seguridad por fila en las tablas de control con datos de un negocio | Sin decidir. Las cuida la prueba de salida | **Espera.** No por ahora |
| Inventario de datos personales | Solo tiene la fila del padrón. La lista de quién recibe datos existe, con su prueba, pero nombra a Fly.io, que ya no se usa, y le faltan GitHub y Zoho (al 21-dic-2026) | **Entra** |
| Volver a olvidar tras restaurar | La lista de olvidados está solo dentro de la base. La copia de cada noche de Talento ya está construida (#601) y apagada (al 21-dic-2026) | **Entra** |
| La revisión del RUC a gran escala | Revisa 200 negocios por hora: alcanza para unos 4 800 con avisos a la vista | **Espera.** Se cambia al llegar a 3 000 |
| Freno por IP que no es común a todo el sistema | La puerta ya frena por IP todo lo que se pide al servidor, y la base topa los reportes por aviso y por cuenta | **Espera** |
| Quitar la lista de invitados | Sin hacer | **Entra**, como abrir y cerrar |

Tampoco es de esta ronda confirmar el celular: se abre sin eso.

Antes de abrir hace falta además, y no es de esta ronda:

- Antes de la primera persona de fuera del equipo, la copia de cada noche
  encendida con el plan Team de GitHub, que guarda también fuera de la base la
  lista de quienes pidieron que los olviden. Lo pide la decisión de la
  fundadora del 29-nov-2026 para encender copias en GitHub: sin el plan Team,
  el envío a Estados Unidos no tiene la garantía que pide la ley
  (`../../../propuestas/copias-de-respaldo.md`). Lo confirmó el 21-dic-2026
  («Aclaraciones»). Lo contrata un administrador; ninguna sesión contrata.
  Antes de encenderla, el registro abierto de Supabase Auth queda apagado
  (paso 2 de `../../../propuestas/bases-por-producto.md`): si no, cualquiera
  con la llave pública suma su correo a las cuentas, y la copia lo lleva.
- R22 (`../r22-contra-el-abuso/`), que frena las frases que discriminan, alerta
  cuando un aviso o un chat habla de pagar y hace leer antes de publicar todo
  aviso con viaje o alojamiento. (Cambio del 21-dic-2026: antes decía «una
  ronda propia», que hoy es R22.)
- R8, avisar a quien postuló cuando se cierra un aviso (9 de 42 tareas en
  `main` el 21-dic-2026), antes de abrir al público, no antes de las tandas.
- Terminar R9 (47 de 50 tareas) y R12, el diseño aprobado (51 de 86), contadas
  en `main` el 21-dic-2026. (Antes decía 45 de 49 y 38 de 86, del 17-dic-2026.)
- La lista de requisitos de R18 revisada por el abogado. (La primera entrega de
  R19, el enlace del aviso, ya está en `main` el 21-dic-2026.)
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
  abogado, y nadie postula ni publica sin haber aceptado los vigentes. El
  aviso de privacidad dice que lo olvidado sigue en las copias de cada noche
  hasta que salen, unos 57 días mientras las copias salgan cada noche y más si
  dejan de salir, y que esas copias van a GitHub, en Estados Unidos. Cada
  postulación nueva guarda el consentimiento del abogado, versión 3.
- Se restauró una copia en una base de ensayo y la persona olvidada después de
  la copia quedó olvidada otra vez; la integrante dada de baja después de la
  copia siguió de baja, el rol del equipo cerrado, cerrado, y la postulación
  retirada, retirada y vacía.
- El equipo pausa un negocio y sus avisos salen de la vista, y los vuelve a
  activar.
- La única persona de un negocio pide que la olviden y borra la dirección: la
  calle, el distrito, el código del distrito y el nombre de cada local quedan
  vacíos, y las palabras del enlace de sus avisos también, ninguna pantalla
  muestra la dirección guardada del local, y el
  negocio queda sin locales hasta que sume uno. Lo que queda se le dice antes:
  la dirección sigue en las copias de cada noche, unos 57 días mientras las
  copias salgan cada noche y más si dejan de salir, y en lo que ya se imprimió
  o se compartió fuera de Talento (el cartel de la puerta, un enlace o un
  mensaje). (Cambio del 21-dic-2026: antes decía que la dirección «ya no se lee
  en ningún lado», que las copias y lo impreso no dejan cumplir.)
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
- ¿Dónde se guarda, fuera de la base, la lista de quienes pidieron que los
  olviden? En GitHub, con la copia de cada noche, que se enciende pasando la
  organización al plan Team (US$ 16 al mes con 4 integrantes). Cumple la condición del
  29-nov-2026 para las copias en GitHub. Lo contrata un administrador; ninguna
  sesión contrata. Sin eso no se invita a nadie de fuera del equipo. Se
  descartaron GitHub gratis, que dependía de que el abogado dijera que la
  huella de la lista no es un dato personal y dejaba la copia apagada, y
  Cloudflare, que sumaba una llave más y sin comprobar si su almacén pide
  contratar. FA, 2026-12-21.
- ¿Qué se borra cuando la única persona de un negocio pide que la olviden y
  borra la dirección de sus locales? Se vacían la calle, el distrito, el código
  del distrito y el nombre de cada local, que queda eliminado con el día en que
  se olvidó. Los avisos ya cerrados guardan su distrito solo para quien postuló,
  sin mostrarlo al público, y sus enlaces siguen abriendo. El negocio queda sin
  locales y, para volver a publicar, suma uno. Se descartaron borrar también el
  distrito de los avisos, que dejaba sin abrir sus enlaces y a quien postuló
  sin saber dónde, y borrar solo la calle, porque el distrito y el nombre
  juntos pueden decir dónde vive. FA, 2026-12-21. (Corrección del
  21-dic-2026, al revisar el plan: borrar el distrito de los avisos no deja
  sin abrir sus enlaces, porque el enlace se busca solo por su código
  (`modulos/empleo/servidor/rutas.ts:88-106`). Su costo real es que quien
  postuló pierde dónde postuló, y que RF-TAL-31 dice que la dirección del
  aviso no cambia mientras el aviso exista.)
- Con ese costo bien dicho, ¿se vacían también las palabras del enlace de los
  avisos del local olvidado (`empleo.direccion_de_aviso.palabras`, que llevan
  el puesto y el distrito)? Sí: se vacían las de todo aviso del negocio. El
  enlace sigue abriendo por su código, quien postuló sigue viendo el distrito
  en su postulación, y el distrito de los avisos cerrados queda solo para
  quien postuló, nunca a la vista del público. RF-TAL-31 suma esa excepción a
  «no cambia mientras el aviso exista», con su caso. Se descartó dejarlas,
  porque la razón para dejarlas («los enlaces dejan de abrir») no era cierta.
  FA, 2026-12-21.
- Restaurar una copia devuelve también las membresías dadas de baja y los
  roles del equipo cerrados después de ella: quien recupera su membresía
  entra otra vez con Google y lee los celulares de quienes postularon. ¿Se
  cierra en esta entrega o se espera a la segunda parte, sin invitar a nadie
  de fuera hasta entonces? En esta entrega: la lista de afuera suma las bajas
  y los cierres de rol, con su tipo, su identificador y su día; restaurar los
  vuelve a aplicar antes de abrir, con el mismo núcleo que la baja de hoy;
  la comprobación de olvidos pendientes los cuenta, y el ensayo los prueba
  (RF-TAL-16). Se descartó esperar a la segunda parte, porque las tandas de
  invitados empiezan antes. FA, 2026-12-21. (Corrección del 21-dic-2026, al
  revisar el plan: la lista lleva la huella del identificador, no el
  identificador. La revisión encontró otros caminos que quitan acceso y que
  una restauración también devuelve: suspender, cambiar de rol, una
  invitación que la copia tiene pendiente, y retirar una postulación,
  cancelar una entrevista o bloquear al negocio. La misma decisión se aplica
  a todos con una sola forma: se anotan en la misma tabla, se vuelven a
  quitar con el núcleo de su puerta, y restaurar cancela las invitaciones
  pendientes (decisión 25 del plan). Un aviso que el equipo retiró después de
  la copia vuelve a la vista; no quita datos ya dados, y queda como pregunta
  a la fundadora.) (Corrección del 29-dic-2026: sí devolvía datos, porque con el
  aviso a la vista el negocio vuelve a leer a quienes postularon. La pregunta
  está respondida abajo.)
- Si el equipo retira un aviso después de la copia, al restaurar vuelve a la
  vista. ¿Se resuelve antes de abrir o se deja para la segunda entrega, con las
  pausas? Antes de abrir: el retiro se anota como los demás accesos, va en la
  lista de afuera, y restaurar lo vuelve a retirar (RF-TAL-16; decisión 26 del
  plan). Su código va en una solicitud propia, después de la 4 y antes de los
  flujos. Se descartó esperar, porque hasta entonces quien restaure tendría que
  buscar a mano los avisos retirados y ninguna comprobación le diría si se le
  pasa uno. FA, 2026-12-29.
- ¿La lista de afuera dice por qué se retiró cada aviso? No: solo que se retiró,
  y qué día. El identificador de un aviso es público, así que quien tuviera la
  lista sabría qué negocio se retiró por «cobra a quien postula» o por
  «discrimina», también si es una persona natural, y la lista no se borra. A
  cambio, después de una restauración el negocio lee que el equipo ya lo había
  retirado, sin el motivo exacto. No se le preguntó a la fundadora: va como la
  opción recomendada y se aprueba con este cambio del plan. La escribió FA el
  29-dic-2026.
- Si el equipo deja de dar por verificada la dirección de un local después de la
  copia, al restaurar vuelve a figurar como verificada y el negocio puede citar
  ahí a alguien para su primera entrevista. ¿Se suma, o queda como revisión a mano
  en la guía? Se suma, con la misma forma: se anota, va en la lista de afuera, y
  restaurar la vuelve a quitar (RF-TAL-14, RF-TAL-16; decisión 27 del plan). Va en
  la misma solicitud que los avisos retirados. FA, 2026-12-29.
- ¿Cómo se guarda cada versión de los textos del abogado? Un documento entero
  por versión, en el catálogo de textos, por parte y por país: el abogado
  revisa su texto tal como lo escribió, y probar qué aceptó un negocio en enero
  después de un cambio en marzo es abrir dos documentos. Se descartó guardarlo
  frase por frase, que copia cientos de frases en cada versión y le da al
  abogado una lista técnica para revisar. No se le preguntó a la fundadora: va
  como la opción recomendada y se aprueba con el plan. La escribió FA el
  21-dic-2026; la aprobó FA el 22-dic-2026, con el plan.
- Modo cambio, 21-dic-2026, al planear la primera entrega. Qué cambió:
  «Cumple» suma RF-TAL-08, RF-TAL-31, RF-TAL-32, RNF-PRI-03 y RNF-PRI-06; el
  punto 1 nombra el consentimiento del abogado como versión 2; el punto 2 dice
  lo que comprueba la máquina; los puntos 3 y 4 dicen dónde vive la lista de
  olvidados, que restaurar no devuelve el acceso quitado después de la copia,
  y qué se vacía del local, también el código del distrito y las palabras del
  enlace de sus avisos; «Antes de abrir» suma la copia de cada noche con el
  plan Team; «Terminado cuando» deja de prometer que la dirección no se lee
  en ningún lado, dice cuánto siguen las copias como de verdad se destruyen y
  suma la baja al ensayo de restaurar; RF-TAL-16 suma lo que el plan hace y no
  estaba escrito (borrar la dirección pide haber pedido antes el olvido; se
  cancelan las invitaciones pendientes y las citas en el local; se vacían las
  palabras del enlace de los avisos; el local olvidado entra en la lista y se
  vuelve a olvidar; volver a olvidar cierra el rol del equipo; restaurar
  vuelve a quitar todo acceso que se quitó después de la copia, cancela las
  invitaciones pendientes y cierra las sesiones); RF-TAL-31 suma la
  excepción de las palabras, con su
  caso (las dos respuestas de FA del 21-dic-2026, arriba); y se pusieron al
  día, con su día, el nombre de la base, el costo fijo de abrir (con 4
  integrantes) y las cifras de R8, R9, R12, R19 y R22 (la fila de Zod la
  cambió igual #590, R23, unida el 22-dic-2026). Por qué: el inventario no tenía un requerimiento que su prueba
  pudiera nombrar, porque RNF-PRI-04 se acredita con constancia; el
  consentimiento estaba entre los textos básicos sin un punto que lo nombrara;
  borrar la dirección deja al negocio sin locales, que RF-TAL-32 no permitía;
  vaciar las palabras del enlace cambia la dirección del aviso, que RF-TAL-31
  no permitía; una restauración devolvía el acceso que se quitó después de
  la copia; y
  las copias de cada noche (#601, unida el 21-dic-2026, después de esta
  especificación) guardan lo olvidado unos 57 días mientras salgan cada
  noche. La escribió FA el 21-dic-2026; la aprobó FA el 22-dic-2026, con el
  plan.
- Modo cambio, 22-dic-2026, al implementar T14. Qué cambió: la regla de la
  marca por el nombre (fila 17 del plan) señaló dos columnas que el plan no
  tenía, `empleo.aviso_opcion.sueldo` y `empleo.opcion_publicada.sueldo`. T13
  se amplía: una migración de Talento les pone `[no personal]` y la prueba de
  la cara pública exige la misma marca a la copia y a su origen; T14 dice
  que, si vuelve a pasar, se amplía T13 en modo cambio; la fila 18 y las
  decisiones 12 y 22 del plan lo dicen. El punto 2 dice, como RNF-PRI-06, que
  falla una columna cuyo nombre sugiere un dato de una persona y no dice si
  lo es. Por qué: el sueldo de un aviso es la oferta del negocio para el
  puesto, se publica y no dice lo que cobra una persona; con `[personal]`, el
  libro `empleo.aviso_version.contenido`, que lo copia y solo se anexa,
  guardaría un dato personal. No se numeró otra tarea: insertarla entre T13
  y T14 obligaba a renumerar de T14 a T108, y como T109 T14 no podría
  necesitarla. Así se hizo en R10, cuando BD-08 señaló columnas que su plan
  no tenía (#410 y #441 ampliaron T22 y T23). La escribió FA; la aprobó FA el
  22-dic-2026, con el plan.
- (Cambio del 23-dic-2026, R44.) Al restaurar, el flujo cancela también las
  invitaciones pendientes al equipo de Coddvisor: no son de ningún negocio, y
  recorrer los negocios no las ve. La función la trae R44, en su T15
  (`../r44-el-equipo-se-invita/tareas.md`); si el flujo se construye antes, la
  suma esa ronda.
- (Cambio del 23-dic-2026, «Estrenar el segundo paso», RF-NEG-15.) La app de códigos
  quitada y el caso abierto son un tipo más de lo que se vuelve a quitar al restaurar
  (`control.acceso_retirado`). Lo suma quien llegue segundo: esa función, en su T64, o
  esta ronda (`../../../funciones/2026-12-23-estrenar-el-segundo-paso/tareas.md`).
- (Cambio del 23-dic-2026, R50.) El flujo que abre Talento se niega mientras alguna
  parte del panel del equipo se abra sin el segundo paso (RF-TAL-33): una fila activa en
  `control.entrada_sin_codigo` cuyo fin no llegó, haya empezado o no. La tabla la trae
  R50 (`../r50-revisar-sin-el-codigo/`), y cerrarla es su T16.
- (Cambio del 23-dic-2026, R39.) El aviso de privacidad nombra también los mensajes
  de «Escríbanos» (RF-TAL-47), sus plazos y el buzón desde el que se responde. Lo
  coteja T96. Era un pendiente de R39 antes de publicar su tarjeta, pero el aviso de
  Talento todavía no existe: sale de aquí, con los textos del abogado (RF-TAL-34).
