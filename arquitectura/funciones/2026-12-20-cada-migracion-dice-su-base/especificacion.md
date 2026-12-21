# Cada migración dice para qué base es

Autor: FA
Fecha: 2026-12-20
Cumple: BD-01, BD-14, BD-15, BD-16, CT-01, RNF-PRO-05
Aprobó: FA, 2026-12-20

## Para qué

El 20-dic-2026 la fundadora respondió que, si Talento se cae, el ERP sigue
(R2). De ahí salió la propuesta, aprobada ese día, que pone el ERP en su
propia base (`../../propuestas/bases-por-producto.md`). Esa base, la base del
ERP (`coddvisor-gestion`), todavía no existe.

Hoy los cambios de la base tienen un solo camino. Todo lo que se une a `main`
llega a la base pública (`coddvisor-talento-comunidad`), donde viven Talento y
las cuentas. Un cambio de la base es una migración: un archivo que crea o
cambia tablas. Una solicitud puede traer varios.

Es como un almacén con una sola puerta de despacho. Mientras hay una sola
tienda, todo paquete llega a ella. El día que abre la segunda, cada paquete
necesita su etiqueta. Si no, las prendas de la tienda nueva terminan en la
vieja.

Por eso, desde ese día, ninguna tabla nueva del ERP se puede unir
(`../../bases/02-base-de-datos.md`, «Reglas que revisa una persona», 6). La
caja, las ventas y los gastos esperan: 68 de las 164 tareas pendientes del
primer corte web y 22 de las 32 de la caja por dentro.

Esta función pone la etiqueta. Cada cambio dice a qué base va, y la máquina lo
revisa. Lo del ERP vuelve a poder unirse sin tocar la base pública. Y queda
ensayado cómo nacerá la base del ERP, para que el día que se cree (paso 11 de
la propuesta) nazca limpia.

## Quién lo usa

Nadie la ve en una pantalla. La sienten:

- **quien escribe una tabla nueva**, persona o sesión, que sabe dónde va cada
  cambio y lo comprueba la máquina, no la memoria;
- **la base pública**, que recibe exactamente lo mismo que hoy, ni más ni
  menos;
- **el ERP**, cuyas tablas se construyen y se prueban desde ya en una base de
  pruebas con la forma que tendrá la real;
- **la fundadora**, a quien un cambio del ERP nunca le rompe Talento.

## Lo que hace

### 1. Lo ya despachado y tres destinos

Los 64 cambios ya sellados quedan
cerrados. Llegan a las dos bases, y no se les suma ninguno.

Cada cambio nuevo va a uno de tres destinos, y lo dice el lugar donde se
guarda:

| Destino | Llega a | Qué lleva | Ejemplo |
|---|---|---|---|
| Lo común | Las dos bases | Lo que toda base necesita para nacer y cumplir sus reglas: la forma de toda tabla, los tipos de número, las monedas y el registro de los cambios aplicados. También las funciones de las cuentas que usan las dos, y las filas de permisos, aunque nombren una acción del ERP | La regla que da forma a toda tabla nueva |
| La base pública | Solo `coddvisor-talento-comunidad` | Las cuentas, los negocios y sus accesos, Talento y, después, la comunidad | Un aviso de trabajo |
| El ERP | Cada base del ERP (hoy, solo `coddvisor-gestion`) | Medios de cobro, caja, ventas, compras y gastos, catálogo, inventario, contabilidad, clientes y proveedores, facturación, y las reglas de cada tienda | La apertura de una caja |

Cada esquema y cada tabla de hoy tiene su destino en una lista cerrada que lee
la máquina. La lista sale de la regla 6 de `../../bases/02-base-de-datos.md`.
Esta función no cambia qué va en cada base. Sí cambia el texto de la regla 6.
Deja de decir que la cadena es una sola y nombra lo que hoy no nombra. Dice
que una fila de permisos común puede nombrar una acción del ERP. Y pasa a
revisarla la máquina. La propuesta cambia en la misma solicitud.

La propuesta hablaba de dos destinos, el de hoy y el del ERP, y pedía que el
plan confirmara la forma. Con dos no alcanza. Si lo común y Talento van
juntos, la base del ERP tendría que recibir todo Talento para recibir lo
común. Y la propuesta dice que en ella no va nada de Talento ni de la
comunidad.

