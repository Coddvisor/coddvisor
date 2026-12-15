# La brújula de Coddvisor

[Índice](LEEME.md)

## 7. Principios de producto

Las bases (`arquitectura/bases/`) dicen **cómo** se construye: la base de datos, los módulos, las reglas de experiencia. Estos principios dicen **qué decide el producto** cuando hay que elegir entre dos diseños. No reemplazan a las bases. Si un principio choca con una base o un requerimiento, se señala y se cambia a la vista, en su propia solicitud (regla 7 del `CLAUDE.md`). Nunca se salta.

Cada principio trae cinco partes: la regla, el porqué, un ejemplo de pantalla, qué se rompe sin él y su estado con sus referencias.

Una nota de forma que vale para todos los ejemplos: las pantallas tratan a la dueña de **usted**, porque eso dice hoy EX-01. La fundadora decidió el 11-dic pasar a **tú**, pero ese cambio va en su propia solicitud y se prueba con dueñas (sección 21, C1). Hasta entonces, nadie lo aplica a medias. Los importes de pantalla van como pide EX-19 («S/ 1,240.00»); el texto de esta brújula usa la coma decimal del español.

### 7.1 Control primero

**La regla.** Cuando dos diseños compiten, gana el que ayuda a la dueña a saber cuánto gana. Toda pantalla que muestra dinero responde, en lo posible, a la pregunta «¿y cuánto me quedó?».

**Por qué.** La misión es el control (sección 3). La libertad y el tiempo con la familia son el porqué emocional, y la equidad es el impacto, pero todo eso llega **por** el control. Una dueña que no sabe si gana no puede decidir si sube un precio, si contrata a alguien o si cierra un domingo. Es como manejar un mototaxi sin saber cuánta gasolina queda.

**Ejemplo de pantalla.** Al anotar un gasto, el sistema no se queda en «Guardado». Dice qué le hace a su ganancia:

```
Gasto anotado: luz del local, S/ 85.00

Su ganancia de este mes va en S/ 1,415.00.
Con este gasto, baja a S/ 1,330.00.
```

**Qué se rompe sin él.** Las pantallas se llenan de funciones que «estaría bueno tener» y la cifra principal queda escondida tres toques adentro. El producto parece completo y la dueña sigue sin saber cuánto gana. El indicador principal de impacto, «meses cerrados sabiendo cuánto ganó», no sube.

**Estado.** [DECIDIDO 11-dic] Ya construido en parte: la ganancia del día al cerrar (RF-REP-06, RF-CAJ-04) y la del mes (RF-REP-09). [APROBADO]

### 7.2 El consejero en toda pantalla

**La regla.** Cada pantalla enseña algo con las cifras de la dueña, en soles, en el momento en que puede actuar: al cerrar el día, cuando algo se acaba, cuando vence un fiado. Una regla simple por vez. Como máximo un aviso al día, con el tope como dato configurable, y cada tipo de consejo se puede silenciar. Lo de impuestos va con fecha, fuente y «Revíselo con su contador».

**Por qué.** El nombre de la empresa es la promesa: *advisor*, consejero. Y la evidencia dice qué consejo funciona:

