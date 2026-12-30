# La base de Talento: la guía del administrador

Esta guía es para quien administra el repositorio y el proyecto de Supabase de
Talento. Dice qué se carga, dónde y en qué orden, y qué hacer cuando algo falla.
Es la tarea T47 de la ronda R9
(`arquitectura/talento/rondas/r9-entorno-de-prueba/`); el porqué de cada paso
está en su plan, «Lo que hace un administrador» (A1 a A10). El ensayo de salida
(`arquitectura/talento/propuestas/talento-ensayo-de-salida.md`, «La base») los
cuenta en el orden del ensayo.

Es como abrir una tienda nueva: el local ya está alquilado (el proyecto), falta
entregar cada llave a quien le toca, y nunca una llave maestra a quien solo
abre la reja.

## Qué hay en esta carpeta

| Archivo            | Qué es                                                                                                                                       |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `config.toml`      | Cómo se arman las dos funciones de Supabase, `talento` y `trabajos`. La lee la CLI de Supabase al desplegar. Nadie hace «config push» con él |
| `prod-ca-2021.crt` | El certificado público de las bases de Supabase. Con él, las conexiones de los flujos comprueban que hablan con Supabase y no con otro       |

## Las reglas que no cambian

- **Nadie escribe en la base de Talento a mano.** Ni SQL en el panel, ni el
  asistente de IA. Todo entra por un flujo de GitHub revisado: «Migraciones de
  Talento», «Preparar la base de Talento», «Padrón de la SUNAT», «Desplegar
  Talento real», «Aislamiento en la base de Talento» y «Copias de respaldo»
  (CLAUDE.md, regla 5).
- **Los secretos nunca pasan por el chat, un correo ni un archivo del
  repositorio.** Se copian de una pestaña del navegador y se pegan en la otra.
- **Cada llave alcanza solo el proyecto de Talento** cuando Supabase lo
  permite. Hoy no siempre lo permite: lo dice la pregunta abierta de A6, abajo.
- **Los nombres de los menús** son los del 21-dic-2026. Si alguno cambió,
  búsquelo por lo que hace.
- **Un secreto va siempre en un entorno de GitHub**, nunca en «Settings,
  Secrets and variables, Actions» del repositorio: lo del repositorio lo lee
  cualquier flujo, también el de una solicitud.

## La base

El proyecto se llama `coddvisor-talento-comunidad` (hasta el 20-dic-2026,
`coddvisor-talento`; el Worker de Cloudflare y la cookie conservan ese nombre).
Vive en São Paulo (`sa-east-1`), en la organización Pro «Coddvisor», con
cómputo Micro y el Spend cap encendido: unos USD 10 al mes (plan de R9,
decisión 16). Guarda lo de Talento y el registro original de las cuentas y los
negocios. No guarda las tablas nuevas del ERP: esas van en su propia base,
`coddvisor-gestion`, que todavía no existe
(`arquitectura/propuestas/bases-por-producto.md`).

Sin la integración de GitHub de Supabase: las migraciones solo entran por
«Migraciones de Talento». Si alguna vez aparece conectada, se desconecta.

## Los dos entornos de GitHub

Los dos los abre solo `main` (**Settings**, **Environments**, el entorno,
**Deployment branches and tags**, solo `main`). Sin aprobación por corrida: lo
que protege es que a `main` solo llega lo que un administrador aprueba al unir.

### El entorno `talento` (A2)

Variables (**Environment variables**; no son secretas):

