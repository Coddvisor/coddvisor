# Talento: «Mi negocio», qué se pide, qué se oculta y cuándo se muestra

Estado: **decidida el 30-nov-2026** (las cuatro recomendaciones de «Lo que se decidió», abajo); la unión a `main` la aprueba la fundadora. Fecha: 30-nov-2026.
Completa la sección «Verificación del negocio» y «El lugar y las opciones del
aviso» de [talento.md](talento.md), y es la pareja de
«Mi perfil» (el lado de quien busca trabajo, que se trabaja en otra rama). El prototipo con estos cambios está en
[`prototipos/talento/`](../../../prototipos/talento/LEEME.md). No es código del
sistema ni contratación de nada.

Como manda el proyecto, aquí no se nombra ni se compara a otras empresas: se
cuentan los patrones. La comparación con nombre está en una nota privada que el
repositorio ignora (`talento-negocio-comparativa.local.md`).

## Qué cambia respecto de lo decidido el 28-nov-2026

| Antes | Ahora | Por qué |
|---|---|---|
| Quien postula ve la dirección exacta y el enlace al mapa **al postular** | Ve la **zona aproximada** al mirar y al postular. La dirección exacta y el punto, **desde que la empresa lo invita a una entrevista** | Postular es un toque y cualquiera puede hacerlo: con la regla anterior, una cuenta falsa conocía la puerta de cualquier negocio en un minuto |
| El negocio escribe la dirección y nada más | Además puede dejar su **ubicación en Google Maps** (opcional). Se guarda exacta y se muestra como un círculo | Quien postula ve si le queda a su alcance sin que se publique la puerta |
| La referencia («frente al parque») la ve quien postula | La ve desde la entrevista | Una referencia más un círculo de 300 m ya señala la puerta |
| El cargo es una lista corta | Lista más larga; el cargo **cambia cómo se verifica**; «Otro cargo» se escribe y alimenta una cola de sugerencias | Quien administra no es quien firma |
| Se pide celular | **Celular confirmado** por un WhatsApp que envía el dueño, y además **correo del negocio** como segundo contacto | Dos canales independientes cuestan poco y frenan cuentas inventadas. El 30-nov-2026 esta rama proponía confirmar solo el correo; el 1-dic-2026 la fundadora decidió el celular por WhatsApp, porque un correo se crea en un minuto ([talento.md](talento.md), «Una sola versión») |
| Una casa y un local a la calle se tratan igual | **Tipo de local** (calle, dentro de un edificio, casa) con cuidado distinto | El riesgo no es el mismo para la persona que va, ni para el dueño |

La primera fila contradice un texto ya escrito en la propuesta de Talento. Por
la regla 7 de `CLAUDE.md`, no se salta en silencio: si usted la aprueba, se
corrige `talento.md` (hecho en esta rama, para su revisión).

## Qué se piensa de cada dato: pedir, mostrar, ocultar

Principio: **se pide lo que prueba que el negocio es real, se muestra lo que
ayuda a decidir si postular, y se oculta lo que permitiría encontrar, acosar o
suplantar al dueño.** Cada dato se muestra en la etapa más tardía en que sigue
siendo útil.

| Dato | Se pide | Quién lo ve |
|---|---|---|
| Nombre, rubro, frase | Sí (la frase es opcional) | Todos |
| Cuántas personas piensa contratar este año (rangos) | Opcional | Solo el equipo. Sirve para sugerir el plan y para notar al negocio que dice contratar poco y publica mucho |
| Año de inicio y tamaño en rangos («4 a 10 personas») | Opcional | Todos. Muestran que el negocio existe hace tiempo; nunca la cifra exacta |
| Distrito y tipo de local | Sí | Todos |
| **Zona aproximada en el mapa** | Opcional | Todos |
| Qué revisó Coddvisor, cifra de respuesta, opiniones | Lo calcula el sistema | Todos |
| **Dirección exacta, referencia, punto exacto** | Dirección, sí; punto, opcional | Quien la empresa invita a entrevista, y desde ahí |
| RUC 20 (razón social) | Si tiene | Todos: es público en SUNAT |
| RUC 10 | Si tiene | Nadie de fuera: lleva el DNI del dueño dentro. En el negocio, solo quien lo administra (cambio del 23-dic-2026, R46, decidido por FA) |
| Nombres y apellidos de quien publica | Sí. **El DNI no se pide** | Solo el equipo. Sin una fuente legal para cotejarlo, un DNI escrito a mano no verifica nada y suma obligaciones de datos personales |
| Correo y celular del negocio | Celular, sí y confirmado por WhatsApp. Correo, sí, como segundo contacto | Solo el equipo. La persona escribe por el chat de Talento, sin WhatsApp |
| Cargo de quien publica | Sí | Solo el equipo |

