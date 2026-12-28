# Tareas de «La comunidad se muda a la base nueva»

Autor: FA
Fecha: 2026-12-25

Cuatro etapas, en fila. Cada tarea empieza por su prueba, que falla. Cada
etapa cierra con su comprobación antes de empezar la siguiente. Las tareas que
dicen «un administrador» esperan a una persona: una sesión no lanza flujos, no
carga llaves y no une a `main`.

## Etapa 1: los cimientos

Deja la base pública con el esquema de la comunidad, cerrado y vacío. La
solicitud de reglas (T3 a T7) va primero y sola.

- [x] T1 El flujo «Contar la base vieja», en `.github/workflows/`, con su guion
  en `sistema/herramientas/comunidad/`. Abre una lectura que no puede escribir
  y deja en su resumen solo números: filas por tabla, instantes de carga
  distintos y cuántas marcas de «quitado». Cumple: RNF-SEG-05. Hecho cuando:
  pasa «RNF-SEG-05: el flujo que cuenta la base vieja solo lee y solo entrega
  números», y en rojo dice en una frase qué número falló. (hecha por FA, 2026-12-27)
- [ ] T2 La primera cuenta. Un administrador lanza el flujo. Necesita: T1.
  Cumple: RNF-SEG-05, RNF-PRI-06. Hecho cuando: el resultado queda anotado en
  `arquitectura/propuestas/bases-por-producto.md`, solo con números: cero en
  lo que escribe una persona, un solo instante de carga y cuántas marcas hay.
  Si no da cero, la mudanza se detiene. Si hay marcas, este plan se cambia
  antes de T47.
- [ ] T3 BD-15, regla 6: los permisos de la comunidad en la lista de
  `paquetes/base/destinos.ts`, con dueño «talento-comunidad», y en la base 02.
  Cumple: BD-15. Hecho cuando: pasa la prueba de destinos contra la base 02
  con los permisos nuevos.
- [ ] T4 BD-16: las 12 tablas de control de la comunidad en la lista cerrada
  del verificador nuevo, marcadas «llegan con la etapa 1», y las que apuntan
  afuera en su lista de excepciones, una por una y con su porqué. En la base
  02, las 4 del correo pasan a «llegan después». Cumple: BD-16. Hecho cuando:
  pasa «BD-16: las doce tablas de control de la comunidad están en la lista
  cerrada, y ninguna otra».
- [ ] T5 BD-05, BD-09 y BD-14 en la base 02: el permiso del programa, el
  sello sin cuenta y el dueño de las puertas de la comunidad. Con la regla
  nueva del verificador: toda puerta del esquema `comunidad` empieza por
  exigir persona o exigir servicio. Cumple: BD-05, BD-09, BD-14. Hecho cuando:
  la regla frena su violación de prueba y deja pasar su caso bueno.
- [ ] T6 La regla nueva del verificador: el permiso de la comunidad no tiene
  nada fuera de su lista, y las tablas comunes de la comunidad llevan el sello
  sin cuenta. Necesita: T5. Cumple: BD-05, BD-09. Hecho cuando: la regla frena
  sus dos violaciones de prueba.
- [ ] T7 La base 05, `CLAUDE.md` y `.claude/rules/servidor.md`: las páginas
  que arma el servidor y las rutas públicas de la comunidad, dichas como
  excepción, y dónde vive el módulo. Cumple: BD-16. Hecho cuando: los tres
  documentos dicen lo mismo y `pnpm verificar` pasa.
- [ ] T8 La lista de pares y su prueba, en `herramientas/`: los 251 casos de
  la base y los del programa, por archivo y nombre, todos «pendiente». Cumple:
  BD-16. Hecho cuando: la prueba falla si un caso de hoy no figura, si un par
  no existe o si un retiro no dice «correo» o «entrada vieja».
- [ ] T9 La primera migración: el esquema, los permisos, las dos ayudas que
  exigen persona o servicio, el sello sin cuenta y `comunidad.pais` con el
  Perú. Necesita: T3, T4, T5, T6. Cumple: BD-01, BD-09, BD-14, BD-18. Hecho
  cuando: pasan «BD-14: una puerta de persona sin portero abierto se niega» y
  «BD-16: todo país de la comunidad tiene zona horaria vigente».
- [ ] T10 La segunda migración: los catálogos y los ajustes del Perú, con sus
  llaves a `comunidad.pais`. Necesita: T8, T9. Cumple: BD-01, BD-16, BD-18.
  Hecho cuando: sus casos tienen par y pasan, y pasa «BD-16: no existe un
  espacio, un ajuste ni una apertura de un país que la comunidad no conoce».
