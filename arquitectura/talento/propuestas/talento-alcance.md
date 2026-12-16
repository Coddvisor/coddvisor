# Talento: cómo llega a más gente

Estado: **propuesta para decisión de la fundadora**. Fecha: 14-dic-2026.
La escribió una sesión de Claude Code, a pedido del equipo. El pedido:
«investigar de qué manera podemos dar mayor alcance» a Talento, «quizás a
través de blog, artículos o herramientas».

El plan de blog, artículos, herramientas y redes, con su calendario, está en
[talento-contenidos.md](talento-contenidos.md).

No es código ni una ronda. [talento-primer-lanzamiento.md](talento-primer-lanzamiento.md)
propone no abrir planes nuevos de Talento hasta abrir, salvo la ronda de
apertura. Por eso esta página dice tres cosas. Qué se puede hacer ya, fuera
del código de Talento. Qué conviene sumar a «La lista para abrir». Y qué
espera hasta después de abrir.

Como manda el proyecto, aquí no se nombra ni se compara a otras bolsas de
trabajo. Se nombran Google, WhatsApp, Facebook y TikTok solo para explicar
cómo se usan. Los nombres y las fuentes de lo que hacen otras empresas se
entregaron a la fundadora por fuera del repositorio.

**El sistema de gestión queda fuera por ahora.** El 14-dic-2026 el equipo
indicó que el sistema (el ERP) aún no se desarrollará. Por eso no es un canal
de esta propuesta, y nada de lo que sigue depende de él.

## En una frase

Casi todo lo que hace crecer a Talento sin pagar ya está decidido. **Lo que
falta es que exista**: ninguna ronda lo trae, la web real no deja que Google
ni WhatsApp lean un aviso, y www.coddvisor.com no lleva a Talento. Esta página
ordena lo que falta, suma lo nuevo (artículos, herramientas, el informe de
sueldos) y señala cinco choques entre decisiones.

## Lo que ya está decidido

| Qué | Dónde |
|---|---|
| «Para crecer sin costo: compartir cada aviso por WhatsApp, un cartel con QR para la vitrina, Google para empleos y un canal de WhatsApp con un resumen publicado a mano» | [talento.md](talento.md), «Lo que falta antes de construir», punto 16, «Cómo se avisa», 30-nov-2026 |
| Las páginas públicas las arma el servicio, para Google | [talento.md](talento.md), «La dirección», punto 2 |
| Las direcciones del subdominio: `/aviso/ayudante-de-panaderia-los-olivos-a1` para cada aviso, `/lima/los-olivos/cocina/` por lugar y oficio, `/negocio/<nombre>` para cada negocio | [talento.md](talento.md), «La dirección», punto 5 |
| Search Console propio, con su mapa de avisos; enlaces entre www y Talento; el sistema suma un acceso a «Contratar» (aplazado: el sistema no se desarrolla por ahora) | [talento.md](talento.md), «La dirección» |
| El aviso en Google, campo por campo: cada opción con su dirección y su marcado, nunca la calle ni el RUC, «postular directo» solo si basta entrar con Google y el perfil rápido, y al cerrar la página «responde que ya no existe» con la baja antes que lo nuevo | [talento-postular-con-criterio-y-sellos.md](talento-postular-con-criterio-y-sellos.md), «El aviso en la búsqueda de empleos de Google» |
| Se abre por oleadas de tres ciudades. Cada oleada empieza por las personas, con convenios con CETPRO, institutos y municipalidades. La siguiente se abre cuando una ciudad pasa `umbral_oleada` (por ejemplo, el 60 % de los avisos con 3 postulantes en 72 horas) | La misma, sección 12, «Cómo se lanza» |
| «Gratis hasta llenar la zona» | [talento-su-proximo-paso.md](talento-su-proximo-paso.md), «Por etapas» |
| Los avisos se ven sin cuenta; nunca la dirección exacta | `../RF-TAL.md`, RF-TAL-07 |
| Las visitas se cuentan sin cookies, también «de dónde llegan», con una lista cerrada de orígenes (`empleo.origen_de_visita`) | RF-TAL-24 |
| El canal «Talento» del motor de llegada: 5 negocios activos a 30 días al mes en el mes 6 y 20 en el mes 12, como ejemplo | `../../brujula/15-prioridad-numero-uno-motor.md`, 15.4 |
| Las herramientas y el blog de www son canal; el resultado nunca se esconde detrás de un registro | `../../brujula/12-lo-que-va-alrededor.md`, 12.2 |

## Lo que se encontró el 14-dic-2026

| Qué | Cómo está |
|---|---|
| La web real de Talento (`aplicaciones/talento/`) | Se arma en el navegador. Su `index.html` trae una raíz vacía y un título fijo. WhatsApp no ejecuta el programa de la página: un aviso compartido sale sin puesto ni sueldo. Google lo puede leer, más lento y sin garantía. Se apartó de lo decidido en «La dirección», punto 2 |
| La dirección de un aviso en la web real | `/trabajos/<id>`, solo con el número (`aplicaciones/talento/src/rutas/trabajos.tsx`). No es la decidida |
| La lista pública del servidor | No filtra por oficio ni por distrito: solo pide más avisos (`modulos/empleo/servidor/rutas.ts`) |
| Las rondas planeadas, también la de apertura | Ninguna trae el mapa, la vista previa, los datos para Google, la dirección con palabras ni el cartel |
| talento.coddvisor.com | Sigue mostrando el prototipo, con `noindex`. Su `sitemap.xml` no existe |
| www.coddvisor.com | 7 herramientas y 22 artículos, 9 de temas laborales (sueldo mínimo, medio tiempo, horas extra, T-Registro, liquidación, Vida Ley y otros). **Ningún enlace a Talento**: el pie dice «Talento En desarrollo», sin enlace |

## Cinco choques entre decisiones

Se señalan aquí, a la vista, como pide la regla 7 de `CLAUDE.md`. Ninguno se
cambia en esta solicitud: cada uno va en la suya, si la fundadora lo decide.

