# La web arranca

Autor: FA
Fecha: 2026-12-20

Las tareas de `plan.md`, en tres solicitudes y en este orden: S0 (los
documentos), S1 (la base, la puerta, la ruta y los componentes) y S2 (la web).
Cada tarea empieza por su prueba, que falla antes del código. Las filas del
plan van entre paréntesis.

Lo que esperan de otros planes, dicho en cada tarea:

- Las tareas de la base y de los contratos (T5 a T20) y T25 a T28 no esperan a nadie.
- Las de la ruta (T21 a T23) esperan a que las pruebas del servidor del sistema corran
  sobre la base del ERP: es el primer commit de la T9 de «Abrir y cerrar la caja»
  (`../2026-12-12-abrir-y-cerrar-la-caja/tareas.md`). Quien llegue primero lo hace.
- Las de los componentes (T29 a T37) esperan a T16, T18, T20 y T21 de «El
  tema y los primeros componentes de la app».
- Las de la web (T38 a T56) esperan a T22, T23, T24 o T27 de «Entrar con
  Google», según cada una.
- Las que prueban el cambio de régimen (T24 y T55) esperan a T4 de «Dar acceso
  por invitación» y al paso 12 de `../../propuestas/bases-por-producto.md`, que crea
  las tablas de la situación tributaria también en la base del ERP.

Las migraciones van en `paquetes/base/migraciones-gestion/`, la base del ERP, y toda
prueba de la base usa `baseMigrada("gestion")`. El plan lo dice en «En qué base vive».
(Cambio del 22-dic-2026.)

Ninguna tarea siembra una fila real del menú: `inicio`, `ajustes` y
`gastos_y_compras` llegan con su pantalla, en la solicitud de cada una.

## S0, los documentos (fila 1)

- [x] T1 `arquitectura/modulos/configuracion.md` describe el catálogo `fila_del_menu` (clase, columnas, versión por fecha, un `codigo` no se renombra nunca) y la función `filas_del_menu`; `identidad.md` describe la puerta `menu_de_la_persona` y la ruta `GET /api/menu`. Cumple: RNF-CFG-01, EX-22.
  Hecho cuando: `pnpm verificar:documentos` pasa con las dos páginas y sus enlaces. (hecha por FA, 2026-12-22)
- [x] T2 En `05-modulos.md`, la línea de las filas de fábrica: una migración puede sembrar las filas que su módulo trae a un catálogo de `configuracion` o de `identidad`, sin clave foránea ni función, y el código en marcha no escribe en tablas ajenas. En `02-base-de-datos.md`, BD-05 aclara que una lectura para esconder una pantalla puede usar `identidad.tiene_permiso` y que quien decide sigue siendo `exigir_permiso`. Cumple: RNF-CFG-01.
  Hecho cuando: `pnpm verificar:documentos` pasa y la constitución no contradice las dos líneas. (hecha por FA, 2026-12-22)
- [x] T3 En `04-experiencia.md`, EX-26 dice que con la cuenta en la barra una pantalla sin fila marca la cuenta, y sin cuenta marca «Más»; su párrafo «cm» y `prototipos/erp/pruebas/cm/` se ponen al día, o dejan escrito que el ERP conserva «Más» porque su barra no tiene cuenta. Necesita: T2. Cumple: EX-26.
  Hecho cuando: las pruebas de `prototipos/erp/` pasan con el cambio. (hecha por FA, 2026-12-22)
- [x] T4 La maqueta `prototipos/basico/` usa el corte de 45 rem del contenedor, la cuenta como último lugar de la barra y «Más» solo con más de cuatro filas. Necesita: T3. Cumple: EX-26, RNF-POR-02.
  Hecho cuando: las pruebas de `prototipos/basico/` pasan, con una nueva que cuenta los lugares de la barra con cuatro y con cinco filas. (hecha por FA, 2026-12-22)

## S1, la base y la puerta (filas 2 a 5)

