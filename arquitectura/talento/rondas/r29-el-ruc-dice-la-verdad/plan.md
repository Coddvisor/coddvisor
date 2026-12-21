# Plan: R29 El RUC dice la verdad

Autor: FA
Fecha: 2026-12-20

> Aprobó: pendiente. Este plan espera a que se apruebe su especificación y se
> contesten sus cinco dudas. Está escrito con la opción recomendada de cada
> una; si la respuesta es otra, cambian las filas que la nombran. Cuando
> alguien del equipo lo apruebe, la sesión que lo reciba escribe la línea
> «Aprobó: XX, AAAA-MM-DD» en la cabecera y quita este párrafo.

## Lo que se construye

| Qué | Dónde | Cubre |
|---|---|---|
| La regla del RUC del país como puerto: normaliza (quita espacios y guiones) y dice si pasa. En el Perú, `esRucValido`, que ya existe y nadie usa al registrar | `paquetes/paises/pe` (la implementación), `modulos/identidad/contratos` (el puerto), `aplicaciones/servidor` (lo conecta, como ya conecta `ConsultasPorPais`) | RF-TAL-02, RF-TAL-38 |
| Abrir un negocio revisa el RUC con el puerto antes de la transacción, y responde 422 con el campo `ruc` y su texto | `modulos/identidad/servidor/rutas.ts`, contrato `AbrirNegocio` | RF-TAL-02 |
| La regla `identidad.negocios_abiertos_por_cuenta` (3), con su fecha | Una migración nueva sobre `identidad.regla` | RF-TAL-02 |
| `identidad.abrir_negocio` exige read committed, traba la cuenta con su propio candado y cuenta los negocios que abrió y donde sigue siendo dueña principal activa; pasado el tope, un código de error nuevo | Una migración nueva que reemplaza la función, con la firma de hoy | RF-TAL-02 |
| `identidad.cambiar_identificador_tributario`: cambia el RUC de la empresa activa del negocio si la cuenta es su dueña principal activa, con la regla de un RUC, un negocio (CV095), vacía la razón social guardada y anota quién, cuándo, el anterior y el nuevo. No sabe nada de avisos | Una migración nueva: la función y su tabla de anotaciones `control.correccion_del_identificador`, que solo se anexa, registrada con `nucleo.preparar_tabla` | RF-TAL-02 |
| `empleo.corregir_identificador_tributario(op_id, nuevo)`: toma el candado de publicaciones del negocio, revisa que ningún aviso haya salido de borrador, llama a la de identidad y, en la misma transacción, cierra los pedidos de R27 abiertos sobre el negocio cuando R27 exista | La misma migración | RF-TAL-02 |
| Publicar y anotar una consulta solo creen en una consulta hecha después de la última corrección del RUC | Una migración nueva que reemplaza `empleo.publicar_aviso` y `empleo.anotar_verificacion_de`, con su firma de hoy | RF-TAL-02, RF-TAL-04 |
| La ruta `POST /api/negocio/identificador` y «Corregir mi RUC» en Mi cuenta | `modulos/empleo/servidor` (la ruta, porque la regla de los avisos es de empleo), `aplicaciones/talento/src/rutas/cuenta.tsx` y una pantalla de un campo | RF-TAL-02 |
| Al publicar, el detalle `no_existe` lleva su propio texto y el enlace para corregir | `modulos/empleo/servidor/problema.ts`, la web del editor, `talento.json` | RF-TAL-04 |
| La carga del padrón guarda la razón social de los RUC de empresa que tienen negocio, o anota que la miró y no la pudo leer | `aplicaciones/servidor/src/cargar-padron.ts`, `paquetes/paises/pe/padron.ts` (leer el nombre de una línea), dos puertas nuevas para el rol de la carga y una columna nueva `nucleo.empresa.razon_social_mirada_en` | RF-TAL-04 |
| La ficha pública suma la razón social del padrón debajo del nombre | `empleo.aviso_publicado` (una columna nueva `[personal]` con estadísticas 0, copiada al publicar como hoy se copia el nombre), una puerta de empleo que la pone al día desde la carga, la ruta de la ficha y su pantalla | RF-TAL-04 |
| El caso del primer aviso de una empresa trae el RUC y la razón social, y aprobar espera a que la carga la mire | `modulos/empleo/contratos/equipo.ts` (el contrato del caso; la lista de negocios no cambia), la función que arma el caso, la que aprueba, el panel | RF-TAL-06 |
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
- Se decidió: `identidad.abrir_negocio` exige read committed (CV055, como
  `identidad.aceptar_invitacion`) y toma un candado por cuenta, con su propia
  clave (`identidad.abrir|<cuenta>`, nunca la de la persona, que toman
  olvidar y aceptar una invitación), en vez del de cuenta y operación de hoy.
  Con el candado, primero resuelve la operación repetida (repetirla no cuenta
  dos veces) y después cuenta las altas de la cuenta en
  `control.alta_de_negocio` cuyo negocio sigue activo y donde la cuenta
  sigue siendo dueña principal activa, y compara con la regla vigente. El
  tope se revisa antes de tocar `nucleo.empresa`, como la zona horaria: lo que
  responde no dice nada de otros negocios.