| Choque | Qué dice cada lado | Recomendación |
|---|---|---|
| **Anuncios pagados** | La sección 12 de postular con criterio (3-dic) pone anuncios de Google para las empresas de cada oleada. La brújula (11-dic, 15.8) dice «sin publicidad pagada al inicio» | Seguir la brújula, que es la más reciente, y corregir la sección 12. Los anuncios vuelven cuando se sepa cuánto cuesta traer un negocio por canal |
| **La dirección del aviso** | `talento.md` decidió `/aviso/<palabras>-<código>`. La web real usa `/trabajos/<id>` | La decidida. La de hoy sigue funcionando y lleva a la decidida |
| **«Abre en todo el Perú desde el día uno»** | Lo dice la sección 12 (3-dic). El camino corto (12-dic) abre con una lista de invitados, por tandas | Mientras dure la lista, cada tanda es una oleada chica, invitada por ciudad. La regla de las oleadas sigue igual |
| **La meta del canal Talento** | La brújula la cuenta en negocios activos a 30 días en el sistema. El sistema no se desarrolla por ahora: la meta marca cero aunque Talento crezca | Cifras propias para Talento desde el primer mes («Cómo se mide», abajo). La de la brújula se retoma cuando haya sistema. Es un cambio a 15.4 |
| **El informe de sueldos y la pregunta 8** | La brújula (20.1, pregunta 8) dice que otro negocio ve, como mucho, un porcentaje redondeado, y nunca montos. Cada sueldo de un aviso ya es público, pero sumarlos por oficio y ciudad muestra montos | Permitir montos de lo que ya es público, con las reglas del canal 11. Es un cambio a la vista, con la revisión de libre competencia de 17.5 |

## Por dónde empieza: la ciudad de la oleada

Una bolsa de trabajo tiene dos lados. Cada uno vuelve solo si encuentra al
otro. Lo que manda no es cuánta gente visita Talento en el país: es **cuántos
avisos y postulantes hay en una misma ciudad**. Ya se decidió medirlo así, con
`umbral_oleada`.

Esta propuesta toma esa decisión como el centro del alcance:

- **La zona de llegada es la ciudad de la oleada**: un conjunto de distritos
  del catálogo de lugares, que es un dato por país. No limita quién publica.
  Google llega a todo el país y nadie se queda fuera. Lo que se concentra son
  las horas del equipo, los canales a mano y el orden de las tandas.
- **Cada canal se mide por cuánto acerca su ciudad a `umbral_oleada`.** Una
  visita de Arequipa cuando la oleada es Lima Norte no llena nada.
- **La primera ciudad se elige con cuatro criterios.** Muchos negocios con RUC
  que contratan. Que el equipo llegue cada semana. Un aliado local dispuesto:
  un CETPRO, un instituto o una municipalidad. Y búsquedas de trabajo de esa ciudad en
  Google.
- **Los canales a mano se dejan al llenar la ciudad.** Los grupos, el canal de
  WhatsApp y las alianzas cuestan horas por ciudad y no crecen solos. Cuando
  una ciudad pasa su umbral, esas horas van a la siguiente. Si en tres meses
  un canal no trae la mitad de su meta, se revisa (brújula 15.4).

**Las dos semanas antes de cada oleada** (decidido: primero las personas) van
los canales que traen personas sin necesitar avisos: las alianzas, el CV y las
guías. **Después**, los que traen negocios: las tandas, los contadores, www y
el cartel. Google, WhatsApp y las páginas por oficio y distrito trabajan solos
desde que hay avisos.

## Los canales

| N.º | Canal | Trae | ¿Ya decidido? | Costo en el plan gratis | Cuándo |
|---|---|---|---|---|---|
| 1 | Cada aviso, legible para Google y WhatsApp | Los dos | Sí; falta construirlo | Casi nada: guardado en el borde | «La lista para abrir» |
| 2 | Las tandas, en la calle | Negocios | Nuevo | Horas del equipo, por ciudad | Con cada tanda |
| 3 | El cartel y el estado de WhatsApp | Los dos, de la misma ciudad | El cartel sí; el estado es nuevo | Nada: se arma en el teléfono | Primero, después de abrir |
| 4 | www lleva a Talento | Negocios | Los enlaces sí; los artículos son nuevos | Horas del equipo | Ya, en el repositorio del sitio |
| 5 | Contadores | Negocios | Nuevo para Talento | Horas del equipo | Con las tandas |
| 6 | ~~«Contratar» en el sistema~~ | — | Aplazado | — | **Descartado por ahora** |
| 7 | Artículos y herramientas para quien busca trabajo | Personas | Nuevo | Horas del equipo; corren en el teléfono | Las dos semanas antes de cada oleada |
| 8 | Alianzas con CETPRO, institutos y municipalidades | Personas | Sí | Horas del equipo, por ciudad | Las dos semanas antes de cada oleada |
| 9 | El canal de WhatsApp y los grupos de Facebook | Personas | El canal sí; los grupos son nuevos | Horas del equipo, por ciudad | Con cada oleada |
| 10 | Páginas por oficio y distrito | Personas | Las direcciones sí | Casi nada | Cuando una ciudad pase el mínimo |
| 11 | El informe de sueldos | Los dos, la prensa | Nuevo | Horas del equipo | Cuando haya avisos de sobra |
| 12 | Agregadores de avisos | Personas | Nuevo | Depende de cada uno | Al final, uno por uno |

### 1. Cada aviso, legible para Google y WhatsApp

Es la pieza que falta antes que todas. Sin ella, el cartel, el canal, los
grupos y las páginas por oficio mandan gente a una página que Google tarda en
leer y que WhatsApp muestra vacía.

**Qué es.** Cuando alguien abre un aviso, la página ya llega completa: su
título, su descripción, su imagen de vista previa y sus datos para la búsqueda
de empleos de Google. Lo demás de la página sigue igual. Google dice que su búsqueda de
empleos está disponible en toda Latinoamérica.

**Primero, comprobarlo.** Antes de construir, alguien busca desde el Perú
«trabajo de ventas en Lima» y mira si aparece el recuadro de empleos de
Google. Si no aparece, la vista previa de WhatsApp pasa a ser lo principal de
esta pieza. Los datos para Google quedan como un añadido.

