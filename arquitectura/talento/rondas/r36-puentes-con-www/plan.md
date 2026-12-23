# R36 Puentes con www: el plan

Autor: FA
Fecha: 2026-12-22

> Aprobó: pendiente. Falta aprobar primero la especificación. El plan sigue
> la opción recomendada de cada duda; si se elige otra, cambia lo que dice
> esa duda y nada más.

No hay módulo nuevo y las dependencias entre módulos no cambian. Casi todo es
de la web de Talento (`aplicaciones/talento/`). Lo demás: cuatro filas del
catálogo de orígenes de `empleo`, sus nombres y los textos nuevos en el
catálogo de textos, una propiedad optativa del marco de `paquetes/ui-web` y
mover a los contratos de `empleo` la forma de la dirección de un aviso, que
hoy vive en su servidor. El servidor, el Worker y la base de la cuenta no
cambian: el servidor ya frena una vuelta a otro sitio (RF-TAL-01).

## El orden de la ronda

Tres solicitudes de código, en este orden de prioridad:

1. **Las marcas de www, en la base (T1 y T2).** No espera a nadie. Tiene que
   estar unida y aplicada en la base real antes de que se prenda la bandera
   de www (`talento.abierto`, en `Coddvisor/web`): si no, todo lo que llegue
   de www se cuenta como «Otro sitio».
2. **La vuelta (T3 a T10).** Espera a la #660 (R12, solicitud 4b), que crea
   «Para negocios», saca el botón de Google a su propia pieza y cambia
   `entrarConGoogle` (duda 4). Va antes de prender la bandera de www: si no,
   quien postula desde www se pierde en su cuenta.
3. **Los enlaces a www (T11 a T13).** Espera a la #660, que cambia la lista y
   el pie, y a que en www existan `/talento/` y el ancla `#buscar-trabajo`
   (fase 0 del lado de `Coddvisor/web`). No se publica un enlace a una página
   que responde 404.

La #666 (R12, «Publicar un aviso en tres pasos») cambia la pantalla de
publicar pero no su dirección `/avisos/nuevo`: no se pisan. La #668 (R35)
también suma un requerimiento al final de `RF-TAL.md`: la segunda en unirse
junta los dos.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| Cuatro filas en `empleo.origen_de_visita`: `herramienta`, `articulo`, `sitio` y `compartido`, cada una reconocida por su marca (`forma_de_reconocer = 'marca'`, sin dominios), con su clave de texto, su orden después de los seis de hoy y su vigencia desde el día de la migración. Solo agrega filas: no cambia la tabla ni sus funciones | Migración nueva en `paquetes/base/migraciones-talento-comunidad/`, posterior a la última de esa base en `main` al construir, sellada con `pnpm candado` y con la foto rehecha con `pnpm foto` | RF-TAL-24 |
| Los nombres de las cuatro marcas para las cifras del equipo (duda 6) | `paquetes/textos/catalogo/es-PE/talento.json`, `talento.equipo.origenes.*` | RF-TAL-24 |
| La forma de la dirección de un aviso (palabras y código, o el código solo), en un solo lugar sin Zod, que leen el servidor y la web | `modulos/empleo/contratos/`, un archivo nuevo sin Zod; `modulos/empleo/servidor/rutas.ts` pasa a usarlo. El Worker de `sistema/` conserva su copia: es otro espacio de trabajo | RF-TAL-44 |
| La lista cerrada de vueltas: una función pura que recibe un texto y devuelve la página a la que se vuelve o nada. Acepta `/aviso/<dirección>` con la forma de arriba y `/avisos/nuevo`; rechaza otro sitio, dos barras, barra invertida, `..`, búsqueda, ancla, mayúsculas fuera de la forma y lo que pase de un largo | `aplicaciones/talento/src/vuelta.ts`, nuevo | RF-TAL-44, RF-TAL-01 |
| Entrar con una vuelta: `entrarConGoogle` acepta, además de `/cuenta` e `/invitacion`, la vuelta validada; si Google falla, vuelve a la página de entrar con la misma vuelta | `aplicaciones/talento/src/cliente.ts`, `rutas/entrar.tsx` y la pieza del botón de Google de la #660 | RF-TAL-44, RF-TAL-01 |
| `/entrar` lee `?volver=` y lo pasa por la lista; lo que no pasa se descarta al leer la dirección | `rutas/entrar.tsx` | RF-TAL-44 |
| «Quiero postular» sin sesión, en la página del aviso y en el aviso al lado de la lista, manda a `/entrar?volver=/aviso/<dirección>` | `piezas/aviso.tsx` | RF-TAL-44, RF-TAL-08 |
| «Publicar un aviso» sin sesión manda a `/entrar?volver=/avisos/nuevo`; sin negocio, a `/abrir-negocio?volver=/avisos/nuevo` | `negocio.ts` (`sinNegocio` y `misPermisos` reciben de dónde vienen) y `rutas/editar-aviso.tsx` | RF-TAL-44 |
| Registrar el negocio vuelve a la vuelta validada, o a la cuenta como hoy; sin sesión, entra con la misma vuelta | `rutas/abrir-negocio.tsx` | RF-TAL-44 |
| Dentro de otra aplicación, el enlace que se copia desde entrar es el del aviso; se quita la nota «no lleva al trabajo» | `rutas/entrar.tsx`, `piezas/entrada-desde-otra-app.tsx` y la clave `talento.entrar.otra_app_trabajo` | RF-TAL-44, RF-TAL-01 |
| La vuelta de Google no se cuenta: antes de ir a Google, la web anota en el almacenamiento de la pestaña que va a entrar; el contador no cuenta la primera página que se pinta con esa nota y la borra | `cliente.ts` y `contador.ts` | RF-TAL-24 |
| «Para negocios» lleva a «Publicar un aviso»: el botón de Google vuelve a `/avisos/nuevo` y, con sesión, la acción es «Publicar un aviso» | `rutas/para-negocios.tsx` de la #660 (o, si se cierra sin unir, la tarjeta «¿Tiene un negocio?» de `rutas/inicio.tsx`) | RF-TAL-45, RF-TAL-44 |
| El marco acepta una línea de confianza optativa, debajo de la línea de servicio privado. El sistema no la pasa | `paquetes/ui-web/src/Marco.tsx`, su historia y su prueba | RF-TAL-45, RF-TAL-19 |
| Los textos y destinos nuevos: «Mientras tanto, arme su CV y su mensaje», «Guías para buscar trabajo», la línea de confianza y las dos direcciones de www con `utm_campaign=talento` (duda 3) | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-45 |
| La lista vacía ofrece el enlace a las herramientas de www; el pie de cada página suma el enlace a las guías y la línea de confianza | `rutas/inicio.tsx` (el `Vacio` de la lista) y `rutas/raiz.tsx` (`enlacesDelPie` y la línea) | RF-TAL-45, RF-TAL-19, RF-TAL-07 |
| La maqueta muestra la lista vacía con su enlace y el pie nuevo | `prototipos/talento-rediseno/` | RF-TAL-45 |

