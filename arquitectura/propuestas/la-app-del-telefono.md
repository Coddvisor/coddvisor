# Propuesta: la app del teléfono, de sus cimientos a la ola 1

Estado: **propuesta para aprobar**. Fecha: 11-dic-2026. No es código,
migración ni contratación. La aprueba un administrador del repositorio. DR,
como administrador, ya aprobó las decisiones 1 y 2 el 11-dic-2026; las demás
siguen abiertas.

Esta página delimita la app del teléfono: qué hace en la ola 1, «Vender sin
complicarse», y qué se construye antes, mientras la ola 0 sigue abierta. Lo
que se construye lo dicen los requerimientos (`../requerimientos/`); esta
página los ordena para la app. Propone cambios a `07-primer-alcance.md` y a
dos LEEME: el de `07` va en la misma solicitud que los planes de los
cimientos, y el de las LEEME, con el código de la app (abajo, «Lo que esta
propuesta no hace»). Cada pieza pasa después por las siete fases
(`../funciones/LEEME.md`).

## Siglas y nombres de esta página

| Sigla o nombre | Qué es |
|---|---|
| RF, RNF | Requerimiento funcional y no funcional, en `../requerimientos/` |
| HAB | Habilitador: lo que otras piezas necesitan antes (`07-primer-alcance.md`) |
| F0 a F6 | Las capas del stack: taller, núcleo, servidor y datos, sincronización, app, web, publicar |
| T2 a T16 | Los temas por investigar de `../research_notes/investigacion-del-stack-indice.md`, sección 8 |
| P5, P6, D4 | Decisiones del stack, en `../consultas/stack.json` |
| EX | Las reglas de experiencia de `../bases/04-experiencia.md` |
| RUC | Registro Único de Contribuyentes |
| PIN | La clave de caja, de números |
| D-U-N-S | El número de empresa que piden las tiendas de aplicaciones |
| `op_id` | El identificador que hace única una operación hecha sin red |
| Sync Stream | Lo que PowerSync baja a cada teléfono, filtrado por negocio |
| Hermes | El motor de JavaScript de la app |
| `allowBuilds` | La lista de `pnpm-workspace.yaml` que dice qué paquete puede correr un programa al instalarse |

## En corto

1. **La app es una sola, para Android 10 o superior y para iPhone**
   (RNF-POR-01). Vive en `aplicaciones/movil`, con Expo 58 y React Native
   0.88.1 (`../consultas/stack.json`). Hoy no existe nada de ella.
2. **En la ola 1 tiene las pantallas del plan del Básico**
   (`../../prototipos/basico/PLAN.md`): diez en su lista, once en la tabla de
   abajo, porque el registro y la guía del RUC comparten la décima. Cumple 66
   requerimientos: 64 piden prueba y 2 constancia. Ninguno la tiene todavía.
3. **Vende sin internet hasta 72 horas** (RNF-DIS-01), y una venta simple toma
   10 segundos y 3 toques (RNF-REN-01). Si imprime algo en la ola 1 está por
   aclarar (choque 14).
4. **La ola 1 empieza cuando cierran la ola 0 y la ola 5, y están hechos sus
   habilitadores.** Los cimientos de la app son habilitadores de la ola 1: se
   hacen antes, con la ola 0 abierta, y no la frenan.
5. **Lo más riesgoso va primero:** la sincronización de punta a punta (T2) y
   que el iPhone venda sin conexión (HAB-02).
6. **Hay catorce choques entre documentos.** Dos frenan los cimientos; los
   demás, las pantallas.

## Tres cosas que se llaman «0»

| Nombre | Qué es | Dónde | Estado |
|---|---|---|---|
| F0 | La capa del taller: herramientas, revisiones y entrega | `../consultas/stack.json` | Su condición de terminado ya se cumple en `.github/workflows/cimientos.yml` |
| Ola 0, «Cimientos» | Lo primero que usa un negocio: entrar, crear su empresa y cargar su catálogo | `../bases/07-primer-alcance.md` | Abierta |
| Fase 0, «a quién le hablamos» | Las 18 entrevistas y los 3 contadores antes de abrir la ola 1 | `fase-0.md` | Decidida en la solicitud #331; las entrevistas no se hicieron |

