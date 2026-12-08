# Lo que queda de la maqueta del ERP

Pausa del 7 de diciembre de 2026, a las 18:50. La maqueta está en
`prototipos/erp/` y su guía es `prototipos/erp/LEEME.md`. Todo es propuesta
fuera de las olas 0 a 4: no se une a `main` sin una solicitud de revisión que
apruebe un administrador del repositorio.

## Cómo quedó

**Verificado y escrito en el LEEME**, con sus decisiones: gestión
(cotizaciones y órdenes de compra), trabajadores, asistencia, planilla,
control (aprobaciones e historial), bancos, campos y documentos a su medida,
gastos y flujo de caja, Libro de Reclamaciones y vencimientos, puntos y
campañas, reportes ampliados y metas, contratos con adelantos y préstamos, y
automatizaciones con integraciones.

**La planilla descuenta sola** los adelantos de sueldo y las cuotas de
préstamos de `contratos.js` (`C.descuentosPersonal`), y ya no ofrece anotar a
mano un adelanto. La ficha del trabajador enlaza su contrato y sus adelantos y
muestra los campos a su medida. Las tandas `pl`, `ta` y `ct` pasaron después
de ese cambio.

**El punto de venta (`pv`) entregó** su trabajo en `pdv.js`: QR de Yape y Plin
al cobrar, la venta que se recupera después de un corte, la prenda «Va de
regalo» y 10 reglas nuevas en «Reglas de su tienda». Sus 66 escenas
(`pv/escenas.json`) pasaron sin problemas en una corrida aparte. Falta revisar
sus capturas, escribirlo en el LEEME y aplicar sus parches (abajo).

**Nueve encargos se detuvieron a medio camino** al pausar. Su código está en la
rama tal como quedó: `node --check` pasa en todos los archivos y `lint.py` no
marca nada, pero ninguno se probó entero ni se escribió en el LEEME. El encargo
completo de cada uno está en `encargos/encargo-<prefijo>.md`, y las reglas
comunes en `encargos/brief-comun.md`, `brief-d.md` y `brief-g.md`.

| Prefijo | Encargo | Sus archivos | Dónde quedó |
|---|---|---|---|
| `ux` | Montos ocultos, letra y ayuda corta | `nucleo.js` | 62 escenas escritas. Estaba guardando como dato el ancho mínimo del zoom. Su parche para `pdv.js` está en `ux/parche-pdv.diff`: suma «Ocultar montos» y «Cómo se usa» al menú «…» de la caja, y las funciones que usa ya existen en `nucleo.js` |
| `ay` | Ayuda de cada pantalla y novedades | `ayuda-pantallas.js` | Escribía la ayuda de las pantallas que faltaban. Pide un enlace de Ayuda a «Novedades» en `ajustes.js` |
| `dv` | Caja, Yape, tarjeta y por entregar | `dinero.js`, `ventas.js` | 46 escenas. Cambiaba la comisión que paga el cliente para que dependa del recargo cobrado y no del estado de la regla |
| `pr` | Precios en lote y movimientos de stock | `productos.js` | 72 escenas, corriendo sus pruebas |
| `tp` | Cupones, packs y certificados de regalo | `tienda.js` | 76 escenas, corriendo sus pruebas. A medio editar, `tienda.js` dio una vez un error en la línea 1657: revisar |
| `cx` | Compras desde XML y pedidos del equipo | `compras.js`, `gestion.js` | Sin escenas todavía. Había hecho la parte del XML y empezaba la de pedidos internos |
| `cl` | Clientes, pedidos sin atender y vehículos | `clientes.js`, `canales.js`, `emitir.js` | 79 escenas, corriendo las tandas viejas |
| `se` | Tarjeta de sellos para clientes | `fidelidad.js` | Recién empezaba. Iba a sumar un grupo y un mensaje de campaña solo para los sellos |
| `yp` | Aviso de pagos por Yape y Plin | `automatizar.js` | Sin escenas. Dejó los datos (`D.avisosCelular`), la regla «Cerrar la venta sola cuando llega el pago exacto» y el permiso de `integracion-celular`. Faltan `celular()`, `tarjetaCelular()`, esa pantalla, `C.esperarPagoCelular`, `C.avisosPagosCelular` y el parche corto para `pdv.js`. Su tarjeta en Integraciones está apagada con `listo: false` en `D.avisosCelular`, porque sin esas funciones rompía la pantalla: se prende cuando estén |

Para cada uno: leer su encargo, leer sus archivos para ver qué hizo, terminarlo
o recortarlo, correr su tanda, revisar las capturas en computadora, celular y
oscuro con los cuatro roles, y escribir su fila y sus decisiones en el LEEME.

## Parches por aplicar

El detalle está en `parches-pendientes.md`. Siguen pendientes:

