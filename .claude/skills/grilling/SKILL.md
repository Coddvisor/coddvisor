---
name: grilling
description: Entrevista a la persona por rondas sobre un plan, una decisión o una idea, hasta que los dos entiendan lo mismo. Cada pregunta trae sus opciones, con lo que se gana y lo que se paga, y una recomendación. Úsela cuando la persona quiera poner a prueba lo que piensa, o diga «grill me», «entrevísteme», «hágame preguntas» o «interrógueme» sobre un plan.
---

# grilling

Traducción adaptada de la skill del mismo nombre (mattpocock/skills, licencia
MIT). De dónde viene y qué se cambió: `ORIGEN.md`.

Entreviste a la persona hasta que los dos entiendan lo mismo, sin dejar nada
a medias. Piense el plan como un **árbol de decisiones**: cada decisión abre
las que dependen de ella.

## Primero, lo que ya está decidido

Antes de la primera ronda, busque lo que ya se decidió. No pregunte lo que ya
está escrito:

- `arquitectura/bases/`: las siete páginas con lo decidido y cómo se construye.
- Las decisiones D1 a D34 de
  `arquitectura/reports/Arquitectura fundacional de Coddvisor.md`.
- Las decisiones del stack, en la sección 5 de
  `arquitectura/research_notes/investigacion-del-stack-indice.md`.
- La propuesta del tema en `arquitectura/propuestas/`, si existe.

Si algo escrito choca con el plan, eso también es una pregunta. Diga qué regla
es, por qué se escribió y si sigue valiendo (`CLAUDE.md`, «Cómo se usan estas
reglas»).

## Por rondas

La **frontera** son las decisiones que ya tienen resuelto todo lo que
necesitan: lo que se puede preguntar ahora sin adivinar respuestas que todavía
no llegan. Pregunte toda la frontera en una ronda y espere las respuestas
antes de la siguiente.

Cada pregunta:

- dice en una frase qué se decide;
- trae 2 o 3 opciones, cada una con lo que se gana y lo que se paga;
- pone primero la recomendada, con su porqué;
- está escrita para que «sí» acepte la recomendación.

Si tiene la herramienta de preguntas (AskUserQuestion), úsela. Van hasta
cuatro preguntas por llamada. La opción recomendada va primera y termina en
«(Recomendado)». Lo que se gana y lo que se paga va en la descripción de cada
opción. Si la frontera tiene más de cuatro preguntas, haga varias llamadas en
la misma ronda.

Si no la tiene, escriba la ronda así:

```
**P1. <qué se decide>.** <la pregunta y sus opciones, con lo que se gana y lo que se paga en cada una>
Recomiendo: <la opción y por qué>

**P2. ...**
```

Cada respuesta cambia el árbol. Lo decidido empuja la frontera y libera las
preguntas que dependían de ello. Vuelva a calcular la frontera y haga la ronda
siguiente. Una pregunta que depende de otra todavía abierta en esta ronda va
en una ronda después, no en esta.

## Los datos los busca usted; las decisiones son de la persona

Averiguar un dato es trabajo suyo, nunca de la persona. Si una pregunta
necesita un dato del repositorio, de las herramientas o de la web, mande un
subagente con contexto nuevo a buscarlo. No le pregunte a la persona lo que
usted puede averiguar.

No se quede esperando: mientras el subagente busca, solo esperan las preguntas
que dependen de ese dato, y el resto de la frontera se pregunta ya. Cada dato
lleva su nivel: medido, probado, leído, estimado o sin confirmar.

Las decisiones son de la persona: póngale cada una y espere su respuesta.

## Cuándo termina

La entrevista termina cuando la frontera queda vacía: cada rama del árbol
visitada y nada supuesto en silencio. No actúe sobre lo decidido hasta que la
persona confirme que los dos entienden lo mismo.

## Dónde queda lo decidido

Lo decidido va donde ya vive cada cosa, nunca a un archivo aparte de glosario
o de decisiones:

- una regla de las bases que cambia, en la misma solicitud que trae la mejora
  (`06-antes-de-unir.md`);
- una decisión del stack, en la sección 5 de `investigacion-del-stack-indice.md`;
- una decisión de un tema, en su propuesta de `arquitectura/propuestas/`;
- el nombre de algo del negocio, en el comentario de su columna, que es el
  glosario vivo (`02-base-de-datos.md`).

Anote la fecha y quién decidió. Si lo decidido no tiene dónde vivir, pregunte
dónde va: también es una decisión.
