# Coddvisor debe dominar el cobro antes que el ERP

Coddvisor no debe intentar ser primero un ERP integral: debe convertirse en el sistema que mejor maneja **el dinero de la pequeña empresa formal peruana que vende a otras empresas**, donde una factura se cobra en tres partes (el abono al banco, la detracción y la retención), y crecer después activando módulos sobre el mismo libro. El mercado ERP peruano es pequeño (entre **US$ 52 y 141 millones al año en software**, estimación propia de confianza baja), está saturado y en consolidación arriba (SAP en la gran empresa; Odoo, Business Central, NetSuite y Softland en la mediana; el grupo Siigo, que en dieciséis meses compró Kame y Bsale, en la pequeña) y casi vacío abajo: **el 76,5% de las mypes no lleva ningún registro** y ningún producto revisado le explica al dueño su detracción, le cuadra la caja de efectivo, Yape y tarjeta, ni le entrega al contador el mes listo. Ninguna empresa peruana con ERP propio supera **5,6 sobre 10** en la metodología ponderada, frente a **7,3 de SAP** y entre **6,0 y 6,5** de Alegra, Odoo, Microsoft, el grupo Siigo y NetSuite; los rangos se solapan y el orden es provisional. Coddvisor debe **alcanzar** a sus rivales en cumplimiento con SUNAT, app móvil, prueba sin vendedor, API abierta y precio publicado; **superarlos** en cobros y pagos peruanos, cierre de caja con varios medios de pago, soporte, reversibilidad y transparencia de precio; y **competir con otras reglas** donde los grandes no pueden seguirlo: neutralidad entre todos los rieles de pago, el contador como socio con economía propia, cero desarrollos a medida y captación en el momento en que nace el RUC. El techo realista a cinco años es de **5.000 a 25.000 clientes pagadores (S/ 4 a 33 millones de ingreso anual recurrente)**, y llegar al techo depende de un canal de contadores, no de publicidad. Se recomienda el escenario equilibrado, salir a Ecuador no antes de tener alrededor de 1.000 clientes pagadores con una baja mensual menor a 3%, y leer todas las cifras como provisionales: la red de la sesión bloqueó casi todas las fuentes primarias y las cifras salen de extractos del buscador.

