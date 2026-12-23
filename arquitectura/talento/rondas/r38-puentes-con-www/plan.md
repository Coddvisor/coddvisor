# R38 Puentes con www: el plan

Autor: FA
Fecha: 2026-12-22

> Aprobó: pendiente. Falta aprobar primero la especificación. El plan sigue
> la opción recomendada de cada duda; si se elige otra, cambia lo que dice
> esa duda y nada más.

No hay módulo nuevo y las dependencias entre módulos no cambian. Casi todo es
de la web de Talento (`aplicaciones/talento/`). Lo demás: cuatro filas del
catálogo de orígenes de `empleo`, sus nombres y los textos nuevos en el
catálogo de textos y una propiedad optativa del marco de `paquetes/ui-web`.
El servidor, el Worker y la base de la cuenta no cambian: el servidor ya
frena una vuelta a otro sitio (RF-TAL-01).

La vuelta al aviso después de entrar no es de esta ronda: es de R30
(RF-TAL-08, decisión 4 de su plan), y la construye la #671 con
`aplicaciones/talento/src/regreso.ts`. Esta ronda suma a esa misma lista
cerrada un solo destino, «Publicar un aviso», y no crea otro mecanismo.

## El orden de la ronda

Tres solicitudes de código, en este orden de prioridad:

1. **Las marcas de www, en la base (T1 y T2).** No espera a nadie. Tiene que
   estar unida y aplicada en la base real antes de que se prenda la bandera
   de www (`talento.abierto`, en `Coddvisor/web`): si no, todo lo que llegue
   de www se cuenta como «Otro sitio».
2. **Volver a publicar (T3 a T6).** Espera a la #671 (R30, solicitud 1), que
   crea `regreso.ts`, cambia `entrarConGoogle` para recibir un regreso de esa
   lista y saca `DESDE_PARA_NEGOCIOS`. La #660 (R12, solicitud 4b), que creó
   «Para negocios» y la pieza del botón de Google, se unió el 23-dic-2026. Va
   antes de prender la bandera de www, junto con la #671: si no, quien llega
   desde www y entra se pierde en su cuenta.
3. **Los enlaces a www (T7 a T9).** Espera a que en www existan `/talento/` y
   el ancla `#buscar-trabajo` (fase 0 del lado de `Coddvisor/web`). No se
   publica un enlace a una página que responde 404.

La #666 (R12, «Publicar un aviso en tres pasos») cambia la pantalla de
publicar pero no su dirección `/avisos/nuevo`: no se pisan.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| Cuatro filas en `empleo.origen_de_visita`: `herramienta`, `articulo`, `sitio` y `compartido`, cada una reconocida por su marca (`forma_de_reconocer = 'marca'`, sin dominios), con su clave de texto, su orden después de los seis de hoy y su vigencia desde el día de la migración. Solo agrega filas: no cambia la tabla ni sus funciones | Migración nueva en `paquetes/base/migraciones-talento-comunidad/`, posterior a la última de esa base en `main` al construir, sellada con `pnpm candado` y con la foto rehecha con `pnpm foto` | RF-TAL-24 |
| Los nombres de las cuatro marcas para las cifras del equipo (duda 6) | `paquetes/textos/catalogo/es-PE/talento.json`, `talento.equipo.origenes.*` | RF-TAL-24 |
| Un destino más en la lista cerrada de R30: `A_PUBLICAR` (vuelve a `/avisos/nuevo`; si Google falla, a `/entrar?para=publicar`), y la lectura de la marca `para`, que solo acepta la palabra `publicar` y cualquier otra cosa la vuelve nada. `DESDE_PARA_NEGOCIOS` pasa a volver a `/avisos/nuevo`. El tipo `Regreso` suma solo esas dos direcciones fijas | `aplicaciones/talento/src/regreso.ts` de la #671 y su prueba | RF-TAL-44, RF-TAL-01 |
| `/entrar` lee `para` junto con `aviso`: con un aviso válido manda el de R30; si no, con `para=publicar`, `A_PUBLICAR`; si no, a la cuenta | `rutas/entrar.tsx` | RF-TAL-44 |
| «Publicar un aviso» sin sesión manda a `/entrar?para=publicar`; sin negocio, a `/abrir-negocio?para=publicar` | `negocio.ts` (`sinNegocio` y `misPermisos` reciben si vienen de publicar) y `rutas/editar-aviso.tsx` | RF-TAL-44 |
| Registrar el negocio lee `para`: con `publicar`, vuelve a `/avisos/nuevo`; si no, a la cuenta como hoy; sin sesión, entra con la misma marca | `rutas/abrir-negocio.tsx` | RF-TAL-44 |
| La vuelta de Google no se cuenta: antes de ir a Google, la web anota en el almacenamiento de la pestaña que va a entrar; el contador no cuenta la primera página que se pinta con esa nota y la borra | `cliente.ts` y `contador.ts` | RF-TAL-24 |
| «Para negocios» lleva a «Publicar un aviso»: el botón de Google usa `DESDE_PARA_NEGOCIOS`, que ya vuelve a `/avisos/nuevo`, y, con sesión, la acción es «Publicar un aviso» | `rutas/para-negocios.tsx` | RF-TAL-45, RF-TAL-44 |
| El marco acepta una línea de confianza optativa, debajo de la línea de servicio privado. El sistema no la pasa | `paquetes/ui-web/src/Marco.tsx`, su historia y su prueba | RF-TAL-45, RF-TAL-19 |
| Los textos y destinos nuevos: «Mientras tanto, arme su CV y su mensaje», «Guías para buscar trabajo», la línea de confianza y las dos direcciones de www con `utm_campaign=talento` (duda 3) | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-45 |
| La lista vacía ofrece el enlace a las herramientas de www; el pie de cada página suma el enlace a las guías y la línea de confianza | `rutas/inicio.tsx` (el `Vacio` de la lista) y `rutas/raiz.tsx` (`enlacesDelPie` y la línea) | RF-TAL-45, RF-TAL-19, RF-TAL-07 |
| La maqueta muestra la lista vacía con su enlace y el pie nuevo | `prototipos/talento-rediseno/` | RF-TAL-45 |

