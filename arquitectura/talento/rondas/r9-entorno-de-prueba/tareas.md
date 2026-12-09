# R9 El entorno de prueba de Talento: las tareas

Autor: FE
Fecha: 2026-12-08

Cinco solicitudes. La 1 no pide nada a un administrador. La 4 necesita antes
los pasos A1 a A7 del plan («Lo que hace un administrador»). Cada tarea
empieza por su prueba.

## Solicitud 1: el servidor en el motor

- [x] T1 La prueba que falla: el servidor empaquetado en la imagen del motor
  de Supabase, con la base 17.12 y el Google falso. Cumple: RNF-SEG-01.
  Hecho cuando: `motor/entrar-en-el-motor.test.ts` levanta las tres piezas y
  falla porque el arranque no existe. (hecha por FE, 2026-12-09)
- [x] T2 Importar `Buffer` de `node:buffer` en los tres archivos que lo usan
  sin importarlo (ordenar). Cumple: RNF-SEG-01. Hecho cuando: `pnpm
  verificar` pasa sin ningún otro cambio. (hecha por FE, 2026-12-09)
- [x] T3 El arranque `src/edge/talento.ts`, su empaquetado y
  `supabase/config.toml`. Necesita: T1, T2. Cumple: RNF-SEG-01. Hecho
  cuando: T1 pasa (salud, alta con el Google falso, cookie y perfil; sin
  alta, no nace la cuenta). Si no pasa por una librería, se detiene y vuelve
  a la fundadora (decisión 1). (hecha por FE, 2026-12-09)
- [x] T4 La prueba del paquete: solo `node:` queda afuera y el tamaño queda
  bajo el tope. Necesita: T3. Cumple: RNF-SEG-01. Hecho cuando:
  `empaquetado.test.ts` pasa, y falla si se agrega una importación suelta.
  (hecha por FE, 2026-12-09)
- [x] T5 La puerta, con la prueba primero. Cumple: RNF-SEG-01. Hecho cuando:
  `puerta.test.ts` pasa: 403 sin el secreto, la IP solo con el secreto, y la
  base no se abre. (hecha por FE, 2026-12-09)
- [x] T6 Las conexiones por copia del motor como dato del entorno. Cumple:
  RNF-SEG-01. Hecho cuando: `entorno.test.ts` cubre el valor por defecto y
  el tope. (hecha por FE, 2026-12-09)
- [x] T7 Dos negocios en el motor. Necesita: T3, T5. Cumple: RNF-SEG-01.
  Hecho cuando: `motor/aislamiento-en-el-motor.test.ts` pasa.
  (hecha por FE, 2026-12-09)
- [x] T8 Las carreras pasan a la imagen de Supabase de la base real (17.12).
  Cumple: RNF-PRO-05. Hecho cuando: `carreras/supabase.ts` usa esa imagen y
  todas pasan. (hecha por FE, 2026-12-09)

## Solicitud 2: la cola en la base, y pg-boss se va

- [ ] T9 Ordenar: el candado lee los bloques sellados de una lista histórica,
  aparte de la lista de esquemas vivos. Cumple: RNF-PRO-05. Hecho cuando:
  `guardias-de-proveedor.test.ts` pasa sin cambios.
- [ ] T10 La prueba que falla: `paquetes/base/pruebas/cola.test.ts`. Cumple:
  RF-TAL-04, RF-TAL-20. Hecho cuando: cubre la clave única, tomar,
  terminar, reintentar, abandonar y los roles, y falla.
- [ ] T11 La migración de pgmq: su SQL de la versión que trae la imagen de
  la base real, como esquema de proveedor, y la cola `trabajos`. Necesita:
  T9. Cumple: RNF-PRO-05. Hecho cuando: instala en PGlite, en Postgres 17.12
  y en la imagen de Supabase, y `pgmq-sql.test.ts` pasa. Si no, se detiene y
  vuelve al plan (decisión 4).
- [ ] T12 La migración del esquema `cola` y sus permisos. Necesita: T10,
  T11. Cumple: RF-TAL-04, RF-TAL-20. Hecho cuando: T10 pasa.
- [ ] T13 La prueba que falla: cada caso de hoy de pg-boss, sobre la cola, en
  `carreras/trabajos-a-la-vez.test.ts`. Necesita: T12. Cumple: RF-TAL-04,
  RF-TAL-20. Hecho cuando: cada caso viejo tiene su par y falla.
- [ ] T14 El trabajador `src/trabajos.ts` sobre `cola.*`: el tiempo de la
  corrida, la visibilidad, los reintentos y lo encolado al terminar.
  Necesita: T13. Cumple: RF-TAL-04, RF-TAL-20. Hecho cuando: T13 y
  `trabajos.test.ts` pasan.
- [ ] T15 El arranque `src/edge/trabajos.ts`, con su secreto. Necesita: T3,
  T14. Cumple: RF-TAL-04, RF-TAL-20. Hecho cuando:
  `motor/trabajos-en-el-motor.test.ts` pasa.
- [ ] T16 La prueba que falla del guion de plataforma. Cumple: RF-TAL-04,
  RF-TAL-20, RNF-PRI-04. Hecho cuando: `carreras/programar-trabajos.test.ts`
  falla.