- Se descartó: contar en el servidor antes de llamar a la base. Dos pedidos a
  la vez verían los dos el mismo número y abrirían los dos. Se descartó
  también contar todas las altas: un negocio que R27 pasa a su dueña real
  seguiría contando para quien lo registró.
- Se rompe si: la transacción corre en repeatable read. La foto se toma en la
  primera sentencia, antes del candado, y el conteo no vería la apertura que
  lo hizo esperar: por eso CV055. Se rompe también si una cuenta abre
  negocios por otro camino que no deja su alta en `control.alta_de_negocio`.
  Hoy no hay otro.

**3. Corregir es cambiar la fila de la empresa, con su anotación aparte.**
- Se decidió: la corrección la manda `empleo`, porque la regla «sin avisos
  enviados» es de Talento, e `identidad` no llama a `empleo` (05-modulos).
  `empleo.corregir_identificador_tributario` toma el mismo candado que toman
  `empleo.publicar_aviso` y `empleo.anotar_verificacion_de`
  (`empleo.publicaciones|<negocio>`), revisa que ningún aviso del negocio haya
  salido nunca de borrador (cuentan también los que después se cerraron o se
  eliminaron: hoy ninguno vuelve a borrador) y llama a
  `identidad.cambiar_identificador_tributario`,
  que cambia `identificador_tributario` en la empresa activa, vacía la razón
  social y su hora de mirada (eran del RUC anterior) y anota en
  `control.correccion_del_identificador` el negocio, quién, cuándo, el RUC
  anterior y el nuevo. Todo en una transacción.
- Lo sabido del RUC anterior deja de valer: `control.verificacion_negocio`
  solo se anexa y no guarda el RUC consultado, así que publicar y anotar una
  consulta comparan con la hora de la última corrección del negocio. Una
  consulta anterior a esa hora queda en el registro, pero no habilita
  publicar, no decide si es persona natural y no manda sobre otra. La ruta de
  publicar ya toma la hora de la base antes de consultar y ya rechaza anotar
  un RUC que no es el del negocio (CV043); faltaba que publicar no usara una
  consulta vieja anotada antes de la corrección.
- La anotación solo se anexa. Sus dos columnas de RUC son `[personal]` con
  estadísticas 0: el RUC de una persona natural lleva su DNI. Hoy ningún
  camino olvida el RUC de un negocio (ni el de `nucleo.empresa`); cuando
  exista, vacía también estas dos columnas, en una migración marcada
  `-- olvidar:`. [HIPÓTESIS: hasta entonces quedan guardadas, como el RUC de
  la empresa; la ronda que construya ese olvido lo confirma.]
- Se descartó: dar de baja la empresa y crear otra con el RUC nuevo. Deja dos
  empresas por negocio, y todo lo que hoy busca «la empresa del negocio» tendría
  que elegir. Se descartó también guardar el RUC consultado en cada
  verificación: suma un dato personal a un libro para resolver lo que la hora
  de la corrección ya resuelve.
- Se rompe si: un aviso sale de borrador sin tomar el candado de
  publicaciones del negocio. Hoy solo sale por `empleo.publicar_aviso`, que lo
  toma. La prueba de dos a la vez (corregir y publicar) lo cubre.

**4. La razón social llega con la carga del padrón, solo para los RUC con negocio.**
- Se decidió: la carga de cada día pide a la base, antes de leer el archivo,
  los RUC de empresa con negocio activo (una puerta nueva para su rol, que
  devuelve solo el identificador). Hoy la carga lee todo el archivo antes de
  tocar la base; su contrato cambia a la vista: esta lectura corta va antes,
  en su propia transacción, y los bloques siguen subiendo después, en una
  sola. Al leer el archivo guarda en memoria la razón social de esas líneas, y
  en la transacción de los bloques la escribe con otra puerta, que deja
  `nucleo.empresa.razon_social` y `razon_social_mirada_en`. Si la línea trae un
  «|» de más y no se sabe dónde termina el nombre, o el RUC no está en el
  padrón, la puerta anota solo la hora de la mirada, sin razón social, y el
  caso del equipo dice que hay que mirarla en la consulta de la SUNAT. La
  puerta escribe solo si el RUC sigue siendo el del negocio: una corrección
  hecha mientras corría la carga gana.
