# Plan de R39 Escríbanos

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Una tabla propia para los mensajes, que la cola del equipo muestra junto a sus
casos. La tarjeta en «Mi cuenta» sigue la maqueta. Nada baja al teléfono, nada
toca dinero y no hay dependencias nuevas.

## Lo que se construye

| Qué | Dónde | Cumple |
|---|---|---|
| La tabla `control.mensaje_a_coddvisor` y el catálogo `empleo.asunto_de_mensaje` | `paquetes/base/migraciones-talento-comunidad/`, `destinos.ts` y 02 | RF-TAL-47 |
| Los topes y plazos, con fecha y por país | `empleo.politica` | RF-TAL-47 |
| Las puertas: enviar, listar los pendientes, leer uno y marcarlo | La misma migración | RF-TAL-47, RF-TAL-25 |
| El nombre, el correo y el negocio de quien escribió | Una puerta de `identidad` en `migraciones-comun/`; su permiso, en la de Talento | RF-TAL-47, RF-TAL-25 |
| Lo anotado nombra el mensaje | `control.lectura_del_equipo` y `empleo.lo_anotado` | RF-TAL-25 |
| Olvidar y vaciar por plazo | `empleo.olvidar_persona_de`, `empleo.trabajo_anonimizar_vencidos` y `modulos/empleo/servidor/trabajos.ts` | RF-TAL-16, RF-TAL-20 |
| Las rutas (abajo) | `modulos/empleo/contratos/`, `modulos/empleo/servidor/` | RF-TAL-47 |
| La cuenta de letras de `AreaDeTexto`, optativa | `paquetes/ui-web/src/Campos.tsx`, con su historia y su prueba | EX-08 |
| La tarjeta «Escríbanos» | `aplicaciones/talento/src/rutas/cuenta.tsx` | RF-TAL-47, RF-TAL-19, EX-04 |
| «Mensaje» en la cola, y su página `/equipo/mensaje/$id` | `aplicaciones/talento/src/rutas/equipo.tsx` | RF-TAL-47, RF-TAL-25 |
| Los textos | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-19 |

| Ruta | Quién | Qué anota |
|---|---|---|
| `POST /api/talento/mensajes` | Quien entró | Nada |
| `GET /api/equipo/talento/revisiones` (suma los mensajes) | El equipo con la parte de la cola y el segundo paso | Lo de hoy |
| `GET /api/equipo/talento/mensajes/{id}` | Igual; desde R50, con la parte `mensajes` y siempre con el segundo paso | Que lo leyó |
| `POST /api/equipo/talento/mensajes/{id}/respondido` | Lo mismo que leerlo | Que lo marcó |

## Decisiones

1. **Una tabla propia, no un caso más de la cola.**
   - Se decidió: `control.mensaje_a_coddvisor`, y la pantalla junta las dos
     listas. La lista solo trae el asunto y la fecha.
   - Se descartó: sumar un tipo de caso. La cola de hoy exige un aviso y un
     negocio, y habría que quitarle esas dos reglas y meter texto personal en
     una tabla que hoy no lo tiene.
   - Se rompe si: llegan más mensajes que casos. Cada lista lleva su límite, así
     que los mensajes no tapan los avisos.
2. **La clase `control`, no `persona`.**
   - Se decidió: `control`, como el reporte de un aviso. `cuenta_id` y `texto`
     van marcados `[personal]`.
   - Se descartó: `persona`, que pediría abrirle al equipo una puerta sin
     negocio a los datos de quien busca trabajo.
   - Se rompe si: la fila guarda la cuenta en `creado_por`. Se firma sin cuenta
     antes de escribir, y una prueba lo comprueba.
3. **Quién respondió queda solo en lo anotado.**
   - Se decidió: la fila dice cuándo, no quién. Quién está en lo anotado, que ya
     se vacía a los 2 años.
   - Se descartó: repetirlo en el mensaje, y tener que vaciarlo en dos lugares.
4. **El país lo dice la página, como al postular.**
   - Se decidió: la web manda el país de su catálogo, la base rechaza uno sin
     política, y el tope del día cuenta todos los mensajes de la cuenta.
   - Se descartó: `TALENTO_PAIS`, la variable del contador de visitas: ningún
     flujo de publicación la pone.
   - Se rompe si: alguien manda otro país para saltarse el tope. No le sirve,
     porque el tope es por cuenta.
