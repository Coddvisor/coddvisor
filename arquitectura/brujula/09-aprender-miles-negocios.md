# La brújula de Coddvisor

[Índice](LEEME.md)

## 9. Aprender de miles de negocios

Esta sección explica cómo Coddvisor mejora con lo que aprende de miles de
negocios, sin traicionar a ninguno. Dice qué se mide, qué nunca, cómo se
prueba una idea con grupos al azar y qué permite la ley.

### 9.1 Qué es y qué no es

La fundadora eligió dos ventajas difíciles de copiar (sección 6). La primera
es el historial comprobado de cada negocio. La segunda es **el aprendizaje de
miles de negocios para mejorar el producto**: todo legal, consentido y con esa
finalidad. [DECIDIDO 11-dic]

El mecanismo existe en empresas globales. Se nombran aquí solo para explicar
el mecanismo, nunca como comparación (10.8). Duolingo prueba cada cambio con
grupos al azar de usuarios antes de soltarlo a todos, y publica lo que
aprende ([blog técnico](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals)).
Apple pide permiso para compartir datos de uso del teléfono y los suma de
forma que no se pueda volver a la persona. Coddvisor toma el mecanismo, no el
tamaño ni la promesa de esas empresas.

**Lo que no es: un muro de datos.** Hay que decirlo con honestidad, también a
un inversionista.

