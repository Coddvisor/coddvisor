# El aviso de privacidad del sistema

Estado: **propuesta construida, para aprobar**. Va en la misma solicitud que su
código. Escrita el 29 de noviembre de 2026, leyendo `main` en `19d01b8`.

## El problema

El sistema (`app.coddvisor.com`) guarda datos de personas desde que alguien
intenta entrar, y no muestra ningún aviso. La ley pide informar antes de
recopilar (reglamento de la Ley 29733, D.S. 016-2024-JUS, art. 6.1; lo que se
informa está en la Ley 29733, art. 18). Hoy solo hay cuentas del equipo, pero
«Abra su negocio con Google» ya está abierto a cualquiera.

## Dónde vive el aviso

DECIDÍ: un aviso propio del sistema, en `app.coddvisor.com/privacidad/`. Es una
página de la oficina con sus textos en el catálogo (`privacidad.*`). Lo enlazan
«Entre a su negocio», «Abra su negocio con Google» (con una línea corta antes
del botón), las cuatro preguntas de «Abra su negocio», la lista de negocios y el
inicio. Se abre en la misma pestaña: lo escrito queda guardado en ella, y
«Volver» regresa a la misma pantalla.

DESCARTÉ: una sección nueva en el aviso del sitio (`web/src/pages/privacidad.astro`).
Es otro banco de datos (el 4, «Clientes») con otra finalidad, y quien abre su
negocio no tiene por qué leer lo de los formularios del sitio. Además, el
sistema crecerá a otros países con su ley, y el sitio es del Perú.

SE ROMPE SI «Entrar a la comunidad» crea cuentas sin enlazar este aviso ni decir
cuál mostró (hoy no crea ninguna), o si alguien cambia lo que dice el aviso sin
subir su versión. Eso último lo frena una prueba
(`aplicaciones/servicio/pruebas/aviso.test.ts`), que guarda la huella de lo que
dice cada versión.

## Qué versión se guarda en cada cuenta

DECIDÍ: «Abra su negocio con Google» dice en la ida a Google qué aviso mostró
(su idioma y `privacidad.version`, como `es-PE/2026-11-29`). El servicio lo lleva
en la cookie del ida y vuelta y lo anota en la cuenta nueva **solo si es uno
publicado** (`aplicaciones/servicio/aviso.ts`). Lo anota una puerta nueva,
`identidad.anotar_aviso_de_privacidad`, en la misma transacción que
`registrar_cuenta`. El disparador de la cuenta lo cuida para todos, también para
quien migra: se pone una vez, al nacer la cuenta, y no cambia.

DESCARTÉ:
- Que el servicio anote la versión que él cree vigente. La página («Desplegar el
  repartidor») y el servicio («Desplegar el servicio») se publican por separado,
  cada uno con su aprobación. Si el servicio llega primero, las cuentas
  guardarían un aviso que nadie vio. Lo encontró la revisión independiente.
- Un parámetro más en `registrar_cuenta`: cambiar sus parámetros obliga a
  quitar la de antes (BD-14), y entre la migración y el servicio nuevo nadie
  podría abrir un negocio.
- Deducir la versión de la fecha en que nació la cuenta: el aviso puede cambiar
  dos veces el mismo día, y la hora de publicarlo la decide una aprobación.

SE ROMPE SI alguien separa la anotación en otra transacción (otro `prestar` del
servicio): la cuenta nacería sin versión y ya no se le podría poner. Lo cuida la
prueba del servicio en `aplicaciones/servicio/pruebas/abrir.test.ts`.

Una cuenta queda **sin versión** cuando no se sabe qué aviso vio: las que
nacieron antes de este cambio, y las de una página que no dijo un aviso
publicado (por ejemplo, mientras se publica una versión nueva). Es la verdad.
Por eso la base no exige que toda cuenta tenga versión.

## Qué guarda el sistema, leído en el código

Es lo que dice el aviso. Nada más.

