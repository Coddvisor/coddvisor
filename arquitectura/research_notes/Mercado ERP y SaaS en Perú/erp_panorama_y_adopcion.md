# Panorama del mercado ERP en el Perú: mapa de proveedores, tamaño, adopción, razones de la no adopción, costos y empuje regulatorio

> Notas de investigación para Coddvisor. Fecha de corte: 30 de noviembre de 2026. Los datos anteriores a 2024 llevan su año.
>
> **Límites de esta sesión (léase antes de usar las cifras).**
> - El presupuesto compartido de búsquedas web se agotó después de unas 17 consultas.
> - La descarga directa de páginas falló para todos los dominios que se probaron: odoo.com, gob.pe, softland.com y sunat.gob.pe. Aparecen como "fuera de la red permitida" de la sesión.
> - Por eso, los datos nuevos de esta sesión vienen del **resumen que entrega el buscador** de cada página, no de la página leída entera. Lo indico con "(vía resumen de buscador)".
> - Los datos tributarios y los precios de Siigo, Alegra, Defontana, Nubefact y otros vienen de las notas del 18-nov-2026 de la carpeta `Arquitectura fundacional de Coddvisor` (`competencia_latam_y_peru.md`, `verificacion_peru_tributario.md`, `configurabilidad.md`) y del informe `Referencia de diseño y primer alcance.md`. Aquí no se repiten sus fichas: solo se reusan los datos que hacen falta para el mapa, los costos y la regulación.
>
> **Qué significa cada etiqueta en estas notas.**
> - **[Dato comprobado]**: está en una fuente primaria o en un tercero confiable con fecha. Si la página no se abrió, se aclara.
> - **[Declaración comercial]**: lo afirma el propio proveedor o su socio.
> - **[Estimación]**: cifra de un tercero que modela o proyecta, o rango propio con su método.
> - **[Inferencia]**: conclusión propia a partir de datos citados.
> - **[Hipótesis]**: supuesto sin evidencia directa.
> - **[No disponible]**: no se encontró el dato.

## 1. Mapa de proveedores de ERP y software de gestión presentes en el Perú, con su clasificación

### Takeaway
El mercado peruano tiene cinco capas, y ninguna ofrece un sistema de gestión en la nube pensado de origen para la micro y pequeña empresa peruana con cobros, detracciones y caja en el centro.
1. **ERP globales** (SAP Business One, Dynamics 365 Business Central, NetSuite, Odoo). Se venden por socios locales y necesitan localización peruana de terceros.
2. **Suites regionales en la nube** (Siigo con Kame y Bsale, Alegra, Defontana, Ofisis de Grupo Softland). Están en plena consolidación alrededor de Siigo.
3. **Software peruano de la era de escritorio**, que vende al contador (CONCAR, Contasis, Starsoft).
4. **Verticales peruanos que dominan su nicho**: S10 en construcción y Nisira en agro.
5. **Facturadores y PSE/OSE baratos** (Nubefact, Facturalo, Emito, eFacturando). Son la puerta de entrada real de la mype.

Se listan 47 nombres con fuente. Más de la mitad son implementadores, no dueños de producto.

### Cited Findings

**Tabla maestra.** Abreviaturas de la columna "Tipo": P = producto propio; I = implementador, revendedor o socio de un ERP de terceros; F = facturador o PSE/OSE. Cuando el origen, el segmento o el despliegue no aparecieron en la fuente, se marcan "no verificado".

*A. ERP y suites con producto propio, globales y regionales*

