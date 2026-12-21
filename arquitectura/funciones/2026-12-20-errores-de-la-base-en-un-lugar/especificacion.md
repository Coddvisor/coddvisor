# Los errores de la base se traducen en un solo lugar

Autor: FA
Fecha: 2026-12-20
Cumple: RNF-DIS-03, EX-04
Aprobó: pendiente

## Para qué

Desde la solicitud 556 la base corta toda consulta que tarda más de lo permitido (8 segundos de fábrica, un dato que se cambia sin tocar el programa). Así una consulta lenta no deja a los demás esperando. Cuando la base corta un paso, o cuando un pedido espera demasiado su turno, ese paso no guarda nada y repetirlo no hace daño. Por eso la persona debe leer «inténtelo otra vez» y no «algo falló».

Hoy eso solo pasa en una parte de las pantallas. Tres partes del sistema lo traducen, cada una con su propia copia, y las copias ya no dicen lo mismo. Las demás pantallas responden «algo falló de nuestro lado»: entre ellas la de la cuenta, los avisos públicos de Talento y toda lectura de quién entró. Una encargada de sede que abre Talento cuando la base está cargada lee un mensaje que la asusta, aunque no se perdió nada. Una postulante que mira la lista de avisos lee lo mismo.

## Quién lo usa

- La dueña, el encargado de sede o el colaborador que usa Talento o el sistema mientras la base está lenta.
- La persona que busca trabajo y mira los avisos públicos.
- Quien atiende al negocio cuando algo falla: necesita saber que la base estuvo lenta, dónde y cuántas veces, sin leer datos de nadie.

## Lo que hace

1. Cuando la base no termina un paso por tiempo (corta la consulta, el paso se cruza con otro pedido o no consigue turno), cualquier pantalla dice «No pudimos terminar en este momento. Inténtelo otra vez.», con su botón para intentarlo. Nunca dice «algo falló».
2. Vale igual cuando lo que falla es leer quién entró, y no solo cuando falla guardar o leer datos del negocio.
3. Lo decide un solo lugar para el sistema y para Talento. Cada módulo conserva lo que es de su negocio: «ese aviso ya no existe», «otro colaborador ya lo cerró».
4. Cada vez que pasa, el servidor lo anota: qué tipo de falla fue, sin el contenido del pedido ni datos de ninguna persona. Hoy no anota nada.
5. Lo que no se sabe si se guardó (la conexión se cortó a mitad de un paso) sigue diciendo «algo falló», también anotado. Nunca se invita a repetir algo que pudo haberse guardado.

Ejemplo: a las 7 p. m. la base tarda. Una encargada de sede entra a Talento para ver los postulantes de su aviso. La pantalla dice «No pudimos terminar en este momento. Inténtelo otra vez.». Ella pulsa «Intentar otra vez» y ve la lista. No se creó nada repetido y no se perdió nada.

## Lo que cumple

- **RNF-DIS-03**, con el texto que esta misma solicitud le suma: la base es una dependencia de afuera. Cuando se pone lenta, el paso que falló no guarda nada, lo que ya se había confirmado antes queda, y toda pantalla dice «inténtelo otra vez».
- **EX-04.** El error dice qué hacer: «inténtelo otra vez», y no un «algo falló» que deja a la persona sin saber qué hacer.

## Fuera de alcance

- Ponerle un tope de espera propio a las consultas de las cuentas y sesiones. Hoy no tiene. Va en su propia función.
- Lo que responde la entrada con Google por su cuenta: la vuelta de Google, salir de la cuenta y leer la sesión desde su propia dirección.
- Que Talento muestre «Entrar» arriba cuando falla la lectura de la cuenta, como si la persona no hubiera entrado. Ya pasa hoy; este cambio solo cambia el texto de abajo.
- La base caída del todo (no abre conexión o no acepta más). Sigue en «algo falló» y anotada, hasta comprobar qué error llega en el servidor real.
- Igualar entre módulos cuándo se dice «datos inválidos» y la respuesta de «sin sesión». Cambia lo que responden rutas ya publicadas.
- Repetir el pedido solo, sin que la persona pulse, y decirle cuántos segundos esperar.

## Terminado cuando

- Toda ruta del sistema y de Talento que usa la base dice «inténtelo otra vez» cuando la base corta, se cruza o no da turno, también al leer quién entró.
- Lo que no se repite sigue diciendo «algo falló».
- Ningún módulo repite la lista de fallas que se repiten.
- Cada falla deja una línea en el registro, sin datos de personas.
- Una respuesta de error nunca queda guardada en el camino, tampoco la de un aviso público.
- Una prueba de pantalla muestra el texto y el botón, y pulsarlo vuelve a pedir.

## Dudas

- El texto neutro dice qué hacer, pero no dice si algo se guardó. ¿Prefiere dos textos: «no se guardó nada» para los pedidos que ni empezaron y el neutro para un paso posterior a otro ya guardado (por ejemplo, publicar un aviso)? Este plan usa uno solo.

## Aclaraciones

Ninguna todavía.
