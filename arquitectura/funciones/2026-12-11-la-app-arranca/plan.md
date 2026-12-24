# La app arranca

Autor: DR
Fecha: 2026-12-11
Aprobó: DR, 2026-12-23

El plan de `especificacion.md`. Lo marcado «por confirmar» es conocimiento
general que su tarea comprueba primero; lo demás se comprobó en el repositorio
o en el registro de npm el 11-dic-2026.

## Lo que se construye

El código va en **tres solicitudes**, en este orden, por el candado (decisión
1):

- **S1, el taller:** las herramientas y los flujos de GitHub, sin tocar
  `aplicaciones/`, `paquetes/` ni `modulos/`.
- **S2, un solo formateador:** el núcleo, los textos, el país y Talento.
- **S3, la app abre:** la carpeta de la app y las dos LEEME.

Desde el 22-dic-2026 se suman dos solicitudes chicas, por el cambio a la
decisión 8:

- **S4, el iPhone arranca solo:** el flujo de iPhone y su prueba, sin tocar
  `aplicaciones/`, `paquetes/` ni `modulos/`.
- **S5, la LEEME:** `aplicaciones/LEEME.md`, que cuenta como código y por eso
  no va con el flujo (decisión 1).

El 23-dic-2026 la decisión 8 volvió a cambiar: el iPhone se prueba en la
computadora de quien trabaja. Se suman dos solicitudes:

- **S7, el botón:** el flujo de iPhone deja de arrancar solo, sin tocar
  `aplicaciones/`, `paquetes/` ni `modulos/`. Va con este cambio del plan.
- **S8, las tres corridas en una Mac:** el programa, los flujos y la LEEME de
  `aplicaciones/`, y con ellos T31.

Desde el 23-dic-2026 se suma una más, por la decisión 13:

- **S6, las versiones nuevas de Expo:** el archivo de Dependabot, sus pruebas
  y la guía, sin tocar `aplicaciones/`, `paquetes/` ni `modulos/`.