**Los datos para Google.** Ya están decididos campo por campo. Lo leído en la
guía de Google el 14-dic-2026 los confirma y suma un caso:

- **Postular directo.** La regla decidida encaja con Google. Para Google, una
  postulación deja de ser directa si hay que entrar más de una vez.
- **Cada opción en su página.** Google pide un aviso por página, y la decisión
  ya le da a cada opción su dirección.
- **El negocio con RUC 10.** Su nombre público llega vacío (RF-TAL-04). Google
  pide el nombre de quien contrata, y acepta el valor `confidential` para quien
  contrata sin dar su nombre. Recomendación: un aviso con el nombre público
  vacío lleva `confidential`. **Nunca se toma un nombre de otra tabla.** Quien
  contrata lleva solo el nombre público: sin el RUC, sin enlaces a otras
  páginas y sin logo. Una prueba arma los datos de un aviso de RUC 10 y falla
  si aparece cualquier texto del negocio que no sea público.

**Lo que sale de Talento se arma solo con el catálogo.** El puesto y las
tareas son texto libre del negocio. Pueden traer un celular, un correo o
«escríbame al WhatsApp», que es justo como empiezan las estafas
([talento-avisos.md](talento-avisos.md), punto 2). Lo que llega a un
agregador o a un chat no se puede retirar. Por eso:

- La vista previa, su imagen, el cartel, el canal, los grupos y los
  agregadores llevan solo lo del catálogo: oficio, sueldo, unidad, jornada y
  distrito.
- El puesto y las tareas salen solo en la página del aviso y en sus datos
  para Google.
- Al publicar, la base rechaza un puesto o unas tareas con un celular, un
  correo, un enlace o un número de documento. Si el filtro de frases de hoy
  no lo hace, se suma.

**Cuando el aviso deja de estar.** Puede estar cerrado, vencido, pausado por
un RUC que dejó de estar activo y habido (RF-TAL-04) o retirado por el equipo
(RF-TAL-17). En los cuatro casos la página responde que ya no existe, sin
puesto, sueldo, tareas ni nombre, y muestra avisos vigentes de la ciudad. Se
ve igual en los cuatro, porque reportar no deja marca (RF-TAL-17). La
dirección sale del mapa, del archivo de los agregadores y del borde, también
su imagen. La baja se avisa a Google antes que lo nuevo, y primero lo
retirado por posible trata. Lo mismo vale cuando un negocio se va o pide que
lo olviden. Nada se borra: la fila sigue en la base con su `situacion`; lo
que cambia es la página.

**Avisar a Google.** Google tiene una vía para que una bolsa le avise de cada
aviso nuevo o cerrado. Solo se permite para avisos de trabajo, y da 200
avisos por día. Cien mil negocios con un aviso al mes son unos 3 300 avisos al
día: unas 16 veces el cupo. Por eso:

- La fecha de vencimiento ya va en los datos del aviso, sin gastar cupo.
- A Google se le avisa solo lo nuevo y lo cerrado antes de tiempo, por una
  cola con tope diario, que es un dato. Lo demás lo encuentra en el mapa.
- Se empieza sin esa vía. Primero se mide en Search Console cuánto tarda
  Google en leer los avisos.

**La vista previa en WhatsApp.** WhatsApp lee el título, la descripción, la
dirección y la imagen, sin ejecutar el programa de la página. La imagen pesa
menos de 600 KB y mide al menos 300 px de ancho. Se empieza con la imagen de
la marca. Después, una por oficio, que es un dato. Una imagen por aviso,
armada a cada rato, probablemente pasa el tope de cálculo del plan gratis del
borde, y pagar el plan es una compra que pide un administrador.

**El mapa del sitio.** Un índice de mapas, partido por país y por día de
publicación. Cada archivo tiene menos de 50 000 direcciones y 50 MB, y se arma
por cursor. Solo lleva avisos vigentes, con su fecha exacta de cambio.

**El costo en el plan gratis.** Cada visita de un robot o de una vista previa
que no está guardada en el borde llama a la base. El proyecto gratis pasa a
Pro al superar 350 000 llamadas al mes ([talento.md](talento.md), decisión del
12-dic-2026). Por eso lo público se guarda en el borde y se borra de ahí al
publicar o al cerrar.

**Cómo se construye.** Lo que hay hoy, leído en el código el 14-dic-2026:

- La ficha pública ya existe en el servidor y trae casi todo lo que Google
  pide: puesto, oficio, distrito, opciones con sueldo y unidad, tareas y las
  dos fechas. Lo vencido u oculto ya responde que no existe.
- La comunidad ya arma sus páginas en el servidor «para que Google las lea»
  (`sistema/aplicaciones/servicio/comunidad/paginas.ts` y `mapa.ts`). Llevan
  su título, su descripción, su dirección principal, su mapa y su
  `robots.txt`, y escapan todo texto. Es el molde.
- La puerta de Talento la arma R9 con el código del repartidor (T36 a T38 y
  T42, abiertas).

| Camino | Qué es | Costo | Riesgo |
|---|---|---|---|
| A. La puerta reescribe la cabecera | El programa del borde lee la ficha y cambia el `<head>` | Bajo a medio | La puerta tendría que cargar el catálogo de textos y repetir la regla del RUC 10. Toca código que también sirve al sistema |
| **B. El servidor arma la cabecera y la puerta la pega (recomendado)** | `empleo` suma una ruta pública que devuelve la cabecera ya escapada, más el mapa y el `robots.txt`, con el molde de la comunidad. La puerta pone ese texto en una marca del `index.html`. Guarda el resultado por dirección, igual para todos y sin cookies | Medio: unas 10 tareas | Sin guardar, cuesta dos idas. Toca la puerta compartida, como ya prevé R9 |
| C. Armar las páginas al construir la web | Sirve para lo fijo, no para avisos que cambian cada día | — | Se descarta para los avisos |
| D. Toda la web armada en el servidor | Cambia cómo se arma y se carga toda la web | Alto | Se descarta |

