# El gato ilustrado

Aquí están las propuestas del gato entero, el que acompaña a la persona en la
app: en la bienvenida, en las pantallas vacías, en los primeros pasos y en las
celebraciones (brújula, 10.8). Son propuestas para calcar y corregir. El dibujo
final lo hace la persona que lleva la app (C25 de la brújula). El 23-dic-2026
esa persona eligió el gato del ícono (C31); falta que la fundadora lo confirme.

| Archivo | Qué es |
|---|---|
| `bocetos.svg`, de `fuente.mjs` | Los tres primeros caminos (A, B y C), con seis caras cada uno. Quedan como registro: se eligió el cuarto (C31) |
| `mascota.svg` y `mascota.png`, de `mascota.mjs` | El gato del ícono, entero: el cuarto camino, que sale del ícono de la app (C26), y el elegido (C31). La pose principal y su proceso |
| `caras.svg` y `caras.png`, también de `mascota.mjs` | Las seis caras del gato del ícono: atento, contento, pensando, preocupado, dormido y celebrando |
| `paleta.json` | Los tonos que la marca no tiene: dos de los bocetos y los cuatro valores de luz del gato del ícono |

Para volver a dibujarlos, desde la raíz del repositorio:

```bash
node marca/taller/gato/fuente.mjs
```

```bash
node marca/taller/gato/mascota.mjs
```

El PNG de cada hoja se saca de su SVG con la orden de Chrome que está en
`../RELEVO.md`, «Las herramientas». La ventana mide lo que mide la hoja: 1440 x
2010 la del gato; la de las caras crece con cada cara, y su medida está en el
`width` y el `height` de `caras.svg`.

## El gato del ícono

Sale del ícono aprobado de la app (`../icono-app/`): toma de ahí el trazo de la
cabeza, los ojos, los tonos y la dirección de la luz, sin copiar sus números.
Si el ícono cambia, el gato cambia con él. Hay una excepción: las orejas
giradas de preocupado son un trazo propio, con sus medidas. De las orejas para
abajo esa cabeza toma el trazo del ícono, y si el ícono cambia de modo que las
orejas ya no calzan, `mascota.mjs` se detiene y lo dice.

Tuvo tres versiones:

1. **De frente y plana.** No gustó: la cabeza se veía separada del cuerpo y las
   patas, falsas.
2. **En tres cuartos, con el proceso de un estudio:** construcción, silueta,
   color y volumen. Gustó el rumbo, pero las sombras eran franjas de un solo
   tono y las piezas se veían superpuestas.
3. **La de hoy.** Es el mismo dibujo, con la luz rehecha según las reglas de
   abajo.

### Cómo se arma, en orden

1. **Construcción.** Óvalos para el pecho, el anca y las patas, y dos líneas de
   postura.
2. **Silueta.** Pintado de un solo color, se tiene que leer como gato sin
   ningún detalle.
3. **Un solo color.** Todas las piezas llevan el mismo relleno, el degradado del
   ícono extendido al gato entero. Así, donde no hay sombra no se ve dónde
   termina una pieza y dónde empieza otra.
4. **La luz.** Al final, y solo con sombras y luces suaves. Ninguna línea, salvo
   las rayitas de los dedos.

### Las reglas de la luz

Se estudiaron antes de dibujar esta versión. Las fuentes están abajo.

1. **Una sola luz,** arriba a la izquierda, la del ícono.
2. **Tres valores.** La base es el degradado del ícono. La sombra va donde una
   forma se aleja de la luz o donde otra la tapa. La oclusión es lo más oscuro y
   lo más chico: va solo donde dos partes se tocan o tocan el suelo.
3. **La sombra decrece.** La que una parte echa sobre otra es nítida junto a
   quien la echa, y se ablanda y se pierde al alejarse. La de una forma que gira
   es suave en todo su borde.
4. **La sombra tiene color.** No es la base con gris ni con marrón: es más
   oscura y tira al rojo. La luz es más clara y tira al amarillo
   (`paleta.json`, «mascota»).
5. **Las sombras son siempre más oscuras que las luces,** aunque les rebote luz
   del suelo. La banda de sombra del anca va un poco hacia adentro, para que el
   borde quede algo más claro.
6. **Bordes que se pierden.** Una pata sale del pecho sin borde arriba; el
   borde aparece más abajo, donde ya hay sombra. El pliegue del anca es fuerte
   abajo y adelante, y casi se pierde arriba y atrás.

