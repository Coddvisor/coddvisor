# R38 Puentes con www

Autor: FA
Fecha: 2026-12-22
Cumple: RF-TAL-44, RF-TAL-45, RF-TAL-24, RF-TAL-01, RF-TAL-19

> Aprobó: pendiente. Esta especificación y los cambios de RF-TAL-24, RF-TAL-44
> y RF-TAL-45 se escribieron el 22-dic-2026 y no tienen todavía las iniciales
> de quien aprueba. Las «Dudas» de abajo esperan su respuesta. Cuando la
> tengan, la sesión que las reciba las pasa a «Aclaraciones», escribe la línea
> «Aprobó: XX, AAAA-MM-DD» en la cabecera y quita este párrafo.

## Para qué

La fundadora aprobó el 22-dic-2026 empezar la fase 0 del plan para llevar
tráfico de www.coddvisor.com a Talento sin abrir Talento todavía. La fase 0
ordena www (en `Coddvisor/web`) y arregla los cortes del camino del lado de
Talento. Esta ronda es la parte de Talento: lo que vive en este repositorio.
Nada de esta ronda enlaza desde www a talento.coddvisor.com ni prende la
bandera `talento.abierto` de www, que sigue apagada (decisión 5: ningún
enlace al subdominio antes de abrir, sin lista de espera y sin formulario de
«avíseme»).

Hoy el camino se corta en tres lugares de Talento. El primero ya tiene
dueño y no es de esta ronda:

**Quien postula pierde el aviso al entrar.** Rosa abre sin cuenta el enlace
de un aviso, toca «Quiero postular», entra con Google y cae en su cuenta. Eso
lo arregla la R30 (RF-TAL-08, cambio aprobado por FA el 22-dic-2026): la
entrada recibe el número del aviso, arma ella misma el regreso a la ficha y
abre el panel de postular. Lo construye la solicitud #671, con
`aplicaciones/talento/src/regreso.ts`. Esta ronda no lo toca y reutiliza ese
mismo mecanismo para lo que sigue.

**El dueño que viene a publicar también se pierde.** Don Julio tiene una
pollería y quiere publicar un aviso. Abre «Publicar un aviso» sin sesión, entra
con Google y cae en su cuenta. Si todavía no registró su negocio, lo registra
y vuelve a caer en su cuenta, no en el aviso que venía a publicar.

**Talento no devuelve a nadie a www.** Quien escribe talento.coddvisor.com a
mano ve la lista vacía, «Todavía no hay avisos publicados. Vuelva pronto.», y
ningún enlace. Las herramientas de www que le servirían ahora (armar su CV, su
mensaje, revisar una oferta) no aparecen.

**Y la medición se perdería.** El día que www prenda su bandera, sus enlaces a
Talento llevarán `?de=herramienta`, `?de=articulo`, `?de=sitio` o
`?de=compartido`. El catálogo de orígenes de Talento solo reconoce
`cartel`: todo lo demás se contaría como «Otro sitio», y la primera tanda no
enseñaría qué canal funciona. Esa parte tiene que estar unida antes de prender
la bandera de www.

Con esta ronda, don Julio vuelve a «Publicar un
aviso», pasando por registrar su negocio si le falta; la lista vacía y el pie
devuelven a www; y las visitas desde www se cuentan con su nombre.

Las trece preguntas de la brújula (sección 20):