| Nombre                                | Qué es                                                                | Lo usan                                                                                                                                     |
| ------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `TALENTO_SUPABASE_PROYECTO`           | La referencia del proyecto (las letras de su dirección)               | Todos los flujos de Talento. Cada uno se niega si la conexión no es de este proyecto                                                        |
| `TALENTO_REGION`                      | `sa-east-1`                                                           | Desplegar, Preparar. El despliegue se niega en otra región (RNF-PRI-04)                                                                     |
| `TALENTO_ORIGEN`                      | `https://talento.coddvisor.com`                                       | Desplegar                                                                                                                                   |
| `CLOUDFLARE_ACCOUNT_ID`               | La cuenta de Cloudflare del Worker                                    | Desplegar                                                                                                                                   |
| `TALENTO_PAIS`                        | `PE`: el país donde opera, en dos letras mayúsculas                   | Desplegar. Sin ella no se cuentan las visitas ni se ven las cifras (RF-TAL-24), ni sale el correo de las invitaciones al equipo (RF-TAL-52) |
| `TALENTO_CORREO_DEL_EQUIPO_DIRECCION` | La dirección de donde salen las invitaciones al equipo                | Preparar. Sola, sin el nombre: el nombre lo pone el catálogo de textos (RF-TAL-52)                                                          |
| `CORREO_DE_CODIGOS_REMITENTE`         | De quién llegan los códigos: `Coddvisor Talento <codigos@su-dominio>` | Desplegar. Va con `CORREO_DE_CODIGOS_LLAVE` (abajo, «Encender los códigos»)                                                                 |

Secretos (**Environment secrets**):

| Nombre                                         | Qué es                                                                                 | Lo usan                            | Hasta dónde alcanza                                                                                                      |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `TALENTO_MIGRAR_CONEXION`                      | La dirección del rol `postgres` del proyecto, por el **Session pooler**                | Migraciones, Preparar, Aislamiento | Solo esta base                                                                                                           |
| `SUPABASE_ACCESS_TOKEN`                        | La llave de la cuenta de Supabase, para desplegar las funciones y guardar sus secretos | Desplegar, Preparar                | **Toda la cuenta**: pregunta abierta de A6                                                                               |
| `CLOUDFLARE_API_TOKEN`                         | La llave que publica el Worker                                                         | Desplegar                          | Lo que diga su permiso en Cloudflare. Lo justo es editar los Workers de esa cuenta y nada más [proveedor, sin confirmar] |
| `GOOGLE_CLIENTE_ID` y `GOOGLE_CLIENTE_SECRETO` | El cliente de Google de talento.coddvisor.com (A4)                                     | Desplegar                          | Solo ese cliente                                                                                                         |
| `TALENTO_CUENTAS_INVITADAS`                    | Los correos del equipo que pueden entrar, separados por comas (A5)                     | Preparar                           | No es una llave: es la lista de invitados                                                                                |
| `TALENTO_CORREO_COLA`                          | El correo de quien atiende la cola (A5)                                                | Preparar                           | Igual                                                                                                                    |
| `TALENTO_CORREO_ADMINISTRA`                    | El correo de quien administra el equipo de Coddvisor (abajo)                           | Preparar                           | No es una llave. Quien tenga esa cuenta de Google queda administrando                                                    |
| `TALENTO_CORREO_DEL_EQUIPO_LLAVE`              | La llave de Resend de las invitaciones al equipo de Coddvisor (abajo)                  | Preparar                           | Mandar correos desde ese subdominio                                                                                      |
| `TALENTO_TRABAJOS_SECRETO`                     | El secreto con que el reloj de la base despierta a la función `trabajos`               | Preparar                           | Solo esa función                                                                                                         |
| `TALENTO_REPARTIDOR_SECRETO`                   | El secreto que comparten la función `talento` y el Worker (abajo)                      | Desplegar                          | Solo la puerta de /api                                                                                                   |
| `CORREO_DE_CODIGOS_LLAVE`                      | La llave de Resend que manda los códigos para entrar con el correo                     | Desplegar                          | Solo enviar, y solo desde el dominio de los códigos, si se crea así en Resend                                            |
| `BASE_DE_DATOS_URL_PADRON`                     | La dirección de `coddvisor_entrada_padron`, que solo carga el padrón                   | Padrón de la SUNAT                 | Solo cargar el padrón                                                                                                    |
| `BASE_DE_DATOS_URL_TRABAJOS`                   | La dirección de `coddvisor_entrada_vigia`, para la vigía                               | Padrón de la SUNAT                 | Solo mirar                                                                                                               |