| Solicitud | Qué se toca | Qué cambia | Cumple |
|---|---|---|---|
| Plan | `arquitectura/bases/07-primer-alcance.md` | La fila «Habilitadores de la ola 1» (HAB-07), y HAB-02 pasa a ser uno de ellos. Va en la solicitud de este plan | — |
| S1 | `herramientas/valores-fijos/` y `biome.json` | Una regla que frena un número de decimales escrito a mano (`toFixed(2)`, `maximumFractionDigits: 2`) fuera de las pruebas; `03-nada-fijo-en-el-codigo.md` y la constitución dicen que el monorepo ya tiene ese control | PL-04 |
| S1 | `biome.json` | La regla de lo propio del teléfono (decisión 10) | FR-01, EX-08 |
| S1 | `.dependency-cruiser.cjs` | Una aplicación no importa un país; el formateador no importa un país; nadie fuera de su ruta usa la muestra; la regla de las pantallas se extiende a la app | FR-01 |
| S1 | `herramientas/` y `arquitectura/requerimientos/LEEME.md` | El reporter de jest-expo, el conversor de Maestro, la decisión de si corren los flujos, el archivo de la pausa, y el informe por ola, que espera los resultados de los flujos solo cuando corrieron (decisiones 6 y 7) | RNF-PRO-08 |
| S1 | `herramientas/equipo.json` y `herramientas/LEEME.md` | Maestro deja de ser obligatorio; Java y Android, recomendados para quien trabaja en la app (decisión 9) | RNF-PRO-08 |
| S1 | `turbo.json` | La tarea nueva `flujos`, fuera de `pnpm verificar` | RNF-PRO-08 |
| S1 | `.github/workflows/cimientos.yml` | El trabajo «App en Android», con el paso que revisa la versión para las tiendas, y la verificación lo espera (decisiones 7 y 11) | EX-19, PL-04, RNF-PRO-08 |
| S1 | `.github/workflows/app-iphone.yml` | El simulador de iPhone en macOS, a pedido y al cerrar una ola (decisión 8; S4 suma las solicitudes de la app) | EX-19, PL-04, RNF-PRO-08 |
| S2 | `paquetes/nucleo` | La lista cerrada de modos de redondeo, y las partes de un importe para mostrarlo, redondeadas a los decimales de su moneda; el comentario de `dinero.ts` y el LEEME del núcleo dicen que mostrar redondea y cobrar no (decisión 3) | PL-04, EX-19 |
| S2 | `paquetes/paises/pe` | Su formato como dato, en JSON: separadores, plantillas del importe, el símbolo de cada moneda que usa, orden de la fecha y modo de redondeo | EX-19, PL-04, FR-01 |
| S2 | `herramientas/` | La herramienta que junta el formato de cada país en un archivo generado de `textos`, sin nombrar ningún país (decisión 2) | FR-01, PL-04 |
| S2 | `paquetes/textos` | El formateador de importes, números, fechas y la raya; tres entradas: la web, la app (sin Talento) y las pruebas (con Chile); los espacios del catálogo `movil` y `formato` (decisiones 2, 4 y 12) | EX-19, PL-04, FR-01 |
| S2 | `aplicaciones/talento/src/formato.ts` | Sus funciones pasan al formateador compartido sin cambiar de nombre; `lista` se queda en la web | EX-19, FR-01 |
| S3 | `aplicaciones/movil` | La app: Expo 58, sus rutas, la pantalla de muestra con su variante, jest-expo, dos flujos de Maestro, y sus tareas `tipos`, `pruebas`, `construir` y `flujos` | EX-19, PL-04, FR-01 |
| S3 | `pnpm-workspace.yaml` | Expo y React Native en el catálogo, con la espera de 7 días y `allowBuilds` (decisión 5) | — |
| S3 | `.github/dependabot.yml` | Expo, React Native y React se suben juntos, en su propia solicitud | — |
| S3 | `.gitignore` | Lo que se genera dentro de la app | — |
| S3 | `aplicaciones/LEEME.md` y `paquetes/LEEME.md` | Las carpetas también nacen con un habilitador; `movil/` y cómo se prueba | — |
| S4 | `.github/workflows/app-iphone.yml` y `herramientas/app-en-github.test.ts` | El flujo de iPhone arranca solo en la solicitud que cambia la carpeta de la app, sus versiones, el propio flujo o el programa que corre los flujos en el aparato (decisión 8, cambio del 22-dic-2026) | RNF-PRO-08 |
| S5 | `aplicaciones/LEEME.md` | Dice cuándo corren los flujos en el simulador de iPhone | RNF-PRO-08 |
| S6 | `.github/dependabot.yml` | El grupo de Expo junta todos sus paquetes en una solicitud, y Dependabot deja de ofrecer otra línea de Expo, de React Native y de React (decisión 13) | EX-19 |
| S6 | `herramientas/` | El lector del archivo de Dependabot y del catálogo; la prueba del grupo y de las reglas; y la prueba de que el catálogo es lo que pide el Expo instalado | EX-19 |
| S6 | `herramientas/LEEME.md` y `pnpm-workspace.yaml` | La guía y el comentario del catálogo dicen cómo llegan las versiones nuevas | — |
| S7 | `.github/workflows/app-iphone.yml` y `herramientas/app-en-github.test.ts` | El flujo de iPhone arranca únicamente con el botón (decisión 8, cambio del 23-dic-2026) | RNF-PRO-08 |
| S8 | `herramientas/flujos-en-el-aparato.ts` y `.mjs`, `aplicaciones/movil/flujos/`, `aplicaciones/LEEME.md` y `herramientas/LEEME.md` | Las tres corridas en un simulador de iPhone de una Mac, con la zona puesta solo al simulador | EX-19, PL-04, RNF-PRO-08 |

**Lo que deja listo para las otras dos funciones:**

- *El tema y los componentes:* la app con jest-expo y Maestro en las dos
  plataformas, y la regla de lo propio del teléfono, que ya deja pasar a
  `paquetes/ui-movil`. Su «Terminado cuando» incluye que la muestra use el
  catálogo y que se quite la excepción de la muestra.
- *La sincronización:* el formateador recibe el país y la moneda como datos,
  así que pueden llegar por la sincronización; la hora llega como dato, lista
  para corregirla con la del servidor; la regla del teléfono tiene lugar para
  su parte de la app.

## Decisiones

**1. Tres solicitudes de código, por el candado.**
- Se decidió: S1, S2 y S3, en ese orden. S1 no toca carpetas cerradas; pone
  Maestro como no obligatorio antes de que nazca la carpeta de la app, y el
  trabajo de Android no hace nada mientras la app no exista.
- Se descartó: una sola solicitud. La revisión «Plan antes del código» frena
  una solicitud que trae código y también flujos de GitHub
  (`herramientas/plan-en-la-solicitud.ts`, `PROTEGIDOS`), y un `LEEME.md`
  dentro de `aplicaciones/` o `paquetes/` cuenta como código
  (`.claude/hooks/plan-reglas.ts`, `CERRADAS`). Por eso las dos LEEME van en
  S3 y no en la solicitud de este plan.
