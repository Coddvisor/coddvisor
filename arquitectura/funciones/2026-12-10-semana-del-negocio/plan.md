# La semana del negocio: el plan

Autor: DR
Fecha: 2026-12-11
Aprobó: DR, 2026-12-11

La especificación: `especificacion.md`, en esta carpeta. Los requerimientos:
`../../requerimientos/RF-CST.md` (RF-CST-01, 02, 03, 07 y 09). La segunda
parte, `../2026-12-11-primeros-pasos-y-avisos/`, se planea después y vive en
el mismo módulo: este plan le deja el día y la semana listos para leer.

Lo que encontró el recorrido del código antes de planear:

1. En el monorepo nuevo no existen todavía la caja (tesorería), las ventas,
   la app (`aplicaciones/movil`), la web de oficina ni la sincronización
   (`paquetes/sincronizacion`). Son de las olas 1 y 6. Hoy hay `modulos/identidad`
   y `modulos/empleo`, y los paquetes `base`, `nucleo`, `paises`, `textos`,
   `tokens` y `ui-*`.
2. La sede ya existe: `nucleo.establecimiento`, con su `zona_horaria`
   (`paquetes/base/migraciones/20261207130000_cuentas_y_negocio.sql:185-209`).
   La zona no tiene historia con fecha.
3. Los permisos por sede ya existen: `identidad.exigir_permiso` y
   `tiene_permiso(permiso, local)` con `solo_su_local`
   (`20261208100000_empleo_avisos.sql:34-48`).
4. No hay todavía el libro de ajustes en cascada de RF-REG-01 (ola 0): hoy
   solo están `configuracion.derecho` e `identidad.regla`, catálogos sin
   niveles. Tampoco hay feriados ni día de inicio de la semana en
   `paquetes/paises/pe/semillas.ts`.
5. `05-modulos.md` decía «Nadie usa a ventas». Esta solicitud la cambia (ver
   la decisión 1).
6. RF-REP-04 y RF-REP-05 (el día en una cifra y la meta del mes), que usa el
   resumen, no tienen todavía módulo dueño en la tabla de `05-modulos.md`.
7. Al traer `main` el 11-dic-2026: la caja viene apagada de fábrica desde el
   10-dic-2026 (RF-CAJ-07), y la ola 1 se partió en dos, la 1 («Vender sin
   complicarse») y la 6 («Vender todo el día»). Un negocio sin caja no abre
   ni cierra: su día cuenta si registró al menos una venta (decisión 10).

Por eso esta función se construye en la ola 3, cuando las olas 1 y 6 ya
estén. Lo que este plan les pide va en «Lo que debe existir antes».

## En qué base vive

La constancia es del ERP y vive en su base, `coddvisor-gestion`, junto a la caja y las
ventas que la alimentan. Las sedes, las personas y sus accesos nacen en la otra, la
pública `coddvisor-talento-comunidad`, que es el registro de las cuentas. El ERP
trabaja con una copia numerada de cada negocio, la ficha
(`../../propuestas/bases-por-producto.md`). (Cambio del 22-dic-2026: antes este plan
suponía una sola base, y el esquema `constancia` no tenía dueño.)

