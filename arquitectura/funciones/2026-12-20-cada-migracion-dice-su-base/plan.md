# Cada migración dice para qué base es: plan

Autor: FA
Fecha: 2026-12-20
Aprobó: FA, 2026-12-20

## La forma, en un minuto

```text
paquetes/base/
  migraciones/                          lo ya despachado: las 64 selladas. Llega a
                                        las dos bases. Cerrada
  migraciones-comun/                    llega a las dos bases
  migraciones-talento-comunidad/        solo coddvisor-talento-comunidad
  migraciones-gestion/                  solo coddvisor-gestion; su primer archivo
                                        retira Talento
  migraciones.candado.json              sello de la base pública: lo despachado + común
                                        + talento-comunidad. No cambia en este paso
  migraciones.correcciones.json         sus correcciones (no cambia)
  migraciones-gestion.candado.json      sello de la base del ERP: lo despachado + común
                                        + gestión
  migraciones-gestion.correcciones.json []
  bases.ts                              las dos bases y migracionesDe(base)
  destinos.ts                           la lista de destinos y la revisión de la regla 6
  foto/              foto-gestion/      una foto por base
paquetes/paises/pe/semillas.ts             sembrarComunPeru, sembrarMediosPeru y
                                           sembrarPeru (las dos, como hoy)
paquetes/paises/pe/semillas-de-gestion.ts  sembrarGestionPeru: común, medios y lo
                                           que sume el ERP
```

Cada base junta tres carpetas y las ordena por la fecha del nombre de cada
archivo:

- **La base pública:** `migraciones/`, `migraciones-comun/` y
  `migraciones-talento-comunidad/`.
- **La base del ERP:** `migraciones/`, `migraciones-comun/` y
  `migraciones-gestion/`.

El lugar dice siempre a qué base va el archivo.

## Lo que se construye

| Pieza | Qué es | Cumple |
|---|---|---|
| Carpetas y `bases.ts` | Lo despachado, cerrado, y tres carpetas nuevas con su LEEME. `migracionesDe(base)` las junta. `listarMigraciones` pierde su valor por defecto | BD-15, CT-01 |
| Un sello por base | `migraciones-gestion.candado.json` y sus correcciones. `revisarCandado` corre una vez por base, contra el sello de esa base en `main`. `pnpm candado` sella las dos | BD-15, CT-01, RNF-PRO-05 |
| Revisiones entre sellos | Lo que está en los dos sellos tiene la misma huella y es exactamente lo despachado más lo común. Se frenan un archivo nuevo en lo despachado, una carpeta `migraciones*` desconocida y una subcarpeta | BD-15 |
| El retiro de Talento en la base del ERP | El primer archivo de `migraciones-gestion/`, con `-- contraer:`, su guardia, el inventario de lo que cae y su versión de `nucleo.rol_de_puertas` sin `empleo` | BD-14, BD-15, BD-16 |
| El registro de tablas cuando se retira una tabla | Una migración que contrae y retira una tabla retira también su fila de `nucleo.tabla_registrada`: el retiro quita así sus 42. `tabla_registrada` entra en `TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN`. Regla nueva: «toda tabla registrada existe» | BD-01, BD-16 |
| Base de pruebas por base | `baseMigrada(base, copias)`, con una copia guardada por base | BD-15, BD-16 |
| Nacimiento con el migrador de verdad | `nace-gestion` con `migrar()` en PGlite, y su carrera en la imagen de Supabase | BD-16, CT-01, RNF-PRO-05 |
| Una foto por base | `foto-gestion/` y la prueba de deriva entre las dos | BD-15 |
| Un verificador por base | `revisarCatalogo(consultar, base)`, con sus listas filtradas por la lista de destinos | BD-16 |
| La regla 6, de la máquina | `destinos.ts`: la lista de destinos, la revisión del texto de cada archivo y la del catálogo de cada base | BD-15, BD-16, RNF-PRO-05 |
| La siembra partida | Común, medios de cobro (hasta el paso 11) y lo del ERP. `sembrarPeru` sale igual, sentencia por sentencia | BD-16 |
| Flujos | Las rutas del flujo de Talento, del padrón y del aislamiento, lo que no vuelve a publicar Talento y la huella del sello en las pruebas | RNF-PRO-05 |
| Documentos | 02 (BD-01, BD-14, BD-15, BD-16 y la regla 6), 05 (CT-01), 00, 06 y su plantilla, 07, `CLAUDE.md` y `arquitectura/talento/CLAUDE.md`, la skill y el revisor de la base, los LEEME y la propuesta | BD-15, CT-01 |

## Decisiones

**D1. Qué recibe la base del ERP de lo que ya existe**

