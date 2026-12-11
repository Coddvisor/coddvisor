# La brújula de Coddvisor

[Índice](LEEME.md)

## 13. El modelo de ingresos

### La idea en cinco frases

1. Coddvisor gana dinero con **planes mensuales**. Todo lo demás es complemento. [DECIDIDO 11-dic]
2. Los cuatro planes traen **todas las funciones**. Lo que cambia es la **intensidad**: cuánto opera el negocio a la vez y cuánto consume de lo que nos cuesta dinero. [DECIDIDO 11-dic, HIPÓTESIS para pilotos]
3. **Paga quien genera más**, pero eso se comprueba con señales que la dueña no puede esconder sin dejar de usarlas. **Nunca** con las ventas que ella anota. [DECIDIDO 11-dic]
4. El plan gratis no es gratis para Coddvisor: cada negocio gratis cuesta cerca de **S/ 1 al mes**, y ese sol lo pagan los que pagan. Es la yapa. [HIPÓTESIS: costo sin medir]
5. Hay cosas que nunca haremos para ganar dinero, aunque dejen más. La lista está al final de esta sección y en la sección 18.

Esta sección dice **qué se cobra, por qué así y qué no se cobra nunca**. Los números de fondo (cuántos negocios hacen falta, cuánto deja cada uno) están en la sección 14.

### 13.1 Por qué cobramos por intensidad y no por funciones

Piense en una bodega con una sola balanza. Si un día compra una segunda balanza, no es porque «desbloqueó la función pesar». Es porque ahora atiende a más gente a la vez. Eso es la intensidad.

La fundadora lo dijo así: **«nunca cortarle las alas a quien quiere probar; limitar la intensidad, no la función»** [DECIDIDO 11-dic]. Es el mecanismo de algunas herramientas de inteligencia artificial de uso masivo: todo está disponible, y lo que tiene tope es cuánto se usa de lo que cuesta.

¿Por qué esto es correcto en Coddvisor, y no solo generoso?

- **Las funciones casi no cuestan.** Vender, el inventario, los reportes, el historial, varias cajas, sedes y roles corren en el teléfono y en una base compartida. Cuestan entre S/ 0,10 y 0,20 al mes por negocio activo [HIPÓTESIS: estimado con tarifas públicas del proveedor de base de datos, sin medir; `p2-economia-del-gratis.md`, sección 1]. Esconder una función en el plan gratis no protegía ningún costo. Solo servía para empujar a pagar.
- **Lo que sí cuesta son cuatro cosas**: la atención de una persona, los WhatsApp que envía el sistema, las preguntas a la inteligencia artificial y los comprobantes si se emiten por un proveedor. Esas cuatro, y solo esas, llevan tope por costo.
- **La dueña que todavía no paga es la que más necesita saber cuánto gana.** La misión (sección 3) no puede quedar detrás de un pago. Si el costo de cada producto estuviera solo en un plan de pago, el plan gratis no podría decirle cuánto ganó.

Una corrección honesta: la primera ronda de análisis de precios limitaba cajas, sedes y roles en el plan gratis y decía que era para controlar el costo. No lo era. La segunda ronda lo corrigió (`p2-recomendacion.md`, sección 1).

### 13.2 Los cuatro planes

[DECIDIDO 11-dic como hipótesis para pilotos]. Todo lo que dice esta tabla se guarda como **dato del plan**, nunca en el código [APROBADO: RF-PLA-02, «Derechos del plan como datos»; CLAUDE.md, regla 2]. Precios mensuales en soles, con IGV.

| | **Básico** | **Emprende** | **Negocio** | **Empresa** |
|---|---|---|---|---|
| Precio al mes, con IGV | **S/ 0** | **S/ 49,90** | **S/ 99,90** | **S/ 249,90** |
| Todas las funciones (venta sin internet, gastos y compras de mercadería, ganancia, costo por producto, inventario con traslados, roles, medidor del régimen, SIRE, archivo del contador, IGV estimado) | Sí | Sí | Sí | Sí |
| Cajas vendiendo a la vez | 1 | 2 | 4 | 10 |
| Sedes | 1 | 1 | 2 | 5 |
| Integrantes con acceso propio | 3 | 5 | 15 | 50 |
| Comprobantes que salen solos de la venta, al mes | 100, solo si la «ruta B» se confirma (ver 13.3) | 1.000 | 4.000 | 15.000 |
| Preguntas a la IA al mes (modelo chico) | 30 | 200 | 600 | 2.000 |
| WhatsApp que envía el sistema al mes | 4 (el resumen semanal) | 100 | 500 | 2.000 |
| Atención | Guías, comunidad y una persona para trabas | Chat escrito | Una persona por WhatsApp | Una persona, con prioridad |
| Historial, reportes y exportar todo | Sin límite | Sin límite | Sin límite | Sin límite |

Fuente de la tabla: decisión de la fundadora del 11-dic, sobre `p2-recomendacion.md`, sección 3.

**Lo que dice cada fila, en palabras de tienda:**

- **Cajas, sedes e integrantes** miden cuánto opera el negocio a la vez. Una tienda de ropa que en diciembre abre una segunda caja está generando más. Esconder una caja es no usarla: por eso es una señal honesta del tamaño.
- **Comprobantes, IA y WhatsApp** son consumos que nos cuestan por unidad. Su tope sigue a su costo.
- **La atención de una persona** es lo más caro de todo. En Básico hay una persona solo para trabas, por ejemplo «la caja no sube lo que vendí sin internet».
- **El historial, los reportes y exportar** nunca tienen límite. Cobrarlos sería cobrarle a la dueña por ver sus propios datos [DECIDIDO 11-dic; descartado «limitar el historial»].