### Cómo se hace cada sombra

- **Se difumina primero y se recorta después.** Cada sombra es una forma
  difuminada, recortada a la pieza que la recibe. Un degradado que termina en
  transparente igual deja un borde; una forma difuminada no.
- **La sombra echada es la forma de quien la echa,** corrida hacia abajo y a la
  derecha, difuminada y recortada a quien la recibe. La cabeza la echa sobre el
  pecho; la pata de cerca, sobre el anca; el anca, sobre la pata de atrás; el
  cuerpo, sobre el nacimiento de la cola.
- **Una máscara hace que aparezca de a pocos** donde tiene que perderse.
- **El suelo lleva dos sombras:** una ancha y muy suave, y debajo de cada apoyo
  una corta y más oscura.

Dónde encaja cada pieza:

- **El anca** toca el contorno del lomo en un punto y con su misma dirección.
  De ahí para abajo, ella es el contorno.
- **Las patas de adelante** son de una pieza con su pie.
- **La pata de atrás** asoma por debajo del anca.
- **La cola** nace debajo del anca y sube afinándose.

### Las caras

La app pide seis (`../05-hoja-de-expresiones.svg`): atento, contento, pensando,
preocupado sin asustar, dormido y celebrando. Están dibujadas las seis, una a la
vez: cada una esperó el visto bueno de la anterior. Quien lleva la app aprobó
las seis el 22-dic-2026; celebrando, en su segunda versión. Falta la aprobación
de la fundadora, que aprueba lo que toca la identidad (`../RELEVO.md`).

**Qué cambia y qué no.** El cuerpo va sentado y no cambia, salvo en dormido, que
va echado, y en celebrando, que va erguido. Cambian los ojos, la cola y cuánto se ladea la
cabeza. El trazo de la cabeza es el del ícono y solo cambia en preocupado, y
solo en las orejas. En `mascota.mjs` cada ánimo es una fila de `ANIMOS`.

**Los ojos** son los de los íconos de las apps (C30): echan una sombra muy chica
sobre la cara y recogen algo de luz abajo. Hablan el mismo idioma que el gato de
la entrada (`prototipos/entrar/gato.js`), para que un ánimo se vea igual en todo
el producto:

- abiertos, con su punto blanco en su lugar del ícono: atento;
- abiertos y corridos hacia lo que mira, con el punto blanco en su tope:
  pensando;
- abiertos, con el párpado de arriba caído por el lado de afuera: preocupado;
- cerrados con una línea que se arquea hacia arriba: contento;
- cerrados con una línea que se arquea hacia abajo: ojos cerrados, sin más. El
  gato de la entrada los pone así para no mirar la clave; aquí son los de
  dormido.

La línea es la del gato de la entrada, con sus mismas proporciones: pareja, de
puntas redondas y poco arqueada. Aquí mide, con sus puntas, lo que mide de ancho
el ojo abierto, para que cerrado ocupe el mismo lugar. Sus medidas están
copiadas a mano de `prototipos/entrar/gato.js` y ninguna prueba las ata: si allá
cambian, aquí se cambian a mano.

**El ojo cerrado no es una línea encima.** La primera versión lo era, y se veía
como una calcomanía sobre una cara con volumen. La línea está grabada en la
cara:

- alrededor de ella la cara se oscurece apenas, sin correrse hacia ningún lado:
  una sombra corrida la despega de la cara;
- el borde de abajo del surco recoge un filo de luz;
- el párpado y la mejilla llevan una luz muy tenue, menor que la de la frente.
  Más fuerte, o con un pliegue marcado arriba, se lee como ojeras o como
  anteojos;
- la línea misma recoge algo de luz abajo, como el ojo abierto.

Se probaron y se descartaron un arco grueso al centro y fino en las puntas (se
leía como cejas sobre una cara sin ojos) y una media luna, con el ojo tapado a
medias desde abajo (se leía como sueño o como picardía).

**La mirada.** En el gato de la entrada, el punto blanco se corre hacia lo que
el gato mira. Ahí alcanza, porque se mueve. En un dibujo quieto no: el punto
corrido se lee como una luz que cambió de lado, y el gato sigue mirando de
frente. Aquí se corren los ojos enteros y, dentro de ellos, el punto blanco
hasta su tope.

