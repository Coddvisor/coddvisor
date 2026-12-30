# R47 Entrar con el correo y un código: el plan

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Lo armó el subagente `arquitecto` con la especificación aprobada, las bases, el plan de
«Correo y contraseña» del ERP y el código de `main` del 23-dic-2026 (`0f95618d`). Lo
riesgoso se ensayó en una copia fuera del repositorio, con PGlite y Better Auth 1.7.30.

**En palabras de Rosa:** entra a Talento con el correo que ya tiene, sin contraseña y sin
salir de Facebook, y sigue siendo una sola persona aunque otro día use Google.

**Antes de empezar**

- **La web espera a R25** (`../r25-cada-pantalla-al-abrirla/`), aprobada y sin construir.
  Hoy quedan 3 958 bytes bajo el techo de `aplicaciones/talento/pruebas-e2e/peso.e2e.ts:9`,
  y un prototipo mínimo de estas pantallas lo pasó. La base, el servidor y el correo no
  esperan (decisión 10).
- **Con Talento cerrado se construye y se prueba todo.** «Abierto» es la segunda parte de
  R21, todavía sin escribir. El caso «Talento abierto» de RF-TAL-55 se prueba con un alta
  permitida y se completa con esa parte.
- **Sin la llave de Resend no cambia nada a la vista:** la entrada sigue como hoy.

## Lo que se construye

Todo es de `identidad`. La tabla de dependencias de `../../../bases/05-modulos.md` no
cambia y nada baja al teléfono.

| Qué | Dónde | Cumple |
|---|---|---|
| 1. `paquetes/correo`: el puerto, Resend por `fetch` con su llave de idempotencia, uno falso, uno apagado y `PlantillaDeCorreo` con los tokens. Lo escribe la primera ronda que llegue; las demás lo usan | `paquetes/correo/` | RF-TAL-55, RNF-USA-01 |
| 2. Lo común a las dos bases: `control.sesion.entro_con` (`google`, `codigo`, `contrasena`), y el servidor que lo escribe desde esa misma solicitud; `portero.abrir_equipo_de` exige `google`; un solo Google por cuenta, con un índice único; `identidad.puede_nacer(correo)`, que usa también el disparador del alta; y los permisos que faltan | `paquetes/base/migraciones-comun/`; `adaptador.ts`, `autenticacion.ts` y `base/esquema.ts` de `modulos/identidad` | RF-TAL-55, RF-TAL-01 |
| 3. `control.codigo_de_entrada`, de clase `control`, con sus puertas, `identidad.sumar_google` y sus números en `identidad.regla`. Sus sellos no dicen quién, porque quien pide un código todavía no es nadie: es una excepción a BD-09, como la de `control.lectura_del_equipo` | `paquetes/base/migraciones-talento-comunidad/`; `TABLAS_DE_CONTROL`, `destinos.ts` y `DERIVA_PERMITIDA`; BD-09, BD-15 (regla 6) y BD-16 | RF-TAL-55 |
| 4. Olvidar y limpiar: `identidad.olvidar_codigos_de`, que se llama antes de vaciar la cuenta (`paquetes/base/foto/empleo.sql:3815`), y el trabajo diario `limpiar_codigos` | La misma carpeta; `aplicaciones/servidor/src/trabajos.ts` y `programar-trabajos.ts` | RF-TAL-55 |
| 5. El complemento de Better Auth: pedir, comprobar y decir el nombre; y sumar un Google a una cuenta que nació con un código | `modulos/identidad/servidor/` y `contratos/` | RF-TAL-55, RF-TAL-01 |
| 6. La clave con que se cuenta una conexión (la IPv4, o la red /64 de una IPv6) pasa de `modulos/empleo/servidor/freno.ts` a `paquetes/nucleo`, en un commit que solo ordena | `paquetes/nucleo/` | RF-TAL-55 |
| 7. Componentes: `CampoDeCodigo` (un solo campo, con el largo como dato), `Separador` y la espera del `Boton` | `paquetes/ui-recetas`, `paquetes/ui-web` | EX-10, EX-18 |
| 8. Pantallas: una sola pieza para `/entrar`, `/para-negocios` e `/invitacion`, con sus tres pasos. Mi perfil llega con el nombre. «Mi cuenta» dice con qué entra cada quien, y «Su equipo» deja de pedir un correo de Google. `prototipos/talento-rediseno/` se pone igual | `aplicaciones/talento/src/` | RF-TAL-55, RF-TAL-18, EX-04, EX-12 |
| 9. Textos de la pantalla, los errores y el correo. Cambian los que dicen «con su cuenta de Google» | `paquetes/textos/catalogo/es-PE/` | RNF-USA-01, EX-02, EX-04 |
| 10. Resend en la lista de quién recibe datos, y los códigos en el inventario | `arquitectura/consultas/destinatarios.json` y `datos-personales.json` | RNF-PRI-03, RNF-PRI-06 |
| 11. La vigía dice cuántos códigos se pidieron, salieron, se acertaron y vencieron, sin decir de quién, y avisa si no salen | `aplicaciones/servidor/src/vigia.ts` | RF-TAL-55 |

