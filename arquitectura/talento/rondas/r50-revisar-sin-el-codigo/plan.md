# R50 Revisar avisos entrando solo con Google: el plan

Autor: FA
Fecha: 2026-12-23
Aprobó: FA, 2026-12-23

Lo armó la sesión leyendo el código de `main` del 23-dic-2026. La regla de la base se ensayó en
una copia fuera del repositorio, con PGlite y todas las migraciones («Lo que se ensayó»). La
pantalla no se ensayó. Tres revisores independientes lo leyeron, y sus hallazgos están adentro.

**En palabras de Lucía:** entra con su Google y revisa. Si pasaron 12 horas, entra otra vez.
Su app de códigos sigue ahí para quien la prefiera y para administrar.

Dos solicitudes de código. Con la primera ya se entra a revisar. La segunda hace que la
página lo explique bien a las 12 horas.

## Lo que se construye

Todo es de `identidad`, menos la página. La tabla de dependencias de
`../../../bases/05-modulos.md` no cambia y nada baja al teléfono.

| Qué | Dónde | Cumple |
|---|---|---|
| 1. El portero abre al equipo con el código, como hoy, o con lo que diga `identidad.partes_de_la_entrada(cuenta, sesion, sistema)`, y firma qué partes quedaron abiertas: todas con el código; sin él, solo esas. En lo común esa función no devuelve ninguna. `portero.abrir_equipo_de`, `nucleo.firmar_partes_del_equipo`, `nucleo.partes_abiertas_del_equipo` | `paquetes/base/migraciones-comun/` | RF-TAL-25 |
| 2. `identidad.equipo_puede(parte)` pide las dos cosas: que el rol tenga la parte y que esté abierta | La misma | RF-TAL-25 |
| 3. La parte `mensajes`, de quien revisa y de quien administra: abrir un mensaje, marcarlo y leer a quién se responde (`identidad.contacto_para_responder`) la piden. La lista sigue en `cola` | La misma, y `migraciones-talento-comunidad/` para lo de `empleo` | RF-TAL-47 |
| 4. «Quién ve el panel»: la última vez es lo más reciente entre su último código y su última entrada (`identidad.vigentes_del_equipo`) | La común | RF-TAL-25 |
| 5. `control.entrada_sin_codigo`: qué parte se abre con la entrada, en qué sistema, por cuántas horas y desde cuándo hasta cuándo. Dos filas: `cola` y `cifras` de Talento, 12 horas, sin fecha de fin | `migraciones-talento-comunidad/`; `TABLAS_DE_CONTROL` en `paquetes/base/verificador.ts` y su porqué en BD-16 de `../../../bases/02-base-de-datos.md` | RF-TAL-06, RF-TAL-24 |
| 6. `identidad.partes_de_la_entrada`, que en Talento lee esa tabla y la hora en que nació la sesión; y `identidad.mis_partes_sin_codigo()`, que dice qué ofrecer en la página y en lo común no dice nada | `migraciones-talento-comunidad/` | RF-TAL-06, RF-TAL-14, RF-TAL-24, EX-04 |
| 7. El verificador frena una función que mira a la persona del equipo sin preguntar la parte, y una que pide `cola` o `cifras` y no está en una lista cerrada, cada una con su porqué | `paquetes/base/verificador.ts` | RF-TAL-25 |
| 8. `GET /api/equipo/segundo-paso` suma `partesSinCodigo`, un campo optativo | `modulos/identidad/servidor/rutas.ts` | RF-TAL-25 |
| 9. La página: «Entre otra vez con Google», la segunda opción, y con qué cuenta entró. «Entrar con otra cuenta» le pide a Google que deje elegir (`prompt=select_account`), solo desde ese botón | `aplicaciones/talento/src/rutas/equipo.tsx`, `regreso.ts`, `paquetes/cliente-web/cliente.ts` y los textos | RF-TAL-06, RNF-USA-01, EX-04 |
| 10. La maqueta, ya dibujada con este plan | `prototipos/talento-rediseno/` | RF-TAL-25 |

