# R53 Una cuenta para cada lado: las tareas

Autor: FA
Fecha: 2026-12-29

Van en seis solicitudes: la regla apagada (T1 a T9), la maqueta (T10), dejar un negocio (T11 a
T13), las pantallas (T14 a T20), el encendido (T21) y la limpieza (T22). Las pantallas esperan a
la 806 y a la 810; el encendido, a que Talento esté abierto.

- [x] T1 Saber si una cuenta trabaja en un negocio y si es la dueña principal de alguno, con su
  índice. Cumple: RF-TAL-60.
  Hecho cuando: pasan en `una-cuenta-por-lado.test.ts` «activa y suspendida cuentan; de baja, no»
  y «la principal se reconoce sin ningún negocio abierto, y quien aceptó una invitación no lo es». (hecha por FA, 2026-12-30)
- [x] T2 El plazo, el interruptor en 0 y la columna `se_borra_en`, con su línea en el inventario de
  datos personales. Cumple: RF-TAL-60, RF-TAL-20.
  Hecho cuando: pasa «con la regla apagada, nada cambia» y las pruebas del esquema y del inventario. (hecha por FA, 2026-12-30)
- [x] T3 Postular y guardar el perfil miran el lado. Necesita: T1, T2. Cumple: RF-TAL-60, RF-TAL-08.
  Hecho cuando: pasa «ni la dueña, ni el encargado, ni quien está suspendido postulan o guardan
  perfil» y «quien ya tenía las dos cosas responde lo suyo y no postula a otra», y repetir una
  postulación ya hecha responde lo mismo. (hecha por FA, 2026-12-30)
- [x] T4 Registrar un negocio mira el lado. Necesita: T1, T2. Cumple: RF-TAL-60, RF-TAL-02.
  Hecho cuando: pasan «con perfil o una postulación no nace nada», «sin nada, nace», «olvidada,
  nace con el mismo correo», «un RUC tomado y uno libre responden lo mismo», «un integrante con perfil
  guardado, no; una dueña, sí» y «el disparador corre después de la copia». (hecha por FA, 2026-12-30)
- [x] T5 Aceptar una invitación retira lo de otros negocios. Necesita: T4. Cumple: RF-TAL-60, RF-TAL-18, RF-TAL-09.
  Hecho cuando: pasan «se retiran las otras y la de ese negocio queda», «si falla, no se retira
  nada», «repetirlo da lo mismo» y «quien ya estaba del lado del negocio no pierde ninguna». (hecha por FA, 2026-12-30)
- [x] T6 Leer qué se retira antes de aceptar, y rechazar si cambió. Necesita: T5. Cumple: RF-TAL-60, EX-04.
  Hecho cuando: pasa «aceptar sin haber leído lo que se retira se rechaza», también si cambió
  mientras se aceptaba, y la web de hoy muestra
  ese error con palabras. (hecha por FA, 2026-12-30)
- [x] T7 Leer el aviso escribe la fecha, y el trabajo borra el perfil. Necesita: T1, T2. Cumple: RF-TAL-60, RF-TAL-20.
  Hecho cuando: pasan «se borra pasado el plazo desde que lo leyó» y «sin leerlo, con algo en curso
  o si es de un integrante, no» y «Para la próxima no está en curso y Me interesa sí», y olvidar y borrar vacían con la misma función. (hecha por FA, 2026-12-30)
- [x] T8 Las rutas, los errores y sus textos. Necesita: T3, T4, T6, T7. Cumple: RF-TAL-60, EX-02, EX-04.
  Hecho cuando: pasa la prueba de cada ruta con sus errores, y «ninguna ruta del negocio dice que
  alguien de su equipo tiene perfil». (hecha por FA, 2026-12-30)
- [x] T9 Dos a la vez, y restaurar una copia. Necesita: T5, T7. Cumple: RF-TAL-60, RF-TAL-16.
  Hecho cuando: pasan las carreras de postular y aceptar, guardar el perfil y registrar, suspender y
  aceptar, borrar el perfil y guardarlo, y «al restaurar, ninguna cuenta queda con las dos cosas». (hecha por FA, 2026-12-30)
- [x] T10 La maqueta de lo nuevo: «use otro correo», lo que se retira al aceptar, y Mi cuenta con la
  fecha del borrado y «Dejar este negocio». Cumple: RF-TAL-60, EX-22.
  Hecho cuando: FA la vio y la aprobó, antes de cualquier pantalla. (hecha por FA, 2026-12-30)
