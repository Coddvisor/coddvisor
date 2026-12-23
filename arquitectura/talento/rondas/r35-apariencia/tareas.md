# Tareas de R35 Apariencia

Autor: FA
Fecha: 2026-12-23

Van en una solicitud de código. Nada se publica con claro de fábrica sin la
tarjeta (decisión 4 del plan). T5 y T6 esperan a que las píldoras de la
solicitud 660 estén en `main`.

- [x] T1 El ayudante que pone el modo y comprueba que la página quedó en él, en
  `revisar.ts`, `recorrido.e2e.ts` y `comparar.ts`. Cumple: RF-TAL-19, EX-18.
  Hecho cuando: las revisiones de axe en oscuro pasan con el ayudante, y falla
  si la página se queda clara. (hecha por FA, 2026-12-23)
- [x] T2 `apariencia.ts`: la clave, los tres valores, leer, elegir y seguir a
  otra pestaña. Primero su prueba de unidad. Cumple: RF-TAL-43. Hecho cuando:
  pasan los casos de un valor desconocido y de un navegador que no deja
  guardar. (hecha por FA, 2026-12-23)
- [x] T3 El archivo de antes de pintar y el complemento que lo pone en la
  cabecera, también en desarrollo. Primero la prueba de la web construida.
  Necesita: T2. Cumple: RF-TAL-43. Hecho cuando: esa prueba lo encuentra antes
  de los estilos y del programa, fuera de las marcas, y la prueba de unidad
  dice que coincide con `apariencia.ts`. (hecha por FA, 2026-12-23)
- [x] T4 Claro de fábrica. Necesita: T1, T3. Cumple: RF-TAL-43, EX-18. Hecho
  cuando: con el dispositivo en oscuro la página abre clara, con «oscuro»
  guardado y el programa retenido ya está oscura, y la prueba de peso pasa sin
  subir su techo. (hecha por FA, 2026-12-23)
- [x] T5 `Eleccion` avisa al elegir y muestra la elegida que se le dice, con su
  historia y su prueba en el navegador. Cumple: EX-08, EX-18. Hecho cuando: con
  las flechas del teclado cambia la elegida y se avisa una sola vez. (hecha por FA, 2026-12-23)
- [x] T6 La tarjeta «Apariencia» en «Mi cuenta», con sus textos. Necesita: T4,
  T5. Cumple: RF-TAL-43, RF-TAL-19, EX-08. Hecho cuando: pasan en
  `apariencia.e2e.ts` los casos de elegir, recargar, salir y seguir al
  dispositivo. (hecha por FA, 2026-12-23)
- [x] T7 Los demás casos: ningún pedido lleva la elección, sigue al olvidar los
  datos, el aviso de que no se pudo guardar, otra pestaña y axe en las tres.
  Necesita: T6. Cumple: RF-TAL-43, RF-TAL-19. Hecho cuando: `apariencia.e2e.ts`
  cubre todos los casos de RF-TAL-43. (hecha por FA, 2026-12-23)
- [x] T8 El cartel impreso sale claro con la página en oscuro. Cumple:
  RF-TAL-43. Hecho cuando: la prueba de `cartel.e2e.ts` lo comprueba. (hecha por FA, 2026-12-23)
- [x] T9 La tarjeta en la maqueta `prototipos/talento-rediseno/`. Necesita: T6.
  Cumple: EX-08. Hecho cuando: «Mi cuenta» de la maqueta la muestra y las
  pruebas de la maqueta pasan. (hecha por FA, 2026-12-23)
- [x] T10 La revisión de pantallas, a 375 y a 1280 px, en claro y en oscuro.
  Necesita: T7, T8, T9. Cumple: EX-18. Hecho cuando: cada hallazgo está
  corregido o anotado con su motivo. (hecha por FA, 2026-12-23)
