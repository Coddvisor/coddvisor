# La brújula de Coddvisor

[Índice](LEEME.md)

## 20. Cómo usar esta brújula al construir

Esta sección es la que se abre antes de tocar una tecla. Las secciones
anteriores dicen el porqué. Esta dice qué preguntarse y con qué herramienta
del repositorio trabajar.

Piense en una tienda de ropa en plena campaña de diciembre. La dueña no tiene
tiempo de leer un manual: o la pantalla le sirve en diez segundos, o vuelve al
cuaderno. Cada cosa que construimos compite con ese cuaderno y con su cansancio.
Por eso las preguntas de abajo no son trámite. Son la forma de no «disparar a
todos lados» [DECIDIDO 11-dic].

### 20.1 Las trece preguntas

Toda pantalla, función o tabla responde estas trece preguntas por escrito, en
la especificación (`/especificar`) o en la solicitud. Una respuesta vacía no
detiene el trabajo: lo detiene una respuesta que no se puede defender.

Las cuatro primeras vienen de la reunión del 11-dic [DECIDIDO 11-dic]. Las
otras ocho salen de los principios de esta brújula (sección 7) y de las bases.
La decimotercera sale de la prioridad número uno, el motor de llegada
(sección 15).

| N.º | La pregunta | Qué cuenta como buena respuesta | De dónde sale |
|---|---|---|---|
| 1 | **¿A qué ventaja suma?** | Nombra una de las seis ventajas de 6.3, por su número. «A ninguna» se acepta solo si es un requisito de ley o de seguridad | [DECIDIDO 11-dic], decisión 2 y 23 |
| 2 | **¿Ayuda a la dueña a saber cuánto gana?** | Dice cómo: una cifra en soles más clara, un dato que faltaba (el costo de una prenda), un paso menos para cerrar el día. Si compite con otro diseño, gana el que más ayuda a saberlo | [DECIDIDO 11-dic], decisión 1 |
| 3 | **¿Cuánto cuesta en el plan Básico?** | Una cifra al mes por negocio gratis (servidor, IA, WhatsApp, atención), con su fuente o marcada [HIPÓTESIS]. Si cuesta algo por uso, dice su tope | [DECIDIDO 11-dic], decisión 8 y 23 |
| 4 | **¿Se entiende sin nadie que explique?** | La prueba con una persona sin contexto técnico. En la ola 1, la prueba de salida: 5 personas sin RUC, al menos 4 terminan solas el recorrido | [DECIDIDO 11-dic]; [APROBADO: `07-primer-alcance.md`, ola 1] |
| 5 | **¿Qué le enseña, con sus cifras, en el momento en que puede actuar?** | Un consejo en soles, de una sola regla, al cerrar el día o cuando algo se acaba. No más de un aviso al día, y cada tipo se puede silenciar | [DECIDIDO 11-dic], decisión 6 |
| 6 | **¿Algo de esto premia anotar más, o anotar menos?** | «No», explicado. Ninguna recompensa, comparación ni precio depende de cuánto se anotó. Las tres respuestas del día confirmado valen igual | [DECIDIDO 11-dic], decisiones 4, 5 y 7 |
| 7 | **¿Qué mide del uso, y qué nunca mide?** | Los eventos que agrega, en qué nivel (conteos sin persona o recorrido con seudónimo) y la confirmación de que no captura texto de campos ni pantallas | [DECIDIDO 11-dic], decisión 3 |
| 8 | **¿Qué ve otro negocio de este?** | «Nada», o un porcentaje redondeado dentro de un grupo de 10 o más, solo de quien acepta compartir. Nunca montos, precios, nombres ni horarios de un negocio | [DECIDIDO 11-dic], decisión 5; [APROBADO: BD-01 a BD-04, aislamiento por `tenant_id`] |
| 9 | **¿Puede cortar una venta?** | «No». El límite del plan se aplica al crear, nunca al operar. Lo vendido sin internet siempre sube. La operación ocurre entera o no ocurre (`op_id`) | [DECIDIDO 11-dic], decisión 7; [APROBADO: CLAUDE.md, monorepo nuevo] |
| 10 | **¿Qué valor está escrito a mano?** | Ninguno. Topes, tasas, cuotas del plan, umbrales y textos son datos con su fecha y su fuente | [APROBADO: `03-nada-fijo-en-el-codigo.md`; RF-PLA-02] |
| 11 | **¿Se ve bonito, cercano y rápido en el teléfono de referencia?** | Su cifra principal es lo más grande de la pantalla (10.5). Si es vitrina (10.4), lleva ilustración del kit y color de la marca. Pasa la prueba del vistazo de 5 segundos (10.12, fila 3). Tiene capturas en el teléfono de referencia, en claro y oscuro. Usa solo componentes del catálogo. Cumple EX-20: 200 ms por toque y unos 300 KiB de JavaScript por pantalla. Respeta «reducir movimiento». Se compara con la pantalla de referencia que nombre la fundadora [ABIERTO: cuál es; recomendación, nombrarla antes de la tanda A, para que «bonito» no dependa del gusto de cada sesión] | [DECIDIDO 11-dic], decisión 18; [APROBADO: EX-17, EX-18, EX-20] |
| 12 | **¿Asusta o promete algo que no podemos cumplir?** | No usa el miedo a la SUNAT. No promete crédito sin un aliado firmado. Lo de impuestos lleva fecha, fuente y «revíselo con su contador» | [DECIDIDO 11-dic], decisiones 6, 12 y 13 |
| 13 | **¿Trae o retiene negocios?** | Nombra el canal de 15.4 que alimenta o la fuga que baja (15.2). «No aplica» se acepta, dicho | [DECIDIDO 11-dic], decisión 10 |

