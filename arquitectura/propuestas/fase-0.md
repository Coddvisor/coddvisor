# Propuesta: la Fase 0, a quién le hablamos

Estado: **propuesta para aprobar**. No es código, migración ni contratación.

Responde seis preguntas de la fundadora del 10 de diciembre de 2026:

1. ¿Cuál es el dolor más grande de formalizarse y por qué no lo hacen?
2. ¿Cuántos usan tecnología para operar, y cómo operan?
3. ¿Qué es lo más útil para ellos, y qué debe entrar en la ola 1 para cada
   régimen (sin RUC, Nuevo RUS y con RUC)?
4. ¿Qué tanto debe parecerse a una aplicación con rachas y puntos para que
   vuelvan cada día?
5. ¿Cuál es la mayor satisfacción que les podemos dar?
6. ¿Quiénes manejan los negocios y cómo les hablamos?

Y una que no hizo: **¿quién paga?**

La evidencia, con sus fuentes, está en [fase-0-evidencia.md](fase-0-evidencia.md).
Lo que no se pudo confirmar está marcado allí.

## Lo que ya estaba decidido y esta propuesta respeta

| Decisión | Dónde |
|---|---|
| El primer rubro es la tienda de ropa y calzado | `../bases/07-primer-alcance.md` (3-dic-2026) |
| La ola 1 sirve a negocios sin RUC y del Nuevo RUS con talonario. Con RUC en otro régimen, solo se registran hasta la ola 2 | `07-primer-alcance.md` |
| Paga primero la tienda con RUC de 1 a 5 personas, después de la ola 2. Sin RUC y Nuevo RUS usan gratis | `modelo-de-negocio.md`, L2 y L3 (7-dic-2026) |
| Nunca se bloquea una venta por pasar un límite: se avisa | `modelo-de-negocio.md`, RF-TRI-05 |
| La promesa: «cada noche sabe cuánto ganó su tienda» | `lienzo-de-coddvisor.md` |

La evidencia de esta propuesta **confirma** esas decisiones y encuentra dos
huecos: la promesa de la noche no tiene un requerimiento que la cumpla, y el
segmento que paga no está medido.

## En corto

1. **No se formalizan porque no ven para qué**, no por el impuesto. Ocho de cada
   diez dicen que «no es necesario» o que su negocio es muy pequeño. El
   impuesto lo nombra el 2 % al 5 %. Y regalarles el trámite no los mueve: en
   Lima, con todo pagado, solo 1 de cada 4 sacó su licencia.
2. **El dolor de todos los días es otro: no saber cuánto ganan.** El 76,5 % no
   anota nada. Coddvisor vende «saber cuánto ganó», y la formalización llega
   sola cuando le paga a la dueña: una clienta que pide boleta, un crédito.
3. **Operan con su propio celular**, casi nunca con computadora, y el local
   casi nunca tiene internet propio. La ola 1 ya está diseñada así.
4. **Sin rachas diarias ni puntos.** La recompensa de un sistema de gestión ya
   existe: ver la plata. Una racha rota castiga el día sin ventas y hace
   abandonar.
5. **El momento central es el cierre de la noche**, y la ola 1 no lo tiene
   completo: muestra lo cobrado, no lo ganado.
6. **Quien paga gana poco.** Una tienda de comercio promedio gana unos S/ 893 al
   mes. El plan Emprende (S/ 69) sería el 7,7 % de eso. La tienda que pague
   tendrá que ganar varias veces el promedio.
7. **Nada de esto está probado con personas.** Es lectura de encuestas y
   experimentos. Antes de abrir la ola 1 van 18 entrevistas en el lugar
   (abajo, «La guía de entrevistas»).

## 1. El dolor de formalizarse

**Respuesta corta.** No ven para qué. El costo es concreto: la cuota, el
contador, la licencia, la inspección y emitir desde el primer día. El
beneficio es abstracto y, según ComexPerú, cada vez se percibe menos. Los
experimentos de Lima, Brasil y Sri Lanka dicen lo mismo: dar información o
pagar el trámite no formaliza. Formaliza que ganar algo concreto lo pida.

