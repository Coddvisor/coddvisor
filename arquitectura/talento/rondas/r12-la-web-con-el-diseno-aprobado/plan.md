# R12 La web de Talento con el diseño aprobado: el plan

Autor: FE
Fecha: 2026-12-10
Aprobó: FE, 2026-12-10

El día que Talento abra, Rosa y quien busca trabajo encuentran en la web real
las pantallas de la maqueta aprobada. La web no pierde nada de lo que ya hace.
Este plan dice cómo, sin tocar el servidor ni la base.

## Lo que se sabe antes de construir

Lo midió el subagente `arquitecto` en el código el 10-dic-2026. Cada punto
cambia algo del plan.

1. **`ui-web` solo lo usa `aplicaciones/talento`.** Es el único
   `package.json` que lo pide, y `tokens` y `ui-recetas` llegan a través de
   él. Cambiar una medida común hoy solo cambia Talento. La web del sistema y
   la app del teléfono todavía no existen, y la heredarían.
2. **La web real no se publica en ningún lado.** `desplegar-talento.yml` solo
   arma `prototipos/talento`. Por eso `main` puede quedar con unas pantallas
   rediseñadas y otras no entre solicitudes. Lo que sí sale al público: todo
   cambio en `prototipos/talento/**` se publica solo al unirse.
3. **Las pruebas de hoy ya exigen las bases.** El chequeo visual de las
   pruebas de punta a punta está en `entrevista.e2e.ts` y copiado en cinco
   archivos. Falla con más de un botón ámbar, con lo que se toca de menos de
   48 px y con sombras en reposo. La maqueta tiene las tres cosas.
4. **El JavaScript de la web pesa unos 840 KiB sin comprimir**, en un solo
   archivo, antes de R12. Zod pesa unos 329, react-dom 202, la web 85, el
   enrutador 67, y `ui-web` con sus recetas unos 37. Zod llega porque la web
   lee valores de los contratos. (Cambio del 20-dic-2026: R23 midió de nuevo,
   ya con las pantallas de R12 que había ese día: la web pesaba 905,6 KiB y sin
   Zod, 516,1.)
5. **Storybook nunca muestra el modo oscuro.** Su `preview.tsx` escribe
   `data-theme="dark"`, y las medidas leen `data-tema="oscuro"`.
6. **Las dos maquetas cortan en 760, 980 y 1200 px.** Ninguna corta en 1024,
   y las medidas comunes tienen `desktop` en 64rem (1024) y `wide` en 75rem.
7. **La cabecera cobalto no pide un color nuevo.** En oscuro, la tarjeta ya
   es cobalto, y los siete tonos de la franja ya existen como valores.
8. **El contrato acepta 20 opciones por aviso y un puesto de 120
   caracteres.** El nombre del negocio y el de la cuenta no tienen máximo.
