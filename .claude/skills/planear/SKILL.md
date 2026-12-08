---
name: planear
description: Escribe el plan de una función de Coddvisor (módulos, tablas, rutas, pantallas, ajustes, decisiones, pruebas y riesgos) a partir de su especificación ya aclarada, con el subagente arquitecto y las skills del tema. Es la fase 4 de las siete fases antes del código, después de /aclarar. Úsela cuando una especificación de arquitectura/funciones/ ya no tiene dudas, o cuando la persona pida el plan o el diseño técnico de una función. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Planear

Fase 4 de las siete (`arquitectura/funciones/LEEME.md`). No escriba código: el
plan dice cómo se construye; el código espera a que esté unido a `main`.

## 1. Antes de empezar

- La especificación no tiene ningún `[NECESITA ACLARACIÓN]`. Si tiene, la fase
  que toca es `/aclarar`.
- Pregunte con AskUserQuestion «¿Quién hace este plan?», con las iniciales
  activas de `arquitectura/funciones/equipo.json`.

## 2. Reúna el plan

- Llame al subagente `arquitecto` con la especificación, sus requerimientos y
  sus módulos. Devuelve módulos, tablas, rutas, pantallas, ajustes, pruebas
  primero y riesgos.
- Según lo que toque la función, lea las skills de la tabla de `CLAUDE.md`
  («Tarea en el monorepo nuevo»): `base-de-datos` para tablas y migraciones,
  `dinero-y-leyes` para importes e impuestos, `pantalla`, `sistema-de-diseno` y
  `textos` para lo que ve la persona, `sin-conexion` para lo que baja al
  teléfono, `ruta-de-api` para el servidor, `personalizacion` para lo que el
  negocio cambia, `modulo` para un módulo nuevo o sus fronteras.
- Busque en el código lo que ya existe antes de proponer algo nuevo.

## 3. Pregunte las decisiones de estructura

Lo que otro módulo va a dar por cierto o es caro de deshacer (una tabla, un
contrato entre módulos, una dependencia nueva) se pregunta con AskUserQuestion:
hasta tres opciones, cada una con lo que se gana y lo que se paga, la
recomendada primero. Lo reversible (nombres, cómo se ordena un archivo por
dentro) se decide sin preguntar y se dice.

## 4. Escriba el plan

`plan.md` en la carpeta de la función, con la cabecera `Autor:` y `Fecha:` y
las secciones del `LEEME.md`:

- **Lo que se construye:** módulos, tablas, rutas, pantallas y ajustes. Cada
  parte dice qué códigos de «Cumple» cubre; ningún código queda sin parte.
- **Decisiones:** cada una con «Decidí», «Descarté» (la alternativa y su
  costo) y «Se rompe si» (un escenario concreto, no «hay que pensar en
  escalar»).
- **Pruebas:** qué prueba cubre cada código y cada caso de sus requerimientos.
  Cada prueba nombra su código.
- **Riesgos:** qué pasa con dos personas o dos cajas a la vez sobre lo mismo,
  sin internet o con un servicio de fuera caído («se degrada así, no pierde
  este dato»), y con una persona que nunca usó un programa de gestión.
- **Skills y revisores:** qué skills usa la implementación y si pide
  `/revision-adversaria` (dinero, tablas, migraciones, permisos, datos
  personales, sincronización).

Corra `pnpm funciones` y corrija lo que diga.

## 5. Apruebe y siga

Muestre el plan y pregunte con AskUserQuestion si se aprueba. Con el sí, la
fase siguiente es `/tareas`, en la misma rama.