- Aunque los bloques del padrón no cambien, la carga escribe la razón social
  de los RUC que todavía no tienen mirada. Si el archivo es el mismo y con la
  misma fecha (la carga responde «sin cambios» y no anota nada), los negocios
  nuevos esperan a la carga siguiente.
- Se descartó: guardar la razón social de todas las empresas del padrón. Son
  cientos de miles de filas [HIPÓTESIS: sin contar aquí; la medición del
  padrón de R9 (`medir-padron.ts`) ya cuenta los RUC por prefijo, y T8 anota
  la cifra] para mostrar las de unos pocos negocios. Se descartó también
  consultarla en línea: no hay un servicio de la SUNAT contratado.
- Se rompe si: el registro del flujo, que es público, imprime un RUC o una
  razón social. El contrato de la carga ya lo prohíbe, y una prueba revisa sus
  mensajes.

**5. La razón social de una persona natural no entra, por dos lados.**
- Se decidió: la puerta que entrega la lista devuelve solo los RUC cuya
  última consulta posterior a la última corrección dice que no es de persona
  natural; un RUC de persona natural, que lleva un DNI, nunca sale de la base
  hacia la carga, que corre en un servidor de GitHub. La carga vuelve a
  filtrar con `esDePersonaNatural` del paquete del país, y la puerta que
  escribe se niega si esa misma consulta dice persona natural o si no hay
  ninguna.
- Se descartó: que la base entregue todos los RUC con negocio y la carga
  filtre. Sacaría DNI de la base para nada. Se descartó también confiar solo
  en la carga: es un programa fuera de la base, y la regla que protege a una
  persona va también en la base.
- Se rompe si: el país suma una clase de RUC de persona que el catálogo marca
  mal. El catálogo tiene su fuente por prefijo.

**6. Lo público copia la razón social al publicar, como ya copia el nombre.**
- Se decidió: `empleo.aviso_publicado` suma la razón social junto a
  `nombre_publico`, con la misma regla (vacía en persona natural) y el mismo
  comentario `[personal]` con estadísticas 0. Cuando la carga la cambia, una
  puerta de `empleo` pone al día lo publicado de ese negocio, en la misma
  transacción que la puerta del núcleo que la guarda: cada módulo escribe sus
  tablas, y el núcleo no sabe de avisos.
- Se descartó: que la ficha lea la empresa en cada visita. Lo público se
  arma desde lo publicado para no tocar las tablas de los negocios (RF-TAL-07).
  Se descartó también que una sola puerta del núcleo escriba las dos tablas:
  el núcleo pasaría a depender de `empleo`.
