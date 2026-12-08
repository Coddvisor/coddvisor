# Coddvisor ERP: maqueta navegable

Las pantallas del sistema para probarlas con dueños de negocio antes de
construirlas: abrir un negocio, entrar, el punto de venta, comprar, productos con
sus tallas y colores, su equipo con roles y PIN, clientes y proveedores, cobros
y pagos, reportes y ajustes. Desde el 7-dic-2026 están también las tres olas
que siguen: los comprobantes ante SUNAT, la nota de crédito, la guía de remisión
y la tiquetera (ola 2); separaciones, vales, promociones, etiquetas, conteos,
reposición y comisiones (ola 3); y WhatsApp e Instagram, pedidos, tienda en
línea, ferias, traslados, confección, consignación, importación y pagos a
proveedores (ola 4). El negocio de ejemplo es una tienda de ropa y calzado con
dos sedes, Moda Killa, inventada.

Desde el 7-dic-2026 trae además módulos que **no están en las olas 0 a 4** y
son propuestas para conversar:

- Para vender y comprar: cotizaciones, órdenes de compra, metas de venta y los
  reportes de inventario, de compras y de clientes.
- Para el dinero: gastos, flujo de caja, y bancos y conciliación.
- Para los clientes: el programa de puntos y las campañas.
- Para el personal: trabajadores, asistencia, horarios, vacaciones y permisos,
  adelantos y préstamos, contratos y planilla.
- Para el control: aprobaciones a distancia, el historial de cambios, el Libro
  de Reclamaciones y los vencimientos del negocio.
- Para dejar el sistema a su medida: campos y documentos propios,
  automatizaciones e integraciones.

La fundadora los pidió al ver que el sistema tenía pocas opciones frente a un
ERP completo. Con ellos llegaron los planes escalonados y la pantalla
«Módulos», donde el dueño prende lo que usa y apaga lo que no. Están contados
en «Propuestas fuera de las olas», más abajo.

**No es el sistema.** No toca la base, no pasa por `npm run verificar` y vive
fuera de `sistema/` y del monorepo nuevo. Los datos son de ejemplo y se guardan
solo en el navegador de quien la abre.

Se alineó el 5-dic-2026 con el stack decidido el 3 y 4 de diciembre
(`arquitectura/consultas/stack.json`) y con los requerimientos de las olas 0 y 1
(`arquitectura/requerimientos/`): esas pantallas nombran en su código el
requerimiento que dibujan. Los requerimientos de las olas 3 y 4 todavía no
están escritos: sus pantallas dibujan la tabla de
`arquitectura/bases/07-primer-alcance.md` para conversarla con dueños. Cada
plazo, porcentaje o decisión que la maqueta tomó por su cuenta lleva la marca
«Propuesta» en la pantalla y está reunido al final, en «Lo que queda por
decidir».

La idea en una frase: **cada pantalla responde la pregunta del dueño antes de
que la haga** (¿cuánto gano en esta venta?, ¿qué talla se me acaba?, ¿cuánto le
debo a este proveedor?), y la talla y el color se trabajan en una cuadrícula,
no fila por fila.

## Cómo abrirla

Desde la raíz del repositorio:

```bash
python3 -m http.server 8080
```

Y en el navegador: <http://localhost:8080/prototipos/erp/>

Hace falta abrirla desde la raíz, porque usa los colores y los logos de
`marca/`. Abierta como archivo (`file://`) no carga.

## Con qué se construye

La maqueta es HTML suelto para probar rápido, pero cada vista corresponde a una
pieza del stack:

| En la maqueta | En el sistema |
|---|---|
| «Celular» | La app de Coddvisor (Expo y React Native), con su base en el celular para vender sin internet, la cámara para leer códigos, la impresora por Bluetooth y la huella o Face ID para cambiar de vendedor |
| «Computadora» | La web (React y Vite) en Chrome o Edge, con su base en el navegador, el lector y la impresora por USB. En el navegador del celular no hay caja: se usa la app |
| Comprobantes electrónicos | Los firma un proveedor autorizado por SUNAT (PSE) desde la ola 2. En la maqueta el envío es simulado |
| WhatsApp e Instagram | Un enlace que la persona toca o un mensaje que copia; Coddvisor no envía mensajes solo |
| Entrar | Google o correo y contraseña, y un código a su correo para lo delicado |
| Roles y permisos | Datos de cada negocio. El programa pregunta si la persona tiene un permiso, nunca cuál es su rol. Las reglas que piden un PIN guardan el permiso que debe tener quien autoriza, y lo que varía por rol (el tope, el aviso, cuánto dura la sesión) es un dato del rol. Así un rol a medida funciona sin tocar el programa |
| Planes | Qué pantallas abre cada plan es un dato. El programa pregunta si el plan trae una función, nunca cómo se llama el plan |

## Qué probar

La franja de arriba es de la maqueta, no del sistema. «Pantallas» tiene tres
partes: «Ver la maqueta como» otra persona del equipo (Jorge, dueño; Diego,
encargado; Lucía, vendedora), «Ver la maqueta con el plan» (Básico, Pro,
Premium o Personalizado, sin pasar por el cambio de plan) e «Ir a una
pantalla», con las pantallas de las olas 2, 3 y 4 bajo su título y las
propuestas bajo «Gestión y personal (propuesta)». «Computadora»
y «Celular» cambian el tamaño, la luna cambia a modo oscuro y «Empezar de cero»
vuelve a los datos de ejemplo.

En las tablas, lo que va entre paréntesis con `#` es la dirección de la
pantalla: se escribe al final de la dirección de la maqueta, por ejemplo
`…/prototipos/erp/#comprobantes`.

### El menú y los planes

El menú tiene dos niveles como máximo. Ventas, Compras, Productos, Canales,
Clientes, Dinero, Reportes, Personal y Control son grupos, y se abre solo el
grupo de la pantalla que se ve: así el menú no crece más que la ventana. Ventas
viene abierto y cede su lugar cuando la pantalla es de otro grupo. Cada grupo
también se abre y se cierra a mano. Las filas son bajas y, cuando hay más por
ver, una sombra arriba o abajo lo avisa. En una computadora angosta el menú es
de íconos y las pantallas de un grupo salen al lado. En el celular, la barra de
abajo trae Inicio, Ventas, Compras y Productos, y el resto está en «Más», por
grupo. El menú se arma de una lista: una pantalla nueva es una fila más.

| Grupo del menú | Sus pantallas |
|---|---|
| Ventas | Punto de venta, Ventas hechas, Cotizaciones, Separaciones, Vales, Pedidos, Comprobantes |
| Compras | Compras hechas, Órdenes de compra, Reposición, Confección, Consignación, Pagos a proveedores |
| Productos | Catálogo, Atributos, Promociones, Etiquetas, Conteos, Ajustes de stock, Traslados, Guías de remisión |
| Canales | WhatsApp e Instagram, Tienda en línea, Ferias |
| Clientes | Clientes y proveedores, Programa de puntos, Campañas |
| Dinero | Cobros y pagos, Cajas y su dinero, Gastos, Flujo de caja, Bancos y conciliación |
| Reportes | Ventas y ganancia, El día, caja por caja, Inventario, Compras, Clientes, Metas de venta, Comisiones, Asientos para su contador |
| Personal | Su equipo, Roles y permisos, Trabajadores, Asistencia, Horarios, Vacaciones y permisos, Adelantos y préstamos, Contratos, Planilla |
| Control | Aprobaciones, Historial de cambios, Libro de Reclamaciones, Vencimientos |

Fuera de los grupos está Inicio y, al pie, Ajustes y Ayuda. Son 56 filas. El
buscador (Ctrl K) también lleva a todas. «Su equipo» y «Roles y permisos»
están en Personal, junto a los trabajadores, y no dentro de Ajustes: se usan
todos los días. «Roles y permisos» sale solo a quien maneja el equipo. Una fila
que el rol no puede abrir no sale; si a Clientes, Personal o Control les queda
una sola fila, sale con su propio nombre y no con el del grupo.

**Los planes van por escalones.** El Básico, que es gratis, trae lo básico para
vender, comprar y cobrar. El Pro suma más opciones y más privilegios (roles a
medida, más cajas, sedes y personas). El Premium lo trae todo. El Personalizado
se arma a la medida. La maqueta abre con el plan Pro. Lo que el plan no trae
sale con un candado en el menú, y su pantalla dice «Esto viene con el plan…»,
cuánto cuesta ese plan y qué más suma. El dueño puede probarlo 14 días gratis,
una vez; a los demás les dice que el plan lo cambia quien administra el negocio.

| Se abre con | Pantallas |
|---|---|
| Cualquier plan (Básico) | Punto de venta, ventas hechas y comprobantes; compras; catálogo, atributos, etiquetas y ajustes de stock; clientes y proveedores; cobros y pagos, cajas y su dinero; los reportes de ventas, del día y los asientos; su equipo con los cuatro roles de fábrica; Libro de Reclamaciones y vencimientos |
| El plan Pro | Cotizaciones; separaciones y vales; promociones y precio por mayor; comisiones; reposición y órdenes de compra; conteos; traslados y guías de remisión; pagos a proveedores; gastos y flujo de caja; trabajadores, asistencia, horarios, vacaciones y permisos; contratos, adelantos y préstamos; los reportes de inventario, compras y clientes; metas de venta; aprobaciones a distancia; y roles a medida |
| El plan Premium | Canales: WhatsApp e Instagram, pedidos, tienda en línea y ferias. Abastecimiento: confección, consignación e importación. Planilla y boletas de pago. Puntos y campañas. Bancos y conciliación. El historial de cambios. Y en Ajustes, «A su medida»: campos y documentos propios, automatizaciones e integraciones |
| El plan Personalizado | Todo lo del Premium, sin tope de cajas, sedes, comprobantes ni personas, con una persona asignada a su negocio. Su precio se cotiza |

Para ver la maqueta con otro plan sin pagar: «Pantallas», «Ver la maqueta con el
plan». Con el Básico se ven 35 filas del menú con candado; con el Pro, 11; con
el Premium y el Personalizado, ninguna. En Ajustes, las cuatro tarjetas de «A
su medida» llevan candado con el Básico y el Pro. Qué pantallas abre cada
función del plan es un dato (`funcionesPlan` en `datos.js`): mover una función
de un plan a otro es cambiar una lista.

**Módulos: prender y apagar.** En Ajustes, «Módulos», el dueño prende lo que usa
y apaga lo que no. Lo apagado sale del menú, del buscador y de Inicio; su
pantalla dice «Este módulo está apagado» y cómo prenderlo. Nada se borra: lo ya
registrado vuelve al prenderlo. Lo básico (vender, productos, compras, clientes,
caja y reportes) no se apaga. Lo que el plan no trae se ve con su candado y
también se puede ocultar. Hay dos atajos, «Dejar solo lo básico» y «Prender
todo», y cada cambio queda en «Últimos cambios» con su Deshacer. Los módulos
son datos: los básicos (`modulosBase`) y las funciones de cada plan
(`funcionesPlan`).

### Lo que ve cada rol

El menú es el mismo para todos. Cambia lo que cada pantalla muestra y deja
hacer: un botón que el rol no trae no sale, y la pantalla que no trae dice
«Esto no está en su rol» y qué permiso la abre. Se pregunta siempre por el
permiso, nunca por el nombre del rol: un rol a medida con ese permiso ve lo
mismo.

| Quién | Qué ve y qué hace |
|---|---|
| Rosa y Jorge, dueños | Todo |
| Diego, encargado | En Inicio, cuánto tiene y lo que le deben, no lo que el negocio debe a proveedores. Vende, lleva su caja, registra compras y confirma lo que llegó, crea productos, traslada, ve los reportes e invita gente. No crea roles, no decide si soporte entra, no paga a proveedores y no descarga listas enteras |
| Lucía, vendedora | En Inicio, lo que vendió hoy y su caja, sin saldos. Vende, cobra, atiende pedidos, cuenta su caja sin ver lo esperado y propone ajustes de stock. No ve quién debe, ni costos, ni «Su equipo» (sí su propia ficha), no registra compras ni crea productos |
| Un contador | Lee ventas, costos, ganancia, deudas y reportes, y descarga los reportes. No tiene ningún botón que cambie algo: no vende, no cobra, no emite ni corrige comprobantes |

Qué permiso pide cada botón y cada pantalla es un dato: `permisosAcciones` y
`permisosRutas`, en `datos.js`. El núcleo lo revisa en un solo sitio.

### Valores de prueba

| Para ver | Escriba o haga |
|---|---|
| Un código del correo que no coincide, al entrar | `000000` |
| Un código del correo vencido, al entrar | `999999` |
| El aviso de contraseña equivocada | La contraseña «error» |
| Una contraseña de la lista de robadas, al crearla o cambiarla | `123456789012345` |
| SUNAT responde al abrir un negocio | El RUC `10000000006` |
| SUNAT no responde al abrir un negocio | El RUC `10000000014` |
| Un PIN de caja que falla | `000000`; a los 3 intentos queda en pausa |
| Cualquier otro código o PIN | Seis números cualesquiera |
| Agregar una prenda con el lector | El código de 13 cifras de la tienda o el de fábrica: `7750001340010` agrega «Zapatilla urbana, 40, Blanco» |
| Un cliente con límite propio | La ficha de Inversiones Ramírez: S/ 600 |
| Qué ve cada rol de las deudas | «Cobros y pagos», «Le deben», como Lucía, como Diego y como Rosa |
| Separar un producto que ya tiene stock | `#nivel-correa-cuero` |
| Ajustes de stock por aprobar | Ya vienen dos, en `#stock-ajustes` |
| Dos cobros con el mismo número de operación | Ya viene uno: Plin, número `517734`, en «Por resolver» |
| Las ventas sin cobrar en el cierre de caja | Deje una venta «En espera» en el punto de venta y cierre esa caja |
| Lo que el plan no trae | «Pantallas», «Ver la maqueta con el plan» |
| Lo que ve otra persona | «Pantallas», «Ver la maqueta como» |
| Lo que ve un contador | Como Rosa, en «Su equipo», abra a Diego y cámbiele el rol a Contador. Después, «Pantallas», «Ver la maqueta como», Diego |
| Una acción que el rol no trae | Como Lucía, en «Atributos», toque un atributo: avisa «Esto no está en su rol» y qué permiso lo hace |

