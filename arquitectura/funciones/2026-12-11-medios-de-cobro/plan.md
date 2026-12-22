# Plan al registrarse, medios de cobro y módulos que se apagan

Autor: DN
Fecha: 2026-12-11
Aprobó: FA, 2026-12-20

Se construye en el programa nuevo (`modulos/`, `paquetes/` y `aplicaciones/`).
Reemplaza al plan que lo ponía en `sistema/` (solicitud 378): la solicitud 377
retiró el mismo día la entrada donde iba a vivir. Lo reunió el subagente
`arquitecto` en su primera pasada, puesto al día con el código de hoy y con los
planes de «Gastos y compras» y «La web arranca» (solicitud 380, abierta).

## Antes de empezar

- **La entrega 1 no espera a nadie.** Es la base, las reglas y las rutas.
- **La entrega 2 (T16 en adelante) espera a tener en `main`:** la entrada nueva
  de app.coddvisor.com, que crea `aplicaciones/web`, y «La web arranca», que
  trae el marco y el menú como dato, que ya esconde lo apagado. El negocio
  sin RUC no lo trae «La web arranca»: la situación tributaria es de «Dar
  acceso por invitación» (su T4), y el menú no la lee (RF-PLA-01).
- **Dónde se elige el plan ya tiene respuesta.** La solicitud 381 se unió: al
  sistema se entra solo por invitación (RF-NEG-01). El plan aprobado de «Dar acceso
  por invitación» dice que la dueña elige su plan y su situación al crear su acceso,
  en «Su plan». Es lo que construye T17. (Cambio del 22-dic-2026: antes quedaba por
  confirmar.)
- **«Gastos y compras» espera a la entrega 1** (su decisión D9): usa la puerta
  de los medios antes de su T12.

## En qué base vive

Desde el 20-dic-2026 el ERP tiene su propia base, `coddvisor-gestion`, y las
cuentas viven en la pública, `coddvisor-talento-comunidad`, que es también el
registro (`../../propuestas/bases-por-producto.md`). Un administrador crea la
del ERP en el paso 11 de esa propuesta. (Cambio del 22-dic-2026, paso 8: antes
este plan suponía una sola base.)

| Qué | Dónde vive | Carpeta de `paquetes/base/` |
|---|---|---|
| Las seis tablas de `tesoreria` (`medio_de_fabrica`, `medio_de_cobro`, `version_de_medios`, `cambio_de_medios`, `operacion` y `uso_de_medio`) y las tres de los módulos (`configuracion.modulo`, `modulo_de_fabrica` y `modulo_del_negocio`) | Son del ERP. Hoy están en las dos bases, porque se despacharon antes de separarlas. La pública las retira en el paso 11; hasta entonces no cambian de forma en ninguna | Ya despachadas. Una corrección de sus funciones va en `migraciones-comun/` hasta el paso 11, salvo `identidad.encender_modulo`, que va en `migraciones-gestion/` |
| Los permisos de los medios y de los módulos (parte E) | En las dos: el registro los lee para dar accesos | Ya despachados. Otra fila de permisos iría en `migraciones-comun/` |
| Los medios de fábrica del Perú | En la del ERP, y hasta el paso 11 también en la pública | Semilla: `sembrarMediosPeru`, que llaman `sembrarPeru` y `sembrarGestionPeru` |
| Los medios y los módulos de cada negocio | En la del ERP. Se siembran cuando el negocio entra al ERP, no cuando nace (ver «Los medios nacen al entrar al ERP») | Los siembra la puerta, no una migración |
| Lo que se ofrece al registrarse (parte L) | En el registro: se lee antes de que exista el negocio | `migraciones-talento-comunidad/`. La trae la T5 de «Dar acceso por invitación» |
| La fila `ajustes` del menú (parte O) | En la del ERP, junto con el catálogo del menú | La carpeta donde nazca ese catálogo, en la T5 de «La web arranca». Se propone `migraciones-gestion/` |

**Qué espera.** Lo hecho (T1 a T15) no cambia. T18, T19 y T20 no esperan a las
dos bases. T17 sí: «Su plan» manda lo elegido a la ruta donde nace el negocio, la
T28 de «Dar acceso por invitación», que espera a los pasos 9 y 12. Con ella
esperan T21 y T22, que la necesitan.

## Lo que se construye