Pensando mira hacia arriba y algo a la izquierda, lejos de quien lo ve. Va más
hacia arriba que hacia el lado: de costado el ojo se pega al borde de la cara.
El punto de atento descansa arriba a la derecha, así que hacia ese lado la
mirada no se distinguiría. La cabeza no se ladea: queda como la de atento.

Lo que dice «pensando» es la mirada, no la cabeza. Las dos primeras versiones
ladeaban la cabeza, y las dos se leyeron como «¿eh?»: un gato curioso o
confundido, como si no hubiera entendido. Es lo último que debe decir mientras
la app calcula. Además, el gato de la entrada ladea la cabeza cuando duda, y
contento también la ladea: la cabeza ladeada sola no puede ser la seña de
ningún ánimo.

Sin boca ni cejas, esta cara no llega a decir «estoy pensando»: dice «espero,
mirando hacia arriba». En tres pruebas a ciegas nadie la leyó primero como
pensando: las dos versiones con la cabeza ladeada se leyeron como curiosidad, y
la de hoy, como espera tranquila, sin señal de error. Para una carga alcanza. Si
hiciera falta más, tendría que venir del movimiento, cuando se anime.

Para pensando se probó también bajar el párpado de arriba, y se descartó: con
los párpados parejos el gato se ve aburrido, y con los párpados inclinados hacia
la nariz, enojado.

**Preocupado, sin asustar,** lleva tres señas, las tres suaves:

- **Las orejas giran hacia afuera,** desde su base: la sien sigue recta, la
  punta se corre hacia el costado y baja un poco, la oreja se angosta y el llano
  entre las dos se ensancha. Es lo que hace un gato que duda. Aplastadas o hacia
  atrás ya es miedo. La primera versión las abría desde la altura de los ojos, y
  la cabeza se ensanchaba: parecía otro animal.
- **El párpado de arriba** baja solo por el lado de afuera; hacia la nariz el
  ojo queda abierto. La inclinación es lo que dice el ánimo: bajo hacia la nariz
  es enojo, parejo es aburrimiento, y muy caído por fuera ya es tristeza. Si
  baja también hacia la nariz, en chico se ve parejo. El párpado es la misma
  cara, con su relleno y su luz; su borde se comba, porque cubre un bulto, y
  echa sobre el ojo una sombra corta y clara: oscura y ancha se lee como una
  ceja pesada. El gato mira a quien lo ve: le está avisando.
- **La cola** queda en el suelo, suelta, y se afina hasta la punta, apenas
  levantada. Con la punta bien arriba se ve alegre y contradice el ánimo. Metida
  debajo o apretada contra el cuerpo ya es miedo.

Los ojos no se agrandan, el cuerpo no se agazapa y la cabeza no baja: todo eso
es miedo, y el aviso no debe asustar.

En dos pruebas a ciegas se leyó primero como preocupado, con triste muy cerca.
En una cara sin boca ni cejas, las dos se dibujan con el mismo párpado, y solo
cambia cuánto cae. Ninguna prueba lo leyó como miedo ni como enfermedad, y las
dos dijeron que acompaña bien un aviso suave, sin asustar ni culpar. A 60 px el
párpado ya se ve parejo y el ánimo se pierde.

**Dormido** va echado sobre la panza, visto como el sentado: la cabeza adelante
y a la izquierda, y el cuerpo que se aleja hacia la derecha. Es una pose nueva,
así que primero se estudió y se construyó, y la luz vino al final.

- **Es el mismo gato, echado:** su cuerpo mide lo que el del sentado. El tronco
  es largo y el muslo, casi del ancho del anca. La primera versión tenía el
  cuerpo corto y alto, detrás de la cabeza: parecía un animal más chico.
- **El lomo tiene dos bultos,** que se ven a la derecha de la cabeza: el hombro
  y, más alta y más ancha, la cadera. Entre los dos se hunde apenas, sin
  quiebre.
- **El pecho llena el hueco bajo el mentón,** y de él salen las dos manos. La de
  lejos asoma más adelante y es más corta; la de cerca la pisa un poco. La
  cabeza se hunde en ellas y les echa su sombra encima; también al cuerpo,
  detrás. Sin pecho, las manos quedaban sueltas y se veía el fondo entre ellas.
- **El muslo de cerca** se apoya en el suelo, con su pliegue contra el tronco.
  De la mitad para abajo, él es el contorno de la grupa: apenas por dentro,
  hacía doble borde. Por debajo de él asoma el pie de atrás: sin el pie, el
  muslo se leía como un almohadón pegado.
