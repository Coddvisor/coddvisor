# La brújula de Coddvisor

[Índice](LEEME.md)

## 23. Fuentes

Toda cifra de esta brújula sale de una de estas fuentes. Si una cifra no está
aquí, es [HIPÓTESIS] y se dice.

**Sobre las fuentes que no se publican.** Las transcripciones de las reuniones
y las notas de investigación del 11-dic viven fuera del repositorio público,
porque tienen nombres y conversaciones del equipo. Las reuniones se citan
por fecha y tema. Las notas de investigación se citan por su nombre de
archivo: `v-*.md` (verificaciones con fuentes: mercado, impuestos, datos y
ley, enganche), `p-*.md` y `p2-*.md` (las dos rondas de precios; la vigente
es la segunda), `e-*.md` (constancia y prácticas comparables), `ingresos.md`
(otras fuentes de ingreso), `cruce.md` (choques entre reuniones y
repositorio) y `repo-*.md` (resúmenes del repositorio). Viven en la página
privada; cada cifra que se toma de ellas lleva aquí o en su sección el
estudio o la norma de origen. Tampoco se citan estudios que nombran empresas de software de gestión:
los resultados que importan se resumen en las secciones 13 y 14 sin nombrarlas.

### 23.1 Reuniones del equipo

| Fecha | Tema | Qué aportó |
|---|---|---|
| 10-dic-2026 | Reunión de planificación: Coddvisor, modelo freemium y crecimiento (el título de la transcripción escribe mal la marca) | Plan gratis, foso de datos, comparaciones con negocios cercanos, bolsa laboral para el RUS, contenido en redes, la meta de mil clientes |
| 10-dic-2026 | Reunión de planificación: producto digital para formalizar y gestionar pequeños negocios | El sueño de libertad y tiempo con la familia, el «máximo dolor», el asistente por voz, medios de cobro configurables, recordatorio de la cuota del RUS, red de mayoristas |
| 10-dic-2026 | Diseño de interfaz, identidad de marca y desarrollo del producto | Ilustraciones de emprendedores del Perú, diseñador de marca, lanzar pronto |
| 10-dic-2026 | Funcionalidad del sistema, gastos y caja | No usar la palabra «reportes»; gastos separados de compras de mercadería |
| 11-dic-2026 | Reunión de planificación: ERP, propuesta de valor y preparación del desarrollo | El nombre como consejero, equidad tecnológica, el Estado, la cultura del equipo, «Ferias Coddvisor» |
| 11-dic-2026 | Pizarra y decisiones de la fundadora | Las 23 decisiones que esta brújula marca [DECIDIDO 11-dic] |

### 23.2 Documentos del repositorio

**Instrucciones y bases**
- `CLAUDE.md`: las reglas de hoy, los dos lugares de trabajo, las siete fases.
- `arquitectura/bases/00-constitucion.md` a `07-primer-alcance.md`: principios,
  base de datos, nada fijo en el código, experiencia (EX-01 a EX-29), módulos,
  antes de unir y primer alcance.
- `arquitectura/funciones/LEEME.md`: el formato de las siete fases.

**Requerimientos**
- `arquitectura/requerimientos/LEEME.md` y `olas.json`.
- `RF-CST.md` (constancia, ola 3), `RF-PLA.md` (planes), `RF-TRI.md`
  (régimen y medidor), `RF-REP.md` (cifras del negocio), `RF-CAJ.md` (caja,
  gastos y compras), `RF-REG.md` (lo que viene apagado de fábrica).
- `RNF-PRI.md` (privacidad), `RNF-REN.md` (rendimiento).
- `arquitectura/talento/RF-TAL.md` y `arquitectura/talento/CLAUDE.md`.

**Funciones en curso**
- `arquitectura/funciones/2026-12-10-semana-del-negocio/` (especificación,
  plan y tareas).
- `arquitectura/funciones/2026-12-11-primeros-pasos-y-avisos/especificacion.md`.

**Propuestas**
- `arquitectura/propuestas/modelo-de-negocio.md` (decisiones L1 a L8, las
  cinco cifras) y `lienzo-de-coddvisor.md`.