- [x] T11 La base para dejar un negocio. Necesita: T1. Cumple: RF-TAL-60, RF-TAL-18.
  Hecho cuando: pasan «queda de baja, activo o suspendido», «la dueña principal no puede»,
  «repetirlo da lo mismo», «un pedido atrasado no saca a quien volvió», «de baja del único negocio
  vuelve su perfil; con dos, no» y la carrera de dejar y aceptar. (hecha por FA, 2026-12-31)
- [x] T12 Las rutas para ver dónde trabaja y dejarlo. Necesita: T11. Cumple: RF-TAL-60, RF-TAL-18.
  Hecho cuando: pasan sus pruebas: 404 si nunca estuvo en ese negocio, 403 si es la principal, y la sesión ya no abre
  ese negocio. (hecha por FA, 2026-12-31)
- [x] T13 «Dejar este negocio» en Mi cuenta, con su pregunta. Necesita: T10, T12. Cumple: RF-TAL-60, EX-02, EX-22.
  Hecho cuando: en el navegador un integrante lo deja y el negocio lo ve de baja en Su equipo; la
  dueña principal no ve la fila. A 375 px y en computadora, en claro y en oscuro. (hecha por FA, 2026-12-31)
- [ ] T14 Talento pide a Google que muestre la lista de cuentas. Cumple: RF-TAL-60.
  Hecho cuando: pasa la prueba de la dirección que se le pide a Google, y FA entró con otro correo
  desde el mismo navegador.
- [ ] T15 «Use otro correo» en el aviso y en Mi perfil, y vuelve al mismo aviso. Necesita: T8, T10, T14. Cumple: RF-TAL-60, RF-TAL-08, EX-02, EX-04.
  Hecho cuando: en el navegador la dueña toca «Quiero postular», entra con otra cuenta y termina en
  el mismo aviso, con Google y con el código.
- [ ] T16 «Use otro correo» antes del registro del negocio, y vuelve al registro. Necesita: T15. Cumple: RF-TAL-60, RF-TAL-02, EX-22.
  Hecho cuando: quien tiene perfil lo lee sin ver el formulario, y quien no tiene nada registra como hoy.
- [ ] T17 La invitación dice qué se retira. Necesita: T8, T10. Cumple: RF-TAL-60, RF-TAL-18, EX-02.
  Hecho cuando: en el navegador se lee antes de aceptar, no aceptar no cambia nada, y si cambió lo
  vuelve a mostrar.
- [ ] T18 Mi cuenta con las postulaciones en curso y la fecha del borrado, y Mi perfil sin cambiar. Necesita: T8, T10. Cumple: RF-TAL-60, EX-22.
  Hecho cuando: la fila sale solo si hay alguna en curso y dice si algo espera su respuesta, la fecha es la que guardó la base, y el
  perfil se lee sin botones para cambiarlo.
- [ ] T19 Con la regla encendida, el menú sale del lado de la cuenta y no hay fila provisional; apagada, como hoy. Necesita: T15, T18. Cumple: RF-TAL-59, RF-TAL-60.
  Hecho cuando: pasa `menu.test.ts` en los dos casos, y con la regla encendida a quien suspenden se
  le ofrece solo Mi cuenta y Salir.
- [ ] T20 El recorrido de «Terminado cuando» con la regla encendida en la prueba, y `empleo.md` e `identidad.md` al día. Necesita: T9, T13, T16, T17, T19. Cumple: RF-TAL-60, RF-TAL-59, EX-02, EX-04, EX-22.
  Hecho cuando: pasa en el navegador a 375 px y en computadora, en claro y en oscuro.
- [ ] T21 Encender la regla, en su propia solicitud, con las pantallas ya publicadas y Talento abierto. Las pruebas que usaban una cuenta para los dos lados pasan a dos. Necesita: T20. Cumple: RF-TAL-60, RF-TAL-02, RF-TAL-08.
  Hecho cuando: con la regla encendida pasan todas, y ninguna dejó de comprobar lo que comprobaba.
- [ ] T22 La limpieza: se van el interruptor, `lado-elegido.ts`, la fila y los casos de RF-TAL-59 que la pedían. Necesita: T21. Cumple: RF-TAL-59, RF-TAL-60.
  Hecho cuando: nada nombra el interruptor ni «Buscar trabajo» en Mi cuenta, y RF-TAL-59 dice su cambio.
