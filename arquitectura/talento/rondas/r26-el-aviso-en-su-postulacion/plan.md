# R26 El aviso en su postulación: el plan

Autor: DN
Fecha: 2026-12-17
Aprobó: FE, 2026-12-17

(Cambio del 20-dic-2026, sin aprobar todavía: falta la aprobación de la
fundadora. La línea «Aprobó» de arriba es de la versión del 17-dic-2026. Lo
cambiado lleva su fecha.)

Lo propuso el arquitecto (la ficha `.claude/agents/arquitecto.md`) leyendo el
código, y lo revisó DN. Una sola solicitud de código.

**El orden frente a R18** (cambio del 20-dic-2026): R26 va primero. R18 suma a
esta misma foto una columna `requisitos` y no crea su puerta `lo_que_pedia`, así
hay una sola forma de guardar lo que la persona aceptó. R18 parte de la
definición de `empleo.exponer_aviso` y de `empleo.mi_postulacion` que deje esta
ronda.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| **La foto de cada versión publicada:** una tabla nueva, `empleo.version_publicada`, de clase `comun` como `empleo.aviso_publicado`, que solo se anexa. Una fila por versión publicada de un aviso: `aviso_publicado_id`, `numero_de_version`, `nombre_publico` (null con RUC de persona natural) y `opciones jsonb` (por cada opción: su id, el sueldo como texto, la moneda, la unidad, las horas y los días por semana). Única en `(aviso_publicado_id, numero_de_version)`. Comentario en cada columna; `nombre_publico` lleva `[personal]`, porque con RUC 20 puede ser el nombre comercial de una persona, y por eso lleva `alter column nombre_publico set statistics 0`, como la de `aviso_publicado` (la base lo exige a toda columna `[personal]`), y se suma `["empleo","version_publicada","nombre_publico"]` a la lista `COPIAS` de `paquetes/base/pruebas/aviso-publicado-personal.test.ts` | Una migración nueva en `paquetes/base/migraciones/`, con fecha posterior a la última de `main` al rebasar. Termina con `nucleo.preparar_tabla('empleo.version_publicada', 'comun')` | RF-TAL-09, RF-TAL-07 |
| **Se llena al publicar:** `empleo.exponer_aviso` inserta la foto con `on conflict do nothing`, con el mismo nombre público que ya decide (`null` si `es_persona_natural`). Así queda lo que se mostró de verdad, también cuando el equipo aprueba desde la cola o el aviso sale de la pausa | La misma migración, `-- reemplaza: empleo.exponer_aviso(uuid)` | RF-TAL-09, RF-TAL-07 |
| **El relleno de lo que ya existe:** (a) para cada versión con alguna postulación y (b) para la versión vigente de cada fila de `empleo.aviso_publicado`, con o sin postulaciones, sus opciones salen de `empleo.aviso_version.contenido` (que guarda las opciones por id) y el nombre, del `nombre_publico` de hoy, el único que hay. Sin (b), un aviso visible hoy y sin postulaciones queda sin foto, y quien postule después recibiría 404 en su propia postulación, porque `postular` solo acepta la versión vigente (cambio del 20-dic-2026). **Cómo lee el libro** (cambio del 20-dic-2026): quien migra no salta la seguridad por fila (no es superusuario ni tiene `bypassrls`) y `empleo.aviso_version` la tiene forzada (también `empleo.postulacion`, que el relleno (a) lee para saber qué versiones tienen postulaciones, y que la tiene forzada por cuenta), así que sin un negocio ni una cuenta abiertos el relleno vería cero filas y copiaría nada. Fijar el negocio fila por fila no se puede: el negocio activo lo firma el portero (`nucleo.tenant_actual()` lee `nucleo.contexto_firmado()`) y una migración no firma. Se usa la técnica ya aceptada en `20261209100000_empleo_postulaciones.sql` para `identidad.membresia`: la migración lleva `-- contraer: no force row level security en empleo.aviso_version y empleo.postulacion, solo mientras se copia; las líneas siguientes al insert las vuelven a forzar y nada queda quitado`, y hace `alter table ... no force row level security;` de `empleo.aviso_version` y de `empleo.postulacion`, el `insert ... select` del relleno y los dos `alter table ... force row level security;`, todo en la misma transacción (`alter table` la traba hasta el final, así que nadie más la ve sin forzar). Sin esa marca `pnpm candado` frena el `no force` | La misma migración | RF-TAL-09 |
| **La postulación lo lee:** `empleo.mi_postulacion` suma `nombrePublico` y `opcion` (sueldo, moneda, unidad, horas y días), uniendo por `aviso_publicado_id` y `numero_de_version_del_aviso` y eligiendo la opción por `opcion_publicada_id`. Los decimales salen de `nucleo.moneda` | La misma migración, `-- reemplaza: empleo.mi_postulacion(uuid)` | RF-TAL-09, RF-TAL-03 |
| **El contrato:** `MiPostulacion` suma `nombrePublico: string \| null` (el mismo nombre de campo que la ficha pública) y `opcion: OpcionAceptada`, que es `OpcionPublica` sin `personas`. `MiPostulacionEnLista` no cambia | `modulos/empleo/contratos/postulacion.ts` y `aviso.ts` | RF-TAL-09 |
| **La ruta:** `/api/talento/mis-postulaciones/{id}` arma los dos campos, con el sueldo en los decimales de su moneda, como la ficha pública (`conDecimales`). `conDecimales` vive hoy en `rutas.ts`, que ya importa `rutas-de-postulaciones.ts`: usarla de vuelta crea una dependencia circular. Primero, en un commit que ordena, se mueve a `modulos/empleo/servidor/comun.ts` (`lista-publica.test.ts` ya la prueba); después, el commit que la usa. Ese movimiento toca `rutas.ts`, que también toca la solicitud #552 (cambio del 20-dic-2026) | `modulos/empleo/servidor/rutas-de-postulaciones.ts`, `comun.ts` y `rutas.ts` | RF-TAL-09, RF-TAL-03 |
| **La pantalla:** bajo el título, «nombre, distrito» o «Negocio de una persona, distrito», como texto. La tarjeta «El aviso» dice el pago grande con `sueldoDeOpcion` y debajo `detalleDeOpcion`, y sigue «Ver el aviso». Sin textos nuevos: usa los de la ficha. `detalleDeOpcion` pide `personas` en su tipo y `OpcionAceptada` no lo trae: primero, en un commit que ordena, `personas` pasa a ser opcional en `DeOpcion` (`aplicaciones/talento/src/opciones.ts`); la rama `personas === null` ya dice solo la jornada (cambio del 20-dic-2026) | `aplicaciones/talento/src/rutas/una-postulacion.tsx` | RF-TAL-09, RF-TAL-07, EX-08, EX-19 |
| **La foto de la base** | `pnpm candado` y `pnpm foto` (`paquetes/base/foto/empleo.sql`) | — |