### Olas 0 y 1: abrir, vender, comprar y el dinero

| Recorrido | Qué mirar |
|---|---|
| Entrar | Google o correo; la contraseña «error» muestra el aviso; el código de 6 cifras que llega al correo: sirve cualquiera, `000000` muestra uno que no coincide y `999999` uno vencido (cada código vale 10 minutos y solo queda pedir otro); elegir negocio. En el dibujo de las cuentas de Google, la fila «Google no responde» muestra cómo se sigue con correo y contraseña. «Olvidé mi contraseña» y, solo en la maqueta, «Abrir el enlace del correo» llevan a la contraseña nueva (`#clave-nueva`): pide 15 caracteres como mínimo y rechaza las que están en una lista de contraseñas robadas |
| Inicio | «Avisos» (dueño): pasar el cupo de cajas del plan y lo que no cabe en el régimen; «Entendido» lo guarda. «Por resolver» (dueño y encargado): un Yape por confirmar, una venta sin stock, un cambio anotado sin internet (con «Completar», que hace el cambio de verdad), saldos vencidos, cierres con diferencia y dos cobros por Plin con el mismo número de operación. En este último, «Resolver» da dos salidas: llegaron los dos pagos y un número se anotó mal (se corrige), o llegó un solo pago y el otro se da por perdido con el PIN del dueño. Cada caso se resuelve con motivo y pasa a «Lo resuelto». Al final, un renglón por cada tema que espera en otra pantalla, con su enlace: comprobantes rechazados o por enviar, separaciones vencidas, conteos por aprobar, ajustes de stock por aprobar («Apruebe o rechace N ajustes de stock», a quien puede aprobarlos), pedidos nuevos y traslados en camino; salen solo si el plan abre esa pantalla. Desde tres casos del mismo tipo, se juntan en un renglón con «Mostrar». Debajo, lo de hoy ordenado por cuánto importa en soles. Quien no puede crear productos ve la tarjeta «Ver productos» en lugar de la de crear uno |
| Abra su negocio | Con Google o correo, cuatro preguntas: RUC (sin RUC también se vende y queda anotado), confirmar los datos del RUC, rubro y nombre. Con el RUC `10000000006`, SUNAT responde. Con `10000000014` no responde: el negocio se abre igual, el RUC queda por comprobar, usted dice su régimen mientras tanto y no sale ningún comprobante hasta que se compruebe. En la pantalla final, «Ver cuando SUNAT responde» (solo en la maqueta) muestra lo que sigue. También: las series de comprobantes según el régimen (el Nuevo RUS, solo boleta), la contraseña de 15 caracteres que no esté en la lista de robadas y «Google no responde», con «Seguir con mi correo» |
| Ventas: punto de venta | «Ventas», en el menú, abre el punto de venta; las ventas ya hechas están debajo, en «Ventas hechas». Ocupa toda la pantalla del mostrador. Toque un producto o escanee su código (el de la tienda, de 13 cifras, o el que la prenda trae de fábrica agregan directo; en el celular, el botón de la cámara); la talla y el color se eligen en una cuadrícula que dice cuántas hay en la sede; cambiar precio o descuento tocando la línea; cliente y comprobante (boleta o factura: la nota de venta no es comprobante de pago, así que no está; una boleta de más de S/ 700 pide el DNI del cliente; si el régimen del negocio es Nuevo RUS, solo boleta); «En espera» guarda una venta para atender a otro; «Vende» cambia de vendedor con su PIN; cobrar con vuelto grande y «Nueva venta» con `Enter`. Atajos: `/` busca, `F9` cobra. Un descuento de más del 10 % pide el PIN del encargado; una prenda sin stock se vende con aviso; con 000000 el PIN falla y a los 3 intentos queda en pausa. Al dejar saldo, la regla «Límite de saldo por cliente» (viene apagada; se enciende en «Reglas de su tienda») muestra cuánto debe el cliente, cuánto quedaría debiendo y su límite, y avisa o pide autorización. En «…»: probar sin internet, probar el celular de un vendedor en el piso (arma la venta y la manda a la caja) y cambiar cómo vende el negocio (comprobante electrónico, boleta de talonario o sin RUC). Sin internet, «Anotar para después» guarda un cambio, una devolución, una anulación, un ingreso o un ajuste en la caja sin mover stock ni caja; al volver el internet, «Notas» deja completarla como reverso real |
| Su equipo | Invitar (rol y sedes, con el código del correo), reenviar o cancelar una invitación, cambiar rol, dar de baja con deshacer, PIN de caja bloqueado, cerrar sesiones, la revisión cada 6 meses y el pedido de soporte. Dos dueños: Rosa es la principal y Jorge no (RF-NEG-04). Solo la principal da o quita el rol de dueño, suma a otro dueño y cede ese rol; nadie suspende ni da de baja a la principal. En la ficha de Rosa, «Ceder el rol de principal» pide el código del correo y queda en su historia; véala como Jorge («Pantallas», «Ver la maqueta como») para ver los bloqueos. Arriba, el aviso de que Diego abrió las deudas de 5 clientes en pocos minutos, con «Ver lo que abrió» |
| Quién vio qué | Desde «Su equipo» (`#consultas`; RNF-PRI-05; solo quien es dueño): quién abrió las deudas, los adelantos o las comisiones de otra persona, cuándo y desde dónde; filtros por tipo de dato y por persona; «Quién puede ver estos datos»; «Ya lo revisé», con deshacer. En la ficha de cada persona, «Datos delicados que abrió» y «Quién vio su comisión». Para ver crecer el registro: entre como Diego, abra la ficha de un cliente que debe y vuelva como Rosa. Como Diego o Lucía, la pantalla dice «Este registro lo ve el dueño» |
| Roles y permisos | Los cuatro roles de fábrica (dueño, encargado de sede, vendedor o cajero, contador), qué puede cada uno, lado a lado; el nombre de cada permiso abre su explicación; los permisos nuevos (nota de crédito a mano, pedidos, promociones, aprobar un conteo, trasladar, pagar a proveedores, ver deudas y adelantos, comisiones, ver quién vio qué y canales) llevan la marca «Propuesta»; crear un rol a partir de otro |
| Clientes y proveedores | Estado de cuenta, recordar por WhatsApp con la plantilla, nueva venta o compra desde la ficha. Las deudas las ve quien tiene el permiso de ver deudas, y cada vez que alguien las abre queda anotado: en la ficha, «Quién vio esto» bajo la cifra «Le debe»; en la lista, «Quién vio estas deudas». Sin el permiso, como Lucía: la lista no trae el filtro «Le deben» ni la columna «Cuenta», y la ficha abre en «Sus compras», sin la deuda ni «Estado de cuenta», con un renglón con candado que dice qué permiso hace falta; recordar un cobro también pide ese permiso. «Hasta cuánto puede deber» (RF-VEN-07): el límite del cliente o el de la tienda, quién lo puso y cuándo, cuánto debe hoy, cuánto más puede deber o por cuánto pasó su límite, y cómo está la regla; «Ponerle un límite» sale a quien puede cambiar las reglas de la tienda. De ejemplo, Inversiones Ramírez tiene un límite de S/ 600; la regla viene apagada y la ficha dice que hoy la caja no avisa. «Separaciones y vales»: las separaciones vigentes y los vales con saldo del cliente, con su enlace; el adelanto se ve solo con permiso y queda anotado. En la ficha de un proveedor, «Pagar» sale solo a quien tiene el permiso de pagar a proveedores. En «Datos» de un cliente, el permiso para recibir novedades con su origen, su fecha, quién lo tomó y su retiro (Carmen acepta, Luis lo retiró); al crear un cliente se puede marcar |
| Cobros y pagos | Le deben, usted debe, su dinero por lugar (cajas, Yape y banco). La lista de «Le deben» la ve solo quien tiene el permiso de ver deudas: Lucía lee «Esta lista no está en su rol», Diego ve la lista y Rosa ve además «Quién vio estas deudas». Abrir la caja con su fondo y a nombre de alguien; pasar dinero y anotar gastos. Cerrar la caja contando billete por billete: el vendedor cuenta sin ver lo esperado; hasta S/ 0.50 de diferencia cierra sin explicar; las notas sin completar salen como pendientes. Si la caja tiene ventas «En espera» sin cobrar, el cierre pide decidir cada una («Queda para mañana» o «Descartarla») y no cierra sin eso; para verlo, deje antes una venta en espera en el punto de venta. Bajo «Debería haber», cuánto cobró cada persona. Si quedan comprobantes por enviar o rechazados, lo avisa y deja cerrar igual. «El día de cada sede»: todas sus cajas con lo esperado, lo contado y la diferencia, lo que se decidió con las ventas sin cobrar, «Cuánto cobró cada persona», el total, incompleto si una sigue abierta, y «Dar el día por revisado». Abrir la Caja 2 de Gamarra pasa el cupo del plan: se abre igual y le avisa al dueño. En «Usted debe», el enlace a «Pagos a proveedores» |
| Reportes | «Varios días»: vendido y ganado, lo que vendió cada día (con su tabla), lo que más vende o deja, quién vendió y cómo le pagaron. Si a una prenda vendida le falta el costo, avisa «La ganancia está incompleta» y «Completar el costo» lo carga; los datos de ejemplo no traen ninguna sin costo. «El día» (RF-REP-02): hoy, ayer o anteayer, todas las sedes en una pantalla o una sola; lo que vendió y cobró, los cobros por medio, la caja de cada sede, los cambios, devoluciones y anulaciones (ayer hay una devolución) y lo que quedó pendiente. Sin ganancia. «Compare con su aplicativo» lista los cobros de cada billetera con su hora, su monto y su número de operación: «No lo encuentro» deja el cobro por confirmar, «Ya comparé» lo deja anotado y el número repetido sale con «Resolver». El vendedor ve solo su turno: lo que atendió y lo que cobró él. La ganancia y el costo los ve solo quien tiene ese permiso: el encargado ve «Prendas vendidas» donde el dueño ve «Ganó». «Para su contador» (RF-CON-01, propuesta): los asientos que el sistema anota solo por cada venta, cobro, gasto, devolución y anulación, por día, con el debe y el haber que cuadran al céntimo, el resumen por cuenta y la descarga; lo ven el dueño y el contador |
| Su plan y cambiar de plan | En Ajustes, «Su plan» (RF-PLA-01 y 02): el plan, lo que paga y cuándo, cuánto usa de cada cupo, los extras, sus pagos con su factura y los cambios de plan con quién los hizo. «Cambiar de plan» muestra los cuatro niveles lado a lado: Básico (gratis), Pro, Premium (el más completo) y Personalizado (a la medida, se cotiza). Se elige pago mensual o anual, y «Comparar todo, lado a lado» abre la tabla completa. Al pasar a un plan: qué cambia, desde cuándo (subir vale desde hoy y paga solo los días que faltan; bajar vale desde el próximo cobro), cómo paga y el resumen, con el código del correo. Bajar nunca corta nada: avisa lo que hoy pasa del cupo nuevo. Premium se prueba 14 días gratis, una vez. Los extras (una caja, una sede o mil comprobantes más) se suman sin cambiar de plan. Solo quien es dueño cambia el plan; el resto lo ve |
| Lo que abre cada plan | Con el plan Pro, entre a «WhatsApp e Instagram», a «Pedidos» o a «Confección»: la pantalla dice «Esto viene con el plan Premium», cuánto cuesta y deja probarlo 14 días. Al subir de plan o empezar la prueba, la pantalla se abre y el candado se va del menú. Con el plan Básico también se cierran promociones, comisiones y reposición. Como Diego o Lucía, la pantalla dice que el plan lo cambia quien administra el negocio |
| Ajustes | El índice va por grupos: su negocio, «A su medida» (campos y documentos propios, automatizaciones e integraciones, con el plan Premium), avisos, y seguridad y privacidad. «Su equipo» y «Roles y permisos» ya no están aquí: están en el menú, en Personal. En «Su negocio», «Cambiar de régimen»: a cuál y desde cuándo (hoy, una fecha pasada o una futura), el aviso al momento si algo no cabe en el régimen nuevo (pruebe Nuevo RUS), el código del correo y, debajo, «Cambios de régimen», con quién lo cambió y si ya rige; se deshace el mismo día o mientras no rija. La regla «A quién le llega el aviso de régimen» suma a los encargados. «Reglas de su tienda»: cada regla con su valor de fábrica, el dueño la cambia y queda anotado; las olas 2, 3 y 4 suman aquí sus reglas. «Sedes y cajas»: «Otra caja en esta sede» agrega una caja con el código del correo, avisa si pasa el cupo del plan y la deja sin aparato hasta conectarle uno; cada aparato queda atado a su caja (RF-NEG-08), y al marcar el celular de Los Olivos como perdido, intenta subir 2 ventas que guardó sin internet y llegan a «Por resolver», donde el dueño decide con su PIN si se suman. «Medios de cobro y su dinero»: «Agregar un medio de cobro», «Agregar un lugar» y apagar un medio, que deja de ofrecerse al cobrar y no se borra; el efectivo no se apaga. «Sus datos» (RF-REP-03 y RF-DAT-03: un archivo con siete hojas, gratis en cualquier plan, con el código del correo; «Avisar que se va» da 30 días para descargar), series de comprobantes, avisos y el mensaje de cobro, privacidad; Ayuda con preguntas y contacto. Quien no es dueño ve los ajustes sin poder cambiarlos |
| Ventas hechas y una venta | Filtros por cobrar y anuladas, exportar; la lista dice por qué canal llegó cada venta. En la venta: quién atendió y quién cobró, el comprobante (o qué se entregó, si fue talonario o sin RUC), cobros con su número de operación, historia. Cambiar por otra talla o color o devolver (dinero, deuda o un vale), según el plazo y las reglas de la tienda; corregir cómo le pagaron; anular con el PIN del encargado (siempre con deshacer). Lo que pasa con el comprobante electrónico al devolver o anular está en la ola 2. La ganancia («Usted ganó» en la lista y lo ganado en cada venta) la ve quien tiene el permiso de ver costo y ganancia: como Lucía no aparece |
| Cobrar | Yape, Plin y transferencia piden el número de operación, que no se repite; un Yape desde S/ 200 queda por confirmar; dejar saldo pide un cliente con celular, sin interés |
| Registrar compra | Proveedor y comprobante; la cuadrícula de talla y color con flechas y `Enter`; «Llenar la cuadrícula» hasta tener N de cada una; junto a «Costo por prenda» está «O el total del lote»: la pantalla saca el costo de cada prenda y, si no sale exacto, dice cómo se reparte (pruebe S/ 100 entre 3 prendas); el resumen muestra «Cómo queda el costo de cada prenda» a quien ve el costo y la ganancia; contado o crédito; si la mercadería ya llegó. Si busca un producto que no tiene, «Crearlo aquí» lo crea sin salir de la compra: nombre, precio, categoría sugerida y las tallas y colores «igual que» otro producto, de un toque |
| Una compra por recibir | «Confirmar lo que llegó»: se cuenta en la cuadrícula y recién ahí entra al stock; si faltó algo queda anotado; el panel también muestra cómo queda el costo de cada prenda. En la compra que ya entró al stock, «Imprimir etiquetas» abre las etiquetas de lo que llegó. Pagar una compra pide el permiso de pagar a proveedores y el código del correo |
| Productos | Filtros guardados; «se está acabando»; stock por sede; orden por lo que más vende o deja. El buscador del catálogo encuentra por el código de barras de la tienda o de fábrica y dice de qué talla y color es. El filtro «Costo por completar» junta las prendas que llegaron sin costo. Si hay ajustes de stock por aprobar, un aviso con «Revisar» lleva a ellos. El costo y la ganancia los ve solo quien tiene el permiso «Ver costo y ganancia», salvo que la regla «El vendedor ve el costo y la ganancia» esté prendida: véalo como Lucía. «Duplicar» y «Desactivar» salen solo a quien tiene el permiso «Crear modelos, precios y carga inicial» |
| Un producto | Stock en cuadrícula (cada casilla abre su detalle), precios por talla o color, movimientos, datos y códigos; pasar de sede, comprar más. En «Stock», aparte del total: «Separado por pedidos» y «En ferias», con sus enlaces. «Ajustar stock»: quien no ajusta sin esperar a otro ve «Proponer un ajuste», y el stock no cambia hasta que otra persona lo aprueba. En «Precios»: cambiar «Le cuesta» abre «Cambiar el costo», con el antes, el después, cómo cambia la ganancia y un motivo obligatorio, y queda en «Historia del costo»; «Quitar el precio por mayor» no lo borra: queda anotado quién lo quitó, y ya no se aplica ni se muestra en la caja. Sin el permiso de productos, los precios se ven con los campos bloqueados y un aviso que dice quién los cambia; sin «Ver costo y ganancia» no se ven el costo, la ganancia ni la historia del costo. En «Datos», «Códigos de barras»: cada talla y color con el código de su tienda y el campo «De fábrica», que se escribe o se lee con «Leer con la cámara»; acepta 8, 12, 13 o 14 números, y si otra prenda ya lo tiene no se guarda y dice cuál. Las zapatillas urbanas de ejemplo ya traen el suyo |
| Separar un producto con stock | Desde la ficha, «Datos», «Tallas y colores» (`#nivel-correa-cuero`; RF-CAT-01): le agrega una talla o un color a un producto que ya tiene stock. Dos pasos: elegir qué lo separa y repartir el stock sede por sede; cada fila dice si faltan, sobran o cuadra, y no deja seguir hasta que todo cuadre. Al aplicar, el total de cada sede no cambia y lo anterior se sigue leyendo «Sin talla ni color»; se puede deshacer. No deja separar mientras el producto tenga compras por recibir, prendas separadas, pedidos por entregar o prendas en una feria |
| Ajustes de stock | `#stock-ajustes` (RF-CAT-08 y RF-NEG-05). Se llega desde Inicio, desde el aviso del catálogo o de un producto y desde el buscador («Ir a», «Ajustes de stock»); no tiene fila en el menú. «Por aprobar» y «Resueltos»: «Aprobar» o «Rechazar» con motivo; lo que uno mismo propuso sale con candado y «Retirar». El stock cambia recién cuando otra persona lo aprueba. Propone quien ajusta stock o vende; el contador ve la pantalla cerrada. Hay dos por aprobar y dos resueltos de ejemplo. Quién ajusta sin esperar a otro se elige en «Reglas de su tienda»: de fábrica, solo el dueño |
| Crear producto | Foto, precio y ganancia al vuelo, hasta dos atributos, valores nuevos sin salir, stock inicial. Solo con el permiso «Crear modelos, precios y carga inicial»: sin él, como Lucía, la pantalla dice «Esto no está en su rol», y el botón «Crear» de arriba y el buscador no lo ofrecen |
| Atributos | Los que separan el stock y los que solo describen; editar valores, ordenarlos, desactivarlos |
| Cargar desde hoja de cálculo | Tres pasos; las filas con problemas se arreglan ahí mismo. La columna «Código de barras de fábrica»: uno repetido en la hoja o ya usado es un error que se corrige ahí, o «Cargar sin código». Las prendas sin costo se cargan y quedan «Costo por completar»: lo dice el paso 3, el filtro del catálogo y la ficha. Subir la misma hoja otra vez muestra «Esta hoja ya se cargó» antes de crear nada. Pide el mismo permiso que crear un producto |