- Se rompe si: S3 se une antes que S1. `preparar.mjs` exigiría Maestro y
  frenaría `pnpm install` en todas las solicitudes. Por eso las tareas de S3
  necesitan las de S1.

**2. El formateador vive en `textos` y lee el país como dato (FR-01).**
- Se decidió: el formateador vive en `paquetes/textos`, que ya tiene las
  fechas de EX-19. Recibe el formato del país y la moneda como datos. Cada
  país escribe su formato en su paquete, y una herramienta los junta en un
  archivo generado de `textos` sin nombrar ningún país; una prueba exige que
  lo generado coincida con la fuente, como ya pasa en `tokens`. La web y la
  app eligen el país por su código, que es un dato del negocio. Ni la app ni
  `textos` importan el paquete de un país. El formato de cada país, con el
  símbolo de cada moneda que usa, vive en JSON y no en código: VF-05 frena un
  símbolo de moneda escrito en código, y así sigue frenándolo. El símbolo es
  del par país y moneda: en el Perú, los soles son «S/», y los dólares, lo que
  diga su dato.
- Se descartó: importar `paises/pe` desde la app, que rompe FR-01 y metería en
  el teléfono las semillas y el sueldo mínimo; una tabla de países que baja
  por la sincronización, que pide una migración y una sincronización que no
  existe, cuando la web la necesita ya; y que Talento siga con el formato del
  navegador, que daría dos fuentes para el Perú.
- Se rompe si: un país cambia su formato y una app ya instalada lo necesita
  sin una versión nueva. Entonces el formato pasa a viajar por la
  sincronización, con la misma forma.

**3. El redondeo al mostrar es un dato.**
- Se decidió: el núcleo tiene una lista cerrada de modos («mitad, lejos del
  cero», «mitad, hacia arriba» y «mitad, al par»), y el país dice cuál usa. El
  Perú usa «mitad, lejos del cero»: S/ 1.0050 se ve S/ 1.01 y −S/ 1.0050, −S/
  1.01. Se redondea con enteros, a los decimales de la moneda (PL-04), sin
  pasar por un número de coma flotante. Lo guardado no cambia. El negocio no
  lo puede cambiar (skill `personalizacion`, «Cálculo y redondeo del dinero»).
  - **Mostrar redondea; cobrar no.** `dinero.ts` dice «nada redondea» y
    RNF-INT-03, «nada redondea en silencio». Siguen valiendo para cobrar y
    guardar: lo que no se puede decir exacto sigue siendo un error con nombre.
    Mostrar no redondea en silencio: el modo es un dato a la vista, y la
    prueba 1 lo fija. T13 lo escribe en el comentario de `dinero.ts` y en el
    LEEME del núcleo.
  - **El signo** es el guion que la web usa hoy: -S/ 1.01. Un negativo que
    redondea a cero se ve S/ 0.00, sin signo.
  - **Las filas de una tabla** se muestran repartidas para que sumen el total
    que se ve. Lo hace la tabla, en `2026-12-11-tema-y-componentes-de-la-app`,
    con las partes de esta decisión.
- Se descartó: redondear con `Intl.NumberFormat`, porque que Hermes lo haga
  bien está por confirmar y cada versión de Android puede cambiar la salida; y
  el modo como columna de `nucleo.moneda`, que cambia el tipo `Moneda` del
  núcleo por algo de presentación.
- Se rompe si: un país necesita otro modo según la moneda. Entonces el dato
  pasa a la moneda.

**4. Las fechas: `Intl` solo para la hora del local.**
- Se decidió: `Intl` solo dice año, mes, día, hora y minuto en la zona del
  local, con el reloj de 24 horas. Cada parte se valida como dígitos. El orden
  y los separadores salen del formato del país: Chile escribe «11-12-2026».
  La hora («ahora») llega como un dato.
- Se descartó: dejar el patrón al idioma del aparato, que cambia según la
  versión de Android; y llevar la base de zonas horarias dentro de la app, que
  pesa (EX-20).
- Se rompe si: el Hermes de iOS no sabe partir una fecha por zona (por
  confirmar). Lo detectan las corridas del iPhone.