9. **R8 y R10 esperan.** La parte web de la solicitud 5 de R8 (T38 a T41)
   necesita T35, que espera las solicitudes 1 a 6 de R10. La tarea T24 de
   R10 toca la pantalla de la cola del equipo (`equipo.tsx`).

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| Cortes 760, 980 y 1200, y los anchos de página con nombre | `paquetes/tokens/fuente/medidas.json`, su `LEEME.md` | EX-17 |
| La franja: siete papeles de color y su alto | `paquetes/tokens/fuente/claro.json`, `medidas.json`, `pruebas/marca.test.ts` | EX-17 |
| La variante `producto`, con la letra de Talento | `paquetes/tokens/fuente/resolver.json`, `producto.talento.json`, `primitivos.json`, `generar.ts`, `generado/*` | EX-17 |
| Storybook en claro y en oscuro | `paquetes/ui-web/.storybook/preview.tsx` | EX-17, EX-18 |
| Unos 25 íconos nuevos, con su licencia | `paquetes/ui-web/src/Iconos.tsx`, `paquetes/ui-web/LICENCIA-lucide.txt` | EX-18 |
| El marco: cabecera, firma, línea privada, menú de cada lado, menú de la cuenta, barra de abajo, franja y pie | `paquetes/ui-web/src/Marco.tsx`, la receta `marco` | RF-TAL-19, EX-10, EX-18, EX-26 |
| Los componentes nuevos y ampliados del catálogo (decisión 4) | `paquetes/ui-web/src/*.tsx`, sus historias, `paquetes/ui-recetas/recetas.ts` | EX-08, EX-10, EX-18 |
| El lado, la pestaña y el ancho de cada ruta | `aplicaciones/talento/src/menu.ts`, `staticData` de cada ruta, `rutas/raiz.tsx` | EX-26 |
| Lo que arma Talento con piezas del catálogo | `aplicaciones/talento/src/piezas/tarjeta-de-aviso.tsx`, `piezas/camino.tsx` | EX-08 |
| Las pantallas de quien busca trabajo, y «Para negocios» | `rutas/inicio.tsx`, `trabajos.tsx`, `mis-postulaciones.tsx`, `perfil.tsx`, `cuenta.tsx`, `entrar.tsx`, `conversacion.tsx`, `reportar.tsx`, la nueva `rutas/para-negocios.tsx` | RF-TAL-19, EX-08, EX-10, EX-18, EX-26 |
| Las pantallas del negocio y del equipo de Coddvisor | `abrir-negocio.tsx`, `avisos.tsx`, `editar-aviso.tsx`, `postulaciones.tsx`, `integrantes.tsx`, `invitacion.tsx`, `equipo.tsx`, `entrevista-del-negocio.tsx` | RF-TAL-19, EX-08, EX-10, EX-18, EX-26 |
| Los textos nuevos | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-19 |
| La maqueta y el prototipo corregidos, con su prueba | `prototipos/talento-rediseno/*`, `prototipos/talento/*`, la nueva `sistema/herramientas/maqueta-y-requerimientos.test.mjs` | RF-TAL-19, EX-08, EX-17, EX-18, EX-26 |
| La herramienta que compara la web real con la maqueta | `aplicaciones/talento/herramientas/comparar.ts`, `pruebas-e2e/escenario.ts` | EX-08 |
| El peso y la velocidad | `pruebas-e2e/peso.e2e.ts`, `aplicaciones/talento/herramientas/medir.ts` | EX-20 |
| Las pruebas que recorren todas las pantallas | `herramientas/pantallas-sin-estilos.test.ts`, `pruebas-e2e/revisar.ts`, `marco.e2e.ts`, `computadora.e2e.ts`, `datos-al-limite.e2e.ts` | RF-TAL-19, EX-17, EX-18, EX-26 |
| Los documentos | `propuestas/talento.md`, `paquetes/tokens/LEEME.md`, las guías de diseño que dicen 1024 | EX-17 |

Todos los códigos de «Cumple» tienen fila: RF-TAL-19, EX-08, EX-10, EX-17,
EX-18, EX-20 y EX-26.

## Decisiones

### 1. Solo la letra es propia de Talento

- **Se decidió** (la fundadora, el 10-dic-2026): lo demás es de todo
  Coddvisor.
  - La cabecera y el pie cobalto son un bloque con `data-tema="oscuro"` y el
    fondo de la tarjeta. No hace falta un color nuevo.
  - La franja son siete papeles de color que apuntan a los valores que ya
    existen, con su alto en `line.brand-stripe` (4 px). `marca/colores.css`
    no cambia.
  - La letra son dos valores nuevos, `font.family.grotesk` y
    `font.family.space-mono`, y una variante `producto` en `resolver.json`.
    De fábrica es `sistema`; con `talento` cambia solo `font.family.sans` y
    `font.family.mono`.
  - `generar.ts` arma `[data-producto="talento"]` dentro de la capa del tema,
    y la web lo pone en `<html>`. `aplicaciones/talento/src/estilos.css` queda
    solo con sus importaciones, y `letras.css` con los archivos de la letra.
  - Una prueba frena que la variante `talento` toque algo que no sea
    `font.family.*`.
- **Se descartó** dejar la letra en la hoja de la web, como hoy. Queda fuera
  de las medidas y sin prueba, y choca con el tema propio de cada negocio. La
  app del teléfono tendría que copiarla. También una variante con radios,
  pesos y tamaños propios: serían dos diseños.
- **Se rompe si** alguien mete un radio o un color en la variante «porque la
  maqueta lo tiene». La prueba lo frena.

### 2. Los cortes comunes son 760, 980 y 1200 px

- **Se decidió** (la fundadora, el 10-dic-2026): se suma
  `breakpoint.tablet` en 47.5rem (760), `breakpoint.desktop` pasa de 64rem a
  61.25rem (980) y `breakpoint.wide` sigue en 75rem.
