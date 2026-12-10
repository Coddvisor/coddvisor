# Acceso entre sistemas del equipo de Coddvisor

Autor: FE
Fecha: 2026-12-10
Cumple: RF-NEG-12, RF-TAL-06, RNF-SEG-01
Aprobó: FE, 2026-12-10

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

Es la fase A de una idea más grande. El sitio público (`Coddvisor/web`) es la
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
   acepta, no entra. Puede rechazar, y queda anotado.
4. **Entrar.** Con las dos partes, la persona entra a Talento con el rol
   elegido, por la misma puerta que ya usa el equipo, con su segundo paso.
5. **Verlo todo.** Cada persona tiene «Mis accesos»: a qué sistemas entra, con
   qué rol y desde cuándo. Quien administra ve lo mismo de cada persona y puede
   usar «Suspender en todos»: la persona pierde todos sus accesos de equipo a la
   vez, y queda anotado quién lo hizo y cuándo.
6. **Los límites.** Un acceso conseguido por un pedido no sirve para pedir un
   tercer sistema (sin cadenas). Cada sistema tiene un tope de pedidos por día.
   Un pedido vence si nadie lo atiende. Repetir un pedido, por un reintento, no
   crea dos.

## Lo que cumple

- RF-NEG-12: pedir acceso para alguien del equipo en otro sistema (requerimiento
  nuevo, escrito en `arquitectura/requerimientos/RF-NEG.md`).
- RF-TAL-06: el equipo de Coddvisor que lee la cola de Talento sigue con
  segundo paso y cada lectura anotada. Esta función cambia cómo entra una
  persona al equipo, no qué ve.
- RNF-SEG-01: la base impide el acceso de quien no tiene un acceso vigente.

## Fuera de alcance

- El sitio público y su panel `/equipo/` (fase B). Vive en otro repositorio y
  no comparte cuenta ni base.
- Los equipos de negocios clientes. Traer a un integrante de otro negocio diría
  que esa persona trabaja allí: una fuga entre clientes.
- Traducir roles de un sistema a otro de forma automática.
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

## Dudas

- [NECESITA ACLARACIÓN: ¿Hace falta que la fundadora conserve un acceso que ningún pedido pueda suspender, para que nadie quede fuera de todo?]
- [NECESITA ACLARACIÓN: ¿Se puede pedir el acceso de una persona que todavía no tiene cuenta, o solo de cuentas que ya existen?]
- [NECESITA ACLARACIÓN: ¿«Suspender en todos» incluye a quien lo ejecuta, o ninguna persona puede suspenderse a sí misma?]
- [NECESITA ACLARACIÓN: ¿Qué roles de equipo ofrece hoy el sistema, que todavía no tiene un equipo propio como el de Talento?]
- [NECESITA ACLARACIÓN: ¿La persona rechaza o ignora el pedido: se vuelve a poder pedir y después de cuánto?]
- [NECESITA ACLARACIÓN: ¿Cuánto tiempo se guardan las anotaciones de pedidos y decisiones?]

## Aclaraciones

(Vacía. La llena `/aclarar`.)
