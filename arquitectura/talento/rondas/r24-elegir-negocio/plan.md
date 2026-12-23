# R24 Elegir en qué negocio entrar: el plan

Autor: FA
Fecha: 2026-12-22
Aprobó: FA, 2026-12-23

## Lo que hay hoy

Leído en `main` (`bf7c2d26`) el 22-dic-2026:

- **La lista ya existe, pero Talento no la sirve.** `GET /api/negocios` da el
  nombre, los roles y el último usado primero
  (`modulos/identidad/servidor/rutas-de-la-sesion.ts:57-82`). La monta solo el
  sistema de gestión (`aplicaciones/servidor/src/sistema.ts:208-217`).
- **Elegir ya existe en Talento.** `POST /api/sesion/negocio` anota el negocio
  en la sesión y responde 404 si la persona no trabaja ahí
  (`modulos/identidad/servidor/rutas.ts:451-468`). Ninguna pantalla lo usa.
- **Con dos o más, la cuenta no dice nada.** `GET /api/cuenta` elige el único
  negocio y, si hay más, responde `negocioActivo: null`, igual que a quien no
  tiene ninguno (`rutas.ts:314-343`).
- **Por eso la web se confunde.** Mi cuenta lee ese vacío como «Todavía no
  registró su negocio» y ofrece registrarlo
  (`aplicaciones/talento/src/rutas/cuenta.tsx:47-54` y `136-145`). Le pasa a
  quien trabaja en dos y también a quien sacaron de un negocio con la sesión
  abierta.
- **La pestaña no se comprueba.** El sistema de gestión compara el negocio de
  la pestaña con el de la sesión; Talento no lo monta
  (`modulos/identidad/servidor/pestana.ts:7-8`). Invitar a alguien o sumar un
  local no lleva ningún número que diga de qué negocio es
  (`aplicaciones/talento/src/rutas/integrantes.tsx:261-262` y `488-489`): con dos pestañas
  caería en el otro.
- **El borrador del aviso ya está separado por negocio.** Se guarda en la
  memoria de la página por integrante y aviso
  (`aplicaciones/talento/src/rutas/editar-aviso.tsx:156-166` y `1010-1031`).
  Recargar la página lo borra.
- **Casi todo lo que se guarda vuelve a leer quién mira.** El marco se relee con
  cada `router.invalidate()`, que hoy corre después de invitar, sumar un local,
  responder o publicar (por ejemplo, `integrantes.tsx:567`), no solo al volver a
  la pestaña. Si en otra pestaña cambió el negocio, esta pasa al otro sin decirlo.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| `GET /api/negocios` en Talento: la ruta sale a su propio montaje, que `rutasDeLaSesion` reutiliza, para no traer a Talento lo demás de la sesión ni su secreto de borradores | `modulos/identidad/servidor/rutas-de-la-sesion.ts`, `aplicaciones/servidor/src/app.ts` | RF-TAL-02, RF-TAL-18, RNF-SEG-01 |
