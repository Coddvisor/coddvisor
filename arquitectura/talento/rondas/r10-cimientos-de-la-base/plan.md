# R10 Los cimientos de la base, antes de migrar: el plan

Autor: FE
Fecha: 2026-12-09
Aprobó: FE, 2026-12-09

La especificación: `especificacion.md`, en esta carpeta. Lo que decidió la
fundadora al aclararla y al planearla: `../../propuestas/talento.md`, «los
cimientos de la base (R10)». Cada dato lleva cómo se sabe: **[código]**,
leído en el repositorio; **[medido]**, corrido sobre la base migrada de
prueba, en PGlite 0.4.6 o en la imagen de Supabase 17.12.0.005;
**[proveedor]**, de la documentación de PostgreSQL o de Supabase, que se
confirma al construir; **[estimado]**, una cuenta propia.

(Cambio del 20-dic-2026, papel al día) Las pruebas de RF-TAL-21 y RF-TAL-22 se
escribieron en otra carpeta y con otro nombre que los que decía este plan: son
`aplicaciones/servidor/pruebas/nada-automatico.test.ts` y
`aplicaciones/servidor/pruebas/no-se-cobra.test.ts`. La fila T de «Lo que se
construye» y las dos filas de «Pruebas» dicen ya los nombres reales. Nada del
código cambia.

Lo que encontró el recorrido del código antes de planear:

1. **Hay 78 funciones `security definer`** (las puertas), todas del rol que
   migra: empleo 41, identidad 25, nucleo 8 y portero 4 [medido]. En las
   pruebas, ese rol (`prueba_migrador`, `paquetes/base/pruebas/apoyo.ts:55`)
   no se salta la seguridad por fila, y las tablas la tienen forzada: por eso
   hoy las puertas la respetan en las pruebas. En la base real migra el
   `postgres` de Supabase, que sí se la salta. PostgreSQL mira ese permiso
   contra el dueño de la función, no contra quien la llama [proveedor]. Esa
   es la única distancia entre la prueba y la base real.
2. **La seguridad por fila cubre 22 tablas**, las de clase raíz, negocio,
   libro, custodia y persona (`nucleo.preparar_tabla`,
   `20261209090000_clase_persona.sql:175`) [código]. No cubre las 43 de
   control, comunes y catálogos. Tampoco las de persona mientras una de sus
   13 puertas abre la puerta firmada [medido]. Ahí la única red es la prueba
   de salida (`paquetes/base/pruebas/salida-aislamiento.test.ts`). Por eso la
   promesa de la especificación se corrigió al planear.
3. **16 claves foráneas salen de control hacia tablas que no son de control**
   [medido]. Seis delatan un reporte (decisión 6), tres se quedan con su razón
   y siete apuntan a `nucleo.tenant`, la raíz.
4. **La lista pública no tiene tope por fecha**
   (`modulos/empleo/servidor/rutas.ts:346`). Filtra `vence_en > now()` sobre
   el índice `aviso_publicado_lista`, y lo vencido sigue `visible` en la
   tabla [código]. La primera página es rápida; una página que no se llena
   (la última, o un filtro poco común) lee hasta el final del índice.
5. **El vaciado relee toda la historia** (`20261212090000_integrantes.sql`,
   fase 1 de `anonimizar_vencidos`): cada vuelta lee todo aviso terminado
   antes del plazo de 730 días y busca sus postulaciones sin vaciar
   [código]. En el año 3 son unos 1,2 millones de avisos por vuelta; en el
   año 10, unos 9,6 millones [estimado].
6. **Volver a publicar reusa la cara pública**: `publicar_aviso` pone
   `publicado_en` y `vence_en` juntos y hace upsert sobre el mismo id
   (`20261213090000_minimo_con_dias_por_semana.sql:148`) [código].
7. **`configuracion.derecho_del_negocio` ya elige el tramo que contiene el
   día** (`20261208090000_parametros_y_configuracion.sql:167`). Lo único que
   falta es impedir que dos tramos se crucen: hoy solo se impide que haya dos
   abiertos (`plan_del_negocio_uno_abierto`) [código].
8. **Nada impide que dos negocios usen el mismo RUC** (`nucleo.empresa`,
   `20261207130000_cuentas_y_negocio.sql:155`) [código].
9. **BD-08 marca 18 columnas y 10 instantes** [medido], en la tabla de la
   decisión 11. Medido de nuevo sobre `main` el 12-dic-2026: 31 columnas;
   el 14-dic-2026: 32. Las 14 que llegaron después del plan están en la
   segunda tabla de la decisión 11 [medido].
10. **Las reglas de RF-TAL-11, 13 y 14 ya tienen pruebas** en
    `contacto.test.ts`, `entrevista.test.ts`, `conversacion.test.ts`,
    `decisiones-de-la-entrevista.test.ts` y `revision-adversaria-r4.test.ts`
    [código]. RF-TAL-21 y RF-TAL-22 no tienen ninguna.
11. **La foto, con un prototipo**: 474 KB en seis archivos (empleo 258 KB,
    identidad 97, control 63, nucleo 44, configuracion 8, portero 4), 83 KB
    comprimida, y se escribe en 80 ms sobre la base migrada [medido].
12. **PGlite acepta un rol que se salta la seguridad por fila**, y la
    respeta con `set local role` [medido]. **btree_gist** existe en PGlite
    solo si se carga al crear la base
    (`PGlite.create({ extensions: { btree_gist } })`), y en la imagen de
    Supabase está disponible en el esquema `extensions` [medido].
