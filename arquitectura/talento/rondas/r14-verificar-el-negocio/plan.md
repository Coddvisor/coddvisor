# R14 La Ficha RUC prueba que quien publica maneja el negocio: el plan

Autor: FE
Fecha: 2026-12-11
Aprobó: FE, 2026-12-11

**En pausa desde el 11-dic-2026.** No hubo una Ficha RUC real para la
primera tarea (T1), y la Ficha obligatoria salió de los requerimientos:
RF-TAL-26 se descartó y lo que pedía de seguridad quedó como no funcional, en
RNF-SEG-07 (`../../../requerimientos/RNF-SEG.md`). Lo que sigue es lo que se
aprobó antes de la pausa, y no se construye así. Para retomarla se vuelve a
`/especificar` en modo cambio, con una Ficha real a la vista: lo funcional
tendrá un código nuevo, porque RF-TAL-26 no se vuelve a usar. Sus «Cumple»
nombran RNF-SEG-07 para que el plan siga en regla, pero ningún requerimiento
de hoy pide el plazo, la pausa, el cargo ni la subida que describen sus
tareas. Mientras esté en pausa, el gancho y la revisión «Plan antes del
código» no dejan construirla con este plan (`../LEEME.md`).

La especificación está en `especificacion.md`, junto a este archivo. El
recorrido del código lo hizo el subagente `arquitecto` el 11-dic-2026 sobre la
rama de esta ronda, con las fotos de `paquetes/base/foto/` hasta la migración
`20261216090000_puerta_del_negocio.sql`. Las cuatro decisiones de estructura las
respondió FE el mismo día.

## Lo que hay hoy

- **La consulta del RUC.** `control.verificacion_negocio` es un libro de cada
  consulta, con `trabajo_id` único. `empleo.anotar_verificacion_de` toma el
  candado `empleo.publicaciones|<negocio>` y pausa en `empleo.aviso` y en
  `empleo.aviso_publicado` (con `control.aviso_publicado_de`).
- **Una sola pausa.** `pausado` es un solo valor de `situacion` y hoy siempre
  quiere decir «por el RUC». «Publicar otra vez» es `empleo.publicar_aviso` con
  `p_desde='pausado'`, y no gasta publicación.
- **Seis funciones cambian la situación del aviso:** `anotar_verificacion_de`,
  `cerrar_aviso`, `exponer_aviso`, `guardar_aviso`, `publicar_aviso` y
  `resolver_revision`.
- **La política.** `empleo.politica` guarda enteros con `vigente_desde`; se lee
  con `empleo.politica_de_hoy` y `empleo.politica_vigente`. La primera fila es
  `talento.horas_entre_revisiones_de_ruc`
  (`20261211110000_empleo_trabajos.sql`).
- **Abrir el negocio es de identidad:** `POST /api/negocios`
  (`modulos/identidad/servidor/rutas.ts`) llama a `identidad.abrir_negocio` y
  anota `control.alta_de_negocio`. Su contrato es `AbrirNegocio` v1
  (`modulos/identidad/contratos/negocio.ts`).
- **No hay ninguna subida de archivos ni ninguna dependencia de PDF o de
  criptografía.** El servidor corre como función de Supabase (motor Deno),
  armado por `aplicaciones/servidor/vite.edge.config.ts`, con un tope de
  paquete de 20 MB; hoy pesa unos 3 MB.
