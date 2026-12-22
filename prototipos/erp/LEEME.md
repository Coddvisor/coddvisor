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
  reportes de inventario, de compras y de clientes; más opciones en el punto
  de venta; cupones, packs y certificados de regalo; precios en lote y
  movimientos de stock; compras desde el XML del proveedor y los pedidos de su
  equipo; y vehículos y conductores.
- Para el dinero: gastos, flujo de caja, y bancos y conciliación; Yape y Plin
  al cerrar la caja, la comisión de la tarjeta y los avisos de pago en su
  celular.
- Para los clientes: el programa de puntos o la tarjeta de sellos, las
  campañas, los cumpleaños y los pedidos sin atender.
- Para el personal: trabajadores, asistencia, horarios, vacaciones y permisos,
  adelantos y préstamos, contratos y planilla.
- Para el control: aprobaciones a distancia, el historial de cambios, el Libro
  de Reclamaciones y los vencimientos del negocio.
- Para dejar el sistema a su medida: campos y documentos propios,
  automatizaciones e integraciones. Y, para cada persona, ocultar los montos,
  el tamaño de letra y «Cómo se usa» en cada pantalla, con las novedades del
  sistema.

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
| Roles y permisos | Datos de cada negocio. El programa pregunta si la persona tiene un permiso, nunca cuál es su rol. Las reglas que piden autorización guardan el permiso que debe tener quien autoriza, y lo que varía por rol (el tope, el aviso, cuánto dura la sesión) es un dato del rol. Así un rol a medida funciona sin tocar el programa |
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

El menú tiene dos niveles como máximo. Ventas, Compras, Productos, Inventario,
Canales, Clientes, Dinero, Reportes, Personal y Control son grupos, y se abre solo el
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
| Compras | Compras hechas, Órdenes de compra, Pedidos de su equipo, Reposición, Confección, Consignación |
| Productos | Catálogo, Atributos, Promociones, Etiquetas |
| Inventario | Conteos, Ajustes de stock, Movimientos de stock, Traslados, Guías de remisión, Vehículos y conductores |
| Canales | WhatsApp e Instagram, Tienda en línea, Ferias |
| Clientes | Clientes y proveedores, Programa de puntos (o Tarjeta de sellos, si el negocio premia con sellos), Campañas |
| Dinero | Le deben, Usted debe, Cajas y su dinero, Gastos, Flujo de caja, Bancos y conciliación |
| Reportes | Ventas y ganancia, El día, caja por caja, Inventario, Compras, Clientes, Metas de venta, Comisiones, Asientos para su contador |
| Personal | Su equipo, Roles y permisos, Trabajadores, Asistencia, Horarios, Vacaciones y permisos, Adelantos y préstamos, Contratos, Planilla |
| Control | Aprobaciones, Historial de cambios, Libro de Reclamaciones, Vencimientos |

Fuera de los grupos está Inicio y, al pie, Ajustes y Ayuda. Son 59 filas. El
buscador (Ctrl K) también lleva a todas. «Su equipo» y «Roles y permisos»
están en Personal, junto a los trabajadores, y no dentro de Ajustes: se usan
todos los días. «Roles y permisos» sale solo a quien maneja el equipo. Una fila
que el rol no puede abrir no sale; si a Clientes, Personal o Control les queda
una sola fila, sale con su propio nombre y no con el del grupo.

**Un lugar, un camino y un nombre** (EX-22, cambio del 8-dic-2026, a pedido de
la fundadora). Cada pantalla tiene una sola fila en el menú, y su título, el
buscador y la ayuda la llaman igual. Las pestañas de una pantalla separan lo
que hay en ella y nunca llevan a otra fila. El «…» tampoco repite las filas de
su grupo: Compras hechas ya no lo lleva, porque Confección y Consignación
están al lado, en el menú. Antes, «Cobros y pagos» y «Cajas y
su dinero» abrían la misma pantalla, con pestañas que repetían el menú; ahora
Dinero trae «Le deben», «Usted debe» y «Cajas y su dinero», cada una con su
pantalla. «Pagos a proveedores» dejó Compras: con el plan Pro es la pantalla
completa de «Usted debe», en la misma fila. Reportes tampoco tiene pestañas:
cada reporte es su fila. La prueba `cm` lo revisa con cuatro planes y cuatro
personas.

**Cada grupo, un solo trabajo** (EX-25, cambio del 9-dic-2026, a pedido de la
fundadora). Productos es lo que usted vende: el catálogo, sus atributos, las
promociones y las etiquetas. Inventario es dónde está su mercadería y cómo se
mueve: conteos, ajustes y movimientos de stock, traslados, guías de remisión y
vehículos. Antes todo estaba en Productos, que llegó a diez filas. La guía va
con los traslados porque acompaña a la mercadería cuando sale. La prueba `cm`
también revisa que ningún grupo pase de nueve filas con ningún plan.

**La barra del celular marca dónde está usted** (EX-26, cambio del 9-dic-2026,
a pedido de la fundadora). Marca Inicio, Ventas, Compras o Productos cuando la
pantalla es de ese grupo, y «Más» cuando es de un grupo que está dentro de
«Más», o de Ajustes o Ayuda. Antes, en esas pantallas no se marcaba nada. La
prueba `cm` revisa que siempre haya una pestaña marcada, y solo una. Desde el
22-dic-2026, EX-26 pide marcar la cuenta en una pantalla sin fila cuando la
barra la tiene. Esta barra no tiene cuenta, así que Ajustes y Ayuda siguen
marcando «Más».

**Las trabas vienen apagadas** (EX-27, cambio del 9-dic-2026, a pedido de la
fundadora). Una traba es lo que espera a otra persona antes de hacerse: su
autorización en la caja, su aprobación o su PIN. Cada una es una regla de
«Reglas de su tienda» y viene apagada de fábrica: lo que haría falta
autorizar se hace y queda anotado a nombre de quien lo hizo. El dueño prende
las que quiere. Desde ese mismo día lo piden también los requerimientos:
RF-NEG-07, RF-VEN-04, RF-REV-04 y la tabla de RF-REG-01. Las seis reglas que
ellos confirman ya no llevan la marca «Propuesta»: pasar el tope de
descuento, anular una venta, devolver dinero, aceptar un cambio fuera de
plazo, el PIN para cambiar quién vende y el PIN de quien autoriza. Las otras
trece la siguen llevando. Casi ninguna tiene requerimiento todavía; dos tocan
uno que aún dice lo contrario y espera decisión: quién ajusta el stock sin
esperar a otro (RF-NEG-05) y dar por perdido un cobro (RF-VEN-11). Estas son
todas las trabas. En la caja: pasar el tope de descuento, anular una venta,
dar una prenda de regalo, devolver dinero, aceptar un cambio fuera de plazo y
sacar dinero. En la tienda: dar más días a una separación o
decidir su adelanto, crear o anular un vale a mano y aprobar un conteo; y
quién ajusta el stock sin esperar a otro, que de fábrica es todo el que puede
ajustar stock. En otras pantallas: anotar un gasto grande, sumar o quitar
puntos o sellos a mano, cancelar un pedido pagado, dar por perdidas las
prendas de un traslado, dar por perdido un cobro y emitir una nota de crédito
a mano. Las aprobaciones a distancia también vienen apagadas y se prenden en
Aprobaciones; la tienda de ejemplo prendió las tres hace dos semanas, y por
eso trae pedidos y su historial. El PIN es una traba más: el grupo «El PIN»,
después de «La caja», trae tres reglas, para cambiar quién vende, de quien
autoriza y para marcar asistencia (esta sale solo si el plan trae la
asistencia). Sin PIN se toca el nombre y basta, y los textos dicen «visto
bueno». Una regla solo ofrece las opciones que le piden algo a alguien, y
«Volver al de fábrica» la deja siguiendo a la fábrica: si el valor de
fábrica cambia, esa regla cambia con él. La ficha de cada persona no muestra «PIN de caja» si la caja no pide
ninguno, y Personal no pide darle su PIN a quien entra. Ningún texto promete
una traba que no está prendida: en Roles, lo que el encargado puede con el
stock y con un conteo dice «Según la regla», y su explicación dice lo que
vale hoy. No son trabas, y no se apagan: el código que
llega al correo, el aparato que se marcó como perdido, la confirmación antes
de enviar un mensaje, mover dinero o emitir un comprobante (EX-11) y el
cierre de una caja a nombre de otra persona (EX-24). Lo del aparato lo decide
el dueño: con el PIN apagado no se autoriza tocando su nombre en la pantalla
de otra persona; quien no puede decidirlo lo ve con «Ver» y el dueño lo
resuelve desde su cuenta. Los datos guardados
antes del cambio apagan solos lo que nadie tocó, y lo que el dueño eligió se
respeta. Las pruebas `tr` y `pn` lo revisan; las demás prenden primero la
traba que prueban, como lo haría el dueño.

**La tienda arma sus etiquetas** (EX-28, cambio del 9-dic-2026, a pedido de
la fundadora). Qué lleva la etiqueta de una prenda, en qué orden, con qué
letra y de qué tamaño lo decide la tienda, en «Etiquetas». Nace con tres
diseños de fábrica, que imprimen bien sin tocar nada, y puede cambiarlos o
crear los suyos: guarda hasta ocho en total. La vista previa es la etiqueta a
escala y cambia al instante. Si lo que eligió no entra, o si quitó el código de barras que
lee la caja, la pantalla lo dice ahí mismo y no bloquea. Lo que cambia con
cada prenda va en un renglón y se corta con puntos suspensivos, para que
nunca saque el código de barras de la etiqueta. Lo que una etiqueta puede
llevar, las letras, los tamaños, los topes y los diseños de fábrica son
datos (`etiquetas.js`). La prueba `et` lo revisa.

**Los planes van por escalones.** El Básico, que es gratis, trae lo básico para
vender, comprar y cobrar. El Pro suma más opciones y más privilegios (roles a
medida, más cajas, sedes y personas). El Premium lo trae todo. El Personalizado
se arma a la medida. La maqueta abre con el plan Pro. **Lo que el plan no trae
no aparece**: ni en el menú, ni en el buscador, ni en las pantallas, ni con
candado (cambio del 8-dic-2026, a pedido de la fundadora). Los planes se
comparan en un solo lugar, Ajustes, «Su plan» y «Cambiar de plan», donde el
dueño puede probar otro plan 14 días gratis, una vez. Lo que el negocio ya
registró con una función que su plan ya no trae sigue en sus listas, como
dato, sin llevar a esa pantalla: por ejemplo, una guía de remisión ya emitida
sigue en «Comprobantes», sin enlace. Si alguien entra con un enlace directo a una
pantalla que su plan no trae, la pantalla dice «Esto viene con el plan…» y
lleva a los planes; a quien no administra le dice que el plan lo cambia quien
administra el negocio.

| Se abre con | Pantallas |
|---|---|
| Cualquier plan (Básico) | Punto de venta, ventas hechas y comprobantes; compras; catálogo, atributos, etiquetas, ajustes y movimientos de stock; clientes y proveedores; lo que le deben, lo que usted debe, cajas y su dinero; los reportes de ventas, del día y los asientos; su equipo con los cuatro roles de fábrica; Libro de Reclamaciones y vencimientos; y, en Ayuda, las novedades del sistema |
| El plan Pro | Cotizaciones; separaciones y vales; promociones y precio por mayor; cupones, packs y certificados de regalo; cambiar precios en lote; comisiones; reposición, órdenes de compra y pedidos de su equipo; compras desde el XML de su proveedor; conteos; traslados, guías de remisión y vehículos; «Usted debe» completo, para pagar y programar pagos a proveedores; gastos y flujo de caja; trabajadores, asistencia, horarios, vacaciones y permisos; contratos, adelantos y préstamos; los reportes de inventario, compras y clientes; metas de venta; aprobaciones a distancia; y roles a medida |
| El plan Premium | Canales: WhatsApp e Instagram, pedidos, tienda en línea y ferias. Abastecimiento: confección, consignación e importación. Planilla y boletas de pago. Puntos o tarjeta de sellos, y campañas. Bancos y conciliación. El historial de cambios. Y en Ajustes, «A su medida»: campos y documentos propios, automatizaciones e integraciones, con los avisos de pago en su celular |
| El plan Personalizado | Todo lo del Premium, sin tope de cajas, sedes, comprobantes ni personas, con una persona asignada a su negocio. Su precio se cotiza |

Para ver la maqueta con otro plan sin pagar: «Pantallas», «Ver la maqueta con el
plan». Con todos los grupos abiertos, y contando Inicio, Ajustes y Ayuda, el
menú lleva 23 filas con el Básico, 48 con el Pro y 59 con el Premium y el
Personalizado. En Ajustes, las cuatro tarjetas de «A su medida» no salen con el
Básico ni con el Pro. Qué pantallas abre cada
función del plan es un dato (`funcionesPlan` en `datos.js`): mover una función
de un plan a otro es cambiar una lista.