- **Los anchos con nombre:**

  | Nombre | Medida |
  |---|---|
  | `size.content-wide` | 77.5rem |
  | `size.content-narrow` | 55rem |
  | `size.content-entry` | 32.5rem |
  | `size.aside` | 360 px |
  | `size.aside-narrow` | 320 px |
  | `size.master` | 420 px |
  | `size.master-narrow` | 360 px |
  | `size.inbox` | 340 px |
  | `size.panel` | 35rem |
  | `size.dialog` | 37.5rem |
  | `size.masthead` | 4rem |
  | `size.masthead-phone` | 3.625rem |

  No usan `page-*`, porque ya existe `space.page-narrow` y `generar.ts` falla
  si un nombre se repite.
- **Se descartó** sumar 760 y 980 y dejar 1024: cuatro cortes, dos a 44 px de
  distancia, y uno que ningún diseño usa.
- **Se rompe si** el menú lateral de la web del sistema necesita 1024. Será
  un cuarto corte con nombre; estos no se mueven.

### 3. Ninguna pantalla escribe clases

- **Se decidió:** todo lo que se ve distinto vive en `ui-web`. La regla «dos
  pantallas o un patrón de EX-08» decide si algo es un componente nuevo o una
  variante de uno que ya existe. Lo que arma Talento, en `src/piezas/`, solo
  junta componentes del catálogo con datos de Talento.
- **Las propiedades de `ui-web` no usan palabras de Talento**, ni `aviso` ni
  `postulacion`, porque también van a servir al sistema.
- **Se descartó** dejar que cada pantalla dibuje lo suyo con clases: sería
  otra vez un diseño por pantalla.
- **Se rompe si** una pieza del catálogo termina siendo de un solo dominio.
  Lo revisa `revisor-de-pantallas`.

### 4. Cada pieza de la especificación, en el catálogo

Cada pieza llega en la solicitud de la primera pantalla que la usa. No se une
código sin usar.

| Pieza | Qué es | Quién la usa |
|---|---|---|
| Marco con menú, barra de abajo, pie y franja | Amplía `Marco` | Todas las páginas |
| Encabezado de página: título, bajada, volver y acciones, y la portada oscura | Nuevo `Encabezado` | Todas |
| Ancho de página: ancha, angosta o de entrar; `columna` solo mientras dura la ronda | Nuevo `Pagina` | Todas |
| Menú de la cuenta y de cada fila | Nuevo `Menu` | Cabecera, Mis avisos, Su equipo |
| Iniciales en un círculo | Nuevo `Iniciales` | Cabecera, Su equipo, Postulantes |
| Avisos con tono | Amplía `AvisoFijo` con `tono`. `AvisoDeError` sigue aparte, porque se anuncia | Varias |
| Estado con ícono | Amplía `Pastilla` con `forma`; el ícono sale del tono | Mis avisos, Mis postulaciones, la cola |
| Píldoras de 48 px | Amplía `Eleccion` con `forma="pildoras"` | Entrevista, Postular, Reportar |
| Fichas | Amplía `GrupoDeCasillas` con `forma="fichas"`; siguen siendo casillas | Mi perfil |
| Tabla | Nuevo `Tabla`: esconde lo secundario por debajo de 760 px y, si no cabe, deja fija la primera columna | Mis avisos, Su equipo, la cola |
| Lista y detalle lado a lado | Nuevo `ListaYDetalle`, sin un elegido de entrada | Avisos, Postulantes |
| Dos columnas | Nuevo `DosColumnas` | Una postulación, Mi perfil, Publicar |
| Diálogo con formulario | Nuevo `Dialogo`; `Confirmacion` se rehace encima, con las mismas propiedades | Entrevista, Reportar, y después R8 |
| Mensaje pasajero | Nuevo `MensajePasajero`, con su proveedor en el marco; «Deshacer» es optativo | Silenciar |
| Tarjeta con su cifra | Nuevo `TarjetaDeCifra`, y la pieza `piezas/tarjeta-de-aviso.tsx` | Avisos y «Así se verá» |
| Camino de una postulación | Amplía `LineaDeTiempo` con un estado por paso y la variante `compacta`, y la pieza `piezas/camino.tsx` | Mis postulaciones, Una postulación |
| Barra del cupo | Nuevo `BarraDeAvance`: el texto antes y la barra después (EX-21) | Mis postulaciones |
| Pantalla vacía con ícono | Nuevo `Vacio` (EX-14) | Varias |
| Bloque con ícono y paso numerado | Amplía `Tarjeta` con `icono` y `paso` | Un aviso, Publicar |
| Barra de acción al pie | Nuevo `BarraDeAccion`, con `size.actionbar` | Un aviso, Publicar |
| Panel con pie | Amplía `PanelLateral` con `pie` | Postular, la ficha de Postulantes en el celular |
| Chat | Amplía `Conversacion` | La conversación |
| Fila que se toca entera | Amplía `ListaDeFilas` con un enlace por fila | Mis postulaciones |

