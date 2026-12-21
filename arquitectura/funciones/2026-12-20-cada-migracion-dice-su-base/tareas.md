# Cada migración dice para qué base es: tareas

Autor: FA
Fecha: 2026-12-20

El código va en tres solicitudes. La primera, T1 y T2, solo ordena: toca unos
30 archivos de pruebas y chocaría con cualquier prueba nueva. La segunda
trae el resto, salvo los flujos. La tercera trae los cambios de
`.github/workflows/` (T9, T10 y T11) con sus pruebas: «Plan antes del
código» no deja que una solicitud con código cambie un flujo (D10).

- [x] T1 Ordenar: `paquetes/base/bases.ts` con las dos bases y
  `migracionesDe(base)`. `listarMigraciones` pierde su valor por defecto, y
  las llamadas de `paquetes/` pasan a `migracionesDe("talento-comunidad")`.
  Cumple: BD-15.
  Hecho cuando: `@coddvisor/base` compila
  (`pnpm --filter @coddvisor/base tipos`), sus pruebas dan lo mismo y «la
  lista de la base pública son exactamente las entradas de
  migraciones.candado.json» pasa. (hecha por FA, 2026-12-20)
- [x] T2 Ordenar: las llamadas de `aplicaciones/servidor/`, con
  `carreras/supabase.ts:70` y `src/migrar-talento.ts:15,56`. Necesita: T1.
  Cumple: BD-15.
  Hecho cuando: `git grep -n "listarMigraciones()"` sale vacío y las pruebas
  del servidor pasan. (hecha por FA, 2026-12-20)
- [x] T3 Las tres carpetas nuevas, cada una con su LEEME, y `migracionesDe`
  las junta por la fecha del nombre. Necesita: T1. Cumple: BD-15, RNF-PRO-05.
  Hecho cuando: «ningún archivo del ERP llega a la base pública» y «ninguno de
  la base pública llega al ERP» pasan, con una carpeta temporal. (hecha por FA, 2026-12-20)
- [x] T4 Lo despachado, cerrado; una carpeta `migraciones*` desconocida y una
  subcarpeta son faltas. Necesita: T3. Cumple: BD-15.
  Hecho cuando: las tres pruebas fallan con un mensaje que nombra la carpeta
  correcta. (hecha por FA, 2026-12-20)
- [x] T5 Un sello por base: `leerCandado(base)`, `revisarCandado` por base
  contra su sello de `main` (el de la base pública, si `main` no tiene el del
  ERP), y los archivos de sello y de correcciones del ERP. Los mensajes de
  `revisarCandado` (`candado.ts:541,635`) nombran el sello y las correcciones
  de su base. Necesita: T3. Cumple: BD-15, CT-01.
  Hecho cuando: sin sellar, editada, borrada y fuera de orden fallan en cada
  base, el sello de la base pública no cambia contra `origin/main`, y el
  mensaje del ERP nombra `migraciones-gestion.candado.json` y
  `migraciones-gestion.correcciones.json`. (hecha por FA, 2026-12-20)
- [x] T6 `pnpm candado` sella las dos bases. Lo que está en los dos sellos
  tiene la misma huella y es exactamente lo despachado más lo común.
  Necesita: T5. Cumple: BD-15.
  Hecho cuando: un sello armado a mano con una común en uno solo falla. (hecha por FA, 2026-12-20)
- [x] T7 El choque en git, en los cinco pares. Necesita: T6. Cumple: CT-01.
  Hecho cuando: chocan los cuatro pares que comparten base, y la pública con
  la del ERP no. (hecha por FA, 2026-12-20)
- [x] T8 `migrar-talento.ts:57` y las pruebas
  `carreras/migrar-a-la-vez.test.ts:58` y
  `estados-imposibles-migrar-talento.test.ts:25` leen el sello de la base
  pública con `leerCandado("talento-comunidad")`, y la carrera de Talento.
  Necesita: T5. Cumple: RNF-PRO-05.
  Hecho cuando: con un archivo en `migraciones-gestion/`, la carrera anota
  exactamente el sello de la base pública y `empleo` sigue. (hecha por FA, 2026-12-20)
- [x] T9 Las rutas del flujo de Talento y del padrón, con sus pruebas en
  `herramientas/`. Necesita: T3. Cumple: RNF-PRO-05.
  Hecho cuando: la prueba exige las rutas nuevas y ninguna de
  `migraciones-gestion`. (hecha por FA, 2026-12-20)
