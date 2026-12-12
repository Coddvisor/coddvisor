# Coddvisor Talento: prototipo navegable

Una bolsa de trabajo gratis, vista desde los dos lados: quien busca trabajo y
quien busca personal. Sirve para probar el flujo con personas antes de aprobar
el módulo. La propuesta está en
[arquitectura/talento/propuestas/talento.md](../../arquitectura/talento/propuestas/talento.md).

**No es el sistema.** No toca la base y vive fuera de `sistema/` y del sitio.
Los datos son de ejemplo y se guardan solo en el navegador de quien lo abre. Los
negocios y las personas son inventados. Se publica en `talento.coddvisor.com`
al unir un cambio a `main` (abajo), y `npm run verificar` lo revisa con dos
pruebas: sus palabras (`sistema/herramientas/palabras-de-talento.test.mjs`) y
la red de pantallas (abajo).

## Cómo abrirlo

Desde la raíz del repositorio:

```bash
python3 -m http.server 8080
```

Y en el navegador: <http://localhost:8080/prototipos/talento/>

Hace falta abrirlo desde la raíz, porque usa los colores de
`marca/colores.css` y las medidas de `sistema/diseno/medidas.css`.

## La red de pantallas

Antes de cambiar cómo se ve una pantalla, corra la red, desde `sistema/`:

```bash
node --test herramientas/pantallas-de-talento.test.mjs
```

Abre el prototipo en Chrome, del ancho de un celular, con cada cuenta de ejemplo
y cada caso de primer día: 310 pantallas en unos segundos. En cada una anota lo
que la persona puede hacer (sus botones, sus formularios y sus enlaces) y lo
compara con `sistema/herramientas/pantallas-de-talento.json`. Falla si una
pantalla perdió o ganó algo, si lanza un error o no encuentra un archivo, si
queda en blanco o si algo se sale del ancho del celular. También corre dentro de
`npm run verificar`.

Si el cambio quita o agrega algo a propósito, anote la lista de nuevo. La
diferencia queda a la vista en la solicitud de revisión:

```bash
ANOTAR=1 node --test herramientas/pantallas-de-talento.test.mjs
```

Hace falta Chrome instalado, o la variable `CHROME` con su ruta. Lo que se abre
en un diálogo todavía no se recorre.

## Publicarlo en `talento.coddvisor.com`

El prototipo toma colores, letras y logos de otras carpetas del repositorio.
Para subirlo a Cloudflare Pages se arma una carpeta que funciona sola:

```bash
python3 prototipos/talento/empaquetar.py
```

Deja `prototipos/talento/dist/`, que Git no sube. La página lleva su versión
(el commit y la fecha) en el título de la pestaña, en la etiqueta
`coddvisor-version` y en `dist/version.txt`: así se ve qué está publicado y si
coincide con `main`.

**Una dirección que no existe tiene su página.** Desde el 9-dic-2026,
`empaquetar.py` arma también `dist/404.html`: la misma página de Talento, con su
cabecera y su pie, que muestra «Esta página no existe» y el gato de la página de
error del sitio. Cloudflare la sirve con estado 404 a quien entra a una
dirección que no está (`"not_found_handling": "404-page"` en `wrangler.jsonc`).
Antes respondía 404 con la página en blanco. Dentro de Talento, una ruta que no
existe (`#/algo`) muestra la misma vista. La revisa
`sistema/herramientas/pagina-de-error-de-talento.test.mjs`.

**El zip para subir a mano sale solo desde `main` al día.** Decidido el
1-dic-2026, para que ninguna sesión pise el trabajo de otra con una versión
vieja. `empaquetar.py` arma `talento-coddvisor-<commit>.zip` solo si:
- la rama es `main`;
- no hay cambios sin guardar en lo que se publica;
- `main` está igual que en GitHub.

Si falta algo, arma `dist/` igual, para los armados automáticos, pero no el
zip, y dice qué hacer. Además borra cualquier zip viejo que haya quedado al
lado.

Se publica en Cloudflare como un **Worker con archivos fijos**,
`coddvisor-talento` (cuenta Coddvisor), con el dominio personalizado
`talento.coddvisor.com`. Hasta el 28-nov-2026 se llamó Empleos y estuvo en
`empleos.coddvisor.com`.

**Se publica por el mismo camino que el panel.** Decidido el 1-dic-2026:
una sola ruta de publicación para todo el equipo. Al unir a `main` un cambio
de Talento, o de lo que copia al armarse (colores, medidas, letras y logos),
arranca el flujo **Desplegar Talento** de GitHub Actions
(`.github/workflows/desplegar-talento.yml`). Espera la aprobación de la
fundadora en el entorno protegido `base-real`, como el panel, y después:

1. revisa que nada de lo que publica haya cambiado en `main` mientras
   esperaba;
2. arma `dist/` con `empaquetar.py`;
3. ensaya sin publicar;
4. publica con la configuración de [`wrangler.jsonc`](wrangler.jsonc), en esta
   misma carpeta;
5. comprueba que `talento.coddvisor.com` responde con la página y con
   `noindex`.

