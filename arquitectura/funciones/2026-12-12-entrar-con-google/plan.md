# Entrar con Google

Autor: DR
Fecha: 2026-12-12
Aprobó: DR, 2026-12-12

Lo armó el subagente `arquitecto` con la especificación aprobada, las bases y el
código de `main` del 12-dic-2026 (`7400be2a`). La guía de cómo se ve es la maqueta
`prototipos/entrar/`, que se mejora al construir: su autocrítica es lo primero que
se resuelve.

## Antes de empezar

Nada bloquea esta función. Se construye y se prueba entera con PGlite, PostgreSQL
en Docker y el Google falso que ya usa Talento
(`modulos/identidad/pruebas/google-falso.ts`). Llevarla a app.coddvisor.com es de
«La web se publica sola» (`../2026-12-12-la-web-se-publica-sola/`).

Lo que se encontró en el código, y que el plan resuelve:

- **Hoy una sesión de Talento abre el sistema.** El servidor ya tiene un modo
  `gestion` (`aplicaciones/servidor/src/app.ts`), que dejó la tesorería. Usa la
  cookie de Talento, y cualquier negocio recibe sus módulos al elegirlo. Una prueba
  lo afirma (`aplicaciones/servidor/pruebas/medios-y-modulos.test.ts`, «en Talento,
  abrir un negocio no siembra nada…»).
- **Nada guarda que un negocio tiene el sistema.** El plan no sirve: el de fábrica es
  el mismo de Talento. `configuracion.modulo_del_negocio` tampoco: se llena solo, la
  primera vez que alguien elige el negocio en el sistema.
- **La firma de la cookie no incluye su nombre.** Con la misma llave, el valor de la
  cookie de una aplicación abriría la otra.
- **La cuenta nace en la vuelta de Google** si el correo tiene un alta permitida,
  sin mirar desde qué aplicación entra.
- **La sesión dura 7 días y Better Auth la alarga sola cada día.** No alcanza para
  el vendedor ni respeta un tope.

## En qué base vive

Este plan se escribió con una sola base. Desde el 20-dic-2026 son dos: la pública
`coddvisor-talento-comunidad`, que es el registro de las cuentas, y la del ERP,
`coddvisor-gestion`, con una copia numerada de sus negocios, la ficha
(`../../propuestas/bases-por-producto.md`). (Cambio del 22-dic-2026, paso 8.)

| Qué | Dónde vive |
|---|---|
| Las migraciones de la solicitud 1, ya hechas | Despachadas, en `paquetes/base/migraciones/`: sus tablas existen en las dos bases. Un arreglo de sus funciones va en `migraciones-comun/`, salvo el de una que escribe en una tabla de las cuentas: ahí la revisión de la regla 6 lo frena, y va en `migraciones-talento-comunidad/`, con su línea en `DERIVA_PERMITIDA`. Desde la T9 de «Correo y contraseña», `control.sesion` y `control.entrada_por_dia` son de lo común, y el de una función que solo escribe ahí va en `migraciones-comun/`. Cómo llega ese arreglo a la del ERP lo dice el paso 9 |
| Quién tiene el sistema (`control.sistema_del_negocio`) | El original, en el registro. El ERP lee la copia que trae la ficha |
| Las sesiones del sistema (`control.sesion`) y cuántos entran (`control.entrada_por_dia`) | En la del ERP las del ERP, y en la pública las de Talento. No viajan. Al olvidar a una persona, cada base vacía las suyas |
| Con qué Google entra cada persona (`control.proveedor_cuenta`) | El original, en el registro. Si en la ficha llega uno distinto, el ERP sigue con el anterior hasta que se confirme (el punto 9 de la ficha): si no, quien tome el servidor de Talento pondría el suyo y entraría a la caja |
| Los tiempos de fábrica (`identidad.sesion_de_rol`, `identidad.sin_uso_permitido`) | En las dos, con lo despachado |
| Los tiempos que elige cada negocio (`identidad.sesion_del_negocio`) | Se usan solo en el ERP, y se recomienda que el original viva ahí. Lo dice la ficha |

Las pruebas de hoy corren con una sola base que tiene todo, y siguen valiendo:
prueban las reglas, no el reparto.

