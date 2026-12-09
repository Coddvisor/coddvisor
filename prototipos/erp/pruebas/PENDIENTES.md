# Lo que queda de la maqueta del ERP

Cierre del 8 de diciembre de 2026. La maqueta está en `prototipos/erp/` y su
guía es `prototipos/erp/LEEME.md`. Todo es propuesta fuera de las olas 0 a 4:
no se une a `main` sin una solicitud de revisión que apruebe un administrador
del repositorio.

## Cómo quedó

**Los diez encargos de la pausa están integrados** y escritos en el LEEME,
cada uno con su fila en «Propuestas fuera de las olas» y su sección en «Lo que
queda por decidir»:

| Prefijo | Encargo | Sus archivos |
|---|---|---|
| `pv` | Más opciones en el punto de venta | `pdv.js` |
| `ux` | Montos ocultos, letra y ayuda corta | `nucleo.js` |
| `ay` | Ayuda de cada pantalla y novedades | `ayuda-pantallas.js` |
| `dv` | Caja, Yape, tarjeta y por entregar | `dinero.js`, `ventas.js` |
| `pr` | Precios en lote y movimientos de stock | `productos.js` |
| `tp` | Cupones, packs y certificados de regalo | `tienda.js` |
| `cx` | Compras desde el XML y pedidos de su equipo | `compras.js`, `gestion.js` |
| `cl` | Clientes, pedidos sin atender y vehículos | `clientes.js`, `emitir.js` |
| `se` | Tarjeta de sellos | `fidelidad.js` |
| `yp` | Avisos de pago por Yape y Plin | `automatizar.js` |

**Los parches están todos puestos**: los de `parches-pendientes.md`, que queda
como historia, y los del punto de venta. Lo que el punto de venta dejó por
decidir quedó así:

- «El vendedor cambia el precio» viene en «Sí, queda anotado». Bajar el precio
  cuenta como descuento: si pasa el tope del rol, pide el PIN igual.
- El punto de venta suma lo suyo a la ventana de cobro con un enganche propio,
  `C.alPintarCobro` (`ventas.js`), y ya no depende de los nombres de sus
  campos.
- El cierre de caja dice cuántas ventas a medias se descartaron en el turno y
  de quién eran (`C.ventasDescartadas`).

**Lo que se cambió al integrarlos**, además de los parches de cada encargo:

- Quien no ve costos ni compra, como la vendedora, ya no abre «Compras
  hechas», la ficha de una compra, «Reposición» ni «Pagos a proveedores»,
  porque llevan el costo de cada prenda: pide lo que necesita en «Pedidos de
  su equipo» (`compras.js`, `C.puedePedirMercaderia`). La pestaña Compras del
  celular la lleva ahí.
- Inicio da a quien no ve «Por resolver» los avisos de los módulos que su rol
  abre, lo más grave primero. La cotización por vencer va a quien vende y la
  orden atrasada, a quien compra (`inicio.js`, `gestion.js`). Los pedidos que
  ya salen en rojo no se repiten.
- En la caja, cuando llega el aviso del celular, queda un solo botón ámbar,
  «Cerrar la venta», y se esconde el número de operación. Vuelven si el pago
  no era de ese cliente o si cambia el medio (`pdv.js`).
- El menú dice «Tarjeta de sellos» cuando el negocio premia con sellos, y la
  ficha del cliente muestra su tarjeta o sus puntos.
- La ficha de la venta dice «N puntos, con el vale …» y «Aviso del celular de
  …»; la comisión automática de la tarjeta sale en «Gastos», con su venta.
- El conteo de stock avisa que lo que está por entregar ya está vendido; en
  «Cómo se entrega», «Recoge otro día» pasó a «Envío por agencia».
- El menú de la computadora pasó de 248 a 276 px, para que ninguna fila se
  corte con su candado, y el campo que no se puede cambiar tiene un solo
  diseño (`.control:disabled`).
- Cuando el rol no trae ninguno de los botones del pie de un panel, el pie
  vacío ya no sale (`nucleo.js`): así queda, por ejemplo, el panel de un
  cliente en «Programa de puntos» o en «Tarjeta de sellos» para el contador.
- Deshacer el canje de puntos hecho en la caja vuelve a dibujar «Programa de
  puntos» si está abierta (`fidelidad.js`).

**Después del cierre, el mismo 8-dic: lo que el plan no trae no aparece.** La
fundadora lo pidió al revisar la maqueta: con el plan Básico no deben verse
los módulos ni las opciones que no trae. Antes salían con candado. Ahora:

- El menú, el buscador, «Más» del celular, el menú angosto y «Vea también» de
  «Cómo se usa» solo llevan lo que el plan trae (`C.abre` en `nucleo.js`). Un
  botón que lleva a una pantalla que el plan no trae tampoco sale.
- Las pantallas tampoco lo muestran: las tarjetas de «A su medida» en Ajustes,
  lo de otros planes en «Módulos» y en «Novedades», la pestaña
  «Importaciones», el XML de la compra, cambiar precios en lote, el precio por
  mayor, los cupones, packs y certificados de regalo, y «Crear un rol». En la
  caja, «Separar», «Usar un vale» y, en su menú «…», «Separaciones» y
  «Promociones de hoy»; en una venta, «Emitir guía de remisión» y «Un vale» al
  devolver.
- Lo ya registrado con una función que el plan no trae (una importación, una
  separación, una feria, una guía de remisión en «Comprobantes») sigue en sus
  listas como dato, sin llevar a su pantalla. Con un enlace directo, esa pantalla explica de qué plan viene.
- Los planes se comparan en un solo lugar: Ajustes, «Su plan» y «Cambiar de
  plan».
- Con todos los grupos abiertos, el menú lleva 23 filas con el Básico, 48 con
  el Pro y 59 con el Premium y el Personalizado. Ninguna con candado. (Eran
  22 con el Básico hasta que «Usted debe» pasó a ser su propia fila; vea abajo.)
- La prueba nueva, `sp/escenas.json`, lo revisa con los cuatro planes y con uno
  inventado: recorre las pantallas, las fichas, los menús, el celular y la
  caja. Con un plan que trae la función, además exige que salga.
  El 8-dic, en la corrida completa, sus 20 escenas pasaron sin problemas.

**El mismo 8-dic: un lugar, un camino y un nombre (EX-22).** La fundadora vio
que en Dinero «Cobros y pagos» y «Cajas y su dinero» abrían la misma pantalla,
y que sus pestañas («Le deben», «Usted debe», «Su dinero») repetían el menú.
Pidió la solución y una regla para que no se repita:

- La regla es EX-22, en `arquitectura/bases/04-experiencia.md`. Cada pantalla
  tiene una fila y un nombre. Ninguna pestaña lleva a otra fila, y el «…» no
  repite las filas de su grupo. Dos filas no abren el mismo lugar. Lo que no se abre no se ofrece. El buscador y la ayuda
  usan el nombre del menú.
- Dinero: «Le deben», «Usted debe» y «Cajas y su dinero», cada una con su
  pantalla (`dinero.js`). «Pagos a proveedores» dejó Compras: con el plan Pro
  es la pantalla completa de «Usted debe», en la misma fila (`cede` en
  `nucleo.js`, y `#cobros-debe` la abre).
- Reportes sin pestañas: «Ventas y ganancia», «El día, caja por caja» (o «Su
  turno» para quien no ve los reportes) y «Asientos para su contador».
- Los títulos dicen el nombre de su fila: «Compras hechas», «Catálogo»,
  «Clientes y proveedores», «Mi contrato» para quien solo ve el suyo.
