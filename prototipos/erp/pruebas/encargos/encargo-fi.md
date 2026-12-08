Usted dibuja un módulo de una maqueta de ERP (HTML, CSS y JS a mano, sin librerías) en español del Perú. No haga commit ni publique nada.

Carpeta de la maqueta: `prototipos/erp/` (ojo: «Proyectos » lleva un espacio al final; use siempre rutas absolutas entre comillas).

ANTES DE NADA lea, en este orden, y cumpla todo lo que dicen:
1. `prototipos/erp/pruebas/brief-comun.md`
2. `prototipos/erp/pruebas/brief-d.md`
3. `prototipos/erp/pruebas/brief-e.md`
Usted es de una tercera tanda: ahora hay trece ayudantes a la vez. Además de los archivos que nombra `brief-e.md`, otros están escribiendo `informes.js`, `control.js`, `personalizar.js`, `automatizar.js`, `bancos.js` y `contratos.js`. No dependa de ninguno.

## Su encargo: programa de puntos y campañas para clientes
- Su archivo: `fidelidad.js` (ya existe vacío y ya está cargado). Su bloque de CSS: `/* ---------- Propuesta: puntos y campañas ---------- */` al final de `estilo.css`.
- Su prefijo de pruebas: `fi` (escenas en `prototipos/erp/pruebas/fi/escenas.json`, capturas en `…/fi/cap`). Su puerto de Chrome: `PUERTO=9410`.
- Plan: Premium (función `fidelidad`, ya registrada: rutas `puntos`, `campanas`, `campana-…`). Las pruebas van con `C.E.negocioDatos.plan='p3'`; pruebe además el candado en Pro.
- El menú ya espera sus rutas en el grupo «Clientes»: `puntos` («Programa de puntos») y `campanas` («Campañas», también marca las rutas que empiezan con `campana-`). Use `activo: 'puntos'` y `activo: 'campanas'`.
- Lea primero `clientes.js` entero (la lista, la ficha del cliente, cómo se le escribe por WhatsApp, los datos sensibles con `C.veSensible` y `C.anotarConsulta` de `equipo.js`), `ventas.js` (de dónde salen las compras de cada cliente), los vales (`emitir.js`: un canje de puntos puede entregarse como vale; reúse lo que haya, no invente otro papel), las promociones (`emitir.js` o donde esté la ruta `promociones`) y «Privacidad» en `ajustes.js` (qué se dice sobre escribirle al cliente y su consentimiento).

Rutas (nombres fijos):
1. `puntos` («Programa de puntos»): el dueño premia a quien vuelve. Arriba, en una línea: cuántos clientes tienen puntos y cuántos soles en canjes entregó este mes. Las reglas, pocas y como dato (márquelas como propuesta): cuántos puntos da cada sol, cuánto vale un punto al canjear, desde cuántos puntos se canjea, en cuánto tiempo vencen, y si se gana en todas las sedes y canales. Niveles opcionales (por ejemplo, cliente frecuente) con su beneficio. La lista de clientes con sus puntos, lo que ganó y canjeó, y los que están por perder puntos. Canjear desde aquí (el canje real ocurre al cobrar: diga cómo se vería en el punto de venta sin tocar `pdv.js`), ajustar puntos a mano con motivo (queda anotado, nada se borra: es un movimiento nuevo) y prender o pausar el programa. Cambia las reglas quien tiene `ajustes`; ve la lista quien puede ver clientes.
2. `campanas` («Campañas»), `campana-nueva` y `campana-<id>`: escribirle a un grupo de clientes por WhatsApp. La lista de campañas con su estado (borrador, programada, enviada), a cuántos llegó y cuánto se vendió después a esos clientes. Crear una en tres pasos cortos: a quiénes (grupos ya armados: los que no vuelven hace N días, los que más compran, los que cumplen años este mes si el dato existe, los que compraron una categoría; con el número de personas al lado), qué mensaje (plantillas cortas con el nombre del cliente y, si quiere, un vale o una promoción que ya exista; vista previa como se vería en el celular) y cuándo (ahora o programada). Solo se le escribe a quien aceptó recibir mensajes: muestre cuántos quedan fuera por eso y cómo un cliente pide que no le escriban. Diga desde dónde sale el mensaje. Nada se manda de verdad. Cancelar una programada con Deshacer. Exponga `C.avisosCampanas()` solo si hay algo que no puede esperar.

Poco texto, valores de fábrica buenos, estados vacíos, celular y oscuro. Registre `D.permisosAcciones` y `D.permisosRutas`, y pruebe con los cuatro roles.

Entregue su informe final como pide `brief-d.md`.