**Qué espera.** Ninguna tarea. Las que faltan (T17 y T22 a T32) son de la web y
corren contra el servidor de ensayo. Lo que sí va antes de cargar las llaves del
ERP es la tabla de abajo, y antes de que entre un negocio de verdad, la ficha
(pasos 9 y 12).

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| **El negocio tiene el sistema.** `control.sistema_del_negocio` (clase control): negocio, sistema, desde, hasta y quién lo dio, sin períodos cruzados. `control.sistema_del_equipo` suma `requiere_acceso`: verdadero en `sistema`, falso en `talento`. Entra a la lista cerrada del plano de control (BD-16) | Migración nueva; `paquetes/base/verificador.ts`; `arquitectura/bases/02-base-de-datos.md` | RF-NEG-01 |
| **La llave dice de qué sistema es.** `control.llave_del_portero` suma `sistema_codigo` (las de hoy, `talento`). `portero.abrir_negocio` conserva su firma y, con una llave del sistema, exige además el acceso. Al arrancar, el servidor pregunta de qué sistema es su llave; si no es la suya, no arranca | La misma migración (`-- reemplaza:`); `aplicaciones/servidor/src/` | RF-NEG-01, RNF-SEG-01 |
| **Una sesión es de un solo sistema.** `control.sesion` suma `sistema_codigo` (de fábrica, `talento`) y `ultimo_uso_en`, que nadie cambia por `/api/auth`. El adaptador de Better Auth solo ve las de su sistema, al leer y al cambiar. Un disparador rechaza una sesión del sistema de quien no trabaja en ningún negocio con acceso | La misma migración; `modulos/identidad/servidor/adaptador.ts` | RF-NEG-01, RNF-SEG-01 |
| **Los tiempos, como datos.** Catálogos `identidad.sesion_de_rol` (rol, tope y tiempo sin uso de fábrica) e `identidad.sin_uso_permitido` (rol y minutos: la lista corta). `identidad.sesion_del_negocio` (custodia): lo que eligió cada negocio, por tramos con fecha y con clave foránea a la lista. La pausa de 15 minutos y el día de más, en `identidad.regla` | Migración nueva | RF-NEG-13 |
| **Cuándo vence.** `identidad.vencimiento_de_sesion`, con la fórmula de la decisión 2. Puertas `anotar_uso_de_sesion`, `cambiar_tiempo_de_sesion` (permiso `identidad.tiempos_de_sesion`, solo del dueño), `negocios_de_la_cuenta` y `entrada_al_sistema`. Un cambio de rol, de situación o de acceso adelanta el cierre si le toca uno más corto | La misma migración | RF-NEG-13, RNF-SEG-01 |
| **Cuántos entran.** `control.entrada_por_dia` (sistema, día, resultado y veces), sin decir quién: entró, sin acceso, sin negocio, canceló o Google falló | Migración nueva | RF-NEG-01 |
| **La entrada de cada aplicación.** `EntradaDeLaAplicacion` suma, opcionales: el sistema, si pide acceso, si la sesión se renueva sola y cuánto dura la cookie. Talento no los pasa y queda igual | `modulos/identidad/servidor/autenticacion.ts` | RF-NEG-01, RF-NEG-13 |
| **Rutas.** `GET /api/entrada` (sin sesión: a dónde lleva «Pedir acceso»), `GET /api/negocios` (los suyos con el sistema; el último usado, primero), `GET /api/sesion` (cuánto le queda y la llave de sus borradores) y `POST /api/sesion/uso`. En el sistema, lo que es de un negocio pide además quién y en qué negocio cree estar la pestaña. Cancelar en Google vuelve sin mensaje | `modulos/identidad/contratos/` y `servidor/` | RNF-SEG-01, RF-NEG-13, EX-04 |
| **El servidor del sistema.** Su entrada, su cookie `__Host-coddvisor-gestion` y sus llaves con nombre propio (la tabla de abajo). Sin las rutas de empleo ni `POST /api/negocios` | `aplicaciones/servidor/src/` | RF-NEG-01 |
| **Lo que comparten las dos webs.** `pedir`, `operar` y el viaje a Google salen de Talento a un paquete, que recibe de cada web cómo se dice cada error. Después, `pedir` suma la persona y el negocio de la pestaña | `paquetes/cliente-web/` (nuevo), desde `aplicaciones/talento/src/` | EX-04, RNF-SEG-01 |
| **Componentes del catálogo,** cada uno con su historia y su prueba: `BotonDeGoogle` (logo oficial), `MarcoDeEntrada` (cielo, tarjeta, noche y día, y la pausa del fondo), `EscenaDeEntrada` (el gato) y `ListaParaElegir` | `paquetes/ui-recetas/`, `paquetes/ui-web/`, `paquetes/tokens/` | EX-10, EX-17, EX-18 |
| **La web.** `/entrar`, `/pedir-acceso`, `/aviso-de-privacidad`, `/elegir-negocio` y `/`, con el nombre del negocio, el de la persona, cambiar de negocio y «Salir» | `aplicaciones/web/` (nueva) | RNF-POR-01, RNF-POR-02, RNF-USA-01, EX-04, EX-20 |
| **La sesión en la web.** Anota el uso, tapa la pantalla al cerrarse, guarda los borradores cifrados y vuelve donde estaba. Ofrece `usarBorrador(pantalla)` a las demás funciones | `aplicaciones/web/src/sesion/` | RF-NEG-13, EX-12 |
| **Textos** `entrada`, `privacidad` y `oficina`, con el aviso de privacidad del sistema nuevo y su versión | `paquetes/textos/catalogo/es-PE/` | RNF-USA-01 |
| **Documentos.** Las páginas de `identidad`, y la frontera «una pantalla no entra a la base ni al servidor», que hoy solo mira a Talento | `arquitectura/modulos/identidad.md`, `.dependency-cruiser.cjs` | RNF-SEG-01 |

