# R31 Buscar avisos por oficio y distrito, y ver todos los suyos

Autor: FA
Fecha: 2026-12-20
Cumple: RF-TAL-40, RF-TAL-07, RF-TAL-18, RF-TAL-27

> Aprobó: pendiente. Falta la aprobación de la fundadora: esta especificación
> y el requerimiento RF-TAL-40 se escribieron el 20-dic-2026, de noche, y
> tienen cuatro dudas abiertas («Dudas», abajo). Cuando ella responda, la
> sesión que reciba la respuesta pasa cada duda a «Aclaraciones», escribe la
> línea «Aprobó: XX, AAAA-MM-DD» en la cabecera y quita este párrafo.

## Para qué

Dos listas de Talento se leen mal cuando crecen.

**La lista pública no se puede buscar.** Luis vive en Comas y busca trabajo
de cocina. Talento le muestra todos los avisos del país, del más nuevo al más
viejo, de a 20, bajo el título «Trabajos cerca de usted», aunque Talento no
sabe dónde vive. Para hallar los de cocina en su distrito tiene que tocar
«Ver más» y leer tarjeta por tarjeta. La ruta pública solo acepta el cursor y
el tamaño de la página. Buscar y filtrar quedó fuera de R12 como ronda propia,
y ninguna ronda de R17 a R27 lo construye. Con esta ronda, Luis elige
«Cocina» y «Comas» y ve solo esos avisos.

**Mis avisos se corta en 200.** Una panadería con tres locales publica, cierra
y vuelve a publicar. Cuando suma 201 avisos entre borradores, cerrados y
publicados, el más antiguo deja de verse en Mis avisos, aunque siga publicado
y tenga gente esperando respuesta. La pantalla no dice que faltan. Con esta
ronda, Mis avisos trae una página y «Ver más», como las demás listas.

Es lo mínimo que cierra los dos huecos: un oficio y un distrito, elegidos de
su lista, y la paginación de Mis avisos. Todo lo demás de la búsqueda que
dibuja la maqueta (texto libre, sueldo, jornada, cercanía, ordenar) queda
fuera (ver «Fuera de alcance»).

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 4, la red: quien busca trabajo halla el aviso de su distrito y postula; un negocio cuyos avisos se encuentran vuelve a publicar. Y la 3, la confianza: Mis avisos no esconde un aviso con gente esperando |
| 2. Cuánto gana | No aplica: es Talento, no el sistema de gestión |
| 3. Costo en Básico | Casi nada: una consulta con índice de unos 2 ms con 150 000 avisos, medida el 30-nov-2026 en una computadora (`../../propuestas/talento.md`, «Los números») [HIPÓTESIS: se repite en el servidor real antes de abrir]. La lista de distritos ya baja una vez al teléfono con R20 |
| 4. Sin que nadie explique | Dos campos con su nombre, «Oficio» y «Distrito», y un resultado que dice con qué filtro está («Cocina en Comas»). Si no hay nada, lo dice y ofrece quitar el filtro. Se prueba con una persona sin contexto técnico |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | Nada nuevo. El contador de visitas de RF-TAL-24 cuenta la lista por tipo de página, como hoy, sin el filtro y sin persona |
| 8. Qué ve otro negocio | Nada nuevo: la lista filtrada muestra lo mismo que la lista sin filtro |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: los oficios son el catálogo de Talento, los distritos la lista del país, y el tamaño de la página es el de las demás listas |
| 11. Bonito y rápido | Componentes del catálogo. El filtro de distrito baja su lista solo cuando la persona lo abre, así la primera página no pesa más (RF-TAL-27) |
| 12. Asusta o promete | Corrige una promesa: «cerca de usted» sin saber dónde vive la persona (duda 1) |
| 13. Trae o retiene | Retiene a quien busca trabajo (halla su aviso en segundos) y alimenta el canal Talento de la brújula (15.4) |

## Quién lo usa

- Quien busca trabajo, con o sin cuenta: filtra la lista pública.
- El dueño del negocio y el encargado de un local: ven todos sus avisos en Mis
  avisos.

## Lo que hace

1. Arriba de la lista pública hay dos campos: «Oficio», con los oficios del
   catálogo, y «Distrito», que busca en la lista oficial al escribir unas
   letras, como al registrar un local (R20). Los dos son optativos y se
   combinan.
2. La lista muestra solo los avisos que cumplen el filtro, del más nuevo al
   más viejo, y dice con qué filtro está («Cocina en Comas»). No dice cuántos
   hay en total: contarlos costaría una lectura más en cada búsqueda. «Ver
   más» trae los siguientes con el mismo filtro, sin repetir ninguno.
3. El filtro queda en la dirección de la página. Quien la comparte por
   WhatsApp manda la lista ya filtrada, y «Atrás» vuelve a ella.
4. Si no hay avisos con ese filtro, la página lo dice y ofrece «Quitar los
   filtros».
5. Un oficio o un distrito que no existe (una dirección vieja o mal copiada)
   no rompe la página: muestra la lista sin ese filtro y lo dice.
6. Mis avisos trae una página de avisos y «Ver más» hasta el último. Esta
   ronda no cambia nada más en esa pantalla (R30, en su propia solicitud, le
   suma cuántas personas esperan respuesta en cada aviso).
7. Un aviso que se publica o se renueva mientras alguien lee la lista aparece
   arriba la próxima vez que la abre; «Ver más» no lo repite.

## Lo que cumple

