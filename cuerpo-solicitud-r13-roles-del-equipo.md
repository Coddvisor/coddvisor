## Plan

Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo

Hace las tareas T1, T2 y T3 de su solicitud 1 (los roles y lo anotado) y las correcciones que dejó la revisión adversaria de T9. Marca T1, T2 y T3 como hechas en `tareas.md`. T9 queda sin marcar (ver «Revisión independiente»).

## Qué cambia

Cada persona del equipo de Coddvisor tiene un rol, y su rol dice qué parte del panel ve. Hoy cualquiera del equipo lee la cola de Talento. Con esto:

- Hay tres roles con fecha: solo cifras, revisor y administrador. Quien solo ve las cifras ya no recibe la cola.
- La fila «revisor» de hoy sigue valiendo y sigue entrando a la cola.
- La cola, el caso y resolver piden la parte «cola» del rol.
- Una persona tiene un solo rol vigente a la vez, y nadie entra al equipo con un rol que ya no está activo.

Todavía no hay pantalla ni cifras: eso llega en las solicitudes siguientes de R13.

## Qué decide quien aprueba

- [ ] **El catálogo vive en el esquema `control`, no en `identidad`** (`control.rol_del_equipo` y `control.parte_del_rol_del_equipo`). La prueba de fronteras RF-TAL-10 prohíbe que una tabla fuera de `identidad` apunte a una de `identidad`, y `control.equipo_coddvisor` apunta al catálogo. El plan decía `identidad`: se corrige en la solicitud «nombres del catálogo», que conviene unir primero.
- [ ] **Cambio de regla a la vista: las dos tablas entran a la lista cerrada del plano de control (BD-16)**, en `paquetes/base/verificador.ts` y en `02-base-de-datos.md`, con su porqué. Es lo que pide esa regla para agregar una tabla de clase control.
- [ ] **Se quitó la regla de valores fijos de `rol_del_equipo`** (solo «revisor») y se puso una clave foránea al catálogo, con la marca de contraer a la vista en la migración. Lo que valía antes sigue valiendo.
- [ ] **`empleo.revisar_equipo()` conserva su firma sin parámetro** y pide por dentro la parte «cola», para no tocar a sus seis llamadores. El plan decía `revisar_equipo(parte)`. La versión con parámetro llegará con las partes nuevas del panel. Hay que dejarlo escrito en el plan de R13 (modo cambio).
- [ ] **Se acepta que `coddvisor_puertas_identidad` ejecute `nucleo.equipo_actual()`**, para que `equipo_puede(parte)` use el contexto abierto por el portero y no reciba una cuenta de afuera. La alternativa (que reciba la cuenta) deja preguntar por cualquier cuenta. Fue el único hallazgo confirmado que se decidió no corregir.
- [ ] **Los roles y sus partes son datos con fecha.** El código pregunta por la parte, nunca por el rol.

## Trabajo relacionado

Plan unido en `main`: la solicitud de R13. Solicitud de nombres del catálogo (documentos), que conviene unir antes. Mientras no se una, el plan y el código dicen cosas distintas en los nombres. El plan del acceso entre sistemas (`arquitectura/funciones/2026-12-10-acceso-entre-sistemas`) se construye encima de esto.

## Cómo se comprobó

Con Node 26:

- `paquetes/base`: 588 pruebas pasan, más 2 fallos esperados: uno de otro tema y el de «quién ve el panel», que espera su puerta (`empleo.quienes_ven_el_panel`, de la solicitud 3).
- `paquetes/textos`: 10 pruebas pasan, con las tres claves de texto nuevas.
- `herramientas/`: 381 pruebas pasan. `biome`, `tsc` y `pnpm funciones` pasan.

No se pudo comprobar: las pruebas de `aplicaciones/servidor` piden Docker y el contenedor donde se hizo no lo tiene, y `pnpm verificar` completo no terminó porque `turbo` falla en ese contenedor antes de correr pruebas. Hay que correr `pnpm verificar` completo en una computadora con Node 26 y Docker antes de unir.

