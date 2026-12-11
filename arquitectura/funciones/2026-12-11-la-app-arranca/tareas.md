# La app arranca

Autor: DR
Fecha: 2026-12-11

Las tareas de `plan.md`, en tres solicitudes y en este orden: S1 antes que S3,
porque S3 crea la carpeta de la app y sin S1 frenaría `pnpm install` en todas
las solicitudes (plan, decisión 1). Cada tarea empieza por su prueba. Las de
S1 que no tocan el formato cumplen EX-19 y PL-04 porque son las que hacen
correr y contar esas pruebas en el teléfono.

## S1, el taller

- [ ] T1 El reporter de jest-expo deja `.resultados/<carpeta>.json` con el mismo contrato que `herramientas/pruebas-corridas.ts`: borra su archivo al empezar y falla si otro lo escribió. Cumple: EX-19, PL-04.
  Hecho cuando: la prueba «el reporter de jest deja el mismo archivo que el de Vitest» pasa, con una prueba que pasa, una saltada y una que falla.
- [ ] T2 El conversor lee el JUnit de Maestro y deja los resultados de los flujos donde el informe los busca. Cumple: EX-19, PL-04.
  Hecho cuando: la prueba «el conversor de Maestro lee una salida real» pasa, con un flujo que pasa y uno que falla.
- [ ] T3 El informe por ola espera los resultados de los flujos solo cuando GitHub los corrió, y `arquitectura/requerimientos/LEEME.md` nombra a los cuatro que escriben resultados. Necesita: T1, T2. Cumple: EX-19, PL-04.
  Hecho cuando: las pruebas «sin flujos no los espera» y «con flujos y sin su archivo, frena» pasan.
- [ ] T4 La decisión pura de si el trabajo de Android corre los flujos: la huella de la tarea `flujos` y los resultados guardados por `main`. Cumple: EX-19, PL-04.
  Hecho cuando: la prueba «sin cambios en la app ni en lo que usa, no corre los flujos» pasa, y su contraria también.
- [ ] T5 En `herramientas/equipo.json`, Maestro deja de ser obligatorio, y Java y Android entran como recomendados para quien trabaja en la app; `herramientas/LEEME.md` lo explica. Cumple: EX-19, PL-04.
  Hecho cuando: la prueba «nada de la app es obligatorio» pasa, y `pnpm install` no pide Maestro aunque exista `aplicaciones/movil`.
- [ ] T6 En `turbo.json`, la tarea `flujos`, fuera de `pnpm verificar`, con sus variables de entorno y los archivos nuevos que escriben resultados. Necesita: T1, T2. Cumple: EX-19, PL-04.
  Hecho cuando: `pnpm verificar` no corre ninguna tarea `flujos`, y la prueba de la configuración de Turbo lo comprueba.
- [ ] T7 La regla de valores fijos frena un número de decimales escrito a mano (`toFixed(2)`, `maximumFractionDigits: 2`) fuera de las pruebas. Cumple: PL-04.
  Hecho cuando: la prueba «toFixed(2) falla y los decimales de la moneda pasan» pasa.
- [ ] T8 Las reglas de dependency-cruiser: una aplicación no importa un país, el formateador no importa un país, nadie fuera de su ruta usa la muestra, y la regla de las pantallas se extiende a `aplicaciones/movil/`. Cumple: FR-01.
  Hecho cuando: la prueba de fronteras rechaza sus dos casos de control en una carpeta temporal, y el repositorio real pasa.
- [ ] T9 Las dos reglas de Biome de lo propio del teléfono: fuera de la app y de `ui-movil` nadie importa `react-native` ni `expo`; dentro de la app ninguna pantalla importa sus controles sueltos, salvo la excepción declarada de la muestra. Cumple: FR-01, EX-08.
  Hecho cuando: la prueba «lo del teléfono queda en su lugar» rechaza los casos de control de las dos reglas.
- [ ] T10 El trabajo «App en Android» en `cimientos.yml`: límite de 40 minutos, la huella, lo nativo guardado por su huella desde `main`, el emulador de Android 10, Maestro con su versión y su suma de comprobación, y las tres corridas. Mientras no exista la app, no hace nada. Necesita: T3, T4, T6. Cumple: EX-19, PL-04.
  Hecho cuando: en la solicitud S1, el trabajo termina bien y dice que no hay app que probar.
- [ ] T11 La verificación espera al trabajo de Android, falla si no terminó bien y baja sus resultados; y la pausa a la vista con la variable del repositorio. Necesita: T10. Cumple: EX-19, PL-04.
  Hecho cuando: en la solicitud S1, la verificación espera al trabajo de Android, y la prueba «con la pausa, los flujos salen saltados y el informe lo dice» pasa.
- [ ] T12 El flujo `app-iphone.yml` en macOS: se lanza a mano y al cambiar `olas.json`, compila para el simulador y corre los mismos flujos. Necesita: T6. Cumple: EX-19, PL-04.
  Hecho cuando: lanzado a mano en la rama de S1, termina bien y dice que no hay app que probar.

## S2, un solo formateador

