# La comunidad se muda a la base nueva: plan

Autor: FA
Fecha: 2026-12-25
Aprobó: FA, 2026-12-25

## La forma, en un minuto

```text
Hoy
  comunidad.coddvisor.com
    Worker «repartidor» (Cloudflare)
      función «servicio» (proyecto coddvisor-sistema)      sistema/
        base coddvisor-sistema, esquema comunidad          17 migraciones

Después
  comunidad.coddvisor.com
    Worker «repartidor» (Cloudflare), con un destino nuevo
      función «comunidad» (proyecto público)               modulos/comunidad/
        base coddvisor-talento-comunidad, esquema comunidad
                                                           8 migraciones nuevas
  coddvisor-sistema: entera y en reposo. Nada le pide nada.
```

Son cuatro etapas, en fila. Cada una deja algo que se puede comprobar:

| Etapa | Qué deja comprobable | Tareas |
|---|---|---|
| 1. Los cimientos | La base pública tiene el esquema de la comunidad, cerrado y vacío. La del ERP, nada | 17 |
| 2. El contenido | Una base armada de nuevo publica las mismas 111 direcciones. Cada caso de prueba de la base tiene su par | 11 |
| 3. El programa | La comunidad nueva responde en una dirección que no es pública, y la comprobación da cero diferencias no admitidas | 16 |
| 4. El cambio y el reposo | La dirección pública sale de la base nueva. La vieja queda en reposo. Los documentos, al día | 10 |

## Lo que se construye

| Pieza | Qué es | Cumple |
|---|---|---|
| Esquema `comunidad` en la base pública | 30 tablas: 12 de control, 12 catálogos y 6 comunes. No viajan las 4 del correo. Una tabla nueva, `comunidad.pais` | BD-01, BD-16, BD-18 |
| Las puertas | 31 de las 39 de hoy: 22 de persona y 9 de servicio. No viajan las 8 del correo | BD-14, BD-05 |
| El sello sin cuenta | `comunidad.sellar_sin_cuenta()` en las 6 tablas comunes | BD-09 |
| Los permisos | `coddvisor_puertas_comunidad` (dueño de las puertas), `coddvisor_comunidad` (el permiso del programa) y `coddvisor_entrada_comunidad` (con el que entra, con tope de conexiones) | BD-05, BD-14 |
| Las migraciones | 8 archivos en `paquetes/base/migraciones-talento-comunidad/`. Ninguno en lo común | BD-15, CT-01 |
| El contenido | Las 94 preguntas de ejemplo, los 15 espacios, los catálogos y los ajustes del Perú, con el instante de carga como dato. La apertura, al final | RNF-DIS-02, BD-16 |
| Las reglas que cambian | La base 02 (BD-05, BD-09, BD-14, BD-15 regla 6 y BD-16), la base 05, `CLAUDE.md`, `.claude/rules/servidor.md`, `paquetes/base/destinos.ts` y `paquetes/base/verificador.ts`, con sus pruebas | BD-05, BD-09, BD-14, BD-15, BD-16 |
| Las fotos y los sellos | Cambian los de la base pública. Los de la base del ERP, no | BD-15, CT-01 |
| El módulo `comunidad` | `modulos/comunidad/` (lecturas, puertas, páginas, mapa, copia de las guías y rutas) y su página `arquitectura/modulos/comunidad.md` | BD-16, RNF-DIS-03 |
| La función `comunidad` | `aplicaciones/servidor/src/edge/comunidad.ts` y su entrada en `aplicaciones/servidor/supabase/config.toml` | BD-05, RNF-DIS-03 |
| El reloj de la copia | Una tarea por hora en la base pública, en `aplicaciones/servidor/src/programar-trabajos.ts` | RNF-DIS-02, RNF-DIS-03 |
| El flujo «Contar la base vieja» | En `.github/workflows/`, entorno `base-real`, lo lanza un administrador. Solo lee y solo entrega números | RNF-SEG-05, RNF-PRI-06 |
| La herramienta «Comparar la comunidad» | `herramientas/comparar-comunidad/` y su flujo | RNF-DIS-03 |
| El destino nuevo del Worker | En `sistema/aplicaciones/repartidor/` y `sistema/herramientas/repartidor/despliegue.ts`: dirección y secreto propios para la comunidad, y un dato que dice `vieja` o `nueva` | RNF-DIS-02, RNF-DIS-03 |
| La lista de pares | Cada caso de prueba de hoy con su par nuevo, o retirado con su porqué, y la prueba que lo exige | BD-16 |
| El reposo | Los cinco flujos de `base-real` que cambian la base vieja, sin sus disparadores y con su nota | RNF-SEG-05 |
| Los documentos | El inventario (`arquitectura/consultas/datos-personales.json`), `bases-por-producto.md`, `comunidad-etapa-4.md` y las bases 02 y 05 | RNF-PRI-06 |