- [ ] T17 El guion `programar-trabajos.ts`: las extensiones, Vault, las horas
  de `trabajosDeEmpleo().cada`, el despertar y la limpieza. Necesita: T16.
  Cumple: RF-TAL-04, RF-TAL-20. Hecho cuando: T16 pasa.
- [ ] T18 La migración `-- contraer:` que quita el esquema `trabajos`; pg-boss
  sale del catálogo y del servidor; se borran `arranque-trabajos.ts` y
  `trabajos-sql.test.ts`, a la vista. Necesita: T14. Cumple: RNF-PRO-05.
  Hecho cuando: `sin-pg-boss.test.ts` pasa y `pnpm verificar` pasa sin
  pg-boss.
- [ ] T19 La lista de esquemas de proveedor pasa a `pgmq`, con su prueba al
  día. Necesita: T18. Cumple: RNF-PRO-05. Hecho cuando: el verificador pasa
  con pgmq.
- [ ] T20 Los documentos: 02, «Esquemas de proveedor», y un párrafo nuevo,
  «Extensiones de la plataforma»; `empleo.md`; la skill `modulo` y el
  subagente `revisor-concurrencia`. Necesita: T19. Cumple: RNF-PRO-05.
  Hecho cuando: ningún documento dice pg-boss salvo como historia.

## Solicitud 3: el padrón de SUNAT

T21 puede ir a la par de la solicitud 1.

- [ ] T21 La medición: `src/medir-padron.ts` y un flujo manual sin base.
  Cumple: RF-TAL-04. Hecho cuando: una corrida anota, solo en números, la
  respuesta de SUNAT desde GitHub, el tamaño, la fecha, si hay https, la
  duración, las filas, los estados distintos y cuántos RUC hay por prefijo.
  Si SUNAT no responde, se detiene la solicitud y se vuelve a la fundadora.
- [ ] T22 La prueba que falla, y después `paquetes/paises/pe/padron.ts`.
  Necesita: T21. Cumple: RF-TAL-04. Hecho cuando: `pe/pruebas/padron.test.ts`
  pasa.
- [ ] T23 La prueba que falla: `paquetes/base/pruebas/padron.test.ts` y
  `padron-permisos.test.ts`. Cumple: RF-TAL-04, RNF-PRI-04. Hecho cuando:
  cubren un bloque ausente, sin carga, una carga vencida, los permisos y
  BD-17, y fallan.
- [ ] T24 La migración del padrón: sus tablas, su rol, sus funciones, los
  días que vale como dato del país y `nucleo.es_base_de_prueba()`. Necesita:
  T23. Cumple: RF-TAL-04, RNF-PRI-04. Hecho cuando: T23 pasa.
- [ ] T25 `consulta-del-padron.ts`, con la regla de los 99. Necesita: T22,
  T24. Cumple: RF-TAL-04. Hecho cuando: `consulta-del-padron.test.ts` y
  `base-de-prueba.test.ts` pasan.
- [ ] T26 Ordenar: `ensayo.ts` lee la marca con `nucleo.es_base_de_prueba()`.
  Necesita: T24. Cumple: RF-TAL-04. Hecho cuando: `ensayo.test.ts` pasa sin
  cambios.
- [ ] T27 La prueba que falla del cargador, con una muestra de RUC
  inventados. Necesita: T22, T24. Cumple: RF-TAL-04. Hecho cuando:
  `cargar-padron.test.ts` falla.
- [ ] T28 `src/cargar-padron.ts`: lectura en flujo, cotas, huellas y lotes.
  Necesita: T27. Cumple: RF-TAL-04. Hecho cuando: T27 pasa.
- [ ] T29 Conectar la consulta del Perú en las dos funciones. Necesita: T15,
  T25. Cumple: RF-TAL-04. Hecho cuando: `pruebas/padron.test.ts` y los casos
  nuevos de `trabajos.test.ts` pasan.
- [ ] T30 Las carreras del padrón. Necesita: T28. Cumple: RF-TAL-04. Hecho
  cuando: `carreras/padron-a-la-vez.test.ts` pasa.
- [ ] T31 El flujo `padron-sunat.yml`, cada día, en el entorno
  `talento-prueba`, con la vigía. Necesita: T28. Cumple: RF-TAL-04,
  RF-TAL-20. Hecho cuando: corre en verde en una solicitud sin secretos, en
  modo ensayo contra la imagen.
- [ ] T32 Los documentos: `empleo.md` («la consulta es real») y la fila del
  padrón en el inventario de datos personales. Necesita: T29. Cumple:
  RF-TAL-04, RNF-PRI-04. Hecho cuando: `pnpm verificar` pasa.

## Solicitud 4: el entorno alojado

Empieza cuando están unidas a `main` las solicitudes 1, 2, 3, 4 y 6 de la
ronda de cimientos (R10), porque esta solicitud migra la primera base real
(decidido el 9-dic-2026; el plan, en «Riesgos»). Las solicitudes 5 y 7 de R10
no hace falta esperarlas: la 5 solo agrega y la 7 no toca la base. Antes de desplegar, un administrador hace los pasos A1 a A7 del
plan.

