# Primeros pasos, meta de constancia y avisos: el plan

Autor: DR
Fecha: 2026-12-11
Aprobó: DR, 2026-12-11

La especificación: `especificacion.md`, en esta carpeta. Los requerimientos:
`../../requerimientos/RF-CST.md` (RF-CST-04, 05, 06 y 08). Es la segunda parte
de `../2026-12-10-semana-del-negocio/`, vive en el mismo módulo `constancia`
y reutiliza su día, su semana y sus puertas sin rehacerlos.

Lo que encontró el recorrido antes de planear:

1. `main` ya tiene el dominio de la primera parte (`modulos/constancia/dominio/`:
   `evaluarDia`, `evaluarSemana`, `valorVigente`, `reconocimientosVisibles` y
   `armarResumen`). Sus tablas, sus puertas (`dias_del_periodo`,
   `semanas_cumplidas`) y sus eventos (`constancia.dia_completo.v1`,
   `constancia.semana_cumplida.v1`) están planeados en sus tareas T9 a T16.
2. El paso «cargar el catálogo» lee el módulo `catalogo`. Esta solicitud suma
   `catalogo` a la fila de `constancia` en `05-modulos.md`; no forma círculo,
   porque `catalogo` solo usa a `nucleo`.
3. RF-CST-05 todavía decía «la pantalla de la caja abierta», y la caja viene
   apagada de fábrica (RF-CAJ-07). Pasa a decir «la pantalla de quien vende
   (RF-CAJ-06)», como RF-REP-05.
4. RF-CST-08 no decía que el grupo de comparación tampoco ve la meta de
   constancia, que es un reconocimiento (RF-REG-01). Ahora lo dice.
5. En el monorepo no existen todavía la app (`aplicaciones/movil`), la
   sincronización, la caja, las ventas ni el catálogo. Lo que sí se puede
   construir ya son las reglas puras: la lista de pasos, la meta del mes, el
   planificador de avisos, el sorteo y la ráfaga.

## En qué base vive

Todo lo de esta función es del ERP y vive en su base, `coddvisor-gestion`, en el mismo
esquema `constancia` de la primera parte. Los negocios y sus accesos nacen en la otra, la
pública `coddvisor-talento-comunidad`, que es el registro. El ERP trabaja con una copia
numerada de cada negocio, la ficha (`../../propuestas/bases-por-producto.md`). (Cambio
del 22-dic-2026: antes este plan suponía una sola base.)

| Qué | Base | Carpeta de `paquetes/base/` |
|---|---|---|
| Las nueve tablas (`lista_de_pasos`, `paso_de_lista`, `inicio_del_negocio`, `paso_reconocido`, `experimento`, `grupo_del_negocio`, `dia_en_alerta`, `hora_de_cierre_de_sede` y `medida_semanal`) y sus puertas (T11 a T14) | La del ERP | `migraciones-gestion/`. El dueño del esquema y su rol de puertas ya los trae la T9 de la primera parte |
| La lista de pasos del Perú, versión 1 (A, T11), y el importe de la alerta en soles (K, T15) | La del ERP | Semilla: `paquetes/paises/pe/semillas-de-gestion.ts`. Antes decía «por migración», y ninguna fila de un país va en una (lo dice `paquetes/paises/pe/semillas.ts`) |
| La fila del experimento (J, T34) | La del ERP | `migraciones-gestion/`: no es de un país |
| `identidad.sistema_desde()`: desde cuándo tiene el negocio abierto el sistema, por su primer período en `control.sistema_del_negocio` (decisión 11) | El original, en el registro. El ERP lee la copia que trae la ficha | `migraciones-gestion/`, sumada a `FUNCIONES` de `paquetes/base/destinos.ts` y a la regla 6 de BD-15 (`../../bases/02-base-de-datos.md`) como del ERP. No recibe parámetros: toma el negocio abierto, porque esa tabla no tiene seguridad por fila. La ejecuta solo el rol de la constancia |
| `constancia.lectura_de_la_medicion`: qué persona del equipo leyó la medición (T22) | La del ERP, junto a la medida | `migraciones-gestion/`, de clase control, sumada a la lista cerrada de BD-16. No sirve `control.lectura_del_equipo`: es de Talento, y la base del ERP no la tiene. Lleva sus mismas reglas: solo se anexa, y la cuenta se vacía pasado un plazo, que es un dato del ERP (2 años de fábrica) |
| La llave de los seudónimos de la medición (T22) | La del ERP | `migraciones-gestion/`. La genera la base y la lee solo la puerta de la medición, como la llave del portero (`control.llave_del_portero`). No cambia: si cambiara, un negocio no se podría seguir de una semana a otra |

