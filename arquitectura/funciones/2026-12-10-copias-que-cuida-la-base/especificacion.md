# Copias que cuida la base

Autor: FE
Fecha: 2026-12-10
Cumple: BD-03, BD-13
Aprobó: FE, 2026-12-10

## Para qué

Un dato que vive en dos lugares, tarde o temprano, dice dos cosas distintas.
En una boutique pasa con el precio. Si está en la etiqueta y en la lista de la
caja, el día que cambia en uno, la clienta paga otro.

La base de Coddvisor repite datos a propósito, y casi siempre con razón:

- para que el público vea un aviso sin entrar a las tablas del negocio;
- para que la historia no cambie, como la boleta que guarda el precio del día;
- para que la regla de quién ve qué se cumpla sin consultar otra tabla.

El 10-dic-2026 se revisaron las 65 tablas de la base del monorepo nuevo, como
estaban en `main` con R11. Casi todas las copias las cuida la base: una clave
o un disparador impiden que difieran del original. Cinco las cuida solo el
programa, y una de ellas decide lo que ve el público.

Un ejemplo. La Panadería Trigo Dorado cierra su aviso de ayudante de
panadería. Hoy, una misma función cierra el aviso y su cara pública. Si mañana
otra función cierra el aviso y olvida la cara pública, el aviso sigue visible.
Juan postula a un trabajo que ya no existe, y nada en la base lo frena.

Esta función hace dos cosas. Escribe la regla, para que ninguna tabla nueva
deje una copia suelta. Y amarra las copias de hoy que la regla encuentra.

## Quién lo usa

Nadie la ve en una pantalla. La sienten:

- **quien busca trabajo**, que ve en cada aviso el nombre, el distrito y la
  situación reales;
- **el negocio**, al que nunca se le cuenta una cancelación ni un reporte de
  otro;
- **el equipo de Coddvisor**, que ve cada reporte en el caso de su aviso, y la
  cola en el orden de su gravedad;
- **quien escribe una tabla nueva**, persona o sesión, que sabe qué hacer con
  un dato repetido y lo comprueba la máquina.

## Lo que hace

### 1. La regla: un dato en dos lugares lo cuida la base, o no decide nada

Todo dato que repite otro guardado en otra parte es de una de tres clases, y
lo dice su explicación en la base:

| Clase | Qué es | Ejemplo de tienda | ¿Puede decidir algo? |
|---|---|---|---|
| Copia amarrada | La base impide que difiera del original, en la misma operación | La sede de cada venta, que la base revisa contra la sede de la caja | Sí |
| Foto | Guarda cómo era el dato en un momento, a propósito. Nadie la cambia después | El precio en la boleta, que no cambia si mañana sube la prenda | Sí, sobre ese momento |
| Copia para mostrar | Puede ir atrasada. Nada la usa para dar o negar algo | El nombre de la clienta en la lista de pendientes | No |

Decidir es, por ejemplo:

- quién ve una fila;
- qué ve el público;
- a qué negocio se le cuenta algo;
- en qué orden se atiende.

Una copia que decide algo y no está amarrada no entra a `main`. La revisión
automática frena dos casos:

- una copia declarada que no tiene su amarre;
- una copia sin declarar en su forma más común: una fila que repite un dato de
  la fila a la que apunta.

Lo que la máquina no ve lo revisa quien aprueba, con la lista de
`../../bases/06-antes-de-unir.md`.

La regla entra a `../../bases/02-base-de-datos.md` como regla nueva, en la
misma solicitud que trae su revisión automática. Así sigue siendo cierto lo
que promete esa página: cada regla tiene una revisión que impide unir un
cambio que la incumpla.

### 2. Las copias de hoy que la regla encuentra

| Copia | Qué decide | Lo que promete la base |
|---|---|---|
| La cara pública de un aviso | Lo que ve quien busca trabajo | El público nunca ve como visible un aviso que el negocio cerró, que el equipo retiró o que el RUC pausó. El puesto, las tareas y las opciones son los de la versión publicada. El nombre y el distrito son los de hoy (punto 3) |
| El negocio de una entrevista cancelada | Qué negocio entra a la cola del equipo por cancelar demasiado | Es siempre el negocio de esa entrevista. La hora que cuenta es la de la cancelación, una sola |
| El aviso de un reporte, junto al caso de la cola donde se sumó | En qué caso se ve el reporte | Un reporte nunca aparece en el caso de otro aviso ni de otro negocio |
| La gravedad de un caso de la cola | El orden de la cola: lo más grave, primero | Es la de hoy del motivo más grave de sus reportes. Deja de guardarse: se calcula al leer la cola, y así no queda copia que cuidar |
| La cuenta que aceptó una invitación | Si aceptar otra vez es la misma persona que repite, y se le responde igual, o es otra, y se rechaza | Es la cuenta de la integrante que nació al aceptar |