- En el Perú, un recordatorio que nombraba la meta propia de la persona subió el ahorro 16 %; el genérico no movió nada (Karlan y otros, NBER w16205).
- Una regla simple («separe la plata del negocio de la de la casa») rinde más que un curso de contabilidad (Drexler, Fischer y Schoar, 2014).
- Los consejos sueltos por mensaje de texto se apagan: en Kenia, a los 12 meses ya no había efecto (resumen de CEGA en `v-enganche.md`).
- Repetir con ritmo fijo sostiene el efecto; sin repetir, se apaga en unas dos semanas (Allcott y Rogers, 2014, *AER*: https://www.nber.org/papers/w18492).

El consejero no es un asistente que habla. Es una forma de diseñar cada pantalla. Como la vendedora con experiencia que, mientras empaca, le dice a la nueva «esa blusa se va rápido, pide más antes del viernes».

**Ejemplo de pantalla.** Cuando una prenda se está acabando, en plena campaña:

```
Quedan 2 blusas negras talla M.
La semana pasada vendió 9.
Si no repone, se le acaban el jueves.
[Anotar pedido al proveedor]        [No avisar más de esto]
```

Y un consejo de impuestos, con su fuente:

```
Este mes lleva S/ 6,900.00 en ventas.
El tope del Nuevo RUS es S/ 8,000.00 al mes.
Fuente: SUNAT, Nuevo RUS. Revisado el 11/12/2026.
Revíselo con su contador.
[Ver cómo va mi régimen]
```

(La fecha de vigencia del ejemplo es ilustrativa: en pantalla sale del dato legal con su norma y su fecha, nunca de un texto fijo.)

**Qué se rompe sin él.** Coddvisor se vuelve un cuaderno digital: guarda, pero no ayuda. Y si se hace mal, con avisos todos los días, la dueña los silencia todos y perdemos el canal para siempre.

**Estado.** [DECIDIDO 11-dic] Se apoya en reglas [APROBADO]: EX-14 (una pantalla vacía enseña), EX-15 (un pendiente es una decisión de un toque, con su cifra en soles), RF-CST-06 (topes de avisos por día y por semana, cada tipo se apaga). No existe todavía un requerimiento del consejero como tal: hay que escribirlo (sección 21).

### 7.3 Se entiende sin nadie que explique

**La regla.** Si una persona que nunca usó un sistema no completa una tarea sola, la pantalla está mal. No la persona.

**Por qué.** La dueña tiene en promedio unos 46 años y secundaria (`propuestas/fase-0.md`). En el comercio, el 73,6 % de los negocios los dirigen mujeres (ComexPerú con la ENAHO 2024, en `propuestas/fase-0-evidencia.md`). No tiene a quién preguntar a las nueve de la noche, cuando cierra. Si se equivoca, siente que «esto no es para ella» y vuelve al cuaderno. El error es del diseño, nunca de la persona.

**Ejemplo de pantalla.** La primera vez que entra a la lista de gastos, vacía, la pantalla no dice «No hay registros». Enseña:

```
Aquí anota lo que gasta para que su negocio funcione:
luz, alquiler, bolsas, pasajes.
La mercadería que compra para vender va aparte, en Compras.
[Anotar mi primer gasto]
```

**Qué se rompe sin él.** Las llamadas de ayuda crecen con cada negocio nuevo, y el plan gratis se vuelve impagable (sección 13). Además, la dueña con miedo a equivocarse no vuelve.

**Estado.** [APROBADO: principio 1 de `bases/01-principios.md`; EX-01 a EX-14; la meta de 9 de cada 10 tareas completadas sin ayuda, en «Cómo se comprueba» de `bases/04-experiencia.md`] Gastos y compras de mercadería separados, con una línea que explica la diferencia [DECIDIDO 11-dic; APROBADO: RF-CAJ-08].

### 7.4 Bonito, cercano y rápido; nunca roto

**La regla.** Coddvisor tiene que ser lindo de usar. Amigable, con color, con ilustraciones cercanas de emprendedoras y emprendedores peruanos, con números grandes que sobresalen y con animaciones ligeras que celebran los hitos. Pero todo eso vive dentro del presupuesto de velocidad, y nada de eso se paga con algo que se rompa.

La fundadora corrigió el 11-dic una idea anterior del equipo, «feo sí, roto no». Su corrección: **la estética también es muy importante**. «Todo entra por los ojos.» [DECIDIDO 11-dic]

**Por qué.** Hay tres razones, y las tres son del negocio, no de gusto:

1. **La dueña tiene miedo a equivocarse.** Una pantalla gris, densa y llena de tablas le dice «esto es para el contador». Una pantalla clara, con color y una ilustración de alguien como ella, le dice «esto es para usted». Antes de leer una sola palabra, ya decidió si se queda.
2. **La belleza es una promesa de cuidado.** Una tienda de ropa con la vitrina ordenada y bien iluminada vende más que la misma ropa amontonada. No porque la ropa cambie, sino porque la clienta siente que ahí la cuidan. Una pantalla cuidada hace lo mismo: construye la confianza que es nuestra ventaja 3.
3. **Lo bonito se comparte.** El catálogo público que la dueña manda por WhatsApp lleva la marca a cada clienta. Si se ve pobre, la dueña no lo manda. Si se ve lindo, lo manda con orgullo.

Y por qué **rápido y nunca roto** pesan igual que bonito, y por qué lo bonito no se recorta primero (10.2): una pantalla linda que tarda tres segundos en el teléfono de la dueña es una pantalla fea. Una animación preciosa que traba la caja en plena campaña de diciembre es una traición.

**Qué significa en la práctica:**

| Lo que pide la estética | Cómo se cumple sin romper nada | Referencia |
|---|---|---|
| Color y calidez | Colores con nombre, desde `paquetes/tokens`; nunca un color escrito a mano | EX-17 [APROBADO] |
| Números grandes que sobresalen | Una cifra por tarjeta, que se lee de un vistazo; se resalta primero con peso de letra | EX-21, EX-17 [APROBADO] |
| Ilustraciones cercanas (emprendedores peruanos) | Hechas por un ilustrador profesional, livianas, que no bloquean la carga | [DECIDIDO 11-dic] |
| Identidad de marca | Con un diseñador profesional; la IA no reemplaza al ilustrador | [DECIDIDO 11-dic] |
| Animaciones que celebran | Solo en hitos que pasan pocas veces, dentro de la app, sin conexión y respetando «reducir movimiento» | RF-CST-03 [APROBADO] |
| Microinteracciones (presionar, abrir) | Tiempos con nombre, 200 ms como máximo, solo forma, opacidad y color | EX-17 [APROBADO] |
| Que sea fácil de leer y tocar | Contraste AA, objetivos de 48 px para lo principal, nunca solo color | EX-18 [APROBADO] |
| Que sea rápido | 200 ms por toque, unos 300 KiB de JavaScript por pantalla, en un Galaxy A16 o A07 con red lenta | EX-20 [APROBADO] |
| Un mismo diseño en todas partes | Un componente, un diseño: las pantallas llaman componentes del catálogo | `CLAUDE.md`, monorepo nuevo [APROBADO] |

**Lo que nunca se recorta por velocidad ni por belleza** [DECIDIDO 11-dic]:

1. Que un negocio no vea a otro (RNF-SEG-01).
2. Que nada se borre (principio 5).
3. Que una venta ocurra entera o no ocurra, y que repetirla no la duplique (`op_id`, principios 6 y 7).
4. El dinero exacto, sin redondeos que pierdan céntimos (`paquetes/nucleo`).
5. Los datos personales (Ley 29733; RNF-PRI-01 a RNF-PRI-05).

**Ejemplo de pantalla.** Cuando cumple su semana del negocio por primera vez (un hito que pasa pocas veces):

```
[ilustración: una dueña detrás de su mostrador, sonriendo]

Semana cumplida
Anotó 5 de sus 6 días.
Esta semana vendió S/ 6,420.00.

[Ver mi semana]
```

Con «reducir movimiento» encendido, la misma pantalla sale con su frase y su ícono, sin animación (RF-CST-03). Y la semana siguiente, cuando la cumple otra vez, ya no hay fiesta: una frase corta y un ícono. La celebración que se repite cada semana deja de ser celebración y se vuelve ruido.

**Qué se rompe sin él.** Sin estética: la dueña no se queda lo suficiente para descubrir el valor, y la marca nace pareciendo un trámite. Sin velocidad: el cuaderno gana (sección 5.2). Sin «nunca roto»: se pierde la confianza, que no se recupera.

**Estado.** [DECIDIDO 11-dic] sobre reglas [APROBADO] EX-17, EX-18, EX-20, EX-21 y RF-CST-03. Skills obligatorias para toda pantalla: `sistema-de-diseno`, `design-taste-frontend` y `estudiar-estetica` (regla 8 del `CLAUDE.md`).

**Una tensión que hay que resolver a la vista.** EX-17 dice que en las pantallas del sistema «nada pasa de 200 ms», sin excepción, y solo permite escenas más largas en páginas públicas. RF-CST-03, en cambio, ya prevé «la animación para los hitos que pasan pocas veces». La celebración que pide la fundadora necesita una excepción escrita en EX-17. Sus condiciones son las de la excepción de las páginas públicas. No pide nada a la persona ni bloquea ningún botón. Se detiene si no se ve, respeta «reducir movimiento» y la pantalla funciona igual si no carga. [ABIERTO: recomendación, cambiar EX-17 en su propia solicitud; sección 21, C17]

### 7.5 Nada premia anotar más

**La regla.** Ningún premio, logro, mensaje, plan, precio ni beneficio depende de **cuánto** anota la dueña. Se reconoce la constancia (anotar con honestidad), nunca la cantidad. Sin «racha», sin «puntos», sin «nivel», sin contador de semanas seguidas.

**Por qué.** Porque un premio por cantidad se cumple inventando. Si «registró 50 ventas» da un logro, alguien anotará 50 ventas de S/ 0,10. Y entonces:

- el historial comprobado, que es nuestro foso, se llena de mentiras (sección 6.2);
- las comparaciones con otros negocios se vuelven ruido;
- y la dueña deja de confiar en sus propias cifras.

Además, en un negocio hay días sin ventas que no son culpa de nadie: lluvia, enfermedad, feriado. Una racha diaria castiga justo esos días. La evidencia lo respalda: una racha rota baja el uso siguiente, sobre todo en quien se culpa (Silverman y Barasch, 2023, resumido en `v-enganche.md`). Y quitar el lugar en una lista subió las ventas 11 % en un ensayo de tres años (Barankay, https://repository.upenn.edu/bepp_papers/75).

La recompensa de verdad es ver su plata. Como la yapa: no se da por comprar más veces, se da por ser buena clienta.

**Ejemplo de pantalla.** El «día confirmado», aprobado por la fundadora el 11-dic. Al ver su resumen del día, responde una pregunta honesta. Las tres respuestas valen igual:

```
¿Anotó todo lo que vendió hoy?

[Sí, todo]   [Me faltó anotar]   [Hoy no vendí]
```

Y la semana se ve así, sin culpa:

```
Esta semana lleva 4 de 5 días. Con 1 más cumple su semana.
```

```
Esta semana confirmó 2 de sus 6 días. El lunes empieza otra.
```

Nunca:

```
¡No pierda su racha!       ← prohibido
Lleva 12 días seguidos     ← prohibido
Subió al nivel Plata       ← prohibido
```

**Qué se rompe sin él.** El foso se envenena desde adentro. Y la dueña que tuvo una semana mala por enfermedad siente que el sistema la castiga, justo cuando más necesita volver.

**Estado.** [APROBADO: RF-CST-03 (semana por sede, sin racha, puntos ni nivel), RF-CST-07 (sin puestos entre vendedores), RF-CST-08 (medidas de alerta contra ventas mínimas seguidas)] [DECIDIDO 11-dic: el día confirmado, diseño de `e-critica.md` sección C]. 

**Un cambio a la vista.** RF-CST-02 dice hoy que, en un negocio sin caja, un día cuenta «si se registró al menos una venta». Eso premia, sin querer, inventar una venta en un día flojo. El día confirmado lo mejora: un día sin ventas, confirmado con «Hoy no vendí», cuenta igual. Es un cambio propuesto a RF-CST-02, en su propia solicitud, junto con G2 de `propuestas/fase-0.md` (sección 21). [DECIDIDO 11-dic; pendiente de su solicitud]

### 7.6 Aprender de miles, con permiso y sin frenar nada

**La regla.** Se mide el uso desde el primer día, en dos niveles:

1. **Conteos sin persona**: qué módulo, qué acción, qué día, qué rubro, qué región. No identifican a nadie y quedan fuera de la ley de datos personales. Desde la ola 1.
2. **Recorridos por cuenta**, con un identificador seudónimo (un código que no es su nombre), nombrados en el aviso de privacidad. La persona puede apagarlos. A los 90 días se reducen a conteos.

Prohibido grabar la pantalla o capturar el texto de los campos. Los eventos viajan en lotes, nunca frenan la app y nunca van a la base de los negocios. El servicio de errores (Sentry) se declara y se configura sin datos personales.

**Por qué.** Es la ventaja 2. Sin medir, no sabemos qué consejo sirve, qué pantalla traba y qué función nadie usa. Decidimos por opinión, y la opinión del equipo no es la de la dueña. Pero medir mal rompe la ventaja 3, la confianza: una dueña que se entera de que «graban lo que escribe» no vuelve.

**Ejemplo de pantalla.** En la configuración de privacidad, escrito como habla ella:

```
Cómo usamos lo que usted hace en Coddvisor

Contamos qué pantallas se usan más, sin saber quién es usted.
Así sabemos qué mejorar.

También podemos ver el recorrido de su cuenta, con un código
en vez de su nombre, para encontrar dónde se traba la gente.
A los 90 días quitamos el código y solo quedan sumas sin su nombre.

Nunca vemos lo que usted escribe ni grabamos su pantalla.

Recorrido de mi cuenta        [Encendido]
```

**Qué se rompe sin él.** Sin medición: el equipo diseña a ciegas y la competencia con más dinero nos alcanza. Con medición invasiva: una sola noticia de «graban a las dueñas» destruye la marca.

**Estado.** [DECIDIDO 11-dic] Hoy no existe requerimiento de medición de uso. Hay que escribirlo, con su prueba, antes de la ola 1 (sección 21). Detalle en la sección 9.

### 7.7 Comparación privada, con mínimo, y primero contra sí misma

**La regla.** Coddvisor compara a la dueña con otros negocios **solo** así:

- en privado, sin lista de posiciones;
- con negocios parecidos: mismo rubro y misma zona, según la división territorial del país;
- con un mínimo de 10 negocios por grupo comparado, y ninguno que pese más del 50 %;
- solo con semanas o meses cerrados;
- solo porcentajes redondeados, nunca montos, precios, nombres ni el horario de un negocio;
- primero contra sí misma; si su mes bajó, **solo** contra sí misma;
- solo para quien acepta compartir: quien comparte, recibe;
- lanzada con una prueba al azar.

Lo que se muestra son **prácticas** con su cifra, no rankings. Se dice «las que crecen suelen…», nunca «haga X y crecerá». Ninguna práctica se cumple anotando más. Todo mínimo y todo umbral es un dato.

**Por qué.** La reunión del 10-dic propuso aprovechar que «el peruano es picón». Hay algo de verdad: en Maputo, mostrar a vendedores chicos una lista anónima de su rubro hizo que los de abajo vendieran más (Seither, resumido por el Banco Mundial: https://blogs.worldbank.org/en/impactevaluations/learning-other-firms-entrepreneur-never-meets). Pero la misma evidencia advierte:

- Saber su lugar en una lista bajó el desempeño de quien iba abajo, porque se aleja para no enterarse (Ashraf, Bandiera y Lee, 2014).
- Decir solo el promedio hace empeorar a quien ya iba bien, salvo que se sume una señal de aprobación (Schultz y otros, 2007).
- Con pocos negocios, «la zona creció 10 %» puede ser una sola tienda. Y poca información combinada identifica a una persona (Sweeney, 2000). Los ingresos son un dato sensible (Ley 29733, art. 2.5).

Es como el chisme de mercado: «a la de al lado le va bien» motiva un rato y después duele. Lo útil es «las que venden bien suelen reponer los lunes».

**Ejemplo de pantalla.** Primero contra sí misma, con una cifra y un paso:

```
6 de cada 10 prendas que vendió tenían su costo.
En su zona, las tiendas que crecen suelen tener casi todas.
[Poner costo a las 4 que más vendió]      ¿De dónde sale esto?
```

Y cuando no hay suficientes negocios:

```
Todavía no hay suficientes tiendas parecidas en su zona
para comparar. Mientras tanto, así va usted frente a su mes pasado.
```

**Qué se rompe sin él.** Una dueña reconoce a su vecina en una cifra «anónima», y la confianza de todas se acaba. O la que va peor se siente humillada y deja de anotar. Además, comparar precios entre competidores de una misma zona puede chocar con la libre competencia (sección 17).

**Estado.** [DECIDIDO 11-dic: reglas de la comparación y catálogo inicial de 10 prácticas, `e-critica.md` sección D] [APROBADO: la comparación consigo misma, EX-21 y RF-REP-04; PROPUESTA: nada de tablas de posiciones, `propuestas/comunidad.md` y `propuestas/camino-de-crecimiento.md`]. Hoy no hay requerimiento de comparaciones con otros negocios: hay que escribirlo.

### 7.8 Todas las funciones en todos los planes; se limita la intensidad

**La regla.** Los cuatro planes traen **todas** las funciones, visibles y usables. Lo que cambia entre planes es la intensidad: cuántas cajas abiertas a la vez, cuántas sedes, cuántos integrantes con acceso propio, cuántos comprobantes, cuántas preguntas a la IA, cuántos WhatsApp que envía el sistema y cuánta atención de una persona. Los contadores están siempre a la vista. Historial, reportes y exportar no tienen límite en ningún plan.

**Por qué.** La tesis de la fundadora: «nunca cortarle las alas a quien quiere probar; limitar la intensidad, no la función». Una dueña que nunca pudo ver la función de stock no sabe que la necesita. Una que la usó con una sede y ahora abre la segunda sí sabe por qué pagar. Como en la feria: la vendedora deja probar la fruta a todas. Cobra por el kilo, no por probar.

Además, limitar por intensidad cobra a quien de verdad usa más: quien tiene cuatro cajas abiertas en diciembre tiene un negocio que puede pagar. Quien tiene una caja todavía no.

**Ejemplo de pantalla.** En la lista de integrantes del plan Básico:

```
Integrantes con acceso propio: 2 de 3

[Agregar integrante]
```

Al intentar crear el cuarto:

```
Su plan permite 3 integrantes con acceso propio.
Puede probar el plan Emprende 30 días sin costo,
que permite hasta 5. Lo que ya tiene sigue igual.

[Probar 30 días]        [Ahora no]
```

Y el pase de temporada, para la campaña de diciembre:

```
¿Viene la campaña?
Una vez al año puede usar 30 días el plan siguiente sin costo.
Por ejemplo, para abrir una segunda caja en diciembre.
[Usar mi pase de temporada]
```

**Qué se rompe sin él.** Si se esconden funciones por plan, la dueña gratis nunca descubre el valor y nunca paga. Y el producto se divide en versiones que el equipo tiene que mantener por separado.

**Estado.** [DECIDIDO 11-dic, como hipótesis para pilotos] Se apoya en [APROBADO] RF-PLA-01 (el plan es un dato aparte) y RF-PLA-02 (los derechos y precios son datos; el programa nunca pregunta el nombre del plan).

**Un choque que se cambia a la vista.** `bases/07-primer-alcance.md` dice hoy, por decisión del 10-dic, que «lo de la ola 6 en adelante es de los planes pagados», y la ola 6 lleva funciones como varias cajas en una sede o el tope de descuento por rol. La decisión del 11-dic lo cambia: las olas siguen ordenando **cuándo se construye** cada cosa, pero ya no **qué plan la trae**. Hay que cambiar esa base y los nombres de los planes (Gratis o Básico) en su propia solicitud (sección 21). Hasta entonces, ninguna sesión esconde una función por plan ni la libera por su cuenta.

### 7.9 El precio nunca depende de lo que la dueña anota

**La regla.** Las ventas, los gastos o la cantidad de ventas anotadas nunca cambian el precio ni consumen una cuota. El régimen tributario tampoco cambia el precio. Sus números solo pueden proponerle un plan **más barato**, nunca uno más caro.

**Por qué.** Si anotar más le sube el precio, la dueña aprende a anotar menos. Un escalón de precio en S/ 8.000 de ventas anotadas premiaría esconder S/ 101 para ahorrarse S/ 49,90. Ese amontonamiento justo debajo de un tope ya existe con los impuestos (BID, documento de trabajo 970; Kleven y Waseem, 2013). Además rompería el medidor del régimen y el historial, no se puede comprobar (efectivo, Yape) y se siente como otra SUNAT.

Lo que se adopta es el **objetivo** de la fundadora: «paga quien genera más». Cambia el instrumento. Se mide con la salida del Nuevo RUS en el padrón de la SUNAT, porque quien pasa el tope está obligado por ley a salir. Y se suma la intensidad de operación. [DECIDIDO 11-dic]

**Ejemplo de pantalla.** Cuando sus números muestran que usa menos de lo que paga:

```
En los últimos 3 meses usó como máximo 1 caja y 2 integrantes.
El plan Básico le alcanza y cuesta S/ 0.00.
¿Quiere cambiarse? Sus datos siguen igual.
[Cambiar al plan Básico]     [Seguir en Emprende]
```

Nunca existe la pantalla contraria («Vendió mucho este mes: su plan sube»).

**Qué se rompe sin él.** El historial se vuelve falso (la dueña esconde ventas), el medidor del régimen deja de servir, y la marca queda pegada a «otro cobrador más».

**Estado.** [DECIDIDO 11-dic] Hay que escribir la regla en RF-PLA con su prueba (sección 21). Se apoya en [APROBADO] RF-PLA-01: cambiar de régimen no cambia el plan.

### 7.10 Nunca se corta una venta

**La regla.** Ningún límite detiene una venta ni un comprobante. El límite de un plan se aplica al **crear** algo nuevo, nunca al **operar** lo que ya existe. Lo que existe sigue vendiendo. Lo vendido sin internet siempre sube. El medidor del régimen avisa, nunca bloquea. Si el sistema dice que no hay stock y la prenda está en la mano, se vende igual, con su aviso. Solo la IA y los WhatsApp del sistema tienen tope duro, porque esperar no detiene ninguna venta.

**Por qué.** La venta es el momento sagrado del negocio. Una clienta con la plata en la mano no espera a que la dueña «suba de plan» o «regularice su stock». Si Coddvisor corta una venta una sola vez, la dueña vuelve al cuaderno para siempre, y con razón: el cuaderno nunca le dijo «no».

**Ejemplo de pantalla.** La dueña vende una prenda que el sistema marca sin stock:

```
El sistema decía que no quedaban casacas azules talla L.
La venta se guardó igual.
[Revisar el stock de esta casaca]
```

Y la caja sin internet:

```
Sin internet. Sus ventas se guardan en este teléfono
y suben solas cuando vuelva la señal.
```

**Qué se rompe sin él.** La confianza, de una sola vez. Y el historial: la venta cortada se anota en el cuaderno y ya no está en Coddvisor.

**Estado.** [APROBADO: RF-PLA-02 (se deja abrir y se avisa), RF-TRI-07 (el medidor nunca bloquea), RF-CAT-10 (vender lo que el sistema dice que no hay), RNF-DIS-01 (sin conexión hasta 72 horas), RF-VEN-09] [DECIDIDO 11-dic: el límite se aplica al crear, nunca al operar].

Una precisión que hay que alinear: RF-PLA-02 dice que, si una tienda pasa el cupo de cajas, «se deja abrir y se avisa». La decisión del 11-dic dice que el límite se aplica al crear, con 30 días de prueba del plan siguiente. Las dos protegen la venta; falta escribir en RF-PLA cuál de las dos manda al abrir una caja más de las que trae el plan. [ABIERTO: recomendación, dejar abrir la caja (operar nunca se corta) y ofrecer en ese momento los 30 días de prueba]

### 7.11 Nunca asustar; el Estado, por detrás

**La regla.** Ningún texto usa el miedo: ni a la SUNAT, ni a perder algo, ni a una multa. No se dice «formalícese»: se dice «sepa cuánto gana». En pantalla no aparece ningún logo del Estado, y ningún dato de un negocio va al Estado.

**Por qué.** El miedo no mueve a esta dueña. Ocho de cada diez no se formalizan porque «no es necesario» o «soy muy chica»; el impuesto lo nombra el 2 % al 5 %, y el trámite, el 1,2 % (`propuestas/fase-0-evidencia.md`). Lo que la mueve es un beneficio concreto y cercano, como su primera boleta o saber que puede dar trabajo con sueldo de ley.

Además, un negocio informal que ve un logo del Estado en la app piensa que lo están vigilando. «Se espantan», se dijo en la reunión del 10-dic. Una sola sospecha vacía el producto.

La reunión del 10-dic propuso usar el miedo como gancho, al estilo de los videos de contadores que asustan. Queda descartado. [DECIDIDO 11-dic]

**Ejemplo de pantalla.** Cuando se acerca al tope del Nuevo RUS:

```
Va muy bien este año.
Sus ventas ya suman S/ 84,000.00 de S/ 96,000.00,
el tope anual del Nuevo RUS.
Si lo pasa, le toca otro régimen. Le explicamos qué cambia.
[Ver qué cambia]
```

Nunca:

```
¡Cuidado! La SUNAT podría multarlo.    ← prohibido
```

**Qué se rompe sin él.** Coddvisor se vuelve, en la cabeza de la dueña, un brazo de la SUNAT. La base gratis, que es la puerta de todo el embudo, no entra.

**Estado.** [DECIDIDO 11-dic] Se apoya en [APROBADO]: RF-CST-06 (ningún aviso dice «perder», «racha» ni «última oportunidad»), RF-TRI-05 y RF-TRI-07 (se avisa, nunca se bloquea), y la regla del camino de crecimiento: el Estado va por detrás y no aparece en pantalla. Tampoco se enseña a repartir el negocio entre familiares para quedar bajo el tope: puede ser fraccionamiento indebido (D. Leg. 937). [PROPUESTA: `propuestas/camino-de-crecimiento.md`]

### 7.12 Los datos son suyos

**La regla.** Los datos del negocio son de la dueña. Se los lleva cuando quiere. Lo que Coddvisor comparte es anónimo y en grupos con mínimo. A un banco o una caja solo va lo que ella firma, cada vez, a la entidad supervisada que ella elige. Coddvisor no presta, no da puntajes, no envía datos en lote y nunca vende datos.

**Por qué.** Los ingresos de una persona son un dato sensible por ley (Ley 29733, art. 2.5). Juntar y vender información de deudas para evaluar a terceros es lo que hacen las centrales de riesgo, que tienen su propia ley (Ley 27489). Y, sobre todo, la confianza es nuestra ventaja 3: sin ella no hay historial, y sin historial no hay foso.

Es como la libreta del fiado de la bodeguera. Nadie más la lee. Si un día la vecina se entera de que la bodeguera le mostró su deuda a otro, no vuelve a fiar ahí.

**Ejemplo de pantalla.** Cuando la dueña pide su constancia de ventas para una caja municipal:

```
Constancia de ventas anotadas
Del 01/06/2026 al 30/11/2026.

¿A quién se la envía?
[Elegir entidad]

Solo esta entidad la recibirá, y solo esta vez.
Antes de enviar, usted la revisa y la firma.
[Revisar y firmar]
```

**Qué se rompe sin él.** Una filtración o un uso no consentido acaba con la confianza de todas las dueñas a la vez. Y Coddvisor podría quedar tratado como central de riesgos, con obligaciones que no puede cumplir.

**Estado.** [DECIDIDO 11-dic: la promesa y la constancia que ella pide] [APROBADO: D34 (finanzas por socios), RNF-SEG-01, RNF-PRI-01 a RNF-PRI-05, RF-DAT-03 (la tienda que se va recibe todos sus datos)]. No se promete crédito en ningún texto hasta tener un aliado firmado.

### 7.13 Nada fijo en el código

**La regla.** Lo que puede variar por cliente, país, rubro, plan, fecha o marca es un dato con dueño, vigencia y versión. Nunca «si el país es Perú», nunca «si el plan es Pro», nunca una tasa, un tope, un color, un texto o un id escrito a mano. Esto incluye todo lo de esta brújula que tiene un número: el tope de avisos por día, el mínimo de 10 negocios para comparar, los días de prueba, los topes de cada plan, los topes del Nuevo RUS.

**Por qué.** Porque todo eso va a cambiar. El tope del Nuevo RUS cambia por ley. El precio cambia con los pilotos. El mínimo para comparar se ajusta cuando se mida. Y un segundo país trae otras reglas. Si cada cambio pide programar, el equipo pasa el año cambiando números en vez de mejorar el producto. Es como una tienda que imprime los precios en la pared: cada campaña tiene que volver a pintar.

**Ejemplo de pantalla.** La dueña no ve este principio: ve que el sistema ya sabe la regla nueva el día que cambia.

```
Desde el 01/01/2027 cambió la UIT, el valor con que
el Estado fija los topes. Las cuentas de su régimen
ya usan el valor nuevo.
Fuente: decreto supremo del MEF.
[Ver qué cambió]
```

(El texto exacto y la norma salen del dato legal con su fecha. Este ejemplo es ilustrativo.)

**Qué se rompe sin él.** Un tope legal desactualizado da un aviso falso, y un aviso falso sobre impuestos destruye la confianza. Además, cada número fijo en el código es una deuda que se paga con cada país, cada plan y cada ley nueva.

**Estado.** [APROBADO: principio 2 de `bases/01-principios.md`; `bases/03-nada-fijo-en-el-codigo.md`; regla 2 del `CLAUDE.md`; RF-PLA-02] [DECIDIDO 11-dic: los topes tributarios como datos con norma y fecha, nunca en soles fijos].

### 7.14 Lo gratis también se paga: cuente la yapa

**La regla.** Toda función que llega al plan Básico dice cuánto cuesta atender a un negocio gratis al mes: servidor, IA, WhatsApp, persona que ayuda. Se diseña para que ese costo sea bajo sin quitar la función: se limita la intensidad, se usan modelos chicos, se agrupan mensajes.

**Por qué.** Coddvisor no tiene anuncios ni vende datos. La yapa que recibe la dueña gratis la pagan las que pagan. Cada negocio gratis cuesta cerca de S/ 1 al mes [HIPÓTESIS: estimación del 11-dic, por medir en pilotos]. Con 100 negocios y 5 que pagan, entran unos S/ 245. Si los 95 gratis cuestan S/ 1 cada uno, son S/ 95: sano. Si cuestan S/ 3, son S/ 285: pérdida. Y entonces crecer hunde a la empresa. Es como la bodeguera que da yapa: si la yapa vale más que la ganancia de la venta, cada clienta nueva la empobrece.

**Ejemplo de pantalla.** El resumen semanal por WhatsApp del plan Básico (4 al mes) está diseñado para caber en un solo mensaje:

```
Coddvisor: su semana en la tienda Rosita
Vendió S/ 5,830.00. Ganó S/ 1,190.00.
Sube 8 % frente a la semana pasada.
Vea el detalle en su app.
```

Un mensaje por semana, no uno por día. El detalle está en la app, donde no cuesta por mensaje.

**Qué se rompe sin él.** El plan gratis crece más rápido que los ingresos y la empresa quiebra justo cuando tiene éxito.

**Estado.** [DECIDIDO 11-dic: la pregunta «¿cuánto cuesta en el plan gratis?» en toda tarea] [ABIERTO: cuánto puede costar el gratis; recomendación, vigilar cada mes la proporción «costo del gratis frente a todo lo que entra», como alarma y sin cifra fija; sección 13].

### 7.15 Cuando dos principios chocan

Pasará. Un consejo útil puede ser un aviso de más. Una animación linda puede pasarse del presupuesto. Una comparación valiosa puede tener 9 negocios en vez de 10. Este es el orden recomendado para decidir:

| Orden | Lo que pesa primero | Por qué va aquí |
|---|---|---|
| 1 | Lo que nunca se recorta: aislamiento entre negocios, nada se borra, venta entera, dinero exacto, datos personales | Romperlo una vez es perder la confianza de todas [DECIDIDO 11-dic] |
| 2 | Nunca se corta una venta (7.10) | Es el momento sagrado del negocio |
| 3 | Los datos son suyos (7.12) y la comparación con mínimo (7.7) | Es la ley y es la confianza |
| 4 | Control primero (7.1) | Es la misión [DECIDIDO 11-dic] |
| 5 | Nada premia anotar más (7.5) y el precio no depende de lo anotado (7.9) | Protegen el foso |
| 6 | Se entiende sin nadie (7.3) y bonito, cercano y rápido (7.4) | Sin esto no hay adopción. Dentro de esta fila, primero se rediseña hasta que quepan las dos; lo bonito se quita solo como última salida, y se anota en la solicitud (10.2) |
| 7 | Consejero (7.2), aprender de miles (7.6), todas las funciones (7.8), la yapa (7.14) | Hacen crecer el valor y la empresa |

[ABIERTO: el orden es una recomendación; la fundadora lo confirma o lo cambia. Si no hay respuesta, se usa este orden y se anota en cada solicitud que lo aplique.]

### 7.16 Resumen de los principios

| N.º | Principio | En una línea | Estado |
|---|---|---|---|
| 7.1 | Control primero | Gana el diseño que ayuda a saber cuánto gana | [DECIDIDO 11-dic] |
| 7.2 | El consejero en toda pantalla | Sus cifras, en el momento justo, una regla por vez | [DECIDIDO 11-dic] |
| 7.3 | Se entiende sin nadie | Si no lo completa sola, la pantalla está mal | [APROBADO: principio 1] |
| 7.4 | Bonito, cercano y rápido; nunca roto | La estética importa, dentro del presupuesto de velocidad | [DECIDIDO 11-dic] |
| 7.5 | Nada premia anotar más | Se reconoce la constancia honesta, nunca la cantidad | [APROBADO: RF-CST] [DECIDIDO 11-dic] |
| 7.6 | Aprender de miles, con permiso | Dos niveles de medición, nunca grabar ni frenar | [DECIDIDO 11-dic] |
| 7.7 | Comparación privada con mínimo | 10 por grupo, primero contra sí misma, solo quien comparte | [DECIDIDO 11-dic] |
| 7.8 | Todas las funciones en todos los planes | Se limita la intensidad, no la función | [DECIDIDO 11-dic, hipótesis] |
| 7.9 | El precio no depende de lo anotado | Sus números solo proponen un plan más barato | [DECIDIDO 11-dic] |
| 7.10 | Nunca se corta una venta | El límite se aplica al crear, nunca al operar | [APROBADO] [DECIDIDO 11-dic] |
| 7.11 | Nunca asustar | «Sepa cuánto gana», nunca «formalícese» | [DECIDIDO 11-dic] |
| 7.12 | Los datos son suyos | A un banco solo va lo que ella firma | [DECIDIDO 11-dic] [APROBADO: D34] |
| 7.13 | Nada fijo en el código | Todo número que cambia es un dato con fecha | [APROBADO: principio 2] |
| 7.14 | Cuente la yapa | Toda función dice cuánto cuesta en el gratis | [DECIDIDO 11-dic] [ABIERTO: el límite] |

---

---

Anterior: [6. Las ventajas competitivas](06-ventajas-competitivas.md) | [Índice](LEEME.md) | Siguiente: [8. Cómo engancha: el consejero, la constancia, las prácticas comparables, los logros y el camino de crecimiento](08-como-engancha-consejero-constancia.md)
