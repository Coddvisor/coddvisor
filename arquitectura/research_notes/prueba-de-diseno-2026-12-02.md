# Prueba de diseño a ciegas: tres skills de terceros contra el estilo actual

2-dic-2026. Pedido del fundador, textual: «Las skills: frontend-design
design-taste-frontend refactoring-ui No deberían descartarse tan rapido [...]
tal vez esa estetica que me gusta mas que la que tenemos actualmente. Probemos
con eso antes de simplemente descartarlas». Y después: «SI eso que se hará solo
es de prueba y para medir las capacidades de las skills, hagamoslo entonces
solo para elegir si se quedan y luego empezamos con el desarrollo. Recuerda que
es un sistema web una app movil».

**Estado:** la prueba está armada y medida. **Falta lo principal: que el
fundador ordene las versiones en `bench/diseno/comparar.html`.** Esta nota no
dice qué paleta o letra eligió cada versión, para no arruinar la comparación a
ciegas. Eso está en el `notas.md` de cada versión.

## Siglas

- **WCAG 2.2 AA:** Pautas de Accesibilidad para el Contenido Web, versión 2.2,
  nivel AA. Pide, entre otras cosas, contraste de 4.5 a 1 en el texto normal.
- **axe-core:** la librería que revisa esas pautas en una página abierta.
- **KiB:** kibibyte, 1,024 bytes.
- **P0, P1, P2:** la gravedad de un hallazgo en la auditoría de
  `refactoring-ui`. P0 afecta el uso; P1, la coherencia; P2, el acabado.

## 1. Cómo se hizo

| Parte | Qué |
|---|---|
| Encargo | `bench/diseno/encargo.md`: cuatro pantallas, las reglas de cómo habla y cómo se usa Coddvisor, y reglas técnicas. No dice nada de colores ni de letras |
| Datos | `bench/diseno/datos.json`: una bodega ficticia, productos sin marca, importes y fechas con el formato del Perú |
| Pantallas | Caja del teléfono (375 px), cobrar sin internet (375 px), inicio de la web como lista de tareas (1280 px) y lista de ventas (1280 px) |
| Versiones | Cuatro subagentes en paralelo, uno por guía, con el mismo encargo. Cada uno se revisó con capturas |
| Comparación | `bench/diseno/comparar.html`, que arma `bench/diseno/armar-comparacion.mjs`. Letras sorteadas en el navegador, marco gris para no favorecer ninguna paleta, modo claro u oscuro forzado igual en las cuatro, y los comentarios del código quitados para que no delaten la guía |
| Medición | `bench/diseno/medir.mjs`, con Playwright 1.65.2 y axe-core 4.14.1 (versión fija en `bench/package.json`). Resultado en `bench/diseno/resultados/medicion.json` |

**Las guías, en versión fija:**

| Versión | Guía | Commit | Cómo se usó |
|---|---|---|---|
| Control | `marca/` y `arquitectura/bases/04-experiencia.md` | la rama | Tal cual |
| `frontend-design` | anthropics/skills, licencia Apache-2.0 | `6e83444f` | Su único archivo, `SKILL.md`, entero |
| `design-taste-frontend` | Leonxlnx/taste-skill 2.5.1, licencia MIT | `952435f6` | `SKILL.md`, `references/` y `library/`. **Sin sus scripts** |
| `refactoring-ui` | edisonmbli/refactoring-ui-skill, licencia MIT | `6a699669` | Todo, y dos de sus tres scripts: `generate_palette.py` y `check_contrast.py` |

Las copias de las skills quedaron fuera del repositorio, en el scratchpad de la
sesión. No se instaló ninguna.

**Las tres en libertad, el control con la marca.** Las tres skills eligieron
paleta y letras sin atarse a `marca/colores.css`, porque la pregunta era si su
estética gusta más que la actual. Si una gana, falta una segunda ronda con los
colores de la marca (sección 4).

## 2. Lo medido

Chromium 153 sin ventana, CPU frenada 4 veces y red de 1.6 Mbps con 150 ms de
ida y vuelta, mediana de 3. Nivel: **medido**.

| Versión | Contraste bajo | Tocables chicos | Otros avisos de axe | Acción principal (px) | Peso por pantalla | Letras listas |
|---|---|---|---|---|---|---|
| Control | 0 | 0 | 6 | 56, 56, 64, 48 | 50 a 88 KiB | 0.92 a 0.98 s |
| `frontend-design` | 0 | 14 | 0 | 56, 56, 56, 48 | 69 a 98 KiB | 1.04 a 1.06 s |
| `design-taste-frontend` | 0 | 14 | 1 | 56, 56, 88, **44** | 71 a 110 KiB | 1.04 a 1.05 s |
| `refactoring-ui` | 0 | 1 | 0 | 56, 56, 64, 48 | 43 a 68 KiB | 0.87 a 0.88 s |

Cómo leerla:

- **Las cuatro pasan el contraste AA** en las cuatro pantallas. El primer
  pintado es igual en todas (unos 0.5 s): no hay diferencia de velocidad que
  importe.
