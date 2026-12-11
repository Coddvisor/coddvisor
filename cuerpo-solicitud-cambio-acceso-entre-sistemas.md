## Plan

No cambia código. Cambia el plan de `arquitectura/funciones/2026-12-10-acceso-entre-sistemas` (modo cambio, ya unido en la #346) y dos requerimientos (RF-NEG-12 y RF-TAL-25).

## Qué cambia

Nada nuevo para quien usa el sistema todavía. Al empezar a implementar se halló que la ronda R13 (el panel del equipo), ya con plan en `main`, crea el catálogo de roles del equipo y `identidad.equipo_puede(parte)`. Esta solicitud ajusta el plan del acceso entre sistemas para construirse encima de R13 y no duplicarlo:

- El catálogo de roles de R13 recibe las columnas `sistema` y `ofrecible_por_pedido`. No hay otra tabla con el mismo nombre.
- Pedir, decidir y suspender usan la parte «accesos» de `equipo_puede`, que lleva solo el rol de administrar. Ya no hay un permiso grave aparte.
- Por pedido solo se dan los roles de solo cifras y de revisar. El de administrar solo por el flujo revisado.
- Se construye después de la primera solicitud de R13. Las tareas pasan de 22 a 21, porque R13 ya quita la restricción de roles.
- La tarea del piso espera el flujo de R9 (T40 y T43), que todavía no existe.
- El orden de construcción es R14 (la Ficha RUC), después la primera solicitud de R13 y al final esta función: las tres migraciones rehacen `foto/` y el candado, y R13 y R14 también cambian `empleo.resolver_revision`. No se construyen a la vez.

## Qué decide quien aprueba

- [ ] Cambiar RF-TAL-25, que decidió la fundadora el 10-dic: hoy dice que nadie se suma al equipo desde el panel. Se propone permitir sumar a quien ya es del equipo en otro sistema, por un pedido aceptado por las dos partes con segundo paso, y solo con solo cifras o revisar. Necesita la aprobación de la fundadora. Si no responde, RF-TAL-25 queda como está y el pedido aceptado no puede construirse.
- [ ] Construir en el orden R14, R13 y esta función (recomendado), en vez de en paralelo, que haría chocar las migraciones, la foto del esquema y `resolver_revision`.
- [ ] Agregar RF-NEG-12 a la ola 5, que está abierta: recalcula la estimación de la ola. Ya estaba en la solicitud anterior; aquí solo cambia su regla de fábrica.

## Trabajo relacionado

Corrige el plan unido en la #346. Se apoya en la ronda R13 (`arquitectura/talento/rondas/r13-el-panel-del-equipo`) y en R9 (tareas T40 y T43). La solicitud #350 (R14) usa hoy el mismo código RF-TAL-24 que R13: debe renumerar el suyo a RF-TAL-26 antes de unirse. Esa corrección es de esa rama, no de esta.

## Cómo se comprobó

`pnpm funciones` pasa (7 planes sin faltas). Con Node 26, `vitest` en `herramientas/` pasa (381 pruebas). `pnpm verificar` completo no pudo terminar: `turbo` falla con «Exec format error» en el contenedor donde se preparó esto, antes de correr ninguna prueba. No se tocó `sistema/`, así que `npm run verificar` no aplica.

## Revisión independiente

No hubo sobre este cambio. El choque con R13 lo halló el trabajo de implementación al empezar T1 y T2, antes de escribir código.

## Lo que revisa la máquina

- [ ] `npm run verificar` pasa en `sistema/`: no aplica, no se tocó.
- [ ] `pnpm verificar` pasa en la raíz: no pudo comprobarse completo (ver arriba).
- [ ] Migración nueva: no hay en esta solicitud.
- [ ] Vector de contrato: no aplica.
- [ ] La revisión «Plan antes del código» pasa: no cambia código.

## Lo que responde una persona

No aplica todavía: es solo el plan. Cada punto se contesta en las solicitudes de código.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Rn7oWYJxwRhepyJWgPSpqq
