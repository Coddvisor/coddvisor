# La brújula de Coddvisor

[Índice](LEEME.md)

## 12. Lo que va alrededor

El sistema de gestión es la tienda. Lo que va alrededor es la vitrina, la vereda y el barrio: lo que hace que una dueña pase, entre y vuelva. Aquí están las herramientas gratis y el blog, la comunidad, Talento, el catálogo público del negocio, el contenido en redes, las ideas que todavía no tienen fecha y el lugar del Estado.

Nada de esto es decoración. Cada pieza tiene que hacer al menos una de dos cosas: traer negocios (sección 15) o ayudar a la dueña a saber cuánto gana (sección 3). Si no hace ninguna, no se construye, por bonita que sea. [DECIDIDO 11-dic: cultura del equipo, «no disparar a todos lados»]

### 12.1 La regla para todo lo de alrededor

Antes de diseñar o programar cualquier extra, se responden cuatro preguntas. Son las mismas que valen para cada pantalla del sistema. [DECIDIDO 11-dic]

| Pregunta | Qué se busca | Si la respuesta es «no» |
|---|---|---|
| ¿A qué ventaja suma? | Historial, confianza, comunidad, aprendizaje de miles o llegada (sección 6) | No entra |
| ¿Ayuda a saber cuánto gana, o trae negocios que lo sabrán? | El control es el ancla de la misión | Se baja de prioridad |
| ¿Cuánto cuesta en el plan gratis? | Cada sol del gratis lo pagan los que pagan (sección 13) | Se rediseña con un tope o se espera |
| ¿Se entiende sin nadie que lo explique? | La dueña con miedo a equivocarse | Se rediseña |

Tres reglas más valen para todos los extras:

- **Una sola cuenta.** La dueña entra con la misma cuenta al sistema, a la comunidad y a Talento. [APROBADO: `arquitectura/propuestas/comunidad.md`, decisión del 26-nov; `arquitectura/talento/CLAUDE.md`] Por qué: si cada puerta pide una cuenta nueva, cada puerta pierde gente en la entrada, y el negocio que llega por Talento no se puede convertir en usuario del sistema.
- **Lo de alrededor nunca ve los números del negocio** sin que la dueña lo pida. El catálogo público muestra lo que ella elige; la comunidad muestra lo que ella escribe; Talento muestra el aviso. Las ventas, la caja y la ganancia no salen nunca hacia afuera. [APROBADO: D4, ninguna consulta entre negocios; Ley 29733, art. 2.5, ingresos como dato sensible]
- **Lo gratis y público no puede tumbar lo que pagan los negocios.** Si Talento o la comunidad se llenan de visitas, agotan lo incluido o se caen, las tiendas siguen entrando y vendiendo. Por eso el sistema de gestión va a vivir en su propia base y en su propia organización de Supabase, con su propio tope de gasto. [DECIDIDO 20-dic por la fundadora: al sistema no le pasa nada. PROPUESTA: cómo se cumple, en `arquitectura/propuestas/bases-por-producto.md`; RNF-DIS-04] Talento en su tercer año agotaría las llamadas incluidas antes del día 7 de cada mes (`arquitectura/talento/propuestas/talento.md`): en la misma organización, eso frenaría a las tiendas. [DECIDIDO 20-dic por la fundadora: el tope de gasto de la organización pública «Coddvisor» (Talento, el sitio y la base vieja) sigue encendido mientras se construye y se apaga el día que abre Talento, con tres protecciones puestas y una revisión del consumo cada lunes; `arquitectura/propuestas/bases-por-producto.md`, «Lo que decidió la fundadora después de aprobarla».]

Mapa de lo que va alrededor:

