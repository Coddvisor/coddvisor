# R14 La Ficha RUC prueba que quien publica maneja el negocio: las tareas

Autor: FE
Fecha: 2026-12-11

**En pausa desde el 11-dic-2026.** No hubo una Ficha RUC real para la
primera tarea (T1), y la Ficha obligatoria salió de los requerimientos:
RF-TAL-26 se descartó y lo que pedía de seguridad quedó como no funcional, en
RNF-SEG-07 (`../../../requerimientos/RNF-SEG.md`). Lo que sigue es lo que se
aprobó antes de la pausa, y no se construye así. Para retomarla se vuelve a
`/especificar` en modo cambio, con una Ficha real a la vista: lo funcional
tendrá un código nuevo, porque RF-TAL-26 no se vuelve a usar. Sus «Cumple»
nombran RNF-SEG-07 para que el plan siga en regla, pero ningún requerimiento
de hoy pide el plazo, la pausa, el cargo ni la subida que describen sus
tareas. Mientras esté en pausa, el gancho y la revisión «Plan antes del
código» no dejan construirla con este plan (`../LEEME.md`).

Cuatro solicitudes a `main`, una a la vez. Cada tarea empieza por la prueba que
falla y cabe en un commit. La solicitud 1 decide si sigue la ronda: si la Ficha
real no trae una firma que se pueda revisar desde el servidor, se detiene y
vuelve a `/especificar` en modo cambio (plan, «Riesgos»). Las solicitudes 2 a 4
tocan `publicar_aviso`, igual que R8: empiezan cuando R8 esté en `main`, o se
ponen al día con ella antes de unir.

## Solicitud 1: la Ficha real y su firma

- [ ] T1 Bajar dos Fichas RUC reales (la de un negocio propio y la de un
  negocio del Nuevo RUS) y guardarlas fuera del repositorio. Anotar en
  `plan.md`, «Riesgos», si traen una firma PAdES, de dónde salen el RUC y la
  fecha de emisión, cuánto pesan y el certificado con que firma SUNAT.
  Cumple: RNF-SEG-07.
  Hecho cuando: el plan dice, con las dos Fichas a la vista, si la ronda sigue.
- [ ] T2 El paquete `paquetes/firmas`: la prueba «una firma PAdES con el
  certificado anclado vale; alterada en un byte, no» con un PDF de ejemplo
  firmado por un certificado de prueba, y el código mínimo (rango de bytes,
  resumen firmado, firma con WebCrypto, certificado contra una lista dada).
  Necesita: T1. Cumple: RNF-SEG-07.
  Hecho cuando: esa prueba pasa en Node y dentro del motor de Supabase.
- [ ] T3 `paquetes/paises/pe/ficha-ruc.ts`: la prueba con las dos Fichas de T1,
  leídas de una carpeta que el repositorio ignora, más una de otro RUC, y el
  código que saca el RUC y la emisión. Sin las Fichas, la prueba se salta y lo
  dice. Necesita: T2. Cumple: RNF-SEG-07.
  Hecho cuando: «la Ficha real y la del Nuevo RUS dan su RUC y su emisión; la
  alterada no vale» pasa, y mide la CPU dentro del límite del motor.

## Solicitud 2: la base

- [ ] T4 La migración, primera parte: el catálogo `identidad.cargo` con los
  nueve cargos, `control.alta_de_negocio.cargo_codigo`, `identidad.abrir_negocio`
  con `p_cargo` y la puerta `identidad.firma_por_el_negocio`. Necesita: T1.
  Cumple: RF-TAL-02, RNF-SEG-07.
  Hecho cuando: «RF-TAL-02: el cargo se anota; sin cargo no abre; el mismo
  op_id da el mismo cargo» pasa, y `pnpm candado` sella la migración.
- [ ] T5 Las dos razones de pausa: `pausado_por_ruc`, `pausado_por_ficha` y su
  regla en `empleo.aviso`; lo pausado hoy queda por el RUC; las seis funciones
  ponen su razón. Necesita: T4. Cumple: RF-TAL-04, RNF-SEG-07.
  Hecho cuando: los casos de RF-TAL-04 siguen pasando y «la base no deja un
  aviso pausado sin razón» pasa.
- [ ] T6 La política (los 30 días, los 7 de urgencia, las 72 horas y el tope de
  bytes que salió de T1) y los datos del país (`nucleo.certificado_reconocido`,
  el parámetro legal y su siembra en `sembrarPeru`). Necesita: T4.
  Cumple: RNF-SEG-07.
  Hecho cuando: «RF-TAL-26: 30 días, y urgente a los 7» y «el negocio que ya
  existía cuenta desde el inicio de la regla» pasan con `empleo.plazo_de_ficha`.
- [ ] T7 Los libros `control.prueba_de_control_del_ruc`,
  `control.plazo_de_ficha_extendido` y `control.vencimiento_de_ficha`, y la
  insignia en `empleo.aviso_publicado`. Necesita: T5, T6. Cumple: RNF-SEG-07.
  Hecho cuando: el verificador del catálogo los acepta como libros y la foto del
  esquema está rehecha con `pnpm foto`.
- [ ] T8 `empleo.anotar_prueba_de_control`. Necesita: T7. Cumple: RNF-SEG-07,
  RF-TAL-05, RF-TAL-18.
  Hecho cuando: pasan «la Ficha válida del dueño y la del encargado se anotan
  sin guardar el documento», «el vendedor no sube la Ficha», «otro RUC,
  certificado vencido o vieja: no cambia nada», «la misma Ficha dos veces, en el
  mismo negocio o en otro», «vuelven sin gastar publicaciones; el vencido queda
  vencido» y «el pausado por el RUC sigue pausado».
