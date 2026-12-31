# Talento publica lo más nuevo en verde: las tareas

Autor: FA
Fecha: 2026-12-30

Plan: `plan.md`. Van en cuatro solicitudes: T1 a T6, T7 y T8, T9 a T14, y T15 con T16.

## Solicitud 1: la herramienta, que todavía nadie usa

- [x] T1 La lista de lo que publica Talento, en su archivo, igual a la del arranque
  de hoy. Cumple: RNF-PRO-05. Hecho cuando: una prueba compara las dos listas y falla
  si se separan, mientras existan las dos. (hecha por FA, 2026-12-30)
- [x] T2 Elegir la versión más nueva en verde de la historia de `main`. Necesita: T1.
  Cumple: RNF-PRO-01, RNF-SEG-02. Hecho cuando: pasan los casos de la última en
  verde, la última en prueba o fallida, la corrida repetida, tres uniones seguidas,
  la revisión diaria y una versión que no está en `main`. (hecha por FA, 2026-12-30)
- [x] T3 No ir hacia atrás, con lo último que se anotó. Necesita: T2. Cumple:
  RNF-PRO-01, RNF-SEG-02. Hecho cuando: ni sola ni a mano elige una anterior a la
  anotada, sin nada anotado elige la más nueva, y una anotación de otro autor no
  cuenta. (hecha por FA, 2026-12-30)
- [x] T4 No publicar lo que no cambió; a mano, siempre. Necesita: T1, T3. Cumple:
  RNF-PRO-01, RNF-PRO-05. Hecho cuando: una guía o algo solo de gestión no publica,
  lo de la base de Talento sí, y una versión ya anotada sale solo a mano. (hecha por FA, 2026-12-30)
- [x] T5 El archivo del flujo tiene que ser el que corre. Necesita: T2. Cumple:
  RNF-PRO-01. Hecho cuando: con otro archivo no elige y dice qué falta. (hecha por FA, 2026-12-30)
- [x] T6 Lo que dice la corrida, y las fallas. Necesita: T3, T4, T5. Cumple:
  RNF-PRO-01. Hecho cuando: si no publica dice por qué, recuerda un intento que no
  salió bien y cómo lanzarlo, y si GitHub no responde o la lista llega vacía termina
  en rojo. (hecha por FA, 2026-12-30)

## Solicitud 2: el ensayo, que no publica

- [x] T7 El flujo de ensayo, con el arranque, la fila y la herramienta de verdad, y sin
  llaves. Necesita: T6. Cumple: RNF-PRO-01, RNF-SEG-02. Hecho cuando: las pruebas del
  flujo piden el filtro de rama, el origen del aviso, una fila que no cancela ni pierde
  turnos, y que no nombre ninguna llave ni una orden que publique. (hecha por FA, 2026-12-30)
- [x] T8 Mirar el ensayo con uniones de verdad. Necesita: T7. Cumple: RNF-PRO-01. Hecho
  cuando: quedó anotado aquí, con fecha, si despertó con cada unión, si dos seguidas
  hicieron fila, con qué nombre firma GitHub y qué versiones habrían salido.
  Lo que mostró, el 30-dic-2026 de 19:12 a 19:54, hora de Lima:
  - Despertó con las cinco uniones que terminaron de probarse (`3ac3eba`, `d8b924d`,
    `cbc0d62`, `cf3e33d` y `4dd9752`), una corrida por cada una.
  - La primera no eligió nada: esa versión no traía el archivo del ensayo. Las otras
    cuatro eligieron la más nueva en verde y la anotaron. Habrían salido las cuatro.
  - Las corridas 4 y 5 hicieron fila: la quinta nació a las 19:49:57, cuando la cuarta
    seguía, y su primer trabajo nació a las 19:50:12, un segundo después de que la cuarta
    terminó. Ninguna se canceló.
  - GitHub firma las anotaciones con `github-actions[bot]`.
  - No se vio una fila de tres o más. (hecha por FA, 2026-12-30)

## Solicitud 3: el flujo que publica

- [x] T9 El arranque, la guarda de `main` en los cuatro trabajos y la fila de toda la
  corrida. Necesita: T8. Cumple: RNF-PRO-01, RNF-SEG-02. Hecho cuando: las pruebas
  piden lo mismo que en T7, y a mano desde otra rama no corre nada. (hecha por FA, 2026-12-30)
- [x] T10 Elegir, esperar a las migraciones y elegir otra vez, en el mismo trabajo y sin
  llaves. Necesita: T9. Cumple: RNF-PRO-05, RNF-SEG-02. Hecho cuando: las pruebas piden
  ese orden, que sin nada que publicar no espere, ningún permiso de escribir y que
  ninguna orden use un dato del aviso. (hecha por FA, 2026-12-30)
- [x] T11 Anotar antes de publicar y cerrar al final, sin bajar código. Necesita: T10.
  Cumple: RNF-PRO-01, RNF-SEG-02. Hecho cuando: las pruebas piden `auto_merge` en no,
  ninguna otra revisión, la respuesta 201 y que solo esos dos trabajos escriban. (hecha por FA, 2026-12-30)
- [x] T12 Publicar la versión elegida, sin las 17 condiciones de la revisión de vigencia,
  y que una corrida repetida se niegue. Necesita: T11. Cumple: RNF-PRO-01, RNF-SEG-02.
  Hecho cuando: `desplegar` baja esa versión y ninguna otra, no queda ningún
  `steps.vigente`, y repetir una corrida ni anota, ni publica, ni cambia cómo terminó
  la anterior. (hecha por FA, 2026-12-30)
- [x] T13 Los avisos y los documentos: los que mandan a «correr otra vez» dicen «Run
  workflow, rama main», y los que cuentan cuándo se publica dicen lo nuevo
  (`publicar-al-unir.md`, `arquitectura/talento/CLAUDE.md`, la especificación y el
  plan de R9, `empleo.md`). Necesita: T12. Cumple: RNF-PRO-01. Hecho cuando: ningún
  documento vigente dice que una unión cancela la publicación anterior. (hecha por FA, 2026-12-30)
- [x] T14 La revisión adversaria del flujo. Necesita: T13. Cumple: RNF-SEG-02,
  RNF-PRO-01. Hecho cuando: cada hallazgo está corregido con su prueba, o anotado con
  su motivo. (hecha por FA, 2026-12-30)

## Solicitud 4: lo que quedó sin uso, y mirarlo de verdad

- [ ] T15 Quitar el ensayo, `--en-verde` y la comparación de las dos listas, y poner al
  día los `LEEME.md` de `aplicaciones/` y `aplicaciones/servidor/supabase/`. Necesita:
  T14. Cumple: RNF-PRO-01. Hecho cuando: nada los nombra y las pruebas pasan.
- [ ] T16 Mirar las primeras publicaciones de verdad. Necesita: T14. Cumple: RNF-PRO-01.
  Hecho cuando: quedó anotado aquí, con fecha, que dos uniones seguidas publicaron sin
  cancelarse y que una guía no publicó.
