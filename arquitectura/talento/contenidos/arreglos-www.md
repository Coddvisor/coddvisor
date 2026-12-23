---
codigo: TAL-W-01
titulo: "Lista de trabajo para www.coddvisor.com: diez arreglos, un hallazgo aparte y la sección /talento/"
descripcion: "Pedido para el repositorio Coddvisor/web: lo que www tiene hoy, diez arreglos con su archivo, su costo y su prueba, la decisión pendiente sobre el cierre de los 25 artículos y la sección /talento/ que alojará las guías."
publico: equipo
destino: "Coddvisor/web (otro repositorio). Aquí solo se escribe el pedido; no se toca el sitio."
estado: borrador
revision: "La fundadora decide el hallazgo aparte (sección 3). La ubicación de /talento/ (sección 4) se decidió el 16-dic-2026. Quien administra Coddvisor/web revisa los arreglos antes de abrir solicitudes."
redactado: 2026-12-15
medido: 2026-12-15
cierto_hasta: "Los conteos valen hasta que se una el próximo cambio al sitio. Revíselos de nuevo antes del 15-ene-2027, porque las guías salen desde enero de 2027 y el sitio se publica varias veces por semana."
datos: []
datos_nota: "Este documento no escribe ninguna cifra de ley. Donde habla del sueldo mínimo o de un subsidio, lo hace solo para decir qué página cambiar, sin repetir el valor. Si al hacer los arreglos se escribe una cifra de ley, va como [valor]{dato=clave} y se declara en la lista «datos» de la guía que la usa."
fuentes:
  - titulo: "Lectura del repositorio Coddvisor/web, rama main, empujada el 15-dic-2026: artículos, páginas, plantillas, datos, pie, mapa del sitio, robots.txt y configuración"
    url: "no aplica (repositorio de trabajo)"
    fecha_norma: "no aplica"
    fecha_lectura: 2026-12-15
  - titulo: "Sitio publicado: sitemap.xml, robots.txt, seis páginas de muestra (portada, blog, herramientas y tres guías), las redirecciones del dominio sin www y de http, y la portada de talento.coddvisor.com"
    url: https://www.coddvisor.com/sitemap.xml
    fecha_norma: "no aplica"
    fecha_lectura: 2026-12-15
  - titulo: "Documentación de Google sobre datos estructurados y resultados enriquecidos"
    url: "no se leyó hoy [POR CONFIRMAR]"
    fecha_norma: "[POR CONFIRMAR]"
    fecha_lectura: "no leída"
---

# Lista de trabajo para www.coddvisor.com

**Qué es esto.** Es el pedido para quien trabaja en el repositorio del sitio, `Coddvisor/web`. Dice qué hay hoy, qué cambiar primero, qué decidir antes de seguir y cómo se comprueba cada cosa. Se midió el 15-dic-2026.

**Puesto al día el 22-dic-2026 (R38).** Tres cosas de este pedido ya no son así, y se corrigen donde aparecen:

- La bandera de Talento vive en `src/datos/talento.ts` de `Coddvisor/web` (`talento = { abierto: false, href: 'https://talento.coddvisor.com/' }`), no en `src/datos/navegacion.ts`. Sigue apagada.
- Las herramientas para quien busca trabajo viven en `/herramientas/<nombre>/`, no en `/talento/herramientas/`, y se quedan ahí: ya están en el mapa del sitio y mudarlas costaría la posición ganada.
- Las seis herramientas de quien busca trabajo (CV sin cuenta, mensaje para pedir trabajo, revise una oferta, prepare su entrevista, aviso a un familiar y compare dos ofertas) y «Arme su aviso» están publicadas y responden 200. `/talento/` y `/talento/guias/` de www todavía responden 404.

El orden de lo que sigue, del lado de www y del lado de Talento, está en el plan de tráfico que aprobó la fundadora el 22-dic-2026 (fase 0). La parte de Talento es la ronda R38, `../rondas/r38-puentes-con-www/`.

**Cómo leerla.** La sección 1 es el estado. La 2 son los diez arreglos, en el orden en que conviene hacerlos. La 3 es un hallazgo que no es de posicionamiento sino de coherencia, y pide una decisión de la fundadora. La 4 propone la sección `/talento/`. La 5 dice lo que no se pudo comprobar. La última, «Para quien revisa», junta lo que depende de una decisión o de una norma.

Siglas de este documento. **SEO** es la forma en que un sitio aparece en los resultados de Google. **Mapa del sitio** (`sitemap.xml`) es la lista de direcciones que se le entrega a Google. **Datos estructurados** (se escriben en un formato llamado JSON-LD) son etiquetas invisibles que le explican a Google qué es cada página: un artículo, una calculadora, un aviso de trabajo. **Dirección principal** (`canonical`) es la dirección que se declara como la oficial de una página. **Search Console** es la herramienta de Google que dice qué búsquedas traen visitas al sitio. **Vista previa** es la tarjeta que aparece al compartir un enlace por WhatsApp o Facebook.

---

## 1. Estado real de www hoy (medido el 15-dic-2026)

### Los números

| Dato | Lo que había en la propuesta anterior | Lo que hay el 15-dic-2026 |
|---|---|---|
| Artículos | 22 | **25**, en `src/articulos/` y en el mapa del sitio. Los tres nuevos: `boleta-con-dni` y `campana-escolar` (14-dic) y `calendario-de-ventas-2027` (13-dic) |
| Herramientas en el menú | 7 | **8**, en `src/datos/herramientas.ts` (alimentan el menú, el pie y la página `/herramientas/`) |
| Herramientas con página indexada | no se contaban | **9**: las 8 del menú más `hoja-de-fiado`, que está en el mapa del sitio y la enlazan tres artículos, pero **no** está en esa lista (ver arreglo 8). Hay una décima, `inventario-por-talla-y-color`, marcada `noindex` (fuera de Google y del mapa) |
| Artículos de contratación y planilla | 9 | **11** en el tema «Planilla y beneficios», más 4 calculadoras del mismo tema (gratificación, vacaciones, CTS y costo real de un integrante) |
| Enlaces a Talento | ninguno | **Cero**, confirmado. Lo único que dice «Talento» en todo el repositorio es la línea 103 de `src/datos/navegacion.ts` (`{ texto: 'Talento', enDesarrollo: true }`), que el pie dibuja como texto gris «En desarrollo», sin enlace |
| Datos estructurados | ninguno | **Cero**. No hay un solo `application/ld+json` ni `schema.org` en el repositorio, y la guía publicada de `/blog/medio-tiempo/` tampoco los trae |
| Páginas en el mapa del sitio | sin dato | **44**: 25 artículos, 9 herramientas y 10 páginas fijas (`/`, `/blog/`, `/herramientas/`, `/como-funciona/`, `/constitucion/`, `/libro-de-reclamaciones/`, `/manifiesto/`, `/nosotros/`, `/privacidad/`, `/rubros/ropa-y-calzado/`) |

