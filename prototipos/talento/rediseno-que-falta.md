# El rediseño de Talento: lo que falta y cómo se sigue

Esta página es para quien retome el trabajo en otra sesión. Se borra cuando el rediseño esté
publicado entero.

## Dónde estamos (7-dic-2026)

La fundadora aprobó el 7-dic-2026 llevar la maqueta del rediseño (`prototipos/talento-rediseno/`)
a producción (`prototipos/talento/`). Producción conserva sus datos, sus reglas (`almacen.js`),
sus catálogos y sus rutas, así que los enlaces ya compartidos siguen sirviendo. Esa misma tarde
pidió que cada pantalla quede **idéntica** a la maqueta, salvo los datos: dijo que la maqueta es
mejor porque no es invasiva.

Todo se une a la rama de integración `claude/talento-rediseno-produccion`, no a `main`. Unir a
`main` publica talento.coddvisor.com, y el público vería un Talento mezclado durante semanas.

| Etapa | Qué trae | Estado |
|---|---|---|
| 0 | La red de pantallas (`pantallas-de-talento.test.mjs`) | En `main` (#257) |
| 1 | El marco: la cabecera, la barra de abajo y el pie | En la integración (#260) |
| 2a | La portada y la lista de avisos, idénticas | En la integración (#262, #263, #265 y #266) |
| **2b** | **La página del aviso y postular** | **Lo que sigue** |
| 2c | Mis postulaciones, una postulación, Mi camino, Guardados, Mi perfil, Mi cuenta, Novedades y Entrar | Después de la 2b |
| Publicar | Una sola solicitud de la integración a `main` | Al terminar la 2c, por decisión de la fundadora |
| 3 | Las pantallas del negocio | Hasta entonces, el negocio ve sus pantallas viejas dentro del marco nuevo |
| 4 | Lo nuevo de producto: varias sedes con revisión, la página pública del negocio, el cartel con QR | Cada uno con su propia decisión |

## Cómo se hace idéntica una pantalla

Así se hizo la 2a. La 2b y la 2c siguen la misma receta.

1. **La rama.** Nace de `origin/claude/talento-rediseno-produccion` y su solicitud va contra esa
   rama. La une la fundadora: una sesión no puede unir.
2. **Mirar antes.** Desde `sistema/`, corra la red de pantallas
   (`node --test herramientas/pantallas-de-talento.test.mjs`) y las capturas lado a lado
   (`node herramientas/comparar-talento.mjs capturas <carpeta fuera del repo> aviso,postular`).
   Producción queda a la izquierda y la maqueta a la derecha.
3. **Los estilos se copian, no se escriben.** Lo rehecho vive dentro de `<div class="vitrina">`.
   `vitrina.css` lleva, entre dos marcas, la copia de las reglas de la maqueta con `.vitrina`
   delante. La escribe `sistema/herramientas/vitrina-de-talento.mjs`. Sume a su lista `CLASES` las
   piezas de la maqueta que trae la etapa y vuelva a correrla desde `sistema/`. La prueba
   `vitrina-de-talento.test.mjs` falla si alguien edita la copia a mano. Si algo se ve mal, se
   arregla en la maqueta y se vuelve a copiar. Lo que solo producción necesita va después de la
   marca HASTA.
4. **El marcado es el de la maqueta, y los datos son de producción.** En `app.js`, cada pantalla
   escribe las mismas piezas y clases que la maqueta y las llena con lo que da `almacen.js`. Los
   pasos y las reglas de postular son los de producción. Los textos nuevos van en `datos.js`.
5. **Lo viejo se borra.** Las reglas de `estilo.css`, `fluido.css` y `ritmo.css` que ya no usa
   ninguna pantalla se quitan. Las reglas generales que todavía sirven fuera de la vitrina llevan
   `:where(:not(.vitrina *))`. `node herramientas/comparar-talento.mjs fugas aviso,postular` lista
   las reglas de producción que todavía tocan algo dentro de la vitrina. Cada una sale de ahí o
   queda como isla a propósito, anotada en la solicitud. Islas de hoy: los temas
   (`[data-tema]`), `[hidden]`, las sugerencias del lugar (`.predice*`), `.nota` y `.boton*`.
   También lo son los cuerpos de los bloques del aviso (`.pp-*`, `.dia-trabajo`), y esos los
   rehace la 2b.
6. **Medir.** `node herramientas/comparar-talento.mjs estilos aviso` compara los estilos
   calculados de las mismas piezas. Lo único que puede diferir son los datos: el largo de un
   texto y la altura que da.
7. **El ámbar.** En `sistema/herramientas/ambar-de-talento.test.mjs`, borre de `FALTA_QUITAR` las
   líneas de la etapa a medida que su pantalla deja de usar ámbar. Al terminar la etapa, quite
   también la etapa de `ETAPAS`. La 2b tiene cinco líneas: los sellos del negocio, las fotos del
   local, la escalera del puesto, el CV al postular y el botón «Deshacer».
8. **Las palabras.** `palabras-de-talento.test.mjs` revisa que no aparezcan en pantalla las
   palabras que no van (empleo, vacante, salario, la empresa y las demás de la skill `textos`).
9. **La red.** Si una pantalla pierde a propósito un enlace o un formulario, vuelva a anotar la red
   con `ANOTAR=1 node --test herramientas/pantallas-de-talento.test.mjs`. Diga en la solicitud qué
   se fue y por qué.
10. **Lo publicado.** Todo archivo nuevo que pida `index.html` se suma a `PROPIOS` en
    `empaquetar.py`. Si falta, una prueba de `desplegar/pruebas/talento.test.mjs` falla.
11. **Antes de abrir la solicitud**, corra `npm run verificar` en `sistema/`. Si falla, no está
    terminado. En la solicitud van las capturas lado a lado de la computadora y del celular, y la
    lista de las diferencias que quedan a propósito.

## Lo que se decidió en la 2a y sigue valiendo

- La tarjeta de la lista es la de la maqueta. Lo que la maqueta no muestra pasa al aviso elegido al
  lado y a la página del aviso: el equivalente del medio tiempo, «más que su sueldo anterior»,
  «Pagó a tiempo» y compartir.
- «Ordenar por» lleva las cuatro formas de producción. «Más recientes» ordena por fecha dentro de
  la regla: primero los negocios con RUC, y ningún pago cambia el orden.
- El lugar se escribe con sugerencias («En todo el país»), no con la lista fija de la maqueta.
- La banda del negocio en su portada no existe en la maqueta y se queda.
- La franja «¿Tiene un negocio?» se quitó.
- El ámbar solo va en el gato, el botón principal y el punto de la i.

## Mantener la integración al día

Cada vez que `main` recibe algo, la integración se pone al día con una solicitud que une `main` en
ella (como #264). Sin eso, la prueba del candado del monorepo compara las migraciones con `main` y
falla en toda solicitud abierta. Después, se une la integración a las ramas de las solicitudes
abiertas y se envían otra vez: GitHub no vuelve a correr las revisiones solo porque cambió la base.
Todo arreglo urgente a producción se trae también a la integración.

## Para empezar en otra sesión

Abra una sesión nueva en este repositorio y pegue esto:

> Siga el rediseño de Talento con la etapa 2b: la página del aviso y postular, idénticas a la
> maqueta. Lea primero `prototipos/talento/rediseno-que-falta.md` y siga su receta. La rama nace de
> `origin/claude/talento-rediseno-produccion` y la solicitud va contra esa rama. Empiece por las
> capturas lado a lado de `aviso` y `postular`.

Para la 2c, cambie «2b» por «2c» y nombre sus pantallas. Al terminar la 2c, la solicitud de la
integración a `main` la abre la sesión, pero la une la fundadora, porque publica el sitio.