- Compras hechas ya no lleva «…»: ofrecía «Confección en talleres» y
  «Consignaciones», que ya son filas de Compras, y «Registrar importación»,
  que es el botón ámbar de la pestaña Importaciones. Sin él, el título ya no
  se parte en dos renglones con la letra «Más grande» (escena
  `l-titulos-barrido-mg` de `ux`).
- El menú y el buscador no ofrecen lo que el rol no abre: el contador ya no
  ve «Punto de venta», y la vendedora no ve «Le deben», «Usted debe» ni
  «Ventas y ganancia».
- La prueba nueva, `cm/escenas.json` (`cm/caminos.js`, `python3
  cm/generar.py`), recorre el menú, el «…» de cada pantalla, el buscador y la
  ayuda con cuatro planes y cuatro personas. `final2.sh` la corre con las demás.
  El 8-dic, en la corrida completa, sus 22 escenas pasaron sin problemas.

**El mismo 8-dic: «Su caja» en el punto de venta (propuesta) y EX-23.** La
fundadora preguntó dónde ve la vendedora la apertura y el cierre de su caja,
y cómo anota el dinero que entra o sale. Después, al verla como Lucía,
preguntó si ahí se veían las ventas, porque no salía el medio de pago.

- «Su caja» (`pdv.js`): al tocar el nombre de la caja, arriba, o «Su caja» en
  «…». Muestra solo esa caja, «Entrada de dinero», «Salida de dinero» (desde
  S/ 100 pide el PIN de otra persona) y «Cerrar la caja», que es de quien la
  abrió o de quien tiene el permiso nuevo «Ver y cerrar todas las cajas»
  (`cajas-todas`).
- «Ventas del turno», por medio de pago, con cuántas ventas y cuánto, lo que
  quedó por cobrar, lo devuelto y el total. Quien cuenta a ciegas ve «Sus
  ventas del turno», solo las suyas, como en «Su turno». Lo de abajo se llama
  «Entradas y salidas de dinero», aparte de las ventas.
- La regla es EX-23, «El dinero dice cómo entró», en
  `arquitectura/bases/04-experiencia.md`. «El día, caja por caja» ya la
  cumplía.
- Quien lleva una caja sin «Ver y cerrar todas las cajas» ya no ve «Cuánto
  tiene» en Inicio ni el total de «Cajas y su dinero»: suman cajas que no ve.
- La prueba nueva, `sc/escenas.json` (`sc/su-caja.js`, `python3
  sc/generar.py`), revisa el panel como Rosa y como Lucía contra las ventas
  guardadas: cada medio, el total, una venta con dos medios, un cobro
  corregido, una anulada, una devolución y los montos ocultos. Siete
  controles hechos a propósito para fallar fallaron.
- Las dos escenas `b1-07` de `s-b1.json` ahora ponen la caja de Gamarra a
  nombre de Lucía: cierra a ciegas la caja que abrió ella, con una venta de
  piso pendiente.
- **EX-24, «Lo que le toca a otra persona se pide ahí mismo».** Como Lucía, la
  fundadora preguntó cuál era la opción para cerrar la caja: en el «…» no
  estaba, porque la de Gamarra la abrió Diego. Ahora «Cerrar la caja» sale a
  quien lleva caja, en «…» y al pie de «Su caja». Si la caja es de otra
  persona, se abre «Cerrar la caja de Gamarra» con quienes la pueden cerrar:
  quien la abrió primero, y quienes pueden cerrar todas. Esa persona pone su
  PIN ahí y el cierre queda a su nombre, a ciegas o no según quién es. La
  lógica vive en `C.cerrarCaja` (`dinero.js`), así que vale también desde el
  buscador. `C.autorizar` (`pdv.js`) acepta ahora la lista de quiénes pueden.
  La prueba `sc` suma cuatro escenas: el cierre con el PIN de Diego, un PIN
  equivocado, que no salga quien no puede y que Rosa cierre sin pedir otro
  PIN. Tres escenas que decían que Lucía no ve «Cerrar la caja» ahora dicen
  lo contrario, porque eso cambió a propósito. Dos controles hechos para
  fallar fallaron.
  El 8-dic, en la corrida completa, sus 45 escenas pasaron sin problemas.

**El mismo 8-dic: las aprobaciones a distancia, sin el mostrador.** La
fundadora preguntó cómo se generan las solicitudes de Aprobaciones y dudó de
que hagan falta para un cambio de prenda o un descuento. Lo decidió así:

- En el mostrador mandan el tope de cada vendedor y, sobre el tope, el PIN en
  persona, como dice «Reglas de su tienda». Un descuento, una anulación o una
  devolución tienen a un cliente esperando, y el cliente no espera a quien no
  está. Un cambio de prenda no pide permiso.
- A distancia se pide solo una compra, un gasto o un ajuste de stock grandes,
  que no tienen a nadie esperando (`control.js`). Salieron las solicitudes de
  ejemplo del mostrador y las anulaciones que el módulo armaba desde las
  ventas; entraron dos gastos resueltos. El módulo pasó a su versión 2: quien
  ya abrió la maqueta vuelve a sus datos de ejemplo.
- La ayuda, la función del plan, los textos de la pantalla vacía y el LEEME
  dicen lo mismo. El comentario que decía que la caja pedía el visto bueno
  sola ya no está: ninguna pantalla lo pide sola.
- La prueba `co` suma `apr-sin-mostrador`, y `apr-regla-apagar`, `apr-api` y
  `apr-plan-y-modulo` cambiaron para los tipos que quedan. Con el código
  anterior, `apr-regla-apagar`, `apr-api` y `apr-sin-mostrador` fallaron, como
  debían.
- La primera corrida encontró que, con menos ejemplos, «Resueltas» ya no
  llegaba a «Ver más» (`apr-resueltas-filtro`). Entraron cinco resueltas más,
  de compras, gastos y ajustes: diez en total. La ayuda de la pantalla dice
  «solicitud», como la pantalla, y ya no «pedido», que en la maqueta es otra
  cosa.

**La corrida completa con las aprobaciones nuevas** (8-dic), 12 tandas a la
vez: las de `final.sh` y `final2.sh` y tres barridos de `gen-nuevo.py`
(`nv-rq`, `nv-lc` y `nv-osc`), 82 tandas y 3,965 escenas. Solo falló
`apr-resueltas-filtro`, y se arregló como dice arriba; después `co` (65
escenas) y `ay` (40) se repitieron sin problemas. `npm run verificar`: las
2,628 pruebas, sin ninguna que falle.

**El 9-dic: Inventario, aparte de Productos.** La fundadora preguntó si los
conteos, los ajustes y los movimientos de stock, los traslados, las guías de
remisión y los vehículos debían estar en Productos. Decidió separarlos:

- Productos quedó con lo que se vende: Catálogo, Atributos, Promociones y
  Etiquetas. El grupo nuevo, Inventario, trae Conteos, Ajustes de stock,
  Movimientos de stock, Traslados, Guías de remisión y Vehículos y
  conductores. Su ícono es un almacén (`warehouse`, de Lucide, en
  `iconos.js`). El menú pasó de nueve a diez grupos.
- Traslados, Guías de remisión y Ajustes de stock dicen ahora su propia fila
  en `activo`, que antes decía `productos`. No cambia lo que se marca: la
  ruta ya mandaba.
- La regla nueva es EX-25, «Cada grupo del menú es un solo trabajo, y su
  nombre lo dice», en `arquitectura/bases/04-experiencia.md`. La prueba `cm`
  suma `grupos`: ningún grupo pasa de nueve filas, con los cuatro planes y
  cuatro personas. Un control junta otra vez los dos grupos, y la revisión
  avisa que Productos tiene diez filas, como debe. Suma también Traslados en
  la computadora, el celular y oscuro, con su fila y su grupo marcados.