CTS significa compensación por tiempo de servicio, un beneficio laboral. Se nombra aquí solo para identificar una calculadora del sitio.

Peso del contenido: unas 43 mil palabras en los 25 artículos. El más corto tiene 759; el más largo, 4,320; la mediana ronda las 1,300.

### Lo que está bien (conviene no romperlo)

| Punto | Estado |
|---|---|
| Mapa del sitio | Se arma solo al publicar (`src/pages/sitemap.xml.ts`), deja fuera lo `noindex` y no inventa fechas. Una prueba (`pruebas/mapa-del-sitio.test.mjs`) lo compara con las páginas |
| `robots.txt` | Correcto: permite todo, cierra `/equipo/` y `/pregunta/`, y declara el mapa |
| Dirección principal | Está en toda página (salvo la de error), completa y con barra final, y coincide con el mapa |
| Redirecciones | `coddvisor.com`, `http://coddvisor.com` y `http://www.coddvisor.com` responden con redirección permanente (301) a `https://www.coddvisor.com/` |
| Idioma | `<html lang="es-PE">` y `og:locale es_PE` |
| Un solo título principal (`h1`) por página | Lo cuida `pruebas/un-solo-titulo.test.mjs` |
| Vista previa al compartir | Existen título, descripción, dirección y nombre del sitio, e imagen de 1200 por 630 con texto alternativo |
| Peso y velocidad | Una guía pesa 51 a 57 KB sin comprimir y 14 a 16 KB comprimida. Fuente propia con precarga. Sin imágenes en los artículos. Sin etiquetas de terceros: solo un contador propio, sin cookies |
| Accesibilidad básica | Enlace «Ir al contenido», índice como navegación con etiqueta, tablas que se recorren con teclado, pruebas de contraste, respeto a «reducir movimiento» |
| Confianza | Cada guía cita su norma con enlace y lleva la fecha en que se verificó. Es la mayor fortaleza del sitio |
| Fechas de fin | Las páginas con `vence` muestran solas el aviso de «terminó» (`src/datos/vence.ts`, `public/vence.js`). Hoy son cuatro: `subsidio-microempresas` (fin escrito en su encabezado: 31-dic-2026), `campana-escolar` (30-abr-2027), `calendario-de-ventas-2027` y `feriado-trabajado` (1-ene-2028) |

### Lo que falta o está flojo

| Hallazgo | Prueba | Gravedad |
|---|---|---|
| **T1. Cero datos estructurados.** Faltan `Article`, `BreadcrumbList`, `Organization`, `WebSite` y, en las calculadoras, `WebApplication`. Los artículos ya tienen el dato listo: título, resumen, fechas y fuentes | `grep -rn "ld+json\|schema.org" src public` sin resultados | Alta |
| **T2. Todas las páginas se declaran de tipo `website`** (`og:type`), también los artículos. No hay `article:published_time` ni `article:modified_time`, y todas comparten la misma imagen de vista previa | `src/layouts/Base.astro`, línea 59 | Media |
| **T3. Títulos largos.** `src/pages/blog/[slug].astro` (línea 67) suma « \| Coddvisor» (12 caracteres) a cada título. Con eso, 22 de 25 artículos pasan de 60 caracteres y 11 pasan de 70. Los peores: `seguro-vida-ley` (96), `t-registro` (91), `calendario-de-ventas-2027` (81). De las 10 páginas de herramienta, 8 pasan de 60. Los 60 son una regla de uso común, **no** una regla de Google: el corte real es por ancho en píxeles | Cálculo sobre el código; la pestaña publicada de `medio-tiempo` mide 71 | Media |
| **T4. Descripciones largas.** Se usa el resumen del artículo como descripción. Seis pasan de 160 caracteres: `campana-escolar` 197, `seguro-vida-ley` 197, `calendario-de-ventas-2027` 174, `t-registro` 174, `boleta-con-dni` 168 y `anotar-ventas` 167. Seis herramientas también (163 a 170) | Cálculo sobre el código | Baja |
| **T5. Enlaces internos desiguales.** Siete artículos **nunca salen** en «Siga leyendo» (`sueldo-minimo`, `t-registro`, `liquidacion`, `remype`, `sueldos-billetera`, `bonos-movilidad`, `subsidio-microempresas`), porque la selección siempre elige los mismos tres de «Planilla y beneficios». Ocho no reciben **ningún** enlace escrito a mano desde otro artículo ni herramienta (`declarar-en-cero`, `vender-mas-cliente`, `sueldo-minimo`, `medio-tiempo`, `subsidio-microempresas`, `seguro-vida-ley`, `horas-extra`, `campana-escolar`). **`sueldo-minimo` está en los dos grupos**, y es la consulta del lado del negocio que más se busca según `talento-alcance.md`: solo la alcanzan el índice del blog y el mapa | Simulación de `[slug].astro`, líneas 51 a 65, y análisis de los enlaces del cuerpo | Alta |
| **T6. Ninguna ruta hacia Talento**, y el pie lo anuncia sin enlace | `src/datos/navegacion.ts`, líneas 67 y 103 | Alta para el plan |
| **T7. `hoja-de-fiado` fuera de las listas** (menú, pie, índice y portada). Además, el índice de herramientas dice «y más» donde hoy hay ocho, y anuncia como «en preparación» una calculadora de liquidación que existe como artículo | `src/datos/herramientas.ts` (8 entradas) frente al mapa (9 herramientas); `src/pages/herramientas/index.astro`, líneas 12 y 31 | Media |
| **T8. Caché corto** para archivos que no cambian: se sirven con vigencia de 4 horas y revalidación. No existe `public/_headers` | Lectura de los encabezados de `/estilos.css` y de la fuente | Baja |
| **T9. Sin feed de noticias y sin autor o revisor visible.** Todo está firmado por «Equipo Coddvisor» y el sitio solo dice «Revísela con su contador». Sube de peso cuando Talento pida confianza | `src/pages`, sin feed ni autores | Baja hoy |
| **T10. Medición.** En el repositorio no hay etiqueta de verificación de Search Console (podría estar por DNS: no se ve desde aquí). El contador propio cuenta visitas por origen, no búsquedas | Búsqueda de `google-site-verification` sin resultados | Alta si no está hecho |
| **T11. El cierre de los 25 artículos** | Ver sección 3 | Decisión de la fundadora |

