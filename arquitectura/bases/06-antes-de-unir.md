# Antes de unir un cambio a `main`

Lista corta. Quien propone el cambio la responde en la solicitud de revisión;
quien revisa la comprueba.

## Quién aprueba

Aprueba cualquier administrador del repositorio: una persona del equipo con el
rol de administrador en GitHub, también quien abrió la solicitud. GitHub no deja
aprobar con una revisión la solicitud propia, por eso `main` no le exige
aprobaciones: quien la abrió la revisa con esta lista y la une. Lo que GitHub sí
exige es que pase la revisión automática.

Unir es la última aprobación. Desde el 2-dic-2026, lo que corre al unir
(migraciones a la base real, el servicio, el repartidor, Talento) no espera otra
aprobación en GitHub: si la revisión pasa, se publica solo
(`arquitectura/propuestas/publicar-al-unir.md`). Por eso esta lista se revisa
antes de unir, no después.

**La unión automática.** Un administrador puede activarla en una solicitud
(«Enable auto-merge»): GitHub la une solo cuando pasan las tres revisiones
obligatorias, sin que nadie espere mirando. El botón aparece si el repositorio
lo permite (Settings, General, «Allow auto-merge»). Activarla es unir, así que vale lo
mismo que arriba:

- Se activa después de revisar la solicitud con esta lista, no al abrirla.
- Si entra un cambio después, GitHub la deja activada: quien la activó lo revisa
  o la quita.
- No se activa si la solicitud toca una migración, la preparación de la base de
  Talento, las copias de respaldo o la carga del padrón. Sus ensayos solo corren
  en esos casos, no son obligatorios, y GitHub no los esperaría.
- La activa una persona. Una sesión de Claude, no: es unir.

(Cambio del 23-dic-2026: antes había que esperar a que terminaran las revisiones
para unir a mano. Ese día la revisión obligatoria de `sistema/` empezó a esperar
también al ensayo en Supabase, para que la unión automática no se le adelante.)

Vale para todo lo que antes aprobaba solo el fundador: unir una solicitud,
cambiar una regla o la pared (`.claude/`), corregir una migración (BD-15),
publicar un contrato, lanzar a mano un flujo del entorno `base-real` y pedir
un gasto. Donde una página, una guía o un comentario
anterior a este cambio nombra al fundador como quien aprueba o decide, desde el
2-dic-2026 es un administrador. Las notas con fecha quedan como historia de
quién aprobó entonces, las migraciones ya selladas no se editan, y las guías
escritas para el fundador las sigue cualquier administrador.

Una sesión de Claude no aprueba ni une: es una herramienta, no una persona del
equipo, y la pared se lo niega. (Cambio del 2-dic-2026: antes aprobaba solo el
fundador.)

## Lo que revisa la máquina

- [ ] `npm run verificar` pasa en `sistema/` (tipos, reglas del código, valores
      fijos, candados, reglas de la base y pruebas).
- [ ] `pnpm verificar` pasa en la raíz (el monorepo nuevo: formato, tipos,
      valores fijos, pruebas y el informe por ola de los requerimientos).
- [ ] Si hay una migración nueva en `sistema/`, está sellada con
      `npm run candado` y su fecha va después de la última migración de
      `main` (CT-01).
- [ ] Si hay una migración nueva en `paquetes/base`, está en la carpeta de
      su base: `migraciones-comun/`, `migraciones-talento-comunidad/` o
      `migraciones-gestion/`, nunca en `migraciones/`, que está cerrada (02,
      BD-15, regla 6). `pnpm candado` selló las dos bases, su fecha va después
      de lo último de `main` en cada base que la recibe (CT-01) y `pnpm foto`
      rehízo las dos fotos del esquema (BD-15).
- [ ] Si cambió un vector de un contrato en borrador, está sellado con
      `npm run contratos:sellar`. Publicar uno es un cambio aparte.
- [ ] La revisión «Plan antes del código» pasa: si la solicitud cambia código
      de `aplicaciones/`, `paquetes/` o `modulos/`, nombra su plan (`Plan: …`)
      o su salida (`Sin plan: …`).