**Módulos: prender y apagar.** En Ajustes, «Módulos», el dueño prende lo que usa
y apaga lo que no. Lo apagado sale del menú, del buscador y de Inicio; su
pantalla dice «Este módulo está apagado» y cómo prenderlo. Nada se borra: lo ya
registrado vuelve al prenderlo. Lo básico (vender, productos, compras, clientes,
caja y reportes) no se apaga. La lista trae solo lo que su plan trae: lo de
los otros planes se ve en «Su plan». Hay dos atajos, «Dejar solo lo básico» y «Prender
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
| Diego, encargado | En Inicio, cuánto tiene y lo que le deben, no lo que el negocio debe a proveedores. Vende, lleva su caja, registra compras y confirma lo que llegó, crea productos, traslada, ve los reportes e invita gente. No crea roles, no decide si soporte entra, no paga a proveedores y no descarga listas enteras. Tampoco ve la planilla, ni los contratos y las boletas de pago de otros, ni el flujo de caja, ni abre Integraciones; de los trabajadores ve los de su sede |
| Lucía, vendedora | En Inicio, lo que vendió hoy y su caja, sin saldos, y los avisos que le tocan: un pedido que espera, una venta por entregar, la respuesta a lo que pidió, un cumpleaños. Vende, cobra, atiende pedidos, cuenta su caja sin ver lo esperado (no cierra la que abrió otra persona) y propone ajustes de stock. Lo que necesita para su sede lo pide en «Pedidos de su equipo». No ve quién debe, ni costos (por eso no abre las compras ni la reposición), ni «Su equipo» (sí su propia ficha), no registra compras ni crea productos. Tampoco abre la planilla, los bancos, el flujo de caja, los reportes de inventario, compras y clientes, el historial, las campañas, el Libro de Reclamaciones, los vencimientos ni Integraciones, y no cambia precios en lote ni crea cupones |
| Un contador | Lee ventas, costos, ganancia, deudas y reportes, y descarga los reportes. En Inicio le llegan solo los avisos del dinero, como la semana en que baja de su colchón o una cuenta sin conciliar. No tiene ningún botón que cambie algo: no vende, no cobra, no emite ni corrige comprobantes. Tampoco abre el Libro de Reclamaciones, los vencimientos, las aprobaciones, «Su equipo», los pedidos de su equipo, los vehículos ni Integraciones |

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
| Un PIN de caja que falla | `000000`, con el PIN prendido; a los 3 intentos queda en pausa |
| Cualquier otro código o PIN | Seis números cualesquiera |
| Agregar una prenda con el lector | El código de 13 cifras de la tienda o el de fábrica: `7750001340010` agrega «Zapatilla urbana, 40, Blanco» |
| Un cliente con límite propio | La ficha de Inversiones Ramírez: S/ 600 |
| Qué ve cada rol de las deudas | Dinero, «Le deben», como Diego y como Rosa. A Lucía no le sale en el menú |
| Separar un producto que ya tiene stock | `#nivel-correa-cuero` |
| Ajustes de stock por aprobar | Ya vienen dos, en `#stock-ajustes` |
| Dos cobros con el mismo número de operación | Ya viene uno: Plin, número `517734`, en «Por resolver» |
| Las ventas sin cobrar en el cierre de caja | Deje una venta «En espera» en el punto de venta y cierre esa caja |
| Lo que el plan no trae | «Pantallas», «Ver la maqueta con el plan» |
| Lo que ve otra persona | «Pantallas», «Ver la maqueta como» |
| Lo que ve un contador | Como Rosa, en «Su equipo», abra a Diego y cámbiele el rol a Contador. Después, «Pantallas», «Ver la maqueta como», Diego |
| Los avisos de los topes del Nuevo RUS | En Ajustes, «Su negocio», «Cambiar de régimen» a Nuevo RUS: la tienda de ejemplo vende y compra más que sus topes, y en Inicio sale un aviso por cada cifra que pasa el suyo. Después, registre una compra con la fecha del comprobante en este mes: al guardarla, el aviso corto ya dice el tope. El caso de una tienda chica (S/ 40,000 vendidos en el año y S/ 9,000 de mercadería en noviembre) lo arma la prueba `tri05` |
| Una acción que el rol no trae | Como Lucía, en «Atributos», toque un atributo: avisa «Esto no está en su rol» y qué permiso lo hace |
| Un cupón vigente y uno vencido | En el punto de venta, «Usar un vale»: `VERANO10` baja la venta y `ANIVERSARIO` dice que venció |
| Un certificado de regalo | En el punto de venta, «Usar un vale»: `R-1001` |
| Usar puntos al cobrar | Con el plan Premium, la cliente Juana Mamani: «Usar puntos», debajo del total |
| Un pago que llega al celular | Con el plan Premium, cobre con Yape o Plin y toque «Simular el aviso» |
| La factura de un proveedor en XML | En «Registrar compra», «Subir el XML de su factura»: cualquier archivo carga la de ejemplo |
| Dos productos repetidos | En el Catálogo, el filtro «Parecen repetidos»: Gorra bordada |
| Clientes que cumplen años | En «Clientes y proveedores», el filtro «Cumplen años», «Esta semana» |

### Olas 0 y 1: abrir, vender, comprar y el dinero

| Recorrido | Qué mirar |
|---|---|
| Entrar | Google o correo; la contraseña «error» muestra el aviso; el código de 6 cifras que llega al correo: sirve cualquiera, `000000` muestra uno que no coincide y `999999` uno vencido (cada código vale 10 minutos y solo queda pedir otro); elegir negocio. En el dibujo de las cuentas de Google, la fila «Google no responde» muestra cómo se sigue con correo y contraseña. «Olvidé mi contraseña» y, solo en la maqueta, «Abrir el enlace del correo» llevan a la contraseña nueva (`#clave-nueva`): pide 15 caracteres como mínimo y rechaza las que están en una lista de contraseñas robadas |
| Inicio | «Avisos» (dueño): pasar el cupo de cajas del plan y lo que no cabe en el régimen; «Entendido» lo guarda. «Por resolver» (dueño y encargado): un Yape por confirmar, una venta sin stock, un cambio anotado sin internet (con «Completar», que hace el cambio de verdad), saldos vencidos, cierres con diferencia y dos cobros por Plin con el mismo número de operación. En este último, «Resolver» da dos salidas: llegaron los dos pagos y un número se anotó mal (se corrige), o llegó un solo pago y el otro se da por perdido (lo autoriza el dueño, si la tienda prende la regla). Cada caso se resuelve con motivo y pasa a «Lo resuelto». Al final, un renglón por cada tema que espera en otra pantalla, con su enlace: comprobantes rechazados o por enviar, separaciones vencidas, conteos por aprobar, ajustes de stock por aprobar («Apruebe o rechace N ajustes de stock», a quien puede aprobarlos), pedidos nuevos y traslados en camino; salen solo si el plan abre esa pantalla. Desde tres casos del mismo tipo, se juntan en un renglón con «Mostrar». Debajo, lo de hoy ordenado por cuánto importa en soles. Quien no puede crear productos ve la tarjeta «Ver productos» en lugar de la de crear uno |
| Abra su negocio | Con Google o correo, cuatro preguntas: RUC (sin RUC también se vende y queda anotado), confirmar los datos del RUC, rubro y nombre. Con el RUC `10000000006`, SUNAT responde. Con `10000000014` no responde: el negocio se abre igual, el RUC queda por comprobar, usted dice su régimen mientras tanto y no sale ningún comprobante hasta que se compruebe. En la pantalla final, «Ver cuando SUNAT responde» (solo en la maqueta) muestra lo que sigue. También: las series de comprobantes según el régimen (el Nuevo RUS, solo boleta), la contraseña de 15 caracteres que no esté en la lista de robadas y «Google no responde», con «Seguir con mi correo» |
| Ventas: punto de venta | «Ventas», en el menú, abre el punto de venta; las ventas ya hechas están debajo, en «Ventas hechas». Ocupa toda la pantalla del mostrador. Toque un producto o escanee su código (el de la tienda, de 13 cifras, o el que la prenda trae de fábrica agregan directo; en el celular, el botón de la cámara); la talla y el color se eligen en una cuadrícula que dice cuántas hay en la sede; cambiar precio o descuento tocando la línea; cliente y comprobante (boleta o factura: la nota de venta no es comprobante de pago, así que no está; una boleta de más de S/ 700 pide el DNI del cliente; si el régimen del negocio es Nuevo RUS, solo boleta); «En espera» guarda una venta para atender a otro; «Vende» cambia de vendedor (con su PIN, si la tienda lo prende); cobrar con vuelto grande y «Nueva venta» con `Enter`. Atajos: `/` busca, `F9` cobra. Un descuento de más del 10 % pide la autorización del encargado, si la tienda prende «Pasar el tope de descuento»; una prenda sin stock se vende con aviso; con el PIN prendido, 000000 falla y a los 3 intentos queda en pausa. Al dejar saldo, la regla «Límite de saldo por cliente» (viene apagada; se enciende en «Reglas de su tienda») muestra cuánto debe el cliente, cuánto quedaría debiendo y su límite, y avisa o pide autorización. En «…»: probar sin internet, probar el celular de un vendedor en el piso (arma la venta y la manda a la caja) y cambiar cómo vende el negocio (comprobante electrónico, boleta de talonario o sin RUC). Sin internet, «Anotar para después» guarda un cambio, una devolución, una anulación, un ingreso o un ajuste en la caja sin mover stock ni caja; al volver el internet, «Notas» deja completarla como reverso real |
| Su equipo | Invitar (rol y sedes, con el código del correo), reenviar o cancelar una invitación, cambiar rol, dar de baja con deshacer, PIN de caja bloqueado, cerrar sesiones, la revisión cada 6 meses y el pedido de soporte. Dos dueños: Rosa es la principal y Jorge no (RF-NEG-04). Solo la principal da o quita el rol de dueño, suma a otro dueño y cede ese rol; nadie suspende ni da de baja a la principal. En la ficha de Rosa, «Ceder el rol de principal» pide el código del correo y queda en su historia; véala como Jorge («Pantallas», «Ver la maqueta como») para ver los bloqueos. Arriba, el aviso de que Diego abrió las deudas de 5 clientes en pocos minutos, con «Ver lo que abrió» |
| Quién vio qué | Desde «Su equipo» (`#consultas`; RNF-PRI-05; solo quien es dueño): quién abrió las deudas, los adelantos o las comisiones de otra persona, cuándo y desde dónde; filtros por tipo de dato y por persona; «Quién puede ver estos datos»; «Ya lo revisé», con deshacer. En la ficha de cada persona, «Datos delicados que abrió» y «Quién vio su comisión». Para ver crecer el registro: entre como Diego, abra la ficha de un cliente que debe y vuelva como Rosa. Como Diego o Lucía, la pantalla dice «Este registro lo ve el dueño» |
| Roles y permisos | Los cuatro roles de fábrica (dueño, encargado de sede, vendedor o cajero, contador), qué puede cada uno, lado a lado; el nombre de cada permiso abre su explicación; los permisos nuevos (nota de crédito a mano, pedidos, promociones, aprobar un conteo, trasladar, pagar a proveedores, ver deudas y adelantos, comisiones, ver quién vio qué y canales) llevan la marca «Propuesta»; crear un rol a partir de otro |
| Clientes y proveedores | Estado de cuenta, recordar por WhatsApp con la plantilla, nueva venta o compra desde la ficha. Las deudas las ve quien tiene el permiso de ver deudas, y cada vez que alguien las abre queda anotado: en la ficha, «Quién vio esto» bajo la cifra «Le debe»; en la lista, «Quién vio estas deudas». Sin el permiso, como Lucía: la lista no trae el filtro «Le deben» ni la columna «Cuenta», y la ficha abre en «Sus compras», sin la deuda ni «Estado de cuenta», con un renglón con candado que dice qué permiso hace falta; recordar un cobro también pide ese permiso. «Hasta cuánto puede deber» (RF-VEN-07): el límite del cliente o el de la tienda, quién lo puso y cuándo, cuánto debe hoy, cuánto más puede deber o por cuánto pasó su límite, y cómo está la regla; «Ponerle un límite» sale a quien puede cambiar las reglas de la tienda. De ejemplo, Inversiones Ramírez tiene un límite de S/ 600; la regla viene apagada y la ficha dice que hoy la caja no avisa. «Separaciones y vales»: las separaciones vigentes y los vales con saldo del cliente, con su enlace; el adelanto se ve solo con permiso y queda anotado. En la ficha de un proveedor, «Pagar» sale solo a quien tiene el permiso de pagar a proveedores. En «Datos» de un cliente, el permiso para recibir novedades con su origen, su fecha, quién lo tomó y su retiro (Carmen acepta, Luis lo retiró); al crear un cliente se puede marcar |
| Le deben, Usted debe y Cajas y su dinero | En el menú, Dinero: «Le deben» (`#cobros`), «Usted debe» (`#cobros-debe`) y «Cajas y su dinero» (`#cobros-dinero`), cada una con su pantalla, sin pestañas que repitan el menú. En «Cajas y su dinero», su dinero por lugar (cajas, Yape y banco). La lista de «Le deben» la ve solo quien tiene el permiso de ver deudas: a Lucía no le sale en el menú (si llega por un enlace, lee «Esta lista no está en su rol»), Diego ve la lista y Rosa ve además «Quién vio estas deudas». Abrir la caja con su fondo y a nombre de alguien; pasar dinero y anotar gastos. Cerrar la caja contando billete por billete: el vendedor cuenta sin ver lo esperado; hasta S/ 0.50 de diferencia cierra sin explicar; las notas sin completar salen como pendientes. Si la caja tiene ventas «En espera» sin cobrar, el cierre pide decidir cada una («Queda para mañana» o «Descartarla») y no cierra sin eso; para verlo, deje antes una venta en espera en el punto de venta. Bajo «Debería haber», cuánto cobró cada persona. Si quedan comprobantes por enviar o rechazados, lo avisa y deja cerrar igual. «El día de cada sede»: todas sus cajas con lo esperado, lo contado y la diferencia, lo que se decidió con las ventas sin cobrar, «Cuánto cobró cada persona», el total, incompleto si una sigue abierta, y «Dar el día por revisado». Abrir la Caja 2 de Gamarra pasa el cupo del plan: se abre igual y le avisa al dueño. Con el plan Pro, la fila «Usted debe» abre la pantalla completa de pagos a proveedores |
| Reportes | Cada reporte es su fila del menú, sin pestañas. «Ventas y ganancia» (`#reportes`): vendido y ganado, lo que vendió cada día (con su tabla), lo que más vende o deja, quién vendió y cómo le pagaron. Si a una prenda vendida le falta el costo, avisa «La ganancia está incompleta» y «Completar el costo» lo carga; los datos de ejemplo no traen ninguna sin costo. «El día, caja por caja» (`#reportes-dia`, RF-REP-02): hoy, ayer o anteayer, todas las sedes en una pantalla o una sola; lo que vendió y cobró, los cobros por medio, la caja de cada sede, los cambios, devoluciones y anulaciones (ayer hay una devolución) y lo que quedó pendiente. Sin ganancia. «Compare con su aplicativo» lista los cobros de cada billetera con su hora, su monto y su número de operación: «No lo encuentro» deja el cobro por confirmar, «Ya comparé» lo deja anotado y el número repetido sale con «Resolver». El vendedor ve esa fila como «Su turno»: lo que atendió y lo que cobró él. La ganancia y el costo los ve solo quien tiene ese permiso: el encargado ve «Prendas vendidas» donde el dueño ve «Ganó». «Asientos para su contador» (`#reportes-asientos`, RF-CON-01, propuesta): los asientos que el sistema anota solo por cada venta, cobro, gasto, devolución y anulación, por día, con el debe y el haber que cuadran al céntimo, el resumen por cuenta y la descarga; lo ven el dueño y el contador |
| Su plan y cambiar de plan | En Ajustes, «Su plan» (RF-PLA-01 y 02): el plan, lo que paga y cuándo, cuánto usa de cada cupo, los extras, sus pagos con su factura y los cambios de plan con quién los hizo. «Cambiar de plan» muestra los cuatro niveles lado a lado: Básico (gratis), Pro, Premium (el más completo) y Personalizado (a la medida, se cotiza). Se elige pago mensual o anual, y «Comparar todo, lado a lado» abre la tabla completa. Al pasar a un plan: qué cambia, desde cuándo (subir vale desde hoy y paga solo los días que faltan; bajar vale desde el próximo cobro), cómo paga y el resumen, con el código del correo. Bajar nunca corta nada: avisa lo que hoy pasa del cupo nuevo. Premium se prueba 14 días gratis, una vez. Los extras (una caja, una sede o mil comprobantes más) se suman sin cambiar de plan. Solo quien es dueño cambia el plan; el resto lo ve |
| Lo que abre cada plan | Con el plan Pro, el menú no trae «Canales» ni «Pedidos», y Compras no trae «Confección» ni «Consignación»: son del plan Premium. Con el plan Básico tampoco salen promociones, comisiones ni reposición. Al subir de plan, o al empezar la prueba en Ajustes, «Su plan», aparecen solas. Con un enlace directo (`#pedidos` con el plan Pro), la pantalla dice «Esto viene con el plan Premium», cuánto cuesta y deja probarlo 14 días; como Diego o Lucía, dice que el plan lo cambia quien administra el negocio |
| Ajustes | El índice va por grupos: su negocio, «A su medida» (campos y documentos propios, automatizaciones e integraciones, con el plan Premium), avisos, y seguridad y privacidad. «Su equipo» y «Roles y permisos» ya no están aquí: están en el menú, en Personal. En «Su negocio», «Cambiar de régimen»: a cuál y desde cuándo (hoy, una fecha pasada o una futura), el aviso al momento si algo no cabe en el régimen nuevo (pruebe Nuevo RUS), el código del correo y, debajo, «Cambios de régimen», con quién lo cambió y si ya rige; se deshace el mismo día o mientras no rija. La regla «A quién le llega el aviso de régimen» suma a los encargados. «Reglas de su tienda»: cada regla con su valor de fábrica, el dueño la cambia y queda anotado; las olas 2, 3 y 4 suman aquí sus reglas. «Sedes y cajas»: «Otra caja en esta sede» agrega una caja con el código del correo, avisa si pasa el cupo del plan y la deja sin aparato hasta conectarle uno; cada aparato queda atado a su caja (RF-NEG-08), y al marcar el celular de Los Olivos como perdido, intenta subir 2 ventas que guardó sin internet y llegan a «Por resolver», donde el dueño decide con su PIN si se suman. «Medios de cobro y su dinero»: «Agregar un medio de cobro», «Agregar un lugar» y apagar un medio, que deja de ofrecerse al cobrar y no se borra; el efectivo no se apaga. «Sus datos» (RF-REP-03 y RF-DAT-03: un archivo con siete hojas, gratis en cualquier plan, con el código del correo; «Avisar que se va» da 30 días para descargar), series de comprobantes, avisos y el mensaje de cobro, privacidad; Ayuda con preguntas y contacto. Quien no es dueño ve los ajustes sin poder cambiarlos |
| Ventas hechas y una venta | Filtros por cobrar y anuladas, exportar; la lista dice por qué canal llegó cada venta. En la venta: quién atendió y quién cobró, el comprobante (o qué se entregó, si fue talonario o sin RUC), cobros con su número de operación, historia. Cambiar por otra talla o color o devolver (dinero, deuda o un vale), según el plazo y las reglas de la tienda; corregir cómo le pagaron; anular (lo autoriza el encargado, si la tienda prende la regla; siempre con deshacer). Lo que pasa con el comprobante electrónico al devolver o anular está en la ola 2. La ganancia («Usted ganó» en la lista y lo ganado en cada venta) la ve quien tiene el permiso de ver costo y ganancia: como Lucía no aparece |
| Cobrar | Yape, Plin y transferencia piden el número de operación, que no se repite; un Yape desde S/ 200 queda por confirmar; dejar saldo pide un cliente con celular, sin interés |
| Registrar compra | Proveedor y comprobante; la cuadrícula de talla y color con flechas y `Enter`; «Llenar la cuadrícula» hasta tener N de cada una; junto a «Costo por prenda» está «O el total del lote»: la pantalla saca el costo de cada prenda y, si no sale exacto, dice cómo se reparte (pruebe S/ 100 entre 3 prendas); el resumen muestra «Cómo queda el costo de cada prenda» a quien ve el costo y la ganancia; contado o crédito; si la mercadería ya llegó. Si busca un producto que no tiene, «Crearlo aquí» lo crea sin salir de la compra: nombre, precio, categoría sugerida y las tallas y colores «igual que» otro producto, de un toque |
| Una compra por recibir | «Confirmar lo que llegó»: se cuenta en la cuadrícula y recién ahí entra al stock; si faltó algo queda anotado; el panel también muestra cómo queda el costo de cada prenda. En la compra que ya entró al stock, «Imprimir etiquetas» abre las etiquetas de lo que llegó. Pagar una compra pide el permiso de pagar a proveedores y el código del correo |
| Productos | Filtros guardados; «se está acabando»; stock por sede; orden por lo que más vende o deja. El buscador del catálogo encuentra por el código de barras de la tienda o de fábrica y dice de qué talla y color es. El filtro «Costo por completar» junta las prendas que llegaron sin costo. Si hay ajustes de stock por aprobar, un aviso con «Revisar» lleva a ellos. El costo y la ganancia los ve solo quien tiene el permiso «Ver costo y ganancia», salvo que la regla «El vendedor ve el costo y la ganancia» esté prendida: véalo como Lucía. «Duplicar» y «Desactivar» salen solo a quien tiene el permiso «Crear modelos, precios y carga inicial» |
| Un producto | Stock en cuadrícula (cada casilla abre su detalle), precios por talla o color, movimientos, datos y códigos; pasar de sede, comprar más. En «Stock», aparte del total: «Separado por pedidos» y «En ferias», con sus enlaces. «Ajustar stock»: quien no ajusta sin esperar a otro ve «Proponer un ajuste», y el stock no cambia hasta que otra persona lo aprueba. En «Precios»: cambiar «Le cuesta» abre «Cambiar el costo», con el antes, el después, cómo cambia la ganancia y un motivo obligatorio, y queda en «Historia del costo»; «Quitar el precio por mayor» no lo borra: queda anotado quién lo quitó, y ya no se aplica ni se muestra en la caja. Sin el permiso de productos, los precios se ven con los campos bloqueados y un aviso que dice quién los cambia; sin «Ver costo y ganancia» no se ven el costo, la ganancia ni la historia del costo. En «Datos», «Códigos de barras»: cada talla y color con el código de su tienda y el campo «De fábrica», que se escribe o se lee con «Leer con la cámara»; acepta 8, 12, 13 o 14 números, y si otra prenda ya lo tiene no se guarda y dice cuál. Las zapatillas urbanas de ejemplo ya traen el suyo |
| Separar un producto con stock | Desde la ficha, «Datos», «Tallas y colores» (`#nivel-correa-cuero`; RF-CAT-01): le agrega una talla o un color a un producto que ya tiene stock. Dos pasos: elegir qué lo separa y repartir el stock sede por sede; cada fila dice si faltan, sobran o cuadra, y no deja seguir hasta que todo cuadre. Al aplicar, el total de cada sede no cambia y lo anterior se sigue leyendo «Sin talla ni color»; se puede deshacer. No deja separar mientras el producto tenga compras por recibir, prendas separadas, pedidos por entregar o prendas en una feria |
| Ajustes de stock | En el menú, Inventario, «Ajustes de stock» (`#stock-ajustes`; RF-CAT-08 y RF-NEG-05). También se llega desde Inicio, desde el aviso del catálogo o de un producto y desde el buscador («Ir a», «Ajustes de stock»). «Por aprobar» y «Resueltos»: «Aprobar» o «Rechazar» con motivo; lo que uno mismo propuso sale con «Retirar». Quien ajusta sin esperar a otro, según la regla, también aprueba lo suyo; a los demás se lo aprueba otra persona, y su fila lo dice con un candado. El stock cambia recién al aprobarse. Propone quien ajusta stock o vende; el contador ve la pantalla cerrada. Hay dos por aprobar y dos resueltos de ejemplo. Quién ajusta sin esperar a otro se elige en «Reglas de su tienda»: de fábrica, todo el que puede ajustar stock (hasta el 9-dic-2026, solo el dueño) |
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
| Nota de crédito a mano | En «Comprobantes» o en el «…» de una venta, «Corregir una venta (nota de crédito)»: el comprobante, el motivo (descuento a toda la venta, a una prenda, bajó el precio u otro), cuánto baja; primero baja la deuda y después devuelve dinero; si la tienda prende «Emitir una nota de crédito a mano», la autoriza quien tiene el permiso de nota de crédito. La nota espera unos segundos antes de salir a SUNAT y en ese rato se puede deshacer. Una nota de ejemplo (`#nota-BC01-00000001`): por qué se hizo, qué baja, el dinero, la historia y la vista del papel |
| Una venta ante SUNAT | En la ficha de una venta, «Ante SUNAT»: el comprobante, su reemisión si fue rechazado y sus notas, cada uno con su estado. Los totales separan «Devuelto» y «Descuento con nota de crédito» |
| Guías de remisión | En el menú, Inventario, «Guías de remisión» (`#guias`), y «Nueva guía» (`#guia-nueva`): el borrador se guarda solo; el motivo (entre sus sedes, una venta con despacho, devolución al proveedor), salida y llegada, fecha, transporte (con su vehículo: placa, conductor, DNI y licencia; o con un transportista, con dos de ejemplo), las prendas por talla y color y el peso sugerido; cada campo dice qué le falta. Desde el «…» de una venta con comprobante electrónico, «Emitir guía de remisión» abre la guía ya llena, igual que «Hacer la guía» desde un traslado. Con el plan Premium hay un motivo más, «A una feria o de vuelta»: se elige la feria y si la mercadería «Va a la feria» o «Vuelve de la feria», y la guía sale con la dirección de la feria; con otro plan, ese motivo no se ofrece. Una guía de ejemplo: `#guia-T001-00000001` |
| Tiquetera | En Ajustes, «Tiquetera» (`#ajustes-tiquetera`): por cada caja, el modelo, el papel de 58 u 80 mm, si abre el cajón del dinero al cobrar en efectivo, «Imprimir una prueba», «Buscar» y «Quitar» (con deshacer), y la vista del tique a su ancho real. Por USB en la computadora y por Bluetooth en la app del celular. De ejemplo, 2 de 3 cajas tienen tiquetera. Quien no tiene el permiso de los aparatos la ve sin poder cambiarla |
| En el cierre de caja y en Inicio | El cierre avisa cuántos comprobantes quedan por enviar y cuántos rechazados, y deja cerrar igual. Inicio suma a «Por resolver» el renglón de los comprobantes rechazados o por enviar |

