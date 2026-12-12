# Retirar la entrada vieja de app.coddvisor.com

Estado: **decidida por la fundadora el 11-dic-2026**: el sistema nuevo empieza
por la entrada. Esta solicitud es el paso P1 del plan aprobado ese día. Escrita
el 11-dic-2026, leyendo `main` en `88682606`.

## En corto

- `app.coddvisor.com` deja de servir las pantallas de entrar de `sistema/`:
  entrar, el segundo paso, inscribir la app de códigos, elegir negocio, abrir un
  negocio con Google y sus cuatro preguntas, y el inicio provisional.
- La raíz lleva a una **página de espera** (`/pronto/`), «Estamos preparando la
  nueva entrada». Dice que ahí no se puede entrar ni abrir un negocio, y lleva
  al sitio, al aviso de privacidad y al correo del equipo.
- **`/api` en la dirección del panel deja de llegar al servicio viejo** y
  responde que no está disponible. Así nadie abre una cuenta vieja, ni entra a
  una, sin aviso.
- Se quedan el aviso de privacidad (`/privacidad/`), la comunidad
  (`comunidad.coddvisor.com`, en el mismo Worker) y la función `servicio`, que
  atiende la comunidad.
- **Costo: S/ 0.** No se contrata nada.
- La espera dura semanas: la entrada nueva no se publica hasta que el servidor
  nuevo tenga base real (las cadenas R10 y R9). Está aceptado.

## Por qué

- **La entrada nueva no hereda nada de estas pantallas.** Se construye en el
  monorepo, con su stack: React, Vite, TanStack Router y Better Auth en
  `modulos/identidad`. Primero la función «Entrar a la oficina» en
  `aplicaciones/web` (F1); después, correo y clave (F2). Su maqueta está en
  `prototipos/entrar/`.
- **Una cuenta abierta hoy no tiene producto detrás.** Mientras las pantallas
  sigan publicadas, cualquiera puede abrir una cuenta en `coddvisor-sistema`
  que el sistema nuevo no va a usar. Serían datos personales guardados sin la
  finalidad que dice el aviso (Ley 29733, art. 18), y una promesa que no se
  cumple.
- **Mantenerlas cuesta.** Cada cambio del catálogo de textos, de los colores o
  del Worker tenía que pasar por pruebas de pantallas que no vuelven.

## Qué se retira y qué queda

| Pieza | Qué pasa |
|---|---|
| `sistema/aplicaciones/oficina/entrar/` e `inicio/` | Se borran del código. «Nada se borra» es para los datos, no para el código: la historia de Git los guarda |
| `comun/captcha.js` (Turnstile) y `comun/qr.js` (el código QR) | Se borran: solo los usaban esas pantallas |
| `comun/oficina.js` | Queda lo que usan las páginas que siguen: el catálogo de textos y el aviso de algo que falló. Ya no pide nada a `/api` |
| Los textos de esas pantallas en `diseno/textos/es-PE.json` | Se quitan, salvo tres notas que acompañaban al aviso de privacidad (abajo) |
| `pronto/` | Nueva: la página de espera. Sale de `entrar/pronto.html` |
| `privacidad/` | Se queda. La ley pide el aviso mientras `coddvisor-sistema` guarde las cuentas que existen (`aviso-de-privacidad-del-sistema.md`). Su «Volver», sin pantalla de antes, lleva a la espera |
| La raíz `/` | El Worker la lleva con 303 a `/pronto/` (antes, a `/entrar/`) |
| Un enlace guardado a `/entrar/...` o `/inicio/...` | El Worker lo lleva con 303 a `/pronto/`, en vez de una página en blanco |
| `/api/...` en `app.coddvisor.com` | El Worker ya no la reenvía a la función. Detalle en «Lo que responde /api» |
| La política de seguridad de las páginas | Deja de permitir Turnstile (`challenges.cloudflare.com`): ninguna página lo pide |
| `npm run probar:entrar` | Se retira: mostraba esas pantallas. Su candado se muda a `herramientas/probar-comunidad/`, que lo sigue usando |
| La comunidad y la función `servicio` | No cambian. Las rutas de entrar siguen en el código del servicio, sin camino desde afuera: se quitan cuando la comunidad deje esa función |

## Lo que responde /api