Los cimientos de la app no son ninguna de las tres. Son las capas F1, F3 y F4
aplicadas a la app: lo mínimo para construir y probar en el teléfono una
pantalla de la ola 1.

## Dónde entran en el orden de las olas

**Se proponen como «Habilitadores de la ola 1», una fila nueva de
`07-primer-alcance.md`.** Se hacen con la ola 0 abierta, no la frenan, y la
ola 1 no se abre sin ellos. No van en la fila «Habilitadores» que ya existe,
porque esa dice que la ola 0 no termina sin ellos, y la ola 0 quedaría
esperando a la app.

- Llevan el código HAB-07, el siguiente al último que existe. HAB-04 no
  aparece en el repositorio y puede estar en el documento privado de
  requerimientos, de donde vienen los códigos HAB. Se anota allí después de
  unir.
- HAB-02, que `07` ponía en «la primera semana» de la ola 1, pasa a ser uno de
  ellos. Es un cambio a `07` y está en «Lo que decide un administrador».
- La regla 2 de `07` se sigue cumpliendo: ninguna pantalla de la ola 1 se
  construye antes de abrirla.
- `../../aplicaciones/LEEME.md` dice que cada aplicación «nace con la primera
  ola que la necesita», y `../../paquetes/LEEME.md`, que cada paquete nace con
  su capa. Las dos frases cambian para decir que también nacen con un
  habilitador.

**La clave de caja (RF-NEG-07) y vincular un aparato (RF-NEG-08) son de la
ola 0.** Valen para toda caja, en el teléfono y en la computadora. Así como
están, la ola 0 no cierra sin una caja donde probarlos, y hoy no hay ninguna.
La regla 3 de `07` no deja sacar nada de una ola que ya empezó. Por eso no se
mueven aquí: se propone que la fundadora decida (abajo, decisión 3).

## Los cimientos de la app

| Pieza | Qué trae | Tema o regla | Espera a |
|---|---|---|---|
| 1. La carpeta de la app | `aplicaciones/movil` con Expo Router; Uniwind llega con el tema (pieza 2). En `turbo.json`, sus tareas `tipos`, `pruebas`, `construir` y `flujos`, que no es `e2e` para que nadie corra un emulador dentro de `pnpm verificar` (plan de «La app arranca», decisiones 6 y 10). Una regla de Biome, con su caso de control: solo `ui-movil`, la app y la parte de la app de `sincronizacion` importan `react-native` o `expo-*`. La regla de dependency-cruiser de las pantallas, extendida a `aplicaciones/movil/`. Una pantalla de prueba | Skill `pantalla` | La decisión de Maestro (choque 13) |
| 2. El tema de la app | El tema de Uniwind en `paquetes/tokens`, salido de los mismos tokens que el de la web, claro de fábrica y oscuro a elección de la persona (EX-18). React Native no tiene `data-tema` ni `data-radio`: los radios van como variables que se cambian con la app abierta. La letra Geist va dentro de la app | T5, EX-17, EX-18 | Nada |
| 3. Los primeros componentes | Primero, sacar de `paquetes/ui-recetas` lo que es solo de la web (`hover:`, `focus-visible:`, `cursor-pointer`, `sr-only`), que hoy está en la receta común; eso toca a Talento. Después, a la vez en `ui-web` y `ui-movil`: el botón, el campo, el Marco con la barra de abajo (EX-26), los cuatro estados de una pantalla (vacía, cargando, con error y sin red) y la tabla (EX-29). La prueba de paridad dice que todo lo de `ui-movil` está en `ui-web`, con la lista de lo que falta | Skill `sistema-de-diseno`; T4, T6, T9 y D4 | 1, 2, T4, T6 y T9 |
| 4. Las pruebas en el teléfono | jest-expo para los componentes y Maestro para los flujos. El informe por ola exige un archivo en `.resultados/` por cada paquete con la tarea `pruebas` o `e2e` (`herramientas/requerimientos.mjs`, líneas 83 a 91), y hoy solo lo dejan Vitest y Playwright. Vienen con esta pieza un reporter para jest-expo y un conversor para Maestro, y `../requerimientos/LEEME.md` los suma a quienes escriben allí | RNF-POR-03 | 1 |
| 5. Los formatos | El formateador del importe vive hoy en `aplicaciones/talento/src/formato.ts`, y una aplicación no importa otra. Pasa a `paquetes/textos`, que lee el formato de cada país como dato. Maestro lo prueba en Android y en iPhone, porque jest-expo corre en Node y no en Hermes: importes de cuatro decimales redondeados desde la mitad, lejos del cero, al mostrarse (-S/ 1.0050 se ve -S/ 1.01), «Hoy» y «Ayer» al cruzar la medianoche de Lima, la raya «—», y Chile como segundo país de prueba, para que nada quede fijo en el Perú | T7, EX-19, `03-nada-fijo-en-el-codigo.md` | 1 y 4 |
| 6. La sincronización en la app | `paquetes/sincronizacion`, con una entrada para la app y otra para la web, el conector que sube lo hecho sin red a la ruta de cada módulo, y la ruta que entrega el token de PowerSync. T2 decide dónde vive el esquema local de cada módulo: un paquete no importa módulos (`.dependency-cruiser.cjs`), y la app no importa la `base/` de un módulo (skill `modulo`) | Skill `sin-conexion` | T2 y HAB-03 |

