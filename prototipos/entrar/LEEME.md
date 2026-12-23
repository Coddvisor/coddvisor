# La entrada de la oficina: maqueta

Una maqueta para decidir cómo se ve y cómo se comporta la entrada de
app.coddvisor.com antes de construirla: entrar con Google o con el correo y la
clave, el código de 6 números al correo, pedir el acceso, abrir la invitación y
recuperar la clave.
Es el paso P0 del plan del login (11-dic-2026). La función «Entrar a la oficina»
(`arquitectura/funciones/`) la construye con el stack del monorepo nuevo.

**Es una guía, no un molde.** La fundadora la aprobó el 11-dic-2026 como punto de
partida: al construir, cada pantalla, cada texto y cada movimiento se mejora,
no se copia. Lo que aquí quedó débil (la autocrítica, más abajo) es lo primero
que se resuelve.

Esta es la **segunda versión**. La primera (banda cobalto arriba, franja de siete
tonos, esquinas rectas, la letra del equipo) se parecía demasiado a las maquetas
anteriores, y la fundadora pidió cambiarlo todo el 11-dic-2026: la letra, la
forma, y cómo se muestra el gato, hacia algo «sofisticado, futurista pero
amigable». Después pidió dos ajustes: volver al gato del isotipo, con más
profundidad y degradados, y cambiar «Mejor entrar con Google» por el botón
grande de Google con su logo.

**No es el sistema ni se publica.** No hay servidor: el panel «Maqueta», abajo a
la derecha, decide qué responde. Los correos y las cifras son inventados. El
código que vale es `246810`.

## Cómo abrirla

Desde la raíz del repositorio (la maqueta lee los colores de
`paquetes/tokens/generado/` y los logos de `marca/`):

```bash
python3 -m http.server 8080
```

Y en el navegador, `http://localhost:8080/prototipos/entrar/`. Cada paso tiene
su dirección: `#entrar`, `#correo`, `#codigo`, `#pedir`, `#invitacion`,
`#recuperar`, `#clave-nueva` y `#listo`.

El panel «Maqueta» cambia la variante de «Entrar», el modo (noche o día), lo que
responde el servidor (la dueña con código, entra directo, clave que no
corresponde, demasiados intentos, Google no responde, clave filtrada, código que
no corresponde), simula «reducir movimiento» y simula estar sin internet.

## Lo que se decidió

**La idea, en una frase.** Una noche con la luz de la marca, y el gato que se
asoma sobre la tarjeta para recibirla.

**La tarea y su única acción principal.** Entrar a su negocio. En cada paso hay
un solo botón ámbar (EX-10): «Entrar con Google», «Entrar», «Confirmar»,
«Enviar el código», «Pedir mi acceso», «Crear mi acceso».

**Al sistema se entra solo por invitación** (decisión de la fundadora del
11-dic-2026, escrita en RF-NEG-01). Nadie se registra solo:

1. **Pide su acceso.** En «Entrar», debajo de todo: «¿Todavía no tiene cuenta?
   Pida su acceso». Ese paso explica los tres pasos y lleva a la sección de
   contacto de www.coddvisor.com, que ya tiene su formulario, o al correo
   `equipo@coddvisor.com`.
2. **El equipo le da acceso.** Le llega a su correo una invitación con vigencia
   (`control.alta_permitida`, que la base ya tiene).
3. **Crea su acceso y entra.** El enlace de la invitación abre «Su acceso está
   listo», con su correo: lo crea con el Google de ese correo o eligiendo una
   clave (el enlace ya probó que el correo es suyo, así que no hace falta otro
   código). Al crearlo nace su negocio y ella queda como dueño principal.

Quien entra con un Google sin invitación no crea nada: ve «Ese correo todavía no
tiene acceso a Coddvisor. Pídalo y le enviamos una invitación». Una invitación
vencida o usada lo dice en su título y ofrece pedir otra. Talento no cambia: ahí
entrar con Google sigue creando la cuenta.

**El patrón.** Una tarjeta de una columna, centrada, igual en el teléfono y en
la computadora; arriba, la marca y el cambio de modo; debajo, la frase de la
marca y el pie.

