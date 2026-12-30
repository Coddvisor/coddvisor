# R20 Los locales del negocio: las tareas

Autor: FA
Fecha: 2026-12-16

(Cambio del 20-dic-2026, sin aprobar todavía: falta la aprobación de la
fundadora. Las tareas se reordenaron y se sumó T20; nada estaba hecho.)

El orden entre rondas está en `plan.md`, «El orden de la ronda»: la base y el
servidor van primero (T4 a T6, T8 a T15 y T19); la maqueta (T3) va antes de las
pantallas; las pantallas (T2, T7, T16, T17 y T18) esperan a lo que R12 deje
unido en «Publicar» (T64 a T66) y «Su equipo» (T75 y T76); T11 y T12 esperan a
R8 T23, y T13 a R26 y a R8 T33. Cada tarea empieza por su prueba, que falla.

- [ ] T1 Ordenar: las pantallas del negocio se cargan aparte, sin cambiar lo
  que hacen. **Pendiente de decisión de la fundadora** (se queda aquí, pasa a
  R23 o la hace R25): su motivo cambió con #550 y R23, y no se empieza sin
  ella. Cumple: RF-TAL-27.
  Hecho cuando: las pruebas de hoy pasan igual y la prueba del peso mide una
  primera página más liviana por una cifra escrita en la solicitud, con el
  techo bajado en la misma solicitud.
- [ ] T2 Ordenar: el formulario del local sale de la pantalla de integrantes
  (`aplicaciones/talento/src/rutas/integrantes.tsx`, «Su equipo» del negocio;
  no es `equipo.tsx`, el panel del equipo de Coddvisor) a su propio archivo.
  Antes: R12 T75 y T76 unidas. Cumple: RF-TAL-32.
  Hecho cuando: las pruebas de hoy pasan sin cambiarlas.
- [ ] T3 La maqueta cuenta lo nuevo: «Sus locales», el distrito elegido de la
  lista y el selector de local del aviso, en `prototipos/talento-rediseno/`.
  Cumple: RF-TAL-32.
  Hecho cuando: la maqueta muestra «Sus locales» y el distrito de la lista a
  375 píxeles, las pruebas de la maqueta pasan y la fundadora la aprobó (la
  solicitud lo dice).
- [x] T4 Catálogo de distritos y la regla que arma «Distrito, Provincia», en
  la primera migración del núcleo, probados con una lista chica. Cumple:
  RF-TAL-32, RF-TAL-02.
  Hecho cuando: pasan las pruebas de un código que no existe, uno retirado y
  dos distritos con el mismo nombre. (hecha por FA, 2026-12-21)
- [x] T5 La búsqueda de distritos, como función aparte. Cumple: RF-TAL-32.
  Hecho cuando: pasan las pruebas sin tildes, por una parte, por nombre
  conocido y sin resultados. (hecha por FA, 2026-12-20)
- [x] T6 La ruta que entrega la lista de distritos: pública, sin sesión y con
  caché, en `modulos/empleo/servidor/`. Necesita: T4. Cumple: RF-TAL-32.
  Hecho cuando: pasa la prueba del servidor, que comprueba la cabecera de
  caché de esa lista y que el resto de las rutas del local no se guardan, y un
  país sin lista responde vacío. (hecha por FA, 2026-12-22)
- [ ] T7 (R53, 29-dic-2026: la pieza para elegir el distrito la hace R53; aquí queda usarla al registrar el negocio.)
  Elegir el distrito al registrar el negocio y al sumar un local; el
  texto del primer local; «Complete este dato» se va al escribir.
  Necesita: T2, T3, T5, T6. Cumple: RF-TAL-02, RF-TAL-32.
  Hecho cuando: pasa la prueba de navegador del registro, también cuando la
  lista no carga.
- [ ] T8 **La hace R53** (29-dic-2026); aquí no se hace.
  Nombre único entre los locales activos, en la segunda migración del
  núcleo. Necesita: T4. Cumple: RF-TAL-32.
  Hecho cuando: pasa la prueba de nombre repetido, también con espacios y
  mayúsculas, y la de un negocio con dos locales del mismo nombre y otro con
  tres, donde el más antiguo conserva el suyo y a los demás se les suma « (2)»
  y « (3)».
- [ ] T9 **La hace R53** (29-dic-2026); aquí no se hace.
  Las puertas para listar y corregir un local. Necesita: T4.
  Cumple: RF-TAL-32.
  Hecho cuando: pasan las pruebas de corregir, mismo pedido repetido, dos
  personas, local ajeno y encargado rechazado.
- [ ] T10 La puerta para quitar y volver a activar; la lista de avisos
  conserva los locales quitados. Necesita: T8, T9. Cumple: RF-TAL-32.
  Hecho cuando: pasan las pruebas del último local, del integrante y la
  invitación vigentes, y del aviso cerrado que se sigue viendo.
- [ ] T11 Vetos de avisos: no se publica, no se renueva ni sale de la pausa en
  un local quitado, y no se quita con un aviso abierto. Un aviso con una cita
  pendiente sí cambia de local y la entrevista sigue en el suyo. Antes: R8 T23
  unida. Necesita: T10. Cumple: RF-TAL-32.
  Hecho cuando: pasan sus pruebas, incluidas las tres vueltas del aviso vencido
  o pausado en un local quitado (publicar, renovar, reanudar), y el aviso
  vencido no impide quitar.