Todo lo de la base y las rutas es de `identidad`: la tabla de módulos de
`05-modulos.md` no cambia. Nada baja al teléfono.

### Las llaves del servidor

El sistema tiene su propio proyecto de Supabase, `coddvisor-gestion`, y **ninguna de
sus llaves es la de Talento**. Talento recibe a desconocidos de internet: si su
servidor tuviera una llave del ERP, quien lo tomara entraría a cualquier caja. Los
nombres con `GESTION_` se quedan, porque el servidor ya los usa. (Cambio del
22-dic-2026: antes Talento vivía en el mismo proyecto y dos filas eran
compartidas.)

| Llave | De quién es | Por qué |
|---|---|---|
| `GESTION_ORIGEN` y `GESTION_ORIGENES_DE_CONFIANZA` | Propias | Desde dónde se aceptan cambios |
| `GESTION_AUTENTICACION_SECRETO` | Propia | Firma la cookie |
| `GESTION_PORTERO_LLAVE` | Propia, y anotada en la base como del sistema | Decide si se exige el acceso |
| `GESTION_BORRADORES_SECRETO` | Propia | De ella salen las llaves de los borradores |
| `GESTION_REPARTIDOR_SECRETO` | Propia. La usa «La web se publica sola» | La puerta del servidor |
| `GESTION_PEDIR_ACCESO` | Propia. No es secreta | A dónde lleva «Pedir acceso» |
| `SEGUNDO_PASO_LLAVE` | Propia, con otro valor que la de Talento | Descifra el segundo paso. Quien ya anotó su app de códigos en Talento la anota otra vez en el sistema. Es lo que se recomienda, y lo decide la ficha (su punto 3): el secreto del registro lo puede leer quien tome el servidor de Talento, y si viajara no protegería nada |
| El cliente de Google (su identificador y su secreto) | Propio, con `app.coddvisor.com` como único origen y regreso | Quien tome el de Talento no puede pedir entradas al sistema. Google da el mismo identificador de una persona con cualquier cliente: la cuenta se reconoce igual |
| Las dos conexiones a la base | Propias, a `coddvisor-gestion` | El servidor del sistema no entra a la base pública con ellas. Con qué rol lee el registro lo dice la ficha (su punto 8) |

**Lo que el negocio cambia:** cuánto aguanta sin uso la sesión de cada rol. **Lo que
no se configura, por seguridad:** el tope total, que vale el tiempo más corto, y que
sin acceso no se entra.

## Decisiones

**1. El acceso se anota en un registro propio** (DR, 12-dic-2026).
- Se decidió: una fila dice que un negocio tiene un sistema, desde cuándo y quién
  se lo dio. La base la revisa en cada pedido, porque la llave con que el servidor
  abre dice de qué sistema es, y la exige otra vez al nacer la sesión. Así ninguna
  ruta puede olvidarse de preguntarlo. Los negocios que ya existen quedan sin fila, o sea sin acceso. Todavía
  nadie de la aplicación puede escribir ahí: esa puerta la pone «Dar acceso por
  invitación». Las pruebas la escriben como dueñas de la base.
