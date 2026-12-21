---
name: implementar
description: Escribe el código y las pruebas de una función de Coddvisor cuyo plan ya está unido a main, una tarea a la vez, con pruebas primero, o declara una de las salidas sin plan (arreglar un error con su prueba, actualizar dependencias, ordenar código). Es la fase 6 de las siete fases antes del código. Úsela cuando la persona pida implementar, programar o hacer las tareas de una función con plan, o arreglar un error, subir dependencias u ordenar código. Sin plan en main no escribe código. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Implementar

Fase 6 de las siete (`arquitectura/funciones/LEEME.md`). El gancho «plan antes
del código» deja escribir en `aplicaciones/`, `paquetes/` y `modulos/` solo
cuando esta fase dejó su marca: la función en curso, con su plan en `main`, o
una salida declarada.

## 1. Traiga main y encuentre el plan

Corra `git fetch origin main`. Pregunte qué plan se implementa si no está
claro. Un plan vive en uno de dos lugares (`arquitectura/funciones/LEEME.md`):
una función, `arquitectura/funciones/<carpeta>/`, o una ronda de Talento,
`arquitectura/talento/rondas/<rN-nombre>/`. En los dos lleva
`especificacion.md`, `plan.md` y `tareas.md`. Compruebe que sus tres archivos
están en `origin/main`
(`git cat-file -e origin/main:<ruta>`).

- **Si no están:** no escriba código. Si la solicitud del plan está abierta,
  diga que falta que un administrador la una. Si no hay plan, la fase que toca
  es `/especificar`.
- **Si su especificación dice `En pausa:`:** no escriba código. Diga desde
  cuándo y por qué está en pausa (el párrafo de arriba de sus archivos), y que
  se retoma con `/especificar` en modo cambio. El gancho y la revisión de
  GitHub también lo frenan.
- **Si la persona pide un arreglo, una actualización de dependencias u
  ordenar código**, vaya a «Las salidas», abajo.

## 2. Quién y qué tareas

Quién implementa no se pregunta (tampoco en «Las salidas»): sale de «Cómo
pregunta cada skill», en `arquitectura/funciones/LEEME.md`. Con
AskUserQuestion:

1. «¿Qué tareas hace ahora?», con las pendientes de `tareas.md`: «Solo la
   siguiente (Tn)» (recomendada), «Las tres siguientes», «Todas las
   pendientes», y la libre para elegir otras. Ofrezca solo tareas cuyas
   «Necesita:» ya están hechas; dos tareas que no se necesitan entre sí
   pueden ir a la vez, en manos distintas.

Antes de preguntar, busque las solicitudes abiertas de la misma función
(`gh pr list --state open --search "<carpeta>"`) y diga qué tareas ya tiene
otra persona, para que nadie haga la misma dos veces.

## 3. Deje la marca

Escriba `.funcion-en-curso.json` en la raíz de la copia de trabajo (git lo
ignora), exactamente con esta forma, con la carpeta del plan y las tareas
elegidas:

```json
{ "plan": "arquitectura/funciones/2026-12-09-cobro-parcial", "tareas": ["T3", "T4"], "autor": "FA" }
```

La marca vence sola: cuando las tareas que nombra ya están hechas en `main`, el
gancho vuelve a cerrar el código.

## 4. Cada tarea, en orden

1. La prueba que falla primero. Su nombre o el de su grupo nombra el código
   que cumple (`it("RF-VEN-03: …")`), como pide
   `arquitectura/requerimientos/LEEME.md`. Córrala y véala fallar.
2. El código mínimo que la hace pasar, con las skills del plan («Skills y
   revisores»).
3. Ordenar, con las pruebas en verde.
4. Marcar la tarea en `tareas.md`: cambie solo `- [ ]` por `- [x]` y agregue
   ` (hecha por XX, AAAA-MM-DD)` al final de la última línea de esa tarea
   (una tarea puede seguir en varias líneas). Ninguna otra línea de la
   especificación, el plan o las tareas cambia aquí: si el plan está mal, pare
   y use `/especificar` en modo cambio.
5. Un commit por tarea, que nombra la tarea y sus códigos.

## 5. Pare

Al terminar las tareas elegidas, corra `pnpm verificar` y lea su código de
salida real. Diga qué tareas quedaron hechas y cuáles faltan. La fase
siguiente es `/validar`. No siga con tareas que la persona no eligió.

## Las salidas

Para lo que no necesita las siete fases, pregunte con AskUserQuestion cuál
es, y su motivo en una frase:

- **arreglo:** arreglar un error. Lleva una prueba que lo reproduce y falla
  antes del arreglo.
- **dependencias:** solo `package.json`, `pnpm-lock.yaml` y
  `pnpm-workspace.yaml`.
- **ordenar:** cambia cómo está escrito el código, no lo que hace.
- **empezado antes del candado:** solo mientras dure la transición de
  `arquitectura/funciones/candado.json`, en una rama con commits del día del
  encendido o de antes.

Deje la marca con esa forma, con la rama actual (`git branch --show-current`):
la salida vale solo en esa rama.

```json
{ "salida": "arreglo", "motivo": "El total no sumaba el descuento", "autor": "FA", "rama": "claude/arreglo-total" }
```

La solicitud la dice en una línea propia: `Sin plan: arreglo. <motivo>` (o
`dependencias`, `ordenar`, o `Sin plan: empezado antes del candado`). La
revisión «Plan antes del código» de GitHub la comprueba, y quien aprueba la
lee.
