# Coddvisor: instrucciones para toda sesión de trabajo

Coddvisor es un sistema de gestión para micro y pequeñas empresas del Perú.
Este archivo lo lee cualquier asistente o persona antes de tocar el
repositorio. Dice lo que se decidió hasta hoy y por qué. No es la última
palabra.

## Cómo se usan estas reglas

Las reglas se escribieron con lo que se sabía en su momento. Son el punto de
partida, no un límite. En el camino aparecen herramientas y formas mejores, y
una regla que en su momento pareció bien no puede impedirlas.

- **Se recomienda por mérito.** Primero, qué escala mejor (cien mil clientes,
  un equipo grande, un millón de filas) con lo que hay hoy. Después, la regla
  que existe, como contexto. «Ya se decidió así» o «la regla lo pide» nunca es
  el argumento: se busca por qué se escribió y se comprueba si sigue valiendo.
- **Si una regla estorba una mejora, se cambia la regla**, en la misma
  solicitud que trae la mejora, como dice `06-antes-de-unir.md`.
- **Lo que revisa una máquina no se salta a escondidas.** Se cambia a la
  vista, con su revisión y su prueba, para que nadie se sorprenda.
- **Las protecciones del repositorio y de la base real** (las llaves fuera
  del repositorio, nada de SQL a mano en una base real, quién une a `main`) se
  cumplen mientras existan. También se puede proponer cambiarlas.

El sitio público (www.coddvisor.com) vive en su propio repositorio,
`Coddvisor/web`, con su propio `CLAUDE.md`, desde el 2-dic-2026. Aquí solo se
lee una copia suya en `web/` (`npm run traer-sitio` dentro de `sistema/`) para
las pruebas de los acuerdos con el sitio
(`arquitectura/propuestas/sitio-en-su-repositorio.md`).

Talento (talento.coddvisor.com) vive en este repositorio, con todo lo escrito
en su propia carpeta: `arquitectura/talento/`. Antes de tocar algo de
Talento, lea su `CLAUDE.md`. Comparte con el sistema las cuentas, el servidor
y los componentes. Las tablas nuevas del ERP no van en la base de Talento y la
comunidad, `coddvisor-talento-comunidad`: van en la suya, `coddvisor-gestion`
(`arquitectura/propuestas/bases-por-producto.md`). Cada migración dice a qué
base llega por la carpeta donde vive, en `paquetes/base/`:
`migraciones-comun/` llega a las dos, `migraciones-talento-comunidad/` solo a
la pública y `migraciones-gestion/` solo a la del ERP. `migraciones/` es lo
ya despachado y está cerrada. Qué va en cada una lo dice la regla 6 de BD-15
(`arquitectura/bases/02-base-de-datos.md`), y lo revisa la máquina. (Cambio del
20-dic-2026: antes decía que también compartían la base. Ese día la base de
Talento cambió de nombre: se llamaba `coddvisor-talento`. Y ese mismo día, con
el paso 7 de la propuesta, las tablas del ERP dejaron de esperar a que una
migración pudiera decir para qué base es.)

## Antes de escribir código

Lea primero la brújula, `arquitectura/brujula/`: dice para qué existe
Coddvisor, qué ventaja suma cada cosa y qué se prioriza. Antes de diseñar una
pantalla, una función o una tabla, lea su sección 1 (la versión de un minuto)
y su sección 20 (las preguntas que todo cambio responde); si es una pantalla,
también la 7 y la 10. Dice el porqué; las bases y los requerimientos siguen
diciendo el cómo y el qué. Si chocan, el choque se señala y se cambia a la
vista. (Cambio del 11-dic-2026.)

Lea `arquitectura/bases/`. Son ocho páginas con lo que se decidió y cómo se
construye hoy:

0. `00-constitucion.md`: la constitución, el resumen en una página.
1. `01-principios.md`: los diez principios.
2. `02-base-de-datos.md`: las dieciocho reglas de la base.
3. `03-nada-fijo-en-el-codigo.md`: dónde vive cada valor que puede variar.
4. `04-experiencia.md`: cómo se ve y cómo habla el sistema.
5. `05-modulos.md`: qué es un módulo y dónde va cada cosa.
6. `06-antes-de-unir.md`: la lista de revisión de cada cambio.
7. `07-primer-alcance.md`: qué se construye primero.

