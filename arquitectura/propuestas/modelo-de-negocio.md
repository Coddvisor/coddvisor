# El modelo de negocio de Coddvisor, en un lienzo

Estado: **borrador del 7-dic-2026. Decididas el 7-dic-2026: L1, L2, L3 y L4
(la salida recomendada en las cuatro). Por decidir: L5 a L8.** Ordena en
los nueve bloques de un lienzo de modelo de negocio lo que dicen la memoria
para inversionistas (v20, anexo A13), las bases y las propuestas de este
repositorio, y lo que de verdad está construido. Donde esas fuentes no
coinciden, lo dice y propone una salida. Las ocho decisiones que el lienzo no
puede cerrar solo están al final, cada una con tres salidas y una
recomendación.

El lienzo limpio, para leer en un minuto, es `lienzo-de-coddvisor.md`; este
documento es su respaldo, línea por línea.

Cuando se aprueben, este documento manda sobre el anexo A13 de la memoria, y
el A13 se corrige para que diga lo mismo.

## Coddvisor en una frase

**Coddvisor es el sistema donde un negocio chico del Perú vende, paga a su
gente y sabe cuánto ganó, y donde encuentra a quién contratar.** Empieza
gratis y cobra cuando el negocio crece.

El problema: la mayoría de los negocios chicos lleva sus cuentas en un
cuaderno o en ninguna parte, y los que usan sistemas pagan varias piezas
sueltas que no se hablan entre sí. El mercado: unos 1.79 millones de negocios
que podrían pagar (memoria, A10).

La frase para el público, de usted, sin prometer lo que todavía no existe:

> Venda, pague a su gente y sepa cuánto ganó. Todo en uno, y gratis para
> empezar.

«Datos que le abren puertas» sale de la frase hasta que haya un aliado
financiero firmado (decisión L7). Además chocaba con «Puerta 1» y «Puerta 2».

## Cómo leer cada línea: cuatro estados

El A13 usa tres marcas, y «Probado en CAYLA» se lee como «Coddvisor ya lo
hace». No es así: lo probado es el sistema propio de CAYLA. En este
repositorio la venta y la emisión son las olas 1 y 2, pendientes. Por eso
son cuatro:

| Marca | Quiere decir |
|---|---|
| **[CAYLA]** | Funciona todos los días en el sistema propio de CAYLA. En Coddvisor, todavía por construir |
| **[HECHO]** | Construido en Coddvisor y con su prueba (`pnpm verificar` o `npm run verificar`) |
| **[DECIDIDO]** | Decidido, todavía por construir o contratar |
| **[HIPÓTESIS]** | Lo validan los pilotos o una medición. Puede resultar falso |

## Quién paga, quién usa y quién trae a quién

Coddvisor tiene varias caras. El A13 hablaba solo de «negocios», y dentro de
cada negocio hay personas distintas con motivos distintos.

| Cara | Qué es para Coddvisor | ¿Paga? | Qué gana por usarlo |
|---|---|---|---|
| **El dueño o la dueña** | El cliente: decide y paga | Sí, desde Emprende | Saber cuánto ganó, por sede; pagar a su gente sin dudas |
| **La encargada** | Usuaria diaria: abre y cierra la caja | No | Caja que cuadra sola; menos culpa cuando falta plata |
| **El integrante** | Usuario: marca asistencia, vende | No | Ve lo que se le paga y por qué; encuentra trabajo en Talento |
| **Quien busca trabajo** | La otra cara de Talento | Nunca | Postular con pruebas de lo que sabe hacer |
| **El contador** | Canal: presenta negocios y recibe su archivo | No, entra gratis | El archivo listo cada mes, sin pedirlo |
| **La comunidad** | Canal: atrae a quien todavía usa cuaderno | No | Respuestas en palabras de dueño |

Las caras que no pagan existen para traer o retener a la que paga. Ninguna
cara se vende a otra: los datos de los negocios no se venden (memoria, p20), y los de las
personas los protege la ley de datos personales.

## Los nueve bloques

### 1. Segmentos de clientes

- [DECIDIDO] **Primer rubro: tiendas de ropa y calzado**, con varias sedes,
  tallas y colores, como CAYLA (decisión del 3-dic-2026). Probado en un solo
  negocio: fuera de CAYLA es hipótesis.