| Pieza | Estado | Suma a | Trae negocios | Cuesta en el gratis |
|---|---|---|---|---|
| Herramientas gratis y blog | Siete herramientas publicadas en coddvisor.com [APROBADO: `modelo-de-negocio.md`, canales] | Llegada, confianza | Sí, gente que busca una respuesta | Casi nada: páginas que no usan la base |
| Comunidad | Propuesta aprobada por partes; etapas 1 a 4 escritas [APROBADO: decisiones del 26 al 28-nov en `comunidad.md`; PROPUESTA: el resto de `comunidad.md` y `comunidad-formidable.md`] | Comunidad, confianza, aprendizaje | Sí, gente que pregunta | Moderación y base; crece con el uso |
| Talento | En construcción, ola 5 [APROBADO: L4, 7-dic; `07-primer-alcance.md`] | Llegada, historial, confianza | Sí, cada aviso abre un negocio | Base, correo y revisión del primer aviso |
| Catálogo público del negocio | Nuevo para los próximos 12 meses [DECIDIDO 11-dic] | Llegada, historial | Sí, lleva la marca a cada cliente de la dueña | Bajo si la página se sirve hecha |
| Contenido en redes | Nuevo como canal con responsable [DECIDIDO 11-dic] | Llegada, confianza | Sí | Horas del equipo |
| Ferias Coddvisor | Idea sin fecha [DECIDIDO 11-dic] | Comunidad | Quizá | Alto: eventos físicos |
| Red de proveedores | Idea sin fecha; existe el buzón D4 [APROBADO: D4] | Historial, red | Quizá | Medio |
| Créditos por alianzas | Idea sin fecha; regla D34 [APROBADO: D34] | Historial | No al inicio | Revisión legal |
| El Estado | Por detrás [DECIDIDO 11-dic] | Confianza | No | Horas del equipo |

### 12.2 Herramientas gratis y blog

**Qué es.** Páginas de coddvisor.com que resuelven una duda concreta sin pedir correo: cierre de caja, IGV, gratificación, CTS, vacaciones, costo real de un integrante e inventario por talla y color. Son siete. [APROBADO: `modelo-de-negocio.md`, «Canales», «Nos conocen»] El blog responde las preguntas que una dueña escribe en el buscador: «¿cuánto pago en el Nuevo RUS?», «¿cómo saco mi ganancia del mes?».

**Por qué importa.** Una dueña no busca «sistema de gestión». Busca «cómo calculo la gratificación de mi ayudante» la semana antes de pagarla. La herramienta le da la respuesta al momento, y al final le muestra que esa cuenta, en Coddvisor, sale sola cada mes. Es como la yapa: le damos algo útil antes de pedirle nada. Por eso el resultado sale sin pedir correo. [APROBADO: `modelo-de-negocio.md`, «Relación con los clientes», «Al llegar»]

**Las reglas.**

- **El resultado nunca se esconde detrás de un registro.** Primero la respuesta; después, una sola invitación. [APROBADO: misma fuente]
- **Toda cifra de ley lleva su fecha y su fuente**, y se guarda como dato con su norma, nunca escrita a mano en el código. [APROBADO: `03-nada-fijo-en-el-codigo.md`]
- **Una calculadora laboral no se publica como revisada hasta que firme un revisor externo.** Hoy no hay revisor contratado. Mientras tanto, cada una dice que todavía no tiene revisión externa. [ABIERTO: L6 de `modelo-de-negocio.md`, no decidida; recomendación: contratar al revisor antes de los depósitos de CTS de mayo de 2027]
- **Sin miedo.** Ninguna herramienta ni artículo usa a la SUNAT como amenaza. El título es «Sepa cuánto le toca pagar», nunca «Evite que la SUNAT lo multe». [DECIDIDO 11-dic: decisión 12]

**Cómo termina cada herramienta.** Ejemplo de la pantalla final de la herramienta de IGV:

```
Su venta de S/ 118.00 con IGV incluido
Valor de la venta: S/ 100.00
IGV: S/ 18.00
Tasa: 18 % (16 % de IGV y 2 % del impuesto municipal).
Fuente: Ley del IGV. Revisado el 02/12/2026.
Si su negocio es un restaurante u hotel chico,
su tasa puede ser otra. Revíselo con su contador.

¿Quiere que esta cuenta salga sola en cada venta,
junto con lo que gana su negocio?
[ Probar Coddvisor gratis ]
```

**Qué se mide.** Visitas por herramienta, cuántas terminan el cálculo y cuántas tocan la invitación. Todo en conteos sin persona, sin cookies de terceros. [DECIDIDO 11-dic: decisión 3, nivel 1] La cifra que manda es «negocios activos a 30 días que llegaron por una herramienta» (sección 15.4), no las visitas.

**Qué falta.** Un calendario de artículos atado a las fechas del negocio: gratificación en julio y diciembre, CTS en mayo y noviembre, campaña escolar, campaña de diciembre. [HIPÓTESIS] Una dueña busca justo antes de pagar o de vender fuerte, y ese es el momento de estar ahí.

### 12.3 La comunidad

