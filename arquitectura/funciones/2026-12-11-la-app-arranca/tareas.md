# La app arranca

Autor: DR
Fecha: 2026-12-11

Las tareas de `plan.md`, en tres solicitudes y en este orden: S1 antes que S3,
porque S3 crea la carpeta de la app y sin S1 frenaría `pnpm install` en todas
las solicitudes (plan, decisión 1). Ninguna tarea de S2 ni de S3 toca un flujo
de GitHub: el candado no deja juntar código y flujos en una solicitud. Cada
tarea empieza por su prueba. Las del taller cumplen RNF-PRO-08, el informe por
ola. S4 y S5 se suman el 22-dic-2026, por el cambio a la decisión 8 del plan:
S4 toca el flujo de iPhone y ningún código; S5, solo la LEEME de
`aplicaciones/`, que cuenta como código. S6 se suma el 23-dic-2026, por la
decisión 13: toca el archivo de Dependabot, sus pruebas y la guía, y ningún
código. S7 y S8 se suman ese mismo día, por el segundo cambio a la decisión 8:
el iPhone se prueba en una Mac del equipo.

## S1, el taller

- [x] T1 El reporter de jest-expo deja `.resultados/<carpeta>.json` con el mismo contrato que `herramientas/pruebas-corridas.ts`: borra su archivo al empezar y falla si otro lo escribió. Cumple: RNF-PRO-08.
  Hecho cuando: la prueba «el reporter de jest deja el mismo archivo que el de Vitest» pasa, con una prueba que pasa, una saltada y una que falla. (hecha por FA, 2026-12-12)
- [x] T2 El conversor lee el informe JUnit de Maestro y deja los resultados de los flujos donde el informe por ola los busca. Cumple: RNF-PRO-08.
  Hecho cuando: la prueba «el conversor de Maestro lee una salida real» pasa, con un flujo que pasa y uno que falla. (hecha por FA, 2026-12-12)
- [x] T3 El informe por ola espera los resultados de los flujos solo cuando GitHub los corrió. `arquitectura/requerimientos/LEEME.md` nombra a los cuatro que escriben resultados y reescribe «Solo valen los resultados de esta verificación» para los flujos. Necesita: T1, T2. Cumple: RNF-PRO-08.
  Hecho cuando: las pruebas «sin flujos no los espera» y «con flujos y sin su archivo, frena» pasan. (hecha por FA, 2026-12-12)
- [x] T4 La decisión pura de si el trabajo de Android corre los flujos: la huella de la tarea `flujos` y los resultados guardados por `main`. Cumple: RNF-PRO-08.
  Hecho cuando: la prueba «sin cambios en la app ni en lo que usa, no corre los flujos» pasa, y su contraria también. (hecha por FA, 2026-12-12)
- [x] T5 El archivo de la pausa de los flujos, con su fecha y su motivo, que se lee de `main`; con la pausa, el informe muestra los flujos saltados y su fecha. Necesita: T3. Cumple: RNF-PRO-08.
  Hecho cuando: la prueba «con la pausa, los flujos salen saltados y el informe lo dice» pasa. (hecha por FA, 2026-12-12)
- [x] T6 En `herramientas/equipo.json`, Maestro deja de ser obligatorio, y Java y Android entran como recomendados para quien trabaja en la app; `herramientas/LEEME.md` lo explica. Cumple: RNF-PRO-08.
  Hecho cuando: la prueba «nada de la app es obligatorio» pasa. (hecha por FA, 2026-12-12)
- [x] T7 En `turbo.json`, la tarea `flujos`, fuera de `pnpm verificar`, con sus variables de entorno y los archivos nuevos que escriben resultados. Necesita: T1, T2. Cumple: RNF-PRO-08.
  Hecho cuando: la prueba de la configuración de Turbo comprueba que `pnpm verificar` no corre ninguna tarea `flujos`. (hecha por FA, 2026-12-12)
- [x] T8 La regla de valores fijos frena un número de decimales escrito a mano (`toFixed(2)`, `maximumFractionDigits: 2`) fuera de las pruebas; `03-nada-fijo-en-el-codigo.md` y la constitución dicen que el monorepo ya tiene ese control. Cumple: PL-04.
  Hecho cuando: la prueba «toFixed(2) falla y los decimales de la moneda pasan» pasa. (hecha por FA, 2026-12-12)
- [x] T9 Las reglas de dependency-cruiser: una aplicación no importa un país, el formateador no importa un país, nadie fuera de su ruta usa la muestra, y la regla de las pantallas se extiende a `aplicaciones/movil/`. Cumple: FR-01.
  Hecho cuando: la prueba de fronteras rechaza sus dos casos de control en una carpeta temporal, y el repositorio real pasa. (hecha por FA, 2026-12-12)