**Por grupo:**

| Grupo | El dolor de formalizarse | Lo que lo movería |
|---|---|---|
| Sin RUC | «No es necesario»; quizá miedo a ser visto *(hipótesis)* | Ver con sus cifras cuánto pagaría en el Nuevo RUS (S/ 20 o S/ 50) y qué gana: dar boleta a quien la pide |
| Nuevo RUS | El tope: no puede dar factura, tener dos locales ni pasar de S/ 8,000 al mes | Saber antes de llegar al tope cuánto pagaría en el siguiente régimen |
| Con RUC | Ya pasó: su dolor es cumplir (emitir, declarar, el contador) | Que el cumplimiento salga solo de la venta |

**Lo que cambia en Coddvisor:** nada se vende como «formalícese». Se vende
como «sepa cuánto gana». El paso al régimen siguiente se muestra con cifras
cuando la dueña lo necesita, y nunca se bloquea nada (RF-TRI-05 ya lo pide).

## 2. Tecnología

**Respuesta corta.** El 91,3 % de las personas usa celular y nueve de cada diez
entran a internet por él. Solo el 37,8 % de los hogares tiene computadora. En
2022, solo el 5,9 % de las mypes con local tenía internet en el local. Las
redes y WhatsApp son su vitrina: para dos de cada tres tiendas de ropa
estudiadas en Gamarra, son la principal plataforma digital.

| Grupo | Cómo opera hoy *(se infiere; se prueba en campo)* |
|---|---|
| Sin RUC | Celular propio, cuaderno o memoria, efectivo y Yape, ventas por WhatsApp |
| Nuevo RUS | Lo mismo, más el talonario de boletas |
| Con RUC | Celular, y a veces una computadora con ticketera en el mostrador; un contador externo |

**Lo que cambia en Coddvisor:** nada nuevo. La ola 1 ya es primero el
celular, vende sin conexión y se mide en un Android de gama baja (EX-20). Falta
medir lo que nadie midió: si la tienda con RUC usa computadora en el
mostrador. Si la mayoría la usa, la caja en computadora sube de prioridad.

## 3. Lo más útil, y la ola 1

**Respuesta corta.** Lo que funciona en los experimentos es concreto y diario:
contar la plata y separar la del negocio de la de la casa. La teoría contable
no movió nada. Mejorar los registros tampoco subió la ganancia (Karlan y
Valdivia, Lima y Ayacucho). Por eso Coddvisor promete que **sabrá** cuánto
gana, no que ganará más.

**La hipótesis del núcleo común se confirma en el papel.** La ola 1 ya es un
solo núcleo (vender, cobrar con varios medios, fiado, stock, caja del día y
ganancia por prenda) donde el régimen es un dato:

| Grupo | Lo que cambia por régimen | Dónde |
|---|---|---|
| Sin RUC | No sale nada hacia la clienta | RF-TRI-03 |
| Nuevo RUS | Su boleta de talonario; aviso al acercarse al tope | RF-TRI-04, RF-TRI-05 |
| Con RUC | Solo se registra hasta que la ola 2 emita | RF-TRI-06 |

**Lo que sobra:** nada. **Lo que falta:**

1. **La ganancia del día al cerrar la caja.** La promesa del lienzo es «cada
   noche sabe cuánto ganó». La ola 1 muestra lo cobrado (RF-REP-04) y la
   ganancia por prenda (RF-REP-01), pero ningún requerimiento junta las dos al
   cierre. Lo cobrado no es lo ganado: falta restar el costo. Es la decisión
   F3, abajo.
2. **Cobrar el fiado sin pasar vergüenza** con un mensaje que el sistema
   redacta. Hoy el saldo vencido va a «Por resolver» (RF-VEN-07), pero sin
   mensaje. Choca con RF-TRI-03 para el negocio sin RUC, y espera la opinión
   del tributarista. No se propone para la ola 1: se prueba en las
   entrevistas (H7).

