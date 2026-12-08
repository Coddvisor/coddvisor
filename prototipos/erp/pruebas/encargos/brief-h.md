# Quinta tanda: terminar lo que quedó a medio camino en la pausa

Lea primero, en este orden, `brief-comun.md`, `brief-d.md` y `brief-g.md`, en
`prototipos/erp/pruebas/encargos/`. Valen los tres: `brief-g.md` manda sobre
los otros dos, y este manda sobre todos.

## Qué pasó
- El 7 de diciembre la sesión se pausó por el límite de uso. Nueve ayudantes se
  detuvieron a mitad de su encargo y su código quedó tal cual. Se unió a `main`
  el 8 de diciembre. `prototipos/erp/pruebas/PENDIENTES.md` dice en qué quedó
  cada uno: lea su fila.
- Usted termina uno de esos encargos, o integra lo que entregan los demás. Su
  encargo original es `prototipos/erp/pruebas/encargos/encargo-<su prefijo>.md`.
  Léalo entero.
- Ya no hay carpeta temporal: todo está en `prototipos/erp/pruebas/`. Donde un
  brief diga «scratchpad», lea `prototipos/erp/pruebas`. Donde diga cuántos
  ayudantes hay o quién toca qué, vale lo de abajo.

## Cómo seguir
- **No sabe en qué quedó.** Antes de tocar nada, lea entero cada archivo suyo,
  su bloque de CSS al final de `estilo.css` y su carpeta
  `prototipos/erp/pruebas/<su prefijo>/`. Los últimos pasos del anterior pueden
  estar a medio escribir.
- **No empiece de cero.** Respete lo que ya funciona y lo que ya se decidió
  (datos, nombres, rutas, textos), salvo que rompa una regla de los briefs.
  Complete lo que falte y corrija lo que esté roto.
- **Compruebe uno por uno:**
  - cada ruta de su encargo abre sin error con los cuatro roles (dueña,
    encargado, vendedora y contador) y, con el plan menor, muestra su candado;
  - cada función `C.avisos…` existe, devuelve
    `[{ id, tono, icono, titulo, texto, ruta, boton }]` y ya viene filtrada por
    permiso;
  - cada acción que cambia algo está en `D.permisosAcciones`, y cada pantalla
    restringida, en `D.permisosRutas`;
  - todo lo que se hace lleva su aviso con Deshacer;
  - su bloque de CSS está y cierra bien.
- **Edite por partes chicas** y corra `node --check <archivo>` después de cada
  cambio: hay diez ayudantes cargando la misma página.
- **Si se acerca el límite de uso**, deje cada archivo funcionando y escriba
  en su informe en qué quedó.

## Quién toca qué en esta tanda

| Prefijo | Encargo | Sus archivos | Su puerto |
|---|---|---|---|
| `ux` | Montos ocultos, letra y ayuda corta | `nucleo.js` | 9601 |
| `ay` | Ayuda de cada pantalla y novedades | `ayuda-pantallas.js`; en `ajustes.js`, solo el enlace a Novedades | 9602 |
| `dv` | Caja, Yape, tarjeta y por entregar | `dinero.js`, `ventas.js`; en `gastos.js`, solo la categoría de comisiones | 9603 |
| `pr` | Precios en lote y movimientos de stock | `productos.js` | 9604 |
| `tp` | Cupones, packs y certificados de regalo | `tienda.js` | 9605 |
| `cx` | Compras desde XML y pedidos del equipo | `compras.js`, `gestion.js`; en `bancos.js`, solo el uso de `C.venceAlDia` | 9606 |
| `cl` | Clientes, pedidos sin atender y vehículos | `clientes.js`, `canales.js`, `emitir.js` | 9607 |
| `se` | Tarjeta de sellos para clientes | `fidelidad.js` | 9608 |
| `yp` | Aviso de pagos por Yape y Plin | `automatizar.js` | 9609 |
| `pv` | El punto de venta: integrar lo que entregan los demás | `pdv.js` | 9610 |

- Cada uno puede editar su propio bloque al final de `estilo.css`, y nada más
  de ese archivo, salvo el arreglo que se le encargue por su nombre.