- **La cola** nace en la grupa, sale por su derecha y cae al suelo como una
  coma, afinándose: su punta se apoya en el piso, a un costado, sin volver al
  cuerpo. Sale de atrás del contorno, con un borde nítido, y el cuerpo le echa
  sombra ahí.
- **Los ojos** se cierran con la línea que se arquea hacia abajo. Las orejas
  quedan arriba: orejas arriba con los ojos cerrados es un gato tranquilo.

Lo que se descartó de la cola, para no repetirlo:

- enroscada hasta volver a tocar el cuerpo, con las dos puntas pegadas a él, se
  leía como un aro o como un asa;
- tendida por el suelo delante del muslo, se leía como una pata o como una
  salchicha apoyada, y en silueta el gato quedaba sin cola;
- bajando pegada a la grupa por afuera, le hacía un doble contorno al cuerpo;
- apareciendo de a pocos a través del cuerpo, se veía como un corte;
- su sombra de contacto sobre el cuerpo, sin recortar, dejaba una mancha oscura
  en la grupa.

La silueta se juzgó sola, antes de pintarla y otra vez al final, en pruebas a
ciegas: las dos veces se leyó como un gato echado. La primera señaló que las dos
manos parecían una sola losa, que la oreja caía directo sobre el lomo y que el
gato se veía agazapado; por eso las manos son distintas, hay un valle entre la
cabeza y la cadera, y el lomo queda más bajo que la cabeza.

Va suelto, no hecho una bola. Un gato encogido y tieso, con las patas metidas y
la cabeza gacha, se lee como enfermo.

**Celebrando** va erguido sobre las patas de atrás, con las dos manos en alto: lo
que hace un gato cuando se para en dos patas para alcanzar algo o para pedir
juego. Es otra pose y otro cuerpo, no el del gato sentado con los brazos arriba.

- **El cuerpo es un bolo, visto de frente.** El pecho tiene el ancho del pecho
  del gato sentado, y cada costado baja en una sola curva hasta las ancas, que
  son lo más ancho y miden lo que la cabeza. Es más alto que ancho.
- **La panza cae al centro, nunca a un lado.** El peso queda entre los dos pies:
  una línea derecha desde la cabeza cae en medio de ellos.
- **Los muslos van a los lados de la panza baja,** doblados, con la rodilla hacia
  adelante: así se para un gato en dos patas. Son relieve del cuerpo: no salen
  de su contorno y nacen de la cadera sin borde.
- **Bajo cada muslo asoma su pie,** de frente y del ancho de los del gato
  sentado. Entre los dos, el borde de la panza se levanta apenas del suelo.
- **Las patas de adelante salen de los hombros,** bajo la quijada: se abren
  hasta el codo y de ahí suben casi derechas. La mano va abierta, con tres
  dedos, y llega a donde nacen las orejas.
- **Su grosor queda entre dos errores.** Finas y largas, era otro gato, más
  flaco. Con todo el grosor de las patas del gato sentado, los hombros parecían
  de pesista.
- **El pecho y los dos brazos son una sola masa.** La luz del pecho no se corta
  en su borde, la cabeza les echa una sola sombra a los tres, y la luz propia de
  cada brazo aparece recién lejos del hombro. Con una sombra para cada pieza,
  en el hombro derecho se veía una costura.
- **Quedan separadas de la cabeza,** de la quijada a la mano, para que en chico
  no se peguen a ella.
- **La cola** nace en la grupa, detrás de la cadera, y sube. Saliendo del suelo,
  detrás del pie, parecía nacer del talón.
- **Los ojos son los de contento.** Lo que lo distingue es la pose.

Lo que se descartó:

- **La primera versión,** rechazada el 22-dic-2026. Reusaba el cuerpo del gato
  sentado, en tres cuartos, y le subía los brazos. Salía más ancho que alto, y
  el muslo de lejos se leía como una panza que se desparramaba hacia un lado.
- **Los brazos en «T»,** con el brazo horizontal desde la axila: son brazos de
  persona. Al gato la clavícula no le abre los hombros: las patas de adelante le
  cuelgan a los lados de un pecho angosto.
- **Las caderas como un bloque** más ancho que el tronco: el gato parecía
  sentado sobre un cojín. También el costado recto que se abría de golpe en la
  cadera: parecía la cintura de una persona.
