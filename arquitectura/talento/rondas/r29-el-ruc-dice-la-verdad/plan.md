# Plan: R29 El RUC dice la verdad

Autor: FA
Fecha: 2026-12-20

> Aprobó: pendiente. Este plan espera a que se apruebe su especificación y se
> contesten sus cuatro dudas. Está escrito con la opción recomendada de cada
> una; si la respuesta es otra, cambian las filas que la nombran. Cuando
> alguien del equipo lo apruebe, la sesión que lo reciba escribe la línea
> «Aprobó: XX, AAAA-MM-DD» en la cabecera y quita este párrafo.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| La regla del RUC del país como puerto: normaliza (quita espacios y guiones) y dice si pasa. En el Perú, `esRucValido`, que ya existe y nadie usa al registrar | `paquetes/paises/pe` (la implementación), `modulos/identidad/contratos` (el puerto), `aplicaciones/servidor` (lo conecta, como ya conecta `ConsultasPorPais`) | RF-TAL-02, RF-TAL-38 |
| Abrir un negocio revisa el RUC con el puerto antes de la transacción, y responde 422 con el campo `ruc` y su texto | `modulos/identidad/servidor/rutas.ts`, contrato `AbrirNegocio` | RF-TAL-02 |
| La regla `identidad.negocios_abiertos_por_cuenta` (3), con su fecha | Una migración nueva sobre `identidad.regla` | RF-TAL-02 |
| `identidad.abrir_negocio` traba la cuenta y cuenta sus altas con negocio activo antes de abrir; pasado el tope, un código de error nuevo | Una migración nueva que reemplaza la función, con la firma de hoy | RF-TAL-02 |
| `identidad.corregir_identificador_tributario(op_id, nuevo)`: la dueña principal del negocio activo, sin ningún aviso enviado a publicar; misma regla de un RUC, un negocio (CV095); anota quién, cuándo y el anterior | Una migración nueva: la función y su tabla de anotaciones `control.correccion_del_identificador`, registrada con `nucleo.preparar_tabla` | RF-TAL-02 |
| La ruta `POST /api/negocio/identificador` y «Corregir mi RUC» en Mi cuenta | `modulos/identidad/servidor/rutas.ts`, `aplicaciones/talento/src/rutas/cuenta.tsx` y una pantalla de un campo | RF-TAL-02 |
| Al publicar, el detalle `no_existe` lleva su propio texto y el enlace para corregir | `modulos/empleo/servidor/problema.ts`, la web del editor, `talento.json` | RF-TAL-04 |
| La carga del padrón guarda la razón social de los RUC de empresa que tienen negocio | `aplicaciones/servidor/src/cargar-padron.ts`, `paquetes/paises/pe/padron.ts` (leer el nombre de una línea), dos puertas nuevas para el rol de la carga | RF-TAL-04 |
| La ficha pública suma la razón social del padrón debajo del nombre | `empleo.aviso_publicado` (una columna nueva, copiada al publicar como hoy se copia el nombre), la ruta de la ficha y su pantalla | RF-TAL-04 |
| El caso del primer aviso de una empresa trae el RUC y la razón social, y aprobar espera a la razón social | `modulos/empleo/contratos/equipo.ts`, la función que arma el caso, la que aprueba, el panel | RF-TAL-06 |
| El campo «Razón social» pasa a «Nombre de su negocio» | `aplicaciones/talento/src/rutas/abrir-negocio.tsx`, `talento.json` | RF-TAL-02 |

## Decisiones

**1. La regla del RUC vive en el paquete del país y se revisa en el servidor.**
- Se decidió: un puerto «identificador tributario del país» que el servidor
  conecta a `identidad`, como `ConsultasPorPais` en `empleo`. Corre en el
  servidor, antes de la transacción, sin consultar a nadie. La base sigue
  pidiendo solo que no esté vacío.
- Se descartó: escribir el dígito verificador del Perú en una función de la
  base. Sería «si el país es Perú» dentro del núcleo, que hoy guarda bits del
  padrón sin saber de qué país son. Se descartó también consultar el padrón al
  registrar: suma una dependencia a un paso que hoy no la tiene, y el
  acaparador usa RUC reales, que pasan igual.
- Se rompe si: otro camino llama a `identidad.abrir_negocio` o a la corrección
  sin pasar por el puerto. Hoy hay una sola ruta para cada una; una prueba
  comprueba que las dos rechazan un RUC mal escrito.