- [HIPÓTESIS] **Puerta 2, la primera que paga:** negocios de 1 a 5 personas
  que venden y cobran, con RUC. Entran por la venta y la caja.
- [DECIDIDO] **Los pilotos son solo de la Puerta 2,** y pagan después de la
  ola 2, cuando Coddvisor ya emite comprobantes (L2 y L3).
- [HIPÓTESIS] **Puerta 1, cuando exista la planilla en Coddvisor:** negocios
  de 6 a 40 personas que pagan planilla. Llega cuando la planilla tenga su
  ola, con los tres regímenes (L3).
- [DECIDIDO] **Usan gratis y son la base:** Nuevo RUS con talonario y
  negocios sin RUC, a los que sirve la ola 1. No dejan ingreso al empezar;
  pasan a pagar cuando crecen.
- [DECIDIDO] **Talento:** negocios con RUC activo de cualquier rubro que
  contratan, y personas mayores de 18 que buscan trabajo (ola 5, en
  construcción).
- [HIPÓTESIS] **Dónde:** Trujillo, Arequipa y Lima, donde CAYLA tiene
  tiendas.
- [HIPÓTESIS] **Después del tramo 2 de la ronda:** restaurantes, bodegas y
  minimarkets. **Solo si llegan:** más de 40 personas o de 6 sedes, con plan a
  medida.

### 2. Propuesta de valor

Para la Puerta 2 (vende y cobra):

- [CAYLA] Una venta pone al día el cajón, el inventario y el comprobante.
- [CAYLA] La ganancia del mes y por sede, explicada sol por sol.
- [CAYLA] Emite la boleta y deja listo el archivo para el contador, sin
  reemplazarlo.
- [DECIDIDO] Avisa lo que se acaba y, si el mes dejó pérdida, lo dice claro,
  con lo que más pesó y qué se puede hacer.
- [DECIDIDO] Vende sin internet y sube la venta cuando vuelve la señal.

Para la Puerta 1 (paga planilla):

- [HIPÓTESIS] La planilla pasa de dos o tres días a una tarde. Es un estimado del
  fundador, no una medición, y solo en el régimen de pequeña empresa.
- [DECIDIDO] La asistencia alimenta la planilla y cada pago se explica.

Para quien contrata y quien busca trabajo (Talento):

- [HECHO] Publicar un aviso con sueldo, nunca bajo el mínimo, verlo en la
  lista pública y recibir postulaciones (Talento R1 a R3: 15 de 19
  requerimientos con prueba al 7-dic-2026).
- [DECIDIDO] Lo que falta de la ola 5: RF-TAL-11, 13, 14 y 17.
- [DECIDIDO] «Su próximo paso, con pruebas»: la persona muestra lo que sabe
  hacer y el negocio contrata con menos riesgo.

Frente a las otras opciones:

- [HIPÓTESIS] Frente al cuaderno, que también es gratis y fácil: cuadra la
  caja sola, emite la boleta y avisa lo que se acaba.
- [HIPÓTESIS] Frente a las piezas sueltas: un negocio de 8 personas paga
  S/ 129 en lugar de S/ 194 a 346, con un solo dato y sin copiar de una a
  otra.
- [HIPÓTESIS] Seis meses de ventas que cuadran con sus comprobantes, un
  historial que un banco o una caja podría evaluar. Coddvisor no presta ni
  promete el crédito.

### 3. Canales

- [HECHO, en Coddvisor/web] **Nos conocen:** siete herramientas gratis en
  coddvisor.com, que dan el resultado sin pedir correo: cierre de caja, IGV,
  gratificación, CTS, vacaciones, costo real de un integrante e inventario por
  talla y color. Las laborales todavía no tienen revisión externa (decisión
  L6).
- [HECHO] **Nos encuentran:** la comunidad, con 94 preguntas de ejemplo.
  Preguntar y crear una cuenta, todavía por construir. Falta confirmar que
  esté abierta al público (decisión L6).
- [DECIDIDO] **Talento trae negocios:** quien publica un aviso ya tiene
  cuenta, empresa y local en Coddvisor. Es la segunda puerta de entrada al
  sistema.
- [HIPÓTESIS] **Nos presentan:** los proveedores de CAYLA (hasta 5 de los 10
  pilotos) y uno o dos estudios contables.
- [HIPÓTESIS] **Gremios y ferias de moda y calzado.**
- [HIPÓTESIS] **Nos recomiendan:** cuando el recomendado empieza a pagar, los
  dos reciben un mes del plan Emprende (hoy, S/ 69).