- **Se decidió:** recibe lo despachado entero, con las mismas huellas.
  Después, el primer archivo de `migraciones-gestion/` le retira Talento, en
  una transacción y en este orden:
  1. La guardia. Se detiene si `control.cuenta` o `control.llave_del_portero`
     tienen alguna fila, o si una tabla de Talento que no es catálogo tiene
     filas. `preparar-talento.yml` deja la llave en la base pública aunque
     nadie haya entrado; la llave no se borra (`sin_borrar`), y una base
     recién nacida no la tiene. Traba cada tabla en modo `share` antes de
     mirarla: una escritura a medias termina antes, y la guardia la ve.
  2. `drop schema empleo cascade`.
  3. `drop table` de las 13 tablas de control de Talento.
  4. Las 42 filas del registro de tablas (D13).
  5. `drop owned by` y `drop role coddvisor_puertas_empleo`.
  6. `-- reemplaza: nucleo.rol_de_puertas`, sin `empleo`.

  El archivo empieza con `-- contraer: la base del ERP nace sin Talento`.
  `cola`, `pgmq` y `coddvisor_trabajos` se quedan: no son de Talento, y el
  ERP los va a necesitar para lo que corre de fondo. Las 9 tablas del ERP que
  ya están en la base pública, `nucleo.tenant` y `control.cuenta` llegan por lo
  despachado y nacen vacías, salvo `configuracion.modulo` y
  `configuracion.modulo_de_fabrica`, que traen su fila de fábrica. `identidad` y `configuracion` llegan con sus filas
  de fábrica: los roles, los permisos, los tres planes y sus derechos. La
  siembra de los medios del ERP necesita el plan `gratis`
  (`paquetes/paises/pe/semillas.ts:178`). El ensayo dio cero tablas de Talento.
  Afuera solo cambian los permisos del rol de Talento (D7),
  `nucleo.rol_de_puertas` (D5) y las 42 filas del registro (D13). Doce
  funciones de `nucleo` e `identidad` que hoy solo ejecuta el rol de Talento,
  como `identidad.olvidar_cuenta`, quedan en la base del ERP sin nadie que las
  ejecute salvo su dueño.
- **Se descartó:**
  - **Lo despachado para siempre, sin retiro:** la base del ERP tendría 42
    tablas de Talento, y cada cambio de Talento correría también en ella. Uno
    que fallara allí frenaría la caja (R2).
  - **Un punto de partida propio:** dos copias de `nucleo` e `identidad`, unas
    4 400 líneas, que se separan con el tiempo, como ya pasó con `sistema/`.
- **Se rompe si:** en el paso 11 la entrada del ERP recibe por error la
  conexión de la base pública. El migrador no ve faltas mientras Talento no
  tenga un cambio solo suyo (`paquetes/base/migrar.ts:157-178`), y solo la
  guardia evita que el retiro corra allí. Por eso la guardia es obligatoria y
  tiene su prueba.

**D2. Un sello por base**

- **Se decidió:**
  - Cada sello lista lo que recibe su base. Un cambio común entra en los dos,
    con la misma huella.
  - `revisarCandado` corre una vez por base, contra el sello de esa base en
    `main`, sin cambiar su lógica (`paquetes/base/candado.ts:537-654`). Si
    `main` todavía no tiene el sello del ERP, se usa el de la base pública: así
    el retiro va después de todo lo despachado.
  - Una común va después de lo último de las dos bases; una de una sola base,
    después de lo último de la suya.
  - El choque en git, ensayado:

    | Dos solicitudes | Chocan en |
    |---|---|
    | Común y ERP | El sello del ERP |
    | Común y pública | El sello de la base pública |
    | ERP y ERP | El sello del ERP |
    | Común y común | Los dos sellos |
    | Pública y ERP | No chocan. Nunca llegan a la misma base |

  - El sello de la base pública queda igual, byte a byte. Esa es la prueba de
    que recibe lo mismo.
- **Se descartó:**
  - **Un solo sello:** cada solicitud del ERP chocaría con cada una de Talento
    aunque nunca lleguen a la misma base. Con 68 tareas del ERP esperando,
    habría que renombrar y volver a sellar seguido.
  - **Un sello por carpeta:** una común y una del ERP no chocan, y la base del
    ERP podría recibir una común con fecha anterior a la última suya. El
    migrador la rechaza (`migrar.ts:170-178`).
  - **Una columna de cadena en el registro:** cambia el migrador real y pide
    una migración en la base real.
- **Se rompe si:** un administrador une con «Cimientos» en rojo, o alguien
  escribe un sello a mano fuera de orden. Lo frena `candado.ts:539-543`, ahora
  en cada base.

**D3. Cuatro carpetas hermanas**