**`control.codigo_de_entrada` guarda** su `id` y su `op_id`; la huella del correo y la de
la conexión, las dos `[personal]`; el resumen del código, `[sensible]`; su `situacion`
(pendiente, acertado, usado, reemplazado o agotado); para qué se pidió (hoy, solo entrar:
así un código para entrar nunca servirá para probar quién es, ni al revés); los intentos; si el correo salió; y sus
fechas. **Nunca guarda** el correo, el código, el nombre ni la dirección de internet.

**Las rutas**

| Ruta | Responde |
|---|---|
| `GET /api/entrada` | Si se puede entrar con el correo, los números que se leen en pantalla y, si este navegador tiene un código pendiente, su correo y la espera |
| `POST /api/auth/codigo/pedir` | 202 con los minutos y la espera; 400 si el correo está incompleto; 429 con cuánto esperar; 503 si no salió |
| `POST /api/auth/codigo/comprobar` | 200 si entró; 200 con `falta: "nombre"`; 400 si no coincide, con cuántos quedan; 410 si venció, se usó o se agotó; 403 sin invitación o con la cuenta suspendida |
| `POST /api/auth/codigo/nombre` | 200 si entró; 400 sin nombre; 410 si pasó el tiempo |

**Los números, como datos en `identidad.regla`:** 6 cifras, 10 minutos, 5 intentos, 60
segundos entre códigos; por correo, 5 por hora y 10 al día; por conexión, 100 por hora y 500
al día; 30 días para vaciar un código; y 10 minutos para decir el nombre después de
acertarlo. Este último es nuevo.

**Qué configura el negocio:** nada. Son frenos de seguridad iguales para toda persona.

## Decisiones

**1. El código se calcula, y la base guarda solo su resumen.**
- Se decidió: el código sale de un HMAC del `id` de la fila, con una llave que se deriva de
  `AUTENTICACION_SECRETO`. Comprobar toma la fila con candado, compara y suma el intento en
  la misma transacción. El segundo toque a la vez espera, la ve usada y no abre otra sesión.
  Entre acertar y decir el nombre queda solo la fila en `acertado`, sin cuenta.
- Se descartó: sortear el código y guardarlo cifrado, como el plan del ERP. Deja el código en
  la base y en las copias.
- Se rompe si: cambia el secreto. Los códigos en camino dejan de servir y se piden otra vez.

**2. El código es del navegador que lo pidió.**
- Se decidió: pedirlo deja una cookie `__Host-`, cifrada, que la página no puede leer, con el
  `id` y el correo, por 30 minutos. Es la idea que R32 usó con Google. Al volver, la pantalla
  abre en el paso del código con el correo puesto. Un extraño no gasta los intentos de Rosa
  ni le anula el código, porque no tiene su cookie.
- Se descartó: guardarlo en la página. Se pierde si Facebook la cierra, o deja el correo
  legible en una cabina.
- Se rompe si: Rosa lo pide en Facebook y abre Chrome. Ahí pide otro.

**3. Es un complemento propio de Better Auth.**
- Se decidió: comprobar, crear la cuenta y crear la sesión van en una sola transacción, y
  pasan por lo que ya se exige: el alta (`modulos/identidad/servidor/autenticacion.ts:315`),
  la sesión resumida (`adaptador.ts:156`) y el origen
  (`aplicaciones/servidor/src/app.ts:110`). Unir cuentas sigue apagado
  (`autenticacion.ts:267`).
- Se descartó: el complemento de fábrica, que guarda el código en claro o con un resumen
  débil; y una ruta aparte, que rehace la sesión y su cookie.
- Se rompe si: una versión nueva de Better Auth cambia cómo nace una sesión. Una prueba lo
  fija.

**4. El Google que llega después se suma solo si Google asegura ese correo** (FA,
23-dic-2026).
- Se decidió: con un correo de Gmail o de una organización, `identidad.sumar_google` anota el
  identificador en la cuenta que no tenía ninguno, y la persona entra. Con cualquier otro, no
  se suma: la pantalla le pide entrar con su correo y el código, y llega a la misma cuenta.
  Un índice único impide un segundo Google aunque el programa falle.
