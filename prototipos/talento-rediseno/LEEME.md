# Talento: maqueta del rediseño

**Esta maqueta ya no manda.** Desde el 29-dic-2026, por decisión de FA, el diseño de
toda pantalla de Talento sale de la navegable, `prototipos/talento/`
(`arquitectura/talento/CLAUDE.md`, «La maqueta que manda»). No parta de esta ni le sume
pantallas. Queda como archivo porque `prototipos/talento/vitrina.css` copia parte de sus
estilos y varias pruebas de `sistema/herramientas/` la abren.

Una maqueta para tocar, antes de construir, cómo se vería y funcionaría cada
pestaña de Talento, de los dos lados: quien busca trabajo y quien contrata.

Todo va con la estética del sitio (www.coddvisor.com), decidido por la
fundadora el 7-dic-2026: Space Grotesk y Space Mono, cabecera cobalto, la
franja de siete tonos y un solo botón ámbar por pantalla, con su filete. La
primera versión comparaba esta estética con la del sistema de gestión (Geist,
menú lateral); esa comparación quedó en la versión 1 de la página publicada.

La cabecera lleva la firma de Talento que eligió la fundadora el 7-dic-2026,
entre tres propuestas: el logotipo entero, una línea fina y «Talento» con la
letra del sitio, en el color del texto. Antes, «talento» iba dibujado en ámbar
al lado del logo; competía con el gato y con el botón principal, y en celular
el navegador aplastaba el logo para que entrara. En celular van el gato y el
nombre entero en texto, «Coddvisor Talento» (RF-TAL-19): desde el 11-dic-2026,
antes decía solo «Talento». Encima de la cabecera va la línea de servicio
privado, que se va al bajar.

En la portada, las palabras resaltadas del título, la luz de fondo y la sombra
de la tarjeta que flota van en celeste, aprobado por la fundadora el 7-dic-2026.
Antes iban en ámbar, que es solo del gato, del botón principal y del punto de
la i. El título ya no destella: el resalte es un color liso.

**Fue el diseño a seguir del 7 al 29-dic-2026.** La fundadora la aprobó el
7-dic-2026: une la estética del sitio con lo que se conservó de producción. (Cambio
del 29-dic-2026: antes decía que toda pantalla se miraba primero aquí.)

**Las medidas son las del sistema de diseño** desde el 11-dic-2026 (EX-08,
EX-17, EX-18 y EX-26, la ronda R12): todo lo que se toca mide 48 px, los títulos
van en 48, 30, 24 y 20, las tarjetas no llevan sombra, el enlace dentro de una
frase va subrayado, el botón discreto lleva su ícono y no se subraya (desde el
23-dic-2026), y siempre hay una pestaña marcada. Lo que se mueve responde a un
toque: la portada no se anima sola. Lo revisa
`sistema/herramientas/maqueta-y-requerimientos.test.mjs`, que abre cada
pantalla y la compara con lo que pide cada requerimiento.

**No es el sistema ni se publica.** Vive aparte de `prototipos/talento/`, la
maqueta anterior, para no tocarla. Los negocios,
las personas y las cifras son inventados. Lo que se cambia se guarda solo en el
navegador; «Empezar de cero» lo borra.

## Cómo abrirla

Desde la raíz del repositorio:

```bash
python3 -m http.server 8080
```

Y en el navegador: <http://localhost:8080/prototipos/talento-rediseno/>

Arriba está la barra de la maqueta:

- **Ver como**: una visita, Carlos (busca trabajo), Rosa (contrata) o el equipo
  de Coddvisor. Con el equipo aparece **Quién**: Lucía (administradora), Diego
  (revisor) o Marta (solo cifras), para probar qué ve cada rol.
- **Computadora o Celular**: el celular se ve en un marco de 390 por 844.
- **Pantallas**: salta a cualquier pestaña.
- **Notas**: qué mejora en esa pantalla, qué es nuevo y qué falta decidir.

## Qué hay en cada lado