- **Se decidió:** cuatro carpetas en `@coddvisor/base`: `migraciones/` (lo
  despachado, cerrado), `migraciones-comun/`,
  `migraciones-talento-comunidad/` y `migraciones-gestion/`. Los nombres son
  los de los proyectos de Supabase y las claves de `bases.ts`. Se frenan:
  - un archivo nuevo en lo despachado. El mensaje dice: «si es solo de
    Talento, va en `migraciones-talento-comunidad/`; si es de las dos, en
    `migraciones-comun/`; si es del ERP, en `migraciones-gestion/`»;
  - una carpeta `paquetes/base/migraciones*` que no está en `bases.ts`;
  - una subcarpeta, porque `readdir` la ignora sin avisar
    (`paquetes/base/aplicar.ts:22`).
- **Se descartó:**
  - **Tres carpetas, con la de hoy para lo despachado y lo de Talento:** la
    misma carpeta diría dos cosas, y la lista del ERP necesitaría un corte por
    fecha. Una función común escrita ahí por costumbre llegaría solo a la base
    pública, y se notaría tarde.
  - **Subcarpetas de `migraciones/`:** `readdir` no las lee, y el flujo de
    Talento arrancaría con cada cambio del ERP
    (`.github/workflows/migraciones-talento.yml:28,36`).
  - **Un paquete propio:** su tarea de Turbo y su lugar en `TROZOS`
    (`herramientas/reparto.ts:20-23`), sin ganar nada.
- **Se rompe si:** una solicitud abierta antes de este paso suma un archivo a
  lo despachado y se une después sin moverlo. La frena «lo despachado está
  cerrado» si su revisión corre con este paso en `main`: un `git mv` a
  `migraciones-talento-comunidad/`, y su huella no cambia, porque el sello
  guarda el nombre. La protección de `main` no pide ponerse al día: quien une
  mira antes las solicitudes abiertas que tocan `paquetes/base/migraciones/`.
- **El costo:** quien escribe algo de Talento usa otra carpeta. Unos 10 planes
  (7 rondas de Talento y 3 funciones) nombran `paquetes/base/migraciones/`, y
  varios tienen tareas pendientes, como R16, R19 y R26. No se reescriben aquí:
  quien escriba en lo despachado recibe el mensaje que nombra la carpeta
  correcta.

**D4. La siembra del país**

- **Se decidió:**
  - `semillas.ts` se parte en `sembrarComunPeru` (la moneda y los parámetros)
    y `sembrarMediosPeru` (los medios de cobro de fábrica, hasta el paso 11).
  - `sembrarPeru` sigue siendo las dos: las mismas 15 sentencias, en el mismo
    orden (`paquetes/paises/pe/semillas.ts:189-213`). `migrar-talento.ts:60`
    no cambia.
  - Lo nuevo del ERP va solo en `semillas-de-gestion.ts`. En este paso solo lo
    usan las pruebas; el migrador del ERP del paso 11 será el tercer archivo
    que puede importar el Perú (`.dependency-cruiser.cjs:51-60`).
- **Se descartó:**
  - **Sumar lo del ERP a `sembrarPeru`:** la corrida de Talento fallaría y
    frenaría su publicación.
  - **Quitarle ya los medios a la base pública:** cambia lo que hace el
    migrador real antes de tiempo.
  - **Copiar la moneda y los parámetros:** dos copias que mantener iguales.
- **Se rompe si:** un cambio del ERP cambia la forma de
  `tesoreria.medio_de_fabrica` antes del paso 11. Lo frena la deriva (D7), que
  exige las 9 tablas iguales en las dos fotos. Las tablas nuevas de
  `tesoreria`, como la caja, nacen en `migraciones-gestion/`, y la deriva no
  las compara.

**D5. Las piezas comunes que nombran el ERP**

- **Se decidió:**
  - **`nucleo.rol_de_puertas` es de cada base.** Hoy nombra `empleo` y
    `tesoreria` (`paquetes/base/foto/nucleo.sql:1074-1085`). En la base del
    ERP la escribe el retiro. Una común no la reemplaza, y la revisión lo
    frena. Una prueba exige que las dos versiones coincidan en los esquemas
    que comparten.
  - **`identidad.encender_modulo`:** sus próximas versiones nacen en
    `migraciones-gestion/`. Es la única: las demás funciones de los módulos
    (`configuracion.modulos_del_negocio` y sus vecinas) son funciones de las
    9 tablas y se corrigen en la común, como dice el punto de abajo. Hasta
    los pasos 10 y 11 el servidor las usa en la base pública.
  - **`identidad.exigir_permiso`:** sigue común. La T20 de «Entró y salió» la
    corrige el paso 8.
  - **Las 9 tablas, hasta el paso 11:** una común puede corregir lo que falla
    en ellas (`-- reemplaza:` de sus funciones), pero no les suma tabla ni
    columna.