Entrega 1:

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | El módulo `tesoreria`, solo con sus medios de cobro: su página y su fila en 05, que por ahora usa a `nucleo` e `identidad` | `modulos/tesoreria/`, `arquitectura/modulos/tesoreria.md`, `../../bases/05-modulos.md` | RF-CAJ-01 |
| B | El esquema `tesoreria` y su rol de puertas `coddvisor_puertas_tesoreria`, con el reemplazo de `nucleo.rol_de_puertas`. Tablas: `medio_de_fabrica` (catálogo, por país y plan: nombre, orden, dónde cae, si da vuelto, si siempre está, los dos datos de la ola 6, desde cuándo), `medio_de_cobro` (custodia, los de cada negocio), `version_de_medios` (custodia, una fila por negocio), `cambio_de_medios` (libro) y `operacion` (custodia, por `op_id`) | Migración `…_tesoreria_medios.sql`, la foto y el candado | RF-CAJ-01, RNF-CFG-01, RNF-CFG-02 |
| C | Los medios de fábrica del Perú: efectivo en la caja, Yape y Plin en una cuenta | `paquetes/paises/pe/semillas.ts` | RF-CAJ-01, RNF-CFG-01 |
| D | Las puertas de los medios: `sembrar_medios` (se puede repetir), agregar, renombrar, prender, apagar, mover, eliminar y ordenar; `medios()` con los no eliminados y su versión, y `medio(id)`, también uno apagado | Migración B | RF-CAJ-01 |
| E | El permiso `tesoreria.medios_de_cobro` y el `configuracion.modulos`, solo del dueño | Migraciones B y F, filas de `identidad` | RF-NEG-05, RF-REG-01 |
| F | Los módulos como datos: `configuracion.modulo` (código y si se puede apagar), `modulo_de_fabrica` (cuáles trae encendidos cada plan, con su fecha) y `modulo_del_negocio` (encendido o apagado, con su fecha), y su puerta `configuracion.anotar_modulo`, detrás de `identidad.encender_modulo`, que revisa el permiso | Migración `…_modulos_del_negocio.sql`, con el rol `coddvisor_puertas_configuracion` | RF-REG-03, RNF-CFG-02 |
| G | Las reglas puras: `nombreComparable`, el medio que siempre está, `mediosAlCobrar`, `esperadoEnCaja` y `resumenPorMedio` sobre fotos de cobros | `modulos/tesoreria/dominio/` | RF-CAJ-01 |
| H | Los pasos al entrar: la ruta que abre o elige un negocio recibe del servidor lo que hace al entrar, que aquí siembra los medios y los módulos. Corre en la transacción de la base del ERP y se puede repetir | `modulos/identidad/servidor/`, `aplicaciones/servidor/` | RF-CAJ-01, RF-REG-03 |
| I | Los contratos Zod y las rutas `/api/tesoreria/medios` (leer, agregar, cambiar, ordenar y eliminar) y `/api/modulos` (leer y encender o apagar), con 403, 404 y 409 | `modulos/tesoreria/contratos/` y `servidor/`, `modulos/identidad/servidor/` | RF-CAJ-01, RF-REG-03, RF-NEG-05 |
| J | Los textos `tesoreria` y `configuracion` | `paquetes/textos/catalogo/es-PE/` | RNF-USA-01 |
| K | VF-07: el nombre de un medio de cobro o de un módulo no se escribe en una condición del código | `herramientas/valores-fijos`, su prueba y su fila en `../../bases/03-nada-fijo-en-el-codigo.md` | RNF-CFG-01 |

Entrega 2:

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| L | Qué planes y qué situaciones se ofrecen al registrarse: `configuracion.plan_en_el_registro` (el plan, su orden y si está `disponible` o `proximamente`) y `situacion_en_el_registro` (lo mismo para cada situación tributaria dentro del plan), y la puerta que lo revisa al abrir. Lo construye la T5 de «Dar acceso por invitación» | `paquetes/base/migraciones-talento-comunidad/` | RF-PLA-01, RF-PLA-03 |
| M | El registro, «Su plan»: los planes y las situaciones, con lo que no está disponible deshabilitado y «Próximamente» | `aplicaciones/web` | RF-PLA-03, RNF-USA-01 |
| N | Los componentes `Interruptor` y `ListaOrdenable` (subir y bajar con botones y teclado), con sus historias | `paquetes/ui-web`, con la skill `sistema-de-diseno` | RF-CAJ-01, RF-REG-03 |
| O | Ajustes: «Medios de cobro», como en la maqueta, y «Módulos», con un interruptor por módulo. El menú de «La web arranca» esconde lo apagado: aquí no se escribe otro filtro. Ajustes trae la fila `ajustes` del catálogo del menú, sembrada por una migración de esta función: sin módulo, del pie (`es_del_pie`), `permisos` `'{}'`, con su motivo en el comentario de la fila: todo integrante entra a Ajustes, cada parte muestra lo que su rol puede (el encargado, el vendedor y el contador ven los medios; solo el dueño los cambia y enciende o apaga módulos) y la puerta de cada operación decide; ícono `ajustes`; `orden` 10; del pie (`es_del_pie`); `esta_en_la_barra` no; su `clave_de_texto` en `menu.json`, nombrada en `menu: [...]` del `registro.ts` de `identidad`; la ruta declara `pantalla: "ajustes"`. | `aplicaciones/web`, y la carpeta donde nazca el catálogo del menú | RF-CAJ-01, RF-REG-01, RF-REG-03 |

