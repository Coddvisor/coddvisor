# R18 Tareas: indispensable, suma o se enseña aquí

Autor: FA
Fecha: 2026-12-16

Primera solicitud: T1 a T16. Publicación a mano: T17. Segunda solicitud: T18.
Antes de T4 se compara con `main` quién más redefine `guardar_aviso`,
`publicar_aviso`, `exponer_aviso` o `leer_caso`.

- [ ] T1 Llevar a la maqueta el editor y la ficha con los tres grupos y «No
  pido nada en especial». Cumple: RF-TAL-30. Hecho cuando: las pruebas de la
  maqueta pasan y las dos pantallas muestran lo del plan a 375 píxeles.
- [ ] T2 Quitar de la maqueta las marcas de la persona, «Ya completó» y el
  requisito por postulante. Necesita: T1. Cumple: RF-TAL-21. Hecho cuando:
  ninguna pantalla del negocio muestra requisitos de una persona y las pruebas
  de la maqueta pasan.
- [ ] T3 Escribir las pruebas de base de los requisitos y el país de ensayo de
  las pruebas. Cumple: RF-TAL-30. Hecho cuando: `requisitos-del-aviso.test.ts`
  falla porque faltan las tablas.
- [ ] T4 Crear en una migración el catálogo, la política del tope y las tablas
  y columnas de lo marcado. Necesita: T3. Cumple: RF-TAL-30. Hecho cuando: el
  verificador de la base pasa con las tablas nuevas.
- [ ] T5 Guardar los requisitos con la puerta nueva y dejar la firma de hoy.
  Necesita: T4. Cumple: RF-TAL-30. Hecho cuando: pasan las pruebas de tope,
  catálogo, grupo, repetido, firma vieja y mismo número de operación.
- [ ] T6 Publicar y exponer lo marcado en la versión y en lo público.
  Necesita: T5. Cumple: RF-TAL-30. Hecho cuando: pasan las pruebas de versión
  nueva, publicado antes, retirado y pausado.
- [ ] T7 Entregar lo marcado al equipo y lo aceptado a la persona, con sus
  permisos, sello y foto. Necesita: T6. Cumple: RF-TAL-30. Hecho cuando: pasan
  las pruebas de lo aceptado y de aislamiento entre negocios.
- [ ] T8 Sembrar el catálogo del Perú, sus textos y las rutas del flujo de
  migraciones. Necesita: T4. Cumple: RF-TAL-30. Hecho cuando: pasa
  `paises/pe/pruebas/requisitos.test.ts`.
- [ ] T9 Escribir los contratos y las pruebas de las rutas. Necesita: T5.
  Cumple: RF-TAL-30, RF-TAL-21. Hecho cuando: `requisitos.test.ts` del servidor
  falla por las rutas que faltan y `nada-automatico.test.ts` comprueba la lista
  con requisitos.
- [ ] T10 Servir el catálogo, guardar, ficha, postulación, equipo y errores.
  Necesita: T7, T9. Cumple: RF-TAL-30, RF-TAL-21. Hecho cuando: las pruebas de
  T9 pasan.
- [ ] T11 Marcar los requisitos en el editor, con a quién deja fuera. Necesita:
  T1, T8, T10. Cumple: RF-TAL-30. Hecho cuando: `requisitos.e2e.ts` marca,
  guarda y vuelve a ver lo marcado.
- [ ] T12 Poner en el editor el tope, «No pido», el cambio de oficio y los
  errores. Necesita: T11. Cumple: RF-TAL-30. Hecho cuando: esos casos de
  `requisitos.e2e.ts` pasan.
- [ ] T13 Mostrar los requisitos en la ficha, al postular y en Mis
  postulaciones. Necesita: T10. Cumple: RF-TAL-30. Hecho cuando:
  `requisitos.e2e.ts` los ve y postula sin tener un indispensable.
- [ ] T14 Mostrar los requisitos en el caso del equipo. Necesita: T10. Cumple:
  RF-TAL-30. Hecho cuando: la prueba de la pantalla del equipo los ve.
- [ ] T15 Responder los requisitos en las pruebas que hoy publican y escribir
  `modulos/empleo.md`. Necesita: T12, T13, T14. Cumple: RF-TAL-30. Hecho
  cuando: `pnpm verificar` y `npm run verificar` en `sistema/` pasan.
- [ ] T16 Pasar la revisión adversaria, corregir y abrir la primera solicitud.
  Necesita: T2, T15. Cumple: RF-TAL-30, RF-TAL-21. Hecho cuando: la solicitud
  dice qué revisaron los revisores y sus hallazgos están corregidos.
- [ ] T17 Publicar Talento a mano, con la primera solicitud ya unida (lo hace
  una persona). Necesita: T16. Cumple: RF-TAL-30. Hecho cuando: la ficha
  publicada muestra los requisitos de un aviso de prueba.
- [ ] T18 Exigir en la base la respuesta al publicar, en la segunda solicitud.
  Necesita: T17. Cumple: RF-TAL-30. Hecho cuando: la prueba «publicar sin
  responder se rechaza» pasa.