- El LEEME dice dónde está cada pantalla. De paso se corrigieron dos líneas
  viejas: Ajustes de stock sí tiene fila en el menú, y Traslados viene con el
  plan Pro, no con cualquiera.
- La novedad «Un menú más ordenado» nombra ahora a Inventario.
- La corrida completa, en la mañana: 82 tandas y 3,977 escenas. Solo falló
  `sc-ventas-vacio`, por la hora y no por el cambio. La maqueta vive el
  4-dic con la hora de la computadora, y las ventas de ejemplo de ese día en
  Gamarra van de 09:44 a 15:47. La escena cerraba la caja «ahora», y en la
  mañana las ventas de la tarde caían en el turno nuevo; pasaba solo después
  de las 15:47. Ahora Diego cierra a las 20:00, después de la última venta.
  Un control que hace empezar el turno al comenzar el día hace fallar la
  escena, como debe. Después, `sc` (45 escenas) y `ay` (40) se repitieron
  sin problemas, también en la mañana. `npm run verificar`: las 2,628
  pruebas, sin ninguna que falle.

**El 9-dic: la barra del celular marca dónde está usted.** En Dinero,
Reportes, Personal, Control, Canales, Clientes e Inventario, la barra de abajo
no marcaba nada. Ahora marca «Más» cuando la pantalla es de un grupo que está
dentro de «Más», o de Ajustes o Ayuda:

- La regla nueva es EX-26, «El menú siempre marca dónde está usted, también
  en el celular». La prueba `cm` abre cada pantalla del menú con cuatro planes
  y cuatro personas, y revisa que se marque una sola pestaña. Un control quita
  la marca de «Más» en Traslados, y la revisión avisa, como debe.

**El 9-dic: el PIN se puede apagar.** La fundadora pidió que los PIN que pide
la maqueta se pudieran desactivar en la configuración:

- En «Reglas de su tienda», el grupo «El PIN», después de «La caja», trae
  tres reglas de sí o no: `pin-vende`, `pin-autoriza` y `pin-asistencia`. Las
  tres vinieron en «Sí» hasta el cambio que sigue, y llevaron la marca
  «Propuesta»; desde el cambio del final del día, solo la de la asistencia la
  lleva. La de la asistencia sale solo si el plan la trae.
- Sin PIN, se toca el nombre y basta: para cambiar quién vende, para autorizar
  lo que pide una regla (un descuento, una salida de dinero, un saldo), para
  cerrar la caja de otra persona (EX-24) y para marcar asistencia. Lo hecho
  queda a nombre de quien se tocó. La marca de asistencia guarda
  `como: 'nombre'` en vez de `'pin'`.
- Los textos siguen la regla: con el PIN apagado dicen «visto bueno» o
  «tocando su nombre». Cada opción de regla que dice «Con el PIN del
  encargado» trae su versión sin PIN, y `C.textoOpcion` (`nucleo.js`) elige.
  Algunos textos cambiaron para siempre, porque valen con PIN o sin él: el
  nombre de la regla del monto de una salida de dinero (que después pasó a
  «Desde cuánto una salida de dinero es grande»), las descripciones de «El vendedor cambia el precio» y «Precio mínimo por
  producto», lo que hace cada rol en «Roles y permisos» y dos líneas de la
  ayuda de Asistencia. En el detalle de un gasto, «Lo autorizó» ya no dice
  «con su PIN».
- La regla nueva es EX-27, «El PIN lo pide la tienda que lo quiere». La
  prueba nueva es `pn`.

**El 9-dic: las trabas vienen apagadas.** Después, la fundadora pidió que todo
lo que pide confirmación viniera desactivado de fábrica y se pudiera activar en
la configuración, y eligió apagarlo todo, también fuera de la caja:

- Cada traba es una regla de «Reglas de su tienda» y viene apagada: lo que
  haría falta autorizar se hace y queda anotado. Todas llevaban la marca
  «Propuesta»; desde el cambio del final del día, seis ya no la llevan. En la
  caja: `pasar-tope`, `anular`, `regalo`, `devolver-dinero`,
  `cambio-fuera-plazo` (nueva) y `salida-autoriza`. En la tienda:
  `separar-decide`, `vale-a-mano` y `conteo-aprueba`, que suman la opción
  «No se pide, queda anotado». `ajuste-directo` pasa a «Todo el que puede
  ajustar stock». Fuera de la caja, reglas nuevas en lugar de datos o código
  fijos: `gasto-autoriza`, `puntos-a-mano`, `cancelar-pagado`,
  `traslado-perdida`, `dar-por-perdido` y `nota-a-mano`. Las tres del PIN
  vienen en «No».
- Las aprobaciones a distancia vienen apagadas (`control.js`, versión 3). La
  tienda de ejemplo prendió las tres hace dos semanas, y por eso trae
  solicitudes y en su historial dice «Prendió la regla de aprobación». Un
  gasto que en persona no pide nada se prende en Aprobaciones, como una regla
  nueva.
- Los datos guardados antes se ponen al día solos al arrancar
  (`C.arrancar`, `nucleo.js`): la regla que nadie cambió toma su valor de
  fábrica de hoy, y la que el dueño eligió se respeta.
- No son trabas, y no se apagan: el código del correo, el aparato marcado
  como perdido, la confirmación antes de enviar, mover dinero o emitir
  (EX-11) y el cierre de una caja a nombre de otra persona (EX-24).
- EX-27 pasa a ser «Las trabas las prende la tienda que las quiere». La
  prueba nueva es `tr`: cada traba apagada, prendida y con PIN, los datos de
  antes, las aprobaciones y un recorrido de cada pantalla con tres personas
  donde ningún texto promete una traba apagada.
- Las pruebas de antes se corrieron enteras con las trabas apagadas: las 82
  tandas de antes del 9-dic y `pn`. Las escenas que prueban una traba la
  prenden primero, como lo haría el dueño: son 51, en 15 archivos, y cada
  una empieza su «antes» con un paso marcado «EX-27: traba prendida» que
  nombra solo sus trabas. Con ese paso devuelven lo mismo que antes del
  cambio; sin él, fallan. Ninguna revisión se cambió ni se quitó.
- Lo que esas pruebas muestran distinto, a propósito, sin el paso: en
  «Reglas de su tienda» y en Roles salen los valores nuevos de fábrica; el
  encargado ve «Ajustar stock» en vez de «Proponer un ajuste» y, en su
  Inicio, «Apruebe su conteo de Gamarra»; Conteos ya no dice «Quien cuenta
  no aprueba su propio conteo»; y los diálogos dicen «toca su nombre» en
  vez de «pone su PIN».
- Tres pruebas de antes quedaron más firmes. `ay-frases` ahora falla si una
  frase de la ayuda rompe su formato; antes solo lo anotaba, y así se coló
  una primera frase con dos oraciones en la ayuda de «Reglas de su tienda».
  `pv-precio-migra-fabrica` y `pv-precio-migra-cambiada` recargan la
  página, porque la puesta al día de los datos guardados ahora corre al
  arrancar, y devuelven su veredicto. Y `sp/escenas.json` se volvió a
  generar: su generador ya daba un comentario distinto.
- Tres textos y un permiso fijo que unían dos zonas. En «Su caja», una salida
  que es un gasto grande lee la regla de Gastos (`gasto-autoriza`) y ya no
  un permiso escrito a mano. En Roles, lo que el encargado puede con el
  stock y con un conteo dice «Según la regla», y su explicación lee
  `ajuste-directo` y `conteo-aprueba`; la del descuento dice «Si da más»
  y lee `pasar-tope`. Y «El vendedor cambia el precio en el punto de
  venta» remite a «Pasar el tope de descuento» en vez de prometer una
  autorización.