| `GET /api/cuenta` suma `negocioPorElegir`, optativo y solo en Talento: verdadero cuando termina sin negocio activo y la persona trabaja en alguno | `modulos/identidad/contratos/cuenta.ts`, `modulos/identidad/servidor/rutas.ts` | RF-TAL-02 |
| La comprobación de la pestaña en las rutas de negocio de Talento, que compara cuando la pestaña dice quién es (decisión 4) | `modulos/identidad/servidor/pestana.ts`, `aplicaciones/servidor/src/app.ts` | RNF-SEG-01, EX-12 |
| Una sola lectura de la sesión por pedido, compartida por la comprobación y la ruta, aunque cada una tenga su propio lector | `modulos/identidad/servidor/rutas.ts` (`lectorDeSesion`) | RNF-SEG-01 |
| El cliente de la web manda la persona y el negocio de la pestaña, salvo en lo público y en `/api/auth`, y avisa aparte, por la clave y no por el 409, cuando la respuesta es «otro negocio» u «otra persona» | `paquetes/cliente-web/cliente.ts`, `aplicaciones/talento/src/cliente.ts` | RNF-SEG-01, EX-12 |
| La maqueta: la lista, el nombre del negocio en el marco, «Cambiar de negocio» en el menú, el aviso de dos pestañas y «ya no tiene acceso», a 375 px y en computadora, en claro y en oscuro | `prototipos/talento-rediseno/` | EX-10, EX-18 |
| La pantalla `/elegir-negocio` con `ListaParaElegir`: nombre, rol y «El último que usó»; al tocar, abre la pantalla que se pidió | `aplicaciones/talento/src/rutas/elegir-negocio.tsx` (nuevo) | RF-TAL-02, RF-TAL-18, EX-10, EX-18 |
| A dónde se vuelve después de elegir: una lista cerrada de pantallas. Cada cargador de una pantalla de negocio le pasa a `misPermisos()` y a `sinNegocio()` la que se pidió, que hoy no reciben | `aplicaciones/talento/src/negocio.ts` y los cargadores de `avisos.tsx`, `editar-aviso.tsx`, `postulaciones.tsx` e `integrantes.tsx` | RF-TAL-02 |
| Mi cuenta ofrece elegir a quien trabaja en alguno, y registrar solo a quien no tiene ninguno | `aplicaciones/talento/src/rutas/cuenta.tsx` | RF-TAL-02, EX-04 |
| El menú de la cuenta dice en qué negocio está y lleva a «Cambiar de negocio»; las pantallas de negocio dicen el nombre; solo con dos o más. A quien le falta elegir, el menú le ofrece «Ir a mi negocio», que hoy no ve (`raiz.tsx:101`, `menu.ts:156`) | `aplicaciones/talento/src/rutas/raiz.tsx`, `src/menu.ts` | RF-TAL-02, EX-10 |
| El aviso de dos pestañas, encima de la página y sin borrar lo escrito | `aplicaciones/talento/src/otro-negocio.tsx` (nuevo), `src/al-volver.ts` | RNF-SEG-01, EX-04, EX-12 |
| «Ya no tiene acceso» ofrece los demás negocios, también cuando ocurre al guardar | `aplicaciones/talento/src/negocio.ts`, `src/estados.tsx` | RF-TAL-18, EX-04 |
| Los textos nuevos | `paquetes/textos/catalogo/es-PE/talento.json` | EX-04 |
| Lo que cambió, escrito: Talento sirve la lista y comprueba la pestaña; el caso de R24 en RF-TAL-02 pasa a regir y se retira el que decía «no se elige ninguno» | `arquitectura/modulos/identidad.md:220-223`, `429-431` y `518`; `arquitectura/talento/RF-TAL.md:196-200` | RF-TAL-02 |

**No hay tabla ni migración nueva.** `identidad.negocios_de_la_cuenta()` ya
devuelve los negocios donde la persona trabaja hoy, con su rol y cuándo los usó
por última vez (`paquetes/base/foto/identidad.sql:1772-1822`), y el negocio
activo ya vive en la sesión (`paquetes/base/foto/control.sql:925`).

Va en dos solicitudes: la primera, el servidor y el cliente, que no cambia nada
a la vista; la segunda, la maqueta y las pantallas.

## Decisiones

