# R9 La base de Talento y su apertura cerrada: las tareas

Autor: FE
Fecha: 2026-12-08

Cinco solicitudes. La 1 no pide nada a un administrador. La 4 necesita antes
los pasos A1 a A7 del plan («Lo que hace un administrador»). Cada tarea
empieza por su prueba.

Las tareas pendientes cambiaron el 10-dic-2026: no hay entorno de prueba
aparte, y Talento se monta en su propia base, con una apertura cerrada
(decisiones 14 y 15 del plan). Las hechas no cambian.

Cambiaron otra vez el 14-dic-2026 (decisión 17 del plan): la web real se
publica directo en talento.coddvisor.com, sin dirección provisional, y la
maqueta sale de esa dirección en el mismo cambio. Cambian T36 a T38, T42 y
T47. T48 es nueva y la comprobación pasa de T48 a T49. Ninguna tarea hecha
cambia.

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

- [x] T9 Ordenar: el candado lee los bloques sellados de una lista histórica,
  aparte de la lista de esquemas vivos. Cumple: RNF-PRO-05. Hecho cuando:
  `guardias-de-proveedor.test.ts` pasa sin cambios. (hecha por FE, 2026-12-13)
- [x] T10 La prueba que falla: `paquetes/base/pruebas/cola.test.ts`. Cumple:
  RF-TAL-04, RF-TAL-20. Hecho cuando: cubre la clave única, tomar,
  terminar, reintentar, abandonar y los roles, y falla. (hecha por FE, 2026-12-13)
- [x] T11 La migración de pgmq: su SQL de la versión que trae la imagen de
  la base real (pgmq 1.5.1), como esquema de proveedor, sin sus cinco
  permisos a `pg_monitor`, y la cola `trabajos`. El candado no revisa el
  cuerpo de las funciones de un proveedor cuyo bloque se compara entero con
  su versión, y sí lo de primer nivel (decisión 4, cambio del 14-dic-2026),
  con su prueba primero en `guardias-de-proveedor.test.ts`. Necesita: T9.
  Cumple: RNF-PRO-05. Hecho cuando: instala en PGlite, en Postgres 17.12 y
  en la imagen de Supabase, y `pgmq-sql.test.ts` y
  `guardias-de-proveedor.test.ts` pasan. (hecha por FE, 2026-12-14)
- [x] T12 La migración del esquema `cola` y sus permisos. Necesita: T10,
  T11. Cumple: RF-TAL-04, RF-TAL-20. Hecho cuando: T10 pasa. (hecha por FE, 2026-12-14)
- [x] T13 La prueba que falla: cada caso de hoy de pg-boss, sobre la cola, en
  `carreras/trabajos-a-la-vez.test.ts`. Necesita: T12. Cumple: RF-TAL-04,
  RF-TAL-20. Hecho cuando: cada caso viejo tiene su par y falla. (hecha por FE, 2026-12-14)
- [x] T14 El trabajador `src/trabajos.ts` sobre `cola.*`: el tiempo de la
  corrida, la visibilidad, los reintentos y lo encolado al terminar.
  Necesita: T13. Cumple: RF-TAL-04, RF-TAL-20. Hecho cuando: T13 y
  `trabajos.test.ts` pasan. (hecha por FE, 2026-12-14)
- [x] T15 El arranque `src/edge/trabajos.ts`, con su secreto. Necesita: T3,
  T14. Cumple: RF-TAL-04, RF-TAL-20. Hecho cuando:
  `motor/trabajos-en-el-motor.test.ts` pasa. (hecha por FE, 2026-12-14)
- [x] T16 La prueba que falla del guion de plataforma. Cumple: RF-TAL-04,
  RF-TAL-20, RNF-PRI-04. Hecho cuando: `carreras/programar-trabajos.test.ts`
  falla. (hecha por FE, 2026-12-14)
- [x] T17 El guion `programar-trabajos.ts`: las extensiones, Vault, las horas
  de `trabajosDeEmpleo().cada`, el despertar y la limpieza. Necesita: T16.
  Cumple: RF-TAL-04, RF-TAL-20. Hecho cuando: T16 pasa. (hecha por FE, 2026-12-14)
- [x] T18 La migración `-- contraer:` que quita el esquema `trabajos`; pg-boss
  sale del catálogo y del servidor; se borran `arranque-trabajos.ts` y
  `trabajos-sql.test.ts`, a la vista. Necesita: T14. Cumple: RNF-PRO-05.
  Hecho cuando: `sin-pg-boss.test.ts` pasa y `pnpm verificar` pasa sin
  pg-boss. (hecha por FE, 2026-12-15)
