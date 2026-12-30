# R57 Mi gente: las tareas

Autor: FA
Fecha: 2026-12-30

Van en seis solicitudes. Cada tarea empieza por su prueba, que falla.

## Solicitud 1: las tablas y cómo se sale

- [x] T1 `empleo.mi_gente`, el catálogo del permiso con su texto provisional
  congelado y las cuatro políticas. Cumple: RF-TAL-64, RF-TAL-10. Hecho cuando:
  la base rechaza un nombre sin permiso aceptado, dos preguntas por una
  postulación, una política en cero y un texto cambiado sin versión nueva. (hecha por FA, 2026-12-30)
- [x] T2 `empleo.llamado`. Necesita: T1. Cumple: RF-TAL-64. Hecho cuando: la base
  rechaza dos invitaciones de una persona al mismo aviso. (hecha por FA, 2026-12-30)
- [x] T3 El núcleo que saca, y retirar y bloquear lo usan. Necesita: T2. Cumple:
  RF-TAL-64, RF-TAL-13. Hecho cuando: los dos finales de retirar y bloquear en
  todos los locales dejan la fila fuera y sin nombre. (hecha por FA, 2026-12-30)
- [x] T4 Olvidar, vaciar una postulación, retirar el aviso de origen y borrar el
  local. Necesita: T3. Cumple: RF-TAL-16, RF-TAL-17, RF-TAL-20. Hecho cuando:
  ninguna tabla guarda nada de la persona olvidada, y quien renovó conserva su
  nombre al vaciarse su postulación. (hecha por FA, 2026-12-30)
- [x] T5 El trabajo de cada noche vence y vacía. Necesita: T3. Cumple: RF-TAL-20.
  Hecho cuando: dos corridas dan lo mismo que una, y con un millón de filas usa
  los índices de lo pendiente. (hecha por FA, 2026-12-30)
- [x] T6 Quien salió se anota y no vuelve al restaurar una copia. Necesita: T3.
  Cumple: RF-TAL-16. Hecho cuando: `volver-a-olvidar.test.ts` pasa con el tipo
  nuevo, y si falta aplicarlo se informa como pendiente. (hecha por FA, 2026-12-30)
- [x] T7 La revisión adversaria de S1, «Lo que se decidió en R57», la página 02 y
  el inventario de datos personales. Necesita: T4, T5, T6. Cumple: RF-TAL-64,
  RF-TAL-10. Hecho cuando: cada hallazgo está corregido o anotado con su motivo,
  y `pnpm verificar` pasa. (hecha por FA, 2026-12-30)

## Solicitud 2: guardar con permiso

- [ ] T8 Preguntar, con el máximo por local y el permiso de revisar. Necesita: T7.
  Cumple: RF-TAL-64, RF-TAL-18. Hecho cuando: solo pasa con «Para la próxima», la
  segunda pregunta se rechaza y la número 31 lo dice.
- [ ] T9 Lo que ve la persona, y responder. Necesita: T8. Cumple: RF-TAL-64,
  RF-TAL-09, RF-TAL-10. Hecho cuando: guarda el nombre que envió y la versión que
  leyó, y con otra versión u otros meses no guarda.
- [ ] T10 Salir y seguir. Necesita: T9. Cumple: RF-TAL-64. Hecho cuando: seguir
  solo se puede en el último mes, y en dos pestañas suma 12 meses una vez.
- [ ] T11 La lista del negocio, quitar, y qué día se preguntó en la ficha.
  Necesita: T9. Cumple: RF-TAL-64, RF-TAL-18, RF-TAL-21. Hecho cuando: sale de la
  más reciente a la más antigua, y el encargado de otro local no recibe nada.
- [ ] T12 Ninguna puerta delata. Necesita: T10, T11. Cumple: RF-TAL-64,
  RF-TAL-13. Hecho cuando: `mi-gente-no-delata.test.ts` pasa y
  `todas-las-puertas-del-negocio.test.ts` falla con una puerta nueva sin revisar.
- [ ] T13 Los contratos y las rutas. Necesita: T12. Cumple: RF-TAL-64, RF-TAL-18.
  Hecho cuando: cada ruta repetida con su `op_id` responde lo mismo, y ninguna
  entrega un celular ni una cuenta.
