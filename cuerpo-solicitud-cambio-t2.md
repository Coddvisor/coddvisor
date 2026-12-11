## Plan

No cambia código. Cambio de plan (modo cambio) de `arquitectura/funciones/2026-12-10-acceso-entre-sistemas`: la tarea T2 deja de necesitar T1.

## Qué cambia

Nada para quien usa el sistema. Al empezar a implementar se vio que T2 (la migración de catálogos, columnas y disparadores) decía «Necesita: T1», y T1 (comprobar cómo nace el piso en una base real) espera el flujo de R9 (tareas T40 y T43), que todavía no está hecho. Pero T2 solo marca como piso las filas que ya existen, y no depende de cómo nazcan las nuevas. Se quita esa dependencia para no esperar a R9. T1 se cierra antes de `/validar`: sin ella, el piso no se puede dar de alta en una base real.

## Qué decide quien aprueba

- [ ] Quitar «Necesita: T1» de T2 (se recomienda). Si no responde, todo el código de esta función espera a R9.

## Trabajo relacionado

Plan unido en `main`: la #357 y la #355 (R13). Esta solicitud solo ajusta una dependencia en `tareas.md` y deja una línea en Aclaraciones de la especificación.

## Cómo se comprobó

`pnpm funciones` pasa. Solo cambian documentos de `arquitectura/`.

## Revisión independiente

No hubo: solo cambia una dependencia entre tareas.

## Lo que revisa la máquina

- [ ] `npm run verificar` pasa en `sistema/`: no aplica, no se tocó.
- [ ] `pnpm verificar` pasa en la raíz: no se corrió completo en el contenedor donde se preparó esto (Node 22).
- [ ] Migración nueva: no hay en esta solicitud.
- [ ] Vector de contrato: no aplica.
- [ ] La revisión «Plan antes del código» pasa: no cambia código.

## Lo que responde una persona

No aplica: solo cambia una dependencia entre tareas.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Rn7oWYJxwRhepyJWgPSpqq
