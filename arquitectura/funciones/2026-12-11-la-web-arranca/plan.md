# La web arranca: el plan

Autor: FA
Fecha: 2026-12-20
Aprobó: FA, 2026-12-20

Lo escribió la sesión con el subagente `arquitecto`, que leyó la
especificación aclarada del 20-dic-2026, las bases, los planes vecinos y el
código de hoy. FA le pidió que lo hiciera ella y lo revisara. Cinco revisores
independientes (reglas de la base, privacidad, cobertura, experiencia y
factibilidad) intentaron romperlo y un verificador comprobó cada hallazgo
contra el repositorio: de 59 hallazgos, 1 se refutó y 58 se confirmaron o se
corrigieron; de ahí salen los cambios de esta versión, entre ellos D9, D10, D12,
la tabla de estados del menú y las dependencias de abajo. Las decisiones de
estructura (D1 a D12) las tomó la sesión con la opción recomendada: quien
apruebe el plan las aprueba o las cambia, y las que más conviene mirar son D4,
D8, D10, D12 y los puntos de «Lo que la especificación pide distinto».
FA confirmó D4, D8, D10 y D12 el 20-dic-2026 y aprobó el plan.

## Antes de empezar

- **Lo que ya existe y se usa.**
  - Los módulos encendidos por negocio, con plan y vigencia:
    `configuracion.modulos_del_negocio()` y `configuracion.plan_vigente()`
    (`paquetes/base/migraciones/20261221080000_modulos_del_negocio.sql`, que
    crea `modulo`, `modulo_de_fabrica`, `modulo_del_negocio`, `plan` y
    `plan_del_negocio`; hoy hay un solo módulo sembrado, `tesoreria`).
  - El permiso de la persona en su negocio abierto: `identidad.tiene_permiso`
    y `identidad.membresia_vigente()` (que devuelve vacío, no lanza error).
  - El patrón de ruta con negocio activo y pestaña
    (`modulos/identidad/servidor/rutas-de-modulos.ts` y `pestana.ts`) y el
    servidor del sistema (`aplicaciones/servidor/src/sistema.ts`).
  - Las piezas de `paquetes/ui-web` (`Menu`, `Iniciales`, `Vacio`,
    `AvisoDeError`, `MensajePasajero`), los tokens (`size.sidebar`,
    `size.tabbar`, `breakpoint.tablet`, `breakpoint.desktop`) y el cliente
    `paquetes/cliente-web`.
- **El marco y los estados de pantalla son de «El tema y los primeros
  componentes de la app»** (`../2026-12-11-tema-y-componentes-de-la-app/`,
  aprobado el 15-dic-2026, 0 de 41 tareas hechas). Ese plan ya reclama
  `MarcoConMenu` (D9; T16 la pestaña marcada, T18 las recetas, T20 el
  componente: la barra de abajo bajo `tablet` y el menú al costado desde
  `desktop`) y `EstadoDeLaPantalla` (T21). **Este plan no crea un marco ni un
  componente de estados propios** (un componente, un diseño): usa esos y suma
  lo que a la web de oficina le falta (filas 10 a 12). Las filas de UI de S1
  esperan a T16, T18, T20 y T21 de ese plan. La base no espera a nadie, y la
  ruta espera solo a lo que dice «En qué base vive».
- **Lo que falta y bloquea la parte web.** `aplicaciones/web` no existe: su
  armazón es T22 de «Entrar con Google»
  (`../2026-12-12-entrar-con-google/tareas.md`), que necesita T17. Hoy están
  hechas T1 a T16 y T18 a T21.
  - Las filas 14, 15 y 17 (lógica pura, con vitest y un `pedir` falso) esperan
    a T22.
  - Las filas 16, 18, 19 y 20 esperan a **T27**, que construye `/elegir-negocio` y `/`
    y el negocio de la pestaña, y que necesita T24, T23 y T22. La raíz de la
    fila 16 reemplaza la página provisional de `/` de T27: no crea otra.
  - Las pruebas de navegador esperan a T23 (el ensayo local); la del correo sin
    acceso, a T24; la de peso, a T31.
- **El régimen todavía no existe en la base nueva.** `nucleo.empresa` no tiene
  columna de régimen ni hay tabla de situación tributaria: la crea T4 de «Dar
  acceso por invitación» (`configuracion.situacion_tributaria`,
  `situacion_de_la_empresa` y `anotar_situacion`), y nace solo en el registro.
  La prueba de «cambiar de régimen no cambia el menú» espera a esa tarea y al
  paso 12 de la propuesta de las bases. Ese paso crea esas tablas también en la
  del ERP, donde vive el menú («En qué base vive»). Mientras no estén, S1 prueba que
  el menú no lee ni nombra el régimen.
- **`configuracion` no tiene carpeta en `modulos/`.** Sus reglas viven en la
  base y sus rutas en `modulos/identidad/servidor/` (porque identidad revisa
  el permiso). Este plan no crea el módulo en `modulos/`: pone el catálogo y
  su función de lectura en la base, y la puerta en `identidad`.
- **El negocio es el de la sesión, no el de cada pestaña.** Así lo decidió
  «Entrar con Google» (su decisión 5): la persona y el negocio salen de la
  sesión, y cada pestaña manda los suyos (`x-coddvisor-cuenta`,
  `x-coddvisor-negocio`) solo para comprobar; si no son los de la sesión, el
  servidor responde 409. La especificación decía lo contrario («cada pestaña
  lleva su propio negocio») y se corrige en la misma solicitud.
- **Las direcciones `/inicio` y `/pronto` son del Worker de «La web se publica
  sola»** (su T3, hecha): redirigen a la entrada. Ninguna pantalla de la web
  puede usarlas.
- **Dos solicitudes de código, y una de documentos.**
  - **S0: los documentos** (fila 1), que `pnpm verificar:documentos` revisa
    sin código.
  - **S1: base, ruta y componentes.** No espera a T22, salvo las filas de UI,
    que esperan a «El tema…».
  - **S2: la web.** Espera a T22 y T27, según las filas.
- **Cinco planes vecinos hay que corregirlos**, cada uno en su propia
  solicitud, en modo cambio, con su autor y antes del código que los toque:
  1. «Gastos y compras»: la fila del menú «la trae el régimen sin RUC».
  2. «Dar acceso por invitación»: la línea sobre «su menú la puede leer».
  3. «Entró y salió»: D7 reemplaza `tiene_permiso` pero no nombra
     `identidad.mis_permisos()`, que lee `permiso_de_rol` directo.
  4. «Medios de cobro» (líneas 17 y 18): dice que «La web arranca» trae «el
     negocio sin RUC». Su T20 solo prueba que el interruptor de Módulos apaga o
     enciende la fila, sin escribir otro filtro: el filtro es de esta función.
  5. «El tema y los primeros componentes de la app»: EX-26 y su D9 y T16 dicen
     que una pantalla sin fila marca «Más»; esta función pide que marque la
     cuenta cuando la barra la tiene (fila 1).
- **Las filas reales las siembra la solicitud de su pantalla.** `inicio` la
  trae T48 de «Entró y salió», `ajustes` la trae T19 de «Medios de cobro» y
  `gastos_y_compras` la trae T35 de «Gastos y compras». Cada una agrega esa
  obligación a su tarea en la solicitud de corrección de su plan. Esta función
  no siembra ninguna.

## En qué base vive

El menú es del ERP y vive en su base, `coddvisor-gestion`. Las cuentas, los negocios
y los accesos viven en la otra, la pública `coddvisor-talento-comunidad`, que es el
registro (`../../propuestas/bases-por-producto.md`). (Cambio del 22-dic-2026: antes
este plan suponía una sola base, y su tabla no tenía dueño.)