**Cómo se arma cada dirección.** En el proyecto, **Connect**, **Session
pooler**: el usuario es `<rol>.<referencia del proyecto>`, con el mismo
servidor y puerto, terminada en `/postgres`. Para `TALENTO_MIGRAR_CONEXION`, el
rol es `postgres` y la clave es la de la base. Para las dos del padrón, la
clave son los 64 signos de `openssl rand -hex 32`, una distinta en cada una y
distinta de la de la base. Después de escribirlas se corre «Preparar la base de
Talento», que crea cada rol con la clave que lleva su dirección.

**`TALENTO_REPARTIDOR_SECRETO`** (desde el 22-dic-2026) lo genera y lo guarda
un administrador; este mandato no lo muestra:

```bash
openssl rand -base64 32 | tr '+/' '-_' | tr -d '=\n' | gh secret set TALENTO_REPARTIDOR_SECRETO --env talento --repo Coddvisor/coddvisor
```

No cambia al publicar. Para cambiarlo (una fuga, por ejemplo) se corre el mismo
mandato y después «Desplegar Talento real»: mientras la corrida pasa del
secreto viejo al nuevo, `/api` responde 403.

**`TALENTO_CORREO_ADMINISTRA`** (desde el 30-dic-2026, R44 de Talento) nombra a la
primera persona que administra el equipo. Desde el panel, ella invita a las demás.

1. Escriba el secreto en el **entorno `talento`**, no en los del repositorio: esos los lee
   el flujo de cualquier rama.
2. **Léalo dos veces antes de correr.** Si es el correo de otra persona, esa persona queda
   invitada, y corregir el secreto después no le quita la invitación.
3. **Actions**, **Preparar la base de Talento**, **Run workflow**, rama `main`. Si la
   persona ya entró alguna vez a Talento, tiene que decir que ya tiene su lugar de
   administrar, y terminó.
4. Si dice que todavía no lo tiene, la persona entra una vez a Talento con el Google de ese
   correo, que desde el paso 3 ya puede, y se corre otra vez.

Correrlo otra vez no cambia nada. A quien nombra este flujo no se le cambia ni se le quita
el lugar desde el panel: eso va en una migración que aprueba un administrador.

**`TALENTO_CORREO_DEL_EQUIPO_LLAVE`** y la variable `TALENTO_CORREO_DEL_EQUIPO_DIRECCION`
encienden el correo de esas invitaciones. Son de una cuenta de Resend propia, con su
propio subdominio: no es la de los códigos para entrar ni la del sitio. Antes de
escribirlas hacen falta el contrato, el aviso de privacidad que nombre a Resend y el
trámite por enviar datos a otro país (`arquitectura/consultas/datos-personales.json`).

- Se escriben las dos y se corre «Preparar la base de Talento», que las guarda en las
  funciones. Sin una de las dos no cambia nada.
- Mientras falten, se invita igual, con el enlace a la vista para mandarlo por otro medio.
  (Invitar desde el panel todavía está apagado: lo enciende la solicitud 4 de R44.)
- También hace falta `TALENTO_PAIS`: el correo dice hasta qué hora vale, en la zona del país.
- El reloj de la base se pone al correr «Preparar la base de Talento». **Después de unir la
  solicitud 2 de R44 hay que correrlo una vez:** hasta entonces nadie manda esos correos ni
  vacía las invitaciones vencidas.
- Para apagarlo, borre esa llave en Resend. Los correos que esperan se intentan una vez por
  hora hasta que su invitación vence.

**Encender los códigos por correo** (R47, RF-TAL-55). La variable y el secreto de
arriba, juntos, son el único interruptor: con los dos, cualquiera puede pedir un
código. **No se dejan puestos «para después»:** la próxima unión a `main` que
publique Talento los enciende, aunque el cambio sea de otra cosa. No se ponen
hasta que:

