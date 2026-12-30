# R59 Las pantallas de quien busca trabajo, como la maqueta

Autor: FA
Fecha: 2026-12-29
Cumple: RF-TAL-66, RF-TAL-07, RF-TAL-19, EX-08, EX-10, EX-17, EX-18, EX-19, EX-20
Aprobó: FA, 2026-12-30

## Para qué

FA comparó lo publicado con la maqueta navegable, `prototipos/talento/`, y no se
parecen. El 29-dic-2026 decidió que esa maqueta manda en todas las pantallas
(`../../CLAUDE.md`, «La maqueta que manda»). Esta ronda acerca lo ya publicado.

Ejemplo: Carlos busca trabajo y abre Talento. Hoy lo primero que lee es
«Encuentre gente para su negocio», que no es para él. En la maqueta lee «Trabajo
cerca de su casa, con el sueldo a la vista» y ve los avisos con el sueldo primero.

## Quién lo usa

- **Quien busca trabajo**, casi siempre desde un celular de gama baja.
- **Quien visita sin cuenta**, para mirar avisos o saber qué ofrece a su negocio.
- **El negocio**, que recibe solo lo común: la cabecera, el pie y las piezas.

## Lo que hace

### 1. Lo común, en todas las pantallas

| Pieza | Hoy | Queda |
|---|---|---|
| Cabecera | El logo y el menú siguen el ancho del contenido | De lado a lado y pegada arriba al bajar, como la maqueta. En el celular, sin cuenta, el botón de entrar arriba |
| Pie | Solo «Libro de reclamaciones» | «Talento, trabajo cerca de su casa. Una parte de Coddvisor.», «Para negocios», «Privacidad» si su página existe, y el libro |
| Encabezado de página | Título y bajada separados | Título y bajada juntos, y la acción a la derecha con su ícono |
| Tarjetas | Títulos grandes | El título de tarjeta de la maqueta |
| Campos | Uno por renglón | De dos en dos en la computadora; uno en el celular. En esta ronda, solo Registre su negocio |
| Píldoras y botones | Más grandes | Las medidas de la maqueta, sin bajar de 48 px de alto |

La cabecera de página y las tarjetas salen de R46 (`claude/r46-como-la-maqueta`),
no se inventan otras.

### 2. Cada pantalla

| Pantalla | Lo que cambia de diseño | Lo que la maqueta dibuja y no existe todavía |
|---|---|---|
| Inicio | La portada sigue oscura, pero le habla a quien busca trabajo, con la tarjeta «Así ve su postulación» al lado. A quien ya entró, lo saluda por su nombre encima del título, y la tarjeta muestra su postulación más avanzada, si tiene. La tarjeta va solo en la computadora, como en la maqueta | El buscador y los filtros (R31), las tres cifras, «Responde al 93 %» |
| Lista de avisos | Tarjetas chicas con el sueldo primero y, en la computadora, el aviso elegido al lado. En el celular, tocar un aviso abre su página | Guardar con el corazón, «Responde en 2 días», ordenar |
| Ficha de un trabajo | Fondo claro, el negocio arriba con sus iniciales, el sueldo grande, lo demás en etiquetas y bloques, y la barra fija con «Quiero postular» | Fotos, mapa, «Lo que se lleva a casa», «Cómo trata a su gente», compartir |
| Postular | El panel sobre la ficha, con «Así le verá el negocio» primero y «Enviar postulación» en ámbar | Las preguntas del negocio |
| Mis postulaciones | Ya es una sola lista con filas; suma «Lo que sigue» en las que siguen abiertas | Los filtros con cantidades, «Para usted», valorar, los documentos por vencer |
| Mi cuenta | Los títulos y los espacios de la maqueta | Los avisos por correo (R37), el país |
| Entrar y Para negocios | El título junto a su bajada y los textos de la maqueta. El correo es de R47 | |

Lo que hoy hace una pantalla no se pierde aunque la maqueta no lo dibuje:

- Los tres pasos para un negocio, que hoy están en la portada del Inicio, pasan a
  «Para negocios», bajo la tarjeta de entrar, como ya decidió R36.
- En la ficha siguen «Reportar este aviso», la razón social, hasta cuándo se puede
  postular y que antes de enviar se acepta lo que el negocio verá.
- En Mi cuenta siguen «Registrar mi negocio», «Mi perfil», «Olvidar mis datos», el paso
  al otro lado y «Salir».

Lo que no existe no se dibuja ni se promete: no hay huecos vacíos. La única tarjeta de
ejemplo es la de la portada, para quien no tiene postulaciones: dice que es un ejemplo y
no lleva ninguna cifra sobre un negocio.