El buscador (`Ctrl` `K`) encuentra productos, ventas, clientes y acciones.
También encuentra una prenda por su código de barras de fábrica. «Crear un
producto» y cargar la hoja de cálculo salen solo a quien tiene ese permiso, e
«Invitar a una persona», solo a quien maneja el equipo.

### Ola 2: emitir

Se abre con cualquier plan.

| Recorrido | Qué mirar |
|---|---|
| Comprobantes | En el menú, Ventas, «Comprobantes» (`#comprobantes`). Arriba, cuántos se enviaron hoy y cuántos hay por resolver. El bloque de atención junta lo que SUNAT rechazó (con «Corregir», que lo vuelve a emitir), lo que se hizo sin internet y falta enviar (con «Enviar ahora» y los días que quedan del plazo de SUNAT), lo que está en cola porque el servicio de emisión no responde (se reintenta solo cada 5 minutos; «Reintentar ahora») y lo que tarda en tener respuesta («Preguntar de nuevo»). Tres pestañas: «Todos», con filtros por estado, tipo y fecha; «Cada día», con la lista del día; y «Bajas». Toque un comprobante: su estado en palabras del dueño, por qué lo rechazó y qué hacer, «Lo que respondió SUNAT», «Ver la venta», el PDF y el archivo de SUNAT. De ejemplo hay un comprobante rechazado por el DNI del cliente, y las dos ventas más recientes de hoy están en cola |
| Anular: baja o nota de crédito | Anule una venta con comprobante electrónico: la maqueta pregunta si el cliente se llevó la boleta o la factura. Con «No, no se la llevó», dentro del plazo, el comprobante se da de baja: la boleta va en la lista del día, a las 22:00, y la factura sale en segundos. Si se lo llevó o ya pasó el plazo, sale una nota de crédito. Una devolución de dinero o de deuda sobre un comprobante electrónico emite su nota de crédito sola |
| Nota de crédito a mano | En «Comprobantes» o en el «…» de una venta, «Corregir una venta (nota de crédito)»: el comprobante, el motivo (descuento a toda la venta, a una prenda, bajó el precio u otro), cuánto baja; primero baja la deuda y después devuelve dinero; pide el permiso de nota de crédito con PIN. La nota espera unos segundos antes de salir a SUNAT y en ese rato se puede deshacer. Una nota de ejemplo (`#nota-BC01-00000001`): por qué se hizo, qué baja, el dinero, la historia y la vista del papel |
| Una venta ante SUNAT | En la ficha de una venta, «Ante SUNAT»: el comprobante, su reemisión si fue rechazado y sus notas, cada uno con su estado. Los totales separan «Devuelto» y «Descuento con nota de crédito» |
| Guías de remisión | En el menú, Productos, «Guías de remisión» (`#guias`), y «Nueva guía» (`#guia-nueva`): el borrador se guarda solo; el motivo (entre sus sedes, una venta con despacho, devolución al proveedor), salida y llegada, fecha, transporte (con su vehículo: placa, conductor, DNI y licencia; o con un transportista, con dos de ejemplo), las prendas por talla y color y el peso sugerido; cada campo dice qué le falta. Desde el «…» de una venta con comprobante electrónico, «Emitir guía de remisión» abre la guía ya llena, igual que «Hacer la guía» desde un traslado. Con el plan Premium hay un motivo más, «A una feria o de vuelta»: se elige la feria y si la mercadería «Va a la feria» o «Vuelve de la feria», y la guía sale con la dirección de la feria; con otro plan, ese motivo no se ofrece. Una guía de ejemplo: `#guia-T001-00000001` |
| Tiquetera | En Ajustes, «Tiquetera» (`#ajustes-tiquetera`): por cada caja, el modelo, el papel de 58 u 80 mm, si abre el cajón del dinero al cobrar en efectivo, «Imprimir una prueba», «Buscar» y «Quitar» (con deshacer), y la vista del tique a su ancho real. Por USB en la computadora y por Bluetooth en la app del celular. De ejemplo, 2 de 3 cajas tienen tiquetera. Quien no tiene el permiso de los aparatos la ve sin poder cambiarla |
| En el cierre de caja y en Inicio | El cierre avisa cuántos comprobantes quedan por enviar y cuántos rechazados, y deja cerrar igual. Inicio suma a «Por resolver» el renglón de los comprobantes rechazados o por enviar |

### Ola 3: la tienda de ropa completa

Promociones, comisiones y reposición piden el plan Pro, que es el de la maqueta.
El resto se abre con cualquier plan.

| Recorrido | Qué mirar |
|---|---|
| Separaciones | En el menú, Ventas, «Separaciones» (`#separaciones`): las cifras, el aviso de las vencidas que esperan decisión y los filtros (vigentes, vencen pronto, vencidas, entregadas, anuladas). En el punto de venta, «Separar» crea una con su adelanto. En una separación: «Recibir un pago a cuenta», «Recordar» por WhatsApp, «Dar más días», «Cobrar y entregar» (se vuelve una venta) y «Anular la separación». En la vencida de ejemplo (`#separacion-S-0010`), «Decidir el adelanto»: vale, devolver o queda para la tienda, con PIN. El adelanto mínimo y el plazo están en «Reglas de su tienda», «Separaciones y vales» |
| Vales | En el menú, Ventas, «Vales» (`#vales`): cifras, filtros y «Crear un vale» a mano, con el PIN del dueño. Un vale (`#vale-V-1043`, de Carmen: S/ 50, de los que usó S/ 30): el vale impreso con su código de barras, de dónde salió, dónde se usó y su historia; imprimirlo, enviarlo, usarlo en una venta o anularlo. En el punto de venta, «Usar un vale» pide su código, que está en la ficha del vale, y dice cuánto falta cobrar; un vale de otro cliente no pasa. Al devolver una venta, una de las salidas es «Un vale». Anular una venta pagada con vale devuelve ese monto al saldo del vale |
| Promociones y precio por mayor | En el menú, Productos, «Promociones» (`#promociones`; plan Pro): la tabla por estado, el «…» de cada una (pausar, terminar, reanudar, copiar, quitar) y «Precio por mayor». «Crear promoción» (`#promocion-nueva`): el tipo (porcentaje de descuento, lleva varias y paga menos, precio especial), a qué aplica, fechas, sedes, «Así se ve en la caja», el margen y el aviso si se cruza con otra. La caja las aplica sola: el precio anterior sale tachado con el nombre de la promoción, y el precio por mayor avisa desde cuántas prendas vale (el polo básico, desde 6). De ejemplo: 20 % en sandalias en todas las sedes, medias «lleva 3 y paga 2» en Gamarra y el polo básico a precio especial en Los Olivos. En la ficha de un producto, «Precios» muestra su precio por mayor y sus promociones. Un precio por mayor que se quitó ya no se aplica ni se muestra en la caja; sigue anotado en la ficha, con quién lo quitó |
| Etiquetas | En el menú, Productos, «Etiquetas» (`#etiquetas`): agregar productos buscando, con el lector (lee también el código de fábrica) o con la cámara; cuántas por talla y color; el tamaño (chica, mediana o caja de calzado); qué lleva cada etiqueta (precio, talla y color, código); la vista a escala; «Desde una compra». Desde la ficha de un producto, «Imprimir etiquetas» abre con una etiqueta por cada prenda en stock; desde una compra o una importación que ya entró al stock, con las de lo que llegó |
| Conteos | En el menú, Productos, «Conteos» (`#conteos`): empezar un conteo por zona, por categoría o de toda la sede. Mientras se cuenta: el lector (lee también el código de fábrica) o la cámara, la cuadrícula a ciegas (una casilla en blanco quiere decir que no se contó), el avance; otra persona puede sumarse. Al revisar: las diferencias, cuánto cuesta lo que sobra y lo que falta, lo no contado y «Aprobar las diferencias», con motivo y PIN; quien contó no aprueba. De ejemplo: uno aprobado, uno por aprobar (`#conteo-K-0002`, la vitrina de calzado de Gamarra, que contó Diego) y uno a medio contar |
| Reposición | En el menú, Compras, «Reposición» (`#reposicion`; plan Pro; para quien maneja el stock): por sede, para cuántas semanas quiere cubrir y qué modelo y color se acaba, agrupado por proveedor. «Armar la compra» deja la compra lista para revisar |
| Comisiones | En el menú, Reportes, «Comisiones» (`#comisiones`; plan Pro). Como dueño: el periodo, las cifras, la tabla con «Pagar» (anota un gasto de «Sueldos y propinas»), «Cómo se calcula» (el cambio pide el código del correo y queda en «Los últimos cambios») y «Lo último que pagó». Como Lucía: «Sus comisiones», solo las suyas |
| En el punto de venta | Además de separar, usar un vale y aplicar promociones: una prenda separada, por un adelanto o por un pedido de un canal, no se vende; la caja dice para qué está separada. El lector de la caja lee el código de la tienda y el de fábrica |
| En un cliente y en Inicio | La ficha del cliente trae «Separaciones y vales», con sus separaciones vigentes y sus vales con saldo. Inicio suma a «Por resolver» las separaciones vencidas y los conteos por aprobar |