No se crea ningún permiso. Del país, la lista lee el de la empresa, que viaja en la ficha.
Hoy ninguna tabla guarda el rubro: si nace en el registro, tiene que viajar también. Un
permiso cambiado en el registro llega con el plazo de la ficha, como dice la primera
parte.

**Lo que ya no cabe en una transacción: el inicio del negocio.** Este plan esperaba un
evento de identidad que avisara que el negocio empezó a vender. Los negocios nacen en el
registro, y cada base tiene su propia cola: un evento de allá no llega al ERP. Lo resuelve
la decisión 11. Lo demás no se parte: los eventos del catálogo, de las ventas, de la caja y
de la semana cumplida nacen en la misma base que los recibe.

**Qué espera.** Todo se construye y se prueba con la base de pruebas del ERP,
`baseMigrada("gestion")`, cuando esté lo de «Lo que debe existir antes». Por las dos bases
esperan solo estas:

- **T22, la lectura del equipo, a los pasos 9 y 12.** En la base del ERP las tablas del
  equipo están vacías, y el pase de una base a la otra no sirve para el equipo. Si entra,
  cómo y con qué permiso, lo dice la especificación de la ficha. También cuánto se guarda
  la medida. Esperar no pierde nada: la medida de cada semana se guarda desde T19.
- **Que los eventos se entreguen solos (T16 y T18) y los barridos corran solos (T17, T19 y
  T20), al paso 11**, que crea la función de trabajos del ERP con su reloj. Construirlos y
  probarlos no espera.
- **T16 y T21** se prueban sobre la base del ERP, donde ya corren las pruebas del servidor
  del sistema (solicitud 690, 23-dic-2026).