RF-TAL-40 (nuevo, a aprobar). RF-TAL-07 y RF-TAL-18 siguen igual y se
vuelven a probar con el filtro y con la paginación. RF-TAL-27, porque la
página pública no puede pesar más. Los casos están en `../../RF-TAL.md`.

Lo que se decida y sobreviva a la ronda va a `../../propuestas/talento.md`,
en una sección con su fecha.

## Fuera de alcance

- Buscar por texto libre («caja», «ayudante»): pide un índice de texto en
  español sin tildes y decidir cómo se parten los puestos. Es la duda 2.
- Filtrar por provincia o por «toda Lima», por sueldo, jornada, días, «sin
  experiencia» o cercanía, y ordenar por sueldo o por cercanía.
- Las páginas por oficio y distrito para buscadores
  (`../../propuestas/talento-alcance.md`, sección 10), con sus mínimos y sus
  conteos.
- Guardar búsquedas y avisar de avisos nuevos.
- Filtrar Mis avisos por situación y sus cifras (vistas, postulantes).
- Buscar o filtrar personas. Ningún filtro de esta ronda toca a quien postula.
- Las cifras del panel del equipo, que recorren todo el historial de la
  consulta del RUC de cada negocio. Es un hallazgo real, pero de otra
  pantalla: va en su propio arreglo.

## Terminado cuando

- Quien busca trabajo filtra por oficio, por distrito o por los dos, comparte
  la dirección y quien la abre ve la misma lista.
- Un negocio con más de una página de avisos llega a todos desde Mis avisos.
- Los casos de RF-TAL-40 pasan, y los de RF-TAL-07, RF-TAL-18 y RF-TAL-27
  siguen pasando.
- Una persona sin contexto técnico halla los avisos de un oficio en su
  distrito sin ayuda.

## Dudas

1. [NECESITA ACLARACIÓN: ¿Qué título lleva la lista pública?] Hoy dice
   «Trabajos cerca de usted», y Talento no sabe dónde vive la persona.
   - **«Trabajos publicados» sin filtro y «Trabajos en Comas» con el distrito
     elegido (Recomendado).** Ganas: el título dice la verdad y confirma el
     filtro. Pagas: se pierde el tono cercano del diseño aprobado, y la
     maqueta y la solicitud #526 se ajustan.
   - **Dejar «Trabajos cerca de usted».** Ganas: no se toca el diseño.
     Pagas: promete algo que la lista no hace, sobre todo sin filtro.
   - **Pedir el distrito al entrar y filtrar por él de entrada.** Ganas: la
     promesa se cumple. Pagas: una pregunta más antes de ver avisos, y un
     dato de dónde vive la persona que hoy no se pide.
2. [NECESITA ACLARACIÓN: ¿El campo «qué busca» es la lista de oficios o
   texto libre?] La maqueta dibuja texto libre («Puesto u oficio, por
   ejemplo: caja»).
   - **La lista de oficios ahora, el texto libre en su ronda (Recomendado).**
     Ganas: sale sin una búsqueda de palabras y sin el problema de las
     tildes («panaderia» no halla «panadería»). Pagas: quien piensa en «ayudante de
     cocina» tiene que elegir «Cocina»; la maqueta cambia.
   - **Texto libre en esta ronda.** Ganas: se parece más a lo que la gente
     escribe. Pagas: una búsqueda de palabras que ignore las tildes, sus
     pruebas y una ronda más larga.
3. [NECESITA ACLARACIÓN: ¿En qué orden van los avisos de Mis avisos?]
   - **Como hoy, del creado más nuevo al más viejo (Recomendado).** Ganas: lo
     mismo que la persona ya conoce, y la paginación es simple. Pagas: un
     aviso publicado hace meses queda en las páginas de abajo.
   - **Primero los que están a la vista o esperan algo, después el resto.**
     Ganas: lo urgente arriba. Pagas: más trabajo para que «Ver más» no
     repita ni salte avisos cuando uno cambia de grupo, y la lista cambia de
     orden frente a hoy.
4. [NECESITA ACLARACIÓN: ¿El filtro de distrito es de un distrito o también
   de una provincia («toda Lima»)?]
   - **Un distrito, y sin filtro todo el país (Recomendado).** Ganas: una
     sola regla y una sola forma de buscar en la base. Pagas: quien busca en
     toda Lima no filtra; ve todo, como hoy.
   - **También provincia.** Ganas: se parece a la maqueta («Toda Lima»).
     Pagas: un dato más por aviso, y decidir qué es «Lima» en cada país.

Si la fundadora no responde, el plan sigue la recomendada de cada una.

## Aclaraciones

- Revisión del 20-dic-2026 (arquitectura, concurrencia, privacidad y estados
  imposibles, sin aprobar): el requerimiento pasó de RF-TAL-39 a RF-TAL-40,
  porque la solicitud de R30 ya usaba el 39; el distrito se reconoce por país
  y código; la lista no dice el total, para no contar en cada búsqueda; y un
  aviso renovado mientras se lee la lista no se repite. Ninguna de las cuatro
  dudas se respondió: siguen abiertas para la fundadora.

- Lo que se comprobó en el código antes de escribir (FA, 2026-12-20): la ruta
  pública acepta solo el cursor y el tamaño de la página; la lista pública
  guarda el distrito por nombre, sin código (si el local no tiene nombre de
  distrito, hoy copia su código en ese mismo campo); el local sí puede guardar su
  código (R20 lo vuelve obligatorio al abrir); Mis avisos lee a lo más 200 y
  su respuesta no dice si hay más; el título de la lista dice «cerca de
  usted».
