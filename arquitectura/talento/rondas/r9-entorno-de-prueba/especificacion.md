# R9 La base de Talento y su apertura cerrada

Autor: FE
Fecha: 2026-12-08
Cumple: RF-TAL-04, RF-TAL-20, RNF-SEG-01, RNF-SEG-05, RNF-PRO-05, RNF-PRI-04
Aprobó: FE, 2026-12-08

Confirmado por la fundadora en conversación el 15-dic-2026 (sin sus iniciales en «Aprobó:»), en cuatro puntos: la entrada solo del equipo, `noindex` hasta abrir, el mismo Worker `coddvisor-talento` y la primera publicación real a mano (A10). Ese día decidió también que el cliente de Google (A4) se publica ya, y que la primera publicación real sale con el diseño de hoy de la web real: el diseño aprobado de R12 se une después por el despliegue normal.

Hasta el 10-dic-2026 esta ronda montaba un entorno de prueba aparte. Ese día
pasó a montar Talento en su propia base, con una apertura cerrada
(Aclaraciones). La carpeta conserva su nombre para no romper los enlaces que
la nombran.

El 14-dic-2026 la fundadora decidió que la web real se publica directo en
talento.coddvisor.com, sin una dirección provisional, y que la maqueta sale de
esa dirección en el mismo cambio. Al principio solo entra el equipo. Lo que
cambió lleva esa fecha y está en Aclaraciones.

## Para qué

Antes de abrir Talento, cinco dueños y cinco personas que buscan trabajo lo
usan solos, en el ensayo de salida
(`../../propuestas/talento-ensayo-de-salida.md`). El ensayo pide Talento de
verdad, por el mismo camino que producción. Hoy no existe:
talento.coddvisor.com muestra la maqueta, que guarda todo en el navegador, y
lo que funciona de verdad solo corre en la computadora de quien construye.

Tampoco se puede probar en una computadora lo que más importa antes de abrir:
que dos negocios no se vean por el camino real, que la revisión del RUC y el
vaciado de lo vencido corran solos de noche, y que la copia de la base se
pueda restaurar.

Esta ronda monta Talento una sola vez, en su propia base y en su dirección
definitiva, talento.coddvisor.com, con una **apertura cerrada**: al principio
solo entra el equipo, con su cuenta de Google, y después las cuentas que invita
un administrador. El ensayo es el primer uso real. Abrir al público es quitar
la lista de invitados, sin pasar nada de una base a otra y sin cambiar de
dirección.

Ejemplo: Rosa, dueña de la Panadería Trigo Dorado, recibe la invitación al
ensayo. Entra con su cuenta de Google a talento.coddvisor.com, escribe el RUC
de su panadería y publica «Se busca ayudante de panadería». Talento coteja ese
RUC con el padrón de SUNAT del día. A la mañana siguiente, sin que nadie haga
nada, lo vuelve a revisar. Lo que Rosa escribe son sus datos, y se cuidan como
los de cualquier negocio de Talento.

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
   un proyecto propio de Supabase, nunca en el proyecto de otro sistema. Se
   sirve directo en talento.coddvisor.com: no hay una dirección provisional.
   Hasta abrir, los buscadores no la muestran, como pasaba con la maqueta.
2. **Lo único que suma al mes es la base.** El servidor y los trabajos de
   fondo corren en el mismo proyecto, dentro de lo que el plan Pro ya
   incluye, y no piden una tarjeta nueva. La base propia de Talento suma unos
   USD 10 al mes, por confirmar en la factura (la fundadora decidió el 15-dic-2026
   pasarla a la organización Pro «Coddvisor» y aceptar ese costo: decisión 16 del
   plan). Así queda una sola forma de
   correr un servidor en Coddvisor. Lo ya decidido para producción no
   cambia: la recuperación al minuto llega con la primera venta real.