### Ola 4: canales y abastecimiento

Casi todo pide el plan Premium: cambie de plan con «Pantallas», «Ver la maqueta
con el plan», «Plan Premium». Traslados y pagos a proveedores se abren con
cualquier plan.

| Recorrido | Qué mirar |
|---|---|
| WhatsApp e Instagram | En el menú, Canales (`#canales`; plan Premium): las cifras de 30 días por canal; WhatsApp viene conectado e Instagram sin conectar, y conectar es guardar su número o su usuario; el aviso de que Coddvisor no lee sus chats: el pedido lo anota usted; «Su catálogo», con su enlace de ejemplo para copiar o enviar; el código QR «Para su mostrador»; y los mensajes para pedir el pago, por Yape o con enlace de pago. Al desconectar una cuenta queda anotado quién la quitó y cuándo. Sin el permiso «Conectar sus canales y su tienda en línea», como Diego, se ve todo sin botones |
| Pedidos | En el menú, Ventas, «Pedidos» (`#pedidos`; plan Premium): filtros por estado y por canal; «Anotar un pedido»; en «…», «Para probar la maqueta» anota un pedido de ejemplo o hace entrar uno ya pagado de la tienda en línea. En un pedido: la barra de pasos, lo que escribió el cliente y lo que pidió, con el stock libre de cada prenda. El camino: «Separar» (48 horas), «Pedir el pago» (Yape o enlace de pago; abre WhatsApp o copia el mensaje para Instagram; con enlace, «Probar que pagó»), «Pasar a venta» (boleta o factura y medio de cobro; crea la venta y baja el stock), «Enviar» o «Ya lo recogió», y «Ya llegó». Si no alcanza en la sede, quien puede trasladar ve «Traer de…», que arma un traslado desde la otra sede. En «…»: liberar las prendas o cancelar el pedido; cancelar uno ya pagado dice cuánto devolver, queda en la historia del pedido y le pide PIN a quien no puede autorizar, como Lucía. El envío cobrado entra a «Su dinero» como «Cobró el envío». Quien no tiene el permiso de pedidos ve la lista sin botones |
| Tienda en línea | En el menú, Canales (`#tienda-en-linea`; plan Premium). Viene apagada: «Activar su tienda». Qué productos se muestran, de qué sede sale el stock, recojo en tienda por sede, entrega a domicilio por zona con su costo, cómo le pagan (Yape o tarjeta) y «Así la ve su cliente»: el catálogo, la prenda, el pedido y «Pagar», que crea un pedido de prueba en «Pedidos». Sin el permiso de canales, como Diego, se ve con los controles bloqueados |
| Ferias | En el menú, Canales (`#ferias`; plan Premium): en curso, próximas y terminadas; «Nueva feria». En la feria en curso (`#feria-f2`): «Resultado» (cuánto vendió, las prendas, los gastos y cuánto le dejó), «Mercadería» (llevó, vendió, queda allá, regresó), «Caja» (abrir con S/ 100 de sencillo, anotar un gasto, cerrar la caja del día) y «Ventas», con «Anotar una venta». «Llevar mercadería» y «Regresar lo que sobró» son traslados, y avisan si ya había uno a medio armar. Lo que se vende por Yape, Plin o tarjeta entra a «Su dinero» como «Vendió en…». Lucía vende y abre la caja de la feria, pero no crea ferias ni lleva o regresa mercadería |
| Traslados | En el menú, Productos, «Traslados» (`#traslados`; cualquier plan): filtros por estado y «Nuevo traslado» (`#traslado-nuevo`): de dónde sale y adónde llega (también a una feria abierta), la cuadrícula y el aviso si no hay stock. En un traslado: quién lo preparó, lo envió y lo recibió; «Enviar» (quién lo lleva; avisa si no tiene guía), «Recibir» contando en la cuadrícula (si llega menos o llega de más, queda recibido con diferencia) y «Resolver la diferencia»: apareció después, nunca salió o se perdió, que pide el PIN del dueño; lo que llegó de más se descuenta de la sede de origen. En un traslado que todavía no tiene guía, «Hacer la guía» abre la guía de remisión ya llena y, al emitirla, queda enlazada en el traslado. Si el traslado va a una feria o vuelve de ella (plan Premium), la guía sale con el motivo «A una feria o de vuelta». Lucía no arma traslados: recibe los que llegan a su sede, y en `#traslado-nuevo` lee «Usted recibe traslados, no los arma». De ejemplo: uno en camino de Gamarra a Los Olivos (`#traslado-T-0015`) y uno con diferencia, porque llegaron 10 de 11 (`#traslado-T-0013`) |
| Confección | En el menú, Compras, «Confección» (`#confeccion`; plan Premium): las cifras y «Nueva orden». En una orden a un taller (`#orden-OC-0009`): lo que pidió, lo que le entregaron, lo que el taller le debe y lo que usted le debe; la cuadrícula de entregadas y pedidas; «Registrar una entrega» (cada entrega parcial entra al stock), la tela y los insumos que usted le dio (suben el costo de cada prenda), cuánto le cuesta cada prenda y «Pagar al taller», que sale solo a quien puede pagar a proveedores. Diego arma órdenes y registra entregas, pero no paga ni ve los costos |
| Consignación | En el menú, Compras, «Consignación» (`#consignaciones`; plan Premium). «Usted deja en otras tiendas»: «Dejar en otra tienda», «Anotar lo que vendieron», cobrar y, en «…», pedir su reporte por WhatsApp o recoger lo que no se vendió. «Le dejan a usted»: «Recibir en consignación» suma las prendas al stock de la sede; «Anotar lo vendido» sube lo que usted debe y no mueve el stock; devolver lo que no se vendió baja el stock; «Pagar lo vendido» sale solo a quien puede pagar a proveedores. Sin el permiso de ver el costo y la ganancia no se ven el costo ni el precio sugerido |
| Importación | En «Compras», la pestaña «Importaciones» y «Registrar importación» (`#importacion-nueva`; plan Premium): el proveedor del extranjero, los dólares y el tipo de cambio, los productos con su precio en fábrica, el flete, el seguro y los gastos (agencia de aduana, almacén, transporte a la tienda), el adelanto y el saldo. En la importación de ejemplo (`#importacion-i1`): las etapas con su botón («Ya salió», «Ya está en aduana»), los impuestos, lo que cuesta cada prenda puesta en su tienda y cuándo llega. Con otro plan, la pestaña «Importaciones» lleva candado y abre la pantalla del plan |
| Pagos a proveedores | En el menú, Compras, «Pagos a proveedores» (`#pagos-proveedores`; cualquier plan; la ve quien ve la ganancia y paga quien tiene el permiso de pagar a proveedores): cuánto debe, cuánto ya venció, cuánto vence esta semana y cuánto está programado. «Por pagar», agrupado por vencimiento: marque varias deudas y páguelas juntas o prográmelas; pagar pide el código del correo. «Programados»: un pago programado no sale solo; ese día el sistema avisa y usted lo confirma. «Constancias»: cada pago con su constancia para compartir. Junta las compras con la aduana, el flete, los talleres y la consignación |
| En Inicio y en una venta | Inicio suma a «Por resolver» los pedidos nuevos y los traslados en camino. La venta que nace de un pedido dice por qué canal llegó y enlaza a su pedido |

### Propuestas fuera de las olas

No están en las olas 0 a 4 ni tienen requerimiento escrito: son propuestas
para conversar con dueños. Cada archivo y cada pantalla lo dice, y lo que la
maqueta decidió por su cuenta lleva la marca «Propuesta». En «Pantallas», «Ir a
una pantalla», están bajo «Gestión y personal (propuesta)». La maqueta abre con
el plan Pro; para ver las del Premium: «Pantallas», «Ver la maqueta con el
plan», «Plan Premium».