## Decisiones

### La vuelta viaja en la dirección de entrar, no en la memoria del navegador

- **Se decidió:** `/entrar?volver=/aviso/<dirección>` (y lo mismo en
  `/abrir-negocio`). La página de entrar la valida al leer su dirección y la
  pasa a Google como el regreso.
- **Se descartó:** guardarla en el almacenamiento de la pestaña. No se ve,
  pero se pierde si la persona copia el enlace y lo abre en otro navegador,
  justo el caso de «otra aplicación» de #595, y no se puede probar mirando la
  dirección. Tampoco se descartaría sola: quedaría guardada para la siguiente
  entrada.
- **Se rompe si:** la vuelta empieza a llevar algo de la persona (lo que
  escribió, su búsqueda). La lista cerrada lo impide: solo acepta dos formas
  sin búsqueda ni ancla, y una prueba lo cuida.

### Una lista cerrada en la web, además de la revisión del servidor

- **Se decidió:** la web solo pide volver a la página de un aviso o a
  «Publicar un aviso», con la forma exacta de la dirección. Lo demás se ignora
  y se vuelve a la cuenta.
- **Se descartó:** confiar solo en el servidor, que revisa que el regreso sea
  de Talento. Eso frena otro sitio, pero deja usar la vuelta para llevar a
  alguien a cualquier página de Talento después de entrar (una página de
  equipo, una que cambia algo al abrirse). También se descartó una lista por
  prefijo (`/aviso/` y lo que siga), que acepta `..` y rutas que no existen.
- **Se rompe si:** cambia la forma de la dirección de un aviso y la web no se
  entera. Por eso la forma sale de un solo lugar de los contratos de `empleo`,
  que lee también el servidor; la copia del Worker la cuida su propia prueba.

### La forma de la dirección pasa a los contratos, sin Zod

- **Se decidió:** un archivo de `modulos/empleo/contratos/` sin Zod, con la
  forma del código y de la dirección. Lo importan el servidor y la web.
- **Se descartó:** escribir la forma otra vez en la web (dos copias que se
  separan) e importarla del contrato con Zod, que la web dejó de cargar en
  R23.
- **Se rompe si:** el Worker de `sistema/` cambia su copia sin tocar esta.
  Hoy no comparten paquete; la prueba del Worker sigue fijando su forma.

### Sin negocio, se va a registrarlo, y se vuelve