- [x] T10 Las reglas de Biome de lo propio del teléfono: fuera de la app y de `ui-movil` nadie importa `react-native` ni `expo`; dentro de la app ninguna pantalla importa sus controles sueltos, salvo la excepción declarada de la muestra; y la app no importa la entrada de la web de `textos`. Cumple: FR-01, EX-08.
  Hecho cuando: la prueba «lo del teléfono queda en su lugar» rechaza los casos de control de las tres reglas. (hecha por FA, 2026-12-12)
- [x] T11 El trabajo «App en Android» en `cimientos.yml`, primera parte: límite de 40 minutos, el emulador de Android 10 (API 29), la compilación con lo nativo guardado por su huella desde `main`, y Maestro con su versión y su suma de comprobación. Mientras no exista la app, no hace nada. Necesita: T4, T7. Cumple: EX-19, PL-04, RNF-PRO-08.
  Hecho cuando: la prueba que lee el flujo comprueba el límite y el emulador, y en la solicitud S1 el trabajo termina bien diciendo que no hay app que probar. (hecha por FA, 2026-12-14)
- [x] T12 El trabajo «App en Android», segunda parte: las tres corridas (el Perú, Chile y el Perú en otra zona), un reintento si el emulador no arranca, la pausa leída de `main`, y el paso que llama a la tarea `revisar-tienda` de la app, que no hace nada mientras la app no exista. Necesita: T5, T11. Cumple: EX-19, PL-04, RNF-PRO-08.
  Hecho cuando: la prueba que lee el flujo comprueba las tres corridas, el reintento, la pausa y el paso de la tienda. (hecha por FA, 2026-12-12)
- [x] T13 La verificación espera al trabajo de Android, falla si no terminó bien, y baja sus resultados antes del informe. Necesita: T3, T12. Cumple: RNF-PRO-08.
  Hecho cuando: la prueba que lee el flujo comprueba que la verificación espera y falla si el trabajo de Android no terminó bien. (hecha por FA, 2026-12-12)
- [x] T14 El flujo `app-iphone.yml` en macOS: se lanza a mano y en la solicitud que cambia `olas.json`, compila para el simulador y corre los mismos flujos. Necesita: T7. Cumple: EX-19, PL-04, RNF-PRO-08.
  Hecho cuando: la prueba que lee el flujo comprueba cuándo corre, y en GitHub, sin la app, dice que no hay app que probar. (hecha por FA, 2026-12-15)

## S2, un solo formateador

- [x] T15 El núcleo tiene la lista cerrada de modos de redondeo y las partes de un importe para mostrarlo, redondeadas a los decimales de su moneda con enteros. El comentario de `dinero.ts` y el LEEME del núcleo dicen que mostrar redondea y cobrar no. Cumple: PL-04, EX-19.
  Hecho cuando: la prueba «1.0050 da 1.01, 1.0049 da 1.00 y -1.0050 da -1.01» pasa con 0, 2, 3 y 4 decimales y con los tres modos. (hecha por FA, 2026-12-14)
- [x] T16 El Perú escribe su formato como dato, en JSON: separadores, plantillas del importe, el símbolo de cada moneda que usa, orden de la fecha y modo de redondeo. Cumple: EX-19, PL-04, FR-01.
  Hecho cuando: la prueba de la forma del formato del Perú pasa, y VF-05 sigue frenando un símbolo escrito en código. (hecha por FA, 2026-12-14)
- [x] T17 La herramienta junta el formato de cada país en el archivo generado de `textos`, sin nombrar ningún país. Su prueba vive en la raíz. Necesita: T16. Cumple: FR-01, PL-04.
  Hecho cuando: la prueba «lo generado es igual a su fuente, y Chile no está en el producto» pasa, y corre cuando solo cambia un país. (hecha por FA, 2026-12-14)
- [x] T18 Ordenar: el catálogo de `textos` se arma por espacios con una función pura, sin cambiar lo que hace. Va en su propio commit. Cumple: EX-19.
  Hecho cuando: todas las pruebas de `textos`, del servidor y de Talento pasan sin cambiarlas. (hecha por FA, 2026-12-14)
- [x] T19 El formateador de `textos` escribe el importe, el número y la raya con el formato del país y la moneda, y Chile vive solo en la entrada de pruebas. Necesita: T15, T17. Cumple: EX-19, PL-04.
  Hecho cuando: la prueba de formatos pasa para el Perú («S/ 1,234.50», «S/ 1,234,567.89», «—», -S/ 1.01, y S/ 0.00 para -S/ 0.0049) y para Chile («$1.234.567», un importe en dólares con coma decimal, y un negativo). (hecha por FA, 2026-12-14)
