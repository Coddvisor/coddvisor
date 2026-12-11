# Talento: pruebas gratuitas de que quien publica maneja el negocio

Estado: **decidida**. Fecha: 10-dic-2026. La primera versión se unió con
#333. Ese mismo día se decidieron sus cuatro puntos:

- la Ficha RUC es obligatoria, con un mes de plazo, y al vencer se pausan los
  avisos (#335; sin efecto desde el 11-dic-2026, abajo);
- la firma con DNI electrónico entra como nivel 3 opcional (#336);
- sin RUC, se aprueba con dos señales y al menos una la hace el equipo (#336);
- qué habilita cada nivel («Qué habilita cada nivel», abajo).

El prototipo ya lo muestra
(`prototipos/talento/`, «Qué probar», pasos 38 a 43). Unir a `main` publica el
prototipo en talento.coddvisor.com.

**Cambio del 11-dic-2026: la Ficha RUC deja de ser obligatoria.** No hubo una
Ficha real para comprobar que su firma se puede revisar desde el servidor, y
se decidió no obligar a nada que no se ha visto. Sale de los requerimientos
funcionales (RF-TAL-26, descartado) y queda como no funcional, en RNF-SEG-07
(`../../requerimientos/RNF-SEG.md`): cuando Talento pida esa prueba, será un
documento que firma el Estado, revisado en el servidor y sin guardarlo, y
nunca se pedirá la Clave SOL, una foto del DNI ni una selfie. Por ahora la
Ficha es opcional, como el nivel 2 que se unió con #333: da su insignia y
verifica a un cargo de apoyo sin la llamada del equipo. No hay plazo, aviso de
plazo ni avisos pausados, y el prototipo ya no los muestra. La ronda R14 queda
en pausa. Lo que esta página dice del plazo y la pausa queda como lo que se
decidió el 10-dic-2026, por si se retoma.

Completa «Verificación del negocio» de [talento.md](talento.md) y la tabla
«Verificación: qué se suma» de [talento-negocio.md](talento-negocio.md). No
cambia los cuatro filtros del 1-dic-2026 ni lo que se decidió no pedir: el DNI
escrito, su foto, una selfie y la Clave SOL. Se suma encima de ellos.

Como manda el proyecto, aquí no se nombra ni se compara a otras empresas. La
investigación con nombres y todas sus fuentes está en una nota privada que el
repositorio ignora (`talento-verificacion-investigacion.local.md`).

## El problema

Los cuatro filtros prueban que **los datos cuadran**, no que **quien escribe
sea el dueño**:

- El RUC activo y habido es un dato público. Cualquiera lo copia de la consulta
  RUC de SUNAT, junto con los representantes legales.
- El celular confirmado prueba que quien publica tiene esa línea, no que la
  línea sea del negocio.
- La lectura del primer aviso y los reportes atrapan avisos raros, no a quien
  copió los datos de un negocio real y escribe un aviso normal.

Un estafador puede tomar el RUC de una panadería real, poner su propio
celular y publicar un aviso creíble a nombre de ella. Lo que hace falta es una
prueba de **posesión**: algo que solo tiene el dueño, no algo que solo sabe.

## Lo que se investigó

La pregunta fue qué pruebas de posesión existen en el Perú que sean gratuitas
para el negocio y para Coddvisor. Muchas páginas oficiales no se pudieron leer
enteras desde la sesión de investigación, así que lo marcado «por confirmar»
se confirma antes de construir (al final de esta página).

| Prueba | Qué prueba de verdad | Costo | Veredicto |
|---|---|---|---|
| **Ficha RUC firmada por SUNAT**, que el dueño pide con su propia clave y envía desde SUNAT | Que quien publica entra a SUNAT con la clave de ese RUC | Gratis para los dos | **Sí, nivel 2 con RUC.** Su límite: también la puede pedir el contador |
| **Firma con el DNI electrónico** (la tarjeta y su PIN) | Que la persona titular de ese DNI firmó | Gratis; la firma se valida sin costo en los validadores del Estado | **Sí, nivel 3, opcional.** Solo la tiene una minoría de peruanos |
| **DNI digital de RENIEC** (lanzado en noviembre de 2026) | Lo mismo que la firma, desde el celular y con la cara | Anunciado como gratis para las empresas; su reglamento de uso aún no se publica | **Para después**: preparar el sistema para sumarlo |
| Servicios de RENIEC para empresas (consulta en línea, huella, rostro) | Identidad | Piden convenio y cobran por consulta (unos S/ 0.70 a S/ 1.60) | No: no son gratuitos |
| Iniciar sesión con la identidad digital del Estado, o su plataforma de interoperabilidad | Identidad | Solo para entidades públicas | No |
| Consultar a quién está registrada una línea | Nada: cualquiera consulta un DNI ajeno | Gratis | No |
| Vigencia de poder de SUNARP | Que el poder existe; la pide cualquiera | Unos S/ 32 | No |
| Un comprobante electrónico emitido a Coddvisor con un código | Control del sistema de facturación | Gratis, pero un comprobante sin operación real tiene riesgo tributario | No, salvo opinión tributaria |
| Inscripción REMYPE, licencia municipal | Que el registro existe | Gratis o variable | No prueban posesión |
| **Pago pequeño por Yape o Plin** con un código, desde la billetera del dueño | Que hay una persona con una billetera que su banco identificó, y que el nombre abreviado coincide | Casi nada; se devuelve | **Señal sin RUC**, no prueba sola |
| **Foto del local tomada en el momento** con el código del día en un papel | Que alguien está hoy en un local | Gratis | **Señal sin RUC** |
| **Llamada al teléfono que el negocio ya tenía en Google Maps** | Que quien responde el teléfono público sabe del aviso | Tiempo del equipo | **Señal sin RUC** |
| **Videollamada corta, sin grabar**, con el dueño en el local | Que hay una persona en un local real | Tiempo del equipo | **Señal sin RUC** |
| Foto del DNI y selfie | Parece identidad, pero es el guion del robo de identidad: con eso se piden préstamos y líneas | Gratis | **No, nunca.** Las alertas oficiales enseñan a no enviarlas, y el rostro es un dato sensible (DS 016-2024-JUS) |

## La propuesta: niveles que suman

Cada nivel agrega una prueba. La insignia del aviso nombra la más alta, y la
lista «Qué revisó Coddvisor» las nombra todas, con su fecha. Ningún nivel
quita los cuatro filtros.

### Con RUC

| Nivel | Qué se pide | Insignia | Qué prueba y qué no |
|---|---|---|---|
| 1. Los cuatro filtros (hoy) | RUC activo y habido, celular confirmado, primer aviso leído, reportes | «RUC activo y habido» | Que los datos cuadran. No que quien publica maneje el RUC |
| 2. Ficha RUC, **obligatoria con un mes de plazo** | El dueño entra a SUNAT con su clave, pide el reporte de su Ficha RUC y la envía por correo, desde SUNAT, a una dirección de un solo uso que le da Coddvisor | «Ficha RUC enviada desde SUNAT» | Que quien publica entra a SUNAT con la clave del negocio. No quién es: la puede enviar su contador |
| 3. Firma con DNI electrónico (opcional) | Firma con su DNI electrónico una declaración corta con un código del momento | «Firmó con DNI electrónico» | Que el titular (RUC 10) o un representante (RUC 20, según la Ficha) firmó que publica por el negocio |

Cómo se revisa cada uno, sin guardar de más:

- **La Ficha RUC.** Se valida la firma de SUNAT, que el RUC sea el del
  negocio y que sea reciente (72 horas, un dato). Se guarda solo el resultado
  y la fecha; el PDF no. La dirección de correo sirve una sola vez, como un
  código.
- **La firma.** Se valida la firma y se compara el DNI del certificado con el
  que va dentro del RUC 10, o con los representantes de la Ficha RUC de un RUC
  20. Por eso un RUC 20 envía la Ficha primero. **El DNI no se guarda**: se
  descarta después de comparar, y queda solo «firmó el titular» o «firmó un
  representante», con la fecha. Así se cumple lo decidido el 1-dic-2026: no
  se pide ni se guarda el DNI.

### La Ficha RUC, obligatoria

(Sin efecto desde el 11-dic-2026: la Ficha es opcional. Arriba, al comienzo.)

**Aclarado el 11-dic-2026, al especificar R14** (`../rondas/r14-verificar-el-negocio/`):

- la Ficha **solo se sube** en Mi negocio, y ya no se envía por correo a una
  dirección de un solo uso, porque lo que prueba que es real es la firma de
  SUNAT dentro del PDF;
- la sube el dueño o quien tiene permiso para publicar;
- el cargo de quien abre el negocio entra al sistema real, y el primer aviso de
  un cargo de apoyo no se aprueba sin la Ficha;
- una persona del equipo puede extender el plazo, con su motivo;
- el plazo corre desde que el negocio nace.

Lo que sigue en esta sección y en «Con RUC», arriba, sobre el correo, se lee
con este cambio.

Decidido el 10-dic-2026, al revisar esta propuesta después de #333: **todo
negocio con RUC envía su Ficha RUC, y tiene un mes para hacerlo.** La firma con
DNI electrónico sigue siendo opcional, porque solo la tiene una minoría.

| Regla | Cómo funciona |
|---|---|
| El plazo | 30 días desde que el negocio verificó su RUC. Quien ya estaba verificado cuando empezó la regla cuenta sus 30 días desde ese día. Es un dato (`diasDePlazo`) |
| Mientras corre | Publica como hoy. Mi negocio y el inicio del negocio le muestran cuántos días le quedan, y en la última semana el aviso pasa a urgente (`avisarDesdeDias`) |
| Al vencer sin la Ficha | **Sus avisos se pausan**: nadie los ve ni postula. Quien ya postuló sigue esperando y el negocio le puede responder. El vencimiento de cada aviso sigue corriendo. No puede publicar, renovar ni corregir |
| Al llegar la Ficha | Sus avisos pausados vuelven solos, sin gastar publicaciones. Los que vencieron mientras tanto quedan vencidos |
| Si no se revisa sola | La Ficha que llega reenviada, o cuya firma no se puede revisar sola, espera a una persona del equipo en su panel. Mientras espera, el plazo no corre: llegó a tiempo. El equipo la acepta, o no la acepta con un motivo de una lista cerrada que el negocio lee tal cual, y entonces el plazo sigue desde donde estaba (decidido el 10-dic-2026) |
| Sin prórroga | El plazo es parejo para todos: el equipo no lo alarga a un negocio (decidido el 10-dic-2026, `talento.md`, «el panel del equipo (R13)») |

Por qué pausar y no solo dejar de publicar: si quien publica es un impostor,
sus avisos dejan de verse ese mismo día, no cuando venzan. Para el dueño de
verdad, volver le toma los mismos 3 minutos que enviar la Ficha.

Lo que queda abierto con esta regla:

- **El mes de gracia es un hueco.** Durante esos 30 días, quien copió un RUC
  puede publicar con solo los cuatro filtros. Lo frenan la lectura del primer
  aviso y los reportes. Si hiciera falta, se puede bajar el tope de avisos
  activos mientras corre el plazo; no se propone todavía.
- **Quien no maneja su Clave SOL** (la tiene su contador) le pide al contador
  que la envíe. La Ficha prueba que el negocio, o alguien con su permiso,
  maneja el RUC.
- **Si SUNAT no envía la Ficha por correo**, o no llega, el plazo no puede
  castigar al negocio por una falla ajena. Antes de construir se confirma cómo
  llega («Lo que hay que confirmar», abajo). Si SUNAT falla varios días, el
  plazo de todos se corre, como dato; el equipo no lo alarga a un negocio
  (cambio del 10-dic-2026: antes decía que el equipo podía extenderlo).

### Sin RUC

El Estado no ofrece una prueba gratuita de que un negocio informal existe.
Por eso, en este camino, ninguna prueba alcanza sola: **la persona del equipo
aprueba cuando hay al menos dos señales independientes, y al menos una la hace
el equipo** (los dos números son datos: `minimas` y `minimasDelEquipo`).
Decidido el 10-dic-2026: las dos del dueño solas no alcanzan, porque un
impostor junta su propio Yape y la foto de cualquier local. Una llamada al
teléfono público del negocio, o verlo en el local, no la arma él solo. Vale
cuando se abra este camino: al abrir, Talento recibe solo negocios con RUC
(decidido el 30-nov-2026). Son cuatro, y la persona elige:

| Señal | Quién la hace |
|---|---|
| Un pago de S/ 1 por Yape o Plin con el código en el mensaje, que se devuelve el mismo día | El dueño |
| Una foto del local tomada desde la página, con el código escrito en un papel | El dueño |
| Una llamada al teléfono que el negocio ya tenía publicado en Google Maps | El equipo |
| Una videollamada corta con el dueño en el local, sin grabar | El equipo |

La foto y la videollamada no se guardan: queda la nota de quien revisó. En
este camino, la protección de fondo siguen siendo los topes, la revisión de
cada aviso y la regla de que nadie puede pedir plata.

### El Nuevo RUS y los demás regímenes

Un negocio del Nuevo RUS tiene RUC, como cualquier otro, así que entra por el
camino **con RUC**, con las mismas reglas. Lo mismo vale para el Régimen
Especial, el Régimen MYPE Tributario y el General:

- el padrón de SUNAT dice si el RUC está activo y habido, sin importar el
  régimen;
- la Ficha RUC la pide cualquier contribuyente con su Clave SOL, y el Nuevo RUS
  también la tiene;
- Talento nunca pregunta el régimen: no cambia nada de lo que se comprueba.

Lo único que cambia con el régimen es una vía que ya se descartó: el
comprobante electrónico con un código. Muchos negocios del Nuevo RUS todavía
emiten boletas en papel. Por eso la prueba es la Ficha RUC, que sirve para
todos.

### Reglas para todos los niveles

- **Nadie de Coddvisor pide la Clave SOL, foto del DNI ni selfie.** La página
  lo dice donde el negocio verifica. Los mensajes que piden «foto del DNI»,
  «selfie» o «clave SOL» levantan la misma alerta que los que piden plata (en
  el prototipo, `frasesDeEstafa`).
- **La insignia dice qué se probó y qué no.** Lo de «Ficha RUC enviada desde
  SUNAT» explica que no prueba quién es la persona. Se mantiene lo decidido el
  30-nov-2026 y el 1-dic-2026: no se muestra un sello que prometa más de lo
  revisado.
- **Los niveles son datos** (`verificacion.pruebas` en el prototipo): la
  vigencia de la Ficha, las señales mínimas, el monto del pago y lo que
  habilita cada nivel.

## Qué habilita cada nivel

Decidido el 10-dic-2026. Cada nivel habilita solo lo que su prueba justifica.
Ninguno cambia el orden de la lista ni los cupos: nadie sale más arriba por
verificar más, igual que nadie sale arriba por pagar.

| Nivel | Qué habilita |
|---|---|
| Con RUC, los cuatro filtros | Publicar al momento si firma por el negocio (titular, gerente, representante o socio). Un cargo de apoyo espera que el equipo confirme con el titular. El primer aviso lo lee el equipo. Tiene 30 días para la Ficha RUC (sin efecto desde el 11-dic-2026: no hay plazo) |
| Con RUC, la Ficha RUC | Seguir publicando pasado el plazo (hasta el 11-dic-2026, cuando dejó de haber plazo), y la insignia «Ficha RUC enviada desde SUNAT». **Un cargo de apoyo que la envía queda verificado sin esperar la llamada del equipo**: muestra que maneja el RUC con permiso del dueño. Si su celular está por confirmar, esa llamada sigue |
| Con RUC, la firma con DNI electrónico | Solo la insignia «Firmó con DNI electrónico». Es opcional y la tiene una minoría: darle más castigaría a quien no tiene DNI electrónico |
| Sin RUC, revisado con dos señales | Lo de antes: hasta 2 avisos activos, cada primer aviso revisado antes de salir, menos postulaciones leídas al día y sin prácticas. Registrar su RUC quita esos límites |

El primer aviso de todo negocio lo sigue leyendo una persona del equipo,
tenga el nivel que tenga: es lo que atrapa un aviso raro de quien sí maneja el
RUC.

**Cambia una regla escrita**, y por la regla 7 de `CLAUDE.md` se dice aquí:
[talento-negocio.md](talento-negocio.md), decisión 4 del 30-nov-2026, decía que
«el cargo de apoyo siempre pasa por el equipo al inicio; se afloja con datos».
Se afloja ahora, con una prueba en vez de con datos: la Ficha RUC. Quien no la
envía sigue pasando por el equipo.

## Qué decide quien une

1. **Sumar la Ficha RUC como nivel 2 con RUC.** Decidido el 10-dic-2026:
   obligatoria, con un mes de plazo, y al vencer se pausan los avisos (arriba).
   Cambiado el 11-dic-2026: opcional, y lo que pide de seguridad queda en
   RNF-SEG-07, hasta ver una Ficha real.
2. **Sumar la firma con DNI electrónico como nivel 3 opcional.** Decidido el
   10-dic-2026. Se precisa así lo decidido el 1-dic-2026 («no se pide el
   DNI»): el negocio no escribe su DNI, y Coddvisor no lo guarda. Lo lee del
   certificado solo para compararlo con el titular o los representantes del
   RUC, y lo descarta. Sigue opcional: solo una minoría tiene DNI electrónico,
   y nadie queda fuera por no tenerlo.
3. **Pedir dos señales para aprobar a un negocio sin RUC.** Decidido el
   10-dic-2026, con una condición más: al menos una la hace el equipo (la
   llamada o la videollamada). Arriba, en «Sin RUC».
4. **Qué habilita cada nivel.** Decidido el 10-dic-2026: arriba, en «Qué
   habilita cada nivel».

## Para después

- **El DNI digital de RENIEC.** Cuando salga su reglamento de uso, sería el
  nivel 3 para todos, desde el celular y sin que Coddvisor trate datos
  biométricos. Conviene escribir a RENIEC para conocer su guía técnica.
- **Los pagos inmediatos con alias del BCRP** (piloto anunciado para diciembre
  de 2026), por si permiten ver el titular de un alias DNI.
- **Revisar el RUC cada día contra el padrón**, como ya dice talento.md, y
  pausar los avisos de un RUC que pasa a baja o no habido.

## Lo que hay que confirmar antes de construir

| Dato | Cómo confirmarlo |
|---|---|
| Que la Ficha RUC llega firmada, con QR, y se puede enviar desde SUNAT a cualquier correo | Bajar una Ficha real con una cuenta propia |
| Desde qué dirección envía SUNAT y si el correo viene firmado (DKIM) | La misma prueba |
| Si la firma de SUNAT se valida desde el servidor, sin pasos a mano | Validar el PDF con una biblioteca de firmas PAdES |
| Que el DNI digital se podrá verificar sin convenio ni pago | Su reglamento de uso y la guía técnica de RENIEC |
| Qué nombre ve quien recibe un Yape o un Plin | Una prueba con dos cuentas |
| Que un negocio del Nuevo RUS baja su Ficha RUC igual que los demás | Bajar la Ficha de un RUC del Nuevo RUS |
| El texto del DS 016-2024-JUS sobre datos sensibles y la inscripción del banco de datos | El texto oficial en El Peruano |

La Ficha RUC iba a ser RF-TAL-26 y la construía la ronda R14
([rondas/r14-verificar-el-negocio](../rondas/r14-verificar-el-negocio/especificacion.md)).
Desde el 11-dic-2026, RF-TAL-26 está descartado, la Ficha queda como no
funcional en RNF-SEG-07 y R14 está en pausa hasta tener una Ficha real.
La firma con DNI electrónico y las señales sin RUC tendrán sus requerimientos
cuando entren a una ola: la firma, en una ronda propia; las señales, cuando se
abra el camino sin RUC.