- [x] T19 La lista de esquemas de proveedor pasa a `pgmq`, con su prueba al
  día. Necesita: T18. Cumple: RNF-PRO-05. Hecho cuando: el verificador pasa
  con pgmq. (hecha por FE, 2026-12-15)
- [x] T20 Los documentos: 02, «Esquemas de proveedor», y un párrafo nuevo,
  «Extensiones de la plataforma»; `empleo.md`; la skill `modulo` y el
  subagente `revisor-concurrencia`. Necesita: T19. Cumple: RNF-PRO-05.
  Hecho cuando: ningún documento dice pg-boss salvo como historia. (hecha por FE, 2026-12-15)

## Solicitud 3: el padrón de SUNAT

T21 puede ir a la par de la solicitud 1.

- [x] T21 La medición: `src/medir-padron.ts` y un flujo manual sin base.
  Cumple: RF-TAL-04. Hecho cuando: una corrida anota, solo en números, la
  respuesta de SUNAT desde GitHub, el tamaño, la fecha, si hay https, la
  duración, las filas, los estados distintos y cuántos RUC hay por prefijo.
  Si SUNAT no responde, se detiene la solicitud y se vuelve a la fundadora.
  Medido el 15-dic-2026 desde GitHub (corrida 49661698930): 200 por https;
  ZIP de 396 MB, 1,59 GB sin comprimir, en 19 s; 18 587 150 filas; 18
  estados; prefijos 10: 15 632 265, 15: 471 200, 17: 93 795, 20: 2 389 863 y
  00: 27; el mapa pesa 46,7 MB (5 703 bloques), bajo el máximo de 72 MB. El
  flujo va en su propia solicitud: el candado no deja que viaje con código.
  (hecha por FE, 2026-12-15)
- [x] T22 La prueba que falla, y después `paquetes/paises/pe/padron.ts`.
  Necesita: T21. Cumple: RF-TAL-04. Hecho cuando: `pe/pruebas/padron.test.ts`
  pasa. (hecha por FE, 2026-12-16)
- [x] T23 La prueba que falla: `paquetes/base/pruebas/padron.test.ts` y
  `padron-permisos.test.ts`. Cumple: RF-TAL-04, RNF-PRI-04. Hecho cuando:
  cubren un bloque ausente, sin carga, una carga vencida, los permisos y
  BD-17, y fallan. (hecha por FE, 2026-12-16)
- [x] T24 La migración del padrón: sus tablas, su rol, sus funciones, los
  días que vale como dato del país. Necesita: T23. Cumple: RF-TAL-04, RNF-PRI-04. Hecho cuando: T23 pasa. (hecha por FE, 2026-12-16)
- [x] T25 `consulta-del-padron.ts`. Necesita: T22, T24. Cumple: RF-TAL-04.
  Hecho cuando: `consulta-del-padron.test.ts` pasa. (hecha por FE, 2026-12-16)
- [x] T26 Borrar, a la vista, el guion de los datos inventados del ensayo:
  `ensayo.ts`, `sembrar-ensayo.ts`, `ensayo-datos.json`, `ensayo.test.ts`,
  `ensayo-revision.test.ts` y su atajo de `package.json`. Cumple: RF-TAL-04.
  Hecho cuando: ningún archivo los nombra y `pnpm verificar` pasa. (hecha por FE, 2026-12-16)
- [x] T27 La prueba que falla del cargador, con una muestra de RUC
  inventados. Necesita: T22, T24. Cumple: RF-TAL-04. Hecho cuando:
  `cargar-padron.test.ts` falla. (hecha por FE, 2026-12-16)
- [x] T28 `src/cargar-padron.ts`: lectura en flujo, cotas, huellas y lotes.
  Necesita: T27. Cumple: RF-TAL-04. Hecho cuando: T27 pasa. (hecha por FE, 2026-12-16)
- [x] T29 Conectar la consulta del Perú en las dos funciones. Necesita: T15,
  T25. Cumple: RF-TAL-04. Hecho cuando: `pruebas/padron.test.ts` y los casos
  nuevos de `trabajos.test.ts` pasan. (hecha por FE, 2026-12-16)
- [x] T30 Las carreras del padrón. Necesita: T28. Cumple: RF-TAL-04. Hecho
  cuando: `carreras/padron-a-la-vez.test.ts` pasa. (hecha por FE, 2026-12-16)
- [ ] T31 El flujo `padron-sunat.yml`, cada día, en el entorno `talento`,
  con la vigía. Necesita: T28. Cumple: RF-TAL-04,
  RF-TAL-20. Hecho cuando: corre en verde en una solicitud sin secretos, en
  modo ensayo contra la imagen.