> **Uso interno.** Este informe nombra empresas para entender el mercado. Según `CLAUDE.md`, ni el sitio ni el sistema de Coddvisor pueden ponerlas de ejemplo, compararse con ellas ni usar sus cifras, logos o testimonios. Las cifras se escriben con coma decimal y punto de miles, y los montos en dólares se convierten a **S/ 3,40 por US$** (cierre del 17-nov-2026: S/ 3,4150, [TuCambista](https://tucambista.pe/noticias/dolares-a-soles-17-noviembre-2026)).

## 1. Resumen ejecutivo: el hueco está en el dinero de la pequeña empresa, no en otro ERP

**El mercado.** La industria peruana de software es un embudo con dos órdenes de magnitud entre la base y la punta: **3.901 personas jurídicas activas** en programación informática (CIIU 6201) de 6.568 inscritas alguna vez ([elruc.pe](https://elruc.pe/actividad/empresas-de-software)), entre 7.000 y 14.000 activas en todas las clases TI [Estimación propia], **unas 400 a 500 empresas reconocidas como de software** ([PROMPERÚ 2021](https://recursos.exportemos.pe/boletin/informe-especializado-panorama-industria-software-servicios-informatica-2021.pdf); [tesis ULima 2024](https://repositorio.ulima.edu.pe/bitstream/handle/20.500.12724/8664/Trabajo.pdf;jsessionid=60263B5E469FC209FC58BB449FFF3169?sequence=1)) y apenas decenas con producto y escala. El Perú importó en 2022 **12 veces** lo que exportó en servicios informáticos (US$ 721 millones frente a US$ 60 millones) ([PROMPERÚ 2025](https://repositorio.promperu.gob.pe/server/api/core/bitstreams/71b4b265-a1ee-4d9d-bf4d-7be045db8bdd/content)), y en 2025 el capital de riesgo sumó **US$ 76,5 millones, 76,9% para fintech y 19,9% para proptech** ([Gestión](https://gestion.pe/economia/empresas/startups-en-peru-inversion-ia-y-tendencias-hacia-2027-noticia/)): para todo lo demás, incluido el software de gestión, quedaron unos US$ 2,4 millones [Inferencia]. Un SaaS peruano para mypes tiene que crecer con ingresos propios o con capital extranjero.

**La competencia.** Arriba no hay espacio: SAP tiene filial, gerencia y casos 2025–2026 en minería, cemento, banca y salud ([SAP News](https://news.sap.com/latinamerica/2026/05/minas-buenaventura-acelera-su-transformacion-digital-con-sap/)), y la mediana la atienden decenas de implementadores de Odoo, Business Central, NetSuite y SAP Business One. En la pequeña empresa el actor que más se parece al alcance de Coddvisor es **el grupo Siigo**, respaldado por Accel-KKR, que compró Kame (mayo–junio de 2025) y Bsale (octubre de 2026) y anunció más de US$ 100 millones para crecer ([Forbes Chile](https://forbes.cl/negocios/2026-10-08/siigo-adquiere-la-firma-chilena-bsale-y-anuncia-inversiones-por-us100-millones-en-latinoamerica/)). **Alegra** es la referencia de apertura técnica (API con OpenAPI, webhooks y conector MCP) ([Alegra Developers](https://developer.alegra.com/reference/ingresos)). Los peruanos históricos (Starsoft, S10, CONCAR, Contasis, Nisira) tienen base instalada y profundidad tributaria, pero nacieron en el escritorio, venden al contador y no publican precios. Debajo de todos, la emisión del comprobante ya es gratis: SUNAT ofrece herramientas sin costo ([SUNAT, App Emprender](https://emprender.sunat.gob.pe/acciones-contribuyente/formalizacion/app-emprender)) e Interbank regala hasta 100 comprobantes al mes con Efact ([Interbank](https://interbank.pe/negocios/alianza-efact)).

**Lo que nadie resuelve.** En el material público revisado, ningún competidor explica al dueño la detracción, la retención y la percepción como parte del cobro; ninguno anuncia un POS que venda sin conexión; nadie comunica conciliación con Yape o Plin; y los productos para la micro parten de «emitir la factura», no de «cuánto vendí, cuánto me deben y cuánto tengo» ([Alegra, detracciones](https://ayuda.alegra.com/per/crea-y-aplica-detracciones); [App Store, Bsale App](https://apps.apple.com/app/id6498314695)). El soporte es la queja sistemática de Defontana, Odoo y Alegra, y recurrente en Siigo y Bsale ([Capterra España, Defontana](https://www.capterra.es/software/196372/defontana-erp); [Gartner, Odoo](https://www.gartner.com/reviews/market/material-requirements-planning-mrp-software/vendor/odoo)). Ese es el espacio.

**Lo que conviene construir y ejecutar.** Un «libro del dinero» de la empresa: vender con boleta o factura, cobrar en varias partes y por varios medios, saber quién debe, pagar a proveedores con la detracción resuelta, cuadrar el banco con extractos importados y entregarle al contador el paquete del mes. Todo en el celular, en soles, con precio publicado, contador gratis y exportación completa. El primer alcance vigente (`arquitectura/bases/07-primer-alcance.md`) ya apunta ahí; este informe propone **cambiar el orden de sus entregas**, poner al contador antes y postergar la caja que vende sin red hasta que el segmento inicial la pida.

**Las hipótesis de Coddvisor frente a la evidencia.**

| Hipótesis | Qué dice la evidencia | Veredicto | Recomendación |
|---|---|---|---|
| El punto de partida financiero es el correcto | Las billeteras llegaron antes que el RUC: Yape tiene entre 1,7 y 2,5 millones de negocios afiliados frente a ~820 mil emisores electrónicos; la emisión ya es gratis; el impuesto peruano vive en el cobro y el pago | **Se sostiene, con un matiz**: la detracción y la retención duelen a quien vende a empresas; a la bodega le duele la caja multimedio y el fiado | Empezar por la pequeña empresa formal que factura a empresas; la bodega entra después por un plan gratuito |
| Coddvisor debe ser un ERP integral | Los SaaS peruanos que salieron del país son verticales (Restaurant.pe, Doctocliq, Fitco); las suites regionales se armaron comprando (Siigo); el ERP de la mediana está saturado | **Se contradice para la etapa inicial** | Dominar un segmento y ampliarse activando módulos; planilla y multisede cuando los pidan los clientes |
| El dueño de la micro paga | Ganancia anual promedio de la mype de comercio: S/ 10.717; Treinta pasó de gratis a pago y recibió quejas; solo 5,3% de los SaaS con ingreso mensual por cliente menor a US$ 10 retiene más de 85% de sus ingresos | **Se contradice para el informal y el NRUS**; se sostiene para la micro en RER o RMT y la pequeña, que ya pagan S/ 180 a 450 al contador | Gratis para el informal y el NRUS; cobro por empresa a la formal |
| El contador es aliado | Siigo se presenta como «el Netflix de los contadores»; Conta Azul y Omie crecen con miles de contadores socios; Contasis lanzó IA para estudios contables | **Aliado si le ahorra horas sin tocar su tarifa; rival si el mensaje es «sin contador»** | Socio con panel gratuito, paquete del mes y niveles; nunca castigar el volumen |
| Salir del Perú pronto | El Perú es 4,9% del gasto en servicios TI de América Latina; «con 34 millones el techo llega rápido»; Ecuador tiene un régimen simplificado masivo, retención electrónica y dólar | **Salir sí, pero después de dominar el segmento en el Perú** | Ecuador como segundo país hacia 2029, con condiciones medibles |

Las fuentes de cada fila están en las secciones 3, 5, 6, 15 y 17.

**Lo que se recomienda decidir ahora.**

| Decisión | Recomendación | Dónde se argumenta |
|---|---|---|
| Segmento inicial | Pequeña empresa formal (RER o RMT) que vende a otras empresas, de 2 a 20 personas, en dos o tres rubros | Sección 17 |
| Orden de las entregas del primer alcance | Cobrar al crédito con detracción y retención antes que la caja de mostrador; paquete del contador antes que la conciliación bancaria | Secciones 17 y 18 |
| Caja que vende sin red | Mantener el contrato ya decidido (D12 a D15) y postergar su construcción hasta que el segmento la pida | Sección 17 |
| Guía de remisión electrónica | Entra en los primeros seis meses solo si el segmento elegido despacha mercadería | Sección 17 |
| Precio | Por empresa, en soles, publicado; contador gratis; lo básico en todos los planes | Secciones 11 y 17 |
| Segundo país | Ecuador, no antes de 1.000 clientes pagadores y baja mensual menor a 3% | Sección 17 |

## 2. Metodología y limitaciones: esta ronda trabajó con extractos, no con documentos

**Cómo se hizo.** Este informe sintetiza diez notas de investigación del 30 de noviembre de 2026, escritas en paralelo por investigadores con temas separados: industria de software, ramas y SaaS, panorama ERP, ERP globales en el Perú, ERP latinoamericanos en el Perú, ERP peruanos, sustitutos (facturadores, pagos, POS, bancos y contador), demanda y dimensionamiento, voz del cliente y UX, y benchmarking internacional. Se apoya además en las catorce notas y los dos informes del 18 de noviembre de 2026 (arquitectura fundacional y referencia de diseño) y en las bases del repositorio, en especial el primer alcance vigente. Cuando una nota de esta ronda contradice a una anterior, prevalece la de esta ronda.

**Limitaciones reales.** Hay que leerlas antes de usar cualquier cifra.

| Limitación | Efecto en el informe |
|---|---|
| La red de la sesión bloqueó casi todas las descargas de páginas: inei.gob.pe y gob.pe, sunat.gob.pe y cpe.sunat.gob.pe, bcrp.gob.pe, producempresarial.pe (PRODUCE), repositorio.promperu.gob.pe y recursos.exportemos.pe (PROMPERÚ), elruc.pe, gestion.pe, los sitios de los competidores (siigo.com, alegra.com, odoo.com, softland.com, starsoft.com.pe, nisira.com.pe, learn.microsoft.com, news.sap.com) y los portales de reseñas (Trustpilot, Capterra, GuíadeSoftware, centros de ayuda) | **Casi todas las cifras salen del extracto que el buscador muestra de cada página, no de la página leída completa.** Ninguna fuente se leyó entera, salvo las notas previas del proyecto |
| El cupo compartido de búsquedas web se agotó a mitad de la ronda (entre 15 y 33 búsquedas por investigador) | Quedaron sin cubrir SEACE, Indecopi, LinkedIn, ofertas de empleo, foros y grupos de contadores, videos y demos, Infor, Epicor, Sage, Totvs y otros |
| Ningún producto se probó | La UX se evalúa con reseñas y documentación, no con pasos medidos |
| No hubo entrevistas con dueños, contadores ni proveedores | La disposición a pagar sale de precios publicados, no de encuestas |
| Quartr y otras bases financieras pedían suscripción, y una regla del repositorio bloqueó dos herramientas de solo lectura (el centro de ayuda de Alegra y una base de noticias) | No hay finanzas auditadas de competidores privados; la ficha de Alegra en el Perú queda incompleta |

**Etiquetas.** Cada afirmación sensible lleva una de estas marcas:

| Etiqueta | Significado |
|---|---|
| [Comprobado] | Fuente oficial o primaria, o dos fuentes independientes que coinciden. Casi siempre vista en extracto |
| [Declarado] | Lo afirma la propia empresa o un estudio que ella encargó, sin verificación independiente |
| [Estimación] | Cifra modelada por un tercero o por este informe; se indica el método |
| [Inferencia] | Conclusión propia a partir de datos citados |
| [Hipótesis] | Supuesto sin evidencia directa, que hay que validar |
| [No disponible] | Se buscó y no se encontró |

**Cómo se puntuó.** Los rankings de las secciones 7 y 8 usan los diez criterios y pesos pedidos: clientes y penetración 20%, madurez tecnológica y arquitectura 15%, capacidad funcional 15%, innovación e IA 10%, UX y diseño 10%, escalabilidad e integraciones 10%, precio-valor 5%, servicio y soporte 5%, reputación y trayectoria 5% y velocidad de implementación 5%. Cada criterio va de 1 a 10 con una nota puntual y un rango. Cuando la evidencia no alcanza, el criterio se marca **NE (no evaluable)** con un rango razonado, y el total usa el punto medio de ese rango. Las reglas de conversión (por ejemplo, de una nota de reseñas a un puntaje de soporte) están en la sección 7. Este informe reconcilia las puntuaciones que los investigadores dieron por separado: se aplicó una sola lente (competitividad en el mercado peruano en su conjunto) y se corrigieron UX, soporte y reputación con la evidencia de voz del cliente. Por eso algunas notas difieren de las notas de origen, y cada diferencia se explica.

**Cifras clave que deben verificarse en su fuente antes de decidir.**

| Cifra | Fuente usada | Por qué importa | Dónde verificar |
|---|---|---|---|
| 3.901 empresas activas en CIIU 6201 | Agregador del padrón de SUNAT, sin fecha de corte | Tamaño de la industria | Padrón de SUNAT con CIIU |
| Exportaciones de servicios informáticos de US$ 83 millones e importaciones de US$ 1.946 millones (2024) | Informes de PROMPERÚ con texto idéntico para dos países | El salto desde US$ 721 millones en 2022 puede ser un error de plantilla | Balanza de servicios del BCRP |
| Mercado de servicios TI de US$ 1.933 millones (2025) y US$ 2.184 millones (2026) | Estudio encargado por SONDA con datos de IDC | Tamaño del gasto | Estudio completo |
| 2.331.173 mipyme formales y su reparto por régimen (NRUS 1,63 millones según DFK frente a «más de 2 millones» según La República) | PRODUCE y una consultora | Base del TAM y del SAM | «Las MIPYME en Cifras 2024» y estadística de SUNAT |
| ~820 mil emisores electrónicos y ~400 millones de comprobantes al mes | Proyección de SUNAT de 2024 y nota de prensa de 2026 | Universo que ya factura | cpe.sunat.gob.pe/estadistica |
| 76,5% (ENAHO 2024) o 77,1% (ENAHO 2025) de mypes sin registros | ComexPerú sobre microdatos | Tamaño del «no consumo» | Microdatos del INEI |
| Tasas y umbrales de detracción, retención (3%), honorarios (8% desde S/ 1.500) y bancarización (S/ 2.000 o US$ 500) | Cartilla de SUNAT de 2019 e informes; SUNAT anunció cambios en setiembre de 2026 que no se encontraron | Corazón del producto | Norma vigente, confirmada por un contador |
| Clientes declarados: Starsoft 3.000, S10 2.000, Bsale 1.500 a 2.000, Buk 1.500 o 600, Alegra 55 mil «registradas» | Declaraciones comerciales | Pesan 20% en los rankings | Entrevistas, SUNAT, LinkedIn |
| Precios de Siigo (dólares o moneda local), Alegra (topes o «ilimitado») y Bsale (S/ 189 o 192) | Extractos en conflicto | Matriz de precios | Páginas oficiales con fecha |
| Comisión de Yape Empresa (2,95% sobre un umbral mensual o sobre las ventas diarias) | Fuentes en conflicto | Costo de cobrar para el cliente | Página de Yape vigente |
| Fechas de las circulares 0017, 0026 y 0028 de 2026 del BCRP y de la RS 000143-2026 | Prensa con fechas que no coinciden | Calendario del producto | bcrp.gob.pe y El Peruano |
| ERP en América Latina: US$ 1.740 millones (Statista) o US$ 2.817 millones (Grand View) | Modelos pagados | Tamaño del mercado ERP | Informes completos |

## 3. Radiografía del mercado peruano de software: miles de RUC, cientos de empresas, pocas con escala

### Tres universos que no deben mezclarse

No existe una cifra oficial publicada para el conjunto de clases CIIU de software [No disponible]. La mejor pista es el recuento del padrón de SUNAT para **CIIU 6201 (programación informática): 3.901 personas jurídicas activas de 6.568 inscritas alguna vez**, es decir, **41% ya no está activo** [Comprobado, fuente secundaria] ([elruc.pe](https://elruc.pe/actividad/empresas-de-software)). Otros agregadores dan cifras muy distintas para la misma clase (29.244 en [ruc360](https://ruc360.info/ciiu/v4/detalle/6201), que probablemente suma personas naturales e inactivas), lo que obliga a leer todo como orden de magnitud. Para la consultoría informática (6202), solo tres distritos de Lima suman 1.264 empresas activas ([elruc.pe](https://elruc.pe/ruc/20505160674-itg-solutions-sociedad-anonima-cerrada)). Sumando las clases TI, este informe estima **entre 7.000 y 14.000 personas jurídicas activas** [Estimación propia, confianza baja; método: 6201 más una proyección de 6202 desde sus tres distritos principales, más un rango para 6209, 6311, 6312 y 5820 y para los códigos antiguos]. No incluye a las personas naturales con negocio, que en el II trimestre de 2026 fueron el 58,6% de todas las altas del país ([INEI](https://www.gob.pe/institucion/inei/noticias/1443333-inei-mas-de-89-mil-empresas-se-crearon-en-el-peru-en-el-segundo-trimestre-de-2026)).

| Nivel del embudo | Cifra | Etiqueta | Fuente |
|---|---|---|---|
| Inscritas alguna vez en 6201 | 6.568 | Comprobado (agregador) | [elruc.pe](https://elruc.pe/actividad/empresas-de-software) |
| Activas en 6201 | 3.901 | Comprobado (agregador) | [elruc.pe](https://elruc.pe/actividad/empresas-de-software) |
| Activas en todas las clases TI | 7.000 a 14.000 | Estimación propia | Método arriba |
| Empresas de desarrollo y comercialización de software | 213 (2020) a 315 (2025, proyectado) | Estimación de PROMPERÚ, sin aclarar si es muestra | [PROMPERÚ](https://repositorio.promperu.gob.pe/bitstreams/71b4b265-a1ee-4d9d-bf4d-7be045db8bdd/download) |
| Empresas reconocidas «de software» | 400 (2021) a 500 (2024); 63% micro y 27% pequeñas | Comprobado, fuentes secundarias | [PROMPERÚ 2021](https://recursos.exportemos.pe/boletin/informe-especializado-panorama-industria-software-servicios-informatica-2021.pdf); [ULima](https://repositorio.ulima.edu.pe/bitstream/handle/20.500.12724/8664/Trabajo.pdf;jsessionid=60263B5E469FC209FC58BB449FFF3169?sequence=1); [ficha de la UE](https://webgate.acceptance.ec.europa.eu/portal9/en/country-assets/pe_it_es.pdf) |
| «Fábricas» que dedican más del 70% a hacer software | ~60 | Declarado (prensa, sin fecha) | [ProActivo](https://proactivo.com.pe/el-peru-ya-cuenta-con-60-fabricas-de-creacion-de-software/) |
| Socias de APESOFT | 60 a 95 | Declarado | [ULima](https://repositorio.ulima.edu.pe/bitstream/handle/20.500.12724/8664/Trabajo.pdf;jsessionid=60263B5E469FC209FC58BB449FFF3169?sequence=1) |
| En el directorio comercial de Clutch para Lima | ~80, mezcla de locales y extranjeras | Comprobado (directorio) | [Clutch](https://clutch.co/pe/developers/lima) |

La lectura es directa: **solo entre 3% y 7% de las personas jurídicas TI activas aparece como empresa de software reconocible** [Inferencia]. El resto son consultores unipersonales, revendedores, soporte técnico o sociedades sin operación visible. Para Coddvisor, los competidores con producto no son miles sino unos cientos, y la masa de RUC TI es a la vez una prueba del bajo costo de entrar y un posible canal de técnicos que atienden a la mype.

### El empleo y las ventas grandes son extranjeros

No hay conteo oficial por origen del capital [No disponible]. Las señales apuntan a que la mayoría de los RUC son locales y pequeños, mientras el empleo formal se concentra en filiales extranjeras: Globant Perú tenía **1.421 trabajadores en 2024** en una sola razón social ([EMIS](https://www.emis.com/php/company-profile/PE/Globant_Peru_SAC_en_4149762.html)), y más del 80% del empleo especializado en TI está en programación y consultoría ([La Cámara](https://lacamara.pe/programacion-y-consultoria-tecnologica-concentran-el-80-del-empleo-especializado-en-ti/)). La balanza confirma el predominio externo: **US$ 721 millones importados frente a US$ 60 millones exportados en 2022** ([PROMPERÚ 2025](https://repositorio.promperu.gob.pe/server/api/core/bitstreams/71b4b265-a1ee-4d9d-bf4d-7be045db8bdd/content)). La industria local compite en su propio mercado contra productos importados, no al revés [Inferencia]. Para Coddvisor eso tiene dos caras: las filiales compiten por los mismos desarrolladores con salarios en dólares, pero no atienden a la mype.

### Tipología: nadie ha contado cuántas tienen producto propio

No hay dato oficial ni gremial reciente que separe a las empresas con producto propio, las que desarrollan para terceros, las SaaS, las que tienen ERP propio y las que solo revenden o implementan [No disponible]. La hipótesis de trabajo, coherente con el 80% del empleo en programación y consultoría, es que predominan los servicios para terceros y que las empresas con SaaS o ERP propio son decenas o pocos cientos [Hipótesis]. El mapa de la sección 6 lo respalda en el ERP: de 47 nombres con fuente, **19 son implementadores o localizadores** y no dueños de producto. Si Coddvisor necesita el número, la nota de industria propone un muestreo reproducible: unos 400 RUC al azar estratificados por clase CIIU, región y tamaño, codificados por evidencia pública (web, precios, insignias de socio) por dos codificadores, con error de ±5 puntos al 95% y validación cruzada con la lista de PSE y OSE de SUNAT, que por definición tienen producto propio [Estimación propuesta, no ejecutada].

### Geografía: Lima concentra el software el doble que la economía

En CIIU 6201, el departamento de Lima tiene **2.719 de las 3.901 empresas activas (69,7%)**, y le siguen Arequipa (229), La Libertad (143), Callao (108) y Lambayeque (77); los otros diecinueve departamentos suman 16% ([elruc.pe](https://elruc.pe/actividad/empresas-de-software)). Dentro de Lima, la consultoría se agrupa en Surco, San Isidro y Miraflores. La comparación con la creación de empresas en general (Lima Metropolitana tuvo el 36,6% de las altas del II trimestre de 2026, según el [INEI](https://www.gob.pe/institucion/inei/noticias/1443333-inei-mas-de-89-mil-empresas-se-crearon-en-el-peru-en-el-segundo-trimestre-de-2026)) muestra que **la oferta de software está casi el doble de concentrada** [Inferencia aproximada: compara departamento con área metropolitana]. Fuera de Lima casi no hay oferta local con producto: la mype de regiones se atiende desde Lima, desde el extranjero o con técnicos locales, lo que favorece un modelo cien por ciento en línea con soporte remoto y abre un canal de contadores regionales.

### Tamaño económico: tres medidas que no son la misma cosa

| Medida | Cifra | Etiqueta | Fuente |
|---|---|---|---|
| Mercado TI total (incluye hardware) | US$ 9.859 millones en 2025, +6,9% | Estimación de tercero citada por PROMPERÚ, probablemente un modelo tipo Statista | [PROMPERÚ 2025](https://repositorio.promperu.gob.pe/server/api/core/bitstreams/71b4b265-a1ee-4d9d-bf4d-7be045db8bdd/content) |
| Gasto tecnológico total | US$ 9.598 millones en 2025; +9,3% esperado para 2026 | Estimación (Dominio Consultores, vía prensa) | [Computer Weekly](https://www.computerweekly.com/es/cronica/El-ruido-politico-no-ha-afectado-al-mercado-peruano-de-TI) |
| Servicios TI | US$ 1.933 millones en 2025 y US$ 2.184 millones en 2026 (+13%); 4,9% del gasto latinoamericano | Declarado (estudio encargado por SONDA con datos de IDC) | [El Peruano](https://elperuano.pe/noticia/307104--mercado-de-servicios-tecnologicos-en-peru-alcanzaria-los-us-2184-millones-en-2026); [Sectoriales](https://www.sectoriales.com/el-83-de-las-empresas-peruanas-aumentara-su-gasto-en-ti-en-2026/) |
| Gasto en software | +4% en 2024, +4,9% en 2025 y +6,3% previsto en 2026; servicios TI +7,3%, +8,5% y +9,6% | Estimación, atribución poco clara | [Computer Weekly](https://www.computerweekly.com/es/cronica/El-ruido-politico-no-ha-afectado-al-mercado-peruano-de-TI) |
| Exportaciones de servicios informáticos | US$ 60 millones (2022) y US$ 83 millones (2024, por verificar) | Comprobado (PROMPERÚ), con alerta | [PROMPERÚ 2025](https://repositorio.promperu.gob.pe/server/api/core/bitstreams/71b4b265-a1ee-4d9d-bf4d-7be045db8bdd/content); [Comisión Europea](https://trade.ec.europa.eu/access-to-markets/en/country-assets/pe_it_es.pdf) |
| Peso en el PBI | «Otros servicios de información» ≈ 0,82% del PBI con ponderaciones del año base; el software puro pesa bastante menos | Inferencia sobre datos del INEI | [INEI, Producción Nacional dic-2025](https://m.inei.gob.pe/media/MenuRecursivo/boletines/02-informe-tecnico-produccion-nacional-diciembre-2025.pdf) |

En 2025 el sector «Telecomunicaciones y otros servicios de información» cayó 0,4%, arrastrado por las telecomunicaciones, mientras la programación informática creció 2,6% ([INEI](https://m.inei.gob.pe/media/MenuRecursivo/boletines/02-informe-tecnico-produccion-nacional-diciembre-2025.pdf)). La demanda empresarial empuja: según IDC, **el 83% de las organizaciones peruanas planea aumentar su gasto TI en 2026**, el 67% opera con nube híbrida y el 21,1% ya tiene IA desplegada ([Business Empresarial](https://www.businessempresarial.com.pe/peru-entra-en-un-nuevo-ciclo-de-inversion-tecnologica-83-de-las-empresas-aumentara-su-presupuesto-ti-en-2026/)). Esa cifra describe a las organizaciones que IDC encuesta, no a la mype.

### Crecimiento y proyecciones: rangos de sensibilidad, no pronósticos

No hay una serie comparable de 2020 a 2025 ni proyección oficial para el software [No disponible]. Este informe proyecta con crecimiento anual compuesto constante desde la última base, en tres escenarios [Estimación propia]:

| Serie (base) | Bajo | Central | Alto | Origen de las tasas |
|---|---|---|---|---|
| Servicios TI (US$ 1.933 millones, 2025) a 2031 | 6%: US$ 2.742 millones | 9%: US$ 3.242 millones | 13%: US$ 4.024 millones | El 13% repite la tasa 2025–2026 del estudio SONDA e IDC |
| Mercado TI total (US$ 9.859 millones, 2025) a 2031 | 4%: US$ 12.475 millones | 6,9%: US$ 14.713 millones | 9%: US$ 16.535 millones | El 6,9% repite la tasa 2024–2025 de PROMPERÚ |
| Exportaciones de servicios informáticos (US$ 83 millones, 2024) a 2031 | 8%: US$ 142 millones | 12%: US$ 183 millones | 17,6%: US$ 258 millones | El 17,6% repite el crecimiento 2022–2024 |
| Software ERP en el Perú (US$ 52 a 141 millones, 2025) a 2031 | — | 3,35% anual: US$ 63 a 172 millones | — | Tasa 2025–2030 de Statista para América Latina |

La confianza es media-baja para servicios TI y baja para exportaciones y ERP.

### Madurez: tercio inferior en los índices y capital que no llega al software de gestión

El Perú quedó en el **puesto 64 de 69** del ranking de competitividad digital del IMD en 2025, tras cinco años de caída (57, 57, 56, 63 y 64) ([IMD](https://imd.widen.net/content/xclarczvwr/pdf/WDCR_Report_2025.pdf)); en el ranking general de 2026 está en el puesto 60 de 70, con su peor puntaje histórico e infraestructura en el puesto 65 ([Andina](https://andina.pe/agencia/noticia-peru-se-mantiene-puesto-60-del-ranking-mundial-competitividad-2026-1081881.aspx)); y en el Network Readiness Index 2025 ocupa el **puesto 80 de 127, con el pilar de tecnología en el 91** ([NRI](https://download.networkreadinessindex.org/reports/countries/2025/peru.pdf)). No hay cifra oficial de desarrolladores [No disponible]; **el 79% de las empresas no logra cubrir puestos digitales clave** (2023) ([Revista Economía](https://www.revistaeconomia.com/peru-acelera-su-perfil-digital-que-tan-preparado-esta-el-talento-peruano-en-2025/)) y el 64% de los empleadores de tecnología tiene dificultades para contratar (2026) [Declarado, encuesta de una consultora de empleo] ([PressPerú](https://pressperu.com/2026/09/25/expectativas-de-talento-tecnologico-de-experis-el-modelado-de-ia/)).

El capital es el dato que más condiciona la estrategia. En 2025 las startups peruanas captaron **US$ 76,5 millones (+63%) en 23 operaciones**, pero el **72% fue deuda**, el 97% vino del exterior y el capital de riesgo propiamente dicho fue de unos US$ 20,4 millones ([El Comercio](https://elcomercio.pe/economia/dia-1/menos-operaciones-y-mas-capital-concentrado-asi-cambia-el-mercado-de-startups-en-peru-y-america-latina-emprendedores-noticia/); [COFIDE y PECAP](https://www.cofide.com.pe/wp-content/uploads/2026/06/NP-COFIDE-y-PECAP-presentan-informe.pdf)). Las rondas de SaaS B2B peruanos son de US$ 0,85 a 1,5 millones (YaVendió, Equip, BlueSpace) ([Forbes Perú](https://forbes.pe/negocios/2025-02-27/yavendio-levanto-ronda-presemilla-de-us850-000-y-espera-multiplicar-por-ocho-sus-ingresos-en-2025/); [DF](https://www.df.cl/peru/startup-peruana-equip-levanta-us-1-4-millones-para-escalar-su); [Forbes Perú](https://forbes.pe/negocios/2026-06-17/esta-startup-peruana-de-escritorios-virtuales-cerro-una-ronda-de-us15-millones-asi-planea-expandir-su-negocio-en-latinoamerica/)), entre 30 y 50 veces menos que la Serie B de US$ 50 millones de la chilena Buk ([Gestión](https://gestion.pe/economia/empresas/la-estrategia-de-buk-elevar-market-share-en-peru-y-expansion-hacia-el-sur-noticia/)). La infraestructura de nube tampoco es local: AWS tiene en Lima una Local Zone que depende de Virginia, no una región completa ([AWS](https://aws.amazon.com/about-aws/whats-new/2023/03/aws-edge-location-peru)).

### Barreras: entrar es barato, escalar es caro

| Barrera | Evidencia | Qué significa para Coddvisor |
|---|---|---|
| Financiamiento | 23 operaciones en 2025; 72% deuda; ~US$ 2,4 millones para todo lo que no es fintech ni proptech ([Gestión](https://gestion.pe/economia/empresas/startups-en-peru-inversion-ia-y-tendencias-hacia-2027-noticia/)) | Plan que se paga con ingresos; capital extranjero solo con tracción |
| Talento | 79% no cubre puestos digitales; 64% con dificultad para contratar | Equipo pequeño y muy productivo; nada de desarrollos a medida |
| Mercado pequeño e importado | 4,9% del gasto regional en servicios TI; importaciones 12 veces las exportaciones | Diseñar para varios países desde el núcleo (ya decidido) |
| Regulación de comprobantes | Toda venta formal pasa por el SEE con PSE u OSE; la RS 000048-2026 cambia notas y bajas desde el 1-ene-2027 ([Sovos](https://sovos.com/es/cambios-regulatorios/iva/peru-boleta-venta-electronica-rs-000048-2026-sunat/)) | Barrera de entrada y, una vez superada, foso frente al software extranjero genérico |
| Concentración en Lima | 69,7% de las empresas de 6201 | Canal remoto y de contadores regionales |
| Mortalidad | 41% de las inscritas en 6201 ya no está activa | Prudencia con costos fijos |
| Escala de la startup peruana | Antes de la pandemia solo 10% sobrevivía un año y solo 20% llega a scaleup ([Gestión](https://gestion.pe/economia/empresas/startups-en-peru-scaleups-solo-20-de-startups-en-peru-llega-a-serlo-que-son-y-que-barreras-hay-noticia/)); «se puede tener éxito en Perú, pero levantar capital es para irte a otro país» ([El Comercio](https://elcomercio.pe/economia/peru/redes-mentalidad-y-tecnologia-la-formula-para-que-tu-startup-conquiste-fondos-de-inversion-peru-business-fest-caf-xerticalai-noticia/)) | Producto «regionalizable» desde el principio |

No se verificó el estado vigente de los incentivos (Ley 30309 de I+D+i, ProInnóvate, compras públicas de software) [No disponible]; PRODUCE asignó S/ 19,2 millones a más de 250 emprendimientos de StartUp Perú en diciembre de 2025 ([gob.pe](https://www.gob.pe/institucion/proinnovate/noticias/1303313-con-una-inversion-de-s-19-2-millones-impulsamos-emprendimientos-y-empresas-innovadoras-con-alto-potencial-de-crecimiento)), una fuente de capital no dilutivo que conviene evaluar.

## 4. Segmentación por rama: saturado en pagos, POS y ERP mediano; desatendido en el dinero de la mype

La industria tecnológica peruana está saturada justo donde hay más ruido (pagos al consumidor, POS de restaurantes, facturación pura, ERP para la mediana) y vacía donde está el dinero de la micro y pequeña empresa. Los proveedores que crecen (RR.HH. chilenos, consolidadores regionales) suben hacia la empresa mediana; casi nadie baja. La clasificación es [Inferencia] sobre la evidencia citada; donde no hubo evidencia se dice.

| Rama | Estado | Evidencia principal | Ejemplos peruanos / extranjeros | Relevancia para Coddvisor |
|---|---|---|---|---|
| Desarrollo a medida y outsourcing | Saturada en lo local; crece en exportación | Unas 60 «fábricas»; multinacionales con los contratos grandes; exportaciones de servicios basados en conocimiento ~US$ 1.200 millones [Declarado] ([Andina](https://andina.pe/agencia/noticia-peru-service-summit-impulsa-exportaciones-las-pymes-servicios-956256.aspx)) | Clutch Lima / Softtek, Globant | Ninguna como negocio; compite por talento |
| ERP para la mediana empresa | Saturada y en consolidación | Socios de SAP B1, Business Central, NetSuite y Odoo; Defontana y Softland | Starsoft, Nisira / SAP, Odoo, Defontana | Baja: no competir ahí |
| Software contable para el contador | Saturada | Contasis (22 años, IA desde sep-2026), CONCAR, Starsoft, plan Contador de Siigo ([Ecosistema Startup](https://ecosistemastartup.com/contasis-lanza-darwin-ia-70-menos-tareas-para-contadores/)) | Contasis, CONCAR / Siigo | Alta como canal, no como producto rival |
| Facturación electrónica pura | Saturada, con precio que tiende a cero | SUNAT gratis; Interbank con Efact gratis hasta 100 al mes; facturadores de S/ 25 a 70 | Nubefact, Emito / Efact | Función necesaria, no producto |
| POS de restaurantes | Saturada | Restaurant.pe, Panca, Fudo, Bsale, Siigo POS ([Infomercado](https://infomercado.pe/restaurant-pe-la-plataforma-que-transforma-la-gestion-gastronomica-en-el-peru/); [Capterra](https://www.capterra.es/software/1023879/fudo)) | Restaurant.pe, Panca / Fudo | Baja: pelear de frente cuesta caro |
| Pagos al consumidor | Saturada | Yape con 17 millones de usuarios activos al mes ([Gestión](https://gestion.pe/tu-dinero/yape-alcanza-los-17-millones-de-usuarios-activos-en-que-se-enfocara-ahora-noticia/)); 193 fintech locales estancadas ([DPL News](https://dplnews.com/peru-no-suma-fintech-locales-en-2024/)) | Yape, Plin / Mercado Pago | Riel que conciliar, no negocio propio |
| RR.HH. y planilla para la mediana | En crecimiento | Buk 1.500 empresas y ~200 trabajadores por cliente; GeoVictoria +80% en 2024; Talana de Visma ([Gestión](https://gestion.pe/economia/empresas/la-estrategia-de-buk-elevar-market-share-en-peru-y-expansion-hacia-el-sur-noticia/)) | Ofisis (de Softland), Kuali / Buk, Talana | Baja ahora |
| Planilla para 1 a 25 trabajadores | Desatendida, empieza a llenarse | RunaGO gratis hasta 25 empleados ([Runa](https://runahr.com/pe/recursos/comparativas/alternativas-a-buk-en-peru/)); 368.874 empresas con planilla | — / Runa | Media, en año 2 |
| Cobros, conciliación y tesorería para la mype | **Desatendida** | La infraestructura B2B de cobros (Kashio) apunta a empresas grandes ([Yespress](https://yespress.io/kashio)); ningún ERP regional comunica detracciones ni Yape | Kashio / ninguno para mype | **Muy alta: es el punto de partida** |
| Contable y tributario explicado al dueño | **Desatendida** | La IA contable llega al contador; 76,5% no lleva registros | Contigo (poca evidencia) / — | **Alta** |
| CRM y ventas por WhatsApp en soles | Desatendida | Kommo cobra en dólares por usuario, con mínimo de seis meses según un competidor ([G2](https://www.g2.com/products/kommo/pricing); [SleekFlow](https://sleekflow.io/blog/kommo-comparison.md)) | LeadCenter / Kommo | Media: recordatorio de cobro por WhatsApp |
| POS para la micro sin local o sin red | Desatendida | Bsale solo consulta precios sin conexión; Loyverse no devuelve sin red ([App Store](https://apps.apple.com/app/id6498314695); [Loyverse](https://help.loyverse.com/help/offline-work-of-pos)) | — / Treinta, Wally | Media: foso técnico, ticket bajo |
| IA y automatización | En crecimiento rápido | Gasto en IA de US$ 412 a 497 millones (2024–2025) [Estimación] ([El Peruano](https://elperuano.pe/noticia/300840-mercado-de-inteligencia-artificial-en-peru-creceria-20-anual-hasta-2027)) | YaVendió, Kuali / Primero | Alta como capacidad, no como rama |
| Ciberseguridad | En crecimiento; pyme desatendida | US$ 149,7 a 223,4 millones (2024) según la fuente [Estimación] ([El Peruano](https://elperuano.pe/noticia/278241-sector-financiero-impulsa-el-mercado-de-ciberseguridad-en-el-peru)) | — / Sonda | Requisito propio |
| Nube y DevOps | En crecimiento | US$ 452 millones en 2024, dato de IDC de 2024 [Estimación]; Local Zone de AWS en Lima | — / AWS | Proveedor, no mercado |
| BI y analítica para el dueño | Sin evidencia; probablemente desatendida [Hipótesis] | Solo BI dentro de ERP para medianas (Defontana) | — / Defontana | Media: «plata proyectada» |
| Inventario simple, logística, retail, apps móviles | Sin evidencia suficiente | La búsqueda se cortó antes de estas ramas [No disponible] | Equip (construcción) / Treinta | Inventario simple: alta como función |

Tres conclusiones ordenan el resto del informe. Primera: **el capital no va al SaaS B2B horizontal**; en 2025 fintech y proptech se llevaron 96,8% del capital de riesgo [Inferencia sobre [Gestión](https://gestion.pe/economia/empresas/startups-en-peru-inversion-ia-y-tendencias-hacia-2027-noticia/)]. Segunda: **la siguiente ola para la mype vendrá de arriba**, de los consolidadores (Siigo con Bsale) y de los especialistas de RR.HH. que bajan de segmento con planes gratis (Runa), así que la ventana de entrada es limitada [Hipótesis]. Tercera: la combinación **cobros, caja, inventario e impuestos explicados al dueño, en soles y por WhatsApp**, no la ofrece completa ninguno de los jugadores revisados [Inferencia].

## 5. Mercado SaaS: el peruano que escala es vertical y barato; el horizontal lo ganan chilenos y globales

### Peruanas frente a internacionales

Los SaaS B2B peruanos con tracción visible son verticales, pequeños y salieron temprano del país. Los internacionales que dominan los segmentos horizontales llegaron con capital y venta consultiva. No hay métricas de retención ni de costo de adquisición publicadas por ningún SaaS peruano [No disponible].

| Empresa | Origen | Rama | Escala declarada | Precio visible | Clasificación |
|---|---|---|---|---|---|
| Restaurant.pe | Perú (Piura) | Restaurantes | 1.450 clientes al cierre de 2021, «más de 2.000» y hasta 4.000 según la nota; 9 países; ~60% de ingresos del exterior [Declarado] ([Perú Retail](https://www.peru-retail.com/transformacion-digital-permite-a-restaurantes-vender-hasta-un-40-mas/); [Infomercado](https://infomercado.pe/restaurant-pe-la-plataforma-que-transforma-la-gestion-gastronomica-en-el-peru/)) | S/ 390 a 650 al mes según terceros [Estimación] ([Essence](https://essence.pe/los-10-mejores-software-para-restaurantes-en-peru/)) | SaaS de producto con apoyo local |
| Doctocliq | Perú | Consultorios | 12 a más de 20 países [Declarado] ([Infomercado](https://infomercado.pe/doctocliq-el-software-creado-por-tres-peruanos-ahora-esta-presente-en-12-paises-290922-cch/)) | US$ 0 a 49 al mes ([Pabau](https://pabau.com/es/blog/precios-de-doctocliq/)) | SaaS de producto de autoservicio |
| Fitco | Perú | Gimnasios | ~250 gimnasios en cinco países; −70% de ventas en 2020 [Declarado] ([Forbes Perú](https://forbes.pe/negocios/2021-12-10/fitco-entrena-para-convertirse-en-una-fintech-de-bienestar/)) | No visto | SaaS de producto que gira a pagos |
| Sperant (grupo S10) | Perú | CRM inmobiliario | Clientes en Perú y México [Declarado] | US$ 350 al mes por 5 usuarios ([Appvizer](https://www.appvizer.es/relacion-cliente/software-crm/crm-inmobiliario-sperant)) | SaaS de venta consultiva |
| Kashio | Perú y EE. UU. | Cobros y tesorería B2B | «Crece 300% al año» [Declarado] ([Yespress](https://yespress.io/kashio)) | No visto | Plataforma de integración intensiva |
| Nubefact | Perú | Facturación (PSE y OSE) | No publica clientes | S/ 70 al mes con IGV ([Nubefact](https://www.nubefact.com/precios)) | SaaS de producto y API |
| Buk | Chile | RR.HH. y planilla | 1.500 empresas y 300.000 trabajadores en el Perú (prensa); «más de 600 clientes» (su web) [Declarado, en conflicto] ([Gestión](https://gestion.pe/economia/empresas/la-estrategia-de-buk-elevar-market-share-en-peru-y-expansion-hacia-el-sur-noticia/); [Buk](https://www.buk.pe/blog/por-que-buk-es-el-software-de-rrhh-favorito-de-las-empresas-peruanas)) | Solo con demostración | SaaS de venta consultiva |
| Talana (de Visma) | Chile | RR.HH. | Meta de 200.000 usuarios en el Perú para 2028; operación peruana «en fase de inversión» ([Forbes Perú](https://forbes.pe/negocios/2026-05-13/asi-es-como-la-hr-tech-talana-busca-capitalizar-el-adios-al-excel-para-la-gestion-de-personas-en-peru/)) | No visto | SaaS de venta consultiva |
| GeoVictoria | Chile | Asistencia | ~1.000 clientes, marcaje por WhatsApp ([Descubre](https://www.descubre.vc/noticia/geovictoria-revoluciona-el-marcaje-laboral-en-per-mediante-whatsapp-2026-10-13)) | No visto | SaaS de venta consultiva |
| Fudo | Argentina | Restaurantes | Más de 35.000 negocios en América Latina ([Fudo](https://fu.do/es-pe/)) | US$ 35 a 45 al mes ([Capterra](https://www.capterra.es/software/1023879/fudo)) | SaaS de producto |
| Bsale (de Siigo) | Chile | Retail y POS | 1.500 clientes en sep-2025; meta de US$ 2 millones de ingresos en el Perú en 2026 ([La República](https://larepublica.pe/economia/2025/09/04/bsale-busca-digitalizar-a-2000-pymes-en-peru-y-facturar-us15-millones-en-2025-hnews-136872); [Gestión](https://gestion.pe/economia/empresas/empresa-chilena-de-software-crece-en-peru-y-alista-expansion-internacional-noticia/)) | S/ 189, 233 y 363 al mes ([Bsale](https://www.bsale.com.pe/sheet/faq-bsale)) | SaaS de producto con equipo local |
| Defontana | Chile | ERP | Cifras de clientes contradictorias ([GuíadeSoftware](https://www.guiadesoftware.com/software/defontana)) | A cotización en el Perú | SaaS con implementación aparte |

### SaaS de producto frente a «SaaS de nombre»

La regla usada es simple: es SaaS de producto el que vende un producto estándar multicliente, publica su precio o sus planes, permite el alta sin proyecto y vive poco de servicios a medida [Inferencia]. Con esa regla, **el SaaS peruano de producto es raro y vertical** (Doctocliq, Restaurant.pe, Nubefact), y varios productos que se presentan como nube son, en la práctica, otra cosa: Softland vende su ERP en suscripción, instalación local o alquiler on-premise, señal de un código heredado de escritorio ([Softland Perú](https://softland.com/pe/software-erp-gestion-empresarial/)); la «edición con servicios en la nube» de Starsoft corre sobre SQL Server para «uno a cientos de equipos conectados», lo que sugiere hosting de la misma instalación ([ComparaSoftware](https://www.comparasoftware.com/starsoft-gold-edition)); Defontana cotiza caso por caso y cobra la implementación aparte; Buk y Talana exigen demostración. El patrón confirma una regla útil: **mientras más horizontal y regulado es el producto (planilla, ERP, CRM inmobiliario), más demostración, implementación y soporte local necesita** [Inferencia].

### Monetización y precios: tres escalones

| Escalón | Precio al mes | Ejemplos | Comprador típico |
|---|---|---|---|
| Gratis o casi gratis | S/ 0 a US$ 10 | SUNAT, Interbank con Efact, IzipayYa, RunaGO, Treinta (US$ 9,99) | Informal, NRUS, micro de subsistencia |
| Micro formal | S/ 25 a 200 | Facturadores (S/ 25 a 70), Wally (S/ 49 a 199 más IGV), Siigo (≈S/ 67 a 167 con IGV), Alegra (S/ 49 a 199 en facturación) | Micro en RER o RMT |
| Pequeña con operación | S/ 150 a 400 | Bsale (S/ 189 a 363), Siigo Premium (≈S/ 401), Restaurant.pe (S/ 390 o más) | Comercio con local, restaurante, pequeña formal |
| Mediana | A cotización | Defontana, Softland, Buk, NetSuite, SAP B1 | Empresa con área contable |

El ingreso por cliente ancla las expectativas: Siigo factura en promedio **US$ 7,5 a 8 al mes por cliente** (COP 488.428 millones en 2025 entre 1,3 millones de clientes) [Estimación sobre [Ecosistema Startup](https://ecosistemastartup.com/?p=115848)], y Bsale en el Perú **US$ 63 a 83** [Estimación sobre su meta de US$ 1,5 millones con 1.500 a 2.000 clientes]. Un POS con inventario cobra un orden de magnitud más que el promedio de un grupo dominado por micro. Cobrar en dólares facilita vender en varios países, pero expone a la mype al tipo de cambio; cobrar en soles con comprobante SUNAT es una ventaja local [Hipótesis].

### Adquisición: demo y oficina para la mediana, internet y contador para la micro

Los chilenos de RR.HH. venden con demostración, country manager y oficinas (Buk evalúa abrir en el sur). Los verticales peruanos venden en línea a varios países desde Lima (Fitco vendía a cinco países sin salir) ([Forbes México](https://forbes.com.mx/?p=526773)). Siigo usa el canal contador con un plan propio ([Siigo Perú](https://www.siigo.com/peru/)), Alegra da un usuario gratis al contador y hace marketing de contenidos por país, Defontana usa gremios, cámaras y notas de prensa pagadas ([La República](https://larepublica.pe/nota-de-prensa/2025/12/15/defontana-alista-despliegue-de-soluciones-con-ia-para-duplicar-sus-operaciones-al-2026-870840)), y los bancos ponen software de aliados en su vitrina (BCP con Wally, Interbank con Efact). WhatsApp ya es parte del producto: GeoVictoria marca asistencia, Doctocliq recuerda citas y YaVendió vende por ese canal [Declarado].

### Retención: nadie publica la suya, y el piso estructural es alto

No hay churn publicado por ningún SaaS peruano [No disponible]. Las señales son de fragilidad: Fitco perdió hasta 70% de sus ventas en 2020 ([Forbes Perú](https://forbes.pe/negocios/2021-12-10/fitco-entrena-para-convertirse-en-una-fintech-de-bienestar/)) y existe una tesis sobre cómo elevar la permanencia de clientes de Restaurant.pe ([ALICIA](https://alicia.concytec.gob.pe/vufind/index.php/Record/RULI_27cd2c59ce406b838170c93cae29a020)). Los referentes internacionales ponen el churn mensual del SaaS pyme entre **3% y 7%** [Estimación de agregadores] ([Vitally](https://www.vitally.io/post/saas-churn-benchmarks)), y ChartMogul muestra que **solo 5,3% de los SaaS con ingreso mensual por cliente menor a US$ 10 retiene más de 85% de sus ingresos**, y que los planes anuales mitigan el problema ([ChartMogul](https://chartmogul.com/reports/saas-billing-report/)). En el Perú hay además un piso que ningún producto controla: con unas 62.835 bajas de empresas por trimestre sobre 3,38 millones ([INEI](https://www.gob.pe/institucion/inei/noticias/1443333-inei-mas-de-89-mil-empresas-se-crearon-en-el-peru-en-el-segundo-trimestre-de-2026)) y dos de cada tres mipyme cerrando antes de diez años ([Ganamás](https://revistaganamas.com.pe/dos-de-cada-tres-mipyme-cierran-antes-de-diez-anos-en-el-peru/)), **entre 0,6% y 0,9% de los clientes se perderá cada mes solo porque el negocio cierra** [Inferencia]. Un churn total de 3% a 5% mensual es el rango realista al inicio [Estimación].

### Por qué pocos SaaS peruanos escalan

La evidencia apunta a seis causas [Inferencia sobre fuentes citadas]: un mercado chico (34 millones de habitantes, «el techo llega rápido») ([Ecosistema Startup](https://ecosistemastartup.com/?p=82717)); ingresos casi todos locales (80% en el portafolio de Endeavor) ([Gestión](https://gestion.pe/economia/empresas/startups-en-peru-endeavor-pone-la-mira-en-mineria-agro-y-biodiversidad-noticia/)); informalidad que frena crédito y contratos ([El Comercio, CAF](https://elcomercio.pe/economia/peru/redes-mentalidad-y-tecnologia-la-formula-para-que-tu-startup-conquiste-fondos-de-inversion-peru-business-fest-caf-xerticalai-noticia/)); capital escaso, extranjero y en buena parte deuda; ausencia de compradores locales; y alta mortalidad con poca gestión profesional. **Los que escalaron eligieron un oficio con procesos parecidos en todo el continente, pusieron precios bajos en dólares, abrieron países con operación remota y metieron el cumplimiento local dentro del producto**; los chilenos agregaron capital de crecimiento y equipos comerciales locales.

No se encontró ninguna salida de un SaaS B2B peruano entre 2020 y 2026 [No disponible; la lista de rondas puede no estar completa]. La consolidación la hacen compradores extranjeros con capital privado: Softland compró la peruana Ofisis en 2012 ([The Standard CIO](https://thestandardcio.com/2012/09/28/grupo-softland-adquiere-la-compania-peruana-ofisis)), Siigo compró Kame y Bsale ([Valora Analitik](https://www.valoraanalitik.com/el-software-conteble-siigo-adquiere-a-empresa-chilena-kame/); [Forbes Chile](https://forbes.cl/negocios/2026-10-08/siigo-adquiere-la-firma-chilena-bsale-y-anuncia-inversiones-por-us100-millones-en-latinoamerica/)) y Visma compró Talana ([Forbes Perú](https://forbes.pe/negocios/2026-05-13/asi-es-como-la-hr-tech-talana-busca-capitalizar-el-adios-al-excel-para-la-gestion-de-personas-en-peru/)). La salida realista para un SaaS de gestión peruano es que lo compre un consolidador, no una salida a bolsa; y la base de clientes peruanos suma valor en esas compras [Inferencia].

## 6. Mercado ERP: cinco capas y ninguna pensada para el dueño de la pequeña empresa

### Mapa y clasificación de proveedores

El mapa de esta ronda reúne **47 nombres con fuente**: 11 ERP o suites propias globales o regionales, 12 productos peruanos o verticales, 5 facturadores o PSE y OSE, y **19 implementadores o localizadores** [Inferencia sobre la tabla de la nota de panorama]. Se ordenan en cinco capas:

| Capa | Quiénes (ejemplos con fuente) | Segmento | Modelo | Relevancia para Coddvisor |
|---|---|---|---|---|
| 1. ERP globales por socios | SAP S/4HANA y Business One, Microsoft Business Central y F&O, Oracle NetSuite, Odoo | Grande y mediana; Odoo baja a la pequeña | Licencia o suscripción más implementación por socio y localización de tercero | Odoo, alta; los demás fijan la expectativa de «ERP serio» |
| 2. Suites regionales en la nube | Grupo Siigo (Siigo Nube, Kame, Bsale), Alegra, Defontana, Softland con Ofisis | Micro a mediana | Suscripción; la mediana con implementación | **La competencia directa** |
| 3. Peruanos de la era de escritorio | Starsoft, CONCAR (Real Systems), Contasis, Siscont | Contador y mediana con área contable | Licencia, mantenimiento, leasing | Canal y referencia normativa |
| 4. Verticales peruanos casi estándar | S10 en construcción, Nisira en agro, Restaurant.pe en restaurantes | Su nicho | Licencia por módulo o SaaS | Evitar sus nichos al inicio |
| 5. Facturadores, PSE y OSE, y la emisión gratuita | Nubefact, Facturalo, Emito, eFacturando; SUNAT; Interbank con Efact; Wally con el BCP | Micro y pequeña | S/ 0 a 70 al mes | La puerta de entrada real de la mype; proveedor de Coddvisor |

Tres hechos del mapa pesan en la estrategia. La localización peruana de los ERP globales vive **fuera del núcleo**: en Business Central la venden terceros (LLB, AlfaPeople, COSMO Consult) porque el Perú figura como país «Partner» ([Microsoft Learn](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/compliance/apptest-countries-and-translations)), en NetSuite la vende LatamReady ([LatamReady](https://latamready.qwilr.com/NetSuite-Peru-LatamReady-Features-YHa0xbvQhejP)), y en Odoo es oficial pero cobra cada comprobante con créditos IAP, incluido el reenvío tras un error ([Odoo 19, Perú](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html)). **No se encontró un ERP peruano generalista, nativo de la nube, para micro y pequeña empresa, con escala visible** [Inferencia; puede ser un sesgo de búsqueda, porque la sesión se cortó antes de buscar nuevos entrantes]. Y el grupo Siigo ya junta en el Perú POS de retail, ERP pyme y contabilidad, con capital para comprar más: es el competidor regional que más se parece al alcance de Coddvisor [Inferencia].

### Tamaño: entre US$ 52 y 141 millones al año en software ERP

No hay cifra pública y confiable del mercado ERP peruano: la de Statista está detrás de un muro de pago ([Statista, Perú](https://statista.com/outlook/tmo/software/enterprise-software/enterprise-resource-planning-software/peru)) [No disponible]. Para América Latina, Statista estima **US$ 1.740 millones en 2025** con 3,35% de crecimiento anual hasta 2030 ([Statista](https://www.statista.com/outlook/tmo/software/enterprise-software/enterprise-resource-planning-software/latam)) y Grand View Research **US$ 2.817 millones**, 62% más, con otro método ([Grand View Research](https://www.grandviewresearch.com/horizon/outlook/erp-software-market/latin-america)). Con una participación peruana de 3% a 5%, el mercado ERP peruano de software queda entre **US$ 52 y 141 millones al año**, con un punto medio razonable de US$ 70 a 90 millones, **sin contar implementación**, que en los ERP por socio puede igualar o superar a la licencia [Estimación propia, confianza baja]. El ancla de abajo hacia arriba es pequeña: Bsale proyectaba US$ 1,5 millones con 1.500 a 2.000 clientes peruanos ([La República](https://larepublica.pe/economia/2025/09/04/bsale-busca-digitalizar-a-2000-pymes-en-peru-y-facturar-us15-millones-en-2025-hnews-136872)). Para llegar a US$ 50 millones solo en el segmento mype harían falta unas 100.000 empresas pagando US$ 500 al año, entre 50 y 67 veces la base de Bsale [Inferencia aritmética]. **El mercado relevante para Coddvisor no es «ERP» sino «sistema de gestión para mypes», y casi todo está sin consumir: el competidor es el cuaderno.**

### Digitalización y penetración por tamaño

| Tamaño | Universo | Penetración de software de gestión | Evidencia |
|---|---|---|---|
| Grande | ~16 mil empresas formales [Inferencia sobre PRODUCE] | Alta [Inferencia]; en Chile, 77% de las grandes usaba ERP en 2018 | [Ministerio de Economía de Chile](https://www.economia.gob.cl/wp-content/uploads/2020/07/Informe-de-Resultados-Encuesta-TIC.pdf); casos de SAP |
| Mediana | 5.047 empresas | Media [Inferencia]; mercado de implementadores | Mapa de socios |
| Pequeña formal | 124.704 empresas | Baja [Inferencia]: facturador más contador externo con su propio software | [Infobae, estratos PRODUCE](https://www.infobae.com/peru/2026/01/22/si-eres-microempresario-y-no-pagas-impuestos-asi-sera-el-curso-del-congreso-para-evitar-sanciones-de-sunat-y-sin-cambiar-de-razon-social/) |
| Micro | 2.201.422 formales; 5,5 a 6,1 millones con las informales | Ínfima: **76,5% sin registro de cuentas, 19,8% con apuntes personales y solo 3,7% con libros o sistema contable** (ENAHO 2024) | [ComexPerú](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf) |

La cifra de la ENAHO 2025 es parecida (77,1% sin registros) ([ComexPerú](https://www.comexperu.org.pe/articulo/nuevas-medidas-para-las-mypes-que-retos-quedan-pendientes)). Las empresas que mide la encuesta económica del INEI ya estaban casi todas conectadas en 2017 (94,2% con computadora) ([INEI](https://www.inei.gob.pe/media/MenuRecursivo/publicaciones_digitales/Est/Lib1719/libro.pdf)), pero esa encuesta no representa a la micro. En agroindustria, un artículo académico cita que solo 22% de las pymes implementó un ERP ([LACCEI](https://laccei.org/LEIRD2025-Cartagena/full-papers/Contribution_467_final_a.pdf)) [Dato de segunda mano]. El aparato decide el canal: **90,2% de los usuarios de internet entra por celular y solo 14,0% usa computadora de escritorio** ([INEI](https://www.inei.gob.pe/media/MenuRecursivo/boletines/boletin-tic-iit2026.pdf)). Los productos de escritorio no pueden bajar a la micro sin reescribirse. El cobro, en cambio, ya es digital: los pagos con QR en comercios pasaron de 12,7 a 26,7 millones en un año ([BCRP](https://www.bcrp.gob.pe/docs/sistema-de-pagos/reportes/2025/informe-sistema-de-pagos-y-fintech-2025-1.pdf)) y Yape tiene entre 1,7 y 2,5 millones de negocios afiliados ([El Peruano](https://elperuano.pe/notas-suplemento/articulo/192-billeteras-digitales-herramientas-educativas); [Infobae](https://www.infobae.com/peru/2026/01/22/yape-apuesta-por-bolivia-dara-financiamiento-a-micronegocios-y-busca-expansion-hacia-otros-paises-en-latinoamerica/)), más que todas las mipyme que emiten comprobantes. **La billetera llegó antes que el RUC** [Inferencia].

### Por qué la mype sigue con Excel, cuaderno o sistemas sueltos

No se encontró una encuesta peruana que pregunte directamente por qué no se usa software [No disponible]. La evidencia indirecta apunta a seis causas que se refuerzan entre sí:

| Causa | Evidencia | Etiqueta |
|---|---|---|
| Informalidad sin beneficio visible | 86,8% de las mypes sin RUC; formalizarse «no trae beneficios concretos» ([VOZ.PE](https://voz.pe/social/article/48044)) | Comprobado |
| El NRUS no está obligado a emitir electrónicamente ni a llevar libros | [RS 000048-2026, art. 8.2](https://www.sunat.gob.pe/legislacion/superin/2026/000048-2026.pdf) | Comprobado |
| La contabilidad vive en la oficina del contador, con software de escritorio vendido a contadores | CONCAR «diseñado por contadores» ([La Cámara](https://lacamara.pe/?p=283)); Darwin IA «para estudios contables» | Declarado |
| El precio frente a utilidades muy bajas | Ganancia anual promedio de la mype de comercio: **S/ 10.717**; una suite de S/ 200 al mes es el 22% de esa ganancia y un facturador de S/ 700 al año el 6,5% ([ComexPerú](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf)) | Comprobado; porcentajes por inferencia |
| El aparato es el celular | 90,2% entra a internet por celular | Comprobado |
| El perfil del dueño | 52,4% emprendió por necesidad, 52,2% no tiene local, 73,6% de los negocios de comercio los dirige una mujer, edad promedio ~46 años, mayoría con secundaria | Comprobado |

La conclusión de diseño es que **la ley empuja a emitir (facturador) y a que el contador cumpla (SIRE y PLE), no a que el dueño gestione**. Por eso la mype queda partida en cuatro: facturador para emitir, cuaderno o Excel para la caja y el fiado, WhatsApp para cobrar y el contador con su software para los libros [Inferencia]. Un producto que quiera reemplazar esa fragmentación tiene que dar valor desde el primer uso sin pedir contabilidad (la caja del día y cuánto ganó), funcionar en el celular, costar del orden de un facturador para la micro, no reemplazar al contador sino entregarle el paquete del mes, y ganarse la confianza con estabilidad en lo básico: imprimir, emitir y cuadrar [Hipótesis para validar en campo]. Desconfianza en la nube, miedo a que SUNAT «vea todo» y conectividad fuera de Lima aparecen a menudo en prensa y foros, pero no se encontró evidencia citable [Hipótesis].

### Costos reales de adopción

Los precios públicos solo existen en la base del mercado; desde el ERP de nube intermedio hacia arriba todo es «a cotización» y la implementación se cobra aparte.

| Perfil | Licencia o suscripción al año | Implementación | Mantenimiento y soporte | Capacitación y migración | Etiqueta y fuente |
|---|---|---|---|---|---|
| Micro con facturador y cuaderno | S/ 300 a 840 (S/ 25 a 70 al mes); certificado digital S/ 150 a 400 si no viene incluido | ~0, autoservicio | Incluido | ~0 | Comprobado ([Nubefact](https://www.nubefact.com/precios)); Estimación ([kom.pe](https://kom.pe/factura-boleta-electronica-tienda-online-peru/)) |
| Pequeña con suite regional | US$ 420 a 1.800 sin IGV (Siigo con POS) o ~S/ 2.400 o más (Bsale) | Onboarding incluido [Hipótesis] | Incluido | No publicado | Comprobado ([Siigo](https://www.siigo.com/pe/precios-siigo/); [Bsale](https://www.bsale.com.pe/sheet/precios)) |
| Pequeña o mediana con Odoo y socio | 10 usuarios × US$ 16,40 a 20,40 × 12 = **US$ 1.970 a 2.450** más créditos por comprobante | Proyecto con socio; monto [No disponible] | Del socio | No publicado | Comprobado ([Odoo](https://www.odoo.com/pricing)) |
| Mediana con ERP de nube por socio | A cotización; en Business Central se suma la localización de un tercero | **4 a 6 meses** en NetSuite [Declarado] ([Portal ERP](https://portalerp.com/pe/noticia/latamready-confirma-participacion-en-el-erp-summit-peru-2025)); 6 a 12 meses en S/4HANA | Contrato anual | No publicado | Declarado |
| Vertical de escritorio | Licencias por módulo o usuario | Horas de instalación | Soporte anual de S10 en SUNAT: 4.176, moneda por confirmar ([SUNAT](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf)) | No publicado | Comprobado |

El costo que no aparece en las listas es el tiempo. En la pequeña y la mediana, **el costo dominante es el del socio (meses de proyecto) más la localización peruana**; en la micro, es el tiempo propio de aprender y cargar datos, y el costo de fracasar no es la suscripción perdida sino los datos que se pierden al volver al cuaderno [Inferencia]. Por eso «cero implementación» y «migración asistida desde Excel y desde el facturador anterior» son ventajas de costo, no solo de experiencia. No se obtuvieron tarifas de consultores, montos del SEACE ni estudios locales de fracaso de implementaciones [No disponible]; la predicción de Gartner sobre fracasos de ERP que suele citarse no se verificó y no se usa.

### Factores regulatorios: la ley empuja a emitir; el dinero sigue sin dueño

La regulación empuja con fuerza, pero hacia dos lugares que no son el dueño: la **emisión electrónica**, que se resuelve con un facturador, y los **registros en el SIRE**, que resuelve el contador. El calendario que condiciona al producto es este:

| Fecha | Cambio | Efecto en el producto | Fuente |
|---|---|---|---|
| Desde el 1-jun-2026 | Todo RUC nuevo en RER, RMT o General es emisor electrónico desde el día de su inscripción; quien sale del NRUS, desde el mes siguiente | **El momento de compra del software coincide con la formalización**: unas 140 a 215 mil altas al año fuera del NRUS [Hipótesis sobre 360 mil altas anuales] | [RS 000075-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000075-2026.pdf) |
| 2025–2026 | SIRE obligatorio por fases (no PRICOS desde ene-2025; PRICOS hasta 2.300 UIT desde ene-2026; los mayores desde oct-2026); sin sanción para ago-2026 a ene-2027 si se subsana hasta el 28-feb-2027 | Compras que empiezan por confirmar la propuesta de SUNAT; paquete del contador cuadrado contra el SIRE | [RS 000392-2025](https://www.sunat.gob.pe/legislacion/superin/2025/000392-2025.pdf); [RS 000125-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000125-2026.pdf); [RSNATI 000041-2026](https://www.sunat.gob.pe/legislacion/superAdjunta/rsnati/2026/rsnati-000041-2026.pdf) |
| 1-ene-2027 | Una nota de crédito o débito por comprobante y baja dentro de 7 días (RS 000048-2026, postergada por la RS 000143-2026) | Rehacer los flujos de anulación y corrección | [RS 000143-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000143-2026.pdf) |
| 1-ene-2027 | Regulación del servicio de aceptación de pagos (Circular 0026-2026): liquidación al comercio en un máximo de 48 horas hábiles y cargos detallados | Conciliación de adquirentes más predecible | [Infobae](https://www.infobae.com/peru/2026/10/04/compras-en-la-bodega-con-qr-el-bcr-acaba-de-cambiar-las-reglas-sobre-como-se-procesan-los-pagos/); [El Peruano](https://busquedas.elperuano.pe/dispositivo/NL/2561268-1) |
| 31-dic-2026 y 30-jun-2027 | Estándar QR Perú (Circular 0028-2026): inscripción y adecuación | Un solo QR para todas las billeteras: la pelea pasa a quién concilia | [La Cámara](https://lacamara.pe/bcrp-aprueba-estandar-qr-peru-para-facilitar-pagos-digitales/) |
| 1-abr-2027 | Nuevas designaciones de emisores electrónicos | Más emisores obligados | [RS 000143-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000143-2026.pdf) |
| 1-ene-2028 | Plan Contable General Empresarial 2026 obligatorio | Plan de cuentas con vigencia (ya previsto como dato) | [El Peruano](https://busquedas.elperuano.pe/dispositivo/NL/2550786-1) |
| 2028 | Finanzas abiertas: intercambio de datos según la norma prepublicada por la SBS | Hasta entonces, conciliación con extractos importados | [El Peruano](https://elperuano.pe/noticia/298729-sbs-fija-ruta-regulatoria) |
| Vigente, sin fecha nueva | Detracción (no aplica a S/ 700 o menos; multa de 50% por no depositar), retención de 3% del IGV en comprobantes de más de S/ 700, retención de 8% en honorarios de más de S/ 1.500, bancarización desde S/ 2.000 o US$ 500. SUNAT anunció cambios en setiembre de 2026 que no se encontraron | Corazón del cobro y del pago; **un contador debe confirmar cada valor antes de cargarlo** | [Cartilla de detracciones 2019](https://orientacion.sunat.gob.pe/sites/default/files/inline-files/Cartilla_detracciones.pdf); [SUNAT, Informe 039-2022](https://www.sunat.gob.pe/legislacion/oficios/2022/informe-oficios/i039-2022-7T0000.pdf) |
| Propuestas sin norma | Que los pagos por Yape y Plin valgan como comprobante; reforma del RUS y del RER anunciada por el MEF | Si se aprueban, la emisión pierde valor para el NRUS y el valor se mueve al dinero | [Infobae](https://www.infobae.com/peru/2026/05/18/sunat-busca-que-pagos-por-yape-y-plin-sean-comprobantes-electronicos-billeteras-advierten-retorno-inminente-al-efectivo/); [Infomercado](https://infomercado.pe/mef-alista-cambios-al-rus-y-al-rer-tras-mas-de-30-anos-sin-actualizarse/) |

La guía de remisión electrónica es obligatoria para trasladar mercadería salvo para el RUS, según la documentación de Odoo ([Odoo 19](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html)), y blogs de 2026 dicen que la gracia sin sanciones venció el 31-ago-2026 para el remitente y vence el 28-feb-2027 para el transportista ([Perú Software](https://perusoftware.net.pe/blog/actualizacion-facturacion-electronica-sunat-1-agosto-2026)) [Estimación; confirmar en la norma]. **Ninguno de los productos regionales revisados resuelve en su material público las tres partes del cobro** (abono al banco, detracción en el Banco de la Nación y retención), ni la nueva regla de notas y bajas: son puntos donde un producto peruano de origen tiene ventaja [Inferencia].

## 7. Las seis empresas ERP más competitivas en el Perú: SAP adelante y cinco empatadas detrás

### Cómo se puntuó

La lente es la **competitividad en el mercado peruano en su conjunto**, con la evidencia de esta ronda. Las reglas que impiden que las notas sean arbitrarias son estas:

| Criterio (peso) | Regla |
|---|---|
| Clientes y penetración (20%) | Combina el número de clientes en el Perú (9 a 10: más de 10.000 verificados; 7 a 8: 2.000 a 10.000 declarados; 5 a 6: 500 a 2.000; 3 a 4: menos de 500), el peso en su segmento y la presencia verificable (filial, socios, casos). Sin cifra: NE con rango por indicios |
| Madurez tecnológica (15%) | 8 a 10: SaaS multicliente con API pública; 6 a 7: nube verificada con límites; 4 a 5: cliente-servidor con satélites web; 1 a 3: escritorio |
| Capacidad funcional (15%) | Amplitud de módulos **con localización peruana efectiva** (no la global) |
| Innovación e IA (10%) | IA **disponible en el Perú y en español**; lo anunciado o lo que solo existe en otro país baja la nota |
| UX (10%) | Facilidad de uso en reseñas: 4,5 o más → 8; 4,2 a 4,4 → 7; 3,8 a 4,1 → 6; 3,3 a 3,7 → 5; menos → 3 a 4; ±1 por app con muestra grande y por prueba de autoservicio |
| Escalabilidad e integraciones (10%) | API, webhooks, conectores, grupos multiempresa; sin API, máximo 6 |
| Precio-valor (5%) | Precio publicado y costos ocultos documentados |
| Servicio y soporte (5%) | Nota de atención al cliente: 4,3 o más → 7 a 8; 4,0 a 4,2 → 6; 3,5 a 3,9 → 5; 2,5 a 3,4 → 3 a 4; menos de 2,5 → 2; −1 si la queja es sistemática |
| Reputación y trayectoria (5%) | Años y presencia independiente, corregidos por la experiencia del cliente (reseñas y reclamos), no solo por el respaldo financiero |
| Velocidad de implementación (5%) | Plazos declarados o documentados; autoservicio sube la nota |

### Puntuación

Cada celda es «nota puntual (rango)». NE marca un criterio no evaluable con rango razonado. El total se muestra con dos decimales solo para ordenar: **la segunda cifra no indica precisión**.

| Criterio (peso) | SAP | Alegra | Odoo | Microsoft | Grupo Siigo | Oracle NetSuite |
|---|---|---|---|---|---|---|
| Clientes y penetración (20%) | 8 (7–9) | 5,5 (4,5–7) | 6,5 (5–8) | NE 5 (4–6) | 6,5 (5,5–7,5) | NE 5 (4–6) |
| Madurez y arquitectura (15%) | 8 (7–9) | 8 (7–8) | 6,5 (6–7) | 8 (7–9) | 6,5 (5,5–7,5) | 8 (7–9) |
| Capacidad funcional (15%) | 8 (7–9) | 5,5 (5–6,5) | 7 (6–8) | 6,5 (6–7) | 6,5 (5,5–7) | 6,5 (6–7) |
| Innovación e IA (10%) | 7 (6–8) | 6,5 (5–8) | 6 (5–7) | 6 (5–7) | 5 (4–6) | 5,5 (4–7) |
| UX y diseño (10%) | 5,5 (5–6,5) | 6,5 (6–7) | 6 (5–7) | NE 6 (5–7) | 6,5 (5,5–7,5) | NE 5 (4–6) |
| Escalabilidad e integraciones (10%) | 8,5 (8–9) | 8 (7–8) | 6,5 (5–8) | 8 (7–9) | 6,5 (5,5–7,5) | 7,5 (7–8) |
| Precio-valor (5%) | NE 4 (3–5) | 6 (5–7) | 7,5 (6–9) | NE 5 (4–6) | 6,5 (5,5–7,5) | NE 4 (3–5) |
| Servicio y soporte (5%) | 6,5 (6–7) | 5 (4–6) | 4 (3–5) | NE 5,5 (4–7) | 4,5 (4–5,5) | NE 5 (4–6) |
| Reputación y trayectoria (5%) | 8 (7–9) | 7 (6–7) | 7 (6–8) | 7 (7–8) | 6,5 (6–7,5) | 6 (6–7) |
| Velocidad de implementación (5%) | 5 (4–6) | 8 (7–9) | NE 6,5 (5–8) | NE 6 (5–7) | 7 (6–8) | NE 6 (5–7) |
| **Total ponderado** | **7,28** | **6,53** | **6,43** | **6,35** | **6,28** | **6,03** |
| **Rango** | **6,40–8,20** | **5,60–7,33** | **5,30–7,55** | **5,45–7,30** | **5,33–7,20** | **5,15–6,95** |

Los que siguen, con su total y rango: **S10, 5,63 (4,60–6,65)**; **Starsoft, 5,55 (4,55–6,55)**; **Softland con Ofisis, 5,1 (4,1–6,1)**, casi todo no evaluable; y **Defontana, 5,08 (4,20–6,00)**, con la suite latinoamericana más ancha (funcional 7,5) hundida por soporte 2, reputación 3 y UX 4. Nubox, Bind ERP, Contífico, Laudus y Zoho Books no se puntúan: no tienen presencia verificable en el Perú, y Zoho Books ni siquiera emite comprobantes SUNAT, según un hilo largo sin respuesta oficial en su comunidad ([Zoho Community](https://help.zoho.com/portal/en/community/topic/e-invoicing-facturacion-electronica-in-peru-sunat-authority)).

**Diferencias con las notas de origen.** El grupo Siigo se puntúa como una sola empresa (Siigo Nube, Kame y Bsale), porque desde octubre de 2026 tiene un solo dueño; su reputación baja de 8 a 6,5 porque sus apps de contabilidad tienen notas de 2,4 a 3,6. Odoo baja en soporte de 5,5 a 4 por la evidencia de Gartner y G2. Alegra baja en capacidad funcional (de 6 a 5,5) y en IA (de 8 a 6,5) al aplicar la lente de «localización peruana efectiva»: sus lanzamientos de IA fueron en México, República Dominicana y Costa Rica, sin evidencia de funciones peruanas. SAP baja en UX a 5,5 por las reseñas de Business One.

### Justificación con evidencia

**SAP, 7,28.** Es el único de los globales con **filial y gerente propio para el Perú** ([Forbes Perú](https://forbes.pe/negocios/2025-09-05/ignacio-pascual-fue-nombrado-nuevo-gerente-general-de-sap-para-peru-y-ecuador)) y con casos peruanos grandes y recientes: Buenaventura en S/4HANA Cloud, Minsur, Cementos Pacasmayo en vivo en seis meses con NTT Data, el BCP con Multi-Bank Connectivity y Auna con BTP ([SAP News](https://news.sap.com/latinamerica/2026/04/sap-connect-day-impulsando-la-proxima-generacion-de-negocios/); [SAP News](https://news.sap.com/latinamerica/2025/10/empresas-peruanas-aceleran-adopcion-de-la-ia/)) [Declarado]. Petroperú exige certificado de socio SAP en un servicio de gestión de aplicaciones ([Petroperú](https://convocatorias.petroperu.com.pe/Storage/tbl_contrataciones_futuras/fld_1461_Documentos_del_proceso_file/512-k4Ql5On2Um3Ht5T.pdf)). Su Document Compliance conecta con SUNAT directo o por OSE ([SAP](https://blogs.sap.com/2020/05/21/sap-document-compliance-for-peru-faq-on-ubl-2.1-and-ose/)), pero una nota técnica lista al Perú entre los países sin extractos bancarios MT940 localizados ([SAP KBA](https://userapps.support.sap.com/sap/support/knowledge/en/3547712)). Business One recibe 4,3 en G2 con 540 reseñas y críticas de «poco amigable» y curva de aprendizaje ([G2](https://www.g2.com/products/sap-business-one)). No publica precios en el Perú.

**Alegra, 6,53.** Es **la mejor arquitectura abierta del segmento pyme**: API documentada con OpenAPI, índice `llms.txt` para agentes, webhooks, conectores en Zapier y Make y un servidor MCP oficial ([Alegra Developers](https://developer.alegra.com/reference/ingresos); [PR Newswire](https://www.prnewswire.com/mx/comunicados-de-prensa/alegra-revoluciona-la-gestion-contable-en-mexico-contadores-y-empresarios-ya-pueden-consultar-sus-finanzas-en-tiempo-real-usando-su-ia-favorita-302794164.html)). En el Perú desde 2015, declaró «más de 55 mil empresas registradas», sin año visible ([La Cámara](https://lacamara.pe/?p=3197)); registradas no son pagadoras. Emite CPE y GRE, y su plan Pyme incluye SIRE según un tercero, pero trata la detracción como «una retención más» con porcentaje manual ([Alegra](https://ayuda.alegra.com/per/crea-y-aplica-detracciones)) y cobra el POS y la nómina aparte ([GuíadeSoftware](https://www.guiadesoftware.com/software/alegra)). Su app tiene 4,4 en Google Play con unas 3.560 reseñas ([Google Play](https://play.google.com/store/apps/details?id=co.alegra.app&hl=en_US)), y su soporte (3,3 a 3,8) y sus fallas técnicas (25% de reseñas de una estrella en Trustpilot) son problemas sistemáticos.

**Odoo, 6,43.** Es **el ERP global con más socios para pymes en Lima**: al menos siete con sede local, entre ellos OZ Solutions y Alwa (Gold) e Inti Tec y Ganemo (Silver) ([Odoo](https://www.odoo.com/partners/oz-solutions-s-a-c-4378126)). Su localización peruana es oficial y modular (contabilidad, CPE, RVIE, RCE, PLE, GRE y POS), pero la detracción se configura producto por producto, la documentación no menciona retenciones, percepciones ni cuotas, y **cada comprobante y cada reenvío tras un error consumen un crédito pagado** ([Odoo 19](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html)). Publica precios (US$ 8,95 a 20,40 por usuario al mes), reserva la API externa al plan Custom ([Odoo](https://www.odoo.com/pricing-plan)) y subió ese plan cerca de 20% en Bélgica en setiembre de 2026 ([Brussels Times](https://www.brusselstimes.com/2332306/odoo-announces-e10-billion-valuation-and-a-partial-price-increase)). Su soporte es la queja más frecuente: 2,8 en Gartner ([Gartner](https://www.gartner.com/reviews/market/material-requirements-planning-mrp-software/vendor/odoo)).

**Microsoft, 6,35.** Business Central es un SaaS maduro con extensiones y servidor MCP, pero **el Perú es un país «Partner»**: la localización y la facturación electrónica las venden terceros como LLB y AlfaPeople ([Microsoft Learn](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/compliance/apptest-countries-and-translations); [AppSource](https://appsource.microsoft.com/en-us/product/web-apps/PUBID.llbusinesssolutionsllc1580159119255%7CAID.llb_fe_pe_bc%7CPAPPID.2939b259-52ce-41e6-b27d-69f37ab9a321)). Microsoft localizó el Perú en Finance and Operations en 2025 ([Microsoft Learn](https://learn.microsoft.com/en-us/dynamics365/release-plan/2025wave1/finance-supply-chain/dynamics365-finance/expand-localization-latam-countries-peru)), señal de que ve al país como mercado de empresa mediana y grande. El agente de cuentas por pagar solo está validado en inglés y los agentes se cobran con créditos ([Microsoft Learn](https://learn.microsoft.com/en-us/dynamics365/business-central/payables-agent)). No se encontraron casos de clientes peruanos.

**Grupo Siigo, 6,28.** Es **el competidor con más capital y la combinación más cercana al alcance de Coddvisor**: Siigo Nube Perú con contabilidad, SIRE y libros, y Bsale con POS, inventario, multisede y comercio electrónico ([Siigo Perú](https://www.siigo.com/peru/); [Bsale](https://www.bsale.com.pe/sheet/precios)). Bsale tenía 1.500 clientes peruanos en setiembre de 2025, más del 80% en Lima ([Gestión](https://gestion.pe/economia/empresas/empresa-chilena-de-software-crece-en-peru-y-alista-expansion-internacional-noticia/)). Su debilidad es de ejecución: dos productos con dos suscripciones y sin integración comprobada, ninguna planilla peruana (solo honorarios), una app de contabilidad con 2,4 en App Store Colombia ([App Store](https://apps.apple.com/co/app/siigoapp/id1490432065)), una IA normativa entrenada en normas colombianas ([Siigo](https://www.siigo.com/funcionalidades-ia/)) y quejas de posventa en Bsale.

**Oracle NetSuite, 6,03.** Tecnología madura y personalización sin código, pero **presencia peruana débil y localización de un tercero de Miami** (LatamReady, que cubre PLE, retenciones, facturación electrónica y pagos masivos) ([LatamReady](https://latamready.qwilr.com/NetSuite-Peru-LatamReady-Features-YHa0xbvQhejP)). Un socio declara implementaciones de 4 a 6 meses ([Portal ERP](https://portalerp.com/pe/noticia/latamready-confirma-participacion-en-el-erp-summit-peru-2025)); Entel Digital llegó como implementador en 2025 ([Portal ERP](https://portalerp.com/pe/noticia/entel-digital-expande-a-peru-su-servicio-de-erp-netsuite)). Su IA más nueva se despliega primero en EE. UU. y Canadá ([Versich](https://versich.com/blog/netsuite-suiteworld-2026-recap/)), y las alzas al renovar son una queja sistemática que hasta Gartner documenta ([Gartner](https://www.gartner.com/en/documents/6527602)).

### Liderazgo por tamaño comercial frente a liderazgo por calidad tecnológica

Son dos rankings distintos y conviene no mezclarlos. El tamaño comercial usa el criterio de clientes y penetración; la calidad tecnológica, el promedio ponderado de madurez, IA y escalabilidad (pesos 15, 10 y 10).

| Empresa | Tamaño comercial en el Perú | Calidad tecnológica | Lectura |
|---|---|---|---|
| SAP | 8 | 7,9 | Lidera ambos, pero solo en la gran empresa |
| Starsoft | 7 | 4,3 | Base instalada declarada grande; tecnología de otra época |
| S10 | 7 | 4,4 | Domina su vertical; tecnología Microsoft cliente-servidor |
| Grupo Siigo | 6,5 | 6,1 | Capital y escala regional por encima de su producto peruano |
| Odoo | 6,5 | 6,4 | Equilibrio, con costo de socio |
| Alegra | 5,5 | 7,6 | **Líder técnico de la pyme**, comercialmente modesto en el Perú |
| Microsoft | 5 | 7,4 | Tecnología alta, presencia por socios |
| Oracle NetSuite | 5 | 7,1 | Igual que Microsoft |
| Defontana | 5 | 5,4 | La suite más ancha de los latinoamericanos, con mala experiencia |

**Los rangos se solapan.** Solo SAP queda claramente arriba en su segmento, y aun así su rango inferior (6,40) toca el superior de NetSuite (6,95). Entre Alegra, Odoo, Microsoft y el grupo Siigo la diferencia de puntos medios (0,25) es diez veces menor que su incertidumbre (cerca de 2 puntos de rango), así que el segundo al quinto lugar son un empate. NetSuite comparte rango con S10 y Starsoft. Las tres variables que más moverían el orden son el número de clientes peruanos de pago de Siigo, Alegra y Defontana; la UX medida en pruebas reales; y si el grupo Siigo integra Bsale con Siigo Nube en un plan único en soles [Inferencia].

**La lente de Coddvisor cambia el orden.** Si se mide solo en micro y pequeña empresa, SAP, NetSuite y Microsoft bajan varios puntos en penetración y precio-valor, y la competencia relevante queda en **el grupo Siigo, Alegra y Odoo**, con los facturadores gratuitos, Wally y Treinta como sustitutos por debajo [Inferencia].

## 8. Las seis mejores empresas peruanas con ERP propio: ninguna pasa de 5,6

### Quiénes califican

Se identificaron 18 candidatos de origen peruano con software de gestión propio. Ocho tienen evidencia suficiente para una ficha: Starsoft, S10, Real Systems (CONCAR), Contasis, Nisira, Ofisis, Siscont y Restaurant.pe ([S10](https://www.s10peru.com/historia/); [Brandfetch, Starsoft](https://brandfetch.com/starsoft.com.pe.md)). **Ofisis queda fuera**: es de origen peruano pero pertenece al Grupo Softland desde 2012 ([The Standard CIO](https://thestandardcio.com/2012/09/28/grupo-softland-adquiere-la-compania-peruana-ofisis)). Siscont no tiene evidencia suficiente para puntuar. Ninguna verificación de origen se hizo todavía con la consulta RUC de SUNAT. Dos de los seis no son ERP en sentido estricto: **Contasis es software contable** y **Restaurant.pe es un sistema vertical para restaurantes**. Si el ranking se limita a ERP, los lugares quinto y sexto quedan vacantes, porque los ERP peruanos nuevos (Spring ERP de Royal Systems, que declara más de 400 empresas; KELUA, Quipu, Skynet, iSiore GO, GATO ERP, ganador de StartUp Perú 11G, y Pymetech) no tienen evidencia de escala ni para rangos útiles ([Clutch, Royal Systems](https://clutch.co/profile/royal-systems-sac-0); [La Cámara, GATO ERP](https://lacamara.pe/gato-erp-es-elegido-como-uno-de-los-ganadores-del-concurso-startup-peru-11g-2/); [KELUA](https://kelua.app/erp-en-la-nube-peru)).

### Puntuación

| Criterio (peso) | S10 | Starsoft | Restaurant.pe | Nisira | Contasis | Real Systems (CONCAR) |
|---|---|---|---|---|---|---|
| Clientes y penetración (20%) | 7 (6–8) | 7 (6–8) | 6 (5–7) | NE 6 (5–7) | NE 5,5 (4–7) | NE 6,5 (5–8) |
| Madurez y arquitectura (15%) | 5 (4–6) | 4 (3–5) | 7 (6–8) | 5 (4–6) | 4 (3–5) | 4 (3–5) |
| Capacidad funcional (15%) | 7 (6–8) | 7,5 (7–8) | 5,5 (5–6) | 7,5 (7–8) | 5 (4–6) | 6,5 (6–7) |
| Innovación e IA (10%) | NE 3 (2–4) | 4 (3–5) | NE 2 (1–3) | NE 2 (1–3) | 7 (6–8) | NE 2 (1–3) |
| UX y diseño (10%) | NE 4 (3–5) | NE 4 (3–5) | NE 4,5 (3–6) | NE 4 (3–5) | NE 4 (3–5) | NE 4 (3–5) |
| Escalabilidad e integraciones (10%) | 5 (4–6) | NE 5 (4–6) | 6 (5–7) | 5 (4–6) | NE 4 (3–5) | NE 4 (3–5) |
| Precio-valor (5%) | NE 5,5 (4–7) | NE 5,5 (4–7) | NE 5,5 (4–7) | NE 5,5 (4–7) | NE 5,5 (4–7) | NE 5,5 (4–7) |
| Servicio y soporte (5%) | NE 6 (5–7) | NE 5,5 (4–7) | NE 4,5 (3–6) | NE 5,5 (4–7) | NE 5,5 (4–7) | NE 6 (5–7) |
| Reputación y trayectoria (5%) | 8,5 (8–9) | 7 (6–8) | 4 (3–5) | 7 (6–8) | 6 (5–7) | 7,5 (7–8) |
| Velocidad de implementación (5%) | NE 4,5 (3–6) | NE 4,5 (3–6) | 9 (8–10) | NE 4,5 (3–6) | NE 5,5 (4–7) | NE 4,5 (3–6) |
| **Total ponderado** | **5,63** | **5,55** | **5,48** | **5,30** | **5,08** | **5,05** |
| **Rango** | **4,60–6,65** | **4,55–6,55** | **4,45–6,50** | **4,30–6,30** | **3,90–6,25** | **4,00–6,10** |

La diferencia entre el primero y el sexto (0,58 puntos) es menor que la incertidumbre de cada uno (unos 2 puntos): **no hay ganador claro**. Lo que sí es claro es el nivel: **el mejor peruano (5,63) queda por debajo del sexto global (6,03)**, y ninguno supera 7 ni en su límite alto, sobre todo por madurez tecnológica, IA, UX e integraciones. Restaurant.pe baja frente a la nota de origen (de 5,63 a 5,48) porque la evidencia de voz del cliente le resta en reputación (Trustpilot 2,9, con quejas de impresión) y soporte.

### Justificación con evidencia

**S10, 5,63.** Fundada en 1986, domina el software de costos y presupuestos para construcción: declara **más de 2.000 clientes de su ERP y 11.600 licencias** en el Perú y la región, y un 95% de participación en su nicho que nadie verificó ([S10](https://www.s10peru.com/contabilidad/); [S10](https://www.s10peru.com/nuestro-grupo/)) [Declarado]. SUNAT compra y renueva sus licencias, y en 2023 concluyó que «cumple con las necesidades del área usuaria» ([SUNAT](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf)). Es PSE acreditado ([S10](https://www.s10peru.com/facturacion-electronica/)) y dueña de Sperant. Desarrolla sobre tecnología Microsoft desde 1997 ([S10](https://www.s10peru.com/historia/)); sus páginas dan antigüedades distintas (23, 25 y 26 años), señal de poca inversión en presencia web.

**Starsoft, 5,55.** Desde 1998 en San Miguel (Lima), declara **«más de 6.000 usuarios en más de 3.000 empresas»** ([LinkedIn](https://pe.linkedin.com/company/starsoft-peru)) y se llama a sí misma «el ERP #1 del Perú» sin verificación. Es la suite peruana con más cobertura documentada: 13 módulos, PLE, retenciones y percepciones en su facturador Factron, planilla con PLAME y T-Registro, activo fijo, costos, importaciones y un gestor del SIRE con IA ([Starsoft](https://www.starsoft.com.pe/productos.php); [Runa](https://runahr.com/pe/recursos/salario/software-de-planilla-en-peru/)) [Declarado]. Corre sobre SQL Server «de uno a cientos de equipos conectados» ([ComparaSoftware](https://www.comparasoftware.com/starsoft-gold-edition)): cliente-servidor, no SaaS multicliente.

**Restaurant.pe, 5,48.** Es el SaaS peruano más cercano a un producto escalable: nació en Piura en 2016, cerró 2021 con 1.450 clientes, opera en nueve países y dice que un restaurante empieza a usarlo **dos horas después de contratar** ([Perú Retail](https://www.peru-retail.com/transformacion-digital-permite-a-restaurantes-vender-hasta-un-40-mas/); [Infomercado](https://infomercado.pe/restaurante-pe-el-software-que-revoluciono-la-gestion-del-mundo-gastronomico/)) [Declarado]. No tiene contabilidad ni planilla documentadas, y su TrustScore de 2,9 viene de unas pocas reseñas con quejas por tickets ilegibles ([Trustpilot](https://au.trustpilot.com/review/restaurant.pe)).

**Nisira, 5,30.** Fundada alrededor de 1998, con oficinas en Lima y Trujillo, es fuerte en agroexportación desde 2010 y declara versiones para agro, avícola, automotriz, industrial, construcción, comercio y transporte, con MRP, capital humano, portal B2B de proveedores y apps ([Agraria](https://agraria.pe/noticias/software-de-gestion-un-paso-mas-al-desarrollo-sostenible-889); [Nisira](https://www.nisira.com.pe/nisira-erp.html)). No publica clientes ni precios; figura en el padrón de PSE de SUNAT ([SUNAT](https://www.sunat.gob.pe/orientacion/padrones/pse/ProveedoresServiciosElectronicos-PSE.pdf)).

**Contasis, 5,08.** Veintidós años vendiendo a contadores y estudios contables. Sube solo por IA: en setiembre de 2026 lanzó **Darwin IA**, que cruza XML y PDF contra el SIRE, con tarifa fija y sin costo por consumo, y que funciona «dentro del software del cliente y no en una nube pública» ([Ecosistema Startup](https://ecosistemastartup.com/contasis-lanza-darwin-ia-70-menos-tareas-para-contadores/)) [Declarado; el 70% de tareas ahorradas es proyección propia]. Alerta de higiene digital: la única página de su dominio que devolvió el buscador mostraba spam de apuestas ([contasis.net](https://contasis.net/software-contable/)) [Comprobado, observación en el índice].

**Real Systems (CONCAR), 5,05.** Más de 31 años y «el software contable líder en el Perú» según contenido gremial ([La Cámara](https://lacamara.pe/?p=283)); su arraigo se ve en los cursos básicos y avanzados y en tesis universitarias. En 2025 presentó un **leasing de software** que incluye infraestructura, señal de instalación local ([Portal ERP](https://portalerp.com/pe/noticia/real-systems-presentara-su-modelo-leasing-de-software-en-el-erp-summit-peru)). La nube aparece como satélite (FACWEB), no como reescritura del núcleo.

### Lo que el ranking peruano enseña

Las debilidades comunes son estructurales [Inferencia]: herencia cliente-servidor sobre Microsoft y SQL Server; nube como satélite y no como núcleo; diseño, canal y capacitación para el contador; **ningún precio publicado**; **ninguna API pública encontrada**; afirmaciones de liderazgo sin verificar y presencia web descuidada. Ninguna de las históricas se posiciona para el dueño de una micro sin contador, y ninguna documenta detracciones en su material público. Su foso es la **profundidad normativa** (PLE, SIRE, PLAME) y el **vínculo con el contador**, ambos copiables: la norma es pública y cambia para todos. El riesgo competitivo peruano real para Coddvisor no viene de ellas, que tienen arquitectura y canal difíciles de reconvertir, sino de compradores regionales que adquieren peruanos (el patrón Softland y Ofisis) y de nuevos SaaS locales pequeños.

## 9. Fichas de los competidores del ranking

Cada ficha separa los problemas **sistemáticos** (dos o más fuentes independientes, o tres o más reseñas de una fuente grande, entre 2024 y 2026) de los **aislados** (una sola reseña). Las capturas de producto no se incrustan; cuando existen, se enlaza la ficha de la tienda de apps.

### SAP (S/4HANA y Business One)

| Aspecto | Evidencia |
|---|---|
| Perfil | Fundada en 1972; filial en Lima con gerente para Perú y Ecuador desde sep-2025; gerencia local continua desde ~2014 [Inferencia] |
| Producto y tecnología | S/4HANA Cloud con versión de país Perú (dato de 2023) y núcleo limpio; Business One por socios, on-premise o nube alojada por terceros |
| Módulos | Suite completa global; tesorería bancaria (Multi-Bank Connectivity en el BCP); en B1, verticales de socios (minería, restaurantes, clubes) ([SAP](https://www.sap.com/partners/profile/xplora-group)) |
| SUNAT y contexto peruano | Document Compliance con SUNAT directo u OSE; extractos MT940 no localizados; en B1 la emisión es un complemento de socio (GuruSoft, XPLORA); sin evidencia de SIRE, detracciones ni PLAME en esta ronda |
| UX/UI | No evaluable de primera mano; B1 con facilidad de uso 3,9 en Capterra (344 reseñas) ([Capterra](https://www.capterra.com/p/153505/SAP-Business-One/)) |
| Estrategia comercial | Venta directa en la gran empresa y por socios (Seidor, Exxis, XPLORA, NTT Data); oferta «Grow with SAP» para medianas |
| Sistemático | Complejidad y curva de aprendizaje en B1 («poco amigable» en 5 reseñas de G2) |
| Aislado | Costo como lo que menos gusta (una reseña) |
| Debilidad para Coddvisor | No baja a la micro; su IA (Joule) no está confirmada en B1 ni en español peruano ([SAP](https://news.sap.com/2026/04/sap-business-ai-release-highlights-q1-2026/)) |

### Alegra

| Aspecto | Evidencia |
|---|---|
| Perfil | Colombiana, fundada en 2012; financiada con crowdfunding y luego Serie A (US$ 22,11 millones en total según CB Insights) ([CB Insights](https://www.cbinsights.com/company/alegra/financials)); 2,1 millones de usuarios registrados en la región [Declarado] ([Ecosistema Startup](https://ecosistemastartup.com/?p=80506)) |
| Producto y tecnología | Nube multipaís; API con OpenAPI, webhooks, MCP; app móvil |
| Módulos | Facturación, contabilidad, inventario, GRE; POS y nómina aparte |
| SUNAT y contexto peruano | CPE con «operador OSE autorizado» (ambiguo si es propio); SIRE en plan Pyme según un tercero; detracción manual |
| UX/UI | Facilidad de uso 3,8 a 4,0; app 4,4 en Google Play (capturas en la [ficha de la tienda](https://play.google.com/store/apps/details?id=co.alegra.app&hl=en_US)); prueba de 15 días sin datos bancarios |
| Estrategia comercial | Autoservicio, contenido por país, usuario gratis para el contador; precios en soles con topes de comprobantes (150, 300, 1.500) ([Alegra](https://alegra.com/peru/contabilidad/precios/)) |
| Sistemático | Soporte irregular; fallas que impiden facturar tras actualizaciones (2026) |
| Aislado | Sincronización con Shopify que deja el inventario en cero |
| Debilidad para Coddvisor | La detracción, la caja multimedio y la IA no están pensadas para el Perú; su «ilimitado» choca con sus topes |

### Odoo

| Aspecto | Evidencia |
|---|---|
| Perfil | Belga; ingresos de unos €620 millones en 2025, 170.000 clientes y valoración de €10.000 millones [Declarado] ([Brussels Times](https://www.brusselstimes.com/2332306/odoo-announces-e10-billion-valuation-and-a-partial-price-increase)) |
| Producto y tecnología | Monolito en Python, código abierto en su base; módulos que se extienden por herencia y atan la versión |
| Módulos | Suite completa (contabilidad, ventas, compras, inventario, POS, MRP, RR.HH., sitio web) |
| SUNAT y contexto peruano | Localización oficial; CPE vía Digiflow con créditos IAP o vía OdooFact con Nubefact ([Odoo Apps](https://apps.odoo.com/apps/modules/19.0/l10n_pe_edi_odoofact)); configuración técnica que una micro no haría sola |
| UX/UI | Capterra 4,2 con ~1.335 reseñas; elogio de facilidad y modularidad |
| Estrategia comercial | Precio público por usuario; venta por socios; crecimiento histórico «sin ventas salientes» ([FrenchWeb](https://www.frenchweb.fr/le-modele-anti-startup-odoo-20-ans-de-croissance-a-50-sans-outbound-sans-dette-sans-exit/453677)) |
| Sistemático | Soporte (Gartner 2,8); implementación compleja y dependencia del socio; costo que crece con la personalización |
| Aislado | Un socio creó la base del cliente en su propia cuenta (propiedad de los datos) ([Capterra](https://www.capterra.com/p/135618/Odoo/reviews/?rating=2)) |
| Debilidad para Coddvisor | Cobro por documento y por reintento; API solo en el plan alto; el socio decide la calidad |

### Microsoft (Business Central y Finance and Operations)

| Aspecto | Evidencia |
|---|---|
| Perfil | Fabricante global; en el Perú vende por socios (COEM, IT Protector, ALWA y otros) |
| Producto y tecnología | SaaS en Azure, extensiones AL, servidor MCP en disponibilidad general desde 2026 ([Microsoft Learn](https://learn.microsoft.com/en-us/dynamics365/release-plan/2026wave1/smb/dynamics365-business-central/planned-features)) |
| Módulos | Suite completa global |
| SUNAT y contexto peruano | Business Central: localización y CPE de terceros (LLB, AlfaPeople con Gosocket, COSMO Consult); F&O: localización del fabricante desde 2025, con fechas en conflicto |
| UX/UI | G2 4,0 con 902 calificaciones; «interfaz amigable» ([G2](https://www.g2.com/compare/microsoft-microsoft-dynamics-365-business-central-vs-netsuite)) |
| Estrategia comercial | Socios y marketplace; agentes cobrados con créditos |
| Sistemático | Sin evidencia peruana |
| Aislado | Un artículo de sep-2026 todavía explica a usuarios de Business Central el modelo SUNAT de CPE, PSE y OSE ([erpsoftwareblog](https://erpsoftwareblog.com/2026/09/business-central-peru-understanding-sunats-cpe-pse-and-ose-model/)) |
| Debilidad para Coddvisor | Cobertura fiscal que cambia según el socio; agentes en inglés |

### Grupo Siigo (Siigo Nube Perú, Kame y Bsale)

| Aspecto | Evidencia |
|---|---|
| Perfil | Colombiana, respaldada por Accel-KKR desde 2017; compró Aspel, Kame y Bsale; 1,3 millones de clientes, más de 4.500 colaboradores y seis países; ingresos de COP 488.428 millones en 2025 (+26%) [Comprobado vía prensa] ([Halcones y Palomas](https://halconesypalomas.com/2026/10/01/siigo-adquirio-la-chilena-bsale-suma-software-de-ventas-a-soluciones-de-contabilidad-y-anuncia-us100-millones-para-crecer-en-latinoamerica/)) |
| Producto y tecnología | Siigo Nube (contabilidad y facturación) y Bsale (POS y comercio, 100% en línea, API REST en docs.bsale.dev ([Bsale Docs](https://docs.bsale.dev/pedidos-web))) |
| Módulos | Facturación, contabilidad, SIRE y libros (plan Contador), POS, inventario, multisede, comercio electrónico; sin planilla peruana |
| SUNAT y contexto peruano | CPE y SIRE; Yape es una forma de pago que se crea a mano en Bsale ([Bsale](https://www.bsale.com.pe/article/por-que-tener-yape-empresa-en-tu-negocio)); el flujo de caja solo en planes altos |
| UX/UI | Bsale App 4,8 en Chile y 4,9 en el Perú (capturas en la [ficha](https://apps.apple.com/pe/app/bsale-app/id6498314695?uo=2)); SiigoApp 3,1 a 3,6 en Google Play; demo interactiva sin cuenta ([Siigo](https://www.siigo.com/prueba-gratis)) |
| Estrategia comercial | Canal contador («el Netflix de los contadores» ([Semana](https://www.semana.com/economia/empresas/articulo/siigo-el-netflix-de-los-contadores-que-ya-tiene-13-millones-de-clientes/202600/))); precios de Siigo en dólares; Bsale en soles con sucursal extra de S/ 141 |
| Sistemático | Soporte con demoras en picos tributarios (Siigo); posventa y chat de soporte eliminado (Bsale) |
| Aislado | «Para hacer una factura debe tener un portátil a la mano» (SiigoApp) |
| Debilidad para Coddvisor | Integración post-compra pendiente; IA colombiana; venta sin red inexistente; detracciones no comunicadas. **Señales a vigilar cada trimestre:** plan único Bsale + Siigo en soles, planilla peruana, IA con normativa peruana |

### Oracle NetSuite

| Aspecto | Evidencia |
|---|---|
| Perfil | Fabricante global; en el Perú por socios (Nufocus, LatamReady, Entel Digital, Bring IT) |
| Producto y tecnología | SaaS con personalización por metadatos (SuiteCloud) y conector de IA usado por más de 13.000 clientes [Declarado] ([IT Brief](https://itbrief.com.au/story/oracle-netsuite-rolls-out-netsuite-next-in-north-america)) |
| Módulos | Suite completa global |
| SUNAT y contexto peruano | Ayuda nativa de IGV ([Oracle](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_N1949362.html)); localización completa de LatamReady |
| UX/UI | G2 4,1 con ~4.856 reseñas; curva empinada |
| Estrategia comercial | Socios; implementaciones de meses |
| Sistemático | Alzas de precio al renovar ([Comunidad Oracle](https://community.oracle.com/netsuite/english/discussion/4215608/time-to-renew-my-netsuite-contract-wait-what-100-price-increase)); complejidad |
| Aislado | Contratos difíciles para empresas pequeñas (una reseña en Gartner, mar-2026) |
| Debilidad para Coddvisor | Fuera del alcance de la pequeña empresa por precio y plazo |

### S10

| Aspecto | Evidencia |
|---|---|
| Perfil | Peruana, 1986; grupo con la revista *Costos* y Sperant |
| Producto y tecnología | Tecnología Microsoft; licencias por módulo; PSE propio |
| Módulos | Costos y presupuestos, ERP (nóminas, administrativo, facturación, contabilidad), logística |
| SUNAT y contexto peruano | PSE acreditado; nóminas; detracciones y GRE no verificadas |
| UX/UI | No evaluable; existen cursos de terceros para aprender a usarlo |
| Estrategia comercial | Licencias; revista propia; presencia en compras públicas |
| Sistemático / aislado | Sin reseñas independientes; un estudio académico encontró correlación débil entre el uso de su módulo logístico y el proceso ([UCV](https://cris.ucv.edu.pe/es/publications/m%C3%B3dulo-log%C3%ADstico-del-sistema-s10-erp-y-el-proceso-log%C3%ADstico-un-es/)) |
| Debilidad para Coddvisor | No compite en la pequeña empresa generalista; evitar la construcción como rubro inicial |

### Starsoft

| Aspecto | Evidencia |
|---|---|
| Perfil | Peruana, 1998, San Miguel (Lima); 11 a 50 o más de 51 empleados según la fuente |
| Producto y tecnología | Gold Edition y PYMES sobre SQL Server; app de rendición de gastos y portales web; declara ISO/IEC 27001 |
| Módulos | 13 módulos: contabilidad, tesorería, compras, ventas, inventario, planilla, activo fijo, costos, importaciones |
| SUNAT y contexto peruano | PLE, Factron (facturas, retenciones y percepciones), PLAME, T-Registro, SIRE con IA |
| UX/UI | No evaluable; orientada al usuario contable |
| Estrategia comercial | Sin precios públicos; venta directa a pyme y mediana |
| Sistemático / aislado | Sin reseñas independientes |
| Debilidad para Coddvisor | Escritorio, sin API, sin precio, para el contador: no llega al dueño desde el celular |

### Restaurant.pe

| Aspecto | Evidencia |
|---|---|
| Perfil | Piura, 2016; nueve países; ~60% de ingresos del exterior [Declarado] |
| Producto y tecnología | SaaS: POS en la nube, inventario, recetas, delivery, carta QR, facturación electrónica |
| Módulos | Operación del restaurante; sin contabilidad ni planilla documentadas |
| SUNAT y contexto peruano | CPE incluido |
| UX/UI | Puesta en marcha en dos horas [Declarado] |
| Estrategia comercial | Suscripción de S/ 390 a 650 según terceros; expansión remota |
| Sistemático | Retención como problema reconocido (tesis) |
| Aislado | Tickets ilegibles e impresión defectuosa (Trustpilot) |
| Debilidad para Coddvisor | Vertical cerrado; no competir en restaurantes al inicio |

### Nisira

| Aspecto | Evidencia |
|---|---|
| Perfil | Peruana, ~1998, Lima y Trujillo |
| Producto y tecnología | ERP con apps móviles, e-Doc y portal B2B |
| Módulos | Agro, MRP, capital humano, versiones por industria |
| SUNAT y contexto peruano | En el padrón PSE; el resto no verificado |
| UX/UI | No evaluable; un testimonio elogia la facilidad para el área de TI, no para el usuario |
| Estrategia comercial | Recomendación entre fundos vecinos (tesis de 2019, URL por confirmar) |
| Sistemático / aislado | Sin reseñas |
| Debilidad para Coddvisor | Vertical agro con implementación; no compite en la micro |

### Contasis

| Aspecto | Evidencia |
|---|---|
| Perfil | Peruana, ~2004, grupo familiar; 11 a 50 empleados (estimación de ZoomInfo) |
| Producto y tecnología | Software contable instalado; Darwin IA local |
| Módulos | Contabilidad y SIRE |
| SUNAT y contexto peruano | Cruce con el SIRE |
| UX/UI | No evaluable; una tesis de 2022 lo considera confiable ([UPN](https://repositorio.upn.edu.pe/bitstream/handle/11537/36794/Vigo%20Quito%20Nancy%20Lizeth.pdf?sequence=1)) |
| Estrategia comercial | Estudios contables; IA con tarifa fija |
| Sistemático / aislado | Alerta de dominio con spam (observación) |
| Debilidad para Coddvisor | Herramienta del contador: socio potencial de integración, no rival directo |

### Real Systems (CONCAR)

| Aspecto | Evidencia |
|---|---|
| Perfil | Peruana, ~1994, «diseñado por contadores peruanos» |
| Producto y tecnología | CONCAR CB y SQL; FACWEB en la nube; ERP de RR.HH.; e-RSTaller |
| Módulos | Contabilidad, administración, logística, RR.HH., mantenimiento |
| SUNAT y contexto peruano | Actualización normativa declarada |
| UX/UI | Cursos básicos y avanzados ([Real Systems](https://realsystems.com.pe/wp-content/uploads/2021/07/1.TEMARIO-CONCAR-CB-BASICO.pdf)): curva alta |
| Estrategia comercial | Gremio (CCL), eventos, leasing |
| Sistemático / aislado | Una sola valoración en ComparaSoftware |
| Debilidad para Coddvisor | Igual que Contasis: el contador que lo usa es el canal a ganar |

## 10. Matriz comparativa de funcionalidades: la fila vacía de todos es la detracción

La matriz resume lo **declarado o documentado** en las fuentes de esta ronda; no es el resultado de probar los productos. Un «?» significa que no se encontró evidencia, no que la función falte. En los ERP globales, la suite es completa en el mundo, pero en el Perú su alcance efectivo se corta en lo que el socio localizó.

Leyenda: **S** sí; **P** parcial; **A** aparte, con costo extra; **Soc** solo por socio o tercero; **N** no; **?** no verificado. En la columna de Coddvisor: **1A** entra en el primer alcance vigente; **Después** está decidido en la arquitectura pero fuera del primer alcance; **Fuera** está excluido del primer alcance.

| Función | SAP | Microsoft | NetSuite | Odoo | Alegra | Grupo Siigo | Defontana | Starsoft | S10 | Nisira | Restaurant.pe | Coddvisor |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Finanzas (lo que le deben, lo que debe, reportes) | S | S | S | S | S | S | S | S | S | S | P | 1A |
| Contabilidad y libros electrónicos | S | S | Soc | S | S | S (plan Contador) | S | S (PLE) | S | S | ? | P (contabilidad oculta; libros después) |
| Tesorería y conciliación bancaria | S | S | P | S | ? | P (planes altos) | S | S | S | ? | P (caja) | 1A (extractos importados) |
| Detracción, retención y percepción en cobros y pagos | ? | Soc | Soc | P (detracción por producto) | P (manual) | ? | ? | P (retenciones y percepciones) | ? | ? | ? | **1A (núcleo)** |
| Ventas y cotizaciones | S | S | S | S | S | S | S | S | S | S | S | 1A |
| Compras | S | S | S | S | S | ? | S | S | P | S | ? | 1A (bandeja por foto o archivo) |
| Inventarios | S | S | S | S | S | S | S | S | S | S | S | 1A (un local) |
| Facturación electrónica SUNAT | S (S/4); Soc (B1) | Soc (BC); S (F&O) | Soc | S (con créditos) | S | S | S | S | S (PSE propio) | S | S | 1A (PSE u OSE de terceros) |
| POS | Soc | ? | ? | S | A | S (Bsale) | S | ? | N | N | S | P (venta rápida y caja del día) |
| Venta sin conexión | ? | ? | ? | ? | ? | N (solo precios) | ? | ? | ? | ? | ? | Después (contrato ya decidido) |
| CRM | S | S | S | S | ? | ? | S (2026) | ? | S (Sperant) | ? | ? | Fuera |
| RR.HH. | S | S | ? | S | A | N | S (vía Zenda) | S | S | S | N | Fuera |
| Planilla peruana (PLAME, T-Registro) | ? | ? | ? | ? | ? | N (solo honorarios) | ? | S | S | P | N | Fuera |
| Logística y guía de remisión electrónica | ? | ? | ? | S | S | ? | ? | ? | P | ? | P (delivery) | Por decidir |
| Producción | S | S | S | S | N | ? | S | S (costos) | S | S | P (recetas) | Fuera |
| BI y analítica | S | S | S | S | P | P | S (con IA) | ? | ? | ? | P | P (plata proyectada a 7 y 30 días) |
| Multisede | S | S | S | S | S | S (S/ 141 por sucursal) | S | ? | ? | ? | ? | Después |
| Automatización sin código | S | S | S | A (solo plan Custom) | P (webhooks, Zapier) | P | P | ? | ? | ? | ? | P (propuestas con motivo y reglas) |
| IA disponible en el Perú y en español | P (Joule en S/4) | P (agentes en inglés) | P (EE. UU. y Canadá primero) | P | P (sin funciones peruanas) | P (normas colombianas) | P (declarada) | P (SIRE con IA) | ? | ? | ? | P (lectura de comprobantes; asistente libre fuera) |
| Acceso propio para el contador | ? | ? | ? | ? | S (gratis) | S (plan Contador) | ? | ? | ? | ? | ? | 1A (con paquete del mes) |
| API pública documentada | S | S | S | A (solo Custom) | S (OpenAPI, webhooks, MCP) | P (Bsale) | ? | N | N | N | ? | Después (decidida) |

Fuentes: secciones 6 a 9 y [Odoo 19, Perú](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html), [Alegra, detracciones](https://ayuda.alegra.com/per/crea-y-aplica-detracciones), [Siigo Perú](https://www.siigo.com/peru/), [Bsale, planes](https://www.bsale.com.pe/product/bsale-plan-full), [GuíadeSoftware, Defontana](https://www.guiadesoftware.com/software/defontana), [Starsoft](https://www.starsoft.com.pe/productos.php), [S10](https://www.s10peru.com/nuestro-grupo/), [Nisira](https://www.nisira.com.pe/nisira-erp.html), [Infomercado, Restaurant.pe](https://infomercado.pe/restaurante-pe-el-software-que-revoluciono-la-gestion-del-mundo-gastronomico/), [LatamReady](https://latamready.qwilr.com/NetSuite-Peru-LatamReady-Features-YHa0xbvQhejP) y [primer alcance de Coddvisor](../bases/07-primer-alcance.md).

Cuatro lecturas salen de la matriz [Inferencia]. **La fila de detracción, retención y percepción está vacía o parcial en todos**: es la única función tributaria que vive en el dinero y no en el comprobante, y ningún competidor la vende al dueño. **La venta sin conexión no tiene dueño** entre los regionales. **La IA disponible en español peruano es parcial en todos**: o está en otro idioma, o en otro país, o pensada para el contador. Y **la columna de Coddvisor es angosta a propósito**: no tiene POS completo, planilla, RR.HH., CRM, producción ni multisede. Para el segmento recomendado (pequeña formal que vende a empresas) esas ausencias no impiden vender; para una bodega con varias cajas o una empresa con planilla grande, sí.

## 11. Matriz comparativa de precios: lo barato es emitir; lo caro es el socio, el contador y la comisión

### Precios publicados y costos que no están en la lista

| Proveedor | Precio publicado | Límites y extras | Costos adicionales u ocultos | Fuente |
|---|---|---|---|---|
| SUNAT (SEE-SOL, App Emprender, SFS) | S/ 0 | Topes no oficiales (blogs: ~20 comprobantes al mes en SOL) | El tiempo del dueño; no gestiona nada después de emitir | [SUNAT](https://emprender.sunat.gob.pe/acciones-contribuyente/formalizacion/app-emprender) |
| Interbank con Efact | S/ 0 hasta 100 comprobantes al mes, sin límite de tiempo | Guías de remisión y exportación en planes pagados | Atado a ser cliente del banco | [Interbank](https://interbank.pe/negocios/alianza-efact) |
| Nubefact | S/ 70 al mes con IGV (S/ 700 al año), hasta 500 documentos, certificado incluido | Validación OSE para revendedores: mínimo S/ 40 al mes por cuenta | Solo emite | [Nubefact](https://www.nubefact.com/precios); [Nubefact, revendedores](https://www.nubefact.com/ose-para-proveedores) |
| Facturalo, Emito | S/ 25 a 45; desde S/ 39 | — | Certificado digital de S/ 150 a 400 al año si no viene incluido [Estimación] | [kom.pe](https://kom.pe/factura-boleta-electronica-tienda-online-peru/); [ComparaSoftware](https://www.comparasoftware.com/emito) |
| Wally (aliado del BCP) | S/ 49, 99, 149 (gastronómico) y 199 al mes más IGV | El plan de S/ 49 tiene tope de ventas (S/ 30 mil o S/ 60 mil al mes según la página); prueba de 15 a 30 días | Necesita internet | [Wally](https://soluciones.miwally.com/precios/) |
| Treinta | US$ 9,99 al mes (plan Esencial) | Antes era gratis | Usuarios reportan que el cobro se triplicó al terminar la promoción (2026) | [Treinta](https://treinta.co/); [Google Play](https://play.google.com/store/apps/details?id=com.treintaapp&hl=en_US) |
| Grupo Siigo: Siigo Nube Perú | US$ 200 (Facturador), 420 (Emprendedor), 500 (Contador) y 1.200 (Premium) al año sin IGV; ≈S/ 67, 140, 167 y 401 al mes con IGV | POS aparte: US$ 250, 400 y 600 al año (≈S/ 84, 134 y 201 al mes) | Precio en dólares; flujo de caja solo en Premium y Contador; el descuento es para cliente nuevo y la renovación se factura «a tarifas vigentes» | [Siigo](https://www.siigo.com/pe/precios-siigo/); [Siigo, promociones](https://www.siigo.com/promociones) |
| Grupo Siigo: Bsale | S/ 189 (Básico), 233 (Estándar) y 363 (Full) al mes con IGV | S/ 41 por cada mil comprobantes extra; S/ 141 al mes por sucursal | Sin contabilidad; otro dominio muestra S/ 192 y 368 | [Bsale](https://www.bsale.com.pe/sheet/faq-bsale) |
| Alegra | Facturación S/ 49, 59 y 199; contabilidad S/ 105, 136,80 y 317,70 al mes con pago anual | Topes de 150, 300 y 1.500 comprobantes | POS y nómina aparte; el blog dice «ilimitado» y los precios ponen topes | [Alegra, facturación](https://www.alegra.com/peru/factura-electronica/precios/); [Alegra, contabilidad](https://alegra.com/peru/contabilidad/precios/) |
| Odoo | One App Free; Standard US$ 8,95 a 11,20 y Custom US$ 16,40 a 20,40 por usuario al mes | API externa, Studio y multiempresa solo en Custom | Crédito por cada comprobante y por cada reenvío; implementación por socio; Custom subió ~20% en Bélgica (sep-2026) | [Odoo](https://www.odoo.com/pricing); [Odoo 19, Perú](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html) |
| Defontana | A cotización en el Perú (en Chile, 1,5 a 2,5 UF al mes más IVA) | Implementación aparte | Reclamos por soporte cobrado aparte | [GuíadeSoftware](https://www.guiadesoftware.com/software/defontana); [Reclamos.cl](https://www.reclamos.cl/empresa/defontana) |
| Softland | A cotización | Implementación «desde 8 semanas» | — | [Softland Perú](https://softland.com/pe/productos/ofisis-erp/) |
| Business Central | No verificado en el Perú; G2 muestra una entrada de US$ 100 por usuario al mes | Localización de un tercero | Agentes cobrados con créditos | [G2](https://www.g2.com/compare/microsoft-microsoft-dynamics-365-business-central-vs-netsuite) |
| NetSuite | A cotización | Localización de LatamReady | Implementación de 4 a 6 meses; alzas al renovar | [Comunidad Oracle](https://community.oracle.com/netsuite/english/discussion/4217048/new-renewal-prices) |
| SAP Business One y ByDesign | No publicado en el Perú; ByDesign cobraba 800 € al mes por versión de país (2018) | Socio obligatorio | Proyectos de 6 a 12 meses en S/4HANA | [SAP](https://blogs.sap.com/2018/08/01/localization-at-sap-business-bydesign-frequently-asked-questions/) |
| S10, Starsoft, CONCAR, Contasis, Nisira | No publicado | S10: soporte anual de 4.176 en SUNAT (moneda por confirmar); CONCAR: leasing; Darwin IA: tarifa fija | Cursos de capacitación pagados | [SUNAT](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf) |
| Restaurant.pe, Fudo | S/ 390 a 650 (terceros); US$ 35 a 45 | — | — | [Essence](https://essence.pe/los-10-mejores-software-para-restaurantes-en-peru/); [Capterra](https://www.capterra.es/software/1023879/fudo) |
| Kommo, RunaGO | US$ 15 por usuario al mes; gratis hasta 25 empleados | Kommo: mínimo de seis meses según un competidor | Meta factura los mensajes de WhatsApp aparte | [G2](https://www.g2.com/products/kommo/pricing); [Runa](https://runahr.com/pe/recursos/comparativas/alternativas-a-buk-en-peru/) |

**Costos que paga la mype aunque cambie de software.** Las pasarelas cobran entre **3,29% y 3,79% más un fijo de S/ 0,50 a 1 y casi siempre IGV** con tarjeta ([GuíadeSoftware](https://www.guiadesoftware.com/blog/mejor-pasarela-pago-peru)); Yape Empresa cobra 2,95% con reglas en conflicto entre fuentes ([Yape](https://www.yape.com.pe/preguntas-frecuentes/enviar-y-recibir-yapeos/yape-cobra-comisiones)); IzipayYa no cobra por QR ([IzipayYa](https://iziya.pe/empresas/)); la API de WhatsApp cobra por mensaje de servicio desde el 1-oct-2026 ([Gestión](https://gestion.pe/economia/empresas/whatsapp-cobrara-por-mensaje-a-empresas-como-impactara-en-sus-ventas-y-atencion-al-cliente-noticia/)); y el contador cuesta desde S/ 50 al mes en el NRUS, desde S/ 180 a 250 en el RMT y desde S/ 450 en el Régimen General ([Tu Estudio Contable](https://www.tuestudiocontable.com/precios-contador/); [RM Servicontad](https://www.rmservicontad.com/blog/cuanto-cobra-un-contador-en-peru/)) [Declarado].

### Costo total mensual para tres perfiles

Montos en soles al mes con IGV, a S/ 3,40 por US$ [Estimación propia sobre precios publicados]. El contador se suma aparte porque casi siempre está presente en la mype formal.

| Perfil | Combinación | Software al mes | Más contador | Comentario |
|---|---|---|---|---|
| Micro en RMT que factura a empresas, 1 o 2 usuarios | Nubefact y Excel | S/ 70 | S/ 180 a 450 | La detracción y el cobro se llevan a mano |
| La misma | Siigo Emprendedor | ≈S/ 140 | S/ 180 a 450 | Sin flujo de caja en ese plan |
| La misma | Alegra Contabilidad Pyme | S/ 137 a 152 | S/ 180 a 450 | Tope de 300 comprobantes; detracción manual |
| Pequeña con local, caja y una sucursal | Bsale Estándar más sucursal | S/ 374 | S/ 250 a 450 | Sin contabilidad; sumar Siigo Contador (≈S/ 167) da ≈S/ 541 |
| La misma | Siigo Premium más POS Inicio | ≈S/ 535 | S/ 250 a 450 | Precio en dólares |
| La misma | Wally Avanza | ≈S/ 235 | S/ 250 a 450 | POS y facturación; sin contabilidad |
| La misma, 3 usuarios | Odoo Custom | ≈S/ 167 a 208 sin impuestos, más créditos por comprobante | Socio implementador | Implementación no publicada |
| Mediana | NetSuite, Business Central o SAP B1 por socio | A cotización | Área contable propia | 4 a 12 meses de proyecto |

**Lo que esto implica para el precio de Coddvisor** [Inferencia]. La banda de referencia es: emitir solo, S/ 0 a 70; emitir con contabilidad y SIRE, S/ 105 a 172; POS con inventario, S/ 155 a 233; multisede u omnicanal, S/ 363 a 413 o más. El gasto en contador (**S/ 3.091 a 9.272 millones al año** fuera del NRUS [Estimación de la nota de demanda]) es muchísimo mayor que el gasto en software, así que la propuesta «su contador recibe el mes listo» vale más que bajar el precio del facturador. Un detalle de costo propio pesa más de lo que parece: **el PSE a precio de lista (S/ 70 al mes) puede costar más que la propia suscripción de una micro**, así que el precio mayorista por documento, sin mínimos por RUC, es condición para elegir proveedor (ya señalado en la arquitectura, D15).

## 12. Auditoría comparativa de UX/UI: el listón lo ponen Yape y Treinta, no los ERP

**Lo que no se pudo medir.** Ningún producto se probó, y los centros de ayuda y videos estaban bloqueados. No hay conteo de pasos ni de pantallas para las cuatro operaciones de referencia (emitir una boleta, registrar un cobro, ver lo que le deben y cerrar la caja) en ningún proveedor [No disponible]. La auditoría usa notas de facilidad de uso, tiendas de apps, condiciones de prueba y fragmentos de documentación.

| Producto | Facilidad de uso en reseñas | App móvil (nota y muestra) | Prueba o demo | Sin conexión | Hallazgo concreto | Capturas |
|---|---|---|---|---|---|---|
| Yape (listón de referencia) | — | Google Play 4,3 a 4,7 (743 mil a 778 mil); App Store Perú 4,6 a 4,7 (~2.500) | — | — | Quejas por el código SMS que llega tarde | [Ficha](https://apps.apple.com/pe/app/yape/id1147249919) |
| Treinta | «Fácil y práctica» | Google Play 4,3 a 4,7 (73 mil a 107 mil) | Plan gratis limitado | — | Estadísticas de solo 6 meses y sin exportar | [Ficha](https://play.google.com/store/apps/details?id=com.treintaapp&hl=en_US) |
| Bsale (grupo Siigo) | Capterra 4,3 (3) | App Store Chile 4,8 (~1.600); Perú 4,9 (50) | No visto | Solo consulta precios | «Cuadre de caja con un clic» [Declarado]; falta la fecha de vencimiento al ingresar stock (aislado) | [Ficha](https://apps.apple.com/cl/app/bsale-app/id6498314695) |
| Alegra | 3,8 a 4,0 | Google Play 4,4 (~3.560) | 15 días sin datos bancarios | ? | La app dejó de crear y enviar facturas tras actualizaciones (jul-2026) | [Ficha](https://play.google.com/store/apps/details?id=co.alegra.app&hl=en_US) |
| Siigo | Capterra 4,5 (11) | SiigoApp 3,1 a 3,6 en Google Play; 2,4 en App Store Colombia | Demo interactiva sin crear cuenta | ? | Un cobro se registra por dos rutas y pide fecha y cliente ([Siigo](https://www.siigo.com/recibo-de-caja/)) | [Ficha](https://play.google.com/store/apps/details/SiigoApp?id=com.siigoapp&hl=es_GT) |
| Odoo | Capterra 4,2 (~1.335) | — | Prueba y demo en línea [Declarado] | ? | La localización peruana exige elegir proveedor de firma y códigos de dirección; un código mal puesto da error de validación | — |
| SAP Business One | 3,9 (Capterra, 344) | — | — | — | Curva de aprendizaje criticada | — |
| Business Central | NE; «interfaz amigable» en G2 | — | — | — | — | — |
| NetSuite | NE; curva empinada en G2 | — | — | — | — | — |
| Defontana | 3,0 (Capterra España) | — | — | — | Su guía de POS recomienda **dejar un solo medio de pago, efectivo, para que el cierre de caja muestre bien el desglose** ([Defontana](https://intercom.help/defontanaerp/es/articles/15089441-guia-punto-de-venta-pos-operacion-diaria-y-gestion-de-inventario)) | — |
| Restaurant.pe | NE | — | — | — | Puesta en marcha en dos horas [Declarado]; tickets ilegibles (aislado) | — |
| Starsoft, CONCAR, Contasis, S10, Nisira | NE: sin reseñas independientes | No encontradas | No encontradas | Cliente-servidor local | Cursos básicos y avanzados para aprender | — |
| SUNAT SEE-SOL (mínimo gratuito) | — | App Emprender | Gratis | No | Vista previa y botón «emitir» ([SUNAT](https://cpe.sunat.gob.pe/sistema_emision/see_sol)) | — |

Fuentes de notas y reseñas: [Google Play, Yape](https://play.google.com/web/store/apps/details?id=com.bcp.innovacxion.yapeapp&hl=en_US); [Capterra, Siigo](https://www.capterra.com/p/209269/Siigo/reviews/); [Capterra, Odoo](https://www.capterra.com/p/135618/Odoo/reviews/); [Capterra, SAP Business One](https://capterra.com/p/214667/SAP-Business-One/reviews/); [G2, NetSuite](https://www.g2.com/products/netsuite/reviews_and_filters); [Capterra España, Defontana](https://www.capterra.es/software/196372/defontana-erp).

**Tres hallazgos** [Inferencia]. Primero, hay una brecha clara entre las apps de **vender y cobrar** (Bsale 4,8, Treinta y Yape 4,3 a 4,7) y las de **contabilidad** (SiigoApp 2,4 a 3,6); Alegra queda en medio. El dueño compara a Coddvisor con Yape, no con un ERP. Segundo, **el cierre de caja con varios medios de pago y la operación desde el celular son puntos débiles documentados**: la recomendación de Defontana de usar un solo medio de pago y la queja de SiigoApp («para facturar necesito un portátil») apuntan a lo mismo, que es justo el centro del primer alcance. Tercero, **los elogios premian sencillez y movilidad; ninguno menciona la contabilidad ni la conciliación**: para el dueño, lo contable se da por hecho.

**Orden probable de facilidad para una micro** [Hipótesis para validar midiendo]: Treinta y Yape, luego Bsale, luego Alegra y Siigo en web, luego Odoo, luego Business Central, luego SAP Business One y NetSuite, y al final Defontana; los peruanos históricos quedan sin evaluar. **Recomendación de método**: antes de cerrar el diseño de «Cobros» y «Pagos», medir con un cronómetro y un Android de gama baja las cuatro operaciones de referencia en las pruebas gratuitas de Alegra, Siigo y Odoo y en la app de Bsale, más la App Emprender de SUNAT como mínimo. Es una semana de trabajo y convierte este capítulo en datos.

## 13. Benchmarking internacional: los líderes ganan en el cobro, el contador y la apertura

### Qué hacen los referentes y qué enseñan

| Referente | Escala y modelo | Práctica destacada | Error documentado | Lección para Coddvisor |
|---|---|---|---|---|
| Xero | NZ$ 2.800 millones de ingresos en el año fiscal 2026 (+31%; +21% sin Melio); 4,92 millones de suscriptores; baja mensual 1,14% ([Xero](https://announcements.asx.com.au/asxpdf/20260514/pdf/06zkqxbympw940.pdf); [FNArena](https://fnarena.com/index.php/2026/05/20/ai-anxiety-continues-post-xeros-strong-result/)) | Más de 250.000 contadores socios con programa gratuito ([Xero](https://www.xero.com/uk/partners/)); integración con Claude y Copilot ([Xero](https://www.xero.com/hk/media-releases/xero-announces-new-ai-innovations-xerocon-london/)) | Quitó el descuento multiorganización y algunos contadores buscan alternativas ([Accountants Daily](https://www.accountantsdaily.com.au/technology/22732-xero-price-hike-has-some-accountants-looking-fo)); retiró su editor clásico antes de igualarlo | Nunca cobrar más al contador por traer más clientes |
| QuickBooks (Intuit) | QuickBooks Online Accounting: US$ 5.051 millones (+23%) con clientes pagados en línea +3% ([Intuit](https://www.sec.gov/Archives/edgar/data/0000896878/000089687826000057/intu015764-ars.pdf); [Zacks](https://www.zacks.com/stock/news/2980323/intuit-q4-earnings-call-centers-on-customer-growth-reset)) | Pagos: más de US$ 225.000 millones procesados; QuickBooks Capital prestó US$ 1.900 millones en un trimestre (+54%) con socios que compran la cartera ([Intuit](https://investors.intuit.com/_assets/_64f3415e6601d7a94d9a083d8f6622dc/intuit/db/946/10378/webcast_transcript/Q4+FY26+Earnings+Script.pdf)) | Crecer subiendo precios frenó las altas; Intuit tuvo que reorientarse a captar clientes; volvió a planes gratuitos | El dinero se gana donde la plata se mueve; las alzas cuestan clientes |
| Odoo | ~€620 millones en 2025; 170.000 clientes; 20 años creciendo sin ventas salientes ([FrenchWeb](https://www.frenchweb.fr/le-modele-anti-startup-odoo-20-ans-de-croissance-a-50-sans-outbound-sans-dette-sans-exit/453677)) | Una app gratis que se encadena; la acción del usuario cambia el plan | Personalización que ata la versión; API solo en el plan alto; soporte | Plan que crece por activación, con el precio a la vista; la API no se cobra aparte |
| NetSuite | Más de 13.000 clientes con su conector de IA [Declarado] | Ediciones por industria con roles y reportes predefinidos | Alzas al renovar; IA por fases y por país | Plantillas por rubro; anunciar solo lo disponible |
| Business Central | Agentes y servidor MCP en disponibilidad general | Solo extensiones fuera del núcleo | Agentes en inglés; cobro por créditos | Extensiones por API y eventos, nunca código de terceros dentro |
| SAP | Más de 2.500 *skills* de Joule en la nube | «Núcleo limpio» para corregir décadas de modificaciones | Personalización histórica | Ningún desarrollo a medida dentro del núcleo |
| Zoho | Más de 1 millón de clientes pagadores, +32% de clientes en 2025, sin capital externo ([Business Wire](https://www.businesswire.com/news/home/20260218799668/en)) | El usuario elige el modelo de IA; el agente muestra su acción y se puede tomar el control | — | Crecer sin capital externo es posible con producto amplio y barato |
| Holded (referente de diseño del proyecto) | Standard de €59 a 69 y Advanced de €99 a 115 (nov-2026) ([Singularity Edge](https://www.singularityedge.com/blog/holded-precio)) | Una sola gramática de pantallas; app que guarda borradores sin conexión | Anular borra asientos ([Holded](https://help.holded.com/es/articles/6877413-gestionar-tus-facturas-de-venta)); sin exportación completa ([Hack'celeration](https://hackceleration.com/es/labs/cambiar/holded)); 65% de las reseñas negativas recientes culpan al soporte y 15% al asistente de IA ([Trustpilot](https://es.trustpilot.com/review/holded.com?stars=1&stars=2&sort=recency)) | Copiar la forma, nunca las correcciones destructivas ni el soporte detrás de un pago |
| Alegra | 2,1 millones de registrados; 40% a 45% de ingresos de Colombia y ~35% de México [Declarado] | API, `llms.txt`, webhooks, MCP; gestor contable por WhatsApp | Soporte y fallas tras actualizar | El piso de apertura en la región ya es API más MCP |
| ERPNext y Frappe | Código abierto | Libro inmutable desde la v13: cancelar agrega filas inversas ([Frappe](https://docs.frappe.io/erpnext/user/manual/en/immutable-ledger-in-erpnext)) | Cambio que rompió a su comunidad | La inmutabilidad debe nacer con el producto (ya decidido, D9) |
| Omie (Brasil) | R$ 600 millones de ingreso anual recurrente y 180.000 clientes (sep-2025); 27.000 contadores socios; franquicias con hasta 50% de la mensualidad ([EY](https://www.ey.com/pt_br/newsroom/2025/09/potencial-crescimento-transformacao-alto-pmes-marcelo-lombardo-omie); [Omie](https://www.omie.com.br/blog/franquia-sistema-erp/)) | Agentes creados conversando, con un resumen que la persona aprueba ([Omie](https://www.omie.com.br/agentes/)); conector con ChatGPT, Claude y Grok; índice económico propio | No cumplió su meta de 1 millón de clientes para 2025 ([Contábeis](https://www.contabeis.com.br/noticias/52567/omie-cria-nova-estrategia-de-expansao-e-almeja-1-milhao-de-clientes-ate-2025/)) | Canal de contadores con economía real; publicar datos agregados |
| Conta Azul (Brasil) | Más de 100.000 empresas y más de 14.000 contadores socios | Plataforma gratis para el contador y licencias de R$ 199,90 a 99,90 según su nivel ([Conta Azul](https://contaazul.com/contadores/parceria/)); IA incluida sin costo | — | Precio mayorista por niveles para el contador |
| Bling (LWSA, Brasil) | 206.300 suscriptores de plataformas de LWSA (+6,8%) ([TI Inside](https://tiinside.com.br/04/03/2026/lwsa-cresce-103-em-receita-em-2025-e-gmv-chega-a-r-795-bilhoes/)) | Del ERP a «one stop shop» financiero | — | Las finanzas embebidas vienen después del libro |
| Contpaqi (México) | Licencias de escritorio y nube mezcladas en 2026 ([Contpaqi](https://www.contpaqi.com/hubfs/Listas%20de%20precios/Lista_de_Precios_Sistemas_CONTPAQi_2026.pdf)) | Red de distribuidores | Transición a la nube que empezó en 2017 y no termina | El camino de los peruanos históricos: Coddvisor nace en la nube |
| Nubox (Chile) | Programa de contadores gratuito con directorio, más de 900 miembros ([Nubox](https://blog.nubox.com/contadores/negocio-contable-programa-partners-nubox)) | Directorio público de contadores | Anunció que llegaría al Perú en 2022 y no hay evidencia de que lo hiciera | El canal contador se arma país por país |

### Prácticas que todavía no se ven en el Perú y si se pueden adaptar

| Práctica internacional | Referente | ¿Se ve en el Perú? | Cómo adaptarla | Prioridad para Coddvisor |
|---|---|---|---|---|
| Conciliación automática con motivo visible y botón de deshacer | Xero, QuickBooks, Zoho | No en los productos revisados | Sobre extractos importados y avisos de Yape o Plin, con línea propia para detracción y comisión | Alta (entrega de bancos) |
| Cobro dentro del comprobante que se concilia solo y detiene los recordatorios | Xero, Intuit | Parcial (pasarelas sueltas) | Enlace o QR de pago enviado por WhatsApp, con cuotas | Alta |
| Pago a proveedores desde el sistema | Xero con Melio, QuickBooks Bill Pay | No | Orden de pago que separa el neto a la cuenta del proveedor y la detracción a su cuenta del Banco de la Nación | Alta |
| Programa de contadores con niveles, precio mayorista y directorio | Conta Azul, Intuit, Xero, Nubox | Parcial (plan Contador de Siigo) | Panel gratuito, precio mayorista, directorio por provincia | **Muy alta** |
| Red comisionada de socios comerciales | Omie | No | Contadores de provincia con comisión recurrente | Media, año 2 |
| Agentes creados por conversación, con aprobación | Omie | No | Automatizaciones dichas por chat o WhatsApp, siempre en borrador | Media, año 2 |
| Conector para asistentes de IA (MCP) | Xero, Omie, NetSuite, Business Central | Alegra lo tiene en otros países | Solo lectura al inicio, con permisos por empresa y rol | Media, tras el primer alcance (D33) |
| Puerta gratuita monetizada por cobros y por subir de plan | QuickBooks, Holded, Odoo | Débil frente a la emisión gratuita de SUNAT | Gratis «cobrar y ver la plata»; se paga al emitir en volumen, por contabilidad o por sedes | Alta |
| Precio por empresa con contador gratis | Xero, QuickBooks | Mixto | Dueño, vendedores y contador incluidos hasta un tope | Alta |
| Plantillas por industria con dos o tres preguntas | NetSuite, MYOB (+21% de configuración completa según el proveedor de la herramienta) ([Appcues](https://www.appcues.com/customer-stories/how-myob-increased-new-user-activation-by-21-with-thoughtful-personalized-onboarding)) | No con preguntas guiadas | Rubro, si emite comprobante y cómo cobra | Alta (ya hay catálogo de rubros) |
| Índice público con datos agregados | Omie ([IODE-PMEs](https://www.omie.com.br/indice-economico/pdf/IODE-PMEs_Janeiro_2026_-_Omie.pdf)), Xero | No | «Índice de cobro mype»: días de cobro, peso de Yape, detracciones retenidas | Media, desde ~1.000 clientes |
| Política de salida pública y exportación completa | Odoo y Frappe (código abierto); Holded como contraejemplo | No | Exportación total en todos los planes; cuenta en solo lectura al cancelar | Alta y barata |
| Préstamos con socios que asumen el riesgo | QuickBooks Capital | No en software de gestión | Más adelante, adelanto de facturas con socios regulados, usando el historial de cobros (D34) | Baja, año 3 |

**Lo que no conviene adaptar todavía** [Inferencia]: una tienda de apps propia (el marketplace de Xero tardó una década en pasar las 1.000 apps ([Xero](https://blog.xero.com/news-events/celebrating-1000-apps/))), préstamos con balance propio, IA cobrada por créditos y acuerdos de servicio de empresa grande. Son prácticas de escala. Las adaptaciones peruanas tienen que resolver tres diferencias que los referentes no tienen: **no hay feeds bancarios abiertos antes de 2028, el cobro lo dominan Yape y Plin, y el impuesto vive en el cobro y el pago**.

## 14. Fortalezas y debilidades competitivas: nadie cierra el círculo del dinero

### Los rivales

| Actor | Fortaleza competitiva | Debilidad que Coddvisor puede usar | Amenaza |
|---|---|---|---|
| Grupo Siigo | Capital (Accel-KKR, más de US$ 100 millones anunciados), canal contador, POS y contabilidad bajo un dueño | Dos productos sin integrar; precios en dólares; IA colombiana; apps de contabilidad mal calificadas; sin planilla peruana | **Alta**: si integra y localiza, sube 1 a 1,5 puntos [Hipótesis] |
| Alegra | Apertura (API, MCP), autoservicio, presencia desde 2015 | Detracción manual; soporte y fallas; topes de comprobantes | Alta en la micro formal |
| Odoo y sus socios | Precio público bajo, localización oficial, red de socios | Cobro por documento, socio intermediario, configuración técnica, soporte | Media en la pequeña alta |
| SAP, Microsoft, NetSuite | Marca, profundidad, escala | Precio, plazos, localización de terceros | Baja en el segmento; fijan expectativas |
| Defontana y Softland | Suites amplias con planilla | Implementación, experiencia del cliente (Defontana) | Baja a media |
| Peruanos históricos | Base instalada, profundidad normativa, vínculo con el contador | Escritorio, sin API, sin precio, para el contador | Baja directa; **alta si un consolidador los compra** |
| Verticales SaaS peruanos | Oficio concreto, salida regional | Encerrados en su vertical | Baja (no entrar en sus rubros) |
| SUNAT, facturadores y bancos con emisión gratis | Precio cero | No gestionan nada después de emitir | Media: fijan en cero el precio de «emitir» |
| Credicorp (Yape, Culqi, Niubiz y su aliado Wally) | 17 millones de usuarios activos, adquirencia, crédito con datos de venta | Solo ve sus propios rieles; no lleva contabilidad ni detracciones | **Alta y estratégica**: es quien mejor podría armar una suite pyme [Inferencia] |
| Interbank (Izipay, IzipayYa, Plin, Efact) | Red de comercios y QR gratis | Igual: un solo grupo de rieles | Media |
| Apps tipo cuaderno (Treinta) | UX de consumo, gratis o casi | Reportes limitados, sin comprobantes completos, alzas | Media en el informal |
| El contador | Decide la compra en la mype formal | Trabaja con software de escritorio y digita | Rival si se le amenaza; canal si se le ayuda |

### Coddvisor

| Fortalezas | Debilidades |
|---|---|
| Arquitectura ya decidida y alineada con lo que hacen los líderes: un sistema modular, todos los clientes en una base compartida con aislamiento por fila, libros que solo se anexan, configuración como datos y Perú como paquete de un núcleo sin países (decisiones D1 a D34) | Los documentos del repositorio no registran clientes ni ingresos: este informe asume que no los hay. Sin marca, sin canal y sin datos propios de uso |
| Foco en el problema que nadie resuelve (cobros y pagos peruanos) y metas de experiencia medibles (venta en 10 segundos y 3 toques; 90% de tareas sin ayuda) | Capital no documentado; el mercado local casi no financia software de gestión |
| Costo de infraestructura bajo: unos US$ 0,3 por cliente activo al mes con 1.000 clientes ([Supabase](https://supabase.com/pricing); [PowerSync](https://www.powersync.com/pricing)), según el informe de arquitectura | Depende de un PSE u OSE para emitir, y del precio mayorista que consiga |
| Reversibilidad y trazabilidad por diseño (nada se borra; corregir es un movimiento inverso a la vista) | Reglas tributarias sin confirmar por un contador; parte de las tasas viene de una cartilla de 2019 |
| Producto en español peruano, en soles, pensado para el celular | Talento escaso y caro en el Perú; el alcance (trece rubros en catálogo, caja sin red, cinco entregas) es ancho para un equipo chico |
| Sin herencia de escritorio que reconvertir | No existe API pública de Yape ni de Plin para conciliar; los bancos no comparten formato de extracto |

La conclusión de la sección es que **ningún actor cierra el círculo del dinero**: el cobro llega, el comprobante se marca cobrado, la detracción queda separada, el recordatorio se detiene y el contador lo ve, sin digitar [Inferencia]. Los actores de pagos no tienen incentivo para mostrar los rieles de sus competidores; un software neutral sí. Esa es la posición más defendible para Coddvisor.

## 15. Matriz de oportunidades: el cobro a empresas y el contador encabezan; la caja sin red espera

### Tamaño del mercado: TAM, SAM y SOM con sus supuestos

**Supuestos comunes** [Hipótesis salvo indicación]: S/ 3,40 por US$; montos anuales sin IGV y solo por suscripción (sin comisiones de pago, crédito ni servicios); bases de empresas de PRODUCE 2024 (124.704 pequeñas y 5.047 medianas), NRUS entre 1,6 y 2,0 millones de contribuyentes (DFK y La República, en conflicto) y **micro activas fuera del NRUS entre 0,68 y 1,57 millones**, calculadas de tres formas: régimen tributario menos empresas no micro, emisores electrónicos menos no micro, y micro de PRODUCE menos el NRUS ([PRODUCE](https://www.gob.pe/institucion/produce/noticias/1299194-numero-de-mipyme-en-peru-ascendio-a-2-33-millones-al-cierre-del-2024-alcanzando-un-crecimiento-de-1-6); [DFK](https://dfk.pe/diez-anos-despues-que-nos-dice-la-evolucion-del-rusrer-y-mype-tributario/); [La República](https://larepublica.pe/economia/2026/08/26/nuevo-rus-mef-anuncia-cambios-en-el-regimen-que-usan-mas-de-2-millones-de-contribuyentes-hnews-2205892); [SUNAT](https://www.gob.pe/institucion/sunat/noticias/1024973-sunat-proyecta-recaudar-mas-de-172-mil-millones-de-soles-en-el-ano-2025)).

**TAM, método A (de abajo hacia arriba: empresas × ingreso mensual por cliente × 12)** [Estimación]:

| Segmento | Bajo | Central | Alto | TAM bajo (S/ millones) | Central | Alto |
|---|---|---|---|---|---|---|
| NRUS | 1,6 M × S/ 10 | 1,8 M × S/ 15 | 2,0 M × S/ 20 | 192 | 324 | 480 |
| Micro fuera del NRUS | 0,68 M × S/ 50 | 1,0 M × S/ 75 | 1,57 M × S/ 100 | 408 | 900 | 1.884 |
| Pequeña | 124,7 mil × S/ 200 | × S/ 300 | × S/ 400 | 299 | 449 | 599 |
| Mediana | 5.047 × S/ 800 | × S/ 1.100 | × S/ 1.500 | 48 | 67 | 91 |
| **TAM 2026** | | | | **948 (US$ 279 M)** | **1.740 (US$ 512 M)** | **3.053 (US$ 898 M)** |

Es un techo teórico: supone que **todas** las empresas de cada segmento pagan. Las 3,1 a 3,8 millones de mypes informales quedan fuera como pagadoras.

**TAM, método B (de arriba hacia abajo, desde el gasto que ya existe)** [Estimación]: si las mipyme gastan entre 0,1% y 0,3% de sus ventas (S/ 389.819 millones en 2024 ([Expreso](https://www.expreso.com.pe/economia/las-mipyme-formales-suman-2-33-millones-y-crecen-1-6-en-2024-produce-presenta-cifras-ministerio-de-la-produccion-actividad-empresarial-noticia/1243445/))) en software de gestión, el gasto es de **S/ 390 a 1.169 millones**; el gasto que ya existe en facturadores (unos 820 mil emisores × 40% a 70% con facturador pagado × S/ 30 a 70 al mes) es de **S/ 118 a 482 millones**; y el gasto en contador fuera del NRUS (1,717 millones de contribuyentes × S/ 150 a 450 al mes) es de **S/ 3.091 a 9.272 millones**, que no forma parte del TAM de software pero muestra dónde está la plata. **Triangulado, el TAM realista es de S/ 0,8 a 1,7 mil millones al año (US$ 235 a 510 millones)**; el valor alto del método A solo se alcanza si todas las micro con RUC pagan S/ 100 al mes.

**SAM del primer alcance** [Estimación]: micro fuera del NRUS y pequeñas × porcentaje «digitalmente listo» × ingreso por cliente de Coddvisor. El porcentaje listo va de 30% (el 30% de mypes que avanzó en transformación digital según PRODUCE ([Ganamás](https://revistaganamas.com.pe/produce-las-mype-que-se-digitalizan-pueden-incrementar-sus-ventas-hasta-en-25/))) a 50% (el 54,1% de los emprendedores con algún producto financiero formal ([ComexPerú](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf))).

| Escenario | Micro fuera del NRUS | % listo | Ingreso al mes micro / pequeña | Clientes posibles | SAM 2026 |
|---|---|---|---|---|---|
| Bajo | 0,68 M | 30% | S/ 50 / 200 | 241 mil | S/ 212 M (US$ 62 M) |
| Central | 0,85 M | 40% | S/ 70 / 250 | 390 mil | S/ 435 M (US$ 128 M) |
| Alto | 1,0 M | 50% | S/ 90 / 300 | 562 mil | S/ 764 M (US$ 225 M) |

Si se recorta a Lima y las ciudades grandes (≈40% a 50% de las altas), el SAM se reduce a la mitad. **El SAM del segmento recomendado en la sección 17 (empresas que facturan sobre todo a otras empresas) no se pudo medir** [No disponible]: no se encontró cuántas mypes venden mayormente con factura a empresas ni cuántas operan con detracción. Es la primera cifra que conviene medir, con una pregunta fija en las entrevistas iniciales y con las estadísticas de comprobantes de SUNAT por tipo.

**SOM a cinco años** [Hipótesis contrastada]:

| Año | Clientes pagadores (bajo a alto) | Ingreso al mes por cliente | Ingreso anual recurrente al cierre |
|---|---|---|---|
| 2027 | 300 a 1.000 | S/ 70 a 110 | S/ 0,25 a 1,3 M |
| 2028 | 1.200 a 3.500 | S/ 70 a 110 | S/ 1,0 a 4,6 M |
| 2029 | 2.500 a 7.000 | S/ 70 a 110 | S/ 2,1 a 9,2 M |
| 2030 | 3.800 a 12.000 | S/ 70 a 110 | S/ 3,2 a 15,8 M |
| 2031 | **5.000 a 25.000** | S/ 70 a 110 | **S/ 4,2 a 33 M (US$ 1,2 a 9,7 M)** |

El contraste ancla la cifra: Bsale tenía 1.500 clientes peruanos en 2025 con el respaldo de una empresa regional, así que 5.000 en cinco años ya sería bueno. **El techo de 25.000 exige el canal de contadores**: con unos 63 mil contadores colegiados ([Revista Economía](https://www.revistaeconomia.com/?p=56073)), de los que en Lambayeque solo 40% está hábil ([Semanario Expresión](https://semanarioexpresion.com/Presentacion/noticia2.php?categoria=Columnas&noticia=2942&edicionbuscada=1317)), hay unos 25 mil hábiles [Inferencia]; sumar entre 250 y 1.250 (1% a 5%) con 10 a 20 clientes cada uno da **2.500 a 25.000 empresas** (método C, por capacidad del canal), el mismo orden que el SOM. A 2031, el TAM crecería a S/ 1,1 a 3,8 mil millones y el SAM a S/ 375 a 1.170 millones por número de empresas, precios y adopción digital [Estimación]. Hay dos riesgos de demanda que mueven todo: al alza, una reforma del NRUS que obligue al comprobante electrónico sumaría 1,6 a 2 millones de emisores; a la baja, que SUNAT acepte los pagos por Yape o Plin como boletas o mejore sus facturadores gratuitos. En ambos casos el valor se mueve de la emisión al dinero, que es donde Coddvisor ya apunta.

**La economía por cliente limita los canales.** Con un margen bruto supuesto de 78%, una relación entre valor de vida y costo de adquisición de 3 y recuperación en 12 meses [Hipótesis]:

| Ingreso al mes | Baja mensual | Valor de vida (S/) | Costo máximo de adquisición con relación 3 (S/) | Costo máximo con recuperación en 12 meses (S/) |
|---|---|---|---|---|
| 50 | 3% | 1.300 | 433 | 468 |
| 70 | 3% | 1.820 | 607 | 655 |
| 70 | 5% | 1.092 | 364 | 655 |
| 110 | 3% | 2.860 | 953 | 1.030 |
| 110 | 5% | 1.716 | 572 | 1.030 |

Un costo de adquisición de **S/ 260 a 950 (US$ 76 a 280)** no alcanza para venta directa uno a uno: solo funcionan canales baratos (contadores, el propio producto, alianzas) [Inferencia].

### Matriz de oportunidades

Escala: **A** alta, **M** media, **B** baja. En intensidad competitiva, complejidad, inversión, tiempo y riesgo regulatorio, **B es bueno**. Las calificaciones son [Inferencia] sobre la evidencia de las secciones 3 a 14.

| # | Oportunidad (necesidad insatisfecha) | Segmento | Tamaño | Disposición a pagar | Intensidad competitiva | Complejidad técnica | Inversión | Tiempo | Rentabilidad | Diferenciación | Riesgo regulatorio | Escalabilidad |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| O1 | Cobrar la factura a empresas en sus tres partes (abono, detracción, retención) con cuotas, «Le deben» y recordatorio por WhatsApp | Pequeña y micro formal que vende a empresas | M (subconjunto no medido de ~0,8 a 1,1 M) | A (multa de 50% por detracción no depositada; ya paga contador) | B | M | M | M | A | A | M (tasas por confirmar) | A |
| O2 | Pagar a proveedores con la detracción resuelta y ningún vencimiento sin aviso | La misma | M | A | B | M | B | M | M | A | M | A |
| O3 | Paquete del mes y panel gratuito para el contador | Contadores (~25 mil hábiles) y sus clientes | A | M (paga el cliente) | M (Siigo Contador, Contasis) | M | B | M | A (bajo costo de adquisición) | A | B | A |
| O4 | Caja del día con efectivo, Yape, Plin y tarjeta que cuadra, con liquidaciones de adquirentes | Micro y pequeña con local | A | M | M (Bsale, Wally) | M | M | B | M | M | B | A |
| O5 | Compras sin digitar desde el SIRE, el XML o una foto, con validación del comprobante | Formal | M | M | M (IA para contadores) | A | M | M | M | M | M (Clave SOL) | A |
| O6 | Captar en el momento del RUC (emisor desde el día uno) | 140 a 215 mil altas al año fuera del NRUS | A | M | A (SUNAT gratis, bancos) | B | M | M | M | M | B | A |
| O7 | Cuadrar bancos con extractos importados y ver la plata proyectada a 7 y 30 días | Pequeña | M | M | B | A (formato por banco) | M | M | M | A | B | A |
| O8 | Plan gratuito «cobrar y ver la plata» con fiado y Yape | NRUS e informal (bodegas: 380 a 535 mil) | A | B | A (Treinta, Yape, IzipayYa) | M | M | M | B | M | B | A |
| O9 | Caja de mostrador que vende días sin red | Bodega, ferretería, comercio con local | A | B a M | M | A | A | A | B | A | A (XML sin red, PSE) | A |
| O10 | Guía de remisión electrónica | Distribuidores y ferreterías que despachan | M | M | M (Alegra, Odoo) | M | M | M | M | B | M | M |
| O11 | Planilla simple de 1 a 25 trabajadores que evita multas | 368.874 empleadores | M | M | A (RunaGO gratis, Buk, Starsoft) | A | A | A | M | M | A | M |
| O12 | Expediente del negocio para crédito con socios | Formal con historial | A | M (paga el financiador) | M (Yape presta, BBVA anticipa) | M | M | A (necesita historial) | A | A | A (SBS, datos personales) | A |
| O13 | Asistente del dueño en español peruano por WhatsApp y conector para IA | Todos | M | M | M | M | M | M | M | A | M (datos, transferencia) | A |
| O14 | Ecuador como segundo país | 1,07 M de empresas, 46% en RIMPE | M | M | M | M | A | A | M | M | A | A |

### Cuadrante de oportunidades

El eje horizontal promedia complejidad, inversión, tiempo y riesgo regulatorio (A = 0, M = 0,5, B = 1); el vertical promedia tamaño, disposición a pagar, intensidad competitiva invertida, rentabilidad, diferenciación y escalabilidad (A = 1, M = 0,5, B = 0). Es un ordenamiento de juicio, no una medición [Inferencia].

```mermaid
quadrantChart
    title Oportunidades para Coddvisor
    x-axis Dificil de ejecutar --> Facil de ejecutar
    y-axis Poco atractiva --> Muy atractiva
    quadrant-1 Hacer primero
    quadrant-2 Preparar y validar
    quadrant-3 Postergar
    quadrant-4 Usar como apoyo
    O1 Cobro a empresas: [0.50, 0.92]
    O2 Pagos con detraccion: [0.63, 0.83]
    O3 Paquete del contador: [0.75, 0.83]
    O4 Caja multimedio: [0.75, 0.67]
    O5 Compras sin digitar: [0.38, 0.58]
    O6 Momento del RUC: [0.75, 0.58]
    O7 Bancos y proyeccion: [0.50, 0.75]
    O8 Plan gratis NRUS: [0.63, 0.42]
    O9 Caja sin red: [0.05, 0.75]
    O10 Guia de remision: [0.50, 0.42]
    O11 Planilla 1 a 25: [0.05, 0.42]
    O12 Credito con socios: [0.25, 0.83]
    O13 Asistente IA: [0.50, 0.67]
    O14 Ecuador: [0.13, 0.58]
```

### Las diez oportunidades más atractivas, en orden de prioridad

El orden combina atractivo (60%) y facilidad (40%) y lo corrige por dependencias: O3 puntúa algo más que O1, pero el paquete del contador necesita que existan los cobros y pagos que lo llenan.

| Prioridad | Oportunidad | Por qué ahora | Condición para avanzar |
|---|---|---|---|
| 1 | O1 Cobrar la factura a empresas en sus tres partes | Es la fila vacía de todos los competidores y el dolor con multa | Un contador confirma cada regla; 5 de 5 pilotos cobran sin ayuda una factura con detracción |
| 2 | O3 Paquete del mes y panel del contador | Es el canal que hace posible el techo del SOM | 2 o 3 contadores reciben el paquete y no piden nada más |
| 3 | O2 Pagos con detracción resuelta | Cierra el círculo del dinero y evita multas | Ninguna detracción vence sin aviso en los pilotos |
| 4 | O4 Caja del día multimedio | Es el uso diario que retiene, y una debilidad documentada de los rivales | El cierre cuadra al céntimo con varios medios de pago |
| 5 | O7 Bancos y plata proyectada | Diferencia frente a todos sin feeds bancarios | Importadores de los bancos de los pilotos; todo lo automático lleva motivo y se deshace |
| 6 | O6 Momento del RUC | 140 a 215 mil emisores nuevos al año obligados desde el día uno | Puesta en marcha en minutos y una alianza que lo pruebe |
| 7 | O13 Asistente del dueño y conector de IA | Diferencia barata si se mide; nadie lo ofrece en español peruano | Consultas de solo lectura con métricas certificadas (D22) |
| 8 | O5 Compras sin digitar | El SIRE ya trae la propuesta de compras | Bóveda de credenciales (D29) y camino sin credenciales |
| 9 | O8 Plan gratuito para el NRUS | Embudo y datos, no ingresos | Costo de servir por cliente gratuito medido y acotado |
| 10 | O12 Crédito con socios | Monetiza al cliente que no paga suscripción | Historial suficiente, revisión legal (SBS y datos personales) y socio regulado |

**Condicionales**: O10 (guía de remisión) sube al primer semestre si el segmento elegido despacha mercadería; O9 (caja sin red) se construye cuando el segmento de comercio con local sea prioridad comercial; O11 (planilla) y O14 (Ecuador) son de los años 2 y 3.

## 16. Estrategia de diferenciación: igualar en lo básico, superar en el dinero, cambiar las reglas del canal

### A. Lo que se adopta como estándar mínimo

No da ventaja, pero sin esto Coddvisor no entra en la conversación. Varias funciones que en 2025 eran diferencia ya son requisito en 2026: lectura de documentos, plantillas por rubro, reglas sin código y agentes con aprobación (informe de arquitectura del proyecto).

| Requisito mínimo | Quién ya lo tiene | Comentario |
|---|---|---|
| Emisión de comprobantes con PSE u OSE, notas y bajas según la RS 000048-2026 desde el 1-ene-2027 | Todos los regionales | Nacer con la regla nueva evita rehacer flujos |
| Registros de ventas y compras cuadrados con el SIRE | Siigo (plan Contador), Alegra (según un tercero), Starsoft | Para el contador es la vara |
| App móvil completa para vender y cobrar | Bsale, Treinta, Yape | El dueño compara con Yape |
| Prueba sin tarjeta y sin vendedor | Alegra (15 días), Siigo (demo sin cuenta) | — |
| Precio publicado en soles | Bsale, Alegra | Los peruanos históricos no lo tienen |
| Acceso gratuito para el contador | Alegra, Siigo | — |
| API documentada y webhooks | Alegra | Sin cobrarla aparte |
| Inventario básico con alertas | Todos | — |
| Lectura de comprobantes por foto o archivo | Odoo 19, Holded, Conta Azul | Con revisión antes de registrar |
| Seguridad: MFA, respaldos con recuperación a un punto en el tiempo, credenciales SOL en bóveda | Decidido en D26, D29 y D31 | Condición de confianza |
| Exportación completa de los datos | Odoo y Frappe por ser código abierto | Holded y Treinta no la ofrecen |

### B. Lo que se mejora

| Qué | Cómo está hoy | Cómo debe hacerlo Coddvisor | Cómo se mide |
|---|---|---|---|
| Cierre de caja con varios medios de pago | Defontana recomienda un solo medio; Bsale crea Yape a mano y avisa del faltante si se registra como efectivo | Un cierre por lugar de dinero, con la diferencia como línea propia y su motivo | Cierre que cuadra al céntimo, sin ayuda |
| Soporte | Sistemáticamente débil en Defontana, Odoo y Alegra; recurrente en Siigo y Bsale | Una persona responde en todos los planes, por WhatsApp; la IA ayuda pero nunca bloquea | Primera respuesta, contactos por cliente activo, tareas sin ayuda (meta 90%) |
| Precio | Alzas al renovar (NetSuite, Treinta, QuickBooks, Odoo) | Precio garantizado por un plazo publicado; aviso con anticipación; lo básico en todos los planes | Alzas no anunciadas: cero |
| Correcciones | Holded borra asientos y pagos al anular | Un movimiento inverso a la vista (principio 5) | Todo número se explica |
| Actualizaciones | Fallas de Alegra tras actualizar | Cambios por anillos y con vuelta atrás (D24); ninguna pantalla se retira antes de que su reemplazo la iguale | Incidentes que impiden facturar |
| Puesta en marcha | Implementación de semanas o meses en la mediana; configuración técnica en Odoo | Dos o tres preguntas por rubro y la primera venta el mismo día | Tiempo hasta el primer cobro registrado |
| Velocidad | Sin metas públicas | Respuesta de 200 milisegundos en un Android de gama baja | Metas medidas en el teléfono de referencia |

### C. Lo que se hace diferente

Cada propuesta pedida se evalúa por viabilidad, impacto comercial, costo y dificultad de réplica para los rivales. A = alta, M = media, B = baja.

| Propuesta | Viabilidad | Impacto comercial | Costo | Dificultad de réplica | Veredicto y forma concreta |
|---|---|---|---|---|---|
| IA nativa | A | M | B a M (unos US$ 0,1 por 100 consultas con un modelo chico, según el informe de arquitectura con precios de [Anthropic](https://www.anthropic.com/pricing)) | B: todos la anuncian | **Sí, invisible dentro de los flujos** (leer comprobantes, proponer conciliaciones, redactar recordatorios), no como chat aparte. Publicar la tasa de propuestas aceptadas sin editar, que nadie publica |
| Operación por lenguaje natural | M | A: WhatsApp es la red más usada por las mipymes (43%) ([PRODUCE](https://www.producempresarial.pe/wp-content/uploads/2025/11/La-Mipyme-en-Cifras-2024_.pdf)) | M: la API cobra por mensaje desde oct-2026 | M: Alegra tiene un gestor por WhatsApp para contadores | **Sí, por etapas**: primero preguntas («¿cuánto me deben?»), después acciones con confirmación |
| Automatización | A | M | B | B | Sí: reglas parametrizadas por plantilla (D19); el constructor visual espera |
| Analítica predictiva | M: necesita historial | A para quien cobra a crédito | M | M | Empezar con proyección determinística de cuotas y vencimientos; predictiva cuando haya datos |
| Agentes | M | M a A | M | M: Intuit y Omie ya los tienen | Acotados y con aprobación (D22), desde el año 2; el patrón de Omie («se describe la rutina, la IA arma el agente y lo muestra para aprobar») es el modelo |
| Interfaces por rol | A | A: el contador es el canal | M | M | Un solo menú con la palabra del dueño y el término contable como ayuda, como hizo QuickBooks al fusionar sus vistas ([QuickBooks](https://quickbooks.intuit.com/ca/resources/accountants/business-and-accountant-view-consolidation)); panel multiempresa para el contador |
| Celular primero | A | A | M | M: los históricos no pueden sin reescribir | **Imprescindible** |
| Implementación autónoma | A | A | M | M: Siigo y Alegra ya la tienen | Sí, con plantillas por rubro y la meta de primera venta el mismo día |
| Migración desde Excel y otros sistemas | A | A: baja el costo de cambiar | M | M | Sí: importadores de Excel, del facturador anterior y, sobre todo, **del SIRE**, un atajo peruano que los referentes no tienen |
| Integraciones abiertas | A | M | M | B: Alegra ya las tiene | Sí, sin cobrar la API; conector MCP de solo lectura tras el primer alcance (D33) |
| Precios transparentes | A | A frente a los históricos y la mediana | B | B para copiar, A para sostener la credibilidad | Sí, con garantía de precio |
| Modularidad | A: ya decidida | M | B | M | Sí: se crece activando, no migrando (principio 3) |
| Soporte inteligente | M | **A**: la queja sistemática del mercado | A: personas | **A**: los consolidadores arrastran deuda de integración | Humano primero, medido; la IA resuelve lo repetido y deriva sin trabar |
| Menos pasos | M | A | M | M | Sí: venta en 10 segundos y 3 toques; cobro de factura con detracción en un solo flujo |
| Personalización sin desarrollo | A: ya decidida (D16 a D19) | M | M | M | Sí; ningún desarrollo a medida |
| Seguridad y portabilidad | A | M: confianza | B a M | B para copiar, pero Holded y Treinta no la ofrecen | **Política de salida pública**: exportación completa en todos los planes y cuenta en solo lectura al cancelar |

### D. Lo que se evita

| Evitar | Evidencia | En su lugar |
|---|---|---|
| Desarrollos a medida por cliente | Odoo pide congelar código para actualizar; SAP necesitó el «núcleo limpio» ([Odoo](https://www.odoo.com/documentation/18.0/developer/howtos/upgrade_custom_db.html)) | Configuración como datos y plantillas por rubro |
| Lo básico o la API detrás del plan alto | Odoo, Holded, Intuit | Recordatorios, conciliación, campos propios, API e IA básica en todos los planes |
| Cobrar más al contador por traer más clientes | Xero | Panel gratuito que mejora con más clientes |
| Crecer subiendo precios | Intuit: +23% de ingresos con +3% de clientes | Crecer por clientes y por activación |
| Anunciar lo que no existe y cifras sin método | NetSuite por fases; «80% de tareas automatizadas» de Defontana sin evidencia | Anunciar solo lo disponible, con país y fecha |
| La IA como muro del soporte | 15% de las reseñas negativas recientes de Holded ([Trustpilot](https://es.trustpilot.com/review/holded.com?stars=1&stars=2&sort=recency)) | Persona siempre alcanzable |
| Prestar con balance propio o retener cobros | Melio aportó a Xero NZ$ 205 millones de ingresos y NZ$ 111,7 millones de pérdida en su primer año fiscal ([Xero](https://announcements.asx.com.au/asxpdf/20260514/pdf/06zkqxbympw940.pdf)) | Derivación a socios regulados (D34) |
| Pelear POS de restaurantes, planilla de la mediana o ERP de la mediana | Segmentos saturados (sección 4) | Entrar por el dinero de la pequeña empresa |
| Precio en dólares | Expone a la mype al tipo de cambio | Soles con comprobante SUNAT |
| Construir para trece rubros a la vez y una tienda de apps propia | El catálogo ya ofrece trece rubros; el marketplace de Xero tardó una década | Dos o tres rubros para los primeros 100 clientes |
| Atarse a un solo banco o billetera como dueño del canal | Credicorp e Interbank tienen sus propios aliados | Acuerdos no exclusivos; neutralidad entre rieles |

### E. Lo que es defendible a largo plazo

Hay que separar la **funcionalidad replicable** de la **ventaja sostenible**. La detracción en el cobro, el cierre multimedio, la app, la IA y el conector de IA son replicables: un rival con capital (el grupo Siigo) puede igualarlos en 6 a 18 meses si decide hacerlo [Hipótesis]. Dan una ventaja de tiempo, no un foso.

| Ventaja | Tipo | Por qué se sostiene (o no) | Qué hacer para sostenerla |
|---|---|---|---|
| Red de contadores con economía propia | **Sostenible** | Un contador con 20 clientes en un panel no cambia de sistema por una función; el canal se arma persona a persona | Programa con niveles, precio mayorista, directorio y paquete del mes |
| Historial completo del dinero del negocio desde el primer día | **Sostenible** | Costo de cambiar alto y materia prima para crédito; la contabilidad oculta lo acumula (D20) | Exportación abierta para no generar desconfianza; valor creciente con los años |
| Neutralidad entre rieles de pago | **Sostenible mientras Coddvisor sea independiente** | Ni Credicorp ni Interbank tienen incentivo para mostrar los rieles del otro | No aceptar exclusividades; conciliar todo |
| Cultura de soporte y confiabilidad | **Sostenible si se mide** | Los consolidadores arrastran deuda de integración y soporte | Métricas públicas internas desde el cliente 1 |
| Costo de servir bajo | **Sostenible** | Arquitectura de base compartida: centavos por cliente en infraestructura | Medir costo por cliente activo (emisión, WhatsApp, soporte) |
| Red entre negocios (comprobantes aceptados entre clientes) | **Sostenible a largo plazo** | Efecto de red cuando ambos lados usan Coddvisor | Diseño ya previsto (D4); activar con volumen |
| Velocidad normativa (cumplir antes que nadie) | Ventaja de tiempo | La norma es pública y cambia para todos | Reglas con vigencia como datos; contador asesor permanente |
| Protocolo de la caja sin red | Foso técnico medio | Convertir un producto «100% en línea» en uno que vende sin red es caro (informe de arquitectura) | Construir cuando el segmento lo pida, con el contrato ya decidido |

## 17. Estrategia de entrada: dominar el dinero de la pequeña empresa que vende a empresas

### Primero un segmento, después la suite

| Opción | Qué implica | Costo real | Veredicto |
|---|---|---|---|
| A. ERP integral desde el inicio | Diez módulos a la vez, como pedía el MVP original | Equipo grande y meses sin vender; competir de frente con Siigo, Odoo y Defontana en amplitud; el informe de arquitectura lo señaló como el riesgo más alto del plan | No |
| **B. Dominar un segmento con el libro del dinero y ampliar activando** | Cobros, pagos, caja, bancos y contador para un segmento; planilla, multisede y POS completo cuando los pidan | Renunciar por un tiempo a clientes que necesitan planilla, restaurante o varias sedes; riesgo de que el segmento sea más chico de lo supuesto (no está medido) | **Sí** |
| C. Vertical puro de un oficio | Como Restaurant.pe, Doctocliq o Fitco | Techo bajo por país; los verticales visibles ya tienen dueño | No como estrategia; sí su lección: plantillas por rubro y mensaje de oficio |

La evidencia respalda la opción B por tres razones. Los SaaS peruanos que escalaron eligieron un problema concreto y lo resolvieron bien antes de crecer (sección 5); las suites regionales se armaron comprando, no construyendo todo a la vez (Siigo); y la arquitectura de Coddvisor ya permite crecer activando sin migrar (principio 3). La opción B no contradice la ambición de ser un ERP: la ordena. **El ERP integral es el destino del año 3 en adelante, no el punto de partida.**

### Cliente ideal inicial: tres opciones y una recomendación

| Opción | Cliente | Costo real | Ingreso por cliente | Competencia |
|---|---|---|---|---|
| 1. Bodega o minimarket y ferretería con caja que vende sin red (la fase 1 del informe de arquitectura) | Comercio con local, formal o informal | Alto: protocolo de caja sin red, confirmación escrita del PSE sobre el XML generado sin red, pruebas en Android de gama baja | S/ 0 a 50 al mes en la bodega; más en la ferretería | Alta: Wally (S/ 49 más IGV), Treinta, IzipayYa gratis, Yape |
| **2. Pequeña empresa formal que vende sobre todo a otras empresas** | 2 a 20 personas, RER o RMT, factura a crédito, recibe detracciones o retenciones, tiene contador externo | Medio: precisión tributaria confirmada por un contador; universo no medido | S/ 69 a 249 al mes [Hipótesis] | **Baja en el cobro de tres partes**; media en contabilidad |
| 3. El contador como cliente directo | Estudios contables | Medio: competir con Contasis, CONCAR, Starsoft y el plan Contador de Siigo | Pagado por el estudio | Alta |

**Recomendación: la opción 2, con el contador como canal (no como producto).** Es donde el dolor tiene multa (50% de la detracción no depositada), donde el cliente ya paga S/ 180 a 450 al mes por contabilidad, donde la competencia no explica el dinero y donde el costo técnico es menor que el de la caja sin red. La opción 1 no se descarta: se convierte en el segundo frente cuando el producto ya sepa cobrar y pagar, y el contrato de la caja sin red ya decidido (D12 a D15) se mantiene para no cerrar esa puerta.

**El cliente ideal, en concreto** [Hipótesis para validar con 20 a 30 entrevistas]: una empresa de Lima o de una ciudad grande (Bsale ve potencial en La Libertad, Arequipa y Cusco ([Gestión](https://gestion.pe/economia/empresas/empresa-chilena-de-software-crece-en-peru-y-alista-expansion-internacional-noticia/))), en RER o RMT, con ventas de entre unos S/ 300 mil y S/ 5 millones al año, que emite facturas a otras empresas a 15, 30 o 60 días, cobra por transferencia y a veces por Yape, recibe constancias de detracción o comprobantes de retención, paga a proveedores con detracción y tiene un contador externo al que hoy le manda un Excel o una carpeta. Los rubros se eligen entre los trece del catálogo: **dos o tres donde la mayoría de las ventas sean facturas a empresas y parte de ellas esté sujeta a detracción o retención**, algo que el contador debe confirmar rubro por rubro antes de elegir.

### Los problemas que se resuelven primero

En este orden, que sigue al dinero: **(1) cuánto me llega de verdad y quién me debe**, porque una factura se cobra en tres partes y en cuotas; **(2) cuándo vence la detracción y cuánto pago neto** a cada proveedor; **(3) cuánto tengo hoy en cada lugar de dinero**, incluida la cuenta de detracciones que no se puede usar libremente; **(4) qué le mando al contador** a fin de mes; y **(5) vender rápido**, con boleta o factura, desde el celular.

### Propuesta de valor

*«Sepa cuánta plata tiene de verdad, cobre lo que le deben y entréguele el mes a su contador sin digitar, desde el celular y por un precio en soles que no sube sin aviso.»* Tres promesas la vuelven verificable: ninguna detracción vence sin aviso; el cierre de caja cuadra al céntimo con todos los medios de pago; y sus datos son suyos, se exportan completos cuando quiera.

### MVP y qué se posterga

El primer alcance vigente es correcto en qué entra. Lo que se recomienda cambiar es **el orden**: poner antes lo que diferencia y lo que abre el canal.

| Orden | Primer alcance vigente | Orden recomendado | Por qué |
|---|---|---|---|
| Cimientos | Empresa, personas, terceros, productos, lugares de dinero, catálogos con vigencia, motor de asientos | Igual, más el adaptador del PSE u OSE con **precio mayorista por documento firmado** | Sin ese precio, la emisión se come el margen de la micro |
| 1 | Vender y cobrar al contado | **Vender y cobrar a empresas**: factura al crédito con cuotas, cobro en tres partes, «Le deben», recordatorio por WhatsApp, más la venta simple al contado con boleta y la caja del día básica | Es la fila vacía de todos los competidores |
| 2 | Vender al crédito y fiado | **Comprar y pagar**: bandeja de comprobantes, validación, detracción y honorarios, «Usted debe» | Cierra el círculo del dinero |
| 3 | Comprar y pagar | **Para su contador**: paquete del mes, acceso propio, exportación completa | Es el canal; adelantarlo permite vender desde los primeros meses |
| 4 | Cuadrar bancos y ver la plata | Igual | Necesita extractos reales de los bancos de los pilotos |
| 5 | Para su contador | **Caja de mostrador completa y plan gratuito**: fiado con límite, cierre multimedio avanzado, nota de venta para el informal | Segundo frente, cuando el producto ya cobra y paga bien |

**Se posterga**, con la condición que lo reactiva: la caja que vende sin red (cuando el comercio con local sea prioridad comercial); la planilla (cuando al menos un tercio de los clientes la pida, hipótesis de umbral); la multisede y los traslados; el POS completo; el CRM; la tienda en línea y los marketplaces; la guía de remisión (salvo que el segmento despache); el asistente conversacional libre; el constructor visual de reglas; los tableros configurables; y once de los trece rubros.

**La caja que vende sin red merece una decisión aparte**, porque el informe de arquitectura la puso en la primera fase y la presenta como un foso técnico.

| Opción | Costo real | Veredicto |
|---|---|---|
| A. Construirla ahora | Confirmación escrita del PSE u OSE de que firma sin cambios el XML generado sin red, opinión de un tributarista, pruebas en un Android de gama baja, motor de sincronización (PowerSync Pro desde US$ 49 al mes ([PowerSync](https://www.powersync.com/pricing))) y varios meses de ingeniería antes de cobrar al primer cliente | No, salvo que el segmento elegido sea comercio con local |
| **B. Mantener el contrato ya decidido (D12 a D15) y postergar la construcción** | Se pierde por un tiempo a la bodega y la ferretería que venden sin red; el contrato debe probarse con un simulador para que no se vuelva deuda | **Recomendada** |
| C. Abandonarla | Se renuncia al foso técnico que ningún regional tiene | No |

### Modelo de precios

| Opción | Costo real | Veredicto |
|---|---|---|
| **1. Por empresa, en escalones, en soles, contador gratis** | Cubrir el costo de emitir (Nubefact cobra a revendedores un mínimo de S/ 40 al mes por cuenta OSE ([Nubefact](https://www.nubefact.com/ose-para-proveedores)); el precio mayorista por documento está por negociar), el soporte humano (sin estimar) y la infraestructura (centavos por cliente) | **Recomendada** |
| 2. Por usuario | Castiga al dueño que suma vendedores y al contador; el mercado lo castigó en 2026 (alzas de Odoo y Xero) | No |
| 3. Gratis con ingresos por pagos o crédito | Yape y Plin entre personas son gratis y Coddvisor no procesa pagos ni presta (D34); depende de volumen y socios | No al inicio; complemento desde el año 3 |
| 4. El contador paga y revende | Precio mayorista por niveles, como Conta Azul | Complementaria, desde el año 2 |

**Estructura propuesta** [Hipótesis para probar con clientes reales; los montos se guardan como datos con vigencia, nunca en el código]:

| Plan | Para quién | Precio al mes con IGV | Qué incluye |
|---|---|---|---|
| Gratis | NRUS e informal | S/ 0 | Nota de venta, caja del día, fiado, cobros por Yape; sin emisión electrónica; límites de uso |
| Negocio | Micro en RER o RMT | S/ 69 a 99 | Emisión hasta un tope, cobro en tres partes, pagos con detracción, caja, stock básico, tres usuarios y contador gratis |
| Empresa | Pequeña | S/ 179 a 249 | Lo anterior, más bancos, plata proyectada, más usuarios y series, y API |
| Pago anual | Todos | Descuento de unos dos meses | Mitiga la baja, como documenta ChartMogul |

Los montos caen dentro de las bandas observadas: el plan Negocio queda entre un facturador (S/ 70) y Siigo Emprendedor (≈S/ 140) o Alegra Contabilidad (S/ 105 a 152), con más valor en el dinero; el plan Empresa queda por debajo de Siigo Premium (≈S/ 401) y de Bsale con una sucursal (S/ 374). El ingreso medio resultante (S/ 70 a 110) es el que supone el SOM.

### Los primeros 10, 100 y 1.000 clientes

| Hito | Canal | Táctica | Meta para pasar al siguiente | Costo y condición |
|---|---|---|---|---|
| 10 | Dos o tres estudios contables y la red del fundador | Pilotos acompañados en persona; 60 días sin cobro y compromiso de pago después | 5 de 5 cobran sin ayuda una factura con detracción; los contadores reciben el paquete y no piden más | Tiempo del fundador; cero publicidad |
| 100 | 20 a 30 contadores con 3 a 5 clientes cada uno | Programa de contadores v1 (panel gratis); contenido y calculadora pública de detracciones; recomendación con un mes gratis; precio público y prueba sin tarjeta | Baja mensual menor a 5%; costo de adquisición menor a S/ 600 | Una persona de soporte y éxito del cliente; contenido propio |
| 1.000 | 150 a 250 contadores activos; alianzas en el momento del RUC; vitrina de una caja municipal, Mibanco o un banco | Programa con niveles y directorio por provincia; alianza con quien acompaña la inscripción en el RUC [Hipótesis]; plan gratuito como embudo; Lima más Arequipa, La Libertad y Lambayeque | Baja menor a 3%; recuperación del costo de adquisición en menos de 12 meses; más de la mitad de las altas por contadores | Equipo comercial pequeño de socios, no de venta directa |

Los bancos ya probaron cómo llevar software a la pyme: no lo construyen, lo ponen en su vitrina con un aliado y lo atan al crédito (BCP con Wally, Interbank con Efact) ([BCP](https://www.viabcp.com/pymes/otros-servicios/facturacion-electronica)). Las cajas municipales y Mibanco no muestran oferta de software y podrían ser socios más alcanzables [Hipótesis].

### Cómo bajar el costo de adquisición

Con un costo máximo de adquisición de S/ 260 a 950 por cliente (sección 15), la venta directa no cierra. Cinco palancas sí: **el contador**, que trae 10 a 20 clientes con una sola relación; **el propio producto**, porque el estado de cuenta, el enlace de cobro y el recordatorio que recibe el cliente del cliente (otra empresa) muestran a Coddvisor, un bucle que en el segmento de empresas que se facturan entre sí puede ser fuerte [Hipótesis]; **el momento del RUC**, cuando la empresa necesita emitir esa misma semana; **el contenido sobre detracciones y retenciones**, que nadie explica al dueño; y **los planes anuales y las recomendaciones**, que bajan la baja y el costo a la vez. La publicidad pagada se usa solo para probar mensajes.

### Cómo evitar la dependencia de desarrollos a medida

La regla «nada fijo en el código» ya lo resuelve en lo técnico: rubro, régimen, plan, textos y tasas son datos con vigencia, y no existe código por cliente. En lo comercial hacen falta tres reglas más: **no vender proyectos** (lo que un cliente pide entra a la hoja de ruta pública o no entra); **la API y los webhooks son la salida para lo específico**, para que un contador o un técnico integre sin tocar el núcleo; y **medir qué parte de los pedidos de soporte son pedidos de funciones**, porque esa cifra avisa cuándo el producto se está quedando corto para el segmento.

### Cómo competir contra empresas con más recursos

Coddvisor no debe pelear por amplitud ni por capital. Debe elegir **un segmento que a los grandes no les conviene priorizar** (la pequeña empresa que factura a otras en soles y con detracción), **cumplir antes** (las reglas del 1-ene-2027 sobre notas y bajas desde la primera versión), **atender mejor** (soporte humano medido), **ser neutral** entre bancos y billeteras, **darle al contador una economía** que los consolidadores no le dan y **prometer precio** donde los demás suben al renovar. También conviene asumir con realismo que la salida más probable de un SaaS de gestión en la región es la compra por un consolidador (Softland con Ofisis, Siigo con Kame y Bsale, Visma con Talana): mantener datos limpios, métricas por cohortes y contratos sin exclusividades aumenta las opciones, tanto para seguir independiente como para negociar.

### Cuándo expandirse a otros países

| Opción | Cuándo | Costo real | Veredicto |
|---|---|---|---|
| A. Temprano | 2028 | Capital para dos equipos de cumplimiento y soporte; diluye el foco antes de dominar el Perú | Solo en el escenario agresivo |
| **B. Con condiciones** | **2029** | Un segundo paquete de país sobre un núcleo que ya no sabe de países; un equipo pequeño en el destino | **Recomendada** |
| C. Tardía | 2031 o después | La ventana de los consolidadores se cierra; el techo peruano limita el crecimiento | No |

**Condiciones para salir** [Hipótesis de umbral]: alrededor de 1.000 clientes pagadores en el Perú, baja mensual menor a 3%, costo de adquisición recuperado en menos de 12 meses, y la prueba de que el paquete de país funciona (por ejemplo, haber absorbido los cambios del 1-ene-2027 sin tocar el núcleo). **Ecuador es el destino más lógico**: 1.073.524 empresas activas en 2024, el 46% en el régimen simplificado RIMPE ([INEC](https://www.ecuadorencifras.gob.ec/documentos/web-inec/Estadisticas_Economicas/Registro_Empresas_Establecimientos/2024/Semestre_II/Boletin_REEM_2024.pdf)); retención emitida como comprobante electrónico propio y autorización fuera de línea del SRI ([SRI](https://www.sri.gob.ec/facturacion-electronica)), en sintonía con el motor de cobro con retención; dólar como moneda; y Alegra no figura entre sus países. Sus riesgos son reales: el número de empresas cayó 8,6% en 2024, el SRI ofrece un facturador web gratuito desde 2027 y Siigo ya opera allí con Contífico. **Chile** es la alternativa si se busca un ingreso por cliente más alto, en un mercado maduro y denso; **Colombia**, casa de Siigo y Alegra, es la peor opción como segundo país; **México** espera a que el adaptador de autoridad tributaria esté maduro.

### Tres escenarios y una recomendación

Los rangos de clientes salen del SOM de la sección 15; en los escenarios conservador y equilibrado, 2027 queda por debajo de ese SOM porque el plan recomendado dedica el primer semestre a validar. **El costo del equipo no se pudo estimar**: no se obtuvieron salarios de desarrolladores en el Perú [No disponible]. Los montos de capital son referencias de rondas observadas, no recomendaciones de valoración.

| | Conservador | **Equilibrado** | Agresivo |
|---|---|---|---|
| Capital | Ingresos propios y fondos no dilutivos (StartUp Perú asignó S/ 19,2 millones a más de 250 emprendimientos en dic-2025 ([gob.pe](https://www.gob.pe/institucion/proinnovate/noticias/1303313-con-una-inversion-de-s-19-2-millones-impulsamos-emprendimientos-y-empresas-innovadoras-con-alto-potencial-de-crecimiento))) | Además, una ronda semilla del tamaño típico peruano (US$ 0,85 a 1,5 millones) **después** de tener unos 100 clientes pagadores | US$ 5 millones o más de capital extranjero en 2027 o 2028 |
| Foco | Un segmento y dos rubros, Lima | Un segmento, tres rubros, Lima y tres ciudades; canal de contadores | Varios segmentos a la vez (comercio con caja sin red, planilla), venta directa y publicidad |
| Clientes pagadores 2027 / 2029 / 2031 | ~150 / 2.500 / 5.000 | ~300 / ~4.700 / 12.000 a 15.000 | 1.000 / 7.000 / 25.000 |
| Ingreso anual recurrente 2031 | ~S/ 4,2 millones (S/ 70 al mes) | ~S/ 13 a 16 millones (S/ 90 al mes) | ~S/ 33 millones (S/ 110 al mes) |
| Segundo país | No antes de 2031 | Ecuador en 2029, con condiciones | Ecuador y Chile en 2028 |
| Riesgo principal | Que el grupo Siigo cierre la ventana antes de llegar a escala | Ejecutar el canal de contadores | Costo de adquisición mayor que el valor de vida y dispersión; las rondas peruanas rara vez llegan a ese tamaño |

**Recomendación: el escenario equilibrado.** El conservador deja la ventana abierta a los consolidadores; el agresivo exige un capital que el mercado peruano casi no ofrece al software de gestión (sección 3) y empuja a construir varios frentes antes de dominar uno, el error que el informe de arquitectura ya señaló. El equilibrado usa capital solo cuando la economía por cliente está probada y deja la expansión atada a condiciones medibles.

## 18. Hoja de ruta: de diez pilotos a un segundo país en tres años

Las fechas parten del 1 de diciembre de 2026. Cada etapa tiene una condición de salida; si no se cumple, la etapa se alarga en vez de saltarse.

### Por etapa

| Etapa | Producto | Tecnología e infraestructura | Talento | Comercialización | Inversión | Métricas para pasar |
|---|---|---|---|---|---|---|
| **3 meses** (dic-2026 a feb-2027) | Validar el segmento con 20 a 30 entrevistas (dueños y 5 a 10 contadores); un contador confirma cada regla tributaria con su norma; medir las cuatro operaciones de referencia en Alegra, Siigo, Odoo y Bsale; prototipo de «Cobrar» en el celular | Cimientos (aislamiento por cliente, libros, catálogos con vigencia, motor de asientos); adaptador de emisión; reglas de notas y bajas del 1-ene-2027 desde el inicio; respaldo con recuperación a un punto en el tiempo listo para el primer cliente pagante | Fundador y equipo técnico mínimo; contador asesor a tiempo parcial | Lista de 10 pilotos con dos o tres estudios contables; página con precios de prueba | Postular a fondos no dilutivos | Reglas confirmadas (todas); PSE con precio mayorista por escrito; segmento confirmado o corregido |
| **6 meses** (mar a may-2027) | Entregas 1 y 2 en piloto: vender y cobrar a empresas; comprar y pagar con detracción | Importadores de Excel y del facturador anterior; métricas de velocidad en el Android de referencia | Primera persona de soporte y éxito del cliente | 10 pilotos activos; programa de contadores en borrador | Ingresos de los primeros pilotos | 5 de 5 cobran sin ayuda; cero detracciones vencidas; uso semanal de los pilotos |
| **1 año** (jun a nov-2027) | Entrega 3 (paquete del contador) y 4 (bancos y plata proyectada); compras desde el SIRE, el XML o una foto; app móvil completa; guía de remisión si el segmento despacha | Plantillas de extracto de los bancos de los pilotos; bóveda de credenciales (D29); medición de costo de servir por cliente | Segundo desarrollador o diseñador según el cuello de botella medido | Lanzamiento con precio público; 20 a 30 contadores; contenido de detracciones | Semilla si se cumplen las métricas (escenario equilibrado) | 100 a 300 pagadores; baja menor a 5%; costo de adquisición menor a S/ 600; contactos de soporte por cliente en baja |
| **2 años** (2028) | Caja de mostrador completa y plan gratuito; multisede; planilla simple si la pide un tercio de los clientes; conector de IA de solo lectura; plan contable 2026 obligatorio desde el 1-ene-2028 | Caja sin red si el comercio con local pasa a prioridad; conector bancario preparado para las finanzas abiertas (2028) | Equipo de socios contadores; cumplimiento tributario permanente | 150 a 250 contadores; alianza en el momento del RUC; tres ciudades fuera de Lima; índice de cobro mype | Ingresos más semilla | 1.000 a 2.500 pagadores; baja menor a 3%; más de la mitad de las altas por contadores |
| **3 años** (2029) | Agentes acotados de cobranza y conciliación; expediente del negocio para crédito con socios; red entre negocios v1 | Paquete de país Ecuador sobre el mismo núcleo | Equipo pequeño en Ecuador | Piloto en Ecuador con contadores locales | Serie A posible si las cohortes lo justifican | 2.500 a 7.000 pagadores; 50 pilotos en Ecuador; ingreso anual recurrente de S/ 2 a 9 millones |
| **Visión a 5 años** (2031) | El libro del dinero de referencia para la pequeña empresa andina, con planilla, multisede, caja sin red y crédito con socios activables | Dos o tres paquetes de país; celdas por país si la residencia de datos lo exige | — | Más de 1.000 contadores socios | Independencia con opción de alianza o venta | 5.000 a 25.000 pagadores (central 12.000 a 15.000); S/ 4 a 33 millones de ingreso anual recurrente |

### Clasificación de las iniciativas

A = alta, M = media, B = baja. «Imprescindible» significa que sin ella la etapa no cumple su condición; «Espera validación» significa que se construye solo si los clientes la piden o la economía la justifica.

| Iniciativa | Etapa | Impacto | Esfuerzo | Dependencias | Urgencia | Riesgo | Retorno | Diferenciación | Tipo |
|---|---|---|---|---|---|---|---|---|---|
| Confirmación de reglas tributarias por un contador | 3 meses | A | B | Ninguna | A | B | A | M | Imprescindible |
| Precio mayorista de emisión por escrito | 3 meses | A | B | Elegir PSE u OSE | A | M | A | B | Imprescindible |
| Entrevistas de segmento y medición de competidores | 3 meses | A | B | Ninguna | A | B | A | M | Imprescindible |
| Cimientos y reglas de notas y bajas 2027 | 3 meses | A | A | Ninguna | A | M | A | M | Imprescindible |
| Cobrar a empresas en tres partes, con cuotas y «Le deben» | 6 meses | A | M | Cimientos, reglas | A | M | A | **A** | Imprescindible |
| Comprar y pagar con detracción | 6 meses | A | M | Cobrar | A | M | A | A | Imprescindible |
| Recordatorio por WhatsApp | 6 meses | M | B | Cobrar | M | B | M | M | Imprescindible |
| Paquete del contador y panel | 1 año | A | M | Cobrar y pagar | A | B | A | A | Imprescindible |
| Cuadrar bancos con extractos importados | 1 año | M | A | Extractos reales | M | M | M | A | Imprescindible |
| Compras desde el SIRE, el XML o una foto | 1 año | M | A | Bóveda de credenciales | M | M | M | M | Imprescindible |
| App móvil completa | 1 año | A | M | Cobrar | A | M | A | M | Imprescindible |
| Programa de contadores con niveles | 1 a 2 años | A | M | Paquete del contador | A | M | A | A | Imprescindible |
| Guía de remisión electrónica | 1 año | M | M | Segmento que despache | Depende | M | M | B | Espera validación |
| Plan gratuito para el NRUS | 2 años | M | M | Costo de servir medido | B | M | B | M | Espera validación |
| Caja de mostrador sin red | 2 años | A en comercio | A | Confirmación del PSE, pruebas de Android | B | A | M | A | Espera validación |
| Multisede y traslados | 2 años | M | M | Inventario | B | M | M | B | Espera validación |
| Planilla simple de 1 a 25 trabajadores | 2 años | M | A | Pedido de clientes | B | A | M | M | Espera validación |
| Conector de IA de solo lectura | 2 años | M | M | Métricas certificadas | B | M | M | A | Espera validación |
| Índice de cobro mype | 2 años | M | B | ~1.000 clientes | B | B | M | A | Espera validación |
| Agentes de cobranza y conciliación | 3 años | M | M | Historial | B | M | M | M | Espera validación |
| Crédito con socios (expediente del negocio) | 3 años | A | M | Historial, revisión legal | B | A | A | A | Espera validación |
| Paquete de país Ecuador | 3 años | A | A | Condiciones de salida | B | A | A | M | Espera validación |

## 19. Conclusiones y recomendaciones: la vara peruana es baja; la de la región, no

**¿Qué tendría que construir y ejecutar Coddvisor?** Tiene que construir **el libro del dinero de la pequeña empresa peruana**: cobrar una factura en sus tres partes y en cuotas, pagar con la detracción resuelta, cuadrar la caja de todos los medios de pago y el banco, y entregarle el mes al contador, todo desde el celular y sobre la arquitectura ya decidida. Y tiene que ejecutar tres cosas que no son software: **un canal de contadores con economía propia**, **un cumplimiento tributario al día confirmado por un contador** y **un soporte medido** que ningún rival ofrece. Después, activar módulos (caja sin red, planilla, multisede, crédito con socios) a pedido de los clientes, y salir a Ecuador hacia 2029 con condiciones medibles. El hallazgo que cambia la escala de la ambición es este: **la vara para ser una de las empresas de software de gestión más competitivas del Perú es baja**. Los peruanos mejor puntuados no pasan de 5,63 sobre 10, nacieron en el escritorio y no publican precios, y las bases instaladas más grandes que se declaran son de unos 3.000 clientes (Starsoft) y 2.000 (S10); Bsale, con el respaldo de un grupo regional, tenía 1.500. Con 5.000 clientes pagadores en 2031, el escenario bajo, Coddvisor tendría probablemente la mayor base de clientes de software de gestión de origen peruano, si las cifras declaradas por los demás son ciertas [Inferencia]. **La vara regional es otra**: Alegra (6,53) y el grupo Siigo (6,28) combinan apertura, autoservicio, capital y canal, y el grupo Siigo tiene más de US$ 100 millones anunciados para crecer. Coddvisor puede ganar el Perú con foco; para ganar en la región necesita que ese foco se vuelva una ventaja sostenible (canal, historial, neutralidad) antes de que los consolidadores lo copien.

**¿En qué alcanzar, en qué superar y en qué competir con otras reglas?**

| Alcanzar (paridad) | Superar (mejor que todos) | Competir con otras reglas |
|---|---|---|
| Comprobantes con PSE u OSE y las reglas de notas y bajas de 2027 | Cobro de la factura en tres partes, con cuotas y «Le deben» | Neutralidad entre todos los bancos y billeteras: conciliar lo que nadie más muestra |
| Registros cuadrados con el SIRE | Pagos con detracción y ningún vencimiento sin aviso | El contador como socio con panel gratuito, niveles y precio mayorista, sin castigar el volumen |
| App móvil completa | Cierre de caja con varios medios que cuadra al céntimo | Cero desarrollos a medida: configuración como datos y API para lo específico |
| Prueba sin tarjeta ni vendedor | Soporte humano en todos los planes, medido | Captar en el momento en que nace el RUC, antes que el facturador |
| Precio publicado en soles y acceso gratis del contador | Precio garantizado y lo básico en todos los planes | Cobrar por empresa, no por usuario |
| API documentada y webhooks | Correcciones que no borran y actualizaciones que no rompen | Ganar con el cliente que no paga por medio de socios regulados, sin prestar ni retener cobros |
| Lectura de comprobantes y exportación completa | IA en español peruano, medida y publicada, que no bloquea | Publicar datos agregados (índice de cobro mype) como marca |

Lo que esta investigación cambia respecto de las hipótesis iniciales es el lugar de la pelea. **El competidor principal de Coddvisor no es otro ERP: es el cuaderno, la emisión gratuita y la billetera del banco**, y la pelea se decide en el canal (el contador y el momento del RUC) y en el dinero (cobros y pagos), no en la cantidad de módulos. De ahí salen las tres recomendaciones con más consecuencias: cambiar el orden del primer alcance para empezar por el cobro a empresas y adelantar el paquete del contador; postergar la construcción de la caja que vende sin red hasta que el segmento la pida, conservando su contrato; y no esperar que el dueño de la micro informal pague, sino servirle gratis y ganar con la empresa formal y, más adelante, con los socios. Antes de comprometer dinero en cualquiera de ellas, hay que verificar las cifras de la sección 2 en su fuente y medir lo que esta ronda no pudo: cuántas mypes facturan sobre todo a empresas, cuánto paga de verdad el cliente ideal y cuántos pasos toma cobrar una factura con detracción en los productos de la competencia.

## 20. Fuentes y referencias

Todas las fuentes se consultaron entre el 18 y el 30 de noviembre de 2026, casi siempre mediante el extracto que muestra el buscador, sin leer la página completa (sección 2). Después de cada enlace va la fecha de publicación cuando la fuente la muestra, y «s. f.» cuando no la muestra.

**Documentos del proyecto**
- `arquitectura/bases/07-primer-alcance.md` y `arquitectura/bases/01-principios.md` (repositorio de Coddvisor, nov-2026).
- `arquitectura/reports/Arquitectura fundacional de Coddvisor.md` (18-nov-2026), decisiones D1 a D34.
- `arquitectura/reports/Referencia de diseño y primer alcance.md` (nov-2026).
- `arquitectura/research_notes/Mercado ERP y SaaS en Perú/` (diez notas, 30-nov-2026).

**Industria, economía y capital**
- [elruc.pe, empresas de software (CIIU 6201)](https://elruc.pe/actividad/empresas-de-software), s. f.
- [elruc.pe, ficha CIIU 6202](https://elruc.pe/ruc/20505160674-itg-solutions-sociedad-anonima-cerrada), s. f.
- [ruc360, CIIU 6201](https://ruc360.info/ciiu/v4/detalle/6201), s. f.
- [INEI, demografía empresarial I trimestre 2026](https://www.gob.pe/institucion/inei/noticias/1404316-peru-registro-mas-de-89-000-empresas-creadas-entre-enero-y-marzo-de-2026), 2026.
- [INEI, demografía empresarial II trimestre 2026](https://www.gob.pe/institucion/inei/noticias/1443333-inei-mas-de-89-mil-empresas-se-crearon-en-el-peru-en-el-segundo-trimestre-de-2026), 10-sep-2026.
- [INEI, Producción Nacional diciembre 2025](https://m.inei.gob.pe/media/MenuRecursivo/boletines/02-informe-tecnico-produccion-nacional-diciembre-2025.pdf), feb-2026.
- [PROMPERÚ, Panorama de la industria de software 2021](https://recursos.exportemos.pe/boletin/informe-especializado-panorama-industria-software-servicios-informatica-2021.pdf), 2021.
- [PROMPERÚ, Informe de mercado para software 2025](https://repositorio.promperu.gob.pe/server/api/core/bitstreams/71b4b265-a1ee-4d9d-bf4d-7be045db8bdd/content), 2025.
- [PROMPERÚ, tabla de empresas de software 2020–2025](https://repositorio.promperu.gob.pe/bitstreams/71b4b265-a1ee-4d9d-bf4d-7be045db8bdd/download), 2025.
- [Universidad de Lima, tesis sobre la industria de software](https://repositorio.ulima.edu.pe/bitstream/handle/20.500.12724/8664/Trabajo.pdf;jsessionid=60263B5E469FC209FC58BB449FFF3169?sequence=1), 2024.
- [Unión Europea, ficha TI Perú](https://webgate.acceptance.ec.europa.eu/portal9/en/country-assets/pe_it_es.pdf), s. f.
- [Comisión Europea, Access2Markets](https://trade.ec.europa.eu/access-to-markets/en/country-assets/pe_it_es.pdf), dic-2023.
- [ProActivo, 60 fábricas de software](https://proactivo.com.pe/el-peru-ya-cuenta-con-60-fabricas-de-creacion-de-software/), s. f.
- [Clutch, desarrolladores en Lima](https://clutch.co/pe/developers/lima), 2-ago-2026.
- [EMIS, Globant Perú](https://www.emis.com/php/company-profile/PE/Globant_Peru_SAC_en_4149762.html), s. f.
- [La Cámara, empleo especializado en TI](https://lacamara.pe/programacion-y-consultoria-tecnologica-concentran-el-80-del-empleo-especializado-en-ti/), 2025.
- [El Peruano, mercado de servicios TI 2026](https://elperuano.pe/noticia/307104--mercado-de-servicios-tecnologicos-en-peru-alcanzaria-los-us-2184-millones-en-2026), 2026.
- [Sectoriales, gasto TI 2026](https://www.sectoriales.com/el-83-de-las-empresas-peruanas-aumentara-su-gasto-en-ti-en-2026/), 2026.
- [Business Empresarial, encuesta IDC 2026](https://www.businessempresarial.com.pe/peru-entra-en-un-nuevo-ciclo-de-inversion-tecnologica-83-de-las-empresas-aumentara-su-presupuesto-ti-en-2026/), 2026.
- [Computer Weekly, mercado peruano de TI](https://www.computerweekly.com/es/cronica/El-ruido-politico-no-ha-afectado-al-mercado-peruano-de-TI), 2026.
- [IMD, World Digital Competitiveness Ranking 2025](https://imd.widen.net/content/xclarczvwr/pdf/WDCR_Report_2025.pdf), 2025.
- [Andina, ranking de competitividad IMD 2026](https://andina.pe/agencia/noticia-peru-se-mantiene-puesto-60-del-ranking-mundial-competitividad-2026-1081881.aspx), 2-jul-2026.
- [Network Readiness Index 2025, Perú](https://download.networkreadinessindex.org/reports/countries/2025/peru.pdf), 2025.
- [Revista Economía, talento digital](https://www.revistaeconomia.com/peru-acelera-su-perfil-digital-que-tan-preparado-esta-el-talento-peruano-en-2025/), 2025.
- [PressPerú, encuesta de Experis](https://pressperu.com/2026/09/25/expectativas-de-talento-tecnologico-de-experis-el-modelado-de-ia/), 25-sep-2026.
- [El Comercio, inversión en startups](https://elcomercio.pe/economia/dia-1/menos-operaciones-y-mas-capital-concentrado-asi-cambia-el-mercado-de-startups-en-peru-y-america-latina-emprendedores-noticia/), 2026.
- [Gestión, startups e inversión hacia 2027](https://gestion.pe/economia/empresas/startups-en-peru-inversion-ia-y-tendencias-hacia-2027-noticia/), 2026.
- [COFIDE y PECAP, nota de prensa](https://www.cofide.com.pe/wp-content/uploads/2026/06/NP-COFIDE-y-PECAP-presentan-informe.pdf), jun-2026.
- [gob.pe, ProInnóvate y StartUp Perú](https://www.gob.pe/institucion/proinnovate/noticias/1303313-con-una-inversion-de-s-19-2-millones-impulsamos-emprendimientos-y-empresas-innovadoras-con-alto-potencial-de-crecimiento), 3-dic-2025.
- [DPL News, fintech en el Perú](https://dplnews.com/peru-no-suma-fintech-locales-en-2024/), 2024.
- [Gestión, scaleups](https://gestion.pe/economia/empresas/startups-en-peru-scaleups-solo-20-de-startups-en-peru-llega-a-serlo-que-son-y-que-barreras-hay-noticia/), s. f.
- [Gestión, portafolio de Endeavor](https://gestion.pe/economia/empresas/startups-en-peru-endeavor-pone-la-mira-en-mineria-agro-y-biodiversidad-noticia/), s. f.
- [El Comercio, CAF y capital para startups](https://elcomercio.pe/economia/peru/redes-mentalidad-y-tecnologia-la-formula-para-que-tu-startup-conquiste-fondos-de-inversion-peru-business-fest-caf-xerticalai-noticia/), s. f.
- [Ecosistema Startup, producto regionalizable](https://ecosistemastartup.com/?p=82717), s. f.
- [AWS, ubicación en Lima](https://aws.amazon.com/about-aws/whats-new/2023/03/aws-edge-location-peru), mar-2023.
- [Andina, exportación de servicios](https://andina.pe/agencia/noticia-peru-service-summit-impulsa-exportaciones-las-pymes-servicios-956256.aspx), s. f.
- [El Peruano, gasto en IA](https://elperuano.pe/noticia/300840-mercado-de-inteligencia-artificial-en-peru-creceria-20-anual-hasta-2027), s. f.
- [El Peruano, ciberseguridad](https://elperuano.pe/noticia/278241-sector-financiero-impulsa-el-mercado-de-ciberseguridad-en-el-peru), s. f.

**SaaS y verticales**
- [Perú Retail, Restaurant.pe](https://www.peru-retail.com/transformacion-digital-permite-a-restaurantes-vender-hasta-un-40-mas/), 2022.
- [Infomercado, Restaurant.pe](https://infomercado.pe/restaurant-pe-la-plataforma-que-transforma-la-gestion-gastronomica-en-el-peru/), s. f.
- [Infomercado, puesta en marcha de Restaurant.pe](https://infomercado.pe/restaurante-pe-el-software-que-revoluciono-la-gestion-del-mundo-gastronomico/), s. f.
- [ALICIA, tesis sobre permanencia de clientes de Restaurant.pe](https://alicia.concytec.gob.pe/vufind/index.php/Record/RULI_27cd2c59ce406b838170c93cae29a020), s. f.
- [Trustpilot, Restaurant.pe](https://au.trustpilot.com/review/restaurant.pe), consultado 30-nov-2026.
- [Essence, software para restaurantes](https://essence.pe/los-10-mejores-software-para-restaurantes-en-peru/), 2026.
- [Infomercado, Doctocliq en 12 países](https://infomercado.pe/doctocliq-el-software-creado-por-tres-peruanos-ahora-esta-presente-en-12-paises-290922-cch/), 29-sep-2022.
- [Pabau, precios de Doctocliq](https://pabau.com/es/blog/precios-de-doctocliq/), s. f.
- [Forbes Perú, Fitco](https://forbes.pe/negocios/2021-12-10/fitco-entrena-para-convertirse-en-una-fintech-de-bienestar/), 10-dic-2021.
- [Forbes México, Fitco](https://forbes.com.mx/?p=526773), s. f.
- [Appvizer, Sperant](https://www.appvizer.es/relacion-cliente/software-crm/crm-inmobiliario-sperant), s. f.
- [Yespress, Kashio](https://yespress.io/kashio), s. f.
- [Forbes Perú, YaVendió](https://forbes.pe/negocios/2025-02-27/yavendio-levanto-ronda-presemilla-de-us850-000-y-espera-multiplicar-por-ocho-sus-ingresos-en-2025/), 27-feb-2025.
- [DF, Equip](https://www.df.cl/peru/startup-peruana-equip-levanta-us-1-4-millones-para-escalar-su), ago-2025.
- [Forbes Perú, BlueSpace](https://forbes.pe/negocios/2026-06-17/esta-startup-peruana-de-escritorios-virtuales-cerro-una-ronda-de-us15-millones-asi-planea-expandir-su-negocio-en-latinoamerica/), 17-jun-2026.
- [Gestión, estrategia de Buk](https://gestion.pe/economia/empresas/la-estrategia-de-buk-elevar-market-share-en-peru-y-expansion-hacia-el-sur-noticia/), may-2026.
- [Buk, blog](https://www.buk.pe/blog/por-que-buk-es-el-software-de-rrhh-favorito-de-las-empresas-peruanas), s. f.
- [Forbes Perú, Talana](https://forbes.pe/negocios/2026-05-13/asi-es-como-la-hr-tech-talana-busca-capitalizar-el-adios-al-excel-para-la-gestion-de-personas-en-peru/), 13-may-2026.
- [Descubre, GeoVictoria](https://www.descubre.vc/noticia/geovictoria-revoluciona-el-marcaje-laboral-en-per-mediante-whatsapp-2026-10-13), 13-oct-2026.
- [Runa, alternativas a Buk](https://runahr.com/pe/recursos/comparativas/alternativas-a-buk-en-peru/), 2026.
- [Runa, software de planilla en el Perú](https://runahr.com/pe/recursos/salario/software-de-planilla-en-peru/), 28-oct-2026.
- [G2, precios de Kommo](https://www.g2.com/products/kommo/pricing), s. f.
- [SleekFlow, comparación con Kommo](https://sleekflow.io/blog/kommo-comparison.md), s. f.
- [Capterra España, Fudo](https://www.capterra.es/software/1023879/fudo), s. f.
- [Fudo Perú](https://fu.do/es-pe/), s. f.
- [The Standard CIO, Softland compra Ofisis](https://thestandardcio.com/2012/09/28/grupo-softland-adquiere-la-compania-peruana-ofisis), 28-sep-2012.

**ERP y competidores**
- [Forbes Chile, Siigo compra Bsale](https://forbes.cl/negocios/2026-10-08/siigo-adquiere-la-firma-chilena-bsale-y-anuncia-inversiones-por-us100-millones-en-latinoamerica/), 8-oct-2026.
- [Halcones y Palomas, Siigo y Bsale](https://halconesypalomas.com/2026/10/01/siigo-adquirio-la-chilena-bsale-suma-software-de-ventas-a-soluciones-de-contabilidad-y-anuncia-us100-millones-para-crecer-en-latinoamerica/), 1-oct-2026.
- [Valora Analitik, Siigo compra Kame](https://www.valoraanalitik.com/el-software-conteble-siigo-adquiere-a-empresa-chilena-kame/), 3-jun-2025.
- [Ecosistema Startup, ingresos de Siigo](https://ecosistemastartup.com/?p=115848), 2026.
- [Semana, Siigo y los contadores](https://www.semana.com/economia/empresas/articulo/siigo-el-netflix-de-los-contadores-que-ya-tiene-13-millones-de-clientes/202600/), 2026.
- [Siigo Perú](https://www.siigo.com/peru/), consultado 18-nov-2026.
- [Siigo Perú, precios](https://www.siigo.com/pe/precios-siigo/), consultado 30-nov-2026.
- [Siigo, funcionalidades de IA](https://www.siigo.com/funcionalidades-ia/), s. f.
- [Siigo, promociones](https://www.siigo.com/promociones), s. f.
- [Siigo, recibo de caja](https://www.siigo.com/recibo-de-caja/), s. f.
- [Siigo, prueba gratis](https://www.siigo.com/prueba-gratis), s. f.
- [La República, Bsale en el Perú](https://larepublica.pe/economia/2025/09/04/bsale-busca-digitalizar-a-2000-pymes-en-peru-y-facturar-us15-millones-en-2025-hnews-136872), 4-sep-2025.
- [Gestión, Bsale crece en el Perú](https://gestion.pe/economia/empresas/empresa-chilena-de-software-crece-en-peru-y-alista-expansion-internacional-noticia/), abr-2026.
- [Bsale, preguntas frecuentes](https://www.bsale.com.pe/sheet/faq-bsale), consultado 30-nov-2026.
- [Bsale, precios](https://www.bsale.com.pe/sheet/precios), consultado 30-nov-2026.
- [Bsale, plan Full](https://www.bsale.com.pe/product/bsale-plan-full), consultado 30-nov-2026.
- [Bsale, Yape en el negocio](https://www.bsale.com.pe/article/por-que-tener-yape-empresa-en-tu-negocio), s. f.
- [Bsale, documentación de API](https://docs.bsale.dev/pedidos-web), s. f.
- [Alegra, desarrolladores](https://developer.alegra.com/reference/ingresos), s. f.
- [PR Newswire, Alegra MCP en México](https://www.prnewswire.com/mx/comunicados-de-prensa/alegra-revoluciona-la-gestion-contable-en-mexico-contadores-y-empresarios-ya-pueden-consultar-sus-finanzas-en-tiempo-real-usando-su-ia-favorita-302794164.html), 2026.
- [La Cámara, Alegra en el Perú](https://lacamara.pe/?p=3197), s. f.
- [Ecosistema Startup, usuarios de Alegra](https://ecosistemastartup.com/?p=80506), 12-may-2026.
- [CB Insights, Alegra](https://www.cbinsights.com/company/alegra/financials), s. f.
- [Alegra Perú, precios de facturación](https://www.alegra.com/peru/factura-electronica/precios/), indexada ~ene-2026.
- [Alegra Perú, precios de contabilidad](https://alegra.com/peru/contabilidad/precios/), indexada ~ene-2026.
- [Alegra, crear y aplicar detracciones](https://ayuda.alegra.com/per/crea-y-aplica-detracciones), s. f.
- [GuíadeSoftware, Alegra](https://www.guiadesoftware.com/software/alegra), mar-2026.
- [GuíadeSoftware, Siigo](https://www.guiadesoftware.com/software/siigo), abr-2026.
- [GuíadeSoftware, Defontana](https://www.guiadesoftware.com/software/defontana), 11-nov-2026.
- [Revista Economía, IA agéntica de Defontana](https://www.revistaeconomia.com/defontana-lanza-erp-con-ia-agentica-que-automatiza-hasta-el-80-de-tareas-operativas/), may-2026.
- [La República, nota de prensa de Defontana](https://larepublica.pe/nota-de-prensa/2025/12/15/defontana-alista-despliegue-de-soluciones-con-ia-para-duplicar-sus-operaciones-al-2026-870840), 15-dic-2025.
- [Defontana, guía de POS](https://intercom.help/defontanaerp/es/articles/15089441-guia-punto-de-venta-pos-operacion-diaria-y-gestion-de-inventario), s. f.
- [Softland Perú, software ERP](https://softland.com/pe/software-erp-gestion-empresarial/), 7-abr-2026.
- [Softland Perú, Ofisis ERP](https://softland.com/pe/productos/ofisis-erp/), s. f.
- [Zoho Community, facturación electrónica en el Perú](https://help.zoho.com/portal/en/community/topic/e-invoicing-facturacion-electronica-in-peru-sunat-authority), s. f.
- [Odoo, precios](https://www.odoo.com/pricing), consultado 18-nov-2026.
- [Odoo, planes](https://www.odoo.com/pricing-plan), consultado 18-nov-2026.
- [Odoo 19, localización peruana](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/peru.html), consultado 30-nov-2026.
- [Odoo 18, actualizar una base personalizada](https://www.odoo.com/documentation/18.0/developer/howtos/upgrade_custom_db.html), s. f.
- [Odoo Apps, OdooFact v19](https://apps.odoo.com/apps/modules/19.0/l10n_pe_edi_odoofact), s. f.
- [Odoo, socio OZ Solutions](https://www.odoo.com/partners/oz-solutions-s-a-c-4378126), s. f.
- [Brussels Times, valoración y alza de Odoo](https://www.brusselstimes.com/2332306/odoo-announces-e10-billion-valuation-and-a-partial-price-increase), sep-2026.
- [FrenchWeb, modelo de Odoo](https://www.frenchweb.fr/le-modele-anti-startup-odoo-20-ans-de-croissance-a-50-sans-outbound-sans-dette-sans-exit/453677), s. f.
- [Forbes Perú, gerente de SAP para Perú y Ecuador](https://forbes.pe/negocios/2025-09-05/ignacio-pascual-fue-nombrado-nuevo-gerente-general-de-sap-para-peru-y-ecuador), 5-sep-2025.
- [SAP News, Minas Buenaventura](https://news.sap.com/latinamerica/2026/05/minas-buenaventura-acelera-su-transformacion-digital-con-sap/), may-2026.
- [SAP News, SAP Connect Day y Pacasmayo](https://news.sap.com/latinamerica/2026/04/sap-connect-day-impulsando-la-proxima-generacion-de-negocios/), abr-2026.
- [SAP News, BCP y Auna](https://news.sap.com/latinamerica/2025/10/empresas-peruanas-aceleran-adopcion-de-la-ia/), oct-2025.
- [Petroperú, contrataciones futuras](https://convocatorias.petroperu.com.pe/Storage/tbl_contrataciones_futuras/fld_1461_Documentos_del_proceso_file/512-k4Ql5On2Um3Ht5T.pdf), s. f.
- [SAP, Document Compliance para el Perú](https://blogs.sap.com/2020/05/21/sap-document-compliance-for-peru-faq-on-ubl-2.1-and-ose/), 21-may-2020.
- [SAP, nota técnica sobre extractos bancarios](https://userapps.support.sap.com/sap/support/knowledge/en/3547712), s. f.
- [SAP, IA del primer trimestre de 2026](https://news.sap.com/2026/04/sap-business-ai-release-highlights-q1-2026/), abr-2026.
- [SAP, perfil de XPLORA Group](https://www.sap.com/partners/profile/xplora-group), s. f.
- [SAP, localización de ByDesign](https://blogs.sap.com/2018/08/01/localization-at-sap-business-bydesign-frequently-asked-questions/), 1-ago-2018.
- [Microsoft Learn, disponibilidad de Business Central por país](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/compliance/apptest-countries-and-translations), s. f.
- [AppSource, facturación electrónica Perú de LLB](https://appsource.microsoft.com/en-us/product/web-apps/PUBID.llbusinesssolutionsllc1580159119255%7CAID.llb_fe_pe_bc%7CPAPPID.2939b259-52ce-41e6-b27d-69f37ab9a321), s. f.
- [Microsoft Learn, localización del Perú en Finance](https://learn.microsoft.com/en-us/dynamics365/release-plan/2025wave1/finance-supply-chain/dynamics365-finance/expand-localization-latam-countries-peru), 2025.
- [Microsoft Learn, agente de cuentas por pagar](https://learn.microsoft.com/en-us/dynamics365/business-central/payables-agent), 2026.
- [Microsoft Learn, plan de Business Central 2026](https://learn.microsoft.com/en-us/dynamics365/release-plan/2026wave1/smb/dynamics365-business-central/planned-features), 2026.
- [erpsoftwareblog, Business Central y SUNAT](https://erpsoftwareblog.com/2026/09/business-central-peru-understanding-sunats-cpe-pse-and-ose-model/), sep-2026.
- [Portal ERP, LatamReady en el ERP Summit Perú](https://portalerp.com/pe/noticia/latamready-confirma-participacion-en-el-erp-summit-peru-2025), 2025.
- [LatamReady, funciones para el Perú](https://latamready.qwilr.com/NetSuite-Peru-LatamReady-Features-YHa0xbvQhejP), s. f.
- [Oracle, impuestos del Perú en NetSuite](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_N1949362.html), s. f.
- [Portal ERP, Entel Digital y NetSuite](https://portalerp.com/pe/noticia/entel-digital-expande-a-peru-su-servicio-de-erp-netsuite), 2025.
- [Versich, resumen de SuiteWorld 2026](https://versich.com/blog/netsuite-suiteworld-2026-recap/), 2026.
- [IT Brief, NetSuite Next](https://itbrief.com.au/story/oracle-netsuite-rolls-out-netsuite-next-in-north-america), 2026.
- [Comunidad Oracle, alza de 100% al renovar](https://community.oracle.com/netsuite/english/discussion/4215608/time-to-renew-my-netsuite-contract-wait-what-100-price-increase), s. f.
- [Comunidad Oracle, nuevos precios de renovación](https://community.oracle.com/netsuite/english/discussion/4217048/new-renewal-prices), s. f.
- [Gartner, riesgos de licencias de NetSuite](https://www.gartner.com/en/documents/6527602), may-2025.
- [S10, historia](https://www.s10peru.com/historia/), s. f.
- [S10, contabilidad](https://www.s10peru.com/contabilidad/), s. f.
- [S10, nuestro grupo](https://www.s10peru.com/nuestro-grupo/), s. f.
- [S10, facturación electrónica](https://www.s10peru.com/facturacion-electronica/), s. f.
- [SUNAT, informe técnico sobre S10](https://www.sunat.gob.pe/cuentassunat/adquisiciones/ley28612/2023/1U4100/informe-025-2023-1U4100.pdf), 2023.
- [UCV, estudio del módulo logístico de S10](https://cris.ucv.edu.pe/es/publications/m%C3%B3dulo-log%C3%ADstico-del-sistema-s10-erp-y-el-proceso-log%C3%ADstico-un-es/), 2023.
- [Brandfetch, Starsoft](https://brandfetch.com/starsoft.com.pe.md), s. f.
- [LinkedIn, Starsoft](https://pe.linkedin.com/company/starsoft-peru), s. f.
- [Starsoft, productos](https://www.starsoft.com.pe/productos.php), s. f.
- [ComparaSoftware, Starsoft Gold Edition](https://www.comparasoftware.com/starsoft-gold-edition), s. f.
- [SUNAT, padrón de PSE](https://www.sunat.gob.pe/orientacion/padrones/pse/ProveedoresServiciosElectronicos-PSE.pdf), s. f.
- [La Cámara, CONCAR de Real Systems](https://lacamara.pe/?p=283), s. f.
- [Portal ERP, leasing de Real Systems](https://portalerp.com/pe/noticia/real-systems-presentara-su-modelo-leasing-de-software-en-el-erp-summit-peru), abr-2025.
- [Real Systems, temario CONCAR CB básico](https://realsystems.com.pe/wp-content/uploads/2021/07/1.TEMARIO-CONCAR-CB-BASICO.pdf), 2021.
- [Ecosistema Startup, Darwin IA de Contasis](https://ecosistemastartup.com/contasis-lanza-darwin-ia-70-menos-tareas-para-contadores/), 26-sep-2026.
- [contasis.net, página indexada](https://contasis.net/software-contable/), observada el 30-nov-2026.
- [UPN, tesis sobre Contasis](https://repositorio.upn.edu.pe/bitstream/handle/11537/36794/Vigo%20Quito%20Nancy%20Lizeth.pdf?sequence=1), 2022.
- [Agraria, Nisira](https://agraria.pe/noticias/software-de-gestion-un-paso-mas-al-desarrollo-sostenible-889), 11-nov-2010.
- [Nisira ERP](https://www.nisira.com.pe/nisira-erp.html), s. f.
- [Clutch, Royal Systems (Spring ERP)](https://clutch.co/profile/royal-systems-sac-0), s. f.
- [La Cámara, GATO ERP](https://lacamara.pe/gato-erp-es-elegido-como-uno-de-los-ganadores-del-concurso-startup-peru-11g-2/), s. f.
- [KELUA](https://kelua.app/erp-en-la-nube-peru), s. f.
- [Statista, ERP en América Latina](https://www.statista.com/outlook/tmo/software/enterprise-software/enterprise-resource-planning-software/latam), 2025.
- [Statista, ERP en el Perú](https://statista.com/outlook/tmo/software/enterprise-software/enterprise-resource-planning-software/peru), s. f.
- [Grand View Research, ERP en América Latina](https://www.grandviewresearch.com/horizon/outlook/erp-software-market/latin-america), 2025.

**Demanda, mype y regulación**
- [PRODUCE, mipyme 2024](https://www.gob.pe/institucion/produce/noticias/1299194-numero-de-mipyme-en-peru-ascendio-a-2-33-millones-al-cierre-del-2024-alcanzando-un-crecimiento-de-1-6), nov-2025.
- [PRODUCE, Las Mipyme en Cifras 2024](https://www.producempresarial.pe/wp-content/uploads/2025/11/La-Mipyme-en-Cifras-2024_.pdf), nov-2025.
- [Infobae, estratos de empresas](https://www.infobae.com/peru/2026/01/22/si-eres-microempresario-y-no-pagas-impuestos-asi-sera-el-curso-del-congreso-para-evitar-sanciones-de-sunat-y-sin-cambiar-de-razon-social/), 22-ene-2026.
- [Expreso, ventas de las mipyme](https://www.expreso.com.pe/economia/las-mipyme-formales-suman-2-33-millones-y-crecen-1-6-en-2024-produce-presenta-cifras-ministerio-de-la-produccion-actividad-empresarial-noticia/1243445/), nov-2025.
- [DFK Perú, evolución de regímenes](https://dfk.pe/diez-anos-despues-que-nos-dice-la-evolucion-del-rusrer-y-mype-tributario/), s. f.
- [La República, cambios al Nuevo RUS](https://larepublica.pe/economia/2026/08/26/nuevo-rus-mef-anuncia-cambios-en-el-regimen-que-usan-mas-de-2-millones-de-contribuyentes-hnews-2205892), 26-ago-2026.
- [Infomercado, reforma del RUS y el RER](https://infomercado.pe/mef-alista-cambios-al-rus-y-al-rer-tras-mas-de-30-anos-sin-actualizarse/), 2026.
- [SUNAT, proyección de emisores electrónicos](https://www.gob.pe/institucion/sunat/noticias/1024973-sunat-proyecta-recaudar-mas-de-172-mil-millones-de-soles-en-el-ano-2025), sep-2024.
- [SUNAT, Nota de Prensa 044-2026](https://www.sunat.gob.pe/salaprensa/2026/julio/NotaPrensaN0442026.doc), jul-2026.
- [El Peruano, empresas con planilla](https://www.elperuano.pe/noticia/266617-maurate-empleo-formal-privado-crecio-71-en-enero-del-2025), 2025.
- [ComexPerú, reporte de mypes 2024](https://comex-assets.s3.amazonaws.com/comex-assets/web/posts/9750/reporte-mypes-2024.pdf), 2025.
- [ComexPerú, mypes y ENAHO 2025](https://www.comexperu.org.pe/articulo/nuevas-medidas-para-las-mypes-que-retos-quedan-pendientes), 2026.
- [VOZ.PE, diagnóstico de formalización](https://voz.pe/social/article/48044), 29-ago-2026.
- [Ganamás, cierre de mipyme](https://revistaganamas.com.pe/dos-de-cada-tres-mipyme-cierran-antes-de-diez-anos-en-el-peru/), s. f.
- [Ganamás, digitalización de mypes](https://revistaganamas.com.pe/produce-las-mype-que-se-digitalizan-pueden-incrementar-sus-ventas-hasta-en-25/), s. f.
- [INEI, TIC en las empresas 2017](https://www.inei.gob.pe/media/MenuRecursivo/publicaciones_digitales/Est/Lib1719/libro.pdf), 2019.
- [INEI, TIC en los hogares II trimestre 2026](https://www.inei.gob.pe/media/MenuRecursivo/boletines/boletin-tic-iit2026.pdf), 2026.
- [LACCEI, ERP en pymes agroindustriales](https://laccei.org/LEIRD2025-Cartagena/full-papers/Contribution_467_final_a.pdf), 2025.
- [Ministerio de Economía de Chile, encuesta TIC](https://www.economia.gob.cl/wp-content/uploads/2020/07/Informe-de-Resultados-Encuesta-TIC.pdf), 2020.
- [Tu Estudio Contable, precios de contador](https://www.tuestudiocontable.com/precios-contador/), 2026.
- [RM Servicontad, cuánto cobra un contador](https://www.rmservicontad.com/blog/cuanto-cobra-un-contador-en-peru/), s. f.
- [Revista Economía, contadores colegiados](https://www.revistaeconomia.com/?p=56073), s. f.
- [Semanario Expresión, contadores de Lambayeque](https://semanarioexpresion.com/Presentacion/noticia2.php?categoria=Columnas&noticia=2942&edicionbuscada=1317), s. f.
- [TuCambista, tipo de cambio del 17-nov-2026](https://tucambista.pe/noticias/dolares-a-soles-17-noviembre-2026), 17-nov-2026.
- [SUNAT, RS 000075-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000075-2026.pdf), 2026.
- [SUNAT, RS 000048-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000048-2026.pdf), 26-mar-2026.
- [SUNAT, RS 000143-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000143-2026.pdf), 2026.
- [SUNAT, RS 000392-2025](https://www.sunat.gob.pe/legislacion/superin/2025/000392-2025.pdf), 2025.
- [SUNAT, RS 000125-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000125-2026.pdf), 2026.
- [SUNAT, RSNATI 000041-2026](https://www.sunat.gob.pe/legislacion/superAdjunta/rsnati/2026/rsnati-000041-2026.pdf), 2026.
- [SUNAT, cartilla de detracciones](https://orientacion.sunat.gob.pe/sites/default/files/inline-files/Cartilla_detracciones.pdf), 2019.
- [SUNAT, Informe 039-2022 sobre bancarización](https://www.sunat.gob.pe/legislacion/oficios/2022/informe-oficios/i039-2022-7T0000.pdf), 2022.
- [El Peruano, Plan Contable General Empresarial 2026](https://busquedas.elperuano.pe/dispositivo/NL/2550786-1), 1-sep-2026.
- [El Peruano, ruta de finanzas abiertas de la SBS](https://elperuano.pe/noticia/298729-sbs-fija-ruta-regulatoria), oct-2026.
- [El Peruano, liquidación a comercios](https://busquedas.elperuano.pe/dispositivo/NL/2561268-1), 2026.
- [Infobae, Circular 0026-2026 del BCRP](https://www.infobae.com/peru/2026/10/04/compras-en-la-bodega-con-qr-el-bcr-acaba-de-cambiar-las-reglas-sobre-como-se-procesan-los-pagos/), 4-oct-2026.
- [La Cámara, estándar QR Perú](https://lacamara.pe/bcrp-aprueba-estandar-qr-peru-para-facilitar-pagos-digitales/), 2026.
- [Infobae, Yape y Plin como comprobantes](https://www.infobae.com/peru/2026/05/18/sunat-busca-que-pagos-por-yape-y-plin-sean-comprobantes-electronicos-billeteras-advierten-retorno-inminente-al-efectivo/), 18-may-2026.
- [Sovos, RS 000048-2026](https://sovos.com/es/cambios-regulatorios/iva/peru-boleta-venta-electronica-rs-000048-2026-sunat/), 2026.
- [Perú Software, guía de remisión 2026](https://perusoftware.net.pe/blog/actualizacion-facturacion-electronica-sunat-1-agosto-2026), 2026.
- [INEC Ecuador, Boletín REEM 2024](https://www.ecuadorencifras.gob.ec/documentos/web-inec/Estadisticas_Economicas/Registro_Empresas_Establecimientos/2024/Semestre_II/Boletin_REEM_2024.pdf), oct-2025.
- [SRI Ecuador, facturación electrónica](https://www.sri.gob.ec/facturacion-electronica), s. f.

**Pagos y sustitutos**
- [SUNAT, App Emprender](https://emprender.sunat.gob.pe/acciones-contribuyente/formalizacion/app-emprender), s. f.
- [SUNAT, SEE-SOL](https://cpe.sunat.gob.pe/sistema_emision/see_sol), s. f.
- [Interbank, alianza con Efact](https://interbank.pe/negocios/alianza-efact), s. f.
- [Nubefact, precios](https://www.nubefact.com/precios), consultado 18-nov-2026.
- [Nubefact, OSE para proveedores](https://www.nubefact.com/ose-para-proveedores), s. f.
- [kom.pe, costos de facturación electrónica](https://kom.pe/factura-boleta-electronica-tienda-online-peru/), s. f.
- [ComparaSoftware, Emito](https://www.comparasoftware.com/emito), s. f.
- [Wally, precios](https://soluciones.miwally.com/precios/), s. f.
- [BCP, facturación electrónica para pymes](https://www.viabcp.com/pymes/otros-servicios/facturacion-electronica), s. f.
- [Treinta](https://treinta.co/), s. f.
- [Gestión, Yape con 17 millones de usuarios activos](https://gestion.pe/tu-dinero/yape-alcanza-los-17-millones-de-usuarios-activos-en-que-se-enfocara-ahora-noticia/), 16-nov-2026.
- [El Peruano, negocios afiliados a Yape](https://elperuano.pe/notas-suplemento/articulo/192-billeteras-digitales-herramientas-educativas), s. f.
- [Infobae, Yape en Bolivia](https://www.infobae.com/peru/2026/01/22/yape-apuesta-por-bolivia-dara-financiamiento-a-micronegocios-y-busca-expansion-hacia-otros-paises-en-latinoamerica/), 22-ene-2026.
- [Yape, comisiones](https://www.yape.com.pe/preguntas-frecuentes/enviar-y-recibir-yapeos/yape-cobra-comisiones), s. f.
- [IzipayYa, cuenta de negocios](https://iziya.pe/empresas/), ~2025.
- [GuíadeSoftware, pasarelas de pago en el Perú](https://www.guiadesoftware.com/blog/mejor-pasarela-pago-peru), nov-2026.
- [BCRP, Informe del Sistema de Pagos y Fintech 2025](https://www.bcrp.gob.pe/docs/sistema-de-pagos/reportes/2025/informe-sistema-de-pagos-y-fintech-2025-1.pdf), 2025.
- [Gestión, WhatsApp cobrará por mensaje](https://gestion.pe/economia/empresas/whatsapp-cobrara-por-mensaje-a-empresas-como-impactara-en-sus-ventas-y-atencion-al-cliente-noticia/), 2026.
- [Loyverse, trabajo sin conexión](https://help.loyverse.com/help/offline-work-of-pos), s. f.

**Voz del cliente**
- [Google Play, Alegra](https://play.google.com/store/apps/details?id=co.alegra.app&hl=en_US), consultado 30-nov-2026.
- [Trustpilot, Alegra](https://ca.trustpilot.com/review/alegra.com), consultado 30-nov-2026.
- [Google Play, SiigoApp](https://play.google.com/store/apps/details/SiigoApp?id=com.siigoapp&hl=es_GT), consultado 30-nov-2026.
- [App Store Colombia, SiigoApp](https://apps.apple.com/co/app/siigoapp/id1490432065), consultado 30-nov-2026.
- [Capterra, Siigo](https://www.capterra.com/p/209269/Siigo/reviews/), consultado 30-nov-2026.
- [App Store, Bsale App](https://apps.apple.com/app/id6498314695), consultado 30-nov-2026.
- [App Store Chile, Bsale App](https://apps.apple.com/cl/app/bsale-app/id6498314695), consultado 30-nov-2026.
- [App Store Perú, Bsale App](https://apps.apple.com/pe/app/bsale-app/id6498314695?uo=2), consultado 30-nov-2026.
- [Capterra, Odoo](https://www.capterra.com/p/135618/Odoo/reviews/), consultado 30-nov-2026.
- [Capterra, reseñas de dos estrellas de Odoo](https://www.capterra.com/p/135618/Odoo/reviews/?rating=2), consultado 30-nov-2026.
- [Gartner Peer Insights, Odoo](https://www.gartner.com/reviews/market/material-requirements-planning-mrp-software/vendor/odoo), consultado 30-nov-2026.
- [G2, SAP Business One](https://www.g2.com/products/sap-business-one), consultado 30-nov-2026.
- [Capterra, SAP Business One](https://www.capterra.com/p/153505/SAP-Business-One/), consultado 30-nov-2026.
- [Capterra, reseñas de SAP Business One](https://capterra.com/p/214667/SAP-Business-One/reviews/), consultado 30-nov-2026.
- [G2, Business Central frente a NetSuite](https://www.g2.com/compare/microsoft-microsoft-dynamics-365-business-central-vs-netsuite), consultado 30-nov-2026.
- [G2, NetSuite](https://www.g2.com/products/netsuite/reviews_and_filters), consultado 30-nov-2026.
- [Capterra España, Defontana](https://www.capterra.es/software/196372/defontana-erp), consultado 30-nov-2026.
- [Reclamos.cl, Defontana](https://www.reclamos.cl/empresa/defontana), 2017 a 2025.
- [Google Play, Yape](https://play.google.com/web/store/apps/details?id=com.bcp.innovacxion.yapeapp&hl=en_US), consultado 30-nov-2026.
- [App Store Perú, Yape](https://apps.apple.com/pe/app/yape/id1147249919), consultado 30-nov-2026.
- [Google Play, Treinta](https://play.google.com/store/apps/details?id=com.treintaapp&hl=en_US), consultado 30-nov-2026.

**Benchmarking internacional**
- [Xero, informe anual del año fiscal 2026](https://announcements.asx.com.au/asxpdf/20260514/pdf/06zkqxbympw940.pdf), 14-may-2026.
- [FNArena, resultado de Xero](https://fnarena.com/index.php/2026/05/20/ai-anxiety-continues-post-xeros-strong-result/), 20-may-2026.
- [Xero, novedades de IA en Xerocon London](https://www.xero.com/hk/media-releases/xero-announces-new-ai-innovations-xerocon-london/), 8-jul-2026.
- [Xero, programa de socios](https://www.xero.com/uk/partners/), s. f.
- [Xero, 1.000 apps](https://blog.xero.com/news-events/celebrating-1000-apps/), 2021 (actualizada dic-2025).
- [Accountants Daily, alzas de Xero](https://www.accountantsdaily.com.au/technology/22732-xero-price-hike-has-some-accountants-looking-fo), 2026.
- [Intuit, informe anual del año fiscal 2026](https://www.sec.gov/Archives/edgar/data/0000896878/000089687826000057/intu015764-ars.pdf), 2026.
- [Intuit, guion del cuarto trimestre del año fiscal 2026](https://investors.intuit.com/_assets/_64f3415e6601d7a94d9a083d8f6622dc/intuit/db/946/10378/webcast_transcript/Q4+FY26+Earnings+Script.pdf), ago-2026.
- [Zacks, captación de clientes de Intuit](https://www.zacks.com/stock/news/2980323/intuit-q4-earnings-call-centers-on-customer-growth-reset), ago-2026.
- [QuickBooks, fusión de vistas de dueño y contador](https://quickbooks.intuit.com/ca/resources/accountants/business-and-accountant-view-consolidation), 2026.
- [Business Wire, Zoho](https://www.businesswire.com/news/home/20260218799668/en), 18-feb-2026.
- [Singularity Edge, precios de Holded](https://www.singularityedge.com/blog/holded-precio), 2026.
- [Holded, gestionar facturas de venta](https://help.holded.com/es/articles/6877413-gestionar-tus-facturas-de-venta), s. f.
- [Hack'celeration, salir de Holded](https://hackceleration.com/es/labs/cambiar/holded), s. f.
- [Trustpilot, reseñas negativas de Holded](https://es.trustpilot.com/review/holded.com?stars=1&stars=2&sort=recency), consultado nov-2026.
- [Frappe, libro inmutable de ERPNext](https://docs.frappe.io/erpnext/user/manual/en/immutable-ledger-in-erpnext), s. f.
- [EY Brasil, Omie](https://www.ey.com/pt_br/newsroom/2025/09/potencial-crescimento-transformacao-alto-pmes-marcelo-lombardo-omie), sep-2025.
- [Omie, agentes](https://www.omie.com.br/agentes/), 2026.
- [Omie, franquicias](https://www.omie.com.br/blog/franquia-sistema-erp/), s. f.
- [Omie, índice económico IODE-PMEs](https://www.omie.com.br/indice-economico/pdf/IODE-PMEs_Janeiro_2026_-_Omie.pdf), ene-2026.
- [Contábeis, meta de Omie](https://www.contabeis.com.br/noticias/52567/omie-cria-nova-estrategia-de-expansao-e-almeja-1-milhao-de-clientes-ate-2025/), s. f.
- [Conta Azul, programa de socios contadores](https://contaazul.com/contadores/parceria/), 2026.
- [TI Inside, resultados de LWSA](https://tiinside.com.br/04/03/2026/lwsa-cresce-103-em-receita-em-2025-e-gmv-chega-a-r-795-bilhoes/), 4-mar-2026.
- [Contpaqi, lista de precios 2026](https://www.contpaqi.com/hubfs/Listas%20de%20precios/Lista_de_Precios_Sistemas_CONTPAQi_2026.pdf), 2026.
- [Nubox, programa de socios contadores](https://blog.nubox.com/contadores/negocio-contable-programa-partners-nubox), s. f.
- [Appcues, caso MYOB](https://www.appcues.com/customer-stories/how-myob-increased-new-user-activation-by-21-with-thoughtful-personalized-onboarding), s. f.
- [ChartMogul, SaaS Billing Report](https://chartmogul.com/reports/saas-billing-report/), 2025.
- [Vitally, referencias de churn SaaS](https://www.vitally.io/post/saas-churn-benchmarks), s. f.
- [Supabase, precios](https://supabase.com/pricing), consultado 18-nov-2026.
- [PowerSync, precios](https://www.powersync.com/pricing), consultado 18-nov-2026.