Al planear se hallaron cuatro copias más, con la misma forma. FE las sumó
el 10-dic-2026 (ver Aclaraciones):

| Copia | Qué decide | Lo que promete la base |
|---|---|---|
| La cuenta de una fila de silencio | Quién ve la fila | Es la cuenta de su postulación |
| El negocio de la lectura de una postulación | A qué negocio se le cuenta la lectura y el cupo | Es el negocio de esa postulación |
| La cuenta del segundo paso dado | Si la sesión tiene acceso | Es la cuenta de su sesión |
| El aviso de una postulación | Qué aviso se postula | Es el aviso de la opción elegida |

Además, la hora en que se cerró un aviso se guarda aparte (foto), para que
cambiar un nombre no atrase la anonimización de los avisos cerrados
(RF-TAL-20).

Lo que ya está amarrado sigue igual:

- los decimales junto a cada importe;
- el negocio y la cuenta de todo lo que cuelga de una postulación (R11);
- el índice de en qué negocios entra cada cuenta.

Lo que es una foto sigue igual:

- lo que aceptó la persona al postular;
- si cumplía la edad;
- hasta cuándo ocupa cupo;
- el día local de cada lectura;
- la versión del aviso que se reportó.

### 3. Si el negocio cambia su nombre o muda su local

Lo decidió la fundadora el 10-dic-2026: todos sus avisos, abiertos o
cerrados, muestran lo de hoy, al instante. El cambio llega a la cara pública
de cada aviso en la misma operación que lo cambia. Ejemplo: la panadería se
muda de Surquillo a San Juan de Lurigancho, y desde ese momento sus avisos
dicen San Juan de Lurigancho.

- El distrito es el de hoy del local de la versión publicada. Un borrador con
  otro local no cambia lo que ve el público.

- Si el RUC es de una persona natural, el aviso sigue sin su nombre
  (RF-TAL-04).
- Lo que aceptó quien ya postuló no cambia: es una foto.
- Cambiar el local de un aviso sigue igual: llega al publicarlo de nuevo,
  porque es otra versión del aviso.

Hoy ninguna pantalla cambia el nombre del negocio ni su local. La base queda
lista para cuando llegue.

### 4. Los oficios que busca una persona

La lista de oficios del perfil se guarda junta, en un solo dato. Hoy la
función que guarda el perfil revisa que cada oficio exista en el catálogo,
pero la base no. Con esta función, la base rechaza un oficio que no está en el
catálogo, aunque lo mande otra función.

Lo ya guardado se queda. Si el equipo retira un oficio del catálogo, el
perfil que lo tiene se sigue guardando. Solo un oficio que la persona agrega
tiene que estar activo en el catálogo.

## Lo que cumple

- **BD-03.** Una fila de un cliente nunca apunta a otro cliente, «aunque el
  programa se equivoque». Hoy, si una función se equivoca, una cancelación o
  un reporte pueden quedar a nombre de otro negocio.
- **BD-13.** Toda columna explica qué es. Desde ahora, la explicación de una
  copia dice además su clase.
- **Requerimientos que no cambian**, y que desde ahora cuida también la base:
  - RF-TAL-04: la insignia del RUC, y el nombre que no se muestra;
  - RF-TAL-06: la cola del equipo;
  - RF-TAL-14: las cancelaciones de entrevistas;
  - RF-TAL-17: los reportes de un aviso.

## Fuera de alcance

- **La base de `sistema/`**, con 64 tablas: el monorepo la reemplaza. La
  regla también vale ahí, revisada por quien aprueba.
- **Dos planes de un negocio con fechas que se cruzan.** No es una copia, y
  hoy nadie escribe esos planes. Llega con el cobro, que trae su propia regla
  para las fechas.
