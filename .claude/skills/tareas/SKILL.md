---
name: tareas
description: Divide el plan de una función de Coddvisor en tareas pequeñas y ordenadas (tareas.md), cada una con lo que cumple y cuándo está hecha, y abre la solicitud del plan para que un administrador la una. Es la fase 5 de las siete fases antes del código, después de /planear. Úsela cuando una función de arquitectura/funciones/ ya tiene su plan aprobado, o cuando la persona pida dividir el trabajo en tareas. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Tareas

Fase 5 de las siete (`arquitectura/funciones/LEEME.md`). No escriba código.
Esta fase cierra la solicitud del plan.

## 1. Antes de empezar

- El plan (una función o una ronda de Talento) tiene `plan.md` con su
  `Aprobó:`. Si no, la fase que toca es `/planear`.
- Pregunte con AskUserQuestion «¿Quién hace las tareas?», con las iniciales
  activas de `arquitectura/funciones/equipo.json`.

## 2. Divida el plan

`tareas.md` en la carpeta del plan, con la cabecera `Autor:` y `Fecha:` y una
lista con casillas, como dice el `LEEME.md`:

- Numeradas de corrido desde T1, sin negrita, en orden de dependencia: lo que
  otra tarea necesita va antes.
- Con «Necesita:» cuando una tarea depende de otras, nombrando solo tareas
  anteriores (`Necesita: T1, T3.`). Las que no se necesitan entre sí pueden ir
  a la vez: dos personas toman T3 y T4 sabiendo que no se pisan.
- Cada una cabe en un commit, de unos 30 minutos. Si no cabe, son dos.
- Cada una con `Cumple:` (los códigos que avanza) y `Hecho cuando:` (algo que
  se comprueba: el nombre de la prueba que pasa, la pantalla que muestra algo).
- Pruebas primero: la tarea dice qué prueba se escribe antes del código.
- Entre todas cubren cada código de «Cumple» de la especificación y cada parte
  del plan. Si una parte del plan no tiene tarea, falta una tarea.

Corra `pnpm funciones` y corrija lo que diga.

## 3. Apruebe

Muestre las tareas y pregunte con AskUserQuestion si se aprueban.

## 4. Abra la solicitud del plan

Con el sí:

1. Corra `pnpm verificar` y lea su código de salida real.
2. Haga commit de la especificación, el plan, las tareas, los requerimientos
   nuevos y `equipo.json` si cambió.
3. Abra la solicitud con la plantilla de `.github/pull_request_template.md`,
   llena, con `gh pr create --body-file`. En «Qué cambia», qué hará la
   función para quien usa el sistema; en «Qué decide quien aprueba», las
   decisiones del plan que más pesan. En la nube, donde `gh pr` no
   anda, se abre por REST y en borrador: la orden está en el paso 5 de
   `.claude/skills/validar/SKILL.md`.

## 5. Pare

Diga a la persona que un administrador tiene que unir la solicitud. Una sesión
nunca une ni aprueba. Cuando esté en `main`, la fase siguiente es
`/implementar`, en una rama que sale de `main`.
