# R23 La web sin Zod: las tareas

Autor: FA
Fecha: 2026-12-20

Una sola solicitud de código, después de que este plan esté en `main`, y antes
de las pantallas que suman peso (`plan.md`, «El orden de unión»). Cada tarea
empieza por su prueba. Una prueba que se escribe antes que su código entra
marcada como falla esperada, y la tarea que la cumple le quita la marca. Cada
commit deja `pnpm verificar` en verde, y un commit ordena o cambia lo que hace,
nunca los dos: T4 ordena, T5 a T7 cambian. T1, T2 y T3 pueden ir a la vez,
porque no comparten archivos.

Antes de T1 y de T4, el que construye hace `git fetch` y mira si #552 ya está
en `main`: cambia una línea de T4 y una de T6 (sus frases van en su propia
entrada, `@coddvisor/empleo/contratos/frases`; `valores.ts` no las lleva).

- [x] T1 La guardia contra el regreso de Zod: la función
  `aplicaciones/talento/herramientas/zod-en-la-web.ts`, que construye la web con
  la API de Vite y devuelve los módulos de `zod`, `@hono/zod-openapi` y
  `@asteasolutions/zod-to-openapi` que entraron, con el archivo propio que los
  importa; y `aplicaciones/talento/src/sin-zod.test.ts`, con dos pruebas: la web
  de hoy no lleva Zod (falla esperada, porque hoy lo lleva) y una web con un
  esquema importado a propósito (`Aviso`, desde `@coddvisor/empleo/contratos`,
  en una entrada mínima y no en la web entera) hace que la guardia diga el
  contrato. Cada una de las dos pruebas lleva su tiempo máximo explícito,
  `TIEMPO_MAXIMO_DE_CONSTRUCCION` = 120 s, escrito una vez: construir una web
  tardó de 2 a 26 s medido con la máquina cargada y `vitest` da 5 s por
  defecto (`plan.md`, decisión 3). Si el tiempo se agota, el mensaje dice que
  se agotó el tiempo, no que entró Zod. Cumple: RF-TAL-27.
  Hecho cuando: la segunda pasa, la primera falla como se espera y su mensaje
  nombra `modulos/empleo/contratos/aviso.ts`, y ninguna de las dos pasa de
  120 s corriendo `pnpm verificar`. (hecha por FA, 2026-12-20)
- [x] T2 Los límites de hoy y la entrada nueva, como pruebas:
  `modulos/empleo/pruebas/valores.test.ts` con los bordes de perfil, mensaje,
  opción, hora y celular, la modalidad y los motivos de entrada, escritos
  contra lo que exporta `@coddvisor/empleo/contratos` hoy; y
  `modulos/empleo/pruebas/entrada-de-valores.test.ts`, con marca de falla
  esperada porque `./contratos/valores` no existe todavía: importa
  `@coddvisor/empleo/contratos/valores` por el nombre del paquete (falla si
  `exports` no la trae), comprueba que cada nombre es el mismo valor que da
  `@coddvisor/empleo/contratos` (falla si `publico.ts` deja de reexportarla) y
  que `valores.ts`, leído como texto, no tiene ninguna importación.
  Cumple: RF-TAL-27.
  Hecho cuando: `valores.test.ts` pasa sin tocar ningún código de producto y
  `entrada-de-valores.test.ts` falla como se espera. (hecha por FA, 2026-12-20)
- [x] T3 La modalidad que falta, como prueba de punta a punta: en
  `aplicaciones/talento/pruebas-e2e/entrevista.e2e.ts`, sin elegir modalidad,
  «Invitar» marca el campo, el foco va a él, sale el texto
  `talento.entrevista_negocio.falta_modalidad` y no se manda nada. Cumple:
  RF-TAL-27. Hecho cuando: pasa con el código de hoy. (hecha por FA, 2026-12-20)
