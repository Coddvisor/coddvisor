## Plan

No cambia código. Corrige nombres en el plan de R13 (`arquitectura/talento/rondas/r13-el-panel-del-equipo`) y en el plan del acceso entre sistemas (`arquitectura/funciones/2026-12-10-acceso-entre-sistemas`), y deja una línea en Aclaraciones de las dos especificaciones.

## Qué cambia

Nada para quien usa el sistema. Al construir R13 se vio que el catálogo de roles del equipo no puede vivir en el esquema `identidad`: una prueba de fronteras (RF-TAL-10) prohíbe que una tabla fuera de `identidad` apunte con clave foránea a una de `identidad`, y la tabla del equipo (`control.equipo_coddvisor`) apunta a ese catálogo. Los nombres pasan a:

- `control.rol_del_equipo` y `control.parte_del_rol_del_equipo` (antes `identidad.*`).
- `control.sistema_del_equipo`, el catálogo de sistemas del acceso entre sistemas, por la misma regla.

`identidad.equipo_puede(parte)` sigue en `identidad`: es una puerta, no una tabla.

## Qué decide quien aprueba

- [ ] Poner los catálogos del equipo en el esquema `control`, junto a la tabla del equipo (se recomienda; lo eligió FE el 2026-12-11). La alternativa era dejarlos en `identidad` y nombrar una excepción en la prueba de fronteras, que es debilitar esa prueba.

## Trabajo relacionado

La solicitud de código de R13 (rama `claude/r13-roles-del-equipo`, tareas T1 a T3) ya usa estos nombres. Conviene unir esta antes que aquella, para que el plan y el código digan lo mismo. Las dos tocan `tareas.md` de R13 en líneas distintas (esta cambia el texto de T2, aquella marca T1 a T3 como hechas): si hay conflicto, se conservan los dos cambios.

## Cómo se comprobó

`pnpm funciones` pasa (8 planes sin faltas). Solo cambian documentos de `arquitectura/`. `pnpm verificar` completo no se corrió en el contenedor donde se preparó esto: tiene Node 22 y `turbo` falla antes de correr pruebas.

## Revisión independiente

No hubo: solo cambia el nombre de unas tablas en dos planes.

## Lo que revisa la máquina

- [ ] `npm run verificar` pasa en `sistema/`: no aplica, no se tocó.
- [ ] `pnpm verificar` pasa en la raíz: no pudo comprobarse completo (ver arriba).
- [ ] Migración nueva: no hay en esta solicitud.
- [ ] Vector de contrato: no aplica.
- [ ] La revisión «Plan antes del código» pasa: no cambia código.

## Lo que responde una persona

No aplica: solo cambian nombres en dos planes.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Rn7oWYJxwRhepyJWgPSpqq