**5. React y Expo 58, con la espera de 7 días.**
- Se decidió: React 19.3.1, el que ya tiene el catálogo, para la web y la app.
  La app le dice a Expo que no corrija la versión de React, y una prueba exige
  que su versión mayor y menor sean las del motor de React Native. Expo: la
  versión más nueva de la línea 58 que ya cumpla los 7 días el día de S3 (hoy
  la 58.1.1; la 58.1.2 entra el 15-dic). En `allowBuilds`, `unrs-resolver`
  con `false` y su motivo, y lo que liste la primera instalación. Para un
  arreglo urgente, `minimumReleaseAgeExclude`, a la vista y con su motivo.
- Se descartó: bajar todo a React 19.3.0, que retrocede la web sin ganar nada
  (entre las dos solo cambia el texto de la versión); dos versiones de React,
  que contradice el catálogo único; y Expo 59, que sigue en prueba.
- Se rompe si: una actualización sube React a 19.4 con el motor en 19.3. Lo
  frenan la prueba de la versión y Dependabot, que no ofrece otra versión
  menor de React (decisión 13). (Cambio del 23-dic-2026: antes decía «que no
  sube React solo». Cómo llegan las versiones nuevas lo dice la decisión 13.)

**6. Los resultados de jest-expo y de Maestro llegan al informe.**
- Se decidió: un reporter de jest-expo que cumple el mismo contrato que
  `herramientas/pruebas-corridas.ts` y deja `.resultados/<carpeta>.json`. Un
  conversor que lee el JUnit de Maestro (por confirmar) y deja los resultados
  de los flujos donde el informe los busca. Los flujos son una tarea aparte,
  `flujos`, y no `e2e`: así nadie corre un emulador dentro de
  `pnpm verificar` en su computadora. El informe espera los resultados de los
  flujos solo cuando GitHub los corrió. T3 reescribe en
  `arquitectura/requerimientos/LEEME.md` la regla «Solo valen los resultados
  de esta verificación»: los flujos llegan de otro trabajo de la misma corrida,
  o de una corrida de `main` con la misma huella, y la pausa los deja saltados
  a la vista. JUnit es el informe en XML que escribe Maestro.
- Se descartó: llamar `e2e` a los flujos, porque `pnpm verificar` pediría un
  emulador a todos; y que el informe no espere los flujos, porque la
  especificación pide verlos en GitHub.
- Se rompe si: alguien escribe a mano los resultados de los flujos. Solo los
  trae el trabajo de Android de la misma corrida.

**7. El trabajo «App en Android».**
- Se decidió: un trabajo en `cimientos.yml`, con un límite de 40 minutos.
  - Corre los flujos solo si cambió la app o algo que usa: lo dice la huella
    de Turbo de la tarea `flujos`. Si una corrida de `main` ya guardó los
    resultados de esa huella, los usa.
  - Lo nativo compilado se guarda por su huella (`@expo/fingerprint`), solo
    desde `main`.
  - El emulador es Android 10 (API 29), el mínimo de RNF-POR-01. Maestro se
    baja con su versión y su suma de comprobación.
  - Los flujos corren tres veces: el Perú en la zona de Lima, Chile, y el Perú
    con el aparato en otra zona.
  - La verificación lo espera y falla si ese trabajo no terminó bien, porque
    un trabajo saltado cuenta como aprobado (por confirmar).
  - Si el emulador no arranca, se reintenta una vez.
  - Si falla seguido, un administrador pone la pausa en un archivo del
    repositorio, con su fecha y su motivo, por una solicitud. El trabajo lo lee
    de `main`, como el candado lee `candado.json`. Los flujos salen como
    saltados, el informe lo dice con su fecha y esos requerimientos no
    cuentan.
  - Un paso llama a la tarea `revisar-tienda` de la app, que no hace nada
    mientras la app no exista. Así S3 solo escribe esa tarea, sin tocar el
    flujo de GitHub, que el candado protege (decisión 11).
- Se descartó: correrlo dentro de la verificación, que corta a los 15
  minutos; decidir por las rutas cambiadas, que deja escapar lo que la app
  usa; y un trabajo final con otro nombre, que cambia la revisión obligatoria.
- Se rompe si: GitHub cambia la imagen o el emulador falla sin que cambie el
  código. La huella incluye la imagen, y existe la pausa.

