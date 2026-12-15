---
name: especificar
description: Empieza toda función nueva de Coddvisor escribiendo su especificación (qué hace y por qué), antes de cualquier plan o código. Es la fase 2 de las siete fases antes del código. Úsela siempre que la persona pida construir, crear, elaborar, programar o agregar algo al sistema (un módulo, una pantalla, un cálculo, un reporte, una regla), aunque no diga «especificar»; por ejemplo, «elabore el módulo de punto de venta». También en modo cambio, cuando el plan de una función ya unida tiene que cambiar. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Especificar

Fase 2 de las siete (`arquitectura/funciones/LEEME.md`, que tiene el formato y
las reglas de las preguntas). **No escriba código en ningún momento.** El
código espera a que el plan de esta función esté unido a `main`, y el gancho
«plan antes del código» lo frena si se intenta antes.

## 1. Quién la hace

Pregunte con AskUserQuestion «¿Quién hace esta especificación?», con las
iniciales activas de `arquitectura/funciones/equipo.json`. Unas iniciales
nuevas («Otra») se agregan a `equipo.json` en esta misma solicitud.

## 2. Lea lo que ya está decidido

Antes de preguntar nada:

- la constitución (`arquitectura/bases/00-constitucion.md`) o, si no existe,
  las bases;
- los requerimientos del área en `arquitectura/requerimientos/` (su ola, su
  regla, lo de fábrica y sus casos) y `olas.json`;
- las páginas de los módulos que toca (`arquitectura/modulos/`);
- las funciones anteriores de `arquitectura/funciones/` y las solicitudes
  abiertas del tema (`gh pr list --state open --search "<tema>"`): si alguien
  ya la está especificando, dígalo y pare.

## 3. ¿Es una función o varias?

Una función es algo que una persona usa por sí solo y que cabe en un plan de
unas quince tareas. Si el pedido es más grande («el módulo entero de punto de
venta»), arme la lista de funciones candidatas desde los requerimientos del
área y pregunte con AskUserQuestion (selección múltiple) cuáles se
especifican ahora. Una carpeta por función.

## 4. Pregunte lo que falta

Con AskUserQuestion, en rondas de hasta tres, solo lo que cambia lo que se
construye y no responden las bases ni los requerimientos: casos límite (dos
cajas a la vez, sin internet, una devolución a los 8 días), qué pasa ante un
error, qué queda fuera. Cada opción con lo que se gana y lo que se paga, con
un ejemplo de tienda, la recomendada primero. Si la persona pregunta «¿cómo lo
harías?», vuelva al qué: el cómo es de `/planear`.

## 5. Escriba la especificación

Primero el lugar del plan (`arquitectura/funciones/LEEME.md`, «Los dos
lugares de un plan»). El formato es el mismo en los dos; cambia solo la
carpeta:

- **Si lo que cumple son requerimientos de Talento (RF-TAL), es una ronda.**
  Pregunte con AskUserQuestion su número (la siguiente libre en
  `arquitectura/talento/rondas/`, recomendada) y cree
  `arquitectura/talento/rondas/rN-nombre-corto/especificacion.md`.
- **Si no, es una función:**
  `arquitectura/funciones/AAAA-MM-DD-nombre-corto/especificacion.md` (hoy, en
  minúsculas y con guiones).

Escríbala con la cabecera y las secciones del `LEEME.md`: Para qué, Quién lo
usa, Lo que hace, Lo que cumple, Fuera de alcance, Terminado cuando, Dudas y
Aclaraciones (vacía).

- **Cumple:** los códigos de los requerimientos que cumple. El trabajo que no
  cumple ningún requerimiento (un cimiento, un componente) nombra las reglas de
  las bases que cumple (BD-01, EX-10). No invente requerimientos de relleno.
- **Un requerimiento nuevo** se escribe donde viven los de su producto
  (`arquitectura/requerimientos/`, o `arquitectura/talento/RF-TAL.md` en
  Talento) con el formato de su `LEEME.md`. Si entra a una ola abierta, avise que lo
  aprueba un administrador y que recalcula la estimación de la ola.
- **Qué y porqué**, nunca stack, tablas ni archivos.
- Lo que no sabe, márquelo `[NECESITA ACLARACIÓN: la pregunta]`. No lo invente.

Corra `pnpm funciones` y corrija lo que diga.

## 6. Apruebe y siga

Muestre la especificación y pregunte con AskUserQuestion si se aprueba y
quién la aprueba, con las iniciales activas de `arquitectura/funciones/equipo.json`
(en una ronda de Talento la aprueba la fundadora:
`arquitectura/talento/rondas/LEEME.md`). Con el sí, agregue a la cabecera
`Aprobó: XX, AAAA-MM-DD`, con esas iniciales y la fecha de hoy. La fase
siguiente es `/aclarar`, en la misma rama: las fases 2 a 5 van en una sola
solicitud.

## Modo cambio

Si una función ya unida tiene que cambiar (apareció algo al implementar),
cambie su especificación o su plan en una rama nueva desde `main`, anote en
Aclaraciones qué cambió y por qué, y siga las fases que el cambio toque. El
cambio se une antes de seguir con el código.

**Pausar o retomar un plan** también es modo cambio, en su propia solicitud
(`arquitectura/funciones/LEEME.md`, «La cabecera»):

- **Para pausarlo:** la especificación lleva `En pausa: AAAA-MM-DD` en su
  cabecera, y un párrafo arriba de sus tres archivos dice por qué y qué hace
  falta para retomarlo. Se anota en Aclaraciones.
- **Para retomarlo:** se quitan la línea y los párrafos, Aclaraciones dice
  por qué se retoma, y se cambia lo que haga falta. La especificación se
  vuelve a aprobar («Aprobó:» con el día nuevo), y el plan también si
  cambió.