| Quien busca trabajo | Quien contrata |
|---|---|
| Avisos, en tarjetas, que se buscan por oficio y distrito | Inicio, con lo que hay por resolver |
| Un aviso con sus opciones de pago al lado y lo demás debajo | Mis avisos, en tabla, con su menú por fila y «Ver más avisos» |
| Postular desde un panel, sin salir del aviso | Postulantes: por etapa, en lista o en columnas, con la ficha al abrir a alguien y «Responder» en su tarjeta |
| Mis postulaciones y cada una con su chat | Publicar en una pantalla, con el local y el aviso a la vista |
| Mi camino, Guardados, Mi perfil, Mi cuenta y Registre su negocio | Mi gente, Mi negocio, Sus locales, Planes y pagos, Equipo |
| La página pública de un negocio y Entrar | El cartel para la puerta, con su código |
| | Registre su negocio, la misma pantalla, y Corregir mi RUC |

## Las cuatro pantallas de primer nivel

Inicio (la lista de trabajos), la ficha del trabajo, Registre su negocio y
Postulantes siguen el lienzo «Talento: antes y después», como lo pide la
ronda R36
(`arquitectura/talento/rondas/r36-cinco-pantallas-de-primer-nivel/`). Si el
lienzo y la especificación de R36 no dicen lo mismo, manda la especificación.

Eran cinco. **Mi cuenta** salió de la ronda y conserva el diseño que ya está en
producción: una columna angosta, una tarjeta por tema y sin portada (FA,
2026-12-23, ronda R39). Quien busca trabajo ve ahí sus ajustes y «Escríbanos»,
la tarjeta que R39 lleva a la web. Quien tiene un negocio ve las tarjetas de la
web, en su orden y con sus textos, sin «Escríbanos» hasta que R39 lo sume. Un
control es distinto: «Salir de su cuenta» es aquí un botón discreto, como pide
EX-18, y en la web todavía es un enlace azul subrayado. Cuál queda lo elige FA.

- **El armado:** la firma, la portada, el contenido y el pie comparten sus
  bordes, que son los de todas las pantallas: 1176 px de contenido (EX-33; antes
  del 28-dic-2026, 960). La portada termina en la franja, separada del
  cobalto por una línea de 2 px. «Volver», «Reportar este aviso» y los enlaces
  del pie son botones discretos: su ícono y su palabra, sin relleno ni subrayado
  (`C.discreto`). También «Salir de su cuenta», en Mi cuenta.
- **Lo que esta maqueta ya tenía sigue:** la búsqueda, las señales y «Guardar»
  de cada tarjeta, los bloques del aviso, el saludo de quien busca trabajo, y
  las pestañas, las columnas y la ficha de Postulantes. También su menú,
  que no es el del lienzo. El resumen del aviso y su turno se leen al abrirlo.
- **Una sola pantalla para registrar un negocio** (`#abrir-negocio`, la
  dirección de producción): el dibujo es el del lienzo, con sus dos grupos y la
  vista previa, y lo que revisa y dice es lo de R29 (abajo, «El RUC dice la
  verdad»). El distrito se elige de la lista. Al registrarlo se vuelve a Mi
  cuenta, como en producción.
- **Lo que decidió FA (22-dic-2026) y no está en el lienzo:** el título del
  Inicio es «Encuentre gente para su negocio.», porque nada filtra ni avisa por
  cercanía; el registro pide «Nombre de su negocio», no «Razón social»;
  Postulantes dice a qué opción de pago postuló cada persona si el aviso tiene más
  de una; y el botón de la portada lleva a «Para negocios» a quien no entró.
- **Nadie sale con su nombre antes de abrir su postulación** (RF-TAL-10): ni en
  la lista, ni en las columnas, ni en Novedades. Después de abrirla, su tarjeta
  lo dice.
- **Páginas chicas a propósito:** la lista pública trae 6 trabajos
  (`D.paginaDeTrabajos`) y Postulantes, 6 postulaciones
  (`D.paginaDePostulaciones`), para que «Ver más» se vea con estos ejemplos.
- **Los casos «con negocio»** se abren desde Pantallas: «Mi cuenta, con un
  negocio», o con «Ver como», Rosa, en su menú.
- **El menú de quien contrata** tiene cuatro enlaces y «Publicar» con su
  palabra. Los planes están en la cuenta, como «Planes y pagos». La
  pantalla se llama «Postulantes» en el menú, en la barra del teléfono y en su
  título (EX-22). (Cambio del 28-dic-2026, R41: antes, «Quienes postulan».)
- **En un teléfono angosto la cabecera muestra menos botones, nunca más
  chicos.** Quien contrata abre su cuenta desde la barra de abajo en menos de
  400 px. En menos de 360 px, todos, y quien contrata tampoco ve «Buscar».