- Se descartó: sumarlo siempre. Quien tuvo ese buzón hace años, y lo usó en Google, entraría
  a la cuenta de su dueña de hoy. Y encender la unión de Better Auth, que deja la regla en la
  librería.
- Se rompe si: Google cambia cómo dice qué correos asegura. Lo que no se reconoce no se suma.

**5. La sesión dice cómo nació, y el panel del equipo exige Google.**
- Se decidió: lo revisa `portero.abrir_equipo_de` (`paquetes/base/foto/portero.sql:23`), que
  es por donde pasa todo el panel. Una sesión que no dice cómo nació tampoco lo abre.
- Se descartó: revisarlo al dar el segundo paso. Esa ruta la usan también las dueñas y no
  pregunta quién es del equipo.
- La invitación al equipo de Coddvisor (RF-TAL-52) se acepta solo con una sesión de Google.
  Si no, alguien con un Hotmail y una cuenta nacida con un código quedaría dando vueltas: el
  panel le pediría Google, y Google, el código.
- Se rompe si: alguien del equipo entra en los minutos entre la migración y el servidor
  nuevo. Vuelve a entrar una vez. Por eso el servidor que escribe `google` va en la misma
  solicitud que la columna.

**6. Los topes se cuentan en la misma tabla, sin el correo ni la dirección.**
- Se decidió: cada código pedido es una fila, y se cuentan las de la última hora y del último
  día por cada huella. Lo rechazado no escribe. Lo que no pudo salir no gasta el tope del
  correo, y sí el de la conexión, para que una caída de Resend no deje pedir sin freno. La
  huella del correo la calcula la base con su propio secreto: así puede encontrarla al
  olvidar a la persona, también desde el trabajo que olvida solo. La de la conexión la calcula
  el servidor, porque las direcciones se pueden probar todas. La dirección la pone Cloudflare y la pasa el repartidor en `x-coddvisor-ip`, que borra la que
  mande la persona. Su huella se vacía al día siguiente.
- Se descartó: la tabla de cupos del plan del ERP. Obliga a borrar filas y a cambiar tres
  reglas de las bases.
- Se rompe si: más de 100 personas detrás de una misma dirección piden un código en una hora.
  Les queda Google, y el número se sube sin tocar el programa.

**7. Nada dice si un correo tiene cuenta.**
- Se decidió: pedir un código no mira cuentas, altas ni invitaciones, y se envía a cualquier
  correo. No hay dos caminos que igualar. Lo demás se mira recién con el código acertado.
- Se descartó: enviarlo solo a quien puede entrar, como hace el ERP. Allá hacen falta un
  tiempo mínimo y una sola frase para no delatarlo.
- Se rompe si: alguien suma una consulta a la cuenta en ese paso. Una prueba compara los tres
  casos.

**8. Se envía dentro del pedido, y se dice la verdad.**
- Se decidió: primero se confirma la fila y después sale el correo, sin transacción abierta,
  con 5 segundos de espera y un reintento con la misma llave, que no lo duplica. Si falla, la
  pantalla lo dice. Las pruebas usan un correo falso, y las llaves viven solo en el entorno
  «talento» de GitHub: una prueba falla si otro flujo las nombra.
- Se descartó: una bandeja con reintentos. Un código que llega tarde no sirve.
- Se rompe si: Resend tarda más de 5 segundos seguido. La vigía lo avisa.

**9. Los códigos tienen su propia cuenta de Resend y su propio subdominio** (FA,
23-dic-2026).
- Se decidió: así un problema con los avisos de R37 no deja a nadie sin entrar. Es gratis
  hasta 100 correos al día, y cuesta unos 20 USD al mes cuando se abra Talento. La contrata
  un administrador. El seguimiento de aperturas y de clics queda apagado.
- Se descartó: una sola cuenta para todo Talento, con el cupo del mes compartido.
- Se rompe si: Resend no admite dos equipos de la misma empresa. Se comprueba al contratar.

**10. Primero R25, después estas pantallas** (FA, 23-dic-2026).
- Se decidió: con R25 en `main`, los tres pasos van en la base de la web.
- Se descartó: subir el techo de peso, que hoy solo baja; y bajar el paso del código recién
  al tocar «Enviarme el código», porque si esa descarga falla el correo ya salió.
- Se rompe si: R25 libera menos de lo que hace falta. Se mide al unirla, antes de empezar la
  solicitud 4.

**11. Dentro de Facebook el correo va primero y sin el botón de Google,** solo si el correo
está disponible.
- Se decidió: si falta la llave o el correo está apagado, queda lo de hoy, con el enlace para
  copiar.
