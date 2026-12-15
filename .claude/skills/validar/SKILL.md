---
name: validar
description: Comprueba que el código de una función de Coddvisor cumple su especificación (cada código con su prueba, cada caso cubierto, «Terminado cuando» cumplido), da un veredicto y abre la solicitud de código con su línea Plan. Es la fase 7 de las siete fases antes del código, después de /implementar. Úsela cuando la persona pida validar, revisar si está listo o abrir la solicitud de lo implementado. Solo para el monorepo nuevo (aplicaciones/, paquetes/ y modulos/ en la raíz); en sistema/ mandan sus propias reglas.
---

# Validar

Fase 7 de las siete (`arquitectura/funciones/LEEME.md`). No dé nada por listo
sin evidencia: un comando corrido y su salida leída, nunca «debería funcionar».

## 1. Corra la verificación

`pnpm verificar` en la raíz y, si el cambio toca `sistema/`, `npm run
verificar` dentro de `sistema/`. Lea el código de salida real. El informe por
ola dice qué requerimientos tienen una prueba que corrió y pasó.

## 2. Requisito por requisito

Lea la especificación del plan en curso
(`.funcion-en-curso.json` dice cuál) y,
por cada código de «Cumple», muestre:

- qué prueba o pruebas lo nombran;
- si corrieron y pasaron en esta verificación;
- si cubren **todos** los casos del requerimiento («Casos que cubre su
  prueba»), o cuáles faltan. El informe por ola no sabe esto: basta una prueba
  con el código para que cuente.

Un código de una regla de las bases (BD-01, EX-10) se valida igual: qué prueba
o qué revisión de `pnpm verificar` demuestra que se cumple.

Después, cada línea de «Terminado cuando» con su evidencia, y las tareas de
`tareas.md` que quedaron marcadas.

## 3. Lo que ninguna prueba vio

Responda con evidencia, como pide «Antes de decir listo»:

1. **Dos a la vez:** ¿qué pasa si dos personas o dos cajas escriben lo mismo en
   el mismo instante?
2. **Un servicio caído:** ¿qué pasa si lo de fuera no responde hoy?
3. **Una persona sin ayuda:** ¿completa el flujo alguien que nunca usó un
   programa de gestión?

Si el cambio toca dinero, tablas, migraciones, permisos, datos personales o
sincronización, corra `/revision-adversaria` antes de seguir.

## 4. El veredicto

Diga en una línea si la especificación está cumplida, y si no, qué falta. Si
falta algo, la fase que toca es `/implementar` (o `/especificar` en modo
cambio, si la especificación estaba mal).

## 5. Abra la solicitud de código

Con la especificación cumplida y la verificación en verde, abra la solicitud
con la plantilla de `.github/pull_request_template.md`, llena, con `gh pr
create --body-file`.

En la nube `gh pr` no anda (usa GraphQL, y el entorno solo deja REST). Ahí se
abre por REST, en borrador, con la plantilla llena en un archivo:

```bash
gh api repos/{owner}/{repo}/pulls -f head=<su-rama> -f base=main -f title="…" -F body=@cuerpo.md -F draft=true
```

Para corregir después el título o la descripción:

```bash
gh api -X PATCH repos/{owner}/{repo}/pulls/<n> -f title="…" -F body=@cuerpo.md
```

La pared deja abrirla solo en borrador y desde su rama `claude/…`, y
cambiarle solo `title` y `body`. El archivo del texto va en su copia de
trabajo, y no puede ser de los que el repositorio ignora (`.env`,
`*.local.md`): el repositorio es público. Bórrelo después de abrirla, sin
subirlo.

La plantilla lleva:

- en la sección «Plan», una línea propia con la carpeta del plan
  (`Plan: arquitectura/funciones/<carpeta>` o
  `Plan: arquitectura/talento/rondas/<rN-nombre>`), o la línea `Sin plan: …` de la
  salida que se declaró. La solicitud marca como hechas las tareas que hizo,
  y no cambia la especificación ni el plan;
- en «Cómo se comprobó», lo de los pasos 1 a 3, con lo que no se pudo
  comprobar;
- en «Revisión independiente», lo que encontró `/revision-adversaria` o «No
  hubo».

Después de abrirla, borre `.funcion-en-curso.json`: la próxima tarea empieza
con `/implementar`. Una sesión nunca une ni aprueba: la une un administrador.