1. **La cuenta dice que falta elegir, no la lista.**
   - Se decidió: `GET /api/cuenta` suma un sí o no, `negocioPorElegir`. Sale
     de la lectura que ya hace cuando la sesión no tiene negocio
     (`rutas.ts:314-343`): no agrega consultas a nadie. También cubre el cruce
     en que Talento iba a entrar al único y no pudo (`rutas.ts:268-312`): hoy
     esa persona vería «no tiene negocio».
   - Es optativo en el contrato, que es de los dos productos, y el sistema de
     gestión no lo manda: allí la cuenta no lee la lista, y un «falso» suyo a
     quien le falta elegir mentiría.
   - Se descartó: mandar la lista completa con la cuenta. La cuenta se pide en
     cada carga de la web, también la de quien busca trabajo, y la lista
     recorre los negocios uno por uno.
   - A quien sacaron con la sesión abierta le queda un negocio activo que ya no
     abre, y el campo es falso. En ese caso Mi cuenta pide la lista: si trae
     alguno, lo ofrece; si viene vacía, dice que ya no tiene acceso.
   - Si el campo no llega (un servidor de antes), la web lo toma como falso y
     se comporta como hoy.
   - Se rompe si: otra ruta vuelve a deducir «no tiene negocio» de
     `negocioActivo: null`. Lo cuida una prueba de Mi cuenta.
2. **La lista se muestra al ir a lo del negocio, en su propia pantalla.**
   - Se decidió: `sinNegocio()`, por donde ya pasan las pantallas de negocio
     cuando el servidor responde 404 (`aplicaciones/talento/src/negocio.ts:17-27`),
     lleva a `/elegir-negocio` si falta elegir. Usa el nombre que el sistema de
     gestión ya tiene en su plan (`arquitectura/funciones/2026-12-12-entrar-con-google/tareas.md:72`)
     y el componente `ListaParaElegir`, que ya existe
     (`paquetes/ui-web/src/ListaParaElegir.tsx`) y no deja tocar dos veces.
     Buscar trabajo, postular, el perfil y Mis postulaciones no pasan por ahí.
   - La pantalla pedida viaja en la dirección y se acepta solo si es una de
     estas: `/avisos`, `/avisos/nuevo`, `/avisos/<número>`,
     `/avisos/<número>/postulaciones`, `/postulaciones/<número>`,
     `/negocio/equipo` y `/cuenta`, porque «Mi negocio» es hoy una tarjeta de
     Mi cuenta. Con otra cosa, va a Mis avisos. Elegir reemplaza la página en
     el historial: «atrás» no vuelve a la lista.
   - Elegir por primera vez y cambiar después son la misma función: anota,
     fija el negocio de la pestaña (decisión 6), relee el marco y abre la
     pantalla. Si el marco no se releyera, el menú seguiría siendo el de quien
     busca trabajo.
   - Quien abre `/elegir-negocio` sin trabajar en ninguno y sin haber tenido
     uno elegido va a su cuenta: no se le dice que perdió un acceso que no
     tuvo. Sin sesión, a entrar.
   - Se descartó: aceptar cualquier dirección (un enlace ajeno decidiría a
     dónde cae la persona, el mismo motivo de R30, decisión 4) y entrar solo al
     último usado (fuera de alcance en la especificación).
   - Se rompe si: nace una pantalla de negocio y nadie la suma a la lista.
     Una prueba recorre las rutas de negocio y exige que estén.
3. **Quien tiene un solo negocio no espera nada.**
   - Se decidió: el marco pide `GET /api/negocios` solo si hay un negocio
     activo, y **sin esperarla**. La página se dibuja igual que hoy; si llegan
     dos o más, aparecen el nombre del negocio y «Cambiar de negocio». Con uno
     no aparece nada. Quien busca trabajo y no tiene negocio no la pide.
   - Si esa lista falla, la página sigue y se vuelve a pedir al regresar a la
     pestaña, como hoy los permisos (`faltanPermisos` en `raiz.tsx`).
     Mientras tanto no se dice que tiene un solo negocio.
   - Se descartó: esperar la lista antes de dibujar, y pedirla al abrir el
     menú (las pantallas no podrían decir siempre en cuál está).
   - Cuesta: un pedido más por carga completa a quien trabaja en un negocio,
     que no detiene nada.
   - Se rompe si: el nombre, al llegar, mueve lo que la persona iba a tocar.
     La maqueta le reserva un lugar que no empuja la página.