**Lo que se adelanta:** nada, hasta tener las entrevistas.

## 4. Cuánto parecerse a una aplicación con rachas

**Respuesta corta.** Poco. Los puntos y las insignias tienen efectos pequeños y
no atraen gente nueva. Una racha intacta ayuda, pero una rota hace abandonar,
sobre todo a quien se culpa. Un recordatorio rinde cuando nombra algo
concreto de la persona: en el Perú, el que nombraba su meta subió el ahorro
16 %, y el genérico no hizo nada.

**Seis principios:**

| | Principio | Cómo se ve | Ya existe |
|---|---|---|---|
| G1 | **Progreso real, nunca puntos ni insignias.** La recompensa es ver su plata | «Hoy cobró S/ 1,284.50. Sube 12 % frente al martes pasado» | RF-REP-04 |
| G2 | **Sin rachas diarias.** Si se muestra la constancia, es por semana y solo cuenta los días que abrió la caja. Nunca se muestra una racha rota | «Esta semana cerró la caja los 5 días que abrió» | No: propuesta |
| G3 | **El recordatorio nombra lo suyo**, en soles | «Le faltan S/ 271.00 para su meta»; «Hoy vence lo que le deben 2 clientas: S/ 180.00» | RF-REP-05, RF-VEN-07 |
| G4 | **Se celebra con texto, en su momento**, sin animaciones que demoren | «Pasó su meta por S/ 320.00»; «Su caja cuadró al céntimo» | RF-REP-05, en parte |
| G5 | **Nada premia registrar más.** Ni ventas contadas, ni metas de uso | No existe «registró 50 ventas» | Propuesta |
| G6 | **Lo malo se dice claro, sin color de error** | «Baja 8 % frente al martes pasado» | RF-REP-04 |

G5 es el más importante. La ventaja que eligió el modelo es el historial
comprobado: ventas que cuadran con sus comprobantes (L7). Un premio por
registrar más invita a registrar ventas falsas, y envenena justo ese
historial.

**Cómo se mide** (las cinco cifras del lienzo ya cuentan los cierres):

- Cuántas de cada 100 cierran la caja el primer día, en la primera semana y
  en el primer mes.
- Semanas con 3 cierres o más. Es la misma vara de la prueba de la ola 3 (6
  de cada 10 tiendas en su cuarta semana).
- Días hasta el primer cierre que cuadra.

## 5. La mayor satisfacción

**Respuesta corta.** Cerrar la noche sabiendo cuánto ganó hoy, con la caja
cuadrada al céntimo. Es lo que el lienzo ya promete y lo que el experimento
de los dos cajones dejó a la dueña: contar el del negocio y saber la
ganancia. Nadie lo midió en el Perú: se prueba en las entrevistas (H5).

**Le siguen, como hipótesis:**

- Cobrar el fiado sin pasar vergüenza (H7).
- Saber qué se está acabando antes de que la clienta lo pida (RF-CAT-11).
- Pasar la meta del mes (RF-REP-05).
- Dar boleta en segundos a quien la pide, en el Nuevo RUS o con RUC (ola 2).

## 6. Quiénes son y cómo hablarles

Los datos de todos: la mitad son mujeres, y en comercio casi tres de cada
cuatro. Tienen 44 años en promedio, 46 en comercio, con secundaria completa. La
mitad empezó por necesidad y es jefe de hogar. Ocho de cada diez de sus
trabajadores son familiares sin sueldo.

Cinco perfiles. Todos son **hipótesis** que prueban las entrevistas.

