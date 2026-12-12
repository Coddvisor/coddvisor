# El sistema (`sistema/`)

Aquí vive el sistema de gestión de Coddvisor. Hoy contiene sus cimientos: la
base de datos inicial, el núcleo (el dinero y las monedas), el contrato de la
caja en borrador, el servicio para entrar (verificar el pase de Supabase, elegir
un negocio y abrirlo con el portero, con sus rutas bajo `/api`), la página de
espera y el aviso de privacidad de la oficina y las revisiones automáticas que
hacen cumplir las reglas de `arquitectura/bases/`.

Desde el 11-dic-2026, `app.coddvisor.com` muestra una página de espera,
«Estamos preparando la nueva entrada»: las pantallas de entrar se retiraron y
`/api` ya no llega al servicio por esa dirección. La entrada nueva se construye
en el monorepo (`arquitectura/propuestas/retirar-la-entrada-vieja.md`). El
servicio sigue desplegado: atiende la comunidad.

## Cómo ver la comunidad en su computadora

Como se verá en `comunidad.coddvisor.com` al abrir para leer. Dentro de
`sistema/`:

```bash
npm run probar:comunidad
```

Abra **http://localhost:8081**. Hay gente de muestra que pregunta, responde,
marca «Me sirvió», elige la respuesta que le sirvió, retira lo suyo y publica
sin firma, por las mismas puertas que usará el servicio: doce bodegas de
Arequipa (su negocio se muestra, porque lo comparten al menos 10) y una botica
de Lima (su negocio no se muestra entero: no alcanza el mínimo). Las páginas son
las del producto; delante hay un servidor de Node que hace lo del Worker de
Cloudflare. Ctrl+C lo cierra y la base desaparece.

El modo de prueba no puede encenderse en producción: su código vive en
`herramientas/probar-comunidad/` y en las pruebas del servicio, que el producto
no puede importar; solo escucha en `127.0.0.1`, exige la marca
`--solo-en-esta-computadora` (la pone `npm run probar:comunidad`) y no arranca
si encuentra en el entorno una variable real del servicio (`CODDVISOR_*`) o
señales de un despliegue (`herramientas/probar-comunidad/candado.ts`). Hasta el
11-dic-2026 había también un modo de prueba de entrar (`npm run probar:entrar`),
que se retiró con sus pantallas.

## Cómo comprobar que todo está en orden

Con Node 24 (`.nvmrc`):

```bash
npm ci
```

Unas pocas pruebas comparan el sistema con lo que lee del sitio público, que vive
en su propio repositorio (`Coddvisor/web`): las guías, los temas, la firma de quien
pregunta, el responsable ante la ley y las migraciones de su base. Esas pruebas
leen una copia del sitio en `web/`, en la raíz de este repositorio (git la
ignora). La primera vez, y para ponerla al día:

```bash
npm run traer-sitio
```

```bash
npm run verificar
```

`verificar` corre seis revisiones y se detiene en la primera que falle:

1. **Tipos.** El código puro se revisa sin Node y con lo que entiende el celular
   más viejo; después, todo con Node; al final, el JavaScript de las páginas,
   con lo que entiende el navegador del celular más viejo.
2. **Código.** Pureza, portabilidad (lo que corre en Node y en Deno), fronteras,
   plata, promesas y consultas.
3. **Valores fijos** en el código.
4. **Candados.** Los vectores de los contratos, y que nada aceptado en `main` cambie.
5. **Base.** Levanta un Postgres en memoria, le aplica las migraciones y revisa
   las dieciocho reglas.
6. **Pruebas.** Incluye el examen de las reglas: cada una atrapa su falta. Y las
   de las páginas: textos del catálogo, un solo botón ámbar, objetivos de 48 px,
   contraste AA en claro y oscuro, y el peso del JavaScript. Y los acuerdos con
   el sitio, que también se corren solos con `npm run verificar:acuerdos-con-el-sitio`:
   la revisión «Acuerdos con el sistema» de `Coddvisor/web` los corre con cada
   cambio del sitio.

No hace falta instalar Postgres ni contratar nada: la base de prueba corre
dentro de Node (con PGlite) y desaparece al terminar.

## Qué hay en cada carpeta

