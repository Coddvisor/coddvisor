# R9 La base de Talento y su apertura cerrada

Autor: FE
Fecha: 2026-12-08
Cumple: RF-TAL-04, RF-TAL-20, RNF-SEG-01, RNF-SEG-05, RNF-PRO-05, RNF-PRI-04
Aprobó: FE, 2026-12-08

Hasta el 10-dic-2026 esta ronda montaba un entorno de prueba aparte. Ese día
pasó a montar Talento en su propia base, con una apertura cerrada
(Aclaraciones). La carpeta conserva su nombre para no romper los enlaces que
la nombran.

## Para qué

Antes de abrir Talento, cinco dueños y cinco personas que buscan trabajo lo
usan solos, en el ensayo de salida
(`../../propuestas/talento-ensayo-de-salida.md`). El ensayo pide Talento de
verdad, por el mismo camino que producción. Hoy no existe:
talento.coddvisor.com muestra el prototipo, que guarda todo en el navegador,
y lo que funciona de verdad solo corre en la computadora de quien construye.

Tampoco se puede probar en una computadora lo que más importa antes de abrir:
que dos negocios no se vean por el camino real, que la revisión del RUC y el
vaciado de lo vencido corran solos de noche, y que la copia de la base se
pueda restaurar.

Esta ronda monta Talento una sola vez, en su propia base, con una **apertura
cerrada**: al principio solo entran las cuentas que invita un administrador.
El ensayo es el primer uso real. Abrir al público es quitar la lista de
invitados, sin pasar nada de una base a otra.

Ejemplo: Rosa, dueña de la Panadería Trigo Dorado, recibe la invitación al
ensayo. Entra con su cuenta de Google a la dirección provisional, escribe el
RUC de su panadería y publica «Se busca ayudante de panadería». Talento
coteja ese RUC con el padrón de SUNAT del día. A la mañana siguiente, sin
que nadie haga nada, lo vuelve a revisar. Lo que Rosa escribe son sus datos,
y se cuidan como los de cualquier negocio de Talento.

La decisión y su porqué: `../../propuestas/talento.md`, «Lo que se decidió el
8 de diciembre de 2026: dónde corre Talento (R9)» y «Lo que se decidió el 10
de diciembre de 2026: la apertura cerrada (R9)».

## Quién lo usa

- **Los diez participantes del ensayo**, invitados: los dueños que publican y
  las personas que postulan, desde el celular o la computadora.
- **La persona del equipo de Coddvisor en la cola** (RF-TAL-06), que aprueba
  el primer aviso de cada negocio. La nombra un administrador del
  repositorio.
- **El equipo, con sus propias cuentas y sus negocios reales**, que hace el
  otro lado del ensayo: un aviso de verdad que recibe postulaciones, y
  postulaciones a los avisos de los dueños. Al terminar, cada integrante del
  equipo pide que lo olviden.
- **Quien construye**, que comprueba ahí, antes de invitar a nadie, lo que
  una computadora no puede probar.

## Lo que hace

1. **Una sola base, la de Talento, por el camino de producción.** La misma
   web, el mismo servidor, la misma base con sus migraciones, el mismo
   portero y la misma entrada con Google que tendrá Talento abierto. Vive en
   un proyecto propio de Supabase, nunca en el proyecto de otro sistema.
   Hasta abrir, se sirve en una dirección provisional, y talento.coddvisor.com
   sigue mostrando el prototipo.
2. **Lo único que suma al mes es la base.** El servidor y los trabajos de
   fondo corren en el mismo proyecto, dentro de lo que el plan Pro ya
   incluye, y no piden una tarjeta nueva. La base propia de Talento suma unos
   USD 10 al mes, por confirmar en la factura. Así queda una sola forma de
   correr un servidor en Coddvisor. Lo ya decidido para producción no
   cambia: la recuperación al minuto llega con la primera venta real.
3. **Solo entran las cuentas invitadas.** Una cuenta que no invitó un
   administrador no puede crearse ni publicar. Abrir al público es quitar
   esa lista, en su propia solicitud.