- [ ] T5 Prueba primero: la tabla `configuracion.fila_del_menu` es de clase `catalogo`, sin `tenant_id`, con `preparar_tabla` aplicado, un comentario en cada columna, registrada en la base del ERP y ausente en la pública. Después, la tabla se suma como del ERP a `DESTINOS` de `paquetes/base/destinos.ts` y a la regla 6 de BD-15. La migración nueva va en `migraciones-gestion/`, posterior a la última de esa base en `main`, con las columnas de «Datos», la clave `(codigo, vigente_desde)` y la clave foránea a `configuracion.modulo`. Cumple: RNF-CFG-01, RF-REG-03.
  Hecho cuando: la prueba «RNF-CFG-01: la fila del menú es un catálogo sin negocio» pasa en la base de pruebas del ERP, y `herramientas/destinos-en-02.test.ts` pasa con la tabla nueva.
- [ ] T6 Los `check` de la tabla: la forma de `codigo` y de `icono_codigo`, `orden` mayor que cero, y la función inmutable de `configuracion` que exige en `permisos` la forma `modulo.concepto`, sin nulos ni repetidos. `permisos` no tiene valor por omisión. Esa función, y las de T9 y T12, se suman a `FUNCIONES` de `destinos.ts` y a la regla 6 de BD-15 como del ERP, cada una en su tarea. Necesita: T5. Cumple: RNF-CFG-01.
  Hecho cuando: la prueba «RNF-CFG-01: un permiso mal formado, nulo o repetido, y una fila sin permisos escritos, no entran» pasa.
- [ ] T7 La tabla solo se anexa: `nucleo.prohibir_borrado` y el disparador `inmutable` (`nucleo.rechazar_cambio_en_libro()`). Necesita: T5. Cumple: RNF-CFG-01.
  Hecho cuando: la prueba «RNF-CFG-01: un update de codigo, permisos o modulo_codigo falla, y agregar otra fila con más vigente_desde funciona» pasa.
- [ ] T8 Prueba de texto: la migración de esta función no inserta ninguna fila en `configuracion.fila_del_menu`. Necesita: T5. Cumple: RNF-CFG-01.
  Hecho cuando: la prueba «RNF-CFG-01: la migración del menú no siembra filas» pasa, y falla con un `insert` de control.
- [ ] T9 `configuracion.filas_del_menu(p_pantallas text[])`, sin `security definer`, con `search_path = pg_catalog, pg_temp`: sin negocio abierto lanza CV090 antes de consultar; lista nula o vacía, cero filas. Necesita: T5. Cumple: RF-NEG-05, RNF-POR-03.
  Hecho cuando: las pruebas «RF-NEG-05: sin negocio abierto, CV090» y «RNF-POR-03: lista nula o vacía, cero filas» pasan.
- [ ] T10 `filas_del_menu` toma por `codigo` la última fila vigente y después descarta las inactivas, solo de la lista pedida, ordenadas. Necesita: T9. Cumple: RNF-CFG-01, RNF-POR-03.
  Hecho cuando: las pruebas «RNF-CFG-01: dos filas del mismo código, rige la última; una inactiva la quita» y «RNF-POR-03: otra lista de pantallas devuelve otras filas» pasan.
- [ ] T11 `filas_del_menu` deja solo las filas sin módulo o con su módulo encendido para el negocio (`configuracion.modulos_del_negocio()`). Necesita: T10. Cumple: RF-REG-03.
  Hecho cuando: las pruebas «RF-REG-03: con tesorería apagada su fila no sale y la sin módulo sí; al encenderla vuelve igual», «un módulo que el plan nunca trajo no sale» y «sumar un módulo al plan no cambia el negocio de antes» pasan.
- [ ] T12 `identidad.menu_de_la_persona(p_pantallas text[])`: sin membresía vigente lanza CV090 (como `mis_permisos`), llama a `filas_del_menu` y deja las filas sin permisos o con alguno que la persona tiene (`tiene_permiso(p, null)`), ordenadas por `es_del_pie`, `orden`, `codigo`. Necesita: T11. Cumple: RF-NEG-05, RF-PLA-01.
  Hecho cuando: las pruebas «RF-NEG-05: sin negocio, con solo la persona abierta o con la membresía suspendida, las dos funciones fallan con CV090 y no devuelven filas» y «alguno de: la fila con dos permisos sale con cualquiera» pasan.
- [ ] T13 El error nuevo de `menu_de_la_persona` para más de 100 pantallas o un código mal formado, con el siguiente `CV` libre buscado al escribirlo. Necesita: T12. Cumple: RNF-POR-03.
  Hecho cuando: la prueba «RNF-POR-03: 101 pantallas o un código mal formado lanzan el error nuevo» pasa.