- Una revisión independiente leyó el cambio de las trabas el mismo día. Dejó
  nueve hallazgos, con trece puntos. Ocho se arreglaron, cada uno con su
  escena en `tr`, que falló antes del arreglo:
  - Pasar el tope de descuento con la traba apagada deja su línea en el
    historial de la venta, a nombre de quien vende: «Pasó su tope de 10%:
    descuento de 50% en Polo básico de algodón». Se mide al cobrar, contra
    el precio de lista; no cuentan las promociones, el precio por mayor, los
    regalos ni lo que alguien autorizó. La cotización anota lo mismo, y la
    venta que nace de ella nombra a quien pasó su tope al cotizar, la venda
    quien la venda (`pdv.js`, `gestion.js`). De paso, esa venta ya no anota
    un «Cambió el precio» que no ocurrió.
  - Dos autorizaciones seguidas guardan a cada persona: quien aceptó el
    cambio fuera de plazo y quien autorizó devolver el dinero. Antes quedaba
    solo la última (`ventas.js`, `emitir.js`). El vale y la nota de crédito
    siguen mostrando un solo nombre; el detalle completo queda en el
    historial de la venta.
  - «Desde cuánto una salida de dinero es grande» ya no promete una
    autorización en su nombre: qué pasa con una salida grande lo dice la
    regla «Sacar dinero de la caja» (`pdv.js`). La escena de antes
    `sc-ajustes` busca ahora el nombre nuevo y pide que el viejo ya no
    esté.
  - El aparato desconectado ya no se decide tocando el nombre de la dueña en
    la pantalla del encargado. Es una protección del aparato, no una traba:
    con el PIN apagado, quien no puede decidirlo ve el caso con «Ver» y un
    panel que dice quién lo decide, y el dueño lo resuelve desde su cuenta.
    Con el PIN prendido sigue como antes (`inicio.js`).
  - «Dar por perdido un cobro o un saldo» ya no ofrece la opción del
    encargado: «Por resolver» solo lo ve quien puede autorizar, y esa opción
    no le pedía nada a nadie. `traslado-perdida` conserva la suya: con los
    roles de fábrica tampoco pide, pero sí con un rol a medida que traslade y
    no autorice.
  - «Volver al de fábrica» deja la regla siguiendo a la fábrica
    (`sigueFabrica`, `ajustes.js` y `nucleo.js`): si el valor de fábrica
    cambia, esa regla cambia con él. Su fila dice «Como viene de fábrica
    desde el…» y quién la devolvió, y la tarjeta de Ajustes no la cuenta como
    cambiada. Elegir a mano el valor de fábrica sigue siendo una elección.
  - Quien ajusta stock sin esperar a otro también aprueba lo que él mismo
    había propuesto (`productos.js`): «nadie aprueba lo suyo» es una traba y
    vale solo para quien la regla hace esperar. Su fila dice «Usted ajusta
    stock sin esperar a otra persona: puede aprobarlo», con «Retirar» y
    «Aprobar». La ayuda de «Ajustes de stock» y el aviso de Inicio dicen lo
    mismo que la pantalla: «Apruebe o retire su ajuste de stock».
  - En Roles, «Aprobar las diferencias de un conteo» dice «Según la regla»
    también para quien vende: con la regla apagada, quien cuenta cierra su
    conteo, y la casilla decía que no podía.
- Cinco puntos de esa revisión quedan como están, con su motivo:
  - Las aprobaciones a distancia de la tienda de ejemplo siguen prendidas.
    De fábrica vienen apagadas (`tr-aprobaciones-de-fabrica`); el ejemplo
    cuenta una tienda que las prendió hace dos semanas, para que la pantalla
    tenga solicitudes e historial. Ninguna pantalla pide una aprobación por
    su cuenta: se piden desde Aprobaciones. Apagarlas también en el ejemplo
    es cambiar `reglasEjemplo` (`control.js`).
  - El cambio de versión de `control.js` vuelve a sembrar las aprobaciones
    de quien tenía datos guardados, como ya pasó de la versión 1 a la 2: se
    pierde lo que se probó en esa pantalla. Es el estado de demostración. En
    el sistema, una migración conserva lo que el dueño eligió.
  - En Personal, nadie corrige sus propias marcas ni aprueba su propio
    pedido de días (`asistencia.js`). No es una traba que pide confirmación:
    es quién responde un pedido. Queda fijo, y anotado abajo para decidir.
  - Dos autorizaciones nombran el permiso a mano (`'autorizar'`, al vender
    sin stock y al pasar el límite de saldo, en `pdv.js`). Ya estaban así, y
    de fábrica ninguna se pide.
  - El historial de cambios de ejemplo conserva «Su PIN quedó en pausa en la
    Caja de Los Olivos», y la ficha de Lucía guarda ese PIN en pausa. Con el
    PIN apagado ese hecho no pasaría. Se deja porque es el ejemplo de un
    cambio delicado, y porque al prender el PIN la ficha y el historial
    cuentan lo mismo.

**El 9-dic: la tienda arma sus etiquetas.** Por último, la fundadora pidió
que las etiquetas de las prendas fueran configurables: cómo se ven, qué se
quita o se agrega y el tamaño:

- En «Etiquetas», «Con qué etiqueta» lista los diseños de la tienda y la
  vista a escala del elegido. Nace con tres de fábrica, uno por cada tamaño
  de antes, con lo que la etiqueta llevaba hasta hoy. Lo guardado antes (el
  tamaño y las tres casillas) pasa solo al diseño de ese tamaño, que queda
  en uso.
- El diseño es una pantalla hija de «Etiquetas» (`#etiqueta-<id>`, EX-22):
  su nombre, su tamaño (los tres de la lista u «Otro tamaño» en milímetros),
  qué lleva y en qué orden, la letra y la negrita de cada cosa, la
  alineación y un texto propio. Cada cambio se guarda al momento y se
  deshace desde el aviso. La vista previa avisa si no entra todo o si quitó
  el código de barras, y no bloquea.
- Elegir con cuál se imprime es de quien entra a «Etiquetas». Cambiar, crear
  o eliminar un diseño pide el permiso de crear modelos y precios
  (`productos`). Un diseño eliminado queda guardado con su estado, y el
  último no se elimina.
- Lo que cambia con cada prenda va en un renglón y se corta con puntos
  suspensivos. Con el nombre en dos renglones, el código de barras se salía
  de la etiqueta de 30 por 20 milímetros.
- Todo es dato en `etiquetas.js`: lo que una etiqueta puede llevar, las
  letras, las alineaciones, los diseños de fábrica, los topes y el tamaño
  mínimo del código de barras.
- La regla nueva es EX-28, «La etiqueta la arma la tienda». La prueba nueva
  es `et` (`et/escenas.json`, `et/etiquetas.js`, `python3 et/generar.py`),
  con 60 escenas: los diseños de fábrica y que entren en su tamaño, lo
  guardado de antes, elegir, crear, cambiar (qué lleva, orden, letra, texto,
  alineación, tamaño propio y sus topes), usar, eliminar y deshacer, los
  avisos, el permiso, el camino de EX-22 y el buscador. Antes del código
  fallaron las 55 que había; la número 56 es la del nombre largo, y las
  cuatro últimas, las de la revisión independiente.
