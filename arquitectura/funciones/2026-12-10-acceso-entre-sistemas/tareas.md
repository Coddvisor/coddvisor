# Tareas: acceso entre sistemas del equipo de Coddvisor

Autor: FE
Fecha: 2026-12-11

Cada tarea empieza por la prueba que falla.

Las migraciones que faltan van así: las de T11 y T12, en `paquetes/base/migraciones-comun/`; en T15, la función de identidad va en la común y la fase de `empleo` que la llama, en `migraciones-talento-comunidad/`. Ninguna espera a la base del ERP ni a la ficha (el plan, «En qué base vive»; cambio del 22-dic-2026).

**Cambio del 11-dic-2026 (modo cambio, FE).** Esta función se construye encima de la ronda R13 y después de su primera solicitud (sus tareas T1 a T4: el catálogo de roles del equipo, `equipo_puede(parte)` y lo anotado). Ninguna tarea de aquí empieza antes de que esa solicitud esté en `main`, y antes de que se una la migración de R14: las tres migraciones van una tras otra. La tarea T1 espera además el flujo de R9 (tareas T40 y T43). La antigua T2 (quitar la restricción de roles) la resuelve R13, y por eso ya no está.

- [ ] T1 Comprobar que el piso nace con el flujo de R9 (tareas T40 y T43) y dejarlo escrito en `identidad.md`. Cumple: RF-TAL-06.
  Hecho cuando: está escrito dónde nacen la fundadora y el administrador, sin correos en el repositorio, y una prueba de la base confirma que el piso existe tras preparar la base. Si R9 no lo construyó todavía, esta tarea espera. No bloquea a las demás (T2 solo marca como piso las filas que ya existen): se cierra antes de `/validar`.
- [x] T2 Migración: el catálogo `control.sistema_del_equipo`; las columnas `sistema` y `ofrecible_por_pedido` en el catálogo de roles de R13; la parte «accesos» solo para administra; las columnas `sistema`, `origen` y `pedido_id` de la tabla del equipo; y el disparador de R13 `un_rol_vigente_del_equipo` reemplazado para que valga por persona y sistema. Cumple: RF-NEG-12, RF-TAL-06, RF-TAL-25.
  Hecho cuando: la prueba «el piso queda marcado, las filas de hoy valen y solo cifras y revisa se ofrecen por pedido» pasa, con `migraciones.candado.json` y `foto/` al día. (hecha por FE, 2026-12-11)
- [x] T3 Disparador que protege el piso. Necesita: T2. Cumple: RF-TAL-06.
  Hecho cuando: la prueba «un cambio directo a una fila del piso se rechaza, y un alta de piso con una cuenta abierta también» pasa. (hecha por FE, 2026-12-11)
- [x] T4 Tabla de pedidos y su ciclo de `situacion`, con sus índices. Necesita: T2. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «un solo pedido abierto por persona y destino» y «el origen es distinto del destino» pasan. (hecha por FE, 2026-12-11)
- [x] T5 Anotaciones del equipo (libro) y operaciones repetibles. Necesita: T2. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «una anotación no se edita ni se borra» y «el mismo número de operación dos veces deja uno» pasan. (hecha por FE, 2026-12-11)
- [x] T6 Las cuatro reglas como datos: vencimiento, tope por día, espera tras rechazo y retención. Necesita: T2. Cumple: RF-NEG-12.
  Hecho cuando: la prueba «cada regla se lee de la tabla y una ausente da error» pasa. (hecha por FE, 2026-12-11)
- [x] T7 Portero del equipo con sistema: `portero.abrir_equipo_de` y el contexto firmado. Necesita: T2. Cumple: RF-NEG-12, RF-TAL-06.
  Hecho cuando: las pruebas «el sistema firmado no se copia de otra transacción» y «un acceso a otro sistema no abre la cola» pasan. (hecha por FE, 2026-12-11)