- **Se descartó:**
  - **Una sola función que nombra las dos bases:** choca con la regla 6
    (`arquitectura/bases/02-base-de-datos.md:1703-1704`).
  - **Volverla una tabla de esquema y rol:** pide una migración común en la
    base real ahora, y cambiar `preparar_tabla`.
  - **Leerla del nombre del rol ya:** es lo mejor a la larga, y va en su propia
    solicitud después de esta. Hacerlo antes pondría a esperar este paso por
    un cambio de seguridad en la base real.
- **Se rompe si:** cambia la firma de `rol_de_puertas` y solo se escribe en
  una carpeta. Lo frena la prueba de coincidencia.

**D6. La base de pruebas de cada base**

- **Se decidió:**
  - `baseMigrada(base: Base = "talento-comunidad", copias = …)`, con
    `aplicarMigraciones` y una copia guardada por base. La huella de la copia
    ya lleva cada nombre y su texto (`paquetes/base/pruebas/apoyo.ts:71-84`).
    Las 170 llamadas sin argumentos no cambian; el compilador encuentra las
    dos de `plantilla.test.ts`, que pasaban la carpeta de las copias.
  - Aparte, `nace-gestion.test.ts` usa `migrar()`, que sí revisa el registro,
    el sello y el orden.
  - `listarMigraciones` pierde su valor por defecto (`aplicar.ts:21`). Si no,
    desde la primera común, las 40 llamadas que hoy lo usan armarían en
    silencio una base pública sin lo común.
- **Se descartó:**
  - **Todas las bases de pruebas con `migrar()`:**
    `paquetes/base/pruebas/migrar.test.ts:87-93` compara `migrar()` contra
    `baseMigrada()`, y compararía una cosa consigo misma.
  - **Probar el ERP sobre la base pública:** las 68 tareas se construirían con
    Talento adentro.
- **Se rompe si:** con carga, migrar de cero tarda unos 38 s por base y los
  dos trozos de `@coddvisor/base` pasan su tope. Se mide en /validar; si hace
  falta, `TROZOS` sube a 3.

**D7. La foto**

- **Se decidió:**
  - `foto/` sigue siendo la de la base pública, y se suma `foto-gestion/`.
    `pnpm foto` escribe las dos, y `foto.test.ts` revisa las dos.
  - **La deriva:** todo lo que la lista de destinos marca común o de las
    cuentas, y las 9 tablas, dice lo mismo en las dos fotos, salvo una lista
    cerrada con su porqué. La lista empieza con dos entradas:
    `nucleo.rol_de_puertas`, y los permisos del rol de Talento
    `coddvisor_puertas_empleo`, que el retiro quita con `drop owned by` en
    `nucleo`, `identidad`, `configuracion` y `control`. Antes de comparar, se
    quita de las dos fotos el nombre del rol, no la línea: la foto junta
    varios roles en una línea. Una línea que da permisos solo a
    `coddvisor_puertas_empleo` sale entera; en «permisos del esquema» y en
    «la ejecutan» sale solo su nombre, y «la ejecutan:
    coddvisor_puertas_empleo» queda como «la ejecutan: solo su dueño». En
    `roles.sql` sale el rol entero. Lo mismo vale para todo rol de una sola
    base, el de cada área del ERP también: se anota con su dueño en `ROLES`
    de `destinos.ts`, en la misma solicitud que la migración que lo crea.
- **Se descartó:**
  - **Mover los 10 archivos de hoy:** chocaba con la solicitud 552, que
    editaba `foto/empleo.sql`. Ya unida, moverlos solo cambia de lugar lo que
    miran las demás solicitudes, sin ganar nada.
  - **Una foto por carpeta:** no muestra el retiro.
- **Se rompe si:** quien revisa no lee la segunda foto. Lo ayuda el revisor de
  la base, que la nombra. Tampoco ve la máquina un rol del ERP en la base
  pública: la deriva salta los de `ROLES`, y el catálogo de la base pública no
  mira roles. Lo revisa una persona.
- **El costo:** cada cambio público a una tabla de las cuentas suma una línea
  a la lista. Es a propósito: es el inventario de lo que el paso 12 tendrá
  que resolver.

**D8. El verificador y la regla 6**