- Se descartó: un módulo más del plan, porque se enciende solo y mezcla «qué trae su
  plan» con «quién puede entrar»; y una columna en `nucleo.tenant`, sin fecha ni
  autor.
- Se descartó también: una puerta aparte, `abrir_negocio_de`. Una ruta que siguiera
  con la de siempre se saltaría el acceso.
- Se rompe si: el servidor del sistema recibe la llave de Talento. Por eso lo
  pregunta al arrancar.

**2. La sesión no se cierra mientras se usa** (DR, 12-dic-2026).
- Se decidió: cada uso escribe en `vence_en` cuándo se cerraría si no hubiera otro.
  Es lo más temprano de estos tres momentos:
  1. el último uso más el tiempo sin uso (12 horas para la dueña);
  2. el tope (24 horas desde que entró), o el último uso más 15 minutos, lo que
     llegue después;
  3. el tope más un día.

  Los tiempos son los más cortos entre los de sus roles, en todos sus negocios con
  el sistema. Un rol sin fila en el catálogo usa los más cortos. Better Auth ya
  rechaza una sesión vencida, sin una lectura más por pedido.

  Acortar un tiempo adelanta `vence_en` de las sesiones abiertas en la misma
  transacción. Cuenta ese momento como un uso: quien está trabajando, también la
  dueña que lo cambió, tiene todo el tiempo nuevo por delante. Pasar a un rol con
  tiempos más cortos, o sumar un negocio que los tiene, hace lo mismo.
- Se descartó: calcularlo en cada pedido, que recorre todos los negocios de la
  persona cada vez; y los tiempos de Better Auth, iguales para todos.
- Se rompe si: alguien vuelve a encender la renovación de Better Auth en el sistema
  o su caché de sesión en la cookie, o si un uso que llega tarde revive una sesión
  vencida. Una prueba mira las tres cosas.

**3. Qué cuenta como uso.**
- Se decidió: ningún pedido cuenta por sí solo. La web mira lo que hace la persona
  (tocar, escribir, desplazarse) y lo avisa con `POST /api/sesion/uso`, que dice
  hace cuántos segundos fue. Avisa si pasó la doceava parte del tiempo sin uso o si
  faltan menos de 10 minutos para el cierre, nunca más de una vez por minuto, y
  también al dejar la página. Para la dueña es un aviso por hora. La respuesta trae el
  plazo de hoy. Una pestaña a la vista lo pregunta además cada 15 minutos, sin que
  cuente como uso, para enterarse si alguien lo acortó.
- Se descartó: contar cada pedido, porque una pantalla que se actualiza sola nunca
  se cerraría; y escribir en cada gesto, que con cien mil negocios son miles de
  escrituras por segundo.
- Se rompe si: el navegador se cierra de golpe antes de avisar. La sesión se cierra
  hasta una hora antes de las 12, nunca después.

**4. Sin acceso no queda nada.**
- Se decidió: en el sistema, el gancho de Better Auth niega toda cuenta nueva, y el
  de la sesión pregunta a `identidad.entrada_al_sistema`. Los dos vuelven a
  `/entrar` con su propio código de error, y la pantalla lo dice con su texto. El
  disparador lo exige otra vez en la base.
- Se descartó: crear la sesión y mostrar una lista de negocios vacía.
- Se rompe si: «Dar acceso por invitación» no abre esa puerta a quien trae una
  invitación vigente. Es lo primero de su plan.

**5. Dos pestañas, dos negocios o dos personas.**
- Se decidió: cada pestaña manda qué persona y qué negocio cree tener
  (`x-coddvisor-cuenta` y `x-coddvisor-negocio`). Si no son los de la sesión, el
  servidor responde 409, al guardar y al leer; si faltan, 400. Los encabezados solo
  comprueban: la persona y el negocio siguen saliendo de la sesión. La pantalla ofrece
  seguir en el que corresponde, con lo escrito en su sitio. Además, «Salir» cierra
  todas las pestañas de ese navegador a la vez.
- Los cambios de módulos y de medios ya mandan `negocioId` en el cuerpo y responden
  409. Lo conservan: los dos controles dicen lo mismo. Las rutas nuevas usan solo los
  encabezados.
