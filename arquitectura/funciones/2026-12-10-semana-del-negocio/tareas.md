# La semana del negocio: las tareas

Autor: DR
Fecha: 2026-12-11

Son siete solicitudes de código, una por una a `main`, y una más, aparte, para
T33, la hora de la sede. La primera, la del
dominio, no necesita nada de las olas 1 y 6 y puede empezar apenas esta solicitud
del plan esté unida. Desde la segunda hacen falta las piezas de «Lo que debe
existir antes» del plan: el libro de ajustes de RF-REG-01, la caja con su
fecha de jornada congelada, las ventas sin conexión, la sincronización y la
app. Si una no está, la tarea espera; no se construye un remedo.

Cada tarea empieza por su prueba, que nombra su código y su caso. Una prueba
que se escribe antes que su código entra marcada como falla esperada, y la
tarea que la cumple le quita la marca. Cada commit deja `pnpm verificar` y
`npm run verificar` en verde. Un commit ordena o cambia lo que hace, nunca
los dos. Los textos nuevos van al catálogo con su clave en la tarea que los
muestra.

Las migraciones van en `paquetes/base/migraciones-gestion/`, la base del ERP, salvo los
tres permisos de T17, que van en `migraciones-comun/`. Toda prueba de base usa
`baseMigrada("gestion")`. El plan dice en «En qué base vive» por qué, y qué espera a los
pasos 9 a 13 de `../../propuestas/bases-por-producto.md`: T33 entera, y una parte de T13
a T15, T20 y T32. Toda puerta nueva entra sola al barrido de aislamiento del ERP
(`salida-aislamiento-gestion.test.ts`), que trae la T18 de «La web arranca». Si esta
función llega antes, lo trae ella. (Cambio del 22-dic-2026.)

## Solicitud 1: el módulo y el dominio

- [x] T1 Crear el módulo `constancia` con la skill `modulo`: su carpeta, su
  registro vacío, su puerta pública y su página
  `arquitectura/modulos/constancia.md`, que dice de quién depende y que nadie lo usa. Cumple: RF-CST-02. Hecho
  cuando: la guardia de módulos acepta la carpeta y la tabla de
  `05-modulos.md`, y `pnpm verificar` pasa. (hecha por DR, 2026-12-11)
- [x] T2 Las pruebas del día en el dominio, sin reloj: los quince casos de
  RF-CST-02 del plan que no piden base (cuadrado, explicado, dos cajas, una
  caja de un día al otro con y sin ventas, la hora de corte, la llegada a
  tiempo, fuera de ventana, hora no creíble, 3 minutos de desfase, sin
  ventas) y los dos del día sin caja (con una venta, sin ventas). Necesita: T1. Cumple: RF-CST-02. Hecho cuando: corren y fallan
  como falla esperada. (hecha por DR, 2026-12-11)
- [x] T3 `evaluarDia` y `evaluarLlegada`, funciones puras que reciben los
  hechos del día (de la caja o, sin caja, la primera venta), las fechas con ventas, la hora de corte, la ventana y el
  desfase como datos. Necesita: T2. Cumple: RF-CST-02, RNF-CFG-01. Hecho
  cuando: las pruebas de T2 pasan sin marca y ningún valor de fábrica está
  escrito en el código. (hecha por DR, 2026-12-11)
- [x] T4 Las pruebas de la semana en el dominio: umbral con reserva y piso de
  1, feriado del país, feriado de la sede, día cerrado, domingo de campaña,
  alta a mitad de semana, semana corta que no se evalúa, «ya no se cumple»,
  total que no se retira, dos sedes con «9 de 12», y bajar el umbral a mitad
  de semana. Necesita: T1. Cumple: RF-CST-03. Hecho cuando: corren y fallan
  como falla esperada. (hecha por DR, 2026-12-11)
- [x] T5 `evaluarSemana` y `umbralDeLaSemana`, puras, con el calendario
  efectivo (días de atención día por día, neutros y extras) y el umbral
  vigente al último día de la semana. Necesita: T3, T4. Cumple: RF-CST-03,
  RNF-CFG-01. Hecho cuando: las pruebas de T4 pasan sin marca. (hecha por DR, 2026-12-11)
