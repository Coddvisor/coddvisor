# Plan al registrarse, medios de cobro y módulos que se apagan

Autor: DN
Fecha: 2026-12-11
Aprobó: DN, 2026-12-11

Se construye en `sistema/`, el código que sirve hoy app.coddvisor.com
(decisión de DN del 11-dic-2026), con las opciones de la maqueta. Nace el
módulo de tesorería solo con sus medios de cobro, y todo módulo se puede
apagar por negocio. Lo reunió el subagente `arquitecto` leyendo `sistema/`.

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | Los planes como datos: `configuracion.plan` (cada plan con su situación, `disponible` o `proximamente`; hoy solo el Básico, disponible), `configuracion.situacion_del_plan` (qué situaciones tributarias trae cada plan y si están disponibles: en el Básico, «sin RUC» disponible; Nuevo RUS y con RUC, próximamente) y `configuracion.plan_del_negocio` (con su fecha) | Migración `sistema/base-de-datos/migraciones/…_configuracion_planes_y_modulos.sql` y su paquete del Perú | RF-PLA-01, RF-PLA-03, RNF-CFG-01 |
| B | Los módulos como datos: `configuracion.modulo` (código y si se puede apagar), `configuracion.modulo_de_fabrica` (cuáles trae encendidos cada plan, con su fecha) y `configuracion.modulo_del_negocio` (encendido o apagado, con su fecha) | Migración A | RF-REG-03, RNF-CFG-02 |
| C | El módulo `tesoreria`, solo con sus medios de cobro, y su página | `sistema/modulos/tesoreria/`, `arquitectura/modulos/tesoreria.md`, fila y árbol de `../../bases/05-modulos.md` | RF-CAJ-01 |
| D | El esquema `tesoreria`, su rol de puertas `coddvisor_tesoreria`, el catálogo `medio_de_fabrica` (por país y plan: nombre, orden, dónde cae, si da vuelto, si siempre está, los dos datos de la ola 6, desde cuándo), los medios de cada negocio `medio_de_cobro` (custodia), la versión por negocio `version_de_cobros` y el libro `cambio_de_cobros` | Migración `…_tesoreria_medios_de_cobro.sql`, `…_paquete_peru_medios_de_cobro.sql` y `verificador/configuracion.mjs` | RF-CAJ-01, RNF-CFG-01, RNF-CFG-02 |
| E | Los permisos `tesoreria.medios_de_cobro` y `configuracion.modulos`, solo del dueño, y el rol `encargado` como dato | Migraciones A y D (filas de `identidad`) | RF-NEG-05, RF-REG-01 |
| F | Las puertas de tesorería: sembrar, agregar, renombrar, prender, apagar, mover, eliminar y ordenar medios, y `foto_del_medio`. Revisan el permiso con `identidad.exigir_permiso_de_modulo` | Migración D | RF-CAJ-01 |
| G | Las puertas de módulos: `configuracion.poner_plan_y_modulos` (al abrir) y `configuracion.encender_modulo`, que solo ejecuta `coddvisor_identidad`, detrás de `identidad.encender_modulo`, que revisa el permiso | Migración A | RF-REG-03, RF-PLA-01 |
| H | El dominio puro: `nombreComparable`, las reglas del medio que siempre está, `mediosAlCobrar`, `esperadoEnCaja` y `resumenPorMedio` sobre fotos de cobros, y `modulosVisibles` | `sistema/modulos/tesoreria/dominio/`, `sistema/modulos/configuracion/dominio/` | RF-CAJ-01, RF-REG-03 |
| I | Abrir un negocio con el plan y la situación que eligió, si están disponibles, y ponerle sus módulos y sus medios en la misma transacción. `GET /api/abrir/opciones` suma los planes y sus situaciones, con su disponibilidad; `POST /api/abrir` suma el plan | `sistema/aplicaciones/servicio/abrir.ts`, `rutas/rutas.ts` | RF-PLA-03, RF-CAJ-01, RF-REG-03 |
| I2 | El registro empieza por «Su plan»: los planes, con los que no están disponibles deshabilitados y «Próximamente»; dentro del Básico, la pregunta del RUC muestra Nuevo RUS y con RUC deshabilitados. Lo que se puede elegir sale del dato | `aplicaciones/oficina/entrar/abrir.html`, `abrir.js` y `planes.js` (puro) | RF-PLA-03, RNF-USA-01 |
| J | `GET /api/cobros` y `POST /api/cobros` (acción, operación y versión; 409 con el estado nuevo); `GET /api/modulos` y `POST /api/modulos` | `rutas/rutas.ts`, `aplicaciones/servicio/cobros.ts`, `modulos.ts` | RF-CAJ-01, RF-REG-03, RF-NEG-05 |
| K | Ajustes: «Medios de cobro», como en la maqueta, con «Poner los de fábrica» para un negocio sin medios; y «Módulos», con un interruptor por módulo. El menú y el inicio esconden lo apagado | `aplicaciones/oficina/ajustes/`, `comun/oficina.js`, un interruptor y la fila con acciones en `oficina.css` | RF-CAJ-01, RF-REG-01, RF-REG-03 |
| L | Los textos | `sistema/diseno/textos/es-PE.json`; `CLAVE` y `FAMILIAS` de `oficina/pruebas/paginas.test.ts` | RNF-USA-01 |
| M | VF-07: un nombre de medio de cobro o de módulo no se escribe en una condición del código | `herramientas/valores-fijos.reglas.mjs`, su prueba y su fila en `../../bases/03-nada-fijo-en-el-codigo.md` | RNF-CFG-01 |
| N | Las pruebas de `sistema/` cuentan en el informe por ola | Un reportero de `node --test` que deja `.resultados/` | RF-CAJ-01, RF-REG-03 |
| O | El candado «plan antes del código» también cierra `sistema/` | `.claude/hooks/plan-reglas.ts` (`CERRADAS`) y la revisión de GitHub | Constitución, punto 2 |
| P | Las reglas que cambian para construir en `sistema/` | `CLAUDE.md` | Constitución, punto 12 |