13. **20 archivos usan el mismo RUC de prueba** (`RUC_DE_PRUEBA`,
    `paquetes/paises/pe/consulta.ts:24`) [código]. Con «un RUC, un negocio»,
    cada prueba que abre dos negocios necesita uno propio.

## Lo que se construye

| # | Qué | Dónde | Cumple |
|---|---|---|---|
| A | Un solo lugar crea la base de prueba: el rol que migra y la PGlite, con btree_gist cargado. Las pruebas de carreras y de aislamiento lo toman de ahí (ordenar) | `paquetes/base/pruebas/apoyo.ts`; lo usan `aplicaciones/servidor/pruebas/carreras/supabase.ts` y `aplicaciones/servidor/pruebas/aislamiento.test.ts` | RNF-SEG-01 |
| B | La foto del esquema: la herramienta que la escribe, los archivos, su prueba y `pnpm foto` | `paquetes/base/foto.ts`, `paquetes/base/fotografiar.ts`, `paquetes/base/foto/<esquema>.sql`, `paquetes/base/pruebas/foto.test.ts` | BD-15 |
| C | Tres roles dueños de las puertas (`coddvisor_puertas_nucleo`, `coddvisor_puertas_identidad`, `coddvisor_puertas_empleo`), `nucleo.preparar_puerta(regprocedure)` y el cambio de dueño de las 78 puertas, con los permisos de cada rol tabla por tabla. `identidad.vaciar_invitaciones_vencidas` pasa a ser puerta, porque escribe lo de cuentas | Migración 1 | BD-14, RNF-SEG-01 |
| D | Cuatro reglas nuevas del revisor: el dueño de una puerta; lo que un rol de puertas no puede ser (entrar, saltarse la seguridad por fila, crear roles, ser dueño de una tabla, crear en un esquema); quién no puede heredarlo; y los permisos que nunca tiene | `paquetes/base/verificador.ts` | BD-14 |
| E | El rol que migra en las pruebas se salta la seguridad por fila, como el `postgres` de Supabase, en PGlite, en la imagen de Supabase y en Testcontainers | A | RNF-SEG-01 |
| F | Dos reglas en `empleo.aviso`: rechazado con su motivo; publicado o pausado con sus dos fechas | Migración 2 | RF-TAL-06, RF-TAL-07 |
| G | Se quitan las 6 claves que delatan un reporte (`-- contraer:`), y BD-03 se amplía: una tabla de control no apunta a una común, de catálogo, de custodia ni de persona, salvo una lista cerrada de 3 | Migración 2; `verificador.ts`; `arquitectura/bases/02-base-de-datos.md` | BD-03, RF-TAL-17 |
| H | Los tramos del plan no se cruzan: una exclusión con btree_gist en el esquema `extensions`; se quita `plan_del_negocio_uno_abierto` | Migración 2; `verificador.ts` | RF-TAL-05 |
| I | El índice de `empleo.mensaje.cuenta_id`, y la prueba de índices alcanza a las tablas de persona | Migración 2; `paquetes/base/pruebas/indices.test.ts` | BD-11 |
| J | La marca de dato personal y sin estadísticas en `control.reporte_de_aviso.cuenta_id` y `control.reporte_contado_de_cuenta.cuenta_id` | Migración 2; `paquetes/base/pruebas/datos-personales.test.ts` | BD-13 |
| K | Un RUC de prueba distinto por negocio (ordenar, antes de L) | `paquetes/paises/pe/consulta.ts`, `paquetes/base/pruebas/talento.ts`, `aplicaciones/servidor/pruebas/apoyo.ts` y los 20 archivos | RF-TAL-02 |
| L | Un RUC, un negocio: índice único por país entre negocios activos; `identidad.abrir_negocio` responde CV095; la ruta, 409 con `identidad.errores.identificador_con_otro_negocio`; la excepción en BD-11 | Migración 3; `modulos/identidad/servidor/rutas.ts`; el catálogo de textos | RF-TAL-02, RF-NEG-03, BD-11 |
| M | La lista pública acotada por los días de publicación más largos de cualquier plan; sin el derecho, CV041 | `empleo.dias_de_publicacion_mas_largos()` en la migración 4; el tope en la consulta de `modulos/empleo/servidor/rutas.ts` | RF-TAL-07 |
| N | El vaciado lee solo lo pendiente: `empleo.aviso_publicado.vaciado_en`; `aviso_publicado_cerrado` pasa a parcial y el vaciado tiene su propio índice parcial, `aviso_publicado_por_vaciar`; la fase 1 se reescribe; volver a publicar deja `vaciado_en` vacío | Migración 4 | RF-TAL-20 |
| O | La regla BD-08 en el revisor; BD-08 acepta `_desde` y `_hasta` en el instante que abre o cierra un periodo | `verificador.ts`; `02-base-de-datos.md` | BD-08 |
| P | Los 32 nombres cambian, y cada función que los usa se reemplaza en la misma migración (ordenar) | Migración 5; `modulos/empleo/servidor/rutas.ts`, `rutas-de-postulaciones.ts`, `modulos/identidad/base/esquema.ts`, el código de `configuracion`, `tesoreria` y del contador de visitas que los nombra, y las pruebas | BD-08 |
| Q | Las palabras de la cola, con una regla que ata cada palabra a su motivo de entrada, en el contrato, la ruta y la pantalla | Migración 5; `modulos/empleo/contratos/equipo.ts`; `modulos/empleo/servidor/rutas.ts`; `aplicaciones/talento/src/rutas/equipo.tsx` | RF-TAL-17 |
| R | El «día» de los dos topes de reportes es el del local del aviso, y CV082 dice la próxima medianoche local | Migración 5: `empleo.anotar_reporte`, `control.reportes_del_dia` | RF-TAL-17 |
| S | Lo vaciado y lo olvidado quedan `eliminado`, y el aviso deja de contarlos | Migración 5: `empleo.vaciar_postulacion` y los conteos del aviso | RF-TAL-16, RF-TAL-20 |
| T | Las pruebas de RF-TAL-21 y RF-TAL-22; la cobertura de RF-TAL-11, 13 y 14 en el informe por ola; la guía del ensayo deja de decir «22 de 22» | `aplicaciones/servidor/pruebas/nada-automatico.test.ts`, `aplicaciones/servidor/pruebas/no-se-cobra.test.ts`, `../../propuestas/talento-ensayo-de-salida.md` | RF-TAL-11, RF-TAL-13, RF-TAL-14, RF-TAL-21, RF-TAL-22 |