3. **Solo entran las cuentas invitadas, y al principio son las del equipo.**
   Una cuenta que no invitó un administrador no puede crearse ni publicar.
   Cada integrante del equipo entra con su propia cuenta de Google, por el
   permiso de alta que ya existe (RF-TAL-01), cargado por el flujo revisado.
   Como la web está en la dirección definitiva, cualquiera puede verla, pero
   nadie fuera de la lista crea una cuenta. No se abre el alta a cualquiera:
   eso cambiaría RF-TAL-01 y pide su propia especificación. Abrir al público
   es quitar esa lista, en su propia solicitud.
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
13. **La maqueta sale de talento.coddvisor.com en el mismo cambio en que entra
    la web real.** La dirección nunca queda vacía: mientras la web real no se
    publica por primera vez, sigue la última versión de la maqueta, y después
    ya nada vuelve a publicar la maqueta ahí. La maqueta sigue en el
    repositorio como diseño de referencia. Quien la compara con la web real
    usa un artefacto aparte, con las pantallas reales junto a ella.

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

- **Abrir Talento al público**: quitar la lista de invitados. Espera toda «La
  lista para abrir» de `../../propuestas/talento.md`, también lo legal. La
  dirección ya es la definitiva desde esta ronda.
- **Abrir el alta a cualquiera, aunque por ahora sean solo el equipo.** Cambia
  RF-TAL-01 («la cuenta nace solo si hay un alta permitida vigente») y necesita
  su propia especificación.
- **El artefacto que junta las pantallas reales con la maqueta** para comparar
  el avance. Lo arma la fundadora aparte; esta ronda no lo construye.
- **Pasar `coddvisor-talento` a la organización Pro.** (Superado el
  15-dic-2026 por la decisión 16 del plan: la fundadora lo transfirió ese día y
  se acepta pagar unos USD 10 al mes. Ya no está fuera de alcance. Anotado el
  20-dic-2026.) Antes decía: lo trata
  `../../../propuestas/bases-por-producto.md`, que recomienda hacerlo antes
  del primer dato de alguien que no es del equipo; esta ronda no lo hace, y hasta
  invitar a los participantes del ensayo (arriba) solo entra el equipo.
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
- Una persona del equipo, sin ayuda, entra con su cuenta de Google en
  talento.coddvisor.com y postula al aviso del negocio del equipo. Después
  pide que la olviden, y queda olvidada.
- Una cuenta que no está invitada no puede entrar.
- talento.coddvisor.com responde con la web real, no con la maqueta, y ningún
  flujo ni configuración del repositorio vuelve a publicar la maqueta ahí.

## Dudas

Ninguna abierta. La fundadora confirmó en conversación el 15-dic-2026 que al principio entra solo el equipo, con el permiso de alta que ya existe, que la web lleva `noindex` hasta abrir, que se usa el mismo Worker `coddvisor-talento` y que la primera publicación real es a mano (A10), con el diseño de hoy de la web real (R12 se une después). Lo demás se aclaró el 8, el 10 y el 14-dic-2026.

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
- ¿La web real se publica en una dirección provisional hasta abrir? No: va
  directo a talento.coddvisor.com. Deja de hacer falta el paso A3 (la
  dirección provisional en Cloudflare), y el cliente de Google (A4) se arma
  con talento.coddvisor.com desde el principio. Se descartó la dirección
  provisional: sumaba un subdominio, un cliente de Google con otro origen y un
  cambio de dirección al abrir. Se paga con que la web real, aunque cerrada,
  ya está en la dirección que la gente conoce. Lo decidió la fundadora, FE,
  2026-12-14 (en otra sesión).
- ¿Qué pasa con la maqueta en esa dirección? Sale en el mismo cambio en que
  entra la web real, para que la dirección nunca quede vacía. Para comparar
  el avance, la fundadora usa un artefacto aparte con las pantallas reales
  junto a la maqueta. Se paga con que la maqueta ya no se ve en ningún sitio
  público. FE, 2026-12-14 (en otra sesión).
- ¿Quién entra al principio, y cómo? Solo el equipo, con su propia cuenta de
  Google. Se recomendó hacerlo con el permiso de alta que ya existe
  (`control.alta_permitida`, RF-TAL-01), sin abrir el alta a cualquiera. En
  la otra sesión la fundadora había respondido «cualquiera, ya que solo
  seremos nosotros»; hoy, al confirmarlo, respondió que entra el equipo con
  sus cuentas, y que se generen correos de prueba. Se leyó así: entra solo el
  equipo, con las cuentas del equipo; no se abre el alta, así que RF-TAL-01 no
  cambia. Los correos de prueba que piden las pruebas ya existen, inventados
  y dentro de transacciones que se deshacen (decisión 15 del plan); en la
  base real no se siembra ninguna cuenta inventada, porque nada se borra y
  quedaría para siempre. Los correos del equipo los pone un administrador y
  no entran al repositorio (A5). FE, 2026-12-14. La fundadora
  confirmó esta lectura en conversación el 15-dic-2026.
