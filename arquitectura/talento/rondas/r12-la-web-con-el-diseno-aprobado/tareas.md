# R12 La web de Talento con el diseño aprobado: las tareas

Autor: FE
Fecha: 2026-12-10

Son once solicitudes de código, una por una a `main`, sin apilarse (el plan,
«Las solicitudes», con la 4 partida en dos el 17-dic-2026; vea la solicitud
4a). La primera sale de `main` cuando esta solicitud del plan
esté unida. S1 y S2 pueden ir a la vez, porque no comparten archivos; las
demás van en orden, salvo Mi perfil y Mi cuenta (T51, T56, T57 y T58), que
van antes de S4 en su propia solicitud, S5a; y lo demás de S5, que también
va antes de S4, salvo Reportar (T55), que va después de S4 en su propia
solicitud, S5b, porque necesita sus píldoras (cambios del 17-dic-2026, en
Aclaraciones).

Cada tarea empieza por su prueba. Una prueba que se escribe antes que su
código entra marcada como falla esperada, y la tarea que la cumple le quita
la marca. Cada commit deja `pnpm verificar` y `npm run verificar` en verde.
Un commit ordena o cambia lo que hace, nunca los dos. Las pruebas de punta a
punta de hoy no pierden ninguna comprobación: quien revisa cuenta los
`expect` antes y después.

Cada pieza nueva del catálogo trae su historia en claro y en oscuro, y llega
en la solicitud de la primera pantalla que la usa. Los íconos nuevos se
copian de Lucide 1.83.0 en la tarea que los usa. Los textos nuevos van al
catálogo con su clave en la tarea que los muestra.

## Solicitud 1: la maqueta y el prototipo dicen lo que la sección 5

Al unirse, publica el prototipo en talento.coddvisor.com.

- [x] T1 La prueba `sistema/herramientas/maqueta-y-requerimientos.test.mjs`,
  con los seis puntos de la sección 5 en la maqueta y en el prototipo: la
  tarjeta pública sin el negocio; Postulantes sin ficha abierta y con el
  aviso de la lectura; sin «Ordenar por» ni «N de M requisitos»; «Coddvisor
  Talento», la línea privada y el libro en cada ruta y con cada papel; y
  responder y retirar sin «Deshacer». Cada caso con su control. Cumple:
  RF-TAL-07, RF-TAL-09, RF-TAL-10, RF-TAL-12, RF-TAL-19, RF-TAL-21. Hecho
  cuando: `npm run verificar` la corre, sus casos fallan como falla esperada
  donde hoy hay contradicción, y la solicitud anota qué puntos tiene el
  prototipo. (hecha por FA, 2026-12-11)
- [x] T2 En la misma prueba, las reglas de las bases sobre la maqueta: lo
  que se toca mide 48 px, nada lleva sombra en reposo, un enlace va
  subrayado, las letras, los pesos, los radios y los movimientos son los
  comunes, y en el celular hay una sola pestaña marcada. Necesita: T1.
  Cumple: EX-08, EX-17, EX-18, EX-26. Hecho cuando: cada falta sale con su
  pantalla, como falla esperada. (hecha por FA, 2026-12-11)
- [x] T3 La maqueta: la tarjeta de la lista pública no dice el negocio, y el
  aviso sí, con su insignia. Necesita: T1. Cumple: RF-TAL-07. Hecho cuando:
  el caso de RF-TAL-07 pasa en la maqueta sin la marca. (hecha por FA, 2026-12-11)
- [x] T4 La maqueta: Postulantes no abre ninguna ficha sola, dice antes que
  abrir una gasta una lectura, y no tiene «Ordenar por» ni el conteo de
  requisitos. Necesita: T1. Cumple: RF-TAL-10, RF-TAL-21. Hecho cuando: sus
  dos casos pasan en la maqueta sin la marca. (hecha por FA, 2026-12-11)
- [x] T5 La maqueta: responder y retirar no ofrecen «Deshacer», la firma
  dice «Coddvisor Talento» también en el celular, y la línea privada va en
  la cabecera. Necesita: T1. Cumple: RF-TAL-09, RF-TAL-12, RF-TAL-19. Hecho
  cuando: sus casos pasan en la maqueta sin la marca. (hecha por FA, 2026-12-11)
- [x] T6 La maqueta cumple las bases de T2, y en el celular la última
  pestaña es la cuenta. Necesita: T2. Cumple: EX-08, EX-17, EX-18, EX-26.
  Hecho cuando: los casos de T2 pasan sin la marca, y `comparar-talento.mjs`
  sigue abriendo cada par. (hecha por FA, 2026-12-11)
