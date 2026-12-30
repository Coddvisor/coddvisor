# R60 El local y su zona: las tareas

Autor: FA
Fecha: 2026-12-29

Cada tarea empieza por su prueba, que falla. Las fechas de las migraciones se
piden cuando la solicitud está lista para subir.

## Solicitud 1: corregir un local, la base y el servidor

- [x] T1 La puerta interna `identidad.corregir_local_de`, con su versión.
  Cumple: RF-TAL-32, RF-TAL-18.
  Hecho cuando: pasan las pruebas de base de la versión vieja, el local ajeno, el
  olvidado y que la aplicación no la ejecuta. (hecha por FA, 2026-12-30)
- [x] T2 Los nombres que ya se repiten se numeran, y el índice de nombre único.
  Necesita: T1. Cumple: RF-TAL-32.
  Hecho cuando: pasan la prueba de dos y de tres locales con el mismo nombre, con
  mayúsculas y espacios, y la de un nombre repetido que se rechaza. (hecha por FA, 2026-12-30)
- [x] T3 `empleo.guardar_local`: corregir o sumar, con `op_id` y el veto de la
  cita pendiente. Necesita: T1, T2. Cumple: RF-TAL-32, RF-TAL-14, RF-TAL-18.
  Hecho cuando: pasan las pruebas de cada veto, el mismo pedido repetido, y el
  encargado y el vendedor rechazados. (hecha por FA, 2026-12-30)
- [x] T4 El distrito corregido pasa a los avisos y queda el de antes. Necesita: T3.
  Cumple: RF-TAL-32, RF-TAL-07.
  Hecho cuando: pasan las pruebas de no gastar una publicación, del aviso que pasó
  a otro local y del distrito que vuelve al original. (hecha por FA, 2026-12-30)
- [x] T5 Las rutas: listar los locales, `local` optativo al guardar la ficha y
  `distritoAlPostular` en la postulación. Necesita: T3, T4.
  Cumple: RF-TAL-32, RF-TAL-54, RF-TAL-18.
  Hecho cuando: pasan las pruebas de servidor de 403, 404, 409 y «si el local no
  pasa, la ficha tampoco se guarda». (hecha por FA, 2026-12-30)
- [x] T6 Dos a la vez, en PostgreSQL: corregir contra proponer, aceptar, publicar,
  olvidar y otro corregir. Necesita: T4. Cumple: RF-TAL-32.
  Hecho cuando: las pruebas de carreras pasan. (hecha por FA, 2026-12-30)
- [x] T7 `/revision-adversaria` de la solicitud 1, el inventario y los documentos
  de los módulos. Necesita: T5, T6. Cumple: RF-TAL-32, RNF-PRI-06.
  Hecho cuando: no quedan hallazgos abiertos y `pnpm verificar` pasa. (hecha por FA, 2026-12-30)

## Solicitud 2: el lugar y la zona, la base y el servidor

- [ ] T8 El catálogo de tipos de local y las tablas del lugar y de la zona, con el
  olvido en la misma migración. Necesita: T7.
  Cumple: RF-TAL-67, RF-TAL-16, RNF-PRI-06.
  Hecho cuando: pasan las pruebas de que un vendedor no lee esas tablas, de que
  olvidar y volver a olvidar no dejan nada, y la del inventario.
- [ ] T9 El sorteo de la zona y `empleo.zona_para`. Necesita: T8.
  Cumple: RF-TAL-67.
  Hecho cuando: pasan las pruebas de «el punto siempre queda dentro», del reparto
  por toda el área, de la misma zona al quitar, poner, alternar el tipo y probar
  otro punto sin guardarlo, del círculo grande que contiene al chico, y del tope.
- [ ] T10 `empleo.guardar_local` guarda el tipo, la referencia y el punto, con el
  veto de mover un punto. Necesita: T9. Cumple: RF-TAL-67, RF-TAL-32.
  Hecho cuando: pasan las pruebas de poner, mover y quitar con una cita pendiente.
- [ ] T11 Las copias en el aviso: al publicar, al volver de la pausa, al guardar y
  cuando cambia lo que dice el RUC. Necesita: T10.
  Cumple: RF-TAL-67, RF-TAL-04, RF-TAL-07.
  Hecho cuando: pasan las pruebas de cada tipo con RUC de empresa, de persona y
  sin consultar, sin tipo o sin ubicación, la de corregir la ubicación sin gastar
  una publicación, y la del aviso cerrado.
- [ ] T12 La referencia y el punto para quien aceptó. Necesita: T10.
  Cumple: RF-TAL-67, RF-TAL-11, RF-TAL-14.
  Hecho cuando: pasan las pruebas de cada situación de la entrevista, y la primera
  sin revisar no los trae.
- [ ] T13 Una ubicación quitada o una casa corregida no se vuelven a publicar al
  restaurar. Necesita: T11. Cumple: RF-TAL-16, RF-TAL-67.
  Hecho cuando: pasa la prueba de restaurar una copia anterior en los dos casos.
- [ ] T14 Leer el enlace o las coordenadas, y los límites del país con su fuente.
  Cumple: RF-TAL-67.
  Hecho cuando: pasan las pruebas de los enlaces largos, cortos e ilegibles, de las
  coordenadas al revés y del punto fuera del país, y el dato nombra su fuente.
