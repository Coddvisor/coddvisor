# R53 Una cuenta para cada lado: el plan

Autor: FA
Fecha: 2026-12-29
Aprobó: FA, 2026-12-29

La base hace cumplir la regla; las pantallas la explican antes. Se entrega en seis
solicitudes: la regla apagada, la maqueta, dejar un negocio, las pantallas, el encendido y la
limpieza. El encendido espera a que Talento esté abierto (RF-TAL-33).

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| Saber si una cuenta trabaja en un negocio (activa o suspendida) y si es la dueña principal de alguno | `identidad.trabaja_en_un_negocio` y `identidad.es_duena_de_alguno`, nuevas; un índice por cuenta en `control.membresia_de_cuenta` | RF-TAL-60 |
| No postular ni guardar perfil del lado del negocio | `empleo.exigir_lado_de_la_persona`, dentro de `empleo.postular` y `empleo.guardar_perfil` (CV480) | RF-TAL-60, RF-TAL-08 |
| No registrar un negocio con perfil o postulaciones | Disparador de `empleo` sobre `identidad.membresia`, `el_lado_de_la_cuenta` (CV481). `identidad.abrir_negocio` crea la membresía antes que la empresa, para responder lo mismo con cualquier RUC | RF-TAL-60, RF-TAL-02 |
| Al aceptar una invitación, retirar lo de otros negocios | El mismo disparador, con `empleo.retirar_postulacion_de` | RF-TAL-60, RF-TAL-18, RF-TAL-09 |
| Que nada se retire sin haberlo leído | `GET /api/talento/al-aceptar/{negocioId}` dice qué se retira y da una huella; `POST /api/invitaciones/aceptar` la recibe y, si falta o cambió y hay algo que retirar, responde 409 (CV482) | RF-TAL-60, EX-04 |
| Dejar un negocio, activo o suspendido | `identidad.dejar_negocio` y `identidad.mis_lugares`; `GET /api/cuenta/negocios` y `POST /api/cuenta/negocios/{id}/dejar`, con su `op_id`. La dueña principal no puede (CV483) | RF-TAL-60, RF-TAL-18 |
| Borrar el perfil de la dueña | Columna `empleo.perfil_postulante.se_borra_en`; `POST /api/talento/perfil/aviso-de-borrado`; `empleo.vaciar_perfil_de`; `empleo.trabajo_borrar_perfiles`, dentro del trabajo `anonimizar_vencidos` | RF-TAL-60, RF-TAL-20 |
| El plazo y el interruptor | `empleo.politica`: `talento.dias_para_borrar_el_perfil` (30) y `talento.una_cuenta_por_lado` (0, después 1), con fecha | RF-TAL-60 |
| De qué lado está quien mira | `GET /api/cuenta` suma `trabajaEnUnNegocio` y si la regla ya rige; `GET /api/talento/mi-lado` dice si tiene perfil, cuántas en curso, si puede registrar y cuándo se borra | RF-TAL-60, RF-TAL-59 |
| «Use otro correo», una sola pieza en tres sitios | El aviso, Mi perfil y el registro del negocio; un regreso nuevo a `/abrir-negocio` en `regreso.ts`; Talento pide a Google que muestre la lista de cuentas | RF-TAL-60, EX-02, EX-04, EX-22 |
| Lo que pasa al aceptar, antes de aceptar | `rutas/invitacion.tsx` | RF-TAL-60, RF-TAL-18, EX-02 |
| Mi cuenta: postulaciones en curso, la fecha del borrado y «Dejar este negocio» | `rutas/pantalla-de-cuenta.tsx`, `rutas/mis-postulaciones.tsx`; Mi perfil se lee sin cambiar | RF-TAL-60, EX-22 |
| Se quita la fila provisional | Con la regla encendida no sale. En la limpieza se borran `src/lado-elegido.ts` y su prueba; `src/menu.ts` saca el lado de la cuenta | RF-TAL-59 |
| La maqueta de lo nuevo | `prototipos/talento/`, la que manda (cambio del 30-dic-2026: decía `prototipos/talento-rediseno/`) | RF-TAL-60, EX-22 |

## Decisiones

**A. La regla vive en la base, en dos puntos.** Se decidió: hacia buscar trabajo la miran las
puertas de `empleo`; hacia el negocio, un disparador de `empleo` sobre las membresías, como
`empleo.al_olvidar_un_local`. Se descartó: que `identidad` mire el perfil (cruza la frontera
de los módulos) y revisarlo solo en el servidor (deja pasar dos pedidos a la vez). Se rompe
si: un camino nuevo crea membresías sin pasar por esa tabla.