**Lo que eligió la fundadora para esta versión (11-dic-2026):**

- **La letra: Outfit.** Geométrica y redondeada, amable y moderna. Tiene
  licencia libre (SIL OFL 1.1) y vive con su licencia en `fuentes/`: es una
  propuesta, todavía no es la letra de la marca ni la del sistema (Geist, D10).
- **El ambiente: noche con luz de marca.** La entrada abre de noche; el día está
  a un toque en la cabecera y se recuerda en el equipo.

**Cómo se ve:**

- **El cielo:** el fondo de la noche con tres luces grandes, hechas con
  degradados de la paleta (cobalto, celeste y ámbar; de día, sus tonos claros), y
  una trama de puntos que se apaga hacia los bordes. Sin desenfoques: un
  teléfono barato los pinta sin esfuerzo.
- **La tarjeta:** de vidrio, con la tarjeta de la marca al 86 % y un borde de luz
  que va del celeste al ámbar. Esquinas de 28 px, ninguna sombra.
- **Los botones y los campos:** redondos y altos (56 px). El ámbar lleva una luz
  arriba y su filete tostado hacia adentro; el secundario es de vidrio. Los
  campos se hunden en la tarjeta con el color del fondo.
- **El gato:** asoma sobre la tarjeta, con un halo celeste detrás (de día, ámbar
  claro).

**El gato.** Es la cabeza del gato solo del logo
(`marca/logo/coddvisor-isotipo.svg`), la misma figura y en el mismo lugar, con
los ojos de los íconos de las apps (`marca/logo/app/`): un disco azul oscuro con
su punto blanco. Lleva profundidad: un degradado ámbar que se oscurece hacia
abajo y un brillo arriba a la izquierda. El punto blanco de cada ojo se corre
hacia lo que el gato mira, y vuelve a su lugar del ícono cuando no hay nada que
mirar; los párpados parpadean y se cierran. Una versión anterior de esta maqueta
probó un gato nuevo, de cara redonda y con boca; la fundadora prefirió el del
logo.

Desde el 17-dic-2026 lleva la cabeza nueva del logo, de orejas de punta redonda
(C29 de la brújula), y los ojos de los íconos: antes tenía las orejas en punta y
pupilas ámbar. Lo demás no cambió: lo que mira, cuándo parpadea y sus ánimos.
Los ojos quedaron un poco más chicos y más juntos, como en el logo. Ni el trazo,
ni su lugar, ni los ojos se escriben aparte: dos pruebas los comparan con el
archivo del logo y con el del ícono de la app, aquí y en `EscenaDeEntrada`,
para que la maqueta, producción, el logo y los íconos tengan un solo gato.

- `gato.js` lo dibuja y lo mueve;
- `gato-quieto.svg` es el mismo dibujo, quieto: lo que se ve mientras `gato.js`
  llega, o si no llega.

**La otra propuesta de ícono** (`propuesta-icono/`). Queda como registro, con la
cabeza anterior, y no se cambia. Son dos archivos:

- `gato.svg`: el gato de la entrada como era hasta el 17-dic-2026;
- `icono-app.svg`: la otra propuesta de ícono de la app y de la pestaña, el gato
  sobre la noche de la marca con su luz celeste.

**El ícono de la app ya se eligió, y no es este.** El 15-dic-2026 la fundadora
eligió el gato con una boleta (C26 de la brújula). Sus archivos están en
`marca/logo/app/`. `icono-app.svg` queda como registro. La pestaña de la maqueta
usa la del sistema, `marca/logo/favicon.svg`, que ya lleva la cabeza nueva.

El gato de la entrada no es un ícono: es una escena, y no reemplaza a
`marca/logo/`. Si seguía como estaba era la pregunta (3) de C26. Se respondió el
17-dic-2026, al cambiar el logo (C29): conserva su escena y toma la cabeza
nueva y los ojos de los íconos.

