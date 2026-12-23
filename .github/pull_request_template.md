<!--
Plantilla de toda solicitud de revisión de Coddvisor. Llene cada sección o diga por
qué no aplica. Las dos listas del final son copia de arquitectura/bases/06-antes-de-unir.md:
si cambia esa página, cambie también esta plantilla en el mismo cambio. Una prueba de
`npm run verificar` (sistema/herramientas/plantilla-de-solicitud.test.mjs) falla si
dejan de decir lo mismo.
Desde la terminal, `gh pr create --body` no usa esta plantilla: copie este archivo,
llénelo y páselo con `gh pr create --body-file`. En la nube, donde gh pr no anda,
por REST y en borrador: `gh api repos/{owner}/{repo}/pulls ... -F body=@cuerpo.md
-F draft=true` (la orden completa está en .claude/skills/validar/SKILL.md).
-->

## Plan

<!-- Si esta solicitud cambia código de aplicaciones/, paquetes/ o modulos/, escriba
aquí, en una línea propia, su plan ya unido a main, así: «Plan: arquitectura/funciones/<carpeta>»
o «Plan: arquitectura/talento/rondas/<rN-nombre>» (una línea por plan; la solicitud marca
como hechas sus tareas). O una salida: «Sin plan: arreglo. <motivo>» (con la prueba
que reproduce el error), «Sin plan: dependencias. <motivo>», «Sin plan: ordenar.
<motivo>» o, durante la transición, «Sin plan: empezado antes del candado». La
revisión «Plan antes del código» lo comprueba. Si no cambia código, escriba «No
cambia código». Las reglas: arquitectura/funciones/LEEME.md. -->

## Qué cambia

<!-- En palabras de dueño de negocio: qué cambia para quien usa el sistema o el sitio, y por qué. -->

## Qué decide quien aprueba

<!-- Una casilla por decisión, con la opción que se recomienda y lo que pasa si no responde.
Si no hay ninguna, escriba: «Nada: solo revisar y unir». -->

## Trabajo relacionado

<!-- Antes de abrir la solicitud: git fetch, arquitectura/propuestas/ en origin/main y
gh pr list --state all --search "<tema>". Diga qué encontró, o «Nada del tema».
Si esta solicitud corrige algo ya unido, nombre la solicitud que corrige. -->

## Cómo se comprobó

<!-- El resumen de `npm run verificar` en sistema/ (con la copia del sitio al día:
`npm run traer-sitio`) y el de `pnpm verificar` en la raíz, con su informe por
ola. Si el cambio va con uno de Coddvisor/web, nombre esa solicitud.
Diga también lo que no se pudo comprobar. -->

## Revisión independiente

<!-- Siempre: qué skills, revisores y herramientas del proyecto se usaron y qué
encontraron (CLAUDE.md, regla 8). Si otra sesión o un revisor intentó romper el
cambio: cuántos problemas encontró, cuántos se corrigieron y cuáles se descartaron,
con su motivo. -->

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
