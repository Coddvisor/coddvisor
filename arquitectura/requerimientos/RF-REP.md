# RF-REP Ganancia y reportes

Cómo se lee, cómo se cambia y qué es cada parte: `LEEME.md`, en esta carpeta.

## RF-REP-01 Ganancia real por prenda desde la primera venta

Ola: 1

**La regla.** La tienda ve cuánto ganó de verdad con cada prenda desde la
primera venta: lo cobrado menos el costo, los descuentos y los reversos. El
costo de cada línea se congela al vender, desde la primera venta; la pantalla
puede llegar después, dentro de la ola 1, sin perder un dato.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un polo de costo S/ 15 vendido a S/ 35 con 10 % de descuento, entonces la
  ganancia de esa prenda es S/ 16.50.
- Dado una prenda devuelta, entonces su ganancia sale del cálculo el día del
  reverso.
- Dado una prenda con «costo por completar», entonces su ganancia aparece como
  incompleta, nunca como ganancia total.
- Dado un costo corregido después de vender, entonces la línea vendida conserva
  su costo congelado y la ganancia muestra la corrección (RF-CAT-09).

## RF-REP-02 Reportes del día

Ola: 1

**La regla.** Los reportes del día muestran ventas, cobros por medio, caja,
reversos y lo que quedó pendiente.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado un vendedor, entonces solo ve los reportes de su turno.
- Dado el dueño, entonces ve el día de todas sus sedes en una sola pantalla.

## RF-REP-03 Exportar todo

Ola: 1

**La regla.** La exportación completa de los datos del negocio en hoja de
cálculo está siempre disponible.

**De fábrica.** Nada: es igual en toda tienda.

**Casos que cubre su prueba:**

- Dado el dueño, cuando pide exportar, entonces recibe un archivo con ventas,
  cobros, stock, movimientos, costos y caja, que se abre en Excel o en Google
  Sheets.
- Dado un negocio en cualquier plan, entonces también puede exportar. Nunca se
  cobra por sacar los datos propios.