### Ola 3: la tienda de ropa completa

Promociones, comisiones y reposición piden el plan Pro, que es el de la maqueta.
El resto se abre con cualquier plan.

| Recorrido | Qué mirar |
|---|---|
| Separaciones | En el menú, Ventas, «Separaciones» (`#separaciones`; plan Pro, con los vales): las cifras, el aviso de las vencidas que esperan decisión y los filtros (vigentes, vencen pronto, vencidas, entregadas, anuladas). En el punto de venta, «Separar» crea una con su adelanto. En una separación: «Recibir un pago a cuenta», «Recordar» por WhatsApp, «Dar más días», «Cobrar y entregar» (se vuelve una venta) y «Anular la separación». En la vencida de ejemplo (`#separacion-S-0010`), «Decidir el adelanto»: vale, devolver o queda para la tienda (lo autoriza el encargado, si la tienda prende la regla). El adelanto mínimo y el plazo están en «Reglas de su tienda», «Separaciones y vales». Con un plan que no las trae, la caja no muestra «Separar» ni su menú «…» lleva a «Separaciones» |
| Vales | En el menú, Ventas, «Vales» (`#vales`): cifras, filtros y «Crear un vale» a mano, con el PIN del dueño. Un vale (`#vale-V-1043`, de Carmen: S/ 50, de los que usó S/ 30): el vale impreso con su código de barras, de dónde salió, dónde se usó y su historia; imprimirlo, enviarlo, usarlo en una venta o anularlo. En el punto de venta, «Usar un vale» pide su código, que está en la ficha del vale, y dice cuánto falta cobrar; un vale de otro cliente no pasa. Al devolver una venta, una de las salidas es «Un vale». Anular una venta pagada con vale devuelve ese monto al saldo del vale. Con un plan que no trae los vales no salen «Usar un vale» ni «Un vale» al devolver |
| Promociones y precio por mayor | En el menú, Productos, «Promociones» (`#promociones`; plan Pro): la tabla por estado, el «…» de cada una (pausar, terminar, reanudar, copiar, quitar) y «Precio por mayor». «Crear promoción» (`#promocion-nueva`): el tipo (porcentaje de descuento, lleva varias y paga menos, precio especial), a qué aplica, fechas, sedes, «Así se ve en la caja», el margen y el aviso si se cruza con otra. La caja las aplica sola: el precio anterior sale tachado con el nombre de la promoción, y el precio por mayor avisa desde cuántas prendas vale (el polo básico, desde 6). De ejemplo: 20 % en sandalias en todas las sedes, medias «lleva 3 y paga 2» en Gamarra y el polo básico a precio especial en Los Olivos. En la ficha de un producto, «Precios» muestra su precio por mayor y sus promociones. Un precio por mayor que se quitó ya no se aplica ni se muestra en la caja; sigue anotado en la ficha, con quién lo quitó |
| Etiquetas | En el menú, Productos, «Etiquetas» (`#etiquetas`): agregar productos buscando, con el lector (lee también el código de fábrica) o con la cámara; cuántas por talla y color; «Con qué etiqueta» (propuesta): los diseños de la tienda, cada uno con su tamaño y lo que lleva, y la vista a escala del elegido con la primera prenda de la lista; «Desde una compra». Con el permiso de crear modelos y precios, «Cambiar este diseño» y «Crear un diseño» abren el diseño (`#etiqueta-colgar`): su nombre, su tamaño (chica, mediana, caja de calzado u «Otro tamaño» en milímetros), qué lleva y en qué orden (nombre de la tienda, nombre del producto, categoría, talla y color, código del producto, precio, código de barras y un texto suyo; cada cosa con su letra chica, mediana o grande y su negrita), la alineación, «Usar este diseño», «Volver a como viene de fábrica» y «Eliminar este diseño»; la vista previa cambia al instante y avisa si no entra todo o si quitó el código de barras. Cada cambio se guarda solo y se deshace desde el aviso. Desde la ficha de un producto, «Imprimir etiquetas» abre con una etiqueta por cada prenda en stock; desde una compra o una importación que ya entró al stock, con las de lo que llegó |
| Conteos | En el menú, Inventario, «Conteos» (`#conteos`): empezar un conteo por zona, por categoría o de toda la sede. Mientras se cuenta: el lector (lee también el código de fábrica) o la cámara, la cuadrícula a ciegas (una casilla en blanco quiere decir que no se contó), el avance; otra persona puede sumarse. Al revisar: las diferencias, cuánto cuesta lo que sobra y lo que falta, lo no contado y «Aprobar las diferencias», con motivo; si la tienda prende la regla, lo aprueba otra persona, no quien contó. De ejemplo: uno aprobado, uno por aprobar (`#conteo-K-0002`, la vitrina de calzado de Gamarra, que contó Diego) y uno a medio contar |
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
| Pedidos | En el menú, Ventas, «Pedidos» (`#pedidos`; plan Premium): filtros por estado y por canal; «Anotar un pedido»; en «…», «Para probar la maqueta» anota un pedido de ejemplo o hace entrar uno ya pagado de la tienda en línea. En un pedido: la barra de pasos, lo que escribió el cliente y lo que pidió, con el stock libre de cada prenda. El camino: «Separar» (48 horas), «Pedir el pago» (Yape o enlace de pago; abre WhatsApp o copia el mensaje para Instagram; con enlace, «Probar que pagó»), «Pasar a venta» (boleta o factura y medio de cobro; crea la venta y baja el stock), «Enviar» o «Ya lo recogió», y «Ya llegó». Si no alcanza en la sede, quien puede trasladar ve «Traer de…», que arma un traslado desde la otra sede. En «…»: liberar las prendas o cancelar el pedido; cancelar uno ya pagado dice cuánto devolver, queda en la historia del pedido y si la tienda prende la regla, le pide autorización a quien no puede autorizar, como Lucía. El envío cobrado entra a «Cajas y su dinero» como «Cobró el envío». Quien no tiene el permiso de pedidos ve la lista sin botones |
| Tienda en línea | En el menú, Canales (`#tienda-en-linea`; plan Premium). Viene apagada: «Activar su tienda». Qué productos se muestran, de qué sede sale el stock, recojo en tienda por sede, entrega a domicilio por zona con su costo, cómo le pagan (Yape o tarjeta) y «Así la ve su cliente»: el catálogo, la prenda, el pedido y «Pagar», que crea un pedido de prueba en «Pedidos». Sin el permiso de canales, como Diego, se ve con los controles bloqueados |
| Ferias | En el menú, Canales (`#ferias`; plan Premium): en curso, próximas y terminadas; «Nueva feria». En la feria en curso (`#feria-f2`): «Resultado» (cuánto vendió, las prendas, los gastos y cuánto le dejó), «Mercadería» (llevó, vendió, queda allá, regresó), «Caja» (abrir con S/ 100 de sencillo, anotar un gasto, cerrar la caja del día) y «Ventas», con «Anotar una venta». «Llevar mercadería» y «Regresar lo que sobró» son traslados, y avisan si ya había uno a medio armar. Lo que se vende por Yape, Plin o tarjeta entra a «Cajas y su dinero» como «Vendió en…». Lucía vende y abre la caja de la feria, pero no crea ferias ni lleva o regresa mercadería |
| Traslados | En el menú, Inventario, «Traslados» (`#traslados`; plan Pro): filtros por estado y «Nuevo traslado» (`#traslado-nuevo`): de dónde sale y adónde llega (también a una feria abierta), la cuadrícula y el aviso si no hay stock. En un traslado: quién lo preparó, lo envió y lo recibió; «Enviar» (quién lo lleva; avisa si no tiene guía), «Recibir» contando en la cuadrícula (si llega menos o llega de más, queda recibido con diferencia) y «Resolver la diferencia»: apareció después, nunca salió o se perdió, que autoriza el dueño si la tienda prende la regla; lo que llegó de más se descuenta de la sede de origen. En un traslado que todavía no tiene guía, «Hacer la guía» abre la guía de remisión ya llena y, al emitirla, queda enlazada en el traslado. Si el traslado va a una feria o vuelve de ella (plan Premium), la guía sale con el motivo «A una feria o de vuelta». Lucía no arma traslados: recibe los que llegan a su sede, y en `#traslado-nuevo` lee «Usted recibe traslados, no los arma». De ejemplo: uno en camino de Gamarra a Los Olivos (`#traslado-T-0015`) y uno con diferencia, porque llegaron 10 de 11 (`#traslado-T-0013`) |
| Confección | En el menú, Compras, «Confección» (`#confeccion`; plan Premium): las cifras y «Nueva orden». En una orden a un taller (`#orden-OC-0009`): lo que pidió, lo que le entregaron, lo que el taller le debe y lo que usted le debe; la cuadrícula de entregadas y pedidas; «Registrar una entrega» (cada entrega parcial entra al stock), la tela y los insumos que usted le dio (suben el costo de cada prenda), cuánto le cuesta cada prenda y «Pagar al taller», que sale solo a quien puede pagar a proveedores. Diego arma órdenes y registra entregas, pero no paga ni ve los costos |
| Consignación | En el menú, Compras, «Consignación» (`#consignaciones`; plan Premium). «Usted deja en otras tiendas»: «Dejar en otra tienda», «Anotar lo que vendieron», cobrar y, en «…», pedir su reporte por WhatsApp o recoger lo que no se vendió. «Le dejan a usted»: «Recibir en consignación» suma las prendas al stock de la sede; «Anotar lo vendido» sube lo que usted debe y no mueve el stock; devolver lo que no se vendió baja el stock; «Pagar lo vendido» sale solo a quien puede pagar a proveedores. Sin el permiso de ver el costo y la ganancia no se ven el costo ni el precio sugerido |
| Importación | En «Compras», la pestaña «Importaciones» y «Registrar importación» (`#importacion-nueva`; plan Premium): el proveedor del extranjero, los dólares y el tipo de cambio, los productos con su precio en fábrica, el flete, el seguro y los gastos (agencia de aduana, almacén, transporte a la tienda), el adelanto y el saldo. En la importación de ejemplo (`#importacion-i1`): las etapas con su botón («Ya salió», «Ya está en aduana»), los impuestos, lo que cuesta cada prenda puesta en su tienda y cuándo llega. Con un plan que no la trae, la pestaña «Importaciones» no sale, y las importaciones ya registradas siguen en la lista de compras como dato, sin llevar a su pantalla |
| Usted debe, completo | En el menú, Dinero, «Usted debe» (`#pagos-proveedores`; plan Pro; con el Básico, la misma fila abre la lista sencilla de `#cobros-debe`; la ve quien ve la ganancia y paga quien tiene el permiso de pagar a proveedores): cuánto debe, cuánto ya venció, cuánto vence esta semana y cuánto está programado. «Por pagar», agrupado por vencimiento: marque varias deudas y páguelas juntas o prográmelas; pagar pide el código del correo. «Programados»: un pago programado no sale solo; ese día el sistema avisa y usted lo confirma. «Constancias»: cada pago con su constancia para compartir. Junta las compras con la aduana, el flete, los talleres y la consignación |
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
| Más opciones en el punto de venta | En el punto de venta (`#venta-nueva`). Al cobrar con Yape o Plin sale el QR del negocio con el monto, que es de ejemplo. En el plan Premium, con el celular del negocio conectado en Integraciones, la ventana de cobro espera el pago: «Simular el aviso» lo hace llegar y «Cerrar la venta» la cierra sin número de operación. Con la regla «Cobrar la comisión de tarjeta al cliente» prendida, la comisión va en una línea aparte. En el plan Premium, con Juana Mamani de cliente, «Usar puntos» sale debajo del total, en «…» y en la ventana de cobro: cuántos usa y cuánto se descuenta, con «Quitar»; al cobrar, los puntos salen como un vale que se usa en esa venta. Al tocar una línea, cambiar el precio (la venta anota el de antes) y «Va de regalo», con su motivo (y la autorización del encargado, si la tienda la prende). Al elegir talla y color, cuántas hay en sus otras sedes. El lector también lee los otros códigos de fábrica. En «…», «Ocultar montos», «Cómo se usa» y, con una venta a medias, «Probar un corte de luz»: al volver, «Recuperamos la venta que dejó a medias», con «Seguir con ella» o «Descartarla». Las diez reglas de la caja están en «Reglas de su tienda» (`#ajustes-reglas`), con la marca «Propuesta» |
| Caja, Yape, tarjeta y por entregar | En el menú, Dinero, «Cajas y su dinero» (`#cobros-dinero`; todos los planes): al cerrar la caja, lo cobrado con Yape y Plin en el turno, para confirmarlo con su aplicativo sin contar billetes, y las ventas a medias que se descartaron tras un corte. La tarjeta del banco dice la comisión de hoy, y «Cuadrar con el banco» lleva a «Bancos y conciliación». Una venta con tarjeta (`#venta-B001-00000522`): la comisión del banco, que va a sus gastos aunque el cliente haya pagado el recargo. «Ventas hechas» (`#ventas`): la columna de SUNAT y el filtro «Por entregar» (`#ventas-por-entregar`). En una venta pagada, «Más», «Queda por entregar», y después «Ya lo recogió». La venta del punto de venta muestra la prenda de regalo y el recargo por tarjeta. Con el plan Premium, «Más datos» en la ficha de la venta |
| Su caja | En el punto de venta (`#venta-nueva`; todos los planes), toque el nombre de la caja, arriba, o «Su caja» en «…»: solo esa caja, desde cuándo está abierta, a nombre de quién y con cuánto empezó; «Debería haber» con su cuenta, para quien ve lo esperado; «Ventas del turno», por medio de pago, con cuántas ventas y cuánto, lo que quedó por cobrar, lo devuelto y el total; y «Entradas y salidas de dinero», aparte de las ventas. «Entrada de dinero» pide cuánto, por qué y de dónde viene: de afuera del negocio, o de Yape, el banco u otra caja, que entonces bajan. «Salida de dinero»: un gasto (con el plan Pro queda en «Gastos», con su tipo), lo que se llevó el dueño, un depósito en el banco, un pase a otra caja u «Otro», que pide la nota. Nunca saca más de lo que hay, y si la tienda prende «Sacar dinero de la caja», desde S/ 100 lo autoriza el encargado o el dueño. Para verlo a ciegas: «Pantallas», «Ver la maqueta como», Lucía. Ve «Sus ventas del turno», solo las suyas y con sus montos (también el efectivo), y lo que anotó ella; no ve «Debería haber» ni las ventas de Diego en esa caja. La de Los Olivos, que abrió ella, la cierra a ciegas (cambie de sede arriba a la izquierda). La de Gamarra la abrió Diego: igual le sale «Cerrar la caja», en «…» y al pie de «Su caja», y la cierra ahí mismo Diego, Rosa o Jorge, con su PIN si la tienda lo prende (EX-24). «Su caja» muestra lo que le toca a quien vende ahora, no a quien mira la maqueta: para verla como Diego, toque «Vende Lucía», arriba a la derecha (en el celular, «LC»), elija a Diego y escriba seis números cualesquiera. En «Cajas y su dinero» (`#cobros-dinero`), Lucía ve su caja abierta y las cerradas de sus sedes; Diego y Rosa, todas. El cierre trae «Entradas» y «Salidas», el día de la sede (`#dia-0-gam`) las nombra y los asientos (`#reportes-asientos`) llevan lo que puso y lo que se llevó el dueño |
| Cotizaciones | En el menú, Ventas, «Cotizaciones» (`#cotizaciones`; plan Pro): lo cotizado que sigue vivo, lo que espera respuesta, lo que vence hoy o mañana y lo que pasó a venta. «Nueva cotización» (`#cotizacion-nueva`): el cliente (también uno nuevo), las prendas en la cuadrícula de talla y color, el precio por mayor cuando aplica, el descuento con el tope de quien cotiza (más allá pide autorización, si la tienda la prende), cuántos días vale (7 de fábrica), el pago, la entrega y el aviso de que no separa mercadería. En una cotización: enviarla por WhatsApp con el texto a la vista, imprimirla, duplicarla, aceptarla, rechazarla con motivo, darle más días, anularla y «Pasar a venta», que la lleva a la caja con los precios cotizados; si no alcanza el stock, pasa solo lo que hay y queda anotado. La ganancia la ve solo quien ve el costo. Quien solo vende ve las suyas |
| Cupones, packs y certificados de regalo | En el menú, Productos, «Promociones», pestaña «Cupones» (`#promocion-cupones`; plan Pro): los cupones vigentes, por empezar, en pausa y terminados, cuántas veces se usó cada uno y cuánto bajó. «Crear cupón» (`#promocion-cupon-nuevo`): el código, el descuento en porcentaje o en soles, desde cuánto se compra, las fechas, cuántas veces en total y por cliente, y en qué productos, con el cupón como lo ve el cliente. Un cupón (`#promocion-cupon-CU-0001`) se comparte por WhatsApp, se pausa, se termina o se quita de la lista, con Deshacer. En «Crear promoción», el tipo «Pack de varias prendas», como «3 polos por S/ 50», de una categoría, de un producto o de una lista. En el punto de venta el pack se aplica solo, y «Usar un vale» recibe también el código de un cupón y dice cuánto baja. En Ventas, «Vales», «Vender un certificado de regalo»: el monto, para quién, de parte de quién, el mensaje y cómo pagó; el certificado (`#vale-R-1001`) se imprime con su código, se manda por WhatsApp, se canjea con «Usar un vale» y se anula. Con un plan que no los trae, no aparecen |
| Órdenes de compra | En el menú, Compras, «Órdenes de compra» (`#ordenes-compra`; plan Pro): lo que llega esta semana, lo atrasado y las prendas por recibir, con «Recibir». «Nueva orden» (`#oc-nueva`): el proveedor, «Le suele comprar», la cuadrícula, el costo acordado (solo a quien ve el costo), la sede, la fecha, el pago y el plazo. En una orden: enviarla por WhatsApp o por correo, «El proveedor confirmó», «Recibir mercadería» (crea la compra; si llega una parte, la orden queda recibida en parte), «El resto no llegará: cerrarla», anularla con motivo y pedir de nuevo. La orden no mueve stock ni dinero; si se anula la compra que nació de ella, la orden vuelve a como estaba. En «Reposición», «Armar orden de compra» la deja lista con lo que se acaba |
| Compras desde el XML y pedidos de su equipo | En el menú, Compras, «Registrar compra» (`#compra-nueva`; plan Pro): «Subir el XML de su factura» (cualquier archivo carga la factura de ejemplo). Cada línea dice cómo se reconoció; las que no, piden «Enlazar con…» o «Crear producto». «Llenar la compra» pone el proveedor, la serie, la fecha, el crédito y el costo de cada prenda. Subir la misma factura otra vez avisa que ya se registró. En el Básico no sale. En una compra por recibir, «Confirmar lo que llegó»: el lector o la cámara suman una prenda por código. En Premium, la ficha de la compra trae «Más datos». En Compras, «Pedidos de su equipo» (`#pedidos-internos`; plan Pro): «Pedir mercadería» y, en cada pedido, «Aprobar», «No lo apruebo» o «Hay en otra sede»; «Armar la orden» junta los aprobados del mismo proveedor y sede. La vendedora ve solo los suyos, y no abre «Compras hechas» ni la ficha de una compra, que llevan el costo de cada prenda |
| Precios en lote y movimientos de stock | En el menú, Productos, «Catálogo» (`#productos`): marque productos, o tome la lista filtrada, y toque «Cambiar precios» (`#precios-lote`; plan Pro). Puede subir o bajar un porcentaje, sumar o restar soles o poner un precio, que termine en ,90 o al sol. La vista previa muestra el antes y el después, y la ganancia solo a quien ve el costo. El cambio rige hoy o desde una fecha, y lo programado se cancela. Aplicar pide el código del correo y queda en la historia del precio. Están también los filtros «Sin foto» y «Parecen repetidos» (el mismo código o un nombre parecido): «Unir» pasa el stock, las ventas, las compras y los códigos al que se queda, con el código del correo. En la ficha (`#producto-zapatilla-urbana`): «Agregar otro código de fábrica» por talla y color, el precio mínimo en «Precios» y, en «Datos», los campos a su medida (plan Premium). Un ajuste por merma o por consumo interno va a su cuenta en los asientos. En Inventario, «Movimientos de stock» (`#movimientos`): cada entrada y salida de toda la tienda, con filtros de producto, sede, tipo y fechas. La vendedora y el contador ven la ficha sin poder cambiarla |
| Reportes de inventario, compras y clientes | En el menú, Reportes, «Inventario» (`#reportes-inventario`), «Compras» (`#reportes-compras`) y «Clientes» (`#reportes-clientes`; plan Pro). Inventario: cuánto vale lo que tiene, a costo y a precio de venta; lo que no se mueve hace 20 días o más (el filtro ofrece 10, 20 y 30); las tallas y colores agotados de modelos que sí se venden; lo que vale por categoría y por sede; y, en «Movimientos», cada entrada y salida de un producto con su motivo: compra, venta, devolución, traslado, consignación o ajuste. Compras: cuánto compró y a quién, lo que compró cada mes, los costos que subieron frente a la compra anterior y lo que debe, con su vencimiento. Clientes: quiénes le compran más, cuánto le vendió a clientes que ya lo eran, a nuevos y al público general, y «Dejaron de venir» (45 días sin comprar), con «Escribirle» solo a quien aceptó recibir novedades. La vendedora no los abre; el encargado ve sus sedes; el contador, todo |
| Metas de venta | En el menú, Reportes, «Metas de venta» (`#metas`; plan Pro): la meta del mes del negocio, de cada sede y de cada vendedor; cuánto lleva, cómo cierra el mes a este ritmo y cuánto le falta vender por día. La raya marca por dónde debería ir hoy. «Va justo» si a este ritmo cierra entre el 85 % de la meta y la meta; con menos, «Va por debajo». Abajo, los meses anteriores en gráfico y en tabla. El dueño pone y cambia las metas de todo el negocio y el encargado las de su sede, con «Ver cambios»; la vendedora ve la suya y el contador solo lee. Inicio avisa desde el día 4 de una meta que va por debajo |
| Programa de puntos | En el menú, Clientes, «Programa de puntos» (`#puntos`; plan Premium): cuántos clientes tienen puntos y cuánto se entregó en canjes este mes; las reglas (cuántos puntos da cada sol, cuánto vale un punto, desde cuántos se canjea y cuándo vencen) y el nivel «Cliente frecuente». La lista de clientes con sus puntos y los que están por perderlos; canjear, que se entrega como vale, y ajustar a mano con motivo (y autorización, si la tienda la prende). Las reglas las cambia quien tiene el permiso de Ajustes |
| Tarjeta de sellos | En el menú, Clientes, «Programa de puntos» (`#puntos`; plan Premium), pestaña «Reglas», «Cómo premia a sus clientes»: puntos o tarjeta de sellos, una forma a la vez; al cambiar, un aviso dice qué pasa con lo que ya juntaron sus clientes. Con la tarjeta, la pantalla y el menú dicen «Tarjeta de sellos»: en «Clientes», la tarjeta dibujada de cada uno con cuántos sellos lleva, y los filtros «Les falta poco», «Ganaron su regalo» y «Por perder sus sellos»; en el panel de cada cliente, «Entregar su regalo» y «Dar o quitar sellos», con motivo; en «Movimientos», cada sello y cada regalo; la ficha del cliente muestra su tarjeta o sus puntos. Las reglas: desde cuánto una compra pone un sello, cuántos llenan la tarjeta, qué se lleva (un producto, un vale o un descuento), cuándo vencen y en qué sedes. En «…», «Escribirles a quienes les falta un sello» abre la campaña con su grupo y su mensaje. La forma y las reglas las cambia quien tiene el permiso de Ajustes; quien vende entrega el regalo y da sellos (los autoriza quien autoriza lo reservado, si la tienda prende la regla); el contador solo mira |
| Campañas | En el menú, Clientes, «Campañas» (`#campanas`; plan Premium): cada campaña con su estado, a cuántos les llegó y cuánto le compraron después. «Nueva campaña» (`#campana-nueva`) va en tres pasos: a quiénes (los que no vuelven hace 30, 60 o 90 días, los que más compran, los que cumplen años, los que compraron una categoría, los que van a perder puntos o todos), qué mensaje, con la vista en el celular, y cuándo. Solo les llega a quienes aceptaron recibir mensajes, y cada mensaje dice cómo pedir la baja. Nada se manda de verdad |
| Clientes, pedidos sin atender y vehículos | En el menú, Clientes, «Clientes y proveedores» (`#clientes`; todos los planes): el filtro «Cumplen años», con hoy, esta semana y este mes, y «Saludar por WhatsApp» con el mensaje a la vista para cambiarlo antes de enviar; queda anotado quién saludó y cuándo. La ficha de un cliente (`#cliente-carmen`) dice «Lo que suele comprar»: la talla por tipo de prenda, sus colores, lo que más compra y cada cuánto vuelve, todo sacado de sus compras. En «Datos» va su cumpleaños, solo el día y el mes; con el plan Premium, «Más datos» trae los campos a su medida, también en la ficha del proveedor. Quien no puede cambiar la ficha la ve apagada. En Ventas, «Pedidos» (`#pedidos`; plan Premium): cada pedido nuevo dice hace cuánto espera; pasado el tope (30 minutos de fábrica, en las reglas de la tienda) se pone en rojo, sube en la lista y avisa en Inicio, junto con los cumpleaños del día. En Inventario, «Vehículos y conductores» (`#vehiculos`; plan Pro): sus vehículos, quién maneja con su licencia y su vencimiento, y los transportistas que contrata; nada se borra, se marca «Ya no se usa». La guía nueva (`#guia-nueva`) los ofrece para elegir con un toque y avisa si la licencia está vencida el día del traslado |
| Gastos | En el menú, Dinero, «Gastos» (`#gastos`; plan Pro): «Resumen», con lo que falta pagar, lo gastado en el mes, en qué se fue y los últimos 6 meses; «Todos los gastos», con filtros de mes, sede y tipo; y «Gastos fijos», con «Ya lo pagué». «Anotar un gasto» desde S/ 300 pide autorización, si la tienda prende «Anotar un gasto grande». Anular un gasto pide un motivo: queda en la lista, marcado, y el dinero vuelve a su lugar. La vendedora ve lo que anotó hoy; el encargado, lo de hoy de sus sedes; el contador, todo, sin botones |
| Flujo de caja | En el menú, Dinero, «Flujo de caja» (`#flujo-de-caja`; plan Pro): lo que tiene hoy y lo que entra y sale en las próximas 8 semanas, con los sueldos y lo que pide la planilla. Marca la semana en que baja de su colchón y sugiere qué pago mover y qué cobrar. «Solo lo seguro» deja fuera lo estimado. La abre quien ve el costo y la ganancia |
| Bancos y conciliación | En el menú, Dinero, «Bancos y conciliación» (`#bancos`; plan Premium): una tarjeta por cuenta de banco y por billetera, con su saldo en Coddvisor, hasta qué día está conciliada y lo que falta; abajo, las conciliaciones de cada mes. «Conciliar» (`#conciliacion-…`): arriba, el saldo según su banco, el de Coddvisor y la diferencia. «Lo que falta» empieza por los montos distintos y sigue en dos columnas, lo que solo está en su extracto y lo que solo está en Coddvisor; cada renglón trae su motivo probable y su acción: emparejar, anotar un gasto, un cobro o un pago, o dejarlo pendiente. Cerrar con pendientes pide un motivo; una conciliación cerrada solo se lee, y reabrir la última pide un motivo. La ve quien ve los saldos y concilia quien paga a proveedores: el contador y el encargado solo la leen |
| Trabajadores | En el menú, Personal, «Trabajadores» (`#personal`; plan Pro): quién trabaja con usted, por sede, y, para quien ve sueldos, cuánto suman y cuánto le cuestan al mes; la tarjeta del régimen laboral del negocio, con el REMYPE. «Agregar trabajador» (`#trabajador-nuevo`) va en cinco pasos: quién es; puesto, sede y fecha; el contrato y el régimen que propone el sistema, con su costo; el sueldo, la asignación familiar, la pensión y cómo cobra; y «Lo que falta hacer hoy», como el T-Registro y el contrato firmado. La ficha (`#trabajador-dr`): lo que falta, sus datos, el contrato, el T-Registro con «Ya lo registré», los documentos, el sueldo con «Quién vio esto», la pensión y su historia; en «…», cambiar de puesto o de sede, cambiar el sueldo, renovar el contrato y registrar que dejó de trabajar, con su liquidación. «¿Cuánto cuesta contratar?»: un sueldo y los hijos dan el costo al mes y al año en cada régimen, lado a lado. El encargado ve a la gente de sus sedes sin sueldo ni documentos; el contador ve todo y no cambia nada |
| Asistencia | En el menú, Personal, «Asistencia» (`#asistencia`; plan Pro): quién llegó hoy, quién llegó tarde y quién no vino, y la semana y el mes de cada uno. «Marcar en la tienda» es el aparato del mostrador: cada persona toca su nombre (y escribe su PIN, si la tienda lo prende). Corregir una marca crea una nueva y deja la anterior tachada al lado, con quién, cuándo y por qué. Es tardanza pasar de 10 minutos y es hora de más quedarse 30 minutos o más. «En la maqueta son las…» mueve el reloj para ver el día a otra hora. Nadie corrige ni aprueba lo suyo. Quien no maneja el personal ve «Mi asistencia» |
| Horarios | En el menú, Personal, «Horarios» (`#horarios`; plan Pro): la semana de cada sede por turnos, cambiar un turno, «Copiar la semana pasada» y «Avisar el horario por WhatsApp». Avisa lo que no cuadra: más de 48 horas, una semana sin día de descanso, tramos sin nadie, feriados y un horario que cambió después de avisarlo |
| Vacaciones y permisos | En el menú, Personal, «Vacaciones y permisos» (`#vacaciones`; plan Pro): los días que tiene cada uno según su régimen y los que va juntando, «Quién estará fuera» en las próximas semanas y los pedidos por aprobar. «Pedir días», aprobar, rechazar, retirar el pedido propio y anular lo aprobado con motivo: nada se borra, queda «Anulado». Lo que registra quien tiene el permiso, como un descanso médico, queda aprobado de una vez |
| Planilla | En el menú, Personal, «Planilla» (`#planilla`; plan Premium): la planilla del mes abierto, «Lo que no puede esperar» y los meses anteriores; «Calendario», con las boletas, la AFP, la PLAME, la gratificación y la CTS, y «Ya lo hice»; y «Mis boletas», para quien es trabajador. La planilla de un mes (`#planilla-2026-11`): los cinco pasos y cada trabajador con su detalle línea por línea; los días, las faltas y las horas de más salen de Asistencia. Cerrar y pagar piden el código del correo, y el dinero sale de un lugar como gasto de «Sueldos y propinas». Un mes cerrado no se cambia: un ajuste va al mes siguiente. La boleta (`#boleta-pago-2026-11-lc`): el documento, imprimirla, enviarla por WhatsApp y «Recibí mi boleta». La abre el propio trabajador o quien ve sueldos |
| Adelantos y préstamos | En el menú, Personal, «Adelantos y préstamos» (`#adelantos`; plan Pro): lo adelantado en el mes, lo que le deben en préstamos y lo que se descuenta en la planilla del mes; abajo, cada persona con sus adelantos de sueldo y sus préstamos, cuota por cuota. «Dar un adelanto de sueldo» dice cuánto recibe en la mano, cuánto ya se le adelantó y hasta cuánto se le puede adelantar. «Dar un préstamo» lo reparte en 2, 3, 4, 6 o 12 cuotas, desde este mes o los dos siguientes, y pide el código del correo. El dinero sale de un lugar como gasto de «Sueldos y propinas»; anularlo pide un motivo, y lo anulado en «Gastos» sale anulado aquí también. La planilla descuenta sola los adelantos y las cuotas de cada mes. Cada trabajador ve «Mis adelantos y préstamos» |
| Contratos | En el menú, Personal, «Contratos» (`#contratos`; plan Pro): si cada trabajador tiene su contrato al día, con los filtros «Sin firmar» y «Por vencer». El contrato de cada uno (`#contrato-lc`): «Armar el contrato» lo llena solo con los datos del negocio y del trabajador; se imprime, se envía por WhatsApp y, ya firmado, se guarda su foto. «Renovar» ofrece 3, 6 o 12 meses, o pasarlo a sin fecha de fin, con lo que pide la ley al lado. Ahí también se guardan sus otros papeles. La ficha del trabajador enlaza con su contrato y con sus adelantos. El encargado ve a la gente de sus sedes y cada trabajador ve el suyo, en «Mi contrato» |
| Aprobaciones a distancia | En el menú, Control, «Aprobaciones» (`#aprobaciones`; plan Pro). «Por aprobar»: lo que espera el visto bueno del dueño o del encargado (un ajuste de stock grande, una compra o un gasto caros; lo del mostrador se autoriza en persona), cuánto lleva esperando y, en rojo, lo que pasó su tiempo; «Aprobar» o «Rechazar» con motivo, con Deshacer. «Resueltas»: quién aprobó, cuándo y cuánto tardó. «Reglas»: qué pide visto bueno; vienen apagadas y el dueño las prende (la tienda de ejemplo prendió las tres); las que ya están en «Reglas de su tienda» llevan allá. Cada uno aprueba solo lo de sus sedes y nunca lo que pidió él mismo. Como Lucía, «Sus solicitudes» y «Pedir un visto bueno». Con el plan Básico o con el módulo apagado, todo vuelve a la autorización en persona |
| Historial de cambios | En el menú, Control, «Historial de cambios» (`#bitacora`; plan Premium): quién cambió qué y cuándo en todo el negocio, por día, con el antes, el después y el enlace a la pantalla donde pasó. Filtros de persona, tema, sede y fechas, el buscador y «Delicados»: un precio que baja 20 % o más, un ajuste a mano de 10 prendas o más, un cierre de caja con diferencia, un comprobante anulado, un PIN en pausa o una baja. Solo se lee. Cada uno ve lo que sus permisos y sus sedes le dejan ver: el encargado, los precios, el stock, las cajas y los comprobantes de su sede. Descargarlo pide «Exportar todo» |
| Libro de Reclamaciones | En el menú, Control, «Libro de Reclamaciones» (`#reclamos`; todos los planes): lo que espera respuesta, con su plazo en días hábiles, lo respondido y todo; el QR y el aviso de cada sede para imprimir. Un reclamo (`#reclamo-…`): la hoja, su plazo, la venta y quién la leyó. Se responde eligiendo qué se ofrece y por dónde; una respuesta no se edita: se agrega otra. La hoja que llena el cliente desde su celular, sin menú, es `#libro-reclamaciones-gam` |
| Vencimientos | En el menú, Control, «Vencimientos» (`#vencimientos`; todos los planes): la licencia, Defensa Civil, el alquiler, el certificado digital, los extintores y el seguro de cada sede, con su fecha y a quién le avisa. «Ya lo renové» guarda la historia y el documento; «Ya no aplica» lo aparta sin borrarlo |
| Campos a su medida | En Ajustes, «A su medida», «Campos a su medida» (`#ajustes-campos`; plan Premium): los datos propios del negocio en cada ficha (producto, cliente, proveedor, venta, compra y trabajador), con su tipo, si es obligatorio, dónde se ve y en cuántos registros está lleno. Se agregan con la vista previa de la ficha, se ordenan y se apagan sin perder lo escrito; trae ideas de un clic y dice lo que SUNAT no deja quitar ni renombrar |
| Sus documentos | En Ajustes, «A su medida», «Sus documentos» (`#ajustes-plantillas`; plan Premium): su logo y su color, y los siete papeles (cotización, orden de compra, ticket, boleta o factura, guía, vale y boleta de pago), cada uno con su miniatura. En uno (`#ajustes-plantilla-cotizacion`): el papel, el logo y su tamaño, el color, los datos del negocio y los textos al pie, para todas las sedes o para una, con la vista previa al instante. Lo que pide la norma sale fijo, con candado. Solo los cambia quien tiene el permiso de Ajustes |
| Automatizaciones | En Ajustes, «A su medida», «Automatizaciones» (`#automatizaciones`; plan Premium): tareas que el sistema hace solo, cada una dicha en una frase y con su interruptor. «A sus clientes»: recordar un cobro, avisar que una separación está por vencer y saludar por su cumpleaños con un vale. «A usted y a su equipo»: avisar el poco stock, mandar el resumen del día, avisar cuando una caja cierra con diferencia y recordar un contrato o un vencimiento. «Por revisar» junta lo que no salió y lo que necesita un dato. Cada una se cambia, se prueba («Probar ahora» dice a quién le tocaría hoy) y muestra lo que hizo; «Armar una propia» va con tres selectores: cuándo, si y entonces. Las cambia solo quien maneja los Ajustes; los demás las ven sin poder cambiarlas |
| Integraciones | En Ajustes, «A su medida», «Integraciones» (`#integraciones`; plan Premium): conectar el negocio con lo de afuera, sin nombrar marcas, y decidir qué datos salen. «Su contador» (`#integracion-contador`): cada mes le llega a su correo la hoja con las ventas, las compras y los asientos. «Hojas de cálculo» (`#integracion-hojas`): una descarga programada, cada semana o cada mes. «Su banco», para conciliar. «Otro sistema» (`#integracion-otro-sistema`): llaves de acceso de solo lectura o de lectura y escritura, que piden el código del correo y se muestran una sola vez; y avisos a otro sistema cuando hay una venta, un cobro, un cambio de stock, un cliente nuevo o el cierre de una caja. Todo con Deshacer. La abre solo quien maneja los Ajustes. Nada se conecta de verdad |
| Avisos de pago por Yape y Plin | En Ajustes, «A su medida», «Integraciones» (plan Premium), la tarjeta «Avisos de pago en su celular»: el celular del negocio le pasa a la caja el aviso de cada pago por Yape o Plin. Dice si está conectado o sin señal, qué celular, el último aviso y qué lee: solo el monto, el nombre y la hora. Se conecta en tres pasos: la app, el permiso y una prueba con S/ 1.00. «Ver los pagos de hoy» (`#integracion-celular`) pone arriba los que no tienen venta, con «Unir a una venta» o «No es una venta» y su motivo. En el punto de venta, al cobrar con Yape o Plin, la caja espera el pago y, cuando llega, cierra la venta sin pedir el número de operación; «Simular el aviso» lo prueba. Todo con Deshacer. Lo conecta quien maneja los Ajustes; los pagos los revisa también quien confirma cobros. Nada se conecta de verdad |
| Su pantalla a su gusto | Arriba, «Ocultar montos» (también Alt M, el menú de su nombre y el buscador): cada monto se ve «S/ ••••» en todas las pantallas, también en el celular y en oscuro, y al copiar o imprimir sale entero. En el menú de su nombre, el tamaño de letra: Normal, Grande, Más grande y La más grande. Cada pantalla con menú lleva «Cómo se usa», arriba a la derecha: tres pasos, el video de un minuto y lo relacionado. Cada persona guarda lo suyo |
| Ayuda de cada pantalla y novedades | En cualquier pantalla, «Cómo se usa», arriba a la derecha (en el punto de venta, en su menú «…»): tres frases, qué muestra el video de un minuto y hasta tres pantallas relacionadas, solo las que su rol abre y su plan trae. Sin el permiso de ver deudas, Ventas, Clientes y Cobros no hablan de lo que se debe; con la tarjeta de sellos, Programa de puntos habla de sellos. En el menú, «Ayuda», «Novedades» (`#novedades`; cualquier plan y rol): diciembre entero, los meses anteriores cerrados, cada novedad con su pantalla (lo que su plan no trae no se lista) y al final «Lo que viene», con «Me interesa» |
| Inicio con todo prendido | Cada módulo suma a Inicio hasta dos avisos de lo que no puede esperar, y dice cuántos más hay. Si los renglones pasan de nueve, se ven ocho y «Ver todos» abre el resto. Quien no ve «Por resolver» recibe en «Avisos» lo de los módulos que su rol abre, lo más grave primero: la vendedora, un pedido que espera, una venta por entregar o la respuesta a lo que pidió; el contador, solo lo del dinero |

