# Propuesta: el botón ocupado no suelta el foco

Estado: **propuesta, espera la decisión de la fundadora.** No cambia código.
Toca un componente compartido, `paquetes/ui-web/src/Boton.tsx`, y por eso se
decide antes de escribirlo. Lo medido es del 8-dic-2026.

## En corto

- Mientras espera una respuesta (`cargando`), el botón del catálogo se apaga
  de verdad: lleva `disabled`. Un botón apagado suelta el foco, y el foco cae
  en la página. Medido en Chromium: pasa a `<body>`, también dentro de un
  diálogo.
- Su comentario dice que, ocupado, muestra su ícono de espera «sin apagarse».
  Lo cumple solo a la vista: no se desvanece. Para el teclado y para el lector
  de pantalla, sí se apaga. Nadie decidió qué pasa con el foco.
- En Talento hay **42 lugares** donde un botón se ocupa: 34 botones en 13
  archivos, 7 confirmaciones y el envío de la conversación. En todos, quien usa
  teclado o lector de pantalla pierde su lugar mientras espera. Dos lugares lo
  remiendan, cada uno a su manera.
- **Recomendación: camino A.** Ocupado, el botón se anuncia con
  `aria-disabled` y `aria-busy`, ignora el clic y conserva el foco. Se cambia
  en un solo lugar, el componente y su receta; ninguna pantalla cambia.
- **Por qué ahora:** hoy `paquetes/ui-web` lo usa solo Talento. La web de la
  oficina del sistema, cuando se construya en el monorepo, nace con el botón ya
  resuelto. Cada pantalla que se escriba antes suma un remiendo posible.
- **Costo: S/ 0.** Una solicitud con el componente, su receta y sus pruebas.

## Cómo está hoy

Es como la fila de la caja. Mientras el banco aprueba el pago, a la clienta la
sacan de la fila y la mandan a la puerta. Cuando el pago se aprueba, tiene que
volver a encontrar su lugar. Quien ve la pantalla no lo nota; quien navega con
el teclado o con un lector de pantalla, sí.

El comentario de arriba de `Boton.tsx`:

```ts
// Ocupado, no se toca dos veces, lo anuncia (aria-busy) y muestra su ícono de
// espera sin apagarse (EX-20).
```

Lo que hace el código:

```tsx
disabled={disabled === true || cargando}
aria-busy={cargando || undefined}
```

Y la receta, en `paquetes/ui-recetas/recetas.ts`:

```ts
// Ocupado (aria-busy) no se apaga: sigue a la vista, con su ícono de espera (EX-20).
"disabled:not-aria-busy:opacity-(--opacity-disabled) ... aria-busy:cursor-progress",
```

«Apagarse» quiere decir dos cosas, y el comentario no dice cuál:

| | A la vista | Para el navegador |
|---|---|---|
| Qué es | El botón se desvanece (`--opacity-disabled`, la mitad) | No recibe foco, ni toques, ni teclas |
| Ocupado, hoy | No se desvanece | Sí se apaga |
| Lo fija una prueba | Sí: busca la clase `disabled:not-aria-busy:opacity` | Sí: busca `disabled=""` |

Las dos pruebas están en `paquetes/ui-web/pruebas/componentes.test.tsx`. El
código hace lo que dicen sus pruebas. Lo que nadie escribió es qué le pasa al
foco. EX-20, que cita el comentario, pide que lo que tarda más de un segundo
muestre avance: el ícono de espera lo cumple. No dice nada del foco.

### Lo que se midió

Una página de prueba en Chromium 159 con Playwright 1.65, el 8-dic-2026: un
formulario con un campo y un botón de envío que se ocupa al enviar. Los guiones
quedaron fuera del repositorio; se repiten en minutos.

| Qué se hizo | Botón apagado (hoy) | Botón con `aria-disabled` que ignora el clic (camino A) |
|---|---|---|
| Dónde queda el foco al ocuparse | En la página (`body`) | En el botón |
| Enter y espacio otra vez | No envía | No envía |
| Enter en el campo del formulario | No envía | No envía |
| Tab desde ahí | Al siguiente después del botón | Al siguiente después del botón |
| Dentro de un diálogo, al ocuparse Confirmar | En la página (`body`) | En Confirmar |

Y dos medidas más, que pesan en la decisión:

- **Un botón con `aria-disabled` que no ignora el clic deja pasar el Enter de
  un campo:** el formulario se envía otra vez. La guarda del clic es el corazón
  del camino A, no un detalle.
- **Playwright trata `aria-disabled` como apagado:** `click()` espera a que se
  libere y `toBeDisabled()` pasa. Las pruebas de punta a punta no cambian de
  sentido con el camino A.

