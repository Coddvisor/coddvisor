# Tareas: de dónde llega cada negocio

Autor: FA
Fecha: 2026-12-12

Las tareas T1 a T6 y T18 no dependen de nadie: se prueban con dobles de las puertas
de identidad. T7, y con ella T8 a T16, T21 y T22, espera a la T7 de «Dar acceso por
invitación», que crea la parte `invitaciones`; T16 espera además a la T26 de «Entrar con
Google», que trae el aviso. T17, T19 y T20 esperan a que esté en `main` el resto del
código de «Dar acceso por invitación» (su plan ya está unido), y T19 también al de «La
web arranca» (el plan, «Lo que se construye»). (Cambio del 22-dic-2026: antes decía que
T1 a T16 no dependían de nadie.) Cada tabla entra a `TABLAS_DE_CONTROL` en la misma
tarea que la crea, para que cada commit pase la verificación.

Las migraciones van en `paquetes/base/migraciones-talento-comunidad/`, la base del
registro, y cada tabla entra a `DESTINOS` en la tarea que la crea. El plan lo dice en
«En qué base vive».

- [ ] T1 Crear el módulo `llegada`, su página `arquitectura/modulos/llegada.md` y su fila en `arquitectura/bases/05-modulos.md`, con la prueba de fronteras primero. Cumple: RF-NEG-14.
  Hecho cuando: la prueba de fronteras del monorepo acepta que `llegada` use a `nucleo` e `identidad`, y rechaza que `identidad` use a `llegada`.
- [ ] T2 Escribir en `arquitectura/bases/02-base-de-datos.md` el párrafo de BD-16 que suma las cinco tablas de llegada a la lista de control, y las dos excepciones a BD-09: la ficha sin quién en sus sellos, y el conteo con sellos solo del mes. Necesita: T1. Cumple: RNF-PRI-01.
  Hecho cuando: el párrafo nombra las cinco tablas con su porqué, y lo marca pendiente de la aprobación de un administrador.
- [ ] T3 Escribir los textos de `llegada` en `paquetes/textos/catalogo/es-PE/llegada.json`: las opciones de la pregunta, los canales y cada error. Necesita: T1. Cumple: RNF-USA-01, EX-04.
  Hecho cuando: la prueba del catálogo de textos acepta las claves.
- [ ] T4 Crear `control.canal_de_llegada` y `control.opcion_de_como_conocio`, con sus siete canales y opciones de fábrica para el Perú y su vigencia en `sembrarPeru`, el rol `coddvisor_puertas_llegada` en la versión pública de `nucleo.rol_de_puertas`, en `ROLES` y en la lista de `deriva.test.ts`, que hoy solo deja a `empleo`, la puerta `llegada.opciones_de_la_pregunta`, las dos tablas en `TABLAS_DE_CONTROL`, y el esquema `llegada` en `DESTINOS` y en la regla 6 de BD-15. Necesita: T2, T3. Cumple: RNF-CFG-01, RF-NEG-14.
  Hecho cuando: pasa «RNF-CFG-01: retirar una opción no cambia lo ya respondido; una opción de otro país no vale».
- [ ] T5 Crear `control.codigo_de_enlace`, con la forma del código y la pieza sin contacto como `check`, el disparador que no deja cambiar el código ni su canal, la puerta `llegada.registrar_codigo`, y la tabla en `TABLAS_DE_CONTROL`. Necesita: T4. Cumple: RF-NEG-14.
  Hecho cuando: pasa «RF-NEG-14: un código con correo, teléfono o nombre no se guarda, y v-12 choca con V12».
- [ ] T6 Crear `control.llegada` y `control.llegadas_por_mes`, con las situaciones `esperando`, `nacio` y `se_cerro`, las columnas `[personal]` con `STATISTICS 0`, los `check` de la ficha, la regla de que un código anotado obliga a su canal, los disparadores `llegada_solo_avanza` y `olvidado_no_cambia`, los sellos del conteo solo del mes, y las dos tablas en `TABLAS_DE_CONTROL`. Necesita: T5. Cumple: RF-NEG-14, RNF-PRI-01.
  Hecho cuando: pasan «RNF-PRI-01: las columnas de la ficha están marcadas [personal] y con STATISTICS 0» y «RF-NEG-14: un código de un canal no se anota con otro canal».