## Qué está simulado

- Entrar con Google, el correo con el código y el enlace del correo para la
  contraseña nueva: no sale nada. La fila «Google no responde» y «Abrir el
  enlace del correo» existen solo en la maqueta.
- Los mensajes por WhatsApp y por Instagram (recordatorios, vales, cupones,
  certificados de regalo, saludos de cumpleaños, pedir el pago, el catálogo, el
  reporte de una consignación): no sale nada, se anota.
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
- La hoja de cálculo: cualquier archivo carga el de ejemplo. El XML de la
  factura de un proveedor, igual: cualquier archivo carga la factura de ejemplo.
- El QR de Yape y Plin al cobrar es un dibujo de ejemplo que no se puede leer.
- El celular del negocio viene conectado y no lee nada: «Simular el aviso»,
  en la caja, hace llegar un pago del monto que se cobra, y la prueba de S/ 1.00
  al conectarlo no mueve dinero.
- El corte de luz: «Probar un corte de luz», en el «…» del punto de venta,
  deja la venta a medias como si se hubiera ido la luz.
- El video de un minuto de «Cómo se usa» todavía no existe: tocarlo avisa que
  en el sistema real se abriría.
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
| `nucleo.js` | Rutas, datos de ejemplo, formatos, paneles, avisos con deshacer, el buscador, el menú con sus grupos (sin lo que el plan no trae: `C.abre`), la lista de «Pantallas», la pantalla «Esto viene con el plan…» para un enlace directo, ocultar montos, el tamaño de letra, «Cómo se usa» y el permiso de cada acción: no dibuja el botón que el rol no trae, no ejecuta su clic y pone «Esto no está en su rol» en la pantalla que no trae |
| `entrar.js` | Entrar, el código del correo, la contraseña nueva, «Google no responde» y elegir negocio |
| `inicio.js` | Inicio, «Por resolver» con el número de operación repetido y los renglones de lo que espera en otras pantallas; y los avisos de los módulos para quien no ve «Por resolver» |
| `ventas.js` | Lista, cobro, ficha con «Ante SUNAT», devolución con dinero o con vale, y anulación con baja o nota de crédito; y lo propuesto: la comisión de la tarjeta, la prenda de regalo, «Por entregar» y lo que otros módulos suman a la ventana de cobro |
| `pdv.js` | El punto de venta: productos, la venta, en espera, PIN y autorizaciones, equipo de piso, modos de venta, sin internet, promociones y precio por mayor, separar, usar un vale y el límite de saldo; y lo propuesto: el QR y el aviso del celular al cobrar, usar puntos, la prenda de regalo, la venta que se recupera tras un corte, diez reglas de la caja y «Su caja», con el dinero que entra o sale aparte de las ventas |
| `emitir.js` | Ola 2: los comprobantes y su estado ante SUNAT, la nota de crédito, la baja, las guías de remisión (también la de un traslado y la de una feria) y la tiquetera; y lo propuesto: vehículos y conductores |
| `tienda.js` | Ola 3: separaciones, vales, etiquetas, promociones y precio por mayor, comisiones, conteos y reposición; y lo propuesto: cupones, packs y certificados de regalo |
| `etiquetas.js` | Propuesta: los diseños de etiqueta de la tienda (qué lleva cada etiqueta, en qué orden, cómo se ve y de qué tamaño), el dibujo de la etiqueta y la pantalla de un diseño |
| `canales.js` | Ola 4: WhatsApp e Instagram, pedidos, tienda en línea, ferias, traslados, confección y consignación |
| `compras.js` | Lista, registrar compra con el costo por prenda o por lote, la cuadrícula de talla y color, confirmar llegada, pagar; de la ola 4, las importaciones y los pagos a proveedores; y lo propuesto: la compra desde el XML y quién abre las compras |
| `productos.js` | Catálogo, ficha con el código de barras de fábrica y la historia del costo, quién ve el costo y quién cambia los precios, crear producto, separar por talla o color con stock, ajustes de stock por aprobar, atributos, cargar desde hoja de cálculo; y lo propuesto: precios en lote, otros códigos de fábrica, unir los repetidos, merma y consumo interno, y movimientos de stock |
| `alta.js` | Abra su negocio: el RUC y su comprobación, el régimen y las series |
| `equipo.js` | Su equipo, roles y permisos, «Quién vio qué», soporte y seguridad, y el código del correo para lo delicado |
| `clientes.js` | Clientes y proveedores, estado de cuenta, hasta cuánto puede deber cada cliente, sus separaciones y vales, quién vio una deuda y recordatorios; y lo propuesto: cumpleaños, lo que suele comprar y los pedidos sin atender |
| `dinero.js` | «Le deben», «Usted debe» y «Cajas y su dinero»: la lista de «Le deben» según el permiso, su dinero por lugar, el cierre de caja y el día de cada sede; y lo propuesto: Yape y Plin al cerrar la caja, las ventas descartadas tras un corte, y quién ve y cierra cada caja |
| `reportes.js` | Reportes y sus gráficos, «Compare con su aplicativo», completar el costo y los asientos |
| `ajustes.js` | Ajustes, cambiar de régimen, sedes y cajas, medios de cobro, reglas de su tienda, su plan, los módulos que se prenden y se apagan, Ayuda y Privacidad |
| `gestion.js` | Propuesta: cotizaciones, órdenes de compra y pedidos de su equipo |
| `gastos.js` | Propuesta: gastos y flujo de caja |
| `reclamos.js` | Propuesta: Libro de Reclamaciones y vencimientos del negocio |
| `personal.js` | Propuesta: la base del personal. Lo que manda la ley laboral como datos con su fecha y su norma, los trabajadores de ejemplo y las cuentas de sueldo, descuentos y aportes |
| `trabajadores.js` | Propuesta: la lista de trabajadores, el alta guiada, la ficha y cuánto cuesta contratar |
| `asistencia.js` | Propuesta: asistencia, horarios, y vacaciones y permisos |
| `planilla.js` | Propuesta: la planilla del mes, las boletas de pago y el calendario de obligaciones |
| `contratos.js` | Propuesta: contratos, adelantos de sueldo y préstamos del personal |
| `informes.js` | Propuesta: los reportes de inventario, de compras y de clientes, y las metas de venta |
| `control.js` | Propuesta: aprobaciones a distancia y el historial de cambios |
| `fidelidad.js` | Propuesta: el programa de puntos, la tarjeta de sellos y las campañas |
| `bancos.js` | Propuesta: bancos y conciliación |
| `personalizar.js` | Propuesta: campos a su medida y sus documentos |
| `automatizar.js` | Propuesta: automatizaciones, integraciones y los avisos de pago en su celular |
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
- **Los cuatro topes del Nuevo RUS** (RF-TRI-05, desde el 10-dic-2026). El
  aviso mira ventas y compras, del año y de cada mes, cada una frente a su
  tope (S/ 96,000 al año y S/ 8,000 al mes). Las compras son la mercadería
  que se registra con su costo. Resta lo anulado y lo devuelto, y no bloquea
  nada. Lo que la maqueta decidió por su cuenta, para conversarlo con el
  tributarista:
  - Una compra cuenta en el mes de la fecha de su comprobante, aunque la
    mercadería todavía no llegue.
  - Cada mes se mide con el tope vigente el primer día de ese mes.
  - Pasar es superar: S/ 8,000 justos todavía caben.
  - De los meses, se avisa el primero que pasó su tope, porque desde ese mes
    ya no cabe; si ninguno lo pasó, el mes en curso, desde el 80 %. Un mes
    que ya cerró cerca del tope no se avisa.
  - Los meses se cuentan desde enero o, si el régimen empezó a regir este
    año, desde el mes en que empezó. El año siempre desde enero.
  - Lo vendido y comprado antes de los días de ejemplo está, mes por mes, en
    `antesDeLosEjemplos` (`datos.js`).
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
- **La prenda de regalo** sale a S/ 0 en el comprobante, con «Regalo, valor
  S/ …», y la venta guarda su valor. Falta confirmar si va como entrega
  gratuita, con IGV sobre su valor de mercado. Lo mismo para el regalo de la
  tarjeta de sellos cuando es un producto.
