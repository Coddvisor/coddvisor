# Cuarta tanda: lo que falta de la referencia

Lea primero, en este orden, `brief-comun.md` y `brief-d.md` (en `prototipos/erp/pruebas/`). Valen los dos, con estos cambios, que mandan sobre ellos.

## Por qué esta tanda
- La fundadora dijo que la maqueta tenía «muy pocas opciones» y pidió revisar la referencia: un ERP peruano de retail que se analizó el 5-dic-2026. En el repositorio y en la pantalla se le dice solo «la referencia», nunca por su nombre.
- Ese análisis dejó una lista de cosas por tomar que la maqueta todavía no tiene. Esta tanda las dibuja. Cada una es una **propuesta**: lleva su comentario en el código («Propuesta: no está en las olas 0 a 4», o la ola sugerida) y la marca `<span class="etiqueta">Propuesta</span>` en la pantalla, donde haya una decisión de negocio.
- No se copia la referencia: se toma la idea y se hace más simple. Las tres promesas: ganar en rapidez, en diseño y en simplicidad. Poco texto. Cada pantalla responde primero la pregunta del dueño.

## Lo que cambia: usted edita archivos que ya existen
- Su encargo dice qué archivos son suyos. Toque solo esos y su bloque de CSS al final de `estilo.css`.
- **Hay 17 ayudantes a la vez.** Ocho terminan `gastos.js`, `reclamos.js`, `informes.js`, `control.js`, `personalizar.js`, `automatizar.js`, `fidelidad.js`, `bancos.js` y `contratos.js`. Uno corre la regresión. Ocho son de esta tanda. Todos cargan la misma página.
- **Edite por partes chicas.** Cada cambio deja el archivo funcionando: corra `node --check <archivo>` después de cada uno. Un archivo roto rompe las pruebas de todos.
- **No rompa a los demás.**
  - No renombre, no quite y no cambie la forma de ninguna función `C.…` ni de ningún `data-accion` que ya exista: otros módulos los usan. Por ejemplo, `gestion.js` envuelve `C.nuevaVentaBase` y `C.acciones['guardar-compra']`.
  - No cambie lo que ya hace una pantalla fuera de su encargo. Si su encargo obliga a cambiar un texto o un selector que ya existe, dígalo en su informe.
- **No toque** `index.html`, `datos.js`, `inicio.js`, `ajustes.js`, `equipo.js`, `iconos.js`, `LEEME.md`, `.claude/` ni los archivos de los otros ayudantes. Tampoco `nucleo.js`, salvo el ayudante `ux`. Si necesita algo ahí, escríbalo en su informe como parche exacto: archivo, texto de hoy y texto nuevo.

## Datos, reglas y planes
- **Datos nuevos** van arriba de su archivo, con `Object.assign(window.MAQUETA, { ... })` y un comentario de qué es cada cosa.
- **Reglas de la tienda.** Si su encargo suma una regla al panel «Reglas de su tienda» (Ajustes), súmela desde su archivo, al cargar, con este molde:
  ```js
  // Propuesta: reglas que se tomaron de la referencia
  (function (grupo, items) {
    var g = D.reglas.find(function (x) { return x.grupo === grupo; });
    if (!g) { g = { grupo: grupo, items: [] }; D.reglas.push(g); }
    items.forEach(function (it) { if (!g.items.some(function (y) { return y.id === it.id; })) g.items.push(it); });
  })('Cobros', [{ id: 'qr-yape', t: 'Mostrar el QR de Yape al cobrar', d: '…', tipo: 'si-no', fabrica: true, propuesto: true }]);
  ```
  Los grupos que ya existen son «Cobros», «Descuentos y permisos», «Cambios y devoluciones», «Stock», «La caja» y «Comprobantes y régimen». El valor se lee con `C.regla('id')`, que devuelve el de fábrica si nadie lo cambió. Los tipos son `monto`, `pct`, `dias`, `si-no` y `opcion` (con `opciones: [[valor, 'Texto'], …]`). Vea cómo lo hace `productos.js`, línea ~61, y `tienda.js`, línea ~98.