- [x] T7 El prototipo corrige los puntos que T1 encontró en él. Necesita:
  T3, T4, T5. Cumple: RF-TAL-07, RF-TAL-09, RF-TAL-10, RF-TAL-12, RF-TAL-19,
  RF-TAL-21. Hecho cuando: la prueba pasa sin ninguna marca, y
  `pantallas-de-talento.test.mjs` sigue pasando. (hecha por FA, 2026-12-11)
- [x] T8 Las notas de la maqueta y `prototipos/talento/rediseno-que-falta.md`
  dicen lo decidido, y la solicitud lleva las capturas de antes y después.
  Necesita: T6, T7. Cumple: RF-TAL-19, EX-08. Hecho cuando: `npm run
  verificar` y `pnpm verificar` pasan. (hecha por FA, 2026-12-11)

## Solicitud 2: los cimientos

- [x] T9 Las pruebas de las medidas: tres cortes en orden (760, 980 y 1200),
  los anchos con nombre de la decisión 2, y la variante `talento` que solo
  cambia `font.family.*`. Cumple: EX-17. Hecho cuando: corren como falla
  esperada porque faltan los cortes, los anchos y la variante. (hecha por FE, 2026-12-10)
- [x] T10 Los cortes y los anchos con nombre en
  `paquetes/tokens/fuente/medidas.json`, y lo generado al día. Necesita: T9.
  Cumple: EX-17. Hecho cuando: sus casos pasan sin la marca, y las pruebas
  de punta a punta de hoy pasan. (hecha por FE, 2026-12-10)
- [x] T11 La franja: siete papeles de color que apuntan a los valores que ya
  existen, y `line.brand-stripe` de 4 px, en la lista de `marca.test.ts`.
  Necesita: T9. Cumple: EX-17. Hecho cuando: `marca.test.ts` pasa con los
  siete papeles. (hecha por FE, 2026-12-10)
- [x] T12 La variante `producto`, con `font.family.grotesk` y
  `font.family.space-mono`. `generar.ts` arma `[data-producto="talento"]`, la
  web lo pone en `<html>`, y `aplicaciones/talento/src/estilos.css` queda
  solo con sus importaciones. Necesita: T9. Cumple: EX-17. Hecho cuando: el
  caso de la variante pasa sin la marca, y la web se ve con la misma letra
  de hoy. (hecha por FE, 2026-12-10)
- [x] T13 Las guías del repositorio que dicen 1024 dicen los cortes nuevos,
  empezando por el `LEEME.md` de `paquetes/tokens`. Necesita: T10. Cumple:
  EX-17. Hecho cuando: ninguna guía vigente nombra 1024 como corte. (hecha por FE, 2026-12-10)
- [x] T14 Storybook en claro y en oscuro. Primero `historias.test.ts`: cada
  componente exportado tiene su historia, y Storybook pone `data-tema` con
  los nombres de los temas. Después `preview.tsx`. Cumple: EX-17, EX-18.
  Hecho cuando: la prueba pasa, y con `data-theme` falla. (hecha por FE, 2026-12-10)
- [x] T15 La licencia ISC de Lucide en `paquetes/ui-web/LICENCIA-lucide.txt`,
  y la prueba que revisa que esté y que cada ícono nuevo diga su nombre en
  Lucide. Cumple: EX-18. Hecho cuando: la prueba pasa, y un ícono sin su
  nombre la hace fallar. (hecha por FE, 2026-12-10)
- [x] T16 Primero un commit que solo ordena: el chequeo visual copiado en
  cinco pruebas de punta a punta pasa a `pruebas-e2e/revisar.ts`, sin cambiar
  lo que comprueba. Cumple: EX-10, EX-17, EX-18. Hecho cuando: las pruebas de
  punta a punta pasan con el mismo número de `expect`. (hecha por FE, 2026-12-10)
- [x] T17 `revisar.ts` corre axe en claro y en oscuro, a 375 y a 1280 px.
  Necesita: T16. Cumple: RF-TAL-19, EX-18. Hecho cuando: pasa en las
  pantallas de hoy, y una falta de contraste puesta a propósito la hace
  fallar. (hecha por FE, 2026-12-10)
- [x] T18 `herramientas/pantallas-sin-estilos.test.ts`: ninguna pantalla de
  `aplicaciones/` escribe `className`, `style` ni una hoja con valores. Lo
  que hoy lo hace queda en una lista que solo puede achicarse. Cumple:
  EX-17. Hecho cuando: pasa, y una pantalla con `className` nuevo la hace
  fallar. (hecha por FE, 2026-12-10)
