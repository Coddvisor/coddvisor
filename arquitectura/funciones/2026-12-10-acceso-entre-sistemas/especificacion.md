# Acceso entre sistemas del equipo de Coddvisor

Autor: FE
Fecha: 2026-12-10
Cumple: RF-NEG-12, RF-TAL-06, RF-TAL-25, RNF-SEG-01
Aprobó: FE, 2026-12-11

## Para qué

Hoy, para que alguien del equipo de Coddvisor administre dos sistemas (el
sistema y Talento), hay que invitarla de nuevo en el segundo, con otro enlace y
otro rol escrito a mano. Es lento, y sobre todo es riesgoso cuando alguien se
va: hay que acordarse de quitarla en cada sistema, y el que se olvida queda
abierto.

Esta función deja que un sistema proponga a una persona del equipo para otro,
que el otro sistema decida con claridad de dónde viene el pedido, y que
cualquiera del equipo vea en un solo lugar a qué entra cada persona y pueda
cerrarlo todo de una vez.

Funciona para cualquier sistema que se sume y hoy se usa con Talento. Es la fase A de una idea más grande. El sitio público (`Coddvisor/web`) es la
fase B y no entra aquí.

## Quién lo usa

- **Quien administra el equipo de Coddvisor en un sistema:** pide acceso para
  una persona en otro sistema, o decide los pedidos que le llegan.
- **La persona del equipo:** recibe el aviso del pedido y lo acepta o lo
  rechaza. Ve a qué sistemas entra y con qué rol.
- **Quien administra, al terminar una relación:** suspende todos los accesos de
  una persona de una vez.

## Lo que hace

Ejemplo: una persona del equipo administra el sistema y ahora también debe
leer la cola de Talento.

1. **Pedir.** Desde el sistema, quien administra elige a la persona y el
   destino (Talento). El pedido sale con su origen: «viene del sistema, lo
   envió esta persona». Ese origen lo pone el servidor, no se escribe. El pedido
   puede decir el rol que tiene allí hoy, solo como información.
2. **Decidir.** En Talento, quien administra el equipo ve el pedido con su
   origen verificado, su rol de origen como dato, y si la persona ya usa el
   segundo paso. Lo acepta o lo rechaza. Si lo acepta, da el segundo paso y
   elige el rol que Talento ofrece. Nunca se copia el rol del origen.
3. **Aceptar la persona.** A la persona le llega el aviso. Hasta que ella
   acepta, no entra. Si ya usa la app de códigos, da el código al aceptar; si
   no la tiene, la prepara antes, en la misma pantalla. Puede rechazar, y queda anotado.
4. **Entrar.** Con las dos partes, la persona entra a Talento con el rol
   elegido, por la misma puerta que ya usa el equipo, con su segundo paso.
5. **Verlo todo.** Cada persona tiene «Mis accesos»: a qué sistemas entra, con
   qué rol y desde cuándo. Quien administra ve lo mismo de cada persona y puede
   usar «Suspender en todos»: la persona pierde todos sus accesos de equipo a la
   vez, y queda anotado quién lo hizo y cuándo.
6. **El piso fijo.** La fundadora y un administrador del repositorio siguen
   en el equipo por la lista que cambia un administrador del repositorio
   (RF-TAL-06). Ningún pedido ni «Suspender en todos» los quita, y nadie se
   suspende a sí mismo. Sin este piso, un error o una cuenta robada podría dejar
   al sistema sin quien lo administre.
7. **Los límites.** Un acceso conseguido por un pedido no sirve para pedir un
   tercer sistema (sin cadenas). Cada sistema tiene un tope de pedidos por día.
   Un pedido vence a los 7 días si nadie lo atiende. Si la persona lo rechazó, no se vuelve a pedir hasta 24 horas después; si venció, se puede pedir de inmediato. Solo se pide para cuentas que ya existen: quien no tiene cuenta se invita con el enlace de hoy. Repetir un pedido, por un reintento, no
   crea dos.

## Lo que cumple

- RF-NEG-12: pedir acceso para alguien del equipo en otro sistema (requerimiento
  nuevo, escrito en `arquitectura/requerimientos/RF-NEG.md`).
- RF-TAL-06: el equipo de Coddvisor que lee la cola de Talento sigue con
  segundo paso y cada lectura anotada. Esta función cambia cómo entra una
  persona al equipo, no qué ve. RF-TAL-06 se cambia en la misma solicitud: la
  lista tiene un piso fijo que cambia un administrador del repositorio, y se
  suma lo que entra por un pedido aceptado.
- RF-TAL-25: quién ve el panel del equipo. Esta función cambia esa regla: se puede sumar a quien ya es del equipo en otro sistema por un pedido aceptado, y solo con los roles de solo cifras o de revisar. El de administrar y el piso solo cambian por el flujo revisado.
- RNF-SEG-01: un negocio nunca ve datos de otro. Aquí se cumple porque esta vía existe solo para el equipo de Coddvisor: ningún negocio trae integrantes de otro.

## Fuera de alcance

- El sitio público y su panel `/equipo/` (fase B). Vive en otro repositorio y
  no comparte cuenta ni base.
- Los equipos de negocios clientes. Traer a un integrante de otro negocio diría
  que esa persona trabaja allí: una fuga entre clientes.
- Traducir roles de un sistema a otro de forma automática.
- Dar por pedido el rol de administrar: solo lo da el flujo revisado de un administrador del repositorio.
- Dar acceso sin que una persona lo decida: ningún pedido se acepta solo.
- Cambiar lo que ve el equipo en Talento (D4: no ve postulaciones, salvo las de
  un aviso reportado).

## Terminado cuando

