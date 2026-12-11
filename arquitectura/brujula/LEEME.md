# La brújula de Coddvisor

**Estado:** Propuesta del 11-dic-2026, a aprobar por un administrador del
repositorio (`arquitectura/bases/06-antes-de-unir.md`, «Quién aprueba»).

**Para quién es:** para el equipo que programa y para toda sesión de Claude,
antes de diseñar o programar cualquier pantalla, función o tabla de
Coddvisor. Dice **el porqué y qué se prioriza**. Las bases
(`arquitectura/bases/`) siguen diciendo cómo se construye, y los
requerimientos (`arquitectura/requerimientos/`) qué hace cada cosa. Si esta
brújula choca con alguno, el choque se señala y se cambia a la vista, nunca
se salta (sección 0).

Si tiene un minuto, lea la sección 1. Si va a construir algo, lea además la
sección 20.

## Índice

Cada sección vive en su propio archivo, para que una sesión lea solo lo que necesita.

0. [Cómo leer esta brújula](00-como-leer-brujula.md)
1. [La versión de un minuto](01-version-un-minuto.md)
2. [El problema: la dueña del cuaderno](02-problema-duena-cuaderno.md)
3. [Misión, visión y la promesa](03-mision-vision-promesa.md)
4. [Para quién: el embudo y los regímenes](04-para-quien-embudo-regimenes.md)
5. [Propuesta de valor](05-propuesta-valor.md)
6. [Las ventajas competitivas](06-ventajas-competitivas.md)
7. [Principios de producto](07-principios-producto.md)
8. [Cómo engancha: el consejero, la constancia, las prácticas comparables, los logros y el camino de crecimiento](08-como-engancha-consejero-constancia.md)
9. [Aprender de miles de negocios](09-aprender-miles-negocios.md)
10. [Estética e identidad](10-estetica-e-identidad.md)
11. [El producto por olas](11-producto-olas.md)
12. [Lo que va alrededor](12-lo-que-va-alrededor.md)
13. [El modelo de ingresos](13-modelo-ingresos.md)
14. [Los números honestos](14-numeros-honestos.md)
15. [Prioridad número uno: el motor de llegada](15-prioridad-numero-uno-motor.md)
16. [Impacto social](16-impacto-social.md)
17. [Datos y ley](17-datos-ley.md)
18. [Lo que nunca haremos](18-lo-que-nunca-haremos.md)
19. [Afirmaciones corregidas](19-afirmaciones-corregidas.md)
20. [Cómo usar esta brújula al construir](20-como-usar-brujula-construir.md)
21. [Decisiones abiertas y cambios a reglas que esta brújula pide](21-decisiones-abiertas-cambios-reglas.md)
22. [Glosario](22-glosario.md)
23. [Fuentes](23-fuentes.md)

## Cómo se actualiza la página

La brújula es un documento vivo: cambia cada vez que el equipo decide algo.
La fuente de la verdad son estos archivos `.md`. La página privada del equipo
(un artefacto de Claude) se arma desde ellos y nunca se edita a mano, para
que nunca digan cosas distintas.

1. Cambie la sección que corresponde, en su rama y por solicitud, como
   cualquier cambio. Mueva el sello que cambió: lo que era [ABIERTO] pasa a
   [DECIDIDO, fecha] y se anota en la sección 21.
2. Ya unida a `main`, arme la página:
   `node herramientas/brujula-pagina.mjs <carpeta de salida>`. Deja tres
   archivos: `index.html` (copia de `pagina.html`), `brujula.json` (las
   secciones, con la cuenta de sellos) y `cambios.json` (el historial de esta
   carpeta según git).
3. Una sesión de Claude los publica sobre el mismo artefacto, sin cambiar su
   dirección: «Actualiza la página de la brújula». Las notas de investigación
   privadas (`notas.json`) no viven en el repositorio: se quedan en el
   artefacto y la página las sigue mostrando.

La portada no se escribe a mano. La misión sale de la cita de la sección 3 y
los planes, de la tabla 13.2. Lo único aparte es `portada.json`: quién llega
a cada plan y las tres cifras grandes, cada una con la sección que la
sostiene. Si una cifra ya no está en su sección, o la tabla cambia de planes,
el comando se detiene y la prueba de `herramientas/brujula-pagina.test.ts`
falla: un dato vive en un solo lugar, como pedía Codd (sección 3).
