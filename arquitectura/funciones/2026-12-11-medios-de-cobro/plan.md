# Medios de cobro y las cuentas del negocio

Autor: DN
Fecha: 2026-12-11
Aprobó: DN, 2026-12-11

Se construye en `sistema/`, el código que sirve hoy app.coddvisor.com
(decisión de DN del 11-dic-2026). Lo reunió el subagente `arquitecto`
leyendo `sistema/`; las rutas con línea son su evidencia.

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | El módulo `tesoreria`, con su puerta, límites, dominio y datos, y su página | `sistema/modulos/tesoreria/`, `arquitectura/modulos/tesoreria.md`, fila y árbol de `../../bases/05-modulos.md` | RF-CAJ-01 |
| B | El esquema `tesoreria`, el rol de puertas `coddvisor_tesoreria`, los catálogos `tipo_de_cuenta` y `medio_de_fabrica`, las tablas de custodia `cuenta` y `medio_de_cobro`, la versión por negocio `version_de_cobros` y el libro `cambio_de_cobros` | Migración `sistema/base-de-datos/migraciones/…_tesoreria_medios_de_cobro.sql` y `verificador/configuracion.mjs` | RF-CAJ-01, RNF-CFG-02 |
| C | Los medios de fábrica y los tipos de cuenta del Perú (efectivo en la caja y con vuelto; Yape y Plin, cada uno en su billetera; banco y billetera) | Migración `…_paquete_peru_medios_de_cobro.sql` | RNF-CFG-01, RF-CAJ-01 |
| D | El permiso `tesoreria.configurar_cobros`, solo del dueño; la envoltura `identidad.exigir_permiso_de_modulo`; el rol `encargado` como dato | Migración B (filas de `identidad`) | RF-NEG-05, RF-REG-01 |
| E | Las puertas: `sembrar_cobros`, agregar, renombrar, prender, apagar, mover y eliminar un medio; agregar, renombrar, desactivar (con el destino nuevo de sus medios) y activar una cuenta; `ordenar_medios`; `foto_del_medio` | Migración B | RF-CAJ-01, RF-REG-02 |
| F | El dominio puro: `nombreComparable`, las reglas del medio que siempre está, `mediosAlCobrar`, `esperadoEnCaja` y `resumenPorMedio` sobre fotos de cobros, y `destinosDelRegistro` | `sistema/modulos/tesoreria/dominio/` | RF-CAJ-01, RF-REG-02 |
| G | Abrir un negocio siembra sus medios y cuentas en la misma transacción | `sistema/aplicaciones/servicio/abrir.ts` | RF-CAJ-01, RF-REG-02 |
| H | `GET /api/abrir/opciones` suma los medios de fábrica y los tipos; `POST /api/abrir` suma las cuentas y sus destinos | `aplicaciones/servicio/rutas/rutas.ts`, `abrir.ts` | RF-REG-02 |
| I | `GET /api/cobros` (medios, cuentas, versión y si puede cambiar) y `POST /api/cobros` (acción, operación y versión; 409 con el estado nuevo si la versión cambió) | `rutas/rutas.ts`, `aplicaciones/servicio/cobros.ts` | RF-CAJ-01, RF-REG-01, RF-NEG-05 |
| J | El paso «Sus cuentas» del registro y «¿Dónde le cae Yape?» | `aplicaciones/oficina/entrar/abrir.html`, `abrir.js` y `cuentas.js` (puro) | RF-REG-02, RNF-USA-01 |
| K | La página de Ajustes, «Medios de cobro y cuentas», su enlace desde el inicio y el botón «Poner los de fábrica» para un negocio sin medios | `aplicaciones/oficina/ajustes/`, `comun/oficina.js` | RF-CAJ-01, RF-REG-01 |
| L | Los textos, con la ayuda de banco y billetera | `sistema/diseno/textos/es-PE.json`; `CLAVE` y `FAMILIAS` de `oficina/pruebas/paginas.test.ts` | RNF-USA-01 |
| M | VF-07: un nombre de medio de cobro no se escribe en el código | `herramientas/valores-fijos.reglas.mjs`, su prueba y su fila en `../../bases/03-nada-fijo-en-el-codigo.md` | RNF-CFG-01 |
| N | Las pruebas de `sistema/` cuentan en el informe por ola | Un reportero de `node --test` que deja `.resultados/` | RF-CAJ-01 |
| O | El candado «plan antes del código» también cierra `sistema/` | `.claude/hooks/plan-reglas.ts` (`CERRADAS`) y la revisión de GitHub | Constitución, punto 2 |
| P | Las reglas que cambian para construir en `sistema/` | `CLAUDE.md` (reglas de «Dos lugares de trabajo» y 8) | Constitución, punto 12 |

## Decisiones