- Llegar a una base real espera al paso 11, que además suma esta finalidad al aviso de
  privacidad y al banco de datos. En los negocios reales, el sorteo usa la fecha que trae
  la ficha, del paso 12. T34 espera además a que el aviso de privacidad anuncie la
  medición y a la T32 de la primera parte.

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | Los pasos como datos: la lista por país y rubro, con su versión, y sus pasos con un criterio de una lista cerrada (`al_iniciar`, `catalogo_cargado`, `primera_venta`, `primera_caja_cerrada`, `primer_cierre_honesto`, `ventas_netas`, `semana_cumplida`), su umbral y la función que pide (la caja) | `constancia.lista_de_pasos`, `constancia.paso_de_lista` (catálogo), sembrados para PE versión 1 por `paquetes/paises/pe/semillas-de-gestion.ts` | RF-CST-04, RNF-CFG-01 |
| B | El inicio del negocio: cuándo se anotó y por qué (al entrar por primera vez, con un evento o en el repaso), con la versión de la lista que le toca, fijada (decisión 11) | `constancia.inicio_del_negocio` (custodia), `constancia.anotar_inicio()`, llamada desde `darLoDeFabrica` (`aplicaciones/servidor/src/gestion.ts`) | RF-CST-04, RF-CST-08 |
| C | Los pasos reconocidos, una vez por negocio y por código | `constancia.paso_reconocido` (libro), clave única `(tenant_id, paso_codigo)` | RF-CST-04 |
| D | Las reglas puras de los pasos: `evaluarPasos`, `pasosVisibles` (sin caja, sin los pasos de la caja) y `ventasNetas` | `modulos/constancia/dominio/pasos.ts` | RF-CST-04 |
| E | La puerta `constancia.reconocer_paso` y los manejadores de los eventos de catálogo, ventas, tesorería y la propia semana cumplida; el barrido diario de los hitos de cantidad, al terminar el día de la sede | `modulos/constancia/servidor/` | RF-CST-04 |
| F | La meta de constancia: el ajuste `constancia.meta_de_constancia` con su historia, y la regla pura `evaluarMetaDelMes` sobre todas las sedes | Libro de ajustes de RF-REG-01; `dominio/meta.ts` | RF-CST-05 |
| G | La hora de cierre aprendida por sede: la mediana de los últimos cierres, calculada en el servidor | `constancia.hora_de_cierre_de_sede` (custodia); `dominio/hora-de-cierre.ts` | RF-CST-06 |
| H | El planificador puro de avisos: qué avisos deben existir, con su identificador fijo, su instante absoluto, su canal y la clave de su texto con negocio y sede; los topes; cuándo pedir el permiso | `dominio/avisos.ts` | RF-CST-06 |
| I | El adaptador de avisos locales con `expo-notifications`: reconciliar lo programado con lo que pide el planificador, los canales de Android, la hoja del permiso, el permiso provisional de iPhone y la segunda oferta | `aplicaciones/movil/avisos/` | RF-CST-06 |
| J | El grupo de comparación: el experimento con su sal y su porcentaje, la asignación guardada al anotar el inicio, y `reconocimientosVisibles` que suma el grupo | `constancia.experimento` (catálogo), `constancia.grupo_del_negocio` (libro); `identidad.sistema_desde()`; `dominio/grupo.ts` | RF-CST-08 |
| K | Las medidas de alerta: la ráfaga de ventas mínimas en una caja, y el día que queda en alerta | `constancia.dia_en_alerta` (libro); `dominio/alerta.ts` | RF-CST-08, RF-CST-04 |
| L | La medida semanal congelada después de la ventana de reparación, y su lectura firmada para el equipo de Coddvisor, con seudónimos y sin personas ni montos. La lectura espera a los pasos 9 y 12 («En qué base vive») | `constancia.medida_semanal` (libro); `constancia.lectura_de_la_medicion` (control); `GET /api/equipo/constancia/medicion` | RF-CST-08 |
| M | Las rutas: los primeros pasos, la meta del mes y la hora de cierre | `modulos/constancia/servidor/rutas.ts`, `contratos/` | RF-CST-04, RF-CST-05, RF-CST-06 |
| N | Lo que baja al teléfono: los pasos, la lista, la hora de cierre, las jornadas del mes (solo a quien ve la meta) y la configuración efectiva con el grupo y los ajustes de avisos | Sync Streams en `paquetes/sincronizacion` | RF-CST-04, RF-CST-05, RF-CST-06 |
| O | Las pantallas: las tarjetas de primeros pasos y de la meta en el inicio de quien vende (app) y de la oficina (web), la hoja del permiso, la segunda oferta, «Mis avisos» y las reglas en el panel | `aplicaciones/movil`, `aplicaciones/web` | RF-CST-04, RF-CST-05, RF-CST-06 |
| P | Los componentes que faltan: `ListaDePasos`, `TarjetaDeMeta` (compartida con la meta del mes), `HojaDePermiso`, `OfertaUnaVez`, `SelectorDeHora` y `ListaDeInterruptores` | `paquetes/ui-web`, `paquetes/ui-movil` | RNF-USA-01 |
| Q | Los textos de los pasos, la meta y los avisos, por clave, sin palabras de pérdida | `paquetes/textos` | RNF-USA-01 |
| R | La fila de `catalogo` en la tabla de módulos (ya en esta solicitud) | `arquitectura/bases/05-modulos.md` | RF-CST-04 |

### Las reglas y los datos

Del dueño, en el panel de RF-REG-01:

| Clave | De fábrica | Niveles |
|---|---|---|
| `constancia.meta_de_constancia` (días de reserva) | Sin meta | negocio |
| `constancia.hora_de_cierre` | Vacía: la que se aprende | sede; se oculta sin caja |
| `constancia.avisos.cierre`, `.semana`, `.primeros_pasos` | Encendidos | negocio (bloqueable) y persona |

De Coddvisor, que no cambia la tienda:

