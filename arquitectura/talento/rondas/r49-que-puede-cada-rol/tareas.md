# Tareas de R49 Qué puede cada rol se cambia desde el panel

Autor: FA
Fecha: 2026-12-23

Van en cinco solicitudes de código, en este orden. Cada tarea empieza por su
prueba, que falla.

## Solicitud 1: la base

No espera a ninguna otra ronda y no cambia lo que ve nadie.

- [ ] T1 La tabla de las partes suma sellos sin quién y permiso para que las puertas
  de `identidad` la escriban, con el disparador que lo niega todo. Cumple:
  RF-TAL-57, RF-TAL-25. Hecho cuando: con una cuenta abierta nadie cambia una parte,
  en las dos bases, y pasa `sellos-de-control.test.ts`.
- [ ] T2 El catálogo de permisos y casillas, y las partes `ver_equipo`, `configurar` y
  `mover_permisos`, con el freno de los roles que se dan por pedido. Necesita: T1. Cumple:
  RF-TAL-57, RF-TAL-25. Hecho cuando: pasan «cada rol puede lo mismo que ayer», «ningún
  rol tiene mover_permisos» y «no se dan a un rol por pedido», y el verificador no da
  faltas en las listas de las dos bases.
- [ ] T3 «Ver los negocios» aparte, en la base y en su ruta. Necesita: T2. Cumple:
  RF-TAL-57, RF-TAL-25. Hecho cuando: sin ese permiso no se recibe la lista, y un caso
  de la cola se abre igual con los datos de su negocio. Si R50 ya se unió, la parte
  lleva su fila en `control.entrada_sin_codigo` y la lista se abre con Google, como antes.
- [ ] T4 El disparador deja mover solo las casillas que el catálogo permite, con pantalla y
  de un rol de Talento. Necesita: T2, T3. Cumple: RF-TAL-57. Hecho cuando: pasa
  `permisos-fijos`, casilla por casilla, escribiendo directo en la base.
- [ ] T5 La revisión adversaria de la solicitud 1. Necesita: T4. Cumple: RF-TAL-57. Hecho
  cuando: cada hallazgo que se reproduce tiene su prueba y su arreglo.

## Solicitud 2: el historial, las puertas y las rutas

Espera las solicitudes 1 y 2 de R44: su historial, su función que revisa el código de
la app y sus archivos de rutas y de contrato.

- [ ] T6 El historial de R44 admite el cambio de un rol. Necesita: T2. Cumple:
  RF-TAL-57. Hecho cuando: guarda el rol y el permiso, y a los 2 años pierde el quién.
- [ ] T7 Leer la tabla, con la versión de cada casilla y cuántas personas tiene cada
  rol. Necesita: T4. Cumple: RF-TAL-57. Hecho cuando: solo la recibe quien tiene
  `configurar`, y cada casilla que no se mueve dice por qué.
- [ ] T8 Ver a los compañeros, por cursor. Necesita: T2. Cumple: RF-TAL-57, RF-TAL-52.
  Hecho cuando: la respuesta trae tres campos exactos y ningún correo.
- [ ] T9 Quitar un permiso, con su versión. Necesita: T6, T7. Cumple: RF-TAL-57. Hecho
  cuando: vale desde el pedido siguiente, y con una versión vieja responde cómo quedó.
- [ ] T10 Dar un permiso, con la función del código, y sumar la puerta a la lista de las
  que dan acceso. Necesita: T9. Cumple: RF-TAL-57. Hecho cuando: sin código, con uno usado o
  con la app en espera no se da, y la prueba que recorre esas puertas la encuentra.
- [ ] T11 Repetir el mismo pedido, y quitar y volver a dar en el mismo instante. Necesita:
  T10. Cumple: RF-TAL-57. Hecho cuando: repetirlo anota un solo cambio, aunque el código ya
  se haya usado, y el mismo instante no falla.
- [ ] T12 La carrera: dos personas sobre la misma casilla. Necesita: T11. Cumple:
  RF-TAL-57. Hecho cuando: cien vueltas dejan siempre una sola situación.
- [ ] T13 Los contratos y las tres rutas, y el cambio de un rol en la ruta del historial.
  Necesita: T8, T11. Cumple: RF-TAL-57, EX-04. Hecho cuando: quien no tiene la parte recibe
  404, y cada error lleva la clave de su texto.
- [ ] T14 La página `identidad.md` y la revisión adversaria de la solicitud 2. Necesita:
  T12, T13. Cumple: RF-TAL-57. Hecho cuando: no queda un hallazgo sin su prueba.

## Solicitud 3: las pantallas

Espera la solicitud 3 de R44, que trae `/equipo/personas`, su historial y su fila del menú.

- [ ] T15 La maqueta de «Configuración» y de «Ver el equipo». Cumple: RF-TAL-57. Hecho
  cuando: la persona la vio en el celular y en la computadora.
- [ ] T16 `Casilla` admite su etiqueta oculta. Cumple: RNF-USA-01. Hecho cuando: su
  historia pasa axe, en claro y en oscuro.
- [ ] T17 `/equipo/configuracion`, para mirar: la tabla, sus textos y por qué no se
  cambia. Necesita: T13, T15, T16. Cumple: RF-TAL-57, RNF-USA-01, EX-04. Hecho cuando:
  quien administra la ve y quien revisa no, ni en el menú.
- [ ] T18 Marcar y desmarcar: a cuántas personas alcanza, el código, la app en espera y cómo
  quedó. Necesita: T17. Cumple: RF-TAL-57, EX-04. Hecho cuando: con el permiso encendido solo
  en la prueba, sin conexión la casilla vuelve a lo guardado.
- [ ] T19 El historial de R44 muestra el cambio de un rol, sin persona. Necesita: T13.
  Cumple: RF-TAL-57. Hecho cuando: quien administra lee quién, qué rol, qué permiso y cuándo.
- [ ] T20 El menú del equipo sale de cualquier parte del rol, y quien perdió una lee que
  su rol ya no la incluye. Necesita: T13. Cumple: RF-TAL-57, EX-04. Hecho cuando: quien solo
  ve cifras y el equipo llega a lo suyo, sin la cola.
- [ ] T21 `/equipo/personas` para quien solo ve el equipo. Necesita: T13, T15. Cumple:
  RF-TAL-57, RF-TAL-52. Hecho cuando: ve el nombre, el rol y la última vez, y ningún
  botón.
- [ ] T22 La accesibilidad y `revisor-de-pantallas`. Necesita: T18, T19, T20, T21. Cumple:
  RF-TAL-57, RNF-USA-01. Hecho cuando: axe pasa a 375 y a 1280 px, en claro y en oscuro.

## Solicitud 4: encender

Espera las solicitudes 1 a 5 de «Estrenar el segundo paso» en `main`, y que R44 haya
nombrado a quien administra.

- [ ] T23 Encender: `mover_permisos` a quien administra, y desde cuándo existe cada
  pantalla. Necesita: T22. Cumple: RF-TAL-57. Hecho cuando: Marta da y quita un permiso, y
  Lucía lo nota en su pedido siguiente.
- [ ] T24 La revisión adversaria del recorrido entero. Necesita: T23. Cumple: RF-TAL-57.
  Hecho cuando: no queda un hallazgo sin su prueba.

## Solicitud 5: restaurar una copia

Espera la lista de accesos retirados de R21. Si R21 llega después, la hace R21.

- [ ] T25 Un permiso quitado sobrevive a una restauración. Necesita: T9. Cumple:
  RF-TAL-57, RF-TAL-16. Hecho cuando: un permiso quitado después de la copia sigue quitado
  antes de que alguien pueda entrar.
