# R41 Postulantes por etapa

Autor: FA
Fecha: 2026-12-23
Cumple: RF-TAL-49, RF-TAL-10, RF-TAL-12, RF-TAL-21, EX-04, EX-08, EX-18, EX-22
Aprobó: FA, 2026-12-23

## Para qué

Quien contrata ve hoy a todos los que postularon en una sola lista: los nuevos
mezclados con los que ya respondió. Con ocho personas se entiende; con sesenta,
la dueña baja y baja para encontrar a quién le falta responder. Además, cada
fila dice solo «Postulación de ayer», aunque ya haya abierto la ficha y sepa
cómo se llama la persona. Para volver a Carlos abre varias, y si es otro día,
cada una le gasta una lectura.

Ejemplo: Rosa busca ayudante para su panadería. Abrió a seis personas el lunes.
El martes quiere invitar a la que vivía cerca, y no sabe cuál de las seis filas
es.

**Cambio del 30-dic-2026.** Con la pantalla ya publicada, FA pidió que sea como
el modelo anterior, `prototipos/talento/` (Rosa, `#/empresa/aviso/a1`). Es el
diseño de esta pantalla, en la computadora y en el celular. Lo que cambia está
marcado abajo, y lo que no puede ser igual, en «En qué se aparta del modelo».

La maqueta aprobada (`prototipos/talento-rediseno/`) ya dibuja las pestañas y
las columnas por etapa. R12 las dejó como ronda candidata, porque el servidor
no contaba por etapa. Esta ronda las construye, y toma de la maqueta anterior
(`prototipos/talento/`) lo que hacía mejor: una columna para cada respuesta y
responder desde la tarjeta.

Es la primera de cuatro. Después van Contratar, Más en la ficha y Las cifras del
aviso, cada una con su ronda, porque piden reglas o datos nuevos. FA las pidió
el 23-dic-2026.

## Quién lo usa

- La dueña y quien revisa postulantes en un local (RF-TAL-18), en la
  computadora de la tienda o en el celular.
- Quien busca trabajo no ve nada distinto.

## Lo que hace

1. **Cada postulación está en una etapa**, según lo que el negocio ya respondió:

   | Etapa | Quién está |
   |---|---|
   | Nuevos | Quien espera la primera respuesta |
   | Me interesan | Quien recibió «Me interesa» y no tiene entrevista en curso |
   | Entrevista | Quien tiene una entrevista propuesta, aceptada o ya realizada |
   | Para la próxima | Quien recibió esa respuesta |
   | Esta vez no | Quien recibió esa respuesta |
   | Cerradas | Quien esperaba cuando el aviso se cerró o venció. Solo aparece si hay alguien |

   Manda la última entrevista: si se cancela, la persona vuelve a «Me interesan»,
   aunque antes haya tenido otra.
2. **Cada etapa dice cuántas personas tiene**, contando a todas, no solo a las
   que ya cargaron en la pantalla.
3. **En la computadora abre en columnas**, y se puede cambiar a la lista. (Cambio
   del 30-dic-2026: antes abría en la lista.)
   - **Columnas:** una por etapa, con su color arriba, su nombre y su cantidad, y
     una tarjeta por persona. Al tocar una, su ficha se abre en un panel, y las
     columnas siguen detrás.
   - **Lista:** una pestaña por etapa y otra con todas. La ficha se abre al lado,
     como hoy.

   Talento recuerda en ese equipo cuál eligió.
4. **En el celular** van las mismas tarjetas, una etapa a la vez, con las etapas
   arriba. Abre en Nuevos. Las columnas no caben. (Cambio del 30-dic-2026: antes
   abría en todas.)
5. **Antes de abrirla**, una tarjeta dice cuándo postuló, hace cuántos días espera
   y, si el aviso sigue publicado, a qué opción y con qué sueldo. No dice quién
   es.
6. **Después de abrirla**, la tarjeta dice el nombre de la persona, con sus
   iniciales, su distrito y su experiencia, como los envió. (Cambio del
   30-dic-2026: antes, solo el nombre.) Lo ve
   cualquiera del equipo que revise postulantes en ese local, y verlo ahí no
   gasta otra lectura, ni ese día ni otro. Si la persona retira su postulación,
   bloquea al negocio o pide que la olviden, su tarjeta sale con todo eso.
7. **Una tarjeta ya abierta se responde desde ahí**, con un botón para cada
   respuesta que todavía se puede dar: Me interesa, Para la próxima y Esta vez no,
   que pide su motivo. En Me interesan suma «Entrevista», y todas llevan «Ver».
   Una que nadie abrió lleva solo «Abrir»: primero se conoce a la persona. (Cambio
   del 30-dic-2026: antes, un solo botón, «Responder».)
8. **Al responder**, la tarjeta pasa a su etapa y las dos cantidades cambian en
   el acto. Si otra persona del equipo respondió antes, la pantalla lo dice y
   muestra dónde quedó.
9. **Dentro de cada etapa**, la más reciente va primero. No hay otro orden ni
   ningún filtro que el negocio no haya tocado.