| Recorrido | Qué mirar |
|---|---|
| Cotizaciones | En el menú, Ventas, «Cotizaciones» (`#cotizaciones`; plan Pro): lo cotizado que sigue vivo, lo que espera respuesta, lo que vence hoy o mañana y lo que pasó a venta. «Nueva cotización» (`#cotizacion-nueva`): el cliente (también uno nuevo), las prendas en la cuadrícula de talla y color, el precio por mayor cuando aplica, el descuento con el tope de quien cotiza (más allá pide el PIN), cuántos días vale (7 de fábrica), el pago, la entrega y el aviso de que no separa mercadería. En una cotización: enviarla por WhatsApp con el texto a la vista, imprimirla, duplicarla, aceptarla, rechazarla con motivo, darle más días, anularla y «Pasar a venta», que la lleva a la caja con los precios cotizados; si no alcanza el stock, pasa solo lo que hay y queda anotado. La ganancia la ve solo quien ve el costo. Quien solo vende ve las suyas |
| Órdenes de compra | En el menú, Compras, «Órdenes de compra» (`#ordenes-compra`; plan Pro): lo que llega esta semana, lo atrasado y las prendas por recibir, con «Recibir». «Nueva orden» (`#oc-nueva`): el proveedor, «Le suele comprar», la cuadrícula, el costo acordado (solo a quien ve el costo), la sede, la fecha, el pago y el plazo. En una orden: enviarla por WhatsApp o por correo, «El proveedor confirmó», «Recibir mercadería» (crea la compra; si llega una parte, la orden queda recibida en parte), «El resto no llegará: cerrarla», anularla con motivo y pedir de nuevo. La orden no mueve stock ni dinero; si se anula la compra que nació de ella, la orden vuelve a como estaba. En «Reposición», «Armar orden de compra» la deja lista con lo que se acaba |
| Reportes de inventario, compras y clientes | En el menú, Reportes, «Inventario» (`#reportes-inventario`), «Compras» (`#reportes-compras`) y «Clientes» (`#reportes-clientes`; plan Pro). Inventario: cuánto vale lo que tiene, a costo y a precio de venta; lo que no se mueve hace 20 días o más (el filtro ofrece 10, 20 y 30); las tallas y colores agotados de modelos que sí se venden; lo que vale por categoría y por sede; y, en «Movimientos», cada entrada y salida de un producto con su motivo: compra, venta, devolución, traslado, consignación o ajuste. Compras: cuánto compró y a quién, lo que compró cada mes, los costos que subieron frente a la compra anterior y lo que debe, con su vencimiento. Clientes: quiénes le compran más, cuánto le vendió a clientes que ya lo eran, a nuevos y al público general, y «Dejaron de venir» (45 días sin comprar), con «Escribirle» solo a quien aceptó recibir novedades. La vendedora no los abre; el encargado ve sus sedes; el contador, todo |
| Metas de venta | En el menú, Reportes, «Metas de venta» (`#metas`; plan Pro): la meta del mes del negocio, de cada sede y de cada vendedor; cuánto lleva, cómo cierra el mes a este ritmo y cuánto le falta vender por día. La raya marca por dónde debería ir hoy. «Va justo» si a este ritmo cierra entre el 85 % de la meta y la meta; con menos, «Va por debajo». Abajo, los meses anteriores en gráfico y en tabla. El dueño pone y cambia las metas de todo el negocio y el encargado las de su sede, con «Ver cambios»; la vendedora ve la suya y el contador solo lee. Inicio avisa desde el día 4 de una meta que va por debajo |
| Programa de puntos | En el menú, Clientes, «Programa de puntos» (`#puntos`; plan Premium): cuántos clientes tienen puntos y cuánto se entregó en canjes este mes; las reglas (cuántos puntos da cada sol, cuánto vale un punto, desde cuántos se canjea y cuándo vencen) y el nivel «Cliente frecuente». La lista de clientes con sus puntos y los que están por perderlos; canjear, que se entrega como vale, y ajustar a mano con motivo y PIN. Las reglas las cambia quien tiene el permiso de Ajustes |
| Campañas | En el menú, Clientes, «Campañas» (`#campanas`; plan Premium): cada campaña con su estado, a cuántos les llegó y cuánto le compraron después. «Nueva campaña» (`#campana-nueva`) va en tres pasos: a quiénes (los que no vuelven hace 30, 60 o 90 días, los que más compran, los que cumplen años, los que compraron una categoría, los que van a perder puntos o todos), qué mensaje, con la vista en el celular, y cuándo. Solo les llega a quienes aceptaron recibir mensajes, y cada mensaje dice cómo pedir la baja. Nada se manda de verdad |
| Gastos | En el menú, Dinero, «Gastos» (`#gastos`; plan Pro): «Resumen», con lo que falta pagar, lo gastado en el mes, en qué se fue y los últimos 6 meses; «Todos los gastos», con filtros de mes, sede y tipo; y «Gastos fijos», con «Ya lo pagué». «Anotar un gasto» pide el PIN de quien autoriza desde S/ 300. Anular un gasto pide un motivo: queda en la lista, marcado, y el dinero vuelve a su lugar. La vendedora ve lo que anotó hoy; el encargado, lo de hoy de sus sedes; el contador, todo, sin botones |
| Flujo de caja | En el menú, Dinero, «Flujo de caja» (`#flujo-de-caja`; plan Pro): lo que tiene hoy y lo que entra y sale en las próximas 8 semanas, con los sueldos y lo que pide la planilla. Marca la semana en que baja de su colchón y sugiere qué pago mover y qué cobrar. «Solo lo seguro» deja fuera lo estimado. La abre quien ve el costo y la ganancia |
| Bancos y conciliación | En el menú, Dinero, «Bancos y conciliación» (`#bancos`; plan Premium): una tarjeta por cuenta de banco y por billetera, con su saldo en Coddvisor, hasta qué día está conciliada y lo que falta; abajo, las conciliaciones de cada mes. «Conciliar» (`#conciliacion-…`): arriba, el saldo según su banco, el de Coddvisor y la diferencia. «Lo que falta» empieza por los montos distintos y sigue en dos columnas, lo que solo está en su extracto y lo que solo está en Coddvisor; cada renglón trae su motivo probable y su acción: emparejar, anotar un gasto, un cobro o un pago, o dejarlo pendiente. Cerrar con pendientes pide un motivo; una conciliación cerrada solo se lee, y reabrir la última pide un motivo. La ve quien ve los saldos y concilia quien paga a proveedores: el contador y el encargado solo la leen |
| Trabajadores | En el menú, Personal, «Trabajadores» (`#personal`; plan Pro): quién trabaja con usted, por sede, y, para quien ve sueldos, cuánto suman y cuánto le cuestan al mes; la tarjeta del régimen laboral del negocio, con el REMYPE. «Agregar trabajador» (`#trabajador-nuevo`) va en cinco pasos: quién es; puesto, sede y fecha; el contrato y el régimen que propone el sistema, con su costo; el sueldo, la asignación familiar, la pensión y cómo cobra; y «Lo que falta hacer hoy», como el T-Registro y el contrato firmado. La ficha (`#trabajador-dr`): lo que falta, sus datos, el contrato, el T-Registro con «Ya lo registré», los documentos, el sueldo con «Quién vio esto», la pensión y su historia; en «…», cambiar de puesto o de sede, cambiar el sueldo, renovar el contrato y registrar que dejó de trabajar, con su liquidación. «¿Cuánto cuesta contratar?»: un sueldo y los hijos dan el costo al mes y al año en cada régimen, lado a lado. El encargado ve a la gente de sus sedes sin sueldo ni documentos; el contador ve todo y no cambia nada |
| Asistencia | En el menú, Personal, «Asistencia» (`#asistencia`; plan Pro): quién llegó hoy, quién llegó tarde y quién no vino, y la semana y el mes de cada uno. «Marcar en la tienda» es el aparato del mostrador: cada persona toca su nombre y escribe su PIN. Corregir una marca crea una nueva y deja la anterior tachada al lado, con quién, cuándo y por qué. Es tardanza pasar de 10 minutos y es hora de más quedarse 30 minutos o más. «En la maqueta son las…» mueve el reloj para ver el día a otra hora. Nadie corrige ni aprueba lo suyo. Quien no maneja el personal ve «Mi asistencia» |
| Horarios | En el menú, Personal, «Horarios» (`#horarios`; plan Pro): la semana de cada sede por turnos, cambiar un turno, «Copiar la semana pasada» y «Avisar el horario por WhatsApp». Avisa lo que no cuadra: más de 48 horas, una semana sin día de descanso, tramos sin nadie, feriados y un horario que cambió después de avisarlo |
| Vacaciones y permisos | En el menú, Personal, «Vacaciones y permisos» (`#vacaciones`; plan Pro): los días que tiene cada uno según su régimen y los que va juntando, «Quién estará fuera» en las próximas semanas y los pedidos por aprobar. «Pedir días», aprobar, rechazar, retirar el pedido propio y anular lo aprobado con motivo: nada se borra, queda «Anulado». Lo que registra quien tiene el permiso, como un descanso médico, queda aprobado de una vez |
| Planilla | En el menú, Personal, «Planilla» (`#planilla`; plan Premium): la planilla del mes abierto, «Lo que no puede esperar» y los meses anteriores; «Calendario», con las boletas, la AFP, la PLAME, la gratificación y la CTS, y «Ya lo hice»; y «Mis boletas», para quien es trabajador. La planilla de un mes (`#planilla-2026-11`): los cinco pasos y cada trabajador con su detalle línea por línea; los días, las faltas y las horas de más salen de Asistencia. Cerrar y pagar piden el código del correo, y el dinero sale de un lugar como gasto de «Sueldos y propinas». Un mes cerrado no se cambia: un ajuste va al mes siguiente. La boleta (`#boleta-pago-2026-11-lc`): el documento, imprimirla, enviarla por WhatsApp y «Recibí mi boleta». La abre el propio trabajador o quien ve sueldos |
| Adelantos y préstamos | En el menú, Personal, «Adelantos y préstamos» (`#adelantos`; plan Pro): lo adelantado en el mes, lo que le deben en préstamos y lo que se descuenta en la planilla del mes; abajo, cada persona con sus adelantos de sueldo y sus préstamos, cuota por cuota. «Dar un adelanto de sueldo» dice cuánto recibe en la mano, cuánto ya se le adelantó y hasta cuánto se le puede adelantar. «Dar un préstamo» lo reparte en 2, 3, 4, 6 o 12 cuotas, desde este mes o los dos siguientes, y pide el código del correo. El dinero sale de un lugar como gasto de «Sueldos y propinas»; anularlo pide un motivo, y lo anulado en «Gastos» sale anulado aquí también. La planilla descuenta sola los adelantos y las cuotas de cada mes. Cada trabajador ve «Mis adelantos y préstamos» |
| Contratos | En el menú, Personal, «Contratos» (`#contratos`; plan Pro): si cada trabajador tiene su contrato al día, con los filtros «Sin firmar» y «Por vencer». El contrato de cada uno (`#contrato-lc`): «Armar el contrato» lo llena solo con los datos del negocio y del trabajador; se imprime, se envía por WhatsApp y, ya firmado, se guarda su foto. «Renovar» ofrece 3, 6 o 12 meses, o pasarlo a sin fecha de fin, con lo que pide la ley al lado. Ahí también se guardan sus otros papeles. La ficha del trabajador enlaza con su contrato y con sus adelantos. El encargado ve a la gente de sus sedes y cada trabajador ve el suyo, en «Mi contrato» |
| Aprobaciones a distancia | En el menú, Control, «Aprobaciones» (`#aprobaciones`; plan Pro). «Por aprobar»: lo que espera el visto bueno del dueño o del encargado (un descuento grande, una anulación, devolver sin comprobante, un ajuste de stock grande, una compra o un gasto caros), cuánto lleva esperando y, en rojo, lo que pasó su tiempo; «Aprobar» o «Rechazar» con motivo, con Deshacer. «Resueltas»: quién aprobó, cuándo y cuánto tardó. «Reglas»: qué pide visto bueno; las que ya están en «Reglas de su tienda» llevan allá. Cada uno aprueba solo lo de sus sedes y nunca lo que pidió él mismo. Como Lucía, «Sus solicitudes» y «Pedir un visto bueno». Con el plan Básico o con el módulo apagado, todo vuelve al PIN en persona |
| Historial de cambios | En el menú, Control, «Historial de cambios» (`#bitacora`; plan Premium): quién cambió qué y cuándo en todo el negocio, por día, con el antes, el después y el enlace a la pantalla donde pasó. Filtros de persona, tema, sede y fechas, el buscador y «Delicados»: un precio que baja 20 % o más, un ajuste a mano de 10 prendas o más, un cierre de caja con diferencia, un comprobante anulado, un PIN en pausa o una baja. Solo se lee. Cada uno ve lo que sus permisos y sus sedes le dejan ver: el encargado, los precios, el stock, las cajas y los comprobantes de su sede. Descargarlo pide «Exportar todo» |
| Libro de Reclamaciones | En el menú, Control, «Libro de Reclamaciones» (`#reclamos`; todos los planes): lo que espera respuesta, con su plazo en días hábiles, lo respondido y todo; el QR y el aviso de cada sede para imprimir. Un reclamo (`#reclamo-…`): la hoja, su plazo, la venta y quién la leyó. Se responde eligiendo qué se ofrece y por dónde; una respuesta no se edita: se agrega otra. La hoja que llena el cliente desde su celular, sin menú, es `#libro-reclamaciones-gam` |
| Vencimientos | En el menú, Control, «Vencimientos» (`#vencimientos`; todos los planes): la licencia, Defensa Civil, el alquiler, el certificado digital, los extintores y el seguro de cada sede, con su fecha y a quién le avisa. «Ya lo renové» guarda la historia y el documento; «Ya no aplica» lo aparta sin borrarlo |
| Campos a su medida | En Ajustes, «A su medida», «Campos a su medida» (`#ajustes-campos`; plan Premium): los datos propios del negocio en cada ficha (producto, cliente, proveedor, venta, compra y trabajador), con su tipo, si es obligatorio, dónde se ve y en cuántos registros está lleno. Se agregan con la vista previa de la ficha, se ordenan y se apagan sin perder lo escrito; trae ideas de un clic y dice lo que SUNAT no deja quitar ni renombrar |
| Sus documentos | En Ajustes, «A su medida», «Sus documentos» (`#ajustes-plantillas`; plan Premium): su logo y su color, y los siete papeles (cotización, orden de compra, ticket, boleta o factura, guía, vale y boleta de pago), cada uno con su miniatura. En uno (`#ajustes-plantilla-cotizacion`): el papel, el logo y su tamaño, el color, los datos del negocio y los textos al pie, para todas las sedes o para una, con la vista previa al instante. Lo que pide la norma sale fijo, con candado. Solo los cambia quien tiene el permiso de Ajustes |
| Automatizaciones | En Ajustes, «A su medida», «Automatizaciones» (`#automatizaciones`; plan Premium): tareas que el sistema hace solo, cada una dicha en una frase y con su interruptor. «A sus clientes»: recordar un cobro, avisar que una separación está por vencer y saludar por su cumpleaños con un vale. «A usted y a su equipo»: avisar el poco stock, mandar el resumen del día, avisar cuando una caja cierra con diferencia y recordar un contrato o un vencimiento. «Por revisar» junta lo que no salió y lo que necesita un dato. Cada una se cambia, se prueba («Probar ahora» dice a quién le tocaría hoy) y muestra lo que hizo; «Armar una propia» va con tres selectores: cuándo, si y entonces. Las cambia solo quien maneja los Ajustes; los demás las ven sin poder cambiarlas |
| Integraciones | En Ajustes, «A su medida», «Integraciones» (`#integraciones`; plan Premium): conectar el negocio con lo de afuera, sin nombrar marcas, y decidir qué datos salen. «Su contador» (`#integracion-contador`): cada mes le llega a su correo la hoja con las ventas, las compras y los asientos. «Hojas de cálculo» (`#integracion-hojas`): una descarga programada, cada semana o cada mes. «Su banco», para conciliar. «Otro sistema» (`#integracion-otro-sistema`): llaves de acceso de solo lectura o de lectura y escritura, que piden el código del correo y se muestran una sola vez; y avisos a otro sistema cuando hay una venta, un cobro, un cambio de stock, un cliente nuevo o el cierre de una caja. Todo con Deshacer. La abre solo quien maneja los Ajustes. Nada se conecta de verdad |
| Inicio con todo prendido | Cada módulo suma a Inicio hasta dos avisos de lo que no puede esperar, y dice cuántos más hay. Si los renglones pasan de nueve, se ven ocho y «Ver todos» abre el resto |

## Qué está simulado

- Entrar con Google, el correo con el código y el enlace del correo para la
  contraseña nueva: no sale nada. La fila «Google no responde» y «Abrir el
  enlace del correo» existen solo en la maqueta.
- Los mensajes por WhatsApp y por Instagram (recordatorios, vales, pedir el
  pago, el catálogo, el reporte de una consignación): no sale nada, se anota.
- Los comprobantes electrónicos, las notas de crédito, las bajas y las guías:
  se dibujan, no se envían a SUNAT. La respuesta llega a los pocos segundos y
  el servicio de emisión que «no responde» vuelve a los pocos reintentos.
- Las guías de los traslados de ejemplo están en la lista de «Guías»,
  numeradas por fecha, y cada una enlaza a su traslado. La guía de un traslado
  nuevo se crea y queda enlazada igual.
- El PDF y el archivo de SUNAT de un comprobante: avisan lo que haría el
  sistema.
- Imprimir (tiques, vales, etiquetas, el código QR del mostrador, la prueba de
  la tiquetera), exportar y descargar: avisan lo que haría el sistema. «Buscar»
  una tiquetera no toca ningún aparato.
- La hoja de cálculo: cualquier archivo carga el de ejemplo.
- El código del correo y el PIN de caja: sirve cualquier código de 6 números.
  Con 000000 el PIN falla. Al entrar, 000000 no coincide y 999999 está vencido.
- La huella o Face ID: el botón la da por buena.
- Los datos del RUC: siempre sale el mismo nombre y el Nuevo RUS, salvo con el
  RUC 10000000014, que simula que SUNAT no responde.
- Sin internet: se prueba desde el «…» del punto de venta; las ventas quedan
  «por subir» y suben al volver, y las notas quedan en la caja hasta entonces.
- Los planes: sus nombres, derechos y precios son de ejemplo. Cambiar de plan,
  sumar extras o cambiar cómo paga no cobra nada: se anota el pago con una
  factura de ejemplo. Lo vendido en el año suma un monto de ejemplo a los 30
  días de ventas.
- La cotización del plan Personalizado: se anota el pedido y no sale ningún
  mensaje.
- Los asientos de «Para su contador»: se arman de las ventas, cobros y gastos
  de ejemplo con siete cuentas de muestra.
- La cámara del celular: «lee» una talla y color al azar con stock. «Leer con
  la cámara», en los códigos de barras de un producto, pone un código de
  ejemplo.
- El aparato perdido: intenta subir sus ventas apenas se marca, para ver el
  caso en «Por resolver» sin esperar.