Los 20 códigos de «Cumple» tienen fila.

## Decisiones

**1. Las puertas tienen tres dueños, uno por área** (decidió FE,
2026-12-09).
- Se decidió: `coddvisor_puertas_nucleo` (con el portero),
  `coddvisor_puertas_identidad` y `coddvisor_puertas_empleo`. Ninguno entra,
  ninguno se salta la seguridad por fila, y cada uno tiene permiso solo sobre
  las tablas de su área: unas 7 el núcleo, 24 identidad y 47 empleo
  [medido]. Lo que un área necesita de otra lo pide por una función de esa
  área, con un permiso de ejecutar que se ve en la migración (unas 15
  funciones [medido]). Empleo solo lee `identidad.membresia` y no toca la
  llave que firma el contexto. El prefijo `coddvisor_puertas_` evita chocar
  con el `coddvisor_identidad` de `sistema/` si algún día comparten servidor.
- Se descartó: un solo dueño para las 78. Es la migración más corta, pero ese
  rol junta permisos sobre unas 60 tablas: una puerta de avisos con un error
  podría leer `control.secreto_del_portero` (y hacerse pasar por cualquier
  negocio) o escribir `identidad.membresia` (y hacerse dueña de uno). Se
  descartó también un rol por puerta: 78 roles que nadie revisaría.
- Se rompe si: una puerta de empleo necesita escribir una tabla de cuentas.
  La prueba da 42501 y la tentación es dar el permiso; lo correcto es una
  función de identidad.

**2. Una puerta nace con su dueño por `nucleo.preparar_puerta`.**
- Se decidió: `nucleo.preparar_puerta(regprocedure)`, gemela de
  `preparar_tabla`, que solo ejecuta el rol que migra. Revisa que la función
  sea definer con `search_path` vacío, le quita el permiso a PUBLIC, elige el
  rol por el esquema, le da `create` en el esquema, le cambia el dueño y le
  quita el `create`. El rol que migra recibe los tres roles con
  `grant … to current_user`, que una migración puede escribir: `aplicar.ts`
  solo prohíbe `set role` [código]. Con esa membresía, cambiar el dueño
  funciona, y un `create or replace` posterior conserva el dueño, en PGlite y
  en la imagen de Supabase [medido].
- Se descartó: repetir las tres sentencias en cada migración, que R8 y R9
  tendrían que copiar; y dejar `create` permanente a los roles de puertas,
  porque una puerta con SQL dinámico podría crear objetos.
- Se rompe si: una migración nueva crea una puerta y no llama a
  `preparar_puerta`. La regla D la frena en `pnpm verificar`.

**3. Las pruebas migran como la base real.**
- Se decidió: el rol que migra en las pruebas se salta la seguridad por
  fila, en PGlite, en la imagen de Supabase y en Testcontainers. En las
  carreras, si se puede entrar con el `postgres` de la imagen, se usa ese
  mismo rol.
- Se descartó: dejarlo como está. Las pruebas seguirían pasando aunque la
  base real filtrara mal, que es justo lo que esta ronda corrige.
- Se rompe si: un rol de puertas hereda ese permiso del rol que migra. La
  regla D lo frena: un rol de puertas no se salta la seguridad por fila,
  directo ni heredado.

**4. Los permisos de cada rol se leen en la foto, no en una segunda lista.**
- Se decidió: la foto escribe los permisos de cada tabla y de cada función.
  La regla D fija solo lo que un rol de puertas nunca tiene: borrar, vaciar,
  referenciar, disparadores ni cambiar un libro.
- Se descartó: copiar la lista `permisosPorTabla` de `sistema/` en
  TypeScript. Serían dos fuentes que cambian juntas, la migración y la
  lista; la foto ya falla si no coinciden. Quedan dos formas en el
  repositorio, la de `sistema/` y esta, mientras `sistema/` no se reemplace.
- Se rompe si: nadie lee las líneas de permisos de la foto en la revisión, y
  un permiso de más entra aprobado. Por eso el revisor de base las lee en
  cada solicitud que toca la base.

**5. Las dos reglas del aviso son reglas de la tabla, no disparadores.**
- Se decidió:
  `check (situacion <> 'rechazado' or motivo_del_equipo is not null)` y
  `check (situacion not in ('publicado','pausado') or (publicado_en is not null and vence_en is not null))`.
- Se descartó: un disparador, que es más código y que la base no muestra
  como regla.
- Se rompe si: algún camino lleva un borrador a pausado sin fechas. La prueba
  de esa puerta falla, y la regla está bien.

