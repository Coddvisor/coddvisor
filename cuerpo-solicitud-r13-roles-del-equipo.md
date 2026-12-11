## Plan

Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo

Hace las tareas T1, T2 y T3 de su solicitud 1 (los roles y lo anotado). Las marca como hechas en `tareas.md`.

## Qué cambia

Cada persona del equipo de Coddvisor tiene un rol, y su rol dice qué parte del panel ve. Hoy cualquiera del equipo lee la cola de Talento. Con esto:

- Hay tres roles con fecha: solo cifras, revisor y administrador. Quien solo ve las cifras ya no recibe la cola.
- La fila «revisor» de hoy sigue valiendo y sigue entrando a la cola.
- La cola, el caso y resolver piden la parte «cola» del rol.

Todavía no hay pantalla ni cifras: eso llega en las solicitudes siguientes de R13.

## Qué decide quien aprueba

- [ ] El catálogo de roles vive en el esquema `control` y no en `identidad` (la prueba de fronteras RF-TAL-10 lo exige, porque la tabla del equipo apunta a él). El plan de R13 decía `identidad`: se corrige en la solicitud «nombres del catálogo». Se recomienda unir esa primero.
- [ ] Se quitó la regla de valores fijos de `rol_del_equipo` (solo «revisor») para poner una clave foránea al catálogo, con la marca de contraer a la vista en la migración. Lo que valía antes sigue valiendo.
- [ ] `empleo.revisar_equipo()` conserva su firma sin parámetro y pide por dentro la parte «cola», para no tocar a sus seis llamadores. El plan decía `revisar_equipo(parte)`. La versión con parámetro llegará con las partes nuevas del panel.

## Trabajo relacionado

Plan unido en `main`: la solicitud de R13. Solicitud de nombres del catálogo (documentos), que conviene unir antes. El plan del acceso entre sistemas (`arquitectura/funciones/2026-12-10-acceso-entre-sistemas`) se construye encima de esto.

## Cómo se comprobó

Con Node 26: 579 pruebas de `paquetes/base` pasan, más 2 fallos esperados (una de otro tema y la de «quién ve el panel», que espera su puerta); `biome`, `tsc` y `pnpm funciones` pasan. Las pruebas de `aplicaciones/servidor` no corrieron: piden Docker y el contenedor donde se hizo no lo tiene. `pnpm verificar` completo no terminó: `turbo` falla en ese contenedor antes de correr pruebas.

## Revisión independiente

No hubo todavía. La tarea T9 de R13 pide `revisor-de-base` sobre la migración y `/revision-adversaria` (permisos y datos personales), y no se han corrido. Conviene correrlas antes de unir.

## Lo que revisa la máquina

- [ ] `npm run verificar` pasa en `sistema/`: no aplica, no se tocó.
- [ ] `pnpm verificar` pasa en la raíz: no pudo comprobarse completo (ver arriba).
- [ ] Migración nueva: sellada con `pnpm candado`, fecha después de la última de `main`, foto rehecha con `pnpm foto`.
- [ ] Vector de contrato: no aplica.
- [ ] La revisión «Plan antes del código» pasa: nombra su plan.

## Lo que responde una persona

**Para crecer**
- [x] Crece con las personas del equipo, no con los negocios: pocas filas.

**Nada fijo**
- [x] Los roles y lo que ve cada uno son datos con fecha, no código.

**Datos**
- [x] Nada se borra: los roles y sus partes cambian por estado y fecha.
- [ ] Datos personales nuevos: no hay.

**Requerimientos**
- [x] Las pruebas nuevas nombran RF-TAL-25.

🤖 Generated with [Claude Code](https://claude.ai/code/session_01Rn7oWYJxwRhepyJWgPSpqq)

https://claude.ai/code/session_01Rn7oWYJxwRhepyJWgPSpqq