| Qué | Base | Carpeta de `paquetes/base/` |
|---|---|---|
| El esquema `constancia`, con `hecho_del_dia`, `dia_cerrado`, `feriado_de_sede`, `jornada`, `semana_cumplida` y `total_de_sede`, sus puertas y, si hiciera falta, `constancia.regla` (B, C, E, F, G y H) | La del ERP | `migraciones-gestion/`. El esquema se suma a `DESTINOS` de `paquetes/base/destinos.ts`, como del ERP, y a la regla 6 de BD-15 (`../../bases/02-base-de-datos.md`), en la solicitud que lo crea (T9) |
| `nucleo.rol_de_puertas` con el rol de la constancia, `coddvisor_puertas_constancia` | La del ERP. Cada base tiene la suya (BD-14) | `migraciones-gestion/`, nunca una común. El rol se suma a `ROLES` de `destinos.ts`, como del ERP, y a la regla 6 |
| Lo que ese rol necesita leer. De la sede: negocio, id, empresa, zona y estado. De la empresa: negocio, id, país y estado. Enteras: `nucleo.feriado` y `nucleo.parametro_legal`, con permiso para ejecutar `nucleo.parametro_vigente`, que corre como quien la llama | La del ERP: el rol existe solo ahí | `migraciones-gestion/`, columna por columna: la dirección, el RUC y la razón social no los lee |
| `nucleo.feriado` (F) | La del ERP (decisión 11) | `migraciones-gestion/`. El esquema `nucleo` es de las cuentas: la tabla se suma con su nombre a `DESTINOS`, como del ERP, y a la regla 6 |
| Los feriados del Perú (F) | La del ERP | Semilla: `paquetes/paises/pe/semillas-de-gestion.ts`, nunca una migración |
| El día en que empieza la semana | Las dos: es un parámetro del país (`nucleo.parametro_legal`) | Semilla: `sembrarComunPeru`, en `paquetes/paises/pe/semillas.ts`. Lo trae también la T6 de «Gastos y compras»: quien llegue primero |
| Los tres permisos (K) | Las dos: el registro los lee para dar accesos | `migraciones-comun/`. Escritos en `migraciones-gestion/` son una falta |
| Los nombres del detalle por persona (T20) | La del ERP, desde la copia que trae la ficha | Los da la puerta de identidad que trae la T14 de «Gastos y compras». Aquí se le da permiso al rol de la constancia y se le suma recibir las cuentas que se buscan, para que su tope de 50 no deje a nadie sin nombre. Todo en `migraciones-gestion/` |
| La hora de la sede, con su historia | El registro: la sede nace ahí, y Talento también la usa | Ningún plan la crea todavía. Es una tabla de las cuentas y llega al ERP con la ficha: la nombra el paso 9 y la crea el paso 12. Hoy nada cambia la hora de una sede ya creada |

**Nada de lo que escribe este plan se parte en dos.** El cierre de la caja, su evento, la
cola que lo lleva (cada base tiene la suya), el hecho, la jornada y la semana cumplida
viven en la del ERP: T13 y T14 siguen siendo una transacción cada una. El alta de una
sede es su primera venta o su primera caja, que también están ahí.

**Lo que llega de la otra base llega con un plazo**, el de la ficha: una sede nueva, un
nombre o un permiso (valor de trabajo, como máximo 5 minutos). Quitar un acceso desde el
ERP vale desde el pedido siguiente. Quitarlo desde Talento espera a la ficha, y con el
registro caído, a que vuelva: para no esperar, se quita desde el ERP. Un cambio de hora
rige desde el día siguiente al que llega al ERP, para no partir un día en dos.

**Qué espera.** Todo se construye y se prueba con la base de pruebas del ERP,
`baseMigrada("gestion")`, cuando estén la caja y las ventas. Por las dos bases esperan
solo estas partes:

- **La hora de la sede en el panel (T33), a los pasos 9 y 12.** El original vive en el
  registro, y hoy ningún camino lleva un cambio del ERP hacia allá, salvo el corte de un
  acceso. La especificación de la ficha dice desde dónde se cambia. Tiene su propia tarea
  para no frenar a las demás.
- **Ver de verdad los nombres en el detalle por persona (T20), al paso 12.** La puerta se
  construye y se prueba antes. El detalle muestra días pasados, también de quien ya no
  trabaja ahí o pidió que lo olviden. Si su nombre no está, dice «Alguien que ya no
  trabaja aquí». Se recomienda a la ficha que ese nombre no viaje.
- **Que los eventos se entreguen solos (T13 y T14) y el barrido corra solo (T15), al paso
  11**, que crea la función de trabajos del ERP con su reloj. Construirlos y probarlos no
  espera.
- **Las rutas (T17 a T20)** se prueban sobre la base del ERP, donde ya corren las pruebas
  del servidor del sistema (solicitud 690, 23-dic-2026).
