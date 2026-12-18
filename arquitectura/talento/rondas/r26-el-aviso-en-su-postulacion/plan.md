# R26 El aviso en su postulación: el plan

Autor: DN
Fecha: 2026-12-17
Aprobó: FE, 2026-12-17

Lo propuso el arquitecto (la ficha `.claude/agents/arquitecto.md`) leyendo el
código, y lo revisó DN. Una sola solicitud de código.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| **La foto de cada versión publicada:** una tabla nueva, `empleo.version_publicada`, de clase `comun` como `empleo.aviso_publicado`, que solo se anexa. Una fila por versión publicada de un aviso: `aviso_publicado_id`, `numero_de_version`, `nombre_publico` (null con RUC de persona natural) y `opciones jsonb` (por cada opción: su id, el sueldo como texto, la moneda, la unidad, las horas y los días por semana). Única en `(aviso_publicado_id, numero_de_version)`. Comentario en cada columna; `nombre_publico` lleva `[personal]`, porque con RUC 20 puede ser el nombre comercial de una persona | Una migración nueva en `paquetes/base/migraciones/`, con fecha posterior a la última de `main` al rebasar. Termina con `nucleo.preparar_tabla('empleo.version_publicada', 'comun')` | RF-TAL-09, RF-TAL-07 |
| **Se llena al publicar:** `empleo.exponer_aviso` inserta la foto con `on conflict do nothing`, con el mismo nombre público que ya decide (`null` si `es_persona_natural`). Así queda lo que se mostró de verdad, también cuando el equipo aprueba desde la cola o el aviso sale de la pausa | La misma migración, `-- reemplaza: empleo.exponer_aviso(uuid)` | RF-TAL-09, RF-TAL-07 |
| **El relleno de lo que ya existe:** para cada versión con alguna postulación, sus opciones salen de `empleo.aviso_version.contenido` (la versión que aceptó, que guarda las opciones por id) y el nombre, del `nombre_publico` de hoy, el único que hay | La misma migración | RF-TAL-09 |
| **La postulación lo lee:** `empleo.mi_postulacion` suma `nombrePublico` y `opcion` (sueldo, moneda, unidad, horas y días), uniendo por `aviso_publicado_id` y `numero_de_version_del_aviso` y eligiendo la opción por `opcion_publicada_id`. Los decimales salen de `nucleo.moneda` | La misma migración, `-- reemplaza: empleo.mi_postulacion(uuid)` | RF-TAL-09, RF-TAL-03 |
| **El contrato:** `MiPostulacion` suma `nombrePublico: string \| null` (el mismo nombre de campo que la ficha pública) y `opcion: OpcionAceptada`, que es `OpcionPublica` sin `personas`. `MiPostulacionEnLista` no cambia | `modulos/empleo/contratos/postulacion.ts` y `aviso.ts` | RF-TAL-09 |
| **La ruta:** `/api/talento/mis-postulaciones/{id}` arma los dos campos, con el sueldo en los decimales de su moneda, como la ficha pública (`conDecimales`) | `modulos/empleo/servidor/rutas-de-postulaciones.ts` | RF-TAL-09, RF-TAL-03 |
| **La pantalla:** bajo el título, «nombre, distrito» o «Negocio de una persona, distrito», como texto. La tarjeta «El aviso» dice el pago grande con `sueldoDeOpcion` y debajo `detalleDeOpcion`, y sigue «Ver el aviso». Sin textos nuevos: usa los de la ficha | `aplicaciones/talento/src/rutas/una-postulacion.tsx` | RF-TAL-09, RF-TAL-07, EX-08, EX-19 |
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
     seguridad por fila, y `mi_postulacion` corre como la persona: leerlo
     pediría abrir el negocio desde la cuenta de la persona.
   - Se rompe si: una publicación nueva entra por un camino que no pasa por
     `exponer_aviso`. La prueba «cada versión publicada tiene su foto» lo
     detecta.
2. **El relleno usa el nombre de hoy.** Ninguna tabla guarda el nombre que
   tenía cada versión vieja. Se rompe si un negocio cambió su nombre antes
   de esta ronda: su postulación vieja dice el nombre nuevo. Es lo mismo
   que hoy dice la ficha.
3. **La tarjeta no dice cuántas personas busca.** `OpcionAceptada` no trae
   `personas`: es lo que aceptó la persona, no el aviso entero.
4. **El nombre va como texto, sin enlace.** La página pública del negocio no
   existe.

## Pruebas

Primero cada prueba, que falla; después el código. Todas nombran RF-TAL-09.

| Capa | Archivo | Casos |
|---|---|---|
| Base | `paquetes/base/pruebas/postular.test.ts`, en su bloque RF-TAL-09 | El negocio corrige el aviso a S/ 1,250.00 y la persona sigue leyendo 1300.00 con sus horas y días. El aviso se cierra y sigue igual. Con RUC de persona natural, `nombrePublico` es null (RF-TAL-07). El negocio cambia de nombre y la postulación sigue con el de antes. Otra persona sigue recibiendo CV043. Cada versión publicada tiene su foto, también la que aprueba el equipo y la que sale de la pausa. El relleno llena las versiones con postulaciones |
| Servidor | `aplicaciones/servidor/pruebas/postulaciones.test.ts` | La respuesta trae `nombrePublico` y `opcion`, con el sueldo en los decimales de su moneda y cumple el contrato. El 404 entre personas no cambia (`postulaciones-entre-personas.test.ts`) |
| Punta a punta | `aplicaciones/talento/pruebas-e2e/una-postulacion.e2e.ts` | Rosa postula, el negocio corrige el pago por la API, Rosa abre su postulación y ve el nombre con el distrito, «S/ 1,300.00 al mes» y sus horas y días |
| Datos al límite | `aplicaciones/talento/pruebas-e2e/datos-al-limite.e2e.ts` | El puesto, el nombre y el pago más largos no se salen de su caja a 360 y 1280 px |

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
  `statement_timeout` arriba; el relleno lee solo las versiones con
  postulaciones.

## Qué no cambia

- Postular, la lista de Mis postulaciones y lo que ve el negocio.
- La ficha y la lista públicas (RF-TAL-07).
- Lo que pasa al corregir, pausar o cerrar un aviso, salvo que ahora deja su
  foto.
- Ningún módulo además de `empleo`; no se lee nada nuevo de `control`.

## Skills y revisores

- Skills: `base-de-datos` (la tabla y la migración), `dinero-y-leyes` (el
  sueldo con los decimales de su moneda), `ruta-de-api`, `pantalla` y
  `textos`.
- Revisores: `revisor-de-base`, `revisor-privacidad` y
  `revisor-de-pantallas`.
- Pide `/revision-adversaria`: cambia una función SECURITY DEFINER, toca lo
  que la persona ve del negocio (RF-TAL-07) y cambia `exponer_aviso`, por
  donde pasa cada publicación.