4. **El servidor compara la pestaña cuando la pestaña dice quién es.**
   - Se decidió: reutilizar `exigirLaPestana` con una opción nueva para que
     Talento compare solo si los encabezados llegan. El sistema de gestión los
     sigue exigiendo. Hoy las rutas de negocio de Talento son `/api/negocio`
     (y lo que cuelga de ella), `/api/talento/avisos` y `/api/talento/negocio`.
     Si no coinciden, 409 y no se guarda nada, con los textos que ya existen.
   - Se conserva que falle cerrado: toda ruta bajo `/api` es de negocio salvo
     la anotada como libre. Talento anota las suyas: lo público, las visitas,
     lo de la persona (perfil, postular, Mis postulaciones, sus entrevistas,
     olvidarme), el panel del equipo y `POST /api/negocios`, que abre uno
     nuevo y no es `/api/negocio`. Así, la de R29
     (`POST /api/negocio/identificador`), las de R20 y R21 en
     `/api/negocio/locales` y la del cierre de R8 quedan cubiertas al nacer.
   - Lo de la persona no compara nada en esta ronda, tampoco quién es: la
     especificación pide que quien busca trabajo no note ningún cambio.
   - Va después del tope del cuerpo (`topeDelCuerpo`), como en el sistema.
   - Por qué no exigirlos: al abrir la web, la página pide lo suyo a la vez
     que el marco lee la cuenta. Exigirlos obligaría a esperar la cuenta
     primero, y eso le suma espera a todos. Además, las páginas abiertas en el
     momento de publicar recibirían un error y perderían lo escrito.
   - Los encabezados solo comprueban. La persona y el negocio siguen saliendo
     de la sesión: mandar otro valor nunca abre un negocio ajeno. El
     repartidor los deja pasar, porque no están entre los que descarta
     (`sistema/aplicaciones/repartidor/configuracion.ts:187`).
   - Se descartó: que cada pestaña tenga su propio negocio. «Entrar con
     Google» ya lo descartó (su plan, decisión 5) y aquí se resuelve igual.
   - Se rompe si: un pedido de negocio sale sin pasar por `pedir`, que es
     quien pone los encabezados. Una prueba recorre las rutas del servidor y
     exige que cada una esté anotada como de negocio, de la persona o libre; y
     otra, que las acciones de negocio de la web los manden.
5. **Comprobar y guardar usan la misma lectura de la sesión.**
   - Se decidió: `lectorDeSesion` recuerda su respuesta mientras dura el
     pedido. Lo recordado cuelga del pedido mismo, no del lector: en Talento
     hay dos, el de `app.ts` y el que arma `rutasDeIdentidad` por su cuenta
     (`rutas.ts:247`), y si cada uno recordara lo suyo, invitar o sumar un
     local leería dos veces y el hueco de abajo seguiría abierto. Hoy cada
     llamada vuelve a la base (`rutas.ts:86-99`), y la comprobación sumaría
     una consulta a todos.
   - También cierra un hueco: si otra pestaña cambia de negocio entre la
     comprobación y el guardado, la segunda lectura traería el otro negocio.
   - Se descartó: recordarla entre pedidos. Una baja debe valer desde el
     pedido siguiente (RF-TAL-18).
   - Se rompe si: una ruta elige el negocio y lee la sesión después, en el
     mismo pedido. `POST /api/sesion/negocio`, abrir un negocio y aceptar una
     invitación se prueban con la lectura recordada.
