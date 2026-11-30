# Sustitutos y competidores adyacentes del ERP para la MYPE peruana: facturadores, pagos, POS y apps, bancos, WhatsApp y el contador externo

> Notas de investigación para Coddvisor. Fecha de corte: 30 de noviembre de 2026.
>
> **Cómo se obtuvo la evidencia (leer antes de citar).** En esta sesión, la descarga de páginas falló para `www.bcrp.gob.pe`, `cpe.sunat.gob.pe` y `gestion.pe` (el nombre del sitio no resolvía, así que hay que permitir esos sitios en la red de la sesión). Además, a mitad del trabajo se agotó el cupo de búsquedas web que comparten todos los investigadores. Por eso **todas las cifras vienen de los resúmenes del buscador sobre las páginas citadas; no se abrió ninguna página**. Cuando una cifra sale de una fuente oficial (SUNAT, BCRP, Credicorp, la tarifa o los términos de la propia empresa), la marco como [Dato comprobado] o [Declaración comercial] con la advertencia «visto en resumen». Antes de usarla en un documento público, conviene abrir la fuente.
>
> **Etiquetas:**
> - [Dato comprobado]: fuente oficial o primaria.
> - [Declaración comercial]: lo que dice la empresa de sí misma.
> - [Estimación]: dato de un tercero (blog, comparativa, consultora) sin confirmar en la fuente oficial.
> - [Inferencia]: deducción mía a partir de los hallazgos.
> - [Hipótesis]: idea para validar.
> - [No disponible]: no se encontró.
>
> Para no repetir trabajo, no vuelvo sobre lo que ya está en `Arquitectura fundacional de Coddvisor/competencia_latam_y_peru.md` (secciones 1 y 4) ni en `comercio_unificado_offline.md`; cuando hace falta, solo lo remito. Los proveedores de ERP (Siigo y Bsale, Alegra, Defontana, Kame, Odoo) los cubre otro investigador.

## 1. Facturación electrónica: herramientas gratuitas de SUNAT, OSE y PSE, facturadores privados, número de emisores y cambios normativos

### Takeaway
La emisión del comprobante ya es casi gratis. SUNAT ofrece SEE-SOL, la app Emprender y el facturador SFS sin costo, y en 2026 no encontré ninguna fuente que diga que el SFS se cierra. Por su parte, Interbank, junto con Efact, regala hasta 100 comprobantes al mes por tiempo ilimitado. El sistema mueve cerca de **400 millones de comprobantes electrónicos al mes** (SUNAT, julio de 2026), y desde el 1 de junio de 2026 todo RUC nuevo fuera del NRUS emite desde el primer día. Conclusión: competir en «emitir la boleta» no da margen. El valor está en lo que pasa después de emitir: el cobro, la caja, el stock y el paquete para el contador.

