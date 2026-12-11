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

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | Los pasos como datos: la lista por país y rubro, con su versión, y sus pasos con un criterio de una lista cerrada (`al_iniciar`, `catalogo_cargado`, `primera_venta`, `primera_caja_cerrada`, `primer_cierre_honesto`, `ventas_netas`, `semana_cumplida`), su umbral y la función que pide (la caja) | `constancia.lista_de_pasos`, `constancia.paso_de_lista` (catálogo), sembrados por migración para PE versión 1 | RF-CST-04, RNF-CFG-01 |
| B | El inicio del negocio: cuándo empezó a vender, con la versión de la lista que le toca, fijada | `constancia.inicio_del_negocio` (custodia) | RF-CST-04, RF-CST-08 |
| C | Los pasos reconocidos, una vez por negocio y por código | `constancia.paso_reconocido` (libro), clave única `(tenant_id, paso_codigo)` | RF-CST-04 |
| D | Las reglas puras de los pasos: `evaluarPasos`, `pasosVisibles` (sin caja, sin los pasos de la caja) y `ventasNetas` | `modulos/constancia/dominio/pasos.ts` | RF-CST-04 |
| E | La puerta `constancia.reconocer_paso` y los manejadores de los eventos de identidad, catálogo, ventas, tesorería y la propia semana cumplida; el barrido diario de los hitos de cantidad, al terminar el día de la sede | `modulos/constancia/servidor/` | RF-CST-04 |
| F | La meta de constancia: el ajuste `constancia.meta_de_constancia` con su historia, y la regla pura `evaluarMetaDelMes` sobre todas las sedes | Libro de ajustes de RF-REG-01; `dominio/meta.ts` | RF-CST-05 |
| G | La hora de cierre aprendida por sede: la mediana de los últimos cierres, calculada en el servidor | `constancia.hora_de_cierre_de_sede` (custodia); `dominio/hora-de-cierre.ts` | RF-CST-06 |
| H | El planificador puro de avisos: qué avisos deben existir, con su identificador fijo, su instante absoluto, su canal y la clave de su texto con negocio y sede; los topes; cuándo pedir el permiso | `dominio/avisos.ts` | RF-CST-06 |
| I | El adaptador de avisos locales con `expo-notifications`: reconciliar lo programado con lo que pide el planificador, los canales de Android, la hoja del permiso, el permiso provisional de iPhone y la segunda oferta | `aplicaciones/movil/avisos/` | RF-CST-06 |
| J | El grupo de comparación: el experimento con su sal y su porcentaje, la asignación guardada al empezar a vender, y `reconocimientosVisibles` que suma el grupo | `constancia.experimento` (catálogo), `constancia.grupo_del_negocio` (libro); `dominio/grupo.ts` | RF-CST-08 |
| K | Las medidas de alerta: la ráfaga de ventas mínimas en una caja, y el día que queda en alerta | `constancia.dia_en_alerta` (libro); `dominio/alerta.ts` | RF-CST-08, RF-CST-04 |
| L | La medida semanal congelada después de la ventana de reparación, y su lectura firmada para el equipo de Coddvisor, con seudónimos y sin personas ni montos | `constancia.medida_semanal` (libro); `GET /api/equipo/constancia/medicion` | RF-CST-08 |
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
  el módulo `catalogo` con su evento; el evento de identidad de que el negocio
  empezó a vender; la bandeja de salida; el permiso de ver la meta del mes como
  fila (RF-NEG-05). Si el libro de ajustes no trae niveles solo para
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
     su versión al empezar a vender, y lo reconocido va por código de paso, no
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
     Se guarda una vez, al empezar a vender, y no cambia si cambia el
     porcentaje: un porcentaje nuevo es un experimento nuevo. Solo entran los
     negocios que empiezan a vender desde que empieza el experimento.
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
3. Un negocio que ya existía no entra al sorteo. B.
4. 5 completos de 6: la medida es 5 de 6. D [ya], B.
5. 12 ventas de S/ 0.10 en el mismo minuto: el día queda en alerta y no
   cuenta para los hitos. D [ya], B.
6. 12 ventas de S/ 35: no. D [ya].
7. La lectura del equipo no trae nombres ni ids reales, anota la lectura y no
   muestra un corte con menos negocios que el mínimo. B.

**Pruebas que no son un caso, pero hacen falta:** el evento de inicio
entregado dos veces deja una sola asignación (B); el barrido corrido dos veces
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

- `base-de-datos` para las ocho tablas, la siembra de PE y las políticas.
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
