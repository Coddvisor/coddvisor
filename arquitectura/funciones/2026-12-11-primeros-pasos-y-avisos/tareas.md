# Primeros pasos, meta de constancia y avisos: las tareas

Autor: DR
Fecha: 2026-12-11

Son siete solicitudes de código, una por una a `main`, y una más, aparte, para
T34, el experimento. La primera, la del
dominio, no necesita nada de las olas 0, 1 y 6 ni de la base de la primera
parte, y puede empezar apenas esta solicitud del plan esté unida. Desde la
segunda hacen falta las piezas de «Lo que debe existir antes» del plan. Si una
no está, la tarea espera; no se construye un remedo.

Cada tarea empieza por su prueba, que nombra su código y su caso. Una prueba
que se escribe antes que su código entra marcada como falla esperada, y la
tarea que la cumple le quita la marca. Cada commit deja `pnpm verificar` y
`npm run verificar` en verde. Un commit ordena o cambia lo que hace, nunca
los dos. Ninguna prueba nombra RF-CST-09: se acredita con su constancia.

Las migraciones van en `paquetes/base/migraciones-gestion/`, la base del ERP, y toda
prueba de base usa `baseMigrada("gestion")`. El plan lo dice en «En qué base vive». Por
las dos bases, T22 espera a los pasos 9 y 12 de
`../../propuestas/bases-por-producto.md`. Que los eventos de T16 y T18 se entreguen solos
y los barridos de T17, T19 y T20 corran solos espera al paso 11. Toda puerta nueva entra sola al barrido de aislamiento del ERP
(`salida-aislamiento-gestion.test.ts`, T18 de «La web arranca»). (Cambio del
22-dic-2026.)

## Solicitud 1: el dominio

- [x] T1 Las pruebas de los primeros pasos en el dominio: la lista con «crear
  la cuenta» marcado, el primer cierre con S/ 20 explicados y con S/ 0.30
  dentro de la tolerancia, 10 ventas con 1 anulada, la venta devuelta del
  todo y la parcial, las ventas de un día en alerta, la versión más difícil
  que no retira, la lista terminada que deja de verse, y sin caja sin los
  pasos de la caja. Cumple: RF-CST-04. Hecho cuando: corren y fallan como
  falla esperada. (hecha por DR, 2026-12-11)
- [x] T2 `evaluarPasos`, `pasosVisibles` y `ventasNetas`, puras, con el
  criterio de cada paso de una lista cerrada y sus umbrales como datos.
  Necesita: T1. Cumple: RF-CST-04, RNF-CFG-01. Hecho cuando: las pruebas de
  T1 pasan sin marca y ningún umbral está escrito en el código. (hecha por DR, 2026-12-11)
- [x] T3 Las pruebas de la meta de constancia: 3 de reserva con 2 días sin
  completar, dos sedes con 52 días, una sede que abre el día 15, sin meta,
  una meta de diciembre que sigue en enero, una meta cambiada a mitad de mes
  y sin reserva. Cumple: RF-CST-05. Hecho cuando: corren y fallan como falla
  esperada. (hecha por DR, 2026-12-11)
- [x] T4 `evaluarMetaDelMes`, pura, sobre los días de todas las sedes con la
  forma de `DiaDeLaSemana` y la meta vigente con `valorVigente`. Necesita: T3.
  Cumple: RF-CST-05. Hecho cuando: las pruebas de T3 pasan sin marca. (hecha por DR, 2026-12-11)
- [x] T5 Las pruebas del planificador de avisos: el aviso de cierre a quien
  abrió con su sede, la caja cerrada antes, cerrada en otro teléfono, cuatro
  días olvidada, los topes, el aviso de la semana el último día y solo si con
  ese día se cumple, los 3 días sin avanzar en los pasos, dos negocios, un
  tipo apagado, sin caja sin aviso de cierre, el desfase de la sede y el
  límite técnico. Cumple: RF-CST-06. Hecho cuando: corren y fallan como falla
  esperada. (hecha por DR, 2026-12-11)
- [x] T6 `planDeAvisos`, puro: los avisos que deben existir con su
  identificador fijo, su instante absoluto, su canal y la clave de su texto, y
  los topes. Necesita: T5. Cumple: RF-CST-06, RNF-CFG-01. Hecho cuando: las
  pruebas de T5 pasan sin marca, y planear dos veces da la misma lista. (hecha por DR, 2026-12-11)
