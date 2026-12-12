# La brújula de Coddvisor

[Índice](LEEME.md)

## 10. Estética e identidad

El 11-dic-2026 la fundadora corrigió una frase que circulaba en el equipo, «feo sí, roto no». Su corrección: **la estética también es muy importante**. [DECIDIDO 11-dic]

Esta sección explica por qué, qué se sigue al dibujar cada pantalla y cómo conviven la belleza y la velocidad en un teléfono barato. También dice cómo se celebra, cómo se ilustra, cómo suena lo que se ve, quién decide y cómo se revisa cada pantalla antes de unirla.

Lo que ya está aprobado sigue mandando: las reglas EX de `arquitectura/bases/04-experiencia.md`, la guía de marca (`marca/identidad-de-marca.html`, versión 5) y los tokens de `paquetes/tokens`. Donde la decisión del 11-dic choca con una regla, se dice al final (10.13) y se cambia a la vista, nunca a escondidas (regla 7 del `CLAUDE.md`).

### 10.1 Por qué la estética es ventaja y no adorno

Piense en dos bodegas de la misma cuadra. Las dos venden lo mismo al mismo precio. Una tiene el mostrador limpio, los precios escritos con letra clara y la mercadería ordenada. La otra tiene cajas abiertas en el piso. La clienta entra a la primera sin pensarlo. No es vanidad: el orden le dice que ahí no la van a engañar.

Con un sistema pasa lo mismo, y por cuatro razones concretas.

**1. La dueña tiene miedo a equivocarse.** En la reunión de diseño del 10-dic alguien contó lo que vio al capacitar a una persona: tenía miedo de poner mal un número de stock y no se atrevía a hacer clic. Una pantalla ordenada, con una sola acción clara, le dice «aquí no se rompe nada». Una pantalla llena de botones grises le dice lo contrario. [APROBADO: EX-10, EX-11, RNF-USA-02]