### 5. Los íconos se copian de Lucide, con su licencia

- **Se decidió:** cada ícono nuevo se copia de Lucide 1.83.0, la versión que
  ya usa `bench/`, con su nombre en Lucide, en `Iconos.tsx`. La licencia ISC
  va completa en `paquetes/ui-web/LICENCIA-lucide.txt`, que hoy falta.
- **No se copian los de la maqueta.** Su nota dice que se dibujaron «al
  estilo» de Lucide, y algunos están retocados: su origen no es claro. El de Google tampoco: es el logo de otra empresa, y sigue
  `IconoEntrar`.
- **Se descartó** depender de `lucide-react`: suma un paquete, y su forma de
  recibir estilos choca con la regla de no escribir clases.
- **Se rompe si** se actualiza la versión sin cambiar la cabecera. Una prueba
  revisa que la licencia esté y que cada ícono diga su nombre en Lucide.

### 6. El menú es nativo

- **Se decidió:** el atributo `popover` del navegador, con un botón que dice
  si está abierto y una lista de enlaces o botones. Sin `popover`, el menú se
  abre dentro de la página. Se ubica con unas pocas líneas al abrir.
- **Se descartó** una librería de menús: suma peso (EX-20), y `ui-web` ya
  usa el diálogo nativo.
- **Se rompe si** el navegador del teléfono de referencia no ubica bien el
  menú. La prueba del marco lo abre a 375 px.

### 7. Cada ruta dice su lado, su pestaña y su ancho

- **Se decidió:** cada ruta lo declara en `staticData`, y `menu.ts` arma el
  menú desde ahí.
  - Las páginas que no son de ningún lado (Mi cuenta, Abrir su negocio, la
    invitación) muestran el lado de quien busca trabajo.
  - Una cuenta con los dos lados ve el menú del lado donde está, y el menú de
    la cuenta lleva al otro (aclarado el 10-dic-2026).
  - En el celular, la última pestaña es la cuenta, y queda marcada en Mi
    perfil, Mi cuenta y las páginas sin fila. Así siempre hay una sola marcada
    (EX-26).
- **Se descartó** la barra de la maqueta, que en Mi perfil no marca nada.
- **Se rompe si** una dueña en Mi cuenta cree que perdió su negocio. El menú
  de la cuenta dice «Ir a mi negocio».

### 8. La lista es la ruta madre y el detalle su hija

- **Se decidió:** así la lista no se pide otra vez ni pierde lo cargado con
  «Ver más».
  - La ficha de Postulantes pasa a `/avisos/$id/postulaciones/$postulacion`,
    y `/postulaciones/$id` lleva ahí. `PostulacionLeida` ya trae el aviso, y
    releer el mismo día no gasta otra lectura.
  - La ficha nunca se pide antes de tocarla (`preload: false`).
  - En el celular, entrar directo a un detalle no pide la lista. La lista se
    pide solo desde 980 px.
- **Se descartó** que la ruta de la ficha pida la lista aparte: la lista se
  arma de nuevo en cada toque y pierde lo cargado.
- **Se rompe si** alguien activa la carga anticipada al pasar el puntero.
  Pasar por una fila gastaría una lectura (RF-TAL-10). Una prueba lo vigila.

### 9. Los diálogos y los paneles no llevan botón ámbar

- **Se decidió:** como hoy, que ya lo prueba `componentes.test.tsx`. EX-10 se
  cuenta en todo el documento. Mientras el panel de postular está abierto, la
  barra de acción del aviso no se muestra.
- **Se descartó** contar un ámbar por capa: sería cambiar una prueba.
- **Se rompe si** alguien pone el ámbar dentro del panel, como la maqueta.
  La prueba lo frena.

### 10. «Deshacer» solo donde nadie recibió nada

- **Se decidió:** el mensaje pasajero ofrece «Deshacer» solo si el servidor
  ya tiene la operación contraria y a nadie le llegó nada. En R12 el único
  caso es silenciar una conversación.
