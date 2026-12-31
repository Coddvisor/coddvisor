# R59 Las pantallas de quien busca trabajo, como la maqueta: las tareas

Autor: FA
Fecha: 2026-12-30

Cada prueba se escribe antes que su código y falla. Ninguna solicitud se une sin que FA
haya visto cada pantalla junto a la maqueta, a 375 y a 1440 px, en claro y en oscuro.

## Solicitud 1: lo común

T4 a T8 parten de la campana de R56, que cambió la misma cabecera y ya está en `main`.

- [x] T1 El comparador abre `prototipos/talento/` con quien corresponde y a 375 y 1440 px.
  Cumple: RF-TAL-66. Hecho cuando: deja las capturas de las pantallas de esta ronda lado a
  lado y falla si una no abre. (hecha por FA, 2026-12-30)
- [x] T2 El título y su bajada van juntos, con la acción a la derecha y su ícono. Cumple:
  RF-TAL-66, EX-08. Hecho cuando: `encabezado.e2e.ts` lo mide a 375 y a 1440 px. (hecha por FA, 2026-12-30)
- [x] T3 El título de tarjeta, la letra de las píldoras y la medida de lectura de 560 px,
  como tokens. Cumple: EX-08, EX-17, EX-18. Hecho cuando: las clases congeladas dicen lo
  nuevo y cada píldora mide 48 px de alto. (hecha por FA, 2026-12-30)
- [x] T4 Las pruebas del marco piden lo nuevo: los bordes, «Entrar» arriba y el pie.
  Cumple: RF-TAL-66, EX-33. Hecho cuando: fallan por eso y no por otra cosa. (hecha por FA, 2026-12-30)
- [x] T5 La cabecera y el pie van de lado a lado, y el contenido queda centrado. Necesita:
  T4. Cumple: RF-TAL-66, EX-33. Hecho cuando: el logo y el pie están en el mismo lugar en
  todas las rutas. (hecha por FA, 2026-12-30)
- [x] T6 Quien no entró tiene «Entrar» arriba también en el celular. Necesita: T4. Cumple:
  RF-TAL-66, EX-18. Hecho cuando: mide 48 px y un lector de pantalla lee su nombre. (hecha por FA, 2026-12-30)
- [x] T7 El pie dice qué es Talento y lleva a «Para negocios» y al libro, también en el CV.
  Necesita: T5. Cumple: RF-TAL-66, RF-TAL-19. Hecho cuando: «Para negocios» abre sin
  recargar y un perfil a medio escribir no se pierde. (hecha por FA, 2026-12-30)
- [x] T8 El pie ofrece «Privacidad» solo si su página se armó. Necesita: T7. Cumple:
  RF-TAL-66. Hecho cuando: `paginas-legales.e2e.ts` pasa con la página y sin ella. (hecha por FA, 2026-12-30)
- [ ] T9 El cierre: el peso, los revisores y las capturas, también de Mi negocio, Mi
  perfil, Postulantes y Mis avisos, antes y después. Necesita: T1, T2, T3, T6, T8. Cumple:
  RF-TAL-66, EX-20. Hecho cuando: FA dio su visto bueno y `peso.e2e.ts` pasa sin subir el
  techo.

## Solicitud 2: la ficha y postular

- [ ] T10 Las pruebas de la ficha clara, con todo lo que hoy tiene. Necesita: T3. Cumple:
  RF-TAL-66, RF-TAL-07. Hecho cuando: piden reportar, la razón social, el plazo y qué verá
  el negocio, y fallan por el fondo y el orden.
- [ ] T11 Las etiquetas del catálogo aceptan un ícono. Cumple: EX-08, EX-18. Hecho cuando:
  su historia lo muestra en claro y en oscuro, sin faltas de axe.
- [ ] T12 La ficha en una columna y sobre fondo claro, con el negocio arriba y el sueldo
  grande. Necesita: T10, T11. Cumple: RF-TAL-66, RF-TAL-07. Hecho cuando: los casos de T10
  pasan, también con un negocio de persona, que va sin nombre.
- [ ] T13 La barra con «Quiero postular» queda a la vista. Necesita: T12. Cumple: RF-TAL-66,
  EX-10. Hecho cuando: no tapa lo último de la página a 320 px ni con poco alto.
- [ ] T14 El panel empieza con «Así le verá el negocio», que baja recién al tocar. Necesita:
  T13. Cumple: RF-TAL-66, EX-20. Hecho cuando: muestra lo mismo que se envía, y lo aceptado
  en un aviso no pasa a otro.
- [ ] T15 «Enviar postulación» en ámbar, solo en ese panel. Necesita: T14. Cumple:
  RF-TAL-66, EX-10. Hecho cuando: hay un solo ámbar con el panel abierto y los demás
  paneles siguen sin ninguno.
- [ ] T16 El cierre: la revisión adversaria, el peso y las capturas. Necesita: T9, T15.
  Cumple: RF-TAL-66, EX-18, EX-20. Hecho cuando: FA dio su visto bueno y no queda ningún
  hallazgo que se reproduzca.

## Solicitud 3: el Inicio y las entradas