- **Los trabajos de fondo** están en `modulos/empleo/servidor/trabajos.ts`
  (`planear_revision_de_ruc`, `revisar_ruc`) y entran por el puerto
  `ColaDeTrabajos`.

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | El catálogo `identidad.cargo`: código, si firma por el negocio, orden y clave de texto, con los nueve cargos. Clase catálogo | Migración nueva | RF-TAL-26, RF-TAL-02 |
| B | `control.alta_de_negocio.cargo_codigo`, con FK al catálogo; las altas viejas quedan vacías y cuentan como «firma». `identidad.abrir_negocio` pide `p_cargo` (`-- reemplaza:`; la de nueve parámetros sale con `-- contraer:`). La puerta `identidad.firma_por_el_negocio(negocio)`, definer, que solo ejecuta `coddvisor_puertas_empleo` | La misma migración | RF-TAL-02, RF-TAL-26 |
| C | `empleo.aviso.pausado_por_ruc` y `pausado_por_ficha`, con la regla `(situacion = 'pausado') = (pausado_por_ruc or pausado_por_ficha)`. Lo que hoy está pausado queda con `pausado_por_ruc`. Cambian las seis funciones que mueven la situación | La misma migración | RF-TAL-04, RF-TAL-26 |
| D | El libro `control.prueba_de_control_del_ruc`: negocio, tipo, resumen SHA-256 del PDF (único en toda la tabla), emisión, huella del certificado, quién la subió y `op_id`. Único por negocio y tipo | La misma migración | RF-TAL-26 |
| E | El libro `control.plazo_de_ficha_extendido` (negocio, nueva fecha, motivo, quién y cuándo; solo se anexa y manda la última) y el libro `control.vencimiento_de_ficha` (`trabajo_id` único y único por negocio y plazo vencido) | La misma migración | RF-TAL-26 |
| F | `empleo.aviso_publicado.ficha_ruc_enviada`, para la insignia | La misma migración | RF-TAL-26 |
| G | Las puertas nuevas. `empleo.anotar_prueba_de_control`: pide `talento.publicar_avisos`, toma el candado del negocio, vuelve a comprobar el RUC, las horas, el certificado vigente y el resumen repetido; baja `pausado_por_ficha` y deja a la vista lo que quedó sin otra razón y sin vencer, sin gastar publicación. `empleo.plazo_de_ficha()`: vence, quedan y urgente. `empleo.extender_plazo_de_ficha`: pide `revisar_equipo`, segundo paso, fecha futura y motivo, y devuelve los avisos como la Ficha. `empleo.trabajo_negocios_con_ficha_vencida` y `empleo.trabajo_vencer_ficha`, del trabajo de fondo. `empleo.negocios_con_ficha_vencida`, para la cola. Los códigos de error, los siguientes libres desde CV100, reservados de una vez | La misma migración | RF-TAL-26, RF-TAL-06, RF-TAL-05 |
| H | Cambian `publicar_aviso` (rechaza publicar, renovar y «Publicar otra vez» con el plazo vencido), `exponer_aviso` (pausa por la Ficha si el plazo ya venció) y `resolver_revision` (no aprueba el primer aviso de un cargo de apoyo sin la prueba). `cola_del_equipo` y `leer_caso` agregan si es cargo de apoyo y si envió la Ficha | La misma migración | RF-TAL-06, RF-TAL-26 |
| I | La política, con fecha y sin país: `talento.dias_para_enviar_ficha` (30), `talento.dias_de_aviso_urgente_de_ficha` (7), `talento.horas_de_vigencia_de_ficha` (72) y `talento.bytes_maximos_de_ficha` (se fija con la Ficha real de T1), con sus reglas `valor >= 1`. La fecha desde la que rige la regla es el `vigente_desde` de la primera fila de `dias_para_enviar_ficha`, que se pone al unir la migración | La misma migración | RF-TAL-26 |
| J | Los datos del país: la tabla `nucleo.certificado_reconocido` (país, uso, huella, certificado, vigencia y fuente), clase catálogo, y el parámetro legal `tributario.prueba_de_control_ruc = 'ficha_ruc_sunat'`. Los siembra `sembrarPeru` | `paquetes/paises/pe/semillas.ts`, migración | RF-TAL-26 |
| K | La revisión de la firma: el paquete nuevo `paquetes/firmas` (CMS y PAdES: el rango de bytes, el resumen firmado, la firma con WebCrypto y el certificado anclado a los reconocidos) y `paquetes/paises/pe/ficha-ruc.ts` (el RUC y la fecha de emisión de la Ficha). El puerto `RevisionDePruebaDeControl` en `modulos/empleo/contratos/puertos.ts`; lo conecta `aplicaciones/servidor/src/talento.ts` | Código | RF-TAL-26 |
| L | Las rutas: `POST /api/talento/negocio/ficha-ruc` (cuerpo `application/pdf`, `opId` en la dirección; revisa el tipo, el largo y el comienzo `%PDF-` antes de leer, y corta en el tope), `GET /api/talento/negocio/ficha-ruc`, `GET /api/equipo/talento/fichas-vencidas` (anota la lectura) y `POST /api/equipo/talento/negocios/{id}/plazo-de-ficha`. `POST /api/negocios` recibe el cargo | `modulos/empleo/servidor/rutas.ts`, `modulos/identidad/servidor/rutas.ts` | RF-TAL-26, RF-TAL-02, RF-TAL-18 |
| M | Los trabajos: `planear_vencimientos_de_ficha` cada hora, en lotes, y `vencer_ficha`, uno por negocio | `modulos/empleo/servidor/trabajos.ts` | RF-TAL-26 |
| N | Los contratos: `AbrirNegocio` v2 (con el cargo), el aviso con por qué está pausado, el aviso público con su insignia, el caso del equipo y los contratos nuevos de la Ficha | `contratos/` de identidad y de empleo | RF-TAL-02, RF-TAL-06, RF-TAL-26 |
| O | Las pantallas: el cargo en `abrir-negocio.tsx`; el plazo en `inicio.tsx`; la página nueva «Mi negocio» (`/negocio`) con los pasos y la subida; el rechazo de publicar en `editar-aviso.tsx` y `avisos.tsx`; la insignia en `trabajos.tsx`; la cola en `equipo.tsx` | `aplicaciones/talento/src/rutas/` | RF-TAL-26, RF-TAL-02, RF-TAL-06 |
| P | Los textos: los cargos, los tres rechazos, los pasos de SUNAT, el plazo, la pausa y la insignia | `paquetes/textos/catalogo/es-PE/talento.json` | RF-TAL-26 |
| Q | El prototipo cambia el correo de un solo uso por la subida y suma el cargo al abrir el negocio; la maqueta suma el cargo, el plazo, la pausa, la subida y la insignia | `prototipos/talento/`, `prototipos/talento-rediseno/` | RF-TAL-26 |
| R | Lo escrito: las tablas, las puertas y las rutas nuevas en las páginas de los dos módulos. La tabla de dependencias de `05-modulos.md` no cambia: empleo ya usa identidad y nucleo | `arquitectura/modulos/empleo.md`, `identidad.md` | RF-TAL-26 |