**Qué es.** Un lugar dentro de Coddvisor donde las dueñas preguntan y se responden, «tipo Reddit o X», con las cuentas del sistema y abierta a todos, también al negocio sin RUC. [APROBADO: `comunidad.md`, decisiones del 26 y 27-nov]

**Por qué importa.** La evidencia dice que a un negocio pequeño le sirve aprender de alguien que ya pasó por lo mismo, con información concreta y en una relación que dura. Una mentora del mismo rubro subió las ganancias 20 % en Nairobi, y el efecto se apagó cuando dejaron de verse. Grupos de 10 dueños que no compiten subieron las ventas 8,1 % en China, y el efecto siguió un año después. [Fuente: `comunidad-evidencia.md`, sección 2: Brooks, Donovan y Johnson 2018; Cai y Szeidl 2018] Por eso la comunidad no premia el ruido: premia lo que le funcionó a alguien.

**Lo que ya está decidido** y ninguna sesión cambia sin su propia solicitud:

| Decisión | Por qué | Fuente |
|---|---|---|
| Solo «Me sirvió»; no hay «me gusta» ni votos negativos | Las reacciones premian el enojo | `comunidad-formidable.md`, «Lo que ya está bien» |
| Nadie ve quién sigue a quién ni cuántos lo siguen | Evita la carrera por seguidores | Misma fuente |
| No hay mensajes privados entre desconocidos | Ahí nacen la estafa y el acoso | Norma N4, `comunidad-normas.md` |
| Nadie paga por aparecer; el sistema solo sale en el menú y el pie | Sin publicidad | Norma N3 |
| La cifra que manda: problemas que le funcionaron a alguien, preguntado a las dos semanas | Mide valor, no tiempo en pantalla | `comunidad-formidable.md`, decisión del 29-nov |
| El equipo responde a las 24 horas lo que nadie respondió, y su parte baja cada mes | La comunidad debe ser independiente | Misma fuente |
| Contadores y abogados verificados por su colegiatura, con su historial | Corrigen lo que «Me sirvió» no puede saber: si es cierto | Misma fuente, mejora 8 |
| Grupos chicos de 8 a 12, primero por escrito | Es lo que más mueve las ventas en los estudios | Misma fuente |
| Mínimo de 10 perfiles para mostrar una cifra de grupo | Protege a la persona de quien lee | `comunidad-riesgos-legales.md` |

[APROBADO: todas las filas]

**Encaje con lo decidido el 11-dic.** La fundadora pidió una comunidad de preguntas y respuestas, como las redes sociales de foros en los próximos 12 meses. [DECIDIDO 11-dic: decisión 11] Ya está diseñada así. Lo que falta es construirla y abrirla para escribir, en el orden de sus etapas. Las comparaciones entre negocios (sección 8) no viven en la comunidad: son privadas y salen del sistema, nunca de un muro público. [DECIDIDO 11-dic: decisión 5]

**Cómo trae negocios.** Una respuesta útil viaja como texto al chat, con su fecha y su advertencia. [PROPUESTA: `comunidad-formidable.md`, mejora 1] La dueña la reenvía a su grupo de WhatsApp de comerciantes y, al pie, va el nombre de Coddvisor.

```
¿Cómo separo la plata del negocio de la de mi casa?
Lo que más les sirvió a otros negocios (32 «Me sirvió»):
«Me pago un sueldo fijo cada sábado y no saco más...»
Respuesta de una dueña de bodega en Piura, 03/03/2027.
Leído en la comunidad de Coddvisor: coddvisor.com/comunidad
```

**Lo que nunca hace.** Nunca muestra ventas, montos ni posiciones entre negocios. Nunca un ranking. Nunca un aviso para que vuelva a cada rato: como mucho un correo al día, solo si lo pide. [PROPUESTA: `comunidad-formidable.md`; etapa 3, decisión 1]

### 12.4 Talento: la bolsa de trabajo

**Qué es.** talento.coddvisor.com: un negocio publica un aviso con el sueldo a la vista, una persona postula desde su celular, y los dos saben siempre en qué va la postulación. [APROBADO: `arquitectura/talento/RF-TAL.md`, introducción] Vive en este repositorio y usa las mismas cuentas, servidor y componentes que el sistema. [APROBADO: `arquitectura/talento/CLAUDE.md`] Su base va a ser otra, para que un pico de Talento no frene a una tienda. [PROPUESTA: `arquitectura/propuestas/bases-por-producto.md`]