### Lo que cubre el contenido de contratación y lo que no

Cubierto para quien tiene un negocio: sueldo mínimo, medio tiempo, horas extra, feriado trabajado, T-Registro (el registro de cada persona en planilla ante la SUNAT), Seguro Vida Ley, REMYPE (el registro de la micro y pequeña empresa), liquidación, bonos y movilidad, subsidio a microempresas, pago de sueldos por billetera digital, y las cuatro calculadoras laborales.

**No hay ninguna página** sobre: cómo escribir un aviso de trabajo, cómo contratar a la primera persona, qué preguntar en una entrevista, periodo de prueba, practicantes, contrato de trabajo, planilla o recibo por honorarios, certificado de trabajo, carta de renuncia, reglamento interno y seguridad en el trabajo, faltas y descuentos, descansos médicos y licencias, despido. Todo el lado de quien busca trabajo (CV, entrevista, ofertas falsas, carnet de sanidad, pedir trabajo por WhatsApp) tampoco tiene una sola página en www.

---

## 2. Los diez arreglos, en el orden en que conviene hacerlos

**Reglas para todos.** Cada arreglo es una solicitud de revisión en `Coddvisor/web`, con `npm run verificar` allá. Las pruebas que ya existen (`pruebas/textos.test.mjs`, `pruebas/mapa-del-sitio.test.mjs`, `pruebas/paginas-interiores.test.mjs`) pueden pedir actualización. **Las horas son estimaciones a ojo**, no mediciones. En total son entre 17 y 21 horas.

**Un aviso sobre el orden.** Los arreglos 2, 4, 5, 6 y 7 tocan el mismo archivo, `src/pages/blog/[slug].astro`. Si se hacen en paralelo chocan. Hágalos uno por vez, uniendo cada solicitud antes de empezar la siguiente.

**Antes de empezar (no es uno de los diez).** Un administrador confirma que `www.coddvisor.com` esté dado de alta en Search Console como propiedad de dominio y que el mapa esté enviado. Si no lo está, se da de alta ese mismo día. Después se anotan las impresiones y los clics de las seis páginas que se van a mover (`sueldo-minimo`, `medio-tiempo`, `t-registro`, `seguro-vida-ley`, `liquidacion`, `costo-real-de-un-integrante`). Sin esa cifra de partida, en marzo nadie podrá decir qué subió. Hoy no existe esa cifra.

### Arreglo 1. Sueldo mínimo: un título que no caduque y enlaces que lleguen

- **Archivos.** `src/articulos/sueldo-minimo.md` (título y resumen) y los cinco que la enlazarían: `gratificacion` (herramienta), `cts` (herramienta), `horas-extra.md`, `medio-tiempo.md` y `calendario-de-ventas-2027.md`. Además, un enlace desde la portada del blog.
- **Qué cambia.** Hoy el título lleva escrita la cifra vigente del sueldo mínimo, y quedará viejo el día que salga el aumento que el equipo espera para el primer semestre de 2027 [POR CONFIRMAR con el decreto publicado]. El título debe sobrevivir al cambio, por ejemplo «Sueldo mínimo: cuánto es hoy y qué cambia cuando suba». La cifra del cuerpo se escribe como dato (`{dato=...}`), en un solo lugar. Los enlaces entrantes pasan de cero a entre cuatro y seis.
- **Costo.** 1 hora.
- **Por qué primero.** Es la búsqueda más fuerte del lado del dueño y hoy ningún texto del sitio la enlaza. Tiene fecha de caducidad conocida.
- **Cómo se comprueba.** (a) Que cada uno de los cinco archivos, abierto en el sitio armado, tenga el enlace a `/blog/sueldo-minimo/`. (b) Que ninguna cifra de ley quede escrita a mano en el título. (c) Que `pruebas/textos.test.mjs` y `pruebas/mapa-del-sitio.test.mjs` pasen. (d) Dos semanas después, comparar las impresiones de esa página en Search Console con la cifra de partida.

### Arreglo 2. Títulos cortos

- **Archivos.** `src/pages/blog/[slug].astro`, línea 67 (`titulo={a.titulo + ' | Coddvisor'}`), y el campo `titulo:` de seis artículos: `seguro-vida-ley` (96 caracteres con la marca), `t-registro` (91), `calendario-de-ventas-2027` (81), `feriado-trabajado` (78), `fiado` (75) y `campana-escolar` (75).
- **Qué cambia.** El sufijo « | Coddvisor» se agrega solo si el título completo cabe en unos 60 caracteres. Los seis títulos se acortan. Propuestas: «¿Es obligatorio el Seguro Vida Ley en una microempresa?» y «T-Registro: cómo registrar a una persona en planilla el primer día».
- **Costo.** 1 hora.
- **Cómo se comprueba.** Una prueba nueva (en `pruebas/paginas-interiores.test.mjs` o junto a ella) que recorra los 25 artículos y falle si algún título armado pasa del límite acordado, con la lista de excepciones a la vista. Los títulos de la pestaña, vistos en el sitio armado, se comparan antes y después.