RF-TAL-05 no cambia su regla: volver sin gastar lo cubren G y H, y su prueba.

## Decisiones

1. **La firma la revisa el servidor, y la base vuelve a comprobar los datos.**
   Respondida por FE.
   - Se decidió: el servidor revisa la firma con `paquetes/firmas`; la base
     vuelve a comprobar el RUC, las 72 horas, el certificado vigente y el
     resumen repetido, para que un error del servidor no anote una prueba que
     no vale.
   - Se descartó: revisarla en la base, porque PostgreSQL y PGlite no revisan
     firmas de PDF; y preguntarle a un validador del Estado, porque no tiene una
     interfaz documentada para sistemas y si se cae nadie puede subir su Ficha.
   - Se rompe si la revisión no cabe en la CPU del motor de Supabase, o si la
     Ficha no trae una firma PAdES. Lo comprueba T1 antes de todo.
2. **Se guarda el resumen, la emisión, la huella del certificado y quién la
   subió; nunca el PDF.**
   - Se decidió: el resumen SHA-256 es único en toda la tabla, para que la
     misma Ficha no se acepte dos veces, ni para el mismo negocio ni para otro.
   - Se descartó: guardar el documento; la especificación lo prohíbe y lleva
     datos de personas (los representantes legales).
   - Se rompe si un día hay que volver a revisar una Ficha ya aceptada. Se pide
     otra.