- Llegar a una base real espera al paso 11. Que se vea en una tienda (T32), también a los
  pasos 10, 12 y 13.

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | El módulo `constancia`: su página, su registro, su puerta pública y su fila en la tabla de módulos (ya en esta solicitud) | `modulos/constancia/`, `arquitectura/modulos/constancia.md`, `arquitectura/bases/05-modulos.md` | RF-CST-02, RF-CST-03 |
| B | El libro de hechos del día: cada apertura y cada cierre que recibe de tesorería y, sin caja, la primera venta de cada sede en el día, con la hora del equipo, la hora de llegada, la fecha de jornada congelada y cómo llegó (`a_tiempo`, `repara`, `fuera_de_ventana`, `hora_no_creible`) | `constancia.hecho_del_dia` (libro), migración nueva | RF-CST-02 |
| C | El día de cada sede, rehecho entero desde el libro bajo candado: completo o pendiente, cuadrado o no, por arrastre | `constancia.jornada` (custodia), migración nueva | RF-CST-02 |
| D | Las funciones puras del día y la semana: `evaluarDia`, `evaluarSemana`, el umbral, los días neutros, la hora de corte, la llegada tardía y el día sin caja. Corren igual en el servidor, la web y el teléfono | `modulos/constancia/dominio/` | RF-CST-02, RF-CST-03 |
| E | Los días cerrados que declara el dueño y su retiro, con la marca de los tardíos | `constancia.dia_cerrado` (libro), migración nueva | RF-CST-03 |
| F | Los feriados del país, con su norma y su vigencia, y los feriados regionales de cada sede | `nucleo.feriado` (catálogo de la base del ERP, lo siembra `paquetes/paises/pe/semillas-de-gestion.ts`), `constancia.feriado_de_sede` (negocio) | RF-CST-03, RNF-CFG-01 |
| G | Las semanas cumplidas, que solo crecen, y su total por sede | `constancia.semana_cumplida` (libro), `constancia.total_de_sede` (custodia) | RF-CST-03, RF-CST-07 |
| H | Las reglas del panel y los datos de Coddvisor, cada uno con su valor de fábrica (tabla de abajo) | `modulos/constancia/registro.ts`, libro de ajustes de RF-REG-01 | RNF-CFG-01, RF-CST-02, RF-CST-03, RF-CST-07 |
| I | El trabajo de barrido: turnos de más de un día, la semana que terminó y la semana en curso después de un cambio de regla o un día cerrado | `modulos/constancia/servidor/trabajos.ts` | RF-CST-02, RF-CST-03 |
| J | Las rutas: la semana de una sede, el calendario del mes, todas las sedes, declarar y retirar un día cerrado, el detalle por persona | `modulos/constancia/servidor/rutas.ts`, `modulos/constancia/contratos/` | RF-CST-03, RF-CST-07 |
| K | Los permisos `constancia.ver_semana`, `constancia.declarar_dia_cerrado` y `constancia.ver_detalle_por_persona`, como filas | `identidad.permiso`, `identidad.permiso_de_rol` | RF-CST-07 |
| L | Lo que baja al teléfono: el día, los días cerrados, el total, los feriados y la configuración efectiva, por sede y según el rol | Sync Streams en `paquetes/sincronizacion` | RF-CST-02, RF-CST-03, RF-CST-07 |
| M | El resumen al cerrar la caja, o en el resumen del día (RF-REP-07) si el negocio no lleva la caja: lo arma la pantalla con la puerta de cada módulo, y funciona sin conexión | `aplicaciones/movil`, la caja de `aplicaciones/web` | RF-CST-01, RNF-POR-03 |
| N | Las pantallas: la semana de la sede con su calendario y su total, el dueño con todas sus sedes, un día con «Declarar cerrado», el detalle por persona y las reglas en el panel genérico | `aplicaciones/movil`, `aplicaciones/web` | RF-CST-01, RF-CST-03, RF-CST-07, RNF-POR-03 |
| O | Los componentes que faltan en el catálogo: `TarjetaDeCifra`, `CalendarioDelMes`, `ProgresoDeSemana`, `Celebracion`, `SelectorDeDiasDeLaSemana`, `ListaDeFechas` e `InterruptorConConfirmacion`, para la web y la app | `paquetes/ui-web`, `paquetes/ui-movil` | RNF-POR-03, RNF-USA-01 |
| P | Los textos, por clave, con trato de usted y sin «racha», «perder», «puntos» ni «nivel»; una prueba los revisa | `paquetes/textos`, catálogo de `constancia` | RNF-USA-01, RF-CST-03 |
| Q | Quién ve los reconocimientos lo dice una sola función, con una bandera que no se retira sin la constancia legal | `reconocimientosVisibles(negocio, persona)` en `modulos/constancia` | RF-CST-07, RF-CST-09 |
| R | La constancia de la revisión del abogado | `constancias.json` | RF-CST-09 |

### Las reglas y los datos