**Lo que ya se sabe para la pieza 1** (registro de npm, 11-dic-2026):

- Expo 58.1.2 salió el 8-dic y entra con la espera de 7 días el 15-dic.
- jest-expo 58 trae Jest 30, y un paquete suyo corre un programa al
  instalarse: va en `allowBuilds`.
- Expo 58.1 pide React 19.3.0 y el catálogo tiene 19.3.1. El catálogo es uno
  solo, así que se elige una versión.

**Listo cuando** `pnpm verificar` pasa en GitHub, con la opción de Maestro que
se apruebe, y comprueba que:

- Biome rechaza una primitiva de `react-native` fuera de su lugar, con su caso
  de control, y dependency-cruiser revisa la app;
- cada variable del tema de la app existe en claro y en oscuro, y es igual a
  la de la web;
- la paridad entre `ui-movil` y `ui-web` pasa;
- jest-expo y Maestro dejan sus resultados en `.resultados/`;
- un flujo de Maestro en Android ve «S/ 1,234.50», «11/12/2026» y «Hoy» en la
  zona de Lima, con capturas en claro y en oscuro;
- ese mismo flujo pasó una vez en el simulador de iPhone.

### Maestro y la revisión de GitHub

Desde que exista `aplicaciones/movil/`, `herramientas/preparar.mjs` exige
Maestro, que hoy es obligatorio en `herramientas/equipo.json`, también en
GitHub Actions y antes de `pnpm install`. Si no se resuelve en la solicitud
que crea la carpeta, frena todas las solicitudes del repositorio, y toda
persona que trabaje en la web o en Talento tendría que instalarlo.

Ninguna de estas opciones reemplaza la prueba en el aparato de referencia y en
un iPhone de verdad que piden RNF-POR-01 y RNF-REN-01. Eso es la decisión 4.
Lo que dicen sobre tiempos y costos de GitHub se confirma al especificar.

1. *(Recomendada)* **Maestro deja de ser obligatorio, como Playwright, y corre
   en GitHub en un trabajo aparte con un emulador de Android.** El trabajo
   compila la app, corre Maestro y sube sus resultados; la verificación lo
   espera. Corre solo cuando la app cambió, y guarda lo nativo ya compilado.
   El simulador de iPhone corre en GitHub, en macOS, cuando alguien lo pide
   y antes de cerrar cada ola. (Cambio del 22-dic-2026: también en la
   solicitud que cambia la carpeta de la app, sus versiones o la forma de
   correr sus flujos, sin ser obligatoria. Cambio del
   23-dic-2026: corre en una Mac del equipo y, en GitHub, únicamente con su
   botón. Lo dice la decisión 8 de `../funciones/2026-12-11-la-app-arranca/`.)
   - Gana: el informe por ola ve los flujos de la app sin que nadie se
     acuerde de correrlos.
   - Paga: una solicitud que cambia la app espera más. `cimientos.yml` hoy
     corta a los 15 minutos, y este trabajo necesita su propio límite, de
     unos 40.
   - Se rompe si el emulador falla seguido sin que cambie el código. Entonces
     se reintenta una vez y, si sigue, se pasa a la opción 2 mientras se
     arregla.