- **Los «tocables chicos» se cuentan con una vara más estricta que WCAG:**
  menos de 44 px en el teléfono o de 24 px en la web. Los 13 o 12 de la lista
  de ventas de `frontend-design` y `design-taste-frontend` son los números de
  comprobante como enlaces de 18 px dentro de la tabla. WCAG los acepta por el
  espacio que tienen alrededor; un dedo en una tableta, no tanto.
- **`design-taste-frontend` dejó «Nueva venta» en 44 px**, y el encargo pedía
  48. Su informe no lo dijo.
- **Los avisos de axe del control** son de nombres accesibles que no repiten el
  texto visible (5 botones de producto en la caja) y una lista sin sus hijos
  esperados en ventas. Se arreglan sin tocar el diseño.
- **El peso lo deciden las letras.** De Google Fonts bajan entre 21 y 57 KiB
  por pantalla. `refactoring-ui` usó una sola familia en dos pesos y es la más
  liviana.

## 3. Lo que se vio de cada skill como herramienta

Esto no habla del gusto: dice cómo trabaja cada skill. Nivel: **leído** en las
skills; lo que dice cada subagente de sí mismo, **sin confirmar**.

- **`frontend-design`.** Una sola página de reglas, sin scripts ni ganchos.
  Obliga a planear en dos pasadas y a corregir lo genérico antes de construir.
  El subagente anotó siete cambios con su porqué. Va a buscar una identidad
  nueva para cada encargo: sirve para explorar, y choca con «Coddvisor se ve
  como Coddvisor» si se la deja suelta en el sistema.
- **`design-taste-frontend`.** Está hecha para sitios de empresa, no para
  pantallas de una app. Lo que la distingue son sus scripts: reparten paleta,
  composición y «momentos», y un gancho al cerrar corre una revisión de hasta
  10 minutos. Esos scripts pesan más de 1 MB y uno baja fotos de internet, así
  que en la prueba se usó solo su capa de reglas. Es la versión que compitió
  más en desventaja. De sus nueve reglas de la casa, varias no aplican a una
  app: el héroe, una sección por pantalla, los momentos, las fotos y los
  íconos de otras marcas. Donde sí encaja es en el sitio público de Coddvisor.
- **`refactoring-ui`.** Se declara una capa de restricciones y diagnóstico, no
  un generador de estética, y dice que un sistema de diseño que ya existe
  siempre gana. Generó la paleta con su script, comprobó el contraste de cada
  pareja con otro, y dejó el brief de restricciones al inicio de cada archivo.
  Su auditoría propia halló 3 P0 y 5 P1 en sus pantallas, y los corrigió. Esa
  auditoría sirve sobre cualquier diseño, gane quien gane.
- **El control.** Reutilizó las medidas de `sistema/diseno/medidas.css` y la
  marca tal cual. Por los colores de la marca, el fundador puede reconocerlo:
  **la prueba es ciega de verdad solo entre las tres skills.**

## 4. Qué decide el fundador

1. **Ordenar las cuatro versiones** en `bench/diseno/comparar.html`. Se abre en
   el navegador desde el repositorio. El botón «Copiar resultado» deja el orden
   y las notas listos para pegar.
2. **Con el resultado:**
   - **Si gana el control:** las tres skills no se traen para dar estética.
     Queda abierto si `refactoring-ui` entra solo como auditoría (su flujo D),
     traducida y conservando su nombre en inglés.
   - **Si gana una skill:** se hace una segunda ronda con la misma skill y los
     colores de `marca/colores.css`. Así se sabe si lo que gustó fue la skill o
     su paleta. Si gustó la paleta, el cambio es de marca y lo decide el
     fundador aparte; no lo decide una skill.

El catálogo (`arquitectura/consultas/catalogo-skills.json`) las marca **«En
prueba»** hasta esa decisión.

## 5. Lo que falló o queda débil

- **Una sola muestra por skill.** Otra corrida de la misma skill daría otro
  diseño. La prueba dice cómo empuja cada skill, no cuál es su mejor resultado
  posible.
- **Las letras vienen de internet.** Su tiempo varía con la red de la
  computadora que mide.
- **Los subagentes compartieron el scratchpad.** Uno reescribió el script de
  capturas de otro. Solo afectó capturas de revisión, no las pantallas
  entregadas: cada versión quedó en su propia carpeta y ninguna tocó nada fuera
  de ella (revisado con `git status`).
- **El panel de la app no abre `comparar.html` como archivo** (571 KiB). En la
  sesión se vio con el servidor del bench en 127.0.0.1.

## 6. Fuentes

- `SKILL.md` de cada skill, en los commits de la sección 1, leídos enteros. De
  taste-skill también se leyó la lista de sus 1,572 archivos; de
  refactoring-ui, sus 28 archivos y los `import` de sus dos scripts.
- `bench/diseno/variantes/*/notas.md`: lo que anotó cada versión.
- `bench/diseno/resultados/medicion.json`: las mediciones.