- **El tipo de un valor de la ley, que depende solo de su nombre.** Solo lo
  cambia una migración que revisa la skill `dinero-y-leyes`.
- **Las pantallas para cambiar el nombre del negocio o su local.**
- **Encontrar toda copia sin declarar.** La máquina ve la forma común; el
  resto lo revisa quien aprueba.
- **Cambiar lo que hace una pantalla o una ruta.** Nadie nota esta función,
  salvo cuando algo se equivoca y la base lo frena.

## Terminado cuando

- La regla está en `02-base-de-datos.md`, y `pnpm verificar` frena los dos
  casos del punto 1. Cada caso trae su control: una copia suelta a propósito
  hace fallar la revisión.
- Cada promesa del punto 2 tiene una prueba que intenta romperla sin pasar
  por las funciones de siempre, y la base la frena.
- Cerrar, pausar o retirar un aviso deja su cara pública en la situación que
  corresponde, aunque la operación olvide tocarla.
- Cambiar el nombre del negocio o el distrito del local cambia al instante
  todos sus avisos, abiertos o cerrados. El de una persona natural sigue sin
  nombre.
- Dos cambios a la vez sobre la misma cara pública la dejan con los dos. Por
  ejemplo, el negocio cambia su nombre mientras el equipo cierra el aviso. Lo
  prueba el motor real de la base.
- La cola ordena con la gravedad de hoy de cada motivo.
- La base rechaza un oficio nuevo que no está activo en el catálogo. Un
  perfil con un oficio retirado se sigue guardando.
- Antes de amarrar una copia, se comprueba que las filas que ya existen
  cumplen su promesa, sin SQL a mano en la base real.
- Las cuatro copias sumadas tienen su amarre y su prueba.
- Cambiar el nombre de un negocio no atrasa la anonimización de sus avisos
  cerrados.
- La explicación de cada copia de la base dice su clase.
- `05-modulos.md` dice que un módulo puede suscribirse al cambio de una tabla
  de un módulo del que depende, y el verificador guarda la lista cerrada de
  suscripciones.
- Las pruebas de hoy pasan sin cambios: ninguna pantalla ni ruta cambia.
- La revisión adversaria no encuentra una copia que decide sin amarre.
- `pnpm verificar` y `npm run verificar` pasan.

## Dudas

Ninguna.

## Aclaraciones

- 2026-12-10, FE: es una función del sistema, no una ronda de Talento. La
  regla vale para todo módulo futuro, y Talento es su primer caso.
- 2026-12-10, FE: si un negocio cambia su nombre o muda su local, ¿qué
  avisos cambian? Todos, abiertos o cerrados, al instante. Se descartó
  esperar a la próxima publicación: por días, alguien podría viajar al
  distrito equivocado. Se descartó cambiar solo los abiertos: el mismo
  negocio aparecería con dos nombres en Mis postulaciones.
- 2026-12-10, FE: ¿de qué local sale el distrito? Del local de la versión
  publicada, con su distrito de hoy. Lo responde el punto 2: el público ve la
  versión publicada.
- 2026-12-10, FE: si cambia la gravedad de un motivo, ¿la cola se reordena?
  Sí, al instante: la gravedad se calcula al leer y deja de guardarse. Se
  descartó guardar la del día del reporte: un caso grave quedaría abajo.
- 2026-12-10, FE: si se retira un oficio que ya está en un perfil, ¿qué pasa?
  Se queda, y el perfil se sigue guardando. Solo un oficio nuevo tiene que
  estar activo. Se descartó obligar a quitarlo: la persona no podría cambiar
  ni su celular.
- 2026-12-10, FE: la cuenta que aceptó una invitación sí decide algo. Dice si
  aceptar otra vez es la misma persona que repite. Se corrigió la tabla del
  punto 2.
- 2026-12-10, FE: el plan halló cuatro copias más (silencio, lectura de la
  postulación, segundo paso, aviso de la postulación). ¿Entran? Sí, se
  amarran todas. Se descartó dejarlas en una lista a la vista: decidirían
  acceso sin amarre.
- 2026-12-10, FE: para que el nombre y el distrito lleguen a la cara, ¿cómo
  se resuelve la frontera con el núcleo? Se cambia `05-modulos.md` y el
  verificador guarda una lista cerrada de suscripciones. Se descartó un
  registro dinámico en el núcleo: despacho con permisos de dueño para un solo
  usuario.