- [ ] T14 Las carreras y la revisión adversaria de S2. Necesita: T13. Cumple:
  RF-TAL-64. Hecho cuando: dos que preguntan dejan una pregunta, y `pnpm
  verificar` pasa.

## Solicitud 3: las pantallas de guardar

- [ ] T15 La maqueta del rediseño dibuja la página, el permiso y la ficha como
  esta ronda. Cumple: EX-22, EX-10. Hecho cuando: se ve a 375 y a 1440 px, y sus
  pruebas en `sistema/` pasan.
- [ ] T16 «Guardar en Mi gente» en la ficha. Necesita: T13. Cumple: RF-TAL-64,
  EX-10. Hecho cuando: pregunta, dice que espera respuesta y no se ofrece dos
  veces.
- [ ] T17 La pregunta con su texto y «Negocios que le guardan» en Mis
  postulaciones. Necesita: T13. Cumple: RF-TAL-09, EX-15, EX-19. Hecho cuando: el
  navegador acepta, dice que no, sale y sigue 12 meses más.
- [ ] T18 La página «Mi gente», con su fila en el menú. Necesita: T13, T15.
  Cumple: RF-TAL-64, EX-14, EX-22, EX-04. Hecho cuando: la lista, la lista vacía y
  sin conexión se ven, y el menú entra a 360 px con letra grande.
- [ ] T19 Las revisiones de S3, el peso y las capturas junto a la maqueta para FA.
  Necesita: T16, T17, T18. Cumple: RF-TAL-64, EX-22. Hecho cuando: FA dio su visto
  bueno y `pnpm verificar` pasa.

## Solicitud 4: invitar

- [ ] T20 A quién se puede invitar a un aviso, e invitar. Necesita: T14. Cumple:
  RF-TAL-64, RF-TAL-18. Hecho cuando: se rechaza un aviso que no está abierto o de
  otro local, y no se ofrece a quien ya postuló, ya fue invitada o es del equipo.
- [ ] T21 La persona ve la invitación con su pago, y responde que esta vez no.
  Necesita: T20. Cumple: RF-TAL-64, RF-TAL-09. Hecho cuando: el negocio lee las
  tres respuestas y la invitación termina con su aviso.
- [ ] T22 Postular por invitación no gasta cupo. Necesita: T20. Cumple: RF-TAL-15,
  RF-TAL-08. Hecho cuando: con el cupo lleno postula, y las tres cuentas del cupo
  dicen lo mismo.
- [ ] T23 Las rutas, las carreras y la revisión adversaria de S4. Necesita: T21,
  T22. Cumple: RF-TAL-64, RF-TAL-15. Hecho cuando: invitar y salir a la vez no deja
  una invitación, y `pnpm verificar` pasa.

## Solicitud 5: las pantallas de llamar

- [ ] T24 El panel «Llamar a mi gente»: el aviso, los nombres y qué respondió cada
  uno. Necesita: T18, T23. Cumple: RF-TAL-64, EX-10, EX-04. Hecho cuando: invita a
  dos de tres, y sin avisos abiertos ofrece publicar.
- [ ] T25 La invitación arriba de Mis postulaciones. Necesita: T17, T23. Cumple:
  RF-TAL-09, EX-15. Hecho cuando: muestra el pago, lleva al aviso y deja decir que
  esta vez no.
- [ ] T26 El recorrido completo, las revisiones de S5 y las capturas para FA.
  Necesita: T24, T25. Cumple: RF-TAL-64. Hecho cuando: el recorrido de Rosa y Jorge
  pasa y FA dio su visto bueno.

## Solicitud 6: el Inicio

- [ ] T27 «Su gente» y el acceso «Llamar a mi gente» en el Inicio de R51.
  Necesita: T26. Cumple: RF-TAL-58, RF-TAL-64, EX-14. Hecho cuando: con siete
  personas muestra cinco y el paso a la página, y sin nadie no muestra el acceso.
- [ ] T28 Las revisiones de S6, las capturas para FA y `empleo.md` al día.
  Necesita: T27. Cumple: RF-TAL-58. Hecho cuando: FA dio su visto bueno y `pnpm
  verificar` pasa.