- `arquitectura/propuestas/fase-0.md` y `fase-0-evidencia.md` (G1 a G6).
- `arquitectura/propuestas/camino-de-crecimiento.md` y
  `camino-de-crecimiento-evidencia.md` (cifras del mercado, la escalera, C1 a
  C5).
- `arquitectura/propuestas/comunidad.md`, `comunidad-evidencia.md`,
  `comunidad-formidable.md` y `comunidad-normas.md`.
- `arquitectura/propuestas/datos-personales.md`,
  `aviso-de-privacidad-del-sistema.md` y `banco-de-datos-personales.md`.
- `arquitectura/propuestas/molde-de-rubro.md`.

**Informes**
- `arquitectura/reports/Arquitectura fundacional de Coddvisor.md` (D1 a D34;
  en especial D27, protección de datos, y D34, finanzas por socios).
- `arquitectura/reports/Gamificación para registrar ventas.md`.
- `arquitectura/reports/Referencia de diseño y primer alcance.md`.
- `arquitectura/research_notes/comprobante-electronico-2026-12-02.md`
  (decisión P1).

### 23.3 Leyes y normas del Perú

- Nuevo RUS, topes y cuotas: [gob.pe/6988](https://www.gob.pe/6988-conocer-el-regimen-tributario-para-mi-negocio-nuevo-regimen-unico-simplificado-nrus); texto del régimen: [SUNAT](https://www.sunat.gob.pe/legislacion/rus/rus.pdf).
- Boleta electrónica en el Nuevo RUS: [gob.pe/7010](https://www.gob.pe/7010-comprobantes-que-emites-en-el-nrus-emitir-boleta-de-venta-electronica-en-el-nuevo-rus); SEE-SOL: [SUNAT](https://cpe.sunat.gob.pe/sistema_emision/see_sol); app de SUNAT para emprendedores: [manual](https://orientacion.sunat.gob.pe/sites/default/files/inline-files/IM_021_Boleta%20Venta%20App%20Emprender.pdf).
- Régimen MYPE Tributario: [D. Leg. 1269](https://www.sunat.gob.pe/legislacion/mypeIR/dl1269.pdf) y [gob.pe/6990](https://www.gob.pe/6990-regimen-mype-tributario-rmt). RER: [gob.pe/6989](https://www.gob.pe/6989-regimen-especial-de-renta-rer).
- Obligados a emitir electrónicamente: [R.S. 000075-2026/SUNAT](https://www.sunat.gob.pe/legislacion/superin/2026/000075-2026.pdf); además [R.S. 000048-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000048-2026.pdf) y [R.S. 000143-2026](https://www.sunat.gob.pe/legislacion/superin/2026/000143-2026.pdf).
- Informe SUNAT sobre el Nuevo RUS: [Informe 060-2022](https://www.sunat.gob.pe/legislacion/oficios/2022/informe-oficios/i060-2022-7T0000.pdf).
- Ley 32123 (1 % de la boleta para la pensión desde el 1-ene-2027): [texto consolidado](https://www.leyes.congreso.gob.pe/Documentos/2021_2026/ADLP/Texto_Consolidado/32123-TXM.pdf).
- Ley 29733 de datos personales, texto modificado: [FAOLEX](https://faolex.fao.org/docs/pdf/per170923.pdf). El reglamento (D.S. 016-2024-JUS) se leyó en traducción; los números de artículo se verifican en el texto oficial antes de citarlos en público.
- Multas de la autoridad de datos en 2025: [MINJUSDH](https://www.gob.pe/institucion/minjus/noticias/1331848-anpd-impuso-multas-por-mas-de-s-11-millones-y-reforzo-la-proteccion-de-datos-personales-durante-el-2025).
- Centrales privadas de riesgo (Ley 27489), resolución de la autoridad: [RD 26-2019](https://cdn.www.gob.pe/uploads/document/file/1378487/RD-26-2019.pdf.pdf).
- Guía de Indecopi sobre colaboración entre competidores (junio de 2026), según [Garrigues](https://www.garrigues.com/es_ES/noticia/peru-indecopi-orienta-colaboracion-competidores-traves-guia-fija-test-dos-pasos) y [Cuatrecasas](https://www.cuatrecasas.com/es/latam/publico/art/publicacion-guia-colaboracion-competidores).
- Fraccionamiento indebido del Nuevo RUS: D. Leg. 937 (texto en [SUNAT](https://www.sunat.gob.pe/legislacion/rus/rus.pdf)).

### 23.4 Mercado y formalización

- ComexPerú con la ENAHO 2024: unos 6,1 millones de mypes, 86,8 % sin RUC: [reporte](https://www.comexperu.org.pe/upload/articles/reportes/reporte-mypes-2024.pdf); nota de [Forbes Perú](https://forbes.pe/economia-y-finanzas/2026-09-17/comexperu-el-pais-cerro-el-ano-pasado-con-179-223-mypes-formales-menos-que-en-2019/) y de [Canal N](https://canaln.pe/actualidad/comexperu-informalidad-mypes-alcanza-868-2024-n485354).
- Cámara de Comercio de Lima, informalidad: [Informalidad 360](https://www.camaralima.org.pe/wp-content/uploads/2025/09/Informalidad-360.pdf) y [nota](https://lacamara.pe/informalidad-en-negocios-retorna-a-niveles-de-hace-15-anos/).
- Banco Mundial, reformas en el Perú: [nota de prensa](https://www.bancomundial.org/es/news/press-release/2025/03/11/peru-reformas-audaces-para-potenciar-el-crecimiento).
- Ingreso en las mypes: [La República](https://larepublica.pe/economia/2025/07/17/ingreso-promedio-mensual-de-quienes-laboran-en-una-mype-cayo-16-en-el-ultimo-ano-hnews-889797).
- Digitalización de bodegas: [Mercado Negro](https://www.mercadonegro.pe/actualidad/que-tan-digitales-son-las-bodegas-en-peru) y [Perú Retail](https://www.peru-retail.com/el-28-de-las-bodegas-peruanas-utiliza-algun-aplicativo-para-impulsar-sus-ventas/).
- Banco Central de Reserva, revista Moneda 197: [artículo](https://www.bcrp.gob.pe/docs/Publicaciones/Revista-Moneda/moneda-197/moneda-197-01.pdf).
- Por qué no se formalizan («no es necesario», «soy muy chica»; impuesto 2 a 5 %, trámite 1,2 %): ver `camino-de-crecimiento-evidencia.md` y `fase-0-evidencia.md`.

### 23.5 Precios, escalones y el costo del gratis

- Amontonamiento bajo los topes de los regímenes especiales, también en el Perú: [BID WP 970](https://publications.iadb.org/en/special-tax-regimes-latin-america-and-caribbean-compliance-social-protection-and-resource).
- Escalones frente a rampas: Kleven y Waseem, *QJE* 2013, [artículo](https://academic.oup.com/qje/article/128/2/669/1943150).
- Umbral del IVA en el Reino Unido y ventas no reportadas: [FMI WP/19/205](https://www.imf.org/en/publications/wp/issues/2019/09/27/vat-notches-voluntary-registration-and-bunching-theory-and-uk-evidence-48669).
- Amontonamiento en Ecuador: [BID](https://publications.iadb.org/publications/english/document/Irrational-Bunching-Tax-Regimes-Brackets-and-Taxpayer-Behaviors.pdf); en Brasil: [U. del Rosario](https://repository.urosario.edu.co/bitstreams/1998a9fb-dafd-4909-b385-17c064f07dcc/download).
- Paso de gratis a pago, referencias externas: [ChartMogul](https://chartmogul.com/reports/saas-conversion-report/), [Lenny's Newsletter](https://www.lennysnewsletter.com/p/what-is-a-good-free-to-paid-conversion), [a16z sobre el plan gratis](https://a16z.com/how-to-optimize-your-free-tier-freemium/).
- El mecanismo de limitar la intensidad y no la función: planes de Claude, [Pro](https://support.claude.com/en/articles/8324991-about-claude-s-pro-plan-usage) y [Max](https://support.claude.com/en/articles/11014257-about-claude-s-max-plan-usage); energía de Duolingo, [blog](https://blog.duolingo.com/duolingo-energy/); límites de Notion, [TechCrunch](https://techcrunch.com/2020/05/19/notion-drops-usage-limit-on-its-its-personal-free-tier/amp/); reuniones de Zoom, [Tech.co](https://tech.co/news/zoom-cuts-meeting-times).
- Cifras de suscripción usadas como mecanismo: Duolingo, [informe trimestral](https://www.sec.gov/Archives/edgar/data/1562088/000162828025049514/q3fy25duolingo9-30x25share.htm); Spotify, [resultados](https://newsroom.spotify.com/2026-02-10/spotify-q4-2025-earnings/).
- Costos de servicio: [WhatsApp Business, precios](https://developers.facebook.com/docs/whatsapp/pricing) y [en el Perú](https://www.useinvent.com/whatsapp-pricing/peru); [Supabase](https://supabase.com/pricing); [Amazon SES](https://aws.amazon.com/ses/pricing/).
- Pago recurrente con Yape: [EBANX](https://docs.ebanx.com/docs/payments/guides/accept-payments/api/peru/yape-recurring).
- Fracasos de cuadernos digitales gratis financiados con crédito en India e Indonesia: informes financieros públicos de esas empresas, resumidos en la sección 13. No se enlazan aquí porque nombran software de gestión.

### 23.6 Enganche, constancia y consejo

- Recordatorio que nombra la meta propia (+16 % de ahorro, Perú): Karlan y otros, [NBER w16205](https://www.nber.org/papers/w16205).
- Reglas simples rinden más que un curso de contabilidad: Drexler, Fischer y Schoar 2014, [AEJ Applied](https://www.aeaweb.org/articles?id=10.1257/app.6.2.1).
- Consejos por SMS a microempresarios en Kenia que se apagan al año: [CEGA](https://cega.berkeley.edu/article/short-messages-fall-short-for-micro-entrepreneurs-experimental-evidence-from-kenya/).
- Comparación con vecinos (−2,0 % de consumo): Allcott 2011, [J. Public Economics](https://econpapers.repec.org/RePEc:eee:pubeco:v:95:y:2011:i:9:p:1082-1095). Repetir sostiene el efecto: Allcott y Rogers 2014, [NBER w18492](https://www.nber.org/papers/w18492).
- El efecto rebote y la señal de aprobación: Schultz y otros 2007, [PDF](https://carlsonschool-d8.prd.umn.edu/sites/carlsonschool.umn.edu/files/2018-10/118375.pdf).
- Quitar el ranking subió las ventas 11 %: Barankay, [Penn](https://repository.upenn.edu/bepp_papers/75). Saber su lugar bajó las notas: Ashraf, Bandiera y Lee, [LSE](https://eprints.lse.ac.uk/61125).
- Comparar con negocios anónimos de su rubro (Maputo): Seither, [Banco Mundial](https://blogs.worldbank.org/en/impactevaluations/learning-other-firms-entrepreneur-never-meets).
- Ensayo en curso con 100.000 comercios: [AEA RCT Registry](https://www.socialscienceregistry.org/trials/18631).
- Cuánto rinden los «empujoncitos»: [PMC9351501](https://pmc.ncbi.nlm.nih.gov/articles/PMC9351501).
- El gusto por la gamificación baja con el tiempo: Koivisto y Hamari 2014, [resumen](https://gamification-research.org/2014/03/demographics/).
- Rachas de Duolingo como mecanismo: [cómo forman hábito](https://blog.duolingo.com/how-duolingo-streak-builds-habit), [mejoras](https://blog.duolingo.com/improving-the-streak), [compromiso](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals); crítica de la reparación pagada: [Deceptive Design](https://www.deceptive.design/articles/when-a-user-uses-duolingo-on-a-series-of-consecutive-days-this-is-called-a-streak-if-users-miss-a-day-they-can-pay-to-repair-it).
- Días de reserva y metas con holgura: Sharif y Shu, [PDF](https://anderson-review.ucla.edu/wp-content/uploads/2021/03/Sharif-Shu_EmergencyReserveFailure_OBHDP2019.pdf) y [J. OBHDP 2021](https://ideas.repec.org/a/eee/jobhdp/v163y2021icp17-29.html).
- Empezar de nuevo el lunes: Dai, Milkman y Riis, [Fresh Start](https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf).
- La meta cercana acelera: [goal gradient](https://business.columbia.edu/faculty/research/goal-gradient-hypothesis-resurrected-purchase-acceleration-illusionary-goal).
- Una racha rota cambia las decisiones: [Universidad de Colorado](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions); estudio de 859 diseños de rachas: [Mobbin](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs).

### 23.7 Prácticas comparables

- Las prácticas explican ventas y ganancias en micronegocios: McKenzie y Woodruff, [NBER w21505](https://www.nber.org/papers/w21505).
- Enseñar prácticas sube ventas y ganancia de 5 a 10 %: McKenzie, [resumen](https://blogs.worldbank.org/en/impactevaluations/reassessing-evidence-business-training-doesnt-work).
- Un manual solo no cambia nada; el ejemplo de pares sí: Dalton y otros, [WP 8933](https://ideas.repec.org/p/wbk/wbrwps/8933.html).
- Reuniones entre gerentes que no compiten (+8,1 %): Cai y Szeidl, [NBER w22951](https://www.nber.org/papers/w22951).
- Mentora de la misma comunidad: Brooks, Donovan y Johnson, [AEA](https://www.aeaweb.org/articles?id=10.1257/app.20170042) y [J-PAL](https://www.povertyactionlab.org/print/pdf/node/2504).
- Solo se contagian algunas prácticas: Fafchamps y Quinn, [NBER w21132](https://www.nber.org/papers/w21132).
- Las prácticas no se adoptan por falta de información: Bloom y otros, [NBER w16658](https://www.nber.org/papers/w16658.pdf).
- Mecanismos de comparación con mínimo de grupo: Stripe, [documentación](https://docs.stripe.com/billing/subscriptions/analytics/benchmarking); «horas concurridas» de Google, [ayuda](https://support.google.com/business/answer/6263531?hl=en) y [blog](https://blog.google/products/maps/maps101-popular-times-and-live-busyness-information/); mapa de demanda de Uber, [blog](https://www.uber.com/us/en/blog/offline-delivery-heatmap/); termómetro gris hasta un mínimo, [Mercado Libre](https://www.mercadolibre.com.pe/l/reputacion-del-vendedor).
- Ocultar celdas chicas (menos de 11 personas): [política de CMS](https://www.hhs.gov/guidance/document/cms-cell-suppression-policy).

### 23.8 La ventaja por datos

- Cuándo los datos dan ventaja (y cuándo no): Hagiu y Wright, [HBR 2020](https://hbr.org/2020/01/when-data-creates-competitive-advantage).
- Cada dato nuevo vale menos: Casado y Lauten, [a16z 2019](https://a16z.com/the-empty-promise-of-data-moats/).
- Más historia de cada producto mejora el pronóstico; más productos casi no: Bajari y otros 2019, [NBER w24334](https://www.nber.org/papers/w24334).
- El debate sobre los efectos de red de datos: [Warwick](https://wrap.warwick.ac.uk/134220/).

### 23.9 Edgar F. Codd y el nombre

- Biografía del Premio Turing 1981, por C. J. Date: [ACM](https://amturing.acm.org/award_winners/codd_1000892.cfm). Fuente de la vida de Codd en la sección 3.
- El artículo de 1970, «A Relational Model of Data for Large Shared Data Banks», Communications of the ACM 13(6): [copia escaneada](https://www.engineering.upenn.edu/~zives/03f/cis550/codd.pdf).
- La conferencia del Turing, «Relational Database: A Practical Foundation for Productivity» (1982): [copia](https://www.dcs.gla.ac.uk/~wpc/grcs/a1981-codd.pdf).
- Historia de IBM sobre Codd: [IBM](https://www.ibm.com/history/edgar-codd). Año de la primera base comercial con SQL (1979): [documentación de SQL](https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/History-of-SQL.html).
- Las reglas de 1985 (Computerworld, 14 y 21 de octubre): [resumen](https://en.wikipedia.org/wiki/Codd%27s_12_rules).
- El informe de OLAP de 1993 y quién lo pagó: Nigel Pendse, [DSSResources](https://dssresources.com/papers/features/pendse04072002.htm). Que una revista lo haya retirado no está confirmado con fuente primaria; por eso la sección 3 no lo afirma.
- «Codo» como tacaño en el Perú: [Diccionario de americanismos, ASALE](https://www.asale.org/damer/codo). El DLE no lo marca para el Perú: [DLE](https://dle.rae.es/codo). «Visor»: [DLE](https://dle.rae.es/visor).

---

Anterior: [22. Glosario](22-glosario.md) | [Índice](LEEME.md)
