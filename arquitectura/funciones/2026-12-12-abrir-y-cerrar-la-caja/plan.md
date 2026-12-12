# Abrir la caja, mover dinero y cerrarla

Autor: DN
Fecha: 2026-12-12

**Borrador, sin aprobar.** Lo escribió la sesión después de leer las bases, los
planes vecinos y el código de hoy. No tiene `Aprobó:` ni tareas: ningún código
empieza con él.

## Para terminar este plan

1. **La pasada del subagente `arquitecto`.** Empezó y se detuvo sin dejar
   informe. Toca darle este borrador para que busque lo que falta.
2. **Las decisiones marcadas «Por aprobar»** se le preguntan a DN, una por una y
   con ejemplos de tienda.
3. **Dos huecos de la especificación:**
   - al volver a prender la caja, la primera apertura va como la primera vez,
     sin monto propuesto: mientras estuvo apagada nadie llevó la cuenta;
   - RF-REG-03 todavía no dice que apagar tesorería pide cerrar antes la caja.
     Se le suma la regla y su caso, y son seis los requerimientos que cambian.
4. La aprobación de DN, `tareas.md` y los revisores de un cambio sin código:
   `arquitecto`, `revisor-de-base`, `revisor-concurrencia`,
   `revisor-estados-imposibles`, `revisor-privacidad` y
   `revisor-reglas-del-proyecto`.

## Antes de empezar

- **La entrega 1 es un habilitador (HAB-08).** Se construye con la ola 0
  abierta. La ola 0 ya pide el asiento básico (RF-CON-01), las reglas como datos
  (RF-REG-01) y la sede con su caja (RF-NEG-03); solo RF-CAJ-02 a RF-CAJ-07 son
  de la ola 1.
- **La contabilidad básica va antes de las puertas que mueven dinero.** Son T3 a
  T6 de «Gastos y compras» (`../2026-12-11-gastos-y-compras/tareas.md`), que no
  esperan a nadie y nadie ha empezado. Quien llegue primero las hace, con ese
  plan, y marca esas tareas. T6 espera la constancia del contador asesor, que
  además confirma las cuentas de la caja.
- **Dos piezas de Gastos que la caja también usa:** la tabla `tesoreria.nota`
  (su T12) y los nombres de los integrantes (su T14). Quien llegue primero las
  crea para las dos.
- **La entrega 2 espera** a la entrada nueva, a «La web arranca» y a los
  componentes de Gastos (sus T25 a T27). Las tiendas la ven cuando exista Vender.

## Lo que se construye