- **El recargo por pagar con tarjeta**, si el negocio lo cobra: si lleva IGV,
  si es un ingreso y si va en el mismo comprobante (hoy va en una línea aparte,
  con IGV). La comisión del banco va a gastos aunque la pague el cliente.
- **Pagar con puntos o con un vale de regalo** es un medio de pago, no un
  descuento: falta confirmar si debe bajar la base del IGV.
- **El certificado de regalo** se cobra como dinero que entra, no como venta:
  la boleta sale cuando se canjea, por lo que se lleva.
- **El costo de una compra desde el XML** es el precio con IGV de la factura,
  como en las demás compras. Quien usa el crédito fiscal lo tendría sin IGV.
- **La merma y el consumo interno** salen del stock a su costo y van a las
  cuentas 659 y 656. Las cuentas, y si el regalo lleva IGV, los confirma un
  contador.
- **El dinero que entra o sale de la caja sin ser venta** («Su caja», 8-dic-2026):
  lo que puso el dueño, también el sencillo para el vuelto, va a la cuenta 50;
  lo que se llevó, a la 14; otra entrada, a la 75, y otra salida, a la 16. Un
  depósito en el banco o un pase a otra caja no deja asiento. Las cuatro
  cuentas son de muestra y llevan la marca «Propuesta»: el contador confirma
  cuáles van y si lo que pone el dueño es aporte o préstamo.