Un cambio que solo toca guías (`.md`) no publica. Para publicar sin un cambio
nuevo: pestaña **Actions**, **Desplegar Talento**, **Run workflow**.

Nadie publica Talento desde su computadora, ni con el armado automático del
panel de Cloudflare. La configuración vive en esta carpeta y no en la raíz
para que nadie publique Talento por error al correr Wrangler desde la raíz
del repositorio.

**El armado automático de Cloudflare se retira.** Desde el 1-dic-2026 el
Worker está conectado al repositorio (Workers Builds). Se desconecta después
de que **Desplegar Talento** publique bien por primera vez:
en el panel, **Workers y Pages**, luego **coddvisor-talento**,
**Configuración**, **Compilación** y **Desconectar** (Disconnect). Mientras
siga conectado, publica por su lado sin aprobación.

**Si el flujo termina en rojo**, el detalle está en la corrida, en la pestaña
**Actions**. Volver a la versión anterior es a mano: en el panel, pestaña
**Implementaciones**, elija la versión anterior y promuévala.

**En un apuro se sube a mano, y solo desde `main` al día.** Lo subido a mano
dura hasta la siguiente publicación desde `main`, que lo reemplaza. Para subir
a mano:

1. Desde la copia del repositorio, `git switch main` y `git pull`.
2. Arme el zip con la línea de arriba. Si dice que no armó el zip, haga lo que
   dice; no suba la carpeta `dist/`.
3. En Cloudflare, abra **Workers y Pages**, luego **coddvisor-talento** y luego
   **Nueva implementación**.
4. Arrastre el zip `talento-coddvisor-<commit>.zip` y toque **Implementar**.
5. Abra `talento.coddvisor.com`: el título de la pestaña dice la versión, que
   debe ser la del último commit de `main`.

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
  Panadería Trigo Dorado (busca personal). Desde el 10-dic-2026 también el
  equipo de Coddvisor: Lucía (administradora), Diego (revisor) y Marta (solo
  cifras), con su panel en `#/equipo`.
- **+1 día, +5 días**: adelanta el reloj para ver los plazos: el aviso que
  vence y la postulación que se cierra sola si la empresa no responde.
- **Empezar de cero**: vuelve a los datos de ejemplo.
- **Ver el sitio de Coddvisor**: el menú del sitio con la entrada «Talento».

## Lo decidido el 1-dic-2026, ya en el prototipo

Al unir las dos versiones de Talento, la fundadora decidió cuatro puntos
([talento.md](../../arquitectura/talento/propuestas/talento.md), «Una sola versión»).
El prototipo los sigue así:

- **Entrar.** Solo con Google. El enlace al correo se quitó.
- **Comprobar al negocio.** El celular se confirma con un WhatsApp que envía
  el dueño, o con un SMS si no tiene WhatsApp. El correo es un contacto que
  no se confirma. No se pide el DNI ni se compara el nombre de un RUC 10.
- **El sello del aviso.** Dice solo lo que se comprobó: el RUC activo y
  habido (o la revisión del equipo, sin RUC) y el celular confirmado.
- **El primer aviso.** Con RUC sale al momento, y su página dice que una
  persona del equipo lo lee ese mismo día. Sin RUC, espera esa lectura antes
  de publicarse: mientras tanto es un borrador guardado en el negocio, no un
  aviso.
- **El CV.** Se puede subir, como se decidió.

## Lo decidido el 3-dic-2026: postular con criterio y los sellos

La propuesta
[talento-postular-con-criterio-y-sellos.md](../../arquitectura/talento/propuestas/talento-postular-con-criterio-y-sellos.md)
ya está en el prototipo, con datos de ejemplo: los cupos, el foco y el espejo
al postular, la ficha de la empresa, los tres toques del negocio con su
motivo, la pausa y el descarte anticipado, la cita que elige la persona, los
compromisos y los seis Sellos Talento, las habilidades confirmadas, «Para
usted» explicable y «Mi gente de temporada». Se prueba en los pasos 21 a 25.

Los datos de prueba se guardan con una clave nueva (`v8`): quien abrió antes
el prototipo empieza con los datos de ejemplo de nuevo.

## Qué probar

1. **El menú del sitio.** «Ver el sitio de Coddvisor» y luego «Talento».
2. **Postular sin tener cuenta.** Elija un aviso y «Postular». Entre con
   «Continuar con Google» (simulado: elija la cuenta de ejemplo u «Otra
   cuenta»). Llene el perfil rápido (el CV es opcional), responda las
   preguntas y envíe. Verá el estado y el plazo.
3. **El tablero del negocio.** «Ver como: Rosa». En la computadora, columnas.
   En el celular, la lista de una columna por vez. Cada persona lleva sus
   toques: ♥ Me interesa, ★ Para la próxima, ✕ Esta vez no y Ver. Va primero
   quien postuló al último, y ninguna ficha se abre sola: abrir una usa una
   lectura del día. Contratar se marca desde ♥ y pide el primer día (paso 29).
   Responder no se deshace, porque le llega a la persona.