- [x] T19 `pruebas-e2e/peso.e2e.ts` suma, sin comprimir, el JavaScript que
  baja cada página sin caché, y fija el techo en el peso de `main` más 60
  KiB. Cumple: EX-20. Hecho cuando: pasa, el techo queda escrito con la
  fecha de su medición, y 70 KiB más lo hacen fallar. (hecha por FE, 2026-12-10)
- [x] T20 `pruebas-e2e/escenario.ts`: un negocio, un aviso con el puesto de
  120 caracteres y varias opciones, una postulación en cada situación, una
  entrevista aceptada y una conversación. Cumple: EX-08. Hecho cuando: el
  escenario se siembra en el servidor de prueba y una prueba lo comprueba. (hecha por FE, 2026-12-10)
- [x] T21 `aplicaciones/talento/herramientas/comparar.ts`, que se corre con
  `pnpm --dir aplicaciones/talento comparar <carpeta> [pantallas]`. Saca
  cada pantalla junto a su par de la maqueta, a 360 y a 1280 px, en claro y
  en oscuro. Necesita: T20. Cumple: EX-08. Hecho cuando: deja las capturas
  de las pantallas de hoy fuera del repositorio, y dice qué par no abrió. (hecha por FE, 2026-12-10)

## Solicitud 3: el marco

- [x] T22 Las pruebas del marco, como falla esperada. En
  `componentes.test.tsx`: el nombre completo y la línea privada en la
  cabecera, el libro en el pie y la firma «Coddvisor Talento». En
  `marco.e2e.ts`, a 375 y a 1280 px, con visita, persona, dueña, encargada y
  equipo: una sola pestaña marcada y del lado correcto, la cuenta con los dos
  lados, y «Publicar» secundario. Cumple: RF-TAL-19, EX-10, EX-26. Hecho
  cuando: fallan porque el marco no tiene menú. (hecha por FE, 2026-12-14)
- [x] T23 `Iniciales`, con su historia. Cumple: EX-08, EX-18. Hecho cuando:
  su historia y su prueba de componentes pasan, con un nombre de una letra y
  uno sin nombre. (hecha por FE, 2026-12-14)
- [x] T24 `Menu`, con el atributo `popover` y el patrón de divulgación. Sin
  `popover`, se abre dentro de la página. Cumple: EX-08, EX-18. Hecho
  cuando: su prueba pasa con el teclado, y Escape devuelve el foco al botón. (hecha por FE, 2026-12-14)
- [x] T25 `Encabezado`: título, bajada, volver, acciones y la portada oscura.
  Cumple: EX-08, EX-10. Hecho cuando: su historia y su prueba pasan. (hecha por FE, 2026-12-14)
- [x] T26 `Pagina`: ancha, angosta, de entrar, y `columna` mientras dura la
  ronda, con los anchos de T10. Necesita: T10. Cumple: EX-08, EX-17. Hecho
  cuando: su prueba mide cada ancho a 1280 px. (hecha por FE, 2026-12-14)
- [x] T27 `Marco`, 1: la cabecera cobalto con la firma, la línea privada en
  su fila delgada, la franja y el pie oscuro. Necesita: T11, T12. Cumple:
  RF-TAL-19, EX-17. Hecho cuando: los casos de RF-TAL-19 de T22 pasan sin la
  marca. (hecha por FE, 2026-12-14)
- [x] T28 `Marco`, 2: el menú del lado, el menú de la cuenta con las
  iniciales, y la barra de abajo en el celular, con la cuenta como última
  pestaña. Necesita: T23, T24, T27. Cumple: EX-10, EX-18, EX-26. Hecho
  cuando: su historia muestra los tres lados en claro y en oscuro. (hecha por FE, 2026-12-14)
- [x] T29 `aplicaciones/talento/src/menu.ts` y el `staticData` de cada ruta:
  su lado, su pestaña y su ancho. Una prueba recorre todas las rutas y frena
  la que no los declara. Necesita: T28. Cumple: EX-26. Hecho cuando: los
  casos de T22 de una sola pestaña pasan sin la marca. (hecha por FE, 2026-12-14)
