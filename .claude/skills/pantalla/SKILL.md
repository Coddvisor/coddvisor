---
name: pantalla
description: Arma o cambia una pantalla de la web de oficina o de la app (lista, documento, ficha, panel) usando solo componentes del catálogo, textos por clave y datos del módulo. Se usa al crear una pantalla, una ruta, un formulario o una tabla, o al cambiar cómo se ve o se comporta una pantalla existente. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Pantalla

Una pantalla **compone**: elige un patrón, llama componentes del catálogo y
conecta datos. No dibuja controles ni escribe textos sueltos. Las reglas de
fondo están en `arquitectura/bases/04-experiencia.md`.

## Antes de escribir

1. ¿Qué tarea resuelve y en cuántos toques? Lo frecuente, en tres (EX-09).
2. ¿Qué patrón es? Lista, documento, ficha o panel (EX-08). Los cuatro son
   componentes del catálogo: la pantalla los llena, no los rehace.
3. ¿Cuál es la única acción principal (EX-10)?
4. ¿Qué puede personalizar el negocio aquí? Columnas y filtros guardados,
   términos propios, campos propios. Ver la skill `personalizacion`.

## Dónde va

| | Web (oficina) | App (caja y dueño) |
|---|---|---|
| Ruta | `aplicaciones/web/src/routes/` (TanStack Router) | `aplicaciones/movil/app/` (Expo Router) |
| Pantalla | `aplicaciones/web/src/modulos/<modulo>/` | `aplicaciones/movil/src/modulos/<modulo>/` |
| Datos | Cliente de Hono con TanStack Query | SQLite local con las consultas de PowerSync |
| Componentes | `paquetes/ui-web` | `paquetes/ui-movil` |

La ruta solo importa la pantalla. La pantalla usa el `dominio` y los contratos
del módulo, nunca su base ni su servidor.

## Cómo se arma

- **Formularios.** React Hook Form con el esquema Zod del contrato del módulo.
  Los campos propios del negocio se dibujan con el registro de tipos de campo
  (`CampoPropio`), que elige el componente del catálogo para cada tipo.
- **Listas.** TanStack Table en la web, FlashList en la app. Siempre por
  cursor y con límite. El estado de la tabla (columnas, orden, filtros) se
  guarda como vista con nombre.
- **Textos.** Solo claves del catálogo (skill `textos`). Importes y fechas, con
  el formateador del país.
- **Estados.** Los cuatro, siempre:
  - vacío: dice para qué sirve y ofrece el primer paso (EX-14);
  - cargando: muestra avance si tarda más de un segundo;
  - error: qué pasó y qué hacer (EX-04);
  - sin red: «Guardado en este teléfono» (EX-12).
- **Densidad.** En el teléfono, una columna y una decisión. En el escritorio,
  listas densas con acciones sobre varias filas.
- **Lo reversible no pregunta:** se hace y se ofrece deshacer (EX-11).

## Lo que nunca

- Un control dibujado en la pantalla, un color, un tamaño o un texto escrito a mano.
- `className` que cambie la forma de un componente del catálogo.
- Leer la base o el servidor de un módulo desde una pantalla.
- Una lista sin límite.

## Antes de darla por terminada

1. Capturas a 375 píxeles en claro y en oscuro, y a 1280 en la web.
2. axe sin faltas de nivel AA.
3. El JavaScript de la pantalla de la oficina, alrededor de 300 KiB (EX-20).
4. En la app, la tarea medida en un Android de gama baja y sin red si es la caja.
5. La lista final de `design-taste-frontend`: cómo se ve y cómo se mueve.
6. El subagente `revisor-de-pantallas` la revisa contra 04.
