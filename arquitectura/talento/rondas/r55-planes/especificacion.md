# R55 Planes

Autor: FA
Fecha: 2026-12-30
Cumple: RF-TAL-62, RF-TAL-05, RF-TAL-18, RF-TAL-47, RF-TAL-51, RF-TAL-59, RF-PLA-02, EX-04, EX-08, EX-10, EX-18, EX-19, EX-22, EX-26
Aprobó: FA, 2026-12-30

## Para qué

Rosa tiene una panadería y publica avisos en Talento. Hoy no hay dónde ver qué
plan tiene, qué trae ni cuánto usó. Se entera de que se le acabaron las
publicaciones cuando toca «Publicar». Si necesita más, no sabe si existe otro
plan ni a quién pedírselo.

FA comparó lo publicado con la maqueta `prototipos/talento/` y pidió las
funciones que faltan. Esta ronda trae la página «Planes» y los botones «Ver
planes», con lo que hoy es verdad. No cobra nada: cobrar pide un proveedor,
emitir comprobantes y condiciones que revise un abogado, y los precios siguen
siendo una hipótesis (`../../propuestas/talento-planes-y-pagos.md`).

Las preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: los límites se ven antes de chocar con ellos |
| 2. Cuánto gana | No aplica: Talento no lleva cuentas |
| 3. Costo en Básico | Casi nada: una lectura al abrir la página |
| 4. Sin que nadie explique | Sí: su plan arriba, los otros al lado y un botón en cada uno |
| 5. Qué enseña | Cuánto le queda del mes y qué trae cada plan |
| 6. Anotar más o menos | Igual: no hay nada que anotar |
| 7. Qué mide | Cuántas personas piden otro plan, por los mensajes que llegan |
| 8. Qué ve otro negocio | Nada |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: los planes y lo que traen son filas de la base |
| 11. Bonito y rápido | Componentes del catálogo. La página baja aparte |
| 12. Asusta o promete | No. Dice que los otros planes todavía no se contratan, y no muestra un precio |
| 13. Trae o retiene | Retiene: quien publica seguido tiene a quién pedirle más |

## Quién lo usa

- **La dueña y el encargado que publican,** en algún local. Es la misma regla de
  Mis avisos (RF-TAL-51): lo usado es de todo el negocio, y a quien solo revisa
  postulantes no le sirve.
- **El equipo de Coddvisor,** que recibe el pedido en su cola y responde por
  correo.

## Lo que hace

1. **La página «Planes».** Arriba, «Su plan hoy»: el nombre, «Usó 2 de 3
   publicaciones de este mes» con su barra, cuándo vuelven y «Publicar un
   aviso». Si el plan tiene fecha de fin, dice hasta cuándo vale.
2. **Los planes, uno al lado del otro:** Gratis, Contrata seguido y Varios
   locales, cada uno con lo que trae. El suyo dice «Su plan». Los otros dicen
   «Todavía no se puede contratar» y no llevan precio.
3. **Qué trae cada plan, en una tabla:** publicaciones al mes, personas con
   acceso al negocio, formas de trabajo por aviso, postulaciones que se pueden
   abrir por día y días que se ve un aviso. Solo lo que Talento ya hace cumplir.
4. **Lo que ningún plan cobra:** hablar con quienes postulan, el orden de la
   lista y postular. Nadie paga por salir arriba.
5. **«Me interesa este plan».** Abre un mensaje para Coddvisor con el plan ya
   escrito, que se puede completar. Antes de enviar dice que su plan no cambia
   todavía y que la respuesta llega a su correo. Es el mismo camino de
   «Escríbanos» (RF-TAL-47), con su propio asunto. No lo lleva su plan, ni el
   gratis.
6. **El menú.** «Planes» es la última pestaña del negocio en la computadora. En
   el celular va en «Cuenta», como en la maqueta: la barra de abajo ya está
   llena.
7. **«Ver planes» en tres lugares,** siempre junto a algo cierto:
   - en Mis avisos, con la frase de R43: «Plan Gratis: usó 2 de 3 publicaciones
     de este mes»;
   - en Postulantes: «Su plan permite abrir 30 postulaciones por día»;
   - en Inicio, en «Lo que lograron sus avisos», con las publicaciones usadas.

## Lo que cumple

- **RF-TAL-62 (nuevo):** todo lo de arriba.
- **RF-TAL-47 (cambia):** suma el asunto de pedir otro plan, que se ofrece solo
  en Planes.
- **RF-TAL-59 (cambia):** el menú de la cuenta del negocio lleva «Planes» en el
  celular.