**6. Un reporte sin claves foráneas hacia lo que lee el negocio.**
- Se decidió: quitar con `-- contraer:` `reporte_de_aviso_aviso_fkey`,
  `reporte_de_aviso_publicado_fkey`, `reporte_de_aviso_motivo_fkey`,
  `reportes_del_dia_aviso_fkey`, `reportes_del_dia_motivo_fkey` y
  `revision_del_equipo_aviso_fkey`. La puerta ya valida lo que validaba la
  clave: `anotar_reporte` responde 22023 con un motivo fuera de la lista y
  CV043 con un aviso que no está a la vista
  (`20261211090000_empleo_reportes.sql:424`) [código]. Como nada se borra,
  ninguna referencia puede quedar colgando. BD-03 suma la regla: una tabla de
  control no apunta a una común, de catálogo, de custodia ni de persona,
  salvo tres, cada una con su razón: `aviso_publicado_de → aviso` (la escribe
  el mismo negocio), `cancelacion_del_negocio → entrevista` (la misma
  transacción ya traba la entrevista) y `postulacion_vista → postulacion` (la
  primera vista ya se muestra como `vista_primera_en`).
- Se descartó: conservar las claves. Al revisarlas, la base traba la fila
  apuntada, sin mirar la seguridad por fila, y deja su marca en ella
  [proveedor]. Además, `guardar_aviso`, `cerrar_aviso` y `publicar_aviso`
  traban el aviso para escribir [código]: con un reporte en curso esperan, y
  esa espera también delata.
- Se rompe si: alguien suma una tabla de control con clave hacia un catálogo.
  La regla del revisor la frena.

**7. Los tramos del plan, con una exclusión y btree_gist** (decidió FE,
2026-12-09).
- Se decidió:
  `exclude using gist (tenant_id with =, tstzrange(vigente_desde, vigente_hasta, '[)') with &&) where (estado = 'activo')`.
  La extensión va en el esquema `extensions`: Supabase ya lo tiene, y en
  PGlite se crea si falta. El revisor lleva una lista propia de ese esquema,
  solo con lo que trae una extensión. `plan_del_negocio_uno_abierto` sobra,
  porque dos tramos abiertos siempre se cruzan, y se quita.
- Se descartó: un disparador con un candado por negocio. Protege menos
  cuando llegan dos guardados a la vez, y es más código.
- Se rompe si: alguna base de prueba se crea sin cargar btree_gist. Por eso A
  junta en un solo lugar cómo se crea.

**8. La lista pública se acota por los días más largos.**
- Se decidió: `publicado_en > now() - días`, con los días de
  `empleo.dias_de_publicacion_mas_largos()`: el mayor `talento.dias_publicado`
  de toda fila de `configuracion.derecho`, en cualquier estado. Hoy vale 30
  en los tres planes (`20261208090000:197`) [código]. Vale porque publicar
  fija las dos fechas juntas (hallazgo 6), y R8 acota corregir a la fecha de
  vencimiento. Con eso, una página lee como mucho los avisos a la vista,
  unos 100 000 con cien mil negocios, y una página normal lee 21 [estimado].
  La consulta se exporta como constante, para su prueba y para el filtro por
  oficio de R8.
- Se descartó: que el trabajo pase lo vencido a una situación `vencido`. Es
  otra palabra que leen R8 y la persona, y otra fase del trabajo.
- Se rompe si: se bajan los días de un plan. `configuracion.derecho` no
  tiene fecha y guarda una sola fila por plan y derecho, así que bajarlos es
  cambiar esa fila, y los avisos ya publicados con más días salen de la
  lista antes de vencer. Ninguna prueba lo frena. Bajarlos es un cambio
  planeado, en su propia solicitud, con una prueba de lo que ya está a la
  vista. Si ningún plan tiene el derecho, la función responde CV041, como
  `configuracion.derecho_del_negocio`, y no una lista vacía. (Cambio del
  14-dic-2026: antes decía que bastaba agregar otra fila con fecha.)

**9. El vaciado marca lo que ya vació.**
- Se decidió: `aviso_publicado.vaciado_en`. El trabajo lo pone solo si el
  aviso ya no tiene postulaciones por vaciar y sigue terminado en la fila que
  vuelve a mirar
  (`update … where id = $1 and vaciado_en is null and vence_en < v_hasta and not exists (…)`).
  Así, una republicación que llega a la vez no queda marcada. Volver a
  publicar lo deja vacío. Cada vuelta lee solo lo pendiente: unos 10 000
  avisos si el trabajo estuvo caído tres días [estimado].
- Se descartó: una ventana con piso (`vence_en > v_hasta - K`). Si el trabajo
  para más de K días, esas postulaciones no se vacían nunca, y RF-TAL-20 es
  un plazo legal.
- Los índices: `aviso_publicado_cerrado` pasa a parcial, solo con lo que
  falta vaciar. `aviso_publicado_vence` se queda entero, porque también lo
  lee la cifra de avisos vigentes del panel del equipo (R13), y el vaciado
  usa uno propio, `aviso_publicado_por_vaciar`. Cada rama de «venció o se
  cerró» busca con su índice, en dos subconsultas unidas: con un solo «o»,
  PostgreSQL puede recorrer entero el índice de lo pendiente, que también
  tiene todo aviso a la vista. La marca filtra por el plazo del país y por
  lo que falta vaciar antes de cortar el lote, y traba con `for no key
  update`. (Lo que se supo al construir la solicitud 5, 14-dic-2026.)
- Se rompe si: aparece otro camino que reabre la cara pública sin pasar por
  el upsert de `publicar_aviso`. El cierre de R8 tiene que respetarlo.

