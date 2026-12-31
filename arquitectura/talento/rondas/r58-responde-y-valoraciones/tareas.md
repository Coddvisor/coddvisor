# R58 Cómo responde el negocio: las tareas

Autor: FA
Fecha: 2026-12-30

Van en tres solicitudes. Cada tarea empieza por su prueba, que falla. La 2 y la 3
necesitan la 1. La 3 necesita además que R51 esté completa en `main`.

## Solicitud 1: la base y el servidor

- [x] T1 Los cinco datos con fecha y sus topes. Cumple: RF-TAL-65. Hecho cuando: un
  porcentaje de 101 o un mínimo de 0 se rechaza, y la ventana larga no puede pasar del
  plazo de vaciado. (hecha por FA, 2026-12-30)
- [x] T2 La tabla de la cifra, sus listas y el inventario. Cumple: RF-TAL-65, RNF-PRI-06.
  Hecho cuando: la aplicación no puede leerla y el inventario nombra sus columnas. (hecha por FA, 2026-12-30)
- [x] T3 El índice por negocio y fecha. Cumple: RF-TAL-65. Hecho cuando: la consulta de un
  negocio lo usa en PostgreSQL. (hecha por FA, 2026-12-30)
- [x] T4 El cálculo: quién cuenta y quién no. Necesita: T1, T2. Cumple: RF-TAL-65. Hecho
  cuando: pasan las pruebas de base de 93, 12 y 0, de los minutos, de retirarse y
  bloquear, de los excluidos, del mínimo y de las dos ventanas. (hecha por FA, 2026-12-30)
- [x] T5 Las tandas, la repetición y la cifra que se vacía. Necesita: T4. Cumple:
  RF-TAL-65. Hecho cuando: repetirlo no cambia nada y quien baja del mínimo queda sin
  cifra. (hecha por FA, 2026-12-30)
- [x] T6 El trabajo diario, su hora, su aviso si falla, y la medida. Necesita: T3, T5.
  Cumple: RF-TAL-65. Hecho cuando: dos a la vez dejan una fila en PostgreSQL, y queda
  anotado cuánto tarda con cien mil negocios y un millón de postulaciones. (hecha por FA, 2026-12-30)
- [x] T7 La página del aviso dice cómo responde. Necesita: T4. Cumple: RF-TAL-65,
  RF-TAL-04, RF-TAL-07, RF-TAL-21. Hecho cuando: con RUC de persona o sin saberlo no sale
  ningún número, y las dos listas responden igual que antes. (hecha por FA, 2026-12-30)
- [x] T8 La ficha del negocio la trae, con qué se mide y quién ve la cifra completa.
  Necesita: T4. Cumple: RF-TAL-54, RF-TAL-18. Hecho cuando: pasan las pruebas de la dueña,
  el encargado y uno ajeno. (hecha por FA, 2026-12-30)
- [x] T9 La revisión adversaria y `empleo.md`. Necesita: T6, T7, T8. Cumple: RF-TAL-65,
  RNF-PRI-06. Hecho cuando: cada hallazgo está corregido o anotado con su motivo, y
  `pnpm verificar` pasa. (hecha por FA, 2026-12-30)

## Solicitud 2: el aviso y Mi negocio

- [x] T10 El ícono, los textos y la maqueta del rediseño. Cumple: EX-08, EX-18. Hecho
  cuando: la historia del ícono pasa en claro y en oscuro, y la maqueta dice lo mismo que
  producción. (hecha por FA, 2026-12-30)
- [x] T11 «Quién es el negocio» dice cómo responde. Necesita: T7, T10. Cumple: RF-TAL-54,
  RF-TAL-65, EX-22. Hecho cuando: el navegador muestra la cifra alta, la baja, solo la
  etiqueta y nada, también si el negocio no llenó su ficha. (hecha por FA, 2026-12-30)
- [x] T12 La vista previa y la línea de qué se mide en Mi negocio. Necesita: T8, T11.
  Cumple: RF-TAL-54, EX-14. Hecho cuando: la vista previa dice lo mismo que el aviso,
  letra por letra, y sin cifra se lee desde cuándo sale. (hecha por FA, 2026-12-30)
- [x] T13 Las capturas con la maqueta al lado, el peso y el visto bueno de FA. Necesita:
  T12. Cumple: EX-08, EX-18. Hecho cuando: FA aprobó a 1440 y a 375 px, axe no halla
  faltas y la web no supera su techo. (hecha por FA, 2026-12-30)

## Solicitud 3: Inicio, cuando R51 esté en main

- [ ] T14 La ruta de Inicio trae la cifra. Necesita: T8. Cumple: RF-TAL-58, RF-TAL-18,
  RF-TAL-04. Hecho cuando: un encargado no la recibe y, con RUC de persona, solo quien
  administra.
- [ ] T15 La cuarta cifra en la pantalla, y el visto bueno de FA. Necesita: T14. Cumple:
  RF-TAL-58, EX-14, EX-18. Hecho cuando: se ven tres o cuatro cifras a 375 y a 1440 px,
  sin mínimo dice «Se mide con el uso», y FA la aprobó con la maqueta al lado.