5. **Marcar pregunta y no se deshace.** Trabar la fila hace que valga la primera
   de dos personas; la otra lee que ya se respondió.
6. **La página nueva y la vieja conviven.** La migración llega primero. El
   servidor viejo no la nota, y la web nueva esconde la tarjeta si el servidor
   todavía no le da los asuntos.

## Pruebas

Cada una nombra RF-TAL-47.

| Caso | Dónde |
|---|---|
| Enviar y verlo en la cola; asunto ajeno; vacío, corto y largo; repetido; tope del día y su medianoche en Lima | Base |
| Abrir y marcar quedan anotados; solo cifras o sin segundo paso no recibe nada | Base y servidor |
| Dos marcan a la vez; dos envíos en el último lugar del día; enviar mientras se olvida | Base de verdad, carreras |
| Se vacía a los 180 días de respondido y al año sin responder; uno reciente no cambia | Base |
| Olvidar lo vacía y lo saca de la cola, y otra vez sobre una copia | Base |
| Ningún negocio ve nada | Base, aislamiento |
| Sin haber entrado; desde otro sitio; 400 y 429 con su hora | Servidor |
| La tarjeta: enviar, red cortada, errores junto al campo, axe | Punta a punta |
| El equipo: orden, código dentro como texto, responder, confirmar y marcar | Punta a punta |

**Las que no se enterarían solas** y se amplían en la misma tarea que crea la
tabla: `salida-olvidar`, `olvidar-ninguna-columna`, `salida-vista-anotada` y
`datos-personales`, en `paquetes/base/pruebas/`. Sin eso pasarían en verde con el
mensaje sin olvidar.

## Riesgos

- **Nadie avisa que llegó un mensaje** hasta la R37. Alguien entra cada día.
- **La copia en el buzón de Coddvisor** no la borra Talento. La cuida la regla
  del buzón.
- **Un texto libre puede traer datos delicados.** La tarjeta pide no escribir
  claves ni números de tarjeta, y el mensaje solo se lee abriéndolo.
- **El peso (RF-TAL-27):** quedan unos 7 KB bajo el techo y esto suma unos 5. Si
  no entra, no se sube el techo: va antes R25, que parte la web.
- **R21 y R34 cambian las mismas funciones de olvidar y de la cola.** Quien una
  segundo parte de la foto nueva. Volver a olvidar al restaurar lo construye R21;
  aquí se prueba su núcleo sobre una copia simulada.
- **Sin internet:** lo escrito sigue en la página, pero recargarla lo pierde.

## Qué no cambia

- Reportar un aviso (RF-TAL-17) y los casos de la cola.
- El orden y el diseño de las demás tarjetas de «Mi cuenta».
- Quién forma el equipo y qué ve cada rol.
- La base del sistema de gestión, la comunidad, el sitio y la app.

## Antes de publicarlo

- FA pone en el buzón del equipo, `equipo@coddvisor.com`, la regla de borrar a los
  180 días, solo para las respuestas a estos mensajes y lo que la persona conteste:
  ahí llegan también otros correos, como los pedidos sobre datos personales. Con la
  regla puesta, el inventario dice que el buzón guarda esas respuestas y su plazo.
- Un administrador confirma que Talento sigue cerrado (RF-TAL-33) y que nadie de fuera
  del equipo tiene cuenta. Si alguien la tiene, el aviso de privacidad va primero.
  Vale hasta que se publique ese aviso: mientras tanto nadie invita a alguien de fuera
  (RF-TAL-34), tampoco un negocio a su equipo, porque esa invitación deja entrar aunque
  Talento esté cerrado.

El aviso de privacidad nombra estos mensajes, su plazo y ese correo antes de que entre la
primera persona de fuera del equipo y de abrir Talento, no antes de publicar la tarjeta:
lo coteja la T96 de R21 (`../r21-la-apertura/tareas.md`). (Cambio del 23-dic-2026: antes,
el buzón estaba por crear y la página de privacidad iba antes de publicar.)

## Skills y revisores

`implementar`, `base-de-datos`, `ruta-de-api`, `sistema-de-diseno`, `pantalla` y
`textos`. Pide `/revision-adversaria` antes de unir la base y el servidor, y el
subagente `revisor-de-pantallas` en la web.
