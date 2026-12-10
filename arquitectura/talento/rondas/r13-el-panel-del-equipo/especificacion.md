# R13 El panel del equipo de Coddvisor

Autor: FE
Fecha: 2026-12-10
Cumple: RF-TAL-24, RF-TAL-25, RF-TAL-06, RF-TAL-14, RF-TAL-17, RF-TAL-04
Aprobó: FE, 2026-12-10

## Para qué

El equipo de Coddvisor no tiene dónde ver cómo va Talento. El sitio
(www.coddvisor.com) tiene su panel del equipo, con las visitas, de dónde
llegan y quién puede verlo. Talento no tiene nada parecido: talento.coddvisor.com
no cuenta ni una visita, y lo que el equipo revisa (el primer aviso de cada
negocio, un aviso reportado, un negocio que cancela entrevistas) solo tiene
una pantalla suelta, sin cifras ni registro a la vista.

Ejemplo: Lucía, del equipo, quiere saber si el cartel de la puerta trae
gente, cuántos negocios tienen la verificación al día y qué espera su
revisión hoy. Hoy no puede verlo en ningún lado. Diego, que revisa, aprueba
el primer aviso de la Pollería La Brasa de Oro y nadie más del equipo puede
ver después quién lo aprobó ni cuándo. Marta solo necesita las cifras para el
informe del mes, y para verlas tendría que poder ver también los avisos que
se revisan.

Esta ronda arma ese panel: las cifras y el tráfico, los negocios y su
verificación, la cola de lo que espera al equipo y quién ve el panel. Lo
decidió la fundadora el 10-dic-2026, después de probarlo en la maqueta y en
el prototipo: `../../propuestas/talento.md`, «Lo que se decidió el 10 de
diciembre de 2026: el panel del equipo (R13)».

## Quién lo usa

- **Quien solo mira las cifras**: ve cómo va Talento, sin nombres de personas
  ni de negocios.
- **Quien revisa**: además, ve los negocios y su verificación, y decide los
  casos de la cola.
- **Quien administra el equipo**: además, ve quién entra al panel, con qué
  rol, y lo que leyó y decidió cada uno.
- **Un administrador del repositorio**, que sigue siendo quien cambia la
  lista del equipo, fuera del panel.

## Lo que hace

1. **Las cifras y el tráfico, sumados** (RF-TAL-24). Las visitas por día, lo
   más visto, de dónde llegan (WhatsApp, el cartel de la puerta, un buscador)
   y desde qué equipo. Además, los negocios verificados, los avisos abiertos y
   pausados, las postulaciones de la semana y cuántos negocios responden a
   tiempo. Ninguna cifra nombra a una persona.
2. **Un contador propio.** Las visitas las cuenta Talento, en su base, por
   día y por página: sin cookies, sin la dirección de quien visita y sin un
   servicio de afuera, así que no suma un costo. Contar nunca frena la página.
3. **Los negocios y su verificación.** Cada negocio con lo que se sabe de su
   RUC (RF-TAL-04): si figura activo y habido y desde cuándo, y lo que espera
   una revisión arriba. Cuando llegue la ronda de la Ficha RUC, esta lista
   suma su plazo: lo que vence primero, arriba, y lo vencido con sus avisos
   pausados. El plazo no se alarga desde el panel.
4. **La cola.** Lo que hoy decide el equipo, en una sola lista: el primer
   aviso de un negocio (RF-TAL-06), un aviso reportado (RF-TAL-17) y el
   negocio que canceló varias entrevistas ya aceptadas (RF-TAL-14). No
   publicar o retirar pide un motivo de su lista cerrada, que el negocio lee
   tal cual. Lo que entre después (la Ficha que no se revisó sola, por
   ejemplo) llega a esta misma cola.
5. **Tres roles.** Solo cifras, revisa y administra (RF-TAL-25). El menú y lo
   que responde el servidor dependen del rol: quien solo mira las cifras no
   recibe la cola aunque la pida.
6. **Quién ve el panel.** Las personas del equipo, su rol y su última vez, y
   lo que leyó y decidió cada una. Solo se mira: la lista la cambia un
   administrador del repositorio por un flujo revisado (RF-TAL-06).
7. **La misma entrada de hoy.** Google y el código de la app de códigos,
   como pide RF-TAL-06. Nada nuevo para entrar.
8. **Con el diseño aprobado.** Las pantallas siguen la maqueta
   (`prototipos/talento-rediseno/equipo.js`), que ya las tiene, igual que el
   prototipo de talento.coddvisor.com.

## Lo que cumple

- **RF-TAL-24**, nuevo: las cifras y el tráfico, sumados y contados por
  Talento.
- **RF-TAL-25**, nuevo: los tres roles, quién ve el panel y el registro de lo
  que leyó y decidió el equipo.
- **RF-TAL-06**, **RF-TAL-14** y **RF-TAL-17**: lo que el equipo ya decide,
  ahora en la cola del panel, con sus mismas reglas.
- **RF-TAL-04**: lo que se sabe del RUC de cada negocio, a la vista del
  equipo.

RF-TAL-24 y RF-TAL-25 entran a la ola 5, que está abierta: los aprueba un
administrador del repositorio, y suman a la estimación de la ola.

## Fuera de alcance

- **Recibir de verdad la Ficha RUC**: la dirección de un solo uso, el correo
  que llega y la revisión de la firma de SUNAT. Va en su propia ronda
  (decidido el 10-dic-2026). Esta ronda deja el lugar para su plazo y su caso.
- **Cambiar la lista del equipo desde el panel.** Sigue en manos de un
  administrador del repositorio.
- **Alargar el plazo de la Ficha RUC** a un negocio. Es parejo para todos.
- **Un servicio de analítica de afuera**, gratis o pagado. Si alguna vez hace
  falta, lo decide un administrador.
- **Escribirle al negocio desde el panel.**
- **Abrir Talento al público.** Espera «La lista para abrir».

## Terminado cuando

- Una persona del equipo entra con Google y su código y ve las cifras de un
  día con visitas reales, sin ningún dato de quien visitó.
- Una visita de un robot, una recarga y una página del panel no se cuentan,
  y si contar falla, la página se ve igual.
- Quien solo mira las cifras no recibe la cola ni la lista de negocios, ni
  pidiéndolas al servidor.
- Un caso de cada tipo de la cola se decide desde el panel, con su motivo
  cuando corresponde, y queda anotado con quién, cuándo y qué.
- Quien administra el equipo ve quién entra al panel y lo anotado; quien
  revisa, no.
- Las pantallas siguen la maqueta en el celular y en la computadora.

## Dudas

- [NECESITA ACLARACIÓN: ¿cuánto tiempo se guarda el registro de lo que leyó
  y decidió el equipo? Nada se borra, pero es un registro con nombres de
  personas del equipo.]
- [NECESITA ACLARACIÓN: ¿qué cifra va primero: las postulaciones o los
  negocios que responden a tiempo?]
- [NECESITA ACLARACIÓN: ¿las cifras se miran por día, semana y mes, como en
  el panel del sitio, o solo los últimos 14 días?]

## Aclaraciones