- [x] T8 Puerta `pedir_acceso`: origen firmado, sin cadenas, tope, espera tras rechazo, vencimiento y persona sin cuenta o sin acceso en el origen. Necesita: T4, T5, T6, T7. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas de esos casos pasan, incluida «un acceso por pedido no puede pedir un tercer sistema». (hecha por FE, 2026-12-11)
- [x] T9 Puerta `decidir_pedido`: la parte «accesos» de `equipo_puede`, segundo paso y rol ofrecible. Necesita: T8. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «sin segundo paso no se acepta», «el rol es el elegido» y «un rol no ofrecible, como administra, se rechaza» pasan. (hecha por FE, 2026-12-11)
- [x] T10 Puerta `responder_pedido`: aceptación de la persona, con su segundo paso o la anotación de su app. Necesita: T9. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «sin la aceptación de la persona no entra» y «con app da el código; sin app la anota» pasan. (hecha por FE, 2026-12-12)
- [ ] T11 Puerta `suspender_en_todos`: respeta el piso y no se aplica a uno mismo. Necesita: T3, T8. Cumple: RF-NEG-12, RF-TAL-06.
  Hecho cuando: las pruebas «suspender todo cierra los dos accesos y anota quién», «el piso no se suspende» y «nadie se suspende a sí mismo» pasan.
- [ ] T12 Lecturas: pedidos, accesos de una cuenta, personas del equipo y mis accesos. Necesita: T8. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «las lecturas no devuelven secretos ni correos» y «un contexto de negocio no puede pedir ni decidir» pasan.
- [x] T13 `empleo.revisar_equipo(parte)`, la de R13, pide además un acceso vigente al sistema Talento. Necesita: T7. Cumple: RF-TAL-06.
  Hecho cuando: las pruebas de RF-TAL-06 «por pedido aceptado, con segundo paso y lectura anotada», «otro sistema no abre la cola» y las seis de hoy pasan. (hecha por FE, 2026-12-11)
- [ ] T14 Carreras: dos aceptaciones a la vez, doble envío, tope bajo candado y suspender contra aceptar. Necesita: T9, T10, T11. Cumple: RF-NEG-12.
  Hecho cuando: la prueba `acceso-entre-sistemas-a-la-vez` pasa repetida veinte veces.
- [ ] T15 Retención: fase nueva de `anonimizar_vencidos`. Necesita: T8, T10. Cumple: RF-NEG-12.
  Hecho cuando: la prueba «pasados 2 años los pedidos quedan eliminados sin rol de origen y las anotaciones solo con números» pasa.
- [ ] T16 Contratos públicos y las ocho rutas, con el cuerpo estricto y sin campo de origen. Necesita: T9, T10, T11, T12. Cumple: RF-NEG-12.
  Hecho cuando: las pruebas «un cuerpo con origen o sistema da 400» y «el sistema nunca sale de la solicitud» (estática) pasan.
- [ ] T17 Textos con claves `identidad.equipo.accesos.*` y `identidad.errores.*`. Necesita: T16. Cumple: RF-NEG-12.
  Hecho cuando: la revisión de textos pasa y toda clave usada existe.
- [ ] T18 Pantalla Solicitudes: lista, detalle y aceptar o rechazar con el segundo paso. Necesita: T16, T17. Cumple: RF-NEG-12.
  Hecho cuando: la prueba de pantallas muestra el origen verificado y exige el código al aceptar.
- [ ] T19 Pantalla Mis accesos y «Suspender en todos» en la ficha de cada persona. Necesita: T16, T17. Cumple: RF-NEG-12.
  Hecho cuando: la prueba de pantallas muestra sus accesos, lo que no se quita y por qué.
- [ ] T20 Poner al día `identidad.md`, `empleo.md` y los requerimientos con lo construido. Necesita: T18, T19. Cumple: RF-NEG-12, RF-TAL-06.
  Hecho cuando: `pnpm verificar` y el informe por ola pasan sin faltas.
- [ ] T21 Revisión adversaria de lo construido. Necesita: T20. Cumple: RNF-SEG-01.
  Hecho cuando: los cuatro revisores y el verificador no dejan hallazgos sin su prueba, ni abiertos.