10. **Una etapa vacía lo dice.** Si nadie postuló todavía, se ve lo de hoy.
11. **«Postulantes» está en el menú del negocio**, en la computadora y en el
    celular, para quien revisa postulantes. Abre el aviso que tiene más personas
    esperando respuesta; si ninguna espera, el más reciente. Desde ahí se cambia
    a otro aviso sin volver a Mis avisos. Sin ningún aviso, lleva a Mis avisos.
12. **Quien postuló antes de sumarse al equipo** sigue sin poder abrir ni
    responder su propia postulación, y su tarjeta lo dice como hoy.
13. **El título es el aviso**, sobre fondo claro: «Mis avisos» para volver, su
    puesto en grande, el sueldo con cuántas opciones más tiene, «Compartir por
    WhatsApp» y «Cerrar aviso». Compartir se ofrece solo si está publicado, y
    cerrar, si se puede y la persona tiene permiso. (Punto nuevo del
    30-dic-2026: antes, una portada oscura que decía «Postulantes».)

## En qué se aparta del modelo

- **Quien nadie abrió no dice quién es.** El modelo muestra su nombre, su distrito
  y su experiencia. FA decidió el 23-dic-2026 que no (RF-TAL-10).
- **«Responda en 9 días» no va**: dice hace cuántos días espera. FA, 23-dic-2026.
- **Contratados, Contratar, las cifras del aviso y cuántos postularon a cada
  opción** los trae R54. Hasta entonces no hay un hueco vacío en su lugar.
- **El ancho de la página y la cabecera** son los de todo Talento (EX-33).
- **Cambiar de aviso, la lista y Cerradas** se quedan, aunque el modelo no tenga
  los dos primeros: los pide esta especificación.

## Lo que cumple

- RF-TAL-49, nuevo: las etapas, sus cantidades y responder desde la tarjeta.
- RF-TAL-10: cambia. La lista entrega el nombre de quien el negocio ya abrió, y
  de nadie más.
- RF-TAL-12: los mismos toques, con sus mismas reglas.
- RF-TAL-21: agrupar por lo que el negocio respondió no ordena ni esconde a
  nadie. Se escribe el caso que lo comprueba.
- EX-22: la fila del menú, la pestaña del navegador y la ayuda dicen
  «Postulantes». El título dice el puesto, porque la pantalla es de un aviso.
  (Cambio del 30-dic-2026: antes, el título también decía «Postulantes».)
- EX-04, EX-08 y EX-18: cada error dice qué hacer, con las piezas de siempre, y
  se maneja entero con el teclado y el lector de pantalla.

## Fuera de alcance

- **Contratar** y su columna: la ronda que sigue.
- **Más en la ficha** (guardar para volver a llamar, si vino a la entrevista, no
  volver a recibir a alguien) y **las cifras del aviso**: sus propias rondas.
- Mostrar el nombre, el distrito o la experiencia de quien nadie abrió.
- Arrastrar una tarjeta de una columna a otra. Responder le llega a la persona y
  no se deshace: un arrastre sin querer rechazaría a alguien.
- Responder a varias personas a la vez, las notas y las etiquetas.
- Buscar, filtrar o exportar a quienes postulan.

## Terminado cuando

Rosa abre a quienes postularon a «Ayudante de panadería» en su computadora. Ve
cuatro en Nuevos y una en Me interesan. Abre dos nuevas: sus tarjetas ahora
dicen Carlos Mendoza y Ana Torres. En la tarjeta de Ana toca «Me interesa»: Ana
pasa a la otra columna, y las cantidades dicen 3 y 2. Puesta al lado del modelo,
FA la reconoce como la misma pantalla. Al día
siguiente entra desde su celular, encuentra a Carlos por su nombre en Nuevos, y
su cupo de lecturas sigue entero.

## Dudas

Ninguna que frene.

## Aclaraciones

- ¿Con qué diseño? Con el aprobado, el que Talento ya usa, y de la maqueta
  anterior solo sus mejores funciones. FA, 2026-12-23. **Cambió el 30-dic-2026:**
  con el de la maqueta anterior, `prototipos/talento/`. FA vio la pantalla
  publicada y dijo: «nada que ver con lo diseñado en la maqueta, está muy lejos de
  ser», y ante otro dibujo: «ya habíamos hecho un modelo anterior». El cambio
  vale cuando un administrador une su solicitud.
- ¿Qué muestra una tarjeta antes de abrirla? Nada de la persona: el nombre
  aparece después de abrirla. FA, 2026-12-23.
- ¿Quién ve ese nombre? Quien revisa postulantes en ese local, aunque la haya
  abierto otra persona del equipo: el negocio ya la leyó. FA, 2026-12-23.
- ¿Va «Postulantes» en el menú? Sí, y abre el aviso con más personas esperando.
  FA, 2026-12-23.
- ¿Dice la tarjeta «Responda en 9 días», como la maqueta anterior? No: pasado ese
  plazo todavía se puede responder. Dice hace cuántos días espera, que siempre es
  cierto. FA, 2026-12-23.
- ¿Dónde va quien tuvo una entrevista realizada y otra que se canceló después? En
  Me interesan: manda la última, igual que en la pastilla de hoy. FA, 2026-12-23.
- ¿Dice la tarjeta la opción si el aviso ya no está publicado? No: el dato sale de
  su ficha pública, que ya no existe. Queda como hoy. FA, 2026-12-23.