- [ ] T14 Pruebas con roles reales (dueño, encargado, vendedor, contador) y filas de ensayo con permisos que existen hoy: cada uno ve solo sus filas; un rol sin permisos de trabajo recibe cero filas de trabajo; quitar el rol quita la fila; el permiso en un solo local la muestra. Necesita: T12. Cumple: RF-NEG-05.
  Hecho cuando: las cuatro pruebas «RF-NEG-05» de roles pasan en PGlite.
- [ ] T15 Prueba de los permisos de cada fila: todo permiso existe activo en `identidad.permiso` y lo tiene algún rol activo; el dueño ve toda fila de trabajo con su módulo encendido. Necesita: T12. Cumple: RF-NEG-05, RNF-CFG-01.
  Hecho cuando: la prueba pasa con las filas de ensayo y falla con una fila de control que pide un permiso inexistente.
- [ ] T16 Prueba de los nombres y del tamaño: no hay dos filas activas con la misma `clave_de_texto` ni dos vigentes con el mismo `codigo`, y el menú de cada rol no pasa de nueve filas de trabajo. Necesita: T12. Cumple: EX-22, EX-05.
  Hecho cuando: las pruebas «EX-22: una fila, un nombre» y «EX-05: nueve filas de trabajo o menos por rol» pasan.
- [ ] T17 Pruebas de régimen y plan: cambiar `plan_del_negocio` o apagar y encender un módulo no cambia nada que dependa del régimen, y ni las dos funciones ni la ruta nombran el régimen ni el plan, ni leen `nucleo.empresa`. Necesita: T12. Cumple: RF-PLA-01.
  Hecho cuando: la prueba en PGlite y la revisión de texto «RF-PLA-01: el menú no lee el régimen» pasan.
- [ ] T18 El barrido de salida: `valor()` y `Camino` de `paquetes/base/pruebas/salida.ts` suman un valor `text[]` con los códigos de ensayo, y `salida-aislamiento-gestion.test.ts`, nueva, recorre en la base del ERP todas las tablas y funciones que la aplicación alcanza, leídas del catálogo, con dos negocios puestos sin nada de Talento. Así las de los módulos que vienen entran solas. Las dos pruebas de hoy corren sobre la base pública, que no tiene el menú, y no cambian. Necesita: T12. Cumple: RF-NEG-05.
  Hecho cuando: el barrido pasa con las dos funciones nuevas: con A abierto no sale nada de B, también con `text[]` nulo, y una función de ensayo con una fuga lo hace fallar.
- [ ] T19 La foto de la base del ERP rehecha con `pnpm foto` (`configuracion.sql` e `identidad.sql` de `foto-gestion/`) y su sello, `migraciones-gestion.candado.json`. La foto y el sello de la pública no cambian. Necesita: T7, T13. Cumple: RNF-CFG-01.
  Hecho cuando: la prueba de la foto, la del candado y la de la deriva entre las dos bases pasan sin diferencias.

## S1, la ruta y la convención (filas 6 a 9 y 13)

- [ ] T20 Los contratos Zod `PantallasQueTrae` (de 0 a 100 códigos `^[a-z][a-z_]{0,59}$`, separados por coma, opcional) y `MenuDeLaPersona` (`negocioId` y `filas` con `codigo`, `clave`, `icono`, `delPie`, `enLaBarra`), exportados en `publico.ts`. Cumple: RNF-CFG-01, RNF-POR-03.
  Hecho cuando: la prueba de los contratos pasa: 101 códigos y un código con mayúscula no pasan, la lista ausente da cero códigos, y una fila con un campo de más no pasa.
- [ ] T21 La ruta `GET /api/menu` en `rutas-de-menu.ts`, montada en el servidor del sistema detrás de `exigirLaPestana`: 200 con `{negocioId, filas}`, y sin parámetro, 200 con `filas: []`. Espera al primer commit de la T9 de «Abrir y cerrar la caja», que pasa las pruebas del servidor a la base del ERP, o lo trae ella. Necesita: T13, T20. Cumple: RF-NEG-05, RNF-POR-03.
  Hecho cuando: las pruebas «RNF-POR-03: sin parámetro, 200 con filas vacías; los códigos desconocidos se ignoran» y la del recorrido de `servidor-del-sistema.test.ts` pasan.