| Qué | Base | Carpeta de `paquetes/base/` |
|---|---|---|
| La tabla `configuracion.fila_del_menu`, con sus reglas (T5 a T7) | La del ERP: solo el ERP escribe sus filas | `migraciones-gestion/`. El esquema `configuracion` no tiene un dueño general, así que la tabla se suma con su nombre a `DESTINOS` de `paquetes/base/destinos.ts`, como del ERP, y a la regla 6 de BD-15 (`../../bases/02-base-de-datos.md`), en la solicitud que la crea |
| `configuracion.filas_del_menu()` y la función que revisa `permisos` (T6 y T9 a T11) | La del ERP | `migraciones-gestion/`, sumadas a `FUNCIONES` de `destinos.ts` y a la regla 6 como del ERP |
| `identidad.menu_de_la_persona()` (T12 y T13) | La del ERP: llama a la anterior, que solo existe ahí | `migraciones-gestion/`, sumada a `FUNCIONES` y a la regla 6 como del ERP. Sin esa línea pasa por función de las cuentas, que las dos bases tienen, y la comparación de las dos fotos falla |
| Las filas reales `inicio`, `ajustes` y `gastos_y_compras` | La del ERP | `migraciones-gestion/`, en la solicitud de cada pantalla. Es lo que «Entró y salió», «Medios de cobro» y «Gastos y compras» dejaron propuesto |
| Las filas de ensayo | La de pruebas del ERP | Ninguna: las inserta la prueba o el programa del ensayo |

La clave foránea a `configuracion.modulo` nace en la tabla nueva. Esa es una de las 9
tablas que hasta el paso 11 no cambian de forma, y no cambia.

**Ninguna operación cruza las dos bases.** El menú solo lee, y todo lo que lee está
en la del ERP: sus filas, los módulos encendidos y, en la copia que trae la ficha
(pasos 9 y 12), quién trabaja en el negocio y con qué rol. De ahí sale un plazo: un
rol que se cambia en el registro llega al menú cuando llega la ficha (valor de
trabajo, como máximo 5 minutos). Un acceso que se quita desde el ERP vale desde el
pedido siguiente.

**Qué espera.** Todo se construye y se prueba con la base de pruebas del ERP,
`baseMigrada("gestion")`, sin esperar a que exista `coddvisor-gestion`. Tres salvedades:

- **T21 a T23, la ruta:** las pruebas del servidor del sistema corren hoy sobre la base
  pública, que no va a tener el menú. Las pasa a la del ERP el primer commit de la T9
  de «Abrir y cerrar la caja» (`../2026-12-12-abrir-y-cerrar-la-caja/tareas.md`). Si
  esta función llega antes, lo trae ella.
- **T24 y T55, el cambio de régimen:** esperan a la T4 de «Dar acceso por invitación»
  y además al paso 12. La situación tributaria nace solo en el registro. El paso 12
  crea sus tablas también en el ERP, y ahí la cambia la ficha. Hasta entonces lo cubre T17, que prueba que el menú no
  lee el régimen.
- Llegar a una base real espera al paso 11. Publicar la web, al paso 10.

## Lo que se construye

### S1: la base, la puerta, la ruta y los componentes

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| 1 | Los documentos (S0): las páginas `arquitectura/modulos/configuracion.md` (el catálogo y su función) e `identidad.md` (la puerta y la ruta). En `05-modulos.md`, una línea que dice lo que ya se hace: una migración puede sembrar las filas de fábrica que su módulo trae a un catálogo de `configuracion` o de `identidad` (módulos, filas del menú, permisos), y eso no cuenta como «usar» al otro módulo (sin clave foránea ni función); el código en marcha no escribe en tablas ajenas. En `04-experiencia.md`, EX-26 dice que con cuenta en la barra una pantalla sin fila marca la cuenta, y sin cuenta marca «Más»; su párrafo «cm» y `prototipos/erp/pruebas/cm/` se ponen al día igual (o dejan escrito que el ERP conserva «Más» porque su barra no tiene cuenta). La maqueta `prototipos/basico/` también. En BD-05, una línea: una lectura para esconder una pantalla puede usar `identidad.tiene_permiso`; quien decide sigue siendo `exigir_permiso` | `arquitectura/`, `prototipos/` | RNF-CFG-01, EX-22, EX-26 |
| 2 | La tabla `configuracion.fila_del_menu`, de clase `catalogo` (sin `tenant_id`, la cambia solo una migración), versionada por `(codigo, vigente_desde)` como `modulo_de_fabrica`. Con `nucleo.preparar_tabla`, `nucleo.prohibir_borrado` y un disparador `inmutable` de solo anexar (el que `preparar_tabla` ya pone a los libros, `nucleo.rechazar_cambio_en_libro()`), comentario en cada columna, la foto del ERP rehecha con `pnpm foto` y su candado sellado. Su dueño, y el de sus funciones, en `destinos.ts` y en la regla 6 de BD-15. Migración nueva, posterior a la última de la base del ERP en `main`. Columnas en «Datos» | `paquetes/base/migraciones-gestion/`, `paquetes/base/foto-gestion/configuracion.sql` y `identidad.sql`, `migraciones-gestion.candado.json`, `paquetes/base/destinos.ts`, `arquitectura/bases/02-base-de-datos.md`. La lista de `paquetes/base/pruebas/preparar-tabla.test.ts` es la de la base pública y no cambia | RNF-CFG-01, RF-REG-03, RF-NEG-05, EX-05, EX-22 |
| 3 | `configuracion.filas_del_menu(p_pantallas text[])`: función de lectura común, sin `security definer`, con `search_path = pg_catalog, pg_temp` (BD-14). Empieza con `if nucleo.tenant_actual() is null then raise … CV090`, antes de cualquier consulta. Por cada `codigo` toma la última fila con `vigente_desde <= now()` y después descarta las inactivas (el orden de `modulos_del_plan`); deja las de un módulo encendido (o sin módulo) cuyo `codigo` esté en la lista, ordenadas. **Una lista nula o vacía devuelve cero filas, sin error**, para que el barrido de salida de la base la llame. La ejecuta `coddvisor_app` | la misma migración | RF-REG-03, RF-PLA-01, RNF-CFG-01, RNF-POR-03 |
| 4 | `identidad.menu_de_la_persona(p_pantallas text[])`: la puerta del menú. Empieza con `if identidad.membresia_vigente() is null then raise … CV090` (el mismo cuerpo que `identidad.mis_permisos`), llama a la 3 y deja solo las filas sin permisos o con alguno que la persona tiene (`identidad.tiene_permiso(p, null)`). Más de 100 pantallas o un código mal formado, un error nuevo (el siguiente `CV` libre, buscado al escribir la migración). Lista nula o vacía: cero filas | la misma migración | RF-NEG-05, RF-PLA-01, RNF-POR-03 |
| 5 | El barrido de salida de la base: se amplía `valor()` y `Camino` de `paquetes/base/pruebas/salida.ts` con un valor para `text[]` (los códigos de las filas de ensayo del recorrido), y una prueba nueva lo corre en la base del ERP, con dos negocios puestos sin nada de Talento. Recorre todas las tablas y funciones que la aplicación alcanza ahí, leídas del catálogo como hoy: las dos del menú, con filas de ensayo, y las que traigan después los demás módulos, que entran solas. Con A abierto no sale nada de B. `salida-aislamiento.test.ts` y `salida-vista-anotada.test.ts` corren sobre la base pública, con avisos y postulaciones, y ahí el menú no existe: siguen igual | `paquetes/base/pruebas/salida.ts`, `paquetes/base/pruebas/salida-aislamiento-gestion.test.ts` | RF-NEG-05 |
| 6 | Los contratos Zod `PantallasQueTrae` y `MenuDeLaPersona` | `modulos/identidad/contratos/menu.ts` y `publico.ts` | RNF-CFG-01, RNF-POR-03 |
| 7 | La ruta `GET /api/menu?pantallas=a,b,c`, montada en el servidor del sistema (no en el de Talento). El error nuevo de la base se traduce en `falloDeIdentidad` (o en un `falloDeMenu`), con su caso en `modulos/identidad/pruebas/fallos-de-identidad.test.ts` | `modulos/identidad/servidor/rutas-de-menu.ts`, `publico.ts`, `aplicaciones/servidor/src/sistema.ts` | RF-NEG-05, RF-REG-03, RNF-POR-01 |
| 8 | La convención de filas de fábrica: cada módulo siembra la suya en la migración que trae su pantalla y la nombra en `menu: [...]` de su `registro.ts`. **Declara la fila el módulo de la carpeta donde vive su pantalla** (`modulo_codigo` es otra cosa: el módulo que la apaga). Las filas sin módulo (Inicio, Ajustes) se declaran en el `registro.ts` de `identidad`, dueño de la puerta del menú y del catálogo. Se suma `menu: []`, con un tipo común, al `registro.ts` de los cuatro módulos que hay hoy. La prueba exige que toda fila de la base la declare un registro y viceversa, y corre vacía hasta la primera fila real: mientras tanto la cubre una pareja buena y una rota, de ensayo. Lee la base del ERP, que es donde están las filas. Se agrega a `herramientas/fronteras-de-modulos.test.ts`, que hoy mira solo la base pública, que mire también la del ERP, y que las tablas ajenas donde una migración de módulo inserta son solo `configuracion.fila_del_menu`, `configuracion.modulo`, `configuracion.modulo_de_fabrica`, `identidad.permiso` e `identidad.permiso_de_rol`. **Esta función no siembra filas reales** (arriba) | `modulos/*/registro.ts`, `herramientas/menu-de-fabrica.test.ts`, `herramientas/fronteras-de-modulos.test.ts` | RNF-CFG-01, RF-NEG-05 |
| 9 | Los textos del marco, en el espacio `menu.*`: `menu.json`, y su conexión en `paquetes/textos/textos.ts`, `pruebas.ts` y `paquetes/textos/pruebas/catalogo.test.ts` (que hoy rechaza un espacio nuevo). Se coordina con «Entrar con Google», que suma otros espacios: una sola lista, y se dice si `menu` y `oficina` son el mismo | `paquetes/textos/` | EX-22, RNF-CFG-01 |
| 10 | Lo que le falta a `MarcoConMenu` para la web de oficina, **sumado a lo que traen T18 y T20 de «El tema…»** (o a esas tareas, si se corrigen en su solicitud): arriba, el negocio (nombre e iniciales; no hay dónde guardar un logo todavía); la cuenta como último lugar de la barra, con su menú (Cambiar de negocio solo con dos o más, el nombre de la persona y «Salir», con los textos y las acciones de T27, T28 y T30 de «Entrar con Google»); las filas del pie (Ajustes) abajo y separadas; la pantalla sin fila deja marcada la cuenta; incluye `ProveedorDeMensajes` y `NavegacionDelCatalogo` como el `Marco`. Y dos cambios a `Menu`: una propiedad `alinear: "inicio" \| "fin"` (hoy el panel se alinea siempre al borde derecho de su botón y en un lateral a la izquierda se saldría de la pantalla) y un `marcado` opcional en `ElementoDelMenu`, que dentro de «Más» marca el elemento sin duplicar el `aria-current`. El corte entre barra y lateral es el de D9 de «El tema…» | `paquetes/ui-recetas/`, `paquetes/ui-web/src/` | RNF-POR-01, EX-05, EX-26, EX-17, EX-18 |
| 11 | La barra de abajo a 375 px: hasta cuatro filas; **los nombres enteros, hasta dos renglones y balanceados como la maqueta, sin recorte con «…»**, con `size.tabbar` como altura mínima y el margen de la página tomando la altura real. «Más» solo con más de cuatro. El reparto, en la lógica pura de `ui-recetas/logica/` junto a la pestaña marcada de T16, como `repartirEnLaBarra(filas)`: con cuatro filas o menos van todas abajo (el pie incluido) y `esta_en_la_barra` no se usa; con más de cuatro, las candidatas son las filas con `esta_en_la_barra` por orden; si son más de cuatro entran las cuatro primeras, si son menos se completan con las siguientes filas de trabajo (no del pie) hasta cuatro, y el resto va en «Más». La cuenta se suma como último lugar. Se mide antes de escribir la receta, con el nombre más largo de fábrica, y se anota el resultado | `paquetes/ui-recetas/` | RNF-POR-02, EX-26, EX-18, EX-05 |
| 12 | Los íconos del menú: una función `iconoDelMenu(codigo)` (en minúscula: una constante exportada con mayúsculas haría fallar `historias.test.tsx`) con un ícono neutro para un código desconocido. Íconos nuevos, cada uno con su comentario «Lucide: nombre» y su aparición en una historia: inicio (casa), bolsa, ajustes, más y sin red. La licencia está en `paquetes/ui-web/LICENCIA-lucide.txt` | `paquetes/ui-web/src/Iconos.tsx` | EX-17, RNF-CFG-01 |
| 13 | El gancho opcional `alResponder` en `crearClienteWeb`, que avisa el estado y la clave de cada respuesta fallida. Talento no lo pasa y no cambia | `paquetes/cliente-web/cliente.ts` | RF-NEG-05 |