- [x] T30 La cuenta con los dos lados ve el menú del lado donde está, y el
  menú de la cuenta lleva al otro con «Ir a mi negocio» o «Buscar trabajo».
  Si `/api/cuenta` no responde, se ve el menú de la visita. Necesita: T29.
  Cumple: EX-26. Hecho cuando: los casos de T22 de la cuenta con dos lados
  pasan sin la marca. (hecha por FE, 2026-12-14)
- [x] T31 `MensajePasajero`, con su proveedor en el marco: se anuncia como
  estado, no se va mientras tiene el foco, y «Deshacer» es optativo. Cumple:
  EX-08, EX-11. Hecho cuando: su prueba pasa con y sin «Deshacer». (hecha por FE, 2026-12-15)
- [x] T32 `Vacio`, y la carga, el error con «Reintentar», «no existe» y «ya
  no tiene acceso» dentro del marco nuevo. Necesita: T27. Cumple: RF-TAL-19,
  EX-08. Hecho cuando: la prueba «si una página falla, el error sale dentro
  del Marco y deja reintentar» pasa. (hecha por FE, 2026-12-15)
- [x] T33 Las rutas de hoy van dentro de `Pagina` con `columna`, para que
  ninguna se vea rota mientras llegan sus pantallas. Necesita: T26, T29.
  Cumple: EX-08. Hecho cuando: todas las pruebas de punta a punta de hoy
  pasan con el marco nuevo, con el mismo número de `expect`. (hecha por FE, 2026-12-15)
- [x] T34 La revisión adversaria y la de pantallas de esta solicitud.
  Necesita: T30, T31, T32, T33. Cumple: RF-TAL-19, EX-18. Hecho cuando: cada
  hallazgo está corregido o anotado con su motivo, y `pnpm verificar` pasa. (hecha por FE, 2026-12-15)

## Solicitud 4a: quien busca trabajo, 1a (Avisos y Un aviso)

La solicitud 4 se partió en dos el 17-dic-2026: 4a lleva Avisos y Un aviso
(T35 a T40, y su propia revisión, al pie de la solicitud), y 4b lleva
Postular en el panel, Entrar y «Para negocios» (T41 a T45). Por qué: la
fundadora pidió ver las pantallas en producción de a poco, y Avisos y Un
aviso ya se pueden publicar solos. Postular sigue como hoy, dentro del
aviso, hasta 4b. Lo que la portada le decía al negocio queda al pie de la
lista hasta que 4b lo lleve a «Para negocios».

- [x] T35 Las pruebas de Avisos y de Un aviso, como falla esperada: la
  tarjeta no dice el negocio y el aviso sí, con su insignia; la lista y el
  aviso lado a lado desde 980 px, sin ninguno elegido de entrada; y el
  puesto de 120 caracteres con 20 opciones no se sale de su caja. Cumple:
  RF-TAL-07, EX-08, EX-18. Hecho cuando: fallan por el armado de hoy. (hecha por FE, 2026-12-16)
- [x] T36 `TarjetaDeCifra` y la pieza `piezas/tarjeta-de-aviso.tsx`, que
  muestra tres opciones y «y N más». Cumple: RF-TAL-07, EX-08. Hecho cuando:
  su prueba pasa con una opción y con veinte. (hecha por FE, 2026-12-16)
- [x] T37 `ListaYDetalle`: sin un elegido de entrada, un texto cuando no hay
  nada elegido, y la lista como ruta madre. Cumple: EX-08. Hecho cuando: su
  historia muestra la computadora y el celular. (hecha por FE, 2026-12-16)
- [x] T38 Avisos: la portada oscura con su título y su bajada, la lista con
  la tarjeta y «Ver más». Necesita: T36, T37. Cumple: RF-TAL-07, EX-08,
  EX-10. Hecho cuando: los casos de la lista de T35 pasan sin la marca. (hecha por FE, 2026-12-16)
- [x] T39 `Tarjeta` con `icono` y `paso`, y `BarraDeAccion`. Cumple: EX-08,
  EX-10. Hecho cuando: sus historias y sus pruebas pasan. (hecha por FE, 2026-12-17)
- [x] T40 Un aviso: «Volver a los avisos», el pago grande, un bloque con
  ícono por cada cosa que el aviso trae y el pie con «Quiero postular».
  Siguen la insignia, «Negocio de una persona» y reportar sin cuenta.
  Necesita: T38, T39. Cumple: RF-TAL-07, RF-TAL-17, EX-08. Hecho cuando: los
  casos de T35 de un aviso pasan sin la marca, y las pruebas de reportar
  siguen pasando. (hecha por FE, 2026-12-17)

