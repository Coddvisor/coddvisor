# R20 Los locales del negocio: las tareas

Autor: FA
Fecha: 2026-12-16

- [ ] T1 Ordenar: las pantallas del negocio se cargan aparte, sin cambiar lo
  que hacen, para abrir margen de peso. Cumple: RF-TAL-27.
  Hecho cuando: las pruebas de hoy pasan igual y la prueba del peso muestra más
  margen en la primera página.
- [ ] T2 Ordenar: el formulario del local sale de la pantalla del equipo a su
  propio archivo. Cumple: RF-TAL-32.
  Hecho cuando: las pruebas de hoy pasan sin cambiarlas.
- [ ] T3 Catálogo de distritos y la regla que arma «Distrito, Provincia»,
  probados con una lista chica. Cumple: RF-TAL-32, RF-TAL-02.
  Hecho cuando: pasan las pruebas de un código que no existe, uno retirado y
  dos distritos con el mismo nombre.
- [x] T4 La búsqueda de distritos, como función aparte. Cumple: RF-TAL-32.
  Hecho cuando: pasan las pruebas sin tildes, por una parte, por nombre
  conocido y sin resultados. (hecha por FA, 2026-12-20)
- [ ] T5 La ruta que entrega la lista de distritos, con caché. Necesita: T3.
  Cumple: RF-TAL-32.
  Hecho cuando: pasa la prueba del servidor y un país sin lista responde vacío.
- [ ] T6 Elegir el distrito al registrar el negocio y al sumar un local; el
  texto del primer local; «Complete este dato» se va al escribir.
  Necesita: T2, T4, T5. Cumple: RF-TAL-02, RF-TAL-32.
  Hecho cuando: pasa la prueba de navegador del registro, también cuando la
  lista no carga.
- [ ] T7 Nombre único entre los locales activos. Cumple: RF-TAL-32.
  Hecho cuando: pasa la prueba de nombre repetido, también con espacios y
  mayúsculas, y la migración corrige los repetidos que ya haya.
- [ ] T8 Las puertas para listar y corregir un local. Necesita: T3.
  Cumple: RF-TAL-32.
  Hecho cuando: pasan las pruebas de corregir, mismo pedido repetido, dos
  personas, local ajeno y encargado rechazado.
- [ ] T9 La puerta para quitar y volver a activar; la lista de avisos conserva
  los locales quitados. Necesita: T7, T8. Cumple: RF-TAL-32.
  Hecho cuando: pasan las pruebas del último local, del integrante y la
  invitación vigentes, y del aviso cerrado que se sigue viendo.
- [ ] T10 Vetos de avisos: no se publica en un local quitado, no se quita con
  un aviso abierto y un aviso con cita pendiente no cambia de local.
  Necesita: T9. Cumple: RF-TAL-32.
  Hecho cuando: pasan sus pruebas, y el aviso vencido no impide quitar.
- [ ] T11 Vetos de citas: la cita en el local frena cambiar la dirección y no
  el nombre; no se cita en un local quitado. Necesita: T9. Cumple: RF-TAL-32.
  Hecho cuando: pasan sus pruebas y las de la primera entrevista siguen sin
  cambios.
- [ ] T12 Al corregir el distrito, pasa al aviso publicado y a las
  postulaciones en curso, con el de antes. Necesita: T8.
  Cumple: RF-TAL-32, RF-TAL-07, RF-TAL-31.
  Hecho cuando: pasan las pruebas de lo público con provincia, sin gastar
  publicación, y del antes y ahora.
- [ ] T13 Dos a la vez, en PostgreSQL: cita o publicación contra corregir y
  quitar; dos quitan los dos últimos. Necesita: T10, T11. Cumple: RF-TAL-32.
  Hecho cuando: las pruebas de carreras pasan.
- [ ] T14 El uso de un local y las rutas para listar, corregir, quitar y
  reactivar. Necesita: T9, T10, T11. Cumple: RF-TAL-32.
  Hecho cuando: pasan las pruebas del servidor con sus 403 y 404.
- [ ] T15 La pantalla «Sus locales» y su fila en el menú; equipo y cuenta
  quitan su lista y enlazan. Necesita: T1, T6, T12, T14. Cumple: RF-TAL-32.
  Hecho cuando: la prueba de navegador suma, corrige, quita y reactiva, y cada
  impedimento lleva a donde se resuelve.
- [ ] T16 Elegir el local en el aviso, sumar otro ahí mismo y el caso del local
  quitado. Necesita: T6, T14. Cumple: RF-TAL-32.
  Hecho cuando: pasan las pruebas de navegador de dos locales sin marcar, uno
  solo y lo escrito que se conserva.
- [ ] T17 Lo que lee quien postuló cuando cambió el distrito, y la marca de
  local quitado. Necesita: T12, T15. Cumple: RF-TAL-32.
  Hecho cuando: la prueba de navegador lee el antes y el ahora.
- [ ] T18 La lista oficial de distritos del Perú y sus nombres conocidos, con
  fuente y fecha. Antes se pide permiso para descargarla. Necesita: T3.
  Cumple: RF-TAL-32, RF-TAL-02.
  Hecho cuando: la semilla carga la lista, la prueba halla «Gamarra» en La
  Victoria y correrla otra vez no duplica nada.
- [ ] T19 La maqueta y los documentos de los módulos cuentan lo nuevo.
  Necesita: T15, T16, T17. Cumple: RF-TAL-32.
  Hecho cuando: la maqueta muestra «Sus locales» y el distrito de la lista.