Los estados de una pantalla (vacía, cargando, con error, sin red) los trae
`EstadoDeLaPantalla` de T21 de «El tema…»: aquí solo se usa.

### S2: la web

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| 14 | El cliente del menú (lógica pura, espera a T22): pide `/api/menu` con `pedir` y `sinCache: true`; guarda el último menú **solo en la memoria de la pestaña**, indexado por `cuentaId` y `negocioId`; junta los pedidos simultáneos en uno (también indexado); descarta una respuesta cuyo `negocioId` no es el de la pestaña; y vacía el menú al salir (junto con `olvidarOperaciones`), al cambiar de negocio o de persona y ante un 401, 404 o 409 del propio menú | `aplicaciones/web/src/menu/` | RF-NEG-05, RF-REG-03, RNF-POR-03 |
| 15 | Cada ruta declara su `pantalla` (el código de su fila, o `null` si no tiene fila) en su `staticData`, como hace Talento con `pestana`. De ahí sale la lista que se manda. Ninguna ruta usa `/inicio` ni `/pronto`. Prueba: toda ruta la declara | `aplicaciones/web/src/` | RNF-CFG-01, EX-22, RNF-POR-03 |
| 16 | La raíz de la web con el marco (espera a T27): reemplaza la página provisional de `/` de T27, que sigue eligiendo negocio y, elegido, lleva a la primera fila de trabajo; muestra el negocio, la cuenta y la fila marcada; entrega a cada pantalla el nombre de su fila (un `useNombreDeLaFila()`), y el título de la pantalla y de la pestaña salen de ahí (EX-22) | `aplicaciones/web/src/` | RNF-POR-01, RNF-POR-02, EX-22, EX-26 |
| 17 | **Los estados del menú**, en una tabla: sin pedir, cargando, con menú, con menú y error al revalidar, sin menú y error, sin red. «Menú vacío» y «no disponible» salen solo con el menú cargado y válido (`MenuDeLaPersona.parse` bien); mientras carga, el marco muestra «Cargando» tras un segundo y la ruta no decide; al revalidar se conserva el menú anterior sin parpadeo; un 200 que no es JSON es error, no menú vacío (hoy `pedir` lo deja pasar con `null`). Una fila cuya clave de texto no existe no se dibuja, con un aviso de diagnóstico y sin lanzar | `aplicaciones/web/src/menu/` | RF-NEG-05, EX-18 |
| 18 | La pantalla de menú vacío y la página «no disponible» (una sola respuesta para una dirección inexistente, apagada o prohibida; lleva a la primera fila de trabajo). Menú vacío = ninguna fila que no sea del pie. El mensaje tiene dos textos: si la persona ve alguna fila del pie, ofrece un botón hacia la primera con su nombre del catálogo (sin escribir «Ajustes» ni su código); si no ve ninguna, dice que pida acceso a la dueña | `aplicaciones/web/src/` | RF-NEG-05, EX-22, EX-26 |
| 19 | Cuándo se vuelve a pedir el menú: al cargar, al pasar de fila, al volver a la pestaña y tras un 403 `identidad.errores.sin_permiso` o un 404 de una operación (la clave no distingue el motivo), una vez por disparo y con un tope por minuto. El gancho ignora las respuestas del propio `/api/menu`: su 401 lleva a la entrada, su 404 al mensaje de «ya no trabaja ahí» o a elegir negocio (T27), su 409 a ofrecer el negocio que corresponde, y los tres vacían el menú sin volver a pedirlo. Si la fila actual desapareció, un aviso fijo (el pasajero se va solo en unos segundos) explica que ya no tiene acceso y lleva a la primera fila | `aplicaciones/web/src/menu/` | RF-NEG-05 |
| 20 | El ensayo: se suma a T23, **en su propia solicitud o en esta**, sin llegar a producción: (1) filas de ensayo que inserta el programa del ensayo contra la base local, que es la de pruebas del ERP, nunca una migración, de ninguna carpeta; (2) un negocio sin RUC, uno del Nuevo RUS (espera a T4 de «Dar acceso» y al paso 12), un ayudante sin permisos y un correo sin acceso; (3) una pantalla de ensayo con una operación que responde 403 `sin_permiso` según el rol; (4) una prueba, como la de T23, que falla si algo de esto está en lo que se arma para publicar | `aplicaciones/web/` | RNF-POR-01, RNF-POR-02 |
| 21 | El informe por ola recoge las pruebas de la web (vitest y Playwright). RNF-POR-01 se prueba en Chromium, motor común de Chrome y Edge, y la comprobación en Edge queda escrita en «Cómo se comprobó» (D12) | `herramientas/`, configuración de `aplicaciones/web` | RNF-POR-03, RNF-POR-01 |

