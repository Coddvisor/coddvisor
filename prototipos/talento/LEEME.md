# Coddvisor Talento: prototipo navegable

Una bolsa de trabajo gratis, vista desde los dos lados: quien busca trabajo y
quien busca personal. Sirve para probar el flujo con personas antes de aprobar
el módulo. La propuesta está en
[arquitectura/propuestas/talento.md](../../arquitectura/propuestas/talento.md).

**No es el sistema.** No toca la base, no pasa por `npm run verificar` y no se
publica: vive fuera de `sistema/` y de `web/`. Los datos son de ejemplo y se
guardan solo en el navegador de quien lo abre. Los negocios y las personas son
inventados.

## Cómo abrirlo

Desde la raíz del repositorio:

```bash
python3 -m http.server 8080
```

Y en el navegador: <http://localhost:8080/prototipos/talento/>

Hace falta abrirlo desde la raíz, porque usa los colores de
`marca/colores.css` y las medidas de `sistema/diseno/medidas.css`.

## Publicarlo en `talento.coddvisor.com`

El prototipo toma colores, letras y logos de otras carpetas del repositorio.
Para subirlo a Cloudflare Pages se arma una carpeta que funciona sola:

```bash
python3 prototipos/talento/empaquetar.py
```

Deja `prototipos/talento/dist/` y `prototipos/talento/talento-coddvisor.zip`,
que Git no sube.

Se publica en Cloudflare como un **Worker con archivos fijos**,
`coddvisor-talento` (cuenta Coddvisor), con el dominio personalizado
`talento.coddvisor.com`. Hasta el 28-nov-2026 se llamó Empleos y estuvo en
`empleos.coddvisor.com`.

