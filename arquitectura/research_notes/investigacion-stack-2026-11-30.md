# Investigación del stack: dónde se sostiene y dónde falla

Hecha el 30-nov-2026 en la rama `investigacion/stack`, a pedido de Felipe
Alvarez. Pone a prueba el análisis del mismo día (pestaña «Stack técnico» del
documento «Requerimientos de Coddvisor») contra fuentes, contra el código del
repositorio y contra mediciones propias. No cambia nada de `sistema/` ni de
`arquitectura/bases/`. Es una investigación, no una decisión.

**Estado al 1-dic-2026.** La arquitectura de este informe (la caja como página
web instalable con Preact) la reemplazó el stack desde cero, con app nativa.
Lo que sigue valiendo y las preguntas que siguen abiertas están en
[`investigacion-del-stack-indice.md`](investigacion-del-stack-indice.md).

## Cómo leer las cifras

Cada dato lleva su nivel:

| Nivel | Qué quiere decir |
|---|---|
| **medido** | Lo midió esta investigación con el código de `bench/`, en Chromium sobre Linux. No es un teléfono |
| **leído** | Fuente primaria abierta y leída: el código de un paquete de npm, el registro de npm, la documentación de Supabase leída completa con su buscador oficial, el texto inicial de issues de GitHub, el código del repositorio |
| **extracto** | Visto en el resumen que un buscador hace de una página primaria, sin abrir la página |
| **estimado** | Cálculo propio, con los supuestos escritos al lado |
| **sin confirmar** | No se encontró fuente o las fuentes se contradicen |

**Límite importante.** La red de esta sesión no dejó abrir webkit.org,
bugs.webkit.org, sqlite.org, supabase.com, developer.chrome.com, chromestatus.com,
caniuse.com, postgresql.org, pgbouncer.org, sunat.gob.pe, cpe.sunat.gob.pe,
developers.facebook.com, powersync.com ni docs.powersync.com. Además se
agotó el cupo de 200 búsquedas del turno. Por eso buena parte de lo externo es
«extracto». Para subirlo a «leído» hay que permitir esos dominios en la red de la
sesión y repetir la parte que corresponda (lista en «Preguntas que solo Felipe
decide»).

## Veredicto en cinco líneas

1. La dirección se sostiene: TypeScript, la caja como PWA (página web instalable) con SQLite en un Worker, y PostgreSQL en São Paulo. Pero tres piezas, tal como están escritas, pueden perder ventas. Son la bajada «por un número que solo crece», el almacén opfs-sahpool con sus opciones por omisión y la caja en iPhone con iOS 26.x. (opfs-sahpool es el modo de SQLite que guarda en el OPFS, el sistema de archivos privado del navegador.)
2. En la caja, opfs-sahpool con WAL (registro de escritura anticipada) fue lo mejor medido. Pide además `preserveOnInitFailure`, una sola pestaña dueña y una segunda copia de lo que no subió. Sin esa opción, un error pasajero al abrir borró 100 de 100 ventas (medido). Con WAL, cobrar baja de 219 a 99 ms con la CPU (procesador) a un cuarto (medido).
3. Preact se sostiene por peso: 7.3 frente a 69.4 KiB (kibibytes, de 1,024 bytes) comprimidos para la misma pantalla (medido). Pero la IA (inteligencia artificial) escribirá React 19, y preact/compat no trae `useActionState`, `useOptimistic` ni `useFormStatus` (medido). Su `useTransition` nunca marca «pendiente». Hace falta una regla escrita y una revisión que lo atrape.
4. Las Edge Functions sirven para empezar, con dos deudas nuevas. Una es Deno: según un extracto, su equipo pasó a Cloudflare el 9-oct-2026. La otra es el portero, que no puede correr en una réplica de lectura. Con recuperación al minuto, el proyecto cuesta unos US$ 130 al mes, porque exige el tamaño Small (leído).
5. El costo que decide el margen es el comprobante, no la infraestructura (US$ 25 a 329 al mes de 5 a 500 tiendas, estimado). Además, el código QR (código de barras bidimensional) de la boleta llevaría el «valor resumen» de la firma, según un extracto de la norma. Sin red, la caja no tiene ese valor. Hay que confirmarlo con un contador antes de diseñar la emisión de la ola 2.

## El stack capa por capa, después de esta revisión

| Capa | Elección | Alternativa seria | Evidencia | Confianza |
|---|---|---|---|---|
| Lenguaje | TypeScript en la caja, el servidor y el paquete fiscal | Java o Kotlin solo en el servidor | Un solo cálculo de precios e impuestos sin red y en el servidor. En TypeScript generado por modelos, el 94 % de los errores de compilación son de tipos (arXiv 2504.09246, extracto). En tareas reales de repositorio, los agentes resuelven menos en TypeScript que en Java o Python (Multi-SWE-bench, SWE-PolyBench, extracto) | Alta |
| Envoltura de la caja | PWA instalada desde el enlace, en las tres plataformas | Android: Trusted Web Activity (usa Chrome por dentro) si algún día hace falta un APK (paquete de instalación de Android) | El WebView de Capacitor no tiene Web Serial ni Web Bluetooth (las conexiones serie y Bluetooth del navegador) (blink-dev, extracto). Capacitor 9.0.0 salió hoy (leído en npm) | Media |
| Base en el equipo | SQLite 3.54.1 oficial, VFS (sistema de archivos virtual de SQLite) opfs-sahpool, `preserveOnInitFailure: true`, una pestaña dueña con Web Locks, y WAL en modo exclusivo (provisional hasta la prueba 2) | wa-sqlite con OPFSCoopSyncVFS (lo que usa PowerSync): con el diario por omisión rindió igual que opfs-sahpool; con WAL no se midió | Mediciones de esta investigación. Código de 3.54.1 (leído) | Media en Android hasta las pruebas 2 y 4; baja en iPhone hasta la prueba 1 |
| Segunda copia local | Cada venta no subida también en IndexedDB con `durability: 'strict'` | Solo SQLite | Una venta escrita sola en IndexedDB tarda 1.6 ms sin freno y 10.4 ms con freno (medido); la doble escritura, sin medir. Reportes de páginas en ceros en iPad (leído en el issue) | Media |
| Subida | El contrato propio de comandos sellados | La cola de subida de PowerSync, que igual llama a un servidor propio | Contrato leído en `sistema/contratos/caja/`. Sus huecos, en la sección «El contrato de la caja» | Alta en el diseño, media en lo que cubre |
| Bajada | Propia, con un contador por negocio que se incrementa bajo bloqueo de fila, en la misma transacción del cambio | PowerSync Cloud en su región BR (Brasil) (sa-east-1) o PowerSync autoalojado, Apache-2.0 desde el 3-nov-2026 (leído en npm) | Documentación de PostgreSQL sobre secuencias; estrategia «per-space version» de Replicache (extracto) | Media |
| Pantallas | Preact 11 con TSX (TypeScript con marcado de pantallas) y Vite, con una regla escrita de qué API (interfaz para programas) usar | Solid si el peso manda (cero ofertas de empleo halladas en el Perú, extracto); React 19 si una librería lo exige | Medido: peso, interacción y compatibilidad | Alta en peso, media en talento |
| Servidor | Edge Functions de Supabase en sa-east-1, con código de Request y Response. Sus pruebas ya corren en Node; falta correrlo una vez en el motor real de Supabase | Un contenedor con Node en São Paulo: Fly.io en gru o Cloud Run en southamerica-east1 | Límites leídos en la documentación de Supabase. Deno: extracto | Media |
| Reparto | El Worker de Cloudflare delante de todo (`aplicaciones/repartidor/`, ya en main): archivos fijos gratis y `/api` hacia São Paulo | El dominio propio de Supabase | Plan gratis de 100,000 pedidos al día (extracto). Suma un salto a cada pedido | Alta |
| Base de datos | PostgreSQL 17 en Supabase Pro. Micro sin recuperación al minuto, o Small con ella | RDS (base de datos administrada de Amazon) en sa-east-1 | Documentación de Supabase leída | Alta |
| Portero | Tabla temporal de la conexión, solo en el primario, nunca en réplicas | `set_config` local a la transacción en una réplica (otro diseño, otros riesgos) | PostgreSQL Hot Standby y PgBouncer (extracto) | Media |
| Trabajo de fondo | pgmq y pg_cron, en pasos cortos | — | Queues sin costo aparte según el blog de lanzamiento de Supabase (extracto); pg_cron, sin precio hallado | Media |
| Entrada | Supabase Auth en la oficina. La caja se vincula con un código, una llave WebCrypto que no se exporta y el PIN (clave numérica) de cada vendedor (como ya dice `identidad-y-membresia.md`) | Passkeys: en Supabase están en beta desde el 28-may-2026 (extracto) | Ver sección de riesgos | Media |
| Impresión | Android: Web Serial por Bluetooth clásico (Chrome 138 o superior) y WebUSB (la conexión USB del navegador) por cable. iPhone: comprobante por WhatsApp, o impresora de red que consulte al servidor (CloudPRNT) | App nativa con plugin de impresión | Extractos; nada medido | Baja hasta la prueba 3 |
| Cámara | BarcodeDetector en Android; zxing-wasm en iPhone; lector Bluetooth que escribe como teclado | — | BarcodeDetector sigue tras una bandera en Safari (bug WebKit 281848, extracto) | Media |
| Comprobantes | Un PSE (proveedor de servicios electrónicos) u OSE (operador de servicios electrónicos) que reciba el XML (formato de documento con etiquetas) ya armado y lo devuelva firmado sin reescribirlo, o firmar en el servidor | Un PSE que reciba JSON (formato de datos en texto) y arme su propio XML | Extractos | Baja |
| WhatsApp | Enlace wa.me desde el teléfono de la caja; la API solo para envíos diferidos, con plantilla y consentimiento | La API para todo | Extractos de Meta | Media |
| Respaldo | Recuperación al minuto, o PITR (recuperación a un punto en el tiempo), desde la primera tienda que paga, o cambiar N-19 (la regla que pide recuperar la base al minuto) por escrito | Solo la copia diaria | Documentación de Supabase leída | Alta |