| Clave | De fábrica | Niveles | Quién la cambia |
|---|---|---|---|
| `constancia.dias_de_atencion` | Lunes a sábado | sistema, rubro, negocio, sede | El dueño |
| `constancia.dias_de_reserva` (el panel la muestra como «días para cumplir la semana») | 1; el umbral es el mayor entre 1 y los días que atiende menos la reserva | sistema, rubro, negocio, sede | El dueño |
| `constancia.hora_de_corte` | 5:00 | sistema, rubro, sede | El dueño |
| La hora de la sede, con historia y vigencia desde el día siguiente. Vive en el registro, y su fila del panel es T33 («En qué base vive») | La del país | sede | El dueño |
| Feriados regionales (`constancia.feriado_de_sede`) | Ninguno | sede | El dueño |
| Días cerrados (`constancia.dia_cerrado`) | Ninguno | sede | El dueño |
| `constancia.reconocimientos` | Encendidos | negocio | El dueño |
| `constancia.ocultar_reconocimientos` | No | persona | Cada persona |
| `constancia.detalle_por_persona` | Apagado; encenderlo pide confirmar y la confirmación queda en el libro | negocio | El dueño |
| `constancia.dias_minimos_para_evaluar` | 3 | sistema, país | Coddvisor |
| `constancia.horas_de_reparacion` | El mismo valor de RNF-DIS-01 (72), leído de ahí | sistema, país | Coddvisor |
| `constancia.minutos_de_desfase_tolerado` | 5 | sistema, país | Coddvisor |
| `constancia.dias_para_declarar_cerrado_despues` | 1 | sistema, país | Coddvisor |
| El día en que empieza la semana | El del país, en `nucleo.parametro_legal` (de RF-REP-04) | país | Coddvisor |

No se vuelven datos, porque son la medida misma y configurarlas invitaría a
esconder una diferencia: qué hace completo un día (cierre con explicación, sin
exigir que cuadre), que un día con jornada gane sobre un día neutro, la regla
de la llegada tardía, que no haya contador de semanas seguidas ni puestos ni
puntos, y las palabras prohibidas.

### Lo que debe existir antes

De la ola 0:

- El libro de ajustes en cascada de RF-REG-01, con niveles solo para
  Coddvisor, ajustes por persona y confirmación al encender. Si no los trae,
  los datos de Coddvisor van en un catálogo `constancia.regla` con la forma de
  `identidad.regla` (`20261212090000_integrantes.sql:70-84`).
- La plantilla de rubro, que trae los días de atención de fábrica.

De las olas 1 y 6, con un pedido a su diseño (decisiones 3 y 10):

- Tesorería con turno, cierre, tolerancia y explicación (RF-CAJ-02 y
  RF-CAJ-04). El turno guarda al abrirse su `fecha_jornada` y su
  `zona_horaria`, y sus eventos `tesoreria.turno_abierto.v1` y
  `tesoreria.turno_cerrado.v1` llevan la hora del equipo y la de llegada. La
  puerta `tesoreria.hubo_turno_en_la_jornada(sede, fecha)`.
- La bandeja de salida de eventos entre módulos, dentro de la misma
  transacción del cierre, con la puerta que abre el negocio de un evento sin una
  persona. Hoy solo existe la del portero, que la pide.
- Ventas sin conexión (RF-VEN-09) y la puerta
  `ventas.fechas_con_ventas_del_turno(turno_id, hora_de_corte)`.
- La venta sin turno de un negocio sin caja (RF-CAJ-07) guarda su fecha local
  y su zona al registrarse, y el evento `ventas.venta_registrada.v1` lleva la
  sede, esa fecha, la hora del equipo y la de llegada.
- Varias cajas por sede (RF-CAJ-05), que es de las olas 1 y 6.
- `paquetes/sincronizacion`, `aplicaciones/movil` y la caja web; el `op_id`
  en las tablas (`02-base-de-datos.md`).
- La puerta de identidad con los nombres de los integrantes (T14 de «Gastos y compras»).
- RF-REP-04, RF-REP-05 y RF-CAT-11, con un módulo dueño de los reportes en la
  tabla de `05-modulos.md`.

## Decisiones

1. **Un módulo nuevo, `constancia`.** (Aprobó DR, 2026-12-11.)
   - Se decidió: un módulo encima de tesorería y ventas, dueño del día, los
     días cerrados, los feriados de la sede y la semana. La segunda parte
     vive ahí. La fila entra a `05-modulos.md` en esta solicitud, y la frase
     cambia a «solo `constancia` usa a ventas, para leer».
   - Se descartó: ponerlo en tesorería (no puede leer ventas, y la caja
     crece con algo que no es caja) o en un módulo de reportes (mezcla
     lecturas de otros módulos con libros propios). También se descartó que
     ventas avise a tesorería de cada venta: una venta al fiado no deja
     movimiento de caja.
   - Se rompe si: tesorería o ventas llaman a `constancia` (se forma un
     círculo y la guardia frena), o si otro módulo empieza a leer sus tablas
     en vez de su puerta.