- [x] T6 `reconocimientosVisibles(negocio, persona)` y su prueba: el ajuste
  del negocio, el de la persona y la bandera que espera la constancia legal.
  Necesita: T1. Cumple: RF-CST-07, RF-CST-09. Hecho cuando: con la bandera
  puesta no se ve ningún reconocimiento, y apagar y prender no borra nada. (hecha por DR, 2026-12-11)
- [x] T7 Armar el resumen del cierre como función pura: lo cobrado frente al
  mismo día de la semana pasada, las ventas como dato, la meta si el rol la
  ve, lo que se acaba y la semana si se ven los reconocimientos. Con sus siete
  pruebas de RF-CST-01. Necesita: T5, T6. Cumple: RF-CST-01. Hecho cuando:
  las siete pasan, incluida «todavía no hay con qué comparar». (hecha por DR, 2026-12-11)

## Solicitud 2: la base

- [ ] T8 Las pruebas de base de RF-CST-02 y RF-CST-07 en PGlite, sobre la base de
  pruebas del ERP: el evento
  entregado dos veces, dos cierres a la vez de una sede, el cambio de hora con
  zona congelada, la venta sin conexión de un negocio sin caja que sube al
  día siguiente, y un negocio que no ve a otro. Necesita: T7. Cumple:
  RF-CST-02, RF-CST-07. Hecho cuando: corren y fallan como falla esperada.
- [ ] T9 El esquema `constancia` con su dueño, el ERP, en `DESTINOS` de
  `paquetes/base/destinos.ts`, su rol `coddvisor_puertas_constancia` en `ROLES` y en la
  versión del ERP de `nucleo.rol_de_puertas`, y los dos en la regla 6 de BD-15, en su
  propio commit. Después, la migración con `constancia.hecho_del_dia` y
  `constancia.dia_cerrado` (libros) y `constancia.feriado_de_sede`
  (negocio), preparadas con `nucleo.preparar_tabla`, con comentarios,
  índices que empiezan por `tenant_id` y sus políticas, con la skill
  `base-de-datos`. Necesita: T8. Cumple: RF-CST-02, RF-CST-03. Hecho cuando:
  las dieciocho reglas de la base pasan, un libro rechaza un `update`, y
  `herramientas/destinos-en-02.test.ts` y la prueba de la deriva entre las dos bases
  pasan.
- [ ] T10 En la misma serie, `constancia.jornada`, `constancia.semana_cumplida`
  y `constancia.total_de_sede`, con sus claves únicas. Necesita: T9. Cumple:
  RF-CST-02, RF-CST-03. Hecho cuando: una segunda semana cumplida igual no
  hace nada.
- [ ] T11 `nucleo.feriado`, con su dueño, el ERP, en `DESTINOS` y en la regla 6 de
  BD-15 (decisión 11), y los feriados del Perú con su norma y su vigencia, sembrados
  desde `paquetes/paises/pe/semillas-de-gestion.ts`; el día en que empieza la semana en
  `nucleo.parametro_legal`, desde `sembrarComunPeru`, si no lo trajo ya la T6 de
  «Gastos y compras». El rol de la constancia los lee. Necesita: T9. Cumple: RF-CST-03,
  RNF-CFG-01. Hecho cuando: la prueba del paquete lee los feriados del año y
  ninguno está escrito en el módulo.
- [ ] T12 Las reglas y los datos de la tabla del plan, declarados en
  `modulos/constancia/registro.ts` con su valor de fábrica y sus niveles, con
  la skill `personalizacion`. Menos la hora de la sede, que es T33. Necesita: T10. Cumple: RNF-CFG-01, RF-CST-02,
  RF-CST-03, RF-CST-07. Hecho cuando: el panel genérico de RF-REG-01 las
  lista y cambiar una no pide tocar código.

## Solicitud 3: recibir la caja y repasar

