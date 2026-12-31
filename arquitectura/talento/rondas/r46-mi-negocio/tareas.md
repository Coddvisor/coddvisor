# R46 Mi negocio como la maqueta: las tareas

Autor: FA
Fecha: 2026-12-23

Van en tres solicitudes. Cada tarea empieza por su prueba, que falla. T1 y T2 no
se necesitan entre sí y pueden ir a la vez; T17 puede ir desde el comienzo.

## Solicitud 1: la base y el servidor

- [x] T1 La maqueta del rediseño dibuja esta «Mi negocio» (la ficha, la vista
  previa, el RUC, los locales y la tabla), el bloque «Quién es el negocio» del
  aviso y el caso del equipo, con un negocio con RUC de empresa y uno con RUC de
  persona. Salen de esa pantalla las fotos, los sellos, «Un día de trabajo» y la
  tarjeta de Coddvisor ERP. Cumple: EX-08, EX-10.
  Hecho cuando: la maqueta lo muestra a 375 px y en computadora, y
  `maqueta-y-requerimientos.test.mjs` pasa en `sistema/`. (hecha por FA, 2026-12-28)
- [x] T2 Los tres catálogos (a qué se dedica, cuántas personas y los motivos de
  la ficha), con sus textos, y los tres datos con fecha: 160 letras, 120 letras y
  180 días. Cumple: RF-TAL-54.
  Hecho cuando: pasan las pruebas de base «cada opción tiene su texto», «Otro no
  se muestra» y «los tres datos valen para todo país». (hecha por FA, 2026-12-28)
- [x] T3 `empleo.ficha_del_negocio` y `control.cambio_de_ficha`, con sus reglas,
  su destino en `destinos.ts`, en el verificador y en BD-15, y sus filas en el
  inventario de datos personales. Necesita: T2. Cumple: RF-TAL-54, RNF-PRI-06.
  Hecho cuando: pasan las pruebas de base «dos cambios pendientes no caben», «un
  rechazo lleva su motivo», «un negocio no lee la ficha de otro» y la del
  inventario. (hecha por FA, 2026-12-28)
- [x] T4 La puerta que cambia el nombre del negocio en `identidad`, que solo
  ejecuta `empleo`, con su permiso de columna en `migraciones-comun/`.
  Cumple: RF-TAL-54.
  Hecho cuando: pasan las pruebas de base «solo una puerta escribe el nombre» y
  «el servidor no la puede llamar directo», y las dos fotos cuadran. (hecha por FA, 2026-12-28)
- [x] T5 Las columnas públicas de `empleo.aviso_publicado`, su disparador al
  publicar y al volver de la pausa, y `empleo.poner_ficha_en_avisos`.
  Necesita: T3. Cumple: RF-TAL-54, RF-TAL-04, RF-TAL-07.
  Hecho cuando: pasan las pruebas de base «llega a lo visible y a lo pausado, no
  a lo cerrado», «no gasta publicación ni cambia vencimiento ni versión», «con
  RUC de persona no hay frase» y `aviso-publicado-personal.test.ts`. (hecha por FA, 2026-12-28)
- [x] T6 «El equipo ya aprobó su primer aviso» en una sola función, y
  `publicar_aviso` la usa. Un commit que ordena, sin cambiar lo que hace.
  Cumple: RF-TAL-06.
  Hecho cuando: pasan sin cambios las pruebas y las carreras de publicar, y la
  prueba «rechazado no cuenta; cerrado o retirado, sí». (hecha por FA, 2026-12-28)
- [x] T7 `empleo.mi_ficha` y `empleo.guardar_ficha`: lo de lista y el año, al
  momento; el nombre y la frase, en espera si toca. Necesita: T4, T5, T6.
  Cumple: RF-TAL-54, RF-TAL-04, RF-TAL-18.
  Hecho cuando: pasan las pruebas de base «el dato de lista se ve y la frase
  espera», «guardar otro reemplaza al anterior», «quitar la frase no espera»,
  «solo una tilde también espera», «el mismo pedido dos veces», «la segunda
  persona lee que cambió» y «con RUC de persona, el nombre no espera». (hecha por FA, 2026-12-28)
- [x] T8 `empleo.cancelar_cambio_de_ficha`. Necesita: T7. Cumple: RF-TAL-54.
  Hecho cuando: pasan las pruebas de base «cancelar vacía el texto y lo público
  no cambia» y «cancelar el de otro negocio no se puede». (hecha por FA, 2026-12-28)
- [x] T9 `empleo.leer_cambio_de_ficha` y `empleo.resolver_cambio_de_ficha`, con
  la lectura anotada. Necesita: T7. Cumple: RF-TAL-54, RF-TAL-06, RF-TAL-25.
  Hecho cuando: pasan las pruebas de base «aprobar llega a todos sus avisos a la
  vista», «no aprobar deja lo anterior, con su motivo», «si cambió, no se
  aprueba» y «sin rol o sin segundo paso, nada». (hecha por FA, 2026-12-28)