**Por qué es parte de Coddvisor y no otro producto.** La fundadora lo decidió el 7-dic: Talento es las dos cosas, una segunda puerta de entrada al sistema y un servicio con ingreso propio. [APROBADO: L4 de `modelo-de-negocio.md`, salida 1] Funciona como una rueda que se alimenta sola:

1. Un negocio publica su primer aviso y, en ese momento, nace su negocio en Coddvisor, con su empresa, su local y su dueña principal. [APROBADO: RF-TAL-02]
2. Ese negocio ya está dentro del sistema. Abrir el panel para vender es un paso, no un registro nuevo.
3. Quien usa el sistema suma 10 publicaciones al mes como un derecho de su plan. [PROPUESTA: `talento-sobre-el-erp.md`, «Planes y publicaciones»; estado «para decisión», 30-nov]
4. La persona contratada entra al equipo del negocio con un toque. [Misma fuente]

En palabras simples: el sistema le da valor a Talento, y Talento le trae negocios al sistema. Una tienda de ropa que busca vendedora para la campaña de diciembre llega por el aviso y se queda por la caja.

**Lo que nunca cambia en Talento.** Son principios de su constitución, decididos por la fundadora el 8-dic. [APROBADO: `RF-TAL.md`, constitución]

- El sueldo, a la vista y nunca bajo el mínimo (principio 5, RF-TAL-03).
- A quien busca trabajo nunca se le cobra; paga el negocio (principio 6, RF-TAL-22).
- Nada automático ordena, filtra ni esconde a quien postula (principio 2, RF-TAL-21).
- Los datos son de la persona; olvidarla se cumple entero (principio 3, RF-TAL-16 y RF-TAL-20).
- Un aviso que discrimina no se publica (principio 4, RF-TAL-17).
- Postula solo quien tiene la edad mínima. Al abrir, una persona menor de 18 no puede postular. Es una decisión de producto: el trabajo de adolescentes pide autorización y reglas propias (Ley 27337) que Talento no gestiona. [APROBADO: `07-primer-alcance.md`, ola 5. Fuente: `repo-talento-datos.md`, punto 2]

#### La decisión del 11-dic: abrir Talento a los negocios del Nuevo RUS

**Lo que pidió la fundadora.** Abrir Talento a los negocios del Nuevo RUS «con ciertas medidas de seguridad e información clara al postulante, y buscar la forma de que pueda funcionar». [DECIDIDO 11-dic: decisión 14] En la reunión del 10-dic lo explicó así: los negocios chicos quieren contratar, y muchas bolsas de trabajo no los dejan publicar. Coddvisor podría abrir esa puerta con límites y seguridad.

**Por qué tiene sentido.** El Nuevo RUS es justo la base gratis del sistema (sección 4). Una bodega o una tienda de ropa del Nuevo RUS que contrata a su primera ayudante está dando el paso que más le cuesta: dejar de hacerlo todo sola. Ese es el «tiempo con la familia» de la misión. Si Talento la recibe, ella entra a Coddvisor por la puerta que más le importa ese día.

Que otras bolsas de trabajo no acepten al Nuevo RUS es una afirmación de la reunión, no verificada. [HIPÓTESIS: se comprueba antes de usarla en un texto público]

**Lo que dice hoy la regla, y una aclaración importante.** Hoy solo publica un negocio con RUC activo y habido en el padrón de SUNAT. [APROBADO: RF-TAL-04] Un negocio del Nuevo RUS tiene RUC. Si está activo y habido, **ya pasa** esa regla. La propuesta de Talento lo dice desde el 10-dic: «El Nuevo RUS entra por el camino con RUC, como todo régimen». [APROBADO: `talento/propuestas/talento.md`, «Verificación del negocio», «Para después»]

Entonces, ¿qué cambia? Tres cosas:

1. **Se vuelve una puerta a la vista, no un efecto de la regla.** L4 dice hoy «negocios con RUC activo de cualquier rubro». [APROBADO: `modelo-de-negocio.md`, sección 1] El cambio la reescribe para nombrar al Nuevo RUS como público deseado, con sus medidas propias.
2. **Se suman medidas para proteger a quien postula** (tabla de abajo). Hoy no existen como requerimiento.
3. **Un abogado laboral revisa qué puede ofrecer un negocio del Nuevo RUS** y qué hay que decirle al postulante. Sin esa firma, la puerta no se anuncia.

Este es un cambio a una regla aprobada. Va en su propia solicitud, a la vista, con su prueba. Ninguna sesión lo aplica a medias. [DECIDIDO 11-dic; regla 7 del `CLAUDE.md`]