- Se descartó: dejar siempre el botón de Google, que ahí no funciona.
- Se rompe si: no se reconoce una aplicación nueva. Se ven las dos formas, que es lo normal.

**12. Acertar un código saca al Google que no asegura ese correo** (FA, 29-dic-2026).
- Se decidió: al entrar con un código a una cuenta que ya existe y cuyo correo no es de
  Gmail, la misma transacción suelta su Google (la fila pasa a `eliminado`, no se borra) y
  cierra las sesiones que nacieron con él. La sesión del código sigue. Lo hace una puerta de
  la base en una migración nueva de `migraciones-talento-comunidad/`. El Google de una
  organización se suelta también, porque la base no guarda quién lo aseguraba; se suma solo la
  próxima vez que entra (decisión 4).
- Se descartó: aceptar el riesgo. Y guardar si Google aseguraba cada correo: es un dato más, y
  de las cuentas de hoy no se sabe.
- Se rompe si: algo sigue contando como suyo a un Google ya soltado. La búsqueda de la cuenta
  al volver de Google, `identidad.sumar_google` y los índices únicos miran solo los que
  siguen activos. Una prueba lo fija.
- Alguien del equipo de Coddvisor con un Google que no asegura su correo pierde el panel si un
  día entra con un código: se le invita con otro correo.

### Lo que cambia en el plan del ERP

`../../../funciones/2026-12-12-correo-y-contrasena/plan.md` decía que Talento entra solo con
Google. Su decisión 15 pasa a decir que Talento no tiene contraseña, y lo que comparten las
dos entradas lo escribe la que llegue primero. Se corrigen con su fecha las demás líneas que
lo decían, allí, en RF-NEG-01 y en «Estrenar el segundo paso». La contraseña sigue viviendo
solo en el ERP. Se le avisa a DR, que lo escribió.

| Se comparte | No se comparte |
|---|---|
| `paquetes/correo`, los componentes, `entro_con`, la clave de la conexión y la forma de crear la sesión | Las tablas, las puertas, los números, la llave y el cupo de correos |

## Pruebas

Cada una empieza con su código. Los archivos nuevos: **B**
`paquetes/base/pruebas/codigo-de-entrada.test.ts`; **I**
`modulos/identidad/pruebas/entrar-con-codigo.test.ts`; **S**
`aplicaciones/servidor/pruebas/entrar-con-codigo.test.ts`; **C**
`aplicaciones/servidor/pruebas/carreras/codigos-a-la-vez.test.ts`; **M**
`aplicaciones/servidor/pruebas/motor/codigo-en-el-motor.test.ts`; **P**
`modulos/identidad/pruebas/correo-del-codigo.test.ts`; **W**
`aplicaciones/talento/pruebas-e2e/entrar-con-correo.e2e.ts`.

| Caso de RF-TAL-55 | Qué comprueba | Dónde |
|---|---|---|
| Sin cuenta: acierta y dice su nombre | Nace solo la cuenta, con ese nombre y sin negocio. Sin decirlo, ni cuenta ni sesión | I, S, W |
| Quien ya tiene cuenta | No se le pregunta el nombre | I, W |
| La invitación a un equipo | Con el correo invitado la acepta; con otro, 403 | S, W |
| El celular cerró la página | Con la misma cookie, abre en el paso del código | S, W |
| Cuenta de Google, entra con código | La misma cuenta | I |
| Cuenta con un Google que no asegura su correo, y se acierta un código | Ese Google ya no entra, sus sesiones se cierran y la del código sigue. Con Gmail no cambia nada, y el de una organización vuelve a sumarse | B, S |
| Cuenta de código, llega un Google que Google asegura | La misma cuenta. Un segundo Google no entra | I, B |
| Cuenta de código, llega un Google que no lo asegura | No se suma, y la pantalla pide el código | I, W |
| Talento cerrado y sin alta | Pedir responde igual. Al acertar, antes del nombre, 403 y no nace nada | S |
| La cuenta suspendida | Al acertar, 403 con su texto y ninguna sesión | B, S |
| Usado, vencido o reemplazado | No abre, con su texto | B, S, W |
| Intentos gastados | Ni el correcto abre | B |
| El mismo código a la vez | Cien vueltas en PostgreSQL real, una sola sesión | C |
| Topes por correo y por conexión | No sale otro y dice cuánto esperar. Google entra | B, S, W |
| El correo no puede salir | Lo dice, lo escrito sigue y el tope no se gasta | S, W |
| Venía de un aviso | Vuelve a ese aviso a postular | W |
| Dentro de otra aplicación | Entra sin salir. Con el correo apagado, lo de hoy | W |
| Alguien del equipo | Ni con el código de su app abre el panel | B, S |
| Persona olvidada | Ninguna huella suya en los códigos | B |
| El correo enviado | Sin nombres ni enlaces, y el asunto sin números | P |