- [ ] T22 Los errores de la ruta: 400 (lista mal formada o de más de 100, y `pestana_sin_datos`), 401, 404 y 409 (`otro_negocio_activo`, `otra_persona`), con el error nuevo de la base traducido en `falloDeIdentidad` y su caso en `fallos-de-identidad.test.ts`, y `cache-control: private, no-store` en todas. Necesita: T21. Cumple: RF-NEG-05, RNF-CFG-01.
  Hecho cuando: las pruebas de cada estado pasan y comprueban la cabecera en el 200, el 400, el 401, el 404 y el 409.
- [ ] T23 Pruebas de privacidad de la ruta: inexistente, apagada y sin permiso dan la misma respuesta byte a byte; la respuesta no lleva permisos, módulos ni correos; dos negocios con el mismo catálogo y distintos módulos ven cada uno el suyo; el servidor de Talento responde 404 en `/api/menu`. Necesita: T22. Cumple: RF-NEG-05.
  Hecho cuando: las cuatro pruebas «RF-NEG-05» de la ruta pasan.
- [ ] T24 Prueba de régimen en la base: un negocio que pasa de sin RUC al Nuevo RUS recibe el mismo menú y el mismo plan. En el ERP esa situación la cambia la ficha, no `configuracion.anotar_situacion`, que vive solo en el registro. Espera a T4 de «Dar acceso por invitación» y al paso 12, que trae esas tablas a la base del ERP. Si no llegaron al cerrar S1, pasa a la primera solicitud después de los dos. Hasta entonces lo cubre T17. Necesita: T17. Cumple: RF-PLA-01.
  Hecho cuando: la prueba «RF-PLA-01: pasar al Nuevo RUS no cambia el menú» pasa en la base de pruebas del ERP.
- [ ] T25 La convención de filas de fábrica: un tipo común y `menu: []` en el `registro.ts` de los cuatro módulos de hoy, y `herramientas/menu-de-fabrica.test.ts`, que exige que toda fila de la base del ERP la declare un registro y viceversa, y prueba una pareja buena y una rota de ensayo. Necesita: T8. Cumple: RNF-CFG-01, RF-NEG-05.
  Hecho cuando: la prueba pasa vacía con el repositorio real y rechaza la pareja rota.
- [ ] T26 `herramientas/fronteras-de-modulos.test.ts`, que hoy mira solo la base pública, mira también la del ERP. Y las tablas ajenas donde una migración de módulo inserta son solo `configuracion.fila_del_menu`, `configuracion.modulo`, `configuracion.modulo_de_fabrica`, `identidad.permiso` e `identidad.permiso_de_rol`. Necesita: T25. Cumple: RNF-CFG-01.
  Hecho cuando: la prueba de fronteras pasa con el repositorio real y rechaza un `insert` de control en otra tabla ajena.
- [ ] T27 Los textos del marco en el espacio `menu.*`: `menu.json` y su conexión en `textos.ts`, `pruebas.ts` y `catalogo.test.ts`, coordinado con los espacios de «Entrar con Google». Los dos mensajes del menú vacío, «no disponible», «ya no tiene acceso», «sin red» y «Reintentar» los escribe la skill `textos`. Cumple: EX-22, RNF-CFG-01.
  Hecho cuando: la prueba del catálogo de `textos` acepta `menu` y la prueba «RNF-CFG-01: toda clave_de_texto de una fila existe en menu.json» pasa con las filas de ensayo.
- [ ] T28 El gancho opcional `alResponder` en `crearClienteWeb`, que avisa el estado y la clave de cada respuesta fallida; Talento no lo pasa. Cumple: RF-NEG-05.
  Hecho cuando: la prueba del cliente «alResponder recibe 403 y la clave de sin_permiso» pasa y las pruebas de Talento pasan sin tocarlas.

## S1, los componentes (filas 10 a 12)

Esperan a T16, T18, T20 y T21 de «El tema y los primeros componentes de la
app», y a la corrección de su plan (la cuenta marcada).