- [x] T10 El caso del primer aviso y el de un reporte muestran la frase, y
  aprobar un primer aviso dice qué nombre y qué frase se leyeron, si el negocio ya
  guardó una ficha. Necesita: T7. Cumple: RF-TAL-06, RF-TAL-17.
  Hecho cuando: pasan las pruebas de base «con la huella vieja no se aprueba» y
  «sin ficha guardada se aprueba como hoy», y las de la cola de hoy sin cambios. (hecha por FA, 2026-12-28)
- [x] T11 `empleo.vaciar_ficha`, y el trabajo que vacía lo resuelto a su plazo,
  también la huella del pedido. Necesita: T9. Cumple: RF-TAL-16, RF-TAL-20.
  Hecho cuando: pasan las pruebas de base «al vaciar no queda la frase en ningún
  sitio» y «a los 180 días el texto se va y la decisión queda». (hecha por FA, 2026-12-28)
- [x] T12 Dos a la vez, en PostgreSQL de verdad. Necesita: T9, T10.
  Cumple: RF-TAL-54, RF-TAL-08.
  Hecho cuando: pasan las carreras «dos guardan», «aprobar contra reemplazar»,
  «guardar contra aprobar el primer aviso» y «postular mientras se copia». (hecha por FA, 2026-12-28)
- [x] T13 `GET` y `PUT /api/talento/negocio/ficha` y cancelar. La regla del RUC
  de cada país dice también si es de una persona. Necesita: T8.
  Cumple: RF-TAL-54, RF-TAL-18, RF-TAL-04.
  Hecho cuando: pasan las pruebas de servidor «cada error dice su campo», «una
  frase con un teléfono no se guarda», «el encargado lee y no guarda», «dado de
  baja, 404», «cambio ajeno, 404» y «con RUC de persona, una frase se rechaza». (hecha por FA, 2026-12-28)
- [x] T14 `GET /api/negocio` entrega el RUC solo a quien administra todo el
  negocio, y la ruta de la ficha no le da el de una persona a nadie más.
  Necesita: T13. Cumple: RF-TAL-04, RF-TAL-18.
  Hecho cuando: pasa la prueba de servidor «el encargado y el vendedor no reciben
  el RUC de una persona por ninguna ruta, tampoco sin consultar». (hecha por FA, 2026-12-28)
- [x] T15 Las rutas del equipo, `cambiosDeFicha` en la cola, `negocio` en la
  ficha pública y las dos listas en los catálogos. Necesita: T9, T10, T13.
  Cumple: RF-TAL-54, RF-TAL-07, RF-TAL-25.
  Hecho cuando: pasan las pruebas de servidor «la ficha pública trae lo aprobado
  y nunca lo que espera», «el nombre en espera no sale en la invitación, en la
  lista de negocios ni en otro caso», «la lista pública responde lo mismo» y «sin
  segundo paso, 404». (hecha por FA, 2026-12-28)
- [x] T16 `/revision-adversaria` de esta solicitud, con `revisor-de-base` y
  `revisor-privacidad`; «Lo que se decidió en R46» en `empleo.md` e
  `identidad.md`; el candado y las dos fotos. Necesita: T1, T11, T12, T14, T15.
  Cumple: RF-TAL-54, RNF-PRI-06.
  Hecho cuando: no quedan hallazgos abiertos y `pnpm verificar` y
  `npm run verificar` pasan. (hecha por FA, 2026-12-28)

## Solicitud 2: las pantallas

- [x] T17 El área de texto dice las letras que quedan, y las iniciales de un
  negocio van en un cuadro. Cumple: EX-08, EX-18.
  Hecho cuando: pasan las pruebas de `ui-web` «las letras que quedan se leen sin
  interrumpir a quien escribe» y «las iniciales de un negocio van en su cuadro». (hecha por FA, 2026-12-29)
- [x] T18 «Quién es el negocio», una sola pieza, en el aviso abierto y en el que
  va al lado de la lista. Necesita: T16, T17. Cumple: RF-TAL-54, RF-TAL-04,
  RF-TAL-07.
  Hecho cuando: pasan las pruebas de navegador «con todo lleno», «sin nada se ve
  como hoy» y «con RUC de persona no hay nombre ni frase». (hecha por FA, 2026-12-29)
- [x] T19 El caso «Cambió su nombre o su frase» en la cola y su página, y el
  primer aviso y el reporte con la frase. Aprobar un primer aviso manda la huella.
  Necesita: T16. Cumple: RF-TAL-54, RF-TAL-06, RF-TAL-17, RF-TAL-25.
  Hecho cuando: pasan las pruebas de navegador «lee lo de antes y lo nuevo y
  aprueba», «no aprueba con su motivo» y «si cambió, lo vuelve a leer». (hecha por FA, 2026-12-29)