**10. Un RUC, un negocio, con un índice único.**
- Se decidió:
  `create unique index empresa_un_negocio_por_identificador on nucleo.empresa (pais_codigo, identificador_tributario) where estado = 'activo'`.
  `identidad.abrir_negocio` atrapa la violación de ese índice por su nombre y
  responde CV095 (CV094 ya es de R8 [código]). La ruta lo vuelve 409 con
  `identidad.errores.identificador_con_otro_negocio`, y la pantalla ya
  muestra la clave que llega (`aplicaciones/talento/src/rutas/abrir-negocio.tsx:73`)
  [código]. Un índice único se cumple sin mirar la seguridad por fila
  [proveedor]: de otro negocio solo se sabe que existe. BD-11 suma este
  índice a su lista cerrada de excepciones, porque no empieza por
  `tenant_id`.
- Se descartó: revisar antes de insertar. Después de la decisión 1, la puerta
  no ve la empresa de otro negocio: el insert caería con un error crudo y la
  persona vería un error 500. Se descartó también una tabla aparte de RUC
  tomados, que sería otra verdad que mantener.
- Se rompe si: el paquete del país no normaliza el identificador antes de
  guardarlo, y el mismo RUC escrito distinto abre dos negocios. Hoy el RUC
  son 11 dígitos; con otro país, su paquete lo normaliza.

**11. Los 18 nombres, completos y ahora** (decidió FE, 2026-12-09; desde el
12-dic-2026, 31, y desde el 14-dic-2026, 32).
- Se decidió: cambiar los 18 antes de la primera base real, con una sola
  migración, y que BD-08 acepte `_desde` y `_hasta` en el instante que abre
  o cierra un periodo (los 10 instantes que hoy no terminan en `_en`). Los
  nombres nuevos:

  | Hoy | Pasa a |
  |---|---|
  | `configuracion.plan.de_fabrica` | `es_de_fabrica` |
  | `control.cuenta.correo_verificado` | `tiene_correo_verificado` |
  | `control.equipo_coddvisor.exige_segundo_paso` | `requiere_segundo_paso` |
  | `control.postulacion_vista.gasta_cupo` | `usa_cupo` |
  | `control.verificacion_negocio.persona_natural` | `es_persona_natural` |
  | `empleo.aviso.pide_experiencia` y `empleo.aviso_publicado.pide_experiencia` | `requiere_experiencia` |
  | `empleo.aviso_publicado.ruc_activo_y_habido` | `tiene_ruc_activo_y_habido` |
  | `empleo.postulacion.cumple_la_edad` | `tiene_la_edad_minima` |
  | `empleo.silencio.silenciada` | `esta_silenciada` |
  | `identidad.membresia.principal` | `es_principal` |
  | `identidad.permiso_de_rol.solo_su_local` | `es_solo_de_su_local` |
  | `identidad.rol.lo_maneja_solo_el_principal` | `es_solo_del_principal` |
  | `control.reportes_del_dia.dia` | `fecha_local` |
  | `empleo.publicacion_usada.mes` | `fecha_del_mes` |
  | `empleo.entrevista.cancelada_por` (texto) | `lado_que_cancelo` |
  | `control.sesion.negocio_activo` | `negocio_activo_id` |
  | `identidad.invitacion.cuenta_que_acepto` | `aceptada_por` |

  Cambio del 12-dic-2026: la regla, medida otra vez sobre `main`, marca
  también estas 13, que llegaron con migraciones unidas después de este
  plan. Cambian en la misma migración:

  | Hoy | Pasa a |
  |---|---|
  | `configuracion.modulo.se_puede_apagar` | `permite_apagarse` |
  | `configuracion.modulo_de_fabrica.encendido` y `configuracion.modulo_del_negocio.encendido` | `esta_encendido` |
  | `control.rol_del_equipo.ofrecible_por_pedido` | `es_ofrecible_por_pedido` |
  | `tesoreria.medio_de_fabrica.da_vuelto` y `tesoreria.medio_de_cobro.da_vuelto` | `permite_vuelto` |
  | `tesoreria.medio_de_fabrica.pide_numero_de_operacion` y `tesoreria.medio_de_cobro.pide_numero_de_operacion` | `requiere_numero_de_operacion` |
  | `tesoreria.medio_de_fabrica.siempre_esta` y `tesoreria.medio_de_cobro.siempre_esta` | `esta_siempre` |
  | `control.visita_por_hora.dia` | `fecha_local` |
  | `control.pedido_de_acceso.pidio_cuenta` (quién envió el pedido) | `pedido_por` |
  | `empleo.origen_de_visita.se_reconoce_por` (texto: marca, dominio…) | `forma_de_reconocer` |
  | `control.direccion_verificada.verificada` (14-dic-2026) | `esta_verificada` |

  La regla del revisor marca: un sí o no sin uno de sus prefijos; una fecha
  sin `fecha_` ni `_desde` o `_hasta`; un instante que no termina en `_en`,
  `_desde` ni `_hasta`; un `uuid` que no es `id` ni termina en `_id` o
  `_por`; y una columna que termina en `_id` o `_por` y no es `uuid`.

  Los campos de los contratos JSON (`silenciada` y otros) no cambian.
- Se descartó: cambiar solo los 9 de Talento con una lista de excepciones.
  Con datos, cada nombre cuesta después dos migraciones.