| # | Nombre | Origen | Tipo | Segmento | Generalista o vertical | Despliegue | Precio publicado | Etiqueta | Fuente |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Siigo | Colombia (respaldo de Accel-KKR) | P | Micro y pequeña | Generalista: facturación, contabilidad y POS | Nube | Por año, sin IGV: Nube Facturador US$200; Emprendedor US$420; Contador US$500; Premium US$1.200. POS aparte: US$250, 400 y 600 | [Dato comprobado] página del proveedor, nov-2026, tomado de las notas previas | [siigo.com/peru](https://www.siigo.com/peru/) |
| 2 | Bsale (de Siigo desde oct-2026) | Chile | P | Micro y pequeña, cadenas de 1 a 25 locales | Vertical retail: POS, multi-tienda, e-commerce | Nube ("100 % online") | "Poco más de S/ 200" al mes, sin precisar plan. App de Shopify: US$0, 20, 40 y 60 al mes | [Declaración comercial] | [La República, 4-sep-2025](https://larepublica.pe/economia/2025/09/04/bsale-busca-digitalizar-a-2000-pymes-en-peru-y-facturar-us15-millones-en-2025-hnews-136872); [Shopify](https://apps.shopify.com/bsale-peru); [Forbes Chile, 8-oct-2026](https://forbes.cl/negocios/2026-10-08/siigo-adquiere-la-firma-chilena-bsale-y-anuncia-inversiones-por-us100-millones-en-latinoamerica/) |
| 3 | Kame ERP (de Siigo desde jun-2025) | Chile | P | Pequeña y mediana | Generalista | Nube | No publica PEN. Promoción "KAME FREE" para mypes | [Dato comprobado] contrato peruano emitido por Soluciones Kame Perú S.A.C. | [La Cámara](https://lacamara.pe/?p=520); [Contrato Kame Perú](https://www.kame.pe/wp-content/uploads/2023/12/Contrato-Estandar-Kame-ERP.pdf); [Valora Analitik, 3-jun-2025](https://www.valoraanalitik.com/el-software-conteble-siigo-adquiere-a-empresa-chilena-kame/) |
| 4 | Alegra | Colombia | P | Micro y pequeña | Generalista; POS y nómina se cobran aparte | Nube | No publica PEN. Colombia: COP 74.900 a 319.900 al mes | [Dato comprobado] directorio de terceros, 11-nov-2026 | [GuíadeSoftware](https://www.guiadesoftware.com/software/alegra); [Alegra Perú](https://blog.alegra.com/peru/facturacion-electronica-en-la-nube/) |
| 5 | Defontana | Chile (en el Perú desde 2012) | P | Pequeña a mediana | Generalista: incluye producción, POS y nómina vía Zenda | Nube | En el Perú, a cotización. En Chile: 1,5 UF (contable) y 2,5 UF (ERP) al mes + IVA. Implementación aparte | [Dato comprobado] directorio de terceros, 11-nov-2026 | [GuíadeSoftware](https://www.guiadesoftware.com/software/defontana) |
| 6 | Ofisis (marca de Grupo Softland) | Grupo Softland, que dice estar en 20 países y tener más de 40 años; sede del grupo no verificada | P | Mediana y grande, por los clientes citados (Furukawa, BioPro Perú, Comercial Conte, Wiraccocha) | Generalista: ERP más recursos humanos | Nube por suscripción mensual y on-premise | No publicado | [Declaración comercial] (vía resumen de buscador) | [Softland Perú, 8-may-2025](https://softland.com/pe/proveedores-erp-peru/); [Softland Perú, guía ERP](https://softland.com/pe/guia-software-erp-negocios-peruanos/); [Gestión](https://gestion.pe/tecnologia/peru-potencial-desarrollo-software-dedicado-sector-empresarial-117244-noticia/) |
| 7 | Odoo | Bélgica | P, open core; venta directa y por socios | Todos los tamaños | Generalista modular. Localización peruana oficial: contabilidad, CPE, RVIE/RCE/PLE, GRE y POS | Nube (Odoo Online y Odoo.sh) y on-premise | One App Free. Standard ~US$8,95–11,20 y Custom ~US$16,40–20,40 por usuario al mes. Implementación aparte. Cada CPE consume un crédito IAP (1.000 gratis por base nueva) | [Dato comprobado] documentación y precios oficiales, notas previas | [odoo.com/pricing](https://www.odoo.com/pricing); [Odoo 19, Perú](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html) |
| 8 | Nubox | Chile | P | Micro y pequeña | Contabilidad, facturación y remuneraciones | Nube | No disponible | [No disponible] Planeaba entrar al Perú en 2022; no se confirmó que opere aquí | [Valora Analitik, 13-jul-2021](https://www.valoraanalitik.com/nubox-concentrara-expansion-en-colombia-y-peru/) |
| 9 | SAP Business One | Alemania | P, solo por socios | Pequeña y mediana | Generalista | On-premise o nube alojada por terceros (p. ej., Skyone) | No publicado en el Perú | [Dato comprobado] caso publicado por SAP con un socio peruano, ene-2026 (vía resumen de buscador) | [SAP, caso ChemiFabrik](https://www.sap.com/assetdetail/2026/01/7c4c513b-3a7f-0010-bca6-c68f7e60039b.html); [Skyone, Grupo Ramo](https://www.skyone.solutions/en/cases/consulting-branch/) |
| 10 | Microsoft Dynamics 365 Business Central | EE. UU. | P, por socios | Pequeña y mediana | Generalista | Nube SaaS | No publicado en PEN. La localización peruana es de terceros: AlfaPeople, COSMO Consult, LLB | [Dato comprobado] fichas de localización 2025–2026 (vía resumen de buscador) | [AlfaPeople, mar-2026](https://alfapeople.com/wp-content/uploads/2026/03/AlfaPeople_Peru-BC_V2_es.pdf); [COSMO Consult](https://docs.cosmoconsult.com/es-es/business-central/peruvian-localization/doc.pdf) |
| 11 | Oracle NetSuite | EE. UU. | P, por socios | Mediana; pequeña en expansión [Inferencia] | Generalista | Nube | No publicado. Implementación "en promedio entre 4 y 6 meses", según un socio | [Declaración comercial] | [Portal ERP, LatamReady 2025](https://portalerp.com/pe/noticia/latamready-confirma-participacion-en-el-erp-summit-peru-2025) |

*B. Software peruano: ERP, contable y vertical*

| # | Nombre | Origen | Tipo | Segmento | Generalista o vertical | Despliegue | Precio publicado | Etiqueta | Fuente |
|---|---|---|---|---|---|---|---|---|---|
| 12 | CONCAR (Real Systems) | Perú | P | Contadores y pymes | Contable | No verificado en esta sesión | No publicado | [Declaración comercial]: "el software contable líder en el Perú" | [La Cámara](https://lacamara.pe/?p=283) |
| 13 | Contasis | Perú (22 años en el mercado) | P | Contadores y estudios contables | Contable, más "Darwin IA" (sep-2026), que cruza XML y PDF contra el SIRE | No verificado | Tarifa fija sin costo por tokens; monto no publicado | [Declaración comercial] | [Ecosistema Startup, 26-sep-2026](https://ecosistemastartup.com/contasis-lanza-darwin-ia-70-menos-tareas-para-contadores/) |
| 14 | Starsoft | Perú (San Miguel, Lima; fundada en 1998; 51 o más empleados) | P | Pequeña y mediana [Inferencia] | Generalista ERP | No verificado | No publicado | [Dato comprobado] figura en el padrón de PSE de SUNAT (vía resumen de buscador) | [Brandfetch](https://brandfetch.com/starsoft.com.pe.md); [Padrón PSE SUNAT](https://www.sunat.gob.pe/orientacion/padrones/pse/ProveedoresServiciosElectronicos-PSE.pdf) |
| 15 | Nisira ERP | Perú (Trujillo) | P | Pequeña y mediana. En 2010, la mayoría de sus clientes facturaba US$1–1,5 M al año | Vertical agro y agroexportación, con módulos generales | No verificado | En 2010, el precio dependía del número de licencias y de las horas de instalación | [Dato comprobado] figura en el padrón PSE; [Dato de 2010]; tesis que lo eligen para un fundo y una cooperativa | [Agraria, 11-nov-2010](https://agraria.pe/noticias/software-de-gestion-un-paso-mas-al-desarrollo-sostenible-889); [Padrón PSE SUNAT](https://www.sunat.gob.pe/orientacion/padrones/pse/ProveedoresServiciosElectronicos-PSE.pdf); [Tesis UDEP](https://pirhua.udep.edu.pe/bitstream/handle/11042/2043/ING_541.pdf) |
| 16 | S10 (Presupuestos S10 – ERP) | Perú | P | Constructoras y sector público | Vertical construcción: costos y presupuestos | Licencias por módulo | En un informe técnico de SUNAT de 2023: soporte o actualización por un año = 4.176,00, moneda por confirmar. Un competidor dice "desde ~US$80 al mes" | [Dato comprobado] informe técnico de SUNAT (vía resumen de buscador); [Declaración comercial] de competidor | [SUNAT, Informe 025-2023-1U4100](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf); [SUNAT, ITPES-000062-2025](https://www.sunat.gob.pe/cuentassunat/adquisiciones/compatibilizacion/2025/ITPES-000062-2025-1U5300.pdf); [OneEstimate](https://oneestimate.ai/es/blog/mejores-software-presupuestos-construccion) |
| 17 | ConstrucSoft (Valor Ganado) | No verificado | P | No verificado | Vertical construcción | No verificado | No visto | [Dato comprobado] SUNAT lo evaluó frente a S10 en 2023 | [SUNAT, Informe 025-2023](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf) |
| 18 | Quark (Costos y Presupuestos) | No verificado | P | No verificado | Vertical construcción | No verificado | No visto | [Dato comprobado] misma evaluación de SUNAT | [SUNAT, Informe 025-2023](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf) |
| 19 | pyArq Presupuestos | No verificado | P, de uso libre | No verificado | Vertical construcción | No verificado | Gratuito | [Dato comprobado] misma evaluación de SUNAT | [SUNAT, Informe 025-2023](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf) |
| 20 | Restaurant.pe | Perú (startup) | P | Micro y pequeña | Vertical restaurantes: POS y gestión administrativa | Nube (SaaS) | No publica PEN; la página de precios que aparece es la de México | [Declaración comercial]. Reseñas: 2,9 en Trustpilot y 1,9/5 con 5 opiniones en ComparaSoftware, con quejas por la impresión de tickets | [Serchen](https://www.serchen.com/company/restaurant-pe); [Trustpilot](https://au.trustpilot.com/review/restaurant.pe); [ComparaSoftware](https://www.comparasoftware.com/restaurant-pe) |
| 21 | Mesakloud | No verificado; se presenta como POS para restaurantes "en Perú" | P | Micro y pequeña | Vertical restaurantes: mesas, cocina, delivery, inventario y CPE SUNAT | Nube | Prueba gratis; precio no visto | [Declaración comercial] | [Product Hunt](https://www.producthunt.com/products/mesakloud) |
| 22 | Aldelo (Cloud POS) | No verificado | P | Pequeña | Vertical restaurantes | Nube | No visto | [Declaración comercial]: tiene una página específica para el Perú | [Aldelo Perú](https://www.aldelo.com/restaurant-pos-peru.html) |
| 23 | ERPagro | No verificado | P | Pequeña y mediana; cooperativas | Vertical agroalimentario, "de la semilla al mercado" | No verificado | No visto | [Dato comprobado] ficha en el observatorio de la FAO. **Presencia en el Perú no confirmada** | [FAO Agritech Observatory](https://agritechobservatory.review.fao.org/ru/erpagro) |

*C. Facturadores y PSE/OSE: sustitutos parciales y puerta de entrada*

| # | Nombre | Origen | Tipo | Segmento | Generalista o vertical | Despliegue | Precio publicado | Etiqueta | Fuente |
|---|---|---|---|---|---|---|---|---|---|
| 24 | Nubefact | Perú | F (PSE y OSE, con reventa de marca blanca) | Micro y pequeña | Emisión de CPE: factura, boleta, notas, GRE, retención y percepción | Nube y API REST | S/ 70 al mes (S/ 700 al año) con IGV, hasta 500 documentos al mes, con certificado incluido. Validación OSE: S/ 40 al mes | [Dato comprobado] | [nubefact.com/precios](https://www.nubefact.com/precios) |
| 25 | Facturalo Perú / Facturador PRO | Perú | F, revendible y autoalojable (Docker) | Micro | CPE | Nube o autoalojado | S/ 25–45 al mes según un medio | [Estimación] de tercero | [kom.pe](https://kom.pe/factura-boleta-electronica-tienda-online-peru/) |
| 26 | Emito | No verificado | F | Micro | CPE | Nube | Desde S/ 39 al mes | [Dato comprobado] directorio de terceros | [ComparaSoftware](https://www.comparasoftware.com/emito) |
| 27 | eFacturando | Perú | F | Micro y pequeña | CPE ilimitados más API | Nube | Costo fijo; monto no visto | [Declaración comercial] | [Infomercado](https://infomercado.pe/efacturando-conoce-la-historia-de-los-dos-ingenieros-que-lograron-crear-el-primer-software-de-facturacion-electronica-ilimitado-en-el-peru/) |
| 28 | The Factory HKA Perú | No verificado | F (PSE/OSE) | Mediana y grande [Inferencia] | CPE, con novedades sobre el SIRE | Nube | No visto | [Dato comprobado] sitio peruano activo en 2026 | [The Factory HKA](https://thefactoryhka.com.pe/novedades/sire-sunat-posterga-octubre-2026/) |

*D. Implementadores y revendedores de ERP de terceros*

| # | Nombre | Origen | Tipo | ERP | Segmento | Detalle | Etiqueta | Fuente |
|---|---|---|---|---|---|---|---|---|
| 29 | Ventura Soluciones S.A.C. | Perú (Miraflores) | I | SAP Business One | Pequeña y mediana | Revendedor e implementador desde 2007, en el Perú y Bolivia; "SAP Registered Partner" | [Dato comprobado] directorio de terceros (vía resumen de buscador) | [ERPResearch](https://erpresearch.com/sap-partners/ventura-soluciones-sac) |
| 30 | SYPSOFT360 – Aekansa S.A. | Perú (Lima) | I | SAP Business One | Pequeña y mediana | Socio regional desde 2006 (Perú, Chile, Ecuador). Dice tener más de 600 implementaciones. El directorio trae datos inconsistentes (región, empleados) | [Declaración comercial] | [ERPResearch](https://erpresearch.com/sap-partners/sypsoft360-aekansa-sa) |
| 31 | Grupo Ramo Perú (Ramo Consultoría) | Perú | I | SAP Business One | Pequeña y mediana | "SAP Gold Partner", con la nube de Skyone para entornos B1 | [Declaración comercial] en un caso de cliente | [Skyone](https://www.skyone.solutions/en/cases/ramo-consultoria) |
| 32 | H&CO Perú | Perú | I | SAP Business One | Pequeña y mediana (manufactura química) | Acompañó a ChemiFabrik | [Dato comprobado] caso publicado por SAP, ene-2026 | [SAP](https://www.sap.com/assetdetail/2026/01/7c4c513b-3a7f-0010-bca6-c68f7e60039b.html) |
| 33 | EY Perú | Firma global | I | SAP Business One | Mediana | Buscaba un "Consultor SAP Business One" en Lima | [Dato comprobado] aviso de empleo | [EY Careers](https://careers.ey.com/ey/job/Lima-Consultor-SAP-Business-One-15073/1426669333/) |
| 34 | AlfaPeople | No verificado | I y localización | Business Central | Pequeña y mediana | Localización peruana para BC: reportes SUNAT y facturación electrónica | [Dato comprobado] fichas de ago-2025 y mar-2026 | [AlfaPeople](https://alfapeople.com/wp-content/uploads/2026/03/AlfaPeople_Peru-BC_V2_es.pdf); [Marketplace](https://marketplace.microsoft.com/product/web-apps/PUBID.alfapeople%7CAID.apd365forbcperu%7CPAPPID.ce3789bf-f4e7-4497-a13b-e642a49cb63d) |
| 35 | LL Business Solutions (LLB) | No verificado | Localización | Business Central | Pequeña y mediana | App que emite, firma y valida CPE peruanos desde BC (Essentials y Premium) | [Dato comprobado] ficha en AppSource | [AppSource](https://appsource.microsoft.com/en-us/product/web-apps/PUBID.llbusinesssolutionsllc1580159119255%7CAID.llb_fe_pe_bc%7CPAPPID.2939b259-52ce-41e6-b27d-69f37ab9a321) |
| 36 | COSMO Consult | No verificado | Localización | Business Central | Pequeña y mediana | App de localización peruana con requisitos SUNAT | [Dato comprobado] documentación | [COSMO Consult](https://docs.cosmoconsult.com/es-es/business-central/peruvian-localization/doc.pdf) |
| 37 | COEM | Perú (Lima) | I | Business Central | Pequeña y mediana | Microsoft Solutions Partner; atiende Latinoamérica | [Dato comprobado] directorio de terceros | [ERPResearch](https://www.erpresearch.com/dynamics-partners/coem) |
| 38 | IT Protector S.A.C. | Perú | I | Business Central | Pequeña y mediana | Especialista en BC | [Dato comprobado] directorio de terceros | [ERPResearch](https://www.erpresearch.com/dynamics-partners/it-protector-s-a-c) |
| 39 | ALWA Perú S.A. | Perú (Lima) | I | Dynamics 365, incluido BC | Pequeña y mediana | Microsoft 365 y Dynamics 365 | [Dato comprobado] directorio de terceros | [ERPResearch](https://erpresearch.com/dynamics-partners/alwa-peru-s-a) |
| 40 | Zenith Consulting | Perú y Chile | I | Dynamics 365 (sobre todo CRM) | Mediana | Su foco en BC es menos claro | [Dato comprobado] directorio de terceros | [ERPResearch](https://www.erpresearch.com/dynamics-partners/zenith-consulting) |
| 41 | Nufocus | Lima, según una ficha; la misma ficha también lo ubica en EE. UU. | I | Oracle NetSuite | Mediana | "Alliance Partner", más de 10 años; proyecto con Edu Holding Group. Se llama a sí mismo "#1 en Perú" | [Declaración comercial] | [ERPResearch](https://erpresearch.com/netsuite-partners/nufocus) |
| 42 | Entel Digital | Grupo Entel (entra al Perú en 2025) | I | Oracle NetSuite | Mediana | Implementación y soporte de NetSuite en el Perú desde 2025 | [Dato comprobado] prensa sectorial | [Portal ERP](https://portalerp.com/pe/noticia/entel-digital-expande-a-peru-su-servicio-de-erp-netsuite) |
| 43 | LatamReady | No verificado | I y localización | Oracle NetSuite | Mediana | Socio para Latinoamérica; implementación de 4 a 6 meses | [Declaración comercial] | [Portal ERP](https://portalerp.com/pe/noticia/latamready-confirma-participacion-en-el-erp-summit-peru-2025) |
| 44 | Bring IT | No verificado | I | Oracle NetSuite | Mediana | "Strategic partner" de NetSuite, activo en el Perú | [Declaración comercial] | [Portal ERP](https://portalerp.com/latam/noticia/impulsando-la-transformacion-digital-en-peru-con-bring-it-en-el-erp-summit); [aviso de empleo](https://builtin.com/job/business-system-consultant/9525416) |
| 45 | Ganemo | Perú (Lima) | I | Odoo (Silver) | Pequeña y mediana | Implementa en el Perú, México y Colombia | [Dato comprobado] directorio de Odoo (vía resumen de buscador) | [Odoo Partners](https://www.odoo.com/es/partners/ganemo-2996254) |
| 46 | Inti Tec | Perú | I | Odoo (Silver) | Pequeña y mediana | Implementa y adapta Odoo a la normativa peruana | [Dato comprobado] directorio de Odoo (vía resumen de buscador) | [Odoo Partners](https://www.odoo.com/partners/inti-tec-1141265) |
| 47 | NextPro S.A.C. | Perú | I | Odoo | Pequeña y mediana | Nivel no visto | [Dato comprobado] directorio de Odoo (vía resumen de buscador) | [Odoo Partners](https://www.odoo.com/partners/nextpro-sac-3543030) |

**Datos de contexto del mapa**
- **Directorio de Odoo.** Una captura del directorio de socios "en Perú" mostraba 3 Gold, 6 Silver y 88 sin nivel. No se ven la fecha ni el código de país de la captura. [Dato no confirmado] — [Odoo Partners (vía resumen de buscador)](https://www.odoo.com/ca_ES/partners/country/168)
- **Restaurantes.** Capterra Perú lista Toast, Lavu, LimeTray y 2TouchPOS, pero el listado no prueba que operen en el país. No se cuentan en la tabla. [Dato comprobado] — [Capterra.pe](https://www.capterra.pe/alternatives/140677/touchbistro)
- **Consolidación regional.** Siigo compró Kame (jun-2025) y Bsale (oct-2026). Anuncia más de US$100 M de inversión regional y suma 1,3 M de clientes. Nubox sigue independiente. [Dato comprobado] — [Forbes Chile, 8-oct-2026](https://forbes.cl/negocios/2026-10-08/siigo-adquiere-la-firma-chilena-bsale-y-anuncia-inversiones-por-us100-millones-en-latinoamerica/)
- **Bsale en el Perú.** Tenía 1.500 clientes (sep-2025) y apuntaba a 2.000 a fin de año y a US$1,5 M de facturación en el Perú en 2025. [Declaración comercial] — [La República](https://larepublica.pe/economia/2025/09/04/bsale-busca-digitalizar-a-2000-pymes-en-peru-y-facturar-us15-millones-en-2025-hnews-136872)
- **Localización de BC.** La localización peruana de Business Central no es de Microsoft. La venden terceros: AlfaPeople, COSMO Consult y LLB. [Dato comprobado] — [AlfaPeople](https://alfapeople.com/latam/wp-content/uploads/sites/10/2025/08/AlfaPeople_Peru-BC_es.pdf); [COSMO Consult](https://docs.cosmoconsult.com/es-es/business-central/peruvian-localization/doc.pdf)
- **Localización de Odoo.** Es oficial y modular: `l10n_pe` (contabilidad), `l10n_pe_edi` (CPE), `l10n_pe_reports` (RVIE 14.4, RCE 8.4/8.5 y PLE), `l10n_pe_edi_stock` (GRE) y `l10n_pe_pos`. La detracción se configura producto por producto, y la documentación no menciona retenciones, percepciones ni cuotas. [Dato comprobado] — [Odoo 19, Perú](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html); [Odoo 18, Perú](https://www.odoo.com/documentation/18.0/es/applications/finance/fiscal_localizations/peru.html)
- **S10 en el Estado.** SUNAT compra y renueva licencias y soporte de "Presupuestos S10 – ERP" para sus áreas usuarias. En su informe de 2023 concluye que "cumple con las necesidades del área usuaria". Hay informes de 2025 sobre el mismo software. [Dato comprobado] (vía resumen de buscador) — [SUNAT, Informe 025-2023](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf); [SUNAT, Informe 000112-2025](https://www.sunat.gob.pe/cuentassunat/adquisiciones/compatibilizacion/2025/Informe-000112-2025-8B7100.pdf)

### Inferences
- **Clasificación resumida de los 47 nombres** [Inferencia].
  - 11 productos ERP o suites propios, globales o regionales.
  - 12 productos peruanos o verticales.
  - 5 facturadores o PSE/OSE.
  - 19 implementadores o localizadores.
  - Por segmento, los que apuntan de verdad a la **micro** son los facturadores, Siigo, Alegra y Bsale. Lo demás se dirige a pequeña, mediana o grande, o al contador.
- **Hueco del mapa** [Inferencia]. No encontré, con la evidencia de esta sesión, un ERP **peruano, nativo de la nube y generalista** para micro y pequeña empresa con tracción visible. Los peruanos con producto propio son contables de la era de escritorio, verticales o facturadores. Ojo: puede ser un sesgo de búsqueda, porque la sesión se cortó antes de buscar "nuevos entrantes cloud peruanos".
- **Costo de localización en los ERP globales** [Inferencia]. Para el Perú, los ERP globales suman una capa de costo y de dependencia: la licencia, el socio implementador y, en BC, una app de localización de un tercero. Eso los aleja de la micro y pequeña.
- **Verticales casi estándar** [Inferencia]. S10 en construcción y Nisira en agro funcionan casi como estándares de su nicho: aparecen en compras públicas, en tesis y en la formación profesional. Un generalista que entre a esos rubros compite contra un hábito instalado, no contra un producto.
- **Siigo como competidor principal** [Inferencia]. Siigo ya junta POS de retail (Bsale), ERP pyme (Kame) y contabilidad (Siigo) en el Perú, con capital para comprar más. Es el competidor regional que más se parece al alcance de Coddvisor.

### Gaps
- **SAP S/4HANA, Oracle (JD Edwards o Fusion), Infor y Epicor.** El encargo pedía sus socios en el Perú. No se recogió evidencia porque la búsqueda se agotó, y siguen sin verificar.
- **Directorios oficiales.** SAP Partner Finder, Oracle PartnerNetwork y Microsoft AppSource no se pudieron consultar.
- **SEIDOR/Exxis y OZ Solutions.** Un resumen de buscador menciona a SEIDOR/Exxis (SAP B1, "Exxis Cloud") y a OZ Solutions (Odoo Gold) solo por publicaciones en LinkedIn. No se incluyeron en la tabla.
- **Otros peruanos no verificados.** No se pudieron verificar otros ERP o contables peruanos conocidos de oídas (Siscont, Softcom, Tumi y otros), ni nuevos entrantes cloud peruanos. **No se listan para no inventar.**
- **Otros mercados.** Falta evidencia de proveedores verticales en salud, educación, transporte, minería y manufactura. Zoho Books, QuickBooks, Bind ERP, CONTPAQi y otros: no se verificó si tienen localización o presencia en el Perú.
- **Tukifac y Contífico.** De las notas previas, Tukifac sigue sin verificar (su sitio dio error 525) y Contífico es de Siigo en Ecuador, sin evidencia de que opere en el Perú.

## 2. Tamaño del mercado ERP y de software de gestión en el Perú

### Takeaway
No hay una cifra pública y confiable del mercado ERP peruano. La de Statista existe, pero está detrás de un muro de pago. Lo único citable es regional.
- Statista estima el ERP en Latinoamérica en **US$1.740 M en 2025** y Grand View Research en **US$2.817 M**: 62% más, con otro método.
- Con una participación peruana supuesta de 3–5%, el mercado ERP peruano (solo software) quedaría en **unos US$50–140 M al año** [Estimación propia, confianza baja].
- El gasto en software en el Perú crece a tasas de un dígito: 4% en 2024, 4,9% en 2025 y 6,3% esperado para 2026.

### Cited Findings
- **Statista, ERP en Latinoamérica:** US$1,74 mil millones en 2025, con un CAGR 2025–2030 de 3,35% hasta US$2,05 mil millones en 2030. [Estimación] modelo de tercero sin método público (vía resumen de buscador) — [Statista Market Insights](https://www.statista.com/outlook/tmo/software/enterprise-software/enterprise-resource-planning-software/latam)
- **Grand View Research, ERP en Latinoamérica:** US$2.817,2 M en 2025. Es 62% más que Statista para el mismo año, lo que muestra que las cifras dependen del proveedor y del método. [Estimación] informe pagado — [Grand View Research](https://www.grandviewresearch.com/horizon/outlook/erp-software-market/latin-america)
- **Statista, Perú.** Tiene una página específica para ERP en el Perú, con texto cualitativo: "crecimiento constante" y mayor demanda de nube. La cifra en dólares no es visible sin registro. [No disponible] — [Statista ERP Perú](https://statista.com/outlook/tmo/software/enterprise-software/enterprise-resource-planning-software/peru)
- **Statista, segmentos vecinos (no ERP).** "Other Enterprise Software" en el Perú: US$76,43 M en 2025, con un CAGR de 2,57% a 2030. Enterprise Performance Management: US$7,90 M en 2024. [Estimación] — [Statista Other Enterprise Software Perú](https://www.statista.com/outlook/tmo/software/enterprise-software/other-enterprise-software/peru); [Statista EPM Perú](https://statista.com/outlook/tmo/software/enterprise-software/enterprise-performance-management-software/peru)
- **Crecimiento del gasto en TI.**
  - Software: 4% en 2024, 4,9% en 2025 y 6,3% previsto para 2026.
  - Servicios de TI: 7,3%, 8,5% y 9,6%.
  - La nota no deja claro si las cifras son de IDC. [Estimación] de analista, con atribución poco clara — [Computer Weekly, 2026](https://www.computerweekly.com/es/cronica/El-ruido-politico-no-ha-afectado-al-mercado-peruano-de-TI)
- **Otros datos de IDC para el Perú, como contexto.** Servicios de IA: US$50,1 M en 2024. Servicios de ciberseguridad: US$223,4 M en 2024, en un estudio de IDC encargado por SONDA. [Estimación] — [Andina](https://andina.pe/agencia/noticia-empresas-peruanas-invierten-50-millones-inteligencia-artificial-1035386.aspx); [El Peruano](https://elperuano.pe/noticia/278241-sector-financiero-impulsa-el-mercado-de-ciberseguridad-en-el-peru)
- **Demanda de ERP.** Según la consultora Evaluando Software, que encuestó a 345 empresas de la región, el Perú está entre los cinco países hispanohablantes que más software ERP solicitan. La misma nota dice que la penetración del ERP en el Perú sigue baja frente a la región. [Dato antiguo, sin fecha visible] — [Gestión](https://gestion.pe/tecnologia/peru-top-5-paises-mayor-demanda-erp-america-latina-129566-noticia/)
- **Un ancla de abajo hacia arriba.** Bsale proyectaba US$1,5 M con unos 1.500–2.000 clientes en el Perú en 2025. Eso da del orden de **US$750–1.000 por cliente al año** [Inferencia aritmética sobre una declaración comercial]. — [La República](https://larepublica.pe/economia/2025/09/04/bsale-busca-digitalizar-a-2000-pymes-en-peru-y-facturar-us15-millones-en-2025-hnews-136872)
- **Base potencial.** Hay 2.326.126 mypes formales (Produce, 2024) y unos 5,5–6,1 M de mypes en total según la fuente. [Dato comprobado] — [Produce, Desempeño MYPE 2024 (vía resumen de buscador)](https://www.producempresarial.pe/wp-content/uploads/2025/05/355-PPT_Indicadores-de-Desempeno-MYPE-2024_08.05.2025_rev.pdf); [ComexPerú, Mypes 2024](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf)

### Inferences
- **Estimación de arriba hacia abajo** [Estimación propia, confianza baja].
  - Fórmula: mercado ERP peruano = mercado ERP latinoamericano × participación peruana.
  - Rango del mercado regional: US$1.740 M (Statista) a US$2.817 M (Grand View).
  - Participación supuesta: 3–5%. Es un supuesto basado en que el peso del Perú en la economía regional ronda el 4% (FMI, no verificado en esta sesión). Se baja el piso a 3% porque el gasto en TI por punto de PBI suele ser menor en economías con más informalidad [Hipótesis].
  - Resultado: **US$52 M (3% × 1.740) a US$141 M (5% × 2.817)**. El punto medio razonable está en unos US$70–90 M de software ERP al año, **sin contar servicios de implementación**, que en los ERP con socios pueden igualar o superar a la licencia (ver sección 5).
- **Sensibilidad del segmento mype** [Inferencia aritmética]. Cada 1% de las mypes formales (~23.300 empresas) que pague US$500 al año por un sistema de gestión suma unos US$11,6 M al año. Para llegar a US$50 M en el segmento mype harían falta unas 100.000 empresas pagando: entre 50 y 67 veces la base de Bsale en el Perú.
- **Cómo leer estas cifras** [Inferencia]. Ninguna cifra regional publica su método. Para la tesis de Coddvisor sirven como orden de magnitud, no como dato. El mercado relevante para Coddvisor no es "ERP" sino "sistema de gestión para mypes", y casi todo ese mercado está hoy sin consumir: el competidor es el cuaderno (ver sección 3).

### Gaps
- **Cifras específicas.** No se obtuvieron la cifra de Statista para ERP en el Perú (muro de pago), ninguna de IDC o Gartner específica del Perú, ni la memoria de APESOFT.
- **Cifras antiguas de la industria.** Un resumen de buscador mencionó ventas de la industria peruana de software de US$396,8 M en 2017 "según cifras de SUNAT" y US$167 M en 2009, sin poder atribuir el dato a un documento concreto. No se usa.
- **Tesis PUCP.** La tesis PUCP "Plan estratégico para el Software ERP en el Perú" puede traer un dimensionamiento, pero no se pudo abrir. — [Repositorio PUCP](https://repositorio.pucp.edu.pe/index/handle/123456789/202771)
- **Emisores electrónicos y PSE.** No se obtuvo el número de emisores electrónicos registrados en SUNAT ni el de PSE/OSE activos. Serían el mejor dato duro de abajo hacia arriba para el segmento facturación.

## 3. Digitalización y penetración por tamaño de empresa; programas públicos

### Takeaway
La mejor medida de adopción en la mype es indirecta, de la ENAHO 2024:
- **76,5% no lleva ningún registro de cuentas**;
- 19,8% solo anota ingresos y gastos personales;
- **solo 3,7% lleva libros o un sistema contable**, categoría que mezcla libros manuales con software.

En el otro extremo, las empresas que mide la encuesta económica del INEI ya estaban casi todas conectadas en 2017 (94,2% con computadora y 92,6% con internet). No hay en fuente abierta un porcentaje peruano de empresas con ERP por tamaño. Como comparación, en Chile el 77% de las grandes empresas usaba ERP (datos de 2018).

### Cited Findings
- **Registros de cuentas en la mype (ENAHO 2024).** 76,5% sin registro, 19,8% con apuntes personales y 3,7% con libros o sistema contable. En comercio, el 34% lleva algún registro. [Dato comprobado] ComexPerú sobre microdatos de la ENAHO; verificado en las notas previas — [ComexPerú, p. 14 y 19](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf)
- **Informalidad y tamaño.** El 86,8% de las mypes no tenía RUC en 2024. El 95,7% de las microempresas siguió siendo micro entre 2015 y 2024. [Dato comprobado] — [ComexPerú](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf); [VOZ.PE/RPP, 29-ago-2026](https://voz.pe/social/article/48044)
- **Empresas medidas por el INEI (2017).** 94,2% usaba computadora y 92,6% internet. La encuesta económica cubre empresas de cierto tamaño, así que la cifra no representa a la micro. [Dato comprobado, 2017] — [INEI, TIC en las Empresas 2017](https://www.inei.gob.pe/media/MenuRecursivo/publicaciones_digitales/Est/Lib1719/libro.pdf)
- **Edición 2023 del INEI.** Existe "Perú: Tecnologías de Información y Comunicación en las Empresas, 2023" (ficha fechada el 5-mar-2026). Tiene capítulos sobre infraestructura, comercio electrónico, redes sociales, capacitación, nube y big data. **Sus cifras no se pudieron leer**: gob.pe está bloqueado en la sesión. [No disponible] — [INEI en gob.pe](https://www.gob.pe/institucion/inei/informes-publicaciones/7820458-peru-tecnologias-de-informacion-y-comunicacion-en-las-empresas-2023)
- **Hogares y personas (IIT-2026).** El 90,2% de los usuarios de internet entra por celular y solo el 14,0% usa computadora de escritorio. El 36,4% de los hogares tiene computadora. Entre quienes tienen primaria o menos, el 97,5% entra por celular. [Dato comprobado] según el informe de diseño del proyecto — [INEI, boletín TIC II trimestre 2026](https://www.inei.gob.pe/media/MenuRecursivo/boletines/boletin-tic-iit2026.pdf)
- **Agroindustria.** Un artículo académico de 2025 (UTP, LACCEI) cita que solo el 22% de las pymes agroindustriales peruanas ha implementado un ERP. También proyecta que, para 2026, la mayoría de las nuevas implementaciones de ERP en el Perú sean en la nube. [Dato citado de segunda mano; fuente original no identificada] — [LACCEI 2025](https://laccei.org/LEIRD2025-Cartagena/full-papers/Contribution_467_final_a.pdf)
- **Comparación con Chile.** Según la encuesta TIC de su Ministerio de Economía (datos de 2018), el ERP es la principal herramienta de gestión y lo usa el 77% de las grandes empresas. [Dato comprobado, 2018; otro país] — [Ministerio de Economía de Chile](https://www.economia.gob.cl/wp-content/uploads/2020/07/Informe-de-Resultados-Encuesta-TIC.pdf)
- **Comparación con Colombia.** El DANE publicó su boletín TIC en empresas 2023 el 12-jun-2026. Es la referencia andina más reciente, pero no se extrajeron cifras. [No disponible] — [DANE](https://www.dane.gov.co/files/operaciones/TICE/bol-TIC-Empresas-2023.pdf)
- **"Papel y lápiz".** Según el country manager de Bsale, más de 2 millones de pymes peruanas siguen con papel y lápiz para ventas e inventario. [Declaración comercial] — [La República](https://larepublica.pe/economia/2025/09/04/bsale-busca-digitalizar-a-2000-pymes-en-peru-y-facturar-us15-millones-en-2025-hnews-136872)
- **Pagos digitales.** Yape tenía 17,0 M de usuarios activos mensuales al 3T26. [Dato comprobado, 6-K de Credicorp, vía notas previas] — [SEC](https://www.sec.gov/Archives/edgar/data/0001001290/000100129026000011/credicorpltdex-9913q26ingls.htm)

### Inferences
- **Penetración por tamaño, ordenada** [Inferencia; no hay medición directa para el Perú].
  - **Grande:** probablemente alta, como el 77% de Chile. Hay socios de SAP, Oracle y Microsoft y compras públicas de software de gestión.
  - **Mediana:** media. Es el mercado de los implementadores de Odoo, BC, NetSuite y SAP B1, y de Ofisis y Defontana.
  - **Pequeña formal:** baja. Facturador más contador externo con su propio software.
  - **Micro:** ínfima. Como mucho 3,7% con libros o sistema, contando libros manuales.
- **El aparato es el celular** [Inferencia]. Con 14% de uso de computadora de escritorio y 36% de hogares con computadora, el canal de adopción para la micro es el celular. Los productos de escritorio (CONCAR, S10 y similares) no pueden bajar a ese segmento sin reescribirse.

### Gaps
- **Por tamaño de empresa:** no se obtuvieron los porcentajes del INEI (edición 2023) de uso de software de gestión, ERP, CRM, nube y comercio electrónico.
- **Programas públicos:** no se pudieron verificar, porque la búsqueda se agotó antes:
  - PRODUCE: Ruta Digital Productiva y sus resultados de madurez digital, "Kit Digital", CITE;
  - comparaciones de OCDE, BID, CEPAL y CAF sobre digitalización de pymes peruanas.
- **Encuesta Nacional de Empresas (PRODUCE e INEI):** no se consultó su módulo TIC.

## 4. Por qué muchas MYPE siguen con Excel, cuadernos o sistemas fragmentados

### Takeaway
No hubo tiempo para encontrar una encuesta peruana que pregunte directamente "por qué no usa software". La evidencia indirecta apunta a seis causas.
1. **Informalidad sin beneficio visible**: 86,8% sin RUC; formalizarse "no trae beneficios concretos".
2. **El NRUS no está obligado a emitir electrónicamente ni a llevar libros**.
3. **La contabilidad vive en la oficina del contador externo**, con software de escritorio vendido a contadores.
4. **El costo frente a utilidades muy bajas**: una suite de S/ 200 al mes equivale a ~22% de la ganancia anual promedio de una mype de comercio.
5. **El aparato**: celular, no computadora.
6. **Un perfil de dueño** mayor, con secundaria, que emprendió por necesidad y a menudo no tiene local fijo.

### Cited Findings
- **Por qué no se formalizan.** Según el diagnóstico del Ejecutivo:
  - formalizarse no da beneficios concretos;
  - pesan los costos y los tiempos;
  - hay barreras tecnológicas, como la firma digital y el poco uso del DNI electrónico;
  - hay desconocimiento.
  
  [Dato comprobado] — [VOZ.PE/RPP, 29-ago-2026](https://voz.pe/social/article/48044)
- **Beneficio de la formalidad.** Las mypes en etapa inicial perciben menos beneficio de formalizarse, y el efecto de la "capacidad formal" sobre las ventas viene cayendo. [Dato comprobado] — [ComexPerú, pp. 26–35](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf)
- **Perfil del emprendedor.**
  - 52,4% emprendió por necesidad.
  - 52,2% no tiene local.
  - 81,4% de los trabajadores son familiares.
  - En comercio, la ganancia anual promedio es de **S/ 10.717** y el 73,6% de los negocios los dirige una mujer.
  
  [Dato comprobado] — [ComexPerú, pp. 14 y 19](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf)
- **Perfil para diseñar.** La edad promedio del dueño de comercio ronda los 46 años y la mayoría terminó la secundaria. [Dato comprobado] según el informe de diseño del proyecto — [ComexPerú](https://www.comexperu.org.pe/upload/articles/reportes/reporte-mypes-2024.pdf)
- **NRUS.** No está obligado a emitir comprobantes electrónicos: puede usar comprobantes impresos y tickets de máquina registradora. Tampoco lleva libros. [Dato comprobado en norma, verificado en las notas previas] — [RS 000048-2026, art. 8.2](https://www.sunat.gob.pe/legislacion/superin/2026/000048-2026.pdf); [gob.pe, NRUS](https://www.gob.pe/6988-conocer-el-regimen-tributario-para-mi-negocio-nuevo-regimen-unico-simplificado-nrus)
- **El software contable se vende al contador.** CONCAR se presenta como "el software contable líder", y la IA de Contasis (Darwin) está "pensada para contadores y estudios contables". [Declaración comercial] — [La Cámara](https://lacamara.pe/?p=283); [Ecosistema Startup](https://ecosistemastartup.com/contasis-lanza-darwin-ia-70-menos-tareas-para-contadores/)
- **Percepción del ERP.** En el Perú la penetración del ERP es baja, aunque las empresas empiezan a verlo "como inversión y no como gasto". [Dato antiguo, sin fecha visible] — [Gestión](https://gestion.pe/tecnologia/peru-top-5-paises-mayor-demanda-erp-america-latina-129566-noticia/)
- **Confianza y calidad percibida.**
  - Restaurant.pe tiene 2,9 en Trustpilot y 1,9/5 en ComparaSoftware, con quejas por la impresión de tickets.
  - Bsale tiene una reseña negativa sobre posventa e inestabilidad, de solo 2 en total.
  - Alegra tiene alrededor de 25% de reseñas de una estrella en Trustpilot, por errores técnicos.
  
  [Dato comprobado, muestras pequeñas] — [Trustpilot Restaurant.pe](https://au.trustpilot.com/review/restaurant.pe); [ComparaSoftware Bsale](https://www.comparasoftware.com/bsale); [GuíadeSoftware Alegra](https://www.guiadesoftware.com/software/alegra)
- **Fragmentación de los productos locales.** Los productos locales resuelven la emisión pero no lo que viene después:
  - Alegra trata la detracción como "una retención más", con porcentaje manual.
  - En Bsale, Yape es una forma de pago que se crea a mano.
  - Siigo reserva el flujo de caja a sus planes Premium y Contador.
  
  [Dato comprobado en páginas de ayuda, según el informe de diseño] — [Alegra](https://ayuda.alegra.com/per/crea-y-aplica-detracciones); [Bsale](https://www.bsale.com.pe/article/por-que-tener-yape-empresa-en-tu-negocio); [Siigo](https://www.siigo.com/pe/)

### Inferences
- **Cuánto pesa el precio** [Inferencia aritmética]. Frente a la ganancia anual promedio de una mype de comercio (S/ 10.717):
  - una suite de S/ 200 al mes (S/ 2.400 al año, rango Bsale) es el **22%** de esa ganancia;
  - un facturador de S/ 700 al año (Nubefact) es el **6,5%**.
  
  La ganancia promedio incluye informales con ventas mínimas. Para la pequeña formal el peso es menor, pero el orden de magnitud explica por qué la micro se queda en el facturador o en nada.
- **Qué empuja la ley y qué no** [Inferencia]. La obligación tributaria empuja a **emitir** (facturador) y a que **el contador** cumpla con el SIRE y el PLE (software del contador), no a que **el dueño** gestione su negocio. Por eso la mype queda fragmentada:
  - facturador para emitir;
  - Excel o cuaderno para la caja y el fiado;
  - WhatsApp para cobrar;
  - el contador con su software para los libros.
  
  Es lo mismo que suponen las notas de arquitectura del proyecto.
- **Lo que el software tendría que hacer, en orden** [Hipótesis para validar en campo]:
  1. dar valor desde el primer uso sin pedir contabilidad: la caja del día y cuánto se ganó;
  2. funcionar en el celular;
  3. costar del orden de un facturador;
  4. no reemplazar al contador, sino entregarle el paquete del mes;
  5. ganarse la confianza con estabilidad en lo básico: imprimir, emitir y cuadrar.
- **Causas sin medir** [Hipótesis]. Desconfianza en la nube, miedo a que SUNAT "vea todo", conectividad fuera de Lima y falta de capacitación aparecen a menudo en prensa y foros, pero no se recogió evidencia citable en esta sesión.

### Gaps
- **Encuesta directa:** no se encontró una encuesta peruana con razones declaradas de no adopción de software de gestión (costo, complejidad, desconfianza, capacitación). Hay que buscarla en estudios de la Cámara de Comercio de Lima, Ipsos, Mibanco o Visa, en Ruta Digital de PRODUCE o en el módulo TIC de la ENE.
- **Foros y prensa:** no se revisaron foros (Reddit Perú, grupos de contadores) ni prensa sobre el uso de Excel en mypes.

## 5. Costos reales de adopción: licencia, implementación, mantenimiento, capacitación, migración y fracaso

### Takeaway
Los precios públicos solo existen en la base del mercado:
- facturadores de S/ 25–70 al mes;
- suites SaaS pyme de US$200–1.200 al año sin IGV (Siigo) o de "poco más de S/ 200" al mes (Bsale);
- Odoo, de US$8,95 a 20,40 por usuario al mes.

Desde el ERP de nube intermedio hacia arriba todo es "a cotización", y la implementación se cobra aparte. Hay dos datos duros:
- una implementación de NetSuite en el Perú dura 4–6 meses (declaración de un socio);
- SUNAT paga unos 4.176 al año por soporte de S10, moneda por confirmar.

No se obtuvieron montos de contratos del SEACE ni estudios de tasa de fracaso. Abajo se arma un rango por tipo de proveedor, con su método.

### Cited Findings
- **Facturadores.**
  - Nubefact: S/ 70 al mes o S/ 700 al año, con IGV, hasta 500 documentos y certificado incluido. Validación OSE: S/ 40 al mes. [Dato comprobado] — [Nubefact](https://www.nubefact.com/precios)
  - Facturalo: S/ 25–45 al mes. [Estimación] de medio — [kom.pe](https://kom.pe/factura-boleta-electronica-tienda-online-peru/)
  - Emito: desde S/ 39 al mes. [Dato comprobado] directorio — [ComparaSoftware](https://www.comparasoftware.com/emito)
  - Certificado digital: S/ 150–400 al año. [Estimación] de medio — [kom.pe](https://kom.pe/factura-boleta-electronica-tienda-online-peru/)
- **Suites SaaS pyme.**
  - Siigo Perú, por año sin IGV: US$200 (Nube Facturador), US$420 (Emprendedor), US$500 (Contador), US$1.200 (Premium). POS aparte: US$250–600. [Dato comprobado] — [Siigo](https://www.siigo.com/peru/)
  - Bsale: "poco más de S/ 200" al mes. [Declaración comercial] — [La República](https://larepublica.pe/economia/2025/09/04/bsale-busca-digitalizar-a-2000-pymes-en-peru-y-facturar-us15-millones-en-2025-hnews-136872)
- **ERP de nube intermedio.**
  - Defontana: a cotización en el Perú; en Chile, 1,5–2,5 UF al mes + IVA; implementación aparte. [Dato comprobado] — [GuíadeSoftware](https://www.guiadesoftware.com/software/defontana)
  - Ofisis: suscripción mensual o on-premise, sin precio. [Declaración comercial] — [Softland Perú](https://softland.com/pe/proveedores-erp-peru/)
- **Odoo.**
  - Standard ~US$8,95–11,20 y Custom ~US$16,40–20,40 por usuario al mes. La implementación no está incluida.
  - Cada CPE consume un crédito IAP; hay 1.000 gratis por base nueva, y un reenvío tras un error consume otro.
  
  [Dato comprobado] — [Odoo pricing](https://www.odoo.com/pricing); [Odoo 19, Perú](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html)
- **NetSuite.** La implementación "puede durar entre 4 y 6 meses". [Declaración comercial] de LatamReady — [Portal ERP](https://portalerp.com/pe/noticia/latamready-confirma-participacion-en-el-erp-summit-peru-2025)
- **Business Central en el Perú.** Además de la licencia de Microsoft, hace falta una localización de un tercero (AlfaPeople, COSMO Consult, LLB). Su precio no se vio. [Dato comprobado]: existe como producto aparte — [AlfaPeople](https://alfapeople.com/wp-content/uploads/2026/03/AlfaPeople_Peru-BC_V2_es.pdf); [AppSource LLB](https://appsource.microsoft.com/en-us/product/web-apps/PUBID.llbusinesssolutionsllc1580159119255%7CAID.llb_fe_pe_bc%7CPAPPID.2939b259-52ce-41e6-b27d-69f37ab9a321)
- **S10 (vertical construcción).** En un informe técnico de SUNAT de 2023, el soporte o actualización con un año de soporte cuesta 4.176,00; la moneda no es clara en el resumen y probablemente son soles. Hay informes de 2025 para la misma renovación. Un competidor da "desde ~US$80 al mes" con licencias por módulo. [Dato comprobado (vía resumen de buscador)]; [Declaración comercial] de competidor — [SUNAT 2023](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf); [SUNAT 2025](https://www.sunat.gob.pe/cuentassunat/adquisiciones/compatibilizacion/2025/ITPES-000062-2025-1U5300.pdf); [OneEstimate](https://oneestimate.ai/es/blog/mejores-software-presupuestos-construccion)
- **Nisira (vertical agro).** El precio dependía del número de licencias y de las horas de instalación. [Dato de 2010] — [Agraria](https://agraria.pe/noticias/software-de-gestion-un-paso-mas-al-desarrollo-sostenible-889)
- **Compras públicas como fuente.** Por la Ley 28612, las entidades publican "informes técnicos previos de evaluación de software" con comparación de alternativas y costos. Así está documentada la compra de S10 por SUNAT. Junto con el SEACE, es la fuente pública más directa de precios reales de licencias y soporte. [Dato comprobado]: existen y son públicos — [SUNAT, informes Ley 28612](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf)

### Inferences
**Rangos de costo anual por tipo de proveedor** [Estimación propia con su método].

| Tipo | Licencia o suscripción al año | Implementación (una vez) | Mantenimiento y soporte | Capacitación y migración | Método |
|---|---|---|---|---|---|
| Micro con facturador más Excel o cuaderno | S/ 300–840 (S/ 25–70 al mes) + certificado S/ 150–400 | ~0 (autoservicio) | Incluido | ~0; la migración no aplica | Precios publicados de Nubefact, Facturalo, Emito y del certificado |
| Pequeña con suite SaaS regional (Siigo, Alegra, Bsale) | US$420–1.800 (Siigo Emprendedor o Premium + POS), o ~S/ 2.400+ (Bsale) | No publicado; suele ser onboarding incluido [Hipótesis] | Incluido en la suscripción | No publicado | Listas de Siigo; declaración de Bsale |
| Pequeña o mediana con Odoo y socio | Licencia: 10 usuarios × US$16,40–20,40 × 12 = **US$1.970–2.450** (Custom) + créditos IAP | No disponible en el Perú; proyecto con socio | Del socio, no publicado | No publicado | Aritmética sobre la lista oficial; implementación [No disponible] |
| Mediana con ERP de nube por socio (NetSuite, BC, SAP B1, Defontana, Ofisis) | A cotización; en BC se suma la localización de un tercero | Proyecto de **4–6 meses** (NetSuite) | Contrato anual con el socio | No publicado | Declaraciones de socios; [No disponible] en montos |
| Vertical de escritorio (S10, Nisira) | Licencias por módulo o por usuario | Horas de instalación (Nisira, 2010) | Soporte anual ~4.176 (S10 en SUNAT, moneda por confirmar) | No publicado | Informes técnicos de SUNAT; Agraria 2010 |

- **El costo que no aparece en las listas** [Inferencia]. En la pequeña y la mediana, el costo dominante no es la licencia sino el tiempo del socio (meses de proyecto) más la localización peruana. Para la micro, el costo dominante es su propio tiempo de aprender y cargar datos. Por eso "cero implementación" y "migración asistida desde Excel" son ventajas de costo, no solo de experiencia.
- **Costo del fracaso** [Inferencia]. Si el dueño deja de usar un sistema a los 2 o 3 meses, el costo hundido no es la suscripción sino los datos perdidos y la vuelta al cuaderno. No hay cifra local que lo mida.

### Gaps
- **SEACE/OECE:** no se pudo consultar el buscador (la búsqueda se agotó y la descarga está bloqueada). Hace falta extraer montos de contratos de "sistema ERP", "software de gestión administrativa", "SIGA" y "licencias SAP/Oracle" de entidades públicas, con su fecha.
- **Tasa de fracaso de implementaciones ERP:** no se obtuvieron Panorama Consulting (ERP Report 2024/2025) ni Gartner.
  - Hay una predicción de Gartner, citada a menudo, según la cual "más del 70% de las iniciativas ERP recientes no cumplirá plenamente los objetivos de su caso de negocio para 2027". Se recuerda de memoria y **no se verificó en esta sesión**. No usar sin comprobar.
  - Tampoco se encontraron casos locales documentados de fracaso.
- **Precios de lista de Business Central y SAP B1 en el Perú:** no se verificaron. Hay que confirmarlos en las páginas oficiales.
- **Tarifas de socios:** no se obtuvieron tarifas por hora de consultores ERP en el Perú (Odoo, SAP B1, BC) ni costos típicos de capacitación y migración.

## 6. Factores regulatorios que empujan la adopción (SIRE, PLE, CPE, GRE, bancarización, detracciones, planilla) y cambios de SUNAT en 2026

### Takeaway
La regulación empuja con fuerza, pero hacia dos lugares: la **emisión electrónica** (que se resuelve con un facturador) y los **registros en el SIRE** (que resuelve el contador).

El cambio más importante de 2026 es la **RS 000075-2026**. Desde el 1 de junio de 2026, todo nuevo RUC en RER, RMT o Régimen General es emisor electrónico **desde el día de su inscripción** y lleva sus registros en el SIRE desde el período en que se obliga. En otras palabras, la formalización ya llega con software.

Lo que viene en 2027:
- la RS 000048-2026, postergada al 1 de enero de 2027 (una nota por comprobante y baja a 7 días);
- nuevas designaciones de emisores al 1 de abril de 2027;
- el PCGE 2026, obligatorio desde 2028.

### Cited Findings
- **RS 000075-2026, emisión desde el RUC.** Vigente desde el 1-jun-2026. Quien se inscribe en RER, RMT o General es emisor desde el día de inscripción; antes lo era desde el primer día del tercer mes. Quien sale del NRUS es emisor desde el mes siguiente. El SIRE es obligatorio desde el período en que se adquiere la obligación de llevar los registros. [Dato comprobado en norma] — [RS 000075-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000075-2026.pdf)
- **Calendario del SIRE.**
  - No PRICOS: obligados desde el período enero de 2025 (RS 293-2024, según nota de prensa de SUNAT).
  - PRICOS de hasta 2.300 UIT: desde enero de 2026 (RS 000392-2025).
  - PRICOS de más de 2.300 UIT: desde octubre de 2026, con SLE-PLE hasta septiembre de 2026 (RS 000125-2026).
  - No se sancionan las infracciones de los períodos agosto 2026 a enero 2027 si se subsanan hasta el 28-feb-2027 (RSNATI 000041-2026).
  
  [Dato comprobado en norma, vía `verificacion_peru_tributario.md`] — [RS 000392-2025](https://www.sunat.gob.pe/legislacion/superin/2025/000392-2025.pdf); [RS 000125-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000125-2026.pdf); [Nota de prensa SUNAT 099-2024](https://www.sunat.gob.pe/salaprensa/2024/diciembre/NotaPrensaN0992024.doc); [RSNATI 000041-2026](https://www.sunat.gob.pe/legislacion/superAdjunta/rsnati/2026/rsnati-000041-2026.pdf)
- **RS 000048-2026 y su postergación.** Es del 26-mar-2026. Regula nuevos documentos, una nota de crédito o débito por comprobante y la baja dentro de 7 días calendario desde la generación. La RS 000143-2026 postergó su vigencia al 1-ene-2027 y las nuevas designaciones de emisores al 1-abr-2027. [Dato comprobado en norma] — [RS 000048-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000048-2026.pdf); [RS 000143-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000143-2026.pdf)
- **Plazos de envío de CPE.** Factura: hasta 3 días calendario. Resumen diario de boletas: hasta 7 días calendario. [Dato comprobado en norma] — [RS 000003-2023](https://www.sunat.gob.pe/legislacion/superin/2023/000003-2023.pdf)
- **PLE frente a SIRE.** El SIRE (RVIE y RCE) reemplaza al PLE para los registros de ventas y compras. Los demás libros siguen por PLE: la localización de Odoo, por ejemplo, genera PLE 1.1, 1.2, 5.1, 5.3 y 6.1 además de RVIE 14.4 y RCE 8.4/8.5. [Dato comprobado en documentación de proveedor] — [Odoo 19, Perú](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html)
- **GRE.** La guía de remisión electrónica es obligatoria salvo para el RUS, según la documentación de Odoo. El ambiente de pruebas de la GRE de SUNAT no existe. [Dato comprobado en documentación de proveedor; norma no leída] — [Odoo 19, Perú](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html)
- **Bancarización, detracciones y retenciones.**
  - Bancarización: desde S/ 2.000 o US$500 hay que usar medios de pago del sistema financiero.
  - Detracción: no aplica a importes de S/ 700 o menos. Se deposita en el Banco de la Nación, y no depositar se multa con el 50% del importe.
  - Retención del IGV: 3% en comprobantes de más de S/ 700.
  - Retención en recibos por honorarios: 8% en recibos de más de S/ 1.500.
  
  [Dato a confirmar con contador] (cartilla de 2019 e informes; el informe de diseño los marca como "por confirmar") — [SUNAT, Informe 039-2022](https://www.sunat.gob.pe/legislacion/oficios/2022/informe-oficios/i039-2022-7T0000.pdf); [Cartilla de detracciones 2019](https://orientacion.sunat.gob.pe/sites/default/files/inline-files/Cartilla_detracciones.pdf)
- **Cambios en detracciones (sep-2026).** Se anunciaron, pero al 19-nov-2026 no se había encontrado la norma. [No disponible] — según el informe `Referencia de diseño y primer alcance.md` del proyecto.
- **Yape y Plin como comprobantes.** SUNAT habló en abril y mayo de 2026 de llevar al MEF la propuesta de que sus constancias valgan como comprobante. Al 18-nov-2026 no había norma ni proyecto prepublicado. [Dato comprobado: es solo una propuesta] — [Infobae, 18-may-2026](https://www.infobae.com/peru/2026/05/18/sunat-busca-que-pagos-por-yape-y-plin-sean-comprobantes-electronicos-billeteras-advierten-retorno-inminente-al-efectivo/)
- **Plan contable.** El PCGE 2026 se aprobó por Res. 002-2026-EF/30 (1-sep-2026) y es obligatorio desde el 1-ene-2028, con aplicación anticipada permitida. [Dato comprobado en norma] — [El Peruano](https://busquedas.elperuano.pe/dispositivo/NL/2550786-1)
- **Planilla.** Hay una nueva versión del PDT PLAME (Formulario 0601) con base en la UIT 2026, que es de S/ 5.500. [Dato comprobado] — [El Peruano](https://busquedas.elperuano.pe/api/visor_html/2482543-1); [D.S. 301-2025-EF](https://busquedas.elperuano.pe/api/visor_html/2469116-1)
- **Finanzas abiertas.** La SBS prepublicó en oct-2026 la norma de finanzas abiertas, con intercambio de datos previsto para 2028. [Dato comprobado en fuente secundaria] — [El Peruano](https://elperuano.pe/noticia/298729-sbs-fija-ruta-regulatoria)
- **El mercado ya responde al SIRE.** Contasis lanzó Darwin IA para cruzar XML contra el SIRE (sep-2026), y The Factory HKA publica las postergaciones del SIRE. [Declaración comercial] — [Ecosistema Startup](https://ecosistemastartup.com/contasis-lanza-darwin-ia-70-menos-tareas-para-contadores/); [The Factory HKA](https://thefactoryhka.com.pe/novedades/sire-sunat-posterga-octubre-2026/)

### Inferences
- **Momento de entrada** [Inferencia]. Con la RS 000075-2026, el momento en que una mype se formaliza en RER, RMT o General es el momento en que necesita software sí o sí. Es un "momento de compra" que un producto puede acompañar desde el trámite del RUC. El NRUS queda fuera de la obligación: es el segmento donde hay que ganar por valor (caja y ganancia), no por cumplimiento.
- **El SIRE empuja al contador** [Inferencia]. SUNAT ya trae la propuesta de compras y ventas. Un sistema del dueño que cuadre su caja y sus cobros contra esa propuesta le ahorra trabajo al contador, y lo convierte en aliado en lugar de rival.
- **Ninguno de los productos regionales resuelve las tres "patas" del cobro** [Inferencia]. Detracción en el Banco de la Nación, retención del 3% y abono al banco. Más las notas 1 a 1 y la baja a 7 días desde 2027, que exigen rehacer flujos de anulación. Son puntos regulatorios donde un producto peruano de origen tiene ventaja.

### Gaps
- **GRE:** no se verificó en la norma su cronograma de obligatoriedad (remitente y transportista) ni el estado del SEE-SFS en 2026.
- **Detracciones:** no se encontró la norma de los cambios anunciados en septiembre de 2026, ni un decreto de 2026 sobre percepciones.
- **Otros cambios para 2027:** no se verificó si SUNAT anunció para 2027 ampliar el SIRE a otros libros (Diario, Mayor), ni otras novedades de la planilla electrónica (T-Registro) en 2026.