- **RF-TAL-01 y RF-TAL-18:** sus pruebas de hoy siguen, y cambia la que exige el botón de
  Google dentro de Facebook.
- **RNF-PRI-03 y RNF-PRI-06:** las que ya comparan la lista y el inventario con la base.
- **EX-02, EX-04, EX-10, EX-12, EX-18 y RNF-USA-01:** W, con axe en claro y en oscuro a 320 y
  a 1280 px, y la prueba de los textos.
- **Además:** la respuesta y su tiempo son iguales con cuenta, sin cuenta y sin invitación
  (S); si se corta al crear la sesión, el código sigue sirviendo (I); el motor envía dentro
  de su tiempo (M); cambiar un número en la base cambia lo que se hace y lo que se lee (B, W);
  y el peso, con `peso.e2e.ts` sin tocarlo.

## Riesgos

- **Dos a la vez sobre lo mismo:** candado por fila y por huella. Queda un caso raro: entrar
  con Google en el instante en que nace la cuenta con el código da error una vez, y
  reintentar funciona.
- **Resend caído o sin cupo:** nadie entra con el correo mientras dure. Con Google sí, la
  pantalla lo dice y la vigía avisa.
- **Sin internet:** lo dice, y lo escrito sigue ahí.
- **El buzón de otra persona** es el riesgo que FA aceptó. Tampoco se frena una página falsa
  que le pida el código: por eso el correo dice que no se lo dé a nadie.
- **Usar a Talento para molestar:** cualquiera puede hacer que le escriba a un correo ajeno.
  Lo frenan los topes, y puede bajar la reputación del dominio.
- **La app de códigos de una dueña:** una sesión que nació con un código puede prepararla,
  igual que hoy una de Google. Lo cierra «Estrenar el segundo paso», que pide probar otra vez
  quién es. Quien no usa Google lo hace con un código de esta ronda, pedido para eso.
- **Los correos salen del país:** Resend guarda los datos en Estados Unidos. Antes del primer
  correo a alguien de fuera del equipo hacen falta el aviso de privacidad y el trámite que ya
  pide el plan del ERP.
- **Un nombre mal escrito** queda así: ninguna ruta deja editar el nombre de la cuenta
  (RF-TAL-01).
- **Cien mil negocios:** toda búsqueda va por huella con un índice parcial.
- **Una persona sin ayuda:** se mide con cinco que buscan trabajo; al menos cuatro entran
  solas.
- **Lo que se supone y se comprueba al construir:** que la cookie sobrevive cuando Facebook
  cierra la página, en Android y en iPhone, con celulares de verdad (solicitud 4); y que el
  motor aguanta la espera a Resend (solicitud 3).

## Qué no cambia

- Cómo funciona entrar con Google, y sus topes.
- El segundo paso, el portero de los negocios, la membresía y los roles.
- El enlace de la invitación.
- El repartidor de Cloudflare y el techo de peso de la web.
- La entrada del ERP y la app del teléfono.
- La sesión de quien ya entró.

## Skills y revisores

- **Skills:** `base-de-datos`, `personalizacion`, `ruta-de-api`, `textos`, `pantalla`, y
  `sistema-de-diseno` con `design-taste-frontend`.
- **Pide `/revision-adversaria`** en las solicitudes 2, 3 y 5: tocan una tabla, una migración,
  permisos y datos personales. `revisor-de-base` en la 2 y `revisor-de-pantallas` en la 4.

**El orden**

| Solicitud | Filas | Espera a |
|---|---|---|
| 1. El paquete de correo | 1, si nadie lo trajo | Nadie |
| 2. La base: primero lo común, después lo de Talento, olvidar y limpiar | 2 a 4 | Nadie; puede ir a la vez que la 1 |
| 3. El servidor, el trabajo, la vigía y las listas de privacidad. Sin llave no se ve nada | 5, 6, 10 y 11 | La 1 y la 2 |
| 4. Los componentes, los textos, las pantallas y la maqueta. Sigue sin verse | 7 a 9 | La 3 y R25 en `main` |
| 4b. Sacar al Google que no asegura el correo: la migración y el servidor. Con `/revision-adversaria` | Decisión 12 | La 3 |
| 5. Encenderlo: las llaves en el flujo y un código de verdad a un buzón de FA | — | La 4, la 4b, Resend contratado, el dominio listo y el aviso de privacidad con Resend |
