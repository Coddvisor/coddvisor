# Talento: qué incluye cada plan, cómo se paga y con qué datos se prueba

Estado: **propuesta para decisión del fundador**. Fecha: 1-dic-2026.
Completa «Los planes» de [talento.md](talento.md). El prototipo trae los planes
con sus derechos, los cuatro medios de pago con sus estados, el historial de
pagos, el equipo y datos de prueba para cinco negocios
([`prototipos/talento/`](../../../prototipos/talento/LEEME.md), paso 19). No es
código del sistema ni contratación de nada. Como manda el proyecto, aquí no se
nombra a otras empresas; Yape y Plin se nombran porque son medios de pago que
el negocio usa.

## Lo que se decidió construir en el prototipo, y lo que no

**Se construyó** para poder probarlo con dueños: lo que cada plan permite ver y
hacer, el flujo de pago con rechazos, las transferencias que esperan
confirmación, los comprobantes, el historial, el equipo y cinco negocios en
situaciones distintas.

**No se construye todavía el cobro real.** Eso necesita tres cosas que el
prototipo no tiene y que el fundador decide (ver «Qué hace falta para cobrar de
verdad»). Y hay una razón de fondo: **los precios son una hipótesis**. Antes de
armar la cobranza hay que oír a diez dueños decir si pagarían S/ 19 por una
publicación o S/ 49 por doce al mes.

## Qué puede cambiar un plan, y qué no

Esta es la regla que ordena todo lo demás. El pedido original fue «lo que el
usuario puede ver según el plan». La respuesta es **casi nada de lo que se ve**:

| Se puede cobrar (capacidad y comodidad) | Nunca se cobra |
|---|---|
| Cuántas publicaciones al mes | Ver a todos los postulantes de un aviso |
| Cuántas personas del negocio revisan postulantes | Hablar con ellos en el chat |
| Las cifras de cada aviso (vistas, cuántos postulan, cuánto tardó la respuesta) | Las cifras de respuesta y las opiniones del negocio |
| Plantillas de aviso propias | El orden de la lista (nadie paga por salir arriba) |
| Avisos y postulantes ordenados por sede | Que el aviso se verifique y se proteja |

Por qué: si un plan limitara **ver** postulantes, el negocio pagaría por el
derecho de leer lo que le escribieron a él, que es lo que las bolsas grandes
cobran y lo que más molesta. Es el diferenciador de Talento y se perdería. Lo
que sí es capacidad (más avisos, más personas, más sedes) crece con el tamaño
del negocio y se puede cobrar sin romper la promesa.

## Los derechos son datos

Como pide el ERP (R-54): **cada plan guarda sus derechos como datos y el
programa nunca pregunta por el nombre del plan.** En el prototipo, `datos.js`
tiene los derechos de cada plan, y las pantallas preguntan por el derecho
(`A.derecho(negocio, 'cifrasDelAviso')`), no por «Contrata seguido».

| Derecho | Gratis | Contrata seguido | Varias sedes |
|---|---|---|---|
| Publicaciones al mes | 3 | 12 | 30 |
| Personas que revisan postulantes | 1 | 3 | 10 |
| Cifras de cada aviso | No | Sí | Sí |
| Plantillas de aviso propias | No | Sí | Sí |
| Avisos y postulantes por sede | No | No | Sí |

**Las cifras, por ahora para todos** (FA, 29-dic-2026, R54). Mientras un plan no se
pueda contratar en Talento, todo negocio ve las cifras de cada aviso, y la pantalla
dice que más adelante vendrán con Contrata seguido. Quien ponga los planes a la venta
cambia ese dato en el mismo paso. Cuántas personas postularon y a cuántas contrató son
gratis siempre (RF-TAL-61).

Los dos últimos están como datos y en la tabla, pero **no tienen pantalla en el
prototipo** (se marca «en el sistema real»). Las 10 publicaciones que suma tener
Coddvisor ERP son un derecho más del plan del ERP, no un número aparte.

## Cómo se paga

| Medio | Qué pide | Cuándo se confirma |
|---|---|---|
| Yape | Celular y código de aprobación de 6 dígitos | Al instante |
| Plin | Igual que Yape | Al instante |
| Tarjeta | Número, vencimiento y código de seguridad | Al instante, o la rechaza el banco |
| Transferencia o depósito | El número de operación | En 1 día hábil, a mano; el plan empieza ese día |