## Decisiones

**Dónde se construye.** Se decidió `sistema/`, porque es lo que sirve hoy
app.coddvisor.com (DN). Se descartó el monorepo nuevo: no tiene todavía
aplicación web del sistema. Se paga rehacerla cuando el monorepo reemplace a
`sistema/`: para que cueste menos, el dominio queda puro y portátil. Se rompe
si el monorepo reemplaza a `sistema/` antes de que esta función se use.

**Nace tesorería, solo con sus medios.** Se decidió que los medios sean de
`tesoreria`, como dice `05-modulos.md` («caja, bancos, billeteras, cobros y
pagos»), y que el módulo nazca pequeño (DN). Se descartó ponerlos en
`configuracion`: habría que mudarlos al llegar la caja y los cobros. Se rompe
si `identidad` pasa a usar a `tesoreria`: tesorería usa a identidad para los
permisos, y se haría un círculo. La fila de 05 queda: usa a nucleo, identidad
y configuracion (el plan del negocio); terceros y contabilidad, cuando
existan.

**Todo módulo se puede apagar, y lo cuida un dato.** Se decidió un mecanismo
general en `configuracion` (DN): qué módulos existen, cuáles se pueden apagar,
cuáles trae encendidos cada plan y cuáles tiene encendidos cada negocio, con
fecha. Lo apagado no aparece en ningún menú ni pantalla, sin candados.
Apagar no detiene lo que otros necesitan: con tesorería apagada se sigue
cobrando con los medios (DN). Se descartó un interruptor solo para tesorería:
el siguiente módulo haría el suyo. Se rompe si una pantalla pregunta por el
nombre de un módulo en vez de leer `modulosVisibles`: VF-07 lo atrapa.