3. **La pausa por la Ficha es una segunda razón, no un estado nuevo.**
   Respondida por FE.
   - Se decidió: dos columnas de razón y una regla de la base que ata las dos a
     `pausado`. Llega la Ficha y baja solo su razón: si el RUC sigue no habido,
     el aviso sigue pausado.
   - Se descartó: un estado «pausado por la Ficha», que no sirve cuando se dan
     las dos razones a la vez; y deducir la razón al leer, porque RF-TAL-04 no
     reanuda solo aunque el RUC ya haya vuelto.
   - Se rompe si una función, de esta ronda o de otra, cambia la situación sin
     poner su razón. La regla de la base lo frena.
4. **El cargo vive en el alta del negocio, en identidad.** Respondida por FE.
   - Se decidió: `control.alta_de_negocio` guarda el cargo, y empleo solo
     pregunta si firma por el negocio con `identidad.firma_por_el_negocio`.
   - Se descartó: la membresía, que leen los integrantes, cuando el cargo lo ve
     solo el equipo; y guardarlo en empleo, que lo sacaría de la transacción
     que abre el negocio (RF-TAL-02).
   - Se rompe si el sistema de gestión necesita el cargo de cada integrante.
     Entonces se mueve a la membresía con su propia lectura.
5. **Las extensiones son un libro y manda la última.**
   - Se decidió: cada extensión se anexa con su motivo; el plazo vigente es el
     de la última.
   - Se descartó: una columna que se edita, que pierde el motivo anterior.
   - Se rompe si el equipo necesita «quitar» una extensión: eso es otra
     extensión, con la fecha de antes.
6. **Los certificados que se reconocen viven en `nucleo.certificado_reconocido`.**
   - Se decidió: una tabla con su vigencia, que siembra el paquete del país, para
     que la base compruebe que el certificado estaba vigente.
   - Se descartó: constantes en `paquetes/paises/pe`, que la base no ve.
   - Se rompe si SUNAT firma con un certificado que no está en la tabla: la
     Ficha se rechaza («no tiene la firma de SUNAT») hasta que se agrega su fila.
7. **El plazo se calcula, no se guarda.** Vence en la última extensión, o en la
   mayor entre el alta y el inicio de la regla más los días vigentes ese día. Un
   cambio de los 30 días no mueve los plazos que ya corrían.
8. **El vencimiento lo anota un trabajo de fondo.**
   - Se decidió: el trabajo anota el vencimiento y pausa en la misma
     transacción, cada hora; publicar lo revisa al momento.
   - Se descartó: filtrar la lista pública al leerla, que cuesta en cada pedido.
   - Se rompe si no se acepta que un aviso siga a la vista hasta una hora
     después de vencer el plazo.
9. **Extender un plazo vencido devuelve los avisos**, como la Ficha. Respondida
   por FE: el negocio no tuvo la culpa si SUNAT falló.

## Pruebas

Sobre PostgreSQL (Testcontainers), cada una con su código:

- `paquetes/base/pruebas/ficha-ruc.test.ts`:
  - «RF-TAL-26: 30 días, y urgente a los 7»;
  - «RF-TAL-26: el negocio que ya existía cuenta desde el inicio de la regla»;
  - «RF-TAL-26: la Ficha válida del dueño y la del encargado se anotan sin
    guardar el documento»;
  - «RF-TAL-26: el vendedor no sube la Ficha»;
  - «RF-TAL-26: otro RUC, certificado vencido o vieja: no cambia nada»;
  - «RF-TAL-26: la misma Ficha dos veces, en el mismo negocio o en otro»;
  - «RF-TAL-26: extender sin segundo paso; la segunda extensión se anexa; los
    avisos pausados vuelven»;
  - «RF-TAL-26 y RF-TAL-05: vuelven sin gastar publicaciones; el vencido queda
    vencido»;
  - «RF-TAL-26 y RF-TAL-04: el pausado por el RUC sigue pausado»;
  - «RF-TAL-26: con el plazo vencido, publicar, renovar y volver a publicar se
    rechazan»;
  - «RF-TAL-26: el pausado no sale en lo público ni recibe postulaciones; quien
    postuló sigue y el negocio le responde».
- `aplicaciones/servidor/pruebas/carreras/fichas-a-la-vez.test.ts`:
  «RF-TAL-26: dos Fichas a la vez: una anotada y los avisos vuelven una vez».