| Dato | De fábrica | Niveles |
|---|---|---|
| La lista de pasos (`lista_de_pasos`) | PE versión 1, los 8 pasos de RF-CST-04 | país y rubro |
| Productos para «cargar el catálogo» | 5 | umbral del paso, en la lista |
| `constancia.avisos.minutos_de_margen` | 30 | sistema, país |
| `constancia.avisos.tope_de_cierre_por_dia` | 1 | sistema, país |
| `constancia.avisos.tope_semanal_compartido` | 2 | sistema, país |
| `constancia.avisos.dias_sin_avanzar` | 3 | sistema, país |
| `constancia.avisos.dias_programados` | 7 | sistema |
| `constancia.avisos.cierres_para_aprender` y `cierres_minimos` | 14 y 3 | sistema |
| `experimento.puntos_basicos` | 1000 (el 10 %) | por experimento |
| `constancia.alerta.ventas_minimas` y `segundos_de_ventana` | 10 y 60 | sistema, país |
| `constancia.alerta.importe_maximo` | S/ 1.00 | país, con su moneda |
| Mínimo de negocios para mostrar un corte de la medición | 10 | sistema |

No se vuelven datos: los tipos de criterio de un paso, que lo reconocido nunca
se retira, que no hay escaleras, las palabras prohibidas, que un aviso suena
solo cuando falta algo, que se mide por negocio y nunca por persona, que el
grupo no cambia, y que ningún aviso usa los niveles urgentes del teléfono.

### Lo que debe existir antes

- **De la primera parte:** sus tareas T9 a T16 y T21, con
  `constancia.dias_del_periodo` devolviendo la forma de `DiaDeLaSemana`
  (atiende, feriado, cerrado, antes del alta y situación), y `Celebracion`.
- **De la ola 0:** el libro de ajustes de RF-REG-01 con ajustes por persona,
  bloqueables y con historia; el interruptor de la caja con fecha (RF-REG-02);
  el módulo `catalogo` con su evento; la bandeja de salida, con la puerta que abre el
  negocio de un evento sin una persona (hoy solo existe la del portero, que la pide);
  el permiso de ver la meta del mes como fila (RF-NEG-05). Si el libro de ajustes no trae niveles solo para
  Coddvisor, los datos van en un catálogo `constancia.regla` con la forma de
  `identidad.regla`.
- **De las olas 1 y 6:** ventas con `venta_registrada.v1` (total, moneda,
  caja o aparato, hora del equipo, sede y fecha local), `venta_anulada.v1`,
  `devolucion_registrada.v1` y las puertas de lectura
  `ventas.contar_ventas_netas` y `ventas.rafaga_de_ventas_minimas`; tesorería
  con `abierto_por` en el turno y la explicación en `turno_cerrado.v1`;
  RF-REP-05 con su módulo dueño y RF-CAJ-06; `paquetes/sincronizacion`;
  `aplicaciones/movil` con `expo-notifications` en el catálogo de pnpm; la
  oficina web; varias cajas por sede (RF-CAJ-05).
- **Fuera del código:** la constancia de RF-CST-09 y la política de
  privacidad, que dice que Coddvisor prueba funciones con grupos.

## Decisiones

1. **Los pasos son datos con versión; su criterio es código.**
   - Se decidió: la lista y sus pasos son un catálogo por país y rubro, con
     versión. El criterio de cada paso es de una lista cerrada que entiende el
     código; sus números (10, 100, 5 productos) son datos. Cada negocio fija
     su versión al anotar su inicio, y lo reconocido va por código de paso, no
     por versión.
   - Se descartó: guardar la lista en la plantilla de rubro de
     `configuracion` (mezcla la constancia con el alta) y un criterio libre
     (sería código guardado como dato).
   - Se rompe si: una versión nueva reutiliza un `paso_codigo` con otro
     significado, o si alguien pone la versión dentro de la clave única de
     `paso_reconocido`.
2. **El grupo de comparación se sortea con una huella.** (Aprobó DR,
   2026-12-11.)
   - Se decidió: la huella de la sal del experimento y el negocio da un número
     del 0 al 9999; menos que los puntos básicos del experimento es el grupo.
     Se guarda una vez, al anotar el inicio, y no cambia si cambia el
     porcentaje: un porcentaje nuevo es un experimento nuevo. Solo entran los
     negocios que recibieron el sistema desde que empieza el experimento
     (decisión 11).
   - Se descartó: un azar guardado (no se puede repetir para auditarlo) y uno
     de cada 10 (un contador común a todos los negocios, que se puede
     predecir).
   - Se rompe si: alguien cambia la sal de un experimento vigente.