2. **Maestro solo en la computadora, y GitHub no lo corre.**
   - Gana: las solicitudes no esperan.
   - Paga: el informe espera un archivo de `e2e` de cada paquete que tenga esa
     tarea. Habría que cambiar esa regla, y RNF-POR-03 dependería de que
     alguien corra los flujos.
   - Se rompe si alguien une un cambio de la app sin correrlos.
3. **Un servicio de Maestro en la nube.**
   - Gana: corre en aparatos de verdad, también iPhone.
   - Paga: es una contratación, y la decide un administrador.
   - Se rompe si el servicio cambia de precio o se cae el día de cerrar una
     ola.

## Las pruebas de riesgo

Van en `bench/`, fuera del sistema, salvo HAB-03, que es código del núcleo y
pasa por las siete fases.

| Prueba | Qué responde | Espera a | Qué decide |
|---|---|---|---|
| T2: la sincronización | PowerSync de punta a punta: el servicio con PostgreSQL 17, el token de Better Auth y un Sync Stream por negocio, en el que el negocio A no ve al B. Mide qué ventana de ventas baja al teléfono, porque RF-VEN-12 habla de 50 mil ventas. Revisa el acuerdo de protección de datos de PowerSync (P6) y, si corre propio, dónde, porque el servidor corre en Supabase | Nada | La forma de `paquetes/sincronizacion` (pieza 6) y P6 |
| HAB-02: el iPhone sin red | En un iPhone y en el aparato de referencia, la app sin red hace las 40 ventas de 3 horas de RF-VEN-09 y las 300 de 72 horas de RNF-DIS-01. El sistema la cierra a la fuerza en medio de una venta. Se apaga y se prende. Un interruptor de RF-REG-02 cambia sin red. Al volver la red, con el token vencido, todo sube una sola vez | T2 y los aparatos (decisión 4) | Si el iPhone vende sin conexión en la ola 1 |
| HAB-03: lo que sube sin red | Su forma y su versión en el núcleo, su `op_id`, la versión de la configuración con que se hizo, y las reglas para aceptarlo, marcarlo para revisión o rechazarlo. Una caja es de una sola sede | T2 | Lo que sube cada pantalla |
| T10: buscar rápido | Una prenda entre 5,000 variantes en menos de 100 ms, sin internet (RF-CAT-04, RNF-REN-02) | Los aparatos | Cómo busca la pantalla Vender |
| T6: la tabla | La tabla de EX-29 en un Android de gama baja: React Native Reusables no la trae | Los aparatos | La tabla de `ui-movil` (pieza 3) |
| T4: los formularios | **Hecha el 23-dic-2026: React Hook Form,** con un componente por tipo de campo (`../../bench/resultados/formularios.md`) | Nada | El campo de `ui-movil` y `ui-web` (pieza 3) |
| T9: Storybook | **Hecha el 23-dic-2026: entra.** Storybook con React Native Web y Uniwind (`../../bench/resultados/catalogo-movil.md`) | Nada | Si el catálogo visual de la app entra con el primer componente (D4) |
| El aparato desconectado | Que un aparato desconectado (RF-NEG-08) borre lo que bajó, y cómo se protege el SQLite del teléfono, que guarda deudas y datos de personas (RNF-PRI-01, RNF-PRI-05) | T2 | Lo que hace la app al desconectarla |

Para instalar una prueba propia en un iPhone hace falta una Mac con Xcode o la
cuenta de Apple (decisión 5).

## La ola 1 en la app, pantalla por pantalla

