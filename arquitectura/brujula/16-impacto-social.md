# La brújula de Coddvisor

[Índice](LEEME.md)

## 16. Impacto social

Coddvisor quiere cambiar algo en el país, no solo vender un sistema. Pero un impacto que no se mide es una frase bonita. Y un impacto que se mide mal es peor: es una promesa falsa a un jurado, a un inversionista o a la propia dueña.

Por eso hay cinco indicadores, cada uno con su forma de medirse, su fuente y su grupo de comparación. [DECIDIDO 11-dic: decisión 17]

### 16.1 Por qué hace falta un grupo de comparación

Imagine que de 100 dueñas que usan Coddvisor, 40 saben cuánto ganan al cerrar el mes. ¿Es mérito de Coddvisor? No se sabe. Quizá las dueñas que se registran ya eran ordenadas.

La única forma de saberlo es comparar con un grupo parecido que no recibió esa parte del sistema, elegido al azar. Así se separa «Coddvisor funcionó» de «quien ya era ordenada usó Coddvisor». [PROPUESTA: `camino-de-crecimiento.md`, sección 6]

**Cómo se hace sin quitarle nada a nadie.** Uno de cada diez negocios nuevos, al azar, usa todo el sistema igual, pero sin las lecciones del camino ni la semana del negocio durante 6 meses. Nadie pierde una función de gestión. [PROPUESTA: misma fuente] Las comparaciones entre negocios también se lanzan con prueba al azar. [DECIDIDO 11-dic: decisión 5] Y la gamificación tiene su grupo al azar. [APROBADO: RF-CST-08]

**El tamaño importa.** Con 1 de cada 10 en el grupo de comparación, distinguir una formalización de 2 % frente a una de 5 % pide unas 2.900 dueñas nuevas: unas 290 en el grupo de comparación (cálculo propio, potencia 90 %). Con dos mitades iguales bastarían unas 1.600. [PROPUESTA: `camino-de-crecimiento.md`, sección 6, de donde salen las 1.600] Un efecto de 5 a 10 % en ventas no se ve con 100 personas. [Fuente: McKenzie 2021, en `comunidad-evidencia.md`] Por eso, antes de tener miles de negocios, Coddvisor no afirma efectos en ventas.

### 16.2 Los cinco indicadores

| # | Indicador | La cifra | Grupo de comparación | Estado |
|---|---|---|---|---|
| 1 | Negocios que saben cuánto ganan | % de negocios activos que cierran el mes sabiendo cuánto ganaron | Sí, al azar | Cifra principal [DECIDIDO 11-dic] |
| 2 | Negocios que se formalizaron | Pasos de sin RUC a Nuevo RUS, y de Nuevo RUS a otro régimen | Sí, al azar | [DECIDIDO 11-dic] |
| 3 | Empleo con sueldo de ley por Talento | Contrataciones confirmadas con sueldo no menor al mínimo, y cuántas con planilla | Antes y después | [DECIDIDO 11-dic] |
| 4 | Tiempo recuperado por la dueña | Horas a la semana que ya no dedica a sus cuentas | Sí, al azar, en pilotos | [DECIDIDO 11-dic] |
| 5 | Avance tecnológico del país | Negocios que digitalizaron su registro por primera vez | Línea de base nacional | [DECIDIDO 11-dic] el indicador; [ABIERTO] su definición medible (sección 21, A8) |

Cómo se miden, uno por uno.

### 16.3 Indicador 1: negocios que saben cuánto ganan

**Por qué es la cifra principal.** Es la misión dicha en un número: que todo pequeño negocio del Perú sepa cuánto gana. [DECIDIDO 11-dic: decisión 1] Y es la puerta de todo lo demás: quien sabe cuánto gana puede decidir si contrata, si se formaliza, si pide un préstamo.

**Cómo se mide.** Se llama «meses cerrados sabiendo cuánto ganó». Es el porcentaje de negocios activos que terminan el mes con ventas en 15 días o más, al menos 3 salidas de dinero con motivo, y que abrieron su resultado del mes. [PROPUESTA: `camino-de-crecimiento.md`, sección 6]

**Un ajuste que pide esta brújula.** Con el «día confirmado» (sección 8), un día sin ventas que la dueña confirma con «Hoy no vendí» también cuenta como día registrado. La definición debería decir «15 días o más con ventas o confirmados». Así no se castiga a la bodega que cerró una semana por enfermedad, ni se premia inventar una venta. [ABIERTO: cambio a la definición, en la misma solicitud que el cambio a RF-CST-02]