- [ ] T29 `repartirEnLaBarra(filas)` en `paquetes/ui-recetas/logica/`, como función pura: con cuatro filas o menos todas abajo; con más, las de `esta_en_la_barra` por orden hasta cuatro, completadas con las de trabajo; el resto en «Más»; la cuenta, último lugar; una pantalla sin fila marca la cuenta; siempre una sola marcada. Cumple: EX-26, RNF-POR-02.
  Hecho cuando: la prueba «EX-26: repartirEnLaBarra» pasa con 3, 4 y 5 filas, con más y menos de cuatro en la barra, y con la marcada dentro de «Más».
- [ ] T30 `Menu` suma la propiedad `alinear: "inicio" | "fin"` y `ElementoDelMenu` un `marcado` opcional, sin duplicar `aria-current`. Cumple: EX-18, EX-26.
  Hecho cuando: la prueba del componente comprueba que con `alinear="inicio"` el panel queda dentro de la ventana, y que dentro de «Más» la marcada no repite `aria-current`.
- [ ] T31 `iconoDelMenu(codigo)` con un ícono neutro para un código desconocido, y los íconos inicio, bolsa, ajustes, más y sin red, cada uno con su comentario «Lucide: nombre» y su historia. Cumple: EX-17, RNF-CFG-01.
  Hecho cuando: la prueba «RNF-CFG-01: un código de ícono desconocido da el neutro» y `historias.test.tsx` pasan.
- [ ] T32 El archivo de casos compartidos de EX-26 (una sola marcada, la cuenta marcada sin fila, 48 px, `aria-current`) corre contra el `Marco` de Talento y contra `MarcoConMenu`, sin tocar las pruebas de Talento. Necesita: T29. Cumple: EX-26.
  Hecho cuando: los casos pasan contra `Marco`; contra `MarcoConMenu` fallan hasta T33.
- [ ] T33 `MarcoConMenu` para la web de oficina: el negocio arriba (nombre e `Iniciales`), las filas de trabajo, las del pie abajo y separadas, `ProveedorDeMensajes` y `NavegacionDelCatalogo`, sin segundo nivel. Necesita: T30, T31, T32. Cumple: RNF-POR-01, EX-05, EX-26.
  Hecho cuando: los casos compartidos de T32 pasan contra `MarcoConMenu` y la prueba «EX-05: ninguna fila lleva hijos» pasa.
- [ ] T34 La cuenta como último lugar del marco, con su menú (Cambiar de negocio solo con dos o más, el nombre de la persona y «Salir»), y una fila cuya clave de texto no existe no se dibuja, con un aviso de diagnóstico. Necesita: T33. Cumple: EX-26, RNF-CFG-01.
  Hecho cuando: las pruebas «la cuenta con un solo negocio no ofrece cambiar» y «RNF-CFG-01: una clave desconocida no dibuja la fila ni rompe el marco» pasan.
- [ ] T35 La medición de la barra a 375 px con el nombre más largo de fábrica y seis lugares, anotada en el plan; según el resultado, la cuenta queda en la barra o pasa a «Más» (D10). Necesita: T29, T34. Cumple: RNF-POR-02, EX-26.
  Hecho cuando: la medida queda escrita en «Lo que no se sabe», punto 1, con la captura que la muestra.
- [ ] T36 La barra de abajo a 375 px: los nombres enteros en hasta dos renglones balanceados, `size.tabbar` como altura mínima, el margen de la página con la altura real, y los paneles de «Más» y de la cuenta dentro de la ventana. Necesita: T35. Cumple: RNF-POR-02, EX-18, EX-17.
  Hecho cuando: la prueba de Playwright contra las historias pasa a 375 px en claro y oscuro: con 5 filas aparece «Más» y con 4 no, ningún texto termina en «…» ni se sale, y cada lugar mide 48 px o más.
- [ ] T37 Las pruebas de accesibilidad y de ancho del marco contra las historias: a 1280 y 1024 px el menú a la izquierda, el negocio arriba, el pie abajo y nada desborda; foco visible, recorrido con Tab, un solo `aria-current`, y axe en AA en claro y en oscuro. Necesita: T36. Cumple: RNF-POR-01, EX-17, EX-18.
  Hecho cuando: las pruebas de Playwright en Chromium pasan a 375, 1024 y 1280 px, y la guardia de `pnpm verificar` no encuentra colores, tamaños ni tiempos escritos a mano.

## S2, la web (filas 14 a 21)

