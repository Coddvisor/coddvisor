# Tareas: de dónde llega cada negocio

Autor: FA
Fecha: 2026-12-12

Las tareas T1 a T15 no dependen de nadie: se prueban con dobles de las puertas
de identidad. Las tareas T16 a T21 esperan a que estén en `main` el código de
«Dar acceso por invitación», el de «La web arranca» y las solicitudes 3 y 4 de
R13 (el plan, «Lo que se construye»).

- [ ] T1 Crear el módulo `llegada`, su página `arquitectura/modulos/llegada.md` y su fila en `arquitectura/bases/05-modulos.md`, con la prueba de fronteras primero. Cumple: RF-NEG-14.
  Hecho cuando: la prueba de fronteras del monorepo acepta que `llegada` use a `nucleo` e `identidad`, y rechaza que `identidad` use a `llegada`.
- [ ] T2 Crear `control.canal_de_llegada` y `control.opcion_de_como_conocio`, con sus siete canales y opciones de fábrica para el Perú y su vigencia, y la puerta `llegada.opciones_de_la_pregunta`. Necesita: T1. Cumple: RNF-CFG-01, RF-NEG-14.
  Hecho cuando: pasa «RNF-CFG-01: retirar una opción no cambia lo ya respondido; una opción de otro país no vale».
- [ ] T3 Crear `control.codigo_de_enlace`, con la forma del código y la pieza sin contacto como `check`, el disparador que no deja cambiar el código ni su canal, y la puerta `llegada.registrar_codigo`. Necesita: T2. Cumple: RF-NEG-14.
  Hecho cuando: pasa «RF-NEG-14: un código con correo, teléfono o nombre no se guarda, y v-12 choca con V12».
- [ ] T4 Crear `control.llegada` y `control.llegadas_por_mes`, con las columnas `[personal]` y `STATISTICS 0`, los `check` de la ficha y el disparador `llegada_solo_avanza`. Necesita: T2, T3. Cumple: RF-NEG-14, RNF-PRI-01.
  Hecho cuando: pasa «RNF-PRI-01: las columnas de la ficha están marcadas [personal] y con STATISTICS 0».
- [ ] T5 Sumar la parte `llegada` al rol del equipo, de fábrica en `administrador`. Necesita: T1. Cumple: RF-NEG-14.
  Hecho cuando: una prueba muestra que `administrador` tiene la parte y `solo_cifras` no.
- [ ] T6 Escribir las puertas `llegada.anotar_al_invitar`, `llegada.corregir_canal` y `llegada.canales_de`, contra un doble de la puerta de identidad que dice si la invitación está pendiente. Necesita: T4, T5. Cumple: RF-NEG-14.
  Hecho cuando: pasa «RF-NEG-14: una invitación pendiente se corrige y anota quién; una usada no».
- [ ] T7 Escribir la puerta `llegada.anotar_nacimiento`, que pasa la ficha a «nació» y suma en `llegadas_por_mes` en la misma transacción, contra un doble de `identidad.como_nacio_el_negocio`. Necesita: T6. Cumple: RF-NEG-14.
  Hecho cuando: pasan «el negocio nace con el canal del equipo y la respuesta de la dueña», «equipo contador y dueña internet quedan los dos», «Saltar deja nacer el negocio con lo del equipo», «un segundo negocio no pregunta y queda ya usaba» y «anotar el nacimiento dos veces suma una vez».
- [ ] T8 Escribir la puerta `llegada.conteos`, que devuelve lado, valor, mes y negocios, sin ids. Necesita: T7. Cumple: RF-NEG-14.
  Hecho cuando: pasa «RF-NEG-14: dos negocios por video y uno por contador en marzo dan 2 y 1, sin ids; uno nacido el 31 de marzo a las 23:30 de Lima cuenta en marzo».
- [ ] T9 Probar que la aplicación no lee las tablas de llegada y que un rol sin la parte no ve conteos. Necesita: T8. Cumple: RF-NEG-14.
  Hecho cuando: pasa «RF-NEG-14: la aplicación no lee las tablas de llegada; un rol sin la parte no ve conteos».
- [ ] T10 Escribir la puerta `llegada.olvidar_llegada_de`. Necesita: T7. Cumple: RF-NEG-14, RNF-PRI-01.
  Hecho cuando: pasa «RF-NEG-14: olvidar vacía el canal y la respuesta, y los conteos del mes no cambian».