**Cobertura de «Cumple».** RNF-POR-01: 7, 10, 16, 20, 21. RNF-POR-02: 11, 16,
20. RNF-POR-03: 3, 4, 6, 14, 15, 21. RF-PLA-01: 3, 4. RF-NEG-05: 2, 4, 5, 7,
8, 13, 14, 17, 18, 19. RF-REG-03: 2, 3, 7, 14. RNF-CFG-01: 1, 2, 3, 6, 8, 9,
12, 15. EX-05: 2, 10, 11. EX-22: 1, 9, 15, 16, 18. EX-26: 1, 10, 11, 16, 18.
EX-17: 10, 12. EX-18: 10, 11, 17. RNF-SEG-01 (se suma a «Cumple» de la
especificación): 14, 19.

### Datos

**`configuracion.fila_del_menu`**, clase `catalogo` (BD-02: igual para todos los
negocios). `estado` lo pone `preparar_tabla`. Sin sellos de edición, como
`modulo_de_fabrica`: solo se agrega.

| Columna | Tipo y regla |
|---|---|
| `codigo` | `text not null`, forma `^[a-z][a-z_]*$`. Es el código de la fila y el de su pantalla (EX-22: una fila, una pantalla) |
| `vigente_desde` | `timestamptz not null`. Clave `(codigo, vigente_desde)`. Cambiar una fila es agregar otra; quitarla es agregar una `inactiva` |
| `modulo_codigo` | `text`, nulo permitido, clave foránea a `configuracion.modulo`. Vacío: la fila no depende de un módulo y siempre está (Inicio, Ajustes) |
| `permisos` | `text[] not null`, **sin valor por omisión**: quien siembra una fila abierta a todo integrante escribe `'{}'` a propósito y lo justifica en el comentario de la fila. Con varios: **alguno de** (D8). Un `check` con una función inmutable de `configuracion` (sin subconsulta) exige por elemento la forma `^[a-z][a-z_]*\.[a-z][a-z_]*$`, sin nulos ni repetidos. Que existan en `identidad.permiso` y que algún rol los tenga lo comprueba una prueba (regla 2 de 05: sin clave foránea) |
| `clave_de_texto` | `text not null`, la clave del nombre en el catálogo de textos (EX-19, EX-22); una prueba comprueba que exista en `menu.json` |
| `icono_codigo` | `text not null`, forma validada; el valor lo entiende la web con `iconoDelMenu` |
| `orden` | `integer not null > 0` |
| `es_del_pie` | `boolean not null` (Ajustes al pie) |
| `esta_en_la_barra` | `boolean not null` (en qué pantallas salen abajo; prefijo `esta_` por BD-08) |

Qué baja al teléfono: nada. Qué es libro: nada. No hay tabla por negocio.

### La puerta y la ruta

- **SQL.** Dos funciones de lectura, sin `security definer`: así no son puertas
  con dueño y no suman un rol nuevo.
  - `configuracion.filas_del_menu(p_pantallas)` devuelve `(codigo, clave,
    icono, orden, es_del_pie, esta_en_la_barra, permisos)`; si es `plpgsql`
    con `returns table`, lleva `#variable_conflict use_column`.
  - `identidad.menu_de_la_persona(p_pantallas)` devuelve `(codigo, clave,
    icono, es_del_pie, esta_en_la_barra)`, ordenado por `es_del_pie`, `orden`,
    `codigo`.
- **Ruta `GET /api/menu?pantallas=inicio,gastos_y_compras`.**
  - Entrada: `pantallas` es **opcional**; de 0 a 100 códigos de la forma
    `^[a-z][a-z_]{0,59}$`, separados por coma. Ausente o vacío da 200 con
    `filas: []`: la prueba que recorre todas las rutas GET de un negocio
    (`servidor-del-sistema.test.ts`) las llama sin parámetros y exige 200.
  - Salida 200: `{ negocioId, filas: [{ codigo, clave, icono, delPie,
    enLaBarra }] }`, ya ordenada. Sin permisos, sin módulo, sin motivos. Un
    `filas: []` es 200, no un error.
  - Errores (problem+json con clave de texto): 400 (lista mal formada, de más
    de 100, o faltan los encabezados de la pestaña: `pestana_sin_datos`), 401
    sin sesión, 404 sin membresía vigente en el negocio de la pestaña (falla
    `abrirNegocio`), 409 pestaña de otro negocio o de otra persona
    (`otro_negocio_activo`, `otra_persona`), incluida una sesión sin negocio
    activo. Los pone `exigirLaPestana`.
  - Cabecera `cache-control: private, no-store` en el 200 y en cada error: el
    servidor del sistema ya la pone con un middleware, y el cliente además
    pide con `sinCache`.
  - Cambios futuros: solo se agregan campos. Quitar o cambiar uno es una
    versión nueva.
  - Una pantalla que no existe, que está apagada o que la persona no puede ver
    da **la misma respuesta**: simplemente no sale en `filas`.

### Qué puede personalizar el negocio y qué no

- **Sí, por capas que ya existen:** qué filas ve (los módulos que enciende en
  Ajustes, RF-REG-03, y los permisos de cada rol) y cómo se llama una fila (el
  nombre sale del catálogo de textos por clave, y un negocio puede cambiarlo
  con Términos).
- **Lo que cambia Coddvisor sin tocar el programa:** qué filas hay, su orden,
  su ícono, si van al pie, cuáles salen abajo, qué módulo y qué permisos piden
  y desde cuándo rigen. Es una fila por migración, nunca una línea de código.
- **No se vuelve configurable:** que cada negocio reordene o esconda filas
  (nadie lo pidió, y esconder se resuelve con permisos); el tope de cuatro
  filas abajo y que «Más» salga solo con más de cuatro (lo piden la
  especificación y la maqueta; EX-26 solo exige una marcada); el corte entre
  lateral y barra (es un token); y que la seguridad la decida el menú: la
  deciden las puertas de cada operación, el menú es una cortesía de la
  pantalla.

## Decisiones

**D1. El catálogo es de clase `catalogo`, en `configuracion`, versionado por
fecha.**
- Se decidió: `configuracion.fila_del_menu`, sin `tenant_id`, con clave
  `(codigo, vigente_desde)`. La lee cada pedido con la fecha de hoy; el negocio
  entra solo por sus módulos encendidos y sus permisos.
- Se descartó: una tabla por negocio con `tenant_id`, que copiaría el menú a
  cada negocio (cien mil negocios por unas diez filas son un millón de filas,
  y cada cambio de fábrica tocaría todas); y una lista escrita en el código,
  que contradice RNF-CFG-01 y obliga a publicar la web para cambiar el orden
  de una fila.
- Se rompe si: un negocio pide su propio menú, o aparece un grupo de filas
  (EX-25, EX-26). Se resuelve con otra tabla encima, de clase `custodia`, o con
  una columna nula `grupo_codigo`, sin tocar el catálogo.
- Reversible: sí, todo es agregar.

**D2. Cada módulo siembra sus filas en la migración que trae su pantalla.**
- Se decidió: la fila nace en la misma solicitud que su pantalla (como pide la
  especificación) y el `registro.ts` del módulo de esa pantalla la nombra en
  `menu: [...]` (las filas sin módulo, en el de `identidad`). Una prueba
  compara los códigos de la base con los de los registros.
- Se descartó: un archivo del módulo que el servidor lea al arrancar, porque
  habría dos verdades (la base y el programa desplegado) que cambian en
  momentos distintos; una semilla por país, porque el menú no varía por país
  hoy (si varía, se suma una columna `pais_codigo` nula); y una puerta
  `declarar_fila`, que suma maquinaria sin ganancia.
- Se rompe si: una migración nombra un permiso que no existe o que ningún rol
  tiene. Las pruebas de «Pruebas» lo frenan.
- Reversible: sí.