- [x] T7 `debePedirPermiso` y `horaDeCierreAprendida` (la mediana de los
  últimos cierres desde la medianoche de la jornada), con sus pruebas: no se
  pide al instalar, sí después del primer cierre del negocio o de la primera
  venta sin caja, una sola oferta más tras negarlo, y un bar que cierra a la
  1:00. Necesita: T6. Cumple: RF-CST-06. Hecho cuando: sus pruebas pasan. (hecha por DR, 2026-12-11)
- [x] T8 Las pruebas y las reglas del grupo de comparación:
  `enGrupoDeComparacion(cubeta, puntosBasicos)` y `reconocimientosVisibles`
  que suma el grupo; un negocio del grupo ve el resumen sin la semana y sigue
  en el grupo. Necesita: T6. Cumple: RF-CST-08. Hecho cuando: sus pruebas
  pasan y las pruebas de la primera parte siguen en verde. (hecha por DR, 2026-12-11)
- [x] T9 Las pruebas y las reglas de la medición: `detectarRafaga` (12 ventas
  de S/ 0.10 en el mismo minuto sí, 12 de S/ 35 no), comparando con Dinero, y
  `medidaDeLaSemana` (5 de 6). Necesita: T8. Cumple: RF-CST-08, RF-CST-04.
  Hecho cuando: sus pruebas pasan. (hecha por DR, 2026-12-11)

## Solicitud 2: la base

- [ ] T10 Las pruebas de base en PGlite, sobre la base de pruebas del ERP: el mismo
  paso desde dos teléfonos a la vez, dos primeras ventas casi a la vez, el inicio
  anotado dos veces, un negocio que ya existía que no entra al sorteo, la huella de la
  cubeta con el valor esperado, y un libro que rechaza un `update`. Necesita:
  T9. Cumple: RF-CST-04, RF-CST-08. Hecho cuando: corren y fallan como falla
  esperada.
- [ ] T11 La migración con `constancia.lista_de_pasos` y
  `constancia.paso_de_lista` (catálogos), y la siembra de PE versión 1 con los
  8 pasos en `paquetes/paises/pe/semillas-de-gestion.ts`, con la skill
  `base-de-datos`. Necesita: T10. Cumple: RF-CST-04, RNF-CFG-01. Hecho cuando: la prueba «la lista de fábrica de PE tiene los 8
  pasos» pasa y las dieciocho reglas de la base pasan.
- [ ] T12 `constancia.inicio_del_negocio` (custodia) y
  `constancia.paso_reconocido` (libro), con las puertas
  `constancia.reconocer_paso` y `constancia.anotar_inicio` (decisión 11).
  Necesita: T11. Cumple: RF-CST-04. Hecho cuando: las pruebas de T10 de los pasos pasan sin marca.
- [ ] T13 `constancia.experimento` (catálogo) y `constancia.grupo_del_negocio`
  (libro), con el sorteo por huella dentro de `anotar_inicio`. Y
  `identidad.sistema_desde()`, sin parámetros, que ejecuta solo el rol de la constancia,
  sumada a `FUNCIONES` de `paquetes/base/destinos.ts` y a la regla 6 de BD-15 como del
  ERP. Un índice deja un solo experimento vigente. Las pruebas cierran el que haya y ponen
  el suyo: el de verdad llega con T34. Se corrige también el comentario de
  `modulos/constancia/dominio/grupo.ts`, que dice «al empezar a vender». Necesita: T12.
  Cumple: RF-CST-08. Hecho cuando: las pruebas de T10 del grupo pasan sin
  marca, y también «sin experimento vigente no se sortea», «el que perdió el sistema y lo
  recuperó no entra» y «con dos negocios, da solo lo del abierto».
- [ ] T14 `constancia.dia_en_alerta`, `constancia.hora_de_cierre_de_sede` y
  `constancia.medida_semanal`, con sus claves únicas. Necesita: T13. Cumple:
  RF-CST-08, RF-CST-06. Hecho cuando: la prueba «la medida no se escribe antes
  de las 72 horas» pasa.