- [ ] T33 La prueba que falla, y la migración del registro de migraciones
  aplicadas. Cumple: RNF-PRO-05. Hecho cuando: `migrar.test.ts` falla solo
  por el migrador.
- [ ] T34 `paquetes/base/migrar.ts`, con «solo mirar», la marca de la base y
  la siembra del Perú. Necesita: T33. Cumple: RNF-PRO-05. Hecho cuando:
  `migrar.test.ts` pasa.
- [ ] T35 El flujo `migraciones-talento.yml`. Necesita: T34. Cumple:
  RNF-PRO-05. Hecho cuando: en una solicitud corre su ensayo en la imagen, y
  en `main` corre en el entorno `talento-prueba`.
- [ ] T36 La prueba que falla del repartidor con la dirección Talento.
  Cumple: RNF-SEG-01, RNF-PRI-04. Hecho cuando: `repartidor/pruebas/talento.test.ts`
  falla y las pruebas de hoy pasan.
- [ ] T37 El repartidor con la dirección Talento y el panel opcional.
  Necesita: T36. Cumple: RNF-SEG-01, RNF-PRI-04. Hecho cuando: T36 pasa,
  igual que todas las del repartidor, sin tocarlas.
- [ ] T38 El despliegue del Worker aparte de Talento de prueba. Necesita:
  T37. Cumple: RNF-SEG-01. Hecho cuando: sus pruebas arman la configuración
  de ese Worker sin tocar la de app.coddvisor.com.
- [ ] T39 La prueba que falla de preparar el entorno. Cumple: RNF-PRO-05.
  Hecho cuando: `preparar-entorno.test.ts` falla.
- [ ] T40 Preparar, primera parte: la marca (solo en el proyecto de prueba),
  las altas y quien atiende la cola. Necesita: T39. Cumple: RNF-PRO-05.
  Hecho cuando: T39 pasa y repetirlo no duplica nada.
- [ ] T41 Preparar, segunda parte: las claves de los roles de entrada y la
  llave del portero, con las ceremonias del sistema adaptadas. Necesita:
  T40. Cumple: RNF-PRO-05, RNF-SEG-05. Hecho cuando: su prueba pasa en la
  imagen y ninguna clave sale en el registro.
- [ ] T42 El flujo `desplegar-talento-prueba.yml`, con `region.test.ts`.
  Necesita: T3, T15, T38. Cumple: RNF-PRI-04, RNF-SEG-01. Hecho cuando: se
  niega fuera de sa-east-1, y al terminar comprueba la salud por el Worker y
  el 403 al llamar la función directo.
- [ ] T43 El flujo manual `preparar-talento-prueba.yml`, que corre T40, T41
  y el guion de T17. Necesita: T17, T41. Cumple: RNF-PRO-05. Hecho cuando:
  en modo ensayo corre en verde contra la imagen.
- [ ] T44 La copia de cada noche de la base de prueba, sin los datos del
  padrón ni de su carga, con su ensayo en las solicitudes. Necesita: T35.
  Cumple: RNF-PRI-04. Hecho cuando: el ensayo copia, restaura, cifra y abre,
  y la base restaurada no responde en la consulta.
- [ ] T45 El asistente de IA solo lee: la prueba que falla, y después
  `.mcp.json` y `.claude/settings.json`. Cumple: RNF-SEG-05. Hecho cuando:
  `conector-solo-lectura.test.ts` pasa, y falla si se quita `--read-only`.
- [ ] T46 El aislamiento contra la base de prueba real, con un flujo manual.
  Necesita: T35, T43. Cumple: RNF-SEG-01. Hecho cuando: en modo ensayo corre
  en verde contra la imagen.
- [ ] T47 Los documentos: la regla 5 de `CLAUDE.md`, BD-15 y RNF-PRO-05 dicen
  que una base real incluye la de prueba; «El entorno» del ensayo de salida
  trae los pasos de verdad; la guía del administrador
  (`aplicaciones/servidor/supabase/LEEME.md`), con cómo reanudar tras una
  pausa; y, en `empleo.md`, que el servidor corre en Supabase (el 403 ya va
  en T5). Necesita: T46. Cumple: RNF-PRO-05, RNF-SEG-05. Hecho cuando:
  `pnpm verificar` pasa.

## Solicitud 5: la comprobación

- [ ] T48 Comprobarlo todo en el entorno (`/validar`). Necesita: T31, T42,
  T43, T44, T45, T46. Cumple: RF-TAL-04, RF-TAL-20, RNF-SEG-01, RNF-SEG-05,
  RNF-PRO-05, RNF-PRI-04. Hecho cuando: «Cómo se comprobó» trae la prueba de
  cada punto: un RUC real activo y habido publica y uno de baja no, con la
  pantalla que dice qué hacer; dos noches del registro del reloj y una
  corrida repetida que anota una vez; una copia restaurada; una persona sin
  ayuda que entra con Google y postula; el aislamiento contra la base real
  en verde; y el cobro del mes siguiente sin nada nuevo.