Entrega 1, en cuatro solicitudes:

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | Las reglas puras: qué pasa de la tolerancia, la cuenta por medio, cuánto se deja y cuánto se guarda, si una salida alcanza, qué se puede anular y quién ve lo que debe haber. Usan `esperadoEnCaja` y `fotoDeCobro`, que ya existen | `modulos/tesoreria/dominio/` | RF-CAJ-03, RF-CAJ-04, RF-CAJ-05 |
| B | El libro de reglas, uno para todas las funciones: `configuracion.regla` (clave, tipo, módulo y topes), `regla_de_fabrica` (por país y fecha) y `regla_del_negocio` (por tramos con fecha, como `modulo_del_negocio`). Puertas `regla_vigente(clave, en)` y `anotar_regla`, y `identidad.cambiar_regla`, que revisa el permiso | Migración nueva, `modulos/identidad/servidor/` | RF-REG-01, RNF-CFG-01, RNF-CFG-02 |
| C | `tesoreria.caja` (custodia): una por sede, con su número. La siembra el servidor al entrar al negocio y al agregar una sede, como los medios | Migración de la caja, `aplicaciones/servidor/src/gestion.ts` | RF-NEG-03, RF-CAJ-05 |
| D | `tesoreria.turno` (custodia): su caja, su sede, su `situacion` (`abierto` o `cerrado`), quién y cuándo abrió y cerró, su `fecha_jornada` y su `zona_horaria`. Un índice único deja un solo turno abierto por caja, y un disparador impide cambiar uno cerrado | La misma migración | RF-CAJ-02, RF-CAJ-04, RF-CAJ-05 |
| E | `tesoreria.movimiento_de_caja` (libro): turno, caja, medio, tipo, importe con su signo y moneda, la copia del nombre del medio y del motivo, a cuál revierte, de qué documento viene, su asiento y la hora del aparato | La misma migración | RF-CAJ-03, RNF-INT-05, RNF-CFG-02 |
| F | `tesoreria.conteo` (libro): cada vez que se contó, al abrir y al cerrar, con lo contado, lo que debía haber, la diferencia, la tolerancia de ese día, lo que se deja y lo que se guarda | La misma migración | RF-CAJ-04, RNF-CFG-02 |
| G | `tesoreria.motivo_de_fabrica` (catálogo, por país) y `motivo_de_caja` (custodia), con sus puertas para agregar, renombrar, prender, apagar y eliminar uno sin usar. Las semillas del Perú | La misma migración, `paquetes/paises/pe/` | RF-CAJ-03, RF-REG-01, RNF-CFG-01 |
| H | `tesoreria.aviso_de_diferencia` (custodia): una fila por cada diferencia explicada, por ver o vista | La misma migración | RF-CAJ-02, RF-CAJ-04 |
| I | `tesoreria.nota`: la explicación, el detalle de «Otro» y por qué se anuló | La misma migración, si Gastos no la creó antes | RNF-PRI-01 |
| J | Las puertas de quien usa la caja: `abrir_turno`, `anotar_entrada`, `anotar_salida`, `anular_movimiento`, `contar`, `cerrar_turno`, `llevar_la_caja` y `marcar_diferencia_vista`. Todas con `op_id` y con su asiento en la misma transacción | La misma migración | RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RF-CAJ-07, RF-CON-01, RNF-INT-01, RNF-DIS-02 |
| K | Las puertas para leer, con el alcance de cada quien: la caja de hoy, las anteriores por cursor, una cerrada, las diferencias por ver y el día de la sede | La misma migración | RF-CAJ-04, RF-CAJ-05, RF-NEG-05 |
| L | Lo que usan otras funciones: `caja_para_cobrar(sede)`, `anotar_en_caja(turno, líneas)` y `hubo_turno_en_la_jornada(sede, fecha)`. La aplicación no ejecuta `anotar_en_caja`: cada puerta que cobra o paga recibe ese permiso, como con `marcar_medio_usado` | La misma migración | RF-CAJ-02, RF-CAJ-03, RF-CAJ-05 |
| M | Cinco permisos como filas: abrir y anotar, cerrar la de otra persona, ver las anteriores, ver lo que debe haber y cambiar las reglas | La misma migración | RF-NEG-05 |
| N | Los contratos y las rutas bajo `/api/tesoreria/caja` y `/api/reglas`. El importe viaja como texto | `modulos/tesoreria/`, `modulos/identidad/servidor/` | RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RF-CAJ-07, RF-REG-01 |
| O | Los textos de la caja, de usted | `paquetes/textos/` | RNF-USA-01 |

Entrega 2:

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| P | La caja de hoy: abrirla, su cuenta, anotar, anular, contar y cerrar, con lo escrito a salvo sin internet | `aplicaciones/web` | RF-CAJ-02, RF-CAJ-03, RF-CAJ-04, RNF-USA-01 |
| Q | Las cajas anteriores en una tabla, su ficha y las diferencias por ver en el inicio de la dueña | `aplicaciones/web` | RF-CAJ-04, RF-CAJ-05 |
| R | Ajustes, reglas de la tienda: llevar la caja, la tolerancia, quién ve lo que debe haber y los motivos | `aplicaciones/web` | RF-CAJ-07, RF-REG-01 |

## Decisiones

**D1. Lo que debe haber se suma, no se guarda. Por aprobar.**
- Se decidió: la cuenta de un turno es la suma de sus movimientos, por un índice
  que empieza en `tenant_id` y `turno_id`. Solo se guarda al contar, en
  `conteo`, y la prueba nocturna compara lo guardado con la suma (RNF-INT-05).
- Se descartó: una tabla de saldos, como propone 02. Cada cobro esperaría al
  anterior para cambiar la misma fila, y habría dos verdades que comparar.
- Se rompe si: un turno queda abierto meses y junta decenas de miles de
  movimientos. Entonces se suma un corte por día.

**D2. Un cobro no espera a otro; una salida sí.**
- Se decidió: cobrar toma un candado compartido sobre el turno. Sacar, anular y
  cerrar toman el exclusivo, suman y recién deciden. El orden es siempre el
  mismo: `op_id`, el documento de origen, la caja, el turno y el asiento.
- Se descartó: un solo candado para todo, porque dos ayudantes que cobran a la
  vez se esperarían.
