# R49 Qué puede cada rol se cambia desde el panel

Autor: FA
Fecha: 2026-12-23
Cumple: RF-TAL-57, RF-TAL-16, RF-TAL-25, RF-TAL-52, RNF-USA-01, EX-04
Aprobó: FA, 2026-12-23

## Para qué

El panel del sitio (www.coddvisor.com) tiene una pestaña «Configuración» con una
tabla: a la izquierda los permisos y arriba los roles. Quien administra marca o
desmarca una casilla y el cambio vale al momento.

En Talento los tres roles ya existen, pero lo que puede cada uno solo lo cambia
una migración, que escribe y aprueba un administrador del repositorio. R44 trae
la pestaña «Equipo» y dejó esta fuera, a la vista. Esta ronda la suma (pedido
del 23-dic-2026).

Ejemplo: Marta administra. Lucía revisa avisos, y Marta no quiere que quien
revisa vea también las cifras. Hoy tiene que pedir un cambio en el programa. Con
esta ronda, desmarca una casilla.

**Lo que se replica y lo que cambia,** según la pestaña del sitio el 23-dic-2026:

| En la «Configuración» del sitio | En Talento |
|---|---|
| Una tabla con los permisos y los tres roles | Igual |
| Marcar o desmarcar se guarda al momento | Igual. Marcar pide además un código de la app |
| El administrador siempre conserva «Administrar el equipo» y «Configurar» | El administrador conserva todos sus permisos |
| Casi todo se puede dar a cualquier rol | Se mueven cuatro casillas. Las demás se ven, fijas |
| Una sección «Ajustes» con otros valores | Queda fuera |

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A la confianza: cada persona del equipo ve solo lo que
  necesita, y ajustarlo no espera a un cambio en el programa.
- **¿Cuánto cuesta en el plan Básico?** Nada.
- **¿Se entiende sin nadie que explique?** Se usa como la del sitio, que el equipo
  ya conoce. Cada permiso dice en una línea qué deja ver o hacer.
- **¿Qué ve otro negocio?** Nada de esto.
- **¿Qué valor está escrito a mano?** Ninguno: los permisos de cada rol son datos
  con su fecha.
- **¿Se ve bien en el teléfono?** Una tabla de tres columnas no cabe cómoda a 375
  píxeles. La maqueta lo resuelve antes de construir.
- **No aplican** si corta una venta, cuánto gana el negocio ni si premia anotar
  más.

## Quién lo usa

- **Quien administra el equipo en Talento:** ve la tabla y la cambia.
- **Quien revisa o solo ve cifras:** no ve esta pantalla. Nota el cambio en lo que
  su panel le muestra.

## Lo que hace

1. **Marta abre «Configuración»** y ve la tabla «Qué puede hacer cada rol». Cada
   fila es un permiso, con su nombre y una línea que lo explica. Así sale de
   fábrica, igual que hoy. Lo que dice «Siempre» o «Nunca» no se mueve:

   | Permiso | Solo cifras | Revisor | Administrador |
   |---|---|---|---|
   | Ver las cifras | Siempre | Sí | Siempre |
   | Ver los negocios | Nunca | Sí | Siempre |
   | Ver el equipo | No | No | Siempre |
   | Revisar avisos | Nunca | Siempre | Siempre |
   | Administrar el equipo | Nunca | Nunca | Siempre |
   | Dar acceso al sistema | Nunca | Nunca | Siempre |
   | Decidir de quién es un RUC | Nunca | Nunca | Siempre |
   | Configurar | Nunca | Nunca | Siempre |

2. **Se mueven cuatro casillas:** para quien revisa, ver las cifras, ver los negocios
   y ver el equipo; para quien solo ve cifras, ver el equipo. Cada casilla fija dice
   por qué no se cambia.
   - **Cada rol conserva lo que le da nombre.** Quien revisa siempre revisa, y quien
     solo ve cifras siempre las ve. Así ningún rol se queda sin nada, y siempre hay
     quien atienda los avisos.
   - **Quien solo ve cifras nunca recibe datos de un negocio ni de una persona de
     fuera** (RF-TAL-24, RF-TAL-47). Si alguien debe revisar, se le cambia el rol.
   - **Lo que da poder sobre otras personas o sobre un negocio es de quien administra.**
     Si le roban la cuenta a quien revisa, no debe poder sumar a un cómplice.