3. **Los hitos de cantidad se reconocen al terminar el día.** (Aprobó DR,
   2026-12-11.)
   - Se decidió: un barrido después de la hora de corte de la sede cuenta las
     ventas netas con una puerta de lectura de ventas, sin las anuladas, las
     devueltas del todo ni los días en alerta. Deja de correr cuando los dos
     hitos están reconocidos.
   - Se descartó: reconocerlos al momento (una ráfaga sin conexión daría el
     hito antes de detectarse, y lo dado no se retira) y un libro propio con
     cada venta (duplica millones de filas).
   - Se rompe si: el barrido corre antes de que suban las ventas tardías del
     día; por eso repasa los días que recibieron ventas tarde dentro de la
     ventana.
4. **Los avisos viven en el teléfono.** (Aprobó DR, 2026-12-11.)
   - Se decidió: un planificador puro decide qué avisos deben existir, y el
     adaptador de la app los reconcilia con los programados en
     `expo-notifications`, por identificador. Los topes se cuentan en una
     tabla local que no sincroniza. Nada de lo que suena sube al servidor, y
     no hay avisos desde el servidor ni tokens.
   - Se descartó: anotar en el servidor cada aviso (datos de conducta de los
     trabajadores, el punto 3 de RF-CST-09) y los avisos desde el servidor (no
     suenan sin conexión y tienen costo).
   - Se rompe si: el aviso se programa con la zona del teléfono en vez del
     desfase de la sede, o si un aparato que no sincronizó avisa de una caja
     ya cerrada en otro equipo; el texto es neutro y, al tocarlo, la app
     sincroniza y dice que ya se cerró.
5. **Qué avisan la semana y los primeros pasos.** (Aprobó DR, 2026-12-11.)
   - Se decidió: el de la semana suena el último día de atención, solo si con
     ese día se cumple. El de primeros pasos suena si pasan 3 días sin
     avanzar, y nombra el paso siguiente.
   - Se descartó: avisar cada semana o cada paso por costumbre.
   - Se rompe si: suena con la semana ya cumplida o ya imposible.
6. **La meta de constancia es un ajuste con historia.**
   - Se decidió: vive en el libro de ajustes de RF-REG-01, a nivel negocio, y
     sigue puesta mes tras mes hasta que el dueño la quite. Se cuenta con la
     regla pura `evaluarMetaDelMes` sobre los días de todas las sedes, con la
     meta vigente hoy, y la ven los roles que ven la meta del mes.
   - Se descartó: una fila que se edita (se pierde con qué meta se contó cada
     mes) y una meta que vence cada mes (muchos la olvidan).
   - Se rompe si: la tarjeta le baja a un vendedor que no ve la meta del mes.
7. **La hora de cierre se aprende en el servidor.**
   - Se decidió: la mediana de los últimos cierres de la sede, en minutos
     desde la medianoche de la jornada (un bar que cierra a la 1:00 da 1500),
     calculada por el servidor y bajada al teléfono. Sin hora elegida ni
     aprendida, no hay aviso de cierre.
   - Se descartó: que cada teléfono la calcule con los cierres que ve.
   - Se rompe si: se mide desde la medianoche del día calendario.
8. **La medida semanal se congela.**
   - Se decidió: el barrido anexa la medida de cada sede y semana cuando
     termina su ventana de reparación, y la lectura del equipo de Coddvisor
     pasa por una puerta firmada, con seudónimos, sin personas ni montos, que
     anota cada lectura y no muestra un corte con menos negocios que el mínimo.
   - Se descartó: calcularla entre negocios sobre las tablas vivas.
   - Se rompe si: se escribe antes de las 72 horas.
9. **Los negocios que ya existían.** (Aprobó DR, 2026-12-11.)
   - Se decidió: al lanzar, un barrido marca los pasos que ya hicieron, y no
     entran al sorteo.
   - Se descartó: dejarlos sin primeros pasos.
   - Se rompe si: el barrido los mete al experimento.
