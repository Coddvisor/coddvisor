# Demanda MYPE y dimensionamiento de mercado (TAM, SAM, SOM) para Coddvisor

> Notas de investigación. Fecha de corte: 30 de noviembre de 2026. Fuentes públicas solamente.
>
> **Cómo se obtuvieron los datos.** La descarga directa de páginas falló para los dos primeros sitios probados (producempresarial.pe y dfk.pe: el host no resuelve dentro de esta sesión), así que, siguiendo la regla de la sesión, no se intentaron más descargas. El presupuesto compartido de búsquedas web se agotó a mitad del trabajo. Por eso casi todas las cifras vienen de **resúmenes de buscador** de las páginas citadas, no de la lectura completa del documento. Cuando una cifra aparece en dos o más fuentes independientes, o en la nota oficial de la entidad, se marca [Dato comprobado]; si solo aparece en un resumen, se dice. Para leer los PDF oficiales (Las MIPYME en Cifras 2024, boletín del INEI, estadísticas de SUNAT) hay que permitir el host `www.producempresarial.pe` en la red de la sesión.
>
> **Etiquetas.** [Dato comprobado], [Declaración comercial], [Estimación], [Inferencia], [Hipótesis], [No disponible].
>
> **No se repite** lo ya documentado el 18-nov-2026 en `../Arquitectura fundacional de Coddvisor/competencia_latam_y_peru.md` (secciones 3, 5, 6 y 7: regímenes, formalización, día uno y facturación electrónica por país). Se citan de allí solo las cifras que entran al dimensionamiento.
>
> **Tipo de cambio de referencia en todo el documento: S/ 3,40 por US$** (ver la pregunta 7).

## 1. Universo de empresas en el Perú: tamaño, régimen, sector, región, forma jurídica, planilla, emisores e informalidad

### Takeaway
Hay tres "universos" que no deben mezclarse: **2,35 millones de empresas formales con ventas según PRODUCE (2024), de las cuales 2,33 millones son mipyme**; **3,38 millones de empresas activas según el INEI (2T 2026)**, que se parece a la suma de contribuyentes por régimen (unos 3,34 millones en 2025: 1,63 M en el NRUS, 0,60 M en el RER, 0,94 M en el RMT y 0,18 M en el General); y **5,5 a 6,1 millones de mypes contando las informales (ENAHO 2024)**. El universo que de verdad factura es bastante menor: SUNAT proyectaba **unos 820 mil emisores electrónicos** a fines de 2024, y solo **unas 369 mil empresas declaran trabajadores en planilla** (enero de 2025).