**Desde el 1-dic-2026 se publica solo.** El Worker está conectado al
repositorio (Workers Builds). Al unir a `main` un cambio del prototipo,
Cloudflare corre `empaquetar.py` y sube `dist/` con la configuración de
[`wrangler.jsonc`](../../wrangler.jsonc), en la raíz del repositorio (#192).
Así `talento.coddvisor.com` muestra siempre lo que está en `main`. En el
panel, **Workers y Pages**, luego **coddvisor-talento**, **Configuración** y
**Compilación** (Settings, Build), los campos van así:

| Campo | Valor |
|---|---|
| Repositorio de Git | `Coddvisor/coddvisor`, rama de producción `main` |
| Directorio raíz (Root directory) | Vacío: la raíz del repositorio, donde está `wrangler.jsonc` |
| Comando de compilación (Build command) | `python3 prototipos/talento/empaquetar.py` |
| Comando de implementación (Deploy command) | `npx wrangler deploy` |
| Comando de vista previa (Preview command) | No se usa: las vistas previas van apagadas |
| Rutas de supervisión (Build watch paths), incluir | `wrangler.jsonc`, `prototipos/talento/*`, `marca/*`, `sistema/diseno/medidas.css`, `web/public/fuentes/*` |
| Rutas de supervisión, excluir | Vacío |
| Vistas previas (Control de ramas, Enable Preview Builds) | Apagadas, desde el 1-dic-2026 |

Las rutas de supervisión hacen que el armado corra solo cuando cambia el
prototipo, su configuración o algo que el prototipo copia (colores, medidas,
letras y logos). Sin ellas, Cloudflare arma Talento con cada solicitud, aunque
no lo toque, y una rama creada antes de la #192 muestra el armado en rojo.
Como `wrangler.jsonc` está en la raíz, correr `npx wrangler deploy` desde la
raíz del repositorio publica Talento: no se hace a mano.
Una solicitud de la comunidad o del sistema no lo despierta ni muestra su
comprobación.

**Por qué van apagadas las vistas previas.** En una rama, Cloudflare no corre
el comando de implementación sino el de vista previa (por defecto,
`npx wrangler preview`, en prueba abierta). El 1-dic-2026 ese paso falló en
todas las ramas, también en la de la #192, mientras el armado de `main`, con
la misma configuración, pasaba. Apagadas, las solicitudes no muestran el
armado de Talento y nada se publica hasta unir a `main`. Si algún día se
quieren, el comando que sirve para un Worker de solo archivos es
`npx wrangler versions upload`: sube una versión sin publicarla, y se probó
en ensayo (`--dry-run`).

Si el armado falla, el detalle está en el enlace «Workers Builds:
coddvisor-talento» de la solicitud, en la línea que empieza con
`✘ [ERROR]`. Mientras tanto, se puede subir a mano como antes:

1. Arme el zip con la línea de arriba.
2. En Cloudflare, abra **Workers y Pages**, luego **coddvisor-talento** y luego
   **Nueva implementación**.
3. Arrastre los archivos de `dist/` (o el zip) y toque **Implementar**.

Si el dominio hay que volver a conectarlo: en el Worker, pestaña **Dominios**,
toque **Añadir dominio**, elija la zona **coddvisor.com** de la lista (no
escriba el nombre completo: así no la encuentra) y ponga `talento` como
subdominio.

La carpeta lleva `_headers` con `X-Robots-Tag: noindex`, y la página lleva
`<meta name="robots" content="noindex">`: los buscadores no la muestran. Los
datos siguen siendo de ejemplo, y cada visitante tiene los suyos en su
navegador.

## La franja de prueba

Arriba de todo está la franja «Prototipo con datos de ejemplo»:

- **Ver como**: cambia entre sin cuenta, Carlos (busca trabajo) y Rosa, de la
  Panadería Trigo Dorado (busca personal).
- **+1 día, +5 días**: adelanta el reloj para ver los plazos: el aviso que
  vence y la postulación que se cierra sola si la empresa no responde.
- **Empezar de cero**: vuelve a los datos de ejemplo.
- **Ver el sitio de Coddvisor**: el menú del sitio con la entrada «Talento».

## Lo que el prototipo todavía muestra distinto de lo decidido

El 1-dic-2026 se unieron las dos versiones de Talento y la fundadora decidió
cuatro puntos ([talento.md](../../arquitectura/propuestas/talento.md), «Una
sola versión»). El prototipo aún no los refleja en tres:

- **Entrar.** Deja entrar con un enlace al correo. Lo decidido: solo con
  Google al abrir.
- **Verificar al negocio.** Confirma el correo y, con un RUC 10, compara el
  nombre escrito con el titular. Lo decidido: el celular se confirma por un
  WhatsApp que envía el dueño, el correo es solo un segundo contacto y no se
  comparan nombres.
- **El sello del aviso.** Puede decir que el nombre coincide con el titular.
  Lo decidido: solo «RUC activo y habido» y «Celular confirmado», punto por
  punto.

Subir el CV sí está decidido así. Hasta corregirlos, al probar con dueños
conviene saltar esos pasos o explicarlos.

## Qué probar

1. **El menú del sitio.** «Ver el sitio de Coddvisor» y luego «Talento».
2. **Postular sin tener cuenta.** Elija un aviso y «Postular». Entre con su
   correo: el enlace aparece en pantalla y vale 5 minutos. Llene el perfil rápido (el CV es
   opcional), responda las preguntas y envíe. Verá el estado y el plazo.
3. **El tablero del negocio.** «Ver como: Rosa». En la computadora, columnas.
   En el celular, una tarjeta por persona con tres gestos: ✕ No esta vez,
   ♥ Me interesa y ✓ Contratar. También se desliza.
4. **Conversar.** Al marcar ♥ se abre el chat. Escriba «debe pagar el
   uniforme por Yape» y vea la alerta en los dos lados.
5. **Publicar un aviso.** Como negocio nuevo, entre con un correo y verifique
   su negocio (paso 13). Publique en tres pasos. Escriba «buena presencia» en
   la descripción y vea la revisión.
6. **El plazo.** Avance 10 días: las postulaciones sin respuesta se cierran
   con un mensaje amable y bajan la cifra de respuesta del negocio.
7. **Opinar.** Como Carlos, abra «Almacén para la campaña» (lo contrataron) y
   responda las preguntas cerradas.
8. **Las publicaciones del mes.** Como Rosa, publique hasta usar las tres
   publicaciones gratis del mes. Verá cuándo vuelven, la opción de publicar
   una suelta por S/ 19 (el pago es simulado) y «Ver planes». Avance hasta
   el día 1 del mes siguiente: vuelven solas. Renovar un aviso vencido
   también usa una.
9. **Los planes.** Como Rosa, entre a «Planes». Mueva la calculadora
   («¿Cuántos avisos publica al mes?») y vea cuál le conviene. Elija
   Contrata seguido (12 por S/ 49) y pague con Yape, Plin o tarjeta (el pago
   es simulado): el plan dura 30 días desde hoy. Avance 10 días y suba a
   Varias sedes (30 por S/ 99): paga solo la diferencia por los días que
   faltan. A 3 días de vencer, el panel ofrece renovar; si no renueva, vuelve
   al gratis sin cobros.
10. **Mi perfil y el CV.** Como Carlos, entre a «Mi perfil». A la derecha ve,
    mientras escribe, cuánto le falta, cómo lo ven las empresas y su CV.
    Arrastre un PDF a la zona del CV: se ve dentro de la página (en Chrome o
    Safari). Sin CV, Coddvisor le arma uno con su perfil. La empresa también
    ve el PDF en la ficha del postulante.
11. **Mi negocio.** Como Rosa, en «Mi negocio» (y en «Cuántas personas piensa contratar», que mueve la calculadora de «Planes») la ficha que ven los
    postulantes cambia mientras escribe, con uno de sus avisos tal como sale
    en la lista. En la portada, el eslogan y la tarjeta de la derecha le
    hablan al negocio.
12. **Tipos de trabajador.** En la portada, los atajos Oficios y atención,
    Técnicos, Profesionales y Prácticas, y el filtro «Acepta sin
    experiencia». Al publicar, elija «Prácticas preprofesionales»: verá lo
    que el negocio tiene que hacer y la subvención mínima. Como Carlos (con
    secundaria), intente postular a «Prácticas de contabilidad para
    estudiantes».
13. **Verificar el negocio.** Entre como negocio nuevo y, en «Cuéntenos de su
    negocio», elija un camino:
    - **Con RUC.** Abra «RUC de prueba del prototipo»: `10456789124` (RUC 10,
      a nombre de LUIS QUISPE MAMANI) se verifica al momento si escribe ese
      nombre; `20605117342` está de baja y `20604998213` no habido, y
      ninguno publica. Un RUC 10 con el nombre de otra persona se rechaza.
      Un RUC 20 activo y habido se verifica al momento. Solo pasa a revisión
      si el cargo es de apoyo.
    - **Sin RUC.** Nombre del dueño, celular y dirección del local: queda en revisión y
      no puede publicar. El botón «Prototipo: el equipo aprueba la revisión»
      hace de equipo. Después puede registrar su RUC.
    En los dos, confirme el correo: quien entró con Google ya lo tiene confirmado;
    con otro correo, el código de 6 dígitos sale en pantalla y vale 5 minutos.
14. **Dónde y varias opciones.** Al publicar, en el paso 2, elija presencial,
    híbrido o remoto: la dirección sale de su local. Sume opciones (tiempo
    completo, medio tiempo, por horas, prácticas), cada una con su pago.
    Ponga S/ 1,000 a tiempo completo o S/ 4 por hora: no lo deja. Marque
    «de noche» y vea subir el mínimo. Como Carlos, abra «Técnico en
    contabilidad»: tiene tres opciones, la de prácticas cerrada para él. Al
    postular verá la zona aproximada del mapa; la dirección exacta y el
    punto, solo desde que la empresa lo invita a una entrevista (Rosa: ♥ y
    luego «Entrevista»). En el aviso, el distrito y la zona.
15. **Mi negocio, la ubicación.** Como Rosa, en «Mi negocio» pegue
    `-11.9690, -77.0720` en «Ubicación en Google Maps»: a la derecha ve su
    local dentro de un círculo, fuera del centro. Pruebe un enlace corto
    (`maps.app.goo.gl/x`), un punto de otro distrito y «En una casa o
    departamento» (el círculo crece a 600 m y las entrevistas no pueden ser en
    el domicilio). Elija «Otro» en rubro y escriba uno: queda en la cola de
    sugerencias. Como negocio nuevo con RUC, elija el cargo «Administrador»:
    pasa a revisión aunque el RUC esté activo y habido.
16. **Cambiar el local de un negocio verificado.** Como Rosa, en «Mi negocio»
    cambie el distrito a Comas y guarde: el cambio queda «en revisión», el
    aviso sigue mostrando Los Olivos y el formulario muestra lo que pidió.
    «Prototipo: el equipo aprueba el cambio» hace de equipo: el aviso pasa al
    local nuevo. «Cancelar el cambio» lo deja como estaba. Mover el punto
    menos de 1 km en el mismo distrito se aplica al momento.
17. **Valorar al terminar un trabajo.** Como Carlos, abra «Mis postulaciones»:
    avisa que terminó en el minimercado. En «Almacén para la campaña», valore
    al negocio: su valoración queda guardada y nadie la ve (las cifras públicas
    del negocio no cambian). «Prototipo: que el negocio valore ahora» hace de
    la otra parte: se publican las dos, y Carlos lee el mensaje privado del
    negocio y puede responder. Como Rosa, valore a Bruno (renunció hace 4
    días): escriba «solo mujeres» en el mensaje y vea el revisor. Avance 15
    días y la valoración que dio se publica sola. Abra a Sara (sigue
    trabajando): «Marcar que terminó» con un día a los 10 de empezar y vea que
    una relación de menos de 30 días no se valora.
    Es la fase 1 de [talento-valoracion.md](../../arquitectura/propuestas/talento-valoracion.md):
    nada de esto se ve en otros negocios todavía.
18. **La campana de avisos.** Como Carlos, la campana de arriba muestra 1
    pendiente (valorar al minimercado) y 3 novedades sin leer. Ábrala: «Para
    hacer» arriba, «Novedades» abajo; al salir y volver, las novedades quedan
    leídas, pero lo de hacer sigue hasta que lo hace. Valore al minimercado y
    la campana queda en cero. Active «También por correo» y mire «Ver cómo es
    el correo»: no lleva enlaces ni detalles. Como Rosa, la campana avisa de
    quien espera respuesta y de la valoración de Bruno. Los avisos no usan
    WhatsApp, ni la conversación con la empresa tampoco (decisión del
    30-nov-2026): el perfil ya no pregunta por WhatsApp y el negocio no ve el
    celular de la persona.
19. **Planes, pagos y equipo.** En «Ver como» hay cinco negocios, cada uno en
    una situación (ver `arquitectura/propuestas/talento-planes-y-pagos.md`):
    - **Rosa (gratis):** abra un aviso en «Mis avisos» y vea que las cifras del
      aviso están bloqueadas, con el plan que las incluye. En «Planes», la
      tabla «Qué incluye cada plan». Compre «Contrata seguido»: pruebe la
      tarjeta `4000 0000 0000 0002` (la rechaza el banco), después Yape con
      cualquier código de 6 dígitos (`000000` lo rechaza). Elija factura. En
      «Mis pagos» quedan los dos intentos y el comprobante. Vuelva al aviso:
      las cifras ya se ven.
    - **Julio (Contrata seguido):** «Mi equipo» está en 3 de 3: no deja invitar
      a nadie más y ofrece Varias sedes.
    - **Francisco (Varias sedes):** su plan vence en 2 días: el panel ofrece
      renovar. Su equipo es de 6 de 10.
    - **Elena (venció hace 3 días):** en «Mis pagos» hay una transferencia
      esperando; «Prototipo: confirmar la transferencia» le devuelve el plan.
    - **Martín (gratis, sin RUC):** no puede pedir factura.
    Lo que ningún plan cobra: ver y hablar con todos los postulantes.

20. **Buscar, guardar y configurar (quien busca trabajo).** Detalle en
    `arquitectura/propuestas/talento-cargos-y-busqueda.md`.
    - **Escribir y que prediga.** En la portada escriba «caj»: salen puestos
      (Caja, Cajero de banco...) con su área; vacío, salen los 10 más pedidos y
      sus últimas búsquedas. Lo mismo al elegir sus trabajos en «Mi perfil» y,
      como negocio, al elegir el puesto en «Publicar».
    - **Si el puesto no está** (como negocio, en «Publicar»): escriba «Afinador
      de pianos» y elija «Sumar»; se arma con la plantilla del área, queda para
      su negocio y entra a la cola de sugerencias.
    - **Dónde.** Vacío, ofrece las provincias; «Toda la provincia de Lima»
      abarca todos sus distritos; un distrito se ve como «Miraflores, Lima».
    - **Filtros:** fecha de publicación, categoría, lugar de trabajo
      (presencial, híbrido, remoto), experiencia, cerca de usted (desde el
      distrito elegido o el de su perfil), salario al mes, horario, tipo de
      contrato y RUC.
    - **Como Carlos:** el corazón guarda un aviso («Guardados»); el botón de
      compartir copia el enlace; «Mis postulaciones» trae sus cuatro cifras;
      «Configuración» tiene correo, contraseña (Talento no usa), país
      (deshabilitado), apariencia claro/oscuro/dispositivo, contacto, aviso
      legal y eliminar cuenta (la empresa conserva la postulación sin su nombre).
    Los cargos nuevos (unos 370) usan la plantilla de su área: la lista no se
    contó contra la demanda real.


## Lo nuevo de la ronda del 30-nov-2026

Para probarlo, empiece con «Empezar de cero»:

- **Postular en un toque.** Como Carlos, abra «Ayudante de ferretería, medio tiempo»
  (no hace preguntas) y toque «Postular en un toque». Dura unos segundos el «Deshacer».
- **Responde rápido.** La panadería de Rosa lleva la etiqueta; las demás muestran su cifra.
- **Su CV en PDF.** En «Mi perfil», a la derecha: «Verlo» y «Descargar».
- **Para volver a llamar.** Como Rosa, abra una postulación y toque «Guardar para volver a
  llamar». Aparece en su panel. La persona no lo ve.
- **Invitar a un aviso.** Como Rosa, en «Para volver a llamar» toque «Invitar a un aviso», elija el aviso y
  envíe. Pruebe un mensaje con «WhatsApp» o con un pago: se frena. Como la persona invitada, mire la
  campana: el aviso trae «le invita a postular», con «Postular» y «Ahora no me interesa». No se muestra
  celular ni correo: el contacto es la invitación y el chat.
- **Otro canal.** Como Rosa, escriba en un chat «escríbame a mi telegram»: sale un aviso, y
  la persona ve su alerta.
- **Entrevista segura.** Invite a Carlos a una entrevista. Él ve el aviso a alguien de
  confianza con día y hora, y el botón «Ya llegué».
- **Avisos nuevos para usted.** En «Mis postulaciones».
- **Oficios nuevos.** En «Mi perfil» y al publicar, quince más (29 con «Otro puesto»):
  electricidad, gasfitería, conducción, barista, jardinería, carpintería y otros. Los tres
  sensibles esperan al abogado (`oficiosEnRevision` en `datos.js`).

## Diseño y movimiento

`fluido.css` y `fluido.js` son la capa de acabado y movimiento, la misma idea que
`web/public/fluido.css` del sitio: una barra de lectura con la franja de siete
tonos, cabecera con sombra al bajar, entrada de cada pantalla, aparición de lo que
está más abajo, cifras que cuentan, botones que se levantan y chips que dan un
salto. Todo el movimiento vive dentro de `prefers-reduced-motion: no-preference`
y solo anima `transform`, `opacity` y `translate`, para que corra bien en un
Android de gama baja. Si se quitan esos dos archivos (y sus dos líneas en
`index.html`), el prototipo se ve como antes. Para probar sin movimiento, active
«Reducir movimiento» en el sistema.

## Qué es simulado

- Entrar con Google, el código por SMS y el enlace por correo.
- El correo de avisos: se muestra cómo sería, no se envía.
- La consulta a SUNAT: el prototipo usa un padrón de prueba con RUC y DNI
  inventados (`padronDePrueba` en `datos.js`). Un RUC con forma válida que no
  está en él se toma como activo y habido. El sistema real usa el padrón
  reducido de SUNAT.
- La revisión del equipo para los negocios sin RUC: la hace un botón.
- La otra parte de cada valoración (Don Pancho y Bruno no tienen cuenta: un botón
  valora por ellos) y las decisiones sobre cuándo se disputa un cierre (un botón hace de equipo).
- Los mapas (son un dibujo; el mapa real se abre en Google Maps), el correo del
  negocio (queda confirmado al enviar) y el servidor que decide qué ve cada
  quien (aquí lo hace el navegador: el prototipo muestra la experiencia, no la
  seguridad).
- El CV: se guarda en el navegador solo si pesa poco.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `index.html` | La página. |
| `datos.js` | Lo que puede variar: los planes con sus derechos y precios de ejemplo, los medios de pago y los comprobantes, la publicación suelta, los tipos de trabajador y sus reglas, los estudios, el sueldo mínimo con su norma, oficios y sus plantillas, distritos, plazos, topes, frases que se revisan y mensajes automáticos. En el módulo real serán catálogos con vigencia y el catálogo de textos. |
| `cargos.js` | El catálogo de cargos por área, los 10 más pedidos, los filtros de búsqueda, los contratos y la apariencia. |
| `almacen.js` | El estado, los datos de ejemplo y las reglas que corren solas (vencer avisos, cerrar lo no respondido, la cifra de respuesta y el resumen de opiniones). |
| `app.js` | Las pantallas y lo que hace cada botón. |
| `ritmo.css` | El ritmo de color del sitio: la página se queda clara y alterna franjas oscuras (barra de prueba, cabecera, pie, plan recomendado) con otras claras y de hielo. Se carga al final y solo afina; con `data-tema="claro"` en `<html>` no sigue el modo oscuro del teléfono, igual que el sitio. |
| `estilo.css` | El aspecto, con las medidas y los colores de la marca. |
| `empaquetar.py` | Arma la carpeta y el zip para subir a Cloudflare. |

Para el prototipo, los textos de las pantallas están en `app.js`. En el módulo
real salen del catálogo de textos (EX-19).