- **Nunca lo llevan** responder, «Me interesa» ni retirar (R8 y RF-TAL-09).
- **Se descartó** el «Deshacer» de la maqueta en esas tres: deshace algo que
  ya llegó a otra persona.
- **Se rompe si** se ofrece sobre una operación sin vuelta atrás. La prueba
  de la maqueta lo cuida también ahí.

### 11. La prueba de la sección 5 vive en `sistema/`

- **Se decidió:** `sistema/herramientas/maqueta-y-requerimientos.test.mjs`,
  junto a las pruebas que ya leen la maqueta. Abre la maqueta y el prototipo
  en Chrome con `navegador-de-prueba.mjs`, y `npm run verificar` la encuentra
  sola. Cada caso trae su control, que demuestra que la prueba falla.
- **Se descartó** ponerla en `prototipos/talento-rediseno/pruebas/`: esas no
  corren en ninguna verificación.
- **Se rompe si** la maqueta cambia la clave con que guarda su estado. Se lee
  de `nucleo.js`, como hace `comparar-talento.mjs`.

### 12. Una herramienta nueva compara la web real con la maqueta

- **Se decidió:** `aplicaciones/talento/herramientas/comparar.ts`, que se
  corre con `pnpm --dir aplicaciones/talento comparar <carpeta> [pantallas]`.
  - Arranca `pruebas-e2e/servidor.ts` en un puerto libre.
  - Siembra `pruebas-e2e/escenario.ts`: un negocio, un aviso con el puesto
    más largo y varias opciones, una postulación en cada situación, una
    entrevista aceptada y una conversación.
  - Sirve la maqueta y saca capturas lado a lado a 360 y a 1280 px, en claro
    y en oscuro. Las guarda fuera del repositorio.
- **Se descartó** ampliar `comparar-talento.mjs`: vive en `sistema/`, con npm
  y otro Node, y no puede arrancar el servidor del monorepo. Cuesta copiar
  unas 70 líneas que manejan la maqueta.
- **Se rompe si** la maqueta cambia sus rutas sin avisar. La herramienta dice
  qué par no abrió.

### 13. El peso se cuenta sin comprimir, y el toque se mide aparte

- **Se decidió** (la fundadora, el 10-dic-2026, para el peso):
  - **Peso:** `pruebas-e2e/peso.e2e.ts` abre cada página sin caché y suma el
    JavaScript que baja, sin comprimir. La tarea que la escribe mide `main` y
    fija el techo en ese peso más 100 KiB para las piezas de R12. Sacar Zod es
    otra ronda, R23, antes de abrir: deja la web en 516,1 KiB (medido el
    20-dic-2026) y el techo en 570. Los 300 de EX-20 quedan como meta sin
    fecha. (Cambio del 20-dic-2026: antes decía que esa ronda bajaba a 300.)
  - **Cambio del 17-dic-2026** (la fundadora, en la solicitud de S5): el
    margen pasa de 60 a 100 KiB. S5 lo agotó por 1 KiB y faltan S4, S5b y S6,
    que suman pantallas; recortar ahora solo movía el choque a la siguiente.
    El costo: entran hasta 40 KiB más sin que la prueba avise. Lo que baja de
    verdad el peso sigue siendo sacar Zod. (Cambio del 20-dic-2026: antes decía
    que sacarlo acercaba la web a los 300; ese margen lo reemplazó el techo de
    570 KiB de R23.)
  - **Toque:** `herramientas/medir.ts` corre en Chromium a 360 px, con la CPU
    frenada cuatro veces. La red es de 1,6 Mbps, con 150 ms de ida y
    vuelta.
    Mide abrir un aviso, «Quiero postular», abrir un menú, cambiar de
    pestaña, abrir una ficha y enviar un mensaje. Da la mediana y el 95 %, y
    la meta es 200 ms o menos.
  - El toque no corre en la verificación, porque varía de una máquina a
    otra. Se anota al validar.
- **Se descartó** contar en gzip: la web ya cumpliría, y el teléfono seguiría
  leyendo 840 KiB.
- **Se rompe si** se toma la máquina frenada por el teléfono. Solo lo
  confirma una medición en un A16 o un A07 de verdad.

### 15. Publicar va en tres pasos dentro de la misma pantalla

Cambio del 22-dic-2026 (especificación, «Publicar, en tres pasos»). Aprobó
este cambio: FA, 2026-12-22.