Antes de unir 4a corren su propia revisión de privacidad de RF-TAL-07 y la de
pantallas de Avisos, el aviso elegido al lado y Un aviso. No lleva número de
tarea, para no correr la numeración de las que siguen: cada hallazgo queda
corregido o anotado con su motivo en la solicitud de 4a.

## Solicitud 4b: quien busca trabajo, 1b (Postular, Entrar y «Para negocios»)

- [x] T41 `PanelLateral` con su pie, y `Eleccion` en píldoras de 48 px.
  Cumple: EX-08, EX-18. Hecho cuando: sus historias y sus pruebas pasan. (hecha por FA, 2026-12-22)
- [x] T42 Postular en el panel, encima del aviso. El panel no lleva botón
  ámbar, y la barra del aviso se esconde mientras está abierto. Necesita:
  T40, T41. Cumple: EX-08, EX-10. Hecho cuando: `postular.e2e.ts` pasa con
  el mismo número de `expect`. (hecha por FA, 2026-12-22)
- [x] T43 Entrar: la tarjeta centrada, solo con Google, con el error dicho en
  palabras del dueño y el mismo botón para reintentar. Cumple: RF-TAL-19,
  EX-08. Hecho cuando: las pruebas de entrar pasan. (hecha por FA, 2026-12-22)
- [x] T44 «Para negocios»: la página de Entrar en su versión para negocios,
  con lo que hoy dice la portada al negocio, en `rutas/para-negocios.tsx` y
  en el menú de la visita. Necesita: T43. Cumple: EX-08, EX-26. Hecho
  cuando: la visita llega desde el menú y, después de entrar, llega a donde
  llega hoy. (hecha por FA, 2026-12-22)
- [x] T45 La revisión de privacidad y la de pantallas de esta solicitud
  (la de RF-TAL-07 en Avisos y Un aviso ya la hizo 4a). Necesita: T42,
  T44. Cumple: RF-TAL-07, EX-18. Hecho cuando: cada
  hallazgo está corregido o anotado con su motivo. (hecha por FA, 2026-12-22)

## Solicitud 5: quien busca trabajo, 2

- [x] T46 Las pruebas de esta solicitud, como falla esperada: retirar no
  ofrece «Deshacer» y silenciar sí; el camino de una postulación marca su
  etapa; y Una postulación con datos al límite no se sale de su caja.
  Cumple: RF-TAL-09, EX-11, EX-18. Hecho cuando: fallan por el armado de
  hoy. (hecha por DN, 2026-12-17)
- [x] T47 `BarraDeAvance`, con el texto antes y la barra después, y
  `ListaDeFilas` con un enlace por fila. Cumple: EX-08, EX-21. Hecho cuando:
  sus historias y sus pruebas pasan. (hecha por DN, 2026-12-17)
- [x] T48 `LineaDeTiempo` con un estado por paso y la variante `compacta`, y
  la pieza `piezas/camino.tsx` con las etapas de Talento: enviada, le
  interesa, entrevista y respuesta. Cumple: EX-08. Hecho cuando: su prueba
  pasa con cada situación de una postulación. (hecha por DN, 2026-12-17)
- [x] T49 `Pastilla` con `forma`, y el ícono que sale de su tono, de una
  lista cerrada. Cumple: EX-18. Hecho cuando: ningún estado depende solo del
  color, y su prueba lo comprueba. (hecha por DN, 2026-12-17)
- [x] T50 Mis postulaciones: el cupo como barra, filas que se tocan enteras
  con su situación y lo que sigue, cuándo se libera un lugar, «Ver más» y la
  pantalla vacía con «Buscar trabajos». Necesita: T47, T48, T49. Cumple:
  EX-08, EX-18. Hecho cuando: sus pruebas de punta a punta pasan con el mismo
  número de `expect`. (hecha por DN, 2026-12-17)
- [x] T51 `DosColumnas`, y `AvisoFijo` con `tono`. Cumple: EX-08, EX-18.
  Hecho cuando: sus historias y sus pruebas pasan. (hecha por DN, 2026-12-17)
- [x] T52 Una postulación, 1: dos columnas en la computadora, el camino con
  sus hitos, la situación junto al título, y la cita y el aviso a la
  derecha. Necesita: T48, T51. Cumple: EX-08. Hecho cuando: el caso del
  camino de T46 pasa sin la marca. (hecha por DN, 2026-12-17)