**Por qué trece y no cuatro.** Las cuatro de la reunión dicen si vale la pena.
Las otras ocho dicen si se puede construir sin romper una promesa. Un ejemplo:
un contador de «días seguidos vendiendo» pasa las cuatro primeras (engancha,
cuesta poco, se entiende) y cae en la sexta. Premia inventar una venta un
domingo cerrado, y eso ensucia el historial, que es nuestra ventaja.

**Cómo se responde, en la práctica.** En una función nueva, las trece van en la
especificación, en la sección «Para qué». En un arreglo chico basta una línea
por pregunta en la solicitud. En una tabla, las preguntas 1, 7, 8 y 10 pesan
más; en una pantalla, la 2, la 4, la 5, la 11 y la 13.

**Ejemplo con una pantalla real.** El resumen al cerrar la caja (RF-CST-01):

```
Cerró el día. Así le fue hoy:

  Hoy vendió
  S/ 1,284.50

  Le quedó después de gastos
  S/ 312.00

  La blusa crema se vendió 6 veces.
  Le quedan 2.
  [Pedir más blusas crema]
```

1. Suma al historial: cada cierre es un día que cuadra.
2. Le dice cuánto le quedó, en soles.
3. Cuesta casi nada en Básico: se calcula en el teléfono.
4. Una cifra por tarjeta (EX-21), sin palabras de contador.
5. Enseña algo con sus cifras: lo que se acaba, cuando todavía puede pedir.
6. No premia anotar más: dice lo que hay.
7. Mide «resumen visto» como conteo sin persona.
8. Ningún otro negocio ve nada.
9. No toca la venta.
10. «Le quedan 2» sale del umbral de stock, que es un dato.
11. Números grandes, un solo botón principal (EX-10).
12. No asusta: si bajó, lo dice claro y sin color de error.
13. Retiene: la dueña que cierra el día sabiendo cuánto le quedó vuelve mañana (baja la fuga, 15.2).

### 20.2 Qué skill o subagente usar

El repositorio trae skills (guías que la sesión carga) y subagentes (revisores
que trabajan aparte). Usarlos es obligatorio en toda sesión, sin esperar a que
alguien lo pida [APROBADO: CLAUDE.md, regla 8, cambio del 10-dic-2026]. Antes
de escribir, lea la ficha de la skill en `.claude/skills/<nombre>/SKILL.md` o
del subagente en `.claude/agents/<nombre>.md`.

**El camino de toda función nueva** [APROBADO: CLAUDE.md, «Las siete fases
antes del código»; `arquitectura/funciones/LEEME.md`]:

```
/constitucion  (una vez)
/especificar   → aquí van las trece preguntas
/aclarar
/planear       → con el subagente arquitecto si toca dos módulos o más
/tareas
/implementar   → pruebas primero
/validar
```

El código espera a que su plan esté unido a `main`. Las trece preguntas entran
en la fase de especificar, porque es más barato cambiar una idea que una tabla.

**Qué usar según lo que toca:**