Lo que **no** se agregó, a propósito:

- **Enlaces a redes o página web del negocio.** Parecen dar confianza, pero un
  estafador los copia de un negocio real. Entrarían junto a una revisión del
  dominio, no antes.
- **Foto del local o logo.** Hay que moderar imágenes y alguien puede subir la
  foto de un local ajeno. Después, con la verificación del punto en el mapa.
  (Cambio del 3-dic-2026: llegan después de abrir, solo del interior del
  lugar de trabajo y con las condiciones del CV; ver
  [talento-postular-con-criterio-y-sellos.md](talento-postular-con-criterio-y-sellos.md).)
- **Nombre y cargo de quien recibirá en la entrevista.** Es una buena idea para
  la persona que va («pregunte por Rosa»), pero necesita que la invitación lo
  pida. Va con la invitación, no con «Mi negocio».
- **Cuentas bancarias o Yape del negocio.** Talento no cobra a quien postula;
  pedir un medio de pago al negocio invita al engaño.

## La ubicación: un círculo, no un punto

### Cómo funciona

1. El negocio pega un enlace largo de Google Maps o dos coordenadas. Es
   opcional.
2. El sistema **comprueba** que el punto está en el Perú y a no más de 15 km del
   centro del distrito que el negocio declaró. Si no cuadra, lo dice.
3. El sistema guarda el punto exacto y **sortea una zona**: un círculo de 300 m
   (local a la calle o dentro de un edificio) o de 600 m (casa) cuyo centro se
   corre del local entre el 20 % y el 55 % del radio, en una dirección al azar.
   El local **siempre queda dentro** y **nunca en el centro**.
4. Quien mira un aviso ve el círculo, el radio y un enlace «Ver la zona en
   Google Maps». Quien es invitado a entrevista ve la dirección, la referencia
   y el punto exacto.
5. El dueño ve su propio local dentro del círculo, y entiende qué se muestra.

### Por qué así, y no de otra forma

- **El centro no puede ser el local.** Si el círculo estuviera centrado en la
  puerta, el círculo entregaría la puerta. La investigación sobre ocultamiento
  de ubicación lo advierte con ese mismo ejemplo.
- **La zona se sortea una vez y se guarda.** Si se sorteara en cada consulta,
  repetir la consulta mil veces promediaría el ruido y daría el punto real; hay
  ataques publicados que lo logran con cientos o miles de consultas.
- **Mover el punto poco no cambia la zona** (menos de 150 m). Así nadie puede ir
  moviendo su punto de a poco para descubrir dónde queda el centro.
- **La regla corre en el servidor.** El navegador de quien todavía no puede ver
  el punto exacto nunca lo recibe. Esconder el dato con la pantalla no sirve:
  cualquiera lo lee en la red.
- **No se muestran distancias exactas.** Un «a 340 m de usted» permite, con
  tres consultas desde tres lugares, calcular dónde está el local. Si se
  ofrece «cerca de mí», va por franjas de 1 km, y con límite de consultas.
- **Más radio para una casa.** Un negocio en un domicilio expone al dueño y
  a su familia. Las plataformas de alquiler de casas usan este mismo patrón:
  zona aproximada al mirar, dirección exacta cuando la reserva se confirma.

### Lo que esto no resuelve

- Una zona de 300 m en Lima contiene varias manzanas y muchos locales: es
  difícil, no imposible, saber cuál es. Para quien ya sabe a qué rubro se
  dedica el negocio, acota mucho. Por eso la referencia también se oculta.
- Quien se haga invitar a una entrevista conoce la dirección. Por eso la
  entrevista exige negocio verificado y la empresa decide a quién invita.
