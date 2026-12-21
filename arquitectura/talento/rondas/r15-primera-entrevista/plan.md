# R15 La primera entrevista, por llamada: el plan

Autor: FE
Fecha: 2026-12-12
Aprobó: FE, 2026-12-12

Regla decidida por FE el 2026-12-12.

La especificación está en `especificacion.md`, junto a este archivo.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| La clase de cada prefijo del RUC, cerrada por defecto | `paquetes/paises/pe/ruc.ts` (`CLASES_DEL_RUC`) | RF-TAL-14 |
| La marca del equipo sobre la dirección de un local | `control.direccion_verificada`, en `20261224090000_primera_entrevista_por_llamada.sql` (cambio del 20-dic-2026: el plan decía `20261222090000`, que es otra función, el acceso al sistema) | RF-TAL-14, RF-TAL-25 |
| La regla de la primera entrevista, que mira también si la última consulta del RUC dice «persona jurídica, activa y habida» | `empleo.es_primera_entrevista`, `empleo.motivo_sin_en_local` y `empleo.proponer_entrevista` (CV170 y CV171) | RF-TAL-14 |
| La misma regla al aceptar y al mostrar | `empleo.aceptar_entrevista` (CV171) y `empleo.mi_entrevista` (sin la dirección: `direccionPorRevisar`) | RF-TAL-14 |
| Marcar o quitar la marca | `empleo.verificar_direccion_del_local` (CV172 y CV173) y `POST /api/equipo/talento/negocios/{negocio}/locales/{local}/direccion` | RF-TAL-25 |
| Lo que ve el negocio | `empleo.seguimiento_de_postulacion` suma `primeraEntrevista` y `enLocal` | RF-TAL-14 |
| Lo que ve el equipo | `empleo.leer_caso` suma `direccionDelLocal` | RF-TAL-25 |
| Las pantallas | `entrevista-del-negocio.tsx`, `rutas/equipo.tsx` y la maqueta | RF-TAL-14, RF-TAL-25 |

## Decisiones

- **La marca guarda la huella de la dirección.**
  - Se decidió: una huella firmada con el secreto de la base
    (`nucleo.firma_del_contexto`, dentro de `empleo.huella_de_la_direccion`),
    sobre la dirección, el distrito y la división territorial, en minúsculas y
    con los espacios ordenados. Si algo de eso cambia, la marca no vale.
    (Cambio del 20-dic-2026, a aprobar por la fundadora: el plan decía «una huella SHA-256 de la
    dirección», que no es lo que se construyó.)
  - Se descartó: un SHA-256 simple, porque con una lista de direcciones
    cualquiera podría confirmar cuál se marcó, y la dirección es un dato
    personal (BD-17); e invalidar la marca con un disparador sobre el local,
    que tocaría una tabla de otro módulo.
  - Se rompe si: la dirección se reescribe igual con otra forma (una
    abreviatura): hay que volver a marcar. Y si el secreto de la base cambia:
    toda marca deja de valer y se verifica de nuevo, que es lo seguro (cerrado
    por defecto).
- **La tabla es de control y solo se anexa.**
  - Se decidió: vale la última fila; quitar la marca es otra fila.
  - Se descartó: una columna `situacion` que se edita, sin rastro.
  - Se rompe si: crece mucho por local; un índice por local y fecha lo cubre.
- **La ruta del equipo no lleva `op_id`.**
  - Se decidió: repetir lo mismo devuelve la hora de la marca anterior y no
    anexa nada.
  - Se descartó: un `op_id` por toque, que no agrega nada a una operación ya
    repetible.
  - Se rompe si: dos personas del equipo marcan y quitan a la vez; un candado
    por local las ordena.

## Pruebas

- Base: `paquetes/base/pruebas/primera-entrevista.test.ts` (RF-TAL-14 y
  RF-TAL-25).
- Perú: `paquetes/paises/pe/pruebas/peru.test.ts` (el catálogo del RUC).
- Servidor: `aplicaciones/servidor/pruebas/entrevistas.test.ts` y
  `modulos/empleo/pruebas/problema.test.ts`.
- De punta a punta: `aplicaciones/talento/pruebas-e2e/entrevista.e2e.ts`.
- Las pruebas que proponían en el local por defecto pasan a una ayuda que
  verifica la dirección antes, sin cambiar sus aserciones.

## Riesgos

- Dos personas del equipo sobre el mismo local: el candado
  `empleo.direccion|negocio|local` las ordena.
- La consulta del RUC caída: sin consulta, el negocio se trata como persona
  natural y la primera va por llamada. Si una consulta posterior deja de decir
  «persona jurídica, activa y habida», la marca no cuenta, aunque la dirección
  no cambie.
- Un negocio sin ayuda: la pantalla le dice por qué no puede invitar a su
  local.

## Qué no cambia

La aceptación, la cancelación, el celular y la dirección que ve la persona al
aceptar, y las cancelaciones que llevan a la cola.

## Skills y revisores

`base-de-datos`, `ruta-de-api`, `pantalla` y `textos`; `revisor-de-base`
para la migración.