El camino B cumple «La dirección», punto 2, sin rehacer la web. Deja los
textos y las reglas en el servidor, con el catálogo y la base, y no suma
JavaScript (RF-TAL-27): la cabecera es texto. Los moldes del título y de la
descripción van al catálogo. La moneda, el país, la unidad del sueldo y el
tipo de jornada en el idioma de Google salen de los datos del país, nunca
escritos a mano. **Hasta abrir del todo, todo sigue con `noindex`**: la
dirección provisional y la lista de invitados no se muestran a Google.

**Dónde entra.** Como un punto más de «La lista para abrir», en la ronda de
apertura, y no como plan nuevo: cumple lo decidido el 28 y el 30-nov-2026. La
ronda lleva la cabecera, los datos para Google, la dirección decidida, el
índice de mapas y el `robots.txt`. El alta en Search Console la hace un
administrador, ya, sin código.

### 2. Las tandas, en la calle

Mientras dure la lista de invitados (camino corto; T40 y T43 de R9), cada
tanda se invita en una sola ciudad. El equipo recorre sus calles comerciales.
Ofrece publicar gratis a los negocios que ya tienen el papel de «Se necesita
personal» en la puerta, y los acompaña a publicar desde su teléfono. Ese
papel es la mejor señal de que el negocio contrata hoy. Las personas de la
tanda llegan por un CETPRO o un instituto de esa ciudad (canal 8).

### 3. El cartel y el estado de WhatsApp

El dueño de una tienda ya pega un papel en su puerta. Talento se lo da mejor
hecho, desde su aviso. Un botón arma dos piezas en el teléfono. La primera es
el PDF para la puerta, en el tamaño de papel del país, que es un dato. La
segunda es una imagen vertical para el estado de WhatsApp, que se comparte
con el menú del teléfono. El estado no pide impresora, y entre los contactos
de un dueño hay otros dueños.

```
BUSCAMOS GENTE PARA VENTAS
Tiempo completo, S/ 1,400 al mes
San Miguel, Lima

Escanee para ver el aviso y postular
[código QR]
talento.coddvisor.com/aviso/ventas-san-miguel-a1

Es de Coddvisor solo si la dirección empieza con talento.coddvisor.com.
Postular no le cuesta nada. Nunca le pediremos dinero.
Servicio privado de Coddvisor, no del Estado.
```

**Por qué.** Casi nadie lo busca en Google: el cartel y el armador de avisos
salen casi en cero en Google Trends. Pero trae a quien pasa por la puerta,
que vive o trabaja cerca: **llena la ciudad**. Y muestra la marca en la
calle, a otros dueños.

**Cuidados.**

- El título sale del oficio del aviso, que no lleva sexo, y pasa por la misma
  revisión de frases que discriminan que el aviso. Lo demás sale del
  catálogo, no del texto libre.
- El QR lleva la dirección del aviso con el código de canal `cartel`. La
  dirección va también en letras, para que se pueda comprobar.
- Antes de imprimir: «Quien vea el cartel sabrá que el aviso es de este
  local. Si su local es también su casa, piénselo antes de pegarlo.»
- Cuando el aviso deja de estar, el QR lleva a la página que lo dice y a
  otros avisos de la ciudad.
- Alguien puede copiar el cartel con su propio QR, o pegar un QR encima. Por
  eso el cartel dice cómo reconocer la dirección. Una página «Nuestros
  canales» lista los oficiales y deja reportar uno que usa el nombre de
  Coddvisor.

Quien ve un aviso que no es para él lee «¿Conoce a alguien para este puesto?
Compártalo», con el código `compartido`.

### 4. www lleva a Talento

Se puede empezar hoy, en el repositorio del sitio (`Coddvisor/web`, con su
propio `CLAUDE.md`), sin tocar el código de Talento.

- **El pie y el menú** pasan de «Talento En desarrollo» a un enlace «Coddvisor
  Talento». Se prende el día que Talento abra del todo, sin lista de
  invitados. Antes no: invitaría a publicar a quien todavía no puede.
- **Los 9 artículos laborales y «Costo real de un integrante» terminan con
  una invitación**: «¿Necesita gente para su negocio? Publique su aviso gratis
  en Coddvisor Talento». La leen justo los dueños que están por contratar.
  Quien busca «sueldo mínimo» o «T-Registro» ya tiene a alguien o lo va a
  tener. Se prepara ahora y se prende con el enlace del pie.
- **Una serie nueva, «Contratar bien»**, para el dueño. Cómo escribir un aviso
  que se responde, con el sueldo a la vista. Cuánto se paga por oficio:
  primero con la norma, después con el informe del canal 11. El periodo de
  prueba y el primer día. Cómo reconocer a quien usa su nombre para estafar.
  Es una guía, nunca un contrato de la casa, que pediría revisión legal.
- **El calendario**, atado a cuándo busca el dueño. Lo medido en Google Trends
  el 14-dic-2026 es interés relativo, no cantidad de búsquedas. «Sueldo
  mínimo» sube a fines de septiembre y en octubre. «Gratificación», en julio y
  diciembre. «CTS», en mayo y noviembre. «Sueldo mínimo» es lo más buscado
  del lado del negocio.
- **El sueldo mínimo cambia pronto.** El blog ya dice S/ 1,230 (DS
  015-2026-TR, desde el 1-oct-2026). Hay un segundo tramo anunciado para el
  primer semestre de 2027, sin decreto todavía. El artículo tiene que estar
  listo para cambiar ese día, con su fecha y su norma.

### 5. Contadores

Atienden justo a negocios con RUC, y hacen el alta en T-Registro cuando el
negocio contrata: saben quién va a contratar antes que nadie. Es el primer
canal de la tabla del motor (brújula 15.4 y 15.5). Para Talento, el contador
recibe un enlace de su ciudad con la marca `contador`, y nada más: sin
comisión (brújula 15.10).

### 6. «Contratar» en el sistema: descartado por ahora

El acceso estaba decidido, pero el sistema no se desarrolla por ahora. El
número se deja para no cambiar las referencias de los demás canales. Los
negocios llegan por las tandas, los contadores, www y el cartel.

### 7. Artículos y herramientas para quien busca trabajo