- [ ] T9 El vencimiento: `empleo.trabajo_negocios_con_ficha_vencida`,
  `empleo.trabajo_vencer_ficha`, y los cambios en `publicar_aviso` y
  `exponer_aviso`. Necesita: T8. Cumple: RNF-SEG-07.
  Hecho cuando: pasan «con el plazo vencido, publicar, renovar y volver a
  publicar se rechazan» y «el pausado no sale en lo público ni recibe
  postulaciones; quien postuló sigue y el negocio le responde».
- [ ] T10 El equipo: `empleo.extender_plazo_de_ficha` y
  `empleo.negocios_con_ficha_vencida`; `resolver_revision` no aprueba el primer
  aviso de un cargo de apoyo sin la Ficha; la cola dice el cargo y si la envió.
  Necesita: T8. Cumple: RNF-SEG-07, RF-TAL-06.
  Hecho cuando: pasan «extender sin segundo paso; la segunda extensión se
  anexa; los avisos pausados vuelven», «el primer aviso de un cargo de apoyo no
  se aprueba sin la Ficha» y «un cargo que firma sigue la cola de siempre».
- [ ] T11 La lista pública: la prueba «RF-TAL-26: la Ficha no cambia el orden» y
  la insignia en `aviso_publicado`, sin tocar el orden. Necesita: T7.
  Cumple: RNF-SEG-07.
  Hecho cuando: esa prueba pasa.

## Solicitud 3: el servidor

- [ ] T12 Los contratos: `AbrirNegocio` v2 con el cargo, el aviso con su razón de
  pausa, el aviso público con la insignia, el caso del equipo y los de la
  Ficha. Necesita: T4, T7. Cumple: RF-TAL-02, RF-TAL-06, RNF-SEG-07.
  Hecho cuando: las pruebas de contratos de los dos módulos pasan con sus
  vectores sellados.
- [ ] T13 El puerto `RevisionDePruebaDeControl`, que conecta
  `paquetes/firmas` y `ficha-ruc.ts` en `aplicaciones/servidor/src/talento.ts`,
  y la ruta `POST /api/talento/negocio/ficha-ruc` con `GET` del estado.
  Necesita: T3, T8, T12. Cumple: RNF-SEG-07, RF-TAL-18.
  Hecho cuando: «lo que no es PDF, o pasa del tope, se rechaza sin leerlo» pasa
  con un cuerpo que no termina, y una Ficha de prueba se anota por la ruta.
- [ ] T14 La carrera «dos Fichas a la vez: una anotada y los avisos vuelven una
  vez» (`aplicaciones/servidor/pruebas/carreras/fichas-a-la-vez.test.ts`).
  Necesita: T13. Cumple: RNF-SEG-07.
  Hecho cuando: esa prueba pasa.
- [ ] T15 Los trabajos `planear_vencimientos_de_ficha`, en lotes, y
  `vencer_ficha`. Necesita: T9. Cumple: RNF-SEG-07.
  Hecho cuando: «el trabajo repetido pausa una sola vez» pasa en
  `aplicaciones/servidor/pruebas/trabajos.test.ts`.
- [ ] T16 Las rutas del equipo `GET /api/equipo/talento/fichas-vencidas`, que
  anota la lectura, y `POST /api/equipo/talento/negocios/{id}/plazo-de-ficha`,
  y `POST /api/negocios` con el cargo. Necesita: T10, T12. Cumple: RNF-SEG-07,
  RF-TAL-06, RF-TAL-02.
  Hecho cuando: las pruebas de las tres rutas pasan, con el segundo paso.

## Solicitud 4: lo que ve la persona

- [ ] T17 Los textos: los cargos, los tres rechazos, los pasos de SUNAT, el
  plazo, la pausa y la insignia en `paquetes/textos/catalogo/es-PE/talento.json`.
  Necesita: T12. Cumple: RNF-SEG-07.
  Hecho cuando: la prueba del catálogo pasa sin claves sin usar.
- [ ] T18 La maqueta (`prototipos/talento-rediseno/negocio.js`): el cargo al
  abrir el negocio, el plazo en el inicio, «Mi negocio» con los pasos y la
  subida, la pausa y la insignia. Necesita: T17. Cumple: RNF-SEG-07, RF-TAL-02.
  Hecho cuando: cada pieza se ve en un negocio de muestra y las pruebas de la
  maqueta pasan.
- [ ] T19 El prototipo (`prototipos/talento/`): la subida en vez del correo de
  un solo uso, el cargo al abrir el negocio y la extensión del plazo por el
  equipo. Necesita: T18. Cumple: RNF-SEG-07.
  Hecho cuando: la red de pantallas pasa, anotada, y los pasos de la guía del
  prototipo dicen «subir».
- [ ] T20 Las pantallas: el cargo en `abrir-negocio.tsx`, el plazo en
  `inicio.tsx`, la página «Mi negocio» con la subida, el rechazo en
  `editar-aviso.tsx` y `avisos.tsx`, la insignia en `trabajos.tsx` y la cola en
  `equipo.tsx`. Necesita: T13, T16, T18. Cumple: RNF-SEG-07, RF-TAL-02,
  RF-TAL-06.
  Hecho cuando: las pruebas de pantalla pasan a 375 px, en claro y en oscuro,
  iguales a la maqueta.
- [ ] T21 Lo escrito: las tablas, puertas, rutas y trabajos nuevos en
  `arquitectura/modulos/empleo.md` e `identidad.md`, y lo que salió de T1 en la
  propuesta. Necesita: T20. Cumple: RNF-SEG-07.
  Hecho cuando: las páginas de los módulos nombran todo lo nuevo, y la revisión
  adversaria de la solicitud 2 está anotada en la solicitud.
