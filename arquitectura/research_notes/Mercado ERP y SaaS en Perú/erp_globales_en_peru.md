# ERP globales en el Perú: SAP, Oracle, Microsoft y Odoo (fichas de inteligencia competitiva, foco local)

> **Fecha:** 30-nov-2026. **Alcance:** cómo operan en el Perú (partners, localización, clientes, precios locales, implementación, reputación local). La arquitectura global, la IA y el modelo SaaS de estos fabricantes los cubre otro investigador.
>
> **Límites de esta sesión (léase antes de usar las cifras).**
> 1. El presupuesto de búsquedas web del turno se agotó tras 15 búsquedas (límite compartido entre agentes).
> 2. WebFetch no pudo abrir learn.microsoft.com, www.odoo.com, news.sap.com, alfapeople.com ni erpsoftwareblog.com: esos dominios no están permitidos en la red de esta sesión. Hay que habilitarlos para verificar.
> 3. Quartr exige suscripción, así que no hay cifras financieras.
>
> Por eso, los hallazgos nuevos salen del **resumen que el buscador hizo de cada página citada**. Las páginas no se leyeron completas, y el redactor debe verificar las cifras clave antes de publicarlas. Los hallazgos de las notas del 18-nov-2026 (`Arquitectura fundacional de Coddvisor/`) se reutilizan citando su fuente original.
>
> **Etiquetas:** [Dato comprobado] = fuente primaria u oficial (fabricante, organismo, documentación) o prensa seria que reporta un hecho; [Declaración comercial] = afirmación de un fabricante o partner con fines de venta, sin verificación independiente; [Estimación]; [Inferencia]; [Hipótesis]; [No disponible].
>
> **No cubiertos:** Infor, Epicor, Sage, Totvs, IFS, Acumatica y Unit4. El presupuesto se agotó antes de buscarlos, así que no hay evidencia, ni a favor ni en contra, de su presencia en el Perú.

## 1. Perfil y presencia en el Perú (oficina, partners, clientes verificables, segmento)

### Takeaway
SAP es el único de los cuatro con **filial y gerencia propia comprobadas en el Perú** (Perú y Ecuador comparten gerente). También es el único con una cartera de clientes peruanos grandes publicada en 2025–2026 (minería, cemento, banca, salud, Petroperú). Oracle (NetSuite), Microsoft (Business Central) y Odoo llegan al Perú **a través de partners**, y casi no hay casos de clientes peruanos verificables. Odoo muestra la red de partners locales más densa para PYMEs, pero no hay un conteo oficial.

### Cited Findings

