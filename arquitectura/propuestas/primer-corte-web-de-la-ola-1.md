# Propuesta: el primer corte web de la ola 1, «Entró y salió», para abrirlo a pilotos

Estado: **propuesta para aprobar**. Fecha: 20-dic-2026. La escribió una sesión
de Claude a pedido de la fundadora, leyendo `main` (último commit del
17-dic-2026) y las direcciones públicas el 20-dic-2026. No es código,
migración ni contratación. La aprueba un administrador del repositorio
(`../bases/06-antes-de-unir.md`, «Quién aprueba»). Lo que pide hacer afuera
del repositorio (llaves, cuentas, contratos) lo hace un administrador, cuando
se apruebe. Nada de esto está decidido todavía: donde dice «se recomienda»,
falta que alguien decida.

Pregunta de la fundadora (20-dic-2026): cuánto falta para que
`app.coddvisor.com` sea un sistema mínimo, un ERP que muestre ingresos y
egresos, y cómo llegar a producción cuanto antes, empezando por un módulo
gratis y creciendo de ahí.

## Siglas y nombres de esta página

| Sigla o nombre | Qué es |
|---|---|
| RF, RNF | Requerimiento funcional y no funcional, en `../requerimientos/` |
| HAB | Habilitador: lo que otras piezas necesitan antes (`../bases/07-primer-alcance.md`) |
| HAB-08 | La caja por dentro: el precedente de adelantar una pieza de la ola 1 |
| HAB-09 | El código que esta propuesta le pide al siguiente habilitador libre. HAB-04 no aparece en el repositorio y puede estar en el documento privado de requerimientos: se anota allí después de unir |
| Primer corte web | Lo de «Entró y salió» que se necesita para anotar lo que entra y lo que sale y ver el día, solo en la web, con conexión |
| Entrada cerrada | Que solo crea cuenta quien está en una lista de invitados, como Talento hoy (`../bases/07-primer-alcance.md`, «Construir no es abrir») |
| Base del ERP | `coddvisor-gestion`, el proyecto de Supabase propio del ERP, que todavía no existe (`bases-por-producto.md`; cambio del 20-dic-2026) |
| La ficha | La copia al día de la gente, los locales, los accesos y el plan de cada negocio, que el ERP guarda para seguir vendiendo aunque Talento esté caído (`bases-por-producto.md`) |
| Variante A, B, C | Los tres tamaños de abajo, en «Los tres tamaños» |

## En corto

1. **Hoy no hay un ERP que desplegar.** `app.coddvisor.com` responde 303 a una
   página de espera y su `/api` responde 410, a propósito
   (`retirar-la-entrada-vieja.md`). No existe `aplicaciones/web` ni
   `aplicaciones/movil`, y la base no tiene tablas de ventas, productos,
   gastos ni caja. Lo construido es la plataforma: base con aislamiento entre
   negocios, identidad, servidor, componentes y la tubería que publica sola.
   Hacia este corte vamos en **unos 17 %** (rango de 12 a 25 %), y hacia la
   ola 1 completa en unos 9 %.
2. **El corte ya está escrito.** Lo que la fundadora pide, anotar lo que
   entra y lo que sale y ver el día, es «Entró y salió»
   (`../funciones/2026-12-12-entro-y-salio/`), con su plan aprobado el
   12-dic-2026. Ese plan dice que su código «espera a que se abra [la ola 1],
   o a que un administrador la marque como habilitador, como se hizo con la
   caja (HAB-08)».
3. **Se propone esa segunda salida.** Marcar el primer corte web como el
   habilitador HAB-09 de la ola 1, igual que HAB-08. No saca nada de la ola 1
   (la regla 3 de `07-primer-alcance.md` queda en pie) y no la abre.
4. **Construir no es abrir.** El corte se publica en `app.coddvisor.com` con la
   entrada cerrada, como Talento, y entran solo de 1 a 3 pilotos acompañados.
   Abrirlo a todos es otra decisión, más adelante.
5. **Lo que frena abrir no es el código, salvo la ficha** (punto 13 de «Antes
   del primer dato real», cambio del 20-dic-2026). Es la base creada, la copia de la
   base con su restauración ensayada, el cliente de Google y Resend para este
   dominio, el aviso de privacidad, el trámite de datos y la constancia del
   contador. Todo eso lo hace un administrador o un tercero, y no tiene plazo
   conocido.