**Lo que la base impide en `control.entrada_sin_codigo`:** otra parte que no sea `cola`,
`cifras` o `negocios` (la de R49); otro sistema que no sea Talento; menos de 1 hora o más de 24; dos reglas abiertas
para lo mismo; borrar una fila. La aplicación no la lee ni la escribe.

**La ruta no cambia para lo demás.** `conEquipo` (`modulos/empleo/servidor/comun.ts:101`)
sigue llamando al portero, y lo que no está abierto responde 404, como hoy (R13, decisión 6).

**Qué configura el negocio:** nada.

## Decisiones

1. **La regla se separa por parte del panel, no por rol.**
   - Se decidió: la parte es lo que ya pregunta todo el panel (`identidad.equipo_puede`).
     Marta administra y también revisa: revisa sin el código y administra con él.
   - Se descartó: por rol. A Marta se le pediría el código hasta para revisar, o se le
     quitaría también para dar accesos.
   - Se rompe si: una función nueva no pregunta la parte, o pregunta la equivocada: pausar un
     negocio con `empleo.revisar_equipo()` se abriría solo con Google. Hoy no hay ninguna, y el
     verificador frena la próxima (fila 7).
2. **El portero firma qué partes abrió.**
   - Se decidió: una firma más en la transacción, igual a la del sistema
     (`nucleo.firmar_equipo_de`). Sin firma, o cambiada a mano, no hay ninguna parte abierta.
   - Se descartó: que el servidor pase la parte en cada ruta (la decisión saldría de la base),
     y que cada función mire la sesión, que es repetir la regla en ocho lugares.
   - Se rompe si: otra función firma a la persona del equipo sin firmar sus partes. Falla
     cerrado: no ve nada.
3. **Es una tabla con fecha, no una condición escrita.**
   - Se decidió: cerrar la regla es ponerle fin a dos filas, en una migración. Todo vuelve a
     pedir el código en ese instante, sin publicar la web ni el servidor.
   - Se descartó: marcar el código como dado desde el servidor al entrar con Google. Es más
     corto, y deja en la base una mentira que también abriría los accesos. Y cambiar
     `requiere_segundo_paso` por persona: abriría todo el panel.
   - Se rompe si: alguien quiere abrir los accesos sin código cambiando un dato. La base lo
     rechaza: tendría que cambiar la regla de la tabla, a la vista.
4. **La hora que vale es la de nacer la sesión** (`control.sesion.creado_en`).
   - Se decidió: la pone la base, y usar la sesión no la mueve. Cada entrada con Google crea
     una sesión nueva.
   - Se descartó: `actualizado_en`, que se mueve con el uso y no vencería nunca.
   - Se rompe si: una versión nueva de Better Auth reusa la sesión al entrar otra vez. Una
     prueba lo cuida.
5. **El portero es uno solo; la excepción vive en la base de Talento.**
   - Se decidió: el portero y las firmas van en lo común (BD-15, regla 6). Lo propio de Talento es
     la tabla y dos funciones que la leen; son las tres líneas nuevas de `DERIVA_PERMITIDA`. La
     base del sistema de gestión recibe el portero nuevo y sigue pidiendo el código siempre.
   - Se descartó: cambiar el portero solo en Talento. R47 y RF-NEG-15 lo cambian en lo común, y la
     que llegara después borraría la firma: el panel quedaría cerrado para todos. Además obligaba a
     dejar de comparar `control.sesion` entre las dos bases.
   - Se rompe si: el paso 12 junta las cuentas sin mirar esa lista.
6. **Primero la base, después la pantalla.**
   - Se decidió: el servidor de la segunda solicitud llama una función que trae la primera.
     Entre una y otra se revisa con Google; pasadas 12 horas, la página de hoy pide el código,
     y se arregla saliendo y volviendo a entrar.
   - Se descartó: una sola solicitud. En los minutos en que el servidor ya está y la base no,
     la página del equipo fallaría.
   - Se rompe si: se publica la segunda sin haber aplicado la primera en la base real. Por eso
     T10 necesita T9.
