# R31 Buscar avisos por oficio y distrito, y ver todos los suyos: las tareas

Autor: FA
Fecha: 2026-12-20

> El plan todavía no está aprobado. Estas tareas siguen la opción recomendada
> de cada duda de la especificación; si la fundadora elige otra, cambian las
> tareas que la nombran.

El orden entre rondas está en `plan.md`, «El orden de la ronda»: la base (T2
y T3) espera a la migración de R20 que trae el catálogo de distritos y la
propagación del distrito; las pantallas (T7 a T9) esperan a #526 y a la
maqueta (T1). Cada tarea empieza por su prueba, que falla.

- [ ] T1 La maqueta cuenta lo nuevo, en `prototipos/talento-rediseno/`: el
  buscador con la lista de oficios y el distrito de la lista, el resultado con
  su filtro, «Quitar los filtros», el título (duda 1) y «Ver más» en Mis
  avisos. Cumple: RF-TAL-39.
  Hecho cuando: la maqueta lo muestra a 375 píxeles, sus pruebas pasan y la
  fundadora la aprobó (la solicitud lo dice).
- [ ] T2 La columna del código de distrito en la lista pública, con su
  comentario `[personal]`, su relleno desde el local y los dos índices
  parciales. Cumple: RF-TAL-39.
  Hecho cuando: pasan las pruebas de base «el aviso de un local con código lo
  copia al rellenar», «el de un local sin código queda vacío» y «con miles de
  avisos a la vista, filtrar por distrito y por oficio usa su índice».
- [ ] T3 Publicar y corregir el local escriben el nombre y el código juntos.
  Necesita: T2. Cumple: RF-TAL-39, RF-TAL-07.
  Hecho cuando: pasan las pruebas de base «publicar copia el código», «corregir
  el distrito del local mueve el aviso de filtro» y «nunca queda el nombre de
  un distrito con el código de otro».
- [ ] T4 La ruta pública acepta oficio y distrito, con una consulta fija por
  combinación. Necesita: T3. Cumple: RF-TAL-39, RF-TAL-07.
  Hecho cuando: pasan las pruebas de servidor del filtro solo y combinado, del
  cursor con filtro, de los distritos con el mismo nombre, del código
  desconocido (400) y de la misma orden de caché.
- [ ] T5 Mis avisos por cursor, y `siguiente` en su contrato. Cumple:
  RF-TAL-39, RF-TAL-18.
  Hecho cuando: pasan las pruebas de servidor «un negocio con más de una
  página llega a todos, cada uno una vez» y «el encargado solo recibe los de
  su local en cada página».
- [ ] T6 Los textos nuevos: los dos campos, el resultado con su filtro, sin
  resultados, «Quitar los filtros», el filtro que no existe, el título y «Ver
  más avisos». Cumple: RF-TAL-39.
  Hecho cuando: las claves están en el catálogo y su prueba de textos pasa.
- [ ] T7 Los filtros arriba de la lista pública, guardados en la dirección de
  la página; el de distrito baja su lista al abrirse. Antes: #526 unida.
  Necesita: T1, T4, T6. Cumple: RF-TAL-39, RF-TAL-27.
  Hecho cuando: pasa la prueba de navegador «elige cocina y un distrito, ve
  solo esos, «Ver más» sigue filtrando y «Atrás» lo conserva», y la prueba del
  peso no pasa el techo.
- [ ] T8 Sin resultados, un filtro que no existe y el título. Necesita: T7.
  Cumple: RF-TAL-39.
  Hecho cuando: pasan las pruebas de navegador «sin avisos, lo dice y quita
  los filtros» y «una dirección con un distrito que no existe muestra la lista
  sin él y lo dice».
- [ ] T9 «Ver más avisos» en Mis avisos. Necesita: T5, T6. Cumple: RF-TAL-39,
  RF-TAL-18.
  Hecho cuando: pasa la prueba de navegador «con más de una página, llega
  hasta el último aviso».
- [ ] T10 Los documentos: `modulos/empleo.md`, la sección 10 de
  `propuestas/talento-alcance.md` y la decisión en `propuestas/talento.md`.
  Necesita: T4, T5. Cumple: RF-TAL-39.
  Hecho cuando: ninguno dice que la lista pública no filtra, y la decisión
  lleva su fecha y quién la tomó.
- [ ] T11 La prueba con una persona sin contexto técnico. Necesita: T8, T9.
  Cumple: RF-TAL-39.
  Hecho cuando: la persona halla los avisos de un oficio en su distrito sin
  ayuda, y la solicitud de código dice cómo le fue.