## Decisiones

1. **Una foto por versión publicada, no por postulación** (la eligió DN el
   17-dic-2026).
   - Se decidió: una tabla que solo se anexa, llenada al publicar. Treinta
     personas que postulan a la misma versión comparten una fila.
   - Se descartó: copiar el pago y el nombre en cada postulación al postular.
     Toca `postular`, el camino más usado, suma seis columnas a una tabla de
     clase `persona` y deja sin foto las postulaciones de antes.
   - Se descartó: leer `empleo.aviso_publicado` y `empleo.opcion_publicada`.
     `exponer_aviso` las sobrescribe en cada publicación y `publicar_aviso`
     vuelve a escribir el nombre al salir de la pausa: fallarían los casos
     «corrige a S/ 1,250.00» y «el nombre no cambia solo».
   - Se descartó: leer `empleo.aviso_version`. Es un libro del negocio con
     seguridad por fila **forzada** (`tenant_id = nucleo.tenant_actual()`,
     `paquetes/base/foto/empleo.sql`): `mi_postulacion` corre con los permisos
     de su dueño (`SECURITY DEFINER`), pero la fila forzada rige también para
     el dueño, y sin un negocio abierto no devuelve nada. Leerlo pediría abrir
     el negocio desde la cuenta de la persona. (Cambio del 20-dic-2026: antes
     decía que la función «corre como la persona», que no es lo que pasa.)
   - Se rompe si: una publicación nueva entra por un camino que no pasa por
     `exponer_aviso`. La prueba «cada versión publicada tiene su foto» lo
     detecta. «Cada versión publicada» quiere decir las posteriores a la
     migración, más la vigente de cada aviso visible y las que tienen
     postulaciones.
   - Una sola foto para «lo que aceptó» (cambio del 20-dic-2026): los
     requisitos de R18 viajan en una columna de esta tabla. No hay una segunda
     puerta que lea la versión del aviso. (Nota del 23-dic-2026: R8, en su T33,
     sí la lee, con `empleo.lo_que_cambio`, solo para comparar lo aceptado con
     lo de ahora. La que se una después parte del cuerpo de `mi_postulacion`
     que dejó la otra.)