- (Superada el 15-dic-2026 por la decisión 16 del plan; anotado el 20-dic-2026.
  El proyecto ya está en la organización Pro. Se deja lo que se dijo el
  14-dic-2026 para que se vea qué cambió.) ¿Hay que pasar `coddvisor-talento` a
  la organización Pro antes de invitar? Mientras solo entre el equipo, no. La fundadora dijo que hoy son datos de
  prueba y que no importan mucho. Se anota que el plan los trata como reales
  (decisión 14 del plan: nada se borra), y que el paso a la organización Pro
  que recomienda `../../../propuestas/bases-por-producto.md` queda como
  condición antes de la primera cuenta que no sea del equipo, que de todos
  modos espera a lo legal de D1. Esta ronda no lo construye ni lo decide: lo
  decide esa propuesta cuando se apruebe. FE, 2026-12-14.
- ¿Ya existe el proyecto de Talento? Sí: `coddvisor-talento`, en sa-east-1,
  creado en la organización «CODDVISOR Talento» (gratuita). El paso A1 está
  hecho. FE, 2026-12-14. El 15-dic-2026 la fundadora decidió transferirlo a la
  organización Pro «Coddvisor» (unos USD 10 al mes; decisión 16 del plan); la
  hizo ella a mano y terminó (confirmado por la fundadora el 15-dic-2026 («listo, transferido»; lo relató la sesión «Desplegar talento a producción», que no pudo verlo en la base)).
- Qué cambió en los otros dos archivos de la ronda: el plan suma la decisión 17
  y quita lo de la dirección provisional; las tareas T36 a T38, T42 y T47
  cambian, y T48 es nueva (la maqueta sale), así que la comprobación pasa de
  T48 a T49. Lo que no cambia: RF-TAL-01 y los requerimientos que la ronda
  cumple.
- ¿La web real se sigue publicando a mano? No, desde el 17-dic-2026. Correr
  la publicación a mano tenía sentido para la primera vez (A10), que esperaba
  a la base lista; esa se hizo el 16-dic. Desde entonces
  `desplegar-talento-real.yml` publica al unir a `main` un cambio de lo que
  lleva la web, las funciones o el Worker, como el servicio y el repartidor
  (`../../../propuestas/publicar-al-unir.md`, decidida por la fundadora el
  2-dic-2026: «al unir se publica todo»). Espera a toda migración de Talento
  que corre en `main`, no publica si la última falló o se canceló, y no pisa un
  cambio más nuevo. El botón a mano sigue.
  (Cambio del 31-dic-2026: ya no corre con cada unión. Publica la versión más nueva en verde
  cuando terminan los cimientos de `main`:
  `../../../funciones/2026-12-30-talento-publica-lo-mas-nuevo-en-verde/`.)
  Pedido en la sesión del 17-dic-2026, al ver que unir #522 no cambiaba
  talento.coddvisor.com. DN, 2026-12-17.
- (Cambio del 20-dic-2026, papel al día; la fundadora todavía no lo aprobó.)
  ¿Qué se corrigió de la ronda, sin cambiar lo que se construye? El plan y las
  tareas se ponen al día con lo que pasó del 15 al 20-dic: la base está en la
  organización Pro y T49 mide contra lo que incluye ese plan (el 70 % de esa
  cifra queda a confirmar); la web real publica sola al unir; los dos secretos
  del padrón, que hoy faltan, se nombran en A2 y en T49; T46 se desmarca porque
  su flujo (`aislamiento-talento.yml`) lo trae #515 y no está en `main`; T47 se
  parte y lo de `empleo.md` pasa a T50, que espera a #552. Cifra: las tareas
  hechas son 45 de 50, no 46 de 49.
