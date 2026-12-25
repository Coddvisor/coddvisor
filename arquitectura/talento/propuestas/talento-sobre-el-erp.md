# Talento sobre los cimientos del ERP

Estado: **propuesta para decisión del fundador**. Fecha: 30-nov-2026.
Responde al pedido de construir la bolsa de empleo tomando como base lo que se
quiere hacer para el ERP. No es código, migración ni contratación. Antes de
construir hay que aprobarla y escribir la página del módulo `empleo`
([05-modulos.md](../../bases/05-modulos.md), «Cuándo nace un módulo nuevo»).

Se leyó el documento «Requerimientos de Coddvisor» (ocho pestañas, leído el
30-nov-2026) y `main` en `8cf5291`. El documento tiene fecha de 25-nov y el
repositorio avanzó después: donde chocan, se anota.

## En una frase

**Talento es el segundo producto sobre los mismos cimientos, no un sistema
aparte.** Casi todo lo que necesita (cuentas, negocios, aislamiento, planes,
rubros, datos personales, país) ya está decidido o construido para el ERP. Lo
que Talento agrega es poco y se construye en un solo módulo, `empleo`.

## Lo que Talento toma del ERP

| Talento necesita | Lo del ERP que lo cubre | Estado | Qué agrega Talento |
|---|---|---|---|
| **Entrar con Google** (negocio y persona) | R-01, cuentas de `control.cuenta` | Decidido y construido | Nada |
| **Un negocio que publica** | R-04, empresa con sede, y `identidad.abrir_negocio` | Construido | Que publicar abre un negocio, como ya dice `talento.md` |
| **Quién del negocio revisa postulantes** | R-05, roles (dueño, encargado, vendedor, contador) y membresía | Construido | En la primera versión sirve «encargado». Roles a medida (R-06) es de la ola 3: Talento no lo espera |
| **Un negocio no ve datos de otro** | N-15, el portero y la seguridad por fila | Mecanismo unido; falta probarlo en proyecto real y detrás del repartidor | Cada tabla de `empleo` declara su clase |
| **Verificar que el negocio es real** | R-07 y R-08: el ERP ya pide RUC y régimen y los comprueba; `sistema/paquetes/pe/ruc.ts` | Decidido; el comprobador existe | **Una sola verificación sirve a los dos productos.** El negocio que ya abrió su ERP llega verificado; el que empieza en Talento verifica una vez y el ERP lo hereda |
| **Planes y publicaciones** | R-09, R-53 y R-54: el plan es un dato, los derechos son datos y el programa nunca pregunta por el nombre del plan | Decidido | «Publicaciones al mes» pasa a ser un **derecho** del plan, no un número en el código. Las 10 publicaciones extra del ERP son un derecho más |
| **Rubro del negocio, con «Otro»** | `configuracion.rubro`, su orden por país y `detalle_del_rubro` (lo que se escribe al elegir «Otro») | Construido | **Talento no lleva su propia lista de rubros.** El prototipo tiene 16 en `datos.js`: pasan al catálogo único |
| **Dinero exacto** (pagos, subvención, planes) | `nucleo.importe`, cuatro decimales con su moneda | Construido | Nada |
| **El mínimo legal, feriados, distritos** | El paquete del país (`sistema/paquetes/pe`): parámetros con vigencia | Construido el esqueleto | Los parámetros de empleo van al paquete, con fecha. El sueldo mínimo sube en 2027: es un dato con vigencia, no una cifra en el código |
| **Datos personales** | N-18, N-21, N-22, R-57, R-58 y el aviso de privacidad ya publicado | Decidido, en parte propuesto | Ver «Dónde chocan» |
| **Android modesto, iPhone y computadora, instalable desde un enlace** | R-55 | Decidido, ola 1 | Talento tiene su propia app nativa, con los mismos cimientos que la del ERP (`talento.md`, «Lo que se propone el 15 de diciembre de 2026»). Se propuso el 15-dic-2026 y la fundadora ya la aprobó; lo confirmó DR el 23-dic-2026. Antes decía que Talento usaba el mismo envoltorio instalable y que la app nativa estaba «a aprobar por la fundadora» |
| **Nada de inteligencia artificial al comienzo** | R-59 | Decidido | Coincide: no hay puntaje ni orden automático, y la cola de sugerencias es de reglas |

Lo que Talento **no** toma: caja sin conexión (R-56), ventas, comprobantes,
stock ni contabilidad.

## Lo que Talento aporta de nuevo

Un módulo, `empleo`, con las tablas que ya están en `talento.md` y las de las
propuestas posteriores, cada una en la clase que le toca
([02-base-de-datos.md](../../bases/02-base-de-datos.md)):

- `negocio`: el aviso y sus opciones.
- `custodia`: la verificación del negocio, la postulación y la relación laboral
  (las mueve solo una puerta).
- `comun`: lo que se ve sin entrar (el aviso publicado y las opiniones).
- `control`: lo que es de la persona y puede pedir que se olvide (mensajes,
  valoraciones, avisos).