- **Se decidió:** un solo formulario y una sola ruta, como hoy. El paso es
  estado de la pantalla: los tres siguen montados y se muestra uno. Así no se
  pierde lo escrito, el envío sigue siendo uno con su `op_id` y su versión, y
  lo guardado sin publicar no cambia. Nace en el catálogo `BarraDePasos`. El
  oficio y cada cuánto paga usan `Eleccion` en píldoras, que llega con T41.
  «Así se verá» sigue siendo `TarjetaDeAviso` en modo muestra.
- **Se descartó** una ruta por paso: partiría el borrador y el aviso guardado
  en tres y obligaría a repetir la carga. También traer los campos de la
  maqueta que el servidor no guarda: escribirían datos que se pierden.
- **Se rompe si** el servidor rechaza un campo de un paso que no se ve y la
  pantalla no vuelve a él: la dueña lee un error sin saber dónde. La prueba
  lo mira con el sueldo bajo el mínimo.
- **Riesgos:** dos pestañas y la red caída se comportan como hoy, porque el
  envío no cambia. Quien no conoce el sistema lee un paso a la vez y sabe
  cuántos faltan. No pide `/revision-adversaria`: no hay tabla, ruta, permiso
  ni dato nuevo, y el importe lo sigue validando el servidor.
- **Pruebas:** `publicar.e2e.ts` cubre los tres pasos, el paso que no avanza,
  la vuelta al paso del error y «Atrás» sin perder nada (RF-TAL-03, EX-04,
  EX-12, EX-18). Las pruebas del editor de hoy pasan de paso en paso sin
  perder ninguna comprobación.

### 14. «Coddvisor Talento» y la línea privada van en la cabecera

- **Se decidió** (la fundadora, el 10-dic-2026, «manda la base»): la línea
  privada va dentro de la cabecera, en una fila delgada. La prueba de
  `recorrido.e2e.ts` sigue igual. En el celular la firma dice «Coddvisor
  Talento» en texto, junto al gato. Entra en 360 px: unos 270 de 328 px
  disponibles, con «Publicar» y las iniciales.
- **Se descartó** llevar la línea al pie: cambia lo que comprueba la prueba.
- **Se rompe si** la firma no entra con la letra agrandada del teléfono. La
  prueba de datos al límite lo mide.

## Las solicitudes

Van una por una a `main`, sin apilarse. S4 se partió en S4a y S4b el
17-dic-2026: la fundadora pidió ver las pantallas en producción de a poco.

| # | Solicitud | Tareas de unos 30 minutos | Cuándo |
|---|---|---|---|
| S0 | El plan: la especificación aclarada, este plan y las tareas | | Esta solicitud |
| S1 | La maqueta y el prototipo dicen lo que la sección 5, con su prueba. Al unirse, publica el prototipo | Unas 8 | Después de S0, a la vez que S2: no comparten archivos |
| S2 | Los cimientos: medidas, Storybook, íconos, las pruebas que recorren todo, el peso y la herramienta de comparación | Unas 12 | Después de S0 |
| S3 | El marco y sus piezas | Unas 13 | Después de S2 |
| S5a | Mi perfil y Mi cuenta, con `DosColumnas` y las fichas: T51, T56, T57 y T58, que no necesitan nada de S4 | Unas 5 | Después de S3, antes de S4 |
| S5 | Quien busca trabajo, 2: Mis postulaciones, Una postulación y la conversación, sin Reportar: T46 a T50, T52 a T54 y T59 | Unas 8 | Después de S5a, antes de S4: no necesita nada de S4 |
| S4a | Quien busca trabajo, 1a: Avisos y Un aviso (T35 a T40), con su propia revisión de privacidad y de pantallas | Unas 6 | Después de S3 |
| S4b | Quien busca trabajo, 1b: Postular en el panel, Entrar y «Para negocios» (T41 a T45) | Unas 5 | Después de S3; T42 espera a S4a |
| S5b | Reportar en un diálogo con píldoras: T55, y la revisión de esa pantalla | Unas 2 | Después de S4b: usa `Eleccion` en píldoras (T41) |
| S6a | El negocio, 1: Abrir su negocio, Mis avisos y Publicar | Unas 10 | Después de S5 |
| S6b | El negocio, 2: Postulantes, Su equipo, la invitación y Revisión de avisos | Unas 12 | Después de S6a |
| S6c | Publicar en tres pasos (T87 a T91), por el cambio del 22-dic-2026 | Unas 5 | Después de S6a; las píldoras (T90) esperan a S4b |
| S7 | El cierre: se quita `columna`, los datos al límite, las capturas, la medición y los documentos | Unas 7 | Al final |