4. **Conversar.** Al marcar ♥ se abre el chat. Escriba «debe pagar el
   uniforme por Yape» y vea la alerta en los dos lados.
5. **Publicar un aviso.** Como negocio nuevo, entre con Google («Otra cuenta»)
   y verifique su negocio (paso 13). Publique en tres pasos. Escriba «buena presencia» en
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
    - **Con RUC.** Abra «RUC de prueba del prototipo»: `10456789124` es un
      RUC 10 activo y habido: se verifica al momento y no muestra ningún
      nombre, porque el padrón no guarda los de las personas.
      `20605117342` está de baja y `20604998213` no habido, y ninguno
      publica. Un RUC 20 activo y habido se verifica al momento. Solo pasa a
      revisión si el cargo es de apoyo.
    - **Sin RUC.** Nombre del dueño, celular y dirección del local: queda en revisión y
      no puede publicar. El botón «Prototipo: el equipo aprueba la revisión»
      hace de equipo. Después puede registrar su RUC.
    En los dos, escriba el celular del negocio (también sirve pegarlo con
    +51) y toque «Confirmar por WhatsApp»: aparece el mensaje ya escrito que
    abriría su WhatsApp. Toque «Prototipo: enviar el mensaje» y el celular
    queda confirmado, o «Prototipo: llega desde otro número» para ver el
    error, que queda fijo en la caja. «Abrir WhatsApp otra vez» usa el mismo
    código. Con «No tengo WhatsApp» llega un SMS: el código sale en pantalla
    y vale 5 minutos. Si tampoco llega, «Que me llame una persona del equipo»
    deja el negocio en revisión hasta esa llamada (el botón «Prototipo: el
    equipo aprueba la revisión» hace la llamada). El correo de contacto viene
    de su cuenta de Google y no se confirma. Al publicar su primer aviso, su
    página dice que el equipo lo lee ese día, hasta que toque «Prototipo: el
    equipo leyó el aviso». Sin RUC, el primer aviso no sale: espera en el
    panel, nadie más lo ve y no se puede publicar otro mientras tanto.
    «Prototipo: el equipo lo revisó» lo publica con el local de ese día, y
    «Retirarlo para corregirlo» lo devuelve al borrador. Como Martín (sin RUC), «Ya
    tengo RUC» trae su celular ya confirmado y no lo pide otra vez. Como
    Rosa, «Cambiar el celular o el correo de contacto» confirma el número
    nuevo de la misma forma; sus avisos siguen publicados mientras tanto.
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
    Es la fase 1 de [talento-valoracion.md](../../arquitectura/talento/propuestas/talento-valoracion.md):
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
    una situación (ver `arquitectura/talento/propuestas/talento-planes-y-pagos.md`):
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
    `arquitectura/talento/propuestas/talento-cargos-y-busqueda.md`.
    - **Escribir y que prediga.** En la portada escriba «caj»: salen puestos
      (Caja, Cajero de banco...) con su área; vacío, salen los 10 más pedidos y
      sus últimas búsquedas. Lo mismo al elegir sus trabajos en «Mi perfil» y,
      como negocio, al elegir el puesto en «Publicar».
    - **Si el puesto no está** (como negocio, en «Publicar»): escriba «Afinador
      de pianos» y elija «Sumar»; se arma con la plantilla del área, queda para
      su negocio y entra a la cola de sugerencias.
    - **Dónde.** Vacío, ofrece donde hay avisos; escriba «miraf» y salen los
      cuatro Miraflores del país, cada uno con su provincia y su departamento.
      «Toda la provincia de Lima» abarca todos sus distritos. Se guarda el código
      de ubigeo, no el nombre. El perfil y el aviso siguen eligiendo entre los 16
      distritos de ejemplo.
    - **Los más pedidos** salen de los avisos publicados en los últimos 90 días
      (con 2 o más de un puesto); si hay pocos, se completan con la lista de
      arranque. En «Mi negocio», una nota para el equipo lista los puestos que más
      se publican con la plantilla general de su área.
    - **Filtros:** fecha de publicación, categoría, lugar de trabajo
      (presencial, híbrido, remoto), experiencia, cerca de usted (desde el
      distrito elegido o el de su perfil), salario al mes, horario, tipo de
      contrato y RUC.
    - **Como Carlos:** el corazón guarda un aviso («Guardados»); el botón de
      compartir copia el enlace; «Mis postulaciones» trae sus cuatro cifras;
      «Mi cuenta» tiene correo, contraseña (la de Google), país
      (deshabilitado), apariencia claro/oscuro/dispositivo, contacto, aviso
      legal y eliminar cuenta (la empresa conserva la postulación sin su nombre).
    Los cargos nuevos (unos 370) usan la plantilla de su área: la lista no se
    contó contra la demanda real.

21. **Postular con criterio (cupos, foco y ficha).** Como Carlos, «Mis
    postulaciones» dice «Le quedan 6 postulaciones» de 12 abiertas. Abra un
    aviso y «Postular»: arriba, «Conozca a…» trae el RUC, los sellos, la
    historia, un día de trabajo y lo que ofrece además de la ley. Abajo, «Así
    lo verá el negocio» muestra el foco («Al postular tenía 7 abiertas: 4 de
    …») antes de enviar. Una pregunta se puede responder «Prefiero contarlo en
    la entrevista». Un aviso con «Todavía le espera» no gasta cupo. Retirar
    una postulación pide el motivo y devuelve el cupo. Como Elena, abra a un
    postulante: ve el foco y, la primera vez, una nota que lo explica.