**Quién cuida el permiso.** La base (DN). Las puertas de tesorería revisan
`tesoreria.medios_de_cobro` con `identidad.exigir_permiso_de_modulo`. Como
`identidad` ya usa a `configuracion`, `configuracion` no puede revisar
permisos: sus puertas de módulos las ejecuta solo `coddvisor_identidad`,
detrás de `identidad.encender_modulo`, el mismo camino que ya usa el rubro
(`configuracion.anotar_rubro`). Se descartó revisarlo solo en el servicio: un
error del programa dejaría a un vendedor cambiar dónde cae la plata.

**Los planes, y elegirlos al registrarse.** Se crea el plan mínimo como dato
(DN): cada plan con su situación (`disponible` o `proximamente`), las
situaciones tributarias que trae cada plan con la suya, y el plan de cada
negocio con su fecha. Al registrarse, el dueño elige el plan y, dentro, su
situación; lo deshabilitado se ve, pero no se elige (RF-PLA-03). Hoy solo el
Básico sin RUC está disponible. La base revisa la disponibilidad al abrir:
un pedido con algo deshabilitado no abre el negocio. Habilitar algo es una
migración con su fecha, sin tocar el programa. Los planes que no son el
Básico todavía no tienen nombre: se ven cuando la fundadora los agregue al
catálogo como `proximamente`. Cambiar de régimen después no cambia el plan
(RF-PLA-01). Se descartó colgar los medios del régimen. Se rompe si la
página deja elegir algo deshabilitado: la base lo rechaza igual. Los medios de
fábrica guardan el código del plan sin clave foránea a `configuracion`, como
pide 05 («una clave foránea a otro módulo solo apunta al núcleo»).

**Cómo nacen en la misma transacción.** El servicio arma todo en un solo
`prestar`: `identidad.abrir_negocio`, `detallar_rubro`,
`portero.abrir_persona`, `configuracion.poner_plan_y_modulos` (por la puerta
de identidad) y `tesoreria.sembrar_medios`. `abrir_negocio` no se toca: ya
está en la base real y cambiar su firma es otra función (BD-14). Se descartó
sembrar en el primer uso (DN). Se rompe si una cuenta con su app de códigos
abre con un pase de un solo paso: `abrir_persona` daría CV023, así que la
ruta responde «faltan dos pasos» antes de crear nada. Si una parte falla, no
queda negocio.

**Historia y dos dueños a la vez.** La fila con el estado de hoy, el libro
`cambio_de_cobros` y una versión por negocio, tomada con `for update` (DN).
Cada cobro futuro copia el nombre del medio y dónde cae. Primero se mira si la
operación ya se aplicó, después la versión.

**Cambiar lo de fábrica de un plan** (sus medios o sus módulos) es una
migración que agrega filas con su `vigente_desde`: lo aprueba un
administrador y rige para los negocios que se abren después. Sin pantalla.

**Prendido o apagado** de un medio va en `estado` (`activo` o `inactivo`),
como define BD-18, y `eliminado` solo para uno que nunca se usó. Un módulo
encendido o apagado no es `estado`: es una regla con fecha.

**El encargado** nace como rol de dato en `identidad.rol`, con su texto (DN).

**Los negocios que ya existen** no tienen plan, módulos ni medios. Un
administrador los cuenta primero, solo mirando. Sin plan, se leen los de
fábrica del Básico sin RUC, y Ajustes ofrece «Poner los de fábrica», con una
puerta que se puede repetir (DN).

**Los casos que necesitan cobros** se prueban hoy en el dominio, sobre fotos
de cobros, más `foto_del_medio` en la base. Las pruebas de punta a punta las
suman los planes de RF-VEN-05 y RF-CAJ-02.

**Los errores** de tesorería usan el rango CV4xx.

## Pruebas

Niveles: D, dominio puro; B, base PGlite con el rol de entrada; R, ruta del
servicio; P, página o su módulo puro. Cada prueba nombra su código.