| Perfil | Quién es | Cuántos | Su día | Su tecnología | Lo que le duele | Cómo hablarle | Por dónde llega |
|---|---|---|---|---|---|---|---|
| **La tienda con RUC** (la que paga) | Tienda de ropa o calzado de 1 a 5 personas, en RER o RMT. Dueña de unos 45 años | **Sin medir.** No se encontró el número de tiendas de ropa con RUC en el país | Abre, vende con 1 a 3 vendedoras, cobra en efectivo, Yape y tarjeta, cierra | Celular; a veces computadora y ticketera | No sabe si ganó; la caja no cuadra; el contador le pide papeles | De usted, con sus cifras en soles. Sin jerga contable (EX-01) | Proveedores, el contador, Talento, otra dueña |
| **La comerciante sin RUC o del Nuevo RUS** (la base gratis) | Puesto en un mercado o galería, o tienda en su casa. Dueña de unos 46 años, secundaria | La mayoría de los negocios: el 86,8 % de las mypes no tiene RUC | Compra al por mayor, vende, fía a clientas conocidas | Su celular, cuaderno o nada; Yape | No sabe cuánto gana; el fiado que no vuelve | Frases cortas, una idea, ejemplos de su puesto. Lo que entiende ella lo entiende todo el mundo (`04-experiencia.md`) | La comunidad, las herramientas gratis, otra comerciante |
| **Quien vende por redes** | Más joven, sin local (el 52,2 % de las mypes no tiene local) | Sin medir | Publica, responde mensajes, envía | Celular, siempre | Los pedidos se pierden en los chats; no sabe qué stock tiene | Igual, de usted. `04-experiencia.md` deja el trato de usted por probar con usuarios, y aquí más que en ningún perfil | Redes y comunidad |
| **La hija o el hijo que instala** | Joven de la familia que ayuda en el negocio | Entre 30 % y 40 % de los padres aprendió tecnología de sus hijos | No decide el negocio, decide la herramienta | Nativo del celular | Le toca enseñar y arreglar todo | Lo que le sirve a la dueña, no lo que le sirve a él | Redes, Talento |
| **El contador** | Atiende a varios negocios chicos con RUC | Más de 63 mil colegiados; a cuántos negocios atiende, sin medir | Pide cuadernos y fotos a fin de mes y declara | Computadora | Pierde días ordenando lo que le llega | Como colega: el archivo listo cada mes, y él sigue siendo el contador | Uno o dos estudios contables (modelo, canales) |

La tienda con RUC y la comerciante pueden ser **la misma persona en dos
momentos**: la base gratis de hoy es la tienda que paga de mañana. Por eso el
plan Gratis no es caridad: es el camino.

## 7. Quién paga

**Respuesta corta.** Lo que ya decidió el modelo se sostiene: paga la tienda con
RUC, y el resto usa gratis. Pero el modelo cuenta con un segmento que nadie
ha medido.

Las cifras:

- Una mype de comercio gana en promedio S/ 10,717 al año: unos S/ 893 al mes.
- Emprende, a S/ 69, sería el 7,7 % de esa ganancia (69 ÷ 893). Negocio, a
  S/ 129, el 14,4 %.
- Un contador externo para un negocio en el RER o el RMT cobra de S/ 100 a
  S/ 450 al mes *(sin confirmar)*. Coddvisor no lo reemplaza: le llega el
  archivo listo.
- El modelo supone que un negocio Gratis cuesta S/ 7.20 al mes. Esa cifra es
  de comprobantes, que el negocio sin RUC no emite: su costo real es el de
  servidores y ayuda, y no está medido.

**Se infiere.**

1. La comerciante promedio no puede pagar. Quien pague será una tienda que
   gana varias veces el promedio, con RUC y con vendedoras. Es justo la Puerta
   2 del modelo.
2. La base gratis solo tiene sentido si su costo es casi cero y si algunas
   pasan a pagar. Las dos cosas están sin medir.
3. Una aplicación no se adopta porque sea gratis: en Colombia, 4 de cada 100
   tenderos invitados la usaron. La base gratis no crece sola. Necesita
   acompañamiento, la comunidad o el contador.

## Las decisiones de la fundadora

Cada una con lo que recomiendo, lo que descarto y cuándo se rompe.

