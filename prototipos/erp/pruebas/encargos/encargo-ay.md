Usted mejora una maqueta navegable de un ERP para tiendas de ropa del Perú (HTML, CSS y JS a mano, sin librerías). Trabaje en español. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen (están en `prototipos/erp/pruebas/`): 1. `brief-comun.md` 2. `brief-d.md` 3. `brief-g.md` (manda sobre los otros dos).

## Su encargo (ayudante `ay`): la ayuda de cada pantalla y «Novedades del sistema»
- Su archivo: `ayuda-pantallas.js` (ya existe con una línea de comentario y ya está cargado al final de `index.html`). Si necesita CSS para Novedades, su bloque al final de `estilo.css`: `/* ---------- Propuesta: ayuda de cada pantalla y novedades ---------- */`. No toca ningún otro archivo.
- Prefijo de pruebas `ay` (escenas en `prototipos/erp/pruebas/ay/escenas.json`, capturas en `…/ay/cap`). Puerto de Chrome: 9441.

1. **`D.ayudaPantallas`** para TODAS las pantallas de la maqueta. Otro ayudante (`ux`) dibuja a la vez, en `nucleo.js`, el botón «Cómo se usa» que abre un panel con estos textos. La forma, que ustedes dos respetan:
   `Object.assign(window.MAQUETA, { ayudaPantallas: { 'ruta-o-prefijo-': { titulo: 'Cómo se usa…', frases: ['…', '…', '…'], video: 'Qué muestra el video', ver: [['ruta', 'Texto del enlace'], …] } } })`
   - Las claves son las rutas con nombre (`Object.keys(C.rutas)`) y, para las fichas, el prefijo de su patrón terminado en guion (`'venta-'`, `'producto-'`, `'cliente-'`…; vea `C.patrones` en `nucleo.js`). Saque la lista completa con una escena. Excluya las pantallas de entrar y de abrir un negocio (entrar, codigo, clave-nueva, negocios, abrir…): esas no llevan ayuda.
   - Cada una lleva tres frases cortas en palabras del dueño: qué pregunta responde esta pantalla, lo primero que se hace ahí y un consejo. Además, qué muestra su video de un minuto (una frase) y hasta tres enlaces a lo relacionado que existan.
   - Lo que diga cada ayuda debe ser cierto en la maqueta: abra la pantalla (con una escena que devuelva su texto o con captura) y lea su archivo antes de escribirla. No repita el título de la pantalla en la primera frase.
   - Las pantallas de los módulos que otros ayudantes están terminando ahora (`gastos.js`, `reclamos.js`, `informes.js`, `control.js`, `personalizar.js`, `automatizar.js`, `fidelidad.js`, `bancos.js`, `contratos.js`) y las nuevas de esta tanda (`movimientos`, `pedidos-internos`, `vehiculos`, `novedades`) escríbalas al final, con lo que tengan en ese momento, y diga en su informe cuáles conviene revisar cuando terminen.
2. **La pantalla `novedades`** («Novedades del sistema»), en el mismo archivo, con `C.ruta`, `activo: 'ayuda'` y `volver: ['ayuda', 'Ayuda']`: lo nuevo de cada mes, de lo más reciente a lo más viejo (diciembre de 2026: los módulos nuevos, los planes escalonados, el menú con Personal y Control, ocultar montos, tamaño de letra y la ayuda de cada pantalla; los meses anteriores, las olas 4, 3 y 2 de la maqueta), cada novedad con el enlace a su pantalla si existe, y al final «Lo que viene», con lo que es propuesta. Todo inventado pero coherente con la maqueta y marcado como de ejemplo. Pida en su informe el parche exacto para que la pantalla Ayuda (en `ajustes.js`) enlace a Novedades.
3. Sus textos cumplen las reglas: «usted», sin jerga contable ni técnica, frases cortas, sin «·», sin marcas.

Pruebas: una escena que recorra todas las rutas y devuelva cuáles no tienen ayuda (deben ser solo las excluidas) y si algún enlace de `ver` apunta a una ruta que no existe (`C.existeRuta`); otra que cuente cuántas tienen más o menos de tres frases; y la pantalla `novedades` en computadora, celular y oscuro, con `rq` y `lc`.