2. **El relleno usa el nombre de hoy.** Ninguna tabla guarda el nombre que
   tenía cada versión vieja. Se rompe si un negocio cambió su nombre antes
   de esta ronda: su postulación vieja dice el nombre nuevo. Es lo mismo
   que hoy dice la ficha. El pago y las horas sí salen de la versión
   (`aviso_version.contenido`); solo falta el nombre.
3. **La tarjeta no dice cuántas personas busca.** `OpcionAceptada` no trae
   `personas`: es lo que aceptó la persona, no el aviso entero.
4. **El nombre va como texto, sin enlace.** La página pública del negocio no
   existe.
5. **El nombre público tiene tope de 120 letras** (cambio del 20-dic-2026).
   - Se decidió: 120, igual que el puesto. El contrato de abrir un negocio
     (`modulos/identidad/contratos/negocio.ts`, hoy 200) y su pantalla bajan a
     120 solo para los negocios nuevos, con una prueba que rechaza 121. Los que
     ya tienen más no se tocan: la foto los muestra enteros, y la prueba de
     «al límite» lleva un caso aparte con un nombre de 200 letras. Por defecto,
     hasta que la fundadora lo confirme.
   - Se descartó: ponerle un check de 120 a la foto. El relleno copia el nombre
     de hoy, y uno de 150 haría fallar la migración entera. Y 80 letras: más
     cómodo en el celular, pero deja fuera nombres reales.
   - Se rompe si: nadie baja el número del contrato de abrir negocio, que es de
     `identidad`: esta ronda toca un número de un módulo vecino, y si la
     fundadora prefiere no tocarlo, el tope queda en 200 y la prueba usa 200.
6. **T1 a T3 son un solo paquete de base** (cambio del 20-dic-2026): los tres
   escriben la misma migración y el mismo archivo de pruebas, así que los hace
   una sola sesión, en tres commits en orden.

## Pruebas

Primero cada prueba, que falla; después el código. Todas nombran RF-TAL-09.