4. **El RUC se coteja con el padrón real de SUNAT** (RF-TAL-04). El padrón
   se trae solo, una vez al día. Un RUC activo y habido publica al momento;
   uno de baja o no habido no publica, y la pantalla dice qué hacer. Si el
   padrón de un día no llega, se usa el último que llegó, hasta 3 días: así
   un fin de semana con SUNAT caída no frena a ningún dueño. Pasado ese
   plazo, la consulta cuenta como «no responde»: publicar dice que no está
   disponible y la revisión no pausa nada.
5. **Del padrón se guarda solo lo que la consulta responde**: si el RUC
   existe, si está activo y si está habido. Ni nombres ni direcciones. Un RUC
   que empieza con 10 lleva el DNI de su dueño, así que lo guardado entra al
   inventario de datos personales.
6. **Los trabajos de fondo corren solos**, aunque nadie use Talento todavía:
   la revisión del RUC de cada negocio con avisos a la vista (RF-TAL-04) y el
   vaciado de lo vencido (RF-TAL-20). Si una corrida se corta a mitad, la
   siguiente sigue desde donde quedó, y repetirla no anota nada dos veces.
7. **Dos negocios no se ven**: la prueba de RNF-SEG-01 corre contra la base
   de Talento, por el mismo camino que producción, antes de invitar a nadie.
8. **Ninguna prueba deja datos inventados en la base de Talento.** En
   Coddvisor nada se borra: un dato de prueba quedaría para siempre junto a
   los reales. Lo que una prueba escribe, lo escribe en una transacción que
   se deshace al terminar. Lo que solo se ve de una transacción a otra se
   prueba leyendo, sobre los primeros negocios reales.
9. **La base de Talento es real desde el primer día.** Nadie escribe en ella
   a mano: las invitaciones y quien atiende la cola van por un flujo
   revisado, como una migración. Un asistente de IA solo puede leerla
   (RNF-PRO-05, RNF-SEG-05).
10. **Los datos viven en São Paulo** (RNF-PRI-04).
11. **Una copia cifrada cada noche**, guardada fuera del repositorio
    público, que se restaura en una base desechable para comprobar que sirve.
12. **El guion de los datos inventados del ensayo se borra**, y con él la
    regla de los RUC que empiezan con 99. Ya no tiene dónde correr, y ningún
    RUC publica sin pasar por el padrón.

## Lo que cumple

- **RF-TAL-04**: la consulta del RUC deja de faltar. Hoy publicar le
  responde «no disponible» a todo dueño. Cambia: «De fábrica» suma los días
  que puede tener el padrón (3), y sus casos suman el padrón viejo. Sale la
  regla del RUC que empieza con 99, que había entrado el 8-dic-2026.
- **RF-TAL-20**: el vaciado de lo vencido corre solo, sin una máquina
  encendida todo el día.
- **RNF-SEG-01**: su prueba con dos negocios, contra la base de Talento, por
  el mismo camino que producción, sin dejar nada escrito.
- **RNF-SEG-05** y **RNF-PRO-05**: la base de Talento es real desde el
  primer día.
- **RNF-PRI-04**: los datos viven en São Paulo.

## Fuera de alcance

- **Abrir Talento al público**: quitar la lista de invitados y llevar
  talento.coddvisor.com al producto. Espera toda «La lista para abrir» de
  `../../propuestas/talento.md`, también lo legal.
- **Invitar a los participantes del ensayo.** Antes hace falta lo legal de
  D1: el aviso de privacidad, el texto de consentimiento y el banco de datos
  inscrito. Esta ronda deja todo listo, sin datos de nadie fuera del equipo.
- **Recuperar la base al minuto** (RNF-SEG-04). Ya se decidió el 3-dic-2026
  que llega con la primera venta real, con su costo
  (`../../../research_notes/investigacion-del-stack-indice.md`). La copia de
  la noche no la reemplaza.
- **Confirmar el celular por WhatsApp o SMS.** No hay un proveedor.
- **Mover el sistema de hoy** (app.coddvisor.com). No se toca.
- **Las pruebas pendientes del sistema** en un proyecto real. Ya no tienen un
  entorno de prueba donde correr: se planean aparte.
- **Los nombres** de quien atiende la cola, de las cuentas invitadas y de los
  negocios del equipo. Los decide un administrador y no entran al
  repositorio.