- **El arco alto entre los dos pies:** dejaba ver el fondo donde tendría que
  estar la grupa.

No arquea el lomo ni agranda los ojos: eso es miedo. Erguido, apoya todo el pie,
del talón a los dedos, y eso es lo normal. Lo que sí es seña de un gato enfermo
es caminar en cuatro patas con los talones caídos.

La cabeza del ícono va de frente y es grande, así que las manos no pueden ir
delante de la cara: van a los lados, y para pasar por fuera de ella los brazos
tienen que abrirse. Los codos quedan fuera del cuerpo, y eso es lo que más
recuerda a una persona.

De esta pose se encontraron descripciones, no anatomía: ninguna fuente dio las
medidas de un gato erguido visto de frente. Las proporciones salen de dos
lados. Del animal: el pecho es angosto, las caderas son apenas más anchas que
los hombros y la panza cuelga en el medio. De cómo arman los ilustradores un
animal erguido de cabeza grande: de dos a dos cabezas y media de alto, hombros
chicos, caderas anchas y los pies bien plantados, que equilibran la cabeza.

Pasó dos rondas de prueba a ciegas y de dirección de arte. Las dos pruebas la
leyeron primero como celebrando, y la silueta sola, como un gato erguido con
las dos manos en alto, con el cuerpo más alto que ancho y el peso al centro.
Lo que le queda a quien lo calque: los brazos todavía recuerdan a los de una
persona, los pies son planos y a 40 px se pierden los ojos.

**La cabeza** se ladea sobre el cuello, no sobre su centro. Así no se despega
del pecho, y la sombra que echa sobre él la sigue. Más de cinco grados hacia la
izquierda dejan asomar la esquina de arriba del tronco.

**La cola** en alto es la cola de siempre, levantada: nace en el suelo, detrás
del anca, sube en una sola curva, se afina a lo largo de todo el tramo alto y la
punta se inclina hacia el cuerpo. Se dibuja desde su línea del medio, con un
ancho en cada punto y un giro que nunca salta. Lo que se descartó, y por qué:

- un tramo casi recto seguido de un gancho se ve como un bastón;
- del mismo grosor de punta a punta, y con la punta roma, se ve como un tubo;
- separada del anca, se ve como un asa. Tiene que salir de atrás de ella.

Su luz y su sombra salen de su propio contorno: lo que queda de la cola al
quitarle su copia corrida hacia la luz es el lado que no la mira (`sinCopia`, en
`../luz.mjs`). Dos franjas corridas una medida fija se cruzan donde la cola se
dobla y dejan una mancha opaca. La luz no entra en la sombra que el cuerpo le
echa a la cola: luz sobre sombra se ve sucia.

**Cómo se revisa una cara antes de mostrarla.** Con dos miradas que no vieron
el proceso. Las dos son de subagentes de Claude, no de personas:

- una prueba a ciegas: un subagente que ve solo el dibujo, sin ningún texto, dice qué
  animal es, qué ánimo lee y qué le parece pegado, tieso o raro. Encontró lo que
  la otra mirada pasó por alto: los ojos como calcomanías y la cola como bastón;
- una dirección de arte, que juzga primero la silueta y la anatomía contra el
  animal, y después la luz, las uniones y los tamaños chicos.

Contento pasó dos rondas de cada una. Lo que señalaron del dibujo de base (la
cabeza de frente sobre un cuerpo en tres cuartos, las patas de adelante como dos
columnas) es de la pose principal, que ya estaba aprobada, y no se tocó aquí.

**Hasta qué tamaño.** El ánimo se lee hasta unos 60 px de ancho, salvo en
preocupado, que se pierde antes: a 60 px su párpado ya se ve parejo. A 40 px los
ojos cerrados son dos rayitas y ya no dicen nada: más chico que 60 px va la
cabeza sola, no el gato entero.

**Cómo se distinguen dormido y celebrando.** Contento ya cierra los ojos y sube
la cola, así que ninguno de los dos podía depender solo de los ojos: los dos
llevan otra pose. Celebrando se yergue sobre las patas de atrás y sube las
manos; dormido se echa. La dirección de la línea del ojo acompaña, pero a 60 px mide un píxel.

**Lo que hace un gato de verdad.** Se estudió antes de dibujar, porque una cara
que contradice al animal se lee mal aunque la luz esté bien:

