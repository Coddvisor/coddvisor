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
5. ¿Dónde vive en el menú? En una sola fila, dentro del grupo cuyo nombre la
   describe, y con un solo nombre: el de su fila es el de su título, la
   pestaña del navegador, el buscador y la ayuda (EX-22, EX-25). El menú marca
   dónde está la persona, en la web y en el teléfono (EX-26).
6. ¿Algo espera a otra persona? Una autorización, una aprobación o un PIN es
   una traba: se pide solo si la regla de la tienda la prendió, y de fábrica
   viene apagada (EX-27). La pantalla lee la regla: nunca la da por prendida
   ni la promete en un texto. No son trabas, y siguen: lo que cuida la cuenta
   y sus aparatos, la confirmación antes de enviar, mover dinero o emitir
   (EX-11) y el cierre de una caja que está a nombre de otra persona. Lo que
   le toca a otra persona sigue a la vista y dice a quién le toca (EX-24).

(Cambio del 9-dic-2026: las preguntas 5 y 6 salen de EX-22 a EX-27, que
nacieron en la maqueta del ERP, `prototipos/erp/`.)

## Dónde va

| | Web (oficina) | App (caja y dueño) |
|---|---|---|
| Ruta | `aplicaciones/web/src/rutas/` (TanStack Router) | `aplicaciones/movil/app/` (Expo Router) |
| Pantalla | `aplicaciones/web/src/modulos/<modulo>/` | `aplicaciones/movil/src/modulos/<modulo>/` |
| Datos | Cliente de Hono con TanStack Query | SQLite local con las consultas de PowerSync |
| Componentes | `paquetes/ui-web` | `paquetes/ui-movil` |

La ruta solo importa la pantalla. La pantalla usa el `dominio` y los contratos
del módulo, nunca su base ni su servidor.

En la web de Talento, toda pantalla que no se abre sin cuenta baja en su propio
archivo, al abrirla (RF-TAL-27). La ruta (`src/rutas/<nombre>.tsx`) se queda con
el camino, la búsqueda, lo que carga y su `staticData`. La pantalla va en
`src/rutas/pantalla-de-<nombre>.tsx` y lee sus datos con `getRouteApi`. La ruta la
pide con `lazyRouteComponent(siYaNoEsta(() => import(…)), "…")` y, si le arma
algo alrededor (sus datos, su portada), con `conSuPantalla`
(`src/archivo-aparte.ts`). Lo que usan las dos va en un archivo aparte en `src/`:
si la ruta importa algo de su pantalla, la pantalla entera vuelve a la primera
bajada. Las que se abren sin cuenta están en `RUTAS_SIN_CUENTA` (`src/menu.ts`), y
`menu.test.ts` frena la ruta nueva que no sigue la regla. (Cambio del
28-dic-2026, ronda R25.)

## Cómo se arma

- **Formularios.** React Hook Form con el esquema Zod del contrato del módulo.
  Los campos propios del negocio se dibujan con el registro de tipos de campo
  (`CampoPropio`), que elige el componente del catálogo para cada tipo.
  En la web de Talento el esquema no se importa, porque traería Zod
  (RF-TAL-27): los valores de un contrato que la web usa se importan de
  `@coddvisor/empleo/contratos/valores`, y los tipos, con `import type { … }`.
  (Cambio del 20-dic-2026.)
- **Listas.** Una lista de registros es una tabla (EX-29), también en el
  teléfono: TanStack Table en la web; en la app, FlashList para las filas,
  con la primera columna fija, la del importe principal fija a la derecha y
  las demás corriendo de lado juntas. Nunca tarjetas en su lugar. La fecha va
  en su columna, no como título de un grupo; los importes, a la derecha, y el
  total, al pie. La única excepción es «Quienes postulan», de Talento: en una
  caja angosta es de filas que se tocan enteras (EX-29; cambio del
  23-dic-2026, ronda R36 de Talento). Siempre por cursor y con límite. El
  estado de la tabla (columnas, orden, filtros) se guarda como vista con
  nombre. Una lista corta
  de cosas que se ajustan una por una con su botón (el equipo, los locales,
  los medios de cobro) es una lista de filas (`ListaDeFilas`), no una tabla.
- **Textos.** Solo claves del catálogo (skill `textos`). Importes y fechas, con
  el formateador del país.
- **Estados.** Los cuatro, siempre:
  - vacío: dice para qué sirve y ofrece el primer paso (EX-14);
  - cargando: muestra avance si tarda más de un segundo;
  - error: qué pasó y qué hacer (EX-04);
  - sin red: «Guardado en este teléfono» (EX-12).
- **Densidad.** En el teléfono, la página en una columna y una decisión; sus
  tablas, con las mismas columnas que en el escritorio (EX-29, con su
  excepción). En el escritorio, listas densas con acciones sobre varias filas.
- **Lo reversible no pregunta:** se hace y se ofrece deshacer (EX-11).
- **Menú.** Una pestaña separa lo que ya está en la pantalla: nunca lleva a
  otra fila del menú. El «…» no repite las filas de su grupo. Ni el menú ni el
  buscador ofrecen lo que el rol o el plan no trae (EX-22).
- **Dinero.** El resumen de un turno o de un día va por medio de pago, con
  cuántas ventas y cuánto suma cada uno. Lo que no es venta va aparte, con su
  motivo (EX-23).
- **Lo que arma la tienda,** como la etiqueta de una prenda: la vista previa es
  a escala y cambia con cada cambio, y lo que no entra se avisa ahí mismo, sin
  bloquear (EX-28). Lo que se puede elegir es un dato: skill `personalizacion`.

## Lo que nunca

- Un control dibujado en la pantalla, un color, un tamaño o un texto escrito a mano.
- `className` que cambie la forma de un componente del catálogo.
- Leer la base o el servidor de un módulo desde una pantalla.
- Una lista sin límite.
- Dos filas del menú para el mismo lugar, o dos nombres para una pantalla (EX-22).
- Un PIN, una autorización o una aprobación que la regla de la tienda no
  prendió (EX-27). Lo que la pregunta 6 dice que no es traba sigue igual.

## Antes de darla por terminada

1. Capturas a 375 píxeles en claro y en oscuro, y a 1280 en la web.
2. axe sin faltas de nivel AA.
3. El JavaScript de la pantalla de la oficina, alrededor de 300 KiB (EX-20). En
   Talento, la solicitud dice cuánto pesa la primera bajada y cuánto la pantalla.
4. En la app, la tarea medida en un Android de gama baja y sin red si es la caja.
5. La lista final de `design-taste-frontend`: cómo se ve y cómo se mueve.
6. El subagente `revisor-de-pantallas` la revisa contra 04.