10. **Lo que decidió la sesión.** El permiso se pide en cada teléfono después
    del primer cierre de caja del negocio, así también lo recibe quien solo
    abre. Una venta devuelta del todo no cuenta para los hitos; una devolución
    parcial no la saca. El paso del primer cierre cuenta un cierre que no
    pidió explicar su diferencia o que la explicó (aprobado por DR).
11. **El inicio del negocio se anota al entrar al sistema, no con un evento.** (Cambio
    del 22-dic-2026, FA.)
    - Se decidió: `constancia.anotar_inicio()` anota el inicio con la versión vigente de
      la lista, reconoce «crear la cuenta» y hace el sorteo, todo o nada. Se puede
      repetir: la segunda vez no hace nada. La llama `darLoDeFabrica` cuando alguien entra
      al negocio, como los medios y la caja. También la llaman primero los manejadores de
      eventos y el repaso de lanzamiento (T20): así la regla del sorteo vive en un solo
      lugar. Por eso pide un negocio abierto y no una persona, a diferencia de la siembra
      de los medios: un evento y un repaso corren sin nadie adentro.
    - **Quién entra al sorteo:** el negocio que recibió el sistema desde que empezó el
      experimento vigente, aunque entre por primera vez días después. Cuenta su primer
      período: quien perdió el sistema y lo recuperó no es nuevo. Sin experimento vigente
      se anota el inicio y no se sortea.
    - **El experimento nace al lanzar (T34).** Espera a que el aviso de privacidad diga que
      se prueba con grupos, y a que los reconocimientos ya se vean (T32 de la primera
      parte): antes, los dos grupos verían lo mismo. Empieza en el instante en que corre su
      migración, nunca antes: así ningún negocio que ya vende cae al sorteo. Su sal la
      genera la base, porque el repositorio es público. Hay uno solo vigente a la vez, y la
      base lo exige.
    - **Si falla, la persona entra igual.** La función atrapa su error dentro de la base,
      deshace solo lo suyo y responde que no quedó; el servidor lo deja en su registro. Un
      punto de guardado escrito desde el servidor no sirve: postgres.js deshace la
      transacción entera aunque el error se atrape. Lo que pasa del tope de tiempo no se
      atrapa: ese pedido responde «inténtelo de nuevo», como cualquier otro. Si era la
      entrada sola al único negocio, la cuenta responde sin negocio y se vuelve a intentar.
    - **Sin inicio todavía,** el negocio no ve reconocimientos, como si estuvieran apagados.
      Un manejador que no logra anotarlo se reintenta y no reconoce nada.
    - Se descartó: anotarlo con la primera venta. La lista se ve antes, con «crear la
      cuenta» ya marcado, y no tendría su versión fijada. También que el registro escriba
      en la base del ERP o le mande el evento: Talento no puede tener ninguna llave del
      ERP.
    - Se rompe si: algo sortea sin pasar por `anotar_inicio`, o la ficha trae el período
      vigente del sistema y no el primero. Dos personas que entran a la vez no lo rompen: la
      clave única por negocio deja un solo inicio y un solo sorteo.

## Pruebas

Las capas: D, el dominio con vitest; B, la base con PGlite; S, la ruta; M y
W, Maestro en la app y Playwright en la web; A, en el aparato de referencia y
en un iPhone. **[ya]** marca lo que se puede escribir hoy, sin la caja, las
ventas ni la app.

**RF-CST-04, los primeros pasos**

1. Un negocio recién creado ve la lista con «crear la cuenta» marcado. D [ya],
   B, S, M y W.