Cada pantalla, con los requerimientos que cumple. La columna «Sin internet»
dice solo lo que dicen los requerimientos. Donde dice «No lo dice», falta
escribirlo (choque 8).

| Pantalla | Requerimientos | Sin internet | Cambia con lo encendido |
|---|---|---|---|
| Registro, con sus cuatro preguntas | RF-REG-02 (también en Ajustes) | No lo dice | Las cuatro preguntas encienden la caja, el stock, el costo y la talla y el color |
| Inicio: el de la dueña y el de quien vende | RF-CAJ-06, RF-VEN-11, RF-TRI-05, RF-TRI-07, RF-REP-05, RF-CAT-11 | No lo dice | Lo que se acaba, solo con el stock |
| Vender | RF-VEN-01, RF-VEN-02, RF-VEN-03, RF-VEN-04, RF-VEN-05, RF-VEN-06, RF-VEN-09, RF-CAT-04, RF-CAT-10, RF-TRI-03, RF-TRI-04, RF-REP-01, RF-NEG-09 | Sí (RF-VEN-09) | Pide abrir la caja solo si está encendida. Avisa si no hay stock. Congela el costo si lo lleva. Elige talla y color si están encendidos. El número de talonario viene apagado (RF-TRI-04) |
| Ventas | RF-VEN-08, RF-VEN-10, RF-VEN-12, RF-REV-01, RF-REV-02, RF-REV-03, RF-REV-04, RF-REV-05 | El historial, sí: lo que no subió sale marcado (RF-VEN-12). Anular, devolver y cambiar piden conexión (RF-VEN-10). Corregir un cobro: no lo dice | Nada |
| Le deben | RF-VEN-07, RF-DAT-01, RNF-PRI-05 | No lo dice | Nada |
| Gastos y compras | RF-CAJ-08, RF-CAJ-09, RF-CAJ-10 | El gasto, sí (RF-CAJ-08). La compra, sí, si no controla stock (RF-CAJ-10). Con stock, ingresar mercadería pide conexión (RF-VEN-10) | Con la caja abierta, lo pagado en efectivo sale de la caja (RF-CAJ-03) |
| Productos | RF-CAT-01, RF-CAT-07, RF-CAT-08, RF-CAT-09 | Buscar, sí (RF-CAT-04). Ingresar mercadería y ajustar stock piden conexión (RF-VEN-10). Crear un producto: no lo dice | El costo, el stock y la talla y el color, cada uno solo si está encendido |
| Reportes: El día, El mes, Lo más vendido y Lo comprado | RF-REP-02, RF-REP-04, RF-REP-06, RF-REP-07, RF-REP-08, RF-REP-09 | Cuánta plata le quedó, sí, con lo que tiene el aparato (RF-REP-07). Lo demás: no lo dice | La ganancia del día y la del mes, solo con el costo |
| Caja | RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RF-CAJ-05, RF-CAJ-07 | Cerrar, sí (RNF-DIS-01). Abrir: no lo dice | Toda la pantalla: sin la caja encendida no sale en el menú |
| Ajustes | RF-REG-01, RF-REG-02, RF-CAJ-01 | No lo dice | Muestra solo las reglas de lo encendido |
| Guía del RUC | RF-TRI-08 | No lo dice | Nada |

**Los que no son de una pantalla** cruzan todas: exportar todo (RF-REP-03),
entregar los datos a la tienda que se va (RF-DAT-03), el negocio con RUC en
otro régimen (RF-TRI-06), RNF-DIS-01, RNF-DIS-02, RNF-INT-01, RNF-INT-04,
RNF-POR-01, RNF-POR-02, RNF-POR-03, RNF-REN-01, RNF-REN-02, RNF-PRI-04 y
RNF-USA-02. Los dos últimos se cumplen con constancia, no con prueba.

**La referencia de diseño** es la maqueta general, `../../prototipos/erp/`, como
dice el punto 14 del plan del Básico. Su vista «Celular» es la app
(`../../prototipos/erp/LEEME.md`), pero se toma sin lo que el punto 14 deja
fuera: las tarjetas que reemplazan la tabla en el celular (`.lista-cel`) y
las columnas que se esconden (`.col-ancha`), por EX-29.