## Decisiones

### La vuelta a publicar usa el regreso de R30, con una marca fija

- **Se decidió:** la dirección lleva `?para=publicar`, una palabra fija. La
  página de entrar y la de registrar el negocio la cambian por un destino de
  la lista cerrada de `regreso.ts` (R30): `A_PUBLICAR`. Lo que no es
  exactamente esa palabra se ignora y se vuelve a la cuenta. Si también llega
  un número de aviso válido, manda el de R30: quien venía a postular sigue
  postulando.
- **Se descartó:** pasar la dirección de regreso (`?volver=/avisos/nuevo`), que
  pedía la primera versión de esta ronda. RF-TAL-08 lo prohíbe («nunca usa
  una dirección que llegó escrita en el pedido») y el plan de R30 lo descartó
  en su decisión 4: dentro de Talento llevaría a cualquier pantalla que
  alguien escriba en un enlace, aunque el servidor frene otro sitio. También
  se descartó un segundo archivo de vueltas (`vuelta.ts`): dos listas
  cerradas para lo mismo terminan diciendo cosas distintas. Y guardarla en el
  almacenamiento del navegador, que se pierde si la persona entra desde otra
  pestaña.
- **Se rompe si:** otra pantalla necesita una vuelta. Se suma a la misma
  lista de `regreso.ts`, con su marca fija y su prueba, nunca con una
  dirección.

### Sin negocio, se va a registrarlo, y se vuelve

- **Se decidió:** si la cuenta no tiene negocio activo cuando abre «Publicar
  un aviso», va a `/abrir-negocio?para=publicar`; al registrarlo vuelve
  ahí. Si ya no tiene acceso al negocio elegido, se le dice, como hoy. Quien
  abre «Registrar mi negocio» desde su cuenta sigue volviendo a su cuenta.
- **Se descartó:** mandar siempre a la cuenta, como hoy, que obliga a buscar
  «Publicar» otra vez; y abrir el formulario de registro dentro de «Publicar
  un aviso», que mezcla dos pantallas y cambia RF-TAL-02 más de lo necesario.
- **Se rompe si:** R24 (elegir negocio) deja cuentas con varios negocios y
  ninguno elegido. Ahí, sin negocio activo no es lo mismo que sin negocio:
  esa cuenta debe ir a elegir, no a registrar otro. R24 lo cambia en
  `negocio.ts`, en el mismo lugar.

### La vuelta de Google no se cuenta, con una nota de la pestaña