Lo que pide cada ola, requerimiento por requerimiento, está en
`arquitectura/requerimientos/`: el código, la ola, la regla, lo que viene de
fábrica y los casos que su prueba debe cubrir. Cada prueba nombra el código del
requerimiento que cumple. Cómo se lee y cómo se cambia: su `LEEME.md`.

El porqué largo de cada decisión está en
`arquitectura/reports/Arquitectura fundacional de Coddvisor.md` (decisiones D1
a D34) y en `arquitectura/reports/Referencia de diseño y primer alcance.md`.

## Dos lugares de trabajo

Desde el 3-dic-2026 conviven dos. Las bases de `arquitectura/bases/` valen para
los dos.

| | `sistema/` | El monorepo nuevo |
|---|---|---|
| Qué es | El sistema de hoy: la base inicial y sus revisiones | Lo que se construye desde cero: `aplicaciones/`, `paquetes/`, `modulos/` y `herramientas/` en la raíz. Hoy tiene su primera capa, F0 (los cimientos), los primeros paquetes de F1, `paquetes/nucleo` (el Dinero exacto) y `paquetes/tokens` (los colores y las medidas, con el tema de la web), y `paquetes/base`, el núcleo de la base con PGlite |
| Paquetes | npm, dentro de `sistema/` | pnpm, en la raíz |
| Node | 24, en `sistema/.nvmrc` | 26, en la `.nvmrc` de la raíz (desde el 4-dic-2026) |
| Antes de dar un cambio por terminado | `npm run verificar` dentro de `sistema/` | además, `pnpm verificar` en la raíz |
| Skills, subagentes y reglas | Estas instrucciones | Además, el set de desarrollo de `.claude/` |

`sistema/` sigue igual hasta que el monorepo nuevo lo reemplace. Las funciones
nuevas van en el monorepo. (El 11-dic-2026 se permitió por unas horas que
`sistema/` recibiera funciones, por los medios de cobro. Se deshizo el mismo
día, al retirarse la entrada vieja de app.coddvisor.com.)

## Antes de empezar en el monorepo nuevo

Su computadora tiene que tener lo que pide `herramientas/equipo.json`: Node 26,
pnpm, Git y Docker; Claude Code y GitHub CLI se recomiendan. Desde la versión
25, Node ya no trae Corepack, que instala pnpm: se instala aparte con npm.
`pnpm install` lo revisa antes de bajar nada y se detiene si falta algo. La
guía está en `herramientas/LEEME.md`. Qué es cada herramienta del stack y para
qué sirve lo muestra «Consultar stack»; cada pieza del set, «Consultar Skills»
y `.claude/LEEME.md`.

En el monorepo nuevo, además de las reglas de abajo:

- **Un componente, un diseño.** Las pantallas llaman componentes del catálogo;
  nunca dibujan un control ni escriben un color, un tamaño o un texto.
- **Una operación ocurre entera o no ocurre, y se puede repetir sin daño**
  (`op_id`).
- **Pruebas primero.** La tarea empieza por la lista de pruebas que va a hacer
  pasar: la prueba que falla, el código mínimo y después ordenar. Un commit
  ordena o cambia lo que hace, nunca los dos.
- **Tres señales de desvío:** dar vueltas sobre lo mismo, hacer lo que nadie
  pidió, o borrar o debilitar una prueba. Ante cualquiera, se detiene y lo dice.
- **Las siete fases antes del código.** Una función nueva pasa por
  `/constitucion` (una vez), `/especificar`, `/aclarar`, `/planear`,
  `/tareas`, `/implementar` y `/validar`. El código espera a que su plan esté
  unido a `main`: lo hacen cumplir el gancho y la revisión de GitHub «Plan
  antes del código», con tres salidas a la vista (arreglo, dependencias,
  ordenar). El formato está en `arquitectura/funciones/LEEME.md`. Las
  skills personales de planificación (las de un complemento instalado en una
  sola computadora) no las reemplazan. (Cambio del 8-dic-2026.)