## Revisión independiente

Se corrieron `/code-review` y los cinco revisores de la revisión adversaria (base, estados imposibles, reglas del proyecto, privacidad y concurrencia), y el `verificador` volvió a correr cada prueba en una copia limpia, 3 veces cada una.

- **19 hallazgos con prueba, 19 confirmados, 0 descartados, 0 inestables.**
- **17 corregidos**, cada uno con su prueba permanente (en `roles-del-equipo-integridad.test.ts` y `paquetes/textos`):
  - la vigencia dependía de la zona horaria de la sesión (5 pruebas en 4 revisores): ahora son instantes comparados con `now()`;
  - la aplicación y los libros tenían `SELECT` sobre las tablas nuevas: ya no;
  - una parte se podía borrar: ya no se borra nada;
  - partes con periodos cruzados, partes fuera de la vigencia de su rol, roles sin partes, dos roles vigentes por persona y un rol inactivo en el equipo: ahora los rechazan disparadores con su candado, en vez de una restricción de exclusión (esa pide `btree_gist` y deja funciones sin comentar que la base no acepta);
  - tres claves de texto sembradas no existían en el catálogo y rompían `pnpm verificar`: agregadas, con trato de usted;
  - las tablas faltaban en la lista cerrada de control (BD-16): agregadas con su porqué.
- **1 aceptado a propósito:** el permiso sobre `nucleo.equipo_actual()` (ver «Qué decide quien aprueba»).
- **Sin corregir, por el plan o por el entorno:**
  - Las pruebas de T1 con `it.fails` fallaban al principio por la restricción vieja y no por la regla que probaban. Ya no es así, salvo la de «quién ve el panel», que sigue con `it.fails` hasta que exista su puerta.
  - T9 no se marca: su «Hecho cuando» pide un arreglo por cada hallazgo y hay uno aceptado.
- **Sospechas sin prueba, por falta de PostgreSQL real con dos conexiones:**
  - Resolver un caso con un rol que se quita a la vez: `resolver_revision` comprueba el permiso antes de esperar el candado del negocio y no lo vuelve a revisar al despertar. Es raro, porque el rol cambia con una migración.
  - La migración puede esperar hasta 1 segundo por un candado sobre la tabla del equipo y fallar por `lock_timeout`. Falla cerrado.
  - `es_del_equipo` no mira el catálogo: quien tiene un rol retirado sigue abriendo el equipo, y solo la parte pedida falla. Falla cerrado.

## Lo que revisa la máquina

- [ ] `npm run verificar` pasa en `sistema/`: no aplica, no se tocó.
- [ ] `pnpm verificar` pasa en la raíz: no pudo comprobarse completo (ver arriba).
- [x] Migración nueva: sellada con `pnpm candado`, fecha después de la última de `main`, foto rehecha con `pnpm foto`.
- [ ] Vector de contrato: no aplica.
- [ ] La revisión «Plan antes del código» pasa: nombra su plan.

## Lo que responde una persona

**Para crecer**
- [x] Crece con las personas del equipo, no con los negocios: pocas filas.

**Nada fijo**
- [x] Los roles y lo que ve cada uno son datos con fecha, no código.

**Datos**
- [x] Nada se borra: los roles y sus partes cambian por estado y fecha, y un `delete` se rechaza.
- [x] La operación ocurre entera en una transacción.
- [ ] Datos personales nuevos: no hay.

**Fronteras**
- [x] El módulo toca solo sus tablas: el catálogo está en `control`, junto a la tabla del equipo, y no se lee desde la aplicación.

**Requerimientos**
- [x] Las pruebas nuevas nombran RF-TAL-25.

**Las reglas**
- [x] Una regla impidió una forma mejor: la lista cerrada de control (BD-16) pedía agregar las dos tablas, y se propone a la vista, con su porqué.

🤖 Generated with [Claude Code](https://claude.ai/code/session_01Rn7oWYJxwRhepyJWgPSpqq)

https://claude.ai/code/session_01Rn7oWYJxwRhepyJWgPSpqq