- **Con R8:** la parte web de su solicitud 5 espera a R10, así que lo más
  probable es que llegue después de R12. Entonces usa `Dialogo`, `Pastilla`
  y `MensajePasajero` sin «Deshacer». Si R8 llegara antes a una pantalla,
  R12 rehace esa pantalla encima de la de R8, no al revés.
- **Con R10:** la tarea T24 de R10 toca la cola del equipo. Si no se unió
  antes de S6b, la cola pasa a S7.
- **Con R13** (cambio del 20-dic-2026, a aprobar por la fundadora): la
  fundadora decidió el 20-dic-2026 adelantar dos partes de S6b que no son de
  la ola 1, primero la cola «Revisión de avisos» y después «Su equipo» y la
  invitación, para que R13 (el panel del equipo) no espere a S6a ni a S6b.
  R13 parte la `equipo.tsx` de hoy en su tarea T28 y R12 la restiliza en S6b
  (T78): va primero la que se una antes, y la otra se rehace encima, no al
  revés. La decisión no estaba escrita en ningún otro documento; esta nota y
  la de la especificación de R13 son su registro.
- **`desplegar-talento.yml` no cambia en R12.** Publicar la web real es su
  propia línea en «La lista para abrir».

## Pruebas

Cada prueba nombra su código. Primero falla, después se escribe el código.
Las pruebas de punta a punta de hoy pasan sin perder ninguna comprobación:
quien revisa cuenta los `expect` antes y después.

| Código | Prueba | Solicitud |
|---|---|---|
| RF-TAL-19 | `maqueta-y-requerimientos.test.mjs`: cada ruta de la maqueta, con cada papel, dice «Coddvisor Talento», la línea privada y el libro | S1 |
| RF-TAL-19 | `componentes.test.tsx`: el marco dice el nombre completo y la línea privada en la cabecera, y el libro en el pie | S3 |
| RF-TAL-19 | `recorrido.e2e.ts` y `revisar.ts`: axe no encuentra faltas a 375 ni a 1280 px, en claro ni en oscuro | S3 a S7 |
| EX-08 | `maqueta-y-requerimientos.test.mjs`: lo que se toca mide 48 px en la maqueta | S1 |
| EX-08 | `datos-al-limite.e2e.ts`: la tabla a 360 px esconde lo secundario y deja fija la primera columna | S6a |
| EX-08 | La herramienta de comparación abre cada par sin faltar ninguno | S2, S7 |
| EX-10 | `revisar.ts`: un solo botón ámbar por página; «Publicar» de la cabecera es secundario, también a 1280 px | S3 a S7 |
| EX-17 | `medidas`: tres cortes en orden, los anchos con nombre existen, la variante `talento` solo cambia la letra y lo generado está al día | S2 |
| EX-17 | `pantallas-sin-estilos.test.ts`: ninguna pantalla de `aplicaciones/` escribe `className`, `style` ni una hoja con valores | S2 |
| EX-17 | `maqueta-y-requerimientos.test.mjs`: la maqueta no tiene sombras en reposo ni movimientos fuera de los comunes | S1 |
| EX-18 | `historias.test.ts`: cada componente exportado tiene su historia, y Storybook usa `data-tema`. Control: con `data-theme`, falla | S2 |
| EX-18 | `marco.e2e.ts`: el menú de la cuenta se maneja con el teclado, y Escape devuelve el foco | S3 |
| EX-18 | `datos-al-limite.e2e.ts`: con el puesto de 120 caracteres, 20 opciones y nombres largos, nada se sale de su caja a 360 ni a 1280 px | S4 a S7 |
| EX-20 | `peso.e2e.ts`: cada página queda bajo el techo, sin comprimir | S2 |
| EX-20 | `medir.ts`: la mediana y el 95 % de cada toque, anotados al validar | S7 |
| EX-26 | `marco.e2e.ts`: cada ruta, a 375 y a 1280 px, con visita, persona, dueña, encargada y equipo, marca una sola pestaña y del lado correcto | S3 |
| EX-26 | `marco.e2e.ts`: una cuenta con los dos lados ve el menú del lado donde está, y el menú de la cuenta lleva al otro | S3 |

