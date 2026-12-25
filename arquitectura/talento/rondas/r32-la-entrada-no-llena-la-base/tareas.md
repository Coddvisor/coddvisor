# R32 La entrada no llena la base: las tareas

Autor: FA
Fecha: 2026-12-22

El plan se aprobó el 23-dic-2026: S1 y S2 empiezan cuando esté en `main`, y
pueden ir a la vez, en dos ramas. T11, T12 y T13 esperan su respuesta. Cada
tarea empieza por su prueba, que falla. El punto 4 de la especificación (unir
otra cuenta de Google) ya está en `main` con su prueba, y no tiene tarea.

## Solicitud 1: empezar a entrar no escribe en la base

- [x] T1 `storeStateStrategy: "cookie"` y la cookie `__Host-` en
  `crearAutenticacion`. Prueba primero, en Talento y en el sistema: «empezar a
  entrar, termine o no, no deja ninguna verificación en la base», con los
  atributos y el largo de la cookie. En `modulos/identidad/pruebas` se corrigen
  `entrar.test.ts`, `aplicacion.test.ts` y
  `estados-imposibles-de-la-entrada.test.ts` (plan, «Pruebas»).
  Cumple: RF-TAL-01.
  Hecho cuando: esa prueba pasa y las demás de `modulos/identidad` también.
  (hecha por FA, 2026-12-23)
- [x] T2 La entrada usada y la vencida, sin la fila: la misma vuelta dos veces,
  con el navegador y con la cookie copiada, no abre otra sesión; a los 9 minutos
  se entra y a los 11 no. El caso de RF-TAL-01 sobre la verificación ya usada se
  precisa en `../../RF-TAL.md`. Necesita: T1. Cumple: RF-TAL-01.
  Hecho cuando: pasan `entrar.test.ts` y `entrar-verificacion-vencida.test.ts`
  del servidor, RF-TAL-01 dice lo mismo que la prueba, y la solicitud dice por
  qué cambió la prueba de «dos veces» (plan, decisión 2).
  (hecha por FA, 2026-12-23)
- [x] T3 Las pruebas que usaban empezar a entrar para tocar la base:
  `puerta.test.ts`, `registro-sin-datos.test.ts` y
  `motor/registro-del-motor.test.ts`. Necesita: T1. Cumple: RF-TAL-01.
  Hecho cuando: las tres pasan, con la base caída empezar a entrar responde
  bien, y el registro sigue sin el código de PKCE ni el `state`.
  (hecha por FA, 2026-12-23)
- [x] T4 Un secreto cambiado a mitad de entrar vuelve a la entrada sin sesión y
  no cuenta como «Google falló»: `state_invalid` en `SIN_ENTRADA`. Necesita: T1.
  Cumple: RF-TAL-01.
  Hecho cuando: ese caso pasa en `revision-reglas-conteo.test.ts`.
  (hecha por FA, 2026-12-23)
- [x] T5 `arquitectura/modulos/identidad.md` al día (la tabla, lo que se guardaba
  en claro y su retención pendiente) y la revisión adversaria de S1. Necesita:
  T2, T3, T4. Cumple: RF-TAL-01.
  Hecho cuando: no quedan hallazgos abiertos y `pnpm verificar` pasa.
  (hecha por FA, 2026-12-23)

## Solicitud 2: el freno de empezar a entrar

- [x] T6 `FRENO_DE_ENTRAR` en la configuración del Worker de Talento: 30 en 60
  segundos, espacio `1005`. Prueba primero: «el Worker de Talento se publica con
  sus dos frenos» y «sin el freno de entrar, dice que falta». Las cuatro pruebas
  que arman ese Worker suman el freno (plan, «Pruebas»). Cumple: RF-TAL-01.
  Hecho cuando: esas pruebas pasan y las del panel siguen pasando sin cambiar.
  (hecha por FA, 2026-12-25)
- [x] T7 El Worker aplica el freno a `/api/auth/sign-in`, después del general, y
  anota cada corte sin la IP. Prueba primero: «el intento 31 recibe 429 y la
  función no se llama», más otra IP, la misma /64, la vuelta de Google que no lo
  gasta y el freno que falla. Necesita: T6. Cumple: RF-TAL-01.
  Hecho cuando: esos casos pasan en `talento.test.ts` del repartidor.
  (hecha por FA, 2026-12-25)
- [x] T8 Un 429 sin clave dice «demasiados intentos»: la clave optativa en
  `paquetes/cliente-web` y su valor en Talento. Prueba primero: «un 429 con HTML
  se lee demasiados intentos». Cumple: RF-TAL-01.
  Hecho cuando: esa prueba y la de punta a punta en Entrar y en «Para negocios»
  pasan, y la web del sistema se comporta como hoy.
  (hecha por FA, 2026-12-25)
- [x] T9 La guía del Worker (`sistema/herramientas/repartidor/LEEME.md`): el
  freno nuevo de Talento y la regla de Cloudflare propuesta, con su número y lo
  que cuesta. Necesita: T7. Cumple: RF-TAL-01.
  Hecho cuando: la guía dice los dos frenos de Talento, y la solicitud trae la
  regla lista para que un administrador la ponga.
  (hecha por FA, 2026-12-25)
- [ ] T10 La revisión adversaria de S2. Que R32 está construida lo dice «La lista
  para abrir» en la solicitud que se una de última, sea S1 o S2: así ninguna
  espera a la otra. Necesita: T7, T8, T9. Cumple: RF-TAL-01.
  Hecho cuando: no quedan hallazgos abiertos, y pasan `npm run verificar` en
  `sistema/` y `pnpm verificar` en la raíz.

## Fuera del código

- [ ] T11 Contar cuántas verificaciones quedaron en la base real, con S1 ya
  publicada: solo leer, sin SQL a mano. Espera la respuesta de FA a la primera
  duda. Se prueba primero con la lista de tablas del conector de solo lectura
  («base-de-talento»), que trae un número aproximado de filas [HIPÓTESIS: sin
  comprobar]. Ese número no dice cuántas llevan un correo: eso lo mira un
  administrador en el panel de Supabase, con el filtro de la tabla.
  Necesita: T5. Cumple: RF-TAL-01.
  Hecho cuando: la cantidad, y cuántas llevan un correo, están en «Aclaraciones»
  con su fecha, y otra cuenta un día después da lo mismo.
- [ ] T12 Decidir con ese número: quedan, o se borran una vez. Espera la respuesta
  de FA a la primera duda. Si se borran, la ronda vuelve a `/especificar` en modo
  cambio, porque pide una excepción a BD-18. Necesita: T11. Cumple: RF-TAL-01.
  Hecho cuando: la decisión está en «Aclaraciones», con las iniciales de quien
  la tomó.
- [ ] T13 La regla de Cloudflare. Espera la respuesta de quien administra
  Cloudflare a la segunda duda, y la pone esa persona. Necesita: T8, T9.
  Cumple: RF-TAL-01.
  Hecho cuando: la regla está puesta y Entrar dice «demasiados intentos» cuando
  corta, o «Aclaraciones» dice por qué no se pone; y lo que anote Cloudflare está
  en la lista de RNF-PRI-03.