- [ ] T11 Sumar las cuatro tablas a `TABLAS_DE_CONTROL`, cada una con su porqué, y la prueba de que las fichas nacidas suman lo mismo que los conteos. Necesita: T7. Cumple: RF-NEG-14.
  Hecho cuando: `pnpm verificar` acepta las cuatro tablas y pasa «RF-NEG-14: las fichas nacidas suman lo mismo que los conteos».
- [ ] T12 Escribir los contratos y las rutas `GET` y `POST /api/equipo/llegada/codigos` y `GET /api/equipo/llegada/conteos`. Necesita: T3, T8. Cumple: RF-NEG-14, EX-04.
  Hecho cuando: pasan en `aplicaciones/servidor/pruebas/llegada.test.ts` la respuesta 404 sin la parte, 422 con un código inválido y 409 con uno repetido, cada error con su clave de texto.
- [ ] T13 Escribir la ruta `PATCH /api/equipo/invitaciones/{hilo}/canal`. Necesita: T6. Cumple: RF-NEG-14, EX-04.
  Hecho cuando: pasan la corrección de una pendiente, 409 con una ya usada y 409 con una versión vieja.
- [ ] T14 Probar las carreras: corregir el canal mientras el negocio nace, y dos nacimientos a la vez. Necesita: T7, T13. Cumple: RF-NEG-14.
  Hecho cuando: pasa `aplicaciones/servidor/pruebas/carreras/llegada-a-la-vez.test.ts`, con un solo conteo y ningún canal cambiado después de nacer.
- [ ] T15 Escribir los textos de `llegada` en `paquetes/textos/catalogo/es-PE/llegada.json` y la línea del aviso de privacidad del sistema que nombra el canal y su finalidad. Necesita: T2. Cumple: RNF-USA-01, RNF-PRI-01.
  Hecho cuando: la revisión de textos acepta las claves y el aviso nombra «por qué canal llegó su negocio».
- [ ] T16 Conectar llegada con «Dar acceso»: el canal al invitar, el canal de las pendientes, `preguntarComoConocio` y `comoConocio` en sus contratos, y el gancho `alNacerElNegocio` en el servidor. Reemplaza los dobles por las puertas reales de identidad. Necesita: T7, T13. Cumple: RF-NEG-14.
  Hecho cuando: una prueba del servidor invita con «V12», nace el negocio con «Vi un video» y los conteos dicen 1 en los dos lados.
- [ ] T17 Crear el componente `TablaDeCifras` en `paquetes/ui-web/src/`, con primera columna fija y desplazamiento a lo ancho en 375 píxeles, y su historia en claro y en oscuro. Cumple: RNF-USA-01.
  Hecho cuando: el revisor de pantallas aprueba sus capturas a 375 píxeles en claro y en oscuro.
- [ ] T18 Armar la pantalla «¿Cómo conoció Coddvisor?» entre el nombre y «Su plan». Necesita: T15, T16. Cumple: RF-NEG-14, RNF-USA-01, EX-04, EX-13.
  Hecho cuando: pasan de punta a punta «cerrar la página en la pregunta no deja negocio y al volver sigue la pregunta», «Seguir sin elegir dice Elija una opción o toque Saltar» y «Saltar está a la vista y deja seguir».
- [ ] T19 Sumar el código y el canal al formulario de invitar, y su corrección en la lista de pendientes, solo para quien administra. Necesita: T16. Cumple: RF-NEG-14.
  Hecho cuando: de punta a punta, quien administra invita con «V12», ve «video» en la pendiente, lo corrige, y quien no administra no lo ve.
- [ ] T20 Armar la pantalla de la lista de códigos y su registro en el panel del equipo. Necesita: T12, T15. Cumple: RF-NEG-14.
  Hecho cuando: de punta a punta, quien administra registra «V12» con su pieza, y «v-12» le dice que ya existe.
- [ ] T21 Armar la tabla de conteos en el panel del equipo, en tres bloques: según el equipo, según la dueña (con «Saltaron» y «Ya usaba el sistema») y por código. Necesita: T12, T17. Cumple: RF-NEG-14, RNF-USA-01.
  Hecho cuando: de punta a punta, con dos negocios por video y uno por contador en marzo, la tabla muestra 2 y 1, y ningún nombre ni correo.