2. **El día se guarda: un libro de hechos y una proyección rehecha.**
   (Aprobó DR, 2026-12-11.)
   - Se decidió: `hecho_del_dia` solo se anexa y nunca se edita; `jornada`
     se rehace entera desde el libro, bajo un candado por negocio, sede y
     fecha. La reparación de 72 horas se decide una vez, al llegar el hecho,
     y queda escrita en `llegada`. El teléfono recibe filas ya calculadas.
   - Se descartó: calcularlo al vuelo desde los turnos (el total se encarece
     con los años, hace falta la historia de cada regla y cada vista lee otro
     módulo) y un libro de días completos con reversos (más complejo, y nada
     pide reversos).
   - Se rompe si: alguien suma o resta de a uno en vez de rehacer el día
     (dos cierres a la vez pierden un cambio), o tesorería deja de mandar la
     fecha de jornada congelada.
3. **La fecha de la jornada la fija el turno, al abrirse.** (Aprobó DR,
   2026-12-11.)
   - Se decidió: tesorería guarda en el turno su `fecha_jornada` y su
     `zona_horaria`, y la zona de la sede pasa a tener historia con fecha.
     La caja, los reportes y la constancia usan la misma fecha. Es un pedido
     al diseño de la ola 1. (Cambio del 22-dic-2026, FA: a la ola 1 le toca lo
     del turno. La historia de la zona es del registro: la nombra el paso 9 y
     la crea el paso 12, «En qué base vive».)
   - Se descartó: que solo `constancia` la fije al recibir (los reportes y la
     constancia podrían no coincidir en el día de una venta) y que cada
     módulo la calcule (caro y fácil de equivocar).
   - Se rompe si: la ola 1 se construye sin la fecha congelada; los libros no
     se corrigen hacia atrás (`02-base-de-datos.md`), así que agregarla
     después deja turnos viejos sin ella.
4. **La hora de corte.** (Aprobó DR, 2026-12-11.)
   - Se decidió: en una caja que pasa de un día al siguiente, lo vendido antes
     de la hora de corte de la sede (5:00 de fábrica, en el panel) es de la
     jornada anterior. La apertura sigue siendo del día en que se abrió: una
     panadería que abre a las 4:00 no se corre al día anterior.
   - Se descartó: dejar la regla literal (un bar que vende a las 0:30 juntaría
     dos días).
   - Se rompe si: la hora de corte se aplica también a la apertura.
5. **La llegada tardía.** (Aprobó DR, 2026-12-11.)
   - Se decidió: las 72 horas corren desde el fin del día de la jornada; la
     hora del equipo vale si cae dentro de la jornada y no pasa en más de 5
     minutos a la hora de llegada. Los dos valores son datos de Coddvisor.
   - Se descartó: contar desde la hora del equipo (un reloj atrasado alarga
     la ventana) y no tolerar ningún desfase (un teléfono adelantado pierde el
     día que cerró justo después de la medianoche).
   - Se rompe si: la ventana se toma de un valor distinto al de RNF-DIS-01 y
     los dos se separan.
6. **La semana no se guarda; la semana cumplida, sí.**
   - Se decidió: la semana se calcula en el `dominio` con a lo más 7 filas de
     `jornada`, el calendario efectivo y el umbral vigente. Solo se anexa
     `semana_cumplida` cuando llega a su umbral, con `on conflict do
     nothing`, y no se retira. El umbral que rige es el vigente el último día
     de la semana, u hoy si está en curso; los días de atención se toman día
     por día.
   - Se descartó: guardar cada semana (repite lo que ya dice `jornada`).
   - Se rompe si: bajar el umbral recalcula semanas pasadas y las da por
     cumplidas.
7. **Lo que decide el servidor y lo que muestra el teléfono.**
   - Se decidió: el teléfono calcula sin red el resumen y un día provisional,
     con las mismas funciones del `dominio`, y lo dice en palabras («Se
     confirma al conectarse»). Con dos cajas o más en la sede no da el día por
     completo. Si el día cuenta, la reparación, la semana cumplida y los días
     cerrados los decide solo el servidor. Declarar un día cerrado pide
     conexión.
   - Se descartó: dejar que el teléfono decida (no ve las otras cajas).
   - Se rompe si: el teléfono celebra una semana que el servidor no confirma.