### 2. Cómo nace la base del ERP

La base del ERP recibe lo ya despachado, igual que la pública. En seguida
retira lo de Talento: sus tablas, sus funciones y su rol. Así, lo que
comparten las dos sale con el mismo texto, sin escribirlo dos veces. De eso
solo cambian tres cosas: los permisos que tenía el rol de Talento, las
anotaciones de las tablas retiradas en el registro de tablas, y la lista que
dice qué rol cuida las puertas de cada área, que ya no nombra Talento.

El retiro se niega si encuentra una cuenta, la llave del portero o un dato de
Talento: solo corre en una base recién nacida. Las cuentas y los negocios llegan vacíos, como los
deja lo ya despachado. Los planes, los roles y los permisos llegan con sus
filas de fábrica. Así quedan hasta que la ficha (pasos 9 y 12) decida cómo
llegan de verdad.

La propuesta dejaba este retiro para el paso 11. Se adelanta porque hoy es
barato, la base todavía no existe, y así el ERP se prueba desde el primer día
con la forma que tendrá.

### 3. La base pública no nota la diferencia

- Recibe, nombre por nombre y huella por huella, la misma lista que recibía de
  `main`. Nada se le vuelve a aplicar ni cambia.
- Un cambio del ERP nunca le llega. Unir un cambio que solo toca la cadena del
  ERP (sus cambios, su sello, su foto y su siembra) no la vuelve a migrar ni a
  publicar.
- Su siembra deja lo mismo que hoy, incluidos los medios de cobro de fábrica.
  Lo que se sume después a la siembra del ERP no le llega.

### 4. Cada base con su sello y su orden

- Cada base tiene su propio sello: la lista de huellas que impide editar un
  cambio ya aceptado (BD-15). Un cambio común queda en los dos sellos con la
  misma huella.
- Ninguna base recibe un cambio con fecha anterior al último que ya tiene. Un
  cambio común va después de lo último de las dos bases (CT-01).
- Dos solicitudes que llegan a una misma base chocan y se ordenan antes de
  unirse, en cualquier orden y con días de diferencia. Dos que van a bases
  distintas no se estorban.
- Una solicitud puede traer cambios de varios destinos. Cada base los recibe
  por fecha.
- Un cambio que falla en una base no la deja a medias. Queda en el último que
  aplicó y no recibe nada nuevo hasta corregirlo, y la otra base sigue. Por
  eso ningún cambio común se une sin aplicarse antes en las bases de pruebas
  de los dos destinos, armadas como nacerán.

### 5. La máquina revisa la regla 6

La revisión automática frena:

- un cambio nuevo en lo ya despachado, que está cerrado;
- un cambio de la base pública que crea o llena una tabla del ERP, le cambia
  la forma, crea un esquema o una vista del ERP, o crea o reemplaza una
  función del ERP;
- un cambio del ERP que corrige una función de las 9 tablas del punto 7: va
  como común;
- un cambio del ERP que crea o llena una tabla de las cuentas, de Talento o
  de la comunidad;
- un cambio común que crea un esquema de una sola base, o que crea, cambia o
  nombra una tabla o una función que solo usa una base;
- un cambio común que reemplaza una pieza que cada base tiene a su manera;
- un esquema que no tiene destino en la lista;
- un cambio sin sello, o con una fecha que no va después de lo último de sus
  bases.

Cada mensaje dice a qué destino mover el cambio. Las filas de permisos son
comunes aunque nombren una acción del ERP: el registro de las cuentas las
necesita para dar accesos.

En `../../bases/02-base-de-datos.md`, la regla 6 sale de «Reglas que revisa
una persona» y pasa a BD-15. En `../../bases/06-antes-de-unir.md`, su
pregunta pasa de «Lo que responde una persona» a «Lo que revisa la máquina».
Los cambios de los tres destinos pasan por las mismas revisiones de hoy: el
plan antes del código, la regla y el revisor de la base y el orden contra
`main`.

### 6. Una base de pruebas, una foto y un verificador por base