6. **Tamaño: unas 150 tareas, de 6 a 12 días hábiles de construcción** si el
   equipo se dedica a esto, y el doble si sigue repartido con Talento. Es solo
   construcción: la fecha de apertura la mandan los pendientes del punto 5.
7. **El CRM, la facturación electrónica y el inventario completo no están
   aquí.** La facturación es la ola 2 y el inventario completo la ola 3, ambas
   sin plan. El CRM no tiene hoy ningún requerimiento. Esta propuesta lo dice
   y pide una decisión aparte (abajo, pregunta 6).

## Cómo está hoy

Medido el 20-dic-2026. Cada cifra dice qué se contó.

| Qué | Dónde está | Cifra |
|---|---|---|
| Lo que sirve `app.coddvisor.com` | `curl` a la raíz y a `/api/salud` | 303 a `/pronto/`; `/api` responde 410 |
| Lo que sirve `talento.coddvisor.com` | `curl` a la raíz y a `/api/salud` | La web real, con `noindex`; la salud responde `ok`. Se publica sola al unir a `main` |
| Requerimientos con prueba que nombra su código | `arquitectura/requerimientos/` y las pruebas de `aplicaciones/`, `modulos/`, `paquetes/` y `herramientas/` | Ola 0: 21 de 48. Ola 1: 2 de 73, y ninguna es de vender. Ola 5: 25 de 37. Ola 6: 0 de 11. Constancias: 0 de 7 |
| Tareas de las funciones del sistema | `arquitectura/funciones/*/tareas.md` | 89 de 500 hechas. Las rondas de Talento: 171 de 389 |
| Módulos con código | `modulos/` | `constancia`, `empleo`, `identidad` y `tesoreria` (esta, solo los medios de cobro). No existe `ventas`, `reportes`, `contabilidad` ni `terceros` |
| Aplicaciones | `aplicaciones/` | `servidor` y `talento`. No existen `web` ni `movil` |
| Base | `paquetes/base/` | 63 migraciones y 94 tablas registradas; esquemas `cola`, `configuracion`, `control`, `empleo`, `identidad`, `nucleo`, `portero` y `tesoreria` |
| Pruebas corridas en esta revisión | `modulos/tesoreria` y `modulos/constancia` | 54 de 54 y 101 pasan. **No se corrió `pnpm verificar` completo**: lo demás sale de la revisión automática de GitHub y de contar |

De las funciones que el corte necesita:

| Función | Tareas hechas |
|---|---|
| Entrar con Google | 20 de 32 (el servidor casi listo; falta la web) |
| Medios de cobro | 15 de 22 |
| La web se publica sola | 3 de 15 |
| Gastos y compras | 3 de 35 |
| Dar acceso por invitación | 0 de 42 |
| Entró y salió | 0 de 66 |
| La web arranca | Solo especificación, sin plan ni tareas |

**Cómo se calculó el 17 %.** El corte tiene dos partes: la plataforma (35 % del
peso) y lo que ve el dueño (65 %). La plataforma está al 55 % (base,
identidad, servidor, diseño y despliegue hechos; faltan la copia propia, la web
de entrada, la invitación y las llaves) y aporta unos 19 puntos. Lo que ve el
dueño no tiene pantallas, tablas ni rutas: 3 %, unos 2 puntos. La suma es 21 y
se baja a 17 porque nada de lo que existe está en uso real. Tres cuentas
distintas dan 15 % (el recorrido que ve el dueño), 16 % (las tareas de la ola
0) y 22 % (las tareas útiles para la variante A). **Es un rango, no un valor
exacto**, y supone que cada tarea pesa igual, lo cual no es cierto: las
pantallas y el dinero pesan más que las migraciones ya hechas.

Los otros porcentajes que circulan (19 % de pruebas por requerimiento, 28 % del
camino de despliegue, 63 % de Talento, 70 % de madurez de los cimientos) miden
otra cosa. Ninguno es el avance del corte.

## Lo que se propone

**D1. Marcar el primer corte web como habilitador de la ola 1 (HAB-09).**
- Se decide: un administrador marca como habilitador lo de «Entró y salió»
  que ya tiene su plan, sus entregas 1 y 2 en su parte recortada (abajo, «Los
  tres tamaños», variante A), con lo que le pide: la contabilidad básica y los
  terceros de «Gastos y compras», los pagos y los componentes de esa función,
  la entrada web de «Entrar con Google», «Dar acceso por invitación», «La web
  arranca» y «La web se publica sola». Se hace con la ola 0 abierta y no la
  frena, como HAB-08. La ola 1 sigue sin abrirse.
