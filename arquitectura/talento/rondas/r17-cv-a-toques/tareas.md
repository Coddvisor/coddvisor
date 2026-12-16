# R17 CV a toques y mi primer trabajo: las tareas

Autor: FA
Fecha: 2026-12-16

Las tareas de `plan.md`, en tres solicitudes y en este orden. Cada una empieza
por su prueba, que nombra su requerimiento.

## S1, la maqueta, los datos y el PDF

- [ ] T1 Las pantallas del CV en `prototipos/talento-rediseno/`: la puerta, los dos caminos, la revisión y el guardado. Cumple: RF-TAL-29, EX-10.
  Hecho cuando: las pruebas de la maqueta pasan y la fundadora, o quien ella nombre, aprobó las capturas a 360 px en claro y en oscuro.
- [ ] T2 Las palabras del CV en `talento-cv.json`, con su entrada `@coddvisor/textos/cv`, y las pruebas de los textos que la miran. Necesita: T1. Cumple: RF-TAL-29, EX-01, EX-04, EX-19.
  Hecho cuando: las pruebas «todo texto del CV trata de usted y tiene menos de 25 palabras» y «ninguna clave queda sin usar» pasan con la entrada nueva.
- [ ] T3 `paises/pe/cv.json` y su generador: tarjetas de los nueve oficios y generales, las cuatro preguntas, tiempos, estudios, horarios y topes. Necesita: T2. Cumple: RF-TAL-29.
  Hecho cuando: pasan «cada oficio de la base tiene sus tarjetas o usa las generales», «ninguna pregunta ni tarjeta dice un parentesco ni a quién cuidó» y «lo generado es igual a la fuente», y la fundadora revisó las frases.
- [ ] T4 El modelo del CV y sus topes. Necesita: T3. Cumple: RF-TAL-29.
  Hecho cuando: pasan las pruebas de 3 trabajos, 6 tareas, 2 propias de 120 letras, los cuatro «no» sin secciones vacías y que «Todavía no» no lleva estudios.
- [ ] T5 El PDF: la letra, los anchos, partir líneas y lo que la letra no tiene. Necesita: T4. Cumple: RF-TAL-29.
  Hecho cuando: con `pdfjs-dist`, el CV más largo es una hoja con tildes y eñe y sin ningún dato vetado, y sin celular no lleva ninguno.

## S2, las pantallas

- [ ] T6 La ruta `/cv`, que baja lo suyo al entrar. Necesita: T3. Cumple: RF-TAL-29, RF-TAL-27, EX-20.
  Hecho cuando: en `peso.e2e.ts`, `/`, `/entrar` y `/no-existe` no traen ninguna tarjeta, `/cv` sí, y todas quedan bajo el techo.
- [ ] T7 El camino de quien ya trabajó, una pregunta por pantalla, con el paso en el historial y contado una sola vez. Necesita: T4, T6. Cumple: RF-TAL-29, EX-10, EX-12.
  Hecho cuando: pasan en pantalla «cocina sale sin ninguna marcada», «Otro ve las generales», «atrás no pierde lo escrito» y «cambiar de pregunta no cuenta otra visita».
- [ ] T8 «Mi primer trabajo» y las preguntas de todos. Necesita: T7. Cumple: RF-TAL-29, EX-18.
  Hecho cuando: pasan en pantalla el camino de las cuatro preguntas sin estudios y el de los cuatro «no».
- [ ] T9 Revisar, bajar y compartir, con la ayuda si no baja. Necesita: T5, T8. Cumple: RF-TAL-29, EX-04.
  Hecho cuando: en pantalla, una persona sin cuenta baja el PDF, puede corregir desde la revisión y sin nombre la pantalla la lleva a esa pregunta.
- [ ] T10 Guardar, seguir, borrar y borrar al olvidar la cuenta. Necesita: T7. Cumple: RF-TAL-29, EX-12.
  Hecho cuando: pasan «sin tocar Guardar no queda nada», «lo guardado se actualiza», «olvidar lo borra y salir no» y «sin espacio lo dice y el PDF se baja».

## S3, el cierre

- [ ] T11 Abierto el CV, ningún pedido salvo el contador, y sin red sigue. Necesita: T9, T10. Cumple: RF-TAL-29.
  Hecho cuando: la prueba llena el CV, va y vuelve a la página, baja el PDF y falla ante cualquier pedido; y sin red cambia de oficio y baja.
- [ ] T12 La puerta en el inicio y la invitación final, sin nada de lo escrito. Necesita: T11. Cumple: RF-TAL-29, EX-10.
  Hecho cuando: en pantalla, el inicio lleva al CV, y la invitación final lleva a Talento sin datos en la dirección.
- [ ] T13 El tipo de página `cv`, por una migración que solo agrega. Necesita: T6. Cumple: RF-TAL-29.
  Hecho cuando: la prueba de los catálogos del contador cuenta una visita a `/cv` como «cv» y el panel dice su nombre.
- [ ] T14 Accesibilidad, 360 px y las frases de la página. Necesita: T12. Cumple: RF-TAL-19, EX-18.
  Hecho cuando: `marco.e2e.ts` pasa con `/cv`, `revisar()` no encuentra faltas y las capturas a 360 px están en la solicitud.
- [ ] T15 Probarlo en un Android y un iPhone reales, también desde un enlace de un chat, y con cinco personas sin CV. Necesita: T14. Cumple: RF-TAL-29, EX-20.
  Hecho cuando: el PDF se guardó en los dos teléfonos y al menos cuatro de las cinco personas bajaron el suyo solas, anotado en la solicitud.