| N.º | Respuesta |
|---|---|
| 1. Ventaja | La 4, la red: cada aviso que llega a publicarse y cada visita de www que se reconoce ayudan a llenar Talento. Y la 3, la confianza: la línea del pie dice lo que Talento nunca hace |
| 2. Cuánto gana | No aplica: es Talento, no el sistema de gestión |
| 3. Costo en Básico | Ninguno nuevo: son enlaces, un destino más en la vuelta de R30 y cuatro filas de un catálogo |
| 4. Sin que nadie explique | Volver a «Publicar un aviso» no necesita explicación. Se prueba con un dueño sin contexto técnico que entra a publicar sin sesión ni negocio |
| 5. Qué enseña | No aplica |
| 6. Anotar más o menos | No premia nada |
| 7. Qué mide | Nada nuevo por persona. El contador de RF-TAL-24 reconoce cuatro marcas más, por hora y tipo de página, y deja de contar la vuelta de Google como una visita. Los enlaces a www no se miden en Talento: los cuenta www al llegar, con su propio contador |
| 8. Qué ve otro negocio | Nada |
| 9. Cortar una venta | No toca ventas |
| 10. Valores a mano | Ninguno: textos y destinos en el catálogo de textos, las marcas en el catálogo de orígenes, y los destinos a los que se vuelve en un solo lugar del código (`regreso.ts`, de R30), porque son una defensa |
| 11. Bonito y rápido | Componentes del catálogo. Un enlace y una línea no pesan: RF-TAL-27 se vuelve a probar |
| 12. Asusta o promete | La línea de confianza promete algo («nunca le escribe primero por WhatsApp») que Coddvisor tiene que cumplir siempre: ver «Dudas» |
| 13. Trae o retiene | Trae: es el puente del canal de contenidos de www hacia Talento (15.4), y baja una fuga del camino del dueño (15.2), perder «Publicar un aviso» al entrar. La fuga de quien postula la baja R30 |

## Quién lo usa

- Quien busca trabajo, con o sin cuenta: de la lista vacía o del pie, a las
  herramientas y guías de www. Su vuelta al aviso después de entrar es de R30.
- El dueño o el encargado que viene a publicar: vuelve a «Publicar un aviso»
  después de entrar o de registrar su negocio.
- El equipo de Coddvisor: ve en sus cifras de dónde llegan las visitas desde
  www.

## Lo que hace

1. **Volver a publicar.** Sin sesión, «Publicar un aviso» manda a
   `/entrar?para=publicar`. La página de entrar cambia esa marca por el
   regreso a «Publicar un aviso», un destino más de la lista cerrada de
   `regreso.ts` (R30). Si la cuenta no tiene negocio, va a
   `/abrir-negocio?para=publicar` y, al terminar, vuelve a «Publicar un
   aviso». Quien registra un negocio desde su cuenta sigue llegando a su
   cuenta.
2. **Una marca, no una dirección.** La dirección solo lleva la palabra
   `publicar`; el destino lo arma la página. Cualquier otro valor se ignora y
   la persona llega a su cuenta, como hoy. Así no se abre un segundo camino
   que contradiga RF-TAL-08, que prohíbe volver a una dirección que llegó
   escrita en el pedido.
3. **Si Google falla.** Vuelve a `/entrar?para=publicar`: el segundo intento
   lleva al mismo lugar.
4. **«Para negocios».** Su acción lleva a «Publicar un aviso»: con sesión,
   directo; sin sesión, entra con Google y vuelve ahí. Hoy lleva a la cuenta
   (`DESDE_PARA_NEGOCIOS` de `regreso.ts`).
5. **De vuelta a www.** La lista vacía dice «Mientras tanto, arme su CV y su
   mensaje», hacia las herramientas para buscar trabajo de www. El pie de cada
   página suma «Guías para buscar trabajo», hacia la sección de www para quien
   busca trabajo, y la línea de confianza. Los textos y los destinos están en
   el catálogo de textos.
6. **Las marcas de www.** El catálogo de orígenes reconoce `herramienta`,
   `articulo`, `sitio` y `compartido`, cada una con su nombre en las cifras
   del equipo. Una marca desconocida sigue contándose por su dominio.
7. **La vuelta de Google no es una visita.** Al volver de entrar, la página no
   se cuenta: hoy se contaría como una llegada desde los buscadores, porque
   viene de una página de Google. Vale para toda vuelta de entrar, también la
   de R30.

Lo que no hace: volver al aviso después de entrar, abrir el panel de postular
ni cambiar lo que se copia dentro de otra aplicación. Todo eso es de R30
(RF-TAL-08 y RF-TAL-01) y lo construye la #671.

## Lo que cumple