- [HIPÓTESIS] Sin publicidad pagada hasta el tramo 2 (plan de la memoria;
  falta la decisión escrita).

Falta en todos: cuántos negocios se espera de cada canal por mes y quién del
equipo es dueño de cada uno. Hacen falta unos 16 negocios nuevos al mes
(decisión L8).

### 4. Relación con los clientes

- [DECIDIDO] **Al llegar:** la herramienta gratis da el resultado sin pedir
  correo.
- [DECIDIDO] **Cada día:** cada pantalla enseña algo, y el dueño aprieta el
  botón.
- [CAYLA] **El asistente** explica y sugiere. En Coddvisor no existe todavía
  ni tiene ola; su nombre no puede ser el de otro negocio.
- [HIPÓTESIS] **Si se traba:** en Gratis, guías; desde el plan que se decida,
  una persona del equipo por WhatsApp (decisión L8).
- [HIPÓTESIS] **En el piloto:** las 1 o 2 tiendas de la tanda A, acompañadas
  con visitas del mismo equipo que construye; las 3 a 5 de la tanda B, solas
  (07-primer-alcance). Sin comisiones.
- [DECIDIDO] **Si se va:** si un plan más barato le alcanza, se lo decimos;
  se lleva sus datos y se da de baja sin trabas.

### 5. Fuentes de ingreso

Del sistema de gestión (vender, caja, planilla):

- [HIPÓTESIS] **Mensualidad, con IGV:** Gratis S/ 0, Emprende S/ 69, Negocio
  S/ 129 y Empresa S/ 249. A medida, precio por definir. Supuesto para las
  cuentas: S/ 99 promedio sin IGV. Estos precios todavía no son datos en la
  base (`configuracion.plan` no tiene precio).
- [DECIDIDO] **Nada aparte** por sede, persona, carga inicial ni
  capacitación, salvo en el plan a medida. Nunca se bloquea una venta por
  pasar un límite: se avisa y se ofrece el plan siguiente.
- [HIPÓTESIS] **Para quedarse:** pagando el año, dos meses sin costo; los
  primeros 1,000 que paguen conservan su precio 12 meses.
- [HIPÓTESIS] **Para empezar:** pilotos de tres meses a mitad de precio.
  Por separado: los inversionistas del tramo 1 con negocio, mitad de precio
  por 24 meses; y seis cupos de S/ 5,000 con medio programa por 12 meses.

De Talento (decidido con la fundadora el 5-dic-2026):

- [DECIDIDO, choca con RF-TAL-05] Publicar es gratis hasta que la zona tenga
  suficientes avisos. Hoy RF-TAL-05 y la ola 5 dicen que las publicaciones
  salen del plan: si se confirma, se cambian en la misma solicitud
  (decisión L4).
- [DECIDIDO] **Pagar sueldos con Coddvisor**, mediante un socio supervisado,
  es el motor de ingreso de Talento. Es un servicio aparte, no un cobro por
  persona del sistema de gestión: la regla «nada aparte» vale para sus planes
  (decisión L4).
- [HIPÓTESIS] Su precio: S/ 5 por integrante pagado en el mes, con las dos
  primeras personas gratis, y S/ 4 más por integrante en el equipo con
  beneficios. El piloto lo mide antes de cobrar.

Lo que no trae ingreso, a propósito:

- [DECIDIDO] Las herramientas gratis, la comunidad, los contadores y quien
  busca trabajo no pagan nunca.
- [HIPÓTESIS] **A futuro:** un banco o una financiera regulada, solo con
  alianza firmada y permiso del dueño cada vez. No entra en las proyecciones.

### 6. Recursos clave

- [CAYLA] **El conocimiento probado:** dos sistemas con 250 pantallas y
  14,836 cambios en cuatro meses; las reglas laborales en uso diario, con 403
  archivos de pruebas automáticas, y las tributarias en uso diario. Pasarían a Coddvisor con la cesión del
  código, antes del cierre del tramo 1 (todavía no ocurre). Qué se hace con ese código, decisión
  L1.
- [HECHO] **El sistema nuevo:** el monorepo, con sus cimientos (dinero exacto,
  colores y medidas, el núcleo de la base) y Talento R1 a R3. Es el producto
  que usarán los negocios.