### Arreglo 3. Enlace «Coddvisor Talento» en el pie, detrás de una bandera

- **Archivo.** `src/datos/navegacion.ts`: la línea 103 (`{ texto: 'Talento', enDesarrollo: true }`) y el comentario de la línea 67. La bandera de la sección 4.4 vive en `src/datos/talento.ts` (corrección del 22-dic-2026).
- **Qué cambia.** Con la bandera apagada (`abierto: false`), el pie sigue diciendo «En desarrollo», sin enlace. Con la bandera prendida, dice «Coddvisor Talento» y enlaza. El menú sumará el mismo enlace el día que haya a dónde ir. Es la primera señal para Google de que www y Talento son del mismo dueño.
- **Costo.** 30 minutos.
- **Cómo se comprueba.** Dos pruebas: con la bandera apagada, el HTML del pie no contiene un enlace a Talento; con la bandera prendida, lo contiene y apunta al valor de `href`. Se prueba prendiéndola en la prueba, nunca en el archivo de datos.

### Arreglo 4. Invitación a Talento lista y apagada

- **Archivos.** Nuevo `src/components/InvitacionTalento.astro`; la bandera en `src/datos/talento.ts` (corrección del 22-dic-2026: este pedido decía `src/datos/navegacion.ts`); se pinta desde `src/pages/blog/[slug].astro` cuando `a.categoria === 'Planilla y beneficios'`, y desde las cuatro páginas de calculadoras laborales de `src/pages/herramientas/`.
- **Qué cambia.** Un solo componente, con un solo texto, en los 11 artículos de «Planilla y beneficios» y en las 4 calculadoras laborales. Texto propuesto: «¿Necesita gente para su negocio? Publique su aviso en Coddvisor Talento.» El enlace lleva la marca `?de=articulo` para medir de dónde vino la visita. La propuesta anterior pedía la invitación en solo seis páginas; conviene sumar `horas-extra`, `feriado-trabajado`, `bonos-movilidad` y `remype`, que también las lee quien está por contratar.
- **Por qué apagada.** Una invitación a un aviso que todavía no se puede publicar gasta la confianza que la guía acaba de ganar. Se prende el día que Talento abra del todo, sin lista de invitados, con una sola solicitud de una línea.
- **Costo.** 3 horas.
- **Depende de algo fuera de este repositorio.** Antes de prender, confirmar que `articulo` esté en el catálogo `empleo.origen_de_visita` de Talento. Hoy no está: lo agrega la ronda R38, junto con `herramienta`, `sitio` y `compartido` (`../rondas/r38-puentes-con-www/`, solicitud 1). Ese cambio es del repositorio del sistema.
- **Cómo se comprueba.** Con la bandera apagada, ninguna de las 15 páginas contiene el recuadro. Con la bandera prendida (en la prueba), las 15 lo contienen, el texto sale de un único lugar y el enlace termina en `?de=articulo`. Ninguna otra página lo contiene.

### Arreglo 5. Datos estructurados en los artículos

- **Archivos.** `src/layouts/Base.astro` (una propiedad nueva, por ejemplo `datosEstructurados`, que se escribe en `<head>`) y `src/pages/blog/[slug].astro` (arma el objeto con título, resumen, fecha de publicación y fecha de verificación del artículo).
- **Qué cambia.** Cada artículo lleva `Article` (con `datePublished` igual a la fecha publicada, `dateModified` igual a la fecha verificada, `author` y `publisher` como `Organization`) y `BreadcrumbList` (Inicio, Blog, tema, artículo). La portada lleva `Organization` y `WebSite`. Se hace una vez, en la plantilla: los 25 artículos ganan a la vez, sin tocar texto. Las calculadoras llevan `WebApplication` con precio cero (se puede sumar después, en la misma plantilla).
- **Costo.** 3 a 4 horas.
- **Cómo se comprueba.** Una prueba nueva que lea el JSON de cada artículo armado, verifique que se pueda leer y que cada valor coincida con lo visible en la página (título, fechas, ruta de migas). Después, la prueba de resultados enriquecidos de Google sobre tres páginas de muestra [POR CONFIRMAR: no se usó hoy]. Un valor copiado a mano en dos lugares no pasa la prueba.
- **Qué no esperar.** Es posible que Google ya no muestre recuadros de preguntas frecuentes ni de «cómo hacer» para un sitio como este. Eso se sabe de lectura general y **no se confirmó hoy** en la documentación de Google [POR CONFIRMAR]. Los tipos de esta lista (`Article`, `BreadcrumbList`, `Organization`, `WebSite`) no dependen de ese recuadro. No se pide `FAQPage` ni `HowTo` en este arreglo.

### Arreglo 6. Vista previa y fecha de los artículos

- **Archivos.** `src/layouts/Base.astro` (línea 59: nueva propiedad `tipo`) y `src/pages/blog/[slug].astro`.
- **Qué cambia.** Los artículos se declaran `article` en lugar de `website`, con `article:published_time` y `article:modified_time` tomados de las mismas fechas del arreglo 5. A mediano plazo, una imagen de vista previa por tema en vez de una sola para todo el sitio (esto último no entra en las 1 hora).
- **Costo.** 1 hora. Se hace en la misma solicitud que el arreglo 5.
- **Cómo se comprueba.** Que el HTML armado de un artículo traiga `og:type` igual a `article` y las dos fechas, que coincidan con el encabezado del `.md`, y que la portada siga diciendo `website`. Después, pegar un enlace en WhatsApp y mirar la tarjeta [esto último se hace a mano; ver sección 5].

### Arreglo 7. «Siga leyendo» que reparta mejor