- [ ] T7 En una migración de identidad, sumar la parte `llegada` al rol del equipo, de fábrica en `administrador`, y el disparador que la deja solo en un rol que también tiene `invitaciones`. Necesita: T1. Cumple: RF-NEG-14.
  Hecho cuando: una prueba muestra que `administrador` tiene la parte, `solo_cifras` no, y que dársela a un rol sin `invitaciones` falla en la base.
- [ ] T8 Escribir las puertas `llegada.anotar_al_invitar`, `llegada.corregir_canal` y `llegada.canales_de`, contra un doble de la puerta de identidad que dice si la invitación está pendiente. La corrección se anota en `control.lectura_del_equipo`. Necesita: T6, T7. Cumple: RF-NEG-14.
  Hecho cuando: pasan «RF-NEG-14: una invitación pendiente se corrige y anota quién; una usada no» y «RF-NEG-14: canales_de pide la parte y no devuelve nada de una invitación usada, vencida o cancelada».
- [ ] T9 Escribir la puerta `llegada.anotar_nacimiento`, que pasa la ficha a `nacio` y suma en `llegadas_por_mes` en la misma transacción, contra un doble de lo que devuelve `identidad.usar_invitacion_al_sistema` (el negocio, si la cuenta ya usaba el sistema, si viene de Talento, el país y el instante), y la que pasa la ficha a `se_cerro`. Necesita: T8. Cumple: RF-NEG-14.
  Hecho cuando: pasan «el negocio nace con el canal del equipo y la respuesta de la dueña», «equipo contador y dueña internet quedan los dos», «Saltar deja nacer el negocio con lo del equipo», «un segundo negocio no pregunta y queda ya usaba», «un negocio de Talento al que se le enciende el sistema en marzo responde y cuenta en marzo», «anotar el nacimiento dos veces suma una vez» y «una invitación vencida o cancelada deja su ficha en se_cerro».
- [ ] T10 Escribir la puerta `llegada.conteos`, que devuelve lado, valor, mes y negocios, sin ids. Necesita: T9. Cumple: RF-NEG-14.
  Hecho cuando: pasa «RF-NEG-14: dos negocios por video y uno por contador en marzo dan 2 y 1, sin ids; uno nacido el 31 de marzo a las 23:30 de Lima cuenta en marzo».
- [ ] T11 Probar que la aplicación no lee las tablas de llegada, que un rol sin la parte no ve conteos, y que ninguna puerta devuelve el canal de un negocio. Necesita: T10. Cumple: RF-NEG-14.
  Hecho cuando: pasa «RF-NEG-14: la aplicación no lee las tablas de llegada; un rol sin la parte no ve conteos; ninguna puerta devuelve el canal de un negocio».
- [ ] T12 Escribir la puerta `llegada.olvidar_llegada_de`. Necesita: T9. Cumple: RF-NEG-14, RNF-PRI-01.
  Hecho cuando: pasan «RF-NEG-14: olvidar vacía el canal, el código y la respuesta, deja la ficha eliminada, y los conteos del mes no cambian» y «RF-NEG-14: después de olvidar, ningún sello de llegadas_por_mes coincide con el nacimiento de un negocio».
- [ ] T13 Probar que las fichas nacidas suman lo mismo que los conteos. Necesita: T9. Cumple: RF-NEG-14.
  Hecho cuando: pasa «RF-NEG-14: las fichas nacidas suman lo mismo que los conteos».