**Dónde se construye.** Se decidió `sistema/`, porque es lo que sirve hoy
app.coddvisor.com, donde ya está el registro con sus cuatro preguntas (DN).
Se descartó el monorepo nuevo: no tiene todavía aplicación web del sistema, y
la función quedaba sin pantalla hasta que naciera. Se paga rehacerla cuando el
monorepo reemplace a `sistema/`: para que cueste menos, el dominio queda puro
y portátil y el SQL, cerca del de `paquetes/base`. Se rompe si el monorepo
reemplaza a `sistema/` antes de que esta función se use: entonces se rehace
sin haber servido.

**Quién cuida el permiso.** Se decidió que las tablas sean de custodia, que
solo las escriban las puertas de tesorería y que la base revise el permiso con
`identidad.exigir_permiso_de_modulo` (DN). Se descartó revisarlo solo en el
servicio: un error del programa dejaría a un vendedor cambiar dónde cae la
plata. Se rompe si `identidad` pasa a usar a `tesoreria`: se haría un
círculo.

**Cómo nacen en la misma transacción.** Se decidió que el servicio arme todo
en un solo `prestar`: `identidad.abrir_negocio`, `detallar_rubro`,
`portero.abrir_persona` y `tesoreria.sembrar_cobros` (DN). `abrir_negocio` no
se toca: ya está en la base real y cambiar su firma es otra función (BD-14,
precedente en `20261128231000_rubros_con_detalle_y_orden.sql:46-49`). Se
descartó una puerta de identidad que llame a tesorería (haría el círculo) y
sembrar en el primer uso (DN la descartó). Se rompe si una cuenta con su app
de códigos abre con un pase de un solo paso: `abrir_persona` daría CV023. Por
eso la ruta responde «faltan dos pasos» antes de crear nada.

**Historia y dos dueños a la vez.** Se decidió la fila con el estado de hoy,
el libro `cambio_de_cobros` y una versión por negocio, tomada con `for
update` (DN). Cada cobro futuro copia el nombre del medio y su cuenta. Se
descartó una fila por versión: complica los nombres únicos y las claves, y la
copia del cobro ya resuelve lo de antes. Se rompe si la puerta revisa la
versión antes de ver si la operación ya se aplicó: primero el id en el libro,
después la versión.

**Prendido o apagado.** Se decidió `estado` (`activo` o `inactivo`), como
define BD-18, y `eliminado` solo para uno que nunca se usó. Se rompe si un
reporte cuenta los medios y no los cobros.

**El encargado.** Se decidió agregar el rol `encargado` a `identidad.rol`
como dato, con su texto (DN). Se descartó dejar el caso pendiente.

**Los negocios que ya existen.** Se decidió que un administrador los cuente
primero, solo mirando, y que Ajustes ofrezca «Poner los de fábrica» a un
negocio sin medios, con una puerta que se puede repetir (DN). Se descartó una
migración de datos: la seguridad por negocio puede no dejarle ver las filas, y
toca datos reales. Se rompe si un negocio no tiene país en su empresa: el
botón pide el país.

**Los casos que necesitan cobros.** Los casos de RF-CAJ-01 que hablan de
cobrar o cerrar se prueban hoy en el dominio, sobre fotos de cobros, más
`foto_del_medio` en la base. Las pruebas de punta a punta las suman los planes
de RF-VEN-05 y RF-CAJ-02. Se descartó construir ya un libro de cobros:
adelanta otra función.

**Con una sola cuenta anotada**, Yape y Plin caen en ella sin preguntar
(EX-13). **El paso «Sus cuentas» va después del rubro y antes del nombre**,
para que «Crear mi negocio» siga siendo el último botón y el único ámbar.

**El nombre de fábrica de un medio** es una columna del catálogo del país, no
una clave de textos: pasa a ser un dato del dueño, que lo renombra. Los tipos
de cuenta y su ayuda sí van en los textos.

**Los errores de tesorería** usan el rango CV4xx.

## Pruebas

Niveles: D, dominio puro; B, base PGlite con el rol de entrada; R, ruta del
servicio; P, página o su módulo puro. Cada prueba nombra su código.

RF-CAJ-01:

| Caso | Nivel |
|---|---|
| Una tienda nueva tiene efectivo, Yape y Plin prendidos, en ese orden | B, R |
| Yape en la cuenta del dueño: cobrar por Yape no suma al efectivo | D, B |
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
| Yape en «BCP de Rosa» queda en esa cuenta y no suma al efectivo | D, B |
| «bcp de rosa» con «BCP de Rosa» no se guarda | D, B |
| Desactivar «Interbank» con Yape adentro pide antes su destino | B, R, P |
| Saltar las cuentas deja las billeteras «Yape» y «Plin», cada medio en la suya | B, R |
| Renombrar una cuenta usada deja los cobros de antes con su nombre de antes | D, B |
| Dos dueños a la vez: el segundo recibe la versión nueva y nadie pisa al otro | B, R |
| La misma operación dos veces se aplica una vez | B, R |