**Precios terminados en ,90.** El modelo de negocio del repositorio todavía dice S/ 69, 129 y 249 (`propuestas/modelo-de-negocio.md`, bloque 5). Se cambia en su propia solicitud (sección 21).

**El nombre del plan gratis.** El repositorio lo llama «Gratis»; esta brújula usa «Básico», como lo decidió la fundadora [DECIDIDO 11-dic]. El cambio de nombre en los demás documentos se hace a la vista, todos a la vez (sección 21, C11).

#### Por qué S/ 49,90 y no menos ni más

- Quien paga Emprende no es la mype promedio. Es la que ya tiene RUC o una segunda caja, y gana unos S/ 1.200 a 1.600 al mes [HIPÓTESIS: `p-recomendacion.md`, sección 3]. S/ 49,90 es el 3 a 4 % de eso.
- Cuesta menos que un contador (S/ 100 a 450 al mes, misma fuente).
- Está dentro de lo que cobran los facturadores (S/ 25 a 70) y por debajo de las suites de pago para pymes (desde unos S/ 120 hasta más de S/ 300) [`v-mercado.md`, punto 2].
- **Bajar un precio después es una buena noticia. Subirlo rompe la confianza.** Más aún si hay precio fundador congelado.

#### Cuatro reglas que todo programa del cobro debe cumplir

**Regla 1. El límite se aplica al crear, nunca al operar.** [DECIDIDO 11-dic]

Nunca se corta una venta ni un comprobante. Lo que ya existe sigue vendiendo. Lo vendido sin internet siempre sube.

¿Por qué? Porque un sistema que la deja con la clienta esperando en la caja en plena campaña de diciembre no vuelve a abrirse. Un solo corte destruye más confianza que cien meses de buen servicio.

**Regla 2. El comprobante se emite siempre.** Pasada la cuota, sigue saliendo, con un aviso tranquilo y la propuesta de un plan. [DECIDIDO 11-dic]

```
Boleta B001-00101 emitida.

Este mes ya emitió 101 boletas desde la caja. Su plan trae 100.
Siguen saliendo igual.
Si le sirve, el plan Emprende trae 1,000 al mes.

[Ver planes]   [Entendido]
```

**Regla 3. La IA y los WhatsApp del sistema tienen tope duro.** [DECIDIDO 11-dic]

Esperar al mes siguiente no detiene ninguna venta. Y los WhatsApp que la dueña envía desde su propio teléfono, con un enlace, no tienen tope nunca: no nos cuestan.

**Regla 4. Los contadores siempre a la vista.** [DECIDIDO 11-dic]

La dueña ve cuánto usó y cuánto le queda antes de chocar con el tope. Un límite oculto, o que cambia según el día, se siente como trampa.

```
Su plan Básico

Cajas vendiendo a la vez        1 de 1
Integrantes con acceso propio   2 de 3
Preguntas a la IA este mes      12 de 30
Resúmenes por WhatsApp          2 de 4

Todo lo demás, sin límite.
```

#### Nadie se queda sin probar

[DECIDIDO 11-dic]

- **Pase de temporada.** 30 días al año con los topes del plan siguiente, cuando ella elija. Ejemplo: la segunda caja en diciembre, o la sede de la feria de verano.
- **30 días de prueba** cuando intenta crear algo que su plan no trae, como la segunda caja.

```
Su plan trae 1 caja a la vez.

Puede abrir la segunda caja hoy y usarla 30 días sin pagar.
Todo lo que venda en ella queda en su historial, para siempre.

[Probar 30 días]   [Ahora no]
```

```
Pase de temporada

30 días con lo del plan Emprende:
2 cajas a la vez, 200 preguntas y 100 WhatsApp.
Lo puede usar una vez al año, cuando usted elija.

[Empezar hoy]   [Elegir otra fecha]
```

**Dos choques a la vista que hay que resolver:**

1. **Con RF-PLA-02.** Hoy su caso de prueba dice: «Dado un plan de una caja a la vez, cuando se abre una segunda, entonces se deja abrir y se avisa». La decisión del 11-dic dice que el tope se aplica al crear. Se reconcilian con la prueba de 30 días: la segunda caja **se deja abrir**, como prueba. Pero el texto de RF-PLA-02 se cambia en su propia solicitud, para que diga eso exactamente (sección 21).
2. **Qué pasa el día 31 de la prueba.** «Lo que existe sigue vendiendo» y «la prueba termina» chocan si nadie dice qué pasa con esa segunda caja. [ABIERTO] Recomendación: un turno abierto el día 30 se cierra normal, nunca a la mitad; desde el día 31 esa caja no abre un turno nuevo, y todo lo que vendió queda en su historial. Se decide antes de escribir el código del cobro.

### 13.3 La línea de S/ 8.000, comprobada por el Estado

#### Lo que propuso la fundadora

«Gratis hasta S/ 8.000 de ventas al mes, y escalas.» Es progresivo, cabe en una frase y es la misión: que pague quien genera más.

**El objetivo se adopta. El instrumento se corrige.** [DECIDIDO 11-dic]

#### Por qué no se mide con las ventas anotadas