- Una revisión independiente intentó romper las etiquetas el mismo día. No
  logró saltarse el permiso ni romperlas con entradas malas o con datos de
  antes. Reprodujo cinco fallas menores. Cuatro se arreglaron, cada una con
  su escena, que falló antes del arreglo:
  - «Deshacer» devuelve solo lo que hizo su cambio. Antes, deshacer un
    cambio viejo devolvía también con qué diseño se imprimía, aunque la
    persona hubiera elegido otro después (`et-deshacer-solo-lo-suyo`).
  - El texto propio a medio escribir se guarda al salir de la pantalla, con
    su aviso y su «Deshacer». Antes quedaba en memoria sin guardarse: en el
    celular nadie confirma un campo antes de tocar atrás
    (`et-texto-al-salir`).
  - «Volver a como viene de fábrica» queda apagado cuando ya no hay nada por
    volver, también si otro diseño tomó su nombre de fábrica
    (`et-fabrica-nombre-tomado`).
  - Un nombre que solo se distingue de otro por caracteres que no se ven se
    rechaza como repetido, y esos caracteres no se guardan
    (`et-nombre-invisible`).
- La quinta falla es una decisión, y está abajo: «Avisar también donde se
  imprime».
- Lo que falta decidir está en el LEEME, «Etiquetas a su medida
  (propuesta)»: si una sede tiene sus propios diseños, si se avisa por
  prenda cuando un nombre no entra, y las medidas de verdad, que confirma
  una impresora.

**La corrida completa del 9-dic**, con todo lo de ese día terminado y 12
tandas a la vez: 85 tandas y 4,193 escenas, ninguna con problemas y ninguna
revisión que devuelva `ok: false`. Son las 82 tandas de antes (3,988
escenas) y las tres de ese día: `tr` (113 escenas), `et` (60) y `pn` (32).
No quedó ningún perfil de Chrome. `node --check` y `lint.py` quedan en cero.
`npm run verificar`: las 6 revisiones en orden y las 2,628 pruebas, sin
ninguna que falle. Una primera corrida de la tarde se cortó a medio camino,
porque los últimos arreglos llegaron con ella en marcha; la que cuenta es
esta, sobre el código terminado.

**El 9-dic, al final: los requerimientos y el set dicen lo mismo que la
maqueta.** La fundadora pidió que lo subido quedara de acuerdo con la maqueta,
para que quien construya una función con las siete fases construya lo que ella
muestra. Decidió que las trabas vienen apagadas de fábrica, como están aquí:

- Cambiaron cuatro requerimientos, cada uno con su nota. RF-NEG-07: quien
  vende toca su nombre, y el PIN se pide si el dueño lo prende. RF-VEN-04:
  ninguna de sus cuatro acciones pide autorización hasta que el dueño la
  prende, y quien autoriza toca su nombre o pone su PIN. RF-REV-04: devolver
  dinero y aceptar un cambio fuera de plazo se hacen y quedan anotados. Y la
  tabla de RF-REG-01: esas filas dicen «No se pide, queda anotado», y suma
  aceptar un cambio fuera de plazo y los dos PIN de la caja. Y una frase de
  RF-VEN-03, que decía que pasar el tope pide autorización, ahora sigue a
  RF-VEN-04.
- Una revisión independiente leyó el cambio y encontró siete puntos, todos de
  texto: una frase de RF-VEN-03, un caso que faltaba en RF-REV-04, dos casos
  ambiguos, tres textos de `.claude/` y una nota vieja de este archivo. Se
  arreglaron. Lo que ya estaba antes del cambio quedó en «Lo que hay que
  decidir con la fundadora».
- Las seis reglas que esos requerimientos confirman ya no llevan la marca
  «Propuesta» (`CONFIRMADAS`, en `tr/trabas.js`). `tr-reglas`,
  `tr-caja-reglas` y `pn-reglas` piden ahora las dos cosas: sin marca las
  confirmadas y con marca las demás. Las tres fallaron antes del cambio y
  pasan después.
- El set de `.claude/` conoce EX-22 a EX-28: el revisor de pantallas y las
  skills `pantalla`, `textos`, `personalizacion` y `design-taste-frontend`.
- Se corrieron las 62 tandas que tocan el cambio, 10 a la vez: 1,361 escenas
  de `tr`, `pn`, `sc`, `et`, `cl`, `dv`, `pv`, `sp`, `ux`, `yp`, `todo`,
  `s-c1` y las seis de roles. Ninguna con problemas, ninguna revisión que
  devuelva `ok: false` y ningún perfil de Chrome sin borrar. La corrida
  completa no se repitió: las demás pruebas no leen la marca ni abren
  «Reglas de su tienda».

**Las pruebas del cierre** (8-dic), antes de las aprobaciones nuevas:

- La corrida completa: `final.sh`, las 54 tandas de siempre, 1,677 escenas,
  y `final2.sh`, la tanda de cada uno de los 22 módulos, 1,989 escenas.
  Ninguna con problemas y ninguna revisión que devuelva `ok: false`.
- Los barridos de `gen-nuevo.py`: las 69 pantallas nuevas con Rosa, Diego,
  Lucía y el contador, en computadora y en celular (552 escenas), en oscuro
  (69) y con los cuatro planes (276). Ninguna con problemas. Con el Básico,
  58 de esas pantallas salen con candado; con el Pro, 24; con el Premium y el
  Personalizado, ninguna. Con lo que mostraron se completó «Lo que ve cada
  rol» en el LEEME.
- El menú tiene 59 filas: con el Básico, 37 llevan candado; con el Pro, 11;
  con el Premium y el Personalizado, ninguna.
- Los dos últimos arreglos (el pie vacío y el Deshacer del canje) llegaron
  después de la corrida completa. Cuatro escenas nuevas de
  `se/escenas.json` (de `se95` a `se98`) fallaban antes del arreglo y pasan
  después, y se repitieron las tandas que tocan: sellos (85 escenas, con las
  nuevas), puntos, el punto de venta y las de cada rol. Ninguna con
  problemas.
- `node --check` y `lint.py` quedan en cero, y no hay «·», rutas de una
  computadora, nombres de otras empresas ni correos que parezcan reales.
- `npm run verificar`, dentro de `sistema/`: las 6 revisiones en orden y las
  2,628 pruebas, sin ninguna que falle. Avisa que este equipo corre Node 26 y
  la revisión de GitHub corre con Node 24.

## Lo que quedó sin hacer

- `cl`: los campos a su medida marcados «En la lista» no salen en las listas
  de clientes y proveedores, y «Nuevo cliente» no los pide.
- `se`: elegir sellos antes de prender el programa; un aviso en Inicio por los
  regalos que esperan; en la caja, que el comprobante diga cuántos sellos
  lleva y entregar el regalo desde ahí (`C.sellosDe` ya está). En el ejemplo,
  la única cliente con un regalo por recoger no aceptó mensajes, así que la
  campaña «Ganaron su regalo y no lo recogen» no le llega a nadie.
- `yp`: un enlace a «Avisos de pago en su celular» desde Dinero, en Yape y
  Plin, para el encargado, que no abre Integraciones. Lo que «No es una
  venta» todavía no entra a Dinero ni a la conciliación.
- `pv`: con dos medios de pago la caja no espera el aviso del celular.
- `dv`: «Devolver el recargo», para cuando un cobro con recargo se corrige a
  efectivo.
- `tp`: la caja lleva un solo vale por venta: un vale y un certificado no se
  usan juntos.
- `ux`: en el celular, en «Sedes y cajas», «Editar» queda bajo el ícono; con
  «La más grande», la caja corta su cabecera en el celular y queda apretada
  en 1024; el nombre de un pack («3 polos por S/ 50») se tapa al ocultar los
  montos.