La regla de dónde va cada cosa: lo del negocio y las calculadoras de ley, en
www; lo demás de quien busca trabajo, en Talento. Mientras Talento no abra ni
Google pueda leerlo, las guías de quien busca salen primero en www y después
pasan a Talento ([talento-contenidos.md](talento-contenidos.md)). Google le da a un
subdominio relevancia propia y su propio nombre de sitio. Todo corre en el
teléfono.

| Pieza | Por qué | Dónde | Cuidado |
|---|---|---|---|
| **El CV sin cuenta** | Lo más buscado de este lado en enero, y lo que más le falta a quien no tiene CV | Talento | Ver abajo |
| **Cómo reconocer una oferta falsa** | La policía y la autoridad de datos alertan de ofertas falsas por mensajería y redes. Es la promesa de Talento hecha artículo | Talento | Nunca asusta: dice cómo se ve un aviso de verdad |
| **«Cuánto me toca» de gratificación y CTS** | Lo más buscado del grupo, en fechas que se conocen | www, junto a las de hoy | Las mismas calculadoras, desde el otro lado. Toda cifra con fecha y fuente. Pregunta el régimen del negocio: la microempresa inscrita no paga CTS ni gratificación. Dice que todavía no tiene revisión externa (brújula 12.2) |
| **Cómo escribir su carta de renuncia** | Se busca más de lo esperado, en diciembre y enero, y quien renuncia busca otro trabajo | Talento | Una guía con un ejemplo, revisada por el abogado |
| **El Certificado Único Laboral, un trámite sin costo** | Le sirve a quien postula | Talento | Se explica como trámite. Talento no se presenta como parte del Estado |
| Sueldo neto, simulador de entrevista | Poca demanda; tasas que cambian | — | Después |

**El CV sin cuenta.** Cumple lo ya decidido en
[talento-investigacion.md](talento-investigacion.md), y lo pone afuera, donde
lo encuentra quien no conoce Talento. A la persona no se le dice «gratis»,
que es la palabra de los avisos falsos: «Arme su CV sin cuenta. No le cuesta
nada.» Esto cambia el nombre «Su CV, gratis» del 30-nov-2026, y se anota allá.
Al final, una sola invitación, «Postule con su CV en Coddvisor Talento», que
no lleva lo escrito. Para que de verdad corra en el teléfono:

- La página solo puede hablar con el contador de visitas de Talento. No
  carga programas de afuera, ni letras, ni el registro de errores. Una prueba
  llena el CV, arma el PDF y falla ante cualquier otro pedido.
- No guarda nada en el teléfono, salvo que la persona toque «Guardar en este
  teléfono», con «Borrar» a la vista: hay celulares compartidos.
- No pide DNI, foto, fecha de nacimiento, estado civil ni sexo. Un modo «sin
  experiencia» pide oficios, horarios y distrito, no estudios.
- Se cuentan las visitas, no los PDF: contar un PDF ya es un envío.
- El PDF pesa poco: muchas personas entran sin plan de datos.

### 8. Alianzas con CETPRO, institutos y municipalidades

Ya decididas como el primer paso de cada oleada. Lo que esta propuesta suma:

| Con quién | Qué se les ofrece | Qué traen |
|---|---|---|
| CETPRO e institutos | Un enlace fijo y un cartel con los avisos de su ciudad, con la marca `alianza`, para sus egresados. Los CETPRO pueden hacer prácticas en empresas | Personas con oficio, de la ciudad |
| Municipalidades | Un enlace con los avisos de su distrito para su bolsa de trabajo | Vecinos que buscan trabajo cerca, y negocios del distrito |
| ONG de empleo para jóvenes | El CV sin cuenta y la guía contra estafas | Personas que recién empiezan |

Cada persona se inscribe ella misma: ninguna entidad le pasa datos a
Coddvisor. El convenio es sin pago y sin exclusividad, y dice que Coddvisor
Talento es un servicio privado. Con el servicio público de empleo no se hace
alianza: se lo nombra como un trámite útil, nunca como socio.

### 9. El canal de WhatsApp y los grupos de Facebook

- **El canal de WhatsApp de Coddvisor Talento.** Ya decidido, con un resumen
  publicado a mano. Esta propuesta lo pasa a **uno por ciudad**, para que
  cada uno sirva a su oleada. Es un canal de difusión: Coddvisor no ve el
  número de quien lo sigue, y nadie recibe un mensaje que no pidió. No choca
  con [talento-avisos.md](talento-avisos.md), que quitó los avisos personales
  por WhatsApp por su costo y porque enseña a tocar enlaces en mensajería. Por
  eso el resumen lleva un solo enlace, siempre a talento.coddvisor.com, y lo
  arma Talento con lo del catálogo, para copiar y pegar. El Ministerio de
  Trabajo abrió su propio canal en junio de 2026: cada mensaje dice, en una
  línea fija, que es un servicio privado de Coddvisor.
- **Los grupos de Facebook de trabajo por distrito.** Se publica el aviso con
  su enlace, desde la página de Coddvisor Talento y nunca desde un perfil
  personal, respetando las reglas de cada grupo. Nunca se recogen teléfonos de
  los grupos ni se escribe por privado a nadie. A quien escribe se le responde
  solo con el enlace. El equipo anota en qué grupo publicó cada aviso y lo
  borra el día que el aviso deja de estar.
- **TikTok, con guías y no con avisos**: «cuánto se gana en ventas en Lima»,
  «cómo armar su CV sin experiencia». Es el canal «Contenido en redes» de la
  brújula (15.4), con su código.

Toda publicación lleva «Nunca le pediremos dinero para postular».

### 10. Páginas por oficio y distrito

Ya decididas en las direcciones (`/lima/los-olivos/cocina/`). La gente busca
así. El autocompletado de Google en el Perú, el 14-dic-2026, sugería «trabajo
sin experiencia en Los Olivos», «trabajo medio tiempo en la mañana» y «se
necesita chofer A2B». No hay cifras públicas de cuántas veces se busca cada
una.