- Se rompe si: una operación cobra y devuelve en dos llamadas. Por eso
  `anotar_en_caja` recibe todas sus líneas juntas y toma el exclusivo si alguna
  resta.

**D3. El cierre dice qué cuenta vio.**
- Se decidió: la pantalla manda cuántos movimientos vio. Si hay más, responde
  que cambió (CV057) y muestra la cuenta nueva. Ese número sirve también cuando
  lo que debe haber está oculto, porque no dice ningún monto.
- Se descartó: la versión del turno, que obligaría a cada cobro a cambiar su
  fila.
- Se rompe si: alguien borra un movimiento. La base no lo deja.

**D4. Llevar la caja se prende por la puerta de tesorería. Por aprobar.**
- Se decidió: `tesoreria.llevar_la_caja` revisa el permiso, traba las cajas del
  negocio, mira que no haya un turno abierto y recién llama a
  `configuracion.anotar_regla`. Así lo impide la base. `identidad.cambiar_regla`
  no acepta esa clave.
- Se descartó: que lo revise `configuracion`, porque no puede usar a tesorería
  (sería un círculo, 05).
- Apagar el módulo entero se revisa en el servidor, en la misma transacción que
  `identidad.encender_modulo`. Se rompe si alguien lo apaga por otro camino: la
  caja queda abierta y escondida, y vuelve a verse al prenderlo.

**D5. Lo oculto tampoco se lee directo. Por aprobar.**
- Se decidió: `movimiento_de_caja`, `conteo`, `turno` y `operacion` salen solo
  por sus puertas, que aplican el alcance. Hoy la aplicación lee todo libro
  (BD-05), y la lista `CUSTODIA_SIN_LECTURA` de `paquetes/base/verificador.ts`
  solo admite custodias: pasa a admitir libros. Las líneas del asiento también
  dicen los montos de la caja, y entran a la misma lista.
- Se descartó: confiar solo en las rutas. Ya pasó con los correos invitados
  (revisión de Talento R6).
- Se rompe si: lo que responde una operación guarda el monto. Guarda solo
  identificadores y versiones.

**D6. El dinero que pasa de un turno a otro no es nuevo.**
- Se decidió: el primer movimiento de un turno trae lo que se dejó, sin asiento.
  Lo propuesto sale del último cierre de esa caja dentro del tramo en que la
  caja está prendida: si la dueña la apagó y la volvió a prender, no hay
  cierre en el tramo y no se propone nada.
  La diferencia al abrir o al cerrar, y lo guardado, son movimientos con el suyo.
  Un cobro o un pago usa el asiento de su documento, nunca un segundo asiento.
- Cada motivo lleva por dentro su concepto contable, que es un dato; el que
  agrega la dueña va como «otro». Las cuentas las confirma el contador.
- Se descartó: un asiento por cada fondo, que sumaría el mismo dinero cada día.
- Se rompe si: se cargan cuentas sin la constancia del contador.

**D7. El sello no cambia.** 02 pide decidirlo antes de la primera tabla de la
caja.
- Se decidió: cada movimiento dice su caja y su turno en sus propias columnas,
  y quién lo hizo lo pone el sello, como hoy. El aparato se suma cuando existan
  los aparatos.
- Se descartó: sumar la caja al sello de todas las tablas, que casi ninguna usa.
- Se rompe si: hace falta saber desde qué aparato se hizo algo antes de que
  existan.

**D8. La caja es el punto de venta, y llevarla es abrir turnos.** Son los dos
nombres que pide `../../propuestas/la-app-del-telefono.md`. La tabla `caja`
existe siempre, aunque el negocio no la lleve. Entran al glosario.

**D9. Sin bandeja de salida todavía.**
- Se decidió: el turno guarda lo que pedirán los eventos de «La semana del
  negocio». La bandeja nace con quien primero la escuche, y lee los turnos de
  antes por las puertas.
- Se descartó: construirla ahora, sin nadie que la lea.
- Se rompe si: la semana necesita el aviso antes de que exista la bandeja.

**D10. Los motivos no llevan libro de cambios.** Cada movimiento copia el nombre
de su motivo, y la fila dice quién la cambió y su versión. Se descartó repetir
la historia de los medios. Se rompe si un reporte lee el nombre de hoy en vez de
la copia.

**D11. Los ids los crea el cliente** (UUIDv7), con su `op_id`, y cada hecho
guarda la hora del aparato y la de llegada. Sin eso, la sincronización obligaría
a cambiar un libro, que no se corrige hacia atrás.