Nada baja al teléfono y nada es libro. No hay pantallas nuevas: siguen las
páginas que arma el servidor.

## Decisiones

### 1. Una función, cuatro etapas

- **Se decidió:** una sola especificación, un solo plan y una sola lista de
  tareas, en cuatro etapas. Cada etapa cierra con su comprobación y va en sus
  propias solicitudes de código. Son 54 tareas; ya hay planes unidos de
  42 a 66.
- **Se descartó:** cuatro funciones, cada una con su especificación y su plan.
  Son tres solicitudes de plan más esperando a un administrador antes de
  escribir código, y las doce decisiones de abajo quedarían repetidas en
  cuatro documentos que con el tiempo dirían cosas distintas.
- **Se rompe si:** la etapa 1 se une y la 3 se abandona: la base pública
  queda con un esquema que nadie lee. Por eso cada etapa deja la base en un
  estado que se sostiene solo: cerrado para escribir y, hasta la etapa 2,
  cerrado también para leer.

### 2. El programa vive en el lugar nuevo

Decidido el 25-dic-2026 (FA).

- **Se decidió:** el programa pasa a `modulos/comunidad/` y corre como una
  función propia, `comunidad`, del proyecto público. Se mueven 17 archivos
  (3 285 líneas) y sus 135 casos de prueba, que pasan a vitest. Los textos de
  las páginas pasan al catálogo de textos. Lo de la comunidad en `sistema/`
  queda congelado: el programa viejo sigue vivo durante la ventana y descansa
  con la base vieja.
- **Se descartó:**
  - Dejarlo en `sistema/` apuntando a la base nueva. Sus pruebas arman la
    base con las migraciones viejas; para armar la nueva tendrían que cruzar
    de npm y Node 24 a `paquetes/base`. Y la comunidad sería lo último que
    impide retirar `sistema/`.
  - Montar sus rutas dentro de la función de Talento. Compartirían proceso y
    conexión: un fallo al armar una página alcanzaría a Talento.
- **Se rompe si:** al pasar las frases al catálogo cambia un solo carácter,
  como un espacio o una comilla. La comprobación lo marca como diferencia no
  admitida y el cambio no se puede hacer. Por eso las 44 pruebas de las
  páginas viajan antes que el código de las páginas.

Dos reglas hablan de otra cosa y hay que decir la excepción (decisión 7): «un
componente, un diseño» y las reglas del servidor, que suponen rutas con
negocio y `op_id`. Las páginas de la comunidad las arma el servidor, para que
un buscador las lea sin correr programas, y son públicas.

### 3. Las puertas se abren como en la base pública

Hoy 39 puertas piden una firma del sistema anterior, en 68 lugares.

