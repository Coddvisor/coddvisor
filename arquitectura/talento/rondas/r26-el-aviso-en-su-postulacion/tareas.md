# R26 El aviso en su postulación: las tareas

Autor: DN
Fecha: 2026-12-17

Una sola solicitud de código. Cada tarea empieza por su prueba, que falla.
T1 a T3 son de la base; T2 y T3 pueden ir a la vez después de T1.

- [ ] T1 La foto de cada versión publicada: primero la prueba en
  `paquetes/base/pruebas/postular.test.ts` (cada versión publicada tiene su
  foto, también la que aprueba el equipo y la que sale de la pausa, y con RUC
  de persona natural su nombre es null); después la migración con
  `empleo.version_publicada` y `exponer_aviso` que la llena.
  Cumple: RF-TAL-09, RF-TAL-07. Hecho cuando: esa prueba pasa y `pnpm
  candado` no frena.
- [ ] T2 El relleno de lo que ya existe: primero la prueba (una versión con
  postulaciones, publicada antes de la migración, tiene su foto con las
  opciones de su versión). Necesita: T1. Cumple: RF-TAL-09. Hecho cuando: la
  prueba del relleno pasa.
- [ ] T3 La postulación lee lo que aceptó: primero las pruebas (el negocio
  corrige a S/ 1,250.00 y la persona sigue leyendo 1300.00 con sus horas y
  días; el aviso se cierra y sigue igual; el negocio cambia de nombre y sigue
  el de antes; otra persona sigue recibiendo CV043); después
  `empleo.mi_postulacion` suma `nombrePublico` y `opcion`, y `pnpm foto`.
  Necesita: T1. Cumple: RF-TAL-09, RF-TAL-03. Hecho cuando: esas pruebas
  pasan.
- [ ] T4 El contrato y la ruta: primero la prueba en
  `aplicaciones/servidor/pruebas/postulaciones.test.ts` (la respuesta trae
  `nombrePublico` y `opcion` con el sueldo en los decimales de su moneda y
  cumple `MiPostulacion`); después `OpcionAceptada`, `MiPostulacion` y la
  ruta. Necesita: T3. Cumple: RF-TAL-09, RF-TAL-03. Hecho cuando: esa prueba
  y `postulaciones-entre-personas.test.ts` pasan.
- [ ] T5 La pantalla: primero el caso en
  `aplicaciones/talento/pruebas-e2e/una-postulacion.e2e.ts` (Rosa postula, el
  negocio corrige el pago, y Rosa ve el nombre con el distrito, «S/ 1,300.00
  al mes» y sus horas y días; con RUC de persona natural ve «Negocio de una
  persona»); después `una-postulacion.tsx`. Necesita: T4. Cumple: RF-TAL-09,
  RF-TAL-07, EX-08, EX-19. Hecho cuando: ese caso pasa.
- [ ] T6 Los datos al límite: primero el caso en
  `aplicaciones/talento/pruebas-e2e/datos-al-limite.e2e.ts` con el puesto, el
  nombre y el pago más largos, a 360 y 1280 px. Necesita: T5. Cumple: EX-08.
  Hecho cuando: ese caso pasa.
- [ ] T7 Revisar y validar con la revisión adversaria, los revisores de base,
  de privacidad y de pantallas, y la verificación. Necesita: T1, T2, T3, T4,
  T5, T6. Cumple: RF-TAL-09. Hecho cuando: lo que encontraron está arreglado
  o anotado en la solicitud y `pnpm verificar` sale con 0.
