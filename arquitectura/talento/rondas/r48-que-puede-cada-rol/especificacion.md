# R48 Qué puede cada rol se cambia desde el panel

Autor: FA
Fecha: 2026-12-23
Cumple: RF-TAL-56, RF-TAL-16, RF-TAL-25, RF-TAL-52, RNF-USA-01, EX-04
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
| «Administrar el equipo» y «Configurar» se pueden dar a otro rol | No. Se ven en la tabla, fijos |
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
   fábrica, igual que hoy:

   | Permiso | Solo cifras | Revisa | Administra |
   |---|---|---|---|
   | Ver las cifras | Sí | Sí | Fijo: sí |
   | Revisar avisos | No | Sí | Fijo: sí |
   | Ver los negocios | No | Sí | Fijo: sí |
   | Ver el equipo | No | No | Fijo: sí |
   | Administrar el equipo | Fijo: no | Fijo: no | Fijo: sí |
   | Dar acceso al sistema | Fijo: no | Fijo: no | Fijo: sí |
   | Decidir de quién es un RUC | Fijo: no | Fijo: no | Fijo: sí |
   | Configurar | Fijo: no | Fijo: no | Fijo: sí |

2. **Los cuatro primeros se mueven; los otros cuatro, no.** Lo fijo se ve en la
   tabla, para que se entienda qué puede cada rol, y dice por qué no se cambia.
   - Los cuatro fijos dan poder sobre otras personas o sobre un negocio. Si le
     roban la cuenta a quien revisa, no debe poder sumar a un cómplice. Quien
     necesita uno de esos poderes pasa a administrar.
   - La columna de quien administra no se toca: así nadie se deja fuera por error
     y siempre queda quien revise los avisos.
3. **Qué deja ver cada uno de los cuatro:**
   - **Ver las cifras:** cómo va Talento, sin nombres (RF-TAL-24).
   - **Revisar avisos:** la cola y decidir cada caso, también los mensajes de
     «Escríbanos» (RF-TAL-47), que llegan a la misma cola. El caso trae los datos
     del negocio que hacen falta para decidir, también sin el permiso siguiente.
   - **Ver los negocios:** la lista de negocios y su verificación. Hoy va junto con
     revisar; aquí se separan.
   - **Ver el equipo:** el nombre, el rol y la última vez de cada persona, sin poder
     cambiar nada. El correo, el historial y lo que leyó y decidió cada persona
     siguen solo para quien administra.
4. **Antes de guardar, Marta lee a cuántas personas alcanza:** «Cambia lo que ven 3
   personas con el rol Revisa». Cuenta a quienes tienen acceso hoy, también a las del
   piso fijo: el piso protege su lugar y su rol, no lo que ese rol puede. A quien
   tiene una invitación sin aceptar le toca lo que su rol pueda el día que entre.
   - **Marcar pide un código nuevo de su app,** como dar un rol en R44: es dar
     acceso.
   - **Desmarcar no lo pide:** quitar acceso no debe demorar.
5. **Vale desde el pedido siguiente** de cada persona con ese rol, también si tiene
   el panel abierto. Si estaba en una parte que perdió, lee que su rol ya no la
   incluye y a quién preguntar.
6. **Un rol no se queda sin ningún permiso.** Al quitar el último, la pantalla no
   lo hace y dice qué hacer: quitarles el acceso a esas personas en «Equipo».
7. **Un permiso se mueve cuando existe su pantalla.** Las cifras y los negocios se
   construyen en R13, y el equipo, en R44. Antes, su fila se ve en la tabla y dice que
   su pantalla todavía no está lista.
8. **Todo queda en el historial de cambios** de R44: quién, qué rol, qué permiso, si
   lo dio o lo quitó, y cuándo. Pasados 2 años, la anotación sigue, sin quién.
9. **Nace solo para mirar.** Nadie marca ni desmarca hasta la primera entrega de
   «Estrenar el segundo paso», que también enciende invitar y cambiar un rol en R44.
   Si solo se pudiera desmarcar, un toque equivocado dejaría a quienes revisan sin su
   permiso y nadie podría devolverlo desde aquí. La pantalla lo dice.

### Lo que puede salir mal

- **Dos personas que administran cambian lo mismo a la vez:** vale la primera, y la
  otra ve cómo quedó.
- **Lucía decide un caso en el momento en que Marta le quita ese permiso:** el caso
  queda decidido entero o no queda.
- **Se corta la conexión al marcar:** la casilla muestra lo que quedó guardado, no
  lo que se tocó. Repetirlo no cambia nada.
- **Alguien pide mover un permiso fijo sin usar la pantalla:** la base lo impide.
- **Quien revisa se queda sin «Revisar avisos»:** los avisos los sigue decidiendo
  quien administra. «Preparar la base de Talento», que nombra a quien revisa, hoy se
  detiene entero si ese rol ya no revisa, y con él el cambio de las claves del
  servidor. Desde esta ronda lo dice y sigue con lo demás: una casilla del panel no
  puede frenar ese flujo.