- **Se decidió:** las dos formas que la base pública ya usa.
  - **22 puertas de persona.** El servidor abre con `portero.abrir_persona` y
    la puerta empieza con `comunidad.exigir_persona()`, calcada de
    `empleo.revisar_persona()`. Reemplaza los 26 usos de
    `identidad.cuenta_activa`: el portero solo abre una cuenta activa.
  - **9 puertas de servicio** (las de leer un caso, la tanda del mapa y la
    copia de las guías). Solo las ejecuta `coddvisor_comunidad` y empiezan
    con `comunidad.exigir_servicio()`, como las tareas programadas de
    Talento, que ejecuta solo `coddvisor_trabajos`.
  - **Una regla nueva del verificador:** toda puerta del esquema `comunidad`
    empieza por una de las dos.
  - **Los propósitos de las firmas desaparecen.** Separaban usos de una firma
    que se podía repetir. Sin firma, cada puerta es su función con su
    permiso.
  - **El programa no recibe todavía una llave del portero.** Ninguna pantalla
    escribe. Su llave es parte de lo que tiene que existir para abrir.
- **Se descartó:**
  - Traer las firmas viejas. Serían dos formas de abrir puertas en la misma
    base, y vivirían en lo común a las dos bases, donde no puede haber nada
    de la comunidad.
  - Una forma nueva en el portero común. Cambia el núcleo de las dos bases
    para algo que el permiso del rol ya resuelve.
- **Se rompe si:** una puerta de servicio queda con permiso para
  `coddvisor_app`: Talento podría mover la copia de las guías. Una prueba
  recorre los permisos de cada puerta.

### 4. Quien publica sin firma no queda anotado

- **Se decidió:** las 6 tablas comunes de la comunidad cambian el sello de
  siempre por `comunidad.sellar_sin_cuenta()`, que deja vacíos `creado_por` y
  `actualizado_por`. El precedente es `empleo.sellar_visita`.
- **Se descartó:** el sello de siempre. Anota la cuenta que abrió el portero
  en una columna que lee cualquier programa: dejaría escrito quién publicó
  cada pregunta «sin firma». En la base vieja la puerta no llevaba cuenta.
- **Se rompe si:** alguien suma una tabla común a la comunidad y le deja el
  sello de siempre. Una prueba recorre todas las tablas comunes del esquema
  después de cada puerta que escribe, y el verificador exige el sello propio.

### 5. El país es un catálogo propio; su hora, el parámetro de siempre

- **Se decidió:** una tabla mínima, `comunidad.pais`, con la fila del Perú,
  adonde apuntan las 10 llaves que hoy van a la lista de países del sistema
  anterior. La zona horaria se lee de `nucleo.parametro_legal`, clave
  `pais.zona_horaria`, que ya está sembrada para el Perú y es la que usa
  Talento.
- **Se descartó:**
  - Revivir la lista de países en lo común: sería una segunda forma de decir
    la hora de un país, y una tabla que el ERP no usa.
  - Solo revisar que el código tenga dos letras: una apertura para un país
    que no existe sería válida.
- **Se rompe si:** entra un segundo país en `comunidad.pais` sin su zona
  sembrada: toda página con fecha falla. Una prueba exige que todo país de la
  comunidad tenga zona vigente.

### 6. Ocho migraciones con el estado final, no las diecisiete historias

- **Se decidió:** el esquema entra en su estado final, en
  `paquetes/base/migraciones-talento-comunidad/`:
  1. el esquema, los permisos, las ayudas y `comunidad.pais`;
  2. los catálogos y los ajustes del Perú;
  3. los perfiles y el perfil reservado;
  4. las conversaciones;
  5. lo del equipo y las guías;
  6. seguir y los avisos, sin el correo;
  7. el contenido;
  8. la apertura del Perú, para leer. Va última, así nada se lee a medio
     armar.

  La puerta que carga lo del equipo recibe el instante como parámetro. El
  contenido lo genera la herramienta de hoy desde
  `arquitectura/propuestas/comunidad-contenido-inicial.md`, con el texto
  final de las respuestas ya corregidas.
- **Se descartó:** portar las 17 una por una. Arrastra las piezas del correo,
  crea cosas para retirarlas después y repite siete cargas de corrección.
- **Se rompe si:** una migración de la comunidad cae en lo común o nombra
  algo de Talento. La revisión de destinos la frena, y además la base del ERP
  nacería con algo de la comunidad.

### 7. Las reglas cambian a la vista, antes de la primera migración