7. **El correo de la cuenta se muestra solo a ella misma,** con lo que ya da `GET /api/cuenta`.
   - Se descartó: decir «pida su acceso a…» con el nombre de quien administra.
   - Se rompe si: se guarda en el registro del servidor. No se guarda.

## Lo que se ensayó

Con la regla de las filas 1 a 4 escrita como borrador y aplicada sobre la base de Talento:

- 13 casos nuevos pasan: quien revisa, quien administra con y sin código, solo cifras, 11 y 12
  horas, la sesión renovada, vencida, cerrada, de otra persona o de otro sistema, la firma cambiada
  a mano, los permisos, abrir y marcar un mensaje, los estados que la base impide y el cierre de la
  regla.
- Sin las filas de la tabla, las 100 pruebas de hoy sobre la cola, los roles, los mensajes, la
  dirección y el segundo paso pasan sin tocarlas.
- Con las filas, cambian de respuesta siete pruebas de hoy de la base. Son las que decían «sin el
  código no se ve nada» («Pruebas»).

No se ensayó el servidor con esta forma, ni el verificador, ni la última vez de cada persona.

## Pruebas

«Base» es `paquetes/base/pruebas/`; «Servidor», `aplicaciones/servidor/pruebas/`; «Web»,
`aplicaciones/talento/pruebas-e2e/`.

| Caso | Prueba |
|---|---|
| RF-TAL-06: recién entrada con Google, ve la cola y resuelve; a las 12 horas no; con el código, sí | Base y Servidor `entrada-sin-codigo` |
| RF-TAL-06: usar la sesión no la hace reciente; entrar otra vez, sí | Base y Servidor `entrada-sin-codigo` |
| RF-TAL-25: sin el código, ni quién ve el panel, ni lo anotado, ni accesos, aunque administre | Base y Servidor `entrada-sin-codigo` |
| RF-TAL-25: una parte nueva nace pidiendo el código, y los accesos no se pueden anotar en la tabla | Base `entrada-sin-codigo` |
| RF-TAL-14: marcar la dirección con una entrada reciente sí; con una vieja, no | Base `primera-entrevista` |
| RF-TAL-24: las cifras, igual | Base `panel-del-equipo` |
| RF-TAL-47: ve que hay un mensaje; abrirlo y marcarlo piden el código, y sin él no se anota ninguna lectura | Base `mensajes-a-coddvisor` |
| Con la regla cerrada, todo como hoy | Base `entrada-sin-codigo` |
| Quien pierde su lugar en el equipo deja de entrar en su siguiente pedido | Base `entrada-sin-codigo` |
| La página: entrar otra vez y volver a la revisión, la segunda opción, Google que falla, otra cuenta | Web `revision-de-avisos` |

**Pruebas que cambian a la vista.** Ninguna se borra. Cada caso «sin segundo paso, nada» queda dos
veces: con una entrada de hace 13 horas sigue sin ver nada, y con una reciente ve solo lo que dice
la regla.

- **Base:** `roles-del-equipo`, `panel-del-equipo-fugas`, `mensajes-a-coddvisor`,
  `primera-entrevista`, `segundo-paso-en-el-sistema-de-la-llave`, `cifras` y `decidir-pedido`. En la
  última, con una entrada reciente el portero abre, y decidir un acceso sigue respondiendo CV052.
- **Servidor:** `avisos`, `panel-del-equipo` y `avisos-cola-y-segundo-paso`, que además escribe la
  lista exacta de partes y ahora lleva `mensajes`.
- **Web:** `revision-de-avisos`. Su servidor de prueba suma una ruta para envejecer una sesión.
- **Listas exactas:** `deriva.test.ts` y `preparar-tabla.test.ts`.

## Riesgos