- Se rompe si: la librería de cuentas lee `correo_verificado` o
  `negocio_activo` por su nombre y no por el mapeo de
  `modulos/identidad/base/esquema.ts`. Las pruebas de entrar lo muestran.
  También se rompe si una función que usa un nombre viejo no se reemplaza:
  PostgreSQL no vuelve a revisar las funciones al cambiar un nombre, y el
  error saldría recién al llamarla. La foto dice dónde se usa cada nombre, y
  la suite entera corre cada puerta.

**12. Las palabras de la cola.**
- Se decidió, en femenino porque la fila es una revisión: un caso de reporte
  se cierra `desestimada` o `retirada_por_el_equipo`; un primer aviso o un
  aviso retirado que vuelve, `aprobada` o `rechazada`; el cierre porque el
  negocio cerró su aviso, `cerrada_por_el_negocio`; y un caso de
  cancelaciones, `revisada`, porque hoy guarda «aprobada» queriendo decir
  «revisado» (`20261211090000_empleo_reportes.sql:737`), el mismo defecto.
  Una regla de la tabla ata cada palabra a su `motivo_de_entrada`. El
  contrato `equipo.ts` cambia en su lugar: es un borrador, porque en el
  monorepo todavía no hay contratos publicados, y 05 permite cambiar un
  borrador («Contratos: borrador y publicado») [código]. Lo que lee el
  equipo en pantalla sale del catálogo de textos.
- Se descartó: una versión 2 de la ruta. Duplica la ruta para una pantalla
  que se despliega junto con el servidor.
- Se rompe si: el servidor y la web se despliegan con minutos de diferencia,
  y la pantalla del equipo no entiende una palabra nueva hasta que llega la
  web. Se despliega primero el servidor; solo lo nota el equipo, y por
  minutos.

**13. El «día» de los topes es el del local del aviso.**
- Se decidió: los dos topes cuentan desde
  `empleo.inicio_de_hoy(empleo.zona_del_aviso(…))`, como las lecturas
  (`20261210090000`, línea 189) [código]. CV082 dice la próxima medianoche
  local. El trabajo vacía lo contado por cuenta a los dos días, porque un día
  de calendario puede durar 25 horas.
- Se descartó: la zona de la cuenta. Una persona no es de un país
  (`20261212090000`, fase 3).
- Se rompe si: alguien reporta avisos de dos zonas el mismo día. El tope de
  su cuenta se cuenta en la zona del aviso que reporta ahora. Queda escrito
  en el comentario de la función; con un solo país no pasa.

**14. Lo vaciado y lo olvidado se escriben igual** (decidió FE, 2026-12-09).
- Se decidió: `empleo.vaciar_postulacion` deja la postulación `eliminado`, y
  los conteos del aviso no la cuentan. Es una sola escritura para los dos
  caminos: olvidar a la persona (RF-TAL-16) y el vaciado a los 730 días
  (RF-TAL-20). Un aviso de hace más de dos años deja de mostrar cuántas
  personas postularon.
- Se descartó: hacerlo solo al olvidar. Quedarían dos formas de escribir lo
  mismo.
- Se rompe si: un informe del negocio necesita contar postulaciones de hace
  más de dos años. Eso iría a un libro, no a esta tabla.

**15. La foto, un archivo por esquema.**
- Se decidió: `paquetes/base/foto/<esquema>.sql`, escrito desde la base de
  prueba migrada y comparado byte a byte. Es texto con forma de SQL, con la
  cabecera «Lo escribe `pnpm foto`; no se ejecuta ni se edita». Lleva las
  tablas con su clase, columnas, comentarios, reglas, índices, disparadores,
  políticas y permisos; las funciones en su versión vigente, con su dueño y
  quién las ejecuta; y los roles con sus atributos. El rol que migra se
  escribe «migrador». No lleva los esquemas de proveedor.
- Se descartó: un solo archivo. Solo empleo pesa 258 KB, y en una revisión se
  lee por esquema.
- Se rompe si: una versión nueva de PGlite cambia cómo escribe una función.
  La prueba falla en la solicitud de Dependabot, y se rehace la foto sin
  ningún daño.

## Pruebas

