# R48 Revisar avisos entrando solo con Google: el plan

Autor: FA
Fecha: 2026-12-23

Lo armó la sesión leyendo el código de `main` del 23-dic-2026 (`215b7d66`). La regla de la
base se ensayó en una copia fuera del repositorio, con PGlite y todas las migraciones
(«Lo que se ensayó»). La pantalla no se ensayó con esta forma.

**En palabras de Lucía:** entra con su Google y revisa. Si pasaron 12 horas, entra otra vez.
Su app de códigos sigue ahí para quien la prefiera y para administrar.

Dos solicitudes de código. Con la primera ya se entra a revisar. La segunda hace que la
página lo explique bien a las 12 horas.

## Lo que se construye

Todo es de `identidad`, menos la página. La tabla de dependencias de
`../../../bases/05-modulos.md` no cambia y nada baja al teléfono.

| Qué | Dónde | Cumple |
|---|---|---|
| 1. `control.entrada_sin_codigo`: qué parte del panel se abre con la entrada, en qué sistema, por cuántas horas y desde cuándo hasta cuándo. Dos filas: `cola` y `cifras` de Talento, 12 horas, sin fecha de fin | `paquetes/base/migraciones-talento-comunidad/` | RF-TAL-06, RF-TAL-24 |
| 2. El portero abre al equipo con el código, como hoy, o con una entrada reciente, y firma qué partes quedaron abiertas: todas con el código; sin él, las de la tabla. `portero.abrir_equipo_de`, `nucleo.firmar_partes_del_equipo`, `nucleo.partes_abiertas_del_equipo` | La misma | RF-TAL-06, RF-TAL-25 |
| 3. `identidad.equipo_puede(parte)` pide las dos cosas: que el rol tenga la parte y que esté abierta | La misma | RF-TAL-06, RF-TAL-14, RF-TAL-24, RF-TAL-25 |
| 4. La parte `mensajes`, de quien revisa y de quien administra: abrir un mensaje y marcarlo como respondido la piden. No está en la tabla de la fila 1, así que pide el código. La lista, con el asunto y la hora, sigue en `cola` | La misma | RF-TAL-47 |
| 5. `identidad.mis_partes_sin_codigo()`: de lo que ve mi rol, qué se abre con Google. Solo dice qué ofrecer | La misma | RF-TAL-25, EX-04 |
| 6. El verificador de la base frena una función que mira a la persona del equipo y no pregunta la parte | `paquetes/base/verificador.ts` | RF-TAL-25 |
| 7. `GET /api/equipo/segundo-paso` suma `partesSinCodigo`, un campo optativo | `modulos/identidad/servidor/rutas.ts` | RF-TAL-25 |
| 8. La página: «Entre otra vez con Google», la segunda opción, y con qué cuenta entró | `aplicaciones/talento/src/rutas/equipo.tsx`, `regreso.ts` y los textos | RF-TAL-06, RNF-USA-01, EX-04 |
| 9. La maqueta, ya dibujada con este plan | `prototipos/talento-rediseno/` | RF-TAL-25 |

**Lo que la base impide en `control.entrada_sin_codigo`:** otra parte que no sea `cola` o
`cifras`; otro sistema que no sea Talento; menos de 1 hora o más de 24; dos reglas abiertas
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
   - Se rompe si: una función mira a la persona del equipo y no pregunta la parte: se
     abriría sin el código. Hoy no hay ninguna (se buscó en las dos fotos), y el
     verificador frena la próxima (fila 6).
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
5. **Vive solo en la base de Talento.**
   - Se decidió: es de las cuentas (BD-15, regla 6). Suma sus líneas a `DERIVA_PERMITIDA`. La
     base del sistema de gestión sigue pidiendo el código siempre, y su foto no cambia.
   - Se descartó: una migración común. Llevaría la excepción a una base que no la necesita.
   - Se rompe si: el paso 12 junta las cuentas sin mirar esa lista.
6. **Primero la base, después la pantalla.**
   - Se decidió: el servidor de la segunda solicitud llama una función que trae la primera.
     Entre una y otra se revisa con Google; pasadas 12 horas, la página de hoy pide el código,
     y se arregla saliendo y volviendo a entrar.
   - Se descartó: una sola solicitud. En los minutos en que el servidor ya está y la base no,
     la página del equipo fallaría.
   - Se rompe si: se publica la segunda sin haber aplicado la primera en la base real. Por eso
     T9 necesita T8.
7. **El correo de la cuenta se muestra solo a ella misma,** con lo que ya da `GET /api/cuenta`.
   - Se descartó: decir «pida su acceso a…» con el nombre de quien administra.
   - Se rompe si: se guarda en el registro del servidor. No se guarda.

## Lo que se ensayó

Con la regla de las filas 1 a 4 escrita como borrador y aplicada sobre la base de Talento:

- 13 casos nuevos pasan: quien revisa, quien administra con y sin código, solo cifras, 11 y 12
  horas, la sesión renovada, vencida, cerrada, de otra persona o de otro sistema, la firma
  cambiada a mano, los permisos, abrir y marcar un mensaje, los estados que la base impide y el
  cierre de la regla.
- Sin las filas de la tabla, esos casos fallan, como debe ser, y las 269 pruebas de hoy sobre el
  equipo, su cola y los pedidos pasan sin tocarlas, salvo una, que pide los comentarios que al
  borrador le faltan.
- Con las filas, cambian de respuesta cinco pruebas de hoy. Son las que decían «sin el código
  no se ve nada» («Pruebas»).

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

**Pruebas que cambian a la vista:** en Base, `roles-del-equipo`, `panel-del-equipo-fugas`,
`mensajes-a-coddvisor`, `primera-entrevista` y `segundo-paso-en-el-sistema-de-la-llave` tienen
un caso «sin segundo paso, nada». Ninguno se borra. Cada uno queda dos veces: con una entrada
de hace 13 horas sigue sin ver nada, y con una reciente ve solo lo que dice la regla.

## Riesgos

- **Una cuenta de Google robada revisa como su dueña.** Es lo que se decidió pagar. Lo frenan
  las 12 horas, que todo queda anotado y que los accesos piden el código. Entrar otra vez con
  un Google ya abierto son dos toques: las 12 horas frenan una sesión copiada, no a quien tiene
  la computadora.
- **La regla se queda puesta para siempre.** Está en «La lista para abrir», en RF-TAL-33 y en
  T15. El flujo que abre Talento se niega con una fila vigente.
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
  | R47 | Su `entro_con = 'google'` vale para los dos caminos |
  | RF-NEG-15 | «App confirmada» va solo en el camino del código; «sin un caso», en los dos |
  | R48, si es la última | Conserva lo que encuentre, con un caso de prueba por cada una |
- **R39 llega antes o después.** Si su pantalla de mensajes ya está, T13 le suma el código. Si no,
  lo hace R39.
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

- **Al construir:** `base-de-datos` (T1 a T7), `ruta-de-api` (T9), `pantalla`,
  `sistema-de-diseno`, `design-taste-frontend` y `textos` (T10 a T13).
- **`/revision-adversaria` en las dos solicitudes:** cambia quién entra. En la primera, con el
  revisor de seguridad de la base.
- **La migración la aplica un administrador** por el flujo de siempre, con su ensayo en la imagen
  de Supabase.