- [ ] T11 La tercera migración: los perfiles y el perfil reservado, apuntando
  a la cuenta única de Coddvisor. Necesita: T10. Cumple: BD-01, BD-16, BD-18.
  Hecho cuando: los 5 casos del perfil reservado y los de perfiles tienen par
  y pasan.
- [ ] T12 La cuarta migración, sus tablas: las conversaciones, las fuentes,
  los conteos, las ediciones y las marcas, con el sello sin cuenta en las
  comunes. Necesita: T11. Cumple: BD-01, BD-09, BD-18. Hecho cuando: pasan
  «BD-01: cada tabla de la comunidad está registrada con su clase y lleva
  comentario en cada columna» y «BD-18: cada tabla de la comunidad lleva
  estado; retirar es cambiarlo, nunca borrar».
- [ ] T13 La cuarta migración, publicar y responder: sus puertas de persona,
  abiertas por el portero. Necesita: T12. Cumple: BD-14. Hecho cuando: sus
  casos de las conversaciones tienen par y pasan.
- [ ] T14 La cuarta migración, lo reservado: marcar, retirar, publicar sin
  firma y olvidar un perfil. Necesita: T13. Cumple: BD-14, BD-16. Hecho
  cuando: los 73 casos de las conversaciones tienen par y pasan.
- [ ] T15 Los permisos y el sello, probados de punta a punta. Necesita: T14.
  Cumple: BD-05, BD-09. Hecho cuando: pasan «BD-05: el permiso de la comunidad
  no lee ni ejecuta nada fuera de su lista», «BD-05: el permiso de Talento no
  lee ninguna tabla reservada de la comunidad» y «BD-09: publicar sin firma no
  deja la cuenta en ninguna columna que lee otro permiso».
- [ ] T16 Las fotos, los sellos y el inventario de datos personales con las
  tablas nuevas. Necesita: T15. Cumple: BD-15, CT-01, RNF-PRI-06. Hecho
  cuando: pasan «BD-15: la foto y el sello de la base del ERP no cambian»,
  «BD-16: la base del ERP nace sin esquema, tabla ni permiso de la comunidad»
  y la prueba del inventario.
- [ ] T17 El cierre de la etapa 1: el ensayo en una base como la real, la
  revisión adversaria y `pnpm verificar`. Necesita: T2, T16. Cumple: BD-15,
  CT-01. Hecho cuando: el ensayo aplica las cuatro migraciones sin faltas, la
  revisión no deja hallazgos abiertos y pasa «BD-15: las migraciones de la
  comunidad están solo en su carpeta y no nombran nada de otra base».

## Etapa 2: el contenido

Deja una base que, armada de nuevo, publica las mismas 111 direcciones.

- [ ] T18 La quinta migración, lo del equipo: la puerta que carga lo del
  equipo, con el instante como parámetro. Necesita: T17. Cumple: RNF-DIS-02,
  BD-14. Hecho cuando: los 46 casos de la carga del equipo tienen par y pasan.
- [ ] T19 La quinta migración, las guías: recibir, corregir y quitar una
  pregunta de una guía, y el turno de la copia. Necesita: T18. Cumple:
  RNF-DIS-02, BD-14. Hecho cuando: los 24 casos de la copia y los 4 de lo
  quitado tienen par y pasan.
- [ ] T20 Dos vueltas de la copia a la vez, en el arnés de carreras del
  servidor. Necesita: T19. Cumple: RNF-DIS-02. Hecho cuando: de dos pedidos
  del turno en el mismo instante, uno solo lo recibe.
- [ ] T21 La sexta migración: seguir y los avisos dentro de la comunidad, sin
  el correo. Necesita: T14. Cumple: BD-14, BD-16. Hecho cuando: cada uno de
  los 39 casos de seguir y avisos tiene par y pasa, o figura retirado por
  «correo».
- [ ] T22 La herramienta que arma la carga pasa a `herramientas/`, con sus
  casos. Cumple: RNF-DIS-02. Hecho cuando: sus casos pasan en vitest y arma la
  misma carga que hoy desde `comunidad-contenido-inicial.md`.
- [ ] T23 La séptima migración: los 15 espacios y las 94 preguntas de ejemplo,
  con su instante de carga. Necesita: T2, T18, T22. Cumple: RNF-DIS-02, BD-16.
  Hecho cuando: los 10 casos de las preguntas de ejemplo tienen par y pasan, y
  pasa «RNF-DIS-02: cargar el contenido dos veces deja las mismas 94
  conversaciones, con el mismo instante».