**Las medidas de seguridad.**

| Medida | Qué se hace | Por qué | Estado |
|---|---|---|---|
| RUC activo y habido, revisado cada día | Igual que hoy: si el RUC pasa a baja o no habido, sus avisos se pausan en la misma transacción | La persona no debe ir a una entrevista en un negocio que SUNAT no ubica | [APROBADO: RF-TAL-04] |
| Los cuatro filtros | RUC, celular confirmado por WhatsApp, una persona del equipo lee el primer aviso, y los reportes | Frenan el aviso falso, la estafa más común en bolsas de trabajo | [APROBADO: `talento.md`, «Una sola versión»; RF-TAL-06] |
| Sueldo visible, nunca bajo el mínimo | Igual que hoy | El negocio chico es el que más tienta a pagar de menos | [APROBADO: RF-TAL-03] |
| Mayores de 18 | Igual que hoy | Decisión de producto: el trabajo de adolescentes pide autorización y reglas propias (Ley 27337) que Talento no gestiona | [APROBADO: ola 5] |
| El postulante ve el régimen del negocio | «Negocio del Nuevo RUS», dicho en palabras simples, con una línea que explica qué quiere decir | La persona decide con información, no con sorpresa | [DECIDIDO 11-dic; falta requerimiento] |
| El postulante ve si el puesto entra en planilla | El negocio lo declara al publicar. No se deja en blanco. La opción «No, por ahora» no se habilita hasta que el abogado laboral diga en qué casos es legal: todo empleador, también del Nuevo RUS, da de alta a su trabajador en la planilla electrónica desde el primer día. Un puesto de jornada completa sin planilla no se publica | Es lo que más cambia la vida de quien trabaja: seguro, CTS, vacaciones. Y Coddvisor no publica ni normaliza lo que la ley no permite | [DECIDIDO 11-dic; el texto y los casos los revisa el abogado laboral] |
| Nunca se dice «empleo formal» si no hay planilla | El texto lo prohíbe | Sería publicidad engañosa | [HIPÓTESIS: recomendación] |
| El RUC que empieza con 10 nunca sale en público | Igual que hoy: lleva el DNI de la persona | Datos personales | [APROBADO: RF-TAL-04] |
| Nunca se pide la Clave SOL | Igual que hoy | Pedirla enseña a la gente a darla | [APROBADO: `talento.md`] |

**Ejemplo de lo que vería quien postula.** En usted, como manda hoy EX-01:

```
Ventas en tienda, para la campaña de diciembre
Tienda de ropa en Trujillo, distrito de Víctor Larco
S/ 1,130.00 al mes, de lunes a sábado, 8 horas al día

Lo que revisamos de este negocio:
  RUC activo y habido en SUNAT, revisado el 11/12/2026
  Celular confirmado
  Una persona de Coddvisor leyó este aviso

Lo que el negocio declara:
  Es un negocio del Nuevo RUS: un régimen de SUNAT
  para negocios chicos.
  Este puesto: con planilla.
  ¿Qué quiere decir? [ Ver ]

Ningún negocio puede cobrarle por postular.
```

El botón «Ver» abre una explicación corta, revisada por el abogado laboral, de lo que significa trabajar en planilla (seguro, CTS, vacaciones) y qué preguntar en la entrevista. El sueldo del ejemplo no se escribe a mano: el mínimo vigente sale de un dato con su norma y su fecha, y el aviso no se publica por debajo de él (RF-TAL-03).

**Lo que no se abre: el negocio sin RUC.** Aquí hay una diferencia entre fuentes que la fundadora tiene que cerrar. [ABIERTO]

- La propuesta de Talento diseñó un camino «Sin RUC», con revisión de una persona del equipo, insignia propia y 2 avisos a la vez. Se decidió que **al abrir** solo funcione el camino con RUC, y que el otro se encienda cuando la cola del equipo pueda con su revisión. [APROBADO: `talento.md`, «Los dos caminos», decisión del 30-nov]
- La recomendación de esta brújula es **no encenderlo nunca**. Sin RUC no hay padrón que lo compruebe cada día. El puesto no puede entrar en planilla, que pide RUC. Y la persona que postula no tiene a quién reclamar si algo sale mal.

Recomendación: mantener apagado el camino sin RUC hasta tener datos de avisos falsos del Nuevo RUS. Si la fundadora decide «nunca», se cambia `talento.md` en su propia solicitud. Responsable: la fundadora. Fecha sugerida: antes de abrir Talento al público.