- **Archivo.** `src/pages/blog/[slug].astro`, líneas 51 a 65 (la selección `siga`).
- **Qué cambia.** Hoy se toma lo más nuevo del mismo tema, y siempre salen los mismos tres. Se elige primero el mismo subtema, después el mismo tema, y se rota o se puntúa para que las siete piezas que nunca salen (`sueldo-minimo`, `t-registro`, `liquidacion`, `remype`, `sueldos-billetera`, `bonos-movilidad`, `subsidio-microempresas`) aparezcan. Hoy `feriado-trabajado`, `horas-extra` y `medio-tiempo` salen en 10 artículos cada una.
- **Costo.** 2 horas.
- **Cómo se comprueba.** Una prueba que arme los 25 y falle si algún artículo no recibe al menos un enlace en el «Siga leyendo» de otro, y si alguno sale en más de la mitad. Se agregan además enlaces a mano para los ocho artículos que no reciben ninguno (lista en T5): al menos uno cada uno, desde otra pieza del mismo tema.

### Arreglo 8. `hoja-de-fiado` a la lista y un índice que diga la verdad

- **Archivos.** `src/datos/herramientas.ts` (nueva entrada) y `src/pages/herramientas/index.astro` (líneas 12 y 31).
- **Qué cambia.** La hoja de fiado entra en la lista de herramientas, con su guía corta o con una exención escrita a la vista. Al entrar, sale sola en el menú, el pie, el blog y la portada. La descripción del índice deja de decir «cierre de caja y más» y pasa a decir cuántas hay (el número sale de la lista, no se escribe a mano). El texto «estamos preparando la calculadora de liquidación» se cambia o se quita: lo que existe hoy es el artículo `liquidacion`.
- **Costo.** 1 a 2 horas.
- **Cómo se comprueba.** `pruebas/mapa-del-sitio.test.mjs` sigue pasando. Una prueba nueva compara las herramientas indexadas del mapa con las de `herramientas.ts` y falla si difieren, salvo las marcadas `noindex`. Se abre `/herramientas/`, el menú y el pie y se cuentan las entradas.

### Arreglo 9. Caché largo para lo que no cambia

- **Archivo.** Nuevo `public/_headers`, en el formato que lee el servicio donde se publica el sitio.
- **Qué cambia.** Los archivos de `/fuentes/*` y los CSS y JS que ya llevan `?v=` reciben una vigencia de un año, sin revalidar. La segunda visita se vuelve casi instantánea. Es lo único medible de «velocidad» que se puede ganar sin tocar el diseño.
- **Costo.** 30 minutos.
- **Cómo se comprueba.** Pedir los encabezados de tres archivos (la fuente, el CSS y el JS) y ver la vigencia nueva. Pedir los de una página HTML y ver que **no** cambió. Cambiar el CSS en una rama de prueba y comprobar que el HTML apunta a un `?v=` distinto.

### Arreglo 10. Preguntas frecuentes en los 9 artículos que no las tienen

- **Archivos.** `src/articulos/anotar-ventas.md`, `boleta-o-factura.md`, `cuanto-gana.md`, `declarar-en-cero.md`, `inventario-talla-color.md`, `lista-clientes.md`, `poner-precio.md`, `vender-mas-cliente.md` y `ventas-cliente.md`.
- **Qué cambia.** Cada uno gana una sección «Preguntas frecuentes» (hoy la tienen 16 de 25), con las dudas que ya llegan por las preguntas de la comunidad (`preguntas.js` y `pregunta.astro`). Es contenido, no código. Las preguntas ayudan a responder búsquedas largas («¿puedo...?», «¿cuánto...?»). No se sabe cuánto traen: no se midió.
- **Costo.** 4 a 6 horas.
- **Cómo se comprueba.** Que los nueve archivos tengan la sección, con entre tres y cinco preguntas visibles. Si una respuesta cita una cifra o una norma, que lleve su dato, su fuente y la fecha de verificación como el resto del sitio (`pruebas/fuentes.test.mjs`). Que el cierre del artículo no cambie por este arreglo (eso se decide en la sección 3).

### Resumen del orden

| N.º | Arreglo | Archivo principal | Horas | Con otro |
|---|---|---|---|---|
| 1 | Sueldo mínimo | `src/articulos/sueldo-minimo.md` y 5 más | 1 | |
| 2 | Títulos cortos | `[slug].astro`, línea 67, y 6 artículos | 1 | |
| 3 | Enlace en el pie, apagado | `navegacion.ts`, línea 103 | 0,5 | |
| 4 | Invitación apagada | `InvitacionTalento.astro` (nuevo) | 3 | |
| 5 | Datos estructurados | `Base.astro` y `[slug].astro` | 3 a 4 | con el 6 |
| 6 | Vista previa y fecha | `Base.astro`, línea 59 | 1 | con el 5 |
| 7 | «Siga leyendo» | `[slug].astro`, líneas 51 a 65 | 2 | |
| 8 | `hoja-de-fiado` e índice | `herramientas.ts` e `index.astro` | 1 a 2 | |
| 9 | Caché largo | `public/_headers` (nuevo) | 0,5 | |
| 10 | Preguntas frecuentes | 9 artículos | 4 a 6 | |

Los cuatro primeros caben en un día y dejan a www listo para el día en que Talento abra.

---

## 3. HALLAZGO APARTE: los 25 artículos venden un sistema que no se está desarrollando

> **Qué pasa.** Los 25 artículos terminan con una frase sobre el **sistema de gestión** de Coddvisor («registra la asistencia, calcula la planilla...») y con el botón ámbar **«Quiero probarlo»**, que lleva a `/#contacto`. El 14-dic-2026 el equipo indicó que el sistema **no se desarrollará por ahora** (`talento-alcance.md`). Una persona que lee un artículo y pulsa el botón está pidiendo probar algo que no existe.

**Esto no es un fallo de SEO. Es un fallo de coherencia con lo que el sitio promete.** No se puede afirmar desde aquí si el texto es hoy una promesa falsa o una descripción de lo que el sistema hará más adelante. Lo que sí se puede decir es que mientras la decisión del 14-dic siga en pie, el cierre invita a algo que no está disponible, y que cada visita nueva lo repite. Decide la fundadora.