**2. El tope se cuenta dentro de la función, con la cuenta trabada.**
- Se decidió: `identidad.abrir_negocio` toma un candado por cuenta (no por
  cuenta y operación, como hoy) antes de contar las altas de la cuenta cuyo
  negocio sigue activo, y compara con la regla vigente. La operación repetida
  se resuelve antes del conteo: repetirla no cuenta dos veces.
- Se descartó: contar en el servidor antes de llamar a la base. Dos pedidos a
  la vez verían los dos el mismo número y abrirían los dos.
- Se rompe si: una cuenta abre negocios por otro camino que no deja su alta
  en `control.alta_de_negocio`. Hoy no hay otro.

**3. Corregir es cambiar la fila de la empresa, con su anotación aparte.**
- Se decidió: la corrección cambia `identificador_tributario` en la empresa
  activa del negocio y, en la misma transacción, anota en
  `control.correccion_del_identificador` el negocio, quién, cuándo, el RUC
  anterior y el nuevo. La función revisa, con el negocio trabado, que no
  exista ningún aviso del negocio fuera de borrador, y vacía la razón social
  guardada, que era del RUC anterior. Las dos columnas de RUC de la anotación
  son `[personal]`: el RUC de una persona natural lleva su DNI. Olvidar a la
  persona las vacía, como en la empresa.
- Se descartó: dar de baja la empresa y crear otra con el RUC nuevo. Deja dos
  empresas por negocio, y todo lo que hoy busca «la empresa del negocio» tendría
  que elegir.
- Se rompe si: un aviso sale de borrador sin pasar por la función que lo
  publica, con el negocio trabado. La prueba de dos a la vez (corregir y
  publicar) lo cubre.

**4. La razón social llega con la carga del padrón, solo para los RUC con negocio.**
- Se decidió: la carga de cada día pide a la base los RUC de empresa con
  negocio activo (una puerta nueva para su rol, que devuelve solo el
  identificador), guarda en memoria la razón social de esas líneas al leer el
  archivo, y la escribe en `nucleo.empresa.razon_social` con otra puerta, en la
  misma transacción que sube los bloques. Si la línea trae un «|» de más y no
  se sabe dónde termina el nombre, no se guarda nada para ese RUC y el caso
  del equipo dice que hay que mirarlo en la consulta de la SUNAT.
- Se descartó: guardar la razón social de todas las empresas del padrón. Son
  cientos de miles de filas [HIPÓTESIS: sin contar; la carga ya cuenta líneas y
  lo mide en T8] para mostrar las de unos pocos negocios. Se descartó también
  consultarla en línea: no hay un servicio de la SUNAT contratado.
- Se rompe si: el registro del flujo, que es público, imprime un RUC o una
  razón social. El contrato de la carga ya lo prohíbe, y una prueba revisa sus
  mensajes.

**5. La razón social de una persona natural no entra, por dos lados.**
- Se decidió: la carga solo pide y envía los RUC que el paquete del país marca
  de empresa (`esDePersonaNatural` falso), y la puerta que escribe se niega si
  la última verificación del negocio dice persona natural.
- Se descartó: confiar solo en la carga. Es un programa fuera de la base; la
  regla que protege a una persona va también en la base.
- Se rompe si: el país suma una clase de RUC de persona que el catálogo marca
  mal. El catálogo tiene su fuente por prefijo.

**6. Lo público copia la razón social al publicar, como ya copia el nombre.**
- Se decidió: `empleo.aviso_publicado` suma la razón social junto a
  `nombre_publico`, con la misma regla (vacía en persona natural), y se pone
  al día cuando la carga la cambia.
- Se descartó: que la ficha lea la empresa en cada visita. Lo público se
  arma desde lo publicado para no tocar las tablas de los negocios (RF-TAL-07).
- Se rompe si: la carga cambia la razón social y no pone al día lo publicado.
  La misma puerta hace las dos cosas.

## Pruebas