**El riesgo.** Google castiga las páginas casi vacías y las hechas en serie
para cada ciudad que llevan a lo mismo: «contenido a escala», desde marzo de
2024. Una página «Ventas en Ate» sin avisos le hace daño a todo el sitio.

**Las reglas que se proponen:**

- Una combinación entra al buscador solo con suficientes avisos vigentes de
  suficientes negocios distintos. Los dos mínimos son datos.
- El número sale de un conteo por oficio y distrito que sube al publicar y
  baja al cerrar. Con unos 1 890 distritos hay cientos de miles de
  combinaciones: no se cuentan en cada visita.
- Cada página trae lo suyo: cuántos avisos hay, el rango de sueldos (con las
  reglas del canal 11), la fecha del último y los distritos vecinos. Los
  vecinos son una tabla del catálogo de cada país.
- Debajo del mínimo, la página se ve, pero pide no entrar al buscador y
  muestra avisos cercanos. Una combinación que nunca existió responde que no
  existe. Ninguna de las dos va al mapa. Los filtros libres nunca entran al
  buscador.
- Los filtros que la gente escribe van primero: turno, jornada y «sin
  experiencia».
- Hoy la lista pública no filtra por oficio ni por distrito. Estas páginas
  esperan a la búsqueda, con sus filtros y su índice
  (`../../modulos/empleo.md`).

### 11. El informe de sueldos

Dos veces al año: **cuánto se ofrece por oficio y ciudad**, con los avisos
publicados en Talento. No usa datos de personas ni nombra negocios. Se publica
abierto, sin pedir correo, con su método: de dónde sale, cuántos avisos, qué
periodo, y que es lo **ofrecido**, no lo pagado. No se parece a una
estadística oficial.

**Por qué.** Los informes de sueldos salen seguido en la prensa económica, y
son de lo que más enlaces consigue; la evidencia son casos, no estudios. El
de Talento usa el sueldo que se ofrece, que es obligatorio en cada aviso. Usa
el mismo dato que el indicador 3 de impacto, empleo con sueldo de ley
(`../../brujula/16-impacto-social.md`), pero no lo mide: el indicador cuenta
contrataciones.

**Para que no delate a nadie.** Un sueldo de un aviso es el precio de un
negocio en una zona (brújula 17.4 y 17.5). Un negocio con seis avisos de
ventas en un distrito chico es la celda entera.

- Una celda se muestra solo con al menos 10 negocios distintos, ninguno con
  más de la mitad de los avisos. Y solo si restarla de la zona de al lado no
  deja menos de 10. Los tres son datos.
- Se muestran la mediana y un rango entre percentiles, redondeados. Nunca el
  mínimo ni el máximo.
- Se descargan las celdas, nunca los avisos.
- Antes del primer informe se hace la revisión escrita de libre competencia
  de la brújula (17.5), y se decide el choque con la pregunta 8 (arriba).

**Cuándo.** Cuando las primeras ciudades tengan avisos de sobra. Antes, un
informe con muestras chicas dice cosas que no son ciertas.

### 12. Agregadores de avisos

Hay sitios que reúnen avisos de muchas bolsas. Algunos aceptan avisos gratis,
uno por uno. Otros reciben la lista en un archivo, cada uno en su formato. Las
condiciones cambian, y algunos ya cobran. Que acepten gratis el archivo de una
bolsa como Talento **no se pudo comprobar**.

Recomendación: al final, uno por uno, con su código de canal, y solo con los
que cumplen todo esto:

- Mandan a postular en talento.coddvisor.com y no reciben los CV.
- No cobran a quien busca trabajo (RF-TAL-22).
- Quitan un aviso cuando sale del archivo.
- Entran antes a la lista de quién recibe datos (RNF-PRI-03) y al aviso de
  privacidad del negocio.

El negocio puede pedir que su aviso no salga de Talento. Pagar a un agregador
es publicidad pagada (brújula 15.8).

## Lo que no se hace

| No se hace | Por qué |
|---|---|
| Cobrar por destacar un aviso | El orden no se vende (`../../brujula/13-modelo-ingresos.md`) |
| Cobrarle algo a quien busca trabajo | RF-TAL-22, y es infracción muy grave |
| Copiar avisos de otros sitios para llenar la lista | Todo aviso es de un negocio que pasó los cuatro filtros. Uno copiado no los pasó |
| Páginas vacías para el buscador | Google las castiga y no le sirven a nadie |
| Recibir CV por chat y pasarlos al negocio | Sería colocar personas, y eso pide inscribirse como agencia («Lo legal», abajo) |
| Escribir a quien no lo pidió, comprar listas o recoger teléfonos de grupos | Ley 29733 y Ley 32323; además, nadie se queda con quien lo molestó |
| Esconder la respuesta de una herramienta detrás de un registro | Brújula 12.2 |
| Usar el miedo a la SUNAT, presentarse como parte del Estado o usar su logo | Brújula 12.8 y 15.8; RF-TAL-19 |
| Publicidad pagada al inicio | Brújula 15.8 |
| Nombrar o comparar a otras bolsas | Regla de la casa |

## Lo legal

No es asesoría. Son preguntas para el abogado, que se suman a las de
[talento.md](talento.md), «Que la vea un abogado».

**Ningún canal, por sí solo, convierte a Talento en agencia de empleo.** El
DS 020-2012-TR (art. 2.1) excluye a la persona jurídica que solo pone un
espacio «para la difusión de avisos de terceros». Lo que lo cambiaría es
seleccionar, recomendar o enviar candidatos. Pero quedar fuera del registro
no saca a Talento de la prohibición de difundir ofertas que discriminan (DS
019-2006-TR, num. 31.3; Ley 26772).

