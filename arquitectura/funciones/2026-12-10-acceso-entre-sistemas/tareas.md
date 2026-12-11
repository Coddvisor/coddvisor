# Tareas: acceso entre sistemas del equipo de Coddvisor

Autor: FE
Fecha: 2026-12-11

Cada tarea empieza por la prueba que falla. Las dos primeras resuelven lo que
el plan dejó abierto y pueden cambiar las demás.

- [ ] T1 Averiguar cómo entran las filas del piso en una base real y dejarlo escrito en `identidad.md`. Cumple: RF-TAL-06.
  Hecho cuando: está escrito dónde nacen la fundadora y el administrador (ceremonia del migrador o equivalente), sin correos en el repositorio, y una prueba de la base confirma que el piso existe tras preparar la base.
- [ ] T2 Comprobar si BD-15 y el verificador permiten quitar la restricción de roles de `control.equipo_coddvisor`. Cumple: RF-TAL-06.
  Hecho cuando: una migración de ensayo pasa o no pasa el verificador, y el resultado queda anotado en el plan (si no pasa, las tareas siguientes usan la tabla aparte).
- [ ] T3 Migración: catálogos de sistemas y roles del equipo, el permiso grave, y las columnas `sistema`, `origen` y `pedido_id` de la tabla del equipo. Necesita: T1, T2. Cumple: RF-NEG-12, RF-TAL-06.
  Hecho cuando: la prueba «el piso queda marcado y las filas de hoy valen» pasa, con `migraciones.candado.json` y `foto/` al día.
- [ ] T4 Disparador que protege el piso. Necesita: T3. Cumple: RF-TAL-06.
  Hecho cuando: la prueba «un cambio directo a una fila del piso se rechaza, y un alta de piso con una cuenta abierta también» pasa.
- [ ] T5 Tabla de pedidos y su ciclo de `situacion`, con sus índices. Necesita: T3. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «un solo pedido abierto por persona y destino» y «el origen es distinto del destino» pasan.
- [ ] T6 Anotaciones del equipo (libro) y operaciones repetibles. Necesita: T3. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «una anotación no se edita ni se borra» y «el mismo número de operación dos veces deja uno» pasan.
- [ ] T7 Las cuatro reglas como datos: vencimiento, tope por día, espera tras rechazo y retención. Necesita: T3. Cumple: RF-NEG-12.
  Hecho cuando: la prueba «cada regla se lee de la tabla y una ausente da error» pasa.
- [ ] T8 Portero del equipo con sistema: `portero.abrir_equipo_de` y el contexto firmado. Necesita: T3. Cumple: RF-NEG-12, RF-TAL-06.
  Hecho cuando: las pruebas «el sistema firmado no se copia de otra transacción» y «un acceso a otro sistema no abre la cola» pasan.
- [ ] T9 Puerta `pedir_acceso`: origen firmado, sin cadenas, tope, espera tras rechazo, vencimiento y persona sin cuenta o sin acceso en el origen. Necesita: T5, T6, T7, T8. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas de esos casos pasan, incluida «un acceso por pedido no puede pedir un tercer sistema».
- [ ] T10 Puerta `decidir_pedido`: permiso grave, segundo paso y rol ofrecible. Necesita: T9. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «sin segundo paso no se acepta», «el rol es el elegido» y «un rol no ofrecible se rechaza» pasan.
- [ ] T11 Puerta `responder_pedido`: aceptación de la persona, con su segundo paso o la anotación de su app. Necesita: T10. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «sin la aceptación de la persona no entra» y «con app da el código; sin app la anota» pasan.
- [ ] T12 Puerta `suspender_en_todos`: respeta el piso y no se aplica a uno mismo. Necesita: T4, T9. Cumple: RF-NEG-12, RF-TAL-06.
  Hecho cuando: las pruebas «suspender todo cierra los dos accesos y anota quién», «el piso no se suspende» y «nadie se suspende a sí mismo» pasan.
- [ ] T13 Lecturas: pedidos, accesos de una cuenta, personas del equipo y mis accesos. Necesita: T9. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «las lecturas no devuelven secretos ni correos» y «un contexto de negocio no puede pedir ni decidir» pasan.
- [ ] T14 `empleo.revisar_equipo` pide un acceso vigente al sistema Talento. Necesita: T8. Cumple: RF-TAL-06.
  Hecho cuando: las pruebas de RF-TAL-06 «por pedido aceptado, con segundo paso y lectura anotada», «otro sistema no abre la cola» y las seis de hoy pasan.
- [ ] T15 Carreras: dos aceptaciones a la vez, doble envío, tope bajo candado y suspender contra aceptar. Necesita: T10, T11, T12. Cumple: RF-NEG-12.
  Hecho cuando: la prueba `acceso-entre-sistemas-a-la-vez` pasa repetida veinte veces.
- [ ] T16 Retención: fase nueva de `anonimizar_vencidos`. Necesita: T9, T11. Cumple: RF-NEG-12.
  Hecho cuando: la prueba «pasados 2 años los pedidos quedan eliminados sin rol de origen y las anotaciones solo con números» pasa.
- [ ] T17 Contratos públicos y las ocho rutas, con el cuerpo estricto y sin campo de origen. Necesita: T10, T11, T12, T13. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «un cuerpo con origen o sistema da 400» y «el sistema nunca sale de la solicitud» (estática) pasan.
- [ ] T18 Textos con claves `identidad.equipo.accesos.*` y `identidad.errores.*`. Necesita: T17. Cumple: RF-NEG-12.
  Hecho cuando: la revisión de textos pasa y toda clave usada existe.
- [ ] T19 Pantalla Solicitudes: lista, detalle y aceptar o rechazar con el segundo paso. Necesita: T17, T18. Cumple: RF-NEG-12.
  Hecho cuando: la prueba de pantallas muestra el origen verificado y exige el código al aceptar.
- [ ] T20 Pantalla Mis accesos y «Suspender en todos» en la ficha de cada persona. Necesita: T17, T18. Cumple: RF-NEG-12.
  Hecho cuando: la prueba de pantallas muestra sus accesos, lo que no se quita y por qué.
- [ ] T21 Poner al día `identidad.md`, `empleo.md` y los requerimientos con lo construido. Necesita: T19, T20. Cumple: RF-NEG-12, RF-TAL-06.
  Hecho cuando: `pnpm verificar` y el informe por ola pasan sin faltas.
- [ ] T22 Revisión adversaria de lo construido. Necesita: T21. Cumple: RNF-SEG-01.
  Hecho cuando: los cuatro revisores y el verificador no dejan hallazgos sin su prueba, ni abiertos.