## Decisiones

**Dónde se construye.** Se decidió el programa nuevo: ahí van la entrada nueva,
la web y todo lo que usa los medios. Se descartó `sistema/`: ya no tiene
pantallas de entrar ni `/api`, y habría que hacerlo otra vez. Se paga esperar a
la web para ver las pantallas; por eso hay dos entregas. Se rompe si la entrada
nueva no llega: los medios quedan listos, pero la dueña no los puede cambiar.

**Nace tesorería, solo con sus medios.** Se decidió que los medios sean de
`tesoreria`, como dice `05-modulos.md`. Se descartó ponerlos en
`configuracion`: habría que mudarlos al llegar la caja y los pagos. «Gastos y
compras» suma después `terceros` y `contabilidad` a su fila y sus tablas al
mismo esquema. Se rompe si `identidad` pasa a usar a tesorería: sería un
círculo, y por eso la siembra la conecta el servidor (parte H).

**Lo que recibe quien usa los medios.** Cada medio sale con su id, su nombre, su
destino (`caja`, `cuenta` o `aplicativo`), su orden y si está prendido; los
eliminados no salen, y uno apagado se puede pedir por su id. Es lo que pidió
«Gastos y compras» (D9). Quien cobra o paga copia el nombre y el destino. Se
descartó que guarden solo el id: renombrar cambiaría las ventas de antes. Se
rompe si alguien agrega un cuarto destino sin avisar a quien lee.

**Todo módulo se puede apagar, y lo cuida un dato.** Se decidió un mecanismo
general en `configuracion`: qué módulos existen, cuáles se pueden apagar,
cuáles trae encendidos cada plan y cuáles tiene cada negocio, con fecha. Apagar
no detiene lo que otros necesitan: con tesorería apagada se sigue cobrando. Se
descartó un interruptor solo para tesorería: el siguiente módulo haría el suyo.
Se rompe si una pantalla pregunta por el nombre de un módulo: VF-07 lo atrapa.

**Quién cuida el permiso.** La base. Las puertas de tesorería lo revisan con
`identidad.exigir_permiso`. `configuracion` no puede usar a `identidad`, porque
`identidad` usa a `configuracion` (05): su puerta la ejecuta solo el rol de
puertas de identidad, detrás de `identidad.encender_modulo`. Se descartó
revisarlo solo en el servidor: un error del programa dejaría a un vendedor
cambiar dónde cae la plata. Se rompe si la aplicación recibe permiso de
ejecutar `configuracion.anotar_modulo`: lo mira una prueba.

**Los medios nacen al entrar al ERP.** Se decidió que el negocio nazca en el
registro y que sus medios y sus módulos se siembren en la base del ERP cuando
el negocio entra, con una puerta que se puede repetir. Son dos transacciones,
porque una sola no puede tocar dos bases. Si la siembra falla, el negocio existe,
nadie entra a una tienda sin medios, y volver a entrar la completa. Es lo que ya
hace `darLoDeFabrica` (`aplicaciones/servidor/src/gestion.ts`) cada vez que una
persona elige su negocio. Mientras el ERP corra sobre una sola base, como en las
pruebas de hoy, las dos cosas van en la misma transacción, y la prueba «si la
siembra falla, no queda negocio» (T11) sigue valiendo; la cambia el paso 12. Se
descartó que identidad llamara a tesorería (círculo), sembrar en la primera
lectura (una lectura que escribe) y que el registro escribiera en la base del ERP
al nacer el negocio, porque Talento no puede tener ninguna llave del ERP. Se
rompe si la siembra deja de poder repetirse, o si un paso llama a un servicio de
fuera: la transacción quedaría abierta esperándolo. (Cambio del 22-dic-2026:
antes nacían en la transacción que abre el negocio, y si uno fallaba no quedaba
negocio. La decisión se llamaba «Los medios nacen en la misma transacción», y así
la cita todavía `gestion.ts`.)