- El archivo de «Sus datos»: se prepara en un segundo y no se baja nada.
- Los 30 días para irse: la cuenta corre, pero nada se borra.
- Los canales: conectar WhatsApp o Instagram es guardar un número o un
  usuario; no se conecta nada. Los pedidos entran con «Anotar un pedido» o con
  «Para probar la maqueta». El enlace de pago no cobra: «Probar que pagó» lo
  da por pagado.
- La tienda en línea: su dirección es de ejemplo y no existe. Lo que ve el
  cliente se dibuja dentro de la maqueta.
- Los pagos: pagar a un proveedor, a un taller, una consignación o una
  comisión no mueve dinero; se anota. Un pago programado nunca sale.
- La importación: el tipo de cambio y las tasas son de ejemplo. Los
  proveedores del extranjero, los talleres y los transportistas son inventados.
- «Quién vio qué»: trae consultas de ejemplo; las que usted hace en la maqueta
  se suman.
- «Deshacer» quita la fila recién creada. En el sistema real nada se borra:
  se anexa el movimiento contrario.
- Las ventas de ejemplo de «hoy» tienen hora fija y pueden quedar después de
  la hora real.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `index.html` | La página y la franja de la maqueta |
| `estilo.css` | Todo el estilo; toma los colores de `marca/colores.css` |
| `datos.js` | Lo que en el sistema serían datos: impuestos, medios de pago, atributos, plazos, los planes y lo que abre cada uno, los permisos, qué permiso pide cada acción y cada pantalla, los roles de fábrica y las reglas de la tienda |
| `iconos.js` | Los íconos (Lucide) y las marcas de WhatsApp y Google |
| `nucleo.js` | Rutas, datos de ejemplo, formatos, paneles, avisos con deshacer, el buscador, el menú con sus grupos y sus candados, la lista de «Pantallas», la pantalla «Esto viene con el plan…» y el permiso de cada acción: no dibuja el botón que el rol no trae, no ejecuta su clic y pone «Esto no está en su rol» en la pantalla que no trae |
| `entrar.js` | Entrar, el código del correo, la contraseña nueva, «Google no responde» y elegir negocio |
| `inicio.js` | Inicio, «Por resolver» con el número de operación repetido y los renglones de lo que espera en otras pantallas |
| `ventas.js` | Lista, cobro, ficha con «Ante SUNAT», devolución con dinero o con vale, y anulación con baja o nota de crédito |
| `pdv.js` | El punto de venta: productos, la venta, en espera, PIN y autorizaciones, equipo de piso, modos de venta, sin internet, promociones y precio por mayor, separar, usar un vale y el límite de saldo |
| `emitir.js` | Ola 2: los comprobantes y su estado ante SUNAT, la nota de crédito, la baja, las guías de remisión (también la de un traslado y la de una feria) y la tiquetera |
| `tienda.js` | Ola 3: separaciones, vales, etiquetas, promociones y precio por mayor, comisiones, conteos y reposición |
| `canales.js` | Ola 4: WhatsApp e Instagram, pedidos, tienda en línea, ferias, traslados, confección y consignación |
| `compras.js` | Lista, registrar compra con el costo por prenda o por lote, la cuadrícula de talla y color, confirmar llegada, pagar; de la ola 4, las importaciones y los pagos a proveedores |
| `productos.js` | Catálogo, ficha con el código de barras de fábrica y la historia del costo, quién ve el costo y quién cambia los precios, crear producto, separar por talla o color con stock, ajustes de stock por aprobar, atributos, cargar desde hoja de cálculo |
| `alta.js` | Abra su negocio: el RUC y su comprobación, el régimen y las series |
| `equipo.js` | Su equipo, roles y permisos, «Quién vio qué», soporte y seguridad, y el código del correo para lo delicado |
| `clientes.js` | Clientes y proveedores, estado de cuenta, hasta cuánto puede deber cada cliente, sus separaciones y vales, quién vio una deuda y recordatorios |
| `dinero.js` | Cobros y pagos, la lista de «Le deben» según el permiso, su dinero por lugar, el cierre de caja y el día de cada sede |
| `reportes.js` | Reportes y sus gráficos, «Compare con su aplicativo», completar el costo y los asientos |
| `ajustes.js` | Ajustes, cambiar de régimen, sedes y cajas, medios de cobro, reglas de su tienda, su plan, los módulos que se prenden y se apagan, Ayuda y Privacidad |
| `gestion.js` | Propuesta: cotizaciones y órdenes de compra |
| `gastos.js` | Propuesta: gastos y flujo de caja |
| `reclamos.js` | Propuesta: Libro de Reclamaciones y vencimientos del negocio |
| `personal.js` | Propuesta: la base del personal. Lo que manda la ley laboral como datos con su fecha y su norma, los trabajadores de ejemplo y las cuentas de sueldo, descuentos y aportes |
| `trabajadores.js` | Propuesta: la lista de trabajadores, el alta guiada, la ficha y cuánto cuesta contratar |
| `asistencia.js` | Propuesta: asistencia, horarios, y vacaciones y permisos |
| `planilla.js` | Propuesta: la planilla del mes, las boletas de pago y el calendario de obligaciones |
| `contratos.js` | Propuesta: contratos, adelantos de sueldo y préstamos del personal |
| `informes.js` | Propuesta: los reportes de inventario, de compras y de clientes, y las metas de venta |
| `control.js` | Propuesta: aprobaciones a distancia y el historial de cambios |
| `fidelidad.js` | Propuesta: el programa de puntos y las campañas |
| `bancos.js` | Propuesta: bancos y conciliación |
| `personalizar.js` | Propuesta: campos a su medida y sus documentos |
| `automatizar.js` | Propuesta: automatizaciones e integraciones |
| `ayuda-pantallas.js` | Propuesta: «Cómo se usa» de cada pantalla, en pocas líneas, y las novedades del sistema |

## Lo que queda por decidir

Todo lo que en pantalla lleva la marca «Propuesta» es una decisión que la
maqueta tomó para poder dibujarse: un plazo, un porcentaje, quién autoriza.
Aquí está reunido por tema, junto con lo que debe confirmar un contador o un
abogado y lo que todavía no convence.

### Lo confirma un contador o un tributarista

- **Los plazos de SUNAT.** La maqueta da 3 días a la factura, 7 a la boleta y
  1 a la guía de remisión, este último sin respaldo. Avisa un día antes de que
  venza.
- **La baja.** Se puede dar de baja hasta 7 días después. La boleta va en la
  lista del día, que sale a las 22:00, y la factura sale sola, en segundos. Que
  sea baja o nota de crédito depende de si el cliente se llevó el comprobante.
- **Los números.** Si el número de un documento que se deshizo antes de salir
  vuelve a la serie y se reusa. Un comprobante rechazado se vuelve a emitir con
  número nuevo.
- **Las series y los códigos.** BC01 y FC01 para la nota de crédito y T001
  para la guía; el código de SUNAT de cada motivo. La guía de un traslado a una
  feria usa el código 18 del catálogo 20 de SUNAT, «Traslado por emisor
  itinerante de comprobantes de pago». El código y el nombre se leyeron del
  anexo 8 de la R.S. 000240-2024; no se revisó si el anexo de 2026 lo cambia.
  Falta que un contador confirme que ese es el motivo que corresponde a una
  feria.
- **Los decimales del costo.** Al repartir el total de un lote, la maqueta
  muestra cuatro decimales solo cuando los céntimos no alcanzan; el costo
  promedio todavía se redondea a dos. El flete de una compra local no está
  dibujado.
- **Qué emite cada régimen.** La caja da solo boleta al Nuevo RUS, y boleta y
  factura a los demás.
- **El adelanto y el vale ante SUNAT.** Si el adelanto de una separación lleva
  su propio comprobante, cómo va un vale en el comprobante y si un vale puede
  ir a nombre de «Público general».
- **El envío de un pedido** se cobra aparte y no va en el comprobante.
- **La importación.** El arancel de 6 %, el IGV y la percepción de 3.5 % son de
  ejemplo, igual que los regímenes que descuentan el IGV. El flete, el seguro y
  los gastos se reparten entre las prendas según su valor. Las cuotas en
  dólares quedan al tipo de cambio del día del registro, y el costo por prenda
  no se recalcula si los gastos cambian después de que llegó.
- **La comisión pagada** se anota como un gasto de «Sueldos y propinas».
- **El cambio de régimen.** Se deshace solo el mismo día o mientras no rija, y
  se guarda un solo cambio futuro a la vez.
- **El RUC por comprobar.** Si ese negocio puede anotar ventas como uno sin
  RUC, qué régimen vale mientras SUNAT no responde y si el RUC se puede
  corregir en Ajustes mientras tanto.
- **Las ventas de S/ 5 o menos**: SUNAT permite no entregar boleta si el cliente
  no la pide, pero luego hay que resumirlas en boleta al final del día. No se
  dibujó; falta ver si los negocios de prueba venden por esos montos.
- **Cuándo se avisa del régimen** (RF-TRI-03) depende de lo que diga el
  tributarista: no se dibujó. El aviso de lo que no cabe (RF-TRI-05) sí: lee
  los topes del Nuevo RUS de un dato con su vigencia y su norma.
- **Los asientos** (RF-CON-01) usan cuentas de muestra: el plan de cuentas y
  qué asiento lleva cada operación los define el contador.
- **Las cifras del personal** son datos con su fecha y su norma
  (`leyLaboral`, en `personal.js`), tomadas del informe de arquitectura: el
  sueldo mínimo de S/ 1,230 desde el 1-oct-2026 (y el anterior, S/ 1,130), la
  asignación familiar del 10 %, EsSalud 9 %, el SIS de S/ 15, la ONP 13 %, la
  AFP 10 % más 1.37 % de seguro y la comisión de cada una, la gratificación con
  su 9 % y la CTS por régimen (micro, pequeña y general). Las confirma un
  contador, junto con la norma citada en cada línea de la planilla.
- **La planilla.** El cronograma de la PLAME por último dígito del RUC es de
  ejemplo. La liquidación de quien deja de trabajar (vacaciones truncas,
  gratificación y CTS del periodo) se calcula solo como muestra. La renta de
  quinta solo avisa si a alguien le toca (desde 7 UIT de S/ 5,500); no se
  calcula. El mes se cuenta de 30 días. Las faltas, los permisos sin pago y las
  horas de más proponen un monto, pero no se descuentan ni se pagan solos.
- **El régimen de cada trabajador.** Quien entra después de que el negocio se
  inscribió en el REMYPE toma el régimen del negocio; quien ya estaba sigue en
  el general. La baja en el T-Registro vence el primer día hábil después del
  último día de trabajo.

### Lo confirma un abogado

- **Los 30 días para irse y lo que se borra después** (RF-DAT-03) dependen de
  lo que diga el abogado; borrar los nombres es de la ola 4. Por eso se marcan
  «Propuesto». Solo la dueña principal avisa que el negocio se va.
- **Cuánto se guarda de «Quién vio qué».** La pantalla muestra 30 días y el
  registro se guarda 12 meses.
- **El periodo de prueba** de 3 meses y los plazos sugeridos de un contrato
  (3, 6 y 12 meses), los papeles que se piden al contratar (el contrato
  firmado, la copia del DNI y la declaración de asignación familiar) y cómo
  queda el acuse de la boleta de pago (por WhatsApp, en el sistema o firmado
  en papel).
- **Los datos del personal.** El encargado ve a la gente de su sede con el DNI
  a medias y sin sueldo, pensión ni documentos; quién abre un sueldo queda
  anotado. Falta confirmar cuánto tiempo se guardan las marcas de asistencia y
  las boletas.

### Comprobantes, notas de crédito y guías

- **El rótulo «Corregir una venta (nota de crédito)»** está por decidir con la
  fundadora.
- **Quién hace una nota de crédito a mano.** El permiso nuevo lo trae el
  encargado, con PIN. Corregir un comprobante rechazado no pide autorización.
- **Los tiempos del envío.** Un documento espera 8 segundos antes de salir,
  para poder deshacerlo; si el servicio no responde, se reintenta cada 5
  minutos; la lista del día sale a las 22:00.
- **El cierre de caja con comprobantes pendientes** avisa y deja cerrar igual.
  Cuenta los de todo el negocio, no los de esa caja.
- **La tiquetera.** Que abra el cajón al cobrar en efectivo y que el pie del
  tique diga el plazo para cambios.
- **El peso de la guía** se sugiere con un peso por categoría.

### Vender y cobrar

- **El cobro con dos medios** funciona, pero pide pensar: falta probarlo con
  alguien que cobra todo el día.
- **El tope de descuento del encargado** no lo fija RF-VEN-03: en la maqueta
  descuenta sin tope, como el dueño.
- **El límite de saldo por cliente** viene apagado. Quien no tiene uno propio
  usa S/ 500. Pasarlo avisa o pide PIN, según la regla.
- **El cambio por otra prenda** solo deja elegir otra talla o color del mismo
  producto al mismo precio. Una prenda de otro precio se devuelve, con dinero
  o con un vale, y se vende aparte.
- **Las ventas en espera al cerrar la caja.** Hay que decidir cada una, si
  queda para mañana o se descarta, antes de cerrar. Quien cierra sin ver lo
  esperado ve esas ventas, pero no cuánto cobró cada persona.
- **Dos cobros con el mismo número de operación.** Las dos salidas: un número
  mal anotado, o un solo pago y el otro perdido con el PIN del dueño.
- **«Por resolver».** Desde tres casos iguales se juntan en un renglón, y lo
  que espera en otras pantallas sale como un renglón con su enlace.
- **Comparar con el aplicativo.** «No lo encuentro» deja el cobro por
  confirmar, y «Ya comparé» se anota por día, por billetera y por sede.
- **Completar una nota** solo hace el reverso de verdad para un cambio, una
  devolución o una anulación con su venta. Un ingreso o un ajuste anotado sin
  internet se resuelve a mano en «Por resolver»; falta ver si conviene abrir
  la compra o el ajuste ya llenos.
