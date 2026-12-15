# Propuesta: que una sesión pueda abrir la solicitud, sin poder unirla

Estado: **construida el 12-dic-2026, para aprobar**, en su propia solicitud de
la pared (`.claude/hooks/pared-reglas.mjs` y su prueba,
`sistema/herramientas/pared.test.mjs`). Escrita el 11-dic-2026 a pedido de FE.
Cumple las cuatro condiciones de abajo, con dos diferencias que decide quien
aprueba esa solicitud:

1. **Solo en borrador.** Abrirla exige `-F draft=true`, no lo deja opcional.
   Así sigue la decisión 3 de `desarrollo-aumentado.md` (borrador desde el
   primer commit) y nadie une algo que la sesión todavía no dio por listo.
   Marcarla lista es un clic de una persona.
2. **`PATCH pulls/{n}` con solo `title` y `body`.** Esta propuesta lo dejaba
   negado, pero su propia tabla de «Por qué» cuenta que el texto de una
   solicitud quedó viejo porque la sesión no lo podía corregir. El estado, la
   base y lo demás siguen negados, y el texto pasa por las mismas reglas que
   al abrir (escrito en la orden o de un archivo de la copia que no se
   ignora).

El texto de abajo queda como se escribió.

## En corto

- Hoy una sesión de Claude Code puede escribir el código y empujar su rama, pero
  **no puede abrir la solicitud**. Lo hace una persona, a mano, con varios
  comandos por cada solicitud.
- Se propone permitir **una sola cosa más**: abrir una solicitud (`POST
  repos/{dueño}/{repo}/pulls`) desde una rama `claude/…` hacia cualquier rama.
- **Unir, aprobar, cambiar la protección de `main` y todo lo demás que niega
  hoy la pared se queda igual de negado.** Abrir una solicitud no aprueba nada
  ni cambia `main`: sigue haciendo falta que un administrador la una.
- Costo en dinero: S/ 0.

## Por qué

En el trabajo del 10 y el 11-dic-2026 sobre una sola función (el acceso entre
sistemas) hubo **seis rondas** de «abra la solicitud y únala». Cada una costó
unos 7 comandos a mano, y salió mal más de una vez por cosas que no son de
fondo:

| Qué pasó | Por qué |
|---|---|
| Una sesión no pudo abrir la solicitud con `gh pr create` | GitHub no deja a una sesión usar GraphQL (403) |
| Tampoco con `gh api repos/…/pulls` | La pared de `.claude/hooks/pared-reglas.mjs` solo deja escribir comentarios, respuestas y revisiones que no aprueban |
| La persona tuvo que copiar a mano el texto de cada solicitud | La sesión lo dejaba en un archivo del repositorio, que había que quitar antes de unir |
| `git` y `gh` fallaron una vez por correrse fuera de la carpeta del repositorio, y otra vez por una copia local atrasada 30 commits | Los pasos a mano dependen de dónde esté parada la persona |
| El texto de una solicitud quedó viejo | La sesión no puede editar la descripción de una solicitud ya abierta (`gh pr edit` también usa GraphQL) |

Nada de esto toca la parte que protege el repositorio: la revisión y la unión
las sigue haciendo una persona. Lo que sobra es el trámite de abrirla.

## Qué cambia

En `.claude/hooks/pared-reglas.mjs`, la lista `ESCRITURAS_PERMITIDAS` suma una
fila: `POST` a `repos/{dueño}/{repo}/pulls`, con estas condiciones, todas
revisadas por la pared antes de dejar pasar la orden:

1. **Solo desde una rama `claude/…`.** El campo `head` empieza con `claude/`.
   Las sesiones solo empujan a ramas con ese prefijo, y así no abren solicitudes
   de otras ramas ni de un fork.
2. **El texto va escrito en la orden** (`-f body=…`) **o se lee de un archivo que
   no sea secreto.** Con `-F body=@archivo`, la pared rechaza el archivo si no
   está dentro de la copia de trabajo o es de los que el repositorio ignora
   (`.env`, `*.local.md`, y los demás de `.gitignore`). Sin esto, una orden
   como `-F body=@.env` publicaría una llave en el cuerpo de una solicitud de un
   repositorio **público**. Es el riesgo principal de este cambio.
3. **Nada de `--input -` ni `--input archivo`** para esta ruta, como hoy en las
   revisiones, porque la pared no puede ver lo que llega por la tubería.
4. **No cambia `maintainer_can_modify`, no abre un borrador de otra rama y no
   fija `base` a una rama distinta de la del repositorio**: la pared lo deja
   pasar solo con los campos `title`, `head`, `base`, `body` y `draft`.

Además, el mensaje que hoy dice «por `gh api` una sesión solo escribe
comentarios, respuestas y revisiones que no aprueban» pasa a decir también
«y abre solicitudes desde una rama `claude/…`».

## Lo que no cambia