- **Se decidió:** antes de ir a Google, la web anota en el almacenamiento de
  la pestaña que va a entrar. El contador no cuenta la primera página que se
  pinta con esa nota y la borra. La nota no tiene nada de la persona, no viaja
  al servidor y muere con la pestaña.
- **Se descartó:** marcar la vuelta en la dirección (`?entro=1`), que el
  contador leería como una marca más y quedaría en el enlace si la persona lo
  comparte; y dejarlo como hoy, donde la vuelta, que llega desde una página de
  Google, se cuenta como una visita desde los buscadores e infla justo la cifra
  que la fase 1 quiere leer.
- **Se rompe si:** el navegador no deja escribir en el almacenamiento de la
  pestaña (modo privado estricto). Se degrada así: la vuelta se cuenta como
  hoy, y nada más falla.

### Los destinos de www, en el catálogo de textos

- **Se decidió:** cada destino es una clave del catálogo de textos, como ya
  es el del libro de reclamaciones (`talento.marco.libro_direccion`). Lleva
  la marca de campaña fija dentro del valor.
- **Se descartó:** un archivo de ajustes aparte para dos direcciones, y
  escribirlas en la pantalla.
- **Se rompe si:** www cambia la dirección de `/talento/` o el ancla. Se
  cambia el valor del catálogo en una solicitud; ninguna pantalla cambia.

### La línea de confianza, una propiedad optativa del marco

- **Se decidió:** el marco de `paquetes/ui-web` acepta una línea más,
  optativa, debajo de la línea de servicio privado. Talento la pasa; el
  sistema no.
- **Se descartó:** sumar la frase al texto de la línea de servicio privado,
  que cambia lo que RF-TAL-19 pide y lo que el sistema comparte; y pintarla
  dentro de cada página, que la repite en cada ruta.
- **Se rompe si:** el pie se queda sin espacio en 360 px con el libro, las
  guías y dos líneas. Lo mira la captura de T8 en claro y en oscuro.

### Las marcas solo agregan filas

- **Se decidió:** una migración que inserta cuatro filas con su vigencia. No
  cambia la tabla, sus restricciones ni sus funciones, y no cierra ninguna
  vigencia de las de hoy.
- **Se descartó:** reconocer a www por su dominio (una fila con
  `coddvisor.com`), que juntaría herramientas, guías y portada en una sola
  cifra y no sabría de los enlaces compartidos, que no traen dominio.
- **Se rompe si:** una marca nueva choca con otra vigente. Lo frena el
  disparador `sin_cruces` de la tabla, y la prueba de la migración lo dice.

## Pruebas

Cada prueba nombra su código, como pide `../../../requerimientos/LEEME.md`.

| Código y caso | Cómo |
|---|---|
| RF-TAL-24: una visita con `?de=herramienta`, `articulo`, `sitio` y `compartido` se reconoce con su código | Base, en el motor, con el catálogo de la migración, y la prueba de `origenDeLaVisita` del servidor |
| RF-TAL-24: una marca desconocida se reconoce por el dominio | Servidor, en la misma prueba |
| RF-TAL-24: las cuatro filas no se cruzan con las de hoy y el catálogo sigue completo | Base, en el motor (`catalogos-del-contador.test.ts`) |
| RF-TAL-24: cada clave de texto de los orígenes existe en el catálogo de textos | Textos |
| RF-TAL-24: la primera página después de volver de Google no se cuenta; la siguiente sí | Web, unidad (`contador.test.ts`) |
| RF-TAL-44: `para=publicar` da `A_PUBLICAR`; otra palabra, una dirección, mayúsculas, espacios o la palabra repetida dan nada y la persona va a su cuenta | Web, unidad (`regreso.test.ts` de R30, con los casos nuevos) |
| RF-TAL-44 y RF-TAL-08: con un número de aviso válido y `para=publicar` a la vez, manda el regreso del aviso | Web, unidad |
| RF-TAL-44 y RF-TAL-01: el regreso que se pide a Google es `/avisos/nuevo`; el de error es `/entrar?para=publicar` | Web, unidad, con el pedido simulado |
| RF-TAL-44: sin sesión, «Publicar un aviso» vuelve ahí; sin negocio, pasa por registrarlo y vuelve | De punta a punta |
| RF-TAL-44: registrar un negocio desde la cuenta sigue llegando a la cuenta | Web, unidad, y la prueba de hoy de abrir negocio |
| RF-TAL-44 y RF-TAL-33: con Talento cerrado y sin alta, la página de entrar dice por qué y conserva la marca | De punta a punta |
| RF-TAL-44: la dirección de la vuelta no lleva ningún dato de la persona ni del negocio | Web, unidad, sobre `regreso.ts`: solo destinos fijos |
| RF-TAL-45: la lista vacía muestra el enlace a las herramientas de www; con avisos, no | Web, unidad, y de punta a punta con la lista vacía |
| RF-TAL-45 y RF-TAL-19: cada página lleva el enlace a las guías y la línea de confianza en el pie, y axe no encuentra faltas | La prueba de hoy de RF-TAL-19, con los casos nuevos |
| RF-TAL-45: los textos y destinos salen del catálogo; el destino solo lleva `utm_campaign=talento` | Textos y web, unidad |
| RF-TAL-45 y RF-TAL-44: «Para negocios», con y sin sesión, lleva a «Publicar un aviso» | De punta a punta |
| RF-TAL-27: la página pública no pasa el techo | La prueba del peso de hoy |
| Persona sin contexto | Un dueño sin contexto técnico, sin sesión ni negocio, llega a publicar su aviso sin ayuda; la solicitud de código dice cómo le fue |

