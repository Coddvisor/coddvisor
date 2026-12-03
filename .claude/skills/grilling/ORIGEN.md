# Origen de `grill-me` y `grilling`

Dos skills de terceros, traducidas y adaptadas como pide la sección 7 de
`arquitectura/research_notes/skills-de-terceros-2026-12-02.md`. `grill-me` se
llama a mano y solo carga `grilling`, que trae el método. Este archivo vale
para las dos.

## De dónde vienen

| Dato | Valor |
|---|---|
| Repositorio | github.com/mattpocock/skills |
| Carpetas | `skills/productivity/grill-me/` y `skills/productivity/grilling/` |
| Commit | `58af1d77d729302e277e034758973e42561a63f8` |
| Licencia | MIT, Copyright (c) 2026 Matt Pocock. El aviso va entero en `LICENCIA.txt`, en las dos carpetas |
| Fecha de la traducción | 3-dic-2026 |
| Lo que se leyó para traducir | Los dos `SKILL.md` enteros (157 y 2,077 bytes) y `LICENSE` (1,068 bytes) |
| Lo que no se trajo | `agents/openai.yaml` de cada carpeta, que es para otro programa, y las skills `grill-with-docs` y `domain-modeling`: escriben un glosario y decisiones en inglés que duplican los nuestros |
| Lo que no se hizo | No tienen programas: no se corrió nada |

## La aprobación

El fundador aprobó el 3-dic-2026 traerlas traducidas al set (decisión D7, en
`arquitectura/research_notes/investigacion-del-stack-indice.md`). Reemplazan
la idea de escribir una skill propia llamada `entrevista`.

## Qué se cambió

1. **Busca primero lo que ya está decidido**: las bases, D1 a D34 y las
   decisiones del stack. Solo pregunta lo que no está escrito.
2. **Cada pregunta trae 2 o 3 opciones, con lo que se gana y lo que se paga, y
   una recomendación.** El original pedía solo la respuesta recomendada.
3. **Usa la herramienta de preguntas cuando la hay** (AskUserQuestion), como
   el fundador pidió recibir las decisiones el 3-dic-2026. Sin ella, la ronda
   va en texto, sin los íconos del original.
4. **Lo decidido va donde ya vive cada cosa**: las bases, la sección 5 del
   índice del stack, la propuesta del tema o el comentario de la columna. Nunca
   a un `GLOSSARY.md` ni a una carpeta de decisiones aparte.
5. **Cada dato lleva su nivel** (medido, probado, leído, estimado o sin
   confirmar), como el resto del set.
6. **En español, con usted.** Los nombres siguen en inglés (decisión D6).
