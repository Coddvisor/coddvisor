# Casos de billeteras, bancos digitales y mensajería: qué se puede reusar en una app de negocio

> **Correcciones.** Las correcciones a esta nota están en [verificacion.md](verificacion.md), que volvió a abrir las fuentes. La nota queda como registro de lo que encontró su línea de investigación y no se reescribió. El 22-dic-2026 solo se tradujeron los encabezados de plantilla y se agregó este aviso.

Notas del 22-dic-2026. La prensa que relata un caso va como [Obs]; lo que afirma una persona experta, como [Opinión]. «(sin verificar)» marca lo que vino de un resumen del buscador porque la página no abrió: el sitio del BCRP y varios medios dieron error 403. Las cifras [Empresa] no tienen auditoría independiente. Todo está parafraseado, salvo una cita.

## 1. El momento de la confirmación y los comprobantes falsos

### Conclusión
La pantalla de «pago hecho» de una billetera está hecha para mostrársela a otra persona. Por eso los estafadores la copian entera, con su animación y su sonido. La defensa que funcionó fue llevar la prueba al lado de quien cobra: aviso propio, código que coincide, parlante.

### Hallazgos citados
- **Qué lleva la pantalla.** La guía de CGAP (centro de estudios de inclusión financiera) pide confirmar cada paso, mostrar todos los datos en una sola pantalla antes de cerrar y dejar un historial claro. Sus comprobantes de prueba traían monto, comisión, fecha y hora. No da cifras de efecto. [Guía] [CGAP, 21 principios, 2016](https://www.slideshare.net/slideshow/smartphones-mobile-money-principles-for-uiux-design-10/66785993)
- **Sonido y vibración.** En Apple Pay, sonido y vibración calzan con la marca de visto de la pantalla. Se descartó un sonido por demasiado alegre y otro por áspero. Dos golpes simples funcionaron mejor que copiar la forma del sonido. [Guía] [Apple, WWDC 2019, sesión 810](https://developer.apple.com/videos/play/wwdc2019/810)
- **Perú, la copia.** El «Yape falso» es una app que imita a la billetera. Según un analista de seguridad, iba por la versión 5 o 6: completa sola el nombre, el monto y la animación del final, lee el QR y manda un SMS. Costaba de S/10 a S/20 y llegó a S/200. Se extendía a Bolivia, Chile y Colombia. [Opinión] [Andina, 24-ago-2024](https://andina.pe/ingles/noticia-como-funciona-yape-falso-descubre-como-evitar-ser-victima-estafas-virtuales-997627.aspx)
- **Perú, los datos.** En 2023 el equipo de redes de Yape recibía hasta 30 reportes diarios de posibles estafas. Los vendedores confiaban en capturas porque muchas apps no avisaban al cobrar. Las empresas no decían si cambiarían la app. [Obs] [Rest of World, 16-feb-2023](https://restofworld.org/2023/fake-receipts-scammers-digital-shoplifting/)
- **Perú, la respuesta (2025).** Yape añadió un código de 3 dígitos: quien paga lo ve en la confirmación y quien cobra, en su aviso y en el detalle del movimiento. Deben coincidir. También rediseñó la confirmación. [Obs] [El Comercio, 1-may-2025](https://elcomercio.pe/economia/peru/yape-lanza-codigo-de-seguridad-para-que-usuarios-puedan-prevenir-yapeos-falsos-i-ultimas-noticia/). La ayuda oficial dice que al negocio le llega un aviso con nombre y monto, y recomienda mirar «Movimientos», «Mostrar saldo» y activar los avisos. [Guía] [Yape, negocios](https://www.yape.com.pe/preguntas-frecuentes/yape-negocios/como-puedo-verificar-que-he-recibido-un-pago-por-yape); [Yape, yapeo falso](https://www.yape.com.pe/preguntas-frecuentes/enviar-y-recibir-yapeos/como-identifico-un-yapeo-falso)
- **Perú, quitar un dato.** En dic-2025 Yape recortó el nombre a tres letras por privacidad. Hubo rechazo: un comerciante usaba un parlante Bluetooth para que el teléfono leyera en voz alta el nombre de cada yapeo. Yape ajustó. [Obs] [Infobae, 19-dic-2025](https://www.infobae.com/peru/2025/12/19/polemico-cambio-en-yape-ya-no-se-puede-ver-el-nombre-de-quienes-envian-o-reciben-yapeos/)
- **Argentina.** Una app falsa reproduce la interfaz y también el sonido de confirmación de Mercado Pago. Una comerciante dijo que le pasó a varios negocios de su zona. [Obs] [Infobae, 8-may-2025](https://www.infobae.com/tecno/2025/05/08/cuidado-con-la-nueva-estafa-que-simula-transferencias-con-mercadopago/)

### Inferencias
- La marca animada sirve de señal para quien opera. No sirve de prueba para un tercero: se copia en meses.
- En Coddvisor, una venta guardada no es un cobro comprobado. Si la pantalla o un sonido dan a entender «llegó la plata», la app hereda el problema del comprobante falso.
- El comprobante que Coddvisor comparta también se podrá falsificar. La defensa conocida es un dato que quien lo recibe comprueba por su lado (un código o un enlace), no un adorno.

### Vacíos
- Ninguna billetera ni banco publica la duración, el patrón de vibración ni el volumen de su pantalla de éxito. Busqué en blogs de diseño e ingeniería de Yape, Paytm, PhonePe, Google Pay, Mercado Pago y Nubank. Nada publicado choca con el tope de 1,5 s para un hito.
- No hay cifras oficiales de yapeos falsos. No pude confirmar que la animación de Yape sean serpentinas (vino de un resumen).

## 2. Avisos sonoros de cobro en el comercio

### Conclusión
El aviso sonoro sirve porque la comerciante no mira el teléfono y porque la prueba deja de depender del cliente. En la India pasó de cero a más de 20 millones de comercios en cinco años. En el Perú el aviso es el sonido de la billetera en el propio teléfono. Contras: alquiler, un aparato por proveedor, dependencia y audio que también se falsifica.

### Hallazgos citados
Un parlante de pagos (soundbox) es una cajita con chip de datos que dice en voz alta el monto de cada cobro por QR.

| Dato | Cifra | Fuente y tipo |
|---|---|---|
| Primer parlante a gran escala | Paytm, 2019 | [Paytm](https://paytm.com/blog/payments/how-paytm-pioneered-mobile-payments-qr-and-soundbox-in-india/) [Empresa] |
| Comercios con parlante en la India | 8,5 millones (sep-2023); más de 20 millones (feb-2024). Aceptan tarjeta unos 4 millones, tras 30 años | [TechCrunch 2023](https://techcrunch.com/2023/09/04/indian-fintechs-amplify-sound-box-pitches-to-woo-merchants); [TechCrunch 2024](https://techcrunch.com/2024/02/22/google-pay-takes-its-qr-sound-box-to-small-merchants-in-india-after-trial-run) [Obs] |
| Paytm | más de 7 millones de comercios (sep-2023); 15,1 millones con suscripción, aparatos incluidos (año fiscal 2026) | TechCrunch 2023 [Obs]; Paytm [Empresa] |
| PhonePe | 4 millones de parlantes y 1.000 millones de cobros validados (sep-2023); 9,19 millones de aparatos de cobro a sep-2025, terminales de tarjeta incluidos | [PhonePe 2023](https://www.phonepe.com/press/phonepe-smartspeakers-introduce-a-first-of-its-kind-celebrity-voice-feature-with-shri-amitabh-bachchan/) [Empresa]; [Inc42, 18-may-2026](https://inc42.com/buzz/npci-to-roll-out-unified-soundbox-infrastructure-for-merchants-report/) [Obs] |
| Costo | aparato a 999 rupias (US$12); fabricarlo cuesta US$18 a 20; plan de Google Pay, US$18 al año | TechCrunch 2023 y 2024 [Obs] |
| Idiomas y batería | 11 idiomas y 5 días (Paytm, 2023); 21 variantes de idioma y más de 7 días en espera (PhonePe, 2025) | TechCrunch 2023; [PhonePe 2025](https://www.phonepe.com/press/phonepe-unveils-its-made-in-india-smartspeaker/) [Empresa] |
| Colombia, una empresa de terminales de cobro | dice que sus comercios facturaron 36% más en tres meses con el aviso sonoro; sin muestra ni método | [La República (Colombia), 6-feb-2026](https://www.larepublica.co/finanzas/comercios-aumentaron-36-su-facturacion-en-tres-meses-tras-implementar-sonoqr-4321351) [Empresa] |

- **Por qué sirve.** Quita la dependencia de revisar SMS o avisos del teléfono. [Empresa] PhonePe 2025. Se valora en mercados llenos y esquinas ruidosas. [Obs] TechCrunch 2023. Los comercios del piloto de Google dijeron que acorta el cobro, sin cifra. [Empresa] [Google, 22-feb-2024](https://blog.google/intl/en-in/products/explore-communicate/continuing-our-investments-to-accelerate-payments-with-soundpod/)
- **Perú.** El sonido de Yape al recibir viene activo de fábrica en Android y iPhone y puede fallar en algunas marcas. Hay notas de prensa enteras sobre cómo recuperarlo. [Obs] [El Popular, 30-sep-2024](https://elpopular.pe/actualidad/consultas-y-tramites/2024/09/29/por-que-ya-no-puedo-escuchar-el-curioso-sonido-yape-revisa-como-solucionarlo-con-estos-sencillos-pasos-321871); [La República, abr-2024](https://larepublica.pe/economia/2024/04/15/yape-por-que-no-escucho-el-sonido-en-mi-celular-cuando-me-yapean-atmp-480555)
- **Críticas.** El alquiler mensual es negocio del proveedor y cada aparato sirve a una sola empresa; el operador de pagos de la India prepara una infraestructura común. [Obs] Inc42 2026. Crea dependencia: un verdulero se preocupa si la máquina no anuncia el pago y perdió 700 rupias una vez que no sonó. [Obs] [Business Today, 1-sep-2026](https://www.businesstoday.in/technology/news/story/bt-exclusive-can-the-soundbox-become-a-bank-branch-552573-2026-09-01). Y el audio se puede repetir o inyectar: la voz confirma una intención, no una identidad. [Opinión] Business Today 2026. En Argentina ya se copió el sonido (sección 1).

### Inferencias
- El valor está en que el aviso sale del riel del dinero. Coddvisor no ve el dinero. Un sonido suyo al guardar la venta no le avisa nada nuevo a quien acaba de tocar la pantalla.
- En un mostrador peruano, «sonó» ya significa «llegó la plata». Un sonido parecido de otra app puede confundir a la ayudante o a la clienta.

### Vacíos
- No hallé estudios independientes, con grupo de comparación, del efecto del parlante en fraude, tiempo de cobro o ventas.
- No hallé un parlante propio de Yape o de Plin, ni el alquiler mensual de la India en una fuente que abriera. Hallé una nota sectorial sobre un «QR parlante» de una adquirente peruana (empresa que procesa cobros); la página dio 404 y no la cito.

## 3. Simpleza: principios y qué dejan fuera

### Conclusión
Las empresas que llegaron a cientos de millones de personas tratan la simpleza como decisión de estrategia. La ejercen diciendo que no, con valores por defecto y con una pregunta de prueba: si lo entendería alguien con poca experiencia digital. Casi ninguna publica el efecto medido.

### Hallazgos citados
- **WhatsApp, producto.** Tres principios: simple, confiable y privado. Su jefa de producto dice que las funciones a las que se dice que no pesan más que las aprobadas, y que entre velocidad y confianza eligen confianza. Confiable quiere decir que funcione en un teléfono básico con mala señal. Más de 100.000 millones de mensajes al día. [Empresa] [Analyse Asia, 6-may-2025](https://www.analysepodcast.com/building-whatsapp-for-3-billion-users-with-alice-newton-rex)
- **WhatsApp, diseño.** Parte de su público lee poco o tiene poca práctica en internet; la meta es que todo sea simple y predecible. [Empresa] [Meta, 13-sep-2022](https://www.meta.com/design-at-meta/blog/designing-for-inclusivity-with-whatsapps-product-designers/). En el rediseño de 2024 probaron más de 35 variantes de color, bajaron la barra de navegación en Android para acercarla al pulgar y cuidaron no romper la memoria de los dedos. [Empresa] [Meta, 9-may-2024](https://www.meta.com/design-at-meta/blog/whatsapp-user-interface-update/)
- **Nubank.** Con 127 millones de clientes, declara que la simpleza a esa escala es estrategia y no gusto. En su ahorro por metas dejó 2 o 3 pasos con valores por defecto en lugar de una docena de fondos. Añade fricción a propósito ante una operación grande e inusual. Sus equipos observan uso real cada trimestre. [Empresa] [Nubank, 16-feb-2026](https://building.nu.com/what-changes-when-your-product-reaches-127-million-people/)
- **CGAP.** Menús planos, opciones dichas como acciones, menos texto, palabras de la calle y un teclado sin teclas de sobra. [Guía] CGAP 2016
- **Una app de transporte de uso mundial, versión liviana.** Tres principios: liviana, instantánea y simple. Pedir un viaje toma cinco pasos y el mapa aparece solo si se pide. [Empresa] [blog de ingeniería, 23-ene-2019](https://www.uber.com/us/en/blog/engineering-uber-lite/)

### Inferencias
- Decir que no se aplica al catálogo de funciones, no solo a cada pantalla.
- La fricción a propósito de Nubank respalda dejar la confirmación para lo que mueve dinero.

### Vacíos
- Ninguna publica resultados de pruebas A/B ni los criterios con que descarta una función.

## 4. Teléfonos baratos y mala red

### Conclusión
Las versiones livianas ganaron por pesar poco, responder en menos de 300 ms y no depender de la red en cada toque. Las cifras son de 2016 a 2020. El principio sigue en la guía vigente de Android.

### Hallazgos citados

| Caso | Tamaño | Respuesta | Aparatos y red | Fuente y tipo |
|---|---|---|---|---|
| Facebook Lite, de Meta (2016) | APK (archivo de instalación) de menos de 1 MB; uno de 20 MB tarda más de 30 minutos en 2G | sin dato | Android 2.3; teléfono de ejemplo con 290 MB de memoria; 100 millones de usuarios al mes en menos de 9 meses | [Meta, 9-mar-2016](https://engineering.fb.com/2016/03/09/android/how-we-built-facebook-lite-for-every-android-phone-and-network/) [Empresa] |
| App de transporte liviana (2019) | descarga de menos de 5 MB; la completa pasaba de 60 MB | menos de 300 ms entre pantallas del flujo principal | 40% de los viajes salía de Android de 2014 o antes; 33%, de redes por debajo de 3G | blog de ingeniería, 2019 [Empresa] |
| Google Pay India (2017 a 2020) | sin dato | sin dato | Android con 1 GB de memoria y 500 MB libres; 8 idiomas; pago por sonido para cámaras malas, con 80 a 90% de acierto a un metro | [Increment, may-2020](https://increment.com/frontend/case-study-mobile-payments-in-india/) [Obs] |
| WhatsApp (2026) | sin dato | sin dato | mínimo Android 6.0 desde el 8-sep-2026 | [WABetaInfo](https://wabetainfo.com/whatsapp-ends-support-for-older-android-versions-today/) [Obs] |

- **Técnicas que se repiten.** Una sola petición de red por pantalla; datos fijos y destinos frecuentes guardados en el teléfono; solo viaja lo que cambió. [Empresa] Meta 2016; app de transporte 2019. Esa app descartó en 2019 React Native y Flutter: su librería pesaba de 6 a 8 MB frente a un presupuesto de 5 MB.
- **Guía de Android para mercados emergentes.** Respuesta táctil en todo lo que se toca. Nada de diálogos de carga que bloqueen. 60 cuadros por segundo (16 ms por cuadro) también en aparatos baratos, y en ellos reducir o quitar animaciones. [Guía] [Android, Build for Billions](https://developer.android.com/docs/quality-guidelines/building-for-billions-ui)
- **Envío diferido.** En WhatsApp, el reloj indica que el mensaje aún no salió, quizá por la conexión. [Guía] [WhatsApp](https://faq.whatsapp.com/665923838265756)
- **Guía de Google para apps sin conexión.** No bloquear: dejar seguir y poner en cola. Evitar la palabra «offline» con público no técnico. Decir qué pasa y qué sigue: su ejemplo avisa de la mala conexión y promete enviar lo pendiente al volver la red. No confiar solo en el color: el gris se lee como «apagado». [Guía] [web.dev, 2016](https://web.dev/articles/offline-ux-design-guidelines). Ícono más palabra ayuda a quien lee poco, y conviene avisar cuando lo que estaba en cola ya salió. [Guía] [Google Design](https://www.design.google/library/offline-design)

### Inferencias
- 300 ms entre pantallas es un presupuesto razonable para el flujo de venta. Con la base local en el teléfono, ese flujo no depende de la red.
- La objeción de 2019 a React Native no aplica igual hoy, pero recuerda medir tamaño y arranque en el Galaxy A07, no en el teléfono de quien desarrolla.

### Vacíos
- Ninguna billetera ni banco de la región publica tiempos de arranque. De Nubank solo hallé una meta de menos de 500 ms en un aviso de empleo (sin verificar).
- No verifiqué si las versiones livianas de 2016 y 2019 siguen vigentes.

## 5. Inclusión: mayores y poca escolaridad

### Conclusión
Lo que más se repite no es la letra grande. Es voz, idioma, palabras de la calle, íconos probados y una persona de confianza cerca. Casi todo lo publicado es cualitativo; resultados medidos hay pocos.

### Hallazgos citados
- **Pakistán, mujeres de bajos ingresos y poca lectura (más de 60 personas).** La X se entendía como «algo salió mal»: sirve para cancelar, no para cerrar una pantalla. Para la ayuda, una mujer con audífonos se reconoció mejor que un signo de interrogación. Probaron ayuda con voz en cada paso. Algunas preferían al agente aunque tuvieran la app. Elegían el inglés sobre el urdu porque el teléfono es aspiracional. [Obs] [CGAP, 17-ene-2017](https://www.cgap.org/blog/3-customer-insights-for-better-mobile-money-uiux-in-pakistan)
- **CGAP.** Instrucciones en el momento en que hacen falta. Avisar el error antes de que la persona toque «Siguiente». No hacerla sentir culpable. Billetes dibujados para quien se enreda con puntos, comas y ceros. [Guía] CGAP 2016
- **Voz.** En WhatsApp se envían 7.000 millones de notas de voz al día (2022). [Empresa] [WhatsApp](https://blog.whatsapp.com/making-voice-messages-better). Sumó transcripción en 2024 y un selector de idioma con tres lenguas africanas en 2022. [Empresa] Analyse Asia; Meta 2022. En Google Pay India, parte del público navega solo con audio. [Obs] Increment 2020
- **Persona de confianza.** En Yape Empresa, los «Ayudantes» ven las ventas del día, no ven el saldo y no pueden yapear. [Guía] Yape, yapeo falso.
- **Adultos mayores, India (17 entrevistas, 2024).** Ayudan la confianza en la familia y la utilidad. Frenan la complejidad, el idioma, la falta de apoyo, el miedo por la seguridad y la poca confianza en uno mismo. [Obs] [tesis, Universidad de Jyväskylä](https://jyx.jyu.fi/jyx/Record/jyx_123456789_95943/Description)
- **Brasil.** 51% de los mayores de 60 usa Pix (el pago inmediato de Brasil), frente a cerca de 89% de todos los adultos. [Obs] [Agência Gov con datos del banco central, 16-nov-2026](https://agenciagov.ebc.com.br/noticias/202611/pix-celebra-6-anos-como-motor-de-inclusao-e-eficiencia-financeira-em-todo-o-brasil)
- **Perú.** Entre bancarizados de 59 a 70 años, cerca de 76% usa billetera frente a cerca de 90% del total (encuesta del BCRP, dic-2023, 1.100 personas; sin verificar). [Encuesta] [Moneda 198](https://www.bcrp.gob.pe/docs/Publicaciones/Revista-Moneda/moneda-198/moneda-198-03.pdf)

### Inferencias
- La brecha por edad existe, pero es moderada entre quienes ya usan billetera. El público de 50 a 65 de Coddvisor ya pasó esa barrera.
- «Simple» no es «infantil»: el caso de Pakistán muestra que el público quiere una herramienta que dé estatus.
- El rol de ayudante con vista limitada ya es conocido en el Perú. La ayuda de una persona es parte del producto, no un parche.

### Vacíos
- No hallé cifras del Perú para el tramo de 50 a 65 años ni por nivel educativo. La nota de OSIPTEL solo da el tramo que más usa.
- No hallé resultados medidos de letra grande, modo simple o voz en billeteras de América Latina. Un boletín del banco dueño de Yape anuncia una función de voz; dio 403.

## 6. El modelo mental que ya existe en el Perú

### Conclusión
Dos de cada tres peruanos usan WhatsApp y seis de cada diez, Yape. El uso principal de la billetera es pagar en una tienda. Lo que ya saben: pagar y cobrar con un QR, esperar un aviso con nombre y monto, mirar «Movimientos» y compartir el comprobante.

### Hallazgos citados

| Dato | Cifra | Periodo | Fuente y tipo |
|---|---|---|---|
| Usa mensajería instantánea | 68,6% de los peruanos; de ellos, 98,6% usa WhatsApp | 2025 | [OSIPTEL, nota 75-2026](https://www.osiptel.gob.pe/media/erhitdop/np-erestel-2025_cu%C3%A1les-son-las-herramientas-y-servicios-digitales-que-m%C3%A1s-usan-los-peruanos-revp-rev-jgm-revp.docx) [Encuesta] |
| Para qué la usa | familia y amigos 80,9%; trabajo 11,2% | 2025 | OSIPTEL [Encuesta] |
| Usa billetera | 62,3%; de ellos, Yape 96,8% y Plin 25% | 2025 | OSIPTEL [Encuesta] |
| Para qué la usa | pagar en tiendas 64,8%; entre personas 26,5% | 2025 | OSIPTEL [Encuesta] |
| De 30 a 35 años | mensajería 83,6%; billetera 81,5% | 2025 | OSIPTEL [Encuesta] |
| Tiene billetera o app de pagos | 69%; de quienes la tienen, 51% paga a diario | 2026 | [Forbes Perú, índice de Credicorp](https://forbes.pe/economia-y-finanzas/2026-10-19/credicorp-el-69-de-los-peruanos-ya-usa-billeteras-digitales-y-el-29-alcanza-el-mayor-nivel-de-inclusion-financiera/) [Encuesta] |
| Usuarios activos de Yape al mes | 17 millones, con 71 operaciones por usuario al mes | tercer trimestre de 2026 | [Gestión, 16-nov-2026](https://gestion.pe/tu-dinero/yape-alcanza-los-17-millones-de-usuarios-activos-en-que-se-enfocara-ahora-noticia/) [Empresa] |
| Pagos digitales por adulto al año | 90 en 2021; 625 en 2025 | 2021 a 2025 | [El Peruano con datos del BCRP](https://elperuano.pe/noticia/286471-bcr-aumenta-el-uso-de-pagos-digitales-en-adultos) [Obs] |
| Pagos digitales por habitante | 767 al año; 2,1 al día por adulto | jul-2025 a jun-2026 | [Mobile Time con datos del BCRP](https://mobiletime.la/noticias/01/09/2026/pagos-digitales-en-peru/) [Obs] |
| Pagos entre billeteras distintas | 271 millones al mes (+57,4%); entre Yape y Plin, 176 millones; monto promedio S/63 | primer semestre de 2026 | Mobile Time [Obs] |
| Pagos al mes por persona | efectivo 23; billetera 18; tarjeta 12; transferencia 3 | jun-2025 | [BCRP, reporte de mar-2026](https://www.bcrp.gob.pe/docs/Publicaciones/reporte-del-sistema-nacional-de-pagos/2026/marzo/rspf-marzo-2026.pdf) [Encuesta] (sin verificar) |
| Bodegas de Lima | 73,3% de las ventas por billetera y 25% en efectivo; 83% de las compras va de S/11 a S/35 | 2026 | [Gestión vía Diario Financiero, 27-mar-2026](https://www.df.cl/ripe/billeteras-yape-y-plin-dominan-pagos-en-bodegas-de-lima-73-de-ventas) [Encuesta], muestra no publicada |

Palabras e íconos con respaldo en una fuente: pagar en una tienda con la billetera (el uso número uno, OSIPTEL) y cobrar con «Mi QR» ([Yape](https://www.yape.com.pe/preguntas-frecuentes/enviar-y-recibir-yapeos/como-cobrar-con-yape) [Guía]); el aviso con nombre y monto, «Movimientos» y «Mostrar saldo» (Yape [Guía]); compartir el comprobante por WhatsApp, tan común que es la vía del fraude (Rest of World [Obs]); «Ayudantes» (Yape [Guía]); el ícono de audífonos del centro de ayuda de Yape ([La República, 2025](https://larepublica.pe/economia/2025/08/23/puedo-anular-un-pago-en-yape-si-me-equivoque-de-monto-o-contacto-al-enviar-dinero-esto-dice-la-pagina-oficial-de-la-app-del-bcp-evat-1509237) [Obs]); el reloj, los vistos y la nota de voz (WhatsApp [Guía]).

### Inferencias
- Cálculo propio: 68,6% por 98,6% da cerca de 68% de peruanos con WhatsApp; 62,3% por 96,8% da cerca de 60% con Yape. La nota no precisa la base de edad.
- Cálculo propio: 17 millones por 71 da unos 1.200 millones de operaciones al mes en Yape.
- Conviene reusar tal cual lo de esa lista, más «Compartir» y el micrófono para dictar. «Yape» y «Plin» van como nombre del medio de cobro, sin logo.
- Solo 11,2% usa la mensajería por trabajo. Los patrones se entienden, pero el tono de trabajo hay que construirlo.

### Vacíos
- La Memoria 2025 del BCRP daría 665 pagos por adulto y no 625 (sin verificar). No pude abrirla para resolver la diferencia.
- No hallé uso de WhatsApp por edad posterior a 2020 ni datos de qué íconos reconoce el público peruano.
- «Yapear» está descrito por un [consultorio de lengua universitario](https://www.udep.edu.pe/castellanoactual/yape-y-yape/) en 2022 y no aparece en el diccionario de la RAE (sin verificar).

## 7. Errores que asustan

### Conclusión
Las que lo hacen bien dicen tres cosas: dónde está la plata, qué pasará sin que la persona haga nada y qué no debe hacer, que es repetir. Y previenen antes: muestran el nombre y dan unos segundos para cancelar.

### Hallazgos citados
- **M-Pesa, Kenia (2015).** Antes de enviar muestra el nombre de quien recibe y da 15 segundos para cancelar. Hasta entonces recibía 12.000 llamadas diarias por envíos a un número equivocado, entre 60% y 70% de sus llamadas. CGAP advierte el riesgo de mostrar nombres. [Obs] [CGAP, 28-oct-2015](https://cgap.org/node/2675). Después habría bajado a 4.000 pedidos diarios (sin verificar: [TechCabal](https://techcabal.com/?p=152951) dio 403).
- **Yape.** Un yapeo no se anula. Hay un flujo, «Me equivoqué al yapear», en el que Yape le escribe a la otra persona; devolver depende de ella. [Obs] La República 2025. La ayuda explica que si el movimiento no aparece, la plata no salió de la cuenta de quien pagó, y que un pago desde otra entidad puede tardar unos minutos. [Guía] [Yape](https://www.yape.com.pe/preguntas-frecuentes/enviar-y-recibir-yapeos/que-hago-si-me-hicieron-un-yapeo-y-no-lo-veo-en-mis-movimientos)
- **India, norma del banco central (2019).** Si se descontó y no llegó, la devolución es automática: un día hábil entre personas y cinco hacia comercios. Hay 100 rupias por día de atraso, que se abonan sin esperar un reclamo. [Guía] [RBI, 20-sep-2019](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=11693&Mode=0)
- **PhonePe, guía de 2026.** Esperar una hora antes de hacer nada. No reintentar de inmediato, porque puede duplicar el cobro. Presenta la falla como una interrupción técnica y no como una pérdida. 99,2% de las operaciones salió bien en 2024. [Empresa] [PhonePe](https://business.phonepe.com/articles/upi-transaction-failed-but-money-deducted-complete-resolution-guide)
- **CGAP y Google.** Errores con el paso siguiente y sin culpa; aviso antes de avanzar; texto que tranquiliza cuando no hay red. [Guía] CGAP 2016; web.dev 2016

### Inferencias
- Para la operación doble, la defensa es técnica y el texto la acompaña: «No hace falta repetirla. Ya quedó guardada».
- Una ventana corta para cancelar funciona incluso con dinero (15 segundos en M-Pesa).
- Decir dónde está la plata o la venta calma más que explicar la causa.

### Vacíos
- No hallé cómo redactan Yape o Plin una operación en proceso o una posible doble, ni mediciones del efecto de un texto de error.

## 8. Estados de un envío: reloj, un visto, dos vistos

### Conclusión
El reloj y el primer visto se pueden reusar. El segundo visto y el azul, no. No hallé ninguna medición de cuánto se entienden, y sí indicios de que los estados de más se leen mal.

### Hallazgos citados
- **Significado oficial.** Reloj: aún no se envió. Un visto gris: se envió. Dos grises: llegó al teléfono de la otra persona. Dos azules: lo leyó. [Guía] WhatsApp
- **Lectura equivocada.** Antes del azul (2014), muchas personas tomaban el doble visto por «leído». [Obs] [The Next Web, 5-nov-2014](https://thenextweb.com/news/whatsapp-finally-now-tells-messages-read)
- **Una etiqueta no basta.** En el Reino Unido, solo 10% de quienes usan mensajería entendió la etiqueta de «reenviado» como se quería (encuesta a 2.000 personas). La mitad no la recordaba o no sabía qué significaba. [Encuesta] [Universidad de Loughborough, 19-feb-2024](https://www.lboro.ac.uk/news-events/news/2024/february/doubts-over-whatsapp-misinformation-policy/)
- **Guía.** Mostrar el estado de más de una forma (color, etiqueta e ícono) y decir en qué estado están los datos. [Guía] web.dev 2016

### Inferencias
- Encaje directo: reloj con «Guardado en este teléfono»; un visto con «Enviado». En WhatsApp, «enviado» significa que salió del teléfono, igual que aquí.
- La palabra debe decir el significado y no el mecanismo. «Guardado en este teléfono» cumple; «pendiente de sincronizar» no.

### Vacíos
- No existe, en lo que busqué, una medición de la comprensión de los vistos, ni en el Perú ni fuera. El estudio académico de 2013 más citado sobre WhatsApp no se pudo leer.

## 9. Lo que no sirve para una app de trabajo de cien usos al día

### Conclusión
No se traslada lo que la billetera hace para que la vea un tercero o para crecer en consumo: fiesta en cada pago, sonido propio, premios y pasos extra de confirmación.

### Hallazgos citados
- **La prueba de Apple.** Los diseñadores de Apple Pay piden moderación y proponen una prueba: «Imagine using it 100 times more». Si a la centésima vez estorba, se quita. El exceso abruma y le resta valor a lo importante. [Guía] Apple 2019
- **Premios.** Google Pay India atrajo público con tarjetas de premio de los viernes y tuvo que ampliar servidores cada viernes. Es táctica de crecimiento de consumo. [Obs] Increment 2020
- **Paso extra de confirmación.** El de M-Pesa cuesta hasta 15 segundos por envío. Se justifica porque mueve dinero. [Obs] CGAP 2015

### Inferencias
- La billetera celebra cada pago porque para quien paga es un momento con testigo. La cajera repite el gesto cien veces y sin testigo.
- Lo que sí se traslada del momento de cobro es sobrio: importe grande, a quién, cuándo, «Compartir» y un visto corto.

### Vacíos
- No hallé estudios de cansancio por sonidos o animaciones en apps de trabajo dentro de estas categorías.

## Reglas que salen de esta evidencia para Coddvisor

Firmeza alta: varias fuentes independientes o una norma. Media: una guía o cifras de empresa coherentes. Baja: inferencia o un solo estudio lejano.

| N.º | Regla | Número o medida | Fuente | Firmeza |
|---|---|---|---|---|
| 1 | La app nunca afirma que una billetera pagó: dice que la venta quedó guardada y con qué medio se anotó | 0 textos, íconos o sonidos que afirmen «dinero recibido» | Andina 2024; Infobae 2025; ayuda de Yape | Alta |
| 2 | Pantalla de venta hecha: importe grande, qué y a quién, fecha y hora, número y «Compartir» | 5 datos en 1 pantalla | CGAP 2016 | Media |
| 3 | El comprobante compartido lleva un dato que quien lo recibe comprueba por su lado | 1 dato verificable; referencia: el código de 3 dígitos de Yape | El Comercio 2025 | Media |
| 4 | Sonido apagado de fábrica. Si se enciende, solo en hitos y nunca parecido al aviso de cobro de una billetera | 0 sonidos en la rutina | El Popular 2024; Infobae 2025; Apple 2019 | Media |
| 5 | Vibración en hitos, sobria y al compás del visto. En la rutina, solo la respuesta normal del toque | hasta 2 golpes cortos | Apple 2019 | Baja a media: guía de iPhone, sin dato en Android barato |
| 6 | Dos estados de envío, con ícono y palabra: reloj con «Guardado en este teléfono» y un visto con «Enviado» | 2 estados; sin doble visto ni azul | WhatsApp; The Next Web 2014; Loughborough 2024 | Media |
| 7 | Sin red no se bloquea. Una línea dice qué pasa y qué sigue, sin «offline» ni «sincronizar» | 0 pantallas de carga que detengan una venta | web.dev 2016; Google Design; Android | Media |
| 8 | Un error dice dónde quedó la venta, qué hará el sistema solo y que no hace falta repetir | 3 datos por mensaje | RBI 2019; PhonePe 2026; CGAP 2016 | Media |
| 9 | Deshacer con ventana corta. Donde se mueve dinero, nombre y monto en una pantalla antes de confirmar | referencia: 15 s en M-Pesa | CGAP 2015 | Media |
| 10 | El flujo de venta responde sin esperar a la red. En teléfonos baratos se reduce o se quita la animación | menos de 300 ms entre pantallas; 16 ms por cuadro | app de transporte liviana 2019; Android | Media: la cifra es de 2019 |
| 11 | Todo ícono lleva palabra. La X no se usa para cerrar. La ayuda usa audífonos y «Ayuda» | probar con 5 a 8 dueñas antes de fijar | CGAP 2017; Yape | Baja a media: Pakistán, no Perú |
| 12 | El ayudante registra y ve las ventas del día, sin totales ni movimiento de dinero | 1 rol con vista limitada | Yape Empresa | Media |
| 13 | Ayuda de una persona a un toque y dictado por voz donde haya texto libre | 1 toque hasta la ayuda | CGAP 2017; WhatsApp 2022; tesis de 2024 | Baja a media |
| 14 | Opciones avanzadas ocultas tras un valor por defecto | referencia: 2 o 3 pasos (Nubank); flujo principal de 5 pasos | Nubank 2026; app liviana 2019 | Media |

### Lo que confirma, matiza o contradice de lo ya decidido
- **Confirma.** Una acción principal por pantalla y lo frecuente en pocos toques (WhatsApp, Nubank, CGAP). Deshacer en vez de preguntar, con confirmación solo donde se mueve dinero (M-Pesa, Nubank). «Guardado en este teléfono» y «Enviado» (WhatsApp, guía de Google). Error sin culpa y con paso siguiente (CGAP, RBI). Estado con ícono y palabra (Google, Loughborough). Movimiento corto y sin rebotes (Android). Celebrar solo hitos (prueba de las cien veces de Apple).
- **Matiza el sonido.** Apagado de fábrica es correcto para la celebración. Pero el aviso sonoro de cobro es lo que más valoran los comercios de la India y del Perú. No le toca a Coddvisor mientras no reciba el aviso de la billetera. Si un día lo recibe, sería un aviso de trabajo con el monto, no un sonido de fiesta.
- **Matiza la vibración.** Sí en hitos y sobria. Falta probarla en el Galaxy A07: la única guía hallada es de iPhone.
- **Matiza «Enviado».** Solo dos estados. Un segundo visto o un visto azul se leerían como «alguien lo revisó».
- **Matiza la pantalla de cobro.** Falta una regla: la app no afirma un pago que no puede comprobar, y el comprobante compartido lleva un dato verificable.
- **Matiza los 200 ms.** Las versiones livianas miden además el tiempo entre pantallas: menos de 300 ms. Conviene fijar los dos números.
- **Contradice.** Nada de frente. Las billeteras sí animan cada pago, pero lo hacen para un testigo, y esa animación fue copiada por estafadores. No es argumento para animar cada venta.