3. **Qué deja ver cada permiso que se mueve:**
   - **Ver las cifras:** cómo va Talento, sin nombres (RF-TAL-24).
   - **Ver los negocios:** la lista de negocios y su verificación. Hoy va junto con
     revisar; aquí se separan. Sin este permiso, un caso de la cola trae igual los
     datos de su negocio que hacen falta para decidir.
   - **Ver el equipo:** el nombre, el rol y la última vez de cada persona, sin poder
     cambiar nada. El correo, el historial y lo que leyó y decidió cada persona
     siguen solo para quien administra.
4. **Antes de guardar, Marta lee a cuántas personas alcanza:** «Cambia lo que ven 3
   personas con el rol Revisor». Cuenta a quienes tienen acceso hoy, también a las del
   piso fijo: el piso protege su lugar, su rol y que revisen, no estas casillas. A quien
   tiene una invitación sin aceptar le toca lo que su rol pueda el día que entre.
   - **Marcar pide un código nuevo de su app,** como dar un rol en R44: es dar
     acceso. Si su app todavía está en espera, por «Estrenar el segundo paso», no se
     guarda y lee desde qué día y hora podrá.
   - **Desmarcar no lo pide:** quitar acceso no debe demorar.
5. **Vale desde el pedido siguiente** de cada persona con ese rol, también si tiene
   el panel abierto. Si estaba en una parte que perdió, lee que su rol ya no la
   incluye y a quién preguntar.
6. **Una casilla se mueve cuando existe su pantalla.** Las cifras y los negocios se
   construyen en R13, y el equipo, en R44. Antes, su fila se ve y dice que su pantalla
   todavía no está lista. Lo mismo un permiso fijo que todavía no existe, como decidir de
   quién es un RUC (R27).
7. **Todo queda en el historial de cambios** de R44, a la vista de quien administra:
   quién, qué rol, qué permiso, si lo dio o lo quitó, y cuándo. Pasados 2 años, la
   anotación sigue, sin quién.
8. **Nace solo para mirar.** Nadie marca ni desmarca hasta que estén en `main` las
   solicitudes 1 a 5 de «Estrenar el segundo paso», las mismas que encienden invitar y
   cambiar un rol en R44. Si solo se pudiera desmarcar, un toque equivocado no se podría
   deshacer desde aquí. La pantalla lo dice.

### Lo que puede salir mal

- **Dos personas que administran cambian lo mismo a la vez:** vale la primera, y la
  otra ve cómo quedó.
- **Se corta la conexión al marcar:** la casilla muestra lo que quedó guardado, no
  lo que se tocó. Repetirlo no cambia nada.
- **Sin internet o con el servidor caído:** no se guarda nada, y la pantalla lo dice.
- **Alguien pide mover una casilla fija sin usar la pantalla:** la base lo impide.
- **Se restaura una copia de la base:** un permiso que se quitó después de la copia
  sigue quitado, antes de que alguien pueda entrar. Uno que se dio después se pierde,
  y quien administra lo vuelve a dar.

## Lo que cumple

- **RF-TAL-57** (nuevo): cambiar desde el panel lo que ve y revisa cada rol. Entra a
  la ola 5, que está abierta: lo aprueba un administrador del repositorio y suma a
  la estimación de la ola.
- **RF-TAL-25:** los tres roles siguen, y de fábrica cada uno puede lo mismo que
  hoy. Cambia que cuatro casillas se mueven también desde el panel.
- **RF-TAL-52:** ver la lista del equipo deja de ser siempre solo de quien
  administra. Invitar y cambiar a las personas sigue siéndolo.
