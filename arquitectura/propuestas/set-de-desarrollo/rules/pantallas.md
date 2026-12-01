---
paths:
  - "aplicaciones/web/**"
  - "aplicaciones/movil/**"
  - "paquetes/ui-*/**"
  - "paquetes/tokens/**"
---

# Al tocar pantallas o componentes

- Las reglas son las de `arquitectura/bases/04-experiencia.md`.
- Una pantalla llama componentes del catálogo; nunca dibuja un control ni
  escribe un color, un tamaño o un texto. Skill `pantalla`.
- Un componente nuevo o un cambio de diseño va por la skill `sistema-de-diseno`:
  vale para la web y la app a la vez.
- Todo texto, por la skill `textos`.
- Al terminar, el subagente `revisor-de-pantallas`.
