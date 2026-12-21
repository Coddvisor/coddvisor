# R19 El aviso que viaja: las tareas

Autor: FA
Fecha: 2026-12-16

Primera entrega, T1 a T13: la dirección y la vista previa. Segunda, T14 a T24:
el cartel. Cada una abre su propia solicitud.

## Primera entrega: el enlace

- [x] T1 La prueba que falla de lo que puede viajar: celular junto y separado,
  documento, correo y enlace no pasan; un horario y un número corto sí.
  Cumple: RF-TAL-31.
  Hecho cuando: la prueba de base falla porque `empleo.puede_viajar` no existe. (hecha por FA, 2026-12-16)
- [x] T2 La prueba que falla de la dirección: nace al publicar, no cambia al
  cerrar, corregir y volver a publicar, y lo ya publicado la recibe sin mover
  `actualizado_en`. Cumple: RF-TAL-31.
  Hecho cuando: la prueba de base falla porque no hay dirección. (hecha por FA, 2026-12-16)
- [x] T3 La migración con `empleo.direccion_de_aviso`, `empleo.puede_viajar`,
  el disparador y el llenado de lo ya publicado. Necesita: T1, T2.
  Cumple: RF-TAL-31.
  Hecho cuando: T1, T2 y las pruebas de datos personales de la base pasan. (hecha por FA, 2026-12-16)
- [x] T4 La prueba que falla de la cabecera: trae puesto, sueldos, distrito e
  imagen y no nombre ni tareas; con puesto que no viaja sale el oficio; escapa
  el texto libre; cerrado, vencido, pausado, retirado e inexistente responden
  igual. Necesita: T3. Cumple: RF-TAL-31.
  Hecho cuando: la prueba del servidor falla porque la ruta no existe. (hecha por FA, 2026-12-16)
- [x] T5 La ruta de cabeceras, con sus textos en el catálogo. Necesita: T4.
  Cumple: RF-TAL-31.
  Hecho cuando: T4 pasa. (hecha por FA, 2026-12-16)
- [x] T6 La ficha acepta la dirección, y la lista, la ficha y el aviso la
  devuelven, con su prueba primero. Necesita: T3. Cumple: RF-TAL-31.
  Hecho cuando: la ficha se abre por la dirección y por el identificador de
  antes, y las pruebas de hoy siguen pasando. (hecha por FA, 2026-12-16)
- [x] T7 La prueba que falla de la puerta: pega una vez, conserva sus
  encabezados y `noindex`, responde 404 sin datos, guarda 60 segundos,
  aguanta la función caída y no cambia el panel. Necesita: T5.
  Cumple: RF-TAL-31.
  Hecho cuando: la prueba de la puerta falla porque sirve la página vacía. (hecha por FA, 2026-12-16)
- [x] T8 La puerta pega la cabecera y lleva la dirección de antes a la nueva,
  conservando `?de=`. Necesita: T7. Cumple: RF-TAL-31.
  Hecho cuando: T7, el contrato de `repartidor-de-talento.test.ts` y
  `npm run verificar` pasan. (hecha por FA, 2026-12-16)
- [x] T9 Las dos marcas en el `index.html` y la imagen de la marca con nombre
  fijo, con la prueba sobre lo construido primero. Necesita: T8.
  Cumple: RF-TAL-31.
  Hecho cuando: lo construido conserva las marcas, y la imagen pesa menos de
  600 KB y mide 300 px o más de ancho. (hecha por FA, 2026-12-16)
- [x] T10 La pantalla `/aviso/$direccion`, los enlaces de la lista y
  `/trabajos/$id` hacia ella, con su prueba de punta a punta primero.
  Necesita: T6. Cumple: RF-TAL-31.
  Hecho cuando: la prueba pasa y el peso de las páginas sin cuenta no sube. (hecha por FA, 2026-12-16)
- [x] T11 El contador cuenta `/aviso/` como «aviso», con su prueba primero.
  Necesita: T10. Cumple: RF-TAL-31.
  Hecho cuando: `contador.test.ts` pasa con la dirección nueva. (hecha por FA, 2026-12-16)