- [x] T20 «Mi negocio»: la ficha con su vista previa y «Guardar cambios», para
  quien administra; los demás la ven sin cambiarla. Necesita: T18.
  Cumple: RF-TAL-54, RF-TAL-18, EX-08, EX-10.
  Hecho cuando: pasan las pruebas de navegador «la vista previa cambia al
  escribir», «cada error sale junto a su campo», «el encargado no tiene cómo
  cambiarla», «la segunda persona lee que cambió y conserva lo escrito» y «si no
  llega, no muestra un formulario vacío». (hecha por FA, 2026-12-29)
- [x] T21 Lo que está en espera: qué ve hoy el público, «Cancelar el cambio» y el
  motivo si no se aprobó. Necesita: T19, T20. Cumple: RF-TAL-54, RF-TAL-06.
  Hecho cuando: pasa la prueba de navegador de punta a punta «cambia el nombre y
  elige Ferretería; el aviso muestra solo lo segundo; el equipo aprueba y se ve el
  nombre», y la de cancelar. (hecha por FA, 2026-12-29)
- [x] T22 Su RUC con su situación y «Corregir mi RUC», sus locales con el enlace
  a donde se suman, y la tabla «Qué ve cada persona, y cuándo». Necesita: T20.
  Cumple: RF-TAL-02, RF-TAL-04, RF-TAL-54.
  Hecho cuando: pasan las pruebas de navegador «corregir el RUC sale solo a quien
  puede y vuelve a Mi negocio», «el encargado de una persona no ve el número» y
  «cada situación del RUC dice qué hacer». (hecha por FA, 2026-12-29)
- [x] T23 «Mi negocio» en el menú de la cuenta, del lado del negocio, y la
  tarjeta de Mi cuenta con su fila y su botón a los avisos. La ruta nueva dice
  quién la mira. Necesita: T20, T22. Cumple: EX-22, RF-TAL-54.
  Hecho cuando: pasan `menu.test.ts`, `rutas-por-quien.test.ts`, `cuenta.e2e.ts` y
  la prueba «se llama igual en el menú, en el título y en Mi cuenta». (hecha por FA, 2026-12-29)
- [x] T24 La vista previa y el aviso, letra por letra, y los datos al límite: 120
  letras de nombre y 160 de frase, a 375 px y en computadora, en claro y en
  oscuro. Y el peso, antes y después. Necesita: T19, T21, T23.
  Cumple: RF-TAL-54, EX-08, EX-10, EX-18.
  Hecho cuando: pasan la prueba «dicen lo mismo», `datos-al-limite.e2e.ts` y
  `peso.e2e.ts`, y `revisor-de-pantallas` no deja hallazgos abiertos. (hecha por FA, 2026-12-29)
- [ ] T25 El nombre que lee quien postuló antes y después del cambio. Antes: R26
  unida; si no lo está, esta tarea pasa a R26 y aquí se dice. Necesita: T16.
  Cumple: RF-TAL-09.
  Hecho cuando: pasa la prueba de servidor «cada quien lee el nombre del día en
  que postuló».
- [ ] T26 `/revision-adversaria` de esta solicitud, los documentos de los módulos
  al día y la prueba con una persona que nunca usó Talento. Necesita: T24, T25.
  Cumple: RF-TAL-54.
  Hecho cuando: no quedan hallazgos abiertos, `pnpm verificar` y
  `npm run verificar` pasan, y la solicitud dice si esa persona entendió que su
  nombre nuevo todavía no se veía.

## Solicitud 3: uno de sus avisos, en la lista

- [x] T27 «Uno de sus avisos, en la lista», al final de lo que va al lado: el último
  aviso a la vista, con la tarjeta de la lista, como muestra. Necesita: T22.
  Cumple: RF-TAL-54, RF-TAL-07, RF-TAL-18, EX-08.
  Hecho cuando: pasan las pruebas de navegador «sale igual que en la lista, sin
  enlace y sin el nombre del negocio», «un borrador o un pausado más nuevo no lo
  reemplaza», «sin ninguno a la vista, el bloque no está», «el vendedor no ve el
  bloque» y «si la lista no llega, la página abre igual». (hecha por FA, 2026-12-30)
- [ ] T28 El visto bueno de FA a la pantalla, al lado de la maqueta, y lo decidido
  en `arquitectura/modulos/empleo.md`. Necesita: T27. Cumple: EX-08, EX-10, EX-18.
  Hecho cuando: `revisor-de-pantallas` no deja hallazgos abiertos a 375 px y en
  computadora, en claro y en oscuro, `peso.e2e.ts` pasa y la solicitud dice que FA
  aprobó la pantalla.