Los requerimientos que no cambian siguen probados:

- **RF-TAL-07:** la tarjeta de la lista no dice el negocio; el aviso sí, con
  su insignia. También en la maqueta (S1) y en la web (S4).
- **RF-TAL-09 y RF-TAL-12:** retirar y responder no ofrecen «Deshacer», en
  la maqueta (S1) y en la web (S5, S6b).
- **RF-TAL-10:** `computadora.e2e.ts`, a 1280 px, no abre ninguna ficha sola,
  y pasar el puntero por una fila no llama a `/leer` (S6b).
- **RF-TAL-21:** Postulantes va de la más reciente a la más antigua, sin
  «Ordenar por» (S1 y S6b).
- **Sin ayuda:** `postular.e2e.ts` y `recorrido.e2e.ts`. Una persona postula
  desde el celular, y una dueña publica y responde.

## Riesgos

- **Dos personas a la vez:**
  - Dos integrantes en Postulantes: la lista no gasta lecturas, y abrir una
    ficha sigue igual. Lo único nuevo sería pedirla antes de tocarla, y la
    decisión 8 lo impide.
  - Publicar en dos pestañas: la versión del aviso viaja igual con el armado
    nuevo, y el servidor sigue frenando a quien pisa a otro.
  - Dos rondas en los mismos archivos: el orden de «Las solicitudes».
- **El servidor caído:**
  - El menú sale de la ruta y de la cuenta. Si `/api/cuenta` no responde, se
    ve el de la visita, y nada de lo escrito se pierde.
  - La carga, el error con «Reintentar» y «no existe» van dentro del marco.
  - Nada se carga de otro sitio: la librería que la maqueta trae de un sitio
    ajeno no se copia.
- **Una persona sin contexto:**
  - La barra de abajo, con tres pestañas de 48 px o más.
  - El aviso de que abrir una ficha gasta una lectura, antes de tocarla.
  - En el celular, la barra de postular y la de pestañas juntas ocupan unos
    137 px. Se mira en la prueba sin ayuda, a 360 px.
- **Para crecer:** R12 no agrega consultas, y las listas siguen con «Ver
  más» del servidor. Un segundo país solo cambia textos del catálogo.
  Talento no funciona sin red, igual que hoy.

### Lo que se averigua al construir

- **Qué puntos de la sección 5 tiene el prototipo:** la primera tarea de S1
  lo mide con la misma prueba.
- **El nombre y la razón social más largos:** el contrato no los limita. La
  tarea de datos al límite lee la columna de la base y la consulta del RUC, y
  elige un largo.
- **Si TanStack Router puede exigir `staticData` por tipos.** Si no puede,
  una prueba recorre todas las rutas.
- **Si hay un A16 o un A07 de verdad** para medir el toque.

## Qué no cambia

- **Ningún módulo, tabla, migración ni ruta del servidor.** `modulos/*`,
  `aplicaciones/servidor`, `paquetes/base`, los contratos y OpenAPI quedan
  igual.
- **Ninguna regla de RF-TAL.**
- **`marca/colores.css`, `comparar-talento.mjs` y `desplegar-talento.yml`.**
- **Las medidas que ya existen**, salvo `breakpoint.desktop` y los siete
  papeles nuevos de la franja.
- **Lo que el negocio puede cambiar:** nada nuevo. El tema propio de cada
  negocio sigue posible, porque los componentes solo leen papeles y la
  variante `producto` queda por debajo de él. No se vuelven configurables el
  menú, los cortes, los anchos, la cabecera, la franja, la línea privada ni
  el libro.

## Skills y revisores

- **Skills:**
  - `sistema-de-diseno` y `design-taste-frontend` para cada pieza y medida;
  - `pantalla` para cada ruta;
  - `textos` para lo que se lee;
  - `personalizacion`, para confirmar que la variante convive con el tema
    del negocio.
- **Revisores:**
  - `revisor-de-pantallas` en S3 a S7;
  - `revisor-privacidad` en S4 (RF-TAL-07) y S6b (RF-TAL-10 y RF-TAL-11);
  - `/revision-adversaria` en S3 y S6b;
  - `revisor-reglas-del-proyecto` y `verificador` en todas.
- **No hacen falta:** `base-de-datos`, `ruta-de-api`, `sin-conexion` ni
  `dinero-y-leyes`.