**8. El iPhone se prueba en la computadora de quien trabaja.**
- Se decidió (cambio del 23-dic-2026): los flujos corren en un simulador de
  iPhone en una Mac del equipo, con el mismo programa y las mismas tres
  corridas que en Android. Los corre quien cambia la carpeta de la app, su
  versión de Expo o la forma de correr los flujos, y quien cierra una ola; el
  resultado va en «Cómo se comprobó» de su solicitud. Cuando es Dependabot
  quien sube Expo, los corre una sesión en una Mac antes de que se una: así
  entró Expo 59 el 22-dic-2026, sin pasar por un iPhone. El programa le pone la
  zona solo al simulador: no toca la hora de la Mac ni pide su clave. El flujo
  de GitHub en macOS queda con un botón, para quien no tenga una Mac: nunca
  arranca solo y nada lo espera.
- Se descartó: que arranque solo en las solicitudes de la app, como estuvo
  desde el 22-dic-2026. GitHub muchas veces no tiene una máquina que darle:
  de los cuatro intentos en la solicitud 664, tres se cortaron en la cola, a
  los 16 a 20 minutos, y el otro tardó 43. Lo único que falló en ese fue de la
  propia máquina: Maestro no alcanzó a arrancar. Y borrarlo del todo, que deja
  sin iPhone a quien no tiene una Mac.
- Se rompe si: alguien cambia la app, no corre los flujos en un iPhone y no lo
  dice: ninguna máquina lo frena. Lo ve quien aprueba, porque falta en «Cómo
  se comprobó», y a más tardar quien cierra la ola. También si el equipo
  crece y casi nadie tiene una Mac: entonces se vuelve a mirar una máquina
  propia o contratada.

**9. Maestro no es obligatorio.**
- Se decidió: Maestro, Java y Android pasan a «recomendados» desde que existe
  la app, como ya está Playwright. Quien trabaja en la web ve un aviso, no un
  freno.
- Se descartó: dejar Maestro obligatorio, que frena `pnpm install` en todas
  las solicitudes y en todas las computadoras.
- Se rompe si: nadie corre los flujos en su computadora. No pasa nada malo:
  GitHub los corre igual.

**10. La regla de lo propio del teléfono.**
- Se decidió: dos reglas de Biome. Fuera de la app y de `ui-movil`, nadie
  importa `react-native`, `expo` ni sus paquetes. Dentro de la app, ninguna
  pantalla importa directo los controles de `react-native` (`Text`,
  `TextInput`, `Pressable`, `Switch`, `Modal`, `Button` y los `Touchable`),
  salvo la carpeta de la muestra, con una excepción declarada que quita
  `2026-12-11-tema-y-componentes-de-la-app`. Un caso de control demuestra que
  las dos reglas atrapan el error.
- Se descartó: crear `ui-movil` aquí solo para la muestra, que haría dos
  diseños hasta la función siguiente, la dueña de ese paquete.
- Se rompe si: alguien mete código de producto en la muestra. Lo frenan la
  regla de que solo su ruta usa la muestra y la revisión de la versión para
  las tiendas.

**11. La muestra no llega a una tienda.**
- Se decidió: la variante de la app se fija al compilar, y la ruta de la
  muestra solo existe si la variante no es la de las tiendas. La tarea
  `revisar-tienda` de la app revisa que la versión para las tiendas no tenga
  la muestra, la zona de Chile ni textos de Talento, y el trabajo de Android
  la llama (decisión 7).
- Se descartó: esconderla con una redirección, que dejaría su código y Chile
  dentro de la app.
- Se rompe si: el compilador no quita la rama de la muestra. La revisión de la
  versión para las tiendas lo detecta.

**12. Los textos de la app, sin Talento.**
- Se decidió: el catálogo se arma por espacios, y cada entrada de `textos`
  junta los suyos: la web, con identidad, Talento y formato; la app, con
  identidad, `movil` y formato. La app no puede importar la entrada de la web.
  El commit que ordena va aparte del que cambia lo que hace.
- Se descartó: un solo catálogo, que mete Talento en el teléfono; y bajar los
  textos por red, que no funciona sin conexión.
- Se rompe si: alguien importa la entrada de la web desde la app. Lo frena la
  regla de Biome de la app.