- Por qué cabe en las reglas de hoy: `07-primer-alcance.md` ya dice que
  adelantar una pieza como HAB-02 o HAB-08 «no cambia el alcance de la ola 1:
  no saca ningún requerimiento, solo lo ensaya antes. Por eso no es un cambio
  de la regla 3». Aquí se adelanta más (se construye una parte, no solo una
  prueba), y por eso esta propuesta lo dice a la vista y pide que lo apruebe
  un administrador, en vez de apoyarse en el precedente sin más.
- Se descartó: **abrir la ola 1.** Exige cerrar las olas 0 y 5. La ola 5
  depende del aviso del abogado, de la inscripción del banco de datos y del
  ensayo con 5 dueños y 5 personas, sin plazo conocido, y no frena el corte.
  También se descartó **saltarse las siete fases**: `La web arranca` y
  `Productos` tienen especificación y no plan unido a `main`, y el código
  espera su plan (`06-antes-de-unir.md`, «Plan antes del código»).
- Se rompe si: el corte arrastra a la ola 1 completa. El corte no incluye
  productos, ni caja con turno, ni sin conexión, ni app.

**D2. Publicar con la entrada cerrada y abrir solo a pilotos.**
- Se decide: el corte se publica en `app.coddvisor.com` por el mismo camino
  que Talento (`publicar-al-unir.md`), con la lista de invitados, y entran de 1
  a 3 negocios acompañados por el equipo. `07-primer-alcance.md` ya dice que
  cumplir la prueba de la ola 1 no la abre al público; esto aplica «Construir
  no es abrir» a un corte de la ola 1. Lo que cambia es *cuándo* entran los
  pilotos, que hoy es «cuando la ola 1 está completa».
- Se descartó: publicar la maqueta `prototipos/basico`. Guarda lo que se anota
  en el navegador, sin cuentas ni base ni copia, y los datos personales
  quedarían sin la protección que la ley pide.
- Se rompe si: algún dato real entra antes de que esté lo de la lista «Antes
  del primer dato real».

**D3. Los primeros pilotos.**
- RF-TRI-03 dice que la primera tienda sin RUC no entra a vender hasta tener la
  opinión escrita de un tributarista. No hay constancia en el repositorio y el
  plazo es de un tercero.
- Opción 1 *(se recomienda)*: **los primeros pilotos son negocios del Nuevo
  RUS**, que `07-primer-alcance.md` admite como destino de la ola 1. Pide
  activar ese régimen como dato (RF-TRI-02, de 1 a 3 tareas). Costo: el piloto
  no es la dueña sin RUC a quien se diseña; sirve para ensayar el corte, no
  para dar por buena la ola.
- Opción 2: esperar la opinión del tributarista. No frena el código, frena la
  entrada de esa tienda.

**D4. Dónde vive la base del corte.**
- La responde `bases-por-producto.md`: **en su propia base,
  `coddvisor-gestion`**, en su propia organización de Supabase. La fundadora
  pidió que al ERP no le pase nada si Talento se satura o se cae, y en la misma
  base eso no se puede cumplir.
- Cambia dos cosas de este corte, que pasan a ser parte de HAB-09. Sus tablas
  esperan a que una migración pueda decir para qué base es. Y los pilotos entran cuando la ficha esté construida y
  ensayada (RNF-DIS-04), que no está en las unas 150 tareas de abajo.
- Va antes de la tarea T14 de «La web se publica sola» (encender).
- (Cambio del 20-dic-2026: antes recomendaba la base común,
  `coddvisor-talento`, hoy `coddvisor-talento-comunidad`, y no lo decidía.)

**D5. Lo que no cambia.** Para que nadie lea de más:
- La regla 3 de `07-primer-alcance.md`: nada sale de la ola 1.
- HAB-02 (vender sin conexión en un iPhone) sigue frenando la apertura de la
  ola 1 y la app. El corte es solo la web, con conexión.
- RF-CON-01: no existe una venta sin su asiento, y las reglas de asiento esperan
  la confirmación del contador asesor (D13 del plan de «Entró y salió»).
- RNF-SEG-04, RNF-PRI-04 y RF-NEG-14, como están.
- «Nunca dice “ganó” sin el costo» (RF-REP-09).