- `aplicaciones/servidor/pruebas/trabajos.test.ts`: «RF-TAL-26: el trabajo
  repetido pausa una sola vez».
- La ruta: «RF-TAL-26: lo que no es PDF, o pasa del tope, se rechaza sin
  leerlo», con un cuerpo que no termina.
- `paquetes/paises/pe/pruebas/ficha-ruc.test.ts`: una Ficha real, una del Nuevo
  RUS, una alterada en un byte y una de otro RUC.
- La lista pública: «RF-TAL-26: la Ficha no cambia el orden».
- El primer aviso: «RF-TAL-06: el primer aviso de un cargo de apoyo no se
  aprueba sin la Ficha» y «RF-TAL-26: un cargo que firma sigue la cola de
  siempre».
- El alta: «RF-TAL-02: el cargo se anota; sin cargo no abre; el mismo `op_id`
  da el mismo cargo».
- RF-TAL-04: siguen todos sus casos, sin cambios.

## Riesgos

- **La Ficha real todavía no se ha visto.** T1 baja una (la de un negocio
  propio y una del Nuevo RUS) y comprueba desde el motor de Supabase:
  - que trae una firma PAdES, y no solo un código QR;
  - de dónde se lee el RUC: del texto o de un campo de la firma;
  - si la emisión sale de la hora de la firma o de un sello de tiempo;
  - cuánto pesa y cuánta CPU gasta la revisión.

  Si no trae una firma que se pueda revisar, la ronda se detiene y vuelve a
  `/especificar` en modo cambio.
- **Dos subidas a la vez.** Las ordena el candado del negocio, y la regla única
  por negocio frena la segunda.
- **El trabajo de fondo repetido.** `trabajo_id` es único, y el vencimiento es
  único por negocio y plazo.
- **SUNAT cambia su certificado o el formato.** Un certificado nuevo es una fila
  con su vigencia, sin cambiar código. Un formato nuevo falla cerrado («no
  tiene la firma de SUNAT»), y el equipo extiende los plazos mientras se
  corrige. No se consultan listas de revocación.
- **Una Ficha que se filtra** dentro de las 72 horas prueba que alguien tiene el
  documento, no la clave. Se acepta, y la insignia dice que no comprueba quién
  es la persona.
- **Sin internet.** La subida pide conexión; no se encola. Si el servidor no
  responde, nada cambia y la persona lo vuelve a intentar.
- **Una persona sin ayuda.** Mi negocio muestra los pasos de SUNAT con capturas
  en la maqueta, y cada rechazo dice qué hacer.
- **Otras rondas.** R8 vuelve a tocar `publicar_aviso` y `cerrar_aviso`: R14 va
  después de R8 o se pone al día con ella antes de unir. Los códigos de error se
  reservan de una vez.
- **Escala.** Cien mil negocios: el trabajo va en lotes, con índice por la fecha
  del alta. Un segundo país: el tipo de prueba y los certificados son datos.

## Qué no cambia

- La regla y la reanudación de RF-TAL-04.
- El orden de la lista y los cupos.
- Los derechos del plan (RF-TAL-05).
- Aceptar una entrevista sigue pidiendo el aviso a la vista, igual que en la
  pausa por el RUC.
- La tabla de dependencias de `05-modulos.md`.
- No se guardan el DNI, la clave de SUNAT ni la razón social de un RUC 10.

## Skills y revisores

- `base-de-datos`, con el subagente `revisor-de-base`, para A a J.
- `ruta-de-api`, para L.
- `pantalla`, con `design-taste-frontend` y `sistema-de-diseno`, para O y Q.
- `textos`, para P.
- `personalizacion`, para la política, el catálogo de cargos y los datos del
  país (A, I, J).
- `modulo`, para la puerta nueva de identidad que usa empleo.
- `dinero-y-leyes`, para el parámetro legal del país.
- `/revision-adversaria` antes de marcar lista la solicitud de código: trae
  tablas, una migración, permisos (la puerta de identidad para empleo y el
  segundo paso del equipo) y datos personales (el resumen de la Ficha de un
  RUC 10).