22. **Los tres toques, la pausa y el descarte anticipado.** Como Rosa, toque
    ✕ en una tarjeta: pide el motivo, uno por requisito, y la persona lo lee
    con avisos parecidos. Toque ★ en otra: como esa persona (Julio con Carlos
    en «Ayudante de ferretería») acepte entrar a la lista de reserva; al
    volver a publicar el puesto, se le invita sola y no le gasta cupo. Como
    Carlos, «Postular» en «Ayudante de cocina para la cena» muestra la pausa
    por un requisito que faltó, con «Ya lo tengo»; «Lo que le está frenando»
    lo resume en «Mis postulaciones». En la pollería (Martín) Carlos lee
    «Este negocio no recibe postulaciones suyas hasta el…»: no vino a una
    entrevista. Como Martín, «No volver a recibir a esta persona» solo sale
    después de un trato real, con tope al año. Un ♥ sin decidir en 5 días se
    cierra solo (avance 5 días).
23. **La cita.** Como Rosa, abra a Carlos e «Invitar a entrevista»: ofrezca
    un día, un rango y cada cuántos minutos. Como Carlos, en esa postulación
    elija la hora (las que ya tomó otra persona no salen), pida un ajuste si
    quiere y confirme su celular con el SMS simulado (el código es 1234). Lea
    «El negocio reservó este tiempo para usted». Avance 2 días: «Hoy es su
    entrevista. ¿Va?» con «Confirmo» o «No podré», y su código de llegada.
    Como Rosa, responda el ajuste y anote la llegada con ese código. Ana
    (citada el mismo día) no llega: al día siguiente Rosa marca «No llegó y
    no avisó». La primera vez solo es un aviso; la persona puede pedir
    revisión en 48 horas o decir que algo no le dio confianza, que nunca
    cuenta y el negocio no ve.
24. **Compromisos y Sellos Talento.** Como Carlos, en la portada cada
    tarjeta muestra los íconos de los sellos ganados; la ficha al postular
    los explica en dos filas, «Empresa responsable» y «Cumple con su gente»,
    con su hecho y su base, la línea de la ley y «Sus derechos». Un negocio
    sin sellos dice «Nuevo en Talento» y lo que «Se comprometió a». Como
    Elena, en el panel abra «Compromisos y sellos»: firme un compromiso y vea
    su avance privado («Van 0 de 2 personas»). A Rosa se le retiró «Respondo
    en 10 días» por una postulación que dejó vencer.
25. **Habilidades, «Para usted» y Mi gente.** Como Carlos, «Mi perfil» trae
    «Lo que confirmaron de usted»: el minimarket confirmó dos habilidades y un
    compañero, dónde trabajaron juntos; pida a otro compañero y confírmelo con
    el botón del prototipo. «Para usted», en «Mis postulaciones», dice por qué
    sale cada aviso. Ahí mismo, acepte entrar a «Mi gente» del minimarket.
    Como Francisco, «Llamar a mi gente» sin publicar; como Carlos, responda
    «Sí puedo». Como Rosa, abra a una persona contratada: confirme hasta 3
    habilidades y «Guardar en Mi gente».

### Su próximo paso, con pruebas (6-dic-2026)

El diseño está en `arquitectura/talento/propuestas/talento-su-proximo-paso.md`. Abra el
prototipo con el ancho de un celular (375 px), pulse «Empezar de cero» y elija
«Ver como: Carlos». Si el navegador guardó los archivos viejos, recargue sin
caché: la memoria del prototipo pasó a la versión 10.

26. **El inicio y la tarjeta.** Arriba está «¿Qué busca hoy?». «Mi primer
    trabajo» pone primero los avisos que aceptan sin experiencia y dice por
    qué; tocarla otra vez vuelve al orden de siempre. Cada tarjeta trae tres
    cosas: el pago (con «▲ S/ … más que su trabajo anterior (solo usted lo
    ve)» si Carlos dio permiso), el puesto, sin decir qué negocio está detrás, y el próximo
    paso: «Aquí 2 personas pasaron a maestro panadero este año» en la
    panadería, o la mejor señal comprobada del negocio. Abajo está la barra:
    Avisos, Mis postulaciones y Mi camino.
27. **El aviso en seis bloques.** Abra el aviso de la panadería: fotos del
    local, y en orden «Su próximo paso aquí» (la escalera con sueldos y lo que
    tardaron), «Cuándo le responden», «Lo que se lleva a casa» (con el
    descuento de pensión), «Cómo trata a su gente», «Su día aquí» y «Qué le
    piden» («Ya lo tengo» sube el «Ya tiene n de m»). «Quiero postular» es el
    único botón ámbar y queda fijo sobre la barra. Un negocio sin planilla en
    Coddvisor lo dice, y no inventa nada.
