# R39 Escríbanos: escribirle a Coddvisor desde Mi cuenta

Autor: FA
Fecha: 2026-12-23
Cumple: RF-TAL-47, RF-TAL-16, RF-TAL-19, RF-TAL-20, RF-TAL-25, EX-04, EX-08
Aprobó: FA, 2026-12-23

## Para qué

Hoy quien usa Talento no tiene cómo hablarle a Coddvisor desde la web. Si no
entiende algo, si una pantalla falla o si un negocio le parece raro, le queda el
libro de reclamaciones, que es para un reclamo formal, o no decir nada. Las dos
cosas nos dejan sin saber qué pasa.

La maqueta de «Mi cuenta» trae la tarjeta «Escríbanos». Es la segunda de las que
le faltan; la primera fue «Apariencia» (R35).

## Quién lo usa

- Quien busca trabajo y quien tiene un negocio, desde «Mi cuenta», casi siempre
  en un celular.
- Del equipo de Coddvisor, quien revisa y quien administra, en su panel.

## Lo que hace

**En «Mi cuenta»**

1. Suma la tarjeta «Escríbanos», antes de «Apariencia», con el orden y los
   textos de la maqueta: «¿Sobre qué?», «Su mensaje», la cuenta de letras («0 de
   1000»), el enlace al libro de reclamaciones y «Enviar mensaje».
2. Al enviar, la tarjeta dice que se recibió y a qué correo se le responde: el
   de su cuenta de Google. No promete en cuánto tiempo. El mensaje se limpia.
3. Si falta algo o es muy corto, lo dice junto al campo. Si falla la red, lo
   escrito sigue ahí y enviarlo otra vez no lo duplica.
4. Pide no escribir claves ni números de tarjeta.
5. Si elige «Un aviso o un negocio sospechoso», la tarjeta le recuerda que
   reportar desde el aviso llega más rápido a quien puede retirarlo.

**En el panel del equipo**

6. Los mensajes llegan a la misma cola que lo demás, con su nombre: «Mensaje».
   Se ven los más antiguos sin responder primero. Un reporte grave sigue antes.
7. Lucía, que revisa, abre uno y lee sobre qué es, el mensaje, cuándo llegó, el
   nombre y el correo de la persona y su negocio, si tiene.
8. «Responder por correo» abre un correo con la dirección de la persona ya
   puesta. La pantalla recuerda que se responde desde el correo de Coddvisor.
   Después, Lucía toca «Marcar como respondido», confirma y sale de la cola. No
   se deshace.
9. Abrirlo y marcarlo quedan anotados con quién y cuándo.

## Lo que cumple

- RF-TAL-47: enviar, leer, responder, los topes y cuánto se guarda.
- RF-TAL-16 y RF-TAL-20: se vacía al olvidar a la persona o al pasar el plazo.
- RF-TAL-25: quién lo ve y qué queda anotado.
- RF-TAL-19 y EX-08: con las piezas de siempre y sin faltas de accesibilidad.
- EX-04: cada error dice qué pasó y qué hacer.

## Fuera de alcance

- Que Talento mande la respuesta, o avise al equipo por correo de que llegó un
  mensaje: necesita los avisos por correo (R37).
- Leer la respuesta dentro de Talento, o conversar ahí.
- Escribir sin haber entrado, o desde el pie de cada página.
- Adjuntar fotos o archivos.
- Cerrar un negocio solo: el mensaje lo pide y el equipo lo atiende a mano.
- Las otras tarjetas de la maqueta: Cómo le avisamos (R37), País, Aviso legal y
  Eliminar mi cuenta.

## Terminado cuando

Carlos no puede subir su perfil. Entra a «Mi cuenta» desde su celular, elige
«Algo no funciona», escribe qué le pasa y lo envía. La tarjeta le dice que lo
recibimos y a qué correo le respondemos. Lucía lo abre en el panel, le responde
desde el correo de Coddvisor y lo marca como respondido. A los 180 días, el mensaje ya no
dice nada ni de quién era.

## Dudas

Ninguna.

## Aclaraciones

- ¿Cómo responde el equipo, si Talento no manda correos? Desde un correo, fuera
  de Talento.
  La respuesta no queda en Talento, y para ver si llegó un mensaje hay que
  entrar al panel. FA, 2026-12-23.
- ¿Cuánto se guarda un mensaje ya respondido? 180 días, como los reportes
  resueltos. FA, 2026-12-23.
- ¿Qué diseño vale para «Mi cuenta»: el de las imágenes de FA o el de la R36? El
  de las imágenes, que ya está en producción. «Mi cuenta» sale de la R36; sus
  otras cuatro pantallas siguen. FA, 2026-12-23.
- ¿Sale antes que los avisos por correo (R37)? Sí. Mientras tanto, alguien del
  equipo entra al panel cada día a ver si llegó un mensaje. FA, 2026-12-23.
- ¿Cuánto se guarda uno que nadie respondió? Un año desde que llegó; después se
  vacía y sale de la cola. FA, 2026-12-23.
- ¿Desde qué correo se responde? Desde un buzón de Coddvisor, no el personal de
  cada uno, con la regla de borrar lo de más de 180 días. Lo crea y lo cuida FA,
  y la página de privacidad lo dice. FA, 2026-12-23.
- ¿Se deshace «Marcar como respondido»? No, pero pregunta antes. FA, 2026-12-23.
- (Cambio del 23-dic-2026, R50.) Hasta antes de abrir Talento, la cola del equipo se abre
  entrando con Google. Abrir un mensaje y marcarlo siguen pidiendo el código de la app, porque
  nombran a una persona: son una parte propia del panel, «mensajes»
  (`../r50-revisar-sin-el-codigo/`). Si la pantalla de T12 se construye después, lo pide ahí.
- (Cambio del 23-dic-2026.) El buzón es el del equipo, `equipo@coddvisor.com`, que ya
  existe y tiene la regla de los 180 días desde ese día. Y el aviso de privacidad que nombra estos
  mensajes es el de Talento, que todavía no existe: pasa a R21 (`../r21-la-apertura/`,
  T96), antes de la primera persona de fuera del equipo y de abrir.