## Lo que la app espera de otras piezas

| De dónde | Qué | Cómo está hoy |
|---|---|---|
| La ola 0 | Entrar (RF-NEG-01 y 02), el negocio con su sede y su caja (RF-NEG-03), los roles (RF-NEG-05), los medios y las reglas como datos (RF-CAJ-01, RF-REG-01), el catálogo con ejes y el stock (RF-CAT-01, RF-CAT-07) y el asiento (RF-CON-01) | Los roles tienen prueba. Entrar con Google y el negocio están construidos, sin una prueba que nombre su código, y el negocio todavía nace sin caja. Lo demás no empezó |
| La configuración | Lo encendido, las reglas y los derechos del plan, con su versión: la piden el menú por rol y plan (EX-22) y HAB-03 | El módulo `configuracion` no existe todavía en el monorepo (`../modulos/identidad.md`) |
| Los dueños de los datos | Cada módulo con su página en `../modulos/`: la caja es de `tesoreria` (`05-modulos.md`). Los gastos, la meta del mes, los reportes y los aparatos no tienen dueño escrito. En el teléfono todo vive en un solo SQLite, e Inicio y Reportes leen de varios módulos: falta escribir qué regla lo cuida allí | Solo existen `identidad.md` y `empleo.md` |
| `paquetes/paises/pe` y `nucleo.parametro_legal` | Los medios de fábrica (RF-CAJ-01), las categorías de gasto (RF-CAJ-08), el día en que empieza la semana (RF-REP-04), la guía del RUC (RF-TRI-08), y los topes y cuotas del Nuevo RUS con su fecha (RF-TRI-07) | La tabla de parámetros existe; los datos de la ola 1, no |
| `paquetes/nucleo` | Multiplicar por una cantidad, aplicar una tasa y repartir a cuatro decimales. Lo piden el descuento (RF-VEN-03) y el costo de un lote (RF-CAT-09) | Pendiente, según su `LEEME.md` |
| `paquetes/textos` | El catálogo de textos de la app, con su propio espacio | Solo tiene los de identidad y Talento. La prueba de sus reglas solo reconoce esos dos espacios, y `textos.ts` junta todos los catálogos: la app cargaría también el de Talento |
| `aplicaciones/servidor` | Las rutas que reciben lo que sube el teléfono, de cada módulo, y la del token de PowerSync | No existen |
| El informe por ola | Que un requerimiento de la ola 1 cuente solo con su prueba en la web y en la app, como piden RNF-POR-03 y la prueba de salida de la ola 1 | Hoy basta una prueba con su código (`../requerimientos/LEEME.md`) |
| La web de la caja | La misma lista de casos, porque la web y la app salen juntas | No existe |

## El orden

1. **Esta página aprobada.** Las decisiones 1 y 2 ya lo están, y la 2
   resolvió el choque 13. La decisión 4 y el choque 12 solo frenan HAB-02, T6
   y T10. La decisión 3 frena el paso 6. Los demás choques, antes del paso 7.
2. **`/especificar` los cimientos de la app.** Sus fases 2 a 5 van en una sola
   solicitud, y esa solicitud trae el cambio a `07`, como pide
   `06-antes-de-unir.md` («Cuándo se cambia una regla»). Las dos LEEME están
   dentro de `aplicaciones/` y `paquetes/`, y el candado las trata como
   código: van con el código de la app. Las especificaciones de «El tema y los
   componentes» y de «La sincronización» van adelantadas en la misma
   solicitud, para que `07` las pueda enlazar; sus planes y sus tareas irán en
   su propia solicitud.
3. **Las pruebas de riesgo:** T2 primero (T4 y T9 ya están hechas); HAB-02,
   T10 y T6 cuando estén T2 y los aparatos.
4. **HAB-03**, la forma de lo que sube sin red.
5. **La sincronización en la app** (pieza 6).
6. **La clave de caja y vincular un aparato**, en la ola que diga la
   decisión 3.