2. Un primer cierre con S/ 20 y su explicación reconoce el paso. D [ya], B.
3. Un primer cierre con S/ 0.30 dentro de la tolerancia lo reconoce. D [ya].
4. 10 ventas con 1 anulada: el hito de 10 no está. D [ya], B.
5. La décima venta a las 15:00 se reconoce al terminar el día. D [ya], B.
6. El hito de 100 reconocido y 3 anuladas después: sigue. D [ya], B.
7. Dos primeras ventas casi a la vez: una sola vez. B.
8. Una versión nueva más difícil no retira lo reconocido. D [ya].
9. Con todos los pasos hechos, la lista deja de verse. D [ya], M y W.
10. El mismo paso desde dos teléfonos a la vez: una sola vez. B.
11. Un negocio que ya existía ve su paso de la caja marcado. B.
12. Sin caja no aparecen los pasos de la caja, y al prenderla aparecen. D [ya].
13. Las ventas de un día en alerta no cuentan para los hitos. D [ya].
14. La lista de fábrica de PE tiene los 8 pasos. B.

**RF-CST-05, la meta de constancia**

1. 3 de reserva, 26 días de atención y 2 sin completar: queda 1. D [ya].
2. Dos sedes cuentan 52 días. D [ya].
3. Una sede que abre el día 15 entra desde el 15. D [ya].
4. Sin meta, no hay tarjeta. D [ya], M y W.
5. Una meta puesta en diciembre sigue en enero. D [ya], S.
6. Cambiada a mitad de mes, usa la nueva. D [ya], S.
7. Sin reserva, lo dice sin pérdida y muestra los días completos. D [ya] y la
   prueba de textos.
8. El vendedor que no ve la meta del mes no la ve ni le baja. S y el stream.

**RF-CST-06, el aviso suave**

1. Hora 20:00 y caja abierta a las 20:30: avisa a quien la abrió, con su sede.
   D [ya], M y A.
2. Caja cerrada a las 19:50: no suena. D [ya], M.
3. Cerrada en otro teléfono: se cancela al sincronizar. D [ya], la prueba del
   adaptador con `expo-notifications` simulado, y A con dos aparatos.
4. Caja olvidada cuatro días: un aviso cada día. D [ya].
5. Con 2 de semana y pasos, el tercero no suena y el de cierre sí. D [ya].
6. Instalación nueva: no pide el permiso hasta el primer cierre del negocio.
   D [ya], M.
7. Si lo negó, se ofrece una sola vez más. D [ya], M en Android y en iPhone.
8. Dos negocios: cada aviso nombra su negocio y su sede. D [ya], M.
9. Apagar el de la semana no apaga el de cierre. D [ya], S, M.
10. Ningún aviso dice «perder», «racha» ni «última oportunidad». La prueba del
    catálogo de textos [ya].
11. 4 de 6 y el sábado como último día: suena el de la semana; con la semana
    cumplida o imposible, no. D [ya].
12. 3 días sin avanzar en los primeros pasos: suena y nombra el siguiente.
    D [ya].
13. Sin caja no hay aviso de cierre y el permiso va tras la primera venta.
    D [ya].
14. El instante usa el desfase de la sede, no la zona del teléfono, y nunca
    pasa el límite técnico de avisos programados. D [ya].

**RF-CST-08, medir si ayuda**

1. Un negocio del grupo ve el resumen y no la semana. D [ya], M y W.
2. Sigue en el grupo al mes siguiente. D [ya], B.
3. Un negocio que ya existía no entra al sorteo, tampoco si perdió el sistema y lo
   recuperó; el que lo recibió después y entra a los días, sí. B.
4. 5 completos de 6: la medida es 5 de 6. D [ya], B.
5. 12 ventas de S/ 0.10 en el mismo minuto: el día queda en alerta y no
   cuenta para los hitos. D [ya], B.
6. 12 ventas de S/ 35: no. D [ya].
7. La lectura del equipo no trae nombres ni ids reales, anota la lectura y no
   muestra un corte con menos negocios que el mínimo. B.

**Pruebas que no son un caso, pero hacen falta:** anotar el inicio
dos veces deja uno solo y una sola asignación (B), y dos entradas a la vez, también, en
PostgreSQL real; si anotarlo falla, la persona entra igual (S, y en PostgreSQL
real); sin inicio no se ven reconocimientos (S); con dos negocios,
`sistema_desde` da solo lo del abierto (B); el barrido corrido dos veces
da lo mismo (B); reconciliar dos veces no duplica avisos (D [ya]); ningún
valor de las tablas de reglas está escrito en el código (RNF-CFG-01).

## Riesgos