**13. Los arreglos de Expo llegan solos y juntos; una línea nueva, a mano.**
(Decisión del 23-dic-2026.)
- Se decidió: Dependabot ofrece las versiones de la línea en uso (sus arreglos
  y sus mejoras menores), y nada más.
  - **La línea** son tres números que se eligen juntos: la versión mayor de
    Expo (58), la menor de React Native que esa línea pide (0.88) y la menor
    de React que trae el motor de React Native (19.3). Pasar a otra línea
    cambia la decisión 5: se hace a mano, entera y en su propia solicitud,
    cuando Expo la publica como estable.
  - **Lo que Dependabot no ofrece** se escribe en «ignore», con su motivo.
    Sus arreglos siguen llegando.
    - De `expo`, `expo-*`, `jest-expo` y `@expo/metro-runtime`, que llevan el
      número de la línea: la versión mayor.
    - De `@expo/fingerprint`, que lleva su propio número y cambia con la
      línea: la menor y la mayor.
    - De React Native y de `@react-native/*`: la menor y la mayor.
    - De React, de React DOM y de sus tipos: la menor y la mayor.
    - De un paquete de otros que Expo pide en una versión exacta: todo. Se
      mueve a mano cuando Expo pide otra. Hoy el catálogo no tiene ninguno.
  - **Todo Expo en una solicitud.** El grupo `expo-y-react` junta sus
    paquetes, y el grupo de menores y parches los deja fuera con los mismos
    patrones («exclude-patterns»). Así cada paquete cabe en un solo grupo, y
    el resultado no depende de cómo desempata Dependabot.
  - **El catálogo es lo que pide Expo.** Cada versión de Expo dice, en su
    `bundledNativeModules.json`, qué React Native pide y qué versión de cada
    paquete suyo. Una prueba compara con esa lista cada paquete del catálogo
    que Expo nombra. Una solicitud que sube medio Expo sale en rojo y dice
    qué paquete no coincide, llegue de Dependabot o de una persona.
  - Lo que sume después otra función (`2026-12-11-tema-y-componentes-de-la-app`,
    T25) entra con la misma regla. Es de la app lo que lleva su nombre (Expo,
    React Native, React) y lo que Expo nombra en su lista: va en el grupo de
    Expo. Si ningún patrón lo alcanza, su patrón se suma a los dos grupos. La
    prueba lo exige.
- Se descartó:
  - dejarlo como estaba y confiar en la prueba de la línea, que ya frena la
    59. Deja pasar medio Expo dentro de la 58, y cada lunes Dependabot
    volvería a ofrecer la 59 en rojo, tapando los arreglos;
  - nombrar en el grupo cada paquete, uno por uno. Funciona hoy, pero cada
    paquete nuevo de Expo pediría acordarse de sumarlo;
  - quitarle a Expo la espera de siete días. Es la que da tiempo a descubrir
    un paquete envenenado;
  - sacar Expo de Dependabot y subirlo siempre a mano. Los arreglos dejarían
    de llegar solos.
- Se rompe si:
  - React Native publica un parche antes de que Expo lo pida, o un paquete de
    Expo cumple la espera unos días antes que otro. La solicitud del grupo
    sale en rojo y dice qué paquete no coincide: se espera a la semana
    siguiente o se ajusta a mano.
  - Dependabot cambia cómo arma los grupos. Lo muestra su registro, y la
    prueba del catálogo frena igual lo que llegue a medias.
  - Otro paquete publica su línea de prueba con un número corriente mientras
    su versión estable está en la espera. Dependabot la ofrecería, como hizo
    con Expo. Se anota en «ignore» cuando pase.
  - Un paquete de otros que Expo pide con «~» (`react-native-screens`)
    publica una versión menor que esa línea de Expo no pide. La solicitud del
    grupo sale en rojo cada semana hasta frenarle la menor en «ignore»; desde
    entonces se mueve a mano. Hoy coincide.
  - Llega una versión mayor de Jest que el `jest-expo` de la línea no acepta.
    La solicitud del grupo sale en rojo en las pruebas de la app: se frena en
    «ignore», con su motivo.
  - Un arreglo de React que espera la web viaja en la solicitud del grupo. Si
    esa sale en rojo por Expo, el arreglo espera con ella.

## Pruebas

Se escriben antes del código, en este orden. Las del taller nombran
RNF-PRO-08, el informe por ola, que es de la ola 0. Ninguna nombra RNF-POR-03,
porque el informe lo contaría como probado en la ola 1.

