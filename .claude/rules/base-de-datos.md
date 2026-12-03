---
paths:
  - "paquetes/base/**"
  - "modulos/*/base/**"
  - "paquetes/**/migraciones/**"
  - "modulos/**/migraciones/**"
  - "paquetes/**/sync-streams/**"
  - "modulos/**/sync-streams/**"
---

# Al tocar la base de datos

- Las reglas son las de `arquitectura/bases/02-base-de-datos.md`.
- Toda tabla, migración, índice, política o stream va por la skill
  `base-de-datos`. Lo que baja al teléfono, también por `sin-conexion`.
- Una migración aceptada no se edita. Nadie ejecuta SQL a mano en una base real.
- Toda migración nueva pasa por el subagente `revisor-de-base`, y un cambio de
  riesgo por `/revision-adversaria`.
