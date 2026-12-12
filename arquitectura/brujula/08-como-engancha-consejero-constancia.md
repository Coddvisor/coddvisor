# La brújula de Coddvisor

[Índice](LEEME.md)

## 8. Cómo engancha: el consejero, la constancia, las prácticas comparables, los logros y el camino de crecimiento

Esta sección dice qué hace volver a la dueña mañana, la semana que viene y el
mes siguiente. Dice también qué no se usa nunca para hacerla volver, aunque
funcione en otras aplicaciones.

La idea de fondo cabe en una frase: **la recompensa es ver su plata**. No hay
puntos, ni niveles, ni rachas que se rompen. Hay cinco piezas que le devuelven
algo útil cada vez que anota. [DECIDIDO 11-dic]

| Pieza | Qué le da a la dueña | Estado | Ola |
|---|---|---|---|
| El consejero | Una enseñanza con sus cifras, en el momento en que puede actuar | [DECIDIDO 11-dic] como principio de toda pantalla | Desde la ola 1, en lo que ya existe |
| La constancia (la semana del negocio) | Saber que su registro está al día, semana a semana, sin castigo | [APROBADO: RF-CST-01 a RF-CST-09] | Ola 3 |
| El día confirmado | Una forma honesta de cerrar el día, también sin ventas | [DECIDIDO 11-dic]; cambia RF-CST-02 a la vista | Ola 3 |
| Las prácticas comparables | Saber qué suelen hacer las tiendas parecidas que crecen | [DECIDIDO 11-dic] con reglas; [HIPÓTESIS] su efecto | Captura desde la ola 1; pantallas desde la ola 3 |
| Los logros y el camino de crecimiento | Ver en qué etapa está su negocio y qué sigue | [ABIERTO: `propuestas/camino-de-crecimiento.md`, por aprobar] | Ola 3, según la propuesta |

Una analogía ayuda a ver el conjunto. Una bodega no fideliza a la vecina con
puntos. La fideliza con la yapa, con el fiado bien llevado y con «ya le
separé su pan». Es decir, con algo que le sirve. Coddvisor hace lo mismo con
la dueña: cada vez que anota, el sistema le devuelve algo que el cuaderno no
le daba.

### 8.1 Por qué el registro se sostiene por lo que devuelve, no por el premio

La evidencia más cercana a Coddvisor no viene de los juegos. Viene de
negocios chicos que anotan sus ventas.