8. **El resumen no tiene dueño propio.**
   - Se decidió: lo arma la pantalla con la puerta de cada módulo (tesorería,
     ventas, reportes, inventario y `constancia`).
   - Se descartó: un módulo del resumen, que tendría que usar a todos.
   - Se rompe si: el resumen empieza a guardar cifras propias.
9. **El alta de una sede, el detalle por persona y los días cerrados.**
   (Aprobó DR, 2026-12-11.)
   - Se decidió: el alta es el día de la primera venta o de la primera caja
     de la sede (`total_de_sede.fecha_de_alta`). El detalle por persona
     muestra los días en que cada persona abrió y cerró una caja y sus cierres con diferencia explicada, nunca sus ventas
     ni un orden. Un día cerrado se retira en el mismo plazo en que se
     declara.
   - Se descartó: la fecha de creación de la sede (un negocio que nace en
     Talento tendría semanas vacías) y mostrar ventas por persona (abre la
     puerta a comparar vendedores).
   - Se rompe si: el detalle por persona aparece con el ajuste apagado o
     para otro rol que no sea el dueño.
10. **El día de un negocio sin caja.** (Aprobó DR, 2026-12-11.)
    - Se decidió: sin caja (RF-CAJ-07, apagada de fábrica), un día cuenta si
      se registró al menos una venta ese día en la hora de la sede.
      `constancia` escucha `ventas.venta_registrada.v1` y anexa solo la primera venta de
      cada sede y día (clave única; las demás no hacen nada). La llegada tardía
      sigue la decisión 5. Si la caja se prende o se apaga a mitad del día,
      vale cualquiera de las dos reglas. El resumen se ve en el resumen del
      día (RF-REP-07), y los pasos y el aviso de la caja no aparecen.
    - Se descartó: un botón «Terminé de registrar hoy» (un paso nuevo que la
      caja apagada quiso quitar) y dejar la función solo para quien lleva la
      caja (la mayoría de los negocios se quedaría sin ella).
    - Se rompe si: una venta anulada después deja el día en duda; no lo
      retira, igual que un hito, y lo mide RF-CST-08.
11. **Los feriados del país viven solo en la base del ERP.** (Cambio del
    22-dic-2026, FA.)
    - Se decidió: `nucleo.feriado` sigue siendo el catálogo del país, y en la lista de
      dueños es del ERP. Hoy solo lo lee la constancia.
    - Se descartó: hacerlo común, como `nucleo.parametro_legal`. La base de las cuentas
      tendría una tabla que nadie lee ahí, y cada cambio suyo pasaría por la base
      abierta al público. Tampoco se muda a `constancia`: la planilla y los
      vencimientos también lo van a necesitar, y ningún módulo lee las tablas de otro.
    - Se rompe si: Talento tiene que contar días hábiles, por ejemplo para un plazo
      legal. Ahí pasa a ser común, con su cambio en la lista. No hay datos que mudar,
      porque sus filas salen de la semilla del país.

## Pruebas

Las capas: D, el `dominio` con vitest y sin reloj; B, la base con PGlite; S,
la ruta; M y W, Maestro en la app y Playwright en la web (RNF-POR-03 pide las
dos). Cada prueba nombra su código y su caso.

**RF-CST-02, el día** (D, y B donde se dice):

1. Abierta a las 9:00, cerrada a las 20:00, S/ 539.70 de S/ 540: cuenta y
   queda cuadrado.
2. S/ 520 de S/ 540 con explicación: cuenta y no queda cuadrado.
3. Dos cajas el martes y una sin cerrar: el martes no cuenta.
4. Abierta el sábado a las 18:00 y cerrada el domingo a la 1:00: cuenta el
   sábado; el domingo, sin jornada.
5. Abierta el lunes, con ventas el martes y cerrada el martes a las 20:00:
   cuentan los dos.
6. Abierta el lunes y cerrada el martes a las 10:00 sin ventas el martes:
   cuenta el lunes.
7. Venta a las 0:30 y cierre a la 1:00: cuenta solo el sábado (hora de corte).
8. El encargado cierra la caja del cajero: el cierre queda a su nombre y el
   día cuenta (B, con el evento).