- [x] T53 Una postulación, 2: la entrevista con su versión, la dirección solo
  con la entrevista aceptada, cuándo vio su celular el negocio, lo que envió,
  retirar sin «Deshacer» y reportar. Necesita: T52. Cumple: RF-TAL-09,
  RF-TAL-11, RF-TAL-14. Hecho cuando: las pruebas de entrevista y de retirar
  pasan con el mismo número de `expect`. (hecha por DN, 2026-12-17)
- [x] T54 La conversación con el armado de la maqueta: el aviso fijo de
  cuidado, y solo lectura si se cerró o si bloqueó al negocio. Silenciar
  usa `MensajePasajero` con «Deshacer»; bloquear no lo tiene. Necesita: T31.
  Cumple: EX-08, EX-11. Hecho cuando: el caso de silenciar de T46 pasa sin
  la marca. (hecha por DN, 2026-12-17)
- [x] T55 `Dialogo`, con `Confirmacion` rehecha encima y las mismas
  propiedades, y Reportar en un diálogo con píldoras. Va en S5b, después de
  S4. Necesita: T41. Cumple:
  RF-TAL-17, EX-08. Hecho cuando: las pruebas de reportar y de cada
  confirmación pasan sin cambios. (hecha por FA, 2026-12-22)
- [x] T56 `GrupoDeCasillas` con `forma="fichas"`, que siguen siendo
  casillas. Cumple: EX-08, EX-18. Hecho cuando: su prueba comprueba que el
  formulario envía lo mismo que hoy. (hecha por DN, 2026-12-17)
- [x] T57 Mi perfil: una sección por tarjeta, y «Así le ven los negocios» y
  lo que falta a la derecha. Siguen la fecha de nacimiento, volver al aviso
  y no pisar lo que cambió en otra pestaña. Necesita: T51, T56. Cumple:
  EX-08, EX-12. Hecho cuando: sus pruebas de punta a punta pasan con el
  mismo número de `expect`. (hecha por DN, 2026-12-17)
- [x] T58 Mi cuenta: la página angosta con su encabezado, su negocio,
  olvidar mis datos y salir. Cumple: RF-TAL-16, EX-08. Hecho cuando: las
  pruebas de olvidar y de salir pasan. (hecha por DN, 2026-12-17)
- [x] T59 La revisión de pantallas de esta solicitud. En S5a revisa Mi
  perfil y Mi cuenta, en S5 lo demás, y en S5b Reportar. Necesita: T50, T53, T54, T55, T57,
  T58. Cumple: EX-18. Hecho cuando: cada hallazgo está
  corregido o anotado con su motivo. (hecha por DN, 2026-12-17)

## Solicitud 6a: el negocio, 1

- [x] T60 Las pruebas de esta solicitud, como falla esperada: en Mis avisos,
  la tabla a 360 px esconde lo secundario y deja fija la primera columna;
  cada situación tiene su estado con ícono; y sin permiso no hay
  «Publicar». Cumple: EX-08, EX-18. Hecho cuando: fallan por el armado de
  hoy. (hecha por FA, 2026-12-16)
- [x] T61 Abrir su negocio en la tarjeta centrada, con su frase. Cumple:
  EX-08. Hecho cuando: las pruebas de abrir un negocio pasan, con el RUC ya
  usado y la zona horaria. (hecha por FA, 2026-12-16)
- [x] T62 `Tabla`: esconde las columnas secundarias por debajo de 760 px y,
  si aun así no cabe, deja fija la primera. Cumple: EX-08. Hecho cuando: su
  historia y su prueba lo muestran con tres y con siete columnas. (hecha por FA, 2026-12-16)
- [x] T63 Mis avisos: el encabezado con «Publicar», la tabla con el menú de
  cada fila y el estado con ícono. Siguen la nota de en revisión, de pausado
  por el RUC y de no publicado con su motivo, según el papel de cada
  persona. Necesita: T62. Cumple: EX-08, EX-10. Hecho cuando: los casos de
  T60 pasan sin la marca. (hecha por FA, 2026-12-16)
- [x] T64 Publicar, 1: una sola pantalla con sus pasos numerados y «Así se
  verá» al lado, con la misma tarjeta de la lista. Necesita: T36. Cumple:
  EX-08. Hecho cuando: «Así se verá» cambia mientras se escribe. (hecha por FA, 2026-12-22)
- [x] T65 Publicar, 2: varias opciones, el oficio, «Pide experiencia»,
  guardar sin publicar, los errores por opción y el mínimo que decide el
  servidor, con la versión del aviso. Necesita: T64. Cumple: EX-08, EX-12.
  Hecho cuando: las pruebas de publicar pasan con el mismo número de
  `expect`. (hecha por FA, 2026-12-22)