- [ ] T13 La puerta que recibe `tesoreria.turno_abierto.v1`,
  `tesoreria.turno_cerrado.v1` y, para un negocio sin caja,
  `ventas.venta_registrada.v1`, de la que anexa solo la primera venta de cada
  sede y día: anexa el hecho, decide la llegada y rehace la jornada bajo
  candado con `evaluarDia`. Necesita: T12. Cumple: RF-CST-02.
  Hecho cuando: las pruebas de T8 pasan sin marca.
- [ ] T14 Anexar la semana cumplida y actualizar el total en la misma
  transacción, y publicar `constancia.dia_completo.v1` y
  `constancia.semana_cumplida.v1`. Necesita: T13. Cumple: RF-CST-03. Hecho
  cuando: la prueba «7 cumplidas y una sin cumplir, el total sigue en 7»
  pasa en la base.
- [ ] T15 El barrido: turnos de más de un día cerrados en las últimas 72
  horas, la semana que terminó y la semana en curso después de un cambio de
  regla o un día cerrado. Que corra solo espera a la función de trabajos del ERP, del
  paso 11; aquí se construye y se prueba. Necesita: T14. Cumple: RF-CST-02,
  RF-CST-03. Hecho
  cuando: la prueba «el barrido corrido dos veces da lo mismo» pasa.
- [ ] T16 Las puertas de lectura `constancia.dias_del_periodo` y
  `constancia.semanas_cumplidas`, que usará la segunda parte. Necesita: T14.
  Cumple: RF-CST-03. Hecho cuando: su prueba lee el mismo día que la
  jornada.

## Solicitud 4: las rutas y los permisos

- [ ] T17 Los permisos `constancia.ver_semana`,
  `constancia.declarar_dia_cerrado` y `constancia.ver_detalle_por_persona`,
  como filas para cada rol, en `migraciones-comun/`, y las pruebas de ruta de RF-CST-07 (vendedor,
  encargado y contador sin nombres; el detalle apagado). Necesita: T16.
  Cumple: RF-CST-07. Hecho cuando: las pruebas fallan como falla esperada
  y los permisos están en la base.
- [ ] T18 `GET /api/negocio/constancia/semana`, `/calendario` y `/sedes`,
  con sus contratos versionados, con la skill `ruta-de-api`. Necesita: T17.
  Cumple: RF-CST-03, RF-CST-07. Hecho cuando: las pruebas de T17 de ver la
  semana pasan sin marca y ningún contrato que no sea del dueño lleva un
  nombre.
- [ ] T19 Declarar y retirar un día cerrado, con `op_id`: 201, 200 si ya se
  hizo, `fuera_de_plazo`, `caja_abierta_ese_dia` y la marca tardía.
  Necesita: T18. Cumple: RF-CST-03. Hecho cuando: los casos 4 a 7 de
  RF-CST-03 del plan pasan.
- [ ] T20 `GET /api/negocio/constancia/personas` y el ajuste que pide la
  confirmación al encender: días en que cada persona abrió y cerró una caja,
  sin ventas ni orden. Lo entrega una puerta propia de `constancia`, que en la base revisa
  el permiso y que el detalle esté encendido antes de pedir un solo nombre. Los nombres
  salen de la puerta de identidad que trae la T14 de «Gastos y compras». Una migración de
  `migraciones-gestion/` le da permiso al rol de la constancia y le suma recibir las
  cuentas que se buscan. Necesita: T18.
  Cumple: RF-CST-07. Hecho cuando: los casos 3, 4 y 5 de RF-CST-07 del plan pasan, y
  también «sin su nombre, dice «Alguien que ya no trabaja aquí»» y «con 51 integrantes,
  todos salen con su nombre».

## Solicitud 5: lo que baja al teléfono

- [ ] T21 Los Sync Streams de la jornada, los días cerrados, el total, los
  feriados de la sede y del país y la configuración efectiva, por sede y
  según el rol, con la skill `sin-conexion`, leídos solo de la base del ERP; la meta no
  baja al vendedor que no la ve. Necesita: T20. Cumple: RF-CST-02, RF-CST-03, RF-CST-07. Hecho
  cuando: la prueba «un negocio no ve a otro en el stream» y «la meta no baja
  al vendedor» pasan.