- [x] T4 Ordenar: `modulos/empleo/contratos/valores.ts` con los ocho valores, las
  listas `MODALIDADES_DE_ENTREVISTA` y `MOTIVOS_DE_ENTRADA` y
  `esModalidadDeEntrevista`; `aviso.ts`, `entrevista.ts`, `equipo.ts`,
  `mensaje.ts` y `postulacion.ts` los importan de ahí (con `z.enum(lista)`),
  `publico.ts` reexporta `valores.ts` y `package.json` de empleo suma
  `./contratos/valores`. Si #552 ya está en `main`, `package.json` suma
  también `./contratos/frases` (`valores.ts` no la toca: sigue sin
  importaciones). Necesita: T2. Cumple: RF-TAL-27.
  Hecho cuando: `valores.test.ts` pasa sin cambiarla, `entrada-de-valores.test.ts`
  pierde su marca de falla esperada y pasa, y `pnpm tipos` y las pruebas de
  `modulos/empleo` y de `aplicaciones/servidor` pasan sin tocar sus archivos. (hecha por FA, 2026-12-20)
- [x] T5 La modalidad de la entrevista sin Zod: `entrevista-del-negocio.tsx` usa
  `esModalidadDeEntrevista` en vez de `ModalidadDeEntrevista.safeParse`, con la
  misma marca y el mismo texto. Necesita: T3, T4. Cumple: RF-TAL-27.
  Hecho cuando: la prueba de T3 pasa sin cambiarla. (hecha por FA, 2026-12-20)
- [x] T6 Las pantallas importan de la entrada nueva: `perfil.tsx`,
  `rutas/editar-aviso.tsx`, `conversacion.tsx`, `entrevista-del-negocio.tsx` y
  `rutas/equipo.tsx` toman sus valores de `@coddvisor/empleo/contratos/valores`,
  y en `conversacion.tsx`, `entrevista-del-negocio.tsx` y `rutas/equipo.tsx` las
  importaciones de solo tipos pasan a `import type { … }`. Si #552 ya está en
  `main`, `opciones.ts` importa las frases de `@coddvisor/empleo/contratos/frases`.
  Necesita: T1, T5. Cumple: RF-TAL-27.
  Hecho cuando: la guardia de T1 pasa sin su marca de falla esperada, y la
  solicitud anota los bytes de `index-*.js` antes (922 782 en `main` del
  20-dic) y después (unos 524 000 con Zod fuera). (hecha por FA, 2026-12-20)
- [x] T7 El techo de 570 KiB: `peso.e2e.ts` declara `TECHO = 570 * 1024`, con la
  fecha de la medición y el peso medido, borra `PESO_DE_MAIN` y
  `MARGEN_DE_R12`, corrige su comentario (ya no dice que sacar Zod baja a 300
  KiB) y sube el caso de «más JavaScript» de 70 a 100 KiB. Necesita: T6.
  Cumple: RF-TAL-27, EX-20.
  Hecho cuando: las tres páginas pasan con 570 KiB y el caso de más JavaScript
  sigue frenando. (hecha por FA, 2026-12-20)
- [x] T8 Ordenar los documentos que no esperan a nadie: los textos que
  todavía prometen que sacar Zod baja a los 300 KiB o dicen otra cifra dicen lo
  medido. Son `propuestas/talento-primer-lanzamiento.md` (línea 78) y la fila de
  Zod de `r21-la-apertura/especificacion.md` (892 de 902 KiB), y una línea en
  `.claude/skills/pantalla/SKILL.md` y en `arquitectura/modulos/empleo.md`: los
  valores de un contrato que la web usa se importan de
  `@coddvisor/empleo/contratos/valores`. La nota «a aprobar por la fundadora»
  de RF-TAL-27 no se toca: la quita quien la aprueba. Necesita: T7. Cumple:
  RF-TAL-27.
  Hecho cuando: los cuatro documentos dicen lo medido, y `pnpm funciones` y
  `pnpm verificar` pasan. (hecha por FA, 2026-12-20)
- [x] T9 Ordenar los documentos de R12, después de que se una #550, que escribe
  en ese plan: `r12.../especificacion.md` (línea 210) y `r12.../plan.md`
  (líneas 29 y 275) dicen lo medido en vez de los 300 KiB. Si #550 no se ha
  unido, esta tarea espera y no se marca. Necesita: T8. Cumple: RF-TAL-27.
  Hecho cuando: `rg "300 KiB"` en `arquitectura/talento` solo encuentra la meta
  sin fecha, y `pnpm funciones` y `pnpm verificar` pasan. (hecha por FA, 2026-12-20)