- [x] T12 «La dirección» y «La puerta» en `arquitectura/modulos/empleo.md`, y
  la comprobación del flujo de publicación: `/aviso/no-existe` responde 404
  con `noindex`. Necesita: T8. Cumple: RF-TAL-31.
  Hecho cuando: la prueba del flujo de Talento pasa con esa comprobación. (hecha por FA, 2026-12-16)
- [x] T13 `/revision-adversaria` y `/validar` de la primera entrega.
  Necesita: T9, T11, T12. Cumple: RF-TAL-31.
  Hecho cuando: cada hallazgo confirmado está corregido y la solicitud está
  abierta. (hecha por FA, 2026-12-18)

## Segunda entrega: el cartel

- [x] T14 La maqueta: sin la casilla del sueldo, con la dirección `/aviso/`, el
  resguardo, el aviso de la casa y las frases del pie. Cumple: RF-TAL-31.
  Hecho cuando: las pruebas de la maqueta pasan y el cartel muestra eso. (hecha por FA, 2026-12-21)
- [ ] T15 La prueba que falla de quién puede ver el cartel: con permiso sí;
  sin permiso, de otro negocio o fuera de la vista no; con RUC de persona
  natural sin nombre. Necesita: T13. Cumple: RF-TAL-31.
  Hecho cuando: falla porque no hay cartel.
- [ ] T16 La migración con `empleo.cartel`. Necesita: T15. Cumple: RF-TAL-31.
  Hecho cuando: la parte de base de T15 pasa.
- [ ] T17 La ruta privada del cartel y los tamaños de papel en el formato del
  país. Necesita: T16. Cumple: RF-TAL-31.
  Hecho cuando: T15 pasa entera.
- [x] T18 El componente `CodigoQR` con `qrcode-generator`, con su prueba
  primero. Cumple: RF-TAL-31.
  Hecho cuando: un decodificador de desarrollo lee la dirección que se le dio. (hecha por FA, 2026-12-21)
- [x] T19 El componente `Cartel`, con su historia: un diseño que escala a A4 y
  A5 y deja fuera el marco al imprimir. Necesita: T18. Cumple: RF-TAL-31.
  Hecho cuando: su prueba de impresión sale en una sola hoja en los dos. (hecha por FA, 2026-12-21)
- [ ] T20 La pantalla del cartel, cargada aparte, con el aviso de la casa antes
  de imprimir; su prueba de punta a punta primero. Necesita: T17, T19.
  Cumple: RF-TAL-31.
  Hecho cuando: se ven código, dirección, cada sueldo y las frases del pie; el
  código lleva `?de=cartel`, y la visita cuenta como del cartel.
  Ojo: el cartel y el código se importan de `@coddvisor/ui-web/para-imprimir`,
  no del catálogo. `qrcode-generator` trae escrita una dirección `data:` de
  imagen que nunca se usa, y la prueba de RF-TAL-19
  (`imagenes-a-la-vista.test.ts`) la va a ver en el trozo de esta pantalla.
  Esta tarea decide, a la vista, cómo distingue esa prueba una imagen metida
  de verdad de una cadena muerta de una librería, sin apagarla.
- [ ] T21 «El cartel para su puerta» y «Compartir el enlace» en el aviso
  publicado, con su prueba primero. Necesita: T20. Cumple: RF-TAL-31.
  Hecho cuando: desde el aviso se abre el cartel y se comparte o copia el
  enlace.
- [ ] T22 Capturas a 375 píxeles en claro y oscuro, el peso de las páginas sin
  cuenta y `revisor-de-pantallas`. Necesita: T21. Cumple: RF-TAL-31.
  Hecho cuando: no quedan hallazgos y el peso no sube.
- [ ] T23 Imprimir en un Android y en un iPhone, también desde el navegador de
  un chat, y ver la vista previa en un chat con la web publicada.
  Necesita: T21. Cumple: RF-TAL-31.
  Hecho cuando: la solicitud dice qué teléfonos se probaron y qué salió.
- [ ] T24 `/revision-adversaria` y `/validar` de la segunda entrega.
  Necesita: T22, T23. Cumple: RF-TAL-31.
  Hecho cuando: cada hallazgo confirmado está corregido y la solicitud está
  abierta.