| Código | Caso | Archivo |
|---|---|---|
| BD-15 | La foto dice lo mismo que las migraciones; una línea editada a mano la hace fallar | `paquetes/base/pruebas/foto.test.ts` |
| BD-14 | Una puerta cuyo dueño no es un rol de puertas es una falta | `paquetes/base/pruebas/adversaria.test.ts` |
| BD-14 | Un rol de puertas que entra, se salta la seguridad por fila, crea roles, es dueño de una tabla o tiene `create` en un esquema es una falta | ídem |
| BD-14 | Un rol de la aplicación que hereda o toma un rol de puertas es una falta | ídem |
| BD-14 | Un rol de puertas que borra, vacía, referencia, tiene disparadores o cambia un libro es una falta | ídem |
| RNF-SEG-01 | Con el rol que migra como el `postgres` de Supabase, una puerta sin filtro cuyo dueño es ese rol deja ver otro negocio; la misma puerta con el rol de su área, no | `paquetes/base/pruebas/salida-aislamiento-controles.test.ts` |
| RNF-SEG-01 | El barrido de salida pasa con todas las puertas de hoy y el rol nuevo | `paquetes/base/pruebas/salida-aislamiento.test.ts` (existe) |
| RF-TAL-06 | La base no guarda un aviso rechazado sin su motivo | `paquetes/base/pruebas/avisos-estados-imposibles.test.ts` |
| RF-TAL-07 | La base no guarda un aviso publicado o pausado sin sus dos fechas | ídem |
| RF-TAL-17 | Reportar no cambia la fila del aviso, su cara pública ni el motivo: su marca de escritura es la misma antes y después | `paquetes/base/pruebas/reportar.test.ts` |
| BD-03 | Una tabla de control que apunta a una común, de catálogo, de custodia o de persona es una falta, salvo las 3 de la lista | `paquetes/base/pruebas/adversaria.test.ts` |
| RF-TAL-05 | Dos tramos que se cruzan no se guardan; uno que empieza cuando el otro termina, sí; los de otro negocio, sí | `paquetes/base/pruebas/plan-del-negocio.test.ts` |
| RF-TAL-05 | Dos tramos que se cruzan, guardados a la vez, dejan uno | `aplicaciones/servidor/pruebas/carreras/` |
| BD-11 | Toda relación de una tabla de persona tiene su índice; el del RUC está en la lista cerrada | `paquetes/base/pruebas/indices.test.ts` |
| BD-13 | La cuenta de quien reporta lleva la marca de dato personal y no guarda estadísticas | `paquetes/base/pruebas/datos-personales.test.ts` |
| RF-TAL-02 | Con un RUC que ya tiene negocio activo en el país, otra cuenta no abre nada y recibe CV095 | `paquetes/base/pruebas/cuentas-y-negocio.test.ts` |
| RF-NEG-03 | El mismo RUC en otro país sí abre; repetir el mismo `op_id` devuelve el mismo negocio | ídem |
| RF-TAL-02 | La ruta responde 409 con `identidad.errores.identificador_con_otro_negocio` | la prueba de `POST /api/negocios` en `aplicaciones/servidor/pruebas/` |
| RF-TAL-02 | Dos cuentas que abren a la vez con el mismo RUC dejan un negocio | `aplicaciones/servidor/pruebas/carreras/` |
| RF-TAL-07 | Con 20 000 avisos vencidos y 3 a la vista, la última página lee solo los publicados dentro de los días más largos | `aplicaciones/servidor/pruebas/lista-publica.test.ts` |
| RF-TAL-07 | Un aviso publicado con los días más largos sigue en la lista hasta su último día | ídem |
| RF-TAL-20 | Una vuelta no vuelve a leer un aviso ya vaciado | `paquetes/base/pruebas/trabajos.test.ts` |
| RF-TAL-20 | Un aviso vaciado que se vuelve a publicar se vacía otra vez cuando termina | ídem |
| RF-TAL-20 | Un aviso que se vuelve a publicar mientras la vuelta lo marca no queda marcado | `aplicaciones/servidor/pruebas/carreras/` |
| RF-TAL-20 | Una postulación vaciada queda eliminada y el aviso deja de contarla | `paquetes/base/pruebas/trabajos.test.ts` |
| BD-08 | Un sí o no sin su prefijo, una fecha sin `fecha_` y un instante que no termina en `_en` ni abre o cierra un periodo son faltas | `paquetes/base/pruebas/adversaria.test.ts` |
| RF-TAL-17 | Desestimar deja el caso `desestimada`; retirar el aviso, `retirada_por_el_equipo`; cerrar el aviso, `cerrada_por_el_negocio` | `paquetes/base/pruebas/reportar.test.ts` y la ruta de la cola |
| RF-TAL-17 | La base no guarda una palabra de reporte en un caso de primer aviso | `paquetes/base/pruebas/reportar.test.ts` |
| RF-TAL-17 | Un tope alcanzado a las 11 de la noche de Lima se libera a la medianoche de Lima, el de la cuenta y el del aviso | ídem |
| RF-TAL-16 | Olvidada la persona, su postulación queda eliminada, como sus mensajes y entrevistas, y el aviso deja de contarla | `paquetes/base/pruebas/olvidar.test.ts` |
| RF-TAL-21 | Tres postulaciones salen de la más reciente a la más antigua; la que no responde como el negocio querría sale igual; la retirada ya no está | `aplicaciones/servidor/pruebas/nada-automatico.test.ts` y la ruta |
| RF-TAL-22 | Postular, conversar y aceptar una entrevista sin plan ni pago; ninguna puerta de la persona lee el plan | `aplicaciones/servidor/pruebas/no-se-cobra.test.ts` |
| RF-TAL-22 | Con el cupo lleno, 409 `talento.errores.cupo_lleno` con la fecha y nada más | ídem |
| RF-TAL-11, 13 y 14 | Las de hoy (hallazgo 10): el informe por ola dice que tienen prueba | existentes |

## Riesgos

- **Dos a la vez.**
  - Dos cuentas con el mismo RUC: la segunda espera a la primera y recibe
    CV095; si la primera se deshace, la segunda abre [proveedor].
  - Dos tramos del plan: la exclusión espera igual que un índice único
    [proveedor].
  - Un reporte mientras el negocio guarda su aviso: sin las claves foráneas,
    ya no se traban.
  - El vaciado contra una republicación: lo cubre la decisión 9.
  - R8 y R10 reemplazan la misma función: quien se une segundo rehace la
    foto, y el cambio se ve.
- **Un servicio de afuera caído.**
  - La cola de trabajos caída tres días: al volver, el vaciado lee unos
    10 000 avisos pendientes [estimado], y la lista sigue bien porque filtra
    por `vence_en`.
  - El padrón de SUNAT caído no toca la regla del RUC: el índice vive en la
    base.
- **Una persona sin ayuda.**
  - Quien llega con un RUC en uso lee qué hacer: pedirle a quien maneja ese
    negocio que la invite. Si ella es la dueña real y otro lo registró, hoy
    no tiene salida en el sistema: su reclamo va antes de abrir, en su
    ronda, y en el ensayo se resuelve fuera del sistema.
  - El equipo lee palabras que dicen lo que pasó.
  - El tope de reportes se libera a la medianoche que la persona espera.
