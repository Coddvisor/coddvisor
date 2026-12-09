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

**Las pruebas del cierre**, antes de ese cambio:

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
- Las reglas EX-22, EX-23 y EX-24 todavía no están en el set de `.claude/`: el skill
  `pantalla`, el revisor de pantallas (que dice «las veintiuna reglas») y el
  ejemplo del skill `textos`, que nombra «Cobros y pagos». Tocar `.claude/`
  pide permiso antes.
- `C.movimientosDinero` (`nucleo.js`) cuenta los cobros de una venta anulada:
  anular no anota la devolución del dinero. Después de anular, «Debería haber»
  y el cierre no calzan con «Ventas del turno», que deja fuera la venta.
- «Ver la maqueta como» no cambia quién vende en el punto de venta: en los
  datos de ejemplo vende Lucía. Para ver «Su caja» como otra persona se toca
  «Vende Lucía» y se elige con su PIN (seis números cualesquiera).
- Ninguna pantalla pide el visto bueno a distancia sola. `C.pedirAprobacion`
  (`control.js`) está lista, pero nadie la llama: hoy se pide con «Pedir un
  visto bueno». Gastos, sobre su tope, sigue pidiendo el PIN en persona, y
  Compras no revisa ningún tope.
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