- Una prueba arma la base pública sola, como hoy.
- Una prueba arma la base del ERP sola, por el mismo camino que usará su
  migrador: lo ya despachado, el retiro, lo común y lo del ERP. Nace sin
  ningún esquema, tabla, función ni rol de Talento o de la comunidad, y anota
  en su registro cada cambio desde el primero.
- Cada base tiene su foto: lo que muestra cómo queda después de todos sus
  cambios. Lo común dice lo mismo en las dos fotos, salvo una lista cerrada
  con su porqué.
- El verificador revisa cada base con sus propias listas. Lo que vale en una
  no se acepta en la otra, y lo que no existe en una no es una falta en ella.
- La siembra de cada país se parte en lo común y lo del ERP. Cada base recibe
  lo suyo, todo o nada, y repetirla no cambia nada. Sumar un país solo suma
  su siembra.

### 7. Las 9 tablas del ERP que ya están en la base pública

Son 6 de medios de cobro y 3 de los módulos que cada negocio enciende o apaga
en Ajustes. Ya están en la base pública y sus cambios ya están sellados: no se
pueden mover. Se quedan ahí hasta el paso 11, que las retira contando sus filas. La
base del ERP las recibe con lo ya despachado.

Hasta el paso 11 son iguales en las dos bases. Ningún cambio les suma
columnas ni les cambia la forma, y una corrección de lo que falla llega a las
dos como cambio común. Las tablas nuevas del ERP que viven en su mismo
esquema, como la caja, van solo a la base del ERP.

### 8. Las reglas cambian con su revisión

En la misma solicitud que trae el código cambian todos los documentos,
revisiones y ayudas que hoy dicen que la cadena es una sola. La lista exacta
la da el plan. Cada frase cambia junto con la prueba que la cumple. Los
flujos de GitHub van en la solicitud siguiente: la revisión «Plan antes del
código» no deja cambiarlos junto con código.

## Lo que cumple

- **BD-01.** El registro de tablas sigue diciendo la verdad: cuando una
  migración que contrae retira una tabla, retira también su anotación, y
  ninguna anotación queda sin su tabla.
- **BD-14.** Toda función tiene una sola firma: la lista de esquemas con
  puerta pasa a ser de cada base, y una prueba exige que las dos versiones
  coincidan en lo que comparten.
- **BD-15.** Las migraciones llevan fecha, solo agregan y no se editan:
  ahora con un sello por base, lo ya despachado cerrado y cada cambio en el
  lugar de su destino.
- **BD-16.** Qué tablas de control lleva cada base, empezando por el registro
  de los cambios aplicados.
- **CT-01.** Lo publicado no cambia, y ninguna base recibe un cambio fuera de
  orden. Una prueba con git muestra que el choque que hoy protege sigue donde
  hace falta.
- **RNF-PRO-05.** La revisión automática frena el cambio que edita uno ya
  aceptado o no va sellado, en las dos bases.

## Fuera de alcance

- **Crear `coddvisor-gestion`**, su organización, sus llaves y el flujo que la
  migra en la realidad: paso 11.
- **Qué se hace si un cambio común falla en una base real después de llegar a
  la otra.** Lo escribe el paso 11, antes del primer cambio real del ERP.
  Hasta entonces, la base del ERP solo existe en las pruebas.
- **Retirar de la base pública las 9 tablas del ERP que ya están ahí** (6 de
  medios de cobro y 3 de los módulos): paso 11.
- **La ficha** de cada negocio y cómo llegan a la base del ERP las cuentas y
  los negocios: pasos 9 y 12.
- **Corregir los planes** que suponen una sola base: paso 8.
- **Que un cambio del programa del ERP no publique Talento**: paso 10.
- **Que la lista de esquemas con puerta se lea del nombre de su rol**, sin
  escribirla a mano: una solicitud propia, después de esta.
- **`sistema/`** y su cadena, que siguen como están.

## Terminado cuando

- Dado un cambio del ERP unido a `main`, la lista que recibe el migrador de la
  base pública no lo trae. Lo comprueba una prueba.
- El sello de la base pública no cambia ni un byte, y su lista es la misma de
  antes de esta función.
- La máquina frena cada caso de «La máquina revisa la regla 6», cada uno con
  su prueba, y el mensaje nombra el destino correcto.