- **Cambiar el local después de verificado era un hueco, y ya está cubierto.**
  Un negocio verificado por un local podía pasar a publicar otro. Regla: el
  cambio **no se muestra hasta que una persona del equipo lo revisa**, y
  mientras tanto los avisos siguen mostrando el local anterior. Se revisa si
  cambia de **distrito**, si mueve el punto del mapa **más de 1 km**, si
  cambia la **dirección** de un negocio sin RUC (se verificó por ella) o si
  pasa de una **casa** a otro tipo de local (se quita un cuidado). Lo demás
  (nombre, frase, año, tamaño) cambia al momento. Al aprobarse, los avisos
  activos que mostraban el local anterior pasan al nuevo y todo queda en el
  historial; nada se borra. El negocio puede cancelar el cambio. Los umbrales
  son datos (`ubicacion.cambioDeLocal` en `datos.js`).
  **Sigue abierto:** cambiar el nombre o el rubro de un negocio verificado
  también cambia lo que se comprobó; hoy cambia al momento. (Cambio del
  23-dic-2026, R46, decidido por FA: el nombre y la frase esperan al equipo si el
  negocio ya tuvo un aviso aprobado; el rubro, que sale de una lista, cambia al
  momento.)
- **Con RUC, falta cotejar el punto con el domicilio fiscal** del padrón de
  SUNAT. Es dato público y gratuito; en el prototipo no hay padrón real.

### Un negocio en una casa

Es común en una micro y pequeña empresa y es el caso más delicado para quien va.
Reglas:

- La zona es más amplia (600 m).
- La primera entrevista es por llamada o videollamada. Desde el 12-dic-2026,
  por decisión de la fundadora, la base hace cumplir esto y solo esto: la
  primera entrevista nunca es en el local de una persona natural ni en una
  dirección que el equipo no revisó; en el local, solo en el local verificado
  de una persona jurídica (RF-TAL-14). Desde la segunda entrevista rigen las
  reglas de antes, y la base no impide que sea en el local de una persona
  natural: queda abierto para la fundadora (`talento.md`, «Lo abierto»).
- Sin RUC, el equipo además confirma la dirección por teléfono.
- El aviso lo dice a quien mira: «este negocio funciona en una casa».

### Qué hace quien va a una entrevista

Desde que ve la dirección, la pantalla le sugiere avisar a alguien de confianza
(un botón que abre WhatsApp con el lugar escrito) y le recuerda que nadie le
puede pedir plata. Cuesta poco y es lo que más protege a quien va.

## Cargos y rubros: la lista crece con el uso

- **Cargos.** Se separan en los que **firman** por el negocio (titular, gerente,
  representante legal, socio) y los de **apoyo** (administrador, encargado,
  jefe de personal, contador). Quien firma, con RUC activo y habido, se verifica
  al momento. Quien apoya **siempre pasa por el equipo**, que confirma con el
  titular. Es la misma lógica de las plataformas grandes: el negocio existe,
  pero ¿esta persona puede hablar por él?
- **«Otro cargo» y «Otro rubro».** Se escribe, la persona sigue adelante y el
  sistema lo guarda. Agrupa lo parecido (sin tildes, plural y singular), cuenta
  **negocios distintos** y, al llegar a tres, lo pasa a una cola. Lo que figura
  en una lista de prohibidos se descarta solo.
- **El sistema propone y una persona decide.** Nunca declara «legal» una
  actividad: solo descarta lo prohibido y avisa lo dudoso. Quien revisa mira
  tres cosas: que sea lícito, que no lleve sexo ni edad en el nombre y que no
  duplique uno existente. Es el mismo mecanismo que se propuso para los oficios
  de quien busca trabajo, para que haya una sola cola.
- La lista de cargos y de rubros son **datos** (`datos.js`), con la regla de
  cada cargo en el mismo dato, no en el código.

## Verificación: qué se suma

| Se suma | Qué prueba | Costo |
|---|---|---|
| Correo del negocio confirmado | Que hay un segundo canal y que no es la misma persona inventando dos cuentas | S/ 0 |
| El cargo cambia el camino | Que quien publica puede hablar por el negocio | Tiempo del equipo, solo en cargos de apoyo |
| El punto debe cuadrar con el distrito | Una incoherencia barata de detectar | S/ 0 |
| Cotejo con el domicilio fiscal (con RUC) | Que el local dicho es el de SUNAT, o que hay una razón para que no lo sea | S/ 0 (padrón diario) |
| Cuidado de casa | El caso de más riesgo para quien va | Tiempo del equipo, sin RUC |