- `ay`: 12 frases de ayuda pasan de 100 letras y ocupan tres renglones en el
  celular.
- `cx`: «Crear producto» propone el nombre como lo escribe el proveedor, sin
  tildes.
- Los datos de ejemplo traen ventas de hoy con una hora posterior a la del
  reloj: según la hora a la que se abra la maqueta, algunas cifras de «hoy»
  cambian.
- «Roles y permisos» todavía lista permisos de funciones que el plan no trae
  (por ejemplo, las comisiones con el Básico). Falta darle a cada permiso de
  `D.permisos` la función del plan que gobierna y no mostrarlo sin ella, como
  ya hacen las reglas de la tienda.
- El documento «Requerimientos de Coddvisor», que es privado, todavía dice
  lo de antes en RF-NEG-07, RF-VEN-04, RF-REV-04 y RF-REG-01. Después de
  unir, lo corrige quien hizo el cambio
  (`arquitectura/requerimientos/LEEME.md`, «Cómo se cambia un requerimiento»).
- Las skills de las fases (`especificar`, `planear` y las demás) todavía no
  mandan a mirar la maqueta antes de escribir una función que ella ya
  muestra. Tocar `.claude/` pide permiso antes, y ese permiso no se pidió.
- `C.movimientosDinero` (`nucleo.js`) cuenta los cobros de una venta anulada:
  anular no anota la devolución del dinero. Después de anular, «Debería haber»
  y el cierre no calzan con «Ventas del turno», que deja fuera la venta.
- «Ver la maqueta como» no cambia quién vende en el punto de venta: en los
  datos de ejemplo vende Lucía. Para ver «Su caja» como otra persona se toca
  «Vende Lucía» y se toca su nombre. Si la tienda prendió el PIN, se elige con
  su PIN (seis números cualesquiera).
- Ninguna pantalla pide el visto bueno a distancia sola. `C.pedirAprobacion`
  (`control.js`) está lista, pero nadie la llama: hoy se pide con «Pedir un
  visto bueno». Gastos, sobre su tope, pide en persona lo que diga su regla
  (de fábrica, nada), y Compras no revisa ningún tope.
- Los arreglos de la caja del 9-dic encontraron cinco cosas que ya estaban y
  no se tocaron:
  - En la cotización, bajar el precio a mano no se mide contra el tope del
    vendedor, con la traba prendida o apagada: solo cuenta el descuento
    general.
  - En una venta que nace de una cotización, «Cambió el precio» sale a nombre
    de quien vende, aunque lo haya cambiado otra persona al cotizar.
  - Con la traba prendida, bajar la cantidad después de un descuento que
    estaba dentro del tope esquiva la autorización. Ahora al menos queda
    «Pasó su tope» en el historial.
  - En la cotización, la línea «autorizado por…» se repite en cada guardado.
  - Con el precio mínimo prendido, el panel dice «No baja de…» también a
    quien sí puede bajarlo.
- La revisión de capturas de Aprobaciones del 8-dic dejó cinco detalles que ya
  estaban antes del cambio:
  - En el Inicio de la dueña, los avisos de aprobación quedan después de los
    ocho primeros («Hay 17 avisos más»), y cada módulo muestra dos como
    máximo: la compra de Diego no tiene renglón propio.
  - En «Reglas», en la fila de la compra, el título queda más abajo que su
    tope, porque a la derecha van tres renglones.
  - Los interruptores de «Reglas nuevas» no tienen rótulo; en el celular
    quedan solos.
  - Al pedir con un monto bajo el tope, la nota y el error dicen casi lo mismo,
    uno debajo del otro.
  - En «Ya le respondieron», quien pide ve también lo que retiró, aunque nadie
    le respondió.
- La ayuda dice que anular una venta «solo lo hace quien tiene permiso para
  anular», pero ese permiso no existe: la ficha de la venta ofrece «Anular la
  venta» a todos. Lo encontró la revisión independiente del 9-dic.

## Lo que hay que decidir con la fundadora

Cada sección «(propuesta)» del LEEME dice lo suyo. Las que más pesan:

- **Deshacer.** En la maqueta quita la fila recién creada (un canje de puntos,
  un sello, un cupón, un certificado vendido). En el sistema real nada se
  borra: Deshacer debe anexar el movimiento contrario, en todo a la vez.
- **Unir productos repetidos** reescribe las ventas y compras pasadas. En el
  sistema real la venta guarda el producto de entonces.
- **Los puntos.** Anular una venta pagada con puntos devuelve el saldo al
  vale, no los puntos, y los puntos se ganan también sobre lo pagado con
  puntos. La venta entera, con el canje y el número de comprobante, debe ir
  en una sola operación.
- **El recargo por tarjeta.** La ganancia de la venta suma el recargo y la
  comisión va aparte, en gastos: la venta se ve más rentable.
- **Los asientos de la merma** usan el costo promedio de hoy: si el costo
  cambia, cambia un asiento viejo.
- **Un solo celular** para los avisos de pago de todo el negocio, o uno por
  sede.
- **Los puntos viejos** siguen a la vista cuando el negocio pasa a sellos,
  hasta que se canjean o vencen.
- **El contador descarga** los reportes, pero no el historial de cambios ni
  «Quién vio qué»: falta decidir si descarga todo.
- **Sugerir el plan de arriba.** Como lo que el plan no trae ya no aparece, el
  dueño no ve en el día a día lo que suma el plan siguiente. Falta decidir si
  el sistema lo sugiere en un momento justo, como al llegar al tope de cajas,
  sedes o comprobantes, y dónde.
- **El cierre a ciegas.** Quien cuenta a ciegas ve lo que vendió en su
  turno, también en efectivo: en Inicio, en «Su turno» y en «Su caja». Solo
  no ve lo que debería haber en la caja entera. Si vende sola, con el fondo y
  sus ventas puede sacar la cuenta. Falta decidir si basta o si esas tres
  pantallas le esconden el efectivo.
- **Cupones sin vales.** En la caja, los cupones se ponen en «Usar un vale»,
  que sale solo si el plan trae los vales. Ningún plan de hoy trae cupones sin
  vales; si uno a la medida los trajera, la caja necesitaría su propio «Usar un
  cupón».
- **Ver los descuentos después.** Sin aprobaciones en el mostrador, lo que
  controla los descuentos es el tope de cada vendedor. Hoy no hay un informe
  de cuánto descontó cada vendedor y a quién: falta decidir si se suma y
  dónde, por ejemplo en «Ventas y ganancia».
- **El tope de nueve filas por grupo** (EX-25) es una propuesta. Personal
  está justo en nueve con el Premium: una pantalla más ahí obliga a partirlo.
- **Las trabas que siguen siendo propuesta.** El 9-dic la fundadora decidió
  que las trabas vienen apagadas, como en la maqueta: ninguna viene prendida,
  tampoco devolver dinero, y cada PIN se prende por su lado. Con eso
  cambiaron RF-NEG-07, RF-VEN-04, RF-REV-04 y la tabla de RF-REG-01. Las
  otras trece siguen siendo propuesta de la maqueta, porque ningún
  requerimiento las confirma: dar una prenda de regalo, sacar dinero de la
  caja, un gasto grande, dar más días a una separación, el vale a mano,
  aprobar un conteo, ajustar el stock sin esperar a otro, los puntos a mano,
  cancelar un pedido pagado, las prendas perdidas de un traslado, dar por
  perdido un cobro, la nota de crédito a mano y el PIN para marcar
  asistencia. Falta decidir cuáles entran a una ola, cada una con su
  requerimiento.
