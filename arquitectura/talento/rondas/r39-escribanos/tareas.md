# Tareas de R39 Escríbanos

Autor: FA
Fecha: 2026-12-23

Tres solicitudes, en orden: S1, la base (T1 a T6); S2, el servidor (T7 a T9), y
S3, la web (T10 a T14). La S1 y la S2 no cambian nada a la vista.

- [x] T1 La tabla de los mensajes, el catálogo de asuntos y la política, con su
  dueño en `destinos.ts`, sus dos sellos y sus fotos. Primero, su prueba en
  `paquetes/base/pruebas/`. Cumple: RF-TAL-47. Hecho cuando: la base rechaza un
  mensaje fuera de largo, y las columnas personales están en
  `datos-personales.test.ts`. (hecha por FA, 2026-12-23)
- [x] T2 La puerta de enviar: asunto, largo, número de operación y tope del día.
  Necesita: T1. Cumple: RF-TAL-47. Hecho cuando: el sexto mensaje del día se
  rechaza, se libera a la medianoche de Lima, y repetir uno no gasta el tope. (hecha por FA, 2026-12-23)
- [x] T3 Las puertas del equipo: la lista, leer uno y marcarlo, con lo anotado y
  la puerta de `identidad`. Necesita: T2. Cumple: RF-TAL-47, RF-TAL-25. Hecho
  cuando: leer y marcar quedan anotados, y quien solo ve cifras no recibe nada. (hecha por FA, 2026-12-23)
- [x] T4 Olvidar a la persona vacía sus mensajes, también los pendientes.
  Necesita: T2. Cumple: RF-TAL-16, RF-TAL-47. Hecho cuando: `salida-olvidar` y
  `olvidar-ninguna-columna` envían un mensaje en su recorrido y pasan. (hecha por FA, 2026-12-23)
- [x] T5 El trabajo de cada noche vacía los respondidos y los que nadie
  respondió, cada uno con su plazo. Necesita: T3. Cumple: RF-TAL-20, RF-TAL-47.
  Hecho cuando: su prueba los vacía, deja uno reciente igual y sigue mientras
  solo queden mensajes. (hecha por FA, 2026-12-23)
- [x] T6 Las carreras y el aislamiento, en una base de verdad, y la revisión
  adversaria de la S1. Necesita: T4, T5. Cumple: RF-TAL-47, RF-TAL-25. Hecho
  cuando: dos marcas a la vez dejan una, ningún negocio ve un mensaje y cada
  hallazgo está corregido o anotado. (hecha por FA, 2026-12-23)
- [x] T7 La ruta de enviar y los asuntos en los catálogos públicos. Necesita:
  T2. Cumple: RF-TAL-47. Hecho cuando: sin haber entrado se rechaza, y pasado el
  tope responde 429 con la hora. (hecha por FA, 2026-12-23)
- [x] T8 Las rutas del equipo, y los mensajes en la lista de la cola. Necesita:
  T3, T7. Cumple: RF-TAL-47, RF-TAL-25. Hecho cuando: `panel-del-equipo` las
  recorre con cada rol y `ninguna-ruta-sin-puerta` pasa. (hecha por FA, 2026-12-23)
- [x] T9 El pedido desde otro sitio y la revisión adversaria de la S2. Necesita:
  T8. Cumple: RF-TAL-25. Hecho cuando: `pedido-de-otro-sitio` incluye las rutas
  nuevas y cada hallazgo está corregido o anotado. (hecha por FA, 2026-12-23)
- [x] T10 `AreaDeTexto` cuenta sus letras, sin que el lector de pantalla la lea
  en cada tecla. Cumple: EX-08. Hecho cuando: su prueba en el navegador ve «12 de
  1000» y axe pasa. (hecha por FA, 2026-12-23)
- [x] T11 La tarjeta «Escríbanos» en Mi cuenta, con sus textos. Necesita: T7,
  T10. Cumple: RF-TAL-47, RF-TAL-19, EX-04. Hecho cuando: pasan los casos de
  enviar, red cortada y errores junto al campo, y la prueba de peso no sube su
  techo. (hecha por FA, 2026-12-23)
- [x] T12 Los mensajes en la cola del equipo y su página. Necesita: T8. Cumple:
  RF-TAL-47, RF-TAL-25. Hecho cuando: el más antiguo sale primero, después de un
  reporte grave, un mensaje con código dentro se ve como texto y, si R50 ya abrió
  la cola sin el código de la app, la página del mensaje lo pide ahí mismo. (hecha por FA, 2026-12-23)
- [x] T13 Responder por correo y marcar, con su confirmación. Necesita: T12.
  Cumple: RF-TAL-47. Hecho cuando: sin confirmar sigue en la cola, y confirmado
  sale de ella. (hecha por FA, 2026-12-23)
- [x] T14 La maqueta al día y la revisión de pantallas, a 375 y a 1280 px, en
  claro y en oscuro. Necesita: T11, T13. Cumple: EX-08, RF-TAL-19. Hecho cuando:
  cada hallazgo está corregido o anotado con su motivo. (hecha por FA, 2026-12-23)