**El botón de Google, con su logo.** Grande (56 px), blanco, con borde fino y la
«G» de Google a color, de noche y de día. Así lo piden las reglas de marca de
Google para entrar con su cuenta, que no dejan ponerlo en ámbar. Está en
«Entrar», en la invitación y, debajo de una línea «o», en el paso del correo,
donde antes decía «Mejor entrar con Google». Usar su logo pide cambiar una regla
de `CLAUDE.md`, y se cambia a la vista en esta solicitud (abajo).

**Dos variantes de «Entrar», para comparar.**

- **A (de fábrica):** el botón de Google primero y «Entrar con su correo» como
  segundo; el correo y la clave van en un paso propio. Cumple «Google primero»
  (RF-NEG-01). En este paso no hay ámbar: la acción principal es el botón de
  Google.
- **B (clásica):** el botón de Google, una línea «o», y el correo con la clave en
  la misma vista; «Entrar» es el ámbar.

**Lo que hace una entrada sólida, y ya trae la maqueta:**

- etiquetas siempre a la vista; `autocomplete` `username`, `current-password`,
  `new-password` y `one-time-code`, para que el gestor de claves y el teléfono
  completen solos;
- «Mostrar» la clave, con `aria-pressed`, y su nombre no cambia;
- aviso de mayúsculas activadas en los campos de clave;
- el error de un campo va junto al campo, con ícono, y el foco va al primero;
  el error del servidor va arriba, con el foco en él;
- el botón ocupado muestra el reloj de arena y no se presiona dos veces;
- el código es un solo campo (no seis cajitas): se pega de una vez, el teléfono
  lo ofrece y, completo, se envía solo; «Enviar otro código» espera 45
  segundos, a la vista;
- la clave nueva pide 15 letras o más, contando los espacios, con una frase de
  ejemplo; dice cuántas faltan (en singular si falta una) antes de una barra que
  crece por transformación, y al alcanzar lo dice con ícono;
- si Google no responde, pasa al correo sin perder lo escrito (RF-NEG-01);
- una clave filtrada se rechaza y se dice por qué, sin asustar (RNF-SEG-03);
- el cambio de paso funde la columna y la corre 8 px en la dirección del paso
  (transición de vista, 200 ms; con «reducir movimiento», solo se funde); la
  caja de la columna no viaja ni cambia de tamaño, y el resto de la página, el
  gato y el cielo incluidos, sigue vivo; el foco va al título del paso nuevo
  apenas está en la página, y en el código, al campo;
- ningún paso salta al abrirse: ningún `id` de la página se llama como un paso;
- un ancla que no es un paso (como «Ayuda») no saca a la persona del paso;
- la pestaña dice el nombre de cada paso;
- sin internet hay un solo aviso, arriba, y al intentar entrar el foco va a él;
- en el teléfono, cuando el paso pide escribir, el gato se achica para que el
  teclado no tape el botón.

**Qué se mueve y para qué:**

| Movimiento | Para qué |
|---|---|
| El punto blanco de cada ojo del gato sigue el campo con el foco y, al escribir el correo, el texto | Dice «lo estoy mirando»: la entrada se siente atendida |
| En la computadora, sin campo con foco, mira el puntero | Que se sienta vivo mientras ella decide |
| Parpadea cada 4 a 7 segundos, a veces dos veces | Vida, sin pedir atención |
| Cierra los ojos con la clave oculta y espía con un ojo si la muestra | Un gesto conocido que dice «su clave es privada» |
| Inclina la cabeza ante un error y se endereza al volver a escribir | Acompaña el error sin asustar; el texto dice qué hacer |
| Ojos contentos al entrar | Cierra el momento con calidez, sin demorar el paso |
| El gato aparece (480 ms) al abrir la página | La bienvenida; el formulario ya se usa |
| El gato flota unos píxeles, en un vaivén de 3 s | Está despierto, esperándola; es de fondo |
| La luz del cielo se corre muy despacio (ciclos de 28 a 38 s) | La noche se siente viva, sin que nada llame la atención |
| La respuesta al presionar, el foco, el aviso que entra y el cambio de paso | Los tiempos de siempre, de 90 a 200 ms, con la curva `ease-ui` |

