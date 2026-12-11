## Plan

No cambia código. Ajusta el plan del acceso entre sistemas (`arquitectura/funciones/2026-12-10-acceso-entre-sistemas`) a lo que construyó R13 y a la corrección de nombres que ya se unió en la #353. Solo cambian documentos de `arquitectura/`.

## Qué cambia

Nada para quien usa el sistema. La #353 ya puso el catálogo de roles de R13 en el esquema `control` (`control.rol_del_equipo` y `control.parte_del_rol_del_equipo`). Falta que nuestro plan diga lo mismo y recoja una consecuencia que apareció al construir R13:

- El catálogo de sistemas pasa de `identidad.sistema_del_equipo` a `control.sistema_del_equipo`, por la misma regla de fronteras (RF-TAL-10): la tabla del equipo apuntará a él.
- R13 impide que una persona tenga dos roles vigentes a la vez (RF-TAL-25: un rol por persona). Aquí una persona puede estar en dos sistemas, con un rol en cada uno. Por eso la migración de esta función reemplazará ese disparador para que valga por persona y sistema (decisión 14 del plan, y T2 de las tareas).
- Una línea en Aclaraciones de la especificación deja constancia de las dos cosas.

## Qué decide quien aprueba

- [ ] Que el catálogo de sistemas viva en `control`, como el de roles (se recomienda).
- [ ] Que «un rol vigente por persona» de R13 pase a valer «por persona y sistema» cuando llegue esta función. La alternativa es dejarlo por persona, y entonces un pedido aceptado chocaría con el rol que la persona ya tiene en el otro sistema.

## Trabajo relacionado

Se apoya en la #353 (R13: los roles del equipo van en el plano de control). La solicitud de código de R13 (rama `claude/r13-roles-del-equipo`) ya usa estos nombres y todavía no está unida: nuestras tareas de código no empiezan hasta que lo esté.

## Cómo se comprobó

`pnpm funciones` pasa (8 planes sin faltas). Solo cambian documentos. `pnpm verificar` completo no se corrió en el contenedor donde se preparó esto: tiene Node 22 y `turbo` falla antes de correr pruebas.

## Revisión independiente

No hubo: solo cambia el nombre de un catálogo y una decisión en un plan.

## Lo que revisa la máquina

- [ ] `npm run verificar` pasa en `sistema/`: no aplica, no se tocó.
- [ ] `pnpm verificar` pasa en la raíz: no pudo comprobarse completo (ver arriba).
- [ ] Migración nueva: no hay en esta solicitud.
- [ ] Vector de contrato: no aplica.
- [ ] La revisión «Plan antes del código» pasa: no cambia código.

## Lo que responde una persona

No aplica: solo cambian documentos de un plan.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Rn7oWYJxwRhepyJWgPSpqq