- [x] T20 Mil importes al azar, comparados letra por letra con lo que la web muestra hoy, para el Perú y para Chile, sin los negativos que redondean a cero. Necesita: T19. Cumple: EX-19.
  Hecho cuando: la prueba «el formateador muestra lo mismo que la web de hoy» pasa. (hecha por FA, 2026-12-14)
- [x] T21 Las fechas salen con el patrón del país; `Intl` solo da la hora del local, y «ahora» llega como dato. Necesita: T17, T18. Cumple: EX-19.
  Hecho cuando: la prueba de fechas pasa: «Hoy» y «Ayer» al cruzar la medianoche de Lima, el aparato en otra zona, y Chile en enero y en julio. (hecha por FA, 2026-12-15)
- [x] T22 Las tres entradas de `textos` (la web, la app y las pruebas) y los espacios `movil` y `formato` del catálogo. Necesita: T18. Cumple: EX-19, FR-01.
  Hecho cuando: la prueba «la entrada de la app no tiene textos de Talento, y la raya existe» pasa. (hecha por FA, 2026-12-15)
- [x] T23 Talento usa el formateador compartido, sin cambiar el nombre de sus funciones; `lista` se queda en la web. Necesita: T19, T20, T21, T22. Cumple: EX-19, FR-01.
  Hecho cuando: las pruebas de Talento, también las de punta a punta, pasan sin tocarlas. (hecha por FA, 2026-12-15)

## S3, la app abre

- [x] T24 El catálogo de `pnpm-workspace.yaml` suma Expo, React Native y jest-expo, con la espera de 7 días y `allowBuilds`; React sigue en 19.3.1; Dependabot sube Expo, React Native y React juntos. Necesita: T6. Cumple: EX-19.
  Hecho cuando: `pnpm install` pasa, y las pruebas «la versión de React es la del motor de React Native» y la de Dependabot pasan. (hecha por DR, 2026-12-15)
- [x] T25 El esqueleto de `aplicaciones/movil`: Expo Router, la variante al compilar, y una configuración que TypeScript 7 acepta. Necesita: T9, T10, T22, T24. Cumple: FR-01.
  Hecho cuando: la prueba «la app no nombra ningún país» pasa, y `pnpm verificar` revisa los tipos de la app. (hecha por DR, 2026-12-15)
- [x] T26 Las tareas de la app (`tipos`, `pruebas` con su reporter, `construir`, `flujos` y `revisar-tienda`) y lo que genera, en `.gitignore`. Necesita: T1, T25. Cumple: FR-01, RNF-PRO-08.
  Hecho cuando: `pnpm verificar` corre las pruebas de la app y su archivo de resultados llega al informe. (hecha por DR, 2026-12-15)
- [x] T27 La pantalla de muestra: un importe, uno de millones, una fecha, «Hoy», «Ayer» y un dato que falta, con sus textos del catálogo de la app. Necesita: T19, T21, T26. Cumple: EX-19, PL-04.
  Hecho cuando: la prueba de la muestra con jest-expo pasa para el Perú y para Chile, con los mismos valores que la prueba de formatos. (hecha por DR, 2026-12-15)
- [x] T28 Los flujos de Maestro: la muestra abre, y los formatos con el Perú, con Chile y con el Perú en otra zona. Necesita: T12, T27. Cumple: EX-19, PL-04.
  Hecho cuando: en la solicitud S3, el trabajo «App en Android» corre los tres flujos y el informe los muestra. (hecha por DR, 2026-12-20)
- [x] T29 La tarea `revisar-tienda` revisa que la versión para las tiendas no lleve la muestra, ni Chile, ni textos de Talento. No toca el flujo de GitHub: el paso que la llama lo dejó T12. Necesita: T12, T27. Cumple: EX-19.
  Hecho cuando: la prueba de `revisar-tienda` frena una versión con la muestra, y en la solicitud S3 el trabajo de Android la corre y pasa. (hecha por DR, 2026-12-17)
- [x] T30 `aplicaciones/LEEME.md` y `paquetes/LEEME.md`: las carpetas también nacen con un habilitador; `movil/` y cómo se prueba. Necesita: T25. Cumple: FR-01.
  Hecho cuando: las dos LEEME dicen lo que propone la propuesta, y la revisión de reglas del proyecto no encuentra nada. (hecha por DR, 2026-12-15)
- [x] T31 Las tres corridas pasan con la muestra en un simulador de iPhone. Necesita: T28. Cumple: EX-19, PL-04.
  Hecho cuando: las tres corridas terminan bien en una Mac del equipo, con la app de esa rama y un simulador recién creado. La solicitud lo dice con su registro. (hecha por DR, 2026-12-23)