1. el aviso de privacidad publicado nombre a Resend y esté hecho el trámite por
   enviar datos a otro país;
2. el dominio de los correos esté verificado en Resend, con el seguimiento de
   aperturas y de clics apagado;
3. corra cada hora el trabajo que vacía los códigos viejos (`limpiar_codigos`, T24 de
   R47). Su hora la deja «Preparar la base de Talento»: ese flujo se corre una vez
   después de unirlo.

La cuenta de Resend y el subdominio son solo para los códigos: no son los de las
invitaciones al equipo (arriba). La llave se crea solo para enviar y solo desde ese
dominio. Este mandato la pide sin mostrarla ni dejarla en el historial:

```bash
gh secret set CORREO_DE_CODIGOS_LLAVE --env talento --repo Coddvisor/coddvisor
```

Para no esperar a la próxima unión se corre «Desplegar Talento real», desde
`main`. El paso «Guardar el secreto compartido» dice si quedó encendido o apagado.

**Para apagarlos** se borra cualquiera de los dos del entorno y se corre el mismo
flujo: los quita también de la función. Borrarlos en GitHub, sin correrlo, no apaga
nada. Van solo en el entorno `talento`: con el mismo nombre en el repositorio o en la
organización, GitHub usaría ese. Si es urgente (una fuga, por ejemplo), revoque la
llave en Resend: deja de enviar en ese momento. La pantalla seguirá ofreciendo el
correo, y dirá que no salió, hasta que termine ese flujo.

**El 21-dic-2026 faltaban los dos del padrón.** Por eso «Padrón de la SUNAT»
falla cada día desde el 17-dic-2026 con «Falta BASE_DE_DATOS_URL_PADRON», y sin
padrón ningún RUC publica. Es lo primero que hay que hacer (abajo, paso 1).

### El entorno `copias` (A7)

Ya existe para las copias del sitio y del sistema
(`sistema/herramientas/copias/LEEME.md`, pasos 4 y 5). Para Talento suma un
secreto:

| Nombre                             | Qué es                                                                                                                             |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `CODDVISOR_COPIA_TALENTO_CONEXION` | La misma dirección que `TALENTO_MIGRAR_CONEXION`, con `?sslmode=require` al final, pegada aquí aparte: cada entorno guarda la suya |

Y en el proyecto: **Project Settings**, **Database**, **SSL Configuration**,
**Enforce SSL on incoming connections**, encendido (paso 5 bis de esa guía).