- Se rompe si: la carga cambia la razón social y no llama a la puerta de
  `empleo`. Una prueba de la carga lo cubre.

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
| RF-TAL-02 | Corregir y publicar a la vez: o se publica y no se corrige, o se corrige y publicar se niega hasta una consulta del RUC nuevo | Sobre PostgreSQL, con dos conexiones |
| RF-TAL-02 | Una consulta «activo y habido» del RUC anterior, anotada antes de corregir, no habilita publicar con el nuevo ni decide si es persona natural | Sobre PostgreSQL |
| RF-TAL-02 | Abrir en repeatable read se niega (CV055) | Sobre PostgreSQL |
| RF-TAL-02 | Un negocio que la cuenta abrió y donde ya no es dueña principal activa no cuenta para su tope | Sobre PostgreSQL |
| RF-TAL-02 | La ruta de corregir rechaza un RUC mal escrito igual que la de abrir | De la ruta |
| RF-TAL-02 | Corregir cierra el pedido de R27 abierto sobre ese negocio (cuando R27 exista) | Sobre PostgreSQL |
| RF-TAL-02 | El recorrido del error del RUC y su corrección, en la web real | De punta a punta |
| RF-TAL-04 | La carga guarda la razón social de un RUC 20 con negocio y no la de un RUC 10 | De la carga, con un padrón chico |
| RF-TAL-04 | La puerta se niega a escribir razón social si la verificación dice persona natural o si no hay ninguna | Sobre PostgreSQL |
| RF-TAL-04 | La lista que recibe la carga no trae ningún RUC cuya consulta diga persona natural | Sobre PostgreSQL, con el rol de la carga |
| RF-TAL-04 | Una corrección mientras corre la carga: la razón social del RUC anterior no queda en el negocio | Sobre PostgreSQL, con dos conexiones |
| RF-TAL-04 | Con los bloques sin cambios, la carga igual guarda la razón social de un negocio nuevo | De la carga, con un padrón chico |
| RF-TAL-04 | La carga cambia la razón social y la ficha publicada la muestra cambiada | De la carga, sobre PostgreSQL |
| RF-TAL-04 | Una línea con un «\|» de más en el nombre no guarda razón social y deja anotada la hora de la mirada | De `padron.ts` y de la carga |
| RF-TAL-04 | La ficha de una empresa muestra la razón social; la de una persona natural, ningún nombre | De la ruta y de la pantalla |
| RF-TAL-04 | Al publicar con un RUC que no existe, el texto dice que lo revise y enlaza la corrección | De la ruta y de la pantalla |
| RF-TAL-04 | Los mensajes de la carga no llevan ningún RUC ni razón social | De la carga |
| RF-TAL-06 | El caso del primer aviso de una empresa trae RUC y razón social | Sobre PostgreSQL y del contrato |
| RF-TAL-06 | Antes de que la carga mire la razón social, aprobar se niega y el panel dice por qué | Sobre PostgreSQL y de la pantalla |
| RF-TAL-06 | Mirada y sin poder leerse, el caso pide mirarla en la consulta de la SUNAT y aprobar se puede | Sobre PostgreSQL y de la pantalla |
| RF-TAL-06 | La lista de negocios del panel sigue sin RUC ni razón social | Del contrato |

## Riesgos

- **Dos a la vez.** Dos aperturas de la misma cuenta: el candado por cuenta
  las pone en fila, en read committed (decisión 2). Corregir mientras se
  publica o se anota una consulta: los tres toman el candado de publicaciones
  del negocio, y una consulta anterior a la corrección no vale (decisión 3).
  La carga escribe la razón social mientras alguien corrige: la puerta solo
  escribe si el RUC sigue siendo el del negocio (decisión 4). La carga corre
  mientras un negocio envía su primer aviso: lo mira la carga siguiente, y el
  aviso espera (duda 4). Orden de los candados: la corrección toma el de
  publicaciones del negocio y nada más; abrir toma el de la cuenta y nada
  más. Ninguno espera al otro.
- **Sin internet o con un servicio caído.** Registrar y corregir no consultan
  nada fuera: siguen funcionando sin el padrón. Si la carga del día no llega,
  la razón social de los negocios nuevos tampoco, y su primer aviso espera en
  la cola; el panel lo dice. La razón social ya guardada no se pierde.
- **Una persona sin ayuda.** El error sale junto al campo con lo que hay que
  revisar, el tope dice a quién escribir y la corrección está donde Rosa ve su
  negocio. Se prueba con alguien sin contexto técnico antes de dar la ronda
  por terminada.
- **Los RUC que ya se guardaron con espacios.** El índice de un RUC, un
  negocio compara el texto tal cual: un RUC guardado antes de esta ronda con
  un espacio no choca con el mismo número limpio. Nadie cambia esas filas con
  SQL a mano. Esas filas nunca pudieron publicar, porque la consulta da por
  inexistente un RUC mal escrito, así que su dueña lo puede corregir con
  «Corregir mi RUC», y la corrección guarda el número limpio. [HIPÓTESIS: hoy son pocas o ninguna, porque Talento solo
  abrió por tandas (R21); contarlas pide leer la base real, y eso lo hace un
  administrador, no una sesión.]
- **El tope no frena a quien crea muchas cuentas.** Sube el costo de acaparar
  de una sesión a muchas cuentas de Google. Lo que queda lo atienden R27 y la
  pausa del equipo (RF-TAL-35).

## Qué no cambia

- La regla de un RUC, un negocio, su índice y su respuesta CV095.
- La consulta del padrón al publicar y la revisión de fondo (RF-TAL-04).
- R27 y su cola, salvo una regla: usan el puerto del RUC de esta ronda, y un pedido abierto se cierra cuando el negocio pedido corrige su RUC (duda 5). Si R27 se construye después, su plan la suma.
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