| Dato | Dónde | De dónde sale |
|---|---|---|
| Correo y nombre | `control.cuenta`, y Supabase Auth | Google, o el correo y la contraseña |
| Enlace a la foto y número de la cuenta de Google | Supabase Auth (`user_metadata`, identidades) | Google, con el permiso `profile` que pide Supabase |
| Contraseña cifrada | Supabase Auth | Solo si la cuenta tiene una |
| Clave de la app de códigos, y desde cuándo | Supabase Auth; `control.cuenta.segundo_paso_anotado_en` | Si activa el segundo paso |
| Negocios, rol y desde cuándo; sesiones cerradas | `control.acceso`, `identidad.membresia`, `control.sesion_cerrada` | Al abrir un negocio y al salir |
| Huella de la IP y, según el caso, del correo o de la cuenta, por ventana | `control.cupo_usado`; la del correo también en `control.alta_permitida` | La contraseña, el código de la app y el permiso de alta. Entrar con Google no guarda huella |
| Cuándo se creó la cuenta y cuándo entró, con el correo y la IP del pedido | El registro de Supabase Auth (sin comprobar en el panel) | Cada alta y cada entrada |
| IP y señales del navegador | Cloudflare Turnstile, que usa las señales también por su cuenta | Al probar que es una persona |
| Nombre, RUC, régimen, rubro, detalle, distrito | `nucleo.empresa`, `nucleo.establecimiento`, `configuracion.rubro_elegido`, `configuracion.detalle_del_rubro` | Las cuatro preguntas |
| Cookies de sesión; correo y respuestas en la pestaña; «Más tarde» | El navegador | Mientras entra y abre su negocio |
| Una copia de toda la base, cada día, por siete días | Supabase (plan Pro) | Sola |

`identidad.entrada` (la IP de cada entrada) existe, pero nadie la escribe: el
aviso no la menciona. Cuando el servicio la escriba, el aviso sube de versión.

## Lo que el código todavía no hace

El aviso dice la verdad de hoy: las huellas vencidas y el registro de Supabase
**siguen guardados**, y estamos preparando que se borren solos. Antes de abrir
el sistema a todos hacen falta tres cosas. Van como trabajo aparte:

1. **Borrar las huellas vencidas** de `control.cupo_usado` y
   `control.alta_permitida`. Ya no sirven, y no borrar un dato que cumplió su
   fin es infracción leve (reglamento, art. 132.3). Choca con la regla «nada se
   borra» (`CLAUDE.md`, regla 4): hay que proponer su excepción para los datos
   personales que ya cumplieron su fin, como dice `06-antes-de-unir.md`.
2. **Cerrar una cuenta a pedido.** La ley da ese derecho (cancelación, 10 días
   hábiles), y el aviso lo dice. Hoy no hay puerta, `control.cuenta.correo` no
   admite vacío y nadie corre SQL a mano. Hace falta una puerta que vacíe el
   correo y el nombre (como `comunidad.olvidar_perfil`) y que borre el usuario
   en Supabase Auth.
3. **El registro de Supabase Auth.** Revisar en el panel si escribe en la base
   (`auth.audit_log_entries`). Si se puede apagar, apagarlo y sacar la frase del
   aviso con una versión nueva; si no, borrarlo con el punto 1.

Nota del 11-dic-2026: las cuentas del sistema no pasan al sistema nuevo y se
olvidan todas ([borrar-las-cuentas-de-la-entrada-vieja.md](borrar-las-cuentas-de-la-entrada-vieja.md)).
Esa migración borra las huellas vencidas (punto 1, con la excepción de la
regla que pedía), vacía las cuentas y las borra de Supabase Auth con su
registro (puntos 2 y 3, para estas cuentas). La puerta para cerrar una cuenta a
pedido ya no se construye en `sistema/`: la entrada nueva la trae en el
monorepo. Este aviso se retira cuando las cuentas ya no estén en ninguna copia
de respaldo.

## Para la fundadora

1. **Aprobar el aviso propio** (lo decidido arriba). Si no responde, queda así.
2. **La base del envío.** El aviso cita solo el contrato con cada proveedor
   (reglamento, art. 20.1), como la guía de la #161. La excepción del contrato
   (Ley 29733, art. 15.4) entra con una versión nueva cuando existan las
   condiciones del servicio. El pedido de esta tarea la nombraba; la dejé fuera
   para no afirmar una base sin su requisito.
3. **Razón social, RUC y domicilio.** Faltan aquí y en el sitio. Se llenan en
   `web/servidor/titular.js` y en `privacidad.responsable`: una prueba exige
   que digan lo mismo.
4. **Turnstile.** Cloudflare usa las señales del navegador por su cuenta, para
   mejorar su revisión. El aviso lo dice; la guía del banco 4 también debería.

## Para el abogado

- El régimen de una persona natural deja ver en qué rango están sus ingresos.
  La ley cuenta los ingresos entre los datos sensibles (Ley 29733, art. 2.5), y
  esos piden consentimiento por escrito (art. 13.6). ¿Basta con que sea opcional
  («No estoy seguro»), o hace falta una casilla?
- ¿Desde cuándo sirve la excepción del contrato (art. 15.4): desde que hay
  cuenta, o desde que hay condiciones del servicio escritas?
- ¿Cuánto se guardan los datos del negocio después de que deja Coddvisor?