- [x] T10 `CANDADO_DE_MAIN` con `git ls-tree` en `cimientos.yml`, y su
  prueba. Necesita: T5. Cumple: RNF-PRO-05.
  Hecho cuando: la prueba falla si la línea nombra un solo archivo. (hecha por FA, 2026-12-20)
- [x] T11 Las exclusiones del ERP en `desplegar-talento-real.yml`.
  Necesita: T3. Cumple: RNF-PRO-05.
  Hecho cuando: la prueba de `herramientas/` exige las cuatro después de las
  rutas incluidas y antes de `'!**/*.md'`, que sigue última. (hecha por FA, 2026-12-20)
- [x] T12 La siembra partida: `sembrarComunPeru`, `sembrarMediosPeru` y
  `sembrarPeru`, que sigue igual. Cumple: BD-16.
  Hecho cuando: «15 sentencias, con la misma huella» pasa antes y después del
  cambio. (hecha por FA, 2026-12-20)
- [x] T13 `baseMigrada(base, copias)`, con una copia guardada por base, y
  `plantilla.test.ts` por base. Necesita: T3. Cumple: BD-15.
  Hecho cuando: «la copia es igual a migrar de cero» pasa en las dos bases. (hecha por FA, 2026-12-20)
- [x] T14 La lista de destinos en `destinos.ts`, con las 9 tablas que esperan
  al paso 11, y su prueba de forma. Necesita: T13. Cumple: BD-16.
  Hecho cuando: un esquema inventado sin dueño es una falta, y todo lo de las
  dos bases tiene dueño. (hecha por FA, 2026-12-20)
- [x] T15 Las pruebas del retiro, que fallan: la base del ERP sin nada de
  `talento-comunidad`, el inventario exacto de lo que cae y la guardia.
  Necesita: T14. Cumple: BD-16.
  Hecho cuando: fallan porque el retiro todavía no existe. (hecha por FA, 2026-12-20)
- [x] T16 El retiro, primer archivo de `migraciones-gestion/`, con
  `-- contraer:`, sellado en el sello del ERP. Necesita: T15, T6.
  Cumple: BD-14, BD-15, BD-16.
  Hecho cuando: T15 pasa, y la guardia frena con una fila en `empleo.aviso`,
  con una en `control.cuenta` y con una en `control.llave_del_portero`. (hecha por FA, 2026-12-20)
- [x] T17 Las 42 filas del registro de tablas, `tabla_registrada` en
  `TABLAS_DE_CONTROL_QUE_SOLO_SE_ANEXAN` y la regla «toda tabla registrada
  existe». Necesita: T16. Cumple: BD-01, BD-16.
  Hecho cuando: en las dos bases no queda ninguna fila colgada, `inmutable`
  sigue «siempre encendido», y preparar otra vez
  `control.lectura_del_equipo` en la base del ERP no da CV003. (hecha por FA, 2026-12-20)
- [x] T18 El verificador por base: las listas se filtran por la lista de
  destinos, y sus reglas corren en cada base. Necesita: T14, T16.
  Cumple: BD-16.
  Hecho cuando: cero faltas en cada base, y en la base pública se siguen
  exigiendo sus listas. (hecha por FA, 2026-12-20)
- [x] T19 El catálogo de la base pública: fuera de su dueño, solo las 9 que
  esperan al paso 11, y cada una existe. Necesita: T14. Cumple: BD-16.
  Hecho cuando: una tabla inventada de `tesoreria` en la base pública es una
  falta. (hecha por FA, 2026-12-20)
- [x] T20 La regla 6 en el texto, primera parte: la carpeta pública y la del
  ERP. Necesita: T14, T5. Cumple: RNF-PRO-05.
  Hecho cuando: sus cuatro casos fallan, cada uno con la carpeta a la que va. (hecha por FA, 2026-12-20)
- [x] T21 La regla 6 en el texto, segunda parte: la común. Necesita: T20.
  Cumple: RNF-PRO-05.
  Hecho cuando: los cinco casos de la común y el esquema sin dueño fallan, y
  pasan el código de permiso y la corrección de las 9 tablas. (hecha por FA, 2026-12-20)
