# Talento publica lo más nuevo en verde

Autor: FA
Fecha: 2026-12-30
Cumple: RNF-PRO-01, RNF-PRO-05, RNF-SEG-02
Aprobó: FA, 2026-12-30

## Para qué

Hoy, cada unión que toca Talento cancela la publicación anterior, que todavía
esperaba sus pruebas. Cuando entran varias seguidas, no sale ninguna. El 29-dic
se cancelaron 12 en una tarde. El 30-dic pasó con el Inicio del negocio: se unió
a las 15:22 (hora de Lima) y a las 15:40 su publicación se canceló, porque
habían entrado otras dos.

Es como un ascensor que vuelve a esperar cada vez que llega alguien más. Con
este cambio sube con los que ya están adentro, y los demás van en el siguiente.

El porqué largo, lo medido y los caminos que se descartaron están en
`../../talento/propuestas/talento-publicar-en-una-racha.md`. FA eligió el camino
C el 30-dic-2026.

Las preguntas de la brújula (20.1) que pesan aquí:

- **¿A qué ventaja suma?** A ninguna por sí sola: es un cimiento. Una mejora que
  ya pasó sus pruebas llega el mismo día a la dueña de la tienda.
- **¿Cuánto cuesta?** S/ 0. No contrata nada.
- **¿Qué mide?** Qué versión se intentó publicar y cuándo. Nada de las personas.
- **¿Qué ve otro negocio?** Nada.

## Quién lo usa

- **Quien une un cambio de Talento:** lo ve en línea aunque sigan entrando otros.
  Ya no tiene que pedirle a nadie que espere.
- **Quien administra el repositorio:** publica a mano cuando hace falta, como hoy.
- **La dueña de una tienda y quien busca trabajo:** no notan nada.

## Lo que hace

1. **Cada vez que las pruebas de `main` terminan, mira si hay algo que publicar.**
   Una unión nueva no cancela a otra.
2. **Publica la versión más nueva que esté en verde.** Si la última de `main`
   todavía se prueba o falló, sale la anterior que sí pasó. También vale la revisión
   diaria, que prueba todo de nuevo: si las pruebas de la última unión se cancelaron y
   nadie une nada más, sale con ella.
3. **Nunca va hacia atrás.** Solo publica una versión que venga después de la
   última que intentó publicar.
4. **Si nada de Talento cambió, no publica,** y lo dice. Una guía o algo solo del
   sistema de gestión no mueve la web de Talento.
5. **Una versión que falló al publicarse no se repite sola.** Sale una más nueva,
   o la misma si alguien la publica a mano. Mientras el último intento no haya
   salido bien, cada corrida lo recuerda.
6. **A mano publica siempre,** aunque nada haya cambiado. Así se aplica una llave
   nueva o se repite una publicación que falló. Tampoco a mano va hacia atrás.
7. **Espera a la base, como hoy.** Si un cambio de la base de Talento no terminó
   bien, no publica. Si no había nada que publicar, ni espera ni termina en rojo.
8. **Repetir una corrida vieja no publica.** Lo dice y pide lanzar una nueva.
9. **Solo publica lo que pasó por `main`.** Un cambio que alguien propone desde
   afuera no puede arrancar una publicación ni llegar a las llaves.

**Ejemplo.** A las 15:00 se une A; a las 15:10, B; a las 15:20, C. Las pruebas de
A terminan a las 15:18 y sale A. Las de B terminan a las 15:27 en rojo, y no sale
nada. Las de C terminan a las 15:37 y sale C, con lo de B ya corregido o como
haya quedado en `main`.

## Lo que cumple

- **RNF-PRO-01:** solo se publica lo que pasó la verificación.
- **RNF-PRO-05:** lo que es solo de la base del sistema de gestión no publica
  Talento, y la base va antes que el programa.
- **RNF-SEG-02:** las llaves de Talento no llegan a nada que no esté en `main`.

## Fuera de alcance

- El servicio, el repartidor y la web de gestión. No esperan a estas pruebas, así
  que no tienen el problema.
- Que las pruebas tarden menos.
- Probar los cambios ya mezclados antes de unirlos (una cola de unión).
- Volver sola a la versión anterior si la publicación falla. Sigue a mano, en el
  panel de Cloudflare.

## Terminado cuando

- Con tres uniones seguidas de Talento, sale por lo menos una antes de que
  terminen las pruebas de la última, y la última también sale.
- Una corrida que no tiene nada que publicar termina bien y dice por qué.
- Una publicación a mano sale aunque nada haya cambiado.
- Repetir una corrida vieja no pone en línea su versión.
- Los documentos que dicen cuándo se publica Talento cuentan lo nuevo.

## Dudas

Ninguna.

## Aclaraciones

- **¿Qué camino?** El C, publicar lo más nuevo en verde. (FA, 2026-12-30)
- **Si se cancelan las pruebas de la última unión, ¿vale la revisión diaria?** Sí. De las
  últimas 100 uniones, a 10 se les cancelaron. (FA, 2026-12-30)
- **¿Se ensaya antes de cambiar la publicación de verdad?** Sí, con un flujo aparte, sin
  las llaves, que solo dice qué publicaría. (FA, 2026-12-30)