- [CAYLA] **CAYLA, el negocio de prueba diaria:** 2,383 comprobantes, 12 mil
  movimientos de inventario y de 20 a 30 personas en planilla.
- [HIPÓTESIS] **El equipo:** cuatro fundadores hoy y siete personas con el
  tramo 1. La dedicación de tres fundadores todavía es de palabra.
- [HIPÓTESIS] **El dinero:** S/ 240 mil de los inversionistas del tramo 1
  para los 12 meses del plan, y S/ 60 mil de un fundador para la etapa de
  prueba antes del cierre (S/ 300 mil en total). El A13 lo resume mal.
- [DECIDIDO] **La marca coddvisor.com.**
- [HIPÓTESIS] **La confianza escrita:** la Constitución de Coddvisor, que
  será pública (hoy en borrador, fuera de este repositorio).

### 7. Actividades clave

En el orden en que de verdad se hacen hoy:

1. [HECHO] Talento R1 a R3 (publicar, lista pública y postular), sobre los
   cimientos (ola 0, abierta). [DECIDIDO] Lo que falta de la ola 5: RF-TAL-11,
   13, 14 y 17.
2. [DECIDIDO] Vender y caja (ola 1), después emitir comprobantes (ola 2). Sin
   la ola 2, Coddvisor no puede cobrar a nadie con comprobante.
3. [DECIDIDO] Lo propio de la tienda de ropa (ola 3) y los canales de venta
   (ola 4).
4. [DECIDIDO] La planilla y la asistencia, con los tres regímenes: después de
   los pilotos, en una ola que todavía no tiene número (L3).
5. [DECIDIDO] Acompañar: visitas a los pilotos y atención por WhatsApp.
6. [DECIDIDO] Hacer y mantener las herramientas gratis, con la ley al día:
   cada fórmula laboral firmada por un revisor externo.
7. [HIPÓTESIS] Medir las cinco cifras del negocio (abajo) y publicar el
   informe de impacto anual, el primero en marzo de 2028.

### 8. Socios clave

- [CAYLA] **CAYLA:** es el negocio de prueba diaria y ya emite con un
  proveedor de comprobantes.
- [HIPÓTESIS] Cede su código antes del cierre del tramo 1 (decisión L1) y
  presenta a sus proveedores.
- [DECIDIDO] **Proveedor de comprobantes de Coddvisor ante SUNAT:** valida boletas y
  facturas. Proveedor y tarifa, por cerrar (decisión L5). Si no responde, la
  venta sigue y el comprobante sale después, dentro del plazo.
- [DECIDIDO] **Cobro de la mensualidad:** un proveedor peruano que cobre con
  tarjeta y Yape, por elegir. Mientras tanto, pagos confirmados a mano.
- [DECIDIDO] **Socio de pagos supervisado** para pagar sueldos desde Talento.
- [HECHO] **La nube:** base de datos y servidores en São Paulo, repositorio
  y revisiones automáticas. [DECIDIDO] Las cuentas de inteligencia artificial
  y el sitio, que vive en Coddvisor/web.
- [HIPÓTESIS] **Uno o dos estudios contables**, con acceso gratis y sin
  comisión.
- [HIPÓTESIS] **Revisor laboral externo y colegiado**, por contratar: falta
  la decisión escrita y su presupuesto.
  **Abogado y contador externos** para la sociedad, la oferta privada y los
  datos personales.
- [HIPÓTESIS] **Aliado financiero regulado por la SBS:** evalúa y asume el
  riesgo; Coddvisor no presta.
- [DECIDIDO] **Requisito de todos:** la empresa constituida. Sin ella no se
  cobra ni se emite.

### 9. Estructura de costos

- [HIPÓTESIS] **Personas, el costo más grande:** S/ 157 mil de los S/ 240 mil
  del tramo 1. El mismo equipo construye, atiende y visita.
- [HIPÓTESIS] **Gasto al mes:** de S/ 10,700 a S/ 23,000 con 7 personas; con
  los sueldos de los fundadores, S/ 26,400.
- [HIPÓTESIS] **Cómputo e inteligencia artificial:** S/ 40 mil en 12 meses.
- [HIPÓTESIS] **Comprobantes:** unos S/ 0.08 cada uno a tarifa pública. A
  ese precio, un negocio que usa todos los comprobantes de su plan cuesta más
  de lo que paga: Negocio, S/ 120 contra S/ 109.32 sin IGV; Empresa, S/ 320
  contra S/ 211.02. Un negocio Gratis cuesta S/ 7.20 al mes (decisión L5).