7. **Al abrir la ola 1, las pantallas**, en el orden de `07` con el choque 1
   resuelto: primero vender sin conexión; después el recorrido sin caja
   (armar una venta, cobrar y ver el día) y el recorrido con caja (abrirla,
   vender, cobrar y cerrarla).

**Las skills que pide**, además de las siete fases: `pantalla`,
`sistema-de-diseno`, `design-taste-frontend`, `sin-conexion`, `modulo`,
`base-de-datos`, `ruta-de-api`, `dinero-y-leyes` (RF-TRI-07, el reparto del
descuento), `personalizacion` (RF-REG-01 y 02) y `textos`. Y el subagente
`arquitecto`, porque la pieza 6 toca varios módulos.

## Los choques

Cada uno con lo que se recomienda. Ninguno se resuelve en esta página. Cada
uno va en su propia solicitud, salvo el 10 y el 13, que resuelve la solicitud
de los planes de los cimientos.

| # | Qué choca | Dónde | Se recomienda |
|---|---|---|---|
| 1 | El primer recorrido abre la caja con la caja apagada | `07-primer-alcance.md`, «Lo más riesgoso de la ola 1 va primero», frente a RF-CAJ-07 | Escribir el primer recorrido sin caja: armar una venta, cobrar y ver el día |
| 2 | «Caja» quiere decir dos cosas: el lugar al que se ata un aparato, y llevar turnos con su fondo | RF-NEG-03 y RF-NEG-08, frente a RF-CAJ-07 | Dos nombres en el glosario: el punto de venta, que existe siempre y es de una sola sede (HAB-03), y llevar la caja, que son los turnos |
| 3 | No está escrito cómo entra a vender el celular de una ayudante | RF-NEG-09, frente a RF-NEG-05 y RF-NEG-08: el vendedor no vincula aparatos | La dueña vincula el celular de su ayudante desde el suyo, con un código. Escribir el caso |
| 4 | El PIN: 3 intentos y un minuto de espera, o 5 intentos y bloqueo, con 6 dígitos | RF-NEG-07, frente a `identidad-y-membresia.md` | Manda el requerimiento. Anotar en la propuesta que ese punto quedó reemplazado |
| 5 | No está escrito cómo cambian de persona dos que comparten un celular con el PIN apagado | RF-NEG-07 y `prototipos/basico/PLAN.md` | Tocar su nombre, como dice RF-NEG-07 de fábrica, también en el teléfono. Escribir el caso |
| 6 | Escanear con la cámara no tiene ola clara | RNF-POR-02 la nombra; RF-CAT-04 habla de lector USB; la ola 3 trae «cámara y etiquetas» | Dejarla para la ola 3 y que RNF-POR-02 lo diga. En la ola 1, el código de barras es opcional |
| 7 | No se sabe si corregir un cobro pide conexión | RF-REV-05, que no está en la lista de RF-VEN-10 | Que pida conexión, como los demás reversos de la ola 1 |
| 8 | No está escrito qué funciona sin red en el Registro, Inicio, Le deben, crear un producto, Reportes, abrir la caja, Ajustes y la Guía del RUC | Los requerimientos de cada pantalla | Una línea por pantalla en el requerimiento que le toca |
| 9 | Nombres que quedaron de antes: «la pantalla de la caja abierta» y «El inicio de la caja» | RF-REP-04 y RF-CAJ-06 | «El inicio de quien vende», que existe con caja y sin ella |
| 10 | HAB-02 no estaba definido, y HAB-04 no aparece en ninguna parte | `07-primer-alcance.md` | Resuelto en esta solicitud: HAB-02 queda escrito en la fila «Habilitadores de la ola 1», y los cimientos usan HAB-07. Falta anotar en el documento privado qué es HAB-04 |
| 11 | Las entrevistas antes de abrir la ola 1 se decidieron, pero la condición salió de `07` | La cuarta decisión de `fase-0.md`, frente a `07` desde el commit `b8da053` | Que la fundadora confirme si vuelve a `07` |
| 12 | El aparato de referencia sigue propuesto, y no es el mismo en dos lugares | RNF-POR-01 dice Galaxy A16; EX-20 dice A16 o A07 | Aprobar uno. Comprarlo lo decide un administrador |
| 13 | Maestro frena `pnpm install` en GitHub en cuanto exista la carpeta de la app | `herramientas/equipo.json` y `preparar.mjs` | Resuelto con la decisión 2: Maestro deja de ser obligatorio y corre en GitHub con un emulador de Android (plan de «La app arranca», decisiones 7 y 9) |
| 14 | No está claro si la app imprime en la ola 1 | RNF-POR-02 nombra la tiquetera Bluetooth; `07` dice «en iPhone sin imprimir»; RF-TRI-03 prohíbe entregar algo sin RUC, y el Nuevo RUS usa su talonario de papel (RF-TRI-04) | Que en la ola 1 no se imprima en ningún aparato, y que la tiquetera y T3 lleguen con la ola 2 |