- **El aviso del celular como prueba del cobro**, en lugar del número de
  operación: al unirlo a una venta por confirmar, la deja cobrada.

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
- **El recargo por pagar con tarjeta**: si se puede cobrar al cliente, cómo
  avisarle antes de la compra y si se devuelve cuando devuelve todo. Hoy la
  regla viene apagada y la caja pide avisarle antes de cobrar.
- **El nombre de quien paga por Yape o Plin** llega con el aviso del celular y
  queda en la venta: cuánto tiempo se guarda y cómo se le informa. La app del
  celular lee sus notificaciones.
- **El certificado de regalo** dura 365 días, no se cambia por dinero y, si se
  anula después de usar una parte, el saldo se pierde.
- **El saludo de cumpleaños** a quien no aceptó recibir novedades va sin
  ofertas.

### Comprobantes, notas de crédito y guías

- **El rótulo «Corregir una venta (nota de crédito)»** está por decidir con la
  fundadora.
- **Quién hace una nota de crédito a mano.** El permiso nuevo lo trae el
  encargado. Que la autorice otra persona es una regla de la tienda, apagada
  de fábrica. Corregir un comprobante rechazado no pide autorización.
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
  usa S/ 500. Pasarlo avisa o pide autorización, según la regla.
- **El cambio por otra prenda** solo deja elegir otra talla o color del mismo
  producto al mismo precio. Una prenda de otro precio se devuelve, con dinero
  o con un vale, y se vende aparte.