- [x] T22 `nace-gestion` con `migrar()` en PGlite: dos corridas, y el orden
  entre las dos bases. Necesita: T16. Cumple: CT-01, BD-16.
  Hecho cuando: «el migrador se niega con una común atrasada», «el migrador
  se niega con una del ERP atrasada» y «la segunda corrida no aplica nada»
  pasan. (hecha por FA, 2026-12-20)
- [x] T23 La carrera `nace-gestion` en la imagen de Supabase. Necesita: T22.
  Cumple: RNF-PRO-05.
  Hecho cuando: pasa en Docker con el mismo inventario que en PGlite. (hecha por FA, 2026-12-20)
- [x] T24 Una foto por base: `foto-gestion/`, y `pnpm foto` escribe las dos.
  Necesita: T16. Cumple: BD-15.
  Hecho cuando: las dos fotos dicen lo mismo que sus migraciones, y cada una
  escribe solo en su carpeta. (hecha por FA, 2026-12-20)
- [x] T25 La deriva entre las dos fotos, con su lista cerrada. Necesita: T24,
  T14. Cumple: BD-14, BD-15.
  Hecho cuando: pasa con el retiro de verdad, sin más entradas que
  `rol_de_puertas` y los permisos de `coddvisor_puertas_empleo`, y una función
  común escrita solo en `migraciones-talento-comunidad/` la hace fallar. (hecha por FA, 2026-12-20)
- [x] T26 `semillas-de-gestion.ts`: la siembra del ERP es todo o nada, dos
  veces no cambia nada, y los medios funcionan en la base del ERP.
  Necesita: T12, T22. Cumple: BD-16.
  Hecho cuando: «todo o nada», «dos veces no cambia nada» y «los medios se
  leen igual» pasan. (hecha por FA, 2026-12-20)
- [x] T27 `lock_timeout` en las cuatro carpetas, y la prueba del catálogo de
  textos recorre las nuevas. Necesita: T3. Cumple: BD-15.
  Hecho cuando: un archivo sin `lock_timeout` en `migraciones-gestion/` falla. (hecha por FA, 2026-12-20)
- [x] T28 02: la frase de `rol_de_puertas` en BD-14; BD-01, con la excepción
  del registro; y BD-15 por base, con el retiro y su excepción. Necesita: T17,
  T24. Cumple: BD-01, BD-14, BD-15.
  Hecho cuando: cada frase nombra la prueba que la cumple y `pnpm verificar`
  pasa. (hecha por FA, 2026-12-20)
- [x] T29 02: BD-16 y la regla 6 pasan a la máquina. La regla 6 dice que una
  fila de permisos común puede nombrar una acción del ERP, y que lo común
  lleva las funciones de las cuentas (`nucleo`, `identidad`, `portero`,
  `control` y las de los planes). También 05 (CT-01) y 00, y la prueba que
  compara la lista de destinos con 02. Necesita: T14. Cumple: BD-16, CT-01.
  Hecho cuando: la prueba que compara la lista con 02 pasa, también tabla por
  tabla en `nucleo`, `control` y `configuracion`. (hecha por FA, 2026-12-20)
- [x] T30 06 y `.github/pull_request_template.md`, juntos. Necesita: T29.
  Cumple: RNF-PRO-05.
  Hecho cuando: `plantilla-de-solicitud.test.mjs` pasa. (hecha por FA, 2026-12-20)
- [x] T31 `CLAUDE.md`, `arquitectura/talento/CLAUDE.md` (la fila «Las
  tablas» pasa a `paquetes/base/migraciones-talento-comunidad/`), 07, la skill
  y el revisor de la base, los LEEME y la propuesta (el paso 7, el retiro
  adelantado y la fila de BD-15). Necesita: T30. Cumple: BD-15.
  Hecho cuando: ninguna regla vigente dice que la cadena es una sola ni manda
  una migración nueva a `paquetes/base/migraciones/`. (hecha por FA, 2026-12-20)
- [x] T32 /validar: `pnpm verificar` y `npm run verificar`, el sello de la
  base pública sin cambios, el ensayo del flujo de Talento (la segunda corrida
  dice «No hay migraciones nuevas»), medir los trozos de `@coddvisor/base`, y
  `revisor-de-base` y `/revision-adversaria` con Opus. Necesita: T31.
  Cumple: RNF-PRO-05.
  Hecho cuando: todo pasa y la solicitud lo dice en «Revisión independiente». (hecha por FA, 2026-12-20)