**Fuente del dato.** Lo que el negocio ya anota. No se pide nada más. Se cuenta sin persona: el tablero dice cuántos negocios cumplieron, nunca cuáles. [DECIDIDO 11-dic: decisión 3]

**Metas.** [HIPÓTESIS: `camino-de-crecimiento.md`, sección 6]

| Cifra | A 6 meses | A 12 meses |
|---|---|---|
| Meses cerrados sabiendo cuánto ganó, en negocios con 90 días o más | 35 % | 50 % |
| Lo mismo, por encima del grupo de comparación | +5 puntos | +10 puntos |

**Cómo se dice a un jurado:**

```
De cada 100 negocios que usan Coddvisor hace 3 meses o más,
[N] cerraron noviembre sabiendo cuánto ganaron.
En el grupo de comparación elegido al azar fueron [M].
Fuente: registros de Coddvisor, [cantidad] negocios, nov-2027.
```

### 16.4 Indicador 2: negocios que se formalizaron

**Qué cuenta.** Dos pasos del embudo (sección 4):

- De sin RUC al Nuevo RUS.
- Del Nuevo RUS a un régimen con RUC más grande (RMT, RER o general).

**Cómo se mide.** La situación tributaria de cada negocio se guarda con la fecha desde la que rige. [APROBADO: RF-TRI-02] Cuando la dueña registra su RUC, el asistente comprueba el número. [APROBADO: RF-TRI-01] El indicador cuenta los cambios de situación en el mes. Solo cuenta negocios con al menos 90 días en Coddvisor antes del cambio. Por qué: quien se registra ya con RUC nuevo no se formalizó gracias a Coddvisor, solo llegó formalizado.

**Por qué se mide con grupo de comparación.** La evidencia dice que informar no formaliza: en cinco países, incluido el Perú, dar información o regalar el trámite no movió a casi nadie. [Fuente: `camino-de-crecimiento.md`, «En corto», y su evidencia] Y 8 de cada 10 no se formalizan porque no lo ven necesario o se sienten muy chicas. [Fuente: `v-mercado.md`, punto 5] Si Coddvisor muestra formalizaciones sin grupo de comparación, nadie puede saber si fueron por Coddvisor o habrían pasado igual.

**Metas.** Llegan a la etapa de formalización 2 % a 6 meses y 5 % a 12 meses, de las que están en la etapa anterior. [HIPÓTESIS: `camino-de-crecimiento.md`, sección 6]

**Lo que nunca.** El producto nunca dice «formalícese». Dice «sepa cuánto gana», y la formalidad llega cuando trae algo concreto: una clienta que pide boleta, un proveedor que solo trabaja con RUC. [DECIDIDO 11-dic: decisión 12] Coddvisor nunca promete que el negocio ganará más al formalizarse. [Fuente: `v-mercado.md`, punto 5] Y nunca enseña el truco de varios RUS en la familia, que puede ser fraccionamiento indebido (D. Leg. 937). [DECIDIDO 11-dic: decisión 20]

### 16.5 Indicador 3: empleo con sueldo de ley por Talento

**Qué cuenta.** Personas que consiguieron trabajo por un aviso de Talento.

**Cómo se mide, en dos niveles.** Se separa lo que se puede comprobar de lo que el negocio declara. Mezclarlos sería prometer de más.

| Nivel | Qué cuenta | Cómo se sabe | Qué tan firme es |
|---|---|---|---|
| A. Contratación con sueldo no menor al mínimo | El negocio cierra el aviso con «Ya encontré a alguien», y la persona lo confirma | El sueldo del aviso nunca baja del mínimo: lo garantiza RF-TAL-03. El cierre lo registra RF-TAL-23. La confirmación de la persona falta [ABIERTO] | Firme en el sueldo publicado; se apoya en la palabra de las dos partes para el «contratada» |
| B. Contratación con planilla | Lo mismo, y el negocio declaró «Sí, con planilla» en el aviso (12.4) | Declaración del negocio. Se vuelve comprobable el día que la planilla corra en Coddvisor | Declarado, no comprobado |

**Por qué dos niveles.** Decir «creamos 500 empleos formales» cuando no se sabe si están en planilla es publicidad engañosa. Decir «500 personas consiguieron trabajo con un sueldo publicado no menor al mínimo, y 120 de esos negocios declararon planilla» es cierto y sigue siendo bueno.

**Grupo de comparación.** En Talento no se le niega un aviso a nadie para comparar: sería quitarle una oportunidad de trabajo a una persona. Se mide antes y después, y se dice así. [HIPÓTESIS: recomendación]

**Privacidad.** El panel del equipo ve cifras sumadas, nunca a una persona ni a un negocio. [APROBADO: RF-TAL-24] Lo de la persona vence y se anonimiza solo. [APROBADO: RF-TAL-20]