- **Las ventas en espera al cerrar la caja.** Hay que decidir cada una, si
  queda para mañana o se descarta, antes de cerrar. Quien cierra sin ver lo
  esperado ve esas ventas, pero no cuánto cobró cada persona.
- **Dos cobros con el mismo número de operación.** Las dos salidas: un número
  mal anotado, o un solo pago y el otro perdido, que autoriza el dueño si la
  tienda prende «Dar por perdido un cobro o un saldo».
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
  adelanto para la tienda. Dar más días o decidir el adelanto no pide nada de
  fábrica; con su regla prendida, lo autoriza el encargado. La venta que sale
  de una separación respeta el precio del día en que se separó.
- **El vale.** Dura 90 días y avisa 30 días antes de vencer. Crear o anular
  uno a mano no pide nada de fábrica; con su regla prendida, lo autoriza el
  dueño.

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

- **Los ajustes de stock.** De fábrica ajusta sin esperar a otro todo el que
  puede ajustar stock (hasta el 9-dic-2026, solo el dueño). Con la regla en
  «Solo el dueño», lo de los demás queda propuesto hasta que otra persona lo
  aprueba.
  Propone quien ajusta stock o vende, y puede retirar lo que propuso. Aprueba
  quien tiene el permiso de stock, trabaja en esa sede y no lo propuso; quien
  ajusta sin esperar a otro aprueba también lo suyo. Falta decidir si aprobar
  merece un permiso propio. Ajustar directo mientras hay un
  ajuste propuesto para la misma prenda solo se avisa.
- **Dos caminos para aprobar una diferencia de stock.** El conteo se aprueba
  en su pantalla, según su regla; el ajuste, en «Ajustes de stock». Falta
  decidir si se juntan.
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
- **Los conteos** son a ciegas. Aprobar las diferencias pide motivo. De
  fábrica lo aprueba quien contó; con su regla prendida, lo aprueba el
  encargado, y nunca quien contó. Las zonas de cada sede son un dato:
  falta poder cambiarlas en Ajustes.
- **La reposición** mira 4 semanas de ventas y propone cubrir 4. Alerta en
  rojo cuando quedan 7 días de stock y en ámbar cuando quedan 14.
- **Los traslados.** Recibe quien tiene el permiso de trasladar o quien vende
  en la sede que recibe. Dar mercadería por perdida no pide nada de fábrica;
  con su regla prendida, lo autoriza el dueño. Lo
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
- **Separar para un pedido** dura 48 horas. Cancelar un pedido ya pagado no
  pide nada de fábrica; con su regla prendida, lo autoriza el encargado. Traer
  la prenda de otra sede pide el permiso de
  trasladar. Los plazos de envío y la hora de llegada son de ejemplo.
- **Devolver el dinero de un pedido pagado** no deja rastro en «Cajas y su dinero»:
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
  lugar en «Cajas y su dinero». La vendedora que
  atiende la feria vende y abre su caja, pero no puede regresar lo que sobró
  ni dar la feria por terminada, aunque es ella quien está ahí.
- **La consignación.** La tienda se queda con 25 % y se liquida cada 15 días.
  La comisión se calcula sobre el precio pactado. El punto de venta no
  distingue las prendas que otros le dejaron en consignación: por eso «Anotar
  lo vendido» se hace a mano y no mueve el stock, que ya bajó en la caja.
- **La confección.** Una orden a un taller se espera en 14 días.
- **La importación nueva.** Adelanto de 30 %, saldo a 30 días y llegada en 45
  días. Las etapas son en fábrica, en camino, en aduana y llegó.

### Usted debe: pagos a proveedores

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
- **El menú cambia con el rol.** Una fila que el rol no abre no sale, ni en el
  buscador (EX-22, 8-dic-2026). La vendedora no ve «Le deben», «Usted debe»
  ni «Ventas y ganancia»; en Reportes ve «Su turno». Quien no ve los contratos
  de otros ve «Mi contrato».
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
  crédito a mano piden el permiso de vender; la nota la autoriza otra persona
  si la tienda prende su regla.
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
- **Lo que el plan no trae no aparece.** Cambió el 8-dic-2026 a pedido de la
  fundadora: antes salía con candado en el menú y en las pantallas, para que el
  dueño supiera que existía. Ahora cada plan ve solo lo suyo, y los planes se
  comparan en Ajustes, «Su plan». La prueba `sp` lo revisa con los cuatro planes
  y con uno inventado: cada pantalla, el buscador, «Crear», el menú angosto,
  «Cómo se usa», el celular, la caja, el menú de una venta, la devolución y los
  comprobantes. Con un plan que trae la función, además exige que salga. Falta decidir si el sistema debe sugerir el plan de
  arriba en algún momento justo, como al llegar al tope de cajas o de
  comprobantes, y dónde.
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
- **El menú creció a 59 filas** con el Premium. Con los grupos cerrados se ven
  11, más Ajustes y Ayuda al pie; con el plan Básico son 23 en total, porque lo
  que su plan no trae no sale. Falta probar
  con dueños si se entiende o si conviene nacer con menos y sumar. Para que
  ninguna fila se corte, el menú de la computadora pasó de 248 a 276 px.
- **Inventario salió de Productos** el 9-dic-2026, a pedido de la fundadora
  (EX-25). El menú pasó de nueve a diez grupos, y cada uno quedó más corto. El
  tope de nueve filas por grupo es una propuesta: Personal está justo en nueve
  con el Premium. Falta probar con dueños si buscan los traslados y las guías
  en Inventario.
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

### El punto de venta: más opciones (propuesta)

- **Diez reglas de la caja** en «Reglas de su tienda», con su valor de fábrica: el QR de Yape al cobrar (sí), la comisión de tarjeta al cliente (no), recordar el vuelto (sí), el vendedor cambia el precio (sí, queda anotado), el precio mínimo (apagado), la prenda de regalo (no se pide, queda anotada; hasta el 9-dic-2026, con el PIN del encargado), el stock de otras sedes (sí), vender solo con la caja abierta (sí), el comprobante por defecto (siempre boleta) y el nombre de quien no da el suyo («Público general»). Son datos.
- **Cambiar el precio** no pide nada de fábrica: bajarlo cuenta como descuento y, si pasa el tope del rol (10 %), pide autorización solo si la tienda prende «Pasar el tope de descuento». La venta anota el precio de antes y el nuevo. Las otras dos opciones piden autorización para cualquier cambio, también para subirlo.
- **La comisión de la tarjeta**, con la regla prendida, va en una línea aparte con la tasa del medio de pago (3.99 % en el ejemplo), y la caja pide avisarle al cliente antes de cobrar.
- **La prenda de regalo** sale a S/ 0, descuenta el stock y guarda su motivo y su valor.
- **Tras un corte**, la caja recupera la venta a medias. Descartarla no la borra: queda anotada y el cierre de la caja la muestra.
- **Usar puntos** (plan Premium, con el programa de puntos) va desde lo mínimo para canjear hasta lo que falta cobrar. Los puntos se canjean recién al confirmar el cobro, como un vale a nombre del cliente que se usa en esa venta. Si la venta no se cobra, no se tocan; si el canje no se puede, la venta no se cierra. Pide el mismo permiso que canjear en «Programa de puntos».
- **El aviso del celular** (plan Premium, con Integraciones) espera el pago de Yape o Plin por el monto exacto. La venta anota de quién llegó y no pide el número de operación. Con la regla «Cerrar la venta sola cuando llega el pago exacto», que viene apagada, se cierra sola. Con dos medios de pago, no espera.
- **El lector de la caja** encuentra también los otros códigos de fábrica, y la etiqueta vieja de un producto que se unió a otro vende el que quedó.
- **Falta decidir**: anular una venta pagada con puntos devuelve el saldo al vale, no los puntos; y los puntos se ganan sobre todo el total, también sobre lo que se pagó con puntos.

### Caja, Yape, tarjeta y por entregar (propuesta)

- Con la regla «Llevar el saldo de Yape y Plin en la caja», prendida de fábrica, quien cierra ve lo cobrado con cada billetera en su turno y responde «Sí, lo veo» o «No cuadra». No cuenta billetes y no frena el cierre. El turno empieza en el último cierre de hoy.
- La comisión de la tarjeta, 3.99 % de ejemplo, es un dato del medio de pago y cada cobro guarda la suya.
- La comisión se anota siempre como gasto, en «Comisiones del banco y la tarjeta», también cuando el cliente pagó el recargo: el banco cobra sobre todo lo que entró y deposita el neto. Si se corrige el cobro, la comisión vuelve.
- El contador confirma cómo se trata el recargo y su IGV. El abogado confirma si se puede cobrar y si se devuelve con una devolución.
- «Cuadrar con el banco» lleva a «Bancos y conciliación». Si su plan no lo trae, el enlace no sale.
- «Por entregar» es una venta pagada que el cliente recoge otro día. La prenda ya salió del stock y queda guardada en la sede. El aviso sale en Inicio cuando pasó el día. Lo entrega quien vende.
- La ficha muestra la prenda de regalo con su motivo y lo que vale, y el recargo por tarjeta como una línea sin enlace. El comprobante dice «Regalo, valor S/ …». El recargo no sale en «Devolver o cambiar».
- Al cerrar la caja se ven las ventas a medias que se descartaron tras un corte, con quién la armaba, quién la descartó y cuánto era. No movieron el stock ni la caja. Quedan en el cierre y en «El día».
- Con el plan Premium, la ficha de la venta trae «Más datos», con sus campos a su medida. Los cambia quien vende.
- Abrir, cerrar y pasar dinero de la caja piden el permiso de la caja. Dar el día por revisado pide el de autorizar. Enviar el comprobante, anular y completar una nota piden el de vender.
- **«Su caja»** lo pidió la fundadora el 8-dic-2026. En el punto de venta, el nombre de la caja abre solo esa caja. Lo que entra o sale aparte de las ventas queda a nombre de quien vende ahora, con la hora, aunque la caja esté abierta a nombre de otra persona. Los motivos son datos (`motivosCaja`, en `datos.js`), cada uno con su cuenta. Viene con todos los planes; solo los tipos de gasto dependen de que el plan traiga Gastos: sin él, el gasto usa la lista de siempre.
- **Quién cierra una caja.** El permiso nuevo «Ver y cerrar todas las cajas» (`cajas-todas`, propuesta) lo traen el dueño y el encargado. Sin él, «Cajas y su dinero» muestra la caja abierta a su nombre y las cerradas de sus sedes, y solo se cierra la propia. En la caja de otra persona se vende y se anota lo que entra o sale. «Cerrar la caja» igual sale a quien lleva caja: si está a nombre de otra persona, la cierra ahí mismo esa persona, o quien puede cerrar todas, con su PIN, y el cierre queda a su nombre (EX-24, lo preguntó la fundadora el 8-dic-2026). «Cuánto tiene ahora» y «Lo que viene en 7 días» suman todo el dinero del negocio: salen solo a quien ve todas las cajas, para que lo que no se ve no cuente en lo que se muestra (aunque la tienda deje ver lo esperado a quien vende).
- **Dos reglas nuevas** en «La caja», con la marca «Propuesta»: «Sacar dinero de la caja» (de fábrica no se pide; hasta el 9-dic-2026, con el PIN del encargado) y «Desde cuánto una salida de dinero es grande» (de fábrica, S/ 100; su nombre ya no promete una autorización, porque de fábrica no se pide ninguna). Si se pide, quien puede autorizarla no pide nada, y nadie se autoriza a sí mismo. Una salida que es un gasto de más del monto de Gastos pide lo que diga la regla «Anotar un gasto grande», la misma que vale en Gastos; si piden las dos reglas, se autoriza una sola vez.
- **A ciegas** se ve solo lo que anotó uno mismo, sin totales, y el aviso de que no alcanza no dice cuánto hay. «Debería haber» suma lo mismo que el cierre, que ahora trae «Entradas» y «Salidas».
- **Falta decidir**: «Deshacer», en el aviso, quita lo recién anotado, como en «Pasar dinero»; en el sistema, el libro de caja solo se anexa, así que sería un movimiento contrario. Sin el permiso nuevo, la lista de cierres, Yape y el banco se siguen viendo en «Cajas y su dinero», y «Pasar dinero» ofrece todos los lugares, como antes.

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

- **Qué pide visto bueno y quién lo da.** Un ajuste de stock de más de 10
  prendas y una compra de más de S/ 5,000, solo el dueño (en el ejemplo,
  S/ 3,000). Un gasto, desde el tope de Gastos, el encargado o el dueño. Las
  tres reglas vienen apagadas (EX-27) y se prenden en «Reglas»; la tienda de
  ejemplo las prendió hace dos semanas.
- **Lo del mostrador no se pide a distancia** (lo decidió la fundadora el
  8-dic-2026). Un descuento sobre el tope, anular una venta o devolver dinero
  tienen a un cliente esperando: ahí manda el tope de cada vendedor y, sobre
  el tope, la autorización en persona, si la tienda la prende en «Reglas de su
  tienda». Un cambio de prenda
  no pide permiso.
- **Cuándo se pone en rojo un pedido:** a las 12 horas un gasto y a las 24 un
  ajuste o una compra.
- **Ninguna pantalla pide el visto bueno sola**: se pide con «Pedir un visto
  bueno». Un gasto sobre el tope, en Gastos, pide la autorización en persona si
  la tienda prende «Anotar un gasto grande»;
  falta que Gastos, Compras y los ajustes de stock ofrezcan pedirlo a
  distancia.
- **El historial se guarda 24 meses.** Los precios son de todo el negocio,
  pero el historial los anota en la sede desde donde se cambiaron.
- **El contador lee el historial, pero no lo descarga**: descargar pide
  «Exportar todo», que su rol no trae, aunque el rol dice que descarga los
  reportes. Falta decidir si el contador descarga todo o solo los reportes.

### Puntos y campañas (propuesta)

- Un punto por sol; un punto vale S/ 0.05; se canjea desde 100 puntos; vencen
  a los 6 meses sin comprar; se ganan en todas las sedes y en los pedidos.
  «Cliente frecuente»: desde S/ 1,500 comprados en 12 meses, gana 50 % más
  puntos. Son datos.
- Ajustar puntos a mano, hasta 5,000 puntos, no pide nada de fábrica; con su
  regla prendida, lo autoriza quien autoriza lo reservado.