- [ ] T15 Los ajustes y los datos de la tabla del plan, declarados en
  `modulos/constancia/registro.ts` con su valor de fábrica y sus niveles, con
  la skill `personalizacion`. El importe de la alerta es del Perú y va en
  `semillas-de-gestion.ts`. Necesita: T14. Cumple: RNF-CFG-01, RF-CST-05,
  RF-CST-06. Hecho cuando: el panel genérico de RF-REG-01 los lista y
  cambiarlos no pide tocar código.

## Solicitud 3: los eventos y los barridos

- [ ] T16 La llamada a `anotar_inicio` al entrar al negocio, en `darLoDeFabrica`
  (`aplicaciones/servidor/src/gestion.ts`): si responde que no quedó, el servidor lo deja
  en su registro y la persona entra igual. Y los manejadores del catálogo, la primera
  venta, el cierre de caja y la semana cumplida: cada uno llama primero a `anotar_inicio`
  y después a `reconocer_paso`. Necesita: T15. Cumple: RF-CST-04, RF-CST-08. Hecho cuando:
  las pruebas de base de los pasos por evento pasan, también con el evento repetido. En el
  servidor pasa «entrar por primera vez anota el inicio una sola vez». Y con
  Testcontainers, en PostgreSQL real, pasan «dos entradas a la vez dejan un inicio y un
  sorteo» y «si anotar el inicio falla, la persona entra igual»: PGlite no basta,
  porque tiene una sola conexión y perdona un error que se atrapa en el servidor.
- [ ] T17 El barrido de los hitos de cantidad al terminar el día de la sede,
  con `ventas.contar_ventas_netas`, que repasa los días con ventas tardías y
  deja de correr con los dos hitos. Necesita: T16. Cumple: RF-CST-04. Hecho
  cuando: la prueba «la décima venta a las 15:00 se reconoce al terminar el
  día» pasa en la base y el barrido corrido dos veces da lo mismo.
- [ ] T18 La ráfaga al recibir una venta menor que el umbral, con
  `ventas.rafaga_de_ventas_minimas`, que anexa el día en alerta. Necesita:
  T16. Cumple: RF-CST-08. Hecho cuando: la prueba de las 12 ventas de S/ 0.10
  pasa en la base.
- [ ] T19 El barrido de la hora de cierre aprendida y de la medida semanal
  después de la ventana. Necesita: T17, T18. Cumple: RF-CST-06, RF-CST-08.
  Hecho cuando: sus pruebas de base pasan.
- [ ] T20 El repaso de lanzamiento para los negocios que ya existían: llama a
  `anotar_inicio`, que decide el sorteo con su misma regla, y marca los pasos que ya
  hicieron, tengan o no su inicio de antes. Necesita: T19. Cumple:
  RF-CST-04, RF-CST-08. Hecho cuando: la prueba «un negocio que ya existía ve
  su paso de la caja marcado» pasa.

## Solicitud 4: las rutas y lo que baja al teléfono

- [ ] T21 `GET /api/negocio/constancia/primeros-pasos`,
  `/meta-del-mes` y `/hora-de-cierre`, con sus contratos versionados y el
  permiso de la meta del mes, con la skill `ruta-de-api`. Necesita: T20.
  Cumple: RF-CST-04, RF-CST-05, RF-CST-06. Hecho cuando: la prueba «el
  vendedor que no ve la meta del mes no la ve» pasa en la ruta.
- [ ] T22 La lectura firmada del equipo de Coddvisor,
  `GET /api/equipo/constancia/medicion`, con seudónimos, la lectura anotada y
  el mínimo de negocios por corte. Espera a los pasos 9 y 12: la especificación de la
  ficha dice si el equipo entra al ERP y con qué permiso. Si no llegaron al cerrar esta
  solicitud, va después en la suya, con el `revisor-privacidad`. Trae
  `constancia.lectura_de_la_medicion`, con el trabajo que vacía su cuenta pasado el plazo.
  Los seudónimos salen de su propia llave, no de la sal del experimento, que la aplicación
  lee. Necesita: T21. Cumple: RF-CST-08. Hecho cuando: pasan las pruebas «la lectura no
  trae nombres ni ids reales», «sin anotarla no hay lectura», «un corte con 9 negocios no
  se muestra» y «pasado el plazo, la lectura queda sin quién».
