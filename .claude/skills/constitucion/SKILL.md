---
name: constitucion
description: Escribe o pone al día la constitución de Coddvisor (arquitectura/bases/00-constitucion.md), la página corta que toda especificación, plan y tarea debe cumplir. Es la fase 1 de las siete fases antes del código. Úsela cuando la persona pida la constitución, pida resumir las reglas del proyecto en una página o cuando cambie una base y haya que ponerla al día. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Constitución

Fase 1 de las siete (`arquitectura/funciones/LEEME.md`). Se escribe una vez y
después se mantiene. No es una función: no tiene carpeta en
`arquitectura/funciones/` y no escribe código.

**La constitución no crea reglas.** Las reglas de Coddvisor ya existen en
`CLAUDE.md`, `arquitectura/bases/` (01 a 07) y
`arquitectura/requerimientos/LEEME.md`. La constitución las resume y dice
dónde vive cada una y qué la hace cumplir.

## 1. Quién la hace

Pregunte con AskUserQuestion «¿Quién hace esta fase?», con las iniciales
activas de `arquitectura/funciones/equipo.json`, como dice el `LEEME.md`.

## 2. Lea antes de proponer

`CLAUDE.md`, las siete páginas de `arquitectura/bases/`,
`arquitectura/requerimientos/LEEME.md`, `arquitectura/funciones/LEEME.md`, la
constitución de Talento (los principios del comienzo de
`arquitectura/talento/RF-TAL.md`) y,
si ya existe, `arquitectura/bases/00-constitucion.md`.

La constitución de Talento se queda donde está: vale para Talento y se suma a
esta. La constitución de todo el repositorio la enlaza y no la copia, para que
no haya dos fuentes de lo mismo.

## 3. Proponga, sin escribir el archivo

De 8 a 12 artículos que cubran: la relación entre especificación y código (la
especificación nombra requerimientos con código, como RF-VEN-03), pruebas
primero, el aislamiento entre negocios, que nada se borra y los libros solo se
anexan, la operación entera y repetible, nada fijo en el código, módulos con
fronteras, cómo se ve y cómo habla el sistema, el teléfono modesto sin
internet, las protecciones del repositorio y de la base real, el idioma, y
**ningún código sin su plan unido a `main`**. Cada artículo, así:

```text
N. Nombre. Una sola frase que se responda con sí o no.
   Sale de: archivo y regla (por ejemplo, 02, BD-18).
   La hace cumplir: la revisión de pnpm verificar que la frena, la revisión de
   GitHub, el gancho, o el punto de 06-antes-de-unir.md que la pregunta.
   Si ninguna, «nadie».
```

Reglas para escribirla:

- No use «innegociable» ni «nunca se cambia». Aquí una regla se cumple
  mientras existe y se cambia a la vista, en una solicitud, con su revisión y
  su prueba (`06-antes-de-unir.md`). Dígalo en el último artículo.
- Escriba como las bases: frases cortas, la jerga traducida, sin «·»,
  clientes y usuarios en neutro, sin nombres de personas ni de empresas.
- Máximo 40 líneas.

Debajo de la propuesta, tres listas aparte, sin resolverlas:

1. Los artículos que hace cumplir «nadie», con la revisión que los cubriría
   (el principio 10 dice que todavía no son reglas).
2. Lo que `CLAUDE.md`, las bases y los requerimientos dicen distinto.
3. Lo que cambia en `CLAUDE.md` y en `bases/LEEME.md` (hoy dicen «siete
   páginas») para nombrar la constitución.

## 4. Espere la aprobación

Muestre la propuesta y pregunte con AskUserQuestion si se aprueba, se cambia
algo o se descarta. No escriba el archivo hasta tener el sí.

## 5. Escriba y abra la solicitud

Con el sí: escriba `arquitectura/bases/00-constitucion.md` con la cabecera
`Autor:` y `Fecha:` del `LEEME.md` de las funciones, cambie lo de la lista 3, y
abra una solicitud con la plantilla (`gh pr create --body-file`). En la nube, donde `gh pr` no
anda, se abre por REST y en borrador: la orden está en el paso 5 de
`.claude/skills/validar/SKILL.md`. La une un
administrador; una sesión nunca une.

Las demás fases leen la constitución. Mientras no exista, revisan contra las
bases.