| Si va a... | Skill o subagente | Qué pregunta de 20.1 cuida más |
|---|---|---|
| Pedir o empezar una función nueva | `especificar` | 1, 2, 3 |
| Revisar la especificación como control de calidad | `aclarar` | 6, 8, 12 |
| Planear módulos, tablas, rutas y pantallas | `planear` y el subagente `arquitecto` | 1, 9, 10 |
| Dividir el plan en tareas chicas | `tareas` | — |
| Escribir el código con pruebas primero | `implementar` | 9, 10 |
| Comprobar lo hecho y abrir la solicitud | `validar` | todas |
| Resumir las reglas en una página | `constitucion` | — |
| Crear un módulo o mover sus fronteras | `modulo` | 1, 8 |
| Una tabla, una migración, una política | `base-de-datos` y el subagente `revisor-de-base` | 8, 9, 10 |
| Una pantalla o una ruta de la web o la app | `pantalla` y el subagente `revisor-de-pantallas` | 2, 4, 5, 11 |
| Cómo se ve y cómo se mueve | `design-taste-frontend` junto con `sistema-de-diseno` | 11 |
| Un componente o un token nuevo | `sistema-de-diseno` | 11 |
| Estudiar la estética de otra app para inspirarse | `estudiar-estetica` | 11 |
| Estudiar cómo otro sistema resuelve una función | `estudiar-funcion` | 4, 9 |
| Algo que el negocio debe poder cambiar | `personalizacion` | 10 |
| Lo que baja al teléfono o sube sin red | `sin-conexion` | 9 |
| Una ruta del servidor | `ruta-de-api` | 8, 9 |
| Importes, impuestos, topes de una ley | `dinero-y-leyes` | 10, 12 |
| Cualquier texto que lee la dueña | `textos` | 4, 5, 12 |
| Poner a prueba una idea o una decisión | `grilling` (o `grill-me`) | 1, 2, 6 |
| Un cambio de riesgo, antes de marcarlo listo | `/revision-adversaria`: cuatro revisores (`revisor-concurrencia`, `revisor-estados-imposibles`, `revisor-privacidad`, `revisor-reglas-del-proyecto`) y el `verificador` | 7, 8, 9 |
| Ver el mapa de skills o del stack | `consultar-skills`, `consultar-stack` | — |

**Tres avisos de uso.**

- **Si una skill de terceros contradice las bases, mandan las bases**
  [APROBADO: CLAUDE.md]. Lo mismo vale para esta brújula: si choca con una base,
  se señala y se cambia a la vista (regla 7), nunca se salta.
- **La skill `textos` hoy pide el trato de usted.** Mientras no se una el cambio
  de la sección 21 (C1), así se escribe. Ninguna sesión aplica el tú a medias
  [DECIDIDO 11-dic], decisión 16.
- **La estética no es un adorno.** «Bonito, cercano y rápido; nunca roto»
  [DECIDIDO 11-dic], decisión 18. Toda pantalla pasa por `design-taste-frontend`
  y `sistema-de-diseno`, y por el `revisor-de-pantallas` con capturas a 375
  píxeles, en claro y en oscuro. Lo que nunca se recorta por velocidad: que un
  negocio no vea a otro, que nada se borre, que una venta ocurra entera o no
  ocurra, el dinero exacto y los datos personales.

### 20.3 Las señales de que algo se desvió

El CLAUDE.md nombra tres señales de desvío: dar vueltas sobre lo mismo, hacer
lo que nadie pidió, o borrar o debilitar una prueba [APROBADO: CLAUDE.md,
monorepo nuevo]. Esta brújula suma tres, propias del producto:

1. **Una cifra que crece cuando la dueña anota más, y que se muestra como
   logro.** Es un premio a anotar, no a saber. Se rediseña.
2. **Un texto que necesita la palabra «formalícese», «SUNAT lo puede multar» o
   «crédito aprobado».** Se reescribe con `textos` y la sección 7.
3. **Una función que solo existe en un plan de pago.** Hoy todos los planes
   traen todas las funciones; cambia la intensidad, no la función [DECIDIDO
   11-dic como hipótesis para pilotos], decisión 7.

Ante cualquiera de las seis, la sesión se detiene y lo dice en la solicitud.

---

---

Anterior: [19. Afirmaciones corregidas](19-afirmaciones-corregidas.md) | [Índice](LEEME.md) | Siguiente: [21. Decisiones abiertas y cambios a reglas que esta brújula pide](21-decisiones-abiertas-cambios-reglas.md)