**Lo que nunca hace la escena:** demorar el formulario (carga con `defer` y, si
no llega, queda el dibujo quieto); moverse fuera de la vista o con la pestaña
oculta; pedir cuadros sin parar (solo uno por movimiento del puntero); moverse
con «reducir movimiento» (queda quieta, el cielo también, y cambia de ánimo de
una vez); animar algo que no sea transformación u opacidad; desenfocar.

**Las reglas que cambian, en la misma solicitud:**

- **EX-17** (`arquitectura/bases/04-experiencia.md`) suma la excepción de «la
  escena de la bienvenida»: lo que responde a la persona no pasa de 500 ms, y lo
  único que se repite es de fondo y lento.
- **EX-18** (el mismo archivo) dice que las pantallas de entrada abren de noche,
  con el día a un toque. El resto del sistema sigue claro de fábrica.
- **Los logos de otras empresas** (`CLAUDE.md`, «Idioma y trato»; la brújula,
  10.8): se suma una excepción, el botón para entrar con la cuenta de un
  proveedor (hoy, Google), que lleva su logo oficial como piden sus reglas de
  marca. Ningún otro lugar usa su logo.
- `design-taste-frontend` recoge las tres.

**Lo que esta versión no cambia todavía, y la fundadora decide:** la letra del
sistema sigue siendo Geist (D10). Si Outfit le gusta también para las pantallas
de trabajo, eso es otro cambio, a la vista, en `design-taste-frontend`, en
`paquetes/tokens` y en la guía de marca.

## Las preguntas de la brújula (sección 20)

- **¿A qué ventaja suma?** A la estética como confianza (10.1): es lo primero
  que ve la dueña. También baja la fuga de quien no logra entrar (15.2).
- **¿Ayuda a saber cuánto gana?** Lo dice la frase de la marca, y es la puerta a
  la cifra: un paso menos para llegar. No muestra cifras: todavía no sabe de qué
  negocio.
- **¿Cuánto cuesta en el plan Básico?** Google, nada por uso. El código al
  correo, un correo por entrada de la dueña con clave: cuesta según el servicio
  de correo que se contrate [HIPÓTESIS: se mide en la función «Correo y clave»].
- **¿Se entiende sin nadie que explique?** Se prueba con cinco personas sin RUC
  al construirla (ola 1).
- **¿Qué le enseña?** Que su clave es privada (el gato cierra los ojos) y que
  una frase larga sirve de clave.
- **¿Premia anotar más?** No: no cuenta nada.
- **¿Qué mide?** Nada en la maqueta. En la función: conteos sin persona de
  «entró con Google», «entró con correo» y «Google no respondió»; nunca lo que
  escribe.
- **¿Qué ve otro negocio?** Nada.
- **¿Puede cortar una venta?** No.
- **¿Qué valor está escrito a mano?** Ningún color de Coddvisor: todo sale de
  `paquetes/tokens`, por papel o por la paleta. Los únicos colores fijos son los
  del botón de Google, que fijan sus reglas de marca, juntos y marcados en
  `estilo.css`. Las cifras de la ilustración
  (tamaño del gato, cuánto asoma, sus halos, los ciclos lentos) van juntas en
  `estilo.css` y pasan a tokens de la escena en la función. Los números que
  cambian (largo de la clave, minutos) son datos.
- **¿Se ve bonito, cercano y rápido?** Las capturas se arman en `capturas/`. La
  letra pesa 32 KiB y la maqueta entera, unos 21 KiB comprimida, sin contar la
  letra. No usa desenfoques ni sombras.
- **¿Asusta?** No: ni la SUNAT ni amenazas. La clave filtrada se explica como
  cuidado.
- **¿Trae o retiene negocios?** Retiene: entrar sin trabas es la primera fuga
  que se cierra.

## Lo que pasa a la función

- **El acceso por invitación** cambia el plan: la función «Entrar a la oficina»
  no crea negocios con el primer Google, y «Correo y clave» no tiene registro
  abierto. Falta una función propia para que **el equipo de Coddvisor dé el
  acceso** (crear la invitación y su alta permitida, y enviar el correo), desde
  el panel del equipo. Sin ella, nadie nuevo puede entrar.