### 16.6 Indicador 4: tiempo recuperado por la dueña

**Por qué importa.** El porqué emocional de la misión es la libertad y el tiempo con la familia. [DECIDIDO 11-dic: decisión 1] En la reunión del 10-dic se contó el caso de un mayorista que anota en un cuaderno con las manos ocupadas y llama al contador; la propuesta fue pasar de una hora a 15 minutos. [Fuente: reunión del 10-dic, minutos 27:45 a 29:09] Esa cifra es una esperanza, no un dato. [HIPÓTESIS]

**Cómo se mide, en tres capas.**

1. **Lo que dice la dueña, antes y después.** Una pregunta al registrarse y otra a los 90 días, que se pueden saltar:

```
Más o menos, ¿cuántas horas a la semana dedica
a anotar ventas, sacar cuentas y cuadrar la caja?
( ) Menos de 1 hora
( ) De 1 a 3 horas
( ) De 3 a 6 horas
( ) Más de 6 horas
[ Seguir ]      [ Saltar ]
```

2. **Lo que mide el sistema, sin persona.** Cuánto dura el cierre del día en Coddvisor, contado como un promedio por rubro y región. Es un conteo de tiempos, nunca una grabación de pantalla ni el texto de un campo. [DECIDIDO 11-dic: decisión 3]
3. **La prueba con cronómetro, en los pilotos.** Con permiso, se mide cuánto tarda una dueña en cerrar su día con el cuaderno y cuánto con Coddvisor.

**Grupo de comparación.** En los pilotos, contra el grupo al azar del camino. Lo que dice la dueña se compara con lo que dice el grupo de comparación, porque la gente tiende a decir que mejoró. [HIPÓTESIS]

**Cómo se dice.** «Las dueñas dicen que ahora dedican [X] horas menos a la semana a sus cuentas.» Nunca «Coddvisor le ahorra X horas», hasta tenerlo medido con cronómetro y grupo.

### 16.7 Indicador 5: avance tecnológico del país

**El problema de la frase.** «Avance tecnológico del país» no se puede medir así como está. La fundadora pidió definirlo de forma medible. [DECIDIDO 11-dic: decisión 17]

**La definición.** Negocios que **digitalizaron su registro por primera vez**: que antes no anotaban nada, o anotaban en cuaderno, y ahora llevan su registro en Coddvisor de forma sostenida.

