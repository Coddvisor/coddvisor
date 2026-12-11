## Plan

No cambia código. Trae la especificación, el plan y las tareas de `arquitectura/funciones/2026-12-10-acceso-entre-sistemas`, y los requerimientos que cambian (RF-NEG-12 nuevo y RF-TAL-06 cambiado).

## Qué cambia

Todavía nada para quien usa el sistema: es el plan de una función. Cuando se construya, quien administra el equipo de Coddvisor en un sistema podrá pedir que una persona del equipo entre también a otro (hoy, Talento) sin invitarla de nuevo por correo. El otro sistema ve de dónde viene el pedido y quien lo administra lo acepta o lo rechaza y elige el rol. La persona también acepta. Cada quien verá a qué sistemas entra y se podrá suspender todo de una vez. La fundadora y un administrador del repositorio forman un piso fijo que ningún pedido quita.

## Qué decide quien aprueba

- [ ] Agregar RF-NEG-12 a la ola 5, que está abierta: recalcula la estimación de la ola. Se recomienda aprobar; si no responde, la ola queda con la estimación de hoy.
- [ ] Cambiar RF-TAL-06: la lista del equipo pasa a ser un piso fijo y suma lo que entra por un pedido aceptado.
- [ ] Guardar los accesos por pedido en la misma tabla del equipo, con una marca de origen (recomendado), en vez de una tabla aparte.
- [ ] Retención de 2 años sin borrar: los pedidos quedan eliminados y sin rol de origen, y las anotaciones quedan solo con números.
- [ ] Dejar para la primera tarea cómo nace el piso en una base real, sin correos en el repositorio.

## Trabajo relacionado

Nada del tema en `main` ni en solicitudes abiertas o cerradas.

## Cómo se comprobó

`pnpm funciones` pasa (6 planes sin faltas). Con Node 26, `vitest` en `herramientas/` pasa (381 pruebas). `pnpm verificar` completo termina con código 1: `turbo` falla con «Exec format error» al lanzar tareas de paquetes en este contenedor, antes de correr ninguna prueba. Es un problema del entorno, no de estos documentos. `npm run verificar` en `sistema/` no se corrió: no se tocó `sistema/`.

## Revisión independiente

No hubo sobre el código, porque no hay código. El subagente `arquitecto` revisó el plan y halló tres choques (RNF-SEG-01 mal citado, una salvedad de RF-NEG-12 contra «sin cadenas» y la retención contra «nada se borra»); los tres se corrigieron.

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