**Qué se mide en Talento.** Las cifras del panel del equipo, siempre sumadas y sin nombrar a nadie: visitas, postulaciones, cuántas recibieron respuesta en 10 días, negocios verificados, avisos abiertos y pausados. [APROBADO: RF-TAL-24] Además, para la sección 15: cuántos negocios que llegaron por Talento usan el sistema a los 30 días. Se cuentan aparte, porque un negocio que se abre solo para publicar una vez no es un negocio que usa el sistema. [PROPUESTA: `talento-sobre-el-erp.md`, riesgo anotado]

### 12.5 El catálogo público del negocio

**Qué es.** Una página simple con los productos de la dueña, sus precios y sus fotos, que sale sola de lo que ya cargó en Coddvisor. Ella la comparte por WhatsApp con sus clientas. Es la «página web para cada empresa» que se pidió en la reunión del 11-dic. [DECIDIDO 11-dic: decisión 11]

**Por qué importa, en tres razones.**

1. **Le resuelve algo que hace todos los días.** Una tienda de ropa manda fotos sueltas por WhatsApp, una por una, y repite el precio en cada chat. Con el catálogo manda un enlace y ya.
2. **Le da una razón para tener sus productos al día.** Si cambia un precio en el sistema, cambia en la página. Un catálogo ordenado es también un inventario ordenado, y eso la acerca a saber cuánto gana.
3. **Lleva la marca de Coddvisor a cada clienta.** Al pie dice «Hecho con Coddvisor». Una clienta que también tiene un negocio lo ve y pregunta. Es el canal más barato que existe: lo reparte la propia dueña. (Sección 15.)

**Cómo se ve.** La estética importa aquí más que en ninguna otra pantalla, porque la ven las clientas de la dueña, no solo ella. Si la página es fea, ella no la comparte. [DECIDIDO 11-dic: decisión 18, «bonito, cercano y rápido; nunca roto»] Tiene que verse bien en el teléfono de una clienta con plan prepago, cargar rápido y lucir sus fotos.

```
Moda Rosita
Ropa para dama en Arequipa
Escríbanos por WhatsApp: [ Enviar mensaje ]

Blusa de lino         S/ 45.00
Tallas: S, M, L
[ Lo quiero ]

Jean clásico          S/ 79.90
Tallas: 28, 30, 32
[ Lo quiero ]

Hecho con Coddvisor: sepa cuánto gana su negocio.
```

El botón «Lo quiero» abre un mensaje de WhatsApp de la clienta a la dueña, ya escrito con el producto y la talla. No hay pago en línea ni carrito: la venta sigue ocurriendo donde ya ocurre, en el chat.

**Las reglas.**

| Regla | Por qué |
|---|---|
| La dueña elige qué productos salen y puede apagar la página con un toque | La página es suya; su catálogo es su dato |
| Nunca muestra el stock exacto, las ventas ni el costo | Son datos del negocio; el costo es secreto comercial |
| Nunca muestra el RUC que empieza con 10, el DNI ni la dirección de la casa | Datos personales; muchas dueñas venden desde su casa |
| Muestra «Hecho con Coddvisor» en todos los planes; en los de pago se puede achicar, nunca quitar del todo [ABIERTO] | Es el canal de llegada; quitarlo apaga el canal |
| La página se sirve ya hecha, no consulta la base en cada visita | El costo del gratis (sección 13) y la velocidad |
| Sin anuncios de nadie | Promesa de la casa |

**Dónde encaja en las olas.** Hoy la tienda en línea está en la ola 4, «Canales y abastecimiento». [APROBADO: `07-primer-alcance.md`] El catálogo para compartir es mucho más chico que una tienda en línea: sin pago, sin carrito y sin despacho. Traerlo a los próximos 12 meses cambia el orden de las olas. Ese cambio va a la vista, en su propia solicitud, con su requerimiento nuevo. [ABIERTO: falta el requerimiento; recomendación: que salga justo después de la ola 1, porque necesita productos cargados con precio y foto]

**Qué se mide.** Cuántos negocios activaron su catálogo, cuántas visitas recibe cada mes (conteo sin persona), cuántos toques en «Lo quiero» y cuántos negocios nuevos llegaron por «Hecho con Coddvisor». La última es la que manda.

### 12.6 Contenido en redes