- **Dos teléfonos con el mismo paso a la vez.** La clave única por negocio y
  código, con `on conflict do nothing`, lo deja una vez; la causa queda
  guardada. La asignación al grupo y los días en alerta siguen el mismo
  patrón.
- **Sin internet.** El aviso de cierre es local y suena igual. La lista y la
  meta se calculan con lo que bajó, con «Se confirma al conectarse». Los pasos
  los reconoce solo el servidor, y el teléfono no celebra antes de recibir la
  fila.
- **El aviso con la caja ya cerrada en otro equipo**, si este no sincronizó.
  No se puede evitar con avisos locales; el texto es neutro y, al tocarlo, la
  app sincroniza.
- **Un teléfono con dos negocios.** Al cambiar de negocio, reconciliar cancela
  los avisos del otro, salvo los de turnos abiertos en este aparato. Depende
  de cómo `aplicaciones/movil` maneje varios negocios.
- **El cambio de hora.** Los instantes son absolutos y se calculan con el
  desfase de la sede de los próximos días. Un reloj del teléfono adelantado sí
  mueve el aviso.
- **Lo que solo se ve en un aparato:** qué hace iPhone con más de 64 avisos
  programados, que el permiso provisional entrega en silencio, que tras negar
  iPhone ya no muestra su diálogo (la segunda oferta lleva a Ajustes), el
  retraso de un aviso sin alarma exacta y con el ahorro de batería de Android,
  que vuelva tras reiniciar, «Forzar detención», los fabricantes que cierran
  apps y que cambiar la zona del teléfono no mueva el aviso. Se prueba en el
  aparato de referencia de gama baja y en un iPhone.
- **Una persona que nunca usó un sistema.** La lista es corta, con un paso ya
  hecho y el texto antes de la barra. El permiso se pide después de algo que
  ya logró, explicando qué se avisa. El hito de 10 ventas se celebra al día
  siguiente, y el texto lo dice.
- **La privacidad del grupo de comparación.** La asignación es por negocio y
  la medición no lleva personas, nombres ni montos. Con altas de 5 en 5, el
  grupo puede quedar con uno o dos negocios: por eso un corte necesita un
  mínimo de negocios. Un negocio sin RUC es una persona natural: lo que dice
  la política de privacidad lo revisa el abogado con RF-CST-09.
- **Escala.** Con cien mil negocios: unas 800 mil filas de pasos, una de grupo
  por negocio, unos 7,8 millones de medidas semanales al año (se pueden partir
  por semana). La ráfaga se busca solo cuando una venta es menor que el
  umbral; el conteo de ventas, solo hasta los 100 hitos.
- **Un segundo país.** Su lista de pasos, el umbral de alerta con su moneda y
  su semana son filas, sin código.

## Qué no cambia

- El día, la semana, el resumen y quién ve qué son de la primera parte; aquí
  solo se leen por sus puertas y su dominio.
- `reconocimientosVisibles` suma el grupo de comparación sin cambiar ninguna
  pantalla.
- Ventas, tesorería, catálogo e identidad no saben que `constancia` existe:
  le entregan eventos y puertas de lectura.
- No hay avisos por WhatsApp, avisos desde el servidor ni novedades de
  Coddvisor por aviso.
- No se crea ningún derecho del plan ni ningún permiso nuevo: la meta usa el
  de la meta del mes.

## Skills y revisores

- `base-de-datos` para las diez tablas (la décima llega con T22), la siembra de PE y las
  políticas.
- `sin-conexion` para los streams, el cálculo sin red y los avisos locales.
- `personalizacion` para los ajustes del dueño, de la persona y los datos de
  Coddvisor.
- `ruta-de-api` para las rutas y la lectura firmada del equipo.
- `dinero-y-leyes` para el umbral de la ráfaga, que compara Dinero.
- `pantalla`, `sistema-de-diseno`, `design-taste-frontend` y `textos` para las
  pantallas, los seis componentes y todo lo que se lee.
- Pide `/revision-adversaria`: trae tablas, migraciones, datos de personas
  (el grupo y la medición) y sincronización. Con atención a dos teléfonos con
  el mismo paso (`revisor-concurrencia`) y a la lectura del equipo
  (`revisor-privacidad`).