DECIDÍ: en la dirección del panel, todo `/api/...` responde **410** con
`{"error": "no_disponible"}`, sin llamar a la función ni pasar por el freno. A
una navegación (un pedido `GET` que pide una página, como la vuelta de Google)
le responde **303 hacia la página de espera**, para que una persona nunca vea
un JSON.

- **410 y no 503.** El 503 dice «falla por un rato» y lo leen así los
  buscadores y cualquier vigilancia. Estas rutas no vuelven: la entrada nueva
  tendrá las suyas.
- **Sin el freno.** La respuesta es fija y no cuesta nada: no hay nada que
  frenar.

DESCARTÉ: dejar `/api` reenviándose y quitar solo las pantallas. Quien conozca
las rutas podría seguir pidiendo un permiso de alta y abrir una cuenta con
Google, sin ver ningún aviso.

SE ROMPE SI la comunidad o Talento llegan a usar `app.coddvisor.com/api`. Hoy
no la usan: la comunidad va a la función por su propia dirección
(`/comunidad/...`), Talento tiene su dirección y su función
(`talento/rondas/r9-entorno-de-prueba/plan.md`), y el sitio (`Coddvisor/web`)
no la nombra.

## El aviso de privacidad no cambia de versión

DECIDÍ: el aviso sigue en su versión `2026-11-29`. Tres notas cortas que lo
acompañaban en las pantallas (`comun.privacidad`, `entrar.google-nota` y
`abrir.google.privacidad`) siguen en el catálogo. Son parte de lo que se
informó con esa versión, y su huella las lee
(`sistema/aplicaciones/servicio/pruebas/aviso.test.ts`). Se van cuando el aviso
cambie de versión.

DESCARTÉ: subir la versión. Lo que dice el aviso no cambió, y la fecha que ve
quien lo lee diría que sí.

## Las comprobaciones de después de publicar

Las dos comprobaciones que corren al unir cambian a la vista, en esta misma
solicitud, porque lo que probaban por `/api` del panel deja de existir.

**«Desplegar el repartidor»** exige ahora, además de la raíz y la portada, que
`/api` del panel responda 410 «no_disponible» sin llegar a la función. Si no,
termina en rojo.

**«Desplegar el servicio»** entraba con contraseña por
`app.coddvisor.com/api/entrar/correo`. Así probaba que la función llega, por el
Worker, a la base y a Supabase Auth. Ahora:

- **La base, por el Worker, se prueba por la comunidad.** Pide
  `comunidad.coddvisor.com/espacios`, una página que lee la base, con una
  cookie de Coddvisor para que el Worker no la sirva de lo guardado. Tiene que
  salir como página, con 200 (abierta) o 404 (cerrada, «abre pronto»), y desde
  la región de la base. Un 500 es la base que no responde: rojo. El 11-dic-2026
  esa página respondió 200 desde `sa-east-1`.
- **Si la página no llega a la función**, la corrida pasa con un aviso amarillo
  que dice que la base no quedó comprobada. Pasa si la dirección no responde,
  todavía no está conectada o la responde el Worker solo. También si la función
  no atiende la comunidad. No es un rojo porque lo que falta lo arregla el
  repartidor, y el repartidor espera a este flujo para publicar.
- **Sin `CODDVISOR_COMUNIDAD_ORIGEN` en `base-real`**, ninguna página pública
  lee la base por el Worker. La corrida pasa con un aviso amarillo que lo dice:
  es una pérdida de cobertura a la vista, no un rojo.
- **`/api` del panel tiene que responder 410**, pero aquí solo con aviso.
  DECIDÍ: el rojo va en «Desplegar el repartidor», no en este flujo. Al unir,
  el repartidor espera a que el servicio termine para publicar
  (`esperar-al-servicio`). Si este flujo exigiera el 410, en la unión de esta
  misma solicitud vería todavía el Worker de antes, terminaría en rojo, y el
  repartidor no publicaría nunca el corte.
- **La regla:** este flujo termina en rojo solo por lo que es de la función.
  Pasa si falla la base, si la función corre en otra región o si no reconoce
  el secreto del Worker. Lo del Worker y sus dominios es un aviso aquí y un
  rojo en «Desplegar el repartidor». Lo encontró la revisión independiente: con
  la comunidad configurada y su dominio sin responder, la primera versión de
  este cambio terminaba en rojo y no dejaba publicar al repartidor.

### Lo que deja de probarse: Supabase Auth por el Worker