- **Dos requerimientos que todavía dicen lo contrario de la maqueta en una
  traba.** RF-NEG-05 dice que el encargado no aprueba el ajuste de stock que
  él mismo propuso; en la maqueta, con la regla de fábrica, lo ajusta sin
  esperar a nadie. Un caso de RF-VEN-11 pide que dar por perdido un cobro
  quede «con autor, motivo y autorización»; en la maqueta, de fábrica, queda
  con autor y motivo, y la autorización se pide si el dueño la prende. Falta
  decidir si esos dos cambian como los otros cuatro. La tabla de RF-NEG-05
  dice además «Dar descuento: hasta su tope», que se lee como un límite,
  cuando de fábrica pasarlo se hace y queda anotado.
- **Quien ya puede autorizar, ¿necesita a otra persona?** RF-VEN-04 dice que
  nadie autoriza su propia acción. En la maqueta, con la regla prendida,
  quien ya tiene el permiso anula, devuelve dinero o acepta un cambio fuera
  de plazo sin pedir nada a nadie, y queda solo a su nombre. Para dejar un
  saldo por cobrar, en cambio, la caja siempre busca a otra persona, también
  si quien vende es el dueño. Son dos formas en la misma maqueta: falta
  decidir cuál vale y dejar las cuatro acciones iguales. Con RF-VEN-04 tal
  como está, un dueño que trabaja solo y exige su propia autorización para
  devolver dinero no podría devolverlo.
- **El PIN apagado y el diseño de identidad.** La propuesta
  `arquitectura/propuestas/identidad-y-membresia.md`, todavía «propuesta para
  aprobar», dice que cambiar de vendedor es tocar su nombre y marcar su PIN,
  y que el sello guarda que el autor llegó «por la caja con PIN». Y en
  `arquitectura/bases/02-base-de-datos.md`, el libro `identidad.entrada`
  conoce `contrasena`, `google`, `pin`, `soporte` y `automatico`. Con el
  RF-NEG-07 nuevo, de fábrica se toca el nombre y basta. Falta decidir qué
  guarda el sello cuando no hubo PIN, antes de construir la caja. Esos dos
  documentos no se tocaron.
- **Quien solo vende cierra un conteo.** Con las trabas apagadas, quien
  cuenta aprueba las diferencias y el stock cambia, aunque sea la vendedora.
  Un ajuste de stock suyo, en cambio, queda propuesto, porque ajustar pide un
  permiso. La revisión independiente lo marcó: son dos puertas al mismo
  stock. Falta decidir si cerrar un conteo pide siempre el permiso, con la
  traba apagada o prendida.
- **Las aprobaciones a distancia en la tienda de ejemplo.** De fábrica
  vienen apagadas, pero el ejemplo las trae prendidas para mostrar la
  pantalla con solicitudes. Falta decidir si el ejemplo también las apaga.
- **En Personal, lo propio.** Nadie corrige sus marcas ni aprueba su pedido
  de días, tampoco quien tiene el permiso. Falta decidir si eso es una traba
  más, con su regla apagada de fábrica, o si queda siempre así.
- **Con el PIN apagado, autorizar es tocar un nombre.** Una traba prendida
  sin PIN queda a la palabra de quien está en el mostrador. Falta decidir si
  al prender una traba la maqueta sugiere prender también el PIN.
- **Avisar también donde se imprime.** Que un diseño de etiqueta no entra en
  su tamaño, o que no lleva el código de barras, lo dice hoy solo la pantalla
  del diseño, que quien solo vende no abre. En «Etiquetas», donde se imprime,
  se ve la vista previa pero no el aviso; y con un diseño al que se le quitó
  todo, «Imprimir» manda etiquetas en blanco. Lo marcó la revisión
  independiente de las etiquetas. Falta decidir si «Etiquetas» repite esos
  avisos y si un diseño puede quedar sin nada.

## La maqueta frente a los requerimientos

El 9-dic se comparó la maqueta con los 95 requerimientos de
`arquitectura/requerimientos/`, uno por uno y leyendo el código, sin correr
nada. Resultado: 45 coinciden, 22 no se pueden ver en una maqueta (son de la
base, del servidor o de cómo se trabaja) y 28 se apartan en algún caso. Quien
construya una función con las siete fases parte del requerimiento. Donde la
maqueta hace otra cosa, primero se decide cuál de los dos cambia.

**Ya estaba anotado**, en el LEEME o más arriba: RNF-INT-02 y RNF-INT-03 (el
«Deshacer» y el costo promedio, que son simulados), RF-CAJ-04 (el «Deshacer»
de un cierre), RF-REV-01 (anular no anota la salida del dinero), RF-REV-02
(el cambio es solo por otra talla o color al mismo precio), RF-NEG-08 (el
encargado también marca un aparato como perdido), RF-CON-01 (los asientos,
que son propuesta), el traslado con sobrante de RF-CAT-07 y el tope del
encargado de RF-NEG-05.

**Lo que toca una traba** está en «Lo que hay que decidir con la fundadora»:
RF-NEG-05, RF-VEN-11 y un caso de RF-VEN-04.

**Lo que no tenía nota**, con su ola:

- **RF-CAJ-06 (ola 1), la pantalla de quien atiende una caja abierta.** No
  está: hay un solo Inicio para todos. Faltan lo cobrado hoy en esa caja,
  «Registrar gasto» junto a «Vender» y las tarjetas de una cifra.
- **RF-REP-04 (ola 1), las cifras del día.** Pide una cifra grande con su
  comparación de la semana pasada, las siete barras en su tarjeta y «Hoy,
  Semana, Mes». La maqueta muestra cuatro cifras juntas, «Hoy, Ayer,
  Anteayer» y «Últimos 7 días» o «30 días».
- **RF-REP-05 (ola 1), la meta del mes.** Pide una meta de todo el negocio,
  que el dueño pone en el panel de reglas, y su tarjeta en la caja abierta.
  La maqueta tiene metas por sede y por vendedor en su pantalla, que el plan
  trae o no. Por eso tampoco están las dos reglas de la meta de RF-REG-01.
- **RF-CAT-11 (ola 1), lo que se está acabando.** Pide una tarjeta con
  cuántas tallas y colores se acaban en esa sede, y que el número se cambie
  o se apague en el panel de reglas. La maqueta cuenta productos, suma todas
  las sedes, cambia el número en «Avisos y mensajes» y no lo apaga.
- **RF-REP-01 (ola 1), la ganancia.** Fuera del reporte, una prenda sin
  costo cuenta como ganancia entera. Y «Completar el costo» escribe el costo
  en las prendas ya vendidas, cuando el requerimiento pide que la venta
  conserve el suyo.
- **RF-VEN-07 (ola 1), el saldo por cobrar.** Pide cobrarlo en uno o varios
  pagos. «Registrar cobro» cobra siempre todo lo que falta.
- **RF-VEN-06 (ola 1), el cobro por confirmar.** Solo Yape tiene monto desde
  el que el cobro queda por confirmar: un medio nuevo no lo pregunta. Y el
  cobro entra a «Por resolver» al vender, no cuando el pago no llega.
- **RF-VEN-08 y RF-REV-05 (ola 1), corregir un cobro.** «Corregir cómo le
  pagaron» guarda quién, pero no pide el motivo. RF-VEN-08 lo pide y
  RF-REV-05 no: los dos requerimientos no dicen lo mismo.
- **RF-REV-05 (ola 1), parece un error.** En «El día, caja por caja» y en
  «Su turno», un cobro corregido se suma dos veces: el original y su
  reemplazo. La lista de cada medio y «Su caja» sí lo descuentan.
- **RF-CAT-03 (ola 0), cargar la hoja.** Pide no guardar nada hasta corregir
  las filas con error. La maqueta deja «Cargar sin esas filas».