- [ ] T15 Las rutas y los contratos: pedir la zona, el lugar al guardar, la zona en
  la ficha pública y cómo llegar en la entrevista. Necesita: T11, T12, T14.
  Cumple: RF-TAL-67, RF-TAL-07, RF-TAL-18.
  Hecho cuando: pasa la prueba de que nada público trae el punto, la dirección, la
  referencia ni la distancia, y la lista tampoco la zona.
- [ ] T16 `/revision-adversaria` de la solicitud 2, sus carreras en PostgreSQL y
  los documentos. Necesita: T13, T15. Cumple: RF-TAL-67, RF-TAL-16, RNF-PRI-06.
  Hecho cuando: no quedan hallazgos abiertos y `pnpm verificar` pasa.

## Solicitud 3: el equipo revisa el local que cambia

- [ ] T17 La marca del equipo guarda la huella del punto y la referencia, y el caso
  del primer aviso los muestra. La huella nueva se vacía al olvidar.
  Necesita: T16. Cumple: RF-TAL-14, RF-TAL-67, RF-TAL-16, RNF-PRI-06.
  Hecho cuando: pasan la prueba de que cambiar el punto lo vuelve a dejar sin
  revisar, sin quitar la revisión de la dirección, y la de olvidar.
- [ ] T18 El caso «Cambió su local»: entrar, leer y resolver, con la lectura
  anotada, su motivo, su dueño en `destinos.ts` y su olvido. Necesita: T17.
  Cumple: RF-TAL-06, RF-TAL-25, RF-TAL-14, RF-TAL-16, RNF-PRI-06.
  Hecho cuando: pasan las pruebas de un solo caso por local, del local sumado, de
  no aprobar lo que no se leyó, de que un RUC de persona no entra y de olvidar.
- [ ] T19 Sus rutas y su pantalla en la cola. Necesita: T18.
  Cumple: RF-TAL-06, RF-TAL-25, EX-18.
  Hecho cuando: la prueba de navegador abre el caso, lo aprueba, y la primera
  entrevista vuelve a poder ser en el local.
- [ ] T20 `/revision-adversaria` de la solicitud 3 y el visto bueno de FA.
  Necesita: T19. Cumple: RF-TAL-06, RF-TAL-25.
  Hecho cuando: no quedan hallazgos abiertos, `pnpm verificar` pasa y la solicitud
  dice que FA aprobó la pantalla.

## Solicitud 4: Mi negocio

- [ ] T21 El dibujo de la zona en el catálogo, con y sin pin. Necesita: T16.
  Cumple: RF-TAL-67, EX-08, EX-18.
  Hecho cuando: pasan sus historias en claro y en oscuro, y un lector de pantalla
  dice los metros y que las calles son de adorno.
- [ ] T22 La pieza para elegir el distrito de la lista. Cumple: RF-TAL-32.
  Hecho cuando: pasa la prueba de buscar, elegir y de la lista que no carga.
- [ ] T23 «Su local» y «La zona que ve el público», con un solo «Guardar cambios».
  Necesita: T20, T21, T22. Cumple: RF-TAL-67, RF-TAL-54, EX-08, EX-10.
  Hecho cuando: la prueba de navegador pega una ubicación, ve la zona, guarda, y un
  error del local deja lo escrito; antes de guardar una dirección nueva dice
  cuántos avisos y postulantes la verán, y después, cómo va su revisión.
- [ ] T24 Varios locales: elegir cuál, sumar otro, y «Su equipo» enlaza aquí.
  Necesita: T23. Cumple: RF-TAL-32, RF-TAL-67, EX-22.
  Hecho cuando: pasa la prueba de dos locales, cada uno con su zona, la de pasar
  de uno a otro con cambios sin guardar, y la de que la aplicación ya no suma un
  local por la puerta de antes.
- [ ] T25 La solo lectura, «Qué ve cada persona» y la maqueta al día.
  Necesita: T24. Cumple: RF-TAL-18, RF-TAL-54, EX-08.
  Hecho cuando: el encargado no encuentra cómo cambiar nada y la maqueta dice lo
  mismo que producción.
- [ ] T26 `/revision-adversaria` y el visto bueno de FA, lado a lado con la maqueta
  a 1440 y a 375 px. Necesita: T25. Cumple: EX-08, EX-10, EX-18.
  Hecho cuando: no quedan hallazgos abiertos, `pnpm verificar` pasa y la solicitud
  dice que FA aprobó la pantalla.

## Solicitud 5: quien busca trabajo

- [ ] T27 «Dónde queda» en la página del aviso. Necesita: T26.
  Cumple: RF-TAL-67, RF-TAL-04, RF-TAL-07.
  Hecho cuando: la prueba de navegador ve el mismo círculo que el negocio, sin pin,
  dibujarlo no le pide nada a otra empresa, y una casa y un local sin ubicación
  dicen lo suyo.
- [ ] T28 El distrito de antes en la postulación, y la referencia y el punto en la
  entrevista aceptada. Necesita: T26. Cumple: RF-TAL-32, RF-TAL-11, RF-TAL-67.
  Hecho cuando: la prueba de navegador lee el antes y el ahora, y al cancelar deja
  de ver el punto.
- [ ] T29 La maqueta, los documentos, la prueba con una persona que nunca usó
  Talento, `/revision-adversaria` y el visto bueno de FA. Necesita: T27, T28.
  Cumple: RF-TAL-67, EX-08.
  Hecho cuando: no quedan hallazgos abiertos, `pnpm verificar` pasa, y la solicitud
  dice qué entendió esa persona y que FA aprobó las pantallas.