### Cited Findings
**Herramientas gratuitas de SUNAT**
- [Declaración comercial] Hay tres herramientas gratuitas de SUNAT. El SEE-SFS es un programa de escritorio para volumen medio y emisión masiva desde archivos, que una guía estima en unos 100 comprobantes por envío. El portal SEE-SOL se recomienda para volúmenes muy bajos, de menos de unos 20 comprobantes al mes. Ninguna de las guías revisadas dice que el SFS vaya a dejar de funcionar en 2026. Son guías comerciales de 2026 que vi en resumen, y en él no se distingue qué cifra viene de cuál. — [Innvoice](https://innvoice.pe/blog/como-emitir-factura-electronica-sunat-2026); [Yo Facturo](https://yo-facturo.com/blog/como-emitir-factura-electronica-peru-2026/); [Mifact](https://mifact.net/facturacion-electronica-sunat-2026-se-acabo-la-marcha-blanca-para-nuevos-contribuyentes/); [Maestro Excelencia](https://maestroexcelencia.pe/como-emitir-facturas-electronicas-en-peru-desde-el-portal-de-la-sunat-en-2026/)
- [Dato comprobado] La app Emprender de SUNAT emite comprobantes gratis desde el celular, como ya se citó en el informe de arquitectura. — [SUNAT](https://emprender.sunat.gob.pe/acciones-contribuyente/formalizacion/app-emprender)
- [No disponible] No encontré topes oficiales vigentes de SEE-SOL ni del SFS. Las cifras de 20 al mes y de 100 por envío son de blogs.

**Volumen de comprobantes y número de emisores**
- [Dato comprobado, visto en resumen] SUNAT dice que hoy se emiten «cerca de 400 millones de comprobantes electrónicos al mes». La cifra aparece en la nota de prensa que anuncia premios de hasta S/ 100 mil para quienes pidan comprobantes (julio de 2026). — [SUNAT, Nota de Prensa 044-2026](https://www.sunat.gob.pe/salaprensa/2026/julio/NotaPrensaN0442026.doc)
- [No disponible] El portal de estadística de CPE de SUNAT publica series de emisores y comprobantes (totales, facturas y boletas, de 2014 a 2025), con última modificación el 27 de octubre de 2025. No pude leer los valores porque el sitio no resolvió. Hay que abrir [cpe.sunat.gob.pe/estadistica](https://cpe.sunat.gob.pe/estadistica) y [cpe.sunat.gob.pe/estadistica-cpe](https://cpe.sunat.gob.pe/estadistica-cpe). El [Informe de Gestión 2025 de SUNAT](https://www.sunat.gob.pe/cuentassunat/planestrategico/informeGestion/inforGestion-2025.pdf) también trae indicadores de CPE que no leí.

**OSE y PSE**
- [Estimación] Las fuentes no coinciden en cuántos OSE hay autorizados: Nubefact habla de 14 y Llama.pe de 10, ambas sin fecha clara. El padrón oficial está en `cpe.sunat.gob.pe/padron-ose`. Un tercero dice que se actualizó el 16 de julio de 2026, pero no lo pude confirmar. — [Nubefact](https://www.nubefact.com/todo-lo-que-debes-saber-sobre-el-operador-de-servicios-electronicos-ose); [Llama.pe](https://llama.pe/todo-lo-que-debes-saber-sobre-el-operador-de-servicios-electronicos-ose)
- [Estimación] Para ser OSE se exige un capital o activos netos de al menos 300 UIT, una carta fianza y los controles de seguridad del anexo A de la RS 117-2017/SUNAT. La barrera de entrada es alta, pero no impide entrar. — [Nubefact](https://www.nubefact.com/todo-lo-que-debes-saber-sobre-el-operador-de-servicios-electronicos-ose)
- [No disponible] No encontré el número de PSE inscritos.

**Facturadores privados (complementa la sección 1 de `competencia_latam_y_peru.md`)**
- [Declaración comercial] Nubefact se presenta como OSE y PSE autorizado por SUNAT. Tiene un programa «Reseller OSE» para proveedores de software y contadores, con validación por web service y una tarifa mínima de S/ 40 al mes por cuenta OSE, que no se cobra por empresa. No publica cuántos clientes tiene ni su participación de mercado. Su blog anuncia nuevas reglas de validación OSE para 2026 y nuevos códigos de producto SUNAT que provocan rechazos desde agosto de 2026; vi solo los títulos. — [Nubefact Reseller OSE](https://www.nubefact.com/ose-para-proveedores); [Nubefact precios](https://www.nubefact.com/precios); [Nubefact blog](https://www.nubefact.com/blog/actualizaciones-sunat/nuevos-codigos-de-productos-sunat-evita-el-rechazo-de-tus-comprobantes-desde-agosto-de-2026); [Nubefact blog OSE 2026](https://www.nubefact.com/blog/ose/actualizacion-reglas-de-validacion-ose-2026-listado-actualizado-de-codigos-de-error)
- [Declaración comercial] Efact es PSE y OSE autorizado. Por la alianza con Interbank, su plan básico da hasta 100 comprobantes electrónicos al mes, gratis y sin límite de tiempo. Las guías de remisión y las facturas de exportación exigen planes de pago. La página no tiene fecha visible. — [Interbank, alianza Efact](https://interbank.pe/negocios/alianza-efact); [Interbank, solicitud](https://interbank.pe/pequena-empresa/alianza-efact-solicitud)
- [Declaración comercial] Wally, un POS en la nube aliado del BCP y de Credicorp, incluye la facturación electrónica gratis en todos sus planes y dice ser PSE con servicio OSE. Precios y detalle en la sección 3. — [Wally](https://miwally.com/facturacion-electronica/); [BCP](https://www.viabcp.com/pymes/otros-servicios/facturacion-electronica)
- [No disponible] Bizlinks, Facturactiva y Efact (fuera de su plan gratis con Interbank): no obtuve precios ni número de clientes, porque se acabó el cupo de búsquedas. Emito (desde S/ 39 al mes) y Facturalo Perú ya están en las notas previas.

**Cambios normativos 2025–2026 que tocan al emisor**
- [Dato comprobado] Desde el 1 de junio de 2026 (RS 000075-2026/SUNAT), quien se inscribe en el RUC en el RER, el RMT o el Régimen General es emisor electrónico desde el día de su inscripción. El detalle está en las notas previas, sección 4. — [SUNAT en gob.pe](https://www.gob.pe/institucion/sunat/noticias/1398485-contribuyentes-seran-designados-como-emisores-electronicos-desde-que-se-inscriban-en-el-ruc); [RS 000075-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000075-2026.pdf)
- [Dato comprobado] La RS 000143-2026 posterga la RS 000048-2026 al 1 de enero de 2027 y las nuevas designaciones al 1 de abril de 2027. Así lo dicen las notas previas, que leyeron el PDF oficial. Un resumen de buscador de esta sesión dice, en cambio, que esa resolución «designa emisores desde el 1 de noviembre de 2026». Me quedo con las notas previas porque citan el texto oficial. — [RS 000143-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000143-2026.pdf)
- [Estimación] Según blogs de 2026 vistos en resumen, por ahora no se sancionan las infracciones de la guía de remisión electrónica: la gracia vence el 31 de agosto de 2026 para el remitente y el 28 de febrero de 2027 para el transportista. Hay que confirmarlo en la norma. — [Perú Software](https://perusoftware.net.pe/blog/actualizacion-facturacion-electronica-sunat-1-agosto-2026); [Trámites Perú](https://tramitesperu.com/sunat/factura-electronica/)

### Inferences
- [Inferencia] El techo de precio para «solo emitir» es cero: SUNAT, Efact con Interbank y Wally con su facturación incluida. Un facturador que solo emite queda reducido a insumo. Coddvisor debe tratar la emisión como una tubería que compra (un PSE/OSE de terceros, como ya recomiendan las notas previas) y cobrar por la gestión del dinero.
- [Inferencia] Que SUNAT premie a quien pide comprobantes y que todo RUC nuevo emita desde el día uno empujan la demanda de emisión hacia los más pequeños. El «momento de compra» de software coincide con la formalización, y el primer competidor de ese momento es la herramienta gratuita de SUNAT.
- [Hipótesis] Los programas de marca blanca (Reseller OSE de Nubefact) y las alianzas banco-facturador (Interbank con Efact) muestran que en Perú la emisión ya se distribuye por canales. Coddvisor podría entrar al mismo canal con más valor encima.

### Gaps
- Cantidad de emisores electrónicos y su evolución entre 2022 y 2026: está en cpe.sunat.gob.pe, que no resolvió.
- Lista vigente de OSE y PSE, con su número exacto.
- Topes oficiales y planes de SUNAT sobre SEE-SOL, la app Emprender y el SFS.
- Precios y número de clientes de Bizlinks, Facturactiva y Efact (planes pagados), y qué funciones de gestión agregan (inventario, cuentas por cobrar, POS).

## 2. Pagos con funciones de gestión: Yape, Plin, Izipay, Niubiz, Culqi, Mercado Pago, Openpay y VendeMás

### Takeaway
Los actores de pagos **no están construyendo un ERP**. Lo que sí hacen es rodear al comercio con tres capas finas: reportes y ayudantes (Yape Empresa), apps de cobro con QR gratis (IzipayYa, VendeMás) y crédito con los datos de venta (Yape). Para la facturación y el POS se apoyan en aliados, como BCP con Wally. Yape es el actor dominante: **17 millones de usuarios activos al mes** en el tercer trimestre de 2026 y entre 2,5 y 3 millones de negocios, según la fuente. Plin y la red de Interbank (Izipay, IzipayYa) cobran el QR a costo cero para atraer al comercio. Las comisiones con tarjeta rondan el 3,3–3,5% más un fijo más IGV.

### Cited Findings
**Yape (Credicorp)**
- [Dato comprobado, visto en resumen] Datos del tercer trimestre de 2026, según el CFO de Credicorp:
  - 17 millones de usuarios activos al mes, con un promedio de 71 transacciones por usuario.
  - Transacciones: +35,1% interanual.
  - Peso de Yape en los ingresos ajustados por riesgo del grupo: subió de 6,4% a 9,8%.
  - Ingreso por usuario activo: S/ 11,9, frente a S/ 7,4 un año antes.
  - Cartera de préstamos: unos S/ 2.300 millones; más de 6 millones de clientes pidieron al menos un préstamo.
  
  Un resumen dice que los usuarios crecieron «9,8% interanual», pero puede ser una confusión con el 9,8% de participación en los ingresos; no lo uso. Fuentes del 11 de noviembre de 2026. — [Gestión](https://gestion.pe/tu-dinero/yape-alcanza-los-17-millones-de-usuarios-activos-en-que-se-enfocara-ahora-noticia/); [Forbes Perú](https://forbes.pe/negocios/2026-11-11/utilidad-neta-de-credicorp-crecio-11-en-el-tercer-trimestre/); [Transcripción en AOL](https://www.aol.com/articles/credicorp-bap-q3-2026-earnings-041446000.html); [Infobae](https://www.infobae.com/peru/2026/11/11/credicorp-mantiene-en-3-su-pronostico-para-la-economia-peruana-en-2027-pero-eleva-a-s500-millones-sus-provisiones-por-el-nino/)
- [Dato comprobado, visto en resumen] Para comparar: Yape tenía más de 12,3 millones de usuarios activos al mes en agosto de 2024, según el titular del artículo. — [La República, 20 ago 2024](https://larepublica.pe/economia/2024/08/20/yape-alcanzo-mas-de-123-millones-de-usuarios-activos-mensuales-1963380)
- [Declaración comercial] Sobre los negocios en Yape, las cifras no coinciden: El Peruano habla de «más de 2,5 millones de negocios afiliados» (nota sin fecha clara) y un informe de 2025 dice que, de más de 18 millones de usuarios, unos 3 millones son comerciantes. En la Felaban 2026, Rufino Arribas habló de casi 20 millones de usuarios en Perú y casi 5 millones en Bolivia; esas cifras parecen ser de registrados, no de activos. — [El Peruano](https://elperuano.pe/noticia/240612-yape-aclara-que-aplicacion-seguira-siendo-gratis-para-usuarios); [Infobae, 22 ene 2026](https://www.infobae.com/peru/2026/01/22/yape-apuesta-por-bolivia-dara-financiamiento-a-micronegocios-y-busca-expansion-hacia-otros-paises-en-latinoamerica/)
- [Declaración comercial] Yape Empresa cobra 2,95% sobre las ventas del día que entran por QR, por contacto o por un número nuevo, y no cobra si esas ventas suman menos de S/ 10. Yapear entre personas sigue siendo gratis. Una guía dice que la tarifa varía según el volumen, pero no está confirmado. — [Yape, preguntas frecuentes](https://www.yape.com.pe/preguntas-frecuentes/enviar-y-recibir-yapeos/yape-cobra-comisiones); [Infobae, 10 abr 2024](https://www.infobae.com/peru/2024/04/10/si-usas-yape-en-tu-negocio-solo-pagaras-comision-en-este-caso-cuanto-te-cobraran/); [Chócala](https://chocala.lat/guias/qr-de-yape-para-negocio)
- [Dato comprobado, notas previas] Yape Empresa permite descargar reportes de hasta 90 días y sumar hasta 5 ayudantes. Ya está verificado en `reports/Referencia de diseño y primer alcance.md`. — [Yape Empresa](https://www.yape.com.pe/productos/yape-empresa)
- [No disponible] No encontré ninguna evidencia de que Yape emita boletas electrónicas, lleve inventario o tenga un catálogo con stock para negocios.
- [Declaración comercial] En Bolivia, Yape tiene unos 4 a 5 millones de usuarios y más de 1,7 millones de comercios. Allí prepara «Yape Comercios», inspirado en Yape Empresas de Perú, y dará financiamiento a micronegocios. Busca crecer a otros países (enero de 2026). — [Infobae, 22 ene 2026](https://www.infobae.com/peru/2026/01/22/yape-apuesta-por-bolivia-dara-financiamiento-a-micronegocios-y-busca-expansion-hacia-otros-paises-en-latinoamerica/); [Infobae, 11 dic 2025](https://www.infobae.com/peru/2025/12/11/yape-tambien-domina-en-bolivia-se-ha-consolidado-como-la-billetera-digital-lider-y-ahora-apunta-a-llegar-al-50-de-su-poblacion/)

**Plin (Interbank, BBVA, Scotiabank y otros) e IzipayYa**
- [Dato comprobado, visto en resumen] Según el BCRP, Plin tenía más de 13 millones de usuarios a fines de 2023. — [BCRP, Revista Moneda 201](https://www.bcrp.gob.pe/docs/Publicaciones/Revista-Moneda/moneda-201/moneda-201-02.pdf)
- [Declaración comercial] Interbank informa que Plin tiene 2,7 millones de clientes activos al mes y más de 70 millones de transacciones mensuales, cerca del 60% en comercios. No pude ver la fecha de corte. BBVA dice que en 2025 hizo 453,2 millones de operaciones Plin, sobre todo desde la «Zona Plin» de su app. — [BBVA Perú](https://www.bbva.com/es/pe/innovacion/plin-bbva-conoce-todo-lo-que-puedes-hacer-a-traves-de-la-billetera-digital/); [Mercado Negro, jun 2026](https://www.mercadonegro.pe/actualidad/billeteras-digitales-en-peru-analisis-del-aumento-de-usuarios-y-volumen-de-transacciones/)
- [Declaración comercial] ProntoPaga, una empresa chilena, integrará Plin en 2026 y espera procesar unos US$ 1.200 millones en Perú. — [Gestión](https://gestion.pe/economia/empresas/prontopaga-integrara-plin-a-su-plataforma-en-2026-y-proyecta-duplicar-pagos-en-peru-noticia/); [DF Chile](https://www.df.cl/ripe/chilena-prontopaga-integrara-plin-en-2026-y-apunta-a-duplicar-pagos-en)
- [Declaración comercial] IzipayYa (Interbank) ofrece una «Cuenta Negocios» gratis, sin comisión por cobrar con QR a Yape o Plin. Incluye Plin Empresas, QR izipay y la consulta de saldos y movimientos sin costo. La página tiene unos 536 días según el buscador (mediados de 2025), así que hay que confirmar que siga vigente. — [iziya.pe/empresas](https://iziya.pe/empresas/); [Perú Retail](https://www.peru-retail.com/interbank-lanza-izipayya-su-nueva-app-con-qr-que-acepta-todas-las-billeteras-digitales/)

**Izipay (Interbank / IFS)**
- [Declaración comercial] Izipay superó los 1,2 millones de comercios afiliados en agosto de 2023; en 2022 eran más de 600 mil. No encontré una cifra de 2025 o 2026. — [Gestión, temas Izipay](https://gestion.pe/noticias/izipay/); [Perú Retail, 2022](https://www.peru-retail.com/?p=191712)
- [Dato comprobado, visto en resumen] Izipay también sirve como red para distribuir productos de Interbank. En el primer semestre de 2026, los flujos de Izipay hacia cuentas de Interbank crecieron 39%. — [Gestión](https://gestion.pe/economia/empresas/izipay-tambien-sera-usado-como-red-para-distribuir-productos-de-interbank-noticia/); [Perú Retail, IFS](https://www.peru-retail.com/ifs-empresa-matriz-de-interbank-reporta-utilidad-neta-de-s-456-millones-en-el-tercer-trimestre-2025/)
- [Declaración comercial] Los términos y condiciones de Izipay cobran S/ 0,69 + IGV por cada venta, además de la comisión. Hubo una promoción de 0% en cobros con tarjeta desde la app entre el 6 de abril y el 5 de mayo de 2026. — [Términos Izipay](https://cdnwebb.izipay.pe/content-manager/pdfs/terminos/271/T%C3%A9rminos%20y%20condiciones)
- [Estimación] Las guías dan una tasa base de 3,44% + IGV para tarjetas nacionales. Una comparativa cita el tarifario oficial al 30 de setiembre de 2026, con tasas de 1,34% a 4,74% según rubro, tarjeta y modalidad. También dice que en la pasarela online de Izipay, Yape solo está disponible para comercios que venden más de S/ 200 mil al mes. — [Conit](https://conit.pe/blog/izipay-vs-culqi-vs-niubiz-vs-mercado-pago); [Conit, Izipay](https://conit.pe/blog/izipay-institutos-como-funciona)

**Niubiz (Credicorp) y VendeMás**
- [Declaración comercial] El gerente general Gustavo Leaño dice que Niubiz afilia entre 5.000 y 7.000 comercios nuevos al mes, la mayoría pequeños (restaurantes, bodegas, farmacias). Habla de terminales «multipropósito» que generan ingresos adicionales al comercio y de alianzas con más de 60 empresas. La entrevista no tiene fecha clara. Otra nota sin fecha da unos 500 mil comercios con terminal Niubiz. — [Gestión](https://gestion.pe/economia/empresas/las-apuestas-de-niubiz-para-expandir-los-pagos-digitales-en-las-micro-y-pequenas-empresas-noticia/); [Gestión](https://gestion.pe/economia/empresas/niubiz-lanza-nuevo-servicio-y-traza-ruta-de-desarrollos-para-los-proximos-cinco-anos-noticia/)
- [Declaración comercial] VendeMás, de Niubiz, no cobra afiliación ni mantenimiento. Cobra 2,24% + IGV por venta en promoción y 3,45% + IGV en tarifa regular, y permite cobrar con QR desde la app. Es la vitrina de Movistar Empresas, sin fecha. — [Movistar Empresas, Niubiz](https://empresas.movistar.com.pe/movistar-marketplace/niubiz); [Fluyez](https://fluyez.com/blog/niubiz-como-funciona-anade-a-tu-negocio-y-cobra-online/)
- [Declaración comercial] En octubre de 2026, Niubiz pasó a ser el primer adquirente local que acepta billeteras de Brasil y Argentina. El POS genera el QR y el comercio recibe en soles. — [Revista Economía](https://www.revistaeconomia.com/niubiz-se-convierte-en-el-primer-adquirente-local-en-aceptar-billeteras-digitales-de-brasil-y-argentina/)
- [Estimación] Openpay (BBVA) y Culqi entraron como nuevos adquirentes. — [Gestión](https://gestion.pe/economia/empresas/las-apuestas-de-niubiz-para-expandir-los-pagos-digitales-en-las-micro-y-pequenas-empresas-noticia/)

**Culqi (Credicorp)**
- [Dato comprobado, visto en resumen] La API de Culqi está documentada. Tiene endpoints para crear y consultar links de pago (monto en céntimos, moneda, métodos de pago, cabecera de producto «link») y un sandbox. — [Culqi API docs](https://apidocs.culqi.com/)
- [Declaración comercial] CulqiLink acepta tarjetas, Yape, Plin, Cuotéalo BCP y PagoEfectivo, y se presenta para vender por WhatsApp y redes. — [Culqi Express link de pago](https://culqi.com/productos/express-link-de-pago/)
- [Estimación] Las comisiones que dan las guías son 3,44% + US$ 0,20 para tarjeta nacional y Yape (Online o Link), 3,99% + US$ 0,20 para tarjeta internacional y un mínimo de S/ 3,50, con abono en 2 días hábiles. Otra guía da cerca de 3,99% + S/ 0,60 y pide verificarlo. El tarifario de Culqi ya está verificado en las notas previas (`Referencia de diseño`). — [Riqra](https://blog.riqra.com/posts/pasarelas-pago-online-peru); [Afluenta](https://afluenta.pe/culqifull-vs-culqionline-vs-culqilink-diferencias-precios-y-comisiones/); [Devsprinters](https://devsprinters.site/blog/comparativa-pasarelas-pago-peru-2026)

**Mercado Pago y Openpay**
- [Estimación] Mercado Pago Perú cobra con tarjeta 3,49% + S/ 1 + IGV con abono al instante, o 3,29% + S/ 1 + IGV con abono a 14 días hábiles. El Point Mini cuesta desde S/ 79. La cuenta es gratis. No encontré la comisión de Point en Perú. — [Guía de Bancos](https://www.guiadebancos.com/ar/blog/comisiones-mercado-pago-latam-2026); [Riqra](https://blog.riqra.com/posts/pasarelas-pago-online-peru)
- [Estimación] Una comparativa de noviembre de 2026 calcula cuánto se descuenta de una venta de S/ 100: S/ 5,30 en Mercado Pago al instante (S/ 5,06 a 14 días) y S/ 4,12 en Culqi. En general, las pasarelas cobran entre 3,29% y 3,79%, más un fijo de S/ 0,50 a S/ 1 y casi siempre IGV. El resumen no dejó claro de cuál de estas dos guías sale la tabla. — [GuíadeSoftware](https://www.guiadesoftware.com/blog/mejor-pasarela-pago-peru); [Agencia Gracia](https://agenciagracia.pe/blog/pasarela-de-pagos-peru/)
- [Dato comprobado, notas previas] Según Mercado Libre, más de 350 mil comercios venden online en Perú, y solo el 8% tiene tienda propia (4 de noviembre de 2026). — [Forbes Perú](https://forbes.pe/brand-voice/2026-11-04/mercado-libre-y-mercado-pago-apuestan-por-la-integracion-del-comercio-y-los-pagos-digitales-para-acelerar-su-crecimiento-en-peru/)
- [No disponible] No encontré el número de comercios, las tarifas ni la API de Openpay Perú, ni el número de comercios de Mercado Pago en Perú.

### Inferences
- [Inferencia] Los actores de pagos ganan por volumen y por crédito, no por software. Su movimiento hacia la gestión se da de tres formas:
  - funciones mínimas dentro de la app de cobro (reportes de 90 días, ayudantes, saldos);
  - QR gratis para captar al comercio (IzipayYa, la promoción de VendeMás);
  - alianzas con terceros para la facturación y el POS (ver la sección 4).
  
  El riesgo real no es que Yape se convierta en un ERP. El riesgo es que el dueño sienta que «Yape ya me da el reporte» y no vea el problema de conciliar seis a nueve lugares de dinero.
- [Inferencia] Yape gana S/ 11,9 por usuario activo en el trimestre y presta a más de 6 millones de personas. Su modelo es monetizar con crédito los datos de cobro, lo mismo que la decisión D34 deja a socios. Para Yape, Coddvisor es complemento si le lleva comercios formalizados con mejores datos, y competidor si quiere ser la «casa» del negocio.
- [Hipótesis] La interoperabilidad obligatoria del QR (sección 5) bajará el valor de «tener el QR de tal billetera». La pelea pasará a quién concilia y explica el dinero, que es justo el punto de partida de Coddvisor.

### Gaps
- Comercios afiliados en 2025 y 2026 a Izipay, Niubiz, Mercado Pago, Openpay y Culqi. No hay cifras oficiales recientes; habría que revisar las memorias de IFS y de Credicorp.
- No sé si existe una API oficial de Yape Empresa para conciliar (QR dinámico y webhook de confirmación). Las notas previas tampoco la encontraron.
- Tarifarios oficiales vigentes de Izipay, Niubiz y Mercado Pago Point en Perú.
- Un titular de Gestión de mayo de 2026 pregunta si Yape y Plin podrían dejar de usarse para pagar en comercios. No pude leerlo y podría tener relación con la Circular 0026-2026.

## 3. Apps de inventario y cuaderno digital, POS verticales y WhatsApp Business

### Takeaway
Debajo del ERP hay tres sustitutos:
- **apps de celular tipo cuaderno**: Treinta dice tener más de 7 millones de negocios en Latinoamérica y pasó de gratis a cobrar un plan Esencial de US$ 9,99 al mes; Loyverse es gratis;
- **POS en la nube con facturación incluida**: Wally, aliado del BCP, desde S/ 49 + IGV al mes;
- **POS verticales de restaurante**: Restaurant.pe desde unos S/ 390 al mes; Fudo dice tener más de 35 mil negocios en Latinoamérica.

WhatsApp es la herramienta de venta de facto: es la red social que más usan las mipymes, con 43%. Pero solo el 6,6% de las mipymes vende por comercio electrónico, según PRODUCE (2024).

### Cited Findings
**Treinta**
- [Declaración comercial] Treinta funciona en Perú, en el celular, la tablet o la computadora. Ofrece POS digital con caja virtual, registro de ventas y gastos, inventario con alertas y variantes, y catálogo en línea. Su ficha en App Store dice que lo usan «más de 7 millones de negocios en Latinoamérica». — [treinta.co](https://treinta.co/); [App Store Perú](https://apps.apple.com/pe/app/treinta/id1644703591)
- [Dato comprobado, visto en resumen] En abril de 2022, Treinta levantó US$ 46 millones y decía tener más de 5 millones de usuarios. — [Forbes Perú, 4 abr 2022](https://forbes.pe/negocios/2022-04-04/esta-app-gratuita-que-ayuda-a-elevar-las-ventas-a-pequenos-negocios-de-latinoamerica-capta-us46-millones/)
- [Declaración comercial] Treinta tiene un plan Esencial de US$ 9,99 al mes. Una reseña reciente en App Store dice que la app «antes era gratis pero ahora hay que pagar mensual». No sé cuántos usuarios tiene en Perú. — [Treinta](https://treinta.co/); [App Store](https://apps.apple.com/us/app/treinta/id1644703591)
- [Estimación] Una guía describe el primer paso de Treinta como pasar las cuentas del cuaderno al celular. — [Folou](https://folou.co/emprendimiento/treinta-esta-app-gratuita-permite-digitalizar-pequenos-negocios/)

**Wally (POS en la nube, aliado del BCP y de Credicorp)**
- [Declaración comercial] Planes de Wally, con IGV aparte:
  - Facturación: S/ 49. Una página pone un tope de ventas de S/ 60 mil al mes y otra de S/ 30 mil.
  - Crece: S/ 99, hasta 4 usuarios.
  - Avanza: S/ 199, con ventas y usuarios ilimitados.
  - Gastronómicos: S/ 149.
  
  Ofrece prueba gratis de 30 días (otra página dice 15). Incluye una tienda virtual en «alianza BCP pymes» y acceso a financiamiento del BCP. Funciona en la nube y necesita internet. — [Wally precios](https://soluciones.miwally.com/precios/); [Wally, tienda virtual alianza BCP](https://puntodeventa.wallypos.com/wally-tienda-virtual-alianza-bcp-pymes); [BCP pymes](https://www.viabcp.com/pymes/otros-servicios/facturacion-electronica); [Prestamype](https://www.prestamype.com/articulos/wally-pos-que-es-y-como-funciona)

**Loyverse y Kyte**
- [Dato comprobado, notas previas] Loyverse es un POS gratuito con modo offline limitado: sin red no permite devoluciones ni registrar clientes. — [Loyverse](https://help.loyverse.com/help/offline-work-of-pos)
- [No disponible] No encontré precios ni usuarios en Perú de Kyte ni de Loyverse, porque se acabó el cupo de búsquedas.

**POS verticales para restaurantes**
- [Estimación] Restaurant.pe cuesta desde S/ 390 al mes según Menuthere (2026), y Essence da S/ 390 para el plan Básico y S/ 650 para el Pro. Datos más viejos: S/ 350 y S/ 450 (Gestión), S/ 343 (ComparaSoftware) y «más de 300 clientes» en una nota de hace varios años. — [Menuthere](https://menuthere.com/en/best-online-ordering-systems/peru); [Essence](https://essence.pe/los-10-mejores-software-para-restaurantes-en-peru/); [ComparaSoftware](https://www.comparasoftware.pe/restaurant-pe); [Gestión (antigua)](https://gestion.pe/economia/empresas/restaurant-pe-simplifica-gestion-administracion-negocios-culinarios-chicos-grandes-222822-noticia/)
- [Declaración comercial] Fudo dice que más de 35.000 negocios en Latinoamérica operan con su sistema, sin costo de instalación ni permanencia. Capterra lo lista desde US$ 35 «por función» al mes (Avanzado) y US$ 45 (Pro). ComparaSoftware Perú da precios de S/ 1.350, 2.325 y 3.188 al mes, que no cuadran con Capterra y probablemente están mal. Según Scrampi, el sitio peruano de Fudo no publica facturación SUNAT. — [Fudo Perú](https://fu.do/es-pe/); [Capterra](https://www.capterra.com/p/241757/FUDO/); [ComparaSoftware](https://www.comparasoftware.pe/fudo); [Scrampi](https://scrampi.com/mejor-pos-restaurantes-peru/)
- [No disponible] No encontré datos de POS verticales para boticas ni ferreterías.

**Apps de fabricantes (abastecimiento de la bodega)**
- [Dato comprobado, notas previas] En una encuesta a 1.785 bodegas (marzo de 2026), el 60% usa más de dos plataformas para abastecerse. Diadía, de Alicorp, tiene unos 110 mil clientes. — [Gestión](https://gestion.pe/economia/empresas/bodegas-miran-estos-canales-para-surtirse-de-mercaderia-por-que-los-prefieren-noticia/); [Perú Retail](https://www.peru-retail.com/alicorp-canal-digital-ya-concentra-el-60-de-la-facturacion-de-su-negocio-tradicional/)

**WhatsApp Business**
- [Dato comprobado, visto en resumen] Datos de PRODUCE, «Las Mipyme en cifras 2024» (publicado en noviembre de 2025):
  - el 14,3% de las mipymes usa al menos una plataforma de mercado digital para vender;
  - solo el 6,6% vende por comercio electrónico;
  - en esas ventas, el medio de pago más usado es la transferencia en línea (76,2%);
  - WhatsApp es la red social más usada (43,0%), frente a Facebook (20,4%), sin precisar si se usa para vender.
  
  — [PRODUCE, Mipyme en cifras 2024](https://www.producempresarial.pe/wp-content/uploads/2025/11/La-Mipyme-en-Cifras-2024_.pdf)
- [Estimación] Según Sensor Tower, WhatsApp Business tenía unos 1,2 millones de usuarios activos semanales en Perú en el tercer trimestre de 2024. La cifra viene citada por un tercero en los resultados del buscador; no vi el informe original. — [Computer Weekly](https://www.computerweekly.com/es/cronica/Los-multiagentes-cobran-presencia-entre-las-mypes-peruanas); [IBO](https://ibo.pe/blog/whatsapp-business-en-peru-estrategias-y-exitos-pymes-para-2026/)
- [Estimación] Según IAB Perú, citada por Andina, el 72% de las mypes no está preparado para el comercio digital. — [Andina](https://andina.pe/agencia/noticia-cyber-wow-72-mypes-no-esta-preparado-para-comercio-digital-1071811.aspx)
- [Dato comprobado, visto en resumen] Desde el 1 de octubre de 2026, WhatsApp cobra por los mensajes de servicio en la API empresarial. No afecta a la app gratuita de WhatsApp Business. — [Gestión](https://gestion.pe/economia/empresas/whatsapp-cobrara-por-mensaje-a-empresas-como-impactara-en-sus-ventas-y-atencion-al-cliente-noticia/)
- [Estimación] Las cifras de que WhatsApp Business aumenta las ventas un 30% (una consultora en Gestión) o la conversión más de un 25% (Treble) son proyecciones comerciales, no mediciones. — [Gestión](https://gestion.pe/economia/uso-de-whatsapp-business-puede-aumentar-ventas-en-30-en-mypes-noticia/); [Calidad & Negocios](https://calidadynegocios.com/whatsapp-business-api-permite-el-crecimiento-de-las-pymes-peruanas/)

### Inferences
- [Inferencia] Los precios de referencia por escalón son estos: gratis o hasta US$ 10 al mes en las apps tipo cuaderno; S/ 49 a 199 + IGV al mes en un POS con facturación en la nube (Wally); alrededor de S/ 200 en Bsale (notas previas); S/ 390 o más en un POS de restaurante. Coddvisor tiene que caber en el escalón de S/ 49 a 199 con más valor en el dinero, o justificar un precio mayor con conciliación y contador.
- [Inferencia] Que Treinta haya pasado de gratis a pago y reciba quejas en App Store indica que monetizar solo con suscripción al micro es difícil. Eso respalda el modelo de ingresos por socios (D34).
- [Inferencia] WhatsApp es canal e interfaz, no competencia. La API cobra por mensaje desde octubre de 2026, así que los recordatorios de cobro y los avisos tienen costo variable y conviene configurarlos como dato por plan.

### Gaps
- Cuántos usuarios tienen en Perú Treinta, Kyte, Loyverse y Fudo.
- POS para boticas y ferreterías, y sus precios.
- Qué porcentaje de las MYPE vende por WhatsApp según una fuente oficial (INEI o PRODUCE).

## 4. Bancos: qué ofrecen BCP, Interbank, BBVA, Scotiabank y las cajas a las pymes en software y servicios no financieros

### Takeaway
Los dos bancos más grandes ya regalan o abaratan software de gestión a sus pymes **a través de aliados**: Interbank con Efact (facturación gratis hasta 100 comprobantes al mes) y BCP con Wally (POS y facturación en la nube con acceso a crédito BCP). Además, cada grupo controla sus propios rieles: Credicorp tiene Yape, Culqi y Niubiz; Interbank e IFS tienen Izipay, IzipayYa y Plin; BBVA tiene Openpay y el anticipo con cargo a las ventas en POS. Para Coddvisor, el banco es sobre todo un **canal probado** y, de paso, un competidor indirecto por medio de sus aliados.

### Cited Findings
- [Declaración comercial] **Interbank:** alianza con Efact para dar facturación electrónica gratis, hasta 100 comprobantes al mes por tiempo ilimitado. — [Interbank](https://interbank.pe/negocios/alianza-efact)
- [Dato comprobado, visto en resumen] **Interbank:** Izipay se usa también como red para distribuir productos de Interbank. — [Gestión](https://gestion.pe/economia/empresas/izipay-tambien-sera-usado-como-red-para-distribuir-productos-de-interbank-noticia/)
- [Declaración comercial] **Interbank:** IzipayYa es una cuenta de negocios gratis, con QR para todas las billeteras. — [iziya.pe](https://iziya.pe/empresas/)
- [Declaración comercial] **BCP:** su página de pymes, en «otros servicios / facturación electrónica», lleva a Wally, un POS en la nube con facturación incluida y 30 días de prueba gratis. Wally ofrece una tienda virtual en «alianza BCP pymes» y facilidades de financiamiento del BCP. Según un tercero, Wally POS S.A.C. trabaja en alianza con Credicorp. — [BCP](https://www.viabcp.com/pymes/otros-servicios/facturacion-electronica); [Wally](https://puntodeventa.wallypos.com/wally-tienda-virtual-alianza-bcp-pymes); [Prestamype](https://www.prestamype.com/articulos/wally-pos-que-es-y-como-funciona)
- [Declaración comercial] **BCP:** el servicio bancario de cobranza de letras y facturas es distinto del software. — [BCP Empresas](https://www.viabcp.com/empresas/cobranzas-y-pagos/cobranzas/cobranza-de-letras-y-facturas)
- [Dato comprobado, notas previas] **BBVA:** ofrece un anticipo que se paga con parte de las ventas diarias en terminales Izipay o Niubiz. — [BBVA](https://www.bbva.pe/empresas/productos/financiamiento/prestamos-comerciales/anticipo-pos.html)
- [No disponible] **BBVA:** no encontré facturación gratuita para pymes en Perú. Interfacturas e Interbanking son de BBVA Argentina y no aplican a Perú.
- [Declaración comercial] **BBVA:** su app tiene más de 3 millones de clientes activos en Perú, según el titular. — [BBVA Perú](https://www.bbva.com/es/pe/innovacion/la-aplicacion-de-bbva-supera-los-3-millones-de-clientes-activos-en-peru-y-se-consolida-como-el-principal-canal-transaccional/)
- [No disponible] **Scotiabank, Mibanco y las cajas municipales:** no encontré ninguna oferta de software o servicio no financiero para pymes.

### Inferences
- [Inferencia] Los bancos ya probaron cómo llevar software a la pyme: no lo construyen, lo ponen en su vitrina con un aliado y lo atan al crédito. Coddvisor podría ocupar el lugar de Wally o Efact en otro banco o en una caja municipal. Su ventaja frente a ellos sería el «expediente completo» del negocio: efectivo, Yape, stock, compras y comprobantes aceptados.
- [Inferencia] Credicorp ya tiene billetera, adquirente, pasarela y un POS aliado. Es el grupo con más capacidad para armar una suite pyme propia. Por eso es la amenaza estratégica más seria y, al mismo tiempo, el socio más difícil de conseguir.
- [Hipótesis] Las cajas municipales y Mibanco, que atienden al microempresario y no tienen una oferta de software visible, podrían ser socios más alcanzables que BCP o Interbank. Hay que validarlo.

### Gaps
- Las condiciones comerciales entre Wally y BCP, y entre Efact e Interbank (si el banco paga, si hay comisión por crédito, cuántas pymes lo usan).
- La oferta no financiera de Scotiabank, Mibanco, BanBif y las cajas municipales.

## 5. Datos de los rieles de pago: Yape y Plin, interoperabilidad y QR del BCRP, aceptación de tarjetas y uso de efectivo

### Takeaway
El efectivo pasó de cerca del 95% al **64% de los pagos cotidianos** en cinco años, según el gerente general del BCRP (2026). Ya no domina tanto, pero sigue siendo mayoría en alimentos, en provincias y en los hogares de menos ingresos. Los adultos con billetera digital pasaron de 46,4% (2024) a 56,5% (2025). Entre 2026 y 2027, el BCRP cambia las reglas del comercio:
- transferencias inmediatas obligatorias por alias y QR entre todas las entidades (Circular 0017-2026);
- regulación del servicio de aceptación de pagos con QR, desde el 1 de enero de 2027 (Circular 0026-2026);
- un estándar único «QR Perú», con inscripción hasta el 31 de diciembre de 2026 y adecuación hasta el 30 de junio de 2027 (Circular 0028-2026);
- la red TAPP, con piloto en diciembre de 2026.

Para la MYPE, eso significa un solo QR que recibe de todas las billeteras. La pregunta deja de ser con qué billetera cobra el negocio y pasa a ser cómo se concilia lo cobrado.

### Cited Findings
**Efectivo y pagos digitales**
- [Dato comprobado, visto en resumen] Paul Castillo, gerente general del BCRP: el efectivo en los pagos cotidianos bajó de alrededor de 95% a 64% en cinco años. — [RPP](https://rpp.pe/economia/economia/bcr-uso-de-efectivo-para-pagos-cotidianos-cayo-de-95-a-64-en-cinco-anos-pero-todavia-es-importante-noticia-1702254); [Cuánto está el dólar](https://cuantoestaeldolar.pe/noticias/uso-de-efectivo-baja-a-64-mientras-pagos-digitales-se-disparan-en-peru/)
- [Dato comprobado, visto en resumen] Los pagos digitales por adulto subieron de 90 en 2021 a 625 en 2025, según la nota informativa del BCRP de enero de 2026. Hay otras dos cifras: Castillo habló de 665 en 2025 y 767 a junio de 2026, y el Indicador de Pagos Digitales registró 591 per cápita en el primer semestre de 2025. Son indicadores distintos y no se deben mezclar. — [BCRP, nota informativa 2026-01-04](https://www.bcrp.gob.pe/docs/Transparencia/Notas-Informativas/2026/nota-informativa-2026-01-04.pdf); [RPP](https://rpp.pe/economia/economia/bcr-uso-de-efectivo-para-pagos-cotidianos-cayo-de-95-a-64-en-cinco-anos-pero-todavia-es-importante-noticia-1702254)
- [Dato comprobado, visto en resumen] Según la ENAHO, citada por el BCRP, los adultos que dicen tener billetera digital pasaron de 46,4% en 2024 a 56,5% en 2025. El efectivo sigue predominando en la compra de alimentos y en los hogares de menos ingresos, y la penetración de las billeteras en provincias sigue siendo relativamente baja. — [RPP](https://rpp.pe/economia/economia/bcr-uso-de-efectivo-para-pagos-cotidianos-cayo-de-95-a-64-en-cinco-anos-pero-todavia-es-importante-noticia-1702254); [Infomercado](https://infomercado.pe/la-guerra-entre-el-efectivo-y-lo-digital-realmente-los-billetes-estan-desapareciendo-de-la-economia-diaria/)
- [Declaración comercial] Más de 3,5 millones de peruanos usan el piloto de dinero digital del BCRP (BiPay), según el titular de la nota. En agosto de 2025, las recargas en efectivo eran el 10% del total nacional y el 14% en las regiones menos bancarizadas. — [Gana Más](https://revistaganamas.com.pe/mas-de-3-5-millones-de-peruanos-ya-utilizan-el-dinero-digital-del-bcrp/); [Microfinanzas](https://microfinanzas.pe/bipay-cumple-un-ano-de-piloto-y-el-peru-acelera-su-carrera-hacia-los-pagos-digitales/)

**Interoperabilidad y QR**
- [Dato comprobado, notas previas, visto en resumen] La fase 1 de interoperabilidad (Yape y Plin) superó los 131 millones de transacciones en junio de 2025. Los pagos con QR en comercios pasaron de 12,7 millones (diciembre de 2023) a 26,7 millones (diciembre de 2024). — [BCRP, estrategia de interoperabilidad 2025](https://www.bcrp.gob.pe/docs/Sistema-Pagos/articulos/estrategia-de-interoperabilidad-2025-1.pdf); [BCRP, informe del sistema de pagos y fintech 2025](https://www.bcrp.gob.pe/docs/sistema-de-pagos/reportes/2025/informe-sistema-de-pagos-y-fintech-2025-1.pdf)
- [Dato comprobado, visto en resumen] La Circular 0017-2026-BCRP (15 de julio de 2026) obliga a bancos, cajas, billeteras y fintech a aceptar transferencias inmediatas entre sí por alias (DNI, celular) y QR. Entró en vigor a los 60 días, y las multas llegan hasta 120 UIT. — [Exitosa](https://www.exitosanoticias.pe/actualidad/el-bcrp-oficializo-reglamento-pagos-inmediatos-alias-qr-transferencias-digitales-n179610/amp); [Perú Retail](https://www.peru-retail.com/bcrp-establece-que-bancos-permitan-transferencias-inmediatas-con-qr-dni-y-celular-entre-usuarios/)
- [Dato comprobado, visto en resumen] La Circular 0026-2026-BCRP regula el Servicio de Aceptación de Pagos. Apunta a quien contrata con la bodega y le liquida el dinero, no a la billetera, y exige interoperabilidad en los pagos por alias y QR. Rige desde el 1 de enero de 2027. Las notas previas registran que fija una liquidación en 48 horas hábiles desde 2027. — [Infobae, 4 oct 2026](https://www.infobae.com/peru/2026/10/04/compras-en-la-bodega-con-qr-el-bcr-acaba-de-cambiar-las-reglas-sobre-como-se-procesan-los-pagos/); [La República, 4 oct 2026](https://larepublica.pe/economia/2026/10/04/bcrp-fijan-nuevas-reglas-en-pagos-digitales-para-proteger-el-dinero-de-los-comercios-desde-2027-hnews-107368)
- [Dato comprobado, visto en resumen] La Circular 0028-2026-BCRP crea el estándar QR Perú, para que el comercio reciba pagos de distintas aplicaciones y billeteras. La inscripción en el Registro QR Perú vence el 31 de diciembre de 2026 y la adecuación de sistemas el 30 de junio de 2027. — [La Cámara (CCL)](https://lacamara.pe/bcrp-aprueba-estandar-qr-peru-para-facilitar-pagos-digitales/); [Perú Retail](https://www.peru-retail.com/bcr-establece-nuevo-estandar-qr-peru-para-impulsar-la-interoperabilidad-de-los-pagos-digitales/)
- [Estimación] TAPP tendrá un piloto en diciembre de 2026 con 20 entidades. Es una red compartida que reemplaza parte de las conexiones bilaterales entre bancos y billeteras. — [Open Hub News](https://ec2-18-101-89-30.eu-south-2.compute.amazonaws.com/ln-una-nueva-infraestructura-de-pagos-interoperables-en-peru/); [Infobae, 28 oct 2026](https://www.infobae.com/peru/2026/10/28/tapp-la-nueva-red-del-bcrp-que-pondra-a-prueba-la-infraestructura-de-bancos-y-fintech-estan-preparados/)
- [Estimación] Las fuentes de prensa no coinciden en las fechas ni en los números de las circulares. Hay que confirmar en bcrp.gob.pe, que no resolvió en esta sesión.

**Aceptación de tarjetas**
- [Declaración comercial] Izipay tenía más de 1,2 millones de comercios (2023), Niubiz unos 500 mil con terminal (sin fecha) y afilia entre 5.000 y 7.000 al mes. Ver la sección 2.
- [No disponible] No encontré qué porcentaje de las MYPE acepta tarjetas, ni datos de ASBANC o de la SBS sobre aceptación.

### Inferences
- [Inferencia] Con el 64% de los pagos en efectivo y el 56,5% de los adultos con billetera, la caja de la MYPE es mixta por mucho tiempo. Un sistema que concilie bien el efectivo y el QR a la vez tiene un problema real que resolver, y ese problema no lo resuelve ninguna app de un solo riel.
- [Inferencia] Desde 2027, la Circular 0026 (liquidación regulada) y el QR Perú hacen más predecibles los flujos de cobro. Eso facilita la conciliación automática, siempre que el proveedor de aceptación entregue los datos. Es buen momento para cerrar acuerdos de datos con los adquirentes.
- [Hipótesis] El registro QR Perú puede crear un nuevo tipo de «proveedor del servicio de aceptación» al que Coddvisor podría conectarse, o asociarse, para generar QR dinámicos ligados a la venta. Hay que leer la circular.

### Gaps
- Las circulares completas del BCRP (0017, 0026 y 0028 de 2026) y el Reporte del Sistema de Pagos de marzo de 2026: bcrp.gob.pe no resolvió.
- Las cifras de 2025 y 2026 de usuarios y comercios por billetera según el BCRP, y el volumen de QR en comercios en 2025.
- Datos de ASBANC y de la SBS sobre aceptación de tarjetas entre las MYPE.

## 6. El contador externo como sustituto del sistema

### Takeaway
Según la ENAHO 2025, el **77,1% de las mypes no lleva registros de cuentas** y solo el **3,7%** usa libros contables o un sistema contable completo. Para el informal, el «sistema» es la memoria, el cuaderno y el historial de Yape. Para el formal, el «sistema» es el contador externo, que trabaja con software de escritorio (Contasis, Concar, Starsoft) y con las propuestas del SIRE. No encontré cifras de cuántas MYPE contratan contador ni de qué les pide cada mes.

### Cited Findings
- [Dato comprobado, visto en resumen] ENAHO 2025, según ComexPerú: el 77,1% de las mypes no lleva registros de cuentas y el 3,7% usa libros contables o un sistema completo de contabilidad. Las mypes son el 99,6% de los negocios y emplean al 43,4% de la PEA. — [ComexPerú](https://www.comexperu.org.pe/articulo/nuevas-medidas-para-las-mypes-que-retos-quedan-pendientes)
- [Estimación] Una tesis de 2025 en Andahuaylas, con una muestra pequeña y local, encontró que el 90% de las empresas no tiene conocimiento formal de contabilidad gerencial. — [Studocu](https://www.studocu.com/pe/document/instituto-de-educacion-superior-tecnologico-publico-jose-maria-arguedas-sicaya/conta-gerencial/tesis-de-contabilidad-gerencial-en-mypes-decisiones-estrategicas-2025/134600498)
- [Dato comprobado, notas previas] Contasis, con 22 años en el mercado, lanzó «Darwin IA» en setiembre de 2026 para estudios contables: revisa los XML y PDF contra el SIRE. CONCAR (Real Systems) se presenta como líder, y Starsoft es otro proveedor. — `competencia_latam_y_peru.md`, sección 1.
- [Dato comprobado, notas previas] Nubefact tiene un programa de reseller para contadores. En la práctica, el contador ya funciona como canal de los facturadores. — [Nubefact Reseller OSE](https://www.nubefact.com/ose-para-proveedores)
- [Dato comprobado] Desde junio de 2026, el SIRE es obligatorio para los registros de quien adquiere la obligación de llevarlos (ver notas previas, sección 4). Ese cambio lleva el trabajo del contador hacia validar la propuesta de SUNAT y lo aleja de digitar.

### Inferences
- [Inferencia] El contador decide la compra en el formal. Si el sistema no le entrega lo que necesita (ventas y compras cuadradas contra el SIRE, detracciones con constancia, comisiones de los adquirentes), recomienda su propio software o sigue con Excel. Coddvisor tiene que tratarlo como un usuario de primera clase y como canal, que es lo que ya propone D26.
- [Inferencia] Que el 77,1% no lleve registros quiere decir que el sustituto principal del ERP en la micro no es otro software: es no llevar cuentas. La barrera es de hábito y de valor percibido, no de funciones.
- [Hipótesis] El SIRE y la IA de los software contables (Darwin IA) bajan el trabajo de digitar del contador. Eso puede hacerlo más abierto a recomendar un sistema que le llegue con los datos limpios, o más defensivo con su tarifa. Hay que validarlo con dos o tres estudios contables.

### Gaps
- Cuántas MYPE contratan un contador externo, cuánto le pagan y qué le entregan (cuaderno, Excel, comprobantes, extractos).
- Cuántos contadores colegiados y estudios contables hay en Perú.
- Cuota de mercado de Contasis, Concar y Starsoft entre los estudios.

## 7. Implicancias para Coddvisor: amenaza, canal o socio, y qué APIs existen

### Takeaway
Ningún sustituto cubre a la vez el efectivo, el QR, la tarjeta, la detracción, el stock y el paquete para el contador. Cada uno es dueño de una parte. La amenaza más seria es **Credicorp**: tiene Yape, Culqi y Niubiz, un POS aliado (Wally) y el crédito, así que podría armar una suite. Los **canales probados** son el banco que ofrece software aliado (BCP con Wally, Interbank con Efact) y el contador. Los **socios de integración obvios** son los PSE/OSE y las pasarelas con API pública (Culqi y Nubefact, ambos documentados).

### Cited Findings
Clasificación por categoría (cada fila resume las secciones anteriores):

| Categoría | Precio de referencia | Rol para Coddvisor | Por qué |
|---|---|---|---|
| Herramientas gratuitas de SUNAT (SEE-SOL, app Emprender, SFS) | S/ 0 | Sustituto en emisión; ni canal ni socio | Fijan el precio cero de «emitir» ([SUNAT](https://emprender.sunat.gob.pe/acciones-contribuyente/formalizacion/app-emprender)) |
| PSE/OSE (Nubefact, Efact y otros) | S/ 0 a 70 al mes | Socio de integración; competidor solo en «solo emitir» | Nubefact: API TXT-JSON y web service OSE con programa de reseller ([Nubefact](https://www.nubefact.com/ose-para-proveedores)) |
| Adquirentes y pasarelas (Izipay, Niubiz, Culqi, Mercado Pago, Openpay) | 3,29% a 3,79% + fijo + IGV con tarjeta | Socio de conciliación y cobro; canal posible; amenaza media si suman facturación o POS | Culqi: API de links documentada ([Culqi](https://apidocs.culqi.com/)); Niubiz: más de 60 alianzas ([Gestión](https://gestion.pe/economia/empresas/las-apuestas-de-niubiz-para-expandir-los-pagos-digitales-en-las-micro-y-pequenas-empresas-noticia/)) |
| Billeteras (Yape, Plin) e IzipayYa | 0% (IzipayYa) o 2,95% (Yape Empresa) | Riel a conciliar; amenaza por la relación con el comercio y el crédito | 17 millones de usuarios activos al mes y más de 6 millones con préstamo ([Gestión](https://gestion.pe/tu-dinero/yape-alcanza-los-17-millones-de-usuarios-activos-en-que-se-enfocara-ahora-noticia/)) |
| Bancos | Software aliado gratis o subsidiado | Canal principal; competidor indirecto por sus aliados | BCP con Wally ([BCP](https://www.viabcp.com/pymes/otros-servicios/facturacion-electronica)); Interbank con Efact ([Interbank](https://interbank.pe/negocios/alianza-efact)) |
| Apps tipo cuaderno y POS (Treinta, Loyverse, Wally, Fudo, Restaurant.pe) | Gratis a S/ 390 o más al mes | Competidor directo en el escalón bajo | Treinta cobra US$ 9,99 al mes ([Treinta](https://treinta.co/)); Wally cuesta S/ 49 a 199 + IGV ([Wally](https://soluciones.miwally.com/precios/)) |
| WhatsApp Business | App gratis; API cobra por mensaje desde el 1 de octubre de 2026 | Canal e interfaz | Es la red más usada por las mipymes, con 43% ([PRODUCE](https://www.producempresarial.pe/wp-content/uploads/2025/11/La-Mipyme-en-Cifras-2024_.pdf)) |
| Contador externo | Honorario mensual (no disponible) | Prescriptor y canal; sustituto en el formal | El 3,7% usa libros o un sistema contable ([ComexPerú](https://www.comexperu.org.pe/articulo/nuevas-medidas-para-las-mypes-que-retos-quedan-pendientes)) |

APIs públicas:
- [Dato comprobado, visto en resumen] **Culqi:** API REST documentada con sandbox y links de pago. — [apidocs.culqi.com](https://apidocs.culqi.com/)
- [Dato comprobado, notas previas] **Nubefact:** integración TXT-JSON (API REST) y web service OSE para resellers. — [Nubefact precios](https://www.nubefact.com/precios); [Nubefact Reseller OSE](https://www.nubefact.com/ose-para-proveedores)
- [Dato comprobado, notas previas] **Odoo:** envía los CPE a un OSE (Digiflow) por IAP. Muestra que un ERP puede tercerizar el OSE. — [Odoo 18 Perú](https://www.odoo.com/documentation/18.0/es/applications/finance/fiscal_localizations/peru.html)
- [No disponible] **Izipay, Niubiz, Mercado Pago Perú y Openpay:** no revisé su documentación de API en esta sesión, porque se agotó el cupo de búsquedas. Las notas previas ya marcaban como pendiente confirmar la firma de los webhooks y la idempotencia.
- [No disponible] **Yape Empresa y Plin:** no encontré una API pública oficial para comercios (igual que en las notas previas).

### Inferences
- [Inferencia] **Amenazas.**
  - Credicorp, si une Yape Empresa, Niubiz o Culqi y Wally en un solo producto para el negocio con crédito incluido.
  - Siigo con Bsale, por el lado del ERP; lo cubre otro investigador.
  - Las apps tipo cuaderno, porque fijan la expectativa de «gratis o casi gratis».
- [Inferencia] **Canales.**
  - Bancos y cajas que ya ponen software aliado en su vitrina.
  - Contadores, con un programa de socios.
  - Adquirentes con programas de alianzas (Niubiz habla de más de 60).
  - Los distribuidores medianos, por la red entre negocios (ya está en el informe de arquitectura).
- [Inferencia] **Socios de integración.**
  - Un PSE/OSE con API y reseller (Nubefact es el más documentado).
  - Culqi, para links de pago y QR.
  - Los adquirentes, para importar liquidaciones.
  - Desde 2027, los proveedores del servicio de aceptación regulados por la Circular 0026 y el QR Perú.
- [Hipótesis] La posición más defendible frente a todos estos sustitutos es «el libro del dinero del negocio»: concilia todos los rieles, el efectivo y la detracción, y le llega listo al contador. Ninguno de los actores de pagos tiene incentivo para mostrar los rieles de sus competidores, y un software neutral sí.

### Gaps
- Documentación de API, firma de webhooks y reportes de liquidación descargables de Izipay, Niubiz, Mercado Pago Perú y Openpay.
- Términos de los programas de alianzas de Niubiz e Izipay, y de los programas de bancos con software de terceros.
- Si Credicorp tiene algún anuncio público de un producto de gestión propio para negocios (más allá de Yape Empresa y Wally): no lo encontré, pero la búsqueda fue limitada.
