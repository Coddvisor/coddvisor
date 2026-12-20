# Coddvisor Talento: instrucciones para toda sesión de trabajo

En este repositorio viven dos productos: el sistema de gestión para negocios y
Talento, la bolsa de trabajo de talento.coddvisor.com. Esta carpeta reúne todo
lo escrito de Talento. Léala antes de tocar cualquier parte de Talento, sea
código o documento.

Talento cumple el `CLAUDE.md` de la raíz y las bases de `../bases/`. Lo de
aquí se suma a eso; no lo reemplaza.

## Por dónde empezar

1. `RF-TAL.md`, en esta carpeta. Arriba está la constitución: los nueve
   principios que valen para todo Talento y cómo se comprueba cada uno.
   Después, cada requerimiento con sus casos de prueba.
2. `propuestas/`: lo que se decidió y por qué. `propuestas/talento.md` es la
   principal.
3. `rondas/`: la especificación, el plan y las tareas de cada ronda, en el
   formato común de todo el repositorio (`../funciones/LEEME.md`).
4. La maqueta `prototipos/talento-rediseno/`: el diseño que aprobó la
   fundadora el 7-dic-2026. Toda pantalla parte de ella. Si producción
   resuelve algo distinto, la maqueta cambia también, para que no haya dos
   diseños.

## Qué es de Talento

| Qué | Dónde |
|---|---|
| Requerimientos y sus casos de prueba | `RF-TAL.md` |
| Decisiones y su porqué | `propuestas/` |
| Especificación, plan y tareas de cada ronda | `rondas/` |
| La web | `aplicaciones/talento/` |
| El módulo: avisos, postulaciones y la cola del equipo | `modulos/empleo/`, explicado en `../modulos/empleo.md` |
| Las rutas del servidor | `aplicaciones/servidor/src/talento.ts` |
| Los textos | `paquetes/textos/catalogo/es-PE/talento.json` |
| Las tablas | el esquema `empleo`, en las migraciones de `paquetes/base/migraciones/` |
| El diseño aprobado | `prototipos/talento-rediseno/` |
| La publicación de talento.coddvisor.com | `.github/workflows/desplegar-talento-real.yml`: publica sola al unir a `main` un cambio de la web, las funciones o el Worker, y también se puede lanzar a mano (cambio del 17-dic-2026; antes, solo a mano). La maqueta de `prototipos/talento/` ya no se publica |

`../modulos/empleo.md` se queda junto a los demás módulos: todo módulo se
explica en `../modulos/`, y así lo esperan la skill `modulo` y el subagente
`arquitecto`.

## Qué se comparte con el sistema

Talento usa los cimientos del sistema: las cuentas y los roles
(`modulos/identidad`), el núcleo de la base (`paquetes/base`,
`paquetes/nucleo`), el servidor, los componentes (`paquetes/ui-web`) y los
colores (`paquetes/tokens`). Un cambio en un cimiento se piensa para los dos
productos, porque los dos lo sienten.

Lo que no se comparte es la base real. La de Talento es
`coddvisor-talento-comunidad`. Hasta el 20-dic-2026 se llamó
`coddvisor-talento`, como el programa de Cloudflare y la cookie, que conservan
ese nombre. Guarda el registro original de las cuentas y los negocios y lo de
Talento; después guardará la comunidad. La del ERP es `coddvisor-gestion`, que
todavía no existe.
Así, si Talento se satura o se cae, las tiendas siguen vendiendo
(`../propuestas/bases-por-producto.md`, RNF-DIS-04). Las 6 tablas de medios de
cobro que hoy están en la de Talento salen cuando exista la otra. (Cambio del
20-dic-2026: antes decía que Talento compartía la base con el sistema.)

## Dónde estaban antes

Hasta el 8-dic-2026, `RF-TAL.md` vivía en `../requerimientos/` y las
propuestas de Talento en `../propuestas/`, con el mismo nombre de archivo. Las
migraciones selladas los citan con esa ruta y no se editan (BD-15): busque el
archivo por su nombre.