S/ 8.000 al mes es exactamente el tope del Nuevo RUS ([gob.pe/6988](https://www.gob.pe/6988)). Un cobro que salta justo ahí, medido con lo que ella anota, tiene cinco problemas:

1. **Premia esconder ventas.** Quien vende S/ 8.100 se ahorra S/ 49,90 si deja de anotar S/ 101. Es como un «impuesto» de casi 50 % sobre lo escondido. Con la escalera de S/ 69,90 que se planteó en la reunión, sería de 69 % (`p2-tramos-por-ventas.md`, sección 2).
2. **Cae donde los negocios ya se amontonan.** Los negocios peruanos ya declaran justo debajo de los topes de los regímenes especiales ([BID WP 970](https://publications.iadb.org/en/special-tax-regimes-latin-america-and-caribbean-compliance-social-protection-and-resource)). El efecto de un escalón así está medido ([Kleven y Waseem, QJE 2013](https://academic.oup.com/qje/article/128/2/669/1943150)).
3. **Rompe lo que vendemos.** Si anotar menos sale más barato, el medidor del régimen miente («le faltan S/ 300 para el tope») y el historial comprobado deja de valer ante un banco. Es nuestra ventaja difícil de copiar (sección 6).
4. **No se puede comprobar.** Se vende en efectivo y por Yape. No pasa por nosotros.
5. **Se siente como otra SUNAT.** Cobra según cuánto vende, aun en un mes de pérdida.

#### Cómo se conserva su línea sin la trampa

Quien vende más de S/ 8.000 al mes **está obligado por ley a salir del Nuevo RUS**, y eso se ve en el padrón público de SUNAT. Desde el día 1 del mes siguiente a la salida queda obligado a emitir comprobantes electrónicos ([R.S. 000075-2026/SUNAT](https://www.sunat.gob.pe/legislacion/superin/2026/000075-2026.pdf)). [Fuente: la R.S. citada; verificado en `p2-rus-y-emision.md`, sección 1]

Es la misma línea de la fundadora, pero **comprobada por el Estado, no por lo que ella anota**. Y justo ahí aparece el valor del plan de pago: la boleta y la factura que salen solas de cada venta, el SIRE y el archivo para el contador.

«Paga quien genera más» se mide entonces con dos señales [DECIDIDO 11-dic]:

| Señal | Cómo se comprueba | ¿Se puede esconder? |
|---|---|---|
| **Salió del Nuevo RUS** | El padrón de SUNAT, con el asistente de RUC y régimen [APROBADO: RF-TRI-01] | Solo declarando de menos ante SUNAT. Pasa (BID WP 970), pero Coddvisor no lo premia: el precio no baja por quedarse en el RUS |
| **Intensidad de operación** | Cajas a la vez, sedes, integrantes con acceso propio, comprobantes emitidos | Solo dejando de usarlos |

**La regla que se escribe en RF-PLA, con su prueba** [DECIDIDO 11-dic; pendiente de escribir, sección 21]:

> Las ventas, los gastos o la cantidad de ventas anotadas nunca cambian el precio ni consumen una cuota.

¿Por qué escribirla como regla con prueba, si ya está decidida? Porque esta idea va a volver con otra forma: «un tope de ventas registradas al mes», «un descuento si anota pérdida». Una regla con prueba impide que una sesión futura la meta como «solo un dato más».

[HIPÓTESIS] Para que diciembre no cambie el precio, una señal debe sostenerse varios meses antes de proponer un plan más caro (por ejemplo, tres meses seguidos), y basta menos para proponer uno más barato (`p2-tramos-por-ventas.md`, sección 5). Los meses exactos son datos, nunca código.

#### Las tablas de los topes son datos

El tope del Nuevo RUS (S/ 8.000 al mes y S/ 96.000 al año, en ventas y también en compras) se guarda como dato con su norma y su fecha de vigencia. Nunca como un número en el código. [APROBADO: CLAUDE.md, regla 2; sección 4 de esta brújula]

Si SUNAT reemplaza el Nuevo RUS por otro régimen con otros topes, se cambia una fila, no el programa.

#### Lo que esta decisión no resuelve

**La informal grande.** Una tienda sin RUC que vende S/ 12.000 al mes con una sola caja no sale en el padrón. Sigue gratis, hasta que abra una segunda caja o se formalice.

Es un costo aceptado: cobrarle exigiría mirar sus ventas, y eso rompe todo lo anterior.

**SE ROMPE SI** en los pilotos más del 30 % de los negocios que venden más de S/ 8.000 siguen informales con una sola caja. Entonces casi todo el valor lo crean quienes no pagan, y hay que buscar otra señal que no salga del libro de ventas (`p2-recomendacion.md`, sección 6). [HIPÓTESIS: se mide en pilotos]

#### La ruta B y la boleta gratis del RUS

La dueña del Nuevo RUS **puede** emitir boleta electrónica, de forma voluntaria, gratis por los sistemas de SUNAT. Nunca factura [Fuente: Informe SUNAT 060-2022; R.S. 000048-2026, vigente desde el 1-ene-2027; verificado en `p2-rus-y-emision.md`].

Coddvisor puede regalarle 100 boletas al mes que salen solas de la venta **solo si** se confirma la «ruta B»: el sistema firma y envía directo a SUNAT, a S/ 0 por documento.

Si los comprobantes del gratis salen por un proveedor, cuestan desde S/ 0,08 por documento (S/ 8 por 100 boletas) hasta S/ 40 o más por RUC al mes, que es el mínimo de la referencia del repositorio (`research_notes/comprobante-electronico-2026-12-02.md`). Eso es entre 8 y 40 veces el costo total de un negocio gratis. Con 1.000 dueñas del RUS, unos S/ 40.000 al mes. El modelo se rompe (`p2-economia-del-gratis.md`, sección 1; `p2-rus-y-emision.md`, sección 5).

[ABIERTO] Falta que el contador confirme si quien está en el Nuevo RUS puede usar ese camino, porque pide estar afecto a la renta de tercera categoría. También choca con la decisión P1 del 3-dic (emitir por un proveedor), que habría que reabrir. Recomendación: preguntarlo antes de publicar las cuotas.

Mientras tanto, el RUS sigue con talonario [APROBADO: RF-TRI-04].

**Un riesgo que la pantalla debe decir antes de que elija la boleta electrónica:** desde el sexto mes SUNAT la designa emisora electrónica y no puede volver atrás. Mientras siga en el RUS conserva el papel [APROBADO: Informe SUNAT 060-2022, nota 8].

### 13.4 Al pasar al RUC fuera del Nuevo RUS

Es el mes con más costos nuevos en la vida del negocio: comprobante electrónico obligatorio, SIRE, IGV aparte, contador. Coddvisor no suma su propio golpe en ese mes. [DECIDIDO 11-dic]

**Lo que pasa, paso a paso:**

1. El asistente comprueba en el padrón que su RUC está activo en el Régimen MYPE Tributario, el Especial o el General [APROBADO: RF-TRI-01].
2. Recibe **3 meses de Emprende como premio** por crecer. No es un plazo de gracia: es un regalo con nombre.
3. Antes de que termine, se le propone Emprende **mostrándole sus propias cifras**: cuántos comprobantes salieron solos, cuántos archivos recibió su contador.
4. Si no paga, **sigue vendiendo y viendo todo**. Solo vuelven los topes del Básico.
5. **El régimen nunca cambia el precio.** Lo que cambia es que ahora necesita lo que el plan resuelve [APROBADO: RF-PLA-01, «Cambiar de régimen no cambia el plan»].

```
Su negocio ya está en el Régimen MYPE Tributario.

Le regalamos 3 meses del plan Emprende:
sus boletas y facturas salen solas de cada venta,
y su contador recibe su archivo listo cada mes.

El regalo dura hasta el 15/03/2027.
```

```
En estos 3 meses, desde la caja salieron 1,214 comprobantes
y su contador recibió 3 archivos listos.

Para seguir así, Emprende cuesta S/ 49.90 al mes, con IGV.

Si prefiere no tomarlo, sigue vendiendo y viendo todo.
Solo vuelven los topes del plan Básico.

[Seguir con Emprende]   [Quedarme en Básico]
```

Note que «Quedarme en Básico» tiene el mismo peso visual que «Seguir con Emprende». Un botón escondido o en gris sería empujarla, y eso es una trampa de diseño.

**Encaje con el camino de crecimiento.** La etapa 5, «Negocio con RUC», se cumple con cualquier RUC activo, también el del Nuevo RUS [PROPUESTA: `propuestas/camino-de-crecimiento.md`]. El premio de 3 meses es solo para quien sale del Nuevo RUS, que el camino llama «Otra ruta: régimen mayor». Hay que escribir esa diferencia en el camino, a la vista, para que nadie regale el premio al entrar al RUS. [ABIERTO: ajuste de texto]

**Riesgo de calendario.** El medidor del régimen (ola 1) puede llevarla a sacar RUC antes de que la emisión de comprobantes exista (ola 2). Si la ola 2 se atrasa, la graduada se va a la app de SUNAT justo cuando empieza a valer más (`p-recomendacion.md`, sección 4).

### 13.5 Dos promesas públicas

[DECIDIDO 11-dic]

> «Una parte de cada pago sostiene a las dueñas que todavía no pueden pagar.»

> «Sus números solo pueden proponerle un plan más barato, nunca uno más caro.»

La segunda promesa tiene un detalle importante: el sistema **propone**, nunca aplica un descuento solo. Un descuento automático según la ganancia anotada premiaría anotar gastos de más (`p-recomendacion.md`, sección 1).

Es el mismo texto de 7.9. La regla es una sola: se mira lo que usó en los últimos 3 meses, no en uno, para no proponerle un cambio por un mes flojo.

```
En los últimos 3 meses usó como máximo 1 caja y 2 integrantes.
El plan Básico le alcanza y cuesta S/ 0.00.
¿Quiere cambiarse? Sus datos siguen igual.
[Cambiar al plan Básico]     [Seguir en Emprende]
```

¿Por qué una empresa que necesita ingresos le propone pagar menos? Porque una dueña que siente que el sistema la cuida se queda años, y recomienda. Una que siente que la exprimen se va en la primera campaña mala. La confianza es parte del foso (sección 6).

### 13.6 Precio fundador

[ABIERTO] Recomendación: quien paga el primer año conserva su precio **mientras siga pagando**, no solo 12 meses como dice hoy el modelo de negocio (`propuestas/modelo-de-negocio.md`, bloque 5).

- **Cubre el precio, no las cuotas.** Las cuotas (IA, WhatsApp, comprobantes) siguen a su costo real, y ese costo cambia. Se publican como «vigentes desde [fecha]».
- **Cuesta una fila de datos** por negocio, no una línea de código.
- **Compra confianza** en un mercado que desconfía de las suscripciones.

### 13.7 La yapa: cuánto cuesta el plan gratis y quién lo paga

#### La yapa, explicada

En la bodega, la yapa es el puñado extra que la casera regala. A la clienta le parece gratis. A la bodega no: sale de la ganancia de lo que sí se vendió. Si la yapa es más grande que la ganancia, la bodega cierra, por más clientas contentas que tenga.

El plan Básico es la yapa de Coddvisor.

#### Cuánto cuesta un negocio gratis

[HIPÓTESIS: supuestos sin medir; `p2-recomendacion.md`, sección 4, y `p2-economia-del-gratis.md`, sección 1]

| Componente | Al mes por negocio activo en Básico |
|---|---|
| Servidor y base compartida | S/ 0,10 a 0,20 |
| IA, 30 preguntas con un modelo chico | S/ 0,07 |
| WhatsApp, el resumen semanal (4 mensajes) | S/ 0,40 (tarifa de un agregador, sin verificar) |
| Una persona solo para trabas | S/ 0,15 a 0,45 |
| Comprobantes por la ruta B | Unos S/ 0 |
| **Total** | **S/ 0,72 a 1,12, unos S/ 1** |

Dos cifras que cambian todo:

- **Si los comprobantes del gratis salen por un proveedor**, cuestan desde S/ 8 por 100 boletas hasta S/ 40 o más por RUC al mes (13.3). Es entre 8 y 40 veces el total.
- **Si la IA del gratis usa un modelo mediano** en vez del chico, cada pregunta cuesta unas veinte veces más.

Por eso el diseño sin internet, en el teléfono, no es solo una decisión técnica. Es la decisión económica más importante del producto.

#### El ejemplo de los 100 negocios

Sin anuncios ni venta de datos (13.10), el sol de cada negocio gratis **lo pagan los que pagan**. Hagamos la cuenta con 100 negocios activos, de los cuales 5 pagan.

Cada pagante deja a Coddvisor un margen de unos S/ 49 al mes. Eso es lo que queda de su pago después de quitar el IGV, la comisión del cobro, los descuentos y el costo de atenderlo (`p2-economia-del-gratis.md`, sección 3, «Variante A»).

| | El gratis cuesta S/ 1 | El gratis cuesta S/ 3 |
|---|---|---|
| Lo que dejan los 5 que pagan (5 × S/ 49) | S/ 245 | S/ 245 |
| Lo que cuestan los 95 que no pagan | 95 × S/ 1 = S/ 95 | 95 × S/ 3 = S/ 285 |
| **Lo que queda para pagar al equipo, el local y todo lo demás** | **S/ 150: sano** | **−S/ 40: pérdida** |

Con el gratis a S/ 3, **cada negocio nuevo que llega hunde un poco más a la empresa**. Crecer, que debería ser la buena noticia, se vuelve el problema. Es la bodega que regala más yapa de lo que gana.

Y con S/ 1 tampoco sobra: esos S/ 150 por cada 100 negocios todavía tienen que pagar los sueldos. Esa cuenta está en la sección 14.

#### Lo que la fundadora decidió y lo que sigue abierto

- **Rechazó** la regla «el gratis no cuesta más que la mitad del margen de los pagantes» [DECIDIDO 11-dic]. Su razón: una regla así ata la generosidad del gratis a lo que dejan los planes, y deja fuera otras formas de financiarlo.
- **Propuso más fuentes de ingreso** para tener más presupuesto: aportes tipo Wikipedia, micropagos tipo gemas, ingresos de la bolsa laboral. Se investigaron (13.8).
- **Qué regla gobierna el costo del gratis sigue [ABIERTO].**

**Recomendación mientras se decide:** vigilar cada mes una proporción, como alarma, sin cifra fija:

> Costo del gratis ÷ todo lo que entra (planes y otras fuentes)

Si esa proporción sube mes tras mes, la yapa está creciendo más rápido que la tienda. Es la sexta cifra vigilada (sección 14). Se guarda como dato, con su historia, para que cualquiera vea cómo se movió.

La lógica es simple: **más fuentes de ingreso significan más presupuesto para un gratis más generoso**. Ese es el puente entre la idea de la fundadora y la aritmética.

### 13.8 Otras fuentes de ingreso

La fundadora pidió investigar otras fuentes para sostener un gratis más generoso. El análisis completo está en `ingresos.md` (11-dic). Esto es lo que dice y lo que se recomienda.

#### Primero, el tamaño

**Ninguna reemplaza a los planes.** [HIPÓTESIS: todas las tasas son supuestos para pilotos]

Con 11.000 negocios activos, todas juntas dejarían entre **S/ 2.300 y 39.400 netos al mes**, con un escenario medio de **S/ 16.200** (`ingresos.md`, sección 5). Las cifras van sin IGV y sin la comisión del cobro, porque eso es lo que de verdad entra.

Para comparar: 550 pagantes a S/ 49 de margen dejan unos S/ 27.000 al mes.

Un dato que ordena la conversación: en la aplicación de idiomas que la fundadora puso de ejemplo (se nombra solo como mecanismo, 10.8), **las gemas y las compras sueltas son cerca del 4 % del ingreso; la suscripción es el 83 %** (doce meses hasta junio de 2025, [StockAnalysis](https://stockanalysis.com/stocks/duol/financials/metrics/), porcentajes calculados en `ingresos.md`). Las gemas sirven para retener y empujar la suscripción. No para financiar.

Y otro: **dos tercios del escenario medio vienen de Talento y de convenios con instituciones**, no de las ideas de aportes o de micropagos.

| Fuente | Bajo | Medio | Alto |
|---|---|---|---|
| Aportes («apadrine a una dueña»: redondeo y botón anual) | S/ 260 | S/ 600 | S/ 1.300 |
| Pases y paquetes de consumo | S/ 680 | S/ 2.050 | S/ 5.470 |
| Revisión del mes hecha por una persona | S/ 0 | S/ 360 | S/ 1.000 |
| Talento: pagar sueldos | S/ 1.400 | S/ 3.500 | S/ 7.460 |
| Talento: capacidad de avisos | S/ 0 | S/ 4.570 | S/ 9.140 |
| Convenios de padrinazgo | S/ 0 | S/ 5.085 | S/ 15.000 |
| **Total neto al mes** | **~S/ 2.300** | **~S/ 16.200** | **~S/ 39.400** |

Fuente: `ingresos.md`, sección 5, con 11.000 negocios activos.

#### Aportes tipo Wikipedia: no como están planteados

[ABIERTO, con recomendación de descartar la versión «donación»]

**Por qué no:**

- **No es una donación.** Coddvisor es una sociedad anónima cerrada. La deducción por donaciones es solo para el sector público y para entidades sin fines de lucro calificadas ([cartilla de SUNAT](https://orientacion.sunat.gob.pe/sites/default/files/inline-files/cartilla_donaciones_trib_ultimo_2.pdf)). Quien da no deduce nada.
- **Para Coddvisor es ingreso**, y quizá con IGV, porque quien «dona» usa el servicio. [ABIERTO: lo confirma el contador]
- **La palabra «donación» roza la publicidad engañosa.** Da a entender una entidad sin fines de lucro (principio de veracidad, D. Leg. 1044).
- **Le pide dinero a quien menos tiene.** La dueña del gratis vende unos S/ 4.000 al mes. Una pancarta mientras vende se siente como un cobro escondido.
- **Deja poco.** Con 11.000 negocios, entre S/ 36 y 859 al mes. Wikipedia funciona con cientos de millones de lectores ([informe 2024-25](https://meta.wikimedia.org/wiki/Fundraising/2024-25_Report)).

**Lo que sí: «apadrine a una dueña».** Se le pide a quien puede, y el pedido dice exactamente qué compra:

1. **Redondeo del pagante.** Al pagar su plan, puede sumar S/ 5 al fondo «Apadrine a una dueña». Con 10 aportes así, un negocio usa Emprende un mes. El texto lo dice tal cual, para no prometer de más (D. Leg. 1044). Es una venta con boleta.
2. **Padrinos institucionales.** Un gremio, una municipalidad, una cooperativa o una organización social paga planes para un grupo de dueñas. Es un contrato con factura.
3. **Para las del gratis**, una sola tarjeta tranquila en su resumen del año. Nunca en la venta, nunca repetida, sin cuenta regresiva.
4. **Un libro público** en el sitio: cuántos meses de plan se pagaron con aportes y cuántas dueñas los recibieron. Sin ese libro, la promesa de 13.5 no se puede probar.

La evidencia detrás: en un experimento de campo con 113.047 compradores, el pago promedio con precio libre fue de US$ 0,92; cuando la mitad iba a una causa conocida, subió a US$ 5,33 ([Gneezy y otros, *Science* 2010, resumen de Stanford](https://www.gsb.stanford.edu/insights/frank-flynn-pay-what-you-want-pricing-charitable-giving)). La gente paga más cuando sabe a quién ayuda.

```
Su año en Coddvisor

Este año, 312 negocios usaron el plan Emprende
gracias a otros negocios y a sus gremios.

Si Coddvisor le sirvió, puede sumar S/ 5.00 al fondo
que paga planes para otros negocios. Lleva boleta.

[Apadrinar]   [Ahora no]
```

#### El informe de S/ 3,90: se cambia por pases y por una persona

[ABIERTO, con recomendación]

Un «informe avanzado» que solo se ve pagando es **una función detrás de un pago**. Es justo lo que la fundadora rechazó en su tesis de los planes. Además, generar ese informe no cuesta casi nada: cobrarlo sería poner una puerta, no cubrir un costo.

La cuenta de un pago de S/ 3,90 tampoco ayuda:

| Concepto | S/ |
|---|---|
| Precio con IGV | 3,90 |
| IGV (18 %) | −0,59 |
| Comisión del cobro (2,95 % a unos 4 % más IGV) | −0,12 a −0,18 |
| Boleta, si se emite por proveedor | −0,08 |
| **Lo que entra** | **3,04 a 3,19** |

Fuentes: Yape para empresas, 2,95 % ([Perú Retail](https://www.peru-retail.com/yape-cobrara-comision-del-2-95-a-partir-del-1-de-mayo-a-quienes-y-como-se-aplicara/)); tarjeta, 3,5 a 4 % más IGV ([BBVA](https://www.bbva.pe/blog/mi-empresa/comisiones-pos-peru.html)). Un solo reclamo («pagué y no me llegó») cuesta unos S/ 3 de una persona: se come el pago entero.

**Cómo se rescata la idea sin romper la tesis**: se vende **intensidad o trabajo de una persona**, nunca acceso.

| Qué se vende | Por qué no rompe la tesis | Precio sugerido, con IGV |
|---|---|---|
| **Pase de un día**: 24 horas con los topes del plan siguiente | Vende intensidad. El día de la feria o del cierre de campaña | S/ 3,90 |
| **Pase de 7 o 30 días**, sin suscripción | Es Emprende pagado por adelantado | S/ 14,90 y S/ 49,90 |
| **Paquete de 100 preguntas a la IA** (modelo chico) | Cubre lo que cuesta cuando se acaba la cuota | S/ 3,90 (cuesta unos S/ 0,24) |
| **Paquete de 100 WhatsApp del sistema** | Igual | **S/ 17,90 o más**: cuestan S/ 9,98. A S/ 3,90 se pierde dinero en cada venta |
| **Revisión de su mes hecha por una persona**: 20 minutos por WhatsApp | El informe lo ve gratis. Lo que paga es que alguien se lo explique | S/ 19,90 a 29,90 |

Fuente: `ingresos.md`, sección 2. Tarifa de WhatsApp en Perú, sin verificar.

**Todo se cobra con saldo prepagado.** Recarga S/ 10 o S/ 20 una vez, con una sola boleta y una sola comisión, y lo consume de a poco. El saldo no vence, se devuelve si lo pide y solo sirve para servicios de Coddvisor. [ABIERTO: el contador confirma el IGV de la recarga]

**La regla que se escribe en RF-PLA, con su prueba** [pendiente, sección 21]:

> Nada de lo que se vende suelto abre una pantalla, un reporte o un dato que su plan no muestre. Solo amplía un tope o agrega el trabajo de una persona.

**Contra el abuso de pases.** Si alguien gasta en pases más de lo que cuesta el plan, el sistema se lo dice. Es la promesa de 13.5 en acción:

```
Este mes compró 14 pases de un día.
Con lo que gastó, el plan Emprende le salía S/ 4.70 más barato.

[Ver Emprende]   [Seguir con pases]
```

#### Talento: se le cobra solo al negocio

[ABIERTO en el detalle; el principio está APROBADO]

**Al postulante, nunca nada.** No es una preferencia, es ley y ya es regla:

- La norma peruana hace **infracción muy grave** exigir a quien busca empleo cualquier pago por la colocación, o condicionarla a que compre algo ([D.S. 009-2021-TR](https://busquedas.elperuano.pe/api/visor_html/1944838-2), que modifica el reglamento de inspección del trabajo).
- Ya está decidido: «quien busca trabajo no paga nunca» [APROBADO: `propuestas/modelo-de-negocio.md`, bloque 5].
- Nadie paga por salir arriba en la lista [APROBADO: `talento/propuestas/talento-planes-y-pagos.md`, «Nunca se cobra»].

**Se propone que lo impida la base, no la buena voluntad**: en RF-TAL, con su prueba, «ninguna tabla de cobro puede tener como pagador una cuenta de clase `persona`» [pendiente, sección 21].

**Al negocio que contrata, sí:**

| Fuente | Estado |
|---|---|
| **Pagar sueldos con Coddvisor**, mediante un socio supervisado. Hipótesis: S/ 5 por integrante pagado en el mes, los dos primeros gratis | [APROBADO como motor: `modelo-de-negocio.md`, decisión L4; precio HIPÓTESIS] |
| **Capacidad de avisos**: más publicaciones al mes, más personas que revisan | [APROBADO con matiz: publicar es gratis hasta que la zona tenga suficientes avisos; choca hoy con RF-TAL-05, `modelo-de-negocio.md`, bloque 5] |
| **Preselección hecha por una persona**: cinco candidatos revisados, unos S/ 149 | [ABIERTO: el abogado dice antes si eso convierte a Talento en agencia de empleo que debe inscribirse en el registro nacional (RENAPE)] |

#### Las otras ideas

| Idea | Veredicto | Por qué |
|---|---|---|
| **Convenios de padrinazgo** con gremios, municipalidades u organizaciones sociales | **Sí.** Es la versión grande de «apadrine a una dueña» | Un convenio de 200 dueñas en Emprende a S/ 30 cada una deja unos S/ 5.085 al mes sin IGV. El padrino ve **solo cifras agregadas**, nunca las ventas de una dueña. Si un padrino exige verlas, se rechaza el convenio |
| **Fondos concursables del Estado** | **Sí, como capital.** Nunca en la proyección de ingresos | Llegan una vez, no cada mes. Montos y fechas por confirmar en sus bases. Y el Estado va por detrás (sección 12) |
| **Contadores** | **Sí, como canal, nunca como cliente** | Ya se decidió que el contador no paga [APROBADO: `modelo-de-negocio.md`, bloque 5]. Si se le paga una comisión, es gasto de llegada |
| **Comisión de aliados financieros** | **Más adelante**, solo con comisión visible y opción de no ver ofertas | Un crédito caro recomendado por Coddvisor destruye la confianza. Coddvisor no presta ni da puntajes [APROBADO: D34] |
| **Mayoristas** | **Solo como padrinos** | Nunca como «proveedor recomendado»: la bodega pensaría que el sistema la empuja |
| **Capacitaciones** | Solo como contrato con instituciones | Las guías y la comunidad siguen gratis |
| **Plantillas pagadas** | **No** | Valen más gratis, para traer negocios |
| **Patrocinio de contenido** | **No** | Poco dinero, y choca con la independencia: no hablamos en nombre de otro negocio [APROBADO: CLAUDE.md, «Idioma y trato»] |

#### El costo escondido de las fuentes chicas

Cada fuente nueva trae su propio trabajo fijo: su comprobante, su conciliación con el proveedor de cobro, su libro de reclamaciones, sus devoluciones y su texto legal. Además, una microempresa puede ser tratada como consumidora cuando compra un sistema de gestión ([LP Derecho](https://lpderecho.pe/microempresa-consumidor-final/)), con todo lo que eso exige.

Con un equipo chico, abrir cuatro fuentes a la vez quita más horas de las que paga.

#### La decisión propuesta

**DECIDÍ (recomendación, pendiente de la fundadora):**
- Pases de intensidad (1, 7 y 30 días) y paquetes de consumo con precio que nace de su costo real, cobrados con saldo prepagado. El informe de S/ 3,90 se convierte en pase de un día o en revisión hecha por una persona.
- «Apadrine a una dueña» en lugar de donaciones: redondeo de los pagantes, una tarjeta tranquila al año y, sobre todo, convenios con instituciones. Siempre con comprobante y libro público.
- En Talento, cobrar solo al negocio. Al postulante, nada, impedido por la base.
- Fondos concursables como capital. Contadores como canal.
- **Abrir una fuente por trimestre**, empezando por pases y paquetes, que ya tienen costo real y se pueden medir. Después, un primer convenio de padrinazgo como piloto.

**DESCARTÉ:**
- Donaciones a la empresa, porque no lo son, la palabra confunde y le piden a quien menos gana.
- El informe avanzado pagado, porque es una función detrás de un pago y de S/ 3,90 entran unos S/ 3,10.
- Paquetes de WhatsApp a S/ 3,90, porque se pierde dinero en cada venta.
- Patrocinio de contenido y plantillas pagadas.

**SE ROMPE SI:**
- **(a)** El contador confirma que el saldo prepagado obliga a una boleta por cada consumo y no por recarga. Entonces la comisión se come los pagos chicos y el piso pasa a S/ 9,90.
- **(b)** El abogado concluye que preseleccionar convierte a Talento en agencia de empleo. Entonces se cobra solo capacidad y sueldos hasta inscribirse.
- **(c)** Todos los padrinos piden ver las ventas de cada dueña. Entonces esa fuente no existe.
- **(d)** En los pilotos, más del 15 % de quienes compran pases los compran más de ocho veces al mes. Entonces el pase le está quitando clientas al plan y su precio sube.

**La pregunta abierta para la fundadora:** ¿cambiamos el informe de S/ 3,90 por el pase de un día y la revisión hecha por una persona, y las donaciones por «apadrine a una dueña» con convenios? Recomendación: sí. Conserva lo que ella quería, que el que puede ayude y que haya algo barato para animarse, sin vender una función ni pedirle dinero a quien menos tiene.

### 13.9 Cómo se ve el cobro: la estética también decide la confianza

[DECIDIDO 11-dic: «la estética también es muy importante»; reglas de pantalla como HIPÓTESIS para pilotos]

Un cobro honesto puede verse como una trampa si se dibuja mal. La dueña con miedo a equivocarse lee el diseño antes que las palabras. Un rojo de alarma le dice «hizo algo mal», aunque el texto diga lo contrario.

Por eso el cobro sigue las mismas reglas visuales que el resto del sistema (sección 10): bonito, cercano y rápido, nunca roto.

1. **Nada se ofrece durante una venta.** Los planes, pases y paquetes aparecen solo cuando ella busca algo o llega a un tope.
2. **El contador del tope es un solo componente del catálogo**, el mismo en todo el sistema [APROBADO: «un componente, un diseño», CLAUDE.md]. Se ve igual en la IA, en los WhatsApp y en las cajas.
3. **Al llegar a un tope, tres salidas con el mismo peso visual**: esperar, un paquete o un plan. **Esperar va primero.**
4. **Sin rojo de alarma, sin cuenta regresiva, sin «¡última oportunidad!».** El tope es un dato, no una emergencia.
5. **El precio se ve entero, con IGV, y al lado lo que cubre.** «S/ 3,90 por 24 horas con 2 cajas», no «desde S/ 3,30 + IGV».
6. **«Apadrine a una dueña» se ve como un agradecimiento, no como un pedido.** Una tarjeta con la cifra del libro público, con una ilustración cercana.
7. **Quedarse en el plan gratis siempre es un botón visible**, nunca un enlace gris escondido.

```
Usó sus 30 preguntas de este mes.
Se renuevan el 01/01/2027.

[Esperar al 01/01/2027]
[100 preguntas más: S/ 3.90]
[Ver planes]
```

Fuente de estas reglas: `ingresos.md`, sección 6. Las aplican las skills `textos` y `sistema-de-diseno`.

### 13.10 Lo que nunca haremos para ganar dinero

Esta lista no se negocia con un mes malo. Cada punto dice por qué. La lista corta de todo el producto está en la sección 18.

| Nunca | Por qué |
|---|---|
| **Anuncios dentro del sistema** | La dueña vende, no mira publicidad. Y la atención de una dueña cansada no es nuestra para venderla [DECIDIDO 11-dic; en la comunidad, APROBADO: `propuestas/comunidad-normas.md`, norma 11] |
| **Vender datos, o informes hechos con datos de los negocios** | «Sus datos son suyos.» Romper esa frase una vez la rompe para siempre [DECIDIDO 11-dic; sección 17] |
| **Precio según las ventas, la ganancia o los gastos anotados** | Premia anotar menos y rompe el historial, que es el foso (13.3) |
| **Precio según el régimen tributario** | Encarece formalizarse y obligaría a escribir «si el régimen es X» en el código [APROBADO: RF-PLA-01] |
| **Un porcentaje de las ventas** | Premia anotar menos (13.3) [DECIDIDO 11-dic] |
| **Recibir o retener los cobros de la dueña** | Es intermediar pagos, un negocio regulado que Coddvisor no hace (D34) [DECIDIDO 11-dic] |
| **Limitar el historial, los reportes o exportar** | Es cobrarle por sus propios datos |
| **Cortar una venta o un comprobante por pasar un tope** | La clienta esperando en la caja no se recupera (13.2, regla 1) |
| **Poner una función detrás de un micropago** | Rompe «todas las funciones en todos los planes» (13.8) |
| **Pedir dinero en medio de una venta** | Se siente como un cobro escondido |
| **Llamar «donación» a lo que es una venta** | Roza la publicidad engañosa (13.8) |
| **Cobrarle algo a quien busca trabajo** | Es infracción muy grave y rompe la otra mitad de Talento (13.8) |
| **Cobrar por salir primero en una lista** | En Talento o en el catálogo, el orden no se vende |
| **Prestar dinero, dar puntajes o enviar datos en lote a una entidad** | Coddvisor no es central de riesgos [APROBADO: D34; Ley 27489] |
| **Comisiones escondidas de un aliado** | Un «le conviene» con comisión oculta convierte al consejero en vendedor |
| **Un cuaderno gratis financiado con crédito** | Es el fracaso mejor documentado del segmento, en la India e Indonesia (informes financieros públicos de esas empresas; ver nota privada y 23.5) |

### Para quien construye: cinco preguntas antes de tocar algo del cobro

1. ¿Este tope cae sobre algo que **cuesta** o sobre algo que **cuenta** su negocio? Si cuenta su negocio (ventas, gastos, productos), no puede tener tope.
2. ¿El tope se aplica **al crear** o **al operar**? Si es al operar, está mal.
3. ¿El número del tope, el precio y la vigencia son **datos del plan**? Si aparece un `si el plan es Emprende` en el código, está mal [APROBADO: RF-PLA-02].
4. ¿Cuánto le agrega esto al **costo del gratis** por negocio al mes? Escríbalo en la solicitud.
5. ¿La pantalla del tope tiene **tres salidas con el mismo peso**, con esperar primero, sin rojo ni prisa?

---

---

Anterior: [12. Lo que va alrededor](12-lo-que-va-alrededor.md) | [Índice](LEEME.md) | Siguiente: [14. Los números honestos](14-numeros-honestos.md)