- **Se decidió:** una solicitud propia, la primera de la etapa 1, con el
  documento, la revisión automática y la prueba juntos:
  - **BD-15, regla 6:** la lista de permisos de cada base suma los de la
    comunidad, con dueño «talento-comunidad».
  - **BD-16:** la lista cerrada del verificador nuevo suma las 12 tablas de
    control de la comunidad. Hoy no nombra ninguna. Las 4 del correo pasan a
    «llegan después».
  - **Control que apunta afuera:** una marca apunta a su conversación. Esas
    tablas entran a la lista de excepciones, una por una y con su porqué.
  - **BD-05:** la tabla de permisos por clase no cambia. Cambia el párrafo de
    `coddvisor_comunidad`, que deja de ser dueño de puertas y pasa a ser el
    permiso del programa.
  - **BD-09:** las tablas comunes de la comunidad sellan sin cuenta.
  - **BD-14:** la lista de dueños de puertas suma el de la comunidad.
  - **La base 05, `CLAUDE.md` y las reglas del servidor:** las páginas que
    arma el servidor y las rutas públicas de la comunidad, dichas como
    excepción.
- **Se descartó:** cambiar cada regla junto con el código que la necesita. El
  verificador pondría en rojo cada solicitud de la etapa 1, y la regla
  cambiaría sin que nadie la leyera aparte.
- **Se rompe si:** la solicitud de reglas se une y la etapa 1 se demora: las
  reglas nombran tablas que todavía no existen. La prueba de la lista cerrada
  admite «llegan con la etapa 1» hasta que lleguen.

### 8. Tres permisos, y un tope de conexiones

- **Se decidió:**
  - `coddvisor_comunidad` no hereda de `coddvisor_app`. Lee las 18 tablas
    comunes y catálogos de la comunidad y ejecuta sus 31 puertas, la lectura
    del parámetro de la zona y `portero.abrir_persona`. Nada más.
  - Una regla nueva del verificador exige que no tenga ningún permiso fuera
    de esa lista. Así «no lee nada privado» no depende de la memoria de
    nadie.
  - `coddvisor_entrada_comunidad` entra y solo puede tomar ese permiso. Lleva
    tope de conexiones, el primero del repositorio. El número sale de la
    prueba de carga y lo fija un administrador en una solicitud.
- **Se descartó:** que el programa use `coddvisor_app`, como Talento. Un
  fallo en la comunidad leería todo lo común de Talento, y los dos
  compartirían el turno de conexiones.
- **Se rompe si:** el tope es más alto que lo que queda del total del plan de
  la base después de Talento y sus tareas. Un buscador recorre las 111
  páginas en frío, la comunidad toma su tope, y Talento responde «inténtelo
  otra vez» con la comunidad sana. Por eso el número se mide.

### 9. La base vieja se cuenta; lo quitado nunca pasa por el repositorio

- **Se decidió:**
  - Un flujo, «Contar la base vieja», que lanza un administrador. Abre una
    lectura que no puede escribir y deja en su resumen solo: las filas de
    cada tabla de la comunidad y de las cuentas del sistema anterior, cuántos
    instantes distintos de carga hay (se espera uno) y cuántas marcas de
    «quitado», sin decir cuáles.
  - Corre antes de unir la primera migración, porque unir es armar en la base
    real, y otra vez antes del cambio. Si algo que escribe una persona no da
    cero, falla en rojo y dice en una frase qué número falló.
  - El instante de carga va en la migración del contenido. Ya es público: las
    páginas lo llevan.
  - Lo quitado: con cero marcas, no viaja nada y su pieza no se construye.
    Con una o más, viaja de base a base y entra por la puerta de siempre,
    `comunidad.quitar_de_guia`. No pasa por el repositorio, ni por un
    registro, ni por un archivo que alguien pueda bajar. El cómo se decide
    con el número a la vista, como un cambio de este plan, antes del cambio.
- **Se descartó:** escribir los identificadores de lo quitado en una
  migración. Es lo más simple, pero deja para siempre, en un repositorio
  público, la lista de lo que alguien pidió quitar.