- [ ] T24 La octava migración: la apertura del Perú, para leer. Necesita: T21,
  T23. Cumple: BD-16. Hecho cuando: pasa «BD-16: con la apertura del Perú,
  leer está abierto y toda puerta que escribe responde cerrada».
- [ ] T25 Las mismas direcciones, en una base de prueba. Necesita: T24.
  Cumple: BD-16. Hecho cuando: pasa «BD-16: la base armada de nuevo publica
  las mismas 111 direcciones del mapa del 25-dic-2026».
- [ ] T26 Los pares de la base, completos. Necesita: T25. Cumple: BD-16. Hecho
  cuando: ninguno de los 251 casos de la base queda «pendiente» en la lista de
  pares.
- [ ] T27 Las fotos, los sellos y el inventario, otra vez. Necesita: T26.
  Cumple: BD-15, CT-01, RNF-PRI-06. Hecho cuando: pasan las pruebas de T16 con
  las ocho migraciones.
- [ ] T28 El cierre de la etapa 2: el ensayo en una base como la real, la
  revisión adversaria y `pnpm verificar`. Necesita: T20, T27. Cumple: BD-15,
  CT-01. Hecho cuando: armar dos veces seguidas no cambia nada en el ensayo y
  la revisión no deja hallazgos abiertos.

## Etapa 3: el programa

Deja la comunidad nueva respondiendo en una dirección que no es pública.

- [ ] T29 El módulo `modulos/comunidad/`: su forma, sus contratos y su página
  `arquitectura/modulos/comunidad.md`. Necesita: T7. Cumple: BD-16. Hecho
  cuando: pasa la revisión de fronteras entre módulos.
- [ ] T30 El dominio de la comunidad, con sus pruebas, en vitest. Necesita:
  T29. Cumple: BD-16. Hecho cuando: sus casos tienen par y pasan.
- [ ] T31 Las frases de las páginas pasan al catálogo de textos. Necesita:
  T29. Cumple: BD-16. Hecho cuando: una prueba compara cada frase del catálogo
  con la de hoy, letra por letra, y pasa.
- [ ] T32 Las lecturas: las tres listas, una conversación y la búsqueda,
  contra la base pública. Necesita: T28, T30. Cumple: BD-05. Hecho cuando: sus
  casos tienen par y pasan con el permiso de la comunidad.
- [ ] T33 Las puertas de servicio desde el programa: el caso de una
  conversación, su descripción y la tanda del mapa. Necesita: T32. Cumple:
  BD-14, BD-05. Hecho cuando: sus casos tienen par y pasan sin ninguna firma.
- [ ] T34 Las páginas: la lista, la conversación y los espacios. Necesita:
  T31, T33. Cumple: RNF-DIS-03. Hecho cuando: las 44 pruebas de las páginas
  pasan sin cambiar lo que esperan.
- [ ] T35 El mapa, las indicaciones para buscadores, y las respuestas «no
  existe» y «ya no está». Necesita: T34. Cumple: RNF-DIS-03. Hecho cuando: sus
  casos tienen par y pasan.
- [ ] T36 La copia de las guías desde el programa. Necesita: T33. Cumple:
  RNF-DIS-02, RNF-DIS-03. Hecho cuando: pasa «RNF-DIS-03: si el sitio no
  responde, la copia no quita nada y las páginas siguen».
- [ ] T37 Las rutas y la función `comunidad`, con su secreto de puerta.
  Necesita: T35, T36. Cumple: RNF-DIS-03, BD-05. Hecho cuando: pasa
  «RNF-DIS-03: si la base no da turno, la página pide intentarlo otra vez y no
  muestra ningún dato», y sin el secreto la función no responde.
- [ ] T38 El permiso con que entra la comunidad, con su tope, en la
  preparación de la base pública. Necesita: T37. Cumple: BD-05. Hecho cuando:
  pasa, en el arnés de carreras, «BD-05: el permiso con que entra la comunidad
  tiene tope y solo toma el de la comunidad».
- [ ] T39 El reloj de la copia en la base pública, y la revisión de «la copia
  no corre hace varias horas». Necesita: T37. Cumple: RNF-DIS-02, RNF-DIS-03.
  Hecho cuando: la tarea queda programada una vez aunque se programe dos, y la
  revisión avisa con una copia atrasada de prueba.
- [ ] T40 La herramienta «Comparar la comunidad»: el recorrido y la
  comparación de a pares. Cumple: RNF-DIS-03. Hecho cuando: sus pruebas
  reconocen las dos diferencias admitidas, y frenan una letra cambiada, una
  dirección que falta y una que sobra.
- [ ] T41 El flujo de comparar, que guarda la foto de la comunidad vieja.
  Necesita: T40. Cumple: RNF-DIS-03. Hecho cuando: su informe dice «cero
  diferencias» o lista cuáles, en palabras de una persona.