- [x] T66 Publicar, 3: la vista de solo lectura de lo publicado, en
  revisión, pausado o sin permiso, «Publicar otra vez» del pausado, y
  cerrar. Necesita: T65. Cumple: EX-08. Hecho cuando: las pruebas de volver
  a publicar y de cerrar pasan. (hecha por FA, 2026-12-22)
- [x] T67 Datos al límite en Mis avisos y en Publicar: el puesto de 120
  caracteres y 20 opciones, a 360 y a 1280 px. Necesita: T63, T66. Cumple:
  EX-18. Hecho cuando: `datos-al-limite.e2e.ts` pasa en las dos pantallas. (hecha por FA, 2026-12-22)
- [x] T68 La revisión de pantallas de esta solicitud. Necesita: T61, T67.
  Cumple: EX-18. Hecho cuando: cada hallazgo está corregido o anotado con su
  motivo. (hecha por FA, 2026-12-22)

## Solicitud 6b: el negocio, 2

- [x] T69 Las pruebas de `computadora.e2e.ts`, como falla esperada: a 1280
  px ninguna ficha se abre sola, pasar el puntero por una fila no llama a
  `/leer`, el orden va de la más reciente a la más antigua y no hay
  «Ordenar por». Cumple: RF-TAL-10, RF-TAL-21. Hecho cuando: fallan porque
  la lista y la ficha todavía no van lado a lado. (hecha por FA, 2026-12-22)
- [x] T70 La ficha como ruta hija, `/avisos/$id/postulaciones/$postulacion`,
  con `preload: false`, y `/postulaciones/$id` lleva ahí. Necesita: T37.
  Cumple: RF-TAL-10. Hecho cuando: el caso del puntero de T69 pasa sin la
  marca. (hecha por FA, 2026-12-22)
- [x] T71 Postulantes, 1: la lista y la ficha lado a lado desde 980 px, y la
  ficha en un panel en el celular. Cada fila dice lo que la lista trae sin
  gastar lecturas. Necesita: T70. Cumple: RF-TAL-10, RF-TAL-21, EX-08. Hecho
  cuando: los casos de T69 pasan sin la marca. (hecha por FA, 2026-12-22)
- [x] T72 Postulantes, 2: la ficha con la copia y «cumple la edad»,
  responder con un motivo de la lista y «Para la próxima», sin «Deshacer».
  Necesita: T71. Cumple: RF-TAL-10, RF-TAL-12. Hecho cuando: las pruebas de
  leer y responder pasan con el mismo número de `expect`. (hecha por FA, 2026-12-22)
- [x] T73 La entrevista del negocio en un `Dialogo`: invitar, cancelar, ver
  el celular anotado cada vez y «Realizada». Necesita: T55, T72. Cumple:
  RF-TAL-11, RF-TAL-14. Hecho cuando: las pruebas de entrevista del negocio
  pasan con el mismo número de `expect`. (hecha por FA, 2026-12-23)
- [x] T74 La conversación del negocio con el armado de la maqueta, solo
  desde «Me interesa». Necesita: T54. Cumple: EX-08. Hecho cuando: sus
  pruebas pasan. (hecha por FA, 2026-12-23)
- [x] T75 Su equipo, 1: la tabla con las iniciales de cada persona,
  «Invitar» arriba, los papeles por local, el segundo paso y las
  invitaciones pendientes. Necesita: T62. Cumple: EX-08. Hecho cuando: las
  pruebas de invitar pasan. (hecha por FA, 2026-12-21)
- [x] T76 Su equipo, 2: cada persona en su panel, con cambiar el papel,
  suspender, devolver el acceso, dar de baja y las notas, y sumar un local.
  Necesita: T75. Cumple: EX-08. Hecho cuando: sus pruebas pasan con el mismo
  número de `expect`. (hecha por FA, 2026-12-22)
- [x] T77 La invitación a un equipo en la tarjeta centrada. Cumple: EX-08.
  Hecho cuando: las pruebas de aceptar una invitación pasan. (hecha por FA, 2026-12-21)
- [x] T78 Revisión de avisos, la cola del equipo de Coddvisor: la tabla, los
  estados con ícono, los avisos con tono y su nombre nuevo. Si la tarea T24
  de R10 no se unió antes, esta tarea pasa a la solicitud 7. Necesita: T62.
  Cumple: EX-08. Hecho cuando: sus pruebas pasan, y quien no es del equipo
  sigue sin ver nada. (hecha por FA, 2026-12-21)