- **Se decidió:** un solo dato, la lista de `destinos.ts`, con cuatro dueños:

  | Dueño | Qué es |
  |---|---|
  | `comun` | `nucleo.tabla_registrada`, `nucleo.moneda`, `nucleo.parametro_legal`, `control.migracion_aplicada`, `extensions`, `cola` y `pgmq` |
  | `cuentas` | `nucleo`, `control`, `identidad`, `portero` y, de `configuracion`, los planes y lo que trae cada uno (`plan`, `plan_del_negocio` y `derecho`), la situación tributaria (`situacion_tributaria` y `situacion_de_la_empresa`) y lo que se ofrece al registrarse (`pais_ofrecido`, `plan_en_el_registro` y `situacion_en_el_registro`) |
  | `talento-comunidad` | `empleo`, `comunidad` y las 13 tablas de control de Talento |
  | `gestion` | `tesoreria`, y de `configuracion`: `modulo*`, `regla_de_tienda*`, `traba*` y `opcion_para_anotar*`. También los esquemas del ERP que vendrán |

  Un esquema que no está en la lista es una falta. La lista se usa en dos
  lugares:
  - **En el texto de cada archivo nuevo**, con `revisarDestinos`. Lee lo que
    lee el sello, también lo que corre un `EXECUTE`, y el mensaje dice a qué
    carpeta mover el archivo.
    - Una pública no crea ni llena una tabla `gestion`, no le cambia la
      forma, no crea un esquema ni una vista `gestion`, y no crea ni
      reemplaza una función `gestion`: la corrección de una función de las 9,
      también la de un módulo, va en una común; la de
      `identidad.encender_modulo` (D5), en la del ERP.
    - Una del ERP no crea ni llena una tabla `cuentas` o `talento-comunidad`.
      Sus filas de permisos van en una común. La corrección de una función
      de las 9 va en una común; solo `identidad.encender_modulo` (D5) nace
      aquí.
    - Una común no crea un esquema de una sola base. Crea o llena solo tablas `comun`, y las filas de permisos
      aunque su código nombre una acción del ERP. Puede crear o reemplazar
      funciones de lo que la lista marca `comun` o `cuentas` (`nucleo`,
      `identidad`, `portero`, `control` y, de `configuracion`, las de los
      planes), pero no `rol_de_puertas`. No nombra nada `gestion` ni
      `talento-comunidad`, ni una tabla nacida en una carpeta de una sola
      base. Hasta el paso 11 hay una sola excepción: puede reemplazar, con
      `-- reemplaza:`, las funciones de las 9 tablas que esperan, y
      nombrarlas, sin sumarles columnas ni cambiarles la forma (D5).
  - **En el catálogo de cada base de pruebas**, con
    `revisarCatalogo(consultar, base)` (el verificador) y
    `revisarDuenos(leerCatalogo(consultar), base)` (los dueños):
    - En `revisarCatalogo`, `APERTURAS_SIN_NEGOCIO`,
      `CONTROL_QUE_APUNTA_FUERA` y `TABLAS_DE_CONTROL`
      (`paquetes/base/verificador.ts:163,182,224`) se exigen solo donde la
      lista dice. Sin eso, el ensayo dio 7 faltas falsas en la base del ERP.
    - En `revisarDuenos`, la base pública no tiene esquemas, tablas ni
      vistas `gestion` fuera de las 9 que esperan al paso 11 (las 6 de medios
      de cobro y 3 de `configuracion.modulo*`) y su esquema, y cada una sigue
      existiendo. Las funciones `gestion` las frena el texto; el catálogo no
      las mira, porque hoy hay 32 junto a las 9.
    - En `revisarDuenos`, la base del ERP no tiene ningún esquema, tabla,
      función ni rol `talento-comunidad`.
- **Se descartó:**
  - **Solo el texto:** no ve una tabla que crea después una función.
  - **Solo el catálogo:** frena tarde y no dice qué archivo puso qué.
  - **Mover lo del ERP fuera de `configuracion`:** cambia planes aprobados.
- **Se rompe si:** la lista clasifica mal un esquema nuevo (lo revisa una
  persona), o una función común lee una columna que solo existe en Talento.
  Ni el texto ni el catálogo lo ven hasta que corre; lo atrapa la base de
  pruebas del ERP.

**D9. La revisión automática de la cadena nueva**

- **Se decidió:** no hay flujo nuevo. La carrera
  `aplicaciones/servidor/pruebas/carreras/nace-gestion.test.ts`, en la imagen
  de Supabase, migra la base del ERP dos veces (la segunda no aplica nada) y
  repite el inventario del retiro. Corre en «Cimientos», que ya arranca un
  contenedor por carrera (`carreras/supabase.ts:55-73`).
- **Se descartó:**
  - **Un flujo propio:** un archivo más y la imagen fijada otra vez, sin base
    real que migrar.
  - **Compartir la fila `talento-real`:** el ERP esperaría detrás de Talento,
    contra R2.
- **Se rompe si:** las carreras dejan de correr con Docker en «Cimientos».

**D10. Las rutas del flujo de Talento y del padrón**