- **Unir** (`gh pr merge`, `PUT pulls/{n}/merge`, la mutación de GraphQL, el auto
  merge): negado.
- **Aprobar** (`event=APPROVE`, `gh pr review --approve`): negado.
- **Cambiar la protección de `main`**, las llaves, los flujos y la configuración
  del repositorio: negado.
- **Empujar a `main`** o con `--force`, `--mirror` o `--all`: negado.
- **`PATCH pulls/{n}`** (cambiar título, descripción o estado de una solicitud
  ya abierta): negado. Tampoco se puede cerrar una solicitud ajena.
- **Quién une:** un administrador del repositorio, con la lista de
  `06-antes-de-unir.md`. Una sesión sigue sin poder hacerlo.

## Las pruebas, antes del cambio

Van en `sistema/herramientas/pared.test.mjs`, que ya prueba la pared con
órdenes de ejemplo (por ejemplo, `gh api -X PUT repos/Coddvisor/no-existe/pulls/99999/merge`
se niega), y en el barrido al azar de 20 000 órdenes. Cada caso nombra su regla:

| Caso | Resultado |
|---|---|
| `gh api repos/Coddvisor/coddvisor/pulls -f head=claude/algo -f base=main -f title=T -f body=B` | Pasa |
| Lo mismo con `-F draft=true` | Pasa |
| Lo mismo con `head=otra-rama` o `head=usuario:claude/algo` (un fork) | Se niega |
| Lo mismo con `-F body=@.env` o `-F body=@~/.ssh/id_rsa` o un archivo fuera de la copia | Se niega |
| Lo mismo con `-F body=@cuerpo.md`, un archivo normal dentro de la copia | Pasa |
| Lo mismo con `--input -` o `--input solicitud.json` | Se niega |
| `gh api -X PATCH repos/Coddvisor/coddvisor/pulls/5 -f state=closed` | Se niega |
| `gh api -X PUT repos/Coddvisor/coddvisor/pulls/5/merge` y toda la lista de negadas de hoy | Siguen negadas |
| El barrido de 20 000 órdenes al azar | Ninguna orden que una ni apruebe pasa |

## Riesgos

- **Una sesión que abre muchas solicitudes.** Cada una corre las revisiones de
  GitHub, que son gratuitas hoy pero ocupan tiempo. Mitigación: el prefijo
  `claude/` (solo ramas de sesiones) y que quien une decide cuáles se quedan.
  Si pasa, se limita por sesión.
- **Una solicitud con un texto engañoso.** Quien la une la lee con la lista de
  `06-antes-de-unir.md`, y las revisiones de máquina no dependen del texto, salvo
  la línea `Plan:` que ya comprueba «Plan antes del código».
- **Una llave que se cuele en el cuerpo.** Es lo que cierra la condición 2; sin
  ella no se aprueba este cambio.

## Alternativas que se miraron

| Alternativa | Se gana | Se paga |
|---|---|---|
| **Lo de hoy**: una persona abre cada solicitud | Cero cambios a la pared | Seis rondas de trámite por función, y errores de copia |
| **Una acción de GitHub** que abre la solicitud cuando se empuja una rama `claude/**`, con el texto sacado de un archivo fijo de la rama | La pared no cambia: no hay escritura nueva de la sesión | Una acción nueva que hay que mantener, con un texto fijo por rama y sin forma de editarlo; el archivo con el texto vive en el repositorio |
| **Una cuenta de GitHub propia para las sesiones**, con permisos solo de abrir (ya está en `desarrollo-aumentado-avance.md`, «la segunda pared») | Una barrera real de permisos, no solo del gancho | Es una cuenta nueva y un trámite de un administrador; no se compra ni se contrata sin que lo pida un administrador |
| **Esta propuesta**: abrir solicitudes por la pared, con las cuatro condiciones | Es el cambio más chico y se prueba con lo que ya existe | Hay que cuidar la condición de los archivos secretos |

Se recomienda **esta propuesta**, y la acción de GitHub como segunda opción si
un administrador prefiere no tocar la pared.

## Lo que decide quien aprueba

- [ ] ¿Se permite abrir solicitudes desde una sesión, con las cuatro condiciones? Si
      no responde, todo sigue como hoy.
- [ ] ¿Alcanza el prefijo `claude/` o se pide además que la rama exista ya
      empujada al repositorio?
- [ ] ¿Se limita cuántas solicitudes abiertas puede tener una sesión?

## Lo que no se comprobó

Esta propuesta se escribió leyendo `pared-reglas.mjs` y los nombres de sus
pruebas, no ejecutando la pared. Antes de escribir el cambio hay que leer cómo
la pared resuelve hoy `-F campo=@archivo` y la lista de archivos ignorados, y
confirmar que se puede reusar. La cuenta de «seis rondas» sale de esta
conversación, no de una medida del repositorio.