**Por qué esta y no otra.** El 76,5 % de las micro y pequeñas empresas no anota nada; el 19,8 % anota solo ventas o gastos; y solo el 3,7 % lleva libros o un sistema. [Fuente: ComexPerú con ENAHO 2024, [reporte](https://www.comexperu.org.pe/upload/articles/reportes/reporte-mypes-2024.pdf)] El salto que importa no es tener un celular, que casi todas tienen. Es pasar de no anotar a llevar cuentas. Ese es el paso que la tecnología puede dar y que el país no ha dado.

**Cómo se mide.**

1. **La línea de partida de cada negocio.** Una pregunta al registrarse, que se puede saltar:

```
Antes de Coddvisor, ¿cómo anotaba sus ventas?
( ) No las anotaba
( ) En un cuaderno
( ) En una hoja de cálculo
( ) En otro sistema
[ Seguir ]      [ Saltar ]
```

2. **Cuándo cuenta.** Un negocio que respondió «No las anotaba» o «En un cuaderno» cuenta como digitalizado cuando anota ventas o confirma su día en al menos 8 de sus primeras 12 semanas. Es la misma señal que «negocio activo» (15.3), y por eso se puede medir desde los pilotos de la ola 1. Cuando exista RF-CST, se usa la semana del negocio. [HIPÓTESIS: umbral propuesto] La semana del negocio ya tiene su regla: umbral, días de reserva, y los días que no se atienden no cuentan ni restan. [APROBADO: RF-CST-03]
3. **Dos cifras de apoyo**, que muestran el mismo avance en otros pasos:
   - Negocios que emitieron su primer comprobante electrónico (desde la ola 2).
   - Negocios que anotan cobros por Yape o Plin junto al efectivo (RF-CAJ-01).

**Cómo se pone en escala del país.** Se dice «por cada 10.000 negocios», frente a los unos 6,1 millones de micro y pequeñas empresas. [Fuente: ComexPerú con ENAHO 2024] Es honesto y deja ver el tamaño real: 11.000 negocios activos son menos de 2 de cada 1.000 mypes del país. Grande para una empresa nueva; chico para el país.

**Grupo de comparación.** Aquí no hay grupo al azar: no se le puede negar el sistema a nadie para ver si digitaliza solo. La comparación es contra la línea de base nacional (76,5 % que no anota nada) y contra la pregunta inicial de cada negocio. [HIPÓTESIS] Se dice así, sin afirmar que Coddvisor movió la cifra nacional.

### 16.8 La privacidad del impacto

Medir el impacto nunca justifica juntar datos de más.

- **Todo se calcula con lo que el negocio ya anota**, más las preguntas que se pueden saltar. No se pide DNI, ingresos del hogar, salud ni hijos. [PROPUESTA: `camino-de-crecimiento.md`, sección 6]
- **Cifras por grupos de 20 negocios o más.** [APROBADO: misma fuente] Las comparaciones entre negocios dentro del producto usan un mínimo de 10 (sección 8). Para el impacto que se muestra afuera, a un jurado o a la prensa, vale el mínimo más alto: 20. Por qué: lo que sale afuera lo lee cualquiera, y un grupo chico en un distrito chico deja adivinar quién es.
- **Ningún dato de un negocio va al Estado.** Ni para un concurso, ni para un fondo. [DECIDIDO 11-dic: decisión 12]
- **Las preguntas de partida** («¿cómo anotaba?», «¿cuántas horas?») se dicen en el aviso de privacidad, con su finalidad. [DECIDIDO 11-dic: decisión 3]

### 16.9 Cifras para concursos y jurados

Lo que se puede decir hoy, antes de tener datos propios, con su fuente:

| Afirmación | Fuente |
|---|---|
| Hay unos 6,1 millones de micro y pequeños negocios en el Perú | ComexPerú con ENAHO 2024 |
| 87 de cada 100 no tienen RUC | Misma fuente (86,8 % en 2024; 86,5 % en 2025) |
| 3 de cada 4 no anotan sus cuentas en ningún lado | Misma fuente (76,5 %) |
| 8 de cada 10 no se formalizan porque no lo ven necesario o se sienten muy chicas | ENAHO procesada por IEDEP, Cámara de Comercio de Lima, en `v-mercado.md` |
| Reglas simples ayudan más que un curso de contabilidad | Drexler, Fischer y Schoar 2014 |

Lo que **no** se dice hasta medirlo:

- Que Coddvisor sube las ventas.
- Que Coddvisor formaliza negocios, sin grupo de comparación.
- Que Coddvisor crea empleo formal, sin separar planilla de sueldo publicado.
- Que Coddvisor ahorra horas, sin cronómetro.
- Cualquier cifra de recaudación para el Estado. En la reunión se calculó «1 % = 8,4 millones al año». [Fuente: reunión del 10-dic] Esa cuenta no tiene fuente, y además pone al Estado delante, que está descartado. [DECIDIDO 11-dic: decisión 12]

### 16.10 Lo que el impacto nunca hace

- **Nunca cambia el producto para que la cifra se vea mejor.** Si el indicador 1 sube porque se premia anotar más, la cifra miente. Ninguna práctica se cumple anotando más. [DECIDIDO 11-dic: decisión 5]
- **Nunca se cuenta un efecto que no se midió.** Una cifra de impacto sin grupo de comparación dice «las que usan Coddvisor», nunca «gracias a Coddvisor».
- **Nunca se usa una historia de una dueña sin su permiso escrito**, aunque sea anónima.
- **Nunca se esconde una cifra que salió mal.** Si el grupo con lecciones no supera al de comparación, se dice y se cambian las lecciones. Las señales de que el camino no funciona ya están escritas. [PROPUESTA: `camino-de-crecimiento.md`, sección 6, «Señales de que no funciona»]

**Decisiones abiertas del impacto.**

| Decisión | Recomendación | Responsable | Fecha sugerida |
|---|---|---|---|
| Sumar «o confirmados» a la definición del indicador 1 | Sí, junto con el cambio a RF-CST-02 | La fundadora | Con el requerimiento del día confirmado |
| Umbral para «digitalizó su registro» | 8 semanas del negocio en los primeros 3 meses | El equipo, con los pilotos | Antes de reportar la primera cifra |
| Que la persona confirme su contratación en Talento | Una pregunta a la persona al cerrar el aviso | La fundadora | Antes de abrir Talento |
| Requerimiento de medición de impacto | Escribirlo junto con el de medición de uso (sección 9) | El equipo | Antes de la ola 1 |

---

---

Anterior: [15. Prioridad número uno: el motor de llegada](15-prioridad-numero-uno-motor.md) | [Índice](LEEME.md) | Siguiente: [17. Datos y ley](17-datos-ley.md)