Lo que no se midió: lectores de pantalla de verdad (TalkBack en el teléfono de
referencia, VoiceOver), y WebKit y Firefox, que no están instalados en esta
Mac. Que el Enter de un campo se vuelva un clic en el botón de envío, y que un
clic cancelado no envíe, lo dice el estándar de HTML para todos los
navegadores. Aquí se comprobó solo en Chromium.

### Por qué importa aunque Tab siga funcionando

Chromium recuerda dónde estaba el botón: Tab continúa desde ahí. Aun así:

- **El anillo de foco desaparece.** Quien navega con el teclado no ve dónde
  está.
- **Enter y espacio no hacen nada** hasta que vuelva a llegar al botón con Tab.
  Con «Ver más», que se pulsa varias veces seguidas, eso pasa cada vez.
- **El lector de pantalla no oye «ocupado».** `aria-busy` vive en un botón
  donde la persona ya no está.
- **La prueba de accesibilidad no lo ve.** axe revisa la página quieta, así
  que RF-TAL-19 («ninguna página tiene faltas de accesibilidad») pasa con la
  falla adentro. Las auditorías suelen anotarla bajo el criterio 2.4.3 de
  WCAG 2.2 (el orden del foco), que EX-18 exige.
- **Las pruebas de punta a punta fallan a veces.** La de la entrevista
  (`aplicaciones/talento/pruebas-e2e/entrevista.e2e.ts`) fallaba porque el
  foco volvía a un botón que todavía estaba apagado.

### Dónde se remienda hoy, y de dos formas

| Dónde | Qué hace |
|---|---|
| `paquetes/ui-web/src/Conversacion.tsx` | Cuando `enviando` pasa de sí a no, un efecto lleva el foco al campo de texto. Su comentario lo dice: «el botón ocupado soltó el foco». Además, su envío tiene guarda: `if (!enviando) alEnviar()` |
| `aplicaciones/talento/src/entrevista-del-negocio.tsx`, en `verCelular` | Devolvía el foco al botón en el cuadro siguiente. En un celular lento, ese cuadro llegaba antes de que el botón se encendiera. La solicitud #291, unida el 8-dic-2026, lo cambió: primero enciende el botón con `flushSync` y después le da el foco |

Dos soluciones distintas para el mismo problema, y otros 40 lugares sin
ninguna. Si cada pantalla resuelve el foco, la tercera forma es cuestión de
tiempo.

## Los riesgos, medidos en el código

### 1. Enter en un campo vuelve a enviar

Ninguno de los 12 manejadores de envío de Talento con botón ocupado se protege
de un segundo envío mientras espera: `abrir-negocio`, `trabajos`, `equipo`
(dos), `integrantes` (cuatro), `perfil`, `editar-aviso`, `postulaciones` y
`entrevista-del-negocio`. Solo la conversación de `ui-web` tiene guarda.

Hoy lo que frena el segundo envío es el `disabled` del botón de envío: el
navegador no envía con Enter si ese botón está apagado. En el teléfono de
referencia, Enter es la tecla «Ir» del teclado de Android, así que no es un
caso raro.

El `op_id` protege al servidor, no a la pantalla. La pantalla recibiría dos
respuestas y haría dos veces lo que sigue: avisar, navegar o volver a leer.
Y no siempre hay `op_id` que proteja: el editor de avisos crea uno nuevo en
cada envío (`crypto.randomUUID()` dentro de `guardar`). Ahí, lo único que
puede frenar el duplicado en el servidor es la versión del aviso que manda la
pantalla (o su id, la primera vez que se guarda).

Con el camino A, el botón ocupado cancela el clic, y el Enter de un campo es un
clic en el botón de envío: se frena igual (medido). Con B y C sigue el
`disabled` y nada cambia.

### 2. Cómo se ve

En la receta del botón (`paquetes/ui-recetas/recetas.ts`) hay dos grupos de
clases que el camino A toca:

- **Desvanecerse y el puntero.** `aria-disabled:opacity-(--opacity-disabled)`
  y `aria-disabled:cursor-not-allowed` ya existen. Con A, el botón ocupado
  llevaría `aria-disabled` y se desvanecería. Pasan a
  `aria-disabled:not-aria-busy:`, como ya hace la clase de `disabled`.
- **Hundirse al presionar.** Siete clases usan `enabled:`: en el principal,
  el cambio de tono al pasar el puntero, el hundimiento, el borde tostado que
  desaparece y el tono hondo con «reducir movimiento»; en el secundario, bajar
  y encogerse; en el enlace, el subrayado al pasar el puntero. Un botón con
  `aria-disabled` sigue siendo `enabled` para el CSS: se hundiría sin hacer
  nada. Pasan a `not-aria-disabled:enabled:`.

A la vista, el botón ocupado queda igual que hoy: sin desvanecerse, con el
ícono de espera y el puntero de espera. Las historias «Ocupado» de
`Boton.stories.tsx` sirven para comparar las capturas de antes y después.