- **Sin RUC se vende y queda anotado** (RF-TRI-01): no se entrega nada al
  cliente. Falta ver cómo acompañar a quien todavía no saca su RUC.
- **Con RUC en otro régimen, antes de la boleta electrónica** (RF-TRI-06): la
  maqueta deja cargar el catálogo y avisa por qué todavía no se vende. Es un
  modo de venta más, para poder verlo; en el sistema lo decide el régimen.

### Separaciones y vales

- **La separación.** Adelanto mínimo de 30 %, 15 días de plazo y aviso 3 días
  antes. Al vencer se propone un vale; también se puede devolver o dejar el
  adelanto para la tienda. Dar más días o decidir el adelanto pide el PIN del
  encargado. La venta que sale de una separación respeta el precio del día en
  que se separó.
- **El vale.** Dura 90 días y avisa 30 días antes de vencer. Crear o anular
  uno a mano pide el PIN del dueño.

### Promociones y precios

- **Las promociones.** Tope de 70 % de descuento; una sola promoción por
  prenda, la que más le conviene al cliente; cambiar el precio a mano quita la
  promoción; el encargado crea promociones para todas las sedes.
- **El precio por mayor** cuenta las prendas por modelo, sin mirar la talla ni
  el color. No hay listas de precios por cliente: se dejaron fuera a propósito
  hasta oír a los primeros negocios.
- **El precio por talla o color** está en una pestaña aparte; puede que el
  dueño lo busque al crear el producto.

### Stock: ajustes, conteos, reposición y traslados

- **Los ajustes de stock.** De fábrica solo el dueño ajusta sin esperar a
  otro; lo de los demás queda propuesto hasta que otra persona lo aprueba.
  Propone quien ajusta stock o vende, y puede retirar lo que propuso. Aprueba
  quien tiene el permiso de stock, trabaja en esa sede y no lo propuso: falta
  decidir si aprobar merece un permiso propio. Ajustar directo mientras hay un
  ajuste propuesto para la misma prenda solo se avisa.
- **Dos caminos para aprobar una diferencia de stock.** El conteo se aprueba
  con PIN y su regla; el ajuste, en «Ajustes de stock». Falta decidir si se
  juntan.
- **«Ajustes de stock» no tiene fila en el menú.** Se llega desde Inicio, el
  catálogo, el producto y el buscador. Queda anotado para la fundadora.
- **El código de barras de fábrica** es único: uno repetido no se guarda. Los
  largos que acepta (8, 12, 13 y 14 números) son un dato.
- **Separar un producto con stock.** Una talla o un color a la vez. Se bloquea
  mientras haya compras por recibir, prendas separadas, pedidos por entregar o
  prendas en una feria: puede ser muy duro para una tienda con ferias largas.
  Los precios por talla o color se heredan; los códigos de fábrica de lo
  anterior no, y habría que ofrecer a cuál pasan. Bajar un nivel, es decir,
  quitar la talla o el color, no está dibujado.
- **La misma hoja de cálculo** se reconoce solo si es idéntica: con una fila
  cambiada pasa como nueva.
- **Los conteos** son a ciegas. Aprobar las diferencias pide motivo y el PIN
  del encargado, y no aprueba quien contó. Las zonas de cada sede son un dato:
  falta poder cambiarlas en Ajustes.
- **La reposición** mira 4 semanas de ventas y propone cubrir 4. Alerta en
  rojo cuando quedan 7 días de stock y en ámbar cuando quedan 14.
- **Los traslados.** Recibe quien tiene el permiso de trasladar o quien vende
  en la sede que recibe. Dar mercadería por perdida pide el PIN del dueño. Lo
  que llega de más se descuenta del origen y puede dejarlo en negativo:
  alguien debería verlo como alerta.
- **Crear un producto desde la compra** solo copia tallas y colores de otro
  producto o lo deja en uno solo. Si trae tallas nuevas, se agregan después en
  su ficha. Falta ver con dueños si eso alcanza o si piden elegirlas ahí mismo.
- **Una sede nueva** solo aparece en Ajustes; el resto de la maqueta sigue con
  las dos sedes de ejemplo.

### Comisiones

- **Cómo se calculan.** Por quincena, sobre lo vendido menos lo devuelto, con
  porcentajes de ejemplo. La comisión en contra pasa al periodo siguiente.
  Cambiar el cálculo pide el código del correo.
- **Un periodo ya pagado.** Falta decidir qué pasa con él si después cambia la
  forma de calcular.

### Canales: WhatsApp, Instagram, pedidos y tienda en línea

- **Coddvisor no lee los chats** de WhatsApp ni de Instagram: la persona anota
  el pedido. Lo que se compra en la tienda en línea sí entra solo. Está por
  confirmar con la fundadora.
- **Separar para un pedido** dura 48 horas. Cancelar un pedido ya pagado pide
  el PIN del encargado. Traer la prenda de otra sede pide el permiso de
  trasladar. Los plazos de envío y la hora de llegada son de ejemplo.
- **Devolver el dinero de un pedido pagado** no deja rastro en «Su dinero»:
  solo queda escrito en el pedido.
- **La entrega a domicilio.** Las zonas y sus costos, de S/ 10 a S/ 25, son de
  ejemplo.
- **Sin conexión** se muestra en el punto de venta, pero no qué pasa con el
  stock que ve la tienda en línea mientras la caja está desconectada.

### Ferias, confección, consignación e importación

- **La feria.** Su caja abre con S/ 100 de sencillo. La mercadería que está en
  una feria no cuenta en el stock de las sedes (la ficha del producto la
  muestra aparte), y sus ventas no entran a la lista de ventas. Un gasto que
  no salió de la caja de la feria dice «Se pagó aparte» y no sale de ningún
  lugar en «Su dinero». La vendedora que
  atiende la feria vende y abre su caja, pero no puede regresar lo que sobró
  ni dar la feria por terminada, aunque es ella quien está ahí.
- **La consignación.** La tienda se queda con 25 % y se liquida cada 15 días.
  La comisión se calcula sobre el precio pactado. El punto de venta no
  distingue las prendas que otros le dejaron en consignación: por eso «Anotar
  lo vendido» se hace a mano y no mueve el stock, que ya bajó en la caja.
- **La confección.** Una orden a un taller se espera en 14 días.
- **La importación nueva.** Adelanto de 30 %, saldo a 30 días y llegada en 45
  días. Las etapas son en fábrica, en camino, en aduana y llegó.

### Pagos a proveedores

- **Un pago programado no sale solo**: ese día el sistema avisa y la persona
  lo confirma.
- **Quién paga.** Ve la pantalla quien ve la ganancia. Paga quien tiene el
  permiso nuevo, que de fábrica trae solo el dueño, y además escribe el código
  del correo.

### Permisos y «Quién vio qué»

- **Los permisos nuevos y quién los trae de fábrica.** El encargado: nota de
  crédito a mano, pedidos, promociones, aprobar un conteo que no contó,
  trasladar, ver deudas y su propia comisión. El vendedor: pedidos, recibir un
  traslado en su sede, ver la deuda al cobrar y su propia comisión. El
  contador: ver deudas. Solo el dueño: pagar a proveedores, conectar los
  canales y ver quién vio qué.
- **Lo que no tiene permiso propio.** Confección, consignación, importación,
  guías y reposición usan permisos que ya existían. Registrar una compra o una
  importación, «Comprar más» y crear un proveedor piden el de ingresar
  mercadería. Emitir una guía lo hace quien vende, traslada o ingresa
  mercadería. El límite de un cliente lo cambia quien cambia las reglas de la
  tienda.
- **Recordar un cobro** pide el permiso de ver deudas y el de vender: cambia
  lo que puede hacer una vendedora, y un contador no recuerda cobros.
- **Qué ve quien recibe mercadería sin ver costos.** El encargado registra
  compras y confirma llegadas, pero la regla de fábrica no le muestra costos.
  Hoy la ficha de una compra le muestra costos, totales y pagos, y el
  formulario trae escrito el costo anterior. Falta decidir qué ve.
- **El menú no cambia con el rol.** Todos ven las mismas filas y la pantalla
  dice lo que su rol no trae. Falta decidir si una vendedora debe ver filas
  como «Pagos a proveedores» o «Reportes».
- **«Su equipo» y la ficha de otra persona** las ve solo quien tiene el
  permiso del equipo; cada quien ve su propia ficha. El encargado ve hoy a
  todo el equipo y el panel de invitar le ofrece todos los roles y sedes:
  falta decidir si ve y suma solo a la gente de sus sedes, como dice su
  permiso.
- **Crear o cambiar un rol y decidir si soporte entra** piden el permiso del
  equipo en un rol de todo el negocio. Así el encargado, que trabaja en sus
  sedes, no lo hace. Es una propuesta.
- **Descargar una lista entera** (ventas, productos, clientes, proveedores,
  compras, cobros y pagos a proveedores) pide «Exportar todo». Ni el encargado
  ni el contador lo traen de fábrica: el contador descarga los reportes. Falta
  decidir si las cuentas por cobrar y por pagar cuentan como reportes para él.
- **Una vendedora ve todas las ventas** en «Ventas hechas», aunque sus cifras
  de arriba son solo las suyas. Falta decidir si ve solo las de su turno, como
  en Reportes.
- **Corregir, reenviar o dar de baja un comprobante** y empezar una nota de
  crédito a mano piden el permiso de vender; la nota la autoriza un PIN.
  Falta decidir si merecen un permiso propio.
- **Qué se anota en «Quién vio qué».** Mirar lo propio no se anota. Volver a
  abrir lo mismo antes de 30 minutos no suma una fila. Abrir una lista cuenta
  como ver a todos. El aviso sale cuando alguien abre los datos de 5 personas
  en 30 minutos, y solo se ve en «Su equipo».
- **La deuda con un proveedor** se ve en su ficha sin el permiso de ver el
  costo y la ganancia, y no se trata como dato delicado.
- **Quién ve la ganancia y las cifras de Inicio.** Lo ganado en una venta,
  «Usted ganó» en «Ventas hechas», «Ganó» en Inicio y el costo en los
  productos de un proveedor los ve solo quien tiene el permiso de ver costo y
  ganancia, o cualquiera cuando la regla del vendedor está prendida. Las
  cifras de Inicio van por permiso: «Cuánto tiene» la ve quien ve lo esperado
  al contar la caja o quien ve costo y ganancia; «Lo que le deben», quien ve
  deudas; «Lo que usted debe», quien ve los pagos a proveedores. A quien no ve
  saldos le salen «Usted vendió hoy» y «Su caja». Falta decidir si el
  encargado debe ver lo que hay en Yape y en el banco, o si los saldos merecen
  un permiso propio.
- **Desconectar un aparato** lo puede hacer el dueño y también el encargado de
  esa sede, con el mismo permiso que conecta uno nuevo. RF-NEG-08 dice «el
  dueño»: falta decidir si el encargado puede, porque un robo no espera.
  Sumar o no las ventas que quiso subir sí lo decide solo el dueño.
- **Exportar todo es solo del dueño**: el contador descarga los reportes, pero
  no todo, ni el historial de cambios. Falta ver si un contador externo
  necesita el archivo completo.
- **Los roles a medida** son de la ola 3; aquí se dibujan para ver si se
  entienden.
- **La invitación vence a los 7 días**: es un supuesto para probar, no una
  decisión.

### Entrar y abrir el negocio

- **Quien entró siempre con Google** y no tiene contraseña la crea con «Olvidé
  mi contraseña» cuando Google no responde.
- **Un código vencido** solo deja pedir otro.
- **Se quitó la app de códigos**: RF-NEG-02 pide un código al correo para lo
  delicado. Si se quiere volver a ofrecer la app, es un cambio a ese
  requerimiento.
- **Entrar con Apple** está en el stack, pero RF-NEG-01 no lo nombra: falta
  decidir si va en la ola 1.
- **Abrir un negocio no muestra la verificación contra robots**: en el sistema
  va, pero no se dibujó.

### Ajustes, planes y el menú

- **Los planes** son de ejemplo: los nombres, los derechos y los precios los
  define la empresa. También son propuestas, sin requerimiento todavía: qué
  funciones trae cada nivel, que subir valga desde hoy y bajar desde el próximo
  cobro, la prueba de 14 días una sola vez, los extras, el pago anual con
  descuento y que el plan Personalizado se cotice por WhatsApp en un día hábil.
- **Lo que el plan no trae se ve con candado** en el menú, en vez de
  esconderse: el dueño sabe que existe y lo prueba con un toque. Falta ver con
  dueños si en el plan Básico tanto candado molesta.
- **Qué va en cada plan** se reordenó el 7-dic-2026 por pedido de la
  fundadora: el Básico con lo básico, el Pro con más opciones y privilegios, y
  el Premium con todo. El reparto de arriba es una propuesta: falta que la
  empresa lo confirme función por función, con sus precios y sus topes.
- **Los comprobantes electrónicos están en el plan gratis**, con un tope de
  100 al mes. Falta decidir si el gratis emite o solo anota la venta.
- **Los módulos se prenden y se apagan** en Ajustes. Falta decidir si un
  negocio nuevo nace con todo prendido, como hoy, o solo con lo básico y una
  pregunta al abrir («¿tiene personal?», «¿vende por WhatsApp?»). También si
  apagar un módulo debe esconder los botones que llevan a él desde otras
  pantallas (hoy se quitan los enlaces, no todas las acciones).
- **El menú creció a 56 filas.** Con los grupos cerrados se ven 10, más
  Ajustes y Ayuda al pie; con el plan Básico, 35 llevan candado. Falta probar
  con dueños si se entiende o si conviene nacer con menos y sumar.
- **«Su equipo» y «Roles y permisos» pasaron al menú** el 7-dic-2026, a
  pedido de la fundadora: estaban dentro de Ajustes y se usan a diario. Quedan
  en Personal, junto a los trabajadores. Falta decidir si la persona que entra
  al sistema y el trabajador de la planilla son una sola ficha: hoy son dos, y
  la ficha del trabajador solo enlaza con su cuenta.