(Cambio del 20-dic-2026, plan «Cada migración dice para qué base es»: antes
había una sola casilla para toda migración nueva, con un solo sello y una sola
foto, y «¿Cada tabla nueva va en la base de su producto?» la respondía entera
una persona. Ahora la carpeta, los sellos y las fotos los revisa la máquina, y
a la persona le queda si la lista de destinos le da a cada esquema el dueño
correcto.)

## Lo que responde una persona

**Para crecer**
- [ ] ¿Funciona igual con un cliente que con cien mil? ¿Con un local que con cincuenta?
- [ ] ¿Alguna consulta puede traer una lista sin límite?
- [ ] Si mañana entra un segundo país, ¿hay que tocar este código?

**Nada fijo**
- [ ] ¿Quedó algún valor que podría ser distinto para otro cliente, país,
      rubro, plan o fecha? ¿Algún texto, color o formato escrito a mano?
- [ ] ¿Las reglas que dependen de una ley se leen con la fecha del hecho?

**Datos**
- [ ] ¿Se puede repetir la operación sin duplicar nada?
- [ ] ¿Algo se edita o se borra que debería anexarse o cambiar de estado?
- [ ] ¿Las pantallas esconden lo `eliminado` y los reportes cuentan solo lo `activo`?
- [ ] ¿La operación ocurre entera en una transacción?
- [ ] ¿Hay datos personales nuevos? ¿Están marcados?
- [ ] ¿Guarda o manda un dato personal a un lugar nuevo? El inventario
      (`arquitectura/consultas/datos-personales.json`) lo dice en el mismo cambio.
- [ ] ¿Cada esquema o tabla nueva tiene en `paquetes/base/destinos.ts` el
      dueño que escribe sus filas (02, BD-15, regla 6)?

**Para la persona que lo usa**
- [ ] ¿Lo entiende alguien que nunca usó un programa de gestión?
- [ ] ¿Se llega a la tarea más frecuente en tres toques o menos?
- [ ] ¿Cada error dice qué pasó y qué hacer?
- [ ] ¿Se probó en un teléfono de gama baja, en claro y en oscuro, y sin internet si es la caja?

**Fronteras**
- [ ] ¿El módulo toca solo sus tablas?
- [ ] ¿Cambió algo que ve el exterior (protocolo de la caja, interfaz pública)?
      Entonces lleva versión nueva.

**Requerimientos**
- [ ] ¿Cada prueba nueva que cumple un requerimiento nombra su código? ¿Cubre
      todos sus casos, o la solicitud dice cuáles faltan?

**Skills y herramientas**
- [ ] ¿Se usaron las skills, los revisores y las herramientas del proyecto que
      le tocan a este cambio (CLAUDE.md, regla 8)? ¿«Revisión independiente»
      dice cuáles y qué encontraron?

**Las reglas**
- [ ] ¿Alguna regla impidió una forma mejor? Entonces esta solicitud propone cambiarla.

## Cuándo se cambia una regla

Las reglas se escribieron con lo que se sabía en su momento. Cuando aparece
una herramienta o una forma mejor, se cambia la regla: la mejora no se deja de
hacer por ella. Tampoco se salta en silencio.

Se cambia en la misma solicitud que trae la mejora:

1. La descripción dice qué regla cambia, por qué ya no sirve y qué la
   reemplaza.
2. Cambian juntos el documento de `arquitectura/bases/`, su revisión
   automática y la prueba que la demuestra.
3. Se aprueba con la solicitud, como todo cambio: la aprueba un administrador
   del repositorio (arriba, «Quién aprueba»). No hace falta una propuesta
   aparte.

Una regla que protege la plata, los datos o a los clientes (el aislamiento
entre negocios, que nada se borre, que una operación ocurra entera, las llaves
fuera del repositorio) se cambia con más cuidado: la prueba muestra que la
protección sigue. (Cambio del 2-dic-2026: antes, cambiar una regla era un
trámite aparte.)