**Qué es.** Videos cortos y publicaciones en las redes que la dueña ya usa. En la reunión del 10-dic se dijo que la mayoría de este público «solo sabe usar Yape, WhatsApp y ver TikTok». [Fuente: reunión del 10-dic, «producto digital para formalizar», minuto 35] Contenido en TikTok y YouTube está en los extras de los próximos 12 meses. [DECIDIDO 11-dic: decisiones 10 y 11]

**El tono.** La reunión propuso copiar el formato de un contador que vende cursos con historias de miedo a la SUNAT. Se descarta el miedo y se queda el formato. [DECIDIDO 11-dic: decisión 12]

| Se queda | Se descarta |
|---|---|
| Historias cortas de una dueña con nombre y rubro | «Vino la SUNAT y lo destrozó» |
| Una cifra concreta en soles | Cifras sin fuente |
| Un problema de todos los días: «no sé cuánto gané en diciembre» | El miedo como gancho |
| Una regla simple por video: «separe la plata del negocio de la de la casa» | Promesas: «formalícese y venderá más» |

Por qué sin miedo: 8 de cada 10 negocios no se formalizan porque «no es necesario» o «soy muy chica», no por miedo. [Fuente: ENAHO procesada por IEDEP de la Cámara de Comercio de Lima, en `v-mercado.md`, punto 5] El miedo vende cursos una vez. La confianza trae una dueña que se queda años. Y una marca que asusta no puede después pedir que le confíen sus números.

**Ideas de formato.** [HIPÓTESIS: se prueban y se mide cuál trae negocios activos]

- «Lo que ganó de verdad»: una dueña cuenta cuánto vendió en la campaña y cuánto le quedó después de pagar mercadería y gastos. La diferencia sorprende.
- «Una regla en 30 segundos»: una de las reglas simples que la evidencia muestra que funcionan. Reglas prácticas subieron las ventas en semanas malas unos 25 % en República Dominicana; un curso de contabilidad no tuvo efecto. [Fuente: Drexler, Fischer y Schoar 2014, en `comunidad-evidencia.md`]
- «¿Cuánto paga el Nuevo RUS?»: S/ 20 o S/ 50 al mes, explicado sin jerga, con su fuente y su fecha. [Fuente: `v-tributario.md`; los topes van como datos con norma, sección 4]

**Las reglas.** Ningún video muestra datos de un negocio sin su permiso escrito. Ninguno muestra el logo del Estado. Ninguno nombra ni compara a otros sistemas de gestión. Toda cifra de ley dice su fecha. [DECIDIDO 11-dic: decisiones 12 y forma del documento]

### 12.7 Ideas sin fecha

Tres ideas salieron de las reuniones y valen la pena, pero no entran en los próximos 12 meses. [DECIDIDO 11-dic: decisión 11] Se escriben aquí para que nadie las construya antes de tiempo, y para que nadie las olvide.

#### Ferias Coddvisor

**Qué es.** Eventos físicos donde las dueñas venden, se conocen y aprenden. Se mencionaron ferias de quienes venden plantas, velas o productos artesanales. [Fuente: reunión del 11-dic, minuto 1:02:28]

**Ojo con la palabra.** En el repositorio, «ferias» es otra cosa: un canal de venta de la ola 4, para que una tienda venda en una feria con su caja. [APROBADO: `07-primer-alcance.md`, ola 4] Son dos ideas distintas con el mismo nombre. Antes de escribir cualquier requerimiento, se les pone nombres distintos.

**Por qué espera.** Un evento físico cuesta dinero y horas del equipo, y hoy no hay negocios suficientes para llenar uno. La comunidad escrita y los grupos chicos dan casi lo mismo a una fracción del costo. [HIPÓTESIS] Condición para empezar: una ciudad con al menos varios cientos de negocios activos y una comunidad que pida reunirse.

#### Red de mayoristas y proveedores

**Qué es.** Que mayoristas y tiendas se comuniquen y se compren entre sí dentro de Coddvisor. [Fuente: reunión del 10-dic, «producto digital para formalizar», minuto 46:38]

**Lo que ya está pensado.** El buzón D4: un negocio le entrega a otro una copia de un documento aceptado. Por ejemplo, la factura del distribuidor llega a la tienda como un borrador de compra. Usa una tabla de intercambio con regla de dos partes, sin consultas entre negocios. [APROBADO: D4, en `reports/Arquitectura fundacional de Coddvisor.md`]