- **Cada intento queda anotado**, también el que no se cobró, con su motivo.
  Es un libro: no se borra.
- **Solo un pago cobrado lleva comprobante.** Boleta, o factura si el negocio
  tiene RUC verificado. La numeración es por serie.
- **La transferencia solo sirve para comprar o renovar un plan**, no para una
  publicación suelta, porque quien publica espera ver su aviso al momento.
- **Nada se cobra solo.** Yape y Plin no permiten cobros automáticos, y un cargo
  sorpresa rompe la confianza. Cada renovación es un pago nuevo.
- **En el prototipo, ciertos datos rechazan el pago a propósito** (el código
  `000000` y una tarjeta de prueba) para ver el camino malo sin cobrar nada.

## Qué hace falta para cobrar de verdad

Se leyó en resúmenes de búsqueda y blogs; todo se confirma con el proveedor y
con SUNAT.

1. **Una pasarela de pagos.** Los pagos con Yape, Plin y tarjeta en una página
   web los dan las pasarelas del Perú, que cobran una comisión por pago. Las
   cifras que se encuentran son **contradictorias** (entre 2.99 % y 3.99 % más
   IGV, y una tarifa fija por operación con tarjeta). **Contratar una es un gasto
   que decide el fundador.** Los resultados hablan de pagos únicos (código QR,
   enlace o página de cobro) y **no de cobros recurrentes**: la suscripción
   automática con Yape no apareció en ninguna fuente.
2. **Poder emitir comprobantes electrónicos.** Cada pago lleva su boleta o
   factura. Desde junio de 2026 SUNAT designa como emisor electrónico a quien se
   inscribe en el RUC, y hay normas nuevas del sistema de emisión con fechas
   que ya se postergaron una vez. **Talento no puede cobrar antes de que
   Coddvisor pueda emitir.** El ERP tiene la emisión en su ola 2 (marzo de 2027):
   es la misma pieza que necesita Talento, no una aparte.
3. **El titular completo** (razón social, RUC y domicilio) y el libro de
   reclamaciones, que se abren junto con el primer cobro.

Además, para el abogado: si hay un derecho de devolución al contratar un
servicio digital, qué se hace con un pago duplicado y qué dice la propuesta de
términos sobre los cambios de plan.

## Cómo se prueba sin cobrar: el piloto gratis

Mientras no se pueda cobrar, **el piloto no cobra**. Se propone un plan de
piloto, con los derechos de «Contrata seguido», gratis por 90 días para los
primeros negocios. Así se mide si usan lo que el plan promete, y se pregunta en
voz alta cuánto pagarían. Es la prueba más barata de la hipótesis de precios.
Lo que se mide está en `talento.md`: cuántos negocios agotan las publicaciones
gratis, y cuántos usarían las cifras de cada aviso y más de una persona
revisando.

## Con qué datos se prueba

«Ver como» trae cinco negocios, cada uno en una situación distinta, y 38
personas, 21 avisos y unas 100 postulaciones:

| Negocio | Plan | Qué se ve |
|---|---|---|
| Panadería | Gratis | Un pago suelto tras un intento rechazado; las cifras de aviso, bloqueadas con su invitación a un plan |
| Ferretería | Contrata seguido, vigente | Cifras de aviso, factura, equipo al límite (3 de 3) |
| Pollería | Gratis, sin RUC | Tope de dos avisos activos; sin factura |
| Minimarket | Varias sedes, vence en 2 días | El panel ofrece renovar; equipo de 6 de 10 |
| Restaurante | Venció hace 3 días y volvió al gratis | Una transferencia esperando confirmación; al confirmarla recupera el plan |

## Lo que le pido decidir

1. **¿Se confirma la regla «un plan cobra capacidad y comodidad, nunca ver los
   postulantes»?** Recomendación: sí. Es la promesa que distingue a Talento.
2. **¿El cobro real espera a la prueba con dueños y a que Coddvisor pueda
   emitir comprobantes?** Recomendación: sí. Cobrar antes sería asumir los
   precios sin haberlos probado.
3. **¿Se abre un piloto gratis de 90 días con los derechos de «Contrata
   seguido»?** Recomendación: sí, con diez negocios reales, un distrito y tres
   rubros.
4. **¿Se contrata una pasarela?** Recomendación: no todavía. Se decide cuando el
   piloto muestre que hay quien pagaría.