## Los tres tamaños

El «tamaño» cuenta tareas de `tareas.md` del plan y de las funciones que
necesita, elegidas una por una por la sesión que midió. Es una estimación: se
afina en la fase `/tareas` de cada pieza.

| | A: lo mínimo, solo web | B: A más la caja y lo fiado | C: la ola 1 completa |
|---|---|---|---|
| Qué trae | Entrar con Google, invitar, anotar «Entró» (venta por monto y total del día) y «Salió» (abre el formulario de Gastos), resumen del día y tarjeta del mes sin costo, medios de cobro | A, más abrir y cerrar la caja, lo fiado y el saldo de antes, la plata del dueño, lo sin clasificar y «Por resolver», y los gastos que se repiten | Todo lo planeado de la ola 1, con productos, vender con prendas, historial, devoluciones, stock, costo, reportes, app y sin conexión |
| Tareas | Unas 150 (41 útiles ya hechas de unas 191) | Unas 215 | Unas 980, de las cuales unas 350 son estimación sin plan |
| Días hábiles a 26 por día | 5,8 (lunes 28-dic) | 8,3 (jueves 31-dic) | 38 (jueves 4-feb-2027) |
| A 16 por día | 9,4 (sábado 2-ene) | 13,4 (jueves 7-ene) | 61 (jueves 4-mar-2027) |
| A 13 por día | 11,5 (martes 5-ene) | 16,5 (lunes 11-ene) | 75 (sábado 20-mar-2027) |
| Qué no tiene | Caja con cierre, fiado, ganancia, productos, app | Productos, ganancia, sin conexión, app | Lo de las olas 2 a 4 |
| Riesgo | La venta por monto con costo deja la ganancia incompleta | La caja es lo más delicado (turnos, anular con turno cerrado, carreras en PostgreSQL real) | El rango se estira: la ola 1 nunca se estimó requerimiento por requerimiento |

Cómo se contaron los días: desde el lunes 21-dic, de lunes a sábado, sin el
25-dic ni el 1-ene. El ritmo de `07-primer-alcance.md` es de 26 tareas por día
hábil, medido del 8 al 12-dic. Con las marcas de las tareas, del 11 al 17-dic
fueron 33 por día, del 14 al 17-dic 20,5 y del 15 al 17-dic 16, y el 17-dic
hubo 9. Casi todo lo reciente fue de Talento: de las 82 tareas marcadas desde
el 14-dic, 72 fueron de Talento. **Se recomienda planear con 16 por día y no
con 26.** Todas las fechas de esta tabla son solo de construcción, con el
equipo dedicado, y se recalculan cuando haya una semana de ritmo propio.

**Se recomienda la variante A como primer corte**, y B como segundo. La caja
con cierre no entra en A porque es lo más delicado y el cierre pide una prueba
con personas. El costo de empezar por A es que un piloto lo compara con el
cuaderno sin ver el cierre de caja, y por eso la prueba de A es mirar si
anota solo, no si cuadra una caja.

## Antes del primer dato real

Lista corta, por orden de dependencia. Lo marcado «administrador» o «tercero»
no lo hace una sesión de Claude: la pared de `.claude/` lo cierra, y
`CLAUDE.md` pide que contratar o comprar lo pida un administrador.