- **Se rompe si:** entre la primera cuenta y el cambio el sitio quita una
  pregunta. La segunda cuenta daría una marca más que la primera: por eso se
  comparan las dos corridas.

### 10. La comprobación lee lo que ve un buscador

- **Se decidió:** una herramienta en `herramientas/comparar-comunidad/`.
  - Lee la vieja por su dirección pública y la nueva por la dirección de su
    función, con su secreto. Sin secreto no responde: no es pública y ningún
    buscador la guarda. La función nueva arma sus enlaces con la dirección
    pública, así las páginas salen iguales.
  - Recorre el mapa, cada conversación, las tres listas hasta su última
    página, la lista fija de búsquedas, las indicaciones para buscadores, una
    dirección que no existe y una quitada, si la hay.
  - Compara la respuesta y el cuerpo, letra por letra, leyendo cada par de
    páginas una tras otra.
  - Reconoce las dos diferencias admitidas por regla, no por una lista de
    excepciones, y las informa.
  - Guarda la foto de la vieja, que ya es pública, para repetir al final de
    la ventana.
- **Se descartó:** comparar las dos bases por dentro. Pide las llaves de dos
  entornos en un mismo trabajo y no compara lo que ve quien lee.
- **Se rompe si:** una frase lleva el día de hoy y la comprobación cruza la
  medianoche de Lima: todo difiere. Por eso lee de a pares.

### 11. El cambio es una línea, y la vuelta atrás también

- **Se decidió:**
  - El Worker gana un destino propio para la comunidad. Cuál usa lo dice un
    dato del repositorio: `vieja` o `nueva`.
  - El cambio es una solicitud de una línea. Al unirla, el Worker se publica
    con su mecanismo de hoy: primero a nadie, una sonda, después a todos, y
    vuelve atrás solo si la sonda falla. Volver atrás es revertirla. El
    ensayo es eso mismo, ida y vuelta, con la comprobación en cada punta.
  - Dos relojes durante la ventana. El del Worker sigue despertando a la
    vieja. La nueva tiene el suyo en la base pública desde antes del cambio.
    Cada base reparte su turno, así no se pisan. El sitio recibe dos lecturas
    por hora.
  - Al terminar la ventana: el Worker deja de despertar a la vieja y pierde
    ese destino. Los cinco flujos que cambian la base vieja pierden sus
    disparadores y llevan una nota con la fecha y el porqué. El del Worker
    sigue. Las llaves quedan guardadas donde están.
- **Se descartó:** cambiar una variable del entorno y lanzar el flujo a mano.
  Son dos pasos sin revisión, y otro despliegue del Worker podría publicar
  con la variable a medio cambiar.
- **Se rompe si:** el Worker tiene guardada una página de la nueva y se
  vuelve atrás: por un minuto sirve una mezcla. Solo es inocuo si las dos
  muestran lo mismo. Por eso no hay cambio sin la comprobación en verde.

### 12. Las pruebas viajan con una lista de pares

- **Se decidió:**
  - Los 251 casos de la base pasan a `paquetes/base/pruebas/comunidad/`. Los
    de dos conexiones a la vez, al arnés de carreras del servidor.
  - Los 135 del programa y los de las herramientas, al módulo y a
    `herramientas/`.
  - Un archivo de pares: cada caso viejo, por archivo y nombre, con su par
    nuevo o «retirado» y su motivo. Una prueba lee los nombres de los dos
    lados y falla si un caso no figura, si su par no existe o si el motivo no
    es «correo» o «entrada vieja».
  - Los casos de firmas no se retiran: su par es «pide al portero» o «solo la
    ejecuta el permiso de la comunidad».
- **Se descartó:** dar por buena la cobertura contando casos. Dos números
  parecidos no dicen cuál se perdió.
- **Se rompe si:** alguien renombra un caso viejo durante la ventana. La
  prueba de pares falla, y hay que mirar: es lo que se quiere.

## Pruebas