**SAP**
- [Dato comprobado] SAP se fundó en 1972 — [SAP LAC, biografías](https://news.sap.com/latinamerica/sala-de-prensa/biografias/sap-lac/) (consultado 30-nov-2026).
- [Dato comprobado] SAP nombró a **Ignacio Pascual** gerente general para **Perú y Ecuador** (5-sep-2025) — [Forbes Perú](https://forbes.pe/negocios/2025-09-05/ignacio-pascual-fue-nombrado-nuevo-gerente-general-de-sap-para-peru-y-ecuador).
- [Dato comprobado] En abril de 2023, Vanessa Gamboa reemplazó a José del Río, que fue *country manager* de SAP en el Perú durante 9 años (13-abr-2023) — [Forbes Perú](https://forbes.pe/capital-humano/2023-04-13/vanessa-gamboa-es-la-nueva-gerente-general-de-sap-peru/). [Inferencia] SAP tiene gerencia local continua al menos desde ~2014.
- [Dato comprobado] SAP publicó un puesto de "Country Sales Leader Peru & Ecuador" con sede en Santiago de Surco (Lima); la fecha no es visible — [jobs.sap.com](https://jobs.sap.com/job/SANTIAGO-DE-SURCO-Country-Sales-Leader-Peru-&-Ecuador-0033/1195208101). [Inferencia] La oficina propia está en Lima.
- **Clientes peruanos con caso publicado** (todos [Declaración comercial]: los publica el fabricante o su implementador):
  - **Minas Buenaventura**: apuesta por **S/4HANA Cloud** en un proyecto de reimplementación (may-2026) — [SAP News LatAm](https://news.sap.com/latinamerica/2026/05/minas-buenaventura-acelera-su-transformacion-digital-con-sap/).
  - **Minsur**: migración a SAP Cloud (jul-2026) — [SAP News LatAm](https://news.sap.com/latinamerica/2026/07/minsur-lidera-transformacion-digital-en-sector-minero-con-sap-cloud/). El líder del proyecto dice en LinkedIn que el "Proyecto Conecta" de S/4HANA corrió de enero de 2025 a enero de 2026 — [LinkedIn](https://pe.linkedin.com/in/mcusihuallpa).
  - **Cementos Pacasmayo**: más de 120 aplicaciones; salida en vivo "en solo 6 meses", con NTT Data como implementador (SAP Connect Day, abr-2026) — [SAP News LatAm](https://news.sap.com/latinamerica/2026/04/sap-connect-day-impulsando-la-proxima-generacion-de-negocios/).
  - **BCP** presentó SAP Multi-Bank Connectivity y **Auna** su transformación con SAP BTP (evento SAP Perú, oct-2025) — [SAP News LatAm](https://news.sap.com/latinamerica/2025/10/empresas-peruanas-aceleran-adopcion-de-la-ia/).
  - **Hochschild Mining**: S/4HANA en las 15 compañías del grupo, con "hasta un 60%" menos desarrollos (caso de Seidor, **~2022**) — [Seidor PDF](https://proimg.seidor.com/sites/default/files/2022-01/Hochschild-SAP-S4HANA.pdf).
  - **Toyota del Perú**: migración a S/4HANA sobre AWS (caso de Seidor, **~2022**) — [Seidor PDF](https://proimg.seidor.com/sites/default/files/2022-01/TOYOTA_Caso%20de%20%C3%A9xito.pdf).
  - Tesis PUCP sobre automatización contable en SAP S/4HANA en una empresa peruana de consumo masivo — [PUCP](https://tesis.pucp.edu.pe/bitstreams/efba6081-54cd-4963-9689-802f442d940c/download).
- [Dato comprobado] Un documento de "contrataciones futuras" de **Petroperú** para un servicio de gestión de aplicaciones exige que el postor tenga un certificado de SAP como *Service Partner* o *Partner*, y que uno de los tres servicios acreditados sea la implementación o el mantenimiento de SAP ERP. No muestra el monto — [Petroperú, convocatorias](https://convocatorias.petroperu.com.pe/Storage/tbl_contrataciones_futuras/fld_1461_Documentos_del_proceso_file/512-k4Ql5On2Um3Ht5T.pdf). El buscador devolvió varios PDF de la misma serie (354, 440, 467, 521, 527) y no pude abrirlos para confirmar en cuál está la cláusula. [Inferencia fuerte] Petroperú opera SAP ERP.
- **Partners de SAP en el Perú** (no hay un conteo oficial; el Partner Finder no se pudo abrir):
  - [Dato comprobado] **XPLORA Group** (San Isidro, Lima) figura en el directorio de SAP con SAP Business One. Ofrece facturación electrónica, receptor electrónico, apps móviles y verticales para minería, restaurantes y clubes — [SAP Partner profile](https://www.sap.com/partners/profile/xplora-group).
  - [Declaración comercial] **Exxis** se especializa solo en SAP Business One, dice tener más de 1.500 clientes y presencia en 7 países de LatAm, Perú incluido — [Perfil de Exxis en G2](https://www.g2.com/products/exxis/reviews).
  - [Declaración comercial] **Seidor** se presenta como SAP Platinum Partner con SAP Business One — [Seidor](https://www.seidor.com/en-us/sap-business-one). SAP News reporta una implementación de Seidor en el Perú hecha "totalmente de manera remota" (fecha no visible) — [SAP News LatAm](https://news.sap.com/latinamerica/?p=123772).
  - [Declaración comercial] **GuruSoft** vende un add-on para SAP Business One que envía documentos electrónicos a SUNAT — [GuruSoft Perú](https://guru-soft.com/en/peru/); [GuruSoft B1](https://guru-soft.com/en/?p=53184).
  - [Dato comprobado] **NTT Data** fue el implementador de Pacasmayo (ver arriba).
- [Dato comprobado] Segmento: SAP lanzó "Grow with SAP", una oferta cloud para empresas medianas (oct-2023) — [SAP News LatAm](https://news.sap.com/latinamerica/2023/10/grow-with-sap-nueva-oferta-cloud-para-ayudar-medianas-empresas/).

**Oracle (NetSuite, Fusion Cloud ERP, JD Edwards)**
- [Declaración comercial] **Nufocus** se presenta como "Alliance Partner #1 de Oracle+NetSuite en Perú". En LinkedIn publica dos casos peruanos: **Netcall Group** (finanzas, compras, ventas y reportes en una plataforma, con cierres más rápidos) y **Knight Piésold Consulting Perú** (NetSuite adaptado a su estructura regional). Las publicaciones están en perfiles de empleados que el buscador asoció a esos casos: [LinkedIn 1](https://pe.linkedin.com/in/josecalderondiaz); [LinkedIn 2](https://pe.linkedin.com/in/betsabeneyra/en). No pude abrirlos para confirmar en cuál está cada caso.
- [Declaración comercial] **LatamReady** (Miami) vende la localización peruana de NetSuite y dice ser "la única solución de localización certificada por NetSuite" — [LatamReady, funciones Perú](https://latamready.qwilr.com/NetSuite-Peru-LatamReady-Features-YHa0xbvQhejP); [LatamReady e-book](https://latamready.qwilr.com/LatamReady-E-book-s0MCBLIcTFSx).
- [No disponible] No obtuve evidencia sobre la oficina de Oracle en el Perú, ni sobre clientes peruanos de Fusion Cloud ERP o JD Edwards: el presupuesto se agotó antes de buscarlos.

**Microsoft (Business Central, Finance & Operations)**
- [Dato comprobado] En Business Central online, el Perú es un país **localizado por partners** ("Partner"). Su base es la versión W1, su estado es "Available" y su código de entorno es PE — [Microsoft Learn, disponibilidad por país](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/compliance/apptest-countries-and-translations). Visto en una copia localizada de la página vía buscador; la tabla en-us no se pudo abrir.
- [Dato comprobado] En AppSource hay dos partners con apps de Business Central para el Perú. **LLB Business Solutions** tiene "Electronic Invoicing Peru" y una localización LATAM que incluye al Perú — [AppSource LLB FE Perú](https://appsource.microsoft.com/en-us/product/web-apps/PUBID.llbusinesssolutionsllc1580159119255|AID.llb_fe_pe_bc|PAPPID.2939b259-52ce-41e6-b27d-69f37ab9a321); [Marketplace LLB LATAM](https://marketplace.microsoft.com/product/web-apps/PUBID.llbusinesssolutionsllc1580159119255|AID.llb_loca_w1_bc|PAPPID.d48147b9-7319-4b33-9e75-4fed4d0edc8e). **AlfaPeople** tiene "Localización Perú" — [Marketplace AlfaPeople](https://marketplace.microsoft.com/product/web-apps/PUBID.alfapeople%7CAID.apd365forbcperu%7CPAPPID.ce3789bf-f4e7-4497-a13b-e642a49cb63d).
- [Dato comprobado] Para Finance & Operations, Microsoft incluyó en su plan de la oleada 1 de 2025 "Expand localization in LATAM countries for Peru", con disponibilidad general en jul-2025 — [Microsoft Learn, plan 2025 oleada 1](https://learn.microsoft.com/en-us/dynamics365/release-plan/2025wave1/finance-supply-chain/dynamics365-finance/expand-localization-latam-countries-peru); [blog de Microsoft sobre cobertura LatAm](https://cloudblogs.microsoft.com/dynamics365/?p=177935).
- [No disponible] No encontré casos publicados de clientes peruanos de Business Central ni de F&O, ni el número de partners de Dynamics en el Perú.

**Odoo**
- **Partners con sede en Lima** (niveles tomados de sus fichas o autodeclarados; sin conteo oficial):
  - [Declaración comercial] **OZ Solutions S.A.C.**: Gold, San Isidro, "proyectos exitosos con más de 300 usuarios" — [odoo.com](https://www.odoo.com/partners/oz-solutions-s-a-c-4378126).
  - [Declaración comercial] **Alwa Perú**: Gold, Miraflores. Aparece en un directorio de terceros — [ERP Research](https://www.erpresearch.com/odoo-partners).
  - [Declaración comercial] **TechUltra Solutions**: dice ser Gold Partner desde 2021, con oficina en San Miguel — [TechUltra](https://www.techultrasolutions.com/locations/peru).
  - [Declaración comercial] **INTI TEC**: "Silver Partner oficial de Odoo en Perú", en Magdalena del Mar — [odoo.com](https://www.odoo.com/partners/inti-tec-1141265).
  - [Declaración comercial] **Ganemo**: Silver, Lima, 6 consultores certificados en la v18 y foco en finanzas y seguros — [odoo.com](https://www.odoo.com/partners/ganemo-2996254); [ERP Research](https://www.erpresearch.com/odoo-partners/ganemo).
  - [Dato comprobado] Otras fichas de partner peruano en odoo.com: **NextPro SAC** — [odoo.com](https://www.odoo.com/partners/nextpro-sac-3543030); **Adaptapro EIRL**, en San Isidro, cuya descripción habla de equipos textiles y no de Odoo — [odoo.com](https://www.odoo.com/es_ES/partners/adaptapro-eirl-4504859).
  - Hay clientes de referencia publicados por partners, como **Sinetics** — [odoo.com](https://www.odoo.com/customers/sinetics-6018365).
- [Dato comprobado] ERP Research lista 2.202 implementadores de Odoo en el mundo, sin desglose por país (directorio de terceros) — [ERP Research](https://www.erpresearch.com/odoo-partners).
- [Dato comprobado] Odoo publica su localización peruana oficial como app — [Odoo, Localización peruana](https://www.odoo.com/es_ES/app/localization-peru).

### Inferences
- [Inferencia] En el Perú, el mapa por segmento parece ser este:
  - **SAP S/4HANA** domina la gran empresa (minería, cemento, banca, salud y el Estado con Petroperú).
  - **SAP Business One** compite en la empresa mediana a través de partners especializados (Exxis, Seidor, XPLORA).
  - **Odoo** es el ERP global con más partners pequeños y medianos en Lima.
  - **NetSuite** y **Business Central** son nichos que dependen de pocos partners y de localizaciones de terceros.
- [Inferencia] Ninguno de los cuatro muestra evidencia de atacar a la **microempresa** peruana. Para Coddvisor, el competidor directo entre estos fabricantes es Odoo (precio bajo y localización oficial), seguido de lejos por Business One y Business Central en la pequeña empresa alta.
- [Inferencia] Los casos de SAP en 2025–2026 son todos migraciones a la nube (S/4HANA Cloud, BTP). La conversación de SAP con la gran empresa peruana es hoy "pasar a la nube", no "adoptar un ERP".

### Gaps
- Número de partners por fabricante según los directorios oficiales (SAP Partner Finder, Microsoft partner directory, NetSuite partners, odoo.com/partners filtrado por Perú). Las páginas no se pudieron abrir (DNS bloqueado o presupuesto agotado).
- Número de clientes por fabricante en el Perú: ninguna fuente lo da.
- Oficina propia de Oracle y de Microsoft en el Perú (existencia, tamaño, gerencia). No se buscó.
- Clientes peruanos de Fusion Cloud ERP, JD Edwards, Business Central, F&O y SAP Business ByDesign.
- Perfil global (año de fundación, fundadores, tamaño, facturación) de Oracle, Microsoft y Odoo. Lo cubre el investigador global; aquí no se verificó, y Quartr no estuvo disponible.
- Infor, Epicor, Sage, Totvs, IFS, Acumatica y Unit4: sin búsqueda. Hay que verificar su presencia en el Perú en una sesión siguiente.

## 2. Producto y tecnología, en lo que afecta al cliente peruano

### Takeaway
Lo que más pesa en el Perú es **dónde corre el sistema y qué parte de la IA está disponible en español y en la región**, no la arquitectura global:
- Los agentes de Business Central solo están validados en inglés.
- NetSuite Next y Ask Oracle solo están disponibles en EE. UU. y Canadá.
- No se confirmó Joule para SAP Business One.
- Odoo 19 trae IA nativa, pero solo la describen partners.

Business Central para el Perú se aloja en la geografía de Azure de Brasil, según una fuente de terceros.

### Cited Findings
**SAP**
- [Dato comprobado] Una presentación de SAP de 2023 (release 2302) titulada "SAP S/4HANA Cloud, public edition: Localization Coverage" lista al **Perú entre las localizaciones disponibles** — [ASUG, slides de SAP](https://blog.asug.com/hubfs/Chapter%20Events/7.28%20SAP%20Localization%20SLides.pdf). El dato es de 2023; la lista vigente está en [SAP, "available country versions"](https://www.sap.com/documents/2024/03/36d33508-b27e-0010-bca6-c68f7e60039b.html), que no se pudo leer.
- [Dato comprobado, con conflicto] Las cifras de cobertura no coinciden. SAP dice que S/4HANA Cloud está disponible en "69 países" y "34 idiomas" — [SAP, localización](https://www.sap.com/products/embedded-localization.html). El FAQ de la comunidad SAP habla de localización de fábrica para "60 países/regiones" — [SAP Community FAQ](https://pages.community.sap.com/topics/localization-s4hana-cloud/faq).
- [Dato comprobado] Una nota de conocimiento (KBA) de SAP lista al Perú entre los países donde S/4HANA Cloud Public Edition **no** soporta como función localizada algunos formatos de extracto bancario (MT940, Multicash), lo que puede exigir desarrollo propio. Otra KBA documenta un parche de zona horaria específico del Perú para hojas de entrada de servicios en la versión 2408 — [SAP KBA 3547712](https://userapps.support.sap.com/sap/support/knowledge/en/3547712); [SAP KBA 3657418](https://userapps.support.sap.com/sap/support/knowledge/en/3657418); [SAP KBA 3527075](https://userapps.support.sap.com/sap/support/knowledge/en/3527075). El buscador devolvió las tres, pero no pude abrirlas para asignar cada dato a su nota.
- [Dato comprobado, sin fecha] Una KBA de SAP dice que SAP "no planea entregar versiones de país completas para los países de Sudamérica" en **SAP Business ByDesign**, así que no habrá extractos bancarios localizados. La nota no nombra al Perú — [SAP KBA 3388229](https://userapps.support.sap.com/sap/support/knowledge/en/3388229) (una de las KBA devueltas; no verifiqué cuál). La alternativa es el *Localization Toolkit* para partners — [blog SAP, 2017](https://blogs.sap.com/2017/02/10/sap-byd-localization-toolkit-and-language-adaptation-tool-services.-set-new-subsidiaries-anywhere-in-the-world./).
- [Dato comprobado] Joule abarca más de 35 soluciones SAP y más de 2.500 *skills*, sobre todo en S/4HANA y la nube. No se confirmó Joule para SAP Business One en 2026 (nota del 18-nov-2026) — [SAP Business AI Q1 2026](https://news.sap.com/2026/04/sap-business-ai-release-highlights-q1-2026/); [Innormax](https://innormax.com/post/what-ai-capabilities-can-we-expect-in-sap-business-one-2026).
- [Dato comprobado] El principio de "núcleo limpio" de SAP solo admite extensiones por APIs y puntos liberados — [SAP Learning](https://learning.sap.com/courses/sap-enterprise-architects/exploring-how-to-make-extensions-clean-core-compliant).

**Oracle NetSuite**
- [Dato comprobado] NetSuite 2026.1 (feb-2026) trajo el emparejamiento de transacciones bancarias con IA. **NetSuite Next y Ask Oracle solo están disponibles en EE. UU. y Canadá**; esto lo dice Versich citando a diginomica (fuente secundaria). La "Autonomous Close" tiene un estado de disponibilidad en disputa (nota del 18-nov-2026) — [Versich](https://versich.com/blog/netsuite-suiteworld-2026-recap/); [Futurum](https://futurumgroup.com/?p=97129).
- [Dato comprobado] Las personalizaciones de NetSuite se empaquetan con SuiteCloud Development Framework (SDF), y SuiteBundler ya no recibe actualizaciones — [Oracle NetSuite Help](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_161851742970.html).

**Microsoft**
- [Estimación de terceros] Para el Perú, Business Central figura como "Partner / W1" con geografía de Azure en **Brasil** — [Digmatix](https://www.digmatix.com/en/blogs/dynamics-365-business-central-guide-to-country-and-language-availability). No es documentación de Microsoft.
- [Dato comprobado] Business Central online solo admite extensiones AL; la modificación directa del código base ya no existe en la nube — [Microsoft Learn, playbook](https://learn.microsoft.com/en-my/dynamics365/business-central/dev-itpro/administration/migrate-nav-customization-playbook).
- [Dato comprobado] En la oleada 1 de 2026, Business Central puso en disponibilidad general mejoras de sus agentes de pedidos de venta y de cuentas por pagar. El **Payables Agent solo está validado en inglés**, y el Expense Agent y su versión en español siguen en *preview* (1-jul-2026). Los agentes se cobran con Copilot Credits (nota de verificación del 18-nov-2026) — [Microsoft Learn, plan 2026 oleada 1](https://learn.microsoft.com/en-us/dynamics365/release-plan/2026wave1/smb/dynamics365-business-central/planned-features); [Payables Agent](https://learn.microsoft.com/en-us/dynamics365/business-central/payables-agent).

**Odoo**
- [Dato comprobado] Odoo es un monolito en Python. En producción se usa multiproceso: (CPUs × 2) + 1 workers, un worker por ~6 usuarios concurrentes — [Odoo 18, Deploy](https://www.odoo.com/documentation/18.0/administration/on_premise/deploy.html).
- [Declaración comercial] Odoo 19 (sep-2025) trae Ask AI, agentes de IA, campos con IA y digitalización de facturas. Todas las fuentes encontradas son partners, y el "98% de precisión" no está verificado — [Octura, may-2026](https://octurasolutions.com/resources/10-best-odoo-ai-features-that-actually-ship-in-2026); [Certum](https://www.certumsolutions.com/library/odoo-ai-setup-your-own-agents).
- [Dato comprobado] Un módulo de Odoo puede extender en el lugar los modelos de otro (`_inherit`). Una base con módulos propios no se actualiza hasta que esos módulos tengan versión nueva, lo que crea riesgo de quedarse atado a una versión — [Odoo ORM](https://www.odoo.com/documentation/18.0/developer/reference/backend/orm.html).

### Inferences
- [Inferencia] La IA "de vitrina" de los grandes llega tarde o incompleta al Perú: agentes solo en inglés (Business Central), funciones solo en EE. UU. y Canadá (NetSuite) y Joule concentrado en S/4HANA, no en B1. Un asistente en español que entienda los comprobantes SUNAT es hoy un espacio sin dueño entre estos fabricantes.
- [Inferencia] En los cuatro, la localización peruana vive **fuera del núcleo**: como extensiones de partners (Business Central, NetSuite, B1), como un módulo de país dentro del monolito (Odoo) o como una versión de país con huecos documentados (S/4HANA Cloud, sin MT940). Cada parche de SUNAT depende del ritmo de un tercero.
- [Hipótesis] Si Business Central para el Perú se aloja en Brasil, la latencia es comparable a la de la región São Paulo que eligió Coddvisor, así que eso no es una ventaja competitiva para ninguno.

### Gaps
- Certificaciones de seguridad, funcionamiento offline, apps móviles y frecuencia de actualizaciones, vistas desde el Perú. No se buscaron; el investigador global cubre lo genérico.
- Estado vigente (nov-2026) de la versión de país Perú en S/4HANA Cloud Public Edition. El dato es de 2023.
- Si Joule, Copilot y Odoo AI funcionan en español peruano con documentos SUNAT. No hay evidencia.

## 3. Localización peruana: quién la provee y qué tan madura es

### Takeaway
Solo **Odoo** (módulos oficiales `l10n_pe` y `l10n_pe_edi`) y **Microsoft F&O** (desde jul-2025) traen localización peruana **del propio fabricante**. SAP S/4HANA la trae a través de Document and Reporting Compliance. Para SAP Business One, SAP ByDesign, NetSuite y Business Central, la localización la venden **partners** como complemento. **No encontré evidencia de soporte de SIRE, guía de remisión electrónica, PLAME/T-Registro ni tipo de cambio SBS en ninguno**: la búsqueda no llegó, no es que se haya comprobado que falten.

### Cited Findings

| Producto | Quién localiza | Facturación electrónica (CPE) | Otros tributos y libros | Fuente |
|---|---|---|---|---|
| SAP S/4HANA (Document Compliance) | Fabricante | UBL 2.1; conexión directa a SUNAT **o** vía OSE; "SAP no certifica OSE, SUNAT certifica su interoperabilidad" (2020) [Dato comprobado] | Sin evidencia de PLE, SIRE ni detracciones en esta sesión | [Blog SAP, 21-may-2020](https://blogs.sap.com/2020/05/21/sap-document-compliance-for-peru-faq-on-ubl-2.1-and-ose/) |
| SAP Business One | Partners | XPLORA: FE y receptor electrónico; GuruSoft: add-on que envía a SUNAT [Declaración comercial] | Sin evidencia | [XPLORA](https://www.sap.com/partners/profile/xplora-group); [GuruSoft](https://guru-soft.com/en/peru/) |
| SAP ByDesign | Sin versión de país completa para Sudamérica; partners con el *toolkit* [Dato comprobado, sin fecha] | Sin evidencia | Sin evidencia | [KBA 3388229](https://userapps.support.sap.com/sap/support/knowledge/en/3388229) |
| Oracle NetSuite | Ayuda nativa de impuestos del Perú: SUNAT y declaración mensual de IGV [Dato comprobado]. Localización completa de **LatamReady** [Declaración comercial] | LatamReady: facturación electrónica | LatamReady: formularios SUNAT mensuales y anuales, **PLE** (incluye libro caja y bancos), motor de retenciones en compras y ventas, pagos masivos en formatos bancarios locales | [NetSuite Help, Peru Tax Topics](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_N1949362.html); [LatamReady](https://latamready.qwilr.com/NetSuite-Peru-LatamReady-Features-YHa0xbvQhejP) |
| Business Central | Partners (Microsoft: país "Partner", base W1) [Dato comprobado] | **LLB**: emitir, firmar y validar FE desde BC; ediciones Essentials y Premium; idiomas en-US, es-ES y es-MX [Dato comprobado en AppSource]. **AlfaPeople**: FE integrada con **Gosocket** [Declaración comercial] | LLB: PLE, detracciones, percepciones y retenciones, según un blog de terceros [no verificado]. AlfaPeople: cálculo y reportes tributarios para SUNAT; integraciones con terceros "pueden requerir componentes adicionales" | [AppSource LLB](https://appsource.microsoft.com/en-us/product/web-apps/PUBID.llbusinesssolutionsllc1580159119255|AID.llb_fe_pe_bc|PAPPID.2939b259-52ce-41e6-b27d-69f37ab9a321); [erpsoftwareblog](https://erpsoftwareblog.com/?p=155079); [AlfaPeople BC V2 es (abr-2026)](https://alfapeople.com/wp-content/uploads/2026/04/AlfaPeople_Peru-BC_V2_es.pdf); [Marketplace AlfaPeople](https://marketplace.microsoft.com/product/web-apps/PUBID.alfapeople%7CAID.apd365forbcperu%7CPAPPID.ce3789bf-f4e7-4497-a13b-e642a49cb63d) |
| Dynamics 365 F&O | Fabricante desde 2025, más partners | El plan dice "Electronic Invoicing" para el Perú con GA en jul-2025. La página de cobertura la daba como "Planned" para la oleada 2 de 2025 (conflicto) [Dato comprobado, fechas en conflicto] | AlfaPeople publica además un documento "Peru FO" (jun-2026) | [Plan 2025 oleada 1](https://learn.microsoft.com/en-us/dynamics365/release-plan/2025wave1/finance-supply-chain/dynamics365-finance/expand-localization-latam-countries-peru); [Cobertura de facturación electrónica](https://learn.microsoft.com/en-us/dynamics365/finance/localizations/global/e-invoicing-coverage); [AlfaPeople Peru FO](https://alfapeople.com/wp-content/uploads/2026/06/AlfaPeople_Peru-FO_1_en.pdf) |
| Odoo | Fabricante (`l10n_pe`: plan de cuentas, impuestos y tipos de documento; `l10n_pe_edi`: CPE) | Odoo firma y envía al OSE **Digiflow vía IAP**, que devuelve el CDR. Cada envío consume créditos IAP, y **reenviar tras un error consume otro**. Alternativa de terceros: **OdooFact** con Nubefact como PSE/OSE, disponible para la v19 [Dato comprobado] | Sin evidencia de PLE, SIRE, detracciones ni GRE en esta sesión | [Odoo 18, Perú](https://www.odoo.com/documentation/18.0/es/applications/finance/fiscal_localizations/peru.html); [Odoo 19, Perú](https://www.odoo.com/documentation/19.0/es/applications/finance/fiscal_localizations/peru.html); [OdooFact v19](https://apps.odoo.com/apps/modules/19.0/l10n_pe_edi_odoofact) |

- [Dato comprobado] Un artículo de sep-2026 explica a usuarios de Business Central el modelo SUNAT de CPE, PSE y OSE, lo que muestra que el mercado peruano de Business Central todavía necesita formación básica — [erpsoftwareblog, sep-2026](https://erpsoftwareblog.com/2026/09/business-central-peru-understanding-sunats-cpe-pse-and-ose-model/).
- [Dato comprobado] La documentación de Odoo pide elegir un proveedor de firma electrónica que firme los documentos y gestione la respuesta de SUNAT — [Odoo 14, Perú (es)](https://www.odoo.com/documentation/14.0/es/applications/finance/fiscal_localizations/peru.html).

### Inferences
- [Inferencia] La madurez fiscal de estos ERP en el Perú está **fragmentada por partner**. Dos clientes de Business Central pueden tener coberturas distintas de detracciones o PLE según si compraron LLB o AlfaPeople. Lo mismo pasa con B1 (XPLORA o GuruSoft) y con NetSuite (LatamReady). Ese es el "costo oculto" central: localización, horas de consultoría y dependencia de un tercero para cada cambio de SUNAT.
- [Inferencia] En Odoo, el costo por documento vía IAP y el recobro por reintento son una fricción real para un negocio que emite muchas boletas de monto bajo. Coddvisor puede competir con "emisión ilimitada incluida" o con reintentos que no se cobran.
- [Inferencia] Que Microsoft haya localizado el Perú en F&O en 2025 (y no en Business Central) indica que ve al Perú como un mercado de empresa mediana y grande, no de PYME.

### Gaps
- Soporte de **SIRE** (registro de ventas y compras, obligatorio por fases), **guía de remisión electrónica**, **percepciones**, **PLAME/T-Registro** y **tipo de cambio SBS** en cada producto. Sin evidencia en esta sesión.
- Si `l10n_pe_edi` es solo Enterprise y qué cubre la comunidad: módulos OCA o repositorios "odoo-peru" en GitHub. La búsqueda se bloqueó por presupuesto. [Hipótesis] El EDI oficial de Odoo es Enterprise y la comunidad depende de módulos de terceros; hay que verificarlo en GitHub.
- Si SAP Business One tiene una localización peruana del propio fabricante o solo de partners.
- Planilla peruana (PLAME, CTS, gratificaciones) en cualquiera de los cuatro: sin evidencia.

## 4. Cobertura de módulos (finanzas, ventas, compras, inventario, FE, POS, CRM, RR. HH., planilla, producción, BI, multisede, IA)

### Takeaway
Los cuatro son suites completas a nivel global, pero en el Perú la cobertura **efectiva** se corta en lo que el partner localizó. La evidencia local de esta sesión solo cubre finanzas y tributos (sección 3) y algunos verticales de partners de B1. La planilla peruana no aparece en ninguno.

### Cited Findings
- [Declaración comercial] XPLORA agrega a SAP Business One FE, receptor electrónico, apps móviles y verticales de minería, restaurantes y clubes — [SAP Partner profile](https://www.sap.com/partners/profile/xplora-group).
- [Declaración comercial] LatamReady cubre en NetSuite impuestos, PLE, retenciones y pagos bancarios masivos con formatos peruanos — [LatamReady](https://latamready.qwilr.com/NetSuite-Peru-LatamReady-Features-YHa0xbvQhejP).
- [Dato comprobado] Odoo vende "One App Free" (una sola app gratis) y planes Standard y Custom que incluyen todas las apps; la implementación no está incluida — [odoo.com/pricing](https://www.odoo.com/pricing) (nota del 18-nov-2026).
- [Dato comprobado] El BCP usa SAP Multi-Bank Connectivity, un módulo de conectividad bancaria y tesorería — [SAP News LatAm, oct-2025](https://news.sap.com/latinamerica/2025/10/empresas-peruanas-aceleran-adopcion-de-la-ia/).

### Inferences
- [Inferencia] Para un negocio peruano pequeño, "tener el módulo" no basta: el POS con boleta, la detracción con constancia del Banco de la Nación y la planilla con PLAME dependen de la localización. En estos ERP esa localización es la parte menos madura y más cara.
- [Inferencia] Dónde Coddvisor puede diferenciarse ante estos ERP: tesorería y cobros con medios locales (Yape, Plin, transferencias inmediatas) y conciliación con bancos peruanos. Solo apareció evidencia de algo así en SAP para un banco grande.

### Gaps
- Matriz de módulos por producto con evidencia peruana: POS localizado, planilla, producción y BI. No se alcanzó a buscar.
- Integraciones con bancos peruanos (BCP, Interbank, BBVA, Scotiabank) y billeteras (Yape, Plin) en cada ERP.

## 5. UX/UI (demos, videos, curva de aprendizaje)

### Takeaway
**No evaluable en esta sesión.** No se pudo abrir ninguna demo ni ningún video oficial, ni consultar reseñas, porque el presupuesto de búsquedas se agotó y los dominios estaban bloqueados. Las puntuaciones de UX de la sección 8 son rangos razonados, no mediciones.

### Cited Findings
- [Dato comprobado] El único indicio local de curva de aprendizaje: la directora TIC de Buenaventura destacó "la revisión de cada proceso y la capacitación del equipo" como claves de su reimplementación de S/4HANA Cloud — [SAP News LatAm, may-2026](https://news.sap.com/latinamerica/2026/05/minas-buenaventura-acelera-su-transformacion-digital-con-sap/).

### Inferences
- [Hipótesis] Supuestos de partida que hay que validar con demos: SAP Fiori y Business Central son modernos pero densos; SAP Business One y JD Edwards tienen interfaces de generación anterior; Odoo es el más liviano visualmente de los cuatro.

### Gaps
- Demos públicas y videos oficiales: canales de SAP, Oracle NetSuite, Microsoft Dynamics 365 y Odoo; Odoo tiene prueba gratis y demo en línea. Ninguno se revisó.
- Pasos para operaciones frecuentes (emitir boleta, registrar cobro, conciliar) medidos en cada producto.
- Accesibilidad y onboarding en español.

## 6. Comercial: precios, implementación, canales y costos ocultos en el Perú

### Takeaway
Solo **Odoo** publica precios por usuario (US$ ~9–20 por usuario al mes). SAP, Oracle y los partners de Microsoft no publican precios peruanos. En los cuatro, la implementación y la localización se cobran aparte. La única señal de compra pública encontrada (Petroperú) exige partners certificados por SAP, pero no muestra montos.

### Cited Findings
- [Dato comprobado] Precios de Odoo: One App Free; Standard desde unos US$ 8,95–11,20 por usuario al mes; Custom desde unos US$ 16,40–20,40 por usuario al mes, con instalación propia y Odoo.sh. **La implementación no está incluida** — [odoo.com/pricing](https://www.odoo.com/pricing) (nota del 18-nov-2026; la página muestra rangos y no se volvió a verificar hoy).
- [Dato comprobado] Odoo cobra créditos IAP por cada CPE enviado al OSE, y cada reintento consume otro crédito — [Odoo 18, Perú](https://www.odoo.com/documentation/18.0/es/applications/finance/fiscal_localizations/peru.html).
- [Dato comprobado, 2018] En SAP Business ByDesign, cada versión de país estándar adicional costaba 800 € al mes — [blog SAP, FAQ de localización, 1-ago-2018](https://blogs.sap.com/2018/08/01/localization-at-sap-business-bydesign-frequently-asked-questions/).
- [No disponible] Precio de SAP Business One en el Perú. Seidor publica una guía de precios y licencias (orientada a España) que no se pudo leer — [Seidor](https://www.seidor.com/en-es/blog-pyme/full-guide-pricing-and-licenses-sap-business-one).
- [Dato comprobado] Los agentes de Business Central se cobran con Copilot Credits — [Microsoft Learn](https://learn.microsoft.com/en-us/dynamics365/business-central/payables-agent) (nota del 18-nov-2026). AlfaPeople advierte que las integraciones con terceros "pueden requerir componentes adicionales" — [AlfaPeople BC V2 es](https://alfapeople.com/wp-content/uploads/2026/04/AlfaPeople_Peru-BC_V2_es.pdf).
- [Dato comprobado] Petroperú exige un certificado de SAP como *Service Partner* o *Partner* para su servicio de gestión de aplicaciones; el monto no se ve — [Petroperú](https://convocatorias.petroperu.com.pe/Storage/tbl_contrataciones_futuras/fld_1461_Documentos_del_proceso_file/512-k4Ql5On2Um3Ht5T.pdf).
- [Declaración comercial] Pacasmayo salió en vivo en 6 meses con S/4HANA (abr-2026) — [SAP News LatAm](https://news.sap.com/latinamerica/2026/04/sap-connect-day-impulsando-la-proxima-generacion-de-negocios/). El proyecto de Minsur duró unos 12 meses, de ene-2025 a ene-2026 — [LinkedIn](https://pe.linkedin.com/in/mcusihuallpa).
- [Declaración comercial] Seidor implementó SAP B1 en el Perú de forma totalmente remota — [SAP News LatAm](https://news.sap.com/latinamerica/?p=123772).
- [Dato comprobado] Canales: SAP vende directo y por partners (Seidor, Exxis, XPLORA, NTT Data). NetSuite (Nufocus, LatamReady), Business Central (LLB, AlfaPeople) y Odoo (OZ, Alwa, INTI TEC, Ganemo, TechUltra) venden solo por partners. Fuentes en la sección 1.

### Inferences
- [Estimación] El costo de entrada a un ERP global en el Perú es la licencia más la localización de partner, la implementación por horas y el mantenimiento anual. Para S/4HANA, los proyectos documentados duran de 6 a 12 meses. Eso pone a estos productos fuera del alcance de la micro y pequeña empresa, con la posible excepción de Odoo Standard implementado de forma mínima.
- [Inferencia] Que Odoo cobre por documento vía IAP y Business Central por crédito de IA confirma la tendencia a cobrar por uso además del asiento. Para la PYME peruana eso hace menos predecible el gasto mensual.

### Gaps
- Precios observables en el Perú (cotizaciones públicas de partners, licitaciones de SEACE/OECE con montos para SAP, Oracle o Dynamics). El presupuesto de búsquedas se agotó.
- Costos típicos de implementación en soles por producto. No hay fuente.
- Precios públicos vigentes de Business Central (Essentials y Premium) y su variación en el Perú. No se verificaron en esta sesión.
- Pruebas gratis y condiciones de soporte por fabricante en el Perú.

## 7. Reputación local y problemas sistemáticos

### Takeaway
No encontré implementaciones fallidas documentadas en el Perú para ninguno de los cuatro. **Eso no prueba que no existan: el presupuesto se agotó antes de buscarlas.** La única evidencia reputacional local son casos de éxito publicados por el propio fabricante o su partner. Hay un riesgo de diseño visible: la dependencia de partners para la localización.

### Cited Findings
- [Declaración comercial] Los casos peruanos positivos de SAP (Buenaventura, Minsur, Pacasmayo, BCP, Auna, Hochschild y Toyota) los publican SAP o Seidor — fuentes en la sección 1. Según el líder del proyecto Conecta, la solución de Minsur quedó "adoptada y estable" poco después de la salida en vivo — [LinkedIn](https://pe.linkedin.com/in/mcusihuallpa).
- [Dato comprobado] El perfil de Exxis (partner de B1 con presencia en el Perú) tiene reseñas en G2; el resumen no traía la nota — [G2](https://www.g2.com/products/exxis/reviews).
- [Dato comprobado] El Payables Agent de Business Central solo está validado en inglés (nota del 18-nov-2026) — [Microsoft Learn](https://learn.microsoft.com/en-us/dynamics365/business-central/payables-agent).

### Inferences
- [Inferencia] El patrón de riesgo que la evidencia sí muestra es estructural: localización fragmentada entre partners, más costos y plazos de implementación de meses. Encaja con las quejas globales típicas de los ERP grandes (complejidad, costo y dependencia del consultor), pero aquí no hay reseñas peruanas que lo confirmen.

### Gaps
- Notas de G2, Capterra, Gartner Peer Insights y TrustRadius de SAP Business One, ByDesign, S/4HANA Cloud, NetSuite, Fusion, JD Edwards, Business Central, F&O y Odoo.
- Reddit, foros y grupos peruanos (por ejemplo, contadores y usuarios de Odoo en el Perú).
- Prensa peruana (Gestión, Semana Económica) sobre implementaciones fallidas, controversias en el Estado o arbitrajes.
- Problemas al migrar datos y al salir de cada ERP en el Perú.

## 8. Puntuación sugerida (escala 1–10, diez criterios ponderados, realidad peruana)

### Takeaway
Con la evidencia disponible, el orden indicativo es: **SAP ≈ 7,4** (rango 6,5–8,3), **Odoo ≈ 6,6** (5,4–7,8), **Microsoft ≈ 6,5** (5,5–7,5) y **Oracle ≈ 6,2** (5,3–7,1). SAP lidera por penetración comprobada en la gran empresa peruana y por tener filial propia. Las diferencias entre Odoo, Microsoft y Oracle **caen dentro del margen de error**, así que no deben leerse como un ranking firme. La confianza es **baja** en UX, precio-valor y velocidad, y **media** en clientes y localización.

### Cited Findings

Criterios y pesos: clientes y penetración en el Perú (20%), madurez tecnológica y arquitectura (15%), capacidad funcional con localización (15%), innovación e IA disponible en el Perú (10%), UX (10%), escalabilidad e integraciones (10%), precio-valor (5%), servicio y soporte local (5%), reputación y trayectoria (5%), velocidad de implementación (5%). "NE" = no evaluable con evidencia de esta sesión; se da un rango razonado y se usa su punto medio solo para el total.

**SAP** (S/4HANA Cloud para la gran empresa; B1 para la mediana)

| Criterio | Punt. (rango) | Confianza | Justificación |
|---|---|---|---|
| Clientes y penetración | 8 (7–9) | Media | Filial y gerente propios; casos de 2025–2026 en Buenaventura, Minsur, Pacasmayo, BCP y Auna; Petroperú exige partners SAP; al menos 4 partners con presencia local. No hay conteo de clientes. |
| Madurez y arquitectura | 8 (7–9) | Baja-media | Núcleo limpio y S/4HANA Cloud con versión de país Perú (2023). Hueco documentado: MT940 y Multicash no localizados para el Perú. La arquitectura global no se evaluó aquí. |
| Capacidad funcional | 8 (7–9) | Media | Document Compliance para el Perú (SUNAT directo u OSE). En B1, la localización depende del partner. ByDesign no tiene versión sudamericana completa. |
| Innovación e IA | 7 (6–8) | Baja | Joule con más de 35 soluciones y 2.500 *skills*, pero sin confirmar en B1 ni en español peruano. |
| UX | NE: 6 (5–7) | Baja | Sin demos revisadas. Buenaventura subraya la capacitación como clave. |
| Escalabilidad e integraciones | 8,5 (8–9) | Media | Grupos de 15 empresas (Hochschild); Multi-Bank Connectivity en el BCP; BTP en Auna. |
| Precio-valor | NE: 4 (3–5) | Baja | Sin precios públicos en el Perú; proyectos de 6 a 12 meses; ByDesign cobraba 800 € al mes por país (2018). |
| Servicio y soporte | 7 (6–8) | Baja-media | Oficina local más partners grandes (Seidor Platinum, NTT Data, Exxis). |
| Reputación y trayectoria | 8,5 (8–9) | Media | Fundada en 1972; gerencia continua en el Perú desde ~2014; casos de éxito recientes, todos autopublicados. |
| Velocidad de implementación | 5 (4–6) | Media-baja | Pacasmayo: 6 meses (declaración comercial); Minsur: ~12 meses. B1 se implementó de forma remota, sin plazo publicado. |
| **Total ponderado** | **≈ 7,4 (6,5–8,3)** | | |

**Oracle** (foco en NetSuite; Fusion y JD Edwards no evaluados)

| Criterio | Punt. (rango) | Confianza | Justificación |
|---|---|---|---|
| Clientes y penetración | NE: 5 (4–6) | Baja | Un partner que se declara "#1" con 2 casos en LinkedIn; localización de un tercero de Miami. Sin evidencia de Fusion ni de JD Edwards en el Perú. |
| Madurez y arquitectura | 8 (7–9) | Baja-media | SDF y SuiteSuccess; evidencia global (notas previas). |
| Capacidad funcional | 6,5 (6–7) | Media-baja | Ayuda nativa de IGV; LatamReady cubre PLE, retenciones, FE y pagos (declaración comercial). |
| Innovación e IA | 5,5 (4–7) | Media | NetSuite Next y Ask Oracle solo en EE. UU. y Canadá. |
| UX | NE: 6 (5–7) | Baja | Sin demos. |
| Escalabilidad e integraciones | 7,5 (7–8) | Baja | Global; sin evidencia peruana. |
| Precio-valor | NE: 4 (3–5) | Baja | Sin precios públicos; localización con costo aparte. |
| Servicio y soporte | 5 (4–6) | Baja | Pocos partners visibles en el Perú. |
| Reputación y trayectoria | 7,5 (7–8) | Baja | Sin evidencia local. |
| Velocidad de implementación | NE: 6 (5–7) | Baja | Sin datos peruanos. |
| **Total ponderado** | **≈ 6,2 (5,3–7,1)** | | |

**Microsoft** (foco en Business Central; F&O como referencia)

| Criterio | Punt. (rango) | Confianza | Justificación |
|---|---|---|---|
| Clientes y penetración | NE: 5 (4–6) | Baja | El Perú figura como "Partner" en Business Central; 2 apps de localización (LLB y AlfaPeople); sin casos peruanos encontrados. |
| Madurez y arquitectura | 8 (7–9) | Media | Solo extensiones AL; SaaS en Azure (Brasil, según un tercero). |
| Capacidad funcional | 6,5 (6–7) | Media-baja | En Business Central, la FE depende de un partner (LLB, o Gosocket vía AlfaPeople). F&O tiene localización nativa del Perú desde jul-2025, con fechas en conflicto. |
| Innovación e IA | 6 (5–7) | Media | Agentes en GA, pero el Payables Agent solo en inglés y el Expense Agent en español en *preview*; se cobran con Copilot Credits. |
| UX | NE: 6,5 (5–8) | Baja | Sin demos. |
| Escalabilidad e integraciones | 8 (7–9) | Baja-media | Extensiones, AppSource y MCP (notas previas). |
| Precio-valor | NE: 5 (4–6) | Baja | Precio público global no verificado hoy, más localización y créditos de IA. |
| Servicio y soporte | NE: 5,5 (4–7) | Baja | Depende de partners; sin datos de la filial peruana. |
| Reputación y trayectoria | 8 (7–9) | Baja | Sin evidencia local. |
| Velocidad de implementación | NE: 6 (5–7) | Baja | Sin datos peruanos. |
| **Total ponderado** | **≈ 6,5 (5,5–7,5)** | | |

**Odoo**

| Criterio | Punt. (rango) | Confianza | Justificación |
|---|---|---|---|
| Clientes y penetración | 6,5 (5–8) | Baja-media | Al menos 7 partners con sede en Lima (2–3 Gold, 2 Silver); el ERP global con más partners PYME visibles. Sin conteo de clientes. |
| Madurez y arquitectura | 6,5 (6–7) | Media | Monolito en Python con multiproceso; la herencia de módulos ata la versión cuando hay módulos propios. |
| Capacidad funcional | 7 (6–8) | Media | Localización oficial con CPE (Digiflow por IAP) y una alternativa vía Nubefact. Sin evidencia de PLE, SIRE ni detracciones. |
| Innovación e IA | 6 (5–7) | Baja | Odoo 19 trae IA nativa, pero solo la describen partners. |
| UX | NE: 7 (6–8) | Baja | Sin demos revisadas. |
| Escalabilidad e integraciones | 6,5 (5–8) | Baja | Un partner declara proyectos de más de 300 usuarios; ~6 usuarios concurrentes por worker. |
| Precio-valor | 7,5 (6–9) | Media | Precios públicos de US$ ~9–20 por usuario al mes. Costo por CPE (IAP) e implementación aparte. |
| Servicio y soporte | NE: 5,5 (4–7) | Baja | La calidad varía según el partner; sin reseñas peruanas. |
| Reputación y trayectoria | NE: 6,5 (5–8) | Baja | Sin evidencia local. |
| Velocidad de implementación | NE: 6,5 (5–8) | Baja | Sin datos peruanos. |
| **Total ponderado** | **≈ 6,6 (5,4–7,8)** | | |

Las fuentes de cada justificación están en las secciones 1 a 7.

### Inferences
- [Inferencia] **Relevancia competitiva para Coddvisor** (micro y pequeña empresa, centrado en el dinero):
  - **Alta: Odoo**, por precio público bajo, localización oficial con CPE y partners PYME en Lima.
  - **Media-baja: SAP Business One y Business Central**, en la pequeña empresa alta, siempre a través de partners.
  - **Baja: S/4HANA, Fusion, JD Edwards, F&O, NetSuite y ByDesign.** Atienden otro segmento, pero fijan la expectativa de "ERP serio" en el gerente que viene de la gran empresa.
- [Inferencia] La puntuación de SAP en "clientes y penetración" no se traslada al segmento de Coddvisor. Si se calcula solo sobre micro y pequeña empresa, **Odoo pasaría al primer lugar** entre estos cuatro, y SAP y Oracle bajarían varios puntos en penetración y precio-valor.
- [Inferencia] Ningún fabricante mostró una tesorería pensada para el Perú (Yape, Plin, conciliación con bancos locales, detracción con constancia). Coddvisor puede ocupar ese espacio sin chocar con ellos.

### Gaps
- Para subir la confianza de las puntuaciones hacen falta cinco cosas: (1) conteos oficiales de partners por directorio; (2) notas de G2 y Capterra por producto; (3) demos o videos de UX; (4) montos de SEACE/OECE; (5) prensa peruana sobre fallas.
- Infor, Epicor, Sage, Totvs, IFS, Acumatica y Unit4 quedan sin ficha ni puntuación: no se verificó su presencia en el Perú.
- Para completar esto en otra sesión hay que habilitar en la red learn.microsoft.com, www.odoo.com, apps.odoo.com, news.sap.com, alfapeople.com y erpsoftwareblog.com, y contar con presupuesto de búsquedas.