| Estudio | Qué encontró | Qué nos enseña | Tipo |
|---|---|---|---|
| Ashraf y Lyons, Nairobi, 2026 ([IGC](https://www.theigc.org/publications/data-without-insight-why-small-businesses-under-invest-record-keeping-evidence-kenya)) | Una app gratuita de punto de venta con resúmenes automáticos subió el registro diario entre 7 y 9 puntos porcentuales (12 a 15 % sobre la línea de base), frente a la misma app sin resúmenes | Lo que hace anotar es recibir información útil de vuelta | Ensayo al azar |
| De Oliveira, Brasil, 2024 ([PDF](https://gwern.net/doc/economics/2024-deoliveira.pdf)) | Recordatorios con plazo subieron el registro 19,2 puntos. La capacitación sola casi no movió nada. Pagar 20 o 40 reales dio lo mismo | El plazo y el recordatorio mueven; el monto del premio no | Ensayo al azar |
| Sailer y Homner, 2020 ([Springer](https://link.springer.com/article/10.1007/s10648-019-09498-w)) | El efecto de la gamificación sobre la conducta es chico (g = 0,25) y poco estable | La gamificación sirve de complemento, nunca de motor | Metaanálisis |
| Silverman y Barasch, 2023 ([CU Boulder](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions)) | Con la racha intacta, ~66 % repite la conducta; con la racha rota, ~58 %. Resaltar la ruptura empeora el abandono | Una racha rota hace más daño que no tener racha | Experimentos con apps simuladas |
| Sharif y Shu, 2021 ([PDF](https://anderson-review.ucla.edu/wp-content/uploads/2021/03/Sharif-Shu_EmergencyReserveFailure_OBHDP2019.pdf)) | Una meta con días de reserva se cumplió hasta 40 % más seguido que una meta fácil o una rígida | Días de reserva en vez de metas fáciles | Ensayo al azar |

Todo esto está resumido, con más fuentes, en
`arquitectura/reports/Gamificación para registrar ventas.md`. [APROBADO: es
el porqué de RF-CST]

**La consecuencia para el diseño.** El motor es el resumen del día: cuánto
vendió, frente a qué, qué se acaba y cuánto le quedó (RF-REP-04, RF-REP-07,
RF-CST-01). La constancia y los logros son un complemento del primer mes. Si
un día hay que elegir entre mejorar el resumen o sumar una celebración, gana
el resumen. [DECIDIDO 11-dic: «cuando dos diseños compiten, gana el que
ayuda a la dueña a saber cuánto gana»]

**Por qué importa tanto la honestidad del registro.** La ventaja más difícil
de copiar de Coddvisor es el historial comprobado de cada negocio (sección
6). Un premio por anotar más invita a anotar ventas falsas. Una venta falsa
de S/ 5 para «salvar el día» parece inofensiva. Pero ensucia el promedio, la
comparación con la semana pasada, el aviso del tope del Nuevo RUS y el
expediente que algún día la dueña llevará a una caja municipal. Es como
echarle agua a la leche: el que la vende gana un poco hoy y pierde la
clientela mañana. Por eso existe la regla «nada premia anotar más» (G5 de
`propuestas/fase-0.md`). [DECIDIDO 11-dic]

### 8.2 Lo que nunca se usa para enganchar

Esta lista es firme. Cada punto tiene su porqué.

| Nunca | Por qué |
|---|---|
| Racha diaria | Castiga el domingo con los hijos, el feriado y el día enfermo. El tiempo con la familia es uno de los porqués de la dueña (sección 3) |
| La palabra «racha», «puntos» o «nivel» en un texto | RF-CST-03 lo prohíbe. Convierten el negocio en un juego que se puede perder |
| Contador de semanas seguidas | Es una racha semanal. Cuando se rompe, duele igual (RF-CST-03) |
| «¡No pierda su racha!» o cualquier texto de pérdida | Resaltar la ruptura aumenta el abandono (Silverman y Barasch). RF-CST-06 lo prohíbe en los avisos |
| Lista de posiciones entre negocios o entre vendedores | Quitar la posición en una lista subió las ventas 11 % en un ensayo de 3 años ([Barankay](https://repository.upenn.edu/bepp_papers/75)). Además expone datos y castiga a la más chica |
| Premios con valor por constancia (descuentos, sorteos, saldo) | Un premio con valor afuera hace rentable fingir. También lo vuelve una promoción comercial con reglas legales propias (RF-CST-09) |
| Monedas o protectores que se ganan o se compran | Vuelven los puntos por la puerta de atrás. La reparación pagada figura en catálogos de patrones engañosos ([deceptive.design](https://www.deceptive.design/articles/when-a-user-uses-duolingo-on-a-series-of-consecutive-days-this-is-called-a-streak-if-users-miss-a-day-they-can-pay-to-repair-it)) |
| Rachas atadas a otra persona | Multiplican la presión: «no le falles a tu compañera» |
| Contar ventas como meta o escalera | Partir una venta en tres no cambia la caja y triplica el conteo. El sistema no lo nota |
| Copiar las dinámicas de las redes sociales para que pase más tiempo en la pantalla | La medida de éxito es una dueña que pasa diez minutos a la semana y cierra el mes sabiendo cuánto ganó (`propuestas/camino-de-crecimiento.md`, «Objeción a lo pedido») |

[DECIDIDO 11-dic] La reunión del 10-dic habló de «gamificación tipo Duolingo,
con puntos y racha diaria». Esa frase queda corregida (sección 19). De
Duolingo se toma un mecanismo, no su forma: bajar la barra mínima para
cumplir, proteger a quien falla y celebrar los hitos tempranos. Las cifras de
Duolingo las publica la propia empresa ([blog](https://blog.duolingo.com/improving-the-streak/)),
y vienen de una app de ocio. No se usan como promesa para la dueña.

### 8.3 El consejero: cada pantalla enseña algo con sus cifras

Coddvisor viene de *advisor*, consejero. Por eso el consejero no es una
pantalla aparte ni un asistente de IA. Es un principio de toda pantalla.
[DECIDIDO 11-dic]

**La regla.** Cada pantalla enseña algo con **sus** cifras en soles, en el
momento en que puede actuar. Una regla simple por vez. [DECIDIDO 11-dic]

Piense en la vendedora de una tienda de telas con años en el oficio. No le
da una clase a la clienta. Le dice, en el momento justo, «esta tela encoge,
lleve diez centímetros más». El consejero de Coddvisor habla así.

**Las cuatro condiciones, con su evidencia:**

| Condición | Evidencia | Fuente |
|---|---|---|
| Habla de sus cifras, no en general | En el Perú, el recordatorio que nombraba la meta de ahorro de la persona subió el ahorro 16 %; el genérico no tuvo efecto | Karlan y otros, [NBER w16205](https://www.nber.org/papers/W16205) |
| Da una regla simple, no un curso | «Separe la plata del negocio de la de la casa» mejoró prácticas y ventas; el curso de contabilidad, no | Drexler, Fischer y Schoar, 2014 (en `propuestas/camino-de-crecimiento-evidencia.md`) |
| Llega cuando puede actuar y se repite con ritmo | El efecto de cada aviso se apaga en unas dos semanas; repetirlo lo sostiene | Allcott y Rogers, 2014, [NBER w18492](https://www.nber.org/papers/w18492) |
| No depende de mensajes sueltos | Consejos por SMS a 4.700 microempresarios en Kenia mejoraron prácticas a los 3 meses y no dejaron efecto a los 12 | [CEGA](https://cega.berkeley.edu/article/short-messages-fall-short-for-micro-entrepreneurs-experimental-evidence-from-kenya/) |

**Las reglas del aviso.** [DECIDIDO 11-dic]

- Máximo un aviso de consejo al día. El tope es un dato que se cambia sin
  tocar código (regla 2 del CLAUDE.md), no una constante.
- Qué cuenta para ese tope. [ABIERTO; recomendación] Cuenta todo lo que
  interrumpe a la dueña: una notificación o una tarjeta que aparece sola,
  también los avisos de RF-CST-06. Un consejo dentro de una pantalla que ella
  abrió no cuenta. Se escribe en el requerimiento del consejero (C14).
- Cada tipo de aviso se silencia con un toque.
- Si dos avisos seguidos no se abren, el siguiente espera.
  [ABIERTO: lo propone `camino-de-crecimiento.md` §5; falta fijar cuánto]
- Lo de impuestos lleva fecha, fuente y «revíselo con su contador». El
  consejo de impuestos con aire de experto cambia lo que la gente declara
  (Stone y otros, 2023, citado en `propuestas/comunidad-evidencia.md`). Un
  error ahí no es una mala experiencia: es una multa para la dueña.
- Los avisos de la semana del negocio tienen sus propios topes, que ya
  aprobó RF-CST-06: el aviso de cierre, 1 al día; los de la semana y los
  primeros pasos, 2 a la semana entre los dos. [APROBADO: RF-CST-06]

No hay estudio que diga cuántos avisos cansan a una dueña de negocio chico
(verificación de enganche del 11-dic-2026; sección 23). Por eso todos los topes son
[HIPÓTESIS] y se miden con las primeras tiendas.

**Dónde vive el consejero.** En los momentos en que la dueña ya está mirando
sus números:

```
Hoy vendió S/ 412.50, S/ 38.00 más que el martes pasado.
Su polo básico negro se acaba: le quedan 2.
[Anotar en mi lista de compra]
```

```
Doña Rosa le debe S/ 120.00 desde el 02/12/2026.
Hoy vence la fecha que le dio.
[Mandarle un recordatorio por WhatsApp]
```

```
Le faltan S/ 271.00 para su meta de diciembre.
Le quedan 3 días de atención.
```

```
Este mes sus compras de mercadería suman S/ 7,450.00.
El tope del Nuevo RUS es S/ 8,000.00 al mes en ventas y también en compras.
Fuente: SUNAT, Nuevo RUS. Revisado el 11/12/2026.
Revíselo con su contador.     ¿De dónde sale esto?
```

El último ejemplo no asusta. No dice «SUNAT lo puede multar». Muestra su
cifra, el tope y de dónde sale. [DECIDIDO 11-dic: nunca usar el miedo a la
SUNAT como gancho; sección 12]

**Lo que el consejero no es.**

- No es la IA. La IA no entra en la ola 1 y nunca es la única forma de hacer
  algo. [APROBADO: 07, «Lo que no entra todavía»; EX-16] El consejero de la ola 1 son reglas con sus
  cifras, que corren en el teléfono, sin red y sin costo por uso.
- No inventa la acción: cada sugerencia muestra su motivo y la dueña
  confirma. [APROBADO: EX-16]
- No pone dos cifras en una tarjeta. [APROBADO: EX-21]

**Cuánto cuesta en el plan gratis.** Casi nada. Son cuentas sobre datos que
ya están en el teléfono. Esto importa: cada sol que cuesta el plan gratis lo
pagan las que pagan (sección 13). El consejero es la pieza de enganche más
barata que existe. [HIPÓTESIS: costo por medir]

### 8.4 La constancia: la semana del negocio

La constancia ya está aprobada como requerimiento. Se escribió el 10-dic, se
aclaró el 11-dic y vive en `arquitectura/requerimientos/RF-CST.md`. Entra en
la ola 3, «Tienda de ropa completa». Vale igual en todos los planes: no es
un derecho del plan. [APROBADO: RF-CST, cabecera; RF-PLA-02]

**Por qué por semana y no por día.** Una tienda de ropa cierra días, tiene
días flojos y se enferma. Una racha diaria se rompe por un feriado o por una
mañana sin señal, no por descuido. La semana con días de reserva es lo que
mejor sostiene la evidencia (Sharif y Shu). Y empieza limpia cada lunes, que
es cuando la gente retoma sus metas con más facilidad (Dai, Milkman y Riis,
[PDF](https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf)).

**Las nueve piezas aprobadas, en corto:**

| Código | Qué hace | Lo que importa para el diseño |
|---|---|---|
| RF-CST-01 | El resumen al cerrar la caja, o en el resumen del día si no lleva caja | Es la base. Si el dueño apaga los reconocimientos, el resumen sigue |
| RF-CST-02 | Qué hace que un día cuente | Con caja: cada caja abierta se cerró, y la diferencia fuera de tolerancia tiene su explicación. Cuadrar es una marca aparte. **Sin caja: hoy cuenta si hubo al menos una venta.** Esta sección propone cambiar eso (8.5) |
| RF-CST-03 | La semana del negocio, por sede | Umbral con días de reserva; días que no atiende, feriados y días declarados cerrados no cuentan ni restan; total de semanas cumplidas que solo crece; sin contador seguido; celebración corta; respeta «reducir movimiento» |
| RF-CST-04 | Los primeros pasos | Lista corta, de una sola vez, que deja de verse al terminar |
| RF-CST-05 | La meta de constancia del dueño | Opcional, con días de reserva, del negocio y nunca de una persona |
| RF-CST-06 | El aviso suave | Solo cuando falta algo. Nunca dice «perder», «racha» ni «última oportunidad» |
| RF-CST-07 | Quién ve qué | La constancia es de la sede y del negocio. El detalle por persona viene apagado. Nunca hay puesto entre vendedores |
| RF-CST-08 | Medir si ayuda | Un 10 % de negocios nuevos, al azar y fijo, no ve la semana ni los primeros pasos. Las medidas de alerta vigilan las trampas |
| RF-CST-09 | La revisión legal antes de lanzar | Un abogado peruano revisa tres puntos antes de soltarla a las tiendas |

**Cómo se ve.** Estos son textos que ya permite RF-CST-03:

```
Esta semana
4 de 6 días.
Con 1 día más cumple su semana.
```

```
Semana cumplida.
Lleva 23 semanas cumplidas desde que empezó.
```

```
Esta semana ya no se cumple.
El lunes empieza otra.
```

Ninguno dice «perdió». El último no reprocha: recuerda cuándo empieza otra.
[APROBADO: RF-CST-03]

**La estética de la celebración.** Cumplir la semana se celebra con una frase
corta y un ícono. La animación queda para los hitos que pasan pocas veces.
Viene dentro de la app, funciona sin conexión y respeta «reducir
movimiento». [APROBADO: RF-CST-03] La fundadora pidió además que el sistema
sea bonito, cercano y colorido, con ilustraciones de emprendedores peruanos.
[DECIDIDO 11-dic; sección 10] Las dos cosas encajan: la celebración es un
momento cuidado, como el moño en una caja de regalo. No es confeti cada vez
que se cobra. Una animación que tarda en el teléfono de referencia (Galaxy
A16 o A07) tapa el siguiente cobro, y eso rompe la venta. [APROBADO: EX-20]

### 8.5 El día confirmado: el cambio propuesto a RF-CST-02

Este es un cambio a un requerimiento aprobado. Se hace a la vista, en su
propia solicitud, como pide la regla 7 del CLAUDE.md. No es una contradicción
escondida: la brújula la nombra aquí para que nadie la aplique a medias.
[DECIDIDO 11-dic: la fundadora aprobó el diseño de la versión corregida de
la constancia; falta la solicitud que cambia RF-CST-02]

#### El problema que resuelve

RF-CST-02 dice hoy: «En un negocio que no lleva la caja (RF-CAJ-07) no hay
apertura ni cierre: un día cuenta si se registró al menos una venta ese día».
[APROBADO: RF-CST-02]

Esa regla tiene dos problemas.

1. **Premia inventar una venta.** Una dueña abrió su puesto un martes de
   lluvia y no vendió nada. Para que su día cuente, tiene dos salidas:
   inventar una venta de S/ 5 o perder el día. La primera ensucia su
   historial. La segunda la castiga por algo que no fue su culpa.
2. **Es la regla que más negocios van a usar.** Desde el 10-dic, la caja
   viene apagada de fábrica. [APROBADO: RF-CAJ-07] La mayoría de las
   dueñas nunca abrirá una caja. Entonces la regla más débil es justo la que
   rige para casi todas.

Además, «al menos una venta» deja otra salida falsa: la dueña que vendió y no
anotó. Ella no tiene cómo decir la verdad. Su día queda vacío o lo rellena a
ciegas.

#### La propuesta

En un negocio sin caja, el día cuenta cuando la dueña **lo confirma**. Mira
su resumen del día (RF-REP-07) y responde una pregunta honesta:

```
¿Anotó todo lo que vendió hoy?
[Sí, todo]   [Me faltó anotar]   [Hoy no vendí]
```

- **«Sí, todo»** confirma el día con lo anotado.
- **«Me faltó anotar»** abre una sola pregunta más:

  ```
  ¿Cuánto vendió en total hoy, sin lo que ya anotó?
  S/ [        ]
  [Guardar y cerrar el día]
  ```

  Eso guarda una **venta resumida**, con una marca que dice que es un
  resumen. El día queda confirmado.
- **«Hoy no vendí»** confirma el día en cero. Es un dato verdadero y valioso.

**Las tres respuestas valen igual para la semana.** Nada premia anotar más ni
anotar menos. Mentir no da ninguna ventaja. [DECIDIDO 11-dic]

Después de cada respuesta, el sistema habla en el tono de siempre:

```
Día cerrado.
Un día sin ventas también es un dato. Lo verá en su mes.
```

```
Día cerrado.
Guardamos S/ 85.00 como venta resumida de hoy.
Mañana puede anotar cada venta al momento.
```

Una analogía: es como el cuaderno de la bodega cuando la dueña escribe al
final del día «hoy no se vendió» o «más o menos 85 soles sueltos». Ese
renglón vale más que una página en blanco. La página en blanco no dice si
cerró, si se enfermó o si se olvidó.

#### Por qué así

- **La verdad nunca hace perder el día.** Es el mismo principio que RF-CST-02
  ya aplica a la caja: decir la verdad sobre una diferencia nunca hace perder
  el día. El día confirmado lo extiende a los negocios sin caja. Una sola
  idea para los dos casos (integridad conceptual).
- **Lo que se premia es mirar sus números.** Para confirmar, la dueña ve su
  resumen. Eso es la misión ancla: que sepa cuánto gana. [DECIDIDO 11-dic]
- **El historial mejora.** Un día con «Hoy no vendí» confirmado no es un hueco.
  Un día con venta resumida no es un cero falso. El promedio por día, la
  comparación con la semana pasada y el aviso del tope del Nuevo RUS se
  vuelven más exactos.

#### Antes y después

| Caso | RF-CST-02 hoy (sin caja) | Con el día confirmado |
|---|---|---|
| Vendió y anotó todo | Cuenta si hubo una venta | Cuenta al confirmar «Sí, todo» |
| Abrió y no vendió | No cuenta. La única salida para contarlo es inventar una venta | Cuenta al confirmar «Hoy no vendí» |
| Vendió y se olvidó de anotar | No cuenta, o se rellena a ciegas | Cuenta al confirmar «Me faltó anotar», con su venta resumida y su marca |
| No abrió | Hay que declararlo cerrado (RF-CST-03) | Igual: se declara cerrado y no cuenta ni resta |
| Anotó una venta y no confirmó | Cuenta | **No cuenta hasta que confirma** dentro de la ventana de reparación |

La última fila es el costo del cambio, y se nombra: un día con ventas pero
sin confirmar deja de contar solo. A cambio, ninguna dueña tiene que mentir
para que su día valga. [DECIDIDO 11-dic]

#### Cómo encaja con lo ya aprobado

| Tema | Lo aprobado | Cómo encaja el día confirmado |
|---|---|---|
| Negocio con caja | El cierre de caja hace contar el día (RF-CST-02) | Sin cambio. El cierre ya es una confirmación honesta |
| Días que no abre | Se declaran cerrados antes o hasta el día siguiente; no cuentan ni restan; un día en que ya se abrió la caja no se puede declarar cerrado (RF-CST-03) | «Hoy no abrí» es esa misma declaración. Se suma una regla: un día con ventas tampoco se puede declarar cerrado. La base lo impide, no la pantalla |
| Días de atención | De fábrica, lunes a sábado; el dueño los cambia en el panel de reglas (RF-CST-03) | Se mantiene la fábrica. A las 3 semanas de ventas, el sistema propone el horario desde sus propias ventas, y ella confirma (EX-16) |
| Confirmar tarde | La ventana de reparación es de 72 horas (RF-CST-02) | El día se confirma dentro de la misma ventana. Un solo plazo para todo, no uno nuevo |
| Quién lo hace | Cada rol ve lo que permite RF-NEG-05; un ayudante ve solo lo suyo (RF-REP-07) | Confirma el día quien ve el resumen completo. El ayudante confirma lo suyo: «Usted anotó todo lo suyo. La dueña cierra el día.» |
| Hitos de cantidad | Las primeras 10 y 100 ventas no cuentan las de un día en las medidas de alerta (RF-CST-04) | Una venta resumida no cuenta para los hitos de cantidad. Es un resumen, no una venta al momento |
| Medidas de alerta | Ventas mínimas seguidas en el mismo minuto (RF-CST-08) | Se suman dos: la proporción de «Hoy no vendí» y la de «Me faltó anotar», por rubro y zona |

**La propuesta de horario a las 3 semanas.** No se pregunta nada al
registrarse. Después de 3 semanas de ventas:

```
Vemos que vende de lunes a sábado.
¿Su día de descanso es el domingo?
[Sí]   [Cambiar]
```

Una dueña nueva no sabe responder bien «¿qué días abre?» el primer día. Sus
ventas lo saben mejor. [DECIDIDO 11-dic]

#### La regla propuesta, para la solicitud

Este es el texto que la solicitud propondría para RF-CST-02. La redacción
final la hace la skill de requerimientos, y su prueba nombra el código.
[ABIERTO: falta la solicitud]

> En un negocio que no lleva la caja (RF-CAJ-07), un día de atención cuenta
> cuando quien ve el resumen del día completo lo confirma, con una de tres
> respuestas: que anotó todo, que le faltó anotar o que no vendió. Las tres
> valen igual. «Le faltó anotar» guarda una venta resumida con su marca, que
> no cuenta para los hitos de cantidad (RF-CST-04). El día se confirma dentro
> de la ventana de reparación. Un día con ventas no se puede declarar
> cerrado. Lo que se confirma no se guarda como resultado del día: se guarda
> la respuesta, quién, cuándo y su `op_id`, y si el día contó se calcula al
> leer.

**Casos nuevos para su prueba**, en el formato de `requerimientos/LEEME.md`:

- Dado un negocio sin caja y un martes sin ventas, cuando la dueña confirma
  «Hoy no vendí», entonces el martes cuenta.
- Dado un negocio sin caja y un jueves con 4 ventas sin confirmar, entonces el
  jueves no cuenta todavía; si lo confirma dentro de la ventana de
  reparación, cuenta.
- Dado «Me faltó anotar» con S/ 85, entonces se guarda una venta resumida con
  su marca, el día cuenta y esa venta no suma para las primeras 10 ventas.
- Dado un día con una venta, cuando la dueña intenta declararlo cerrado,
  entonces la base no lo deja.
- Dado «Hoy no vendí» el lunes y una venta sin conexión de ese lunes que sube
  el martes, entonces el lunes sigue contando, la venta se guarda y la
  respuesta queda en las medidas de alerta.
- Dado dos teléfonos que confirman el mismo día a la vez, entonces queda una
  sola confirmación (RNF-DIS-02).
- Dado un ayudante, cuando confirma, entonces confirma solo lo suyo y el día
  de la sede no cuenta hasta que lo confirma quien ve el resumen completo.

#### Los datos

[HIPÓTESIS de diseño: pasa por la skill `base-de-datos`]

- Una tabla de confirmaciones en el módulo que corresponda, preparada con
  `nucleo.preparar_tabla`: sede, `fecha_negocio`, respuesta, quién, cuándo y
  `op_id`. [APROBADO: regla 3 del CLAUDE.md]
- Un índice único por sede y día: dos confirmaciones del mismo día chocan, y
  gana la primera que llega al servidor.
- **No se guarda el resultado del día ni un contador.** Todo se calcula al
  leer. Así un contador nunca puede contradecir a las ventas. Un dato tardío
  solo puede sumar.
- El horario de atención vive en el módulo del negocio, versionado: cambiar
  el horario hoy no reescribe las semanas pasadas. Lo leen la constancia, los
  reportes y las comparaciones. Una sola definición de «día que abre» para
  todo el sistema.
- La respuesta del día es un dato de ingresos de una persona natural. Se
  marca como sensible (BD-13; sección 17).

#### La regla que protege todo

**Ningún día confirmado tiene valor afuera.** Ninguna entidad, reporte a
terceros, etapa ni beneficio lee los días confirmados. Queda escrito como
regla en el requerimiento. [DECIDIDO 11-dic]

> DECIDÍ: el día confirmado con tres respuestas que valen igual, para los
> negocios sin caja.
>
> DESCARTÉ: mantener «al menos una venta», porque premia inventar una venta
> en un día malo y es la regla que rige para la mayoría, que no lleva caja.
> También descarté contar el día sin preguntar nada, porque no separa
> «no vendí» de «no anoté».
>
> SE ROMPE SI: alguien convierte los días confirmados en prueba de actividad
> para un crédito, un precio o un beneficio. Desde ese día, confirmar «Hoy no
> vendí» en falso tiene valor afuera. También se rompe si una dueña que vende
> de verdad confirma «Hoy no vendí» seis días seguidos: su semana queda limpia
> y su historial vacío. Por eso se mide esa proporción por zona antes de
> soltarla a todas.

#### Lo que queda abierto

- **¿Se suma la pregunta al cierre de caja?** [ABIERTO] El cierre cuadrado
  solo comprueba el efectivo. En las bodegas de Lima, 73,3 % de las ventas
  se cobra por billetera digital ([Diario Financiero, encuesta Logiconsult
  2026](https://www.df.cl/ripe/billeteras-yape-y-plin-dominan-pagos-en-bodegas-de-lima-73-de-ventas)).
  Una venta por Yape que no se anotó no descuadra la caja. Recomendación:
  probarla como pregunta opcional al cerrar la caja, solo para lo cobrado por
  billetera, con grupo al azar. No hay cifra equivalente para tiendas de ropa.
- **El tamaño mínimo del sorteo** reserva frente a sin reserva. Se escribe
  antes de lanzar. Si las tiendas no alcanzan, se decide por diseño y no por
  el sorteo. [ABIERTO]

### 8.6 Las prácticas comparables: lo que suelen hacer las tiendas parecidas que crecen

La pizarra del 11-dic las llamó «comparaciones incógnitas». La fundadora
decidió que sí van, con reglas. [DECIDIDO 11-dic]

**Qué es.** Una tarjeta que le dice a la dueña qué suelen hacer las tiendas
parecidas a la suya que crecen. Siempre empieza por ella misma y termina con
un paso concreto.

**Por qué prácticas y no montos.** Saber cuánto vendió la tienda de al lado
no le dice a la dueña qué hacer. Saber que las tiendas que crecen suelen
tener el costo de casi todas sus prendas, sí. Y lo primero expone a la
vecina; lo segundo, no.

**La evidencia, en corto.** [HIPÓTESIS: casi todo leído en resúmenes; ver
la investigación de prácticas del 11-dic-2026, sección 23]

| Estudio | Qué encontró | Lo que tomamos |
|---|---|---|
| McKenzie y Woodruff, 2017 ([NBER w21505](https://www.nber.org/papers/w21505)) | En 7 países, las prácticas de negocio van de la mano con más ventas y más supervivencia | Qué medir. Es una correlación, no una causa |
| McKenzie, 2021 ([blog del Banco Mundial](https://blogs.worldbank.org/en/impactevaluations/reassessing-evidence-business-training-doesnt-work)) | Enseñar prácticas sube ganancias y ventas de 5 a 10 % en promedio | El techo realista. Nunca prometer «gane el doble» |
| Dalton y otros, Indonesia, 2021 ([WP 8933](https://ideas.repec.org/p/wbk/wbrwps/8933.html)) | Un manual de prácticas solo no cambió nada. Con el ejemplo de pares exitosos, sí se adoptaron | La práctica tiene que venir de pares parecidos y con el paso concreto |
| Seither, Maputo ([blog del Banco Mundial](https://blogs.worldbank.org/en/impactevaluations/learning-other-firms-entrepreneur-never-meets)) | Saber su lugar frente a 10 negocios anónimos movió más a las que iban atrás: trabajaron 0,86 horas más al día | Comparar mueve. Pero allí se mostró una lista con ventas, que Coddvisor prohíbe, y empujó a trabajar más horas |
| Fafchamps y Quinn, 2018 ([NBER w21132](https://www.nber.org/papers/w21132)) | Conectar gerentes al azar contagió solo dos prácticas | No todas las prácticas se copian. Cada una se prueba sola |
| Schultz y otros, 2007 ([PDF](https://carlsonschool-d8.prd.umn.edu/sites/carlsonschool.umn.edu/files/2018-10/118375.pdf)) | Mostrar solo el promedio hace empeorar a quien ya estaba mejor. Una señal de aprobación lo evita | A quien va bien, se le dice que va bien |

#### Las reglas de la fundadora

[DECIDIDO 11-dic] Cada regla con su porqué.

| Regla | Por qué |
|---|---|
| Privadas: solo las ve la dueña | Nadie quiere que la vecina sepa que su mes fue malo |
| Sin lista de posiciones | Una lista castiga a la más chica y la aleja (Barankay; Ashraf, Bandiera y Lee, [LSE](https://eprints.lse.ac.uk/61125)) |
| Contra negocios parecidos: rubro + zona, con los niveles de la división territorial del país | Una tienda de ropa de un distrito no se compara con una bodega de otra región. La división sale del país como dato, nunca «distrito, provincia, región» escrito en el código |
| Mínimo de 10 negocios por grupo comparado | Con 3 negocios, «8 de cada 10» es ruido y deja reconocer a la vecina. Es el mismo mínimo que usa la comunidad (`propuestas/comunidad-riesgos-legales.md`) |
| Ningún negocio pesa más del 50 % de lo contado | En un distrito con una tienda grande y nueve chicas, el promedio sería la cifra de la grande |
| Solo semanas o meses cerrados | El tiempo real deja deducir lo de un negocio |
| Solo porcentajes redondeados; nunca montos, precios, nombres ni el horario de un negocio | Por datos personales y por libre competencia (sección 17) |
| Primero contra sí misma | Lo más útil es su propia mejora, y es lo que menos expone |
| Si su mes bajó, solo contra sí misma | A quien va peor, «las que crecen sí» le confirma el fracaso |
| Solo para quien acepta compartir: «quien comparte, recibe» | Es la base legal limpia y es justo (sección 9) |
| Se lanzan con prueba al azar | Sin grupo de comparación no sabremos si sirven |
| Se dice «las que crecen suelen…», nunca «haga X y crecerá» | Es una correlación hasta que la prueba al azar diga otra cosa |
| Ninguna práctica se cumple anotando más | Si no, la tarjeta premia inflar el registro (G5) |

#### Qué quiere decir «creció»

[DECIDIDO 11-dic] «Creció» se mide en **ventas de meses completos**, frente al
mismo mes del año anterior o frente a la mediana de su grupo.

**Por qué no la ganancia.** La ganancia depende de lo que se anota. Una dueña
que empieza a poner costos ve bajar su ganancia sin que nada cambie en la
tienda. Otra que deja de anotar gastos «crece» sin vender un sol más.

**Por qué no frente a los 3 meses anteriores.** En ropa, diciembre y el Día de
la Madre hacen «crecer» a casi todas. Eso es la temporada, no la práctica.

**Quién queda fuera.** El negocio cuya forma de anotar cambió mucho entre los
dos períodos. El umbral es un dato. Mientras una tienda no tenga un año de
historia, la comparación de su crecimiento es solo contra sí misma.
[DECIDIDO 11-dic; el umbral, ABIERTO]

#### El catálogo inicial: 10 prácticas

Cada práctica es una fila de un catálogo que es dato: su fórmula como
proporción sobre su propio total, sus umbrales, su estado de evidencia
(`estudio`, `observada` o `comprobada`), su fuente y su texto. Agregar o
retirar una no toca el código. [DECIDIDO 11-dic: catálogo de la versión
corregida; la tabla, HIPÓTESIS de diseño]

| Código | Práctica | Cómo se mide | Ejemplo de lo que ve la dueña | Ola recomendada |
|---|---|---|---|---|
| U-04 | Sus prendas tienen costo | Unidades vendidas con costo / unidades vendidas, en el mes | «6 de cada 10 prendas que vendió tenían su costo.» | Ola 3 |
| U-05 | Su fiado tiene fecha | Ventas al fiado con fecha de pago / ventas al fiado (RF-VEN-07) | «De sus 5 ventas al fiado, 2 no tienen fecha de pago.» | Ola 3 |
| U-06 | Cobra el fiado a tiempo | Saldo vencido hace más de N días / saldo por cobrar | «Le deben 3 clientas desde hace más de un mes.» | Ola 3 |
| U-07 | Repone lo que más sale | De sus 10 productos que más salen, cuántos se quedaron más de N días sin stock | «3 de sus 10 prendas que más salen se quedaron sin stock más de 3 días.» | Ola 3, con stock confiable |
| U-09 | Sabe cuánto ganó en el mes | Meses cerrados con el resultado abierto y los datos completos | «Usted sabe cuánto ganó en 2 de los últimos 3 meses.» | Ola 3 |
| N-02 | Compra lo que más vende | De lo que compró, la parte que son sus 10 productos que más salen | «La mitad de lo que compró este mes fue de lo que más vende.» | Ola 4 |
| N-04 | Saca lo que no se mueve | Unidades sin movimiento en N días / unidades en stock | «3 de cada 10 prendas suyas no se mueven hace 3 meses.» | Ola 4 |
| N-05 | Se pone una meta del mes | Meses con meta / meses (RF-REP-05) | «Usted no puso meta en noviembre.» | Ola 3 |
| N-06 | «¿Cómo llegó esta venta?» | Ventas con canal marcado / ventas. Opcional y sin identidad: local, WhatsApp, recomendación, redes | «No sabemos de dónde le llegan las ventas.» | Ola 3 |
| H-02 | Sus días de más venta | En cada día de la semana, el porcentaje de negocios del grupo con al menos una venta, relativo al día pico | «Sus mejores días son sábado y domingo. En su zona también.» | Ola 6 o después |

N es siempre un dato. Las olas son las de `requerimientos/olas.json`.

**Solo contra sí misma, nunca con otros:** [DECIDIDO 11-dic]

- La caja: cerrar la caja (U-01) y que cuadre (U-02). La caja viene apagada
  de fábrica, así que compararla sería comparar solo a la minoría más
  ordenada. Y se cumple anotando: premiaría cerrar por cerrar.
- Los gastos (U-03) y el sueldo de la dueña (N-01). Un gasto de S/ 1 basta
  para «cumplir». Se miden dentro de U-09, como «mes con la ganancia
  completa».

**Esperan una opinión legal y datos del piloto:** las horas de más venta
(H-01), las horas en que la zona vende y ella está cerrada (H-03), la
quincena (H-04) y la temporada que se viene (H-05). [ABIERTO]

- H-03 tiene un riesgo propio: empuja a trabajar más horas. Seither midió
  justo eso. Choca con el tiempo con la familia. Si un día entra, nunca se
  ofrece en su día libre ni después de su hora de cierre, dice «si le
  conviene» y se silencia para siempre con un toque.
- Toda la familia de horas depende de que la hora anotada sea la hora de la
  venta. Si las dueñas anotan todo a las 9 de la noche, el mapa muestra el
  hábito de anotar, no la demanda. Un negocio entra a la familia solo si sus
  registros del día se reparten en 3 o más franjas (dato).

**Fuera, hasta tener evidencia:** comprar a más de un proveedor (N-03) y
compartir su catálogo cada semana (U-08). [DECIDIDO 11-dic, versión
corregida]

#### Lo que pidió la fundadora y cómo entra

La fundadora pidió sumar dos familias. [DECIDIDO 11-dic]

| Pedido | Cómo entra hoy | Lo que falta |
|---|---|---|
| Horario de atención: días y horas de más venta en su rubro y zona | Los días entran con H-02. Las horas esperan (H-01) | Opinión legal sobre libre competencia; datos del piloto que muestren que la hora anotada es la de la venta |
| Uso de funciones: productos con costo | Entra con U-04 | Nada |
| Uso de funciones: fiado con fecha | Entra con U-05 | Nada |
| Uso de funciones: catálogo | Queda fuera (U-08) | **Choque a resolver** [ABIERTO]: quien ya vende por redes es otro tipo de negocio, así que la correlación engaña mucho. Recomendación: mostrarlo solo contra sí misma desde que exista el catálogo público (sección 12), y pasarlo a comparación cuando una prueba al azar lo respalde |

#### Cómo se ve una tarjeta

Una cifra, una regla, un paso. Lo demás va en «¿De dónde sale esto?».
[APROBADO: EX-21]

```
6 de cada 10 prendas que vendió tenían su costo.
En su zona, las tiendas que crecen suelen tener casi todas.
[Poner costo a las 4 que más vendió]     ¿De dónde sale esto?
```

Al tocar «¿De dónde sale esto?»:

```
Tiendas de ropa de su distrito que comparten sus cifras: 34.
Meses de octubre y noviembre.
De las que crecieron: 9 de cada 10 tienen costo en casi todo.
De las demás: 5 de cada 10.
No sabemos si crecen por eso. Lo estamos midiendo.
Fuente: un estudio de 2017 con pequeños negocios de varios países.
```

Si a la dueña le va bien, se lo dice. Es la señal de aprobación que evita el
rebote hacia el promedio (Schultz y otros):

```
Su fiado tiene fecha en todas sus ventas.
Así suelen trabajar las tiendas que crecen en su zona.
```

Si su mes bajó, no hay grupo. Solo ella y un paso:

```
En noviembre vendió menos que en octubre.
Sus prendas con costo subieron de 4 a 6 de cada 10.
[Poner costo a las 4 que más vendió]
```

Si su grupo no llega al mínimo:

```
Todavía no hay suficientes tiendas parecidas en su zona.
Mientras tanto, le mostramos cómo va frente a su mes pasado.
```

El nombre de los autores del estudio (McKenzie y Woodruff, 2017) va en
«¿De dónde sale esto?», no en la tarjeta.

La tarjeta cuenta como el único aviso de consejo del día, y se silencia con
un toque. [DECIDIDO 11-dic]

#### Privacidad y competencia, por dentro

[DECIDIDO 11-dic en lo que sigue a sus reglas; el resto, HIPÓTESIS de
diseño para la skill `base-de-datos`]

- El grupo se calcula dentro del sistema y solo sale el resultado ya sumado.
  Nunca se exportan filas por negocio. Una tabla con un seudónimo y las
  ventas no es anónima: Coddvisor guarda la llave que lo traduce.
- Lo sumado por semana guarda cuántos negocios hay, cuántos crecieron, el
  porcentaje de cada grupo y si se puede publicar. Nunca un monto.
- Contra el ataque por diferencia (restar el distrito de la provincia para
  despejar a una tienda): niveles fijos y publicados, sin filtros libres,
  porcentajes redondeados a «de cada 10», y un nivel se bloquea si restarlo
  del de al lado despejaría menos de 10 negocios.
- Las comparaciones usan la zona del local, nunca la coordenada GPS. La zona
  de una persona natural es dato personal (sección 17).
- Los mínimos y redondeos se ponen en un ajuste y se prueban con la base
  sembrada del piloto antes de abrir.

#### La prueba

[DECIDIDO 11-dic: «lanzadas con prueba al azar»; el diseño, HIPÓTESIS]

- Solo entre quienes comparten. Todas las que comparten reciben siempre las
  comparaciones de su zona. Lo que se sortea es qué tarjeta se le destaca,
  no el acceso. Así no se rompe «quien comparte, recibe».
- Se cruza con el grupo de comparación de la constancia (RF-CST-08) en un
  diseño de 2 x 2, con la semilla del sorteo guardada como dato. Si no se
  cruzan, ninguno de los dos resultados se puede leer.
- Se mide primero si la dueña adopta la práctica a las 8 semanas (dato). Después,
  si sigue a los 6 y 12 meses. La ganancia no es meta: con un efecto de 5 a
  10 %, hacen falta miles de negocios para verlo.
- **La práctica que no mueve la adopción se retira.** Como el manual de
  Indonesia. Que el catálogo se achique a dos prácticas que sí funcionan es
  un éxito, no un fracaso.

#### Lo que se guarda desde la ola 1

Sin esto, las prácticas no se pueden reconstruir después. El historial que no
se guardó no vuelve. [DECIDIDO 11-dic]

- El rubro.
- La zona, con el código de la división territorial (en el Perú, el ubigeo).
- La hora del aparato al anotar cada venta, con su marca de que vino sin red.
- El horario de atención, compartido con la constancia.

> DECIDÍ: un catálogo-dato de 10 prácticas, cada una primero contra sí
> misma, con dos grupos a la vista en «¿De dónde sale esto?», y solo para
> quien comparte.
>
> DESCARTÉ: la lista de posiciones con ventas del estudio de Maputo, aunque
> es el efecto más grande encontrado, porque expone montos, castiga a la más
> chica y choca con la libre competencia. Y «lo que hacen las que crecen» sin
> el otro grupo, porque si todas cierran caja la frase engaña.
>
> SE ROMPE SI: los grupos reales no llegan a 10 negocios en la mayoría de
> las zonas durante el primer año. Entonces casi todas ven solo «frente a sí
> misma», y la promesa de comparar se vuelve una pantalla vacía. Por eso
> nunca se promete en el sitio público antes de que las celdas existan.

### 8.7 Los logros: hechos únicos del negocio, sin puntos

Un logro es un hecho del negocio que pasa una sola vez. Se gana por lo que
hizo el negocio, no por cuánto anotó. [ABIERTO: lo propone la sección 5 de
`camino-de-crecimiento.md`, por aprobar]

**Los primeros pasos ya están aprobados.** [APROBADO: RF-CST-04] Una lista
corta, del negocio, de una sola vez: crear la cuenta (ya marcado), cargar el
catálogo, la primera venta, el primer cierre con su diferencia en cero o
explicada, las primeras 10 ventas, las primeras 100 ventas y la primera
semana cumplida. Al terminar, deja de verse.

**Una tensión que se nombra.** Los hitos de 10 y 100 ventas son hitos de
cantidad. Eso roza la regla «nada premia anotar más». El informe de
gamificación los aceptó con tres frenos: son bajos, pasan una sola vez y no
hay escalera después; no cuentan las anuladas, las devueltas ni las de un
día en las medidas de alerta. [APROBADO: RF-CST-04] La brújula los acepta
así. Con el día confirmado, se suma un freno: la venta resumida no cuenta.
Ningún hito de cantidad nuevo entra sin cambiar esta sección.

**Los logros propuestos para el camino de crecimiento:**

| Logro | Se gana cuando | Comentario de la brújula |
|---|---|---|
| Primera semana anotada | Cumple la etapa 1 | Sano |
| Mi primer mes en números | Cumple la etapa 2 | Sano. Es la misión ancla |
| Me pago un sueldo | 4 semanas con su sueldo fijo | Sano |
| Mes difícil, mes anotado | Anotó completo un mes con pérdida | El mejor de la lista: premia la honestidad, no el resultado |
| Tres meses de historia | Cumple la etapa 4 | Sano |
| Mi mejor mes | Gana más que en los 6 meses anteriores | **Cuidado** [ABIERTO]: se puede repetir y se mide en ganancia, que sube si deja de anotar gastos. Recomendación: medirlo en ventas de meses completos, igual que «creció» |
| Tarde libre cumplida | 4 semanas respetando su descanso | Sano. Es el porqué de la familia |
| Negocio con RUC | Cumple la etapa 5 | Sano. Se comprueba con RF-TRI-01 y no se puede fingir |
| Doy trabajo | Cumple la etapa 6 | Sano |

**Lo que no hay:** colecciones por cantidad («50 cajas cuadradas»), logros
por ventas anotadas, bronce, plata y oro, ni logros públicos en la
comunidad. Si las dueñas usan los logros para presumir y las demás se
sienten de menos, pasan a ser privados (`camino-de-crecimiento.md`, C3).
[ABIERTO]

**Un cambio a una regla propuesta.** G1 de la Fase 0 decía «nunca puntos ni
insignias». El camino pide cambiarlo a «nunca puntos; logros solo por hechos
únicos del negocio», y llevar G1 a G6 a `bases/04-experiencia.md` en una
sola solicitud. [ABIERTO: sección 21]

### 8.8 El camino de crecimiento: la escalera del negocio

El camino responde un pedido de la fundadora del 10-dic: un espacio donde el
negocio sin RUC o del Nuevo RUS aprende, ve sus ventajas y crece. Formalizarse
es un paso de ese crecimiento, no la meta. [DECIDIDO 10-dic, en
`camino-de-crecimiento.md`; la propuesta completa, ABIERTO]

**Por qué así.** Informar o abaratar el trámite no formaliza: lo muestran
estudios en cinco países, incluido el Perú. El freno real es «no lo
necesito» (48,7 %) y «soy muy chica» (33,9 %), no el trámite (1,2 %)
(`camino-de-crecimiento.md`, «En corto»; fuentes en
`camino-de-crecimiento-evidencia.md`). Por eso las cuatro primeras etapas no
hablan del RUC. Le muestran a la dueña que lo suyo ya es un negocio, con sus
números.

**Las seis etapas.** Cada una se cumple con un hecho del negocio, nunca con
lecciones vistas. Lo ganado no se pierde. Los umbrales son datos por país y
rubro.

| # | Etapa | Se cumple cuando (valor de fábrica propuesto) | Lo que gana |
|---|---|---|---|
| 1 | Anoto mis ventas | Anotó ventas en 5 días distintos dentro de 14 días | Su primer resumen de la semana |
| 2 | Sé cuánto gano | Un mes con ventas en 15 días o más, al menos 3 salidas con motivo, y abrió su resultado del mes | Su ganancia del mes, con lo que más pesó |
| 3 | Mi plata en orden | En un mes, dos de tres: separó lo de la casa, se fijó un sueldo, cerró la caja 8 veces o más | El aviso del mes con pérdida, antes de que termine |
| 4 | Mi negocio tiene historia | Tres meses seguidos que cumplen la etapa 2 | Su expediente de ventas anotadas y el simulador del Nuevo RUS con sus meses reales |
| 5 | Negocio con RUC | Registró su RUC y el asistente lo comprobó activo (RF-TRI-01) | Lo de su régimen, y 3 meses del plan Emprende (sección 13) |
| 6 | Negocio que da trabajo | Una integrante con pago fijo durante 2 meses, o 3 pedidos de factura anotados | La guía de lo que le toca por ley a quien trabaja con ella, y Talento |
| | Otra ruta: régimen mayor | Sus ventas o compras proyectadas pasan el tope de su régimen, o lo elige | La guía para pasar, y un contador de la comunidad |

**Lo que cambia con las decisiones del 11-dic:**

- **El premio de la etapa 5.** La propuesta decía «meses del plan sin costo,
  uno por etapa». La fundadora decidió otra cosa: al pasar al RUC fuera del
  Nuevo RUS, 3 meses del plan Emprende. [DECIDIDO 11-dic como hipótesis
  para pilotos; sección 13] La propuesta del camino se actualiza en su
  solicitud.
- **La racha de la propuesta queda reemplazada por RF-CST.** El camino
  proponía «anotar ventas 3, 5 o 6 días por semana» con una semana de gracia
  al mes. Eso premia anotar ventas. Lo reemplaza la semana del negocio ya
  aprobada, con el día confirmado. [APROBADO: RF-CST-03; DECIDIDO 11-dic]
- **La etapa 3 cuenta cierres de caja.** Con la caja apagada de fábrica, la
  tercera condición solo aplica a quien la usa. Sigue siendo «dos de tres»,
  así que quien no lleva caja puede cumplir con las otras dos. [Sin cambio]
- **La palabra «constancia».** Hoy nombra tres cosas: la semana del negocio
  (RF-CST), el documento de ventas anotadas para un banco, y la prueba de que
  un requerimiento se cumplió (`requerimientos/constancias.json`). La dueña
  no puede confundir «su semana» con un papel que va a un banco.
  Recomendación: la dueña nunca ve la palabra «constancia»; ve «su semana» y
  «su expediente de ventas». [ABIERTO: glosario, sección 22]
- **El expediente nunca lee los días confirmados.** Dice «ventas anotadas por
  la dueña en Coddvisor» y separa cuántas tienen boleta. No se promete que
  sirve para un crédito hasta que una entidad supervisada lo acepte por
  escrito. [DECIDIDO 11-dic; sección 12]

**Las lecciones.** De 3 a 6 tarjetas, una idea cada una, cada una con un
número de la dueña. Aparecen cuando sus números las piden y terminan siempre
en una acción dentro de Coddvisor. Una a la vez: como máximo una al día y
tres por semana. Doce en la primera versión, más dos simuladores: «¿Cuánto
gano de verdad?» y «¿Cuánto pagaría en el Nuevo RUS?». [ABIERTO:
`camino-de-crecimiento.md` §4]

```
¿Cuánto ganó de verdad en noviembre?
Vendió S/ 6,840.00.
Sus prendas le costaron S/ 3,920.00 y sus gastos S/ 1,150.00.
Le quedaron S/ 1,770.00.
[Guardar mi ganancia de noviembre]
```

**Cómo se mide.** La cifra principal es «meses cerrados sabiendo cuánto
ganó». Un grupo de 1 de cada 10 negocios nuevos, al azar, usa todo el sistema
pero sin lecciones durante 6 meses. Nadie pierde una función de gestión. Con
1 de cada 10 en el grupo de comparación, distinguir 2 % de 5 % de
formalización pide unas 2.900 dueñas nuevas: unas 290 en ese grupo (cálculo
propio, potencia 90 %). Con dos mitades iguales bastarían unas 1.600
(`camino-de-crecimiento-evidencia.md` §6). [ABIERTO: propuesta C4]

**El nombre.** «Camino de crecimiento» es el nombre de la función. El botón
que ve la dueña se elige con una prueba: treinta dueñas ven la pantalla
cinco segundos. «Mi negocio crece» es el favorito. [ABIERTO: C1]

### 8.9 Un diciembre con las cinco piezas juntas

Así se ven las piezas en la vida de una dueña. Es una tienda de ropa de
Lima, sin caja, en su segundo año con Coddvisor.

**Lunes 8 de diciembre, feriado.** Su tienda abre porque es campaña. Un
feriado no cuenta ni resta en su semana (RF-CST-03). Pero abrió y vendió:
al confirmar el día, suma como día completo. Es lo mismo que RF-CST-03 ya
dice de un día que la sede no atiende y en que igual trabajó con su caja.

**Martes, llueve.** No entra nadie. A las 8 de la noche mira su resumen:

```
¿Anotó todo lo que vendió hoy?
[Sí, todo]   [Me faltó anotar]   [Hoy no vendí]
```

Toca «Hoy no vendí». Su semana sigue: «Esta semana lleva 2 de 6 días.» No
tuvo que inventar nada.

**Miércoles, se acaba algo.** Al anotar la tercera venta de polos negros:

```
Su polo básico negro se acaba: le quedan 2.
El diciembre pasado vendió 18 en la segunda quincena.
[Anotar en mi lista de compra]
```

Ese es su único aviso de consejo del día.

**Sábado.** Cumple su semana con su día de reserva:

```
Semana cumplida.
Lleva 41 semanas cumplidas desde que empezó.
```

Un ícono y la frase. Sin confeti, porque es un sábado de campaña y la
siguiente clienta está esperando.

**1 de enero.** Su mes de diciembre se cierra:

```
Usted ya sabe cuánto ganó en diciembre.
[Ver mi mes]
```

Y una práctica, porque comparte sus cifras y su grupo tiene 34 tiendas:

```
De sus 7 ventas al fiado, 3 no tienen fecha de pago.
En su zona, las tiendas que crecen suelen ponerle fecha a casi todas.
[Poner fecha a las 3]     ¿De dónde sale esto?
```

En todo el mes no vio un punto, una posición ni la palabra «racha». Vio su
plata, siete veces por semana.

### 8.10 Los cambios a reglas que pide esta sección

Cada uno va a su propia solicitud, a la vista. Ninguna sesión los aplica
antes. [DECIDIDO 11-dic; lista completa en la sección 21]

| Cambio | Qué cambia | Dónde |
|---|---|---|
| El día confirmado | Un día sin caja cuenta al confirmarlo, no por tener una venta | RF-CST-02 |
| Un día con ventas no se declara cerrado | Hoy solo se prohíbe en un día con la caja abierta | RF-CST-03 |
| Ningún día confirmado tiene valor afuera | Regla escrita, con su prueba | RF-CST (nuevo caso o requerimiento) |
| El horario de atención como dato del negocio | Lo leen la constancia, los reportes y las comparaciones | RF-NEG |
| Las comparaciones y su catálogo de prácticas | No existe requerimiento | Requerimiento nuevo, código por asignar según `requerimientos/LEEME.md` |
| G1 a G6 a la base de experiencia, con G1 cambiado | «Nunca puntos; logros solo por hechos únicos» | `bases/04-experiencia.md` |
| El camino de crecimiento al día | Premio de la etapa 5; racha reemplazada por RF-CST; «Mi mejor mes» en ventas | `propuestas/camino-de-crecimiento.md` |

---

Anterior: [7. Principios de producto](07-principios-producto.md) | [Índice](LEEME.md) | Siguiente: [9. Aprender de miles de negocios](09-aprender-miles-negocios.md)