- Un pedido de un sistema a otro llega con su origen puesto por el servidor, y
  quien lo escriba no lo puede cambiar.
- Aceptar un pedido pide el segundo paso, y sin él no se acepta.
- Sin la aceptación de la persona, no entra.
- La persona entra con el rol que eligió el destino, nunca con el del origen.
- Un acceso por pedido no puede pedir un tercer sistema.
- Repetir el mismo pedido no lo duplica, y pasado el tope del día se rechaza.
- «Suspender en todos» cierra todos los accesos de la persona y lo anota.
- Cada pedido, decisión y suspensión queda anotado con quién y cuándo.
- Cada caso de RF-NEG-12 tiene su prueba que nombra el código.
- Los pedidos y las decisiones se guardan mientras la persona sea del equipo y 2 años después; ese plazo lo cambia un administrador del repositorio.
- Nadie se suspende a sí mismo, y el piso fijo no se quita por un pedido.

## Dudas

Ninguna.

## Aclaraciones

- ¿Entre qué sistemas funciona, si el sistema todavía no tiene aplicación en el monorepo nuevo? Se construye para cualquier sistema y hoy se usa con Talento; cada destino ofrece sus propios roles, y el del sistema se suma cuando exista. FE, 2026-12-10.
- ¿Cómo se concilia con RF-TAL-06, que dice que un administrador del repositorio cambia la lista? Se cambia RF-TAL-06: un piso fijo (la fundadora y un administrador del repositorio) que solo cambia un administrador, y se suma lo que entra por un pedido aceptado. FE, 2026-12-10.
- ¿La fundadora conserva un acceso que ningún pedido pueda suspender? Sí: el piso fijo no se suspende por pedidos. FE, 2026-12-10.
- ¿«Suspender en todos» incluye a quien lo ejecuta? No: nadie se suspende a sí mismo. FE, 2026-12-10.
- ¿Se puede pedir el acceso de una persona sin cuenta? No, solo cuentas que ya existen; quien no tiene cuenta se invita con el enlace de hoy. FE, 2026-12-10.
- Si la persona rechaza o ignora el pedido, ¿cuándo se vuelve a pedir? Rechazado, pasadas 24 horas; vencido, de inmediato. FE, 2026-12-10.
- ¿Cuánto se guardan las anotaciones? Mientras la persona sea del equipo y 2 años después; es un número que cambia un administrador. FE, 2026-12-10.
- Qué roles ofrece el sistema que no tiene equipo propio: se resuelve en el plan, con el catálogo de roles de cada destino. FE, 2026-12-10.
- Cambios al planear (FE, 2026-12-11): RNF-SEG-01 se cita solo por el caso de los negocios; la persona da el segundo paso al aceptar si ya tiene su app, o la anota si no la tiene; RF-NEG-12 pierde la salvedad «salvo que su rol allí lo permita» y no admite cadenas; la retención de 2 años deja los pedidos en `eliminado` sin rol de origen y las anotaciones solo con números.
- Cambio de plan (FE, 2026-12-11), al empezar a implementar: R13 (el panel del equipo) ya tiene su plan aprobado y crea el catálogo de roles del equipo y `equipo_puede(parte)`. Esta función se construye encima de R13 y después de su primera solicitud, y no crea otro catálogo. El orden de construcción es R14, R13 y esta función, porque las tres migraciones rehacen la foto y el candado y R13 y R14 cambian `resolver_revision`. RF-TAL-25 decía que nadie se suma desde el panel; se cambia (a aprobar por la fundadora) para permitir el pedido aceptado por las dos partes con solo cifras o revisar. El rol de administrar queda solo para el flujo revisado.
- Cambio de nombres (FE, 2026-12-11): R13 puso su catálogo de roles en el esquema `control` (`control.rol_del_equipo`, `control.parte_del_rol_del_equipo`) por la regla de fronteras RF-TAL-10. Esta función sigue la misma regla: el catálogo de sistemas es `control.sistema_del_equipo`.
- Al leer lo construido por R13 (FE, 2026-12-11): R13 impide dos roles vigentes de la misma persona. Aquí una persona puede tener un rol en cada sistema, así que esa regla pasa a valer por persona y sistema, en la migración de esta función.
- Al empezar a implementar (FE, 2026-12-11): T2 decía «Necesita: T1», pero solo marca como piso las filas que ya existen y no depende de cómo nazcan las nuevas. Se quitó esa dependencia para no esperar a R9 (tareas T40 y T43). T1 sigue siendo necesaria antes de validar: sin ella, el piso no se puede dar de alta en una base real.
- ¿Qué cambia con dos bases (`../../propuestas/bases-por-producto.md`)? El equipo, sus pedidos y lo anotado viven en el registro, y ahí ocurre todo lo que esta función construye. Que un pedido abra de verdad el sistema de la tienda espera a la ficha. Lo que hace la función no cambia. FA, 2026-12-22 (modo cambio; lo escribió FE, que ya no está en el equipo).
- ¿Qué cambia con R44 de Talento
  (`../../talento/rondas/r44-el-equipo-se-invita/`)? La lista de personas del
  equipo la hace esa ronda, así que T12 ya no la incluye. El rol de administrar se
  puede dar allá por invitación; por un pedido sigue sin poder darse. T15 vacía
  también lo que esa ronda anota. FA, 2026-12-23 (modo cambio).
- ¿Qué cambia con «Estrenar el segundo paso»
  (`../2026-12-23-estrenar-el-segundo-paso/`)? Quien no tiene app la prepara y da su
  primer código antes de aceptar, en la misma pantalla, y entra cuando otra persona la
  confirma. Vale para T16 a T19 y T21. FA, 2026-12-23 (modo cambio).