## S4, el iPhone arranca solo

- [x] T32 El flujo `app-iphone.yml` arranca también en la solicitud que cambia la carpeta de la app, sus versiones, el propio flujo o el programa que corre los flujos en el aparato, sin ser una revisión obligatoria. No toca código. Necesita: T14. Cumple: RNF-PRO-08.
  Hecho cuando: la prueba que lee el flujo fija su bloque «on:» entero, exige que cada ruta exista y que el programa que corre, con todo lo que lee, esté entre ellas, y en la solicitud S4 el flujo arranca solo. (hecha por DR, 2026-12-22)

## S5, la LEEME

- [x] T33 `aplicaciones/LEEME.md` dice cuándo corren los flujos en el simulador de iPhone, como la decisión 8, y qué hacer si salen en rojo: no frenan la solicitud, y lo que arregla el flujo o su programa va en una solicitud sin código. Necesita: T32. Cumple: RNF-PRO-08.
  Hecho cuando: la LEEME lo dice, y la revisión de reglas del proyecto no encuentra nada. (hecha por DR, 2026-12-22)

## S6, las versiones nuevas de Expo

- [x] T34 El lector de `.github/dependabot.yml` y del catálogo de `pnpm-workspace.yaml`, para sus pruebas: acepta comentarios y comillas, y falla ante lo que no sabe leer. No toca código. Cumple: EX-19.
  Hecho cuando: la prueba «el lector falla ante lo que no sabe leer y dice el renglón» pasa. (hecha por DR, 2026-12-23)
- [x] T35 El catálogo de la app es lo que pide el Expo instalado. Necesita: T34. Cumple: EX-19.
  Hecho cuando: la prueba «cada paquete que Expo nombra está en la versión que pide» pasa con el catálogo de hoy, y falla con React Native de otra línea, con un paquete en otra versión menor y con el catálogo que quedó en `main` el 22-dic-2026. (hecha por DR, 2026-12-23)
- [x] T36 El grupo de Expo junta todos sus paquetes: el de menores y parches deja fuera lo que el de Expo junta. Necesita: T34. Cumple: EX-19.
  Hecho cuando: la prueba «cada paquete del catálogo cabe en un solo grupo» pasa, y falla con el archivo del 22-dic-2026. (hecha por DR, 2026-12-23)
- [x] T37 Dependabot no ofrece otra línea de Expo, de React Native ni de React, y sigue ofreciendo sus arreglos. Necesita: T34. Cumple: EX-19.
  Hecho cuando: la prueba de las reglas de «ignore» pasa, y falla sin cada regla, con una regla sin tipos y con una que nombra versiones. (hecha por DR, 2026-12-23)
- [x] T38 `herramientas/LEEME.md`, el comentario del catálogo y los del archivo de Dependabot dicen cómo llegan las versiones nuevas. Necesita: T36, T37. Cumple: EX-19.
  Hecho cuando: lo dicen, y la revisión de reglas del proyecto no encuentra nada. (hecha por DR, 2026-12-23)
- [x] T39 La primera corrida de Dependabot con las reglas nuevas, que arranca al unir S6. Se marca en una solicitud aparte, después de unir S6. Si la corrida sale distinta, esa solicitud dice qué pasó, y el arreglo va en su propio cambio. Necesita: T36, T37. Cumple: EX-19.
  Hecho cuando: en GitHub, su registro no saca ningún paquete del grupo de Expo ni ofrece otra línea; lo que ofrece de Expo llega en una sola solicitud; y esa solicitud pasa la prueba del catálogo, o la prueba dice qué paquete no coincide. (hecha por DR, 2026-12-23)

## S7, el botón del iPhone

- [x] T40 El flujo `app-iphone.yml` arranca únicamente con el botón: ninguna solicitud lo arranca, tampoco la que cierra una ola. No toca código. Necesita: T32. Cumple: RNF-PRO-08.
  Hecho cuando: la prueba que lee el flujo fija su bloque «on:» entero, sin «pull_request». (hecha por DR, 2026-12-23)

## S8, el iPhone en una Mac

- [x] T41 El programa de los flujos corre las tres corridas en el simulador de una Mac: le pone la zona solo al simulador, deja respondida la pregunta del enlace y usa el simulador que se le dice. Las dos LEEME dicen quién lo corre y cómo. Va con T31. Necesita: T28, T40. Cumple: RNF-PRO-08.
  Hecho cuando: la prueba de las órdenes pasa, ninguna pide la clave ni cambia la hora de la Mac, y las dos LEEME lo dicen. (hecha por DR, 2026-12-23)