- [ ] T14 Escribir los contratos y las rutas `GET` y `POST /api/equipo/llegada/codigos` y `GET /api/equipo/llegada/conteos`. Necesita: T5, T10. Cumple: RF-NEG-14, EX-04.
  Hecho cuando: pasan en `aplicaciones/servidor/pruebas/llegada.test.ts` la respuesta 404 sin la parte, 422 con un código inválido y 409 con uno repetido, cada error con su clave de texto.
- [ ] T15 Escribir la ruta `PATCH /api/equipo/invitaciones/{id}/canal`. Necesita: T8. Cumple: RF-NEG-14, EX-04.
  Hecho cuando: pasan la corrección de una pendiente, 409 con una ya usada y 409 con una versión vieja.
- [ ] T16 Probar las carreras: corregir el canal mientras el negocio nace, y dos nacimientos a la vez; y escribir la línea del aviso de privacidad del sistema que nombra el canal y su finalidad. Necesita: T9, T15. Cumple: RF-NEG-14, RNF-PRI-01.
  Hecho cuando: pasa `aplicaciones/servidor/pruebas/carreras/llegada-a-la-vez.test.ts`, con un solo conteo y ningún canal cambiado después de nacer, y el aviso nombra «por qué canal llegó su negocio».
- [ ] T17 Conectar llegada con «Dar acceso»: el canal en `POST` y `GET /api/equipo/invitaciones`, `preguntarComoConocio` en `GET /api/acceso`, `comoConocio` en `POST /api/acceso/{id}/negocio`, y las llamadas a llegada en la misma transacción que invitar, cancelar, vencer (`trabajos.ts`) y nacer (el servidor que atienda esa ruta), siempre en el registro. Reemplaza los dobles por las puertas reales de identidad. Necesita: T9, T15. Cumple: RF-NEG-14.
  Hecho cuando: una prueba del servidor invita con «V12», nace el negocio con «Vi un video» y los conteos dicen 1 en los dos lados; y pasa «RF-NEG-14: todo negocio que nace por invitación, o que se enciende desde Talento, tiene su ficha nacida».
- [ ] T18 Crear el componente `TablaDeCifras` en `paquetes/ui-web/src/`, con primera columna fija y desplazamiento a lo ancho en 375 píxeles, y su historia en claro y en oscuro. Cumple: RNF-USA-01.
  Hecho cuando: el revisor de pantallas aprueba sus capturas a 375 píxeles en claro y en oscuro.
- [ ] T19 Armar la pantalla «¿Cómo conoció Coddvisor?» entre el nombre y «Su plan». Necesita: T3, T17. Cumple: RF-NEG-14, RNF-USA-01, EX-04, EX-13.
  Hecho cuando: pasan de punta a punta «cerrar la página en la pregunta no deja negocio y al volver sigue la pregunta», «Seguir sin elegir dice Elija una opción o toque Saltar» y «Saltar está a la vista y deja seguir».
- [ ] T20 Sumar el código y el canal al formulario de invitar, y su corrección en la lista de pendientes, solo para quien administra. Necesita: T17. Cumple: RF-NEG-14.
  Hecho cuando: de punta a punta, con el nombre de la prueba que nombra también RF-TAL-25, quien administra invita con «V12», ve «video» en la pendiente, lo corrige, y quien no administra no lo ve.
- [ ] T21 Armar la pantalla de la lista de códigos y su registro en el panel del equipo. Necesita: T14. Cumple: RF-NEG-14.
  Hecho cuando: de punta a punta, con el nombre de la prueba que nombra también RF-TAL-25, quien administra registra «V12» con su pieza, y «v-12» le dice que ya existe.
- [ ] T22 Armar la tabla de conteos en el panel del equipo, en tres bloques: según el equipo, según la dueña (con «Saltaron» y «Ya usaba el sistema») y por código. Necesita: T14, T18. Cumple: RF-NEG-14, RNF-USA-01.
  Hecho cuando: de punta a punta, con el nombre de la prueba que nombra también RF-TAL-25, con dos negocios por video y uno por contador en marzo, la tabla muestra 2 y 1, y ningún nombre ni correo.