- Se descartó: que cada pestaña elija su negocio. Cambia lo decidido en
  `identidad.md` y deja que un pedido nombre el negocio.
- Se rompe si: una pantalla pide datos sin `pedir`. Una regla de la revisión lo
  impide en `aplicaciones/web`.

**6. Los borradores, en esa computadora y cifrados.**
- Se decidió:
  - Van en IndexedDB con AES-GCM. Las llaves las deriva el servidor (HKDF, con su
    propio secreto) para esa cuenta, en ese negocio y en ese día. Las da
    `GET /api/sesion`, solo si el portero abre el negocio, y viven solo en memoria.
    Quien robe la de un día no abre lo que se escriba después.
  - El contenido, la pantalla y el `op_id` van cifrados, con un nombre que no dice
    nada. A la vista queda solo cuándo vence: a los 30 días.
  - «Salir» los borra, y antes pregunta si hay algo sin guardar. El cierre solo los
    conserva.
- Se descartó: sin cifrar, porque la computadora del local la usa toda la tienda; y
  en el servidor, que guarda más datos personales y no funciona sin internet.
- Se rompe si: cambia el secreto de los borradores. Los de esos días se pierden, y la
  pantalla empieza en blanco sin dar error. «Gastos y compras» (su D12) usa esta pieza
  en vez de la suya.

**7. Al cerrarse, la pantalla se desmonta.**
- Se decidió: la aplicación entera se quita y la llave se bota, en todas las pestañas.
  Antes de cerrar pregunta al servidor: otra pestaña puede estar en uso. Si el
  navegador trae de vuelta una página guardada, o la computadora despierta con el
  tiempo vencido, tapa primero y pregunta después.
- **Sin internet:** la web no deja guardar nada, así que al vencer el tiempo tapa la
  pantalla igual. No cierra ni borra: pregunta cuando vuelve la red. Si para entonces
  el servidor ya la dio por vencida, la persona entra otra vez y encuentra su
  borrador. Vender sin señal es de la app, y ahí no se tapa.
- Se descartó: un aviso con cuenta regresiva. Con 12 horas sin uso no hay nadie
  mirando. Y dejar la pantalla a la vista mientras no haya red: bastaría con apagar el
  wifi para que no se cerrara nunca.
- Se rompe si: una pantalla deja datos fuera de React, como en el título de la
  pestaña.

**8. El catálogo crece; nada se dibuja en la pantalla.**
- Se decidió:
  - Los movimientos de la escena van en un grupo propio de tokens. Lo que responde a la
    persona no pasa de 500 ms, y lo que se repite en el fondo dura segundos, como ya
    permite EX-17. La prueba de 200 ms sigue para todo lo demás.
  - Los colores del botón de Google entran a la lista de excepciones de la marca,
    con su porqué.
  - La letra Outfit vive en `aplicaciones/web`, con su licencia.
  - El fondo se detiene con un botón a la vista (WCAG 2.2.2).
- Se descartó: subir el límite de 200 ms para todo, y poner Outfit en
  `marca/fuentes`, que obliga a copiarla en `sistema/`.
- Se rompe si: las reglas de marca de Google piden otra letra u otra forma. Se leen
  al construir el botón.

**9. Sin dependencias nuevas.**
- Se decidió: React, TanStack Router y las piezas que ya usa Talento.
- Se descartó: TanStack Query y React Hook Form, que aquí no hacen falta. Los trae la
  función que los necesite.
- Se rompe si: nada.

**10. El aviso de privacidad nuevo tiene su dirección.**
- Se decidió: `/aviso-de-privacidad`, con su versión por fecha y una prueba con la
  huella de su texto. Dice qué se guarda (nombre, correo, foto, el identificador de
  Google, el navegador de cada sesión), dónde (São Paulo) y qué queda en la
  computadora. Enlaza al viejo, `/privacidad/`, que aquí no se toca. El enlace de
  vuelta lo pone «La web se publica sola» el día que se enciende.
- Se descartó: reemplazar el viejo, que todavía informa a las cuentas viejas.
- Se rompe si: se publica sin la revisión legal. «La web se publica sola» la pide
  antes de encender.

## Pruebas

B es la base; C, una carrera en PostgreSQL; S, el servidor; W, el navegador con
Playwright.