- **Cien mil negocios.** El índice del RUC tiene unas 100 000 filas. La lista
  lee como mucho lo que está a la vista, y el vaciado solo lo pendiente
  [estimado].
- **Un segundo país.** El RUC se cuenta por país, y la normalización queda en
  el paquete del país. Los topes usan la zona del local.
- **Un millón de filas.** `postulacion_vista` sigue sin partir (fuera de
  alcance). Las tablas de reportes conservan sus índices.
- **Avisos que se republican sin fin.** Volver a publicar reusa la cara
  pública con un `vence_en` nuevo, y las postulaciones de la primera
  publicación esperan a que venza la última. Un aviso que se republica cada
  mes no se vacía nunca. Es un hueco de RF-TAL-20 que existía antes de esta
  ronda; queda en «La lista para abrir», con los plazos de conservación que
  responde el abogado, y no se cierra aquí.

### Con R8 y R9

- **Fechas.** Cada migración de R10 va después de la última que `main` tenga
  cuando se una (CT-01). Si R8 o las solicitudes 2 y 3 de R9 se unen antes,
  la siguiente de R10 toma una fecha posterior.
- **R8**: cada puerta nueva llama a `nucleo.preparar_puerta`; `cerrar_aviso`
  escribe `cerrada_por_el_negocio`; usa los nombres nuevos
  (`requiere_experiencia`, `lado_que_cancelo`); el filtro por oficio usa
  `empleo.dias_de_publicacion_mas_largos()`; R8 tiene CV094 y R10 CV095. No
  hace falta tocar el plan de R8: el revisor frena una puerta sin su dueño, y
  la suite, un nombre viejo.
- **R9, solicitud 2**: suma pgmq a los esquemas de proveedor del revisor, y
  R10 suma `extensions`. Tocan la misma zona de `verificador.ts`: un choque de
  texto fácil.
- **R9, solicitud 3**: usa `persona_natural`, que pasa a `es_persona_natural`,
  y sus puertas nuevas nacen con `preparar_puerta`.
- **R9, solicitud 4**: migra con `postgres`, que puede darse los roles de
  puertas con `grant … to current_user` [medido en la imagen]. Espera a las
  solicitudes 1, 2, 3, 4 y 6 de R10, las que costarían una reparación con
  datos (decidió FE al aprobar el plan, 2026-12-09). La 5 solo agrega una
  columna, reemplaza funciones y rehace dos índices sobre pocas filas; la 7
  no toca la base. Pueden ir antes o después.

### Lo que se sabe solo al construir

Cada dato lo dice la descripción de la solicitud que lo mide, y el plan lo
recoge después, en su propia solicitud (`../../../funciones/LEEME.md`).

1. Cuántas pruebas fallan hoy si el rol que migra se salta la seguridad por
   fila, o sea, cuánto filtraría la base real. Se mide en T4, antes del
   cambio de dueño.
2. Si `coddvisor_app` necesita permiso sobre `extensions` para escribir en
   `plan_del_negocio` con la exclusión. Se ve en T14.
3. Si la copia guardada de PGlite abre sin cargar btree_gist. Se ve en T1.
4. Si se puede entrar con el `postgres` de la imagen de Supabase desde fuera
   del contenedor, para las carreras. Se ve en T9.
5. Si BD-13 pide la marca de dato personal en las otras columnas
   `cuenta_id`. Lo dice la prueba de datos personales en T16; si las pide,
   entran en la misma migración.

## Qué no cambia

- Ninguna firma de las puertas, y ningún contrato de API salvo las palabras
  de la cola (decisión 12) y el 409 de abrir un negocio (decisión 10).
- `coddvisor_app`, `coddvisor_libros`, `coddvisor_trabajos` y
  `coddvisor_autenticacion` quedan con los mismos atributos y permisos. La
  revisión CV083 de los trabajos lee el rol de la conexión, que no cambia
  dentro de una puerta (`20261211110000:119`) [código].
- No se edita ninguna migración unida ni se juntan migraciones (BD-15).
- No hay pantallas nuevas: solo cambian las palabras que lee el equipo en su
  cola y el texto de un RUC en uso.
- `sistema/` no se toca.
- Lo que la especificación deja fuera: los motivos del equipo para retirar,
  que el equipo vea postulaciones, partir las lecturas, lo de R8, el reclamo
  del RUC, la seguridad por fila de las tablas de control y lo de R9 antes de
  abrir.

## Skills y revisores

- **Skills:** `base-de-datos` en cada migración; `ruta-de-api` para el 409 y
  la ruta de la cola; `textos` para el texto del RUC en uso, las palabras
  del equipo y el del tope; `modulo`, porque identidad suma una puerta.
  `personalizacion`: nada nuevo se vuelve configurable; los días salen del
  plan, los topes de la política del país y la zona del local. No aplican
  `sin-conexion` ni `dinero-y-leyes`.
- **Revisores:** el subagente `revisor-de-base` en cada migración, y lee las
  líneas de permisos de la foto; `revisor-concurrencia` en las solicitudes 3,
  4 y 5; `/revision-adversaria` en las solicitudes 2 y 4.
- **Aprobaciones:** RF-NEG-03 es de la ola 0, que está abierta: la aprueba un
  administrador del repositorio y se recalcula la estimación de la ola. Los
  cambios de BD-03, BD-08, BD-11 y BD-14 van en la misma solicitud que su
  código (06).