## Dónde el análisis previo está equivocado o incompleto

Ordenado por daño posible.

**1. La bajada «por un número que solo crece» pierde cambios en silencio.**
El análisis no dice cómo se asigna ese número. Si es una secuencia o una hora, falla.
En PostgreSQL una transacción puede tomar el número 10 y confirmarse después de
otra que tomó el 11. La caja que ya leyó hasta 11 no verá nunca el 10: un precio o
una existencia quedan mal y nadie se entera (documentación de PostgreSQL sobre
secuencias, extracto; Sequin, «Postgres sequences can commit out-of-order»,
extracto). La salida correcta y barata es un contador por negocio:
`update ... set n = n + 1 where tenant_id = $1 returning n`, dentro de la misma
transacción del cambio. El bloqueo de fila ordena los números en el orden en que se
confirman. Serializa las escrituras de un mismo negocio; con dos o tres cajas y 200 ventas
al día no importa (estrategia «per-space version» de Replicache, extracto). Faltan
además, y el análisis no los nombra: las bajas (lápidas), la salida de alcance (un
vendedor dado de baja, un local cerrado), el reinicio completo con una «época»,
un contador aparte para los datos globales y una prueba de dos transacciones
intercaladas dentro de `npm run verificar`.

**2. opfs-sahpool borra la base por omisión si su arranque falla.**
Leído en el código de `@sqlite.org/sqlite-wasm` 3.54.1: si la instalación del VFS
falla, llama a `removeVfs()`, que hace `removeEntry(..., { recursive: true })`
sobre la carpeta del almacén, con la base adentro. La opción
`preserveOnInitFailure` (por omisión `false`) lo evita y existe recién en 3.54.1;
en 3.53.4 no estaba. Un fallo de arranque pasa: una recarga rápida en Safari 26.1
que encuentra los archivos aún tomados (powersync-js #808, leído), o un entorno
inestable (el propio código habla de «flaky
environments»). Con la base que guarda ventas sin subir, esto es pérdida de
ventas. Medido en `bench/sqlite/arranque.mjs`: un solo error pasajero simulado al
abrir un archivo borró las 100 ventas de la base; con `preserveOnInitFailure:
true` quedaron las 100. Con una segunda pestaña que tiene los archivos tomados, el
borrado probablemente falla porque no puede quitarlos (sin medir). La caja debe
pasar esa opción y nunca `clearOnInit`. Y ojo: en el mismo Worker, el fallo queda
guardado y reintentar devuelve el mismo error (leído en el código); se reintenta
con un Worker nuevo o recargando la página, no con `forceReinitIfPreviouslyFailed`,
que su propia documentación desaconseja.

**3. El peso de SQLite está contado sin su JavaScript.**
«859 KiB, 397 KiB comprimido» es solo el `.wasm`. Con su JavaScript minificado
son 1,072 KiB crudos, 463 KiB en gzip (el compresor común) y 402 KiB en brotli (el
compresor más fuerte de los navegadores), medido con `bench/sqlite/pesos.mjs`. Es
un 17 % más. Se baja una
vez, pero cuenta en la primera instalación con datos móviles.

**4. El iPhone tiene fallas abiertas que el análisis no menciona.**
- PowerSync #1081 (abierto desde el 24-ago-2026): en iOS 26.2 la página muere
  cada 30 a 90 segundos cuando el módulo WebAssembly está cargado, también como
  app instalada (leído en el issue).
- Bug WebKit 304810: picos de memoria del compilador de WebAssembly en iOS
  26.x (extracto). Afecta sobre todo compilaciones con Asyncify, que el SQLite
  oficial no usa; hay que medirlo igual.
- iOS 26 abre como app todo sitio agregado a la pantalla de inicio, pero el
  interruptor «Abrir como app web» se puede apagar. Apagado, el ícono es un
  marcador y vuelve la regla de borrar a los 7 días (extracto). La caja debe
  revisar `display-mode: standalone` y negarse a vincular si no lo está.
- `storage.persist()` en Safari lo decide WebKit por su cuenta y no protege si la
  persona borra los datos o quita el ícono (extracto). No se encontró ningún punto
  de venta en PWA para iPhone que documente días sin red sin pérdidas. Un punto de
  venta de código abierto que eligió el mismo camino escribió en sep-2026 que
  «serían los primeros» y dejó pendiente su prueba de cortes en Safari real
  (wcpos #2242, leído).

**5. La recuperación al minuto no cuesta US$ 100: cuesta unos US$ 130.**
La documentación de Supabase dice que un proyecto con PITR debe usar «at least a
Small compute add-on» (leído). Mínimo: US$ 25 del plan Pro, más US$ 15 de Small,
menos US$ 10 de crédito, más US$ 100 de PITR por 7 días. Además, al activarlo se
dejan de tomar las copias diarias, la pérdida máxima es de unos 2 minutos y el
límite de gasto no lo frena (leído).

**6. El plan B de Capacitor no sirve para lo que se lo quería.**
El análisis lo pone por si Web Serial no imprime. Pero el WebView de Capacitor no
tiene Web Serial ni Web Bluetooth (blink-dev, extracto): habría que reescribir la
impresión con plugins nativos. Y un APK instalado desde un enlace tendrá más
fricción: Google exige verificar al desarrollador en todo el mundo desde enero de
2027; sin eso, quien instala pasa por un «flujo avanzado» con modo desarrollador y
24 horas de espera (heise y 9to5Google, extracto). Capacitor 8.0.0 es del
8-dic-2025 y Capacitor 9.0.0 se publicó hoy, 30-nov-2026 (leído en npm).

**7. Web Serial en Android llegó en Chrome 138, no en 137.**
Salió en estable el 24-jun-2025, solo para Bluetooth clásico, por RFCOMM (el puerto serie de ese Bluetooth). En Android
no avisa cuando la impresora se desconecta: el corte se ve como un error al
escribir (extractos de las notas de Chrome 138 y blink-dev). En Samsung Internet
las fuentes se contradicen (sin confirmar). Las «mini impresoras» de S/ 59 a 159
usan un protocolo propio sobre BLE (Bluetooth de bajo consumo), no ESC/POS (el
lenguaje de órdenes de las tiqueteras), según un extracto.

**8. PowerSync se descartó con datos viejos.**
Tiene región en São Paulo (sa-east-1, «BR»), su plan gratis alcanzaría para unas 5
tiendas, y el servicio pasó de licencia FSL (licencia de fuente funcional, que prohíbe competir con su autor) a Apache-2.0 el 3-nov-2026 (leído en
npm: `@powersync/service-core` 1.27.0 dice FSL-1.1-ALv2 y 1.28.0 dice
Apache-2.0). Autoalojado en una máquina propia en São Paulo, no suma una empresa
que reciba datos personales, aunque sí una máquina que pagar (inferencia). Lo que sí es
cierto: el plan gratis se desactiva tras una semana sin uso y no tiene garantía de
servicio (extracto). La bajada propia sigue siendo razonable hoy, pero por
simplicidad y control, no por precio ni por región.

**9. El portero no corre en una réplica de lectura.**
El informe del 18-nov dice que la analítica entre clientes debe empezar «por una
réplica de lectura cuando haga falta». En una réplica PostgreSQL prohíbe crear y escribir tablas temporales:
«This restriction applies even to temporary tables» (documentación Hot Standby,
extracto). El portero crea y escribe `pg_temp.contexto_activo`, así que falla.
Además, PgBouncer documenta las temporales `ON COMMIT DELETE ROWS` como no
soportadas en modo transacción (extracto). El diseño se apoya en Supavisor, que
no dice nada de esto. La prueba ya está pedida en `sistema/supabase/LEEME.md`
(prueba 1); falta agregar: no pasar al repartidor dedicado sin repetirla, y medir
cuánto se hincha el catálogo (`pg_class`, `pg_attribute`) con cada conexión nueva.

**10. Deno es un riesgo nuevo.**
Extracto: el equipo de Deno se unió a Cloudflare el 9-oct-2026; el motor tendría un
año de versiones de mantenimiento y Deno Deploy cerraría. Supabase corre su propio
motor (edge-runtime, en Rust) y no depende de los servicios de Deno; un empleado
de Supabase dijo en Hacker News que su próximo producto aceptará Node y Bun (sin
confirmar). El riesgo está acotado: las pruebas del servicio ya corren en Node en
la revisión automática (`npm run verificar` en `.github/workflows/bases.yml`), y el
arranque en Deno se prueba con «un Deno de mentira». Lo que nunca corrió es el
servicio en el motor real de Supabase: la prueba 6 de `sistema/supabase/LEEME.md`
dice que «en esta computadora no hay Deno». La mudanza a Node es justo la parte
probada; lo que costaría es la máquina.

Si hubiera que salir de Edge Functions, esto es lo que hay en São Paulo para un
servicio pequeño siempre encendido (extractos; precios a confirmar en cada página):

| Opción | Costo al mes | Nota |
|---|---|---|
| Fly.io, región gru, shared-cpu-1x con 512 MB | US$ 5 a 6 (estimado con el recargo de 1.615 de São Paulo) | La región gru no está entre las que Fly.io retiró |
| Google Cloud Run en southamerica-east1, 1 vCPU (procesador virtual) y 0.5 GiB siempre encendido | US$ 45 a 55 (estimado, ya restado el nivel gratis) | El nivel de precio de esa región está sin confirmar |
| App Runner de AWS (la nube de Amazon) | — | Cerrado a clientes nuevos desde el 30-abr-2026 |
| RDS PostgreSQL db.t4g.micro en sa-east-1 | unos US$ 25 | Solo si algún día se sale de Supabase |
| Zona local de AWS en Lima | sin confirmar | Existe desde ene-2023, pero depende de Virginia (us-east-1), no de São Paulo. Ofrece servidores EC2 (los virtuales de Amazon) de tipo T3, C5, R5, M5 y G4dn, discos gp2 (un tipo de disco de Amazon) y balanceador. RDS en Lima, sin confirmar. Supabase no tiene nada en Lima: habría que operar Postgres propio |

Entre servidores de Lima y São Paulo hay 76 a 78 ms de ida y vuelta (WonderNetwork,
oct-nov 2025, extracto). La latencia del 4G peruano de 2026 no se pudo leer. Dentro
de São Paulo, cada pedido hace unos 11 viajes entre la función, el repartidor de
conexiones y la base, porque el servicio manda una orden a la vez a propósito: dos
para abrir la transacción y su punto de guardado, seis de limpieza, uno para
confirmar, más el portero y la consulta (prueba 5 de `sistema/supabase/LEEME.md`).
Supavisor corre en otro servidor y suma un salto a cada viaje. Delante va además el
Worker de Cloudflare. La prueba 9 mide el total desde un 4G.

**11. preact/compat no es «un cambio mecánico» para todo.**
Medido con Preact 11.2.0: react-hook-form, @tanstack/react-virtual y react-i18next
funcionan sobre preact/compat. Pero no existen `useActionState`, `useOptimistic`,
`useFormStatus` ni `Activity`, y `useTransition` ejecuta al instante: nunca marca
«pendiente». Los asistentes de IA escriben React 19 por defecto. TypeScript
atrapa lo que no existe; lo que existe y se comporta distinto (las transiciones)
no lo atrapa nadie.

**12. Los costos por mensaje y por comprobante están mal apoyados.**
- WhatsApp: los S/ 0.10 por mensaje de utilidad coinciden con un post de LinkedIn,
  no con la tarifa de Meta. Lo que sí está en páginas de Meta (extracto): desde el
  1-oct-2026 se cobra la utilidad también dentro de la ventana de 24 horas, y los
  mensajes de servicio se cobran pasados los 1,000 gratis al mes por número. Desde el
  1-abr-2026 Meta factura en soles. El envío diferido necesita una plantilla
  aprobada y el consentimiento previo de quien compra.
- Comprobantes: el plan de Nubefact de S/ 70 al mes recibe JSON o TXT (texto plano) y arma su
  propio XML (extracto). No sirve para «firmar sin cambiar» el XML de la caja. Y
  trae 500 comprobantes al mes; una tienda con 200 ventas al día emite unos 6,000
  al mes.

**13. La boleta impresa sin red puede no ser posible tal como se pensó.**
Desde el 1-ene-2020 la representación impresa lleva código QR, y su contenido
incluye el «valor resumen» (el DigestValue de la firma) según el anexo de la R.S. (resolución de superintendencia)
113-2018 y el anexo B de la R.S. 114-2019 (extracto; no se pudo abrir el texto
vigente). Sin red y sin firma, la caja no tiene ese valor. Hay tres salidas, y las
tres se prueban con el PSE: calcularlo en la caja (el DigestValue de una firma
«enveloped» no necesita la llave, pero solo coincide si el PSE no cambia un solo
byte), firmar en el equipo con el certificado del emisor (llave privada en un
teléfono), o entregar el comprobante cuando esté firmado. Además, desde el
1-ene-2027 cada ítem llevaría el código de producto SUNAT (R.S. 000048-2026,
aplazada por la 000143-2026, extracto): eso cae antes de la ola 2.

**14. Otros puntos menores.**
- «400 segundos de vida» en Edge Functions es la vida del worker, no del pedido;
  el pedido tiene 150 segundos sin responder antes del error 504 (leído). El p99 (el tiempo que no supera el 99 % de los casos)
  de 460 ms de arranque en frío no tiene fuente oficial; el promedio de 42 ms sí
  (extracto del blog de Supabase del 18-jul-2025).
- `x-region` fija São Paulo, pero si esa región cae no se muda sola (leído). Con
  la base en una sola región, mover la función tampoco salvaría nada.
- Google OAuth (el protocolo de «entrar con Google») en la app instalada en iPhone no se abre «en Safari»: se abre en
  una hoja de Safari dentro de la app que no comparte el almacenamiento de la app
  (según la WWDC23, la conferencia de Apple para desarrolladores de 2023; extracto).
  La conclusión del análisis se mantiene: la caja no depende de Google.
- Svelte 5 no es tan liviano hoy: la misma pantalla pesa 27.5 KiB comprimida
  frente a 7.3 de Preact (medido). Solid 2.0 salió el 17-nov-2026, pero su
  compilador sigue en 1.9 (`babel-preset-solid` 1.9.19; el de 2.0 está en
  candidata, leído en npm).
- Un banco de pruebas que frene la CPU con DevTools (las herramientas para desarrolladores de Chrome) no frena el Worker (medido).
  Cualquier medición de SQLite en Worker hecha así sale hasta cuatro veces más
  optimista.

## Mediciones

Todo el código está en `bench/` (fuera de `sistema/`), con su `LEEME.md`.
Chromium 158.0.8127.36 (compilación 1243 de Playwright 1.63) en Linux, Xeon a 2.1 GHz. Datos: 500 productos de
ropa y calzado, 5,000 variantes (5 tallas por 2 colores), generados con semilla.

**El freno.** El freno de DevTools no alcanza a los Workers: el mismo cálculo tardó
64 ms en un Worker con freno 1x y 65 ms con 4x, mientras en la página pasó de 65 a
277 ms (medido). Chrome responde «Operation is only supported for pages, not
workers» si se le pide al Worker. Por eso se frenó con cgroups (el límite de CPU del
sistema operativo): un cuarto de núcleo para todo el navegador. Calibrado: el mismo
cálculo pasó de unos 65 ms a entre 254 y 299 ms en página y Worker. Ambas cifras
quedan en `bench/resultados/freno-*.json`. Es un freno **pesimista** para lo que cruza procesos: en un
teléfono de ocho núcleos el proceso del navegador corre en paralelo, aquí comparte
el mismo cuarto de núcleo. La verdad está entre la columna «sin freno» y la de
«freno 4x», y solo la dice el Galaxy A16 real (prueba 2).

### Bases en el navegador

Una venta es una transacción con la venta, 3 líneas, 3 movimientos de stock, 3
existencias que bajan y el comando sellado de unos 700 bytes. «Por código» es
buscar por código de barras; «prefijo», por las primeras letras del nombre;
«contiene», una palabra en cualquier parte; «FTS (búsqueda de texto completo)», con el índice de texto de
SQLite; «grilla», las tallas y colores de un producto. Mediana de tres corridas
de 200 operaciones, 100 en «contiene» (PGlite, una corrida). «p50» es la mediana; «p95», el tiempo
que no supera el 95 % de las operaciones.

**Sin freno.**

| Motor | Abrir (ms) | Sembrar 5,000 (ms) | Por código p50 (ms) | Prefijo p50 | Contiene p50 | FTS p50 | Grilla p50 | Vender p50 (ms) | Vender p95 (ms) | Reabrir hasta 1.ª consulta (ms) | Ida y vuelta p50 (ms) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| sqlite-sahpool | 70 | 299 | 0.50 | 0.70 | 0.80 | 0.90 | 0.50 | 24.0 | 32.1 | 100 | 0.60 |
| sqlite-sahpool-wal | 86 | 342 | 0.00 | 0.20 | 0.20 | 0.20 | 0.10 | 11.2 | 16.0 | 204 | 0.10 |
| sqlite-opfs | 73 | 310 | 1.50 | 1.67 | 1.84 | 1.88 | 1.50 | 38.8 | 49.9 | 112 | 1.67 |
| sqlite-opfs-wl | 80 | 318 | 1.86 | 2.02 | 2.21 | 2.16 | 1.77 | 42.2 | 55.5 | 132 | 1.99 |
| sqlite-memoria | 49 | 266 | 0.00 | 0.20 | 0.20 | 0.20 | 0.10 | 0.2 | 0.4 | — | 0.10 |
| wa-sqlite-coopsync | 54 | 1401 | 0.60 | 0.70 | 0.90 | 0.80 | 0.50 | 22.6 | 34.2 | 85 | 0.60 |
| wa-sqlite-idb | 65 | 3093 | 1.70 | 2.00 | 2.10 | 2.20 | 1.80 | 6.3 | 9.8 | 105 | 1.70 |
| indexeddb-relaxed | 5 | 435 | 0.20 | 2.20 | 173.80 | — | 0.80 | 1.7 | 2.6 | 9 | — |
| indexeddb-strict | 4 | 441 | 0.20 | 2.30 | 173.50 | — | 0.70 | 1.6 | 2.5 | 12 | — |
| pglite-idb | 2690 | 1377 | 15.70 | 15.00 | 14.70 | — | 14.10 | 289.6 | 330.5 | 815 | 15.50 |
| pglite-opfs | 6171 | 400 | 1.60 | 2.30 | 2.00 | — | 1.70 | 7.5 | 11.9 | 1267 | 1.50 |

**Con freno 4x (un cuarto de núcleo para todo el navegador).**

| Motor | Abrir (ms) | Sembrar 5,000 (ms) | Por código p50 (ms) | Prefijo p50 | Contiene p50 | FTS p50 | Grilla p50 | Vender p50 (ms) | Vender p95 (ms) | Reabrir hasta 1.ª consulta (ms) | Ida y vuelta p50 (ms) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| sqlite-sahpool | 491 | 2600 | 1.00 | 1.30 | 7.90 | 7.40 | 1.00 | 218.5 | 259.4 | 669 | 1.20 |
| sqlite-sahpool-wal | 610 | 2950 | 0.00 | 0.20 | 0.30 | 0.30 | 0.10 | 98.9 | 129.3 | 1450 | 0.10 |
| sqlite-opfs | 579 | 2841 | 10.63 | 11.06 | 11.20 | 11.94 | 10.61 | 310.2 | 379.0 | 830 | 10.68 |
| sqlite-opfs-wl | 539 | 2759 | 10.70 | 12.01 | 12.87 | 12.64 | 10.84 | 314.5 | 369.3 | 899 | 11.37 |
| sqlite-memoria | 340 | 2172 | 0.00 | 0.30 | 0.30 | 0.30 | 0.10 | 0.2 | 15.6 | — | 0.10 |
| wa-sqlite-coopsync | 433 | 11269 | 1.10 | 1.30 | 6.90 | 1.40 | 0.90 | 199.6 | 260.1 | 699 | 1.20 |
| wa-sqlite-idb | 471 | 17329 | 10.70 | 10.90 | 11.20 | 11.30 | 10.20 | 40.2 | 69.8 | 1190 | 10.30 |
| indexeddb-relaxed | 22 | 2819 | 0.40 | 9.90 | 817.90 | — | 1.00 | 10.3 | 19.6 | 70 | — |
| indexeddb-strict | 30 | 2988 | 0.30 | 9.90 | 818.50 | — | 1.00 | 10.4 | 19.9 | 80 | — |
| pglite-idb | 20570 | 8529 | 70.90 | 78.80 | 70.90 | — | 71.30 | 1401.1 | 1629.9 | 7401 | 71.70 |
| pglite-opfs | 53023 | 3510 | 10.10 | 18.10 | 18.10 | — | 10.50 | 49.8 | 98.9 | 10538 | 10.30 |

**Lo que se baja la primera vez** (medido con `bench/sqlite/pesos.mjs`, JavaScript minificado con esbuild).

| Motor | Qué se baja | gzip (KiB) | brotli (KiB) |
|---|---|---|---|
| SQLite oficial 3.54.1, opfs-sahpool | sqlite3.wasm y su JavaScript minificado | 463.2 | 402.1 |
| SQLite oficial 3.54.1, opfs y opfs-wl | Lo mismo, más su Worker auxiliar | 468.4 | 406.6 |
| wa-sqlite síncrono (OPFSCoopSyncVFS) | wa-sqlite.wasm y su JavaScript minificado | 528.2 | 443.0 |
| wa-sqlite asíncrono (IDBBatchAtomicVFS) | wa-sqlite-async.wasm y su JavaScript minificado | 792.5 | 613.2 |
| PGlite 0.5.17 | pglite.wasm, pglite.data e initdb.wasm, sin su JavaScript | 5,426.6 | 3,640.9 |

Lo que dicen:

- **Buscar es rápido en todo SQLite.** Con el freno, en opfs-sahpool: por código
  1 ms, por palabra con FTS 7 ms, la grilla de un producto 1 ms, y la ida y vuelta
  entre la pantalla y el Worker 1.2 ms (medido). La meta de agregar una prenda en
  menos de 100 ms se cumple con holgura en la base: el resto del presupuesto es de
  la pantalla.
- **Cobrar es lo lento, y lo decide el diario de SQLite.** Con el diario por
  omisión (DELETE), una venta tarda 219 ms con freno; con WAL y
  `locking_mode=exclusive`, 99 ms. La misma venta en memoria tarda 0.2 ms: casi
  todo el costo es guardar en disco (medido). Con el freno pesimista, DELETE pasa
  la meta de 200 ms para responder a un toque (EX-20 (la regla de velocidad de `04-experiencia.md`)) y WAL queda dentro.
- **WAL tiene un costo al abrir:** 1.45 s frente a 0.67 s con freno. La causa
  probable es que recorre el registro que no se consolidó (sin confirmar). Se corrige consolidando (`PRAGMA
  wal_checkpoint`) después de subir cada lote y al ocultar la página. Falta
  medirlo.
- **Con el modo exclusivo, también las lecturas mejoran:** 0.0 a 0.3 ms frente a 1
  a 8 ms. La causa probable es que en modo exclusivo SQLite conserva su caché
  entre transacciones (sin confirmar); quizá pase lo mismo con DELETE en modo
  exclusivo (sin medir).
- **opfs y opfs-wl son peores en todo:** 310 ms por venta con freno, piden las
  cabeceras COOP/COEP (aislamiento entre orígenes) y cada consulta cruza a un
  Worker auxiliar. Sus 10 ms por consulta con freno son en parte un efecto del
  freno (periodos de 10 ms), pero sin freno ya eran 1.6 a 1.8 veces más lentos al
  vender y 2 a 3.7 veces al buscar que opfs-sahpool. Las COOP/COEP además
  estorban a las ventanas emergentes de entrada (sin confirmar).
- **wa-sqlite con OPFSCoopSyncVFS** rinde como opfs-sahpool al vender (200 ms con
  freno) pero siembra entre cuatro y cinco veces más lento. Con IDBBatchAtomicVFS cobra en 40 ms,
  paga 10 ms por consulta y pesa unos 790 KiB comprimido.
- **PGlite no es para la caja:** pesa 5.3 MiB (mebibytes) comprimido, tarda 2.7 s en abrir sin
  freno y 290 ms por venta guardando en IndexedDB; con freno, 20.6 s en abrir y 1.4
  s por venta (medido). Con OPFS vende rápido, pero abre en 6 s sin freno y en 53 s con freno. Es la
  versión 0.5.17: la 0.6.1 corrigió el 27-nov-2026 que guardar en disco
  respondiera antes de terminar (leído en su registro de cambios), así que las
  cifras de la 0.5.17 pueden ser optimistas.
- **IndexedDB a secas** cobra en 10 ms con freno, pero buscar una palabra recorre
  todo: 818 ms. No sirve como base de la caja; sí como segunda copia de lo que no
  subió.
- **Descarga.** SQLite oficial con su JavaScript minificado: 463 KiB en gzip y 402
  en brotli (medido). La versión síncrona de wa-sqlite pesa casi lo mismo (528 y
  443).
- **Lo que no dice:** cuánto tarda guardar en la memoria flash de un A07. El costo
  de cobrar es casi todo escritura a disco, así que la prueba 2 en el teléfono
  real decide el diario.

### Cierre brusco

Se vende sin parar, se mata el navegador entero con SIGKILL (la señal que mata un proceso sin aviso) en un momento al azar
(entre 0.3 y 1.8 segundos), se vuelve a abrir y se revisa la base. «Perdidas» son
ventas cuya confirmación ya había llegado y que no están. «A medias» son ventas sin
sus 3 líneas o sin su comando. No simula un corte de batería: en Linux lo escrito
queda en la memoria del sistema aunque muera el proceso.

| Modo | Cierres | Ventas confirmadas | Perdidas | A medias | Base dañada | Errores al abrir |
|---|---|---|---|---|---|---|
| sahpool-delete | 25 | 8941 | 0 | 0 | 0 | 0 |
| sahpool-truncate | 25 | 13536 | 0 | 0 | 0 | 0 |
| sahpool-persist | 25 | 15674 | 0 | 0 | 0 | 0 |
| sahpool-wal | 25 | 36384 | 0 | 0 | 0 | 0 |
| indexeddb-strict | 25 | 14685 | 0 | 0 | 0 | 0 |
| indexeddb-relaxed | 25 | 21448 | 0 | 0 | 0 | 0 |

Lo que dice:

- En 150 cierres a la fuerza, con unas 110,000 ventas confirmadas, **no se perdió
  ni quedó a medias ninguna**, con ningún diario de SQLite ni con IndexedDB
  (medido). La prueba no distingue entre modos: matar el proceso no basta para
  romperlos en Chromium sobre Linux. Un punto de venta de código abierto sí vio
  una base dañada con el diario DELETE en un corte a media confirmación, y ninguna
  con WAL en 10 cortes (wcpos #2144, leído). Lo que decide de verdad es el
  iPhone y el corte de batería: la prueba 1.
- Con WAL entraron unas 4 veces más ventas que con DELETE (36,384 frente a
  8,941). No es una medida de velocidad: cada ciclo duró un tiempo al azar. La
  medida limpia es la tabla de velocidad: con WAL se cobra unas 2.2 veces más
  rápido.

**Arranque fallido de opfs-sahpool (medido, `bench/sqlite/arranque.mjs`).** Se creó
una base con 100 ventas y se simuló un único error pasajero al abrir un archivo
durante la instalación del almacén. Con las opciones por omisión, al volver a
abrir **no quedaba ningún archivo: las 100 ventas se borraron**. Con
`preserveOnInitFailure: true`, las 100 seguían ahí.

### Pantallas

La misma pantalla de caja en siete versiones: buscador, lista virtualizada de
5,000 variantes, grilla talla por color y venta en curso. Todas armadas con
esbuild 0.28.2, minificadas y en modo producción; todas terminan con el mismo
total en la venta (control de que hacen lo mismo, revisado en la primera corrida
de cada una e impreso en la consola, no guardado en el JSON). Se mide desde que el navegador
crea el evento hasta el cuadro pintado después, como la métrica INP de Chrome
(respuesta a la interacción), pero con todas las muestras. Tres corridas sin freno y cinco
con freno; en cada una, 11 teclas, unos 9 desplazamientos, 4 prendas elegidas y 20
agregadas. Con 12 a 20 muestras, el p95 de «elegir prenda» es casi el máximo.

**Sin freno** (tres corridas).

| Versión | JavaScript gzip (KiB) | JavaScript brotli (KiB) | Lista visible (ms) | Tecla p50 / p95 (ms) | Elegir prenda p50 / p95 (ms) | Agregar a la venta p50 / p95 (ms) | Desplazar p50 / p95 (ms) |
|---|---|---|---|---|---|---|---|
| sin-marco | 2 | 1.8 | 57 | 2.8 / 14.9 | 14.6 / 15.3 | 14.4 / 14.9 | 2.7 / 17.9 |
| preact | 7.3 | 6.7 | 52 | 3.3 / 16.8 | 15.6 / 18.2 | 14.7 / 15.1 | 4.2 / 18.4 |
| preact-compat | 12 | 11 | 50 | 3.3 / 16.6 | 16.0 / 16.4 | 14.7 / 15.3 | 4.5 / 18.5 |
| react | 69.4 | 59.8 | 85 | 4.1 / 14.4 | 15.0 / 15.6 | 14.7 / 15.6 | 2.0 / 17.6 |
| react-compiler | 70.2 | 60.4 | 79 | 3.5 / 11.5 | 15.5 / 16.3 | 14.6 / 15.2 | 2.2 / 18.2 |
| svelte | 27.5 | 24.7 | 55 | 3.1 / 10.0 | 15.6 / 16.3 | 14.5 / 15.4 | 4.5 / 18.8 |
| solid | 7.8 | 7.1 | 47 | 3.4 / 16.3 | 16.4 / 17.2 | 14.8 / 15.3 | 4.3 / 19.4 |

**Con freno 4x** (cinco corridas).

| Versión | JavaScript gzip (KiB) | JavaScript brotli (KiB) | Lista visible (ms) | Tecla p50 / p95 (ms) | Elegir prenda p50 / p95 (ms) | Agregar a la venta p50 / p95 (ms) | Desplazar p50 / p95 (ms) |
|---|---|---|---|---|---|---|---|
| sin-marco | 2 | 1.8 | 469 | 10.7 / 39.5 | 20.2 / 49.3 | 18.3 / 27.9 | 12.1 / 47.3 |
| preact | 7.3 | 6.7 | 450 | 17.6 / 39.3 | 30.0 / 50.0 | 19.7 / 37.6 | 28.1 / 58.2 |
| preact-compat | 12 | 11 | 450 | 19.3 / 50.1 | 29.3 / 60.3 | 19.8 / 37.5 | 20.7 / 43.2 |
| react | 69.4 | 59.8 | 571 | 19.3 / 70.0 | 30.7 / 70.6 | 20.3 / 33.2 | 19.3 / 48.7 |
| react-compiler | 70.2 | 60.4 | 599 | 18.1 / 69.2 | 31.2 / 59.7 | 19.5 / 31.7 | 19.3 / 49.6 |
| svelte | 27.5 | 24.7 | 484 | 17.5 / 59.4 | 39.0 / 59.1 | 18.3 / 29.0 | 28.4 / 58.9 |
| solid | 7.8 | 7.1 | 460 | 18.3 / 59.1 | 37.7 / 58.7 | 18.8 / 28.3 | 25.8 / 64.2 |

Lo que dicen:

- **La biblioteca no decide la velocidad de la caja.** Con el freno, todas las
  versiones agregan una prenda en 18 a 20 ms (p50) y 28 a 38 ms (p95), y eligen
  una prenda en 20 a 39 ms (p50), medido. Sumada la búsqueda por código con su
  ida y vuelta al Worker (1.2 ms), queda muy por debajo de los 100 ms de EX-20
  (estimado). Lo que la haría lenta es el diseño de la pantalla, no el marco.
- **React se nota al abrir y en la cola.** La lista aparece en 571 ms con React
  frente a 450 con Preact (freno 4x): unos 120 ms más por leer y correr unos 205
  KiB más de JavaScript sin comprimir (62 comprimidos), sin contar la descarga.
  Al escribir y al elegir prenda, su p95 es el peor (70 ms frente a 39 a 60).
- **React Compiler apenas cambió algo** en esta pantalla. Con freno, el p95 al
  elegir prenda bajó de 70.6 a 59.7 ms, pero el de las teclas quedó igual (69 a
  70 ms) y abrir fue algo más lento (599 frente a 571 ms). Son pocas muestras.
- **Preact y Solid empatan en peso** (7.3 y 7.8 KiB) y quedan parecidos en
  velocidad. Svelte pesa casi cuatro veces más (27.5 KiB) sin ganar nada aquí.
- **preact/compat cuesta 4.7 KiB más que Preact** y rinde igual. Con tres
  librerías típicas de React encima, la diferencia contra React es de 52 frente a
  110 KiB (tabla de abajo).
- Sin freno, la mediana de todas queda dentro de un cuadro (16.7 ms): ahí no se
  distinguen.

### preact/compat con librerías de React

Medido con React 19.3.1 y Preact 11.2.0, las mismas fuentes armadas dos veces.

| Prueba | React 19.3.1 | preact/compat 11.2.0 |
|---|---|---|
| Peso con react-hook-form, @tanstack/react-virtual y react-i18next (gzip) | 109.6 KiB | 52.0 KiB |
| Texto traducido y cambio de idioma (react-i18next 18.0.3) | Funciona | Funciona |
| Lista virtualizada de 5,000 filas y desplazamiento (@tanstack/react-virtual 3.14.31) | Funciona | Funciona |
| Formulario con validación y envío (react-hook-form 7.92.0) | Funciona | Funciona |
| `use`, `useId`, `useSyncExternalStore`, `useEffectEvent` | Existen | Existen |
| `useActionState`, `useOptimistic`, `useFormStatus`, `Activity` | Existen | **No existen** |
| `useTransition` marca «pendiente» durante una tarea de 50 ms | Sí | **No** |

### La pantalla de la oficina con el stack propuesto

Se midió después una segunda lista de stack: React Hook Form, TanStack Query,
Zustand, los componentes de Radix que usa shadcn/ui y Tailwind CSS 4. La misma
pantalla (formulario, lista, diálogo, selector, íconos y estado) se armó con React
19.3.1 y con Preact 11.2.0 por preact/compat (`bench/pantallas/oficina/`).

| Prueba | React 19.3.1 | preact/compat 11.2.0 |
|---|---|---|
| JavaScript minificado, sin comprimir | 416.7 KiB | 218.8 KiB |
| JavaScript en gzip | 133.3 KiB | 74.8 KiB |
| Diálogo, selector, validación, guardado y lista actualizada | Funciona | Funciona |
| Errores en la página | 0 | 0 |

El CSS de Tailwind de esa pantalla pesó 2.4 KiB en gzip. tailwind-merge, que usa
la función `cn()` de shadcn/ui, pesó 28 KiB sin comprimir: el tercer paquete más
pesado después del motor y de los componentes. Si EX-20 se lee sin comprimir, la
versión con React ya pasa los 300 KiB con una sola pantalla (medido,
`bench/resultados/oficina-stack-propuesto.json`). El análisis visual de esa lista
está en `stack-para-empezar-2026-11-30.html`, en esta misma carpeta.

## El contrato de la caja, hueco por hueco

Leído en `sistema/contratos/caja/` (borrador). La subida está bien pensada: el
sobre se sella como texto, la huella encadena, la respuesta se reconoce por la
huella y la caja nunca borra. Lo que falta, con una propuesta para cada uno:

| Caso | Qué hace hoy | El hueco | Propuesta |
|---|---|---|---|
| La caja perdió su base pero no su llave (por ejemplo, el borrado de opfs-sahpool del punto 2; si se pierde todo el almacenamiento, también se pierde la llave y la caja queda desvinculada) | Vuelve a sellar desde la secuencia 1 sin huella anterior. El servidor ve «ya visto» con otra huella | Nada le avisa a la caja **antes** de vender. Vende todo el día en una cadena que el servidor no aceptará | Que la respuesta a cada lote (y la bajada) traiga la cabeza del servidor para ese aparato: secuencia y huella. Al arrancar con red, si la cabeza local es menor que la del servidor, la caja no abre y pide volver a vincular. Sin red no se puede saber: por eso importa la segunda copia local |
| Cadena con hueco que la caja no puede llenar | `enlace()` dice «hueco» y la caja reenvía desde la cabeza | Si lo que falta se perdió en el equipo, la caja queda trabada para siempre | Un verbo de servidor, con permiso de dueño y a la vista en el libro, que declara perdido un tramo de secuencias de un aparato y reabre la cadena. Nunca se rellena a mano |
| Bifurcación (la misma caja con dos historias) | «conflicto»: la caja deja de subir, sigue vendiendo y avisa | No hay camino de salida: todo lo que venda después queda sin subir. Pasa si se copia el almacenamiento, si se restaura un respaldo del teléfono o si dos pestañas sellan a la vez | Dar de alta una caja nueva y subir lo pendiente envuelto en un verbo de rescate que lleve los sobres viejos tal cual, para que sus huellas sigan probando lo que pasó |
| Dos pestañas o dos ventanas | `sellar()` dice: «quien llama sella de a uno por caja» | No lo garantiza nada. opfs-sahpool impide la segunda conexión, pero si su arranque falla con las opciones por omisión, borra (punto 2) | Una sola pestaña dueña con Web Locks (`navigator.locks.request` exclusivo); las demás muestran «La caja ya está abierta en otra ventana». Se comprueba en la prueba 4 |
| Reloj mal puesto | `ocurrido_en_ms` sin corregir; `contexto.desfase_ms` medido en la última subida. «Nunca se rechaza por la hora» | (a) El contexto, por regla, no cambia cómo se aplica un comando, pero la fecha de negocio y la del comprobante dependen de la hora corregida. (b) Con la batería agotada, un Android puede arrancar sin hora de red y vender días con una fecha falsa: la boleta sale con fecha de emisión equivocada y puede caer fuera del plazo de SUNAT. (c) Nada detecta que la hora retrocede entre dos ventas | Llevar en los datos del verbo la última hora del servidor vista y el tiempo transcurrido desde entonces. Regla en la caja: si la hora del equipo es anterior a la última hora del servidor, no emite comprobantes y pide corregir la hora. El servidor marca toda venta cuya hora retrocede frente a la anterior de esa caja. Coincide con lo que ya dice `identidad-y-membresia.md` («la hora que vale es la de la última sincronización»), pero el contrato todavía no lo lleva |
| «recibido» sin aplicar | La caja lo marca subido y no vuelve a preguntar | Si después el dueño lo rechaza o lo aplica, la caja no se entera; la cajera no ve «venta observada» | Que la bajada traiga el estado final de los comandos de esa caja |
| `vender` versión 1 | Solo el total | Sin líneas no hay stock por talla y color ni versión de precios | `vender` 2 con líneas, variante, cantidad, precio y versión de la lista de precios antes de la primera tienda de ropa |
| Firma del aparato (D28) | «Irá al lado» | Sin ella, quien tenga la credencial del aparato puede fabricar una cadena válida | Ya está en `identidad-y-membresia.md`; falta llevarla al contrato antes de publicarlo |
| La bajada | No existe en el contrato | El catálogo, los precios y los derechos que la caja usa para sellar no tienen versión publicada | Un contrato de bajada con su versión, igual que la subida: cursor, época, lápidas y salida de alcance |

## Costos por escala

**Supuestos (estimado).** Cada tienda: 2 cajas abiertas 12 horas al día, 200 ventas
al día, 30 días. La caja pregunta por cambios cada 5 minutos con red (caso base) o
cada minuto (caso alto). Una subida por venta. 200 pedidos de la oficina al día.
Cada venta ocupa unos 4 KB en la base con sus líneas, movimientos, asiento y
comando (estimado, sin medir). Precios unitarios leídos en la documentación de
Supabase salvo donde se diga.

Pedidos a la función por tienda y mes: 20,640 en el caso base y 55,200 en el alto.

| Concepto (US$ al mes) | 5 tiendas | 50 tiendas | 500 tiendas | Fuente del precio |
|---|---|---|---|---|
| Supabase Pro | 25 | 25 | 25 | Leído |
| Cómputo (menos US$ 10 de crédito) | 0 (Micro) o 5 (Small) | 5 (Small) a 50 (Medium) | 50 (Medium) a 100 (Large) | Leído; el tamaño es estimado |
| Recuperación al minuto, 7 días (exige Small: con ella, el proyecto cuesta unos US$ 130; sobre Pro con Micro suma US$ 105) | 0 o 100 | 100 | 100 | Leído |
| Pedidos a la función (2 millones incluidos, US$ 2 por millón más) | 0 | 0 a 2 | 17 a 51 | Leído |
| Disco (8 GB incluidos, US$ 0.125 por GB), del primer mes al mes 12 | 0 | 0 a 1 | 1 a 17 (crece 12 GB al mes) | Leído; volumen estimado |
| Cloudflare Workers (100,000 pedidos al día gratis) | 0 | 0 (92,000 al día en el caso alto, cerca del tope) | 5 a 10 | Extracto |
| Monitoreo de errores (Sentry) | 0 | 0 a 26 | 26 | Del análisis previo, sin reconfirmar |
| **Infraestructura** | **25 a 130** | **130 a 204** | **224 a 329** | Estimado |
| Por tienda | 5 a 26 | 2.6 a 4.1 | 0.45 a 0.66 | Estimado |
| PowerSync Cloud, si se eligiera | 0 (gratis) | 49 | 49 a 132 | Extracto |

Notas:

- Con un sondeo cada minuto, unas 54 tiendas agotan los 100,000 pedidos diarios
  gratis de Cloudflare (estimado). Pasado eso el plan gratis responde con error.
  El plan pagado cuesta US$ 5 al mes. Conviene preguntar cada 5 minutos y además
  al abrir la caja y al volver la red.
- Una réplica de lectura no aparece en la tabla: el portero no corre en ella.
- El tamaño de cómputo para 500 tiendas es una suposición. Lo dice una prueba de
  carga, no esta tabla.

**Lo que manda: el comprobante y WhatsApp (estimado, en soles al mes).**

| Concepto | Por tienda | 5 tiendas | 50 tiendas | 500 tiendas | Supuesto |
|---|---|---|---|---|---|
| PSE como reseller: S/ 40 por RUC (Registro Único de Contribuyentes) con 500 documentos, S/ 0.01 por documento más | S/ 95 | S/ 475 | S/ 4,750 | S/ 47,500 (más S/ 1,000 una vez) | 6,000 documentos por tienda. Precio de reseller visto en extracto y en una factura de muestra |
| OSE con S/ 29.90 de suscripción y S/ 0.04 por documento (tope de la tarifa pública vista) | S/ 270 | S/ 1,350 | S/ 13,495 | S/ 134,950 | Extracto |
| API de WhatsApp para el 10 % de las ventas | S/ 60 | S/ 300 | S/ 3,000 | S/ 30,000 | 600 mensajes a S/ 0.0998: la cifra sale del mismo post de LinkedIn criticado en el punto 12. Sin confirmar |
| Enlace wa.me | S/ 0 | S/ 0 | S/ 0 | S/ 0 | Lo envía la cajera |

A 500 tiendas, el comprobante cuesta entre 40 y 160 veces la infraestructura
(estimado, con un tipo de cambio supuesto de S/ 3.75 por dólar). Una tienda sin RUC no emite comprobante electrónico, así que la cifra
real depende de la mezcla de clientes. El precio por documento que se negocie (la
alianza con Lucode, la cotización del 20-dic) pesa más en el margen que cualquier
elección de esta tabla. Ojo: Lucode no figura en el padrón de OSE al 27-oct-2026
(extracto); su lugar en el padrón de PSE está sin confirmar.

## Riesgos y su prueba de salida

Cada prueba dice qué equipo, qué se hace y cuándo pasa. Las seis del análisis
previo siguen; aquí se endurecen y se agregan las que faltaban.

| # | Riesgo | Prueba | Pasa si | Si falla |
|---|---|---|---|---|
| 1 | El iPhone pierde ventas o mata la página | iPhone gama baja (SE o 11) con iOS 26.2, 26.6 y 27, caja instalada con «Abrir como app web» encendido. 500 ventas en 72 horas en modo avión; 50 cierres forzados a media venta; un reinicio diario; 8 días sin abrir; 2 horas de uso con un latido que anote cada recarga no pedida; disco con menos de 300 MB libres | `integrity_check` = ok, cero ventas confirmadas perdidas, cero a medias, cero recargas no pedidas, la base abre en menos de 2 s tras recargar 10 veces | iPhone vende solo con conexión hasta que pase. Si falla solo en algunas versiones de iOS, se bloquean esas versiones |
| 2 | La caja es lenta en el teléfono real | Galaxy A16 y A07, Chrome actual, 5,000 variantes, red lenta | Buscar y agregar una prenda en menos de 100 ms; cobrar en menos de 200 ms; abrir sin red en menos de 2 s | Se ajusta el diario de SQLite y la consulta antes de tocar la biblioteca de pantallas |
| 3 | La tiquetera no imprime | A16 y A07 con 3 tiqueteras compradas en el Perú (una 58 mm Bluetooth, una portátil, una 80 mm) por Web Serial, Web Bluetooth y WebUSB. 50 tiquetes con logo, tildes, «Ñ» y EAN-13 (código de barras de 13 dígitos); recargar; apagar la impresora a mitad | 50 de 50 en menos de 3 s cada uno, el permiso sigue tras recargar y la caja avisa el corte | Lista blanca de modelos que sí funcionan. Si ninguno: app nativa por Play Store (lo decide Felipe) |
| 4 | La caja pierde la base por su propio arranque | En Chromium, automático: el fallo forzado ya está en `bench/sqlite/arranque.mjs` (con las opciones por omisión borra; con `preserveOnInitFailure`, no). Falta: segunda pestaña y diez recargas rápidas, en Chrome Android y en Safari | Nunca se borra el almacén; la caja muestra «La caja ya está abierta en otra ventana» | La caja no se publica hasta que pase |
| 5 | La bajada salta un cambio | Prueba automática: dos transacciones que cambian precios del mismo negocio, intercaladas, y una caja que lee entre ambas | La caja termina con los dos cambios | No se publica la bajada |
| 6 | El portero falla detrás del repartidor | La prueba 1 de `sistema/supabase/LEEME.md`, más 50 clientes alternando negocios por una hora, más `n_dead_tup` del catálogo antes y después de 24 horas | Cero cruces entre negocios y el catálogo no crece sin límite | Otro mecanismo para fijar el negocio activo |
| 7 | Una réplica rompe el portero | En una réplica, abrir una transacción y llamar al portero | Falla cerrado, con error, sin mostrar filas | Se escribe en las bases: nada del sistema corre en réplicas |
| 8 | El servicio nunca corrió en el motor real de Supabase, y Deno puede quedar sin mantenimiento | La prueba 6 de `sistema/supabase/LEEME.md` en un proyecto de pruebas: el servicio en el edge-runtime, con postgres.js y una venta real. Las pruebas en Node ya corren en la revisión automática | El servicio responde igual que en Node | Mudarse a un contenedor con Node en São Paulo (gasto nuevo, US$ 5 a 55 al mes, estimado) |
| 9 | La ventanilla es lenta desde provincias | 4G desde Lima y dos provincias hacia São Paulo, en frío y en caliente, con el portero y una venta real | Un comando sube en menos de 1 s | El motor se muda a un servidor siempre encendido en São Paulo |
| 10 | El QR de la boleta no se puede armar sin red | Con un contador: la norma vigente de la representación impresa. Con el PSE: armar el XML en la caja, calcular el DigestValue, enviarlo y comparar con el firmado | El valor calculado en la caja es igual al del PSE en 100 de 100 boletas | Firmar en el servidor y entregar el comprobante al volver la red, si la norma lo permite |
| 11 | El PSE reescribe el XML | Mandar 100 XML armados por la caja y comparar el hash de lo enviado con lo firmado, sin la firma | Iguales | Otro PSE u OSE |
| 12 | Instalar un APK fuera de Play se vuelve imposible | En el A07, instalar un APK firmado desde un enlace, antes y después de enero de 2027 | 3 pasos o menos, sin modo desarrollador | Play Store para Android, si R-55 (el requisito de instalar desde un enlace, sin tiendas de apps) se cambia |
| 13 | El reloj del equipo está mal | Android con la hora atrasada 3 días y sin red: vender y luego conectar | La caja no emite comprobantes con hora menor a la última del servidor; el servidor marca las ventas | Se agrega la regla al contrato |
| 14 | El sondeo agota el plan gratis de Cloudflare | Contar pedidos por día en el primer mes real | Bajo 70,000 al día | Plan pagado de US$ 5 o sondeo más espaciado |

## Preguntas que solo Felipe decide

1. **Recuperación al minuto.** US$ 130 al mes como mínimo desde la primera tienda
   que paga, o cambiar N-19 por escrito a la copia diaria (hasta 24 horas de
   pérdida). Con «sin gasto nuevo» no caben las dos cosas.
2. **iPhone sin red.** Con bugs abiertos de iOS 26.x, ¿el iPhone vende sin red
   desde el día uno, o vende solo con conexión hasta pasar la prueba 1?
3. **Cómo se emite el comprobante.** (a) Un PSE u OSE que cobra por documento; (b)
   firmar en el servidor con el certificado de cada RUC y mandar a SUNAT, si la
   norma lo permite (sin confirmar, a ver con un contador); (c) quién paga:
   Coddvisor dentro del plan o el cliente aparte. A 500 tiendas es la línea más
   grande del costo.
4. **Si Web Serial no imprime en Android.** ¿Se acepta la Play Store (lo que
   cambia R-55) o un APK con la verificación de Google desde enero de 2027?
5. **Deno.** La salida a Node ya está probada por las pruebas del servicio. ¿Se
   corre ya la prueba 6 en el motor real de Supabase, y se decide mudar solo si se
   confirma el fin del mantenimiento de Deno?
6. **La bajada.** Propia con contador por negocio (recomendado hoy) o PowerSync en
   su región BR o autoalojado (gasto nuevo pasadas unas 5 tiendas: Pro cuesta
   US$ 49 al mes, extracto).
7. **WhatsApp.** ¿Coddvisor paga los envíos diferidos por la API (unos S/ 60 por
   tienda al mes, estimado) o solo se usa el enlace?
8. **Una segunda vuelta de fuentes.** Permitir en la red de la sesión: webkit.org,
   bugs.webkit.org, sqlite.org, supabase.com, developer.chrome.com,
   chromestatus.com, caniuse.com, pgbouncer.org, www.sunat.gob.pe,
   cpe.sunat.gob.pe, developers.facebook.com, powersync.com, docs.powersync.com,
   deno.com y postgresql.org (los mismos del encabezado, más los que harían falta), para pasar de «extracto» a «leído» lo que hoy decide algo
   (Deno, el valor resumen, las tarifas de WhatsApp).

## Fuentes

Consultadas el 30-nov-2026. «Nivel» dice cómo se usó cada una.

### Del repositorio

| Fuente | Fecha | Nivel |
|---|---|---|
| `sistema/contratos/caja/` (sobre, sello, cadena, lote, respuesta, contexto, verbos) | borrador al 30-nov-2026 | leído |
| `sistema/base-de-datos/migraciones/20261125160000_portero.sql` | 25-nov-2026 | leído |
| `sistema/supabase/LEEME.md` (pruebas pendientes del repartidor) | 30-nov-2026 | leído |
| `sistema/dependencias.md` | 30-nov-2026 | leído |
| `arquitectura/propuestas/donde-corre-el-sistema.md` | 26-nov-2026 | leído |
| `arquitectura/propuestas/identidad-y-membresia.md` (secciones 6 y 11) | 30-nov-2026 | leído |
| `arquitectura/bases/` (01, 03, 04, 05, 06, 07) | 30-nov-2026 | leído |
| `arquitectura/reports/Arquitectura fundacional de Coddvisor.md` | 18-nov-2026 | leído en parte |
| Pestaña «Stack técnico» del documento «Requerimientos de Coddvisor» | 30-nov-2026 | leído |

### Caja, navegador e iPhone

| Fuente | Publicación | Nivel |
|---|---|---|
| [@sqlite.org/sqlite-wasm 3.54.1-build1 (código de index.mjs)](https://www.npmjs.com/package/@sqlite.org/sqlite-wasm) | 19-oct-2026 | leído |
| [@journeyapps/wa-sqlite 2.0.10](https://www.npmjs.com/package/@journeyapps/wa-sqlite) | 27-oct-2026 | leído |
| [@electric-sql/pglite (versiones y registro de cambios)](https://github.com/electric-sql/pglite) | 27-nov-2026 | leído |
| [sqlite-wasm #79: createSyncAccessHandle falla de forma intermitente](https://github.com/sqlite/sqlite-wasm/issues/79) | 9-jul-2024 | leído |
| [sqlite-wasm #65: opfs-sahpool en modo privado de Safari](https://github.com/sqlite/sqlite-wasm/issues/65) | 5-mar-2024 | leído |
| [sqlite-wasm #110: pauseVfs con archivos abiertos](https://github.com/sqlite/sqlite-wasm/issues/110) | 15-jun-2025 | leído |
| [Foro de SQLite: Rare Corruption using SQLite WASM (WebAssembly)](https://sqlite.org/forum/forumpost/61323873ca5fd3f8) | sin fecha | extracto |
| [powersync-js #1081: iOS 26.2 mata la página con WASM cargado](https://github.com/powersync-ja/powersync-js/issues/1081) | 24-ago-2026 | leído |
| [powersync-js #808: la base no abre al recargar en Safari 26.1](https://github.com/powersync-ja/powersync-js/issues/808) | 4-ene-2026 | leído |
| [powersync-js #1231: iOS congela pestañas en segundo plano](https://github.com/powersync-ja/powersync-js/issues/1231) | 25-nov-2026 | leído |
| [powersync-js solicitud de cambios #1187: VFS simple para Safari](https://github.com/powersync-ja/powersync-js/pull/1187) | 3-nov-2026 | leído |
| [wa-sqlite #310: recargas cada 30 s en iOS 26.2](https://github.com/rhashimoto/wa-sqlite/issues/310) | 3-mar-2026 | leído |
| [Caso reducido del bug WebKit 304810](https://github.com/frankhinek/webkit-wasm-compiler-memory-repro) | 2026 | leído |
| [wcpos #2144: pruebas de cortes en la capa VFS](https://github.com/wcpos/monorepo/issues/2144) | 17-sep-2026 | leído |
| [wcpos #2242: paso a sqlite-wasm con opfs-sahpool](https://github.com/wcpos/monorepo/issues/2242) | 29-sep-2026 | leído |
| [knowledge-medium #284: página en ceros en un iPad](https://github.com/Stvad/knowledge-medium/issues/284) | 1-jul-2026 | leído |
| [MDN (documentación web de Mozilla) content #40394: cuotas de Safari (cita la política de WebKit)](https://github.com/mdn/content/issues/40394) | 17-jul-2025 | leído |
| [WebKit: Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/) | 2023 | extracto |
| [WebKit: Full Third-Party Cookie Blocking and More (regla de 7 días)](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) | 24-mar-2020 | extracto |
| [WebKit bug 237350: cookies de apps de pantalla de inicio](https://bugs.webkit.org/show_bug.cgi?id=237350) | mar-2022 | extracto |
| [WebKit: News from WWDC25, Safari 26 beta](https://webkit.org/blog/16993/news-from-wwdc25-web-technology-coming-this-fall-in-safari-26-beta/) | jun-2025 | extracto |
| [heise: web apps en iOS 26](https://heise.de/-10749652) | 2025 | extracto |
| [WebKit Features for Safari 26.6](https://webkit.org/blog/18178/webkit-features-for-safari-26-6/) | 27-jul-2026 | extracto |
| [Apple WWDC23: What's new in web apps](https://developer.apple.com/videos/play/wwdc2023/10120/) | jun-2023 | extracto |
| [MacRumors: Apple se retracta de quitar las web apps en la UE (Unión Europea)](https://www.macrumors.com/2024/03/01/apple-walks-back-decision-to-disable-eu-web-apps/) | 1-mar-2024 | extracto |
| [WebKit bug 281848: BarcodeDetector](https://bugs.webkit.org/show_bug.cgi?id=281848) | comentario de jul-2026 | extracto |
| [Supabase: Passkeys for Supabase Auth (Beta)](https://supabase.com/changelog/46458-passkeys-for-supabase-auth-beta) | 28-may-2026 | extracto |
| [RFC (norma técnica de internet) 8628: Device Authorization Grant](https://datatracker.ietf.org/doc/html/rfc8628) | ago-2019 | extracto |
| [@mdn/browser-compat-data 8.1.11](https://www.npmjs.com/package/@mdn/browser-compat-data) | 26-nov-2026 | leído |
| [Chrome: durabilidad de IndexedDB «relaxed» por omisión](https://developer.chrome.com/blog/indexeddb-durability-mode-now-defaults-to-relaxed) | sin confirmar | extracto |

### Impresión, cámara y Android

| Fuente | Publicación | Nivel |
|---|---|---|
| [Chrome 138: Web Serial por Bluetooth en Android](https://developer.chrome.com/release-notes/138) | 24-jun-2025 | extracto |
| [blink-dev: Intent to Ship, Web Serial over Bluetooth on Android](https://groups.google.com/a/chromium.org/g/blink-dev/c/BqUGCcurReE) | abr-2025 | extracto |
| [blink-dev: Intent to Ship, Web Serial API on Android](https://groups.google.com/a/chromium.org/g/blink-dev/c/HBJ-uYFvkpM) | mar-2026 | extracto |
| [Chrome 148](https://developer.chrome.com/release-notes/148) | 5-may-2026 | extracto |
| [Protocolo de las «cat printer»](https://github.com/rbaron/catprinter) | 2021 | extracto |
| [Star CloudPRNT](https://star-m.jp/starcloudprnt-introduction.html) | sin fecha | extracto |
| [Announcing Capacitor 8](https://ionic.io/blog/announcing-capacitor-8) | 8-dic-2025 | extracto |
| [@capacitor/core 8.0.0 y 9.0.0](https://www.npmjs.com/package/@capacitor/core) | 8-dic-2025 y 30-nov-2026 | leído |
| [Android: verificación de desarrolladores](https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html) | mar-2026 | extracto |
| [heise: verificación en todo el mundo desde enero de 2027](https://heise.de/en/news/Starting-January-2027-Google-expands-Android-developer-verification-worldwide-11534186.html) | nov-2026 | extracto |
| [9to5Google: el flujo avanzado para instalar fuera de Play](https://9to5google.com/2026/08/18/google-gradually-rolling-out-androids-advanced-sideloading-ahead-of-developer-verification/) | 18-ago-2026 | extracto |
| [zxing-wasm 3.1.8](https://www.npmjs.com/package/zxing-wasm) | 24-nov-2026 | leído |
| Precios de tiqueteras en falabella.com.pe, promart.pe, simple.ripley.com.pe, panacompu.com | sin fecha | extracto |

### Sincronización

| Fuente | Publicación | Nivel |
|---|---|---|
| [@powersync/service-core: licencia por versión y registro de cambios](https://www.npmjs.com/package/@powersync/service-core) | 3-nov-2026 | leído |
| [@powersync/web 2.7.0 (código)](https://www.npmjs.com/package/@powersync/web) | 9-nov-2026 | leído |
| [PowerSync: precios](https://powersync.com/pricing) | sin fecha | extracto |
| [PowerSync: regiones de la nube](https://docs.powersync.com/configuration/powersync-service/cloud-instances) | sin fecha | extracto |
| [Electric Cloud: precios](https://electric.ax/blog/2026/04/02/electric-cloud-pricing) | 2-abr-2026 | extracto |
| [Zero: sin escrituras offline](https://zero.rocicorp.dev/docs/offline) | sin fecha | extracto |
| [@rocicorp/zero 1.0.0](https://www.npmjs.com/package/@rocicorp/zero) | 24-mar-2026 | leído |
| [TanStack DB 1.0 RC1](https://tanstack.com/blog/tanstack-db-1.0-rc1-going-all-in-on-oracles) | 29-oct-2026 | extracto |
| [@livestore/livestore 0.5.1](https://www.npmjs.com/package/@livestore/livestore) | 23-nov-2026 | leído |
| [Replicache: Per-Space Version](https://doc.replicache.dev/strategies/per-space-version) | sin fecha | extracto |
| [PostgreSQL 17: funciones de secuencias](https://www.postgresql.org/docs/17/functions-sequence.html) | PostgreSQL 17 | extracto |
| [Sequin: Postgres sequences can commit out-of-order](https://blog.sequinstream.com/postgres-sequences-can-commit-out-of-order/) | sin confirmar | extracto |
| [Triplit joins Supabase](https://supabase.com/blog/triplit-joins-supabase) | 8-oct-2025 | extracto |

### Servidor, base y costos

| Fuente | Publicación | Nivel |
|---|---|---|
| [Supabase: Edge Functions Limits](https://supabase.com/docs/guides/functions/limits) | sin fecha | leído |
| [Supabase: Regional Invocations](https://supabase.com/docs/guides/functions/regional-invocation) | sin fecha | leído |
| [Supabase: Edge Functions Pricing](https://supabase.com/docs/guides/functions/pricing) | sin fecha | leído |
| [Supabase: Connect to your database](https://supabase.com/docs/guides/database/connecting-to-postgres) | sin fecha | leído |
| [Supabase: Compute and Disk](https://supabase.com/docs/guides/platform/compute-and-disk) | sin fecha | leído |
| [Supabase: Database Backups (PITR)](https://supabase.com/docs/guides/platform/backups) | sin fecha | leído |
| [Supabase: Read Replicas](https://supabase.com/docs/guides/platform/read-replicas/getting-started) | sin fecha | leído |
| [Supabase: Manage Read Replica usage](https://supabase.com/docs/guides/platform/manage-your-usage/read-replicas) | sin fecha | leído |
| [Supabase: Egress](https://supabase.com/docs/guides/platform/manage-your-usage/egress) | sin fecha | leído |
| [Supabase: Control your costs](https://supabase.com/docs/guides/platform/cost-control) | sin fecha | leído |
| [Supabase Queues (blog de lanzamiento)](https://supabase.com/blog/supabase-queues) | sin confirmar | extracto |
| [Supabase: Persistent Storage and 97% Faster Cold Starts](https://supabase.com/blog/persistent-storage-for-faster-edge-functions) | 18-jul-2025 | extracto |
| [Supabase: todas las regiones con Deno 2.1](https://supabase.com/changelog/37941-all-regions-now-run-deno-2-1-compatible-release) | 15-ago-2025 | extracto |
| [Supabase status: pooler compartido en sa-east-1](https://status.supabase.com/incidents/jqsj3pb3mnx7) | 14-may-2026 | extracto |
| [PostgreSQL 17: Hot Standby](https://www.postgresql.org/docs/17/hot-standby.html) | PostgreSQL 17 | extracto |
| [PgBouncer: Features](https://www.pgbouncer.org/features.html) | sin fecha | extracto |
| [Simon Willison: Deno is joining Cloudflare](https://simonwillison.net/2026/Oct/9/deno-is-joining-cloudflare/) | 9-oct-2026 | extracto |
| [Hacker News: qué pasa con Supabase](https://news.ycombinator.com/item?id=50027914) | oct-2026 | extracto |
| [Cloud Run: precios](https://cloud.google.com/run/pricing) | sin fecha | extracto |
| [Fly.io: precios](https://fly.io/docs/about/pricing/) | sin fecha | extracto |
| [AWS App Runner: cambio de disponibilidad](https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html) | 2026 | extracto |
| [AWS: zonas locales de Lagos, Lima y Querétaro](https://aws.amazon.com/about-aws/whats-new/2023/01/aws-local-zones-lagos-lima-queretaro/) | ene-2023 | extracto |
| [WonderNetwork: Lima a São Paulo](https://wondernetwork.com/pings/Lima/Sao%20Paulo) | mediciones oct-nov 2025 | extracto |
| [Cloudflare Workers: precios](https://developers.cloudflare.com/workers/platform/pricing/) | sin fecha | extracto |
| [Cloudflare Workers: límites](https://developers.cloudflare.com/workers/platform/limits/) | sin fecha | extracto |

### Pantallas, talento e IA

| Fuente | Publicación | Nivel |
|---|---|---|
| Registro de npm: preact, react, react-dom, svelte, solid-js, babel-preset-solid, babel-plugin-react-compiler | 30-nov-2026 | leído |
| [Stack Overflow: resultados de la encuesta 2026](https://stackoverflow.blog/2026/10/06/the-results-of-the-2026-developer-survey-are-here/) | 6-oct-2026 | extracto |
| [GitHub Octoverse 2025](https://github.blog/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/) | 28-oct-2025 | extracto |
| [Type-Constrained Code Generation (arXiv 2504.09246)](https://arxiv.org/abs/2504.09246) | abr-2025 | extracto |
| [Multi-SWE-bench (arXiv 2504.02605)](https://arxiv.org/abs/2504.02605) | abr-2025 | extracto |
| [SWE-PolyBench (arXiv 2504.08703)](https://arxiv.org/abs/2504.08703) | abr-2025 | extracto |
| [Svelte: documentación para IA y MCP (protocolo de contexto para modelos de IA)](https://svelte.dev/docs/ai/mcp) | 2025-2026 | extracto |
| [React Compiler 1.0](https://react.dev/blog/2025/10/07/react-compiler-1) | 7-oct-2025 | extracto |
| [Preact 11.0.0-beta.0: cambios](https://github.com/preactjs/preact/releases/tag/11.0.0-beta.0) | 19-ago-2025 | extracto |
| Ofertas en pe.linkedin.com y pe.computrabajo.com; sueldos en pe.indeed.com | sin fecha | extracto |

### Comprobantes y WhatsApp

| Fuente | Publicación | Nivel |
|---|---|---|
| [R.S. 000003-2023/SUNAT: plazo de la factura](https://busquedas.elperuano.pe/dispositivo/NL/2140551-1) | ene-2023 | extracto |
| [SUNAT: resumen diario de boletas](https://orientacion.sunat.gob.pe/04-resumen-diario-boleta-de-venta-electronica) | sin fecha | extracto |
| [R.S. 000048-2026/SUNAT](https://www.sunat.gob.pe/legislacion/superin/2026/000048-2026.pdf) | 2026 | extracto |
| [El Peruano: SUNAT amplía plazos (R.S. 000143-2026)](https://www.elperuano.pe/noticia/301487-sunat-amplia-plazos-para-implementar-nuevas-reglas-de-emision-electronica-conoce-las-nuevas-fechas) | jul-2026 | extracto |
| [R.S. 113-2018/SUNAT y su anexo](https://www.sunat.gob.pe/legislacion/superin/2018/113-2018.pdf) | 30-abr-2018 | extracto |
| [Anexo B de la R.S. 114-2019/SUNAT](https://www.sunat.gob.pe/legislacion/superin/2019/anexoXIII-1-B-114-2019.pdf) | 30-may-2019 | extracto |
| [R.S. 309-2018/SUNAT (QR desde el 1-ene-2020)](https://www.sunat.gob.pe/legislacion/superin/2018/309-2018.pdf) | dic-2018 | extracto |
| [SUNAT: procedimiento de contingencia](https://cpe.sunat.gob.pe/informacion_general/procedimiento_contingencia) | sin fecha | extracto |
| [SUNAT: proveedores de servicios electrónicos (R.S. 199-2015)](https://cpe.sunat.gob.pe/aliados/pse) | 23-jul-2015 | extracto |
| [Padrón de OSE](https://www.sunat.gob.pe/padronesnotificaciones/ose/ose-281217.pdf) | act. 27-oct-2026 | extracto |
| [Nubefact: precios](https://www.nubefact.com/precios) y [reseller](https://www.nubefact.com/reseller) | sin fecha | extracto |
| [Efact: validación simple](https://portal.efact.pe/es/soluciones/validacion-simple) | sin fecha | extracto |
| [Greenter: xml y xmldsig](https://packagist.org/packages/greenter/xml) | 8-jun-2026 | extracto |
| [Meta: precios de WhatsApp Business](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing) | vigente | extracto |
| [Meta: mensajes que no son plantilla](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages) | 2026 | extracto |
| [YCloud: cambio de precios del 1-oct-2026](https://www.ycloud.com/blog/whatsapp-api-message-pricing-update-effective-october-1-2026) | 2026 | extracto |