- [HIPÓTESIS] **Lo que se regala:** el plan Gratis, los pilotos y los
  descuentos a mitad de precio, dos meses del pago anual y S/ 69 por
  recomendación. El descuento a inversionistas puede generar impuesto sobre
  ingreso no cobrado, hasta S/ 93,692, sin presupuesto todavía.
- [HIPÓTESIS] **Fijos chicos:** abogado y contador, S/ 8 mil; revisión
  laboral, por cotizar; llegar a los negocios, S/ 9 mil, lo primero que se
  recorta.
- [HIPÓTESIS] **Sin medir:** lo que cuesta atender a cada negocio.

## Las cinco cifras que dicen si funciona

El A13 no las tiene, y sin ellas nadie sabe en un minuto si el negocio
cierra. Se miden desde el primer piloto:

| Cifra | Hoy | Meta propuesta |
|---|---|---|
| Costo de atender a un negocio al mes (cómputo, comprobantes, soporte) | Sin medir | Menos del 20 % de lo que paga |
| Paso de Gratis a pago | Sin supuesto peruano; afuera, 3 a 5 de cada 100 | Medir en los pilotos antes de fijarla |
| Negocios que dejan de pagar al mes | Referencia de pymes: unos 4 de cada 100 | Menos de 3 de cada 100 |
| Costo de traer un negocio, por canal | Sin medir | Menos de tres meses de su mensualidad |
| Negocios pagando para cubrir el gasto | Unos 267 con el gasto de S/ 26,400 | La meta del tramo 2 (152) es la mitad: decirlo |

## La ventaja difícil de copiar

«Un solo dato frente a piezas sueltas» lo ofrece cualquier sistema todo en
uno: no es ventaja. Hay tres candidatas, y ninguna está construida:

1. **La caja que vende sin internet** y nunca pierde una venta (informe
   fundacional).
2. **Las reglas peruanas probadas** en un negocio real, con revisor externo,
   en los tres regímenes laborales.
3. **El historial comprobado** que escribe el propio sistema: ventas que
   cuadran con sus comprobantes y, en Talento, trabajo que cuadra con su
   pago.

Recomendación: apostar por la tercera, que se apoya en las otras dos y es la
única que crece con cada negocio y cada persona que usa Coddvisor (decisión
L7).

## Lo que el lienzo no puede cerrar solo

Ocho decisiones. Cada una con tres salidas y la recomendada primero.

**L1. ¿Qué producto describe el lienzo?** El A13 presenta el código de CAYLA
como recurso y lo marca probado; el equipo construye otro sistema desde cero.
1. *(Recomendada)* El producto es el monorepo; el código de CAYLA es
   referencia y evidencia, y se marca [CAYLA]. Es lo que ya pasa.
2. Migrar partes del código de CAYLA al monorepo, con lista de qué entra.
3. Atender a los pilotos con el sistema de CAYLA adaptado mientras se
   construye el nuevo: rápido, pero dos sistemas que mantener.

**Decidido el 7-dic-2026: la salida 1.**

**L2. ¿Cuándo pagan los 10 pilotos?** La memoria dice al 31-mar-2027; la ola
1 se estimó el 3-dic entre el 1-mar y el 13-abr-2027, falta recalcularla (la
ola 5 va antes y la mueve), y sin la ola 2 no hay comprobante para cobrarles.
1. *(Recomendada)* Mover la meta de pilotos pagados a después de la ola 2, y
   decirlo en la memoria. Es la única fecha que el repositorio sostiene.
2. Pilotos acompañados sin cobro desde la ola 1, y cobro desde la ola 2.
3. Pilotos sobre el sistema de CAYLA (depende de L1, salida 3).

**Decidido el 7-dic-2026: la salida 1.**

**L3. ¿Cuál es el primer cliente que paga y dónde entra la planilla?** La
Puerta 1 es la mitad de los pilotos, pero la planilla no está en ninguna ola.
1. *(Recomendada)* Los pilotos son solo Puerta 2 (tiendas que venden y
   cobran). La Puerta 1 llega cuando la planilla tenga su ola, con los tres
   regímenes.