| Carpeta o archivo                         | Qué es                                                      |
|-------------------------------------------|-------------------------------------------------------------|
| `nucleo/`                                 | Dinero exacto con su moneda, identificadores, `Result` y la interfaz de una transacción (`Transaccion`). Su puerta es `publico.ts` |
| `contratos/caja/`                         | Lo que la caja y el servidor se dicen. Está en **borrador** |
| `contratos/caja/vectores/` y `candado.json` | Los casos que fijan el contrato, y su huella              |
| `paquetes/pe/`                            | El paquete del Perú: la revisión del RUC (11 números, su inicio y su dígito verificador). Los módulos y las aplicaciones no lo importan: lo reciben como un `PaqueteDePais` del núcleo |
| `modulos/configuracion/`                  | Lo que se puede elegir al abrir un negocio: los rubros de un país, en su orden con RUC y sin RUC, y sus regímenes, leídos de sus catálogos |
| `modulos/comunidad/`                      | Lo que la comunidad lee para sus páginas (las tres vistas por cursor, un hilo, la búsqueda y los espacios), cómo se presenta cada perfil, solo por `comunidad.descripcion_de`, y sus puertas firmadas (el caso de lo sin firma y la tanda). Su puerta es `publico.ts` |
| `modulos/identidad/`                      | Verificar el pase de Supabase (ES256) y firmar como el servicio, con WebCrypto, que traen igual Node y Deno; llamar a las puertas de identidad para entrar y leer el negocio abierto. Su puerta es `publico.ts` |
| `aplicaciones/servicio/`                  | El programa del servidor: la conexión con la base (transacción por pedido, con la sesión limpia antes de terminarla, y el controlador de Postgres en `base/postgres.ts`), la configuración del entorno, cómo entra una persona y sus rutas bajo `/api` (`rutas/`), escritas con Request y Response para correr igual en Node y en una función de Supabase |
| `aplicaciones/servicio/comunidad/`        | Las páginas de la comunidad, que arma el servicio en el servidor para que Google las lea: HTML que escapa todo lo que escribe una persona (`html.ts`), sus frases y la copia de sus textos del catálogo (`textos.ts`, que arma `herramientas/textos-de-la-comunidad.mjs`) |
| `aplicaciones/oficina/`                   | Las páginas del sistema en el navegador. Hoy: la página de espera (`pronto/`), adonde lleva la raíz de `app.coddvisor.com`, y el aviso de privacidad (`privacidad/`). Las pantallas de entrar y el inicio provisional se retiraron el 11-dic-2026. HTML, CSS y poco JavaScript, sin construir |
| `diseno/`                                 | Lo que comparten las pantallas: las medidas (`medidas.css`) y el catálogo de textos (`textos/es-PE.json`). Los colores siguen en `marca/colores.css` |
| `aplicaciones/servicio/proveedor/`        | El proveedor de cuentas real: Supabase Auth por su API HTTP, con `fetch` y sin librerías (contraseña, Google con PKCE, el segundo paso y su inscripción, renovar y salir). Se prueba contra un Supabase Auth falso (`pruebas/supabase-falso.ts`) |
| `supabase/`                               | Lo que pide Supabase para desplegar: `config.toml` y el arranque del servicio como función (`functions/servicio/index.ts`, en Deno). Su guía, con los pasos del panel: `supabase/LEEME.md` |
| `herramientas/probar-comunidad/`          | El modo de prueba local de la comunidad (`npm run probar:comunidad`), con su candado (`candado.ts`): solo para esta computadora |
| `herramientas/migrador/`                  | El migrador que lleva las migraciones nuevas a la base real, con su registro (`control.migracion_aplicada`), y la ceremonia de la llave del portero. Los corre GitHub Actions (`.github/workflows/migraciones.yml` y `llave-del-portero.yml`). Su guía: `LEEME.md` |
| `herramientas/desplegar/`                 | El despliegue de la función del servicio en Supabase, que corre GitHub Actions (`.github/workflows/desplegar-servicio.yml`, con su candado de Deno en `candado-de-deno.yml`). Su guía: `LEEME.md` |
| `base-de-datos/migraciones/`              | Cada cambio de la base, con fecha en el nombre. Solo se agregan archivos |
| `base-de-datos/migraciones.candado.json`  | La huella de cada migración aceptada, para notar si alguien la edita |
| `base-de-datos/migraciones.correcciones.json` | Las correcciones de migraciones que nunca llegaron a una base real (la excepción de BD-15). Solo se agregan |
| `base-de-datos/verificador/reglas.mjs`    | Las reglas BD-01 a BD-14 y BD-16 a BD-18, escritas como preguntas a la base |
| `base-de-datos/verificador/migraciones.mjs` | La regla BD-15, sobre los archivos de migración           |
| `base-de-datos/verificador/configuracion.mjs` | Permisos por clase de tabla, la lista cerrada del plano de control y convenciones de nombres |
| `base-de-datos/pruebas/violaciones/`      | Un ejemplo de cada falta. Cada archivo dice qué regla debe atraparlo |
| `base-de-datos/pruebas/*.test.mjs`        | Pruebas de las reglas y del comportamiento (aislamiento, sellos, libros) |
| `herramientas/guardia/`                   | Las reglas del código, sobre el compilador de TypeScript, y su examen |
| `herramientas/candados/`                  | El sello de los contratos y la comparación con `main`       |
| `herramientas/valores-fijos*.mjs`         | La guardia que busca valores fijos en el código, y sus pruebas |
| `herramientas/sitio.mjs`, `traer-sitio.mjs` | Dónde está la copia del sitio (`Coddvisor/web`) que leen los acuerdos con el sitio, y cómo traerla |
| `herramientas/acuerdos-con-el-sitio*`     | La lista de las pruebas que comparan el sistema con el sitio, y la prueba que exige que esté completa |
| `herramientas/revisor-ia*`                | Revisor con IA de las preguntas de juicio de `06-antes-de-unir.md`, sobre el cambio de todo el repositorio, con las bases, el código y el nombre de todos los requerimientos y el texto entero de los que el cambio nombra (solo sugiere; se corre a mano con `npm run revisor-ia`, necesita `.env.local`) |
| `dependencias.md`                         | Cada librería, para qué está y qué se descartó              |