28. **El seguimiento.** En «Mis postulaciones», cada una dice en una línea lo
    que sigue («Lo que sigue: le responde. A más tardar el …»). Ábrala: el
    camino tiene cinco hitos (Enviada, El negocio la vio, Le responde,
    Entrevista, Primer día) con su fecha o su plazo, y debajo «Toda postulación
    recibe respuesta». Un cierre va en tono neutro: «Esta vez no quedó en …».
    En la computadora, la tarjeta de la lista trae el camino entero.
29. **El primer día.** «Ver como: Rosa», abra a Carlos en el aviso de la
    panadería y pulse «Contratar». El diálogo trae el día (en 3 días), la
    hora, por quién preguntar y qué llevar, desde la planilla del negocio;
    sume «Zapatos cerrados» y confirme. Vuelva a «Ver como: Carlos» y abra esa
    postulación: arriba está «Usted quedó en Panadería Trigo Dorado.» con su
    primer día. Es el único momento de celebración. Con «+5 días», ya pasado
    el primer día, se recoge en una línea.
30. **Mi camino.** Como Carlos, toque «Mi camino» en la barra. «Hoy» dice
    Almacén y su sueldo anterior (solo con su permiso); «Lo que otros lograron
    en un año», Cajero con el promedio de tres casos comprobados. «Lo que le
    acerca» trae cursos que no cuestan nada, cómo va su perfil, dicho
    como «Ya completó n de m» y «Lo que le pidieron, y cómo conseguirlo», que
    salió de «Mis postulaciones». «Lo que ya probó» junta sus trabajos, lo que
    confirmaron de él y sus entrevistas. No hay sellos de persona.

### Primer día y semana, Entrega 1 (6-dic-2026)

El diseño está en `arquitectura/talento/propuestas/talento-primer-dia-y-semana.md`. La
memoria del prototipo pasó a la versión 11: lo que ya tenía guardado se
conserva y los trabajos de antes quedan como «llegó». En el panel de arriba
hay dos selectores nuevos. «Caso de primer día» siembra un caso desde cero y
cambia «Ver como». «Momento» mueve el reloj respecto del primer día del caso:
víspera a las 18:00, la mañana a las 07:00, la hora de inicio, la hora más la
gracia y «tarde». La hora sale junto a «Hoy». Con «+1 día» el reloj sigue
corriendo. Un «no» o una falta nunca va en rojo.

31. **q14: lo acordado, sin confirmar.** Carlos ve «Lo que quedamos con
    Panadería Trigo Dorado»: día, hora, dirección con referencia, por quién
    preguntar, qué llevar, horario de la semana, sueldo y fecha del primer
    pago. Pulse «Algo no es como hablamos», elija «El horario» y envíelo con
    su nombre (o «Sin mi nombre», que solo cuenta en el sello cuando 3
    personas dicen lo mismo). Como Rosa, en la ficha de Carlos sale lo que no
    calza y «Corregir lo acordado»: el mismo diálogo del primer día, ya
    lleno. Al guardarlo, Carlos lo vuelve a confirmar.
32. **q15: la víspera.** Carlos ve «Mañana es su primer día…» con
    [Confirmo que voy] y [No podré ir]; la campana trae el recordatorio. Con
    «Momento: La mañana, 07:00», el recordatorio cambia a lo que tiene que
    llevar y quién le acompaña.
33. **q16: la persona marcó y el negocio responde.** Rosa ve «Carlos Mendoza
    marcó que llegó el 6 de diciembre a las 8:55 a. m. ¿Lo confirma?» con [Sí, llegó],
    [Llegó más tarde] y [No llegó]. «Sí, llegó» deja el primer día cumplido y
    pide el alta en planilla. Si responde «No llegó», quedan las dos
    versiones: Carlos ve «Usted y Panadería Trigo Dorado lo anotaron
    distinto», que no cuenta como falta en su cifra, y no le sale «Yo sí
    fui», porque él ya marcó.
34. **q17: no llegó y no avisó.** Ya pasó la hora de inicio más 2 horas.
    Rosa ve «¿Llegó Carlos Mendoza?». Con «No llegó», salen hasta 3 personas
    que pueden empezar pronto: primero las de «★ Para la próxima», después la
    lista de reserva y Mi gente. «Ofrecerle el puesto» no contrata: le envía
    a esa persona la oferta con el primer día de mañana, y ella la acepta con
    un toque hasta la hora de ese primer día (vea como «Diego» para
    aceptarla). Mientras espera, no se ofrece a nadie más; si no acepta o no
    responde, se puede ofrecer a otra. Si el negocio marcó primero, Carlos
    puede responder «Yo sí fui» o «Llegué y no me recibieron» dentro de 48
    horas: queda su versión junto a la del negocio, sin cambiar la marca del
    negocio. A las 48 horas, o cuando la otra persona acepta, el puesto de
    Carlos se cierra como «No llegó a empezar», que no se ve en su perfil.
35. **q18: avisó con 2 días.** Rosa ve que Carlos no podrá ir, con «Proponer
    otro día» y «Ver quiénes». Avisar con tiempo no le resta a Carlos.