### F1. ¿Para quién es la ola 1?

1. *(Recomendada)* **Mantener lo decidido:** la ola 1 gratis para la tienda de
   ropa sin RUC y del Nuevo RUS; paga la tienda con RUC desde la ola 2.
   - Ganas: el producto se prueba todos los días con la base más grande antes
     de cobrar; respeta las olas completas.
   - Pagas: no hay ingreso hasta la ola 2, y el costo de atender gratis está
     sin medir.
2. **Adelantar emitir (ola 2) para cobrar antes** a la tienda con RUC.
   - Ganas: ingreso antes.
   - Pagas: rompe «una ola se termina antes de la siguiente», y la tienda con
     RUC compara con sistemas que ya emiten.
3. **Abrir la ola 1 a bodegas y menús.**
   - Ganas: más negocios.
   - Pagas: la ola 1 está escrita para prendas (talla y color); se pierde el
     foco que eligió la fundadora el 3-dic.

- **Decidí:** la salida 1, con las entrevistas antes de abrir la ola 1.
- **Descarté** adelantar la ola 2, porque cobra antes a costa de una tienda que
  todavía no tiene la venta completa, que es lo que se usa todo el día.
- **Se rompe si** las entrevistas muestran que la tienda de ropa con RUC de 1
  a 5 personas casi no existe fuera de Gamarra, o que la mayoría ya paga un
  sistema que emite y no lo dejaría.

### F2. Los seis principios de gamificación

1. *(Recomendada)* **Aprobar G1 a G6** como regla de diseño, y llevarlos a
   `04-experiencia.md` en su propia solicitud.
2. **Agregar rachas diarias y puntos** para llamar la atención.
3. **No fijar nada** y decidir pantalla por pantalla.

- **Decidí:** la salida 1.
- **Descarté** las rachas diarias, porque castigan el día sin ventas y, rotas,
  hacen abandonar; y los puntos por registrar, porque invitan a ventas falsas
  y dañan el historial comprobado.
- **Se rompe si** en las entrevistas la mayoría dice, con un ejemplo de su
  propia vida, que una racha la haría volver y que el día sin ventas no la
  haría sentir mal (H6).

### F3. La ganancia del día en el cierre

1. *(Recomendada)* **Un requerimiento nuevo para la ola 1:** al cerrar la caja,
   el dueño ve cuánto ganó hoy, la suma de la ganancia de cada prenda vendida
   (RF-REP-01). Si alguna prenda no tiene costo, lo dice y no muestra una
   ganancia completa. Se escribe con `/especificar` en su propia solicitud. Lo
   aprueba un administrador, porque cambia lo que pide la ola 1, y su
   estimación se recalcula.
2. **Dejarlo para la ola 3.**
3. **Mostrar solo lo cobrado**, como hoy.

- **Decidí:** la salida 1.
- **Descarté** mostrar solo lo cobrado, porque lo cobrado no es lo ganado: una
  dueña que vendió S/ 1,000 en polos de S/ 700 de costo ganó S/ 300, no
  S/ 1,000. Mostrar los S/ 1,000 como si fueran ganancia la engaña.
- **Se rompe si** la mayoría de las tiendas no carga el costo de lo que vende.
  Entonces la cifra sale incompleta casi siempre, y el momento central depende
  de que el ingreso de mercadería con costo (RF-CAT-09) sea fácil.

### F4. Hacer las entrevistas antes de abrir la ola 1

1. *(Recomendada)* **18 entrevistas y 3 contadores** con la guía de abajo, por
   el equipo, sin contratar a nadie.
2. **Una encuesta por internet** a dueños.
3. **No hacerlas** y aprender con los pilotos.

- **Decidí:** la salida 1.
- **Descarté** la encuesta por internet, porque solo responde quien ya está
  en internet y quiere responder, y no se ve cómo opera la tienda; y esperar
  a los pilotos, porque para entonces la ola 1 ya está construida.