- `nucleo.js`: la regla de «whatsApp» (bajar la primera letra solo si la
  primera palabra tiene una sola mayúscula) y `C.textoSinPermiso` que nombre
  todos los permisos de `alguno`.
- `dinero.js`: «Cuadrar con el banco» lleva a `bancos`.
- `compras.js`, opcional: exponer `C.venceAlDia`.
- Los campos a su medida en las fichas de verdad: producto (`productos.js`),
  cliente y proveedor (`clientes.js`), compra (`compras.js`) y venta
  (`ventas.js`). La del trabajador ya está.
- `pdv.js`: «Usar puntos» al cobrar, para canjear puntos de verdad.

Los del punto de venta (`pv`):

1. `ventas.js`, el comprobante impreso: que la línea de regalo diga
   «Regalo, valor S/ …» y no salga a S/ 0.00 sin explicar.
2. `ventas.js`, la ficha de la venta: la etiqueta «De regalo: motivo, vale
   S/ …».
3. `ventas.js`: la línea de la comisión de la tarjeta (un producto de servicio
   escondido, `cargo-tarjeta`) no debe enlazar a una ficha de producto.
4. `productos.js`: en «Desactivados» no debe salir ese producto de servicio
   (`!p.activo && !p.servicio`).
5. `dinero.js`, línea ~79: anotar siempre la comisión del banco como gasto,
   también cuando el cliente paga el recargo. El banco cobra su porcentaje
   sobre todo el monto; hoy el libro del dinero dice más de lo que llega al
   banco. Se recomienda aplicarlo y que el contador confirme el trato del
   recargo.

## Decisiones abiertas que dejó el punto de venta

- **«El vendedor cambia el precio»** sale de fábrica en «pide el PIN del
  encargado». Eso cambia lo de hoy: la vendedora pide PIN para cambiar un
  precio, aunque un descuento dentro de su tope no lo pide. Cambiar el precio
  es otra forma de descontar, así que se recomienda que de fábrica sea «Sí,
  queda anotado» y que el tope de descuento del rol, que ya existe, sea el
  que pida el PIN.
- El QR y la comisión de la tarjeta observan la ventana de cobro de
  `ventas.js` por los nombres de sus campos. Conviene un enganche propio en
  `abrirCobro` para que no se rompan sin avisar.
- Las ventas descartadas después de un corte no se ven en ninguna pantalla:
  podrían salir al cerrar la caja (`C.ventasDescartadas`).
- Para el contador: el regalo como entrega gratuita (IGV sobre su valor) y si
  el recargo por tarjeta lleva IGV. Para un abogado: si se puede cobrar el
  recargo y cómo avisarlo antes de la compra.

## Para cerrar

1. Integrar el punto de venta y los nueve encargos de la tabla.
2. Contar las filas del menú y los candados de cada plan (el LEEME dice 56
   filas; con el Básico, 35 candados; con el Pro, 11) y corregirlos.
3. `python3 gen-nuevo.py` y correr los barridos `nv-*.json` con cada rol;
   con eso, actualizar «Lo que ve cada rol» en el LEEME.
4. La corrida completa: `./final.sh` (las 54 tandas de siempre) y
   `./final2.sh` (la tanda de cada módulo). Todo lo que falle se arregla o se
   explica.
5. `node --check` en cada archivo, `python3 lint.py`, y buscar «·», rutas de
   una computadora y nombres de otras empresas.
6. El LEEME: los conteos, la tabla de planes y «Qué está simulado».
7. Los correos de los datos de ejemplo usan `@correo.ejemplo`, un dominio que
   no existe, porque el repositorio es público. Se cambiaron el 7 de
   diciembre; los que se agreguen, igual. Las pistas de formato de los campos
   («nombre@correo.com») pueden quedar.
8. `npm run verificar` dentro de `sistema/`, y mostrar el resultado.
9. El informe final debe decir que todo es propuesta fuera de las olas 0 a 4,
   que las propuestas del documento de análisis siguen «Por decidir», que la
   fila «Lo que no debe ir» de ese documento quedó al revés por pedido de la
   fundadora, y citar el anexo de SUNAT:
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
- Antes de mostrar algo, revisar las capturas en computadora y en celular.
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
para cada puerto.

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

Cada tanda usa su propio puerto de Chrome. Una hoja de contactos para mirar
muchas capturas juntas:

```bash
ALTO=1500 python3 hoja.py hoja.png 6 300 cap-pv/*.png
```

En las escenas: `rq` es Rosa, la dueña; `jq`, Jorge; `dr`, Diego, el
encargado; `lc`, Lucía, la vendedora. El contador se prueba con
`C.miembro('dr').rol = 'contador'; await como('dr');` y el plan Premium con
`C.E.negocioDatos.plan = 'p3'; C.guardar(); C.resolver();`.