## Lo que decide un administrador

1. **Aprobar los cimientos como «Habilitadores de la ola 1»** y adelantar
   HAB-02. Cambia `07`. **Aprobada por DR, como administrador del
   repositorio, el 11-dic-2026**, al aclarar las tres especificaciones de los
   cimientos (`../funciones/2026-12-11-*`).
2. **Cómo corre Maestro en GitHub.** **Aprobada por DR el 11-dic-2026**, al
   aclarar «La app arranca»: la opción 1.
3. **Dónde quedan la clave de caja y vincular un aparato.** Hoy son de la
   ola 0, y la ola 0 no cierra sin una caja donde probarlos. Sacarlos de una
   ola que ya empezó pide cambiar la regla 3 de `07`, que decide la fundadora,
   y recalcula la estimación de las dos olas (`../requerimientos/LEEME.md`).
   Se recomienda pasarlos a la ola 1, junto con la venta que los usa: tienen
   sentido con una caja, y la prueba de salida de la ola 0 no usa ninguna.
4. **El aparato de referencia y un iPhone de prueba.** Son compras, y frenan
   HAB-02, T6 y T10.
5. **Las cuentas de las tiendas.** P5 ya está tomada: el D-U-N-S se pide el
   día en que salga el RUC de la empresa, y si se atrasa, la tanda A empieza
   con Android, instalando la app directo, y con la caja de la computadora.
   Falta confirmar que se pidió.
6. **Cada uno de los catorce choques**, en su propia solicitud.

## Lo que esta propuesta no hace

- **No cambia requerimientos ni olas.** El cambio a `07` va en la misma
  solicitud que los planes de los cimientos, que es la que trae la mejora.
  Las dos LEEME van con el código de la app, porque el candado las trata como
  código. Los choques, cada uno en su propia solicitud.
- **No abre ninguna función ni escribe código:** `aplicaciones/movil` espera a
  su plan, unido a `main`.
- **No delimita la caja en la computadora** (T16). Sale junto con la app
  (RNF-POR-03), la construye su propia gente (`07`, «La caja, igual en la web
  y en la app») y necesita su propia página.
- **No instala herramientas, ni contrata ni compra nada.**

## De dónde sale

- `../bases/07-primer-alcance.md`: las olas, los habilitadores, las reglas
  del orden y la caja en la web y en la app.
- `../requerimientos/`: los 66 requerimientos de la ola 1 y los de la ola 0
  que usa la app. `pnpm verificar` lo confirma: «0 de 64 con prueba y 0 de 2
  con constancia».
- `../../prototipos/basico/PLAN.md` y `../../prototipos/erp/LEEME.md`: las
  pantallas y la referencia de diseño.
- `../consultas/stack.json` y `../research_notes/investigacion-del-stack-indice.md`:
  el stack de la app, P5, P6, D4 y los temas T2 a T16.
- `herramientas/`, `turbo.json`, `biome.json`, `.dependency-cruiser.cjs` y
  `.github/workflows/cimientos.yml`: lo que pide el taller.
- Las skills `pantalla`, `sin-conexion`, `sistema-de-diseno` y `modulo`, en
  `../../.claude/skills/`.
- `fase-0.md` e `identidad-y-membresia.md`, en esta carpeta.