Mientras falte, la copia de Talento de cada noche termina en rojo con «Copias a
medias» y nombra el que falta, `CODDVISOR_COPIA_TALENTO_CONEXION` (con
#601). Las del sitio y el sistema siguen igual. La
copia diaria de Supabase (7 días, por el plan Pro) sigue mientras tanto, pero
nadie la comprobó restaurándola.

## Los pasos, en orden

| Paso | Qué                                                     | Estado el 21-dic-2026                               |
| ---- | ------------------------------------------------------- | --------------------------------------------------- |
| A1   | El proyecto, en `sa-east-1`, en la organización Pro     | Hecho (14 y 15-dic-2026)                            |
| A2   | El entorno `talento` con sus variables y secretos       | A medias: faltan los dos del padrón                 |
| A3   | Una dirección provisional                               | Ya no hace falta (14-dic-2026)                      |
| A4   | El cliente de Google publicado                          | Decidido el 15-dic-2026; se comprueba en T49        |
| A5   | Quién atiende la cola y las cuentas del equipo          | Lo decide un administrador; no entra al repositorio |
| A6   | La llave del asistente de IA, de solo lectura           | **Pregunta abierta** (abajo)                        |
| A7   | La conexión de la copia de Talento en `copias`          | Espera al plan Team de GitHub (paso 2)              |
| A8   | El mes siguiente: Spend cap, cómputo Micro, unos USD 10 | Mediados de enero de 2027                           |
| A9   | El armado automático de Cloudflare, desconectado        | Confirmarlo (abajo)                                 |
| A10  | La primera publicación de la web real                   | Hecha el 16-dic-2026                                |

### 1. Los dos secretos del padrón (A2)

1. Arme las dos direcciones como dice «Cómo se arma cada dirección», con dos
   claves nuevas de `openssl rand -hex 32`.
2. Péguelas en el entorno `talento` como `BASE_DE_DATOS_URL_PADRON` y
   `BASE_DE_DATOS_URL_TRABAJOS`.
3. **Actions**, **Preparar la base de Talento**, **Run workflow**, rama `main`.
   Tiene que terminar en verde y decir que los dos roles quedaron con la clave
   de su secreto.
4. **Actions**, **Padrón de la SUNAT**, **Run workflow**, rama `main`. Tiene que
   terminar en verde. Tarda: baja unos 400 MB de la SUNAT.

Si la SUNAT no responde, la corrida falla y se repite más tarde: el padrón
anterior vale 3 días, y después publicar responde «no disponible» sin pausar
ningún aviso.

### 2. La copia de cada noche (A7)

**Espera al plan Team de GitHub.** A7 no se carga hasta que un administrador
pase la organización al plan Team (US$ 16 al mes con 4 integrantes). Lo
decidió la fundadora el 21-dic-2026 (decisión 13 del plan de R21,
`arquitectura/talento/rondas/r21-la-apertura/plan.md`). La copia va a un
repositorio de GitHub, en Estados Unidos, y el acuerdo de protección de datos
de GitHub cubre el plan Team y no el gratuito: sin él, ese envío no tiene la
garantía que pide la ley (`arquitectura/propuestas/copias-de-respaldo.md`,
arriba). Contratarlo es decisión de un administrador; ninguna sesión contrata.

**Antes de A7, apague el registro abierto de Supabase Auth.** En el proyecto,
en **Authentication**: **Allow new users to sign up**, apagado. Talento entra
por su propio servidor, no por Supabase Auth; con el registro abierto,
cualquiera con la llave pública suma su correo a `auth.users`, y la copia de
cada noche lo lleva (`arquitectura/propuestas/bases-por-producto.md`, paso 2).

Con las dos cosas hechas:

1. Pegue `CODDVISOR_COPIA_TALENTO_CONEXION` en el entorno `copias`.
2. Encienda **Enforce SSL** en el proyecto.
3. **Actions**, **Copias de respaldo**, **Run workflow**, rama `main`. A mano se
   copian las tres bases; tiene que quedar en verde «Copiar talento».
4. Haga la prueba de cada trimestre con esa primera copia
   (`sistema/herramientas/copias/LEEME.md`): **hasta que no la abra con su
   llave, la copia no cuenta.**

Cada conexión va en el entorno del flujo que la usa, y en ningún otro: la de
la copia (`CODDVISOR_COPIA_TALENTO_CONEXION`), en `copias`; las del padrón y
la vigía (`BASE_DE_DATOS_URL_PADRON` y `BASE_DE_DATOS_URL_TRABAJOS`, paso 1) y
la de migrar (`TALENTO_MIGRAR_CONEXION`), en `talento`. Las que piden la lista
de olvidados de afuera y el flujo que restaura (plan de R21, filas 21, 23 y
25) se suman a esta guía cuando lleguen sus flujos.

El inventario de datos personales (`arquitectura/consultas/datos-personales.json`)
dice lo mismo: la copia de cada noche figura apagada, con esta condición.

La copia de Talento no lleva el padrón ni su carga, ni el reloj de los
trabajos. Si alguna vez se restaura, después se corre «Preparar la base de
Talento» y «Padrón de la SUNAT».

### 3. El aislamiento contra la base de Talento (T46)

El flujo ya está en `main` (llegó con la solicitud #515). Falta que un
administrador lo corra: **Actions**, **Aislamiento en la base de Talento**,
**Run workflow**, rama `main`. Tiene que terminar en verde, sin filas nuevas en
ninguna tabla. Cuando eso pase, se marca T46 en las tareas de R9. No escribe
nada que quede: siembra dentro de una transacción que se deshace y mira los dos
primeros negocios reales solo leyendo.

### 4. El armado automático de Cloudflare (A9)

En Cloudflare, **Workers & Pages**, `coddvisor-talento`, **Settings**,
**Build**: no debe haber ningún repositorio conectado. Si lo hubiera, cualquier
cambio de la carpeta de la maqueta pondría la maqueta encima de la web real.
Desconéctelo con **Disconnect**. Publicar solo lo hace «Desplegar Talento real».

### 5. El mes siguiente (A8)

En Supabase, la organización «Coddvisor», **Billing**: el Spend cap sigue
encendido, el cómputo del proyecto es Micro y el cobro del mes es el esperado,
unos USD 10. Si no, se avisa a la fundadora antes de cambiar nada.

## La pregunta abierta: la llave de la cuenta de Supabase (A6)

`SUPABASE_ACCESS_TOKEN` es una llave de la cuenta, no del proyecto. Con las
tres bases (el sitio, el sistema y Talento) en la misma organización, alcanza
también las otras dos. Lo mismo le pasaría a una llave para el asistente de IA.
Hasta que alguien compruebe en la documentación de Supabase si una llave se
puede limitar a un solo proyecto [proveedor, sin confirmar], esto queda así:

- La llave vive solo en el entorno `talento`, que solo abre `main`, y la ven
  solo los pasos que despliegan o guardan secretos de las funciones.
- El asistente de IA no recibe ninguna llave de escritura: el conector de
  Supabase va con `--read-only` y la referencia del proyecto, y una prueba lo
  exige (`herramientas/conector-solo-lectura.test.ts`).
- **Lo decide la fundadora**: aceptar que la llave alcance las tres bases, o
  mover Talento a otra organización (con su costo), o usar la opción que
  Supabase ofrezca si la hay. No se decide en esta guía.

## Cuando algo falla

| Lo que pasa                                                    | Qué significa                                                        | Qué hacer                                                                                                                                                                          |
| -------------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| «Padrón de la SUNAT» en rojo con «Falta BASE_DE_DATOS_URL_...» | Falta un secreto del padrón                                          | Paso 1                                                                                                                                                                             |
| «Padrón de la SUNAT» en rojo por la SUNAT                      | La SUNAT no respondió o el archivo llegó dañado                      | Repetirlo más tarde. El padrón anterior vale 3 días                                                                                                                                |
| «Copias de respaldo» en rojo con «Copias a medias»             | Falta `CODDVISOR_COPIA_TALENTO_CONEXION`                             | Paso 2                                                                                                                                                                             |
| «Copias de respaldo» en rojo con «es de coddvisor-...»         | El secreto de una base es la dirección de otra                       | Revise cuál es cuál                                                                                                                                                                |
| «Desplegar Talento real» en rojo en la comprobación            | La web nueva no respondió bien                                       | En Cloudflare, `coddvisor-talento`, **Deployments**: promueva la versión anterior y avise                                                                                          |
| `/api` responde 403                                            | La función y el Worker tienen secretos distintos: no se arregla solo | Correr «Desplegar Talento real» desde `main`                                                                                                                                       |
| Supabase no responde                                           | Cae todo Talento; la web responde 503                                | Esperar. No se pierde nada: la cola y las tablas guardan su estado. Si son días, la copia de cada noche (`sistema/herramientas/copias/LEEME.md`, «Si hay que restaurar de verdad») |

GitHub avisa por correo de una corrida en rojo a quien la lanzó a mano; si la
lanzó el reloj, solo a quien cambió por última vez esa línea del flujo, que hoy
es la cuenta de las sesiones y no la de quien decide. Por eso una copia de cada
noche que falla puede no avisarle a nadie: cada lunes se mira que la copia más
nueva de Talento tenga menos de 2 días (`sistema/herramientas/copias/LEEME.md`,
paso 7).