- `libro`: solo lo que nunca se borra (reportes, pagos).

## Dónde chocan, y cómo se resuelve

1. **La persona que busca trabajo no es miembro de ningún negocio.** El ERP
   pensó la cuenta como un permiso para entrar a un negocio (`identidad.membresia`).
   Un postulante no tiene negocio. Su cuenta vive en el plano de control, y su
   perfil necesita una clase propia o la clase `comun` con dueño. Es la fila
   «por decidir» de `talento.md` y **es la decisión más grande que falta**. La
   resuelve la página del módulo, junto con D26.
2. **N-18: «ningún dato de una persona dentro de un registro que no se edita».**
   Los libros solo se anexan, y un mensaje de chat o una valoración son datos
   personales. Por eso esos dos van como `control`, no como `libro`, y **la
   «copia de lo que la persona envió» de la postulación** (propuesta de seguridad
   técnica) tiene que guardarse en una tabla que se pueda anonimizar, no en un
   libro.
3. **R-57: entregar todos los datos 30 días al que se va.** Talento lo cumple
   con una exportación del perfil de la persona y de las postulaciones del
   negocio. Se suma a la lista de lo que `empleo` debe poder exportar.
4. **N-22: lista de toda empresa que recibe datos.** El proveedor de correo
   para los avisos entra a esa lista **antes** del primer dato, en el mismo
   cambio que lo conecta. Si algún día se contrata un servicio de mapas, igual.
5. **Los rubros.** El ERP ofrece trece rubros pensados para tiendas. Una bolsa
   de trabajo necesita rubros más amplios (cocina, reparto, construcción). Se
   resuelve con el mismo catálogo y su orden por país, **sumando rubros**, no con
   otra lista. Es una decisión de catálogo, no de código.
6. **Dónde viven las tablas.** El documento deja abierto si el sitio y el sistema
   comparten base. Para Talento se propone el esquema `empleo` **dentro de la base
   del sistema**, con una copia de lectura para el público (el aviso publicado),
   como hizo la comunidad. No se crea otro proyecto de base de datos: cada uno es
   un gasto que decide el fundador.

## En qué orden, y qué no puede esperar

El plan del ERP **ya está pasado de carga**: unas 281 jornadas marcadas y 80
comprometibles hasta el 31-ene. Talento no debe quitarle lo que necesita la ola
0, que es de lo que Talento depende. Por eso:

| Etapa | Qué se hace | Depende de |
|---|---|---|
| **A. Ahora, sin base de datos** | Pasar las reglas del prototipo a código puro con pruebas: mínimo legal, zona del mapa, cierre de la relación y doble ciego, cambio de local, sugerencias. Es lo que hizo la entrega 1 con el dinero | Nada. Corre con `npm run verificar` |
| **B. Después de la ola 0** | La página del módulo `empleo`, sus migraciones, sus puertas y sus pruebas | La ola 0 pasada: dos negocios de prueba que no se ven entre sí y la restauración ensayada. Y el migrador (entrega 4) |
| **C. El sitio de Talento** | Páginas públicas armadas en el borde, privadas como archivos fijos | La etapa B y el aviso de privacidad de Talento |
| **D. Personas reales** | Un piloto con cinco negocios y cinco personas | La lectura del abogado y el titular completo (razón social, RUC, domicilio) |

La etapa A es lo único que se puede hacer ya sin competir con el ERP, y es
también la que más baja el riesgo: lo que hoy vive en `almacen.js` es la mejor
especificación ejecutable de las reglas.

## Lo que el ERP gana con esto

- **Un solo registro del negocio.** La verificación, el RUC y el rubro se piden
  una vez.
- **Un motivo para abrir el ERP** que no es vender: contratar. Así lo planteó
  `talento.md` y esta propuesta lo apoya en las tablas, no solo en el texto.
- **El plan de Talento comparte el mecanismo de planes.** Cuando se decidan los
  precios del ERP, Talento ya tiene dónde colgarse.

## Lo que le pido decidir

1. **¿Talento nace como el módulo `empleo` dentro del sistema, sobre los
   cimientos del ERP?** Recomendación: sí. La alternativa, un sistema aparte,
   duplicaría cuentas, verificación, planes y datos personales.
2. **¿Se empieza por la etapa A (código puro con pruebas) mientras la ola 0 sigue
   su curso?** Recomendación: sí. No toca la base ni la capacidad que necesita el
   ERP.
3. **¿Los rubros de Talento amplían el catálogo único del ERP?** Recomendación:
   sí.
4. **¿La persona que busca trabajo tiene su propia clase de tabla, o se reutiliza
   `comun`?** Recomendación: dejarlo para la página del módulo, con D26 delante.
5. **¿Talento entra antes o después de la ola 1 del ERP?** El plan escrito no lo
   dice. Recomendación: **después**, y solo la etapa A antes. Si Talento le
   quita jornadas a la ola 1, se retrasa lo único que da ingresos hoy.