- **El destino de «Pedir mi acceso»** (hoy, la sección de contacto del sitio y
  `equipo@coddvisor.com`) es un dato, no un texto fijo.

- **Los textos.** Las claves `oficina.` de `textos.js` van a
  `paquetes/textos/catalogo/es-PE/oficina.json`; las de `identidad.`, a
  `identidad.json`, porque esos errores los responde el módulo. La que ya existe
  (`identidad.errores.sin_red`) se usa tal cual. Los números que cambian (el
  largo de la clave, los minutos del código y del bloqueo) llegan como datos de
  identidad, nunca escritos en la frase.
- **Plurales.** `paquetes/textos` todavía no tiene la forma de uno y la de
  varios. La maqueta usa `_one` y `_other` con `Intl.PluralRules`; la función
  las suma al catálogo y a sus pruebas, por la skill `textos`.
- **La letra.** Si se aprueba Outfit, entra a `marca/fuentes/` con su copia en
  `sistema/diseno/fuentes/` (una prueba exige que sean iguales) y a
  `paquetes/tokens` como la letra de la entrada.
- **Lo que ya existe en el catálogo y se usa, sin piezas nuevas de más:**
  - «Entrar con Google» pasa a ser `BotonDeGoogle`, que Biome ya nombra en su
    regla de botones: el botón con el logo oficial y los colores de las reglas de
    Google como sus tokens, con `cargando`. Talento
    (`aplicaciones/talento/src/rutas/entrar.tsx`) lo usa también, para que haya
    un solo botón de Google. Las reglas de Google piden además su letra (Roboto)
    para el texto del botón: se revisa al construirlo.
  - El campo de la clave (con «Mostrar» y el aviso de mayúsculas) y el del
    código son variantes de `CampoDeTexto`, no componentes aparte. Talento ya
    dibuja el código con `CampoDeTexto` (`equipo.tsx`, `integrantes.tsx`): al
    crear la variante, esas dos pantallas pasan a ella para que haya un solo
    diseño.
  - El aviso de «sin internet» es `AvisoFijo` con su variante; los enlaces son
    `Enlace`.
- **Lo nuevo, por la skill `sistema-de-diseno`:** las variantes de
  `CampoDeTexto` para la clave y el código; la forma redonda de los botones y
  los campos de la entrada (hoy existe la escala de radios «redondo», para el
  tema del negocio); la tarjeta de vidrio; el medidor del largo; el cielo; y
  `EscenaDeEntrada` (el gato). Los tiempos de la escena son tokens propios, y la
  prueba de tiempos de `paquetes/tokens` nombra la excepción de EX-17.
- **En la app del teléfono** la escena se rehace: React Native no tiene
  transiciones de vista, `@starting-style` ni puntero. Se decide al llegar la
  app; la entrada de la oficina no la espera.

## Pruebas y capturas

Desde la raíz del repositorio, con Chrome instalado:

```bash
node --test prototipos/entrar/pruebas/
```

```bash
node prototipos/entrar/pruebas/capturar.mjs
```

Las pruebas (32) comprueban que cada paso cabe en 375 px (también con un correo
largo), tiene un solo botón ámbar, controles de 48 px y el nombre del paso en la
pestaña; que ningún paso salta al abrirse; que el cambio de paso no pasa de
200 ms ni cambia el ancho o el alto, y que con «reducir movimiento» solo se
funde; que un ancla no saca del paso; que el botón de Google lleva su logo, es
grande y nunca va en ámbar; que nadie se registra solo (la entrada ofrece pedir
el acceso, Google sin invitación no entra, la invitación vencida ofrece pedir
otra, y con la vigente se crea el acceso y se entra); los plurales; el recorrido de la dueña
hasta adentro; los errores junto al campo con el foco; Google que no responde;
la clave corta y la filtrada; que la cabeza del gato es la del logo y sus ojos, los de
los íconos, también en su dibujo quieto; los ojos del gato con la clave; que parpadea solo
mientras se ve; que con «reducir movimiento» queda quieto; que sin `gato.js` la
entrada sale entera; y que axe no encuentra fallas de WCAG 2.2 AA en ningún
paso, de noche ni de día (axe viene con `pnpm install`; sin él, esas dos pruebas
se saltan y lo dicen). Las capturas quedan en `capturas/`, que no se sube al repositorio: pesan
unos 4 MB y el guion las vuelve a armar igual.

