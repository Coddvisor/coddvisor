# Talento publica lo más nuevo en verde: las tareas

Autor: FA
Fecha: 2026-12-30

Plan: `plan.md`. Van en tres solicitudes: T1 a T6, T7 a T12, y T13 con T14.

## Solicitud 1: la herramienta, que todavía nadie usa

- [ ] T1 La lista de lo que publica Talento, en su archivo, igual a la del arranque
  de hoy. Cumple: RNF-PRO-05. Hecho cuando: una prueba compara las dos listas y falla
  si se separan, mientras existan las dos.
- [ ] T2 Elegir la versión más nueva en verde de la historia de `main`. Necesita: T1.
  Cumple: RNF-PRO-01, RNF-SEG-02. Hecho cuando: pasan los casos de la última en
  verde, la última en prueba o fallida, la corrida repetida, tres uniones seguidas y
  una versión que no está en `main`.
- [ ] T3 No ir hacia atrás, con lo último que se anotó. Necesita: T2. Cumple:
  RNF-PRO-01, RNF-SEG-02. Hecho cuando: ni sola ni a mano elige una anterior a la
  anotada, sin nada anotado elige la más nueva, y una anotación de otro autor no
  cuenta.
- [ ] T4 No publicar lo que no cambió; a mano, siempre. Necesita: T1, T3. Cumple:
  RNF-PRO-01, RNF-PRO-05. Hecho cuando: una guía o algo solo de gestión no publica,
  lo de la base de Talento sí, y una versión ya anotada sale solo a mano.
- [ ] T5 El archivo del flujo tiene que ser el que corre. Necesita: T2. Cumple:
  RNF-PRO-01. Hecho cuando: con otro archivo no elige y dice qué falta.
- [ ] T6 Lo que dice la corrida, y las fallas. Necesita: T3, T4, T5. Cumple:
  RNF-PRO-01. Hecho cuando: si no publica dice por qué, recuerda un intento que no
  salió bien y cómo lanzarlo, y si GitHub no responde o la lista llega vacía termina
  en rojo.

## Solicitud 2: el flujo

- [ ] T7 El arranque, la guarda de `main` en los cuatro trabajos y la fila de toda la
  corrida. Necesita: T6. Cumple: RNF-PRO-01, RNF-SEG-02. Hecho cuando: las pruebas
  del flujo piden los dos arranques, el filtro de rama, el origen del aviso, y una
  fila que no cancela ni pierde turnos.
- [ ] T8 Esperar a las migraciones y elegir, en el mismo trabajo y sin llaves.
  Necesita: T7. Cumple: RNF-PRO-05, RNF-SEG-02. Hecho cuando: las pruebas piden los
  dos pasos seguidos, sin permiso de escribir, y que ninguna orden use un dato del
  aviso.
- [ ] T9 Anotar antes de publicar y cerrar al final, sin bajar código. Necesita: T8.
  Cumple: RNF-PRO-01, RNF-SEG-02. Hecho cuando: las pruebas piden `auto_merge` en no,
  ninguna otra revisión, la respuesta 201 y que solo esos dos trabajos escriban.
- [ ] T10 Publicar la versión elegida, y que una corrida repetida se niegue.
  Necesita: T9. Cumple: RNF-PRO-01, RNF-SEG-02. Hecho cuando: `desplegar` baja esa
  versión y ninguna otra, y repetir una corrida ni anota, ni publica, ni cambia cómo
  terminó la anterior.
- [ ] T11 Los avisos y los documentos: los que mandan a «correr otra vez» dicen «Run
  workflow, rama main», y los que cuentan cuándo se publica dicen lo nuevo
  (`publicar-al-unir.md`, `arquitectura/talento/CLAUDE.md`, la especificación y el
  plan de R9, `empleo.md`). Necesita: T10. Cumple: RNF-PRO-01. Hecho cuando: ningún
  documento vigente dice que una unión cancela la publicación anterior.
- [ ] T12 La revisión adversaria del flujo. Necesita: T11. Cumple: RNF-SEG-02,
  RNF-PRO-01. Hecho cuando: cada hallazgo está corregido con su prueba, o anotado con
  su motivo.

## Solicitud 3: lo que quedó sin uso, y mirarlo de verdad

- [ ] T13 Quitar `--en-verde` y la comparación de las dos listas, y poner al día los
  `LEEME.md` de `aplicaciones/` y `aplicaciones/servidor/supabase/`. Necesita: T12.
  Cumple: RNF-PRO-01. Hecho cuando: nada nombra la opción y las pruebas pasan.
- [ ] T14 Mirar las primeras uniones de verdad. Necesita: T12. Cumple: RNF-PRO-01.
  Hecho cuando: quedó anotado aquí, con fecha, que dos uniones seguidas publicaron
  sin cancelarse, con qué nombre firma GitHub la anotación, y que una guía no publicó.
