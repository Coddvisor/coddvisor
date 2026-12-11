# La brújula de Coddvisor

[Índice](LEEME.md)

## 4. Para quién: el embudo y los regímenes

### El embudo

[DECIDIDO 11-dic, decisión 19, y pizarra del 11-dic]

Coddvisor empieza por abajo y sube con la dueña.

```
1. Negocios sin RUC (informales)          ← la base gratis, por donde se empieza
2. Nuevo RUS                               ← la base gratis
3. Negocios con RUC: RER y RMT (mypes)     ← donde aparecen los que pagan
4. Régimen General                         ← si hay éxito
```

Cada escalón es la misma dueña, más adelante. La bodega sin RUC de hoy es el
Nuevo RUS de mañana, y la tienda con dos vendedoras en el RMT de pasado
mañana. Coddvisor quiere estar en los cuatro momentos, con el mismo
historial.

**El primer rubro son las tiendas de ropa y calzado** [APROBADO:
`07-primer-alcance.md`]. Se eligió porque el equipo conoce el rubro de
adentro. Después del primer tramo vendrían restaurantes, bodegas y
minimarkets [HIPÓTESIS: `propuestas/modelo-de-negocio.md`].

**La ola 1 se diseña para el negocio sin RUC**, y el Nuevo RUS la usa igual.
Los negocios con RUC en otro régimen, en la ola 1, solo se registran y cargan
su catálogo; venden desde la ola 2 [APROBADO: `07-primer-alcance.md`, ola 1;
RF-TRI-06].

¿Por qué empezar por abajo y no por quien ya paga? Tres razones:

1. **Ahí está el problema más grande.** El 76,5 % no anota nada (sección 2).
2. **Ahí está el historial más largo.** Quien empieza con Coddvisor sin RUC
   llega al RUC con años de ventas anotadas. Ese historial es la ventaja más
   difícil de copiar (sección 6).
3. **Ahí no hay nadie.** Los sistemas de gestión de pago para pymes no
   diseñan para quien no tiene RUC.

### ¿Hasta dónde llega el embudo?

[ABIERTO, con recomendación] La reunión del 11-dic dibujó el embudo hasta
«los clientes más corporativos, los RUC 20 en régimen general». El
repositorio hoy no pasa de la mype de 1 a 40 personas (`cruce.md`, punto 21).

Recomendación: **el régimen general entra en la brújula como horizonte, no
como ola**. El producto no se diseña para la empresa grande durante los
próximos tres años. Pero nada en el modelo de datos puede impedir que un
negocio crezca hasta ahí: el régimen es un dato con fecha (RF-TRI-02), no un
tipo de cliente distinto.

### Los regímenes, como datos

Las cifras de esta tabla son una **foto al 11-dic-2026**. En el sistema, cada
tope, categoría y cuota es un dato con su norma y su vigencia: cuando la ley
cambia, se carga el valor nuevo y el programa no se toca [APROBADO: RF-TRI-05,
RF-TRI-07, RNF-CFG-01]. Los topes que la ley pone en UIT se guardan en UIT,
nunca en soles.