| Lo que se cree | Lo que dice la evidencia | Fuente |
|---|---|---|
| «Con más datos, nadie nos alcanza» | El aprendizaje con datos protege solo si aporta mucho valor por mucho tiempo, es difícil de copiar y la mejora se nota rápido | Hagiu y Wright, [HBR 2020](https://hbr.org/2020/01/when-data-creates-competitive-advantage) |
| «Cada negocio nuevo mejora el producto» | Cada dato nuevo vale menos que el anterior, y reunirlo y limpiarlo cuesta más | Casado y Lauten, [a16z 2019](https://a16z.com/the-empty-promise-of-data-moats/) |
| «Más negocios, mejores pronósticos para cada uno» | En Amazon, el pronóstico mejora con más historia **de cada producto**; sumar más productos casi no mejora nada | Bajari y otros, [NBER w24334](https://www.nber.org/papers/w24334) |
| «Nuestros datos de ventas son únicos» | SUNAT tiene los comprobantes electrónicos; las billeteras y los bancos, los cobros. Lo único de Coddvisor son las ventas **sin** comprobante anotadas por dueñas informales | Verificación de enganche del 11-dic-2026, sección 23 [HIPÓTESIS: no se midió la cifra] |

**Lo que sí protege** es la combinación: el historial de cada negocio, la
confianza de la dueña, la comunidad y la **velocidad de aprendizaje**.
[DECIDIDO 11-dic]

La velocidad de aprendizaje es la parte que esta sección construye. Una
analogía: dos tiendas de ropa venden en la misma galería. Las dos pueden
copiar la vitrina de la otra. Pero la que anota qué prendas se miran y no se
compran, y cambia la vitrina cada semana, aprende más rápido. Su ventaja no
es la vitrina. Es el hábito de probar y medir. Eso no se copia comprando un
servidor.

**El principio para el código.** Los datos sumados son un **beneficio para la
dueña**, no un muro contra la competencia. Si un dato sumado no vuelve a ella
como una mejora, una práctica o un consejo, no se junta. [DECIDIDO 11-dic]

**La promesa, en palabras de la dueña:** [DECIDIDO 11-dic]

```
Sus datos son suyos.
Lo que compartimos es anónimo.
A un banco solo va lo que usted firma.
```

### 9.2 Las tres formas de aprender, y su base legal

| Forma | Qué responde | ¿Es dato personal? | Qué pide | Estado |
|---|---|---|---|---|
| **Medición de uso, nivel 1**: conteos sin persona | ¿Qué módulos se usan? ¿Dónde se traban? | No: es una suma sin persona | Nada ante la ley. Se describe igual en el aviso por transparencia | [DECIDIDO 11-dic]; desde la ola 1 |
| **Medición de uso, nivel 2**: recorridos por cuenta con seudónimo | ¿Cuántas dueñas que cargan el catálogo llegan a su primera venta? | Sí: un identificador en línea es dato personal | Nombrado en el aviso; la persona lo puede apagar; se reduce a conteos a los 90 días | [DECIDIDO 11-dic]; la base legal exacta, [ABIERTO: abogado] |
| **Pruebas al azar (A/B)** | ¿Esta versión ayuda más que la otra? | Sí: asignar un negocio a un grupo usa su identificador | El aviso dice que Coddvisor prueba sus funciones con grupos; nadie pierde una función de gestión | [APROBADO: RF-CST-08 ya lo exige para la constancia] |
| **Agregados para comparar** (sección 8.6) | ¿Qué suelen hacer las tiendas parecidas que crecen? | El resultado sumado con mínimo, no. Las ventas de cada persona natural que entran al cálculo, sí, y son sensibles | Solo de quien acepta compartir; mínimo de 10 por grupo; nada sale sin sumar | [DECIDIDO 11-dic] |

### 9.3 La medición de uso, en dos niveles

**Por qué desde el primer día.** Sin medir, cada discusión de producto es una
opinión contra otra. La pantalla que nadie abre se mantiene por años, y la
traba que hace abandonar a cien dueñas no se ve. Medir desde la ola 1 cuesta
poco. Reconstruir después lo que no se midió, no se puede. [DECIDIDO 11-dic]

**Hoy no existe requerimiento para esto.** Hay que escribirlo, con su
código, su ola y los casos de su prueba. [DECIDIDO 11-dic; ABIERTO: la
solicitud]

#### Nivel 1: conteos sin persona

[DECIDIDO 11-dic: desde la ola 1]

- **Qué cuenta:** módulo, acción, día, rubro y región. Por ejemplo: «ventas
  registradas desde la pantalla de vender, 14-dic, ropa, Lima: 2.418».
- **Qué no lleva:** ni el negocio (`tenant_id`), ni la cuenta, ni el aparato,
  ni la hora exacta. Por eso queda fuera de la ley de datos personales. El
  sitio público ya mide así: sus visitas y señales de uso «son sumas por día
  sin persona» (`propuestas/banco-de-datos-personales.md`, sección 8).
  [APROBADO como práctica del sitio]
- **Cuánto pesa:** con módulo, acción, día, rubro y región, como mucho unos
  3,7 millones de filas al año (40 acciones × 365 días × 25 regiones × 10
  rubros). En la práctica son menos, porque muchas combinaciones quedan
  vacías. Es poco frente a los 800 millones de filas crudas del nivel 2
  (verificación de datos y ley del 11-dic-2026, sección 23; cálculo propio).
  [HIPÓTESIS: estimación, no medición]
- **Cuidado con el grupo chico:** «ropa, una provincia pequeña, un día» puede
  ser una sola tienda. El conteo sin persona deja de serlo si su grupo tiene
  un solo negocio. Lo que se muestra fuera del equipo sigue el mínimo de 10.
  [HIPÓTESIS de diseño]

#### Nivel 2: recorridos por cuenta, con seudónimo

[DECIDIDO 11-dic]

- **Qué responde:** las preguntas que el nivel 1 no puede, como «¿en qué paso
  del registro se van las dueñas?» o «¿cuántas que cargan el catálogo venden
  en la primera semana?».
- **Cómo:** con un identificador seudónimo, es decir, un código que no es el
  nombre ni el correo, pero que Coddvisor podría traducir. Por eso **sigue
  siendo dato personal** (reglamento de la Ley 29733, art. III.4, que nombra
  los identificadores en línea).
- **Sus cuatro condiciones:**
  1. El aviso de privacidad lo nombra: finalidad, quién lo recibe, en qué
     país y por cuánto tiempo.
  2. La persona lo puede apagar en su cuenta, con un toque. Apagado, su uso
     solo suma al nivel 1.
  3. A los 90 días, los recorridos se reducen a conteos y el seudónimo
     desaparece. El plazo es un dato.
  4. Nunca entran montos, nombres, productos ni texto escrito por la
     persona. Solo qué pantalla, qué acción y cuándo.

Así se ve la opción en la cuenta. Es el mismo título y la misma promesa que
la pantalla de privacidad de 7.6: un solo texto para las dos.

```
Recorrido de mi cuenta
Guardamos qué pantallas usa, sin sus ventas ni lo que escribe.
A los 90 días quitamos el código y solo quedan sumas sin su nombre.
[Encendido]
```

**¿Viene encendido o apagado?** [ABIERTO: abogado] La ley permite tratar
datos sin consentimiento cuando son necesarios para cumplir el contrato
(Ley 29733, art. 14.5). Si la analítica de uso es «necesaria» es discutible.
Recomendación, hasta que el abogado responda: encendido con aviso claro y
con la opción de apagarlo a un toque, nunca escondida. Si el abogado dice que
pide consentimiento, se apaga de fábrica.

#### Lo que está prohibido medir

[DECIDIDO 11-dic]

| Prohibido | Por qué |
|---|---|
| Grabar la pantalla (*session replay*) | En una pantalla de venta grabaría el DNI de una clienta o el sueldo de una colaboradora. De esos datos, Coddvisor es solo encargado y no puede usarlos para fines propios (reglamento, art. 31.1) |
| Capturar el texto de los campos | Por lo mismo. Un nombre en un fiado es dato de la clienta del negocio, no de Coddvisor |
| Montos, precios o productos en los eventos | Ya están en la base del negocio, donde los protege la separación entre negocios. Copiarlos a la medición los saca de esa protección |
| La ubicación GPS, los contactos o el portapapeles | No sirven para mejorar el producto y son datos personales de más |
| Medir a una persona para su encargado | La medición es del producto, nunca del desempeño de una colaboradora. Lo de cada persona en el negocio lo rige RF-CST-07 |

#### Cómo se mide sin frenar la app

[DECIDIDO 11-dic: «eventos en lotes, nunca frenan la app ni van a la base de
los negocios»]

- **Registrar un evento nunca espera a la red.** Se guarda en memoria y se
  manda en lotes, cada ~30 segundos o cada ~20 eventos. Al cerrar la
  pantalla, se manda lo pendiente. Sin conexión, se encola junto con la
  sincronización, porque el sistema funciona sin red.
- **Los eventos no van a la base de los negocios.** Unos 10.000 negocios
  activos, con 1,5 personas y 150 eventos por persona al día, dan unos 2,25
  millones de eventos diarios y unos 800 millones de filas crudas al año
  (verificación de datos y ley del 11-dic-2026). [HIPÓTESIS: estimación] En la base de operación
  hincharían las copias y frenarían las consultas del negocio. Van sumados al
  llegar, o a un almacén aparte.
- **Peso:** unos 30 KB por persona al día. Despreciable. El riesgo real de
  lentitud es el paquete de un proveedor externo. Se mide su peso contra el
  presupuesto de cada pantalla antes de sumarlo. [APROBADO: EX-20]
- **Los nombres de los eventos son una lista cerrada**, como dato. Nadie
  agrega un evento con texto libre.

#### Sentry, que ya está en el stack

Sentry, la herramienta que avisa de errores, figura en el stack desde antes
(`research_notes/herramientas-adicionales-2026-12-01.md`). Por defecto puede
guardar el rastro de clics, el contexto del usuario y, si se enciende, la
grabación de sesiones. Hoy no figura en la lista de quién recibe datos.
[DECIDIDO 11-dic: «Sentry debe declararse y configurarse sin datos
personales»]

Antes de encenderlo en el sistema:

- Sin grabación de sesiones.
- Sin enviar datos personales por defecto.
- El texto de los clics registrados, limpio.
- Sumado a la lista de quién recibe datos, con su país (RNF-PRI-03) y al
  aviso de privacidad.

Esta es la misma regla que el repositorio ya fija para cualquier proveedor:
entra a `propuestas/datos-personales.md` **antes del primer evento**, y el
aviso sube de versión. [PROPUESTA: un cambio a RNF-PRI-03]

### 9.4 Las pruebas al azar (A/B)

**Qué son.** Una prueba A/B divide a los negocios al azar en dos grupos. Uno
ve la versión de siempre y el otro, la nueva. Como el azar reparte por igual
a las ordenadas y a las desordenadas, la diferencia entre los grupos se debe a
la versión, no al tipo de dueña.

**Por qué son la única forma honesta.** Sin grupo al azar, siempre parece
que la función nueva funciona. Las dueñas que la usan ya eran las más
ordenadas. Es como creer que un abono hace crecer las plantas porque las
macetas abonadas eran las que estaban al sol. [APROBADO: `camino-de-crecimiento.md`
C4 lo dice para el camino; RF-CST-08 lo exige para la constancia]

#### Qué se prueba y qué nunca

[DECIDIDO 11-dic en lo que deriva de sus reglas; el resto, HIPÓTESIS para
el requerimiento]

| Se puede probar | Nunca se prueba |
|---|---|
| El texto de una tarjeta o un botón | Que el dinero cuadre, que una venta ocurra entera, que un negocio no vea a otro |
| Qué práctica se destaca | Quitarle a un grupo una función de gestión (vender, cobrar, emitir, sus reportes) |
| El orden de las tareas del inicio | El precio que paga una dueña frente a otra por lo mismo |
| La hora de un aviso, dentro de su tope | Textos de impuestos o legales distintos para cada grupo |
| Cuántos días de reserva trae la semana | Un diseño que use el miedo a perder, aunque «funcione» |
| El nombre del botón del camino | Cualquier cosa que el abogado no haya visto, si toca datos sensibles |

El precio va en la columna de «nunca» por la promesa pública: «sus números
solo pueden proponerle un plan más barato, nunca uno más caro» (sección 13).
Dos dueñas que se cuentan lo que pagan no deben descubrir que el sistema las
trató distinto. [DECIDIDO 11-dic: la promesa; la prohibición de probar
precios, recomendación de la brújula]

#### Cómo se hace bien

- **El negocio es la unidad, no la persona.** La dueña y su equipo comparten
  datos y se hablan. Si una vendedora ve la versión A y la dueña la B, la
  prueba se contamina. [APROBADO: RF-CST-08, «la medición compara negocios,
  nunca personas»]
- **El grupo de comparación es chico, fijo y elegido al azar.** De fábrica, el
  10 % de los negocios nuevos. [APROBADO: RF-CST-08]
- **La semilla del sorteo se guarda como dato.** Así cualquiera puede
  reproducir quién cayó en qué grupo, y dos pruebas se cruzan en un diseño de
  2 x 2 sin pisarse. [DECIDIDO 11-dic, versión corregida de las prácticas]
- **El tamaño mínimo se escribe antes de empezar.** Para distinguir 2 % de 5 %
  hacen falta unas 800 dueñas por grupo; para distinguir 2 % de 3 %, unas
  3.800 (`camino-de-crecimiento-evidencia.md` §6). La ola 3 da de alta
  tiendas de 5 en 5. Con tan pocas, una prueba no tiene fuerza para ver
  efectos chicos. Si el tamaño no alcanza, se decide por diseño y se dice
  así, sin fingir certeza. [HIPÓTESIS]
- **Se mira también en las semanas 8 a 12.** Lo nuevo entusiasma unas
  semanas. Una función puede pasar la prueba de la cuarta semana por pura
  novedad, sin dejar un hábito. [APROBADO: RF-CST-08]
- **Las medidas de alerta pesan tanto como la principal.** Ventas mínimas
  seguidas, anulaciones después de un hito, diferencias de cierre, avisos
  apagados, dueñas que apagan los reconocimientos, la proporción de «Hoy no
  vendí». Si la cifra principal sube y las alertas también, la función está
  enseñando a hacer trampa. [APROBADO: RF-CST-08; ampliado por el día
  confirmado]
- **Cada prueba tiene su ficha:** qué se prueba, su cifra principal, sus
  alertas, el tamaño mínimo, la fecha de cierre y qué se hará con cada
  resultado. Escribir antes qué se hará evita leer el resultado como
  convenga. [HIPÓTESIS de diseño]
- **El resultado se publica dentro del equipo, también el que salió mal.**
  Una práctica que no movió nada se retira y se anota por qué. Así se aprende
  más rápido que la competencia, que es la ventaja (9.1). [DECIDIDO 11-dic]

**Un ejemplo de ficha:**

```
Prueba: un día de reserva frente a ninguno, en la semana del negocio.
Grupos: negocios nuevos que ven la semana, mitad y mitad, al azar.
Cifra principal: proporción de días confirmados sobre días de atención,
  semanas 8 a 12.
Alertas: proporción de «Hoy no vendí»; dueñas que apagan la semana.
Tamaño mínimo: por calcular antes de empezar.
Si gana la reserva: queda de fábrica.
Si no hay diferencia: queda la reserva, porque no castiga.
Si pierde la reserva: se discute en la mañana con el equipo.
```

### 9.5 Lo que permite la ley

Nada de esto es una opinión legal. Es lo que el equipo sabe hoy, con sus
fuentes, y las preguntas que van al abogado. Los números de artículo del
reglamento salen de una traducción automática y **el abogado los coteja con
el texto oficial** antes de citarlos afuera (verificación de datos y ley del
11-dic-2026, sección 23). [ABIERTO]

**Tres hechos que cambian el diseño:**

1. **Las ventas de una dueña sin RUC o con RUC 10 son sus ingresos, y los
   ingresos económicos son un dato sensible** (Ley 29733, art. 2.5). Un dato
   sensible pide consentimiento por escrito, que puede ser electrónico
   (reglamento, art. 8). Los datos de una empresa con RUC 20 quedan fuera de
   esta ley (art. 2.16). Como 86,8 % de las mypes no tiene RUC (ComexPerú con
   ENAHO 2024; sección 2), casi todo el plan gratis cae en la categoría más
   protegida. [DECIDIDO 11-dic: tratarlas como sensibles hasta que el
   abogado diga otra cosa]
2. **De los datos de las clientas, colaboradoras y proveedores de cada
   negocio, Coddvisor es solo el encargado.** El responsable es el negocio.
   El encargado no puede usarlos para fines propios ni pasarlos a terceros
   (reglamento, art. 31.1). Por eso las comparaciones y la medición salen
   solo de las cifras del propio negocio, nunca del DNI de una boleta o del
   fiado de una vecina. [DECIDIDO 11-dic]
3. **Lo anonimizado de verdad queda fuera del consentimiento** (Ley, art.
   14.8). Pero anónimo es solo el resultado ya sumado, que no se puede volver
   a separar por negocio. Un seudónimo no es anónimo. La ley peruana no fija
   un mínimo de negocios: el 10 es un criterio de diseño, no una exigencia
   legal. Como referencia, una política de salud de EE. UU. prohíbe mostrar
   celdas con menos de 11 personas ([CMS](https://www.hhs.gov/guidance/document/cms-cell-suppression-policy)).
   [DECIDIDO 11-dic: mínimo de 10]

**Cada actividad, con lo que pide:**

| Actividad | Qué pide | Fuente | Estado |
|---|---|---|---|
| Conteos sin persona (nivel 1) | Nada: no es dato personal | Ley 29733, art. 2.4 | [DECIDIDO 11-dic] |
| Recorridos con seudónimo (nivel 2) | Aviso con finalidad, destinatario, país y plazo; opción de apagar | Reglamento, arts. III.4 y 6.1; Ley, art. 14.5 | [ABIERTO: si basta el contrato o pide consentimiento] |
| Enviarlos a un proveedor fuera del país | Permitido cuando es necesario para la relación contractual, que nombra la «mejora y soporte del servicio» | Ley, art. 15.4 | [ABIERTO: abogado] |
| Asignar un negocio a un grupo de prueba | El aviso dice que Coddvisor prueba sus funciones con grupos de negocios | RF-CST-08 | [APROBADO] |
| Usar las ventas para comparar | Consentimiento aparte, solo para esa finalidad, revocable; quien no acepta no pierde el servicio | Reglamento, arts. 3.2, 3.3, 8 y 10 | [DECIDIDO 11-dic: «quien comparte, recibe»] |
| Mostrar la comparación | Solo el resultado sumado, con mínimo y sin montos | Ley, art. 14.8; libre competencia, D. Leg. 1034 | [DECIDIDO 11-dic] |
| Indicadores de mercado entre competidores | Empezar por indicadores que no son precios; revisar la guía de colaboración entre competidores de Indecopi (11-jun-2026) antes de lanzar | [Garrigues](https://www.garrigues.com/es_ES/noticia/peru-indecopi-orienta-colaboracion-competidores-traves-guia-fija-test-dos-pasos), [Cuatrecasas](https://www.cuatrecasas.com/es/latam/publico/art/publicacion-guia-colaboracion-competidores) | [ABIERTO: nadie leyó la guía completa] |
| Avisos del negocio en el teléfono | Son del servicio, no promoción; las novedades de Coddvisor van aparte, apagadas de fábrica | Ley 32323; RF-CST-06; RF-CST-09 | [APROBADO: RF-CST-06 y RF-CST-09] |
| Reconocimientos sin valor | No son una promoción comercial | Ley 29571 y D. Leg. 1044; RF-CST-09 | [APROBADO: revisión legal antes de lanzar] |

**Por qué «quien comparte, recibe» y no «quien usa gratis, entrega».** El
reglamento dice que si un servicio se condiciona a entregar datos que no son
indispensables para darlo, el consentimiento deja de ser libre (art. 3.2).
Pero ofrecer un beneficio a cambio del consentimiento no le quita la libertad
a un adulto (art. 3.3). Entonces el plan gratis no puede pedir sus ventas a
cambio de ser gratis. Sí puede ofrecer las comparaciones a quien aporta sus
cifras. Quien dice que no, sigue usando todo. [DECIDIDO 11-dic]

Así se lo pregunta el sistema. Es el mismo texto de 17.4: hay uno solo.

```
¿Quiere ver cómo le va frente a tiendas parecidas?

Para eso sumamos sus cifras, sin su nombre, con las de
al menos 10 tiendas de su rubro y su zona. Nadie ve
sus montos, sus precios ni su nombre. Ni nosotros los
mostramos a nadie.

Puede apagarlo cuando quiera en Mi cuenta.
Si no acepta, Coddvisor funciona igual.

[Sí, quiero compararme]   [Ahora no]
```

Si toca «Ahora no», todo sigue igual. Ningún botón se apaga y no se le
vuelve a preguntar cada día. [DECIDIDO 11-dic]

**Lo que no se puede, nunca.** [DECIDIDO 11-dic]

- Vender datos, sumados o no.
- Usar la medición para ofrecer crédito o dar puntajes. Coddvisor no presta,
  no da puntajes y no envía en lote. Dar historial de forma habitual podría
  convertirlo en una central de riesgos regulada (Ley 27489). [APROBADO: D34]
- Mandar al Estado un dato de un negocio. Las cifras de impacto salen por
  grupos y sin negocio (sección 16).
- Medir con un proveedor que no esté declarado antes del primer evento.

**Las multas son reales.** Una infracción grave se multa con más de 5 y hasta
50 UIT (reglamento, art. 133, según la traducción). La autoridad informó
multas por más de S/ 11 millones en 2025
([gob.pe](https://www.gob.pe/institucion/minjus/noticias/1331848-anpd-impuso-multas-por-mas-de-s-11-millones-y-reforzo-la-proteccion-de-datos-personales-durante-el-2025)).
Para una empresa que empieza, una sola multa grave cuesta más que un año de
servidores.

**Lo que se hace antes de encender las comparaciones:** [HIPÓTESIS:
recomendación de la verificación de datos y ley]

- La evaluación de impacto, que el reglamento recomienda para datos
  sensibles y perfiles (art. 40).
- Una versión nueva del aviso de privacidad por cada finalidad nueva.
- La inscripción del banco de datos que corresponda
  (`propuestas/banco-de-datos-personales.md`).
- Las respuestas del abogado a las preguntas de abajo.

**Las preguntas que van al abogado** (junto con las de D27):

1. ¿Las ventas diarias de una persona natural son «ingresos económicos» aunque
   no se muestren por persona? Recomendación mientras tanto: tratarlas como
   sensibles.
2. ¿La medición por cuenta entra en la excepción del contrato (art. 14.5) o
   pide consentimiento?
3. ¿El consentimiento para comparar se puede dar con un toque, o el dato
   sensible pide un método más fuerte (art. 8)?
4. ¿Qué dice la guía de Indecopi sobre mostrar a competidores indicadores
   sumados de su zona?
5. Cotejar con el texto oficial los artículos del reglamento citados aquí.

### 9.6 Cómo vuelve a la dueña lo que se aprende

Si lo aprendido no vuelve a la dueña, no se junta. [DECIDIDO 11-dic] Estos
son los caminos de vuelta:

| Lo que se aprende | Cómo vuelve a ella |
|---|---|
| En qué paso se traban las dueñas al registrarse | Un registro más corto la próxima semana |
| Qué práctica mueve la adopción y cuál no | Solo le llegan tarjetas que sirvieron; las que no, se retiran |
| Qué días vende más su zona | H-02, con su paso concreto |
| Qué texto del aviso se entiende mejor | El texto que funcionó pasa a todas |
| Cuántos días de reserva sostienen la semana | La fábrica de la semana del negocio |
| Qué tarjeta del inicio nadie abre | Se quita, y su pantalla carga más rápido |

**Cómo se le cuenta.** Una vez al año, y cuando cambie algo grande, el
sistema le dice qué se mejoró con lo aprendido, sin cifras de nadie:

```
Este año mejoramos Coddvisor con lo que aprendimos de miles de tiendas.
Ahora cerrar el día toma un toque menos.
Gracias por compartir. Sus ventas siguen siendo solo suyas.
```

[HIPÓTESIS: mensaje por probar; va por el canal del servicio, nunca como
promoción]

### 9.7 Lo que falta escribir

[DECIDIDO 11-dic en lo que hay que hacer; ABIERTO en cuándo y quién]

| Falta | Dónde | Por qué no puede esperar |
|---|---|---|
| El requerimiento de la medición de uso, con sus dos niveles, lo prohibido y el envío en lotes | Requerimiento nuevo, código por asignar según `requerimientos/LEEME.md`, ola 1 | Lo que no se mide desde la ola 1 no se reconstruye |
| Sentry declarado y sin datos personales | `propuestas/datos-personales.md`, RNF-PRI-03 y el aviso | Ya está en el stack y hoy no figura en la lista |
| El requerimiento de las comparaciones y su catálogo | Requerimiento nuevo, ola 3 | La sección 8.6 es diseño, no regla que revise una prueba |
| La ficha de cada prueba al azar | Junto al plan de cada función, en `arquitectura/funciones/` | Escribir antes qué se hará con cada resultado |
| La captura desde la ola 1 de rubro, zona y hora del aparato con su marca | Los requerimientos de la ola 1 que registran ventas | Sin ellos, las prácticas y «creció» no se pueden calcular después |
| La consulta al abogado | Con las preguntas de D27 | Varias decisiones de esta sección esperan su respuesta |

> DECIDÍ: medir el uso desde la ola 1 en dos niveles, probar con grupos al
> azar por negocio, y sumar las ventas solo de quien acepta compartir.
>
> DESCARTÉ: grabar pantallas y usar un proveedor de analítica con su
> configuración de fábrica, porque capturaría datos de las clientas de cada
> negocio, de los que Coddvisor solo es encargado. Y no medir nada hasta
> tener escala, porque lo que no se midió no se reconstruye.
>
> SE ROMPE SI: una sesión agrega un evento «para depurar» que lleva el
> nombre de un producto o el monto de una venta, y nadie lo nota. Por eso los
> eventos son una lista cerrada como dato, y una prueba revisa que ningún
> evento lleve un campo fuera de la lista.

---

---

Anterior: [8. Cómo engancha: el consejero, la constancia, las prácticas comparables, los logros y el camino de crecimiento](08-como-engancha-consejero-constancia.md) | [Índice](LEEME.md) | Siguiente: [10. Estética e identidad](10-estetica-e-identidad.md)