- [x] T79 La revisión adversaria y la de privacidad de esta solicitud, sobre
  RF-TAL-10 y RF-TAL-11. Necesita: T73, T74, T76, T77, T78. Cumple:
  RF-TAL-10, RF-TAL-11. Hecho cuando: cada hallazgo está corregido o anotado
  con su motivo. (hecha por FA, 2026-12-23)

## Solicitud 7: el cierre

- [ ] T80 `Pagina` ya no tiene `columna`, y la lista de pantallas que
  escribían estilos queda vacía. Cumple: EX-08, EX-17. Hecho cuando:
  `pantallas-sin-estilos.test.ts` pasa sin ninguna excepción.
- [ ] T81 `datos-al-limite.e2e.ts` en todas las pantallas, con el nombre y la
  razón social más largos que se elijan al leer la columna de la base y la
  consulta del RUC, a 360 y a 1280 px, en claro y en oscuro. Cumple: EX-18.
  Hecho cuando: pasa, y el largo elegido queda escrito con su porqué.
- [ ] T82 La comparación completa con `comparar.ts`. Cada diferencia que
  queda es de datos, de lo que la web hace y la maqueta no dibuja, de lo que
  está fuera de alcance o de la sección 5. Necesita: T80. Cumple: EX-08.
  Hecho cuando: la solicitud lleva la lista de diferencias, y cualquiera
  puede repetirla.
- [x] T83 La medición del toque con `medir.ts`, y en un A16 o un A07 de
  verdad si hay uno. Cumple: EX-20. Hecho cuando: la mediana y el 95 % de
  cada toque quedan anotados, con 200 ms como meta. (hecha por FA, 2026-12-22)
- [ ] T84 La prueba sin ayuda: una persona postula desde el celular, y una
  dueña publica y responde. Se mira la barra de postular junto a la de
  pestañas a 360 px. Cumple: EX-18, EX-26. Hecho cuando: `postular.e2e.ts` y
  `recorrido.e2e.ts` pasan, y la solicitud anota lo que se vio.
- [ ] T85 Los documentos: «La lista para abrir» marca R12 hecha, y
  `talento.md`, el `LEEME.md` de las medidas y
  `prototipos/talento/rediseno-que-falta.md` quedan al día. Cumple: EX-17.
  Hecho cuando: ninguno dice algo que la ronda cambió.
- [ ] T86 La revisión de las reglas del proyecto y el verificador sobre toda
  la ronda. Necesita: T81, T82, T83, T84, T85. Cumple: RF-TAL-19, EX-08.
  Hecho cuando: cada hallazgo está corregido o anotado con su motivo, y
  `pnpm verificar` y `npm run verificar` pasan.

## Solicitud 6c: Publicar en tres pasos (cambio del 22-dic-2026)

- [x] T87 Las pruebas de `publicar.e2e.ts` de los tres pasos, primero como
  falla esperada: un paso a la vista, «Paso 1 de 3», no avanza sin puesto,
  «Atrás» no borra y el sueldo bajo el mínimo vuelve al paso 2. Cumple:
  RF-TAL-03, EX-04, EX-12. Hecho cuando: fallan por el armado de hoy. (hecha por FA, 2026-12-22)
- [x] T88 `BarraDePasos`, con su historia en claro y en oscuro. Cumple:
  EX-08, EX-18. Hecho cuando: axe no encuentra faltas en su historia. (hecha por FA, 2026-12-22)
- [x] T89 Publicar en tres pasos, con sus títulos, «Atrás» y «Siguiente», y
  la vuelta al paso del error. Las pruebas del editor pasan de paso en paso.
  Necesita: T87, T88. Cumple: RF-TAL-03, EX-10, EX-12. Hecho cuando: T87 pasa
  sin la marca y las pruebas del editor conservan cada comprobación. (hecha por FA, 2026-12-22)
- [x] T90 El oficio y cada cuánto paga, en píldoras. Necesita: T41, T89.
  Cumple: EX-08, EX-18. Hecho cuando: cada uno se elige por su botón y cada
  botón mide 48 px. (hecha por FA, 2026-12-22)
- [x] T91 La maqueta del rediseño publica en los mismos tres pasos, y
  `revisor-de-pantallas` revisa la web a 375 y a 1280 px. Necesita: T89.
  Cumple: EX-08, EX-18. Hecho cuando: cada hallazgo está corregido o anotado
  con su motivo, y `npm run verificar` corre con la maqueta nueva. (hecha por FA, 2026-12-22)