- **Se decidió:**
  - `migraciones-talento.yml:26-40` suma `paquetes/base/migraciones-comun/**`,
    `paquetes/base/migraciones-talento-comunidad/**`,
    `paquetes/base/bases.ts`, `aplicar.ts`, `candado.ts`, `sql.ts` y
    `paquetes/paises/pe/semillas.ts`. Se quedan `migraciones/**` y
    `migraciones.candado.json`.
  - `padron-sunat.yml:44` suma `migraciones-comun/*padron*` y
    `migraciones-talento-comunidad/*padron*`.
  - `migraciones-talento.yml` suma también `paquetes/paises/pe/padron.ts` y
    `ruc.ts`, que importa la siembra. `aislamiento-talento.yml` suma
    `migraciones-comun/**` y `migraciones-talento-comunidad/**`: una
    migración que llega a la base pública ensaya que ningún negocio vea lo
    de otro (RNF-SEG-01).
  - Los cambios de `.github/workflows/` (estos, los de D11 y D12) van en su
    propia solicitud, con sus pruebas de `herramientas/`: «Plan antes del
    código» no deja que una solicitud con código cambie un flujo. Se une
    justo después de la de código: sus pruebas leen el `bases.ts` nuevo, así
    que no puede ir antes. Entre las dos uniones, una migración en
    `migraciones-comun/` o en `migraciones-talento-comunidad/` sí se ensaya
    y migra la base real, porque cambia `migraciones.candado.json`, que el
    flujo de Talento ya mira. Lo que falta en ese rato: el ensayo del
    aislamiento y el del padrón no arrancan con las carpetas nuevas, un
    cambio en `bases.ts`, `aplicar.ts`, `candado.ts`, `sql.ts` o la siembra
    no se ensaya, y una migración solo del ERP vuelve a publicar Talento.
    Quien une las dos lo hace seguido, sin unir otra solicitud entre ellas.
- **Se descartó:** dejarlas como están. Hoy un cambio en `aplicar.ts` o en la
  siembra llega a la base real con la próxima migración de otra persona, sin
  su ensayo.
- **Se rompe si:** alguien cambia la ruta por un comodín como
  `migraciones*/**`. Lo frena una prueba en `herramientas/`.

**D11. Unir algo de la cadena del ERP no vuelve a publicar Talento**

- **Se decidió:** sumar a las rutas de `desplegar-talento-real.yml:44-60`,
  entre la última incluida y `'!**/*.md'`, que sigue última
  (`herramientas/desplegar-talento-real.test.ts:80-84`), las exclusiones
  `'!paquetes/base/migraciones-gestion/**'`,
  `'!paquetes/base/migraciones-gestion.*'`,
  `'!paquetes/base/foto-gestion/**'` y
  `'!paquetes/paises/pe/semillas-de-gestion.ts'`.
  `sistema/herramientas/desplegar/sigue-vigente.mjs:70-85` exige que las
  exclusiones vayan después de las rutas incluidas.
- **Se descartó:** dejarlo. Cada unión del ERP dejaría `/api` respondiendo 403
  unos minutos (`desplegar-talento-real.yml:20-22`).
- **Se rompe si:** la solicitud del ERP toca también `modulos/**` u otro
  paquete, que es lo normal. Entonces igual publica. Es del paso 10.

**D12. La huella de los sellos en las pruebas**

- **Se decidió:** en `cimientos.yml:169,391`,
  `CANDADO_DE_MAIN=$(git ls-tree origin/main -- paquetes/base/ | grep 'candado.json' | git hash-object --stdin)`.
  Toma todos los sellos, y no falla si uno todavía no existe en `main`. Una
  prueba en `herramientas/` exige esa forma, y que cada sello de `bases.ts`
  viva en `paquetes/base/*.candado.json`.
- **Se descartó:**
  - **`git rev-parse` de dos archivos:** falla en la primera solicitud, porque
    el sello del ERP todavía no está en `main`.
  - **Una variable más en `turbo.json`:** la guardia de
    `herramientas/memoria-de-pruebas.test.ts:287-301` no vería que falta.
- **Se rompe si:** un sello vive fuera de `paquetes/base/`. La prueba lo frena.

**D13. El registro de tablas cuando se retira una tabla**

- **Se decidió:**
  - El retiro quita de `nucleo.tabla_registrada` las 42 filas de lo que él
    mismo retira. Apaga `inmutable`, borra y lo vuelve a encender con `enable
    always`, en la misma transacción, con la forma de la excepción de olvido de
    BD-10 (`02-base-de-datos.md:1165-1168`).
  - Vale solo en una migración `-- contraer:`, y solo para las filas de las
    tablas que esa misma migración retira. La necesita también el paso 11, que
    retira las 9 tablas del ERP de la base pública, ya viva. En las dos bases
    lo cuidan dos reglas del verificador: «no está registrada»
    (`verificador.ts:278-283`) da falta si se borra la fila de una tabla que
    sigue existiendo, y la regla nueva da falta si queda una fila sin su
    tabla. Que el retiro de Talento corra solo en una base nueva lo cuida la
    guardia de D1, no esta excepción.
  - `nucleo.tabla_registrada` entra en `TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN`
    (`verificador.ts:197`). Así el verificador exige en las dos bases que su
    candado siga «siempre encendido». Hoy nada lo exige, y la foto no lo
    muestra.
  - Regla nueva: «toda tabla registrada existe». Hoy hay cero filas colgadas.
