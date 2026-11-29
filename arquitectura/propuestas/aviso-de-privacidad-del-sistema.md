# El aviso de privacidad del sistema

Estado: **propuesta construida, para aprobar**. Va en la misma solicitud que su
código. Escrita el 29 de noviembre de 2026, leyendo `main` en `98b5aaa`.

## El problema

El sistema (`app.coddvisor.com`) guarda datos de personas desde que alguien
intenta entrar, y no muestra ningún aviso. La ley pide informar antes de
recopilar (reglamento de la Ley 29733, D.S. 016-2024-JUS, art. 6.1; lo que se
informa está en la Ley 29733, art. 18). Hoy solo hay cuentas del equipo. Esto
tiene que estar **antes de que entre el primer negocio de fuera**.

## Lo que se decidió

DECIDÍ: un aviso propio del sistema, en `app.coddvisor.com/privacidad/`. Es una
página de la oficina con sus textos en el catálogo (`privacidad.*`). Lo enlazan
las tres pantallas que piden datos: «Entre a su negocio», «Abra su negocio con
Google» y las cuatro preguntas de «Abra su negocio», en otra pestaña para no
perder lo escrito. Su versión vive en el catálogo (`privacidad.version`), y cada
cuenta nueva guarda la que regía al nacer (`control.cuenta.aviso_version`).

DESCARTÉ: una sección nueva en el aviso del sitio (`web/src/pages/privacidad.astro`),
porque el sitio y el sistema se publican por separado. El sistema tendría que
copiar la versión del sitio. Si el sitio sube su versión por un cambio suyo (un
formulario nuevo), las cuentas guardarían una versión distinta de la que se
mostró, y nadie lo notaría. Además, el sistema crecerá a otros países con su
ley, y el sitio es del Perú.

DESCARTÉ también: deducir la versión de la fecha en que nació la cuenta
(`creado_en`). El aviso puede cambiar dos veces el mismo día, y la hora en que
se publica la decide una aprobación del fundador, no el código.

SE ROMPE SI: alguien cambia lo que dice el aviso sin subir su versión (lo frena
`aplicaciones/oficina/pruebas/privacidad.test.ts`, que guarda la huella de cada
versión); si «Entrar a la comunidad» crea cuentas sin enlazar este aviso ni
anotar su versión (hoy no crea ninguna); o si entra un segundo país: el servicio
anota siempre la versión del catálogo `es-PE`.

## Cómo se guarda la versión

DECIDÍ: una puerta nueva, `identidad.anotar_aviso_de_privacidad`, que el
servicio llama después de `registrar_cuenta`, **en la misma transacción**. Anota
solo si la cuenta nació en esa transacción. El disparador de la cuenta lo cuida
para todos, también para quien migra: la versión se pone una vez y no cambia.

DESCARTÉ: un parámetro más en `registrar_cuenta`, porque cambiar sus parámetros
obliga a quitar la de antes (BD-14). Entre la migración y el despliegue del
servicio nuevo, nadie podría abrir un negocio.

SE ROMPE SI: alguien separa la anotación en otra transacción (otro `prestar`
del servicio). La cuenta nacería sin versión y ya no se le podría poner. Lo
frena la prueba del servicio en `aplicaciones/servicio/pruebas/abrir.test.ts`.

Las cuentas que ya existen quedan sin versión. Es la verdad: nadie les mostró
un aviso. Llenarlas diría lo contrario.

## Qué guarda el sistema, leído en el código

Es lo que dice el aviso. Nada más.

| Dato | Dónde | De dónde sale |
|---|---|---|
| Correo y nombre | `control.cuenta`, y Supabase Auth | Google, o el correo y la contraseña |
| Enlace a la foto y el número de la cuenta de Google | Supabase Auth (`user_metadata`, identidades) | Google, con el permiso `profile` que pide Supabase |
| Contraseña cifrada | Supabase Auth | Solo si la cuenta tiene una |
| Clave de la app de códigos, y desde cuándo | Supabase Auth; `control.cuenta.segundo_paso_anotado_en` | Si activa el segundo paso |
| Negocios, rol y desde cuándo; sesiones cerradas | `control.acceso`, `identidad.membresia`, `control.sesion_cerrada` | Al abrir un negocio y al salir |
| Huella de la IP, del correo y de la cuenta, por ventana | `control.cupo_usado`; la del correo también en `control.alta_permitida` | Cada intento de entrar y cada permiso de alta |
| IP y señales del navegador | Cloudflare Turnstile (`remoteip`) | Al probar que es una persona |
| Nombre, RUC, régimen, rubro, detalle, distrito | `nucleo.empresa`, `nucleo.establecimiento`, `configuracion.rubro_elegido`, `configuracion.detalle_del_rubro` | Las cuatro preguntas |
| Cookies de sesión; correo y respuestas en la pestaña; «Más tarde» | El navegador | Mientras entra y abre su negocio |

`identidad.entrada` (la IP de cada entrada) existe pero nadie la escribe: el
aviso no la menciona. Cuando el servicio la escriba, el aviso sube de versión.

## Lo que el aviso promete y el código todavía no hace

Las dos tienen que estar **antes del primer negocio de fuera**, igual que el
aviso. Van como trabajo aparte.

1. **Borrar las huellas vencidas.** El aviso dice que sirven mientras dura su
   conteo (cinco minutos o un día) y que después se borran. Hoy nadie borra
   `control.cupo_usado` ni `control.alta_permitida`. No borrar un dato que ya
   cumplió su fin es infracción leve (reglamento, art. 132.3).
2. **Cerrar una cuenta a pedido.** El aviso dice que, si lo pide, se borran sus
   datos. Hoy no hay puerta para eso, `control.cuenta` no admite un correo
   vacío y nadie corre SQL a mano. Hace falta una puerta que vacíe el correo y
   el nombre (como `comunidad.olvidar_perfil`) y borre el usuario en Supabase Auth.

Una prueba de la base ya cuida una parte de la promesa: ningún tope de intentos
cuenta más de un día.

## Para la fundadora

1. **Aprobar el aviso propio** (lo decidido arriba). Si no responde, queda así.
2. **La base del envío.** El aviso cita el contrato con cada proveedor
   (reglamento, art. 20.1) para todos, y además lo necesario para el servicio
   (Ley 29733, art. 15.4) para quien tiene cuenta. La guía de la #161 deja el
   15.4 para cuando existan las condiciones del servicio. Recomiendo mantener
   las dos: la primera sostiene sola el envío; la segunda no cuesta nada.
3. **Razón social, RUC y domicilio.** Faltan aquí y en el sitio. Se llenan en
   `web/servidor/titular.js` y en `privacidad.responsable`; una prueba exige
   que digan lo mismo.

## Para el abogado

- El régimen de una persona natural deja ver en qué rango están sus ingresos.
  La ley cuenta los ingresos entre los datos sensibles (Ley 29733, art. 2.5), y
  esos piden consentimiento por escrito (art. 13.6). ¿Basta con que sea opcional
  («No estoy seguro»), o hace falta una casilla?
- ¿Sirve la excepción del contrato (art. 15.4) sin condiciones del servicio escritas?
- ¿Cuánto se guardan los datos del negocio después de que deja Coddvisor?
