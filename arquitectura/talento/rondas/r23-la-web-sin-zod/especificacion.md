# R23 La web sin Zod

Autor: FE
Fecha: 2026-12-17
Cumple: RF-TAL-27
Aprobó: FE, 2026-12-17

## Para qué

Quien busca trabajo abre Talento en un celular barato con una red lenta. Hoy
baja 895 KiB de programa (sin comprimir, medido el 17-dic-2026), y 362 son de
Zod, una librería que revisa formatos y que la web casi no usa: arrastra ocho
valores sueltos, como el largo máximo de un mensaje, y una sola comprobación,
la de si la entrevista es en el local o por llamada.

Además el techo es de 902 KiB: quedan 7. La siguiente pantalla que se sume
puede frenarse por peso.

Ejemplo: Luis abre el aviso que le pasó Rosa. Hoy su celular lee 895 KiB antes
de poder tocar «Postular». Sin Zod lee unos 505.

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
3. Si algo vuelve a meter Zod en la web, la verificación falla.

Se hace ya, antes de R18, R19 y R20. Es un cambio pequeño: un plan de pocas
tareas y una sola entrega.

## Lo que cumple

- **RF-TAL-27** (cambia): el techo baja a 570 KiB, la web no lleva Zod y los
  300 KiB pasan a meta sin fecha.

## Fuera de alcance

- Llegar a los 300 KiB de EX-20. Las bibliotecas con las que está hecha la web
  pesan unos 285: pide partirla por páginas o cambiar de biblioteca.
- Partir la web para que cada página baje solo lo suyo.
- Cambiar lo que el servidor revisa, o sacar Zod de él.
- La app del teléfono.

## Terminado cuando

- Cada página que se abre sin cuenta baja menos de 570 KiB, y lo dice su prueba.
- Los formularios de perfil, aviso, entrevista, conversación y la cola del
  equipo ponen los mismos límites que antes.
- Meter Zod en la web a propósito hace fallar la verificación.

## Dudas

Ninguna.

## Aclaraciones

- ¿Qué límite de peso queda, si sin Zod no se llega a 300 KiB? El medido más
  margen, 570 KiB; los 300 quedan como meta sin fecha. Se descartó exigirlos
  antes de abrir. FE, 2026-12-17.
- ¿Cuándo se saca Zod? Ya, antes de R18, R19 y R20, aunque toque pantallas que
  R12 está cambiando. FE, 2026-12-17.