- **Se descartó:** dejar las filas. El registro afirmaría 42 tablas que no
  existen, y `preparar_tabla` no dejaría volver a crear esos nombres: da CV003
  (`paquetes/base/foto/nucleo.sql:870-871`).
- **Se rompe si:** una migración borra del registro la fila de una tabla que
  no retira. La frena «no está registrada», en las dos bases.
- **El costo:** es la primera excepción a «el registro solo se anexa» de BD-01
  (`02-base-de-datos.md:771-772`), que hoy dice que una fila registrada no se
  borra «ni siquiera por quien migra». T28 cambia esa frase, y la excepción la
  aprueba un administrador al unir este plan.

## Pruebas

| # | Prueba | Cumple |
|---|---|---|
| 1 | La lista de la base pública son exactamente las entradas de `migraciones.candado.json`, con sus huellas: lo despachado, lo común y lo público. Ningún archivo de `migraciones-gestion/` entra, también con una carpeta inventada | RNF-PRO-05, BD-15 |
| 2 | Ningún archivo de `migraciones-talento-comunidad/` entra en la lista del ERP | BD-15 |
| 3 | Lo despachado está cerrado. Una carpeta `migraciones*` desconocida o una subcarpeta es una falta. El mensaje nombra la carpeta correcta | BD-15 |
| 4 | En cada base, contra su sello de `main`: sin sellar, editada, borrada y fuera de orden | BD-15, CT-01 |
| 5 | Lo que está en los dos sellos tiene la misma huella, y es exactamente lo despachado más lo común | BD-15 |
| 6 | Una común con fecha anterior a lo último del ERP se frena. Una pública con fecha anterior a una del ERP pasa | CT-01 |
| 7 | El choque en git, en los cinco pares de D2 | CT-01 |
| 8 | Con `migrar()`: la base del ERP ya aplicó lo suyo, llega una común con fecha anterior y el migrador se niega. Renombrada, las dos bases migran. Y al revés: la base del ERP ya aplicó una común, llega una del ERP con fecha anterior y el migrador se niega | CT-01, RNF-PRO-05 |
| 9 | `sembrarPeru` da las mismas 15 sentencias, con la misma huella de hoy | RNF-PRO-05 |
| 10 | La siembra del ERP es todo o nada, y dos veces no cambia nada | BD-16 |
| 11 | Los medios de cobro se siembran y se leen igual en la base del ERP | BD-16 |
| 12 | La copia guardada es igual a migrar de cero, en cada base | BD-15 |
| 13 | El retiro quita solo lo de su inventario | BD-15 |
| 14 | La guardia frena con una fila en `empleo.aviso`, con una en `control.cuenta` y con una en `control.llave_del_portero`, y espera a una escritura a medias en vez de dejarla pasar | BD-15 |
| 15 | Toda tabla registrada existe, y `tabla_registrada` sigue «siempre encendida», en las dos bases | BD-16 |
| 16 | La base del ERP no tiene ningún esquema, tabla, función ni rol de `talento-comunidad` | BD-16 |
| 17 | En la base pública no hay esquemas, tablas ni vistas del ERP fuera de las 9 que esperan al paso 11 y su esquema, y cada una existe | BD-16 |
| 18 | El verificador da cero faltas en cada base | BD-16 |
| 19 | La regla 6 en el texto, una prueba por caso: una pública crea `tesoreria.x`; una pública llena `tesoreria.medio_de_fabrica`; una del ERP crea `control.x`; una del ERP llena `identidad.permiso`; una común nombra `ventas.venta`; una común nombra `empleo.aviso`; una común reemplaza `rol_de_puertas`; una común crea una tabla que no es `comun`; una común nombra una tabla nacida en una sola carpeta; un esquema sin dueño; una pública que crea un esquema o una vista del ERP, le cambia la forma a una tabla del ERP o crea o reemplaza una función del ERP; una del ERP que corrige una función de las 9; una común que crea un esquema de una sola base. Pasan un código de permiso escrito en una común, una común que reemplaza una función de `portero`, una corrección de las 9 tablas en una común y una de `identidad.encender_modulo` en la del ERP | RNF-PRO-05 |
| 20 | La base del ERP nace con `migrar()` en PGlite: dos corridas, y la segunda no aplica nada | BD-16 |
| 21 | Lo mismo en la imagen de Supabase, con el mismo inventario | RNF-PRO-05 |
| 22 | `migrarTalento --ensayo` anota exactamente el sello de la base pública, nada del ERP, y `empleo` sigue | RNF-PRO-05 |
| 23 | La foto de cada base dice lo mismo que sus migraciones, y cada una escribe solo en su carpeta | BD-15 |
| 24 | La deriva: lo común, lo de las cuentas y las 9 tablas, iguales en las dos fotos salvo la lista cerrada. Los roles de `ROLES` (de una sola base, como `coddvisor_puertas_empleo`) y sus permisos no cuentan como diferencia. Las dos versiones de `rol_de_puertas` coinciden en lo que comparten | BD-14, BD-15 |
| 25 | `lock_timeout` en todo archivo de las cuatro carpetas | BD-15 |
| 26 | Las rutas del flujo de Talento, del padrón y del aislamiento están, también `padron.ts` y `ruc.ts`, que importa la siembra, y ninguna es del ERP | RNF-PRO-05 |
| 27 | La publicación de Talento excluye lo del ERP, entre las rutas incluidas y `'!**/*.md'` | RNF-PRO-05 |
| 28 | `CANDADO_DE_MAIN` toma todos los sellos | RNF-PRO-05 |
| 29 | La lista de destinos y la regla 6 de 02 nombran los mismos esquemas y, en los esquemas partidos (`nucleo`, `control` y `configuracion`), las mismas tablas o prefijos | BD-15 |