## Riesgos

- **Dos a la vez.** Una pestaña entra para publicar y otra para postular:
  cada una lleva su marca en su propia dirección y vuelve a lo suyo. La nota
  del contador es de cada pestaña.
- **Sin red o con un servicio caído.** Si Google no responde, la página de
  entrar lo dice y la marca queda en su dirección para el reintento. Si www
  no responde, el enlace lleva a una página que no abre; Talento no depende
  de www para nada más. Si la migración no llegó a la base real, las visitas
  con las marcas nuevas se cuentan como hoy («Otro sitio»): no se pierde
  ninguna visita, solo su nombre. Por eso va primero.
- **Una persona sin ayuda.** Volver a «Publicar un aviso» no se explica. Lo que no se
  prueba aquí es si «Guías para buscar trabajo» se entiende como «salir de
  Talento»: se mira en la prueba con una persona.
- **Una redirección abierta.** Por eso la dirección no lleva un destino,
  solo una palabra fija, y el destino sale de la lista de `regreso.ts`. La
  revisión adversaria intenta igual que `para` lleve a otro lado (una
  dirección, codificaciones, la palabra repetida) y prueba la vuelta de
  error.
- **La bandera de www y la apertura se mueven en repositorios distintos.** Si
  se prende la bandera de www antes de que esta ronda esté en producción,
  quien llega desde www y entra se pierde en su cuenta, y sus visitas se
  cuentan como «Otro sitio». La condición para prenderla, que confirma un
  administrador, nombra la #671 (R30) y las solicitudes 1 y 2 de esta ronda.
- **La línea de confianza promete.** «Nunca le escribe primero por WhatsApp»
  ata a la fase 2: un canal de WhatsApp que escriba primero cambia la línea
  antes de salir.

## Qué no cambia

El servidor, sus rutas y su revisión del regreso; la sesión, la cookie y la
lista de invitados; el Worker y lo que pone en la cabecera de un aviso;
postular, el perfil y su vuelta al aviso (R30); lo que muestra cada aviso; la regla
de quién puede publicar; el panel del equipo y cómo cuenta (solo suma nombres
de origen); el contenido de la lista cuando tiene avisos. Nada de `Coddvisor/web`
ni de su bandera. Nada de esta ronda abre Talento, quita la orden de no
mostrar a los buscadores ni enlaza desde www a talento.coddvisor.com.

## Skills y revisores

`base-de-datos` (las cuatro filas, el sello y la foto), `pantalla` y
`design-taste-frontend` (la lista vacía y el pie), `sistema-de-diseno` (la
línea del marco), `textos` (los textos, los destinos y los nombres de
origen) y `ruta-de-api` solo para confirmar que el servidor no cambia. El plan
sigue la ficha del subagente `arquitecto` (en esta sesión no se lanzó como
agente aparte). Revisan `revisor-de-base`,
`revisor-de-pantallas`, `revisor-privacidad` (la vuelta y la nota del
contador) y `/revision-adversaria`: hay una migración y un destino nuevo después de
entrar, que es una puerta para una redirección abierta.