- [ ] T42 La función nueva se publica con las demás del proyecto público. Un
  administrador carga su secreto. Necesita: T37, T38, T39. Cumple: BD-05,
  RNF-DIS-03. Hecho cuando: la función responde en su dirección con el
  secreto, y sin él no.
- [ ] T43 La prueba de carga y el número del tope, que fija un administrador
  en una solicitud. Necesita: T42. Cumple: BD-05, RNF-DIS-03. Hecho cuando:
  con la comunidad en su tope, Talento sigue entrando.
- [ ] T44 El cierre de la etapa 3: la primera comprobación completa, los pares
  del programa, la revisión adversaria y `pnpm verificar`. Necesita: T41, T43.
  Cumple: BD-16, RNF-DIS-03. Hecho cuando: la comprobación no encuentra
  ninguna diferencia fuera de las dos admitidas y ningún caso queda
  «pendiente» en la lista de pares.

## Etapa 4: el cambio y el reposo

Deja la dirección pública saliendo de la base nueva, y la vieja en reposo.

- [ ] T45 El destino nuevo del Worker: dirección y secreto propios para la
  comunidad, y el dato que dice `vieja` o `nueva`, en `vieja`. Necesita: T44.
  Cumple: RNF-DIS-02, RNF-DIS-03. Hecho cuando: pasan «RNF-DIS-02: el cambio
  aplicado dos veces deja el mismo destino» y «RNF-DIS-03: si la función nueva
  no responde, el Worker sirve su aviso», y `npm run verificar` pasa dentro de
  `sistema/`.
- [ ] T46 El reloj del Worker queda atado a la función vieja, no al destino de
  las páginas. Necesita: T45. Cumple: RNF-DIS-02. Hecho cuando: con el dato en
  `nueva`, la prueba del reloj sigue despertando a la vieja.
- [ ] T47 La segunda cuenta. Un administrador lanza el flujo. Necesita: T2,
  T44. Cumple: RNF-SEG-05, RNF-PRI-06. Hecho cuando: da cero en lo que escribe
  una persona y las mismas marcas que la primera. Si hay marcas, ya entraron a
  la base nueva por su puerta, como diga el cambio de este plan.
- [ ] T48 El ensayo del cambio, ida y vuelta. Necesita: T46, T47. Cumple:
  RNF-DIS-02, RNF-DIS-03. Hecho cuando: la comprobación da cero diferencias no
  admitidas en cada punta, y queda anotado aquí con su fecha.
- [ ] T49 El cambio: la solicitud de una línea, que une un administrador.
  Necesita: T48. Cumple: RNF-DIS-03, RNF-PRI-06. Hecho cuando:
  comunidad.coddvisor.com responde desde la base pública, la comprobación
  sigue en cero y el inventario dice que los datos viven en las dos bases.
- [ ] T50 El fin de la ventana que fijó el administrador: la comprobación
  corre otra vez, contra la foto de la vieja. Necesita: T49. Cumple:
  RNF-DIS-03. Hecho cuando: no encuentra ninguna diferencia fuera de las dos
  admitidas.
- [ ] T51 El reposo, en el Worker: deja de despertar a la vieja y pierde ese
  destino. Necesita: T50. Cumple: RNF-DIS-03, RNF-SEG-05. Hecho cuando: pasa
  «RNF-DIS-03: el Worker no tiene destino de la base vieja».
- [ ] T52 El reposo, en los flujos: los cinco que cambian la base vieja
  pierden sus disparadores y llevan una nota con la fecha y el porqué.
  Necesita: T50. Cumple: RNF-SEG-05. Hecho cuando: pasa «RNF-SEG-05: ningún
  flujo activo usa el entorno de la base vieja, salvo el del Worker».
- [ ] T53 Los documentos, al día: las tres condiciones, el `op_id` y la llave
  del programa en `comunidad-etapa-4.md`; la mudanza hecha y el apagado
  pendiente en `bases-por-producto.md`; el correo «llega después» en las
  propuestas de la comunidad; y el inventario con la base vieja en reposo.
  Necesita: T51, T52. Cumple: RNF-PRI-06, BD-16. Hecho cuando: pasa la prueba
  del inventario y cada documento de la sección 7 de la especificación dice lo
  nuevo.
- [ ] T54 El cierre: la verificación de los dos lugares. Necesita: T53.
  Cumple: BD-15, CT-01. Hecho cuando: `pnpm verificar` en la raíz y
  `npm run verificar` dentro de `sistema/` pasan, con su código de salida a
  la vista.