36. **q19: no la recibieron.** Es la hora de inicio más la gracia. Carlos
    tiene [Ya llegué] y «Llegué y no me recibieron». La segunda cuenta del
    lado del negocio y le muestra otros avisos del mismo oficio, primero los
    de su distrito. El negocio puede responder dentro de 48 horas con «Sí, le
    recibimos» (manda su respuesta y queda la versión de Carlos) o «Proponer
    otro día». Sin respuesta, el puesto se cierra como «No llegó a empezar» y
    la falta le sigue contando al negocio.
37. **q20: la persona marcó y el negocio no responde.** Carlos marcó [Ya
    llegué] a las 8:55 a. m. y ve hasta cuándo puede responder el negocio.
    Pulse «+1 día» dos veces: a las 48 horas queda «Primer día cumplido…
    quedó como que llegó». Callar es estar de acuerdo. Si nadie marca nada,
    vale como llegó a los 30 días. Después sale la pregunta del día 1: «¿Le
    recibieron como se acordó?», con su nombre o sin él.

En «Mi camino», «Sus primeros días» muestra solo los de Carlos, con la nota
de que solo él y el negocio que le contrató los ven. Un periodo de prueba
cerrado hasta 7 días después de un aviso con nombre aparece en el espejo del
negocio. Un trabajo de menos de 7 días se cuenta en días, no en «1 semanas».

### Las pruebas que suben de nivel (propuesta del 10-dic-2026)

La propuesta
[talento-verificacion-gratuita.md](../../arquitectura/talento/propuestas/talento-verificacion-gratuita.md)
suma pruebas gratuitas encima de los cuatro filtros. Decidido el 10-dic-2026: la
firma con DNI electrónico es opcional, y sin RUC hacen falta dos señales, al
menos una del equipo. La Ficha RUC fue obligatoria, con un mes de plazo, del 10
al 11-dic-2026; desde el 11-dic-2026 vuelve a ser opcional, sin plazo ni avisos
pausados, y lo que pide de seguridad queda en RNF-SEG-07. Con
`obligatoria: true` en `datos.js` vuelve el plazo, por si se retoma la ronda
R14. Los datos usan la clave `v15`: quien abrió antes el prototipo empieza de
nuevo.

38. **La Ficha RUC.** «Ver como: Rosa». En «Mi negocio», «Verificación del
    negocio» le ofrece «Sume la Ficha RUC de SUNAT», gratis y opcional, con
    los pasos y una dirección de correo de un solo uso. El inicio no se la
    exige. «Prototipo: llegó la Ficha de otro
    RUC» no cambia nada. «Prototipo: llegó la Ficha firmada» cambia la
    insignia a «Ficha RUC enviada desde SUNAT», y la suma a «Qué revisó
    Coddvisor» con su fecha.
39. **La firma con DNI electrónico.** Después de la Ficha aparece «¿Tiene DNI
    electrónico? Confirme quién publica», con la declaración y su código.
    «La firma es de otra persona» se rechaza y no guarda el DNI. «Subí la
    declaración firmada» cambia la insignia a «Firmó con DNI electrónico».
    La Ferretería El Tornillo Feliz ya viene con las dos pruebas, y el
    Minimarket Don Pancho con la Ficha: mire sus avisos.
40. **Las señales sin RUC.** Un negocio sin RUC en revisión ve «Para que lo
    revisemos, sume 2 señales»: un pago de S/ 1 por Yape o Plin, una foto del
    local tomada en el momento, una llamada al teléfono de Google Maps y una
    videollamada. Hasta tener dos, y al menos una del equipo (la llamada o la
    videollamada), el equipo no lo aprueba en su cola: con el pago y la foto
    solos, dice que falta la señal del equipo. La foto
    se toma con la cámara y no se guarda. Para verlo, entre con otra cuenta
    de Google, elija «Todavía no tiene RUC» y verifique.
41. **Las frases del robo de identidad.** Un mensaje que pide «foto del DNI»,
    «selfie» o «clave SOL» levanta la alerta de estafa, igual que uno que
    pide plata.
42. **Sin plazo.** «Empezar de cero», «Ver como: Rosa» y pulse «+5 días»
    seis veces. Su aviso sigue abierto y Rosa publica sin la Ficha: desde el
    11-dic-2026 no hay plazo ni avisos pausados. Con `obligatoria: true`, el
    aviso pasaba a «Pausado» al día 25 y volvía con la Ficha.
43. **Un cargo de apoyo con la Ficha.** Entre como un negocio nuevo con RUC
    y elija un cargo de apoyo (por ejemplo, «Administrador»): queda en
    revisión, esperando que el equipo confirme con el titular. Mi negocio le
    ofrece «Publique sin esperar la llamada». Con «Prototipo: llegó la Ficha
    firmada», queda verificado y puede publicar.