- [ ] T38 Cada ruta de la web declara su `pantalla` (código de su fila o `null`) en `staticData`, y de ahí sale la lista que se manda. Espera a T22 de «Entrar con Google». Necesita: T20. Cumple: RNF-CFG-01, RNF-POR-03, EX-22.
  Hecho cuando: la prueba «RNF-CFG-01: toda ruta declara su pantalla y ninguna es /inicio ni /pronto» pasa sobre el árbol de rutas.
- [ ] T39 Guardia de texto: ningún archivo de `ui-web` ni de la raíz de la web nombra un código de fila. Necesita: T38. Cumple: RNF-CFG-01.
  Hecho cuando: la guardia pasa con el repositorio real y rechaza un archivo de control que escribe `"inicio"`.
- [ ] T40 El cliente del menú: pide `/api/menu` con `pedir` y `sinCache: true`, guarda el último menú solo en la memoria de la pestaña indexado por `cuentaId` y `negocioId`, y junta los pedidos simultáneos de la misma clave. Espera a T22 de «Entrar con Google». Necesita: T21, T38. Cumple: RF-NEG-05, RNF-POR-03.
  Hecho cuando: la prueba de vitest «dos disparadores a la vez hacen un solo pedido» pasa con un `pedir` falso.
- [ ] T41 El cliente descarta una respuesta cuyo `negocioId` no es el de la pestaña y vacía el menú al salir, al cambiar de negocio o de persona y ante un 401, 404 o 409 del propio menú. Necesita: T40. Cumple: RNF-SEG-01, RF-NEG-05.
  Hecho cuando: las pruebas de vitest «RNF-SEG-01: una respuesta de otro negocio se descarta» y «el menú se vacía al salir, al cambiar de negocio y ante 401, 404 o 409» pasan.
- [ ] T42 Los estados del menú en una tabla pura: sin pedir, cargando, con menú, con menú y error al revalidar, sin menú y error, sin red. «Vacío» y «no disponible» solo con el menú válido; un 200 que no es JSON es error; al revalidar se conserva el anterior. Necesita: T40. Cumple: RF-NEG-05, EX-18.
  Hecho cuando: las pruebas de vitest de cada transición pasan, entre ellas «un 200 que no es JSON es error y no menú vacío».
- [ ] T43 Cuándo se vuelve a pedir: al cargar, al pasar de fila, al volver a la pestaña y tras un 403 `sin_permiso` o un 404 de una operación (por `alResponder`), una vez por disparo y con un tope por minuto; las respuestas del propio `/api/menu` no disparan otro pedido. Necesita: T28, T41. Cumple: RF-NEG-05, RNF-SEG-01.
  Hecho cuando: la prueba de vitest «se pide al cargar, al cambiar de fila, al volver y tras el 403; un 404 del menú no genera un segundo pedido» pasa.
- [ ] T44 La raíz de la web con `MarcoConMenu`: reemplaza la página provisional de `/` de T27 de «Entrar con Google», que sigue eligiendo negocio y, elegido, lleva a la primera fila de trabajo; muestra el negocio, la cuenta y la fila marcada. Espera a T27 de «Entrar con Google». Necesita: T33, T42. Cumple: RNF-POR-01, EX-26.
  Hecho cuando: la prueba de Playwright «tras elegir negocio llega a la primera fila de trabajo, marcada» pasa en el ensayo.
- [ ] T45 `useNombreDeLaFila()`: el `h1` y el título de la pestaña de cada pantalla salen del nombre de su fila. Necesita: T44. Cumple: EX-22.
  Hecho cuando: la prueba «EX-22: h1 y document.title son texto(fila.clave)» pasa en cada pantalla de ensayo.
- [ ] T46 La página «no disponible»: una sola respuesta para una dirección inexistente, apagada o prohibida, que lleva a la primera fila de trabajo sin nombrar ningún código. Necesita: T44. Cumple: RF-NEG-05, EX-22.
  Hecho cuando: la prueba «EX-22: inexistente, apagada y prohibida dan la misma página» pasa.
- [ ] T47 La pantalla de menú vacío con sus dos textos: con alguna fila del pie, un botón hacia la primera con su nombre del catálogo; sin ninguna, que pida acceso a la dueña; la cuenta queda marcada. Necesita: T44. Cumple: RF-NEG-05, EX-26.
  Hecho cuando: las pruebas de los dos casos pasan con la cuenta marcada y sin escribir «Ajustes» ni su código.