6. **La pestaña cambia de negocio solo cuando la persona lo toca.**
   - Se decidió: si en otra pestaña cambió de negocio, un aviso encima de la
     página dice qué pasó, por ejemplo: «En otra pestaña pasó a Boutique. Esta
     página es de Panadería y no guardamos el cambio». La acción principal es
     «Seguir en Panadería», que vuelve a elegirlo y deja lo escrito como
     estaba para guardarlo otra vez. La otra, «Ir a Boutique». Cerrar el aviso
     no cambia nada.
   - El negocio de la pestaña se guarda en un solo lugar de la memoria de la
     página. Lo fija la primera lectura del marco y lo cambian solo elegir,
     «Seguir en», «Ir a», abrir un negocio y aceptar una invitación. Una
     lectura posterior del marco que traiga otro no lo reemplaza en una
     pantalla de negocio: sale el aviso. Sin esto, `router.invalidate()`
     después de guardar, o «Reintentar», pasaría sola al otro negocio y
     mandaría ya su número: el servidor no notaría nada.
   - En una pantalla que no es de negocio no hay nada de un negocio a la vista
     que proteger: ahí toma el de la sesión, como hoy.
   - Si la sesión quedó sin negocio (salió y volvió a entrar en otra pestaña),
     no hay nombre que decir: el aviso ofrece «Seguir en Panadería» y «Elegir
     otro negocio». Si el nombre del otro no llega, tampoco se inventa.
   - Si el 409 llega al abrir una pantalla, no al guardar, no hay nada
     escrito: sale el mismo aviso y, al elegir, la pantalla se lee otra vez.
   - El mismo aviso sale al volver a la pestaña en una pantalla de negocio.
     Hoy la página pasa sola al otro negocio, sin decirlo
     (`aplicaciones/talento/src/al-volver.ts:66-77`), y puede borrar una
     invitación a medio escribir. En las demás pantallas, o si entró otra
     persona, se vuelve a leer como hoy.
   - Se descartó: la página de error, que desmonta el formulario (EX-12), y
     guardar solo en el negocio de la pestaña sin avisar.
   - Se rompe si: «Seguir en Panadería» responde 404 porque la sacaron.
     Entonces va a la lista, con el aviso de la decisión 8.
7. **Cambiar de negocio no recarga la web.**
   - Se decidió: «Cambiar de negocio» abre la misma lista, con el negocio
     donde está marcado. Al tocar otro, se anota en la sesión, se vacía lo que
     la web guardó de las páginas del anterior, se relee quién mira y se abre
     Mis avisos. Sin vaciarlo, se verían un momento los avisos del otro
     negocio mientras cargan los nuevos.
   - Así los borradores, que viven en la memoria de la página, siguen ahí al
     volver a la panadería.
   - Se descartó: recargar la página (borra los borradores) y poner todos los
     negocios dentro del menú (no entran en el celular de quien lleva varios).
   - Se rompe si: la persona recarga o cierra la web: el borrador se pierde,
     como hoy. Guardarlo entre sesiones no es de esta ronda.
8. **La baja se nota en lo que toque, no solo al abrir una pantalla.**
   - Se decidió: si guardar, invitar o responder da 404, la web comprueba si
     todavía tiene ese negocio. Si no, va a la lista, que lee la cuenta y ve
     que el negocio activo ya no está entre los suyos: dice «Ya no tiene
     acceso a ese negocio» y ofrece los demás, aunque quede uno solo. Si no
     queda ninguno, lo dice en palabras y ofrece ir a su cuenta.
   - Se descartó: entrar sola al que queda. La especificación pide ofrecerlo,
     y entrar sin aviso haría creer que sigue en el anterior.
   - Se rompe si: un 404 por otro motivo (un aviso que no es de este negocio)
     se toma por una baja. Por eso se comprueba antes de decirlo.
