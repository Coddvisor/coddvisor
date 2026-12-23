# R31 Buscar avisos por oficio y distrito, y ver todos los suyos: las tareas

Autor: FA
Fecha: 2026-12-20

El orden entre rondas está en `plan.md`, «El orden de la ronda»: la base (T2
y T3) espera al catálogo de distritos (R20 T4) y a la propagación del
distrito (R20 T13, que espera a R26); T7 espera además a la búsqueda y la
ruta de distritos (R20 T5 y T6); las pantallas (T7 a T9) esperan a #526 y a
la maqueta (T1). T5 no espera a R20: Mis avisos puede ir primero. Cada tarea
empieza por su prueba, que falla.

- [ ] T1 La maqueta cuenta lo nuevo, en `prototipos/talento-rediseno/`: el
  buscador con la lista de oficios y el distrito de la lista, el resultado con
  su filtro, «Quitar los filtros», el título (el de «Aclaraciones») y «Ver
  más» en Mis avisos. Cumple: RF-TAL-40.
  Hecho cuando: la maqueta lo muestra a 375 píxeles, sus pruebas pasan y la
  fundadora la aprobó (la solicitud lo dice).
- [ ] T2 La columna del código de distrito en la lista pública, con su
  comentario `[personal]`, su relleno desde el local y los dos índices
  parciales, por país y código. Antes: R20 T4 unida. Cumple: RF-TAL-40.
  Hecho cuando: pasan las pruebas de base «el aviso de un local con código lo
  copia al rellenar», «el de un local sin código queda vacío», «un código
  que no está en el catálogo no se copia», «el código no se guarda sin su
  país» y «con miles de avisos a la vista, filtrar por distrito y por oficio
  usa su índice».
- [ ] T3 Publicar y corregir el local escriben el nombre y el código juntos,
  desde el cuerpo de `exponer_aviso` que dejó la última ronda unida (R20,
  R29). Antes: R20 T13 y T14 unidas. Necesita: T2. Cumple: RF-TAL-40,
  RF-TAL-07.
  Hecho cuando: pasan las pruebas de base «publicar copia el código», «corregir
  el distrito del local mueve el aviso de filtro», «publicar y corregir a la
  vez dejan el nombre y el código nuevos» (en la prueba de carreras de R20) y
  «lo que R20 y R29 dejaron en la función sigue ahí».
- [ ] T4 La ruta pública acepta oficio y distrito, con una consulta fija por
  combinación. Necesita: T3. Cumple: RF-TAL-40, RF-TAL-07.
  Hecho cuando: pasan las pruebas de servidor del filtro solo y combinado, del
  cursor con filtro, del aviso renovado entre dos páginas, de los distritos
  con el mismo nombre, de dos países con el mismo código, del código
  desconocido (400) y de la misma orden de caché.
- [x] T5 (La hace R43 en su T5, cambio del 23-dic-2026, FA: el filtro, su
  número y la página son la misma consulta. R43 la marca.) Mis avisos por cursor, y `siguiente` en su contrato. Si R30 (#583)
  ya está unida, sus cuentas por aviso se calculan solo para la página.
  Cumple: RF-TAL-40, RF-TAL-18.
  Hecho cuando: pasan las pruebas de servidor «un negocio con más de una
  página llega a todos, cada uno una vez» y «el encargado solo recibe los de
  su local en cada página». (hecha por FA, 2026-12-23, en R43)
- [ ] T6 Los textos nuevos: los dos campos, el resultado con su filtro, sin
  resultados, «Quitar los filtros», el filtro que no existe, el título y «Ver
  más avisos». Cumple: RF-TAL-40.
  Hecho cuando: las claves están en el catálogo y su prueba de textos pasa.
- [ ] T7 Los filtros arriba de la lista pública, guardados en la dirección de
  la página; el de distrito baja su lista al abrirse. Antes: #526 y R20 T5 y
  T6 unidas. Necesita: T1, T4, T6. Cumple: RF-TAL-40, RF-TAL-27.
  Hecho cuando: pasa la prueba de navegador «elige cocina y un distrito, ve
  solo esos, «Ver más» sigue filtrando y «Atrás» lo conserva», y la prueba del
  peso no pasa el techo.
- [ ] T8 Sin resultados, un filtro que no existe y el título. Necesita: T7.
  Cumple: RF-TAL-40.
  Hecho cuando: pasan las pruebas de navegador «sin avisos, lo dice y quita
  los filtros» y «una dirección con un distrito que no existe muestra la lista
  sin él y lo dice».
- [x] T9 (La hace R43 en su T9, cambio del 23-dic-2026, FA. R43 la marca.)
  «Ver más avisos» en Mis avisos. Antes: #526 unida. Necesita: T1, T5,
  T6. Cumple: RF-TAL-40,
  RF-TAL-18.
  Hecho cuando: pasa la prueba de navegador «con más de una página, llega
  hasta el último aviso». (hecha por FA, 2026-12-23, en R43)
- [ ] T10 Los documentos: `modulos/empleo.md`, la sección 10 de
  `propuestas/talento-alcance.md` y la decisión en `propuestas/talento.md`.
  Necesita: T4, T5. Cumple: RF-TAL-40.
  Hecho cuando: ninguno dice que la lista pública no filtra, y la decisión
  lleva su fecha y quién la tomó.
- [ ] T11 La prueba con una persona sin contexto técnico. Necesita: T8, T9.
  Cumple: RF-TAL-40.
  Hecho cuando: la persona halla los avisos de un oficio en su distrito sin
  ayuda, y la solicitud de código dice cómo le fue.