- [ ] T48 El aviso fijo cuando la fila actual desapareció: explica que ya no tiene acceso y lleva a la primera fila. Necesita: T43, T44. Cumple: RF-NEG-05.
  Hecho cuando: la prueba de vitest «si la fila actual ya no está, sale el aviso fijo y lleva a la primera fila» pasa.
- [ ] T49 Sin red y con error: con menú de la misma persona y negocio se conserva el último con un aviso; sin él, `EstadoDeLaPantalla` «sin red» con «Reintentar»; con un 5xx, «con error»; mientras carga, «Cargando» tras un segundo y la ruta no decide. Necesita: T42, T44. Cumple: RF-NEG-05, EX-18.
  Hecho cuando: las pruebas de vitest de los tres casos pasan, y la de «revalidar al cambiar de fila no vuelve a mostrar Cargando».
- [ ] T50 El ensayo, sumado a T23 de «Entrar con Google» y sin llegar a producción: filas y una pantalla de ensayo que el programa del ensayo inserta en la base local (la de pruebas del ERP; nunca por migración), un negocio sin RUC, un ayudante sin permisos y un correo sin acceso, y una operación que responde 403 según el rol. Espera a T23 de «Entrar con Google». Necesita: T44. Cumple: RNF-POR-01, RNF-POR-02.
  Hecho cuando: la prueba «nada del ensayo entra en lo que se arma para publicar» pasa y falla con un archivo de control.
- [ ] T51 Pruebas de Playwright de lo que ve la persona: un ayudante sin permisos ve la cuenta marcada y «nada para ver aquí»; un módulo apagado no sale y su dirección lleva a «no disponible»; una fila sin pantalla en la web no se dibuja; una sola marcada al pasar por cada pantalla a 375 y a 1280 px. Necesita: T45, T46, T47, T50. Cumple: RF-NEG-05, RF-REG-03, RNF-POR-03, EX-26.
  Hecho cuando: las cuatro pruebas pasan en Chromium contra el ensayo.
- [ ] T52 Prueba de Playwright del permiso que cambia con la web abierta: la siguiente operación responde 403, se vuelve a pedir el menú, la fila desaparece y el aviso fijo lleva a la primera fila. Necesita: T48, T50. Cumple: RF-NEG-05.
  Hecho cuando: la prueba pasa en el ensayo.
- [ ] T53 Pruebas de Playwright de las pestañas y la red: la pestaña de otro negocio recibe 409, no dibuja filas y ofrece cambiar, y la otra sigue; cambiar de negocio sin red no muestra el menú del anterior; sin red con y sin menú; con 5xx. Necesita: T49, T50. Cumple: RNF-SEG-01, RF-NEG-05.
  Hecho cuando: las pruebas pasan en el ensayo con dos pestañas.
- [ ] T54 Prueba de Playwright del correo sin acceso: no recibe ningún menú. Espera a T24 de «Entrar con Google». Necesita: T50. Cumple: RNF-POR-01.
  Hecho cuando: la prueba pasa y el ensayo no registra ningún pedido a `/api/menu` con ese correo.
- [ ] T55 Prueba de Playwright del régimen: un negocio pasa al Nuevo RUS con la web abierta, sigue entrando y su menú es el mismo; el ensayo suma el negocio del Nuevo RUS. Espera a T4 de «Dar acceso por invitación» y al paso 12. Necesita: T24, T50. Cumple: RF-PLA-01, RNF-POR-01.
  Hecho cuando: la prueba pasa en el ensayo con las dos dueñas, la sin RUC y la del Nuevo RUS, en claro y en oscuro.
- [ ] T56 El informe por ola recoge las pruebas de vitest y de Playwright de la web (en Chromium, D12), y si T31 de «Entrar con Google» ya está unida, S2 suma sus rutas y su marco a la medición de peso. «Cómo se comprobó» de la solicitud dice la comprobación a mano en Edge. Necesita: T51, T52, T53, T54. Cumple: RNF-POR-03, RNF-POR-01.
  Hecho cuando: `pnpm verificar` muestra en el informe por ola las pruebas de la web con su código, y la solicitud de S2 dice el resultado en Edge.