9. Cierre sin conexión del lunes que sube el martes: cuenta el lunes (B).
10. Cierre que sube cuatro días después: `fuera_de_ventana`, el día no cambia.
11. Hora del equipo 20 minutos después de la llegada: `hora_no_creible`, no
    repara.
12. Hora del equipo 3 minutos después de la llegada: repara.
13. El mismo cierre subido dos veces cuenta una vez: en la ruta de tesorería y
    con el evento entregado dos veces a `constancia` (B).
14. Abierta y cerrada sin ventas: cuenta.
15. La hora de la sede cambia el miércoles: el lunes y el martes no cambian (B).
16. Sin caja y una venta el jueves: el jueves cuenta.
17. Sin caja y un jueves sin ventas: el jueves queda sin jornada.
18. Sin caja, una venta sin conexión del lunes que sube el martes: cuenta el
    lunes (B, con el evento de ventas).

**RF-CST-03, la semana** (D, y S donde se dice):

1. Lunes a sábado con 5 días completos: se cumple con un día de reserva.
2. Feriado el jueves: 5 días de atención y umbral 4.
3. Domingo de campaña: suma.
4. El dueño declara cerrado el miércoles el jueves: no resta y queda marcado
   tardío (S).
5. Declarar un día de hace una semana: `fuera_de_plazo` (S).
6. Declarar un día con caja abierta: `caja_abierta_ese_dia` (S).
7. Retirar un día cerrado dentro del plazo: vuelve a contar como día de
   atención (S).
8. Declarar un día cerrado sin conexión: la app lo pide con conexión (M).
9. Alta un viernes: 2 días, la semana no se evalúa. Alta un jueves: 3 días,
   se evalúa con umbral 2.
10. Feriado regional de una sede de provincia que no toca a la de Lima.
11. 2 completos el viernes con umbral 5: lo dice sin reproche y recuerda
    cuándo empieza otra.
12. 7 cumplidas y una sin cumplir: el total sigue en 7 y no hay contador.
13. 5 y 4 de 6 en dos sedes: «9 de 12».
14. Con «reducir movimiento» se celebra sin animación (M y W).
15. La web y la app dicen lo mismo de la misma sede con los mismos datos
    (M y W).

**RF-CST-07, quién ve qué** (S, y M y W):

1. El vendedor ve «4 de 6» de su sede y ningún nombre.
2. El contador ve la semana y el calendario de cada sede, sin nombres.
3. Con el detalle apagado, ni el dueño ve la constancia por persona.
4. Encender el detalle pide la confirmación antes de mostrarlo.
5. Con el detalle encendido, el dueño ve los días en que cada persona abrió y
   cerró una caja, sin sus ventas ni un orden.
6. Apagar los reconocimientos un mes y prenderlos: el total incluye ese mes.
7. Un negocio no ve los datos de otro: en la base, con la política (B), y en
   el stream, con PowerSync.

**RF-CST-01, el resumen** (D para armarlo, M y W para la pantalla):

1. S/ 1,284.50 cobrados y 23 ventas contra 19: «4 más que el martes pasado».
2. Sin meta, la meta no aparece.
3. El martes pasado sin caja: dice que todavía no hay con qué comparar, nunca
   un porcentaje.
4. Con los reconocimientos apagados aparece el resumen, sin la semana.
5. El vendedor ve solo lo suyo.
6. El vendedor no ve la meta salvo que el dueño lo permita, y la meta no baja
   a su teléfono.
7. Sin caja, el resumen del día muestra lo cobrado con su comparación y la
   semana de la sede (M y W).

**Pruebas que no son un caso de RF-CST, pero hacen falta:**

- Dos cierres a la vez de la misma sede dejan una sola jornada correcta (B).
- Bajar el umbral a mitad de semana no cumple semanas pasadas; lo ya cumplido
  no se retira.
- Una apertura sin red que llega tarde a un día declarado cerrado: el día
  cuenta como completo.
- El barrido corrido dos veces da el mismo resultado.
- Ningún texto de `constancia` dice «racha», «perder», «puntos», «nivel» ni
  «última oportunidad» (RNF-USA-01).
- Ningún valor de la tabla de reglas está escrito en el código (RNF-CFG-01).

**RF-CST-09** no es una prueba: es una constancia en `constancias.json`, y la
bandera de los reconocimientos no se retira sin ella.

## Riesgos