- Nadie toca `index.html`, `datos.js`, `inicio.js`, `equipo.js`, `iconos.js`,
  `LEEME.md`, `PENDIENTES.md`, `.claude/` ni los archivos de los módulos
  terminados. Si necesita algo ahí, escriba en su informe el parche exacto:
  archivo, texto de hoy y texto nuevo.
- No haga commit ni use git: el coordinador une todo al final.

## Las funciones que se pasan entre ayudantes
Cada una la escribe un ayudante y la usa otro. Quien la usa pregunta primero si
existe (`if (C.alPintarCobro)`), y si no existe sigue como hoy: así nadie espera
a nadie.

- **`C.alPintarCobro(fn)`**, de `dv`, en `ventas.js`. Guarda `fn` y la llama
  como `fn(el, cobro)` cada vez que se dibuja la ventana de cobro: al abrirla y
  cada vez que cambia el medio o el monto. `el` es la ventana; `cobro` es
  `{ total, medio, cliente }`, con lo que tenga a mano. No cambia nada de lo
  que hace hoy la ventana.
- **`C.canjearPuntos(clienteId, puntos)`**, de `se`, en `fidelidad.js`. Canjea
  esos puntos del cliente como lo hace hoy el canje de «Programa de puntos» y
  devuelve `{ vale, soles }`, con el código del vale que se puede usar en la
  caja, o `null` si no le alcanza. Queda en el historial de puntos como un
  canje en la caja.
- **`C.esperarPagoCelular(contenedor, { monto, medio, alLlegar })`**, de `yp`,
  en `automatizar.js`. Dibuja dentro de `contenedor` la línea «Esperando el
  pago de S/ …» y llama `alLlegar(pago)` cuando llega un aviso que cuadra.
  Devuelve una función que deja de esperar. Si el plan no tiene
  `integraciones` o el celular no está conectado, no dibuja nada.
- **`C.ventasDescartadas()`**, de `pv`, en `pdv.js`, si no existe ya: las
  ventas que se descartaron después de un corte. `dv` puede mostrarlas al
  cerrar la caja.
- Las de montos ocultos y ayuda corta ya existen en `nucleo.js`:
  `C.montosOcultos`, `C.iconoMontos`, `C.taparMontos`, `C.ayudaDe` y
  `C.ayudaPantalla`.

## Cómo probar
- El servidor ya está en el puerto 8766. No lo detenga ni levante otro.
- Su tanda, desde `prototipos/erp/pruebas/`:
  `SERVIDOR=8766 PUERTO=<su puerto> node capturar.mjs <su prefijo>/escenas.json <su prefijo>/cap`.
  El resumen: `python3 resumen.py <su prefijo>/cap`. Si su puerto está ocupado,
  use el suyo más 20. Si no tiene `escenas.json`, escríbalo.
- Escenas en computadora (1440×900, y alguna en 1024×768), celular (390×844) y
  oscuro, con `rq`, `dr`, `lc` y el contador, y con el plan menor. Mire las
  capturas con Read.
- **Al final, corra las tandas viejas que tocan sus archivos**, en su carpeta:
  `SERVIDOR=8766 PUERTO=<su puerto> node capturar.mjs <tanda>.json <su prefijo>/cap-<tanda>`
  y `python3 resumen.py <su prefijo>/cap-<tanda>`. Deben quedar sin problemas.
  Si una falla por su cambio, arréglelo. Si falla por un archivo ajeno, dígalo
  y no lo arregle. Si falló por un archivo que otro estaba guardando, córrala
  de nuevo.
- No use `todas.sh`, `final.sh` ni `final2.sh`: son del coordinador.
- Antes de entregar, deje en cero `node --check` y
  `python3 prototipos/erp/pruebas/lint.py <cada archivo suyo>`, y busque que
  no quede ningún «·», ninguna marca y ninguna ruta de esta computadora.

## Su informe final
El que pide `brief-g.md`, y además:
- qué dejó hecho el anterior y qué completó o corrigió usted;
- cuántas escenas corrió en la corrida final de su tanda y con cuántos
  problemas, y el resultado de cada tanda vieja;
- la fila para la tabla «Propuestas fuera de las olas» del LEEME y la sección
  «### <su tema> (propuesta)» con sus decisiones en viñetas cortas, listas para
  pegar: en español, de «usted», sin «·».
