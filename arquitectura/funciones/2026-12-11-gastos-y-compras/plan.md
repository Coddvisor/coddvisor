# Gastos y compras

Autor: FE
Fecha: 2026-12-11
Aprobó: FA, 2026-12-20

Lo armó el subagente `arquitecto` con la especificación aprobada, las bases,
las skills del tema y el código de hoy. La guía de cómo se ve y qué dice es el
prototipo que eligió FE, en `prototipos/gastos/`
(https://claude.ai/artifact/Sdbec7hvb66yH9DLwkSBwS), hecho con las piezas de la
maqueta del Básico sin RUC.

## Antes de empezar

- **La entrada nueva de app.coddvisor.com unida a `main`.** La construye la función de la entrada nueva de app.coddvisor.com (Google, y después correo y clave), que prepara otra sesión del equipo; su plan todavía no está en `main`:
  crea `aplicaciones/web`, la sesión con la identidad del monorepo y el camino
  para publicar al unir.
- **«La web arranca» unida a `main`** (`../2026-12-11-la-web-arranca/`): el
  marco con su menú y el menú como dato. El régimen no decide el menú
  (RF-PLA-01): la fila de Gastos sale por su módulo y sus permisos.
- **La base del ERP, `coddvisor-gestion`,** para que las tiendas lo usen. La crea
  un administrador en el paso 11 de `../../propuestas/bases-por-producto.md`.
  Construir y probar no la espera. (Cambio del 22-dic-2026: antes decía la base de
  la ronda R9 de Talento, que FE eligió cuando había una sola.)
- **Los medios de cobro unidos a `main`.** Los especifica otra sesión
  (`2026-12-11-medios-de-cobro`), y Gastos usa su puerta, sin hacer su propia
  tabla (decisión D9). Mientras tanto avanzan T1 a T11, T21 y T25 a T28.
- **El contador asesor** firma la constancia de las cuentas mínimas antes de
  unir T6 (RNF-CFG-02).

## En qué base vive

Todo lo de esta función es del ERP y vive en `coddvisor-gestion`. Las cuentas, los
negocios y los accesos viven en la otra base, la pública
`coddvisor-talento-comunidad`, que es el registro. (Cambio del 22-dic-2026, paso 8
de `../../propuestas/bases-por-producto.md`: antes este plan suponía una sola.)

| Qué | Base | Carpeta de `paquetes/base/` |
|---|---|---|
| Las tablas y las puertas de `contabilidad`, `terceros` y `tesoreria` (`…_contabilidad_basica.sql`, `…_terceros.sql`, `…_tesoreria_pagos.sql` y `…_tesoreria_repetidos.sql`) | La del ERP | `migraciones-gestion/` |
| `nucleo.rol_de_puertas` con los roles de contabilidad y terceros | La del ERP. Cada base tiene la suya (BD-14) | `migraciones-gestion/`, nunca una común. Los dos roles se suman a `ROLES` de `paquetes/base/destinos.ts`, como roles del ERP, y a la regla 6 de BD-15. Son los primeros roles que son solo del ERP: la prueba de `deriva.test.ts` que compara las dos versiones pasa a mirar solo los esquemas que comparten |
| Lo que las puertas de tesorería necesitan leer de las cuentas y del país: la zona de la sede (`nucleo.establecimiento`) y la moneda y el primer día de la semana (`nucleo.parametro_vigente`) | Las dos: ese rol está en las dos, y un permiso dado en una sola la hace distinta de la otra | `migraciones-comun/`, antes de la migración que lo usa |
| Los seis permisos | Las dos: el registro los lee para dar accesos | `migraciones-comun/`. Escritos en `migraciones-gestion/` son una falta |
| La puerta de identidad con los nombres de los integrantes | La del ERP: la usan tesorería y, después, la constancia (T20 de «La semana del negocio») | `migraciones-gestion/`, y se suma a `FUNCIONES` de `destinos.ts` y a la regla 6 de BD-15 como del ERP |
| Las categorías, las cuentas y las reglas de asiento del Perú | La del ERP | Semilla: `paquetes/paises/pe/semillas-de-gestion.ts` |
| La moneda de curso legal y el primer día de la semana | Las dos: son parámetros del país (`nucleo.parametro_legal`) | Semilla: `sembrarComunPeru`, en `paquetes/paises/pe/semillas.ts` |
| La fila `gastos_y_compras` del menú | La del ERP, junto con el catálogo del menú | `migraciones-gestion/`, donde nace ese catálogo con la T5 de «La web arranca» |

`tesoreria.operacion` ya existe, desde los medios de cobro. Es una de las 9 tablas
que hasta el paso 11 no cambian de forma: esta función la usa como está.

**Ninguna operación cruza las dos bases.** El pago, su proveedor, su nota y su
asiento viven en la del ERP: `registrar_pago` y `anular_pago` siguen siendo una
sola transacción. Los nombres de los integrantes salen de la copia que trae la
ficha (paso 12), que tiene que incluirlos; en las pruebas están en la misma base.

**Qué espera.** Las tareas que crean tablas esperaban a que una migración pudiera
decir su base (paso 7), y eso ya está hecho. Ninguna espera a la ficha para
construirse. Las rutas se prueban sobre la base de pruebas del ERP, donde ya corren las
pruebas del servidor del sistema (solicitud 690, 23-dic-2026).

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| Páginas de `tesoreria`, `contabilidad` y `terceros`. En 05, la fila de tesorería pasa a «nucleo, identidad, terceros, contabilidad»: pregunta el permiso y el nombre de quien anotó | `arquitectura/modulos/`, `arquitectura/bases/05-modulos.md` | RF-CAJ-08, RF-CON-01, RNF-PRI-01 |
| Prueba de fronteras de la base: compara la tabla de 05 con quién ejecuta las puertas de cada esquema y con las claves foráneas entre esquemas. Hoy solo se revisa TypeScript | `paquetes/base/pruebas/fronteras-de-modulos.test.ts` | RF-CON-01 |
| **Contabilidad básica.** Libros `contabilidad.asiento` (un asiento por hecho, `revierte_a_id` único) y `contabilidad.linea_de_asiento` (un solo lado mayor que cero). Catálogos por país y con vigencia: `cuenta`, `cuenta_por_clave` y `regla_de_asiento`. Un disparador diferido exige que cada asiento cuadre | migración `…_contabilidad_basica.sql`, `modulos/contabilidad/` | RF-CON-01, RNF-INT-01, RNF-INT-03 |
| La versión del ERP de `nucleo.rol_de_puertas` (con `-- reemplaza:`), para que conozca los roles de puertas de contabilidad, terceros y tesorería | la migración de la contabilidad básica | RF-CON-01 |
| Puertas `contabilidad.contabilizar` y `contabilidad.revertir`, que se pueden repetir sin daño. Solo las ejecuta el rol de puertas de tesorería, nunca la aplicación | la misma migración | RF-CON-01, RNF-DIS-02 |
| **`terceros` mínimo.** `terceros.tercero` (custodia): el nombre `[personal]`, su forma para comparar y `olvidado_en`. Puertas para anotar un proveedor, sugerir hasta 10 nombres y dar nombres por id | `modulos/terceros/`, migración `…_terceros.sql` | RNF-PRI-01 |
| **Los pagos en `tesoreria`.**<br>• `operacion` ya existe, de los medios de cobro, y se usa como está.<br>• `nota` (custodia): la nota, lo especificado en «Otros» y el motivo de una anulación, que pueden traer un nombre.<br>• Catálogo `categoria_de_fabrica` (país, rubro o todos, tipo, orden, vigencia) y `categoria_de_pago` (custodia) con las del negocio.<br>• Libro `pago`: tipo, sede, fecha del pago, importe y moneda, categoría, medio, y el nombre y el destino del medio congelados.<br>• Libro `anulacion_de_pago`, uno por pago.<br>• Índices que empiezan por `tenant_id` | migración `…_tesoreria_pagos.sql`, `modulos/tesoreria/` | RF-CAJ-08, RF-CAJ-10, RNF-PRI-01, RNF-INT-03, RNF-CFG-01 |
| Permisos como filas de identidad: `tesoreria.anotar_gasto` (dueño; encargado y vendedor, en su local), `anotar_compra` (dueño, encargado), `anular_pago` (dueño, encargado), `ver_pagos` (dueño; encargado, en su local; contador) y `manejar_repetidos` (dueño, encargado) y `anadir_categoria` (solo el dueño, como dice RF-CAJ-08). Se siembran con una migración de identidad, como sus demás permisos, hasta que exista el registro de permisos por módulo (`modulos/identidad.md`) | una migración común, aparte de la de los pagos | RF-NEG-05 |
| Puerta de lectura nueva en identidad: los nombres de los integrantes del negocio abierto, 50 como mucho, solo para el rol de tesorería. «La semana del negocio» le suma después el de la constancia | una migración de `migraciones-gestion/` | RF-NEG-05, RF-CAJ-08 |
| Puertas de los pagos:<br>• `registrar_pago`: el pago, su tercero, su nota y su asiento, juntos;<br>• `anular_pago`: la anulación y el asiento inverso;<br>• `pagos`: por cursor, de a 50, con el total;<br>• `pagado_en(desde, hasta)`: lo vigente por tipo, medio y categoría, y cuántos anulados;<br>• `pago(id)` y `opciones_para_pagar()` | migración `…_tesoreria_pagos.sql` | RF-CAJ-08, RF-CAJ-10, RF-CON-01, RF-NEG-05, RNF-INT-01, RNF-DIS-02 |
| **Lo que se repite.**<br>• `gasto_que_se_repite` (custodia).<br>• Libro `version_de_gasto_que_se_repite` (desde qué mes rige, día de 1 a 31, importe, categoría, medio y lo que fue).<br>• Libro `mes_de_gasto_que_se_repite` (mes, número, «pagado» o «no pagado» y el pago).<br>• Puertas `recordatorios`, `confirmar_mes`, `descartar_mes`, `cambiar_repetido` y `quitar_repetido` | migración `…_tesoreria_repetidos.sql` | RF-CAJ-09, RNF-DIS-02 |
| **Datos de fábrica del Perú**, que siembra el país (`paquetes/paises/pe/`) y no una migración. Cada uno lleva «por confirmar con el contador» donde corresponde:<br>• las categorías del rubro ropa y calzado: 7 de gasto (las de RF-CAJ-08) y 4 de compra;<br>• las cuentas mínimas, la regla de asiento de un pago y de su anulación;<br>• la moneda de curso legal y el primer día de la semana | `paquetes/paises/pe/` | RNF-CFG-01, RF-CON-01, RNF-INT-03 |
| Reglas puras: los cinco períodos, los errores en su orden, la categoría que se quita al cambiar el tipo, el medio de fábrica, la página donde cae un pago y el cálculo de lo que se repite | `modulos/tesoreria/dominio/` | RF-CAJ-08, RF-CAJ-09, EX-13 |
| Leer el monto escrito («35», «35.50», «S/ 35.50», «35,50», «1,234.50»), con los separadores del idioma | `paquetes/textos/` | EX-13, RNF-INT-03 |
| Contratos Zod. El importe viaja como texto, nunca como número | `modulos/tesoreria/contratos/` | RF-CAJ-08, RF-CAJ-09, RF-CAJ-10, RNF-INT-03 |
| Rutas Hono bajo `/api/tesoreria/`: opciones, proveedores, pagos (listar, cifras, ficha, registrar, anular), recordatorios y lo que se repite (ver «Las rutas») | `modulos/tesoreria/servidor/`, montadas en el servidor de la web | RF-CAJ-08, RF-CAJ-09, RF-CAJ-10, RF-NEG-05, RNF-DIS-02 |
| Componentes nuevos del catálogo, como en la maqueta: Tabla (EX-29), Píldoras, Fichas, cifra, campo de monto, de fecha y con sugerencias, mosaico, aviso flotante, ventana, pendiente y pantalla vacía. Antes se revisa si los de hoy ya cubren algo | `paquetes/ui-web/` | EX-14, EX-29, RNF-POR-03 |
| Textos `tesoreria` y `contabilidad` en es-PE, cada texto de la especificación con su clave | `paquetes/textos/` | RNF-CFG-01, EX-14 |
| Pantallas, como el prototipo elegido:<br>• `/gastos`: «Registrar gasto» y «Registrar compra», cada uno con su línea; los pagos pendientes arriba; el consejero al guardar; el período, las tres cifras y la tabla.<br>• `/gastos/nuevo/gasto` y `/gastos/nuevo/compra`: el formulario con el selector «Gasto» y «Compra» en lugar del título, los cuadros de categorías y todos los campos a la vista; con «Otros», el cursor va a escribir la categoría nueva (la dueña) o a «Especifique cuál» (el encargado y el ayudante).<br>• `/gastos/:id`: la ficha, con la ventana de anular.<br>• `/gastos/mensuales`: los pagos mensuales | `aplicaciones/web/` | RF-CAJ-08, RF-CAJ-09, RF-CAJ-10, RNF-POR-03, EX-14, EX-29 |
| El borrador del formulario, con su op_id, en el navegador. Sin red, «Guardar» lo dice | `aplicaciones/web/` | EX-12, RNF-DIS-02 |
| La fila `gastos_y_compras` del catálogo `configuracion.fila_del_menu` de «La web arranca», sembrada por una migración de esta función: `modulo_codigo` `tesoreria`; `permisos` `{tesoreria.anotar_gasto, tesoreria.ver_pagos}` (alguno de: el vendedor tiene el primero y el contador el segundo); su `clave_de_texto` en `menu.json`; ícono `bolsa`; `orden` 20, después de Inicio; no es del pie; `esta_en_la_barra` sí; nombrada en `menu: [...]` del `registro.ts` de tesorería. La ruta `/gastos` declara `pantalla: "gastos_y_compras"` y sus subrutas no tienen fila. No la trae el régimen: sale en todo negocio con tesorería encendida | `paquetes/base/migraciones-gestion/`, `modulos/tesoreria/registro.ts`, `aplicaciones/web/` | RNF-POR-03, RF-NEG-05 |

### Las rutas

Todas abren el negocio con el portero: el negocio activo sale de la sesión,
nunca del cuerpo. Los errores salen como problem+json con su clave de texto:

- 400 si no cumple el contrato;
- 403 si falta el permiso;
- 404 si el pago no existe, es de otro negocio o está fuera del alcance;
- 409 si llega el mismo op_id con otros datos;
- 503 si la base no responde.

| Ruta | Permiso |
|---|---|
| `GET /api/tesoreria/pagar/opciones` | anotar_gasto |
| `GET /api/tesoreria/proveedores?empieza=` | anotar_gasto |
| `POST /api/tesoreria/categorias` | anadir_categoria |
| `POST /api/tesoreria/pagos` | anotar_gasto o anotar_compra según el tipo, y manejar_repetidos si se repite |
| `POST /api/tesoreria/pagos/{id}/anulacion` | anular_pago |
| `GET /api/tesoreria/pagos`, `…/pagos/cifras`, `…/pagos/{id}` | ver_pagos, o solo lo suyo con anotar_gasto |
| `GET /api/tesoreria/recordatorios` | manejar_repetidos |
| `POST /api/tesoreria/repetidos/{id}/meses/{mes}/pagado` | manejar_repetidos y anotar_gasto |
| `POST /api/tesoreria/repetidos/{id}/meses/{mes}/no-pagado` | manejar_repetidos |
| `GET /api/tesoreria/repetidos`, `POST …/{id}/cambio`, `POST …/{id}/quitar` | manejar_repetidos |

Qué es libro: el pago, la anulación, la versión y el mes de lo que se repite,
el asiento y su línea. Nada baja al teléfono en esta entrega, pero el modelo
queda listo: los ids los crea el cliente y el pago tiene `unique (id)`.

## Decisiones

**D1. El pago vive en `tesoreria`.**
- Se decidió:
  - La tesorería es dueña de toda compra y todo gasto, en una sola tabla con su
    tipo: es plata que sale con motivo, junto a los medios y a la caja que
    vendrá.
  - `compras` nace con Productos (líneas por prenda, stock y costo) y le pide a
    la tesorería el pago de su compra, como ya dice 05.
- Se descartó:
  - las compras en `compras` y los gastos en `tesoreria`: dos tablas casi
    iguales, una lista que une dos módulos y una caja que tendría que leer
    compras, en círculo;
  - todo en `compras`: la caja no podría leerlo sin un círculo.
- Se rompe si: la tesorería empieza a leer `compras`, o una compra con líneas
  guarda su propio dinero en vez de pedirle el pago a la tesorería.

**D2. Anular sin editar el pago.**
- Se decidió:
  - El pago es un libro, sin columna `situacion`. La anulación es otro libro,
    una por pago, con su fecha, su motivo (en `nota`) y quién anuló.
  - Si tiene anulación, el pago está anulado. Las puertas de lectura lo
    entregan como una palabra: «registrado» o «anulado».
  - No se deshace: nada borra un libro.
  - BD-18 no cambia: pide `situacion` para el ciclo de vida de una fila que
    cambia, y aquí ninguna cambia.
- Se descartó: la situación y los datos de la anulación dentro del pago, como
  la maqueta. Obliga a editar la fila, y la base ya no podría impedir que cambie
  el monto.
- Se rompe si: alguien suma una columna que se edita al pago, o anular deja de
  tomar el candado del pago.

**D3. La contabilidad mínima nace aquí** (aclaración de FE del 11-dic-2026).
- Se decidió:
  - Un módulo `contabilidad` con dos libros, tres catálogos sembrados por el
    país y dos puertas. La tesorería las llama dentro de su misma transacción, y
    la contabilidad no llama a nadie.
  - Un hecho da un solo asiento, y un asiento se revierte una sola vez.
  - La regla de asiento es un dato por país, tipo de hecho y vigencia. Sus
    líneas salen de dos claves: el concepto (compra o gasto) y el destino del
    medio (caja, cuenta o aplicativo).
  - El hecho lleva su categoría, así una cuenta por categoría llega después
    como dato.
  - La base revisa que cuadre, con un disparador diferido.
  - El asiento inverso lleva la fecha de la anulación, que es lo usual. El
    reporte del negocio, en cambio, saca lo anulado del día del pago. Lo
    confirma el contador.
- Se descartó:
  - un evento después de guardar: rompe «juntos o nada»;
  - que la tesorería escriba las tablas contables: rompe la frontera;
  - calcular las líneas en TypeScript: la base no podría garantizar que
    cuadran.
- Se rompe si: una línea entra sin la puerta; una regla cambia sin fecha; se
  cargan cuentas sin la constancia del contador; o ventas, que necesitará base
  e IGV, fuerza esta firma en vez de traer una versión nueva.

**D4. Lo que se repite, sin confirmar dos veces el mismo mes.**
- Se decidió:
  - Nada se genera por adelantado. Los recordatorios los calculan las reglas
    puras con el hoy de la sede: el día de cada mes es el menor entre el día
    elegido y el último del mes.
  - Un mes está pendiente si su día ya llegó y no tiene una decisión.
  - Cada mes usa la versión que regía ese mes. Un cambio rige desde el mes
    actual si su recordatorio todavía no llegó; si no, desde el siguiente.
  - Confirmar anota el pago y el mes juntos, con un candado por negocio,
    repetido y mes. Si el mes ya se decidió, devuelve lo que ya se hizo.
  - Marcar «Pago mensual» al registrar deja ese mes pagado por ese gasto.
  - Anular el gasto de un recordatorio lo vuelve a recordar (`numero` lo
    permite sin cambiar la tabla). Lo decidió la sesión, porque un gasto
    anulado no está pagado.
- Se descartó:
  - un trabajo nocturno que cree los recordatorios: depende de un reloj y deja
    filas que nadie mira;
  - guardar el monto en el repetido y editarlo: pierde lo que regía antes.
- Se rompe si: el cálculo usa la zona del servidor y no la de la sede, o se
  confirma sin el candado.

**D5. El op_id.**
- Se decidió:
  - El cliente crea el op_id y el id del pago (UUIDv7) en el primer «Guardar»,
    y los guarda en el borrador. Todo reintento usa los mismos.
  - La puerta revisa el permiso, toma un candado por negocio y op_id, y busca
    en `operacion`:
    - con la misma huella, responde lo de la primera vez;
    - con otros datos, responde 409.
  - La huella es el sha256 de lo que no es personal.
  - Lo hecho y su operación van en la misma transacción.
  - Los candados se toman en un solo orden: op_id, pago o repetido, mes.
- Se descartó: el id del pago como único op_id, porque no cubre anular,
  confirmar ni cambiar.
- Se rompe si: el cliente crea un op_id por toque, la operación se anota en
  otra transacción o la huella llega a tener el nombre o lo que fue.

**D6. Las categorías son datos.**
- Se decidió:
  - Un catálogo de fábrica por país, y por rubro cuando el rubro llegue al
    monorepo, más las filas propias del negocio.
  - Una de fábrica se copia al negocio la primera vez que se paga con ella, así
    las nuevas de fábrica llegan a todos sin rellenar nada.
  - Desactivar es archivar la del negocio: no se ofrece más, y sus pagos la
    siguen nombrando.
  - Se empieza por el rubro ropa y calzado (aclaración de FE): mientras el
    monorepo no guarde el rubro, todo negocio del Perú recibe las de ese rubro.
    Las de otros rubros, como la bodega de la maqueta, entran como datos.
  - Añadir una categoría (aclaración de FE) escribe una fila propia en
    `categoria_de_pago`, con su nombre. El nombre no se repite en el negocio y
    el tipo, sin contar mayúsculas, tildes ni espacios: lo cuida un índice
    único sobre su forma para comparar. Añadir la misma dos veces con el mismo
    op_id deja una sola.
- Se descartó: copiar toda la plantilla al primer uso, porque las que se sumen
  después no llegarían a los negocios que ya existen.
- Se rompe si: una pantalla lee el catálogo de fábrica directo.

**D7. Lo personal, aparte** (RNF-PRI-01).
- Se decidió:
  - A quién se le pagó va en `terceros`, que se puede vaciar. Así también lo
    usan el proveedor de Productos y el cliente del fiado.
  - «¿Qué fue?» y el motivo van en `tesoreria.nota`.
  - Ningún libro tiene una columna `[personal]`, y una prueba lo revisa.
- Se descartó:
  - el nombre como texto dentro del pago, como la maqueta;
  - una tabla de nombres dentro de la tesorería: cuando llegue Productos habría
    dos listas de nombres que unir.
- Se rompe si: alguien suma texto libre a un libro.

**D8. La moneda.**
- Se decidió: la moneda de curso legal del país de la empresa, leída a la fecha
  del pago. El pago la guarda con sus decimales, y la base rechaza S/ 35.555.
- Se descartó por ahora: una columna de moneda en la empresa. Toca la apertura
  del negocio de identidad.
- Se rompe si: un negocio lleva sus cuentas en otra moneda.

**D9. Los medios de cobro, de su función** (respuesta de FE del 11-dic-2026).
- Se decidió:
  - Gastos espera a la función de los medios de cobro y usa su puerta.
  - Lo que espera de ella: cada medio con su id, nombre, destino (caja, cuenta o
    aplicativo), orden y si está prendido; los prendidos en su orden, y
    cualquier medio no eliminado por su id, también uno apagado.
  - El pago congela el nombre y el destino del medio.
- Se descartó: una tabla mínima de medios en Gastos, porque dos sesiones
  decidirían la misma tabla.
- Se rompe si: la función de medios guarda el destino con otros valores o borra
  un medio usado. Entonces este plan cambia antes de T12.

**D10. Quién ve qué.**
- Se decidió: las puertas de lectura aplican el alcance.
  - Con `ver_pagos` en todo el negocio (dueño y contador), todo.
  - En algunos locales (encargado), sus locales.
  - Sin `ver_pagos` (ayudante), solo lo que anotó.
  - Las cifras usan el mismo filtro que la tabla.
  - Lo que está fuera de su alcance responde 404.
  - El contador no ve los recordatorios. Lo decidió la sesión: no los confirma.
- Se descartó: otra política de seguridad por fila, porque BD-04 permite solo
  la de aislamiento.
- Se rompe si: una ruta lee la tabla sin la puerta.

**D11. La sede y el hoy.**
- Se decidió:
  - El pago lleva su sede.
  - El hoy, la fecha que todavía no llega y los períodos salen de la zona
    horaria de la sede. La base vuelve a revisar la fecha.
  - La hora de un pago se muestra solo si se anotó el mismo día. Uno de otro día
    muestra solo su día, sin el mediodía que inventa la maqueta. Lo decidió la
    sesión.
- Se rompe si: alguien compara contra la fecha del servidor.

**D12. Sin conexión, en esta entrega** (aclaración de FE).
- Se decidió:
  - El borrador, con su op_id, se guarda en el navegador y se borra al guardar
    o al salir de la cuenta.
  - Sin red, «Guardar» lo dice. No se envía solo cuando vuelve.
- Se rompe si: el borrador pierde el op_id, porque el reintento duplicaría el
  pago.

**D13. La lista por cursor.**
- Se decidió:
  - La lista va por cursor de fecha, momento de anotación e id, en los dos
    sentidos. El total es un conteo aparte, limitado al período.
  - Para abrir en la página donde cae un pago, se cuenta cuántos van antes. No
    se usa OFFSET.
- Se rompe si: alguien usa OFFSET en «Todo».

**D14. El diseño es el del prototipo elegido.**
- Se decidió: la pantalla se construye como el prototipo de
  `prototipos/gastos/` que eligió FE:
  - dos acciones sobre una sola lista;
  - un formulario con el selector «Gasto» y «Compra» en lugar del título,
    cuadros de categorías y todos los campos a la vista;
  - «Especifique cuál (opcional)» con «Otros»;
  - el consejero al guardar;
  - los textos formales de la especificación, cada uno con su clave en el
    catálogo.
  Las piezas que el catálogo no tiene (cuadros de categorías, pestañas de un
  formulario, la tarjeta del consejero, el pago pendiente) nacen en `ui-web`.
- Se descartó:
  - un solo botón con las dos listas mezcladas, porque confunde;
  - el monto primero con teclado, porque suma un paso para la categoría;
  - «Más datos» plegado, porque FE pidió todo a la vista.
- Se rompe si: la pantalla real se aparta del prototipo sin que el cambio pase
  primero por el prototipo y por la especificación.

**D15. Lo que cambia cada negocio.**
- Sí lo cambia:
  - las categorías, como datos; la pantalla llega con el panel de reglas;
  - los medios, en su función;
  - qué rol tiene cada permiso.
- No se vuelve configurable, porque es la lógica misma:
  - los dos tipos;
  - que un pago no se edite y que su anulación no se deshaga;
  - la forma del asiento;
  - el día 31 que pasa al último del mes;
  - lo mensual: otras frecuencias entran después como dato.
- Anular no es una traba (EX-27).

## Pruebas

Cada prueba nombra su código. «Base» quiere decir PGlite. Las carreras van en
PostgreSQL real con Testcontainers.

| Código o caso | Prueba | Nivel |
|---|---|---|
| RF-CAJ-08, el pasaje de S/ 15 por Yape | «queda con su categoría, su medio y su día, y `pagado_en` resta S/ 15 de Yape» | Base |
| RF-CAJ-08, sin monto o sin categoría | 400 del contrato; «Ingrese el monto…» y «Seleccione una categoría.» | Contrato, reglas y web |
| RF-CAJ-08, anulado | «deja de contar y los dos registros quedan, con autor y motivo» | Base y ruta |
| RF-CAJ-08, la categoría nueva | «una categoría puesta como dato sale en el siguiente pago» | Base |
| RF-CAJ-08, el asiento | «si el asiento falla, no queda ni el gasto ni nada» | Base |
| RF-CAJ-08, la caja abierta, cerrada o apagada, y sin conexión | Nombrados para la función de la caja y para la sincronización | — |
| RF-CAJ-09, los cuatro casos | «el 5 sale S/ 600 y al confirmarlo queda el gasto»; «queda S/ 650 y el mes siguiente recuerda S/ 600»; «sin confirmar no cuenta y sigue a la vista»; «el del 31 sale el 30» (y en febrero) | Reglas, base y web |
| Especificación, los meses | «el 2 de enero se confirma diciembre y enero no queda pagado»; «dos meses juntos salen los dos» | Reglas |
| Especificación, dos personas | «dos "Registrar pago" a la vez dejan un gasto» | Testcontainers |
| RF-CAJ-10, los 30 polos | «la compra resta en efectivo y no entra en la suma de gastos del mes» | Base |
| RF-CAJ-10, S/ 650 en Ropa | «queda con monto, categoría y medio, sin líneas, y ninguna otra tabla cambia» | Base |
| RF-CAJ-10, anulada; con su asiento | «deja de restar»; «la compra y su asiento, o nada» | Base |
| RF-CAJ-10, stock, costo, reparto, pestaña de reportes, sin conexión | Nombrados para Productos, Reportes y la sincronización | — |
| RF-CON-01 | «el reverso queda enlazado y ningún asiento se edita»; «cada día cuadra»; «un asiento descuadrado no se confirma» | Base |
| RNF-INT-01 | «cortar la operación a la mitad no deja nada» | Base |
| RNF-DIS-02 | «el mismo op_id dos veces deja un pago y un asiento»; «dos anulaciones dejan una» | Base y Testcontainers |
| RNF-INT-03 | «S/ 35.555 lo rechaza la base»; las sumas por tipo son exactas | Base y textos |
| RNF-PRI-01 | «ningún libro de tesorería ni de contabilidad tiene una columna `[personal]`» | Base |
| RNF-CFG-01 | La guardia de valores fijos; categorías, cuentas y reglas como datos; una regla nueva con fecha no cambia un asiento anterior | Base y `pnpm verificar` |
| RF-NEG-05 | El ayudante anota un gasto y no anota una compra ni anula (403) y ve solo lo suyo; el contador lee y no escribe; el encargado ve su sede | Ruta y web |
| RNF-POR-03 | Las pruebas de la web en el informe por ola | Web |
| EX-12 | Sin red, «Guardar» lo dice y lo escrito sigue al recargar | Playwright |
| EX-13 | Se aceptan «35», «35.50», «S/ 35.50», «35,50» y «1,234.50»; no «35.505», «0» ni «abc» | Textos y web |
| EX-14 | «Aún no hay pagos registrados» y «No hay pagos registrados hoy» | Playwright |
| EX-29 | La tabla con encabezados; a 375 px, la primera columna y el monto quedan fijos | Playwright |

## Riesgos

- **Dos personas a la vez.**
  - Dos guardados, dos anulaciones y dos confirmaciones se ordenan con candados
    y únicos (D4, D5).
  - Cambiar lo que se repite mientras otro confirma: los dos toman el candado
    del repetido, y el mes ya vencido no cambia.
  - Se prueba en PostgreSQL real, porque PGlite tiene una sola conexión.
- **Un servicio caído.**
  - Si la base no responde, sale un 503 con su texto y el borrador se queda.
  - Si el pago se guardó y la respuesta se perdió, el reintento con el mismo
    op_id devuelve lo mismo.
- **Una persona sin ayuda.**
  - El ayudante no ve «Compra», «Anular» ni lo que se repite (EX-22).
  - El contador no ve «Registrar gasto».
  - Un recordatorio cuyo medio se apagó abre «Registrar otro monto» en vez de
    fallar.
  - La ficha de otra persona dice «No encontramos este registro».
- **Cien mil negocios.** Las categorías de fábrica se comparten. La clave
  `(tenant_id, id)` deja repartir las tablas el día que haga falta.
- **Un segundo país.** Se suman sus categorías, cuentas, reglas, moneda y primer
  día de la semana, sin tocar el código. Lo único fijo son los tres destinos
  del dinero, que el programa entiende.
- **Un millón de filas.**
  - Todo va por índices que empiezan por `tenant_id`, y por cursor.
  - Si las cifras de «Todo» pasan del presupuesto, se suma un total por día en
    la misma transacción.
- **Tres días sin red.**
  - Esta entrega no guarda sin conexión. El borrador sobrevive y los
    recordatorios siguen esperando.
  - Los ids del cliente y el op_id ya están puestos para la sincronización.

## Qué no cambia

- `sistema/` y lo que hoy sirve app.coddvisor.com.
- El marco, la sesión y el menú de «La web arranca»: Gastos solo agrega su
  fila, sus pantallas y sus rutas.
- Las puertas de identidad que ya existen: se suman una puerta de lectura y
  permisos para ejecutar.
- `empleo`, `constancia` y `configuracion`.
- `nucleo`, salvo el reemplazo de `rol_de_puertas` y dos parámetros del país.
- No se construyen la caja, el stock, el costo, la sincronización, la app, el
  panel de reglas, los medios de cobro ni los reportes.

## Skills y revisores

- **Skills:**
  - `modulo`, para tres páginas y dos módulos nuevos;
  - `base-de-datos`, `dinero-y-leyes`, `personalizacion` y `sin-conexion`;
  - `ruta-de-api`, salvo su paso de `set_config`: choca con 02, que manda abrir
    el negocio con el portero, y se sigue 02. El cambio de la skill se propone
    en su propia solicitud, aparte de esta;
  - `pantalla`, `sistema-de-diseno`, `design-taste-frontend` y `textos`.
- **Revisores:** `revisor-de-base`, `revisor-concurrencia`,
  `revisor-privacidad`, `revisor-estados-imposibles`,
  `revisor-reglas-del-proyecto`, `revisor-de-pantallas` y `verificador`.
- **`/revision-adversaria`, dos veces.** Trae tablas, dinero, permisos, datos
  personales y rutas que escriben:
  - después de T20, sobre la base y las rutas de los pagos;
  - después de T33, sobre lo que se repite y las pantallas.
- Cada solicitud de código corre `pnpm verificar` y `npm run verificar`.