- **Se rompe si** no se consiguen tiendas sin RUC que hablen con confianza.
  Entonces el miedo a SUNAT y a perder un programa social (H2, H3) queda sin
  respuesta, y hay que buscarlas por la comunidad o por otra dueña.

Si se quiere agradecer a cada persona con algo, es un gasto, y lo decide la
fundadora.

## La guía de entrevistas

### A quién buscar

| Grupo | Cuántos | Dónde |
|---|---|---|
| Tienda de ropa o calzado con RUC (RER o RMT), de 1 a 5 personas | 6 | 2 en Lima, 2 en Trujillo y 2 en Arequipa |
| Tienda de ropa o calzado sin RUC o del Nuevo RUS | 6 | Puestos de mercado, galerías y tiendas en casa, en las mismas ciudades |
| Vende ropa por redes, sin local | 3 | Donde se consigan |
| Otro rubro: una bodega, un menú y un oficio | 3 | Para ver si el núcleo común sirve fuera de la ropa |
| Contador que atiende negocios chicos | 3 | Aparte, con su propia guía corta |

**Preguntas para elegir:**

1. ¿Qué vende? ¿Hace cuánto tiene el negocio?
2. ¿Tiene RUC? ¿En qué régimen? (Si no sabe, cuenta como dato.)
3. ¿Cuántas personas trabajan, contándose usted?
4. ¿Tiene local, puesto o vende desde su casa?
5. ¿Conoce a alguien de Coddvisor? Mejor si no: así dice lo que piensa, y no lo
   que quiere oír quien pregunta.

Que haya mujeres en por lo menos dos de cada tres tiendas, porque en comercio
son el 73,6 %. Y por lo menos tres personas de más de 50 años.

### Antes de empezar

- Pida permiso para mirar y tomar notas. No grabe sin permiso.
- En las notas no van nombres: «ropa RUC 1», «mercado 2». Tampoco fotos de
  cuadernos con nombres de clientas ([datos-personales.md](datos-personales.md)).
- Unos 45 minutos, en una hora tranquila. Nunca en la hora de más venta.
- **No muestre Coddvisor hasta el final.** Primero se entiende su día.
- **Pregunte por lo que hizo, no por lo que haría.** «¿Qué hizo la última vez
  que una clienta no le pagó?» y no «¿Usaría un recordatorio?». Lo que la
  gente dice que haría casi nunca es lo que hace.

### El guion

**Su día (15 minutos)**

1. Cuénteme ayer, desde que abrió hasta que cerró.
2. ¿Cómo supo cuánto vendió ayer? Muéstreme, si quiere.
3. ¿Y cuánto le quedó de ganancia la semana pasada? ¿Cómo lo sabe?
4. ¿Qué hace cuando la plata de la caja no le cuadra?
5. ¿La plata del negocio y la de la casa están juntas o separadas?

**Lo que le duele (10 minutos)**

6. ¿Cuál fue el peor momento del negocio el mes pasado?
7. ¿Fía? ¿Qué hizo la última vez que alguien no le pagó a tiempo?
8. ¿Qué es lo que más tiempo le quita, aparte de vender?

**El RUC (5 minutos; solo si hay confianza)**

9. (Sin RUC) ¿Alguna vez pensó en sacar su RUC? ¿Qué pasó?
10. (Sin RUC) ¿Conoce a alguien a quien le fue mal o bien al sacarlo?
11. (Nuevo RUS o RUC) ¿Por qué lo sacó? ¿Qué cambió?

**Su tecnología (5 minutos)**

12. ¿El celular es suyo o del negocio? ¿Quién más lo usa?
13. ¿Qué usa del celular para el negocio? Muéstreme.
14. ¿Tiene computadora en el negocio? ¿Para qué la usa?
15. ¿Quién le instaló las aplicaciones que usa? ¿Quién le enseña?

**Lo que paga (5 minutos)**