### Cited Findings
**PRODUCE, Las MIPYME en Cifras 2024 (publicado en noviembre de 2025; base: registros de SUNAT)**
- [Dato comprobado] 2.331.173 mipyme formales en 2024, el 99,3% de las empresas formales, con un crecimiento de 1,6% frente a 2023. — [Produce, nota oficial](https://www.gob.pe/institucion/produce/noticias/1299194-numero-de-mipyme-en-peru-ascendio-a-2-33-millones-al-cierre-del-2024-alcanzando-un-crecimiento-de-1-6); [Expreso](https://www.expreso.com.pe/economia/las-mipyme-formales-suman-2-33-millones-y-crecen-1-6-en-2024-produce-presenta-cifras-ministerio-de-la-produccion-actividad-empresarial-noticia/1243445/); [PDF oficial](https://www.producempresarial.pe/wp-content/uploads/2025/11/La-Mipyme-en-Cifras-2024_.pdf) (no se pudo abrir)
- [Dato comprobado] Por estrato: 2.201.422 microempresas (93,8% del total de empresas formales), 124.704 pequeñas (5,3%) y 5.047 medianas (0,2%). — [Infobae, 22-ene-2026](https://www.infobae.com/peru/2026/01/22/si-eres-microempresario-y-no-pagas-impuestos-asi-sera-el-curso-del-congreso-para-evitar-sanciones-de-sunat-y-sin-cambiar-de-razon-social/); [La República, verificador, 27-mar-2026](https://larepublica.pe/verificador/2026/03/27/el-candidato-presidencial-carlos-jaico-dijo-que-hay-235-millones-de-mypes-pero-no-es-asi-292599)
- [Dato comprobado] Las micro más las pequeñas suman 2.326.126 mypes formales en 2024. La cifra coincide con la presentación de indicadores de desempeño MYPE 2024 de PRODUCE. — [Produce, Desempeño MYPE 2024](https://www.producempresarial.pe/wp-content/uploads/2025/05/355-PPT_Indicadores-de-Desempeno-MYPE-2024_08.05.2025_rev.pdf) (vía notas del 18-nov)
- [Dato comprobado] Las mipyme vendieron S/ 389.819 millones en 2024, el 22,7% de las ventas del sector formal. — [Expreso](https://www.expreso.com.pe/economia/las-mipyme-formales-suman-2-33-millones-y-crecen-1-6-en-2024-produce-presenta-cifras-ministerio-de-la-produccion-actividad-empresarial-noticia/1243445/); [Emprender.pe](https://emprender.pe/noticias/crecen-1-6-mipyme-peruanas-superan-los-2-3-millones-y-mantienen-su-peso-en-la-economia-nacional/)
- [Dato comprobado] 1.033.844 mipyme formales (44,2%) estaban dirigidas por mujeres; 6.888 mipyme exportaban (70,8% de las exportadoras). — [Produce, nota oficial](https://www.gob.pe/institucion/produce/noticias/1299194-numero-de-mipyme-en-peru-ascendio-a-2-33-millones-al-cierre-del-2024-alcanzando-un-crecimiento-de-1-6)
- [Dato comprobado, resumen de buscador] Las mipyme emplearon a 10,5 millones de trabajadores, el 80,5% en condiciones de informalidad laboral. — [Observatorio PRODUCEmpresarial](https://www.producempresarial.pe/en/las-mipyme-en-cifras-2024/)
- [Dato comprobado, con conflicto] Comercio, servicios y manufactura concentran el 89,1%. Una fuente lo aplica a las ventas y otras al empleo; hay que verificarlo en el PDF. — [Revista Ganamás](https://revistaganamas.com.pe/dos-de-cada-tres-mipyme-cierran-antes-de-diez-anos-en-el-peru/)
- [Dato comprobado, resumen de buscador] Dos de cada tres mipyme cierran antes de cumplir diez años (titular sobre el mismo informe). — [Revista Ganamás](https://revistaganamas.com.pe/dos-de-cada-tres-mipyme-cierran-antes-de-diez-anos-en-el-peru/)

**INEI, Demografía Empresarial (fuente: Directorio Central de Empresas y Establecimientos, basado en SUNAT)**
- [Dato comprobado] 3.377.839 empresas activas al 2T 2026, 1,3% más que un año antes. En el trimestre hubo más de 89 mil altas (creadas o reactivadas) y 62.835 bajas (+8,1% interanual). — [INEI, nota oficial, 10-set-2026](https://www.gob.pe/institucion/inei/noticias/1443333-inei-mas-de-89-mil-empresas-se-crearon-en-el-peru-en-el-segundo-trimestre-de-2026); [Andina](https://andina.pe/agencia/noticia-inei-mas-89000-empresas-se-crearon-peru-el-segundo-trimestre-2026-1091454.aspx); [publicación](https://www.gob.pe/institucion/inei/informes-publicaciones/8582683-demografia-empresarial-en-el-peru-ii-trimestre-2026)
- [Dato comprobado] Al 1T 2026 había 3.340.872 empresas activas (+1,2%) y más de 89.700 altas en el trimestre. — [La República, 11-jun-2026](https://larepublica.pe/economia/2026/06/11/inei-mas-de-89700-empresas-fueron-creadas-o-reactivadas-durante-el-primer-trimestre-de-2026-comercio-reparacion-de-vehiculos-hnews-681263)
- [Dato comprobado] Altas del 2T 2026 por forma jurídica: persona natural con negocio 58,6%; sociedad anónima 19,3% (17.368); EIRL 14,6%. Por actividad, el comercio (incluida la reparación de vehículos) concentra el 40,0% de las altas. Lima Metropolitana tuvo 32.890 altas (36,6% del país). Ojo: son altas, no el stock. — [INEI](https://www.gob.pe/institucion/inei/noticias/1443333-inei-mas-de-89-mil-empresas-se-crearon-en-el-peru-en-el-segundo-trimestre-de-2026); [Andina](https://andina.pe/agencia/noticia-inei-mas-89000-empresas-se-crearon-peru-el-segundo-trimestre-2026-1091454.aspx)

**SUNAT: contribuyentes por régimen y emisores electrónicos**
- [Estimación de un tercero, sin verificar en primaria] Contribuyentes por régimen en 2025: NRUS 1,626 millones (1,090 M en 2016); RER 598 mil (377 mil en 2016); RMT 941 mil (1,081 M en 2024); General 178 mil (606 mil en 2016). Es un análisis de la consultora DFK Perú. El resumen de buscador advierte unidades confusas, y la caída del RMT entre 2024 y 2025 es dudosa. — [DFK Perú](https://dfk.pe/diez-anos-despues-que-nos-dice-la-evolucion-del-rusrer-y-mype-tributario/) (no se pudo abrir)
- [Dato comprobado, titular] Un titular de La República (26-ago-2026) dice que el NRUS lo usan "más de 2 millones de contribuyentes", lo que contradice el 1,626 M de DFK. — [La República](https://larepublica.pe/economia/2026/08/26/nuevo-rus-mef-anuncia-cambios-en-el-regimen-que-usan-mas-de-2-millones-de-contribuyentes-hnews-2205892)
- [Dato comprobado] El MEF (ministro Elmer Cuba) anunció que modificará el RUS y el RER, que llevan más de 30 años sin actualizarse. Argumenta que SUNAT ya tiene más información gracias a la facturación electrónica. No hay norma aprobada a la fecha de corte. — [Infomercado](https://infomercado.pe/mef-alista-cambios-al-rus-y-al-rer-tras-mas-de-30-anos-sin-actualizarse/); [Expreso](https://www.expreso.com.pe/economia/reforma-del-rus-y-rer-tambien-debe-simplificar-tramites-tributacion-de-pequenos-negocios-sunat-noticia/1311733/)
- [Dato comprobado] SUNAT (setiembre de 2024) proyectaba más de 820 mil emisores de comprobantes electrónicos a fines de 2024. Se emiten más de 10,7 millones de comprobantes al día, que sustentan el 97,2% de las transacciones comerciales. Es una proyección, no un cierre auditado. — [SUNAT, nota oficial](https://www.gob.pe/institucion/sunat/noticias/1024973-sunat-proyecta-recaudar-mas-de-172-mil-millones-de-soles-en-el-ano-2025)
- [Dato comprobado] Desde el 1-jun-2026 (RS 000075-2026/SUNAT), quien se inscribe en el RUC en el RER, el RMT o el General es emisor electrónico desde el día de su inscripción. Quien sale del NRUS lo es desde el mes siguiente. — [RS 000075-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000075-2026.pdf); [B&B Abogados](https://bybconsultores.pe/comprobantes-de-pago/sunat-obligacion-facturas-electronicas-sire-2026/)
- [Dato comprobado, contexto] La actualización obligatoria de datos del RUC (RS 121-2026) alcanza a "más de 11 millones de contribuyentes". Esa cifra incluye a personas sin negocio, así que no sirve como número de empresas. — [TuCambista](https://tucambista.pe/noticias/nuevo-ruc-cambios-sunat-evitar-multas-uit)

**Planilla Electrónica (MTPE)**
- [Dato comprobado, resumen de buscador] 368.874 empresas declararon trabajadores en la Planilla Electrónica en enero de 2025 (+3,4% interanual), con 4.255.943 trabajadores formales privados (+7,1%). — [El Peruano, ene-2025](https://www.elperuano.pe/noticia/266617-maurate-empleo-formal-privado-crecio-71-en-enero-del-2025); [RPP](https://rpp.pe/economia/economia/daniel-maurate-titular-del-mtpe-estamos-terminando-el-registro-del-mercado-informal-debe-ser-publicado-en-abril-noticia-1623014)
- [Dato comprobado] En junio de 2025 había 4.283.000 trabajadores registrados (254 mil más que un año antes), con un sueldo promedio de S/ 2.868 (Informe Mensual N.° 84; fuente PLAME y T-Registro). — [El Peruano](https://elperuano.pe/noticia/285608-tu-empresa-cumple-conoce-los-datos-oficiales-de-contratacion-y-empleo-formal-del-mtpe); [MTPE ante el Congreso, set-2025](https://www.congreso.gob.pe/Docs/comisiones2025/trabajo/files/exposiciones/so-002-exposicion-01-mtpe-02-09-2025.pdf)

**Informalidad (ENAHO, vía notas del 18-nov-2026)**
- [Dato comprobado] Unos 6,1 millones de mypes en 2024 (incluye independientes); el 86,8% sin RUC; venden S/ 154.380 millones al año (14,2% del PBI). — [ComexPerú, Mypes 2024](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf)
- [Dato comprobado] El diagnóstico del Ejecutivo da 5,48 millones de mypes: 2,34 M formales y 3,14 M informales. — [VOZ.PE / RPP, 29-ago-2026](https://voz.pe/social/article/48044)
- [Dato comprobado] Empleo informal: 69,8% de la población ocupada entre abril de 2025 y marzo de 2026 (INEI-EPEN). — [Expreso](https://www.expreso.com.pe/economia/empleo-informal-ya-alcanza-69-8-de-los-trabajadores-mercado-laboral-mantiene-alta-tasa-noticia/1288287/)
- [Dato comprobado] Informalidad mype por región (2024): Piura 93,5%; Loreto, Cajamarca, Ayacucho y Puno entre 91% y 93%; Lima, San Martín y el sur entre 83% y 85%. — [ComexPerú, p. 22](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf)

### Inferences
- [Inferencia] Total de empresas formales según PRODUCE 2024: 2.331.173 / 0,993 ≈ **2,35 millones**, con unas **16 mil grandes**. La diferencia con el INEI (3,38 M) probablemente se debe a que PRODUCE cuenta empresas con ventas (declaradas o estimadas), mientras que el INEI cuenta todo RUC activo con negocio. La suma de DFK por régimen (≈3,34 M) cuadra con el INEI, lo que da cierta credibilidad a esos conteos.
- [Inferencia] **Micro con RUC fuera del NRUS y con actividad real: 0,6 a 1,0 millones.** Hay tres formas de calcularlo:
  - padrón DFK: 1,717 M en RER + RMT + General, menos ≈146 mil pequeñas, medianas y grandes = ≈1,57 M (techo, porque incluye inactivas);
  - emisores: ≈820 mil emisores menos ≈146 mil no micro = ≈0,68 M;
  - PRODUCE: 2,20 M micro menos ≈1,6 M del NRUS = ≈0,6 M (solo si el conteo de PRODUCE incluye el NRUS, lo que no se pudo verificar).
- [Inferencia] **Solo el 16% de las empresas formales tiene algún trabajador en planilla** (368.874 / 2,35 M). La planilla, que va en una fase posterior, tiene un universo propio de unas 370 mil empresas, no de 2,3 millones.
- [Inferencia] **Rotación natural del mercado.** Las bajas del INEI (62.835 por trimestre sobre 3,38 M) equivalen a ≈1,9% por trimestre, ≈7,4% al año. "Dos de cada tres cierran antes de diez años" equivale a ≈10% al año. Entonces, aunque el producto sea perfecto, **0,6% a 0,9% de los clientes se perderá cada mes solo porque el negocio cierra**.
- [Hipótesis] **Flujo de negocios nuevos.** Hay unas 360 mil altas al año (≈89 mil por trimestre). Si entre el 40% y el 60% elige un régimen distinto del NRUS, nacen 140 mil a 215 mil emisores electrónicos al año obligados desde el primer día por la RS 75-2026: un canal de captación en el momento del RUC.
- [Hipótesis] Si la reforma del RUS y el RER empuja al NRUS hacia el comprobante electrónico, 1,6 a 2 millones de contribuyentes más necesitarían una herramienta de emisión. Es la mayor variable de demanda a vigilar en 2027.

### Gaps
- [No disponible] Distribución oficial de las mipyme por régimen tributario, por región (tabla de la p. 147 del PDF de PRODUCE), por forma jurídica (persona natural o jurídica) y por sector en el stock. El PDF no se pudo abrir.
- [No disponible] Número oficial de emisores electrónicos activos en 2025–2026 (SUNAT no lo publica en las notas encontradas).
- [No disponible] Stock del INEI por región (Lima, Arequipa, La Libertad, Piura) y por tipo de contribuyente. Solo hay datos de altas.
- [No disponible] Conteos por rubro: restaurantes, ferreterías, Gamarra, Mesa Redonda. Bodegas: ver la pregunta 5.

## 2. Estratos de ventas por UIT (UIT 2026) y ventas promedio por estrato

### Takeaway
Con la **UIT 2026 de S/ 5.500**, una microempresa vende hasta S/ 825.000 al año (150 UIT), una pequeña hasta S/ 9.350.000 (1.700 UIT) y una mediana hasta S/ 12.650.000 (2.300 UIT). PRODUCE no publica en las fuentes encontradas la venta promedio por estrato. Los promedios que sí se pueden calcular son **S/ 167 mil al año por mipyme formal** (muy sesgado por las pequeñas y medianas) y **S/ 25 mil al año por mype contando las informales**. El dueño típico de una micro vende mucho menos que el tope legal.

### Cited Findings
- [Dato comprobado] UIT 2026 = S/ 5.500 (D.S. 301-2025-EF). — [EY Perú](https://www.ey.com/es_pe/insights/tax/nuevo-valor-uit-como-impacta) (vía notas del 18-nov)
- [Dato comprobado] La microempresa se define solo por ventas (hasta 150 UIT) y la pequeña de 150 a 1.700 UIT (TUO de la Ley MYPE). — [TUO MYPE](https://faolex.fao.org/docs/pdf/per183049.pdf) (vía informe de arquitectura)
- [Dato comprobado] Topes tributarios: NRUS hasta S/ 96.000 al año (S/ 8.000 al mes); RER hasta S/ 525.000 al año; RMT hasta 1.700 UIT. — [notas del 18-nov, sección 3](https://tramitesperu.com/sunat/renta-tercera-categoria/)
- [Dato comprobado] Ventas totales de las mipyme: S/ 389.819 millones (2024). — [Expreso](https://www.expreso.com.pe/economia/las-mipyme-formales-suman-2-33-millones-y-crecen-1-6-en-2024-produce-presenta-cifras-ministerio-de-la-produccion-actividad-empresarial-noticia/1243445/)
- [Dato comprobado] Las mypes (formales e informales) venden S/ 154.380 millones al año. En comercio, la ganancia anual promedio es de S/ 10.717, la más baja de todos los rubros. — [ComexPerú](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf)

### Inferences
- [Inferencia] Equivalencias en 2026: 13 UIT = S/ 71.500; 150 UIT = S/ 825.000; 300 UIT = S/ 1.650.000; 1.700 UIT = S/ 9.350.000; 2.300 UIT = S/ 12.650.000. En dólares (S/ 3,40): la micro llega hasta unos US$ 243 mil al año y la pequeña hasta unos US$ 2,75 millones.
- [Inferencia] Venta promedio por mipyme formal: 389.819 M / 2.331.173 ≈ **S/ 167 mil al año (≈US$ 49 mil)**. Venta promedio por mype contando las informales: 154.380 M / 6,1 M ≈ **S/ 25 mil al año (≈US$ 7.400)**. Las ventas del sector formal total serían ≈S/ 1,72 billones (389.819 / 0,227).
- [Estimación] La venta de la micro típica es probablemente de S/ 40 mil a 80 mil al año. Método: si cada mediana vendiera cerca del punto medio de su estrato (≈2.000 UIT con la UIT 2024 de S/ 5.150, dato no verificado en esta sesión), las 5.047 medianas sumarían ≈S/ 52 mil millones. Si las 124.704 pequeñas vendieran en promedio S/ 1,5 a 2 millones, sumarían S/ 187 a 249 mil millones. El resto (S/ 89 a 151 mil millones) repartido entre 2,2 millones de micro da S/ 40 a 69 mil. Esta cifra depende por completo del supuesto sobre las pequeñas.
- [Inferencia] Para el precio, esto implica que **una micro que vende S/ 60 mil al año y paga S/ 50 al mes por software gasta el 1% de sus ventas**. Es un tope alto, y por eso el ARPU de la micro no puede parecerse al de la pequeña.

### Gaps
- [No disponible] Ventas promedio por estrato (micro, pequeña, mediana) de PRODUCE 2024. El PDF las tiene, pero no se pudo abrir.
- [No disponible] Distribución de las micro por tramos de ventas (por ejemplo, cuántas venden menos de 13 UIT). Sería clave para segmentar precios.

## 3. Gasto actual y disposición a pagar (contador, facturador, POS, software)

### Takeaway
No se encontró ninguna encuesta pública peruana (PRODUCE, CCL, Ipsos, Datum, BID, Visa, Mastercard, Mercado Pago, Izipay) que mida la disposición a pagar por software de gestión. La mejor evidencia son los **precios que ya se pagan**:
- contador: S/ 50 al mes en el NRUS, S/ 180 a 450 en el RMT y desde S/ 450 en el Régimen General;
- facturador: S/ 25 a 70 al mes;
- suite con POS: S/ 57 a 340 al mes en las regionales (Siigo, Bsale).

El precio plausible de Coddvisor es **S/ 0 a 20 para el NRUS e informales, S/ 40 a 100 para la micro con RUC y S/ 150 a 400 para la pequeña**.

### Cited Findings
**Honorarios del contador externo (precios publicados por estudios, 2026)**
- [Declaración comercial] Declaración mensual en el NRUS desde S/ 50 al mes; RMT, "donde está la mayoría de pymes formales", desde S/ 250; Régimen General desde S/ 450. — [Tu Estudio Contable, 2026](https://www.tuestudiocontable.com/precios-contador/); [outsourcing desde S/ 250](https://www.tuestudiocontable.com/outsourcing-contable/)
- [Declaración comercial] Plan "Crecimiento" para MYPE desde S/ 180 al mes. — [RM Servicontad](https://www.rmservicontad.com/blog/cuanto-cobra-un-contador-en-peru/)
- [Declaración comercial] Una MYPE pequeña encuentra servicios entre S/ 200 y 450 al mes. — [Noticias SER](https://www.noticiasser.pe/cuanto-cuesta-un-estudio-contable-en-lima-tarifas-y-honorarios-para-mypes-y-emprendedores/)
- [Estimación de un tercero] Honorarios para una MYPE pequeña de S/ 100 a 300 al mes. — [PerúGestiona](https://perugestiona.pe/emprendimiento/contabilidad-mype/)
- [Declaración comercial] Un estudio de Lima cobra S/ 900 a 2.500 al mes más IGV por contabilidad, IGV, renta y planillas, según el volumen (2026). — [LGA](https://www.lga.pe/post/cuanto-cuestan-servicios-estudio-contable-lima)

**Facturadores y suites (de las notas del 18-nov-2026)**
- [Declaración comercial] Nubefact: S/ 70 al mes con IGV (S/ 700 al año), hasta 500 documentos al mes. — [nubefact.com/precios](https://www.nubefact.com/precios)
- [Estimación de un tercero] Facturalo.pe: S/ 25 a 45 al mes; certificado digital: S/ 150 a 400 al año. — [kom.pe](https://kom.pe/factura-boleta-electronica-tienda-online-peru/). Emito: desde S/ 39 al mes. — [ComparaSoftware](https://www.comparasoftware.com/emito)
- [Declaración comercial] Siigo Perú, precio anual sin IGV: Nube Facturador US$ 200; Emprendedor 420; Premium 1.200; Contador 500. POS aparte: 250 a 600. — [siigo.com/peru](https://www.siigo.com/peru/)
- [Declaración comercial] Bsale Perú: 1.500 clientes (set-2025), meta de 2.000 y de US$ 1,5 M de facturación en el Perú en 2025. Precio "poco más de S/ 200" al mes. — [La República, 4-set-2025](https://larepublica.pe/economia/2025/09/04/bsale-busca-digitalizar-a-2000-pymes-en-peru-y-facturar-us15-millones-en-2025-hnews-136872). En la app de Shopify: plan gratis (boletas) y planes de US$ 20, 40 y 60 al mes. — [Shopify App Store](https://apps.shopify.com/bsale-peru)

**Encuestas de gasto o intención**
- [Dato comprobado, promocional] Encuesta nacional de Mibanco (fines de 2025): el 50% de las micro y pequeñas espera vender más que el año anterior. Recomienda WhatsApp Business. — [Infomercado](https://infomercado.pe/navidad-2025-mibanco-impulsa-estrategias-para-mypes/)
- [Dato comprobado, resumen de buscador] El 44% de las micro y pequeñas planea adoptar marketing digital en el corto plazo (fuente original no identificada en el resumen). — [Revista Ganamás](https://revistaganamas.com.pe/produce-las-mype-que-se-digitalizan-pueden-incrementar-sus-ventas-hasta-en-25/)

### Inferences
- [Inferencia] Precio de Siigo Perú en soles al mes: US$ 200 a 1.200 al año equivale a **S/ 57 a 340 al mes** sin IGV. El ingreso de Bsale por cliente en el Perú, según su meta, es de **US$ 750 a 1.000 al año** (US$ 1,5 M entre 1.500 y 2.000 clientes), es decir **S/ 213 a 283 al mes**. Cuadra con "poco más de S/ 200".
- [Inferencia] Ancla de disposición a pagar: la micro con RUC en el RMT ya paga **S/ 180 a 450 al mes al contador y S/ 25 a 70 al facturador**. Un sistema que reemplace al facturador y le ahorre horas al contador compite contra S/ 25 a 70 y puede apoyarse en una fracción del honorario.
- [Hipótesis] Precios que se podrían probar (a validar con dueños reales):

  | Segmento | Precio al mes (S/) | Precio al mes (US$) |
  |---|---|---|
  | Informal o NRUS | 0 a 20 | 0 a 6 |
  | Micro en RER o RMT | 40 a 100 | 12 a 29 |
  | Pequeña | 150 a 400 | 44 a 118 |
  | Mediana (fuera del primer alcance) | 800 a 1.500 | 235 a 440 |
- [Inferencia] El gasto en contador (S/ 3 a 9 mil millones al año, ver la pregunta 7) es **muchísimo mayor** que el gasto en software. Por eso la propuesta "su contador recibe el paquete del mes y le cobra menos o le dedica menos horas" es más poderosa que competir en el precio del facturador.

### Gaps
- [No disponible] Encuestas de PRODUCE, CCL/IEDEP, Ipsos, Datum, BID, Visa, Mastercard, Mercado Pago o Izipay sobre gasto en tecnología o disposición a pagar por software de las MYPE peruanas. La búsqueda no las devolvió, y el presupuesto se agotó antes de intentar con cada fuente.
- [No disponible] Qué porcentaje de emisores usa un facturador pagado frente al sistema gratuito de SUNAT (SEE-SOL o la app).
- [No disponible] Costo de un POS físico (Izipay, Niubiz, Mercado Pago) y comisiones vigentes. Lo cubre el investigador de sustitutos.
- [No disponible] Honorarios del contador según el número de comprobantes, que es el modelo real de cobro de muchos estudios.

## 4. Digitalización de la MYPE (celular, internet, banca y billeteras, redes y WhatsApp, comercio electrónico, software)

### Takeaway
La infraestructura existe: el 94% de los hogares tiene celular, Yape tiene ~17 millones de usuarios activos y más de 1,7 a 2,5 millones de negocios afiliados, y los QR de comercio pasaron de 12,7 a 26,7 millones en un año. Lo que no existe es la gestión digital: **el 76,5% de las mypes no lleva ningún registro**, solo el 30% ha avanzado en transformación digital, solo el 7% vende por internet y casi nadie usa una aplicación de gestión. El cobro ya es digital; la administración sigue en papel o en la cabeza del dueño.

### Cited Findings
- [Dato comprobado] El 94,2% de los hogares tiene celular y el 90,6% internet (ENAHO 2024); en Loreto, 85,6% y 82,1%. El 54,1% de los emprendedores mype tiene al menos un producto financiero formal (35,1% en 2019). El 76,5% de las mypes no lleva ningún registro de cuentas y el 19,8% solo apuntes personales. — [ComexPerú](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf)
- [Dato comprobado, resumen de buscador] PRODUCE: solo el 30% de las MYPE avanzó de forma significativa en transformación digital y el 70% está rezagado. Alrededor del 7% vende por internet, y muchas llevan a mano sus operaciones comerciales, financieras y administrativas. Las que se digitalizan pueden aumentar sus ventas hasta en 25% (fecha no visible). — [Revista Ganamás](https://revistaganamas.com.pe/produce-las-mype-que-se-digitalizan-pueden-incrementar-sus-ventas-hasta-en-25/)
- [Dato comprobado, resumen de buscador] IAB Perú: el 72% de las mipymes no está preparado para aprovechar el comercio electrónico (contexto Cyber Wow; fecha no visible). — [Andina](https://andina.pe/agencia/noticia-cyber-wow-72-mypes-no-esta-preparado-para-comercio-digital-1071811.aspx)
- [Dato comprobado, muestra académica de Lima, 2025] En la muestra, las redes sociales (Facebook, Instagram, Telegram, WhatsApp, TikTok) son la principal herramienta digital para el 67,5%; el 12,8% tiene tienda en línea, el 18,9% página web y solo el 0,4% una aplicación móvil. — [Revista AIBI (UDES)](https://revistas.udes.edu.co/aibi/article/view/3530)
- [Dato comprobado] Yape tenía ~17 millones de usuarios activos mensuales al 3T 2026 (16,4 M en el 1T 2026), según Credicorp. — [Gestión, 16-nov-2026](https://gestion.pe/tu-dinero/yape-alcanza-los-17-millones-de-usuarios-activos-en-que-se-enfocara-ahora-noticia/) (vía verificación del 18-nov)
- [Dato comprobado, con conflicto] Yape tiene "más de 2,5 millones de negocios afiliados" y solo el 0,5% supera el tope mensual de 5 UIT ([El Peruano](https://elperuano.pe/notas-suplemento/articulo/192-billeteras-digitales-herramientas-educativas), fecha poco clara). Otra fuente habla de una red de 1,7 millones de comercios afiliados (ene-2026). — [Infobae](https://www.infobae.com/peru/2026/01/22/yape-apuesta-por-bolivia-dara-financiamiento-a-micronegocios-y-busca-expansion-hacia-otros-paises-en-latinoamerica/)
- [Dato comprobado, resumen de buscador] Los QR de comercio pasaron de 12,7 millones (dic-2023) a 26,7 millones (dic-2024). El QR representa el 36% de las operaciones en comercios. — [BCRP, Informe de Sistema de Pagos y Fintech 2025](https://www.bcrp.gob.pe/docs/sistema-de-pagos/reportes/2025/informe-sistema-de-pagos-y-fintech-2025-1.pdf); [BCRP, Reporte del Sistema Nacional de Pagos, mar-2026](https://www.bcrp.gob.pe/docs/Publicaciones/reporte-del-sistema-nacional-de-pagos/2026/marzo/rspf-marzo-2026.pdf)
- [Dato comprobado] El uso de pagos digitales por persona se multiplicó casi siete veces en cinco años (BCRP). — [La República, 4-ene-2026](https://larepublica.pe/economia/2026/01/04/bcrp-uso-de-pagos-digitales-por-persona-se-multiplico-casi-siete-veces-en-los-ultimos-cinco-anos-hnews-380176). Los pagos digitales crecieron 45,8% en 2025, y el 67% de los adultos tenía cuenta o billetera a fines de 2025 (SBS). — [Infomercado](https://infomercado.pe/sunat-propone-que-yapeos-y-plineos-sirvan-como-boletas-electronicas/) (vía notas del 18-nov)
- [Dato comprobado] Yape otorga 1,8 millones de préstamos al mes: ya es acreedor de micronegocios. — [Perú Retail](https://www.peru-retail.com/yape-se-consolida-como-gigante-financiero-con-1-8-millones-de-prestamos-mensuales/)
- [Dato comprobado] SUNAT propuso que los pagos por Yape y Plin sirvan como boletas electrónicas. — [Infomercado](https://infomercado.pe/sunat-propone-que-yapeos-y-plineos-sirvan-como-boletas-electronicas/)
- [Dato comprobado, dato general] Según Ipsos, el 98% de los usuarios de redes sociales en el Perú usa WhatsApp. Es un dato de personas, no de mypes (resumen de buscador, sin enlace a Ipsos; la página exacta que lo contiene no se pudo confirmar). — [Infobae, bodegas y digital, 15-ago-2025](https://www.infobae.com/peru/2025/08/15/bodegas-peruanas-se-adaptan-al-mercado-digital-claves-que-te-ayudaran-a-vender-mas/)

### Inferences
- [Inferencia] Hay más negocios que reciben Yape (1,7 a 2,5 millones) que mipymes formales con actividad de emisión (~0,8 millones). **La billetera llegó antes que el RUC**: el punto de entrada natural es "ordene lo que ya cobra por Yape", no "emita facturas".
- [Inferencia] Si la propuesta de SUNAT de que un Yape valga como boleta se concreta, la emisión de boletas deja de ser un motivo de compra para el NRUS y las bodegas. El valor tendría que estar en el dinero (cuánto entró, cuánto debo, cuánto me deben), que es justo el centro del primer alcance.
- [Inferencia] Para la adopción en el SAM (pregunta 7) se toma **30% a 50% de mypes "listas"** para un software de gestión. El piso es el 30% de PRODUCE; el techo considera que el 54% tiene un producto financiero formal.

### Gaps
- [No disponible] Cifras de CAPECE 2025–2026 sobre comercio electrónico y mypes que venden en línea (la búsqueda no se pudo hacer por el presupuesto).
- [No disponible] Porcentaje de mypes que usa software contable o de gestión (no hay encuesta nacional. La ENAHO no lo pregunta en lo encontrado).
- [No disponible] Uso de WhatsApp para vender medido en mypes (no en personas).
- [No disponible] Cifra oficial de 2026 de usuarios de Plin.

## 5. Canales para llegar a la MYPE (contadores, gremios, concentraciones comerciales, programas públicos, bancos)

### Takeaway
El canal con más palanca es el **contador**. Hay más de 63 mil contadores colegiados, pero solo una fracción está "hábil" (en Lambayeque, 2.800 de 7.000). Si se extrapola esa proporción, unos 25 mil contadores hábiles atienden a ~1,7 millones de contribuyentes fuera del NRUS, es decir **unas 70 empresas por contador hábil** (es una inferencia). Le siguen las **bodegas** (380 mil a 535 mil, con gremio propio), las **billeteras y bancos** (Yape tiene más negocios afiliados que todas las mipymes formales) y el **momento de inscripción en el RUC**. No se encontraron cifras de Gamarra, Mesa Redonda, la CCL ni ADEX.

### Cited Findings
**Contadores**
- [Dato comprobado, sin fecha] Según el último informe del Colegio de Contadores Públicos de Lima, hay más de 63 mil contadores colegiados en el Perú (la nota no fecha el informe). — [Revista Economía](https://www.revistaeconomia.com/?p=56073)
- [Dato comprobado] El Colegio de Lambayeque tiene unos siete mil colegiados, pero solo "dos mil 800 contadores hábiles". — [Semanario Expresión](https://semanarioexpresion.com/Presentacion/noticia2.php?categoria=Columnas&noticia=2942&edicionbuscada=1317)
- [Dato comprobado] En las elecciones del CCPL de 2023 votarían unos 7 mil agremiados. Un exdecano mencionó más de 40 mil contadores que deberían volver al colegio (fecha no visible). — [Expreso, elecciones](https://www.expreso.com.pe/actualidad/decano-del-colegio-de-contadores-de-lima-confirma-que-7-mil-agremiados-votaran-en-elecciones-de-la-orden-ccpl-rafael-velazquez-noticia/1007740/); [Expreso, F. García](https://www.expreso.com.pe/economia/francisco-garcia-emprendedores-deben-tener-un-contador-de-cabecera-ccpl-influencers-noticia/990958/)
- [Dato comprobado] La Junta de Decanos agrupa a los decanos departamentales. Cada colegio tiene un voto por cada 100 colegiados hábiles, con un máximo de 10. — [JDCCPP, Reglamento interno](https://jdccpp.org.pe/docs-publicaciones/Reglamento-Interno-JDCCPP-2019.pdf)
- [Dato comprobado] El software contable de escritorio para contadores (Contasis, con 22 años; CONCAR; Starsoft) ya llega a los estudios. Contasis lanzó "Darwin IA" (26-set-2026). — [Ecosistema Startup](https://ecosistemastartup.com/contasis-lanza-darwin-ia-70-menos-tareas-para-contadores/) (vía notas del 18-nov)
- [Dato comprobado] Siigo, el líder regional, se presenta como el "Netflix de los contadores" y tiene un plan "Contador". El canal contador es su modelo. — [Semana](https://www.semana.com/economia/empresas/articulo/siigo-el-netflix-de-los-contadores-que-ya-tiene-13-millones-de-clientes/202600/); [siigo.com/peru](https://www.siigo.com/peru/)

**Gremios y concentraciones**
- [Dato comprobado, con conflicto] Bodegas:
  - la Asociación de Bodegueros del Perú estima más de 530 mil a 535 mil bodegas (unas 150 mil en Lima), que dan empleo a más de 2 millones de personas;
  - PRODUCE cuenta más de 380 mil bodegas formales;
  - una nota anterior de Andina (fecha no visible) daba 414 mil formales;
  - unas 2.600 bodegas cerraron en 2025 por extorsión.
  
  La atribución exacta entre estas notas viene de un resumen de buscador. — [Infobae, 8-set-2026](https://www.infobae.com/peru/2026/09/08/bodegueros-los-heroes-cotidianos-de-nuestros-barrios/); [Andina](https://andina.pe/agencia/noticia-existen-414000-bodegas-formales-a-nivel-nacional-el-pais-596102.aspx); [Panamericana](https://panamericana.pe/buenosdiasperu/locales/452009-extorsion-obliga-cierre-2600-bodegas-2025-denuncian-falta-dialogo-ministro-malaver)
- [Dato comprobado] CONFIEP y la Asociación de Bodegueros trabajan juntas en la competitividad de las bodegas. Existe además la Asociación de Mujeres Bodegueras del Perú. — [CONFIEP](https://www.confiep.org.pe/prensa/confiep-y-asociacion-de-bodegueros-trabajan-unidos-por-bodegas-mas-competitivas/); [Panamericana](https://panamericana.pe/buenosdiasperu/locales/452009-extorsion-obliga-cierre-2600-bodegas-2025-denuncian-falta-dialogo-ministro-malaver)
- [Dato comprobado] Entre el 60% y el 70% de las bodegas de Lima usa Yape y Plin, según la Asociación de Bodegueros (fecha dudosa). — [Mercado Negro](https://www.mercadonegro.pe/actualidad/uso-de-yape-y-plin-empuja-formalizacion-de-bodegas/) (vía notas del 18-nov)

**Programas públicos, bancos y billeteras**
- [Dato comprobado] PRODUCE tiene una estrategia de digitalización mype ("Ruta Digital") con evaluación de procesos publicada (ene-2025). — [Informe de evaluación](https://www.producempresarial.pe/wp-content/uploads/2025/01/Ruta_Digital-OEI_INFORME.pdf)
- [Dato comprobado] El Ejecutivo pidió facultades (ago-2026) para trámites a costo cero, constitución en línea, alternativas a la firma digital, digitalización y crédito vía fintech. No están vigentes. — [VOZ.PE](https://voz.pe/social/article/48044)
- [Dato comprobado] Mibanco hace encuestas nacionales a micro y pequeñas y promueve herramientas digitales entre sus clientes. — [Infomercado](https://infomercado.pe/navidad-2025-mibanco-impulsa-estrategias-para-mypes/)
- [Dato comprobado] Yape tiene 1,7 a 2,5 millones de negocios afiliados y presta a micronegocios (1,8 millones de préstamos al mes). — [Perú Retail](https://www.peru-retail.com/yape-se-consolida-como-gigante-financiero-con-1-8-millones-de-prestamos-mensuales/); [El Peruano](https://elperuano.pe/notas-suplemento/articulo/192-billeteras-digitales-herramientas-educativas)
- [Dato comprobado] Altas de empresas: 36,6% en Lima Metropolitana; 58,6% personas naturales con negocio (2T 2026). — [INEI](https://www.gob.pe/institucion/inei/noticias/1443333-inei-mas-de-89-mil-empresas-se-crearon-en-el-peru-en-el-segundo-trimestre-de-2026)

### Inferences
- [Inferencia] **Empresas por contador.** 63 mil colegiados por un 40% hábiles (la proporción de Lambayeque, 2.800/7.000) da ≈25 mil hábiles. 1,717 M contribuyentes fuera del NRUS / 25 mil ≈ **68 empresas por contador hábil**. Contando todas las formales y todos los colegiados, 2,35 M / 63 mil ≈ 37. El dato real es desconocido: muchos contribuyentes los atienden técnicos o bachilleres no colegiados.
- [Hipótesis] **El canal contador como palanca de SOM.** Si Coddvisor suma entre 250 y 1.250 contadores (1% a 5% de los hábiles estimados) y cada uno trae entre 10 y 20 clientes, llega a **2.500 a 25.000 empresas**. Es el mismo orden que el SOM a cinco años de la pregunta 7.
- [Inferencia] **Bodegas.** Es un segmento enorme (380 mil a 535 mil) y organizado, pero de bajo ticket y en su mayoría NRUS o informal. Sirve para un plan gratuito o de bajo precio con conversión gradual, no para ingresos tempranos.
- [Hipótesis] **Inscripción en el RUC.** Con la RS 75-2026, cada alta fuera del NRUS es un emisor desde el primer día y necesita una herramienta esa misma semana. Una alianza con quien acompaña la inscripción (centros MAC, cámaras, programas de PRODUCE, Mibanco) captura al cliente antes de que elija un facturador.
- [Inferencia] Lima concentra un tercio de las altas. Fuera de Lima, la informalidad mype pasa del 90% en varias regiones. El primer mercado pagador es Lima y las ciudades grandes; el resto entra por planes gratuitos.

### Gaps
- [No disponible] Número oficial de contadores colegiados y hábiles por colegio (padrón de la Junta de Decanos) y número de estudios contables.
- [No disponible] Cuántas empresas atiende un contador típico y cómo cobra (por empresa, por comprobante o por régimen). Hay que medirlo en entrevistas.
- [No disponible] Asociados de la CCL, ADEX, gremios de ferreteros y restaurantes, número de negocios en Gamarra y Mesa Redonda, y alcance de los CITE y de Tu Empresa.
- [No disponible] Programas de bancos o cajas que subsidien software para clientes mype en el Perú.

## 6. Benchmarks de unidad económica para SaaS pyme (CAC, LTV, churn, ARPU, payback)

### Takeaway
El SaaS de ARPU bajo pierde clientes rápido. Fuentes secundarias ubican el **churn mensual de SaaS pyme en 3% a 7%** (ARPU de US$ 25 a 50: ~7% de clientes al mes, según datos antiguos de Baremetrics). ChartMogul muestra que **apenas el 5,3% de los negocios con ARPA menor a US$ 10 retiene más del 85% de sus ingresos**, y que los planes anuales mitigan el problema. El líder regional, Siigo, factura en promedio **US$ 7,5 a 8 por cliente al mes** (su ingreso de 2025 entre 1,3 millones de clientes). No se obtuvieron cifras públicas de CAC ni de payback (KeyBanc, OpenView).

### Cited Findings
**Churn y retención (internacional)**
- [Dato comprobado, resumen de buscador] SaaS Capital (2025): mediana de retención bruta de ingresos (GRR) de 91% y neta (NRR) de 101% en SaaS B2B privado con más de US$ 1 M de ARR. Excluye empresas de menos de US$ 1 M y segmenta por tamaño de contrato, no por ARPU. — resumen sobre [Vitally](https://www.vitally.io/post/saas-churn-benchmarks), [Churn Buster](https://churnbuster.io/articles/b2b-saas-churn-rate/), [Churnfree](https://churnfree.com/blog/b2b-saas-churn-rate-benchmarks/) (no se pudo atribuir cada cifra a una página concreta)
- [Estimación de un tercero, datos antiguos] Baremetrics: ARPU de US$ 25 a 50, churn de clientes de 7,3% al mes y de ingresos de 8,6%; ARPU menor a US$ 10, churn de clientes de 6,2%. Datos de hace unos 586 días. SaaS pyme: 3% a 7% mensual (Recurly 2025, citado por un blog); menos de US$ 100 al mes, 3% a 5% de mediana. — mismas fuentes agregadoras
- [Dato comprobado] ChartMogul (informe de cobros 2025): la retención es más difícil con ARPA bajo, y los planes anuales (normalmente con incentivo) la mitigan. Tanto el SaaS de ARPA bajo como el de ARPA alto obtiene ~50% de su ingreso de planes anuales. Solo el 5,3% de los negocios con ARPA menor a US$ 10 al mes tiene una retención bruta superior a 85%. — [ChartMogul, SaaS Billing Report](https://chartmogul.com/reports/saas-billing-report/); [PDF 2025](https://chartmogul.com/reports/saas-billing-report/saas-billing-report-2025.pdf)
- [Dato comprobado] ChartMogul (2023): solo el 2,7% de los SaaS con ARPA menor a US$ 10 al mes tiene NRR superior a 100%, frente al 41,1% de los que tienen ARPA mayor a US$ 500. — [ChartMogul, Retention Report 2023](https://www.chartmogul.com/reports/saas-retention-report/2023/saas-retention-report-2023.pdf)

**Empresas SaaS pyme de Latinoamérica**
- [Dato comprobado] Siigo facturó COP 488.428 millones en 2025 (+26%) con 1,3 millones de clientes en Colombia, México, Ecuador, Perú, Uruguay y Chile. Más del 50% de sus ingresos viene de fuera de Colombia. — [Semana](https://www.semana.com/economia/empresas/articulo/siigo-el-netflix-de-los-contadores-que-ya-tiene-13-millones-de-clientes/202600/); [Forbes Chile, 8-oct-2026](https://forbes.cl/negocios/2026-10-08/siigo-adquiere-la-firma-chilena-bsale-y-anuncia-inversiones-por-us100-millones-en-latinoamerica/)
- [Declaración comercial] Bsale: más de 11.000 clientes en Chile, México y Perú; 1.500 en el Perú (set-2025), con meta de US$ 1,5 M de ingresos en el Perú en 2025. — [La República](https://larepublica.pe/economia/2025/09/04/bsale-busca-digitalizar-a-2000-pymes-en-peru-y-facturar-us15-millones-en-2025-hnews-136872)
- [Declaración comercial, no verificada] Alegra: 2,1 millones de usuarios **registrados** y 30% de crecimiento en 2025. En prensa se mencionan 300 mil a 400 mil usuarios activos. Su blog dice "+700.000 pymes". — [Ecosistema Startup](https://ecosistemastartup.com/?p=80506); [Blog Alegra](https://blog.alegra.com/colombia/alegra-vs-siigo-colombia/) (vía verificación del 18-nov)
- [Declaración comercial] Nubox: más de 90.000 empresas en Chile y Argentina (2021). Defontana: más de 20.000 empresas y 40.000 usuarios. — [Valora Analitik, 13-jul-2021](https://www.valoraanalitik.com/nubox-concentrara-expansion-en-colombia-y-peru/); [GuíadeSoftware](https://www.guiadesoftware.com/software/defontana)

### Inferences
- [Estimación] **ARPU combinado de Siigo:** COP 488.428 M / 1,3 M clientes = COP 375.700 por cliente al año. Con un supuesto de COP 3.900 a 4.200 por US$ (promedio 2025, no verificado en esta sesión), da **US$ 89 a 96 al año, es decir US$ 7,5 a 8 al mes (≈S/ 25 a 27)**. Incluye licencias de escritorio (Aspel) y clientes de bajo ticket. Muestra que a escala regional el ingreso medio por pyme es de un dígito en dólares.
- [Estimación] **Bsale en el Perú:** US$ 63 a 83 por cliente al mes. Un POS con inventario y multitienda cobra un orden de magnitud más que el promedio de Siigo.
- [Estimación] **LTV indicativo para Coddvisor.** Fórmula: LTV = ARPU × margen bruto / churn mensual. Supuesto de margen bruto: 78% [Hipótesis]. CAC máximo con una relación LTV/CAC de 3; CAC máximo con recuperación en 12 meses = ARPU × margen × 12.

  | ARPU al mes (S/) | Churn mensual | LTV (S/) | CAC máx. con LTV/CAC = 3 (S/) | CAC máx. con recuperación en 12 meses (S/) |
  |---|---|---|---|---|
  | 50 | 3% | 1.300 | 433 | 468 |
  | 50 | 5% | 780 | 260 | 468 |
  | 70 | 3% | 1.820 | 607 | 655 |
  | 70 | 5% | 1.092 | 364 | 655 |
  | 110 | 3% | 2.860 | 953 | 1.030 |
  | 110 | 5% | 1.716 | 572 | 1.030 |

  En dólares, un CAC de S/ 260 a 950 equivale a **US$ 76 a 280**. No alcanza para venta directa uno a uno: solo funcionan canales de bajo costo (contadores, el propio producto, alianzas).
- [Inferencia] **Piso estructural de churn en el Perú: 0,6% a 0,9% al mes** solo por cierre de negocios (pregunta 1). Sumado al churn voluntario de SaaS pyme (2% a 6%), un 3% a 5% mensual es el rango realista al inicio. Planes anuales con descuento y un "paquete para el contador" que ate al cliente a su contador son las palancas documentadas.

### Gaps
- [No disponible] CAC, payback y gasto comercial de KeyBanc (KBCM SaaS Survey) y OpenView. No se pudieron consultar antes de que se agotara el presupuesto. OpenView cerró su fondo en 2024 (dato no verificado en esta sesión), así que su último informe es antiguo.
- [No disponible] Datos de Conta Azul (Brasil) y cifras actuales de Nubox.
- [No disponible] Churn o ARPU publicados por cualquier SaaS pyme peruano.
- [No disponible] Tablas de churn por ARPA del informe ChartMogul 2025 (solo hay resúmenes).

## 7. TAM, SAM y SOM: métodos, supuestos, rangos 2026 y proyección a cinco años

### Takeaway
Con tres métodos y supuestos explícitos, el **TAM del software de gestión para mipymes formales del Perú en 2026 es de S/ 0,95 a 3,05 mil millones al año (US$ 280 a 900 M)**, con un caso central de **S/ 1,74 mil millones (US$ 512 M)**. El método de arriba hacia abajo lo acota a S/ 0,4 a 1,2 mil millones. El **SAM** del primer alcance (micro con RUC y pequeñas, digitalmente listas, en sus rubros) es de **S/ 210 a 765 M (US$ 62 a 225 M)**, entre 240 mil y 560 mil clientes posibles. Un **SOM a cinco años (2031) de 5.000 a 25.000 clientes** equivale a **S/ 4 a 33 M de ingreso anual recurrente (US$ 1,2 a 9,7 M)**, entre el 1% y el 3% de los clientes del SAM. Este último es el número que debería guiar el plan.

### Cited Findings
- [Dato comprobado] Tipo de cambio de referencia: el dólar cerró en S/ 3,4150 el 17-nov-2026 (interbancario promedio S/ 3,4103); 13-nov: S/ 3,4050; 11-nov: S/ 3,4090. El tipo de cambio acumula un alza de 1,22% en 2026 (BCRP vía TuCambista). — [TuCambista, 17-nov-2026](https://tucambista.pe/noticias/dolares-a-soles-17-noviembre-2026); [TuCambista, 13-nov-2026](https://tucambista.pe/noticias/dolares-a-soles-13-noviembre-2026); [serie anual BCRP](https://estadisticas.bcrp.gob.pe/estadisticas/series/anuales/tipo-de-cambio-sol-usd)
- [Dato comprobado] El BCRP proyectaba en marzo de 2026 una inflación de 2,4% para 2026 y de 2,0% para 2027. — [Infobae, 20-mar-2026](https://www.infobae.com/peru/2026/03/20/julio-velarde-del-bcrp-inflacion-podria-superar-a-la-de-eeuu-por-alza-en-precio-de-alimentos/); [BCRP, Reporte de Inflación mar-2026](https://www.bcrp.gob.pe/docs/Publicaciones/Reporte-Inflacion/2026/marzo/reporte-de-inflacion-marzo-2026.pdf)
- Las entradas de cantidades (empresas, emisores, regímenes, crecimiento) y de precios (honorarios, facturadores, suites) están citadas en las preguntas 1, 3 y 6.

### Inferences
**Supuestos comunes** [Hipótesis salvo que se indique]:
- Tipo de cambio: **S/ 3,40 por US$**. Es el nivel de noviembre de 2026 [Estimación sobre Dato comprobado]. Sensibilidad: a S/ 3,30, los montos en dólares suben ~3%; a S/ 3,60, bajan ~6%.
- Montos anuales, sin IGV, en ingreso por suscripción. No incluyen comisiones de pago, crédito ni servicios.
- Bases de empresas: NRUS de 1,6 a 2,0 M (DFK y La República); micro activas fuera del NRUS de 0,68 a 1,57 M (pregunta 1); pequeñas 124.704 y medianas 5.047 (PRODUCE 2024).

**Método A: de abajo hacia arriba por segmentos (empresas × ARPU × 12)** [Estimación]

| Segmento | Bajo: empresas × S/ al mes | Central | Alto | TAM bajo (S/ M) | Central | Alto |
|---|---|---|---|---|---|---|
| NRUS | 1,6 M × 10 | 1,8 M × 15 | 2,0 M × 20 | 192 | 324 | 480 |
| Micro fuera del NRUS | 0,68 M × 50 | 1,0 M × 75 | 1,57 M × 100 | 408 | 900 | 1.884 |
| Pequeña | 124,7 mil × 200 | × 300 | × 400 | 299 | 449 | 599 |
| Mediana | 5.047 × 800 | × 1.100 | × 1.500 | 48 | 67 | 91 |
| **TAM Perú 2026** | | | | **948 (US$ 279 M)** | **1.740 (US$ 512 M)** | **3.053 (US$ 898 M)** |

Supuesto clave: el TAM supone que **todas** las empresas de cada segmento pagan el ARPU. Es un techo teórico, no una previsión. Las 3,1 a 3,8 M de mypes informales quedan fuera del TAM pagador. Son un universo de usuarios gratuitos convertibles.

**Método B: de arriba hacia abajo, desde el gasto existente** [Estimación]
- **B1. Porcentaje de las ventas.** Ventas de las mipyme: S/ 389.819 M (2024). Si gastan entre 0,1% y 0,3% de sus ventas en software de gestión [Hipótesis: no se encontró un dato peruano del gasto en TI de la pyme], el gasto es de **S/ 390 a 1.169 M (US$ 115 a 344 M)**. El caso central (0,2%) da S/ 780 M (US$ 229 M).
- **B2. Gasto que ya existe en facturadores.** Unos 820 mil emisores × 40% a 70% con facturador pagado [Hipótesis] × S/ 30 a 70 al mes = **S/ 118 a 482 M (US$ 35 a 142 M)**. Es el piso que el mercado ya paga por la sola emisión.
- **B3. Gasto en contador (para dar contexto, no forma parte del TAM de software).** 1,717 M contribuyentes fuera del NRUS × S/ 150 a 450 al mes = **S/ 3.091 a 9.272 M (US$ 0,9 a 2,7 mil M)**; el NRUS (1,626 M × S/ 50) suma S/ 976 M más. Si el software captura del 5% al 10% de ese valor, son S/ 155 a 927 M.
- **Triangulación:** B1 y B2+B3 caen en S/ 0,4 a 1,2 mil millones, que coincide con el tramo bajo y central del Método A. **El TAM "realista" es de S/ 0,8 a 1,7 mil millones (US$ 235 a 510 M).** El valor alto del Método A (S/ 3 mil M) solo se alcanza si todas las micro con RUC pagan S/ 100 al mes.

**SAM (primer alcance de Coddvisor)** [Estimación]. Fórmula: (micro fuera del NRUS + pequeñas) × porcentaje digitalmente listo × ARPU de Coddvisor. Queda fuera la mediana; el NRUS y los informales entran como plan gratuito (ingreso cero en el SAM).

| Escenario | Micro activas fuera del NRUS | % listo | ARPU micro / pequeña (S/ al mes) | Clientes posibles | SAM 2026 |
|---|---|---|---|---|---|
| Bajo | 0,68 M | 30% | 50 / 200 | 241 mil | S/ 212 M (US$ 62 M) |
| Central | 0,85 M | 40% | 70 / 250 | 390 mil | S/ 435 M (US$ 128 M) |
| Alto | 1,0 M | 50% | 90 / 300 | 562 mil | S/ 764 M (US$ 225 M) |

El SAM no recorta por rubro porque los trece rubros del catálogo cubren comercio, servicios y restaurantes, que según el INEI y PRODUCE son la gran mayoría [Inferencia]. Si se recorta a Lima y las ciudades grandes (≈40% a 50%, por la proporción de altas), el SAM se reduce a la mitad.

**SOM: participación alcanzable en cinco años** [Hipótesis, contrastada con referencias]

| Año | Clientes pagadores (bajo a alto) | ARPU (S/ al mes) | Ingreso anual recurrente al cierre |
|---|---|---|---|
| 2027 | 300 a 1.000 | 70 a 110 | S/ 0,25 a 1,3 M (US$ 0,07 a 0,39 M) |
| 2028 | 1.200 a 3.500 | 70 a 110 | S/ 1,0 a 4,6 M (US$ 0,3 a 1,4 M) |
| 2029 | 2.500 a 7.000 | 70 a 110 | S/ 2,1 a 9,2 M (US$ 0,6 a 2,7 M) |
| 2030 | 3.800 a 12.000 | 70 a 110 | S/ 3,2 a 15,8 M (US$ 0,9 a 4,7 M) |
| 2031 | 5.000 a 25.000 | 70 a 110 | **S/ 4,2 a 33 M (US$ 1,2 a 9,7 M)** |

Contraste:
- Bsale tenía 1.500 clientes en el Perú en 2025, con el respaldo de una empresa regional. Llegar a 5.000 en cinco años ya sería un buen resultado.
- El techo de 25.000 exige el canal de contadores: 1.250 contadores con 20 clientes cada uno (pregunta 5).
- Siigo, con 1,3 M de clientes en seis países tras décadas, muestra lo que es posible a muy largo plazo, no a cinco años.

**Método C: SOM por capacidad del canal** [Hipótesis]. N contadores aliados × clientes por contador × conversión: 250 a 1.250 contadores × 10 a 20 clientes = 2.500 a 25.000 clientes. Coincide con el rango anterior, lo que hace coherentes ambos supuestos.

**Proyección del TAM y el SAM a 2031** [Estimación]:
- **TAM:** crece por número de empresas (1,3% a 2% al año, como el INEI 2T 2026 y PRODUCE 2024) y por precio (2% a 2,5% al año, como la meta del BCRP). El factor a cinco años es de 1,18 a 1,25. **TAM 2031: S/ 1,1 a 3,8 mil millones (US$ 330 M a 1,1 mil M); central ≈S/ 2,1 mil M (≈US$ 620 M).**
- **SAM:** además, el porcentaje digitalmente listo sube de 30%–40%–50% a 45%–55%–65% [Hipótesis]. **SAM 2031: S/ 375 M a 1,17 mil M (US$ 110 a 344 M); central S/ 705 M (US$ 207 M); 386 mil a 780 mil clientes posibles.**
- Riesgo al alza: una reforma del NRUS que obligue al comprobante electrónico suma 1,6 a 2 M de contribuyentes al universo emisor.
- Riesgo a la baja: que SUNAT acepte los pagos por Yape o Plin como boletas, o que mejore sus facturadores gratuitos. Cualquiera de las dos reduce el valor de la sola emisión.

### Gaps
- [No disponible] Una cifra peruana del gasto en TI o software de la pyme (IDC, Gartner o encuestas locales) para reemplazar la hipótesis de 0,1% a 0,3% de las ventas.
- [No disponible] Promedio anual oficial del tipo de cambio 2026 y proyección del BCRP (Reporte de Inflación de setiembre de 2026). No se pudo abrir.
- [No disponible] La tasa de mypes que paga hoy software de gestión (penetración actual), necesaria para separar el mercado "por convertir" del "por desplazar".
- La sensibilidad más importante es el **ARPU de la micro**: cada S/ 10 al mes sobre 0,85 M de micro mueve el TAM en ≈S/ 100 M al año.

## 8. Expansión latinoamericana: tamaño, facturación electrónica, competencia, barreras y segundo país

### Takeaway
Por tamaño, México (5,47 M de unidades económicas) y Colombia (1,5 a 1,8 M de empresas formales) son los mayores. Pero Colombia es la casa de Siigo y Alegra, y México exige CFDI con PAC y tiene incumbentes fuertes. **Ecuador es el segundo país más lógico**:
- tiene 1,07 M de empresas activas, el 46% en el RIMPE, un régimen simplificado parecido al NRUS y al RER;
- su facturación electrónica es "offline" y tiene la retención como comprobante electrónico propio, en sintonía con el centro de Coddvisor en cobros y pagos con retenciones;
- la competencia es menor (Alegra no figura entre sus países);
- su economía está dolarizada.

Chile es la alternativa de ARPU alto, pero tiene un mercado maduro y denso.

### Cited Findings
**Tamaño por país**
- [Dato comprobado] **Ecuador:** 1.073.524 empresas activas en 2024 (REEM, base semidefinitiva), frente a 1.173.985 en 2023 (−8,6%, −100.461). Las microempresas cayeron 9,3% (≈−101.900). Empresas en el RIMPE: 489.154 (45,57%). — [INEC, Boletín REEM 2024 (oct-2025)](https://www.ecuadorencifras.gob.ec/documentos/web-inec/Estadisticas_Economicas/Registro_Empresas_Establecimientos/2024/Semestre_II/Boletin_REEM_2024.pdf); [INEC, Principales resultados](https://www.ecuadorencifras.gob.ec/documentos/web-inec/Estadisticas_Economicas/Registro_Empresas_Establecimientos/2024/Semestre_II/Principales_Resultados_REEM_2024.pdf); [Radio Pichincha](https://www.radiopichincha.com/ecuador-empresas-miles-inec/)
- [Dato comprobado] **Chile (SII, año comercial 2024):**
  - 909.469 micro, 260.575 pequeñas, 38.354 medianas y 17.988 grandes;
  - 1.194.430 mipymes según Subrei (año tributario 2024), y "más de 1,2 millones" (98,5%) según el Ministerio de Economía;
  - umbrales: micro hasta 2.400 UF; pequeña de 2.400 a 25.000 UF; mediana de 25.000 a 100.000 UF.
  
  Las cifras por tamaño suman ~1,208 M, unas 14 mil más que el total de Subrei, y la diferencia no está explicada. — [Subrei](https://www.subrei.gob.cl/ejes-de-trabajo/home-comercio-inclusivo/pymes); [Min. Economía, 2026](https://www.economia.gob.cl/wp-content/uploads/2026/02/10-03-26-mipymes-y-emprendimiento.pdf); [BCN, ago-2026](https://obtienearchivo.bcn.cl/obtienearchivo?id=repositorio%2F10221%2F38964%2F1%2FTamano_de_empresas.pdf); [SII, infografía](https://www.sii.cl/sobre_el_sii/empresas/Infografia_a_las_pymes_SII.pdf)
- [Dato comprobado, con cortes distintos] **Colombia:**
  - 1.531.437 empresas formales activas en el RUES al 1S 2025, el 94,3% micro (1.446.152), 4,2% pequeñas, 1% medianas y 0,4% grandes;
  - Confecámaras: 1.739.405 empresas al cierre de 2024 (1.733.636 en 2023) y 1,8 M vigentes en 2025;
  - 311.688 empresas creadas en 2025 (+4,1%);
  - solo el 32% de las microempresas de la cohorte 2019 sobrevivió;
  - el DANE cuenta más de 5,5 M de micronegocios, incluidos los informales (EMICRON).
  
  — [MDC, Tejido empresarial 2025](https://mdc.org.co/tejido-empresarial-colombia-2025-datos-retos-oportunidades/); [Confecámaras, Dinámica 2024](https://confecamaras.org.co/wp-content/uploads/2025/01/dinamica-creacion-empresas-colombia-2025.pdf); [La República (CO)](https://www.larepublica.co/especiales/acompanamiento-de-las-camaras-de-comercio/quien-es-quien-en-generacion-de-empresas-y-cuales-son-las-regiones-lideres-4533033)
- [Dato comprobado] **México:** 5.468.180 unidades económicas del sector privado y paraestatal y 27.965.433 personas ocupadas (Censos Económicos 2024, año de referencia 2023, resultados definitivos del 24-jul-2025). Crecimiento medio anual de 0,6% entre 2018 y 2023. — [INEGI, comunicado](https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2025/ce/CE2024_def.pdf); [INEGI, presentación](https://www.inegi.org.mx/contenidos/programas/ce/2024/doc/ce2024_presenta.pdf)
- [No disponible] **Bolivia:** no se encontró el número de empresas registradas en SEPREC para 2025.
- [No disponible] **Centroamérica:** no se obtuvieron datos (el presupuesto de búsquedas se agotó).

**Facturación electrónica y barreras**
- [Dato comprobado] **Ecuador (SRI):**
  - esquema off-line: el comprobante se emite y el SRI lo autoriza de oficio;
  - los comprobantes incluyen facturas, liquidaciones de compra, notas, **retenciones** y guías;
  - el "Facturador Electrónico Gratuito" funciona hasta el 31-dic-2026 y lo reemplaza el "Facturador SRI" web, que los grandes contribuyentes no pueden usar.
  
  — [SRI](https://www.sri.gob.ec/facturacion-electronica) (vía notas del 18-nov, sección 7)
- [Dato comprobado] **Bolivia (SIN):**
  - tres modalidades en línea (Portal Web, Computarizada y Electrónica en Línea), definidas en la RND 102100000011;
  - los grupos 9 a 12 pasaron a esas modalidades el 1-oct-2025;
  - desde mayo de 2025, todas las declaraciones se hacen en SIAT en Línea.
  
  Varias de estas fuentes son blogs de proveedores. — [SIN, Boletín BIT 21](https://www.impuestos.gob.bo/wp-content/uploads/2025/10/BIT21.pdf); [GuruSoft](https://guru-soft.com/es/blog/bolivia/la-facturacion-electronica-sera-obligatoria-en-bolivia-desde-octubre-de-2025-actualizacion/); [DDD Invoices](https://dddinvoices.com/learn/e-invoicing-bolivia)
- [Dato comprobado] **México:** el CFDI 4.0 lo timbra un PAC (UUID), exige la e.firma y nombre y domicilio fiscal del receptor. **Chile:** DTE desde 2003. **Colombia:** DIAN desde 2007, con eventos, documento soporte e información exógena. — [notas del 18-nov, sección 7](https://es.wikipedia.org/wiki/Factura_electrónica); [GuíadeSoftware Alegra](https://www.guiadesoftware.com/software/alegra)

**Densidad competitiva**
- [Dato comprobado] Siigo opera en Colombia, México (Aspel), Ecuador (Contífico), Perú, Uruguay (Memory) y Chile (Kame y Bsale). — [Forbes Chile, 8-oct-2026](https://forbes.cl/negocios/2026-10-08/siigo-adquiere-la-firma-chilena-bsale-y-anuncia-inversiones-por-us100-millones-en-latinoamerica/)
- [Dato comprobado] Alegra opera en España, México, Colombia, Argentina, Perú, Costa Rica, Panamá, República Dominicana y Venezuela. Ecuador, Chile y Bolivia no figuran. — [GuíadeSoftware](https://www.guiadesoftware.com/software/alegra) (vía verificación del 18-nov)
- [Declaración comercial] En Colombia, Siigo declara 300.000 empresas clientes y Alegra más de 40.000. — [GuíadeSoftware, Colombia 2026](https://www.guiadesoftware.com/blog/mejor-software-contabilidad-colombia)
- [Dato comprobado] En Chile compiten Nubox (más de 90 mil empresas en 2021), Defontana (Chile, Perú, México y Colombia), Bsale y Kame (ahora de Siigo). Los precios de lista de Bsale y Defontana en Chile van de 1,5 a 2,9 UF al mes más IVA. — [Valora Analitik](https://www.valoraanalitik.com/nubox-concentrara-expansion-en-colombia-y-peru/); [ComparaSoftware Bsale](https://www.comparasoftware.com/bsale); [GuíadeSoftware Defontana](https://www.guiadesoftware.com/software/defontana)
- [Dato comprobado] Yape (marca peruana del BCP) opera en Bolivia, financia micronegocios allí y busca expandirse a otros países (ene-2026). — [Infobae, 22-ene-2026](https://www.infobae.com/peru/2026/01/22/yape-apuesta-por-bolivia-dara-financiamiento-a-micronegocios-y-busca-expansion-hacia-otros-paises-en-latinoamerica/)

### Inferences
- [Estimación] **Techo comparable por país** (empresas formales × US$ 10 a 25 al mes × 12; mismo ARPU para todos, solo para ordenar tamaños):

  | País | Empresas | Techo anual (US$ M) | Facturación electrónica | Competencia | Moneda |
  |---|---|---|---|---|---|
  | Perú (referencia) | 2,35 M | 282 a 705 | OSE/SUNAT, CDR, resúmenes de boletas | Media y en consolidación (Siigo+Bsale+Kame, Alegra, facturadores locales) | Sol |
  | México | 5,47 M de unidades económicas (incluye informales con local) | 656 a 1.641 | CFDI 4.0 con PAC (la más rígida) | Alta (Aspel/Siigo, Alegra, Bsale, Defontana) | Peso |
  | Colombia | 1,53 a 1,8 M | 184 a 459 | DIAN, validación previa, documento soporte, eventos | Muy alta (sede de Siigo y Alegra) | Peso |
  | Chile | 1,19 a 1,21 M | 143 a 357 (más alto por su ARPU en UF) | DTE maduro desde 2003 | Muy alta (Nubox, Defontana, Bsale, Kame) | Peso o UF |
  | Ecuador | 1,07 M (46% RIMPE) | 128 a 321 | SRI off-line con retención electrónica | Media (Contífico/Siigo; sin Alegra) | Dólar |
  | Bolivia | No disponible | No disponible | SIAT en línea por modalidades | Baja (sin datos) | Boliviano |
- [Inferencia] **Por qué Ecuador primero:**
  1. Su estructura se parece a la peruana: un régimen simplificado masivo (RIMPE, 46%), predominio de microempresas y retenciones en la fuente que se documentan con comprobante electrónico. El motor de "cobro con retención" de Coddvisor se traslada casi directo.
  2. Su modelo de autorización off-line encaja con la cola de envío y el modo sin conexión ya previstos.
  3. Tiene menos competidores regionales que Colombia o Chile.
  4. Está dolarizado desde 2000 (hecho de conocimiento público, sin fuente abierta en esta sesión): no hay riesgo cambiario y el precio en dólares se compara directo con el peruano.
  5. Tiene cercanía cultural y lingüística andina y vuelos cortos desde Lima.
- [Inferencia] **Riesgos de Ecuador:**
  - el número de empresas cayó 8,6% en 2024;
  - el SRI ofrece un facturador web gratuito desde 2027, lo que baja la disposición a pagar por la sola emisión (otra vez el valor debe estar en el dinero);
  - Siigo ya está presente con Contífico.
- [Inferencia] **Chile** es el segundo candidato si se busca ARPU: los precios de lista de 1,5 a 2,9 UF son varias veces los de los facturadores peruanos. Pero sus clientes ya tienen opciones maduras y el DTE lleva más de 20 años, así que entrar exige una diferenciación clara. **Colombia** es la peor opción como segundo país por saturación. **México** conviene dejarlo para cuando el adaptador de autoridad tributaria esté maduro (PAC, complementos de pago, Carta Porte).
- [Hipótesis] **Bolivia** podría servir como piloto de bajo costo si Coddvisor se integra con Yape (presente en ambos países). Pero no hay datos del número de empresas, la facturación SIAT es exigente y el riesgo cambiario y de divisas no se evaluó. No conviene como segundo país sin investigación adicional.

### Gaps
- [No disponible] Número de empresas en Bolivia (SEPREC), Guatemala, Costa Rica, Panamá, Honduras, El Salvador y República Dominicana; madurez de la facturación electrónica en Centroamérica (FEL en Guatemala, Hacienda en Costa Rica).
- [No disponible] Fuentes primarias actuales de DIAN, SII y SAT sobre la complejidad (siguen pendientes desde las notas del 18-nov).
- [No disponible] Precio de lista de Contífico en Ecuador y número de clientes de Siigo por país.
- [No disponible] Valor de la UF y conversión a dólares de los precios chilenos (no verificado en esta sesión).
- [No disponible] Tamaño del RIMPE por categoría (negocios populares frente a emprendedores) y obligaciones de facturación electrónica de cada categoría en 2026.