| Código | Prueba |
|---|---|
| BD-01 | «BD-01: cada tabla de la comunidad está registrada con su clase y lleva comentario en cada columna» |
| BD-05 | «BD-05: el permiso de la comunidad no lee ni ejecuta nada fuera de su lista»; «BD-05: el permiso de Talento no lee ninguna tabla reservada de la comunidad»; «BD-05: el permiso con que entra la comunidad tiene tope y solo toma el de la comunidad» |
| BD-09 | «BD-09: publicar sin firma no deja la cuenta en ninguna columna que lee otro permiso» |
| BD-14 | «BD-14: toda puerta de la comunidad es de su dueño de puertas y empieza por exigir persona o exigir servicio»; «BD-14: una puerta de persona sin portero abierto se niega» |
| BD-15 | «BD-15: las migraciones de la comunidad están solo en su carpeta y no nombran nada de otra base»; «BD-15: la foto y el sello de la base del ERP no cambian» |
| BD-16 | «BD-16: las doce tablas de control de la comunidad están en la lista cerrada, y ninguna otra»; «BD-16: la base del ERP nace sin esquema, tabla ni permiso de la comunidad» |
| BD-18 | «BD-18: cada tabla de la comunidad lleva estado; retirar es cambiarlo, nunca borrar» |
| CT-01 | «CT-01: cada migración de la comunidad va después de la última de main en la base pública» (la revisión del candado, que ya existe) |
| RNF-DIS-02 | «RNF-DIS-02: cargar el contenido dos veces deja las mismas 94 conversaciones, con el mismo instante»; «RNF-DIS-02: el cambio aplicado dos veces deja el mismo destino» |
| RNF-DIS-03 | «RNF-DIS-03: si el sitio no responde, la copia no quita nada y las páginas siguen»; «RNF-DIS-03: si la base no da turno, la página pide intentarlo otra vez y no muestra ningún dato»; «RNF-DIS-03: si la función nueva no responde, el Worker sirve su aviso» |
| RNF-PRI-06 | «RNF-PRI-06: el inventario nombra cada columna personal de la comunidad, su base y qué pasa al olvidarla» (la prueba del inventario, con las filas nuevas) |
| RNF-SEG-05 | «RNF-SEG-05: el flujo que cuenta la base vieja solo lee y solo entrega números» |

Por cada punto de «Terminado cuando»:

| Punto | Prueba |
|---|---|
| Armar dos veces no cambia nada | La de RNF-DIS-02, sobre una base como la real |
| Cada caso tiene su par | La prueba de pares (decisión 12) |
| La cuenta da cero | El flujo de contar, en rojo si no |
| Ninguna diferencia fuera de las admitidas | La herramienta de comparar, y sus propias pruebas: reconoce las dos admitidas y ninguna otra. En una base de prueba: «la base armada de nuevo publica las mismas 111 direcciones del mapa del 25-dic-2026» |
| Lo de las guías, con preguntas de prueba | Los 24 casos de la copia y los 4 de lo quitado, con su par |
| Los permisos | Las tres de BD-05 |
| Quien publica sin firma | La de BD-09 |
| Escribir está cerrado | «BD-16: con la apertura del Perú, leer está abierto y toda puerta que escribe responde cerrada» |
| La base no responde o no da turno | Las de RNF-DIS-03 |
| El cambio y la vuelta atrás, ensayados | El ensayo de ida y vuelta, con la comprobación en cada punta. Queda anotado en su tarea |
| Nada le pide nada a la base vieja | «RNF-SEG-05: ningún flujo activo usa el entorno de la base vieja, salvo el del Worker»; «RNF-DIS-03: el Worker no tiene destino de la base vieja» |
| El país | «BD-16: no existe un espacio, un ajuste ni una apertura de un país que la comunidad no conoce»; «BD-16: todo país de la comunidad tiene zona horaria vigente» |

## Riesgos

**Dos a la vez**

- La copia vieja y la nueva leen el sitio en la misma hora. Cada base reparte
  su turno y no comparten nada.
- Dos vueltas de la copia nueva, porque el reloj reintenta mientras la
  anterior sigue: la puerta que toma el turno da uno solo. Su caso viaja al
  arnés de carreras.