RF-TAL-44 y RF-TAL-45 (nuevos) y el cambio de RF-TAL-24 (las marcas de www y
la vuelta de Google), en `../../RF-TAL.md`. RF-TAL-01 sigue igual (el regreso
solo va al origen de Talento) y se vuelve a probar con el destino nuevo.
RF-TAL-08, la vuelta al aviso, es de R30 (#671) y esta ronda no lo cambia:
solo suma un destino a su misma lista cerrada. RF-TAL-19, porque el pie suma un enlace y una línea en
cada página.

Lo que se decida y sobreviva a la ronda va a `../../propuestas/talento.md`, en
una sección con su fecha.

## Fuera de alcance

- **Todo lo de `Coddvisor/web`.** «Siga con», la página `/talento/` de www,
  la franja «¿Busca trabajo?» de la portada, el ancla `#buscar-trabajo`, las
  marcas `?de=` de sus enlaces, la señal «tocó la invitación» y los datos
  estructurados de www van en solicitudes de ese repositorio. La bandera
  `talento.abierto` (en `src/datos/talento.ts` de ese repositorio) sigue
  apagada.
- **Abrir Talento.** Quitar la lista de invitados, y prender la bandera de
  www, es la fase 1 (R21 y R19).
- **Lo que la fase 1 va a necesitar de Talento**, que no se construye aquí:
  - un `robots.txt` y un `sitemap.xml` reales (hoy esas direcciones devuelven
    la página de la aplicación), con la portada y los avisos vigentes, el día
    que se quite la orden de no mostrar (R21);
  - un título y una descripción propios para la portada (R21);
  - el texto del aviso en el HTML que entrega el Worker y los datos
    estructurados de oferta de empleo (JobPosting) solo en avisos reales,
    nunca en una guía, en «Arme su aviso» ni en un aviso de ejemplo, con los
    campos aprobados en una revisión de privacidad (nunca la calle ni el RUC)
    y quitados al cerrar el aviso (R19).
- **El botón «Compartir» del aviso con `?de=compartido`.** La marca entra al
  catálogo para los enlaces que se comparten desde www; si el botón de Talento
  la usa se decide aparte (ver «Dudas»).
- **Las marcas de la fase 2** (`alianza`, `contador`, `canal_whatsapp`): cada
  una entra en su propia solicitud cuando su canal arranque.
- **Medir postulaciones o avisos por canal.** Pide guardar el canal junto a
  algo de la persona o del negocio, y una revisión de privacidad: fase 2.
- **Volver al aviso después de entrar, abrir el panel de postular y lo que se
  copia dentro de otra aplicación.** Es de R30 (RF-TAL-08), en la #671.
- **Guardar lo que la persona escribió antes de entrar.** Solo se vuelve a la
  página; nada de la persona viaja en la dirección.
- **Search Console:** lo hace la fundadora.

## Terminado cuando

- Un dueño sin sesión ni negocio llega a «Publicar un aviso» después de
  entrar y registrar su negocio.
- Una marca que no es `publicar` lleva a la cuenta.
- La lista vacía y el pie de cada página llevan a www, con textos y destinos
  del catálogo, y la línea de confianza se ve en cada página.
- Las cuatro marcas de www están en el catálogo de orígenes de la base real
  antes de que se prenda la bandera de www, y una visita con cada una se ve
  con su nombre en las cifras del equipo.
- Los casos de RF-TAL-44, RF-TAL-45 y los nuevos de RF-TAL-24 pasan, y los de
  RF-TAL-01, RF-TAL-08 (los de R30), RF-TAL-19 y RF-TAL-27 siguen pasando.
- Un dueño sin contexto técnico llega a publicar su aviso sin ayuda.

## Dudas

Cada duda trae la opción recomendada. El plan y las tareas siguen la
recomendada; si se elige otra, cambia solo lo que dice esa duda.

1. **¿Al volver al aviso se abre solo el panel de postular?** Ya decidido en
   R30 (plan, decisión 4; RF-TAL-08): sí, con `postular=1`, que solo abre el
   panel y nunca envía nada. No es una duda de esta ronda.
2. **¿La línea de confianza dice «Coddvisor Talento nunca le pide dinero ni le
   escribe primero por WhatsApp.»?** Recomendada: sí, así, en el pie de cada
   página. Compromete a Coddvisor: el día que un canal de WhatsApp de la fase 2
   escriba primero (un recordatorio, por ejemplo), la línea cambia antes, en
   la misma solicitud. La otra opción es una línea más corta, «Coddvisor
   Talento nunca le pide dinero para postular.», que promete menos y avisa
   menos contra la estafa más común.
3. **¿Los enlaces de vuelta a www llevan una marca de campaña?** Recomendada:
   sí, una fija para todos (`utm_campaign=talento`), dentro del destino que
   guarda el catálogo. Talento no manda a otros sitios de qué página viene
   (su cabecera de referente es `same-origin`), así que sin la marca www
   contaría esas llegadas como directas. La marca no dice nada de la persona,
   del aviso ni del negocio. La otra opción es no marcar y no saber cuánto
   devuelve Talento a www.
4. **¿Esta ronda espera a la #660 (R12 S4b) y a la #671 (R30)?** La #660 se
   unió el 23-dic-2026: ya no se espera. La solicitud 2 espera a la #671, que
   crea `regreso.ts` y cambia `entrarConGoogle`; construir antes obliga a
   hacerlo dos veces y abriría un segundo camino de vuelta. Solo la migración
   de las marcas no espera: no toca nada de la #671 y tiene que estar antes de
   prender la bandera de www.
5. **¿El botón «Compartir» del aviso de Talento pone `?de=compartido`?**
   Recomendada: no en esta ronda. La marca sirve hoy a lo que www comparte por
   WhatsApp; marcar lo que comparte Talento es otro cambio, con su prueba en
   el Worker de R19, y mezclaría en una cifra dos canales distintos. La otra
   opción lo suma aquí y separa «compartido desde www» de «compartido desde
   Talento» con dos marcas.
6. **¿Qué nombres ven el equipo en sus cifras para las marcas nuevas?**
   Recomendada: «Herramientas de coddvisor.com», «Guías y artículos de
   coddvisor.com», «Portada, menú y pie de coddvisor.com» y «Enlace
   compartido». La otra opción es un solo nombre, «coddvisor.com», que junta
   las tres primeras y pierde la diferencia que la fase 1 quiere medir.

## Aclaraciones

- Lo que se comprobó en el código de `origin/main` antes de escribir (FA,
  2026-12-22, `main` en 0c321299):
  - En `main`, `entrarConGoogle` (`aplicaciones/talento/src/cliente.ts`)
    acepta volver solo a `/cuenta` o a `/invitacion`. Eso ya lo cambia la R30:
    RF-TAL-08 (aprobado por FA el 22-dic-2026) dice que el regreso se arma
    solo con el número de un aviso y nunca con una dirección escrita en el
    pedido, y la #671 (en borrador) lo construye con `regreso.ts`, que da una
    lista cerrada de regresos (`/cuenta`, `/invitacion`,
    `/trabajos/<número>?postular=1`), `/entrar?aviso=<número>` y el regreso
    de «Para negocios» (`DESDE_PARA_NEGOCIOS`, hoy a `/cuenta`). Con un
    aviso, la página de entrar ya no dice que el enlace de otra aplicación no
    lleva al trabajo. (Puesto al día el 23-dic-2026: la primera versión de
    esta ronda no nombraba la R30 ni la #671 y pasaba la dirección de
    regreso en `?volver=`, lo que RF-TAL-08 prohíbe.)
  - «Publicar un aviso» sin sesión lleva a `/entrar`; sin negocio, a la cuenta
    (`negocio.ts`). Registrar el negocio siempre termina en la cuenta
    (`rutas/abrir-negocio.tsx`).
  - El servidor ya frena una vuelta a otro sitio: la librería de cuentas
    revisa el regreso contra los orígenes de confianza (RF-TAL-01).
  - El catálogo `empleo.origen_de_visita` tiene seis orígenes; el único que se
    reconoce por marca es `cartel`. Una marca desconocida cae al dominio y, desde
    www.coddvisor.com, a `otro_sitio`. Desde el 20-dic-2026 (#578, «Cada
    migración dice para qué base es»), las migraciones de Talento van en
    `paquetes/base/migraciones-talento-comunidad/`; la tabla nació en
    `paquetes/base/migraciones/`, que ya no recibe ninguna.
  - La cabecera de referente de Talento es `same-origin`: www no ve que una
    visita llegó desde Talento.
  - La lista vacía y el pie no enlazan a www, salvo el libro de reclamaciones.
- Lo que se comprobó en `Coddvisor/web` y en vivo el 22-dic-2026: la bandera
  vive en `src/datos/talento.ts` y está apagada; las seis herramientas de
  quien busca trabajo y «Arme su aviso» responden 200 en `/herramientas/`;
  `/talento/` y `/talento/guias/` de www responden 404 y se crean en la fase 0
  del lado de www. Los enlaces de vuelta de esta ronda esperan a que existan.