| # | Prueba | Código | Cubre de «Terminado cuando» |
|---|---|---|---|
| 1 | El núcleo redondea: 1.0050 da 1.01, 1.0049 da 1.00 y −1.0050 da −1.01, con 0, 2, 3 y 4 decimales y con los tres modos | PL-04 | S/ 1.0050 y S/ 1.0049 |
| 2 | El formateador, el Perú y Chile con las mismas pruebas y otros datos. El Perú: «S/ 1,234.50», «S/ 1,234,567.89», «—», -S/ 1.01, y S/ 0.00 para -S/ 0.0049. Chile: «$1.234.567», sin decimales; un importe en dólares, con coma decimal; y un negativo, como lo escribe Chile | EX-19, PL-04 | Lima; Chile; el redondeo en la web |
| 3 | Mil importes al azar, comparados letra por letra con lo que la web muestra hoy, para el Perú y para Chile. Salen de la comparación los negativos que redondean a cero, que la prueba 2 fija aparte | EX-19 | Talento se ve igual |
| 4 | Las fechas: con «ahora» a las 00:30 del 13-dic en Lima, las 23:59 del 12-dic es «Ayer», las 00:01 del 13-dic es «Hoy» y el 11-dic es «11/12/2026». Repetida con el aparato en otra zona, y Chile en enero y en julio | EX-19 | «Hoy» y «Ayer»; otra zona; Chile |
| 5 | La entrada de la app no tiene textos de Talento, y la raya existe | EX-19 | La muestra con sus textos |
| 6 | Lo generado de los países es igual a su fuente, y Chile no está en el producto. Vive en la raíz, así corre cuando cambia un país aunque `textos` no cambie | FR-01, PL-04 | Chile, nunca en el producto |
| 7 | Dos casos de control: la app importa el Perú y `textos` importa un país; los dos fallan, y el repositorio real pasa | FR-01 | FR-01 |
| 8 | `toFixed(2)` y `maximumFractionDigits: 2` fallan fuera de las pruebas; con los decimales de la moneda, pasan | PL-04 | PL-04 |
| 9 | La regla de lo propio del teléfono rechaza sus casos de control | FR-01, EX-08 | El caso de control |
| 10 | El reporter, el conversor, el informe que espera los flujos, la decisión de si corren, la pausa, que nada de la app sea obligatorio, la configuración de los dos flujos de GitHub, y la versión de React | RNF-PRO-08 | El informe; no espera; nadie instala |
| 11 | Talento: sus pruebas de punta a punta, sin tocarlas | EX-19 | Talento igual |
| 12 | La muestra con jest-expo, para el Perú y Chile; y el `package.json` de la app no nombra ningún país | EX-19, PL-04, FR-01 | En la app |
| 13 | Maestro: la muestra abre | EX-19 | Abre en Android y en iPhone |
| 14 | Maestro: los formatos, con el Perú, con Chile y con el Perú en otra zona | EX-19, PL-04 | Lima, otra zona y Chile, en Android y en iPhone |
| 15 | La versión para las tiendas no tiene la muestra, Chile ni Talento | EX-19 | La muestra no llega a una dueña |
| 16 | El flujo de iPhone: su bloque «on:» entero, letra por letra, para que arranque únicamente con el botón (cambio del 23-dic-2026) | RNF-PRO-08 | El iPhone de GitHub no arranca solo |
| 17 | El catálogo de la app contra el Expo instalado: cada paquete que Expo nombra está en la versión que pide; y los paquetes de React Native y de React llevan su misma menor. Falla con React Native de otra línea, con un paquete en otra versión menor y con el catálogo que quedó en `main` el 22-dic-2026 | EX-19 | Una subida a medias sale en rojo |
| 18 | Los grupos de Dependabot: cada paquete del catálogo cabe en un solo grupo, y el de Expo junta todos los suyos. Falla con el archivo del 22-dic-2026, que dejaba once fuera | EX-19 | Lo de la app llega en una sola solicitud |
| 19 | Las reglas de «ignore»: frenan otra línea de Expo, de React Native y de React, y ninguna frena sus arreglos. Falla sin cada regla, con una regla sin tipos y con una que nombra versiones. Lo que Expo pide en una versión exacta y no es de la línea se frena entero | EX-19 | Solo llegan versiones de la línea en uso |
| 20 | El lector del archivo de Dependabot y del catálogo: acepta comentarios y comillas, y falla ante lo que no sabe leer, diciendo el renglón. También ante una clave que no conoce y ante un espacio que no es el común | EX-19 | Las tres pruebas anteriores no pasan por error |
| 21 | Las órdenes de las tres corridas en el iPhone: la zona, solo en el simulador; sin la clave ni la hora de la Mac; y la pregunta del enlace, respondida antes | RNF-PRO-08 | El iPhone se prueba en una Mac |

## Riesgos