### 3. Las pruebas

- `componentes.test.tsx`, «un botón ocupado no se toca dos veces y lo dice»:
  hoy busca `disabled=""`. Con A busca `aria-disabled="true"` y que no haya
  `disabled`.
- La misma hoja, «ocupado, el botón muestra su ícono de espera en lugar del
  suyo y no se apaga»: busca la clase. Con A busca las clases nuevas.
- Esas pruebas dibujan el HTML sin un navegador (`renderToStaticMarkup`). No
  pueden probar que el clic se ignora ni que el foco se queda. Eso lo prueba
  la de punta a punta de Talento, que ya revisa con `toBeFocused()` que el
  foco siga en «Ver celular».

### 4. Los dos productos

Hoy solo `aplicaciones/talento` usa `paquetes/ui-web`. `sistema/` tiene sus
propios componentes y no lo importa, y la web de la oficina del monorepo
todavía no existe. El cambio, entonces, lo siente solo Talento, y la oficina
lo hereda.

La receta es común a la web y a la app (`paquetes/ui-movil`, cuando llegue),
con las mismas props. `aria-disabled` es de la web. En el teléfono, el mismo
acuerdo se cumple con lo que use la app para decir «no disponible» y
«ocupado». Por eso el acuerdo va escrito en la prop, no en el mecanismo:

> `cargando`: mientras espera, el botón lo anuncia, no repite la acción y
> conserva el foco. Si llega también `disabled`, manda `cargando`.

### 5. Ocupado y apagado a la vez

Cuatro botones de Talento reciben las dos cosas: la pantalla apaga todos los
botones mientras uno trabaja, también el que trabaja.

| Dónde | Ocupado | Apagado |
|---|---|---|
| `entrevista-del-negocio.tsx:174` («Ver celular») | `ocupado === "celular"` | `ocupado !== null` |
| `postulaciones.tsx:306` | `ocupado === paso.toque` | `ocupado !== null` |
| `postulaciones.tsx:327` | `ocupado === paso.toque` | `ocupado !== null` |
| `mis-postulaciones.tsx:317` | `ocupado === "aceptar"` | `ocupado !== null` |

Si en el camino A el `disabled` le ganara a `cargando`, estos cuatro seguirían
soltando el foco, entre ellos el de la entrevista, que empezó todo. Por eso
`cargando` manda: el botón tiene tres estados (libre, ocupado y no disponible)
y ocupado gana. Ninguna de esas pantallas necesita cambiar.

## Tres caminos

### A. Ocupado, el botón usa `aria-disabled` e ignora el clic (recomendado)

Qué cambia:

- `Boton.tsx`: `disabled` nativo solo cuando llega `disabled` sin
  `cargando`. Ocupado, `aria-disabled="true"` y `aria-busy="true"`, y un clic
  que no llega al manejador de la pantalla y se cancela.
- La receta: las nueve clases del riesgo 2.
- El comentario de `Boton.tsx` y el de la receta dicen el acuerdo de la prop.
- Se quita el remiendo que ya no hace falta: el `flushSync` que la
  solicitud #291 puso en `verCelular`. La conversación
  sigue llevando el foco al campo al terminar de enviar, porque ahí se quiere
  seguir escribiendo; solo cambia su comentario.

- **Ganas:** un cambio arregla los 42 lugares sin tocar ninguna pantalla. El
  foco se queda donde la persona tocó. El lector de pantalla oye «no
  disponible, ocupado» en el botón donde está. Toda pantalla nueva lo tiene
  sin hacer nada. El Enter de un campo queda frenado por la misma guarda.
- **Pagas:** la guarda del clic pasa a ser la única barrera contra el segundo
  envío. Si un día alguien la quita, el Enter de un campo vuelve a enviar sin
  que nada lo note (medido): una prueba de punta a punta tiene que fijarla.
  Nueve clases de la receta cambian, y eso pide revisar capturas. El botón
  ocupado sigue en el orden del Tab: se puede llegar a él y pulsar Enter, y no
  pasa nada, que es lo esperado.
- **Se rompe si** una pantalla envía un formulario sin pasar por el clic del
  botón: `form.requestSubmit()` o un atajo de teclado propio. La guarda no lo
  ve. Hoy no hay ninguno en Talento ni en `ui-web` (revisado el 8-dic-2026).

### B. Se deja `disabled` y cada pantalla devuelve el foco con un patrón único

Qué cambia: un solo patrón en `ui-web` para devolver el foco cuando llega la
respuesta, el de la solicitud #291 (encender el botón y recién darle el foco).
Puede vivir en cada pantalla o dentro de `Boton`, que recuerda si tenía el foco
al ocuparse y lo devuelve al terminar.

- **Ganas:** el navegador frena el segundo envío y el Enter de un campo sin
  código propio. No cambia ninguna clase ni ninguna prueba del componente.