- [ ] T23 Los Sync Streams de los pasos, la lista, la hora de cierre, las
  jornadas del mes (solo a quien ve la meta) y la configuración efectiva con
  el grupo y los ajustes de avisos, con la skill `sin-conexion`, leídos solo de la base
  del ERP. Necesita: T21. Cumple: RF-CST-04, RF-CST-05, RF-CST-06. Hecho cuando: la prueba «la
  meta no baja al vendedor que no la ve» pasa en el stream.

## Solicitud 5: los avisos en el teléfono

- [ ] T24 El adaptador de `expo-notifications` en `aplicaciones/movil/avisos/`:
  reconciliar lo programado con `planDeAvisos` por identificador, los canales
  de Android y la tabla local de topes. Necesita: T23. Cumple: RF-CST-06.
  Hecho cuando: la prueba del adaptador con `expo-notifications` simulado
  cancela el aviso de una caja cerrada en otro teléfono y no duplica avisos.
- [ ] T25 La hoja del permiso, el permiso provisional de iPhone, la segunda
  oferta que lleva a Ajustes y «No avisar más esto» desde el aviso. Necesita:
  T24. Cumple: RF-CST-06. Hecho cuando: Maestro en Android y en iPhone pide
  el permiso después del primer cierre y lo ofrece una sola vez más.
- [ ] T26 La lista de lo que solo se ve en un aparato (sección «Riesgos» del
  plan), recorrida en el aparato de referencia y en un iPhone, con lo que
  encontró. Necesita: T25. Cumple: RF-CST-06. Hecho cuando: la solicitud
  anota el resultado de cada punto.

## Solicitud 6: los componentes

- [ ] T27 `ListaDePasos`, `TarjetaDeMeta` y `OfertaUnaVez`, para la web y la
  app, con su historia en claro y en oscuro, con las skills
  `sistema-de-diseno` y `design-taste-frontend`. Necesita: T26. Cumple:
  RNF-USA-01, RF-CST-04, RF-CST-05. Hecho cuando: el revisor de pantallas los
  aprueba a 375 píxeles.
- [ ] T28 `HojaDePermiso`, `SelectorDeHora` (con «Que se aprenda de mis
  cierres») y `ListaDeInterruptores`. Necesita: T27. Cumple: RNF-USA-01,
  RF-CST-06. Hecho cuando: el revisor de pantallas los aprueba.

## Solicitud 7: las pantallas, los textos y el lanzamiento

- [ ] T29 Los textos de los pasos, la meta y los avisos en el catálogo, con la
  skill `textos`, y la prueba que frena «racha», «perder», «puntos», «nivel» y
  «última oportunidad». Necesita: T28. Cumple: RNF-USA-01, RF-CST-06. Hecho
  cuando: la prueba pasa y cada texto trata de usted.
- [ ] T30 Las tarjetas de primeros pasos y de la meta en el inicio de quien
  vende (app) y de la oficina (web). Necesita: T29. Cumple: RF-CST-04,
  RF-CST-05. Hecho cuando: Maestro y Playwright muestran la lista con el
  primer paso marcado, la meta y su ausencia sin meta.
- [ ] T31 «Mis avisos» y las reglas de la meta, la hora y los avisos en el
  panel. Necesita: T30. Cumple: RF-CST-05, RF-CST-06. Hecho cuando: apagar el
  aviso de la semana deja el de cierre, en Maestro.
- [ ] T32 Un negocio del grupo de comparación en la app y en la web. Necesita:
  T30. Cumple: RF-CST-08. Hecho cuando: Maestro y Playwright muestran el
  resumen sin la semana, los pasos ni la meta.
- [ ] T33 La revisión adversaria de la función, con sus cuatro revisores y el
  verificador, y las correcciones que confirme. Necesita: T31, T32. Cumple:
  RF-CST-04, RF-CST-08. Hecho cuando: el verificador no deja ningún hallazgo
  abierto.
- [ ] T34 La fila del experimento, en `migraciones-gestion/`: empieza en el instante en que
  corre la migración, y su sal la genera la base. Va en su propia solicitud. Espera a la
  T32 de «La semana del negocio», que muestra los reconocimientos, y a que el aviso de
  privacidad diga que Coddvisor prueba sus funciones con grupos de negocios. Necesita: T33.
  Cumple: RF-CST-08. Hecho cuando: el aviso de privacidad del sistema lo dice, y la prueba
  «el que recibió el sistema antes de ese instante no entra al sorteo» pasa con esa fila.
