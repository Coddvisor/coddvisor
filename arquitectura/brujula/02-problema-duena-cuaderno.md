# La brújula de Coddvisor

[Índice](LEEME.md)

## 2. El problema: la dueña del cuaderno

### La escena

Son las nueve de la noche en una galería. La dueña de una tienda de ropa
baja la reja. Vendió todo el día: en efectivo, por Yape, una blusa fiada a
una clienta conocida. Pagó al proveedor con plata de la caja y sacó para el
pasaje de su hijo.

Alguien le pregunta: «¿Cuánto ganó hoy?». No sabe. Sabe cuánto entró, más o
menos. No sabe cuánto le costó lo que vendió, ni cuánto se fue en gastos, ni
si este mes va mejor que el anterior.

Ese es el problema que Coddvisor resuelve. No es «no tiene RUC». No es «no
tiene sistema». Es **no saber si su negocio gana o pierde** [DECIDIDO 11-dic,
decisión 1; APROBADO: `propuestas/fase-0.md`, conclusión 2].

### Las cifras, con su fuente

| Cifra | Qué cuenta | Fuente |
|---|---|---|
| Unos **6,1 millones** | Micro y pequeñas empresas (mypes) del Perú, formales e informales, en 2024 | ComexPerú con la ENAHO 2024 del INEI ([PDF](https://www.comexperu.org.pe/upload/articles/reportes/reporte-mypes-2024.pdf)) |
| **86,8 %** (unos 5,3 millones) | De esas, las que no tienen RUC | Mismo informe |
| **86,5 %** | Lo mismo en 2025; baja apenas | ComexPerú con la ENAHO 2025, septiembre de 2026, leído en prensa ([Forbes Perú](https://forbes.pe/economia-y-finanzas/2026-09-17/comexperu-el-pais-cerro-el-ano-pasado-con-179-223-mypes-formales-menos-que-en-2019/)). Falta leer el PDF |
| **76,5 %** | Mypes que no anotan sus cuentas **en ningún lado** | ComexPerú con la ENAHO 2024 |
| 19,8 % y 3,7 % | Las que llevan apuntes (un cuaderno, por ejemplo) y las que llevan libros o un sistema | Mismo informe, reparto de fuente secundaria (`propuestas/camino-de-crecimiento-evidencia.md`, sección 1) |
| **73,6 %** | Mypes de comercio dirigidas por mujeres | ENAHO 2024 vía ComexPerú (`propuestas/fase-0-evidencia.md`) |
| 46 años, secundaria completa | Edad promedio de quien dirige una mype de comercio | Mismo documento |
| 52,4 % | Empezó por necesidad | Mismo documento |
| **S/ 893 al mes** | Ganancia promedio de una mype de comercio (S/ 10.717 al año ÷ 12) | ENAHO 2024 vía ComexPerú; la división es cálculo propio (`propuestas/fase-0-evidencia.md`) |
| 91,3 % | Personas de 6 años o más que usan celular | INEI, 3.er trimestre de 2025 (`propuestas/fase-0-evidencia.md`) |
| 37,8 % | Hogares con computadora | INEI, 2.º trimestre de 2025 (mismo documento) |
| 5,9 % | Mypes con local que tienen internet en el local | ENAHO 2022 vía ComexPerú (mismo documento) |

[PROPUESTA: la frase recomendada de `propuestas/camino-de-crecimiento-evidencia.md`]

> «Hay unos 6,1 millones de micro y pequeños negocios; 87 de cada 100 no
> tienen RUC y 3 de cada 4 no anotan sus cuentas en ningún lado» (ComexPerú
> con la ENAHO 2024 del INEI).

Lo que esto dice del producto: la dueña opera con **su propio celular**, casi
nunca con computadora, y casi nunca con internet en el local. Por eso la ola 1
vende sin conexión y se mide en un Android de gama baja [APROBADO: 01,
principio 9; 04, EX-20].

### La frase de los «3,5 millones con libreta», corregida

En la reunión del 10-dic se dijo que, de unos 7 millones de negocios, unos 3,5
millones «solo tenían una libreta». La idea es buena; las cifras, no
[Fuente: `v-mercado.md`, punto 1, verificación del 11-dic].

Tiene dos errores:

1. **Mezcla fuentes.** El «3,5 de 5,3» junta la encuesta de hogares (ENAHO:
   5,3 millones sin RUC) con el diagnóstico del Poder Ejecutivo (3,14
   millones de informales sobre 5,48 millones de mypes). Cuentan cosas
   distintas y no se combinan. Los «7 millones» son del INEI de 2021, con
   otra forma de contar que no se compara con la de hoy.
2. **La libreta es el caso bueno.** Quien anota en un cuaderno ya lleva un
   registro: está en el 19,8 %. El problema grande es el 76,5 % que **no anota
   nada**.

La frase correcta, con una sola fuente coherente:

> «De unos 6,1 millones de micro y pequeños negocios, unos 4,7 millones no
> anotan sus cuentas en ningún lado. Solo 1 de cada 5 lleva un cuaderno.»

La cuenta es propia: 6,1 millones × 76,5 % ≈ 4,7 millones; 6,1 millones ×
19,8 % ≈ 1,2 millones. Fuente de los porcentajes: ComexPerú con la ENAHO 2024.

Por eso el título de esta sección es una metáfora, no un retrato exacto.
**«La dueña del cuaderno» es la que más cerca está de nosotros**: ya entendió
que anotar sirve. Detrás de ella hay cuatro dueñas que llevan las cuentas en
la memoria. Coddvisor se diseña para que las dos dejen el cuaderno o la
memoria el mismo día [APROBADO: 07-primer-alcance, ola 1, «el sistema mínimo
para dejar el cuaderno»].

### Por qué no lleva cuentas

Ninguna encuesta pública mide esto directamente. Lo que sigue junta lo que se
vio en tiendas reales, lo que se dijo en las reuniones del 10 y el 11-dic y
lo que dicen los estudios. Todo es [HIPÓTESIS] hasta las 18 entrevistas de la
fase 0 (`propuestas/fase-0.md`).

| Razón | Cómo se ve en la tienda | Qué hace el producto |
|---|---|---|
| **No hay tiempo** | Atiende sola, con la clienta esperando. Anotar es otra tarea más | Vender toma tres toques (EX-09). Anotar es vender, no un paso aparte |
| **Miedo a equivocarse** | En una prueba con una vendedora real, «tenía miedo de poner mal un número» del stock (reunión del 10-dic, diseño de interfaz) | Deshacer en vez de preguntar (EX-11); nada se pierde (EX-12); el stock viene apagado (RF-REG-02) |
| **La plata del negocio y la de la casa son una sola** | Saca para el pasaje, para la comida, para la cuota del colegio | Gastos con categoría y compras de mercadería aparte (RF-CAJ-08 a 10) |
| **Anotar no le devuelve nada** | El cuaderno no suma solo, no avisa, no compara | Cada pantalla le devuelve algo en soles en ese momento (sección 7) |
| **No sabe qué anotar** | Anota lo que entra y se olvida del costo y de los gastos | La ganancia del día aparece al cerrar, cuando ya cargó el costo (RF-CAJ-04, RF-REP-06) |

La razón que la reunión del 10-dic subrayó más fue la segunda. Una de las
personas del equipo lo dijo así: «todo entra por los ojos». Si la pantalla
asusta, la dueña no vuelve. Por eso la estética es parte del problema, no un
adorno (sección 10) [DECIDIDO 11-dic, decisión 18].

### Por qué no se formaliza (y por qué eso no es el centro)

En las reuniones se dijo que los negocios no se formalizan «por miedo a la
SUNAT». Lo que declaran los propios negocios es otra cosa [APROBADO:
`propuestas/fase-0.md`, sección 1; `v-mercado.md`, punto 5]:

| Razón que dan los negocios informales (fuera del agro) | % | Fuente |
|---|---|---|
| «No lo considero necesario» | 48,7 % a 52 % | INEI, ENAHO, procesada por el IEDEP de la Cámara de Comercio de Lima ([nota](https://lacamara.pe/informalidad-en-negocios-retorna-a-niveles-de-hace-15-anos/)) |
| «Mi negocio es muy chico» | 33,9 % | Mismo |
| «Es una actividad eventual» | 8,5 % | Mismo |
| «No podría pagar los impuestos» | 1,9 % a 5,3 % | Mismo |
| «Los trámites son complicados» | 1,2 % | Mismo |

**Ocho de cada diez dicen, en el fondo, «no veo para qué».** El impuesto y el
trámite juntos no llegan a uno de cada diez.

Los experimentos dicen lo mismo:

- En el Cercado de Lima se pagó la licencia municipal y se acompañó el
  trámite: solo **1 de cada 4** la sacó (Jaramillo, GRADE, 2009,
  [PDF](https://www.idos-research.de/fileadmin/migratedNewsAssets/Files/DP_12.2009.pdf)).
- En Brasil, dar información y el registro gratis tuvo efecto cero. En Sri
  Lanka, solo pagar a los negocios movió la formalización
  (`propuestas/camino-de-crecimiento-evidencia.md`, sección 3).

¿Y el miedo? Existe en algunas personas, pero **no hay medición pública** que
lo ponga como causa principal. Es una [HIPÓTESIS] que las entrevistas pueden
confirmar o descartar.

La consecuencia para el producto es fuerte [DECIDIDO 11-dic, decisión 12]:

- **Se usa** «sepa cuánto gana». **Nunca** «formalícese», y nunca el miedo a
  la SUNAT como gancho. Un producto que vende con miedo enseña a la dueña a
  tenerle miedo también a ese producto.
- Las guías de formalización solas no mueven a nadie. Lo que mueve es un
  beneficio concreto y cercano: una clienta que pide boleta, un proveedor
  que solo trabaja con RUC, un crédito [APROBADO: `propuestas/fase-0.md`,
  conclusión 2].
- Formalizarse no sube las ventas en promedio. Coddvisor no lo promete
  [APROBADO: `propuestas/camino-de-crecimiento.md`, «Lo que ya decidió la fundadora (10 de diciembre)». Fuente: `v-mercado.md`, punto 5].

Un dato que sí ayuda a quitar el miedo, usado con precisión: la Ley 32335 y su
reglamento (D.S. 288-2025-EF) hacen que, ante la primera infracción de cada
tipo de una microempresa con ventas de hasta 150 UIT, la SUNAT capacite antes
de sancionar. Vale una vez por tipo de infracción, y la SUNAT verifica que sea
microempresa [APROBADO: `reports/Arquitectura fundacional de Coddvisor.md`,
sección de formalización]. Todo texto que lo use lo revisa un tributarista.

### El «máximo dolor»

En la reunión del 10-dic, el equipo hizo un ejercicio: ¿cuál es el **máximo
dolor** de la dueña? No el dolor que uno supone, sino el que de verdad la
mueve. La pregunta de partida fue clara: «no puedo pensar que la plata sea su
dolor».

Las respuestas fueron cayendo en este orden:

1. **El tiempo y los trámites.** Hacer colas, juntar requisitos, volver otro
   día.
2. **No saber si gana o pierde.** Una de las respuestas lo resumió: no saben
   «si están ganando o perdiendo o están a los justos, y eso es lo primero
   que se puede vender».
3. **No poder soltar el negocio.** Se contó la historia de una dueña que
   pasó años parada detrás del mostrador. No podía dejar a otra persona,
   porque no tenía cómo comprobar lo que entraba. Si faltaban cien soles,
   nadie sabía si fue un error, un robo o un cambiazo.

La tercera es la que une todo. Sin control no hay confianza. Sin confianza no
se delega. Sin delegar no se contrata. Y sin contratar, la dueña vive en la
tienda: no está en la casa, no ve crecer a sus hijos.

```
No sé cuánto entra
  → no puedo confiar en nadie más en la caja
    → no puedo contratar ni salir
      → vivo en la tienda, lejos de mi familia
```

Por eso la brújula pone el **control** como ancla y la **libertad** como el
porqué emocional (sección 3) [DECIDIDO 11-dic, decisión 1].

En la misma reunión se dijo: «el ser humano se motiva de dos formas: placer y
dolor». Es cierto. Pero la brújula elige **mostrar el alivio, no agrandar el
dolor**. El dolor se usa para entender a la dueña, nunca para asustarla en
una pantalla [DECIDIDO 11-dic, decisiones 6 y 12].

La síntesis del máximo dolor es una [HIPÓTESIS] que las entrevistas de la
fase 0 deben confirmar con las palabras de las propias dueñas:

> **«Trabajo todo el día y no sé si gano. Por eso no puedo soltar el
> negocio.»**

### Lo que de verdad la mueve

Del ejercicio salieron tres motores. Ninguno es «tener un sistema».

| Motor | Lo que dice la dueña (como se dijo en la reunión) | Qué lo demuestra en Coddvisor |
|---|---|---|
| **Saber** | «¿Cuánto gané?» | La ganancia del día al cerrar; el mes contra el mes pasado |
| **Libertad** | «Quiero pasar más tiempo con mi familia» | Que una ayudante venda y la caja cuadre sin que ella esté; un reporte que lee desde la casa |
| **Estabilidad** | En la reunión se habló de las colaboradoras de una tienda formal: tienen seguro de salud, asignación familiar y contrato. «Estoy tranquila, nadie me bota» | El camino de crecimiento, hasta «negocio que da trabajo» (`propuestas/camino-de-crecimiento.md`) |

Fíjese en el orden. **Saber** viene primero porque es lo único que una
pantalla puede entregar hoy, y lo único que se mide de forma directa (sección
16, indicador 1). La libertad y la estabilidad son lo que viene después,
cuando saber se vuelve costumbre.

### Lo que el problema NO es

Para no construir lo que no hace falta:

- **No es que «los informales no quieran pagar ni ese poquito».** En la
  reunión se dijo así. La evidencia dice que no ven para qué. Si el producto
  parte del reproche, sus textos regañan. La dueña lo nota.
- **No es que «gasten el ingreso como si fuera su sueldo y no reinviertan».**
  Puede pasar, y se dijo en la reunión del 10-dic. Pero suele ser
  consecuencia de no saber cuánto ganan, no una falta de carácter. Separar
  gastos de compras de mercadería (RF-CAJ-08 a 10) ataca la causa.
  [HIPÓTESIS]
- **No es falta de tecnología.** Nueve de cada diez usan celular. Lo que falta
  es una herramienta que no dé miedo y que devuelva algo el mismo día.
- **No es emitir boletas.** La boleta electrónica ya es gratis con la SUNAT
  desde hace años (sección 4). El valor está en que salga sola de la venta.

### Por qué esto importa al construir

Cada vez que diseñe algo, pruébelo contra la escena del inicio: la dueña que
baja la reja a las nueve de la noche.

- ¿Esto le dice cuánto ganó, o le pide algo más?
- ¿Lo entiende cansada, con el celular en una mano?
- ¿Le da miedo tocarlo?

Si la respuesta a la última es «sí», el error es del diseño, no de la dueña.

---

---

Anterior: [1. La versión de un minuto](01-version-un-minuto.md) | [Índice](LEEME.md) | Siguiente: [3. Misión, visión y la promesa](03-mision-vision-promesa.md)