- **Dos cajas o dos teléfonos a la vez.** El día se rehace bajo
  `select ... for update` sobre su jornada, nunca sumando de a uno. Los hechos
  y las semanas cumplidas tienen clave única: un evento repetido no hace nada.
  Dos teléfonos sobre una misma caja los resuelve tesorería (RF-CAJ-02):
  `constancia` solo ve los turnos que tesorería aceptó.
- **Sin internet.** El teléfono muestra el día como provisional, y no lo da
  por completo si la sede tiene otras cajas. Si una venta rechazada traba la
  cola delante del cierre, la ventana de 72 horas lo absorbe y la app muestra
  «hay operaciones sin subir». Pasadas las 72 horas, el día queda marcado con
  un texto sin reproche. No se pierde ningún cierre: se guarda igual.
- **Un servicio caído.** Si se cae el barrido, la entrega del evento
  rehace el día igual; el barrido solo alcanza lo que el evento no ve. Si se
  cae PowerSync, la web sigue leyendo del servidor.
- **Cambio de hora.** Cada turno guarda su zona y su fecha, y el cambio rige
  desde el día siguiente. Para un país con horario de verano, la
  configuración efectiva lleva los desfases de los próximos días, así el
  `dominio` cuenta con aritmética y no depende de lo que sepa el teléfono de
  zonas horarias. Se comprueba en el aparato de referencia de gama baja.
- **Cambio de umbral a mitad de semana.** Rige el vigente el último día de la
  semana; lo cumplido no se retira.
- **Una persona que nunca usó un sistema.** «4 de 6» va con su frase. El
  calendario no depende del color: cada estado lleva ícono y texto. Declarar
  un día cerrado está a dos toques del día. Cada error dice qué pasó y qué
  hacer. Los textos pasan por la skill `textos`.
- **Escala.** Con cien mil negocios y 1,5 sedes, son unos 55 millones de filas
  de `jornada` al año y el doble de hechos. Los índices por negocio, sede y
  fecha alcanzan; la partición por fecha queda para cuando haga falta. El
  barrido toca solo las sedes con actividad. Un dueño con 50 sedes cabe en
  pocos buckets de PowerSync. Sin caja, cada venta trae su evento, pero solo
  la primera del día escribe: las demás chocan con la clave única antes de
  tocar la jornada.
- **Un segundo país.** Los feriados, el inicio de la semana y las zonas son
  filas de su paquete; ninguna línea de código cambia.
- **Un feriado por decreto con pocos días de aviso.** El catálogo cambia con la
  semilla del país, en una solicitud; mientras llega, el dueño declara el día cerrado.
- **Trampas.** Un reloj atrasado a propósito tiene el tope de 72 horas. Abrir
  y cerrar la caja vacía cuenta, por diseño; como no hay premio con valor, el
  daño es bajo, y lo mide RF-CST-08 en la segunda parte.

## Qué no cambia

- La caja, las ventas y los reportes no se construyen aquí: son de las olas
  1 y 6. Este plan solo pide que el turno y la venta sin turno congelen su
  fecha y su zona.
- Ventas no sabe que `constancia` existe, y tesorería tampoco: le entregan
  eventos y puertas de lectura.
- La tolerancia del cierre (RF-CAJ-04), si el vendedor ve la meta y el aviso
  de lo que se acaba se leen como están.
- Los avisos, los primeros pasos, la meta de constancia y la medición son de
  la segunda parte.
- La prueba de salida de la ola 3 (`07-primer-alcance.md`) no se toca: su
  cambio va en otra solicitud.
- No se crea ningún derecho del plan: es para todos los planes.

## Skills y revisores

- `modulo` para crear `constancia` y su página.
- `base-de-datos` para las siete tablas, sus migraciones y las políticas.
- `sin-conexion` para los streams y el día provisional del teléfono.
- `ruta-de-api` para las rutas y sus permisos.
- `personalizacion` para las reglas del panel y los datos de Coddvisor.
- `pantalla`, `sistema-de-diseno` y `design-taste-frontend` para las pantallas
  y los siete componentes nuevos; `textos` para todo lo que se lee.
- Pide `/revision-adversaria`: trae tablas, migraciones, permisos, datos de
  personas (el detalle por persona) y sincronización. Los cuatro revisores,
  con atención a dos cierres a la vez (`revisor-concurrencia`) y a que el
  vendedor no reciba nombres ni la meta (`revisor-privacidad`).