2. Agregar una ola de planilla antes de los pilotos.
3. Mantener la Puerta 1 en los pilotos usando la planilla de CAYLA.

**Decidido el 7-dic-2026: la salida 1.**

**L4. ¿Qué es Talento en el modelo?** No aparece en el A13 y es lo que más se
construye hoy.
1. *(Recomendada)* Las dos cosas: segunda puerta de entrada al sistema de gestión y servicio
   con ingreso propio (pagar sueldos). Un solo lienzo, con Talento marcado en
   cada bloque, como arriba.
2. Solo canal de entrada, sin ingreso propio.
3. Un lienzo aparte para Talento.

**Decidido el 7-dic-2026: la salida 1.**

Además: la migración `20261208090000` siembra los planes de Talento del 28-nov
(3, 12 y 30 publicaciones), y lo decidido el 5-dic es otro modelo. Si manda lo
del 5-dic, se corrige con una migración nueva que cambie esas filas, nunca
editando la que ya está en `main` (BD-15).

**L5. ¿Cuántos comprobantes trae cada plan?** Con la tarifa pública, Negocio
y Empresa pierden dinero si usan todo su tope.
1. *(Recomendada)* Cerrar proveedor y tarifa por volumen antes de la ola 2, y
   fijar cada tope para que los comprobantes no pasen del 20 % del precio.
2. Mantener los topes y cobrar aparte lo que pase de un umbral (rompe «nada
   aparte»).
3. Subir los precios de Negocio y Empresa.

**L6. ¿Qué está publicado hoy?** El sitio tiene siete páginas de
herramientas (cierre de caja, IGV, gratificación, CTS, vacaciones, costo real
de un integrante e inventario por talla y color). El A13 las llama «en
diseño» y trae liquidación en lugar de vacaciones; el A14 dice seis. Y la condición para publicar
una calculadora laboral es la firma de un revisor que no está contratado.
1. *(Recomendada)* Corregir el A13 y el A14 con la lista del sitio, y mientras no firme el
   revisor, mostrar en cada calculadora laboral que todavía no tiene revisión
   externa. Contratar al revisor antes de los depósitos de CTS de mayo de
   2027. Corregir el calendario: las gratificaciones se pagan en julio y
   diciembre, así que la revisión va en abril, junio, octubre y noviembre.
2. Retirar gratificación y CTS hasta que firme el revisor.
3. Dejarlas como están (rompe la condición que la propia memoria escribió).

La misma pregunta vale para la comunidad: ¿se puede leer hoy en público?

**L7. ¿Qué promete la frase y cuál es la ventaja?**
1. *(Recomendada)* Frase sin «datos que le abren puertas», y la ventaja es el
   historial comprobado, con fecha para su primera versión.
2. Mantener «abre puertas» con una nota de que es meta.
3. Elegir como ventaja la caja sin internet.

**L8. ¿Desde qué plan atiende una persona y cuánto trae cada canal?** El A13
promete WhatsApp desde Emprende; el modelo solo prevé soporte en Empresa, y
atiende el mismo equipo que construye tres frentes.
1. *(Recomendada)* Persona por WhatsApp desde Negocio; Emprende con guías y
   respuesta en el día hábil. Una meta mensual y un dueño por canal.
2. Desde Emprende, como dice el A13, con horas del equipo reservadas.
3. Solo en Empresa, como dice el modelo.

## Lo que se corrige en el A13 de la memoria, cuando se aprueben

- La leyenda pasa a cuatro estados, y las líneas de venta, planilla, ganancia
  por sede, boleta y asistente pasan a [CAYLA].
- La frase y «Te dejamos listo» pasan a usted.
- «Primero moda y calzado» pasa a [DECIDIDO]; el estimado de la planilla, a
  [HIPÓTESIS]; «Personas, el costo más grande», a [HIPÓTESIS], porque reparte un dinero que todavía no entra; el proveedor de
  comprobantes en uso en CAYLA, a [CAYLA].
- Talento entra en los nueve bloques.
- La línea de Negocio fundador se separa en sus dos programas.
- Socios de la nube: lo que corre hoy en Coddvisor.
- El calendario de revisión laboral se corrige.
- El comentario de la fuente dice v20, no v18.
- Se agregan la frase que define a Coddvisor, las caras, las cinco cifras y la
  ventaja.
- Se revisa también el lienzo extenso aparte («Lienzo de Coddvisor»), para que
  no diga otra cosa.