**D3. Quién pregunta el permiso: una función de `identidad` que llama a la de
`configuracion`.**
- Se decidió: `identidad.menu_de_la_persona` usa `identidad.tiene_permiso(p,
  null)`. Hereda lo que `tiene_permiso` haga hoy y mañana (por ejemplo
  `regla_clave`, D7 de «Entró y salió»). Pregunta «en cualquier local» y no
  mira si la puerta pide el permiso en todo el negocio ni su segundo paso: esas
  filas pueden salir y la operación responderá 403 o CV088. El verificador de
  `paquetes/base` no revisa quién llama a `tiene_permiso`; BD-05 se aclara
  (fila 1).
- Se descartó: usar `identidad.mis_permisos()`, porque lee `permiso_de_rol`
  directo y no se entera de `regla_clave`; filtrar en TypeScript dentro de la
  ruta (una segunda fuente de verdad del permiso); y una función de
  `configuracion` que reciba los permisos como parámetro (obliga a otro módulo
  o a la ruta a unir los dos y a confiar en lo que se le pase).
- Se rompe si: «Entró y salió» reemplaza `tiene_permiso` y cambia su firma, o
  una fila pide un permiso «en todo el negocio» y el menú la muestra a quien
  solo lo tiene en un local. Las pruebas con roles reales lo detectan; si pasa,
  la fila lleva `exige_en_todo`.
- Reversible: sí.

**D4. La web dice qué pantallas trae con la lista `pantallas` en el pedido.**
- Se decidió: la lista sale de las rutas de la web (`staticData.pantalla`) y se
  manda en cada pedido; la puerta solo devuelve filas de esa lista. Así la base
  y la web, que no cambian a la vez, no se pisan, y una sola respuesta del
  servidor decide qué es «menú vacío».
- Se descartó: un identificador de versión de la web con una tabla de «qué
  trae cada versión» en la base (cada publicación tendría que escribir en la
  base, y «La web se publica sola» no tiene ese paso); y devolver todo y que la
  web filtre, que es más simple. Si quien aprueba prefiere la web que filtra,
  es un cambio chico antes del código.
- Se rompe si: una ruta de la web no declara su pantalla. Una prueba recorre
  todo el árbol de rutas.
- Reversible: sí, mientras la web publicada no dependa del parámetro; una vez
  publicada, quitarlo exige seguir aceptándolo un tiempo.

**D5. La base y la web no cambian a la vez, y el menú lo tolera en los dos
sentidos.**
- Se decidió: si la base trae una fila que la web no tiene, no sale (no está en
  `pantallas`). Si la web trae una pantalla sin fila, no se dibuja y su
  dirección responde «no disponible». Las migraciones solo agregan (BD-15), la
  tabla es de solo anexar (el disparador `inmutable` impide un `update` de
  `codigo`, `permisos` o `modulo_codigo`) y la respuesta solo suma campos. **Un
  `codigo` ya unido a `main` no se renombra nunca**: se agrega otro y se
  inactiva el viejo.
- Se descartó: obligar a publicar base y web juntas; son dos servicios sin un
  instante común (`../2026-12-12-la-web-se-publica-sola/`).
- Se rompe si: se renombra un código. Es lo más caro de deshacer de todo este
  plan: está en la base, en la web publicada y en las pestañas abiertas. Se
  documenta en `configuracion.md` y lo impide el disparador.
- Irreversible una vez publicado.

**D6. El contrato de la puerta es mínimo y no agrega información.**
- Se decidió: la respuesta lleva solo lo que la pantalla dibuja (`codigo`,
  `clave`, `icono`, `delPie`, `enLaBarra`) y el `negocioId`, para que la web
  descarte una respuesta que llega tarde de otro negocio. `GET /api/menu` no
  agrega nada que la persona no tenga ya por `GET /api/modulos`, que cualquier
  integrante lee (RF-REG-03, Ajustes): lo que se garantiza es que la ausencia
  de una fila y la página «no disponible» no distinguen entre inexistente,
  apagada y prohibida. Que un ayudante no sepa qué módulo está apagado no es un
  secreto de seguridad; si la fundadora lo quiere privado del dueño, es otra
  función y un cambio de `GET /api/modulos`.
- Se descartó: devolver también las filas que faltan con su motivo; el texto ya
  resuelto (el idioma lo decide el cliente); y un POST (es una lectura).
- Se rompe si: alguien agrega un campo que diferencia los motivos. La prueba de
  igualdad byte a byte lo frena.
- Reversible hasta publicar la web; después solo se suma.

**D7. Talento y la web nueva no repiten el menú: comparten piezas, no datos.**
- Se decidió: Talento no cambia (lista en código, `Marco` de cabecera arriba,
  `paquetes/ui-web/src/Marco.tsx`). La web usa `MarcoConMenu` de «El tema…». La
  regla «siempre una sola marcada y una pantalla sin fila marca la cuenta» se
  prueba con el mismo subconjunto de casos para los dos marcos, en un archivo
  de casos nuevo que importan las pruebas de los dos, sin modificar las de
  Talento. Los casos de reparto («cuatro en la barra y «Más» con más de
  cuatro») son solo del marco con menú.
- Se descartó: una opción `lateral` dentro de `Marco`, porque cada cambio
  tocaría el Marco de Talento y «Talento no cambia»; y mover el menú de
  Talento al catálogo ahora, porque exige una columna de sistema y roles del
  equipo que no son permisos de negocio, sin beneficio hoy.
- Se rompe si: se arregla EX-26 en un marco y no en el otro. El subconjunto
  compartido lo detecta. Si un día se unifican, es un commit que solo ordena.
- Reversible: sí.

**D8. Una fila puede pedir varios permisos («alguno de») y puede no tener
módulo.** Esto cambia una palabra de la especificación: «el permiso que pide»
pasa a «los permisos que piden».
- Se decidió: la columna `permisos text[]` y `modulo_codigo` nulo. «Gastos y
  compras» sale con `tesoreria.anotar_gasto` o `tesoreria.ver_pagos` (plan de
  Gastos, que los siembra con su pantalla): el vendedor tiene el primero y no
  el segundo, el contador al revés. Con un solo permiso, uno de los dos se
  quedaría sin la fila. «Inicio» pedirá `ventas.vender` o
  `ventas.vender_por_monto`, que trae «Entró y salió». Una fila con `permisos`
  vacío es solo para algo que de verdad ve todo integrante: «Ajustes» es una
  (FA, 2026-12-20), porque el encargado, el vendedor y el contador ven los
  medios de cobro y solo el dueño los cambia; cada parte muestra lo que su rol
  puede y la puerta de cada operación decide.
- Se descartó: una columna `permiso_codigo` singular (excluye a uno de los
  dos); una tabla hija de permisos (otra tabla con su vigencia sin ganancia);
  y un módulo «base» que no se pueda apagar (aparecería en Ajustes como un
  interruptor falso).
- Se rompe si: aparece una fila que pide «todos de». Se suma una columna
  `exige_todos`, que es agregar.
- Reversible: sí.

**D9. El menú vive solo en la memoria de la pestaña, indexado por persona y
negocio.**
- Se decidió: sin IndexedDB ni almacenamiento local. El negocio es el de la
  sesión (arriba): una pestaña cuyo negocio ya no es el activo recibe 409
  `otro_negocio_activo` en `GET /api/menu`, vacía su menú, no dibuja filas del
  otro negocio y ofrece seguir en el que corresponde; la otra sigue normal. El
  menú guardado y el pedido compartido se indexan por `cuentaId` y `negocioId`
  y se vacían como dice la fila 14. Sin red (estado 0) o con un 5xx, y solo de
  esa misma clave, se sigue mostrando el último con un aviso; sin menú, «sin
  red» con «Reintentar». Si la sesión venció (T28 de «Entrar con Google»), no
  se muestra nada.
- Se descartó: guardarlo en el aparato (la computadora del local la usa toda
  la tienda y el menú dice qué rol tiene cada quien) y que cada pestaña elija su
  negocio (lo descartó «Entrar con Google»).
- Se rompe si: la persona abre la web sin red, o cambia de negocio sin red. Ve
  «sin red», no un menú viejo de otra cuenta ni de otro negocio.
- Reversible: sí.