- **Postulantes por etapa** (RF-TAL-49, ronda R41): Nuevos, Me interesan,
  Entrevista, Para la próxima, Esta vez no y, si hay alguna, Cerradas. En la
  computadora se elige entre lista y columnas; en el teléfono va la lista.
  Responder a varias juntas y Contratar salieron de la pantalla: R41 los deja
  fuera. (Cambio del 28-dic-2026.)

Una diferencia queda a la vista: los títulos de la portada miden 48 px, el paso
de la escala, no los 40 del lienzo.

## Mi perfil, a toques

La ronda R45 (`arquitectura/talento/rondas/r45-mi-perfil-como-la-maqueta/`,
RF-TAL-53), aprobada por FA el 23-dic-2026:

- **Casi todo se elige:** qué trabajo busca (hasta 5), sus estudios, sus años de
  experiencia, hasta 3 trabajos anteriores, cuándo y dónde puede trabajar y lo que
  sabe hacer. Los estudios, los tiempos y los horarios son los del CV a toques.
- **Al lado, «Así le ven los negocios»** cambia mientras se toca, y avisa si no se
  guardó. Es la misma ficha que sale al postular y la que abre el negocio. Lo que
  no se llenó no se menciona.
- **«Lo que sabe hacer»** son los requisitos de los avisos (RF-TAL-30), según los
  trabajos que busca. El negocio lo lee tal cual: Talento no lo compara con lo que
  pide su aviso.
- **«Ya completó 5 de 7»** lo ve solo la persona.
- **Salieron** los documentos, el CV, el sueldo anterior y «¿No ve su trabajo?
  Escríbalo»: quedaron fuera de esa ronda.

## Buscar avisos por oficio y distrito, y ver todos los suyos

Para aprobar antes de programarlo (la ronda R31, RF-TAL-40, en
`arquitectura/talento/rondas/r31-buscar-y-ver-todo/`):

- **La lista pública** se busca con dos campos con su nombre, **Oficio** (los
  nueve oficios de Talento y «Otro oficio») y **Distrito** (la lista oficial, con
  su provincia: se escribe unas letras y se elige). Los dos son optativos y se
  combinan. El título dice «Trabajos publicados» y, con un distrito, «Trabajos
  en Comas, Lima»; debajo, con qué filtro está («Cocina en Comas, Lima»), sin
  decir cuántos avisos hay. Sin avisos con ese filtro, lo dice y ofrece
  «Quitar los filtros». El filtro vive en la dirección de la página
  (`#avisos-oficio=cocina&distrito=comas`): se comparte y «Atrás» vuelve a la
  lista como estaba. Un oficio o un distrito que no existe se quita y se dice.
- **Mis avisos** trae una página y «Ver más avisos» hasta el último, del más
  nuevo al más viejo. La maqueta trae 3 por página (`D.paginaDeAvisos`) para que
  se vea con los 5 avisos de la panadería; en producción es el tamaño de página
  de las demás listas.
- **Lo que la maqueta dibujaba y R31 deja fuera salió de la pantalla**, para no
  aprobar lo que no se hará: el texto libre «Puesto u oficio, por ejemplo:
  caja», «Toda Lima», «Cerca de mi casa» y los demás atajos, el tipo de trabajo,
  «Más filtros», «Ordenar por» y el total de avisos de la lista. Cada una
  vuelve en su propia ronda, si la fundadora la pide. Los filtros de Mis avisos
  (Abiertos, Por vencer, Cerrados, Todos) ya volvieron, con su número (R43,
  RF-TAL-51, 23-dic-2026). Las vistas de cada aviso esperan la suya.

## El RUC dice la verdad

Lo que construyó la ronda R29 (RF-TAL-02, RF-TAL-04 y RF-TAL-06, en
`arquitectura/talento/rondas/r29-el-ruc-dice-la-verdad/`), con los textos de
producción. Se llega por **Pantallas**:

| Qué se ve | Cómo se llega |
|---|---|
| «Corregir mi RUC»: un campo, con el error junto a él | «Corregir mi RUC». Deja el negocio de Rosa recién registrado, sin avisos enviados y con un RUC equivocado |
| «Corregir mi RUC» en Mi negocio (R46; antes, también en Mi cuenta) | Después de lo anterior, en «Volver a Mi negocio». Se va al publicar el primer aviso |
| Publicar con un RUC que no está en la lista de la SUNAT, con el enlace para corregirlo | «Publicar con un RUC que no figura» |
| «Registre su negocio», con el RUC revisado al enviarlo | «Registrar mi negocio» |
| El tope de negocios por cuenta | «Registrar con el tope de negocios», al enviarlo completo y con un RUC bien escrito |
| «Razón social en la SUNAT», debajo del nombre, en el aviso y en la página del negocio | «Un aviso» (`#aviso-a1`) y «La página de un negocio». Con RUC de persona natural no sale: `#negocio-tornillo` |
| «Quién es el negocio» en el primer aviso de una empresa | «La cola»: uno que todavía no llega y no se puede aprobar, uno que llegó y uno que no se pudo leer |

Los RUC son inventados: `20000000117` es el de Rosa, `20000000125` ya es de
otro negocio, `20000000192` no está en la lista y `20000000198` está mal
escrito. El negocio recién registrado cambia solo el lado de Rosa, y sus sellos
y sus novedades siguen siendo los de siempre. «Empezar de cero» le devuelve sus
avisos. «Un aviso pausado por el RUC», en Pantallas, también: los necesita para
mostrar uno pausado.

## Mi negocio

La ronda R46 (RF-TAL-54, en `arquitectura/talento/rondas/r46-mi-negocio/`). El
negocio cuenta en qué trabaja, desde qué año, con cuántas personas y, si
quiere, una frase; al lado ve lo mismo que leerá quien postula. Salieron las
fotos, los sellos, «Un día de trabajo» y la tarjeta de Coddvisor ERP: Talento no
los tiene todavía. Se llega por **Pantallas**:

| Qué se ve | Cómo se llega |
|---|---|
| La ficha de una empresa, con la vista previa que cambia al escribir | «Mi negocio» |
| La de un negocio con RUC de una persona: sin su nombre ni una frase | «Mi negocio, con RUC de una persona» |
| Un nombre y una frase que esperan al equipo, con «Cancelar el cambio» | «Mi negocio, con un cambio en espera», o guardando un nombre distinto |
| Un cambio que no se aprobó, con su motivo | «Mi negocio, con un cambio que no se aprobó» |
| La ficha sin poder cambiarla | «Mi negocio, como lo ve el encargado» |
| «Quién es el negocio» en un aviso | «Un aviso». Sin nada llenado no sale |
| El cambio que lee el equipo, con lo de antes y lo nuevo | «La cola» |

## El panel del equipo de Coddvisor

Decidido por la fundadora el 10-dic-2026, para probar la experiencia antes de
construirlo (la ronda R13, en `arquitectura/talento/rondas/`). Desde el 23-dic-2026
(R50, `arquitectura/talento/rondas/r50-revisar-sin-el-codigo/`) se entra solo con
Google para ver las cifras, los negocios y la cola; «Equipo de Coddvisor» pide además
el código de la app. Es hasta antes de abrir Talento al público. En la barra de la
maqueta, **Hace 13 horas** muestra lo que se lee cuando la entrada ya no alcanza, y
**Otra cuenta**, a quien entró con un Google que no está en el equipo.
Según el rol:

| Pantalla | Qué tiene | Quién la ve |
|---|---|---|
| Cifras | Visitas por día, lo más visto, de dónde llegan y desde qué equipo; negocios verificados, avisos abiertos y pausados, postulaciones y quién responde a tiempo. Todo sumado, nunca una persona | Los tres roles |
| Negocios | Cada negocio con su Ficha RUC: si llegó, si espera revisión o si no la envió. Desde el 11-dic-2026 la Ficha es opcional y no hay plazo (RNF-SEG-07); con `obligatoria: true` en `datos.js` vuelven el plazo, lo que vence primero arriba y lo vencido con sus avisos pausados | Revisor y administrador |
| La cola | Primeros avisos (el de una empresa, con su RUC y su razón social), reportes (primero lo que se reportó, aunque el negocio cierre y lo cambie: R34), cancelaciones y la Ficha RUC que no se pudo revisar sola. No aceptar o no publicar pide un motivo de una lista cerrada | Revisor y administrador |
| Equipo de Coddvisor | Las personas del equipo, las invitaciones sin aceptar, el historial de cambios y lo que leyó y decidió cada una. Desde el 28-dic-2026 (R44) también se cambia desde aquí | Administrador |