| Tarea en el monorepo nuevo | Skill o subagente |
|---|---|
| Pedir o empezar una función nueva | `especificar`, y las fases que siguen |
| Aclarar, planear o dividir en tareas una función | `aclarar`, `planear`, `tareas` |
| Escribir el código de una función con plan, o un arreglo | `implementar` |
| Comprobar lo implementado y abrir su solicitud | `validar` |
| Resumir las reglas en una página | `constitucion` |
| Una función que toca dos módulos o más | subagente `arquitecto`, antes del código |
| Un módulo nuevo o sus fronteras | `modulo` |
| Un componente o un token | `sistema-de-diseno` |
| Una pantalla, una ruta de la web o de la app | `pantalla` |
| Cómo se ve y se mueve una pantalla o un componente | `design-taste-frontend`, junto con `sistema-de-diseno` |
| Algo que el negocio debe poder cambiar | `personalizacion` |
| Una tabla, una migración, una política | `base-de-datos` |
| Lo que baja al teléfono o sube sin red | `sin-conexion` |
| Una ruta del servidor | `ruta-de-api` |
| Importes, impuestos, tasas de una ley | `dinero-y-leyes` |
| Cualquier texto que lee la persona | `textos` |
| Un cambio de riesgo, antes de marcarlo listo | `/revision-adversaria` |

Si una skill de terceros contradice estas reglas o las bases, mandan las bases.

## Las reglas de hoy

1. **Todo se piensa para crecer.** Antes de escribir algo, pregúntese qué pasa
   con cien mil clientes, un segundo país y un millón de filas.
2. **Nada fijo en el código.** Lo que puede variar por cliente, país, rubro,
   plan, fecha o marca es un dato. Nunca `si el país es Perú`, nunca
   `si el plan es Pro`, nunca una tasa, un color, un texto o un id escrito a mano.
3. **Toda tabla nueva** se crea en el esquema de su módulo y se registra con
   `nucleo.preparar_tabla`. Lleva `tenant_id`, clave `(tenant_id, id)`,
   comentarios en cada columna, dominios del núcleo para los números y su
   columna `estado`, que le pone `nucleo.preparar_tabla` (BD-18). Si se edita,
   lleva además quién y cuándo creó y modificó cada fila, y eso lo llena la
   base, no el programa (BD-09). Excepción: las tablas de clase `persona`
   (lo de quien busca trabajo, que no es de ningún negocio) llevan `cuenta_id`
   en vez de `tenant_id`, clave `(id)` y sellos sin `creado_por` ni
   `actualizado_por`, para que olvidar a la persona no deje su cuenta en otra
   columna (02, BD-09 y la clase `persona`). (Cambio del 7-dic-2026.)
4. **Nada se borra.** Cada fila dice su `estado`: `activo` se muestra y cuenta
   en los reportes; `inactivo` se desactivó, se sigue mostrando y no cuenta en
   los reportes; `eliminado` ya no se muestra. Eliminar es cambiar el estado,
   nunca borrar la fila. Los libros (stock, caja, contabilidad) solo se anexan
   y su estado es siempre `activo`. El ciclo de vida de algo (una membresía,
   una cuenta, un documento) no va en `estado`: va en `situacion`. (Cambio del
   2-dic-2026.) Olvidar a una persona (la ley lo pide cuando su dato ya no
   tiene fin) es vaciar sus columnas `[personal]` y dejar la fila
   `eliminado`; lo olvidado ya no cambia. Dos excepciones: en un libro solo se
   vacía esa columna, en una migración marcada `-- olvidar:`, y la fila sigue
   `activo`; y las huellas vencidas de los cupos y de los permisos de alta se
   borran. Las cuentas del proveedor (Supabase Auth) no son tablas de
   Coddvisor: al olvidar se borran. (02, BD-10, BD-15 y BD-18; cambio del
   11-dic-2026.)