| Canal | Riesgo | Qué hace falta | Pregunta para el abogado |
|---|---|---|---|
| Google y agregadores | Un aviso que discrimina se multiplica. Un agregador con servidores afuera recibe datos del negocio, y el distrito es dato personal | El filtro de frases antes de salir; solo lo del catálogo; poder retirar; la lista de quién recibe datos | ¿Respondemos como intermediarios por un aviso que reenviamos? ¿Hay que comunicar el envío a cada agregador como flujo fuera del país? |
| Canal de WhatsApp y grupos | Recibir CV por chat sería colocación. Escribir uno por uno a dueños para captar avisos puede caer en el art. 58 del Código del Consumidor (Ley 32323) | Canal de difusión; no recibir CV; no escribir a nadie que no lo pidió; reportar | ¿Captar negocios por WhatsApp cae en el art. 58.1 e)? ¿Qué responde quien publica en un grupo ajeno? |
| Alertas por correo | Una alerta pedida no es correo no solicitado (Ley 28493). Meter publicidad de otra cosa sin otro permiso sí lo sería | Doble confirmación del correo; baja en un toque; una casilla aparte, sin marcar, para lo demás | ¿Una alerta con un enlace a otra cosa de Coddvisor ya es publicidad? |
| Cartel con QR | Bajo. Es publicidad del negocio y de Coddvisor | Aviso de privacidad en la página del QR; el filtro de frases | ¿Un cartel en la vitrina pide permiso municipal? |
| Informe de sueldos | Una cifra sin método puede inducir a error (DL 1044, art. 8), y se debe poder probar | La ficha de método; el respaldo guardado | ¿El informe es publicidad o información? ¿Qué respaldo basta? |
| CV sin cuenta y calculadoras | Decir «no guardamos sus datos» sin cumplirlo sería engaño | La prueba de que nada sale; «referencial», con la fecha de las tasas | ¿Contar visitas sin cookies pide consentimiento? |
| Municipalidades, CETPRO e institutos | Con pago ya no es convenio sino contratación. Hay alumnos menores en los CETPRO | Sin pago ni exclusividad; cada persona se inscribe ella misma | ¿Hace falta acuerdo de concejo? ¿Puede verse como trato preferente? |
| El nombre | El Estado tiene un portal de convocatorias con un nombre parecido, y el DL 1044 (art. 9) prohíbe confundir | «Coddvisor» siempre a la vista; la línea de servicio privado; nada parecido a las páginas del Estado | ¿Basta con la línea? ¿Conviene registrar la marca «Coddvisor Talento»? |

Varias normas de esta tabla se leyeron en copias y resúmenes, no en el texto
oficial: el abogado confirma la numeración.

## Cómo se mide

**El código de canal** (brújula 15.6) va en cada enlace, como `?de=cartel`.
Sale de la lista cerrada `empleo.origen_de_visita`, que hoy solo trae `cartel`,
`whatsapp`, `facebook`, `buscadores`, `directo` y `otro_sitio`. Los demás
(`articulo`, `canal_whatsapp`, `compartido`, `estado`, `tiktok`, `radio`,
`alianza`, `contador` y los que hagan falta) son filas nuevas de ese catálogo,
que entran por una migración. Nunca hay un código por aviso, por cartel, por
persona ni por envío.

**Las cifras que mandan:**

| Para | La cifra | Cómo se mide sin espiar |
|---|---|---|
| Cada ciudad | `umbral_oleada`: avisos con 3 postulantes en 72 horas | Ya decidido; se cuenta por ciudad, sumado |
| El lado del negocio | Negocios verificados que publican al mes, y los que publican un segundo aviso | Conteos por mes y ciudad |
| Cada canal | Hoy, visitas por canal (RF-TAL-24). Postulaciones y negocios nuevos por canal, si se aprueban los dos cambios de abajo | Ver abajo |

**Lo que hoy no se puede medir, y los cambios que pide.** RF-TAL-24 cuenta
visitas por tipo de página. No une una visita con una postulación ni con un
negocio, y no cuenta por ciudad. Para medir por canal hacen falta dos
cambios, cada uno a la vista, en su solicitud y con revisión de privacidad:

1. El negocio que nace en Talento guarda su código de canal, con la misma regla
   de RF-NEG-14.
2. Al postular se suma uno a un conteo por día, canal y ciudad. El canal no
   se guarda en la persona, en la cuenta, en el aviso ni en el negocio: la
   postulación es de una persona.

Ninguna cifra por ciudad se muestra con menos de 10 negocios: si no, se suma a
la provincia (brújula, regla 7).

Una cosa más que hoy no se puede contar. RF-TAL-23 junta «encontré a
alguien» con «ya no lo necesito» al cerrar un aviso. Así no se cuentan las
contrataciones, y eso frena también el indicador 3 de impacto.

## El orden recomendado

| Cuándo | Qué | Quién |
|---|---|---|
| **Ya, sin código** | El alta de talento.coddvisor.com en Search Console. Buscar desde el Perú si aparece el recuadro de empleos | Un administrador |
| **Ya, en el sitio** | La invitación al final de los 9 artículos laborales y de «Costo real de un integrante», apagada; la serie «Contratar bien»; el calendario | Una sesión en `Coddvisor/web` |
| **En la ronda de apertura** | El canal 1: la cabecera de cada aviso, los datos para Google, la dirección decidida, el índice de mapas y el `robots.txt`. Además, el código de canal en «compartir el aviso», lo de afuera solo del catálogo y el cierre igual en los cuatro casos | La ronda de apertura, como un punto de «La lista para abrir» |
| **Con cada tanda** | Las tandas en la calle, los contadores y las alianzas de esa ciudad | Quien atiende las tandas |
| **Al abrir del todo** | El enlace del pie y del menú de www; prender las invitaciones | Una sesión en `Coddvisor/web` |
| **Después de abrir, en este orden** | El cartel y el estado de WhatsApp. El CV sin cuenta y la guía contra estafas. El canal de WhatsApp y los grupos de la ciudad. «Cuánto me toca» y la guía de la carta de renuncia. Las páginas por oficio y distrito, cuando una ciudad pase el mínimo. El informe de sueldos. Los agregadores | Rondas propias, cada una con sus siete fases |

## Las trece preguntas, para las piezas principales

Las de la brújula (sección 20.1), en una línea por pieza. La 11 se responde
en la especificación del cartel y del CV, que son pantallas. Los costos son
[HIPÓTESIS] hasta medirlos.