**D10. La barra de abajo, la cuenta y el corte con el lateral.**
- Se decidió: la cuenta es siempre el último lugar de la barra, como en
  Talento, y una pantalla sin fila deja marcada la cuenta (fila 1 cambia EX-26
  y «El tema…»). Hasta seis lugares a 375 px (cuatro filas, «Más» y la cuenta),
  con los nombres enteros en hasta dos renglones (fila 11). El corte entre
  barra y lateral es el de D9 de «El tema…» (barra bajo `tablet`, lateral desde
  `desktop`); lo que ese plan decida para el tramo entre `desktop` y `wide`
  (si hay una forma recogida con `size.sidebar-collapsed`) vale aquí, y se
  prueba un ancho de 1024 px (menú al costado, una sola marcada, sin
  desbordar). La maqueta usa 45 rem (el contenedor), no 40, y se pone al día.
- Se descartó: copiar la maqueta, que muestra «Más» siempre que Ajustes no
  cabe en los cuatro y no tiene cuenta; y recortar los nombres con «…», que
  esconde el nombre que la persona tiene que reconocer.
- Se rompe si: con seis lugares el nombre de una fila de fábrica no cabe en
  dos renglones. La prueba lo mide y falla si algún texto termina en «…» o se
  sale; en ese caso la cuenta pasa a «Más».
- Reversible: sí, es solo diseño. Conviene que quien aprueba lo confirme.

**D11. «Inicio» es la primera fila de trabajo.**
- Se decidió: la página «no disponible» y la redirección de `/` (tras elegir
  negocio) llevan a la primera fila de trabajo del menú (la primera que no es
  del pie). Ningún `if` por el código `inicio` ni por el de Ajustes: la fila
  de Ajustes es «la primera fila del pie», que la web no nombra.
- Se descartó: fijar el código en la web (VF-01, VF-07) y un campo `es_inicio`
  en el catálogo (otra columna para un caso que hoy el orden resuelve).
- Se rompe si: el primero de un rol no es «Inicio»; un ayudante sin ese
  permiso aterriza en Gastos. Es lo correcto: la primera pantalla que usted
  puede ver.
- Reversible: sí.

**D12. RNF-POR-01 se prueba en Chromium y Edge se comprueba a mano.**
- Se decidió: Playwright corre en Chromium (`devices["Desktop Chrome"]`), motor
  común de Chrome y Edge, y la comprobación en Edge queda escrita en «Cómo se
  comprobó». Hoy ningún `playwright.config.ts` del repositorio corre Edge y
  `cimientos.yml` instala solo Chromium.
- Se descartó: un proyecto `channel: "msedge"` con `playwright install msedge`
  en `.github/workflows/cimientos.yml`: es correcto, pero toca `.github/` y lo
  aprueba un administrador; si quien aprueba lo prefiere, es una fila más en S1.
- Se rompe si: Edge difiere de Chromium en algo del marco (un foco, una
  barra). La comprobación a mano lo ve antes de abrir la web.
- Reversible: sí.

### Lo que la especificación pide distinto de lo que se puede construir

Todo esto se ajusta en la especificación en la misma solicitud y queda en su
«Aclaraciones» como «a confirmar por quien apruebe».

1. **«Terminado cuando» primero y cuarto con filas reales.** Piden ver «Inicio»
   y «Gastos y compras», y ninguna de las dos pantallas existe, ni sus filas
   (las siembra cada una con su pantalla, arriba). Esta función se comprueba con
   las filas y pantallas de ensayo (fila 20); la comprobación con filas reales se
   cierra en la última de las tres solicitudes que siembran `inicio`, `ajustes`
   y `gastos_y_compras`. Sembrar `inicio` y `ajustes` aquí no ayuda: la web
   todavía no las trae y no se dibujarían.
2. **El permiso es plural** (D8).
3. **«Cada pestaña lleva su propio negocio»** pasa a «el negocio es el de la
   sesión; otra pestaña con otro negocio recibe 409 y se le ofrece seguir en el
   que corresponde» (arriba y D9). Se suma RNF-SEG-01 a «Cumple».
4. **«Lleva a Inicio»** pasa a «lleva a la primera fila de trabajo de la
   persona» (D11; en el primer corte, Inicio para quien la ve).
5. **El menú vacío para la dueña.** «Pídale a la dueña que le dé acceso» no le
   sirve a quien ya es la dueña y lo apagó todo. Son dos textos, según la
   persona vea o no alguna fila del pie (fila 18). La redacción exacta es de la
   skill `textos` (EX-02).
6. **El logo del negocio** no existe donde guardarlo (no hay columna de logo en
   `nucleo`). El marco usa las iniciales del negocio (`Iniciales`) hasta que
   haya una función de marca del negocio.
7. **EX-22, «cuando el plan trae la versión completa, esa ocupa la fila de la
   sencilla»:** no se puede expresar hoy. «Entró y salió» (su entrega 4) lo
   necesitará; se resolverá con una columna nula `reemplaza_a` cuando exista la
   primera pareja. No se hace aquí.
8. **«La caja no se usa en el navegador del celular»** (caso de RNF-POR-02) es
   de la pantalla de la caja. Esta función no puede probarlo y no lo prueba:
   aquí RNF-POR-02 cubre solo el menú en la barra de abajo a 375 px.
9. **RF-PLA-01** se comprueba hoy por ausencia de dependencia (el menú no lee
   ni nombra el régimen ni el plan); el caso «pasa de sin RUC al Nuevo RUS»
   espera a T4 de «Dar acceso por invitación» y al paso 12 («En qué base vive»).

## Pruebas

Se escriben antes del código, cada `it("CÓDIGO: …")` con su código. Donde dice
PGlite, es la base de pruebas del ERP, `baseMigrada("gestion")`: sin ese nombre se
arma la pública, que no tiene el menú. Los casos con permisos usan filas de ensayo con permisos que existen hoy
(`configuracion.modulos`, `identidad.invitar`...); los de `tesoreria.anotar_gasto` y
`tesoreria.ver_pagos` pasan a la solicitud que trae esos permisos.

**S1, primero (deben fallar por lo que falta).**

| Código | Caso | Con qué |
|---|---|---|
| RNF-CFG-01 | La tabla es de clase `catalogo`, sin `tenant_id`, con `preparar_tabla` aplicado; la migración de esta función no inserta ninguna fila en `configuracion.fila_del_menu` (se revisa el texto de la migración). Una fila de ensayo que inserta la prueba aparece sin tocar código | PGlite, `paquetes/base/pruebas/` |
| RNF-CFG-01 | Dos filas con el mismo `codigo` y distinta fecha: rige la última; una fila inactiva la quita | PGlite |
| RNF-CFG-01 | Un `update` de `codigo`, `permisos` o `modulo_codigo` de una fila falla (disparador `inmutable`); agregar otra con más `vigente_desde` sí funciona | PGlite |
| RNF-CFG-01 | Toda `clave_de_texto` de una fila existe en `menu.json`; los permisos tienen la forma `modulo.concepto`, sin repetidos | PGlite y vitest |
| RF-REG-03 | Con tesorería apagada, la fila de ese módulo no sale y la que no tiene módulo sí; al encenderla vuelve igual | PGlite |
| RF-REG-03 | Un módulo que el plan nunca trajo no sale; un negocio sin sembrar ve el menú como nacerá | PGlite |
| RF-REG-03 | Coddvisor suma un módulo al plan: el negocio de antes no cambia | PGlite |
| RF-NEG-05 | Sin negocio abierto, con solo la persona abierta y con la membresía suspendida, las dos funciones fallan con CV090 y no devuelven ni las filas sin módulo ni las de permisos vacíos | PGlite |
| RF-NEG-05 | Con roles reales (dueño, encargado, vendedor, contador), cada uno ve solo las filas con alguno de sus permisos; un integrante con rol sin permisos de trabajo recibe `filas` sin ninguna fila de trabajo (y sin la que pide un permiso que no tiene) | PGlite |
| RF-NEG-05 | «Alguno de»: la fila con dos permisos sale para quien tiene cualquiera de los dos y no para quien no tiene ninguno | PGlite |
| RF-NEG-05 | Se le quita el rol a la persona: la fila desaparece en el siguiente pedido. Con el permiso solo en un local, la fila sale (cualquier local); sin el permiso en ningún local, no sale | PGlite |
| RF-NEG-05 | Para cada fila de fábrica (y de ensayo), todo permiso de `permisos` existe en `identidad.permiso` activo y lo tiene algún rol activo en `permiso_de_rol`; el dueño ve toda fila de trabajo cuyo módulo está encendido | PGlite |
| RF-NEG-05 | El barrido de salida del ERP recorre todo lo que la aplicación alcanza, y llama a las dos funciones con `text[]` nulo y con filas de ensayo: con A abierto no sale nada de B | `salida-aislamiento-gestion.test.ts` |
| RF-PLA-01 | Cambiar el plan (`configuracion.plan_del_negocio`) o apagar y encender un módulo no cambia nada que dependa del régimen; las funciones no leen ninguna tabla de situación ni `nucleo.empresa` | PGlite |
| RF-PLA-01 | Ni `configuracion.filas_del_menu` ni `identidad.menu_de_la_persona` ni `rutas-de-menu.ts` nombran el régimen ni el plan por su nombre | revisión de texto |
| RF-PLA-01 | Un negocio que pasa de sin RUC al Nuevo RUS (en el ERP, la situación nueva llega con la ficha) recibe el mismo menú y el mismo plan. **Espera a T4 de «Dar acceso por invitación» y al paso 12** | PGlite |
| RNF-POR-03 | La misma puerta, con otra lista de pantallas (la de la app que vendrá), devuelve otras filas: el catálogo no depende de la web | PGlite |
| EX-22 | Con los datos de fábrica y los de ensayo: no hay dos filas activas con el mismo `clave_de_texto` ni dos con el mismo `codigo` vigente | PGlite |
| EX-05 | Con cada rol y con el plan de fábrica, el menú de cada rol no pasa de nueve filas de trabajo (EX-25; hoy no hay grupos, con grupos será por grupo). Se vuelve a correr con las filas reales de cada función | PGlite |
| RNF-CFG-01 | Toda fila la declara un `registro.ts` y viceversa; las tablas ajenas donde un módulo inserta son solo las cinco permitidas. Una pareja buena y una rota, de ensayo | `herramientas/menu-de-fabrica.test.ts`, `fronteras-de-modulos.test.ts` |