- [ ] T17 Vuelven los 12 casos del aviso al lado que R36 quitó, y siguen los de página a
  página en el celular. Necesita: T12. Cumple: RF-TAL-66, RF-TAL-07. Hecho cuando: fallan
  porque el aviso no está al lado.
- [ ] T18 La tarjeta chica: el sueldo primero y cuántas opciones más hay. Cumple: RF-TAL-07,
  RF-TAL-66. Hecho cuando: `tarjeta-de-aviso.test.tsx` pasa y nunca dice el negocio.
- [ ] T19 La lista es la página madre y el aviso elegido va en la dirección. Necesita: T17.
  Cumple: RF-TAL-66. Hecho cuando: «Atrás» vuelve al anterior sin mover la lista.
- [ ] T20 El aviso al lado, con su error y con la tableta que gira. Necesita: T18, T19.
  Cumple: RF-TAL-66, RF-TAL-07. Hecho cuando: los casos de T17 pasan.
- [ ] T21 En la computadora, el primero ya está abierto. Necesita: T20. Cumple: RF-TAL-66.
  Hecho cuando: no cambia la dirección, y en el celular se ve la lista.
- [ ] T22 La línea de pasos en fila, con el nombre de cada uno. Cumple: EX-08, EX-18. Hecho
  cuando: su historia se lee en claro, en oscuro y con lector de pantalla.
- [ ] T23 La portada habla de conseguir trabajo y saluda encima del título. Cumple:
  RF-TAL-66, RF-TAL-07, EX-20. Hecho cuando: `portada-sin-esperar.e2e.ts` pasa sin cambiar
  sus medidas, también con un nombre largo a 320 px.
- [ ] T24 La tarjeta de la portada: la postulación más avanzada, o un ejemplo que lo dice.
  Necesita: T22, T23. Cumple: RF-TAL-66. Hecho cuando: nadie ve el ejemplo si tiene una
  suya, y la prueba del orden cubre cada situación.
- [ ] T25 Los tres pasos pasan a «Para negocios», y Entrar junta su título y su bajada.
  Necesita: T2, T23. Cumple: RF-TAL-66. Hecho cuando: `entrar.e2e.ts` los encuentra ahí y el
  Inicio ya no los tiene.
- [ ] T26 Ninguna pantalla muestra lo que Talento no hace: guardar, buscar, fotos ni mapa.
  Necesita: T20, T24. Cumple: RF-TAL-66. Hecho cuando: `inicio-de-quien-busca.e2e.ts` lo
  comprueba.
- [ ] T27 El cierre: la revisión adversaria, el peso, las capturas y una persona sin
  contexto técnico que dice cuánto paga un aviso y cómo postular. Necesita: T16, T21, T25,
  T26. Cumple: RF-TAL-66, EX-20. Hecho cuando: FA dio su visto bueno y lo que dijo esa
  persona está en la solicitud.

## Solicitud 4: lo de la persona y la cabecera pegada

- [ ] T28 Mis postulaciones dice «Lo que sigue» en las abiertas, en lugar de la nota de hoy.
  Necesita: T2. Cumple: RF-TAL-66. Hecho cuando: hay un caso por situación, y una terminada
  no promete nada.
- [ ] T29 Mi cuenta con los títulos y los espacios de la maqueta. Necesita: T3. Cumple:
  RF-TAL-66. Hecho cuando: `cuenta.e2e.ts` pasa y no se perdió ninguna tarjeta.
- [ ] T30 Registre su negocio, de dos en dos en la computadora. Necesita: T3. Cumple:
  RF-TAL-66, EX-08. Hecho cuando: en el celular va uno por renglón y con el teclado se
  recorre en orden.
- [ ] T31 Las pruebas de la cabecera pegada, en cada ruta. Necesita: T5. Cumple: RF-TAL-66,
  EX-18. Hecho cuando: fallan porque hoy se va al bajar.
- [ ] T32 La cabecera se queda arriba y lo demás que se pega va debajo de ella, también en
  Postulantes. Necesita: T31. Cumple: RF-TAL-66, EX-18, EX-33. Hecho cuando: no tapa lo que
  se enfoca con el teclado, tampoco a 320 px ni con un celular echado.
- [ ] T33 Las fechas en palabras en las pantallas de esta ronda, con las piezas de R43.
  Espera a que #855 esté en `main`. Cumple: RF-TAL-66, EX-19. Hecho cuando: «Hoy», «Ayer»,
  otro día y otro año se leen bien, y las que llevan hora siguen igual.
- [ ] T34 Las mismas fechas en las pantallas de las demás sesiones, sin cambiarles nada más.
  Necesita: T33. Cumple: RF-TAL-66, EX-19. Hecho cuando: `fechas-en-palabras.test.ts` no
  halla ninguna en cifras fuera de lo permitido.
- [ ] T35 El cierre: el peso, las capturas de todas las pantallas, la lista de diferencias
  que quedan con su porqué, y «Lo que se decidió en R59» en `empleo.md`. Necesita: T27, T28,
  T29, T30, T32, T34. Cumple: RF-TAL-66, RF-TAL-19, EX-17, EX-20. Hecho cuando: FA dio su visto
  bueno y cada diferencia es una función que falta, una regla que gana o una decisión suya.