- [ ] T32 Los documentos: `empleo.md` («la consulta es real») y la fila del
  padrón en el inventario de datos personales. Necesita: T29. Cumple:
  RF-TAL-04, RNF-PRI-04. Hecho cuando: `pnpm verificar` pasa.

## Solicitud 4: Talento alojado, en su base

Empieza cuando están unidas a `main` las solicitudes 1, 2, 3, 4 y 6 de la
ronda de cimientos (R10), porque esta solicitud migra la primera base real
(decidido el 9-dic-2026; el plan, en «Riesgos»). Las solicitudes 5 y 7 de R10
no hace falta esperarlas: la 5 solo agrega y la 7 no toca la base. Antes de desplegar, un administrador hace los pasos A1 a A7 del
plan.

- [x] T33 La prueba que falla, y la migración del registro de migraciones
  aplicadas. Cumple: RNF-PRO-05. Hecho cuando: `migrar.test.ts` falla solo
  por el migrador. (hecha por FE, 2026-12-15)
- [x] T34 `paquetes/base/migrar.ts`, con «solo mirar», la marca de la base y
  la siembra del Perú. Necesita: T33. Cumple: RNF-PRO-05. Hecho cuando:
  `migrar.test.ts` pasa. (hecha por FE, 2026-12-15)
- [x] T35 El flujo `migraciones-talento.yml`. Necesita: T34. Cumple:
  RNF-PRO-05. Hecho cuando: en una solicitud corre su ensayo en la imagen, y
  en `main` corre en el entorno `talento`. (hecha por FE, 2026-12-15)
- [x] T36 La prueba que falla del repartidor con la dirección Talento, que es
  la del entorno y hoy es talento.coddvisor.com. Cumple: RNF-SEG-01,
  RNF-PRI-04. Hecho cuando: `repartidor/pruebas/talento.test.ts` falla, las
  pruebas de hoy pasan y ninguna prueba da por hecha una dirección provisional. (hecha por FA, 2026-12-15)
- [x] T37 El repartidor con la dirección Talento, que toma del entorno, y el
  panel opcional. Necesita: T36. Cumple: RNF-SEG-01, RNF-PRI-04. Hecho cuando:
  T36 pasa, igual que todas las del repartidor, sin tocarlas. (hecha por FA, 2026-12-15)
- [x] T38 El despliegue del Worker de Talento, llamado `coddvisor-talento`
  como el de la maqueta, con el dominio talento.coddvisor.com y sin dirección
  provisional. Necesita: T37. Cumple: RNF-SEG-01. Hecho cuando: sus pruebas
  arman la configuración de ese Worker, con `noindex` hasta abrir, sin tocar la
  de app.coddvisor.com. El mismo Worker lo confirmó la fundadora el 15-dic-2026
  (decisión 17). (hecha por FA, 2026-12-15)
- [x] T39 La prueba que falla de preparar la base de Talento. Cumple:
  RNF-PRO-05. Hecho cuando: `preparar-talento.test.ts` falla. (hecha por FE, 2026-12-15)
- [x] T40 Preparar, primera parte: las cuentas invitadas y quien atiende la
  cola, y se niega fuera del proyecto de Talento. Necesita: T39. Cumple: RNF-PRO-05.
  Hecho cuando: T39 pasa y repetirlo no duplica nada. (hecha por FE, 2026-12-15)
- [x] T41 Preparar, segunda parte: las claves de los roles de entrada y la
  llave del portero, con las ceremonias del sistema adaptadas. Necesita:
  T40. Cumple: RNF-PRO-05, RNF-SEG-05. Hecho cuando: su prueba pasa en la
  imagen y ninguna clave sale en el registro. (hecha por FE, 2026-12-15)
- [x] T42 El flujo `desplegar-talento-real.yml`, con `region.test.ts`, que
  publica la web real en el Worker `coddvisor-talento` y corre solo a mano
  hasta la comprobación (T49). Necesita: T3, T15, T38. Cumple: RNF-PRI-04,
  RNF-SEG-01. Hecho cuando: se niega fuera de sa-east-1, y al terminar
  comprueba la salud por el Worker, el 403 al llamar la función directo, y que
  talento.coddvisor.com responde la web real con `noindex` y no la maqueta.
  Antes de escribirlo, confirma [proveedor] que Cloudflare reemplaza el Worker
  con el dominio ya conectado, sin quitarlo; si no, se detiene y vuelve a la
  fundadora (decisión 17). La fundadora confirmó `noindex` y la primera publicación a mano
  el 15-dic-2026 (decisión 17).
  Esa publicación (A10) exige además T35 y T43: la comprobación de arriba es un
  paso del flujo que corre en A10, no condición para cerrar T42. (hecha por FA, 2026-12-15)
