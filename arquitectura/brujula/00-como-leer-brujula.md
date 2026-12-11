# La brújula de Coddvisor

[Índice](LEEME.md)

## 0. Cómo leer esta brújula

### Para qué existe

Esta brújula responde una pregunta antes de cada pantalla, función o tabla:
**¿qué priorizamos y por qué?** La leen el equipo que programa y todas las
sesiones de Claude, antes de diseñar o de escribir código. Para que eso pase,
el `CLAUDE.md` y las skills `especificar` y `pantalla` tienen que apuntar a
ella: es el cambio C22 (sección 21).

No reemplaza a nadie. Es como el cuaderno de una tienda de ropa que dice qué
se vende primero en la campaña de diciembre. No dice cómo se dobla una
prenda ni cómo se cobra: eso lo dicen otros papeles. Dice hacia dónde se
mueve la tienda.

### Qué manda en cada cosa

| Documento | Qué dice | Ejemplo |
|---|---|---|
| Esta brújula (`arquitectura/brujula/`) | El **porqué** y **qué se prioriza** | «Cuando dos diseños compiten, gana el que ayuda a la dueña a saber cuánto gana» |
| Las bases (`arquitectura/bases/`) | **Cómo** se construye | «Nada se borra» (01, principio 5); «Trata de usted» (04, EX-01) |
| Los requerimientos (`arquitectura/requerimientos/`) | **Qué** hace cada cosa, con su prueba | RF-TRI-07, el medidor del régimen |
| Las decisiones D1 a D34 (`arquitectura/reports/Arquitectura fundacional de Coddvisor.md`) | El porqué largo de cada decisión técnica | D34: Coddvisor no presta ni da puntajes |

[DECIDIDO 11-dic] La brújula es una **brújula de producto**. No crea reglas de
construcción por su cuenta.

### Qué pasa si la brújula choca con una base o un requerimiento

Pasa, y va a seguir pasando. La brújula recoge decisiones nuevas; las bases y
los requerimientos se escribieron antes.

La regla es una sola: **el choque se señala y se cambia a la vista, nunca se
salta** [APROBADO: CLAUDE.md, regla 7, y «Cómo se usan estas reglas»].

En la práctica:

1. Quien encuentra el choque lo nombra en su solicitud de revisión.
2. El cambio a la base o al requerimiento va en **su propia solicitud**, con
   su prueba, como pide `06-antes-de-unir.md`.
3. Mientras ese cambio no se une a `main`, **manda la regla escrita**. Nadie
   aplica la decisión nueva a medias.

Un ejemplo concreto. La fundadora decidió tratar a la dueña de **tú** (sección
21). Hoy EX-01 dice **usted**. Hasta que se cambie EX-01, toda pantalla sigue
en usted. Por eso **todos los ejemplos de pantalla de esta brújula van en
usted**. La sección 21 (C1) lo explica. Aquí basta saber: hasta que se una
ese cambio, todo en usted.

¿Por qué tanto cuidado? Porque un sistema que habla de usted en la caja y de
tú en los reportes se siente hecho por dos empresas distintas. La dueña con
miedo a equivocarse lee ese desorden como «esto no es serio».

### Los cinco sellos

Cada afirmación lleva uno de estos sellos. Sirven para saber cuánto se puede
apoyar uno en ella. Las notas de investigación (`v-mercado.md`,
`p2-recomendacion.md` y las demás) no son decisiones: cuando una afirmación se
apoya en ellas, se marca «Fuente: …», nunca APROBADO.

| Sello | Qué quiere decir | Qué hace usted con eso |
|---|---|---|
| **[DECIDIDO 11-dic]** | Lo decidió la fundadora el 11-dic-2026 | Se construye así. Si choca con una regla escrita, primero se cambia la regla, a la vista |
| **[APROBADO: referencia]** | Ya está en una base, un requerimiento o una decisión anterior | Se construye así. La referencia dice dónde está |
| **[PROPUESTA: referencia]** | Está escrito en una propuesta del repositorio que todavía espera aprobación | Sirve de guía, pero no se da por regla. Si se construye sobre ella, la solicitud lo dice |
| **[HIPÓTESIS]** | Creemos que es así, pero se mide en pilotos o entrevistas | Se construye de forma que se pueda medir y cambiar sin tocar código |
| **[ABIERTO]** | Falta decidir. Va con una recomendación | No se construye nada que dependa de esto sin preguntar |

Una regla práctica: **una hipótesis nunca se escribe en el código como
número fijo**. Si mañana el piloto dice otra cosa, se cambia un dato, no el
programa [APROBADO: CLAUDE.md, regla 2; `03-nada-fijo-en-el-codigo.md`].

### Cifras y fuentes

Toda cifra lleva su fuente: un enlace, un documento del repositorio o una
norma con su fecha. Las notas de investigación del 11-dic (`v-mercado.md`,
`p2-recomendacion.md` y las demás) no están en el repositorio público: la
sección 23 dice qué es cada una. Si una cifra no tiene fuente, dice «cálculo propio» y
muestra la cuenta.

Los topes de la ley (por ejemplo, los del Nuevo RUS) aparecen en soles solo
como **foto del día en que se escribió**. En el sistema viven como datos con
su norma y su fecha de vigencia [APROBADO: RF-TRI-05, RF-TRI-07, RNF-CFG-01].
Cuando la ley cambia, se carga el dato nuevo y el programa no se toca.

### Cómo se cambia esta brújula

- Por solicitud de revisión, como cualquier archivo del repositorio. Nunca a
  escondidas.
- Cada decisión nueva lleva su sello y su fecha.
- Si una decisión de la brújula se vuelve regla (por ejemplo, entra a una
  base), la brújula deja de repetirla y apunta a la regla.
- Las secciones 19 (afirmaciones corregidas) y 21 (decisiones abiertas) se
  ponen al día en la misma solicitud que cierra o corrige algo.

### Cómo leerla según el apuro

| Si tiene… | Lea |
|---|---|
| Un minuto | La sección 1, la versión de un minuto |
| Diez minutos antes de diseñar una pantalla | Secciones 3, 7 y 20 (la lista de preguntas) |
| Una tarea que toca dinero, precios o planes | Secciones 13 y 14 |
| Una tarea que toca datos de personas o de negocios | Secciones 9 y 17 |
| Una tarea que toca cómo se ve algo | Secciones 7 y 10 |
| Una conversación con un jurado o un inversionista | Secciones 2, 14, 16 y 19 |

### Lo que nunca va en esta brújula

El repositorio es público. Aquí no van llaves, contraseñas, datos de una
persona ni de un negocio real, ni nombres de personas del equipo. Tampoco se
nombra ni se compara a otras empresas de software de gestión: se habla de
categorías («sistemas de gestión de pago para pymes», «facturadores»)
[APROBADO: CLAUDE.md, «Idioma y trato»].

---

---

[Índice](LEEME.md) | Siguiente: [1. La versión de un minuto](01-version-un-minuto.md)