| Ánimo | Lo que hace el gato | Lo que no se dibuja |
|---|---|---|
| Atento | Orejas al frente, ojos abiertos | Los ojos más grandes que de costumbre: es miedo |
| Contento | Orejas arriba y al frente, ojos entrecerrados o cerrados, cola en alto con la punta curvada, cuerpo suelto | La cola apretada contra el cuerpo |
| Pensando | Mira a un lado, la cola quieta | Una cola que se sacude: es fastidio |
| Preocupado, sin asustar | Las orejas giran hacia afuera, aparta un poco la cabeza, el cuerpo algo tieso, puede levantar apenas una pata | Orejas aplastadas o hacia atrás, ojos muy abiertos, el cuerpo agazapado, la cabeza más baja que los hombros: todo eso es miedo |
| Dormido | Suelto, con las patas y la cola sin apretar | Hecho una bolita apretada, o encorvado con las patas metidas: se lee como enfermo |
| Celebrando | Orejas arriba y al frente, se yergue sobre las patas de atrás y alcanza con las manos, la cola en alto | El lomo arqueado y el pelo erizado. Tampoco los ojos más grandes: un gato que juega los abre, pero en el dibujo se confunden con miedo |

Las mismas orejas al frente con los ojos abiertos valen para atento y para
ansioso: por eso preocupado necesita más que otros ojos. Lleva las orejas hacia
afuera y la cola baja. La cabeza no se aparta, aunque un gato lo haría: aquí el
gato le está avisando a quien lo mira.

## El gato de perfil

Es el mismo gato, de pie y caminando hacia la derecha. Nació el 17-dic-2026 para
la página de error de Talento, donde persigue un ovillo, se echa y duerme. Su
dibujo vive en `prototipos/talento/gato-error.js`, que lo arma y lo mueve; aquí
quedan sus reglas. Lo aprobó quien lleva la app después de rechazar dos
versiones: la primera no se leía como gato («ni siquiera una silueta de gato»),
porque seguía las reglas de luz pero no al animal.

Antes de dibujarlo se estudió la anatomía y la caminata del gato. Lo que quedó:

- **La silueta se juzga primero y sola.** Lo que la hace de gato, de más a
  menos: dos orejas en triángulo sobre una cabeza ancha; cola tan larga como el
  tronco, de grosor parejo; pata de atrás en Z y pata de adelante fina; cuerpo
  largo y bajo.
- **El tronco** es más largo que alto (1,27 veces el alto a la cruz). El lomo
  tiene el bulto de la cruz, una depresión leve y la grupa, que no queda más
  baja. La panza sube poco hacia la ingle. El pecho asoma por delante de las
  patas.
- **La pata de adelante** gira desde lo alto del omóplato. El brazo queda dentro
  del cuerpo: abajo solo cuelgan el antebrazo, casi recto, y una mano chica. El
  codo cae en la línea de abajo del pecho.
- **La pata de atrás** es una Z que gira desde la cadera: el muslo baja hacia
  adelante hasta la rodilla, la pierna vuelve hacia atrás hasta el corvejón, y
  el pie baja casi recto. El quiebre que apunta hacia atrás es el talón, no la
  rodilla: el gato camina sobre los dedos.
- **La cola** continúa el lomo y sube en una sola curva.
- **La cabeza va en tres cuartos,** girada unos 30 grados hacia donde camina y
  adelantada al pecho, no encima. De frente sobre un cuerpo de perfil se veía
  pegada. Se dibujó a partir de la del logo: la oreja de cerca se corre al
  centro y deja ver el cráneo detrás; la de lejos se angosta contra el borde; la
  frente, los ojos y el mentón se corren hacia adelante; el ojo de lejos mide el
  72 % del de cerca y conserva su alto. Los ojos son los de los íconos.
- **Camina en cuatro tiempos:** atrás, adelante del mismo lado, atrás y adelante
  del otro, cada pata un cuarto de ciclo después que la anterior. Si se mueven
  las diagonales juntas, trota como un perro. Parado, es una caminata suavizada
  y quieta: nunca las cuatro patas verticales, que se leen como una mesa.
- **Echado** es una hogaza: las patas se meten bajo el cuerpo y se ven el muslo
  apoyado, las dos manos y la cola rodeándolo por el piso.
- **La luz** sigue las reglas de arriba. Los tonos son los mismos del gato
  sentado, y una prueba los compara con las paletas del taller.

