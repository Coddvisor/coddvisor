# R23 La web sin Zod

Autor: FE
Fecha: 2026-12-17
Cumple: RF-TAL-27
Aprobó: FE, 2026-12-17

## Para qué

Quien busca trabajo abre Talento en un celular barato con una red lenta. Hoy
baja 901 KiB de programa (sin comprimir, medido el 20-dic-2026), y unos 389
son de Zod, una librería que revisa formatos y que la web casi no usa: arrastra
ocho valores sueltos, como el largo máximo de un mensaje, y una sola
comprobación, la de si la entrevista es en el local o por llamada.

Además el techo es de 902 KiB: quedan 0,8 (814 bytes). La siguiente pantalla
que se sume rompe la verificación por peso.

(Cambio del 20-dic-2026, a aprobar por la fundadora: las cifras del 17-dic eran
895 KiB, 362 de Zod y 7 de margen. Las tres quedaron viejas: R12 sumó pantallas
desde entonces, y 362 no cuadraba con los 505 de abajo. Las de hoy salen de
construir `main` (7d28fdfb) y de construirlo otra vez con el cambio hecho en
una copia de prueba, que se descartó: el plan está en `plan.md`, «Lo que se
midió». Las de 329 de R12 y 356 de R25 son otras mediciones de otros días.)

Ejemplo: Luis abre el aviso que le pasó Rosa. Hoy su celular lee 901 KiB antes
de poder tocar «Postular». Sin Zod lee unos 512.

Se decidió como ronda propia el 10-dic-2026
(`../../propuestas/talento.md`, «La lista para abrir»).

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 3, la confianza: una página que carga rápido |
| 2. Cuánto gana | No aplica |
| 3. Costo en Básico | Ninguno |
| 4. Sin que nadie explique | No cambia ninguna pantalla |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No aplica |
| 7. Qué mide | El peso de cada página, con cada cambio |
| 8. Qué ve otro negocio | Nada |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno nuevo: los límites siguen escritos en un solo lugar |
| 11. Bonito y rápido | Es la ronda de rápido |
| 12. Asusta o promete | No |
| 13. Trae o retiene | Quien no espera a que cargue se va |

## Quién lo usa

- Quien abre Talento, sobre todo desde un celular.

## Lo que hace

1. La web deja de bajar Zod. Sus formularios siguen poniendo los mismos límites
   que hoy, la modalidad de la entrevista se sigue pidiendo con el mismo
   mensaje si falta, y el servidor sigue revisando todo lo que recibe.
2. El techo de peso baja a 570 KiB.
3. Si algo vuelve a meter Zod en la web, la verificación falla y dice por
   dónde entró. La web no nombra Zod: llega de rebote, por otra cosa que sí
   usa. Por eso la verificación mira lo que la web baja de verdad, no lo que
   sus archivos escriben. (Cambio del 20-dic-2026, a aprobar por la fundadora:
   se quitaron los nombres de los paquetes, que van en `plan.md`.)

Se hace ya, antes de R18, R19 y R20. Es un cambio pequeño: un plan de pocas
tareas y una sola entrega.

## Lo que cumple

- **RF-TAL-27** (cambia): el techo baja a 570 KiB, la web no lleva Zod y los
  300 KiB pasan a meta sin fecha.

## Fuera de alcance

- Llegar a los 300 KiB de EX-20. Las bibliotecas con las que está hecha la web
  (React, su enrutador) pesan unos 286 medidas solas, el 20-dic-2026: pide
  partirla por páginas o cambiar de biblioteca. Partirla es R25 (hoy solo
  su plan, en la solicitud #547), que va después de esta ronda.
- Partir la web para que cada página baje solo lo suyo.
- Cambiar lo que el servidor revisa, o sacar Zod de él.
- La app del teléfono.

## Terminado cuando

- Cada página que se abre sin cuenta baja menos de 570 KiB, y lo dice su prueba.
- Los formularios de perfil, aviso, entrevista, conversación y la cola del
  equipo ponen los mismos límites que antes.
- Meter Zod en la web a propósito hace fallar la verificación, y su mensaje
  nombra el archivo de la web y el contrato por donde entró.

## Dudas

Ninguna.

## Aclaraciones

- ¿Qué límite de peso queda, si sin Zod no se llega a 300 KiB? El medido más
  margen, 570 KiB; los 300 quedan como meta sin fecha. Se descartó exigirlos
  antes de abrir. FE, 2026-12-17.
- ¿Cuándo se saca Zod? Ya, antes de R18, R19 y R20, aunque toque pantallas que
  R12 está cambiando. FE, 2026-12-17.
- (Cambio del 20-dic-2026, a aprobar por la fundadora.) Se corrigieron las
  cifras de «Para qué» y de «Fuera de alcance», y la verificación debe decir
  por dónde entró Zod, como ya pide el tercer caso de RF-TAL-27, y «Lo que
  hace» ya no nombra paquetes ni archivos (van en el plan). No cambia
  ninguna decisión del 17-dic: el techo sigue en 570 KiB y la ronda sigue antes
  de R18, R19 y R20. El orden con las solicitudes abiertas y cómo se comprueba
  que Zod no vuelve están en `plan.md`. FA, 2026-12-20.