| Capa | Archivo | Casos |
|---|---|---|
| Base | `paquetes/base/pruebas/postular.test.ts`, en su bloque RF-TAL-09 | El negocio corrige el aviso a S/ 1,250.00 y la persona sigue leyendo 1300.00 con sus horas y días. El aviso se cierra y sigue igual. Con RUC de persona natural, `nombrePublico` es null (RF-TAL-07). El negocio cambia de nombre y la postulación sigue con el de antes. Otra persona sigue recibiendo CV043. Cada versión publicada tiene su foto, también la que aprueba el equipo y la que sale de la pausa. El relleno llena las versiones con postulaciones **y la vigente de un aviso visible sin postulaciones: quien postula a ese aviso después de la migración abre su postulación y no recibe 404** (esa prueba va primero) |
| Base | `paquetes/base/pruebas/aviso-publicado-personal.test.ts` | `empleo.version_publicada.nombre_publico` está en `COPIAS` y tiene `statistics 0`; cuando algo vacía `aviso_publicado.nombre_publico`, se vacía también la foto |
| Servidor | `aplicaciones/servidor/pruebas/postulaciones.test.ts` | La respuesta trae `nombrePublico` y `opcion`, con el sueldo en los decimales de su moneda y cumple el contrato. El 404 entre personas no cambia (`postulaciones-entre-personas.test.ts`) |
| Punta a punta | `aplicaciones/talento/pruebas-e2e/una-postulacion.e2e.ts` | Rosa postula, el negocio corrige el pago por la API, Rosa abre su postulación y ve el nombre con el distrito, «S/ 1,300.00 al mes» y sus horas y días |
| Datos al límite | `aplicaciones/talento/pruebas-e2e/datos-al-limite.e2e.ts` | El puesto (120 letras), el nombre (120 letras, y aparte uno de 200 ya guardado) y el pago (12 cifras y 4 decimales) más largos no se salen de su caja a 360 y 1280 px |
| Contrato | `modulos/identidad` (prueba del contrato de abrir un negocio) | Un nombre de 121 letras se rechaza y uno de 120 pasa |

## Riesgos

- **Dos publicaciones a la vez de la misma versión:** la clave única y
  `on conflict do nothing` dejan una sola fila, la primera.
- **Olvidar y anonimizar (RF-TAL-16 y RF-TAL-20):** la postulación vaciada
  queda `eliminado` y `mi_postulacion` responde 404, como hoy. La foto es
  del aviso, no de la persona. Si algo vacía `aviso_publicado.nombre_publico`,
  vacía también la foto: la implementación lo busca y, si existe, lo suma.
- **Avisos de antes del 8-dic sin días por semana:** `detalleDeOpcion` ya
  dice solo las horas.
- **Sin internet:** la pantalla falla como hoy, con su error y reintentar.
- **La migración, en una base con datos:** `lock_timeout` y
  `statement_timeout` arriba; el relleno lee las versiones con postulaciones y
  la vigente de cada aviso visible (no todo el libro de versiones). El ensayo
  de migraciones corre sobre una base vacía y no atrapa que el relleno no
  pueda leer el libro: la prueba del relleno arma sus avisos dentro de la
  prueba, con el mismo patrón de `indice-de-membresias-al-migrar.test.ts`
  (migra hasta la migración anterior con el migrador de `apoyo.ts`, que no
  salta la seguridad por fila; siembra negocios, avisos, versiones y
  postulaciones; aplica la nueva) y comprueba que la foto quedó con filas, no
  solo que la migración corrió. Una prueba más comprueba que
  `empleo.aviso_version` y `empleo.postulacion` quedan **forzadas** al terminar (`relforcerowsecurity`),
  para que el `no force` no se quede puesto.
- **El relleno copia cero filas sin avisarlo:** es el hueco que esa prueba
  cierra. Por eso la prueba del relleno cuenta las filas esperadas y falla si
  son cero.

## Qué no cambia

- Postular, la lista de Mis postulaciones y lo que ve el negocio.
- La ficha y la lista públicas (RF-TAL-07).
- Lo que pasa al corregir, pausar o cerrar un aviso, salvo que ahora deja su
  foto.
- Ningún módulo además de `empleo`; no se lee nada nuevo de `control`. Única
  excepción, a confirmar: el tope del nombre en el contrato de abrir un negocio
  de `identidad` (decisión 5).

## Skills y revisores

- Skills: `base-de-datos` (la tabla y la migración), `dinero-y-leyes` (el
  sueldo con los decimales de su moneda), `ruta-de-api`, `pantalla` y
  `textos`.
- Revisores: `revisor-de-base`, `revisor-privacidad` y
  `revisor-de-pantallas`.
- Pide `/revision-adversaria`: cambia una función SECURITY DEFINER, toca lo
  que la persona ve del negocio (RF-TAL-07) y cambia `exponer_aviso`, por
  donde pasa cada publicación.