16. ¿Qué paga cada mes por el negocio, aparte de la mercadería? (Contador,
    internet, ticketera, un sistema.)
17. ¿Alguna vez pagó por una aplicación o un sistema? ¿Lo dejó? ¿Por qué?

**Al final, con Coddvisor a la vista (5 minutos)**

18. Muestre cuatro tarjetas en papel: «Cuánto ganó hoy», «Lo que le deben»,
    «Lo que se está acabando» y «Su meta del mes». Pregunte: si solo pudiera
    ver una cada noche, ¿cuál? ¿Por qué?
19. Muestre «Esta semana cerró la caja los 5 días que abrió» y una racha de
    días seguidos. ¿Cómo se sentiría con cada una el día que no vende?
20. Diga el precio de Emprende: S/ 69 al mes. ¿Qué tendría que darle para que
    valga eso? (Un «sí» aquí vale poco; vale más lo que hoy paga, la pregunta 16.)

### Qué observar

- Dónde anota: cuaderno, celular, papelitos o nada.
- Cómo confirma un pago por Yape: mira el celular, pide la captura o confía.
- El celular: tamaño, si la pantalla está rota, si tiene datos o usa el wifi de
  alguien.
- Si hay impresora, ticketera, computadora o lector de códigos.
- Quién más atiende, y si es familia.
- Qué hace al cerrar: si cuenta la plata, si anota algo.

### Las hipótesis y lo que las refutaría

| | Hipótesis | La refuta si... |
|---|---|---|
| H1 | El dolor diario es no saber cuánto gana, no la formalización | La mayoría dice su ganancia de la semana pasada y explica cómo la sabe con cifras (pregunta 3) |
| H2 | No sacan RUC porque no ven para qué, no por el impuesto | Más de 2 de las 6 tiendas sin RUC nombran el miedo a SUNAT o al impuesto como la razón (preguntas 9 y 10) |
| H3 | El miedo a perder un programa social frena a algunas | Ninguna de las 6 tiendas sin RUC ni de las 3 de otro rubro lo menciona |
| H4 | La dueña opera con su propio celular, sin computadora | 3 o más de las 6 tiendas con RUC usan a diario una computadora en el mostrador (pregunta 14) |
| H5 | El cierre con la ganancia del día es lo que más valoran | Menos de la mitad elige «Cuánto ganó hoy» en la pregunta 18 |
| H6 | Una racha diaria haría sentir mal el día sin ventas | La mayoría dice que la racha la haría volver y que el día sin ventas no le importaría (pregunta 19) |
| H7 | Cobrar el fiado da vergüenza, y un mensaje redactado ayudaría | Menos de un tercio fía, o quienes fían no cuentan nada difícil al cobrar (pregunta 7) |
| H8 | La hija o el hijo instala y enseña la tecnología | En menos de 1 de cada 4 negocios otra persona instaló las aplicaciones (pregunta 15) |
| H9 | El contador recomendaría un sistema que le deje el archivo listo | Ninguno de los 3 contadores lo haría, o pide algo que el sistema no puede dar |
| H10 | La tienda con RUC paga hoy por algo que Coddvisor reemplaza o mejora | Menos de la mitad de las 6 tiendas con RUC paga hoy algo mensual aparte del contador (pregunta 16) |
| H11 | El núcleo común sirve fuera de la ropa | La bodega, el menú o el oficio describen un día que la ola 1 no puede registrar |

### Después

Las notas van a una sesión de trabajo con este pedido: «Escriba los hallazgos
de la Fase 0 con las notas de las entrevistas». El resultado es
`fase-0-hallazgos.md`, con la tabla de hipótesis llena (confirmada, refutada o
sin respuesta) y lo que cambia en esta propuesta. Va en su propia solicitud.

## Lo que esta propuesta no hace

- No cambia requerimientos ni bases. F2 y F3, si se aprueban, van cada una en
  su propia solicitud.
- No trata los topes por régimen ni la barra de consumo, que van aparte.
- No contrata ni compra nada.