| Código | Caso | Prueba |
|---|---|---|
| RF-TAL-02 | Un RUC con espacios o guiones se registra limpio | Del puerto, en `paquetes/paises/pe`, y de la ruta |
| RF-TAL-02 | Un RUC con el dígito mal, con diez números o con un prefijo desconocido no registra nada y el error nombra el campo | De la ruta, sobre PostgreSQL, y de la pantalla |
| RF-TAL-02 | Con el tope en 3, la cuarta apertura no deja empresa, local ni membresía | Sobre PostgreSQL |
| RF-TAL-02 | Una cuenta con 2 negocios pide dos aperturas a la vez: queda una | Sobre PostgreSQL, con dos conexiones |
| RF-TAL-02 | Repetir la tercera apertura con su op_id devuelve el mismo negocio y no choca con el tope | Sobre PostgreSQL |
| RF-TAL-02 | Ser integrante por invitación de cinco negocios no cuenta para el tope | Sobre PostgreSQL |
| RF-TAL-02 | La dueña principal corrige el RUC de un negocio sin avisos enviados; queda la anotación | Sobre PostgreSQL |
| RF-TAL-02 | Con un aviso enviado, o sin ser dueña principal, no se corrige | Sobre PostgreSQL |
| RF-TAL-02 | Corregir a un RUC que ya tiene negocio responde como al registrar | Sobre PostgreSQL |
| RF-TAL-02 | Corregir y publicar a la vez: o se corrige y el aviso publica con el RUC nuevo, o se publica y no se corrige | Sobre PostgreSQL, con dos conexiones |
| RF-TAL-02 | El recorrido del error del RUC y su corrección, en la web real | De punta a punta |
| RF-TAL-04 | La carga guarda la razón social de un RUC 20 con negocio y no la de un RUC 10 | De la carga, con un padrón chico |
| RF-TAL-04 | La puerta se niega a escribir razón social si la verificación dice persona natural | Sobre PostgreSQL |
| RF-TAL-04 | Una línea con un «\|» de más en el nombre no guarda razón social | De `padron.ts` |
| RF-TAL-04 | La ficha de una empresa muestra la razón social; la de una persona natural, ningún nombre | De la ruta y de la pantalla |
| RF-TAL-04 | Al publicar con un RUC que no existe, el texto dice que lo revise y enlaza la corrección | De la ruta y de la pantalla |
| RF-TAL-04 | Los mensajes de la carga no llevan ningún RUC ni razón social | De la carga |
| RF-TAL-06 | El caso del primer aviso de una empresa trae RUC y razón social | Sobre PostgreSQL y del contrato |
| RF-TAL-06 | Sin razón social, aprobar se niega y el panel dice por qué | Sobre PostgreSQL y de la pantalla |

## Riesgos

- **Dos a la vez.** Dos aperturas de la misma cuenta: el candado por cuenta
  las pone en fila (decisión 2). Corregir mientras se publica: los dos traban
  el negocio (decisión 3). La carga escribe la razón social mientras alguien
  abre un negocio: el negocio nuevo no la tiene hasta la carga siguiente, y su
  primer aviso espera (duda 4).
- **Sin internet o con un servicio caído.** Registrar y corregir no consultan
  nada fuera: siguen funcionando sin el padrón. Si la carga del día no llega,
  la razón social de los negocios nuevos tampoco, y su primer aviso espera en
  la cola; el panel lo dice. La razón social ya guardada no se pierde.
- **Una persona sin ayuda.** El error sale junto al campo con lo que hay que
  revisar, el tope dice a quién escribir y la corrección está donde Rosa ve su
  negocio. Se prueba con alguien sin contexto técnico antes de dar la ronda
  por terminada.
- **El tope no frena a quien crea muchas cuentas.** Sube el costo de acaparar
  de una sesión a muchas cuentas de Google. Lo que queda lo atienden R27 y la
  pausa del equipo (RF-TAL-35).

## Qué no cambia

- La regla de un RUC, un negocio, su índice y su respuesta CV095.
- La consulta del padrón al publicar y la revisión de fondo (RF-TAL-04).
- R27 y su cola: solo usan el puerto del RUC de esta ronda.
- Lo que ve el equipo de un negocio de persona natural.
- Los negocios que ya existen: el tope no cierra ninguno, y los que tienen un
  RUC mal escrito y no publicaron lo pueden corregir.

## Skills y revisores

- `base-de-datos` para las tres migraciones (con el modelo de mayor capacidad,
  como pide la memoria del repositorio para migraciones y seguridad).
- `ruta-de-api` para la ruta de corregir y la respuesta nueva de abrir.
- `pantalla` y `textos` para Mi cuenta, el campo del RUC, la ficha y el caso.
- `dinero-y-leyes` no aplica; `personalizacion` para la regla del tope.
- `/revision-adversaria` antes de marcar lista la solicitud de código: toca
  datos de una persona y un freno contra el abuso.