Lo que no se hizo: medirlo en el teléfono de referencia (usa difuminados, que
cuestan) y probarlo con personas. Las alturas de las articulaciones y los grados
de cada paso salieron de lecturas, no de láminas, y se afinaron a ojo.

### Lo que se aprendió de las herramientas

- **El difuminado de este archivo es un filtro de SVG.** Sirve para la hoja y
  para sacar imágenes. No se comprobó si los SVG que dibuja la app lo muestran
  igual; hasta comprobarlo, a la app el gato entra como imagen.
- **Para animarlo,** Rive tiene un difuminado propio de los vectores, el
  «feathering», que hace estas mismas sombras sin perder nitidez. Hay que usar
  el motor de dibujo de Rive: el de Canvas de la web no lo muestra.
- **Skills revisadas** el 17-dic-2026 en el catálogo abierto de skills. Ninguna
  se instaló, porque ninguna enseña a dibujar un personaje con volumen:
  - una arma la mascota con un generador de imágenes y pide una cuenta de Rive;
  - otra hace diagramas para diapositivas;
  - la única que dibuja a mano prohíbe los degradados y los difuminados.

### Fuentes consultadas

- La anatomía de la luz y de la sombra:
  <https://www.proko.com/lesson/shading-light-and-form-basics>
- El sombreado suave en vectores, con difuminado, recorte y máscara:
  <https://wiki.wesnoth.org/Smooth_shading_in_vector> y
  <https://wiki.wesnoth.org/Shaped_gradients_with_Gaussian_blur>
- El color de las sombras:
  <https://www.tourboxtech.com/en/news/hue-shift-guide.html>
- El difuminado de vectores para animar:
  <https://rive.app/docs/editor/fundamentals/vector-feathering>
- La anatomía del gato de perfil y sus errores típicos:
  <https://design.tutsplus.com/articles/how-to-draw-animals-cats-and-their-anatomy--vector-17417>
  y <https://www.artmistakes.com/mistakes/pencil/animal-legs-drawn-from-memory-with-wrong-joints/>
- La caminata de un cuadrúpedo, y la del gato:
  <https://design.tutsplus.com/tutorials/how-to-animate-a-four-legged-animal-walking--cms-26789>,
  <https://www.gamedeveloper.com/art/animating-four-legged-beasts> y
  <https://rustyanimator.com/cat-walk-cycle/>
- Medidas de huesos y alto a la cruz de 37 gatos:
  <https://www.mdpi.com/2306-7381/11/11/522>
- La cabeza en tres cuartos:
  <https://tips.clip-studio.com/en-us/articles/7379>
- Cómo se arma una pata y qué pasa en el cuerpo cuando una se levanta:
  <https://chriswilsonstudio.com/animal-drawing-anatomy/>
- El gato erguido. Del animal (el pecho angosto, la clavícula que no llega al
  hombro, la panza que cuelga en el medio):
  <https://animaldiversity.org/accounts/Felis_catus/>,
  <https://en.wikipedia.org/wiki/Cat_anatomy> y
  <https://vcahospitals.com/know-your-pet/body-condition-score-in-cats>.
  Del dibujo de un animal erguido de cabeza grande:
  <https://tips.clip-studio.com/en-us/articles/7175>,
  <https://tips.clip-studio.com/en-us/articles/7360> y
  <https://www.adobe.com/uk/products/firefly/discover/how-to-draw-chibi.html>
- Cómo se construye un gato echado y qué dice cada postura de sueño:
  <https://medibangpaint.com/en/use/2020/08/how-to-draw-cat-2-body-and-poses> y
  <https://www.petmd.com/cat/general-health/cat-sleeping-positions-and-what-they-mean>
- El lenguaje del cuerpo del gato, para las caras:
  <https://vet.ed.ac.uk/sites/default/files/2024-09/Feline%20body%20language.pdf>,
  <https://www.petmd.com/cat/behavior/how-cat-communicates> y
  <https://bestfriends.org/node/546741>
- Qué cambia en una cara con cada emoción (los párpados, las mejillas):
  <https://openlab.citytech.cuny.edu/woolley-comd2313fa17/files/2016/12/ExpressionGuide.pdf>

## Lo que falta

- Que la fundadora confirme el gato elegido, el del ícono (C31), con sus seis
  caras.
- La hoja de modelo, y la pose con la boleta y la del maletín, con estas mismas
  reglas.
- Probar con personas si se reconoce como el gato del ícono.
- Dibujarlo a mano sobre esta guía, y después animarlo.