**Por qué espera.** Una red vale solo cuando los dos lados están adentro. Primero tienen que estar las tiendas; los mayoristas llegan después. Y mostrar a negocios que compiten los precios de los demás puede leerse como intercambio que facilita coordinar precios (D. Leg. 1034, libre competencia). [APROBADO: informe fundacional, «La ventaja que no se copia»]

#### Créditos por alianzas

**Qué es.** Que la dueña consiga un préstamo mejor gracias a su historial en Coddvisor. [Fuente: reunión del 11-dic, «alianzas corporativas para dar mejores créditos»]

**La regla, que no cambia.** [APROBADO: D34] [DECIDIDO 11-dic: decisión 13]

- Coddvisor no presta, no retiene cobros y no da puntajes de riesgo. Si los diera, podría quedar regulado como central privada de riesgos (Ley 27489).
- La dueña pide su expediente: una constancia de sus ventas anotadas, que ella envía a la entidad supervisada que elige, con su firma cada vez.
- Nunca se envía en lote. Los ingresos son dato sensible y piden consentimiento por escrito (Ley 29733, art. 2.5 y art. 13.6).
- **Ningún texto promete crédito** hasta tener un aliado firmado. [DECIDIDO 11-dic; PROPUESTA: decisión L7 recomendada en `modelo-de-negocio.md`]

**Por qué espera.** El historial vale ante un banco cuando tiene meses y cuadra con los comprobantes. Eso pide la ola 2 (emitir) y al menos seis meses de uso. Pero el historial se construye desde el primer día: por eso la contabilidad oculta está en el núcleo desde el principio. [APROBADO: D9 y D20]

### 12.8 El Estado, por detrás

**La decisión.** El Estado va por detrás. [DECIDIDO 11-dic: decisión 12]

- **Sí:** concursos, fondos y reuniones con SUNAT, SUNAFIL, el Ministerio de Trabajo y las cámaras de comercio, después de constituir la empresa.
- **No:** ningún logo del Estado en una pantalla de la dueña.
- **No:** ningún dato de un negocio va al Estado. Ni uno.
- **No:** «formalícese» como mensaje, ni el miedo a la SUNAT como gancho.

**Por qué.** La dueña ya desconfía: en la reunión se citó «para qué voy a pagar si el Estado lo roba». [Fuente: reunión del 10-dic, «producto digital para formalizar», minuto 15:03] Si ve un logo del Estado en su caja, piensa que sus ventas van a la SUNAT. Desde ese día deja de anotar la verdad, y el sistema deja de servirle. La confianza es una ventaja difícil de copiar (sección 6); el Estado en pantalla la rompe en un día.

**Lo que sí se puede contar a un jurado o a un ministerio:** cifras sumadas de impacto (sección 16), con su fuente, su grupo de comparación y grupos de al menos 20 negocios. [PROPUESTA: `camino-de-crecimiento.md`, sección 6]

**Una afirmación que se corrige.** En la reunión se dijo que la SUNAT «podría abrirnos la puerta para boletear gratis». Esa puerta existe hace años: un negocio del Nuevo RUS puede emitir boleta electrónica gratis con el sistema de la SUNAT, de forma voluntaria. [Fuente: `v-tributario.md`; DECIDIDO 11-dic: decisión 21] No hay que pedir nada.

### 12.9 Lo que se cuida en todo lo de alrededor

| Riesgo | Dónde aparece | Cómo se cuida |
|---|---|---|
| Lo gratis tumba lo que pagan los negocios | Talento, comunidad, catálogo | Presupuesto separado para lo público [ABIERTO] |
| Una estafa con la marca de Coddvisor | Talento, comunidad («Oportunidades») | Los cuatro filtros [APROBADO: RF-TAL-06]; «Me interesa» sin números y alertas de estafa [PROPUESTA: `comunidad-formidable.md`] |
| Datos de un negocio que salen sin permiso | Catálogo, contenido, concursos | Nada sale sin que la dueña lo elija; solo cifras sumadas |
| Cuentas infladas | Talento | Los negocios abiertos solo para publicar se cuentan aparte |
| El equipo se dispersa | Todo | Ningún extra sin las cuatro preguntas de 12.1 y sin responsable |
| Una calculadora laboral con un error | Herramientas | Revisor externo; fecha y fuente en cada cifra [ABIERTO: L6] |

---

---

Anterior: [11. El producto por olas](11-producto-olas.md) | [Índice](LEEME.md) | Siguiente: [13. El modelo de ingresos](13-modelo-ingresos.md)