**B. Sin candado nuevo.** Se decidió: usar el candado de la persona, que ya toma toda
membresía al nacer o cambiar (`identidad.copiar_membresia`) y también postular y guardar el
perfil. El disparador nuevo corre después y mira con el candado tomado. Dejar un negocio
prueba ese candado sin esperar y, si está ocupado, pide repetir. Se descartó: un candado
propio, que sumaría un orden más que respetar. Se rompe si: alguien cambia el nombre del
disparador y corre antes que la copia. Una prueba lo cuida.

**C. Nace apagada y se enciende sola, con Talento abierto.** Se decidió: todo se publica con el
interruptor en 0, y las pantallas miran si la regla rige: apagada, se ven como las de R52. Una
solicitud aparte, solo con la migración que lo pone en 1, se une cuando las pantallas ya estén
publicadas y Talento esté abierto. Después, otra quita el interruptor, la fila provisional y
`lado-elegido.ts`. Se descartó: encenderla junto con las pantallas, porque la base se publica
antes que la web y por un rato nadie con algo que retirar podría aceptar una invitación; y
encenderla con Talento cerrado, porque el otro correo tampoco podría entrar. Se rompe si:
Talento tarda en abrir; hasta entonces rige lo de R52. Quien tenga abierta una página de antes
del encendido lee un error que le pide recargar.

**D. Las cuentas que ya tienen las dos cosas no se marcan.** Se decidió: reconocerlas por lo
que son, una dueña principal con perfil o alguien del equipo con postulaciones en curso.
Quien ya está del lado del negocio acepta otra invitación sin que se le retire nada más, y
quien ya es dueña principal registra otro negocio: ya había pasado de lado. Quien trabaja en un
negocio ajeno y tiene un perfil guardado no registra el suyo con esa cuenta (FA). Se descartó: una lista de cuentas de antes, que
habría que mantener. Se rompe si: hiciera falta saber cuáles eran de antes; no hace falta.

**E. Se guarda la fecha prometida, no el día en que leyó.** Se decidió: `se_borra_en` se
escribe al leer el aviso, y un cambio posterior del plazo no la acorta. El aviso sale cuando
ya no queda nada en curso. Antes de borrar, el trabajo vuelve a mirar: si ya no es dueña o
tiene algo en curso otra vez, quita la fecha y no borra. Se descartó: borrar con «Olvidar mis
datos», que olvidaría también lo que no es el perfil. Se rompe si: el perfil gana una columna
y el vaciado no la incluye; por eso hay una sola función que vacía, la que usan los dos.

**F. Qué termina una postulación.** Se decidió: están en curso la enviada con su aviso
abierto y «Me interesa». «Para la próxima» ya terminó, porque el negocio respondió. «Me
interesa» sigue hasta que el negocio responda o ella la retire, y el aviso se lo dice. Se
descartó: contar «Para la próxima» como en curso, porque nada la termina y el perfil quedaría
guardado sin fecha. Se rompe si: un negocio nunca responde a un «Me interesa»; ella puede
retirarlo. Al aceptar una invitación se retira todo lo que otro negocio todavía pueda leer,
también «Para la próxima».

**G. «Dueña» es la dueña principal.** Se sabe abriendo cada negocio de la cuenta, como ya hace
`identidad.abrir_negocio` para contar su tope, porque el índice de membresías no lo guarda y
las filas de otro negocio no se ven sin abrirlo. Son pocos por cuenta. Se decidió: a quien le dieron el rol de dueño por
invitación se le trata como a Carlos, porque puede salir. Se descartó: borrar el perfil de
todo el que tenga ese rol. Se rompe si: el negocio pasa a otra persona (R27); la revisión
antes de borrar lo ve.

**H. Lo leído viaja como un texto que `identidad` no entiende.** Se decidió: la ruta de aceptar
deja la huella en un valor que dura solo esa transacción, y el disparador de `empleo` la compara
con el candado ya tomado. Se descartó: compararla en el servidor antes de aceptar (deja pasar
dos pedidos a la vez) y que `identidad` lea las postulaciones (cruza la frontera). Se rompe si:
alguien acepta por otra ruta sin dejar ese valor; entonces se rechaza, no se retira a ciegas.

**I. Repetir «Dejar este negocio» no saca dos veces.** Se decidió: el pedido lleva su `op_id` y
la versión de la membresía que la persona vio. Repetido, responde lo mismo; atrasado, después de
que la invitaron otra vez, no la saca; de un negocio donde nunca estuvo, 404. Se descartó:
fiarse de cómo está hoy la membresía, porque volver usa la misma fila. Se rompe si: la versión
no viaja en la pantalla.

## Pruebas

**La base** (`paquetes/base/pruebas/una-cuenta-por-lado.test.ts`):

- RF-TAL-60: con la regla apagada, nada cambia.
- RF-TAL-60, RF-TAL-08: ni la dueña, ni el encargado, ni quien está suspendido postulan o
  guardan perfil.
