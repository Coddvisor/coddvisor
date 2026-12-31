# R17 CV a toques y mi primer trabajo: las tareas

Autor: FA
Fecha: 2026-12-16

Las tareas de `plan.md`, en tres solicitudes y en este orden. Cada una empieza
por su prueba, que nombra su requerimiento.

## S1, la maqueta, los datos y el PDF

- [x] T1 Las pantallas del CV en `prototipos/talento-rediseno/`: la puerta, los dos caminos, la revisión y el guardado. Cumple: RF-TAL-29, EX-10.
  Hecho cuando: las pruebas de la maqueta pasan y la fundadora, o quien ella nombre, aprobó las capturas a 360 px en claro y en oscuro. (hecha por FA, 2026-12-29)
- [x] T2 Las palabras del CV en `talento-cv.json`, con su entrada `@coddvisor/textos/cv`, y las pruebas de los textos que la miran. Necesita: T1. Cumple: RF-TAL-29, EX-01, EX-04, EX-19.
  Hecho cuando: las pruebas «todo texto del CV trata de usted y tiene menos de 25 palabras» y «ninguna clave queda sin usar» pasan con la entrada nueva. (hecha por FA, 2026-12-18)
- [x] T3 `paises/pe/cv.json` y su generador: tarjetas de los nueve oficios y generales, las cuatro preguntas, tiempos, estudios, horarios y topes. Necesita: T2. Cumple: RF-TAL-29.
  Hecho cuando: pasan «cada oficio de la base, salvo otro, tiene sus tarjetas», «todo código de oficio de los datos existe en la base», «ninguna pregunta ni tarjeta dice un parentesco ni a quién cuidó» y «lo generado es igual a la fuente», y la fundadora revisó las frases. (hecha por FA, 2026-12-29)
- [x] T4 El modelo del CV y sus topes. Necesita: T3. Cumple: RF-TAL-29.
  Hecho cuando: pasan las pruebas de 3 trabajos, 6 tareas, 2 propias de 120 letras, el largo de cada campo, los cuatro «no» sin secciones vacías y que «Todavía no» no lleva estudios. (hecha por FA, 2026-12-18)
- [x] T5 El PDF: la letra, los anchos, partir líneas y lo que la letra no tiene. Necesita: T4. Cumple: RF-TAL-29.
  Hecho cuando: con `pdfjs-dist`, el CV más largo es una hoja con tildes y eñe y sin ningún dato vetado, y sin celular no lleva ninguno. (hecha por FA, 2026-12-18)

## S2, las pantallas

- [x] T6 La página `/cv`, con su entrada propia y su marco. Necesita: T3. Cumple: RF-TAL-29, RF-TAL-27, EX-20.
  Hecho cuando: en `peso.e2e.ts`, `/`, `/entrar` y `/no-existe` no traen ninguna tarjeta; `/cv` sí, sin el resto de Talento y bajo el techo; y `/cv` abre también en la web armada como se publica. (hecha por FA, 2026-12-28)
- [x] T7 El camino de quien ya trabajó, una pregunta por pantalla, con el paso en el historial y contado una sola vez. Necesita: T4, T6. Cumple: RF-TAL-29, EX-10, EX-12.
  Hecho cuando: pasan en pantalla «cocina sale sin ninguna marcada», «Otro ve las generales», «atrás no pierde lo escrito», «abrir un enlace y cambiar la primera respuesta no borran nada» y «cambiar de pregunta no cuenta otra visita». (hecha por FA, 2026-12-28)
- [x] T8 «Mi primer trabajo» y las preguntas de todos. Necesita: T7. Cumple: RF-TAL-29, EX-18.
  Hecho cuando: pasan en pantalla el camino de las cuatro preguntas sin estudios y el de los cuatro «no». (hecha por FA, 2026-12-28)
- [x] T9 Revisar y bajar, con la ayuda si no baja. Necesita: T5, T8. Cumple: RF-TAL-29, EX-04.
  Hecho cuando: en pantalla, una persona sin cuenta baja el PDF, puede corregir desde la revisión y sin nombre la pantalla la lleva a esa pregunta; un signo que la letra no tiene se avisa, y la ayuda queda a la vista tras bajar. (hecha por FA, 2026-12-28)
- [x] T10 Guardar, seguir, borrar y borrar al olvidar la cuenta. Necesita: T7. Cumple: RF-TAL-29, EX-12.
  Hecho cuando: pasan «sin tocar Guardar no queda nada», «lo guardado se actualiza», «olvidar lo borra y salir no», «la confirmación de olvidar nombra el CV guardado», «al entrar con uno guardado deja seguir o borrar» y «sin espacio lo dice y el PDF se baja». (hecha por FA, 2026-12-28)

## S3, el cierre

- [x] T11 Abierto el CV, ningún pedido salvo el contador, y sin red sigue. Necesita: T9, T10. Cumple: RF-TAL-29.
  Hecho cuando: la prueba llena el CV, va y vuelve a la página, baja el PDF y falla ante cualquier pedido; y sin red cambia de oficio y baja. (hecha por FA, 2026-12-29)
- [x] T12 La puerta en el inicio y la invitación final, sin nada de lo escrito. Necesita: T11. Cumple: RF-TAL-29, EX-10.
  Hecho cuando: en pantalla, el inicio lleva al CV, y la invitación final lleva a Talento sin datos en la dirección. (hecha por FA, 2026-12-29)
- [x] T13 El tipo de página `cv`, por una migración que solo agrega. Necesita: T6. Cumple: RF-TAL-29.
  Hecho cuando: la prueba de los catálogos del contador cuenta una visita a `/cv` como «cv» y el panel dice su nombre. (hecha por FA, 2026-12-29)
- [x] T14 Accesibilidad, 360 px y las frases de la página. Necesita: T12. Cumple: RF-TAL-19, EX-18.
  Hecho cuando: `marco.e2e.ts` pasa con `/cv`, `revisar()` no encuentra faltas y las capturas a 360 px están en la solicitud. (hecha por FA, 2026-12-29)
- [ ] T15 Probarlo en un Android y un iPhone reales, también desde un enlace de un chat, y con cinco personas sin CV. Necesita: T14. Cumple: RF-TAL-29, EX-20.
  Hecho cuando: el PDF se guardó en los dos teléfonos y al menos cuatro de las cinco personas bajaron el suyo solas, anotado en la solicitud.
