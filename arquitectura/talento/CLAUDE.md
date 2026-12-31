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
4. La maqueta navegable, `prototipos/talento/`: manda en el diseño de toda
   pantalla de Talento. Abajo, «La maqueta que manda».

## Qué es de Talento

| Qué | Dónde |
|---|---|
| Requerimientos y sus casos de prueba | `RF-TAL.md` |
| Decisiones y su porqué | `propuestas/` |
| Especificación, plan y tareas de cada ronda | `rondas/` |
| La web | `aplicaciones/talento/` |
| El módulo: avisos, postulaciones y la cola del equipo | `modulos/empleo/`, explicado en `../modulos/empleo.md` |
| Las rutas del servidor | `aplicaciones/servidor/src/talento.ts` |
| Los textos | `paquetes/textos/catalogo/es-PE/talento.json`, y los del CV a toques (`/cv`), en `talento-cv.json` |
| Las tablas | el esquema `empleo`, en las migraciones de `paquetes/base/migraciones-talento-comunidad/`, que llegan solo a la base de Talento (cambio del 20-dic-2026; antes, `paquetes/base/migraciones/`, que ya no recibe ninguna) |
| El diseño que manda | `prototipos/talento/`, la maqueta navegable (cambio del 29-dic-2026; antes, `prototipos/talento-rediseno/`) |
| La publicación de talento.coddvisor.com | `.github/workflows/desplegar-talento-real.yml`: cada vez que terminan los «Cimientos del monorepo» de `main`, publica la versión más nueva que esté en verde, si cambió la web, las funciones o el Worker. También se lanza a mano. Una unión no cancela a otra, nunca va hacia atrás, y una corrida vieja no se repite: se lanza una nueva (cambio del 31-dic-2026; antes cada unión cancelaba la publicación anterior). La maqueta de `prototipos/talento/` ya no se publica: es el diseño a seguir, no la web |

`../modulos/empleo.md` se queda junto a los demás módulos: todo módulo se
explica en `../modulos/`, y así lo esperan la skill `modulo` y el subagente
`arquitecto`.

## La maqueta que manda

**Manda `prototipos/talento/`, la maqueta navegable, en todas las pantallas.**
Lo decidió FA el 29-dic-2026 (hora del Perú).

- **Por qué.** Había dos maquetas. Esta página mandaba a partir de
  `prototipos/talento-rediseno/`, y las pantallas se construyeron con ella o
  con el lienzo de R36. FA comparó lo publicado con la navegable y no se
  parecían. Con dos maquetas, cada ronda elegía la suya.
- **Qué cambia.** Una pantalla nueva o rehecha se pone al lado de la
  navegable, a 375 y a 1440 px, en claro y en oscuro, y FA ve las dos antes de
  unir. Lo ya publicado se acerca por partes, en la ronda R59. Donde el lienzo
  de R36 y la navegable dicen algo distinto, manda la navegable.
- **La maqueta manda en cómo se ve, no en lo que hace.** Una función que la
  maqueta dibuja y Talento no tiene espera su ronda: la pantalla no la
  promete ni pone datos de ejemplo.
- **Una regla le gana a la maqueta** si chocan en accesibilidad, privacidad,
  una ley o las reglas de marca. Se construye lo que dice la regla y la
  solicitud dice el choque a la vista. Los que ya se conocen:
  - el ícono de Google va con su logo oficial, no con el dibujo de la maqueta
    (`CLAUDE.md` de la raíz, «Idioma y trato»);
  - las fechas de las pantallas van en palabras, como la maqueta («Lunes 25 de
    enero»), pero lo que sale de Talento y los campos de fecha siguen en cifras
    (EX-19). (Cambio del 30-dic-2026, decisión de FA: antes, todas en cifras.);
  - el borde de una píldora sin elegir llega a 3 a 1 (EX-18), aunque en la
    maqueta sea más claro;
  - «Volver» suelto es el botón discreto, sin subrayado (EX-18).
- **Si producción resuelve algo distinto a propósito**, cambia también la
  navegable, para que no vuelva a haber dos diseños.
- **`prototipos/talento-rediseno/` ya no manda.** No se parte de ella ni se le
  suman pantallas. Queda como archivo (FA, 29-dic-2026). Se descartó borrarla:
  `prototipos/talento/vitrina.css` copia de ahí parte de sus estilos y varias
  pruebas de `sistema/herramientas/` la abren.
  Las rondas y los requerimientos escritos antes la nombran como «la maqueta
  aprobada»: son la historia de lo que se decidió entonces.

(Cambio del 29-dic-2026, decisión de FA. Antes mandaba
`prototipos/talento-rediseno/`, aprobada por la fundadora el 7-dic-2026.)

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
(`../propuestas/bases-por-producto.md`, RNF-DIS-04). Las 9 tablas del ERP que
hoy están en la de Talento (6 de medios de cobro y 3 de los módulos) salen en
el paso 11 de esa propuesta, cuando exista la otra. (Cambio del 20-dic-2026:
antes decía que Talento compartía la base con el sistema.)

Cada migración dice a qué base llega por su carpeta
(`../bases/02-base-de-datos.md`, BD-15, regla 6). Lo de Talento va en
`paquetes/base/migraciones-talento-comunidad/`. Lo que necesitan las dos
bases, como una función de las cuentas o una fila de permisos, va en
`paquetes/base/migraciones-comun/`. Si una migración de Talento cae en la
carpeta equivocada, la máquina la frena y dice a cuál moverla. (Cambio del
20-dic-2026, plan «Cada migración dice para qué base es»: antes todas iban en
`paquetes/base/migraciones/`, una sola cadena que llegaba a la base de
Talento.)

## Dónde estaban antes

Hasta el 8-dic-2026, `RF-TAL.md` vivía en `../requerimientos/` y las
propuestas de Talento en `../propuestas/`, con el mismo nombre de archivo. Las
migraciones selladas los citan con esa ruta y no se editan (BD-15): busque el
archivo por su nombre.