9. **Lo de `cliente-web` se hace una sola vez.**
   - Se decidió: que `pedir` mande la persona y el negocio es también la T17
     de «Entrar con Google», todavía sin hacer
     (`arquitectura/funciones/2026-12-12-entrar-con-google/tareas.md:52`). La
     ronda que se construya primero lo escribe en el paquete y la otra lo usa.
   - Esa T17 se da por hecha cuando «Talento sigue sin mandarlos». Con R24
     deja de ser cierto: la solicitud que construya R24 corrige esa línea en
     las tareas de «Entrar con Google», a la vista.
   - El 409 de la pestaña no gasta el número de la operación. Hoy cualquier
     respuesta del servidor lo renueva (`paquetes/cliente-web/cliente.ts:97-122`).
     Si «Sumar un local» se quedó sin respuesta pero sí se hizo, y el reintento
     recibe este 409, «Seguir en» lo mandaría con otro número y quedarían dos
     locales. Como el 409 no hizo nada, el número se conserva. Y lo pendiente
     se recuerda por negocio, porque ahora se cambia sin recargar.
   - Se descartó: una copia dentro de Talento.
   - Se rompe si: las dos se construyen a la vez. Antes de la T7 se mira si ya
     está en `main`.

## Pruebas

- **Servidor** (`aplicaciones/servidor/pruebas/`): con dos negocios la cuenta
  dice que falta elegir y no elige ninguno; con uno entra y no lo dice; sin
  ninguno, tampoco; la lista trae el rol de cada negocio y el último usado
  primero, también después de salir y volver a entrar; no trae uno donde la
  suspendieron ni el de otra persona; elegir uno ajeno da 404.
- **La pestaña:** con otro negocio, invitar, sumar un local, guardar y
  publicar un aviso y responder una postulación dan 409 y la base queda igual;
  con otra persona, su propio texto; sin encabezados pasa como hoy; postular,
  el perfil y lo público no comparan el negocio; el sistema de gestión sigue
  exigiéndolos. Cada pedido lee la sesión una sola vez.
- **A la vez** (`pruebas/carreras/`): elegir mientras le dan de baja no abre
  el negocio; cambiar de negocio entre la comprobación y el guardado no guarda
  en el otro.
- **El cliente:** el 409 de la pestaña conserva el número de la operación y los
  demás lo renuevan como hoy; un 409 por otro motivo (el aviso que retiró el
  equipo, el que otra persona cambió) no saca el aviso de dos pestañas; lo
  público sale sin la persona ni el negocio.
- **Web:** Mi cuenta nunca ofrece registrar a quien trabaja en alguno ni
  cuando la lista falló; el regreso rechaza lo que no está en la lista; el
  menú con uno y con dos; al volver a la pestaña sale el aviso y no se vuelve
  a leer la página; releer el marco después de guardar no cambia el negocio de
  la pestaña; a quien le falta elegir, el menú le ofrece «Ir a mi negocio»;
  quien tiene uno ve la página aunque la lista tarde.
- **De punta a punta** (`aplicaciones/talento/pruebas-e2e/`), una por cada
  «Terminado cuando»: Mis avisos, lista, elegir y ver solo los de ese negocio;
  cambiar desde el menú sin pasar por Google; el enlace de un aviso y postular
  sin lista; la baja con la sesión abierta; quien tiene uno entra como hoy.
  Además: el borrador va y vuelve; dos pestañas con una invitación a medio
  escribir; la lista caída y Reintentar; el historial.
- **Pantallas:** nombres de negocio largos y muchos negocios en
  `datos-al-limite`; `/elegir-negocio` declarada en las rutas por quien mira;
  el peso de la web bajo su techo (`peso.e2e.ts`); 375 px y computadora, en
  claro y en oscuro.

## Riesgos

- **Dos a la vez.** Es el centro de la ronda: decisiones 4, 5 y 6. Queda un
  caso angosto: si cambia de negocio justo mientras otra pestaña está
  cargando por primera vez, esa carga puede mezclar el nombre de uno con la
  página del otro. Todavía no hay nada escrito, y lo que intente guardar se
  compara con la sesión.
- **Sin internet o con el servidor caído.** La lista dice que no cargó y deja
  reintentar; nunca dice «no tiene negocio». Si elegir falla, se queda en la
  lista con su error. Si no se sabe si quedó, se vuelve a leer la cuenta.