- **Planes.** La base ya está en `datos.js`; el candado de una pantalla lo pone `nucleo.js` solo.
  - El plan Pro suma tres funciones sin pantalla propia: `cupones` («Cupones, packs y certificados de regalo»), `precios-lote` («Cambiar precios en lote») y `xml-compras` («Compras desde el XML de su proveedor»).
  - Como no tienen ruta, usted pregunta dentro de su pantalla con `C.tieneFuncion('…')`. Si no la tiene, no esconda la opción: muéstrela con su candado y la frase «Viene con el plan X», donde X sale de `C.planCon('…').nombre`, con un enlace a `#ajustes-plan-cambiar`. Nunca pregunte por el nombre del plan.
  - Rutas nuevas: `pedidos-internos` y `pedido-interno-…` vienen con la función `reposicion` (Pro). `vehiculos` viene con la función `sedes` (Pro). `movimientos` y `novedades` vienen con cualquier plan.
  - La maqueta arranca en Pro (`p2`). Pruebe también el Básico (`C.E.negocioDatos.plan='p1'; C.guardar(); C.resolver(); await pausa(300);`).
- **Menú.** `nucleo.js` ya espera estas filas, que salen solas cuando la ruta existe:
  - en Compras, «Pedidos de su equipo» (`pedidos-internos`; sus fichas empiezan con `pedido-interno-`);
  - en Productos, «Movimientos de stock» (`movimientos`) y «Vehículos y conductores» (`vehiculos`).
  - `novedades` no tiene fila: se llega desde Ayuda y desde el buscador.
  - «Pantallas», «Ir a una pantalla», ya tiene un grupo «Más opciones (propuesta)» con esas cuatro rutas.
- **Inicio.** Los nombres de estas funciones ya están en `D.avisosDeModulos`: `C.avisosPedidosInternos` (ayudante `cx`), `C.avisosPorEntregar` (ayudante `dv`) y `C.avisosClientes` (ayudante `cl`). Tienen la misma forma que en `brief-d.md`, ya filtradas por permiso, por plan y por módulo prendido.

## Cómo probar
- El servidor está en el puerto **8766**: `cd prototipos/erp/pruebas && SERVIDOR=8766 PUERTO=<su puerto> node capturar.mjs <prefijo>/escenas.json <prefijo>/cap`. No lo detenga ni levante otro. Si su puerto está ocupado, use el suyo más 20.
- Escenas en computadora (1440×900, y alguna en 1024×768), celular (390×844) y oscuro. Pruebe con `rq`, `dr`, `lc` y el contador (`C.miembro('dr').rol = 'contador'; await como('dr');`), y con los planes. Cada escena de flujo lleva un `revisar` que devuelva lo que comprueba. Mire las capturas con Read.
- **Al final corra las suites viejas que tocan sus archivos** (su encargo las nombra), una por una, con su puerto y en SU carpeta, para no pisar la de la regresión:
  `SERVIDOR=8766 PUERTO=<su puerto> node capturar.mjs <suite>.json <prefijo>/cap-<suite>` y después `python3 compara-una.py <suite> <prefijo>/cap-<suite>`.
  - Las suites `p3-…` necesitan el plan Premium: córralas con `ANTES="C.E.negocioDatos.plan='p3'; C.guardar(); C.resolver(); return 1;"` delante del comando.
  - La referencia es de antes de los módulos nuevos: ya cambió, por ejemplo, cuántos candados tiene el menú. Lo que le importa es lo que su cambio explica. Si algo se rompió por su cambio, arréglelo. Si cambió algo que no es suyo, dígalo y no lo arregle.
  - No use `todas.sh` ni los puertos 9350 a 9393 ni 9401 a 9432: son de otros.
- Antes de entregar, deje en cero `node --check` y `python3 prototipos/erp/pruebas/lint.py <cada archivo suyo>`. Busque también que no quede ningún «·», ninguna marca y ninguna ruta de esta computadora en lo que escribió.

## Su informe final
Corto y en español, con estas partes:
- Lo que hizo, ítem por ítem de su encargo, y lo que no alcanzó.
- Las rutas nuevas y las funciones `C.…` nuevas, con su forma.
- Los parches exactos para archivos que no son suyos.
- Lo que decidió como propuesta (plazos, topes, textos que debe confirmar un contador o un abogado).
- Qué probó (archivo de escenas, cuántas, cuántas con problemas) y el resultado de las suites viejas.
- Qué no le convence.