- Dos solicitudes abiertas a la vez, de destinos que llegan a una misma base,
  chocan. Una común y una del ERP se ensayan en los dos órdenes, con el mismo
  control de orden del migrador.
- Una base del ERP nacida por el mismo camino que usará su migrador anota cada
  cambio en su registro, y una segunda pasada no aplica nada. Pasa también en
  la imagen de Supabase.
- Una prueba comprueba que esa base no tiene ningún esquema, tabla, función ni
  rol de Talento o de la comunidad. Otra, que el retiro se niega si encuentra
  una cuenta, la llave del portero o un dato de Talento.
- Cada base tiene su foto, y las dos se rehacen con un solo paso. Lo común
  dice lo mismo en las dos, salvo la lista cerrada.
- Cada base pasa el verificador con sus listas.
- Cada base recibe su siembra dos veces, y la segunda no cambia nada. La
  siembra de la base pública deja lo mismo que hoy.
- Los documentos de «Las reglas cambian con su revisión» dicen lo nuevo, y la
  verificación de los dos lugares pasa.

## Dudas

Ninguna abierta. Las dudas de cómo las responde el plan.

## Aclaraciones

- 2026-12-20, FA: control de calidad encontró 28 puntos. Ninguno pedía una
  decisión de la fundadora: los responden las bases, la propuesta y sus
  respuestas del 20-dic-2026 (R1 a R5). Se corrigieron en el texto.
- 2026-12-20, FA: ¿dos destinos, como decía la propuesta, o tres? Tres. Con
  dos, la base del ERP recibiría Talento para recibir lo común, y la propuesta
  dice que no lleva nada de Talento.
- 2026-12-20, FA: ¿un sello por destino o por base? Por base. Con uno por
  destino, un cambio común y uno del ERP dejan de chocar, y la base del ERP
  puede recibir un común con fecha anterior a lo suyo. El migrador lo
  rechazaría.
- 2026-12-20, FA: ¿cómo nace la base del ERP sin recibir Talento? Recibe lo ya
  despachado y lo retira en seguida. Se descartó escribirle un punto de
  partida propio: dos copias de lo común, que se separan con el tiempo, como
  ya pasó con `sistema/`.
- 2026-12-20, FA: ¿las filas de permisos del ERP son del ERP o comunes?
  Comunes. Las lee el registro de las cuentas para dar accesos (regla 6 de
  02, «De los dos»).
- 2026-12-20, FA: ¿unir un cambio del ERP vuelve a publicar Talento? No, si
  solo toca la cadena del ERP. R3, Talento abre primero, ya dice qué se
  prefiere. Lo que toque el programa del ERP es del paso 10.
- 2026-12-20, FA: ¿qué pasa si un cambio común falla en una sola base real?
  Ninguno se une sin aplicarse en las dos bases de pruebas. La salida para la
  base real la escribe el paso 11, porque hasta entonces la base del ERP no
  existe.
- 2026-12-20, FA, al implementar: el retiro quita 13 tablas de control de
  Talento y 42 filas del registro, no 12 y 40. `control.visita_por_hora` es
  de Talento (solo la usa su rol, por columna), y la solicitud #552 sumó una
  tabla a `empleo`. La revisión adversaria sumó además: la guardia traba lo
  que mira (D1); la deriva deja fuera todo rol de una sola base (D7); la
  regla 6 frena también esquemas, vistas, funciones y cambios de forma del
  ERP en la carpeta pública, y las correcciones de las 9 fuera de la común
  (D8); y el aislamiento ensaya con las carpetas nuevas, en una solicitud de
  flujos aparte (D10).
- 2026-12-20, FA, al revisar el ajuste anterior: solo
  `identidad.encender_modulo` nace en la carpeta del ERP, como decía D5. Las
  demás funciones de los módulos son de las 9 tablas y se corrigen en la
  común, porque el servidor las usa en la base pública hasta los pasos 10 y
  11. El código las mandaba a la del ERP, y se corrigió. Además: D8 nombra
  `revisarDuenos`, que revisa los dueños en el catálogo; la común tampoco crea
  un esquema de una sola base; el flujo de Talento mira `padron.ts` y
  `ruc.ts`; entre la solicitud de código y la de flujos no se une otra; y lo
  despachado son 64 migraciones, porque la 552 se unió antes.
