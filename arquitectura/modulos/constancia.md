# Módulo `constancia`: la constancia de registrar

Estado: **nace con su dominio** (11-dic-2026). La función y sus decisiones
están en `../funciones/2026-12-10-semana-del-negocio/` (especificación, plan y
tareas) y en `../requerimientos/RF-CST.md`. La segunda parte,
`../funciones/2026-12-11-primeros-pasos-y-avisos/`, vive en este mismo módulo.

## Qué resuelve

- **El día completo de cada sede** (RF-CST-02). Con caja, cada caja que se
  abrió se cerró y cada diferencia fuera de la tolerancia tiene su
  explicación. Sin caja (RF-CAJ-07), se registró al menos una venta.
- **La semana de cada sede** (RF-CST-03). «4 de 6 esta semana», con días de
  reserva, días neutros y semanas cumplidas que solo crecen.
- **Quién ve los reconocimientos** (RF-CST-07 y RF-CST-09).
- **Armar el resumen** que se ve al cerrar la caja o en el resumen del día
  (RF-CST-01), con lo que entregan las puertas de los demás módulos.

## De quién depende y quién depende de él

Usa a `nucleo`, `configuracion`, `identidad`, `tesoreria` y `ventas`, como
dice la tabla de `../bases/05-modulos.md`. A ventas solo la lee. Nadie usa a
`constancia`: tesorería y ventas le avisan con sus eventos, sin saber que
existe.

Hoy solo existe el `dominio`: reglas puras, sin reloj, sin red y sin base,
que corren igual en el servidor, la web y el teléfono. Las tablas, las rutas
y los streams llegan con las solicitudes 2 a 5 de las tareas, cuando existan
la caja y las ventas del monorepo nuevo.

## El dominio

| Función | Qué decide | Cumple |
|---|---|---|
| `evaluarLlegada` | Si un hecho que sube tarde cuenta: `a_tiempo`, `repara`, `fuera_de_ventana` o `hora_no_creible` | RF-CST-02 |
| `evaluarDia` | Si el día de una sede está completo, pendiente o sin jornada, si quedó cuadrado y si cuenta por arrastre | RF-CST-02 |
| `fechaDeLaVenta` | A qué jornada pertenece una venta de una caja que pasa de un día al siguiente, con la hora de corte | RF-CST-02 |
| `evaluarSemana` y `umbralDeLaSemana` | Días de atención, días neutros, umbral, si se evalúa y cómo va la semana | RF-CST-03 |
| `valorVigente` y `diasDeLaSemana` | El valor de una regla a una fecha y los siete días de una semana | RF-CST-03 |
| `proporcionDelNegocio` | «9 de 12» entre todas las sedes | RF-CST-03 |
| `reconocimientosVisibles` | Si una persona ve la semana y los reconocimientos | RF-CST-07, RF-CST-09 |
| `armarResumen` | Las partes del resumen, según el rol y los reconocimientos | RF-CST-01 |

Toda fecha es local de la sede, `AAAA-MM-DD`. Todo instante es en
milisegundos desde 1970, y la diferencia de la sede con UTC llega como dato:
así el dominio cuenta con aritmética y no depende de lo que sepa el teléfono
de zonas horarias. Ningún valor de fábrica vive en el dominio: la hora de
corte, la ventana, el desfase tolerado, la reserva y el mínimo de días llegan
como datos.

## Lo que registra

`registro.ts`: el espacio de textos `constancia`. Los ajustes, los permisos,
los eventos y los streams llegan con las tareas que los usan (T12, T14, T17 y
T21).