| Pregunta | Cada aviso legible | El cartel y el estado | El CV sin cuenta | El informe de sueldos |
|---|---|---|---|---|
| 1. Ventaja | 4. Red, y 6. Llegar primero | 4. Red | 3. Confianza | 3. Confianza |
| 2. Saber cuánto gana | No todavía: el sistema no se desarrolla por ahora | Igual | No aplica: es para quien busca trabajo | Le dice al dueño cuánto se ofrece cerca |
| 3. Costo en Básico | Casi S/ 0 al mes por negocio mientras lo público se guarde en el borde. Topes: 350 000 llamadas al mes y 200 avisos al día a Google | S/ 0: en el teléfono | S/ 0: en el teléfono | Horas del equipo |
| 4. Se entiende solo | Es la página de siempre | En el ensayo, al menos 4 de 5 dueños arman su cartel solos | Se prueba con 5 personas sin CV | Una cifra por oficio, con su muestra |
| 6. Premia anotar | No: no toca lo que se anota | No | No | No |
| 7. Qué mide | Visitas por canal, sin persona, sin texto de campos | Visitas con el código `cartel` o `estado` | Visitas, nunca lo escrito ni los PDF | Visitas y descargas |
| 8. Qué ve otro negocio | Lo que ya es público | Lo que ya es público | Nada | Celdas con 10 negocios o más, sin nombres. Muestra montos: es uno de los choques |
| 9. Corta una venta | No | No | No | No |
| 10. Valor escrito a mano | Ninguno: moldes, topes, imágenes y equivalencias son datos | Textos y tamaño de papel del catálogo | Textos del catálogo | Los tres mínimos son datos |
| 12. Asusta o promete | No promete puesto ni respuesta | Dice «no le cuesta nada» y «no es del Estado» | No | No promete un sueldo: dice lo ofrecido |
| 13. Trae o retiene | Trae personas y negocios | Trae a la ciudad | Trae personas | Trae negocios y enlaces |

## Lo que decide la fundadora

- [ ] La ciudad de la oleada como zona de llegada, y medir cada canal por
      `umbral_oleada`.
- [ ] El canal 1 como un punto de «La lista para abrir», en la ronda de
      apertura.
- [ ] Empezar ya: Search Console y, en el sitio, las invitaciones apagadas,
      «Contratar bien» y el calendario.
- [ ] Lo del negocio y las calculadoras de ley en www; lo demás de quien
      busca trabajo en Talento. Las guías salen primero en www hasta abrir.
- [ ] El cartel con el estado de WhatsApp como primera pieza después de abrir.
- [ ] Pasar el canal de WhatsApp a uno por ciudad.
- [ ] Los cinco choques: sin anuncios pagados al inicio; la dirección
      `/aviso/`; las tandas como oleadas chicas; cifras propias para el canal
      Talento; montos en el informe de sueldos.
- [ ] Los dos cambios para medir por canal, cada uno en su solicitud.
- [ ] El orden de «Después de abrir».

## Lo que no se pudo comprobar

- Que el recuadro de empleos de Google aparezca hoy en el Perú, en español.
  La guía dice «toda Latinoamérica», sin idiomas.
- Cuántas veces se busca cada cosa en el Perú. Google Trends da interés
  relativo, y se tomó una sola muestra.
- Cómo se pide más cupo para avisar a Google.
- Si los agregadores aceptan gratis el archivo de una bolsa como Talento.
- Las reglas de WhatsApp para los canales de una empresa.
- La fecha del segundo tramo del sueldo mínimo.
- Un estudio controlado de que los informes con datos propios consiguen
  enlaces: hay casos, no estudios.
- La numeración exacta de varias normas, leídas en copias: la confirma el
  abogado.

## Fuentes

- Datos de avisos para Google, «postular directo» y `confidential`:
  https://developers.google.com/search/docs/appearance/structured-data/job-posting
- La vía para avisar a Google y su cupo:
  https://developers.google.com/search/apis/indexing-api/v3/quickstart y
  https://developers.google.com/search/apis/indexing-api/v3/quota-pricing
- Páginas en serie y contenido a escala:
  https://developers.google.com/search/docs/essentials/spam-policies y
  https://developers.google.com/search/blog/2024/03/core-update-spam-policies
- Páginas vacías y el rastreo:
  https://developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget
- Subdominio y nombre del sitio:
  https://developers.google.com/search/docs/fundamentals/seo-starter-guide y
  https://developers.google.com/search/docs/appearance/site-names
- El mapa del sitio:
  https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- La vista previa de WhatsApp:
  https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/
- Sueldo mínimo, DS 015-2026-TR: https://elperuano.pe/noticia/305675
- Canal de WhatsApp del Ministerio de Trabajo:
  https://elperuano.pe/noticia/298371-atencion-mtpe-potencia-sus-canales-en-whatsapp-y-linkedin-para-conectar-a-peruanos-con-el-mercado-laboral
- Alertas de ofertas falsas:
  https://elperuano.pe/noticia/271304-atencion-autoridad-nacional-de-proteccion-de-datos-advierte-sobre-falsas-ofertas-de-empleo
- Jóvenes y redes para buscar trabajo:
  https://panamericana.pe/locales/427431-85-jovenes-peruanos-busca-redes-sociales-principal-dificultad
- Agencias de empleo, DS 020-2012-TR:
  https://busquedas.elperuano.pe/normaslegales/decreto-supremo-que-aprueba-normas-reglamentarias-para-el-fu-decreto-supremo-n-020-2012-tr-883943-12/
- Infracciones, DS 019-2006-TR:
  https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=47
- Mensajes sin consentimiento, Ley 32323:
  https://busquedas.elperuano.pe/api/visor_html/2397811-2
- Correo no solicitado, Ley 28493:
  https://www.osiptel.gob.pe/media/0hyfzp1a/ley-28493-correo-electronico-comercial-no-solicitado-spam-osiptel.pdf
- Publicidad y confusión, DL 1044: https://www.wipo.int/wipolex/es/text/202203
- Municipalidades, Ley 27972:
  https://diariooficial.elperuano.pe/Normas/obtenerDocumento?idNorma=28
- CETPRO y prácticas: https://busquedas.elperuano.pe/dispositivo/NL/1748808-3
