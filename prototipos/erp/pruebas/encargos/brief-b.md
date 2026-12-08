# Huecos de la maqueta: lo común a esta tanda

Lea primero `prototipos/erp/pruebas/brief-comun.md` (qué es la maqueta, las reglas que no se discuten, cómo probar). Todo eso vale. Esto lo ajusta:

## Qué cambia en esta tanda
- **Usted completa pantallas que ya existen.** No rehaga lo que hay: agregue el paso, el bloque o el estado que falta, con el mismo estilo de la pantalla.
- **Hay unos doce ayudantes trabajando a la vez**, cada uno en sus archivos. Toque SOLO los archivos que dice su encargo.
  - Edite siempre con la herramienta Edit (reemplazos exactos). Nunca reescriba un archivo entero ni lo regenere con un script: pisaría el trabajo de otro.
  - El CSS nuevo va al final de `estilo.css`, con Edit, en un bloque propio que empiece con `/* ---------- Huecos: <su nombre> ---------- */`. Antes de inventar una clase, busque una que ya exista.
  - Si Edit dice que el archivo cambió o que no lo ha leído, léalo (el tramo) y reintente.
  - `nucleo.js`, `datos.js`, `index.html`, `iconos.js`, `LEEME.md` y `.claude/` no se tocan. Los datos nuevos van en SU archivo con `Object.assign(window.MAQUETA, { ... })` y un comentario. Si le falta un ícono, use uno que exista en `iconos.js` (hay 110) y dígalo en su informe.
- **Cada requerimiento tiene su texto.** Lea su sección en `arquitectura/requerimientos/RF-XXX.md` (o `RNF-XXX.md`): la regla, lo que viene de fábrica y «los casos que su prueba debe cubrir». Dibuje lo que de ahí se ve en una pantalla. Nombre el código del requerimiento en un comentario del código.
- **Revisión automática.** Antes de entregar, deje en cero: `python3 prototipos/erp/pruebas/lint.py <sus archivos .js>` (íconos que no existen, `data-accion` sin acción, clases sin estilo, enlaces a rutas que no existen, punto medio).
- **Pruebas.** Use `capturar.mjs` con SU puerto (`PUERTO=<n>`), en computadora (1440×900), celular (390×844) y al menos una en oscuro. Mire las capturas con Read. Si una escena falla con un error raro de carga («C is not defined», «reading 'e'», «Unexpected end of input»), es que otro ayudante estaba guardando un archivo: vuelva a correrla. Guarde sus escenas en `prototipos/erp/pruebas/<su prefijo>/escenas.json`.
- **No rompa lo que hay.** Si cambia una función que otros usan, mantenga lo que devuelve.
- No haga commit, no publique, no use la red salvo 127.0.0.1.

## Su informe final (corto, en español)
- Qué dibujó: pantalla o panel → qué muestra ahora.
- Parches exactos para archivos que no son suyos (archivo, texto de hoy, texto nuevo), solo si hacen falta.
- Lo que decidió como propuesta.
- Qué probó (ruta de su archivo de escenas) y qué no le convence.