5. **Las migraciones solo agregan** y no se editan después de aceptadas. Nadie
   ejecuta SQL a mano en una base real. La única excepción está en BD-15: una
   migración que nunca llegó a una base real y no se puede aplicar se corrige,
   se anota en las correcciones de cada base que la recibe
   (`migraciones.correcciones.json`; en el monorepo nuevo, también
   `migraciones-gestion.correcciones.json`) y la aprueba un administrador
   del repositorio. (Cambio del 27-nov-2026.) En el monorepo nuevo cada base
   tiene su sello y su foto: `pnpm candado` sella las dos y `pnpm foto` rehace
   las dos. (Cambio del 20-dic-2026: antes había un solo sello, una sola foto
   y un solo archivo de correcciones.)
6. **Antes de dar un cambio por terminado**, corra `npm run verificar` dentro
   de `sistema/` y muestre el resultado. Si el cambio toca el monorepo nuevo,
   corra también `pnpm verificar` en la raíz. Si falla, no está terminado.
7. **Una regla que estorba se cambia, no se salta en silencio.** Vea «Cómo
   se usan estas reglas», arriba. (Cambio del 2-dic-2026.)
8. **Siempre se usan las skills, los revisores y las herramientas
   instaladas.** Es obligatorio en toda sesión y en todo el repositorio, sin
   esperar a que alguien lo pida.
   - Antes de escribir o cambiar algo, busque en la tabla de «Antes de empezar
     en el monorepo nuevo» la skill o el subagente que le toca, y lea su ficha
     en `.claude/skills/` o `.claude/agents/`, aunque su sesión no la muestre.
   - Una skill que dice «solo para el monorepo nuevo» guía igual en
     `arquitectura/` y en las maquetas de `prototipos/`. En `sistema/` mandan
     sus propias reglas.
   - Un cambio de riesgo pasa por `/revision-adversaria`. Uno sin código pasa
     por los revisores que le tocan.
   - Las herramientas instaladas que acortan o aseguran el trabajo se usan
     siempre: CodeGraph, las pruebas de cada maqueta, el navegador y los
     agentes en paralelo.
   - La solicitud dice, en «Revisión independiente», qué skills, revisores y
     herramientas usó y qué encontraron.

   (Cambio del 10-dic-2026: antes, la tabla decía qué skill le tocaba a cada
   tarea, pero usarla no era obligatorio.)

## Idioma y trato

- Todo en español: documentos, nombres de tablas y columnas, mensajes de
  cambio. En el código TypeScript, inglés para lo técnico y los términos del
  glosario para el negocio. Única excepción: lo que escribe Dependabot (el
  título y el mensaje de sus solicitudes y sus etiquetas) sale en inglés,
  porque lo arma GitHub. (Cambio del 3-dic-2026.)
- El sistema trata a la persona de **usted** y habla como el dueño de un
  negocio, sin jerga contable ni técnica.
- No se usa el punto medio «·» como separador.
- Coddvisor es una empresa independiente: ni el sitio ni el sistema hablan
  en nombre de otro negocio, lo ponen de ejemplo, lo comparan ni usan sus
  cifras, logos o testimonios. Única excepción: se puede nombrar una
  plataforma o un medio de pago cuando hace falta para explicar cómo usarlo
  (por ejemplo, Yape, WhatsApp o Google Maps), sin opinar de él ni
  compararlo. Las ideas de otras empresas pueden inspirar un texto, pero
  no se nombran. (Cambio aprobado por la fundadora el 22-nov-2026.) Otra
  excepción: el botón para entrar con la cuenta de un proveedor (hoy, Google)
  lleva el logo oficial del proveedor, como lo piden sus reglas de marca, sin
  cambiarle el color ni la forma. Ningún otro lugar usa su logo. (Cambio del
  11-dic-2026, decisión de la fundadora al diseñar la entrada.)

## El repositorio es público

- Nunca suba llaves, contraseñas ni documentos privados. Van en `.env` o en
  archivos `*.local.md`, que el repositorio ignora.
- No contrate ni compre nada (planes, dominios, servicios, proyectos de base
  de datos) sin que lo pida un administrador del repositorio.
- `main` es lo que el público ve. Cada cambio va en su rama y se une por
  solicitud de revisión que aprueba cualquier administrador del repositorio,
  también quien la abrió. Quién es administrador y qué más aprueba está en
  `06-antes-de-unir.md`, «Quién aprueba». (Cambio del 2-dic-2026: antes
  aprobaba solo el fundador.)