UIT de 2026: **S/ 5.500** (D.S. 301-2025-EF,
[El Peruano](https://busquedas.elperuano.pe/api/visor_html/2469116-1)). La de
2027 suele publicarse a mediados de diciembre; se carga como dato con vigencia
desde el 1-ene-2027.

| | Sin RUC | Nuevo RUS | RER | RMT | Régimen General |
|---|---|---|---|---|---|
| **Tope** | No aplica | **S/ 8.000 al mes y S/ 96.000 al año, en ventas y también en compras**, cada cifra por separado. Además: un solo local y activos fijos de hasta S/ 70.000 | S/ 525.000 al año, en ingresos o en compras | **1.700 UIT** de ingresos netos al año | Sin tope |
| **Qué paga** | Nada | Cuota de **S/ 20** si ventas o compras del mes (la mayor) llegan a S/ 5.000; **S/ 50** hasta S/ 8.000. Reemplaza al IGV y a la renta | 1,5 % mensual de renta, más IGV | Pago a cuenta del **1 %** hasta 300 UIT al año. Impuesto anual: 10 % hasta 15 UIT y 29,5 % sobre el exceso. Más IGV | Pagos a cuenta (1,5 % o coeficiente), 29,5 % anual, más IGV |
| **Qué puede emitir** | Ningún comprobante de pago | Solo boletas y tickets, **nunca factura**. Una sola factura lo saca del régimen | Boletas y facturas | Boletas y facturas | Boletas y facturas |
| **¿Electrónico obligado?** | No aplica | **No.** Puede emitir boleta electrónica gratis (SEE-SOL y la app Emprender SUNAT) si quiere | Sí, desde el día de inscripción en el RUC | Sí, desde el día de inscripción | Sí, desde el día de inscripción |
| **Libros** | Ninguno | Ninguno | Registros de ventas y compras | Hasta 300 UIT: Registro de Ventas, Registro de Compras y Libro Diario simplificado. Más arriba, más libros | Contabilidad completa según ingresos |
| **Norma** | Reglamento de Comprobantes de Pago | D. Leg. 937, arts. 3.1, 7, 8, 12.1, 16 y 18 | [gob.pe/6989](https://www.gob.pe/6989-regimen-especial-de-renta-rer) | D. Leg. 1269 ([PDF](https://www.sunat.gob.pe/legislacion/mypeIR/dl1269.pdf)) | Ley del Impuesto a la Renta |
| **Qué hace Coddvisor (ola 1)** | Anota ventas, gastos y fiado; medidor del régimen; guía del RUC. Nada sale hacia la clienta (RF-TRI-03) | Talonario, aviso de topes y medidor (RF-TRI-04, 05 y 07) | Se registra y carga su catálogo; vende desde la ola 2 (RF-TRI-06) | Igual que RER | Horizonte, sin ola |

Fuentes de la tabla: `v-tributario.md` y `p2-rus-y-emision.md`
(verificaciones del 11-dic, con el texto de las normas); RF-TRI-05 y
RF-TRI-07; para el Nuevo RUS,
[SUNAT](https://www.sunat.gob.pe/legislacion/rus/rus.pdf); para la emisión,
la R.S. 000075-2026
([PDF](https://www.sunat.gob.pe/legislacion/superin/2026/000075-2026.pdf)). El
pago a cuenta del Régimen General, los registros del RER y la norma de la columna «Sin RUC» vienen de conocimiento general y conviene
confirmarlo con un contador.

### Lo que la tabla esconde y la dueña debe saber

**1. El tope del Nuevo RUS también mira las compras.** Una tienda que compra
fuerte para la campaña de diciembre puede salir del régimen sin haber vendido
de más. Y si las compras pasan el tope, la SUNAT presume ventas no declaradas
sin admitir prueba en contra (D. Leg. 937, art. 18). Por eso el aviso de
RF-TRI-05 mira las cuatro cifras desde el 10-dic-2026 [APROBADO: RF-TRI-05,
cambio del 10-dic].

Ejemplo del aviso (cifras de cuando se escribió RF-TRI-05):

```
Las compras de noviembre pasaron el tope del mes del Nuevo RUS.

Compró S/ 9,000.00 y el tope del mes es S/ 8,000.00.
Noviembre ya no cabe en el Nuevo RUS. El régimen nuevo se elige
en este mismo mes. Converse con su contador.

Puede seguir vendiendo como siempre.
```

**2. «300 UIT y se pasan» es un error.** Se dijo en la reunión del 11-dic. El
RMT llega hasta 1.700 UIT. Las 300 UIT solo cambian la tasa del pago a cuenta
y los libros [Fuente: D. Leg. 1269; `v-tributario.md`, punto 3].

**3. «MYPE» quiere decir dos cosas.** El RMT es un régimen tributario. La Ley
30056 define micro y pequeña empresa para lo laboral, con otros cortes
(microempresa hasta 150 UIT, pequeña hasta 1.700 UIT de ventas). Todo texto
dice de cuál habla [HIPÓTESIS: los cortes de la Ley 30056 no se verificaron de
nuevo el 11-dic; confirmarlos].

**4. La boleta electrónica del Nuevo RUS ya es gratis, desde hace años.** En
la reunión se dijo que la SUNAT «podría abrir la puerta para boletear gratis».
La puerta ya está abierta: SEE-SOL existe desde la R.S. 188-2010 y tiene app
para el celular [Fuente: `v-tributario.md`, punto 5]. Por eso Coddvisor no
vende «boletas gratis»: compite contra la SUNAT y pierde. Vende **«su boleta
sale sola de la venta que ya anotó»** (ola 2).

**5. Elegir la boleta electrónica en el Nuevo RUS es casi irreversible.** Si la
dueña la elige, desde el sexto mes queda designada como emisora electrónica y
no puede deshacerlo. Mientras siga en el RUS puede seguir usando papel; si
sale y vuelve, pierde esa opción (Informe SUNAT 060-2022, nota 8; R.S. 300-2014,
art. 4.1 d; desde el 1-ene-2027, R.S. 000048-2026, art. 8.2) [APROBADO:
`p2-rus-y-emision.md`, verificado con el texto oficial]. La pantalla se lo
dice **antes** de que elija.

**6. Desde el 1-ene-2027, la clienta gana por pedir boleta electrónica.** Quien
pide boleta electrónica con su DNI recibe el 1 % de su compra para su pensión.
No cuentan las boletas de más de S/ 700 ni las de papel, y el consumo tiene un
tope de 8 UIT al año (Ley 32123, arts. 35 y 36.1,
[texto](https://www.leyes.congreso.gob.pe/Documentos/2021_2026/ADLP/Texto_Consolidado/32123-TXM.pdf);
la fecha de inicio sale del D.S. 189-2025-EF, fuente secundaria). Es el primer
beneficio concreto que hará que las clientas pidan boleta, y con eso, que la
dueña quiera emitirla [Fuente: `p2-rus-y-emision.md`, sección 4].

**7. Salir del Nuevo RUS obliga a emitir electrónico desde el mes siguiente.**
Desde el 1-jun-2026, quien sale del RUS es emisor electrónico desde el día 1
del mes siguiente, y quien se inscribe en RER, RMT o General lo es desde el
día de inscripción (R.S. 000075-2026). El paso del RUS al RUC no admite
improvisar: Coddvisor debe tener lista la emisión antes [APROBADO:
`v-tributario.md`, punto 5].

**8. El «truco» de varios RUS en la familia.** En la reunión del 10-dic se
habló de repartir el negocio entre familiares para que cada uno quede bajo el
tope. Puede ser fraccionamiento indebido según el D. Leg. 937. **El producto
nunca lo enseña ni lo sugiere** [DECIDIDO 11-dic, decisión 20; APROBADO:
`propuestas/camino-de-crecimiento.md`].

**9. La ley puede cambiar pronto.** El MEF anunció cambios al RUS y al RER, y
el Marco Macroeconómico Multianual 2026-2029 menciona un régimen único para
las mypes. A diciembre de 2026 no hay norma publicada (`v-tributario.md`,
alertas). Por eso la propuesta de valor **no se ata a que el Nuevo RUS exista
tal como es hoy**. Se ata a «saber cuánto gana», que vale en cualquier
régimen.

### Quién usa gratis y quién paga

Esta es la distinción que más fácil se pierde, y la que más cuesta perder.

[DECIDIDO 11-dic, decisión 19] **Siempre se separan dos poblaciones**: quiénes
usan Coddvisor gratis y quiénes pagan. Sumarlas infla el mercado unas diez
veces (`v-mercado.md`, «Lo que nadie preguntó»).

| | Quiénes son | Cuántos hay (con su fuente) | Qué esperamos de ellos |
|---|---|---|---|
| **Usan gratis (la base)** | Negocios sin RUC y del Nuevo RUS | Unos 5,3 millones sin RUC (ComexPerú, ENAHO 2024). Inscritos en el Nuevo RUS: **dato en conflicto**, entre 0,7 y 2 millones según la fuente (`v-tributario.md`, alertas) | Que sepan cuánto ganan, que crezcan, que recomienden. El historial que acumulan es la base del foso (sección 6) |
| **Pueden pagar** | Negocios que necesitan más intensidad: más cajas, sedes, integrantes o comprobantes. Casi siempre, mypes con RUC | Mypes formales: **0,8 millones** según la ENAHO o **2,34 millones** según PRODUCE con el registro de la SUNAT. Casi el triple de diferencia (`v-mercado.md`, punto 1) | Que paguen porque el negocio les rinde más, no porque se les cortó algo |
| **Nunca pagan** | Quien busca trabajo en Talento, los contadores como canal, la comunidad, las herramientas gratis | | Que traigan negocios |

Sobre la cifra de mypes formales: la ENAHO cuenta negocios que operan; el
registro de la SUNAT cuenta RUC inscritos, incluidos los que casi no se
mueven. **La brújula usa la ENAHO** para tener una sola fuente coherente, y lo
dice cada vez [HIPÓTESIS: recomendación de `v-mercado.md`].

Y aun dentro de los formales, quien puede pagar gana poco. Una mype de
comercio promedio gana unos **S/ 893 al mes** (sección 2). Pagará la tienda
que gane varias veces el promedio [APROBADO: `propuestas/fase-0.md`,
conclusión 6].

### El régimen nunca cambia el precio

[DECIDIDO 11-dic, decisión 7]

Esta es la decisión que más se aparta de lo dicho en las reuniones, y hay que
entender por qué.

En la reunión del 11-dic se propuso: «los negocios pequeños no pagan nada
hasta cierto tope de ventas, y los más grandes financian la operación». La
fundadora mantuvo el **objetivo** (que pague quien genera más) y corrigió el
**instrumento**:

- **Lo que cambia el precio es la intensidad de uso**: cuántas cajas a la
  vez, cuántas sedes, cuántos integrantes, cuántos comprobantes. Nunca las
  ventas anotadas ni el régimen.
- **La línea de los S/ 8.000** no se mide con lo que la dueña anota. Se
  comprueba con la **salida del Nuevo RUS en el padrón de la SUNAT**: quien
  vende más está obligado por ley a salir y a emitir electrónicamente (R.S.
  000075-2026).
- **Regla para RF-PLA**, con su prueba: «las ventas, los gastos o la cantidad
  de ventas anotadas nunca cambian el precio ni consumen una cuota». Es un
  cambio a la vista que pide esta brújula (sección 21).

Por qué no un escalón en S/ 8.000 anotados, con un ejemplo de tienda: una
dueña que vendió S/ 8.100 en diciembre descubre que, si anota S/ 7.999, se
ahorra S/ 49,90 del plan Emprende. Esconder S/ 101 le sale a cuenta. Ese día su
historial deja de ser verdad, el medidor del régimen miente y su expediente
ante un banco pierde valor. Además, nadie puede comprobar el efectivo ni el
Yape, y el cobro se siente como otra SUNAT. Ya existe amontonamiento de
negocios justo bajo los topes tributarios (BID WP 970; Kleven y Waseem,
2013): un escalón de precio en el mismo lugar lo agravaría [DECIDIDO 11-dic,
decisión 7].

### Los planes, en una tabla

[DECIDIDO 11-dic, decisión 7, como hipótesis para pilotos] El detalle y el
porqué de cada cifra están en la sección 13. Aquí, solo lo que ayuda a ver
quién está en cada plan.

| Plan | Precio al mes, con IGV | Para quién, típicamente | Intensidad |
|---|---|---|---|
| **Básico** | S/ 0 | La dueña sola o con una ayudante; sin RUC o del Nuevo RUS | 1 caja a la vez, 1 sede, 3 integrantes |
| **Emprende** | S/ 49,90 | La tienda que vende todo el día con un equipo chico | 2 cajas, 1 sede, 5 integrantes |
| **Negocio** | S/ 99,90 | La tienda con dos locales | 4 cajas, 2 sedes, 15 integrantes |
| **Empresa** | S/ 249,90 | La pequeña cadena | 10 cajas, 5 sedes, 50 integrantes |

Los cuatro planes traen **todas las funciones**. El límite se aplica al crear
(una caja nueva, una sede nueva), nunca al operar: lo que existe sigue
vendiendo [DECIDIDO 11-dic, decisión 7].

Al pasar al RUC fuera del Nuevo RUS, la dueña recibe **3 meses de Emprende
como premio**. Después se le propone el plan mostrándole sus cifras. Si no
paga, sigue vendiendo y viendo todo con los topes del Básico [DECIDIDO 11-dic,
decisión 7].

Ejemplo de cómo se ve un contador de intensidad:

```
Integrantes con acceso propio: 2 de 3

[Invitar a alguien más]
```

Y cuando quiere crear algo que su plan no trae:

```
Su plan trae 1 caja a la vez. Puede probar una segunda caja
gratis por 30 días.

Las ventas de su caja de siempre no se detienen.

[Probar 30 días]   [Ahora no]
```

### Cuántos negocios hacen falta

[DECIDIDO 11-dic, decisión 9] El detalle está en la sección 14. Lo que importa
para entender el embudo:

- El gasto fijo es de unos S/ 26.400 al mes. Con un margen de unos S/ 49 por
  negocio que paga (S/ 49,16, `p2-economia-del-gratis.md`, sección 3), hacen
  falta unos 540 negocios pagando: **unos 550** en números redondos. No 267:
  esa cifra sale de S/ 26.400 ÷ S/ 99 sin IGV, y no resta descuentos,
  comisión del cobro ni costo de atender. Además usa los precios viejos
  (S/ 69, 129 y 249).
- Se planifica con **3 a 5 de cada 100 negocios activos pagando**, no 9.
- Con 5 de cada 100: **unos 11.000 negocios activos**. Cálculo: 550 ÷ 0,05.

Por eso el embudo no es un dibujo bonito: es la cuenta del negocio. Sin una
base gratis grande, no hay quien pague. Y sin un motor que traiga esa base,
no hay base (sección 15, la prioridad número uno).

### Quiénes son, de carne y hueso

[HIPÓTESIS: los cinco perfiles de `propuestas/fase-0.md`, sección 6, a probar
en las entrevistas]

| Perfil | Cómo es | Qué le duele | Cómo le hablamos |
|---|---|---|---|
| **La comerciante sin RUC o del Nuevo RUS** (la base gratis) | Puesto en un mercado o galería, o tienda en su casa. Unos 46 años, secundaria | No sabe cuánto gana; el fiado que no vuelve | Frases cortas, una idea, ejemplos de su puesto |
| **La tienda con RUC** (la que paga) | Ropa o calzado, de 1 a 5 personas, en RER o RMT. Unos 45 años | No sabe si ganó; la caja no cuadra; el contador le pide papeles | De usted, con sus cifras en soles, sin jerga contable |
| **Quien vende por redes** | Más joven, sin local (el 52,2 % de las mypes no tiene local) | Los pedidos se pierden en los chats; no sabe qué stock tiene | Igual de claro. El trato de usted se prueba aquí más que en ningún perfil |
| **La hija o el hijo que instala** | Joven de la familia que ayuda | Le toca enseñar y arreglar todo | Lo que le sirve a la dueña, no lo que le sirve a él |
| **El contador** | Lleva los números de varios negocios | Pedir papeles cada mes | Canal: nunca paga, y trae negocios |

Una regla que sale de esta tabla [APROBADO: `04-experiencia.md`]: **lo que
entiende la comerciante del mercado lo entiende todo el mundo**. Si se diseña
para la persona con más miedo a equivocarse, la tienda con RUC también
trabaja más rápido.

---

---

Anterior: [3. Misión, visión y la promesa](03-mision-vision-promesa.md) | [Índice](LEEME.md) | Siguiente: [5. Propuesta de valor](05-propuesta-valor.md)