## Cómo se agrega código

- Los nombres con `#` (`#nucleo`, `#contratos/caja`, `#modulos/ventas`) llevan
  siempre a la puerta `publico.ts` de esa carpeta. Dentro de la misma carpeta se
  importa por la ruta relativa, con su extensión.
- Una aplicación con su propio `package.json` entra por la ruta relativa a la
  puerta: los nombres con `#` no existen ahí adentro.
- Lo que las reglas del código aceptan no ver está escrito al inicio de
  `herramientas/guardia/reglas.mjs`.

## Cómo se publica un contrato

Lo aprueba un administrador del repositorio, en un cambio aparte. Antes: el vector da la misma huella
en el celular de prueba, y están escritas las reglas de conflicto sin red (D12).

```bash
npm run contratos:publicar -- caja v1/cadena.json 2027-01-15 "Probado en el celular de prueba"
```

## Cómo se agrega una tabla

1. Cree un archivo en `base-de-datos/migraciones/` llamado
   `AAAAMMDDHHMMSS_descripcion.sql`, con fecha posterior a la última.
2. Siga la plantilla de `arquitectura/bases/02-base-de-datos.md` y termine con
   `select nucleo.preparar_tabla('modulo.tabla', 'clase');`.
3. Selle la migración:

```bash
npm run candado
```

4. Corra `npm run verificar`. Si una regla falla, el mensaje dice cuál, en qué
   tabla o columna y cómo se corrige.

## Cómo se agrega una regla

Una regla nueva lleva tres cosas en el mismo cambio: su texto en
`arquitectura/bases/02-base-de-datos.md`, su revisión en `verificador/` y un
caso en `pruebas/violaciones/` que demuestre que atrapa la falta. Una prueba
exige que toda regla tenga al menos un caso.

## Lo que esto todavía no es

Desde el 27-nov-2026, las migraciones de esta carpeta llegan a la base real
(`coddvisor-sistema`, región São Paulo) por un solo camino
(`herramientas/migrador/`): GitHub Actions las aplica al unir a `main`, después
de `npm run verificar` y con la aprobación de un administrador. Nadie las aplica a
mano; lo que el fundador prepara en GitHub y en Supabase está en
`herramientas/migrador/LEEME.md`. El contrato de la caja es un borrador:
ninguna caja real selló nada.

El proveedor de cuentas real (`aplicaciones/servicio/proveedor/supabase.ts`) y
el arranque como función de Supabase (`supabase/functions/servicio/`) se
prueban contra un Supabase Auth falso, en memoria, que responde como GoTrue.
Desde el 27-nov-2026 la función está desplegada. Su comprobación entraba con
contraseña por `app.coddvisor.com` hasta el Supabase de verdad; desde el
11-dic-2026, que `/api` del panel ya no llega a la función, prueba la base por
una página de la comunidad (`herramientas/desplegar/LEEME.md`). Habla con la base por el controlador de
Postgres (`aplicaciones/servicio/base/postgres.ts`, regla SV-02), probado
contra la base en memoria detrás de un puerto que imita el repartidor de
Supabase en modo transacción; lo que falta probar en el proyecto real está en
`supabase/LEEME.md`. Todavía no entró ninguna persona: la primera cuenta, la
del fundador, nace por una excepción única (`supabase/LEEME.md`, «La primera
cuenta, la del fundador»). La barrera de
altas (decisión 8 bis) es el gancho `ganchos.antes_de_crear_cuenta`: deja crear
una cuenta solo con Google y solo si su correo pasó antes por «Abra su negocio»
(`POST /api/abrir/permiso`). La pantalla que pedía ese correo antes de ir a
Google y la que inscribía la app de códigos se retiraron el 11-dic-2026, con las
demás de entrar: la entrada nueva se construye en el monorepo. Lo que el
fundador hace en el panel de Supabase está en `supabase/LEEME.md`. El registro
de Supabase queda apagado: lo que falta hacer ahí, fuera del código, está en
`arquitectura/propuestas/retirar-la-entrada-vieja.md`. Las cuentas que existían
no pasan al sistema nuevo: la migración
`20261212010000_olvidar_las_cuentas_de_la_entrada_vieja.sql` vacía sus datos,
deja eliminado lo que colgaba de ellas y las borra de Supabase Auth
(`arquitectura/propuestas/borrar-las-cuentas-de-la-entrada-vieja.md`). La lista de lo pendiente
de la base está al final de `arquitectura/bases/02-base-de-datos.md`.