- **Sin internet o con el servidor caído:** no se guarda nada, y la pantalla lo dice.
- **Se restaura una copia de la base:** un permiso que se quitó después de la copia
  sigue quitado, antes de que alguien pueda entrar. Uno que se dio después se pierde,
  y quien administra lo vuelve a dar.

## Lo que cumple

- **RF-TAL-56** (nuevo): cambiar desde el panel lo que ve y revisa cada rol. Entra a
  la ola 5, que está abierta: lo aprueba un administrador del repositorio y suma a
  la estimación de la ola.
- **RF-TAL-25:** los tres roles siguen, y de fábrica cada uno puede lo mismo que
  hoy. Cambia que cuatro de sus permisos se mueven también desde el panel.
- **RF-TAL-52:** ver la lista del equipo deja de ser siempre solo de quien
  administra. Invitar y cambiar a las personas sigue siéndolo.
- **RF-TAL-16:** al restaurar una copia, lo quitado no vuelve, tampoco un permiso.
- **RNF-USA-01 y EX-04:** cada permiso y cada mensaje dicen qué pasa y qué hacer.

## Fuera de alcance

- **Crear, borrar o renombrar roles.** Siguen los tres.
- **Dar un permiso a una sola persona.** Los permisos son del rol.
- **Mover los cuatro permisos fijos.** Sigue haciendo falta un cambio revisado.
- **La sección «Ajustes» del sitio.** Los días que vale una invitación y el tope por
  día siguen siendo datos que cambia un administrador del repositorio.
- **Los roles del panel del sitio, los de un negocio y los del sistema de gestión.**
  Esta tabla vale solo para el equipo de Coddvisor en Talento.
- **Construir las pantallas de cifras, negocios y equipo.** Son de R13 y R44.

## Terminado cuando

- Marta desmarca «Ver las cifras» para quien revisa y Lucía, con el panel abierto,
  deja de recibirlas en su pedido siguiente, sin que nadie toque GitHub ni la base.
- Marcar un permiso sin un código, o con uno ya usado, no lo da.
- Mientras no esté la primera entrega de «Estrenar el segundo paso», la tabla se ve y
  nadie la cambia, ni pidiéndolo al servidor.
- Quien revisa, con el permiso de ver el equipo, no recibe ningún correo, ni
  pidiéndolo al servidor.
- Con «Revisar avisos» quitado a quien revisa, «Preparar la base de Talento» termina
  bien y lo dice.
- Los cuatro permisos fijos y la columna de quien administra no se mueven, aunque se
  pida directo a la base.
- Quien revisa o solo ve cifras no recibe esta pantalla, ni pidiéndola al servidor.
- El día que se publica, cada persona del equipo ve lo mismo que el día anterior.
- Cada cambio aparece en el historial con quién, qué y cuándo.
- Cada caso de RF-TAL-56 tiene su prueba, que corrió y pasó.
- La pantalla sigue la maqueta en el celular y en la computadora.

## Dudas

Ninguna.

## Aclaraciones

- ¿Qué permisos se pueden mover para los roles que no administran? Solo los de ver y
  revisar: las cifras, los avisos, los negocios y el equipo. Se descartó moverlos
  todos, como en el sitio: Talento guarda el RUC y la dirección de los negocios, y
  una cuenta robada podría sumar a otras. FA, 2026-12-23.
- ¿Qué pasa con los permisos al restaurar una copia? No se preguntó: lo responde
  RF-TAL-16. Lo que se quitó después de la copia no vuelve, y lo que se dio después
  se pierde.
- Al aclarar, el 23-dic-2026:
  - ¿Cómo empieza la tabla, si dar un permiso espera a «Estrenar el segundo paso»?
    Solo se mira. Antes, esta especificación dejaba desmarcar desde el primer día, y
    un error no se podía deshacer desde la pantalla. FA, 2026-12-23.
  - ¿Qué ve de cada persona quien tiene el permiso «Ver el equipo»? Su nombre, su rol y
    su última vez. El correo queda para quien administra. FA, 2026-12-23. La
    especificación decía una cosa y RF-TAL-56 otra.
- No se preguntó: ya lo responde otra regla o el código.
  - «Revisar avisos» incluye los mensajes de «Escríbanos», que entraron a la misma cola
    con R39.
  - El piso fijo (RF-TAL-06) protege el lugar y el rol de una persona, no los permisos
    de ese rol.
  - La fila de un permiso sin pantalla se ve y no se mueve. Antes decía que no aparecía,
    y «Solo cifras» habría salido en la tabla sin ningún permiso.
  - «Preparar la base de Talento» no puede quedar frenado por una casilla. Se halló
    leyendo `aplicaciones/servidor/src/preparar-talento.ts`.
- La ronda se llamó R47 y su requerimiento RF-TAL-55 por unas horas: «Entrar con el
  correo y un código» entró antes a `main` con esos números.