| # | Qué | Quién | Estado hoy |
|---|---|---|---|
| 1 | Decidir D1 a D4 | Administrador y fundadora | Esta propuesta |
| 2 | Dos arreglos al flujo que ya existe: escribir `BASE_DE_DATOS_URL_PADRON` y `BASE_DE_DATOS_URL_TRABAJOS` en el entorno `talento`, porque «Padrón de la SUNAT» fallaba desde el 17-dic | Administrador | Hecho el 23-dic-2026 |
| 3 | Copia nocturna de las dos bases, la de Talento, que tiene las cuentas (R9, T44 y T49), y la del ERP, con su restauración ensayada. Hoy el flujo de copias nombra `sistema` y `sitio`, no las otras, y el 20-dic-2026 no copió ninguna porque faltan sus llaves | Una sesión escribe el flujo y la prueba; el administrador guarda los secretos | Pendiente |
| 4 | Recuperar la base al minuto, desde la primera tienda real (RNF-SEG-04). Puede costar: lo contrata un administrador | Administrador | Pendiente |
| 5 | Cliente de Google con el origen y el regreso de `app.coddvisor.com` | Administrador | Pendiente |
| 6 | Cuenta de Resend con el dominio, para los correos de invitación | Administrador | Pendiente |
| 7 | Las dos variables de `base-real` que encienden la web (T14 de «La web se publica sola») | Administrador | Pendiente |
| 8 | Aviso de privacidad y consentimiento del abogado | Tercero | R21 de Talento dice que lo entregó; no está en el repositorio |
| 9 | Aviso de los datos en São Paulo y trámite ante la autoridad (RNF-PRI-04) | Administrador y tercero | Sin constancia (`constancias.json` está vacío) |
| 10 | Constancia del contador asesor sobre las reglas de asiento (D13 de «Entró y salió», RF-CON-01) | Tercero | Pendiente |
| 11 | Elegir los pilotos y la opinión del tributarista, o el Nuevo RUS (D3) | Fundadora | Pendiente |
| 12 | Crear la organización y la base del ERP, `coddvisor-gestion`, y prepararla (pasos 7 y 11 de `bases-por-producto.md`) | El administrador la crea; una sesión prepara sus flujos | Pendiente |
| 13 | La ficha, construida y ensayada con el registro de cuentas sin responder (pasos 9, 12 y 13 de `bases-por-producto.md`, RNF-DIS-04) | Sesiones; la fundadora aprueba el ensayo | Pendiente, sin especificación ni estimación |

Los puntos 5 a 7 se pueden hacer mientras se construye. Los puntos 3, 4, 8, 9,
10 y 13 son los que pueden fijar la fecha de apertura, y de ellos solo el 13 es
código. (Cambio del 20-dic-2026, con D4: antes no estaban el 12 ni el 13.)

## Lo que decide un administrador

1. **D1.** Marcar el primer corte web como HAB-09, y que cambie
   `07-primer-alcance.md` como dice abajo. *(Se recomienda aprobar.)*
2. **D2.** Aplicar «Construir no es abrir» al corte, con pilotos de 1 a 3.
   *(Se recomienda aprobar.)*
3. **D3.** Nuevo RUS primero (opción 1), o esperar al tributarista (opción 2).
   *(Se recomienda la 1.)*
4. **D4.** Aprobar, o rechazar, que el ERP viva en su propia base, como propone
   `bases-por-producto.md`. Se decide al unir la solicitud que trae esa
   propuesta. *(Se recomienda aprobar.)*
5. **Tamaño.** Empezar por la variante A y revisar B al terminarla.
6. **Gente.** Cuántas personas se dedican al corte. Esta propuesta no puede
   decirlo: sin gente dedicada, A pasa de 6 a 12 días a 3 o 4 semanas.

## Qué cambia en los documentos si se aprueba

Todo es un cambio de documentos, en la misma solicitud que aprueba esta
propuesta, y lo aprueba un administrador.

| Archivo | Cambio |
|---|---|
| `arquitectura/bases/07-primer-alcance.md` | En la regla 2 de «La regla del orden», una frase junto a la de HAB-08: «con HAB-09 pasa lo mismo: adelanta el primer corte web de la ola 1 y los pilotos entran con la entrada cerrada, y RF-VEN-05, 07, 08, 11, 13 y 14 y RF-CAJ-11 siguen en la ola 1». En la fila «Habilitadores de la ola 1» de la tabla de olas, la pieza HAB-09, con su lista. En «Construir no es abrir», un párrafo que dice que lo mismo vale para el corte. En «Las fechas», la estimación de este corte, calculada el 20-dic-2026 |
| `arquitectura/funciones/2026-12-12-entro-y-salio/plan.md` | La línea de «Antes de empezar» que dice «o a que un administrador la marque como habilitador» pasa a citar HAB-09 y a esta propuesta |
| `arquitectura/requerimientos/olas.json` | No cambia: la ola 1 sigue «pendiente». Los habilitadores no son una ola |

**No se toca** ningún requerimiento ni su «Ola:», ni `CLAUDE.md`, ni `.claude/`.

## Los choques