- **Una persona sin ayuda.** Puede no entender por qué le preguntan. La
  pantalla dice en una línea que trabaja en más de un negocio, y cada fila
  lleva nombre y rol. Se prueba con alguien que no es del equipo, en su
  celular.
- **El enlace a un aviso de su otro negocio.** Verá que ese aviso no existe.
  La pantalla dice en qué negocio está y «Cambiar de negocio» queda a la
  mano. No se le dice «es de su otro negocio», porque pediría buscar en todos.
- **Alguien con muchísimos negocios,** por ejemplo un contador. La función de
  la base los recorre uno por uno y no tiene tope. Con decenas va bien; si
  llegan a cientos, hace falta buscar y pedir por partes, en su propia ronda y
  para los dos productos.
- **Dos negocios con el mismo nombre.** La lista los muestra iguales salvo
  por el rol. Se resolvería con el RUC, que esta lista hoy no trae. No se
  decide aquí: si aparece un caso real, se suma para los dos productos.
- **Otras rondas tocan los mismos archivos.** R30 (#671) cambia el cliente y
  la entrada; R33 y R12, el menú, el marco y Mis avisos; R35 (#677), Mi cuenta;
  R36 «cinco pantallas» (#678), Mi cuenta, el menú y el marco; R29 y R21, Mi
  cuenta; R20, Mi cuenta y `integrantes.tsx`. La que se construya después
  parte de lo que ya esté en `main`. R20 trae `/negocio/locales` y R29 una
  pantalla para corregir el RUC: si son de negocio, entran a la lista cerrada
  de la decisión 2, y la prueba lo exige. R28 y R34 no chocan: cambian qué lee
  el negocio de una postulación, no en qué negocio está. El 409 de R28 (el
  aviso retirado) se distingue por su clave.
- **Otra persona en la misma computadora, al postular.** Si en otra pestaña
  entró otra cuenta, postular desde la primera sale a nombre de la segunda,
  como hoy. Esta ronda no lo cambia: es de quien busca trabajo. El mismo
  control lo cerraría si se decide.

## Lo que encontró el arquitecto (23-dic-2026)

La T1. El subagente `arquitecto` contrastó el plan con `main` (964f3a2d) y otro
agente revisó cada punto. Ninguna decisión aprobada cambia. Lo que sigue
precisa cómo se construye; donde dice otra cosa que el texto de arriba, vale
esto.

- **El arreglo de la entrada va primero.** La rama
  `claude/angry-margulis-e22d6b` hace que cualquier ruta de negocio pueda
  anotar el único negocio de quien recién entra (`lectorConSuNegocio`, en
  `unico-negocio.ts`). Cambia los mismos archivos que la solicitud 1. T3, T4 y
  T5 empiezan cuando esté en `main`.
- **Decisión 4 (T5, T6).** Con la opción nueva, `exigirLaPestana` mira los
  encabezados antes de leer la sesión; hoy la lee primero (`pestana.ts:65-69`).
  Si no llegan, pasa sin leer nada: leerla anotaría un negocio en un pedido que
  nació en otra página. Si llegan, compara con la sesión ya resuelta
  (`sesionConNegocio`), o quien tiene un solo negocio y la sesión todavía vacía
  recibiría un 409.
- **Decisión 5 (T4).** Publicar lee la sesión tres veces. Lo que se recuerda
  tiene que incluir el negocio recién anotado, no solo la sesión cruda, y se
  guarda aparte por cada aplicación.
- **Nota del 23-dic-2026, al construir.** El arreglo de la entrada llegó a
  `main` (#689) distinto de como se describe arriba: `lectorConSuNegocio` usa el
  único negocio solo para ese pedido y no lo anota en la sesión. Donde dice
  «recién anotado» (aquí y en la T4), lo que se recuerda es la sesión ya
  resuelta con su negocio, y publicar como primer pedido lee una vez y no anota
  nada. Quien lo anota sigue siendo `GET /api/cuenta`. Ninguna decisión cambia.
- **El orden después del tope del cuerpo es obligatorio** (T4, T6), no una
  costumbre: si el cuerpo llega sin su largo, el tope arma un pedido nuevo y lo
  recordado antes se pierde. Comprobado en Node y, al construir (23-dic-2026),
  en la imagen del motor de la función publicada (Deno).
- **Decisión 1 (T3).** Se cuentan los negocios que devuelve
  `negociosDeLaCuenta`. `unicoNegocio` responde vacío tanto con ninguno como
  con dos.
- **Decisión 2 (T12, T14).** Falta en la lista
  `/avisos/<número>/postulaciones/<número>`, que llegó con R12: son siete
  pantallas de negocio y Mi cuenta. `/postulaciones/<número>` se queda, porque
  lleva a la nueva. Cada cargador pasa la dirección completa que se abrió, no
  la de su ruta: en la ficha corren dos a la vez. También la recibe
  `aOtraPagina` (`postulaciones.tsx`).
- **Decisión 6 (T10, T18, T21).** En el teléfono, la ficha vive ahora en un
  panel modal: el aviso de dos pestañas se ve y se toca encima de él.
- **Decisión 6 (T18).** En Postulantes el 409 llega por tres caminos: la página
  de error al entrar, dentro de la ficha al tocar una fila y en la lista del
  teléfono. Los tres reconocen la clave
  `identidad.errores.otro_negocio_activo`, no el número, y vuelven a leer
  después de «Seguir en».
- **Decisión 6 (T19).** Se conserva el vaciado de lo guardado al volver a la
  pestaña (`al-volver.ts:75-80`) y se quita solo la relectura.
- **Decisión 7 (T17).** El enrutador guarda la página que se deja: se vacía
  después de salir de ella. Si «Ir a» se toca estando ya en Mis avisos, esa
  página se relee sin mostrar lo anterior.
- **Decisión 9 (T7).** Ni R30 ni la T17 de «Entrar con Google» traen los
  encabezados: los escribe esta ronda. La S2 de R32 (#679) cambia los mismos
  dos archivos (`paquetes/cliente-web/cliente.ts` y
  `aplicaciones/talento/src/cliente.ts`): no se construyen a la vez.
  Nota del 23-dic-2026, de la revisión adversaria: por negocio se recuerda solo
  lo que es de un negocio. Lo de la persona y lo público van sin negocio, y
  todo, por persona cuando se sabe quién es.
- **R36** tiene su plan en `main`, no su código. Va a cambiar Mi cuenta y el
  marco: la que llegue segunda suma lo de la otra, con un solo botón principal
  (EX-10).

## Qué no cambia

- Quien trabaja en un solo negocio entra directo, y no ve lista ni nombre
  nuevo.
- Quien busca trabajo. Sus pedidos no comparan el negocio.
- Registrar un negocio se ofrece solo a quien no tiene ninguno.
- La baja sigue valiendo desde el pedido siguiente, y qué negocios se ven lo
  sigue decidiendo la base.
- El sistema de gestión y la app del teléfono.
- Quien llega sin sesión a una pantalla de negocio entra y cae en su cuenta,
  como hoy. Volver a la pantalla pedida después de entrar es de otra ronda.

## Skills y revisores

- Para este plan se siguieron `planear` y `tareas`. El subagente
  `arquitecto`, que pide `planear` cuando se tocan dos módulos, **no se
  corrió**: queda como la T1, antes del código.
- Al construir: `ruta-de-api`, `pantalla`, `sistema-de-diseno`,
  `design-taste-frontend` y `textos`.
- `/revision-adversaria`: **sí**, en las dos solicitudes. Tocan permisos y el
  aislamiento entre negocios.
- `revisor-de-pantallas` en la segunda.
