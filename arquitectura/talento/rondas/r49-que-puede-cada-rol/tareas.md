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
- [ ] T2 El catálogo de permisos y las partes `ver_equipo`, `configurar` y
  `mover_permisos`. Necesita: T1. Cumple: RF-TAL-57, RF-TAL-25. Hecho cuando: pasan
  «cada rol puede lo mismo que ayer» y «ningún rol tiene mover_permisos».
- [ ] T3 «Ver los negocios» aparte, en la base y en su ruta. Necesita: T2. Cumple:
  RF-TAL-57, RF-TAL-25. Hecho cuando: sin ese permiso no se recibe la lista, y un caso
  de la cola se abre igual con los datos de su negocio.
- [ ] T4 «Preparar la base de Talento» lo dice y sigue, y mira el permiso con su fecha.
  Cumple: RF-TAL-57. Hecho cuando: con el rol sin la cola, las claves se preparan, el
  registro dice que no dio el lugar y ningún correo sale en él.
- [ ] T5 El disparador deja mover solo lo que el catálogo permite, y nunca el último
  permiso con pantalla. Necesita: T2, T3. Cumple: RF-TAL-57. Hecho cuando: pasa
  `permisos-fijos`, escribiendo directo en la base.
- [ ] T6 La revisión adversaria de la solicitud 1. Necesita: T4, T5. Cumple: RF-TAL-57.
  Hecho cuando: cada hallazgo que se reproduce tiene su prueba y su arreglo.

## Solicitud 2: el historial, las puertas y las rutas

Espera las solicitudes 1 y 2 de R44: su historial, su función que revisa el código de
la app y sus archivos de rutas y de contrato.

- [ ] T7 El historial de R44 admite el cambio de un rol. Necesita: T2. Cumple:
  RF-TAL-57. Hecho cuando: guarda el rol y el permiso, y a los 2 años pierde el quién.
- [ ] T8 Leer la tabla, con la versión de cada casilla y cuántas personas tiene cada
  rol. Necesita: T5. Cumple: RF-TAL-57. Hecho cuando: solo la recibe quien tiene
  `configurar`, y cada permiso que no se mueve dice por qué.
- [ ] T9 Ver a los compañeros, por cursor. Necesita: T2. Cumple: RF-TAL-57, RF-TAL-52.
  Hecho cuando: la respuesta trae tres campos exactos y ningún correo.
- [ ] T10 Quitar un permiso, con su versión. Necesita: T7, T8. Cumple: RF-TAL-57. Hecho
  cuando: vale desde el pedido siguiente, y con una versión vieja responde cómo quedó.
- [ ] T11 Dar un permiso, con el código, y repetir el mismo pedido. Necesita: T10.
  Cumple: RF-TAL-57. Hecho cuando: sin código no se da, repetirlo anota un solo cambio, y
  quitar y volver a dar en el mismo instante no falla.
- [ ] T12 Las dos carreras: dos personas sobre la misma casilla, y decidir un caso
  mientras se quita el permiso. Necesita: T11. Cumple: RF-TAL-57. Hecho cuando: cien
  vueltas dejan siempre una sola situación.
- [ ] T13 Los contratos y las tres rutas. Necesita: T9, T11. Cumple: RF-TAL-57, EX-04.
  Hecho cuando: quien no tiene la parte recibe 404, y cada error lleva la clave de su
  texto.
- [ ] T14 La página `identidad.md` y la revisión adversaria de la solicitud 2. Necesita:
  T12, T13. Cumple: RF-TAL-57. Hecho cuando: no queda un hallazgo sin su prueba.

## Solicitud 3: las pantallas

Espera la solicitud 3 de R44, que trae `/equipo/personas` y su fila del menú.

- [ ] T15 La maqueta de «Configuración» y de «Ver el equipo». Cumple: RF-TAL-57. Hecho
  cuando: la persona la vio en el celular y en la computadora.
- [ ] T16 `Casilla` admite su etiqueta oculta. Cumple: RNF-USA-01. Hecho cuando: su
  historia pasa axe, en claro y en oscuro.
- [ ] T17 `/equipo/configuracion`, para mirar: la tabla, sus textos y por qué no se
  cambia. Necesita: T13, T15, T16. Cumple: RF-TAL-57, RNF-USA-01, EX-04. Hecho cuando:
  quien administra la ve y quien revisa no, ni en el menú.
- [ ] T18 Marcar y desmarcar: a cuántas personas alcanza, el código y cómo quedó.
  Necesita: T17. Cumple: RF-TAL-57, EX-04. Hecho cuando: con el permiso encendido solo en
  la prueba, sin conexión la casilla vuelve a lo guardado, y el último permiso dice qué
  hacer.
- [ ] T19 El menú del equipo sale de cualquier parte del rol, y quien perdió una lee que
  su rol ya no la incluye. Necesita: T13. Cumple: RF-TAL-57, EX-04. Hecho cuando: una
  persona sin la cola llega a lo que le queda.
- [ ] T20 `/equipo/personas` para quien solo ve el equipo. Necesita: T13, T15. Cumple:
  RF-TAL-57, RF-TAL-52. Hecho cuando: ve el nombre, el rol y la última vez, y ningún
  botón.
- [ ] T21 La accesibilidad y `revisor-de-pantallas`. Necesita: T18, T19, T20. Cumple:
  RF-TAL-57, RNF-USA-01. Hecho cuando: axe pasa a 375 y a 1280 px, en claro y en oscuro.

## Solicitud 4: encender

Espera la primera entrega de «Estrenar el segundo paso» en `main`, y que R44 haya
nombrado a quien administra.

- [ ] T22 Encender: `mover_permisos` a quien administra, y desde cuándo existe cada
  pantalla. Necesita: T21. Cumple: RF-TAL-57. Hecho cuando: Marta quita y da un permiso, y
  Lucía lo nota en su pedido siguiente.
- [ ] T23 La revisión adversaria del recorrido entero. Necesita: T22. Cumple: RF-TAL-57.
  Hecho cuando: no queda un hallazgo sin su prueba.

## Solicitud 5: restaurar una copia

Espera la lista de accesos retirados de R21. Si R21 llega después, la hace R21.

- [ ] T24 Un permiso quitado sobrevive a una restauración. Necesita: T10. Cumple:
  RF-TAL-57, RF-TAL-16. Hecho cuando: un permiso quitado después de la copia sigue quitado
  antes de que alguien pueda entrar.