- **Pagas:** durante toda la espera la persona sigue sin foco, y en el teléfono
  de referencia con red lenta es lo más largo. No oye «ocupado». Si el patrón
  vive en las pantallas, son 42 lugares, ya resueltos de dos formas; si vive
  en `Boton`, tiene que decidir qué hacer cuando la persona tocó otra cosa
  mientras esperaba.
- **Se rompe si** la persona, mientras espera, toca otro campo y empieza a
  escribir: al llegar la respuesta, el foco salta al botón y le quita el campo.
  O, si el patrón vive en las pantallas, si una pantalla nueva lo olvida.

### C. Se deja como está y se corrige el comentario

Qué cambia: el comentario de `Boton.tsx` y el de la receta dicen la verdad:
«Ocupado, se apaga: no recibe toques ni foco. A la vista no se desvanece».
La prueba «no se apaga» cambia de nombre.

- **Ganas:** cero riesgo hoy, y lo escrito dice lo que pasa.
- **Pagas:** los 42 lugares siguen soltando el foco. axe no lo ve, así que
  RF-TAL-19 pasa con la falla adentro. Cada prueba de punta a punta que use el
  teclado después de un botón ocupado puede fallar a veces, como la de la
  entrevista. Los dos remiendos se quedan, distintos.
- **Se rompe si** una persona que usa lector de pantalla, o una auditoría,
  reporta que pierde su lugar. Entonces toca A o B con más pantallas escritas.

## La recomendación

- **DECIDÍ:** el camino A, y que `cargando` mande sobre `disabled` cuando
  llegan los dos.
- **DESCARTÉ:** B, porque deja a la persona sin foco durante toda la espera,
  que es justo lo largo en un celular lento, y reparte la solución en 42
  lugares que ya se resolvieron de dos formas distintas. C, porque escribe la
  falla en vez de quitarla.
- **SE ROMPE SI:** una pantalla envía un formulario sin pasar por el clic del
  botón, con `requestSubmit()` o un atajo de teclado propio. La guarda del
  botón no lo ve y nada frena el segundo envío. Para que no pase en silencio,
  la solicitud de A trae una prueba de punta a punta que pulsa Enter en un
  campo con el botón ocupado.

Mientras no se decida, nada cambia en el código. El remiendo de la solicitud
#291 sigue cuidando la única pantalla con una prueba que fallaba.

## Si se elige A: lo que trae su solicitud

Se hace como un arreglo con la skill `implementar`, junto con
`sistema-de-diseno`, y la revisa el subagente `revisor-de-pantallas`.

Las pruebas primero:

1. Ocupado, el botón lleva `aria-disabled="true"` y `aria-busy="true"`, y no
   lleva `disabled`.
2. Ocupado y apagado a la vez, manda ocupado.
3. Apagado sin estar ocupado, sigue llevando `disabled`.
4. La receta: ocupado, el botón no se desvanece ni se hunde.
5. En un navegador: al tocar un botón que se ocupa, el foco se queda en él
   mientras espera y después de la respuesta.
6. En un navegador: Enter en un campo con el botón de envío ocupado no envía
   otra vez.
7. En un navegador: tocar o pulsar Enter sobre el botón ocupado no llega al
   manejador de la pantalla.

Archivos: `paquetes/ui-web/src/Boton.tsx`, `paquetes/ui-recetas/recetas.ts`,
`paquetes/ui-web/pruebas/componentes.test.tsx`,
`aplicaciones/talento/pruebas-e2e/entrevista.e2e.ts`,
`aplicaciones/talento/src/entrevista-del-negocio.tsx` (se quita el remiendo) y
el comentario de `paquetes/ui-web/src/Conversacion.tsx`. Con capturas de antes
y después de las historias «Ocupado».

## Encontrado de paso

**El editor de avisos puede publicar mientras guarda el borrador.** Pasa hoy y
pasa con cualquiera de los tres caminos. En `editar-aviso.tsx`, «Publicar» es
el botón de envío del formulario y solo se ocupa cuando publica. Mientras
«Guardar borrador» espera, «Publicar» sigue libre: la tecla «Ir» en cualquier
campo manda a publicar el aviso. Al revés, mientras publica, «Guardar
borrador» se puede tocar. `guardar(form, publicar)` no tiene guarda, y cada
envío lleva un `op_id` nuevo. Los dos pedidos salen con la misma versión del
aviso: según cuál llegue primero, la persona termina con un error que no
buscó o con el aviso enviado a publicar sin quererlo. No se probó contra el
servidor; se lee en el código. El arreglo es de esa pantalla: los
dos botones ocupados o apagados mientras `ocupado !== null`, como ya hace
«Cerrar» en la misma página. Va en su propia solicitud, no en esta propuesta.
