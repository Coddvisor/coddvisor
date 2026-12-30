# Propuesta: Coddvisor Talento, la bolsa de trabajo gratis

Estado: **propuesta para aprobar**. Trae un prototipo navegable en
[`prototipos/talento/`](../../../prototipos/talento/LEEME.md). No es código del
sistema, migración ni contratación. No entra en el primer alcance
([07-primer-alcance.md](../../bases/07-primer-alcance.md)): para construirla hay
que aprobar esta página y la página del módulo `empleo`,
[talento-modulo-empleo.md](talento-modulo-empleo.md)
([05-modulos.md](../../bases/05-modulos.md), «Cuándo nace un módulo nuevo»).

## La idea en una frase

Una bolsa de trabajo para la micro y pequeña empresa donde **lo esencial es
gratis**: tres avisos al mes, y ver y hablarles a todos sus postulantes sin
pagar nunca. Al postulante no se le cobra nada. Es más clara que lo que hay
hoy: el sueldo siempre a la vista, cada postulación con su estado y nadie se
queda esperando una respuesta que no llega.

## Lo que se decidió el 28 de noviembre de 2026

| Decisión | Qué quiere decir |
|---|---|
| **Página aparte, mismas cuentas** | Un sitio propio, en el subdominio `talento.coddvisor.com` (decidido el 28-nov-2026, «La dirección», abajo), con las cuentas de Coddvisor. El menú del sitio suma la entrada «Talento» (desde el 30-nov-2026, «Coddvisor Talento»: ver «La dirección», punto 4) |
| **Primero, un prototipo navegable** | Páginas con datos de ejemplo en el navegador, fuera del sistema, para probar con personas antes de construir |
| **Solo publica un negocio verificado, por uno de dos caminos** | Cambió el 28-nov-2026: antes el RUC era opcional. Con RUC, se coteja con SUNAT y publica al momento. Sin RUC, una persona del equipo revisa los datos del dueño y la dirección del local antes de que publique. Ver «Verificación del negocio», abajo. (Cambio del 30-nov-2026: al abrir, solo el camino con RUC. El de sin RUC llega después y con límites; ver la tabla siguiente. Cambio del 1-dic-2026: no se pide el DNI; ver «Los cuatro filtros») |
| **El aviso muestra el distrito y una zona; la dirección, quien va a entrevista** | La dirección del local es obligatoria si el trabajo es presencial o híbrido. Cambió el 30-nov-2026: antes la veía quien postulaba |
| **Un aviso, varias opciones** | El mismo puesto se ofrece de varias formas (tiempo completo, medio tiempo, por horas, prácticas), cada una con su tipo de persona, horario, pago y vacantes. Quien postula elige una |
| **Tres publicaciones gratis al mes; los planes, después** | Publicar o renovar un aviso usa una publicación. Vuelven el día 1. Ver y hablar con los postulantes no cuenta ni se cobra. Los planes de pago se definen después, y son datos («Los planes», abajo) |
| **La empresa se califica en público; la persona, en privado** | Quien postuló o trabajó opina de la empresa con preguntas cerradas, y el sistema suma cifras propias. La empresa anota hechos de la persona que no se publican |
| **Tarjetas en el celular, columnas en la computadora** | Tres gestos: ✕ No esta vez, ♥ Me interesa y ✓ Contratar. (Cambio del 11-dic-2026, R12: en el celular es una lista y ya no se desliza) |
| **Chat interno, sin WhatsApp** | El chat se abre cuando la empresa marca ♥. La conversación queda dentro de Talento. Cambió el 30-nov-2026: antes, WhatsApp si la persona lo autorizaba |
| **Se mira sin cuenta y se postula con un perfil rápido** | Se entra al postular, con Google. El CV es un añadido opcional. (Cambio del 30-nov-2026: decía «con Google o con el celular y un código». El código por celular queda para después, ver «Las cuentas», abajo. Cambio del 1-dic-2026: la persona puede subir su CV desde que Talento abra, y si no tiene uno, Coddvisor lo arma en PDF desde lo que envió; ver «Una sola versión», abajo) |
| **Sueldo obligatorio** | Ningún aviso se publica sin un monto o un rango y su unidad: por hora, por día, por semana o al mes. (Cambio del 30-nov-2026: se sumó la semana) |

## Lo que se decidió el 30 de noviembre de 2026

La fundadora pidió que Talento sea una plataforma aparte, con la forma de una
bolsa de trabajo, y no una pantalla más del panel. Se decidieron seis cosas,
explicadas en «La estructura de la plataforma» y en «Lo que cambió con la
investigación», abajo. Una séptima, la puerta, quedó para después. Otras diez del mismo día, revisadas una por una, están en «Lo que falta antes de construir», punto 16.

| Decisión | Qué quiere decir |
|---|---|
| **Propia por fuera, con los cimientos de Coddvisor por dentro** | Como una segunda tienda de la misma dueña: otro letrero y otra vitrina, pero la misma caja fuerte, el mismo libro de clientes y la misma contadora. Talento tiene su dirección, su sesión, sus pantallas y su módulo. Comparte con el ERP y la comunidad las cuentas, los negocios, la base y el servicio. Así funciona hoy la comunidad, que tiene su propia dirección pero entra por la puerta del panel |
| **El negocio que publica es un negocio de Coddvisor** | Al publicar su primer aviso se abre su negocio, con su empresa y su local, como al registrarse en el ERP. Quienes revisan postulantes son integrantes de ese negocio, con sus roles |
| **Se entra con Google; el celular, después** | Con Google, que ya existe y no cuesta. El alta con correo todavía no existe en Coddvisor y llega cuando la construya identidad. El código por celular se decide cuando se mida cuántas personas se traban al entrar |
| **El nombre va siempre completo: «Coddvisor Talento»** | Nunca «Talento» solo. El portal de empleo público del Estado tiene un nombre parecido, y los estafadores ya imitan nombres oficiales para parecer de confianza. Cada página dice en una línea fija que es un servicio privado de Coddvisor, no del Estado |
| **Al abrir, solo negocios con RUC** | Los negocios sin RUC entran después, cuando la cola del equipo pueda con su revisión, y con límites: sin prácticas y con su primer aviso siempre revisado antes de publicar. Las prácticas existen solo con un convenio escrito y el practicante se declara en la planilla electrónica, que pide RUC. Sin RUC, además, es más difícil ubicar a quien estafa |
| **Al abrir, solo postulan mayores de 18** | La fecha de nacimiento la guarda Coddvisor y el negocio no la ve: solo sabe que la persona cumple. Para trabajar en comercio, un adolescente necesita 16 años y la autorización de la autoridad de trabajo, y entre 15 y 17 trabaja como mucho 6 horas al día y nunca de 7 de la noche a 7 de la mañana (Ley 27337, art. 51 y siguientes): eso deja fuera los turnos de tarde y noche de una tienda. Además, muchas de las víctimas de las ofertas falsas son adolescentes. La edad mínima es un dato del país |
| **Su propia puerta de entrada (recomendación)** | Talento entra por su propio programa de Cloudflare, `coddvisor-talento`, con el mismo código que la puerta del panel y su propia llave. La fundadora pidió investigarla más, y con lo encontrado en el código («La estructura de la plataforma», punto 3) decidió dejarla para después: por ahora queda como está hoy, con el prototipo en su propio portero. Se decide antes de construir la puerta del producto («Lo que falta antes de construir», punto 8) |

## Una sola versión: lo que se decidió el 1 de diciembre de 2026

