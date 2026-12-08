# Lo común a las tres olas

## Qué es la maqueta
- `prototipos/erp/` en `<raíz del repositorio>/` (fíjese en el espacio de «Proyectos »).
- Es una maqueta navegable de un sistema de gestión para tiendas de ropa y calzado del Perú. Usa HTML, CSS y JS sin librerías.
- Ya hay un servidor sirviéndola en http://127.0.0.1:8765/prototipos/erp/. No lo detenga.
- Lea primero:
  - `LEEME.md`;
  - `nucleo.js`: rutas `C.ruta`, `C.pantalla`, `C.encabezado`, `C.pestanas`, `C.panel` (línea ~898), `C.dialogo`, `C.aviso` con `{icono, boton:'Deshacer', fn}`, `C.menu`, `C.vacio`, `C.estadoHTML`, los formatos (`C.soles`, `C.fecha`, `C.hora`, `C.cuenta`, `C.dia(n,'hh:mm')`, `C.ahora()`, `C.diasHasta`), `C.yoPuedo(permiso)`, `C.acciones` con `data-accion` y `data-cambio`;
  - `ajustes.js` y `reportes.js`, como modelo de cómo se arma una pantalla;
  - `estilo.css`, para conocer las clases que ya existen.
- Otras funciones útiles:
  - `C.dosPasos({texto, boton, fn})` está en `equipo.js`, cerca de la línea 105;
  - `C.autorizar(...)`, el PIN del encargado, está en `pdv.js`, cerca de la línea 452.
- Los datos de ejemplo están en `window.MAQUETA`, al que el código llama `D` (`datos.js`). El estado vive en `C.E` y se guarda en localStorage con `C.guardar()`.
- El estado se siembra en `nucleo.js`. El suyo lo inicia usted cuando haga falta: `C.E.suCosa = C.E.suCosa || sembrar()`. «Empezar de cero» lo borra y se vuelve a sembrar.
- Los íconos son Lucide, en `window.ICONOS`. Si le falta uno, agréguelo desde su archivo con `Object.assign(window.ICONOS, {'nombre': '<path .../>'})`, con los trazos reales de Lucide.

## Reglas que no se discuten
- Todo en español. El sistema trata a la persona de «usted» y habla como el dueño de un negocio, sin jerga contable ni técnica. Use poco texto: frases cortas y claras.
- Nunca use «·» como separador. Use dos puntos, comas o «en».
- No nombre otras empresas, marcas ni productos reales: ni impresoras, ni couriers, ni bancos, ni sistemas. Se pueden nombrar Yape, Plin, WhatsApp, Instagram y Google Maps, solo para explicar cómo se usan. SUNAT sí se nombra.
- Los nombres de personas, negocios y proveedores son de ejemplo, como los que ya hay.
- **Nada fijo en el código.** Lo que puede variar (tasas, plazos, porcentajes, topes, tipos y motivos) es un dato. Póngalo en su propio archivo con `Object.assign(window.MAQUETA, { ... })`, con un comentario de qué es. Nunca escriba en el código `si el plan es…` ni `si el país es…`.
- **Nada se borra.** Eliminar es cambiar el estado. Lo que se hace lleva su Deshacer, como en el resto de la maqueta.
- Cada pantalla lleva un comentario arriba que diga qué dibuja y de qué ola es. Los requerimientos de las olas 2 a 4 todavía no están escritos en el repositorio: solo existe la tabla de `arquitectura/bases/07-primer-alcance.md`. Lo que usted decida es una propuesta. Márquelo en la pantalla con `<span class="etiqueta">Propuesta</span>` donde sea una decisión de negocio, como un plazo o un porcentaje.
- **Diseño.**
  - Reúse los componentes y las clases que ya existen. No invente colores ni tamaños: use las variables de `marca/colores.css` y de `estilo.css`.
  - Un ícono siempre va con su palabra.
  - Debe verse bien en la computadora (1440×900 y 1024) y en el celular (390×844), sin desbordarse de lado, y en modo oscuro.
  - Dibuje estados vacíos y casos con datos.
- **Permisos.** Use los que existen en `datos.js`: `autorizar`, `autorizar-reservado`, `ajustes`, `exportar`, `reportes`, `ver-ganancia`, `aparato` y otros. Pregunte siempre por el permiso, nunca por el nombre del rol. Si necesita uno nuevo, dígalo en su informe y no lo cree.
- Si algo necesita el código del correo, use `C.dosPasos`. Si necesita el PIN del encargado, use `C.autorizar`.

## Qué archivos puede tocar
- Solo los que dice su parte, abajo.
- El CSS nuevo va al final de `estilo.css`, en un bloque propio que empiece con `/* ---------- Ola N: ... ---------- */`. Agréguelo solo con la herramienta Edit: otras dos personas agregan sus bloques a la vez. Si Edit dice que el archivo cambió, vuelva a leerlo y reintente.
- No toque `index.html`, `nucleo.js`, `datos.js`, `ajustes.js`, `inicio.js`, `LEEME.md` ni `.claude/`. Su archivo ya está cargado en `index.html`.
- Si necesita un cambio en un archivo que no es suyo (un botón que lleve a su pantalla, una entrada en un menú), no lo haga. Escríbalo en su informe como parche exacto: archivo, el texto que hay hoy y el texto nuevo.
- No haga commit, no publique nada y no use la red, salvo 127.0.0.1.

## Cómo probar
- Use la herramienta de capturas `prototipos/erp/pruebas/capturar.mjs`. Lea el archivo.
- Corra desde esa carpeta: `cd prototipos/erp/pruebas && PUERTO=<su puerto> node capturar.mjs <sus-escenas>.json <su-carpeta-de-capturas>`.
- Una escena es `{nombre, ruta, w, h, tomas, oscuro, antes, revisar}`:
  - `antes` es JS asíncrono que corre en la página, con las ayudas `pausa`, `clic(sel)`, `txt(sel)`, `escribir(sel, texto)`, `porTexto(sel, texto)` y `como(idPersona)`;
  - `revisar` devuelve datos para comprobar.
  - Las personas de ejemplo son `rq` (dueña principal), `jq` (dueño), `dr` (encargado de Gamarra) y `lc` (vendedora).
- El informe dice qué se sale de la pantalla (`fuera`) y los errores de la página.
- Mire las capturas con Read, en computadora y en celular (w 390, h 844) y algunas en oscuro.
- Si sale el error «Cannot read properties of undefined (reading 'e')» o uno parecido mientras otra persona edita un archivo, vuelva a correr la escena.
- Nombre sus escenas y su carpeta con su prefijo.

## Su informe final
Que sea corto y diga:
- **Las rutas que creó** (nombre → qué muestra).
- **Las entradas que sugiere para el menú «Pantallas»**, como `[ruta, 'Rótulo']`.
- **Si sugiere un lugar en la barra lateral o en Ajustes**, y con qué texto.
- **Los parches** para archivos que no son suyos.
- **Los permisos que necesitaría.**
- **Las decisiones que tomó como propuesta.**
- **Qué probó**, con la lista de escenas y la ruta del archivo de escenas, y **qué no le convence**.