**El Básico es el plan `gratis` que ya existe.** `configuracion.plan` ya tiene
el plan de fábrica, `gratis`, y dos planes pagados de Talento. Se decidió usar
`gratis` como Básico, y que un plan sin medios o módulos propios tome los del
plan de fábrica. Los planes de Talento no salen en el registro del sistema: solo
salen los que están en `plan_en_el_registro`. Se descartó crear un plan
`basico` aparte: un negocio tiene un solo plan abierto. Se rompe si un negocio
paga un plan de Talento y otro del sistema a la vez: antes de vender el primer
plan pagado del sistema se decide cómo conviven, en su propia función.

**Historia y dos dueños a la vez.** La fila con el estado de hoy, el libro de
cambios y una versión por negocio, que se toma con candado. Primero se mira si
la operación ya se hizo y después la versión. Se descartó una fila por versión
del medio: complica lo único, y la copia en cada cobro ya guarda la historia.
Se rompe si una puerta cambia un medio sin tomar la versión.

**Prendido o apagado va en `estado`** (`activo` o `inactivo`, BD-18), y
`eliminado` solo para un medio que nunca se usó. Como cada cobro copia su medio,
apagar uno no saca sus cobros de ningún reporte. Que un módulo esté encendido no
es `estado`: es una regla con fecha. Se descartó una columna `prendido`: serían
dos verdades. Se rompe si un reporte filtra los cobros por el `estado` del medio.

**Saber si un medio ya se usó.** Quien lo usa avisa con la puerta
`tesoreria.marcar_medio_usado`, en su misma transacción. Se descartó que
tesorería mire las tablas de ventas: sería un círculo. Se rompe si una pieza
cobra sin avisar: por eso esa puerta es también la que entrega la copia del
nombre y del destino, y sin ella no hay con qué guardar el cobro.

**Cambiar lo de fábrica de un plan** es una fila nueva con su fecha, en las
semillas del país. Hasta el paso 11 llega a las dos bases, porque las dos tienen
esas tablas; después, solo a la del ERP, en `semillas-de-gestion.ts`. Nunca va en una
migración: ninguna fila de un país vive ahí. La aprueba un administrador y rige para
los negocios que entran al sistema por primera vez después.

## Pruebas

Niveles: D, reglas puras; B, base; R, ruta del servidor; P, pantalla en el
navegador (entrega 2). Cada prueba nombra su código.

RF-CAJ-01:

| Caso | Nivel |
|---|---|
| Una tienda nueva tiene efectivo, Yape y Plin prendidos, en ese orden | B, R |
| Yape en una cuenta: cobrar por Yape no suma al efectivo | D |
| «Vales» en la caja: S/ 30 suben S/ 30 lo esperado | D, B |
| Plin apagado deja de salir al cobrar; las ventas de antes lo nombran | D, B |
| Plin apagado con S/ 30 cobrados: el cierre muestra Plin con S/ 30 | D |
| Plin prendido de nuevo vuelve a su lugar | B |
| El efectivo no se apaga, no se elimina ni cambia de destino | B, P |
| «Contado», el efectivo renombrado, sigue sin apagarse | B |
| Cambiar Yape a la caja no cambia un cierre ya hecho | D |
| Renombrar a «Plin del negocio» deja las ventas de antes con «Plin» | D, B |
| «yape» con Yape no se guarda | D, B, R |
| Eliminar Plin usado ofrece apagarlo | B, R, P |
| Yape primero sale primero | D, B |
| Plin apagado mientras otra caja cobra sin red: la venta queda con Plin | D |
| El encargado, el vendedor y el contador ven los medios y no los cambian | B, R, P |
| «Transferencia» agregada a un plan: el negocio nuevo nace con ella, los de antes no | B |
| Dos dueños a la vez: nadie pisa al otro | B, R (carreras) |
| La misma operación dos veces se aplica una vez | B, R |
| Si la siembra falla, no queda negocio (con una sola base). Con dos, el negocio existe, nadie entra a medias y volver a entrar completa la siembra: esa prueba la trae la ficha (paso 12) | R |
| Un negocio no ve los medios de otro | B, R |