- El canje de verdad ocurre al cobrar: en el punto de venta, «Usar puntos»
  anota cuántos usa y, al confirmar el cobro, los vuelve un vale a nombre del
  cliente que se usa en esa venta. Queda en «Movimientos» como canje en la
  caja.
- Una campaña tiene hasta 320 letras, sale entre las 09:00 y las 20:00 y se
  programa hasta con 60 días. «Vendió después» cuenta lo comprado en los 7
  días siguientes. El tope de 500 mensajes al mes es un supuesto.
- Cada mensaje termina diciendo cómo pedir la baja. Lo que se le dice al
  cliente sobre sus datos lo confirma un abogado.

### Tarjeta de sellos (propuesta)

- Una forma a la vez: puntos (de fábrica) o tarjeta de sellos. La elige quien
  tiene el permiso de Ajustes, en «Reglas», con historial y Deshacer.
- Al pasar a sellos, los puntos que quedan se canjean como siempre y vencen a
  su plazo completo desde ese día; las compras ya no suman puntos. Al volver a
  puntos, los sellos se guardan. Las ventas ya registradas se quedan con la
  forma de antes.
- Los sellos no se guardan: se cuentan de las ventas con el nombre del
  cliente. Darlos o quitarlos a mano y entregar el regalo son movimientos
  nuevos.
- De fábrica: una compra de S/ 50 o más pone un sello, uno por día; 8 llenan
  la tarjeta; el regalo es un polo básico; no vencen; vale en todas las sedes.
  Son datos, y cada cambio vale desde ese momento.
- El regalo puede ser un producto, un vale de S/ 1 a S/ 500 o un descuento de
  10 % a 50 % en su próxima compra. El vale se crea si «Vales» está prendido.
  El regalo ganado no vence.
- Si los sellos vencen (a los 6 o a los 12 meses sin comprar), el plazo corre
  solo mientras el negocio usa la tarjeta.
- Dar o quitar sellos a mano: hasta 10 de una vez, con motivo; con la misma
  regla prendida, lo autoriza quien autoriza lo reservado. No se quitan más de
  los que tiene.
- Al cobrar con el nombre del cliente, el sello se pone solo. Que el
  comprobante diga cuántos lleva y entregar el regalo desde la caja está por
  construir: el regalo saldría a S/ 0.00 y bajaría del stock. Hoy se anota
  como entregado.
- Campañas: «Les falta un sello para su regalo» y «Ganaron su regalo y no lo
  recogen», con su plantilla y los datos «Sus sellos» y «Su regalo», solo con
  la tarjeta.
- El ejemplo: empezó con la tarjeta el 8 de enero, pasó a mano los sellos de
  cartón y cambió a puntos el 18 de mayo; sus clientes guardan esos sellos.
- Cómo sale el regalo en el comprobante y el vale de regalo como forma de pago
  lo confirma un contador.

### Gastos y flujo de caja (propuesta)

- Un gasto desde S/ 300 pide autorización si la tienda prende «Anotar un gasto
  grande»; un gasto fijo avisa 5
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
- La diferencia se anota como gasto «Comisiones del banco y la tarjeta», el
  mismo tipo de la comisión de la tarjeta, o como otra entrada.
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

### Cupones, packs y certificados de regalo (propuesta)

- Vienen con el plan Pro. Con un plan que no los trae no aparecen: ni la pestaña «Cupones», ni «Vender un certificado de regalo», ni el pack al crear una promoción.
- Un cupón lleva un código de 4 a 16 letras o números; la caja lo lee sin importar mayúsculas, espacios ni guiones. Uno nuevo dura 30 días y vale una vez por cliente. Son datos.
- El cupón no se suma a una promoción ni a un descuento a mano: baja solo las prendas que no tienen otro precio. La compra mínima cuenta toda la venta.
- Un cupón con límite por cliente pide elegir el cliente de la venta. Cuentan las ventas que no se anularon y las separaciones vigentes que lo llevan.
- Un cupón no se borra: se pausa, se termina o se quita de la lista, con Deshacer.
- Un pack lleva de 2 a 12 prendas y uno nuevo empieza con 3. Entran primero las prendas de mayor precio, se aplica solo si sale más barato y no baja más del 70 %, el tope de las promociones.
- Un certificado de regalo va de S/ 20 a S/ 2,000, con los montos de siempre S/ 50, 100, 150 y 200. Dura 365 días desde que se vende: es una regla de la tienda.
- El certificado es al portador: lo usa cualquier cliente, en una o en varias compras, y no se cambia por dinero. Su código empieza con R.
- Se cobra como dinero que entra, no como venta: la boleta sale cuando se canjea, por lo que se lleva. Lo confirma un contador.
- Anular un certificado que nadie usó devuelve lo que se pagó, por el mismo medio. Si ya se usó una parte, el saldo se pierde: lo confirma un abogado. Anularlo pide lo mismo que anular un vale a mano.

### Compras desde el XML y pedidos de su equipo (propuesta)

- **El XML viene con el plan Pro.** Lo sube quien registra compras. Una línea se enlaza por su código de barras, por el código del proveedor si ya se enlazó antes, o por el nombre, que pide revisarla.
- **El costo es el precio con IGV de la factura**, como en las demás compras; falta que lo confirme un contador. Un proveedor nuevo se agrega con su RUC, y el crédito toma el vencimiento del XML.
- **Una factura repetida** (mismo RUC, serie y número) se avisa antes de crear nada.
- **Al recibir**, la primera lectura pone la cuadrícula en cero y cada código suma una prenda. La cámara se detiene en lo que se pidió.
- **Pide quien vende y responde quien compra**, en sus sedes. Nadie responde su propio pedido, y quien solo vende ve los suyos.
- **Los aprobados del mismo proveedor y la misma sede** van en una sola orden. Si la orden se anula, el pedido vuelve a «Aprobado».
- **«Hay en otra sede»** arma el traslado con lo que haya libre. «Llegó» sale de la orden o del traslado.
- **Quien pidió ve la respuesta en su pedido**; Inicio se la muestra por 2 días. Nada se borra y todo tiene Deshacer.
- **Las compras llevan el costo de cada prenda.** «Compras hechas», la ficha de una compra o de una importación, «Reposición» y «Usted debe» los abre quien ve costos o quien compra. Quien solo vende pide lo que necesita en «Pedidos de su equipo», y la pestaña Compras del celular lo lleva ahí.

### Precios en lote y movimientos de stock (propuesta)

- El precio se cambia de cinco formas: subir o bajar un porcentaje, sumar o restar soles, o poner un precio. Se redondea a ,90 (viene así de fábrica), al sol o sin redondear. Son datos.
- De una vez se sube o se baja hasta 100 %, para que un error de tipeo no deje los precios por el piso. Es un dato.
- Un producto con precio mínimo no baja de él en un cambio en lote: queda igual y la vista previa dice por qué.
- En la ficha, para bajar el precio por debajo del mínimo, primero se cambia el mínimo.
- Un cambio con fecha se aplica solo ese día y se puede cancelar antes.
- Aplicar pide el código del correo y lleva Deshacer. Quien no ve el costo cambia precios sin ver la ganancia.
- Dos productos parecen repetidos si tienen el mismo código, o si todas las palabras del nombre más corto están en el otro, en la misma categoría. Son datos.
- «No son el mismo» saca el par de la lista.
- Unir pasa el stock sede por sede, con su movimiento, y también las ventas, las compras y los códigos de fábrica al que se queda.
- El otro producto queda eliminado, con el enlace al que se quedó.
- Falta decidir si en el sistema real la venta guarda el producto de entonces.
- Un código de fábrica es de una sola prenda. Quitarlo lo deja eliminado, no lo borra.
- La merma (prenda dañada, se perdió) va a la cuenta 659 a su costo, y el consumo interno (uso de la tienda, regalo o muestra), a la 656. Las cuentas, y si el regalo lleva IGV, los confirma un contador.
- «Movimientos de stock» abre con los últimos 30 días y muestra 50 por vez.
- El valor al costo lo ve solo quien ve el costo. Descargar pide el permiso de exportar.
- La comisión por pagar con tarjeta es un servicio de la caja: no sale en el catálogo, en «Desactivados», en «Movimientos» ni en «Parecen repetidos».
- Quien no tiene el permiso de productos ve la pestaña «Datos» sin poder cambiarla, también los campos a su medida.

### Clientes, pedidos sin atender y vehículos (propuesta)

- El cumpleaños se anota con el día y el mes, sin el año. Inicio avisa el
  mismo día a quien puede saludar. Un saludo enviado hasta 7 días antes cuenta
  para ese cumpleaños, y la semana empieza el lunes. Son datos.
- El saludo es una plantilla que se cambia antes de enviar; lo manda quien
  puede recordar un cobro. A quien no aceptó novedades se le envía solo el
  saludo, sin ofertas.
- «Lo que suele comprar» sale de sus compras, sin lo devuelto: la talla que
  más compra en cada tipo de prenda, hasta 3 colores y 3 categorías, y cada
  cuánto vuelve.
- Un pedido nuevo sin respuesta se pone en rojo a los 30 minutos; la regla
  ofrece 15, 30, 60 o 120. Pedir el pago ya cuenta como atenderlo. La lista
  pone primero lo que espera hace más.
- «Vehículos y conductores» pide el permiso de hacer una guía. La licencia
  avisa 30 días antes de vencer; vencida, la guía avisa pero deja emitir.
- El número de registro del transportista lleva de 4 a 20 letras o números:
  lo debe confirmar quien conoce la norma de transporte.
- Los datos de un cliente (su cumpleaños, su permiso de novedades y sus campos
  a su medida) los cambia quien vende; los de un proveedor, quien ingresa
  mercadería. Los demás los ven apagados.

### Avisos de pago por Yape y Plin (propuesta)

- La caja toma el pago del mismo monto y del mismo medio que llegó en los últimos 10 minutos y que no está unido a otra venta. Si no era de ese cliente, «No es de este cliente» lo deja para después.
- El aviso reemplaza el número de operación y, al unirlo a una venta por confirmar, la deja cobrada. Falta confirmarlo con un contador.
- Un pago suelto se une a una venta por Yape o Plin del mismo monto, de hasta una hora antes o después, que todavía no tenga su aviso.
- Inicio avisa cuando un pago lleva más de 30 minutos sin unir y cuando el celular pasa 10 minutos sin señal en el horario de la tienda.
- «Cerrar la venta sola cuando llega el pago exacto» viene apagada.
- Lo que no es una venta queda en la lista con su motivo, pero todavía no entra a Dinero.
- Hay un solo celular para todo el negocio. Con varias sedes, quizá convenga uno por sede.
- El aviso trae el nombre de quien paga: conviene revisar con un abogado cómo se informa y se guarda.

### Su pantalla a su gusto (propuesta)

- **Ocultar los montos tapa lo que se ve, no lo que se guarda.** El número sigue en la página: se copia y se imprime entero. Lo que usted escribe, como el adelanto de una separación, no se tapa.
- **Cada persona tiene lo suyo.** Si otra persona entra en el mismo aparato, ve sus montos y su letra.
- **La letra agranda todo junto:** el texto, los botones, los íconos y los espacios. Nunca deja la pantalla más angosta que la de un celular chico (320 px, un dato).
- **Con la letra agrandada,** «Cómo se usa» sube al renglón de «volver» en las pantallas con botones. En el celular, la barra de la caja pasa a dos renglones y «Cobrar» queda entero.
- **«Cómo se usa»** dice tres pasos, el video de un minuto y hasta tres pantallas relacionadas. Lo que su plan no trae o su rol no abre no sale.
- **En una frase,** el nombre de una función va en minúscula, salvo que empiece con una palabra de varias mayúsculas («WhatsApp», «SUNAT»). Si empieza con un nombre propio de una sola mayúscula, lo dice su dato.
- **«Esto no está en su rol»** nombra todos los permisos que sirven: «A», «B» o «C».

### Ayuda de cada pantalla y novedades (propuesta)

- Cada pantalla trae «Cómo se usa»: qué responde, lo primero que se hace ahí y un consejo, una oración cada uno. También dice qué muestra su video de un minuto y lleva hasta tres pantallas relacionadas.
- Los textos viven en `ayuda-pantallas.js`; el botón y el panel, en `nucleo.js`. Vale la ayuda de la ruta exacta o la del comienzo de la ruta («venta-»).
- La ayuda no lleva montos, plazos ni topes de las reglas o del plan, ni nombra los medios que lee el celular: si el negocio los cambia, sigue diciendo la verdad.
- Si la pantalla cambia con un permiso o con lo que eligió el negocio, la ayuda cambia con ella.
- No llevan ayuda las pantallas de antes de entrar, las que ve el cliente ni los atajos que solo llevan a otra pantalla.
- «Novedades del sistema» se abre desde Ayuda, con cualquier plan y rol. Lo que su plan no trae sale marcado y lleva igual a su pantalla. Lo que su rol no abre no se lista: se cuenta al pie del mes.
- Una novedad sale solo si su pantalla o su función ya existe. Una idea de «Lo que viene» deja de salir el día que llega. Se pregunta por la función, nunca por el plan.
- «Me interesa» se guarda para cada persona y se puede deshacer. Falta decidir cómo le llegan esos votos al equipo de Coddvisor.
- Los meses y los textos de Novedades son de ejemplo. Falta decidir quién escribe las novedades de cada mes.
- El video todavía no existe: en la maqueta, tocarlo avisa que en el sistema real se abriría.

### Etiquetas a su medida (propuesta)

- La tienda arma sus etiquetas en «Etiquetas» (EX-28). Elegir con cuál se imprime e imprimir es de quien entra a la pantalla; cambiar, crear o eliminar un diseño pide el permiso de crear modelos y precios. No tiene fila propia en el menú ni tarjeta en Ajustes: el diseño es una pantalla hija de «Etiquetas» (EX-22).
- Los diseños son del negocio, no de cada sede ni de cada impresora. Falta decidir si una sede puede tener los suyos.
- «No entra» se mide con la prenda de muestra. Un nombre más largo se corta con puntos suspensivos y no avisa: falta decidir si «Etiquetas» avisa por prenda antes de imprimir.
- Los avisos de «no entra» y de «sin código de barras» salen en la pantalla del diseño, no en «Etiquetas», donde se imprime. Un diseño al que se le quita todo imprime etiquetas en blanco. Falta decidir si «Etiquetas» repite los avisos y si un diseño puede quedar sin nada.
- Imprimir sigue simulado. No cubre rollos, la separación entre etiquetas, varias por fila ni el lenguaje de la impresora.
- El tamaño mínimo del código de barras (25 por 3 milímetros) y los topes de un tamaño propio son cifras por confirmar con una impresora y una lectora de verdad.
- Un diseño eliminado queda guardado con su estado. No hay historial de quién cambió un diseño, y el buscador encuentra «diseño de etiqueta», no un diseño por su nombre.
- Un diseño nuevo nace como copia del que está en uso y no cambia con cuál se imprime. Una tienda guarda hasta ocho diseños: el tope es un dato.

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