El 30-nov-2026 Talento avanzó en dos ramas a la vez. Esta página y la del
módulo llegaron a `main` con la estructura de la plataforma (#181). El
prototipo y ocho páginas nuevas (avisos, investigación, oficios para revisión
legal, perfil, planes y pagos, Talento sobre el ERP, términos y privacidad, y
valoración) siguieron en otra rama, que es la que se publicó en
`talento.coddvisor.com`. Al unirlas chocaron en cuatro puntos, y la fundadora
los decidió uno por uno:

| Punto | Qué decía `main` | Qué decía la otra rama | Qué queda |
|---|---|---|---|
| Cómo entra quien postula | Solo con Google | Con Google o con un enlace al correo | **Solo con Google al abrir.** El alta con correo llega cuando la construya identidad, para todo Coddvisor y no solo para Talento: así nadie termina con dos cuentas por entrar de dos formas (punto 18 de «Lo que falta») |
| Cómo se comprueba al negocio | DNI de quien publica y celular por WhatsApp | Sin DNI, correo confirmado y nombre cotejado con el titular del RUC | **Los cuatro filtros, sin DNI**, abajo. No se coteja el nombre: obligaría a guardar los nombres de las personas del padrón, que se decidió no guardar (punto 4) |
| El CV | Al abrir no se suben archivos; Coddvisor arma el PDF | La persona sube su CV y sus certificados | **Se sube el CV desde que Talento abra.** Antes de abrir hacen falta las condiciones del punto «Subir archivos», abajo |
| La persona, ¿se califica? | En privado | Valoración en las dos direcciones | **La fase 1 de [talento-valoracion.md](talento-valoracion.md)**, que no choca: la valoración de la persona la ven ella y el negocio, nunca otros negocios. La fase 2, que sí la mostraría a otros, no sale sin la revisión legal |

**Los cuatro filtros**, para que el aviso de un negocio salga:

1. **El RUC**, activo y habido en el padrón de SUNAT del día. Si no, no publica.
2. **El celular**, confirmado por un WhatsApp que envía el dueño («Lo que
   falta antes de construir», punto 11). Cada chip del Perú está inscrito a
   nombre de alguien. El correo se pide como segundo contacto.
3. **Una persona del equipo lee el primer aviso** de cada negocio nuevo, el
   mismo día (punto 9).
4. **Los reportes** de quienes postulan («Confianza y estafas»).

No se pide el DNI: un número escrito a mano no prueba nada sin un convenio de
pago con RENIEC, y el de un RUC 10 ya va dentro del RUC. El hueco que queda es
quien copia el RUC de un negocio real: lo frenan el celular a su nombre, la
dirección que debe cuadrar con la de SUNAT y la conversación que nunca sale de
Talento. La foto del DNI con una selfie, que cerraría ese hueco con un
proveedor que cobra por revisión, se descartó al abrir.

**Subir archivos.** Un CV subido puede traer datos que nadie pidió (salud,
religión, la foto de un documento). Antes de recibir el primero real:

- un escáner de archivos y un dominio aparte para servirlos, que hoy no
  existen, con su costo aprobado;
- el texto que pide no incluir datos sensibles, y el plazo en que el archivo
  se borra;
- las fotos, cuando lleguen, solo en JPEG, PNG o WebP, rehechas y sin la
  ubicación.

**Lo que se toma de la otra rama sin choque:** la conversación sin WhatsApp,
los avisos por la página y por correo ([talento-avisos.md](talento-avisos.md)),
el perfil ([talento-perfil.md](talento-perfil.md)), la investigación, los
planes y pagos, Talento sobre el ERP, los oficios y los términos, que quedan
como propuestas con el estado que dice cada una.

## Lo que se decidió el 3 de diciembre de 2026

El fundador decidió, en ocho rondas de preguntas, cómo se postula con criterio,
cómo responde el negocio, los seis sellos de la empresa y las tres señales de
la persona. Está en
[talento-postular-con-criterio-y-sellos.md](talento-postular-con-criterio-y-sellos.md).
Después pasó por una revisión adversaria de seis lentes y cuatro rondas más de
decisiones. Cambia tres cosas de esta página: los tres gestos pasan a ser tres
toques al revisar (♥ Me interesa, ★ Para otra oportunidad y ✕ Esta vez no),
la calificación de la empresa se muestra con compromisos desde el primer día y
seis sellos, con las franjas como detalle, y la regla de las listas de «no
contratar» pasa a decir «compartidas entre negocios».

## Lo que se decidió el 5 de diciembre de 2026

La fundadora decidió el diseño «Su próximo paso, con pruebas» (la tarjeta de
tres elementos y el aviso de seis bloques) y cómo gana dinero Talento con el
ERP: gratis hasta llenar la zona, créditos de urgencia como puente y pagar los
sueldos con Coddvisor como motor. Está en
[talento-su-proximo-paso.md](talento-su-proximo-paso.md), con un prototipo
corto en [`prototipos/talento-proximo-paso/`](../../../prototipos/talento-proximo-paso/LEEME.md).
Cambia «Los planes» de esta página: los tres avisos gratis al mes pasan a
«gratis hasta llenar la zona», y los importes de esa sección quedan como
hipótesis hasta el piloto.

## Lo que se decidió el 6 de diciembre de 2026

La fundadora decidió las palabras y el trato de Talento: una idea, una palabra,
en tres capas (buscar, animar y firmar), «empleado» nunca en pantalla, «vacante»
fuera de ella y un «no» que siempre deja un camino. Está en
[talento-su-proximo-paso.md](talento-su-proximo-paso.md), «Las palabras y el
trato, decididos el 6-dic-2026». Donde esta página dice «★ Para otra
oportunidad», vale «★ Para la próxima» para el dueño y «★ Le tienen en cuenta»
para la persona.

El primer día y la primera semana (lo acordado, la víspera, la llegada y el
reemplazo) se decidieron el mismo día: están en
[talento-primer-dia-y-semana.md](talento-primer-dia-y-semana.md).

## Lo que se decidió el 6 de diciembre de 2026: construir Talento de verdad

Coddvisor Talento se construye de verdad en el monorepo nuevo, como la **ola
5**. El número la nombra, no la ordena: va después de la ola 0 y antes de la
ola 1, y corre con la ola 0 abierta (`../../bases/07-primer-alcance.md`). Lo que
pide está en `../RF-TAL.md`, y sus módulos, en
`../../modulos/identidad.md` y `../../modulos/empleo.md`.

La fundadora decidió cuatro cosas:

- **D1, el ensayo de salida de la ola.** Se construye con cuentas de prueba y
  datos inventados. El ensayo de salida se hace con gente real y sus propias
  cuentas solo si para entonces el abogado entregó el aviso de privacidad y el
  consentimiento, y el banco de datos de postulantes está inscrito. Si no, se
  hace con cuentas de prueba creadas por el equipo, en un entorno de prueba
  alojado por el mismo camino que producción. (Cambio del 10-dic-2026: no hay
  cuentas ni entorno de prueba. El ensayo espera a lo legal y corre en la
  base de Talento, con una apertura cerrada, abajo.)
- **D2, la conversación.** Entra al final de la ola, con un aviso para no
  escribir datos sensibles y sin búsqueda sobre los mensajes (RF-TAL-13).
- **D3, el abogado.** Se contrata ahora, en paralelo con los papeles y el
  primer esqueleto, con la lista de preguntas de abajo. Lo contrata un
  administrador del repositorio: desde el repositorio no se compra ni se
  contrata nada.
- **D4, la cola del equipo.** El primer aviso de cada negocio lo leen la
  fundadora y un administrador del repositorio, con un rol del equipo fuera de
  los negocios (`control.equipo_coddvisor`), segundo paso obligatorio y cada
  lectura anotada. No ven postulaciones, salvo las de un aviso reportado
  (RF-TAL-06). (Cambio del 23-dic-2026, R50, aprobado por FA: hasta antes de abrir
  Talento, revisar avisos se abre entrando con Google, sin el segundo paso. Se paga
  que quien tenga el Google de una persona del equipo puede revisar como ella. Los
  accesos lo siguen pidiendo. `../rondas/r50-revisar-sin-el-codigo/`.)

**Construir no es abrir.** Hasta que se cumpla toda esta lista, nadie fuera de
la lista de invitados crea una cuenta en Talento. Cumplir la prueba de la ola 5
no la reemplaza. (Cambio del 14-dic-2026: antes decía que talento.coddvisor.com
seguía mostrando el prototipo y que `desplegar-talento.yml` publicaba solo el
prototipo. Desde la primera publicación real de R9 (A10), la dirección mostrará la web
real, con la entrada cerrada y sin buscadores, y la maqueta ya no se publica;
ver «Lo que se decidió el 14 de diciembre de 2026».)

### La lista para abrir

Lo legal:

- El abogado responde: el RENAPE; quién responde por qué dato (Coddvisor como
  titular del banco; mostrar una postulación es una transferencia; el negocio
  es encargado de los datos de sus integrantes); la discriminación; el libro
  de reclamaciones; los plazos de conservación; la regla para convertir el
  sueldo mínimo; el oficial de datos personales y las medidas de seguridad
  escritas (DS 016-2024-JUS); y las 13 preguntas de
  [talento-postular-con-criterio-y-sellos.md](talento-postular-con-criterio-y-sellos.md).
- El aviso de privacidad, las condiciones de la cuenta y las de los negocios,
  con su cláusula de encargo, y los textos de consentimiento con su versión.
- Los bancos de postulantes y de verificación inscritos en el Registro
  Nacional de Protección de Datos Personales.
- RNF-PRI-02, con su constancia y su ensayo de 48 horas, y el protocolo de
  trata.
- RNF-PRI-04, con su constancia: el flujo de datos fuera del país.
- Lo que R3 sembró y el abogado confirma: la edad mínima para postular (18),
  el texto del consentimiento (versión 1, de prueba), los motivos de «Esta
  vez no» («le faltó experiencia», solo si el aviso la pidió, y «eligió a otra
  persona») y los 10 días sin respuesta que liberan el cupo.
- Lo que R4 sembró y el abogado confirma: el aviso fijo de la conversación
  (no escribir datos de salud, el DNI ni la religión, y nunca pagar para
  postular ni para empezar).
- Lo que R5 sembró y el abogado confirma (decisiones D7 y D8 del plan de R5):
  los días para vaciar una postulación desde que terminó su aviso (730), los
  días de una postulación vista (730), los días de un perfil sin uso (730),
  los días de quién reportó en un caso resuelto (180) y las horas entre una
  consulta del RUC y la siguiente (24), todos con fecha en la política de
  empleo (RF-TAL-04 y RF-TAL-20).
- Desde cuándo corre el plazo de una postulación a un aviso que se vuelve a
  publicar. Hoy cuenta desde que termina la última publicación: un aviso que
  se republica cada mes no vacía nunca las postulaciones de la primera
  (plan de R10, «Riesgos»).
- Lo que R6 decidió y el abogado confirma (decisión 6 de R6): que quien
  postuló y después se sumó al negocio no lea su propia postulación, y si
  basta con eso o hace falta más (que no responda ni la vea en la lista).

Lo técnico:

- El ensayo de salida de la ola 5 hecho y pasado, como dice
  [talento-ensayo-de-salida.md](talento-ensayo-de-salida.md): quién
  participa, cuándo se hace, la base, el otro lado, las tareas, cómo se mide
  y qué se anota. Sus cuatro pruebas automáticas ya corren con cada cambio,
  en PGlite; la parte de RNF-SEG-01 en un proyecto real va en la línea de
  abajo. Corre en la base de Talento, con la apertura cerrada de R9
  (decidido el 10-dic-2026, abajo).
- HAB-01 y HAB-06.
- RNF-SEG-04: la restauración ensayada, y olvidar de nuevo después de
  restaurar.
- RNF-SEG-01 en un proyecto real.
- `anonimizar_vencidos` y `revisar_ruc` corriendo en el proyecto real, con
  la cola y el reloj de la base (R9). Su lógica ya está construida (R5,
  RF-TAL-04 y RF-TAL-20).
- El camino para que el dueño real de un RUC lo reclame si otro lo registró
  primero: un caso de la cola del equipo, con su pantalla. Desde R10, un RUC
  tiene un solo negocio, y quien llega primero deja fuera al dueño (decidido
  el 9-dic-2026, abajo). (Cambio del 20-dic-2026, R27: lo decidió la
  fundadora. Al principio lo resuelve el equipo a mano, con una cola de
  pedidos y la Ficha RUC como prueba, y pasa a plazos automáticos, 15 días para
  que el primero confirme que es suyo, si los pedidos pasan de unas 20 al mes.
  Las tandas lo atienden dentro de Talento y no fuera. Un negocio que usa el
  sistema de gestión no pasa por ese camino. R14 sigue en pausa.
  `rondas/r27-reclamo-del-ruc/especificacion.md`; a aprobar por la fundadora.)
- El inventario de dónde quedan datos de una persona: tablas, registros,
  trabajos, copias y la puerta.
- La puerta `coddvisor-talento` construida (su diseño está en
  `../../modulos/empleo.md`). Guardar en el borde y cambiar el secreto sin corte
  esperan su señal (17-dic-2026, abajo).
- DMARC.
- La ronda de apertura (R21): privacidad y términos aceptados, inventario,
  volver a olvidar, abrir y cerrar, buscadores, pausar un negocio y la dirección
  del local de quien pide que lo olviden (17-dic-2026, abajo).
- Una ronda propia contra el abuso: frenar las frases que discriminan, alertar
  los pagos y leer antes los avisos con viaje o alojamiento.
- R8, antes de abrir al público y no antes de las tandas.
- La web real con el diseño que aprobó la fundadora el 7-dic-2026 (R12,
  decidido el 9-dic-2026, abajo). Cada pantalla se ve como su par en la
  maqueta navegable, `prototipos/talento/`, salvo los datos (cambio del
  29-dic-2026, abajo; antes, `prototipos/talento-rediseno/`). Sin esto, el
  público abriría otro diseño que el del prototipo.
- Sacar Zod de la web real (R23, `../rondas/r23-la-web-sin-zod/`). El 17-dic-2026
  pesaba 895 KiB y sin Zod, unos 505: el techo pasa a 570 KiB, y los 300 de
  EX-20 quedan como meta sin fecha (antes, decidido el 10-dic-2026, abajo, en
  R12, se esperaba llegar a 300).
- Quitar la lista de invitados de la apertura cerrada (R9, decidido el
  10-dic-2026, abajo). La dirección será la del producto desde la primera publicación real de R9
  (A10): llevar talento.coddvisor.com al producto ya no es parte de abrir.
- R34, cerrar no evita el retiro (`../rondas/r34-cerrar-no-evita-el-retiro/`,
  aprobada por FA el 22-dic-2026): un negocio reportado no puede librarse del
  corte de R28 cerrando su aviso antes de que el equipo decida. Sin esto, el
  primer negocio que cierre a tiempo conserva los datos de quienes lo reportaron.
- R32, la entrada no llena la base (`../rondas/r32-la-entrada-no-llena-la-base/`,
  aprobada por FA el 22-dic-2026): empezar a entrar deja de escribir en la base
  y tiene un tope de 30 veces por minuto por conexión. Sin esto, desde afuera se
  puede llenar la base y dejar a Talento sin servicio. La regla de Cloudflare
  que suma esa ronda es una capa más, no parte de este requisito. (Construida el
  25-dic-2026, en dos solicitudes. La revisión adversaria de la segunda, T10,
  sigue sin marcar en la ronda, y fuera del código quedan T11 a T13.)
- Estrenar el segundo paso (RF-NEG-15,
  `../../funciones/2026-12-23-estrenar-el-segundo-paso/`, a aprobar): anotar la app
  de códigos pide probar otra vez quién es y espera antes de dar accesos, y el
  equipo puede quitar una app que ya vale. Falta decidir también cómo comprueba el
  equipo quién es una persona que no conoce. Sin esto, quien use la computadora que
  una dueña dejó abierta anota su propio celular y ella pierde el suyo. (Se anota el
  23-dic-2026. La solicitud Coddvisor/coddvisor#275 de R6 lo dejaba en esta lista y
  no se había escrito.)

Lo que se contrata y se decide (lo pide un administrador del repositorio):

- Nada que contratar para el servidor ni los trabajos: corren en el plan Pro
  que ya se paga (R9, decidido el 8-dic-2026).
- La base de Talento: un proyecto propio en el plan Pro, de unos USD 10 al
  mes, por confirmar en la factura, desde el ensayo (R9, decidido el
  10-dic-2026, abajo). No puede entrar a la base del sistema mientras
  convivan las dos historias de migraciones, porque crean los mismos
  esquemas (`nucleo`, `control`, `identidad`, `portero`). Lo crea un
  administrador.
- El padrón de SUNAT vive en la base, guardado solo con lo que responde la
  consulta (R9, decidido el 8-dic-2026).
- Quién atiende la cola del equipo, con segundo paso. Desde R50 (23-dic-2026) la cola
  se abre sin él mientras Talento está cerrado: antes de abrir se cierra esa regla
  (`../rondas/r50-revisar-sin-el-codigo/tareas.md`, T16) y cada persona del equipo
  prepara su app una semana antes.
- El CV y su escáner quedan fuera de la ola y no bloquean abrir.
- El plan Team de GitHub (US$ 16 al mes con 4 integrantes), antes de la
  primera persona de fuera del equipo: enciende la copia de cada noche, que
  guarda también fuera de la base la lista de quienes pidieron que los
  olviden (21-dic-2026, abajo). Lo contrata un administrador. (Nota del
  22-dic-2026, papel al día.)

## Lo que se decidió el 7 de diciembre de 2026: postular y leer (R3)

La fundadora aprobó cuatro reglas de la rebanada R3:

1. Ver la lista de postulaciones de un aviso no gasta lecturas: la lista no
   trae datos personales. Solo abrir una postulación gasta una lectura del día.
2. Releer la misma postulación el mismo día no gasta otra lectura: cuenta una
   vez al día, en el día del local del aviso.
3. Quien retiró su postulación no vuelve a postular al mismo aviso.
4. Un integrante activo de un negocio no postula a un aviso de ese negocio.

Lo legal que R3 dejó sembrado queda en la lista para abrir, para que lo
confirme el abogado.

## Lo que se decidió el 7 de diciembre de 2026: la entrevista y la conversación (R4)

La fundadora decidió cinco puntos de la rebanada R4:

1. **Dónde es la entrevista.** Al proponerla, el negocio elige la modalidad:
   «en el local» (el local del aviso, con su dirección ya revisada) o «por
   llamada» (una llamada o videollamada al celular de la persona, a la hora
   acordada). Nadie escribe enlaces ni direcciones a mano. La persona ve la
   modalidad antes de aceptar. El motivo: ahorrarle el pasaje en un primer
   filtro. (Cambio del 12-dic-2026, decidido por la fundadora: la primera
   entrevista es por llamada salvo un local verificado de una persona
   jurídica; vea «Lo que se decidió el 12 de diciembre de 2026: la primera
   entrevista».)
2. **El celular, con ventana y rastro.** El negocio ve el celular desde que la
   persona acepta hasta 24 horas después de la hora de la entrevista
   (`talento.horas_celular_despues`, un dato con fecha). Si la entrevista se
   cancela, se oculta en el acto. Cada vez que el negocio lo ve queda
   anotado, y la persona ve en Mis postulaciones cuándo lo vio. Si un negocio
   cancela 3 entrevistas aceptadas en 30 días (datos con fecha), entra en la
   cola de revisión del equipo de Coddvisor. Posible mejora, no para ahora:
   un número puente que oculte el número real. Requiere contratar telefonía,
   y eso lo decide un administrador del repositorio.
3. **La dirección exacta se ve al aceptar**, no al recibir la invitación, como
   pide RF-TAL-11. Antes de aceptar, la persona ve el día, la hora, la
   modalidad y el distrito.
4. **Los mensajes no tienen tope visible.** La persona puede silenciar las
   notificaciones de una conversación y bloquear al negocio: ya no le escribe,
   no la vuelve a invitar, y ella puede reportarlo. Hay un freno contra el
   abuso de 180 mensajes al día por postulación y por lado
   (`talento.mensajes_por_dia`, un dato con fecha).
5. **No se propone entrevista con el aviso pausado o cerrado.**

El aviso fijo de la conversación va a la lista para abrir, para que lo
confirme el abogado.

## Lo que se decidió el 8 de diciembre de 2026: integrantes (R6)

Siete puntos de la rebanada R6, aplicados con la recomendación del plan. La
fundadora puede cambiarlos:

1. **El segundo paso para lo que da acceso.** Invitar, cambiar el rol y
   reactivar a alguien suspendido piden el segundo paso dado en la sesión, con la misma app de
   códigos del equipo de Coddvisor. Suspender y dar de baja no lo piden:
   quitan acceso y son lo que se hace en una emergencia. Se cambió
   `02-base-de-datos.md`, «Lo grave», en la misma solicitud.
2. **La invitación es un enlace.** De un solo uso, atado al correo invitado,
   con un alta permitida que vence con la invitación (7 días,
   `identidad.dias_de_la_invitacion`). Se comparte copiándolo o por WhatsApp:
   no hay proveedor de correo.
3. **El tope es un derecho del plan.** `identidad.integrantes_por_negocio`
   cuenta las membresías activas y las invitaciones pendientes. De fábrica,
   del prototipo: gratis 1 (solo la dueña), contrata seguido 3, varios locales 10.
4. **Sumar un local.** Una puerta mínima, `identidad.agregar_local`, y
   `POST /api/negocio/locales`, solo para quien administra todo el negocio
   (hoy, el dueño): el panel «Sumar un local» del prototipo. Todavía no tiene
   un tope por plan.
5. **El encargado no invita todavía.** Su fila en `identidad.rol_que_se_da`
   no se siembra en R6: llega con su prueba en la ola 0.
6. **Quien postuló y después se suma al negocio** no lee su propia
   postulación ni la toca por ninguna puerta del negocio (CV093), y la lista
   del aviso se la marca. Va a la lista para abrir, para que lo confirme el
   abogado.
7. **A quien está de baja no se lo reactiva: se lo invita de nuevo.** Lo
   decidió la fundadora con la revisión adversaria de R6. Reactivar o cambiar
   el rol de alguien de baja responde que hay que invitarlo
   (`identidad.errores.de_baja_se_invita`, 409). Al aceptar la invitación
   nueva vuelve con la misma membresía y el rol nuevo.

**Recuperar la app de códigos** (decidido por la fundadora el 12-dic-2026).
Quien pierde el teléfono con su app de códigos la recupera con «entrar con
correo y clave», cuando se construya. Hasta entonces, la recupera el equipo
de Coddvisor revisando la identidad de la persona; nunca por un pedido que
llega sin esa revisión. (Cambio del 23-dic-2026, aprobado por FA: la recupera
siempre el equipo, también cuando exista entrar con correo y clave, porque quien
usa el correo abierto de la persona podría crear esa clave.
`../../funciones/2026-12-23-estrenar-el-segundo-paso/especificacion.md`,
«Aclaraciones».)

## Lo que se decidió el 8 de diciembre de 2026: cerrar un aviso (R8)

Hasta R7, cerrar un aviso era un toque sin confirmar y no le avisaba a nadie:
quien postuló seguía viendo «Esperando respuesta» de un aviso que ya no
existía. Lo mismo pasaba cuando el aviso vencía solo, que es como terminan casi
todos. Y cerrar es la única forma de corregir un aviso publicado (CV045). La
fundadora decidió once puntos (RF-TAL-23):

1. **Cerrar pregunta por qué.** «Ya encontré a alguien o ya no lo necesito»
   le responde a quien esperaba; «Lo voy a corregir» no le avisa a nadie. Así
   Rosa arregla un turno mal escrito sin perder a sus postulantes.
2. **Se le responde solo a quien nunca recibió respuesta.** Pasa a «El aviso
   se cerró», con avisos parecidos como paso, y su cupo se libera. Lee el
   hecho, no el motivo: «El negocio cerró este aviso» o «Este aviso terminó su
   plazo». El motivo es del negocio, y la persona gana más con el paso
   siguiente que con saber si eligieron a otra.
3. **Quien está en Me interesa sigue su proceso entero.** El sistema todavía
   no sabe a quién contrató el negocio: avisarle a todos le diría «cerró el
   aviso» a la persona contratada. El negocio conversa, propone una entrevista
   nueva y responde, y Talento le recuerda cuántas siguen esperando. Cambian
   tres reglas de R4 para ese caso: el negocio sigue viendo esas
   postulaciones, la conversación sigue y se puede proponer una entrevista
   nueva. Así una panadería que entrevista y después toma un día de prueba
   termina sin volver a publicar.
4. **Sin deshacer.** La confirmación dice quién recibe qué, y al confirmar sale.
   Si se equivocó, lo publica otra vez. La maqueta y el prototipo dejan su
   «Deshacer» al cerrar.
5. **Corregir tiene su propio plazo**, de 10 días desde el cierre. Es un dato
   aparte de los 10 días de respuesta (RF-TAL-15), aunque hoy valgan lo mismo:
   son dos ideas, y bajar uno no debe bajar el otro sin que nadie lo decida.
   Si el aviso no vuelve en ese plazo, quien esperaba lo lee cerrado.
6. **Corregir no cuesta.** Volver a publicar dentro del plazo no gasta una
   publicación y conserva la fecha de vencimiento, para que corregir no sirva
   para alargar el aviso gratis. Nadie debe dejar un error publicado por
   ahorrar una publicación.
7. **Si la corrección cambia lo que la persona aceptó**, ella ve lo que aceptó
   y lo que dice ahora, lado a lado, y sigue esperando sin hacer nada. Pedirle
   que confirme le quitaría el lugar a quien no entra a tiempo.
8. **El aviso que vence solo le responde igual**, al leer, sin un trabajo que
   pueda fallar. El que retira el equipo por un reporte queda para otra ronda.
9. **Quien no recibió respuesta puede volver a postular** si el aviso que
   terminó se publica otra vez (la contratación no resultó). A quien el
   negocio ya respondió no se le vuelve a abrir la puerta.
10. **Me interesa tiene salida.** Hasta R8, el negocio no podía responderle a
    quien estaba en Me interesa: solo la persona podía retirarse. Con el
    aviso cerrado y Me interesa vivo, el recordatorio de «siguen esperando»
    sería un número que nunca baja. Desde R8, el negocio responde Para la
    próxima o Esta vez no después de Me interesa (RF-TAL-12).
11. **Lo que se corrige se puede terminar.** Si el negocio decide no volver
    a publicarlo, «Ya no lo voy a publicar» le responde a quien esperaba en
    ese momento, sin hacerlo esperar el plazo entero.

## Lo que se decidió el 8 de diciembre de 2026: dónde corre Talento (R9)

Hasta R8, los documentos se contradecían. El 26-nov-2026 se decidió que el
sistema corre sin un servidor alquilado y sin gasto nuevo
(`../../propuestas/donde-corre-el-sistema.md`). Después, el stack del
monorepo nuevo eligió un servidor de Node alquilado aparte, y la lista para
abrir de abajo decía «contratar Supabase y Fly». La fundadora pidió revisar
qué conviene sin perjudicar lo que ya corre y sin cobros extras, y decidió
seis puntos (la ronda que los construye:
`../rondas/r9-entorno-de-prueba/especificacion.md`):

1. **Talento corre en lo que Coddvisor ya paga, como el sistema de hoy.**
   El servidor es una función de Supabase en São Paulo, detrás del
   repartidor de Cloudflare que ya existe. En producción, el servidor y los
   trabajos caben en el plan Pro que ya se paga; no se contrata un servidor
   aparte ni se registra una tarjeta nueva. Así hay una sola forma de correr
   un servidor en Coddvisor. El código se sigue escribiendo y probando en
   Node. La base de producción de Talento es otra pregunta, que sigue
   abierta en la lista para abrir. (Se decidió el 10-dic-2026, abajo: un
   proyecto propio en el plan Pro.)
   - Se descartó un proyecto de base pagado aparte (unos USD 10 al mes) con el
     servidor alquilado (gratis hasta USD 5 al mes, pero con tarjeta y sin
     tope: al pasarse, cobra solo). Cobra desde el primer mes y deja dos
     formas de correr un servidor. Se descartaron también los alojamientos
     gratis: ninguno está en São Paulo sin recuperar las máquinas con poco
     uso, y los motores en el borde de la red no garantizan correr junto a la
     base.
   - Se rompe si el módulo de cuentas no arranca en el motor de Supabase.
     Es lo primero que se prueba en R9; si falla, solo el servidor pasa al
     plan gratis del servidor alquilado, con una alerta de gasto.
2. **Los trabajos de fondo dejan el proceso encendido.** `revisar_ruc` y
   `anonimizar_vencidos` corren como dice la decisión 4 de
   `../../propuestas/donde-corre-el-sistema.md`: una cola en la base, un
   reloj de la base que despierta los trabajos y pasos cortos que guardan
   dónde quedaron. Reemplaza la decisión D10 del plan de R5, que esperaba
   la aprobación de un administrador.
3. **El entorno de prueba vive en un proyecto gratis de Supabase**, en una
   organización aparte y en São Paulo. Cuesta USD 0: tiene un tope de
   500 MB, se pausa tras 7 días sin uso y no hace copias solo, así que usa la
   copia cifrada de cada noche. Lo crea un administrador. Sirve también para
   las pruebas pendientes del sistema en un proyecto real. (Reemplazado el
   10-dic-2026, abajo: no hay entorno de prueba aparte.)
4. **La consulta del RUC es real**, contra el padrón de SUNAT, que se trae
   solo una vez al día. Del padrón se guarda solo si el RUC existe, si está
   activo y si está habido: ni nombres ni direcciones. Un RUC que empieza con
   10 lleva el DNI de su dueño, así que lo guardado entra al inventario de
   datos personales. Si el padrón no llega, se usa el último hasta 3 días
   (RF-TAL-04).
5. **La base de prueba cuenta como real.** Nadie escribe en ella a mano: la
   marca de prueba y las altas van por un flujo revisado. Un asistente de IA
   solo la lee. (Desde el 10-dic-2026 no hay base de prueba: la de Talento es
   real desde el primer día, con las mismas reglas.)
6. **Los RUC que empiezan con 99 valen solo en una base marcada de prueba.**
   Ningún RUC del Perú empieza así. Con ellos publican los dueños del ensayo
   que usan datos inventados; la base real los rechaza siempre (RF-TAL-04).
   (Quitado el 10-dic-2026, abajo: no hay datos inventados ni RUC 99.)

## Lo que se decidió el 9 de diciembre de 2026: R8 después de revisar la base

Antes de escribir el código de R8 se revisó la base entera contra los
requerimientos y contra el plan
([talento-revision-de-la-base.md](talento-revision-de-la-base.md)). La
revisión encontró que el plan aprobado le devolvía el celular de quien postuló
a un negocio que no debía recibirlo: al de un aviso pausado por el RUC que
después cerraba, y al de un aviso retirado por el equipo que después
guardaba. Eso se corrigió sin preguntar, porque el plan ya decía que esos
avisos no entregan el celular. La fundadora decidió cuatro puntos:

1. **Retirar lo que ya se cerró no quita volver a postular.** Si Ana limpia
   su lista retirando lo que leyó como cerrado, igual puede postular cuando
   el aviso vuelve (RF-TAL-08). Retirar borra su copia y su celular.
2. **«Esta vez no» sobre una entrevista aceptada es una cancelación.** Si
   el negocio responde así a alguien con una entrevista aceptada que todavía
   no ocurre, la entrevista se cancela y cuenta como cancelación del negocio
   (RF-TAL-14). Si no, sería una puerta para cancelar sin que se note.
3. **Cada opción del aviso conserva su número al corregir.** Así Ana ve su
   opción de antes y la de ahora sin un dato aparte que la una.
4. **La base misma rechaza un paso no permitido** de la postulación, como
   volver de «Esta vez no» a «Esperando respuesta». Hoy hay 19 lugares que
   cambian ese estado y solo dos lo revisaban.

## Lo que se decidió el 9 de diciembre de 2026: los cimientos antes de migrar

La revisión de la base
([talento-revision-de-la-base.md](talento-revision-de-la-base.md)) encontró
seis arreglos que conviene hacer antes de que una base real reciba datos. La
fundadora decidió el orden: **una ronda de cimientos se une a `main` antes
de la solicitud 4 de R9**, la que migra la base de Talento (hasta el
10-dic-2026, la del entorno de prueba).

- **Qué lleva.** Los arreglos 1 a 6 de la revisión, la foto del esquema, los
  nombres de la cola y los casos que faltan en `../RF-TAL.md`. Su número y
  su alcance exacto los pone su especificación.
- **Qué no espera.** R8 y las solicitudes 1 a 3 de R9 siguen como están,
  porque ninguna migra una base real.
- **Por qué.** Ninguna migración llegó todavía a una base real. Hoy, cada
  arreglo cuesta una migración nueva. Con la base de prueba migrada, los
  arreglos 1 y 3 piden reparar una base que ya tiene datos, quizá de
  personas reales (la forma 1 del ensayo de salida).
- **Se descartó** que cada arreglo entre con la ronda que lo toque. Así, los
  arreglos 1 a 5 llegarían cuando alguna ronda pase cerca, quizá después de
  abrir.
- **Se rompe si** la solicitud 4 de R9 migra la base de prueba antes de unir
  la ronda. Desde ese día, el arreglo 1 pide una reparación con datos
  adentro, y mientras tanto las pruebas no ven una fuga entre negocios.

Las preguntas 1, 2 y 4 de la revisión siguen abiertas. La especificación de
la ronda las vuelve a poner, porque la 1 y la 4 cambian lo que la ronda
construye.

## Lo que se decidió el 9 de diciembre de 2026: los cimientos de la base (R10)

R10 arregla lo que encontró la revisión de la base antes de que una base real
reciba datos (`../rondas/r10-cimientos-de-la-base/`). Al aclararla, la
fundadora decidió dos puntos que siguen después de la ronda:

1. **Un RUC, un negocio.** Un RUC tiene un solo negocio activo en cada país.
   Quien llega con un RUC que ya usa otro negocio no abre uno nuevo: lee que
   le pida a su dueño que lo invite (RF-TAL-18). Así nadie multiplica las
   publicaciones del plan ni vuelve a empezar después de que el equipo le
   retira un aviso. Vale también para el sistema (RF-NEG-03).
2. **El «día» de los reportes es el del calendario del país**, para los dos
   topes de RF-TAL-17, como ya cuentan las lecturas. En el Perú empieza a la
   medianoche de Lima.

Además confirmó tres deducciones: lo de una persona olvidada queda eliminado
en todo, también su postulación, y deja de contar en los números del aviso;
las pruebas de RF-TAL-21 y RF-TAL-22 entran en R10; y partir las lecturas
anotadas por fecha sigue en «La lista para abrir».

Al planear R10, la fundadora decidió seis puntos más:

3. **Las puertas tienen tres dueños**, uno por área: el núcleo, las cuentas
   y empleo. Ninguno se salta la seguridad por fila, y ninguno toca lo de
   otra área sin una función de esa área. Se descartó un dueño único: una
   puerta de avisos con un error podría leer la llave que firma quién es cada
   negocio, o hacerse dueña de un negocio ajeno.
4. **La promesa de R10 se corrige.** Con la base corrida como la real, una
   puerta sin filtro hace fallar una prueba solo en las tablas con seguridad
   por fila. Las de control con datos de un negocio solo las cuida la prueba
   de salida. Si llevan la regla se decide antes de abrir («La lista para
   abrir»), sin agrandar R10.
5. **El reclamo del RUC va antes de abrir**, en su propia ronda. Con «un
   RUC, un negocio», quien registra primero el RUC de una empresa real deja
   fuera a su dueño, y publica con la insignia «RUC activo y habido». El
   ensayo usa RUC de sus participantes o inventados. (Cambio del 20-dic-2026:
   es R27, `rondas/r27-reclamo-del-ruc/`.)
6. **Se corrigen los 18 nombres** de los dos productos que no dicen qué
   guardan, y BD-08 acepta `_desde` y `_hasta` en el instante que abre o
   cierra una vigencia. Antes de la primera base real cada nombre cuesta una
   migración; después, dos.
7. **Los tramos del plan usan btree_gist**, la extensión de PostgreSQL que
   Supabase ya trae, para que la base misma rechace dos tramos que se cruzan,
   también si llegan a la vez.
8. **Lo vaciado a los 730 días queda eliminado**, como lo olvidado, y el
   aviso deja de contarlo. Un aviso de hace más de dos años deja de mostrar
   cuántas personas postularon.

Al aprobar el plan, decidió además que la solicitud 4 de R9 espera solo las
solicitudes de R10 que costarían una reparación con datos: la 1, 2, 3, 4 y 6.
La 5 (lo vencido) solo agrega, y la 7 (las pruebas de RF-TAL-21 y 22) no
toca la base.

## Lo que se decidió el 9 de diciembre de 2026: la puerta del negocio solo abre lo suyo (R11)

La revisión adversaria de la solicitud 2 de R10 demostró que la puerta
firmada, el permiso con que una puerta del negocio lee lo de la persona, deja
ver lo de todos los negocios mientras está abierta. La fundadora decidió:

1. **Se cierra en su propia ronda, R11** (`../rondas/r11-la-puerta-del-negocio/`).
   Se descartó cambiar la especificación de R10: tiene solicitudes en curso,
   y reabrirla las frena hasta unir el cambio.
2. **La puerta de un negocio abre solo lo de ese negocio.** Las tres
   aperturas que no son de un negocio (retirar una postulación, olvidar a una
   persona y anonimizar lo vencido) siguen viendo todo, y lo escrito lo dice.
   Se descartó atar también esas tres a un aviso o a una persona: cambia los
   trabajos de olvidar y anonimizar, y agranda la ronda. Se descartó no
   cambiar la base: el hueco llegaba a la base real, con la prueba de salida
   como única red.
3. **Se rompe si** una cuarta puerta abre sin negocio y nadie lo nota. Por
   eso cada apertura sin negocio lo dice, y una revisión automática frena la
   que no está en la lista.

Al planear R11 decidió tres puntos más; los dos primeros, con un análisis
de escala:

4. **La revisión de un reporte por el equipo es una puerta del negocio
   reportado.** Ya abría con ese negocio firmado. Con cien mil negocios, un
   error en ella toca a lo más ese negocio, no a todos, y deja listo que el
   equipo vea las postulaciones del aviso reportado cuando haga falta
   (RF-TAL-06).
5. **Cada fila de la postulación guarda su negocio**, atado por la base al
   dueño del aviso, y la regla compara ese dato de la fila. Medido con la
   décima parte del volumen de tres años, cuesta lo mismo que hoy.
   - **Se descartó** preguntar al dueño del aviso en cada lectura: cuesta de
     0,05 a 5 ms más por lectura, sería la única regla del sistema que cruza
     tablas, y la de los mensajes dependería en silencio de la de las
     postulaciones.
   - **Por qué ahora.** Sin datos reales cuesta una migración. Con los 280
     millones de filas de R8, agregarlo cuesta horas de relleno por tandas.
     Es el mismo razonamiento de los 18 nombres de R10.
   - **Lo que deja posible:** la bandeja con todas las conversaciones del
     negocio, que lo suyo baje al teléfono (la sincronización reparte mejor
     con la clave en la fila) y partir una tabla por negocio.
   - **Lo que cuesta:** unos 16 bytes por fila, cerca de 4,5 GB con el
     volumen de R8, un 6 % del total.
   - **Se rompe si** una pantalla de la persona agrupa sus postulaciones por
     ese dato: dos avisos de un RUC de persona natural, que no dicen su
     nombre, se verían como del mismo dueño. Hoy ninguna respuesta a la
     persona lo trae.
6. **La cuenta de cada fila es la de su postulación.** El mismo disparador
   que copia el negocio copia la cuenta de quien postuló, y ninguna puerta
   puede dejar una fila con la cuenta de otra persona. Se descartó una clave
   entre tablas, porque al olvidar a una persona la base vacía la
   postulación antes que su historia, y una ronda propia, porque traba otra
   vez las mismas tablas. **Se rompe si** alguien vacía la cuenta de la
   postulación y olvida la de sus hijas: la persona sigue viendo filas
   suyas, sin que le lleguen a otra.

## Lo que se decidió el 9 de diciembre de 2026: la web real con el diseño aprobado (R12)

La fundadora aprobó la maqueta del rediseño el 7-dic-2026, pero solo la lleva
el prototipo. La web real, la que se abre al público, tiene otro armado, y
ninguna ronda la llevaba al diseño aprobado. La fundadora decidió:

1. **Se lleva en su propia ronda, R12, antes de abrir**
   (`../rondas/r12-la-web-con-el-diseno-aprobado/`). Entra en «La lista para
   abrir». Se descartó abrir con el diseño de hoy y cambiarlo después: los
   primeros negocios aprenderían una pantalla y la verían cambiar. **Se rompe
   si** la ronda se alarga tanto que retrasa la apertura más que lo legal.
2. **Cuando la maqueta contradice un requerimiento aprobado, manda el
   requerimiento**, y la maqueta se corrige para decir lo mismo. Eran cinco
   puntos, y al planear se sumó un sexto (punto 4, abajo):
   - el nombre del negocio en la lista pública (RF-TAL-07);
   - abrir sola una ficha, que gasta una lectura del día (RF-TAL-10);
   - ordenar o contar requisitos en postulantes (RF-TAL-21);
   - la línea de servicio privado (RF-TAL-19);
   - deshacer una respuesta a quien postuló (R8).

   Se descartó cambiar los requerimientos: dos tocan lo que revisa el
   abogado. **Se rompe si** la maqueta vuelve a cambiar sin mirar los
   requerimientos.
3. **La ronda viste solo lo que la web real ya hace.** Lo que la maqueta
   muestra y pide datos que el servidor no guarda queda fuera. Se descartó
   traerlo todo ahora: son más de diez funciones con datos nuevos, y
   retrasarían la apertura varias semanas. **Se rompe si** una pantalla queda
   tan simple que el negocio no la reconoce del prototipo. Entonces esa pieza
   pasa adelante en la lista de abajo.

Al planear R12, el 10-dic-2026, la fundadora decidió cuatro puntos más:

4. **Cuando la maqueta contradice una regla de las bases, también manda la
   base.** Lo que se toca mide 48 px, nada lleva sombra en reposo, un enlace
   va subrayado, y las letras, los radios y los movimientos son los comunes.
   Retirar una postulación tampoco ofrece «Deshacer» (RF-TAL-09). Se
   descartó cambiar las bases para que la web sea idéntica: botones más
   chicos en un celular barato, y otra vez dos formas de cada cosa. **Se
   rompe si** la web se ve tan holgada que deja de parecerse a la maqueta.
   Entonces se corrige la maqueta, no la regla.
5. **El peso del JavaScript se cuenta sin comprimir**, como en `sistema/`,
   porque el celular lee todo aunque baje comprimido. Sacar Zod es su propia
   ronda, antes de abrir. Se descartó contar en gzip: la web ya cumpliría,
   pero el teléfono seguiría leyendo 840 KiB. **Se rompe si** sacar Zod
   obliga a duplicar las reglas de los contratos en la web.
6. **Los cortes comunes de pantalla son 760, 980 y 1200 px**, los de las dos
   maquetas. Se descartó sumar estos y dejar 1024: dos cortes a 44 px, y uno
   que ningún diseño usa. **Se rompe si** la web del sistema necesita 1024:
   será un cuarto corte con nombre.
7. **La letra de Talento es una variante con nombre de las medidas
   comunes**, que solo cambia la letra, y una prueba lo vigila. Se descartó
   dejarla en una hoja de la web: podría crecer hasta ser un segundo diseño.
   **Se rompe si** alguien mete colores o radios en esa variante «porque la
   maqueta los tiene»: la prueba lo frena.

Las piezas que quedan fuera, cada una candidata a su propia ronda, con su
requerimiento:

- **Quien busca trabajo:**
  - buscar y filtrar la lista, y las cifras de la portada;
  - Mi camino;
  - Guardados;
  - Novedades con su campana;
  - buscar con Ctrl K;
  - las fotos, el mapa y los bloques del aviso que no tienen datos;
  - los datos nuevos del perfil;
  - filtrar Mis postulaciones por situación;
  - volver al aviso después de entrar.
- **El negocio:**
  - el inicio con «Por resolver»;
  - las cifras de Mis avisos (las toma R43, desde el 23-dic-2026: quedan fuera
    las vistas de cada aviso);
  - las pestañas y las columnas por etapa de Postulantes (las toma R41, desde el
    23-dic-2026);
  - Planes y pagos;
  - Mi negocio;
  - los campos nuevos de Publicar;
  - contratar, el primer día y valorar.

## Lo que se decidió el 10 de diciembre de 2026: la apertura cerrada (R9)

La fundadora no quiere montar y cuidar un entorno de prueba aparte ni datos
inventados. Pidió hacer las pruebas de mejor forma dentro de la propia base
de Talento, y decidió los dos primeros puntos. Los puntos 3 y 4 los trae la
solicitud que cambia R9, y quedan decididos al unirla (la ronda que los
construye: `../rondas/r9-entorno-de-prueba/especificacion.md`):

1. **Talento se monta una sola vez, en su propia base, con una apertura
   cerrada.** Un proyecto propio de Supabase, en el plan Pro y en São Paulo,
   nunca en el proyecto de otro sistema. Hasta abrir, se sirve en una
   dirección provisional y solo entran las cuentas que invita un
   administrador. El ensayo de salida es el primer uso real. Abrir al público
   es quitar la lista de invitados y llevar talento.coddvisor.com al
   producto, sin pasar nada de una base a otra. Reemplaza el punto 3 del
   8-dic-2026. (Cambio del 14-dic-2026: no hay dirección provisional; la web
   real va directo a talento.coddvisor.com y abrir es solo quitar la lista.)
   - Se descartó el entorno de prueba gratis del 8-dic-2026: un segundo
     entorno con sus llaves, su marca y sus datos inventados, que había que
     montar y cuidar. También probar con datos inventados en la base de
     Talento y limpiarlos después: nada se borra, y quedarían para siempre
     junto a los reales.
   - Se rompe si el abogado demora meses: nadie de fuera del equipo entra
     antes de lo legal, y el ensayo no tiene cuándo empezar. La salida sería
     volver a una base de prueba con datos inventados.
2. **La base de Talento cuesta unos USD 10 al mes desde el ensayo**, por
   confirmar en la factura. El servidor y los trabajos siguen dentro del plan
   Pro que ya se paga. Resuelve la pregunta abierta de dónde vive la base de
   producción de Talento.
   - Se descartó esperar a que el monorepo reemplace al sistema en su base:
     el ensayo esperaría a ese reemplazo, que no tiene fecha.
   - Se rompe si la factura trae más que el proyecto de Talento. La revisa un
     administrador el mes siguiente.
3. **Ninguna prueba deja datos inventados en la base de Talento.** Lo que
   una prueba escribe ahí, lo escribe en una transacción que se deshace. Lo
   que solo se ve de una transacción a otra se prueba leyendo, sobre los
   primeros negocios reales, que son del equipo. El guion de los datos
   inventados del ensayo se borra, y con él la regla de los RUC que empiezan
   con 99. Reemplaza el punto 6 del 8-dic-2026.
   - Se descartó sembrar dos negocios inventados para probar: quedarían para
     siempre.
   - Se rompe si el equipo no tiene dos negocios con RUC activo y habido:
     entonces el aislamiento entre transacciones espera al primer dueño
     invitado.
4. **El otro lado del ensayo es el equipo, con sus propias cuentas y
   negocios reales.** Un negocio del equipo publica un aviso que dice que es
   del ensayo, e integrantes del equipo postulan a los avisos de los dueños.
   Al cerrar, cada uno pide que lo olviden: así se comprueba también olvidar
   en la base real.
   - Se descartó el «otro lado» sembrado, de cinco negocios y cinco personas
     inventados.
   - Se rompe si el equipo no alcanza para las sesiones de varios días.
     Entonces las sesiones se juntan en menos días.

Lo que se paga: el ensayo espera a las tres cosas legales de D1, porque los
datos son reales desde el primer día. Conviene escribirle al abogado cuanto
antes.

## Lo que se decidió el 10 de diciembre de 2026: el panel del equipo (R13)

La fundadora pidió ver el tráfico y las estadísticas de Talento como las ve
el equipo en el panel del sitio, quién puede verlas, y revisar desde el
navegador la Ficha RUC de cada negocio. Decidió cuatro cosas, entre opciones
con su recomendación (la ronda que lo construye:
`../rondas/r13-el-panel-del-equipo/especificacion.md`):

1. **Primero se prueba en la maqueta y en el prototipo, y se construye como
   ronda nueva.** La maqueta (`prototipos/talento-rediseno/equipo.js`) y el
   prototipo de talento.coddvisor.com tienen el panel: las cifras y el
   tráfico, los negocios con el plazo de su Ficha RUC (sin plazo desde el
   11-dic-2026: la Ficha es opcional), la cola y quién ve el panel. En el prototipo, el equipo hace ahí lo que antes eran botones
   «Prototipo: el equipo...» en las pantallas del negocio.
   - Se descartó construirlo directo, sin probarlo antes, y esperar a que
     termine R9: el panel real necesita a Talento alojado, pero la
     experiencia se puede probar ya.
   - Se rompe si lo que se prueba en el prototipo no se puede construir igual.
     Entonces la maqueta cambia, para que no haya dos diseños.
2. **El tráfico lo cuenta Talento, en su base.** Por día y por página, sin
   cookies, sin la dirección de quien visita y sin un servicio de afuera, como
   el contador del sitio. No suma un costo. Hasta tener a Talento alojado, el
   prototipo muestra cifras de ejemplo.
   - Se descartó contar talento.coddvisor.com en el panel del sitio: es otro
     proyecto, y R9 dice que Talento no vive en el de otro sistema. También un
     servicio de afuera, aunque sea gratis: lo decide un administrador.
   - Se rompe si contar en la base pesa en las páginas con más visitas.
     Entonces se cuenta aparte y se suma de noche.
3. **La lista de quién ve el panel la sigue cambiando un administrador del
   repositorio**, por un flujo revisado, como pide RF-TAL-06. El panel solo
   la muestra, con el rol de cada uno y lo que leyó y decidió. Los roles son
   tres: solo cifras, revisa y administra (RF-TAL-25).
   - Se descartó administrarla desde el panel, como en el sitio: el equipo
     puede ver datos de personas, y cambiar quién entra pide una revisión.
   - Se rompe si el equipo crece tanto que cada cambio por solicitud frena el
     trabajo. Entonces se cambia RF-TAL-06, a la vista. (Cambio del 23-dic-2026,
     aprobado por FA: pasó. Un aviso esperaba a la única persona que podía
     aprobarlo. R44 deja administrar la lista desde el panel, con invitación,
     `../rondas/r44-el-equipo-se-invita/`; el piso fijo sigue por el flujo.)
4. **El plazo de la Ficha RUC no se alarga.** (Sin efecto desde el
   11-dic-2026: la Ficha es opcional y no hay plazo.) Es parejo para todos: el
   negocio sigue el aviso del plazo y sus avisos vuelven apenas llega la
   Ficha. La Ficha que no se pudo revisar sola espera al equipo, y mientras
   espera el plazo no corre: llegó a tiempo. El equipo la acepta, o no la
   acepta con un motivo de una lista cerrada, que el negocio lee tal cual.
   - Se descartó que el equipo pudiera dar unos días más con un motivo: un
     plazo que se alarga a pedido deja de ser parejo.
   - Se rompe si SUNAT se cae varios días y nadie puede bajar su Ficha.
     Entonces el plazo de todos se corre, como dato, y no a un negocio.

Recibir de verdad la Ficha RUC (la dirección de un solo uso, el correo y la
revisión de la firma) va en su propia ronda, también decidido el 10-dic-2026.
R13 deja el lugar para su plazo y su caso en la cola.

## Lo que se decidió el 12 de diciembre de 2026: lanzar ya, en un proyecto gratis

Se pidió lanzar Talento ya, con lo básico (entrar como negocio o como
persona, publicar, ver avisos y postular, en el plan más bajo), y arreglar
los detalles en la marcha. Lo legal de D1 está listo. No se quiere sumar un
proyecto de Supabase que se cobre. Se decidieron dos cosas, que quedan
firmes al unir la solicitud que las trae:

1. **El camino corto de [talento-primer-lanzamiento.md](talento-primer-lanzamiento.md).**
   Antes del primer uso real van solo R10, solicitud 6, y R9, solicitudes 2
   a 5. R12 (el diseño aprobado), R10 5 y 7, R8 y la ronda de apertura llegan
   después, como actualizaciones. Cambia el punto 1 de la decisión del
   9-dic-2026 sobre R12: los primeros negocios ven un diseño que después
   cambia.
   - Se descartó esperar a R12: con lo legal listo, el diseño pasó a ser lo
     que más atrasa.
   - Se rompe si un negocio o una persona no entiende la web de hoy en el
     flujo básico. Entonces R12 sube de lugar.
2. **La base de Talento es un proyecto gratis, `coddvisor-talento` (desde el
   20-dic-2026, `coddvisor-talento-comunidad`), en una organización de
   Supabase aparte, «CODDVISOR Talento», en el plan gratuito y en
   sa-east-1.** Supabase no mezcla proyectos gratis y pagados
   en una organización. Cuando Talento lo necesite, el proyecto se transfiere
   a la organización Pro sin mudar datos [proveedor]. Cambia, solo en el
   plan de Supabase, el punto 1 de la decisión del 10-dic-2026.
   - Se descartó `coddvisor-sistema`: el sistema y Talento crean las mismas
     tablas (`control.cuenta`, `control.alta_permitida`, entre otras) y la
     primera migración de Talento chocaría con la base en línea. Se descartó
     `coddvisor-web`, el proyecto del sitio: comparte instancia, llaves,
     copia y restauración con el sitio, su conector de IA escribe, y la
     revisión de la base encontró que migrar Talento ahí toca permisos del
     sitio. Se descartó una segunda base de datos dentro de un proyecto:
     Supabase no la documenta y pg_net trabaja con una sola base.
   - Lo que se paga: el proyecto gratis se pausa si una semana tiene poca
     actividad, la base pasa a solo lectura sobre 500 MB, y Supabase no hace
     copias solas [proveedor]. La copia de cada noche de R9 (T44) ya es
     propia.
   - Se rompe si Supabase avisa que va a pausar el proyecto, la base pasa de
     350 MB, o las llamadas a funciones pasan de 350 000 en un mes (umbrales
     propuestos, el 70 % de cada tope). Entonces el proyecto se transfiere a
     la organización Pro, que suma unos USD 10 al mes.

(Nota del 22-dic-2026, papel al día: «lo legal de D1 está listo» no tiene
constancia en el repositorio. El 17-dic-2026 se anotó que el abogado ya
entregó los textos, que todavía no están en el repositorio y entran con la
primera entrega de R21 (`../rondas/r21-la-apertura/especificacion.md`,
«Aclaraciones»). De la inscripción del banco de postulantes no hay ninguna
anotación, y la guía `../../propuestas/banco-de-datos-personales.md` no lo
cuenta entre sus cinco bancos. Lo decidido el 14-dic-2026 (con lo que se
confirmó el 15), el 17 y el 21-dic-2026, más RF-TAL-34, los siguen pidiendo
antes de invitar a alguien de fuera del equipo. Lo acredita un administrador
con una nota fechada aquí, sin subir documentos privados.)

## Lo que se decidió el 12 de diciembre de 2026: la primera entrevista

La fundadora decidió que la primera entrevista de cada postulación se propone
primero por llamada o videollamada. La ronda que lo construye es
`rondas/r15-primera-entrevista/`; la regla y sus casos, RF-TAL-14.

1. **Por llamada, primero.** El negocio ve por llamada elegida y primero, con
   la línea «Conviene conocerse primero por llamada o videollamada, antes de
   que la persona vaya a su local.». El motivo: quien busca trabajo no va a un
   lugar que nadie revisó.
2. **En el local, solo un local verificado de una persona jurídica.** La
   última consulta del RUC dice si es persona jurídica, activa y habida, y el
   equipo de Coddvisor marca la dirección del local, activo, como revisada
   desde el caso del primer aviso: revisa que sea un local del negocio y no
   una casa. La marca vale para esa dirección tal como el equipo la vio: si
   cambia, o si una consulta del RUC posterior ya no dice persona jurídica, ya
   no vale. La base lo mira al proponer, al aceptar y al mostrar la entrevista.
   Revocar la marca se anexa, como todo lo que anota el equipo; quién la marcó
   se vacía con el plazo de lo anotado (R13).
3. **Desde la segunda, como antes.** Con una entrevista realizada, el negocio
   elige libre. Una cancelada no cuenta.
4. **El RUC, cerrado por defecto.** Qué prefijo es de persona jurídica es un
   dato del paquete del Perú, con su fuente. Hoy solo el 20; los 15, 16 y 17
   quedan como «otro» hasta que el contador confirme su clase.
5. **Lo que la base hace cumplir.** La primera entrevista nunca es en el
   local de una persona natural ni en una dirección sin revisar. Desde la
   segunda, rigen las reglas de antes: la base no impide que la segunda de una
   persona natural sea en su local.

### Lo abierto

Queda abierto, para la fundadora. Es la misma lista que las «Dudas» de
`../rondas/r15-primera-entrevista/especificacion.md` (cambio del 20-dic-2026:
antes las dos listas no coincidían). Ninguna está contestada.

- Una primera por llamada aceptada y no hecha se ve «realizada» al pasar su
  hora y abre la segunda en el local.
- La segunda entrevista de una persona natural puede ser en su local, que
  puede ser su casa: ¿se pide algo más, o se queda así? Por ejemplo, que la
  persona confirme que acepta ir a ese lugar.
- Revocar la marca no cancela las entrevistas en el local ya propuestas: la
  persona deja de ver la dirección y no puede aceptarla, pero la entrevista
  sigue propuesta hasta que el negocio la cambie.
- Qué prefijos del RUC, además del 20, son de persona jurídica: los 15, 16 y
  17 quedan como «otro» hasta que el contador confirme su clase.
- Cómo pide un negocio que se revise un local que no salió en su primer aviso.

## Lo que se decidió el 14 de diciembre de 2026: la web real directo en talento.coddvisor.com (R9)

La fundadora decidió cuatro cosas en otra sesión del 14-dic-2026. El
15-dic-2026 confirmó en conversación la entrada solo del equipo (el punto 3),
`noindex` hasta abrir, el mismo Worker `coddvisor-talento` y la primera
publicación real a mano (A10). La ronda que construye todo esto:
`../rondas/r9-entorno-de-prueba/especificacion.md`, «Aclaraciones», y su plan,
decisión 17.

1. **La web real se publica directo en talento.coddvisor.com.** La web real
   (`aplicaciones/talento` con su servidor) va ahí desde el principio, sin una
   dirección provisional. El paso A3 de R9 (la dirección provisional en
   Cloudflare) deja de hacer falta, y el cliente de Google (A4) se arma con
   talento.coddvisor.com desde el principio. Cambia el punto 1 de la decisión
   del 10-dic-2026, que decía «una dirección provisional».
   - Se descartó la dirección provisional: un subdominio más, un cliente de
     Google con otro origen y un cambio de dirección al abrir.
   - Se rompe si la web real, aunque cerrada, no está lista para verse en la
     dirección definitiva. La salida es promover la versión anterior en el
     panel de Cloudflare.
2. **La maqueta sale de esa dirección en el mismo cambio.** La maqueta
   (`prototipos/talento`, que publicaba `.github/workflows/desplegar-talento.yml`)
   deja de publicarse en la solicitud que trae la web real, para que la
   dirección nunca quede vacía. Para comparar el avance, la fundadora usa un
   artefacto aparte con las pantallas reales junto a la maqueta. La maqueta
   sigue en el repositorio como diseño de referencia. Cambia la regla
   «Construir no es abrir» de arriba y la de `07-primer-alcance.md`.
   - Se descartó dejar la maqueta publicada hasta abrir: dos cosas distintas
     en una misma dirección.
   - Se rompe si quien compara necesita ver la maqueta publicada. Entonces
     se le busca otra dirección, a la vista y por su cuenta.
3. **Al principio solo entra el equipo, con su cuenta de Google.** Por el
   permiso de alta que ya existe (`control.alta_permitida`, RF-TAL-01), sin
   abrir el alta a cualquiera: RF-TAL-01 no cambia. Los correos los pone un
   administrador y no entran al repositorio. Se recomendó esto; la fundadora
   había respondido «cualquiera, ya que solo seremos nosotros» y, al
   confirmarlo, que entra el equipo con sus cuentas y que se generen correos
   de prueba. Se leyó como equipo con sus cuentas, y los correos de prueba
   quedan en las pruebas, dentro de transacciones que se deshacen (R9,
   decisión 15): en la base real no se siembran cuentas inventadas.
   - Se descartó abrir el alta a cualquiera: cambia RF-TAL-01 y pide su propia
     especificación, y con la web ya en la dirección definitiva entraría gente
     de fuera del equipo sin lo legal de D1.
   - Se rompe si el equipo quiere sumar a alguien de fuera: cada cuenta nueva
     pide una solicitud, por el flujo revisado.
4. **El proyecto de Supabase ya existe, y el 15-dic-2026 pasó a la
   organización Pro «Coddvisor».** La fundadora lo decidió (unos USD 10 al mes;
   lo relató otra sesión) y confirmó que la transferencia terminó: decisión 16
   del plan de R9. El paso A1 está hecho: el proyecto `coddvisor-talento` (desde
   el 20-dic-2026, `coddvisor-talento-comunidad`), en sa-east-1, se creó en la
   organización gratuita «CODDVISOR Talento». La fundadora dijo que hoy son datos de prueba y que no importan mucho; el plan
   sigue tratando la base como real (nada se borra). Invitar a alguien de fuera
   del equipo todavía espera a lo legal de D1.
   - El 14-dic-2026 se había descartado pasarlo a Pro ese día, para no sumar
     unos USD 10 al mes sin datos de nadie de fuera. La decisión del 15 lo
     cambia.

## Lo que se propone el 15 de diciembre de 2026: la app del teléfono, nativa y aparte

Lo propuso DR, quien lleva la app, el 15-dic-2026. **Decidido: la fundadora
ya lo aprobó.** Lo confirmó DR el 23-dic-2026; la fecha en que ella lo dijo no
quedó escrita. Cambia lo que se decidió el 30-nov-2026 (punto 17, «Cómo se
construye»), que queda como constancia. (Cambio del 23-dic-2026: antes decía
«Todavía no está decidido», que lo decidía la fundadora al aprobar la
especificación de R16 y que hasta entonces regía el punto 17.) La primera
ronda es `rondas/r16-entrar-en-la-app/`; su regla, RF-TAL-28.

1. **Talento tiene su propia app para el teléfono**, nativa, que se baja de la
   tienda de Android y de la de iPhone. Hace lo mismo que la web, ronda por
   ronda, salvo vender: los planes y los avisos extra se contratan solo en la
   web. Es aparte de la app del ERP: dos fichas en las tiendas, como ya
   decía el punto 17, y la app del ERP no lleva nada de Talento («La app
   arranca», tarea T29).
2. **Reemplaza la web envuelta.** El 30-nov se eligió meter las mismas páginas
   en una app, con Capacitor, en parte porque «la misma forma sirve después
   para la caja». El 11-dic la app del ERP se decidió nativa, con Expo
   (`../../consultas/stack.json`), y esa razón cayó. La app de Talento usa los
   mismos cimientos que la del ERP: el tema, los componentes, las pruebas
   en el teléfono y el formato de cada país.
3. **Lo que se paga:** cada pantalla de Talento se hace dos veces, en la web y
   en la app. La web no se va: Google para empleos lee páginas, y quien recibe
   un aviso por WhatsApp lo ve sin instalar nada.
4. **Lo que no cambia del punto 17:** ver un aviso y postular nunca exigen
   instalar, ni entrar antes de ver el sueldo; la app no vende nada; en el iPhone se ofrece «Iniciar
   sesión con Apple», también en la web; las cuentas de las tiendas son de la
   empresa inscrita, y la app llega a las tiendas después de la web.
5. **Sigue abierto el punto 18:** una persona, una sola cuenta, aunque entre
   con Google y con Apple. Entrar con Apple va en una ronda propia, después de
   decidirlo y antes de llevar la app a la tienda de iPhone. Android puede ir
   antes.
6. **Una ola propia, la 7, «Talento en el teléfono».** Corre al lado de las
   demás: la web de Talento cierra la ola 5 sin esperar la app, y la ola 1 del
   ERP no la espera (`../../bases/07-primer-alcance.md`).
7. **Primero, los cimientos compartidos.** Se terminan «La app arranca» y «Tema
   y componentes de la app», y la app de Talento va encima: nada se hace dos
   veces, y la app del ERP los hereda. (Cambio del 23-dic-2026, al retomar
   R16: de la primera ronda se adelanta lo que no dibuja nada en el teléfono,
   que es el taller, el servidor, la base y, de la app, sus paquetes sin
   pantalla y su esqueleto. Las pantallas siguen yendo encima de los
   componentes del teléfono. `../rondas/r16-entrar-en-la-app/especificacion.md`,
   «Aclaraciones».)
8. **El nombre:** «Coddvisor Talento» en las tiendas y «Talento» bajo el ícono,
   donde caben unas 12 letras.
9. **Se entra con Google o con el correo y un código, desde la primera
   versión.** Lo decidió DR el 23-dic-2026, al retomar R16. La app no tiene
   una forma propia: usa los códigos, el correo, los números y los textos de
   la web (R47, RF-TAL-55). Mientras un administrador no encienda el envío de
   correos, la app ofrece solo Google. Se descartó que quien creó su cuenta
   con un código tuviera que entrar desde la web.

## Lo que encontró la investigación

Se revisaron las bolsas de trabajo del Perú y de otros países, sus precios, sus
flujos y las quejas de sus usuarios. Como manda el proyecto, aquí no se nombran
ni se comparan: se cuentan los patrones. Las fuentes con nombre quedaron en
notas privadas, fuera del repositorio. Las páginas de las bolsas no se pudieron
abrir desde la sesión de trabajo; lo que sigue viene de resúmenes de búsqueda y
hay que confirmarlo antes de citarlo en público.

**Cómo cobran.** Casi todas dejan publicar gratis, pero con trampa:

- Cobran por destacar el aviso, por ver los datos o el CV de los postulantes o
  por tener más de un aviso a la vez.
- Algunas cortan el aviso gratis a las pocas postulaciones.
- Otras dan unos pocos avisos gratis al mes y cobran el resto.

Para una microempresa, nadie es gratis de verdad. Dar unos avisos gratis al mes
ya existe. Lo que no existe es no cobrar nunca por ver y hablarles a los
postulantes. Eso es lo que distingue a Talento.

**De qué se queja la gente:**

1. Que nadie responde: es la queja número uno en las encuestas de postulantes.
2. Avisos «urgentes» que siguen publicados por meses.
3. Estafas que cobran «por la planilla», el uniforme o el examen médico.
4. Correos masivos y cuentas difíciles de borrar.

En el Perú, casi siete de cada diez víctimas de estafas laborales fueron
contactadas por publicaciones en internet, según un estudio de Promsex de 2025
([Gestión](https://gestion.pe/peru/como-identificar-ofertas-de-trabajo-falsas-en-redes-sociales-noticia/)).
SUNAFIL advirtió que las ofertas falsas pueden ocultar trabajo forzoso
([El Peruano](https://elperuano.pe/noticia/305493-falsas-ofertas-de-empleo-pueden-ocultar-trabajo-forzoso-sunafil-pide-reportar-casos-de-forma-segura)).

**Lo que funciona en otros países:**

- Mirar y filtrar avisos sin cuenta.
- El sueldo obligatorio para publicar gratis.
- Postular en un toque, con un perfil que se completa poco a poco.
- Que el postulante vea en qué va su postulación.
- Para oficios y turnos, llamar o escribir directo, y las alertas por WhatsApp.

**Lo que falta en el Perú:**

- No encontramos ninguna bolsa privada que avise por WhatsApp. La bolsa
  gratuita del Estado empezó a hacerlo en agosto de 2026
  ([El Peruano](https://elperuano.pe/noticia/298476-mtpe-activa-alertas-laborales-en-whatsapp-y-linkedin-para-acceso-agil-al-empleo-formal-informate-mas)).
- No encontramos ninguna que obligue a la empresa a responder.

*Cambió el 30-nov-2026:* Talento no avisa por WhatsApp. Avisa en la página y
por correo ([talento-avisos.md](talento-avisos.md)), así que ese punto ya no es
un diferenciador.

## Cómo funciona

### Quien busca trabajo

1. Mira y filtra avisos sin cuenta: qué, dónde, horario y «solo RUC activo y
   habido». Cada aviso muestra el sueldo de cada opción, el distrito, qué
   revisó Coddvisor del negocio y cuánto responde.
2. Al postular entra con Google. (Cambio del 30-nov-2026: el celular y un
   código quedan para después. Confirmado el 1-dic-2026: el enlace al correo,
   también.)
3. Llena un perfil rápido, una sola vez:
   - nombre, fecha de nacimiento y distrito (al abrir, solo mayores de 18);
   - oficios, estudios, experiencia y disponibilidad, que se eligen con
     botones;
   - su celular. El negocio lo ve desde que la persona acepta la entrevista
     hasta 24 horas después de su hora, y cada vez queda anotado;
   - su CV, si lo tiene (decidido el 1-dic-2026). Si no, Coddvisor lo arma en
     PDF desde lo que ella envió al postular.
4. Si el aviso tiene varias opciones, elige a cuál postula. Las de prácticas
   solo se abren a quien estudia o egresó. Responde las preguntas de sí o no
   y, si quiere, deja un mensaje.
5. Ve la zona aproximada del local en el mapa. La dirección exacta y el
   punto, desde que acepta una entrevista en el local (cambió el 7-dic-2026;
   antes, desde la invitación).
6. Ve su postulación avanzar: Enviada, Vista, Le interesa, Entrevista y
   Resultado. Una sola postulación por aviso: no hace falta volver a postular
   para que lo vean. Puede retirarla cuando quiera.
7. Cuando la empresa marca ♥, conversan en el chat.
8. Si la empresa no responde en el plazo, el sistema cierra la postulación con
   un mensaje amable y le muestra avisos parecidos.
9. Al terminar, opina de la empresa con preguntas cerradas.

### Quien busca personal

1. Entra con su cuenta de Coddvisor. Si su negocio ya usa Coddvisor ERP, el
   sistema de gestión, sus datos ya están.
2. Cuenta de su negocio, la dirección de su local, y lo verifica por uno de
   los dos caminos («Verificación del negocio», abajo). Sin verificar puede
   preparar un aviso, pero no publicarlo.
3. Publica en tres pasos:
   - **El puesto.** Una plantilla por oficio llena el título, las tareas, lo
     que busca y las preguntas, y todo se puede cambiar. Puede marcar
     «Acepto personas sin experiencia».
   - **Dónde, horario y pago.** Presencial, híbrido o remoto; la dirección
     sale del local y es obligatoria si no es remoto. Después, una o más
     opciones (hasta 4): cada una con su tipo de persona («Tipos de
     trabajador», abajo), su horario y sus horas por semana, su pago fijo o
     un rango aproximado, por hora, por día, por semana o al mes, y sus
     vacantes. El pago es obligatorio y no
     puede bajar del mínimo de ley («El mínimo de ley en cada opción», abajo).
     En las prácticas se llama subvención y tiene sus propias reglas.
   - **Las preguntas y la revisión.** El sistema revisa frases que pueden ser
     discriminación o pedidos de plata. Antes de publicar, la empresa ve cómo
     queda el aviso.
4. Revisa a los postulantes con tres gestos. Cada gesto le manda a la persona
   su mensaje: «le interesa su perfil», «esta vez seguimos con otras
   personas» o «le eligió». Mientras el aviso está abierto, un descarte o
   una contratación se deshacen dentro de un plazo, que es un dato. Cuando
   el aviso cierra, el resultado queda fijo.
5. Invita a la entrevista con día, hora y lugar.
6. Al cubrir las vacantes, cierra el aviso con un toque, y los demás reciben
   un mensaje amable.
7. El aviso vence solo y se renueva con un toque, que usa una publicación del
   mes. No se republica para aparecer arriba.

## Las reglas que corren solas

Son datos, no código (`prototipos/talento/datos.js`). Las cifras son de
ejemplo y se deciden aquí.

| Regla | En el prototipo |
|---|---|
| Publicaciones gratis al mes (publicar o renovar usa una; cerrar no la devuelve) | 3, vuelven el día 1 |
| El aviso vence solo | 30 días |
| Sin respuesta, la postulación se cierra con un mensaje amable | 10 días |
| Sin verificar, el negocio no publica | Con RUC, al momento; sin RUC, revisa una persona en 1 día |
| Avisos activos a la vez del negocio revisado sin RUC | 2 |
| Opciones por aviso | Hasta 4 |
| El pago de cada opción no baja del mínimo de ley | S/ 1,230 al mes desde el 1-oct-2026 (DS 015-2026-TR), S/ 41 por día y S/ 5.13 por hora; parámetro legal con vigencia. El DS 015-2026-TR prevé S/ 1,300 en 2027, pero falta el decreto que fije la fecha (revisado el 16-dic-2026) |
| Las prácticas preprofesionales solo para quien estudia; las profesionales, para egresados | Según los estudios del perfil |
| Opiniones mínimas para mostrar un resumen | 3 (cambio del 30-nov-2026: pasa a 5, contadas por pregunta, porque «¿Le pagaron en la fecha?» solo la responden los contratados; el prototipo todavía dice 3) |
| Postulaciones que un negocio puede leer al día | Por decidir; más bajo para los negocios sin RUC |
| Avisos que revisa una persona antes de publicar | Los que ofrecen viaje pagado o alojamiento, los que marcan las reglas y el primer aviso de un negocio sin RUC |
| Postulaciones mínimas para mostrar la cifra de respuesta | 5 |

## Tipos de trabajador: qué se busca y por dónde empezar

El negocio elige qué tipo de persona busca, y quien busca trabajo filtra por
lo mismo. Son cinco, y son datos (`tiposDePuesto` en
`prototipos/talento/datos.js`):

| Tipo | Para quién | Qué cambia |
|---|---|---|
| **Oficios y atención** | Ventas, cocina, reparto, almacén, limpieza. No pide estudios | Nada: contrato de trabajo y sueldo mínimo |
| **Técnicos** | Estudios en un instituto o un CETPRO | Nada |
| **Profesionales** | Bachiller o título universitario | Nada; suelen pedir CV |
| **Prácticas preprofesionales** | Quien todavía estudia | Es una modalidad formativa (Ley 28518), no un contrato de trabajo: convenio, subvención, seguro, horas máximas y registro en T-Registro |
| **Prácticas profesionales** | Egresados | Igual que las preprofesionales, con otra jornada máxima |

Además, cualquier aviso puede marcar **«Acepta personas sin experiencia»**,
para el primer empleo. Es un filtro en la portada.

**Qué se busca más.** La Encuesta de Demanda Ocupacional del MTPE proyecta
425,625 contrataciones nuevas en el sector privado para 2026
([El Peruano](https://elperuano.pe/noticia/286279-mtpe-peru-generaria-mas-de-425-mil-nuevas-oportunidades-laborales-en-este-2026)).
Las ocupaciones que más se repiten en sus informes son vendedores, personal
de limpieza, de seguridad y asistentes de oficina
([MTPE, 2023](https://www.gob.pe/institucion/mtpe/informes-publicaciones/4479189-demanda-de-ocupaciones-en-peru-2023)).
Entre las carreras técnicas piden gestión y administración, marketing y
contabilidad. No se encontró una cifra de qué estudios contrata la
microempresa; eso se mide con el uso.

**Por dónde empezar: oficios y técnicos.**

1. Es lo que más contrata una microempresa. Su dueña busca quien atienda, cocine,
   reparta o lleve las cuentas, más que un gerente.
2. No pide ningún trámite fuera del contrato de trabajo. El sistema solo
   cuida el sueldo mínimo.
3. Calza con lo que ya tiene el prototipo: perfil rápido, sin CV, desde el
   celular.
4. Es donde las bolsas grandes atienden peor. Los profesionales ya tienen
   dónde buscar, con CV y procesos largos.

**Después, las prácticas.** Interesan a los dos lados: el estudiante gana
experiencia, que la Ley 31396 reconoce para postular al Estado, y el negocio
recibe ayuda que aprende. Pero el negocio carga obligaciones. El prototipo
las muestra antes de publicar:

- convenio con la persona y su centro de estudios;
- seguro contra accidentes o enfermedades;
- registro en T-Registro de SUNAT
  ([SUNAT](https://www.sunat.gob.pe/ayuda/tributos/tregistro-E-P/T-RegistroFormacion-H04.html));
- una subvención no menor al sueldo mínimo en la jornada máxima.

Si el practicante hace un trabajo normal sin formación, la Corte Suprema lo
trata como trabajador
([El Peruano](https://elperuano.pe/noticia/299260-practicante-o-trabajador-corte-suprema-fija-reglas-para-evitar-la-desnaturalizacion)).
Para abrirlas bien hace falta un convenio modelo y que el abogado confirme
tres cosas:

- **La jornada máxima.** SUNAFIL dice seis horas al día o 30 a la semana para
  las preprofesionales
  ([El Peruano](https://elperuano.pe/noticia/302469-haces-practicas-pre-o-profesionales-sunafil-explica-que-derechos-deben-respetar-las-empresas)),
  y otras fuentes dicen 36.
- **El tope de practicantes por número de trabajadores.** (Cambio del
  30-nov-2026: la investigación no encontró un tope para las prácticas
  preprofesionales ni profesionales. Los topes del 20 % son de otras dos
  modalidades, la capacitación laboral juvenil y la reinserción. Lo confirma
  el abogado.)
- **Si una persona de 16 o 17 años puede hacer prácticas.**

**Los profesionales, al final.** Funcionan con lo mismo, pero no son donde
Talento se distingue.

**En el prototipo están los cinco**, para probarlos con dueños:

- En la portada, atajos: Todos, Oficios y atención, Técnicos, Profesionales y
  Prácticas.
- El perfil pregunta los estudios. Quien no estudia no puede postular a
  prácticas para estudiantes, y el sistema le dice por qué.
- Publicar empieza por el tipo de persona. Si son prácticas, muestra las
  obligaciones y cambia «sueldo» por «subvención».

## Los planes

*Qué incluye cada plan, los medios de pago y qué hace falta para cobrar de verdad:
[talento-planes-y-pagos.md](talento-planes-y-pagos.md).*

### Lo que una microempresa necesita

Una microempresa contrata poco y a ratos: una persona para la campaña, otra
cuando alguien se va. Una suscripción mensual no le calza: pagaría meses en
que no busca a nadie. Por eso el plan gratis alcanza para la mayoría, y hay
dos caminos para quien necesita más:

- **Pagar solo cuando contrata.** Una publicación suelta.
- **Un plan mensual** para quien busca gente todos los meses: restaurantes,
  pollerías, tiendas con rotación, reparto.

### La propuesta

Son datos (`planes` en `prototipos/talento/datos.js`). Los precios, con IGV
incluido, son **hipótesis para probar con dueños**, no decisiones. Se ajustó
el 28-nov-2026: Contrata seguido baja a 12 publicaciones y Varias sedes a 30.

| | Gratis | Publicación suelta | Contrata seguido | Varias sedes |
|---|---|---|---|---|
| Precio | S/ 0 | S/ 19 cada una | S/ 49 por 30 días | S/ 99 por 30 días |
| Publicaciones | 3 al mes | Una más, sin cambiar de plan | 12 | 30 |
| Precio por publicación | | S/ 19 | S/ 4.08 | S/ 3.30 |
| Le conviene si publica al mes | 1 a 5 | Cuando se le acaban | 6 a 14 | 15 o más |
| Personas del negocio que revisan postulantes | 1 | | 3 | 10, cada una con su sede |

Y una quinta vía, la que conviene a Coddvisor: **quien usa Coddvisor ERP suma
10 publicaciones al mes sin pagar aparte**, y la persona que
contrata entra a su equipo con un toque. Así Talento lleva al sistema y el
sistema le da más valor a Talento.

### Por qué estas cifras: un cobro proporcional

Las cuatro reglas que se usaron:

1. **El precio por publicación baja con el volumen.** S/ 19 la suelta, S/ 4.08
   en Contrata seguido y S/ 3.30 en Varias sedes, 19 % menos. Quien publica
   más paga menos por cada aviso, pero nunca menos de lo que cuesta atenderlo
   (punto 4).
2. **Cada escalón se salta en el mismo punto.** Un plan conviene cuando el
   negocio ya compraría unas tres publicaciones sueltas:
   - Gratis más 3 sueltas cuesta S/ 57, más que Contrata seguido.
   - Contrata seguido más 3 sueltas cuesta S/ 106, más que Varias sedes.
   - Por eso los cortes caen en 6 y en 15 avisos al mes.
   - La página de planes trae una calculadora: el negocio mueve cuántos
     avisos publica y ve cuál le conviene.
3. **Nunca conviene comprar dos planes chicos.** Dos Contrata seguido cuestan
   S/ 98 por 24 publicaciones; Varias sedes cuesta S/ 99 por 30, y además trae
   las sedes y más personas.
4. **Cada plan deja margen aunque se usen todas sus publicaciones.**
   - Los costos por aviso son, sobre todo, la comisión del pago. (Hasta el
     30-nov-2026 se contaban también los mensajes de WhatsApp, a unos S/ 0.10
     cada uno; ya no se usan para avisar, y el correo cuesta casi nada.) Cobrar con
     tarjeta cuesta de 3.4 % a 4.5 % más IGV, y con Yape, de 1.5 % a 3 %.
     Todas son cifras de fuentes secundarias.
   - Con un costo supuesto de S/ 2 por aviso, Contrata seguido gasta hasta
     S/ 24 de S/ 49 y Varias sedes hasta S/ 60 de S/ 99.
   - Los avisos van en la página y, si la persona lo pide, por correo, solo
     cuando hay algo que hacer o cambia una postulación. El costo no crece con
     cada postulante.

**Frente a lo que cobra el mercado.** Un aviso de pago en las bolsas grandes
del país cuesta varias veces más; las cifras con nombre están en las notas
privadas. Con S/ 19, una publicación suelta cuesta menos que medio día de
sueldo mínimo. Si Coddvisor ERP llega a costar alrededor de S/ 70 al mes, como
la emisión electrónica de referencia del informe de arquitectura, Talento no
debería costar más que el sistema entero.

### Cómo se cobra

- **Un plan pagado dura 30 días desde el día en que se paga**, no el mes
  calendario. Así nadie pierde días por pagar a fin de mes. El plan gratis
  sí va por mes calendario: sus publicaciones vuelven el día 1.
- **Subir de plan cobra la diferencia proporcional a los días que faltan.** Si
  quedan 20 de 30 días, pasar de S/ 49 a S/ 99 cuesta S/ 50 × 20 ÷ 30 = S/ 33,
  redondeado al sol. El plan sigue venciendo el mismo día y las publicaciones
  usadas siguen contando.
- **Bajar de plan o volver al gratis empieza cuando termina el plan actual.**
  No se devuelve nada, porque nada se cobró por adelantado de más.
- **Nada se cobra solo.** Yape no permite cobros automáticos, y un cargo
  sorpresa rompe la confianza. Tres días antes de vencer, el panel avisa y
  ofrece renovar. Si el negocio no renueva, vuelve al gratis y sus avisos
  siguen activos.
- **Cada pago queda anotado y no se borra:** qué plan, desde cuándo, hasta
  cuándo y cuánto. Cada pago lleva su comprobante.

**Pago anual, para después.** Pagar 10 meses y recibir 12 (S/ 490 y S/ 990)
sirve a quien ya probó un plan. Se suma como un dato cuando haya clientes que
lo pidan.

**Cómo se prueban.**
- En las pruebas con dueños se pregunta en voz alta: «¿pagaría S/ 19 por
  publicar uno más?» y «¿pagaría S/ 49 por 12 al mes?».
- Después se mide en el sistema:
  - cuántos negocios agotan las publicaciones gratis;
  - cuántos pagan sueltas y cuántos pasan a un plan;
  - cuántas publicaciones de cada plan se usan de verdad.
- Con eso se ajustan los precios, que son datos.

### Lo que no se cobra en ningún plan

Es la promesa, y el sitio la puede repetir:

- Postular, para la persona que busca trabajo.
- Ver, filtrar y hablar con todos los postulantes de un aviso.
- Las cifras de respuesta y las opiniones. Nadie paga por mejorar su nota.
- El orden de la lista. Nadie paga por salir arriba. Cobrar por «destacar» un
  aviso rompería el orden justo (primero el RUC activo y habido, después el más
  nuevo). También chocaría con lo que decidió la comunidad: nadie paga por
  aparecer (decisión N3, [../../propuestas/comunidad.md](../../propuestas/comunidad.md)).

Cobrarle a la empresa no choca con la prohibición de cobrarle al buscador de
empleo (DS 020-2012-TR). Igual, el abogado lo confirma junto con la pregunta
de si Talento cuenta como agencia de empleo. Los precios se muestran con IGV
incluido, y cada pago lleva su comprobante.

## Las calificaciones: hechos, no culpables

Siguen el mismo principio que la comunidad
([../../propuestas/comunidad-riesgos-legales.md](../../propuestas/comunidad-riesgos-legales.md)): hechos, no
culpables, y nada de texto libre en la primera versión.

- **Solo opina quien tuvo una relación real** por Coddvisor: la empresa le
  marcó ♥, lo entrevistó o lo contrató. Una opinión por postulación.
- **Preguntas cerradas:**
  - ¿El trabajo era como decía el aviso?
  - ¿El sueldo era el del aviso?
  - ¿Recibió un trato respetuoso?
  - ¿Le pagaron en la fecha acordada? (solo quien fue contratado)
- **Cifras que calcula el sistema**, sin opinión de nadie: qué parte de las
  postulaciones recibió respuesta y en cuántos días.
- **Se muestra en conjunto, en franjas** («la mayoría dice que…», «menos de
  la mitad dice que…») y solo desde un mínimo de 5 opiniones por pregunta (un
  dato), sin fechas ni puesto, para que nadie reconozca a quien opinó. (Cambio del
  30-nov-2026: decía «6 de 6 dicen que…». Cuando todos dicen lo mismo, la cifra
  exacta le cuenta al dueño lo que respondió cada uno: en una tienda con seis
  contratados, «6 de 6 dicen que no les pagaron a tiempo» los delata a todos.
  Por eso nunca se muestra «todos» ni «nadie».)
- **Coddvisor no entrega quién opinó** a nadie, salvo por orden judicial. En
  el Perú la difamación es delito (Código Penal, art. 132): por eso las
  preguntas son cerradas, sobre lo que la persona vivió, y no hay texto libre.
- **La persona no se califica en público.** La empresa anota solo hechos,
  como «vino a la entrevista», que ven ella y nadie más. Nunca hay listas de
  «no contratar» compartidas entre negocios. (Cambio del 3-dic-2026: un
  negocio puede no recibir a una persona, a la vista de ella y con frenos;
  ver [talento-postular-con-criterio-y-sellos.md](talento-postular-con-criterio-y-sellos.md).)
- **Nadie paga por mejorar su nota.** La empresa no ve quién opinó.

## Verificación del negocio

Decidido el 28-nov-2026. El aviso falso es la estafa más común en las bolsas
de trabajo: alguien inventa un puesto para cobrar un «uniforme» o un «curso»,
o para citar a la persona a un lugar que no es un negocio. La regla es que
**solo publica un negocio que comprobamos**, sin dejar fuera a la mype que
todavía no tiene RUC. Se piden datos que el dueño de verdad tiene a la mano y
que un estafador no consigue fácil.

### Los dos caminos

| | Con RUC | Sin RUC |
|---|---|---|
| Qué pide | RUC, nombres de quien publica, su cargo, celular y correo de contacto | Nombres del dueño, dirección del local, celular y correo de contacto |
| Cómo se comprueba | Los cuatro filtros («Una sola versión», arriba): el RUC **activo y habido** en el padrón reducido de SUNAT, el celular confirmado por WhatsApp, una persona del equipo que lee el primer aviso y los reportes. No se coteja que quien publica sea el titular o el representante: no hay una fuente gratuita para eso, y el nombre de un RUC 10 no se guarda | Una persona del equipo revisa los datos y la dirección, y llama o escribe al celular si falta algo |
| Cuándo publica | Cuando el equipo lee el primer aviso, normalmente ese mismo día; el segundo sale al momento si no coincide con las listas de RF-TAL-36 (cambio del 20-dic-2026, a aprobar por la fundadora: antes decía «Al momento; el primer aviso lo lee el equipo ese mismo día», y la decisión D4 del 6-dic-2026 y RF-TAL-06 dicen que el primer aviso no sale al público sin la lectura) | Cuando el equipo aprueba, normalmente en 1 día |
| Insignia | «RUC activo y habido» | «Negocio revisado por Coddvisor» |
| Tope de avisos activos | El de su plan | 2 a la vez, hasta que registre su RUC |

**Al abrir, solo la columna «Con RUC».** Decidido el 30-nov-2026. La de «Sin
RUC» se enciende cuando la cola del equipo pueda con su revisión («Lo que
falta antes de construir», punto 9), y con límites. **No ofrece prácticas**:
existen solo con un convenio escrito, y el practicante se declara en la
planilla electrónica, que pide RUC. Su primer aviso lo revisa siempre una
persona del equipo antes de publicar, y su cupo de postulaciones leídas al día
es más bajo. Son datos.

Los dos confirman su celular («Lo que falta antes de construir», punto 11), y
dejan un correo como segundo contacto. (Confirmado el 1-dic-2026, con los
cuatro filtros de «Una sola versión», arriba: la otra rama proponía confirmar
solo el correo, pero un correo se crea en un minuto.) Un RUC de baja, suspendido o no
habido no publica: SUNAT no ubica ese negocio, y la persona no debería ir a
una entrevista ahí. Si el negocio sin RUC saca su RUC, lo registra y la
verificación anterior queda en su historial: nada se borra.

### De dónde sale cada dato

| Dato | Fuente | Costo | Quién lo ve |
|---|---|---|---|
| Estado y condición del RUC, razón social, domicilio fiscal | Padrón reducido de SUNAT, que se descarga entero cada día | Gratis | El RUC 20 se muestra; es público |
| Nombres de quien publica | Los escribe la persona | — | Nadie fuera del equipo |
| Celular | Un mensaje de WhatsApp que envía el dueño; si no tiene WhatsApp, un SMS («Lo que falta», punto 11) | Casi nada | El postulante solo si la empresa lo escribe |
| Correo de contacto | Lo escribe la persona; el de su cuenta de Google ya viene confirmado | Gratis | Nadie |
| Dirección del local | La escribe el negocio | — | Quien postula a ese aviso |

Reglas de cuidado de los datos (Ley 29733 y DS 016-2024-JUS):

- **No se pide el DNI** (lo propuso la otra rama el 30-nov-2026 y lo decidió
  la fundadora el 1-dic-2026, al unir las dos versiones). Sin una fuente legal para
  cotejarlo, un número escrito a mano no verifica nada y suma obligaciones de
  datos personales. Cotejarlo con RENIEC exige un convenio de pago. Si algún día
  se contrata, se vuelve a pedir con su consentimiento. Nunca una foto.
- El RUC 10 **no se muestra**: lleva el DNI del dueño dentro.
- **Nunca se pide la Clave SOL.** No hay forma segura de entrar con ella desde
  otro sitio, y pedirla enseña a la gente a darla.
- No se usan servicios de terceros que devuelven datos de un DNI: su fuente
  no es clara y la autoridad de datos personales ya examinó casos parecidos.
- El banco de datos de verificación se inscribe junto con el de postulantes.

### Lo que ve quien postula

Cada aviso dice qué se revisó, punto por punto, no solo «verificado»: «RUC
activo y habido en SUNAT, revisado el [fecha]», «Celular confirmado», o, sin
RUC, «Una persona de Coddvisor revisó los datos del dueño y la dirección del
local», con la fecha de la revisión. Debajo va un aviso fijo: Coddvisor no
comprobó la identidad de quien publica, y ningún negocio puede cobrar por
postular.

Decidido el 30-nov-2026: **no se muestra «Quien publica figura como
representante legal»**, en ninguna redacción, y el 1-dic-2026 tampoco «El
nombre de quien publica coincide con el titular del RUC». Un cotejo así prueba
que un nombre está en un registro, no que quien escribe sea esa persona, y en
un experimento con 3 600 personas ver un sello hizo que más gente creyera que
la plataforma lo había revisado todo (de 35 % a 52 %; Oficina de Seguridad de
Productos del Reino Unido, 2023).

### Para después

- La verificación de identidad con foto del DNI y la cara, o el cotejo del DNI
  con RENIEC, con un proveedor,
  si los avisos falsos de negocios sin RUC crecen. Se contrata solo si el
  fundador lo pide.
- Revisar de nuevo el RUC cada día contra el padrón: si pasa a baja o no
  habido, sus avisos se pausan.
- **Pruebas gratuitas que suben de nivel, propuesta del 10-dic-2026**
  ([talento-verificacion-gratuita.md](talento-verificacion-gratuita.md)).
  Los cuatro filtros prueban que los datos cuadran, no que quien escribe
  maneje el negocio. Con RUC suma la Ficha RUC que SUNAT firma, enviada por
  el dueño con su propia clave, y la firma opcional con DNI electrónico, que
  no guarda el DNI. Sin RUC, el equipo aprueba con dos señales. Ninguna pide
  la Clave SOL, foto del DNI ni selfie. **Decidido el 10-dic-2026: la Ficha
  RUC es obligatoria, con un mes de plazo; si vence, los avisos del negocio se
  pausan hasta que la envíe.** El mismo día: la firma con DNI electrónico entra
  como nivel opcional (se lee del certificado para comparar y no se guarda),
  y sin RUC se aprueba con dos señales, al menos una del equipo. El Nuevo RUS
  entra por el camino con RUC, como todo régimen. Y lo que habilita cada
  nivel: la Ficha deja seguir publicando y verifica sin llamada a un cargo de
  apoyo; la firma da solo su insignia; ningún nivel cambia el orden ni los
  cupos. **Cambio del 11-dic-2026: la Ficha RUC vuelve a ser opcional**, sin
  plazo ni avisos pausados, porque no hubo una Ficha real para comprobar su
  firma. Lo que pide de seguridad queda como no funcional, en RNF-SEG-07, y la
  ronda R14 queda en pausa.

## El lugar y las opciones del aviso

- **Dónde.** Presencial, híbrido o remoto. El aviso muestra siempre el
  distrito y una zona aproximada del mapa; la dirección exacta, la referencia
  y el punto las ve quien acepta una entrevista en el local (cambió el
  7-dic-2026; antes, quien la empresa invitaba, desde el 30-nov-2026). Así nadie arma
  una lista de locales con sus horarios, y la persona sabe a dónde va antes
  de ir. La dirección
  es obligatoria si es presencial o híbrido.
- **Las opciones.** Un aviso puede ofrecer el mismo puesto de hasta 4 formas.
  Cada opción tiene su tipo de persona, su horario, su pago y sus vacantes. El
  pago lleva su monto o su rango (mínimo y máximo), siempre bruto, su unidad
  (por hora, por día, por semana o al mes, de un catálogo que es un dato) y
  las horas por semana: sin ellas no se puede comparar un pago por hora con el
  mínimo ni saber si es medio tiempo. Lo dudoso pasa a revisión en vez de
  bloquearse. (Cambio del 30-nov-2026: no tenía la semana, el bruto ni las
  horas por semana. La semana la usan también los datos de oferta de empleo
  que lee Google.) Quien postula elige
  una, y el tablero cuenta cuántas personas postularon a cada opción. Es
  mejor que publicar el mismo puesto tres veces: no gasta tres publicaciones
  y no llena la lista de copias.

### El mínimo de ley en cada opción

Sale del sueldo mínimo, que es un parámetro legal con vigencia:

| Pago | Mínimo | Qué hace el sistema |
|---|---|---|
| Al mes, tiempo completo o por turnos | S/ 1,230 | Bloquea si es menos |
| Por día, jornada completa | S/ 41 (S/ 1,230 ÷ 30) | Bloquea si es menos. Y si las horas por semana dan un promedio de 4 horas o más al día, el total del mes no baja de S/ 1,230. El total cuenta el día de descanso pagado: S/ 41 en 6 días son 7 jornadas pagadas, S/ 1,230 al mes; en 5 días, el día pide S/ 47.84 |
| Por hora, cualquier horario | S/ 5.13 (S/ 41 ÷ 8) | Bloquea si es menos. Y si las horas por semana dan un promedio de 4 horas o más al día, el total del mes, con el descanso pagado, no baja de S/ 1,230: justo en el umbral la hora vale S/ 11.96 (20 horas, semana de 5 días) o S/ 10.25 (24 horas, semana de 6), no S/ 5.13 |
| Por semana, jornada completa | S/ 287 (S/ 1,230 × 7 ÷ 30) | Bloquea si es menos |
| Al mes, medio tiempo | Si el promedio es de 4 horas o más al día, S/ 1,230 completo; si es menos, proporcional a la jornada del local | El promedio son las horas por semana divididas entre los días de la semana laboral de la empresa, 5 o 6 (DS 001-96-TR, art. 12; MTPE, informe 136-2018; Tribunal de SUNAFIL, resolución 942-2022, y Casación 18749-2016). Coddvisor no sabe la semana de la empresa: cada opción dice sus días, y con 6 o más divide entre 6; con menos, entre 5, que protege a la persona. Bloquea si es menos. La regla de lo proporcional (RM 091-92-TR) se leyó solo en una transcripción: la confirma el abogado |
| De noche (10 p. m. a 6 a. m.) | 35 % más: S/ 1,660.50 al mes | El negocio lo marca en el aviso y el mínimo sube |
| Prácticas en su jornada máxima | S/ 1,230 de subvención | Bloquea si es menos; con menos horas, proporcional |

La semana pasa al mes con 30/7, la fracción de la ley: un día es la treintava
parte del mes y la semana tiene siete. El descanso semanal se paga como una
jornada, en proporción a los días trabajados (DL 713, art. 4). (Cambio del
8-dic-2026: antes, la semana pasaba al mes con 52/12, la hora del medio
tiempo valía entre S/ 11.83 y S/ 14.19 sin contar el descanso, y la tabla no
decía qué días toma el promedio cuando no se sabe la semana de la empresa.)

Lo confirma un abogado antes de salir, junto con las demás preguntas de
abajo.

## Confianza y estafas

El riesgo más grave de Talento no es técnico: es la persona que postula. En
el Perú, la falsa oferta de trabajo es la forma más común de captar a las
víctimas de trata: el 74 % entre 2017 y 2023
([Andina, 20-jul-2023](https://andina.pe/agencia/noticia-trata-personas-74-las-victimas-fueron-captadas-una-falsa-oferta-laboral-948231.aspx)),
y el 69 % entre enero de 2017 y marzo de 2025, según cifras del Ministerio del
Interior que cita una organización civil
([EFE, 30-jul-2025](https://www.swissinfo.ch/spa/per%C3%BA-suma-942-denuncias-por-trata-de-personas-y-1.229-v%C3%ADctimas-en-primer-semestre-de-2025/89762119)).
Casi todas son mujeres, muchas jóvenes: el mismo perfil de quien postula a
vendedora en una tienda de ropa.

Casi toda estafa de empleo sigue tres pasos: un aviso con sueldo alto y sin un
negocio que se pueda ubicar, sacar la conversación a WhatsApp o Telegram, y
pedir dinero, la foto del DNI o un viaje. Talento corta cada paso con el
diseño, no con vigilancia:

| Paso de la estafa | Lo que lo corta |
|---|---|
| El aviso falso | Solo publica un negocio verificado, con la insignia que dice qué se revisó. El sueldo es obligatorio y se compara con el mínimo |
| Sacar la conversación | El negocio no ve el celular ni el correo de la persona hasta la entrevista, salvo que ella los libere antes, y nunca llegan a su pantalla antes de tiempo. La conversación queda dentro de Coddvisor; WhatsApp, solo si la persona lo autoriza |
| Pedir dinero, documentos o un viaje | El formulario del aviso y sus preguntas no tienen dónde pedir pagos, la foto del DNI, antecedentes ni datos del banco. Si un chat o un aviso menciona pagos (Yape, depósito, uniforme, examen, curso), las dos partes ven una alerta fija, sin bloquear en silencio |

Además:

- **Una persona del equipo revisa antes de publicar** todo aviso que ofrece
  viaje pagado o alojamiento, porque así empieza la captación, y los que
  marcan las reglas. Esos avisos esperan «en revisión», normalmente menos de
  un día. El primer aviso de cada negocio nuevo con RUC lo lee una persona del
  equipo antes de que salga al público, como se decidió el 6-dic-2026 (D4,
  RF-TAL-06); el 28-nov-2026 se había decidido que saliera al momento y se
  revisara ya publicado (cambio del 20-dic-2026, a aprobar por la fundadora: esa frase ya no vale). Las
  reglas se pueden explicar; no
  hay un programa que aprende solo: en los estudios revisados, ese tipo de
  programa marca más avisos buenos que falsos.
- **Un botón «¿Hay un problema con este aviso?»**, con motivos en palabras de
  la persona, y la advertencia «Nunca pague para postular ni para empezar» en
  todo aviso.
- **Un protocolo de trata** que alguien del equipo sepa usar un sábado en la
  noche: qué se guarda, a quién se avisa y cómo se pausa al negocio. Se
  escribe antes de abrir.
- **Los mensajes son texto**, sin vista previa de enlaces: abrir enlaces ajenos
  desde el servicio sería una puerta para atacarlo.
- **Frases que pueden ser discriminación** («buena presencia», edad, sexo,
  estado civil): el aviso no se publica hasta que la empresa las cambia, o
  explica por qué no son un requisito y una persona del equipo lo lee (cambio
  del 20-dic-2026, a aprobar por la fundadora; aclaración de R22 del 17-dic-2026: confirmar que no son un
  requisito ya no basta, y no publicarlas nunca se descartó). La Ley 26772 alcanza también a quien
  difunde el aviso: su reglamento (DS 002-98-TR, arts. 1 y 2) nombra a los
  intermediarios de ofertas de empleo, y les pide entregar información a la
  autoridad cuando investiga.
- **La ficha de postulación deja pedir ajustes razonables** a quien tiene una
  discapacidad (reglamento de la Ley 29973). Lo confirma el abogado.

El sueldo obligatorio es una regla propia de Talento, no una exigencia de la
ley: así se explica en las pantallas.

## Dónde vive en Coddvisor

### La dirección: `talento.coddvisor.com`

**El nombre: «Coddvisor Talento».** Decidido el 28-nov-2026, después de
comparar varias opciones. El 30-nov-2026 se sumó una regla: va siempre
completo, nunca «Talento» solo, y cada página dice en una línea fija que es un
servicio privado, no del Estado. El portal de empleo público del Estado tiene
un nombre parecido, y una estafa puede usar el parecido para sonar oficial.
- **«Empleos»** se descartó: no gustó, y se confunde con «Empleos Perú», la
  bolsa del Estado.
- **«Oportunidades»** se descartó: la comunidad ya tiene un espacio con ese
  nombre.
- **«Talento»** sirve a los dos lados (el negocio busca talento, la persona
  muestra el suyo), crece hacia técnicos, profesionales y prácticas, y
  funciona en otro país. Para que no suene a empresa grande, va con el
  eslogan «Trabajo cerca de usted, con el sueldo a la vista».
- **En singular, no «Talentos».** El singular nombra la capacidad, que es de
  los dos lados; el plural nombraría solo a las personas y dejaría fuera al
  negocio. Cada lado lo lee en su frase:
  - el negocio: «Encuentre talento cerca de su negocio»;
  - la persona: «Muestre su talento y consiga trabajo cerca de casa».
- **`talentos.coddvisor.com` se puede conectar también** al mismo Worker,
  para quien lo escriba en plural. Es gratis.

El módulo del sistema sigue llamándose `empleo`, que es el término del
negocio; «Talento» es la marca que ven las personas.

Decidido el 28-nov-2026: Talento vive en su propio subdominio,
`talento.coddvisor.com`. Es gratis, porque es parte del dominio que ya se tiene.
No se compra otro dominio.

| Sitio | Qué tiene |
|---|---|
| `www.coddvisor.com` | El sitio, el blog, las herramientas y la comunidad |
| `app.coddvisor.com` | Coddvisor ERP, el sistema de gestión |
| `talento.coddvisor.com` | La bolsa de trabajo: avisos, postulantes y negocios |

**Por qué un subdominio.**
- **Sigue siendo Coddvisor.** Lleva la marca, las mismas cuentas y el mismo
  diseño, y desde el ERP se llega con un toque.
- **Aísla lo que publican otros.** Los avisos y los perfiles son contenido de
  terceros, y un aviso falso o reportado queda en un sitio aparte, no en el
  del producto principal.
- **Crece sin mudarse.** Puede tener su propio programa en Cloudflare y su
  propio ritmo de cambios (la recomendación de «La estructura de la
  plataforma», punto 3).

**Lo que se acepta a cambio.** Para Google, un subdominio crece casi como un
sitio aparte: no hereda del todo lo que ya ganó `www.coddvisor.com`. Se
compensa con enlaces entre los dos sitios: el menú y el pie de `www` llevan a
Talento, y Talento lleva al sitio y al ERP. El subdominio se da de alta como
propiedad propia en Search Console, con su mapa de avisos.

**Qué implica construirlo.**

1. **En Cloudflare**, el programa que sirva Talento lleva el dominio
   personalizado `talento.coddvisor.com`, y Cloudflare crea el registro del
   DNS y el certificado solos. El prototipo se publica ahí como un Worker con
   archivos fijos, `coddvisor-talento`
   (`prototipos/talento/LEEME.md`, «Publicarlo»). El producto usa esa misma
   puerta, con el código del repartidor (recomendado el 30-nov-2026; falta
   la confirmación de la fundadora, «La estructura de la plataforma», punto
   3).
2. **Las páginas públicas no son fijas.** Los avisos cambian todo el día y
   Google tiene que leerlos con sus datos de oferta de empleo. Por eso no
   pueden ser páginas fijas, como el resto del sitio. Las privadas (mi
   perfil, mis postulaciones, el tablero) pueden ser archivos fijos que piden
   datos, como el panel del ERP. (Cambio del 30-nov-2026: decía que las
   públicas se arman en el borde de Cloudflare. Las arma el servicio, junto a
   la base, como las de la comunidad, y la puerta las entrega; ver «La
   estructura de la plataforma», punto 3.)
3. **La sesión.** Es la misma cuenta, pero cada sitio guarda su propia sesión:
   la cookie del ERP no sirve en Talento, ni al revés. Así, un descuido en un
   sitio no abre el otro. Quien entra con Google ve la misma cuenta en los
   dos. Decidido el 30-nov-2026, «La estructura de la plataforma», punto 4.
4. **El menú del sitio** suma `{ texto: 'Coddvisor Talento', href:
   'https://talento.coddvisor.com/' }` en `web/src/datos/navegacion.ts` el día
   en que Talento exista, porque ese archivo manda que solo entre lo que ya
   existe. (Cambio del 30-nov-2026: decía «Talento», y el nombre va siempre
   completo. El menú de hoy ya anuncia «Talento» sin enlace; se ajusta en un
   cambio aparte del sitio, o la fundadora decide una excepción para el menú
   propio, donde el contexto ya dice que es de Coddvisor.) El ERP, para quien ya es cliente, suma un acceso a «Contratar».
5. **Las direcciones dentro del subdominio**, pensadas para Google y para
   crecer:
   - `/`: la portada.
   - `/lima/los-olivos/cocina/`: páginas por lugar y oficio.
   - `/aviso/ayudante-de-panaderia-los-olivos-a1`: cada aviso.
   - `/negocio/panaderia-trigo-dorado`: la ficha de cada negocio.
   - `/mi-perfil`, `/mis-postulaciones` y `/panel`: privadas, que Google no
     lee.

**Se rompe si:**
- **Talento se vuelve una marca propia, con otro público.** Se pasa a un
  dominio propio con redirecciones permanentes.
- **El abogado pide que la bolsa opere con otra razón social.** Puede pedir
  otro dominio a su nombre.
- **Llega un segundo país.** Se decide entre `talento.coddvisor.com/co/` y un
  dominio de ese país.

### Los nombres y la pantalla

**Dos productos, dos nombres.** Talento es la bolsa de trabajo. **Coddvisor
ERP** es el sistema de gestión: vender, cobrar y llevar la caja. Las pantallas
de Talento lo nombran así para no confundirlos, y la primera vez lo explican
en palabras del dueño: «el sistema con el que vende, cobra y lleva su caja».
«ERP» es una sigla técnica, y la regla EX-01 pide no usar jerga: por eso el
nombre siempre va con su explicación. El nombre es un dato
(`productos.erp` en `prototipos/talento/datos.js`). Si se decide otro, se
cambia en un solo lugar.

**Toda la pantalla.** En la computadora, Talento usa todo el ancho:
- avisos en tantas columnas como quepan;
- el detalle, el panel, la postulación y la conversación en dos columnas, con
  lo principal a la izquierda y el resumen, el chat o la vista previa a la
  derecha;
- al publicar, el aviso se arma a la derecha mientras se escribe.

En el celular, lo mismo va en una columna, en el orden más útil.

### El módulo

- **Un módulo nuevo, `empleo`**, que usa `nucleo`, `identidad` (la cuenta y
  el negocio) y `configuracion` (cuántas publicaciones trae cada plan).
  Publicar como negocio abre un negocio en Coddvisor
  (`identidad.abrir_negocio`). Esa es la puerta de entrada al sistema de
  gestión.
- **Su página** es [talento-modulo-empleo.md](talento-modulo-empleo.md): qué
  resuelve, sus tablas, su puerta pública, los estados que la base hace
  imposibles y de quién depende.
- **Las clases de tabla** quedaron en «La estructura de la plataforma», punto
  2. El borrador del 28-nov-2026 ponía la postulación, sus eventos y la
  conversación dentro del negocio, la opinión suelta en `comun` y el perfil
  por decidir. Cambió el 30-nov-2026: lo de la persona vive en el banco de
  postulantes, fuera de los negocios, y lo público de las opiniones es su
  resumen.

## La estructura de la plataforma

Decidida el 30-nov-2026 con la fundadora, que pidió que Talento sea «como una
plataforma, así como son las bolsas de trabajo», y no una pantalla más del
panel. Una bolsa de trabajo tiene tres lados: quien busca trabajo, quien busca
personal y el equipo que cuida que los avisos sean de verdad. Esta sección dice
dónde vive cada pieza.

### 1. Dónde vive el código

Como una segunda tienda de la misma dueña: otro letrero y otra vitrina, pero
la misma caja fuerte, el mismo libro de clientes y la misma contadora. Si
también tiene su propio portero es la recomendación del punto 3.

| Lo propio de Talento | Lo que comparte con Coddvisor |
|---|---|
| Su dirección, `talento.coddvisor.com` | La cuenta de cada persona (`control.cuenta`) y cómo se entra |
| Su sesión, en una cookie que solo existe ahí | El negocio: su empresa, sus locales, sus integrantes y sus roles (`nucleo`, `identidad`) |
| Sus pantallas de bolsa de trabajo: la portada con avisos, cada aviso, la ficha del negocio, mi perfil, mis postulaciones y el tablero del negocio | La base `coddvisor-sistema`, en São Paulo, con sus diecisiete reglas |
| Su módulo, `empleo`: su esquema en la base, sus tablas y sus puertas | El servicio, la función `servicio` de Supabase: Talento es un grupo más de rutas y páginas, como la comunidad |
| Su puerta de entrada en Cloudflare, si se confirma (punto 3) | La marca, las medidas, el catálogo de textos y el verificador |

En el repositorio, cada pieza lleva el nombre del negocio, `empleo`, y no el de
la marca, que ya cambió una vez:

- `sistema/modulos/empleo/`: lo que lee y firma de la base.
- `sistema/aplicaciones/servicio/empleo/`: sus rutas y sus páginas públicas,
  que arma el servicio para que Google las lea, como las de la comunidad.
- `sistema/aplicaciones/empleo/`: sus archivos fijos (estilos, logos y las
  pantallas privadas), que publica su propia puerta. Se declara en
  `capas.json` como carpeta del navegador, igual que `aplicaciones/oficina/`.
- `prototipos/talento/` sigue siendo el prototipo y no se mezcla con el
  producto.

DECIDÍ: Talento es un sitio propio sobre el sistema: un módulo `empleo` en
`sistema/`, sus rutas y páginas en el servicio, su sesión y su puerta.
DESCARTÉ: una plataforma aparte, con su base, sus cuentas y su servicio. Cada
persona tendría dos cuentas, y el puente con el ERP (las publicaciones que
trae y sumar a quien se contrata a su equipo) pasaría a ser una conexión entre
dos sistemas. Además, un proyecto más de Supabase suma unos 10 USD al mes de
cómputo al plan Pro que ya se paga ([precios de
Supabase](https://supabase.com/pricing), leída el 30-nov-2026). Descarté
también una pantalla dentro del panel, porque Talento le habla a gente que no
tiene negocio y Google tiene que leer sus avisos.
SE ROMPE SI el abogado responde que Talento es una agencia privada de empleo
que debe operar con otra razón social: entonces sus datos tendrían que salir de
la base de Coddvisor. Por eso todo lo de Talento vive en su propio esquema y
entra al resto solo por puertas. Separarlo seguiría siendo una mudanza, pero de
un esquema con fronteras claras, no de tablas mezcladas con las del ERP.

### 2. Los datos: tres dueños

Cada cosa tiene un dueño. Lo que otra persona necesita ver se le muestra por
una puerta, nunca abriéndole la tabla.

- **El negocio** es dueño de sus avisos y de lo que anota de cada
  postulación. Eso vive dentro de su negocio, aislado por fila, como sus
  ventas.
- **La persona** es dueña de su perfil, de sus postulaciones y de sus
  conversaciones. No es un negocio ni tiene uno: es una cuenta
  (`control.cuenta`), como en la comunidad. Lo suyo vive en el banco de
  postulantes de Coddvisor, fuera de los negocios, en tablas que la
  aplicación no puede leer: solo las puertas de `empleo`.
- **Todos** ven lo público: el aviso publicado, la ficha del negocio y el
  resumen de opiniones, en tablas de la clase `comun`.

**El negocio que publica es un negocio de Coddvisor.** Al publicar su primer
aviso, el negocio se abre con `identidad.abrir_negocio` y la prueba de que es
una persona, como cualquier negocio (../../propuestas/comunidad-etapa-2.md, sección 2).

DECIDÍ: el negocio que publica es un negocio de Coddvisor.
DESCARTÉ: una ficha de empresa propia de Talento. Quienes revisan postulantes
(1, 3 o 10 personas según el plan, cada una con su sede) serían un segundo
sistema de equipo y roles, distinto del de `identidad`, y pasar al ERP
obligaría a mudar los datos.
SE ROMPE SI muchos negocios se abren solo para publicar una vez: quedan
negocios sin uso. Guardarlos no cuesta (unas pocas filas cada uno), pero hay que
contarlos aparte al medir cuántos negocios usan el ERP.

**Por qué la postulación no vive en el negocio.** Carlos postula a quince
negocios. Si cada postulación viviera dentro de su negocio, «Mis
postulaciones» tendría que entrar a quince negocios, y Carlos no es integrante
de ninguno: el portero no lo deja entrar, y está bien que no lo deje. Además,
la Ley 29733 le da derecho a pedir que lo olviden. Con su perfil copiado en
quince negocios, habría que corregirlo en quince lugares.

DECIDÍ: la postulación, su historia y su conversación viven en el banco de
postulantes, fuera de los negocios. El negocio las ve por una puerta que exige
tres cosas: su negocio abierto, un integrante con permiso y que la postulación
sea a un aviso suyo. Carlos las ve por otra puerta, firmada con su cuenta.
Olvidar a una persona vacía sus datos en el banco, en un solo lugar, como en la
comunidad (`comunidad.olvidar_perfil`). Lo que el negocio anota no lleva datos
de la persona: es un hecho elegido de una lista cerrada, pegado a la
postulación, así que olvidarla no toca el libro del negocio (BD-10: un libro no
se vacía).
DESCARTÉ: una copia del perfil dentro de cada negocio al postular, porque deja
copias en quince lugares que no se pueden olvidar. Descarté también una forma
nueva del portero para que la persona entre a un negocio a leer su
postulación, porque abriría los negocios a cuentas que no son de ellos.
SE ROMPE SI la base se parte en varias celdas. Lo de cada negocio queda en su
celda, y el banco y lo público, junto al plano de control. Lo que hoy pasa en
una transacción y toca los dos lados (publicar, mover una postulación) pasa a
ser un paso que se repite sin duplicar, como la copia del índice de accesos de
identidad (02-base-de-datos.md, «Las puertas de identidad»). Con los números de
abajo, entre 13 y 18 GB en tres años, el banco cabe junto al plano de control.

**El negocio ve la hoja que la persona envió, no su perfil de hoy.** (Cambio
del 30-nov-2026: decía que el perfil no se copia y que el negocio ve el perfil
vigente.) Cuando alguien deja su hoja de vida impresa en una tienda, la tienda
tiene la hoja como era ese día: si la persona cambia de celular, la hoja no
cambia. Talento hace lo mismo. Al tocar «Postular», la postulación guarda una
copia de lo que la persona envió, y el negocio solo ve esa copia. Para la ley,
ese clic es la entrega de unos datos concretos a un negocio concreto, y
Coddvisor tiene que poder probar qué entregó y que la persona lo aceptó
(DS 016-2024-JUS). Con el perfil vivo, el negocio vería datos que la persona
agregó después y nunca aceptó enviarle.

DECIDÍ: la copia vive dentro de la fila de la postulación, en el banco de
postulantes, no dentro del negocio. Olvidar sigue vaciando un solo lugar. El
negocio la recibe solo por puertas de lectura, la lista y el detalle, que en
la misma transacción revisan el permiso, descuentan el cupo del día y anotan
quién la vio y cuándo (`postulacion_vista`). Sin anotar, no entregan. El celular y el correo no forman
parte de lo que ve hasta la entrevista, salvo que la persona los libere antes.
DESCARTÉ: el perfil vivo, porque muestra lo que la persona no envió y obliga a
recordar en cada pantalla qué parte del perfil vale para qué postulación.
Descarté también ponerle a la postulación el `tenant_id` del negocio: «Mis
postulaciones» tendría que entrar a quince negocios otra vez.
SE ROMPE SI la persona corrige un dato equivocado, como un celular mal escrito,
y el negocio sigue viendo el viejo. La salida es «actualizar mi postulación»,
que guarda una copia nueva con su propio consentimiento.

**Lo que guarda la ley y por cuánto tiempo.** Todos los plazos son datos y los
confirma el abogado:

- **Tres permisos separados**: postular, recibir alertas y dejarse encontrar
  por negocios. Los dos últimos empiezan apagados. Al abrir no hay búsqueda de
  perfiles: es la forma más fácil de juntar datos de miles de personas.
- **Quién vio qué**: cada vez que un negocio recibe datos de una postulación,
  en la lista o en el detalle, queda anotado al menos dos años (DS
  016-2024-JUS, art. 46.3), y después se anonimiza. Sin ese registro, Coddvisor
  no podría decirle a quien pide que la olviden a qué negocios se entregaron
  sus datos.
- **Hasta cuándo ve el negocio la copia**: mientras la postulación está
  abierta y durante un plazo después de cerrarla. Ese plazo es un dato y lo
  confirma el abogado.
- **Plazos que corren solos**: el perfil de quien no entra en 24 meses se
  anonimiza, y la postulación no elegida se cierra al cerrar el aviso y se
  anonimiza a los 2 años como tope. La ley pide suprimir también cuando vence
  el plazo, no solo cuando la persona lo pide.
- **Olvidar vacía también la cuenta** en cada postulación, evento y vista. Si
  la cuenta quedara, uniría todo lo de la persona, y eso es solo disociar, que
  la ley trata como reversible. Por eso quien fue olvidada puede volver a
  postular al mismo aviso: es una relación nueva, con su propio consentimiento.
- **Lo que se promete al olvidar** es «al instante en Talento, y en las
  copias de respaldo a más tardar en 8 días». Siete días es lo que guarda hoy
  el plan Pro de Supabase en sus copias diarias ([Supabase, copias de
  respaldo](https://supabase.com/docs/guides/platform/backups), leída el
  30-nov-2026), y un día más es el margen, porque Supabase no publica cuándo
  destruye una copia vencida. Decidido el 30-nov-2026: la recuperación a un
  punto en el tiempo no se enciende por Talento. Se enciende con 7 días cuando
  pague el primer cliente del ERP, como ya decide la arquitectura (D31), y la
  promesa no cambia. Si alguna vez se restaura una copia, se vuelve a olvidar
  a quienes lo pidieron, con su lista guardada fuera de la base restaurada.
- **Si se filtran datos**, en los casos que fija el reglamento (DS
  016-2024-JUS, art. 34), se avisa a la autoridad y a las personas en 48
  horas. El procedimiento se escribe antes de abrir.

| Tabla | Dueño | Clase | Por qué |
|---|---|---|---|
| `aviso` | Negocio | `negocio` | El aviso que el negocio prepara y edita |
| `aviso_opcion` | Negocio | `negocio` | Cada forma del puesto: tipo de persona, horario, pago y vacantes |
| `publicacion_usada` | Negocio | `libro` | Una fila por publicación o renovación. Las del mes se cuentan sumando: el día 1 no hay nada que reiniciar |
| `nota_del_negocio` | Negocio | `libro` | Los hechos que el negocio anota de una postulación, elegidos de una lista cerrada («vino a la entrevista»), sin texto libre ni datos de la persona. Solo los ve él |
| `verificacion_negocio` | Negocio, cuidado por Coddvisor | `control` | Por qué camino se verificó, qué se revisó, cuándo y quién. No guarda el DNI (decidido el 1-dic-2026), y nunca se publica. Vive en el banco y no dentro del negocio, porque el equipo la resuelve sin abrir ningún negocio: hoy el soporte entra a un negocio solo para leer |
| `perfil_postulante` | Persona | `control` | El perfil rápido, sin archivos al abrir. La aplicación no lo lee, y ningún negocio lo ve: lo ve solo la persona |
| `postulacion` | Persona y negocio | `control` | Una por cuenta y aviso, con la opción elegida, la copia de lo que la persona envió, su etapa y su resultado. Solo las puertas la mueven |
| `postulacion_evento`, `mensaje` | Persona y negocio | `control` | La historia de la postulación y la conversación. Solo se anexan, salvo al olvidar, que vacía lo personal y deja `olvidado_en`. Son `control` y no `libro` a propósito: un libro no se vacía ni para olvidar (BD-10) |
| `postulacion_vista` | Coddvisor | `control` | Quién vio cada postulación y cuándo. La escribe la puerta de lectura antes de entregar, y se guarda dos años |
| `opinion` | Persona | `control` | Cada opinión por separado, que nadie ve suelta, para que no se reconozca a quien opinó |
| `negocio_publicado` | Coddvisor | `control` | Qué negocio está detrás de cada ficha y cada aviso públicos. Lo público no lo dice dentro de su fila |
| `aviso_publicado` | Todos | `comun` | La cara pública del aviso, sin la dirección exacta |
| `ficha_publica`, `resumen_de_opiniones` | Todos | `comun` | La ficha del negocio, su insignia, su cifra de respuesta y el resumen de opiniones, en franjas y desde el mínimo, nunca «todos» ni «nadie». El resumen se recalcula por tandas y con margen sobre el mínimo, como en la comunidad, para que el negocio no deduzca quién opinó al verlo cambiar |

**Lo público de un negocio es nuevo para la base.** Un aviso publicado es de un
negocio, pero lo ve todo el mundo. Hoy la base no tiene nada así. La clase
`comun` es «de todos, que no son de ningún negocio» y no lleva `tenant_id`
(BD-02). Además, vive solo en el esquema `comunidad` (BD-16), y las puertas que
la escriben no trabajan con un negocio abierto (CV014), para que sus sellos no
queden con la membresía de un negocio. La propuesta, que se cierra con la
primera migración de `empleo`:

- **Lo público no dice dentro de su fila de qué negocio es.** Tiene su propio
  identificador, y qué negocio está detrás lo guarda el banco
  (`negocio_publicado`), que la aplicación no lee.
- **Publicar va en dos pasos, cada uno entero.** Con el negocio abierto, una
  puerta gasta la publicación, marca el aviso y deja un pedido en el banco.
  Después, sin ningún negocio abierto, otra puerta escribe la cara pública,
  como la tanda de la comunidad (`comunidad.sacar_la_tanda`). Si el segundo
  paso falla, el pedido espera y se repite: el aviso aparece unos segundos
  después y nada se pierde. Cerrar y pausar van igual.
- **Cambian varias reglas**, cada una como manda 06-antes-de-unir.md (la
  página, la revisión automática y una prueba) y con la aprobación de la
  fundadora:
  - la definición de la clase `comun` (02-base-de-datos.md), para que admita
    lo que un negocio publica sin decir cuál es;
  - BD-16, para que una tabla común viva en el esquema de su módulo, y para
    sumar las tablas `control` nuevas a su lista cerrada (`tablasDeControl`);
  - una puerta nueva del portero que revise las firmas de `empleo`, como
    `portero.exigir_firma_de_comunidad`, y un rol propio con sus permisos por
    tabla (BD-05). Ese rol lee la empresa y el local de un negocio, algo que el
    rol de la comunidad no hace.

DECIDÍ: lo público de un negocio va sin `tenant_id`, con su vínculo guardado
en el banco, y se escribe en un segundo paso sin ningún negocio abierto.
DESCARTÉ: una clase nueva de tabla, con `tenant_id`, que todos puedan leer.
Bastaría una política mal escrita para dejar a la vista los datos de un
negocio, y el aislamiento por negocio es la protección principal de la base.
SE ROMPE SI hace falta que el aviso se vea en el mismo segundo en que se
publica: entre un paso y otro pasan unos segundos.

### 3. Cómo se sirve

**La dirección no es la puerta.** La dirección (`talento.coddvisor.com`) es el
letrero: le dice a la gente adónde ir. La puerta es el programa de Cloudflare
que atiende ese letrero, como un portero: recibe a cada persona, frena al que
entra cien veces por minuto y la lleva a la trastienda (la función `servicio`
y la base), mostrando una llave que la trastienda reconoce. Un letrero propio
no da una puerta propia: la comunidad tiene su dirección, pero la atiende el
mismo portero del panel, `coddvisor-app`. Talento tiene hoy su propio portero,
`coddvisor-talento`, pero es de maqueta: solo muestra el prototipo, que guarda
todo en el navegador, y se sube a mano. Cuando Talento sea de verdad, hay que
decidir quién atiende su letrero.

Lo que se encontró en el código el 30-nov-2026, a pedido de la fundadora:

1. **Hoy el portero conoce dos letreros**, el panel y la comunidad
   (`aplicaciones/repartidor/configuracion.ts`). Las dos formas piden
   enseñarle un tercero. Lo que cambia es qué se publica junto.
2. **Las pantallas del panel salen por cualquier letrero que atienda el mismo
   portero.** Los archivos fijos no pasan por el programa y no saben de
   direcciones. Por eso, con la comunidad conectada, `/entrar/` del panel
   también sale por la dirección de la comunidad, y el despliegue tiene que
   aislarla (`OFICINA_FUERA_DE_SU_DIRECCION`, en
   `herramientas/repartidor/despliegue.ts`) y revisar ese aislamiento cada vez,
   con una falla urgente si no está. Con Talento en el mismo portero serían
   dos letreros que aislar. Con su propio portero, las pantallas del panel no
   están ahí: no hay nada que aislar.
3. **La trastienda hoy reconoce una sola llave y no sabe de qué letrero vino
   cada pedido** (`aplicaciones/servicio/rutas/puerta.ts` devuelve solo la IP).
   Para que un error en Talento no alcance la caja y las ventas del panel, la
   función tiene que saber por qué puerta entró cada pedido y negarle a la de
   Talento todo lo que no es de Talento. Con dos porteros, la llave misma lo
   dice, y una llave de Talento robada no abre el panel. Con uno solo, el
   portero tendría que decirlo en un encabezado, y valdría lo que valga su
   reparto de letreros.
4. **Publicar.** Hoy cada cambio de las pantallas del panel o del portero se
   publica con el flujo «Desplegar el repartidor». Con un solo portero, cada
   cambio de Talento volvería a publicar el del panel.

DECIDÍ (recomendación; el 30-nov-2026 la fundadora la dejó para después, y por ahora queda como está hoy): Talento entra
por su propia puerta, `coddvisor-talento`, con el mismo código del repartidor
(`aplicaciones/repartidor/`), configurado solo para `talento.coddvisor.com`, y
con su propia llave. La puerta sirve sus archivos fijos, frena por IP, guarda
hasta 60 segundos las páginas que son iguales para todos y pasa lo demás a la
función `servicio`. En la misma solicitud, la función aprende a reconocer cada
llave como una puerta: la de `coddvisor-app`, que sigue atendiendo el panel y
la comunidad (entre ellos los separa, como hoy, el camino `/comunidad`), y la
de `coddvisor-talento`. Le niega a cada puerta las rutas de la otra y acepta
dos llaves a la vez mientras se cambia una, para que un cambio de llave no
deje el sitio sin responder. Se publica solo
con GitHub Actions, desde `main` y con la aprobación de la fundadora, como la
del panel. El día en que el producto ocupe la dirección, el prototipo deja de
subirse a mano.
DESCARTÉ: sumar Talento como tercera dirección de `coddvisor-app`. Pide un
segundo aislamiento de las pantallas del panel, una sola llave para tres
sitios, y cada cambio de Talento volvería a publicar la puerta por la que los
negocios venden y cobran. Descarté también un programa escrito solo para
Talento, porque el freno, los encabezados de seguridad y el trato con la
función se escribirían dos veces.
SE ROMPE SI el código del repartidor se llena de casos especiales para
Talento. Entonces cada puerta se arma con piezas comunes, en vez de compartir
un solo programa.

No cuesta más: el plan de Workers de 5 USD al mes es por cuenta, y las puertas
comparten sus 10 millones de pedidos al mes. Tampoco aísla todo: la base, la
función y el tope de pedidos de la cuenta son los mismos.

**Lo técnico que acompaña a la puerta.** Los tres primeros puntos no necesitan
una decisión de la fundadora, porque se pueden deshacer sin que nadie lo note.
El cuarto, sí:

- La función revisa el origen de cada pedido de forma exacta, por puerta, y
  rechaza lo que el navegador marca como venido de otro subdominio. Para el
  navegador, `talento.coddvisor.com` y `app.coddvisor.com` son el mismo sitio,
  así que la protección `SameSite` de las cookies no separa uno del otro: lo
  que los separa es el prefijo `__Host-` de cada sesión y esta revisión.
- Talento tiene su propia política de contenido, más estricta que la del panel.
- La persona se reconoce por el identificador fijo que da Google, nunca por su
  correo, que puede cambiar de dueño.
- El correo de `coddvisor.com` se protege contra quien lo imite, para que
  nadie mande correos que digan venir de Talento: la regla DMARC del dominio
  pasa, por etapas, de la cuarentena de hoy al rechazo. Es un cambio aparte y
  con cuidado, porque un rechazo mal puesto corta el correo de todo
  `coddvisor.com`.

La comunidad sigue entrando por la puerta del panel. Con esta decisión, la
regla queda así: el panel tiene su puerta, y cada sitio público tiene la suya,
con el mismo código. Mudar la comunidad a su propia puerta es un cambio aparte,
que se propondrá después.

**Si algo se cae:**

| Se cae | Qué pasa | Qué no se pierde |
|---|---|---|
| La puerta de Talento, por un mal despliegue | Talento no responde, pero el panel y la comunidad siguen. Se vuelve a la versión anterior en Cloudflare, como con la del panel | Nada: los datos están en la base |
| La puerta del panel | El panel y la comunidad no responden, pero Talento sigue | Nada |
| La función `servicio` o la base | Los tres sitios dejan de traer datos. Talento muestra lo que tiene guardado (hasta 60 segundos) y después un aviso de que no puede cargar | Ninguna postulación queda a medias: se guarda entera en una transacción, o no se guarda y la persona ve que no salió |
| Google, para entrar | Quien ya tiene su sesión sigue. Quien no la tiene mira avisos sin cuenta, pero no puede postular hasta que Google vuelva: al abrir no hay otra forma de crear una cuenta | Nada |
| El padrón de SUNAT del día no se descarga | Se coteja con el último padrón bueno, hasta un plazo que es un dato. Pasado el plazo, el negocio nuevo con RUC pasa a revisión del equipo en vez de publicar al momento | Ningún negocio publica sin cotejar |
| WhatsApp | Los avisos importantes quedan dentro de la página | Ninguno: WhatsApp es un aviso más, no el lugar donde se guarda el mensaje |

### 4. Las cuentas

Es la misma cuenta de Coddvisor. Quien entra con Google a Talento, a la
comunidad o al panel es la misma persona, con una sola cuenta
(`control.cuenta`).

**Cómo se entra a Talento sin entrar al panel:**

- **Quien busca trabajo** entra en `talento.coddvisor.com` con Google. Se crea
  su cuenta, sin ningún negocio (`identidad.registrar_cuenta`), y llena su
  perfil. Nunca ve el panel. Para eso Talento necesita su propio permiso de
  alta, como lo tiene la comunidad («Lo que falta antes de construir»,
  punto 6).
- **Quien busca personal** entra igual. Al publicar su primer aviso abre su
  negocio desde las pantallas de Talento, y revisa a sus postulantes en
  `talento.coddvisor.com/panel`, no en el ERP. Si ya tiene un negocio en el
  ERP, lo elige y sigue.
- **Una persona puede ser las dos cosas**: buscar trabajo y tener un negocio.
  Es una sola cuenta, y Talento le pregunta qué viene a hacer.
  (Cambio del 28-dic-2026, decisión de FA: será una cuenta para cada lado. Rige
  cuando se una su ronda; hasta entonces vale esto. Ver «Lo que se decidió el
  28 de diciembre de 2026».)

DECIDÍ: la misma cuenta, con una sesión propia de Talento: la cookie
`__Host-coddvisor-talento`, que solo existe en su dirección y es `HttpOnly`,
`Secure` y `SameSite=Lax`, como la de la comunidad, porque casi todos llegan
por un enlace de WhatsApp. Todo pedido que cambia algo exige el origen de
`talento.coddvisor.com`. Se entra con Google, que ya existe y no cuesta.
DESCARTÉ: una sola sesión para todo `coddvisor.com`, porque un error en un
sitio con contenido de otras personas, como Talento o la comunidad, llegaría a
la sesión del panel, donde está la plata. Además, el prefijo `__Host-` no lo
permite. Descarté también el código por celular desde el inicio: Coddvisor no
lo tiene, y cada SMS al Perú cuesta entre 0,18 y 0,35 USD a precio de lista
([Plivo](https://www.plivo.com/sms/pricing/pe/), leída el 30-nov-2026). Los
400 000 perfiles de «Los números» son unas 11 000 personas nuevas al mes en
promedio, y unas 22 000 al mes en el tercer año. Eso serían entre 4 000 y
7 700 USD al mes en el tercer año, y entre 360 y 700 USD al mes con las
primeras 2 000 personas nuevas al mes. Se suma cada vez que alguien vuelve a
entrar sin sesión.
SE ROMPE SI muchas personas se traban al entrar. Se mide desde el primer día:
de cada diez que tocan «Postular», cuántas terminan el paso de entrar. Si se
van más de tres (un dato), se decide el celular, por SMS o por WhatsApp.

**El alta con correo no existe todavía.** Hoy una persona nueva solo puede
crear su cuenta con Google (02-base-de-datos.md, «Abrir un negocio con una
cuenta real»: «Falta: el alta con correo»). Cuando identidad la construya,
Talento la suma sin cambiar nada de esta estructura.

### 5. Los números

Son suposiciones para dimensionar, no metas. Al tercer año, 5 000 negocios
publican cada mes 1,5 avisos cada uno, es decir, 7 500 avisos al mes, con 30
postulaciones por aviso. Si se crece parejo desde cero, en tres años se junta
la mitad de 36 meses como el tercero.

| Qué | En tres años | Cómo se calcula |
|---|---|---|
| Avisos | Unos 135 000 | 7 500 × 36 ÷ 2 |
| Opciones de aviso | Unas 200 000 | 1,5 por aviso |
| Postulaciones | Unos 4 millones | 30 por aviso |
| Eventos de postulación | Unos 20 millones | 5 por postulación: enviada, vista, le interesa, entrevista y resultado |
| Mensajes | Unos 6,5 millones | 2 de cada 10 postulaciones conversan, con 8 mensajes |
| Perfiles | Unos 400 000 | Cada persona postula a 10 avisos |
| Espacio en la base | Entre 13 y 18 GB | Sobre todo eventos, mensajes, la copia de lo enviado y las vistas, con sus índices (ver «Lo que se midió», abajo) |

**Los pedidos del tercer año.** Con 7 500 avisos activos y 40 visitas al día
cada uno, son 300 000 páginas al día, unos 9 millones al mes. Eso da 3,5 por
segundo en promedio y unas 15 en la hora más alta. Postgres lo atiende con
índices por estado, lugar, oficio y fecha, y con listas por cursor. Para abrir
no hace falta una cola ni una memoria especial. Lo que sí cuesta:

- El plan de Workers trae 10 millones de pedidos al mes para toda la cuenta.
  La comunidad calcula por su lado unas 430 000 páginas al día, unos 13
  millones al mes (../../propuestas/comunidad-etapa-2.md, sección 1). Con los 9 millones de
  Talento son unos 22 millones, y los 12 millones de más cuestan unos 3,6 USD
  al mes, a 0,30 USD el millón.
- Un aviso con 40 visitas al día se pide una vez cada 36 minutos, así que los
  60 segundos de memoria no lo ayudan: casi toda visita llega a São Paulo. El
  plan Pro trae 2 millones de llamadas a la función al mes
  ([../../propuestas/donde-corre-el-sistema.md](../../propuestas/donde-corre-el-sistema.md)); Supabase no dice
  si es por proyecto o por organización. Lo que pase de eso cuesta 2 USD por
  millón, contando también
  las llamadas que terminan en error
  ([Supabase, precios](https://supabase.com/pricing), leída el 30-nov-2026).
  La portada y las listas por lugar y oficio sí se guardan, porque se piden
  seguido.

**El tope de gasto de Supabase puede frenar el panel.** El plan Pro trae
encendido un tope de gasto: cuando se acaba lo incluido del mes (llamadas a la
función, datos que salen, disco o personas activas), lo que sigue queda
frenado hasta el mes siguiente, después de unos días de gracia que Supabase
no publica, y en todos los proyectos de la cuenta, también el del sitio.
Talento comparte la función y lo incluido con
el panel donde los negocios venden y cobran. Si un mes Talento recibe muchas
visitas, puede dejar sin panel a los negocios que pagan, como una tienda que
se queda sin luz porque el vecino gastó toda la del edificio. Apagar el tope
quita el freno para todo a la vez. Las páginas de Supabase no coinciden en si
el freno es inmediato o tiene un plazo de gracia: se confirma con su soporte.
En el tercer año, Talento sola gastaría las llamadas incluidas antes del día 7
de cada mes, y el tope ahorraría unos 20 USD a cambio de arriesgar el panel. La
comunidad ya comparte ese mismo cupo. La decidió la fundadora el 20-dic-2026
(«Lo que falta antes de construir», punto 14), y desde ese día el panel de los
negocios va en su propia organización
([../../propuestas/bases-por-producto.md](../../propuestas/bases-por-producto.md)).

**Cuánto cuesta Talento en el tercer año**, con supuestos que se miden antes
de abrir: los programas de Cloudflare, la función, los datos que salen y el
disco suman entre 30 y 70 USD al mes. Lo que mueve la cifra es el correo
(entre 335 000 y 560 000 correos al mes, según cuántos se manden por
postulación) y si cada persona que postula cuenta como «persona activa» de
Supabase, que trae 100 000 al mes y cobra 0,00325 USD por cada una de más.
Con todo, entre unos 64 y unos 740 USD al mes, según el proveedor de correo.

**Google.** La herramienta que le avisa a Google de un aviso nuevo admite 200
avisos al día y, desde el 16-oct-2026, Google ya no ofrece pedir más. En el
tercer año llegan unos 250 avisos nuevos al día: se dan a conocer por el mapa
del sitio, y esa herramienta queda para avisar los cierres.

**El correo.** Gmail trata como remitente masivo a quien manda unos 5 000
correos al día o más a sus cuentas, sumando todo `coddvisor.com` y sus
subdominios, y desde noviembre de 2025 rechaza el correo de un remitente
masivo que no cumple sus reglas (las firmas del dominio, la regla DMARC y la
baja con un toque). Talento pone a todo Coddvisor en esa categoría.

**Lo que se midió el 30-nov-2026**, en un Postgres de prueba en una
computadora, sin red y sin el aislamiento por fila: un servidor de Supabase irá
varias veces más lento, y las cifras se repiten allí antes de abrir.

- **Buscar.** Con 150 000 avisos, buscar en un distrito tomó unos 2
  milisegundos, y en todo el país, ordenado por lo más parecido, unos 17. Para
  15 búsquedas por segundo, Postgres alcanza sin un buscador aparte. Hay que
  enseñarle a ignorar las tildes: sin eso, quien escribe «panaderia» no
  encuentra «panadería», y lo mismo con 7 de 15 oficios probados. Los títulos
  se ordenan con un catálogo propio, con los nombres de todos los días,
  ligado al Clasificador Nacional de
  Ocupaciones (CNO 2015), que también junta «ingeniero» e «ingeniera».
- **Espacio.** Unos 2,5 GB las postulaciones y 3,6 GB los eventos: con los
  mensajes, el total del tercer año ronda los 8 a 10 GB. A eso se suman dos
  cosas nuevas de esta página, estimadas y no medidas: la copia de lo enviado,
  de medio a un kilobyte por postulación (2 a 4 GB), y las vistas, unos 2,4 GB
  al año con el ritmo del tercer año. Con todo, entre 13 y 18 GB. El plan Pro
  trae 8 GB de disco, y cada GB de más cuesta 0,125 USD al mes. Si
  la copia pesa, se guarda una vez por versión del perfil y cada postulación
  apunta a la suya.
- **No hace falta partir las tablas por fecha** en el tercer año, y partirlas
  rompería la clave única «una postulación por cuenta y aviso», porque Postgres
  exige que esa clave incluya la fecha.
- **El conteo de postulaciones del aviso no se guarda**: se cuenta con un
  índice cuando se necesita. Con unas 30 por aviso, contar toma
  microsegundos, y no hay una fila que todos quieran sumar a la vez.
- **El ubigeo** es un catálogo con vigencia, porque el número de distritos
  cambia según la fuente y la fecha.

## Lo que cambió con la investigación

El 30-nov-2026 se investigó a fondo cómo debe ser una bolsa de trabajo segura
en el Perú, en cinco frentes: las estafas y la trata, la ley de datos
personales, la ley laboral sobre los avisos, las tablas y la búsqueda, y la
seguridad técnica. El informe es privado y vive fuera del repositorio, porque
compara con otras plataformas. Lo que cambia en esta página:

| Qué cambió | Por qué | Dónde está |
|---|---|---|
| El negocio ve la copia de lo que la persona envió, no su perfil de hoy | Es la prueba de cada entrega de datos que pide la ley, y quita el caso «¿y si editó su perfil?» | «La estructura de la plataforma», punto 2 |
| Cada lectura de una postulación queda anotada, y el celular y el correo esperan a la entrevista | La ley pide registrar los accesos, y así se corta la cosecha de datos y el segundo paso de la estafa | Punto 2 y «Confianza y estafas» |
| Tres permisos de la persona, plazos que corren solos y una promesa honesta al olvidar | La ley pide plazos y supresión, y una copia de respaldo no se borra al instante | Punto 2, «Lo que guarda la ley» |
| La persona puede retirar su postulación | Retirarse es revocar su consentimiento, y la cifra de respuesta no debe castigar al negocio por eso | [talento-modulo-empleo.md](talento-modulo-empleo.md) |
| El aviso no guarda su conteo de postulaciones | La puerta de postular no tiene negocio abierto y no puede escribir en el aviso | Punto 5 y la página del módulo |
| Renovar no cambia la fecha de la primera publicación | Google pide la fecha original del aviso | La página del módulo |
| El pago suma la semana, el bruto y las horas por semana | Para comparar con el mínimo sin errores | «El lugar y las opciones del aviso» |
| El resumen de opiniones va en franjas, desde 5 | Cuando todos dicen lo mismo, la cifra exacta delata a cada uno | «Las calificaciones» |
| **Al abrir no se suben archivos** | Un CV en PDF puede traer datos sensibles que nadie pidió, y un archivo ajeno pide un escáner y un dominio aparte que hoy no existen. Coddvisor arma el PDF desde lo que la persona envió al postular. Las fotos, cuando lleguen, solo en JPEG, PNG o WebP, rehechas y sin la ubicación | La página del módulo |
| Las estafas se cortan por diseño, con revisión humana y un protocolo de trata | La falsa oferta de trabajo es la forma más común de captar víctimas de trata | «Confianza y estafas» |
| La puerta propia necesita que la función reconozca cada llave | Sin eso, una llave propia no separa nada dentro del servicio | Punto 3 |

Una segunda ronda, el mismo día, cerró con textos oficiales y documentación
pública lo que se podía cerrar sin abogado ni sistema construido:

- **Mostrar una postulación en pantalla ya es entregar datos.** La Autoridad
  de protección de datos lo dijo en febrero de 2026 (Opinión Consultiva
  001-2026-DGTAIPD): dar acceso dentro de una plataforma es transferencia,
  sin importar la forma. Confirma el permiso en cada postulación.
- **Talento probablemente no es una agencia de empleo**, si se limita a
  difundir avisos de terceros; la pregunta fina va al abogado.
- **Difundir un aviso discriminatorio puede multar también a quien lo
  difunde**, no solo al negocio.
- **Las cifras del mínimo** por semana y en medio tiempo, las de las prácticas
  y la edad para el comercio.
- **Los precios** de la función, el disco, las copias de respaldo (la promesa
  al olvidar pasa a 7 días), el correo y confirmar el celular, y el riesgo del
  tope de gasto de Supabase.
- **El padrón de SUNAT**, el ubigeo y las ocupaciones: tamaños, fuentes y
  cómo cambian.

## Lo que se decidió el 16 de diciembre de 2026: los requisitos del aviso

Decidido por FA. Es la ronda R18 (`../rondas/r18-requisitos-del-aviso/`) y el
requerimiento RF-TAL-30.

1. **El aviso dice tres cosas: indispensable (3 como máximo), suma y se enseña
   aquí.** Pedir de más deja fuera a gente que podía hacer el trabajo, y quien
   busca tiene derecho a saber qué le piden antes de postular. **Se rompe si**
   los negocios marcan 3 indispensables por costumbre.
2. **Solo del catálogo de Coddvisor, por oficio y país.** Se descartó el texto
   libre, que deja entrar lo que la Ley 26772 prohíbe. **Se rompe si** a muchos
   negocios les falta su requisito.
3. **Se responde sin exigir:** se marca algo o «No pido nada en especial». Se
   descartó que fuera opcional y que vinieran marcados por oficio.
4. **Nada nuevo sobre las personas.** El tope de 3 cuenta requisitos del aviso,
   no de quien postula: «ordenar o contar requisitos en postulantes» sigue
   contrario a RF-TAL-21.
5. **Las preguntas al postular quedan para otra ronda.** Ahí se decide si
   pueden ser propias; mientras, vale RF-TAL-08: de un catálogo.

## Lo que falta antes de construir

En este orden. Lo que puede cambiar la estructura va primero.

1. **Aprobar esta página y la del módulo**
   ([talento-modulo-empleo.md](talento-modulo-empleo.md)), y decidir si
   Talento entra antes o después de la entrega 1 del primer alcance.
2. **Que la vea un abogado**, antes de la primera tabla con datos reales y
   antes de abrir. (Cambio del 6-dic-2026, decisión D3: el abogado se contrata
   ahora, en paralelo con el código, que se escribe con datos inventados.
   Antes: antes de escribir código.) La primera pregunta va
   primero porque es la única que puede cambiar la estructura: si Talento
   tiene que operar con otra razón social, sus datos salen de la base de
   Coddvisor («La estructura de la plataforma», punto 1). Son las preguntas
   que la investigación no pudo cerrar:
   - ¿Una bolsa gratuita que solo publica avisos es una «agencia privada de
     empleo», que debe inscribirse en el RENAPE (DS 020-2012-TR)? La página
     del registro en el Ministerio de Trabajo reproduce una exclusión que
     calza con Talento: no es agencia «aquella persona jurídica que se limita
     a poner a disposición un espacio, en cualquier medio físico o virtual,
     de manera gratuita u onerosa, para la difusión de avisos de terceros».
     La pregunta para el abogado es si recibir y ordenar postulaciones dentro
     de Talento sigue siendo «difusión», y en qué artículo está esa
     exclusión. La exclusión habla de una persona jurídica: Talento abre a
     nombre de la empresa de Coddvisor, nunca de una persona. Operar como
     agencia sin registro es infracción muy grave
     (reglamento de inspección, num. 31.1), y cobrar a quien busca empleo
     también (num. 31.5, desde 2021). Por prudencia, el diseño no selecciona,
     no recomienda ni ordena candidatos con inteligencia artificial: ordenar o
     filtrar postulantes con IA es de «riesgo alto» (DS 115-2025-PCM, art.
     24), con obligaciones que empiezan desde setiembre de 2027 según el
     tamaño de la empresa. La prohibición de clasificar personas con un
     resultado discriminatorio (art. 23) ya rige.
   - Quién responde por qué dato: Coddvisor por el perfil y las alertas, y
     cada negocio por las postulaciones que recibe, con Coddvisor como su
     encargado para lo que hace dentro de Talento. Es una lectura de la ley,
     no una regla escrita, y pide una cláusula de encargo en las condiciones
     para negocios.
   - La inscripción del banco de datos de postulantes y el consentimiento
     (Ley 29733 y su reglamento, DS 016-2024-JUS): el formulario no tiene la
     opción «postulantes», así que va como «Otros».
   - La lista de frases que discriminan (Ley 26772 y sus cambios), y hasta
     dónde responde Talento por un aviso que difunde. El reglamento de
     inspección castiga como muy grave «la publicidad y realización, por
     cualquier medio de difusión, de ofertas de empleo discriminatorias»
     (num. 31.3), y la Ley 28806 (art. 32) alcanza también a quien no es el
     empleador. Una microempresa de 5 trabajadores puede pagar unos S/ 10 849
     por discriminar a un postulante (cálculo de la investigación con la
     tabla del DS 008-2020-TR, si está inscrita como micro o pequeña
     empresa; si no, el doble).
   - El libro de reclamaciones de las plataformas digitales (Ley 32495).
     Decidido el 30-nov-2026: Talento enlaza el libro del sitio
     (`web/src/pages/libro-de-reclamaciones.astro`) desde cada pantalla, desde
     el día en que abra a negocios, porque INDECOPI ya exigió el libro a un
     portal que solo promocionaba servicios y el microempresario cuenta como
     consumidor. El libro se arregla antes para mostrar siempre el RUC y
     dejar adjuntar archivos, como pide el reglamento en proyecto (RM
     244-2026-PCM). El abogado confirma si el reglamento final pide más. Qué
     enlazar, qué decir y qué preguntar está en
     [talento-terminos-privacidad-y-libro.md](talento-terminos-privacidad-y-libro.md).
   - La edad mínima: decidido el 30-nov-2026, al abrir solo mayores de 18.
     Falta confirmar la edad y la autorización para trabajar en comercio, si
     algún día se abre a adolescentes.
   - Los plazos de conservación de «Lo que guarda la ley», punto 2 de «La
     estructura de la plataforma».
   - El medio tiempo: el texto oficial de la regla de lo proporcional
     (RM 091-92-TR), el mínimo por semana («El mínimo de ley en cada
     opción») y cómo se paga el descanso semanal de quien cobra por día o por
     hora.
   - Los datos con que se verifica al negocio (sus nombres, su celular y la
     foto de su fila del padrón): el texto del consentimiento y cuánto tiempo
     se guardan. El DNI ya no se pide (1-dic-2026).
   - El CV que sube la persona (decidido el 1-dic-2026): el texto que pide no
     incluir datos sensibles, cuánto tiempo se guarda y quién responde por
     lo que trae.
   - Las prácticas: la investigación encontró 6 horas al día y 30 a la
     semana en las preprofesionales, y 8 y 48 en las profesionales, con la
     subvención proporcional a esa jornada máxima (unas prácticas
     profesionales de 40 horas pueden pagar S/ 1,025), sin tope de
     practicantes y con los convenios modelo de la RM 069-2007-TR, que no se
     leyeron. Falta su visto bueno.
   - Cuánto tiempo ve el negocio la copia de una postulación después de
     cerrarla («La estructura de la plataforma», punto 2, «Lo que guarda la
     ley»).
3. **Probar el prototipo** con cinco dueños y cinco personas que buscan
   trabajo. Pasa cuando una dueña publica sola en menos de 3 minutos y una
   persona postula sola desde el celular en menos de 2.
4. **Decidir dónde vive el padrón de SUNAT.** La propuesta lo descarga entero
   cada día, gratis. El archivo comprimido pesaba unos 396 MB el
   30-nov-2026 y se actualiza cada día, aunque SUNAT no lo promete por
   escrito. Fuentes no oficiales le dan entre 11 y 14,5 millones de filas: se
   confirma al descargarlo. Trae los nombres de los dueños de cada RUC 10,
   que son datos personales. Cargarlo
   cada día en la base donde trabajan los negocios la volvería pesada para el
   ERP. Además, el ERP también va a preguntar si un RUC está activo y habido,
   al vender con factura y al recibir una compra. Por eso se diseña una sola
   vez, para los dos, en el paquete del Perú y no dentro de Talento. Nada se
   contrata sin que la fundadora lo pida. Decidido el 30-nov-2026 **qué se
   guarda**: de todos los RUC, el número, el estado, la condición, el ubigeo
   y la fecha en que apareció por primera vez en el padrón (delata al RUC
   creado ayer); la razón social y el domicilio fiscal, solo de las empresas
   (RUC 20). Ningún nombre ni domicilio de una persona. Del negocio que se
   verifica se guarda una foto de su fila en ese momento. Unos 1 GB. Un RUC
   10 sigue siendo dato personal aunque no tenga el nombre, porque lleva el
   DNI adentro: ese banco se inscribe igual.
5. **Antes de la primera tabla con datos de personas, lo que pide la ley.**
   Talento usa la cuenta de Coddvisor, y esa cuenta todavía no tiene su aviso
   de privacidad ni sus condiciones del servicio
   ([../../propuestas/banco-de-datos-personales.md](../../propuestas/banco-de-datos-personales.md), sección 9).
   Sin ellos Talento no puede recibir su primer perfil real. Van antes: ese
   aviso y esas condiciones, las condiciones para negocios con su cláusula de
   encargo, el banco de postulantes inscrito, el procedimiento de 48 horas si
   se filtran datos y el protocolo de trata («Confianza y estafas»). Con la
   base fuera del país, la directiva del oficial de datos personales
   (R.D. 100-2025-JUS/DGTAIPD) cuenta el volumen como alto desde unas 10 000
   personas: Coddvisor tiene que nombrar uno, con la fecha que le toque por
   su tamaño (para una microempresa, el 30-nov-2028). También
   la llave de trabajos de fondo (`trabajos`), que hoy no existe: sin ella, la
   postulación sin respuesta no se cierra con su mensaje y lo que vence no se
   anonimiza ([talento-modulo-empleo.md](talento-modulo-empleo.md), «Lo que
   necesita antes de abrir»).
   Después, **la base de `empleo`**: el esquema, sus tablas y sus puertas, en
   migraciones que solo agregan, con los cambios de reglas del punto 2 («Lo
   público de un negocio es nuevo para la base»). Las puertas que unen un
   negocio con el banco de postulantes pasan por una revisión independiente,
   con casos adversos, antes de darlas por listas.
6. **El alta desde Talento.** Hoy Supabase deja crear una cuenta solo con
   Google, y solo si viene de «Abra su negocio» o de «Entrar a la comunidad»
   (`control.alta_permitida`). Talento necesita lo mismo que hizo la comunidad
   en su etapa 1: su propio origen, su permiso de alta, la prueba de que es
   una persona y sus cupos.
7. **El servicio**: las rutas de Talento y sus páginas públicas, con los datos
   de oferta de empleo que lee Google, armadas como las de la comunidad.
8. **La puerta `coddvisor-talento`**, publicada desde GitHub Actions con su
   flujo de despliegue y su comprobación. Desde ese día el prototipo deja de
   subirse a mano.
9. **La cola del equipo, el tercer lado de la bolsa.** Supongamos que en el
   tercer año llegan 500 negocios nuevos al mes (uno de cada diez de los
   5 000 que publican). Desde el primer día, el equipo revisa el primer aviso
   de cada negocio nuevo (ya publicado), los avisos que esperan «en
   revisión», los negocios cuyo cargo de apoyo pasa siempre por el equipo
   ([talento-negocio.md](talento-negocio.md)) y los reportes («Confianza y
   estafas»). Los primeros avisos son
   unas 23 revisiones por día hábil: unas dos horas diarias con 5 minutos
   cada una. Cuando se abran los negocios sin RUC, si son la mitad, suman 250
   verificaciones al mes, unas 11 por día hábil: con 6 minutos cada una, más
   de una hora. En total, unas tres horas diarias de una persona, sin contar
   los reportes ni los avisos en revisión. Falta decidir quién la atiende y
   con qué pantallas. También falta algo que es nuevo: cómo se autoriza a una persona
   del equipo a trabajar fuera de un negocio, porque hoy el soporte entra a un
   negocio solo para leer y el acceso de emergencia no existe
   (02-base-de-datos.md).
10. **Sumar personas al equipo del negocio.** Resuelto en R6 (8-dic-2026):
    los 3 o 10 revisores de los planes, y «sumar a su equipo» a quien se
    contrata, usan `identidad.invitar`, que pide el segundo paso de la sesión
    con la misma app de códigos del equipo de Coddvisor (02-base-de-datos.md,
    «Lo grave»). Suspender y dar de baja no lo piden. Ver «Lo que se decidió
    el 8 de diciembre de 2026: integrantes (R6)». Queda pendiente que el
    abogado confirme la decisión 6.
11. **Cómo se confirma el celular del negocio.** Decidido el 30-nov-2026,
    por la vía casi gratuita. El dueño toca un botón, su WhatsApp abre un
    mensaje ya escrito con un código de esa sesión y lo envía al número de
    Coddvisor; el servicio compara el número que llega con el que escribió
    el negocio, y la confirmación aparece en la página, sin responder por
    WhatsApp. Meta no cobra lo que la persona envía. El mensaje nunca lleva
    el RUC, porque un RUC 10 lleva el DNI y las reglas de WhatsApp prohíben
    pedir números de documentos. Quien no tiene WhatsApp recibe un SMS por
    el servicio de Google (0,10 USD cada uno, con 10 gratis al día; solo a
    números del Perú y con un tope de gasto diario). Si eso falla, revisa el
    equipo. Con 500 negocios al mes cuesta unos 3 a 8 USD, la línea de
    Coddvisor. El celular confirmado se guarda en una tabla de Talento ligada
    al RUC, no en el teléfono de la cuenta, para que el dueño y su encargada
    puedan confirmar el mismo número. Falta: una cuenta de Google con tarjeta
    para el SMS (se contrata solo si la fundadora lo pide), y medir cada
    semana cuántos mensajes llegan sin número, por los nombres de usuario de
    WhatsApp: si pasan del 5 %, se suma el código que manda Coddvisor, que
    necesita a la empresa verificada por Meta.
12. **Abrir por partes.** Primero oficios y técnicos, con negocios con RUC,
    que se verifican solos. Después, los negocios sin RUC, cuando la cola del
    equipo esté lista (decidido el 30-nov-2026). Las prácticas, cuando el abogado
    confirme sus reglas, y los profesionales, al final. El día en que abra,
    el menú del sitio suma «Coddvisor Talento» (`web/src/datos/navegacion.ts`).
13. **Ordenar la relación con «Oportunidades»** de la comunidad
    ([../../propuestas/comunidad.md](../../propuestas/comunidad.md)), que hoy incluye ofertas de trabajo. La
    propuesta es que el trabajo viva en Talento, y que «Oportunidades» enlace
    ahí.
14. **Confirmar los plazos y topes** de la tabla de reglas, y los nuevos:
    cuánto vale el último padrón bueno y cuántas personas que se traban al
    entrar deciden el celular. Y **el tope de gasto de Supabase** («Los
    números»): el 30-nov-2026 la fundadora decidió dejarlo como está,
    encendido. Se vuelve a decidir antes de abrir, y la investigación
    recomienda apagarlo solo con tres cosas puestas: un tope diario de
    pedidos de Talento contado en su puerta (al llenarse, Talento sirve solo
    lo guardado y el panel sigue), una alerta diaria que compare lo que pasó
    por la puerta con lo que cuenta Supabase, y un presupuesto escrito. El
    freno por IP solo no pone techo: cien direcciones durante una semana
    costarían entre 1 900 y 4 100 USD. Y la función se puede llamar directo
    en su dirección de Supabase, sin pasar por Cloudflare: responde 403,
    pero igual se cobra. El tope de gasto tendrá que salir de todos modos,
    porque en el tercer año el disco del ERP solo pasa los 8 GB incluidos.
    Como la comunidad comparte ese cupo, la decisión vale también para
    ella. (Desde el 20-dic-2026 el ERP va en su propia organización: su
    disco ya no cuenta en esta.) **Decidido el 20-dic-2026:** sigue encendido mientras se
    construye y se apaga el día que abre Talento, con estas tres cosas
    puestas y una revisión del consumo cada lunes
    ([../../propuestas/bases-por-producto.md](../../propuestas/bases-por-producto.md),
    «Lo que decidió la fundadora después de aprobarla»).
15. **Aprobar los planes y sus precios** después de probarlos con dueños, y
    decidir cuántas publicaciones trae Coddvisor ERP.
16. **Las diez decisiones del 30-nov-2026**, que la fundadora revisó una por
    una después de investigarlas a fondo:

    | Decisión | Qué se decidió |
    |---|---|
    | El tope de gasto de Supabase | Queda como está, encendido; se decide antes de abrir (punto 14) |
    | A nombre de quién opera Talento | Solo de la empresa ya inscrita, nunca de una persona ni de una empresa en trámite |
    | Cómo se avisa | Lo menos posible y solo lo que sirve: los avisos dentro de la aplicación, las notificaciones del celular (gratis en Android y en iPhone) y un correo mínimo por Amazon SES, para la constancia de la entrevista y del resultado, los avisos que obliga la ley y quien no acepta las notificaciones. Sin WhatsApp pagado: la invitación a entrevista y el recordatorio al negocio van por notificación y por correo. Para crecer sin costo: compartir cada aviso por WhatsApp, un cartel con QR para la vitrina, Google para empleos y un canal de WhatsApp con un resumen publicado a mano (punto 17) |
    | El celular del negocio | WhatsApp que envía el dueño, SMS de Google si no tiene, y el equipo como último recurso (punto 11) |
    | Los datos personales | Un contacto y un suplente desde que Talento abra, sin llamarlos «Oficial» hasta que la ley lo pida y tengan la formación acreditada |
    | La copia continua de la base | No por Talento; con 7 días cuando pague el primer cliente del ERP, y «a más tardar en 8 días» en la promesa al olvidar |
    | Qué se guarda del padrón | Lo mínimo, sin nombres ni domicilios de personas (punto 4) |
    | La línea de representante legal | No se muestra; el cotejo se usa por dentro («Verificación del negocio») |
    | El libro de reclamaciones | Se enlaza desde que Talento abra a negocios, con el libro arreglado (punto 2) |
    | El registro de postulantes de cada negocio | Talento le da el texto listo y le avisa con su primera postulación y a los 30 días, guardando la fecha de cada aviso, sin bloquear la publicación. Las condiciones para negocios llevan la cláusula de encargo, y Coddvisor avisa antes de cambiar un proveedor que toque postulaciones |
17. **Talento será una aplicación para Android y iPhone**, como dijo la
    fundadora el 30-nov-2026 al decidir cómo se avisa. Lo que eso implica, y
    se decide antes de construir:
    - **Las notificaciones del celular son gratis** en las dos (los servicios
      de Google y de Apple no cobran por mensaje), y en el iPhone llegan sin
      que la persona tenga que agregar nada a su pantalla. Igual piden
      permiso: se pide después de la primera postulación o del primer aviso,
      nunca al abrir, y cada propósito lleva su propio permiso (DS
      016-2024-JUS).
    - **Las tiendas cobran y piden la empresa.** Publicar en la tienda de
      Apple cuesta 99 USD al año y en la de Google, 25 USD una sola vez; las
      dos piden, para una empresa, su número de registro internacional
      (D-U-N-S). Encaja con que Talento opere solo a nombre de la empresa
      inscrita. Cifras por confirmar al registrarse; nada se contrata sin que
      la fundadora lo pida.
    - **Las tiendas tienen sus reglas**: borrar la cuenta desde la misma
      aplicación, declarar qué datos se recogen y pasar su revisión antes de
      cada versión.
    - **Las páginas web siguen haciendo falta.** Google para empleos lee
      páginas, y quien recibe un aviso compartido por WhatsApp tiene que
      poder verlo sin instalar nada. La aplicación y las páginas usan el
      mismo servicio y la misma base.
    - **Cómo se construye: una app nativa y aparte,** no la web envuelta.
      Se propuso el 15-dic-2026 («Lo que se propone el 15 de diciembre de
      2026: la app del teléfono, nativa y aparte») y la fundadora ya lo
      aprobó. Lo confirmó DR el 23-dic-2026; la fecha en que ella lo dijo no
      quedó escrita. El párrafo que sigue queda solo como constancia, y lo
      demás de este punto sigue vigente. (Cambio del 23-dic-2026: antes decía
      «propuesto cambiar el 15-dic-2026» y «si la fundadora lo aprueba».)
    - **Cómo se construye**, decidido el 30-nov-2026 después de investigarlo
      a fondo: **las mismas páginas web, envueltas en una aplicación de
      Android y otra de iPhone** (con Capacitor, una herramienta que pone
      una página dentro de una aplicación con acceso a las notificaciones y
      al almacenamiento del celular). Las pantallas se hacen una sola vez
      para la web y las dos aplicaciones, y la misma forma sirve después
      para la caja: así se cierra para las dos la elección que la
      arquitectura de Coddvisor dejó abierta
      (`arquitectura/research_notes/Arquitectura fundacional de
      Coddvisor/consistencia.md`, vacío 5). Se descartó hacer una
      aplicación aparte para celular, porque cada pantalla de Talento se
      haría dos veces: la web hace falta igual. Se descartó también la
      página instalable sola, porque en el iPhone no recibe notificaciones
      salvo que la persona la agregue a su pantalla, y no imprime por
      Bluetooth. **Se rompe si**, en un celular barato (Galaxy A07 o A16),
      la aplicación tarda más de lo que pide la regla EX-20, o si Apple la
      rechaza por parecer solo una web (su regla 4.2). Antes de construir se
      prueba en ese celular: la página en Chrome, la misma envuelta, y dos
      impresoras térmicas, una solo de Bluetooth clásico y otra que también
      habla con el iPhone. Esa prueba pide comprar el celular y las
      impresoras: se hace cuando la fundadora lo pida.
    - **Ver un aviso y postular nunca exigen instalar**, ni entrar antes de
      ver el sueldo. La aplicación se ofrece después de la primera
      postulación, para recibir las notificaciones. Una pantalla de «ábralo
      en la aplicación» sacaría a Talento de Google para empleos y sumaría
      pasos a quien llega desde un enlace de WhatsApp. Los enlaces abren la
      aplicación si está instalada, y si no, la misma página.
    - **La aplicación no vende nada**, decidido el 30-nov-2026. Los planes y
      los avisos extra se contratan solo en la web de Coddvisor, y la
      aplicación lo dice en una línea, sin botón ni enlace para pagar: en el
      Perú, ninguna de las dos tiendas deja enlazar a un pago fuera, y
      vender dentro cuesta 15 % de comisión en las dos. Si Apple objeta
      incluso esa línea, en el iPhone se quita, y el negocio publica sus
      avisos pagados desde la web.
    - **En el iPhone hay que ofrecer «Iniciar sesión con Apple»** si la
      aplicación deja entrar con Google (regla 4.8 de Apple). Se suma también
      en la web, para que quien entró con Apple en su iPhone pueda entrar
      igual desde una computadora. Eso abre el punto 18.
    - **Las cuentas de las tiendas se abren a nombre de la empresa**, cuando
      esté inscrita y tenga su número D-U-N-S (gratis; Apple dice unos 7
      días hábiles y Google, hasta 30 días). Una cuenta personal pondría el
      nombre, y en Google la dirección, de una persona como vendedora. Son
      dos fichas, una de Talento y otra de la caja, hechas con la misma
      envoltura (desde la propuesta del 15-dic-2026, que la fundadora ya
      aprobó: dos apps nativas con los mismos cimientos): si Apple rechaza
      una, la otra sigue. Como las cuentas llegan de 2 a 6 semanas después de
      inscribir la empresa, Talento abre primero en la web, y las aplicaciones
      llegan cuando estén aprobadas.
    - **Lo que muestra una notificación con el celular bloqueado** no junta
      el nombre de quien postula con su sueldo ni con el negocio: cualquiera
      que mire la pantalla lo vería.
    - **La impresora que recomiende Coddvisor para la caja** pesa tanto como
      la técnica: una que solo usa Bluetooth clásico no funciona con el
      iPhone, se construya como se construya.
    - **La meta que mide si los avisos sirven**: que al menos 6 de cada 10
      postulaciones reciban una respuesta de una persona antes del cierre
      automático, que no cuenta como respuesta. Se mide con totales de las
      tablas de Talento, sin rastreadores de terceros ni píxeles en el correo.
    - **La regla pública contra las copias falsas**, repetida en la
      aplicación, el canal y cada correo: «Coddvisor Talento nunca le pide
      dinero ni le escribe primero por WhatsApp».
18. **Una persona, una sola cuenta, aunque entre de dos formas.** Hoy cada
    cuenta de Coddvisor se reconoce por un solo identificador del proveedor
    de cuentas (`control.cuenta.proveedor_cuenta_id`, único). Con «Iniciar
    sesión con Apple», quien entró con Google en la web y después entra con
    Apple en su iPhone, eligiendo ocultar su correo, quedaría con dos
    cuentas: dos perfiles, dos historias de postulaciones y dos lugares que
    olvidar, contra lo que promete «La estructura de la plataforma», punto 2.
    Antes de construir hay que decidir cómo se une una segunda forma de
    entrar a la misma cuenta (por ejemplo, pedir que la persona entre con
    la primera para sumar la segunda) y comprobar qué permite Supabase. Es
    un cambio del modelo de identidad, que se propone aparte, con su
    revisión independiente.

## Lo que se propone el 16 de diciembre de 2026: el CV a toques

A aprobar por la fundadora, con la ronda R17
(`../rondas/r17-cv-a-toques/especificacion.md`, RF-TAL-29).

- **El CV sin cuenta se construye ya, en la ola 5**, y no «después de abrir»
  como decía [talento-alcance.md](talento-alcance.md). El porqué: en enero es
  cuando más se busca, y no depende de lo que falta para abrir.
- **Vive solo en el teléfono.** No llena el perfil ni se envía al postular.
  Pasarlo al perfil es otra ronda.
- **Una pregunta por pantalla y tarjetas de tareas por oficio**, que la
  persona toca. Sin inteligencia artificial y sin puntaje.
- **«Mi primer trabajo»** son cuatro preguntas sobre hechos. Se guarda la
  tarea, nunca el parentesco ni a quién cuidó.

## Lo que se decidió el 17 de diciembre de 2026: la apertura (R21)

La especificación y cada respuesta:
`../rondas/r21-la-apertura/especificacion.md`.

1. Antes de la primera persona de fuera del equipo están todos los textos
   básicos. El abogado ya los entregó.
2. El equipo puede pausar un negocio antes de abrir (RF-TAL-35).
3. El freno a las frases que discriminan, la alerta de pagos y la lectura de
   avisos con viaje o alojamiento van en una ronda propia, antes de abrir al
   público.
4. Se abre sin confirmar el celular, y sin mostrar «Celular confirmado».
5. La ronda es corta. Sacar Zod y el reclamo del RUC van aparte.
6. Se abre por tandas, con la invitación que ya existe.
7. R8 va antes de abrir al público.
8. Se abre con las copias diarias y la recuperación ensayada. La recuperación
   al minuto llega con la primera venta real.
9. Salen de la lista, cada una con su señal: partir `postulacion_vista` (antes
   de 20 millones de filas), guardar en el borde (cuando las llamadas del mes
   pasen de la mitad de lo que incluye el plan), cambiar el secreto sin corte
   (antes de ponerle una fecha fija de cambio), la revisión del RUC a gran
   escala (al llegar a 3 000 negocios con avisos a la vista) y un freno por IP
   común (cuando un abuso pase los topes de la base). Las mira cada mes un
   administrador.
10. Quien es la única persona de su negocio puede borrar la dirección de sus
    locales al pedir que lo olviden.
11. La seguridad por fila en los reportes y las revisiones del equipo no va por
    ahora: las cuida una prueba.

## Lo que se decidió el 17 de diciembre de 2026: contra el abuso (R22)

La especificación y cada respuesta:
`../rondas/r22-contra-el-abuso/especificacion.md`. Los casos: RF-TAL-36 y
RF-TAL-37, y el cambio a RF-TAL-06. (Esta sección se escribió el 20-dic-2026,
papel al día, a aprobar por la fundadora; la decisión es del 17-dic-2026, de FE al especificar.)

1. **Una frase que puede discriminar no se puede dejar pasar con solo
   confirmar.** El negocio la cambia, o explica por qué no es un requisito y el
   aviso espera al equipo, que lo lee. Se descartó que bastara con confirmar,
   como decía antes «Confianza y estafas», y que no se pudiera publicar nunca.
2. **La alerta de pagos en el aviso no salta con cualquier palabra.** Solo con
   frases que piden plata a quien postula, y ese aviso lo lee el equipo. En la
   conversación basta que se hable de pagar.
3. **Un aviso que esperó al equipo y se rechaza no devuelve la publicación del
   mes.** Se pierde, como hoy con el primer aviso.

El primer aviso de cada negocio sigue sin salir al público sin la lectura del
equipo (RF-TAL-06, D4 del 6-dic-2026). El segundo sale sin cola solo si no
coincide con ninguna lista.

## Lo que se decidió el 21 de diciembre de 2026: la apertura, primera entrega (R21)

Decidió la fundadora (FA), al planear la primera entrega. La especificación y
cada respuesta: `../rondas/r21-la-apertura/especificacion.md`, «Aclaraciones».
Los casos: RF-TAL-16, RF-TAL-31 y RF-TAL-32.

1. **La lista de quienes pidieron que los olviden se guarda también fuera de la
   base, en GitHub, con la copia de cada noche.** La organización pasa al plan
   Team (US$ 16 al mes con 4 integrantes, US$ 4 por integrante), que es la
   condición del 29-nov-2026 para encender
   copias en GitHub (`../../propuestas/copias-de-respaldo.md`). Lo contrata un
   administrador; ninguna sesión contrata. Sin eso no se invita a nadie de fuera
   del equipo. Se descartaron GitHub gratis, que dependía de que el abogado
   dijera que la huella de la lista no es un dato personal, y Cloudflare, sin
   comprobar si su almacén pide contratar.
2. **Cuando la única persona de un negocio borra la dirección de sus locales,
   se vacían la calle, el distrito, su código y el nombre de cada local,** que
   queda eliminado con el día en que se olvidó. Los avisos ya cerrados guardan
   su distrito solo para quien postuló, sin mostrarlo al público, y sus enlaces
   siguen abriendo. El negocio queda sin locales y, para volver a publicar,
   suma uno. Se descartaron borrar también el distrito de los avisos, que
   dejaba sin abrir sus enlaces, y borrar solo la calle, porque el distrito y
   el nombre juntos pueden decir dónde vive. (Corrección del 21-dic-2026, al
   revisar el plan: borrar el distrito de los avisos no deja sin abrir sus
   enlaces, que se buscan solo por su código. Su costo real es que quien
   postuló pierde dónde postuló y que RF-TAL-31 no deja cambiar la dirección
   del aviso mientras exista.) Con ese costo dicho, la fundadora decidió el
   mismo día que **se vacían también las palabras del enlace** de todo aviso
   del negocio, que llevan el puesto y el distrito: el enlace sigue abriendo
   por su código, quien postuló sigue viendo el distrito en su postulación, y
   el distrito de los avisos cerrados queda solo para quien postuló, nunca a
   la vista del público. RF-TAL-31 suma esa excepción, con su caso. Se
   descartó dejarlas, porque la razón para dejarlas («los enlaces dejan de
   abrir») no era cierta.
3. **Restaurar una copia no devuelve el acceso que se quitó después de ella.**
   Las bajas de integrantes y los roles del equipo de Coddvisor cerrados
   después de la copia se anotan con su tipo, la huella de su identificador y
   su día, van en la lista que se guarda fuera de la base, junto a los
   olvidados, y restaurar los vuelve a quitar antes de abrir, con el mismo
   núcleo que la puerta de hoy. La comprobación de olvidos pendientes los
   cuenta y el ensayo los prueba (RF-TAL-16). Se hace en esta entrega, no en
   la segunda: sin eso, quien se dio de baja recupera su membresía al
   restaurar, entra otra vez con Google y lee los celulares de quienes
   postularon, y las tandas de invitados empiezan antes que la segunda
   entrega. Se anotan en una tabla aparte de la de los olvidados, porque una
   membresía se puede dar de baja más de una vez y la lista de los olvidados
   es la que pide la ley (decisión 25 del plan). Al revisar el plan, la misma
   decisión se aplicó igual a los demás caminos que quitan acceso: las
   suspensiones y los cambios de rol, las postulaciones retiradas, las
   entrevistas canceladas y los bloqueos se anotan en la misma tabla, y
   restaurar cancela las invitaciones pendientes. Queda fuera, como pregunta
   a la fundadora, el aviso que el equipo retiró después de la copia, que no
   quita datos ya dados. (Cambio del 29-dic-2026: sí los devolvía, porque el
   negocio volvía a leer a quienes postularon. FA decidió sumarlo antes de
   abrir: decisión 26 del plan. Ese día sumó también las direcciones que el
   equipo deja de dar por verificadas: decisión 27.)

## Lo que se decidió el 22 de diciembre de 2026: cinco pantallas de primer nivel (R36)

El 21-dic-2026 se dibujó cómo deberían verse cinco pantallas de la web real
(Mi cuenta, Inicio, Ficha del trabajo, Quienes postulan y Registre su
negocio): el lienzo «Talento: antes y después». El 22-dic-2026 FA pidió
construirlo y decidió:

1. **Va en su propia ronda, R36, encima de R12.** R12 termina como está. Se
   descartó cambiar R12: obliga a rehacer su plan y frena lo que está en
   curso. Se paga tocar dos veces algunas pantallas.
2. **Entran las cinco pantallas del lienzo y sus piezas comunes** (la portada
   cobalto, el botón discreto, el sueldo grande). Las demás pantallas van en
   otra ronda, cuando se vean y se aprueben sus dibujos. (Cambio del
   23-dic-2026, decisión de FA: Mi cuenta sale de la ronda y conserva el diseño
   que ya está en producción, sin portada. Quedan cuatro pantallas. Ver
   `../rondas/r39-escribanos/`.)
3. **No frena la apertura.** El diseño entra por partes. Se paga que las
   primeras personas puedan ver el diseño de hoy unas semanas.

El plan: `../rondas/r36-cinco-pantallas-de-primer-nivel/`.

Al planear, el mismo día, FA decidió tres puntos más, que cambian lo que R12
dejó o tiene pendiente:

4. **El Inicio en la computadora son tarjetas en dos columnas**, y cada una
   abre la página del aviso. Se deshace «el aviso al lado» de R12; sus
   pruebas se reescriben de página a página, sin borrar ninguna.
5. **La portada del Inicio le habla al negocio.** Cuando R12 haga «Para
   negocios», los tres pasos se mudan ahí.
6. **El botón de la ficha se llama «Postular».** El formulario no cambia por
   dentro; el panel lateral sigue siendo de R12.

## Lo que se decidió el 23 de diciembre de 2026: el perfil a toques (R45)

FA pidió que Mi perfil siga la maqueta navegable y decidió:

1. **Entran el diseño y los datos que se eligen a toques:** estudios, experiencia,
   trabajos anteriores, horarios, distritos y lo que sabe hacer. Los documentos, el
   CV, las confirmaciones y el sueldo anterior van en otras rondas. Se descartó
   hacer solo el diseño, que no le dice nada nuevo al negocio.
2. **Postular pide lo mismo que hoy.** Todo lo nuevo es opcional.
3. **«Lo que sabe hacer» usa la lista de requisitos de los avisos** (R18). El
   negocio lee lo que la persona marcó, sin compararlo con el aviso.
4. **La lista oficial de distritos se baja del INEI,** con el permiso de FA, y va
   antes que esta ronda.
5. **El consentimiento sube a la versión 2,** y la del abogado pasa a ser la 3. Él
   recibe la lista de lo que ahora se envía y la revisa antes de abrir al público.
6. **Lo que alguien ya escribió en «Dónde trabajó antes» se conserva** y viaja hasta
   que lo quite.

El plan: `../rondas/r45-mi-perfil-como-la-maqueta/`.

## Lo que se decidió el 28 de diciembre de 2026: cada lado con lo suyo (R52)

FA pidió separar lo que ve un negocio de lo que ve quien busca trabajo, como en la
maqueta, y decidió:

1. **Una cuenta para cada lado.** Cambia lo decidido en «Las cuentas»: una persona ya
   no será las dos cosas con la misma cuenta. Quien tenga un negocio y además busque
   trabajo usará otro correo. Se descartó dejar un paso permanente entre los dos lados.
2. **En dos rondas.** R52 separa los menús. La siguiente separa las cuentas: qué pasa
   con las que ya tienen las dos cosas, con quien busca trabajo y registra un negocio, y
   con quien acepta una invitación. Hasta que se una, vale la regla de antes y Mi cuenta
   lleva una fila provisional para pasar de un lado al otro.
3. **Quien tiene un negocio ve primero su negocio.**

El plan: `../rondas/r52-menu-separado/`.

## Lo que se decidió el 29 de diciembre de 2026: una sola maqueta

FA comparó lo publicado con la maqueta navegable y vio que no se parecían. Había
dos maquetas, y las instrucciones de Talento mandaban a partir de la otra. FA decidió:

1. **Manda la navegable, `prototipos/talento/`, en todas las pantallas.** Se descartó
   que cada pantalla siguiera la maqueta con que se construyó, que deja dos diseños.
   Se paga rehacer pantallas ya publicadas, como las de R36.
2. **Lo publicado se acerca por partes,** en la ronda R59: primero lo común y después
   el lado de quien busca trabajo.
3. **`prototipos/talento-rediseno/` queda como archivo,** con el aviso de que ya no
   manda. Se descartó borrarla: la navegable copia de ella parte de sus estilos y
   varias pruebas la abren.
4. **La portada del Inicio sigue oscura,** como en la navegable, y le habla a quien
   busca trabajo. La ficha de un trabajo pasa a fondo claro.
5. **El Inicio sale sin buscador** y lo suma cuando R31 esté lista.
6. **Vuelve el aviso elegido al lado de la lista,** en la computadora. Deshace lo que
   R36 decidió el 22-dic-2026.

Queda sin efecto lo que R36 decidió arriba donde la navegable dice otra cosa.

La regla completa, con lo que pasa si la maqueta choca con otra regla: `../CLAUDE.md`,
«La maqueta que manda».

## Lo que se decidió el 29 de diciembre de 2026: una cuenta para cada lado (R53)

FA completó lo que decidió el 28-dic-2026:

1. **Las cuentas que hoy tienen las dos cosas se quedan con el negocio.** Sus postulaciones
   en curso siguen hasta terminar. El perfil de la dueña se borra 30 días después de
   avisarle; el de quien trabaja en un negocio ajeno queda guardado.
2. **Quien ya busca trabajo registra su negocio con otro correo.**
3. **Quien acepta una invitación pasa su cuenta al negocio,** con aviso antes, y vuelve a
   buscar trabajo si lo deja. Se descartó pedirle otro correo: muchos tienen uno solo.
4. **Rige cuando Talento esté abierto al público.** Cerrado, el otro correo no podría entrar.

El plan: `../rondas/r53-una-cuenta-para-cada-lado/`.

## Lo que se decidió el 29 de diciembre de 2026: a quién contrató y las cifras del aviso (R54)

FA comparó Talento con la maqueta `prototipos/talento/`, pidió las funciones que faltan
y decidió:

1. **Contratar es solo confirmar.** El primer día va en su propia ronda.
2. **Se puede corregir**, y la persona vuelve a Me interesa. En la maqueta no se podía.
3. **Las cifras las ven todos mientras un plan no se pueda contratar.** Después vuelven
   al plan Contrata seguido (`talento-planes-y-pagos.md`).
4. **Las vistas se dicen hasta ayer y de 10 en 10.** Se descartó el número exacto: quien
   le manda el aviso a una sola persona sabría si lo abrió.

El plan: `../rondas/r54-contratados-y-cifras/`.

## Lo que se decidió el 30 de diciembre de 2026: cómo responde el negocio (R58)

FA comparó lo publicado con la maqueta, pidió las señales de confianza que faltan y
decidió:

1. **La cifra se muestra alta o baja,** desde 5 personas. Se descartó mostrar solo las
   buenas, que esconde a quien no responde.
2. **De un RUC de persona sale solo «Responde rápido»,** sin porcentaje ni días: la
   cifra permitiría unir sus avisos y es un dato personal.
3. **Cerrar el aviso sin contestar cuenta como sin respuesta.** Cambia lo escrito el
   3-dic-2026.
4. **Las valoraciones van después, en su propio plan,** cuando se sepa a quién se
   contrató (R54), y no salen al público sin la lectura de un abogado.

El plan: `../rondas/r58-responde-y-valoraciones/`.

## Lo que se decidió el 30 de diciembre de 2026: la página de los planes (R55)

FA pidió la página «Planes» de la maqueta y decidió:

1. **Los planes que no se pueden contratar se muestran, sin precio.** Dicen qué traen y
   que todavía no se pueden contratar. Precisa lo de R43 y R51: informar no es ofrecer.
   Los precios de «Los planes» siguen siendo una hipótesis por aprobar.
2. **Pedir otro plan es un mensaje a Coddvisor,** con el plan anotado. No cambia el plan
   ni cobra. Se descartó, por ahora, el piloto gratis de 90 días.
3. **«Ver planes» acompaña a lo que se usó del plan,** no a las vistas de los avisos, que
   Talento no cuenta.

El plan: `../rondas/r55-planes/`.