- [x] T43 El flujo manual `preparar-talento.yml`, que corre T40, T41
  y el guion de T17. Necesita: T17, T41. Cumple: RNF-PRO-05. Hecho cuando:
  en modo ensayo corre en verde contra la imagen. (hecha por FE, 2026-12-15)
- [ ] T44 La copia de cada noche de la base de Talento, sin los datos del
  padrón ni de su carga, con su ensayo en las solicitudes. Con la organización
  Pro (decisión 16, 15-dic-2026) ya hay copia diaria de Supabase por 7 días:
  se propone que T44 se quede por el Art. 51 (comprobar que se puede
  recuperar) y la fundadora decide si se achica. Necesita: T35.
  Cumple: RNF-PRI-04. Hecho cuando: el ensayo copia, restaura, cifra y abre,
  y la base restaurada no responde en la consulta.
- [x] T45 El asistente de IA solo lee: la prueba que falla, y después
  `.mcp.json` y `.claude/settings.json`. Cumple: RNF-SEG-05. Hecho cuando:
  `conector-solo-lectura.test.ts` pasa, y falla si se quita `--read-only`. (hecha por FE, 2026-12-16)
- [ ] T46 El aislamiento contra la base de Talento, con un flujo manual:
  siembra y prueba dentro de transacciones que se deshacen, y lo que va de
  una transacción a otra, solo leyendo. Necesita: T35, T43. Cumple:
  RNF-SEG-01. Hecho cuando: en modo ensayo corre en verde contra la imagen,
  y al terminar la imagen no tiene ninguna fila nueva.
- [ ] T47 Los documentos: «La base» del ensayo de salida trae los pasos de
  verdad, con talento.coddvisor.com y sin dirección provisional; la guía del
  administrador (`aplicaciones/servidor/supabase/LEEME.md`), con las llaves
  limitadas al proyecto de Talento y los pasos A9 y A10; y, en `empleo.md`, que
  el servidor corre en Supabase (el 403 ya va en T5). Necesita: T46. Cumple:
  RNF-PRO-05, RNF-SEG-05. Hecho cuando: `pnpm verificar` pasa.
- [ ] T48 La maqueta sale de talento.coddvisor.com, a la vista, en esta misma
  solicitud. Primero, la prueba que falla: `sistema/herramientas/desplegar/pruebas/talento.test.mjs`
  se reescribe para vigilar el flujo real y conserva cada garantía de hoy
  (solo main, entorno protegido, vigencia antes de publicar, un solo paso con
  el token, acciones fijadas por huella, una publicación a la vez), y suma que
  ningún flujo ni configuración publica `prototipos/talento`. Después se borran
  `.github/workflows/desplegar-talento.yml` y `prototipos/talento/wrangler.jsonc`,
  y se ponen al día `prototipos/talento/LEEME.md` («Publicarlo»: la maqueta ya
  no se publica y queda como diseño de referencia), `arquitectura/talento/CLAUDE.md`
  (su tabla de dónde vive la publicación) y la descripción de
  `aplicaciones/talento/package.json`. Necesita: T42. Cumple: RNF-SEG-01.
  Hecho cuando: la prueba reescrita pasa, ningún archivo de código, de
  flujos ni de pruebas nombra `desplegar-talento.yml`, y `pnpm verificar`
  pasa. Los planes de otras rondas que lo nombran (R8, R12 y R13) no se tocan
  aquí: cada uno se pone al día en su propio cambio de plan.

## Solicitud 5: la comprobación

- [ ] T49 Comprobarlo todo en la base de Talento, antes de invitar a nadie
  (`/validar`). Necesita: T26, T31, T42,
  T43, T44, T45, T46, T48. Cumple: RF-TAL-04, RF-TAL-20, RNF-SEG-01, RNF-SEG-05,
  RNF-PRO-05, RNF-PRI-04. Hecho cuando: «Cómo se comprobó» trae la prueba de
  cada punto: talento.coddvisor.com responde con la web real (no con la
  maqueta) y con `noindex`, tras la primera publicación a mano (A10); un
  negocio del equipo con RUC activo y habido publica, y un
  RUC de baja sale «no publica» en la consulta; dos noches del registro del
  reloj y una corrida repetida que anota una vez; una copia restaurada; una
  persona del equipo que, sin ayuda, entra con Google, postula y después
  queda olvidada; una cuenta no invitada que no entra; el aislamiento contra
  la base de Talento en verde, sin filas nuevas; el tamaño de la base y las
  llamadas del mes por debajo del 70 % de los topes del plan gratuito; y el
  mes siguiente sin cobro nuevo (decisión 16, 12-dic-2026).