RF-CAJ-01:

| Caso | Nivel |
|---|---|
| Una tienda nueva tiene efectivo, Yape y Plin prendidos, en ese orden | B, R |
| Yape en una cuenta: cobrar por Yape no suma al efectivo | D, B |
| «Vales» en la caja: S/ 30 suben S/ 30 lo esperado | D, B |
| Plin apagado deja de salir al cobrar; las ventas de antes lo nombran | D, B |
| Plin apagado con S/ 30 cobrados: el cierre muestra Plin con S/ 30 | D |
| Plin prendido de nuevo vuelve a su lugar | B |
| El efectivo no se apaga, no se elimina ni cambia de destino | B, P |
| «Contado», el efectivo renombrado, sigue sin apagarse | B |
| Cambiar Yape a la caja no cambia un cierre ya hecho | D, B |
| Renombrar a «Plin del negocio» deja las ventas de antes con «Plin» | D, B |
| «yape» con Yape no se guarda | D, B, R |
| Eliminar Plin usado ofrece apagarlo | B, R, P |
| Yape primero sale primero | D, B |
| Plin apagado mientras otra caja cobra sin red: la venta queda con Plin | D |
| El encargado ve los medios pero no los cambia (también el vendedor y el contador) | B, R, P |
| «Transferencia» agregada al plan del RUC: el negocio nuevo nace con ella, los de antes no | B |
| Dos dueños a la vez: el segundo recibe la versión nueva y nadie pisa al otro | B, R |
| La misma operación dos veces se aplica una vez | B, R |
| Si la siembra falla, no queda negocio | R |

RF-REG-03:

| Caso | Nivel |
|---|---|
| Un negocio nuevo de un plan gratuito tiene tesorería encendida y ve sus medios | B, R, P |
| Apagar tesorería la saca de todo menú y pantalla, y se sigue vendiendo con efectivo, Yape y Plin | D, B, P |
| Encenderla de nuevo muestra los medios tal como estaban | B |
| Un módulo que no se puede apagar no ofrece el interruptor | B, P |
| Cambiar los módulos de fábrica de un plan cambia los negocios nuevos y no los de antes | B |
| El encargado y el vendedor no ven ni pueden usar el interruptor | B, R, P |

RF-REG-01: un cambio rige desde ese momento (B); un medio nuevo de fábrica
sale sin tocar las páginas (B, P).

RNF-CFG-01: VF-07 atrapa un nombre de medio o de módulo en una condición del
código; un plan sin un medio que dé vuelto y caiga en la caja no se guarda
(B); otro país siembra los suyos sin tocar el código (B).

RNF-CFG-02: dos fechas, una a cada lado de un renombre o de apagar un módulo:
cada una usa la suya (B).

RF-PLA-01: un negocio del Básico sin RUC que cambia su régimen sigue en el
Básico (B).

RF-PLA-03:

| Caso | Nivel |
|---|---|
| El Básico se puede elegir y los demás planes salen deshabilitados, con «Próximamente» | R, P |
| Dentro del Básico, «sin RUC» se elige; Nuevo RUS y con RUC salen deshabilitados | R, P |
| Un pedido con un plan o una situación deshabilitados no abre el negocio | B, R |
| Habilitar Nuevo RUS en el Básico lo deja elegir en el registro siguiente | B, R |

RF-NEG-05: el rol `encargado` existe como dato y no tiene
`tesoreria.medios_de_cobro` ni `configuracion.modulos` (B).

Las páginas nuevas pasan `paginas.test.ts` (EX-02, EX-10, EX-17 a EX-21). Las
capturas en celular y escritorio, claro y oscuro, se miran antes de mostrar.

## Riesgos

- **Dos personas a la vez.** La versión por negocio: el segundo dueño ve lo
  que cambió y decide de nuevo. Apagar un módulo mientras otro dueño cambia
  sus medios: el cambio de medios se guarda igual, y se ve al encenderlo.