- [ ] T22 El día provisional en el teléfono, con las mismas funciones del
  dominio sobre lo que bajó y los turnos que todavía no suben; con dos cajas
  o más no da el día por completo. Necesita: T21. Cumple: RF-CST-02. Hecho
  cuando: su prueba muestra «Se confirma al conectarse» y no celebra.

## Solicitud 6: los componentes

- [ ] T23 `TarjetaDeCifra`, `ProgresoDeSemana` y `Celebracion`, para la web y
  la app, con su historia en claro y en oscuro, con las skills
  `sistema-de-diseno` y `design-taste-frontend`; la celebración respeta
  «reducir movimiento». Necesita: T22. Cumple: RNF-POR-03, RNF-USA-01. Hecho
  cuando: el revisor de pantallas los aprueba a 375 píxeles.
- [ ] T24 `CalendarioDelMes`, con cada estado con ícono y texto, nunca solo
  color. Necesita: T23. Cumple: RNF-POR-03, RNF-USA-01, RF-CST-03. Hecho
  cuando: su prueba de accesibilidad lee cada estado sin colores.
- [ ] T25 `SelectorDeDiasDeLaSemana`, `ListaDeFechas` e
  `InterruptorConConfirmacion`, para el panel de reglas. Necesita: T23.
  Cumple: RNF-POR-03, RF-CST-07. Hecho cuando: su historia muestra la
  confirmación al encender.

## Solicitud 7: las pantallas, los textos y el lanzamiento

- [ ] T26 Los textos de la función en el catálogo, con la skill `textos`, y
  la prueba que frena «racha», «perder», «puntos», «nivel» y «última
  oportunidad». Necesita: T25. Cumple: RNF-USA-01, RF-CST-03. Hecho cuando:
  la prueba pasa y cada texto trata de usted.
- [ ] T27 El resumen al cerrar la caja en la app y en la caja web, y en el
  resumen del día (RF-REP-07) de un negocio sin caja, con la skill
  `pantalla`. Necesita: T26. Cumple: RF-CST-01, RNF-POR-03. Hecho
  cuando: Maestro en Android y en iPhone y Playwright en la web muestran el
  resumen, y con los reconocimientos apagados sigue apareciendo sin la
  semana.
- [ ] T28 La semana de la sede, con el calendario del mes y el total, en la
  app y en la web. Necesita: T26. Cumple: RF-CST-03, RNF-POR-03. Hecho
  cuando: la prueba «la web y la app dicen lo mismo de la misma sede» pasa.
- [ ] T29 El dueño con todas sus sedes y un día con «Declarar cerrado», en la
  app y en la web. Necesita: T28. Cumple: RF-CST-03, RF-CST-07, RNF-POR-03.
  Hecho cuando: «9 de 12» se ve en las dos, y sin conexión la app pide
  conectarse para declarar.
- [ ] T30 Las reglas de la constancia en el panel genérico (la hora de la sede es T33) y
  el detalle por persona del dueño. Necesita: T29. Cumple: RF-CST-07, RNF-CFG-01. Hecho
  cuando: el vendedor y el contador no ven ningún nombre en ninguna pantalla,
  y el detalle aparece solo después de la confirmación.
- [ ] T31 La revisión adversaria de la función, con sus cuatro revisores y
  el verificador, y las correcciones que confirme. Necesita: T30. Cumple:
  RF-CST-02, RF-CST-07. Hecho cuando: el verificador no deja ningún hallazgo
  abierto.
- [ ] T32 La constancia de la revisión del abogado en `constancias.json`, y
  quitar la bandera de los reconocimientos solo con ella. Necesita: T31.
  Cumple: RF-CST-09. Hecho cuando: `pnpm verificar` muestra RF-CST-09 con
  su constancia y la función se ve en una tienda.

## Aparte: la hora de la sede

- [ ] T33 La hora de la sede en el panel del dueño, en su propia solicitud. Espera a los
  pasos 9 y 12: la ficha trae su historia con fecha y dice desde dónde se cambia. Necesita:
  T30. Cumple: RF-CST-02, RNF-CFG-01. Hecho cuando: la prueba «el cambio de hora rige desde
  el día siguiente y no vuelve a contar los días pasados» pasa con una ficha que lo trae.