## Riesgos

- **Dos personas a la vez:** lo cubre el choque por base (D2), y la revisión
  vuelve a correr al traer `main`. Dos solicitudes que cambian la lista de
  destinos chocan en `destinos.ts`.
- **Un cambio común que falla en una sola base.** Antes de unir, lo aplican
  las dos bases de pruebas y la carrera. En una base real, desde el paso 11,
  hoy no tendría salida: la excepción de BD-15 pide que la migración «nunca
  llegó a una base real» (`02-base-de-datos.md:1366-1370`), y el orden no deja
  poner nada antes de ella. El paso 11 escribe esa salida antes del primer
  cambio real del ERP.
- **Sin internet o con un servicio caído:** si la imagen de Supabase no baja,
  «Cimientos» falla, igual que hoy. Este paso no toca ninguna base real salvo
  una corrida de Talento sin cambios: al unir, el migrador real aplica cero y
  siembra sin cambiar nada (`migrar.ts:422-431`). Unir también publica
  Talento (toca `paquetes/**`): conviene unir en horas de poco tráfico.
- **Una persona sin ayuda:** si pone un archivo en la carpeta equivocada, el
  mensaje nombra la correcta. Si escribe en lo despachado, «cerrada» le dice
  adónde ir. Cada carpeta lleva un LEEME de cinco líneas, y lo dicen también
  la skill y el revisor de la base.
- **Solicitudes abiertas:**
  - La 570 da a la base el nombre `coddvisor-talento-comunidad`, el que usan
    esta función y sus carpetas, y toca 02, la propuesta y `CLAUDE.md`. Se une
    antes que esta.
  - La 523 toca `candado.ts` y 02, y hay que coordinar.
  - La 552 se unió antes: entró en lo despachado.
  - La 564 usa `baseMigrada()` y no la afecta.
- **Lo que el ERP todavía no puede:** su servidor sigue hablando con la base
  pública (`aplicaciones/servidor/src/gestion.ts:14-18`) hasta los pasos 10
  y 11.

## Qué no cambia

- **En el código:** `paquetes/base/migrar.ts`, `conexion-de-talento.ts` y
  `control.migracion_aplicada`.
- **Lo ya sellado:** las 64 migraciones,
  `migraciones.candado.json` y `migraciones.correcciones.json`.
- **Lo que hace hoy Talento:** lo que siembra su base, los trabajos del flujo
  de Talento (la imagen, el entorno, el secreto, la fila `talento-real` y
  «solo mirar») y `preparar-talento.yml`.
- **Fuera de este paso:** `sistema/`, la ficha, y las 9 tablas del ERP en la
  base pública hasta el paso 11.

## Skills y revisores

- `planear`, `base-de-datos` y `textos`, por los mensajes y los LEEME.
- El subagente `arquitecto`, porque toca varios paquetes y los flujos.
- `revisor-de-base`, por el retiro y la excepción de D13.
- `/revision-adversaria` con Opus, por la migración, el flujo que llega a la
  base real y el cambio de BD-15 y CT-01.
- `pnpm funciones`.
- La solicitud del plan y la del código se abren como borrador, y las une un
  administrador.