Los mejores filtros contra el aviso falso no son más documentos. Son tres
cosas: **verificar antes de que el negocio hable con nadie, sacar a la persona
de la conversación lo más tarde posible, y pasar por una persona las decisiones
dudosas.** Lo demás es ajuste.

## Qué tan viable es

| Pieza | Viabilidad | Observación |
|---|---|---|
| Tipo de local, año, tamaño, cargos, rubros, correo | Alta | Campos y catálogos |
| Leer el punto de un enlace largo o de coordenadas | Alta | No usa ningún servicio de pago. El enlace corto de Google Maps se resuelve en el servidor |
| Zona aproximada en el servidor | Alta | Cálculo simple; sale una función de base de datos que entrega la zona y no el punto |
| Enlace «ver en Google Maps» | Alta | Es un enlace público, sin llave ni costo |
| **Mapa dibujado dentro de Talento** (el círculo sobre calles reales) | Media | Pide la API de mapas de Google o un servicio de mapas. Tiene precio por cada carga y por cada búsqueda de dirección, con un tramo mensual gratis y la facturación activada. **Contratarlo lo decide el fundador.** Mientras tanto, el prototipo dibuja un esquema y abre el mapa de Google en una pestaña |
| Autocompletar la dirección con búsqueda de lugares | Media | Mismo punto: es un servicio de pago. Sin él, el dueño pega el enlace |
| Ocultar el punto desde la base de datos | Alta | Una puerta de la base que decide por etapa. Sin ella, la regla no vale |
| Revisión humana de negocios sin RUC | Media | Se estimó 2 a 4 horas por día al año 3; por eso conviene empezar con reglas claras |

## Qué es simulado en el prototipo

- Los mapas son un dibujo, no un mapa real.
- El correo queda confirmado al enviar; en el sistema real, con un enlace.
- Los enlaces cortos de Google Maps se rechazan con un mensaje; en el sistema
  real se resuelven.
- El servidor que decide qué ve cada quien: aquí lo hace el mismo navegador.
  **Por eso el prototipo no demuestra la seguridad: demuestra la experiencia.**
- Los puntos de los negocios de ejemplo son inventados.

## Para la revisión legal

- Si la **zona aproximada** y el punto exacto de un negocio de una persona
  natural son dato personal (Ley 29733), y qué consentimiento pide dejarlos.
- Si el punto exacto del local de una **casa** necesita un texto de
  consentimiento aparte.
- Si Talento responde por una persona que va a una entrevista en un lugar que
  el negocio indicó, y cómo se redacta la advertencia.
- El texto que se muestra al negocio sobre quién ve qué (el prototipo lo
  lleva en una tabla).

## Lo que se decidió el 30 de noviembre de 2026

1. **La dirección exacta se ve desde la entrevista, no al postular.**
2. **No se activa un servicio de mapas con facturación todavía.** El esquema y
   el enlace a Google Maps alcanzan para probar con cinco dueños; se contrata
   cuando el uso lo pida y lo apruebe el fundador.
3. **Un negocio en una casa solo cita en un lugar público o por videollamada**
   la primera vez. (Cambio del 12-dic-2026, decidido por la fundadora: toda
   primera entrevista es por llamada o videollamada, salvo el local verificado
   de una persona jurídica. La base hace cumplir que la primera nunca sea en el
   local de una persona natural ni en una dirección sin revisar; desde la
   segunda, rigen las reglas de antes. `talento.md`, «Lo que se decidió el 12
   de diciembre de 2026: la primera entrevista».)
4. **El cargo de apoyo siempre pasa por el equipo** al inicio; se afloja con
   datos. (Cambio del 10-dic-2026: si envía la Ficha RUC de SUNAT, queda
   verificado sin esa llamada; ver
   [talento-verificacion-gratuita.md](talento-verificacion-gratuita.md), «Qué
   habilita cada nivel».)

La primera parte se construye en la ronda R46 (23-dic-2026,
[su especificación](../rondas/r46-mi-negocio/especificacion.md)): el nombre, a qué
se dedica, el año, el tamaño y la frase. De un negocio con RUC de persona se
muestra todo menos el nombre y la frase. El mapa, el tipo de local, «Otro rubro»
escrito a mano y cuántas personas piensa contratar esperan su propia ronda.

Todo esto es una hipótesis hasta probarla con cinco dueños, como pide
[04-experiencia.md](../../bases/04-experiencia.md).