- **Sin internet.** `sistema/` no tiene caja sin red. La regla queda en el
  dominio: un cobro se aplica con su foto, aunque el medio hoy esté apagado o
  eliminado, o tesorería esté apagada.
- **El servicio viejo entre la migración y el despliegue.** Solo se agrega y
  `abrir_negocio` no cambia: el servicio viejo sigue abriendo negocios, sin
  plan ni medios. «Poner los de fábrica» y la lectura del Básico sin RUC los
  cubren.
- **Una persona sin ayuda.** Cada rechazo dice qué pasó y qué hacer (EX-04).
  Apagar tesorería avisa que se sigue cobrando igual. El efectivo no muestra
  botones que no puede usar.
- **Cien mil negocios y un segundo país.** Unas quince filas por negocio, con
  índices que empiezan por `tenant_id`. Otro país es un archivo
  `paquete_xx_…sql` con sus planes, sus módulos y sus medios.
- **Trabajo que se rehace.** Ver «Dónde se construye».

## Qué no cambia

- `identidad.abrir_negocio`, `detallar_rubro` y el portero. El registro suma
  «Su plan» al inicio y deshabilita en la pregunta del RUC lo que el plan no
  tiene disponible; el rubro y el nombre siguen igual.
- El contrato de la caja `vender-v1` y la pantalla de cobrar (RF-VEN-05).
- RF-VEN-06: sus dos datos se guardan, pero no se muestran.
- No hay cuentas con nombre ni datos bancarios: lo demás de tesorería llega
  después.
- El repartidor de app.coddvisor.com.
- El monorepo nuevo: solo cambian los documentos compartidos (03, 05 y
  `CLAUDE.md`) y el candado de `.claude/`.

## Reglas que cambian

Las aprueba un administrador, a la vista (`../../bases/06-antes-de-unir.md`).
La 1, la 2 y la 7 van en la solicitud del plan; la 3, sola, en la primera
solicitud de código (una solicitud que toca el candado no lleva código); la 4,
la 5 y la 6, con el código que las hace cumplir (`tareas.md`):

1. `CLAUDE.md`: «`sistema/` sigue igual» pasa a «`sistema/` recibe las
   funciones que sirven hoy a app.coddvisor.com, con su plan en
   `arquitectura/funciones/`, y cada plan dice cómo pasará al monorepo».
2. `CLAUDE.md`, regla 8: las skills y los subagentes «solo para el monorepo
   nuevo» guían también en `sistema/` donde no contradigan sus reglas.
3. `.claude/hooks/plan-reglas.ts` y la revisión de GitHub: el candado cierra
   `sistema/aplicaciones/`, `sistema/modulos/`, `sistema/paquetes/` y
   `sistema/base-de-datos/migraciones/`.
4. `05-modulos.md`: `tesoreria` usa a nucleo, identidad y configuracion
   (terceros y contabilidad, cuando existan), y entra al árbol de lo que
   existe.
5. El verificador de la base suma el rol `coddvisor_tesoreria` (BD-05).
6. `03-nada-fijo-en-el-codigo.md`: VF-07.
7. RF-CAJ-01 pasa entero a la ola 0, y RF-REG-03 y RF-PLA-03 entran nuevos a
   la ola 0: recalculan su estimación.

## Skills y revisores

- Skills: `modulo`, `base-de-datos`, `personalizacion`, `ruta-de-api`,
  `pantalla`, `sistema-de-diseno` con `design-taste-frontend` (el interruptor
  y la fila con acciones), `textos` y `sin-conexion` (el caso sin red).
- Pide `/revision-adversaria`: toca plata, permisos, tablas y migraciones.
- Revisores: `revisor-de-base`, `revisor-concurrencia`,
  `revisor-estados-imposibles`, `revisor-de-pantallas`,
  `revisor-reglas-del-proyecto` y `verificador`.