- **RF-TAL-51 y RF-TAL-05:** lo usado sale de la cuenta que deja publicar.
- **RF-TAL-18:** solo quien publica en algún local.
- **RF-PLA-02:** lo que trae cada plan son datos; el programa nunca pregunta por
  el nombre del plan.
- **EX-04, EX-08, EX-10, EX-18, EX-19, EX-22 y EX-26:** qué hacer si no carga,
  el diseño aprobado, una acción principal, los estados con ícono, las fechas,
  un solo nombre y el menú que marca dónde está.

## Fuera de alcance

Lo que la maqueta dibuja y esta ronda no trae:

| En la maqueta | Por qué no |
|---|---|
| Los precios (S/ 49, S/ 99 y S/ 19) | Son una hipótesis por probar con dueños; aprobarlos sigue pendiente (`talento.md`, punto 15 de lo que falta decidir) |
| La calculadora | Compara costos, y sin precios no dice nada |
| Elegir, subir, bajar o renovar un plan, y pagar | No hay proveedor de cobro ni comprobantes, y las condiciones esperan a un abogado |
| «Mis pagos» | No hay ningún pago que mostrar |
| «Publicar uno más por S/ 19» | No se puede comprar una publicación suelta |
| «Cómo se cobra» | Explica un cobro que no existe |
| Las cifras de cada aviso | Talento no cuenta las vistas por aviso (RF-TAL-24) |
| Las plantillas propias y los avisos por sede | No están construidos |
| «+10 publicaciones si usa Coddvisor ERP» | No está decidido cuántas ni hay cómo comprobarlo |
| «El más elegido para contratar cada mes» | Nadie eligió ninguno: sería falso |

Tampoco entra una pantalla del equipo para cambiarle el plan a un negocio, el
piloto gratis de 90 días, ni la app del teléfono.

## Terminado cuando

- Rosa, con el plan gratis y 2 publicaciones usadas, abre «Planes» y lee «usó 2
  de 3» y cuándo vuelven, lo mismo que en Mis avisos.
- Ve los otros dos planes con lo que traen, sin precio y con «Todavía no se
  puede contratar».
- Toca «Me interesa este plan» en Contrata seguido, envía, y lee a qué correo le
  responderán. El equipo lo ve en su cola con su asunto y el nombre del plan. Su
  plan sigue siendo el gratis.
- Quien solo revisa postulantes no ve «Planes» ni en el menú ni escribiendo su
  dirección.
- «Ver planes» lleva a la página desde Mis avisos, Postulantes e Inicio.
- FA vio la maqueta y la pantalla lado a lado, a 1440 y a 375 px, y dio su visto
  bueno.

## Dudas

Ninguna.

## Aclaraciones

- ¿Se muestran los planes que no se pueden contratar? Sí, con lo que traen, sin
  precio y diciendo que todavía no se contratan. R43 y R51 decidieron no ofrecer
  un plan que no se puede contratar: aquí se informa, no se ofrece, y la página
  lo dice en cada plan. Se descartaron mostrar S/ 49 y S/ 99, que sería
  aprobarlos, y mostrar solo el suyo. FA, 2026-12-30.
- ¿Qué pasa al querer otro plan? Un mensaje a Coddvisor con el plan anotado. Se
  descartaron el piloto de 90 días, que pide una pantalla del equipo, y no poner
  ningún botón. FA, 2026-12-30.
- ¿Qué dice «Ver planes» si las vistas no se cuentan? Lo usado de su plan, en los
  mismos tres lugares. Se descartó esperar a la ronda de las vistas. FA,
  2026-12-30.
- ¿«Varias sedes», como la maqueta, o «Varios locales»? «Varios locales»: así
  está en el catálogo y Talento dice «local» en todas partes. No se preguntó.
- ¿El título es «Pague solo por lo que publica»? No: hoy nadie paga. La página se
  llama como su fila, «Planes» (EX-22).
- ¿Dice «ver a todos los que postulan es gratis»? No así: el plan pone un tope de
  postulaciones que se abren por día, y se dice ese número. Que un plan limite
  las lecturas y a la vez prometa verlas todas es un choque anterior a esta
  ronda. Se muestra el número tal como es. Se descartó igualarlo en los tres planes.
  FA, 2026-12-30.
- ¿Quién construye la frase «usó 2 de 3»? R43, que ya la tiene escrita. Esta ronda la
  usa y le suma el botón. 2026-12-30.
- ¿Dos personas del negocio piden un plan a la vez? Llegan dos mensajes. No
  cambia nada en el negocio.
- ¿Y sin internet? La página lo dice y deja reintentar. El mensaje a medias
  sigue escrito. En los tres botones, si falla el dato, la pantalla se ve igual,
  sin la frase ni el botón.