- **Una cuenta de Google robada revisa como su dueña.** Es lo que se decidió pagar. Lo frenan
  las 12 horas, que todo queda anotado y que los accesos piden el código. Entrar otra vez con
  un Google ya abierto son dos toques: las 12 horas frenan una sesión copiada, no a quien tiene
  la computadora.
- **Quien administra y no tiene app.** Quien use su Google prepara una propia y da accesos. Ya pasa
  hoy, y lo cierra RF-NEG-15. Hasta entonces, T9 dice en su solicitud quién administra sin tener su
  app lista, para que la prepare ese día. Una prueba deja escrito el caso.
- **La regla se queda puesta para siempre.** Está en «La lista para abrir», en RF-TAL-33 y en
  T16. El flujo que abre Talento se niega con una fila activa cuyo fin no llegó, haya empezado o no.
- **El día que se cierra, alguien no tiene app.** Lee «Prepare su app de códigos», como hoy. Si
  RF-NEG-15 ya pide que otra persona la confirme, queda afuera hasta entonces: por eso se
  prepara una semana antes.
- **Dos a la vez:** la regla se cierra mientras se aprueba un aviso. La decisión que ya empezó
  termina entera; la siguiente pide el código.
- **Google caído:** se degrada al código. No se pierde ningún dato.
- **Dos sesiones cambian el portero a la vez.** RF-NEG-15 (su T47) le suma «app confirmada y sin
  un caso», y R47 (su T4), «solo una sesión de Google». Las tres reglas conviven:

  | Quien llegue después | Qué hace |
  |---|---|
  | R47 | Su `entro_con = 'google'` vale para los dos caminos, en el mismo portero común |
  | RF-NEG-15 | «App confirmada» va solo en el camino del código; «sin un caso», en los dos, y con un caso abierto `mis_partes_sin_codigo` no dice nada, para que la página no pida entrar otra vez sin fin |
  | R50, si es la última | Conserva lo que encuentre, con un caso de prueba por cada una |
- **R39 llega antes o después.** Si su pantalla de mensajes ya está, T14 le suma el código. Si no,
  lo hace R39 en su T12, que ya lo dice.
- **R49** (`../r49-que-puede-cada-rol/`) deja cambiar desde el panel qué partes tiene cada rol. No
  choca: el rol dice qué puede, y esta ronda, con qué se abre. Sus partes `ver_equipo`, `configurar`
  y `mover_permisos` piden el código sin hacer nada. Dos cruces, que concilia quien llegue segunda:
  - `negocios` se separa de `cola`, y esa lista se abre con Google: lleva su fila en la tabla, igual
    a la de `cola`. Si no, quien revisa dejaría de verla sin el código.
  - `mensajes` va en su fila «Revisar avisos», junto con `cola`.
- **R44 nace con partes nuevas** (`sumar_al_equipo`) y RF-NEG-15 con `apps`: piden el código sin
  hacer nada, porque no están en la tabla.

## Qué no cambia

- Quién tiene un lugar en el equipo, y su rol.
- Cómo se prepara la app de códigos, sus intentos y su bloqueo.
- El segundo paso de las tiendas (`identidad.exigir_permiso`) y el de aceptar un pedido de acceso
  (RF-NEG-12).
- Lo que se anota de cada lectura y cada decisión.
- La entrada, la cookie y cuánto dura la sesión.
- La base del sistema de gestión y el panel del sitio.

## Skills y revisores

- **Al planear:** seguridad de la base, `arquitecto` y reglas del proyecto, con agentes generales que
  leyeron cada ficha.
- **Al construir:** `base-de-datos` (T1 a T8), `ruta-de-api` (T10), `pantalla`,
  `sistema-de-diseno`, `design-taste-frontend` y `textos` (T11 a T14).
- **`/revision-adversaria` en las dos solicitudes:** cambia quién entra. En la primera, con el
  revisor de seguridad de la base.
- **La migración la aplica un administrador** por el flujo de siempre, con su ensayo en la imagen
  de Supabase.