- Un despliegue del Worker por otro motivo mientras se une el cambio: los dos
  publican el mismo dato del repositorio.
- Una migración de la comunidad y una de Talento el mismo día: van por el
  mismo flujo y en orden de fecha. Una de la comunidad que falle frena a
  Talento: ninguna se une sin haber pasado el ensayo en una base como la
  real.

**Un servicio caído**

- El sitio: la comunidad muestra lo que tenía. No pierde nada: vuelve a pedir
  a la hora siguiente.
- El reloj de la base pública: no entran preguntas nuevas de las guías y las
  páginas siguen. Nadie se entera si nadie mira: hoy tampoco hay alerta. La
  etapa 3 deja una revisión de «la copia no corre hace varias horas».
- La función nueva, en frío o caída: el Worker sirve lo guardado o su aviso.
- La base pública sin turno: «inténtelo otra vez», sin ningún dato.

**Una persona sin ayuda**

- Quien llega de un buscador a una dirección vieja ve la misma página: es el
  criterio de aceptación.
- El administrador que hace el cambio une una solicitud de una línea y lee un
  informe que dice «cero diferencias» o cuáles. El flujo de contar dice en
  una frase qué número falló.

**Lo que hoy no se sabe, y dónde se sabe**

| Qué | Dónde se confirma |
|---|---|
| Cuántas marcas de «quitado» hay | La primera cuenta. Decide si su pieza se construye |
| Que las 94 comparten un instante. Comprobado en 80; las otras 14 se deducen del orden del mapa | La primera cuenta |
| Que el tope del permiso vale también detrás del repartidor de conexiones del proveedor | El arnés de carreras y la prueba de carga |
| La lista exacta de tablas de control que apuntan afuera | La tarea de la regla, leyendo las 17 migraciones |
| Cuántos casos se retiran: unos 11 del correo, y los de la entrada vieja sin contar | La lista de pares |
| Que una tabla común de hoy, la de conteos de descripción, ya no se usa | Su tarea. Si se usa, viaja |
| Que pasar los textos al catálogo conserva cada carácter | Las 44 pruebas de las páginas, antes que el código |

## Qué no cambia

- Las direcciones, las páginas, su hoja de estilos, el mapa y las
  indicaciones para buscadores.
- Escribir sigue cerrado. Ninguna pantalla nueva y ninguna llave del portero
  para el programa.
- El correo de los avisos y la entrada vieja: no viajan.
- La base del ERP, su foto y su sello. Lo ya despachado y lo común a las dos
  bases: ni un archivo.
- La tabla de permisos por clase y la función que registra cada tabla.
- El sitio y su base. Solo reciben una lectura más por hora durante la
  ventana.
- El Worker sigue viviendo en `sistema/`, con la hoja de estilos de la
  comunidad. Darle al ERP el suyo es el paso 10 de la propuesta de las bases.
- La base vieja: sus filas, sus tablas, su proyecto y sus llaves. Las copias
  de respaldo propias siguen apagadas.
- Las puertas no ganan `op_id`. No está en la lista cerrada de «puesto al
  día»: queda anotado entre lo que tiene que existir para abrir, junto con la
  llave del portero del programa y las tres condiciones.

## Skills y revisores

- **Skills:** `base-de-datos` (las 8 migraciones, los permisos y el reloj),
  `modulo` (el módulo nuevo y su página), `ruta-de-api` (la función y sus
  rutas, con su excepción) y `textos` (las frases en el catálogo).
- **Subagente `revisor-de-base`:** con cada migración.
- **`/revision-adversaria`:** al cerrar las etapas 1, 2 y 3. Hay tablas,
  migraciones, permisos y datos personales. El revisor de privacidad mira el
  sello sin cuenta y los tres permisos; el de concurrencia, el turno de la
  copia.
- **Antes de unir cada migración:** el ensayo en una base como la real,
  porque cambia dueños y permisos.
- **Antes de dar cada etapa por terminada:** `pnpm verificar` en la raíz, y
  `npm run verificar` dentro de `sistema/` cuando la etapa toca el Worker.