44. **El panel del equipo.** «Ver como: Lucía (equipo de Coddvisor)». Abre
    «Cifras», por día, semana o mes: las visitas de ejemplo y,
    sacadas de los datos, las postulaciones, cuántas recibieron respuesta
    dentro de los 10 días, los negocios verificados y los avisos abiertos y
    pausados. Lo más visto va por tipo de página, nunca por aviso. «Negocios» lista cada negocio con su Ficha
    RUC: si llegó, si espera revisión o si no la envió. Desde el 11-dic-2026
    no hay plazo: no salen los días que quedan, y «Avisos pausados» cuenta
    los pausados por cualquier razón.
45. **La Ficha que no se revisa sola.** Restaurante Sabores del Norte trae
    una Ficha reenviada que espera al equipo: está en «La cola». «No
    aceptarla» abre la lista de motivos, como la maqueta. Después,
    en «Negocios», dice el motivo. Como Rosa, en
    «Mi negocio», «Prototipo: llegó reenviada y no se revisa sola» la deja
    en revisión. Como Diego, «Aceptar la
    Ficha» le pone la insignia y saca el caso de la cola.
46. **Los roles.** Como Marta, solo hay «Cifras»: la cola dice que no está en
    su rol. Como Diego, no hay «Quién lo ve». Como Lucía, «Quién lo ve»
    muestra al equipo, qué ve cada rol y lo que leyó y decidió cada uno, sin
    forma de cambiar la lista: la cambia un administrador del repositorio.
47. **Lo que antes eran botones del equipo.** Aprobar a un negocio sin RUC
    (con las señales que hace el equipo), confirmar un celular, aprobar un
    cambio de local, leer o publicar un primer aviso y confirmar un cierre en
    disputa se hacen ahora en «La cola». Del lado del negocio queda una nota
    que dice que lo resuelve el equipo.

## Lo nuevo de la ronda del 30-nov-2026

Para probarlo, empiece con «Empezar de cero»:

- **Postular sin salir del aviso.** Como Carlos, abra «Ayudante de ferretería, medio tiempo»
  y toque «Quiero postular». Se abre un panel encima del aviso con lo que verá el negocio.
  Desde la etapa 2b del rediseño ya no hay «Postular en un toque»: siempre se abre el panel.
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
`public/fluido.css` del sitio (Coddvisor/web): cabecera con sombra al bajar, el menú
de la cuenta que baja al abrirse, entrada de cada pantalla, aparición de lo que
está más abajo, cifras que cuentan, botones que se levantan y chips que dan un
salto. La barra de lectura se quitó el 7-dic-2026: la cabecera ya lleva la franja de
siete tonos fija debajo. Todo el movimiento vive dentro de `prefers-reduced-motion: no-preference`
y solo anima `transform`, `opacity` y `translate`, para que corra bien en un
Android de gama baja. Si se quitan esos dos archivos (y sus dos líneas en
`index.html`), el prototipo se ve como antes. Para probar sin movimiento, active
«Reducir movimiento» en el sistema.

El diseño a seguir es la maqueta del rediseño, `prototipos/talento-rediseno/`, y llega a
producción por etapas (la 1, el marco, desde el 7-dic-2026):

- **La cabecera** es una franja cobalto de una sola fila con la franja de siete tonos debajo. Lleva
  la firma de Talento (`marca/LEEME.md`, regla 4): el logotipo entero, una línea fina y «Talento»;
  en un celular (menos de 48rem), el gato y «Coddvisor Talento» en texto. Encima va la línea
  «Servicio privado de Coddvisor. No es del Estado.», que se va al bajar. Desde 60rem lleva el menú de cada lado; a
  la derecha, la campana, «Publicar» para el negocio o «Entrar» para quien no entró, y la inicial
  de la cuenta, que abre su menú (Mi perfil o Mi negocio, Mi cuenta, Salir).
- **La barra de abajo**, por debajo de 60rem, en el mismo ancho en que el menú sale de la cabecera:
  ningún ancho se queda sin uno de los dos. Quien no entró ve Avisos, Negocios y Entrar; quien
  busca trabajo, Avisos, Postulaciones, Mi camino y Guardados. Cuatro como máximo: «Postulaciones»
  no entra en un quinto de un celular de 360 px. El negocio tendrá la suya con sus pantallas (etapa 3).
- **El pie** dice que Talento es parte de Coddvisor y lleva la
  privacidad y el libro de reclamaciones a la vista.

Los textos y destinos del marco están en `datos.js` (`marco` y `pie`).

**La vitrina** (etapa 2a) es la portada y la lista de avisos, idénticas a la maqueta: la banda con el
buscador y sus tres cifras, «¿Qué busca hoy?», los tipos de trabajo, «Más filtros» en un panel,
«Ordenar por», la tarjeta del aviso y el aviso elegido al lado. Sus estilos están en `vitrina.css`.
Entre dos marcas va la copia de las reglas de la maqueta, que escribe
`sistema/herramientas/vitrina-de-talento.mjs` (se corre desde `sistema/` y no se edita a mano);
después, lo poco que solo producción necesita. Todo lleva `.vitrina` delante, para no tocar las
pantallas que todavía no se rehacen, y las reglas generales de `estilo.css` (títulos, enlaces,
campos, etiquetas) llevan `:where(:not(.vitrina *))` para no entrar en ella. Si cambia la maqueta,
se vuelve a copiar: la prueba `vitrina-de-talento.test.mjs` falla mientras la copia esté vieja. Los
textos de la vitrina están en `datos.js` (`vitrina` y `queBusca`).