## Autocrítica

- **El gato ámbar y el botón ámbar se ven juntos.** En el teléfono quedan cerca;
  el halo celeste los separa, pero el ámbar deja de ser solo del botón.
- **En «Entrar» no hay ámbar.** La acción principal es el botón blanco de Google,
  que sobre la noche se ve primero; pero EX-10 pensaba en el ámbar como la única
  acción llena.
- **La tarjeta de vidrio depende del fondo.** Con la luz del cielo detrás, el
  contraste se midió con axe en los dos modos y pasa, pero cambia un poco según
  dónde esté la luz en su ciclo.
- **«¿Olvidó su clave?» mide 24 px de alto, no 48.** Va junto a la etiqueta para
  que el teclado no lo tape; cumple WCAG 2.2 (24 px), pero no los 48 que pide
  `design-taste-frontend` en la web.
- **Lo que se repite en el fondo** (el gato que flota, la luz que se corre)
  dura más de 5 segundos. WCAG 2.2.2 pide poder pausarlo cuando se mueve junto a
  otro contenido; aquí se detiene con «reducir movimiento», pero no hay un botón
  para pausarlo. La función lo resuelve: o un control, o que se detenga solo a
  los pocos segundos.
- **No se midió en el teléfono de referencia.** Lo pide EX-20 antes de publicar.
- **Faltan las capturas al presionar.** El Chrome de las pruebas no deja una
  captura con el botón hundido; se revisa a mano en el navegador.

## Lo que decide la fundadora

- **¿Le gusta esta dirección?** La noche con luz de marca, la tarjeta de vidrio,
  las formas redondas y Outfit.
- **Por dónde se pide el acceso**: la sección de contacto del sitio y el correo,
  como está, o también por WhatsApp cuando el sitio tenga su número.
- **«Mostrar» que no dice «Ocultar»**: con la clave a la vista solo cambia el
  ícono.

### Ya respondido (quien lleva la app, 17-dic-2026)

- **El gato con profundidad** (C26, pregunta 3) no sigue como estaba: conserva
  su escena y toma la cabeza nueva del logo, que la fundadora aceptó ese día
  (C29), y los ojos de los íconos de las apps. Quien lleva la app pidió cambiar
  la cabeza en todos los lugares donde estaba la anterior, y que los ojos fueran
  los de los íconos. Para mirar, eligió que se corra el punto blanco.

### Ya respondido (fundadora, 15-dic-2026)

- **El ícono de la app** es el gato con una boleta, no
  `propuesta-icono/icono-app.svg` (C26). Está en `marca/logo/app/`, y la guía de
  marca lo muestra como una excepción a la vista.

### Ya respondido (DR, 12-dic-2026)

Lo dicen las especificaciones en `arquitectura/funciones/`, que mandan sobre esta
maqueta. Aquí no se cambió:

- **Se dice «contraseña»,** no «clave»: «clave» ya nombra la clave de caja y la
  Clave SOL de la SUNAT.
- **Va la variante B** de «Entrar»: Google, la línea «o», y el correo con su
  contraseña en la misma vista.
- **Quien creó su acceso con Google** y encuentra a Google caído puede crear una
  contraseña con un código a su correo.
- **Desde la invitación ya no se elige la contraseña** (cambio del 22-dic-2026, porque
  vive solo en la base del sistema). La maqueta todavía va de `#invitacion` a
  `#clave-nueva`: en el sistema, quien no usa Google abre primero su negocio, y crea su
  contraseña desde la entrada, con un código, cuando le llega el correo de que su tienda
  está lista.