- **Se decidió:** si la cuenta no tiene negocio activo cuando abre «Publicar
  un aviso», va a `/abrir-negocio?volver=/avisos/nuevo`; al registrarlo vuelve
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
  guías y dos líneas. Lo mira la captura de T12 en claro y en oscuro.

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
| RF-TAL-44: la lista acepta `/aviso/<dirección>` y `/avisos/nuevo`; rechaza otro sitio, `//`, `\`, `..`, búsqueda, ancla, otra página de Talento y un texto muy largo | Web, unidad (`vuelta.test.ts`) |
| RF-TAL-44: `/entrar?volver=` con algo fuera de la lista se lee como sin vuelta | Web, unidad |
| RF-TAL-44 y RF-TAL-01: el regreso que se pide a Google es la vuelta; el de error es la página de entrar con la misma vuelta | Web, unidad, con el pedido simulado |
| RF-TAL-44 y RF-TAL-08: sin sesión, «Quiero postular» en la página del aviso y en el aviso al lado lleva a entrar con la vuelta del aviso; después de entrar se está en el aviso | De punta a punta, con la entrada de prueba |
| RF-TAL-44: sin sesión, «Publicar un aviso» vuelve ahí; sin negocio, pasa por registrarlo y vuelve | De punta a punta |
| RF-TAL-44: registrar un negocio desde la cuenta sigue llegando a la cuenta | Web, unidad, y la prueba de hoy de abrir negocio |
| RF-TAL-44 y RF-TAL-33: con Talento cerrado y sin alta, la página de entrar dice por qué y conserva la vuelta | De punta a punta |
| RF-TAL-44 y RF-TAL-01: dentro de otra aplicación, se copia la dirección del aviso | Web, unidad (`entrar-desde-otra-app.test.ts`) |
| RF-TAL-44: la dirección de la vuelta no lleva ningún dato de la persona | Web, unidad, sobre la lista: solo dos formas sin búsqueda |
| RF-TAL-45: la lista vacía muestra el enlace a las herramientas de www; con avisos, no | Web, unidad, y de punta a punta con la lista vacía |
| RF-TAL-45 y RF-TAL-19: cada página lleva el enlace a las guías y la línea de confianza en el pie, y axe no encuentra faltas | La prueba de hoy de RF-TAL-19, con los casos nuevos |
| RF-TAL-45: los textos y destinos salen del catálogo; el destino solo lleva `utm_campaign=talento` | Textos y web, unidad |
| RF-TAL-45: «Para negocios», con y sin sesión, lleva a «Publicar un aviso» | De punta a punta |
| RF-TAL-27: la página pública no pasa el techo | La prueba del peso de hoy |
| Persona sin contexto | Una persona sin contexto técnico postula desde un enlace de WhatsApp sin ayuda; la solicitud de código dice cómo le fue |

## Riesgos

- **Dos a la vez.** Dos pestañas entran a la vez desde dos avisos: cada una
  lleva su vuelta en su propia dirección y vuelve a su aviso. La nota del
  contador es de cada pestaña. Un aviso que se cierra mientras la persona
  entra: vuelve a su página, que dice que ya no está, como hoy con un enlace
  viejo; nada se envía solo.
- **Sin red o con un servicio caído.** Si Google no responde, la página de
  entrar lo dice y la vuelta queda en su dirección para el reintento. Si www
  no responde, el enlace lleva a una página que no abre; Talento no depende
  de www para nada más. Si la migración no llegó a la base real, las visitas
  con las marcas nuevas se cuentan como hoy («Otro sitio»): no se pierde
  ninguna visita, solo su nombre. Por eso va primero.
- **Una persona sin ayuda.** Volver al mismo aviso no se explica. Lo que no se
  prueba aquí es si «Guías para buscar trabajo» se entiende como «salir de
  Talento»: se mira en la prueba con una persona.
- **Una redirección abierta.** Es la razón de la lista cerrada. La revisión
  adversaria intenta romperla con codificaciones (`%2F%2F`, `%5C`, una barra
  invertida, un punto Unicode) y con la vuelta de error.
- **La bandera de www y la apertura se mueven en repositorios distintos.** Si
  se prende la bandera de www antes de que esta ronda esté en producción,
  quien llega desde www y postula se pierde en su cuenta, y sus visitas se
  cuentan como «Otro sitio». La condición para prenderla, que confirma un
  administrador, nombra las solicitudes 1 y 2 de esta ronda.
- **La línea de confianza promete.** «Nunca le escribe primero por WhatsApp»
  ata a la fase 2: un canal de WhatsApp que escriba primero cambia la línea
  antes de salir.

## Qué no cambia

El servidor, sus rutas y su revisión del regreso; la sesión, la cookie y la
lista de invitados; el Worker y lo que pone en la cabecera de un aviso;
postular, el perfil y su vuelta al aviso; lo que muestra cada aviso; la regla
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
contador) y `/revision-adversaria`: hay una migración y una vuelta después de
entrar, que es una puerta para una redirección abierta.