- [ ] T13 El núcleo tiene la lista cerrada de modos de redondeo y las partes de un importe para mostrarlo, redondeadas a los decimales de su moneda con enteros. Cumple: PL-04, EX-19.
  Hecho cuando: la prueba «1.0050 da 1.01, 1.0049 da 1.00 y −1.0050 da −1.01» pasa con 0, 2, 3 y 4 decimales y con los tres modos.
- [ ] T14 El Perú escribe su formato como dato en su paquete: separadores, plantillas del importe, orden de la fecha y modo de redondeo. Cumple: EX-19, PL-04, FR-01.
  Hecho cuando: la prueba de la forma del formato del Perú pasa.
- [ ] T15 La herramienta junta el formato de cada país en el archivo generado de `textos`, sin nombrar ningún país. Necesita: T14. Cumple: FR-01, PL-04.
  Hecho cuando: la prueba «lo generado es igual a su fuente, y Chile no está en el producto» pasa.
- [ ] T16 Ordenar: el catálogo de `textos` se arma por espacios con una función pura, sin cambiar lo que hace. Va en su propio commit. Cumple: EX-19.
  Hecho cuando: todas las pruebas de `textos`, del servidor y de Talento pasan sin cambiarlas.
- [ ] T17 El formateador de `textos` escribe el importe, el número y la raya con el formato del país y la moneda, y Chile vive solo en la entrada de pruebas. Necesita: T13, T15. Cumple: EX-19, PL-04.
  Hecho cuando: la prueba de formatos pasa para el Perú («S/ 1,234.50», «S/ 1,234,567.89», «—») y para Chile («$1.234.567»).
- [ ] T18 Mil importes al azar, comparados letra por letra con lo que la web muestra hoy, para el Perú y para Chile. Necesita: T17. Cumple: EX-19.
  Hecho cuando: la prueba «el formateador muestra lo mismo que la web de hoy» pasa.
- [ ] T19 Las fechas salen con el patrón del país; `Intl` solo da la hora del local, y «ahora» llega como dato. Necesita: T15, T16. Cumple: EX-19.
  Hecho cuando: la prueba de fechas pasa: «Hoy» y «Ayer» al cruzar la medianoche de Lima, el aparato en otra zona, y Chile en enero y en julio.
- [ ] T20 Las tres entradas de `textos` (la web, la app y las pruebas) y los espacios `movil` y `formato` del catálogo. Necesita: T16. Cumple: EX-19, FR-01.
  Hecho cuando: la prueba «la entrada de la app no tiene textos de Talento, y la raya existe» pasa.
- [ ] T21 Talento usa el formateador compartido, sin cambiar el nombre de sus funciones; `lista` se queda en la web. Necesita: T17, T18, T19. Cumple: EX-19, FR-01.
  Hecho cuando: las pruebas de Talento, también las de punta a punta, pasan sin tocarlas.

## S3, la app abre

- [ ] T22 El catálogo de `pnpm-workspace.yaml` suma Expo, React Native y jest-expo, con la espera de 7 días y `allowBuilds`; React sigue en 19.3.1; Dependabot sube Expo, React Native y React juntos. Necesita: T5. Cumple: EX-19.
  Hecho cuando: `pnpm install` pasa, y las pruebas «la versión de React es la del motor de React Native» y la de Dependabot pasan.
- [ ] T23 La carpeta `aplicaciones/movil`, con Expo Router, la variante al compilar, sus tareas `tipos`, `pruebas`, `construir` y `flujos`, y lo que genera en `.gitignore`. Necesita: T8, T9, T20, T22. Cumple: FR-01.
  Hecho cuando: la prueba «la app no nombra ningún país» pasa, y `pnpm verificar` revisa los tipos de la app.
- [ ] T24 La pantalla de muestra: un importe, uno de millones, una fecha, «Hoy», «Ayer» y un dato que falta, con sus textos del catálogo de la app. Necesita: T17, T19, T23. Cumple: EX-19, PL-04.
  Hecho cuando: la prueba de la muestra con jest-expo pasa para el Perú y para Chile, con los mismos valores que la prueba de formatos.
- [ ] T25 Los flujos de Maestro: la muestra abre, y los formatos con el Perú, con Chile y con el Perú en otra zona. Necesita: T10, T24. Cumple: EX-19, PL-04.
  Hecho cuando: en la solicitud S3, el trabajo «App en Android» corre los tres flujos y el informe los muestra.
- [ ] T26 La versión para las tiendas no lleva la muestra, ni Chile, ni textos de Talento, y el trabajo de Android lo revisa. Necesita: T11, T24. Cumple: EX-19.
  Hecho cuando: la revisión de la versión para las tiendas pasa en el trabajo de Android.
- [ ] T27 `aplicaciones/LEEME.md` y `paquetes/LEEME.md`: las carpetas también nacen con un habilitador; `movil/` y cómo se prueba. Necesita: T23. Cumple: FR-01.
  Hecho cuando: las dos LEEME dicen lo que propone la propuesta, y la revisión de reglas del proyecto no encuentra nada.
- [ ] T28 El trabajo de iPhone corre una vez con la muestra. Necesita: T12, T25. Cumple: EX-19, PL-04.
  Hecho cuando: lanzado a mano en la rama de S3, corre los tres flujos en el simulador de iPhone y terminan bien.