**2. Lo bonito se siente más fácil, y lo fácil se usa.** Hay estudios que lo muestran. En Japón, la misma pantalla de cajero automático, ordenada con más gusto, se juzgó más fácil de usar (Kurosu y Kashimura, 1995, [ACM](https://dl.acm.org/doi/10.1145/223355.223680)). Un equipo en Israel repitió la prueba y la relación se mantuvo incluso después de usarla (Tractinsky, Katz e Ikar, 2000, [Interacting with Computers](https://doi.org/10.1016/S0953-5438(00)00031-X)). La primera impresión de una pantalla se forma en unos 50 milisegundos (Lindgaard y otros, 2006, [Behaviour & Information Technology](https://doi.org/10.1080/01449290500330448)). Y en un estudio de credibilidad web, el 46,1 % de los comentarios de las personas hablaba del aspecto visual (Fogg y otros, 2003, «How do users evaluate the credibility of Web sites?», Stanford). [HIPÓTESIS: son estudios de otros países y otros públicos; se comprueba con nuestras dueñas en los pilotos]

**3. Es su plata.** Un sistema que guarda sus ventas y su ganancia tiene que verse serio. Si se ve descuidado, ella piensa que sus números también lo están. Por eso la marca usa el cobalto: «da la seriedad que necesita algo que emite comprobantes» (guía de marca, sección 4). [APROBADO: guía de marca v5]

**4. Orgullo de mostrar su negocio.** La dueña le enseña el teléfono a su hermana, a su proveedor, a la clienta que pregunta por una talla. Si lo que muestra es bonito, lo muestra más. El catálogo público que comparte por WhatsApp lleva su nombre arriba y la firma chica de Coddvisor abajo (sección 12). Cada catálogo compartido es una vitrina que ve otra dueña. Por eso la estética es parte del motor de llegada, que es la prioridad número uno (sección 15). [DECIDIDO 11-dic, decisiones 10 y 11]

En la reunión del 10-dic se describió a qué se enfrenta la dueña hoy: sistemas «con las mesitas dibujadas» que solo emiten el ticket. Y en la pizarra del 11-dic, frente a los sistemas de pago «costosos y complejos», la primera ventaja anotada fue la UI/UX. Una dueña nota la diferencia en cinco segundos, en un video de TikTok o en el teléfono de su vecina. [DECIDIDO 11-dic, pizarra]

**Lo que no es ventaja duradera, dicho con honestidad.** Una pantalla bonita se copia en semanas. Lo que dura es otra cosa (sección 6):

| Lo que se copia rápido | Lo que dura |
|---|---|
| Un color, una tarjeta, una animación | La coherencia: cientos de pantallas que parecen hechas por una sola mano, porque hay un solo componente de cada cosa (skill `sistema-de-diseno`) |
| Un estilo de moda | Las ilustraciones propias y el gato, que son de Coddvisor y no se pueden usar sin permiso |
| Una pantalla de muestra | Una cultura que revisa cada pantalla contra la misma vara (10.12) |

[HIPÓTESIS: que la marca y la cultura duran más que la tecnología fue la lección de la reunión del 11-dic; se sostiene con la literatura de ventaja competitiva citada en la sección 6]

### 10.2 El principio: bonito, cercano y rápido; nunca roto

La frase que manda desde el 11-dic es **«bonito, cercano y rápido; nunca roto»**. [DECIDIDO 11-dic]

Cada palabra tiene su papel:

- **Bonito:** se ve cuidado, con color e ilustraciones donde corresponde (10.4).
- **Cercano:** habla como la persona de confianza del mostrador, con sus cifras en soles (10.9).
- **Rápido:** responde a un toque en 200 milisegundos o menos en un teléfono de gama baja (10.6).
- **Nunca roto:** lo que importa de verdad no se sacrifica por nada.

Cuando dos de estas compiten, primero se rediseña hasta que quepan las cuatro. Casi siempre se puede: el color y una ilustración quieta casi no cuestan velocidad (10.6). Solo si de verdad no caben, el orden es:

1. Nunca roto.
2. Rápido.
3. Que se entienda sin que nadie explique.
4. Bonito.

Quitar lo bonito es la última salida, no la primera. Cuando se quita, la solicitud dice qué se quitó y por qué, para volver a ponerlo cuando se pueda. [DECIDIDO 11-dic: la fundadora corrigió «feo sí, roto no» porque la estética también es muy importante]

Un ejemplo. Una vitrina preciosa que tapa la puerta de la tienda espanta a las clientas. Del mismo modo, una celebración que retrasa la siguiente venta pierde, aunque sea linda. Se rediseña hasta que no estorbe. [DECIDIDO 11-dic]

**Lo que nunca se recorta, ni por velocidad ni por belleza** [DECIDIDO 11-dic; APROBADO en cada referencia]:

- Que un negocio no vea los datos de otro (RNF-SEG-01).
- Que nada se borre (RNF-INT-02).
- Que una venta ocurra entera o no ocurra, y que repetirla no la duplique (RNF-INT-01, RNF-DIS-02, el `op_id`).
- El dinero exacto, con su moneda (RNF-INT-03).
- Los datos personales (RNF-PRI-01 a 05).

La reunión del 10-dic dijo también «no nos matemos en el perfeccionismo». Vale para el acabado visual, que se pule pantalla a pantalla y se puede cambiar mañana. No vale para la lista de arriba, que no se deshace. [DECIDIDO 11-dic. Fuente: cruce de reuniones, C18]

### 10.3 Lo que ya existe: la identidad de hoy

Coddvisor no empieza de cero. La identidad actual está decidida, probada y documentada. [APROBADO: guía de marca v5, `04-experiencia.md`, `paquetes/tokens/LEEME.md`]

| Pieza | Qué es | Por qué así |
|---|---|---|
| El gato | Una cabeza de gato hecha de una sola mancha, con dos ojos redondos siempre abiertos. Va junto al logotipo de Coddvisor | Es la mascota de la marca, cálida y atenta, como el gato que cuida la mercadería en muchas bodegas. Sólido para que se reconozca igual a 16 píxeles que en un letrero |
| La paleta | Cobalto (#0B1841) y ámbar (#FF8F1F), con azul real y celeste de apoyo | El cobalto da seriedad; el ámbar es el color vivo del gato y del botón principal. De cada diez partes: seis neutras, tres de cobalto y una de color vivo |
| La franja de siete tonos | Una línea delgada del cobalto al ámbar tostado | Firma una pieza. Nunca es fondo ni lleva texto encima |
| Las letras | Space Grotesk y Space Mono para la marca y el sitio. Geist y Geist Mono para las pantallas del sistema | Geist ganó a ciegas en las cuatro pantallas de la prueba (D10 de `arquitectura/research_notes/prueba-de-diseno-2026-12-02.md`). Todas tienen licencia libre (OFL): no se compra ninguna |
| Las medidas con nombre | Colores, espacios (4 a 128 px), tres radios (8, 12 y 20), tiempos de movimiento | Ninguna pantalla escribe un valor a mano (EX-17). Cambiar la marca o el modo oscuro es cambiar datos, no pantallas |
| El movimiento | Seis tiempos, ninguno de más de 200 ms, y una sola curva | Solo se mueve lo que responde a la persona. Un teléfono barato lo pinta sin esfuerzo |
| Claro y oscuro | Los dos modos salen de las mismas medidas | El claro es el de fábrica (EX-18) |
| El tema del negocio | Cada negocio puede poner su color, su logo, sus radios y una letra de una lista cerrada | Ella ve su marca en su sistema sin romper la lectura: si su color no llega al contraste, se ajusta solo (skill `sistema-de-diseno`, `references/tema-del-negocio.md`) |

La dirección visual de las pantallas la da la skill `design-taste-frontend`. Ganó una prueba a ciegas con los colores de la marca en las cuatro pantallas, y la fundadora la aprobó el 2-dic-2026 (D9 de la misma prueba de diseño). [APROBADO: D9]

Una aclaración para no confundirse: las siglas D9 y D10 de la prueba de diseño no son las decisiones D9 y D10 de `arquitectura/reports/Arquitectura fundacional de Coddvisor.md`. Son dos listas distintas.

### 10.4 Lo que falta: calidez

La identidad de hoy es seria, clara y rápida. Le falta calidez. Sus reglas la hacen sobria a propósito. Hoy chocan dos fuentes sobre cuánto color lleva: la guía de marca pide seis partes neutras de cada diez para las piezas de marca, y `design-taste-frontend` pide nueve de cada diez para las pantallas del sistema. Propuesta: en el mostrador manda la guía (seis de diez); en la vitrina, más color de marca y de ilustración. Se resuelve en C19 (sección 21). Las demás reglas sobrias de hoy: un solo ámbar, nada de sombras, nada que dure más de 200 ms, la celebración con texto (G4 de `arquitectura/propuestas/fase-0.md`, por aprobar).

Eso es justo lo que pide una pantalla donde se vende cien veces al día. Pero la reunión del 10-dic pidió otra cosa para la dueña con miedo: algo «más amigable a la vista», «un poco más colorido», con ilustraciones de emprendedores del Perú. «Todo entra por los ojos.» La fundadora lo confirmó el 11-dic. [DECIDIDO 11-dic]

**La propuesta de esta brújula: dos capas.** [HIPÓTESIS: la decide la fundadora con el diseñador y se prueba con dueñas]

Piense en una tienda de ropa. El mostrador, donde se cobra, está despejado: nada estorba la venta. La vitrina, en cambio, tiene color, maniquíes y luces. Las dos son la misma tienda y conviven sin pelear.

| Capa | Dónde | Qué lleva | Qué nunca lleva |
|---|---|---|---|
| **El mostrador** | Vender, cobrar, la caja, las tablas de ventas y gastos, los formularios | Lo que ya piden las reglas EX: un ámbar, cifras claras, ícono y palabra en cada estado, movimiento corto. Y calidez sin peso: la cifra grande, el color y el logo de su negocio (el tema del negocio, 10.3), los íconos de la marca, los nombres de sus productos y la respuesta inmediata al toque. Bonito también aquí; solo sin nada que demore | Ilustraciones grandes, animaciones largas, color que distraiga |
| **La vitrina** | La bienvenida, las pantallas vacías, los primeros pasos, las celebraciones, el aviso de «sin internet», los errores, la guía para sacar el RUC, la cabecera de «Mi negocio», el catálogo público | Ilustraciones de emprendedores peruanos, más color de la marca, una animación corta en los hitos | Nada que demore un toque. Nada que tape una acción. Nada que sea la única forma de entender algo |

Así se cumplen las dos cosas. La dueña siente un sistema cálido, que la recibe y la celebra. Y en el momento de cobrar, con la clienta esperando, nada le estorba.

Una advertencia: vender, la caja y las listas son casi todo el tiempo de la dueña. Si la calidez viviera solo en la vitrina, ella casi nunca la vería. Por eso el mostrador también es bonito, con lo que no cuesta velocidad.

### 10.5 Los principios visuales

Cada principio dice qué se hace y por qué. Los que ya son reglas llevan su código.

**1. Una pantalla, una decisión, un botón ámbar.** [APROBADO: EX-08, EX-10]
Quien duda frente a tres botones iguales no toca ninguno. Con uno solo lleno, sabe qué sigue.

**2. Su número manda.** [DECIDIDO 11-dic: «números grandes que sobresalen»]
La cifra que ella vino a ver es lo más grande de la pantalla. La reunión del 10-dic lo pidió así: «más grandes los números, que sobresalgan». Una cifra por tarjeta (EX-21), con su comparación en palabras al lado.

```
Cobrado hoy
S/ 1,284.50
↑ Sube 12 % frente al viernes pasado
```

La comparación va en el color del texto, nunca en verde ni en rojo: vender menos no es un error (EX-21). Hoy la skill `design-taste-frontend` dice que una cifra nunca es más grande que el título de la pantalla. Eso choca con la decisión y se propone cambiarlo (10.13).

**3. El color tiene significado.** [APROBADO: EX-18 y guía de marca, sección 4]
El ámbar es la acción principal. El azul real, lo que se toca. Los colores de estado (correcto, aviso, error) solo marcan un estado. El ámbar nunca avisa un problema: se parece al color de «cuidado», y quien no distingue bien los colores los ve iguales. El color libre de la marca vive en la vitrina: ilustraciones, franja, celebraciones.

**4. Profundidad sin sombras.** [APROBADO: EX-17]
La tarjeta se separa del fondo por un escalón de tono y un borde fino. Una sombra cuesta pintarla en un teléfono barato y casi no se ve en modo oscuro.

**5. Letra que se lee de un vistazo.** [APROBADO: EX-17, `design-taste-frontend`]
Texto corrido de 16 px, nada menor de 13 px, dos pesos. Se resalta subiendo el peso antes que el tamaño. Los importes llevan cifras del mismo ancho, para que las columnas cuadren como en el cuaderno.

**6. Ícono y palabra, siempre juntos.** [APROBADO: EX-18]
Muchas dueñas leen poco en la pantalla y miran íconos. Otras no distinguen colores. Ícono más palabra sirve a las dos.

**7. Pocas medidas, siempre las mismas.** [APROBADO: EX-17]
Todo sale de los tokens. Así, ventas, caja e inventario se ven de la misma familia aunque los haga gente distinta. Una máquina rechaza el color escrito a mano.

**8. Se mueve poco y siempre por algo.** [APROBADO: EX-17]
Se mueve lo que responde al dedo, lo que cambia de estado y lo que entra en la pantalla. Nada aparece al bajar la página. Un importe nunca cuenta hacia arriba: se muestra de una vez, porque una cifra que corre parece que todavía no es la verdadera.

**9. La pantalla vacía enseña.** [APROBADO: EX-14; la ilustración es DECIDIDO 11-dic]
Una lista sin nada no es un hueco: es la primera lección. Lleva una ilustración, para qué sirve y el primer paso.

```
Todavía no anotó gastos
Anote lo que paga por el negocio: alquiler, luz, bolsas.
Así sabrá cuánto le queda de verdad.
[Anotar un gasto]
```

**10. Primero el celular.** [APROBADO: EX-08, guía de marca, sección 6]
Se diseña para una pantalla de unos 360 píxeles, en una columna. La computadora es la versión ancha de lo mismo.

**11. Claro y oscuro, desde las mismas medidas.** [APROBADO: EX-18, `design-taste-frontend`]
Todo componente se revisa en los dos modos antes de unirse.

**12. En lo que ella muestra, su marca va primero.** [APROBADO: guía de marca, sección 9, «Manda el nombre del negocio; Coddvisor firma chico»]
En la boleta, en la etiqueta y en el catálogo público, el nombre grande es el de su negocio. Coddvisor firma abajo, chico. Una dueña orgullosa de su catálogo lo comparte. Una dueña que siente que le pusieron publicidad ajena, no.

### 10.6 Belleza y rendimiento en un teléfono de gama baja

**El teléfono de referencia** es un Galaxy A16 o A07 con una red lenta. Todo se mide ahí, no en la computadora del equipo. [APROBADO: EX-20]

| Qué | Meta | Fuente |
|---|---|---|
| Respuesta a un toque | 200 milisegundos o menos | EX-20 |
| Agregar un producto a una venta | Menos de 100 milisegundos | EX-20, RNF-REN-02 |
| Una venta simple | 10 segundos y 3 toques | EX-09, RNF-REN-01 |
| JavaScript de una pantalla de la oficina | Unos 300 KiB | EX-20 |
| Vender en la caja | Funciona sin internet | EX-20, RF-VEN-09 |

¿Por qué tanto rigor? Porque la paciencia se acaba rápido en el teléfono. Un informe de Google encontró que el 53 % de las visitas a sitios móviles se abandona si la página tarda más de 3 segundos («The Need for Mobile Speed», DoubleClick por Google, 2016). Y en el mostrador la clienta está esperando. [HIPÓTESIS: el dato es de sitios web en general; en una caja la paciencia es menor]

**La buena noticia: lo bonito barato y lo bonito caro no son lo mismo.** El color y una ilustración quieta casi no cuestan. Lo que cuesta es el movimiento largo, las fotos pesadas y los efectos de cristal o sombra. «Colorido» no pelea con «rápido». [HIPÓTESIS: se confirma midiendo cada pieza en el teléfono de referencia]

| Recurso | Cómo se hace bonito sin pesar | Presupuesto propuesto |
|---|---|---|
| Ilustraciones | Dibujo vectorial (SVG), pocas formas, colores de la marca. Cargan después de la pantalla y nunca la bloquean. Si no cargan, la pantalla sale igual | [HIPÓTESIS] unos 20 KiB comprimida cada una; se fija al medir el primer lote |
| Animaciones | Solo posición y transparencia, que el teléfono pinta sin recalcular la página. Con las herramientas que ya trae la plataforma. Una librería de animación cuadro a cuadro entra solo si se mide y cabe en los 300 KiB | [HIPÓTESIS] una celebración no pasa de 1,5 segundos y se puede saltar con un toque |
| Fotos de productos | Comprimidas, del tamaño de la pantalla, en formato moderno, cargadas al acercarse | Se fija con el catálogo público (sección 12) |
| Letras | Geist con dos pesos, empaquetada en la app. Si no carga, la letra del teléfono | Ya decidido (D10) |
| Sombras y desenfoques | No se usan en reposo. En el teléfono, React Native no dibuja desenfoque de fondo | Cero (EX-17) |
| Color | Libre dentro de la marca y del contraste | Cero |

**Cómo se mide.** En `sistema/`, la verificación ya revisa el peso del JavaScript de cada pantalla, el contraste de cada pareja de colores, los tiempos de movimiento y que nada se mueva con «reducir movimiento» (`04-experiencia.md`, «Lo que se revisa solo»). En el monorepo nuevo, las pruebas de `paquetes/tokens` revisan la marca, el contraste y las medidas. Para estudiar el efecto de otro producto y su costo en un teléfono barato, la skill `estudiar-estetica` trae un script que mide la fluidez. [APROBADO]

Lo que falta: una prueba de peso por pantalla en el monorepo nuevo, que corra igual que la de `sistema/`. [ABIERTO: recomendación, que nazca con la primera pantalla de la ola 1]

### 10.7 Cómo se celebra

La reunión del 10-dic quería «generarle esa dopamina» con logros y animaciones. La fundadora pidió animaciones ligeras que celebren hitos. Ya está aprobado cómo, en RF-CST. [APROBADO: RF-CST-03, RF-CST-04; DECIDIDO 11-dic]

**Qué se celebra: hechos que pasan una vez o pocas veces.**

| Hito | Cuándo | Referencia |
|---|---|---|
| La primera venta del negocio | Una vez | RF-CST-04 |
| Las primeras 10 y las primeras 100 ventas | Una vez cada una. Después no hay más: ninguna escalera | RF-CST-04 |
| El primer cierre del día (con o sin caja) | Una vez | RF-CST-04 |
| La primera semana cumplida, y cada semana cumplida | La primera con animación; las demás con frase e ícono | RF-CST-03 |
| El primer mes cerrado sabiendo cuánto ganó | Una vez | [HIPÓTESIS] propuesta: es la cifra principal de la misión (sección 3) |
| Sacar su RUC o emitir su primera boleta electrónica | Una vez | [DECIDIDO 11-dic] llega con el premio de 3 meses de Emprende (sección 13) |

**Qué no se celebra nunca.** [APROBADO: RF-CST-03; DECIDIDO 11-dic, decisión 4]

- Cuánto vendió. Vender menos no es un error (EX-21), y vender más no es mérito de anotar.
- Días seguidos. No hay «racha», «puntos» ni «nivel».
- Puestos frente a otros negocios. No hay lista de posiciones (sección 8).
- Anotar más. Nada premia registrar de más: eso ensucia el historial, que es la ventaja difícil de copiar (sección 6).

**Cómo se celebra.** [APROBADO: RF-CST-03, salvo lo marcado]

- Siempre con una frase corta y un ícono. La frase dice un hecho con sus cifras, sin adjetivos y sin signos de admiración.
- La animación queda para los hitos que pasan pocas veces. Viene dentro de la app, funciona sin internet y respeta «reducir movimiento». Con esa opción encendida, se celebra con la frase y el ícono, sin animación.
- [HIPÓTESIS] La venta se guarda antes de la celebración. La celebración no tapa el botón de la siguiente venta y se cierra con cualquier toque. Si la clienta siguiente ya está en el mostrador, la dueña sigue vendiendo sin esperar.
- [HIPÓTESIS] Una vibración corta en el teléfono acompaña la animación.
- [ABIERTO] El sonido. Recomendación: apagado de fábrica. En una tienda llena, un sonido de fiesta delante de la clienta puede avergonzar a la dueña. Ella lo prende si quiere.

**Cómo se ve.** Pantallas de ejemplo, en usted (ver 10.9):

```
Primera venta anotada
S/ 45.00 de un polo, cobrado con Yape.
Desde hoy, su cuaderno vive en su teléfono.
[Seguir vendiendo]
```

```
Semana cumplida, usando su día de reserva
Lleva 7 semanas cumplidas.
```

```
Noviembre cerrado
Vendió S/ 6,240.00 y gastó S/ 1,930.00.
Es la primera vez que lo sabe con sus propios números.
[Ver mi mes]
```

El último ejemplo dice lo vendido y lo gastado. Si el negocio lleva costo (RF-REG-02), dice además la ganancia del mes (RF-REP-09).

| Así sí | Así no |
|---|---|
| «Primera venta anotada. S/ 45.00 de un polo.» | «¡¡Felicidades, campeona!! ¡Eres increíble!» |
| «Semana cumplida. Lleva 7 semanas cumplidas.» | «¡Racha de 12 días! No la pierdas mañana.» |
| «Le faltan S/ 271.00 para su meta.» | «¡Vendiste más que ayer!» con confeti |

**Un choque que hay que resolver.** EX-17 dice que en las pantallas del sistema nada pasa de 200 ms, sin excepción. RF-CST-03, aprobado el 10-dic, ya pide una animación para los hitos. Las dos no pueden regir a la vez. La propuesta está en 10.13.

### 10.8 Ilustraciones: emprendedoras y emprendedores del Perú

**Lo decidido.** Las ilustraciones las hace un ilustrador o ilustradora profesional. La inteligencia artificial no lo reemplaza. [DECIDIDO 11-dic]

El porqué salió en la misma reunión del 10-dic. Se probó pedirle a una IA un personaje concreto, un señor con bigote, y el resultado no convencía: «se notaba mucho que les faltaba algo». Una ilustración propia tiene un estilo que se repite en cada pieza, y eso no se logra pidiendo imágenes sueltas. Además, lo que dibuja una persona contratada es de Coddvisor, con sus derechos claros.

**Quién aparece.** [HIPÓTESIS: encargo para el ilustrador; lo aprueba la fundadora]

- La gente real del negocio pequeño: la dueña de una tienda de ropa, la bodeguera, el mayorista que carga cajas, la ayudante del mostrador.
- De la costa, la sierra y la selva. De distintas edades y cuerpos. Mujeres y hombres.
- Con dignidad: trabajando, decidiendo, contando su plata. Nunca en caricatura, nunca dando lástima, nunca como chiste de su origen.
- Sin logos de marcas en la ropa ni en la mercadería. Sin símbolos del Estado (sección 12).
- El gato puede acompañarlos, como el gato que cuida la mercadería.

**Reglas de estilo para el encargo.** [HIPÓTESIS]

- Vectoriales, de formas simples, para que pesen poco (10.6).
- Con los colores de la marca, más una paleta propia de ilustración (tonos de piel, telas, madera) guardada como tokens aparte. Esa paleta nunca pinta un botón ni un estado.
- Que se vean bien en modo claro y en modo oscuro.
- Sin texto dentro del dibujo. El texto vive en el catálogo de textos (EX-19): así se traduce, se lee en voz alta y se corrige sin redibujar.

**Dónde van.** En la vitrina (10.4): bienvenida, pantallas vacías, primeros pasos, celebraciones, sin internet, errores, guía para sacar el RUC, catálogo público vacío. Ya hay un antecedente: el gato animado de la página de error de Talento (excepción de EX-17 para páginas públicas). [APROBADO: EX-17]

**Kit inicial.** [HIPÓTESIS] Entre 8 y 12 piezas antes de que entren las primeras tiendas acompañadas de la ola 1 (tanda A). El resto crece con cada ola. Así se cumple la reunión del 10-dic, «no nos matemos en el perfeccionismo», sin lanzar con pantallas vacías y frías.

**Derechos.** [ABIERTO: lo revisa el abogado] El contrato con quien ilustra debe ceder los derechos patrimoniales a Coddvisor para todos los usos: app, web, redes, impresos. En el Perú los rige el Decreto Legislativo 822, Ley sobre el Derecho de Autor.

**Lo que nunca.** [APROBADO: skill `estudiar-estetica`, sección 5; `CLAUDE.md`]

- Copiar ilustraciones, personajes o animaciones de otra empresa. Se puede estudiar cómo están hechas; nunca usarlas.
- Nombrar a otra empresa en lo que ve la persona: el sitio, el sistema y los materiales (`CLAUDE.md`, «Idioma y trato»). En los documentos internos, como esta brújula, una empresa global se nombra solo para explicar un mecanismo, con su fuente, nunca como comparación de mercado ni como argumento público. Una empresa de software de gestión, nunca. [DECIDIDO 11-dic: reglas de forma de esta brújula]
- Usar un logo de otra empresa. Un medio de pago se nombra con un ícono genérico («Recordar por WhatsApp»). La única excepción es el botón para entrar con la cuenta de un proveedor (hoy, Google), que lleva su logo oficial porque sus reglas de marca lo piden (`CLAUDE.md`, cambio del 11-dic-2026).

**Accesibilidad de las ilustraciones.** Una ilustración que solo adorna lleva texto alternativo vacío, para que el lector de pantalla la salte. Nunca es la única forma de entender algo: el texto al lado dice lo mismo. [APROBADO: EX-18]

### 10.9 El tono: cómo suena lo que se ve

La guía de marca define cuatro rasgos de la voz [APROBADO: guía de marca v5, sección 1]:

| Rasgo | Qué significa | Ejemplo |
|---|---|---|
| Cercana | Habla como la persona de confianza que la ayuda a cuadrar la caja, no como un banco | «Le faltan S/ 8.00 para cuadrar. Revise el último vuelto.» |
| Clara | Una idea por frase. Si la bodeguera no lo entiende a la primera, está mal escrito | «No hay internet. La venta quedó guardada y se enviará sola.» (EX-04) |
| Austera | No promete de más ni adorna | «Hoy la planilla calcula el régimen de pequeña empresa. El régimen general llega después.» |
| Atenta | Como el gato de la tienda: mira el negocio cuando ella ya cerró | «Se están acabando 4 tallas. Toque para ver cuáles.» |

«Austera» no quiere decir fría. Quiere decir que no exagera. La calidez llega por la ilustración, por sus cifras dichas con cariño y por celebrar lo que de verdad logró.

**Usted o tú.** Hoy la regla dice usted (EX-01, RNF-USA-01, `CLAUDE.md` y la guía de marca). La fundadora decidió el 11-dic pasar a tú. Ese cambio va en su propia solicitud, se prueba con dueñas y, mientras no se apruebe, ninguna pantalla lo aplica a medias. Por eso todos los ejemplos de esta brújula van en usted. [DECIDIDO 11-dic; cambio pendiente, sección 21, C1]

**Reglas del tono** [APROBADO: EX-01 a EX-04, skill `textos`, `design-taste-frontend`]:

- Hechos en vez de adjetivos: nada de «fácil», «rápido» o «sencillo» sobre el sistema.
- Sin signos de admiración.
- El botón es un verbo: «Cobrar», «Anotar un gasto».
- Ninguna frase de más de 25 palabras.
- Nunca asusta: ni la SUNAT, ni multas, ni «formalícese» (sección 7).
- La sección de reportes pasará a llamarse «Mi negocio» [DECIDIDO 11-dic: la reunión del 10-dic dijo que nadie en el mostrador dice «reportes»; cambio pendiente, sección 21, C2]. Hasta que se una C2, la pantalla dice lo que diga hoy el catálogo de textos, y nadie lo aplica a medias.

### 10.10 Accesibilidad: que nadie se quede afuera

La dueña de referencia vende en un puesto, a veces con sol de mediodía, con un teléfono modesto y la vista cansada después de doce horas. Para ella, el contraste y el tamaño no son un lujo. [APROBADO: `04-experiencia.md`, «Para quién se diseña»]

| Qué | Regla | Fuente |
|---|---|---|
| Contraste | 4,5 a 1 en el texto; 3 a 1 en bordes de controles, foco y gráficos. En los dos modos | EX-18, [WCAG 2.2 nivel AA](https://www.w3.org/TR/WCAG22/) |
| Tamaño de lo que se toca | 48 px en lo principal; nada menor de 24 por 24 | EX-18 |
| Estados | Nunca solo con color: ícono y palabra | EX-18 |
| Movimiento | Con «reducir movimiento» nada sube, baja ni se encoge, y todo se entiende | EX-17 |
| Modo | Claro de fábrica, oscuro disponible | EX-18 |
| Revisión automática | axe con las reglas `wcag2aa` y `wcag22aa` en cada componente | skill `sistema-de-diseno` |
| Letra grande del teléfono | [HIPÓTESIS] Cada pantalla se prueba con la letra más grande del teléfono, y la web con el texto al 200 % (criterio 1.4.4 de WCAG). Nada se corta ni se tapa | Propuesta de esta brújula |
| Lector de pantalla | [HIPÓTESIS] Cada control dice su nombre y su estado a TalkBack y VoiceOver | Propuesta de esta brújula |

¿Por qué el modo claro de fábrica? Porque bajo el sol, un fondo claro con tinta oscura se lee mejor en un teléfono de brillo limitado. [HIPÓTESIS: se comprueba en los pilotos]

### 10.11 Quién decide

| Qué | Quién lo propone | Quién lo aprueba | Dónde vive |
|---|---|---|---|
| La identidad: gato, paleta, letras de marca, voz | Un diseñador profesional, con la guía v5 como punto de partida | La fundadora | `marca/` |
| Las ilustraciones y la animación de las celebraciones | El ilustrador profesional | La fundadora | `marca/` (propuesta: una carpeta de ilustraciones con su licencia) |
| Las reglas de cómo se ve y se comporta | Cualquiera, en una solicitud | Un administrador del repositorio | `arquitectura/bases/04-experiencia.md` |
| Los tokens y los componentes | El equipo, con la skill `sistema-de-diseno` | Un administrador del repositorio | `paquetes/tokens` y los paquetes de interfaz |
| La dirección visual de cada pantalla | El equipo, con `design-taste-frontend` | Quien revisa la solicitud | La pantalla y su solicitud |
| Los textos | El equipo, con la skill `textos` | Quien revisa la solicitud | El catálogo de textos |
| La inspiración en otros productos | El equipo, con `estudiar-estetica`, sin copiar | No entra al repositorio con nombre ajeno | Una carpeta privada fuera del repositorio |
| Si funciona | Cinco dueñas reales por rubro, sin ayuda | Los números de la prueba (10.12) | El informe de cada piloto |

Cuando dos fuentes chocan, manda primero `arquitectura/bases/`, después `sistema-de-diseno`, después `textos` y al final `design-taste-frontend`. [APROBADO: skill `design-taste-frontend`, «Quién manda»]

**El diseñador profesional.** [DECIDIDO 11-dic: se contrata. ABIERTO: cuándo y con qué encargo]

La recomendación de esta brújula:

1. **Cuándo:** antes de que entre la tanda A de la ola 1. Así las primeras dueñas ven la vitrina, no un sistema frío.
2. **Qué se le pide:** evolución, no revolución. El gato, la paleta y las letras ya pasan las pruebas de contraste y tienen tokens. El encargo es sumar lo que falta: el sistema de ilustraciones, la paleta de ilustración, la animación de las celebraciones y la calidez de la vitrina. Si el diseñador encuentra una razón fuerte para cambiar algo de la marca, la presenta y la fundadora decide.
3. **Cuánto cuesta:** en la reunión del 10-dic se oyó de paso una cifra de unos S/ 1.500, sin cotización. [HIPÓTESIS: falta pedir al menos dos cotizaciones; contratar lo aprueba un administrador del repositorio, como dice el `CLAUDE.md`]

### 10.12 Cómo se revisa cada pantalla

Ninguna pantalla se une sin pasar esta lista. Unas cosas las revisa una máquina, otras quien revisa la solicitud y otras las dueñas. [APROBADO, salvo lo marcado como HIPÓTESIS]

| # | Qué se revisa | Quién | Fuente |
|---|---|---|---|
| 1 | La idea de la pantalla, escrita en una frase antes de construir, y la autocrítica al terminar: lo más débil, sin rodeos | Quien la hace | `design-taste-frontend` |
| 2 | Un solo botón ámbar. Una cifra por tarjeta | Máquina en `sistema/`; revisor en el monorepo | EX-10, EX-21 |
| 2b | [DECIDIDO 11-dic] Que sea bonita y cercana: la cifra principal es lo más grande de la pantalla (10.5); si es vitrina (10.4), lleva ilustración del kit y color de la marca; se compara con la pantalla de referencia | Revisor | 10.4, 10.5; decisión 18 |
| 3 | [HIPÓTESIS] La prueba del vistazo: se muestra cinco segundos a alguien sin contexto. ¿Dice para qué sirve y cuál es el número importante? | Revisor | Propuesta de esta brújula |
| 4 | Capturas en el teléfono de referencia: claro y oscuro, con foco, al presionar y con «reducir movimiento» | Quien la hace | `design-taste-frontend`, `sistema-de-diseno` |
| 5 | Peso del JavaScript y respuesta a un toque | Máquina | EX-20 |
| 6 | Contraste de cada pareja de colores y revisión de accesibilidad | Máquina | EX-18, axe |
| 7 | Ningún valor escrito a mano: color, tamaño, tiempo | Máquina | EX-17 |
| 8 | Textos del catálogo, de 25 palabras o menos, sin el punto medio como separador, en el trato vigente | Máquina | EX-02, EX-19 |
| 9 | [HIPÓTESIS] La ilustración sale del kit, sin texto dentro, y no tapa ninguna acción | Revisor | 10.8 |
| 10 | [HIPÓTESIS] Si celebra, celebra un hecho único y no demora la siguiente venta | Revisor | 10.7 |
| 11 | [DECIDIDO 11-dic] El consejero: ¿la pantalla enseña algo con sus cifras en soles, en el momento en que puede actuar? | Revisor | Sección 7, decisión 6 |
| 12 | En lo que ella muestra a otros, su marca va primero | Revisor | Guía de marca, sección 9 |
| 13 | Cinco personas reales por rubro hacen la tarea sin ayuda; meta, 9 de cada 10 | Las dueñas | `04-experiencia.md`, «Cómo se comprueba» |
| 14 | Si alguien se equivoca, se corrige la pantalla, no a la persona | Equipo | RNF-USA-02 |

Y una pregunta de cierre, la de la sección 20: **¿a qué ventaja suma esta pantalla?** Si no suma a ninguna, se discute antes de construirla.

Lo que una máquina todavía no revisa en el monorepo nuevo: que cada tarjeta tenga una sola cifra (EX-21). Hasta que el catálogo tenga su pieza de cifra, la cuenta a ojo quien revisa. [APROBADO: `design-taste-frontend`, «Cómo se revisa EX-21»]

### 10.13 Choques que esta sección pide resolver a la vista

Cada fila va en su propia solicitud, como dice la regla 7 del `CLAUDE.md`. Ninguna se aplica antes de aprobarse.

| # | Lo que dice hoy la regla | Lo que pide la decisión del 11-dic | Propuesta | Qué se cambia |
|---|---|---|---|---|
| 1 | EX-17: en las pantallas del sistema nada se mueve más de 200 ms, sin excepción | Animaciones ligeras que celebran hitos. RF-CST-03, ya aprobado, también las pide | Sumar a EX-17 una segunda excepción, «la celebración de un hito», con las condiciones de la que ya existe para páginas públicas: se detiene fuera de la vista, queda quieta con «reducir movimiento», la pantalla sale igual si no carga, y además no tapa ni demora ninguna acción | EX-17 y sus pruebas en `sistema/`; la guía de marca, sección 8. Va en C17 (sección 21) |
| 2 | `design-taste-frontend`: «una cifra nunca es más grande que el título de la pantalla» | Números grandes que sobresalen | La cifra principal de la pantalla, una sola, puede ser lo más grande. Las demás siguen la regla | La skill `design-taste-frontend`. Va en C18 |
| 3 | Guía de marca: voz «austera» y seis partes neutras de cada diez | Una interfaz amigable y colorida | Las dos capas de 10.4: el mostrador sigue sobrio; la vitrina lleva color e ilustración | `04-experiencia.md` (una regla nueva para la vitrina) y la guía de marca. Va en C19 |
| 4 | G4 de `propuestas/fase-0.md` (por aprobar): se celebra con texto, sin animaciones que demoren | Animaciones que celebran | Ya lo resolvió RF-CST-03: siempre texto e ícono; animación solo en hitos raros. G4 se ajusta a ese texto | `propuestas/fase-0.md`. Va con C10 |
| 5 | EX-01, RNF-USA-01, `CLAUDE.md` y la guía de marca: «tratamos de usted, siempre» | Trato de tú | Su propia solicitud, probada con dueñas antes de la tanda A. Como todo texto vive en el catálogo (EX-19), cambiarlo es cambiar datos, no pantallas | Todas las fuentes que lista C1 (sección 21), a la vez |
| 6 | La maqueta del Básico y los títulos de RF-REP dicen «Reportes» | «Mi negocio» | La pantalla se llama «Mi negocio». Los códigos RF-REP no se renombran: son internos | `prototipos/basico/PLAN.md`, el catálogo de textos. Va en C2 |
| 7 | `design-taste-frontend`: un solo juego de íconos de línea, nunca a color, con Lucide | Íconos propios, amables y conocidos, que no parezcan de cualquier app | Dos familias: la barra (contorno que se llena al elegir) y los accesos del inicio (llenos y a color sobre un cuadrado blanco), en `marca/taller/iconos.md` | La skill `design-taste-frontend` y su `references/medidas.md`. Va en C24 |

---

Anterior: [9. Aprender de miles de negocios](09-aprender-miles-negocios.md) | [Índice](LEEME.md) | Siguiente: [11. El producto por olas](11-producto-olas.md)