RF-REG-03:

| Caso | Nivel |
|---|---|
| Un negocio nuevo del Básico tiene tesorería encendida y ve sus medios | B, R, P |
| Apagar tesorería la saca de todo menú y pantalla, y se sigue cobrando | B, P |
| Encenderla de nuevo muestra los medios tal como estaban | B |
| Un módulo que no se puede apagar no ofrece el interruptor, y la base lo impide | B, P |
| Cambiar los módulos de fábrica de un plan cambia los negocios nuevos y no los de antes | B |
| El encargado y el vendedor no encienden ni apagan | B, R, P |

RF-PLA-03 (entrega 2): el Básico se elige y los demás salen deshabilitados (R,
P); dentro, solo «sin RUC» (R, P); un pedido con algo deshabilitado no abre el
negocio (B, R); habilitar Nuevo RUS lo deja elegir en el registro siguiente (B).

RF-PLA-01 (entrega 2): un negocio del Básico que cambia de régimen sigue en el
Básico (B).

RF-NEG-05: solo el rol dueño lleva los dos permisos nuevos (B).

RF-REG-01: un medio de fábrica nuevo sale sin tocar las pantallas (B, P).

RNF-CFG-01: VF-07 atrapa un nombre de medio o de módulo en una condición; un plan
sin un medio que dé vuelto y caiga en la caja no se guarda (B); otro país
siembra los suyos sin tocar el código (B).

RNF-CFG-02: dos fechas, una a cada lado de un renombre o de apagar un módulo:
cada una usa la suya (B).

RNF-USA-01: los textos pasan la revisión del catálogo, y cada rechazo dice qué
pasó y qué hacer (R, P).

## Riesgos

- **Dos personas a la vez.** La versión por negocio: el segundo dueño ve lo que
  cambió y decide de nuevo. Apagar un módulo mientras otro cambia los medios no
  pierde nada.
- **Sin internet.** Los medios se cambian solo con conexión. Un cobro hecho sin
  red se acepta con su copia, aunque el medio hoy esté apagado.
- **Otra función toca el mismo esquema.** «Gastos y compras» también reemplaza
  `nucleo.rol_de_puertas` y cambia la fila de tesorería en 05. Quien una después
  pone al día su migración con la de antes. Esa función es de cada base (BD-14):
  la versión del ERP va en `migraciones-gestion/`, nunca en una común.
- **La entrega 2 depende de dos funciones de otras personas.** Si se atrasan, la
  1 ya sirve a Gastos, y el dueño usa los medios de fábrica.
- **Una persona sin ayuda.** Cada rechazo dice qué hacer (EX-04). Apagar
  tesorería avisa que se sigue cobrando igual.
- **Cien mil negocios y un segundo país.** Unas diez filas por negocio, con
  índices que empiezan por `tenant_id`. Otro país son sus semillas.

## Qué no cambia

- `identidad.abrir_negocio` y el portero: la siembra es un paso aparte.
- Talento: sus planes, sus derechos y sus rutas.
- `sistema/`: no recibe nada.
- RF-VEN-06: sus dos datos se guardan, pero no se muestran.
- Las cuentas con nombre, los bancos y los pagos: llegan con sus funciones.

## Reglas que cambian

Las aprueba un administrador, a la vista (`../../bases/06-antes-de-unir.md`):

1. `CLAUDE.md`: se deshacen los dos cambios de la solicitud 378 (que `sistema/`
   recibe funciones, y que las skills guían ahí), porque se hicieron solo para
   esta función. Va en esta solicitud.
2. El candado ya no se cambia para cerrar `sistema/`.
3. `05-modulos.md`: `tesoreria` usa hoy a `nucleo` e `identidad`. Va en T1.
4. `03-nada-fijo-en-el-codigo.md`: VF-07. Va en T15.

## Skills y revisores

- Skills: `modulo`, `base-de-datos`, `personalizacion`, `ruta-de-api`,
  `dinero-y-leyes`, `textos` y `sin-conexion`; en la entrega 2, `pantalla` y
  `sistema-de-diseno` con `design-taste-frontend`.
- Pide `/revision-adversaria` al cerrar cada entrega: toca plata, permisos,
  tablas y migraciones.
- Revisores: `revisor-de-base`, `revisor-concurrencia`,
  `revisor-estados-imposibles`, `revisor-reglas-del-proyecto` y `verificador`;
  en la entrega 2, `revisor-de-pantallas`.