- RF-TAL-60, RF-TAL-02: con perfil o una postulación no nace el negocio, ni su empresa ni su
  local; sin nada, nace; olvidada, nace con el mismo correo. Un RUC tomado y uno libre responden
  lo mismo. Quien trabaja en un negocio ajeno con perfil guardado, tampoco.
- RF-TAL-60, RF-TAL-18, RF-TAL-09: al aceptar se retiran las de otros negocios, con su
  entrevista, y la de ese queda. Si algo falla no se retira nada, y repetirlo da lo mismo. Sin
  haber leído lo que se retira, se rechaza.
- RF-TAL-60: de baja del único negocio vuelve su perfil; con dos, no. Dejar el negocio vale
  activo y suspendido; la principal no puede; un pedido atrasado no saca a quien volvió.
- RF-TAL-60: quien ya tenía las dos cosas responde lo suyo y no postula a otra.
- RF-TAL-60, RF-TAL-20: el perfil se borra pasado el plazo desde que lo leyó; sin leerlo, con
  algo en curso o si es de un integrante, no. «Para la próxima» no cuenta como en curso y «Me
  interesa» sí. Corre sin ningún negocio abierto.
- RF-TAL-60, RF-TAL-16: al restaurar una copia, ninguna cuenta queda con las dos cosas.

**Dos a la vez** (`aplicaciones/servidor/pruebas/carreras/`, con PostgreSQL): postular y
aceptar; guardar el perfil y registrar; dejar y aceptar; suspender y aceptar; borrar el perfil
y guardarlo.

**El servidor:** cada ruta con sus errores, y que ninguna ruta del negocio diga que alguien de
su equipo tiene perfil ni a dónde postuló.

**La web:** `menu.test.ts` con la regla nueva (RF-TAL-59), y en el navegador el recorrido de
«Terminado cuando» (RF-TAL-60, EX-02, EX-04, EX-22), a 375 px y en computadora, en claro y en
oscuro.

Las pruebas de hoy que usan una sola cuenta como dueña y postulante cambian porque la regla
cambió: cada una pasa a usar dos cuentas, sin quitar lo que comprueba.

## Riesgos

- **Dos pedidos a la vez de la misma cuenta.** Vale el primero y el otro lee por qué. Lo
  prueban las carreras.
- **Google vuelve a entrar con la misma cuenta.** Hoy Talento no le pide mostrar la lista, y
  «entre con otro correo» daría vueltas. Se cambia en esta ronda y se prueba con un Google
  de verdad antes de encender la regla.
- **Talento cerrado.** El otro correo no entraría sin invitación, y quien pide que lo olviden
  pierde la suya. Por eso la regla espera a que Talento abra.
- **Alguien abandona el registro** porque le pide otro correo. No se midió. El mensaje sale
  antes de llenar nada.
- **Se cae internet al aceptar o al dejar el negocio.** Pasó todo o nada, y repetirlo da lo
  mismo.
- **Se restaura una copia.** Lo retirado y las bajas se vuelven a aplicar solos. Un perfil
  borrado vuelve con la copia y el trabajo lo borra otra vez; si la copia es de antes del
  aviso, espera a que ella lo lea de nuevo.
- **Suspendido por años.** Hoy el borrado por falta de uso no lo cuenta como integrante y le
  olvidaría el perfil guardado. Se corrige con la función nueva.
- **Quien cerró su bodega.** Hoy no hay forma de cerrar un negocio, así que su dueña no vuelve
  a buscar trabajo con ese correo. Lo resuelve la ronda que traiga el cierre o el cambio de
  dueño (R27).
- **La campana (R56) habla de un solo lado.** Con la regla encendida, quien conserva
  postulaciones en curso ve la campana de su negocio, que no las nombra. Lo que espera su
  respuesta, como una entrevista, lo dice la fila «Sus postulaciones en curso» de Mi cuenta.
- **Choques con lo que está en camino.** Las pantallas esperan a la 806 (Mi perfil) y a la 810
  (entrar con el correo), que tocan los mismos archivos, y el regreso nuevo vale también al
  entrar con un código.

## Qué no cambia

- Lo que ve un negocio de quien postula, y las postulaciones ya enviadas.
- Los roles y sus permisos.
- La base del sistema de gestión y la app del teléfono.
- El panel del equipo de Coddvisor. Solo su menú deja de ofrecer «Buscar trabajo» a quien
  tiene un negocio.
- La tabla de qué módulo usa a cuál.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `pantalla`, `textos`, `sistema-de-diseno` y
`design-taste-frontend`. `/revision-adversaria` en las solicitudes con código, porque
tocan permisos, datos personales y migraciones. El revisor de pantallas, en la última.