- **El emulador falla en GitHub.** Se reintenta el arranque una vez, y existe
  la pausa a la vista (decisión 7). La base de zonas horarias del emulador
  puede estar vieja para Chile: las pruebas de Chile evitan las semanas del
  cambio de hora.
- **Hermes distinto en Android y en iOS.** `Intl` queda solo para la hora del
  local. El iPhone lo prueba en una Mac quien cambia la app (decisión 8): lo que
  se escape por otro paquete que la app usa queda para el cierre de la ola.
- **`Intl` con un texto en vez de un número.** No pasa: el importe nunca pasa
  por `Intl` (decisión 3). La prueba 3 avisa si cambia lo que muestra la web.
- **Mover el formateador rompe Talento.** Talento conserva los nombres de sus
  funciones, y lo cuidan las pruebas 3 y 11. Por eso S2 pasa por
  `/revision-adversaria`.
- **Las solicitudes esperan más.** Sin cambios en la app, unos 2 minutos más,
  por la instalación y la búsqueda de la huella. Con cambios solo de
  JavaScript, unos 8 a 12 minutos; si cambia lo nativo, 20 a 30 (por
  confirmar). El iPhone no hace esperar a ninguna: se prueba en la
  computadora de quien trabaja (decisión 8).
- **Expo con los paquetes del monorepo.** Los paquetes importan archivos `.ts`
  con su extensión y JSON con su tipo, y TypeScript 7 tiene que aceptar la
  configuración de Expo (por confirmar). La primera tarea de S3 lo prueba.
- **Dos personas a la vez.** Si dos solicitudes cambian el catálogo o lo
  generado de los países, se vuelve a generar; la prueba 6 lo exige.
- **Un servicio de fuera caído.** Si fallan GitHub, el registro de npm o el
  de Android, falla el trabajo de Android y no se pierde nada. La salida es la
  pausa del administrador.
- **Una persona sin ayuda.** Quien trabaja en la web solo ve un aviso que dice
  que es para la app. Quien trabaja en la app tiene la guía en
  `herramientas/LEEME.md`.
- **Dependabot no se puede probar antes de unir.** Lo que hace con las reglas
  nuevas se ve en su primera corrida, que arranca en el momento en que se une
  un cambio a su archivo. Hasta entonces vale lo leído en su código y en su
  registro del 22-dic-2026. Si algo sale distinto, la prueba 17 frena lo que
  llegue a medias, y la tarea T39 lo deja a la vista (decisión 13).

## Qué no cambia

- Ninguna migración, tabla, módulo, ruta del servidor ni contrato.
- Cobrar y guardar: siguen exigiendo un importe exacto (RNF-INT-03).
- `sistema/`.
- La sincronización, el tema, Uniwind y `ui-movil`: son de las otras dos
  funciones.
- Ninguna versión para las tiendas, ni su publicación.
- Ningún requerimiento, ni `olas.json`.
- Talento: cómo se ve, sus funciones de formato, sus pruebas y `lista`.
- La tarea `e2e`, la memoria de 24 horas de las demás tareas y el código de
  `preparar.mjs`, que solo cambia en sus datos.
- El tipo `Moneda` del núcleo y `nucleo.moneda`.
- La espera de siete días, y cómo llegan las versiones nuevas de lo que no es
  de la app.

## Skills y revisores

- **Skills:** `dinero-y-leyes` (el redondeo en el núcleo), `textos` (los
  espacios, la raya, «Hoy» y «Ayer»), `personalizacion` (el redondeo no lo
  cambia el negocio), `sistema-de-diseno` (la regla de lo propio del teléfono
  y dónde va cada cosa) y `pantalla` (la muestra).
- **Subagentes:** `arquitecto`, que armó este plan; `revisor-reglas-del-proyecto`
  y `verificador`.
- **`/revision-adversaria`:** sí. En S1, porque cambia una revisión obligatoria
  y en qué resultados confía el informe. En S2, porque toca dinero. En S4 y
  S5, no: no cambian una revisión obligatoria ni los resultados en que confía
  el informe. Las revisa `revisor-reglas-del-proyecto`, igual que a S7 y S8. En S6, tampoco: no
  toca código de producto ni datos. Sí cambia cómo leen las pruebas de
  Dependabot que ya había, sin cambiar lo que comprueban, y suma un lector y
  pruebas que frenan una solicitud. Por eso `revisor-reglas-del-proyecto` la
  revisa con el encargo de romper el lector y esas pruebas, con casos de
  control.
