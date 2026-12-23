# R40 El aviso se arma solo

Autor: FA
Fecha: 2026-12-23
Cumple: RF-TAL-48, RF-TAL-03, RF-TAL-05, RF-TAL-27, EX-10, EX-12
Aprobó: FA, 2026-12-23

## Para qué

«Publicar un aviso» ya tiene los tres pasos de la maqueta anterior
(`prototipos/talento/`), pero el negocio empieza con la hoja en blanco: inventa
el nombre del puesto y escribe cada tarea. En la maqueta elige el puesto y el
aviso se arma. Además, hoy se entera de que el sueldo no llega al mínimo, o de
que ya usó las publicaciones del mes, recién al tocar «Publicar».

Ejemplo: Rosa tiene una bodega y busca a alguien para la caja. Escribe «caj»,
toca «Cajero» y ya tiene el nombre del puesto, el oficio y tres tareas. Borra
una y agrega otra. En el paso siguiente escribe S/ 1,000 al mes por 48 horas y
lee ahí mismo que el mínimo de ley es S/ 1,230.

FA lo pidió el 23-dic-2026, con la maqueta. Es la primera parte de lo que le
falta a esta pantalla: la que no pide guardar ningún dato nuevo.

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: el aviso sale claro y con un sueldo de ley |
| 2. Cuánto gana | No la ayuda por sí sola |
| 3. Costo en Básico | No contrata nada. Una lectura más al abrir la pantalla |
| 4. Sin que nadie explique | Se escribe el puesto como en cualquier buscador. Se comprueba en el ensayo |
| 5. Qué enseña | Cuánto es el mínimo de ley para esas horas, cuando todavía puede cambiar el sueldo |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | Nada nuevo |
| 8. Qué ve otro negocio | Nada |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: los puestos y sus tareas son datos del país; el mínimo, un parámetro con fecha; las publicaciones, un derecho del plan |
| 11. Bonito y rápido | Componentes del catálogo. La lista de puestos baja solo al publicar, y quien busca trabajo no la descarga (RF-TAL-27) |
| 12. Asusta o promete | Dice el mínimo sin culpar. No dice «cumple la ley»: dice que llega al mínimo |
| 13. Trae o retiene | Un aviso que se publica en un minuto trae negocios por el canal de Talento |

## Quién lo usa

- El dueño del negocio, o quien publica en un local, al preparar un aviso.
- Quien busca trabajo, que lee avisos con sus tareas dichas.

## Lo que hace

1. El paso «¿Qué puesto busca?» empieza con un buscador. Al escribir unas
   letras salen los puestos que coinciden, sin importar tildes ni mayúsculas, y
   también por otros nombres: «vendedora» encuentra «Vendedor de tienda».
2. Debajo, los puestos más pedidos en botones redondos, para elegir sin
   escribir. Mientras Talento no tenga avisos para contarlos, son una lista que
   propone Coddvisor, y la pantalla los llama «Puestos frecuentes».
3. Al elegir un puesto se llenan su nombre, su oficio y sus tareas. Todo se
   puede cambiar.
4. Si el puesto no está, el negocio usa el nombre que escribió, elige el oficio
   y escribe las tareas. Nada le impide publicar.
5. Al elegir otro puesto, lo que el negocio no tocó se cambia por lo del puesto
   nuevo. Las tareas que él escribió o cambió no se tocan: se le ofrece «Usar
   las tareas de Cajero».
6. En el paso del pago, cada opción dice si llega al mínimo de ley apenas tiene
   sueldo, cada cuánto se paga, horas y días. Si no llega, dice cuánto es lo
   mínimo para esas horas, y no deja pasar al paso siguiente. Guardar sin
   publicar se puede siempre.
7. Arriba dice cuántas publicaciones le quedan este mes. Si no le queda
   ninguna, lo dice desde el principio, y puede preparar el aviso y guardarlo.
8. Antes de publicar, el último paso dice que esa publicación gasta una del
   mes, y cuántos días se verá el aviso.
9. «Así se verá» muestra también las tareas y si acepta a personas sin
   experiencia, y cambia mientras se escribe.
10. Si el mínimo o las publicaciones no se pueden leer, la pantalla sigue
    funcionando sin esos avisos, y el servidor decide al publicar, como hoy.

Al publicar, manda siempre el servidor. Lo que la pantalla dice antes es una
ayuda, calculada con la misma regla.

## Lo que cumple

- **RF-TAL-48** (nuevo): el aviso se arma al elegir el puesto.
- **RF-TAL-03** (suma casos): el mínimo se ve antes de publicar.
- **RF-TAL-05** (suma casos): cuántas publicaciones quedan.
- **RF-TAL-27**: quien busca trabajo no descarga la lista de puestos.
- **EX-10** y **EX-12**: un solo botón principal, y no se pierde lo escrito.

Los casos están en `../../RF-TAL.md`.

## Fuera de alcance

Lo demás que la maqueta tiene en esta pantalla va en otras rondas, porque pide
guardar datos nuevos o cambiar una regla:

- Los requisitos: son de R18, elegidos de una lista. FA lo confirmó el
  23-dic-2026.
- Las preguntas al postular: siguen sin haberlas (RF-TAL-30).
- La descripción aparte de las tareas, y el tipo de contrato.
- El sueldo en un rango, a quién busca, las prácticas, el trabajo de noche y
  presencial, híbrido o remoto.
- El aviso de frases que discriminan o piden plata: es de R22.
- Que un puesto escrito a mano se proponga para la lista de todos.
- Que los más pedidos salgan de contar los avisos: cuando haya suficientes.
- Pagar una publicación suelta.
- La app del teléfono, que no publica avisos.

## Terminado cuando

- Rosa escribe «caj», toca «Cajero» y pasa al pago sin escribir nada más.
- Con S/ 1,000 al mes por 48 horas lee cuánto es lo mínimo, y no avanza hasta
  corregirlo.
- Un negocio con sus publicaciones usadas lo sabe antes de escribir.
- Los casos de RF-TAL-48 pasan, y los de RF-TAL-03, RF-TAL-05 y RF-TAL-27
  siguen pasando.

## Dudas

Ninguna.

## Aclaraciones

- ¿Qué se hace primero de todo lo que le falta a la pantalla? Lo que arma el
  aviso solo y no cambia la base. Se descartó empezar por el pago, el horario y
  el lugar, y hacerlo todo junto. FA, 2026-12-23.
- ¿Los requisitos se escriben libres, como en la maqueta? No: se eligen de la
  lista de Coddvisor, como se aprobó el 16-dic-2026 (R18). FA, 2026-12-23.
- ¿Cuántos puestos trae la lista al empezar? Los de la maqueta, unos 400 en 22
  áreas. Los más comunes con sus propias tareas y los demás con las generales de
  su área, que el negocio ajusta. Se descartó empezar solo con unos 60 de
  barrio. FA, 2026-12-23.