**Dónde está.** En el campo `cierre:` del encabezado de cada artículo de `src/articulos/`. Son 25 textos escritos a mano. **No se sabe** qué pasa con los mensajes que llegan por `/#contacto` desde esos botones, ni cuántos han llegado [POR CONFIRMAR con quien atiende ese formulario].

### Tres formas de arreglarlo

**Forma A. Cierre sin sistema, por bandera.**
Se quitan la frase del sistema y el botón «Quiero probarlo». En su lugar, cada artículo cierra con enlaces a las herramientas y a los artículos relacionados, que ya existen. Y el cierre sale de **un solo componente** gobernado por una bandera `sistema.disponible = false`, no de 25 textos sueltos. El día que haya sistema, se prende la bandera y vuelven la frase y el botón.
- **Se gana:** se deja de ofrecer lo que no existe, hoy. No se recoge ningún dato personal nuevo. Se cumple la regla de «un solo lugar» (si se cambia el cierre, se cambia una vez). Es compatible con el arreglo 4: la invitación a Talento se suma a ese mismo cierre cuando Talento abra.
- **Se paga:** se pierde el canal que hoy recoge interesados en el sistema. El cierre queda más flojo en los artículos de ventas y de caja, que no tienen invitación natural a otra cosa. Hay que pasar los 25 textos a un componente (unas 3 a 4 horas, estimación de esta redacción) y actualizar las pruebas de textos.

**Forma B. Cierre «en preparación» con lista de espera.**
Se cambia el verbo: en lugar de «Quiero probarlo», un cierre como «Estamos preparando un sistema de gestión. Si quiere que le avisemos cuando esté, déjenos su contacto.»
- **Se gana:** se mantiene el canal y se mide el interés real. Se dice la verdad.
- **Se paga:** se promete algo sin fecha y se abre una lista con datos personales (un dato nuevo, con su finalidad, su plazo y su revisión de privacidad). Hay que atenderla, y la decisión del 14-dic dice que el sistema no se desarrolla: la lista crece sin que nadie la use. Se arma además un formulario nuevo y su prueba. Costo parecido al de la forma A más lo de la lista [POR CONFIRMAR: no se comprobó que el formulario actual sirva para esto].

**Forma C. Cierre por tema: Talento en lo laboral, herramientas en lo demás.**
En los 11 artículos de «Planilla y beneficios» el cierre es la invitación a Talento (con la bandera de la sección 4.4). En los otros 14 (ventas, caja, precios, fiado, inventario, campaña) cierra con herramientas relacionadas.
- **Se gana:** cada cierre habla de algo que existe o que va a existir pronto, y el texto sirve al lector que ya está en ese tema.
- **Se paga:** mientras Talento no abra, los 11 artículos laborales no tendrían cierre propio y habría que tener el mismo cierre «sin sistema» de la forma A como relleno. Es decir, **la C contiene a la A**: se hace la A primero y la C se suma al prender la bandera. Hay que escribir al menos dos textos de cierre en lugar de uno.

### Recomendación

**Recomendada: la forma A, con el cierre en un solo componente.** Es la única que deja de ofrecer algo que no existe sin pedirle nada nuevo al lector, no crea una lista que nadie va a usar, y se ensancha sola hacia la C el día que Talento abra, porque el arreglo 4 ya prepara esa invitación. La forma B solo se justifica si la fundadora decide que quiere medir interés por el sistema; eso es una decisión de producto, no de este documento.

**Si no responde, se ejecuta la forma A** en una solicitud propia de `Coddvisor/web`, después del arreglo 4, y sin tocar en esa misma solicitud nada del contenido de los artículos.

**SE ROMPE SI** la fundadora decide retomar el sistema pronto (la bandera lo prende de nuevo, sin costo), o si resulta que los botones «Quiero probarlo» hoy traen contactos que se estén atendiendo y valen más de lo que cuesta mantener la promesa (entonces es la B).

---

## 4. La sección /talento/ en www

### 4.1 Qué se decidió y por qué (16-dic-2026)

DECIDÍ: **toda la parte editorial (guías, artículos y herramientas, para quien busca trabajo y para quien contrata) vive en www.coddvisor.com, dentro de `Coddvisor/web`, y se queda ahí.** Para quien contrata: en `/blog/` y `/herramientas/`, que ya existen. Para quien busca trabajo: una sección propia, `/talento/`. Talento (`talento.coddvisor.com`) conserva lo que cambia a diario: avisos, listas por oficio y distrito, y fichas de negocio.

DESCARTÉ: **poner las guías dentro de la aplicación de Talento**, porque hoy no hay forma de publicarlas (el flujo de publicación de la web real no existe todavía), llevarían `noindex` hasta abrir y se perdería el pico de enero, y obligarían a quien escribe a pasar por el ciclo completo del repositorio del sistema. **Un tercer sitio solo para guías**, porque reparte la autoridad en tres y es una contratación que solo un administrador puede pedir. **Servir las guías de www bajo la dirección de Talento**, porque suma código a una puerta que otra ronda va a reescribir y arriesga contenido duplicado. **«Salen primero en www y después pasan a Talento»**, porque obliga a mudar 14 guías cuando ya habrán ganado posición: es pagar una mudanza que se puede no tener.

SE ROMPE SI: **el equipo decide que Talento será una marca con otro público y otro dominio.** Ese día las guías se mudan con una sola regla de redirección de `/talento/*` al destino nuevo. Por eso las direcciones **no llevan ni el host ni la fecha**. Se rompe también si una página futura de Talento por oficio y distrito sale con el mismo título y la misma intención que una guía («cuánto gana quien trabaja en tal oficio»): dos direcciones se disputan la misma búsqueda y ninguna gana.

### 4.2 Mapa de páginas

En **www.coddvisor.com** (estáticas, todas en el mapa del sitio):

```
/talento/                                  portada: «Para quien busca trabajo» y «Para su negocio»
/talento/guias/                            índice por tema
/talento/guias/<tema>/                     una guía
/herramientas/cv-sin-cuenta/               herramienta arriba, guía abajo (como ya hace www)
/herramientas/revise-una-oferta/           y las demás de quien busca trabajo, en /herramientas/
/blog/<tema>/                              artículos para quien contrata (tema nuevo «Contratar»)
/herramientas/arme-su-aviso/               herramienta para quien contrata
```