- [ ] T12 (R53, 29-dic-2026: el veto al corregir lo hace R53; aquí queda el de quitar.)
  Vetos de citas: la cita en el local frena cambiar la dirección y
  quitar, y no frena el nombre; la llamada no frena nada; no se cita en un
  local quitado. Antes: R8 T23 unida. Necesita: T10. Cumple: RF-TAL-32.
  Hecho cuando: pasan sus pruebas y las de la primera entrevista siguen sin
  cambios.
- [ ] T13 **La hace R53** (29-dic-2026), de otra forma: su decisión 5; aquí no se hace.
  Al corregir el distrito, pasa al aviso publicado y a las
  postulaciones en curso, con el de antes. Parte del cuerpo de
  `empleo.mi_postulacion` que deje la última que se una, R26 o la T33 de R8, y
  conserva lo de las dos. El distrito de antes se guarda solo a quien aceptó
  una versión con ese local, siga el aviso en él o esté ya en otro; a quien
  aceptó otro local, no. Si su versión no guarda el local, cuenta el que el
  aviso tiene hoy. `empleo.lo_que_cambio` compara y muestra como «aceptado» ese
  distrito de antes, y el «ahora» es siempre el del aviso (R8, decisión 7).
  Pruebas: «el aviso pasa de Comas a Ate y después Comas se corrige a Surco, o
  a Ate: lee que aceptó Comas y que ahora es Ate»; «pasa de Comas a Ate y
  después Ate se corrige a Surco: lee que aceptó Comas y que ahora es Surco; si
  se corrige a Comas, no lee nada». Antes: R26 y la T33 de R8 unidas.
  Necesita: T9. Cumple: RF-TAL-32, RF-TAL-07, RF-TAL-31.
  Hecho cuando: pasan las pruebas de lo público con provincia, sin gastar
  publicación, y del antes y ahora, y las de R26 siguen pasando.
- [ ] T14 (R53, 29-dic-2026: las carreras de corregir las hace R53; aquí quedan las de quitar.)
  Dos a la vez, en PostgreSQL: cita o publicación contra corregir y
  quitar; dos quitan los dos últimos. Necesita: T11, T12. Cumple: RF-TAL-32.
  Hecho cuando: las pruebas de carreras pasan.
- [ ] T15 (R53, 29-dic-2026: listar y corregir los hace R53; aquí quedan quitar y reactivar.)
  El uso de un local (citas en el local, sin las llamadas) y las rutas
  para listar, corregir, quitar y reactivar. Va después de T13: sin ella,
  quien ya postuló leería como aceptado el distrito corregido.
  Necesita: T10, T11, T12, T13.
  Cumple: RF-TAL-32.
  Hecho cuando: pasan las pruebas del servidor con sus 403 y 404.
- [ ] T16 (Cambio del 29-dic-2026, R53, decidido por FA: no hay página aparte. Aquí queda quitar y reactivar dentro de Mi negocio.)
  La pantalla «Sus locales» y su fila en el menú; la pantalla de
  integrantes y la de la cuenta quitan su lista y enlazan. Necesita: T1, T3,
  T7, T13, T15. Cumple: RF-TAL-32.
  Hecho cuando: la prueba de navegador suma, corrige, quita y reactiva, y cada
  impedimento lleva a donde se resuelve.
- [ ] T17 Elegir el local en el aviso, sumar otro ahí mismo y el caso del local
  quitado; con entrevistas en curso, la pantalla deja cambiar el local y dice
  que esas entrevistas siguen en el suyo. Antes: R12 T64 a T66 unidas.
  Necesita: T3, T7, T15. Cumple: RF-TAL-32.
  Hecho cuando: pasan las pruebas de navegador de dos locales sin marcar, uno
  solo y lo escrito que se conserva.
- [ ] T18 (R53, 29-dic-2026: lo que lee quien postuló lo hace R53; aquí queda la marca de local quitado.)
  Lo que lee quien postuló cuando cambió el distrito, y la marca de
  local quitado. Antes: R12 S5 (#548) y R26 unidas. Necesita: T13, T16.
  Cumple: RF-TAL-32.
  Hecho cuando: la prueba de navegador lee el antes y el ahora.
- [x] T19 La lista oficial de distritos del Perú y sus nombres conocidos, con
  fuente y fecha. Antes se pide permiso a un administrador para descargarla
  del INEI y se aprueba una lista corta de nombres conocidos (unos 20 a 30).
  Necesita: T4. Cumple: RF-TAL-32, RF-TAL-02.
  Hecho cuando: la semilla carga la lista, la prueba halla «Gamarra» en La
  Victoria y correrla otra vez no duplica nada. (hecha por FA, 2026-12-23)
- [ ] T20 Exigir el código de distrito cuando Talento abre (RF-TAL-33): el
  registro y sumar un local lo piden si el país tiene lista, y la base rechaza
  el distrito escrito; cerrado, se acepta como hoy. Va antes de que R21 abra.
  Necesita: T7, T19. Cumple: RF-TAL-32, RF-TAL-02.
  Hecho cuando: pasan la prueba de base «abierto, país con lista, distrito sin
  código se rechaza», la de «cerrado se acepta» y la del servidor.
- [ ] T21 Los documentos de los módulos cuentan lo nuevo: `modulos/identidad.md`,
  `modulos/empleo.md` y una frase en `05-modulos.md`. Necesita: T16, T17, T18.
  Cumple: RF-TAL-32.
  Hecho cuando: los tres documentos dicen lo construido y `pnpm verificar`
  pasa.