| Código | Caso | Dónde |
|---|---|---|
| RF-NEG-01 | Un Google sin acceso no deja cuenta, sesión ni negocio, y la pantalla dice cómo pedirlo | S, W |
| RF-NEG-01 | La dueña y el encargado de un negocio que solo está en Talento no entran. Insertar su sesión a mano tampoco se puede | B, S |
| RF-NEG-01 | El valor de una cookie de Talento, puesto con el nombre de la otra y con la misma llave, no abre el sistema. Al revés, Talento no la ve ni la alarga | S |
| RF-NEG-01 | Con la llave de Talento, el servidor del sistema no arranca | S |
| RF-NEG-01 | El conteo del día suma cada resultado y no dice de quién | B, S |
| RF-NEG-01 | `POST /api/negocios` no existe en el sistema | S |
| RF-NEG-01 | Google falla al volver; la persona cancela; la cuenta que ya no trabaja en ninguno | S, W |
| RF-NEG-01 | Invitar, vencer y el segundo negocio | De «Dar acceso por invitación» |
| RF-NEG-13 | La dueña vuelve a las 2 horas y sigue adentro; a las 12 sin uso, se cerró. El vendedor del lunes sigue el martes | B, S |
| RF-NEG-13 | Una hora de refrescos solos no alarga la sesión; un gesto sí | S, W |
| RF-NEG-13 | A las 24 horas trabajando no se corta; con 15 minutos de pausa se cierra; un día más tarde se cierra igual | B, S, W |
| RF-NEG-13 | Bajar a 1 hora rige en su negocio, también en las sesiones abiertas, y no en otro. A quien está trabajando no lo corta | B, C |
| RF-NEG-13 | Una vendedora que pasa a encargada tiene desde ese momento los tiempos de encargada | B |
| RF-NEG-13 | Un uso que llega tarde no revive una sesión vencida | B, C |
| RF-NEG-13 | Un tiempo fuera de la lista, o mayor que el máximo, lo rechaza la base | B |
| RF-NEG-13 | Vendedora en uno y dueña de otro: tiempos de dueña | B |
| RF-NEG-13 | Encargado, vendedor y contador no cambian tiempos | B |
| RF-NEG-13, EX-12 | Vuelve a la misma pantalla con lo escrito. La ayudante no lo ve, ni leyendo lo que guardó el navegador | W |
| RF-NEG-13 | Sin red, al vencer se tapa y no se borra nada; se revisa cuando vuelve | W |
| RF-NEG-13 | Vender sin señal desde el celular | De la sincronización |
| RF-NEG-13 | La sesión de Talento dura lo mismo que hoy | S |
| RNF-SEG-01 | La lista trae solo los suyos con el sistema. Si la sacan estando adentro, lo siguiente que toca responde 404 | B, S, W |
| RNF-SEG-01 | Dos pestañas con dos negocios, o con dos personas: 409 al leer y al guardar, y lo escrito sigue ahí. Sin los encabezados, 400 | S, W |
| EX-04 | Sin internet, un solo aviso que se va solo. «Salir» sin red dice que no se pudo | W |
| EX-10, EX-17, EX-18 | axe de noche y de día, solo con el teclado, 48 píxeles, la pausa del fondo y «reducir movimiento» | W |
| EX-20 | El peso del JavaScript, en cada cambio. La velocidad, en el teléfono de referencia | W, y a mano |
| RNF-POR-01, RNF-POR-02 | Chrome y Edge a 1280 píxeles; el navegador del celular a 375 | W |
| RNF-USA-01 | Todo texto sale del catálogo. Cinco personas sin contexto: cuatro entran solas | W, y a mano |

**Dos archivos de pruebas que ya existen cambian a la vista:**
`medios-y-modulos.test.ts` (18) y `carreras/rutas-de-medios-a-la-vez.test.ts` (4). Hoy
abren negocios y entran al sistema con la sesión de Talento, que es justo lo que
RF-NEG-01 ya no deja. Su preparación pasa a dar el acceso y a entrar por la puerta del
sistema; lo que comprueban de los medios y de los módulos sigue igual. Solo una cambia
lo que afirma: un negocio nacido en Talento recibe sus medios al elegirlo en el
sistema si tiene el acceso, y si no, 404 y nada sembrado. DN, que las escribió, lo ve
en la solicitud.

## Riesgos

- **Dos a la vez.** Acortar un tiempo mientras alguien entra podría dejar una sesión
  con el tiempo viejo. Un candado por cuenta ordena entrar, anotar uso y acortar; lo
  prueba una carrera.