- **RF-TAL-16:** al restaurar una copia, lo quitado no vuelve, tampoco un permiso.
- **RNF-USA-01 y EX-04:** cada permiso y cada mensaje dicen qué pasa y qué hacer.

## Fuera de alcance

- **Crear, borrar o renombrar roles.** Siguen los tres.
- **Dar un permiso a una sola persona.** Los permisos son del rol.
- **Mover una casilla fija.** Sigue haciendo falta un cambio revisado.
- **Qué roles se ofrecen al invitar.** Es de R44, y estas casillas no lo cambian.
- **La sección «Ajustes» del sitio.** Los días que vale una invitación y el tope por
  día siguen siendo datos que cambia un administrador del repositorio.
- **Los roles del panel del sitio, los de un negocio y los del sistema de gestión.**
  Esta tabla vale solo para el equipo de Coddvisor en Talento.
- **Construir las pantallas de cifras, negocios y equipo.** Son de R13 y R44.

## Terminado cuando

- Marta desmarca «Ver las cifras» para quien revisa y Lucía, con el panel abierto,
  deja de recibirlas en su pedido siguiente, sin que nadie toque GitHub ni la base.
- Marcar un permiso sin un código, con uno ya usado o con la app en espera no lo da.
- Mientras no estén las solicitudes 1 a 5 de «Estrenar el segundo paso», la tabla se ve
  y nadie la cambia, ni pidiéndolo al servidor.
- Quien tiene el permiso de ver el equipo no recibe ningún correo, ni pidiéndolo al
  servidor.
- Las casillas fijas no se mueven, aunque se pida directo a la base.
- Quien revisa o solo ve cifras no recibe esta pantalla, ni pidiéndola al servidor.
- El día que se publica, cada persona del equipo ve lo mismo que el día anterior.
- Cada cambio aparece en el historial con quién, qué y cuándo.
- Cada caso de RF-TAL-57 tiene su prueba, que corrió y pasó.
- La pantalla sigue la maqueta en el celular y en la computadora.

## Dudas

Ninguna.

## Aclaraciones

- ¿Qué permisos se pueden mover para los roles que no administran? Solo los de ver. Se
  descartó moverlos todos, como en el sitio: Talento guarda el RUC y la dirección de los
  negocios, y una cuenta robada podría sumar a otras. FA, 2026-12-23. Ese día quedaba
  también «Revisar avisos»; abajo se cambió.
- Al aclarar, el 23-dic-2026:
  - ¿Cómo empieza la tabla, si dar un permiso espera a «Estrenar el segundo paso»?
    Solo se mira. Antes, esta especificación dejaba desmarcar desde el primer día, y
    un error no se podía deshacer desde la pantalla. FA, 2026-12-23.
  - ¿Qué ve de cada persona quien tiene el permiso «Ver el equipo»? Su nombre, su rol y
    su última vez. El correo queda para quien administra. FA, 2026-12-23.
- ¿Qué pasa con los permisos al restaurar una copia? No se preguntó: lo responde
  RF-TAL-16. Lo que se quitó después de la copia no vuelve, y lo que se dio después
  se pierde.
- ¿«Revisar avisos» se puede mover? No: es fijo por rol. FA, 2026-12-23, con el plan ya
  aprobado. Antes se movía para los dos roles. Una revisión independiente halló que
  «Solo cifras» habría recibido datos de negocios y de personas, contra RF-TAL-24 y
  RF-TAL-47, y que quien revisa podía quedarse sin revisar, contra RF-TAL-06. Con esto,
  «Ver los negocios» tampoco se da a «Solo cifras», y ya no hace falta la regla de «el
  último permiso» ni cambiar «Preparar la base de Talento».
- La misma revisión halló otras faltas, corregidas aquí, en el plan y en las tareas: la
  espera de una app nueva, qué solicitudes la encienden, el historial en la pantalla y
  las listas cerradas de la base.
- La ronda se llamó R47 y después R48, y su requerimiento RF-TAL-55 y RF-TAL-56, por
  unas horas: otras rondas tomaron antes esos números.