| Regla de hoy | Choca | Qué se propone |
|---|---|---|
| Regla 2 de `07`: una ola se termina antes de empezar la siguiente | El corte construye una parte de la ola 1 | HAB-09, como HAB-08, y se dice a la vista |
| Las tiendas de la tanda A entran cuando la ola 1 está completa | Los pilotos entrarían con un corte | D2, con entrada cerrada y pilotos acompañados |
| RF-TRI-03: la primera tienda sin RUC espera la opinión escrita | No hay opinión | D3, Nuevo RUS primero |
| Las siete fases: el código espera su plan unido a `main` | `La web arranca` y `Productos` no tienen plan | Se escriben sus planes antes de su código. Esta propuesta no los salta |
| `06-antes-de-unir.md`: nadie ejecuta SQL a mano en una base real | Ninguno | No se toca |
| RNF-SEG-04: la base se recupera al minuto desde la primera tienda real | No está contratado | En «Antes del primer dato real», punto 4 |

## Lo que esta propuesta no hace

- No escribe código, tablas ni migraciones, y no cambia `olas.json`.
- No despliega, no contrata y no escribe llaves. Esas tres cosas las hace un
  administrador, y esta sesión no tiene permiso de despliegue.
- No decide los pilotos (D3) ni cuánta gente se dedica. La base (D4) la responde
  `bases-por-producto.md`.
- No cubre el CRM, la facturación electrónica ni el inventario completo. Lo
  que sí dice es dónde están hoy:
  - **Facturación electrónica**: ola 2, con requerimientos «por pasar», sin
    plan.
  - **Inventario**: el stock y el ingreso de mercadería son requerimientos de
    la ola 1 (RF-CAT-07 a RF-CAT-11) sin función ni plan; el inventario
    completo está en la ola 3.
  - **CRM**: no aparece en las bases, los requerimientos ni la brújula.
- No cobra a nadie. El modelo «gratis y luego paga al crecer» está en la
  brújula (sección 13) y en RF-PLA, y no tiene código. El corte es el plan
  Básico: no necesita cobrar nada.
- No cambia nada de lo que se ve en Talento. La ficha sí lee el registro de
  cuentas, que vive en su base.

## Lo que sigue sin medir

- El resultado completo de `pnpm verificar` y de las pruebas con PostgreSQL de
  verdad (aislamiento, servidor, punta a punta). Lo que dice «prueba que pasa»
  se limita a lo que se corrió.
- La base real de Talento y de `coddvisor-sistema`: la cuenta de Supabase que
  pudo leer esta revisión apunta a la base del sitio. La transferencia de
  `coddvisor-talento` (hoy `coddvisor-talento-comunidad`) a la organización
  Pro y sus copias diarias salen de los documentos y de lo que relató la
  fundadora.
- La capacidad real del equipo y cuánta gente puede pasar al corte.
- La rapidez con un millón de filas y la prueba de carga: `prueba-de-carga.yml`
  nunca corrió.
- Cuánto del código de `sistema/` y de las maquetas aceleraría el corte frente
  a rehacerlo. La maqueta sirve como guía de pantallas, no como producto.
- Si las pruebas existentes prueban comportamiento o solo la forma.

## Preguntas abiertas para la fundadora

1. ¿Cuántas personas se dedican al corte, y desde cuándo?
2. ¿Los primeros pilotos pueden ser del Nuevo RUS (D3), o la primera tienda
   tiene que ser una sin RUC?
3. ¿Aprueba que el ERP viva en su propia base (D4)?
4. ¿Hay una fecha que importe, por ejemplo un piloto ya comprometido?
5. ¿La variante A alcanza como primer producto, aunque no tenga cierre de caja?
6. ¿El CRM entra a la brújula? Si entra, ¿en qué ola, y con qué primer
   requerimiento? Hoy no existe ninguno.

## De dónde sale

- Las cifras de «Cómo está hoy» salen de una revisión de solo lectura del
  20-dic-2026: ocho auditores independientes (requerimientos por ola, código,
  tareas, despliegue, brecha frente a un sistema completo, el camino al corte,
  Talento y cimientos) y un crítico que comprobó doce de sus afirmaciones, de
  las cuales confirmó nueve, corrigió dos y dejó una sin comprobar. Las dos
  correcciones: las pruebas de RF-VEN eran menciones y no pruebas (0 de 14),
  y el conteo de tablas depende de si se cuenta el catálogo (94) o las
  sentencias `create table` (114).
- Los precedentes: HAB-08 (12-dic-2026), la ola 5 corriendo con la 0 abierta
  (6-dic-2026) y la ola 7 (15-dic-2026), en `07-primer-alcance.md`.
- Las demás propuestas que esta lee: `retirar-la-entrada-vieja.md`,
  `bases-por-producto.md`, `publicar-al-unir.md` y `donde-corre-el-sistema.md`.