En **talento.coddvisor.com** (no es editorial y **no es parte de este pedido**; lo construye la ronda de apertura):

```
/                                          portada, con título, descripción y vista previa propios
/aviso/<palabras>-<código>                 cada aviso
/<ciudad>/<distrito>/<oficio>/             lista por lugar y oficio, cuando haya avisos suficientes
/negocio/<nombre>                          ficha pública
/sitemap.xml  y  /robots.txt               solo cuando se quite el noindex
```

(Corrección del 22-dic-2026: este mapa ponía las herramientas en `/talento/herramientas/`. Se quedan en `/herramientas/`, donde se publicaron y ya están en el mapa del sitio; no hay índice `/talento/herramientas/`.)

Reglas de dirección: en minúsculas, sin acentos, sin fechas, sin host. El identificador de cada guía **nunca cambia**. Con barra final y dirección principal propia, como ya trabaja www.

Las guías que ya están escritas en `arquitectura/talento/contenidos/guias/` (trece) y `negocios/` (una) son el primer contenido de esta sección. Cada una trae su ruta propia en el encabezado.

**Una consulta, una dirección.** Tres páginas que ya existen en www cubren búsquedas que el plan de Talento también querría atender. Escribir otra página sobre lo mismo las haría competir entre sí:

| Pieza propuesta | Ya existe | Qué hacer |
|---|---|---|
| Cuánto es lo mínimo por día o por hora | `sueldo-minimo` y `medio-tiempo` | No una página nueva: ampliar `sueldo-minimo` con la sección «por día y por hora» y enlazar desde `medio-tiempo` |
| Medio tiempo: cuántas horas son y qué le toca (para quien trabaja) | `medio-tiempo` (para quien contrata) | Mismo tema por los dos lados. O un solo `/blog/medio-tiempo/` con dos entradas, o una guía de `/talento/` con otro ángulo que enlace a la anterior. Nunca dos iguales |
| Cuando deja un trabajo: liquidación y vacaciones | `liquidacion` y la calculadora de vacaciones | Igual: un solo lugar fuerte, con la parte «qué le toca a usted» |

Para que esto no dependa de la memoria de nadie, se pide **un archivo de datos de consultas**: la frase que se busca, la página que la tiene y el tipo de intención. Una prueba falla si una frase tiene dos páginas.

### 4.3 Datos estructurados por tipo

Todo se escribe en un solo sitio, la plantilla `Base.astro`. Todo valor sale del mismo dato que pinta la página, nunca de un texto copiado en dos lugares.

| Dónde | Tipo | Qué lleva | Observación |
|---|---|---|---|
| Todas las páginas de www | `Organization` y `WebSite` | Nombre, dirección, logo | Una vez, en la plantilla |
| Toda página con ruta | `BreadcrumbList` | Inicio, Talento, Guías, la guía | Sale de la ruta |
| Guía o artículo | `Article` | Título, descripción, fecha de publicación, fecha de verificación como fecha de cambio, autor y editor (Coddvisor), imagen y página principal | Las fechas ya existen en el encabezado; el dato estructurado y el mapa dicen lo mismo |
| Calculadora o herramienta | `WebApplication` | Nombre, descripción, precio cero | Para las cuatro calculadoras laborales y el resto |
| Guía con preguntas visibles | `FAQPage` | Solo las preguntas que están escritas y visibles en la página | Solo claridad; no se espera recuadro [POR CONFIRMAR en la documentación de Google] |
| Guía con pasos reales | `HowTo` | Pasos que ya están en el texto | Prioridad baja; el beneficio es incierto [POR CONFIRMAR] |
| **Aviso real en Talento** | **`JobPosting`** | Los campos ya decididos en `talento-postular-con-criterio-y-sellos.md` (nunca la calle ni el RUC; confidencial si el nombre público está vacío; fecha de vencimiento; baja al cerrar el aviso) | **Solo en Talento y solo para avisos reales.** **Nunca** en una guía ni en un aviso de ejemplo, ni en «Arme su aviso»: sería publicar un puesto que no existe y Google puede sancionarlo |

RUC es el número de contribuyente de la SUNAT, que identifica a un negocio.

### 4.4 La bandera que prende o apaga las invitaciones

**Dónde vive.** Una constante en `src/datos/talento.ts` (corrección del 22-dic-2026: este pedido decía `src/datos/navegacion.ts`; el sitio la puso en su propio archivo):

```
talento = { abierto: false, href: <dirección de Talento> }
```

**Qué mueve.** Una sola bandera gobierna tres cosas, y ninguna más:

1. El enlace «Coddvisor Talento» del pie y del menú (arreglo 3).
2. El recuadro de invitación de los 11 artículos laborales y las 4 calculadoras (arreglo 4).
3. Los botones «Publique su aviso» y «Postule» de la portada `/talento/` y de las guías.

**Qué pasa con la bandera apagada** (es el estado de hoy y de los primeros días de enero): las guías se leen completas y se indexan. Ninguna invita a un lugar al que todavía no se puede entrar. La portada `/talento/` dice con claridad que el servicio está en preparación y no pide ningún dato.

**Qué pasa con la bandera prendida.** Los tres puntos aparecen a la vez. Se prende con una solicitud de una línea.