- **RF-CAT-04 (ola 1), buscar en la caja.** Busca en el nombre, el código y
  la categoría, no en el color: «polo neg» no encuentra el polo negro.
- **RF-CAT-07 (ola 0 y 1), el stock negativo.** Pide que solo exista por una
  venta sin stock con su aviso. Aquí también puede quedar por un cambio de
  talla y por las ventas tardías de un aparato marcado como perdido.
- **RF-CAT-08 (ola 1), todo cambio de stock es un movimiento.** «Sí había:
  corregir el stock», en «Por resolver», deja el stock en cero sin
  movimiento. El cambio por otra talla tampoco sale en los movimientos.
- **RF-CAT-09 (ola 1), el reparto del lote.** Lo que no entra parejo va a
  las últimas prendas; el requerimiento, desde el 5-dic, lo pone en la
  primera. La suma es la misma.
- **RF-CAT-10 (ola 1), la venta sin stock.** Con la regla en «Pide
  autorización», no se pide al leer el código de barras ni al subir la
  cantidad con «+».
- **RF-NEG-01 (ola 0), entrar con Google.** Pide que nazca el negocio al
  entrar. La maqueta manda a «Abra su negocio», que pide antes el correo y
  sus preguntas, como el sistema de hoy.
- **RF-NEG-05 (ola 0), la tabla de permisos.** «Confirmar un cobro» y «Ver
  costo y ganancia» dicen «Según la regla» y esa regla no existe. Lo que le
  deben al negocio es un permiso, no una regla del panel. Y el encargado
  invita a cualquier sede.
- **RF-NEG-11 (ola 0), soporte.** Además de «Solo ver» ofrece «Ver y
  corregir», las horas son 24, 48 o 72, y los accesos anteriores no listan
  lo que soporte abrió.
- **RF-TRI-01, RF-TRI-03 y RF-TRI-04.** Coinciden, con tres huecos. En
  Ajustes, el negocio sin RUC lo escribe sin el asistente. Imprimir varias
  ventas, los vales, los recordatorios y las cotizaciones no miran el modo
  sin RUC. Y un pedido que pasa a venta no pide el número de talonario.
- **RNF-REN-01 (ola 1), la venta en tres toques.** Una prenda con talla y
  color toma cuatro: la prenda, su talla y color, «Cobrar» y «Confirmar
  cobro».
- **RNF-USA-01 (ola 0), las palabras.** El menú dice «Bancos y
  conciliación»; la tabla de EX-01 pide «Cuadrar con el banco».
- **RNF-PRI-05 (ola 1), lo que no ve cualquiera.** «Separaciones» muestra
  adelantos y saldos sin mirar el permiso de ver deudas. La caja muestra
  cuánto debe el cliente de su límite, sin permiso y sin dejar registro.
- **RNF-DIS-03 frente a RF-NEG-01 y RF-NEG-02.** El primero dice que, si
  Google se cae, se entra con «correo y código»; los otros dos, con correo y
  contraseña, que es lo que hace la maqueta. Es una diferencia entre
  requerimientos.

## Para cerrar

1. Si la fundadora lo pide: commit en `claude/maqueta-erp-continua`, subirla y
   abrir la solicitud de revisión con la plantilla llena. La une un
   administrador del repositorio, nunca una sesión.
2. Lo que confirma un contador y lo que confirma un abogado está reunido en el
   LEEME, al principio de «Lo que queda por decidir».
3. El informe final dice que todo es propuesta fuera de las olas 0 a 4, que
   las propuestas del documento de análisis siguen «Por decidir», que la fila
   «Lo que no debe ir» de ese documento quedó al revés por pedido de la
   fundadora, y cita el anexo de SUNAT:
   https://www.sunat.gob.pe/legislacion/superin/2024/anexo1-000240-2024.pdf

## Reglas que siguen valiendo

- Todo en español del Perú, de «usted», sin «·» como separador.
- Coddvisor es independiente: no se nombra ningún otro negocio. La demo que se
  analizó se dice «la referencia» y el ERP de diseño que se sigue, «el
  referente». Yape, Plin, WhatsApp, Instagram y Google Maps se nombran solo
  para explicar su uso; los organismos del Estado sí se nombran.
- Nada fijo en el código: se pregunta por el permiso o por la función del
  plan, nunca por el nombre del rol o del plan.
- Nada se borra: se cambia el estado, con Deshacer.
- Antes de mostrar algo, revisar las capturas en computadora, en celular y en
  oscuro.
- Los correos de los datos de ejemplo usan `@correo.ejemplo`, un dominio que
  no existe, porque el repositorio es público. Las pistas de formato de los
  campos («nombre@correo.com») pueden quedar.
- El artefacto público de la maqueta no se publica ni se cambia sin permiso de
  la fundadora.
- Nada se une a `main`. No se abre una solicitud de revisión ni se activa la
  unión automática sin que lo pida, y se pregunta antes de tocar `.claude/`.
- Commit y subida solo cuando la fundadora lo pide, y solo de la rama de
  trabajo.
- El trabajo grande se reparte desde el inicio entre varios ayudantes en
  paralelo, cada uno con sus archivos y su puerto de Chrome.

## Cómo correr las pruebas

Hace falta una Mac con Google Chrome en Aplicaciones, Node y Python 3. No se
instala nada más: `capturar.mjs` abre su propio Chrome, con un perfil aparte
para cada puerto. Al terminar cierra ese Chrome y borra el perfil, también si
la tanda se cae o se interrumpe: cada perfil pesa unos 160 MB y, cuando
quedaban, llenaron el disco (8-dic-2026).

Desde la raíz del repositorio, el servidor:

```bash
python3 prototipos/erp/pruebas/servidor.py . 8766
```

Una tanda, desde `prototipos/erp/pruebas/`. El informe queda en
`cap-pv/informe.json`, con `errores`, `fuera`, `sinPagina`, `vacia` y
`revision` de cada escena:

```bash
SERVIDOR=8766 PUERTO=9391 node capturar.mjs pv/escenas.json cap-pv
```

Cada tanda usa su propio puerto de Chrome. `resumen.py` dice cuántas escenas
corrieron y cuáles tienen problemas: un error, algo que se sale de la
pantalla, una pantalla vacía, una página que no existe o una revisión que
devolvió `ok: false`:

```bash
python3 resumen.py cap-pv
```

Una hoja de contactos para mirar muchas capturas juntas:

```bash
ALTO=1500 python3 hoja.py hoja.png 6 300 cap-pv/*.png
```

La corrida completa, con el servidor encendido: `./final.sh` corre las tandas
de siempre y deja su resumen en `final.txt`; `./final2.sh` corre la tanda de
cada módulo y deja el suyo en `final2.txt`. Usan puertos distintos y pueden
correr a la vez, pero cada tanda abre su Chrome: con poca memoria, mejor una
después de la otra. Los barridos por rol y por plan los genera
`python3 gen-nuevo.py` (los `nv-*.json`) y se corren como cualquier tanda.
La tanda `sp`, que revisa que lo que el plan no trae no aparezca, se arma con
`python3 sp/generar.py` desde `sp/sin-plan.js`; `final2.sh` la corre con las
demás. Cada una de sus escenas tarda uno o dos minutos.

En las escenas: `rq` es Rosa, la dueña; `jq`, Jorge; `dr`, Diego, el
encargado; `lc`, Lucía, la vendedora. El contador se prueba con
`C.miembro('dr').rol = 'contador'; await como('dr');` y el plan Premium con
`C.E.negocioDatos.plan = 'p3'; C.guardar(); C.resolver();`.