- **Las pantallas de las olas 2 a 4** salieron del documento de referencia,
  porque sus requerimientos todavía no están escritos uno por uno. Cuando se
  escriban, hay que cruzarlos con la maqueta: pueden faltar pantallas.
- **Qué pide el código del correo.** Agregar una caja y cambiar de régimen lo
  piden; agregar un medio de cobro o un lugar, no.
- **El cupo de cajas** solo avisa: la caja se agrega igual.
- **Un lugar del dinero** no se puede apagar; un medio de cobro sí.
- **El menú abre un grupo a la vez** y sus filas quedaron más bajas, con una
  sombra cuando hay más por ver. Queda anotado para la fundadora.
- **Inicio con todo prendido.** Con los módulos nuevos, Inicio junta más de 20
  avisos y se ven los 8 más graves. Lo que frena el stock, como un conteo o un
  ajuste por aprobar, queda en «Ver todos» detrás de los avisos rojos. Falta
  decidir el orden: por ejemplo, un renglón por tema, o primero lo que frena la
  operación.

### Reportes

- **Cuando falta el costo de una prenda**, Reportes lo avisa y deja
  completarlo, pero la ficha de la venta e Inicio todavía muestran la ganancia
  como total. Completar el costo también lo pone en lo ya vendido.
- **El turno del vendedor** muestra lo que atendió y lo que cobró él; si la
  venta la cobró otro en caja, lo dice. Falta ver si el vendedor prefiere ver
  solo lo que atendió.
- **Los colores de los gráficos en modo oscuro** no pasan la prueba de
  luminosidad con los tonos de la marca: es una decisión de marca pendiente.

### Reportes ampliados y metas de venta (propuesta)

- Una talla o un color «no se mueve» si no se vende hace 20 días; un modelo
  «sí se vende» si vendió 15 prendas en 30 días. Un costo «subió» desde el 1 %
  frente a la compra anterior al mismo proveedor. Un cliente «dejó de venir» a
  los 45 días sin comprar, y «Escribirle» no vuelve a salir hasta 7 días
  después. Son datos.
- Los movimientos de un producto no llevan saldo: en la maqueta, el stock de
  ejemplo no nace de esos movimientos. En el sistema real, sí.
- Una meta «va justo» si a este ritmo cierra entre el 85 % de la meta y la
  meta; con menos, «va por debajo». Inicio avisa desde el día 4 del mes.
- Las metas las pone quien maneja el equipo: el dueño en todo el negocio y el
  encargado en su sede.
- Escribirle a quien dejó de venir es mandarle una novedad: solo se le escribe
  a quien aceptó recibirlas. Que alguien vio desde aquí lo que debe un cliente
  queda anotado, como en las demás pantallas.

### Cotizaciones y órdenes de compra (propuesta)

- **Una cotización vale 7 días** (se elige entre 3, 7, 15 y 30) y avisa el
  día antes. Al pasar a venta, los precios cotizados quedan fijos: una
  promoción mejor del día no se aplica sola.
- **Si no alcanza el stock**, se pasa a venta lo que hay y la cotización queda
  pasada entera: lo que faltó no se sigue en ningún lado.
- **En la caja vende quien está en la caja**, no quien cotizó: falta decidir a
  quién va la comisión.
- **Las órdenes de compra** vienen con la función de reposición del plan; no
  tienen una propia. Se espera la mercadería en 7 días. El correo al proveedor
  no adjunta nada.

### Control: aprobaciones e historial (propuesta)

- **Qué pide visto bueno y quién lo da.** Devolver sin comprobante, siempre
  (el encargado o el dueño). Un ajuste de stock de más de 10 prendas y una
  compra de más de S/ 5,000, solo el dueño (en el ejemplo, S/ 3,000). Un gasto,
  desde el tope de Gastos. El descuento y la anulación, según «Reglas de su
  tienda».
- **Cuándo se pone en rojo un pedido:** a los 10 minutos un descuento o una
  anulación, a los 15 una devolución, a las 12 horas un gasto y a las 24 un
  ajuste o una compra.
- **La caja todavía no ofrece «Pedir a distancia»**: el PIN en persona sigue
  igual, y aprobar a distancia no aplica el descuento en la caja. Falta
  conectarlo.
- **El historial se guarda 24 meses.** Los precios son de todo el negocio,
  pero el historial los anota en la sede desde donde se cambiaron.
- **«Devolver sin comprobante»**, al lado de «Devolver dinero», puede
  confundir.
- **El contador lee el historial, pero no lo descarga**: descargar pide
  «Exportar todo», que su rol no trae, aunque el rol dice que descarga los
  reportes. Falta decidir si el contador descarga todo o solo los reportes.

### Puntos y campañas (propuesta)

- Un punto por sol; un punto vale S/ 0.05; se canjea desde 100 puntos; vencen
  a los 6 meses sin comprar; se ganan en todas las sedes y en los pedidos.
  «Cliente frecuente»: desde S/ 1,500 comprados en 12 meses, gana 50 % más
  puntos. Son datos.
- Ajustar puntos a mano lo autoriza con su PIN quien autoriza lo reservado,
  hasta 5,000 puntos.
- El canje de verdad ocurre al cobrar: falta que la caja ofrezca «Usar
  puntos». Hoy la pantalla muestra cómo se vería.
- Una campaña tiene hasta 320 letras, sale entre las 09:00 y las 20:00 y se
  programa hasta con 60 días. «Vendió después» cuenta lo comprado en los 7
  días siguientes. El tope de 500 mensajes al mes es un supuesto.
- Cada mensaje termina diciendo cómo pedir la baja. Lo que se le dice al
  cliente sobre sus datos lo confirma un abogado.

### Gastos y flujo de caja (propuesta)

- Un gasto desde S/ 300 pide el PIN de quien autoriza; un gasto fijo avisa 5
  días antes; el colchón de fábrica es S/ 3,000. El dueño los cambia en la
  pantalla.
- El flujo mira 8 semanas y estima las ventas con lo cobrado en las 4 últimas.
- Los sueldos netos salen el día de pago de la planilla, o el día hábil
  anterior, menos los adelantos y las cuotas. La gratificación de julio y de
  diciembre se estima con la ley laboral, salvo que la planilla ya la traiga, y
  cuenta el sueldo completo: no prorratea a quien entró hace poco. La CTS solo
  entra al flujo con la planilla (plan Premium).
- Con el plan Pro, sin planilla, un sueldo pagado antes del día de pago se
  cuenta dos veces hasta ese día.
- Las comisiones del banco y de la tarjeta se juntan en el tipo de gasto
  «Comisiones del banco y la tarjeta».

### Libro de Reclamaciones y vencimientos (propuesta)

- Un reclamo se responde en 15 días hábiles, contados desde el día siguiente;
  los sábados, los domingos y los feriados no cuentan. Avisa 5 días hábiles
  antes del plazo y cada hoja se guarda 2 años. Son datos.
- El aviso del mostrador, las vías ante INDECOPI, el plazo y el uso de los
  datos del cliente los confirma un abogado.
- Los vencimientos avisan con estos días de anticipación: licencia 30, Defensa
  Civil 45, alquiler 60, certificado digital 30, extintores 15 y seguro 30; lo
  que agrega el dueño, 30.

### Bancos y conciliación (propuesta)

- Dos movimientos se emparejan solos si tienen el mismo monto y hasta 3 días de
  distancia. Dos montos «se parecen» si difieren en menos del 2 % o de S/ 10.
  Son datos.
- La primera conciliación de una cuenta toma sus últimos 30 días. A los 30 días
  sin conciliar sale el aviso en Inicio.
- El extracto se subiría en hoja de cálculo (XLSX o CSV) o en PDF. En la
  maqueta, el archivo de ejemplo copia lo anotado y cambia algunos renglones: no
  prueba un extracto real.
- Lo pendiente pasa a la próxima conciliación de la cuenta. Solo se reabre la
  última de cada cuenta.
- La diferencia se anota como gasto «Comisiones del banco» o como otra entrada.
  Falta decidir si las comisiones del banco y las de la tarjeta van en una sola
  categoría de gasto.
- Lo que se anota desde el extracto entra con la fecha de hoy y guarda en la
  nota el día que dice el banco. Un pago anotado así no pide el código del
  correo, porque el dinero ya salió: confirmarlo.
- La pantalla dice «extracto», porque «estado de cuenta» ya es lo que debe un
  cliente. Falta confirmarlo con dueños.
- Un pago anotado desde el extracto todavía no cierra el pago programado de esa
  compra.

### Campos y documentos a su medida (propuesta)

- Hasta 12 campos prendidos por ficha, 30 letras por nombre y 12 opciones por
  lista; un texto al pie, hasta 160 letras. Son datos.
- Seis colores de marca o uno propio. El papel es A4 o ticket de 80 mm; la
  tiquetera imprime en un solo color.
- El logo se achica a 240 px. En la maqueta se guarda solo en este navegador.
- «Volver a como viene de fábrica» en una sede deja esa sede de fábrica, aunque
  las otras tengan cambios.
- Lo que SUNAT pide en un comprobante y lo que la norma laboral pide en una
  boleta de pago sale fijo: lo confirma un contador.
- En el celular, la hoja A4 se ve entera al 67 %: se entiende la forma, pero no
  se lee la letra chica.

### Automatizaciones e integraciones (propuesta)

- A los clientes se les escribe entre las 08:00 y las 20:00, nunca en
  domingo, y cada mensaje termina diciendo cómo pedir la baja. Si un cliente
  no paga, se le insiste a los 3 días de vencida, hasta 2 veces.
- El plan trae 500 mensajes a clientes al mes. Es un supuesto, y es un derecho
  del plan: falta decidir qué pasa al llegar al tope.
- «Salen solos» pide que Coddvisor pueda enviar por el WhatsApp del negocio, y
  esa decisión técnica sigue abierta. La otra forma deja el mensaje escrito y
  la persona lo envía con un toque.
- Hasta 5 llaves activas a la vez, y un aviso a otro sistema que no llega se
  reintenta 3 veces.
- Las integraciones las maneja el permiso de Ajustes. Quizá convenga un
  permiso propio para las llaves y los avisos a otro sistema.

### Personal: trabajadores, asistencia y planilla (propuesta)

- **Una persona, dos fichas.** Quien entra al sistema está en «Su equipo» y
  quien cobra un sueldo está en «Trabajadores». La ficha del trabajador enlaza
  con su cuenta, pero son dos. Falta decidir si se juntan.
- **Volver a contratar** a quien se fue crea una ficha nueva, no unida a la
  anterior.
- **Tardanza y hora de más.** Es tardanza pasar de 10 minutos y es hora de
  más quedarse 30 o más. Son datos, pero no se cambian en pantalla. Las horas
  de más no las aprueba nadie: pasan directo a la planilla.
- **Los turnos no tienen vigencia.** Cambiar las horas de un turno cambia cómo
  se juzgan los días pasados; el sistema real necesita turnos con fecha.
- **No hay «salió antes de su hora»**: solo se ve en las horas trabajadas. Las
  tardanzas se cuentan, pero no proponen un descuento.
- **Nadie corrige ni aprueba lo suyo.** El encargado no corrige sus marcas ni
  aprueba su pedido de días. Lo que registra quien tiene el permiso, como un
  descanso médico, queda aprobado de una vez.
- **El día de pago** es el último día hábil del mes. Se puede cerrar un mes
  antes de que termine: la pantalla lo advierte, pero quizá debería impedirlo.
- **La gratificación se paga aparte** de la planilla. La CTS la calcula y la
  recuerda el sistema, pero el depósito se hace fuera y se marca «Ya lo hice».
- **Los avisos de la planilla** salen desde 15 días antes y son urgentes desde
  5.
- **Los feriados están en dos listas**, una de asistencia y otra de la
  planilla: en el sistema debe ser una sola.

### Contratos, adelantos de sueldo y préstamos (propuesta)

- Entre adelantos de sueldo y cuotas de préstamos, a nadie se le descuenta en
  un mes más de la mitad de lo que recibe en la mano. Es un dato; si la ley pone
  otro tope, lo confirma un abogado.
- Un préstamo pide el código del correo; un adelanto de sueldo, no. Los dos
  salen como gasto de «Sueldos y propinas». Quizá su contador prefiera llevar
  el préstamo como una deuda del trabajador con el negocio: falta que lo
  confirme.
- La planilla descuenta sola los adelantos y las cuotas del mes, sin pensión ni
  salud, y ya no ofrece anotar a mano un adelanto de sueldo.
- El contrato es un modelo para empezar: la pantalla pide revisarlo con un
  abogado. Lo que no sale de la ley laboral ya cargada lleva la marca «Por
  confirmar»: que un contrato con fecha de fin vaya por escrito, que no pase de
  5 años con sus renovaciones, que pase a sin fecha de fin si la persona sigue
  trabajando con el contrato vencido, y los motivos que se ofrecen para un
  plazo fijo.

### De la maqueta misma

- **«Deshacer»** quita la fila recién creada. En el sistema real nada se
  borra: se anexa el movimiento contrario.
- **El «RUC por comprobar»** se ve al abrir el negocio y en «Sus negocios», no
  dentro del negocio, porque la maqueta siempre abre el negocio de ejemplo.
- **Las ventas sin cobrar del cierre de caja** solo se ven después de poner
  una venta en espera: no hay una de ejemplo.
- **Las ventas de ejemplo de «hoy»** tienen hora fija y pueden quedar después
  de la hora real.
- **Las cuadrículas en celular** entran hasta seis tallas; con más (calzado del
  35 al 44) se desliza de lado.
- **Se revisó en cinco anchos**: computadora (1440, 1280 y 1024), tableta (820)
  y celular (390). Los filtros nunca ocupan más de un renglón: si no entran, se
  deslizan de lado.