Producción todavía usa ámbar fuera de la regla de la marca en algunas pantallas. Cada etapa lo quita
de las pantallas que rehace. La lista, con la etapa de cada uno, está en
`sistema/herramientas/ambar-de-talento.test.mjs`: la prueba falla si aparece ámbar en otro lugar.

Lo que falta del rediseño, etapa por etapa, y la receta para seguir en otra sesión están en
`rediseno-que-falta.md`. Para comparar una pantalla de producción con la de la maqueta (capturas lado
a lado, estilos calculados y las reglas viejas que todavía entran en la vitrina) está
`sistema/herramientas/comparar-talento.mjs`.

## Qué es simulado

- Entrar con Google, el WhatsApp que confirma el celular y el SMS de respaldo.
- El correo de avisos: se muestra cómo sería, no se envía.
- La consulta a SUNAT: el prototipo usa un padrón de prueba con RUC
  inventados (`padronDePrueba` en `datos.js`), sin nombres de personas. Un RUC con forma válida que no
  está en él se toma como activo y habido. El sistema real usa el padrón
  reducido de SUNAT.
- Lo que decide el equipo de Coddvisor (la revisión de los negocios sin RUC,
  la llamada y la videollamada, el celular, el cambio de local, el primer
  aviso, un cierre en disputa y la Ficha que no se revisó sola) se hace en su
  panel, `#/equipo/cola`. «Ver como» da por hechos Google y el código de su
  app, que el producto pide (RF-TAL-06).
- Las visitas del panel del equipo son de ejemplo: el prototipo no cuenta
  visitas. En el producto las cuenta Talento (RF-TAL-24).
- Las pruebas que suben de nivel: la Ficha RUC que llega por correo, la firma
  con DNI electrónico y el pago por Yape o Plin las hace un botón. La foto del local se elige, pero no se lee ni se guarda.
- La otra parte de cada valoración (Don Pancho y Bruno no tienen cuenta: un botón
  valora por ellos).
- Los mapas (son un dibujo; el mapa real se abre en Google Maps) y el servidor que decide qué ve cada
  quien (aquí lo hace el navegador: el prototipo muestra la experiencia, no la
  seguridad).
- El CV: se guarda en el navegador solo si pesa poco.
- El SMS que confirma el celular en la primera cita (el código es 1234), la
  confirmación del compañero (la hace un botón) y las respuestas de quienes
  no tienen cuenta en la lista de reserva y en «Mi gente».
- Los hechos de antes del prototipo que dan los sellos (avisos cerrados,
  citas y lo que confirmó la gente de cada negocio) vienen de los datos de
  ejemplo.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `index.html` | La página. |
| `datos.js` | Lo que puede variar: los planes con sus derechos y precios de ejemplo, los medios de pago y los comprobantes, la publicación suelta, los tipos de trabajador y sus reglas, los estudios, el sueldo mínimo con su norma, oficios y sus plantillas, distritos, plazos, topes, frases que se revisan y mensajes automáticos. En el módulo real serán catálogos con vigencia y el catálogo de textos. |
| `cargos.js` | El catálogo de cargos por área, los 10 más pedidos, los filtros de búsqueda, los contratos y la apariencia. |
| `ubigeo.js` | Los 25 departamentos, 196 provincias y 1 874 distritos del Perú con su código de ubigeo (INEI, copia de 2016: faltan los distritos nuevos). |
| `almacen.js` | El estado, los datos de ejemplo y las reglas que corren solas (vencer avisos, cerrar lo no respondido, la cifra de respuesta y el resumen de opiniones). |
| `app.js` | Las pantallas y lo que hace cada botón. |
| `gato-error.js` | El gato de la página que no existe: persigue un ovillo, se duerme y se va detrás de una luciérnaga. Es la escena de la página de error del sitio; la maqueta carga este mismo archivo. Con «reducir movimiento», duerme quieto. |
| `ritmo.css` | El ritmo de color del sitio: la página se queda clara y alterna franjas oscuras (barra de prueba, cabecera, pie, plan recomendado) con otras claras y de hielo. Se carga al final y solo afina; con `data-tema="claro"` en `<html>` no sigue el modo oscuro del teléfono, igual que el sitio. |
| `estilo.css` | El aspecto, con las medidas y los colores de la marca. |
| `vitrina.css` | La portada y la lista de avisos con el diseño de la maqueta: la copia de sus reglas y lo que solo producción necesita (vea «La vitrina», arriba). |
| `empaquetar.py` | Arma la carpeta y el zip para subir a Cloudflare, con la página de error (`404.html`). |
| `wrangler.jsonc` | Lo que lee Cloudflare para publicar `dist/` en el Worker `coddvisor-talento` («Publicarlo»). |

Para el prototipo, los textos de las pantallas están en `app.js`. En el módulo
real salen del catálogo de textos (EX-19).