## Terminado cuando

- La prueba de RNF-SEG-01, con dos negocios, pasa contra la base de Talento
  y no deja ninguna fila escrita.
- Un negocio del equipo, con su RUC activo y habido, publica un aviso de
  verdad. Un RUC de baja, consultado contra el padrón real, sale como que no
  publica.
- La revisión del RUC y el vaciado de lo vencido corrieron solos al menos
  una noche, y una corrida repetida no anota nada dos veces.
- La copia de una noche se restauró en una base desechable.
- El cobro del mes siguiente a montarlo trae la base de Talento y nada más
  nuevo.
- Una persona del equipo, sin ayuda, entra con su cuenta de Google en la
  dirección provisional y postula al aviso del negocio del equipo. Después
  pide que la olviden, y queda olvidada.
- Una cuenta que no está invitada no puede entrar.

## Dudas

Ninguna: se aclararon el 8-dic-2026 y el 10-dic-2026.

## Aclaraciones

- ¿Dónde corre el entorno, y cuánto cuesta? En lo que Coddvisor ya tiene,
  por el mismo camino que el sistema de hoy, sin un pago nuevo ni una
  tarjeta nueva, en prueba y en producción. Se descartó un proyecto pagado
  aparte con un servidor alquilado: cobra desde el primer mes y deja dos
  formas de correr un servidor. FE, 2026-12-08. (Cambió el 10-dic-2026: no
  hay entorno de prueba, y la base de Talento suma unos USD 10 al mes.)
- ¿Cómo se revisa el RUC en el entorno? Con la consulta real, contra el
  padrón de SUNAT, y no con una consulta de ensayo. FE, 2026-12-08.
- ¿Cuántos días puede tener el padrón antes de que la consulta cuente como
  «no responde»? 3: un fin de semana con SUNAT caída no frena a nadie. Se
  paga con que un RUC dado de baja el viernes pueda publicar hasta el lunes.
  FE, 2026-12-08.
- ¿La base de prueba cuenta como base real? Sí: nadie escribe en ella a mano
  y un asistente de IA solo la lee. FE, 2026-12-08. (Desde el 10-dic-2026 no
  hay base de prueba: la de Talento es real.)
- ¿Cómo publican los dueños de la forma 2 del ensayo? Con un RUC que empieza
  con 99, que vale solo en una base marcada de prueba; los demás RUC se
  cotejan con el padrón real. FE, 2026-12-08. (Cambió el 10-dic-2026: no
  hay forma 2 ni RUC 99.)
- ¿Por qué ya no hay un entorno de prueba aparte? La fundadora no quiere
  montar y cuidar un segundo entorno ni datos inventados. Talento se monta una
  sola vez, en su propia base, con una apertura cerrada. Se paga con tres
  cosas. El ensayo espera a lo legal, porque los datos son reales desde el
  primer día. La base propia cuesta unos USD 10 al mes desde el ensayo y no
  desde la apertura. Y ninguna prueba puede dejar datos en ella. Se descartó
  probar con datos inventados en la base de Talento y limpiarlos después:
  nada se borra, y quedarían para siempre junto a los reales. FE, 2026-12-10.
- ¿Quién hace el otro lado del ensayo, sin datos inventados? El equipo, con
  sus propias cuentas y sus negocios reales: publica un aviso de verdad,
  postula a los avisos de los dueños y propone las entrevistas. Al terminar,
  cada integrante pide que lo olviden, y así se comprueba también olvidar.
  FE, 2026-12-10.
- ¿Qué se hace si el SQL de pgmq no pasa el candado, como pasó al empezar
  T11? Se queda pgmq y se cambia la regla del candado: para un proveedor cuyo
  bloque se compara entero con el SQL de su versión, no revisa el cuerpo de
  sus funciones, que ya fija su huella, y sigue revisando lo de primer nivel.
  Sus cinco permisos a `pg_monitor` se quitan del bloque. Se descartó la
  cola propia que preveía el plan: código nuevo nuestro para algo que pgmq
  ya resuelve en la versión de la base real, y una tabla que borra mensajes
  chocaría con «nada se borra». Se paga con que el candado confía en un
  texto fijo en vez de leer cada consulta. FA, 2026-12-14.
