# El rediseño de Talento: lo que falta y cómo se sigue

Esta página es para quien retome el trabajo en otra sesión. Se borra cuando el rediseño esté
publicado entero.

**Desde el 23-dic-2026 la red de pantallas ya no existe**, ni la prueba de los requerimientos de
este prototipo: ya no se publica. Los pasos de abajo que la nombran no se pueden correr.

**Desde el 29-dic-2026 esta página es historia.** Manda la maqueta de esta carpeta, no la del
rediseño (decisión de FA; `arquitectura/talento/CLAUDE.md`, «La maqueta que manda»): ya no se
copia de allá hacia acá. Lo que sigue cuenta cómo se hizo hasta entonces.

## Dónde estamos (8-dic-2026; lo de R12, 11-dic-2026)

La fundadora aprobó el 7-dic-2026 llevar la maqueta del rediseño (`prototipos/talento-rediseno/`)
a producción (`prototipos/talento/`). Producción conserva sus datos, sus reglas (`almacen.js`),
sus catálogos y sus rutas, así que los enlaces ya compartidos siguen sirviendo. Esa misma tarde
pidió que cada pantalla quede **idéntica** a la maqueta, salvo los datos: dijo que la maqueta es
mejor porque no es invasiva.

Las etapas 1 y 2 se unieron a una rama de integración (`claude/talento-rediseno-produccion`) y se
publicaron juntas el 8-dic-2026 (#286): talento.coddvisor.com muestra lo de quien busca trabajo.
Unir a `main` publicaba el sitio, y así el público no vio un Talento a medias. (Desde la ronda R9
esta maqueta ya no se publica: unir a `main` no publica nada.)

**La etapa 3 va distinto (decisión de la fundadora del 8-dic-2026).** Cada parte va directo a
`main` y se publica al unirla. El negocio ya veía el marco nuevo con sus pantallas viejas: cada
parte achica esa mezcla en vez de crearla. Así no hace falta poner al día una integración, y cada
publicación es chica y fácil de revertir. La rama de integración quedó retirada (#300 se cerró).

| Etapa | Qué trae | Estado |
|---|---|---|
| 0 | La red de pantallas (`pantallas-de-talento.test.mjs`) | En `main` (#257) |
| 1 | El marco: la cabecera, la barra de abajo y el pie | Publicada (#260) |
| 2a | La portada y la lista de avisos, idénticas | Publicada (#262, #263, #265 y #266) |
| 2b | La página del aviso y postular, como panel encima del aviso | Publicada (#268 y #271) |
| 2c, primera parte | Mis postulaciones | Publicada (#278) |
| 2c, segunda parte | Una postulación: el camino, la conversación, la cita, la reserva, la opinión, dónde es y lo que envió | Publicada (#280, con #278) |
| 2c, tercera parte | Dentro de una postulación: «Usted quedó», el primer día, la oferta y el trabajo con su valoración | Publicada (#282) |
| 2c, cuarta parte | Mi camino, Guardados, Novedades, Mi cuenta y Entrar | Publicada (#283, que llegó con #286) |
| 2c, la última | Mi perfil | Publicada (#285, que llegó con #286) |
| **Publicar** | **Una sola solicitud a `main`, desde `claude/talento-publicar`: la integración, #283, #285 y `main`** | **Unida el 8-dic-2026 (#286)** |
| 3a | Del negocio: el inicio, Mis avisos y la barra | En revisión: su solicitud a `main` |
| 3b | Los postulantes de un aviso: la lista y la ficha lado a lado, y las columnas como segunda vista | Después de la 3a |
| 3c | Una persona, del lado del negocio: la ficha, la cita, la conversación, el primer día, la oferta, el trabajo y su valoración | Después de la 3b |
| 3d | Publicar un aviso: una pantalla con la vista previa al lado | Después de la 3c |
| 3e | Mi negocio, Planes y pagos, y Equipo, con un solo local. Mi negocio lleva también las pruebas que suben de nivel (la Ficha RUC, la firma con DNI electrónico y las señales sin RUC), si se aprueba `talento-verificacion-gratuita.md`: la maqueta aún no las tiene | Después de la 3d |
| R8, solicitud 1 | Cerrar un aviso: el motivo, corregir sin gastar, publicar otra vez, lo que lee la persona y la salida de Me interesa | En revisión: su solicitud a `main` |
| 4 | Lo nuevo de producto: varias sedes con revisión, la página pública del negocio, el cartel con QR, Mi gente como pantalla, notas y etiquetas, responder a varias personas a la vez | Cada uno con su propia decisión |

## Cómo se hace idéntica una pantalla

Así se hicieron la 2a, la 2b y la 2c. La etapa 3 sigue la misma receta, salvo la rama.

1. **La rama.** Nace de `origin/main` y su solicitud va contra `main`. La une la fundadora, porque
   publica el sitio: una sesión no puede unir. Una parte a la vez: todas tocan `app.js` y
   `vitrina.css`, y dos abiertas a la vez chocan. No apile solicitudes. Si una va encima de otra,
   al unir la de abajo cambie la base de la de arriba antes de unirla: si no, se une a la rama de la
   de abajo. Pasó con #283 y #285.
2. **Mirar antes.** Desde `sistema/`, corra la red de pantallas
   (`node --test herramientas/pantallas-de-talento.test.mjs`) y las capturas lado a lado
   (`node herramientas/comparar-talento.mjs capturas <carpeta fuera del repo> postulaciones,postulacion`).
   Producción queda a la izquierda y la maqueta a la derecha. Cada pantalla está en `PARES`, al
   principio de la herramienta. La captura es de la página entera: un panel o una barra fija sale
   donde estaba la ventana, así que un panel se mira mejor en el navegador, a 1280 y a 360. Si la
   maqueta abre la pantalla con un toque y no con una ruta, `tocarEnMaqueta` dice dónde tocar.
3. **Los estilos se copian, no se escriben.** Lo rehecho vive dentro de `<div class="vitrina">`.
   `vitrina.css` lleva, entre dos marcas, la copia de las reglas de la maqueta con `.vitrina`
   delante. La escribe `sistema/herramientas/vitrina-de-talento.mjs`. Sume a su lista `CLASES` las
   piezas de la maqueta que trae la etapa y vuelva a correrla desde `sistema/`. La prueba
   `vitrina-de-talento.test.mjs` falla si alguien edita la copia a mano. Si algo se ve mal, se
   arregla en la maqueta y se vuelve a copiar. Lo que solo producción necesita va después de la
   marca HASTA.
4. **El marcado es el de la maqueta, y los datos son de producción.** En `app.js`, cada pantalla
   escribe las mismas piezas y clases que la maqueta y las llena con lo que da `almacen.js`. Los
   pasos y las reglas de postular son los de producción. Los textos nuevos van en `datos.js`.
5. **Lo viejo se borra.** Las reglas de `estilo.css`, `fluido.css` y `ritmo.css` que ya no usa
   ninguna pantalla se quitan. Las reglas generales que todavía sirven fuera de la vitrina llevan
   `:where(:not(.vitrina *))`. `node herramientas/comparar-talento.mjs fugas <pantallas>` lista
   las reglas de producción que todavía tocan algo dentro de la vitrina. Cada una sale de ahí o
   queda como isla a propósito, anotada en la solicitud. Islas de hoy: `*` (el tamaño de las
   cajas), `:focus-visible`, `[hidden]`, los temas (`[data-tema]`), las sugerencias del lugar
   (`.predice*`), `.nota`, `.boton*` y el alfiler de la dirección exacta (`.mapa-pin`), porque el
   de la maqueta es ámbar. En el aviso y postular quedan solo las tres primeras. Para
   hallar las clases que una etapa dejó sin uso, compare las clases de las hojas con las que
   escribe `app.js` antes y después del cambio: la 2b quitó así unas cincuenta reglas
   (`.pp-foto`, `.pp-escalera`, `.espejo-foco`, `.ficha-empresa` y otras).
6. **Medir.** `node herramientas/comparar-talento.mjs estilos aviso` compara los estilos
   calculados de las mismas piezas. Lo único que puede diferir son los datos: el largo de un
   texto y la altura que da.
7. **El ámbar.** En `sistema/herramientas/ambar-de-talento.test.mjs`, borre de `FALTA_QUITAR` las
   líneas de la etapa a medida que su pantalla deja de usar ámbar. Al terminar la etapa, quite
   también la etapa de `ETAPAS`. La 2c ya no tiene líneas: el medidor, las habilidades
   confirmadas y el ícono del CV y los documentos que quedan con ámbar los usa solo el negocio, y
   pasaron a la etapa 3.
8. **Las palabras.** `palabras-de-talento.test.mjs` revisa que no aparezcan en pantalla las
   palabras que no van (empleo, vacante, salario, la empresa y las demás de la skill `textos`).
9. **La red.** Si una pantalla pierde a propósito un enlace o un formulario, vuelva a anotar la red
   con `ANOTAR=1 node --test herramientas/pantallas-de-talento.test.mjs`. Diga en la solicitud qué
   se fue y por qué.
10. **Lo publicado.** Todo archivo nuevo que pida `index.html` se suma a `PROPIOS` en
    `empaquetar.py`. Si falta, una prueba de `desplegar/pruebas/talento.test.mjs` falla.
11. **Antes de abrir la solicitud**, corra `npm run verificar` en `sistema/`. Si falla, no está
    terminado. En la solicitud van las capturas lado a lado de la computadora y del celular, y la
    lista de las diferencias que quedan a propósito.

## Lo que se decidió en la 2a y sigue valiendo

- La tarjeta de la lista es la de la maqueta. Lo que la maqueta no muestra pasa al aviso elegido al
  lado y a la página del aviso: el equivalente del medio tiempo, «más que su sueldo anterior»,
  «Pagó a tiempo» y compartir.
- «Ordenar por» lleva las cuatro formas de producción. «Más recientes» ordena por fecha dentro de
  la regla: primero los negocios con RUC, y ningún pago cambia el orden.
- El lugar se escribe con sugerencias («En todo el país»), no con la lista fija de la maqueta.
- La banda del negocio en su portada no existe en la maqueta y se queda.
- La franja «¿Tiene un negocio?» se quitó.
- El ámbar solo va en el gato, el botón principal y el punto de la i.

## Lo que se decidió en la 2b y sigue valiendo

- **Postular es un panel encima del aviso**, como en la maqueta, y conserva su ruta
  `#/postular/<id>`. Cerrarlo (la x, el velo, Escape o «Cancelar») vuelve a `#/aviso/<id>` sin
  mover la página y devuelve el foco al botón «Quiero postular». Un diálogo abierto encima del
  panel se cierra primero. El menú enciende «Avisos» mientras el panel está abierto.
- **Ya no hay «postular con un toque».** Siempre se abre el panel: la persona ve cómo la verá el
  negocio antes de enviar.
- **Las reglas son las de producción.** Las opciones del aviso, las preguntas con «Sí», «No» o
  «Prefiero contarlo en la entrevista», el CV, los documentos y el mensaje siguen ahí, con las
  piezas de la maqueta. Un aviso que ya no recibe postulaciones no abre el panel. Si falta algo al
  enviar, el error se trae a la vista.
- **La caja que frena va bajo el título.** Lo que impide postular (el cupo lleno, una pausa, un
  requisito por revisar) va en un `aviso-s` debajo de la cabecera, en la página y en el panel.
- **Lo que producción sabe y la maqueta no, se queda en el aviso**: la etiqueta del contrato, las
  filas de la planilla en «Cómo trata a su gente», «Puede postular de N formas», «Dónde queda»,
  «Conozca a…» (con las piezas de la página del negocio de la maqueta, porque producción no tiene
  esa página), «Un día de trabajo», lo que dicen quienes postularon, el cuidado y los avisos
  parecidos.
- **«Su próximo paso aquí» muestra la escalera solo si está comprobada** con la planilla.
- **En el celular, el pie del aviso va encima de la barra de abajo**, que producción tiene y la
  maqueta no.
- La vitrina no corta una palabra a la mitad salvo que no quepa sola en su línea.

## Lo que se decidió en Mis postulaciones y sigue valiendo

- **La cabecera habla del cupo de producción.** Una postulación ocupa cupo mientras espera
  respuesta; cuando el negocio responde, el lugar se libera. Por eso dice «6 de sus 12
  postulaciones esperan respuesta» y no «Tiene 6 abiertas»: la píldora «Abiertas» cuenta
  también las que ya tienen respuesta y siguen vivas.
- **Las pestañas son las de la maqueta.** «Quedó» no ocupa cupo ni está cerrada: sale en
  «Todas». Sin elegir, la pantalla se abre en «Abiertas» si hay alguna y, si no, en «Todas».
- **Los hitos son los de producción** (Enviada, El negocio la vio, Le responde, Entrevista,
  Primer día), con las piezas de la maqueta. Lo que sigue lo dice con quién lo hace: «el
  negocio le responde».
- **Lo que pide una respuesta va arriba, en una caja**: valorar un trabajo, un documento que
  vence, un negocio que quiere guardarle en «Mi gente» y un llamado por responder. Lo demás de
  «Mi gente» sigue en Mi camino.
- **«Para usted» dice por qué sale cada aviso**, debajo de su tarjeta, y muestra hasta cuatro.
- Se quitaron las cuatro cifras (las cuentan las píldoras) y el resumen de Mi perfil (está en el
  menú). Las alertas de avisos nuevos pasaron a Guardados, como en la maqueta.
- En el celular, el estado y los hitos de cada fila van bajo el puesto. Se arregló en la
  maqueta y se volvió a copiar.

## Lo que se decidió en una postulación y sigue valiendo

- **La cita va arriba de la columna principal**, no en la columna lateral fija como en la
  maqueta. Elegir la hora es un formulario alto (la hora, el ajuste, el SMS) y la columna fija lo
  cortaría. Sus situaciones (por elegir, aceptada, cancelada, no la recibieron, llegó, no llegó)
  siguen con las reglas de producción.
- **Abierta, los hitos de producción.** La promesa «Toda postulación recibe respuesta» sale solo
  mientras espera respuesta: después ya se cumplió. **Cerrada, «Lo que pasó» y «Lo que puede
  hacer»**, con el motivo y su paso, y los avisos parecidos debajo.
- **La conversación siempre recuerda que nadie puede cobrarle**, con «repórtelo». Si un mensaje
  pidió plata o salir de aquí, la caja pasa a roja con «Reportar». Las respuestas rápidas
  dependen de la etapa (`una.plantillas` en `datos.js`), llenan el campo y no envían solas.
  Quien ya trabaja ahí escribe libre.
- **Lo que producción sabe y la maqueta no, se queda con piezas de la maqueta**: lo que envió
  (en la columna lateral), dónde es (la zona hasta la entrevista; desde ahí la dirección exacta,
  avisar a alguien de confianza y «Ya llegué»), la lista de reserva y la opinión del negocio, con
  las respuestas en píldoras.
- **«El aviso» muestra el pago de la opción que eligió y el horario del negocio.** Sin horario en
  la ficha, el tipo de puesto y la jornada.
- Pedir el código por SMS ya no borra la hora ni el ajuste que la persona eligió. El error venía
  de antes.

## Lo que se decidió en la tercera parte y sigue valiendo

- **La maqueta no tiene estas pantallas**: celebra con el estado «¡Quedó!» y nada más. Se armaron
  con sus piezas (`tarjeta bloque`, `datos`, `estado`, `aviso-s`, `fila-botones`, píldoras), como
  la reserva y la opinión.
- **Sin estrella ni franja oscura.** «Usted quedó en {negocio}» es una tarjeta más, con lo que
  quedaron en filas (cuándo, dónde, por quién preguntar, qué llevar, horario, sueldo y primer
  pago) y «Así quedamos» o «Algo no es como hablamos». Antes eran dos tarjetas que repetían lo
  mismo. Se ve hasta la hora de entrar; si el primer día no salió como se esperaba, no se celebra.
- **Cada momento del primer día en su tarjeta**: la víspera y la mañana («Confirmo que voy»), la
  hora de entrar («Ya llegué») y cómo fue. Desde la mañana va antes que «Usted quedó».
- **La oferta de un puesto va arriba.** Mientras espera respuesta, no van «Esta postulación se
  cerró», la lista de reserva ni los avisos parecidos, que decían lo contrario.
- **Su trabajo y su valoración**: las preguntas en píldoras, como la opinión; lo que respondió
  cada parte en filas, con la pregunta a lo ancho (`.datos.preguntas`, después de HASTA).
  Terminado el trabajo, ya no sale «Dónde es».
- **El negocio sigue con sus piezas de antes** (`primerDiaNegocio`, `bloqueTrabajo` y
  `bloqueOfertaNegocio`) hasta la etapa 3. Sus funciones ya no tienen el lado de la persona.
- Si al no recibirla no hay otros avisos del mismo oficio, la frase ya no promete mostrarlos.

## Lo que se decidió en la cuarta parte y sigue valiendo

- **Lo que solo tiene la maqueta no se trae**: avisar por WhatsApp, «Quién ve su perfil», entrar
  con el celular, «Pedir mis datos» y «Crear una búsqueda» con su menú. Producción no los tiene,
  y se entra solo con Google (RF-TAL-01).
- **Mi camino**: la escalera, lo que le acerca, lo que ya probó y, al costado, valorar, su
  perfil y los negocios que le guardan. Lo que confirmaron va en una fila por negocio, con sus
  habilidades en la lista de checks (`tareas`): un negocio confirma varias a la vez y «olvidar»
  las borra todas. Con una sola caja en la escalera, «Hoy» sigue gris (`<i hidden>`).
- **Guardados**: los avisos, las búsquedas que le avisan y sus últimas búsquedas. En vez de
  «Crear una búsqueda», «Avisarme de todos mis oficios», que es lo que producción sabe hacer.
- **Novedades sigue siendo una página** (`#/novedades`), porque la comparten la persona y el
  negocio y se llega por enlace. Usa las piezas del panel de la maqueta: «Por hacer» con flecha
  y lo demás con cuándo pasó y «sin leer». Se marca leído al verla.
- **«Cómo le avisamos» se mudó a Mi cuenta**, como en la maqueta. El correo se pedía en dos
  lugares (Mi cuenta y Novedades); ahora en uno, y guardarlo ahí lo pone también en el perfil.
- **Mi cuenta** suma lo que producción tiene: apariencia (en píldoras), país y aviso legal. No
  dice «Los cambios se guardan solos», porque cada parte tiene su botón. La persona cierra con
  «Sus datos» (eliminar, escribiendo ELIMINAR); el negocio, con «Su negocio».
- **Entrar** es la tarjeta de la maqueta con solo el botón de Google. Las píldoras cambian de
  lado y conservan adónde volver. No lleva «Al entrar acepta los Términos»: los términos todavía
  se escriben.
- **El diálogo para elegir la cuenta de Google** sigue con sus piezas de antes, como los demás
  diálogos de producción.

## Lo que se decidió en Mi perfil y sigue valiendo

- **El orden es el de la maqueta** y los datos, los de producción: sus datos; qué trabajo busca
  (fichas con el tope de producción, el buscador para el resto, estudios y experiencia en dos
  listas y el trabajo propio); dónde trabajó antes; cuándo y dónde puede trabajar; lo que sabe
  hacer; lo que confirmaron; documentos; CV; sueldo anterior.
- **«Lo que ya tiene» de la maqueta es «Lo que sabe hacer» de producción**: las habilidades de sus
  trabajos, en casillas. Lo que un negocio confirmó lleva su nombre debajo, como promete la
  maqueta. «Lo que ya confirmaron de usted» es el mismo bloque de Mi camino, más pedir a un
  compañero en un `details.como`.
- **Cuándo puede, el horario que busca y los lugares** van juntos en «Cuándo y dónde puede
  trabajar», en fichas. Ya no se pliegan en «Para destacar»: la maqueta no pliega nada.
- **Un documento se sube con lo que es y cuándo vence**, como en la maqueta, uno a la vez. «Vence
  el» sale solo para lo que vence. Ya no se adivina el tipo por el nombre del archivo ni se cambia
  después: si se eligió mal, se quita y se sube otra vez.
- **El sueldo anterior sigue siendo para comparar**, con su permiso: el negocio no lo ve
  (Ley 29733). La maqueta lo muestra a los negocios; producción no.
- **Al costado, «Así le ven los negocios»** (el resumen de la maqueta) y la barra de «Perfil
  completo» con el botón de guardar. La vista previa del CV y la ficha entera como la ve el negocio
  ya no están en el perfil: la ficha la ve el negocio al revisar, y «Su CV en PDF, sin costo» se
  ve y se descarga desde la sección del CV.
- **El error al guardar va junto al botón**, que en la computadora queda a la derecha y no al pie
  del formulario.

## Lo que se decidió para la etapa 3

- **Cinco partes, una solicitud cada una, directo a `main`** (arriba, en la tabla).
- **Lo que solo tiene la maqueta no se trae**, como en la 2c: Mi gente como pantalla propia, las
  notas y las etiquetas, responder a varias personas a la vez, varias sedes, la página pública del
  negocio y el cartel con QR. Van a la etapa 4, cada uno con su decisión.
- **Las etapas de una postulación son las de producción**, con «Para la próxima», que la maqueta
  no tiene. Las piezas son las de la maqueta.
- **En la 3a**, sin el cartel, el inicio tiene dos o tres acciones y se reparten la fila; a la
  derecha va «Lo que lograron sus avisos» en vez de «De dónde llega su gente», que cuenta el
  cartel. Su gente sigue en el inicio, debajo de «Por resolver», hasta que la etapa 4 traiga Mi
  gente como pantalla. Los sellos y lo que opinan quienes postulan pasaron a Mi negocio.
  «Postulantes», en la barra, es un atajo (`#/empresa/postulantes`): abre el tablero del aviso
  con más gente esperando. La red de pantallas lo anota en `ATAJOS`.

## Lo que se decidió en R8, cerrar un aviso, y sigue valiendo

El plan está en `arquitectura/talento/rondas/r8-cerrar-un-aviso/`. En el prototipo:

- **Lo que se lee sale de la hora, no se mueve.** `A.lecturaDe(p)` dice si una postulación sin
  respuesta se lee «El aviso se cerró» o «Terminó su plazo». Nada corre para cambiarla y a nadie le
  llega un mensaje cuando un aviso vence. Las pantallas de la persona la leen con `leida(p)`, una
  copia para mostrar; las del negocio, con `A.lecturaDe(p)`. Renovar fija lo que se leía.
- **Cerrar pregunta por qué**, en un diálogo de la maqueta (`dialogoV`): va dentro del `<dialog>` de
  siempre, que da la capa de arriba, el foco y Escape, y se ve con el velo y la tarjeta `.dialogo`.
  No tiene «Deshacer»: un mensaje que salió no se recoge.
- **Corregir no gasta** si se publica antes de `corregirHasta`, que es 10 días o el vencimiento,
  lo que llegue antes. Cada opción conserva su id, y así la persona ve lado a lado lo que aceptó y
  lo que dice ahora.
- **Responder después de Me interesa** cancela la entrevista que todavía no ocurre, como si la
  cancelara el negocio.
- **Quitar de la lista** solo lo que terminó (cerrado o vencido), y no le quita volver a postular.
  La maqueta se alineó a esto.
- **«Reparto de pedidos a domicilio» (a25) pasó al minimarket**, que tiene cuenta de prueba, para
  que la red pueda publicarlo otra vez desde la pantalla.
- **La clave del almacén no cambió.** Un navegador que ya abrió el prototipo ve los ejemplos de R8
  después de «Empezar de cero».

## Lo que se decidió en R12 (solicitud 1) y sigue valiendo

El plan está en `arquitectura/talento/rondas/r12-la-web-con-el-diseno-aprobado/`. La maqueta y el
prototipo contradecían a los requerimientos en seis puntos, y los dos se corrigieron el 11-dic-2026:

- **La tarjeta no dice qué negocio está detrás** (RF-TAL-07), y buscar su nombre no trae sus avisos.
  El nombre sale al abrir el aviso. El ejemplo de la portada tampoco lo dice.
- **Ninguna ficha se abre sola** (RF-TAL-10): abrir usa una lectura del día y la pantalla lo dice
  antes. Mirar la lista tampoco anota que la vieron. En el celular ya no hay tarjeta grande que se desliza: hay una lista.
- **Las postulaciones más recientes van primero, sin orden que elegir ni puntaje** (RF-TAL-21). La persona ve
  cuántos requisitos completó; el negocio, no.
- **«Deshacer» va solo donde a nadie le llegó nada** (RF-TAL-09 y 12): guardar un aviso o quitar
  algo propio. Responder, invitar, contratar, confirmar o retirar no se deshace.
- **Quien retira desaparece para el negocio**: del tablero, de la cuenta y de su ficha (RF-TAL-09).
- **En el celular la firma dice «Coddvisor Talento»**, y encima va la línea de servicio privado
  (RF-TAL-19). Cambió también la guía de marca, regla 4.
- **Las medidas de la maqueta son las del sistema de diseño** (EX-08, 17, 18 y 26).
  `vitrina.css` se copió otra vez.

Lo revisa `sistema/herramientas/maqueta-y-requerimientos.test.mjs`. Una etapa que copia una pantalla
de la maqueta la corre también.

## Para empezar en otra sesión

Abra una sesión nueva en este repositorio y pegue esto:

> Lea `prototipos/talento/rediseno-que-falta.md` en `main`. Siga con la parte de la etapa 3 que
> la tabla marca como siguiente, con la receta de esa página. Su solicitud va contra `main` y la
> une la fundadora, porque publica el sitio.