### Equipo de Coddvisor y la invitación

Para aprobar antes de programarlo (la ronda R44, RF-TAL-52, en
`arquitectura/talento/rondas/r44-el-equipo-se-invita/`). Antes se llamaba «Quién lo
ve» y solo se miraba. Tocar un nombre abre su panel, y todo se hace ahí. Los correos
son inventados y no se envía ninguno.

| Qué se ve | Cómo se llega |
|---|---|
| Las tres listas, con «Ver más» | «Equipo de Coddvisor» |
| Invitar: los datos, el correo como se escribió con el código de la app, y el enlace, una vez | «Invitar a alguien». Cualquier código de 6 números sirve, y el mismo no sirve dos veces |
| Que ya tiene una invitación, que ya es del equipo o que se le quitó el acceso | Al invitar a `camila.soto.ejemplo`, `diego.salas.ejemplo` o `tomas.arce.ejemplo`, de `gmail.com` |
| Corregir un nombre, cambiar el rol, quitar y devolver el acceso, confirmar la app | Al tocar a Diego, a Tomás o a Inés |
| Por qué no se cambia uno mismo, ni un lugar fijo | Al tocar a Lucía o a Patricia |
| Nace apagada, recién empieza, dos cambian lo mismo a la vez, el tope del día, el correo apagado, la app recién preparada y sin internet | «Pantallas», en «El equipo de Coddvisor» |
| El correo, entrar, preparar la app y aceptar; otra cuenta, vencida, cancelada, ya usada y un enlace anterior | «Pantallas», en «La invitación al equipo» |

Las listas traen menos filas que en producción (10, 10 y 20), para que «Ver más» se
vea con estos ejemplos. Confirmar la app de otra persona es de «Estrenar el segundo
paso»: aquí se ve dónde entra, y la maqueta de esa función puede cambiarlo.

## El CV a toques

La ronda R17 (RF-TAL-29, en
`arquitectura/talento/rondas/r17-cv-a-toques/`). Desde el 28-dic-2026 sus
pantallas están construidas en `aplicaciones/talento/src/cv/`, y la maqueta se
puso al día con ellas; que la fundadora apruebe las capturas sigue pendiente
(T1). Se abre desde la tarjeta
«Arme su CV sin cuenta. No le cuesta nada.» del inicio, o en `#cv`. Una
pregunta por pantalla, con «Atrás» y «Pregunta n de m»:

| Camino | Pantallas |
|---|---|
| Todos | La puerta, «¿Ha trabajado antes?», nombre, distrito (escrito: la lista oficial pediría algo al servidor), celular (opcional, avisa que quien reciba el CV lo verá), trabajo que busca y horarios |
| «Sí» | Por cada trabajo, hasta 3: oficio (los 9 de Talento y «Otro»), lugar, tiempo y tarjetas de tareas (hasta 6, y 2 propias de 120 letras); después, estudios |
| «Todavía no» | «Mi primer trabajo»: las cuatro preguntas de sí o no, y cada «sí» abre sus tarjetas; después, «¿Quiere agregar algo más?». No pregunta estudios |
| Al final | «Revise su CV», en el orden del PDF (cada parte se corrige y se vuelve, un trabajo se quita y se puede deshacer, lo que se saltó se agrega ahí mismo y «Repasar las preguntas» deja cambiar la primera respuesta) y «Su CV está listo»: bajar el PDF y, al tocarlo, qué hacer si no baja; «Guardar en este teléfono» y, guardado, «Borrar» a la vista; y la invitación a postular |

Lo que se puede saltar tiene su botón: «Saltar» o, si ya respondió, «Dejar en
blanco». «Borrar», al final, quita la copia del teléfono y deja lo que está a la
vista; en la puerta, empieza de cero y se puede deshacer.

Lo escrito vive en la página. Solo si la persona toca «Guardar en este
teléfono» queda también en este navegador (otra clave, que «Empezar de cero»
no toca) y desde entonces se actualiza solo. En la maqueta el PDF no se baja:
el aviso dice cómo se llamaría el archivo. Las tarjetas, las opciones y los
topes están al principio de `cv.js` (`D.cv`): en producción son datos de
`paquetes/paises/pe/cv.json`, y una prueba exige que digan lo mismo. Lo revisa el último bloque de
`sistema/herramientas/maqueta-y-requerimientos.test.mjs`.