RF-REG-02: anotar «BCP de Rosa» e «Interbank» deja esas dos, sin número, y se
ven en Ajustes (R, B, P); con cuentas anotadas sale «¿Dónde le cae Yape?»
entre ellas, y las billeteras de fábrica sin usar quedan eliminadas (P, B);
con una sola cuenta no se pregunta (P); repetir el envío no duplica (R); si la
siembra falla, no queda negocio (R).

RF-REG-01: un cambio rige desde ese momento (B); un medio nuevo de fábrica
sale sin tocar las páginas (B, P).

RNF-CFG-01: VF-07 atrapa un nombre de medio en el código; un país sin un
medio que dé vuelto y caiga en la caja no se siembra (B); otro país siembra
los suyos sin tocar el código (B).

RNF-CFG-02: dos fechas, una a cada lado de un renombre: cada foto usa la suya
(B).

RF-NEG-05: el rol `encargado` existe como dato y no tiene
`tesoreria.configurar_cobros` (B).

Las páginas nuevas pasan `paginas.test.ts` (EX-02, EX-10, EX-17 a EX-21). Las
capturas en celular y escritorio, claro y oscuro, se miran antes de mostrar.

## Riesgos

- **Dos personas a la vez.** La versión por negocio: el segundo dueño ve lo
  que cambió y decide de nuevo. Desactivar una cuenta con medios es una sola
  puerta con el destino nuevo: no hay dos pasos que se crucen.
- **Sin internet.** `sistema/` no tiene caja sin red. La regla queda en el
  dominio: un cobro se aplica con su foto, aunque el medio hoy esté apagado o
  eliminado; si llega por un medio eliminado, se acepta y se marca usado. El
  contrato de la caja con el medio es otra función.
- **El servicio viejo entre la migración y el despliegue.** Solo se agrega y
  `abrir_negocio` no cambia: el servicio viejo sigue abriendo negocios, sin
  medios. «Poner los de fábrica» los cubre.
- **Una persona sin ayuda.** «Saltar» siempre está. La ayuda dice la
  diferencia entre banco y billetera. Cada rechazo dice qué pasó y qué hacer
  (EX-04).
- **Datos personales.** El nombre de una cuenta puede llevar el de una
  persona («BCP de Rosa»): va marcado `[personal]`, con estadísticas en cero
  en la columna y sus índices (BD-13, BD-17).
- **Cien mil negocios y un segundo país.** Unas diez filas por negocio, con
  índices que empiezan por `tenant_id`. Otro país es un archivo
  `paquete_xx_medios_de_cobro.sql`.
- **Trabajo que se rehace.** Ver «Dónde se construye».

## Qué no cambia

- `identidad.abrir_negocio`, `detallar_rubro` y el portero.
- El contrato de la caja `vender-v1` y la pantalla de cobrar (RF-VEN-05).
- RF-VEN-06: sus dos datos se guardan, pero no se muestran.
- No se pide número de cuenta, CCI ni titular.
- El repartidor de app.coddvisor.com.
- El monorepo nuevo: solo cambian los documentos compartidos (05, 03 y
  `CLAUDE.md`) y el candado de `.claude/`.
- El negocio que abre Talento: no pasa por `sistema/`; cuando Talento abra
  negocios que vendan, ese camino siembra igual.

## Reglas que cambian en esta solicitud

Las aprueba un administrador, a la vista (`../../bases/06-antes-de-unir.md`):

1. `CLAUDE.md`: «`sistema/` sigue igual» pasa a «`sistema/` recibe las
   funciones que sirven hoy a app.coddvisor.com, con su plan en
   `arquitectura/funciones/`, y cada plan dice cómo pasará al monorepo».
2. `CLAUDE.md`, regla 8: las skills y los subagentes «solo para el monorepo
   nuevo» guían también en `sistema/` donde no contradigan sus reglas.
3. `.claude/hooks/plan-reglas.ts` y la revisión de GitHub: el candado cierra
   `sistema/aplicaciones/`, `sistema/modulos/`, `sistema/paquetes/` y
   `sistema/base-de-datos/migraciones/`.
4. `05-modulos.md`: `tesoreria` usa a nucleo e identidad (terceros y
   contabilidad, cuando existan), y entra al árbol de lo que existe.
5. El verificador de la base suma el rol `coddvisor_tesoreria` (BD-05).
6. `03-nada-fijo-en-el-codigo.md`: VF-07.
7. RF-CAJ-01 pasa entero a la ola 0 (ya escrito en la especificación).

## Skills y revisores

- Skills: `modulo`, `base-de-datos`, `personalizacion`, `ruta-de-api`,
  `pantalla`, `sistema-de-diseno` con `design-taste-frontend` (el interruptor
  y la fila con acciones), `textos` y `sin-conexion` (el caso sin red).
- Pide `/revision-adversaria`: toca plata, permisos, tablas, migraciones y un
  dato personal.
- Revisores: `revisor-de-base`, `revisor-concurrencia`,
  `revisor-estados-imposibles`, `revisor-privacidad`, `revisor-de-pantallas`,
  `revisor-reglas-del-proyecto` y `verificador`.