- **La computadora compartida.** Si el Google de la dueña quedó abierto en ese
  navegador, su ayudante podría volver a entrar como ella. El sistema siempre pide
  elegir la cuenta, pero Google no siempre pide su contraseña. La pantalla de
  «Salir» lo dice, y también cómo cerrar Google. No se puede resolver entero desde
  aquí.
- **Google caído.** Si no responde mientras la persona está allá, ve el error de su
  navegador, no el nuestro. Solo se puede decir cuando vuelve. El botón deja de
  «trabajar» al volver con «atrás».
- **Sin internet o con el servidor caído.** La entrada se ve igual y lo dice. No se
  pierde nada de lo escrito.
- **Una persona sin ayuda.** Quien no tiene acceso queda esperando a una persona del
  equipo. El texto dice qué pasa después y por dónde le van a responder.
- **Cien mil negocios.** Con 300 mil sesiones abiertas a la vez son unas 80
  escrituras por segundo. Una contadora con 50 negocios los recorre solo al entrar y
  al avisar uso.
- **Un segundo país.** Los tiempos no dependen del país. El aviso de privacidad sí: va
  por idioma y país.

## Qué no cambia

- Talento: su cookie, sus 7 días, su alta, sus rutas y sus pruebas.
- Cómo se llama a `portero.abrir_negocio` y lo que responde con la llave de Talento. La
  puerta del equipo de Coddvisor.
- app.coddvisor.com, la comunidad y `/privacidad/`: nada se publica con esta función.
- Los medios de cobro y los módulos del negocio, salvo que ahora piden el acceso.
- La tabla de módulos de 05.

## En qué solicitudes va

| Solicitud | Qué trae | Espera a |
|---|---|---|
| 1. La base y la identidad | El acceso, la sesión, los tiempos, las rutas y el servidor del sistema | Este plan en `main` |
| 2. La web | El paquete compartido, el catálogo, las pantallas y la sesión en la web | La 1 |

## Lo que esto le cambia a otras funciones

- **«Medios de cobro» (DN):** un negocio recibe sus medios cuando tiene el sistema,
  no solo por elegirlo. El plan de fábrica `gratis` admite un solo integrante: con
  él, Rosa no puede tener ayudante. No frena esta función, pero sí la de sumar gente.
- **«Gastos y compras» (FE):** su borrador usa `usarBorrador`.
- **«La web arranca» (FE):** monta su marco sobre `aplicaciones/web`. Todavía dice
  «clave» y que la dueña entra «con su cuenta de hoy»; las cuentas viejas no pasan.
- **Quien suma a su gente:** en el sistema, una persona invitada por la dueña entra si
  ya tiene cuenta. Crear su cuenta desde ahí es de la función de sumar gente.
- **«Dar acceso por invitación»:** escribe en `control.sistema_del_negocio`, en el registro, y abre
  la puerta del alta a quien trae su invitación. `GET /api/negocio` exige hoy RUC y
  dirección, y un negocio sin RUC no cabe: lo resuelve ella.
- **La ronda R13 de Talento:** nada. El panel del equipo sigue con su propia puerta.

## Lo que encontró la revisión

Dos revisores independientes leyeron este plan el 12-dic-2026, después de la primera
aprobación. Encontraron 24 problemas entre este y el de «La web se publica sola». Lo
que más cambió aquí: la llave que dice su sistema, la sesión que cada aplicación solo
ve si es suya, las dos personas en dos pestañas, el cambio de rol, no cortar a quien
trabaja al acortar un tiempo, la llave de borradores por día y tapar la pantalla sin
red.

## Skills y revisores

- **La base:** skill `base-de-datos`, subagente `revisor-de-base`.
- **Las rutas:** `ruta-de-api`.
- **Los tiempos:** `personalizacion`.
- **El catálogo y las pantallas:** `sistema-de-diseno`, `design-taste-frontend`,
  `pantalla` y `textos`; subagente `revisor-de-pantallas`. Además,
  `modern-web-guidance` para lo que el navegador ya trae.
- **`/revision-adversaria` en las dos solicitudes:** la 1 toca permisos y datos
  personales; la 2, lo que queda en una computadora compartida.
- `pnpm verificar` en la raíz y `npm run verificar` en `sistema/`.