**Condiciones para prenderla (las confirma un administrador, no quien programa):** que Talento esté abierto del todo, sin lista de invitados; que las marcas `herramienta`, `articulo`, `sitio` y `compartido` estén en `empleo.origen_de_visita` de la base real (si no, las visitas llegan como «Otro sitio»; R38, solicitud 1); que la vuelta después de entrar esté en producción (al aviso, R30, #671; a «Publicar un aviso», R38, solicitud 2); que el recuadro de confianza esté en todas las guías.

**Si Talento no responde.** www es estático y solo enlaza, así que no se cae: el botón llevaría a una página que no abre. Se degrada así: apagar la bandera quita todos los enlaces y todos los recuadros en una solicitud, y las guías siguen funcionando. No se pierde ningún dato, porque www no guarda nada de quien postula.

### 4.5 Recuadro fijo de las guías para quien busca trabajo

Texto propuesto, el mismo en todas, escrito en un solo lugar:

> Coddvisor Talento es un servicio privado, no del Estado. Quien busca trabajo no paga para postular. Ante cualquier aviso que le pida dinero, fotos de su DNI o datos de otra persona, desconfíe y no responda.

El segundo enunciado compromete a Coddvisor y la fundadora debe confirmarlo antes de publicar [POR CONFIRMAR].

### 4.6 Enlaces internos de la sección

- **Portada `/talento/`** enlaza a todas las guías, y cada guía vuelve con migas de pan visibles.
- **Cada guía**: 1 enlace a la herramienta que la resuelve, 2 o 3 a guías vecinas, 1 a «Cómo reconocer una oferta falsa» (pieza de confianza de toda la sección) y, cuando exista, 1 a Talento.
- **Cada herramienta** enlaza a su guía, y la guía a la herramienta.
- **Artículos para quien contrata**: «Arme su aviso» y, cuando exista, «Publique en Coddvisor Talento».
- **Texto del enlace** descriptivo («Su CV en el celular, paso a paso»), nunca «haga clic aquí».
- **Sin enlaces rotos**: la prueba del mapa ya compara páginas y mapa.

### 4.7 Costo y orden

- **Infraestructura en `Coddvisor/web`: 3 a 4 días** (estimación): colección `src/guias-talento/` y su plantilla, la portada y los dos índices, el mapa del sitio con la colección nueva, los datos estructurados de la sección 4.3 (que son los arreglos 5 y 6), la prueba del archivo de consultas y el recuadro fijo. Cada guía, aparte (medio día a un día de redacción y revisión).
- **Orden**: primero los arreglos 1 a 6; después la infraestructura; después las guías de enero (CV, certificado único laboral, carnet de sanidad, certificado de trabajo, liquidación y primer trabajo en planilla), con la de ofertas falsas como pieza de confianza.
- **Fuera de este pedido, en el repositorio del sistema**: la portada de Talento con título, descripción y vista previa propios (media jornada); el camino que arma la cabecera de cada aviso; el catálogo de orígenes de visita. El `noindex` de Talento no se toca hasta abrir.

---

## 5. Lo que NO se pudo comprobar

- **Posiciones, impresiones, clics y volumen de cualquier palabra.** No hay acceso a Search Console. Las palabras clave de cada artículo son las que su título y sus encabezados parecen atacar, **inferidas** por quien auditó, sin dato que las respalde.
- **Velocidad medida** (Lighthouse y PageSpeed de Google): la cuota de la API estaba agotada (error 429). Solo se midió el peso transferido y los encabezados de caché.
- **Si existen Search Console y un Perfil de Empresa de Google** para www. No hay etiqueta de verificación en el repositorio; podría estar por DNS.
- **Las 44 páginas una por una en vivo.** Se leyó el código que las arma y se probó una muestra de seis. Si el sitio publicado se desvió de `main` hoy, no se vio.
- **El recuento exacto de artículos en el mapa.** Una lectura previa del mismo sitio contó 27 artículos y 17 páginas fijas; el recuento por archivos (25 artículos, 9 herramientas y 10 páginas fijas) da el mismo total de 44 y es el que se usa aquí. Conviene verificarlo contando las rutas del mapa publicado.
- **Las cifras de palabras de las herramientas** son aproximadas: incluyen las etiquetas de la calculadora.
- **Que Google ya no muestre recuadros de preguntas frecuentes ni de «cómo hacer»** para un sitio como este. Es conocimiento general, no se leyó hoy la documentación [POR CONFIRMAR].
- **La vista previa en WhatsApp.** Solo se comprobó el HTML que recibe un visitante con ese nombre, no el rastreador real.
- **Que el catálogo `empleo.origen_de_visita` de Talento no conozca la marca `articulo`.** Lo dice `talento-contenidos.md`; no se revisó el código.
- **Qué pasa con los mensajes de «Quiero probarlo».** No se sabe cuántos llegan ni quién los atiende.
- **Las horas** de cada arreglo son estimaciones a ojo, no mediciones.

---

## Para quien revisa

Este documento no es asesoría legal. Lo que sigue necesita una decisión o una confirmación antes de actuar:

1. **La decisión del cierre (sección 3)** es de la fundadora. Si se elige la forma B, la lista de espera es un dato personal nuevo y necesita su revisión de privacidad y de términos: finalidad, plazo de guardado y cómo se borra.
2. **El aumento del sueldo mínimo** (arreglo 1) se menciona como esperado para el primer semestre de 2027, según lo anotado por el equipo. No se leyó el decreto [POR CONFIRMAR]. Antes de escribir cualquier cifra nueva, léase la norma publicada y escríbase la cifra como dato.
3. **El fin del subsidio a microempresas** que aparece en el encabezado de `subsidio-microempresas` (31-dic-2026) es el valor que ya tiene la página. No se volvió a leer la norma hoy [POR CONFIRMAR]. Tras esa fecha, el aviso de «terminó» sale solo: revise que la página no siga diciendo lo contrario.
4. **El recuadro fijo de la sección 4.5** compromete a Coddvisor («no paga para postular»). La fundadora debe confirmarlo, y un abogado debe leer «servicio privado, no del Estado» y la frase sobre no pedir dinero ni fotos del DNI.
5. **Los datos estructurados de aviso (`JobPosting`)** exigen que el aviso sea real y vigente. Un abogado debe confirmar que publicar el nombre del negocio, o dejarlo confidencial, cumple la norma de protección de datos personales.
6. **La afirmación de que Google ya no muestra ciertos recuadros** no se confirmó. No tome ninguna decisión de costo apoyada en ella.
7. **Los conteos de este documento** (25, 8, 9, 44, cero) son del 15-dic-2026. Antes del 15-ene-2027, vuelva a contarlos: las guías salen desde enero de 2027 y el sitio cambia varias veces por semana.