### 3. Las fechas, en palabras

Toda fecha que se lee en una pantalla de Talento va como en la maqueta: «Lunes 25 de
enero», con el año solo si no es el actual, y «Hoy» y «Ayer» como siempre. Vale también
para las pantallas con su propia sesión, sin cambiarles nada más. Siguen en cifras las
fechas con hora, los campos donde se escribe una y lo que sale de Talento, como un correo
o el CV. La regla (EX-19) y las piezas que la escriben son de R43.

### 4. Donde una regla le gana a la maqueta

El logo de Google es el oficial. El borde de
una píldora sin elegir llega a 3 a 1 y «Volver» no va subrayado (EX-18).

## Lo que cumple

- RF-TAL-66: cada pantalla se ve como su par en la maqueta.
- RF-TAL-07: la lista sigue sin decir qué negocio está detrás.
- RF-TAL-19: el nombre completo, la línea de servicio privado y el libro en cada página.
- EX-08, EX-10, EX-17, EX-18 y EX-20: una pieza por cosa, un botón ámbar, medidas
  con nombre, contraste y 48 px, y el peso de la web sin subir su techo.

## Fuera de alcance

- Las pantallas con su propia sesión, que reciben solo lo común: Mi negocio (R46),
  Postulantes (R41), Mis avisos (R43), Inicio del negocio (R51), Mi perfil (R45) y
  la entrada con correo (R47). Lo común incluye cómo se escriben las fechas.
- Las funciones que faltan: R31, R37 y R53 a R58.
- Los datos nuevos del servidor. Ninguno.

## Terminado cuando

- FA vio cada pantalla junto a la maqueta, a 375 y a 1440 px, en claro y en oscuro,
  y dio su visto bueno antes de unirla.
- Toda diferencia que quede está en la lista, con su porqué: una función que falta
  o una regla que gana.
- De 320 a 1440 px nada se sale, y con la letra al doble nada se corta.
- La web no pesa más que su techo de hoy.

## Dudas

Ninguna.

## Aclaraciones

- ¿La portada del Inicio va oscura o clara? Oscura, como la maqueta. Se descartó clara,
  que la maqueta no dibuja. FA, 2026-12-29.
- ¿El Inicio sale sin buscador o espera a R31? Sale sin él y lo suma cuando R31 esté
  lista. Se descartó esperar, que deja la portada de hoy por más tiempo. FA, 2026-12-29.
- ¿Vuelve el aviso elegido al lado de la lista? Sí, en la computadora. Deshace lo que
  decidió R36 el 22-dic-2026. FA, 2026-12-29.
- ¿Qué pasa con `prototipos/talento-rediseno/`? Queda como archivo. FA, 2026-12-29.
- «Trabajo cerca de su casa» es el lema de Talento, que ya dicen Entrar y los correos. No
  promete que la lista esté ordenada por cercanía: los textos que hablan de la lista siguen
  sin decirlo (RF-TAL-07). Es un choque a la vista, para quien aprueba.
- El aviso al lado sí dice qué negocio es, porque muestra su ficha pública; la tarjeta de
  la lista, no (RF-TAL-07).
- La portada de Mi negocio, la campana y los menús son de R46, R56 y R52: esta ronda parte
  de lo que dejen.
- ¿Dónde va el saludo a quien ya entró? Encima del título. Se descartó que lo reemplace,
  como en la maqueta: el título cambiaría delante de la persona, que es lo que RF-TAL-07
  prohíbe. FA, 2026-12-30.
- ¿De qué color es «Enviar postulación»? Ámbar, como la maqueta. Cambia la decisión 9 de
  R12, que no dejaba ningún ámbar en un panel. FA, 2026-12-30.
- ¿La cabecera se queda pegada arriba al bajar? Sí, en la última entrega. FA, 2026-12-30.
- El primer aviso ya abierto al lado y una sola opción de sueldo en la tarjeta salen de la
  regla: así lo dibuja la maqueta. Las demás opciones se leen al abrir el aviso.
- La maqueta dice que cada aviso trae el horario y en cuántos días responden. Talento no
  tiene esos datos en la lista: el Inicio dice «Cada aviso dice cuánto paga y cuántas horas
  son. Postular no le cuesta nada.»
- ¿Cómo se escriben las fechas? En palabras, como la maqueta, en todas las pantallas de
  Talento, también las de otras sesiones. Cambia lo que esta especificación decía, que
  seguían en cifras. Se descartó dejarlo solo en Mis avisos, que deja dos formas de
  escribir una fecha. FA, 2026-12-30.