Ninguna comprobación prueba ya que la función llega a Supabase Auth por el
Worker, ni que Supabase Auth revisa la prueba de Turnstile. Es a propósito:
desde el corte, ninguna ruta pública llega a Supabase Auth por el Worker, y
probarlo exigiría dejar abierta la puerta que esta solicitud cierra. La función
sigue con su código de entrar, sin camino desde afuera. La comprobación directa
no cambia: la función arranca, niega lo que no trae el secreto del Worker y
corre en la región de la base.

## Lo que queda pendiente de un administrador, fuera del código

1. **Apagar el registro en Supabase Auth de `coddvisor-sistema`.** En el panel
   de Supabase: **Authentication → Sign In / Providers → Allow new users to sign
   up**, apagado. Si nunca se encendió (`sistema/supabase/LEEME.md`, paso 6),
   confirmar que sigue así.
   - **Por qué:** el corte de `/api` cierra la puerta del Worker, pero Supabase
     Auth tiene su propia dirección pública. Hoy el gancho
     `ganchos.antes_de_crear_cuenta` deja crear una cuenta solo con un permiso
     de alta vigente, y ese permiso solo lo daba `/api/abrir/permiso`. El
     registro apagado es la segunda llave.
   - **Quién:** un administrador del repositorio con acceso al proyecto de
     Supabase. Nadie lo hace desde el código ni por SQL.
2. **La prueba de carga** (`.github/workflows/prueba-de-carga.yml`, solo a
   mano). Sus escenarios piden `/api/negocios` del panel: desde el corte
   medirían el 410 del Worker, no la función ni la base. No se corre hasta
   apuntarla al servidor nuevo, en otra solicitud. Adónde apuntará: a
   `aplicaciones/servidor`, cuando tenga base real (las cadenas R10 y R9). El
   escenario «comparación», que hoy pide `/api/negocios` sin sesión, pedirá
   `/api/salud`. «negocios» y «techo» pedirán la ruta que lista los negocios de
   la persona, la que traiga F1 «Entrar a la oficina», con sesiones de prueba
   de Better Auth.
3. **Las cuentas que ya existen en `coddvisor-sistema` se borran.** Decidido el
   11-dic-2026: no pasan al sistema nuevo. El borrado va en su propia
   solicitud, por los caminos de siempre: nada de SQL a mano en la base real, y
   lo que sea dato de la base sigue la regla «nada se borra» (02, BD-18) con lo
   que pida la ley para los datos personales. Abarca las cuentas en Supabase
   Auth y lo que cuelga de ellas en la base (`control.cuenta`, accesos,
   membresías, sesiones cerradas, cupos y permisos de alta, y los negocios que
   abrieron). Hasta que termine, el aviso de privacidad sigue publicado; después
   se retira, en la misma solicitud o en la siguiente.
   - **Cómo:** [borrar-las-cuentas-de-la-entrada-vieja.md](borrar-las-cuentas-de-la-entrada-vieja.md).
     Una migración las olvida al unir, también en Supabase Auth; el
     administrador apaga antes el registro (punto 1), mira dos tablas y
     comprueba después. El aviso se retira en la solicitud siguiente, cuando
     las cuentas ya no estén en ninguna copia de respaldo.
4. **Opcional, sin apuro:** el proveedor Google y el widget de Turnstile de
   `app.coddvisor.com` ya no tienen quién los use. Se pueden apagar en Supabase
   y en Cloudflare cuando se decida lo de las cuentas.

## Cómo se vuelve atrás

En este orden, porque al unir, «Desplegar el repartidor» espera a que
«Desplegar el servicio» termine bien:

1. **Primero, el Worker en Cloudflare.** **Workers & Pages → coddvisor-app →
   Deployments**, la versión de antes de esta solicitud → **Rollback**. Esa
   versión lleva otra vez `/api` del panel a la función.
2. **Después, revertir esta solicitud y unir la reversión.** «Desplegar el
   servicio» corre con su comprobación de antes, que entra con contraseña por
   `/api/entrar/correo`, y pasa porque el Worker ya la lleva a la función. Después
   «Desplegar el repartidor» publica el Worker de antes, con las pantallas.

Sin el paso 1, la comprobación de antes recibe el 410 del Worker nuevo y
termina en rojo, y el repartidor no publica. La base no cambia en ningún caso.