**La ruta `GET /api/menu`, con el servidor y PGlite.**

| Código | Caso |
|---|---|
| RF-NEG-05 | Sin sesión, 401 y sin datos; con la membresía suspendida, 404; sin negocio activo y con encabezado de negocio, 409; sin encabezados, 400 |
| RF-NEG-05 | Inexistente, apagada y sin permiso dan la misma respuesta, byte a byte |
| RNF-POR-03 | Más de 100 pantallas o un código mal formado, 400 sin 500; los códigos desconocidos se ignoran; sin parámetro, 200 con `filas: []` |
| RF-NEG-05 | Pestaña de otro negocio o de otra persona, 409 y sin filas |
| RNF-CFG-01 | `cache-control: private, no-store` en el 200 y en cada error (400, 401, 404, 409) |
| RF-NEG-05 | La respuesta no lleva permisos, módulos, correos ni nada de otro negocio: dos negocios con el mismo catálogo y distintos módulos, cada uno ve el suyo |
| RF-NEG-05 | El recorrido de `servidor-del-sistema.test.ts` pasa con la ruta nueva (200 con el acceso, sin 2xx sin él); el servidor de Talento responde 404 en `/api/menu` |

**Los componentes, con vitest y Playwright contra las historias.**

| Código | Caso | Con qué |
|---|---|---|
| EX-26 | `repartirEnLaBarra`: con 3 filas, todas abajo y sin «Más»; con 4, igual; con 5, cuatro y «Más»; con más de cuatro y `esta_en_la_barra` en más de cuatro filas, entran las cuatro primeras; con menos, se completan con las siguientes de trabajo; si la marcada está en «Más», se marca «Más»; una pantalla sin fila marca la cuenta; siempre una sola marcada | vitest, función pura |
| EX-26 | Un subconjunto común (una sola marcada, la cuenta marcada cuando la pantalla no tiene fila, 48 px, `aria-current`) corre contra `Marco` (Talento) y `MarcoConMenu`; los casos de «Más» y del tope de cuatro son solo de `MarcoConMenu` | vitest, archivo de casos nuevo |
| EX-05 | El lateral no tiene segundo nivel: ninguna fila lleva hijos | componente |
| RNF-POR-01 | A 1280 px y a 1024 px: menú a la izquierda, el negocio arriba, Ajustes al pie, la fila marcada y sin desbordar | Playwright en Chromium (D12) |
| RNF-POR-02 | A 375 px: el menú baja a la barra; con 5 filas aparece «Más» y con 4 no; la cuenta queda marcada en una pantalla sin fila; ningún texto de la barra termina en «…» ni se sale | Playwright, captura a 375 px en claro y oscuro |
| EX-17 | Sin colores, tamaños ni tiempos escritos a mano (VF-03, VF-06); el lateral usa `size.sidebar` y la barra `size.tabbar` | guardia de `pnpm verificar` |
| EX-17 | En claro y en oscuro, cada par de colores llega a AA | Playwright con axe |
| EX-18 | Cada fila y cada lugar de la barra miden 48 px o más; foco visible; se recorre con Tab; `aria-current` en uno solo; el panel de «Más» y el de la cuenta quedan dentro de la ventana a 375, 1024 y 1280 px (`Menu alinear`) | Playwright con axe |
| RNF-CFG-01 | Un código de ícono desconocido muestra el ícono neutro y no rompe el marco; una clave de texto desconocida no dibuja la fila ni lo rompe | componente |

**S2, la web.**

| Código | Caso | Con qué |
|---|---|---|
| RNF-CFG-01 | Toda ruta declara su `pantalla` (o `null`); ninguna es `/inicio` ni `/pronto` | vitest sobre el árbol de rutas |
| RNF-CFG-01 | Ningún archivo de `ui-web` ni de la raíz de la web nombra un código de fila | guardia de texto |
| RF-NEG-05 | Un ayudante sin ningún permiso de trabajo ve el marco, su cuenta marcada y el mensaje de «nada para ver aquí»; con alguna fila del pie, el mensaje ofrece ir a ella | Playwright |
| RF-REG-03 | Un negocio que apagó el módulo: la fila no sale y su dirección escrita a mano lleva a «no disponible» | Playwright |
| RNF-POR-03 | Una fila cuya pantalla la web no trae no se dibuja; su dirección dice «no disponible» | Playwright con filas de ensayo |
| EX-22 | Inexistente, apagada y prohibida dan la misma página; el título de la pantalla y de la pestaña es el nombre de su fila (`h1` y `document.title` iguales a `texto(fila.clave)`); esta prueba por fila entra a la plantilla de la solicitud de cada pantalla nueva | Playwright |
| EX-26 | Una sola marcada al pasar por cada pantalla, a 375 y a 1280 px | Playwright |
| RF-NEG-05 | Se cambia el permiso con la web abierta: la siguiente operación responde 403, se vuelve a pedir el menú, la fila desaparece, un aviso fijo lo explica y lleva a la primera fila | Playwright |
| RF-NEG-05 | Se pide el menú al cargar, al cambiar de fila, al volver a la pestaña y tras el 403; dos disparadores a la vez hacen un solo pedido; un 404 del propio menú no genera un segundo pedido | vitest |
| RF-NEG-05 | Estados del menú: un 200 que no es JSON es error y no menú vacío; mientras carga no se ve ni el vacío ni «no disponible»; revalidar al cambiar de fila no vuelve a mostrar «Cargando» | vitest y Playwright |
| RNF-SEG-01 | La pestaña cuyo negocio no es el activo recibe 409 del menú, no dibuja filas y ofrece cambiar; la otra sigue normal; una respuesta con `negocioId` distinto del de la pestaña se descarta; el menú se vacía al salir, al cambiar de negocio o de persona y ante 401, 404 o 409; cambiar de negocio sin red no muestra el menú del anterior | vitest y Playwright (T27) |
| RF-NEG-05 | Sin red: con menú se conserva el último con aviso; sin menú, «sin red» con «Reintentar» y nada se pierde. Con error 5xx, «con error» | Playwright |
| RNF-POR-01 | Un correo sin acceso (T24) no recibe ningún menú | Playwright |
| RF-PLA-01 | Un negocio pasa al Nuevo RUS con la web abierta: sigue entrando y el menú es el mismo. **Espera a T4 de «Dar acceso por invitación» y al paso 12** | Playwright con base de ensayo |
| RNF-POR-03 | Las pruebas de la web salen en el informe por ola. Si T31 de «Entrar con Google» ya está unida cuando S2 se una, S2 suma sus rutas y su marco a la medición de peso | `pnpm verificar` |