## Entrar

Con Google o con el correo y un código de 6 números, como en producción (la
ronda R47): el correo, el código y, la primera vez, el nombre. Aquí cualquier
código de 6 números entra y no se envía ningún correo. Los errores, la espera
para pedir otro y la entrada dentro de Facebook se prueban en
`prototipos/talento-entrar-con-correo/`. Antes esta maqueta proponía entrar con
el celular; se cambió el 28-dic-2026.

## La privacidad, los términos y olvidar

Para aprobar antes de programar las pantallas (la ronda R21, T86 a T88, en
`arquitectura/talento/rondas/r21-la-apertura/`). El pie de cada pantalla enlaza
los términos y la privacidad de Talento, y la entrada enlaza la privacidad
antes del botón de Google; ya no dice «Al entrar acepta los Términos…». Las
páginas `/terminos/` y `/privacidad/` no se dibujan aquí: su texto lo entrega el
abogado. Las versiones y las líneas de «Qué cambió» son de ejemplo (`D.legales`).

De fábrica los términos están aceptados. Los casos se abren desde
**Pantallas**:

| Qué se ve | Cómo se llega |
|---|---|
| La casilla propia, sin marcar y aparte del consentimiento, al postular | «Postular sin haber aceptado los términos» |
| Lo mismo ante un cambio de fondo, con la línea que dice qué cambió | «Postular con un cambio en los términos» |
| La casilla del negocio al publicar | «Publicar sin haber aceptado los términos». También sale en «Publicar otra vez» |
| La segunda pregunta de olvidar, solo para la única persona de su negocio | «Mi cuenta, con un negocio», «Olvidar mis datos» y confirmar: la pregunta sale debajo |
| Mi cuenta de un negocio sin locales | «Mi cuenta, de un negocio sin locales», o «Sí, borrar la dirección» en la pregunta |

En la maqueta no se borra nada: solo Mi cuenta muestra el estado sin locales, y
las demás pantallas siguen mostrando los locales hasta que se suma uno.

## Lo que viene de producción

Lo que la fundadora pidió conservar de `prototipos/talento/` está aquí con la
estética del sitio: la luz y la tarjeta de la portada (solo en
computadora), sus documentos y su CV, «Su local» con la zona del mapa (ahora
una vez por local), la tarjeta de Coddvisor ERP y los planes con su
calculadora. La zona del mapa y el precio de una publicación suelta se
copiaron de allí.

«Sus locales» sigue RF-TAL-32 (R20), y falta que la fundadora apruebe cómo se
ve. Cambia dos cosas de la maqueta anterior: un local nuevo ya no espera
revisión para salir en un aviso, y corregir la dirección vale al instante,
con el local sin revisar, en vez de quedar pendiente. Mover el punto del mapa
más de un kilómetro, o poner uno donde no había, cuenta como cambiar la
dirección: el mapa está fuera de R20, pero sin eso se revisaba un local y
quedaba otro. La lista de distritos es una muestra chica.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `index.html` | La página. Carga los colores de `marca/` |
| `estilo.css` | La estética del sitio, las piezas y los cortes de pantalla |
| `datos.js` | Los datos inventados de la maqueta |
| `iconos.js` | Los íconos, de trazo, en 24 por 24 |
| `nucleo.js` | El estado, las rutas, el armazón, las capas y la barra de la maqueta |
| `persona.js` | Las pantallas de quien visita y de quien busca trabajo |
| `cv.js` | El CV a toques: sus datos (`D.cv`), el camino de preguntas, la revisión, el PDF simulado y el guardado en el teléfono |
| `negocio.js` | Las pantallas de quien contrata y el cartel |
| `equipo.js` | El panel del equipo de Coddvisor, y la invitación al equipo |
| `../talento/gato-error.js` | El gato de «Una página que no existe» (`#no-existe`). Es de producción: la maqueta lo carga de allí para que haya un solo gato |

Las letras vienen de `marca/fuentes/`. Lo único que se carga de afuera es la
librería `qrcode-generator`, de cdnjs, que dibuja el código del cartel. Sin
internet, el cartel muestra un recuadro en su lugar.