## Pruebas

Niveles: D, reglas puras; B, base; R, ruta; C, carrera con PostgreSQL real; P,
pantalla (entrega 2). Cada prueba nombra su código. Los casos de una venta o de
un gasto van con un cobro y un pago de prueba.

| Código | Casos | Nivel |
|---|---|---|
| RF-CAJ-02 | El fondo y el responsable; no hay dos turnos; propone lo que se dejó; la primera vez, vacío, y también al prenderla de nuevo; con S/ 80 en vez de S/ 100 pide explicar y avisa; sin caja, nada la pide | D, B, R, C, P |
| RF-CAJ-03 | La salida de S/ 15 con su motivo; sin motivo no; S/ 150 con S/ 120 no se guarda; anular deja los dos registros; una entrada ya gastada no se anula; un motivo apagado sigue en lo anotado | D, B, R, C, P |
| RF-CAJ-04 | S/ 539.70 cierra sin explicar; S/ 520 pide explicación y avisa; el cajero ve lo que debe haber; oculto, no lo recibe en ninguna respuesta; deja S/ 100 y guarda S/ 34.70; no se reabre | D, B, R, C, P |
| RF-CAJ-05 | Dos ayudantes, una sola caja; ninguna ruta agrega otra; sin cerrar, el día sale incompleto | B, R, P |
| RF-CAJ-07 | Apagada de fábrica; con un turno abierto no se apaga, tampoco si se abre a la vez; prenderla a media jornada no toca lo de antes; solo la dueña | B, R, C, P |
| RF-REG-03 | Con una caja abierta, tesorería no se apaga, y dice quién la abrió | B, R, C |
| RF-REG-01, RNF-CFG-01 y RNF-CFG-02 | Una regla nueva entra como fila; un día a cada lado de un cambio; otro país trae los suyos | B |
| RF-NEG-03 | La sede nace con su caja, y un negocio de Talento no la tiene | B, R |
| RF-NEG-05 | Cada fila de la tabla, por rol y por sede; fuera de su alcance, 404 | B, R, P |
| RF-CON-01 y RNF-INT-01 | Cada movimiento con su asiento, o nada; cada día cuadra | B |
| RNF-INT-05 | Lo guardado al cerrar es igual a la suma | B |
| RNF-DIS-02 | La misma operación dos veces, seguidas y a la vez | B, C |
| RNF-PRI-01 | Ningún libro de la caja tiene una columna personal; vaciar una nota no toca cifras | B |
| RNF-USA-01 | Cada rechazo dice qué pasó y qué hacer | R, P |

## Riesgos

- **Dos personas a la vez.** Abrir, sacar, anular, cerrar, cobrar mientras se
  cierra y apagar mientras se abre: cada par tiene su carrera.
- **Sin internet o con la base caída.** No se guarda a medias. Lo escrito queda
  en la pantalla con su `op_id`.
- **Adivinar lo oculto.** Quien prueba montos hasta que una salida pase puede
  deducir la cifra. No se le frena, porque estorbaría vender: lo que logra
  anotar queda a su nombre, y sus conteos también.
- **Una persona sin ayuda.** Abrir pide un monto y cerrar pide dos.
- **Cien mil negocios, otro país y un millón de filas.** Los índices empiezan por
  `tenant_id`, las listas van por cursor, y los motivos, las reglas y las cuentas
  son semillas de cada país.

## Qué no cambia

- Los medios de cobro y sus puertas.
- El plan de Gastos y compras. La casilla «Lo pagué con dinero de la caja» llega
  cuando existan los dos.
- Talento, `sistema/`, el portero y el sello.

## Reglas que cambian

Las aprueba un administrador, a la vista:

1. Los requerimientos y `../../bases/07-primer-alcance.md`, con su nota del
   12-dic-2026. Van en esta solicitud.
2. `../../bases/02-base-de-datos.md`: los saldos (D1), la lista de lo que sale
   solo por una puerta (D5) y el sello (D7). Van con el código.
3. `../../brujula/22-glosario.md`: punto de venta y llevar la caja (D8).

## Skills y revisores

- Skills: `base-de-datos`, `personalizacion`, `dinero-y-leyes`, `ruta-de-api`,
  `sin-conexion`, `textos` y `modulo`; en la entrega 2, `pantalla`,
  `sistema-de-diseno` y `design-taste-frontend`.
- Pide `/revision-adversaria` al cerrar cada entrega: toca dinero, permisos,
  tablas y migraciones.