Con las filas de ensayo se cubren todos los casos de «Terminado cuando»; el
primero y el cuarto con filas reales se comprueban como dice el punto 1 de «Lo
que la especificación pide distinto».

## Riesgos

- **Dos personas o dos pestañas a la vez.** El negocio es el de la sesión: la
  pestaña que tiene otro recibe 409, vacía su menú y ofrece cambiar (T27); no se
  mezclan menús. Dos pestañas del mismo negocio se corrigen solas al volver a
  pedir. La lectura es de solo lectura: no hay carrera de escritura ni hace
  falta PostgreSQL real, alcanza PGlite. Dos disparadores a la vez se juntan
  en un solo pedido. Entre la comprobación de la pestaña y la lectura el
  negocio de la sesión puede cambiar: la web descarta la respuesta si su
  `negocioId` no es el de la pestaña.
- **El permiso cambia con la web abierta.** El menú es una cortesía; la puerta
  de cada operación decide. La web se entera en la siguiente operación (403
  `sin_permiso`), vuelve a pedir el menú y, si su pantalla ya no está, lo
  explica y lleva a la primera fila. Quedan los segundos entre el cambio y esa
  operación, en que la persona puede ver una fila que ya no abre (dirá que no
  tiene el permiso al usarla); y las filas que piden el permiso «en todo el
  negocio» pueden salir a quien lo tiene solo en un local (D3). Si el rol se cambió
  en el registro, a esos segundos se suma el plazo de la ficha.
- **Sin internet o con el servidor caído.** Con menú ya cargado de esa misma
  persona y negocio se sigue mostrando con un aviso; sin él, estado «sin red»
  con «Reintentar». Con un 5xx, «con error». Esta función no guarda nada: no
  se pierde ningún dato, y los borradores de T29 siguen cifrados donde
  estaban. La web de la ola 1 no trabaja sin conexión por diseño (RNF-POR-03):
  si pasan tres días sin red, no hay menú que servir y, al volver, se vuelve a
  pedir.
- **Una dueña que nunca usó un programa de gestión.** El menú tiene pocas
  entradas (EX-05), cada pantalla un solo nombre (EX-22) y siempre marca dónde
  está (EX-26). Con el menú vacío, un mensaje que dice qué hacer (y distinto
  si ella misma puede ir a la fila del pie). «No disponible» no dice cuál de
  tres cosas fue, pero siempre la lleva a algo donde puede trabajar.
- **Fugas entre negocios y de datos personales.** La función corre con el
  negocio abierto por el portero y falla sin él (CV090); no devuelve nada de
  otro negocio. La respuesta no lleva nombres, correos ni cifras; ignora
  códigos desconocidos; la lista de entrada se limita a 100 y se valida. El
  menú no se guarda en el aparato. Lo que sí revela es que existe una fila a
  quien la ve, que es lo esperado, y el estado de los módulos, que ya es
  público para el integrante por `GET /api/modulos` (D6). Una fila con
  `permisos` vacío la ve todo integrante: por eso la columna no tiene valor por
  omisión. Pasa por revisión de privacidad.
- **Cien mil negocios, un segundo país, un millón de filas.** Una lectura de
  catálogo de decenas de filas, la lectura de módulos del negocio y una
  pregunta de permiso por fila. La tabla crece con las pantallas, no con los
  negocios, y la lista de entrada tiene tope. El pedido por cada cambio de fila
  y cada vuelta a la pestaña es el que más carga puede sumar: lo acota la junta
  de pedidos del cliente y el tope por minuto de la fila 19. **El servidor del
  sistema no tiene hoy freno por IP ni por persona** (los frenos que hay son de
  Talento y de Better Auth); si la carga lo pide, es una fila más de S1 con su
  tope como dato. El menú es igual en todo país; si una fila depende del país,
  se suma `pais_codigo` nulo.
- **Versión de la web y de la base distintas.** Cubierto por D4 y D5.
- **Calendario.** Las filas de UI de S1 esperan a «El tema…» (0 de 41), las de
  S2 a T27 de «Entrar con Google» (T22 a T24 y T27 sin hacer), y las filas
  reales llegan con las funciones que siembran `inicio`, `ajustes` y
  `gastos_y_compras`. Si alguna se atrasa, esta función se comprueba solo con
  las filas y pantallas de ensayo. La base (filas 2 a 5) se puede adelantar, y
  también la ruta si trae el cambio de las pruebas del servidor («En qué base
  vive»). Con el recuento de las filas, salen unas 50 a 55 tareas de unos 30
  minutos; `/tareas` fija la cifra.

### Lo que no se sabe y cómo se averigua

1. **Si seis lugares en la barra se leen bien a 375 px.** La medición de la
   fila 11 lo dice; si no, la cuenta pasa a «Más» (D10).
2. **El siguiente código `CV` libre** (no hay un registro único): una búsqueda
   al escribir la migración.
3. **Qué ayudante de PGlite exporta `paquetes/base` a `aplicaciones/web`** para
   el ensayo: hoy es `@coddvisor/base/pruebas` (`baseMigrada("gestion")`); el ensayo de
   T23 además necesita el apoyo del servidor del sistema
   (`aplicaciones/servidor/pruebas/sistema-apoyo.ts`), tarea de T23.
4. **Si las pruebas de `aplicaciones/web` entran solas al informe por ola.** Se
   mira al terminar T22 cómo entra Talento en `herramientas/pruebas-corridas.ts`.
5. **Qué íconos de `lucide` caben en la licencia** para inicio, bolsa, ajustes,
   más y sin red: se mira al hacer la fila 12.
6. **Si «El tema…» corrige T16 y D9 para que la cuenta se marque** o si esta
   función le suma el cambio: se decide en la solicitud de corrección de ese
   plan (arriba, punto 5).

## Qué no cambia

- El `Marco` de Talento y su menú (`aplicaciones/talento/src/menu.ts`,
  `paquetes/ui-web/src/Marco.tsx`): sin cambios, y sus pruebas pasan sin
  tocarlas.
- `sistema/` y la página de espera de app.coddvisor.com, y las direcciones que
  ya redirige el Worker (`/inicio`, `/pronto`).
- La entrada, `aplicaciones/web` (T22), la invitación y la publicación.
- Las puertas existentes de `configuracion` (`modulos_del_negocio`,
  `anotar_modulo`, `sembrar_modulos`) y de `identidad`.
- La tabla de dependencias de `05-modulos.md`: ningún módulo pasa a usar a otro
  (`identidad` ya usa a `configuracion`).
- Los permisos: no se crea ninguno. Las filas apuntan a los que ya existen o a
  los que traerá cada función.
- El régimen: ni el menú ni la web lo leen (RF-PLA-01).
- Ninguna pantalla de trabajo, ninguna fila de fábrica, la caja en el celular,
  vender sin conexión, ni Ajustes.
- Las correcciones a los cinco planes vecinos **no van aquí**: cada una va en su
  propia solicitud, en modo cambio, antes del código que las toque.

## Skills y revisores

- **Skills de la implementación:** `modulo`, `base-de-datos`, `personalizacion`,
  `ruta-de-api`, `pantalla`, `sistema-de-diseno`, `design-taste-frontend` y
  `textos`. `sin-conexion` solo para decir que nada baja al teléfono.
- **`/revision-adversaria`: sí**, al cerrar S1 y de nuevo al cerrar S2: hay una
  migración, permisos, la frontera entre negocios y una puerta que otros usan.
  Debe buscar sobre todo cualquier camino por el que el menú dé una pista de lo
  que la persona no puede ver, y el desacuerdo entre el menú y las puertas.
  Revisores: `revisor-de-base`, `revisor-privacidad`,
  `revisor-estados-imposibles`, `revisor-reglas-del-proyecto` y
  `revisor-de-pantallas`; `revisor-concurrencia` solo para confirmar que la
  lectura no necesita candados; y el `verificador`.
- **Antes del código:** «Plan antes del código» (este plan, y su
  especificación aprobada, unidos a `main`). Cada solicitud de código lleva la
  línea `Plan: arquitectura/funciones/2026-12-11-la-web-arranca`.
